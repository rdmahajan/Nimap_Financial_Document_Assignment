import os
import shutil

from fastapi import Depends, HTTPException, APIRouter, Form, File, UploadFile
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Document
from app.dependencies import get_current_user, require_role
from app.schemas import UserRegister, SearchRequest, RoleAssign
from app.auth import hash_password, verify_password, create_token
from datetime import datetime, timezone
from app.rag import extract_text_from_pdf, chunk_text, get_embedding, add_chunks, search, metadata

router_auth = APIRouter(prefix="/auth", tags=["Authentication"])
router_doc = APIRouter(prefix="/documents", tags=["Documents"])
router_rag = APIRouter(prefix="/rag", tags=["RAG"])
router_roles = APIRouter(prefix="/roles", tags=["Roles & Permissions"])

UPLOAD_FOLDER = "uploaded_documents"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

ROLES = ["Admin", "Analyst", "Auditor", "Client"]
ROLE_PERMISSIONS = {
    "Admin": ["full_access"],
    "Analyst": ["upload_documents", "edit_documents"],
    "Auditor": ["review_documents"],
    "Client": ["view_documents"]
}

# Auth Routes
@router_auth.post("/register")
def register_user(user: UserRegister, db: Session = Depends(get_db)):
  existing_user = db.query(User).filter(User.email == user.email).first()

  if existing_user:
    raise HTTPException(status_code=400, detail="Email already registered")
  
  new_user = User(name=user.name, email=user.email, password=hash_password(user.password), role="Client")
  db.add(new_user)
  db.commit()

  return {"message": "User registered successfully"}

@router_auth.post("/login")
def login_user(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
  db_user = db.query(User).filter(User.email == form_data.username).first()

  if not db_user or not verify_password(form_data.password, db_user.password):
    raise HTTPException(status_code=401, detail="Invalid email or password")
  
  token = create_token({"user_id": db_user.id, "role": db_user.role, "email": db_user.email})
  return {"access_token": token, "token_type": "bearer"}

# Doc Routes
@router_doc.post("/upload")
def upload_document(
  title = Form(...),
  company_name = Form(...),
  document_type = Form(...),
  file: UploadFile = File(...),
  db: Session = Depends(get_db),
  current_user = Depends(get_current_user)
):
  require_role(current_user, ["Admin"])

  if document_type not in ["Invoice", "Report", "Contract"]:
    raise HTTPException(status_code=400, detail="Invalid document type")

  timestamp = datetime.now(timezone.utc).timestamp()
  filename = f"{timestamp}_{file.filename}"
  file_path = os.path.join(UPLOAD_FOLDER, filename)

  with open(file_path, "wb") as buffer:
    shutil.copyfileobj(file.file, buffer)

  new_document = Document(
    title=title,
    company_name=company_name,
    document_type=document_type,
    uploaded_by=current_user.id,
    file_path=file_path
  )

  db.add(new_document)
  db.commit()
  db.refresh(new_document)

  return {"message": "Document uploaded successfully", "document_id": new_document.id}

# get all documents api
@router_doc.get("/")
def get_all_documents(db: Session = Depends(get_db)):
  return db.query(Document).all()

# get single document api
@router_doc.get("/{document_id}")
def get_document(document_id: int, db: Session = Depends(get_db)):
  document = db.query(Document).filter(Document.id == document_id).first()
  if not document:
    raise HTTPException(status_code=404, detail="Document not found")
  return document

# delete document api
# delete document api
@router_doc.delete("/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    require_role(current_user, ["Admin"])
    document = db.query(Document).filter(Document.id == document_id).first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    if os.path.exists(document.file_path):
        os.remove(document.file_path)

    db.delete(document)
    db.commit()
    return {"message": "Document deleted successfully"}

# search documents api
@router_doc.get("/search/")
def search_documents(company_name: str = None, document_type: str = None, title: str = None, db: Session = Depends(get_db)):
  documents = db.query(Document)
  if company_name:
    documents = documents.filter(Document.company_name.ilike(f"%{company_name}%"))
  if document_type:
    documents = documents.filter(Document.document_type.ilike(f"%{document_type}%"))
  if title:
    documents = documents.filter(Document.title.ilike(f"%{title}%"))

  return documents.all()

# RAG Routes
# index document api
@router_rag.post("/index")
def index_document(document_id: int, db: Session = Depends(get_db)):
  # fetch document from database
  document = db.get(Document, document_id)

  if not document:
    raise HTTPException(status_code=404, detail="Document not found")
  
  # extract text from pdf
  text = extract_text_from_pdf(document.file_path)
  # split text & generate embeddings
  chunks = chunk_text(text)
  embeddings = [get_embedding(chunk) for chunk in chunks]
  # store vectors in faiss
  add_chunks(chunks, embeddings, document.id)

  return {"message": "Document indexed successfully"}

# semantic search api
@router_rag.post("/search")
def semantic_search(request: SearchRequest):
    query_embedding = get_embedding(request.query)
    print(f"SEARCHING doc_id={request.document_id} type={type(request.document_id)}")
    results = search(query_embedding, top_k=3, document_id=request.document_id)
    print(f"RESULTS COUNT: {len(results)}")
    return {
        "query": request.query,
        "document_id": request.document_id,
        "results": sorted(results, key=lambda x: x["score"])
    }

# context api
@router_rag.get("/context/{document_id}")
def get_context(document_id: int):
  # returned all indexed chunks for a document
  chunks = [
    item["text"] for item in metadata if item["document_id"] == document_id
  ]

  return {"document_id": document_id, "chunks": chunks}

# Role & Permission Routes
@router_roles.post("/users/assign_role")
def assign_role(role_data: RoleAssign, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
  require_role(current_user, ["Admin"])

  user = db.get(User, role_data.user_id)
  if not user:
    raise HTTPException(status_code=404, detail="User not found")

  if role_data.role not in ROLES:
    raise HTTPException(status_code=400, detail="Invalid role name")

  user.role = role_data.role
  db.commit()

  return {"message": "Role assigned successfully"}

# get users role api
@router_roles.get("/users/{user_id}/roles")
def get_user_role(user_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  require_role(current_user, ["Admin"])

  user = db.get(User, user_id)
  if not user:
    raise HTTPException(status_code=404, detail="User not found")

  return {"user_id": user.id, "role": user.role}

# get user permissions api
@router_roles.get("/users/{user_id}/permissions")
def get_user_permissions(user_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  require_role(current_user, ["Admin"])

  user = db.get(User, user_id)
  if not user:
    raise HTTPException(status_code=404, detail="User not found")
  
  permissions = ROLE_PERMISSIONS.get(user.role, [])

  return {"user_id": user.id, "role": user.role, "permissions": permissions}
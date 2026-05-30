from fastapi import Depends, APIRouter, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from datetime import datetime, timezone
import os
import shutil
from app.database import get_db
from app.models import Document
from app.dependencies import get_current_user, require_role

router = APIRouter(prefix="/documents", tags=["Documents"])
upload_folder = "uploaded_documents"

os.makedirs(upload_folder, exist_ok=True)

@router.post("/upload")
def upload_document(
  title: str = Form(...),
  company_name: str = Form(...),
  document_type: str = Form(...),
  file: UploadFile = File(...),
  db: Session = Depends(get_db),
  current_user = Depends(get_current_user)
):
  require_role(current_user, ["Admin"])

  allowed_types = ["Invoice", "Report", "Contract"]

  if document_type not in allowed_types:
    raise HTTPException(status_code=400, detail="Invalid document type")

  filename = (
    f"{datetime.now(timezone.utc).timestamp()}_"
    f"{file.filename}"
  )
  file_path = os.path.join(upload_folder, filename)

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
@router.get("/")
def get_documents(db: Session = Depends(get_db)):
  documents = db.query(Document).all()
  return documents

# get single document api
@router.get("/{document_id}")
def get_document(document_id: int, db: Session = Depends(get_db)):
  document = db.query(Document).filter(Document.id == document_id).first()
  if not document:
    raise HTTPException(status_code=404, detail="Document not found")
  return document

# delete document api
@router.delete("/{document_id}")
def delete_document(document_id: int, db: Session = Depends(get_db)):
  document = db.query(Document).filter(Document.id == document_id).first()
  if not document:
    raise HTTPException(status_code=404, detail="Document not found")
  
  if os.path.exists(document.file_path):
    os.remove(document.file_path)

  db.delete(document)
  db.commit()
  return {"message": "Document deleted successfully"}

# search documents api
@router.get("/search/")
def search_documents(company_name: str = None, document_type: str = None, title: str = None, db: Session = Depends(get_db)):
  documents = db.query(Document)
  if company_name:
    documents = documents.filter(Document.company_name.ilike(f"%{company_name}%"))
  if document_type:
    documents = documents.filter(Document.document_type.ilike(f"%{document_type}%"))
  if title:
    documents = documents.filter(Document.title.ilike(f"%{title}%"))

  documents = documents.all()
  return documents
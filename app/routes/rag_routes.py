from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Document
from app.schemas import SearchRequest
from app.rag.embeddings import get_embedding
from app.rag.chunking import chunk_text
from app.rag.faiss_store import add_chunks, search, metadata
from app.rag.pdf_reader import extract_text_from_pdf

router = APIRouter(prefix="/rag", tags=["RAG"])

# index document api
@router.post("/index")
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
@router.post("/search")
def semantic_search(request: SearchRequest):
  # convert search query into embedding
  query_embedding = get_embedding(request.query)
  # get nearest chunks fro vector store
  results = search(query_embedding, top_k=5)
  # lower score means better match for L2 distance
  return {
    "query": request.query,
    "results": sorted(results, key=lambda x: x["score"])
  }

# context api
@router.get("/context/{document_id}")
def get_context(document_id: int):
  # returned all indexed chunks for a document
  chunks = [
    item["text"] for item in metadata if item["document_id"] == document_id
  ]

  return {"document_id": document_id, "chunks": chunks}
import os
from openai import OpenAI
import faiss
import numpy as np
import pickle
from pathlib import Path
from PyPDF2 import PdfReader

# OpenAI client used to generate vector embeddings
client = OpenAI(api_key=os.getenv("OpenAI_API_Key"))

# This files used to store vector index and metadata
Index_File = "faiss.index"
Meta_File = "metadata.pkl"

# load existing index if available & create new FAISS index
if Path(Index_File).exists() and Path(Meta_File).exists():
    index = faiss.read_index(Index_File)
    with open(Meta_File, "rb") as f:
        metadata = pickle.load(f)
else:
    index = faiss.IndexFlatL2(1536)  # dimension of embedding
    metadata = []

def chunk_text(text, size=500, overlap=50):
    chunks = []
    step = size - overlap
    seen = set()
    for i in range(0, len(text), step):
        chunk = text[i:i + size].strip()
        if not chunk:
            continue
        # use first 80 chars as fingerprint — catches near-duplicates from overlap
        fingerprint = chunk[:80]
        if fingerprint in seen:
            continue
        seen.add(fingerprint)
        chunks.append(chunk)
    return chunks

def get_embedding(txt):
  # convert text into numerical vector
  res = client.embeddings.create(
    input=txt,
    model="text-embedding-3-small"
  )
  return res.data[0].embedding

def save():
    # persist FAISS index & metadata to disk
    faiss.write_index(index, Index_File)
    with open(Meta_File, "wb") as f:
        pickle.dump(metadata, f)

def add_chunks(chunks, embeddings, document_id):
    # store embeddings inside faiss
    vectors = np.array(embeddings, dtype="float32")
    index.add(vectors)
    # save chunks text for retrieval later
    for chunk in chunks:
        metadata.append({
            "document_id": document_id,
            "text": chunk
        })

    save()

def search(query_embedding, top_k=3, document_id=None):
    query_vector = np.array([query_embedding], dtype="float32")
    
    # when scoped, search ALL vectors so the filter isn't cut off
    k = index.ntotal if document_id and index.ntotal > 0 else top_k
    if k == 0:
        return []

    distances, indices = index.search(query_vector, k)
    res = []

    for i, score in zip(indices[0], distances[0]):
        if i == -1:  # FAISS returns -1 for unfilled slots
            continue
        if i < len(metadata):
            chunk = metadata[i]
            if document_id and chunk["document_id"] != document_id:
                continue
            res.append({**chunk, "score": float(score)})
            if len(res) == top_k:
                break

    return res

def extract_text_from_pdf(file_path):
    reader = PdfReader(file_path)
    text = ""
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"
    return text
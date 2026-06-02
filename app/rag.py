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
    index = faiss.IndexFlatL2(384)  # dimension of embedding
    metadata = []

def chunk_text(text, size=500):
  # split large text into smaller chunks for embedding
  chunks = []
  for i in range(0, len(text), size):
    chunks.append(text[i:i+size])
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

def search(query_embedding, top_k=5):
    # find most similar chunks
    query_vector = np.array([query_embedding], dtype="float32")
    distances, indices = index.search(query_vector, top_k)
    res = []

    for i, score in zip(indices[0], distances[0]):
        if i < len(metadata):
            res.append({
                **metadata[i],
                "score": float(score)
        })
    return res

def extract_text_from_pdf(file_path):
  # read all pages & combine their text
  reader = PdfReader(file_path)
  text = ""

  for page in reader.pages:
    page_text = page.extract_text()
    if page_text:
      text += page_text + "\n"
    return text
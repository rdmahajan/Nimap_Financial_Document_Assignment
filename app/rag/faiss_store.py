import faiss
import numpy as np
import pickle
from pathlib import Path

# persistant files used to store vector index and metadata
index_file = "faiss.index"
metadata_file = "metadata.pkl"

# load existing index if available & create new FAISS index
index = (
    faiss.read_index(index_file) if Path(index_file).exists() else faiss.IndexFlatL2(1536)
)

metadata = (
    pickle.load(open(metadata_file, "rb")) if Path(metadata_file).exists() else []
)

def save():
    # persist FAISS index & metadata to disk
    faiss.write_index(index, index_file)
    with open(metadata_file, "wb") as f:
        pickle.dump(metadata, f)

def add_chunks(chunks, embeddings, document_id):
    # store embeddings inside faiss
    index.add(np.array(embeddings, dtype="float32"))
    # save chunks text for retrieval later
    metadata.extend([
        {
            "document_id": document_id,
            "text": chunk
        }
        for chunk in chunks
    ])

    save()

def search(query_embedding, top_k=5):
    # find most similar chunks
    distances, indices = index.search(
        np.array([query_embedding], dtype="float32"), top_k
    )

    res = []

    for i, score in zip(indices[0], distances[0]):
        if i < len(metadata):
            res.append({
                **metadata[i],
                "score": float(score)
        })
    return res
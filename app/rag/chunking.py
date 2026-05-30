def chunk_text(text, size=500):
  # split large text into smaller chunks for embedding
  return [text[i:i+size] for i in range(0, len(text), size)]
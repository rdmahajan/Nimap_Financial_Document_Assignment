import os
from openai import OpenAI

# OpenAI client used to generate vector embeddings
client = OpenAI(api_key=os.getenv("OpenAI_API_Key"))

def get_embedding(txt: str):
  # convert text into numerical vector
  return client.embeddings.create(
    input=txt,
    model="text-embedding-3-small"
  ).data[0].embedding

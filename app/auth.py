from jose import jwt, JWTError
from passlib.context import CryptContext
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
import os

load_dotenv()

secret_key = os.getenv("Secret_Key")
algorithm = os.getenv("Algorithm")
token_expire = int(os.getenv("Access_Token_Expire_Minutes", 60))

# password hashing configuration
pwd = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

def hash_password(password):
  # hash password before storing in database
  return pwd.hash(password)

def verify_password(password, hashed):
  return pwd.verify(password, hashed)

def create_token(data):
  # create JWT token with expiration time
  payload = data.copy()
  payload["exp"] = datetime.now(timezone.utc) + timedelta(minutes=token_expire)
  return jwt.encode(payload, secret_key, algorithm=algorithm)

def verify_token(token):
  # decode & validate JWT token
  try:
    return jwt.decode(token, secret_key, algorithms=[algorithm])
  except JWTError:
    return None
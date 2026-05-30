from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth import verify_token
from app.models import User

# reads JWT token from Authorization header
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
  # verify token & fetch user from database
  payload = verify_token(token)

  if payload is None:
    raise HTTPException(
      status_code=401,
      detail="Invalid token",
    )
  
  user = db.get(User, payload["user_id"])

  if user is None:
    raise HTTPException(
      status_code=401,
      detail="User not found"
    )

  return user

def require_role(user, roles):
    # restricted access based on user role
    if user.role not in roles:
      raise HTTPException(
        status_code=403,
        detail="Access Denied"
      )
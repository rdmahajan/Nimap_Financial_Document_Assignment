from fastapi import Depends, HTTPException, APIRouter
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User
from app.dependencies import get_current_user, require_role
from app.schemas import RoleAssign

router = APIRouter(tags=["Roles"])

Available_Roles = ["Admin", "Analyst", "Auditor", "Client"]

@router.post("/users/assign_role")
def assign_role(role_data: RoleAssign, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
  require_role(current_user, ["Admin"])

  user = db.query(User).filter(User.id == role_data.user_id).first()
  if not user:
    raise HTTPException(status_code=404, detail="User not found")

  if role_data.role not in Available_Roles:
    raise HTTPException(status_code=400, detail="Invalid role name")

  user.role = role_data.role
  db.commit()

  return {"message": "Role assigned successfully"}

# get users role api
@router.get("/users/{user_id}/roles")
def get_user_role(user_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  require_role(current_user, ["Admin"])

  user = db.query(User).filter(User.id == user_id).first()
  if not user:
    raise HTTPException(status_code=404, detail="User not found")

  return {"user_id": user.id, "role": user.role}

# get user permissions api
@router.get("/users/{user_id}/permissions")
def get_user_permissions(user_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
  require_role(current_user, ["Admin"])

  user = db.query(User).filter(User.id == user_id).first()
  if not user:
    raise HTTPException(status_code=404, detail="User not found")
  
  permissions = {
    "Admin": ["full_access"],
    "Analyst": ["upload_documents", "edit_documents"],
    "Auditor": ["review_documents"],
    "Client": ["view_documents"]
  }

  return {"role": user.role, "permissions": permissions.get(user.role, [])}
from pydantic import BaseModel
from datetime import datetime

# user Schema
class UserRegister(BaseModel):
    name: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str

    class Config:
        from_attributes = True

# role schema
class RoleAssign(BaseModel):
    user_id: int
    role: str

# document schema
class DocumentResponse(BaseModel):
    id: int
    title: str
    company_name: str
    document_type: str
    uploaded_by: int
    created_at: datetime

    class Config:
        from_attributes = True

# RAG schema
class SearchRequest(BaseModel):
    query: str
    document_id: int | None = None

# token schema
class TokenResponse(BaseModel): 
    access_token: str
    token_type: str
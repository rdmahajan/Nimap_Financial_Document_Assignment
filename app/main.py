from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database import Base, engine
from app.routes import (
    router_auth,
    router_doc,
    router_roles,
    router_rag,
)

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Financial Document Management API",
    version="1.0.0"
)

# CORS Configuration
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static Files
app.mount(
    "/uploads",
    StaticFiles(directory="uploaded_documents"),
    name="uploads"
)

# Register Routers
app.include_router(router_auth)
app.include_router(router_doc)
app.include_router(router_roles)
app.include_router(router_rag)

# Health Check
@app.get("/")
def home():
    return {
        "message": "Financial Document Management API Running",
        "status": "success"
    }
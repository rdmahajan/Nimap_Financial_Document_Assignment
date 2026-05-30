from fastapi import FastAPI
from app.database import Base, engine
from app.routes import auth_routes, document_routes, role_routes, rag_routes

# create all database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Financial Document Management API", version="1.0.0")

for router in [auth_routes.router, document_routes.router, role_routes.router, rag_routes.router]:
    # register API routes
    app.include_router(router)

@app.get("/")
def home():
    return {"message": "API Running"}
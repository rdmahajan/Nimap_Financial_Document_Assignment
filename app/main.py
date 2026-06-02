from fastapi import FastAPI
from app.database import Base, engine
from app.routes import router_auth, router_doc, router_roles, router_rag
# create all database tables
Base.metadata.create_all(bind=engine)
app = FastAPI(title="Financial Document Management API", version="1.0.0")

for router in [router_auth, router_doc, router_roles, router_rag]:
    # register API routes
    app.include_router(router)

@app.get("/")
def home():
    return {"message": "API Running"}
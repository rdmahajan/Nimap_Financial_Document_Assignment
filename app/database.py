from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# SQLite database connection
Database_URL = "sqlite:///financial.db"

engine = create_engine(
  Database_URL, 
  connect_args={"check_same_thread": False}
)

sessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
  # create & close db session automatically
  db = sessionLocal()

  try:
    yield db
  finally:
    db.close()
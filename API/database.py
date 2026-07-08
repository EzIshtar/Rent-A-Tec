from sqlmodel import create_engine, Session, SQLModel
from typing import Annotated
from fastapi import Depends, FastAPI


DATABASE_URL='postgresql://neondb_owner:npg_60zIqMRwNVsS@ep-damp-brook-atze0bqe-pooler.c-9.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'

engine = create_engine(DATABASE_URL)

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session

SessionDep = Annotated[Session, Depends(get_session)]

app = FastAPI()

@app.on_event("startup")
def on_startup():
    create_db_and_tables()
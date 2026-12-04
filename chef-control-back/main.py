from fastapi import FastAPI
from contextlib import asynccontextmanager
import os
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine
from api import router

@asynccontextmanager
async def lifespan(app):
    Base.metadata.create_all(engine)
    yield

app = FastAPI(
    lifespan=lifespan,
    title="ChefControl API",
    description="Backend para gestão de confeitaria artesanal",
    version="1.0.0"
)

@app.get("/")
def read_root():
    return {"mensagem": "API do ChefControl está online e funcionando!"}

app.add_middleware(CORSMiddleware, allow_origins=os.getenv('CORS_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173').split(','), allow_methods=['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allow_headers=['Content-Type'])
app.include_router(router)

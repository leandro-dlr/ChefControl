from fastapi import FastAPI

app = FastAPI(
    title="ChefControl API",
    description="Backend para gestão de confeitaria artesanal",
    version="1.0.0"
)

@app.get("/")
def read_root():
    return {"mensagem": "API do ChefControl está online e funcionando!"}
from pydantic import BaseModel

# Esquema base com os campos do Insumo
class InsumoBase(BaseModel):
    nome: str
    quantidade_estoque: float
    unidade_medida: str  # Ex: "kg", "g", "L", "ml", "un"
    custo_unitario: float

# Usado para quando o usuário enviar dados para CRIAR um novo insumo
class InsumoCreate(InsumoBase):
    pass

# Usado para RETORNAR os dados do banco (incluindo o ID gerado)
class InsumoResponse(InsumoBase):
    id: int

    class Config:
        from_attributes = True
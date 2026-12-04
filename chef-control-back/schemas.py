import re
from datetime import date
from decimal import Decimal
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

Number = Annotated[Decimal, Field(ge=0, le=1000000000, allow_inf_nan=False)]
Positive = Annotated[Decimal, Field(gt=0, le=1000000000, allow_inf_nan=False)]
Name = Annotated[str, Field(min_length=1, max_length=120)]
Unit = Literal['g', 'kg', 'ml', 'l', 'un']

class Input(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

class StockEntry(Input):
    insumoId: int | Literal['novo']
    nome: str = Field(default='', max_length=120)
    quantidade: Positive
    custo: Number | None = None
    alertaBaixo: Number = Decimal(0)
    unidade: Unit | None = None
    quantidadeEmbalagem: Positive | None = None
    precoEmbalagem: Number | None = None
    conversaoEstoque: Literal['medida', 'embalagens'] | None = None

class Ingredient(Input):
    insumoId: int = Field(gt=0)
    quantidade: Positive
    unidade: Unit | None = None

class Recipe(Input):
    nome: Name
    precoVenda: Positive
    ingredientes: list[Ingredient] = Field(min_length=1, max_length=500)
    preparo: str = Field(default='', max_length=5000)

class OrderItem(Input):
    id: int = Field(gt=0)
    quantidade: int = Field(gt=0, le=999, strict=True)

class Order(Input):
    cliente: Name
    telefone: str = Field(default='', max_length=30)
    dataEntrega: date
    horarioEntrega: str = Field(default='', pattern=r'^(?:(?:[01][0-9]|2[0-3]):[0-5][0-9])?$')
    produtos: list[OrderItem] = Field(min_length=1, max_length=500)
    taxa: Number = Decimal(0)
    desconto: Number = Decimal(0)
    observacoes: str = Field(default='', max_length=5000)
    pagamento: str = Field(default='pix', max_length=30)
    sinalPrevisto: Number = Decimal(0)

    @field_validator('telefone')
    @classmethod
    def valid_phone(cls, value):
        if not value:
            return value
        digits = re.sub(r'\D', '', value)
        if value.startswith('+'):
            digits = digits[2:] if digits.startswith('55') else ''
        if not re.fullmatch(r'\+?[\d\s().-]+', value) or len(digits) not in (10, 11):
            raise ValueError('Informe um telefone com DDD.')
        return value

class StatusUpdate(Input):
    status: Literal['pendente', 'producao', 'pronto', 'entregue']

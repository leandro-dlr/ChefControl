from sqlalchemy import Column, Integer, String, Numeric, ForeignKey, JSON, Computed
from sqlalchemy.orm import relationship
from database import Base

class Insumo(Base):
    __tablename__ = 'insumos'
    id = Column(Integer, primary_key=True)
    nome = Column(String(120), nullable=False)
    quantidade_embalagem = Column(Numeric(18, 6), nullable=False, default=1)
    unidade_medida = Column(String(10), nullable=False, default='un')
    preco_compra = Column(Numeric(18, 6), nullable=False, default=0)
    custo_unitario = Column(Numeric(18, 6), Computed('1.0 * preco_compra / NULLIF(quantidade_embalagem, 0)', persisted=True))
    quantidade_estoque = Column(Numeric(18, 6), nullable=False, default=0)
    alerta_baixo = Column(Numeric(18, 6), nullable=False, default=0)

class Produto(Base):
    __tablename__ = 'produtos'
    id = Column(Integer, primary_key=True)
    nome = Column(String(120), nullable=False)
    preco_venda = Column(Numeric(18, 2), nullable=False, default=0)
    preparo = Column(String(5000), nullable=False, default='')
    insumos = relationship('ReceitaInsumo', cascade='all, delete-orphan')

class ReceitaInsumo(Base):
    __tablename__ = 'receita_insumos'
    id = Column(Integer, primary_key=True)
    produto_id = Column(Integer, ForeignKey('produtos.id', ondelete='CASCADE'), nullable=False)
    insumo_id = Column(Integer, ForeignKey('insumos.id'), nullable=False)
    quantidade_usada = Column(Numeric(18, 6), nullable=False)

class Pedido(Base):
    __tablename__ = 'pedidos'
    id = Column(Integer, primary_key=True)
    cliente_nome = Column(String(120), nullable=False)
    data_entrega = Column(String(10), nullable=False)
    status = Column(String(20), nullable=False, default='pendente')
    detalhes = Column(JSON, nullable=False)
    itens = relationship('ItemPedido', cascade='all, delete-orphan')

class ItemPedido(Base):
    __tablename__ = 'item_pedido'
    id = Column(Integer, primary_key=True)
    pedido_id = Column(Integer, ForeignKey('pedidos.id', ondelete='CASCADE'), nullable=False)
    produto_id = Column(Integer, ForeignKey('produtos.id'), nullable=False)
    quantidade = Column(Integer, nullable=False)
    preco_unitario = Column(Numeric(18, 2), nullable=False)

class Entrada(Base):
    __tablename__ = 'entradas'
    id = Column(Integer, primary_key=True)
    insumo_id = Column(Integer, ForeignKey('insumos.id'), nullable=False)
    detalhes = Column(JSON, nullable=False)

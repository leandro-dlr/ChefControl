from datetime import datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, text
from sqlalchemy.orm import Session
from database import get_db
from models import Entrada, Insumo, ItemPedido, Pedido, Produto, ReceitaInsumo
from schemas import Order, Recipe, StockEntry, StatusUpdate

router = APIRouter(prefix='/api')

def require(db, model, id):
    item = db.get(model, id)
    if item is None:
        raise HTTPException(404, 'Registro não encontrado.')
    return item

def catalog(db):
    ingredients = db.scalars(select(Insumo).order_by(Insumo.id)).all()
    costs = {i.id: i.custo_unitario or Decimal(0) for i in ingredients}
    orders = db.scalars(select(Pedido).order_by(Pedido.id)).all()
    month = datetime.now(timezone.utc).strftime('%Y-%m')
    sales = {}
    for order in orders:
        if order.detalhes.get('criadoEm', '').startswith(month):
            for item in order.detalhes.get('produtos', []):
                sales[item['id']] = sales.get(item['id'], 0) + item['quantidade']
    return {
        'insumos': [{'id': i.id, 'nome': i.nome, 'quantidade': float(i.quantidade_estoque),
                     'alertaBaixo': float(i.alerta_baixo), 'custo': float(costs[i.id])} for i in ingredients],
        'produtos': [{'id': p.id, 'nome': p.nome, 'precoVenda': float(p.preco_venda),
                      'preparo': p.preparo, 'modoCusto': 'insumos', 'vendasMes': sales.get(p.id, 0),
                      'ingredientes': [{'insumoId': i.insumo_id, 'quantidade': float(i.quantidade_usada)} for i in p.insumos],
                      'custoCalculado': float(round(sum((costs[i.insumo_id] * i.quantidade_usada for i in p.insumos), Decimal(0)), 2))}
                     for p in db.scalars(select(Produto).order_by(Produto.id)).all()],
        'pedidos': [{**p.detalhes, 'id': p.id, 'cliente': p.cliente_nome,
                     'dataEntrega': p.data_entrega, 'status': p.status} for p in orders],
        'entradas': [{'id': e.id, **e.detalhes} for e in db.scalars(select(Entrada).order_by(Entrada.id)).all()]
    }

@router.get('/health')
def health(db: Session = Depends(get_db)):
    db.execute(text('SELECT 1'))
    return {'status': 'ok'}

@router.get('/catalogo')
def get_catalog(db: Session = Depends(get_db)):
    return catalog(db)

@router.post('/entradas', status_code=201)
def stock_entry(data: StockEntry, db: Session = Depends(get_db)):
    with db.begin():
        if data.insumoId == 'novo':
            if not data.nome.strip():
                raise HTTPException(422, 'Informe o nome do insumo.')
            if any(i.nome.casefold() == data.nome.casefold() for i in db.scalars(select(Insumo)).all()):
                raise HTTPException(409, 'Esse insumo já existe.')
            item = Insumo(nome=data.nome, quantidade_embalagem=1, quantidade_estoque=0,
                          alerta_baixo=data.alertaBaixo, preco_compra=data.custo)
            db.add(item)
            db.flush()
        else:
            item = db.scalar(select(Insumo).where(Insumo.id == data.insumoId).with_for_update())
            if item is None:
                raise HTTPException(404, 'Insumo não encontrado.')
        item.quantidade_estoque += data.quantidade
        item.preco_compra = data.custo * item.quantidade_embalagem
        db.add(Entrada(insumo_id=item.id, detalhes={
            'insumoId': item.id, 'nome': item.nome, 'quantidade': float(data.quantidade),
            'custo': float(data.custo), 'data': datetime.now(timezone.utc).isoformat()}))
    return catalog(db)

def save_recipe(data, db, id=None):
    with db.begin():
        for ingredient in data.ingredientes:
            require(db, Insumo, ingredient.insumoId)
        product = require(db, Produto, id) if id is not None else Produto()
        product.nome, product.preco_venda, product.preparo = data.nome, data.precoVenda, data.preparo
        product.insumos = [ReceitaInsumo(insumo_id=i.insumoId, quantidade_usada=i.quantidade) for i in data.ingredientes]
        db.add(product)
    return catalog(db)

@router.post('/produtos', status_code=201)
def create_recipe(data: Recipe, db: Session = Depends(get_db)):
    return save_recipe(data, db)

@router.put('/produtos/{id}')
def update_recipe(id: int, data: Recipe, db: Session = Depends(get_db)):
    return save_recipe(data, db, id)

@router.post('/pedidos', status_code=201)
def create_order(data: Order, db: Session = Depends(get_db)):
    with db.begin():
        stock = {i.id: i for i in db.scalars(select(Insumo).order_by(Insumo.id).with_for_update()).all()}
        needed, items = {}, []
        subtotal = Decimal(0)
        for row in data.produtos:
            product = require(db, Produto, row.id)
            if not product.insumos:
                raise HTTPException(422, f'Cadastre os ingredientes de {product.nome}.')
            for ingredient in product.insumos:
                needed[ingredient.insumo_id] = needed.get(ingredient.insumo_id, Decimal(0)) + ingredient.quantidade_usada * row.quantidade
            subtotal += product.preco_venda * row.quantidade
            items.append({'id': product.id, 'nome': product.nome, 'quantidade': row.quantidade, 'precoVenda': float(product.preco_venda)})
        if data.desconto > subtotal + data.taxa:
            raise HTTPException(422, 'O desconto supera o valor do pedido.')
        consumed = []
        for id, quantity in needed.items():
            ingredient = stock[id]
            if ingredient.quantidade_estoque < quantity:
                raise HTTPException(409, f'Estoque insuficiente de {ingredient.nome}. Atualize a página.')
            ingredient.quantidade_estoque -= quantity
            consumed.append({'insumoId': id, 'nome': ingredient.nome, 'quantidade': float(quantity)})
        total = round(subtotal + data.taxa - data.desconto, 2)
        if data.sinalPrevisto > total:
            raise HTTPException(422, 'O sinal supera o total do pedido.')
        details = data.model_dump(mode='json', exclude={'cliente', 'dataEntrega', 'produtos'})
        details.update(produtos=items, total=float(total), insumosConsumidos=consumed,
                       itens=', '.join(f"{i['quantidade']}x {i['nome']}" for i in items),
                       criadoEm=datetime.now(timezone.utc).isoformat())
        db.add(Pedido(cliente_nome=data.cliente, data_entrega=data.dataEntrega.isoformat(), status='pendente', detalhes=details,
                      itens=[ItemPedido(produto_id=i['id'], quantidade=i['quantidade'], preco_unitario=Decimal(str(i['precoVenda']))) for i in items]))
    return catalog(db)

@router.patch('/pedidos/{id}/status')
def change_status(id: int, data: StatusUpdate, db: Session = Depends(get_db)):
    with db.begin():
        require(db, Pedido, id).status = data.status
    return catalog(db)

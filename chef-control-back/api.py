from datetime import datetime, timezone
from decimal import Decimal
from fractions import Fraction
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, text
from sqlalchemy.orm import Session
from database import get_db
from models import Entrada, Insumo, ItemPedido, Pedido, Produto, ReceitaInsumo
from schemas import Order, Recipe, StockEntry, StatusUpdate
from units import convert, quantity, money

router = APIRouter(prefix='/api')

def require(db, model, id):
    item = db.get(model, id)
    if item is None:
        raise HTTPException(404, 'Registro não encontrado.')
    return item

def catalog(db):
    ingredients = db.scalars(select(Insumo).order_by(Insumo.id)).all()
    costs = {i.id: i.preco_compra / i.quantidade_embalagem if i.quantidade_embalagem else Decimal(0) for i in ingredients}
    ingredient_units = {i.id: i.unidade_medida for i in ingredients}
    packages = {i.id: i for i in ingredients}
    orders = db.scalars(select(Pedido).order_by(Pedido.id)).all()
    month = datetime.now(timezone.utc).strftime('%Y-%m')
    sales = {}
    for order in orders:
        if order.detalhes.get('criadoEm', '').startswith(month):
            for item in order.detalhes.get('produtos', []):
                sales[item['id']] = sales.get(item['id'], 0) + item['quantidade']
    return {
        'insumos': [{'id': i.id, 'nome': i.nome, 'quantidade': float(i.quantidade_estoque),
                     'alertaBaixo': float(i.alerta_baixo), 'custo': float(costs[i.id]),
                     'unidade': i.unidade_medida, 'quantidadeEmbalagem': float(i.quantidade_embalagem),
                     'precoEmbalagem': float(i.preco_compra)} for i in ingredients],
        'produtos': [{'id': p.id, 'nome': p.nome, 'precoVenda': float(p.preco_venda),
                      'preparo': p.preparo, 'modoCusto': 'insumos', 'vendasMes': sales.get(p.id, 0),
                      'ingredientes': [{'insumoId': i.insumo_id, 'quantidade': float(i.quantidade_usada), 'unidade': ingredient_units[i.insumo_id]} for i in p.insumos],
                      'custoCalculado': float(money(sum((Fraction(packages[i.insumo_id].preco_compra) * Fraction(i.quantidade_usada) / Fraction(packages[i.insumo_id].quantidade_embalagem) for i in p.insumos), Fraction(0))))}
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
    if (data.quantidadeEmbalagem is None) != (data.precoEmbalagem is None):
        raise HTTPException(422, 'Informe o conteúdo e o preço de cada embalagem.')
    if data.quantidadeEmbalagem is None and data.custo is None:
        raise HTTPException(422, 'Informe o preço da embalagem ou o custo por unidade.')
    with db.begin():
        if data.insumoId == 'novo':
            if not data.nome.strip():
                raise HTTPException(422, 'Informe o nome do insumo.')
            if any(i.nome.casefold() == data.nome.casefold() for i in db.scalars(select(Insumo)).all()):
                raise HTTPException(409, 'Esse insumo já existe.')
            item = Insumo(nome=data.nome, unidade_medida=data.unidade or 'un', quantidade_embalagem=1, quantidade_estoque=0,
                          alerta_baixo=data.alertaBaixo, preco_compra=0)
            db.add(item)
            db.flush()
        else:
            item = db.scalar(select(Insumo).where(Insumo.id == data.insumoId).with_for_update())
            if item is None:
                raise HTTPException(404, 'Insumo não encontrado.')
        target = data.unidade or item.unidade_medida
        package_size = quantity(data.quantidadeEmbalagem) if data.quantidadeEmbalagem is not None else item.quantidade_embalagem
        if package_size <= 0:
            raise HTTPException(422, 'O conteúdo da embalagem deve ser maior que zero.')
        if target != item.unidade_medida:
            if item.unidade_medida == 'un':
                if data.conversaoEstoque is None:
                    raise HTTPException(422, 'Informe o que representam as quantidades já cadastradas.')
                if data.conversaoEstoque == 'embalagens' and data.quantidadeEmbalagem is None:
                    raise HTTPException(422, 'Informe o conteúdo da embalagem para converter o estoque.')
                factor = package_size if data.conversaoEstoque == 'embalagens' else Decimal(1)
            else:
                factor = convert(Decimal(1), item.unidade_medida, target)
            converted_stock = quantity(item.quantidade_estoque * factor)
            converted_alert = quantity(item.alerta_baixo * factor)
            if (item.quantidade_estoque > 0 and converted_stock <= 0) or (item.alerta_baixo > 0 and converted_alert <= 0):
                raise HTTPException(422, 'A unidade escolhida deixaria o estoque ou alerta abaixo da precisão permitida.')
            item.quantidade_estoque = converted_stock
            item.alerta_baixo = converted_alert
            for recipe in db.scalars(select(ReceitaInsumo).where(ReceitaInsumo.insumo_id == item.id)).all():
                converted = quantity(recipe.quantidade_usada * factor)
                if converted <= 0:
                    raise HTTPException(422, 'A conversão deixaria uma receita abaixo da precisão do estoque.')
                recipe.quantidade_usada = converted
            if data.quantidadeEmbalagem is None:
                package_size = quantity(package_size * factor)
            item.unidade_medida = target
        if package_size <= 0:
            raise HTTPException(422, 'O conteúdo da embalagem ficou abaixo da precisão permitida.')
        received = quantity(data.quantidade)
        if received <= 0:
            raise HTTPException(422, 'A quantidade recebida é menor que a precisão do estoque.')
        item.quantidade_estoque += received
        item.quantidade_embalagem = package_size
        package_price = data.precoEmbalagem if data.precoEmbalagem is not None else data.custo * package_size
        item.preco_compra = quantity(package_price)
        if package_price > 0 and item.preco_compra <= 0:
            raise HTTPException(422, 'O preço da embalagem ficou abaixo da precisão permitida.')
        cost = item.preco_compra / package_size
        db.add(Entrada(insumo_id=item.id, detalhes={
            'insumoId': item.id, 'nome': item.nome, 'quantidade': float(received),
            'unidade': target, 'quantidadeEmbalagem': float(package_size), 'precoEmbalagem': float(item.preco_compra),
            'custo': float(cost), 'valorTotal': float(money(Fraction(received) * Fraction(item.preco_compra) / Fraction(package_size))), 'data': datetime.now(timezone.utc).isoformat()}))
    return catalog(db)

def save_recipe(data, db, id=None):
    with db.begin():
        ingredients = []
        for ingredient in data.ingredientes:
            item = require(db, Insumo, ingredient.insumoId)
            used = convert(ingredient.quantidade, ingredient.unidade or item.unidade_medida, item.unidade_medida)
            ingredients.append(ReceitaInsumo(insumo_id=ingredient.insumoId, quantidade_usada=used))
        product = require(db, Produto, id) if id is not None else Produto()
        product.nome, product.preco_venda, product.preparo = data.nome, data.precoVenda, data.preparo
        product.insumos = ingredients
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
            consumed.append({'insumoId': id, 'nome': ingredient.nome, 'quantidade': float(quantity), 'unidade': ingredient.unidade_medida})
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

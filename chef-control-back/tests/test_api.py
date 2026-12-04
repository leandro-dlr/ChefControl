import os
import tempfile
import unittest
from pathlib import Path

# A separate temporary database; never opens the development database.
temp = tempfile.TemporaryDirectory()
os.environ['DATABASE_URL'] = f"sqlite:///{(Path(temp.name) / 'test.db').as_posix()}"
from fastapi.testclient import TestClient
from main import app
from database import Base, engine

def tearDownModule():
    engine.dispose()
    temp.cleanup()


class IntegrationTest(unittest.TestCase):
    def setUp(self):
        Base.metadata.drop_all(engine)
        self.context = TestClient(app)
        self.client = self.context.__enter__()

    def tearDown(self):
        self.context.__exit__(None, None, None)

    def setup_recipe(self):
        response = self.client.post('/api/entradas', json={
            'insumoId': 'novo', 'nome': 'Farinha (g)', 'quantidade': 100,
            'custo': 0.5, 'alertaBaixo': 10})
        self.assertEqual(response.status_code, 201, response.text)
        ingredient = response.json()['insumos'][0]
        response = self.client.post('/api/produtos', json={
            'nome': 'Bolo', 'precoVenda': 20,
            'ingredientes': [{'insumoId': ingredient['id'], 'quantidade': 30}]})
        self.assertEqual(response.status_code, 201, response.text)
        product = response.json()['produtos'][0]
        self.assertEqual(product['custoCalculado'], 15)
        return product

    def test_persistence_order_stock_and_status(self):
        product = self.setup_recipe()
        response = self.client.post('/api/pedidos', json={
            'cliente': 'Ana', 'dataEntrega': '2099-12-01', 'total': 0,
            'produtos': [{'id': product['id'], 'quantidade': 2, 'precoVenda': 0}]})
        self.assertEqual(response.status_code, 201, response.text)
        result = response.json()
        self.assertEqual(result['insumos'][0]['quantidade'], 40)
        order = result['pedidos'][0]
        self.assertEqual(order['total'], 40)
        response = self.client.patch(f"/api/pedidos/{order['id']}/status", json={'status': 'entregue'})
        self.assertEqual(response.status_code, 200, response.text)
        persisted = self.client.get('/api/catalogo').json()
        self.assertEqual(persisted['pedidos'][0]['status'], 'entregue')
        self.assertEqual(persisted['insumos'][0]['quantidade'], 40)

    def test_shortage_and_validation_do_not_consume_stock(self):
        product = self.setup_recipe()
        response = self.client.post('/api/pedidos', json={
            'cliente': 'Ana', 'dataEntrega': '2099-12-01',
            'produtos': [{'id': product['id'], 'quantidade': 4}]})
        self.assertEqual(response.status_code, 409, response.text)
        response = self.client.post('/api/pedidos', json={
            'cliente': 'Ana', 'dataEntrega': '2099-12-01', 'sinalPrevisto': 100,
            'produtos': [{'id': product['id'], 'quantidade': 1}]})
        self.assertEqual(response.status_code, 422, response.text)
        result = self.client.get('/api/catalogo').json()
        self.assertEqual(result['insumos'][0]['quantidade'], 100)
        self.assertEqual(result['pedidos'], [])

    def test_invalid_recipe_and_status(self):
        response = self.client.post('/api/produtos', json={
            'nome': 'Inválido', 'precoVenda': 10, 'ingredientes': [{'insumoId': 999, 'quantidade': 1}]})
        self.assertEqual(response.status_code, 404, response.text)
        response = self.client.patch('/api/pedidos/999/status', json={'status': 'inexistente'})
        self.assertEqual(response.status_code, 422, response.text)

    def package(self, unit='g', size=100, price=10, stock=100, name='Farinha'):
        response = self.client.post('/api/entradas', json={
            'insumoId': 'novo', 'nome': name, 'quantidade': stock, 'unidade': unit,
            'quantidadeEmbalagem': size, 'precoEmbalagem': price, 'alertaBaixo': 1})
        self.assertEqual(response.status_code, 201, response.text)
        return next(i for i in response.json()['insumos'] if i['nome'] == name)

    def recipe(self, ingredient_id, amount=30, unit='g'):
        response = self.client.post('/api/produtos', json={
            'nome': 'Bolo', 'precoVenda': 20,
            'ingredientes': [{'insumoId': ingredient_id, 'quantidade': amount, 'unidade': unit}]})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()['produtos'][-1]

    def test_package_portion_cost_and_consumption(self):
        item = self.package()
        self.assertEqual(item['quantidadeEmbalagem'], 100)
        self.assertEqual(item['precoEmbalagem'], 10)
        self.assertEqual(item['custo'], 0.1)
        product = self.recipe(item['id'])
        self.assertEqual(product['custoCalculado'], 3)
        response = self.client.post('/api/pedidos', json={
            'cliente': 'Ana', 'dataEntrega': '2099-12-01',
            'produtos': [{'id': product['id'], 'quantidade': 2}]})
        self.assertEqual(response.status_code, 201, response.text)
        self.assertEqual(response.json()['insumos'][0]['quantidade'], 40)
        self.assertEqual(response.json()['pedidos'][0]['insumosConsumidos'][0]['unidade'], 'g')
        persisted = self.client.get('/api/catalogo').json()
        self.assertEqual(persisted['produtos'][0]['ingredientes'][0], {'insumoId': item['id'], 'quantidade': 30, 'unidade': 'g'})

    def test_converts_grams_to_kilograms_and_millilitres_to_litres(self):
        for unit, recipe_unit, price, expected_cost, name in [
            ('kg', 'g', 8, 0.24, 'Farinha'), ('l', 'ml', 5, 0.15, 'Leite'),
        ]:
            with self.subTest(unit=unit):
                item = self.package(unit=unit, size=1, price=price, stock=1, name=name)
                product = self.recipe(item['id'], unit=recipe_unit)
                self.assertEqual(product['custoCalculado'], expected_cost)
                self.assertEqual(product['ingredientes'][0]['quantidade'], 0.03)

    def test_keeps_per_unit_cost_for_counted_ingredients(self):
        item = self.package(unit='un', size=12, price=12, stock=12, name='Ovos')
        self.assertEqual(self.recipe(item['id'], amount=2, unit='un')['custoCalculado'], 2)

    def test_rounds_only_final_money_total(self):
        item = self.package(size=3, price=0.01, stock=100)
        self.assertEqual(self.recipe(item['id'], amount=1.5)['custoCalculado'], 0.01)
        response = self.client.post('/api/produtos', json={
            'nome': 'Duas porções', 'precoVenda': 1,
            'ingredientes': [{'insumoId': item['id'], 'quantidade': 0.5, 'unidade': 'g'},
                             {'insumoId': item['id'], 'quantidade': 1, 'unidade': 'g'}]})
        self.assertEqual(response.status_code, 201, response.text)
        self.assertEqual(response.json()['produtos'][-1]['custoCalculado'], 0.01)

    def test_does_not_truncate_cost_before_calculating_portion(self):
        item = self.package(size=2000000, price=1, stock=2000000)
        self.assertEqual(self.recipe(item['id'], amount=1000000)['custoCalculado'], 0.5)

    def test_rejects_incompatible_dimensions_and_invalid_package(self):
        item = self.package()
        response = self.client.post('/api/produtos', json={
            'nome': 'Inválida', 'precoVenda': 20,
            'ingredientes': [{'insumoId': item['id'], 'quantidade': 30, 'unidade': 'ml'}]})
        self.assertEqual(response.status_code, 422, response.text)
        for fields in [{'quantidadeEmbalagem': 0, 'precoEmbalagem': 10}, {'quantidadeEmbalagem': 100}, {}]:
            response = self.client.post('/api/entradas', json={'insumoId': item['id'], 'quantidade': 100, **fields})
            self.assertEqual(response.status_code, 422, response.text)
        result = self.client.get('/api/catalogo').json()
        self.assertEqual(result['produtos'], [])
        self.assertEqual(result['insumos'][0]['quantidade'], 100)

    def test_legacy_count_requires_explicit_measure_interpretation(self):
        product = self.setup_recipe()
        item = self.client.get('/api/catalogo').json()['insumos'][0]
        payload = {'insumoId': item['id'], 'quantidade': 100, 'unidade': 'g',
                   'quantidadeEmbalagem': 100, 'precoEmbalagem': 50}
        response = self.client.post('/api/entradas', json=payload)
        self.assertEqual(response.status_code, 422, response.text)
        original = self.client.get('/api/catalogo').json()
        self.assertEqual(original['insumos'][0]['quantidade'], 100)
        self.assertEqual(original['insumos'][0]['unidade'], 'un')
        response = self.client.post('/api/entradas', json={**payload, 'conversaoEstoque': 'medida'})
        self.assertEqual(response.status_code, 201, response.text)
        result = response.json()
        self.assertEqual(result['insumos'][0]['quantidade'], 200)
        self.assertEqual(result['produtos'][0]['ingredientes'][0]['quantidade'], 30)
        self.assertEqual(result['produtos'][0]['custoCalculado'], product['custoCalculado'])

    def test_legacy_packages_convert_stock_alert_and_recipes_atomically(self):
        item = self.package(unit='un', size=1, price=10, stock=2)
        self.recipe(item['id'], amount=0.3, unit='un')
        response = self.client.post('/api/entradas', json={
            'insumoId': item['id'], 'quantidade': 100, 'unidade': 'g',
            'quantidadeEmbalagem': 100, 'precoEmbalagem': 10, 'conversaoEstoque': 'embalagens'})
        self.assertEqual(response.status_code, 201, response.text)
        result = response.json()
        self.assertEqual(result['insumos'][0]['quantidade'], 300)
        self.assertEqual(result['insumos'][0]['alertaBaixo'], 100)
        self.assertEqual(result['produtos'][0]['ingredientes'][0]['quantidade'], 30)
        self.assertEqual(result['produtos'][0]['custoCalculado'], 3)

    def test_switching_compatible_stock_units_preserves_physical_quantities(self):
        item = self.package(size=1000, price=8, stock=1000)
        self.recipe(item['id'])
        response = self.client.post('/api/entradas', json={
            'insumoId': item['id'], 'quantidade': 1, 'unidade': 'kg',
            'quantidadeEmbalagem': 1, 'precoEmbalagem': 8})
        self.assertEqual(response.status_code, 201, response.text)
        result = response.json()
        self.assertEqual(result['insumos'][0]['quantidade'], 2)
        self.assertEqual(result['produtos'][0]['ingredientes'][0]['quantidade'], 0.03)
        self.assertEqual(result['produtos'][0]['custoCalculado'], 0.24)

    def test_conversion_never_silently_discards_existing_stock(self):
        item = self.package(stock=0.000001)
        response = self.client.post('/api/entradas', json={
            'insumoId': item['id'], 'quantidade': 1, 'unidade': 'kg',
            'quantidadeEmbalagem': 1, 'precoEmbalagem': 10})
        self.assertEqual(response.status_code, 422, response.text)
        persisted = self.client.get('/api/catalogo').json()
        self.assertEqual(persisted['insumos'][0]['quantidade'], 0.000001)
        self.assertEqual(persisted['insumos'][0]['unidade'], 'g')
        self.assertEqual(len(persisted['entradas']), 1)

    def order(self, product_id, **fields):
        return self.client.post('/api/pedidos', json={
            'cliente': 'Ana', 'dataEntrega': '2099-12-01',
            'produtos': [{'id': product_id, 'quantidade': 1}], **fields})

    def test_rejects_past_date_and_invalid_phone(self):
        product = self.recipe(self.package()['id'])
        for fields in [{'dataEntrega': '2020-01-01'}, {'telefone': 'abcdef'}, {'telefone': '123'}]:
            response = self.order(product['id'], **fields)
            self.assertEqual(response.status_code, 422, response.text)
        response = self.order(product['id'], telefone='+55 (85) 98765-4321')
        self.assertEqual(response.status_code, 201, response.text)

    def test_deleting_orders_optionally_returns_stock(self):
        product = self.recipe(self.package()['id'])
        for restore, expected in [('true', 100), ('false', 70)]:
            order = self.order(product['id']).json()['pedidos'][-1]
            response = self.client.delete(f"/api/pedidos/{order['id']}?devolverEstoque={restore}")
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()['pedidos'], [])
            self.assertEqual(response.json()['insumos'][0]['quantidade'], expected)

    def test_deletion_respects_references(self):
        item = self.package()
        product = self.recipe(item['id'])
        order = self.order(product['id']).json()['pedidos'][0]
        self.assertEqual(self.client.delete(f"/api/produtos/{product['id']}").status_code, 409)
        self.assertEqual(self.client.delete(f"/api/insumos/{item['id']}").status_code, 409)
        for path in [f"/api/pedidos/{order['id']}", f"/api/produtos/{product['id']}", f"/api/insumos/{item['id']}"]:
            response = self.client.delete(path)
            self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual([result[key] for key in ('insumos', 'produtos', 'pedidos', 'entradas')], [[], [], [], []])

    def test_reversing_latest_entry_restores_stock_and_package(self):
        item = self.package(size=1000, price=8, stock=1000)
        response = self.client.post('/api/entradas', json={
            'insumoId': item['id'], 'quantidade': 1, 'unidade': 'kg',
            'quantidadeEmbalagem': 1, 'precoEmbalagem': 1050})
        first, second = response.json()['entradas']
        self.assertEqual(self.client.delete(f"/api/entradas/{first['id']}").status_code, 409)
        response = self.client.delete(f"/api/entradas/{second['id']}")
        self.assertEqual(response.status_code, 200, response.text)
        restored = response.json()['insumos'][0]
        self.assertEqual((restored['quantidade'], restored['quantidadeEmbalagem'], restored['precoEmbalagem']), (1, 1, 8))

    def test_reversal_never_leaves_negative_stock(self):
        item = self.package()
        self.order(self.recipe(item['id'])['id'])
        entry = self.client.get('/api/catalogo').json()['entradas'][0]
        self.assertEqual(self.client.delete(f"/api/entradas/{entry['id']}").status_code, 409)
        self.assertEqual(self.client.get('/api/catalogo').json()['insumos'][0]['quantidade'], 70)


if __name__ == '__main__':
    unittest.main()

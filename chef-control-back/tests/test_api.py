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
            'cliente': 'Ana', 'dataEntrega': '2026-12-01', 'total': 0,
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
            'cliente': 'Ana', 'dataEntrega': '2026-12-01',
            'produtos': [{'id': product['id'], 'quantidade': 4}]})
        self.assertEqual(response.status_code, 409, response.text)
        response = self.client.post('/api/pedidos', json={
            'cliente': 'Ana', 'dataEntrega': '2026-12-01', 'sinalPrevisto': 100,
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


if __name__ == '__main__':
    unittest.main()

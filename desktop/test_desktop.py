import json
from pathlib import Path
import tempfile
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from launcher import LocalServer, create_app


class DesktopTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.app = create_app(Path(cls.temp.name))

    @classmethod
    def tearDownClass(cls):
        from database import engine
        engine.dispose()
        cls.temp.cleanup()

    def setUp(self):
        self.server = LocalServer(self.app, port=0)
        self.server.start()

    def tearDown(self):
        self.server.stop()

    def test_ui_api_and_local_bind(self):
        self.assertEqual(self.server.socket.getsockname()[0], '127.0.0.1')
        with urlopen(self.server.url) as response:
            self.assertIn(b'<div id="root"></div>', response.read())
        with urlopen(self.server.url + '/api/health') as response:
            self.assertEqual(json.load(response), {'status': 'ok'})
        with urlopen(self.server.url + '/api/catalogo') as response:
            self.assertEqual(set(json.load(response)), {'insumos', 'produtos', 'pedidos', 'entradas'})

    def test_rejects_foreign_origin_and_host(self):
        for headers, status in [({'Origin': 'https://outside.example'}, 403),
                                ({'Host': 'outside.example'}, 400)]:
            with self.assertRaises(HTTPError) as error:
                urlopen(Request(self.server.url + '/api/catalogo', headers=headers))
            self.assertEqual(error.exception.code, status)

    def test_stock_survives_server_restart(self):
        body = json.dumps({'insumoId': 'novo', 'nome': 'Farinha de teste desktop',
                           'quantidade': 100, 'custo': 0.1, 'alertaBaixo': 10}).encode()
        with urlopen(Request(self.server.url + '/api/entradas', data=body,
                             headers={'Content-Type': 'application/json'})) as response:
            self.assertEqual(response.status, 201)
        self.server.stop()
        self.server = LocalServer(self.app, port=0)
        self.server.start()
        with urlopen(self.server.url + '/api/catalogo') as response:
            ingredients = json.load(response)['insumos']
        self.assertEqual(ingredients[0]['nome'], 'Farinha de teste desktop')
        self.assertEqual(ingredients[0]['quantidade'], 100)
        self.assertTrue((Path(self.temp.name) / 'chefcontrol.db').is_file())


if __name__ == '__main__':
    unittest.main()

"""Local Windows application: embedded API, SQLite and a persistent WebView2 window."""
import argparse
import ctypes
import json
import logging
from logging.handlers import RotatingFileHandler
import os
from pathlib import Path
import socket
import sys
import threading
import time
from urllib.request import urlopen

PORT = 18764  # A stable origin preserves the profile and drafts across launches.
MUTEX = 'ChefControl.Desktop'
ROOT = Path(__file__).resolve().parent.parent


def default_data_dir():
    return Path(os.environ['LOCALAPPDATA']) / 'ChefControl'


def frontend_dir():
    if getattr(sys, 'frozen', False):
        return Path(sys._MEIPASS) / 'frontend'
    return ROOT / 'chef-control-front' / 'dist'


def configure_logging(data_dir):
    handler = RotatingFileHandler(data_dir / 'chefcontrol.log', maxBytes=1_000_000,
                                  backupCount=3, encoding='utf-8')
    logging.basicConfig(level=logging.INFO, handlers=[handler],
                        format='%(asctime)s %(levelname)s %(name)s: %(message)s', force=True)


def create_app(data_dir):
    # Set this before importing SQLAlchemy. A packaged app never reads a developer's .env.
    os.environ['DATABASE_URL'] = f"sqlite:///{(data_dir / 'chefcontrol.db').as_posix()}"
    if not getattr(sys, 'frozen', False):
        sys.path.insert(0, str(ROOT / 'chef-control-back'))
    from fastapi import FastAPI, Request
    from fastapi.responses import JSONResponse
    from fastapi.staticfiles import StaticFiles
    from starlette.middleware.trustedhost import TrustedHostMiddleware
    from main import app as api_app
    from api import router

    assets = frontend_dir()
    if not (assets / 'index.html').is_file():
        raise RuntimeError('Interface não encontrada. Gere o frontend com npm run build.')
    app = FastAPI(lifespan=api_app.router.lifespan_context, docs_url=None,
                  redoc_url=None, openapi_url=None)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=['127.0.0.1'])

    @app.middleware('http')
    async def local_origin_only(request: Request, call_next):
        origin = request.headers.get('origin')
        if origin and origin != f"http://{request.headers.get('host')}":
            return JSONResponse({'detail': 'Acesso permitido apenas pelo aplicativo local.'}, status_code=403)
        return await call_next(request)

    app.include_router(router)
    app.mount('/', StaticFiles(directory=assets, html=True), name='interface')
    return app


class LocalServer:
    def __init__(self, app, port=PORT):
        import uvicorn
        self.socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            self.socket.bind(('127.0.0.1', port))
            self.socket.listen(128)
        except BaseException:
            self.socket.close()
            raise
        self.port = self.socket.getsockname()[1]
        self.url = f'http://127.0.0.1:{self.port}'
        self.server = uvicorn.Server(uvicorn.Config(app, host='127.0.0.1', port=self.port,
            loop='asyncio', http='h11', ws='none', lifespan='on', log_config=None,
            access_log=False, use_colors=False))
        self.thread = threading.Thread(target=self.server.run, kwargs={'sockets': [self.socket]},
                                       daemon=True, name='ChefControl-API')

    def start(self):
        self.thread.start()
        deadline = time.monotonic() + 30
        while time.monotonic() < deadline:
            if not self.thread.is_alive():
                raise RuntimeError('O servidor local não conseguiu iniciar. Consulte chefcontrol.log.')
            if self.server.started:
                with urlopen(f'{self.url}/api/health', timeout=5) as response:
                    if json.load(response).get('status') == 'ok':
                        return
            time.sleep(0.05)
        raise RuntimeError('O servidor local demorou demais para iniciar.')

    def stop(self):
        self.server.should_exit = True
        if self.thread.is_alive():
            self.thread.join(timeout=10)
        self.socket.close()
        from database import engine
        engine.dispose()


def single_instance():
    kernel = ctypes.WinDLL('kernel32', use_last_error=True)
    kernel.CreateMutexW.argtypes = [ctypes.c_void_p, ctypes.c_bool, ctypes.c_wchar_p]
    kernel.CreateMutexW.restype = ctypes.c_void_p
    handle = kernel.CreateMutexW(None, False, MUTEX)
    if not handle:
        raise ctypes.WinError(ctypes.get_last_error())
    if ctypes.get_last_error() == 183:
        ctypes.windll.user32.MessageBoxW(None, 'O ChefControl já está aberto. Acesse sua janela na barra de tarefas.',
                                       'ChefControl', 0x40)
        kernel.CloseHandle(ctypes.c_void_p(handle))
        return None
    return handle


def run(data_dir, *, smoke=False, smoke_ui=False, on_loaded=None, hidden=False):
    data_dir.mkdir(parents=True, exist_ok=True)
    # A interface é em português: datas e números seguem pt-BR mesmo em um Windows em outro idioma.
    os.environ.setdefault('WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS', '--lang=pt-BR')
    configure_logging(data_dir)
    server = LocalServer(create_app(data_dir), port=0 if (smoke or smoke_ui) else PORT)
    try:
        server.start()
        if smoke:
            with urlopen(server.url, timeout=5) as response:
                assert b'<div id="root"></div>' in response.read()
            with urlopen(f'{server.url}/api/catalogo', timeout=5) as response:
                assert set(json.load(response)) == {'insumos', 'produtos', 'pedidos', 'entradas'}
            (data_dir / 'smoke-result.json').write_text(json.dumps({'status': 'ok',
                'database': str(data_dir / 'chefcontrol.db'), 'interface': str(frontend_dir())}), encoding='utf-8')
            return
        import webview
        from window_chrome import WindowChrome
        chrome = None
        def add_window_chrome():
            nonlocal chrome
            assets_root = Path(sys._MEIPASS) if getattr(sys, 'frozen', False) else ROOT / 'build'
            chrome = WindowChrome(window, assets_root / 'chefcontrol.png')
        ui_errors = []
        def check_native_window(window, server):
            try:
                deadline = time.monotonic() + 30
                while time.monotonic() < deadline:
                    if window.evaluate_js('!!document.querySelector("#root h1")'):
                        result = window.evaluate_js('({ title: document.title, heading: document.querySelector("#root h1").textContent })')
                        assert 'ChefControl' in result['title'], result
                        bounds = window.native.Bounds
                        screen = window.native.old_screen.Bounds
                        result['fullscreen'] = bool(window.native.is_fullscreen)
                        result['borderStyle'] = str(window.native.FormBorderStyle)
                        result['bounds'] = [bounds.X, bounds.Y, bounds.Width, bounds.Height]
                        result['screenBounds'] = [screen.X, screen.Y, screen.Width, screen.Height]
                        assert result['fullscreen'] and result['borderStyle'] == 'None', result
                        assert result['bounds'] == result['screenBounds'], result
                        assert chrome is not None
                        assert window.native.browser.webview.Top == chrome.bar.Height
                        result['titleBarHeight'] = chrome.bar.Height
                        chrome.click('maximize')
                        assert not window.native.is_fullscreen
                        assert str(window.native.FormBorderStyle) == 'None'
                        assert chrome.buttons['maximize'].AccessibleName == 'Maximizar janela'
                        chrome.click('maximize')
                        assert window.native.is_fullscreen
                        assert chrome.buttons['maximize'].AccessibleName == 'Restaurar janela'
                        chrome.click('minimize')
                        assert str(window.native.WindowState) == 'Minimized'
                        chrome.restore_after_minimize()
                        result['windowControls'] = 'restore, fullscreen, minimize, close'
                        from System.Drawing import Bitmap
                        from System.Drawing.Imaging import ImageFormat
                        def capture():
                            image = Bitmap(chrome.bar.Width, chrome.bar.Height)
                            try:
                                chrome.bar.DrawToBitmap(image, chrome.bar.ClientRectangle)
                                image.Save(str(data_dir / 'titlebar-preview.png'), ImageFormat.Png)
                            finally:
                                image.Dispose()
                        chrome.invoke(capture)
                        (data_dir / 'smoke-ui-result.json').write_text(json.dumps({'status': 'ok', **result}), encoding='utf-8')
                        return
                    time.sleep(0.1)
                raise RuntimeError('A interface não abriu na janela nativa.')
            except Exception as error:
                ui_errors.append(error)
            finally:
                if chrome:
                    chrome.click('close')
                else:
                    window.destroy()
        if smoke_ui:
            hidden = True
            on_loaded = check_native_window
        window = webview.create_window('ChefControl', server.url, width=1360, height=900,
            min_size=(900, 640), background_color='#FAF6EF', text_select=True,
            zoomable=True, hidden=hidden, fullscreen=True, frameless=True, easy_drag=False)
        window.events.before_show += add_window_chrome
        if on_loaded:
            window.events.loaded += lambda: on_loaded(window, server)
        timeout = threading.Timer(45, window.destroy) if smoke_ui else None
        if timeout:
            timeout.daemon = True
            timeout.start()
        try:
            icon_path = Path(sys._MEIPASS) / 'chefcontrol.ico' if getattr(sys, 'frozen', False) else ROOT / 'build' / 'chefcontrol.ico'
            webview.start(gui='edgechromium', private_mode=False, storage_path=str(data_dir / 'webview'),
                          debug=False, icon=str(icon_path) if icon_path.is_file() else None)
        finally:
            if timeout:
                timeout.cancel()
        if ui_errors:
            raise ui_errors[0]
        if smoke_ui and not (data_dir / 'smoke-ui-result.json').is_file():
            raise RuntimeError('A janela nativa não concluiu a verificação.')
    finally:
        server.stop()


def main():
    parser = argparse.ArgumentParser(description='ChefControl local para Windows')
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--smoke-test', action='store_true', help='Verifica o pacote sem abrir janela')
    modes.add_argument('--smoke-ui', action='store_true', help='Verifica a renderização nativa em janela oculta')
    parser.add_argument('--data-dir', type=Path, help='Pasta isolada para testes')
    args = parser.parse_args()
    testing = args.smoke_test or args.smoke_ui
    if testing and not args.data_dir:
        parser.error('As verificações exigem --data-dir para proteger os dados de uso real')
    handle = None
    try:
        if not testing:
            handle = single_instance()
            if handle is None:
                return 0
        run((args.data_dir or default_data_dir()).resolve(), smoke=args.smoke_test, smoke_ui=args.smoke_ui)
        return 0
    except Exception as error:
        logging.exception('Falha ao iniciar o ChefControl')
        if not testing:
            ctypes.windll.user32.MessageBoxW(None,
                f'Não foi possível abrir o ChefControl.\n\n{error}\n\n'
                'Consulte o arquivo chefcontrol.log na pasta de dados. '
                'Verifique também se o Microsoft Edge WebView2 Runtime está instalado.', 'ChefControl', 0x10)
        return 1
    finally:
        if handle:
            ctypes.windll.kernel32.CloseHandle(ctypes.c_void_p(handle))


if __name__ == '__main__':
    sys.exit(main())

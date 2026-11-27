"""Exercise the real Windows renderer in isolated storage, including a second launch."""
import argparse
import json
import logging
from pathlib import Path
import threading
import time

from launcher import run

parser = argparse.ArgumentParser()
parser.add_argument('--data-dir', type=Path, required=True)
parser.add_argument('--phase', choices=['first', 'reopen'], required=True)
args = parser.parse_args()
errors = []
finished = threading.Event()


def wait_js(window, expression):
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        if window.evaluate_js(expression):
            return
        time.sleep(0.1)
    raise AssertionError(f'Tempo excedido: {expression}')


def loaded(window, server):
    logging.info('Janela carregada: fase %s', args.phase)
    try:
        if args.phase == 'first':
            wait_js(window, "!!document.querySelector('#setup-name')")
            window.evaluate_js("""(() => {
                const input = document.querySelector('#setup-name');
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Teste nativo');
                input.dispatchEvent(new Event('input', { bubbles: true }));
            })()""")
            time.sleep(0.1)
            window.evaluate_js("document.querySelector('button[type=submit]').click()")
            wait_js(window, "[...document.querySelectorAll('button')].some(b => b.textContent.includes('Concluir configuração'))")
            window.evaluate_js("[...document.querySelectorAll('button')].find(b => b.textContent.includes('Concluir configuração')).click()")
        wait_js(window, "document.body.textContent.includes('Olá, Teste nativo!')")
        profile = window.evaluate_js("JSON.parse(localStorage.getItem('chefcontrol-profile'))")
        assert profile['name'] == 'Teste nativo'
        assert window.get_current_url() == server.url + '/'
        (args.data_dir / f'ui-{args.phase}.json').write_text(
            json.dumps({'status': 'ok', 'name': profile['name'], 'url': server.url}), encoding='utf-8')
    except Exception as error:
        errors.append(str(error))
    finally:
        finished.set()
        window.destroy()


def watchdog():
    if not finished.wait(60):
        import os
        os._exit(2)


threading.Thread(target=watchdog, daemon=True).start()
run(args.data_dir.resolve(), on_loaded=loaded, hidden=True)
if errors:
    raise SystemExit('\n'.join(errors))

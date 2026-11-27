from pathlib import Path
from PyInstaller.utils.hooks import collect_submodules

root = Path(SPECPATH).parent
analysis = Analysis(
    [str(root / 'desktop' / 'launcher.py')],
    pathex=[str(root / 'chef-control-back')],
    binaries=[],
    datas=[(str(root / 'chef-control-front' / 'dist'), 'frontend'),
           (str(root / 'build' / 'chefcontrol.ico'), '.'),
           (str(root / 'build' / 'chefcontrol.png'), '.')],
    hiddenimports=collect_submodules('uvicorn') + ['webview.platforms.edgechromium',
        'webview.platforms.winforms', 'sqlalchemy.dialects.sqlite', 'sqlalchemy.dialects.postgresql.psycopg'],
    hookspath=[], hooksconfig={}, runtime_hooks=[],
    excludes=['tkinter', 'PyQt5', 'PyQt6', 'PySide2', 'PySide6'],
    noarchive=False,
)
pyz = PYZ(analysis.pure)
exe = EXE(pyz, analysis.scripts, [], exclude_binaries=True, name='ChefControl',
    debug=False, strip=False, upx=False, console=False,
    icon=str(root / 'build' / 'chefcontrol.ico'))
coll = COLLECT(exe, analysis.binaries, analysis.datas, strip=False, upx=False, name='ChefControl')

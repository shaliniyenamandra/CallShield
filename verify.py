"""Run from any directory with Node and Python. No downloads or live model required."""
from pathlib import Path
from subprocess import run
import sys

root = Path(__file__).resolve().parent
assets = root / 'local/app/src/main/assets'
for name in ('engine.js', 'cues.js'):
    if (root / 'web' / name).read_bytes() != (assets / name).read_bytes():
        sys.exit(f'{name} differs between web and Android')
for directory in (root / 'web', assets):
    run(['node', '--check', 'app.js'], cwd=directory, check=True)
run(['node', 'test-engine.cjs'], cwd=root / 'local', check=True)
run([sys.executable, '-m', 'unittest', 'discover', '-v'], cwd=root / 'local', check=True)

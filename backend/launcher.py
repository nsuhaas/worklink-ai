"""
Entry point used by PyInstaller to bundle the FastAPI server.
Run with: python launcher.py  (or as compiled binary)
"""
import os
import sys

if getattr(sys, 'frozen', False):
    os.chdir(os.path.dirname(sys.executable))

import uvicorn
from main import app  # pass the object directly — string refs break in PyInstaller bundles

if __name__ == '__main__':
    port = int(os.environ.get('BACKEND_PORT', '8000'))
    uvicorn.run(app, host='127.0.0.1', port=port, log_level='warning')

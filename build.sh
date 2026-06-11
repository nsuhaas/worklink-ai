#!/bin/bash
# Build script — produces a clickable .dmg for macOS.
# Run from the project root: ./build.sh

set -e
cd "$(dirname "$0")"

BACKEND_DIR="$(pwd)/backend"
FRONTEND_DIR="$(pwd)/frontend"

echo "▶ Step 1/4  Build React frontend"
cd "$FRONTEND_DIR"
npm install --silent
npm run build

echo "▶ Step 2/4  Copy React build → backend/static/"
rm -rf "$BACKEND_DIR/static"
mkdir -p "$BACKEND_DIR/static"
cp -r "$FRONTEND_DIR/dist/"* "$BACKEND_DIR/static/"

echo "▶ Step 3/4  Bundle Python backend with PyInstaller"
cd "$BACKEND_DIR"

# Activate venv if present
if [ -f ".venv/bin/activate" ]; then
  source .venv/bin/activate
  echo "   (using .venv)"
fi

pip install pyinstaller -q
pyinstaller copilot.spec --clean --noconfirm

echo "▶ Step 4/4  Package Electron app"
cd "$FRONTEND_DIR"
npm run electron:build

echo ""
echo "✅  Done!  Your app is at:"
echo "   $(pwd)/dist_electron/Enterprise AI Copilot.dmg"
echo ""
echo "Drag it to /Applications and double-click to launch."

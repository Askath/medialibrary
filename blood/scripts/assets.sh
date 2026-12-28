#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/static
raven=../frontend/node_modules/@askath/raven
fonts=../frontend/node_modules/@fontsource-variable
cat "$raven/tokens.css" "$raven/src/"{inputs,display,materials,navigation,workspace}.css > build/static/raven.css
for font in dm-sans cormorant-garamond; do
  mkdir -p "build/static/$font/files"
  cp "$fonts/$font/index.css" "build/static/$font/index.css"
  cp "$fonts/$font/files/"*.woff2 "build/static/$font/files/"
done
cp web/app.css build/static/app.css
cp -R web/styles build/static/styles
../frontend/node_modules/.bin/esbuild web/client.ts --bundle --platform=browser --format=iife --outfile=build/static/client.js

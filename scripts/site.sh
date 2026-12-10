#!/usr/bin/env bash
# Baut _site wie die CI (feste Dateiliste, keine .md-Dateien). Nur lokal.
set -e; cd "$(dirname "$0")/.."; rm -rf _site; mkdir -p _site
for f in index.html main.js og.png robots.txt ages.json .nojekyll manifest.webmanifest sw.js THIRD-PARTY.txt; do [ -e "$f" ] && cp "$f" _site/; done
for d in vendor icons models js assets; do [ -d "$d" ] && cp -r "$d" _site/; done
test -f _site/index.html

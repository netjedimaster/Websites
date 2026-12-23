#!/bin/sh
# Self-built apps (booktoppro.com/build/) are drawn by api/live.js from copies of these templates. Run after changing tpl/ or trades.json.
cd "$(dirname "$0")/../.."
for p in yes done edit; do cp tools/bookapp/tpl/$p/index.html api/_live/tpl/$p/index.html; done
cp tools/bookapp/tpl/index.html api/_live/tpl/index/index.html
cp tools/bookapp/trades.json tools/bookapp/plurals.json api/_live/

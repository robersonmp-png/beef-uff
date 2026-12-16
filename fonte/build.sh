#!/bin/sh
# Gera index.html (arquivo único) a partir de app.html + calc.js
cd "$(dirname "$0")"
node -e '
const fs=require("fs");
const app=fs.readFileSync("app.html","utf8"), calc=fs.readFileSync("calc.js","utf8");
fs.writeFileSync("index.html", app.replace("/*__CALC__*/", () => calc));
'
echo "index.html gerado"

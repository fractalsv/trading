#!/bin/bash
# official-monitor.sh — corre el monitor de fuentes oficiales y publica official.json
cd /c/trading || exit 1

# 1) correr el monitor (escribe official.json + imprime alertas nuevas por stdout)
node tools/official-monitor.js 2>&1

# 2) publicar official.json a GitHub Pages (para el dashboard)
TOKEN=""
ENV_FILE="C:/Users/Diseño/AppData/Local/hermes/profiles/mysoftware/.env"
if [ -f "$ENV_FILE" ]; then
  TOKEN=$(grep -E '^GITHUB_TOKEN=' "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" | xargs)
fi

git add official.json 2>/dev/null
git -c user.name="Leonel Portillo" -c user.email="fractalconstructora.sv@gmail.com" \
  commit -q -m "official auto: $(date -u +%Y-%m-%dT%H:%M:%SZ)" >/dev/null 2>&1

if [ -n "$TOKEN" ]; then
  git push "https://x-access-token:${TOKEN}@github.com/fractalsv/trading.git" main 2>>C:/trading/config/official-push.log
else
  export PATH="$PATH:/c/Program Files/GitHub CLI"
  git -c credential.helper= -c credential.helper='!gh auth git-credential' -c http.version=HTTP/1.1 push origin main 2>>C:/trading/config/official-push.log
fi

# nunca fallar el cron por el push (la recolección ya se hizo)
exit 0

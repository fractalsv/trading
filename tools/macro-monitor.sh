#!/bin/bash
# macro-monitor.sh — corre el monitor macro de FRED y publica macro.json
cd /c/trading || exit 1

# 1) correr el monitor (escribe macro.json; silencioso en stdout)
node tools/macro-monitor.js 2>&1

# 2) publicar macro.json a GitHub Pages
TOKEN=""
ENV_FILE="C:/Users/Diseño/AppData/Local/hermes/profiles/mysoftware/.env"
if [ -f "$ENV_FILE" ]; then
  TOKEN=$(grep -E '^GITHUB_TOKEN=' "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" | xargs)
fi

git add macro.json 2>/dev/null
git -c user.name="Leonel Portillo" -c user.email="fractalconstructora.sv@gmail.com" \
  commit -q -m "macro auto: $(date -u +%Y-%m-%dT%H:%M:%SZ)" >/dev/null 2>&1

if [ -n "$TOKEN" ]; then
  git push "https://x-access-token:${TOKEN}@github.com/fractalsv/trading.git" main 2>>C:/trading/config/macro-push.log
else
  export PATH="$PATH:/c/Program Files/GitHub CLI"
  git -c credential.helper= -c credential.helper='!gh auth git-credential' -c http.version=HTTP/1.1 push origin main 2>>C:/trading/config/macro-push.log
fi

# nunca fallar el cron por el push
exit 0

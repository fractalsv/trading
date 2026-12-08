#!/bin/bash
# news-monitor.sh — corre el monitor de noticias y publica news.json al dashboard
cd /c/trading || exit 1

# 1) correr el monitor (escribe news.json y saca alertas nuevas por stdout)
node tools/news-monitor.js 2>&1

# 2) publicar news.json a GitHub Pages (para que el dashboard muestre las noticias)
#    usa GITHUB_TOKEN del .env (más robusto que 'gh auth' dentro del cron)
TOKEN=""
ENV_FILE="C:/Users/Diseño/AppData/Local/hermes/profiles/mysoftware/.env"
if [ -f "$ENV_FILE" ]; then
  TOKEN=$(grep -E '^GITHUB_TOKEN=' "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" | xargs)
fi

git add news.json 2>/dev/null
git -c user.name="Leonel Portillo" -c user.email="fractalconstructora.sv@gmail.com" \
  commit -q -m "news auto: $(date -u +%Y-%m-%dT%H:%M:%SZ)" >/dev/null 2>&1

if [ -n "$TOKEN" ]; then
  git push "https://x-access-token:${TOKEN}@github.com/fractalsv/trading.git" main 2>>C:/trading/config/news-push.log
else
  export PATH="$PATH:/c/Program Files/GitHub CLI"
  git -c credential.helper= -c credential.helper='!gh auth git-credential' -c http.version=HTTP/1.1 push origin main 2>>C:/trading/config/news-push.log
fi

# nunca fallar el cron por el push (la recolección ya se hizo)
exit 0

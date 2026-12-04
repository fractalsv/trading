# Cómo sacar las API keys GRATIS (FRED + CoinMarketCap)

Estas dos keys son **gratuitas** y tardan ~2–5 minutos en sacarse.
Cuando las tengas, pásamelas y yo las conecto con `hermes mcp add`.

---

## 1 · FRED (macro: CPI, tasas Fed, crudo WTI/Brent, oro, PIB)

1. Entrá a: https://fred.stlouisfed.org/docs/api/api_key.html
2. Creá una cuenta gratis (correo + contraseña).
3. Te generan una **API key** (una cadena de texto tipo `abcdef0123456789...`).
4. Copiala y pásamela.

> Es la fuente oficial del Banco de la Reserva Federal de St. Louis.
> Con ella conecto el MCP `fred` (que ahora mismo da 401 sin key).

---

## 2 · CoinMarketCap (noticias cripto + análisis técnico RSI/MACD + Fear&Greed)

1. Entrá a: https://coinmarketcap.com/api/
2. Creá una cuenta gratis.
3. Andá al dashboard → **"API Key"** → copiá la key del plan **Basic (gratis)**.
4. Pasámela.

> El plan gratis alcanza para noticias, datos básicos de mercado y el Fear&Greed.

---

## Seguridad (tranqui)
- Ambas son keys de **solo lectura** (no pueden mover fondos ni tradear).
- No son secretos críticos como una key de Binance, pero igual no las publiques en público.

## Nota sobre Google News / geopolítica
No hace falta un MCP dedicado: ya puedo leer noticias con mis herramientas nativas
(`web_search` + `web_extract`, incluyendo Google News RSS). El monitoreo de noticias
se armará con **cron + estas herramientas nativas** (más simple y sin depender de
paquetes frágiles de terceros).

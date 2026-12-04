# trading — Central de Información para Trading Cripto

Proyecto personal de **Leo** para aprender trading de criptomonedas (spot, Binance)
con un copiloto de IA (Neko-chan / Hermes).

> **Regla de orden:** TODO el trabajo de este proyecto vive en `C:\trading`.
> Nada de código disperso por el sistema.

## Estado: PLANIFICADO → armando estructura

## Qué es
Central de información **multinivel y multifactorial** para la toma de decisiones.
Flujo en 5 niveles:

1. **Fuentes** — RSS prensa, Google News, News APIs, FRED (macro), CCXT (precios), CoinMarketCap, X/Twitter
2. **Ingesta** — cron (5–15 min), webhooks, sub-agentes paralelos
3. **Filtrado** — keywords, dedup, sentimiento, correlación noticia↔precio, materialidad
4. **Decisión** — scoring multifactorial + reglas de riesgo + **gate humano**
5. **Acción** — alerta Telegram, digest diario, propuesta de trade, journal

## Reglas no negociables
- **SPOT solo.** Nunca futuros / margen / apalancamiento.
- Montos chiquitos (~$10–20) para aprender.
- **Stop-loss** en toda propuesta.
- API key de Binance **SIN permiso de retiro**.
- **Nada se ejecuta sin OK explícito de Leo** (gate humano).

## Estructura de carpetas
- `docs/` — documentación + diagrama de la central de información
- `config/` — configuraciones (snippets de MCPs)
- `journal/` — diario de trades (próximamente)

## Stack de datos (MCPs a conectar)
- **CCXT MCP** (trading) — `npx -y ccxt-mcp`
- **CoinGecko** — `https://mcp.api.coingecko.com/sse`
- **CoinMarketCap** — `https://mcp.coinmarketcap.com/mcp`
- **FRED** (macro/crudo) — `https://mcp.stlouisfed.org`
- **Google News** (geopolítica) — varios

Detalle en `docs/ESTADO-PROYECTO.md`.

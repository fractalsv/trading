# Estado del Proyecto "trading"

Última actualización: 2026-12-03

## Objetivo
Aprender trading cripto (spot, Binance) con dinero que Leo puede permitirse perder,
usando a Neko-chan (Hermes) como copiloto (no autopiloto).

## Decisiones tomadas (no re-preguntar)
- **Exchange:** Binance (más líquido, 0.1% spot, regulado en El Salvador, app Android, compatible CCXT).
- **Dinero real, no papel** (decisión explícita de Leo).
- **SPOT solo**, sin apalancamiento.
- Montos chicos (~$10–20) + stop-loss siempre.
- API key sin permiso de retiro.

## Pendiente (en orden)
1. Leo: crear y verificar cuenta Binance (KYC: DUI/pasaporte + selfie + SMS).
2. Leo: depositar monto pequeño (P2P o tarjeta).
3. Conectar MCPs restantes: FRED y CoinMarketCap (necesitan API key **gratis**); Google News (elegir paquete).
4. CCXT ya conectado (solo-lectura) → luego trading con key sin retiro.
5. Crear cron de monitoreo de noticias (digest).
6. Primer trade con gate humano.

## Conectado (2026-12-03)
- **CCXT MCP** — `npx -y ccxt-mcp` · 32 tools · solo-lectura (sin cuentas configuradas).
- **CoinGecko** — `https://mcp.api.coingecko.com/mcp` · 2 tools (execute + search_docs).
- **Playwright 1.65.2** instalado global + Chromium Headless Shell 159.0 (para renderizar diagramas/imágenes).
- **Dashboard publicado** — https://fractalsv.github.io/trading/ (GitHub Pages, repo `fractalsv/trading`). Datos en vivo: Binance (precios) + CoinGecko (mercado global) + alternative.me (Fear & Greed). Fuente local: `C:\trading\index.html`.

## Herramientas / MCPs planificados
| Necesidad | Herramienta | Costo | Estado |
| --- | --- | --- | --- |
| Trading / datos mercado | CCXT MCP | gratis | ✅ CONECTADO (32 tools) |
| Precios cripto | CoinGecko | gratis | ✅ CONECTADO (2 tools) |
| Noticias cripto + TA | CoinMarketCap | gratis (key) | ⏳ falta key gratis |
| Macro (crudo, tasas, CPI) | FRED MCP | gratis | ⏳ falta key gratis |
| Geopolítica / titulares | Google News MCP | gratis | ⏳ elegir paquete |

## Riesgos (honestos)
- Trading = pérdida probable al inicio (es matrícula de aprendizaje, no inversión).
- Ninguna IA garantiza ganancias.
- X/Twitter sin API gratis (punto débil de noticias en vivo).
- Latencia: noticias cripto segundos–minutos; general/macro minutos. No hay "instantáneo" gratis.

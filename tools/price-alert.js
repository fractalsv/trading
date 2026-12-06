// price-alert.js — avisa a Leo cuando BTC hace un movimiento fuerte.
// Salida: SOLO imprime alertas en stdout (el cron no_agent las entrega a Telegram).
// Silencioso en rango (stdout vacío = no se manda nada). Siempre exit 0.
const fs = require('fs');
const https = require('https');

const STATE = 'C:/trading/config/price-alert-state.json';
const MOVE_PCT = parseFloat(process.env.MOVE_PCT || '2'); // % de salto brusco entre chequeos (~5 min)
const LEVEL_STEP = parseFloat(process.env.LEVEL_STEP || '1000'); // cruce de niveles redondos ($1k)

function fetchTicker() {
  return new Promise((resolve, reject) => {
    https.get('https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT', (r) => {
      let d = '';
      r.on('data', (c) => (d += c));
      r.on('end', () => {
        try {
          const j = JSON.parse(d);
          resolve({ price: parseFloat(j.lastPrice), pct24h: parseFloat(j.priceChangePercent) });
        } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function readState() {
  try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch { return {}; }
}

function main() {
  fetchTicker().then(({ price, pct24h }) => {
    const state = readState();
    const last = state.lastPrice;
    const lastPct24h = state.lastPct24h;
    const alerts = [];

    // 1) salto brusco desde el chequeo anterior (~5 min)
    if (last && Math.abs(price - last) / last * 100 >= MOVE_PCT) {
      const pct = (price - last) / last * 100;
      alerts.push(`📈 BTC $${price.toFixed(0)} — ${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct).toFixed(1)}% en ~5 min (de $${last.toFixed(0)})`);
    }

    // 2) cruce de nivel redondo ($1k) desde el chequeo anterior
    if (last) {
      const lo = Math.min(last, price);
      const hi = Math.max(last, price);
      const crossed = [];
      for (let k = Math.floor(lo / LEVEL_STEP) * LEVEL_STEP + LEVEL_STEP; k < hi; k += LEVEL_STEP) {
        if (k > lo) crossed.push(k);
      }
      for (const lvl of crossed) {
        alerts.push(`🎯 BTC cruzó $${lvl.toLocaleString('en-US')} ${price >= lvl ? '(subiendo ▲)' : '(bajando ▼)'} → $${price.toFixed(0)}`);
      }
    }

    // 3) variación 24h: avisar una sola vez al cruzar cada banda de 5%
    if (lastPct24h !== undefined) {
      const prevBand = Math.floor(Math.abs(lastPct24h) / 5);
      const currBand = Math.floor(Math.abs(pct24h) / 5);
      if (currBand > prevBand && currBand >= 1) {
        alerts.push(`🌡️ BTC ${pct24h >= 0 ? '+' : ''}${pct24h.toFixed(1)}% en 24h (cruzó ±${currBand * 5}%)`);
      }
    }

    fs.writeFileSync(STATE, JSON.stringify({ lastPrice: price, lastPct24h: pct24h, lastCheck: new Date().toISOString() }));

    if (alerts.length) console.log(alerts.join('\n'));
    process.exit(0);
  }).catch(() => process.exit(0)); // silencioso ante error de red
}

main();

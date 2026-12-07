// bluewallet-monitor.js — monitorea la bóveda BlueWallet de Leo (on-chain, mainnet)
// vía mempool.space (gratis). Detecta entradas/salidas nuevas y escribe bluewallet.json.
// stdout = solo alertas nuevas (el cron no_agent las entrega verbatim; vacío = silencio).

const https = require('https');
const fs = require('fs');
const path = require('path');

const ROOT = 'C:/trading';
const ADDRESS = 'bc1ql5zlnnj83c9xxngs64nxrtnrgallgzcg9spknh';
const STATE_FILE = path.join(ROOT, 'config', 'bluewallet-state.json');
const OUT_FILE = path.join(ROOT, 'bluewallet.json');
const LOG_FILE = path.join(ROOT, 'config', 'bluewallet.log');

function fetchJson(url, timeout = 20000) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (bluewallet-monitor)' } }, (res) => {
      if (res.statusCode !== 200) { res.resume(); resolve(null); return; }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { if (data.length < 5000000) data += c; });
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (_) { resolve(null); } });
    });
    req.on('error', () => resolve(null));
    req.setTimeout(timeout, () => { req.destroy(); resolve(null); });
  });
}

const nowIso = () => new Date().toISOString();
const log = (m) => { try { fs.appendFileSync(LOG_FILE, `[${nowIso()}] ${m}\n`); } catch (_) {} };

async function main() {
  let state = null;
  try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (_) {}
  const firstRun = !state || state.initialized !== true;

  const [addr, txs, price] = await Promise.all([
    fetchJson(`https://mempool.space/api/address/${ADDRESS}`),
    fetchJson(`https://mempool.space/api/address/${ADDRESS}/txs`),
    fetchJson('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT'),
  ]);

  if (!addr || !addr.chain_stats) { log('error: mempool.space sin datos'); return; }

  const funded = addr.chain_stats.funded_txo_sum || 0;
  const spent = addr.chain_stats.spent_txo_sum || 0;
  const balance = funded - spent;            // satoshis
  const txCount = addr.chain_stats.tx_count || 0;
  const btc = balance / 1e8;
  const usdPrice = price ? Number(price.price) : 0;
  const usd = btc * usdPrice;

  const txList = Array.isArray(txs) ? txs : [];
  const prevTxids = new Set((state && state.txids) || []);
  const newTxs = txList.filter((t) => t.txid && !prevTxids.has(t.txid));
  const txids = txList.map((t) => t.txid);

  // alertas (solo si NO es la primera corrida)
  const alerts = [];
  if (!firstRun) {
    for (const t of newTxs) {
      const incoming = (t.vout || []).some((v) => v.scriptpubkey_address === ADDRESS);
      const outgoing = (t.vin || []).some((v) => v.prevout && v.prevout.scriptpubkey_address === ADDRESS);
      const kind = incoming ? '📥 ENTRADA' : (outgoing ? '📤 SALIDA' : '🔁 OTRO');
      const when = t.status && t.status.block_time
        ? new Date(t.status.block_time * 1000).toLocaleString('es-SV', { hour12: false })
        : 'mempool (sin confirmar)';
      alerts.push(`${kind} en BlueWallet: ${t.txid.slice(0, 18)}… · ${when}`);
    }
    if (!newTxs.length && state.balance !== undefined && state.balance !== balance) {
      const dir = balance > state.balance ? 'subió' : 'bajó';
      alerts.push(`Saldo BlueWallet ${dir}: ahora ${btc.toFixed(8)} BTC ($${usd.toFixed(2)})`);
    }
  }

  // guardar estado
  const newState = { initialized: true, balance, tx_count: txCount, txids: txids.slice(0, 200), updated: nowIso() };
  try { fs.writeFileSync(STATE_FILE, JSON.stringify(newState, null, 2)); } catch (_) {}

  // escribir bluewallet.json (para el dashboard)
  const out = {
    updated: nowIso(),
    address: ADDRESS,
    balance_btc: btc,
    balance_usd: usd,
    btc_price: usdPrice,
    tx_count: txCount,
    recent: txList.slice(0, 5).map((t) => ({
      txid: t.txid,
      block_time: t.status && t.status.block_time ? t.status.block_time : null,
      incoming: (t.vout || []).some((v) => v.scriptpubkey_address === ADDRESS),
      value: (t.vout || []).reduce((s, v) => s + (v.value || 0), 0),
    })),
  };
  try { fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2)); } catch (_) {}

  log(`saldo=${btc.toFixed(8)} BTC ($${usd.toFixed(2)}) tx=${txCount} nuevas=${newTxs.length}${firstRun ? ' (primera corrida)' : ''}`);

  if (alerts.length) {
    console.log('🔔 BlueWallet (bóveda) — actividad detectada:');
    for (const a of alerts) console.log(a);
  }
}

main();

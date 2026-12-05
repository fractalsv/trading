// monitor-btc.js — monitorea BTC y vende si toca stop-loss o take-profit.
// Ejecuta solo-venta (nunca compra), con stop-loss y take-profit.
const fs = require('fs');
const crypto = require('crypto');

const CFG_PATH = 'C:/trading/config/ccxt-mcp.json';
const STATE_PATH = 'C:/trading/config/trade-state.json';
const STOP_LOSS = parseFloat(process.env.STOP_LOSS || 15000);
const TAKE_PROFIT = parseFloat(process.env.TAKE_PROFIT || 200000);
const DRY_RUN = process.env.DRY_RUN === '1';
const VERBOSE = process.env.VERBOSE === '1';
const LOG_PATH = 'C:/trading/config/monitor.log';
function log(msg) { fs.appendFileSync(LOG_PATH, `[${new Date().toISOString()}] ${msg}\n`); }

const acct = JSON.parse(fs.readFileSync(CFG_PATH, 'utf8')).accounts['binance-main'];
const key = acct.apiKey, secret = acct.secret;

function readState() { try { return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')); } catch { return { sold: false }; } }
function writeState(s) { fs.writeFileSync(STATE_PATH, JSON.stringify(s, null, 2)); }

async function signed(path, params = {}, method = 'GET') {
  const qs = new URLSearchParams({ ...params, timestamp: Date.now() });
  const sig = crypto.createHmac('sha256', secret).update(qs.toString()).digest('hex');
  const url = `https://api.binance.com${path}?${qs}&signature=${sig}`;
  const r = await fetch(url, { method, headers: { 'X-MBX-APIKEY': key } });
  return r.json();
}

async function main() {
  const state = readState();
  if (state.sold) {
    log(`pausa (ya vendido: ${state.action})`);
    return;
  }

  const priceResp = await (await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT')).json();
  if (!priceResp.price) { console.log('[monitor] ERROR precio:', JSON.stringify(priceResp)); return; }
  const p = parseFloat(priceResp.price);

  const acc = await signed('/api/v3/account');
  if (acc.code) { console.log('[monitor] ERROR cuenta:', acc.code, acc.msg); return; }
  const btc = (acc.balances || []).find(b => b.asset === 'BTC');
  const qty = parseFloat(btc ? btc.free : 0);
  const q = Math.floor(qty * 100000) / 100000; // 5 decimales (stepSize BTCUSDT)

  // saldo total de la cuenta para el dashboard (balance.json)
  try {
    const usdtFree = parseFloat((acc.balances.find(b => b.asset === 'USDT') || {}).free || 0);
    const btcValue = qty * p;
    fs.writeFileSync('C:/trading/balance.json', JSON.stringify({
      updated: new Date().toISOString(), btc: qty, btcPrice: p,
      btcValue: btcValue, usdt: usdtFree, total: btcValue + usdtFree
    }, null, 2));
  } catch(e) {}

  log(`BTC $${p} | tengo ${q} BTC | rango [${STOP_LOSS}, ${TAKE_PROFIT}]`);
  if (VERBOSE) console.log(`[monitor] BTC $${p} | tengo ${q} BTC | rango [${STOP_LOSS}, ${TAKE_PROFIT}]`);

  if (q <= 0) {
    log('sin BTC');
    state.sold = true; state.action = 'sin-saldo'; writeState(state);
    return;
  }

  let action = null;
  if (p < STOP_LOSS) action = 'STOP-LOSS';       // vende SOLO si baja DE $15k (no en $15k)
  else if (p >= TAKE_PROFIT) action = 'TAKE-PROFIT';
  if (!action) return; // dentro del rango, mantener

  console.log(`🔔 ¡${action}! BTC tocó $${p}.`);
  if (DRY_RUN) { console.log(`[DRY-RUN] vendería ${q} BTC (no ejecuto).`); return; }

  const order = await signed('/api/v3/order', {
    symbol: 'BTCUSDT', side: 'SELL', type: 'MARKET', quantity: q.toFixed(5)
  }, 'POST');
  log('orden: ' + JSON.stringify(order));
  if (order.code) { console.log(`[monitor] ERROR al vender: ${order.code} ${order.msg}`); return; }

  state.sold = true; state.action = action; state.at = new Date().toISOString();
  state.qty = q; state.price = p;
  writeState(state);
  console.log(`✅ VENDIDO (${action}): ${q} BTC a ~$${p}. Revisá tu saldo USDT.`);
}

main().catch(e => console.error('[monitor] Error:', e.message));

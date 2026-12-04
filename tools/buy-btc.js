// buy-btc.js — compra BTC con todo el USDT disponible (orden market)
const fs = require('fs');
const crypto = require('crypto');

const acct = JSON.parse(fs.readFileSync('C:/trading/config/ccxt-mcp.json', 'utf8')).accounts['binance-main'];
const key = acct.apiKey, secret = acct.secret;

async function signed(path, params = {}, method = 'GET') {
  const qs = new URLSearchParams({ ...params, timestamp: Date.now() });
  const sig = crypto.createHmac('sha256', secret).update(qs.toString()).digest('hex');
  const url = `https://api.binance.com${path}?${qs}&signature=${sig}`;
  const r = await fetch(url, { method, headers: { 'X-MBX-APIKEY': key } });
  return r.json();
}

(async () => {
  // 1) saldo USDT disponible
  const acc = await signed('/api/v3/account');
  if (acc.code) { console.log('ERROR cuenta:', acc.code, acc.msg); return; }
  const usdt = parseFloat((acc.balances.find(b => b.asset === 'USDT') || {}).free || 0);
  if (usdt <= 1) { console.log('sin USDT suficiente (tengo', usdt, ')'); return; }

  // 2) precio actual de BTC
  const p = parseFloat((await (await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT')).json()).price);

  // 3) cantidad: dejo 0.5% de margen para comisión y deslizamiento
  const notional = usdt * 0.995;
  const qty = Math.floor((notional / p) * 100000) / 100000;

  console.log(`USDT: ${usdt} · BTC $${p} · comprando ${qty} BTC (~$${notional.toFixed(2)})`);

  // 4) orden market BUY
  const order = await signed('/api/v3/order', {
    symbol: 'BTCUSDT', side: 'BUY', type: 'MARKET', quantity: qty.toFixed(5)
  }, 'POST');

  if (order.code) { console.log('ERROR compra:', order.code, order.msg); return; }
  const avg = order.cummulativeQuoteQty / order.executedQty;
  console.log(`✅ COMPRADO: ${order.executedQty} BTC a ~$${avg.toFixed(2)} (gastado $${order.cummulativeQuoteQty})`);
})();

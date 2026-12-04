// Análisis técnico básico de BTC (datos históricos reales de Binance)
async function fetchKlines(symbol, interval, limit) {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const r = await fetch(url);
  return r.json();
}
const ma = (arr, n) => arr.slice(-n).reduce((a, b) => a + b, 0) / n;

async function main() {
  const daily = await fetchKlines('BTCUSDT', '1d', 365);
  const c = daily.map(k => parseFloat(k[4]));  // cierres
  const h = daily.map(k => parseFloat(k[2]));  // máximos
  const l = daily.map(k => parseFloat(k[3]));  // mínimos
  const last = c[c.length - 1];
  const m7 = ma(c, 7), m50 = ma(c, 50), m200 = ma(c, 200);
  const hi = Math.max(...h), lo = Math.min(...l);

  console.log('===== BTC · ANÁLISIS HISTÓRICO (365 días) =====');
  console.log(`Precio actual: $${last.toFixed(0)}`);
  console.log(`Media móvil 7d:  $${m7.toFixed(0)}  (${((last/m7-1)*100).toFixed(1)}%)`);
  console.log(`Media móvil 50d: $${m50.toFixed(0)}  (${((last/m50-1)*100).toFixed(1)}%)`);
  console.log(`Media móvil 200d:$${m200.toFixed(0)}  (${((last/m200-1)*100).toFixed(1)}%)`);
  console.log(`Máximo 365d: $${hi.toFixed(0)}  (estás ${((last/hi-1)*100).toFixed(1)}% abajo)`);
  console.log(`Mínimo 365d: $${lo.toFixed(0)}  (estás ${((last/lo-1)*100).toFixed(1)}% arriba)`);
  console.log(`Cambio 7d:  ${((last/c[c.length-8]-1)*100).toFixed(1)}%`);
  console.log(`Cambio 30d: ${((last/c[c.length-31]-1)*100).toFixed(1)}%`);
  console.log(`Cambio 90d: ${((last/c[c.length-91]-1)*100).toFixed(1)}%`);
  console.log(`Tendencia: ${last > m50 ? 'ALCISTA (precio sobre MA50)' : 'BAJISTA (precio bajo MA50)'}`);
  console.log(`Soporte reciente (mín 30d): $${Math.min(...l.slice(-30)).toFixed(0)}`);
  console.log(`Resistencia reciente (máx 30d): $${Math.max(...h.slice(-30)).toFixed(0)}`);
}
main().catch(e => console.error('Error:', e.message));

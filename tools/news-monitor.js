// news-monitor.js — monitorea noticias cripto y detecta disparadores (eventos clave)
// Corre por cron cada 15 min. Escribe news.json (para el dashboard) y
// saca por stdout SOLO las alertas nuevas (el cron las manda a Telegram).
const https = require('https');
const fs = require('fs');

const OUT  = 'C:/trading/news.json';
const LOG  = 'C:/trading/config/news.log';
const SEEN = 'C:/trading/config/news-seen.json';

// Qué buscar (Google News RSS, español / El Salvador)
const QUERIES = [
  'bitcoin', 'bitcoin etf', 'blackrock bitcoin', 'china bitcoin',
  'sec criptomonedas', 'fed bitcoin', 'bitcoin regulación', 'bitcoin halving'
];

// Palabras que disparan alerta (eventos clave, alta señal / bajo ruido)
const TRIGGERS = [
  'blackrock','china','ballena','whale','halving',
  'banco central','microstrategy','metaplanet','satoshi'
];

function get(url, depth = 0){
  return new Promise((res, rej) => {
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } }, r => {
      if(r.statusCode >= 300 && r.statusCode < 400 && r.headers.location){
        if(depth >= 5){ rej(new Error('demasiados redirects')); return; }
        r.resume();
        res(get(r.headers.location, depth + 1));
        return;
      }
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => res(d));
    });
    req.on('error', rej);
  });
}

function items(xml){
  const out = [];
  const re = /<item>([\s\S]*?)<\/item>/g;
  let m;
  const g = rx => ((m[1].match(rx) || [])[1] || '').replace(/<[^>]+>/g, '').trim();
  while((m = re.exec(xml))){
    const title = g(/<title>([\s\S]*?)<\/title>/);
    if(title) out.push({ title, pub: g(/<pubDate>([\s\S]*?)<\/pubDate>/), link: g(/<link>([\s\S]*?)<\/link>/) });
  }
  return out;
}

(async () => {
  let all = [];
  for(const q of QUERIES){
    try{
      const xml = await get('https://news.google.com/rss/search?q=' + encodeURIComponent(q) + '&hl=es-419&gl=SV&ceid=SV:es-419');
      const its = items(xml);
      for(const it of its) it.query = q;
      all = all.concat(its);
    }catch(e){ /* saltar fuente caída */ }
  }

  // dedupe por título
  const seen = new Set();
  all = all.filter(x => { const k = x.title.toLowerCase(); if(seen.has(k)) return false; seen.add(k); return true; });

  // detectar disparadores
  const alerts = all.filter(x => TRIGGERS.some(t => x.title.toLowerCase().includes(t)));

  // solo alertar las NUEVAS (no repetir cada 15 min)
  let seenStore = {};
  try{ seenStore = JSON.parse(fs.readFileSync(SEEN, 'utf8') || '{}'); }catch(e){}
  const fresh = alerts.filter(x => !seenStore[x.title]);
  for(const x of alerts) seenStore[x.title] = new Date().toISOString();
  const keys = Object.keys(seenStore);
  if(keys.length > 500) for(const k of keys.slice(0, keys.length - 500)) delete seenStore[k];
  fs.writeFileSync(SEEN, JSON.stringify(seenStore, null, 2));

  // salida para el dashboard
  fs.writeFileSync(OUT, JSON.stringify({
    updated: new Date().toISOString(),
    total: all.length,
    alerts: alerts.length,
    items: all.slice(0, 40),
    triggers: alerts.slice(0, 15)
  }, null, 2));

  // log local
  fs.appendFileSync(LOG, '[' + new Date().toISOString() + '] noticias ' + all.length + ' · alertas ' + alerts.length + ' · nuevas ' + fresh.length + '\n');

  // silencioso en stdout: solo recolecta y guarda. El análisis y la presentación
  // los hace el cron agente (cada 2h) que lee news.json.
})();

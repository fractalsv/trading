// macro-monitor.js — fetch key US macro indicators from FRED and write macro.json
const https = require('https');
const fs = require('fs');
const path = require('path');

const ROOT = 'C:/trading';
const OUT = path.join(ROOT, 'macro.json');
const LOG = path.join(ROOT, 'config', 'macro.log');
const KEYFILE = path.join(ROOT, 'config', 'fred.json');

const SERIES = [
  { id: 'CPIAUCSL',     label: 'Inflación (CPI)', unit: 'índice',            kind: 'cpi' },
  { id: 'DFF',          label: 'Tasa de la Fed',  unit: '%',                  kind: 'pct' },
  { id: 'DCOILWTICO',   label: 'Crudo WTI',       unit: '$/barril',           kind: 'usd' },
  { id: 'DCOILBRENTEU', label: 'Crudo Brent',     unit: '$/barril',           kind: 'usd' },
  { id: 'GDP',          label: 'PIB (EE.UU.)',    unit: 'miles de millones $', kind: 'big' },
];

function readKey() {
  try { return JSON.parse(fs.readFileSync(KEYFILE, 'utf8')).api_key; } catch (_) { return null; }
}

function fetchJson(url) {
  return new Promise((resolve) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (macro-monitor)' } }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { if (data.length < 1_000_000) data += c; });
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (_) { resolve(null); } });
    }).on('error', () => resolve(null));
  });
}

function nowIso() { return new Date().toISOString(); }

async function main() {
  const key = readKey();
  if (!key) { console.error('no key'); return; }
  const results = [];
  for (const s of SERIES) {
    const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${s.id}&api_key=${key}&file_type=json&limit=1&sort_order=desc`;
    const d = await fetchJson(url);
    const obs = (d && d.observations) ? d.observations.filter(o => o.value && o.value !== '.') : [];
    const latest = obs[0] || {};
    const entry = { label: s.label, value: latest.value || null, date: latest.date || null, unit: s.unit, kind: s.kind };
    if (s.kind === 'cpi') {
      // inflación interanual directa desde FRED (units=pc1 = % de cambio vs hace 1 año)
      const yoyUrl = `https://api.stlouisfed.org/fred/series/observations?series_id=CPIAUCSL&api_key=${key}&file_type=json&units=pc1&limit=3&sort_order=desc`;
      const yd = await fetchJson(yoyUrl);
      const yobs = (yd && yd.observations) ? yd.observations.filter(o => o.value && o.value !== '.') : [];
      if (yobs[0] && yobs[0].value) entry.yoy = +parseFloat(yobs[0].value).toFixed(2);
    }
    results.push(entry);
  }
  const out = { updated: nowIso(), series: results };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  try { fs.appendFileSync(LOG, `[${nowIso()}] macro ok: ${results.length} indicadores\n`); } catch (_) {}
}

main().catch(() => {});

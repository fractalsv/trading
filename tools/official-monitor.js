// official-monitor.js — poll OFFICIAL primary-source RSS feeds (government, banks,
// financial firms, AI companies, crypto core, serious security researchers).
// Flags high-signal catalyst keywords and writes official.json + log.

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = 'C:/trading';
const STATE_FILE = path.join(ROOT, 'config', 'official-seen.json');
const OUT_FILE = path.join(ROOT, 'official.json');
const LOG_FILE = path.join(ROOT, 'config', 'official.log');
const PENDING_FILE = path.join(ROOT, 'config', 'official-pending.json');

// NOTE: Anthropic / BlackRock / Bitcoin Core / Microsoft / DeepMind no exponen un RSS
// limpio (404, 403 o HTML). Se cubren vía Google News (news-monitor.js) + OpenAI/CISA/Schneier.
const FEEDS = [
  { label: 'Casa Blanca',       cat: 'gobierno',   url: 'https://www.whitehouse.gov/news/feed/' },
  { label: 'Reserva Federal',   cat: 'gobierno',   url: 'https://www.federalreserve.gov/feeds/press_all.xml' },
  { label: 'SEC',               cat: 'gobierno',   url: 'https://www.sec.gov/news/pressreleases.rss' },
  { label: 'CISA',              cat: 'gobierno',   url: 'https://www.cisa.gov/news.xml' },
  { label: 'OpenAI',            cat: 'IA',         url: 'https://openai.com/news/rss.xml' },
  { label: 'Bruce Schneier',    cat: 'experto',    url: 'https://www.schneier.com/feed/' },
  { label: 'Ethereum Foundation', cat: 'cripto',   url: 'https://blog.ethereum.org/feed.xml' },
];

const TRIGGERS = [
  'quantum', 'cuántic', 'post-quantum', 'criptograf', 'cryptograph', 'encrypt',
  'cifrad', 'breakthrough', 'avance', 'super inteligen', 'superinteligen',
  'bitcoin', ' btc', 'blockchain', 'halving', 'etf', 'blackrock', 'moneda digital',
];

const REDIRECT_MAX = 5;

function fetchText(url, depth = 0) {
  return new Promise((resolve) => {
    const mod = url.startsWith('https') ? https : http;
    const req = mod.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (official-monitor)' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && depth < REDIRECT_MAX) {
        let loc = res.headers.location;
        if (loc.startsWith('/')) { try { loc = new URL(url).origin + loc; } catch (_) {} }
        res.resume();
        resolve(fetchText(loc, depth + 1));
        return;
      }
      if (res.statusCode !== 200) { res.resume(); resolve(null); return; }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { if (data.length < 2_000_000) data += c; });
      res.on('end', () => resolve(data));
    });
    req.on('error', () => resolve(null));
    req.setTimeout(15000, () => { req.destroy(); resolve(null); });
  });
}

function stripCdata(s) { return String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'); }

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');
}

function parseFeed(xml) {
  const items = [];
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  for (const b of blocks) {
    let title = (b.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
    let link = (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1] ||
               (b.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '';
    let date = (b.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] ||
               (b.match(/<published>([\s\S]*?)<\/published>/i) || [])[1] ||
               (b.match(/<updated>([\s\S]*?)<\/updated>/i) || [])[1] || '';
    title = decodeEntities(stripCdata(title)).trim();
    link = decodeEntities(stripCdata(link)).trim();
    date = decodeEntities(stripCdata(date)).trim();
    if (title) items.push({ title, link, date });
  }
  return items;
}

function nowIso() { return new Date().toISOString(); }

function log(msg) {
  const line = `[${nowIso()}] ${msg}`;
  try { fs.appendFileSync(LOG_FILE, line + '\n'); } catch (_) {}
  if (!process.env.QUIET) console.log(line);
}

function main() {
  let seen = {};
  try { seen = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (_) {}

  const all = [];
  const alerts = [];
  let fetched = 0, failed = 0;

  const tasks = FEEDS.map(async (f) => {
    const xml = await fetchText(f.url);
    if (!xml) { failed++; return; }
    fetched++;
    const items = parseFeed(xml);
    for (const it of items) {
      const key = it.link || (f.label + '::' + it.title);
      if (!key) continue;
      const entry = { ...it, source: f.label, cat: f.cat, key };
      all.push(entry);
      if (seen[key]) continue;
      seen[key] = nowIso();
      const hay = (it.title + ' ').toLowerCase();
      const hit = TRIGGERS.find((t) => hay.includes(t));
      if (hit) alerts.push({ source: f.label, cat: f.cat, title: it.title, link: it.link, trigger: hit });
    }
  });

  Promise.all(tasks).then(() => {
    const keys = Object.keys(seen);
    if (keys.length > 4000) {
      const keep = keys.slice(-4000);
      const n = {}; keep.forEach((k) => (n[k] = seen[k])); seen = n;
    }
    try { fs.writeFileSync(STATE_FILE, JSON.stringify(seen, null, 2)); } catch (_) {}

    // balanced "latest": most recent ~4 per source (avoids one feed dominating the view)
    const bySource = {};
    for (const x of all) { (bySource[x.source] = bySource[x.source] || []).push(x); }
    const latest = [];
    for (const src of Object.keys(bySource)) {
      for (const x of bySource[src].slice(0, 4)) {
        latest.push({ source: x.source, cat: x.cat, title: x.title, link: x.link, date: x.date });
      }
    }

    const out = {
      updated: nowIso(),
      feeds: { ok: fetched, failed },
      alerts,
      latest,
    };
    try { fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2)); } catch (_) {}

    // append new alerts to a cumulative pending file (the alert cron reads + clears it)
    if (alerts.length > 0) {
      let pending = [];
      try { pending = JSON.parse(fs.readFileSync(PENDING_FILE, 'utf8')); } catch (_) {}
      for (const a of alerts) pending.push({ at: nowIso(), ...a });
      pending = pending.slice(-500);
      try { fs.writeFileSync(PENDING_FILE, JSON.stringify(pending, null, 2)); } catch (_) {}
    }

    // summary → log file only (never stdout, avoids cron spam)
    try { fs.appendFileSync(LOG_FILE, `[${nowIso()}] feeds ok=${fetched} fail=${failed} items=${all.length} alertas=${alerts.length}\n`); } catch (_) {}

    // alerts → stdout only (the no_agent cron delivers stdout verbatim; empty = silent)
    if (alerts.length > 0) {
      console.log('🔔 Alertas nuevas de fuentes OFICIALES:');
      for (const a of alerts.slice(0, 8)) {
        const line = `🚨 [${a.source}] ${a.title}${a.link ? ' ' + a.link : ''}`;
        console.log(line);
        try { fs.appendFileSync(LOG_FILE, `[${nowIso()}]   ${line}\n`); } catch (_) {}
      }
    }
  });
}

main();

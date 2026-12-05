// ip-monitor.js — avisa cuando cambia la IP pública (Starlink dinámica)
const https = require('https');
const fs = require('fs');
const IP_FILE = 'C:/trading/config/last-ip.txt';

function get(url){ return new Promise((res,rej)=>{ https.get(url,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(d.trim()));}).on('error',rej); }); }

(async () => {
  try {
    const ip = await get('https://api.ipify.org');
    if(!ip) return;
    let last = '';
    try { last = fs.readFileSync(IP_FILE,'utf8').trim(); } catch(e){}
    if(ip !== last){
      fs.writeFileSync(IP_FILE, ip);
      if(last){
        console.log(`⚠️ La IP de la oficina CAMBIÓ: ${last} → ${ip}. Agregala en Binance (API → Editar → Restricción de IP).`);
      }
    }
  } catch(e){}
})();

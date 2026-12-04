// news-summary.js — imprime un resumen compacto de las noticias recolectadas
// (lo usa el cron agente como contexto inyectado en su prompt)
const fs = require('fs');
try{
  const d = JSON.parse(fs.readFileSync('C:/trading/news.json','utf8'));
  console.log('=== NOTICIAS CRIPTO RECOLECTADAS ===');
  console.log('actualizado: ' + d.updated + ' · total: ' + d.total + ' · eventos clave: ' + d.alerts);
  console.log('');
  (d.items||[]).slice(0, 25).forEach(x => console.log('• ' + x.title));
}catch(e){
  console.log('(sin noticias disponibles todavía)');
}

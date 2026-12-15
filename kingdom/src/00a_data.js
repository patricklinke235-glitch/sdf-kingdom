// ===================== 00a DATA : the numbers live in JSON files (design document 18.3), so the balance changes without touching the code
async function loadData(name){ const r=await fetch('data/'+name+'.json',{cache:'no-store'}); if(!r.ok) throw new Error('SDF Kingdom : data/'+name+'.json is missing ('+r.status+')'); return r.json(); }
const DATA={combat:await loadData('combat'),balance:await loadData('balance')};
let STATS_READY=false;   // true once 11_stats.js has run : the life bar uses the real maximum from then on

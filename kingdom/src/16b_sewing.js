// ===================== 16b SEWING : the bench screen (16.9) and the sewing mini-game (11.4). Step 5 of the build order.
// Pick a pattern and fabrics ; Sew = Cut, Stitch, Finish (about 30 s) ; Quick Sew = no game, 90 % (or the machine's cap).
// quality = 0.80 + 0.40 x (0.35 cut + 0.45 stitch + 0.20 finish) / 100, capped by the machine (11.3). Numbers : data/machines.json.
S.sew=S.sew||{machine:null,shears:null};
// the machine at your cave : step 4 places the Treadle Machine (S.st.machine = 'placed') ; the Rusty Scissors come with it (choice E5-6)
function benchMachine(){ if(S.st&&S.st.machine==='placed'){ if(!S.sew.machine) S.sew.machine='treadle'; if(!S.sew.shears) S.sew.shears='rusty'; } return S.st&&S.st.machine==='placed'?MACHINES[S.sew.machine]:null; }
function benchShears(){ return SHEARS[S.sew.shears||'rusty']; }
const SEWUI={open:false,game:null,sel:0,fab:{},fab2:{},logo:{},list:[]};
{ const st=document.createElement('style'); st.textContent=`
#bench{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1060px,96vw);height:min(640px,92vh);display:none;pointer-events:auto;z-index:20;padding:16px 18px;box-sizing:border-box;
  background:linear-gradient(rgba(20,14,10,.9),rgba(12,9,20,.92)),repeating-linear-gradient(45deg,rgba(255,255,255,.02) 0 2px,transparent 2px 6px);font:14px Spectral,Georgia,serif;color:var(--cream)}
#bench.on{display:flex;flex-direction:column}
#bench h2{margin:0;font:900 20px Cinzel,serif;letter-spacing:.3em;color:var(--gold)}#bench .hd{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px dashed var(--line);padding-bottom:8px;margin-bottom:10px}
#bench .hd small{font:600 12px Cinzel,serif;letter-spacing:.08em;color:rgba(239,233,223,.75)}
#bench .cols{display:grid;grid-template-columns:300px 1fr 280px;gap:14px;flex:1;min-height:0}
#bench .nb{overflow:auto;border:1px solid var(--line);background:rgba(232,220,192,.06);padding:6px}
#bench .nb .sl{font:700 11px Cinzel,serif;letter-spacing:.3em;color:var(--gold);margin:8px 4px 3px}
#bench .nb .it{display:flex;gap:8px;align-items:center;padding:4px 6px;cursor:pointer;border-left:3px solid transparent}
#bench .nb .it:hover{background:rgba(255,255,255,.05)}#bench .nb .it.on{background:rgba(216,180,106,.16);border-left-color:var(--gold)}
#bench .nb .it.lock{opacity:.42}#bench .nb .it canvas{flex:none;border:1px solid rgba(0,0,0,.5)}#bench .nb .it b{font:600 13px Cinzel,serif}#bench .nb .it i{font-size:11px;opacity:.7;display:block}
#bench .mid{display:flex;flex-direction:column;align-items:center;gap:8px;overflow:auto}#bench .mid canvas.sw{border:2px solid rgba(0,0,0,.6);box-shadow:0 6px 20px rgba(0,0,0,.5)}
#bench .mid .nm{font:700 18px Cinzel,serif;letter-spacing:.06em;text-align:center}#bench .mid .rr{font:700 11px Cinzel,serif;letter-spacing:.3em}
#bench .pick{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}#bench .pick span{padding:2px 7px;border:1px solid var(--line);cursor:pointer;font:600 11px Cinzel,serif}#bench .pick span.on{background:rgba(216,180,106,.3)}#bench .pick span.no{opacity:.4}
#bench .need{font:600 12px Cinzel,serif;color:var(--gold);text-align:center}#bench .why{color:#ff9a7a;font-style:italic;text-align:center}
#bench .rt{border-left:1px dashed var(--line);padding-left:12px;overflow:auto}#bench .rt table{width:100%;border-collapse:collapse;font-size:13px}#bench .rt td{padding:2px 0}#bench .rt td:last-child{text-align:right;color:var(--gold)}
#bench .rt h4{margin:10px 0 4px;font:700 11px Cinzel,serif;letter-spacing:.25em;color:var(--gold)}#bench .rt .sp{font-style:italic;font-size:13px}
#bench .bt{display:flex;gap:10px;justify-content:center;margin-top:10px}#bench .bt button{font:700 14px Cinzel,serif;letter-spacing:.2em;padding:9px 22px;color:var(--cream);background:linear-gradient(rgba(90,50,140,.55),rgba(40,20,70,.75));border:1px solid var(--gold);cursor:pointer}
#bench .bt button:disabled{opacity:.35;cursor:not-allowed}#bench .ft{margin-top:6px;text-align:center;font:11px Cinzel,serif;letter-spacing:.15em;color:rgba(239,233,223,.55)}
#sewgame{position:fixed;inset:0;z-index:30;display:none;cursor:crosshair}#sewgame.on{display:block}#sewgame canvas{position:absolute;inset:0}
#sewgame .card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,92vw);padding:20px 24px;text-align:center;display:none;font:15px Spectral,serif;color:var(--cream)}
#sewgame .card.on{display:block}#sewgame .card h3{margin:4px 0;font:900 22px Cinzel,serif;letter-spacing:.12em}#sewgame .card .q{font:900 40px Cinzel,serif;color:var(--gold)}
#sewgame .card table{margin:8px auto;border-collapse:collapse}#sewgame .card td{padding:2px 10px}#sewgame .card .bt button{font:700 13px Cinzel,serif;letter-spacing:.2em;padding:8px 18px;margin:6px;color:var(--cream);background:linear-gradient(rgba(90,50,140,.55),rgba(40,20,70,.75));border:1px solid var(--gold);cursor:pointer}
#lvl{position:fixed;left:18px;bottom:62px;font:700 11px Cinzel,serif;letter-spacing:.2em;color:var(--gold);pointer-events:none;z-index:5}#lvl i{display:block;width:120px;height:3px;background:rgba(255,255,255,.15);margin-top:3px}#lvl i b{display:block;height:100%;background:var(--gold)}`;
  document.head.appendChild(st);
  const b=document.createElement('div'); b.id='bench'; b.className='panel'; document.body.appendChild(b);
  const g=document.createElement('div'); g.id='sewgame'; g.innerHTML='<canvas></canvas><div class="card panel"></div>'; document.body.appendChild(g);
  const l=document.createElement('div'); l.id='lvl'; document.body.appendChild(l); }
function renderLevel(){ const e=$('lvl'); if(!e) return; const n=xpNeed(S.level); e.innerHTML=`Level ${S.level}<i><b style="width:${Math.min(100,S.xp/n*100)}%"></b></i>`; }
renderLevel();
// ---------- what the notebook lists : the named recipes you know, every base pattern (style pieces, 9.2), bandages
function entryVisible(d){ const u=d.unlock||'level'; if(u==='never') return false; if(u==='level') return true;
  if(u==='first_pickup') return !!S.seenFabrics[d.fabric];
  if(u.startsWith('flag:')){ let o=S.st; for(const k of u.slice(5).split('.')) o=o&&o[k]; return !!o; } return false; }
function benchEntries(){ const L=[];
  for(const [id,d] of Object.entries(CLOTHES)) if(d.sewable!==false&&entryVisible(d)) L.push({kind:'named',id,d,slot:d.slot,lvl:d.unlock==='level'?PATTERNS[d.pattern].level:(d.level||0)});
  for(const [pid,P] of Object.entries(PATTERNS)) if(!P.sacred) L.push({kind:'style',pattern:pid,P,slot:P.slot,lvl:P.level});
  const so=s=>SLOTS.indexOf(s); L.sort((a,b)=>so(a.slot)-so(b.slot)||(a.kind==='named'?0:1)-(b.kind==='named'?0:1)||a.lvl-b.lvl);
  L.push({kind:'bandage',slot:'bandage'}); return L; }
// the town fabrics you could sew a style piece in (opened by level, 4.10)
function townFabrics(){ return Object.entries(FABRICS).filter(([k,f])=>f.family==='town').map(([k])=>k); }
const entryKey=e=>e.kind==='named'?e.id:e.kind==='style'?'style:'+e.pattern:'bandage';
function entryFab(e){ if(e.kind!=='style') return null; const k=entryKey(e); if(SEWUI.fab[k]) return SEWUI.fab[k];
  const ok=townFabrics().filter(f=>(FABRICS[f].level||1)<=S.level).sort((a,b)=>(S.mat[b]||0)-(S.mat[a]||0)); return SEWUI.fab[k]=ok[0]||'twill'; }
function entryDef(e){ return e.kind==='named'?e.d:e.kind==='style'?styleDef(`style:${e.pattern}:${entryFab(e)}`):null; }
function entryPieceId(e){ return e.kind==='named'?e.id:`style:${e.pattern}:${entryFab(e)}`; }
function entryLogo(e,d){ const k=entryKey(e); if(d.logo==='forced'||d.logo==='required') return true; if(d.logo==='none') return false; return !!SEWUI.logo[k]; }
// ---------- the fabrics a recipe takes from your bag : 'any' = any fabric (your pick for the hoodie pocket), 'leather' = the leather group (choice E5-3)
const sewable=k=>FABRICS[k]&&!FABRICS[k].material&&FABRICS[k].family!=='mineral'&&!FABRICS[k].mineral;
function resolveRecipe(rec,pick2){ const use={}, miss=[], left=k=>(S.mat[k]||0)-(use[k]||0);
  for(const [k,n] of Object.entries(rec)){ if(k==='any'||k==='leather') continue; use[k]=(use[k]||0)+n; const h=S.mat[k]||0; if(h<use[k]) miss.push(`${use[k]-h} more ${FABRICS[k]?FABRICS[k].n:k}`); }
  if(rec.leather){ const c=Object.keys(FABRICS).filter(k=>FABRICS[k].leather&&left(k)>=rec.leather).sort((a,b)=>left(b)-left(a))[0];
    if(c) use[c]=(use[c]||0)+rec.leather; else miss.push(`${rec.leather} leather (Leather, Imp hide…)`); }
  let second=null;
  if(rec.any){ const c=(pick2&&sewable(pick2)&&left(pick2)>=rec.any)?pick2:Object.keys(S.mat).filter(k=>sewable(k)&&left(k)>=rec.any).sort((a,b)=>left(b)-left(a))[0];
    if(c){ use[c]=(use[c]||0)+rec.any; second=c; } else miss.push(`${rec.any} more fabric (any)`); }
  return {use,miss,second}; }
// why you cannot sew it now ('' = you can)
function lockReason(e){ const M=benchMachine(); if(!M) return 'No machine. Set yours up in the cave.';
  if(e.kind==='bandage') return (S.bandages||0)>=BAL.bandage.max?`You carry ${BAL.bandage.max} already`:(S.mat.cotton||0)<1?'Bring 1 Linen':'';
  const d=entryDef(e); if(!d) return 'Pick a fabric';
  const lv=e.kind==='style'?Math.max(e.P.level,FABRICS[entryFab(e)].level||1):d.unlock==='level'?PATTERNS[d.pattern].level:(d.level||1);
  if(S.level<lv) return `Level ${lv}`;
  const r=defRarity(d); if(r>M.max_rarity&&!d.ignore_machine_rarity) return `Your ${M.name} can't take ${RARITY[r].n} fabric`;
  const R=resolveRecipe(d.recipe,SEWUI.fab2[entryKey(e)]); if(R.miss.length) return 'Bring '+R.miss.join(', ');
  return ''; }
// ---------- open / close (04e_cave.js calls openSew at the machine ; 10_combat.js and 14 still call closeSew and sew)
openSew=function(){ if(!benchMachine()){ msg('No machine. The Machine Stall in the Low sells one.',2.4); return; } SEWUI.open=true; UI.sewOpen=true; $('bench').classList.add('on'); renderBench(); };
closeSew=function(){ SEWUI.open=false; if(!SEWUI.game) UI.sewOpen=false; $('bench').classList.remove('on'); };
renderSew=function(){ if(SEWUI.open) renderBench(); };
sew=function(i){ if(!SEWUI.open) return; SEWUI.sel=clamp(i,0,SEWUI.list.length-1); renderBench(); };
// a small drawing of the pattern's cut line on its fabric, for the notebook
function patIcon(shape,fab,sz=34,lock=false){ const c=document.createElement('canvas'); c.width=c.height=sz; const g=c.getContext('2d');
  g.fillStyle=lock?'#4a4640':'#e8dcc0'; g.fillRect(0,0,sz,sz); const pts=CUT_SHAPES[shape]||CUT_SHAPES.cap;
  g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x*sz,y*sz):g.moveTo(x*sz,y*sz)); g.closePath();
  if(fab&&!lock){ g.fillStyle=hx(FABRICS[fab].c); g.fill(); } g.strokeStyle=lock?'#8a8478':'#2a2018'; g.lineWidth=1.2; g.stroke(); return c; }
function swatch(fab,sz,shape){ const c=document.createElement('canvas'); c.width=c.height=sz; c.className='sw'; const g=c.getContext('2d');
  g.fillStyle='#5a4028'; g.fillRect(0,0,sz,sz); drawFabric(g,sz*.06,sz*.06,sz*.88,sz*.88,fab);
  if(shape){ g.save(); g.setLineDash([7,5]); g.strokeStyle='rgba(255,255,255,.85)'; g.lineWidth=2; g.beginPath(); CUT_SHAPES[shape].forEach(([x,y],i)=>i?g.lineTo(x*sz,y*sz):g.moveTo(x*sz,y*sz)); g.closePath(); g.stroke(); g.restore(); }
  return c; }
const STAT_N={health:'Life',defense:'Defense',attack:'Attack',speed_pct:'Speed %',attack_speed_pct:'Attack speed %',crit:'Crit',lifesteal:'Lifesteal',poison_res:'Poison res.',cold_res:'Cold res.',damage_reduction:'Damage cut',damage_bonus:'Damage',style:'Style',health_pct:'Life %',defense_pct:'Defense %',attack_pct:'Attack %',all_pct:'All stats %'};
const fmtStat=(k,v)=>['crit','lifesteal','damage_reduction','damage_bonus'].includes(k)?Math.round(v*100)+' %':(Math.round(v*10)/10);
function renderBench(){ const B=$('bench'), M=benchMachine(), Sh=benchShears(); if(!B||!M) return; SEWUI.list=benchEntries(); SEWUI.sel=clamp(SEWUI.sel,0,SEWUI.list.length-1);
  const e=SEWUI.list[SEWUI.sel], why=lockReason(e), d=entryDef(e);
  B.innerHTML=`<div class="hd"><h2>THE BENCH</h2><small>${M.name} · quality up to ${Math.round(M.max_quality*100)} % · ${Sh.name} · Level ${S.level} (${S.xp} / ${xpNeed(S.level)} XP)</small></div>
    <div class="cols"><div class="nb"></div><div class="mid"></div><div class="rt"></div></div>
    <div class="bt"><button class="sw1" ${why?'disabled':''}>SEW <kbd>Enter</kbd></button><button class="qs" ${why||e.kind==='bandage'?'disabled':''}>QUICK SEW <kbd>Q</kbd></button></div>
    <div class="ft"><kbd>↑</kbd><kbd>↓</kbd> pattern · <kbd>←</kbd><kbd>→</kbd> fabric · <kbd>L</kbd> logo · <kbd>Esc</kbd> close</div>`;
  // the notebook (left)
  const nb=B.querySelector('.nb'); let lastSlot='';
  SEWUI.list.forEach((x,i)=>{ if(x.slot!==lastSlot){ lastSlot=x.slot; nb.insertAdjacentHTML('beforeend',`<div class="sl">${x.slot==='bandage'?'CARE':SLOT_NAME[x.slot].toUpperCase()}</div>`); }
    const xd=entryDef(x), r=lockReason(x), lock=!!r&&!/^Bring/.test(r)&&!/^You carry/.test(r);
    const it=document.createElement('div'); it.className='it'+(i===SEWUI.sel?' on':'')+(lock?' lock':'');
    const nm=x.kind==='bandage'?'Bandages ×3':x.kind==='style'?x.P.name+' <span style="opacity:.6">(any town fabric)</span>':x.d.name;
    const sub=x.kind==='bandage'?'1 Linen':r||(xd?RARITY[defRarity(xd)].n:'');
    it.appendChild(patIcon(x.kind==='bandage'?'strip':(PATTERNS[x.kind==='style'?x.pattern:x.d.pattern]||{}).shape,x.kind==='bandage'?'cotton':xd&&xd.fabric,30,lock));
    it.insertAdjacentHTML('beforeend',`<div><b style="color:${xd?RARITY[defRarity(xd)].c:'#e8dcc0'}">${nm}</b><i>${sub}</i></div>`);
    it.onclick=()=>{ SEWUI.sel=i; SFX.blip(); renderBench(); }; nb.appendChild(it); });
  const on=nb.querySelector('.it.on'); if(on) on.scrollIntoView({block:'nearest'});
  // the cloth (centre)
  const mid=B.querySelector('.mid'), rt=B.querySelector('.rt');
  if(e.kind==='bandage'){ mid.appendChild(swatch('cotton',220,'strip')); mid.insertAdjacentHTML('beforeend',`<div class="nm">Bandages ×3</div><div class="need">Linen ×1 (you have ${S.mat.cotton||0}) · you carry ${S.bandages||0} / ${BAL.bandage.max}</div>${why?`<div class="why">${why}</div>`:''}`);
    rt.innerHTML=`<h4>CARE</h4><div class="sp">Linen torn into strips (10.6). H : ${BAL.bandage.heal} Life in ${BAL.bandage.heal_s} s.</div>`; wireBench(e); return; }
  const fab=d.fabric, shape=(PATTERNS[d.pattern]||{}).shape, R=resolveRecipe(d.recipe,SEWUI.fab2[entryKey(e)]), r=defRarity(d), logo=entryLogo(e,d);
  mid.appendChild(swatch(fab,230,shape));
  mid.insertAdjacentHTML('beforeend',`<div class="rr" style="color:${RARITY[r].c}">${RARITY[r].n.toUpperCase()} · ${SLOT_NAME[d.slot]}</div><div class="nm">${d.name}</div>`);
  if(e.kind==='style'){ const pk=document.createElement('div'); pk.className='pick';
    for(const f of townFabrics()){ const s=document.createElement('span'), lv=FABRICS[f].level||1; s.textContent=`${FABRICS[f].n} ${S.mat[f]||0}`; s.title=lv>S.level?'Level '+lv:'';
      s.className=(f===fab?'on':'')+((S.mat[f]||0)<e.P.fabrics||lv>S.level?' no':''); s.style.color=RARITY[FABRICS[f].r].c; s.onclick=()=>{ SEWUI.fab[entryKey(e)]=f; renderBench(); }; pk.appendChild(s); }
    mid.appendChild(pk); }
  if(d.recipe.any){ const pk=document.createElement('div'); pk.className='pick'; pk.insertAdjacentHTML('beforeend','<span style="border:none;cursor:default">Pocket :</span>');
    for(const f of Object.keys(S.mat).filter(k=>sewable(k)&&S.mat[k]>0)){ const s=document.createElement('span'); s.textContent=FABRICS[f].n; s.className=f===R.second?'on':''; s.onclick=()=>{ SEWUI.fab2[entryKey(e)]=f; renderBench(); }; pk.appendChild(s); }
    mid.appendChild(pk); }
  mid.insertAdjacentHTML('beforeend',`<div class="need">${Object.entries(d.recipe).map(([k,n])=>`${k==='any'?'Any fabric':k==='leather'?'Leather (any kind)':FABRICS[k].n} ×${n}${k!=='any'&&k!=='leather'?` <span style="opacity:.6">(you have ${S.mat[k]||0})</span>`:''}`).join(' · ')}</div>`);
  mid.insertAdjacentHTML('beforeend',`<div class="pick"><span class="${logo?'on':''}" id="lgo">${d.logo==='forced'||d.logo==='required'?'SDF logo (always)':d.logo==='none'?'No logo':logo?'SDF logo ✓':'Plain, no logo'}</span></div>`);
  if(why) mid.insertAdjacentHTML('beforeend',`<div class="why">${why}</div>`);
  // what it will give (right) : a range from 80 % to the machine's cap
  const tmp={id:entryPieceId(e),logo,r,q:1,fab:[fab]}, lo=pieceStats(tmp,SEWQ.q_min), hi=pieceStats(tmp,M.max_quality);
  const rows=Object.keys(hi).map(k=>{ const a=fmtStat(k,lo[k]), b=fmtStat(k,hi[k]); return `<tr><td>${STAT_N[k]||k}</td><td>${a===b?a:a+' – '+b}</td></tr>`; }).join('');
  const sets=setsOf(d).map(s=>`<span style="color:${SETS[s].color}">■</span> ${SETS[s].name} (${SETS[s].need} pieces)`).join('<br>');
  const v0=Math.round(SEWQ.value_base_by_rarity[r]), vl=Math.round(v0*SEWQ.logo_value_mult);
  rt.innerHTML=`<h4>THE PIECE</h4><table>${rows||'<tr><td class="dim">No stats</td><td></td></tr>'}</table>
    ${d.special?`<h4>SPECIAL</h4><div class="sp">${d.special.text}</div>`:''}${sets?`<h4>SET</h4><div class="sp">${sets}</div>`:''}
    ${d.gift_for?`<h4>A GIFT</h4><div class="sp">For ${d.gift_for}. Kept, never worn.${d.desc?' '+d.desc:''}</div>`:''}
    <h4>VALUE AT 100 %</h4><table><tr><td>Plain</td><td>${v0} $</td></tr><tr><td>With the logo</td><td>${vl} $</td></tr></table>
    <h4>NUMBER</h4><div class="sp">It will be SDF N°${String(PIECE_NO+1).padStart(3,'0')}.</div>
    <h4>XP</h4><div class="sp">${sewXP({r,q:SEWQ.q_min})} – ${sewXP({r,q:M.max_quality})} XP</div>`;
  const lg=B.querySelector('#lgo'); if(lg) lg.onclick=()=>toggleLogo();
  wireBench(e); }
function wireBench(e){ const B=$('bench'); B.querySelector('.sw1').onclick=()=>startSew(false); B.querySelector('.qs').onclick=()=>startSew(true); }
function toggleLogo(){ const e=SEWUI.list[SEWUI.sel], d=entryDef(e); if(!d||d.logo!=='optional'){ SFX.blip(); return; } const k=entryKey(e); SEWUI.logo[k]=!SEWUI.logo[k]; SFX.sew(); renderBench(); }
function cycleFab(dir){ const e=SEWUI.list[SEWUI.sel]; if(e.kind!=='style') return; const L=townFabrics(), i=L.indexOf(entryFab(e)); SEWUI.fab[entryKey(e)]=L[(i+dir+L.length)%L.length]; SFX.blip(); renderBench(); }
function benchKey(code){ if(code==='Escape'||code==='KeyE'){ closeSew(); return; }
  if(code==='ArrowDown'||code==='KeyS'){ SEWUI.sel=Math.min(SEWUI.list.length-1,SEWUI.sel+1); renderBench(); }
  else if(code==='ArrowUp'||code==='KeyW'){ SEWUI.sel=Math.max(0,SEWUI.sel-1); renderBench(); }
  else if(code==='ArrowLeft'||code==='KeyA') cycleFab(-1); else if(code==='ArrowRight'||code==='KeyD') cycleFab(1);
  else if(code==='Enter'||code==='Space') startSew(false); else if(code==='KeyQ') startSew(true); else if(code==='KeyL') toggleLogo(); }
// ---------- sewing it
function bandageRecipe(){ return RECIPES.find(r=>r.id==='bandage'); }
function startSew(quick){ const e=SEWUI.list[SEWUI.sel], why=lockReason(e); if(why){ SFX.blip(); msg(why,1.8); return; }
  if(e.kind==='bandage'){ sewBandages(bandageRecipe()); renderBench(); return; }
  const d=entryDef(e), plan={id:entryPieceId(e),d,logo:entryLogo(e,d),pick2:SEWUI.fab2[entryKey(e)],logoFree:d.logo==='optional'};
  if(quick){ finishSew(plan,null); return; }
  $('bench').classList.remove('on'); SEWUI.open=false; startMini(plan); }
// quality (11.4) : the three scores, or Quick Sew. The machine caps it
function sewQuality(scores){ const M=benchMachine(), w=MINI.weights; let q=scores?SEWQ.q_min+SEWQ.q_span*(w[0]*scores.cut+w[1]*scores.stitch+w[2]*scores.finish)/100:SEWQ.quick_sew_q;
  q=Math.round(q*1000)/1000; return {raw:q,q:Math.min(q,M.max_quality),capped:q>M.max_quality}; }
function finishSew(plan,scores){ const d=plan.d, R=resolveRecipe(d.recipe,plan.pick2); if(R.miss.length){ SFX.blip(); msg('Bring '+R.miss.join(', '),2); return null; }
  for(const [k,n] of Object.entries(R.use)) S.mat[k]-=n;
  const Q=sewQuality(scores), fab=[d.fabric,R.second||d.fabric];
  const p=makePiece(plan.id,{q:Q.q,logo:plan.logo,fab}); S.pieces.push(p);
  const xp=sewXP(p); gainXP(xp); SFX.loot(); if(p.r>=2) SFX.mythic();
  toast(p.r,`<span class="no">${pieceNo(p)}</span>${p.name}`,`Quality ${Math.round(p.q*100)} %${Q.capped?' (your '+benchMachine().name+' caps it)':''} · +${xp} XP`);
  renderInv(); renderGoals(); if(typeof autosave==='function') autosave();
  if(!scores&&SEWUI.open) renderBench();
  return {p,Q,xp}; }
// ======================================================================= the mini-game (11.4) : Cut, Stitch, Finish
const GAMEEL=()=>$('sewgame');
function startMini(plan){ const el=GAMEEL(), cv=el.querySelector('canvas'); el.classList.add('on'); el.querySelector('.card').classList.remove('on');
  UI.sewOpen=true; const d=plan.d, P=PATTERNS[d.pattern]||PATTERNS.beanie;
  const G=SEWUI.game={plan,phase:'intro',t:0,scores:{cut:0,stitch:0,finish:0},cv,g:cv.getContext('2d'),fab:d.fabric,shape:CUT_SHAPES[P.shape]||CUT_SHAPES.cap,ncorners:clamp(P.corners||4,3,5),
    mx:0,my:0,down:false,clicks:[],sparks:[],logoFree:plan.logoFree,logo:plan.logo,last:performance.now()};
  const fc=document.createElement('canvas'); fc.width=fc.height=512; drawFabric(fc.getContext('2d'),0,0,512,512,G.fab); G.cloth=fc;
  sizeGame(); cv.onmousemove=ev=>{ G.mx=ev.clientX; G.my=ev.clientY; }; cv.onmousedown=ev=>{ G.mx=ev.clientX; G.my=ev.clientY; G.down=true; G.clicks.push(1); initAudio(); }; cv.onmouseup=()=>{ G.down=false; };
  addEventListener('resize',sizeGame); SFX.sew(); requestAnimationFrame(miniFrame); }
function sizeGame(){ const G=SEWUI.game; if(!G) return; const W=G.cv.width=innerWidth, H=G.cv.height=innerHeight, side=Math.min(W,H)*.66;
  G.W=W; G.H=H; G.side=side; G.x0=(W-side)/2; G.y0=(H-side)/2+H*.02;
  // the cut line, resampled to 120 even points (closed)
  const raw=G.shape.map(([x,y])=>[G.x0+x*side,G.y0+y*side]); let L=0; const seg=[]; for(let i=1;i<raw.length;i++){ const l=Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]); seg.push(l); L+=l; }
  const N=120, pts=[]; for(let k=0;k<N;k++){ let s=k/N*L, i=0; while(i<seg.length-1&&s>seg[i]){ s-=seg[i]; i++; } const a=raw[i], b=raw[i+1], f=seg[i]?s/seg[i]:0; pts.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]); }
  const reached=G.pts&&G.pts.length===N?G.reached:new Array(N).fill(false), dots=G.dots||new Array(N).fill(null);
  G.pts=pts; G.len=L; G.reached=reached; G.dots=dots; G.tol=benchShears().tolerance_px*MINI.tolerance_scale*H/MINI.ref_height_px;
  if(G.sx==null){ G.sx=pts[0][0]; G.sy=pts[0][1]; G.ang=Math.atan2(pts[1][1]-pts[0][1],pts[1][0]-pts[0][0]); } }
function endMini(){ const G=SEWUI.game; if(!G) return; removeEventListener('resize',sizeGame); SEWUI.game=null; GAMEEL().classList.remove('on'); UI.sewOpen=false; }
function miniKey(code){ const G=SEWUI.game; if(!G) return;
  if(G.phase==='result'){ if(code==='KeyW'&&G.res&&G.res.p) wearFromCard(); else if(code==='Enter'||code==='Escape'||code==='KeyE'||code==='Space'){ endMini(); openSew(); } return; }
  if(code==='Escape'){ if(G.phase==='intro'){ endMini(); openSew(); msg('Nothing cut. Your fabric is still in the bag.',2); } else miniDone(); return; }   // after the intro, Esc ends the run : the phases left score 0 (choice E5-11)
  if(G.phase==='stitch'&&(code==='KeyE'||code==='Enter')) G.clicks.push(1);
  if(G.phase==='finish'){ if(G.choose){ if(code==='KeyL'){ G.logo=true; G.choose=false; G.tt=0; } if(code==='KeyH'){ G.logo=false; G.choose=false; G.tt=0; } } else if(code==='Space'||code==='Enter'||code==='KeyE') G.clicks.push(1); } }
function miniFrame(now){ const G=SEWUI.game; if(!G) return; const dt=Math.min(.05,(now-G.last)/1000); G.last=now; G.t+=dt;
  if(G.phase==='intro'){ if(G.t>=MINI.intro_s){ G.phase='cut'; G.t=0; G.clicks.length=0; } }
  else if(G.phase==='cut') cutTick(G,dt); else if(G.phase==='stitch') stitchTick(G,dt); else if(G.phase==='finish') finishTick(G,dt);
  drawMini(G); if(SEWUI.game===G) requestAnimationFrame(miniFrame); }
// ---- Cut : hold the mouse, the scissors go forward on their own, the mouse steers. Score = % of the line cut within the scissors' tolerance
function cutTick(G,dt){ const sp=G.len/MINI.cut_s;
  if(G.down){ const want=Math.atan2(G.my-G.sy,G.mx-G.sx); let da=((want-G.ang+Math.PI*3)%(Math.PI*2))-Math.PI; da=clamp(da,-MINI.turn_rate*dt,MINI.turn_rate*dt); G.ang+=da;
    G.sx+=Math.cos(G.ang)*sp*dt; G.sy+=Math.sin(G.ang)*sp*dt; (G.trail=G.trail||[]).push([G.sx,G.sy]); G.cutT=(G.cutT||0)+dt;
    if(Math.random()<dt*14) G.sparks.push({x:G.sx,y:G.sy,vx:RS(-60,60),vy:RS(-90,-20),t:0,c:hx(FABRICS[G.fab].c)}); }
  for(let i=0;i<G.pts.length;i++) if(!G.reached[i]&&Math.hypot(G.pts[i][0]-G.sx,G.pts[i][1]-G.sy)<=G.tol) G.reached[i]=true;
  const n=G.reached.filter(Boolean).length;
  if(n>=G.pts.length-1||(G.cutT||0)>=MINI.cut_s*1.25||G.t>=MINI.cut_s*2.2){ G.scores.cut=Math.min(100,100*n/G.pts.length*(1+benchShears().cut_bonus)); G.phase='stitch'; G.t=0; G.clicks.length=0;
    G.v=0; G.green=0; G.ph=Math.random()*6.28; G.ph2=Math.random()*6.28; G.rot=0; G.rotT=0; G.sewPh=0;
    const n2=G.ncorners; G.corners=[]; for(let k=0;k<n2;k++) G.corners.push({t:1.6+(k+.5)*(MINI.stitch_s-2.6)/n2+RS(-.4,.4),done:false,miss:false}); SFX.good(); } }
// ---- Stitch : Space is the pedal ; keep the needle's speed in the green. Click (or E) at each corner to turn the fabric
function stitchTick(G,dt){ const M=MINI; G.v=clamp(G.v+(K('Space')?M.pedal_accel:-M.pedal_decel)*dt,0,1);
  const c=clamp(.5+M.green_amp*Math.sin(G.t*M.green_speed*6.283+G.ph)+.08*Math.sin(G.t*M.green_speed*10.7+G.ph2),M.green_width/2,1-M.green_width/2); G.gc=c;
  const inG=Math.abs(G.v-c)<=M.green_width/2; if(inG) G.green+=dt;
  G.sewPh+=G.v*22*dt; if(G.sewPh>=1){ G.sewPh-=1; SFX.sew(); }
  const k=Math.min(G.pts.length-1,Math.floor(G.t/M.stitch_s*G.pts.length)); for(let i=0;i<=k;i++) if(G.dots[i]==null) G.dots[i]=inG;
  for(const cn of G.corners) if(!cn.done&&!cn.miss&&G.t>cn.t+M.corner_window_s){ cn.miss=true; SFX.blip(); }
  while(G.clicks.length){ G.clicks.pop(); const cn=G.corners.find(x=>!x.done&&!x.miss&&Math.abs(G.t-x.t)<=M.corner_window_s); if(cn){ cn.done=true; G.rot+=Math.PI/2; SFX.good(); } }
  G.rotT+=(G.rot-G.rotT)*Math.min(1,dt*10);
  if(G.t>=M.stitch_s){ const miss=G.corners.filter(x=>!x.done).length; G.scores.stitch=clamp(100*G.green/M.stitch_s-M.corner_penalty*miss,0,100);
    G.phase='finish'; G.t=0; G.clicks.length=0; G.tries=[]; G.tt=0; G.choose=G.logoFree; G.flash=null; G.rot=G.rotT=0; } }
// ---- Finish : logo or plain hem ; a ring closes, click when it sits on the circle. 3 tries : perfect 100, good 70, miss 30
function finishTick(G,dt){ const M=MINI; if(G.choose){ G.clicks.length=0; return; }
  G.tt+=dt; if(G.flash) G.flash.t-=dt;
  const R=G.side*.13, frac=(G.tt%M.ring_period_s)/M.ring_period_s, r=R*(2.3-1.9*frac); G.ring=r; G.R=R;
  const score=s=>{ G.tries.push(s); G.flash={s,t:.5}; s>=100?SFX.good():s>=70?SFX.sew():SFX.blip(); G.tt=0; };
  if(G.clicks.length){ G.clicks.length=0; const err=Math.abs(r-R)/R; score(err<=M.perfect_tol?M.finish_scores[0]:err<=M.good_tol?M.finish_scores[1]:M.finish_scores[2]); }
  else if(G.tt>=M.ring_period_s) score(M.finish_scores[2]);
  if(G.tries.length>=M.finish_tries&&(!G.flash||G.flash.t<=0)){ G.scores.finish=G.tries.reduce((a,b)=>a+b,0)/G.tries.length; miniDone(); } }
function miniDone(){ const G=SEWUI.game; G.plan.logo=G.logo; const res=finishSew(G.plan,G.scores); G.phase='result'; G.res=res; showCard(G); }
function showCard(G){ const c=GAMEEL().querySelector('.card'), r=G.res; c.classList.add('on');
  if(!r){ c.innerHTML='<h3>The fabric ran short</h3><div class="bt"><button>BACK <kbd>Enter</kbd></button></div>'; c.querySelector('button').onclick=()=>{ endMini(); openSew(); }; return; }
  const p=r.p, st=pieceStats(p), d=pieceDef(p.id), M=benchMachine(), sc=G.scores;
  c.innerHTML=`<div class="rr" style="font:700 11px Cinzel,serif;letter-spacing:.3em;color:${RARITY[p.r].c}">${RARITY[p.r].n.toUpperCase()}</div><h3 style="color:${RARITY[p.r].c}">${p.name}</h3>
    <div style="font:700 13px Cinzel,serif;letter-spacing:.2em;opacity:.8">${pieceNo(p)}${p.logo?' · SDF logo':''}</div>
    <table><tr><td>Cut</td><td>${Math.round(sc.cut)}</td></tr><tr><td>Stitch</td><td>${Math.round(sc.stitch)}</td></tr><tr><td>Finish</td><td>${Math.round(sc.finish)}</td></tr></table>
    <div>Quality</div><div class="q">${Math.round(p.q*100)} %</div>${r.Q.capped?`<div style="font-style:italic;opacity:.8">(${Math.round(r.Q.raw*100)} %, capped by your ${M.name} at ${Math.round(M.max_quality*100)} %)</div>`:''}
    <table>${Object.entries(st).map(([k,v])=>`<tr><td>${STAT_N[k]||k}</td><td style="color:var(--gold)">${fmtStat(k,v)}</td></tr>`).join('')}</table>
    <div style="opacity:.8">+${r.xp} XP · worth ${pieceValue(p)} $</div>
    <div class="bt">${d.wearable!==false?'<button class="w">WEAR IT <kbd>W</kbd></button>':''}<button class="b">BACK TO THE BENCH <kbd>Enter</kbd></button></div>`;
  const w=c.querySelector('.w'); if(w) w.onclick=wearFromCard; c.querySelector('.b').onclick=()=>{ endMini(); openSew(); }; SFX.fanfare&&p.q>=1.1&&SFX.mythic(); }
function wearFromCard(){ const G=SEWUI.game, p=G&&G.res&&G.res.p; endMini(); if(p&&wear(p)) toast(p.r,p.name,'You wear it.'); }
// ---- drawing : the table seen from above, the cloth, the line, the gauges
function drawMini(G){ const g=G.g, W=G.W, H=G.H, sd=G.side, cx=G.x0+sd/2, cy=G.y0+sd/2;
  g.fillStyle='#3a2a1a'; g.fillRect(0,0,W,H); g.globalAlpha=.08; for(let y=0;y<H;y+=9){ g.fillStyle=y%18?'#000':'#fff'; g.fillRect(0,y,W,3); } g.globalAlpha=1;
  const vg=g.createRadialGradient(cx,cy,sd*.3,cx,cy,Math.max(W,H)*.7); vg.addColorStop(0,'rgba(255,200,120,.12)'); vg.addColorStop(1,'rgba(0,0,0,.7)'); g.fillStyle=vg; g.fillRect(0,0,W,H);
  g.save(); g.translate(cx,cy); g.rotate(G.phase==='stitch'?G.rotT:0); g.translate(-cx,-cy);
  g.shadowColor='rgba(0,0,0,.6)'; g.shadowBlur=24; g.drawImage(G.cloth,G.x0,G.y0,sd,sd); g.shadowBlur=0;
  // the pattern's line in white dashes
  g.setLineDash([10,7]); g.lineWidth=2.5; g.strokeStyle='rgba(255,255,255,.85)'; g.beginPath(); G.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.stroke(); g.setLineDash([]);
  if(G.phase==='cut'||G.phase==='intro'){ g.strokeStyle='rgba(20,12,8,.9)'; g.lineWidth=3; g.beginPath(); (G.trail||[]).forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.stroke();
    g.fillStyle='rgba(120,255,140,.5)'; G.pts.forEach((p,i)=>{ if(G.reached[i]){ g.beginPath(); g.arc(p[0],p[1],2.5,0,6.283); g.fill(); } });
    g.save(); g.translate(G.sx,G.sy); g.rotate(G.ang); g.font='34px serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#e8e8f0'; g.fillText('✂',0,0); g.restore();
    g.strokeStyle='rgba(255,255,255,.25)'; g.beginPath(); g.arc(G.sx,G.sy,G.tol,0,6.283); g.stroke(); }
  if(G.phase==='stitch'||G.phase==='finish'||G.phase==='result'){ G.pts.forEach((p,i)=>{ if(G.dots[i]==null) return; g.fillStyle=G.dots[i]?'#f0e6c8':'#c0503a'; g.fillRect(p[0]-3,p[1]-1.2,6,2.4); }); }
  if(G.phase==='finish'||G.phase==='result'){ if(G.logo) drawSDF(g,cx,cy,sd*.16,'rgba(240,230,210,.92)',1.6); else { g.setLineDash([5,4]); g.strokeStyle='rgba(240,230,210,.8)'; g.lineWidth=2; g.strokeRect(cx-sd*.14,cy-sd*.08,sd*.28,sd*.16); g.setLineDash([]); }
    if(G.phase==='finish'&&!G.choose){ g.lineWidth=3; g.strokeStyle='#e8c070'; g.beginPath(); g.arc(cx,cy,G.R,0,6.283); g.stroke(); g.strokeStyle='rgba(255,255,255,.9)'; g.lineWidth=2; g.beginPath(); g.arc(cx,cy,G.ring,0,6.283); g.stroke(); } }
  g.restore();
  for(let i=G.sparks.length-1;i>=0;i--){ const s=G.sparks[i]; s.t+=1/60; s.x+=s.vx/60; s.y+=s.vy/60; s.vy+=200/60; if(s.t>.8){ G.sparks.splice(i,1); continue; } g.strokeStyle=s.c; g.globalAlpha=1-s.t/.8; g.beginPath(); g.moveTo(s.x,s.y); g.lineTo(s.x+s.vx*.04,s.y+s.vy*.04); g.stroke(); } g.globalAlpha=1;
  // the words and gauges
  const title=(t,sub)=>{ g.textAlign='center'; g.fillStyle='#e8c070'; g.font='900 30px Cinzel,serif'; g.fillText(t,W/2,54); g.fillStyle='rgba(239,233,223,.8)'; g.font='italic 17px Spectral,serif'; g.fillText(sub,W/2,82); };
  const bar=(f,col)=>{ g.fillStyle='rgba(0,0,0,.5)'; g.fillRect(W/2-160,96,320,6); g.fillStyle=col; g.fillRect(W/2-160,96,320*clamp(f,0,1),6); };
  if(G.phase==='intro'){ title('CUT','Hold the mouse button : the scissors go on their own. Steer with the mouse. Esc : put the fabric back.'); }
  else if(G.phase==='cut'){ title('CUT','Hold the button and steer along the dashes.'); bar((G.cutT||0)/(MINI.cut_s*1.25),'#e8c070'); }
  else if(G.phase==='stitch'){ title('STITCH','Space is the pedal : keep the needle in the green. Click (or E) at each corner.'); bar(G.t/MINI.stitch_s,'#e8c070');
    const gx=W-90, gy=H*.2, gh=H*.6; g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(gx,gy,26,gh); g.fillStyle='rgba(90,200,110,.75)'; g.fillRect(gx,gy+gh*(1-G.gc-MINI.green_width/2),26,gh*MINI.green_width);
    g.fillStyle='#fff'; g.fillRect(gx-6,gy+gh*(1-G.v)-2,38,4); g.font='700 11px Cinzel,serif'; g.fillStyle='#e8c070'; g.fillText('SPEED',gx+13,gy-10);
    const tx=W/2-240, ty=H-70; g.fillStyle='rgba(0,0,0,.5)'; g.fillRect(tx,ty,480,8); const nx=tx+240; g.fillStyle='#fff'; g.fillRect(nx-1,ty-14,2,36);
    for(const cn of G.corners){ const x=nx+(cn.t-G.t)*80; if(x<tx||x>tx+480) continue; g.fillStyle=cn.done?'#7aff8a':cn.miss?'#ff6a4a':'#e8c070'; g.font='22px serif'; g.fillText('⟳',x,ty+2); } }
  else if(G.phase==='finish'){ if(G.choose) title('FINISH','L : stitch the SDF logo (+20 % value) · H : a plain hem');
    else { title('FINISH',`Click (or Space) when the ring sits on the gold circle. Try ${Math.min(MINI.finish_tries,G.tries.length+1)} of ${MINI.finish_tries}.`);
      if(G.flash&&G.flash.t>0){ g.font='900 34px Cinzel,serif'; g.fillStyle=G.flash.s>=100?'#7aff8a':G.flash.s>=70?'#e8c070':'#ff6a4a'; g.fillText(G.flash.s>=100?'PERFECT':G.flash.s>=70?'GOOD':'MISS',W/2,H-60); } } }
  if(G.phase!=='intro'&&G.phase!=='result'){ g.textAlign='left'; g.font='600 14px Cinzel,serif'; g.fillStyle='rgba(239,233,223,.8)';
    g.fillText(`Cut ${G.phase==='cut'?'…':Math.round(G.scores.cut)}   Stitch ${G.phase==='stitch'||G.phase==='cut'?'…':Math.round(G.scores.stitch)}`,24,H-24); } }
// ---------- keys : the bench and the mini-game take every key while they are open (no punch, no roll behind them)
{ const _ok=onKey; onKey=function(code,e){ if(SEWUI.game){ miniKey(code); return; } if(SEWUI.open){ benchKey(code); return; } return _ok(code,e); }; }
// ---------- test hook : __sdf.sewSim({cut,stitch,finish}) sews the selected bench entry without the game ; __sdf.machine('master')
setTimeout(()=>{ const T=window.__sdf; if(!T) return;
  T.sewSim=(sc={cut:50,stitch:50,finish:50},id)=>{ if(id){ const i=benchEntries().findIndex(e=>entryPieceId(e)===id); if(i<0) return 'not on the bench : '+id; SEWUI.sel=i; } SEWUI.list=benchEntries(); const e=SEWUI.list[SEWUI.sel], why=lockReason(e); if(why) return why; const d=entryDef(e);
    const r=finishSew({id:entryPieceId(e),d,logo:entryLogo(e,d),pick2:SEWUI.fab2[entryKey(e)]},sc); return r&&{id:r.p.id,q:r.p.q,xp:r.xp}; };
  T.machine=k=>{ S.st.machine='placed'; S.sew.machine=k; return MACHINES[k]; }; T.sewQ=sewQuality; },0);

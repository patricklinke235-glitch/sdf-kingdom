// ===================== 16c INVENTORY : the inventory screen (16.9). Step 5 of the build order. I opens and closes it.
// Left : the 7 slots (click one to take it off). Middle : the bag (click a piece to wear it). Right : the piece you point at,
// your totals, the sets and the weapon you hold. Takes the place of the small stats panel of step 2 (renderStats, toggleStats).
const INVUI={open:false,hover:null};
{ const st=document.createElement('style'); st.textContent=`
#invs{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1060px,96vw);height:min(620px,92vh);display:none;pointer-events:auto;z-index:20;padding:16px 18px;box-sizing:border-box;
  background:linear-gradient(rgba(20,14,10,.9),rgba(12,9,20,.92));font:14px Spectral,Georgia,serif;color:var(--cream)}
#invs.on{display:flex;flex-direction:column}#invs h2{margin:0;font:900 20px Cinzel,serif;letter-spacing:.3em;color:var(--gold)}
#invs .hd{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px dashed var(--line);padding-bottom:8px;margin-bottom:10px}#invs .hd small{font:600 12px Cinzel,serif;letter-spacing:.08em;opacity:.75}
#invs .cols{display:grid;grid-template-columns:230px 1fr 290px;gap:14px;flex:1;min-height:0}
#invs h4{margin:8px 0 5px;font:700 11px Cinzel,serif;letter-spacing:.25em;color:var(--gold)}
#invs .slot,#invs .pc{position:relative;display:flex;gap:8px;align-items:center;padding:4px 6px;margin-bottom:4px;cursor:pointer;border:1px solid rgba(255,255,255,.08);background:rgba(232,220,192,.05)}
#invs .slot:hover,#invs .pc:hover{background:rgba(216,180,106,.14)}#invs .slot canvas,#invs .pc canvas{flex:none;border:2px solid #555}
#invs .slot b,#invs .pc b{font:600 12px Cinzel,serif;display:block}#invs .slot i,#invs .pc i{font-size:11px;opacity:.65;display:block}
#invs .slot.empty{cursor:default;opacity:.5}#invs .corner{position:absolute;right:0;top:0;width:0;height:0;border-style:solid;border-width:0 12px 12px 0}
#invs .bag{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:4px;align-content:start}
#invs .pc.gift{cursor:default}#invs .pc.gift i{color:#e8c070;opacity:.9}
#invs .rt{border-left:1px dashed var(--line);padding-left:12px;overflow:auto}#invs table{width:100%;border-collapse:collapse;font-size:13px}#invs td{padding:1px 0}#invs td:last-child{text-align:right;color:var(--gold)}
#invs .tip{min-height:120px;border:1px solid var(--line);padding:6px 8px;background:rgba(0,0,0,.25);font-size:13px}#invs .tip .nm{font:700 14px Cinzel,serif}#invs .tip .sp{font-style:italic}
#invs .set{font-size:12px}#invs .set.on{color:#9be08a}#invs .wp{padding:2px 6px;cursor:pointer;font:600 12px Cinzel,serif;border-left:3px solid transparent}#invs .wp.on{border-left-color:var(--gold);background:rgba(216,180,106,.14)}
#invs .ft{margin-top:6px;text-align:center;font:11px Cinzel,serif;letter-spacing:.15em;opacity:.55}`;
  document.head.appendChild(st); const b=document.createElement('div'); b.id='invs'; b.className='panel'; document.body.appendChild(b); }
// the piece's little picture : its pattern's cut shape in its fabric, framed in its rarity colour
function pieceIcon(p,sz=34){ const d=pieceDef(p.id)||{}, P=PATTERNS[d.pattern]||{}, c=patIcon(P.shape||'cap',p.fab&&p.fab[0]||d.fabric,sz); c.style.borderColor=RARITY[p.r||0].c; return c; }
function setCorner(p){ const d=pieceDef(p.id); const s=d&&setsOf(d)[0]||(p.logo?'sdf':null); return s&&SETS[s]?`<span class="corner" style="border-color:transparent ${SETS[s].color} transparent transparent"></span>`:''; }
function pieceTip(p){ if(!p) return '<i style="opacity:.6">Point at a piece to see it.</i>'; const d=pieceDef(p.id)||{}, R=RARITY[p.r||0];
  const st=Object.entries(pieceStats(p)).map(([k,v])=>`<tr><td>${STAT_N[k]||k}</td><td>${v>0?'+':''}${fmtStat(k,v)}</td></tr>`).join('');
  const sets=setsOf(d).map(s=>SETS[s]&&SETS[s].name).filter(Boolean); if(p.logo) sets.push(SETS.sdf.name);
  return `<div class="nm" style="color:${R.c}">${p.name}</div><div style="font-size:12px">${pieceNo(p)?pieceNo(p)+' · ':''}${R.n} · quality ${Math.round((p.q||1)*100)} %${p.logo?' · SDF logo':''}</div>
    <table>${st}</table>${d.special?`<div class="sp">${d.special.text||d.special.id}</div>`:''}${sets.length?`<div style="font-size:12px">Set : ${sets.join(', ')}</div>`:''}
    <div style="font-size:12px;opacity:.8">Worth ${pieceValue(p)} $${d.gift_for?' · a gift, keep it for '+(d.gift_for||'its owner'):''}</div>`; }
const isGift=p=>{ const d=pieceDef(p.id); return !d||d.wearable===false||p.given; };
renderStats=function(){ const e=$('invs'); if(!e||!INVUI.open) return; const s=heroStats(), W=S.worn, bag=S.pieces.filter(p=>!Object.values(W).includes(p)&&!p.given);
  e.innerHTML=`<div class="hd"><h2>INVENTORY</h2><small>Level ${S.level} · ${S.money??0} $ · ${S.bandages||0} bandages</small></div><div class="cols">
    <div class="sl"><h4>WORN</h4></div><div><h4>THE BAG · ${bag.length} PIECES</h4><div class="bag"></div></div><div class="rt"><h4>PIECE</h4><div class="tip"></div><h4>YOU</h4><table class="tot"></table><h4>SETS</h4><div class="sets"></div><h4>WEAPON</h4><div class="wps"></div></div></div>
    <div class="ft">CLICK A PIECE TO WEAR IT · CLICK A SLOT TO TAKE IT OFF · I OR ESC TO CLOSE</div>`;
  const tip=e.querySelector('.tip'), show=p=>{ INVUI.hover=p; tip.innerHTML=pieceTip(p); };
  const row=(p,cls,sub)=>{ const it=document.createElement('div'); it.className=cls; it.appendChild(pieceIcon(p)); const t=document.createElement('div'); t.innerHTML=`<b style="color:${RARITY[p.r||0].c}">${p.name}</b><i>${sub}</i>${setCorner(p)}`; it.appendChild(t);
    it.onmouseenter=()=>show(p); return it; };
  const sl=e.querySelector('.sl'); for(const k of SLOTS){ const p=W[k];
    if(!p){ const it=document.createElement('div'); it.className='slot empty'; it.innerHTML=`<div><b>${SLOT_NAME[k]}</b><i>nothing</i></div>`; sl.appendChild(it); continue; }
    const it=row(p,'slot',SLOT_NAME[k]+' · '+Math.round((p.q||1)*100)+' %'); it.onclick=()=>{ unwear(k); SFX.blip(); }; sl.appendChild(it); }
  const bg=e.querySelector('.bag'); bag.forEach(p=>{ const d=pieceDef(p.id)||{}, gift=isGift(p);
    const it=row(p,'pc'+(gift?' gift':''),gift?'a gift : keep it':(SLOT_NAME[d.slot]||'')+' · '+Math.round((p.q||1)*100)+' %');
    if(!gift) it.onclick=()=>{ if(wear(p)) SFX.sew(); }; bg.appendChild(it); });
  if(!bag.length) bg.innerHTML='<i style="opacity:.6">Nothing in the bag. Sew at your machine.</i>';
  show(INVUI.hover&&S.pieces.includes(INVUI.hover)?INVUI.hover:null);
  const T=[['Life',s.health],['Defense',s.defense],['Attack',s.attack],['Speed',Math.round(s.speed_pct)+' %'],['Attack speed',s.attack_speed.toFixed(2)+' /s'],['Crit',Math.round(s.crit*100)+' %'],
    ['Lifesteal',Math.round(s.lifesteal*100)+' %'],['Damage cut',Math.round(s.damage_reduction*100)+' %'],['Poison res.',s.poison_res],['Cold res.',s.cold_res],['Style',s.style]];
  e.querySelector('.tot').innerHTML=T.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('');
  const sets=s.sets.filter(x=>x.n); e.querySelector('.sets').innerHTML=sets.length?sets.map(x=>`<div class="set${x.on?' on':''}"><span style="color:${x.color}">■</span> ${x.name} ${Math.min(x.n,x.need)}/${x.need}${x.on&&x.special?' · '+x.special.text:''}</div>`).join(''):'<i style="font-size:12px;opacity:.6">No set yet.</i>';
  const wp=e.querySelector('.wps'), own=typeof ownedWeapons==='function'?ownedWeapons():[{id:S.weapon,q:1,name:s.weapon}];
  own.forEach(w=>{ const it=document.createElement('div'); it.className='wp'+(w.id===S.weapon?' on':''); it.textContent=w.name+(w.q&&w.q!==1?' · '+Math.round(w.q*100)+' %':'');
    it.onclick=()=>{ if(typeof holdWeapon==='function'){ holdWeapon(w.id); SFX.blip(); renderStats(); } }; wp.appendChild(it); }); };
toggleStats=function(on){ const e=$('invs'); if(!e) return; on=on??!INVUI.open; if(on&&(UI.dlg||UI.sewOpen||GAME.state!=='play')) return;
  INVUI.open=on; UI.sewOpen=on; e.classList.toggle('on',on); if(on){ renderStats(); SFX.blip(); } };
{ const _ok=onKey; onKey=function(code,e){ if(INVUI.open){ if(code==='KeyI'||code==='Escape'||code==='Tab') toggleStats(false); return; } return _ok(code,e); }; }

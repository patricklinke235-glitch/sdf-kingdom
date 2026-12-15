// ===================== 16d WEAPONS : the weapons (12), Dagny's Rolling Forge and Gideon's machines (9.4, 11.3). Step 5 of the build order.
// A weapon gives its Attack and attack speed (x its quality) and its family's reach, arc, stamina and combo (data/weapons.json).
// Dagny sells the Commons (30 $), forges from materials + a fee, raises a weapon one notch, sells iron and nails. Numbers : data/weapons.json, data/shops.json.
var WPN=await loadData('weapons'), SHOPS=await loadData('shops');   // var : heroStats (16_clothes) asks for weaponDef before this file has loaded
function weaponDef(id){ const w=WPN&&WPN.weapons[id]; if(!w) return null; const b=BAL.weapons[id]||{}; return {...b,...w,special:w.special&&w.special.kind==='fist_damage_bonus'?null:w.special}; }
S.weapons=S.weapons||[{id:'bare_fists',q:1}]; S.weaponQ=S.weaponQ||1; S.forge=S.forge||[];
function ownedWeapons(){ return S.weapons.map(o=>({...o,name:(weaponDef(o.id)||{}).name||o.id})); }
function giveWeapon(id,q=WPN.forge.dwarf_quality){ if(!S.weapons.find(o=>o.id===id)) S.weapons.push({id,q}); }
// the family : reach, arc, stamina, combo. The fists' numbers of step 2 stay the base ; hit reach = the family's reach + 1.15 m (the body)
const FIST0={reach:CB.fists.reach_m,big:CB.fists.reach_big_m,arc:CB.fists.arc_deg,st:ST.cost_light_attack.fists,hits:CB.combo.hits,mult:CB.combo.third_hit_mult};
function applyFamily(w){ const F=WPN.families[w.family];
  if(!F||w.family==='fists'){ CB.fists.reach_m=FIST0.reach; CB.fists.reach_big_m=FIST0.big; CB.fists.arc_deg=FIST0.arc; ST.cost_light_attack.fists=FIST0.st; CB.combo.hits=FIST0.hits; CB.combo.third_hit_mult=FIST0.mult; return; }
  CB.fists.reach_m=F.reach_m+WPN.reach_offset_m; CB.fists.reach_big_m=CB.fists.reach_m+(FIST0.big-FIST0.reach); CB.fists.arc_deg=F.arc_deg;
  ST.cost_light_attack.fists=ST.cost_light_attack[w.family]??F.stamina; CB.combo.hits=F.combo_hits; CB.combo.third_hit_mult=F.last_hit_mult; }
// the weapon in his hand : simple meshes (knife, knuckles), the goblins' club, axe and spear for the rest
let WMESH=[];
function weaponMesh(id){ const u=player.g&&player.g.userData; for(const m of WMESH) m.parent&&m.parent.remove(m); WMESH=[]; for(const r of KNUCKLES) r.visible=id==='rune_knuckles';
  const w=weaponDef(id), L=w&&w.look; if(!u||!u.hands||!L||id==='rune_knuckles') return; const col=c=>parseInt((c||'#888888').slice(1),16);
  if(L.kind==='knuckles'){ for(const h of u.hands) for(const y of[-.05,-.095]){ const r=part(G('knuck',()=>new THREE.TorusGeometry(.048,.012,4,10)),MC(col(L.blade)),0,y,.005,h,false); r.rotation.x=Math.PI/2; WMESH.push(r); } return; }
  let g;
  if(L.kind==='club') g=makeClub(); else if(L.kind==='axe') g=makeAxe(); else if(L.kind==='spear') g=makeSpear();
  else { g=new THREE.Group(); const long=L.kind==='machete'?.46:.26;   // knife, dagger, machete : a grip and a flat blade
    part(G('wgrip',()=>new THREE.BoxGeometry(.03,.12,.03)),MC(col(L.grip)),0,0,0,g); part(G('wblade'+long,()=>{ const b=new THREE.BoxGeometry(.012,long,.05); b.translate(0,long/2+.06,0); return b; }),MC(col(L.blade)),0,0,0,g); }
  g.rotation.x=Math.PI/2; g.position.set(0,-.07,L.kind==='spear'?-.35:.01); u.hands[1].add(g); WMESH.push(g); }
holdWeapon=function(id){ const w=weaponDef(id); if(!w) return; giveWeapon(id,id==='bare_fists'?1:WPN.forge.dwarf_quality); const o=S.weapons.find(x=>x.id===id);
  S.weapon=id; S.weaponQ=o.q||1; S.knuckles=id==='rune_knuckles'; applyFamily(w); weaponMesh(id); setPunchSpeed(heroStats().attack_speed); renderStats(); };
// the goblins drop scrap now (materials.json : "goblins, garage sales"). 1 each (choice E5-20)
if(typeof killGoblin==='function'){ const _kg=killGoblin; killGoblin=function(c){ const r=_kg(c); if(c&&c.pos&&FABRICS.scrap) dropLoot(c.pos.clone().add(V3(RS(-.8,.8),0,RS(-.8,.8))),'scrap'); return r; }; }
// ======================================================================= the shop panel (Dagny ; Gideon's machines and shears)
const SHOPUI={open:false,who:null,tab:0,line:''};
{ const st=document.createElement('style'); st.textContent=`
#shop{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,94vw);max-height:88vh;display:none;pointer-events:auto;z-index:20;padding:16px 20px;box-sizing:border-box;flex-direction:column;
  background:linear-gradient(rgba(24,16,10,.92),rgba(14,10,18,.94));font:14px Spectral,Georgia,serif;color:var(--cream)}#shop.on{display:flex}
#shop h2{margin:0;font:900 20px Cinzel,serif;letter-spacing:.25em;color:var(--gold)}#shop .ln{font-style:italic;opacity:.85;margin:4px 0 8px}
#shop .hd{display:flex;justify-content:space-between;align-items:baseline}#shop .hd small{font:600 13px Cinzel,serif;color:var(--gold)}
#shop .tabs{display:flex;gap:4px;border-bottom:1px dashed var(--line);margin-bottom:8px}#shop .tabs span{padding:4px 12px;cursor:pointer;font:700 12px Cinzel,serif;letter-spacing:.15em;opacity:.6}#shop .tabs span.on{opacity:1;border-bottom:2px solid var(--gold)}
#shop .rows{overflow:auto;flex:1}#shop .row{display:flex;align-items:center;gap:10px;padding:5px 6px;border-bottom:1px solid rgba(255,255,255,.06)}
#shop .row .t{flex:1}#shop .row b{font:600 14px Cinzel,serif}#shop .row i{display:block;font-size:12px;opacity:.7}#shop .row .p{font:700 13px Cinzel,serif;color:var(--gold);white-space:nowrap}
#shop button{font:700 12px Cinzel,serif;letter-spacing:.12em;padding:5px 12px;color:var(--cream);background:linear-gradient(rgba(90,50,140,.55),rgba(40,20,70,.75));border:1px solid var(--gold);cursor:pointer}#shop button:disabled{opacity:.35;cursor:not-allowed}
#shop .ft{margin-top:6px;text-align:center;font:11px Cinzel,serif;letter-spacing:.15em;opacity:.55}`;
  document.head.appendChild(st); const b=document.createElement('div'); b.id='shop'; b.className='panel'; document.body.appendChild(b); }
const now_s=()=>performance.now()/1000;
const matName=k=>(FABRICS[k]&&FABRICS[k].n)||k;
function haveAll(m){ return Object.entries(m||{}).every(([k,n])=>(S.mat[k]||0)>=n); }
function needTxt(m){ return Object.entries(m||{}).map(([k,n])=>`${n} ${matName(k)} (${S.mat[k]||0})`).join(', '); }
function pay(n){ if((S.money||0)<n){ SFX.blip(); msg('Not enough money.',1.5); return false; } S.money-=n; renderMoney(); return true; }
function wStats(w){ return `Attack ${w.attack} · ${w.attack_speed}/s · ${(WPN.families[w.family]||{}).name||w.family}${w.special?' · '+w.special.text:''}`; }
// the tabs of each shop : [name, rows()]. A row = {name, sub, price, btn, ok, act}
function shopTabs(who){ const D=SHOPS[who];
  if(who==='dagny') return [
    ['Buy',()=>D.sells_weapons.map(id=>{ const w=weaponDef(id), own=S.weapons.find(o=>o.id===id), pr=Math.round(w.buy_price*D.price_coef);
      return {name:w.name,r:w.rarity,sub:wStats(w),price:own?'':pr+' $',btn:own?(S.weapon===id?'Held':'Hold'):'Buy',ok:own?S.weapon!==id:true,act:()=>{ if(own){ holdWeapon(id); return; } if(!pay(pr)) return; giveWeapon(id); holdWeapon(id); SFX.loot(); toast(w.rarity,w.name,'In your hand. '+wStats(w)); }}; })],
    ['Forge',()=>D.forges.map(id=>{ const w=weaponDef(id), own=S.weapons.find(o=>o.id===id), fee=WPN.forge.fee_by_rarity[w.rarity], h=WPN.forge.game_hours_by_rarity[w.rarity], base=w.upgrade_from, hasBase=!base||S.weapons.find(o=>o.id===base);
      const ord=S.forge.find(o=>o.id===id);
      return {name:w.name,r:w.rarity,sub:wStats(w)+'<br>'+(base?'Raise your '+weaponDef(base).name+' + ':'')+needTxt(w.materials)+(h?` · ready in ${h} h (${h*WPN.forge.game_hour_real_s} s)`:''),price:fee+' $',
        btn:ord?(ord.ready<=now_s()?'Take':Math.ceil(ord.ready-now_s())+' s'):own?'Owned':base?'Raise':'Forge',ok:ord?ord.ready<=now_s():!own&&hasBase&&haveAll(w.materials),
        act:()=>{ if(ord){ collectForge(); return; } if(!pay(fee)) return; for(const [k,n] of Object.entries(w.materials)) S.mat[k]-=n; if(base){ S.weapons=S.weapons.filter(o=>o.id!==base); if(S.weapon===base) holdWeapon('bare_fists'); }
          SFX.forge?SFX.forge():SFX.sew(); renderInv(); if(h) { S.forge.push({id,ready:now_s()+h*WPN.forge.game_hour_real_s}); msg(`Dagny : "Come back in ${h*WPN.forge.game_hour_real_s} seconds."`,2.2); } else { giveWeapon(id); holdWeapon(id); toast(w.rarity,w.name,'Forged. In your hand.'); } }}; })],
    ['Supplies',()=>Object.entries(D.supplies).map(([k,pr])=>({name:matName(k),r:0,sub:'You have '+(S.mat[k]||0)+((FABRICS[k]&&FABRICS[k].say)?' · '+FABRICS[k].say:''),price:pr+' $',btn:'Buy 1',ok:true,act:()=>{ if(!pay(pr)) return; S.mat[k]=(S.mat[k]||0)+1; SFX.loot(); renderInv(); }}))],
    ['Tools',()=>D.tools.map(t=>({name:t.name,r:0,sub:'Not yet. Dagny is still working on it.',price:'',btn:'Later',ok:false,act:()=>{}}))]];
  return [   // Gideon : the machines and the shears (11.3). Level and price gate them
    ['Machines',()=>Object.entries(MACHINES).map(([k,M])=>{ const cur=S.sew.machine||'treadle', has=cur===k, lvl=S.level>=M.level, better=M.max_quality>MACHINES[cur].max_quality;
      return {name:M.name,r:M.max_rarity,sub:`Up to ${RARITY[M.max_rarity].n} fabric · quality up to ${Math.round(M.max_quality*100)} %`+(lvl?'':` · Level ${M.level}`),price:has?'':M.price+' $',btn:has?'Yours':'Buy',ok:!has&&lvl&&better,
        act:()=>{ if(!pay(M.price)) return; S.sew.machine=k; SFX.loot(); toast(M.max_rarity,M.name,'Gideon brings it to your cave.'); }}; })],
    ['Shears',()=>Object.entries(SHEARS).filter(([k,M])=>!M.sold_by).map(([k,M])=>{ const has=(S.sew.shears||'rusty')===k, lvl=S.level>=M.level;
      return {name:M.name,r:0,sub:`Cut line ${M.tolerance_px} px wide${M.cut_bonus?' · +'+Math.round(M.cut_bonus*100)+' % cut':''}`+(lvl?'':` · Level ${M.level}`),price:has?'':M.price+' $',btn:has?'Yours':'Buy',ok:!has&&lvl&&M.tolerance_px>SHEARS[S.sew.shears||'rusty'].tolerance_px,
        act:()=>{ if(!pay(M.price)) return; S.sew.shears=k; SFX.loot(); toast(0,M.name,'Wider cut line in the mini-game.'); }}; })]]; }
function collectForge(){ const t=now_s(), done=S.forge.filter(o=>o.ready<=t); S.forge=S.forge.filter(o=>o.ready>t);
  for(const o of done){ const w=weaponDef(o.id); giveWeapon(o.id); holdWeapon(o.id); SFX.loot(); toast(w.rarity,w.name,'Forged by Dagny. In your hand.'); } if(SHOPUI.open) renderShop(); }
function renderShop(){ const e=$('shop'); if(!e||!SHOPUI.open) return; const who=SHOPUI.who, D=SHOPS[who]||{name:'Gideon Thrupp, Machine Stall'}, T=shopTabs(who); SHOPUI.tab=clamp(SHOPUI.tab,0,T.length-1);
  e.innerHTML=`<div class="hd"><h2>${(D.name||'').toUpperCase()}</h2><small>${S.money??0} $</small></div><div class="ln">${SHOPUI.line}</div>
    <div class="tabs">${T.map((t,i)=>`<span class="${i===SHOPUI.tab?'on':''}" data-i="${i}">${i+1} ${t[0].toUpperCase()}</span>`).join('')}</div><div class="rows"></div><div class="ft">ESC OR E TO LEAVE · 1-${T.length} TABS</div>`;
  e.querySelectorAll('.tabs span').forEach(s=>s.onclick=()=>{ SHOPUI.tab=+s.dataset.i; SFX.blip(); renderShop(); });
  const R=e.querySelector('.rows'); T[SHOPUI.tab][1]().forEach(r=>{ const d=document.createElement('div'); d.className='row';
    d.innerHTML=`<div class="t"><b style="color:${RARITY[Math.max(0,r.r||0)].c}">${r.name}</b><i>${r.sub}</i></div><span class="p">${r.price}</span><button ${r.ok?'':'disabled'}>${r.btn}</button>`;
    d.querySelector('button').onclick=()=>{ r.act(); renderShop(); renderStats(); }; R.appendChild(d); }); }
function openShop(who,line){ if(UI.dlg||UI.sewOpen) return; SHOPUI.open=true; SHOPUI.who=who; SHOPUI.tab=0; SHOPUI.line=line||''; UI.sewOpen=true; $('shop').classList.add('on'); if(who==='dagny') collectForge(); renderShop(); SFX.blip(); }
function closeShop(){ SHOPUI.open=false; UI.sewOpen=false; $('shop').classList.remove('on'); }
{ const _ok=onKey; onKey=function(code,e){ if(SHOPUI.open){ if(code==='Escape'||code==='KeyE'||code==='Tab') closeShop(); else if(/^Digit[1-9]$/.test(code)){ SHOPUI.tab=+code.slice(5)-1; renderShop(); } return; } return _ok(code,e); }; }
// Dagny : her first line once, then the shop. Gideon : the step 4 sale of the Treadle Machine first, then his stall
{ const n=DUNMERE.npcs.dagny; if(n){ const D=SHOPS.dagny; n.talk.label=()=>'Trade with Dagny';
    n.talk.act=()=>{ if(!S.st.metDagny){ S.st.metDagny=true; say('Dagny',D.first_line,()=>openShop('dagny',pickS(D.lines))); } else openShop('dagny','"'+pickS(D.lines)+'"'); }; }
  const g=DUNMERE.npcs.gideon; if(g){ const _act=g.talk.act, _lb=g.talk.label;
    g.talk.label=()=>S.st.machine==='none'?_lb():'Gideon\'s Machine Stall'; g.talk.act=()=>{ if(S.st.machine==='none') return _act(); openShop('gideon','"Machines, shears. All of it older than you. All of it works."'); }; } }
sdfHook(T=>{ T.money=n=>{ S.money=n; renderMoney(); }; T.shop=who=>openShop(who); T.weapon=id=>{ giveWeapon(id); holdWeapon(id); return heroStats(); }; });

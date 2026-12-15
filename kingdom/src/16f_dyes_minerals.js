// ===================== 16f DYES, MINERALS, TOOLS : dyes (11.6), enchantment minerals (12.6), Dagny's sewing tools (12.1). Step 5.
// Dye a piece from the inventory (I) : its colour changes, never its stats. Minerals go in a piece's holes : you set them on
// clothes yourself (inventory), Varn sets them on weapons for a fee. Taking one out breaks it. Numbers : data/dyes_minerals.json.
const DM=await loadData('dyes_minerals'), MINS=DM.minerals, DYES=DM.dyes;
for(const [k,[n,c,src]] of Object.entries(DM.dye_materials)) if(!FABRICS[k]) FABRICS[k]={n,c:parseInt(c.slice(1),16),r:1,material:true,say:n+'. From '+src+'.'};
for(const [id,m] of Object.entries(MINS)) m.mats.forEach((k,q)=>{ if(!FABRICS[k]) FABRICS[k]={n:(q?DM.qualities[q]+' ':'')+m.name,c:parseInt(m.color.slice(1),16),r:Math.min(5,1+q*2),mineral:true,material:true,say:DM.qualities[q]+' '+m.name+'.'}; });
const holesOf=r=>(r||0)>=3?2:1;
// ---- what the minerals add : clothes by stat (with the mineral's cap), the held weapon's own stones
function stoneTotals(){ const by={}; for(const p of Object.values(S.worn)) for(const s of p.stones||[]){ const M=MINS[s.m]; if(M.cloth.later) continue; by[s.m]=Math.min(M.cloth.cap,(by[s.m]||0)+M.cloth.v[s.q]); } return by; }
function heldStones(){ const o=S.weapons.find(x=>x.id===S.weapon); return (o&&o.stones)||[]; }
{ const _hs=heroStats; heroStats=function(){ const s=_hs(), C=BAL.caps;
  for(const [m,v] of Object.entries(stoneTotals())){ const st=MINS[m].cloth.stat;
    if(st==='all_pct'){ s.health=Math.round(s.health*(1+v/100)); s.defense=Math.round(s.defense*(1+v/100)); s.attack=Math.round(s.attack*(1+v/100)); }
    else if(st==='speed_pct') s.speed_pct=clamp(s.speed_pct+v,C.speed_min_pct,C.speed_max_pct);
    else if(st==='poison_res'||st==='cold_res') s[st]=Math.min(C.res_max,s[st]+v); else s[st]=(s[st]||0)+v; }
  for(const t of heldStones()){ const W=MINS[t.m].weapon;
    if(W.kind==='attack_pct') s.attack=Math.round(s.attack*(1+W.v[t.q]/100)); if(W.kind==='attack_speed_pct') s.attack_speed*=1+W.v[t.q]/100;
    if(W.kind==='lifesteal') s.lifesteal=Math.min(C.lifesteal_max,s.lifesteal+W.pct[t.q]); }
  return s; }; }
{ const _oh=onHitFx; onHitFx=function(c){ _oh(c); if(c.dead||c.hp<=0) return; const F=fxOf(c), nx=c.pos.x-player.pos.x, nz=c.pos.z-player.pos.z, l=Math.hypot(nx,nz)||1;
  for(const t of heldStones()){ const W=MINS[t.m].weapon;
    if(W.kind==='burn') F.burn={n:1,acc:0,t:W.s,dps:W.dps[t.q]};
    if(W.kind==='slow'&&!(F.slow&&F.slow.pct>W.pct[t.q])) F.slow={pct:W.pct[t.q],t:W.s};
    if(W.kind==='stun'&&Math.random()<W.chance[t.q]) stunC(c,W.s,'Stunned');
    if(W.kind==='knockback'&&canHurt(c)&&c.vel&&!isBigC(c)){ c.vel.set(nx/l*W.m[t.q]*3.9,0,nz/l*W.m[t.q]*3.9); if(c.state!=='strike'){ c.state='hurt'; c.t=Math.max(c.t||0,.3); } } } }; }
// ---- the inventory : dye and stone buttons under the piece you point at
function ownedMinerals(){ const L=[]; for(const [id,m] of Object.entries(MINS)) m.mats.forEach((k,q)=>{ if((S.mat[k]||0)>0) L.push({id,q,k,n:S.mat[k]}); }); return L; }
{ const _pt=pieceTip; pieceTip=function(p){ let h=_pt(p); if(!p||isGift(p)) return h; p.stones=p.stones||[];
  const dyes=Object.entries(DYES).filter(([k,d])=>(S.mat[d.from]||0)>0);
  h+=`<div style="margin-top:6px;font-size:12px">Dye : ${dyes.length?dyes.map(([k,d])=>`<span data-act="dye:${k}" title="${d.name}" style="display:inline-block;width:14px;height:14px;background:${d.color};border:1px solid #fff;cursor:pointer;vertical-align:middle;margin-right:3px"></span>`).join(''):'<i style="opacity:.6">no dye in the bag</i>'}${p.dye?` <span data-act="undye" style="cursor:pointer;text-decoration:underline">wash</span>`:''}</div>`;
  const holes=holesOf(p.r), mins=ownedMinerals().filter(o=>!p.stones.some(s=>s.m===o.id));
  h+=`<div style="font-size:12px">Holes ${p.stones.length}/${holes} : `+p.stones.map((s,i)=>`<span style="color:${MINS[s.m].color}">◆ ${DM.qualities[s.q]} ${MINS[s.m].name}</span> <span data-act="rm:${i}" style="cursor:pointer;opacity:.7">(take out : it breaks)</span>`).join(' ');
  if(p.stones.length<holes) h+=mins.length?mins.map(o=>`<span data-act="set:${o.id}:${o.q}" style="cursor:pointer;color:${MINS[o.id].color};text-decoration:underline;margin-right:4px">set ${DM.qualities[o.q]} ${MINS[o.id].name}</span>`).join(''):'<i style="opacity:.6">no mineral in the bag</i>';
  return h+'</div>'; }; }
$('invs').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); const p=INVUI.hover; if(!b||!p) return; const [a,x,y]=b.dataset.act.split(':');
  if(a==='dye'){ const d=DYES[x]; S.mat[d.from]--; p.dye=d.color; SFX.sew(); }
  else if(a==='undye'){ p.dye=null; SFX.blip(); }
  else if(a==='rm'){ p.stones.splice(+x,1); SFX.blip(); msg('The mineral breaks.',1.4); }
  else if(a==='set'){ const M=MINS[x], k=M.mats[+y]; if((S.mat[k]||0)<1) return; S.mat[k]--; p.stones.push({m:x,q:+y}); SFX.good(); msg(`${DM.qualities[+y]} ${M.name} set.`,1.4); }
  afterWear(); renderInv(); renderStats(); });
// ---- Dagny's tools (12.1 : the names are DÉCIDÉ, the effects and prices PROPOSÉ). Needles change the stitch, the Tailor's Shears the cut
S.sew.tools=S.sew.tools||{};
{ const _sm=startMini, _em=endMini; let keep=null;
  startMini=function(plan){ keep={g:MINI.green_width,c:MINI.corner_window_s}; for(const t of SHOPS.dagny.tools) if(S.sew.tools[t.id]&&t.effect){ if(t.effect.green_width_mult) MINI.green_width*=t.effect.green_width_mult; if(t.effect.corner_window_add_s) MINI.corner_window_s+=t.effect.corner_window_add_s; } return _sm(plan); };
  endMini=function(){ if(keep){ MINI.green_width=keep.g; MINI.corner_window_s=keep.c; keep=null; } return _em(); }; }
{ const _tabs=shopTabs; shopTabs=function(who){ const T=_tabs(who);
  if(who==='dagny'){ const i=T.findIndex(t=>t[0]==='Tools'); if(i>=0) T[i]=['Tools',()=>SHOPS.dagny.tools.map(t=>{ const has=t.shears?S.sew.shears==='tailor'||SHEARS[S.sew.shears||'rusty'].tolerance_px>=SHEARS.tailor.tolerance_px:!!S.sew.tools[t.id];
      return {name:t.name,r:0,sub:t.text,price:has?'':t.price+' $',btn:has?'Yours':'Buy',ok:!has,act:()=>{ if(!pay(t.price)) return; if(t.shears) S.sew.shears='tailor'; else S.sew.tools[t.id]=true; SFX.loot(); toast(0,t.name,t.text); }}; })]; }
  if(who==='varn') T.push(['Set stones',()=>{ const o=S.weapons.find(x=>x.id===S.weapon), w=weaponDef(S.weapon); if(!o||S.weapon==='bare_fists') return [{name:'Hold a weapon first',r:0,sub:'Varn sets stones in the weapon in your hand.',price:'',btn:'—',ok:false,act:()=>{}}];
    o.stones=o.stones||[]; const holes=holesOf(w.rarity), rows=o.stones.map((s,i)=>({name:DM.qualities[s.q]+' '+MINS[s.m].name,r:s.q*2,sub:'In your '+w.name+' · '+MINS[s.m].weapon.text,price:'',btn:'Take out',ok:true,act:()=>{ o.stones.splice(i,1); msg('The mineral breaks.',1.4); holdWeapon(S.weapon); }}));
    if(o.stones.length<holes) for(const m of ownedMinerals().filter(m=>!o.stones.some(s=>s.m===m.id))){ const fee=DM.socket_fee_weapon[m.q];
      rows.push({name:DM.qualities[m.q]+' '+MINS[m.id].name+' ('+m.n+')',r:m.q*2,sub:'Set it in your '+w.name+' · '+MINS[m.id].weapon.text+(MINS[m.id].weapon.later?' (later)':''),price:fee+' $',btn:'Set',ok:true,
        act:()=>{ if(!pay(fee)) return; S.mat[m.k]--; o.stones.push({m:m.id,q:m.q}); SFX.forge?SFX.forge():SFX.good(); holdWeapon(S.weapon); renderInv(); }}); }
    if(!rows.length) rows.push({name:`${w.name} : ${o.stones.length}/${holes} holes`,r:0,sub:'Bring minerals : Ember Crystals from your cave, the rest from the Underground.',price:'',btn:'—',ok:false,act:()=>{}});
    return rows; }]);
  return T; }; }

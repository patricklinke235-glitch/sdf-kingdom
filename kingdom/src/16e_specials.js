// ===================== 16e SPECIALS : what the weapons, the pieces and the sets do beyond their stats (12.3, 13, 14.1). Step 5.
// Weapon specials on each hit (knockback, stun, poison, bleed, slow, freeze, acid, ignore Defense, shadow, lifesteal),
// the Gloomhounds that ignore you (Gloomfur Set by day, Pack Mother Cloak always), Moss Mantle regen, immunities,
// Old Moss's Moss Mantle when he joins (13.9), and Varn's anvil at Ironroot for weapons 8 to 29 (after Thane Gorrim joins).
// Specials marked later : true in the data (right-click throws, projectiles, islands, bag size, double jump…) wait for their systems.
let SPC={}, SPC_T=0, CURSW=null; const HITQ=[];
function refreshSpecials(){ SPC=heroStats().specials||{}; }
const wSpecial=()=>{ const w=weaponDef(S.weapon); return w&&w.special||{}; };
const isBigC=c=>!!(c.mother||c.gk==='boss'||c.kind==='rider'||c.bk==='brute');
const canHurt=c=>c.kind==='hound'||c.kind==='goblin'||c.kind==='beast';
// ---- lifesteal from the weapon adds to the clothes' (30 % cap, 12.3) ; cold immunity fills the cold resistance
{ const _hs=heroStats; heroStats=function(){ const s=_hs(), w=typeof weaponDef==='function'&&weaponDef(S.weapon), C=BAL.caps;
  if(w&&w.special&&w.special.kind==='lifesteal') s.lifesteal=Math.min(C.lifesteal_max,s.lifesteal+w.special.pct);
  if(s.specials.cold_immune) s.cold_res=C.res_max; if(s.specials.poison_immune) s.poison_res=C.res_max; return s; }; }
// ---- the damage of one hit : Defense ignored or lowered, shadow damage, the roll hit ; then the effects, once the swing is done
{ const _hd=heroHitDamage; heroHitDamage=function(c,crit,mult=1){ const sp=wSpecial(), F=c.wfx||{}; let f=1;
  if(sp.kind==='ignore_def') f*=1-sp.pct; if(F.defdown) f*=1-F.defdown.pct*F.defdown.n/100;
  if(CURSW&&CURSW.roll&&SPC.roll_first_hit) mult*=1+SPC.roll_first_hit.pct/100;
  if(sp.kind==='snow_bonus'&&c.snow) mult*=1+sp.pct; if(sp.kind==='golem_bonus'&&c.golem) mult*=sp.mult;
  const d0=c.def; if(d0) c.def=d0*f; let n=_hd(c,crit,mult); c.def=d0;
  if(sp.kind==='shadow'){ n+=Math.round(heroStats().attack*sp.pct); if(S.nightK>.5) n=Math.round(n*(1+sp.night_pct)); }
  if(CURSW&&c.kind!=='dummy') HITQ.push(c); return n; }; }
{ const _st=strike; strike=function(sw){ CURSW=sw; HITQ.length=0; const r=_st(sw); const L=[...HITQ]; HITQ.length=0; CURSW=null; for(const c of L) onHitFx(c); return r; }; }
function fxOf(c){ return c.wfx||(c.wfx={}); }
function stunC(c,s,label){ if(!canHurt(c)) return; if(isBigC(c)){ if((c.stunCd||0)>GAME.t) return; c.stunCd=GAME.t+15; }   // bosses : once every 15 s (10.5)
  c.state='hurt'; c.t=Math.max(c.t||0,s); if(c.vel) c.vel.set(0,0,0); dmgNum(lockPoint(c,V3()),label,'crit'); }
function onHitFx(c){ c.provokedT=GAME.t; if(c.dead||c.hp<=0) return; const sp=wSpecial(), F=fxOf(c), nx=c.pos.x-player.pos.x, nz=c.pos.z-player.pos.z, l=Math.hypot(nx,nz)||1;
  if(sp.kind==='knockback'&&canHurt(c)&&c.vel){ const m=isBigC(c)?sp.big_m:sp.m; c.vel.set(nx/l*m*3.9,0,nz/l*m*3.9); if(c.state!=='strike'){ c.state='hurt'; c.t=Math.max(c.t||0,.35); } }
  if(sp.kind==='stun'&&Math.random()<sp.chance) stunC(c,sp.s,'Stunned');
  if(sp.kind==='freeze'&&Math.random()<sp.chance){ stunC(c,sp.s,'Frozen'); }
  if(sp.kind==='poison'){ const p=F.poison||(F.poison={n:0,acc:0}); p.n=Math.min(sp.max,p.n+1); p.t=sp.s; p.dps=sp.dps; }
  if(sp.kind==='bleed_noise'){ F.bleed={n:1,acc:0,t:sp.s,dps:sp.dps}; for(const o of CREATURES) if(!o.dead&&o!==c&&o.kind==='hound'&&!o.mother&&dxz(o.pos,player.pos)<sp.noise_m){ o.provokedT=GAME.t; if(o.state==='wander'||o.state==='idle') o.state='chase'; } }
  if(sp.kind==='slow') F.slow={pct:sp.pct,t:sp.s};
  if(SPC.slow_on_hit&&!(F.slow&&F.slow.pct>SPC.slow_on_hit.pct)) F.slow={pct:SPC.slow_on_hit.pct,t:SPC.slow_on_hit.s};   // Frost Gloves
  if(sp.kind==='def_down'){ const d=F.defdown||(F.defdown={n:0,pct:sp.pct}); d.n=Math.min(sp.max,d.n+1); d.t=sp.s; } }
// ---- the effects on the creatures, every frame : damage over time, the slow (a part of each step is taken back)
function tickCreatureFx(dt){ for(const c of CREATURES){ const F=c.wfx; if(!F) continue; if(c.dead){ c.wfx=null; continue; }
  for(const k of ['poison','bleed','burn']){ const p=F[k]; if(!p) continue; p.t-=dt; p.acc+=p.dps*p.n*dt; if(p.acc>=1){ const d=Math.floor(p.acc); p.acc-=d; c.hp-=d; p.show=(p.show||0)+d; }
    if((p.tick=(p.tick||0)+dt)>=1&&p.show){ p.tick=0; dmgNum(lockPoint(c,V3()),p.show,''); p.show=0; } if(c.hp<=0&&!c.dead){ killCreature(c); break; } if(p.t<=0) F[k]=null; }
  if(F.slow){ F.slow.t-=dt; if(c._lp){ const k=F.slow.pct/100; c.pos.x-=(c.pos.x-c._lp.x)*k; c.pos.z-=(c.pos.z-c._lp.z)*k; } if(F.slow.t<=0) F.slow=null; }
  if(F.defdown){ F.defdown.t-=dt; if(F.defdown.t<=0) F.defdown=null; }
  (c._lp||(c._lp=V3())).copy(c.pos); } }
// ---- the Gloomhounds ignore you : Gloomfur Set by day, Pack Mother Cloak always. Never the Pack Mother. Hit one and it fights back (10 s)
{ const _uh=updateHound; updateHound=function(c,dt,t){ const ign=!c.mother&&!c.dead&&(SPC.hounds_ignore||(SPC.hounds_ignore_day&&S.nightK<.5))&&!(c.provokedT&&GAME.t-c.provokedT<10);
  if(!ign) return _uh(c,dt,t); if(c.state==='chase'||c.state==='wind'||c.state==='lunge') c.state='wander';
  const gs=GAME.state; GAME.state='ignored'; try{ return _uh(c,dt,t); } finally{ GAME.state=gs; } }; }
// ---- immunities (poison, cold) : the effect never lands
{ const _ae=addEffect; addEffect=function(kind,o){ if(kind==='poison'&&SPC.poison_immune) return; if(kind==='freeze'&&SPC.cold_immune) return; return _ae(kind,o); }; }
// ---- every frame : the cache of specials, the creatures' effects, the Moss Mantle's regen, Old Moss's gift
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); if(GAME.state!=='play') return;
  if((SPC_T-=dt)<=0){ SPC_T=.25; refreshSpecials();
    if(S.mossJoined&&!S.pieces.some(p=>p.id==='moss_mantle')){ const p=makePiece('moss_mantle',{q:1}); S.pieces.push(p); SFX.mythic(); toast(p.r,'Moss Mantle','Old Moss wraps you in his moss. +3 Life a second while you fight. Wear it : I.'); renderInv(); } }
  tickCreatureFx(dt);
  if(SPC.regen_in_combat&&player.fightT>0&&!player.dead){ const m=heroMaxHp(); if(S.hp<m){ S.hp=Math.min(m,S.hp+SPC.regen_in_combat.per_s*dt); renderLife(); } } }; }
// ======================================================================= Varn's anvil (12.1) : Rare and better, after Thane Gorrim joins
function forgeRow(id){ const w=weaponDef(id), own=S.weapons.find(o=>o.id===id), fee=WPN.forge.fee_by_rarity[w.rarity], h=WPN.forge.game_hours_by_rarity[w.rarity], ord=S.forge.find(o=>o.id===id), sec=h*WPN.forge.game_hour_real_s;
  return {name:w.name,r:w.rarity,sub:wStats(w)+'<br>'+needTxt(w.materials)+(h?` · ready in ${h} h (${sec} s)`:''),price:fee+' $',
    btn:ord?(ord.ready<=now_s()?'Take':Math.ceil(ord.ready-now_s())+' s'):own?'Owned':'Forge',ok:ord?ord.ready<=now_s():!own&&haveAll(w.materials),
    act:()=>{ if(ord){ collectForge(); return; } if(!pay(fee)) return; for(const [k,n] of Object.entries(w.materials)) S.mat[k]-=n; SFX.forge?SFX.forge():SFX.sew(); renderInv();
      if(h){ S.forge.push({id,ready:now_s()+sec}); msg(`Varn : "Come back in ${sec} seconds."`,2.2); } else { giveWeapon(id); holdWeapon(id); toast(w.rarity,w.name,'Forged. In your hand.'); } }}; }
{ const _tabs=shopTabs; shopTabs=function(who){ if(who!=='varn') return _tabs(who); const D=SHOPS.varn;
  return [['Forge',()=>D.forges.map(forgeRow)],['Your weapons',()=>ownedWeapons().map(o=>{ const w=weaponDef(o.id); return {name:w.name,r:Math.max(0,w.rarity),sub:wStats(w),price:'',btn:S.weapon===o.id?'Held':'Hold',ok:S.weapon!==o.id,act:()=>holdWeapon(o.id)}; })]]; }; }
{ const it=INTERACT.find(o=>o.pos===SMITH.pos); if(it){ const _lb=it.label, _act=it.act;
    it.label=()=>S.dw>=2?'Forge with Varn the smith':(typeof _lb==='function'?_lb():_lb);
    it.act=()=>{ if(S.dw<2) return _act(); collectForge(); openShop('varn','"'+pickS(SHOPS.varn.lines)+'"'); }; } }

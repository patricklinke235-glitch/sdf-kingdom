// ===================== 13b BLACKWOOD : step 3 of the design document, the creatures of Blackwood (section 7.1) the demo was missing.
// The Pack Mother and her pack (some nights only), the 4 Pocket Guards of the goblin camp, the shaman's heal, the Pocket King's thrown junk and his reinforcements,
// and the money the goblins carry. The numbers are in data/balance.json
function setCreatureStats(c){ const k=creatureKey(c), st=k&&creatureStats(k); if(!st) return c; c.hp=c.max=st.health; c.def=st.defense; c.rank=st.rank; c.boss=BOSS_RANKS.includes(st.rank); c.bname=BAL.creatures[k].name; return c; }
function wrapCreature(c){ const w=new THREE.Group(); scene.add(w); w.add(c.g); c.wrap=w; return c; }
// ---------- The Pack Mother : a giant Gloomhound, 2.4 m at the shoulder, almost black with grey streaks. 1 night in 6, with 4 Gloomhounds (7.1)
const PACK={out:false,wasNight:false,mother:null,escorts:[],force:new URLSearchParams(location.search).has('packmother')};
const PACK_DEN=(()=>{ let b=HOUND_HOMES[0], bd=1e9; for(const h of HOUND_HOMES){ const d=Math.hypot(h[0]-GCAMP.x,h[1]-GCAMP.z); if(d<bd){ bd=d; b=h; } } return [b[0],b[1]]; })();   // the den closest to the goblin camp : the back of Blackwood
function hidePack(c){ c.dead=true; c.state='dead'; c.g.visible=false; c.respawn=1e9; }
{ const m=wrapCreature(spawnHound(PACK_DEN)); m.mother=true; m.g.scale.setScalar(1.1*2.4/1.12); setCreatureStats(m);
  m.g.traverse(o=>{ if(o.isMesh&&o.material&&o.material.color&&!o.material.emissive?.getHex?.()){ o.material=o.material.clone(); o.material.color.multiplyScalar(.55); } });   // darker fur
  PACK.mother=m; hidePack(m);
  for(let i=0;i<BAL.creatures.packmother.moves.escort;i++){ const e=wrapCreature(spawnHound([PACK_DEN[0]+RS(-5,5),PACK_DEN[1]+RS(-5,5)])); e.escort=true; setCreatureStats(e); hidePack(e); PACK.escorts.push(e); } }
function bringOut(c,x,z){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false,howled:false,poise:0,t:0,cd:1,tgt:null}); c.pos.set(x,0,z); c.pos.y=hAt(x,z); c.g.rotation.z=0; c.g.position.copy(c.pos); c.g.visible=true; }
function packOut(){ PACK.out=true; bringOut(PACK.mother,PACK_DEN[0],PACK_DEN[1]); for(const e of PACK.escorts) bringOut(e,PACK_DEN[0]+RS(-6,6),PACK_DEN[1]+RS(-6,6));
  SFX.howl(); setTimeout(()=>SFX.howl(),900); msg('A long howl rolls over the whole island. The Pack Mother is out tonight.',4); }
function packIn(){ PACK.out=false; hidePack(PACK.mother); for(const e of PACK.escorts) hidePack(e); }
function killMother(c){ c.g.userData.bite=false; c.respawn=1e9; const n=BAL.creatures.packmother.loot.pelt;
  for(let i=0;i<n;i++) dropLoot(c.pos.clone().add(V3(i?RS(-2,2):0,0,i?RS(-2,2):0)),'pelt');
  burst(c.pos.clone().add(V3(0,1.6,0)),0x4af0ff,160,9,1.6); msg('The Pack Mother goes down. Her pelt is almost black.',3.5); }
// the howl : once, under half her Life, 2 more Gloomhounds come
function motherHowl(m){ m.howled=true; const M=BAL.creatures.packmother.moves; let n=0;
  for(const e of PACK.escorts) if(e.dead&&n<M.howl_calls){ bringOut(e,m.pos.x+RS(-8,8),m.pos.z+RS(-8,8)); e.state='chase'; n++; }
  while(n<M.howl_calls){ const e=wrapCreature(spawnHound([m.pos.x+RS(-8,8),m.pos.z+RS(-8,8)])); e.escort=true; setCreatureStats(e); e.state='chase'; PACK.escorts.push(e); n++; }
  SFX.howl(); msg('The Pack Mother howls. Two more hounds answer.',2.5); }
// ---------- the 4 Pocket Guards of the camp (7.1)
if(HUM_OK) for(let i=0;i<4;i++){ const a=i/4*6.28+.4; setCreatureStats(spawnGoblin('guard',GCAMP.x+3+Math.sin(a)*5,GCAMP.z+3+Math.cos(a)*5)); }
// ---------- the Pocket King : junk thrown 3 in a row, and 2 goblin thieves every 20 s (10.11)
const JUNK=[0x8a7a5a,0x5a6a7a,0x7a3a2a,0xa8a090,0x3a5a3a];
function junkThrow(c){ const p=new THREE.Vector3(); c.g.userData.hands[1].getWorldPosition(p); const B=BAL.creatures.boss;
  throwShot(p,{speed:14,dmg:B.attacks.throw,min:B.minimum.throw,color:JUNK[Math.floor(Math.random()*JUNK.length)],size:.2}); }
function kingMoves(c,dt){ const M=MOVE('boss'), d=dxz(c.pos,player.pos);
  if(c.kq&&c.kq.length){ c.kt+=dt; while(c.kq.length&&c.kt>=c.kq[0]){ c.kq.shift(); junkThrow(c); } }
  c.tcd=(c.tcd??3)-dt;
  if(c.state==='chase'&&c.tcd<=0&&c.cd<=0&&d>M.throw.range_m[0]&&d<M.throw.range_m[1]){ const T=M.throw; c.tcd=T.cooldown_s; c.state='recover'; c.t=T.wind_s+T.gap_s*T.count+.4; c.kt=0;
    c.kq=Array.from({length:T.count},(_,i)=>T.wind_s+i*T.gap_s); c.g.userData.swingT=c.g.userData.swingD=c.t; gobYell(c); }   // he digs in his pockets (the wind-up), then throws
  if(c.seen&&c.state!=='wander'&&d<30){ c.callT=(c.callT??M.call.every_s)-dt;
    if(c.callT<=0){ c.callT=M.call.every_s; const mine=CREATURES.filter(g=>g.called&&!g.dead).length; let n=Math.min(M.call.count,M.call.max_alive-mine);
      for(const g of CREATURES) if(n>0&&g.called&&g.dead&&g.respawn>0){ Object.assign(g,{dead:false,hp:g.max,state:'chase',seen:true,staggerAcc:0,stolen:null}); g.pos.set(c.pos.x+RS(-4,4),0,c.pos.z+RS(-4,4)); g.pos.y=hAt(g.pos.x,g.pos.z); humRevive(g.g); g.g.visible=true; n--; }
      while(n-->0){ const g=setCreatureStats(spawnGoblin('grunt',c.pos.x+RS(-4,4),c.pos.z+RS(-4,4))); g.called=true; g.state='chase'; g.seen=true; g.home=GCAMP; }
      beep(1700,.1,'square',.03); beep(2100,.14,'square',.03,.12); msg('The Pocket King whistles. Two thieves come running.',2.2); } } }
// ---------- the shaman heals the goblins around him : 15 Life every 8 s (7.1)
function shamanHeal(c,dt){ if(!c.seen||c.state==='wander') return; const M=MOVE('shaman'); c.healT=(c.healT??M.heal_every_s)-dt; if(c.healT>0) return; c.healT=M.heal_every_s;
  for(const g of CREATURES){ if(g.kind!=='goblin'||g.dead||g.hp>=g.max||dxz(g.pos,c.pos)>M.heal_radius_m) continue; g.hp=Math.min(g.max,g.hp+M.heal);
    dmgNum(g.pos.clone().add(V3(0,1.5,0)),'+'+M.heal,'poison'); for(let i=0;i<10;i++) GLOWP.spawn(g.pos.x+RS(-.4,.4),g.pos.y+RS(.3,1.4),g.pos.z+RS(-.4,.4),0,RS(.6,1.4),0,.5,.12,COL(0x6aff5a).multiplyScalar(2),1,0,0,.95); } }
{ const _ug=updateGoblin; updateGoblin=function(c,dt,t){ if(!c.dead&&GAME.state==='play'){ if(c.gk==='boss') kingMoves(c,dt); else if(c.gk==='shaman') shamanHeal(c,dt); } _ug(c,dt,t); }; }
// ---------- what the goblins carry : money (and the guards' Imp hide)
{ const _kg=killGoblin; killGoblin=function(c){ _kg(c); const L=BAL.creatures[c.gk]?.loot; if(!L) return;
  if(L.money){ const n=L.money[0]+Math.floor(Math.random()*(L.money[1]-L.money[0]+1)); S.money+=n; renderMoney(); dmgNum(c.pos.clone().add(V3(0,1.7,0)),'+'+n+' $',''); }
  if(L.hide) for(let i=0;i<L.hide;i++) dropLoot(c.pos.clone().add(V3(RS(-1.2,1.2),0,RS(-1.2,1.2))),'hide'); }; }
// ---------- each frame
function tickBlackwood(dt){ const night=S.nightK>.55;
  if(night&&!PACK.wasNight&&(PACK.force||Math.random()<BAL.creatures.packmother.moves.night_chance)) packOut();
  if(!night&&PACK.wasNight&&PACK.out) packIn(); PACK.wasNight=night;
  const m=PACK.mother; if(PACK.out&&!m.dead&&!m.howled&&m.hp<m.max*BAL.creatures.packmother.moves.howl_below) motherHowl(m); }

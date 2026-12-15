// ===================== 17b GUARD (build step 6) : heat stars, the King's Guard on patrol, who sees what, the chase, the arrest.
// Design document 3.5, 3.6 [DÉCIDÉ : 0 to 5 stars, killing a civilian = the maximum], 3.7, 5.3, 7.4. Numbers : data/guard.json.
// The chase steers around solids by itself : no pathfinding library (Recast needs Patrick's OK, E6-14).
const GUARD=await loadData('guard'); const GH=GUARD.heat, GSI=GUARD.sight, GG=GUARD.guard;
S.heat={stars:0,unseenT:0,lastPos:null,zone:'',closedDone:false,edictDone:false,seen:false};
const G6R=a=>a[Math.floor(Math.random()*a.length)];
const g6Night=()=>S.nightK>.55;   // the sky's night (E6-3) : the same edge the Blackwood uses

// ---------- the guards : grey plate, closed helm, a shock lance (7.4). Patrollers + a pool the dispatch sends in
const ROYALS=[];
function g6Make(kind){ const cap=kind==='captain', kn=kind==='knight';
  const g=makeFolk({skin:pickS(SKINS),hair:cap?0x9a968e:0x2a1d14,female:cap,hairStyle:cap?'short':'short',top:'armor',topC:cap?0x8a8478:0x6e6e72,tabard:cap?0x2e2e36:0x5e5e64,bottom:'armor',feet:'armor',hat:cap?null:'helm',hatC:0x6e6e72,build:'big',hgt:kn?1.14:1});
  compactRig(g); scene.add(g); g.visible=false; g.traverse(m=>{ if(m.isMesh) m.castShadow=true; });
  const lance=new THREE.Group(), shaft=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,2.5,6),new THREE.MeshLambertMaterial({color:0x3a3a40}));
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.06,.32,6),new THREE.MeshLambertMaterial({color:0x9ad8ff,emissive:0x5ab8ff,emissiveIntensity:1.4})); tip.position.y=1.4; lance.add(shaft,tip);
  if(kn){ shaft.scale.set(1.6,.6,1.6); tip.scale.set(2.2,2.6,.5); tip.material=new THREE.MeshLambertMaterial({color:0xb8b8c0}); }   // the knight's greatsword, roughly
  try{ inHand({g},lance); }catch(e){}
  const hp=kn?GUARD.knight.hp:cap?GUARD.captain.hp:GG.hp;
  const c={g,kind,pos:V3(),h:0,speed:0,hp,max:hp,state:'off',route:null,wp:0,slot:0,t:0,active:false,chasing:false,dead:false,hitOnce:false,warned:false,stillT:0,stuck:0,side:1,cd:0,alt:0};
  ROYALS.push(c); return c; }
const G6PATROL=[], G6POOL=[];
{ const P=GUARD.patrols, need=Math.max(...[P.day,P.night].map(L=>L.reduce((a,g)=>a+g.n,0)));
  for(let i=0;i<need;i++) G6PATROL.push(g6Make('guard'));
  for(let i=0;i<P.dispatch_pool;i++) G6POOL.push(g6Make(i<2?'knight':'guard'));
  G6POOL.push(g6Make('captain')); }
{ const _la=lookActors; lookActors=function(all){ const a=_la(all); for(const c of ROYALS) a.push(c.g); return a; }; }
function g6Place(c,x,z){ c.pos.set(x,hAt(x,z),z); c.g.position.copy(c.pos); }
// day : 2 + 2 ; night : 4 on the High Street + 2 in the Low (7.4)
let G6SHIFT=null;
function g6Shift(){ const night=g6Night(); if(G6SHIFT===night) return; G6SHIFT=night; const groups=GUARD.patrols[night?'night':'day']; let k=0;
  for(const c of G6PATROL){ c.route=null; if(!c.chasing){ c.active=false; c.g.visible=false; } }
  for(const gr of groups) for(let i=0;i<gr.n;i++){ const c=G6PATROL[k++]; if(!c) break; c.route=gr.route; c.slot=i; c.wp=0; if(!c.chasing){ c.active=true; c.state='patrol'; const [x,z]=gr.route[0]; g6Place(c,x+i*1.3,z+i*.8); } } }

// ---------- who sees : a guard's cone and range (30 m by day, 15 m at night), a civilian 12 m around, both need a clear line
function g6Los(a,b){ const dx=b.x-a.x, dz=b.z-a.z, L=Math.hypot(dx,dz), n=Math.ceil(L/1.5); for(let i=1;i<n;i++){ const k=i/n; if(insideSolid(a.x+dx*k,Math.max(a.y,b.y)+1.4,a.z+dz*k)) return false; } return true; }
function g6Sees(c){ if(!c.active||c.dead||player.dead) return false; const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz);
  if(c.chasing){ if(d>GSI.chaser_m) return false; }
  else { const R=g6Night()?GSI.guard_night_m:GSI.guard_day_m; if(d>R) return false; if(d>2&&(dx*Math.sin(c.h)+dz*Math.cos(c.h))/d<Math.cos(GSI.guard_cone_deg/2*Math.PI/180)) return false; }
  return g6Los(c.pos,player.pos); }
function g6CivSees(){ for(const v of FOLK){ if(v.dead) continue; const r=typeof c6Rec==='function'?c6Rec(v):null; if(r&&r.state==='member') continue;   // members look away
  if(dxz(v.pos,player.pos)<GSI.civilian_m&&g6Los(v.pos,player.pos)) return v; } return null; }

// ---------- stars
{ const hw=$('hpbar'); if(hw){ const d=document.createElement('div'); d.id='heat'; d.innerHTML='<span>★</span><span>★</span><span>★</span><span>★</span><span>★</span><i></i>'; hw.after(d); }
  const st=document.createElement('style'); st.textContent='#heat{display:none;margin:5px 0 2px;font:700 17px Cinzel,serif;letter-spacing:4px;color:rgba(239,233,223,.18);position:relative}#heat.on{display:block}#heat span.f{color:#e8d8b0;text-shadow:0 0 6px rgba(255,220,150,.5)}'+
    '#heat.seen span.f{color:#ffcf7a;animation:g6p .5s infinite alternate}@keyframes g6p{to{color:#fff}}#heat i{position:absolute;left:0;bottom:-3px;height:2px;background:#8ab8e8;width:0}';
  document.head.appendChild(st); }
function renderHeat(){ const e=$('heat'); if(!e) return; e.classList.toggle('on',S.heat.stars>0); e.classList.toggle('seen',S.heat.seen);
  e.querySelectorAll('span').forEach((s,i)=>s.classList.toggle('f',i<S.heat.stars)); e.querySelector('i').style.width=S.heat.seen?'0':(100-S.heat.unseenT/GH.decay_unseen_s*100)+'%'; }
function g6Whistle(){ try{ beep(2300,.14,'sine',.05,0,1); beep(1900,.2,'sine',.05,.16,1); }catch(e){} }   // 17.2 : the stars sound is a whistle
function heatAdd(n,max){ const was=S.heat.stars; S.heat.stars=max?GH.max_stars:Math.min(GH.max_stars,S.heat.stars+n); S.heat.unseenT=0; S.heat.lastPos=player.pos.clone();
  if(S.heat.stars>was){ g6Whistle(); if(was===0) msg(`<b style="color:#ffcf7a">${G6R(GUARD.barks.notice)}</b>`,2.2); }
  renderHeat(); g6Dispatch(); }
function heatSet(n){ S.heat.stars=Math.max(0,Math.min(GH.max_stars,n)); S.heat.unseenT=0; if(!S.heat.stars) for(const c of ROYALS) if(c.chasing){ c.chasing=false; c.state='search'; c.t=2; } renderHeat(); }
// an illegal act : it counts only if somebody sees it (3.6), except killing a civilian [DÉCIDÉ : always the maximum]
function crime(kind){ const g=GH.gains[kind]||1, watcher=ROYALS.find(g6Sees), civ=watcher?null:g6CivSees();
  if(kind==='kill_civilian'||kind==='kill_guard'){ heatAdd(0,true); return true; }
  if(!watcher&&!civ) return false;
  if(watcher){ watcher.chasing=true; watcher.state=S.heat.stars+g>1?'chase':'warn'; }
  heatAdd(g); return true; }

// ---------- dispatch : who runs after you, by stars (3.6)
function g6Dispatch(){ const want=GH.chasers_by_stars[S.heat.stars]||0; let n=ROYALS.filter(c=>c.chasing&&!c.dead).length; if(n>=want) return;
  const free=G6PATROL.filter(c=>c.active&&!c.chasing&&!c.dead).sort((a,b)=>dxz(a.pos,player.pos)-dxz(b.pos,player.pos));
  for(const c of free){ if(n>=want) break; if(dxz(c.pos,player.pos)>90) continue; c.chasing=true; c.state=S.heat.stars>1?'chase':'warn'; n++; }
  const pool=G6POOL.filter(c=>!c.active&&!c.dead&&(c.kind==='guard'||c.kind==='knight'&&S.heat.stars>=GH.knights_from||c.kind==='captain'&&S.heat.stars>=GH.captain_at));
  pool.sort((a,b)=>(b.kind==='captain')-(a.kind==='captain')||(b.kind==='knight')-(a.kind==='knight'));
  for(const c of pool){ if(n>=want&&c.kind!=='captain') break; const a=player.h+Math.PI+RS(-1.2,1.2);   // they come from behind you, out of the camera
    for(let k=0;k<10;k++){ const r=RS(32,44), x=player.pos.x+Math.sin(a+k*.4)*r, z=player.pos.z+Math.cos(a+k*.4)*r; if(hAt(x,z)>.5&&!solidAt(x,z,.6)){ g6Place(c,x,z); c.active=true; c.g.visible=true; c.chasing=true; c.state='chase'; c.hp=c.max; n++;
      if(c.kind==='captain') msg(`<b style="color:#ffcf7a">${GUARD.captain.name}</b> is here.`,3); break; } } } }

// ---------- one guard, every frame
const G6ANG=[0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6,-2.6];
function g6Steer(c,tx,tz,sp,dt){ const dx=tx-c.pos.x, dz=tz-c.pos.z, d=Math.hypot(dx,dz); if(d<.05) return d; const base=Math.atan2(dx,dz);
  let h=base; for(const o of G6ANG){ const a=base+o*c.side, px=c.pos.x+Math.sin(a)*1.3, pz=c.pos.z+Math.cos(a)*1.3; if(!solidAt(px,pz,.45)&&hAt(px,pz)>-.2){ h=a; break; } }
  c.h+=angDiff(h,c.h)*Math.min(1,dt*8); const ox=c.pos.x, oz=c.pos.z, st=Math.min(sp*dt,d);
  c.pos.x+=Math.sin(c.h)*st; c.pos.z+=Math.cos(c.h)*st; collide(c.pos,.45);
  if(Math.hypot(c.pos.x-ox,c.pos.z-oz)<st*.3){ c.stuck+=dt; if(c.stuck>.7){ c.side=-c.side; c.stuck=0; } } else c.stuck=0;
  c.speed=sp; return d; }
function g6Run(c){ const k=c.kind==='knight'?GUARD.knight.speed_mult:c.kind==='captain'?GUARD.captain.speed_mult:1; return MV.run_mps*GG.run_pct_of_hero/100*k; }
function g6Hit(c){ const shock=S.heat.stars>=GG.shock_from_stars&&(c.alt++%2===1)&&c.kind!=='knight';
  const n=c.kind==='knight'?GUARD.knight.sword:c.kind==='captain'?(shock?GUARD.captain.shock:GUARD.captain.lance):shock?GG.shock:GG.lance;
  c.pos.x+=Math.sin(c.h)*.25; c.pos.z+=Math.cos(c.h)*.25; SFX.punch();
  if(dxz(c.pos,player.pos)<GG.reach_m+.4&&hurtPlayer(n,c.pos)){ player.byGuard=GAME.t; if(shock){ try{ addEffect('shock',{s:GG.shock_s}); }catch(e){} } } }
function g6Update(c,dt,t){ if(!c.active) return; if(c.dead){ c.t-=dt; if(c.t<=0){ humRevive(c.g); c.dead=false; c.hp=c.max; c.active=false; c.g.visible=false; c.chasing=false; G6SHIFT=null; } return; }
  const camD=dxz(c.pos,camera.position); c.speed=0;
  if(c.state==='patrol'&&c.route){ if(camD>160){ c.g.visible=false; return; } const P=c.route, [wx,wz]=P[c.wp], ox=(c.slot%2?1:-1)*.9*Math.ceil(c.slot/2), oz=-1.4*Math.floor(c.slot/2);
    if(g6Steer(c,wx+ox,wz+oz,GG.walk_mps,dt)<1.4) c.wp=(c.wp+1)%P.length;
    if(S.heat.stars>0&&g6Sees(c)){ c.chasing=true; c.state='chase'; } }
  else if(c.state==='warn'){ const d=dxz(c.pos,player.pos);   // 1 star : one guard asks you to stop, then hits (3.6)
    if(d>3) g6Steer(c,player.pos.x,player.pos.z,GG.walk_mps*1.6,dt); else { if(!c.warned){ c.warned=true; c.t=GG.warn_s; c.stillT=0; say('Royal Guard',[G6R(GUARD.barks.warn)]); }
      c.h+=angDiff(Math.atan2(player.pos.x-c.pos.x,player.pos.z-c.pos.z),c.h)*Math.min(1,dt*6); }
    if(c.warned&&!UI.dlg){ c.t-=dt; if(Math.hypot(player.vx||0,player.vz||0)<GG.warn_still_mps) c.stillT+=dt;
      if(c.t<=0){ if(c.stillT>=GG.warn_s*.8){ msg(G6R(GUARD.barks.let_go),2.6); c.warned=false; heatSet(0); } else { c.state='chase'; c.warned=false; } } } }
  else if(c.state==='chase'){ const sees=g6Sees(c), tgt=sees?player.pos:S.heat.lastPos||player.pos; if(sees) S.heat.lastPos=player.pos.clone();
    const d=g6Steer(c,tgt.x,tgt.z,g6Run(c),dt);
    if(sees&&dxz(c.pos,player.pos)<GG.reach_m&&!player.dead){ c.state='wind'; c.t=GG.wind_s*(c.kind==='knight'?1.5:1); }
    else if(!sees&&d<2){ c.state='search'; c.t=GG.search_s; } }
  else if(c.state==='wind'){ c.t-=dt; c.h+=angDiff(Math.atan2(player.pos.x-c.pos.x,player.pos.z-c.pos.z),c.h)*Math.min(1,dt*8); if(c.t<=0){ g6Hit(c); c.state='recover'; c.t=GG.recover_s; } }
  else if(c.state==='recover'){ c.t-=dt; if(c.t<=0) c.state=S.heat.stars?'chase':'search'; }
  else if(c.state==='search'){ c.t-=dt; c.h+=dt*1.4; if(S.heat.stars&&g6Sees(c)){ c.chasing=true; c.state='chase'; } else if(c.t<=0){ c.chasing=false; c.state='return'; } }
  else if(c.state==='return'){ if(G6POOL.includes(c)){ if(camD>50||!S.heat.stars){ c.active=false; c.g.visible=false; c.state='off'; } else g6Steer(c,c.pos.x+1,c.pos.z,GG.walk_mps,dt); }
    else if(c.route){ const [x,z]=c.route[c.wp]; if(g6Steer(c,x,z,GG.walk_mps,dt)<2) c.state='patrol'; } else { c.active=false; c.g.visible=false; } }
  if(dxz(c.pos,c.route?V3(c.route[0][0],0,c.route[0][1]):c.pos)>GG.leash_m&&!S.heat.stars){ c.state='return'; }
  c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.rotation.y=c.h; c.g.visible=camD<110;
  if(c.g.visible){ farFolk(c.g,camD); animFolk(c.g,c.speed,dt,t); } }

// ---------- every frame : guards, star decay, closed zones, the Rag Edict
function g6Tick(dt){ if(GAME.state!=='play') return; g6Shift(); const t=GAME.t;
  for(const c of ROYALS) g6Update(c,dt,t);
  const H=S.heat; H.seen=H.stars>0&&ROYALS.some(c=>c.chasing&&g6Sees(c));
  if(H.stars>0){ if(H.seen) H.unseenT=0; else { H.unseenT+=dt; if(H.unseenT>=GH.decay_unseen_s){ H.stars--; H.unseenT=0; if(!H.stars){ heatSet(0); msg('The Guard lost you.',2.2); } } }
    if(!H.seen&&inCave(player.pos.x,player.pos.z)){ heatSet(0); msg('Home. Nobody saw you come in.',2.4); }   // entering one of your buildings unseen : 0 stars (3.6)
    if((H.dispT=(H.dispT||0)+dt)>2){ H.dispT=0; g6Dispatch(); } }
  // closed zone (the High Street at night) and the Rag Edict (SDF on the High Street from 50 %) : once per passage, if someone sees
  const z=zoneName(player.pos); if(z!==H.zone){ H.zone=z; H.closedDone=false; H.edictDone=false; if(z==='THE HIGH STREET'&&g6Night()) msg(GUARD.barks.closed,2.4); }
  if(z==='THE HIGH STREET'){ if(g6Night()&&!H.closedDone&&crime('closed_zone')) H.closedDone=true;
    const sdf=S.wear||Object.keys(S.worn||{}).length; if(S.cult&&S.cult.flags.ragEdict&&sdf&&!H.edictDone&&crime('edict_logo')){ H.edictDone=true; msg(GUARD.barks.edict,2.6); } }
  if((H.uiT=(H.uiT||0)+dt)>.25){ H.uiT=0; renderHeat(); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); g6Tick(dt); }; }

// ---------- fists on people : civilians, guards (and the Sharters, 17c, through G6HIT). The demo's strike only sees creatures
const G6HIT=[];
function g6InReach(p,sw){ const F=CB.fists, dx=p.x-player.pos.x, dz=p.z-player.pos.z, d=Math.hypot(dx,dz); if(d>F.reach_m+.3) return false;
  return (dx*Math.sin(player.h)+dz*Math.cos(player.h))/(d||1)>=Math.cos(F.arc_deg*Math.PI/180)||d<1.2; }
function g6Dmg(sw){ return heroHitDamage({def:0},Math.random()<heroCritChance(),sw.mult||1); }
function g6Fx(p,dmg){ const hp=p.clone().add(V3(0,1.3,0)); sparks(hp,18,0xffd8a0,6); dmgNum(hp,dmg); SFX.hit(); HITSTOP=HF.hitstop_frames*STEP; }
{ const _st=strike; strike=function(sw){ const r=_st(sw); if(!sw||GAME.state!=='play') return r;
  for(const c of ROYALS){ if(!c.active||c.dead||sw.hit.has(c)||!g6InReach(c.pos,sw)) continue; sw.hit.add(c); const dmg=g6Dmg(sw); c.hp-=dmg; g6Fx(c.pos,dmg);
    if(!c.hitOnce){ c.hitOnce=true; heatAdd(GH.gains.hit_guard); } c.chasing=true; if(c.state!=='wind') c.state='chase';
    if(c.hp<=0){ c.dead=true; c.t=90; humDie(c.g); if(c.kind==='captain'){ c.dead=false; c.active=false; c.g.visible=false; heatSet(0); cultXP&&cultXP(500); msg(`${GUARD.captain.name} pulls back. "Not today, Ragstitch."`,3.4); } else heatAdd(0,true); } }   // Berry retreats when beaten in town (7.4)
  for(const v of FOLK){ if(v.dead||sw.hit.has(v)||!g6InReach(v.pos,sw)) continue; sw.hit.add(v); const dmg=g6Dmg(sw); v.hp=(v.hp??GUARD.civilians.hp)-dmg; g6Fx(v.pos,dmg);
    v.tgt=V3(v.pos.x*2-player.pos.x,0,v.pos.z*2-player.pos.z); v.idle=0;   // he runs
    if(v.hp<=0){ v.dead=true; humDie(v.g); const rec=typeof c6Rec==='function'?c6Rec(v):null; if(rec){ rec.state='dead'; rec.banned=true; if(typeof c6PctCheck==='function') c6PctCheck(); } crime('kill_civilian'); setTimeout(()=>{ v.g.visible=false; },20000); }
    else crime('hit_civilian'); }
  for(const f of G6HIT) f(sw);
  return r; }; }

// ---------- pickpocket (3.7) : from behind, once a day per person. Seen = +1 star, and he never joins (4.1)
{ const _in=interactions; interactions=function(){ const L=_in(); if(GAME.state!=='play') return L;
  for(const v of FOLK){ if(v.dead) continue; const d=dxz(v.pos,player.pos); if(d>2.1) continue; const rec=typeof c6Rec==='function'?c6Rec(v):null; if(rec&&rec.state==='member') continue;
    const bx=player.pos.x-v.pos.x, bz=player.pos.z-v.pos.z; if((bx*Math.sin(v.h)+bz*Math.cos(v.h))/(d||1)>-.4) continue;   // only from behind
    const i=L.findIndex(o=>Math.abs(o.d-d)<1e-6&&/^Talk to /.test(o.label)); if(i>=0) L.splice(i,1);
    L.push({d,label:`Pickpocket ${v.name}`,act:()=>g6Pickpocket(v,rec)}); }
  L.sort((a,b)=>a.d-b.d); return L; }; }
function g6Pickpocket(v,rec){ const day=S.cult?S.cult.day:0; if(v.picked===day){ msg('Empty pockets. You already looked.',1.8); return; } v.picked=day;
  const R=GUARD.civilians.pickpocket[v.cls==='poor'?'low':v.cls==='mid'?'square':'high'], n=R[0]+Math.floor(Math.random()*(R[1]-R[0]+1));
  S.money+=n; if(typeof c6Cash==='function') c6Cash(); else renderMoney(); SFX.blip(); msg(`+${n} $`,1.6);
  if(crime('pickpocket')){ if(rec) rec.banned=true; say(v.name,['Hey! Thief!']); } }

// ---------- the arrest (3.5) : beaten with stars = a night in the King's cells, out in the Low at dawn, the bag lost (Easy, E6-10)
{ const _die=die; die=function(){ if(!(S.heat.stars>0||GAME.t-(player.byGuard||-99)<3)) return _die(); g6Arrest(); }; }
function g6Arrest(){ player.dead=true; humDie(player.g); msg(GUARD.barks.arrest,2.2); setTimeout(()=>fade(true),900);
  setTimeout(()=>{ const lost=[]; for(const k of Object.keys(S.mat)) if(S.mat[k]>0){ lost.push(`${FABRICS[k]?FABRICS[k].n:k} ×${S.mat[k]}`); S.mat[k]=0; }
    for(const p of S.pieces.filter(p=>typeof c6Sellable==='function'?c6Sellable(p):false)){ S.pieces.splice(S.pieces.indexOf(p),1); lost.push(p.name); }
    if(GUARD.arrest.mode==='hard'){ const m=Math.round(S.money*GUARD.arrest.hard_money_pct/100); S.money-=m; lost.push(m+' $'); }
    heatSet(0); for(const c of ROYALS){ c.chasing=false; c.hitOnce=false; c.warned=false; if(G6POOL.includes(c)){ c.active=false; c.g.visible=false; c.state='off'; } else c.state='return'; }
    for(let k=0;k<30;k++){ const x=LOWMKT.x+RS(-12,12), z=LOWMKT.z+RS(9,16); if(!solidAt(x,z,.6)&&hAt(x,z)>1){ player.pos.set(x,hAt(x,z),z); break; } }
    S.nightTarget=0; if(S.cult){ S.cult.day++; S.cult.hour=6; S.cult.hourT=0; if(typeof c6OnDay==='function') c6OnDay(); }
    humRevive(player.g); player.dead=false; S.hp=STATS_READY?heroMaxHp():100; renderLife(); renderInv(); renderMoney(); fade(false);
    say('',[`<i>${GUARD.barks.cell}</i>`,`<i>${GUARD.barks.wake}</i>`+(lost.length?`<br><small>Taken : ${lost.join(', ')}</small>`:'')]); },2600); }

// ---------- test hooks : ?heat=N starts with N stars ; ?guardprobe runs a short check in the console
{ const q=new URLSearchParams(location.search); if(q.has('heat')) setTimeout(()=>heatAdd(+q.get('heat')||1),1500); }
if(new URLSearchParams(location.search).has('guardprobe')) setTimeout(()=>{ try{ const P=(...a)=>console.log('GUARDPROBE',...a);
  P('patrol actors',G6PATROL.length,'pool',G6POOL.length,'active',ROYALS.filter(c=>c.active).length);
  player.pos.set(0,hAt(0,38),38); heatAdd(2); P('stars',S.heat.stars,'chasers',ROYALS.filter(c=>c.chasing).length,'hud',$('heat').className);
  __sdf.sim(60*8); P('after 8 s : stars',S.heat.stars,'nearest chaser m',Math.min(...ROYALS.filter(c=>c.chasing).map(c=>dxz(c.pos,player.pos))).toFixed(1),'hp',S.hp);
  heatSet(0); player.pos.set(-545,hAt(-545,-130),-130); heatAdd(1); for(const c of ROYALS) c.chasing=false; __sdf.sim(60); P('cave unseen -> stars',S.heat.stars);
  S.mat.cotton=3; heatAdd(3); S.hp=1; player.iframe=0; player.hitTimes=[]; P('hurt ok',hurtPlayer(50,player.pos)); setTimeout(()=>P('arrest : dead',player.dead,'stars',S.heat.stars,'zone',zoneName(player.pos),'cotton',S.mat.cotton,'card',UI.dlg?UI.dlg.lines.join(' | '):''),4000);
}catch(e){ console.log('GUARDPROBE FAIL',e.stack); } },3500);

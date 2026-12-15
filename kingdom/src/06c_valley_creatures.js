// ===================== 06c VALLEY CREATURES : the starting valley's own beasts (step 4 ; design document 7.3, 7.4, 7.14, 10.9.6, 10.9.7, 10.11)
// Glimmerhollow : Sporelings (they pop out of the ground in groups), Crystal Prowlers (they hide by the crystals, then pounce), one Great Cap (a living giant mushroom).
// Dunmere's Low : Stray Dogs (they flee after one hit), Sharters at night (hit, run, steal). The cave's first room : Cave Rats.
// The numbers are in data/balance.json (creatures). Every attack is announced at least 0.4 s ahead. The homes stay 60 m from the safe paths and the cave.
// This file sorts before 08 and 11 : it spawns from a wrap of applyBalance (11_stats.js, called once at load), and wraps addPoise and killCreature for its hits and deaths.
const VALLEY=[];
const VB=k=>BAL.creatures[k], VM=k=>BAL.creatures[k].moves;
const vRS=(a,b)=>a+Math.random()*(b-a);   // runtime randomness : Math.random, so the seeded world rnd is not consumed
const VDOT={sporeling:'#e07aff',prowler:'#8fe4ff',greatcap:'#ff6ad8',straydog:'#c8b89a',sharter:'#e0b050',caverat:'#d0805a'};   // minimap colours (07_ui.js reads c.dotC once it is wired)
// ---------- what they drop (7.3, 7.4)
Object.assign(FABRICS,{
  sporefelt:{n:'Spore Felt',c:0x8a5aa8,r:2,say:'Spongy, mauve, faintly warm. It smells of the hollow.'},
  shard:{n:'Crystal Shard',c:0xb07cff,r:1,mineral:true,say:'Violet glass that hums in the hand.'},
  capwood:{n:'Great Cap Wood',c:0xd8c8b8,r:2,mineral:true,say:'Pale and light, hard as oak. A slice of a Great Cap.'},
  holedcoin:{n:'Holed Coin',c:0xb89a58,r:1,mineral:true,say:'An old coin with a hole in it. Every Sharter carries one.'}});
// (their chips are listed by 07_ui.js renderInv)

// ---------- placement : 60 m from the safe paths (CAVEPATH, EXITROAD) and the cave, on real ground
function vSegD(x,z,P){ let b=1e9; for(let i=0;i<P.length-1;i++){ const [ax,az]=P[i], [bx,bz]=P[i+1], dx=bx-ax, dz=bz-az, L=dx*dx+dz*dz||1, k=clamp(((x-ax)*dx+(z-az)*dz)/L,0,1); b=Math.min(b,Math.hypot(x-ax-dx*k,z-az-dz*k)); } return b; }
function vAway(x,z){ return vSegD(x,z,CAVEPATH_PTS)>=60&&vSegD(x,z,EXITROAD_PTS)>=60&&Math.hypot(x-CAVE.x,z-CAVE.z)>=60; }
function vGround(x,z,r=.8){ return hAt(x,z)>1.5&&slopeAt(x,z)<.45&&!solidAt(x,z,r); }
function vFree(x,z,r=.6){ for(let k=0;k<60;k++){ const a=k*2.4, d=k*.5, px=x+Math.sin(a)*d, pz=z+Math.cos(a)*d; if(!solidAt(px,pz,r)&&hAt(px,pz)>.3&&slopeAt(px,pz)<.6) return [px,pz]; } return [x,z]; }
const vHash=(i,j)=>{ let h=Math.imul((i|0)*374761393+(j|0)*668265263,1274126177); h^=h>>>13; h=Math.imul(h,1103515245); return ((h^h>>>16)>>>0)/4294967296; };
// the same spots every load : a 6 m grid, in a fixed shuffled order, at least minD apart
function vPick(n,box,test,minD,taken=[]){ const C=[]; for(let x=box.x0;x<=box.x1;x+=6) for(let z=box.z0;z<=box.z1;z+=6) if(test(x,z)) C.push([x,z,vHash(x,z)]);
  C.sort((a,b)=>a[2]-b[2]); const out=[]; for(const [x,z] of C){ if(out.length>=n) break; if(out.concat(taken).some(p=>Math.hypot(p[0]-x,p[1]-z)<minD)) continue; out.push([x,z]); } return out; }
// the cave frame : [across, depth] (depth grows into the mountain)
function caveDA(x,z){ const dx=x-CAVE.x, dz=z-CAVE.z, c=Math.cos(CAVE.ry), s=Math.sin(CAVE.ry); return [dx*c-dz*s,-(dx*s+dz*c)]; }

// ---------- shared bits
function vSpawn(kind,key,g,x,z,o={}){ const st=creatureStats(key), B=VB(key);
  const c=Object.assign({kind,vk:key,g,home:V3(x,0,z),pos:V3(x,0,z),hp:st.health,max:st.health,def:st.defense,rank:st.rank,boss:BOSS_RANKS.includes(st.rank),bname:B.name,
    state:'idle',t:vRS(0,2),cd:0,vel:V3(),dead:false,hold:null,seen:false,h:vRS(0,6.28),dotC:VDOT[kind],rad:.5,respawn:0,dT:0},o);
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; g.userData.sc0=g.scale.clone(); compactRig(g); scene.add(g); CREATURES.push(c); VALLEY.push(c); return c; }
function vSees(c,range,leash){ return !player.dead&&GAME.state==='play'&&!cam.cine&&dxz(c.pos,player.pos)<range&&dxz(player.pos,c.home)<leash; }
function vFace(c,dx,dz,dt,k=8){ c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*k); }
function vKnock(c,dt){ c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,c.rad); }
function vHitHero(c,dmg,reach){ const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz), front=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.3;
  return d<reach&&front&&!player.iframe&&hurtPlayer(dmg,c.pos); }
function vShove(c,d,dx,dz){ const pr=c.rad+.45; if(d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; } }
function vHome(c,dt,speed){ const hx=c.home.x-c.pos.x, hz=c.home.z-c.pos.z, hd=Math.hypot(hx,hz); if(hd>1.2) moveCreature(c,hx,hz,speed,dt,c.rad); return hd; }
function vWander(c,dt,r,speed){ if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<.8){ c.tgt=V3(c.home.x+vRS(-r,r),0,c.home.z+vRS(-r,r)); c.t=vRS(3,7); }
  const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>.8&&c.t<4.5){ moveCreature(c,tx,tz,speed,dt,c.rad); return speed; } return 0; }
// the shared melee loop (10.9.7) : chase, announce (wind), strike once, recover
function vMelee(c,dt,o,dx,dz,d){
  if(c.state==='wind'){ vFace(c,dx,dz,dt); if(c.t<=0){ c.state='strike'; c.t=o.strike; c.hit=false; } return 0; }
  if(c.state==='strike'){ if(o.lunge) moveCreature(c,Math.sin(c.h),Math.cos(c.h),o.lunge,dt,c.rad); if(!c.hit&&c.t<o.strike*.5){ c.hit=true; vHitHero(c,o.dmg,o.reach+.35); }
    if(c.t<=0){ c.state='recover'; c.t=o.rec||.4; c.cd=o.cd+Math.random()*.5; } return o.lunge||0; }
  if(c.state==='recover'){ if(c.t<=0) c.state='chase'; return 0; }
  c.state='chase'; if(d>o.reach*.8){ moveCreature(c,dx,dz,o.speed,dt,c.rad); return o.speed; }
  vFace(c,dx,dz,dt); if(c.cd<=0){ c.state='wind'; c.t=o.wind; if(o.onWind) o.onWind(c); } return 0; }
const vBusy=c=>c.state==='wind'||c.state==='strike';
function vRevive(c,state,hold=null){ Object.assign(c,{dead:!!hold,hold,hp:c.max,state,t:vRS(0,2),cd:0,seen:false,calm:false,stole:0,dT:0,hit:false});
  c.pos.set(c.home.x,0,c.home.z); c.pos.y=hAt(c.pos.x,c.pos.z); c.vel.set(0,0,0); const g=c.g, u=g.userData;
  g.position.copy(c.pos); g.rotation.set(0,c.h,0); g.scale.copy(u.sc0); g.visible=!hold; if(u.hum) humRevive(g); if(u.body) u.body.rotation.set(0,0,0); }
// a quadruped falls on its side, sinks, fades
function vFall(c,dt){ const g=c.g; c.dT+=dt; g.rotation.z=lerp(g.rotation.z,1.45,Math.min(1,dt*8)); if(c.dT>1.4) g.position.y-=dt*.25; if(c.dT>1.6&&c.dT<1.7) dissolve(c.pos.clone().add(V3(0,.2,0)),c.fadeC||0x9a5aff,24); if(c.dT>2.2) g.visible=false; }
function vDirt(p,col=0x4a3a2a,n=10){ for(let i=0;i<n;i++) SMOKEP.spawn(p.x+vRS(-.3,.3),p.y+.1,p.z+vRS(-.3,.3),vRS(-1.2,1.2),vRS(.8,2.2),vRS(-1.2,1.2),.5+Math.random()*.4,.45,new THREE.Color(col),.7,3,1.2,.9); }
// the ground sign of a big attack (10.9.7) : a ring, and a disc that fills as the strike comes
const VRING_G=new THREE.RingGeometry(.92,1,48).rotateX(-Math.PI/2), VDISC_G=new THREE.CircleGeometry(1,48).rotateX(-Math.PI/2);
function vSignMake(col){ const grp=new THREE.Group(); const m1=new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(2),transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
  const m2=m1.clone(); m2.opacity=.22; const ring=new THREE.Mesh(VRING_G,m1), disc=new THREE.Mesh(VDISC_G,m2); ring.renderOrder=disc.renderOrder=2; grp.add(ring,disc); grp.visible=false; grp.userData={ring,disc}; scene.add(grp); return grp; }
function vSignShow(s,x,z,r,k){ s.visible=true; s.position.set(x,hAt(x,z)+.15,z); const U=s.userData; U.ring.scale.setScalar(r); U.disc.scale.setScalar(Math.max(.01,r*clamp(k,0,1))); U.ring.material.opacity=.55+.35*Math.sin(GAME.t*18); }
// the loot of a balance entry : a number, [a, b], or {chance}
function vLoot(c){ const L=VB(c.vk).loot||{}, p=c.pos; let i=0;
  for(const [m,v] of Object.entries(L)){
    if(m==='money'){ const n=v[0]+Math.floor(Math.random()*(v[1]-v[0]+1))+(c.stole||0); S.money=(S.money||0)+n; renderMoney(); dmgNum(p.clone().add(V3(0,1.7,0)),'+'+n+' $',''); c.stole=0; continue; }
    if(!FABRICS[m]) continue; const n=Array.isArray(v)?v[0]+Math.floor(Math.random()*(v[1]-v[0]+1)):typeof v==='object'?(Math.random()<v.chance?1:0):v;
    for(let k=0;k<n;k++){ dropLoot(p.clone().add(V3(i?vRS(-1.4,1.4):0,0,i?vRS(-1.4,1.4):0)),m); i++; } } }

// ---------- hits and deaths : wrapped, 10_combat.js and 08_game.js are not touched
// strike() sends an unknown kind to addPoise(c,sw,very_rare). Ours answer false (no stagger) and react here instead.
{ const _ap=addPoise; addPoise=function(c,sw,max){ if(!c.vk) return _ap(c,sw,max); vHit(c,sw); return false; }; }
{ const _kc=killCreature; killCreature=function(c){ if(!c.vk) return _kc(c); vDie(c); }; }
function vHit(c,sw){ c.seen=true; const dx=c.pos.x-player.pos.x, dz=c.pos.z-player.pos.z, d=Math.hypot(dx,dz)||1, nx=dx/d, nz=dz/d;
  if(c.hp<=0) return;
  if(c.kind==='greatcap'){ // a big one : only a charged hit makes it flinch, and it breaks the swing it was announcing (10.9.6)
    if(c.state==='sleep') vCapWake(c);
    else if(sw.charged&&/wind$/.test(c.state)){ c.state='stagger'; c.t=.8; SFX.growl(); msg('The Great Cap reels !',1.2); }
    return; }
  if(c.kind==='straydog'){ c.state='flee'; c.t=VM('straydog').flee_s; c.shy=VM('straydog').shy_s; c.vel.set(nx*8,0,nz*8); c.g.userData.bite=false; beep(1400,.18,'triangle',.04,0,.6); beep(1100,.22,'triangle',.03,.12,.5); return; }
  if(c.kind==='prowler'&&c.state==='lurk'){ c.calm=false; }
  if(c.kind==='sharter'&&!vBusy(c)){ c.state='hurt'; c.t=.3; c.after='run'; c.vel.set(nx*6,0,nz*6); c.g.userData.hurtT=.45; return; }
  // the commons flinch 0.3 s on every hit, unless the bite is already on its way (10.9.6). The charged uppercut throws them back
  if(c.state!=='strike'&&c.state!=='pounce'){ c.state='hurt'; c.t=sw.charged?.45:.3; c.after='chase'; const k=sw.charged?9.5:7; c.vel.set(nx*k,0,nz*k); if(c.g.userData.bite!=null) c.g.userData.bite=false; } }
function vDie(c){ c.dead=true; c.hold=null; c.state='dead'; c.dT=0; c.calm=false; c.respawn=VB(c.vk).respawn_s||90; vLoot(c);
  const u=c.g.userData; if(u.hum){ humDie(c.g); u.swingT=0; } if(u.bite!=null) u.bite=false;
  if(dxz(c.pos,player.pos)<30){ if(c.kind==='greatcap'){ SFX.growl(); msg('The Great Cap topples. The hollow goes quiet.',3); } else if(c.kind==='sporeling') beep(300,.3,'sine',.04,0,.4); else if(c.kind==='sharter') beep(220,.3,'sawtooth',.03,0,.6); else beep(900,.25,'triangle',.035,0,.4); }
  if(c.kind==='sporeling'){ const C=VM('sporeling').cloud; c.cloud={t:C.lasts_s,p:c.pos.clone(),done:false}; }   // the death cloud (7.3)
  if(c.kind==='greatcap'){ c.ringA.visible=c.ringB.visible=c.spikes.visible=false; burst(c.pos.clone().add(V3(0,5,0)),0xe07aff,160,9,1.8); } }

// =====================================================================================================================
// ---------- SPORELING (7.3) : a 0.6 m mushroom on root legs, mauve cap with white dots, a mouth full of teeth, no eyes. Groups of 5-8 under the ground
const SPORE_STEM=new THREE.MeshLambertMaterial({color:0xd8c8b8,flatShading:true});
const SPORE_CAP=new THREE.MeshLambertMaterial({color:0x9a62c0,emissive:new THREE.Color(0x3a1050),emissiveIntensity:.7,flatShading:true});
const SPORE_DOT=new THREE.MeshLambertMaterial({color:0xffffff,emissive:new THREE.Color(0xffe8ff),emissiveIntensity:.8});
const SPORE_GILL=new THREE.MeshLambertMaterial({color:0x2a0830,emissive:new THREE.Color(0xe07aff),emissiveIntensity:1.3,side:THREE.DoubleSide});
const VROOT_M=new THREE.MeshLambertMaterial({color:0x5a4636,flatShading:true});
const VTOOTH=()=>G('vsTooth',()=>new THREE.ConeGeometry(.011,.04,3));
function makeSporeling(){ const g=new THREE.Group(), body=new THREE.Group(); g.add(body); const u=g.userData;
  part(G('vsStem',()=>new THREE.CylinderGeometry(.1,.14,.3,8)),SPORE_STEM,0,.3,0,body);
  const capG=new THREE.Group(); capG.position.y=.45; body.add(capG);
  part(G('vsCap',()=>{ const s=new THREE.SphereGeometry(.28,12,6,0,Math.PI*2,0,Math.PI*.55); s.scale(1,.72,1); return s; }),SPORE_CAP,0,-.02,0,capG);
  part(G('vsGill',()=>new THREE.CylinderGeometry(.27,.09,.06,12,1,true)),SPORE_GILL,0,-.04,0,capG,false);
  for(let i=0;i<10;i++){ const a=i*2.4, r=.05+(i%4)*.055, y=Math.sqrt(Math.max(0,.28*.28-r*r))*.72-.02; part(G('vsDot',()=>new THREE.SphereGeometry(.026,5,4)),SPORE_DOT,Math.sin(a)*r,y,Math.cos(a)*r,capG,false); }
  // the mouth : a dark slit on the front of the stem, a row of teeth above, a jaw with teeth below
  part(G('vsMouth',()=>new THREE.BoxGeometry(.15,.07,.03)),MC(0x1a0810),0,.3,.118,body,false);
  for(let i=0;i<5;i++) part(VTOOTH(),MC(0xe8e0d0),-.06+i*.03,.322,.13,body,false).rotation.x=Math.PI;
  const jaw=new THREE.Group(); jaw.position.set(0,.272,.112); body.add(jaw);
  part(G('vsLip',()=>new THREE.BoxGeometry(.15,.026,.04)),SPORE_STEM,0,-.012,.008,jaw);
  for(let i=0;i<5;i++) part(VTOOTH(),MC(0xe8e0d0),-.06+i*.03,.012,.02,jaw,false);
  // four root legs
  const legs=[]; for(let k=0;k<4;k++){ const a=Math.PI/4+k*Math.PI/2, L=new THREE.Group(); L.position.set(Math.sin(a)*.08,.17,Math.cos(a)*.08); L.rotation.y=a; body.add(L);
    const r=part(G('vsRoot',()=>{ const c=new THREE.ConeGeometry(.035,.2,5); c.rotateX(Math.PI); c.translate(0,-.1,0); return c; }),VROOT_M,0,0,0,L); r.rotation.x=-.5; legs.push(r); }
  Object.assign(u,{body,capG,jaw,legs,phase:Math.random()*6,tilt:0,open:0}); return g; }
function animSporeling(g,speed,dt,t){ const u=g.userData; u.phase+=dt*(3+speed*3.2); const k=Math.min(1,speed/3);
  u.legs.forEach((r,i)=>{ r.rotation.x=-.5+Math.sin(u.phase+i*Math.PI/2)*k*.55; });
  u.body.position.y=Math.abs(Math.sin(u.phase))*.035*k+(speed<.1?Math.sin(t*2.6+u.phase)*.008:0);
  u.capG.rotation.x=lerp(u.capG.rotation.x,u.tilt,Math.min(1,dt*12)); u.capG.rotation.z=Math.sin(t*1.7+u.phase)*.04;
  u.jaw.rotation.x=lerp(u.jaw.rotation.x,u.open?.75:.04+Math.sin(t*5+u.phase)*.05,Math.min(1,dt*16)); }
function vSporeling(c,dt,t){ const g=c.g, u=g.userData, M=VM('sporeling');
  if(c.dead){
    if(c.hold==='under'){ // under the ground : the whole group wakes when the hero comes close
      if(vSees(c,M.wake_m,M.leash_m)) for(const o of c.grp) if(o.dead&&o.hold==='under'){ Object.assign(o,{dead:false,hold:null,state:'emerge',t:.5+o.grpI*.12,calm:false,seen:true,popped:false}); o.pos.y=hAt(o.pos.x,o.pos.z); }
      return; }
    c.dT+=dt; c.respawn-=dt;
    if(c.cloud){ const C=VM('sporeling').cloud, cl=c.cloud; cl.t-=dt;   // the spore cloud of its death : poison 5/s for 4 s if you stand in it
      if(Math.random()<dt*40) SMOKEP.spawn(cl.p.x+vRS(-1.2,1.2),cl.p.y+vRS(.1,1.2),cl.p.z+vRS(-1.2,1.2),vRS(-.6,.6),vRS(.2,.9),vRS(-.6,.6),1+Math.random()*.6,1.1,new THREE.Color(0xa060c8),.55,2,1.2,.92);
      if(Math.random()<dt*25) GLOWP.spawn(cl.p.x+vRS(-1.4,1.4),cl.p.y+vRS(.2,1.6),cl.p.z+vRS(-1.4,1.4),vRS(-.3,.3),vRS(.2,.6),vRS(-.3,.3),1.2,.1,COL(0xf0a0ff).multiplyScalar(2),1,0,0,.97);
      if(!cl.done&&!player.dead&&dxz(player.pos,cl.p)<C.radius_m){ cl.done=true; addEffect('poison',{dps:C.poison_per_s,s:C.poison_s}); dmgNum(player.pos.clone().add(V3(0,2.2,0)),'spores','poison'); }
      if(cl.t<=0) c.cloud=null; }
    if(g.visible){ const s=Math.max(.01,1-c.dT*1.6); g.scale.copy(u.sc0).multiplyScalar(s); if(s<=.02) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>40) vRevive(c,'under','under');
    return; }
  c.t-=dt; c.cd-=dt; const camD=dxz(c.pos,camera.position); g.visible=camD<90; u.tilt=0; u.open=0;
  const gy=hAt(c.pos.x,c.pos.z);
  if(c.state==='emerge'){ g.visible=c.t<.5&&camD<90; if(c.t<.5&&!c.popped){ c.popped=true; vDirt(V3(c.pos.x,gy,c.pos.z),0x3a2a3a,12); if(dxz(c.pos,player.pos)<25) beep(180,.25,'sine',.04,0,1.8); }
    vFace(c,player.pos.x-c.pos.x,player.pos.z-c.pos.z,dt,4); g.position.set(c.pos.x,gy-.7*clamp(c.t/.5,0,1),c.pos.z); g.rotation.y=c.h; if(c.t<=0) c.state='chase'; animSporeling(g,0,dt,t); return; }
  if(c.state==='burrow'){ g.position.set(c.pos.x,gy-.7*clamp(1-c.t/.6,0,1),c.pos.z); if(c.t<=0){ c.dead=true; c.hold='under'; c.hp=c.max; c.seen=false; g.visible=false; } animSporeling(g,0,dt,t); return; }
  if(camD>130&&c.state==='idle'){ g.visible=false; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const see=vSees(c,M.sight_m,M.leash_m);
  if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0) c.state=see?'chase':'return'; }
  else if(see||vBusy(c)||c.state==='recover'){
    speed=vMelee(c,dt,{speed:M.speed_mps,reach:M.bite_reach_m,wind:M.bite_wind_s,strike:.2,dmg:VB('sporeling').attacks.bite,cd:1.2,lunge:3.5,rec:.35,
      onWind:o=>{ if(dxz(o.pos,player.pos)<20) beep(1500,.12,'square',.02,0,.7); }},dx,dz,d);
    if(c.state==='wind'){ u.tilt=-.45; u.open=1; } else if(c.state==='strike'){ u.tilt=.25; u.open=1; } }
  else { c.state='return'; if(vHome(c,dt,2.4)>1.2) speed=2.4; else { c.state='burrow'; c.t=.6; vDirt(V3(c.pos.x,gy,c.pos.z),0x3a2a3a,8); } }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animSporeling(g,speed,dt,t); }
CREATURE_UPDATE.sporeling=vSporeling;

// ---------- CRYSTAL PROWLER (7.3) : 1.4 m, four legs, violet and ice-blue crystal plates on dark skin, white eyes. Alone ; it lies still by the crystals, then pounces
const PROWL_SKIN=new THREE.MeshLambertMaterial({color:0x221c30,flatShading:true});
const PROWL_V=new THREE.MeshLambertMaterial({color:0x3a1a6a,emissive:new THREE.Color(0xb07cff),emissiveIntensity:.9,flatShading:true});
const PROWL_B=new THREE.MeshLambertMaterial({color:0x0c2a36,emissive:new THREE.Color(0x8fe4ff),emissiveIntensity:.8,flatShading:true});
// the wolf rig carries the hound's ruff and spines : the other beasts drop them
function vStrip(g){ const ruff=G('ruff',()=>null), spine=G('spine',()=>null), kill=[]; g.traverse(o=>{ if(o.isMesh&&(o.geometry===ruff||o.geometry===spine)) kill.push(o); }); for(const o of kill) o.parent.remove(o); }
function makeProwler(){ const g=makeQuad({kind:'wolf',h:1.0,mat:PROWL_SKIN,eye:0xffffff}), u=g.userData; vStrip(g);
  const plate=G('vpPlate',()=>{ const o=new THREE.OctahedronGeometry(1,0); o.scale(.16,.3,.1); return o; });
  for(let i=0;i<7;i++){ const p=part(plate,i%2?PROWL_B:PROWL_V,0,u.H+.34-Math.abs(i-2)*.02,.5-i*.17,u.body); p.rotation.x=-.5; p.scale.setScalar(1.15-i*.07); }
  for(const s of[-1,1]) for(let i=0;i<4;i++){ const p=part(plate,(i+(s>0?1:0))%2?PROWL_V:PROWL_B,s*.3,u.H+.1,.35-i*.25,u.body); p.rotation.set(0,0,s*1.0); p.scale.setScalar(.8); }
  for(let i=0;i<3;i++){ const p=part(plate,PROWL_V,0,.2+i*.02,-.06-i*.1,u.head); p.rotation.x=-.9; p.scale.setScalar(.6-i*.1); }
  const tip=part(G('vpTip',()=>new THREE.OctahedronGeometry(.14,0)),PROWL_B,0,.9,0,u.tail); tip.scale.y=2;
  return g; }
function vProwler(c,dt,t){ const g=c.g, u=g.userData, B=VB('prowler'), M=B.moves;
  if(c.dead){ c.respawn-=dt; if(g.visible) vFall(c,dt); if(c.respawn<=0&&dxz(player.pos,c.home)>50){ vRevive(c,'lurk'); c.calm=true; c.h=c.h0; } return; }
  c.t-=dt; c.cd-=dt; c.scd=(c.scd||0)-dt; const camD=dxz(c.pos,camera.position); g.visible=camD<110; if(camD>130&&c.state==='lurk') return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0, low=0;
  const see=vSees(c,M.sight_m,M.leash_m); u.bite=false;
  if(c.state==='lurk'){ c.calm=true; low=.32;   // lying among the crystals : no lock-on, no minimap dot
    if(vSees(c,M.pounce.range_m,M.leash_m)){ c.state='pwind'; c.t=M.pounce.wind_s; c.calm=false; c.seen=true;
      if(d<30){ beep(1760,.4,'sine',.04,0,1.3); beep(2350,.3,'sine',.03,.05,1.2); } const hp=new THREE.Vector3(); u.head.getWorldPosition(hp); sparks(hp,16,0xd8c8ff,3); } }
  else if(c.state==='pwind'){ vFace(c,dx,dz,dt,10); low=.18; u.bite=true; if(c.t<=0){ c.state='pounce'; c.t=M.pounce.time_s; c.hit=false; c.cdir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } }   // it crouches lower, mouth open : 0.5 s to roll
  else if(c.state==='pounce'){ moveCreature(c,c.cdir.x,c.cdir.z,M.pounce.speed_mps,dt,c.rad); speed=M.pounce.speed_mps; u.bite=true;
    if(!c.hit&&d<1.9&&!player.iframe){ c.hit=true; hurtPlayer(B.attacks.claws,c.pos); } if(c.t<=0){ c.state='recover'; c.t=.55; c.cd=.8; } }
  else if(c.state==='swind'){ vFace(c,dx,dz,dt); if(Math.random()<dt*30){ const hp=new THREE.Vector3(); u.head.getWorldPosition(hp); GLOWP.spawn(hp.x+vRS(-.3,.3),hp.y+vRS(0,.4),hp.z+vRS(-.3,.3),0,vRS(.4,1),0,.4,.12,COL(0xb07cff).multiplyScalar(2.4),1,0,0,.95); }
    if(c.t<=0){ const S2=M.shard, hp=new THREE.Vector3(); u.head.getWorldPosition(hp); throwShot(hp,{speed:16,dmg:S2.damage,color:0xb07cff,glow:3,size:.16,trail:true}); beep(2100,.2,'sine',.03,0,.5); c.state='recover'; c.t=.4; c.scd=S2.cooldown_s; } }
  else if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0) c.state=see?'chase':'return'; }
  else if(see||vBusy(c)||c.state==='recover'){ const S2=M.shard;
    if(!vBusy(c)&&c.state!=='recover'&&c.scd<=0&&d>S2.range_m[0]&&d<S2.range_m[1]){ c.state='swind'; c.t=S2.wind_s; }   // the shard at range : 0.6 s of glow first
    else { speed=vMelee(c,dt,{speed:M.speed_mps,reach:M.claws_reach_m,wind:M.claws_wind_s,strike:.22,dmg:B.attacks.claws,cd:1.3,lunge:4,rec:.45,onWind:o=>{ if(dxz(o.pos,player.pos)<25) SFX.growl(); }},dx,dz,d); u.bite=vBusy(c); } }
  else { c.state='return'; if(vHome(c,dt,4)>1.2) speed=4; else { c.state='lurk'; c.hp=c.max; c.seen=false; } }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); u.low=lerp(u.low||0,low,Math.min(1,dt*6)); g.position.set(c.pos.x,c.pos.y-u.low,c.pos.z); g.rotation.y=c.h; animQuad(g,speed,dt,t); }
CREATURE_UPDATE.prowler=vProwler;

// ---------- GREAT CAP (7.3, more rare) : a 9 m living mushroom, a face in the stem (pink glowing eyes, a slit mouth), root feet, slow. Still until you come within 10 m
const GC_STEM=new THREE.MeshLambertMaterial({map:STEM_TEX,color:0xe8dcd0,flatShading:true});
const GC_CAP=new THREE.MeshLambertMaterial({map:SHROOM_CAP,color:0x8a58b8,emissive:new THREE.Color(0xffb8ff),emissiveMap:SHROOM_SPOTS,emissiveIntensity:1.2,flatShading:true});
const GC_GILL=new THREE.MeshLambertMaterial({color:0x2a0830,emissive:new THREE.Color(0xe07aff),emissiveIntensity:1.4,side:THREE.DoubleSide});
function makeGreatCap(){ const g=new THREE.Group(), body=new THREE.Group(); g.add(body); const u=g.userData;
  part(G('gcStem',()=>{ const c=new THREE.CylinderGeometry(.85,1.25,6.4,12,4); c.translate(0,3.2,0); return jitter(c,.08); }),GC_STEM,0,0,0,body);
  const face=new THREE.Group(); body.add(face); u.eyes=[];
  for(const s of[-1,1]){ const e=part(G('gcEye',()=>new THREE.SphereGeometry(.2,8,6)),eyeMat(0xff6ad8,5),s*.4,4.35,.93,face,false); u.eyes.push(e);
    const b=part(G('gcBrow',()=>new THREE.BoxGeometry(.5,.14,.2)),GC_STEM,s*.42,4.62,.95,face); b.rotation.z=-s*.25; }
  const mouth=part(G('gcMouth',()=>new THREE.BoxGeometry(1.1,.14,.14)),MC(0x1a0612),0,3.4,1.0,face,false); u.mouth=mouth;
  const capG=new THREE.Group(); capG.position.y=6.1; body.add(capG);
  part(G('gcCap',()=>{ const s=new THREE.SphereGeometry(4,18,8,0,Math.PI*2,0,Math.PI*.55); s.scale(1,.55,1); return s; }),GC_CAP,0,-.2,0,capG);
  part(G('gcGill',()=>new THREE.CylinderGeometry(3.85,.85,.9,18,1,true)),GC_GILL,0,-.55,0,capG,false);
  const roots=[]; for(let k=0;k<6;k++){ const a=k/6*Math.PI*2+.3, R=new THREE.Group(); R.position.set(Math.sin(a)*.9,.5,Math.cos(a)*.9); R.rotation.y=a; body.add(R);
    const r=part(G('gcRoot',()=>{ const c=new THREE.CylinderGeometry(.34,.1,2.6,6); c.translate(0,-1.3,0); return jitter(c,.05); }),VROOT_M,0,0,0,R); r.rotation.x=-1.15; roots.push(r); }
  Object.assign(u,{body,face,capG,roots,phase:0}); return g; }
function vCapWake(c){ c.state='wake'; c.t=1.2; c.calm=false; c.seen=true; if(dxz(c.pos,player.pos)<40){ SFX.growl(); beep(60,1.2,'sawtooth',.05,0,1.5); } }
function vGreatCap(c,dt,t){ const g=c.g, u=g.userData, B=VB('greatcap'), M=B.moves;
  const hideSigns=()=>{ c.ringA.visible=c.ringB.visible=false; };
  if(c.dead){ c.dT+=dt; c.respawn-=dt; if(g.visible){ g.rotation.x=lerp(g.rotation.x,1.35,Math.min(1,dt*1.4)); if(c.dT>3) g.position.y-=dt*.6; if(c.dT>3&&Math.random()<dt*30) dissolve(c.pos.clone().add(V3(vRS(-3,3),1,vRS(-3,3))),0xe07aff,6); if(c.dT>6) g.visible=false; }
    if(c.spikes.visible){ c.spikes.position.y-=dt*3; if(c.dT>.5) c.spikes.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>70){ vRevive(c,'sleep'); c.calm=true; c.h=c.h0; g.rotation.set(0,c.h,0); } return; }
  c.t-=dt; c.cd-=dt; c.rcd-=dt; c.tcd-=dt; const camD=dxz(c.pos,camera.position); g.visible=camD<220;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0, tilt=0, mouth=.3;
  const see=vSees(c,M.sight_m,M.leash_m), fx=Math.sin(c.h), fz=Math.cos(c.h);
  for(const e of u.eyes) e.visible=c.state!=='sleep';   // asleep, it is one more giant mushroom
  if(c.state==='sleep'){ c.calm=true; hideSigns(); if(see&&d<M.wake_m) vCapWake(c); if(camD>160) return; }
  else if(c.state==='wake'){ u.capG.rotation.z=Math.sin(c.t*30)*.04*c.t; mouth=1; vFace(c,dx,dz,dt,1.5); if(c.t<=0){ c.state='fight'; c.cd=.6; } }
  else if(c.state==='slamwind'){ // the cap rises and leans back, 1 s ; the ring in front shows where it lands
    if(c.t>M.cap.wind_s*.5) vFace(c,dx,dz,dt,2.5); const k=1-c.t/M.cap.wind_s; tilt=-.38*smooth(k); mouth=1;
    const sx=c.pos.x+Math.sin(c.h)*3, sz=c.pos.z+Math.cos(c.h)*3; vSignShow(c.ringA,sx,sz,M.cap.radius_m,k);
    if(c.t<=0){ c.state='slam'; c.t=.3; c.hit=false; c.sp=V3(sx,0,sz); } }
  else if(c.state==='slam'){ tilt=.3; c.ringA.visible=false;
    if(!c.hit){ c.hit=true; const p=V3(c.sp.x,hAt(c.sp.x,c.sp.z)+.2,c.sp.z); SHAKE=Math.max(SHAKE,dxz(player.pos,p)<14?.9:.25); vDirt(p,0x6a4a6a,18); burst(p,0xe07aff,40,6,.8); SFX.hit();
      if(dxz(player.pos,c.sp)<M.cap.radius_m&&!player.iframe) hurtPlayer(B.attacks.cap,c.pos); }
    if(c.t<=0){ c.state='recover'; c.t=.9; c.cd=M.cap.cooldown_s; } }
  else if(c.state==='rainwind'){ // the gills glow, spores gather, 1.2 s ; the ring is the whole 8 m
    const k=1-c.t/M.rain.wind_s; vSignShow(c.ringA,c.pos.x,c.pos.z,M.rain.radius_m,k); mouth=.8; u.capG.rotation.z=Math.sin(GAME.t*22)*.03;
    if(Math.random()<dt*50){ const a=Math.random()*6.28, r=vRS(1,3.8); GLOWP.spawn(c.pos.x+Math.sin(a)*r,c.pos.y+5.4,c.pos.z+Math.cos(a)*r,0,vRS(-.4,.3),0,.7,.14,COL(0xf090ff).multiplyScalar(2.2),1,0,0,.96); }
    if(c.t<=0){ c.ringA.visible=false; const R=M.rain; for(let i=0;i<60;i++){ const a=Math.random()*6.28, r=Math.sqrt(Math.random())*R.radius_m; SMOKEP.spawn(c.pos.x+Math.sin(a)*r,c.pos.y+vRS(.3,3),c.pos.z+Math.cos(a)*r,vRS(-.4,.4),vRS(-.6,.2),vRS(-.4,.4),1.4+Math.random(),1.3,new THREE.Color(0xa060c8),.5,2,1.2,.94); }
      if(dxz(player.pos,c.pos)<R.radius_m&&!player.dead){ addEffect('poison',{dps:R.poison_per_s,s:R.poison_s}); dmgNum(player.pos.clone().add(V3(0,2.2,0)),'spores','poison'); }
      beep(140,.8,'sine',.04,0,.5); c.state='recover'; c.t=.8; c.rcd=R.cooldown_s; } }
  else if(c.state==='rootwind'){ // the ground cracks under you, 0.9 s : move away
    const k=1-c.t/M.roots.wind_s; vSignShow(c.ringB,c.rp.x,c.rp.z,M.roots.radius_m,k); mouth=.6;
    if(Math.random()<dt*24) vDirt(V3(c.rp.x+vRS(-1,1),hAt(c.rp.x,c.rp.z),c.rp.z+vRS(-1,1)),0x4a3626,1);
    if(c.t<=0){ c.ringB.visible=false; c.state='roots'; c.t=.7; c.hit=false; const sy=hAt(c.rp.x,c.rp.z); c.spikes.position.set(c.rp.x,sy-1.8,c.rp.z); c.spikes.visible=true; c.spikeT=0; } }
  else if(c.state==='roots'){ c.spikeT+=dt; c.spikes.position.y=hAt(c.rp.x,c.rp.z)-1.8+Math.min(1,c.spikeT/.12)*1.8-Math.max(0,c.spikeT-.45)*6;
    if(!c.hit){ c.hit=true; vDirt(V3(c.rp.x,hAt(c.rp.x,c.rp.z),c.rp.z),0x4a3626,14); SFX.growl(); if(dxz(player.pos,c.rp)<M.roots.radius_m&&!player.iframe) hurtPlayer(B.attacks.roots,c.rp); }
    if(c.t<=0){ c.spikes.visible=false; c.state='recover'; c.t=.6; c.tcd=M.roots.cooldown_s; } }
  else if(c.state==='stagger'){ hideSigns(); tilt=Math.sin(c.t*14)*.12; if(c.t<=0){ c.state='recover'; c.t=.4; } }
  else if(c.state==='recover'){ hideSigns(); if(c.t<=0) c.state=see?'fight':'return'; }
  else if(c.state==='fight'){ hideSigns();
    if(!see){ c.state='return'; }
    else if(c.cd<=0&&d<M.cap.range_m){ c.state='slamwind'; c.t=M.cap.wind_s; }
    else if(c.rcd<=0&&d<M.rain.radius_m-1){ c.state='rainwind'; c.t=M.rain.wind_s; }
    else if(c.tcd<=0&&d>M.roots.range_m[0]&&d<M.roots.range_m[1]){ c.state='rootwind'; c.t=M.roots.wind_s; c.rp=V3(player.pos.x,0,player.pos.z); }
    else if(d>3.4){ moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); speed=M.speed_mps; } else vFace(c,dx,dz,dt,2); }
  else if(c.state==='return'){ hideSigns(); if(see){ c.state='fight'; } else if(vHome(c,dt,1.6)>1.2) speed=1.6; else { c.state='sleep'; c.hp=c.max; c.seen=false; c.calm=true; c.h=c.h0; } }
  // animation : the cap leans, the roots shuffle, the mouth opens
  u.phase+=dt*speed*2.2; u.roots.forEach((r,i)=>{ r.rotation.x=-1.15+Math.sin(u.phase+i*2.1)*(speed>0?.18:0); });
  u.capG.rotation.x=lerp(u.capG.rotation.x,tilt,Math.min(1,dt*(c.state==='slam'?22:5))); u.mouth.scale.y=lerp(u.mouth.scale.y,1+mouth*3,Math.min(1,dt*8));
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; }
CREATURE_UPDATE.greatcap=vGreatCap;

// =====================================================================================================================
// ---------- STRAY DOG (7.4) : a thin 0.6 m dog, dirty grey-brown short fur, ribs showing, torn ears. 2-3 in the Low, more at night. One hit and it runs
const DOG_FUR=new THREE.MeshLambertMaterial({map:furTex(0x6a5a48).map,color:0xc8b8a0,flatShading:true});
function makeStrayDog(){ const g=makeQuad({kind:'wolf',h:1.0,mat:DOG_FUR,eye:0x3a2a14}), u=g.userData; vStrip(g);
  for(let i=0;i<4;i++){ const r=part(G('vdRib',()=>new THREE.TorusGeometry(.34,.02,4,14,Math.PI*1.1)),MC(0x4a3c2e),0,u.H,.44-i*.1,u.body,false); r.rotation.z=-Math.PI*1.05; r.scale.set(1.26,1.5,1); }
  const ear=G('wear',()=>null); let n=0; g.traverse(o=>{ if(o.isMesh&&o.geometry===ear&&n++===0){ o.scale.set(1,.55,1); o.rotation.z+=.5; } });   // one ear torn short
  g.scale.set(.42,.52,.5); return g; }
function vDog(c,dt,t){ const g=c.g, u=g.userData, B=VB('straydog'), M=B.moves;
  const night=S.nightK>.5;
  if(c.dead){
    if(c.hold==='away'){ if(night&&dxz(player.pos,c.home)>35) vRevive(c,'idle'); return; }   // the night dogs come out when you are not looking
    c.respawn-=dt; if(g.visible) vFall(c,dt); if(c.respawn<=0&&dxz(player.pos,c.home)>45&&(!c.night||night)) vRevive(c,'idle'); return; }
  c.t-=dt; c.cd-=dt; c.shy=(c.shy||0)-dt; const camD=dxz(c.pos,camera.position); g.visible=camD<90;
  if(c.night&&!night&&camD>40&&!vBusy(c)){ c.dead=true; c.hold='away'; g.visible=false; return; }   // day : the night dogs are gone
  if(camD>120&&c.state==='idle'){ return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0; u.bite=false;
  const see=c.shy<=0&&vSees(c,M.sight_m,M.leash_m);
  if(c.state==='flee'){ vKnock(c,dt); moveCreature(c,-dx,-dz,7,dt,c.rad); speed=7; if(c.t<=0||dxz(c.pos,c.home)>30){ c.state='idle'; c.t=0; } }
  else if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0) c.state='idle'; }
  else if(see||vBusy(c)||c.state==='recover'){
    speed=vMelee(c,dt,{speed:M.speed_mps,reach:M.bite_reach_m,wind:M.bite_wind_s,strike:.18,dmg:B.attacks.bite,cd:1.6,lunge:4,rec:.5,
      onWind:o=>{ if(dxz(o.pos,player.pos)<25){ beep(420,.1,'sawtooth',.04,0,.7); beep(380,.12,'sawtooth',.035,.14,.7); } }},dx,dz,d);   // two barks, then the bite
    u.bite=vBusy(c); }
  else { c.state='idle'; speed=vWander(c,dt,6,1.3); }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animQuad(g,speed,dt,t); }
CREATURE_UPDATE.straydog=vDog;

// ---------- SHARTER (7.4) : grey-brown long coat, hood, scarf, a knife. 2 at a time in the Low, only at night. He hits, then runs into the alleys ; he steals 5 % of your money
function makeSharter(){ const coat=[0x5a4c3e,0x4a4036,0x62523e][Math.floor(Math.random()*3)];
  const g=makeHuman({cls:'poor',female:false,skin:SKINS[Math.floor(Math.random()*SKINS.length)],hair:HAIRS[Math.floor(Math.random()*HAIRS.length)],eye:'#3a2412',hairStyle:'short',beard:'stubble',age:0,scar:Math.random()<.4?1:0,
    build:'thin',top:'robe',topC:coat,fab:'twill',ragged:true,bottom:'hose',botC:0x2a241c,feet:'boots',hat:'hood',hatC:0x3a3228,dirt:2,mortal:true}), u=g.userData;
  const scarf=part(G('vshScarf',()=>new THREE.TorusGeometry(.075,.03,5,12)),MC(0x6a2a24),0,-.12,0,u.head); scarf.rotation.x=Math.PI/2;
  const knife=new THREE.Group(); part(G('vshHandle',()=>new THREE.CylinderGeometry(.016,.016,.1,6)),MC(0x3a2818),0,0,0,knife); part(G('vshBlade',()=>new THREE.BoxGeometry(.012,.17,.032)),MC(0xb8bcc0),0,.13,0,knife);
  knife.rotation.x=Math.PI/2; knife.position.set(0,-.07,.01); u.hands[1].add(knife); u.hold=true;
  g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); return g; }
function vSharter(c,dt,t){ const g=c.g, u=g.userData, B=VB('sharter'), M=B.moves; const night=S.nightK>.55;
  if(c.dead){
    if(c.hold==='away'){ if(night&&dxz(player.pos,c.home)>35) vRevive(c,'lurk'); return; }
    c.dT+=dt; c.respawn-=dt; if(g.visible){ if(dxz(c.pos,camera.position)<110) animHuman(g,0,dt,t); if(c.dT>3.2&&c.dT<3.3) dissolve(c.pos.clone(),0x8a7a6a,30); if(c.dT>3.6) g.visible=false; }
    if(c.respawn<=0&&night&&dxz(player.pos,c.home)>45) vRevive(c,'lurk'); return; }
  c.t-=dt; c.cd-=dt; const camD=dxz(c.pos,camera.position); u.lod=camD>30&&!cam.cine; g.visible=camD<110;
  if(!night&&camD>40&&!vBusy(c)){ c.dead=true; c.hold='away'; g.visible=false; return; }   // dawn : they are gone
  if(camD>120&&c.state==='lurk') return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const see=vSees(c,M.sight_m,M.leash_m);
  if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0){ c.state='run'; c.t=vRS(M.run_s[0],M.run_s[1]); } }
  else if(c.state==='wind'){ vFace(c,dx,dz,dt); if(c.t<=0){ c.state='strike'; c.t=.22; c.hit=false; } }
  else if(c.state==='strike'){ if(!c.hit&&c.t<.11){ c.hit=true;
      if(c.atk==='steal'){ const front=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.3; if(d<1.9&&front&&!player.iframe&&(S.money||0)>0){ const n=Math.max(1,Math.round(S.money*M.steal_pct/100)); S.money-=n; c.stole=(c.stole||0)+n; renderMoney(); dmgNum(player.pos.clone().add(V3(0,2,0)),'-'+n+' $','hurt'); msg(`A Sharter lifts ${n} $ from your pocket ! Catch him.`,2.6); beep(1300,.12,'square',.04); beep(900,.16,'square',.03,.08); } }
      else if(c.atk==='push'){ if(vHitHero(c,B.attacks.push,1.9)) addEffect('stun',{s:M.push_fall_s}); }   // the push : 7, and you are down 1 s
      else vHitHero(c,B.attacks.knife,1.9); }
    if(c.t<=0){ c.state='run'; c.t=c.atk==='steal'&&c.stole?4:vRS(M.run_s[0],M.run_s[1]); c.cd=1; } }
  else if(c.state==='run'){ // into the alleys : away from you, never far from his corner
    const hx=c.home.x-c.pos.x, hz=c.home.z-c.pos.z, far=Math.hypot(hx,hz)>18, ax=far?hx:-dx, az=far?hz:-dz; moveCreature(c,ax,az,M.speed_mps*1.2,dt,.4); speed=M.speed_mps*1.2; if(c.t<=0) c.state=see?'approach':'lurk'; }
  else if(see){ c.state='approach'; c.seen=true;
    if(d>1.6){ moveCreature(c,dx,dz,M.speed_mps,dt,.4); speed=M.speed_mps; }
    else { vFace(c,dx,dz,dt); if(c.cd<=0){ const r=Math.random(); c.atk=!c.stole&&(S.money||0)>0&&r<M.steal_share?'steal':r<M.steal_share+M.push_share?'push':'knife';
      c.state='wind'; c.t=c.atk==='steal'?M.steal_wind_s:c.atk==='push'?M.push_wind_s:M.knife_wind_s; u.swingT=u.swingD=c.t+.22; if(d<20) beep(c.atk==='knife'?700:500,.08,'square',.025); } } }
  else { c.state='lurk'; speed=vWander(c,dt,4,1.1); }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animHuman(g,speed,dt,t); }
CREATURE_UPDATE.sharter=vSharter;

// ---------- CAVE RAT (7.14, the first room's weak beasts, difficulty 5-10) : a grey-brown rat as long as your forearm, round ears, a long pink tail.
// They never leave the first room, and only bite when you step into it : your corner stays safe
const RAT_FUR=new THREE.MeshLambertMaterial({map:furTex(0x4a4038).map,color:0xa8a098,flatShading:true});
function makeCaveRat(){ const g=makeQuad({kind:'wolf',h:1.0,mat:RAT_FUR,eye:0xff3020}), u=g.userData; vStrip(g);
  const ear=G('wear',()=>null), tail=G('wolftail',()=>null); g.traverse(o=>{ if(!o.isMesh) return; if(o.geometry===ear){ o.scale.set(1.8,.55,1.6); } if(o.geometry===tail) o.visible=false; });
  part(G('vrTail',()=>{ const c=new THREE.CylinderGeometry(.03,.07,1.5,5); c.translate(0,.75,0); return c; }),MC(0xc89088),0,0,0,u.tail);
  g.scale.set(.3,.28,.36); return g; }
function vRat(c,dt,t){ const g=c.g, u=g.userData, B=VB('caverat'), M=B.moves;
  const [pa,pd]=caveDA(player.pos.x,player.pos.z), inRoom=inCave(player.pos.x,player.pos.z)&&pd>=M.aggro_depth_m;
  if(c.dead){ c.respawn-=dt; if(g.visible) vFall(c,dt); if(c.respawn<=0&&!inRoom&&dxz(player.pos,c.home)>14) vRevive(c,'idle'); return; }
  c.t-=dt; c.cd-=dt; const camD=dxz(c.pos,camera.position); g.visible=camD<70; if(camD>90) return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0; u.bite=false;
  const see=inRoom&&!player.dead&&GAME.state==='play'&&!cam.cine;
  if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0) c.state=see?'chase':'idle'; }
  else if(see||vBusy(c)||c.state==='recover'){ c.seen=true;
    speed=vMelee(c,dt,{speed:M.speed_mps,reach:M.bite_reach_m,wind:M.bite_wind_s,strike:.16,dmg:B.attacks.bite,cd:1.2,lunge:3.5,rec:.5,
      onWind:o=>{ if(dxz(o.pos,player.pos)<20) beep(2200,.14,'square',.02,0,1.4); }},dx,dz,d);   // a squeak, it rears, then it bites
    u.bite=vBusy(c); }
  else { c.state='idle'; speed=vWander(c,dt,2.5,1.4); }
  // the room box (cave frame) : never back into your corner
  const [a,dp]=caveDA(c.pos.x,c.pos.z), R=M.room_depth_m, W=M.room_across_m; if(dp<R[0]||dp>R[1]||Math.abs(a)>W){ const p=caveAt(clamp(a,-W,W),clamp(dp,R[0],R[1])); c.pos.x=p.x; c.pos.z=p.z; }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animQuad(g,speed,dt,t); if(c.state==='wind') u.body.rotation.x=-.35; }
CREATURE_UPDATE.caverat=vRat;

// =====================================================================================================================
// ---------- the spawn : once, when the balance is applied (11_stats.js), so CREATURES, BAL and the player all exist
let VALLEY_READY=false;
const VSPOTS={};   // what was placed where (for tests and the report)
function spawnValley(){ if(VALLEY_READY) return; VALLEY_READY=true;
  const away=(x,z,p)=>Math.hypot(x-p.x,z-p.z);
  const valleyOK=(x,z)=>vAway(x,z)&&vGround(x,z,1.2)&&z>RIDGE_Z+14&&x>WX0+40&&z<WZ1-20&&away(x,z,SPOREWICK)>45&&away(x,z,HOLLOWSTEP)>45&&away(x,z,CASTLE)>80&&away(x,z,CAVE_W)>40;
  const band=(x,z)=>glimK(x,z)>.75&&hollowK(x,z)<.15&&valleyOK(x,z);
  const deep=(x,z)=>hollowK(x,z)>.5&&valleyOK(x,z)&&away(x,z,HEART)>30;   // the goblin trio keeps the Crystal Heart (critique A6)
  const WB={x0:WX0+40,x1:WX1-20,z0:RIDGE_Z+14,z1:WZ1-20}, HB={x0:HOLLOW.x-70,x1:HOLLOW.x+70,z0:HOLLOW.z-70,z1:HOLLOW.z+70};
  // Sporelings : 3 groups in the outer Glimmerhollow, 1 in the deep hollow
  const sg=vPick(3,WB,band,90).concat(vPick(1,HB,deep,40)); VSPOTS.sporeling=sg;
  sg.forEach(([x,z],gi)=>{ const R=VM('sporeling').group, n=R[0]+Math.floor(vHash(x+7,z-3)*(R[1]-R[0]+1)), grp=[];
    for(let i=0;i<n;i++){ const a=i/n*6.28+gi, r=i?vRS(1.5,4):0; const [px,pz]=vFree(x+Math.sin(a)*r,z+Math.cos(a)*r,.4);
      const c=vSpawn('sporeling','sporeling',makeSporeling(),px,pz,{rad:.35,lockY:.4,fadeC:0xe07aff,grp,grpI:i,dead:true,hold:'under',state:'under'}); c.g.visible=false; grp.push(c); } });
  // Crystal Prowlers : beside 3 big crystal clusters of the outer Glimmerhollow (or open ground if the crystals are missing)
  let pc=CRYSTALS.filter(o=>o.s>1&&glimK(o.x,o.z)>.6&&hollowK(o.x,o.z)<.3&&valleyOK(o.x+2.6,o.z)).map(o=>[o.x+2.6,o.z,vHash(o.x,o.z)]).sort((a,b)=>a[2]-b[2]), pr=[];
  for(const [x,z] of pc){ if(pr.length>=3) break; if(pr.concat(sg).some(p=>Math.hypot(p[0]-x,p[1]-z)<(pr.includes(p)?70:35))) continue; pr.push([x,z]); }
  if(pr.length<3) pr=pr.concat(vPick(3-pr.length,WB,band,70,pr.concat(sg)));
  VSPOTS.prowler=pr; for(const [x,z] of pr){ const [px,pz]=vFree(x,z,.7); const c=vSpawn('prowler','prowler',makeProwler(),px,pz,{rad:.6,lockY:.9,fadeC:0xb07cff,state:'lurk',calm:true}); c.h0=c.h; }
  // the Great Cap : one, in the deep hollow, on open ground among the giant mushrooms
  const gc=vPick(1,HB,(x,z)=>deep(x,z)&&away(x,z,HEART)>35&&!solidAt(x,z,3),40,sg); VSPOTS.greatcap=gc;
  for(const [x,z] of gc){ const c=vSpawn('greatcap','greatcap',makeGreatCap(),x,z,{rad:1.5,lockY:4.3,tall:9,state:'sleep',calm:true,rcd:0,tcd:0,fadeC:0xe07aff});
    c.h0=c.h; c.ringA=vSignMake(0xff5ad0); c.ringB=vSignMake(0xffa040);
    const sp=new THREE.Group(); for(let i=0;i<5;i++){ const a=i/5*6.28; part(G('gcSpike',()=>{ const k=new THREE.ConeGeometry(.22,1.8,5); k.translate(0,.9,0); return k; }),VROOT_M,Math.sin(a)*.7,0,Math.cos(a)*.7,sp).rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3); }
    sp.visible=false; scene.add(sp); c.spikes=sp; }
  // Stray Dogs : 3 corners of the Low (dunmere plan). The first is there by day too ; the other two come out at night
  VSPOTS.straydog=[];
  for(const [x,z,n,night] of [[25,108,2,false],[-5,84,3,true],[-30,96,2,true]]) for(let i=0;i<n;i++){ const [px,pz]=vFree(x+vRS(-2,2),z+vRS(-2,2),.4); VSPOTS.straydog.push([px,pz]);
    const c=vSpawn('straydog','straydog',makeStrayDog(),px,pz,{rad:.35,lockY:.45,fadeC:0x8a7a6a,night}); if(night){ c.dead=true; c.hold='away'; c.g.visible=false; } }
  // Sharters : 2 by Ashpit Alley, 2 on Mudlark Lane, only at night
  VSPOTS.sharter=[];
  if(HUM_OK) for(const [x,z] of [[-30,100],[-30,103],[-10,92],[-12,95]]){ const [px,pz]=vFree(x,z,.45); VSPOTS.sharter.push([px,pz]);
    const c=vSpawn('sharter','sharter',makeSharter(),px,pz,{rad:.4,lockY:1.0,fadeC:0x8a7a6a,dead:true,hold:'away',state:'lurk'}); c.g.visible=false; }
  // Cave Rats : 3 in the first room, behind your corner
  VSPOTS.caverat=[];
  for(const [a,d] of [[-3,19],[2.5,23],[-1,27]]){ const p=caveAt(a,d); VSPOTS.caverat.push([p.x,p.z]); vSpawn('caverat','caverat',makeCaveRat(),p.x,p.z,{rad:.3,lockY:.3,fadeC:0x8a6a5a}); } }
{ const _ab=applyBalance; applyBalance=function(){ try{ spawnValley(); }catch(e){ console.error('[06c] the valley creatures could not spawn',e); } return _ab(); }; }

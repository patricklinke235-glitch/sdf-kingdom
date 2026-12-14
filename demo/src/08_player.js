// ===================== 08 PLAYER : walking, driving, collisions, fighting, camera
const player={g:null,pos:V3(BX+5.3,0,BZ+1.2),h:-Math.PI/2,inCar:false,veh:null,punchCD:0,hurtT:0,busy:false};
const PLAYER_LOOK={skin:0xe0b494,top:'tee',shirt:0x232325,bottom:'jeans',pants:0x2e4a6e,shoes:0xd8d4cc,hair:0x3a2616,hairStyle:'short',hat:'tuque',hatC:0xb3261e,build:'avg',eye:'#4a3a2a',beard:'stubble'};
function refreshPlayerLook(){ const old=player.g; player.g=makePerson(PLAYER_LOOK); scene.add(player.g); if(old){ player.g.visible=old.visible; scene.remove(old); }
  for(const p of wornPieces()) wearPiece(player.g,p);
  if(S.has.bat){ const gp=new THREE.Group(); gp.rotation.x=-1.05; player.g.userData.hands[1].add(gp); cyl(.022,.04,.84,0x8a6a44,0,-.38,0,gp,8); } }
refreshPlayerLook();
const car={g:makeCar(0x4fb3a5,'minoune'),pos:V3(-59,0,-15),h:0,speed:0,steer:0,type:'minoune'}; scene.add(car.g);
let van=null;
function spawnVan(){ if(van) return; van={g:makeCar(0xefe9df,'van'),pos:V3(39,0,-12.5),h:-Math.PI/2,speed:0,steer:0,type:'van'}; scene.add(van.g); van.g.position.copy(van.pos); van.g.rotation.y=van.h; }
const VEHS=()=>van?[car,van]:[car];
function allCars(){ const a=VEHS().map(v=>({o:v,x:v.pos.x,z:v.pos.z,h:v.h})); for(const t of traffic) if(t.g.visible) a.push({o:t,x:t.g.position.x,z:t.g.position.z,h:t.g.rotation.y}); for(const p of police) if(p.active) a.push({o:p,x:p.pos.x,z:p.pos.z,h:p.h}); return a; }

// ---------- collisions
function circlePush(p,r){ let moved=0;
  for(const s of solids){ if(p.x<s.x0-r||p.x>s.x1+r||p.z<s.z0-r||p.z>s.z1+r) continue; const cx=clamp(p.x,s.x0,s.x1), cz=clamp(p.z,s.z0,s.z1); const dx=p.x-cx, dz=p.z-cz, d=Math.hypot(dx,dz);
    if(d<r){ if(d<1e-4){ const l=p.x-s.x0, rr=s.x1-p.x, u=p.z-s.z0, b=s.z1-p.z, m=Math.min(l,rr,u,b); if(m===l) p.x=s.x0-r; else if(m===rr) p.x=s.x1+r; else if(m===u) p.z=s.z0-r; else p.z=s.z1+r; moved+=m+r; } else { p.x+=dx/d*(r-d); p.z+=dz/d*(r-d); moved+=r-d; } } }
  for(const c of pillars){ const dx=p.x-c.x, dz=p.z-c.z, d=Math.hypot(dx,dz), m=r+c.r; if(d<m&&d>1e-4){ p.x+=dx/d*(m-d); p.z+=dz/d*(m-d); moved+=m-d; } }
  return moved; }
function carCollide(pos,h,self){ const fx=Math.sin(h), fz=Math.cos(h); let tot=0; const others=allCars().filter(c=>c.o!==self);
  for(const o of [1.45,0,-1.45]){ const c={x:pos.x+fx*o,z:pos.z+fz*o}; const bx=c.x, bz=c.z; tot+=circlePush(c,1.02);
    for(const other of others) for(const oo of [1.2,-1.2]){ const ox=other.x+Math.sin(other.h)*oo, oz=other.z+Math.cos(other.h)*oo; const dx=c.x-ox, dz=c.z-oz, d=Math.hypot(dx,dz); if(d<2.05&&d>1e-4){ c.x+=dx/d*(2.05-d); c.z+=dz/d*(2.05-d); tot+=2.05-d; } }
    pos.x+=c.x-bx; pos.z+=c.z-bz; }
  return tot; }
// point vs a car's real rectangle (used for people)
function carLocal(v,x,z){ const fx=Math.sin(v.h), fz=Math.cos(v.h), dx=x-v.pos.x, dz=z-v.pos.z; return {f:dx*fx+dz*fz, s:dx*fz-dz*fx, fx, fz}; }
function pushFromCars(p,r){ for(const c of allCars()){ const v={pos:{x:c.x,z:c.z},h:c.h}; const L=(c.o.type==='van'?5:4.4)/2+r, W=2.05/2+r; const q=carLocal(v,p.x,p.z);
    if(Math.abs(q.f)<L&&Math.abs(q.s)<W){ const pf=L-Math.abs(q.f), ps=W-Math.abs(q.s); if(pf<ps){ const k=Math.sign(q.f)*pf; p.x+=q.fx*k; p.z+=q.fz*k; } else { const k=Math.sign(q.s)*ps; p.x+=q.fz*k; p.z-=q.fx*k; } } } }

// ---------- on foot
const cam={yaw:Math.PI/2,pitch:.32,dist:7,drag:false,manualT:0};
function updatePlayerFoot(dt){
  const f=(K('KeyW')||K('ArrowUp')?1:0)-(K('KeyS')||K('ArrowDown')?1:0), s=(K('KeyD')||K('ArrowRight')?1:0)-(K('KeyA')||K('ArrowLeft')?1:0);
  const run=K('ShiftLeft')||K('ShiftRight'); let sp=0; const yaw=S.inside?Math.PI:cam.yaw;
  if(f||s){ const Fx=Math.sin(yaw), Fz=Math.cos(yaw), Rx=-Fz, Rz=Fx; let dx=Fx*f+Rx*s, dz=Fz*f+Rz*s; const l=Math.hypot(dx,dz); dx/=l; dz/=l;
    sp=run?7.6:4.2; const th=Math.atan2(dx,dz); player.h+=angDiff(th,player.h)*Math.min(1,dt*12);
    player.pos.x+=dx*sp*dt; player.pos.z+=dz*sp*dt; }
  circlePush(player.pos,.38); if(!S.inside){ pushFromCars(player.pos,.38); for(const n of peds){ if(n.state==='dead'||n.state==='ko'||n.state==='fly') continue; const q=n.g.position, dx=player.pos.x-q.x, dz=player.pos.z-q.z, d=Math.hypot(dx,dz); if(d<.72&&d>1e-4){ player.pos.x=q.x+dx/d*.72; player.pos.z=q.z+dz/d*.72; } } }
  const gy=S.inside?0:groundY(player.pos.x,player.pos.z); player.pos.y+=(gy-player.pos.y)*Math.min(1,dt*14);
  player.g.position.copy(player.pos); player.g.rotation.y=player.h; animPerson(player.g,sp,dt,performance.now()/1000);
  if(player.punchCD>0) player.punchCD-=dt;
  if(!S.inside&&sp>0&&f>0&&cam.manualT<=0) cam.yaw+=angDiff(player.h,cam.yaw)*Math.min(1,dt*1.6);
}
function punch(){ if(player.punchCD>0||player.inCar||S.inside) return; player.punchCD=.45; player.g.userData.punchT=.28; SFX.punch();
  const fx=Math.sin(player.h), fz=Math.cos(player.h); let best=null, bd=1.9;
  for(const n of peds){ if(n.state==='dead'||n.state==='fly') continue; const dx=n.g.position.x-player.pos.x, dz=n.g.position.z-player.pos.z, d=Math.hypot(dx,dz); if(d>bd||d<1e-3) continue; if((dx*fx+dz*fz)/d<.35) continue; best=n; bd=d; }
  if(best) hitPed(best,S.has.bat?40:20,fx,fz); }
function hitPed(n,dmg,fx,fz){
  if(n.state==='talk') endTalk(n);
  if(n.state==='ko'){ if(S.has.bat&&!n.gang){ koPed(n,'dead'); if(n.member){ n.member=false; toast(`${n.name} was SDF. Was.`,'bad'); } crime(5,'You killed someone. Every cop in Fixe Beach is coming.'); } return; }
  n.hp-=dmg; n.vel.set(fx*4,0,fz*4); shake=.12;
  if(n.member){ n.trust=Math.max(0,n.trust-30); toast(`You hit ${n.name}. Trust -30.`,'bad'); }
  if(n.hp<=0){ koPed(n,'ko'); onKO(n); } else { n.state='hurt'; n.koT=.35; }
  if(!n.gang){ crime(n.hp<=0?1.2:.5,null); if(!n.member){ n.join=Math.max(0,n.join-30); } }
  if(n.gang&&S.gang.status==='active') for(const g of gang.thugs) if(g.state!=='ko'&&g.state!=='dead'&&dxz(g.g.position,n.g.position)<28){ g.aggroT=25; if(g.state!=='hurt') g.state='chase'; }
  for(const o of peds) if(o!==n&&!o.gang&&!o.member&&(o.state==='walk'||o.state==='idle')&&!o.post&&dxz(o.g.position,n.g.position)<10){ o.state='flee'; o.koT=6; }
}
function onKO(n){
  if(n.kind==='thug'&&S.gang.status==='active'){ S.gang.power=Math.max(0,S.gang.power-14); addXP(6); toast(`${n.name} is down. Motel BS power: <b>${S.gang.power} %</b>`,'bad',3000); if(S.gang.power<=0) gangFall('beaten'); }
  else if(n.kind==='boss'&&S.gang.status==='active'){ S.gang.power=Math.max(0,S.gang.power-25); toast(`Big Duke is down. Motel BS power: <b>${S.gang.power} %</b>`,'bad',3000); if(S.gang.power<=0) gangFall('beaten'); }
  else if(!n.gang&&!n.member&&n.pieces.length) toast(`${n.name} is down. You could take back the piece they bought.`,'',3500);
}
function hurtPlayer(d,src){ if(S.inside||player.busy) return; S.hp-=d; player.hurtT=5; shake=.18; SFX.punch(); if(S.hp<=0) beatenUp(src); }
async function beatenUp(src){ if(player.busy) return; player.busy=true; GAME.busy=true; const lost=S.bag.length; S.bag=[]; S.hp=100;
  await fade(true); if(player.inCar) exitCar(true); for(const g of gang.thugs) if(g.state==='chase'){ g.state='return'; g.aggroT=0; }
  player.pos.set(POI.basement.x+1.2,.22,POI.basement.z); S.wanted=0; advanceTime(120); await fade(false); GAME.busy=false; player.busy=false;
  SFX.bad(); toast(`<b>BEATEN UP</b> by ${src?src.name:'somebody'}. You woke up outside your parents' house. Everything in your bag is gone (${lost}).`,'bad',8000); }
async function busted(){ if(player.busy) return; player.busy=true; GAME.busy=true; for(const pc of police){ pc.active=false; pc.g.visible=false; } S.wanted=0; const lost=S.bag.length; S.bag=[];
  await fade(true); if(player.inCar) exitCar(true); player.pos.set(POI.basement.x+1.2,.22,POI.basement.z); advanceTime(180); await fade(false); GAME.busy=false; player.busy=false;
  SFX.bad(); toast(`<b>BUSTED.</b> Three hours at the station. They kept everything in your bag (${lost}).`,'bad',8000); }

// ---------- driving
function enterCar(v){ player.inCar=true; player.veh=v; player.g.visible=false; SFX.blip(); }
function exitCar(force){ const v=player.veh; if(!v) return; if(!force&&Math.abs(v.speed)>9) return; player.inCar=false; v.speed=0;
  const sx=-Math.cos(v.h), sz=Math.sin(v.h); player.pos.set(v.pos.x+sx*1.9,groundY(v.pos.x,v.pos.z),v.pos.z+sz*1.9); circlePush(player.pos,.4); pushFromCars(player.pos,.4);
  player.h=v.h; player.g.visible=true; player.veh=null; cam.yaw=v.h; }
function updateVehicle(v,dt,drive){
  const up=drive&&(K('KeyW')||K('ArrowUp')), dn=drive&&(K('KeyS')||K('ArrowDown')), lf=drive&&(K('KeyA')||K('ArrowLeft')), rt=drive&&(K('KeyD')||K('ArrowRight')), hb=drive&&K('Space');
  const st=(lf?1:0)-(rt?1:0);
  if(up) v.speed+=(v.speed<0?45:24)*dt; if(dn) v.speed-=(v.speed>0?45:16)*dt;
  if(!up&&!dn){ v.speed-=v.speed*1.1*dt; if(Math.abs(v.speed)<.3) v.speed=0; }
  if(hb) v.speed-=v.speed*1.4*dt;
  v.speed=clamp(v.speed,-14,v.type==='van'?33:41);
  v.steer=lerp(v.steer,st*.6,Math.min(1,dt*8));
  v.h+=v.steer*clamp(v.speed/9,-1,1)*(hb?3.6:2.3)*dt;
  v.pos.x+=Math.sin(v.h)*v.speed*dt; v.pos.z+=Math.cos(v.h)*v.speed*dt;
  const push=carCollide(v.pos,v.h,v); if(push>.03){ if(Math.abs(v.speed)>14&&drive){ shake=.25; SFX.thud(); } v.speed*=Math.max(.35,1-push*.9); }
  v.pos.y+=(groundY(v.pos.x,v.pos.z)-v.pos.y)*Math.min(1,dt*10);
  v.g.position.copy(v.pos); v.g.rotation.y=v.h+v.steer*(hb?.35:.12)*clamp(v.speed/20,-1,1);
  v.g.userData.body.rotation.z=-v.steer*clamp(v.speed/40,-1,1)*.12; v.g.userData.body.rotation.x=-clamp(v.speed,-20,20)*.0;
  v.g.userData.wheels.forEach(w=>w.rotation.x+=v.speed*dt/.46);
  if(drive&&Math.abs(v.speed)>3.5) runOver(v);
}
function runOver(v){ const L=(v.type==='van'?5:4.4)/2+.3, W=2.05/2+.25;
  for(const n of peds){ if(['dead','fly','ko'].includes(n.state)) continue; const p=n.g.position, q=carLocal(v,p.x,p.z); if(Math.abs(q.f)>L||Math.abs(q.s)>W) continue;
    const sp=Math.abs(v.speed), dir=Math.sign(v.speed); n.state='fly'; if(n.state==='talk') endTalk(n);
    n.vel.set(q.fx*sp*.45*dir+R(-1.5,1.5),6+sp*.12,q.fz*sp*.45*dir+R(-1.5,1.5)); n.spin=R(6,10); SFX.thud(); shake=.2; v.speed*=.85;
    if(sp>30&&!n.gang){ n.dead=true; crime(5,'You ran someone over. That\'s murder. Every cop is coming.'); if(n.member){ n.member=false; } } else { n.dead=false; if(!n.gang) crime(1,'Hit and run.'); if(n.member) n.trust=Math.max(0,n.trust-25); if(n.kind==='thug'&&S.gang.status==='active'){ n.hp=0; setTimeout(()=>onKO(n),50); } }
    if(!n.member&&!n.gang) n.join=Math.max(0,n.join-30);
  }
}

// ---------- interaction
let nearNPC=null, curAct=null;
function findInteract(){ if(player.inCar) return null; let best=null, bd=1e9; const P=player.pos;
  for(const it of INTER){ if(!!it.inside!==S.inside) continue; if(it.when&&!it.when()) continue; const d=Math.hypot(it.x-P.x,it.z-P.z); if(d<it.r&&d<bd){ bd=d; best={kind:'inter',it,label:it.label()}; } }
  nearNPC=null; if(!S.inside){ let nd=6;
    for(const n of peds){ if(n.state==='dead'||n.state==='fly') continue; const d=dxz(n.g.position,P);
      if(d<nd&&n.state!=='ko'){ nd=d; nearNPC=n; }
      if(d<2.3&&d<bd+.6){ if(n.state==='ko'){ if(n.pieces.length&&!n.member){ bd=d; best={kind:'take',n,label:`Take back ${itemTag(n.pieces[n.pieces.length-1])} from ${n.name}`}; } continue; } if(['chase','flee','hurt'].includes(n.state)) continue; bd=d; best={kind:'npc',n,label:n.member?`${n.name} (member)`:`Talk to ${n.name}`}; } } }
  return best; }
function interact(){ const a=curAct; if(!a) return; if(a.kind==='inter') a.it.act(); else if(a.kind==='npc') talkTo(a.n); else if(a.kind==='take') takeBack(a.n); }

// ---------- camera
let shake=0;
addEventListener('mousedown',e=>{ if(e.target.id==='gl') cam.drag=true; });
addEventListener('mouseup',()=>cam.drag=false);
addEventListener('mousemove',e=>{ if(!cam.drag||S.inside) return; cam.yaw-=e.movementX*.006; cam.pitch=clamp(cam.pitch+e.movementY*.004,.12,.9); cam.manualT=2.5; });
const camPos=V3(), camLook=V3();
function updateCamera(dt){
  if(cam.manualT>0) cam.manualT-=dt;
  let tx,ty,tz,dist,ht;
  if(S.inside){ camPos.lerp(V3(BX+.5,12.5,BZ+12.5),Math.min(1,dt*6)); camLook.lerp(V3(BX+.4,0,BZ-.4),Math.min(1,dt*6)); camera.position.copy(camPos); camera.lookAt(camLook); return; }
  if(player.inCar){ const v=player.veh; if(cam.manualT<=0) cam.yaw+=angDiff(v.h,cam.yaw)*Math.min(1,dt*3.2); tx=v.pos.x; ty=1.4; tz=v.pos.z; dist=10.5+Math.abs(v.speed)*.06; ht=4.4; }
  else { tx=player.pos.x; ty=player.pos.y+1.75; tz=player.pos.z; dist=cam.dist; ht=0; }
  const pitch=player.inCar?.33:cam.pitch; const h=dist*Math.sin(pitch)+(player.inCar?1.2:.6), back=dist*Math.cos(pitch);
  let want=V3(tx-Math.sin(cam.yaw)*back,ty+h,tz-Math.cos(cam.yaw)*back);
  // don't go inside buildings
  const from=V3(tx,ty,tz); for(let i=1;i<=10;i++){ const k=i/10; const q=from.clone().lerp(want,k); if(insideSolid(q.x,q.y,q.z)){ want=from.clone().lerp(want,Math.max(.25,(i-1.5)/10)); break; } }
  camPos.lerp(want,Math.min(1,dt*(player.inCar?7:9))); camLook.lerp(V3(tx,ty+(player.inCar?.6:0),tz),Math.min(1,dt*14));
  camera.position.copy(camPos); if(shake>0){ shake-=dt; camera.position.x+=R(-.15,.15); camera.position.y+=R(-.1,.1); } camera.lookAt(camLook);
}
function insideSolid(x,y,z){ for(const s of solids) if(x>s.x0-.3&&x<s.x1+.3&&z>s.z0-.3&&z<s.z1+.3&&y<s.h+.6&&s.h>2) return true; return false; }

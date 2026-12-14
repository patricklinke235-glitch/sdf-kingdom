// ===================== 08 GAME : state, player, camera, combat, creature AI, villagers + followers, quest, sewing, junk car, finale
const GAME={state:'title',t:0,playT:0};
const S={hp:100,mat:{cotton:2,fur:0,silk:0},pieces:[],followers:[],mossJoined:false,finale:false,riderDead:false,wear:null,hurtT:0,nightTarget:0,nightK:0,autoNight:true,riderSeen:false};
let HITSTOP=0, SHAKE=0;
// ---------- the player (you start in rags : jute shorts, rope belt, barefoot)
const PLAYER_LOOK={skin:0xd4a07a,hair:0x2a1c12,hairStyle:'messy',beard:'stubble',scar:1,hgt:1,fist:1,eye:'#4a3a2a',build:'muscle',top:'bare',bottom:'rags',botC:0x8a7450,feet:'bare'};
const player={g:makeFolk(PLAYER_LOOK),pos:V3(),h:0,speed:0,rollT:0,rollCD:0,atkCD:0,hitQ:0,dead:false,inCar:false,lastHurt:0};
scene.add(player.g); player.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
// no weapon : you fight with your fists (Patrick, 13 Dec.). A cold light still follows you so the night stays playable
player.g.userData.hold=false;
const BLADE_LIGHT=new THREE.PointLight(0x5ac8ff,0,10,1.6); scene.add(BLADE_LIGHT);
function spawnPlayer(){ player.pos.set(BENCH.x+.6,0,BENCH.z+3.2); player.pos.y=hAt(player.pos.x,player.pos.z); player.h=Math.PI; S.hp=100; player.dead=false; }
spawnPlayer();
// ---------- camera : orbit behind, drag to turn, wheel to zoom
const cam={yaw:Math.PI,pitch:.3,dist:6.4,pos:V3(),look:V3(),dragging:false,moved:0,lastDrag:-9,cine:null};
{ const cv=renderer.domElement; let lx=0,ly=0;
  cv.addEventListener('mousedown',e=>{ cam.dragging=true; cam.moved=0; lx=e.clientX; ly=e.clientY; initAudio(); });
  addEventListener('mousemove',e=>{ if(!cam.dragging) return; const dx=e.clientX-lx, dy=e.clientY-ly; lx=e.clientX; ly=e.clientY; cam.moved+=Math.abs(dx)+Math.abs(dy); cam.yaw-=dx*.0055; cam.pitch=clamp(cam.pitch+dy*.004,-.05,1.1); cam.lastDrag=GAME.t; });
  addEventListener('mouseup',e=>{ if(cam.dragging&&cam.moved<6&&GAME.state==='play'&&e.button===0) attack(); cam.dragging=false; });
  cv.addEventListener('wheel',e=>{ cam.dist=clamp(cam.dist+e.deltaY*.006,3.2,13); },{passive:true}); }
function updateCamera(dt){
  if(cam.cine){ const c=cam.cine; c.t+=dt; const k=smooth(c.t/c.dur); cam.pos.lerpVectors(c.p0,c.p1,k); cam.look.lerpVectors(c.l0,c.l1,k); camera.position.copy(cam.pos); camera.lookAt(cam.look); return; }
  if(GAME.state==='title'){ const a=GAME.t*.045; cam.pos.set(Math.sin(a)*95,58+Math.sin(a*.7)*8,40+Math.cos(a)*95); cam.look.set(0,30,-70); camera.position.copy(cam.pos); camera.lookAt(cam.look); return; }
  const tgt=(player.inCar?CAR.pos:player.pos).clone(); tgt.y+=player.inCar?2:1.55;
  const moving=player.inCar?Math.abs(CAR.speed)>1:player.speed>.5;
  if(moving&&GAME.t-cam.lastDrag>1.6){ const want=player.inCar?CAR.h:player.h; cam.yaw+=angDiff(want,cam.yaw)*Math.min(1,dt*(player.inCar?2.2:1.1)); }
  if(K('ArrowLeft')) cam.yaw+=dt*2; if(K('ArrowRight')) cam.yaw-=dt*2;
  const dist=player.inCar?Math.max(cam.dist,8.5):cam.dist, cp=Math.cos(cam.pitch);
  const want=V3(tgt.x-Math.sin(cam.yaw)*cp*dist,tgt.y+Math.sin(cam.pitch)*dist+.4,tgt.z-Math.cos(cam.yaw)*cp*dist);
  want.y=Math.max(want.y,hAt(want.x,want.z)+.7);
  let occl=false; { const dx=want.x-tgt.x, dy=want.y-tgt.y, dz=want.z-tgt.z, L=Math.hypot(dx,dy,dz); for(let s=.8;s<L;s+=.35){ if(insideSolid(tgt.x+dx*s/L,tgt.y+dy*s/L,tgt.z+dz*s/L)){ const k=Math.max(.9,s-.45)/L; want.set(tgt.x+dx*k,tgt.y+dy*k,tgt.z+dz*k); occl=true; break; } } }
  cam.pos.lerp(want,occl?Math.min(1,dt*30):Math.min(1,dt*9)); cam.look.lerp(tgt,Math.min(1,dt*14));
  camera.position.copy(cam.pos); if(SHAKE>0){ camera.position.x+=RS(-1,1)*SHAKE*.25; camera.position.y+=RS(-1,1)*SHAKE*.25; SHAKE=Math.max(0,SHAKE-dt*3); }
  camera.lookAt(cam.look); }
function cine(p1,l1,dur=2,p0=null,l0=null){ cam.cine={t:0,dur,p0:(p0||camera.position).clone(),l0:(l0||cam.look).clone(),p1,l1}; }
// pick the first camera spot that is not inside / behind a building
function clearShot(look,cands){ for(const c of cands){ let ok=!insideSolid(c.x,c.y,c.z)&&c.y>hAt(c.x,c.z)+.8; const dx=look.x-c.x, dy=look.y-c.y, dz=look.z-c.z, L=Math.hypot(dx,dy,dz); for(let t=.5;ok&&t<L-1;t+=.5){ const x=c.x+dx*t/L, y=c.y+dy*t/L, z=c.z+dz*t/L; if(insideSolid(x,y,z)||y<hAt(x,z)+.2) ok=false; } if(ok) return c; } return cands[cands.length-1]; }
function endCine(){ cam.cine=null; document.body.classList.remove('cine'); }
// ---------- creatures
const CREATURES=[];
const HOUND_HOMES=[[-112,-10],[-128,60],[-170,-40],[-118,92],[-182,40]];
function spawnHound(home){ const g=makeHound(); scene.add(g); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); const c={kind:'hound',g,home:V3(home[0],0,home[1]),pos:V3(home[0]+RS(-4,4),0,home[1]+RS(-4,4)),hp:90,max:90,state:'wander',t:0,cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),bit:false};
  c.pos.y=hAt(c.pos.x,c.pos.z); compactRig(c.g); CREATURES.push(c); return c; }
HOUND_HOMES.forEach(spawnHound);
// ---------- Cinder Imps (packs in Blackwood) + the Bog Brute (the ruined tower on the Moor)
const BEAST_K={imp:{hp:55,h:1.3,chase:5.4,walk:1.7,reach:2.1,wind:.4,strike:.22,dmg:7,cd:1.3,sight:17,rad:.45,poise:0,leash:60,drop:['hide']},
  brute:{hp:340,h:2.8,chase:2.8,walk:1.0,reach:3.4,wind:.8,strike:.3,dmg:24,cd:1.7,sight:20,rad:1.05,poise:70,leash:34,drop:['hide','hide','hide']}};
function spawnBeast(kind,x,z,v){ const K=BEAST_K[kind], g=makeBeast(kind,K.h,v); scene.add(g);
  const c={kind:'beast',bk:kind,K,g,home:V3(x,0,z),pos:V3(x+RS(-3,3),0,z+RS(-3,3)),hp:K.hp,max:K.hp,state:'wander',t:RS(0,3),cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),staggerAcc:0};
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); CREATURES.push(c); return c; }
if(KIT_OK){ for(const [x,z] of [[-96,-46],[-160,86],[-190,-6]]) for(let i=0;i<3;i++) spawnBeast('imp',x+RS(-5,5),z+RS(-5,5),1+i%3); spawnBeast('brute',128,-84,1); }

// the Hollow Rider : skeleton on a spectral horse, the Moor at night
const RIDER=(()=>{ const g=new THREE.Group(); const horse=makeQuad({kind:'horse',h:1.6,mat:ghostMat(0x3ab8ff,1),eye:0x9af0ff}); g.add(horse);
  const sk=makeSkeleton(); sk.position.set(0,.75,-.05); horse.userData.body.add(sk); const su=sk.userData;
  su.legs.forEach((L,i)=>{ L.rotation.set(-1.25,0,(i?-1:1)*.35); L.userData.knee.rotation.x=1.6; }); su.arms[0].rotation.set(-.7,0,.2); su.arms[0].userData.elbow.rotation.x=-.8;
  const sword=makeGreatsword(); sword.rotation.x=Math.PI/2; sword.position.y=-.06; su.hands[1].add(sword);
  scene.add(g); g.visible=false;
  const c={kind:'rider',g,horse,sk,sword,pos:V3(MOORROAD.pts[0].x,0,MOORROAD.pts[0].z),hp:240,max:240,state:'patrol',t:0,cd:0,wp:0,h:0,speed:0,dead:false,seen:false,vis:0,staggerAcc:0,slashed:false};
  compactRig(c.g); CREATURES.push(c); return c; })();
// ---------- Old Moss
const MOSS_G=makeOldMoss(); MOSS_G.position.set(GLADE.x+2.6,hAt(GLADE.x+2.6,GLADE.z+1.2),GLADE.z+1.2); MOSS_G.rotation.y=-1.9; compactRig(MOSS_G); scene.add(MOSS_G); MOSS_G.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
addSolid(MOSS_G.position.x,MOSS_G.position.z,2.6,2.6);
let mossStand=0;
// ---------- villagers
const FOLK=[];
function folkLook(cls){ const female=rnd()<.45, skin=pickS(SKINS), hair=pickS(HAIRS);
  const o={cls,scar:!female&&cls!=='rich'&&rnd()<.22?1:0,skin,hair,female,eye:pickS(['#4a2e1a','#3a2412','#2c4a6e','#3f5f3a']),hairStyle:female?pickS(['long','bun','braid']):pickS(['short','messy','bald','long']),beard:female?null:pickS([null,'stubble','full','long']),age:rnd()<.3?2:0,build:pickS(['avg','avg','thin','big'])};
  if(cls==='poor'){ Object.assign(o,{top:female?'dress':'tunic',topC:pickS([0x5a4a32,0x4a3a2a,0x6a5a44,0x3a3a34]),fab:'twill',ragged:true,bottom:'hose',botC:pickS(LEGS),feet:rnd()<.4?'bare':'boots',short:rnd()<.5,cloak:rnd()<.4?pickS([0x3a3028,0x2a2a2a,0x4a3a2a]):null,hat:rnd()<.3?'hood':null,hatC:0x3a3028}); }
  else if(cls==='mid'){ Object.assign(o,{top:female?'dress':'tunic',topC:pickS(TUNICS),fab:rnd()<.5?'twill':'cotton',bottom:'hose',botC:pickS(LEGS),feet:'boots',hat:rnd()<.35?(female?'coif':'straw'):null,hatC:pickS([0xd8ccb0,0xb89a58])}); }
  else { Object.assign(o,{top:female?'dress':'tunic',topC:pickS(RICH),fab:'cotton',trim:0xc8a040,belt:0x1a1410,bottom:'hose',botC:0x1a1a20,feet:'boots',cloak:pickS(RICH),cloakTorn:false}); }
  return o; }
function spawnFolk(cls,x,z){ const o=folkLook(cls); const g=makeFolk(o); scene.add(g); g.traverse(m=>{ if(m.isMesh) m.castShadow=true; });
  const v={g,cls,o,name:pickS(NAMES),home:V3(x,0,z),pos:V3(x,hAt(x,z),z),tgt:null,h:RS(0,6),speed:0,idle:RS(0,4),follower:false,joined:false,talked:0}; g.position.copy(v.pos); compactRig(g); FOLK.push(v); return v; }
function freeSpot(x0,x1,z0,z1){ for(let t=0;t<60;t++){ const x=RS(x0,x1), z=RS(z0,z1); if(hAt(x,z)<1.4) continue; if(solidAt(x,z,.8)) continue; return [x,z]; } return [x0,z0]; }
for(let i=0;i<13;i++) spawnFolk('poor',...freeSpot(-45,45,78,108));
for(let i=0;i<14;i++) spawnFolk('mid',...freeSpot(-28,28,-8,64));
for(let i=0;i<7;i++) spawnFolk('rich',...freeSpot(-26,26,-118,-30));
// guards at the castle gate
const GUARDS=[]; for(const s of[-1,1]){ const g=makeFolk({skin:pickS(SKINS),hair:0x2a1d14,top:'armor',topC:0x7a7c84,tabard:0x5a1018,bottom:'armor',feet:'armor',hat:'helm',hatC:0x7a7c84,build:'big'});
  const hb=makeHalberd(); hb.position.set(0,-.05,0); g.userData.hands[1].add(hb); g.userData.hold=true; g.userData.arms[1].userData.elbow.rotation.x=-1.4; if(g.userData.hum){ hb.rotation.x=Math.PI/2; hb.position.set(0,-.07,-.5); g.userData.hold=false; g.userData.guard=true; }
  const x=GATE.x+s*3.2, z=GATE.z+3; g.position.set(x,hAt(x,z),z); compactRig(g); scene.add(g); GUARDS.push(g); g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); addSolid(x,z,.8,.8); }
// ---------- the junk car : planks + rust + lantern headlights + a blue engine core
const CAR=(()=>{ const g=new THREE.Group(), body=new THREE.Group(); g.add(body);
  const pl=MAT.plank, mt=MAT.metal;
  const b=(w,h,d,m,x,y,z,rx=0,ry=0,rz=0)=>{ const me=new THREE.Mesh(boxGeo(w,h,d,1.4),m); me.position.set(x,y,z); me.rotation.set(rx,ry,rz); me.castShadow=true; me.receiveShadow=true; body.add(me); return me; };
  b(2.0,.5,4.2,mt,0,.95,0); b(1.9,.7,1.6,pl,0,1.45,-.7); b(2.04,.12,4.3,MAT.beam,0,.72,0); b(1.6,.06,1.2,MAT.iron,0,1.2,1.3,-.15);
  b(.1,.7,1.0,pl,-.95,1.5,.35,0,0,.15); b(.1,.7,1.0,pl,.95,1.5,.35,0,0,-.15); b(1.9,.08,1.8,SM({map:clothTex(0x6a2a24).map,roughness:1}),0,2.25,-.5,.05);
  for(const s of[-1,1]) b(.08,.9,.08,MAT.beam,s*.9,1.85,.25);
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.6,8),new THREE.MeshBasicMaterial({color:new THREE.Color(0x3ab8ff).multiplyScalar(3)})); core.rotation.z=Math.PI/2; core.position.set(0,1.25,-2.15); body.add(core);
  for(let i=0;i<4;i++){ const r=new THREE.Mesh(new THREE.TorusGeometry(.25,.03,4,10),MAT.iron); r.rotation.y=Math.PI/2; r.position.set(-.22+i*.15,1.25,-2.15); body.add(r); }
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,1.3,6),MAT.iron); pipe.position.set(.7,1.9,-1.9); body.add(pipe);
  const hl=[]; for(const s of[-1,1]){ const l=new THREE.Mesh(new THREE.BoxGeometry(.28,.3,.28),MAT.lantern); l.position.set(s*.75,1.25,2.18); body.add(l); hl.push(l); const c=new THREE.Mesh(new THREE.ConeGeometry(.22,.16,4),MAT.iron); c.position.set(s*.75,1.47,2.18); c.rotation.y=Math.PI/4; body.add(c); }
  const wheels=[]; const wg=new THREE.CylinderGeometry(.55,.55,.32,10); wg.rotateZ(Math.PI/2);
  for(const sx of[-1,1]) for(const sz of[-1,1]){ const w=new THREE.Group(); w.position.set(sx*1.12,.55,sz*1.45); body.add(w); const t=new THREE.Mesh(wg,MC(0x1a1612)); t.castShadow=true; w.add(t);
    for(let k=0;k<5;k++){ const sp=new THREE.Mesh(boxGeo(.06,.9,.08,0),MAT.beam); sp.rotation.x=k/5*Math.PI; sp.position.x=sx*.12; w.add(sp); } const hub=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.36,6).rotateZ(Math.PI/2),MAT.iron); w.add(hub); wheels.push(w); }
  const spot=new THREE.SpotLight(0xffc070,0,45,.6,.6,1.4); spot.position.set(0,1.3,2.3); body.add(spot); body.add(spot.target); spot.target.position.set(0,0,14);
  const px=RAGHUT.x+9, pz=RAGHUT.z-3; g.position.set(px,hAt(px,pz),pz); scene.add(g);
  return {g,body,wheels,core,spot,pos:g.position,h:2.6,speed:0}; })();
CAR.g.rotation.y=CAR.h;
// ---------- quest
const QUEST={
  list(){ const has=id=>S.pieces.some(p=>p.id===id), wearing=!!S.wear;
    const L=[
      {t:`Hunt Gloomhounds in Blackwood (${Math.min(2,S.mat.fur+S.pieces.filter(p=>p.id==='mantle'||p.id==='hoodie').length)}/2 fur)`,s:'West of the Low. Their fur has never been worn.',done:S.mat.fur+S.pieces.filter(p=>p.id==='mantle'||p.id==='hoodie').length>=2,id:'hunt'},
      {t:'Sew a Sacred Mantle at your bench',s:'The Rag Hut, down in the Low. [E] at the bench.',done:has('mantle'),id:'mantle'},
      {t:'Offer the mantle to Old Moss',s:'He sits by a fire deep in Blackwood.',done:S.mossJoined,id:'moss'},
      {t:'Sew a Gloomfur Hoodie and wear it',s:'People follow what they want to wear.',done:has('hoodie'),id:'hoodie'},
      {t:`Recruit followers in town (${S.followers.length}/5)`,s:'Walk up to people and press [E].',done:S.followers.length>=5,id:'recruit'},
      {t:'Raise the SDF banner in the square',s:'Bring your followers and Old Moss to the market square.',done:S.finale,id:'banner'},
    ];
    { const felt=Math.min(3,(S.mat.spore||0)+(has('ghood')?3:0));
      L.push({t:'Optional · Find the dwarves of Ironroot Hold (north-east cliffs)',s:'Past the Moor, where the mountain glows orange.',done:S.dw>=1,id:'dw1'});
      if(S.dw>=1){ L.push({t:`Optional · Take Glowcap felt from the goblins (${felt}/3)`,s:'The Glimmerhollow, north of Blackwood. Follow the purple light.',done:felt>=3,id:'dw2'});
        L.push({t:'Optional · Sew a Glowcap Hood for Thane Gorrim',s:'At your bench, with 3 Glowcap felt.',done:has('ghood'),id:'dw3'});
        L.push({t:'Optional · Give the hood to Thane Gorrim',s:'Ironroot Hold. Dwarves who wear SDF forge for SDF.',done:S.dw>=2,id:'dw4'}); } }
    if(S.nightK>.5||S.riderSeen||S.riderDead) L.push({t:'Optional · The Hollow Rider haunts the Moor',s:'East road, only at night. It carries Mythic silk.',done:S.riderDead,id:'rider'});
    let cur=null; for(const g of L){ if(!g.done&&!cur&&g.id!=='rider'){ // hunting can wait if you already have enough to sew
        g.cur=true; cur=g; } }
    if(!cur){ const r=L.find(g=>(g.id==='rider'||g.id[0]==='d'&&g.id[1]==='w')&&!g.done); if(r) r.cur=true; }
    return L; },
  cur(){ return this.list().find(g=>g.cur); },
  at(){ const c=this.cur(); if(!c) return null; const id=c.id;
    if(id==='hunt'){ let best=null,bd=1e9; for(const h of CREATURES) if(h.kind==='hound'&&!h.dead){ const d=dxz(h.pos,player.pos); if(d<bd){ bd=d; best=h; } } return best?best.pos:V3(-120,0,30); }
    if(id==='mantle'||id==='hoodie') return S.mat.fur>=1||id==='hoodie'&&S.mat.fur>=1?BENCH:null;
    if(id==='moss') return MOSS_G.position; if(id==='recruit'){ const f=FOLK.find(v=>!v.joined&&v.cls!=='rich'&&dxz(v.pos,PLAZA)<60); return f?f.pos:V3(PLAZA.x,0,PLAZA.z); }
    if(id==='banner') return POLE; if(id==='rider') return RIDER.pos;
    if(id==='dw1'||id==='dw4') return THANE.pos; if(id==='dw2') return V3(HOLLOW.x,0,HOLLOW.z); if(id==='dw3') return BENCH; return null; } };
// make the hunt step smarter : once you have a fur, the next thing is the bench
const _ql=QUEST.list.bind(QUEST);
QUEST.list=function(){ const L=_ql(); const hunt=L[0], mantle=L[1], hoodie=L[3];
  if(!hunt.done&&S.mat.fur>=1&&!mantle.done){ L.forEach(g=>g.cur=false); mantle.cur=true; }
  else if(!hunt.done&&mantle.done&&S.mossJoined&&S.mat.fur>=1&&!hoodie.done){ L.forEach(g=>g.cur=false); hoodie.cur=true; }
  return L; };
// ---------- damage
function hurtPlayer(n,from){ if(player.dead||player.rollT>0||cam.cine||UI.dlg||UI.sewOpen||GAME.state!=='play') return; if(S.wear&&S.wear.id==='bala') n=Math.round(n*.65); S.hp-=n; S.hurtT=.5; player.lastHurt=GAME.t; player.g.userData.hurtT=.3; SHAKE=Math.max(SHAKE,.9); SFX.hurt(); dmgNum(player.pos.clone().add(V3(0,2,0)),'-'+n,'hurt');
  if(from){ const dx=player.pos.x-from.x, dz=player.pos.z-from.z, l=Math.hypot(dx,dz)||1; player.pos.x+=dx/l*.9; player.pos.z+=dz/l*.9; }
  renderLife(); if(S.hp<=0) die(); }
function die(){ player.dead=true; fade(true); msg('You fall.',2); setTimeout(()=>{ if(player.inCar) exitCar(); spawnPlayer(); renderLife(); fade(false); msg('You wake up in the Low. Rags heal.',3); },1600); }
function attack(){ if(player.dead||player.inCar||UI.dlg||UI.sewOpen||cam.cine) return; if(player.atkCD>0) return; initAudio();
  const u=player.g.userData; u.swingT=u.swingD=.42; player.atkCD=.46; player.hitQ=.2; SFX.punch(); }
function resolveHit(){ const fx=Math.sin(player.h), fz=Math.cos(player.h); let any=false;
  for(const c of CREATURES){ if(c.dead||(c.kind==='rider'&&c.vis<.5)) continue; const dx=c.pos.x-player.pos.x, dz=c.pos.z-player.pos.z, d=Math.hypot(dx,dz); const reach=c.kind==='rider'||c.bk==='brute'?3.3:2.35;
    if(d>reach) continue; if((dx*fx+dz*fz)/(d||1)<Math.cos(1.25)&&d>1.2) continue;
    const crit=Math.random()<.18; let dmg=Math.round(RS(17,25)*(crit?2:1)*(S.wear&&S.wear.r>=5?1.5:1)*(S.knuckles?1.5:1)); c.hp-=dmg; any=true;
    const hp=c.pos.clone(); hp.y+=c.kind==='rider'?2.2:c.kind==='beast'?c.K.h*.6:1.1; sparks(hp,crit?34:20,S.knuckles?0xc070ff:c.kind==='rider'?0x9af0ff:0xffd8a0,crit?9:6); bloodPuff(hp,c.kind==='rider'?0x1a3a5a:c.bk==='imp'?0x3a0806:c.bk==='brute'?0x1a2a08:0x2a1838); dmgNum(hp,crit?dmg+'!':dmg,crit?'crit':'');
    HITSTOP=crit?.11:.065; SHAKE=Math.max(SHAKE,crit?.8:.45); SFX.hit();
    if(c.kind==='hound'){ c.seen=true; const nx=dx/(d||1), nz=dz/(d||1); if(c.state==='lunge'){ c.vel.set(nx*2,0,nz*2); } else { c.hits=(GAME.t-(c.lastHit||0)<2.2?(c.hits||0):0)+1; c.lastHit=GAME.t; c.vel.set(nx*7,0,nz*7); c.state='hurt'; c.t=.28; if(c.hits>=2){ c.hits=0; c.vel.set(nx*14,0,nz*14); c.t=.55; SFX.growl(); } } }
    else if(c.kind==='beast'){ c.seen=true; c.g.userData.hurtT=1; const nx=dx/(d||1), nz=dz/(d||1);
      if(c.bk==='imp'){ if(c.state!=='strike'){ c.state='hurt'; c.t=.3; c.vel.set(nx*8,0,nz*8); } }
      else { c.staggerAcc+=dmg; if(c.staggerAcc>=c.K.poise){ c.staggerAcc=0; c.state='hurt'; c.t=.75; c.vel.set(nx*3,0,nz*3); SFX.growl(); } } }
    else if(c.kind==='goblin'){ c.seen=true; hitGoblin(c,dx,dz,d,dmg); }
    else { c.staggerAcc+=dmg; if(c.staggerAcc>=70){ c.staggerAcc=0; c.state='rear'; c.t=1.8; SFX.shriek(); } }
    if(c.hp<=0) killCreature(c); }
  if(any&&S.knuckles) for(const r of KNUCKLES) r.material.color.setRGB(9,6,12); }
const LOOT=[];
function killCreature(c){ c.dead=true; c.state='dead'; c.t=0; if(c.kind!=='goblin') SFX.howl();
  if(c.kind==='hound'){ c.g.userData.bite=false; dropLoot(c.pos.clone(),'fur'); c.respawn=50; }
  else if(c.kind==='beast'){ c.respawn=c.bk==='brute'?120:60; c.K.drop.forEach((m,i)=>dropLoot(c.pos.clone().add(V3(i?RS(-1.6,1.6):0,0,i?RS(-1.6,1.6):0)),m));
    if(c.bk==='brute'){ burst(c.pos.clone().add(V3(0,1.5,0)),0x8aff4a,140,9,1.6); msg('The Bog Brute goes down. Its hide is thick as a door.',3); } }
  else if(c.kind==='goblin') killGoblin(c);
  else { S.riderDead=true; $('boss').classList.remove('on'); burst(c.pos.clone().add(V3(0,2,0)),0x5ad8ff,220,12,2); SFX.mythic(); msg('The Hollow Rider falls apart.',3); dropLoot(c.pos.clone(),'silk'); } }
// loot : a beam of light you walk into
function dropLoot(p,mat){ p.y=hAt(p.x,p.z); const r=FABRICS[mat].r, col=new THREE.Color(RARITY[r].hex);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.35,.6,14,10,1,true),new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(1.4),transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); beam.position.set(p.x,p.y+7,p.z); scene.add(beam);
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.28,0),new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(2.5)})); gem.position.set(p.x,p.y+1,p.z); scene.add(gem);
  LOOT.push({p,mat,beam,gem,t:0}); burst(p.clone().add(V3(0,1,0)),RARITY[r].hex,60,6,1.2); }
function updateLoot(dt){ for(let i=LOOT.length-1;i>=0;i--){ const L=LOOT[i]; L.t+=dt; L.gem.rotation.y+=dt*2; L.gem.position.y=L.p.y+1+Math.sin(L.t*3)*.15; L.beam.material.opacity=.25+Math.sin(L.t*4)*.08;
  if(Math.random()<dt*14) GLOWP.spawn(L.p.x+RS(-.4,.4),L.p.y+.2,L.p.z+RS(-.4,.4),0,RS(1,3),0,1.2,.12,new THREE.Color(RARITY[FABRICS[L.mat].r].hex).multiplyScalar(2.5),1,0,0,1);
  if(!player.inCar&&dxz(player.pos,L.p)<1.6){ scene.remove(L.beam,L.gem); LOOT.splice(i,1); S.mat[L.mat]=(S.mat[L.mat]||0)+1; const f=FABRICS[L.mat]; toast(f.r,f.n,f.say||''); L.mat==='silk'?SFX.mythic():SFX.loot(); renderInv(); renderGoals(); } } }
// ---------- creature AI
const _v=V3();
function moveCreature(c,dx,dz,speed,dt,rad=.6){ const l=Math.hypot(dx,dz); if(l<1e-4) return; c.pos.x+=dx/l*speed*dt; c.pos.z+=dz/l*speed*dt; collide(c.pos,rad); if(c.kind==='hound'){ c.pos.x=clamp(c.pos.x,-200,-60); c.pos.z=clamp(c.pos.z,-120,112); } c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); }
function updateHound(c,dt,t){
  const g=c.g, u=g.userData; c.t-=dt; c.cd-=dt;
  if(c.dead){ c.respawn-=dt; g.rotation.z=lerp(g.rotation.z,1.45,Math.min(1,dt*6)); if(c.respawn<46&&g.visible){ if(Math.random()<dt*20) dissolve(c.pos.clone(),0x8a5aff,4); g.position.y-=dt*.4; if(c.respawn<42) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>40){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false}); c.pos.set(c.home.x,0,c.home.z); g.rotation.z=0; g.visible=true; } g.position.x=c.pos.x; g.position.z=c.pos.z; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&!player.inCar&&d<18&&GAME.state==='play'&&!cam.cine;
  if(c.state==='hurt'){ c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,.6); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ u.bite=true; u.body.position.y-=.2; if(c.t<=0){ c.state='lunge'; c.t=.3; c.bit=false; c.ldir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } }
  else if(c.state==='lunge'){ moveCreature(c,c.ldir.x,c.ldir.z,12,dt); speed=12; if(!c.bit&&d<1.7){ c.bit=true; hurtPlayer(12,c.pos); } if(c.t<=0){ c.state='recover'; c.t=.55; u.bite=false; c.cd=1.2; } }
  else if(c.state==='recover'){ if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<14)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; SFX.growl(); } if(d>2.4){ moveCreature(c,dx,dz,6.6,dt); speed=6.6; } else { c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); if(c.cd<=0){ c.state='wind'; c.t=.42; } } }
  else { c.state='wander'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-14,14),0,c.home.z+RS(-14,14)); c.t=RS(3,7); } const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1){ moveCreature(c,tx,tz,1.8,dt); speed=1.8; } }
  if(!player.inCar&&d<1.3&&d>0){ player.pos.x+=dx/d*(1.3-d)*.5; player.pos.z+=dz/d*(1.3-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animQuad(g,speed,dt,t); }
function updateBeast(c,dt,t){ const g=c.g, u=g.userData, K=c.K, brute=c.bk==='brute'; c.t-=dt; c.cd-=dt;
  if(c.dead){ c.respawn-=dt; g.rotation.z=lerp(g.rotation.z,1.5,Math.min(1,dt*5)); u.pose='idle';
    if(c.respawn<56&&g.visible){ if(Math.random()<dt*20) dissolve(c.pos.clone().add(V3(0,.6,0)),brute?0x8aff4a:0xff6a2a,4); g.position.y-=dt*.4; if(c.respawn<52) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>45){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false,staggerAcc:0}); c.pos.set(c.home.x,0,c.home.z); c.pos.y=hAt(c.pos.x,c.pos.z); g.rotation.z=0; g.visible=true; }
    g.position.x=c.pos.x; g.position.z=c.pos.z; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&!player.inCar&&d<K.sight&&GAME.state==='play'&&!cam.cine&&dxz(player.pos,c.home)<K.leash;
  if(c.state==='hurt'){ u.pose='idle'; c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,K.rad); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ u.pose='wind'; c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*(brute?2.5:8)); if(c.t<=0){ c.state='strike'; c.t=K.strike; c.hit=false; u.pose='strike'; brute?SFX.growl():SFX.slash(); } }
  else if(c.state==='strike'){ u.pose='strike'; if(!brute) moveCreature(c,Math.sin(c.h),Math.cos(c.h),6,dt,K.rad);
    if(!c.hit&&c.t<K.strike*.55){ c.hit=true; const fx=Math.sin(c.h), fz=Math.cos(c.h), front=(dx*fx+dz*fz)/(d||1)>.3;
      if(d<K.reach&&front){ hurtPlayer(K.dmg,c.pos); if(brute&&d>.1){ player.pos.x+=dx/d*1.8; player.pos.z+=dz/d*1.8; } }
      if(brute){ const p=c.pos.clone().add(V3(fx*2.5,.15,fz*2.5)); p.y=hAt(p.x,p.z)+.15; SHAKE=Math.max(SHAKE,dxz(player.pos,p)<14?1:.3);
        for(let i=0;i<26;i++) SMOKEP.spawn(p.x+RS(-.6,.6),p.y,p.z+RS(-.6,.6),RS(-3.5,3.5),RS(.5,2.5),RS(-3.5,3.5),.9+Math.random()*.7,1,new THREE.Color(0x4a3a2a),.85,3,1.4,.9); sparks(p,16,0xffa040,5); } }
    if(c.t<=0){ c.state='recover'; c.t=brute?.95:.45; c.cd=K.cd+RS(0,.7); u.pose='idle'; } }
  else if(c.state==='recover'){ u.pose='idle'; if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<K.sight*.8)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; SFX.growl(); if(brute&&!S.bruteSeen){ S.bruteSeen=true; msg('Something huge wakes up in the ruins.',3); } }
    u.pose='idle'; if(d>K.reach*.75){ moveCreature(c,dx,dz,K.chase,dt,K.rad); speed=K.chase; } else { c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*6); if(c.cd<=0){ c.state='wind'; c.t=K.wind; } } }
  else { c.state='wander'; u.pose='idle'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-10,10),0,c.home.z+RS(-10,10)); c.t=RS(4,9); }
    const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1&&c.t<6){ moveCreature(c,tx,tz,K.walk,dt,K.rad); speed=K.walk; } }
  const pr=K.rad+.5; if(!player.inCar&&d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animBeast(g,speed,dt,t); }
function updateRider(c,dt,t){
  const want=(S.nightK>.55&&!c.dead)?1:0; c.vis=lerp(c.vis,want,Math.min(1,dt*.8)); c.g.visible=c.vis>.02||c.dead&&c.t<3;
  for(const m of GHOSTS) m.uniforms.k.value=c.dead?Math.max(0,1-c.t):c.vis;
  if(c.dead){ c.t+=dt; c.sk.rotation.z=Math.min(1.5,c.t*2); c.sk.position.y=Math.max(-1,.75-c.t*1.2); if(c.t>3) c.g.visible=false; return; }
  if(c.vis<.05){ return; }
  if(!S.riderSeen&&c.vis>.5){ S.riderSeen=true; msg('A cold wind crosses the Moor…',3); renderGoals(); }
  c.t-=dt; c.cd-=dt; const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); const su=c.sk.userData;
  const engaged=!player.dead&&!player.inCar&&d<30&&GAME.state==='play'&&!cam.cine; let target=null, sp=5.5;
  if(c.state==='rear'){ sp=0; c.horse.userData.body.rotation.x=-.55*Math.sin(Math.min(1,(1.8-c.t)/1.8)*Math.PI); if(c.t<=0){ c.state='charge'; c.horse.userData.body.rotation.x=0; } }
  else if(engaged){ if(!c.seen){ c.seen=true; SFX.shriek(); } $('boss').classList.add('on');
    if(c.state==='pass'){ sp=12; target=c.passTo; if(c.t<=0||dxz(c.pos,c.passTo)<2){ c.state='charge'; } }
    else { c.state='charge'; sp=12.5; target=player.pos; if(d<4.2&&!c.slashed){ c.slashed=true; su.swingT=su.swingD=.5; SFX.slash(); setTimeout(()=>{ if(!c.dead&&dxz(c.pos,player.pos)<3.6) hurtPlayer(20,c.pos); },160);
        c.state='pass'; c.t=1.3; c.passTo=V3(c.pos.x+dx/(d||1)*16,0,c.pos.z+dz/(d||1)*16); } if(d>6) c.slashed=false; } }
  else { $('boss').classList.toggle('on',false); c.state='patrol'; const P=MOORROAD.pts; let wp=P[c.wp]; if(dxz(c.pos,wp)<2.5){ c.wp=(c.wp+3)%P.length; wp=P[c.wp]; } target=wp; sp=5.5; }
  if(target){ const tx=target.x-c.pos.x, tz=target.z-c.pos.z; c.h+=angDiff(Math.atan2(tx,tz),c.h)*Math.min(1,dt*(c.state==='pass'?1.2:3)); }
  c.speed=lerp(c.speed,sp,Math.min(1,dt*2)); c.pos.x+=Math.sin(c.h)*c.speed*dt; c.pos.z+=Math.cos(c.h)*c.speed*dt; collide(c.pos,1.0);
  c.pos.x=clamp(c.pos.x,0,185); c.pos.z=clamp(c.pos.z,-125,10);
  c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.rotation.y=c.h; animQuad(c.horse,c.speed,dt,t);
  if(su.swingT>0){ su.swingT-=dt; const p=1-su.swingT/su.swingD; su.arms[1].rotation.x=-2.4*Math.sin(Math.min(1,p*2)*Math.PI*.5)+(p>.5?(p-.5)*4:0); su.arms[1].rotation.z=p>.5?-.6:.4; } else { su.arms[1].rotation.x=-.9; su.arms[1].rotation.z=.25; }
  if(su.cloak) su.cloak.rotation.x=.3+c.speed*.06+Math.sin(t*5)*.05;
  if(Math.random()<dt*30*c.vis) GLOWP.spawn(c.pos.x+RS(-.6,.6),c.pos.y+RS(.5,2.4),c.pos.z+RS(-.6,.6),RS(-.3,.3),RS(.2,1),RS(-.3,.3),RS(.6,1.2),RS(.15,.3),COL(0x3ab8ff).multiplyScalar(1.6),.8,-.2,.2,.97);
  $('boss').querySelector('i').style.width=Math.max(0,c.hp/c.max*100)+'%'; }
// ---------- villagers + followers
function updateFolk(v,dt,t){ const g=v.g; let speed=0;
  if(S.finale&&v.joined&&v.slot){ const tx=v.slot.x-v.pos.x, tz=v.slot.z-v.pos.z, d=Math.hypot(tx,tz); if(d>.4){ speed=Math.min(3.2,d*2); v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*6); } else v.h+=angDiff(Math.atan2(POLE.x-v.pos.x,POLE.z-v.pos.z),v.h)*Math.min(1,dt*3); }
  else if(v.follower){ const i=S.followers.indexOf(v); const back=2.2+Math.floor(i/2)*1.6, side=(i%2?1:-1)*1.2; const fx=Math.sin(player.h), fz=Math.cos(player.h);
    const ref=player.inCar?CAR.pos:player.pos; const tx=ref.x-fx*back+fz*side-v.pos.x, tz=ref.z-fz*back-fx*side-v.pos.z, d=Math.hypot(tx,tz);
    if(d>.6){ speed=Math.min(d>8?8.5:player.speed>5?7.5:4.6,d*2.2); v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*7); }
    if(d>40){ v.pos.set(ref.x-fx*3+RS(-1,1),0,ref.z-fz*3+RS(-1,1)); } }
  else { v.idle-=dt; if(UI.dlg&&UI.dlg.v===v){ v.h+=angDiff(Math.atan2(player.pos.x-v.pos.x,player.pos.z-v.pos.z),v.h)*Math.min(1,dt*5); }
    else if(v.idle<=0){ if(!v.tgt){ for(let k=0;k<6;k++){ const x=v.home.x+RS(-10,10), z=v.home.z+RS(-10,10); if(hAt(x,z)>1.4&&!solidAt(x,z,.5)){ v.tgt=V3(x,0,z); break; } } v.stuck=0; if(!v.tgt) v.idle=RS(1,3); }
      if(v.tgt){ const tx=v.tgt.x-v.pos.x, tz=v.tgt.z-v.pos.z, d=Math.hypot(tx,tz); if(d<.5){ v.tgt=null; v.idle=RS(2,7); } else { speed=1.35; const ox=v.pos.x, oz=v.pos.z; v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*5);
          collide(v.pos,.35); if(Math.hypot(v.pos.x-ox,v.pos.z-oz)<speed*dt*.3){ v.stuck+=dt; if(v.stuck>1){ v.tgt=null; v.idle=RS(.5,2); } } } } } }
  if(v.follower||S.finale) collide(v.pos,.35);
  const pd=dxz(v.pos,player.pos); if(pd<.75&&!player.inCar&&pd>0){ v.pos.x+=(v.pos.x-player.pos.x)/pd*(.75-pd); v.pos.z+=(v.pos.z-player.pos.z)/pd*(.75-pd); }
  v.pos.y=hAt(v.pos.x,v.pos.z); g.position.copy(v.pos); g.rotation.y=v.h; v.speed=speed; const cd=dxz(v.pos,camera.position); farFolk(g,cd); const lod=cd>24&&!cam.cine; setLOD(g,lod); if(!lod||g.userData.hum) animFolk(g,speed,dt,t); else if(g.userData.far) g.userData.far.position.y=Math.abs(Math.sin(t*7+g.userData.phase))*.05*Math.min(1,speed); }
// far people : no shadow past 28 m, hidden past 110 m (the fog eats them anyway)
function farFolk(g,d){ const u=g.userData; g.visible=d<90; const sh=d<28; if(u.sh!==sh){ u.sh=sh; g.traverse(o=>{ if(o.isMesh) o.castShadow=sh; }); } }
const PITCH_NO=['Nice rags. Everyone in the Low wears rags.','You want me to follow… a man in burlap shorts?','Come back wearing something worth following.','The Lord says new things are dangerous. Go away.'];
const PITCH_YES=['That fur… it\'s warm. Where do I sign?','Nobody wears that. That\'s why I want it.','SDF? Never heard of it. Perfect.','My whole life in grey wool. Take me with you.','Is it true you hunted it yourself?'];
function pitch(v){ if(v.joined){ say(v.name,[pickS(['For SDF.','Where we going, boss?','The square. I know.'])]); return; }
  if(v.cls==='rich'){ say(v.name,['The High Street does not follow. The High Street is followed.','(Maybe when SDF owns the square.)']); return; }
  if(!S.wear){ say(v.name,[pick(PITCH_NO)]); return; }
  say(v.name,[pick(PITCH_YES),'<i>'+v.name+' joins SDF.</i>'],()=>{ v.joined=true; const tq=newPiece('tuque',['flannel'],2,'Cult Tuque'); PIECE_NO--; buildHat(v.g.userData.hat,'tuque',null,tq,v.g.userData); dropImpostor(v.g);
    if(S.followers.length<5){ v.follower=true; S.followers.push(v); } SFX.good(); burst(v.pos.clone().add(V3(0,1.9,0)),0xefe9df,40,4,1); renderLife(); renderGoals();
    if(S.followers.length===5) msg('Five followers. Take them to the square.',3.2); }); UI.dlg.v=v; }
// ---------- sewing at the bench
function openSew(){ UI.sewOpen=true; $('sew').classList.add('on'); renderSew(); }
function closeSew(){ UI.sewOpen=false; $('sew').classList.remove('on'); }
function canSew(r){ return Object.entries(r.need).every(([k,n])=>(S.mat[k]||0)>=n); }
function renderSew(){ $('rec').innerHTML=RECIPES.map((r,i)=>{ const ok=canSew(r), made=S.pieces.some(p=>p.id===r.id); return `<div class="rc ${ok&&!made?'':'no'}" data-i="${i}"><kbd class="k">${i+1}</kbd><div class="r" style="color:${RARITY[r.r].c}">${RARITY[r.r].n.toUpperCase()}</div><div class="t">${r.n}</div><div class="d">${r.d}</div><div class="need">${made?'SEWN':Object.entries(r.need).map(([k,n])=>`${FABRICS[k].n} ×${n} <span style="opacity:.6">(you have ${S.mat[k]||0})</span>`).join(' · ')}</div></div>`; }).join('');
  $('rec').querySelectorAll('.rc').forEach(el=>el.onclick=()=>sew(+el.dataset.i)); }
function sew(i){ const r=RECIPES[i]; if(!r||!canSew(r)||S.pieces.some(p=>p.id===r.id)){ SFX.blip(); return; } for(const [k,n] of Object.entries(r.need)) S.mat[k]-=n; closeSew();
  fade(true); let n=0; const iv=setInterval(()=>{ SFX.sew(); if(++n>14) clearInterval(iv); },90);
  setTimeout(()=>{ const p=newPiece(r.pat,r.fab,r.r,r.n); p.id=r.id; S.pieces.push(p); fade(false); toast(r.r,`<span class="no">SDF N°${String(p.no).padStart(3,'0')}</span>${r.n}`,r.id==='ghood'?'Made for a Thane. Ironroot will know the name.':r.forCreature?'Sacred. Made for something that is not a person.':'Unique. Numbered. Yours.'); SFX.loot();
    if(!r.forCreature){ wearPiece(player.g,p); S.wear=p; player.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); }
    renderInv(); renderGoals(); },1500); }
// ---------- Old Moss
function talkMoss(){ const mantle=S.pieces.find(p=>p.id==='mantle'&&!p.given);
  if(S.mossJoined){ say('Old Moss',[pickS(['The square, little sewer. I will be there.','Warm. Warmer than moss.','Your Lord never gave me anything. Not once.'])]); return; }
  if(!mantle){ say('Old Moss',['Hhhmmm. A small one, in rags.','Three hundred winters I have sat by this fire. Nobody ever made me a thing to wear.','Bring me something sacred, and I will walk where you walk.']); return; }
  document.body.classList.add('cine'); const mp=MOSS_G.position; { const ry=MOSS_G.rotation.y, c=Math.cos(ry), sn=Math.sin(ry), L=V3(mp.x,mp.y+2.4,mp.z); const at=(f,side,h)=>V3(mp.x+sn*f+c*side,mp.y+h,mp.z+c*f-sn*side); cine(at(6.5,-2.4,3),L,1.6); }
  say('Old Moss',['…','You made this. For me.','<i>You put the Sacred Mantle on Old Moss.</i>'],()=>{ mantle.given=true; mossMantle(MOSS_G); MOSS_G.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); mossStand=.001; SFX.growl(); setTimeout(()=>{ SFX.howl(); burst(mp.clone().add(V3(0,3,0)),0xa55cff,160,8,1.8); cine(V3(mp.x+Math.sin(MOSS_G.rotation.y)*10,mp.y+5,mp.z+Math.cos(MOSS_G.rotation.y)*10),V3(mp.x,mp.y+3.4,mp.z),2); },600);
    setTimeout(()=>say('Old Moss',['I wear SDF now.','The little ones in town will see. Go. Bring them to the square — I will be there when you raise your banner.'],()=>{ S.mossJoined=true; endCine(); toast(4,'Old Moss joined SDF','Your first sacred follower.'); SFX.fanfare(); renderInv(); renderGoals(); }),2800); }); }
// ---------- the finale
function raiseBanner(){ S.finale=true; document.body.classList.add('cine'); closeSew(); renderGoals();
  // Old Moss walks out of the woods (well… appears) next to the pole; followers stand around
  const mx=POLE.x-4.5, mz=POLE.z-3.5; MOSS_G.position.set(mx,hAt(mx,mz),mz); MOSS_G.rotation.y=Math.atan2(POLE.x-mx,POLE.z-mz); sitMoss(MOSS_G,0);
  S.followers.forEach((v,i)=>{ const a=-1.2+i/(S.followers.length-1||1)*2.4+Math.PI; v.slot=V3(POLE.x+Math.sin(a)*6,0,POLE.z+Math.cos(a)*6); });
  FOLK.filter(v=>v.joined&&!v.follower).forEach((v,i)=>{ const a=-1.6+i*.5; v.slot=V3(POLE.x+Math.sin(a)*9,0,POLE.z+Math.cos(a)*9); });
  // everyone who joined steps out of the crowd, a few metres from their spot
  FOLK.filter(v=>v.slot).forEach(v=>{ const a=Math.atan2(v.slot.x-POLE.x,v.slot.z-POLE.z); v.pos.set(v.slot.x+Math.sin(a)*4+RS(-1,1),0,v.slot.z+Math.cos(a)*4+RS(-1,1)); v.pos.y=hAt(v.pos.x,v.pos.z); });
  if(player.inCar) exitCar(); player.pos.set(POLE.x+2,0,POLE.z+2.2); player.h=Math.atan2(POLE.x-player.pos.x,POLE.z-player.pos.z);
  S.nightTarget=1; const P=POLE;
  { const L=V3(P.x,P.y+4.5,P.z); cine(clearShot(L,[V3(P.x+3,P.y+5,P.z+15),V3(P.x-3,P.y+5,P.z+15),V3(P.x+10,P.y+6,P.z+8),V3(P.x-10,P.y+6,P.z+8),V3(P.x+2,P.y+5,P.z-14),V3(P.x,P.y+14,P.z+10)]),L,2.2); }
  const fl=POLE_FLAG; let k=0; const down=setInterval(()=>{ k+=.04; fl.position.y=P.y+7.4-k*5.4; if(k>=1){ clearInterval(down); fl.material.map=bannerTex(true).map; fl.material.needsUpdate=true; SFX.good();
    let u=0; const up=setInterval(()=>{ u+=.02; fl.position.y=P.y+2+u*5.4; if(u>=1){ clearInterval(up); finaleBurst(); } },30); } },30);
  SFX.engine(); }
function finaleBurst(){ const P=POLE; SFX.fanfare(); msg('<span style="font-size:40px;letter-spacing:.3em">SDF</span>',3);
  BANNERS.forEach(b=>{ b.material.map=bannerTex(true).map; b.material.needsUpdate=true; });
  const ns=sign('SDF KINGDOM',3.2,.9,{bg:'#1e1c1a',fg:'#efe9df',font:'Tinos,"Times New Roman",serif',stretch:1.2}); for(const m of[TOWN_SIGN,TOWN_SIGN.userData.back]){ m.material=ns.material; }
  let n=0; const fw=setInterval(()=>{ const c=pickS([0xff4a4a,0xffcf5a,0x5ad8ff,0xa55cff,0xefe9df,0x4fff8a]); burst(V3(P.x+RS(-22,22),P.y+RS(16,26),P.z+RS(-34,-8)),c,220,RS(9,14),2.2); beep(RS(200,500),.4,'sine',.03,0,.3); noiseBurst(.3,.08,300,.15); if(++n>26) clearInterval(fw); },320);
  setTimeout(()=>{ const L=V3(P.x,P.y+9,P.z-20); cine(clearShot(L,[V3(P.x+4,P.y+2.6,P.z+14),V3(P.x-4,P.y+2.6,P.z+14),V3(P.x+2,P.y+3.5,P.z+9),V3(P.x,P.y+8,P.z+8)]),L,3); },2600);
  setTimeout(()=>cine(V3(P.x+4,P.y+34,P.z+30),V3(CASTLE.x,50,CASTLE.z+20),4.5),6200);
  setTimeout(()=>{ $('endtxt').innerHTML=`Dunmere is <b>SDF Kingdom</b> now. ${S.followers.length} followers, Old Moss, and a banner nobody can take down.<br><br>Up the hill, behind the blue gate, the Lord has heard your name.<br><i>— end of the mini demo —</i>`; $('end').classList.add('on'); },11500); }
// ---------- car
function enterCar(){ player.inCar=true; player.g.visible=false; SFX.engine(); msg('The junk car coughs awake.',1.6); }
function exitCar(){ player.inCar=false; player.g.visible=true; const s=CAR.h+Math.PI/2; player.pos.set(CAR.pos.x+Math.sin(s)*2,0,CAR.pos.z+Math.cos(s)*2); collide(player.pos,.4); player.pos.y=hAt(player.pos.x,player.pos.z); CAR.speed=0; }
function updateCar(dt){ const c=CAR; if(player.inCar){ const acc=(K('KeyW')||K('ArrowUp')?1:0)-(K('KeyS')||K('ArrowDown')?1:0), st=(K('KeyA')?1:0)-(K('KeyD')?1:0);
    c.speed+=acc*dt*(acc*c.speed<0?20:9); if(!acc) c.speed*=Math.pow(.35,dt); c.speed=clamp(c.speed,-6,17); c.h+=st*dt*clamp(c.speed/6,-1,1)*1.5;
    const ox=c.pos.x, oz=c.pos.z; c.pos.x+=Math.sin(c.h)*c.speed*dt; c.pos.z+=Math.cos(c.h)*c.speed*dt; const p={x:c.pos.x,z:c.pos.z}; if(collide(p,1.4)){ if(Math.abs(c.speed)>8){ SHAKE=.6; noiseBurst(.2,.2,200); } c.speed*=.4; } c.pos.x=p.x; c.pos.z=p.z;
    if(hAt(c.pos.x,c.pos.z)<.4){ c.pos.x=ox; c.pos.z=oz; c.speed=0; } player.pos.copy(c.pos); player.h=c.h;
    if(Math.random()<dt*Math.abs(c.speed)*.8) SMOKEP.spawn(c.pos.x-Math.sin(c.h)*1.9+Math.cos(c.h)*.7,c.pos.y+2.6,c.pos.z-Math.cos(c.h)*1.9-Math.sin(c.h)*.7,RS(-.2,.2),1,RS(-.2,.2),2,.6,COL(0x4a4450),.4,-.1,1,.99); }
  const fy=hAt(c.pos.x+Math.sin(c.h)*1.6,c.pos.z+Math.cos(c.h)*1.6), by=hAt(c.pos.x-Math.sin(c.h)*1.6,c.pos.z-Math.cos(c.h)*1.6), ly=hAt(c.pos.x+Math.cos(c.h)*1,c.pos.z-Math.sin(c.h)*1), ry=hAt(c.pos.x-Math.cos(c.h)*1,c.pos.z+Math.sin(c.h)*1);
  c.pos.y=(fy+by+ly+ry)/4; c.g.rotation.set(0,c.h,0); c.body.rotation.x=-Math.atan2(fy-by,3.2); c.body.rotation.z=Math.atan2(ly-ry,2)*-1; c.body.position.y=Math.sin(GAME.t*30)*Math.min(.03,Math.abs(c.speed)*.003);
  for(const w of c.wheels) w.rotation.x+=c.speed*dt/.55; c.core.material.color.set(0x3ab8ff).multiplyScalar(2+Math.abs(c.speed)*.25+Math.sin(GAME.t*8)*.4); c.spot.intensity=player.inCar?40*S.nightK+10:0; }
// ---------- interaction (E)
function interactions(){ const L=[]; const near=(p,r)=>dxz(p,player.pos)<r;
  if(player.inCar) return L;
  if(near(BENCH,2.4)) L.push({d:dxz(BENCH,player.pos),label:'Sew at your bench',act:openSew});
  if(near(MOSS_G.position,4.6)&&!S.finale) L.push({d:dxz(MOSS_G.position,player.pos)-1.5,label:S.pieces.some(p=>p.id==='mantle'&&!p.given)?'Offer the Sacred Mantle':'Talk to Old Moss',act:talkMoss});
  if(near(POLE,3.2)&&!S.finale) L.push({d:dxz(POLE,player.pos),label:S.mossJoined&&S.followers.length>=5?'Raise the SDF banner':'The old lord\'s banner',act:()=>S.mossJoined&&S.followers.length>=5?raiseBanner():say('You',[`Not yet. ${S.mossJoined?'':'Old Moss isn\'t with you. '}${S.followers.length<5?`${5-S.followers.length} more followers.`:''}`])});
  if(near(CAR.pos,3.2)) L.push({d:dxz(CAR.pos,player.pos)+.5,label:'Drive the junk car',key:'F',act:enterCar});
  for(const g of GUARDS) if(near(g.position,2.6)) L.push({d:dxz(g.position,player.pos),label:'Talk to the guard',act:()=>say('Gate guard',S.finale?['…The Lord has heard of you, rag-sewer.','He will send for you. Pray he doesn\'t.']:['The Lord of Dunmere receives no one.','Least of all a rag-sewer in burlap. Move along.'])});
  for(const v of FOLK) if(!v.follower&&near(v.pos,2.1)) L.push({d:dxz(v.pos,player.pos),label:v.joined?`Talk to ${v.name}`:`Talk to ${v.name}`,act:()=>pitch(v)});
  for(const o of INTERACT) if(near(o.pos,o.r)) L.push({d:dxz(o.pos,player.pos),label:o.label(),act:o.act});
  L.sort((a,b)=>a.d-b.d); return L; }
let CUR_I=null;
function onKey(code){ initAudio();
  if(GAME.state==='cards') return;
  if(code==='KeyT'){ S.nightTarget=S.nightTarget>.5?0:1; S.autoNight=false; msg(S.nightTarget?'Night falls…':'Back to mauve dusk.',1.4); return; }
  if(GAME.state!=='play') return;
  if(UI.dlg){ if(code==='KeyE'||code==='Space'||code==='Enter') nextLine(); return; }
  if(UI.sewOpen){ if(code==='Escape'||code==='KeyE') closeSew(); if(code==='Digit1') sew(0); if(code==='Digit2') sew(1); if(code==='Digit3') sew(2); if(code==='Digit4') sew(3); if(code==='Digit5') sew(4); return; }
  if(cam.cine) return;
  if(code==='KeyF'){ if(player.inCar) exitCar(); else if(dxz(CAR.pos,player.pos)<3.4) enterCar(); return; }
  if(code==='KeyE'&&CUR_I){ CUR_I.act(); return; }
  if(code==='Space') attack();
  if(code==='KeyQ'&&player.rollCD<=0&&!player.inCar){ player.rollT=.42; player.rollCD=.8; noiseBurst(.15,.08,600); }
}
// ---------- player update
function updatePlayer(dt,t){ const u=player.g.userData;
  player.atkCD-=dt; player.rollCD-=dt; if(player.hitQ>0){ player.hitQ-=dt; if(player.hitQ<=0) resolveHit(); }
  if(player.inCar||player.dead){ player.speed=0; return; }
  let ix=0,iz=0; const busy=UI.dlg||UI.sewOpen||cam.cine||GAME.state!=='play';
  if(!busy){ if(K('KeyW')||K('ArrowUp')) iz+=1; if(K('KeyS')||K('ArrowDown')) iz-=1; if(K('KeyA')) ix+=1; if(K('KeyD')) ix-=1; }
  const fy=Math.sin(cam.yaw), fz=Math.cos(cam.yaw); let mx=fy*iz+fz*ix, mz=fz*iz-fy*ix; const ml=Math.hypot(mx,mz);
  let speed=0;
  if(player.rollT>0){ player.rollT-=dt; speed=11.5; mx=Math.sin(player.h); mz=Math.cos(player.h); if(!u.hum) u.body.rotation.x=(1-player.rollT/.42)*Math.PI*2; }
  else if(ml>0){ mx/=ml; mz/=ml; speed=K('ShiftLeft')||K('ShiftRight')?8.2:4.6; if(u.swingT>0) speed*=.45; player.h+=angDiff(Math.atan2(mx,mz),player.h)*Math.min(1,dt*12); }
  player.speed=lerp(player.speed,speed,Math.min(1,dt*10));
  if(player.speed>.01){ const l=Math.hypot(mx,mz)||1; const ox=player.pos.x, oz=player.pos.z; player.pos.x+=mx/l*player.speed*dt; player.pos.z+=mz/l*player.speed*dt; collide(player.pos,.38);
    if(hAt(player.pos.x,player.pos.z)<-.35){ player.pos.x=ox; player.pos.z=oz; } }
  player.pos.x=clamp(player.pos.x,WX0+8,WX1-8); player.pos.z=clamp(player.pos.z,WZ0+8,WZ1-8);
  player.pos.y=Math.max(hAt(player.pos.x,player.pos.z),-.35); player.g.position.copy(player.pos); player.g.rotation.y=player.h;
  u.rollT=player.rollT; animFolk(player.g,player.rollT>0?0:player.speed,dt,t); if(player.rollT>0&&!u.hum){ u.body.rotation.x=(1-player.rollT/.42)*Math.PI*2; u.body.position.y=.35*Math.sin((1-player.rollT/.42)*Math.PI); }
  if(GAME.t-player.lastHurt>6&&S.hp<100){ S.hp=Math.min(100,S.hp+dt*8); renderLife(); }
  // the rune knuckles hum (after the dwarves forge them)
  if(S.knuckles&&Math.random()<dt*10){ const p=new THREE.Vector3(); u.hands[Math.random()<.5?0:1].getWorldPosition(p); GLOWP.spawn(p.x,p.y,p.z,RS(-.2,.2),RS(.1,.5),RS(-.2,.2),.4,.06,COL(0xc070ff).multiplyScalar(2),1,0,0,1); }
}

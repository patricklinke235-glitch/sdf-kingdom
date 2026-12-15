// ===================== 08 GAME : state, the player object, creatures + their AI, villagers + followers, quest, sewing, finale
// (the hero's controller, the combat, the lock-on and the camera are in 10_combat.js)
const GAME={state:'title',t:0,playT:0};
const S={hp:100,mat:{cotton:2,fur:0,silk:0,oldfur:0,ember:0},st:freshSt(),pieces:[],followers:[],mossJoined:false,finale:false,riderDead:false,wear:null,hurtT:0,nightTarget:0,nightK:0,autoNight:true,riderSeen:false,money:50};   // money : the hero arrives with 50 $ (design document, 00.1)
let HITSTOP=0, SHAKE=0;
// ---------- the player (you start in rags : jute shorts, rope belt, barefoot)
const PLAYER_LOOK={skin:0xd4a07a,hair:0x2a1c12,hairStyle:'messy',beard:'stubble',scar:1,hgt:1,fist:1,eye:'#4a3a2a',build:'muscle',top:'bare',bottom:'rags',botC:0x8a7450,feet:'bare',mortal:true};
const player={g:makeFolk(PLAYER_LOOK),pos:V3(),h:0,speed:0,dead:false,lastHurt:0};
scene.add(player.g); player.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
// no weapon : you fight with your fists (Patrick, 13 Dec.). A cold light still follows you so the night stays playable
player.g.userData.hold=false;
const BLADE_LIGHT=new THREE.PointLight(0x5ac8ff,0,10,1.6); scene.add(BLADE_LIGHT);
function spawnPlayer(){ const sp=caveAt(0,5); player.pos.set(sp.x,0,sp.z); player.pos.y=hAt(player.pos.x,player.pos.z); player.h=CAVE.ry; S.hp=STATS_READY?heroMaxHp():100; player.dead=false; }   // in your cave, facing the mouth (step 4)
spawnPlayer();
// ---------- camera : the state lives here, the camera itself (orbit, lock-on) is in 10_combat.js
const cam={yaw:Math.PI,pitch:.3,dist:6.4,pos:V3(),look:V3(),dragging:false,moved:0,lastDrag:-9,cine:null};
function cine(p1,l1,dur=2,p0=null,l0=null){ cam.cine={t:0,dur,p0:(p0||camera.position).clone(),l0:(l0||cam.look).clone(),p1,l1}; }
// pick the first camera spot that is not inside / behind a building
function clearShot(look,cands){ for(const c of cands){ let ok=!insideSolid(c.x,c.y,c.z)&&c.y>hAt(c.x,c.z)+.8; const dx=look.x-c.x, dy=look.y-c.y, dz=look.z-c.z, L=Math.hypot(dx,dy,dz); for(let t=.5;ok&&t<L-1;t+=.5){ const x=c.x+dx*t/L, y=c.y+dy*t/L, z=c.z+dz*t/L; if(insideSolid(x,y,z)||y<hAt(x,z)+.2) ok=false; } if(ok) return c; } return cands[cands.length-1]; }
function endCine(){ cam.cine=null; document.body.classList.remove('cine'); }
// ---------- creatures
const CREATURES=[];
// (HOUND_HOMES : 01e_map.js, in Blackwood past the barrier)
function spawnHound(home){ const g=makeHound(); scene.add(g); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); const c={kind:'hound',g,home:V3(home[0],0,home[1]),pos:V3(home[0]+RS(-4,4),0,home[1]+RS(-4,4)),hp:90,max:90,state:'wander',t:0,cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),bit:false};
  c.pos.y=hAt(c.pos.x,c.pos.z); compactRig(c.g); CREATURES.push(c); return c; }
HOUND_HOMES.forEach(spawnHound);
// ---------- Cinder Imps (packs in Blackwood) + the Bog Brute (the ruined tower on the Moor)
const BEAST_K={imp:{hp:55,h:1.3,chase:5.4,walk:1.7,reach:2.1,wind:.4,strike:.22,dmg:7,cd:1.3,sight:17,rad:.45,poise:0,leash:60,drop:['hide']},
  brute:{hp:340,h:2.8,chase:2.8,walk:1.0,reach:3.4,wind:.8,strike:.3,dmg:24,cd:1.7,sight:20,rad:1.05,poise:70,leash:34,drop:['hide','hide','hide']}};
function spawnBeast(kind,x,z,v){ const K=BEAST_K[kind], g=makeBeast(kind,K.h,v); scene.add(g);
  const c={kind:'beast',bk:kind,K,g,home:V3(x,0,z),pos:V3(x+RS(-3,3),0,z+RS(-3,3)),hp:K.hp,max:K.hp,state:'wander',t:RS(0,3),cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),staggerAcc:0};
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); CREATURES.push(c); return c; }
if(KIT_OK){ for(const [x,z] of IMP_HOMES) for(let i=0;i<3;i++) spawnBeast('imp',x+RS(-5,5),z+RS(-5,5),1+i%3); spawnBeast('brute',GREYFELL.x+4,GREYFELL.z+12,1); }   // step 8 : the Bog Brute guards Greyfell Tower (7.2)

// the Hollow Rider : skeleton on a spectral horse, the Moor at night
const RIDER=(()=>{ const g=new THREE.Group(); const horse=makeQuad({kind:'horse',h:1.6,mat:ghostMat(0x3ab8ff,1),eye:0x9af0ff}); g.add(horse);
  const sk=makeSkeleton(); sk.position.set(0,.75,-.05); horse.userData.body.add(sk); const su=sk.userData;
  su.legs.forEach((L,i)=>{ L.rotation.set(-1.25,0,(i?-1:1)*.35); L.userData.knee.rotation.x=1.6; }); su.arms[0].rotation.set(-.7,0,.2); su.arms[0].userData.elbow.rotation.x=-.8;
  const sword=makeGreatsword(); sword.rotation.x=Math.PI/2; sword.position.y=-.06; su.hands[1].add(sword);
  scene.add(g); g.visible=false;
  const c={kind:'rider',g,horse,sk,sword,pos:V3(riderPath()[0].x,0,riderPath()[0].z),hp:240,max:240,state:'patrol',t:0,cd:0,wp:0,h:0,speed:0,dead:false,seen:false,vis:0,staggerAcc:0,slashed:false};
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
// ---------- the old junk car : nobody drives any more (Patrick, 14 Dec.). It stays in the Low as a dead wreck, part of the scenery
const WRECK=(()=>{ const g=new THREE.Group(), body=new THREE.Group(); g.add(body);
  const pl=MAT.plank, mt=MAT.metal;
  const b=(w,h,d,m,x,y,z,rx=0,ry=0,rz=0)=>{ const me=new THREE.Mesh(boxGeo(w,h,d,1.4),m); me.position.set(x,y,z); me.rotation.set(rx,ry,rz); me.castShadow=true; me.receiveShadow=true; body.add(me); return me; };
  b(2.0,.5,4.2,mt,0,.95,0); b(1.9,.7,1.6,pl,0,1.45,-.7); b(2.04,.12,4.3,MAT.beam,0,.72,0); b(1.6,.06,1.2,MAT.iron,0,1.2,1.3,-.15);
  b(.1,.7,1.0,pl,-.95,1.5,.35,0,0,.15); b(.1,.7,1.0,pl,.95,1.5,.35,0,0,-.15); b(1.9,.08,1.8,SM({map:clothTex(0x6a2a24).map,roughness:1}),0,2.25,-.5,.05);
  for(const s of[-1,1]) b(.08,.9,.08,MAT.beam,s*.9,1.85,.25);
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.6,8),MC(0x10141a)); core.rotation.z=Math.PI/2; core.position.set(0,1.25,-2.15); body.add(core);
  for(let i=0;i<4;i++){ const r=new THREE.Mesh(new THREE.TorusGeometry(.25,.03,4,10),MAT.iron); r.rotation.y=Math.PI/2; r.position.set(-.22+i*.15,1.25,-2.15); body.add(r); }
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,1.3,6),MAT.iron); pipe.position.set(.7,1.9,-1.9); body.add(pipe);
  const hl=[]; for(const s of[-1,1]){ const l=new THREE.Mesh(new THREE.BoxGeometry(.28,.3,.28),MAT.iron); l.position.set(s*.75,1.25,2.18); body.add(l); hl.push(l); const c=new THREE.Mesh(new THREE.ConeGeometry(.22,.16,4),MAT.iron); c.position.set(s*.75,1.47,2.18); c.rotation.y=Math.PI/4; body.add(c); }
  const wheels=[]; const wg=new THREE.CylinderGeometry(.55,.55,.32,10); wg.rotateZ(Math.PI/2);
  for(const sx of[-1,1]) for(const sz of[-1,1]){ if(sx>0&&sz>0) continue; const w=new THREE.Group(); w.position.set(sx*1.12,.55,sz*1.45); body.add(w); const t=new THREE.Mesh(wg,MC(0x1a1612)); t.castShadow=true; w.add(t);
    for(let k=0;k<5;k++){ const sp=new THREE.Mesh(boxGeo(.06,.9,.08,0),MAT.beam); sp.rotation.x=k/5*Math.PI; sp.position.x=sx*.12; w.add(sp); } const hub=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.36,6).rotateZ(Math.PI/2),MAT.iron); w.add(hub); wheels.push(w); }
  const px=WRECK_AT.x, pz=WRECK_AT.z; g.position.set(px,hAt(px,pz)-.12,pz); g.rotation.set(.03,2.6,-.09); compactRig(g); scene.add(g); addSolid(px,pz,2.5,4.7,2.6,hAt(px,pz)+2.4);
  return g; })();
// ---------- quest
const QUEST={
  list(){ const has=id=>S.pieces.some(p=>p.id===id), wearing=!!S.wear;
    const L=[
      {t:`Hunt Gloomhounds in Blackwood (${Math.min(2,S.mat.fur+S.pieces.filter(p=>p.id==='mantle'||p.id==='hoodie').length)}/2 fur)`,s:'East of town, at the end of the old road, past the barrier. Their fur has never been worn.',done:S.mat.fur+S.pieces.filter(p=>p.id==='mantle'||p.id==='hoodie').length>=2,id:'hunt'},
      {t:'Sew a Sacred Mantle at your machine',s:'Your cave, at the foot of the Peak. [E] at the machine.',done:has('mantle'),id:'mantle'},
      {t:'Offer the mantle to Old Moss',s:'He sits by a fire deep in Blackwood.',done:S.mossJoined,id:'moss'},
      {t:'Sew a Gloomfur Hoodie and wear it',s:'People follow what they want to wear.',done:has('hoodie'),id:'hoodie'},
      {t:`Recruit members in town (${S.followers.length}/5)`,s:'Walk up to people and press [E].',done:S.followers.length>=5,id:'recruit'},
      {t:'Raise the SDF banner in the square',s:'Bring your members and Old Moss to the market square.',done:S.finale,id:'banner'},
    ];
    { const felt=Math.min(3,(S.mat.spore||0)+(has('ghood')?3:0));
      L.push({t:'Optional · Find the dwarves of Ironroot Hold (south-east cliffs)',s:'Past the Moor, where the mountain glows orange.',done:S.dw>=1,id:'dw1'});
      if(S.dw>=1){ L.push({t:`Optional · Take Glowcap felt from the goblins (${felt}/3)`,s:'The sunken Glimmerhollow, north of the castle. Follow the purple light.',done:felt>=3,id:'dw2'});
        L.push({t:'Optional · Sew a Glowcap Hood for Thane Gorrim',s:'At your machine, with 3 Glowcap felt.',done:has('ghood'),id:'dw3'});
        L.push({t:'Optional · Give the hood to Thane Gorrim',s:'Ironroot Hold. Dwarves who wear SDF forge for SDF.',done:S.dw>=2,id:'dw4'}); } }
    if(S.nightK>.5||S.riderSeen||S.riderDead) L.push({t:'Optional · The Hollow Rider haunts the Moor',s:'The Moor road, south of the High Street, only at night. It carries Mythic silk.',done:S.riderDead,id:'rider'});
    let cur=null; for(const g of L){ if(!g.done&&!cur&&g.id!=='rider'){ // hunting can wait if you already have enough to sew
        g.cur=true; cur=g; } }
    if(!cur){ const r=L.find(g=>(g.id==='rider'||g.id[0]==='d'&&g.id[1]==='w')&&!g.done); if(r) r.cur=true; }
    return L; },
  cur(){ return this.list().find(g=>g.cur); }
  // (no QUEST.at : there is no objective marker, design document 00.11)
};
// make the hunt step smarter : once you have a fur, the next thing is the machine
const _ql=QUEST.list.bind(QUEST);
QUEST.list=function(){ const L=_ql(); const hunt=L[0], mantle=L[1], hoodie=L[3];
  if(!hunt.done&&S.mat.fur>=1&&!mantle.done){ L.forEach(g=>g.cur=false); mantle.cur=true; }
  else if(!hunt.done&&mantle.done&&S.mossJoined&&S.mat.fur>=1&&!hoodie.done){ L.forEach(g=>g.cur=false); hoodie.cur=true; }
  return L; };
// ---------- damage
// no game over : he falls (a real death animation, PS2 style), the screen goes black, and he wakes up at his hut
function die(){ player.dead=true; humDie(player.g); msg('You fall.',2.4); setTimeout(()=>fade(true),900);
  setTimeout(()=>{ humRevive(player.g); spawnPlayer(); renderLife(); fade(false); msg('You wake up in your cave. Rags heal.',3); },2500); }
const LOOT=[];
function killCreature(c){ c.dead=true; c.state='dead'; c.t=0; if(c.kind!=='goblin') SFX.howl();
  if(c.kind==='hound'&&c.mother) killMother(c);
  else if(c.kind==='hound'){ c.g.userData.bite=false; const L=BAL.creatures.hound.loot.fur, n=L[0]+Math.floor(Math.random()*(L[1]-L[0]+1)); for(let i=0;i<n;i++) dropLoot(c.pos.clone().add(V3(i?RS(-1.2,1.2):0,0,i?RS(-1.2,1.2):0)),'fur'); c.respawn=c.escort?1e9:50; }   // 1 or 2 Gloomfur (7.1)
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
  if(dxz(player.pos,L.p)<1.6){ scene.remove(L.beam,L.gem); LOOT.splice(i,1); S.mat[L.mat]=(S.mat[L.mat]||0)+1; const f=FABRICS[L.mat]; toast(f.r,f.n,f.say||''); L.mat==='silk'?SFX.mythic():SFX.loot(); renderInv(); renderGoals(); } } }
// ---------- creature AI
const _v=V3();
function moveCreature(c,dx,dz,speed,dt,rad=.6){ const l=Math.hypot(dx,dz); if(l<1e-4) return; c.pos.x+=dx/l*speed*dt; c.pos.z+=dz/l*speed*dt; collide(c.pos,rad); if(c.kind==='hound'){ c.pos.x=clamp(c.pos.x,BLACKWOOD.x0+5,BLACKWOOD.x1-5); c.pos.z=clamp(c.pos.z,BLACKWOOD.z0+5,BLACKWOOD.z1-5); } c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); }
function updateHound(c,dt,t){
  if((c.mother||c.escort)&&!PACK.out){ c.g.visible=false; return; }   // the Pack Mother and her pack only come out some nights (13b_blackwood.js)
  const g=c.g, u=g.userData, PM=c.mother?BAL.creatures.packmother:null; c.t-=dt; c.cd-=dt;
  if(c.dead){ c.respawn-=dt; g.rotation.z=lerp(g.rotation.z,1.45,Math.min(1,dt*6)); if(c.respawn<46&&g.visible){ if(Math.random()<dt*20) dissolve(c.pos.clone(),0x8a5aff,4); g.position.y-=dt*.4; if(c.respawn<42) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>40){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false}); c.pos.set(c.home.x,0,c.home.z); g.rotation.z=0; g.visible=true; } g.position.x=c.pos.x; g.position.z=c.pos.z; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&d<(PM?28:18)&&GAME.state==='play'&&!cam.cine;
  if(c.state==='hurt'){ c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,.6); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ u.bite=true; u.body.position.y-=c.atk==='bite'?.08:.2; if(PM&&c.atk==='charge') moveCreature(c,-dx,-dz,2.5,dt,1.2);   // the Pack Mother backs off before her charge (10.11)
    if(c.t<=0){ if(c.atk==='bite'){ const H=PM?PM.moves:MOVE('hound'), fr=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.3; if(d<H.bite_reach_m&&fr) hurtPlayer(PM?PM.attacks.bite:BAL.creatures.hound.attacks.bite,c.pos,PM?PM.minimum.bite:0); SFX.growl(); c.state='recover'; c.t=PM?.7:.45; u.bite=false; c.cd=PM?1.4:1; }   // the bite : the base hit (10.11)
      else { c.state='lunge'; c.t=PM?(c.atk==='charge'?.6:.4):.3; c.bit=false; c.ldir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } } }   // the leap : he crouches 0.5 s before
  else if(c.state==='lunge'){ const lv=PM?15:12; moveCreature(c,c.ldir.x,c.ldir.z,lv,dt,PM?1.2:.6); speed=lv; if(!c.bit&&d<(PM?3.4:1.7)){ c.bit=true; hurtPlayer(PM?PM.attacks[c.atk]:HOUND_LEAP(),c.pos,PM?PM.minimum[c.atk]:0); } if(c.t<=0){ c.state='recover'; c.t=PM?.9:.55; u.bite=false; c.cd=PM?1.8:1.2; } }
  else if(c.state==='recover'){ if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<14)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; SFX.growl(); } const far=PM&&c.cd<=0&&d>6&&d<14;   // the Pack Mother charges from afar
    if(d>(PM?4.2:2.4)&&!far){ moveCreature(c,dx,dz,PM?7.5:6.6,dt,PM?1.2:.6); speed=PM?7.5:6.6; } else { c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); if(c.cd<=0){
      if(PM){ const M=PM.moves, r=Math.random(); c.atk=far?'charge':r<M.share[0]?'bite':r<M.share[0]+M.share[1]?'charge':'throat'; c.state='wind'; c.t=M[c.atk+'_wind_s']; if(c.atk!=='bite') SFX.growl(); }
      else { const H=MOVE('hound'); c.atk=Math.random()<H.bite_share?'bite':'leap'; c.state='wind'; c.t=c.atk==='bite'?H.bite_wind_s:H.leap_wind_s; } } } }
  else { c.state='wander'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-14,14),0,c.home.z+RS(-14,14)); c.t=RS(3,7); } const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1){ moveCreature(c,tx,tz,1.8,dt); speed=1.8; } }
  const pr=PM?2.6:1.3; if(d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animQuad(g,speed,dt,t); }
function updateBeast(c,dt,t){ const g=c.g, u=g.userData, K=c.K, brute=c.bk==='brute'; c.t-=dt; c.cd-=dt;
  if(c.dead){ c.respawn-=dt; g.rotation.z=lerp(g.rotation.z,1.5,Math.min(1,dt*5)); u.pose='idle';
    if(c.respawn<56&&g.visible){ if(Math.random()<dt*20) dissolve(c.pos.clone().add(V3(0,.6,0)),brute?0x8aff4a:0xff6a2a,4); g.position.y-=dt*.4; if(c.respawn<52) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>45){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false,staggerAcc:0,poise:0,down:false,offBal:false}); c.pos.set(c.home.x,0,c.home.z); c.pos.y=hAt(c.pos.x,c.pos.z); g.rotation.z=0; g.visible=true; }
    g.position.x=c.pos.x; g.position.z=c.pos.z; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&d<K.sight&&GAME.state==='play'&&!cam.cine&&dxz(player.pos,c.home)<K.leash;
  if(c.state==='hurt'){ u.pose=c.down?'down':'idle'; c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,K.rad); if(c.t<=0){ c.state='chase'; c.down=false; } }   // c.down : off balance, bent over for 2 s (poise, 10.9.6)
  else if(c.state==='throw'){ u.pose='wind'; c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); if(c.t<=0){ brute?stoneThrow(c):emberThrow(c); u.pose='strike'; c.state='recover'; c.t=brute?.8:.5; c.cd=K.cd; } }   // a thrown ember or stone, announced by the wind-up pose
  else if(c.state==='wind'){ u.pose='wind'; c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*(brute?2.5:8)); if(c.t<=0){ c.state='strike'; c.t=K.strike; c.hit=false; u.pose='strike'; brute?SFX.growl():SFX.slash(); } }
  else if(c.state==='strike'){ u.pose='strike'; if(!brute) moveCreature(c,Math.sin(c.h),Math.cos(c.h),6,dt,K.rad);
    if(!c.hit&&c.t<K.strike*.55){ c.hit=true; const fx=Math.sin(c.h), fz=Math.cos(c.h), front=(dx*fx+dz*fz)/(d||1)>.3;
      // the Brute slams the ground : you roll through it (i-frames) or you jump over the shockwave (design document, Bog Brute)
      const slam=brute&&c.atk!=='punch', dmg=brute&&!slam?BAL.creatures.brute.attacks.punch:K.dmg;   // the Brute : the ground slam (jump or roll) or the plain punch (roll only)
      if(d<K.reach&&front&&!(slam&&player.hop>.5)){ if(hurtPlayer(dmg,c.pos)&&brute&&d>.1){ player.pos.x+=dx/d*1.8; player.pos.z+=dz/d*1.8; } }
      if(slam){ const p=c.pos.clone().add(V3(fx*2.5,.15,fz*2.5)); p.y=hAt(p.x,p.z)+.15; SHAKE=Math.max(SHAKE,dxz(player.pos,p)<14?1:.3);
        for(let i=0;i<26;i++) SMOKEP.spawn(p.x+RS(-.6,.6),p.y,p.z+RS(-.6,.6),RS(-3.5,3.5),RS(.5,2.5),RS(-3.5,3.5),.9+Math.random()*.7,1,new THREE.Color(0x4a3a2a),.85,3,1.4,.9); sparks(p,16,0xffa040,5); } }
    if(c.t<=0){ c.state='recover'; c.t=brute?.95:.45; c.cd=K.cd+RS(0,.7); u.pose='idle'; } }
  else if(c.state==='recover'){ u.pose='idle'; if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<K.sight*.8)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; SFX.growl(); if(brute&&!S.bruteSeen){ S.bruteSeen=true; msg('Something huge wakes up in the ruins.',3); } }
    u.pose='idle'; const R=brute?MOVE('brute').stone:MOVE('imp').ember; c.rcd=(c.rcd||0)-dt;
    if(c.cd<=0&&c.rcd<=0&&d>R.range_m[0]&&d<R.range_m[1]){ c.state='throw'; c.t=R.wind_s; c.rcd=R.cooldown_s+RS(0,1.5); }
    else if(d>K.reach*.75){ moveCreature(c,dx,dz,K.chase,dt,K.rad); speed=K.chase; } else { c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*6); if(c.cd<=0){ c.atk=brute&&Math.random()>=MOVE('brute').slam_share?'punch':'slam'; c.state='wind'; c.t=c.atk==='punch'?MOVE('brute').punch_wind_s:K.wind; } } }
  else { c.state='wander'; u.pose='idle'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-10,10),0,c.home.z+RS(-10,10)); c.t=RS(4,9); }
    const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1&&c.t<6){ moveCreature(c,tx,tz,K.walk,dt,K.rad); speed=K.walk; } }
  const pr=K.rad+.5; if(d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animBeast(g,speed,dt,t); }
// The Rider's blow is announced (design document 10.9.7 : never less than 0.4 s) : the blade goes up, it rings and glints, and it can only land warn_min_s + hit_delay_s later.
// Everything runs on the game clock, so a hit-stop or a frozen game delays the blow too.
const RIDER_K=DATA.combat.rider;
function updateRider(c,dt,t){
  const want=(S.nightK>.55&&!c.dead)?1:0; c.vis=lerp(c.vis,want,Math.min(1,dt*.8)); c.g.visible=c.vis>.02||c.dead&&c.t<3;
  for(const m of GHOSTS) m.uniforms.k.value=c.dead?Math.max(0,1-c.t):c.vis;
  if(c.dead){ c.t+=dt; c.sk.rotation.z=Math.min(1.5,c.t*2); c.sk.position.y=Math.max(-1,.75-c.t*1.2); if(c.t>3) c.g.visible=false; return; }
  if(c.vis<.05){ c.tele=c.hitT=null; return; }
  if(c.hitT!=null){ c.hitT-=dt; if(c.hitT<=0){ c.hitT=c.tele=null; if(dxz(c.pos,player.pos)<RIDER_K.hit_reach_m) hurtPlayer(RIDER_K.damage,c.pos,RIDER_K.min); } }
  if(!S.riderSeen&&c.vis>.5){ S.riderSeen=true; msg('A cold wind crosses the Moor…',3); renderGoals(); }
  c.t-=dt; c.cd-=dt; const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); const su=c.sk.userData;
  const engaged=!player.dead&&d<30&&GAME.state==='play'&&!cam.cine; let target=null, sp=5.5;
  if(c.state==='rear'){ const RD=RIDER_K.rear_s; sp=0; c.horse.userData.body.rotation.x=-.55*Math.sin(Math.min(1,(RD-c.t)/RD)*Math.PI); if(c.t<=0){ c.state='charge'; c.horse.userData.body.rotation.x=0; } }
  else if(engaged){ if(!c.seen){ c.seen=true; SFX.shriek(); } $('boss').classList.add('on'); c.cryT=(c.cryT??3)-dt; if(c.cryT<=0&&d<20){ c.cryT=MOVE('rider').cry.every_s; riderCry(c); }
    if(c.state==='pass'){ sp=12; target=c.passTo; if(c.t<=0||dxz(c.pos,c.passTo)<2){ c.state='charge'; } }
    else { c.state='charge'; sp=12.5; target=player.pos;
      if(c.tele==null&&!c.slashed&&d<RIDER_K.warn_at_m){ c.tele=0; beep(1500,.3,'sine',.05); beep(2250,.36,'sine',.03,.04); }   // the warning
      else if(c.tele!=null&&c.hitT==null){ c.tele+=dt; if(d>RIDER_K.warn_at_m+5) c.tele=null; }
      if(c.tele!=null&&c.hitT==null&&c.tele>=RIDER_K.warn_min_s&&d<RIDER_K.slash_at_m&&!c.slashed){ c.slashed=true; su.swingT=su.swingD=.34; SFX.slash(); c.hitT=RIDER_K.hit_delay_s;
        c.state='pass'; c.t=1.3; c.passTo=V3(c.pos.x+dx/(d||1)*16,0,c.pos.z+dz/(d||1)*16); } if(d>6) c.slashed=false; } }
  else { $('boss').classList.toggle('on',false); c.state='patrol'; if(c.hitT==null) c.tele=null; const P=riderPath(); let wp=P[c.wp]; if(dxz(c.pos,wp)<2.5){ c.wp=(c.wp+3)%P.length; wp=P[c.wp]; } target=wp; sp=5.5; }
  if(target){ const tx=target.x-c.pos.x, tz=target.z-c.pos.z; c.h+=angDiff(Math.atan2(tx,tz),c.h)*Math.min(1,dt*(c.state==='pass'?1.2:3)); }
  c.speed=lerp(c.speed,sp,Math.min(1,dt*2)); c.pos.x+=Math.sin(c.h)*c.speed*dt; c.pos.z+=Math.cos(c.h)*c.speed*dt; collide(c.pos,1.0);
  c.pos.x=clamp(c.pos.x,0,185); c.pos.z=clamp(c.pos.z,-125,10);
  c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.rotation.y=c.h; animQuad(c.horse,c.speed,dt,t);
  const arm=su.arms[1].rotation;
  if(su.swingT>0){ su.swingT-=dt; const p=Math.min(1,(1-su.swingT/su.swingD)*1.5); arm.x=-2.9+3.1*p*p; arm.z=.5-1.1*p; }   // the chop : the blade was already up
  else if(c.tele!=null){ const k=Math.min(1,dt*16); arm.x=lerp(arm.x,-2.9,k); arm.z=lerp(arm.z,.5,k);   // blade raised, cold light on it
    if(Math.random()<dt*70) GLOWP.spawn(c.pos.x+RS(-.5,.5),c.pos.y+RS(3.1,4.1),c.pos.z+RS(-.5,.5),RS(-.4,.4),RS(.1,.8),RS(-.4,.4),RS(.25,.45),RS(.1,.2),COL(0xcfeaff).multiplyScalar(2.6),1,0,0,1); }
  else { const k=Math.min(1,dt*9); arm.x=lerp(arm.x,-.9,k); arm.z=lerp(arm.z,.25,k); }
  if(su.cloak) su.cloak.rotation.x=.3+c.speed*.06+Math.sin(t*5)*.05;
  if(Math.random()<dt*30*c.vis) GLOWP.spawn(c.pos.x+RS(-.6,.6),c.pos.y+RS(.5,2.4),c.pos.z+RS(-.6,.6),RS(-.3,.3),RS(.2,1),RS(-.3,.3),RS(.6,1.2),RS(.15,.3),COL(0x3ab8ff).multiplyScalar(1.6),.8,-.2,.2,.97);
  $('boss').querySelector('i').style.width=Math.max(0,c.hp/c.max*100)+'%'; }
// ---------- villagers + followers
function updateFolk(v,dt,t){ const g=v.g; let speed=0;
  if(S.finale&&v.joined&&v.slot){ const tx=v.slot.x-v.pos.x, tz=v.slot.z-v.pos.z, d=Math.hypot(tx,tz); if(d>.4){ speed=Math.min(3.2,d*2); v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*6); } else v.h+=angDiff(Math.atan2(POLE.x-v.pos.x,POLE.z-v.pos.z),v.h)*Math.min(1,dt*3); }
  else if(v.follower){ const i=S.followers.indexOf(v); const back=2.2+Math.floor(i/2)*1.6, side=(i%2?1:-1)*1.2; const fx=Math.sin(player.h), fz=Math.cos(player.h);
    const ref=player.pos; const tx=ref.x-fx*back+fz*side-v.pos.x, tz=ref.z-fz*back-fx*side-v.pos.z, d=Math.hypot(tx,tz);
    if(d>.6){ speed=Math.min(d>8?8.5:player.speed>5?7.5:4.6,d*2.2); v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*7); }
    if(d>40){ v.pos.set(ref.x-fx*3+RS(-1,1),0,ref.z-fz*3+RS(-1,1)); } }
  else { v.idle-=dt; if(UI.dlg&&UI.dlg.v===v){ v.h+=angDiff(Math.atan2(player.pos.x-v.pos.x,player.pos.z-v.pos.z),v.h)*Math.min(1,dt*5); }
    else if(v.idle<=0){ if(!v.tgt){ for(let k=0;k<6;k++){ const x=v.home.x+RS(-10,10), z=v.home.z+RS(-10,10); if(hAt(x,z)>1.4&&!solidAt(x,z,.5)){ v.tgt=V3(x,0,z); break; } } v.stuck=0; if(!v.tgt) v.idle=RS(1,3); }
      if(v.tgt){ const tx=v.tgt.x-v.pos.x, tz=v.tgt.z-v.pos.z, d=Math.hypot(tx,tz); if(d<.5){ v.tgt=null; v.idle=RS(2,7); } else { speed=1.35; const ox=v.pos.x, oz=v.pos.z; v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*5);
          collide(v.pos,.35); if(Math.hypot(v.pos.x-ox,v.pos.z-oz)<speed*dt*.3){ v.stuck+=dt; if(v.stuck>1){ v.tgt=null; v.idle=RS(.5,2); } } } } } }
  if(v.follower||S.finale) collide(v.pos,.35);
  const pd=dxz(v.pos,player.pos); if(pd<.75&&pd>0){ v.pos.x+=(v.pos.x-player.pos.x)/pd*(.75-pd); v.pos.z+=(v.pos.z-player.pos.z)/pd*(.75-pd); }
  v.pos.y=hAt(v.pos.x,v.pos.z); g.position.copy(v.pos); g.rotation.y=v.h; v.speed=speed; const cd=dxz(v.pos,camera.position); farFolk(g,cd); const lod=cd>24&&!cam.cine; setLOD(g,lod); if(!lod||g.userData.hum) animFolk(g,speed,dt,t); else if(g.userData.far) g.userData.far.position.y=Math.abs(Math.sin(t*7+g.userData.phase))*.05*Math.min(1,speed); }
// far people : no shadow past 28 m, hidden past 110 m (the fog eats them anyway)
function farFolk(g,d){ const u=g.userData; g.visible=d<90; const sh=d<28; if(u.sh!==sh){ u.sh=sh; g.traverse(o=>{ if(o.isMesh) o.castShadow=sh; }); } }
const PITCH_NO=['Nice rags. Everyone in the Low wears rags.','You want me to follow… a man in burlap shorts?','Come back wearing something worth following.','The King says new things are dangerous. Go away.'];
const PITCH_YES=['That fur… it\'s warm. Where do I sign?','Nobody wears that. That\'s why I want it.','SDF? Never heard of it. Perfect.','My whole life in grey wool. Take me with you.','Is it true you hunted it yourself?'];
function pitch(v){ if(v.joined){ say(v.name,[pickS(['For SDF.','Where we going, boss?','The square. I know.'])]); return; }
  if(v.cls==='rich'){ say(v.name,['The High Street does not follow. The High Street is followed.','(Maybe when SDF owns the square.)']); return; }
  if(!S.wear){ say(v.name,[pick(PITCH_NO)]); return; }
  say(v.name,[pick(PITCH_YES),'<i>'+v.name+' joins SDF.</i>'],()=>{ v.joined=true; const tq=newPiece('tuque',['flannel'],2,'Cult Tuque'); PIECE_NO--; buildHat(v.g.userData.hat,'tuque',null,tq,v.g.userData); dropImpostor(v.g);
    if(S.followers.length<5){ v.follower=true; S.followers.push(v); } SFX.good(); burst(v.pos.clone().add(V3(0,1.9,0)),0xefe9df,40,4,1); renderLife(); renderGoals();
    if(S.followers.length===5) msg('Five members. Take them to the square.',3.2); }); UI.dlg.v=v; }
// ---------- sewing at your machine (it opens from the machine in your cave, 04e_cave.js)
function openSew(){ UI.sewOpen=true; $('sew').classList.add('on'); renderSew(); }
function closeSew(){ UI.sewOpen=false; $('sew').classList.remove('on'); }
function canSew(r){ return Object.entries(r.need).every(([k,n])=>(S.mat[k]||0)>=n); }
function renderSew(){ $('rec').innerHTML=RECIPES.map((r,i)=>{ if(!recipeOpen(r)) return ''; const ok=canSew(r)&&!(r.consumable&&(S.bandages||0)>=BAL.bandage.max), made=!r.consumable&&S.pieces.some(p=>p.id===r.id); return `<div class="rc ${ok&&!made?'':'no'}" data-i="${i}"><kbd class="k">${i+1}</kbd><div class="r" style="color:${RARITY[r.r].c}">${RARITY[r.r].n.toUpperCase()}</div><div class="t">${r.n}</div><div class="d">${r.d}</div><div class="need">${made?'SEWN':Object.entries(r.need).map(([k,n])=>`${FABRICS[k].n} ×${n} <span style="opacity:.6">(you have ${S.mat[k]||0})</span>`).join(' · ')}</div></div>`; }).join('');
  $('rec').querySelectorAll('.rc').forEach(el=>el.onclick=()=>sew(+el.dataset.i)); }
function sew(i){ const r=RECIPES[i]; if(r&&r.consumable){ sewBandages(r); return; } if(!r||!recipeOpen(r)||!canSew(r)||S.pieces.some(p=>p.id===r.id)){ SFX.blip(); return; } for(const [k,n] of Object.entries(r.need)) S.mat[k]-=n; closeSew();
  fade(true); let n=0; const iv=setInterval(()=>{ SFX.sew(); if(++n>14) clearInterval(iv); },90);
  setTimeout(()=>{ const p=newPiece(r.pat,r.fab,r.r,r.n); p.id=r.id; S.pieces.push(p); fade(false); toast(r.r,`<span class="no">SDF N°${String(p.no).padStart(3,'0')}</span>${r.n}`,r.id==='ghood'?'Made for a Thane. Ironroot will know the name.':r.forCreature?'Sacred. Made for something that is not a person.':'Unique. Numbered. Yours.'); SFX.loot();
    if(!r.forCreature&&!r.gift){ wearPiece(player.g,p); S.wear=p; wearStats(p); if(!LOOK.on) player.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); }
    renderInv(); renderGoals(); },1500); }
// ---------- Old Moss
function talkMoss(){ const mantle=S.pieces.find(p=>p.id==='mantle'&&!p.given);
  if(S.mossJoined){ say('Old Moss',[pickS(['The square, little sewer. I will be there.','Warm. Warmer than moss.','Your King never gave me anything. Not once.'])]); return; }
  if(!mantle){ say('Old Moss',['Hhhmmm. A small one, in rags.','Three hundred winters I have sat by this fire. Nobody ever made me a thing to wear.','Bring me something sacred, and I will walk where you walk.']); return; }
  document.body.classList.add('cine'); const mp=MOSS_G.position; { const ry=MOSS_G.rotation.y, c=Math.cos(ry), sn=Math.sin(ry), L=V3(mp.x,mp.y+2.4,mp.z); const at=(f,side,h)=>V3(mp.x+sn*f+c*side,mp.y+h,mp.z+c*f-sn*side); cine(at(6.5,-2.4,3),L,1.6); }
  say('Old Moss',['…','You made this. For me.','<i>You put the Sacred Mantle on Old Moss.</i>'],()=>{ mantle.given=true; mossMantle(MOSS_G); MOSS_G.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); mossStand=.001; SFX.growl(); setTimeout(()=>{ SFX.howl(); burst(mp.clone().add(V3(0,3,0)),0xa55cff,160,8,1.8); cine(V3(mp.x+Math.sin(MOSS_G.rotation.y)*10,mp.y+5,mp.z+Math.cos(MOSS_G.rotation.y)*10),V3(mp.x,mp.y+3.4,mp.z),2); },600);
    setTimeout(()=>say('Old Moss',['I wear SDF now.','The little ones in town will see. Go. Bring them to the square — I will be there when you raise your banner.'],()=>{ S.mossJoined=true; endCine(); toast(4,'Old Moss joined SDF','Your first sacred member.'); SFX.fanfare(); renderInv(); renderGoals(); }),2800); }); }
// ---------- the finale
function raiseBanner(){ S.finale=true; document.body.classList.add('cine'); closeSew(); renderGoals();
  // Old Moss walks out of the woods (well… appears) next to the pole; followers stand around
  const mx=POLE.x-4.5, mz=POLE.z-3.5; MOSS_G.position.set(mx,hAt(mx,mz),mz); MOSS_G.rotation.y=Math.atan2(POLE.x-mx,POLE.z-mz); sitMoss(MOSS_G,0);
  S.followers.forEach((v,i)=>{ const a=-1.2+i/(S.followers.length-1||1)*2.4+Math.PI; v.slot=V3(POLE.x+Math.sin(a)*6,0,POLE.z+Math.cos(a)*6); });
  FOLK.filter(v=>v.joined&&!v.follower).forEach((v,i)=>{ const a=-1.6+i*.5; v.slot=V3(POLE.x+Math.sin(a)*9,0,POLE.z+Math.cos(a)*9); });
  // everyone who joined steps out of the crowd, a few metres from their spot
  FOLK.filter(v=>v.slot).forEach(v=>{ const a=Math.atan2(v.slot.x-POLE.x,v.slot.z-POLE.z); v.pos.set(v.slot.x+Math.sin(a)*4+RS(-1,1),0,v.slot.z+Math.cos(a)*4+RS(-1,1)); v.pos.y=hAt(v.pos.x,v.pos.z); });
  player.pos.set(POLE.x+2,0,POLE.z+2.2); player.h=Math.atan2(POLE.x-player.pos.x,POLE.z-player.pos.z);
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
  setTimeout(()=>{ $('endtxt').innerHTML=`Dunmere is <b>SDF Kingdom</b> now. ${S.followers.length} members, Old Moss, and a banner nobody can take down.<br><br>Up the hill, in his castle, the King has heard your name.<br><i>— end of the mini demo —</i>`; $('end').classList.add('on'); },11500); }
// ---------- interaction (E)
function interactions(){ const L=[]; const near=(p,r)=>dxz(p,player.pos)<r;
  if(near(MOSS_G.position,4.6)&&!S.finale) L.push({d:dxz(MOSS_G.position,player.pos)-1.5,label:S.pieces.some(p=>p.id==='mantle'&&!p.given)?'Offer the Sacred Mantle':'Talk to Old Moss',act:talkMoss});
  if(near(POLE,3.2)&&!S.finale) L.push({d:dxz(POLE,player.pos),label:S.mossJoined&&S.followers.length>=5?'Raise the SDF banner':'The old banner',act:()=>S.mossJoined&&S.followers.length>=5?raiseBanner():say('',[`<i>(Not yet. ${S.mossJoined?'':'Old Moss is not with you. '}${S.followers.length<5?`You need ${5-S.followers.length} more ${5-S.followers.length===1?'member':'members'}.`:''})</i>`])});
  for(const g of GUARDS) if(near(g.position,2.6)) L.push({d:dxz(g.position,player.pos),label:'Talk to the guard',act:()=>say('Gate guard',S.finale?['…The King has heard of you, rag-sewer.','He will send for you. Pray he doesn\'t.']:['The King of Dunmere receives no one.','Least of all a rag-sewer in burlap. Move along.'])});
  for(const v of FOLK) if(!v.follower&&near(v.pos,2.1)) L.push({d:dxz(v.pos,player.pos),label:v.joined?`Talk to ${v.name}`:`Talk to ${v.name}`,act:()=>pitch(v)});
  for(const o of INTERACT) if(!o.off&&(!o.when||o.when())&&near(o.pos,o.r)) L.push({d:dxz(o.pos,player.pos),label:o.label(),act:o.act});
  L.sort((a,b)=>a.d-b.d); return L; }
let CUR_I=null;

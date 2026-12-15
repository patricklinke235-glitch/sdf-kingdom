// ===================== 24 UNDERGROUND : The Underground (7.14), the crystal cave under the mountains (past your cave's first room).
// 3 ways in, from 3 holes round Glimmerhollow, each arriving somewhere else : the old mine (your cave, 'The way down') near Candlemoss at the top,
// the crystal cave (the Peak's cliff, doc west) near Drip End in the middle, the giant roots tunnel (doc east, behind fallen mushrooms) near Grubhollow at the bottom.
// The deeper, the harder (22 to 38) : the rat galleries, then the crystal caverns, then the black pits. The 3 paths meet at The Great Borer (40).
// Nobody leaves the valley this way : the only ways out are the 3 holes. The ground is 20_world8.js's ; a roof closes it.
const ugW=x=>clamp((-684-x)/250,0,1);   // 0 at the mine (top) to 1 at the bottom
const inUG=(x,z,k=.5)=>boxK(x,z,UNDERGROUND,18)>k;
ZONES8.unshift({name:'THE GREAT BORER\'S HALL',test:p=>Math.hypot(p.x-UG_BORER.x,p.z-UG_BORER.z)<UG_BORER.r},{name:'CANDLEMOSS',test:p=>Math.hypot(p.x-CANDLEMOSS.x,p.z-CANDLEMOSS.z)<CANDLEMOSS.lake+10},
  {name:'DRIP END',test:p=>Math.hypot(p.x-DRIP_END.x,p.z-DRIP_END.z)<22},{name:'GRUBHOLLOW',test:p=>Math.hypot(p.x-GRUBHOLLOW.x,p.z-GRUBHOLLOW.z)<22},
  {name:'THE RAT GALLERIES',test:p=>inUG(p.x,p.z)&&ugW(p.x)<.33},{name:'THE CRYSTAL CAVERNS',test:p=>inUG(p.x,p.z)&&ugW(p.x)<.7},{name:'THE BLACK PITS',test:p=>inUG(p.x,p.z)});
BIOME_ATMO.push({id:'underground',box:UNDERGROUND,e:18,fog:[0x1c1510,0x1c1510],dens:[.02,.02],sky:0x0a0806,mist:0x120e0a,hemi:.75,moon:.25,top:0x050403,stars:0});   // the cave : black-brown fog ; the rock stays just readable (16.4)
Object.assign(FABRICS,{minerleather:{n:'Miner Rat Leather',c:0x5a5048,r:0,say:'Thin and tough, smells of candle wax.'},crystalthread:{n:'Crystal Thread',c:0x9ad0f0,r:2,say:'From a crawler\'s back. It catches the light.'},
  borerhide:{n:'Borer Hide',c:0x8a7a6a,r:1,say:'Pale, ringed, blind-worm leather.'},glowshard:{n:'Glow Shard',c:0xd05aff,r:1,mineral:true,say:'A shard that glows by itself. An enchanting mineral (section 12.6).'}});
Object.assign(VDOT,{minerrat:'#b0a090',ratforeman:'#d0a060',crystalcrawler:'#9ad0f0',deepborer:'#c0b0a0',greatborer:'#ffb0a0'});
const UGM={rock:MC(0x2e2620),roof:new THREE.MeshBasicMaterial({color:0x050403,side:THREE.DoubleSide}),cry:new THREE.MeshBasicMaterial({color:0xffffff}),
  lamp:glowMat(0x3a1a04,0xffa040,2.2),candle:glowMat(0x302010,0xffd080,2),black:new THREE.MeshBasicMaterial({color:0x020202}),rail:MC(0x5a4a3a),iron:MC(0x3a3634)};
const UG8={fx:null,rats:[],borers:[],back:{}};
const CRY_COL=[0xff5a2a,0x5ac8ff,0x6aff8a,0xb05aff];   // ember red, ice blue, green, violet
function ugSpot(test,gap=6,box=UNDERGROUND){ return scatter(1,{x0:box.x0+14,x1:box.x1-14,z0:box.z0+14,z1:box.z1-14},test,gap)[0]; }
const ugFree=(x,z,c=1.4)=>inUG(x,z,.9)&&hAt(x,z)>-5&&freeGround(x,z,c)&&!UG_PITS.some(([px,pz,pr])=>Math.hypot(x-px,z-pz)<pr+3);

// ---------- the roof, the hanging rocks, the pillars
{ const B=UNDERGROUND, w=B.x1-B.x0+60, d=B.z1-B.z0+60, r=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(Math.PI/2),UGM.roof); r.position.set((B.x0+B.x1)/2,64,(B.z0+B.z1)/2); scene.add(r);
  const geo=new THREE.ConeGeometry(1,1,5).rotateX(Math.PI), N=520, im=new THREE.InstancedMesh(geo,UGM.rock,N), m4=new THREE.Matrix4(), q=new THREE.Quaternion(); let k=0;
  for(let t=0;t<N*3&&k<N;t++){ const x=RS(B.x0,B.x1), z=RS(B.z0,B.z1); if(!inUG(x,z,.8)) continue; const s=RS(1,3.5), h=RS(4,18); m4.compose(V3(x,64-h/2,z),q,V3(s,h,s)); im.setMatrixAt(k++,m4); }
  im.count=k; scene.add(im); farCull(im);
  for(const s of scatter(36,B,(x,z)=>ugFree(x,z,4),26)){ const y=hAt(s.x,s.z), h=66-y; new Frame(s.x,y,s.z,s.ry).geo(G('ugPil',()=>jitter(new THREE.CylinderGeometry(1,1.4,1,7,4),.12)),UGM.rock,0,h/2,0,0,0,0,RS(2,4.5),h,RS(2,4.5),true); addSolid(s.x,s.z,6,6,0,66); } }
// ---------- the crystals : few at the top, a lot in the middle caverns, a few in the pits ; plain bright colour (PS2)
{ const geo=new THREE.OctahedronGeometry(1,0).scale(.45,1.6,.45), N=1100, im=new THREE.InstancedMesh(geo,UGM.cry,N), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*4&&k<N;t++){ const x=RS(UNDERGROUND.x0+10,UNDERGROUND.x1-10), z=RS(UNDERGROUND.z0+10,UNDERGROUND.z1-10); if(!inUG(x,z,.85)) continue; const w=ugW(x), want=w<.3?.15:w<.72?1:.3;
    if(rnd()>want) continue; const n=1+Math.floor(rnd()*4), col=CRY_COL[w<.3?0:Math.floor(rnd()*4)];
    for(let j=0;j<n&&k<N;j++){ const px=x+RS(-1.2,1.2), pz=z+RS(-1.2,1.2), s=RS(.4,1.3); e.set(RS(-.5,.5),RS(0,6),RS(-.5,.5)); m4.compose(V3(px,hAt(px,pz)+s*.6,pz),q.setFromEuler(e),V3(s,s,s)); im.setMatrixAt(k,m4); c.setHex(col).multiplyScalar(RS(.7,1.1)); im.setColorAt(k,c); k++; } }
  im.count=k; scene.add(im); farCull(im);
  for(let i=0;i<10;i++){ const a=i/10*6.28, x=DRIP_END.x+Math.sin(a)*18, z=DRIP_END.z+Math.cos(a)*14; if(!inUG(x,z,.85)) continue; const h=RS(14,30), col=pickS(CRY_COL.slice(1));   // Drip End's giant crystal columns
    const m=new THREE.Mesh(G('ugCol',()=>new THREE.CylinderGeometry(1,1.3,1,6)),new THREE.MeshBasicMaterial({color:col})); m.scale.set(RS(.9,1.5),h,RS(.9,1.5)); m.position.set(x,hAt(x,z)+h/2-1,z); m.rotation.set(RS(-.15,.15),RS(0,3),RS(-.15,.15)); scene.add(m); addSolid(x,z,4,4); lightSrc(x,hAt(x,z)+4,z,col,26,.5); } }
// ---------- the rat galleries : timber props, rails, wagons, stolen lanterns (fewer deeper down)
const UG_RAILS=[[UG_ARRIVE.mine.x,UG_ARRIVE.mine.z],[-730,-4],[-780,8],[UG_BORER.x+20,UG_BORER.z]];
{ for(let i=0;i<UG_RAILS.length-1;i++){ const [ax,az]=UG_RAILS[i], [bx,bz]=UG_RAILS[i+1], L=Math.hypot(bx-ax,bz-az), ry=Math.atan2(bx-ax,bz-az);
    for(let s=0;s<L;s+=1.2){ const x=ax+(bx-ax)*s/L, z=az+(bz-az)*s/L, y=hAt(x,z), fr=new Frame(x,y,z,ry); fr.box(1.6,.08,.22,MAT.beam,0,.04,0,0); for(const o of[-.55,.55]) fr.box(.08,.1,1.25,UGM.rail,o,.12,0,0);
      if(Math.round(s/1.2)%7===0){ for(const o of[-3.2,3.2]) fr.box(.3,5,.3,MAT.beam,o,2.5,0,0); fr.box(7,.35,.35,MAT.beam,0,5,0,0); }   // timber props over the rails
      if(Math.round(s/1.2)%21===10&&ugW(x)<.55){ fr.box(.26,.34,.26,UGM.lamp,2.9,3.6,0,0); lightSrc(x+Math.cos(ry)*2.9,y+3.6,z-Math.sin(ry)*2.9,0xffa040,24,1.3); } } }   // a stolen lantern
  for(const [x,z,ry,tip] of [[-702,-16,.4,0],[-752,12,1.9,.3],[-810,18,.8,1.2],[-858,-4,2.6,1.6]]){ const y=hAt(x,z), fr=new Frame(x,y,z,ry);   // wagons, the last ones twisted in the Borer's hall
    fr.box(1.6,1,2.4,UGM.iron,0,.9,0,1,tip*.5,0,tip); for(const [wx,wz] of [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]]) fr.box(.12,.5,.5,UGM.iron,wx,.3,wz,0); addSolid(x,z,1.6,2.4,ry,y+1.4); }
  for(const s of scatter(20,{x0:-780,x1:-664,z0:-110,z1:130},(x,z)=>ugFree(x,z,2),12)){ const r=RS(.7,1.6); new Frame(s.x,hAt(s.x,s.z)-.2,s.z,s.ry).geo(G('ugHeap',()=>jitter(new THREE.IcosahedronGeometry(1,1),.2)),MC(0x4a4038),0,r*.3,0,0,0,0,r*1.4,r*.6,r*1.4,true); } }   // heaps of stones the rats dug out
// ---------- Candlemoss's black lake (candles round it), Grubhollow's giant roots, the Borer's hall (crystals + rails + roots), the pits' rims
{ const C=CANDLEMOSS, y=hAt(C.x,C.z), m=new THREE.Mesh(new THREE.CircleGeometry(C.lake,20).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({color:0x050608,specular:0x2a3040,shininess:80})); m.position.set(C.x,y+1.6,C.z); scene.add(m);
  for(let i=0;i<18;i++){ const a=i/18*6.28, x=C.x+Math.sin(a)*(C.lake+2), z=C.z+Math.cos(a)*(C.lake+2), f=new Frame(x,hAt(x,z),z,0); f.cyl(.06,.07,.4,MC(0xe8e0c8),0,.2,0,5); f.box(.06,.1,.06,UGM.candle,0,.45,0,0); if(i%6===0) lightSrc(x,hAt(x,z)+.6,z,0xffd080,14,1.4); } }
{ const ROOT=MC(0x3a2a1e), root=(x,z,len,tilt,ry)=>new Frame(x,0,z,ry).geo(G('ugRoot',()=>jitter(new THREE.CylinderGeometry(.6,1.3,1,6,4),.15).translate(0,-.5,0)),ROOT,0,64,0,tilt,0,0,1,len,1,true);
  for(let i=0;i<34;i++){ const a=RS(0,6.28), r=RS(4,26); root(GRUBHOLLOW.x+Math.sin(a)*r,GRUBHOLLOW.z+Math.cos(a)*r,RS(30,62),RS(-.3,.3),RS(0,6)); }   // Grubhollow : roots hang to the floor
  for(let i=0;i<14;i++){ const a=RS(0,6.28), r=RS(8,UG_BORER.r); root(UG_BORER.x+Math.sin(a)*r,UG_BORER.z+Math.cos(a)*r,RS(25,50),RS(-.3,.3),RS(0,6)); }   // the Borer's hall : roots, crystals, rails
  for(let i=0;i<8;i++){ const a=i/8*6.28+.3, x=UG_BORER.x+Math.sin(a)*(UG_BORER.r-2), z=UG_BORER.z+Math.cos(a)*(UG_BORER.r-2), h=RS(10,22), col=pickS(CRY_COL);
    const m=new THREE.Mesh(G('ugCol',()=>new THREE.CylinderGeometry(1,1.3,1,6)),new THREE.MeshBasicMaterial({color:col})); m.scale.set(1.6,h,1.6); m.position.set(x,hAt(x,z)+h/2-1,z); scene.add(m); addSolid(x,z,3,3); }
  for(const [px,pz,pr] of UG_PITS) for(let i=0;i<10;i++){ const a=i/10*6.28, x=px+Math.sin(a)*(pr+2), z=pz+Math.cos(a)*(pr+2); new Frame(x,hAt(x,z),z,a).box(RS(.6,1.2),RS(.4,.9),RS(.6,1),UGM.rock,0,.3,0,1); }
  for(const [px,pz,pr] of UG_PITS){ const m=new THREE.Mesh(new THREE.CircleGeometry(pr+1,14).rotateX(-Math.PI/2),UGM.black); m.position.set(px,-12,pz); scene.add(m); } }   // no bottom to see
// =====================================================================================================================
// ---------- bodies
function makeRat(big){ const g=new THREE.Group(), u=g.userData, fur=MBM(big?0x6a5a4a:0x5a5048), skin=MBM(0xc89a8a), body=new THREE.Group(); g.add(body); u.body=body;
  part(G('ratB',()=>new THREE.SphereGeometry(.42,9,7).scale(1,1.35,.9)),fur,0,.95,0,body); if(big) part(G('ratApron',()=>new THREE.BoxGeometry(.6,.7,.08)),MBM(0x3a2a1e),0,.9,.36,body);
  const head=new THREE.Group(); head.position.set(0,1.55,.1); body.add(head); u.head=head; part(G('ratH',()=>new THREE.SphereGeometry(.26,8,6).scale(1,.9,1.1)),fur,0,0,0,head);
  part(G('ratSn',()=>new THREE.ConeGeometry(.13,.35,6).rotateX(Math.PI/2)),fur,0,-.05,.3,head); part(G('ratNose',()=>new THREE.SphereGeometry(.04,5,4)),skin,0,-.05,.47,head);
  for(const x of[-1,1]){ part(G('ratEar',()=>new THREE.CircleGeometry(.11,8)),skin,x*.16,.2,0,head).rotation.y=x*.5; part(G('ratEye',()=>new THREE.SphereGeometry(.03,5,4)),glowMat(0x100000,0xff3020,.6),x*.1,.06,.2,head); }
  part(G('ratHelm',()=>new THREE.SphereGeometry(.28,9,5,0,6.28,0,1.5)),UGM.iron,0,.06,0,head); part(G('ratCandle',()=>new THREE.CylinderGeometry(.03,.03,.16,5)),MC(0xe8e0c8),0,.35,0,head); part(G('ratFlame',()=>new THREE.SphereGeometry(.035,5,4)),UGM.candle,0,.46,0,head);
  const tail=part(G('ratTail',()=>new THREE.CylinderGeometry(.015,.05,1,5).translate(0,-.5,0)),skin,0,.7,-.35,body); tail.rotation.x=-2.2;
  u.legs=[-1,1].map(x=>{ const l=new THREE.Group(); l.position.set(x*.2,.55,0); body.add(l); part(G('ratLeg',()=>new THREE.CylinderGeometry(.07,.09,.55,5).translate(0,-.27,0)),fur,0,0,0,l); return l; });
  const hand=new THREE.Group(); hand.position.set(.42,1.15,.1); body.add(hand); u.hand=hand; part(G('ratArm',()=>new THREE.CylinderGeometry(.05,.06,.5,5).translate(0,-.25,0)),fur,0,0,0,hand);
  if(big){ part(G('ratWhip',()=>new THREE.CylinderGeometry(.015,.02,1.4,4).translate(0,-.7,0)),MBM(0x2a1a10),0,-.5,0,hand); }
  else { part(G('ratPickH',()=>new THREE.CylinderGeometry(.025,.025,.8,5).translate(0,-.4,0)),MAT.beam,0,-.4,0,hand); part(G('ratPick',()=>new THREE.BoxGeometry(.5,.06,.06)),UGM.iron,0,-.8,0,hand); part(G('ratSack',()=>new THREE.SphereGeometry(.22,6,5)),MC(0x8a7a5a),-.3,1.1,-.35,body); }
  if(big) g.scale.setScalar(1.25); return g; }
function animRat(g,speed,dt,t){ const u=g.userData; u.ph=(u.ph||0)+dt*(3+speed*2.4); const k=Math.min(1,speed/3); u.legs.forEach((l,i)=>l.rotation.x=Math.sin(u.ph+i*Math.PI)*.7*k);
  u.body.position.y=Math.abs(Math.sin(u.ph))*.06*k; u.swingT=Math.max(0,(u.swingT||0)-dt); u.hand.rotation.x=u.swingT>0?-2.4*Math.sin((1-u.swingT/(u.swingD||.4))*Math.PI):Math.sin(u.ph)*.4*k; }
function makeCrawler(){ const g=new THREE.Group(), u=g.userData, sh=MBM(0x3a3440), body=new THREE.Group(); g.add(body); u.body=body; body.position.y=.5;
  part(G('crwB',()=>new THREE.SphereGeometry(.55,9,6).scale(1.2,.5,1)),sh,0,0,0,body); const col=pickS(CRY_COL); u.cry=part(G('crwC',()=>new THREE.OctahedronGeometry(.6,0).scale(.7,1.6,.7)),new THREE.MeshBasicMaterial({color:col}),0,.6,0,body); u.col=col;
  u.legs=[]; for(let i=0;i<6;i++){ const s=i<3?-1:1, l=new THREE.Group(); l.position.set(s*.5,0,(i%3-1)*.35); l.rotation.z=s*.9; body.add(l); part(G('crwL',()=>new THREE.CylinderGeometry(.03,.05,.9,4).translate(0,-.45,0)),sh,0,0,0,l); u.legs.push(l); }
  for(const x of[-1,1]) part(G('crwP',()=>new THREE.ConeGeometry(.09,.5,4).rotateX(Math.PI/2)),sh,x*.3,0,.7,body); return g; }
function animCrawler(g,speed,dt,t){ const u=g.userData; u.ph=(u.ph||0)+dt*(4+speed*3); u.legs.forEach((l,i)=>l.rotation.x=Math.sin(u.ph+i*1.7)*.4*Math.min(1,speed/2)); }
function makeBorer(s,great){ const g=makeEel(), u=g.userData; g.scale.setScalar(s); g.traverse(m=>{ if(m.isMesh&&m!==u.jaw) m.material=MBM(great?0x6a5a50:0x8a7a6a); });
  const mouth=part(G('borM',()=>new THREE.TorusGeometry(.16,.04,5,10)),MC(0x6a6a66),0,0,.48,g); u.mouth=mouth; for(let i=0;i<8;i++){ const a=i/8*6.28; part(G('borT',()=>new THREE.ConeGeometry(.025,.1,4).rotateX(Math.PI/2)),MC(0xb8b0a0),Math.sin(a)*.14,Math.cos(a)*.14,.5,g); }
  if(great) u.segs.forEach((sg,i)=>{ if(i%2) part(G('borCry',()=>new THREE.OctahedronGeometry(.12,0).scale(.6,1.6,.6)),new THREE.MeshBasicMaterial({color:CRY_COL[i%4]}),0,.16,0,sg);
    if(i%3===1) part(G('borRail',()=>new THREE.BoxGeometry(.04,.03,.5)),UGM.rail,.15,.05,0,sg).rotation.y=.6; if(i%3===2) part(G('borRoot',()=>new THREE.TorusGeometry(.17,.025,4,8)),MC(0x3a2a1e),0,0,0,sg); });
  return g; }
function animBorer(g,dt,t,speed,up){ animSnake(g,dt,t,speed,.35); g.userData.mouth.rotation.z+=dt*4; g.rotation.x=lerp(g.rotation.x,up?-1.1:0,Math.min(1,dt*5)); }

// ---------- Miner Rat : in gangs. Pick, thrown stones. Make too much noise (one sees you) and the whole gallery comes. The Foreman makes them faster
function ratHaste(c){ for(const f of UG8.rats) if(f.vk==='ratforeman'&&!f.dead&&dxz(f.pos,c.pos)<VM('ratforeman').haste_m) return 1+VM('ratforeman').haste_pct/100; return 1; }
function ratBrain(c,dt,t,dx,dz,d){ const B=VB(c.vk), M=B.moves, A=B.attacks, fore=c.vk==='ratforeman', sp=M.speed_mps*(fore?1:ratHaste(c)); c.scd=(c.scd??vRS(1,3))-dt; c.alert=Math.max(0,(c.alert||0)-dt);
  if(c.state==='pwind'){ vFace(c,dx,dz,dt,6); if(c.t<=0){ c.state='recover'; c.t=.5; } return [0,0]; }
  const fight=vSees(c,M.sight_m,M.leash_m)||c.alert>0||vBusy(c)||c.state==='recover';
  if(!fight){ c.seen=false; if(vHome(c,dt,sp*.6)>2) return [sp*.6,0]; return [vWander(c,dt,6,1),0]; }
  if(!c.seen&&!fore){ c.seen=true; for(const o of UG8.rats) if(o!==c&&!o.dead&&dxz(o.pos,c.pos)<VM('minerrat').call_m){ o.alert=6; } beep(900,.15,'square',.03,0,1.5); }   // the squeak : the whole gallery comes
  c.seen=true;
  if(!vBusy(c)&&c.state!=='recover'&&c.scd<=0){
    if(!fore&&d>M.stone.range_m[0]&&d<M.stone.range_m[1]){ c.scd=M.stone.cd_s; c.g.userData.swingT=c.g.userData.swingD=.4; vFace(c,dx,dz,dt,20); setTimeout(()=>{ if(!c.dead) throwShot(c.pos.clone().add(V3(0,1.4,0)),{speed:M.stone.speed_mps,dmg:A.stone,min:0,color:0x6a6058,size:.18,glow:0}); },M.stone.wind_s*1000); return [0,0]; }
    if(fore&&d>M.powder.range_m[0]&&d<M.powder.range_m[1]){ c.state='pwind'; c.t=M.powder.wind_s; c.scd=M.powder.cd_s; bAoe(c,player.pos.x,player.pos.z,M.powder.radius_m,M.powder.wind_s+.2,A.powder,0,{col:0xff7a2a}); c.g.userData.swingT=c.g.userData.swingD=.5; return [0,0]; } }   // a pot of black powder
  const at=fore?'whip':'pick', m=M[at];
  return [bMelee(c,dt,{speed:sp,reach:m.reach_m,wind:m.wind_s,strike:.22,dmg:A[at],cd:m.cd_s,lunge:1.5,rec:.4,onWind:o=>{ o.g.userData.swingT=o.g.userData.swingD=m.wind_s+.2; }},dx,dz,d),0]; }
CREATURE_UPDATE.minerrat=CREATURE_UPDATE.ratforeman=(c,dt,t)=>mTick(c,dt,t,ratBrain,animRat);
// ---------- Crystal Crawler : hides in the crystal walls ; out when you come close. Pincers ; dead, its crystal bursts into shards
function crawlerBrain(c,dt,t,dx,dz,d){ const B=VB('crystalcrawler'), M=B.moves;
  if(c.state==='emerge'){ if(c.t<=0) c.state='chase'; return [0,0]; }
  if(player.dead||dxz(player.pos,c.home)>M.leash_m){ if(vHome(c,dt,M.speed_mps)<1.2){ mHold(c,'wall'); c.hp=c.max; c.seen=false; } return [M.speed_mps,0]; }
  c.seen=true; return [bMelee(c,dt,{speed:M.speed_mps,reach:M.pincers.reach_m,wind:M.pincers.wind_s,strike:.2,dmg:B.attacks.pincers,cd:M.pincers.cd_s,lunge:2,rec:.4},dx,dz,d),0]; }
CREATURE_UPDATE.crystalcrawler=(c,dt,t)=>{ if(c.dead&&c.hold==='wall'){ if(!player.dead&&GAME.state==='play'&&dxz(player.pos,c.home)<VM('crystalcrawler').sight_m){ vRevive(c,'emerge'); c.t=.6; burst(c.pos.clone().add(V3(0,.6,0)),c.g.userData.col,20,4,.6); } return; }
  mTick(c,dt,t,crawlerBrain,(g,s,dt,t)=>animCrawler(g,s,dt,t)); };
// ---------- Deep Borer : a blind 3 m worm. You hear it scratch, then it bursts out under you, bites a while, and goes back in
function borerSense(c){ return !player.dead&&GAME.state==='play'&&dxz(player.pos,c.home)<VM('deepborer').sense_m+10; }
CREATURE_UPDATE.deepborer=(c,dt,t)=>{ const B=VB('deepborer'), M=B.moves;
  if(c.dead&&c.hold==='under'){
    if(c.scrT>0){ c.scrT-=dt; if(c.scrT<=0){ const p=c.scrP; c.home.set(p.x,0,p.z); vRevive(c,'up'); c.t=M.up_s; c.st8T=0; c.angry=true; c.seen=true; vDirt(p,0x4a4038,24); } return; }   // out of the rock, where you stood
    c.ut=(c.ut??vRS(...M.under_s))-dt; if(c.ut>0||!borerSense(c)) return;
    c.ut=vRS(...M.under_s); c.scrP=player.pos.clone(); c.scrT=M.scratch_s; beep(160,M.scratch_s,'sawtooth',.03,0,.4); msg('<i>Something scratches under the rock...</i>',1.2);   // the scratching : a warning first
    bAoe(UG8.fx,c.scrP.x,c.scrP.z,M.burst.radius_m,M.scratch_s,B.attacks.burst,0,{col:0xc0b0a0}); return; }
  mTick(c,dt,t,(c,dt,t,dx,dz,d)=>{ if((c.st8T=(c.st8T||0)+dt)>M.up_s){ c.st8T=0; vDirt(c.pos,0x4a4038,16); mHold(c,'under'); return [0,0]; }
    if(c.state==='up') c.state='chase'; return [bMelee(c,dt,{speed:0,reach:M.bite.reach_m,wind:M.bite.wind_s,strike:.24,dmg:B.attacks.bite,cd:M.bite.cd_s,lunge:0,rec:.5,turn:3},dx,dz,d),0]; },(g,s,dt,t)=>animBorer(g,dt,t,2,true)); };
// ---------- The Great Borer (mini-boss, 40) : where the 3 paths meet, a combo of the three. Crystal rain from the roof, a charge down the rails
// (it dives into the rock and comes out somewhere else), roots that hold you 2 s. Its mouth : a ring of stone teeth that turns
function greatBrain(c,dt,t,dx,dz,d){ const B=VB('greatborer'), M=B.moves, A=B.attacks, N=B.minimum, H=UG_BORER; c.rcd=(c.rcd??3)-dt; c.ccd=(c.ccd??6)-dt; c.ocd=(c.ocd??5)-dt;
  const fight=!player.dead&&dxz(player.pos,H)<M.leash_m; bBossBar(c,fight&&c.seen);
  if(!fight){ bClearAoe(c); c.yOff=0; c.g.visible=true; if(vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; c.seen=false; c.hp=Math.min(c.max,c.hp+c.max*.05*dt); return [0,0]; }
  if(!c.seen&&dxz(player.pos,H)>H.r) return [0,0]; if(!c.seen){ c.seen=true; msg('The floor of the hall cracks. <b>The Great Borer</b> !',2.4); SHAKE=Math.max(SHAKE,.8); SFX.growl(); }
  if(c.state==='under'){ c.g.visible=false; if(c.t<=0){ const a=vRS(0,6.28); c.pos.set(H.x+Math.sin(a)*(H.r-6),0,H.z+Math.cos(a)*(H.r-6)); c.g.visible=true; vDirt(c.pos,0x4a4038,40); SHAKE=Math.max(SHAKE,.5); c.state='recover'; c.t=.8; } return [0,0]; }
  if(c.state==='dash'){ const k=1-c.t/c.dashT; c.pos.x=lerp(c.jfrom.x,c.jto.x,k); c.pos.z=lerp(c.jfrom.z,c.jto.z,k); if(c.t<=0){ c.state='under'; c.t=M.charge.under_s; vDirt(c.pos,0x4a4038,30); } return [14,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,2); if(c.t<=0){ if(c.state==='cwind'){ c.state='dash'; c.jfrom=c.pos.clone(); c.t=c.dashT; } else { c.state='recover'; c.t=.6; } } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.rcd<=0){ c.state='rwind'; c.t=M.rain.wind_s; c.rcd=M.rain.cd_s; for(let i=0;i<M.rain.count;i++){ const a=vRS(0,6.28), r=i?vRS(2,7):0; bAoe(c,player.pos.x+Math.sin(a)*r,player.pos.z+Math.cos(a)*r,M.rain.radius_m,M.rain.wind_s+i*.15,A.rain,N.rain,{col:pickS(CRY_COL)}); } beep(1200,.6,'triangle',.02,0,1.6); return [0,0]; }   // crystals fall from the roof
  if(c.ocd<=0){ c.state='owind'; c.t=M.roots.wind_s; c.ocd=M.roots.cd_s; bAoe(c,player.pos.x,player.pos.z,M.roots.radius_m,M.roots.wind_s,A.roots,N.roots,{col:0x8a6a3a,fx:()=>{ addEffect('grab',{s:M.roots.hold_s}); msg('Roots hold you !',1.2); }}); return [0,0]; }
  if(c.ccd<=0&&d>5){ const fx=dx/(d||1), fz=dz/(d||1), l=Math.min(H.r*1.6,d+10); c.state='cwind'; c.t=M.charge.wind_s; c.ccd=M.charge.cd_s; c.jto=V3(c.pos.x+fx*l,0,c.pos.z+fz*l); c.dashT=l/M.charge.speed_mps;
    for(let i=1;i<=6;i++){ const s=i/6*l; bAoe(c,c.pos.x+fx*s,c.pos.z+fz*s,2.2,M.charge.wind_s+c.dashT*i/6,A.charge,N.charge,{col:0xffb0a0}); } SFX.growl(); return [0,0]; }   // the charge down the rails
  return [bMelee(c,dt,{speed:M.speed_mps,reach:M.bite.reach_m,wind:M.bite.wind_s,strike:.25,dmg:A.bite,min:N.bite,cd:M.bite.cd_s,lunge:2,rec:.5,turn:3},dx,dz,d),0]; }
CREATURE_UPDATE.greatborer=(c,dt,t)=>{ if(c.dead) bBossBar(c,false); mTick(c,dt,t,greatBrain,(g,s,dt,t)=>animBorer(g,dt,t,s+1,false)); };

// ---------- the spawn
function spawnUnderground(){ const R=UNDERGROUND;
  UG8.fx=vSpawn('minerrat','minerrat',new THREE.Group(),WX0+6,WZ0+6,{calm:true}); UG8.fx.kind='ugfx'; CREATURE_UPDATE.ugfx=(c,dt)=>bTickAoe(c,dt);   // owns the warnings of the dead and the hidden : far off in the rock
  const top={x0:-780,x1:-666,z0:R.z0,z1:R.z1}, mid={x0:-870,x1:-740,z0:R.z0,z1:R.z1}, bot={x0:R.x0,x1:-850,z0:R.z0,z1:R.z1};
  for(const s of scatter(9,top,(x,z)=>ugFree(x,z,2)&&Math.hypot(x-UG_ARRIVE.mine.x,z-UG_ARRIVE.mine.z)>18,24)){ const n=3+Math.floor(rnd()*2), dp=ugW(s.x)/.4;
    for(let i=0;i<n;i++){ const a=i/n*6.28; UG8.rats.push(bSpawn('minerrat','minerrat',makeRat(false),s.x+Math.sin(a)*3,s.z+Math.cos(a)*3,{rad:.45,lockY:1,tall:1.8,fadeC:0x8a7a6a,diff:bDiff('minerrat',clamp(dp,0,1))})); }
    if(rnd()<.45) UG8.rats.push(bSpawn('ratforeman','ratforeman',makeRat(true),s.x+2,s.z-2,{rad:.55,lockY:1.2,tall:2.2,fadeC:0xd0a060,diff:bDiff('ratforeman',clamp(dp,0,1))})); }
  for(const s of scatter(18,mid,(x,z)=>ugFree(x,z,2)&&Math.hypot(x-UG_BORER.x,z-UG_BORER.z)>UG_BORER.r+6,14)){ const c=bSpawn('crystalcrawler','crystalcrawler',makeCrawler(),s.x,s.z,{rad:.7,lockY:.6,fadeC:0x9ad0f0,diff:bDiff('crystalcrawler',clamp((ugW(s.x)-.3)/.4,0,1))}); mHold(c,'wall'); c.onRevive=o=>mHold(o,'wall');
    c.onDie=o=>{ const S0=VM('crystalcrawler').shards; burst(o.pos.clone().add(V3(0,.8,0)),o.g.userData.col,30,6,.8); bAoe(UG8.fx,o.pos.x,o.pos.z,S0.radius_m,S0.wind_s,VB('crystalcrawler').attacks.shards,0,{col:o.g.userData.col}); o.g.userData.cry.visible=false; return false; }; }
  for(const s of scatter(8,bot,(x,z)=>ugFree(x,z,3)&&Math.hypot(x-UG_BORER.x,z-UG_BORER.z)>UG_BORER.r+4,26)){ const c=bSpawn('deepborer','deepborer',makeBorer(1,false),s.x,s.z,{rad:.6,lockY:.8,tall:2,fadeC:0xc0b0a0,noShove:true,diff:bDiff('deepborer',clamp((ugW(s.x)-.65)/.35,0,1))}); mHold(c,'under'); c.onRevive=o=>mHold(o,'under'); UG8.borers.push(c); }
  { const H=UG_BORER, c=bSpawn('greatborer','greatborer',makeBorer(4,true),H.x,H.z,{rad:2,lockY:1.2,tall:3,fadeC:0xffb0a0,noFlinch:true,away:60}); c.onHit=bStaggerOnCharged; UG8.borer=c;
    c.onDie=o=>{ bBossBar(o,false); st8().borer=true; msg('<b>The Great Borer</b> stops. Its teeth stop turning.',2.6); return false; }; } }
try{ spawnUnderground(); }catch(e){ console.error('[24] the Underground creatures could not spawn',e); }

// ---------- the ways in and out (each one a black screen of 1 s) ; a fall into a black pit sends you back up, hurt
function ugGo(x,z,yaw,then){ fade(true); setTimeout(()=>{ player.pos.set(x,0,z); player.pos.y=hAt(x,z); player.h=yaw; cam.yaw=yaw; cam.pos.set(x-Math.sin(yaw)*8,player.pos.y+5,z-Math.cos(yaw)*8); cam.look.copy(player.pos);
  camera.position.copy(cam.pos); farCullTick(cam.pos); fade(false); if(then) then(); },1000); }
const UG_WAYS={mine:{name:'the old mine',back:()=>{ const p=caveAt(0,40.5,0); return [p.x,p.z,Math.PI/2]; }},crystal:{name:'the crystal cave',back:()=>[UG_HOLES.crystal.x+5,UG_HOLES.crystal.z,Math.PI/2]},roots:{name:'the roots tunnel',back:()=>[UG_HOLES.roots.x+5,UG_HOLES.roots.z,Math.PI/2]}};
const ugIn=k=>{ const A=UG_ARRIVE[k]; st8().ug=Object.assign(st8().ug||{},{[k]:true}); ugGo(A.x-3,A.z,-Math.PI/2,()=>msg(k==='mine'?'The rails go down into the black. <b>The Underground</b> : the rat galleries.':k==='crystal'?'The crystals sing as you pass. <b>The Underground</b> : the crystal hall.':'Roots everywhere, wet, and spores floating. <b>The Underground</b> : the bottom. The hardest corner.',3)); };
for(const k of Object.keys(UG_ARRIVE)){ const A=UG_ARRIVE[k]; addInteract({pos:V3(A.x,hAt(A.x,A.z),A.z),r:2.6,label:()=>'Climb back up to the daylight ('+UG_WAYS[k].name+')',act:()=>{ const [x,z,y]=UG_WAYS[k].back(); ugGo(x,z,y); }});
  const fr=new Frame(A.x,hAt(A.x,A.z),A.z,Math.PI/2); fr.box(.3,4,.3,MAT.beam,-2,2,0,0); fr.box(.3,4,.3,MAT.beam,2,2,0,0); fr.box(4.6,.35,.35,MAT.beam,0,4,0,0); lightSrc(A.x,hAt(A.x,A.z)+3,A.z,0xffc080,20,1); }   // the way up : a timber frame and a lantern
{ const way=INTERACT.find(o=>{ try{ return o.label()==='The way down'; }catch(e){ return false; } }); if(way){ way.label=()=>'Go down the old mine'; way.act=()=>ugIn('mine'); } }   // your cave's way down (04e) now goes in
{ const H=UG_HOLES.crystal, y=hAt(H.x+3,H.z), fr=new Frame(H.x,y,H.z,H.ry), blue=new THREE.MeshBasicMaterial({color:0x6ad0ff});   // the doc west hole : a high narrow slit lined with blue crystals that sing
  fr.box(1.4,9,2.4,UGM.black,0,4.5,-.6,0); for(let i=0;i<16;i++){ const s=i<8?-1:1; fr.geo(G('ugSlitC',()=>new THREE.OctahedronGeometry(.4,0).scale(.6,1.8,.6)),blue,s*RS(.8,1.3),RS(.3,8),RS(-.2,.6),RS(-.4,.4),RS(0,3),s*.5,1,RS(.7,1.4),1,false); }
  lightSrc(H.x+2,y+3,H.z,0x6ad0ff,22,.6); addInteract({pos:V3(H.x+2,y,H.z),r:2.6,label:()=>'Squeeze into the crystal cave',act:()=>ugIn('crystal')}); }
{ const H=UG_HOLES.roots, y=hAt(H.x+3,H.z), fr=new Frame(H.x,y,H.z,H.ry);   // the doc east hole : hidden behind a cascade of fallen mushrooms
  fr.box(2.6,2.6,2.6,UGM.black,0,1.3,-.8,0); for(let i=0;i<7;i++){ const s=RS(1.2,2.6); fr.geo(G('ugMush',()=>new THREE.SphereGeometry(1,10,6,0,6.28,0,1.6)),MC(pickS([0x8a5aa0,0x6a4a8a,0xa07ab0])),RS(-2.2,2.2),RS(.2,3.4),RS(.6,2),RS(-.8,.8),RS(0,3),RS(-.8,.8),s,s*.5,s,true); }
  addInteract({pos:V3(H.x+3,y,H.z),r:2.8,label:()=>'Crawl in behind the fallen mushrooms',act:()=>ugIn('roots')}); }
const UG_T={sing:0,fell:false};
function ugTick(dt,t){ const P=player.pos;
  { const H=UG_HOLES.crystal, d=dxz(P,{x:H.x+3,z:H.z}); if(d<18){ UG_T.sing-=dt; if(UG_T.sing<=0){ UG_T.sing=.9; beep(pickS([880,990,1175,1320]),.6,'sine',.02*(1-d/18),0,1.2); } } }   // the crystals sing as you pass
  if(!inUG(P.x,P.z,.3)) return;
  if(P.y<-6&&!UG_T.fell&&!player.dead){ UG_T.fell=true; const A=Object.values(UG_ARRIVE).sort((a,b)=>dxz(a,P)-dxz(b,P))[0]; msg('You fall into the black...',1.6); hurtPlayer(60,P,0); ugGo(A.x-3,A.z,-Math.PI/2,()=>{ UG_T.fell=false; }); }
  if(Math.hypot(P.x-GRUBHOLLOW.x,P.z-GRUBHOLLOW.z)<40&&Math.random()<dt*8) SMOKEP.spawn(P.x+vRS(-14,14),P.y+vRS(.5,4),P.z+vRS(-14,14),vRS(-.2,.2),vRS(0,.2),vRS(-.2,.2),.5,.15,new THREE.Color(0xd8e0c0),1,0,0,.99);   // floating spores
  if(Math.random()<dt*2) SMOKEP.spawn(P.x+vRS(-8,8),P.y+vRS(2,6),P.z+vRS(-8,8),0,vRS(-.6,-.3),0,.4,.06,new THREE.Color(0x9aa0b0),1,0,0,.99); }   // dripping water
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) ugTick(dt,GAME.t); return r; }; }

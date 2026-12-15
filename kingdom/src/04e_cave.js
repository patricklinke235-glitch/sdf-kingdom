// ===================== 04e CAVE : your cave at the foot of the Peak (6.1, 6.6 #6), the first room and its Ember Crystals (7.14),
// the old mine tunnel and its rockslide (6.7 #3-#4), the Underfall pool, the lantern posts of the safe path (6.7 #2).
// Everything is built in place around CAVE (01e) : depth = metres into the rock (doc north), across = metres to the side.
// Tuning numbers come from data/balance.json "cave" (read at runtime, defaults here).
const CAVE_B=()=>(DATA.balance&&DATA.balance.cave)||{};
const caveD=p=>CAVE.x-p.x, caveA=p=>CAVE.z-p.z;                       // world point -> depth, across
const caveDir=(na,nd)=>V3(-nd,0,-na).normalize();                      // a direction given in (across, depth) -> world
const CF=new Frame(CAVE.x,CAVE.y,CAVE.z,CAVE.ry+Math.PI);              // local x = -across, local y = up from the cave floor, local z = depth
const cgeo=(geo,m,a,y,d,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,sh=true)=>CF.geo(geo,m,-a,y,d,rx,ry,rz,sx,sy,sz,sh);
const cbox=(w,h,dd,m,a,y,d,ry=0,sh=true,tile=0)=>CF.box(w,h,dd,m,-a,y,d,tile,0,ry,0,sh);
// rooms along the depth axis : half width and roof height above CAVE.y (y0 : the lowest floor, for the wall blocks)
const CAVE_ROOMS=[
  {id:'mouth',d0:.3,d1:2.7,hw:2.6,roof:3.15,nowall:true},
  {id:'entrance',d0:2.7,d1:7.5,hw:5,roof:3.9},           // the entrance, 10 x 6 m with the mouth (6.6 #6)
  {id:'corner',d0:7.5,d1:13,hw:6.2,roof:4.4},            // your corner
  {id:'passage',d0:13,d1:16,hw:1.25,roof:2.15},          // the low passage, you stoop (6.7 #3)
  {id:'first',d0:16,d1:30,hw:6,roof:2.9,dark:true,y0:-.5},// the first room, low (7.14)
  {id:'mine',d0:30,d1:32,hw:2.1,roof:2.55,dark:true,y0:-1.6},   // the old mine goes down (6.7 #4)
  {id:'mine',d0:32,d1:44,hw:2.1,roof:1.45,dark:true,y0:-1.6}];
function caveRoom(d){ for(const r of CAVE_ROOMS) if(d>=r.d0&&d<r.d1) return r; return null; }
function caveFloor(a,d){ const p=caveAt(a,d); return hAt(p.x,p.z)-CAVE.y; }
// ---------- materials : wet grey rock, the darker rock of the first room (#2E2620), the floor
function caveRockTex(tone,key){ return wtex('caverock|'+tone+key,256,256,(g,W,H)=>{ g.fillStyle=hx(tone); g.fillRect(0,0,W,H);
  for(let i=0;i<700;i++){ const r=3+Math.random()*16, x=Math.random()*W, y=Math.random()*H, e=.35+Math.random()*.7, ro=Math.random()*3; g.fillStyle=cs(tone,.62+Math.random()*.7); g.globalAlpha=.32;
    wrapDraw(W,H,x-r,y-r,r*2,r*2,(X,Y)=>{ g.beginPath(); g.ellipse(X+r,Y+r,r,r*e,ro,0,6.28); g.fill(); }); }
  g.globalAlpha=1; for(let i=0;i<22;i++){ let x=Math.random()*W, y=Math.random()*H; g.strokeStyle='rgba(0,0,0,.45)'; g.lineWidth=1+Math.random(); g.beginPath(); g.moveTo(x,y); for(let k=0;k<6;k++) g.lineTo(x+=(Math.random()-.5)*22,y+=(Math.random()-.5)*22); g.stroke(); }
  if(key!=='f') for(let i=0;i<14;i++){ const x=Math.random()*W; g.fillStyle='rgba(180,190,200,.07)'; g.fillRect(x,0,2+Math.random()*5,H); }   // wet streaks
  speckle(g,W,H,3500,.16,false,1.5); speckle(g,W,H,1500,.08,true,1.5); },2.2); }
const CAVE_M={ rock:wmat(caveRockTex(0x55525a,'g'),1,1,{roughness:.55,flatShading:true}), dark:wmat(caveRockTex(0x2e2620,'d'),1,1,{roughness:.6,flatShading:true}),
  floor:wmat(caveRockTex(0x3a3634,'f'),1,1,{roughness:.45}), black:MC(0x030303), root:MC(0x0c0a0a), fir:MC(0x1c3422),
  ember:()=>new THREE.MeshLambertMaterial({color:0x3a0e06,emissive:new THREE.Color(0xc2471e),emissiveIntensity:1.5,flatShading:true}) };
const CV_BLK=[0,1,2,3].map(i=>G('cvBlk'+i,()=>jitter(new THREE.BoxGeometry(1,1,1,3,3,3),.3)));
const CV_BLD=[0,1,2].map(i=>G('cvBld'+i,()=>jitter(new THREE.DodecahedronGeometry(1,1),.36)));
const CV_MOSS=[0,1].map(i=>G('cvMoss'+i,()=>{ const g=new THREE.IcosahedronGeometry(1,1); jitter(g,.3); g.scale(1,.3,1); return g; }));
const rk=(m,a,y,d,w,h,dd,ry=0,sh=true)=>cgeo(CV_BLK[Math.random()*4|0],m,a,y,d,0,ry,0,w,h,dd,sh);
const bld=(m,a,y,d,sx,sy,sz,sh=true)=>cgeo(CV_BLD[Math.random()*3|0],m,a,y,d,RS(-.3,.3),RS(0,6),RS(-.3,.3),sx,sy,sz,sh);
const moss=(a,y,d,s)=>cgeo(CV_MOSS[Math.random()*2|0],ISLE_TOP,a,y,d,RS(-.15,.15),RS(0,6),RS(-.15,.15),s,s,s,false);
function hangRoot(a,y,d,len){ const ph=RS(0,6), amp=RS(.08,.25); cgeo(trunkGeo(len,RS(.035,.06),.012,t=>[Math.sin(t*4+ph)*amp*t,Math.cos(t*3+ph)*amp*t],4),CAVE_M.root,a,y,d,Math.PI,RS(0,6),0,1,1,1,false); }
// a wall of rock blocks between across a0..a1 and depth d0..d1, from y0 (under the floor) up to h ; with its collider
function caveWall(m,a0,a1,d0,d1,y0,h,solid=true){ const wa=a1-a0, wd=d1-d0, along=wd>=wa, L=along?wd:wa, n=Math.max(1,Math.round(L/1.9)), st=L/n;
  for(let i=0;i<n;i++){ const t=(i+.5)*st, a=along?(a0+a1)/2:a0+t, d=along?d0+t:(d0+d1)/2; rk(m,a,(y0+h)/2-.4,d,(along?wa:st)*1.15,h-y0+1,(along?st:wd)*1.15,RS(-.05,.05)); }
  if(!solid) return null; const c=caveAt((a0+a1)/2,(d0+d1)/2); return addSolid(c.x,c.z,wd,wa,0,CAVE.y+h+8); }
const CAVE_SOL=[];
// ---------- the rooms : walls, roof, the rock that fills the cut above the roof
(function buildCaveShell(){ const T=1.7, R=CAVE_ROOMS;
  R.forEach((r,i)=>{ if(r.nowall) return; const m=r.dark?CAVE_M.dark:CAVE_M.rock, pv=R[i-1], nx=R[i+1], outer=Math.max(r.hw,pv&&!pv.nowall?pv.hw:0,nx?nx.hw:0)+T, y0=r.y0??0;
    for(const s of[-1,1]) CAVE_SOL.push(caveWall(m,s<0?-outer:r.hw,s<0?-r.hw:outer,r.d0,r.d1,y0,r.roof+.3));
    // the roof : jittered slabs, their underside at the roof height
    const n=Math.max(1,Math.round((r.d1-r.d0)/2.2)), st=(r.d1-r.d0)/n;
    for(let k=0;k<n;k++){ const d=r.d0+(k+.5)*st; rk(m,0,r.roof+.62,d,(outer+.4)*2,1.15,st*1.18,RS(-.04,.04)); }
    // fill the cut in the cliff above the roof, up to the rock on both sides
    for(let k=0;k<n;k++){ const d=r.d0+(k+.5)*st, top=Math.max(caveFloor(-outer-.3,d),caveFloor(outer+.3,d),r.roof+3)+1.2, y1=r.roof+1.1;
      cbox((outer+.6)*2,top-y1,st+.05,m,0,(top+y1)/2,d,0,false,3); }
  });
  // the end of the old mine : black, then rock
  CAVE_SOL.push(caveWall(CAVE_M.dark,-2.1-T,2.1+T,44,45.6,-1.6,1.45+3));
  cbox(4.3,3.4,.2,CAVE_M.black,0,-.2,43.9,0,false);
})();
// ---------- the mouth : a low opening in the cliff, black roots hanging, violet moss (6.1)
(function buildCaveMouth(){ const m=CAVE_M.rock;
  rk(m,0,3.62,1.5,5.6,.95,2.6);                                   // the lintel, its underside at about 3.15
  for(const s of[-1,1]){
    bld(m,s*4.1,1.1,1.6,1.3,2.1,1.3); bld(m,s*3.9,3.5,1.7,1.4,1.3,1.4); bld(m,s*7.1,1.4,1.9,2.2,2.7,1.7); bld(m,s*10.7,1.3,2.4,2.4,2.4,2.1);
    bld(m,s*6,5.4,3.1,2.8,2.3,2.4); bld(m,s*10.2,4.8,4,2.6,2.5,2.6); bld(m,s*5.2,8.3,5.4,3.4,2.3,3); bld(m,s*12.6,3.2,4.4,2,3,2.4);
    const c=caveAt(s*7.55,1.5); CAVE_SOL.push(addSolid(c.x,c.z,2.4,9.9,0,CAVE.y+12)); }
  bld(m,0,6,2.7,3.4,2.2,2.3); bld(m,0,8.7,4.6,5,2.5,3);
  for(let i=0;i<11;i++) hangRoot(RS(-2.3,2.3),3.25,RS(.6,1.4),RS(.6,1.7));   // over the opening : short, you pass under them
  for(let i=0;i<14;i++){ const s=Math.random()<.5?-1:1; hangRoot(s*RS(3,9),RS(4.5,7.5),RS(.2,.9),RS(1.4,3.6)); }
  for(let i=0;i<4;i++) hangRoot(RS(-3,3),3.85,RS(3.2,6.5),RS(.5,1.1));   // a few inside the entrance
  for(const [a,y,d,s] of [[-4.4,4.3,1.2,.8],[4.6,4.2,1.1,.7],[-7.2,4,1.3,1],[7.4,4.1,1.5,.9],[0,4.3,.9,1.1],[-1.8,4.1,.95,.6],[2,4.15,1,.65],[-10.5,3.6,1.6,1],[10.8,3.5,1.9,.9],[-5.8,7.6,2.6,1.2],[6.2,7.4,2.9,1.1],[0,9.9,3.4,1.4],[-3.5,.2,.4,.8],[3.6,.2,.3,.7],[-6.4,.25,.6,.9],[6.8,.25,.5,1]]) moss(a,y,d,s);
  // the two lantern posts at the mouth, the end of the safe path ; their arms lean over the way in
  for(const s of[-1,1]){ const p=caveAt(s*4.2,-2.4); lampPost(p.x,p.z,s>0?0:Math.PI); }
})();
// ---------- the floor : one skin of wet rock that follows the ground (the ramp down into the mine included)
(function buildCaveFloor(){ const NA=14, pos=[], uv=[], idx=[]; let rows=0;
  for(let d=.5;d<=44.01;d+=.5){ const r=caveRoom(d), hw=(r?r.hw:2.6)+.5, cf=caveFloor(0,d);
    for(let i=0;i<=NA;i++){ const a=-hw+2*hw*i/NA, p=caveAt(a,d), y=Math.min(hAt(p.x,p.z),CAVE.y+cf+.5)+.04; pos.push(p.x,y,p.z); uv.push(p.x/3,p.z/3); } rows++; }
  for(let j=0;j<rows-1;j++) for(let i=0;i<NA;i++){ const k=j*(NA+1)+i; idx.push(k,k+NA+1,k+1,k+1,k+NA+1,k+NA+2); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  const n=g.attributes.normal; let up=0; for(let i=0;i<n.count;i++) up+=n.getY(i); if(up<0){ idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
  new Frame(0,0,0,0).geo(g,CAVE_M.floor,0,0,0,0,0,0,1,1,1,false); })();
// ---------- your corner (6.1) : the fire, the bench (04_town), the mannequin, the SDF wall, the machine spot, the Rag Stash, your sleeping corner, water on the rock
const CAVE_FIRE=caveAt(-1.6,10.4,.35);
(function buildCaveCorner(){ const fa=-1.6, fd=10.4, logG=G('cvLog',()=>new THREE.CylinderGeometry(.08,.1,1.1,6));
  for(let i=0;i<10;i++){ const t=i/10*6.28; bld(CAVE_M.rock,fa+Math.cos(t)*.78,.08,fd+Math.sin(t)*.78,.2,.16,.2); }
  for(let i=0;i<4;i++){ const t=i/4*6.28+.4; cgeo(logG,MAT.beam,fa+Math.cos(t)*.25,.2,fd+Math.sin(t)*.25,Math.PI/2-.35,-t,0); }
  cgeo(G('cvEmb',()=>new THREE.CylinderGeometry(.42,.48,.06,9)),MAT.ember,fa,.05,fd,0,0,0,1,1,1,false);
  FIRES.push({x:CAVE_FIRE.x,y:CAVE_FIRE.y,z:CAVE_FIRE.z,s:.9}); lightSrc(CAVE_FIRE.x,CAVE_FIRE.y+.9,CAVE_FIRE.z,0xff7a2a,45,2.5).cave=true;
  { const c=caveAt(fa,fd); addSolid(c.x,c.z,1.5,1.5,0,CAVE.y+.7); }
  for(let i=0;i<6;i++) cgeo(logG,MAT.plankD,-2.6+(i%3)*.2,.1+(i>2?.17:0),12.35,0,0,Math.PI/2);   // firewood
  // the bench is 04_town's buildCaveBench (at BENCH) ; a stool, scraps and a basket around it
  cgeo(G('cvStool',()=>new THREE.CylinderGeometry(.22,.2,.48,8)),MAT.plankD,1.7,.24,8.7);
  for(const [a,d,c] of [[1.9,7.2,0x7a2a24],[2.2,9.6,0xcdbf9c],[3.9,8.6,0x4f5d4a]]) cbox(.32,.015,.24,MC(c),a,.012,d,RS(0,3),false);
  cgeo(G('cvBasket',()=>new THREE.CylinderGeometry(.3,.24,.32,9,1,true)),FM('cvBask',burlapTex(0x7a6440,false,'b'),{side:THREE.DoubleSide}),3.8,.16,7.3);
  // the mannequin : a dress form on a tripod
  { const a=4.4, d=10.6, mf=FM('cvMq',burlapTex(0xb8a888,false,'m')); MANNEQUIN=caveAt(a,d,0);
    for(let i=0;i<3;i++){ const t=i/3*6.28; cgeo(G('cvLeg',()=>new THREE.CylinderGeometry(.025,.03,.75,5)),MAT.beam,a+Math.cos(t)*.2,.33,d+Math.sin(t)*.2,Math.sin(t)*.45,0,-Math.cos(t)*.45); }
    cgeo(G('cvPole',()=>new THREE.CylinderGeometry(.025,.025,.6,5)),MAT.beam,a,.9,d);
    cgeo(G('cvTorso',()=>{ const g=new THREE.CylinderGeometry(.2,.17,.62,10); g.scale(1,1,.7); return g; }),mf,a,1.45,d);
    cgeo(G('cvHip',()=>{ const g=new THREE.SphereGeometry(.19,10,6,0,6.28,Math.PI/2,Math.PI/2); g.scale(1,.5,.72); return g; }),mf,a,1.14,d);
    cgeo(G('cvNeck',()=>new THREE.CylinderGeometry(.05,.09,.14,8)),mf,a,1.82,d);
    cbox(.46,.5,.05,MC(0x5a2a24),a,1.42,d-.14,0,false); }      // a scrap of flannel pinned on it
  // the SDF wall : the mark painted in chalk on a flat face of the rock
  { const a=5.95, d=11.1; cbox(.4,1.7,2.8,CAVE_M.rock,a+.15,2.05,d,0,true);
    const t=canvasTex(256,128,g=>{ g.clearRect(0,0,256,128); drawSDF(g,128,66,104,'#efe9df',1.5); g.globalCompositeOperation='destination-out'; for(let i=0;i<600;i++){ g.globalAlpha=Math.random()*.7; g.fillRect(Math.random()*256,Math.random()*128,2+Math.random()*4,1+Math.random()*2); } });
    const m=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.1),new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false})); m.position.copy(caveAt(a-.07,d,2.1)); m.rotation.y=-Math.PI/2; scene.add(m); SDF_WALL=m; }
  // the Rag Stash (6.4.1, level 1) : rag bundles tied with rope on a pallet
  { const a=-5, d=8.4; cbox(1.4,.12,.95,MAT.plankD,a,.06,d,0,true,.8);
    for(const [x,z,c,s,y] of [[-.35,-.2,0x6a5a48,.36,0],[.3,-.15,0x7a2a24,.32,0],[0,.22,0x4f5d4a,.34,0],[.05,-.05,0xcdbf9c,.28,.3]])
      cgeo(G('cvBundle',()=>{ const g=new THREE.SphereGeometry(1,8,6); jitter(g,.18); g.scale(1,.7,.85); return g; }),FM('cvRag|'+c,clothTex(c).map),a+x,.12+s*.6+y,d+z,0,RS(0,6),0,s,s,s);
    cgeo(G('cvRope',()=>new THREE.TorusGeometry(.34,.025,4,12)),MAT.rope,a,.36,d,Math.PI/2,0,0);
    crate(CF,5.4,0,9.7,.55,.3); sack(CF,5.7,0,9.0);
    const c=caveAt(a,d); addSolid(c.x,c.z,1,1.45,0,CAVE.y+1.1); }
  // your sleeping corner : an old blanket on fir branches, your bag for a pillow (decor only : nobody sleeps, 6.1)
  { const a=-4.6, d=11.7;
    for(let i=0;i<9;i++) cgeo(G('cvFir',()=>{ const g=new THREE.ConeGeometry(.28,1.3,5); g.scale(1,1,.35); return g; }),CAVE_M.fir,a+RS(-.4,.4),.08,d+RS(-.9,.9),Math.PI/2,RS(-.4,.4),0,1,1,1,false);
    cbox(1.05,.05,1.75,FM('cvBlanket',fabTex('flannel',0x6a5848,false)),a+.05,.2,d+.1,.08,false); sack(CF,-a-.05,.05,d+1.05); }
  // water running on the rock, and its puddle
  { const a=-4.62, d=4.6, f=new THREE.Mesh(new THREE.PlaneGeometry(.9,3.3),FALL_M); f.position.copy(caveAt(a,d,1.65)); f.rotation.y=-Math.PI/2; scene.add(f);
    const p=new THREE.Mesh(new THREE.CircleGeometry(.85,14),SM({color:0x0c141c,roughness:.08,metalness:.35})); p.rotation.x=-Math.PI/2; p.position.copy(caveAt(-4.1,4.7,.07)); p.scale.set(1,1.4,1); scene.add(p); }
  for(const [a,d,s] of [[-4.6,7.9,.7],[5.6,12.5,.8],[-5.6,12.8,.6],[0,13,.7],[4.4,3,.5]]) bld(CAVE_M.rock,a,.1,d,s,s*.6,s);
})();
// ---------- the machine spot : a flat rock with a chalk outline, empty until you set the machine up (S.st.machine)
const CAVE_MACHINE=(()=>{ const a=3.3, d=12.15, spot=caveAt(a,d,0);
  cbox(1.35,.28,.8,CAVE_M.rock,a,.14,d,0,true); for(const [w,dd,x,z] of [[1.15,.03,0,-.3],[1.15,.03,0,.3],[.03,.63,-.56,0],[.03,.63,.56,0]]) cbox(w,.01,dd,MC(0xd8d2c4),a+x,.285,d+z,0,false);
  const g=new THREE.Group(); g.position.set(spot.x,spot.y+.28,spot.z); g.rotation.y=CAVE.ry+Math.PI; g.visible=false; scene.add(g);
  const add=(geo,m,x,y,z,rx=0,rz=0)=>{ const me=new THREE.Mesh(geo,m); me.position.set(x,y,z); me.rotation.set(rx,0,rz); me.castShadow=true; g.add(me); return me; };
  for(const s of[-1,1]){ add(boxGeo(.06,.7,.5),MAT.iron,s*.45,.35,0); add(boxGeo(.06,.05,.62),MAT.iron,s*.45,.03,0); }
  add(boxGeo(1.05,.05,.55),MAT.plank,0,.73,0); add(boxGeo(.9,.04,.3),MAT.iron,0,.12,.05,.25,0);
  add(new THREE.TorusGeometry(.2,.025,5,14),MAT.iron,-.38,.38,-.05,0,Math.PI/2);
  add(boxGeo(.44,.12,.16),MAT.iron,0,.82,0); add(boxGeo(.08,.24,.14),MAT.iron,-.2,.94,0); add(boxGeo(.4,.08,.13),MAT.iron,-.02,1.08,0); add(boxGeo(.07,.2,.1),MAT.iron,.16,.99,0);
  add(new THREE.CylinderGeometry(.06,.06,.04,10),MAT.metal,.24,.98,0,0,Math.PI/2);
  const sol=setSolid(addSolid(spot.x,spot.z,.8,1.2,0,CAVE.y+1.2),false);
  return {spot,g,sol,on:false}; })();
function caveSetMachine(on){ const M=CAVE_MACHINE; M.on=!!on; M.g.visible=M.on; setSolid(M.sol,M.on); }
addInteract({pos:CAVE_MACHINE.spot,r:1.9,label:()=>{ const m=S.st.machine; return m==='placed'?'Sew at your machine':m==='bag'?'Set up your sewing machine':'The flat rock'; },
  act:()=>{ const m=S.st.machine;
    if(m==='placed'){ openSew(); return; }
    if(m==='bag'){ S.st.machine='placed'; S.st.base='cave'; caveSetMachine(true); SFX.sew(); msg('(The Treadle Machine sits on the flat rock. It fits.)',3); renderGoals(); return; }
    say('',['(A flat rock with a chalk outline. The right size for a sewing machine. You do not have one yet.)']); }});
const CAVE_STASH=addInteract({pos:caveAt(-5,8.4,0),r:1.9,label:()=>'The Rag Stash',act:()=>say('',['(The Rag Stash. Your rags, tied with rope. Room for 60 things.)'])});   // the chest step (6.4.1) replaces act
addInteract({pos:caveAt(-4.6,11.7,0),r:1.8,label:()=>'Your sleeping corner',act:()=>say('',['(An old blanket on fir branches, your bag for a pillow. It smells of wet dog.)','(Nobody sleeps. Not here, not anywhere.)'])});
// ---------- the first room (7.14) : low, darker rock, three Ember Crystals (#C2471E) that you strike loose
const CAVE_VEINS=[];
(function buildFirstRoom(){ const m=CAVE_M.dark;
  for(const [a,d,s] of [[-5,17.3,.55],[5.2,18.2,.6],[4.9,28.4,.5],[-5.3,26.3,.65],[5.3,20.8,.45],[-2.2,16.6,.4]]) cgeo(G('cvMite',()=>jitter(new THREE.ConeGeometry(.5,1.6,6,3),.12)),m,a,s*.75,d,0,RS(0,6),0,s,s*RS(.8,1.3),s);
  for(const [a,d] of [[-3,19],[2.5,22],[-1,25.5],[3.4,26.5],[-4,22.8],[1,18.4],[4.2,16.8]]){ const s=RS(.35,.7); cgeo(G('cvTite',()=>{ const g=jitter(new THREE.ConeGeometry(.3,1,5,2),.08); g.rotateX(Math.PI); return g; }),m,a,2.9-s*.5,d,0,RS(0,6),0,s,s,s,false); }
  for(let i=0;i<9;i++) hangRoot(RS(-5,5),2.85,RS(17,29),RS(.4,1.2));
  for(let i=0;i<16;i++){ const s=Math.random()<.5?-1:1; bld(m,s*RS(4.4,5.6),.05,RS(16.5,29.5),RS(.18,.4),RS(.12,.25),RS(.18,.4)); }
  for(const [a,d,r] of [[1.5,20,.7],[-2.4,23.4,.5]]){ const p=new THREE.Mesh(new THREE.CircleGeometry(r,12),SM({color:0x0c0e12,roughness:.06,metalness:.4})); p.rotation.x=-Math.PI/2; p.position.copy(caveAt(a,d,caveFloor(a,d)+.07)); scene.add(p); }
  for(const [x,z] of [[-1,0],[1.2,.4]]) cgeo(G('cvBone',()=>new THREE.CylinderGeometry(.03,.025,.5,5)),MC(0xcfc6b0),3+x*.4,.04,19.5+z,Math.PI/2,RS(0,3),0);
  // the three veins : on the left wall, the right wall, and the back wall beside the mine
  for(const [a,d,y,na,nd] of [[-6,19.6,.9,1,0],[6,24.1,1.25,-1,0],[-4.3,30,1.05,0,-1]]){
    const n=caveDir(na,nd), base=caveAt(a,d,y), mat=CAVE_M.ember(), g=new THREE.Group(); g.position.copy(base); scene.add(g);
    const lump=new THREE.Mesh(CV_BLD[0],m); lump.scale.set(.55,.5,.55); lump.position.copy(n).multiplyScalar(-.2); g.add(lump);
    const up=V3(0,1,0); for(let i=0;i<5;i++){ const c=new THREE.Mesh(CRY_V[i%3],mat), dir=n.clone().multiplyScalar(.85).add(V3(RS(-.45,.45),RS(.2,.8),RS(-.45,.45))).normalize();
      c.quaternion.setFromUnitVectors(up,dir); c.scale.setScalar(i?RS(.16,.24):.3); c.position.copy(n).multiplyScalar(.1).add(V3(RS(-.15,.15),RS(-.15,.15),RS(-.15,.15))); c.castShadow=true; g.add(c); }
    const lp=base.clone().addScaledVector(n,.7), light=lightSrc(lp.x,lp.y+.3,lp.z,0xd2501e,14,0); light.cave=true;
    const hit=caveAt(a+na,d+nd,0), drop=caveAt(a+na*1.7,d+nd*1.7,0);
    const v={g,mat,base,n,light,pow:14,hit,drop,hits:0,gone:false,t:0,shake:0,flash:0,ph:RS(0,6)}; CAVE_VEINS.push(v);
    addInteract({pos:hit,r:1.9,label:()=>'Strike the Ember Crystal loose',act:()=>caveVeinHit(v),when:()=>!v.gone}); }
})();
function caveVeinHit(v){ if(v.gone) return; const B=CAVE_B(); v.hits++; v.shake=1; v.flash=1; SFX.hit(); const tip=v.base.clone().addScaledVector(v.n,.4); sparks(tip,22,0xff7a3a,6);
  if(v.hits<(B.ember_hits??3)) return;
  v.gone=true; v.g.visible=false; v.light.power=0; v.t=B.ember_respawn_s??600; SFX.forge(); burst(tip,0xc2471e,60,7,1.1); dropLoot(v.drop.clone(),'ember'); }
// a punch that lands on a vein counts as a hit (one per swing)
{ const _strike=strike; strike=function(sw){ const r=_strike(sw);
  if(sw&&!sw.cave){ const fx=Math.sin(player.h), fz=Math.cos(player.h);
    for(const v of CAVE_VEINS){ if(v.gone) continue; const dx=v.hit.x-player.pos.x, dz=v.hit.z-player.pos.z, d=Math.hypot(dx,dz); if(d>1.6) continue;
      const tx=v.base.x-player.pos.x, tz=v.base.z-player.pos.z; if((tx*fx+tz*fz)/(Math.hypot(tx,tz)||1)<.35) continue; sw.cave=true; caveVeinHit(v); break; } }
  return r; }; }
// what the beasts of the first room need (they are built in 06c_valley_creatures.js) : the room box and their spots
const CAVE_FIRST={d0:16.5,d1:29.5,hw:5.3,y:CAVE.y,center:caveAt(0,23,0),
  spots:[caveAt(-2.5,19.5,0),caveAt(2.8,21.5,0),caveAt(-1.5,26,0),caveAt(3,27.2,0)],
  inside:(x,z,pad=0)=>{ const d=CAVE.x-x, a=CAVE.z-z; return d>16.5-pad&&d<29.5+pad&&Math.abs(a)<5.3+pad; }};
// ---------- the old mine (6.7 #4) : timber props, rusty rails, a stolen lantern, and the rockslide
(function buildMine(){
  for(let d=30.8;d<43.6;d+=1.5){ const r=caveRoom(d), f=caveFloor(0,d), h=r.roof-f;
    for(const s of[-1,1]) cgeo(G('cvProp',()=>new THREE.CylinderGeometry(.09,.11,1,6)),MAT.beam,s*1.85,f+h/2,d,0,0,s*.04,1,h,1);
    cbox(4,.18,.2,MAT.beam,0,r.roof-.12,d,0,false); }
  for(let d=30.2;d<43.6;d+=.7){ const f=caveFloor(0,d); cbox(1.5,.07,.2,MAT.plankD,0,f+.04,d,RS(-.06,.06),false); }
  for(let d=30;d<43.5;d+=1){ const f0=caveFloor(0,d), f1=caveFloor(0,d+1), tilt=-Math.atan2(f1-f0,1);
    for(const s of[-1,1]) CF.box(.07,.08,1.02,MAT.iron,-s*.55,(f0+f1)/2+.11,d+.5,0,tilt,0,0,false); }
  { const r=caveRoom(33.5); lantern(CF,-1.55,r.roof-.45,33.5,true); const L=LIGHT_SRC[LIGHT_SRC.length-1]; L.cave=true; L.power=14; }   // a lantern the miner rats left
  { const f=caveFloor(1.2,33); cbox(.85,.55,1.2,MAT.plankD,1.15,f+.42,33.2,.12); for(const [x,z] of [[-.33,-.4],[.33,-.4],[-.33,.4],[.33,.4]]) cgeo(G('cvWheel',()=>new THREE.CylinderGeometry(.13,.13,.06,10)),MAT.iron,1.15+x,f+.13,33.2+z,0,0,Math.PI/2); }
})();
const CAVE_SLIDE=(()=>{ const g=new THREE.Group(); scene.add(g); const c0=caveAt(0,36.2,caveFloor(0,36.2)); g.position.copy(c0);
  for(let i=0;i<14;i++){ const m=new THREE.Mesh(CV_BLD[i%3],CAVE_M.dark), s=i<6?RS(.8,1.1):RS(.35,.7), p=caveAt(RS(-1.7,1.7),36.2+RS(-.9,.9),0).sub(caveAt(0,36.2,0));
    m.position.set(p.x,(i<6?.6:RS(1.2,2)),p.z); m.scale.set(s,s*RS(.7,1),s); m.rotation.set(RS(0,3),RS(0,3),0); m.castShadow=true; m.receiveShadow=true; g.add(m); }
  const sol=addSolid(c0.x,c0.z,2.6,4.6,0,CAVE.y+3); return {g,sol,open:false,t:0}; })();
function caveClearRockslide(){ const R=CAVE_SLIDE; if(R.open) return; R.open=true; R.t=1; setSolid(R.sol,false); }   // the miner rats clear it once Hobb has his coat (6.7 #4)
addInteract({pos:caveAt(0,34.4,0),r:2.4,label:()=>'The rockslide',when:()=>!CAVE_SLIDE.open,act:()=>say('',['(Rock, floor to roof. The old mine goes on behind it, down into the dark.)'])});
addInteract({pos:caveAt(0,42.6,0),r:2.2,label:()=>'The way down',when:()=>CAVE_SLIDE.open,act:()=>say('',['(The rails go on down into the black. The Underground. Not today.)'])});
// ---------- the Underfall : a waterfall down the cliff into a pool, a little doc west of the cave
(function buildUnderfall(){ const U=UNDERFALL, y0=hAt(U.x,U.z), px=U.x-2.5, x0=U.x-6.6, x1=U.x-25, N=26, pos=[], uv=[], idx=[];
  for(let i=0;i<=N;i++){ const t=i/N, x=lerp(x0,x1,t), w=lerp(3.2,2,t); for(const s of[-1,1]){ const z=U.z+s*w/2; pos.push(x,Math.max(hAt(x,z),hAt(x,U.z))+.45,z); uv.push(s<0?0:1,lerp(.62,1,t)); } }
  for(let i=0;i<N;i++){ const k=i*2; idx.push(k,k+1,k+2,k+1,k+3,k+2); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx);
  const fall=new THREE.Mesh(g,FALL_M); fall.frustumCulled=false; scene.add(fall);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(4.3,30),SM({color:0x0a1a28,roughness:.08,metalness:.45,transparent:true,opacity:.93})); pool.rotation.x=-Math.PI/2; pool.position.set(px,y0+.12,U.z); scene.add(pool);
  const fr=new Frame(px,y0,U.z,0); for(let i=0;i<13;i++){ const t=i/13*6.28+RS(-.1,.1), s=RS(.5,1.1); fr.geo(CV_BLD[i%3],CAVE_M.rock,Math.cos(t)*4.6,s*.3,Math.sin(t)*4.6,RS(0,3),RS(0,3),0,s*1.2,s*.7,s); }
  for(let i=0;i<6;i++){ const t=RS(0,6.28); fr.geo(CV_MOSS[i%2],ISLE_TOP,Math.cos(t)*5.2,.3,Math.sin(t)*5.2,0,RS(0,6),0,.9,.9,.9,false); }
  lightSrc(px,y0+2.2,U.z,0x6a8cff,16,0); })();
// ---------- the lantern posts of the safe path (6.7 #2), every ~28 m, on alternate sides
(function caveLampPosts(){ const P=CAVEPATH.pts, half=CAVEPATH.w/2+.9, SP=CAVE_B().lamp_spacing_m??28, mouth=caveAt(0,-2); let acc=0, side=1;
  const ok=(x,z,h)=>{ if(hAt(x,z)<1||Math.abs(hAt(x,z)-h)>1.6||solidAt(x,z,.9)) return false; const n=roadNear(x,z); if(n.r&&n.r!==CAVEPATH&&n.d<n.r.w/2+.6) return false;
    for(const p of padsAt(x,z)) if(inPad(p,x,z,.4)) return false; return true; };
  for(let i=1;i<P.length-1;i++){ acc+=Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z); if(acc<SP) continue;
    if(Math.hypot(P[i].x+4,P[i].z-40)<30||Math.hypot(P[i].x-mouth.x,P[i].z-mouth.z)<18) continue;
    const dx=P[i+1].x-P[i-1].x, dz=P[i+1].z-P[i-1].z, L=Math.hypot(dx,dz)||1, nx=-dz/L, nz=dx/L;
    for(const sd of[side,-side]){ const x=P[i].x+nx*half*sd, z=P[i].z+nz*half*sd; if(!ok(x,z,P[i].h)) continue; lampPost(x,z,Math.atan2(-nx*sd,-nz*sd)); acc=0; side=-side; break; } } })();
// ---------- inside : the cave is dark at any hour, its own lights burn at full power ; the camera stays under the roof
const CAVE_FOG=new THREE.Color(0x14100d);
CAVE.k=0;
let caveSeen1=false;
function caveTick(dt){ if(GAME.state==='title') return; const p=player.pos, d=caveD(p), a=caveA(p), t=GAME.t;
  const inside=d>2.4&&d<45&&Math.abs(a)<7.5; CAVE.k=lerp(CAVE.k,inside?smooth(clamp((d-2.2)/3.2,0,1)):0,Math.min(1,dt*3)); const k=CAVE.k;
  if(k>.002){ scene.fog.color.lerp(CAVE_FOG,k*.9); scene.fog.density=lerp(scene.fog.density,.016,k); hemi.intensity*=1-.62*k; moon.intensity*=1-.9*k; }
  const nk=.35+.65*smooth(S.nightK); LPOOL.forEach((l,i)=>{ const s=near8[i]; if(s&&s.cave) l.intensity/=nk; });
  for(const v of CAVE_VEINS){
    if(v.gone){ v.t-=dt; if(v.t<=0&&dxz(p,v.drop)>14){ v.gone=false; v.hits=0; v.g.visible=true; v.light.power=v.pow; } continue; }
    v.flash=Math.max(0,v.flash-dt*5); v.shake=Math.max(0,v.shake-dt*4); v.mat.emissiveIntensity=1.35+.28*Math.sin(t*1.6+v.ph)+v.flash*3;
    v.g.position.copy(v.base); if(v.shake>0) v.g.position.add(V3(RS(-1,1),RS(-1,1),RS(-1,1)).multiplyScalar(.05*v.shake)); }
  const R=CAVE_SLIDE; if(!R.open&&S.st&&(S.st.hobb>=2||S.st.gateOpen)) caveClearRockslide();
  if(R.open&&R.t>0){ R.t=Math.max(0,R.t-dt*.6); R.g.position.y-=dt*1.2; if(R.t<=0) R.g.visible=false; }
  if(S.st&&S.st.machine==='placed'&&!CAVE_MACHINE.on) caveSetMachine(true);
  if(GAME.state!=='play'||player.dead) return;
  // your cave heals you : full Life in 3 seconds (10.6)
  if(d>2.7&&d<13&&Math.abs(a)<6.5&&!S.heal&&STATS_READY&&S.hp<heroMaxHp()&&!(player.fightT>0)){ const s=CAVE_B().heal_s??3; S.heal={t:s,per:(heroMaxHp()-S.hp)/s}; }
  if(!caveSeen1&&d>16.5&&d<30&&Math.abs(a)<6){ caveSeen1=true; msg('(A low room. Red light in the rock : Ember Crystals, warm to the touch.)',3.6); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); caveTick(dt); }; }
{ const _uc=updateCamera; updateCamera=function(dt){ _uc(dt); if(cam.cine||GAME.state!=='play') return;
  const hd=caveD(player.pos), ha=caveA(player.pos); if(hd<.8||hd>45||Math.abs(ha)>7.5) return;
  const c=camera.position; let d=caveD(c), a=caveA(c);
  if(d<.3){ if(hd<4) return; d=2.9; } d=Math.min(d,43.4); const r=caveRoom(d); if(!r) return;
  a=clamp(a,-(r.hw-.3),r.hw-.3); const w=caveAt(a,d), fl=hAt(w.x,w.z), y=clamp(c.y,fl+.5,Math.max(fl+.6,CAVE.y+r.roof-.3));
  if(Math.abs(w.x-c.x)+Math.abs(w.z-c.z)+Math.abs(y-c.y)<1e-4) return;
  c.set(w.x,y,w.z); cam.pos.copy(c); camera.lookAt(cam.look); camera.updateMatrixWorld(); }; }
{ const _zn=zoneName; zoneName=function(p){ if(inCave(p.x,p.z)){ const d=caveD(p); if(d>30.5) return 'THE OLD MINE'; if(d>13.5) return 'THE FIRST ROOM'; }
  if(Math.hypot(p.x-UNDERFALL.x,p.z-UNDERFALL.z)<16) return 'THE UNDERFALL'; return _zn(p); }; }

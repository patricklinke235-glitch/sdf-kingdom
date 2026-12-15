// ===================== 21 MOOR : The Moor (7.2). Doc east of Blackwood, out through the one gap in its wall, down to the sea.
// Heather and dead grass, standing stones, a pale mist ; the old road, the stone bridge over the stream, Creakwind Mill on its butte,
// Blightfield Farm (a merchant), Greyfell Tower (the demo's ruin, moved here, with the Bog Brute) and the ants : the Queen's big anthill,
// smaller hills with their workers, soldier ants, the Wingguards. Level 28 at the edge to 42 deep. The ground is 20_world8.js's.
ZONES8.unshift({name:'GREYFELL TOWER',test:p=>Math.hypot(p.x-GREYFELL.x,p.z-GREYFELL.z)<24},
  {name:'THE QUEEN\'S HILL',test:p=>Math.hypot(p.x-QUEENHILL.x,p.z-QUEENHILL.z)<QUEENHILL.r+6},
  {name:'CREAKWIND MILL',test:p=>Math.hypot(p.x-MILL.x,p.z-MILL.z)<22},
  {name:'BLIGHTFIELD FARM',test:p=>Math.hypot(p.x-BLIGHTFIELD.x,p.z-BLIGHTFIELD.z)<24});
ZONES8.push({name:'THE MOOR',test:p=>boxK(p.x,p.z,MOOR,14)>.5});
FABRICS.antchitin={n:'Ant Chitin',c:0x6a3a1e,r:1,say:'Hard, brown, light. Ant plates.'};
FABRICS.wgstinger={n:'Wingguard Stinger',c:0x3a1a5a,r:3,say:'A black needle as long as your hand. For the Queen\'s Stinger.'};
FABRICS.grindmandible={n:'Grinder Mandible',c:0x4a2a14,r:3,say:'A jaw as big as a scythe, white with flour.'};
Object.assign(VDOT,{workerant:'#c89050',soldierant:'#e05a3a',wingguard:'#b07cff',antqueen:'#ff9a2e',millgrinder:'#e8e0c8',stoneshepherd:'#9a9aa0'});
const MOOR8={workers:[],soldiers:[],hills:[],stream:[],sails:null,stone:null,crows:null};
const MOORMAT={ochre:new THREE.MeshLambertMaterial({color:0x8a5a34,flatShading:true}),hole:MC(0x140c08),ivy:new THREE.MeshLambertMaterial({color:0x10140e,flatShading:true,side:THREE.DoubleSide}),
  standing:new THREE.MeshLambertMaterial({color:0x5e5a55,flatShading:true}),glyph:glowMat(0x2a2a2e,0xb8c0d0,.7),straw:MC(0x8a7a48),deadcrop:MC(0x5a4a2a),flour:MC(0xd8d2c4),
  water:new THREE.MeshLambertMaterial({color:0x1a2632,emissive:new THREE.Color(0x0c1a24),emissiveIntensity:1,transparent:true,opacity:.86,depthWrite:false}),crow:MC(0x0a0a0c)};
const moorIn=(x,z,k=.9)=>boxK(x,z,MOOR,14)>k&&hAt(x,z)>2.2;
const moorFree=(x,z,c=1.5)=>moorIn(x,z)&&freeGround(x,z,c)&&slopeAt(x,z)<.5&&Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z)>QUEENHILL.r+6;

// ---------- the stream and its water (two pieces : it goes under the bridge)
for(const r of [BIOME_R.moorA,BIOME_R.moorB]){ const pts=r.pts, n=pts.length, pos=[], idx=[];
  for(let i=0;i<n;i++){ const p=pts[i], q=pts[Math.min(i+1,n-1)], o=pts[Math.max(i-1,0)], tx=q.x-o.x, tz=q.z-o.z, tl=Math.hypot(tx,tz)||1, nx=-tz/tl, nz=tx/tl;
    for(const s of[-1.3,1.3]) pos.push(p.x+nx*s,p.h+.55,p.z+nz*s); }
  for(let i=0;i<n-1;i++){ const a=i*2; idx.push(a,a+2,a+1,a+1,a+2,a+3); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,MOORMAT.water); m.renderOrder=1; scene.add(m); farCull(m); MOOR8.stream.push(m); }

// ---------- heather and dead grass : low clumps, instanced
(()=>{ const geo=jitter(new THREE.IcosahedronGeometry(.45,0),.16), mat=new THREE.MeshLambertMaterial({flatShading:true}), N=9000, im=new THREE.InstancedMesh(geo,mat,N);
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*4&&k<N;t++){ const x=RS(MOOR.x0+12,MOOR_SEA_X), z=RS(EAST_SEA_Z,MOOR.z1-12); if(!moorIn(x,z,.85)||hAt(x,z)<2.6||slopeAt(x,z)>.55) continue;
    const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+1) continue; if(padsAt(x,z).some(p=>inPad(p,x,z,p.margin))) continue; if(Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z)<QUEENHILL.r*1.05) continue;
    e.set(0,rnd()*6,0); q.setFromEuler(e); const s=RS(.5,1.2); m4.compose(V3(x,hAt(x,z)-.1,z),q,V3(s*RS(1,1.8),s*RS(.35,.6),s)); im.setMatrixAt(k,m4);
    if(rnd()<.55) c.setHex(0x3e2844).offsetHSL(RS(-.02,.02),RS(-.05,.05),RS(-.06,.04)); else c.setHex(0x5e5a3a).offsetHSL(RS(-.02,.02),RS(-.08,0),RS(-.08,.02)); im.setColorAt(k,c); k++; }
  im.count=k; im.receiveShadow=true; scene.add(im); farCull(im); })();
// a few dead and twisted trees, far apart (the moor is open)
plantForest('dead',scatter(60,{x0:MOOR.x0+20,x1:MOOR_SEA_X-10,z0:EAST_SEA_Z+10,z1:MOOR.z1-20},(x,z)=>moorFree(x,z,3),22),3,c=>c.setHSL(.08,.2,.2));
plantForest('twisted',scatter(26,{x0:MOOR.x0+20,x1:MOOR_SEA_X-10,z0:EAST_SEA_Z+10,z1:MOOR.z1-20},(x,z)=>moorFree(x,z,3)&&x<120,30),3,c=>c.setHSL(RS(.08,.14),.25,RS(.16,.24)));

// ---------- standing stones, alone or in short rows
const MOORSTONES=[];
{ const spots=scatter(42,{x0:MOOR.x0+16,x1:MOOR_SEA_X-8,z0:EAST_SEA_Z+8,z1:MOOR.z1-16},(x,z)=>moorFree(x,z,2.5)&&Math.hypot(x-SHEPHERD_RING.x,z-SHEPHERD_RING.z)>30,14);
  spots.forEach((s,i)=>{ const h=RS(2.2,4.6), w=RS(.8,1.4), d=RS(.5,.8), y=hAt(s.x,s.z); const fr=new Frame(s.x,y,s.z,s.ry);
    fr.geo(G('mstone'+(i%5),()=>jitter(new THREE.BoxGeometry(1,1,1,2,3,1),.12)),MOORMAT.standing,0,h/2-.3,0,RS(-.08,.08),0,RS(-.1,.1),w,h,d);
    addSolid(s.x,s.z,w+.2,d+.2,s.ry,y+h); MOORSTONES.push(s); }); }

// ---------- the anthills : the Queen's (a ring of earth in the ground, 20_world8.js) and the small ones (cones)
function anthill(x,z,h,big=false){ const y=hAt(x,z), r=h*.62, fr=new Frame(x,y,z,RS(0,6));
  fr.geo(G('ahill',()=>{ const P=[]; for(let i=0;i<=10;i++){ const t=i/10; P.push(new THREE.Vector2(Math.max(.02,Math.sqrt(1-t*t*.97)*(1-.3*t)),t)); } return jitter(new THREE.LatheGeometry(P,12),.05); }),MOORMAT.ochre,0,-.4,0,0,0,0,r,h,r);   // a beehive : round shoulders (ref 05)
  for(let i=0;i<4;i++){ const a=i*1.7+.4, k=RS(.25,.6); fr.geo(G('ahole',()=>new THREE.CircleGeometry(.5,8)),MOORMAT.hole,Math.sin(a)*r*Math.sqrt(1-k*k*.97)*(1-.3*k)*1.01,h*k-.4,Math.cos(a)*r*Math.sqrt(1-k*k*.97)*(1-.3*k)*1.01,0,a,0,1.2,1.2,1); }
  addSolid(x,z,r*1.8,r*1.8,0,y+h); MOOR8.hills.push({x,z,r,h}); }
for(const [x,z,h] of ANTHILLS) anthill(x,z,h);
{ const Q=QUEENHILL, y0=hAt(Q.x,Q.z);   // the gate of the Queen's hill : two fire bowls, two posts with skulls of beasts
  for(const s of[-1,1]){ const a=Q.gate+s*.3, x=Q.x+Math.sin(a)*Q.r*1.02, z=Q.z+Math.cos(a)*Q.r*1.02, y=hAt(x,z), fr=new Frame(x,y,z,a);
    fr.cyl(.5,.3,.9,MAT.stone,0,.45,0,8); FIRES.push({x,y:y+1,z,s:.9}); lightSrc(x,y+1.8,z,0xff7a2a,60,2); addSolid(x,z,1.1,1.1); }
  for(let i=0;i<10;i++){ const a=Q.gate+Math.PI+RS(-1.9,1.9), r=Q.r*RS(.75,.95), x=Q.x+Math.sin(a)*r, z=Q.z+Math.cos(a)*r, y=hAt(x,z);   // holes in the ring's flanks
    new Frame(x,y+.05,z,a).geo(G('ahole',()=>new THREE.CircleGeometry(.5,8)),MOORMAT.hole,0,.5,0,-.6,0,0,RS(1.2,2.2),RS(1.2,2.2),1); }
  MOOR8.queenY=y0; }

// ---------- Greyfell Tower : the demo's ruin (04b_nature.js) grown to 18 m, black ivy, a crown of broken merlons, crows
{ const G0=GREYFELL, y=hAt(G0.x,G0.z), fr=new Frame(G0.x,y,G0.z,.3);
  for(let i=0;i<7;i++){ const a=i/7*6.28+.2, h=RS(1.6,3.4); fr.box(1.4,h,1.1,MAT.stone,Math.sin(a)*4.9,14.2+h/2,Math.cos(a)*4.9,1,0,a,0); }   // merlons on the broken top (16 to 18 m)
  for(let i=0;i<26;i++){ const a=RS(0,6.28), yy=RS(.5,14), w=RS(1.2,3.4), h=RS(1.6,5);   // black ivy over the stones
    fr.geo(G('ivy'+(i%3),()=>jitter(new THREE.PlaneGeometry(1,1,3,3),.18)),MOORMAT.ivy,Math.sin(a)*5.12,yy+h/2,Math.cos(a)*5.12,0,a,0,w,h,1,false); }
  const crows=new THREE.Group(); crows.position.set(G0.x,y+19,G0.z);
  for(let i=0;i<9;i++){ const c=new THREE.Group(); part(G('crowB',()=>new THREE.ConeGeometry(.16,.6,5).rotateX(Math.PI/2)),MOORMAT.crow,0,0,0,c,false);
    for(const s of[-1,1]) part(G('crowW',()=>{ const p=new THREE.PlaneGeometry(.7,.28); p.translate(.35,0,0); p.rotateX(-Math.PI/2); return p; }),new THREE.MeshLambertMaterial({color:0x0a0a0c,side:THREE.DoubleSide}),0,0,0,c,false).scale.x=s;
    c.userData={r:RS(5,11),a:RS(0,6.28),s:RS(.4,.8)*(rnd()<.5?1:-1),y:RS(-3,4),ph:RS(0,6)}; crows.add(c); }
  scene.add(crows); MOOR8.crows=crows; }

// ---------- the old stone bridge over the stream : two parapets along the road, the arch's faces go down into the stream's cut
{ const B=MOORBRIDGE, P=MOORROAD.pts; let i=0, bd=1e9; P.forEach((p,j)=>{ const dd=(p.x-B.x)**2+(p.z-B.z)**2; if(dd<bd){ bd=dd; i=j; } });
  const a=P[Math.max(0,i-3)], b=P[Math.min(P.length-1,i+3)], ry=Math.atan2(b.x-a.x,b.z-a.z), y=P[i].h, fr=new Frame(B.x,y,B.z,ry);
  for(const s of[-1,1]){ fr.box(.55,1.1,13,MAT.stone,s*2.85,.45,0,1); fr.box(.7,.25,13.4,MAT.stone,s*2.85,1.05,0,1);
    for(const e of[-1,1]) fr.box(.8,1.6,.8,MAT.stone,s*2.85,.7,e*6.6,1);
    fr.box(.6,2.6,4.2,MAT.stone,s*2.85,-1.4,-4.4,1); fr.box(.6,2.6,4.2,MAT.stone,s*2.85,-1.4,4.4,1); fr.box(.55,.8,4.8,MAT.stone,s*2.85,-.4,0,1); fr.box(.05,1.7,4.6,MAT.dark,s*2.6,-1.6,0,0);
    const c=Math.cos(ry), sn=Math.sin(ry); addSolid(B.x+c*s*2.85,B.z-sn*s*2.85,.6,13.2,ry,y+1.3); } }

// ---------- Creakwind Mill (on its butte) and the big millstone in front : the Millgrinder's nest
{ const M=MILL, y=hAt(M.x,M.z), face=Math.atan2(MOORBRIDGE.x-M.x,MOORBRIDGE.z-M.z), fr=new Frame(M.x,y,M.z,face);
  fr.cyl(3.7,4.6,12,MAT.stone,0,6,0,12,1); fr.cyl(.2,4.9,4.2,MAT.shingle,0,14.1,0,12,1); fr.box(1.6,2.6,.5,MAT.plankD,0,1.3,4.35,1);
  for(const [h,a] of [[5,.9],[8,-.7],[10.5,.3]]) fr.box(.8,1.1,.4,MAT.dark,Math.sin(a)*4.1,h,Math.cos(a)*4.1,0,0,a,0);
  for(let i=0;i<8;i++) fr.box(.9,.6,.6,MOORMAT.flour,RS(-3,3),.3,RS(5,7.5),0,0,RS(0,3),0);   // flour sacks by the door
  addSolid(M.x,M.z,8.6,8.6,0,y+14); lightSrc(M.x+Math.sin(face)*5,y+2.6,M.z+Math.cos(face)*5,0xffb060,30,1.5);
  // the sails : torn, they still turn on their own in the wind (a live group)
  const sails=new THREE.Group(); sails.position.set(M.x+Math.sin(face)*4.6,y+10.2,M.z+Math.cos(face)*4.6); sails.rotation.y=face; const hub=new THREE.Group(); sails.add(hub);
  const cloth=new THREE.MeshLambertMaterial({color:0xb0a488,side:THREE.DoubleSide,flatShading:true});
  part(G('mhub',()=>new THREE.CylinderGeometry(.5,.5,.9,8).rotateX(Math.PI/2)),MAT.beam,0,0,0,hub);
  for(let i=0;i<4;i++){ const arm=new THREE.Group(); arm.rotation.z=i*Math.PI/2; hub.add(arm); part(G('marm',()=>new THREE.BoxGeometry(.3,9,.25).translate(0,4.6,0)),MAT.beam,0,0,.3,arm);
    const cl=part(G('msail'+(i%2),()=>{ const p=new THREE.PlaneGeometry(1.9,6.2,2,5); p.translate(1.1,5.4,0); const a=p.attributes.position; for(let k=0;k<a.count;k++) if(Math.random()<.18) a.setY(k,a.getY(k)-Math.random()*1.5); return p; }),cloth,0,0,.42,arm,false); }
  scene.add(sails); MOOR8.sails=hub;
  // the millstone : lying flat on a stone ring, it turns ; touching it hurts (10.11)
  const S0=MILLSTONE, sy=hAt(S0.x,S0.z), ring=new Frame(S0.x,sy,S0.z,0); ring.cyl(S0.r+.5,S0.r+.7,.6,MAT.stone,0,.3,0,16,1);
  const stone=new THREE.Mesh(G('mstoneW',()=>{ const c=new THREE.CylinderGeometry(S0.r,S0.r,.9,20); return c; }),MAT.stoneW); stone.position.set(S0.x,sy+1.05,S0.z); stone.castShadow=true; scene.add(stone);
  const eye=new THREE.Mesh(G('mstoneE',()=>new THREE.CylinderGeometry(.55,.55,.95,10)),MAT.dark); stone.add(eye); MOOR8.stone=stone; addSolid(S0.x,S0.z,S0.r*1.5,S0.r*1.5,0,sy+1.6); }

// ---------- Blightfield Farm : a low house, a barn, a well, a fenced field of dead crops ; the farmer buys what the Moor gives
{ const F=BLIGHTFIELD, y=hAt(F.x,F.z), fr=new Frame(F.x,y,F.z,F.ry);
  fr.box(9,3.2,6.5,MAT.stoneW,0,1.6,0,1); for(const s of[-1,1]) fr.box(9.8,.35,4.3,MAT.thatch,0,4.15,s*1.65,1,s*.62,0,0); fr.box(9,1.3,.3,MAT.stoneW,0,3.6,0,1);
  fr.box(1.2,2.2,.2,MAT.plankD,0,1.1,3.3,1); fr.box(.9,.9,.2,MAT.dark,2.6,1.8,3.3,0); fr.box(.9,.9,.2,MAT.dark,-2.6,1.8,3.3,0);
  fr.box(7,4.2,9,MAT.plank,-11,2.1,-1,1); for(const s of[-1,1]) fr.box(4.6,.3,9.8,MAT.shingle,-11+s*1.9,5.1,-1,1,0,0,-s*.55);
  fr.cyl(.9,1,.9,MAT.stone,5.5,.45,5,10,1); fr.box(.15,2,.15,MAT.beam,4.8,1.4,5,0); fr.box(.15,2,.15,MAT.beam,6.2,1.4,5,0); fr.box(1.7,.15,.15,MAT.beam,5.5,2.4,5,0);
  addSolid(F.x,F.z,9.4,7,F.ry,y+4.5); { const c=Math.cos(F.ry), s=Math.sin(F.ry); addSolid(F.x-11*c-1*s,F.z+11*s-1*c,7.4,9.4,F.ry,y+5); addSolid(F.x+5.5*c+5*s,F.z-5.5*s+5*c,1.9,1.9,0,y+1); }
  lightSrc(F.x+Math.sin(F.ry)*3.6,y+2.4,F.z+Math.cos(F.ry)*3.6,0xffa050,34,1.4);
  // the field : rows of dead stalks inside a broken fence, doc south of the house
  const fx=F.x+Math.sin(F.ry)*18, fz=F.z+Math.cos(F.ry)*18, ff=new Frame(fx,hAt(fx,fz),fz,F.ry);
  for(let r=-5;r<=5;r++) for(let k=-7;k<=7;k++){ if(rnd()<.3) continue; ff.box(.08,RS(.5,1.2),.08,MOORMAT.deadcrop,k*1.3+RS(-.2,.2),.4,r*1.6,0,RS(-.3,.3),0,RS(-.3,.3)); }
  for(const s of[-1,1]){ for(let k=-10;k<=10;k+=2.5) if(rnd()<.8) ff.box(.14,1.1,.14,MAT.beam,s*11,.5,k,0); ff.box(.08,.1,20,MAT.beam,s*11,.8,0,0,RS(-.05,.05),0,RS(-.04,.04)); }
  // the farmer : buys chitin, stingers and the Millgrinder's jaw (balance.json, shops8)
  const nx=F.x+Math.sin(F.ry)*4.6+Math.cos(F.ry)*1.5, nz=F.z+Math.cos(F.ry)*4.6-Math.sin(F.ry)*1.5;
  const far=npc8('Old Wynn Blight',folkLook('poor'),nx,nz,F.ry,2.6);
  far.talk.label=()=>moorSellable()?'Sell to Old Wynn Blight':'Talk to Old Wynn Blight';
  far.talk.act=()=>{ const n=moorSell(); if(n>0) say('Old Wynn Blight',['Chitin, a stinger... the ants took my field, I\'ll take their shells.','There. '+n+' $ for the lot. Do not tell the Queen.']);
    else say('Old Wynn Blight',['Nothing grows here since the ants came. Only stones and heather.','Bring me what you take off the ants : chitin, stingers. I pay.','And keep off the mill. Something lives under the big stone.']); }; }
function moorSellable(){ const B=BAL.shops8&&BAL.shops8.blightfield; return B?Object.keys(B.buys).some(k=>(S.mat[k]||0)>0):false; }
function moorSell(){ const B=BAL.shops8&&BAL.shops8.blightfield; if(!B) return 0; let n=0; for(const [k,p] of Object.entries(B.buys)){ const c=S.mat[k]||0; if(c>0){ n+=c*p; S.mat[k]=0; } }
  if(n>0){ S.money=(S.money||0)+n; renderMoney(); renderInv(); SFX.loot&&SFX.loot(); } return n; }

// ---------- the Stone Shepherd's ring : nine stones carved with maps, one leans over a stair going down
{ const R=SHEPHERD_RING, y0=hAt(R.x,R.z);
  for(let i=0;i<9;i++){ const a=i/9*6.28, x=R.x+Math.sin(a)*R.r, z=R.z+Math.cos(a)*R.r, y=hAt(x,z), lean=i===0, fr=new Frame(x,y,z,a);
    fr.geo(G('mstone'+(i%5),()=>null),MOORMAT.standing,0,2.2,0,lean?.42:0,0,0,1.5,4.6,.8);
    for(let k=0;k<3;k++) fr.box(.9,.05,.04,MOORMAT.glyph,RS(-.3,.3),RS(1.2,3.6),-.42,0,0,0,RS(-.6,.6));
    if(lean){ fr.box(1.8,.1,2.2,MAT.dark,0,.06,1.6,0); } addSolid(x,z,1.6,.9,a,y+4.6); }
  ZONES8.unshift({name:'THE STONE SHEPHERD\'S RING',test:p=>Math.hypot(p.x-R.x,p.z-R.z)<R.r+4}); }

// =====================================================================================================================
// ---------- the ants
function antClick(c){ if(dxz(c.pos,player.pos)<22) beep(2600,.06,'square',.02,0,.8); }
function antAlarm(c){ const M=VM('workerant'); for(const s of MOOR8.soldiers) if(!s.dead&&dxz(s.pos,c.pos)<M.call_soldiers_m) s.angry=true;
  for(const w of MOOR8.workers) if(!w.dead&&w.hill===c.hill) w.angry=true; if(dxz(c.pos,player.pos)<30){ beep(1900,.08,'square',.025,0,.9); beep(2300,.08,'square',.025,.1,.9); } }
// the shared frame of every ant : dead, far, hurt, then its brain ; then ground, shove, its own attacks, the legs
function antTick(c,dt,t,brain){ const g=c.g, u=g.userData;
  if(c.dead){ if(c.pool){ if(g.visible) bAntFall(c,dt); return; } bDead(c,dt,c.away||45,bAntFall); return; }
  c.t-=dt; c.cd-=dt; if(bFar(c,c.show||110)&&!c.angry) return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let r=[0,0]; u.bite=false;
  if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0){ c.state='chase'; if(!c.angry){ c.angry=true; if(c.vk==='workerant') antAlarm(c); } } }
  else if(c.state==='stagger'){ vKnock(c,dt); if(c.t<=0) c.state='chase'; }
  else r=brain(c,dt,t,dx,dz,d);
  bTickAoe(c,dt); if(!c.fly) vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.set(c.pos.x,c.pos.y+(c.fly||0),c.pos.z); g.rotation.y=c.h; u.bite=u.bite||vBusy(c); animAnt(g,r[0],dt,t,r[1]); }
function workerBrain(c,dt,t,dx,dz,d){ const B=VB('workerant'), M=B.moves;
  const near=c.hill&&Math.hypot(player.pos.x-c.hill.x,player.pos.z-c.hill.z)<c.hill.r+M.hill_alarm_m;
  if(!c.angry&&near&&vSees(c,M.sight_m,M.leash_m)){ c.angry=true; antAlarm(c); }
  if(c.angry||vBusy(c)||c.state==='recover'){
    if(!vBusy(c)&&c.state!=='recover'&&!vSees(c,M.sight_m*1.8,M.leash_m)){ c.angry=false; c.state='return'; return [0,0]; }
    c.seen=true; const s=bMelee(c,dt,{speed:M.speed_mps,reach:M.bite.reach_m,wind:M.bite.wind_s,strike:.2,dmg:B.attacks.bite,cd:M.bite.cd_s,lunge:3,rec:.4,onWind:antClick},dx,dz,d); return [s,c.state==='wind'?.6:0]; }
  if(c.state==='return'){ if(vHome(c,dt,M.speed_mps)>1.5) return [M.speed_mps,0]; c.state='idle'; c.hp=c.max; c.seen=false; }
  c.state='idle'; return [vWander(c,dt,M.wander_m,1.6),0]; }
function soldierBrain(c,dt,t,dx,dz,d){ const B=VB('soldierant'), M=B.moves, A=M.acid; c.acd=(c.acd??RS(1,A.cd_s))-dt;
  const see=vSees(c,M.sight_m,M.leash_m)||(c.angry&&vSees(c,M.sight_m*1.8,M.leash_m));
  if(c.state==='awind'){ vFace(c,dx,dz,dt,M.turn_per_s); if(Math.random()<dt*30) GLOWP.spawn(c.pos.x+vRS(-.4,.4),c.pos.y+1.2,c.pos.z+vRS(-.4,.4),0,vRS(.4,1.2),0,.4,.14,COL(0x9aff3a).multiplyScalar(2),1,0,0,.95);
    if(c.t<=0){ c.state='recover'; c.t=.5; c.acd=A.cd_s; } return [0,.7]; }
  if(see||vBusy(c)||c.state==='recover'){ c.seen=true;
    if(!vBusy(c)&&c.state!=='recover'&&c.acd<=0&&d>A.range_m[0]&&d<A.range_m[1]){ c.state='awind'; c.t=A.wind_s;   // it rears and aims : the acid lands where you stood (ring, 0.7 s)
      bAoe(c,player.pos.x,player.pos.z,A.radius_m,A.wind_s,B.attacks.acid,0,{col:0x9aff3a,fx:()=>{ addEffect('armor',{pct:A.def_down_pct,s:A.def_down_s}); msg('Acid ! Your defense drops.',1.4); }}); if(d<30) beep(420,.3,'sawtooth',.03,0,1.4); return [0,.7]; }
    if(vBusy(c)||c.state==='recover') return [bMelee(c,dt,{reach:M.shears.reach_m,wind:M.shears.wind_s,strike:.24,dmg:B.attacks.shears,cd:M.shears.cd_s,lunge:2.5,rec:.55,turn:M.turn_per_s},dx,dz,d),c.state==='wind'?.5:0];
    // slow to turn (7.2) : it only walks where it faces, so you can circle it
    c.state='chase'; const dh=angDiff(Math.atan2(dx,dz),c.h); c.h+=clamp(dh,-M.turn_per_s*dt,M.turn_per_s*dt);
    if(d>M.shears.reach_m*.85){ if(Math.abs(dh)<.8){ moveCreature(c,Math.sin(c.h),Math.cos(c.h),M.speed_mps,dt,c.rad); return [M.speed_mps,0]; } return [1.2,0]; }
    if(Math.abs(dh)<.45&&c.cd<=0){ c.state='wind'; c.t=M.shears.wind_s; if(d<25) beep(900,.12,'square',.03,0,.6); } return [0,0]; }
  if(c.state!=='idle'&&vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; if(c.state!=='idle'){ c.state='idle'; c.angry=false; c.hp=c.max; c.seen=false; }
  return [vWander(c,dt,5,1.4),0]; }
function wingBrain(c,dt,t,dx,dz,d){ const B=VB('wingguard'), M=B.moves, D=M.dive, St=M.sting; c.dcd=(c.dcd??D.cd_s*.5)-dt;
  c.fly=lerp(c.fly||M.fly_m,c.state==='dive'?.5:c.state==='dwind'?M.fly_m+2.4:c.state==='wind'||c.state==='strike'?1.2:M.fly_m+Math.sin(t*2+c.h)*.4,Math.min(1,dt*(c.state==='dive'?10:3)));
  const see=vSees(c,M.sight_m,M.leash_m);
  if(c.state==='dwind'){ vFace(c,dx,dz,dt,10); if(Math.random()<dt*40) GLOWP.spawn(c.pos.x+vRS(-.5,.5),c.pos.y+c.fly,c.pos.z+vRS(-.5,.5),0,vRS(-.3,.3),0,.35,.16,COL(0xb07cff).multiplyScalar(2.4),1,0,0,.95);
    if(c.t<=0){ c.state='dive'; c.t=D.time_s; c.hit=false; c.cdir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } return [0,-.5]; }
  if(c.state==='dive'){ moveCreature(c,c.cdir.x,c.cdir.z,D.speed_mps,dt,c.rad); if(!c.hit&&d<2&&!player.iframe){ c.hit=true; hurtPlayer(B.attacks.dive,c.pos); } if(c.t<=0){ c.state='recover'; c.t=.7; c.dcd=D.cd_s; } return [D.speed_mps,.4]; }
  if(see||vBusy(c)||c.state==='recover'){ c.seen=true;
    if(!vBusy(c)&&c.state!=='recover'&&c.dcd<=0&&d>D.range_m[0]&&d<D.range_m[1]){ c.state='dwind'; c.t=D.wind_s; if(d<40){ beep(180,.8,'sawtooth',.035,0,2); } return [0,0]; }   // it climbs and buzzes 0.8 s, then dives
    return [bMelee(c,dt,{speed:M.speed_mps,reach:St.reach_m,wind:St.wind_s,strike:.2,dmg:B.attacks.sting,cd:St.cd_s,lunge:2,rec:.5,onWind:o=>{ if(dxz(o.pos,player.pos)<25) beep(1200,.25,'sawtooth',.02,0,1.2); },
      onHit:()=>{ addEffect('poison',{dps:St.poison_dps,s:St.poison_s}); }},dx,dz,d),c.state==='wind'?-.6:0]; }
  if(vHome(c,dt,M.speed_mps)>3) return [M.speed_mps,0]; c.hp=c.max; c.seen=false; return [vWander(c,dt,10,2.4),0]; }
CREATURE_UPDATE.workerant=(c,dt,t)=>antTick(c,dt,t,workerBrain);
CREATURE_UPDATE.soldierant=(c,dt,t)=>antTick(c,dt,t,soldierBrain);
CREATURE_UPDATE.wingguard=(c,dt,t)=>antTick(c,dt,t,wingBrain);

// ---------- The Ant Queen (chief, sacred, 46) : in the crater of her hill. She wakes when you come in, never leaves it
function queenBrain(c,dt,t,dx,dz,d){ const B=VB('antqueen'), M=B.moves, Q=QUEENHILL, inside=Math.hypot(player.pos.x-Q.x,player.pos.z-Q.z)<Q.r*.66;
  c.lay=(c.lay??M.lay.every_s)-dt; c.acd=(c.acd??3)-dt; c.ccd=(c.ccd??6)-dt; const fight=!player.dead&&GAME.state==='play'&&(inside||c.angry&&d<Q.r*1.2);
  if(c.state==='sleep'){ if(fight&&d<M.wake_m+4||c.angry){ c.state='roar'; c.t=1.2; c.angry=true; SFX.growl(); beep(90,1.2,'sawtooth',.05,0,1.6); msg('<b>The Ant Queen</b> rises from her eggs.',2.6); } return [0,.2]; }
  bBossBar(c,fight&&d<40);
  if(c.state==='roar'){ vFace(c,dx,dz,dt,2); if(c.t<=0) c.state='chase'; return [0,-.6]; }
  if(c.state==='cwind'){ vFace(c,dx,dz,dt,1); if(c.t<=0){ c.state='recover'; c.t=.9; } return [0,-.9]; }
  if(c.state==='qacid'){ vFace(c,dx,dz,dt,2); if(c.t<=0){ c.state='recover'; c.t=.5; } return [0,.6]; }
  if(!fight){ if(!vBusy(c)&&c.state!=='recover'){ c.angry=false; if(vHome(c,dt,1.5)<1.5){ c.state='sleep'; c.hp=Math.min(c.max,c.hp+c.max*.02*dt); } return [1.5,0]; } }
  // she lays : three workers come out of the eggs (pooled, they do not come back by themselves)
  if(c.lay<=0&&!vBusy(c)){ c.lay=M.lay.every_s; let n=0; for(const w of MOOR8.queenBrood) if(w.dead&&n<M.lay.workers){ n++; vRevive(w,'chase'); w.angry=true; w.dead=false; w.hold=null;
      const a=c.h+vRS(-1,1); w.pos.set(c.pos.x+Math.sin(a)*4,0,c.pos.z+Math.cos(a)*4); w.pos.y=hAt(w.pos.x,w.pos.z); w.g.visible=true; vDirt(w.pos,0x6a4a2a,14); }
    if(n){ msg('The Queen lays : workers crawl out of the eggs.',2); beep(300,.5,'square',.03,0,1.5); } }
  if(!vBusy(c)&&c.state!=='recover'){
    if(c.ccd<=0&&d<Q.r*.8){ c.state='cwind'; c.t=M.crush.wind_s; c.ccd=M.crush.cd_s; bAoe(c,player.pos.x,player.pos.z,M.crush.radius_m,M.crush.wind_s,B.attacks.crush,B.minimum.crush,{col:0xff5a2a,jump:false}); SFX.growl(); return [0,-.9]; }   // she rears up and comes down on you
    if(c.acd<=0&&d>M.mandibles.reach_m*.7){ c.state='qacid'; c.t=M.royal_acid.wind_s; c.acd=M.royal_acid.cd_s; const R=M.royal_acid;
      bAoe(c,player.pos.x,player.pos.z,R.radius_m,R.wind_s,B.attacks.royal_acid,B.minimum.royal_acid,{col:0x9aff3a,fx:()=>{ addEffect('armor',{pct:R.def_down_pct,s:R.def_down_s}); msg('Royal acid : your defense drops.',1.6); }}); beep(380,.5,'sawtooth',.04,0,1.5); return [0,.6]; } }
  const s=bMelee(c,dt,{speed:1.6,reach:M.mandibles.reach_m,wind:M.mandibles.wind_s,strike:.26,dmg:B.attacks.mandibles,min:B.minimum.mandibles,cd:M.mandibles.cd_s,lunge:3,rec:.6,turn:M.turn_per_s,onWind:o=>beep(700,.2,'square',.04,0,.6)},dx,dz,d);
  // never out of her crater
  { const hx=c.pos.x-Q.x, hz=c.pos.z-Q.z, hd=Math.hypot(hx,hz), R=Q.r*.5; if(hd>R){ c.pos.x=Q.x+hx/hd*R; c.pos.z=Q.z+hz/hd*R; } }
  return [s,c.state==='wind'?.5:0]; }
CREATURE_UPDATE.antqueen=(c,dt,t)=>{ if(c.dead) bBossBar(c,false); antTick(c,dt,t,queenBrain); };

// ---------- The Millgrinder (mini-boss, 38) : an enormous soldier ant nested under the millstone. The stone turns ; touching it hurts
function grinderBrain(c,dt,t,dx,dz,d){ const B=VB('millgrinder'), M=B.moves, P=M.push; c.pcd=(c.pcd??3)-dt; c.fcd=(c.fcd??M.flour.every_s*.5)-dt;
  const see=vSees(c,M.sight_m,M.leash_m)||c.angry&&vSees(c,M.leash_m,M.leash_m+6); bBossBar(c,see&&d<35);
  if(c.state==='pwind'){ vFace(c,dx,dz,dt,4); if(c.t<=0){ c.state='push'; c.t=P.time_s; c.hit=false; c.cdir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } return [0,-.7]; }
  if(c.state==='push'){ moveCreature(c,c.cdir.x,c.cdir.z,P.speed_mps,dt,c.rad); if(!c.hit&&d<c.rad+1.4&&!player.iframe){ c.hit=true;
      if(hurtPlayer(B.attacks.push,c.pos,B.minimum.push)){ const sx=MILLSTONE.x-player.pos.x, sz=MILLSTONE.z-player.pos.z, sl=Math.hypot(sx,sz)||1, k=Math.min(P.shove_m,Math.max(0,sl-MILLSTONE.r-.6)); moveHero(sx/sl*k,sz/sl*k); msg('It shoves you toward the stone !',1.2); } }
    if(c.t<=0){ c.state='recover'; c.t=.8; c.pcd=P.cd_s; } return [P.speed_mps,.3]; }
  if(see||vBusy(c)||c.state==='recover'){ c.seen=true; c.angry=true;
    if(c.fcd<=0&&!vBusy(c)){ c.fcd=M.flour.every_s; BLIND.t=M.flour.blind_s; BLIND.col.set(0xe8e2d4); BLIND.dens=.11; for(let i=0;i<60;i++) SMOKEP.spawn(c.pos.x+vRS(-4,4),c.pos.y+vRS(.5,3),c.pos.z+vRS(-4,4),vRS(-2,2),vRS(.5,2),vRS(-2,2),1.6,1.4,new THREE.Color(0xe8e2d4),.8,3,1.5,.9);
      msg('Flour sacks burst : you can hardly see !',1.6); beep(160,.4,'triangle',.04,0,1); }
    if(!vBusy(c)&&c.state!=='recover'&&c.pcd<=0&&d<12&&d>2.5){ c.state='pwind'; c.t=P.wind_s; beep(500,.3,'sawtooth',.04,0,1.4); return [0,-.7]; }   // it lowers its head and scrapes 0.8 s, then charges
    return [bMelee(c,dt,{speed:M.speed_mps,reach:M.mandibles.reach_m,wind:M.mandibles.wind_s,strike:.24,dmg:B.attacks.mandibles,min:B.minimum.mandibles,cd:M.mandibles.cd_s,lunge:2.5,rec:.55,turn:4,onWind:o=>beep(800,.15,'square',.04,0,.6)},dx,dz,d),c.state==='wind'?.5:0]; }
  c.angry=false; if(vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; c.state='idle'; c.hp=Math.min(c.max,c.hp+c.max*.03*dt); c.seen=false; vFace(c,MILLSTONE.x-c.pos.x,MILLSTONE.z-c.pos.z,dt,2); return [0,.15]; }
CREATURE_UPDATE.millgrinder=(c,dt,t)=>{ if(c.dead) bBossBar(c,false); antTick(c,dt,t,grinderBrain); };

// ---------- The Stone Shepherd (Scroll Master, 42) : a tall bent man who pushes map-carved stones. Beat him and he gives you the Moor's map
const SHEP_M={cloak:new THREE.MeshLambertMaterial({color:0x4a4640,flatShading:true}),skin:new THREE.MeshLambertMaterial({color:0x8a8478,flatShading:true}),eye:glowMat(0x202020,0xc8d0e0,1.2)};
function makeShepherd(){ const g=new THREE.Group(), body=new THREE.Group(), u=g.userData; g.add(body); u.body=body; u.phase=0;
  part(G('shCloak',()=>jitter(new THREE.ConeGeometry(.75,2.6,9,3,true),.08)),SHEP_M.cloak,0,1.3,0,body);
  const head=new THREE.Group(); head.position.set(0,2.55,.35); body.add(head); u.head=head; part(G('shHead',()=>jitter(new THREE.SphereGeometry(.26,8,6),.04)),SHEP_M.skin,0,0,0,head);
  part(G('shHood',()=>new THREE.ConeGeometry(.36,.7,8,1,true)),SHEP_M.cloak,0,.12,-.05,head).rotation.x=-.35; for(const s of[-1,1]) part(G('shEye',()=>new THREE.SphereGeometry(.04,5,4)),SHEP_M.eye,s*.09,.02,.22,head);
  part(G('shHump',()=>new THREE.SphereGeometry(.55,8,6)),SHEP_M.cloak,0,2.2,-.1,body).scale.set(1,.8,.9);
  const arm=new THREE.Group(); arm.position.set(.5,2.1,.2); body.add(arm); u.arm=arm; part(G('shArm',()=>{ const c=new THREE.CylinderGeometry(.09,.11,1,5); c.translate(0,-.5,0); return c; }),SHEP_M.cloak,0,0,0,arm).rotation.x=-.3;
  const staff=new THREE.Group(); staff.position.set(0,-.95,.3); arm.add(staff); part(G('shStaff',()=>jitter(new THREE.CylinderGeometry(.05,.06,3.2,6,4),.04)),MAT.beam,0,.4,0,staff); part(G('shCrook',()=>new THREE.TorusGeometry(.22,.05,5,10,Math.PI)),MAT.beam,0,2.05,.2,staff).rotation.y=Math.PI/2;
  g.scale.setScalar(1.05); return g; }
function animShepherd(g,speed,dt,t,pose){ const u=g.userData; u.phase+=dt*(1.2+speed*1.6); u.body.rotation.x=lerp(u.body.rotation.x,.12+pose*.35,Math.min(1,dt*6)); u.body.position.y=Math.abs(Math.sin(u.phase))*.06*Math.min(1,speed/2);
  u.body.rotation.z=Math.sin(u.phase)*.05*Math.min(1,speed/2); u.arm.rotation.x=lerp(u.arm.rotation.x,-pose*1.6,Math.min(1,dt*8)); u.head.rotation.y=Math.sin(t*.4)*.2; }
const ROLLERS=[];   // the rolling stones in flight
function shepTick(c,dt,t){ const g=c.g, B=VB('stoneshepherd'), M=B.moves;
  for(let i=ROLLERS.length-1;i>=0;i--){ const R=ROLLERS[i]; R.t+=dt; const k=R.t*M.rolling_stones.speed_mps; if(k>M.rolling_stones.length_m+2){ scene.remove(R.m); ROLLERS.splice(i,1); continue; }
    const x=R.x+R.dx*k, z=R.z+R.dz*k; R.m.position.set(x,hAt(x,z)+.8,z); R.m.rotation.x+=dt*9; if(!R.hit&&Math.hypot(player.pos.x-x,player.pos.z-z)<M.rolling_stones.width_m+.4&&!player.iframe){ R.hit=true; hurtPlayer(B.attacks.rolling_stones,R.m.position,B.minimum.rolling_stones); } }
  if(c.state==='wait'||c.state==='yield'){ c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animShepherd(g,0,dt,t,0); bBossBar(c,false); return; }
  c.t-=dt; c.cd-=dt; c.rcd=(c.rcd??3)-dt; c.scd=(c.scd??5)-dt; c.fcd=(c.fcd??8)-dt;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let sp=0, pose=0; const fight=!player.dead&&GAME.state==='play'&&dxz(player.pos,c.home)<M.leash_m;
  bBossBar(c,fight); bTickAoe(c,dt);
  if(!fight){ bClearAoe(c); if(vHome(c,dt,M.speed_mps)>1.5) sp=M.speed_mps; else { c.state='fight'; c.hp=Math.min(c.max,c.hp+c.max*.05*dt); } }
  else if(c.state==='stagger'){ if(c.t<=0) c.state='chase'; }
  else if(c.state==='rwind'){ vFace(c,c.rdx,c.rdz,dt,3); pose=1; if(c.t<=0){ c.state='recover'; c.t=.6; const m=new THREE.Mesh(G('shRoll',()=>jitter(new THREE.IcosahedronGeometry(.8,1),.15)),MOORMAT.standing); scene.add(m);
      ROLLERS.push({m,x:c.pos.x,z:c.pos.z,dx:c.rdx,dz:c.rdz,t:0,hit:false}); SFX.growl(); } }
  else if(c.state==='swind'){ pose=.8; if(c.t<=0){ c.state='recover'; c.t=.5; } }
  else if(!vBusy(c)&&c.state!=='recover'&&c.fcd<=0){ c.fcd=M.fog.every_s; BLIND.t=M.fog.lasts_s; BLIND.col.set(0xa8a8ac); BLIND.dens=.2; msg('The Shepherd calls the fog.',1.6); beep(120,1.4,'sine',.05,0,2); }
  else if(!vBusy(c)&&c.state!=='recover'&&c.rcd<=0&&d>4){ const R=M.rolling_stones; c.rcd=R.cd_s; c.state='rwind'; c.t=R.wind_s; c.rdx=dx/(d||1); c.rdz=dz/(d||1);   // three rings along the line : roll aside
    for(let k=1;k<=3;k++){ const s=k/3*R.length_m; bAoe(c,c.pos.x+c.rdx*s,c.pos.z+c.rdz*s,R.width_m,R.wind_s,0,0,{col:0xb8c0d0}); } }
  else if(!vBusy(c)&&c.state!=='recover'&&c.scd<=0){ const R=M.standing_stone; c.scd=R.cd_s; c.state='swind'; c.t=R.wind_s;   // a standing stone tips over onto you
    const x=player.pos.x, z=player.pos.z; bAoe(c,x,z,R.radius_m,R.wind_s,B.attacks.standing_stone,B.minimum.standing_stone,{col:0xff8a4a,then:A=>{ const fr=new THREE.Mesh(G('mstone0',()=>null),MOORMAT.standing); fr.scale.set(1.4,4.4,.8); fr.position.set(A.x,hAt(A.x,A.z)+.4,A.z); fr.rotation.set(Math.PI/2,vRS(0,6),0); scene.add(fr); setTimeout(()=>scene.remove(fr),6000); }}); }
  else sp=bMelee(c,dt,{speed:M.speed_mps,reach:M.staff.reach_m,wind:M.staff.wind_s,strike:.24,dmg:B.attacks.staff,min:B.minimum.staff,cd:M.staff.cd_s,lunge:1.5,rec:.5,turn:6},dx,dz,d);
  if(c.state==='wind') pose=1; if(c.state==='strike') pose=-.6;
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animShepherd(g,sp,dt,t,pose); }
CREATURE_UPDATE.stoneshepherd=shepTick;

// =====================================================================================================================
// ---------- the spawn (this file sorts after 11_stats.js : BAL, CREATURES and the player exist)
function spawnMoor(){ const dep=(x,z)=>bDepth(x,z,{x0:MOOR.x0,x1:MOOR_SEA_X,z0:EAST_SEA_Z,z1:MOOR.z1});
  // workers : three round each small hill, four at the Queen's gate
  for(const H of MOOR8.hills){ for(let i=0;i<3;i++){ const a=i*2.1+H.x, x=H.x+Math.sin(a)*(H.r+3), z=H.z+Math.cos(a)*(H.r+3);
      const c=bSpawn('workerant','workerant',makeAnt({s:.66,col:0x6a3a1e}),x,z,{rad:.55,lockY:.5,fadeC:0x8a5a34,diff:bDiff('workerant',dep(x,z))}); c.hill=H; MOOR8.workers.push(c); } }
  const Q=QUEENHILL, gx=Q.x+Math.sin(Q.gate)*(Q.r+4), gz=Q.z+Math.cos(Q.gate)*(Q.r+4), QH={x:Q.x,z:Q.z,r:Q.r};
  for(let i=0;i<4;i++){ const c=bSpawn('workerant','workerant',makeAnt({s:.66,col:0x6a3a1e}),gx+vRS(-5,5),gz+vRS(-5,5),{rad:.55,lockY:.5,fadeC:0x8a5a34,diff:36}); c.hill=QH; MOOR8.workers.push(c); }
  // soldiers : in threes. Two groups round Greyfell Tower (38), one at the Queen's gate (42)
  const trio=(x,z,diff)=>{ for(let i=0;i<3;i++){ const a=i*2.1, c=bSpawn('soldierant','soldierant',makeAnt({s:.95,col:0x3a1e10,sheen:0x5a0a06}),x+Math.sin(a)*3,z+Math.cos(a)*3,{rad:.85,lockY:.7,fadeC:0x6a2a14,diff}); MOOR8.soldiers.push(c); } };
  trio(GREYFELL.x-24,GREYFELL.z+8,38); trio(GREYFELL.x+18,GREYFELL.z-22,38); trio(gx+Math.sin(Q.gate)*8,gz+Math.cos(Q.gate)*8,42);
  // Wingguards : more rare. One over the Queen's hill, one over the Shepherd's ring
  for(const [x,z,dd] of [[Q.x-30,Q.z+20,44],[SHEPHERD_RING.x+30,SHEPHERD_RING.z+20,40]]){ const c=bSpawn('wingguard','wingguard',makeAnt({s:.87,col:0x1a1020,sheen:0x3a0a5a,wings:true,eye:0xb07cff}),x,z,{rad:.7,lockY:3.6,fadeC:0xb07cff,diff:dd}); c.fly=VM('wingguard').fly_m; }
  // The Ant Queen, in her crater, among her eggs ; her brood (3 workers, pooled)
  { const q=bSpawn('antqueen','antqueen',makeAnt({s:3.4,col:0x4a2410,sheen:0x6a2a06,crown:true,eye:0xffa040}),Q.x,Q.z,{rad:3,lockY:2.4,tall:6,fadeC:0xff9a2e,state:'sleep',state0:'sleep',noFlinch:true,away:60});
    q.onHit=bStaggerOnCharged; q.onDie=c=>{ bBossBar(c,false); st8().queen=true; burst(c.pos.clone().add(V3(0,3,0)),0xff9a2e,220,12,2); SFX.mythic(); msg('<b>The Ant Queen</b> falls. The hill goes still.<br>(She is sacred : her piece will bring her to your side. Step 9.)',4); return false; };
    MOOR8.queen=q; MOOR8.queenBrood=[];
    for(let i=0;i<3;i++){ const w=bSpawn('workerant','workerant',makeAnt({s:.66,col:0x6a3a1e}),Q.x+2,Q.z+2,{rad:.55,lockY:.5,fadeC:0x8a5a34,diff:38,pool:true,dead:true,hold:'away'}); w.g.visible=false; w.hill=QH; MOOR8.queenBrood.push(w); }
    const eggs=new Frame(Q.x,hAt(Q.x,Q.z),Q.z,0); for(let i=0;i<22;i++){ const a=RS(0,6.28), r=RS(4,Q.r*.45); eggs.geo(G('egg',()=>new THREE.SphereGeometry(.45,7,5)),MC(0xd8ccb0),Math.sin(a)*r,.3,Math.cos(a)*r,0,0,0,1,1.4,1); } }
  // The Millgrinder, on its stone
  { const S0=MILLSTONE, a=Math.atan2(MILL.x-S0.x,MILL.z-S0.z)+Math.PI, x=S0.x+Math.sin(a)*(S0.r+3), z=S0.z+Math.cos(a)*(S0.r+3);
    const m=bSpawn('millgrinder','millgrinder',makeAnt({s:2.1,col:0x3a2414,sheen:0x4a1a06,eye:0xffe0a0}),x,z,{rad:1.8,lockY:1.6,tall:3,fadeC:0xe8e0c8,noFlinch:true,away:50});
    m.onHit=bStaggerOnCharged; m.onDie=c=>{ bBossBar(c,false); st8().grinder=true; msg('<b>The Millgrinder</b> goes down. The stone keeps turning.',3); return false; }; MOOR8.grinder=m; }
  // The Stone Shepherd : waits in his ring until you speak to him
  { const R=SHEPHERD_RING, c=vSpawn('stoneshepherd','stoneshepherd',makeShepherd(),R.x,R.z,{rad:.7,lockY:2,tall:3,fadeC:0x9a9aa0,state:'wait',calm:true,noFlinch:true}); MOOR8.shepherd=c;
    c.h=Math.atan2(MOORROAD_PTS[12][0]-R.x,MOORROAD_PTS[12][1]-R.z); c.onHit=(c,sw)=>{ if(c.state==='wait'){ c.state='fight'; c.calm=false; } else if(c.state!=='yield') bStaggerOnCharged(c,sw); };
    c.onDie=c=>{ if(c.state==='yield'){ c.hp=c.max; return true; } c.hp=c.max; c.state='yield'; c.calm=true; bClearAoe(c); bBossBar(c,false); BLIND.t=0; const S8=st8(); const first=!S8.shepherd; S8.shepherd=true; S8.maps.moor=true;
      say('The Stone Shepherd',first?['Enough. Enough ! The stones remember you now.','Take it : every stone of the Moor, every hill, every path. Carved small.','(The Moor\'s map is yours.)']:['You again. The stones are already yours.']); return true; };
    if(st8().shepherd){ c.state='yield'; }
    addInteract({pos:V3(R.x,hAt(R.x,R.z),R.z),r:3.2,when:()=>c.state==='wait'||c.state==='yield',label:()=>c.state==='yield'?'Talk to the Stone Shepherd':'Speak to the Stone Shepherd',
      act:()=>{ if(c.state==='yield'){ say('The Stone Shepherd',['The mist lies on the stones. The stones lie on the map.','Go. The Mire is doc north, past the end of the road.']); return; }
        say('The Stone Shepherd',['Who walks in my ring ? Every stone here carries a piece of the Moor.','You want the map ? Then push me like I push the stones.'],()=>{ c.state='fight'; c.calm=false; c.angry=true; c.seen=true; SFX.growl(); }); }}); } }
try{ spawnMoor(); }catch(e){ console.error('[21] the Moor creatures could not spawn',e); }

// ---------- every frame : the sails, the millstone (it hurts), the crows, the mist on the Moor
const MOOR_STONE_HIT={t:0};
function moorTick(dt,t){ if(MOOR8.sails) MOOR8.sails.rotation.z-=dt*.55;
  if(MOOR8.stone){ const M=VM('millgrinder').millstone; MOOR8.stone.rotation.y+=dt*M.turns_per_s*6.28; MOOR_STONE_HIT.t-=dt;
    if(MOOR_STONE_HIT.t<=0&&Math.hypot(player.pos.x-MILLSTONE.x,player.pos.z-MILLSTONE.z)<MILLSTONE.r+.95&&GAME.state==='play'){ const B=VB('millgrinder');
      if(hurtPlayer(B.attacks.millstone,MOOR8.stone.position,B.minimum.millstone)){ MOOR_STONE_HIT.t=M.hit_every_s; sparks(player.pos.clone().add(V3(0,1,0)),14,0xd8d2c4,4); } } }
  if(MOOR8.crows&&dxz(player.pos,GREYFELL)<160) for(const c of MOOR8.crows.children){ const u=c.userData; u.a+=dt*u.s*.6; c.position.set(Math.sin(u.a)*u.r,u.y+Math.sin(t*.8+u.ph)*.8,Math.cos(u.a)*u.r); c.rotation.y=u.a+(u.s>0?Math.PI/2:-Math.PI/2);
    c.children[1].rotation.z=Math.sin(t*9+u.ph)*.5; c.children[2].rotation.z=-Math.sin(t*9+u.ph)*.5; }
  const w=boxK(player.pos.x,player.pos.z,MOOR,30); if(w>.3&&Math.random()<dt*8*w){ const a=Math.random()*6.28, r=vRS(8,30), x=player.pos.x+Math.sin(a)*r, z=player.pos.z+Math.cos(a)*r;   // pale mist low on the heather
    SMOKEP.spawn(x,hAt(x,z)+vRS(.2,1.2),z,vRS(-.4,.4),vRS(0,.15),vRS(-.4,.4),vRS(5,8),vRS(3,6),new THREE.Color(0x9a9aa0),.22,3,1.4,.95); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ if(GAME.state==='play'&&!GAME.hold) moorTick(dt,GAME.t); return _ul(dt,focus); }; }

// ===================== 04b NATURE : Blackwood (purple forest), pines, dead trees, rocks, glowing mushrooms, wheat, mountains, glade, ruins, pier
// (BLACKWOOD and GLADE moved to 01e_map.js : Blackwood is past Hobb Garrow's barrier now, step 4)
function jitter(g,a){ const p=g.attributes.position, m=new Map(); for(let i=0;i<p.count;i++){ const k=p.getX(i).toFixed(3)+p.getY(i).toFixed(3)+p.getZ(i).toFixed(3); if(!m.has(k)) m.set(k,[(Math.random()-.5)*a,(Math.random()-.5)*a,(Math.random()-.5)*a]); const j=m.get(k); p.setXYZ(i,p.getX(i)+j[0],p.getY(i)+j[1],p.getZ(i)+j[2]); } g.computeVertexNormals(); return g; }
// trunk : a stacked cylinder bent by a function of height, tapering
function trunkGeo(h,r0,r1,bend,seg=6){ const g=new THREE.CylinderGeometry(r1,r0,h,seg,8); g.translate(0,h/2,0); const p=g.attributes.position;
  for(let i=0;i<p.count;i++){ const y=p.getY(i), t=y/h; const [bx,bz]=bend(t); p.setX(i,p.getX(i)+bx); p.setZ(i,p.getZ(i)+bz); } g.computeVertexNormals(); return g; }
function branch(len,r,ax,ay,ox,oy,oz){ const g=new THREE.CylinderGeometry(r*.5,r,len,5,1); g.translate(0,len/2,0); g.rotateZ(ax); g.rotateY(ay); g.translate(ox,oy,oz); return g; }
function clump(r,x,y,z,sy=.8){ const g=new THREE.IcosahedronGeometry(r,1); jitter(g,r*.35); g.scale(1,sy,1); g.translate(x,y,z); return g; }
function treeVariant(type,i){
  const tr=[], lv=[];
  if(type==='twisted'){ const h=RS(7,12), ph=RS(0,6), amp=RS(.6,1.6); const bend=t=>[Math.sin(t*3.2+ph)*amp*t,Math.cos(t*2.6+ph)*amp*t*.8];
    tr.push(trunkGeo(h,RS(.32,.48),.1,bend)); const top=bend(1);
    for(let k=0;k<RS(3,5);k++){ const t=RS(.45,.85), [bx,bz]=bend(t), a=RS(0,6.28), l=RS(2,3.6); tr.push(branch(l,.11,RS(.7,1.2),a,bx,h*t,bz)); const ex=bx+Math.sin(a)*Math.sin(1)*l*.85, ez=bz+Math.cos(a)*Math.sin(1)*l*.85;
      lv.push(clump(RS(1.3,2.1),ex,h*t+l*.55,ez,.7)); }
    lv.push(clump(RS(1.8,2.6),top[0],h+.4,top[1],.75)); lv.push(clump(RS(1.2,1.8),top[0]+RS(-1,1),h-.6,top[1]+RS(-1,1),.7)); }
  else if(type==='oak'){ const h=RS(4.5,6.5); tr.push(trunkGeo(h,RS(.32,.42),.2,t=>[Math.sin(t*2+i)*.3*t,0]));
    for(let k=0;k<3;k++) tr.push(branch(RS(1.5,2.4),.14,RS(.6,1),k*2.1+RS(0,1),0,h*.7,0));
    for(let k=0;k<6;k++){ const a=k/6*6.28+RS(0,.6), rr=RS(1,2); lv.push(clump(RS(1.4,2.1),Math.sin(a)*rr,h+RS(-.3,1.4),Math.cos(a)*rr,.75)); } lv.push(clump(2.2,0,h+1.6,0,.8)); }
  else if(type==='pine'){ const h=RS(9,15); tr.push(trunkGeo(h*.4,.3,.18,()=>[0,0]));
    for(let k=0;k<4;k++){ const t=k/4, r=lerp(2.6,.9,t)*RS(.85,1.1), ch=lerp(4.2,2.6,t); const g=new THREE.ConeGeometry(r,ch,7,1); jitter(g,.25); g.translate(0,h*.25+t*h*.62+ch/2,0); lv.push(g); } }
  else { const h=RS(4,7), ph=RS(0,6); const bend=t=>[Math.sin(t*2.5+ph)*.7*t,Math.cos(t*2+ph)*.5*t]; tr.push(trunkGeo(h,.28,.06,bend));
    for(let k=0;k<5;k++){ const t=RS(.35,.9), [bx,bz]=bend(t); tr.push(branch(RS(1,2.4),.07,RS(.5,1.3),RS(0,6.28),bx,h*t,bz)); } }
  return {trunk:mergeGeometries(tr.map(g=>g.index?g.toNonIndexed():g)), leaves:lv.length?mergeGeometries(lv.map(g=>{ const n=g.index?g.toNonIndexed():g; n.deleteAttribute('uv'); n.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count*2).map((_,j)=>Math.random()),2)); return n; })):null};
}
const BARK=wmat(barkTex(),1,2);
const LEAF={twisted:new THREE.MeshLambertMaterial({map:leafTex('dark').map,flatShading:true}), oak:new THREE.MeshLambertMaterial({map:leafTex('green').map,flatShading:true}), pine:new THREE.MeshLambertMaterial({map:leafTex('green').map,flatShading:true})};
const TREES=[]; // {x,z,r} for collisions
function plantForest(type,spots,variants=4,tint){
  // one instanced mesh per variant ; a forest wider than 300 m (Blackwood) is also cut into 192 m cells, so far groves are culled (farCull)
  const V=[...Array(variants)].map((_,i)=>treeVariant(type,i)); const per=new Map();
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const s of spots){ x0=Math.min(x0,s.x); x1=Math.max(x1,s.x); z0=Math.min(z0,s.z); z1=Math.max(z1,s.z); } const C=Math.max(x1-x0,z1-z0)>300?192:1e9;
  spots.forEach((s,i)=>{ const key=(i%variants)+'|'+Math.floor(s.x/C)+'|'+Math.floor(s.z/C); let l=per.get(key); if(!l) per.set(key,l=[]); l.push(s); });
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color();
  per.forEach((list,key)=>{ const v=V[+key.split('|')[0]]; if(!list.length) return;
    const it=new THREE.InstancedMesh(v.trunk,BARK,list.length); it.castShadow=true; it.receiveShadow=true;
    const il=v.leaves?new THREE.InstancedMesh(v.leaves,LEAF[type],list.length):null; if(il){ il.castShadow=true; il.receiveShadow=true; }
    list.forEach((s,j)=>{ e.set(0,s.ry,0); q.setFromEuler(e); m4.compose(V3(s.x,hAt(s.x,s.z)-.3,s.z),q,V3(s.s,s.s*RS(.9,1.15),s.s)); it.setMatrixAt(j,m4); if(il){ il.setMatrixAt(j,m4); tint(c); il.setColorAt(j,c); } TREES.push({x:s.x,z:s.z}); addSolid(s.x,s.z,.7*s.s,.7*s.s); });
    scene.add(it); farCull(it); if(il){ scene.add(il); farCull(il); } }); }
function freeGround(x,z,clear=1.5,padM=1.5){ if(hAt(x,z)<1.8) return false; const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+clear) return false;
  for(const p of padsAt(x,z)) if(inPad(p,x,z,p.margin+padM)) return false; if(solidAt(x,z,clear)) return false; return true; }
function scatter(n,box,test,minD=0){ const out=[]; for(let t=0;t<n*8&&out.length<n;t++){ const x=RS(box.x0,box.x1), z=RS(box.z0,box.z1); if(!test(x,z)) continue; if(minD&&out.some(o=>(o.x-x)**2+(o.z-z)**2<minD*minD)) continue; out.push({x,z,ry:RS(0,6.28),s:RS(.8,1.25)}); } return out; }
// Blackwood : purple and teal canopies
// (step 4 : the box is 5x bigger, past the barrier ; a denser band stands along the bank as the "wall of Blackwood", 00.8 item 2)
const BW_OK=(x,z)=>freeGround(x,z,2.2)&&Math.hypot(x-GLADE.x,z-GLADE.z)>GLADE.r+2&&Math.hypot(x-GCAMP.x,z-GCAMP.z)>18&&Math.hypot(x-THORNHOLLOW.x,z-THORNHOLLOW.z)>14&&Math.hypot(x-WOODHUT.x,z-WOODHUT.z)>11;
plantForest('twisted',[...scatter(1150,BLACKWOOD,BW_OK,3.6),...scatter(170,{x0:BLACKWOOD.x0,x1:BLACKWOOD.x1,z0:RIDGE_Z-26,z1:RIDGE_Z-5},(x,z)=>BW_OK(x,z)&&Math.abs(x-BARRIER.x-3)>14,2.6)],6,c=>c.setHSL(pickS([.72,.76,.8,.52,.55,.68]),RS(.25,.5),RS(.42,.62)));
// town trees : a few dark oaks between the houses
plantForest('oak',scatter(46,{x0:-80,x1:80,z0:-125,z1:72},(x,z)=>freeGround(x,z,2.4,2.5)&&!(x>FIELD.x0-3&&x<FIELD.x1+3&&z>FIELD.z0-3&&z<FIELD.z1+3),9),4,c=>c.setHSL(RS(.22,.32),RS(.25,.4),RS(.4,.55)));
// pines on the hills + the moor + dead trees
plantForest('pine',scatter(380,{x0:-200,x1:200,z0:-228,z1:30},(x,z)=>freeGround(x,z,2)&&hollowK(x,z)<.1&&Math.hypot(x-IRONROOT.x,z-IRONROOT.z)>42&&(z<-128||x>92||x<-150)&&Math.hypot(x-CASTLE.x,z-CASTLE.z)>70&&glimK(x,z)<.2,4),5,c=>c.setHSL(RS(.38,.5),RS(.2,.35),RS(.32,.45)));
plantForest('dead',scatter(46,{x0:90,x1:190,z0:-120,z1:10},(x,z)=>freeGround(x,z,2.5),7),4,c=>c);
// rocks
{ const RG=[0,1,2].map(()=>{ const g=new THREE.DodecahedronGeometry(1,0); jitter(g,.35); return g; }); const rm=new THREE.MeshLambertMaterial({map:mossTex().map,flatShading:true});
  const spots=scatter(170,{x0:-205,x1:205,z0:-225,z1:118},(x,z)=>freeGround(x,z,1.8)&&hollowK(x,z)<.2&&Math.hypot(x-IRONROOT.x,z-IRONROOT.z)>38&&!(Math.abs(x)<60&&z>-130&&z<70)); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  RG.forEach((g,k)=>{ const list=spots.filter((_,i)=>i%3===k); const im=new THREE.InstancedMesh(g,rm,list.length); list.forEach((s,j)=>{ const sc=RS(.5,2.4); e.set(RS(0,3),RS(0,6),RS(0,3)); q.setFromEuler(e); m4.compose(V3(s.x,hAt(s.x,s.z)-sc*.25,s.z),q,V3(sc,sc*RS(.6,1),sc*RS(.8,1.2))); im.setMatrixAt(j,m4); if(sc>1.2) addSolid(s.x,s.z,sc*1.4,sc*1.4); }); im.castShadow=im.receiveShadow=true; scene.add(im); }); }
// glowing mushrooms in Blackwood
const SHROOM_MAT=new THREE.MeshLambertMaterial({color:0x2a1040,emissive:new THREE.Color(0x8a4aff),emissiveIntensity:2.4});
const SHROOM_MAT2=new THREE.MeshLambertMaterial({color:0x0a2a30,emissive:new THREE.Color(0x3ae0ff),emissiveIntensity:2.4});
{ const cap=new THREE.SphereGeometry(.16,7,4,0,Math.PI*2,0,Math.PI/2); cap.scale(1,.7,1); const stem=new THREE.CylinderGeometry(.04,.055,.25,5); stem.translate(0,-.12,0);
  const capG=mergeGeometries([cap.toNonIndexed(),stem.toNonIndexed()]);
  const spots=scatter(260,BLACKWOOD,(x,z)=>freeGround(x,z,1,0)); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  for(const [k,mat] of [[0,SHROOM_MAT],[1,SHROOM_MAT2]]){ const list=[]; spots.forEach((s,i)=>{ if(i%2!==k) return; for(let n=0;n<RS(3,7);n++) list.push({x:s.x+RS(-.8,.8),z:s.z+RS(-.8,.8),s:RS(.6,1.8)}); });
    const im=new THREE.InstancedMesh(capG,mat,list.length); list.forEach((s,j)=>{ e.set(RS(-.2,.2),RS(0,6),RS(-.2,.2)); q.setFromEuler(e); m4.compose(V3(s.x,hAt(s.x,s.z)+.25*s.s,s.z),q,V3(s.s,s.s,s.s)); im.setMatrixAt(j,m4); }); scene.add(im); }
  spots.filter((_,i)=>i%9===0).forEach((s,i)=>lightSrc(s.x,hAt(s.x,s.z)+.8,s.z,i%2?0x3ae0ff:0x9a5aff,10,.4)); }
// wheat field : instanced golden clumps
{ const tex=canvasTex(64,64,(g,W,H)=>{ g.clearRect(0,0,W,H); for(let i=0;i<14;i++){ const x=4+Math.random()*(W-8), h=H*(.6+Math.random()*.4); g.strokeStyle=pick(['#a8842a','#c8a040','#8a6a20']); g.lineWidth=1.4; g.beginPath(); g.moveTo(x,H); g.lineTo(x+(Math.random()-.5)*6,H-h); g.stroke();
    g.fillStyle=pick(['#e8c060','#d8a840','#f0d080']); g.beginPath(); g.ellipse(x+(Math.random()-.5)*6,H-h+5,2.2,6,0,0,7); g.fill(); } });
  const q1=new THREE.PlaneGeometry(1.2,1.25); q1.translate(0,.62,0); const q2=q1.clone(); q2.rotateY(Math.PI/2); const geo=mergeGeometries([q1,q2]);
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.4,side:THREE.DoubleSide}); mat.onBeforeCompile=s=>{ s.uniforms.uT=GRASS_U; s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17; transformed.x+=sin(uT*1.3+ph)*.18*position.y;'); };
  const list=[]; for(let x=FIELD.x0+1;x<FIELD.x1-1;x+=.85) for(let z=FIELD.z0+1;z<FIELD.z1-1;z+=.85){ const xx=x+RS(-.3,.3), zz=z+RS(-.3,.3); const n=roadNear(xx,zz); if(n.r&&n.d<n.r.w/2+.5) continue; if(solidAt(xx,zz,.3)) continue; list.push([xx,zz]); }
  const im=new THREE.InstancedMesh(geo,mat,list.length), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color();
  list.forEach(([x,z],j)=>{ e.set(0,RS(0,6),0); q.setFromEuler(e); const s=RS(.85,1.2); m4.compose(V3(x,hAt(x,z)-.05,z),q,V3(s,s,s)); im.setMatrixAt(j,m4); c.setHSL(RS(.1,.13),RS(.5,.7),RS(.45,.6)); im.setColorAt(j,c); });
  im.receiveShadow=true; scene.add(im); }
// sea stacks off the beach (the land mountains are the chain, the Peak and the far silhouettes of 02_terrain.js now)
{ const mm=new THREE.MeshLambertMaterial({color:0x3a3248,flatShading:true}), sm=new THREE.MeshLambertMaterial({color:0x2a2a34,flatShading:true});
  for(let i=0;i<54;i++){ const a=i/54*Math.PI*2; const dx=Math.sin(a), dz=-Math.cos(a); const sea=dz>.45; const R=sea?RS(330,520):RS(250,340); if(!sea||dx*R<-120) continue;
    const r=sea?RS(14,30):RS(70,130), h=sea?RS(20,55):RS(80,170); const g=new THREE.ConeGeometry(r,h,7,4); jitter(g,r*.18); const m=new THREE.Mesh(g,sea?sm:mm); m.position.set(dx*R,h/2-(sea?8:12),-40+dz*R); m.rotation.y=RS(0,6); scene.add(m); } }
// ---------- Old Moss's glade : a campfire ring
{ const y=hAt(GLADE.x,GLADE.z), fr=new Frame(GLADE.x,y,GLADE.z,0); for(let k=0;k<10;k++){ const a=k/10*6.28; fr.geo(G('fireStone',()=>jitter(new THREE.DodecahedronGeometry(.32,0),.1)),MAT.stone,Math.sin(a)*1.1,.12,Math.cos(a)*1.1); }
  for(let k=0;k<4;k++) fr.box(.18,.18,1.5,MAT.plankD,0,.2,0,0,0,k*.8,.2);
  fr.geo(G('logSeat',()=>new THREE.CylinderGeometry(.35,.38,3.2,7)),BARK,3.4,.35,1.2,0,.4,Math.PI/2);
  FIRES.push({x:GLADE.x,y:y+.35,z:GLADE.z,s:1.4,big:true}); lightSrc(GLADE.x,y+1.6,GLADE.z,0xff7a2a,90,2.5); addSolid(GLADE.x,GLADE.z,2.4,2.4); }
// ---------- ruined tower on the moor + graves
const RUIN={x:GREYFELL.x,z:GREYFELL.z};   // step 8 : the demo's moor ruin is Greyfell Tower now (7.2), on the real Moor
{ const y=hAt(RUIN.x,RUIN.z), fr=new Frame(RUIN.x,y,RUIN.z,.3); const R=5;
  const g=new THREE.CylinderGeometry(R,R*1.05,16,14,6,true); const p=g.attributes.position; for(let i=0;i<p.count;i++){ const yy=p.getY(i), a=Math.atan2(p.getX(i),p.getZ(i)); if(yy>0) p.setY(i,yy-(Math.sin(a*3)*.5+.5)*9-Math.random()*1.5); } g.computeVertexNormals();
  const uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*R*6.28/2.5,uv.getY(i)*16/2.5);
  fr.geo(g,SM({map:trep(stoneTex(0x5a5664,'r'),1,1).map,normalMap:stoneTex(0x5a5664,'r').normal,side:THREE.DoubleSide}),0,8-1,0);
  for(let k=0;k<14;k++){ const a=RS(0,6.28), r=RS(R+1,R+7); fr.geo(G('rubbleB'+(k%3),()=>jitter(new THREE.BoxGeometry(1,.7,.8),.3)),MAT.stone,Math.sin(a)*r,.2,Math.cos(a)*r,RS(0,1),RS(0,6),RS(0,1)); }
  for(let k=0;k<9;k++){ const x=RS(-14,14), z=RS(8,18); fr.box(.7,1.1,.18,MAT.stone,x,.45,z,1,RS(-.2,.2),RS(-.3,.3),RS(-.15,.15)); }
  addSolid(RUIN.x,RUIN.z,R*2,R*2,.3); lightSrc(RUIN.x,y+3,RUIN.z,0x3a8aff,40,1.5); }
// ---------- pier + rowboat on the glowing sea
const PIER={x:-34,z:118};
{ const fr=new Frame(PIER.x,0,PIER.z,0); const L=22; for(let i=0;i<=L;i+=2.2){ for(const sx of[-1,1]) fr.cyl(.13,.15,4,MAT.plankD,sx*1.1,.3,i,6); }
  fr.box(2.6,.14,L+1,MAT.plank,0,1.45,L/2,1.3); lantern(fr,1.2,2.7,L); fr.box(.12,2.2,.12,MAT.beam,1.2,1.5,L,0);
  const bt=new Frame(PIER.x+3.2,0,PIER.z+L-2,.3); const hull=new THREE.SphereGeometry(1,8,6,0,Math.PI*2,Math.PI/2,Math.PI/2); hull.scale(.95,.55,2.3);
  bt.geo(hull,MAT.plank,0,.45,0,0,0,0,1,1,1); bt.box(1.5,.08,.35,MAT.plankD,0,.42,.4,0); bt.box(.08,.08,3.2,MAT.plankD,.4,.5,0,0,0,0,.3);
  for(let z=PIER.z;z<PIER.z+L;z+=3) addSolid(PIER.x,z,.2,.2); }

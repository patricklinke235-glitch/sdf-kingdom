// ===================== 04c MYTHIC : the Glimmerhollow (giant glowing mushrooms, purple glow-grass, crystals, the Crystal Heart, the goblin camp),
// floating islands with glowing falls, Ironroot Hold (the dwarf gate in the north-east cliff : carved face, stone statues, forge, braziers, mine cart)
const MYTH={islands:[],runes:[],gfire:[],cauldron:null,heart:null,falls:[],trip:0,seen:{},t:0};
const inHollow=(x,z,k=.35)=>hollowK(x,z)>k, NI=g=>g.index?g.toNonIndexed():g;
// ---------- textures
const SHROOM_CAP=canvasTex(256,128,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,0,H*.55); gr.addColorStop(0,'#b8a8c8'); gr.addColorStop(1,'#7a6890'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  for(let i=0;i<70;i++){ g.fillStyle=`rgba(40,10,60,${Math.random()*.18})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H*.6,6+Math.random()*26,3+Math.random()*10,0,0,7); g.fill(); }
  for(let i=0;i<60;i++){ g.strokeStyle=`rgba(255,255,255,${Math.random()*.12})`; g.lineWidth=1; const x=Math.random()*W; g.beginPath(); g.moveTo(x,0); g.lineTo(x+(Math.random()-.5)*10,H*.6); g.stroke(); }
  speckle(g,W,H,2500,.12,false,1.5); });
const SHROOM_SPOTS=canvasTex(256,128,(g,W,H)=>{ g.fillStyle='#000'; g.fillRect(0,0,W,H);
  for(let i=0;i<46;i++){ const x=Math.random()*W, y=Math.random()*H*.52, r=2+Math.random()*7; const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,'#fff'); gr.addColorStop(.6,'rgba(255,220,255,.8)'); gr.addColorStop(1,'rgba(255,200,255,0)'); g.fillStyle=gr; g.beginPath(); g.ellipse(x,y,r*1.4,r,0,0,7); g.fill(); } });
const STEM_TEX=canvasTex(64,128,(g,W,H)=>{ g.fillStyle='#d8cce0'; g.fillRect(0,0,W,H); for(let i=0;i<90;i++){ g.strokeStyle=`rgba(${Math.random()<.5?'60,30,80':'255,255,255'},${Math.random()*.16})`; g.lineWidth=1+Math.random(); const x=Math.random()*W; g.beginPath(); g.moveTo(x,0); g.bezierCurveTo(x+4,H*.3,x-4,H*.6,x+(Math.random()-.5)*6,H); g.stroke(); } speckle(g,W,H,900,.12,false,1.2); });
STEM_TEX.wrapS=STEM_TEX.wrapT=THREE.RepeatWrapping;
const RUNE_TEX=canvasTex(64,128,(g,W,H)=>{ g.fillStyle='#000'; g.fillRect(0,0,W,H); g.strokeStyle='#fff'; g.lineWidth=3; g.lineCap='round'; g.shadowColor='#fff'; g.shadowBlur=6;
  for(let y=16;y<H-10;y+=26){ const x=W/2, s=8; g.beginPath(); const k=Math.floor(Math.random()*5);
    if(k===0){ g.moveTo(x,y-s); g.lineTo(x,y+s); g.moveTo(x,y-s); g.lineTo(x+s,y); } else if(k===1){ g.moveTo(x-s,y-s); g.lineTo(x+s,y+s); g.moveTo(x+s,y-s); g.lineTo(x-s,y+s); }
    else if(k===2){ g.moveTo(x,y-s); g.lineTo(x,y+s); g.moveTo(x-s,y-s*.3); g.lineTo(x+s,y+s*.3); } else if(k===3){ g.moveTo(x-s,y+s); g.lineTo(x,y-s); g.lineTo(x+s,y+s); } else { g.arc(x,y,s*.8,0,6.3); g.moveTo(x,y-s); g.lineTo(x,y+s); }
    g.stroke(); } });
// materials
const CAP_M=new THREE.MeshLambertMaterial({map:SHROOM_CAP,emissive:new THREE.Color(0xffb8ff),emissiveMap:SHROOM_SPOTS,emissiveIntensity:1.5,flatShading:true});
const STEM_M=new THREE.MeshLambertMaterial({map:STEM_TEX,flatShading:true});
const GILL_M=[new THREE.MeshLambertMaterial({color:0x1a0820,emissive:new THREE.Color(0xff4ad0),emissiveIntensity:1.5,side:THREE.DoubleSide}),new THREE.MeshLambertMaterial({color:0x08181e,emissive:new THREE.Color(0x3ae0ff),emissiveIntensity:1.5,side:THREE.DoubleSide})];
const CRY_M=[new THREE.MeshLambertMaterial({color:0x2a0a4a,emissive:new THREE.Color(0xa04aff),emissiveIntensity:1.25,flatShading:true}),new THREE.MeshLambertMaterial({color:0x061a24,emissive:new THREE.Color(0x3ad8ff),emissiveIntensity:1.15,flatShading:true})];
const RUNE_M=new THREE.MeshLambertMaterial({map:trep(stoneTex(0x4a4458,'r'),1,2).map,emissive:new THREE.Color(0xc070ff),emissiveMap:RUNE_TEX,emissiveIntensity:2.2,flatShading:true}); MYTH.runes.push({m:RUNE_M,k:2.2});
// ---------- giant mushroom : a bent stem, a drooping cap, glowing gills underneath (base size : 9 m tall, cap radius 4.5)
function shroomVariant(seed){ const H=9, R=4.5, ph=seed*1.7, bend=RS(.4,1.6);
  const bx=t=>Math.sin(t*2.2+ph)*bend*t, bz=t=>Math.cos(t*1.8+ph)*bend*t*.7;
  const stem=trunkGeo(H,R*.17,R*.1,t=>[bx(t),bz(t)],8); { const uv=stem.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*2,uv.getY(i)*3); }
  const foot=new THREE.SphereGeometry(R*.25,8,4,0,Math.PI*2,0,Math.PI*.5); foot.scale(1,.45,1); jitter(foot,.12);
  const cap=new THREE.SphereGeometry(R,14,7,0,Math.PI*2,0,Math.PI*.56); cap.scale(1,RS(.42,.62),1);
  { const p=cap.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i), x=p.getX(i), z=p.getZ(i), rr=Math.hypot(x,z)/R; const a=Math.atan2(z,x); p.setY(i,y-Math.pow(rr,4)*R*.18*(1+.5*Math.sin(a*3+ph))); } cap.computeVertexNormals(); }
  const top=[bx(1),H-R*.05,bz(1)]; cap.translate(...top);
  const gill=new THREE.CylinderGeometry(R*.96,R*.16,R*.26,16,1,true); gill.translate(top[0],top[1]-R*.2,top[2]);
  return {stem:mergeGeometries([NI(stem),NI(foot)]),cap,gill}; }
const SHROOM_V=[0,1,2,3,4].map(shroomVariant);
const GIANT=[]; // {x,z,s,ry,v,col}
function giantAt(x,z,s,v=null,col=null){ GIANT.push({x,z,s,ry:RS(0,6.28),v:v??Math.floor(rnd()*SHROOM_V.length),col}); addSolid(x,z,4.5*.34*s,4.5*.34*s,0,hAt(x,z)+9*s); }
// the hollow : a forest of them, the biggest in the middle ; a few lean out of Blackwood too
for(const s of scatter(46,{x0:-188,x1:-68,z0:-228,z1:-112},(x,z)=>inHollow(x,z,.3)&&freeGround(x,z,3,3)&&Math.hypot(x-HEART.x,z-HEART.z)>15&&Math.hypot(x-GCAMP.x,z-GCAMP.z)>17,10.5)) giantAt(s.x,s.z,RS(.55,1.55)*(.7+hollowK(s.x,s.z)*.6));
for(const s of scatter(14,{x0:-330,x1:-110,z0:-110,z1:110},(x,z)=>glimK(x,z)>.6&&freeGround(x,z,3,2),14)) giantAt(s.x,s.z,RS(.4,.8));   // a few stand in the Glimmerhollow's north band (step 4)
for(const [x,z,s] of [[-118,-140,1.25],[-142,-150,1.05],[-96,-172,1.4],[-160,-196,1.3]]) giantAt(x,z,s); // landmarks you see from the path
{ const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); const PAL=[0xa060d8,0x7a48c8,0xc8509a,0x5a80c8,0x6a50b8,0xb070d0,0x8a3a8a];
  SHROOM_V.forEach((v,k)=>{ const list=GIANT.filter(o=>o.v===k); if(!list.length) return;
    const st=new THREE.InstancedMesh(v.stem,STEM_M,list.length), cp=new THREE.InstancedMesh(v.cap,CAP_M,list.length), gl=new THREE.InstancedMesh(v.gill,GILL_M[k%2],list.length);
    list.forEach((o,j)=>{ e.set(0,o.ry,0); q.setFromEuler(e); m4.compose(V3(o.x,hAt(o.x,o.z)-.2,o.z),q,V3(o.s,o.s,o.s)); st.setMatrixAt(j,m4); cp.setMatrixAt(j,m4); gl.setMatrixAt(j,m4);
      c.set(o.col??PAL[(j*7+k)%PAL.length]); cp.setColorAt(j,c); c.setHSL(.78,.15,RS(.6,.85)); st.setColorAt(j,c); });
    st.castShadow=cp.castShadow=true; st.receiveShadow=cp.receiveShadow=true; scene.add(st,cp,gl); });
  // their glow lights the hollow : every third giant carries a pool light
  GIANT.forEach((o,i)=>{ if(i%3===0) lightSrc(o.x,hAt(o.x,o.z)+7.5*o.s,o.z,o.v%2?0x3ae0ff:0xff5ad8,o.s>1?34:20,.25); }); }
// ---------- small glowing mushrooms, by the thousand
{ const cap=new THREE.SphereGeometry(.2,8,4,0,Math.PI*2,0,Math.PI/2); cap.scale(1,.7,1); const stem=new THREE.CylinderGeometry(.045,.065,.36,5); stem.translate(0,-.17,0);
  const spots=scatter(300,{x0:-190,x1:-66,z0:-230,z1:-110},(x,z)=>inHollow(x,z,.2)&&freeGround(x,z,1,0));
  const stemM=new THREE.MeshLambertMaterial({color:0x8a7a9a,emissive:new THREE.Color(0x3a1a4a),emissiveIntensity:.6});
  const COLS=[[0x2a0a40,0xb050ff],[0x08242a,0x30d0ff],[0x3a0a2a,0xff50c0]];
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  COLS.forEach(([base,em],k)=>{ const list=[]; spots.forEach((p,i)=>{ if(i%3!==k) return; for(let n=0;n<RS(3,9);n++) list.push({x:p.x+RS(-1.3,1.3),z:p.z+RS(-1.3,1.3),s:RS(.55,1.7)}); });
    const capM=new THREE.MeshLambertMaterial({color:base,emissive:new THREE.Color(em),emissiveIntensity:.75});
    const ic=new THREE.InstancedMesh(cap,capM,list.length), is=new THREE.InstancedMesh(stem,stemM,list.length);
    list.forEach((p,j)=>{ e.set(RS(-.25,.25),RS(0,6),RS(-.25,.25)); q.setFromEuler(e); m4.compose(V3(p.x,hAt(p.x,p.z)+.32*p.s,p.z),q,V3(p.s,p.s,p.s)); ic.setMatrixAt(j,m4); is.setMatrixAt(j,m4); }); scene.add(ic,is); }); }
// ---------- glow-grass : violet blades with bright tips, only in the hollow
{ const tex=canvasTex(64,64,(g,W,H)=>{ g.clearRect(0,0,W,H); for(let i=0;i<18;i++){ const x=4+Math.random()*(W-8), h=H*(.45+Math.random()*.55), b=x+(Math.random()-.5)*14; const gr=g.createLinearGradient(0,H,0,H-h); gr.addColorStop(0,'#1a0a28'); gr.addColorStop(.7,pick(['#6a3aa8','#5a2a8a','#2a5a8a','#7a3a9a'])); gr.addColorStop(1,pick(['#f0a0ff','#9af0ff','#ff9ae0'])); g.fillStyle=gr; g.beginPath(); g.moveTo(x-1.6,H); g.quadraticCurveTo(x,H-h*.5,b,H-h); g.lineTo(x+1.6,H); g.fill(); } });
  const q1=new THREE.PlaneGeometry(1.1,.85); q1.translate(0,.42,0); const q2=q1.clone(); q2.rotateY(Math.PI/2); const geo=mergeGeometries([q1,q2]);
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide,emissive:new THREE.Color(0x6a3a9a),emissiveMap:tex,emissiveIntensity:.55});
  mat.onBeforeCompile=s=>{ s.uniforms.uT=GRASS_U; s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.27; transformed.x+=sin(uT*1.3+ph)*.14*position.y; transformed.z+=cos(uT*.9+ph)*.08*position.y;'); };
  const N=4200, im=new THREE.InstancedMesh(geo,mat,N), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(); let k=0;
  for(let t=0;t<N*5&&k<N;t++){ const x=RS(-190,-66), z=RS(-230,-108); if(!inHollow(x,z,.25)) continue; const rn=roadNear(x,z); if(rn.r&&rn.d<rn.r.w/2+.8) continue; if(PADS.some(p=>Math.abs(x-p.x)<p.w/2&&Math.abs(z-p.z)<p.d/2)) continue;
    e.set(0,rnd()*6,0); q.setFromEuler(e); const s=RS(.55,1.15); m4.compose(V3(x,hAt(x,z)-.05,z),q,V3(s,s*RS(.65,1.15),s)); im.setMatrixAt(k++,m4); }
  im.count=k; im.receiveShadow=true; scene.add(im); }
// ---------- crystals : clusters of long octahedra, violet and ice-blue
function crystalVariant(n){ const parts=[]; for(let i=0;i<n;i++){ const g=new THREE.OctahedronGeometry(1,0); const len=i===0?2.4:RS(.9,1.9), r=i===0?.5:RS(.22,.4); g.scale(r,len,r); g.translate(0,len*.75,0);
    const a=RS(0,6.28), tilt=i===0?RS(0,.15):RS(.35,.8); g.rotateX(tilt*Math.cos(a)); g.rotateZ(tilt*Math.sin(a)); g.translate(i?Math.sin(a)*.3:0,0,i?Math.cos(a)*.3:0); parts.push(NI(g)); }
  return mergeGeometries(parts); }
const CRY_V=[crystalVariant(5),crystalVariant(7),crystalVariant(4)];
const CRYSTALS=[]; function crystalAt(x,z,s,y=null,teal=false){ CRYSTALS.push({x,z,s,y,teal,ry:RS(0,6.28),v:Math.floor(rnd()*3)}); if(s>1.2&&y==null) addSolid(x,z,s*1.2,s*1.2); }
for(const s of scatter(60,{x0:-195,x1:-62,z0:-232,z1:-110},(x,z)=>{ const k=hollowK(x,z); return k>.45&&slopeAt(x,z)<.42&&freeGround(x,z,1.5,1); },3)) crystalAt(s.x,s.z,RS(.6,2.4),null,rnd()<.3);
for(const s of scatter(50,{x0:-205,x1:205,z0:-230,z1:60},(x,z)=>freeGround(x,z,2,2)&&slopeAt(x,z)<.4&&(Math.abs(x)>75||z<-200)&&Math.hypot(x-CASTLE.x,z-CASTLE.z)>75&&!inHollow(x,z,.05),9)) crystalAt(s.x,s.z,RS(.5,1.8),null,rnd()<.4);
for(let i=0;i<12;i++){ const a=i/12*6.28+RS(-.2,.2), r=RS(11,15); crystalAt(HEART.x+Math.sin(a)*r,HEART.z+Math.cos(a)*r,RS(.9,2.1)); }
for(const s of scatter(18,{x0:IRONROOT.x-32,x1:IRONROOT.x+32,z0:IRONROOT.z-2,z1:IRONROOT.z+26},(x,z)=>Math.abs(x-IRONROOT.x)>19&&slopeAt(x,z)<.45&&!solidAt(x,z,1),3)) crystalAt(s.x,s.z,RS(.6,1.5),null,rnd()<.3);
{ const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  for(let k=0;k<3;k++) for(const teal of[false,true]){ const list=CRYSTALS.filter(o=>o.v===k&&o.teal===teal); if(!list.length) continue; const im=new THREE.InstancedMesh(CRY_V[k],CRY_M[teal?1:0],list.length);
    list.forEach((o,j)=>{ e.set(RS(-.15,.15),o.ry,RS(-.15,.15)); q.setFromEuler(e); m4.compose(V3(o.x,o.y??hAt(o.x,o.z)-.3*o.s,o.z),q,V3(o.s,o.s,o.s)); im.setMatrixAt(j,m4); }); im.castShadow=true; scene.add(im); }
  for(const [i,o] of CRYSTALS.entries()) if(o.s>1.6&&i%2===0) lightSrc(o.x,hAt(o.x,o.z)+2.5,o.z,o.teal?0x3ad8ff:0xa050ff,22,.2); }
// ---------- the Crystal Heart : a ring of rune stones, an altar, a huge crystal turning in the air, a beam into the sky
{ const y=hAt(HEART.x,HEART.z), fr=new Frame(HEART.x,y,HEART.z,0);
  for(let i=0;i<9;i++){ const a=i/9*6.28, r=7.5; const h=RS(3.4,4.6); fr.geo(G('rstone'+(i%3),()=>jitter(new THREE.BoxGeometry(1.3,1,.8,1,3,1),.12)),RUNE_M,Math.sin(a)*r,h/2-.3,Math.cos(a)*r,RS(-.06,.06),a,RS(-.06,.06),1,h,1);
    addSolid(HEART.x+Math.sin(a)*r,HEART.z+Math.cos(a)*r,1.3,1.3); }
  fr.geo(G('altar',()=>jitter(new THREE.CylinderGeometry(1.6,2,1.1,8),.1)),MAT.stone,0,.4,0); addSolid(HEART.x,HEART.z,3.4,3.4);
  const g=new THREE.Group(); g.position.set(HEART.x,y+6.5,HEART.z); scene.add(g);
  const core=new THREE.Mesh(G('heartCry',()=>{ const o=new THREE.OctahedronGeometry(1,0); o.scale(1.3,3,1.3); return o; }),new THREE.MeshLambertMaterial({color:0x4a1a8a,emissive:new THREE.Color(0xc070ff),emissiveIntensity:2.2,flatShading:true})); g.add(core);
  const inner=new THREE.Mesh(G('heartIn',()=>new THREE.OctahedronGeometry(.8,0)),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffd0ff).multiplyScalar(3)})); inner.scale.set(1,2.2,1); g.add(inner);
  const orbit=[]; for(let i=0;i<4;i++){ const m=new THREE.Mesh(CRY_V[i%3],CRY_M[i%2]); m.scale.setScalar(.45); g.add(m); orbit.push(m); }
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.6,140,12,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(0xb060ff),transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  beam.position.set(HEART.x,y+70,HEART.z); scene.add(beam);
  lightSrc(HEART.x,y+6,HEART.z,0xc070ff,90,.3); MYTH.heart={g,core,inner,orbit,beam,y:y+6.5}; }
// ---------- the goblin camp : hide tents, a green bonfire, a skull totem, a bubbling cauldron, stakes, stolen dwarf crates
{ const y=hAt(GCAMP.x,GCAMP.z), fr=new Frame(GCAMP.x,y,GCAMP.z,0);
  const hide=FM('ghide',fabTex('leather',0x5a4028)), hide2=FM('ghide2',fabTex('fur',0x3a2a1c)), wood=MC(0x3a2618), bone=new THREE.MeshLambertMaterial({map:boneTex().map,flatShading:true});
  for(const [x,z,s] of [[-7,-4,1],[6,-6,1.2],[-5,7,.9],[8,5,1]]){ fr.geo(G('gtent',()=>jitter(new THREE.ConeGeometry(2.2,3.2,7,2,true),.15)),s>1.05?hide2:hide,x,1.55*s,z,0,RS(0,6),0,s,s,s);
    for(let k=0;k<3;k++) fr.cyl(.05,.06,1.4,wood,x+Math.sin(k*2.1)*.25,3.4*s,z+Math.cos(k*2.1)*.25,5); fr.box(.9,1.3,.1,MAT.dark,x+Math.sin(Math.atan2(-x,-z))*1.8*s,.65,z+Math.cos(Math.atan2(-x,-z))*1.8*s,0,0,Math.atan2(-x,-z)); addSolid(GCAMP.x+x,GCAMP.z+z,3.6*s,3.6*s); }
  for(let k=0;k<9;k++){ const a=k/9*6.28; fr.geo(G('fireStone',()=>jitter(new THREE.DodecahedronGeometry(.32,0),.1)),MAT.stone,Math.sin(a)*1.2,.12,Math.cos(a)*1.2); }
  for(let k=0;k<5;k++) fr.box(.18,.18,1.6,MAT.plankD,0,.2,0,0,0,k*.63,.25);
  MYTH.gfire.push({x:GCAMP.x,y:y+.3,z:GCAMP.z,s:1.5}); lightSrc(GCAMP.x,y+2,GCAMP.z,0x5aff4a,80,2.5); addSolid(GCAMP.x,GCAMP.z,2.6,2.6);
  // the totem : three skulls stacked on a pole, horns, green eyes
  { const tx=2.5, tz=-10; fr.cyl(.22,.28,5.5,wood,tx,2.75,tz,7); const eye=new THREE.MeshBasicMaterial({color:new THREE.Color(0x7aff4a).multiplyScalar(4)});
    for(let i=0;i<3;i++){ const yy=2+i*1.35; fr.geo(G('skull',()=>{ const s=new THREE.SphereGeometry(.42,8,6); s.scale(1,1.05,1.15); return s; }),bone,tx,yy,tz+.25); fr.box(.5,.16,.42,bone,tx,yy-.42,tz+.4);
      for(const s of[-1,1]){ fr.geo(G('socketG',()=>new THREE.SphereGeometry(.09,5,4)),eye,tx+s*.16,yy+.05,tz+.68,0,0,0,1,1,1,false); fr.geo(G('ghorn',()=>new THREE.ConeGeometry(.09,.7,5)),bone,tx+s*.45,yy+.35,tz+.1,0,0,-s*.9); } }
    addSolid(GCAMP.x+tx,GCAMP.z+tz,1,1); lightSrc(GCAMP.x+tx,y+4,GCAMP.z+tz+1,0x7aff4a,16,.4); }
  // the cauldron
  { const cx=-3.5, cz=-9; fr.geo(G('cauld',()=>new THREE.SphereGeometry(1,10,6,0,Math.PI*2,Math.PI*.45,Math.PI*.55)),MAT.iron,cx,1.05,cz,0,0,0,1,.9,1);
    const liq=new THREE.Mesh(new THREE.CircleGeometry(.96,14),new THREE.MeshBasicMaterial({color:new THREE.Color(0xb050ff).multiplyScalar(2.2)})); liq.rotation.x=-Math.PI/2; liq.position.copy(fr.world(cx,1.2,cz)); scene.add(liq);
    for(let k=0;k<3;k++){ const a=k*2.1; fr.geo(G('fireStone',()=>jitter(new THREE.DodecahedronGeometry(.32,0),.1)),MAT.stone,cx+Math.sin(a)*.8,.15,cz+Math.cos(a)*.8); }
    MYTH.cauldron=fr.world(cx,1.25,cz); lightSrc(MYTH.cauldron.x,MYTH.cauldron.y+1,MYTH.cauldron.z,0xb050ff,20,.5); addSolid(GCAMP.x+cx,GCAMP.z+cz,2,2); }
  // stakes all around (open to the south, where the path comes in), bones, stolen crates with dwarf runes
  for(let k=0;k<34;k++){ const a=k/34*6.28; if(Math.cos(a)>.82) continue; const r=12.5+RS(-.4,.4); fr.geo(G('stake',()=>{ const c=new THREE.CylinderGeometry(0,.12,2.2,5); c.translate(0,1.1,0); return c; }),wood,Math.sin(a)*r,-.1,Math.cos(a)*r,RS(-.35,-.15)*Math.cos(a),0,RS(-.35,-.15)*Math.sin(a)*-1); }
  for(let k=0;k<14;k++) fr.geo(G('gbone',()=>new THREE.CylinderGeometry(.04,.05,.6,4)),bone,RS(-10,10),.06,RS(-10,10),Math.PI/2,RS(0,6),0);
  const rune=glowMat(0x1a0804,0xff7a2a,2.4);
  for(const [x,z] of [[9,-1],[9.8,.6],[-9,-1]]){ fr.box(1,1,1,MAT.plankD,x,.5,z,1,0,RS(-.3,.3),0); fr.box(.3,.3,.02,rune,x,.6,z+.51,0); addSolid(GCAMP.x+x,GCAMP.z+z,1,1); }
}
// ---------- floating islands : rock spikes turned upside down, purple turf, crystals, a giant mushroom, a glowing fall
const FALL_U={t:{value:0}};
const FALL_M=new THREE.ShaderMaterial({uniforms:FALL_U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
  vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform float t; varying vec2 vUv; void main(){ float s=fract(vUv.y*5.+t*.45+sin(vUv.x*19.)*.08); float streak=.5+.5*sin(vUv.x*34.+sin(vUv.y*9.+t)*2.);
    float a=smoothstep(0.,.2,vUv.x)*smoothstep(1.,.8,vUv.x)*smoothstep(0.,.6,vUv.y)*(.3+.7*streak)*(.55+.45*s); gl_FragColor=vec4(vec3(.5,.55,1.)*a*.9,1.); }`});
const ISLE_TOP=new THREE.MeshLambertMaterial({map:mossTex().map,color:0xb08ad8,flatShading:true}), ISLE_ROCK=new THREE.MeshLambertMaterial({map:stoneTex(0x5a5068,'r').map,color:0x9a90a8,flatShading:true});
function makeIsland(x,y,z,R,fall=true){ const g=new THREE.Group(); g.position.set(x,y,z);
  const top=new THREE.CylinderGeometry(R,R*.9,R*.22,12,2); jitter(top,R*.05); top.translate(0,-R*.11,0);
  const und=new THREE.ConeGeometry(R*.92,R*2.2,11,5); und.rotateX(Math.PI); jitter(und,R*.16); und.translate(0,-R*.22-R*1.1,0);
  const roots=[]; for(let i=0;i<8;i++){ const a=RS(0,6.28), r=RS(.2,.8)*R; const c=new THREE.ConeGeometry(R*.03,R*RS(.6,1.3),4); c.rotateX(Math.PI); c.translate(Math.sin(a)*r,-R*.4-R*.5,Math.cos(a)*r); roots.push(NI(c)); }
  g.add(new THREE.Mesh(top,ISLE_TOP)); g.add(new THREE.Mesh(mergeGeometries([NI(und),...roots]),ISLE_ROCK));
  const v=SHROOM_V[Math.floor(rnd()*5)], s=R/14; for(const [geo,mat] of [[v.stem,STEM_M],[v.cap,CAP_M],[v.gill,GILL_M[0]]]){ const m=new THREE.Mesh(geo,mat); m.scale.setScalar(s); m.position.set(R*.25,0,-R*.2); g.add(m); }
  for(let i=0;i<4;i++){ const m=new THREE.Mesh(CRY_V[i%3],CRY_M[i%2]); const a=RS(0,6.28); m.position.set(Math.sin(a)*R*.6,-.2,Math.cos(a)*R*.6); m.scale.setScalar(R*RS(.07,.14)); m.rotation.y=RS(0,6); g.add(m); }
  if(fall){ for(const ry of[0,Math.PI/2]){ const f=new THREE.Mesh(new THREE.PlaneGeometry(R*.22,R*5.5),FALL_M); f.position.set(R*.8,-R*2.75,0); f.rotation.y=ry; g.add(f); } }
  scene.add(g); MYTH.islands.push({g,y,ph:RS(0,6.28),sp:RS(.1,.2)}); return g; }
// no floating islands in the Glimmerhollow (7.3 and section 20 [DÉCIDÉ]) : makeIsland stays for later use, the list is empty
for(const [x,y,z,R,f] of []) makeIsland(x,y,z,R,!!f);
// ---------- Ironroot Hold : the dwarf gate cut into the north-east cliff
const IRON_Y=hAt(IRONROOT.x,IRONROOT.z+4);
{ const fr=new Frame(IRONROOT.x,IRON_Y,IRONROOT.z,0), st=MAT.stone, dark=MAT.dark, ember=glowMat(0x2a0a04,0xff7a2a,2.8), gold=MC(0x8a6a2a);
  MYTH.runes.push({m:ember,k:2.8,glow:true});
  // steps, pillars, lintel, the dark doorway, the great doors with a glowing seam
  for(let i=0;i<3;i++) fr.box(18-i*1.2,.16,2.2,st,0,.08+i*.16,1.2-i*1.4,2.5);
  for(const s of[-1,1]){ fr.box(3.4,17,3.4,st,s*6.8,8.5,-4.5,2.5); fr.box(.35,14,.12,ember,s*6.8,8,-2.75,0); fr.box(4,1.2,4,st,s*6.8,17.4,-4.5,2.5); addSolid(IRONROOT.x+s*6.8,IRONROOT.z-4.5,3.6,3.6); }
  fr.box(17.6,3.2,4,st,0,18.4,-4.5,2.5); fr.box(14,.3,.12,ember,0,17.2,-2.45,0);
  fr.box(10.2,13.6,1,dark,0,6.8,-6.2,0);
  for(const s of[-1,1]){ fr.box(4.9,12.8,.6,MAT.metal,s*2.5,6.6,-5.2,1.2); for(let r=0;r<6;r++) for(let c=0;c<3;c++) fr.box(.22,.22,.12,gold,s*2.5+(c-1)*1.4,1.6+r*2,-4.86,0); }
  fr.box(.14,12.6,.14,ember,0,6.6,-4.9,0); addSolid(IRONROOT.x,IRONROOT.z-5.2,10,1.6);
  // the stone king above the gate : brow, nose, a beard of stone, burning eyes
  fr.box(7,6,3,st,0,23,-5.2,2.5); fr.box(7.6,1.1,1.6,st,0,24.4,-3.3,2.5); fr.geo(G('kNose',()=>new THREE.ConeGeometry(.9,2.6,4)),st,0,22.6,-3.4,-.35,Math.PI/4,0);
  fr.geo(G('kBeard',()=>jitter(new THREE.ConeGeometry(3.6,7,8,3),.25)),st,0,18.6,-3.6,Math.PI,0,0,1,1,.55);
  for(const s of[-1,1]) fr.box(1.3,.55,.3,ember,s*1.8,23.6,-3.6,0);
  // banners hanging from the lintel
  const ban=new THREE.MeshLambertMaterial({map:canvasTex(64,256,(g,W,H)=>{ g.fillStyle='#4a0e12'; g.fillRect(0,0,W,H); g.fillStyle='#c8a040'; g.fillRect(4,6,W-8,4); g.fillRect(4,H-30,W-8,4);
    g.strokeStyle='#e0b850'; g.lineWidth=5; g.beginPath(); g.moveTo(W/2,60); g.lineTo(W/2,170); g.moveTo(W/2-22,90); g.lineTo(W/2,60); g.lineTo(W/2+22,90); g.moveTo(W/2-20,150); g.lineTo(W/2+20,130); g.stroke();
    g.fillStyle='#4a0e12'; g.beginPath(); g.moveTo(0,H); g.lineTo(W/2,H-24); g.lineTo(W,H); g.fill(); speckle(g,W,H,600,.15,false,1.5); }),side:THREE.DoubleSide,alphaTest:.5});
  for(const s of[-1,1]) fr.geo(G('banP',()=>new THREE.PlaneGeometry(2.2,8.6)),ban,s*10.5,12.6,-2.6,0,0,0,1,1,1,false);
  for(const s of[-1,1]) fr.box(.2,.2,3,MAT.iron,s*10.5,17,-3.6,0);
  // braziers on tripods (fire + light) at the steps and the court corners
  for(const [x,z] of [[-9.5,2.5],[9.5,2.5],[-15,16],[15,16]]){ for(let k=0;k<3;k++){ const a=k*2.1; fr.geo(G('tripod',()=>new THREE.CylinderGeometry(.05,.05,1.6,4)),MAT.iron,x+Math.sin(a)*.3,.75,z+Math.cos(a)*.3,Math.cos(a)*.25,0,-Math.sin(a)*.25); }
    fr.geo(G('bowl',()=>new THREE.SphereGeometry(.6,8,4,0,Math.PI*2,Math.PI*.5,Math.PI*.5)),MAT.iron,x,1.65,z); fr.box(.8,.2,.8,ember,x,1.55,z,0); const p=fr.world(x,1.7,z);
    FIRES.push({x:p.x,y:p.y,z:p.z,s:1}); lightSrc(p.x,p.y+1.2,p.z,0xff8a3a,44,2); addSolid(p.x,p.z,1.2,1.2); }
  // the forge : hearth, coals, a chimney into the cliff, the anvil, a quench trough
  { const x=-10, z=10; fr.box(3.4,1.3,2.4,st,x,.65,z,2.5); fr.box(2.6,.2,1.6,ember,x,1.35,z,0); fr.cyl(.7,1.1,9,st,x,5.8,z-1.2,8,2.5); fr.box(3.6,.5,2.8,st,x,2.6,z-.6,2.5);
    const p=fr.world(x,1.5,z); lightSrc(p.x,p.y+.8,p.z,0xff6a1a,60,2.2); SMOKERS.push({x:p.x,y:p.y+9,z:p.z-1.2,t:0}); addSolid(p.x,p.z,3.6,2.6);
    fr.box(.7,.42,.42,MAT.iron,x+4.2,.21,z,0); fr.box(1.2,.26,.46,MAT.iron,x+4.2,.55,z,0); fr.geo(G('anvHorn',()=>new THREE.ConeGeometry(.15,.55,5)),MAT.iron,x+5.05,.55,z,0,0,-Math.PI/2); addSolid(p.x+4.4,p.z,1.6,.8);
    fr.box(2.4,.6,.9,MAT.plankD,x+1,.3,z+3,1); fr.box(2.2,.05,.7,new THREE.MeshLambertMaterial({color:0x101828}),x+1,.58,z+3,0); MYTH.anvil=fr.world(x+4.2,.72,z); }
  // the lava channel along the cliff foot, and the mine : rails, sleepers, a cart full of crystal, a side tunnel
  fr.box(30,.12,1.2,ember,0,.06,-8.6,0);
  { const tx=16, tz=-6; fr.box(5,6,1,dark,tx,3,tz-1.5,0); fr.box(6.4,1,2,st,tx,6.4,tz-1,2.5); for(const s of[-1,1]) fr.box(1,6.4,2,st,tx+s*2.9,3.2,tz-1,2.5);
    for(let i=0;i<10;i++) fr.box(1.6,.1,.25,MAT.plankD,tx,.05,tz+i*1.6,0); for(const s of[-1,1]) fr.box(.08,.08,16,MAT.iron,tx+s*.55,.12,tz+7.2,0);
    fr.box(1.6,1,2.2,MAT.metal,tx,.85,tz+8,1.2); for(let i=0;i<4;i++){ const p=fr.world(tx+RS(-.5,.5),1.2,tz+8+RS(-.7,.7)); CRYSTALS.length; const m=new THREE.Mesh(CRY_V[i%3],CRY_M[0]); m.position.copy(p); m.scale.setScalar(.35); m.rotation.set(RS(-.4,.4),RS(0,6),RS(-.4,.4)); scene.add(m); }
    addSolid(IRONROOT.x+tx,IRONROOT.z+tz+8,1.8,2.4); }
  // boulders frame the cliff so the terrain seam never shows
  const BR=new THREE.MeshLambertMaterial({map:stoneTex(0x4a4450,'b').map,flatShading:true});
  for(let i=0;i<22;i++){ const x=RS(-34,34), s=RS(2.5,7); if(Math.abs(x)<10) continue; fr.geo(G('cliffB'+(i%4),()=>jitter(new THREE.DodecahedronGeometry(1,0),.3)),BR,x,s*.3,-8-RS(0,4),RS(0,3),RS(0,6),RS(0,3),s,s*RS(.8,1.3),s); }
  addSolid(IRONROOT.x,IRONROOT.z-8.5,70,3);
}
// a dwarf look (used by the statues here and by the living dwarves later)
function dwarfLook(o={}){ return {skin:pickS([0xd8a882,0xc08a62,0xe0b494,0xb07a52]),hair:pickS([0x8a3a1a,0x5a2a14,0x2a1d14,0x9a8a7a,0xb05a2a,0x6a5a4a]),hairStyle:'short',beard:'long',hgt:.74,wide:1.32,deep:1.18,headS:1.12,build:'big',
  top:'tunic',topC:pickS([0x4a3020,0x5a2a1a,0x3a3a44,0x2a3a2a]),fab:'leather',belt:0x1a1410,trim:0xc8a040,bottom:'hose',botC:0x2a2420,feet:'boots',hat:'dhelm',scar:rnd()<.4?1:0,age:rnd()<.3?2:1,...o}; }
function dwarfBeard(g,o){ const u=g.userData, H=HUM[o.female?'f':'m']; for(const m of u.bones.Head.children){ if(m.isMesh&&H.parts.hair_beard&&m.geometry===H.parts.hair_beard.g){ m.scale.set(1.28,1.85,1.35); } }
  const bm=humHairMat(o,H.parts.hair_beard?H.parts.hair_beard.mat:'MI_Hair');
  const bc=part(G('dbeardC',()=>{ const c=new THREE.ConeGeometry(.1,.34,7,3); c.rotateX(Math.PI); c.translate(0,-.17,0); jitter(c,.012); return c; }),bm,0,-.075,.062,u.head); bc.scale.set(1,1,.5); bc.rotation.x=-.38;
  for(const s of[-1,1]){ const b=part(G('dbraid',()=>{ const c=new THREE.ConeGeometry(.022,.2,5); c.translate(0,-.1,0); return c; }),bm,s*.05,-.25,.12,u.head); b.rotation.x=-.3; part(G('dring',()=>new THREE.TorusGeometry(.024,.008,4,8)),MC(0xc8a040),s*.05,-.31,.15,u.head).rotation.x=Math.PI/2-.3; } }
// the two stone kings flanking the gate (a dwarf body turned to stone, 6 m tall, holding a hammer)
const STATUE_M=new THREE.MeshLambertMaterial({map:trep(stoneTex(0x8a8478,'s'),1,1).map,color:0xe0d8d0,emissive:new THREE.Color(0x2a1a10),flatShading:true});
if(HUM_OK) for(const s of[-1,1]){ const o=dwarfLook({hat:'dhelm',beard:'long'}); const g=makeHuman(o); dwarfBeard(g,o); const hm=makeHammer(); hm.rotation.x=Math.PI/2; hm.position.set(0,-.07,.01); g.userData.hands[1].add(hm);
  g.userData.hold=true; animHuman(g,0,0,0); g.traverse(m=>{ if(m.isMesh){ m.material=STATUE_M; m.castShadow=true; m.receiveShadow=true; } });
  const x=IRONROOT.x+s*13.6, z=IRONROOT.z-1.8; g.position.set(x,IRON_Y+1.2,z); g.scale.setScalar(6.4); g.rotation.y=-s*.25; scene.add(g);
  const fr=new Frame(x,IRON_Y,z,0); fr.box(3.4,1.2,3.4,MAT.stone,0,.6,0,2.5); addSolid(x,z,3.4,3.4); }

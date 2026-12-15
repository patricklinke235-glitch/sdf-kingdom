// ===================== 02b STATIC BUILD : parts in a local frame, merged per material and per 80 m cell (few draw calls)
const SB=new Map(); let _sbid=0;
const _q=new THREE.Quaternion(), _e=new THREE.Euler(), _sv=new THREE.Vector3(), _pv=new THREE.Vector3();
const KEEP=['position','normal','uv'];
function sPush(geo,mat,m4,shadow=true){
  const g=geo.index?geo.toNonIndexed():geo.clone(); g.applyMatrix4(m4);
  for(const k of Object.keys(g.attributes)) if(!KEEP.includes(k)) g.deleteAttribute(k);
  if(!g.attributes.uv) g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  g.morphAttributes={};
  const id=mat.userData.sbid??(mat.userData.sbid=++_sbid);
  const key=id+'|'+Math.floor(m4.elements[12]/80)+'|'+Math.floor(m4.elements[14]/80)+'|'+(shadow?1:0);
  let b=SB.get(key); if(!b){ b={mat,geos:[],shadow}; SB.set(key,b); } b.geos.push(g);
}
function sFlush(){ let n=0; for(const b of SB.values()){ const g=mergeGeometries(b.geos,false); if(!g){ console.warn('merge failed'); continue; } g.computeBoundingSphere(); const m=new THREE.Mesh(g,b.mat); m.castShadow=b.shadow; m.receiveShadow=true; m.matrixAutoUpdate=false; scene.add(m); farCull(m); n++; } SB.clear(); return n; }
// a local frame : position + heading, parts given in local metres
class Frame{
  constructor(x,y,z,ry=0,parent=null){ this.m=new THREE.Matrix4().compose(_pv.set(x,y,z),_q.setFromEuler(_e.set(0,ry,0)),_sv.set(1,1,1)); if(parent) this.m.premultiply(parent.m); }
  sub(x,y,z,ry=0){ return new Frame(x,y,z,ry,this); }
  local(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){ return new THREE.Matrix4().compose(_pv.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_sv.set(sx,sy,sz)).premultiply(this.m); }
  geo(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,shadow=true){ sPush(geo,typeof mat==='number'?MC(mat):mat,this.local(x,y,z,rx,ry,rz,sx,sy,sz),shadow); return this; }
  box(w,h,d,mat,x,y,z,tile=0,rx=0,ry=0,rz=0,shadow=true){ return this.geo(boxGeo(w,h,d,tile),mat,x,y,z,rx,ry,rz,1,1,1,shadow); }
  cyl(rt,rb,h,mat,x,y,z,seg=10,tile=0,open=false,shadow=true){ return this.geo(cylGeo(rt,rb,h,seg,tile,open),mat,x,y,z,0,0,0,1,1,1,shadow); }
  cone(r,h,mat,x,y,z,seg=10,tile=0){ return this.geo(coneGeo(r,h,seg,tile),mat,x,y,z); }
  world(x,y,z){ return _pv.set(x,y,z).applyMatrix4(this.m).clone(); }
}
// ---------- geometry with world-scaled UVs (tile = metres per texture repeat; 0 = plain 0..1)
const _gc={};
function boxGeo(w,h,d,tile=0){ const k=`b|${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${tile}`; if(_gc[k]) return _gc[k];
  const g=new THREE.BoxGeometry(w,h,d); if(tile){ const uv=g.attributes.uv; const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let f=0;f<6;f++) for(let i=0;i<4;i++){ const j=f*4+i; uv.setXY(j,uv.getX(j)*dims[f][0]/tile,uv.getY(j)*dims[f][1]/tile); } }
  return _gc[k]=g; }
function cylGeo(rt,rb,h,seg=10,tile=0,open=false){ const k=`c|${rt}|${rb}|${h}|${seg}|${tile}|${open}`; if(_gc[k]) return _gc[k];
  const g=new THREE.CylinderGeometry(rt,rb,h,seg,1,open); if(tile){ const uv=g.attributes.uv, per=Math.PI*2*Math.max(rt,rb); for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*per/tile,uv.getY(i)*h/tile); }
  return _gc[k]=g; }
function coneGeo(r,h,seg=10,tile=0){ const k=`k|${r}|${h}|${seg}|${tile}`; if(_gc[k]) return _gc[k];
  const g=new THREE.ConeGeometry(r,h,seg,4,true); if(tile){ const uv=g.attributes.uv, per=Math.PI*2*r, sl=Math.hypot(r,h); for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*per/tile,uv.getY(i)*sl/tile); }
  return _gc[k]=g; }
// gable wall triangle (in the xy plane, base on y=0)
function gableGeo(w,h){ const k=`gable|${w}|${h}`; if(_gc[k]) return _gc[k]; const s=new THREE.Shape(); s.moveTo(-w/2,0); s.lineTo(w/2,0); s.lineTo(0,h); s.closePath(); const g=new THREE.ShapeGeometry(s);
  const uv=g.attributes.uv, p=g.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,p.getX(i)/3,p.getY(i)/3); return _gc[k]=g; }
// pointed (gothic) arch opening, flat in xy
function archGeo(w,h){ const k=`arch|${w}|${h}`; if(_gc[k]) return _gc[k]; const s=new THREE.Shape(); s.moveTo(-w/2,0); s.lineTo(-w/2,h-w*.6); s.quadraticCurveTo(-w/2,h-w*.1,0,h); s.quadraticCurveTo(w/2,h-w*.1,w/2,h-w*.6); s.lineTo(w/2,0); s.closePath(); const g=new THREE.ShapeGeometry(s,6);
  const uv=g.attributes.uv, p=g.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h); return _gc[k]=g; }
// gable roof : two slabs + ridge, ridge along local x. fr = frame, y0 = eaves height
function gableRoof(fr,w,d,y0,pitch,mat,over=.45,thick=.16){
  const half=d/2+over, rise=Math.tan(pitch)*(d/2), slope=Math.hypot(half,Math.tan(pitch)*half);
  for(const s of[-1,1]){ const cz=s*half/2, cy=y0+rise-Math.tan(pitch)*half/2; fr.box(w+over*2,thick,slope,mat,0,cy+.05,cz,1.6,s*pitch,0,0); }
  fr.box(w+over*2+.1,.22,.3,MAT.beam,0,y0+rise+.12,0,0,0,0,0);
  return rise; }
// shared world materials (built once)
const MAT={};
function initMats(){
  const st=stoneTex(0x6a6474), st2=stoneTex(0x7a7060,'w'), rb=rubbleTex(), cb=cobbleTex(), pl=plankTex(0x5a4430), pld=plankTex(0x3a2a1e,'d'), plg=plankTex(0x5a5448,'g'),
    sh=shingleTex(0x5a4434), shr=shingleTex(0x6a3a2a), th=thatchTex(), mt=metalTex(), sl=slateTex(), mo=mossTex();
  Object.assign(MAT,{
    stone:wmat(st,1,1), stoneW:wmat(st2,1,1), rubble:wmat(rb,1,1), cobble:wmat(cb,1,1),
    plank:wmat(pl,1,1), plankD:wmat(pld,1,1), plankG:wmat(plg,1,1), beam:SM({map:trep(pld,.4,1).map,color:0x8a7a6a,roughness:.9}),
    shingle:wmat(sh,1,1), shingleR:wmat(shr,1,1), thatch:wmat(th,1,1), metal:wmat(mt,1,1,{metalness:.35,roughness:.65}), slate:wmat(sl,1,1,{roughness:.7}), moss:wmat(mo,1,1),
    plaster:SM({map:plasterTex().map,roughness:.95}), plasterD:SM({map:plasterTex('d').map,roughness:.95}),
    iron:SM({color:0x2a2a2e,metalness:.6,roughness:.5}), dark:MC(0x0c0a0a), rope:MC(0x8a7a50),
    winLit:glowMat(0x2a1a0a,0xffa040,2.4,{map:windowTex(true)}), winDark:SM({map:windowTex(false),roughness:.3,metalness:.1}),
    stained:glowMat(0x101018,0xffffff,1.6,{map:stainedTex(),emissiveMap:stainedTex()}),
    lantern:LAMP, ember:glowMat(0x3a1404,0xff6a1a,4), techBlue:glowMat(0x0a1a2a,0x3ab8ff,3.5), bulb:glowMat(0x302010,0xffc070,4),
  });
  MAT.stained.userData.k=1.6;
}
function plasterTex(v=''){ return wtex('plaster'+v,256,256,(g,W,H)=>{ g.fillStyle=v?'#a89c86':'#cfc2a6'; g.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){ g.fillStyle=`rgba(${pick(['120,100,70','90,80,60','160,150,120'])},${Math.random()*.18})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,10+Math.random()*40,8+Math.random()*30,0,0,7); g.fill(); }
  for(let i=0;i<14;i++){ const x=Math.random()*W, gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(60,50,30,.0)'); gr.addColorStop(1,'rgba(60,50,30,.3)'); g.fillStyle=gr; g.fillRect(x,Math.random()*H*.5,3+Math.random()*8,H); }
  for(let i=0;i<5;i++){ const x=Math.random()*W, y=Math.random()*H, w=10+Math.random()*30, h=8+Math.random()*20; g.fillStyle='#7a6a50'; g.fillRect(x,y,w,h); for(let k=0;k<6;k++){ g.fillStyle='rgba(60,40,30,.6)'; g.fillRect(x+Math.random()*w,y+Math.random()*h,6,3); } }
  speckle(g,W,H,4000,.1,false,1.5); }); }
function windowTex(lit){ return canvasTex(64,96,(g,W,H)=>{
  if(lit){ const gr=g.createRadialGradient(W/2,H*.6,4,W/2,H*.6,W*.9); gr.addColorStop(0,'#fff0c0'); gr.addColorStop(.5,'#ffb050'); gr.addColorStop(1,'#a04a10'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle='rgba(40,20,10,.55)'; g.fillRect(W*.15,H*.62,W*.3,H*.38); g.fillRect(W*.6,H*.7,W*.25,H*.3); }
  else { g.fillStyle='#0e1218'; g.fillRect(0,0,W,H); g.fillStyle='rgba(120,130,170,.25)'; g.beginPath(); g.moveTo(0,0); g.lineTo(W*.5,0); g.lineTo(0,H*.5); g.fill(); }
  g.strokeStyle='#1a1008'; g.lineWidth=5; g.strokeRect(2,2,W-4,H-4); g.lineWidth=3; g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.moveTo(0,H*.45); g.lineTo(W,H*.45); g.stroke();
  g.lineWidth=1; g.strokeStyle='rgba(20,10,5,.6)'; for(let y=12;y<H;y+=12){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y-10); g.stroke(); } }); }
function stainedTex(){ return WT.stained?.map||(WT.stained={map:canvasTex(128,256,(g,W,H)=>{ g.fillStyle='#0a0810'; g.fillRect(0,0,W,H);
  const C=['#3a2aff','#ff2a4a','#ffb02a','#2aff9a','#a02aff','#2ac8ff'];
  for(let y=0;y<H;y+=14) for(let x=0;x<W;x+=14){ g.fillStyle=C[Math.floor(Math.random()*C.length)]; g.globalAlpha=.5+Math.random()*.5; g.fillRect(x+1,y+1,12,12); } g.globalAlpha=1;
  g.strokeStyle='#0a0810'; g.lineWidth=3; for(let i=0;i<30;i++){ g.beginPath(); g.moveTo(Math.random()*W,Math.random()*H); g.lineTo(Math.random()*W,Math.random()*H); g.stroke(); }
  g.fillStyle='rgba(255,240,200,.9)'; g.beginPath(); g.arc(W/2,H*.3,18,0,7); g.fill(); })}).map; }

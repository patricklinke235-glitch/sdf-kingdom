// ===================== 30 CASTLE : step 9 of the design document (6.6 the castle room by room, 6.7 the boss gates, 8.3 the fight step by step,
// 10.9.6 poise, 10.9.7 announced attacks, 10.10 the hit cap and the arena rules, 10.11 fixed damage). The castle outside (04_town.js) is [DÉCIDÉ] and not touched.
// The inside : "each inner room is its own scene, with one second of black at each door" (6.6). So the rooms live in a quiet bit of sea far from everything (POCKET),
// one room shown at a time, on its own floor height (hAt is wrapped only there and only while you are inside).
// The numbers are in data/balance.json (castle). The mini-bosses are in 30b_castle_bosses.js, the king in 30c_king.js. Both use the boss engine at the end of this file.
const CQ=new URLSearchParams(location.search);
const CBAL=BAL.castle;
const POCKET={x:205,z:179,y:60};   // the sea there is 5-10 m deep and empty ; every room fits in 88 x 54 around this point
Object.assign(S_ST_DEFAULTS,{castle:{beaten:{},cp:null,seen:false},kingBeaten:false,castleOwned:false,coat:['packmother'],berryTrust:0});
for(const k of['castle','kingBeaten','castleOwned','coat','berryTrust']) if(S.st&&S.st[k]===undefined) S.st[k]=JSON.parse(JSON.stringify(S_ST_DEFAULTS[k]));
const CIN={on:false,room:null,idx:-1,alarm:false,wave:0,foes:[],boss:null,arena:null,busy:false,lit:[]};
const cRS=(a,b)=>a+Math.random()*(b-a);
const cCol=v=>typeof v==='string'?Number(v):v;
// ---------- the ground and the camera inside (wraps : 02_terrain.js hAt, 10_combat.js updateCamera, 07_ui.js zoneName)
{ const _h=hAt; hAt=function(x,z){ if(CIN.on){ const lx=x-POCKET.x, lz=z-POCKET.z; if(Math.abs(lx)<75&&Math.abs(lz)<60){ const R=CIN.room; return POCKET.y+(R&&R.floor?R.floor(lx,lz):0); } } return _h(x,z); }; }
{ const _uc=updateCamera; updateCamera=function(dt){ _uc(dt); if(!CIN.on||!CIN.room) return; const R=CIN.room, p=camera.position;
  p.x=clamp(p.x,POCKET.x-R.w/2+.7,POCKET.x+R.w/2-.7); p.z=clamp(p.z,POCKET.z-R.d/2+.7,POCKET.z+R.d/2-.7); const f=hAt(p.x,p.z); p.y=clamp(p.y,f+.6,POCKET.y+(R.ceil||60)-.6); }; }
{ const _zn=zoneName; zoneName=function(p){ return CIN.on&&CIN.room?'THE CASTLE · '+CIN.room.name.toUpperCase():_zn(p); }; }

// ---------- building blocks : real meshes in a group per room (Frame statics are merged and can never hide, CONTRACT 6)
const CBOX=new THREE.BoxGeometry(1,1,1), CPLANE=new THREE.PlaneGeometry(1,1);
const _cmat={};
function cTexMat(key,texF,rx,ry,col=0xffffff,o={}){ const k=key+'|'+rx+'|'+ry+'|'+col; if(_cmat[k]) return _cmat[k]; const t=texF(), m=t.map.clone(); m.repeat.set(rx,ry); m.needsUpdate=true;
  return _cmat[k]=new THREE.MeshLambertMaterial({map:m,color:col,...o}); }
const cGlow=(c,k=1.6)=>new THREE.MeshBasicMaterial({color:new THREE.Color(cCol(c)).multiplyScalar(k),fog:false});
const cAdd=(c,op=.35)=>new THREE.MeshBasicMaterial({color:new THREE.Color(cCol(c)),transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
function cMesh(R,geo,mat,x,y,z,ry=0){ const m=new THREE.Mesh(geo,mat); m.position.set(POCKET.x+x,POCKET.y+y,POCKET.z+z); m.rotation.y=ry; R.grp.add(m); return m; }
function cBox(R,w,h,d,mat,x,y,z,ry=0,solid=false){ const m=cMesh(R,CBOX,mat,x,y+h/2,z,ry); m.scale.set(w,h,d); if(solid) cSolid(R,x,z,w,d,ry); return m; }
function cSolid(R,x,z,w,d,ry=0){ const s=addSolid(POCKET.x+x,POCKET.z+z,w,d,ry,POCKET.y+60); setSolid(s,R===CIN.room); R.sol.push(s); return s; }
function cCyl(R,r0,r1,h,mat,x,y,z,seg=10,solid=false){ const m=cMesh(R,G('ccyl'+seg,()=>new THREE.CylinderGeometry(1,1,1,seg)),mat,x,y+h/2,z); m.scale.set(r0,h,r0); if(r1!==r0){ m.geometry=new THREE.CylinderGeometry(r1/r0,1,1,seg); } if(solid) cSolid(R,x,z,r0*1.8,r0*1.8); return m; }
function cLight(R,x,y,z,col,pw=40,fl=1){ const s=lightSrc(POCKET.x+x,POCKET.y+y,POCKET.z+z,col,pw,fl); LIGHT_SRC.splice(LIGHT_SRC.indexOf(s),1); R.lights.push(s); return s; }
function cTorch(R,x,y,z){ cBox(R,.12,.6,.12,MC(0x2a2620),x,y,z); const f=cMesh(R,G('cflame',()=>new THREE.ConeGeometry(.16,.45,6)),cGlow(0xff8a2a,2.2),x,y+.85,z); R.flames.push(f); cLight(R,x,y+1,z,0xff8a3a,34,2); }
// a room : floor, four walls, a ceiling for the inside ones, the two doors. Local x is across, local z runs from the entrance (+d/2) to the exit (-d/2)
function cShell(R,o){ const w=R.w, d=R.d, H=R.wallH;
  const wall=cTexMat('cw'+R.id,()=>stoneTex(o.stone??0x5a5a62,'c'),Math.max(1,d/6),Math.max(1,H/6),o.wallC??0xffffff), wallX=cTexMat('cwx'+R.id,()=>stoneTex(o.stone??0x5a5a62,'c'),Math.max(1,w/6),Math.max(1,H/6),o.wallC??0xffffff);
  if(!o.noFloor) cMesh(R,CPLANE,cTexMat('cf'+R.id,o.floorTex||(()=>cobbleTex()),w/3,d/3,o.floorC??0xffffff),0,.02,0).rotation.x=-Math.PI/2, R.grp.children[R.grp.children.length-1].scale.set(w,d,1);
  for(const s of[-1,1]){ cBox(R,2,H,d+4,wall,s*(w/2+1),0,0,0,true); cBox(R,w+4,H,2,wallX,0,0,s*(d/2+1),0,true); }
  if(R.ceil) cBox(R,w+4,1,d+4,cTexMat('cc'+R.id,()=>stoneTex(0x34323a,'k'),w/6,d/6,o.ceilC??0x8a8a90),0,R.ceil,0);
  else for(const s of[-1,1]) for(let i=-w/2;i<=w/2;i+=2.2) cBox(R,1,1.2,1,wallX,i,H,s*(d/2+1.2));   // merlons on the open-air rooms
  // the doors : a dark arch with planks, at both ends
  const dz=[d/2-.05,-d/2+.05]; for(let k=0;k<2;k++){ const z=dz[k], ry=k?0:Math.PI, ex=k?R.exitX||0:0, yb=R.floor?R.floor(ex,z):0;
    cMesh(R,archGeo(3.6,5.2),MC(0x0c0a0a),ex,yb,z,ry); cBox(R,3.2,4.6,.25,cTexMat('cdoor',()=>plankTex(0x3a2a1a,'d'),1,2),ex,yb,z+(k?.2:-.2),ry);
    for(let i=-1;i<=1;i+=2) cBox(R,.2,.2,.3,MC(0x1a1a1e),ex+i*1.2,yb+2.4,z+(k?.3:-.3)); } }
// the blue lantern of a checkpoint (6.6 : "une lanterne de fils bleus accrochée au mur, qui s'allume quand tu passes devant")
function cLantern(R,x,y,z){ const g=new THREE.Group(); g.position.set(POCKET.x+x,POCKET.y+y,POCKET.z+z); R.grp.add(g);
  const cage=new THREE.Mesh(G('clan',()=>new THREE.OctahedronGeometry(.32,0)),new THREE.MeshBasicMaterial({color:0x1a2a4a,wireframe:true})); g.add(cage);
  const core=new THREE.Mesh(G('clanc',()=>new THREE.SphereGeometry(.16,8,6)),new THREE.MeshBasicMaterial({color:0x22324a,fog:false})); g.add(core);
  R.lantern={g,core,on:false,src:cLight(R,x,y,z,0x4a8aff,0,1)}; }
function cLanternOn(R){ const L=R.lantern; if(!L||L.on) return; L.on=true; L.core.material.color.setRGB(.5,1.4,3.2); L.src.power=26; SFX.good(); burst(L.g.position.clone(),0x4a8aff,40,3,.9); }
// a stained glass window : coloured panes in lead, glowing from the inside (5.2 : "grands vitraux de couleur qui brillent de l'intérieur")
function glassTex(seed,cols,face=false){ return canvasTex(64,128,(g,W,H)=>{ let s=seed*9301+49297; const r=()=>(s=(s*9301+49297)%233280)/233280;
  g.fillStyle='#0a0808'; g.fillRect(0,0,W,H); for(let y=2;y<H;y+=10) for(let x=2;x<W;x+=10){ g.fillStyle=cols[Math.floor(r()*cols.length)]; g.fillRect(x,y,8+Math.floor(r()*2),8); }
  if(face){ g.fillStyle='rgba(220,220,230,.9)'; g.beginPath(); g.ellipse(W/2,H*.42,W*.28,H*.2,0,0,6.3); g.fill(); g.fillStyle='#0a0a10'; g.fillRect(W*.34,H*.38,6,3); g.fillRect(W*.58,H*.38,6,3); g.fillRect(W*.42,H*.5,W*.16,2); }
  g.strokeStyle='#0a0808'; g.lineWidth=3; g.strokeRect(1,1,W-2,H-2); }); }
function cGlass(R,x,y,z,w,h,ry,cols,seed){ const t=glassTex(seed,cols), m=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,fog:false,color:new THREE.Color(1.5,1.5,1.5)});
  const mesh=cMesh(R,archGeo(w,h),m,x,y,z,ry); R.glass.push(mesh); return mesh; }
// a coloured shaft of light falling on the floor (the chapel)
function cBeam(R,x,y,z,col,len,tilt){ const m=cMesh(R,CPLANE,cAdd(col,.12),x,y,z); m.scale.set(2.4,len,1); m.rotation.set(0,Math.PI/2,tilt); R.beams.push(m); return m; }

// ---------- the rooms (6.6, in order). w across, d along, wallH, ceil (inside rooms), cp : a checkpoint at the entrance, boss : a mini-boss
const C_ROOMS=[
 {id:'gate',name:'The Great Gate',w:60,d:48,wallH:16,outdoor:true,
  foes:[[['royal_guard',-8,6,'p'],['royal_guard',8,6,'p'],['royal_guard',-14,-8],['royal_guard',14,-8],['royal_guard',-4,-16,'p'],['royal_guard',4,-18],['drone',0,0],['drone',-10,-12]],
        [['royal_guard',-6,-20],['royal_guard',6,-20],['royal_guard',-10,-21],['royal_guard',10,-21],['royal_guard',-2,-22],['royal_guard',2,-22],['drone',-6,-18],['drone',6,-18]],
        [['royal_guard',-6,-20],['royal_guard',6,-20],['royal_guard',-10,-21],['royal_guard',10,-21],['royal_guard',-2,-22],['royal_guard',2,-22]]]},
 {id:'court',name:'The Courtyard',w:66,d:50,wallH:16,outdoor:true,cp:true,boss:'berry',
  foes:[[['knight',-10,2,'p'],['knight',10,-4,'p'],['knight',0,-10]],[['knight',-8,-18],['knight',8,-18],['knight',0,-20]]]},
 {id:'ramparts',name:'The Ramparts',w:10,d:52,wallH:2,outdoor:true,wind:true,
  foes:[[['archer',0,10],['archer',-2,-6],['archer',1,-18],['royal_guard_90',0,-12,'p']]]},
 {id:'hall',name:'The Great Hall',w:22,d:42,wallH:14,ceil:14,cp:true,
  foes:[[['royal_guard_90',-6,6,'p'],['royal_guard_90',6,-2,'p'],['royal_guard_90',-6,-12,'p'],['royal_guard_90',6,-16]]]},
 {id:'chapel',name:'The Royal Chapel',w:30,d:46,wallH:22,ceil:22,cp:true,
  foes:[[['knight_92',-6,0,'p'],['knight_92',6,-10,'p'],['knight_92',0,-16]],[['knight_92',-5,-20],['knight_92',5,-20],['knight_92',0,-21]]]},
 {id:'trophy',name:'The Trophy Hall',w:34,d:40,wallH:12,ceil:12,cp:true,boss:'aldric'},
 {id:'kitchens',name:'The Kitchens',w:30,d:36,wallH:8,ceil:8,dark:true,
  foes:[[['night_guard',-6,4,'p'],['night_guard',6,-10,'p'],['castle_dog',-8,-6],['castle_dog',8,2],['castle_dog',0,-14]]]},
 {id:'dungeons',name:'The Dungeons',w:14,d:50,wallH:5,ceil:5,dark:true,
  foes:[[['night_guard',0,10,'p'],['night_guard',0,-6,'p'],['night_guard',2,-18]]]},
 {id:'library',name:'The Library and the Portrait Gallery',w:30,d:44,wallH:12,ceil:12,cp:true,
  foes:[[['knight_95',-6,4,'p'],['knight_95',6,-8,'p'],['knight_95',0,-16]]]},
 {id:'workshop',name:'The Royal Workshop',w:36,d:40,wallH:10,ceil:10,cp:true,boss:'regent'},
 {id:'stair',name:'The Tower Stair',w:22,d:52,wallH:44,ceil:44,cpTop:true,rise:14,
  foes:[[['knight_96',-4,4,'p'],['knight_96',4,-10]],[['knight_96',-4,-22],['knight_96',4,-22]]]},
 {id:'throne',name:'The Throne Room',w:48,d:50,wallH:26,ceil:26,boss:'king'},
 {id:'cellars',name:'The Deep Cellars',w:52,d:50,wallH:14,ceil:14,dark:true,noBack:true,boss:'king2'}];
C_ROOMS.forEach((R,i)=>Object.assign(R,{i,grp:null,sol:[],lights:[],flames:[],glass:[],beams:[],built:false}));
const CROOM=id=>C_ROOMS.find(r=>r.id===id);
CROOM('stair').floor=(x,z)=>clamp((26-z)/52,0,1)*14;   // the stair climbs 14 m from the entrance to the throne room door

// ---------- dressing each room (look : 5.2 and Patrick's photos, colours : 6.6)
const C_DRESS={
 gate(R){ cShell(R,{stone:0x4a4a52,floorTex:()=>cobbleTex()});
  // the moat of black water and the drawbridge (8.3 step 1)
  const moat=new THREE.MeshLambertMaterial({color:0x05070a,emissive:0x020306}); for(const s of[-1,1]){ cBox(R,R.w/2-4,.1,10,moat,s*(R.w/4+2),-.05,15); cSolid(R,s*(R.w/4+2),15,R.w/2-4,10); }
  cBox(R,6,.4,12,cTexMat('cbridge',()=>plankTex(0x4a3420,'b'),2,4),0,-.2,15); for(const s of[-1,1]) cBox(R,.3,1.1,12,MC(0x2a2018),s*3.1,0,15,0,true);
  for(const s of[-1,1]){ cCyl(R,4.5,4.5,24,cTexMat('ctow',()=>stoneTex(0x4a4a52,'t'),4,4),s*9,0,6,12,true); cMesh(R,G('ccone',()=>new THREE.ConeGeometry(1,1,12)),MC(0x1c1e26),s*9,24+5,6).scale.set(5.4,10,5.4); }
  cBox(R,12,8,4,cTexMat('cgh',()=>stoneTex(0x4a4a52,'g'),2,2),0,9,6);
  for(let i=-2;i<=2;i++) cBox(R,.16,8,.16,MC(0x14141a),i*1.4,0,-R.d/2+.6);   // the black iron portcullis over the exit
  for(const [x,z] of[[-6,4],[6,4],[-20,-20],[20,-20],[-20,0],[20,0]]) cTorch(R,x,2.4,z); },
 court(R){ cShell(R,{stone:0x52525a});
  cCyl(R,3.2,3.6,1,cTexMat('cfnt',()=>stoneTex(0x6a6a70,'f'),3,1),0,0,-2,14,true); cCyl(R,.5,.5,3,MC(0x5a5a60),0,0,-2,8);   // the dry fountain
  for(const [x,z] of[[-20,8],[20,8],[-20,-12],[20,-12]]){ cBox(R,2,1.2,2,MC(0x4a4a50),x,0,z,0,true); const k=cCyl(R,.55,.55,3.2,MC(0x6a6a6e),x,1.2,z,8); cMesh(R,G('chd',()=>new THREE.SphereGeometry(.45,8,6)),MC(0x6a6a6e),x,4.8,z); cMesh(R,G('ccr',()=>new THREE.TorusGeometry(.4,.07,4,10)),MC(0x6a6a5a),x,5.2,z).rotation.x=Math.PI/2; }   // statues of the old kings
  for(const [x,z] of[[-30,20],[30,20],[-30,-20],[30,-20],[-6,-22],[6,-22]]) cTorch(R,x,2.4,z); cLantern(R,-4,2.6,R.d/2-1.5); },
 ramparts(R){ cShell(R,{stone:0x4a4a52,floorTex:()=>stoneTex(0x5a5a5e,'r')});
  for(const s of[-1,1]) for(let z=-R.d/2;z<R.d/2;z+=2) cBox(R,.8,1.3,1,MC(0x4a4a52),s*(R.w/2+.4),2,z);
  for(const [x,z] of[[-4.5,14],[4.5,0],[-4.5,-14]]) cTorch(R,x,1.8,z); },
 hall(R){ cShell(R,{stone:0x2a2622,floorC:0x8a7a60,wallC:0xc0b090});
  for(const s of[-1,1]){ cBox(R,2,1,26,cTexMat('ctab',()=>plankTex(0x3a2a18,'t'),1,6),s*5,0,-2,0,true); cBox(R,1.2,.5,26,MC(0x2a1a10),s*7.6,0,-2); }
  for(const s of[-1,1]) for(let z=-14;z<=14;z+=7){ const b=cMesh(R,CPLANE,new THREE.MeshLambertMaterial({map:bannerTex(false).map,alphaTest:.5,side:THREE.DoubleSide,color:0xd8c080}),s*(R.w/2-.1),8,z,s*Math.PI/2); b.scale.set(2.2,5.5,1); }
  for(const s of[-1,1]) for(let k=0;k<6;k++) cBox(R,4,.3,1.4,MC(0x2a2420),s*(R.w/2-2.5),k*.9,-R.d/2+3+k*1.4);   // the two stairs
  for(const [x,z] of[[-10,12],[10,12],[-10,-6],[10,-6],[-10,-18],[10,-18]]) cTorch(R,x,3,z); cLantern(R,-3,2.6,R.d/2-1.5); },
 chapel(R){ cShell(R,{stone:0x3a3e52,floorC:0x9aa0c0,wallC:0xa8b0d0});
  for(const s of[-1,1]) for(let z=-16;z<=12;z+=7){ cGlass(R,s*(R.w/2-.05),6,z,3.4,12,s*-Math.PI/2,['#2a4aa8','#3a6ad8','#d8a83a','#a83a3a','#1a2a6a','#e8c860'],z*7+s); cBeam(R,s*(R.w/2-6),5,z,s>0?0x5a8aff:0xffc85a,13,s*.62); }
  cGlass(R,0,8,-R.d/2+.1,8,13,0,['#2a4aa8','#d8a83a','#a83a3a','#e8c860'],77);
  for(let z=-12;z<=14;z+=4) for(const s of[-1,1]) cBox(R,6,.9,1.2,cTexMat('cpew',()=>plankTex(0x3a2a1a,'p'),2,1),s*5,0,z,0,true);
  cBox(R,6,1.2,3,MC(0x6a6a70),0,0,-R.d/2+5,0,true); for(const s of[-1,1]) cTorch(R,s*3,1.4,-R.d/2+5); cLantern(R,-4,2.6,R.d/2-1.5); },
 trophy(R){ cShell(R,{stone:0x3a2a1e,floorTex:()=>plankTex(0x4a3420,'f'),wallC:0xc8a070});
  const furs=[0x8a5aa8,0xe07aff,0x5ad8ff,0x6a8a3a,0x6a4a2a,0x9af0ff,0xd0f0ff,0x4a9a9a,0xe8f0ff];
  for(let i=0;i<9;i++){ const s=i%2?1:-1, z=14-i*3.4, col=furs[i];   // a head on the wall for each very rare creature ; the Huntsman's ones are mounted, the others are empty plaques
    cBox(R,.3,1.6,1.4,MC(0x3a2414),s*(R.w/2-.15),4,z); R.heads=R.heads||[]; const h=cMesh(R,G('chead',()=>new THREE.ConeGeometry(.55,1.6,6)),MC(col),s*(R.w/2-1.1),4.8,z); h.rotation.z=s*Math.PI/2; R.heads.push(h); }
  for(const [x,z] of[[-12,10],[12,10],[-12,-10],[12,-10]]) cTorch(R,x,3,z); cLantern(R,-4,2.6,R.d/2-1.5); },
 kitchens(R){ cShell(R,{stone:0x3a3a3a,floorTex:()=>stoneTex(0x4a4a48,'k'),wallC:0x9a9a98});
  for(const s of[-1,1]) for(let z=-10;z<=8;z+=9){ cBox(R,4,3,3,MC(0x2a2a28),s*(R.w/2-2.5),0,z,0,true); cMesh(R,archGeo(1.6,1.6),MC(0x050505),s*(R.w/2-4.05),.4,z,s*-Math.PI/2); }   // cold ovens
  for(let i=0;i<5;i++){ const x=-8+i*4, z=-2; cBox(R,.05,1.6,.05,MC(0x2a2a2a),x,5.4,z); const c=cMesh(R,G('ccarc',()=>new THREE.CapsuleGeometry(.4,1.1,3,6)),MC(0x6a3a30),x,4.6,z); }   // carcasses on hooks
  cBox(R,10,1,3,cTexMat('ctab',()=>plankTex(0x3a2a18,'t'),1,6),0,0,8,0,true);
  for(const [x,z] of[[-10,12],[10,-14]]) cTorch(R,x,2.2,z); },
 dungeons(R){ cShell(R,{stone:0x2a3a2a,floorTex:()=>stoneTex(0x3a4a38,'d'),wallC:0x8aa080});
  for(const s of[-1,1]) for(let z=-20;z<=18;z+=6){ for(let k=-2;k<=2;k++) cBox(R,.08,4.4,.08,MC(0x1a1e1a),s*(R.w/2-2.4),0,z+k*.5); }   // cell bars
  for(const z of[16,0,-16]) cTorch(R,R.w/2-.6,2,z); },
 library(R){ cShell(R,{stone:0x3a1e22,floorTex:()=>plankTex(0x3a2018,'l'),wallC:0xc08080});
  const book=cTexMat('cbook',()=>canvasTex(64,64,(g,W,H)=>{ for(let x=0;x<W;x+=4){ g.fillStyle=['#5a1a1a','#2a3a2a','#3a2a1a','#6a5a2a','#1a1a2a'][(x*7)%5]; g.fillRect(x,0,4,H); } g.fillStyle='#120808'; for(let y=0;y<H;y+=16) g.fillRect(0,y,W,2); }),4,2);
  for(const s of[-1,1]) for(let z=-16;z<=4;z+=5) cBox(R,1.2,9,4,book,s*(R.w/2-.7),0,z,0,true);
  for(let z=-12;z<=6;z+=9) for(const s of[-1,1]) cBox(R,1,6,5,book,s*6,0,z,0,true);
  // the two portraits : Dunmere IV and Dunmere V, the same Cloak on both (6.6)
  for(const [k,x] of[[0,-6],[1,6]]){ const t=canvasTex(64,96,(g,W,H)=>{ g.fillStyle='#1a1010'; g.fillRect(0,0,W,H); g.fillStyle='#5a5a60'; g.fillRect(16,40,32,48); g.fillStyle=k?'#b0aca8':'#c8b8a0'; g.beginPath(); g.ellipse(32,30,10,13,0,0,6.3); g.fill();
      g.fillStyle='#e8e8e0'; if(k) g.fillRect(20,24,4,50), g.fillRect(40,24,4,50); g.fillStyle='#7a6a7a'; g.fillRect(22,14,20,4);
      for(let i=0;i<40;i++){ g.fillStyle=['#6a5a48','#8a5aa8','#4a6a8a','#7a3a2a','#5a5a3a'][i%5]; g.fillRect(6+((i*13)%50),48+((i*7)%44),7,5); } g.strokeStyle='#b08a3a'; g.lineWidth=4; g.strokeRect(2,2,W-4,H-4); });
    cMesh(R,CPLANE,new THREE.MeshLambertMaterial({map:t}),x,5.5,-R.d/2+.1).scale.set(4,6,1); }
  for(const [x,z] of[[-10,10],[10,10],[-10,-8],[10,-8]]) cTorch(R,x,3,z); cLantern(R,-4,2.6,R.d/2-1.5); },
 workshop(R){ cShell(R,{stone:0x3a1414,floorTex:()=>plankTex(0x3a1a14,'w'),wallC:0xd08070});
  for(const s of[-1,1]) for(let z=-12;z<=10;z+=11) cCyl(R,.8,.8,R.wallH,MC(0x3a2a2a),s*9,0,z,8,true);
  const thread=new THREE.LineBasicMaterial({color:0x050505}); const pts=[]; for(let i=0;i<40;i++){ const a=[cRS(-12,12),cRS(2,9),cRS(-16,14)], b=[cRS(-12,12),cRS(2,9),cRS(-16,14)]; pts.push(POCKET.x+a[0],POCKET.y+a[1],POCKET.z+a[2],POCKET.x+b[0],POCKET.y+b[1],POCKET.z+b[2]); }
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3)); R.grp.add(new THREE.LineSegments(lg,thread));   // black threads stretched between the columns
  for(const s of[-1,1]) cBox(R,3,1,6,cTexMat('chide',()=>furTex? furTex():clothTex(),2,2,0xa08060),s*14,0,4,0,true);   // tables covered with hides
  for(const [x,z] of[[-14,-10],[14,-12],[-6,12],[6,12]]){ cCyl(R,.25,.25,1.1,MC(0x2a2020),x,0,z,6); cMesh(R,G('cman',()=>new THREE.CapsuleGeometry(.38,.9,3,8)),MC(0x8a6a5a),x,1.7,z); }   // mannequins in bits of the Cloak
  for(const s of[-1,1]){ const sc=cBox(R,.2,2.2,.12,MC(0x9a9aa0),s*1.2,5,-R.d/2+.3); sc.rotation.z=s*.4; }   // the 2 m scissors on the wall
  for(const [x,z] of[[-15,14],[15,14],[-15,-14],[15,-14]]) cTorch(R,x,2.6,z); cLantern(R,-4,2.6,R.d/2-1.5); },
 stair(R){ cShell(R,{stone:0x3a3a48,floorTex:()=>stoneTex(0x4a4a56,'s')});
  for(let z=R.d/2-2;z>-R.d/2;z-=1.2) cBox(R,R.w,.08,.12,MC(0x2a2a34),0,R.floor(0,z)+.01,z);   // the step edges
  cGlass(R,0,R.floor(0,-R.d/2)+1,-R.d/2+.2,7,30,0,['#2a4aa8','#3a6ad8','#d8a83a','#a83a3a','#e8c860','#5a2a8a'],301);   // the 30 m window
  for(const s of[-1,1]) for(let z=16;z>=-20;z-=12) cTorch(R,s*(R.w/2-.6),R.floor(0,z)+2.4,z); cLantern(R,-4,R.floor(-4,-R.d/2+2)+2.6,-R.d/2+1.6); },
 throne(R){ cShell(R,{stone:0x2a2a34,floorTex:()=>stoneTex(0x3a3a44,'th'),floorC:0xa0a0b0});
  // the great rose window over the throne (8.3 : "sous une immense rosace") ; it shows his face during his window attack
  const rose=new THREE.MeshBasicMaterial({map:canvasTex(128,128,(g,W,H)=>{ g.fillStyle='#080608'; g.fillRect(0,0,W,H); for(let k=0;k<12;k++){ g.fillStyle=['#2a4aa8','#a83a3a','#d8a83a','#3a8a5a'][k%4]; g.beginPath(); g.moveTo(64,64); g.arc(64,64,60,k/12*6.28,(k+1)/12*6.28); g.fill(); }
    g.strokeStyle='#080608'; g.lineWidth=4; for(let r=16;r<64;r+=16){ g.beginPath(); g.arc(64,64,r,0,6.3); g.stroke(); } }),fog:false,color:new THREE.Color(1.4,1.4,1.4)});
  R.rose=cMesh(R,G('crose',()=>new THREE.CircleGeometry(7,24)),rose,0,17,-R.d/2+.1); R.roseMat=rose;
  R.roseFace=new THREE.MeshBasicMaterial({map:glassTex(5,['#3a3a4a','#5a5a6a','#2a2a3a'],true),fog:false,color:new THREE.Color(1.8,1.8,1.8)});
  for(const s of[-1,1]) for(let z=-14;z<=14;z+=9.5) cGlass(R,s*(R.w/2-.05),5,z,3.6,13,s*-Math.PI/2,['#5a5a6a','#a83a3a','#3a3a8a','#c8c8d8'],z*5+s*3);
  cBox(R,12,1.2,8,MC(0x3a3640),0,0,-R.d/2+6,0,true); cBox(R,10,.6,6,MC(0x4a2030),0,1.2,-R.d/2+6);   // the dais and its red cloth
  R.throneAt={x:0,z:-R.d/2+6.5}; cBox(R,3,1.2,2,MC(0x2a2a30),0,1.8,-R.d/2+6.8); cBox(R,3,5,.6,MC(0x2a2a30),0,1.8,-R.d/2+5.6); cMesh(R,G('cthr',()=>new THREE.ConeGeometry(.3,1.4,4)),MC(0x5a5a60),0,7.6,-R.d/2+5.6);
  for(const s of[-1,1]) for(let z=-10;z<=16;z+=13){ cCyl(R,1.1,1.1,R.wallH,MC(0x2a2a32),s*14,0,z,10,true); cTorch(R,s*12.6,3,z); } },
 cellars(R){ cShell(R,{stone:0x2a241e,floorTex:()=>dirtTex? dirtTex():stoneTex(0x2a2420,'cl'),floorC:0x8a7a68,wallC:0x8a7060});
  // the heart of the Philmore Malediction : mountains of clothes sewn with black thread, bodies half under cloth, threads from the ceiling, the throne room's wreckage, glass in the dust (8.3)
  const rags=[0x5a4a3a,0x3a3a4a,0x6a3a3a,0x4a5a3a,0x7a6a5a,0x2a2a2a,0x5a3a5a];
  for(let i=0;i<28;i++){ const a=i*2.4, r=19+(i%3)*2.5, x=Math.sin(a)*r, z=Math.cos(a)*Math.min(r,21); const m=cMesh(R,G('crag'+(i%3),()=>new THREE.IcosahedronGeometry(1,0)),MC(rags[i%rags.length]),x,0,z); m.scale.set(cRS(2,4),cRS(1,2.6),cRS(2,4)); m.rotation.y=a; }
  for(let i=0;i<10;i++){ const a=i*.63+.3, x=Math.sin(a)*14, z=Math.cos(a)*13; const b=cMesh(R,G('cbody',()=>new THREE.CapsuleGeometry(.3,1.3,3,6)),MC(0x6a6a5a),x,.3,z); b.rotation.set(Math.PI/2,a,0); const cl=cBox(R,1.2,.15,1.1,MC(rags[i%rags.length]),x,.4,z,a); }
  const th=[]; for(let i=0;i<30;i++){ const x=cRS(-22,22), z=cRS(-20,20); th.push(POCKET.x+x,POCKET.y+R.ceil,POCKET.z+z,POCKET.x+x*.15,POCKET.y+cRS(4,9),POCKET.z+z*.15); }
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(th,3)); R.grp.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x050505})));
  for(let i=0;i<8;i++){ const x=cRS(-18,18), z=cRS(-18,18); if(Math.hypot(x,z)<8) continue; const b=cBox(R,cRS(2,4),cRS(.8,1.6),cRS(1.5,3),MC(0x3a3a44),x,0,z,cRS(0,3)); b.rotation.z=cRS(-.3,.3); }   // the throne room fell here
  for(let i=0;i<40;i++){ const m=cMesh(R,G('cshard',()=>new THREE.PlaneGeometry(.25,.25)),cGlow(['#3a5ad8','#d83a3a','#e8c860'][i%3].replace('#','0x'),1.2),cRS(-22,22),.05,cRS(-20,20)); m.rotation.x=-Math.PI/2; }
  for(const [x,z] of[[-20,-18],[20,-18],[-20,18],[20,18]]) cTorch(R,x,2.4,z); }};

function cBuild(R){ if(R.built) return; R.built=true; R.grp=new THREE.Group(); R.grp.visible=false; scene.add(R.grp); (C_DRESS[R.id]||(r=>cShell(r,{})))(R); }
for(const R of C_ROOMS){ R.entry={x:R.id==='throne'?0:0,z:R.d/2-3}; R.exit={x:R.exitX||0,z:-R.d/2+2.2}; }

// ---------- going from room to room : 1 s of black at each door (6.6)
function cShow(R,on){ cBuild(R); R.grp.visible=on; for(const s of R.sol) setSolid(s,on);
  for(const s of R.lights){ const i=LIGHT_SRC.indexOf(s); if(on&&i<0) LIGHT_SRC.push(s); if(!on&&i>=0) LIGHT_SRC.splice(i,1); } }
function cClearFoes(){ for(const c of CIN.foes.concat(CIN.boss?[CIN.boss]:[], CIN.extra||[])){ const i=CREATURES.indexOf(c); if(i>=0) CREATURES.splice(i,1); scene.remove(c.g); if(c.wrap) scene.remove(c.wrap); if(c.onRemove) c.onRemove(c); }
  CIN.foes=[]; CIN.extra=[]; CIN.boss=null; for(const s of SIGNS) s.m.visible=false; }
function cPlace(x,z,h){ player.pos.set(POCKET.x+x,0,POCKET.z+z); player.pos.y=hAt(player.pos.x,player.pos.z); player.prev.copy(player.pos); if(player.safe) player.safe.copy(player.pos);
  player.h=h; player.vx=player.vz=0; player.st='free'; player.f=0; cam.yaw=h; cam.pos.set(player.pos.x-Math.sin(h)*7,player.pos.y+3.5,player.pos.z-Math.cos(h)*7); cam.look.copy(player.pos); camera.position.copy(cam.pos); }
function cEnterRoom(R,where='entry'){
  if(CIN.room&&CIN.room!==R) cShow(CIN.room,false); cClearFoes(); if(player.lock) setLock(null);
  CIN.on=true; CIN.room=R; CIN.idx=R.i; CIN.alarm=false; CIN.wave=0; CIN.arena=null; $('boss').classList.remove('on'); cShow(R,true);
  const sp=where==='exit'?R.exit:where==='cpTop'?{x:-2,z:-R.d/2+4}:R.entry; cPlace(sp.x,sp.z+(where==='exit'?2:0),where==='exit'?0:Math.PI);
  if(R.foes&&!S.st.kingBeaten) cSpawnWave(R,0); if(R.boss&&!S.st.kingBeaten&&!S.st.castle.beaten[R.boss]&&C_BOSS[R.boss]){ CIN.boss=C_BOSS[R.boss](R); }
  if(R.cp){ S.st.castle.cp=R.id; cLanternOn(R); msg('A lantern of blue thread lights up. You will wake here.',2.6); }
  if(R.lantern&&S.st.castle.cp===R.id) cLanternOn(R);
  if(R.heads) R.heads.forEach((h,i)=>h.visible=i<cCoat().length);
  if(R.onEnter) R.onEnter(R); }
function cGo(R,where){ if(CIN.busy) return; CIN.busy=true; GAME.state='fade'; fade(true); SFX.blip();
  setTimeout(()=>{ cEnterRoom(R,where); setTimeout(()=>{ fade(false); GAME.state='play'; CIN.busy=false; },250); },700); }
function cLeave(){ if(CIN.busy) return; CIN.busy=true; GAME.state='fade'; fade(true);
  setTimeout(()=>{ if(CIN.room) cShow(CIN.room,false); cClearFoes(); CIN.on=false; CIN.room=null; $('boss').classList.remove('on');
    player.pos.set(GATE.x,0,GATE.z+5); player.pos.y=hAt(player.pos.x,player.pos.z); player.prev.copy(player.pos); if(player.safe) player.safe.copy(player.pos); player.h=0; cam.yaw=0;
    cam.pos.set(player.pos.x,player.pos.y+4,player.pos.z-7); setTimeout(()=>{ fade(false); GAME.state='play'; CIN.busy=false; },250); },700); }
function cLocked(R){ if(R!==CIN.room) return false; if(CIN.boss&&!CIN.boss.dead&&!S.st.castle.beaten[R.boss]&&!CIN.boss.letPass) return 'boss';
  if(CIN.alarm&&cAlive().length) return 'alarm'; return false; }
const cAlive=()=>CIN.foes.filter(c=>!c.dead);
// the doors are interactions (04_town.js addInteract) ; they only exist in their own room
function cDoorPos(R,k){ const p=k?R.exit:R.entry, z=k?-R.d/2+1.4:R.d/2-1.4; return V3(POCKET.x+p.x,POCKET.y+(R.floor?R.floor(p.x,z):0),POCKET.z+z); }
for(const R of C_ROOMS){
  if(R.id!=='throne'&&R.id!=='cellars') addInteract({pos:cDoorPos(R,1),r:2.6,when:()=>CIN.on&&CIN.room===R&&!CIN.busy,label:()=>{ const n=C_ROOMS[R.i+1]; return cLocked(R)?'The door is barred':'Go on : '+n.name; },
    act:()=>{ const L=cLocked(R); if(L){ msg(L==='boss'?'The black threads hold the door. Not while '+(CIN.boss.bname||'the boss')+' stands.':'The door is barred until the guards of this room are beaten.',2.4); SFX.blip(); return; } cGo(C_ROOMS[R.i+1],'entry'); }});
  if(!R.noBack) addInteract({pos:cDoorPos(R,0),r:2.6,when:()=>CIN.on&&CIN.room===R&&!CIN.busy,label:()=>cLocked(R)?'The door is barred':R.i===0?'Leave the castle':'Go back : '+C_ROOMS[R.i-1].name,
    act:()=>{ if(cLocked(R)){ msg('The door is barred. You are locked in until this is over.',2.2); SFX.blip(); return; } if(R.i===0) cLeave(); else cGo(C_ROOMS[R.i-1],'exit'); }}); }
// the way in : the great gate of the demo castle, which stays as it is (04_town.js). You can go up any time, at difficulty 100 (3.2, 6.7 n°26)
addInteract({pos:V3(GATE.x,43.5,GATE.z+2.2),r:3.2,when:()=>!CIN.on&&!CIN.busy&&GAME.state==='play',label:()=>S.st.kingBeaten?'Enter your castle':'Enter the castle (difficulty 100)',
  act:()=>{ if(!S.st.castle.seen){ S.st.castle.seen=true; msg('The Great Gate. Everything in here is at difficulty 100.',3); } cGo(C_ROOMS[0],'entry'); }});

// ---------- waves, the alarm and the quiet (6.6 : "si un garde te voit : c'est l'alarme, et tu te bats")
function cSpawnWave(R,n){ const W=R.foes[n]; if(!W) return; CIN.wave=n;
  for(const [key,x,z,p] of W){ const c=cFoe(key,x,z,p==='p'); if(n>0){ c.aggro=true; c.seen=true; } CIN.foes.push(c); } if(n>0) msg('More of the Guard come through the far door !',2.2); }
function castleAlarm(c){ if(CIN.alarm) return; CIN.alarm=true; for(const f of CIN.foes) if(!f.dead) f.aggro=true; msg('The alarm bell rings ! The doors slam shut.',2.6);
  for(let i=0;i<6;i++){ beep(620,.5,'triangle',.05,i*.55,.2); beep(930,.4,'sine',.03,i*.55+.02,.1); } }
function cWaveCheck(){ const R=CIN.room; if(!R||!R.foes||!CIN.alarm) return; if(cAlive().length) return;
  if(R.foes[CIN.wave+1]){ cSpawnWave(R,CIN.wave+1); return; }
  CIN.alarm=false; msg('The room falls quiet. The doors open.',2.4); SFX.good(); }

// ---------- the Guard inside (7.4, 8.3) : royal guards, night guards, archers, knights, castle dogs, drones
const CF_DOT='#9aa0b8';
function cFoeLook(type,key){
  if(type==='dog'){ const g=makeStrayDog(), st=key==='stuffed_beast'; g.scale.setScalar(st?1.8:1.3); g.traverse(m=>{ if(m.isMesh&&m.material&&m.material.color){ m.material=m.material.clone(); m.material.color.multiplyScalar(st?.8:.45); if(st) m.material.color.offsetHSL(.04,-.1,0); } });
    if(st) for(let i=0;i<5;i++) part(CBOX,MC(0x1a1418),cRS(-.2,.2),cRS(.6,.9),cRS(-.5,.5),g).scale.set(.04,.04,.3);   // the black stitches of the stuffing
    return g; }
  if(type==='mannequin'){ const g=makeFolk({skin:0x8a6a5a,hair:0x8a6a5a,top:'dress',topC:0x6a4a3a,bottom:'hose',botC:0x4a3a2a,feet:'boots',build:'thin'}), u=g.userData;
    for(let i=0;i<8;i++) part(CBOX,MC([0x2a2232,0x8a5aa8,0x6a8a3a,0x5a4a2a][i%4]),cRS(-.18,.18),cRS(-.3,.3),.16,u.body||g).scale.set(.12,.12,.02);
    part(G('cmh',()=>new THREE.SphereGeometry(.03,4,3)),MC(0x0a0a0a),0,.02,.12,u.head); return g; }
  if(type==='drone'){ const g=new THREE.Group(); part(CBOX,MC(0x6a6a70),0,0,0,g).scale.set(.6,.22,.6); for(const [x,z] of[[.45,.45],[-.45,.45],[.45,-.45],[-.45,-.45]]){ part(CBOX,MC(0x2a2a2e),x,.1,z,g).scale.set(.06,.08,.06); const r=part(CBOX,MC(0x1a1a1a),x,.16,z,g); r.scale.set(.5,.02,.06); g.userData.rot=(g.userData.rot||[]).concat(r); }
    const eye=part(G('cdeye',()=>new THREE.SphereGeometry(.07,6,4)),new THREE.MeshBasicMaterial({color:0xff2a1a}),0,-.05,.3,g); g.userData.eye=eye;
    const cone=new THREE.Mesh(G('cdcone',()=>new THREE.ConeGeometry(1.4,3,12,1,true).translate(0,-1.5,0)),cAdd(0xfff4d8,.08)); g.add(cone); g.userData.cone=cone; return g; }
  const knight=type==='knight', night=type==='night', archer=type==='archer';
  const g=makeFolk({skin:SKINS[Math.floor(Math.random()*SKINS.length)],hair:0x2a1d14,top:'armor',topC:knight?0x5a5a60:0x6e6e72,tabard:night?0x1a1a22:0x3a3a42,bottom:'armor',botC:0x4a4a50,feet:'armor',hat:'helm',hatC:knight?0x4a4a52:0x6e6e72,build:knight?'big':'muscle'}), u=g.userData;
  if(knight){ g.scale.setScalar(1.12); const sw=new THREE.Group(); part(CBOX,MC(0xb8bcc4),0,.55,0,sw).scale.set(.05,1.1,.12); part(CBOX,MC(0x2a2a2e),0,0,0,sw).scale.set(.3,.06,.08); sw.rotation.x=Math.PI/2; sw.position.set(0,-.07,.02); u.hands[1].add(sw);
    const sh=part(CBOX,MC(0x4a4a52),0,0,.08,u.hands[0]); sh.scale.set(.75,1.5,.08); u.shield=sh; }
  else if(archer){ const bow=part(G('cbow',()=>new THREE.TorusGeometry(.6,.025,4,12,Math.PI)),MC(0x2a1a10),0,0,0,u.hands[0]); bow.rotation.set(0,Math.PI/2,Math.PI/2); }
  else { const hb=makeHalberd(); hb.rotation.x=Math.PI/2; hb.position.set(0,-.07,-.5); u.hands[1].add(hb); u.guard=true; if(night){ part(G('clant',()=>new THREE.BoxGeometry(.14,.2,.14)),cGlow(0xffb050,1.5),0,-.1,0,u.hands[0]); } }
  // the visor slit glows pale blue (7.4)
  part(CBOX,cGlow(0x9ad8ff,1.8),0,.02,.12,u.head).scale.set(.16,.025,.02);
  g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); return g; }
function castleFoeStats(key){ const B=CBAL.foes[key], F=BAL.formula, n=B.difficulty, r=B.rank==='more_rare'?F.more_rare:{health:1,attack:1,defense:1};
  return {health:B.health||Math.round((F.health[0]+F.health[1]*n)*r.health),defense:B.defense||Math.round((F.defense[0]+F.defense[1]*n)*r.defense)}; }
function cFoe(key,lx,lz,patrol){ const B=CBAL.foes[key], st=castleFoeStats(key);
  const type=key.startsWith('knight')?'knight':key==='night_guard'?'night':key==='archer'?'archer':key==='castle_dog'||key==='stuffed_beast'?'dog':key==='drone'?'drone':key==='mannequin'?'mannequin':'guard';
  const g=cFoeLook(type,key), x=POCKET.x+lx, z=POCKET.z+lz;
  const c={kind:'castle',ck:'foe',type,key,B,M:B.moves,g,home:V3(x,0,z),pos:V3(x,0,z),hp:st.health,max:st.health,def:st.defense,rank:B.rank,bname:B.name,boss:false,
    state:'idle',t:cRS(0,2),cd:cRS(.5,1.5),vel:V3(),dead:false,seen:false,aggro:false,h:Math.PI*(lz>0?1:0)+cRS(-.4,.4),rad:type==='knight'?.6:type==='drone'?.4:.45,dT:0,n:0,
    lockY:type==='dog'?.6:type==='drone'?3.3:1.3,dotC:CF_DOT,block:type==='knight',hitsTaken:0};
  if(patrol){ c.pa=V3(x-6,0,z); c.pb=V3(x+6,0,z); c.leg=0; }
  c.pos.y=hAt(x,z)+(type==='drone'?B.moves.hover_m:0); g.position.copy(c.pos); g.rotation.y=c.h; g.userData.sc0=g.scale.clone(); scene.add(g); CREATURES.push(c); return c; }
function cSees(c,d,dx,dz){ if(player.dead||GAME.state!=='play'||CIN.busy) return false; const S2=CBAL.sight, range=c.type==='drone'?S2.drone_range_m:CIN.room&&CIN.room.dark?S2.shadow_range_m:S2.range_m;
  if(d>range) return false; if(d<2.2) return true; return (dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>Math.cos(S2.cone_deg*Math.PI/180); }
function cFace(c,dx,dz,dt,k=7){ c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*k); }
function cHit(c,dmg,reach,min=0){ const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz), front=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.25;
  return d<reach&&front&&!player.iframe&&hurtPlayer(dmg,c.pos,min); }
function cFoeTick(c,dt,t){ const g=c.g, u=g.userData, M=c.M, B=c.B;
  if(c.dead){ c.dT+=dt; if(u.hum) animHuman(g,0,dt,t); else if(c.type==='dog') vFall(c,dt); else { g.position.y-=dt*4; if(g.position.y<hAt(c.pos.x,c.pos.z)) g.visible=false; }
    if(c.dT>2.6&&c.dT<2.65) dissolve(c.pos.clone(),0x6a6a80,24); if(c.dT>3) g.visible=false; return; }
  if(!CIN.on||GAME.state!=='play'||UI.dlg){ if(u.hum) animHuman(g,0,dt,t); return; }
  c.t-=dt; c.cd-=dt; const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  if(!c.aggro){ if(cSees(c,d,dx,dz)){ c.seen=true; c.aggro=true; castleAlarm(c); }
    else if(c.pa){ const tg=c.leg?c.pb:c.pa, tx=tg.x-c.pos.x, tz=tg.z-c.pos.z; if(Math.hypot(tx,tz)<.8){ if(c.t<=0){ c.leg^=1; c.t=cRS(1.5,3); } } else if(c.t<=0){ moveCreature(c,tx,tz,1.2,dt,c.rad); cFace(c,tx,tz,dt,4); speed=1.2; } }
    else if(c.t<=0){ c.h+=cRS(-.9,.9); c.t=cRS(2.5,5); } }
  else if(c.type==='drone'){ const tx=dx-Math.sin(player.h)*3, tz=dz-Math.cos(player.h)*3; if(Math.hypot(tx,tz)>2) moveCreature(c,tx,tz,M.speed_mps,dt,c.rad); cFace(c,dx,dz,dt,5); u.eye.material.color.setRGB(Math.sin(t*14)>0?2:.3,.1,.05); }
  else if(c.state==='hurt'){ c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,c.rad); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ cFace(c,dx,dz,dt,c.type==='knight'?2.5:6); if(c.atk==='shock'&&Math.random()<.5) sparks(c.pos.clone().add(V3(Math.sin(c.h)*1.6,1.4,Math.cos(c.h)*1.6)),2,0x6ab8ff,2);
    if(c.t<=0){ if(c.atk==='arrow'){ const p=c.pos.clone().add(V3(Math.sin(c.h)*.4,1.5,Math.cos(c.h)*.4)); throwShot(p,{speed:M.arrow_speed,dmg:B.attacks.arrow,color:0xd8c8a0,size:.07}); SFX.slash(); c.state='recover'; c.t=.5; c.cd=M.every_s; }
      else if(c.atk==='charge'){ c.state='charge'; c.t=M.charge_s; c.hit=false; c.cdir=V3(Math.sin(c.h),0,Math.cos(c.h)); SFX.growl(); }
      else { c.state='strike'; c.t=.22; c.hit=false; SFX.slash(); } } }
  else if(c.state==='strike'){ if(!c.hit&&c.t<.12){ c.hit=true; const A=B.attacks;
      if(c.atk==='shock'){ if(cHit(c,A.shock,M.reach_m+.4)) addEffect('shock',{s:M.shock_stun_s}); }
      else if(c.atk==='shield'){ if(cHit(c,A.shield,M.reach_m+.2)){ moveHero(Math.sin(c.h)*2.2,Math.cos(c.h)*2.2); } }
      else if(c.atk==='bite'||c.atk==='hit') cHit(c,A[c.atk],M.reach_m+.3,(B.minimum||{})[c.atk]||0); else cHit(c,A[c.atk]||A.lance,M.reach_m+.4); }
    if(c.t<=0){ c.state='recover'; c.t=c.type==='knight'?.7:.45; c.cd=M.cd_s+cRS(0,.5); } }
  else if(c.state==='charge'){ moveCreature(c,c.cdir.x,c.cdir.z,M.charge_speed,dt,c.rad); speed=M.charge_speed; if(!c.hit&&d<1.6){ c.hit=true; hurtPlayer(B.attacks.charge,c.pos); } if(c.t<=0){ c.state='recover'; c.t=.9; c.cd=M.cd_s; } }
  else if(c.state==='recover'){ if(c.t<=0) c.state='chase'; }
  else { c.state='chase';
    if(c.type==='archer'){ const [k0,k1]=M.keep_m; if(d<k0){ moveCreature(c,-dx,-dz,M.speed_mps,dt,c.rad); speed=M.speed_mps; } else if(d>k1){ moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); speed=M.speed_mps; }
      cFace(c,dx,dz,dt); if(c.cd<=0){ c.state='wind'; c.atk='arrow'; c.t=M.draw_s; u.swingT=u.swingD=c.t+.2; beep(1200,.12,'triangle',.02); } }
    else { const reach=M.reach_m;
      if(c.type==='knight'&&c.cd<=0&&d>M.charge_range_m[0]&&d<M.charge_range_m[1]&&Math.random()<.02){ c.state='wind'; c.atk='charge'; c.t=M.charge_wind_s; u.swingT=u.swingD=c.t+.3; }
      else if(d>reach*.85){ moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); speed=M.speed_mps; cFace(c,dx,dz,dt); }
      else { cFace(c,dx,dz,dt); if(c.cd<=0){ c.n++; const W=M;
        c.atk=c.type==='dog'?'bite':c.key==='stuffed_beast'||c.key==='mannequin'?'hit':c.type==='knight'?(c.n%3===0?'shield':'sword'):(c.n%3===0?'shock':'lance');
        c.t=c.atk==='bite'?W.bite_wind_s:c.atk==='hit'?W.wind_s:c.atk==='shield'?W.shield_wind_s:c.atk==='sword'?W.sword_wind_s:c.atk==='shock'?W.shock_wind_s:W.lance_wind_s;
        c.state='wind'; u.swingT=u.swingD=c.t+.25; if(c.atk==='shock') beep(220,.4,'sawtooth',.02,0,3); else beep(c.type==='dog'?500:760,.08,'square',.02); } } } }
  if(c.state!=='hurt'&&c.type!=='drone'){ const pr=c.rad+.45; if(d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; } }
  c.pos.y=hAt(c.pos.x,c.pos.z)+(c.type==='drone'?M.hover_m+Math.sin(t*2+c.home.x)*.2:0); g.position.copy(c.pos); g.rotation.y=c.h;
  if(u.rot) u.rot.forEach((r,i)=>r.rotation.y=t*40+i); if(u.hum) animHuman(g,speed,dt,t); else if(c.type==='dog'&&u.legs) {} }
CREATURE_UPDATE.castle=(c,dt,t)=>{ if(c.ck==='foe') cFoeTick(c,dt,t); else if(c.ck==='boss') bossTick(c,dt,t); };

// ---------- their hits, their deaths, the hit cap (wraps : 10_combat.js strike / addPoise, 08_game.js killCreature, 11_stats.js heroHitDamage)
let HIT_SW=null;
{ const _st=strike; strike=function(sw){ HIT_SW=sw; try{ return _st(sw); } finally{ HIT_SW=null; } }; }
// 10.10 "Ton coup max" : one of your hits never takes more than the boss's cap (normal / critical / charged). Any creature with c.cap gets it
{ const _hd=heroHitDamage; heroHitDamage=function(c,crit,mult=1){ let n=_hd(c,crit,mult);
  if(c.invuln){ return 0; }
  if(c.floorHp!=null) n=Math.min(n,Math.max(0,c.hp-c.floorHp+1));   // the king's phase 1 stops at half his Life : the rest is phase 2
  if(c.ck==='foe'&&c.type==='drone'){ c.hitsTaken++; return c.hitsTaken>=c.B.hits_to_break?Math.max(1,c.hp):1; }
  if(c.block&&!(HIT_SW&&HIT_SW.charged)){ const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz)||1;
    if((dx*Math.sin(c.h)+dz*Math.cos(c.h))/d>Math.cos(c.M.block_front_deg*Math.PI/180)){ n=Math.max(1,Math.round(n*c.M.block_keep)); SFX.punch(); sparks(c.pos.clone().add(V3(Math.sin(c.h)*.7,1.3,Math.cos(c.h)*.7)),14,0xffffff,5);
      if(!CIN.blockTip){ CIN.blockTip=true; msg('The knight blocks from the front. Go round him, or break his guard with a charged hit.',3); } } }
  if(c.cap){ const k=HIT_SW&&HIT_SW.charged?'charged':crit?'crit':'normal'; n=Math.min(n,c.cap[k]); }
  return n; }; }
{ const _ap=addPoise; addPoise=function(c,sw,max){ if(!c.ck) return _ap(c,sw,max); if(c.hp<=0) return false;
  if(!CIN.alarm&&c.ck==='foe') castleAlarm(c); c.seen=true; c.aggro=true; const dx=c.pos.x-player.pos.x, dz=c.pos.z-player.pos.z, d=Math.hypot(dx,dz)||1, nx=dx/d, nz=dz/d;
  if(c.ck==='boss'){ bossHurt(c,sw); const full=_ap(c,sw,c.poiseMax); if(full&&c.state!=='trans'&&!c.noStagger){ c.state='stagger'; c.t=CB.poise.stagger_s; c.offBal=true; SFX.growl(); msg('Off balance !',1.2); clearSigns(c); } return false; }
  if(c.type==='knight'){ if(sw.charged&&c.state!=='charge'){ c.state='hurt'; c.t=.55; c.vel.set(nx*3,0,nz*3); } return false; }
  if(c.type==='drone') return false;
  if(c.state!=='strike'&&c.state!=='charge'){ c.state='hurt'; c.t=sw.charged?.45:.3; c.vel.set(nx*(sw.charged?9:6),0,nz*(sw.charged?9:6)); c.g.userData.hurtT=.4; } return false; }; }
{ const _kc=killCreature; killCreature=function(c){ if(!c.ck) return _kc(c); if(c.dead) return; c.dead=true; c.dT=0; c.state='dead';
  if(c.g.userData.hum) humDie(c.g); if(c.ck==='boss'){ bossDie(c); return; } if(c.type==='drone'){ burst(c.pos.clone(),0xff6a3a,40,6,.8); beep(300,.3,'sawtooth',.04,0,.3); }
  cWaveCheck(); if(CIN.extra&&CIN.extra.includes(c)&&CIN.boss&&CIN.boss.onAddDie) CIN.boss.onAddDie(c); }; }

// ---------- dying in the castle : you wake at the last checkpoint, the Guard is back, a beaten mini-boss stays beaten (3.5, 6.6)
{ const _die=die; die=function(){ if(!CIN.on) return _die(); if(player.dead) return; player.dead=true; humDie(player.g); msg('You fall.',2.4); CIN.arena=null; $('boss').classList.remove('on');
  setTimeout(()=>fade(true),900);
  setTimeout(()=>{ humRevive(player.g); player.dead=false; S.fx={}; renderEffects(); S.hp=heroMaxHp(); renderLife(); const id=S.st.castle.cp, R=id?CROOM(id):C_ROOMS[0];
    cEnterRoom(R,id==='stair'?'cpTop':'entry'); fade(false); msg(id?'The blue lantern hums. You wake up where it burns.':'You wake up at the Great Gate.',3); },2600); }; }
// the stair's checkpoint is at the top, in front of the throne room door (6.6)
function cStairTop(){ const R=CIN.room; if(!R||!R.cpTop) return; const lz=player.pos.z-POCKET.z; if(lz<-R.d/2+6&&S.st.castle.cp!=='stair'){ S.st.castle.cp='stair'; cLanternOn(R); msg('A lantern of blue thread lights up, in front of the throne room.',2.6); } }

// ---------- in a boss arena : 3 heals at most, one every 15 s, no regeneration (10.10)
{ const _ub=useBandage; useBandage=function(){ const A=CIN.arena; if(!A) return _ub();
  const C=CBAL.arena; if(A.n>=C.heals_max){ msg('No more heals in this fight ('+C.heals_max+' at most).',1.8); SFX.blip(); return; }
  if(GAME.t-A.last<C.heal_every_s){ msg('Not yet. One heal every '+C.heal_every_s+' s here.',1.6); SFX.blip(); return; }
  const had=S.heal; _ub(); if(!had&&S.heal){ A.n++; A.last=GAME.t; } }; }
function cArenaOn(){ if(!CIN.arena) CIN.arena={n:0,last:-99}; }

// ---------- the room ticks (wrap : 13b_blackwood.js tickBlackwood runs once per frame in play)
function tickCastle(dt){ if(!CIN.on||!CIN.room) return; const R=CIN.room;
  for(const f of R.flames){ f.scale.y=1+Math.sin(GAME.t*13+f.position.x)*.15; }
  if(CIN.arena&&CBAL.arena.no_regen) player.fightT=Math.max(player.fightT,.5);
  if(R.wind){ R.gust=(R.gust??4)-dt; if(R.gust<0){ if(R.gust<-1.6) R.gust=cRS(4,7); else { moveHero(-1.3*dt,0); if(Math.random()<.3) SMOKEP.spawn(player.pos.x+3,player.pos.y+1.5,player.pos.z+cRS(-2,2),-6,0,0,.6,.5,new THREE.Color(0x8a8a90),.5,2,1.5,.9); } }
    if(R.gust>3.8&&R.gust<3.85) noiseBurst(1.4,.05,400,0,.4); }
  for(const b of R.beams) b.material.opacity=.1+Math.sin(GAME.t*.7+b.position.z)*.03;
  cStairTop(); const B=CIN.boss;
  if(B&&!B.dead&&B.engaged){ $('boss').classList.add('on'); $('boss').querySelector('.n').textContent=(B.bname||'').toUpperCase(); $('boss').querySelector('i').style.width=Math.max(0,B.hp/B.max*100)+'%'; }
  }
{ const _tb=tickBlackwood; tickBlackwood=function(dt){ _tb(dt); tickCastle(dt); }; }

// =====================================================================================================================
// ---------- THE BOSS ENGINE (10.9.7) : every attack announced (pose, sound, often a light, a sign on the ground for the big ones), an opening after 2 to 4 attacks,
// the riposte after 4 hits in a row (10.10), poise (10.9.6), the hit cap (10.10), fixed damage with the boss minimum (10.11). Moves come from data (balance.json)
const C_BOSS={};   // id -> spawner(room), filled by 30b and 30c
const SIGNS=[];
const SIGN_RECT=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,.5);
function signGet(kind,col){ let s=SIGNS.find(x=>!x.m.visible&&x.kind===kind);
  if(!s){ const geo=kind==='rect'?SIGN_RECT:kind==='cone'?new THREE.CircleGeometry(1,24,0,1):null; const m=geo?new THREE.Mesh(geo,cAdd(col,.3)):vSignMake(col); m.renderOrder=2; if(geo) scene.add(m); s={kind,m}; SIGNS.push(s); }
  if(s.m.material) s.m.material.color.set(new THREE.Color(cCol(col)).multiplyScalar(1.6)); else for(const k of['ring','disc']) s.m.userData[k].material.color.set(new THREE.Color(cCol(col)).multiplyScalar(2));
  s.m.visible=true; return s; }
function clearSigns(c){ if(!c.signs) return; for(const s of c.signs) s.m.visible=false; c.signs=[]; }
function signCircle(c,x,z,r,col){ const s=signGet('circle',col); s.x=x; s.z=z; s.r=r; (c.signs=c.signs||[]).push(s); return s; }
function signRect(c,x,z,dir,len,w,col){ const s=signGet('rect',col); s.m.position.set(x,hAt(x,z)+.12,z); s.m.rotation.y=Math.atan2(dir.x,dir.z); s.m.scale.set(w,1,len); (c.signs=c.signs||[]).push(s); return s; }
function signCone(c,x,z,dir,r,ang,col){ const s=signGet('cone',col); s.m.geometry.dispose(); s.m.geometry=new THREE.CircleGeometry(r,20,-Math.PI/2-ang,ang*2).rotateX(-Math.PI/2);
  s.m.position.set(x,hAt(x,z)+.12,z); s.m.rotation.y=Math.atan2(dir.x,dir.z); s.m.scale.set(1,1,1); (c.signs=c.signs||[]).push(s); return s; }
function signsTick(c,k){ if(!c.signs) return; for(const s of c.signs){ if(s.kind==='circle') vSignShow(s.m,s.x,s.z,s.r,k); else s.m.material.opacity=.18+.25*k+.12*Math.sin(GAME.t*18); } }
function inRect(o,dir,len,w){ const px=player.pos.x-o.x, pz=player.pos.z-o.z, a=px*dir.x+pz*dir.z, b=Math.abs(px*dir.z-pz*dir.x); return a>-.6&&a<len+.6&&b<w/2+.4; }
function bolt(x,z,col){ const m=new THREE.Mesh(CBOX,cGlow(col,3)); m.scale.set(.35,30,.35); m.position.set(x,hAt(x,z)+15,z); scene.add(m); setTimeout(()=>{ scene.remove(m); m.material.dispose(); },140); }
// the effects an attack can carry : stun, grab, freeze, poison, slow, a knock back (10.5, 10.11)
function bossFx(c,mv){ if(mv.stun_s) addEffect('stun',{s:mv.stun_s}); if(mv.grab_s) addEffect('grab',{s:mv.grab_s}); if(mv.freeze_s) addEffect('freeze',{s:mv.freeze_s});
  if(mv.poison_dps) addEffect('poison',{dps:mv.poison_dps,s:mv.poison_s}); if(mv.slow_pct) addEffect('slow',{pct:mv.slow_pct,s:mv.slow_s||3}); }
function bossHitHero(c,mv,from){ const ok=hurtPlayer(mv.dmg,from||c.pos,mv.min||0); if(ok) bossFx(c,mv); return ok; }
// make a boss from its data
function makeBoss(id,D,g,lx,lz,o={}){ const x=POCKET.x+lx, z=POCKET.z+lz;
  const moves=D.moves.map(m=>Object.assign({},m,{color:m.color?cCol(m.color):0xff4a3a}));
  const c=Object.assign({kind:'castle',ck:'boss',bk:id,D,g,home:V3(x,0,z),pos:V3(x,0,z),hp:D.health,max:D.health,def:D.defense,rank:D.rank||'castle',bname:D.name,boss:true,
    state:'idle',t:0,cd:1.2,vel:V3(),dead:false,seen:false,engaged:false,h:0,rad:.6,lockY:1.4,dotC:'#ff4a3a',poiseMax:D.poise||150,poise:0,
    cap:{normal:D.cap[0],crit:D.cap[1],charged:D.cap[2]},moves,used:{},series:0,seriesN:2+Math.floor(Math.random()*3),hitRow:0,speed:2.6,wake:14,signs:[],dT:0},o);
  c.pos.y=hAt(x,z); g.position.copy(c.pos); g.rotation.y=c.h; scene.add(g); CREATURES.push(c); return c; }
function bossEngage(c){ if(c.engaged) return; c.engaged=true; c.seen=true; cArenaOn(); if(c.onEngage) c.onEngage(c); }
function bossHurt(c,sw){ bossEngage(c); c.hitRow++; c.lastHurt=GAME.t; if(c.onHurt) c.onHurt(c,sw); }
function bossPick(c,d){ const L=[]; const lifeK=c.hp/c.max;
  for(const m of c.moves){ if(m.below!=null&&lifeK>m.below) continue; if(m.once&&c.used[m.id]) continue; if(m.kind==='summon'&&m.below!=null){ if(d<=m.range[1]) return m; continue; }
    if(m.kind==='floorsew'&&!c.used[m.id]) return m; if(d<m.range[0]||d>m.range[1]||!m.weight) continue; L.push(m); }
  if(!L.length) return null; let s=L.reduce((a,m)=>a+m.weight,0)*Math.random(); for(const m of L){ s-=m.weight; if(s<=0) return m; } return L[L.length-1]; }
function bossStartMove(c,mv){ c.mv=mv; c.state='wind'; c.t=Math.max(.3,mv.wind); c.wind0=c.t; c.used[mv.id]=true; clearSigns(c); const u=c.g.userData;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz)||1; c.dir=V3(dx/d,0,dz/d); c.tgt=player.pos.clone();
  if(u.hum){ u.swingT=u.swingD=c.t+.3; } if(c.onWind) c.onWind(c,mv);
  const col=mv.color; beep(mv.dmg>=600?140:mv.dmg>=400?260:420,mv.wind*.8,'sawtooth',.03,0,mv.dmg>=600?.5:1.6); sparks(c.pos.clone().add(V3(0,c.lockY+.4,0)),10,col,3);
  if(mv.kind==='ring') signCircle(c,c.pos.x,c.pos.z,mv.radius,col);
  else if(mv.kind==='circles'||mv.kind==='leap'){ const n=mv.n||1; c.spots=[]; for(let i=0;i<n;i++){ const a=Math.random()*6.28, r=i?cRS(3,7):0, x=player.pos.x+Math.sin(a)*r, z=player.pos.z+Math.cos(a)*r; c.spots.push([x,z]); signCircle(c,x,z,mv.radius,col); } }
  else if(mv.kind==='rain'){ c.spots=[]; for(let i=0;i<mv.n;i++){ const a=Math.random()*6.28, r=i?cRS(2,8):0, x=player.pos.x+Math.sin(a)*r, z=player.pos.z+Math.cos(a)*r; c.spots.push([x,z]); signCircle(c,x,z,mv.radius,col); } }
  else if(mv.kind==='line'||mv.kind==='pull') signRect(c,c.pos.x,c.pos.z,c.dir,mv.length,mv.width,col);
  else if(mv.kind==='charge') signRect(c,c.pos.x,c.pos.z,c.dir,mv.speed*mv.dur,mv.radius*1.4,col);
  else if(mv.kind==='cone') signCone(c,c.pos.x,c.pos.z,c.dir,mv.radius,mv.angle*Math.PI/180,col);
  else if(mv.kind==='floorsew'){ const R=CIN.room; c.lines=[]; for(let i=0;i<mv.lines;i++){ const across=i%2===0, off=cRS(-R.d/2+6,R.d/2-6)*(across?1:0)+(across?0:cRS(-R.w/2+5,R.w/2-5));
      const o=across?V3(POCKET.x-R.w/2+1,0,POCKET.z+cRS(-R.d/2+5,R.d/2-5)):V3(POCKET.x+cRS(-R.w/2+5,R.w/2-5),0,POCKET.z-R.d/2+1), dir=across?V3(1,0,0):V3(0,0,1), len=across?R.w-2:R.d-2;
      if(i===0){ o.copy(across?V3(POCKET.x-R.w/2+1,0,player.pos.z):V3(player.pos.x,0,POCKET.z-R.d/2+1)); } c.lines.push([o,dir,len]); signRect(c,o.x,o.z,dir,len,mv.width,col); } msg('He sews the floor !',1.6); }
  else if(mv.kind==='summon') msg(mv.name+' !',2);
  else if(mv.kind==='vanish') msg(c.bname.split(',')[0]+' wraps himself in the Cloak...',1.8); }
function bossAct(c,mv){ c.state='act'; c.actT=0; c.hitsDone=0; const dur={melee:(mv.hits||1)*(mv.every||.3)+.35,ring:.45,circles:.5,rain:.2+mv.n*.15,line:.45,pull:.7,cone:.5,charge:mv.dur||1,leap:.75,shots:(mv.n||1)*(mv.every||.25)+.3,vanish:mv.hide_s||3,summon:.6,floorsew:.6}[mv.kind]||.5; c.actDur=dur;
  const col=mv.color;
  if(mv.kind==='ring'){ burst(c.pos.clone().add(V3(0,.3,0)),col,80,mv.radius*2,.7); SHAKE=Math.max(SHAKE,.8); if(dxz(c.pos,player.pos)<mv.radius+.3) bossHitHero(c,mv); clearSigns(c); }
  else if(mv.kind==='circles'){ for(const [x,z] of c.spots){ if(mv.lightning) bolt(x,z,col); burst(V3(x,hAt(x,z)+.3,z),col,30,4,.6); if(Math.hypot(player.pos.x-x,player.pos.z-z)<mv.radius+.3){ bossHitHero(c,mv,V3(x,0,z)); } } if(mv.lightning) SHAKE=Math.max(SHAKE,.5); clearSigns(c); }
  else if(mv.kind==='line'){ const o=c.pos.clone(); for(let k=0;k<mv.length;k+=1.5) burst(V3(o.x+c.dir.x*k,hAt(o.x+c.dir.x*k,o.z+c.dir.z*k)+.4,o.z+c.dir.z*k),col,8,3,.5); if(inRect(o,c.dir,mv.length,mv.width)) bossHitHero(c,mv); SHAKE=Math.max(SHAKE,.5); clearSigns(c); }
  else if(mv.kind==='cone'){ for(let k=0;k<30;k++){ const a=cRS(-1,1)*mv.angle*Math.PI/180+Math.atan2(c.dir.x,c.dir.z), r=cRS(1,mv.radius); GLOWP.spawn(c.pos.x+Math.sin(a)*r,c.pos.y+1.2,c.pos.z+Math.cos(a)*r,0,.5,0,.7,.5,new THREE.Color(col).multiplyScalar(2),1,0,0,.9); }
    const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz)||1; if(d<mv.radius&&(dx*c.dir.x+dz*c.dir.z)/d>Math.cos(mv.angle*Math.PI/180)) bossHitHero(c,mv); clearSigns(c); }
  else if(mv.kind==='pull'){ if(inRect(c.pos,c.dir,mv.length,mv.width)&&bossHitHero(c,mv)&&!mv.no_pull) c.pulling=true; clearSigns(c); }
  else if(mv.kind==='summon'){ if(c.onSummon) c.onSummon(c,mv); burst(c.pos.clone().add(V3(0,1,0)),0x8a6a4a,60,6,1); }
  else if(mv.kind==='floorsew'){ for(const [o,dir,len] of c.lines){ for(let k=0;k<len;k+=2) sparks(V3(o.x+dir.x*k,hAt(o.x,o.z)+.3,o.z+dir.z*k),3,col,3); if(inRect(o,dir,len,mv.width)) bossHitHero(c,mv); } clearSigns(c); }
  else if(mv.kind==='leap'){ c.leapFrom=c.pos.clone(); }
  else if(mv.kind==='vanish'){ c.invuln=true; c.g.visible=false; burst(c.pos.clone().add(V3(0,1.2,0)),0x5a4a3a,80,5,1.2); if(player.lock===c) setLock(null); }
  if(c.onAct) c.onAct(c,mv); }
function bossActTick(c,mv,dt,d){ c.actT+=dt; const k=c.actT;
  if(mv.kind==='melee'){ if(k<.2&&mv.lunge&&d>(mv.reach||3)*.6) moveCreature(c,c.dir.x,c.dir.z,mv.lunge/.2*.5,dt,c.rad);
    const every=mv.every||.3; while(c.hitsDone<(mv.hits||1)&&k>=.08+c.hitsDone*every){ c.hitsDone++; SFX.slash(); const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, dd=Math.hypot(dx,dz)||1;
      if(dd<(mv.reach||3)+c.rad*.5&&(dx*Math.sin(c.h)+dz*Math.cos(c.h))/dd>(mv.arc??.15)) bossHitHero(c,mv); } }
  else if(mv.kind==='rain'){ while(c.hitsDone<mv.n&&k>=c.hitsDone*.15){ const [x,z]=c.spots[c.hitsDone++]; burst(V3(x,hAt(x,z)+.3,z),mv.color,26,4,.7); if(Math.hypot(player.pos.x-x,player.pos.z-z)<mv.radius+.3) bossHitHero(c,mv,V3(x,0,z));
      if(c.signs[c.hitsDone-1]) c.signs[c.hitsDone-1].m.visible=false; } }
  else if(mv.kind==='shots'){ while(c.hitsDone<mv.n&&k>=c.hitsDone*(mv.every||.25)){ c.hitsDone++; const p=c.pos.clone().add(V3(Math.sin(c.h)*.6,c.lockY+.2,Math.cos(c.h)*.6)); throwShot(p,{speed:mv.speed||22,dmg:mv.dmg,min:mv.min,color:mv.color,glow:2,size:.12,trail:true}); SFX.slash(); } }
  else if(mv.kind==='charge'){ moveCreature(c,c.dir.x,c.dir.z,mv.speed,dt,c.rad); if(!c.hitsDone&&d<mv.radius){ c.hitsDone=1; bossHitHero(c,mv); } if(c.signs.length&&k>.15) clearSigns(c); }
  else if(mv.kind==='leap'){ const f=Math.min(1,k/.6), [x,z]=c.spots[0]; c.pos.x=lerp(c.leapFrom.x,x,f); c.pos.z=lerp(c.leapFrom.z,z,f); c.jumpY=Math.sin(f*Math.PI)*4;
    if(f>=1&&!c.hitsDone){ c.hitsDone=1; c.jumpY=0; burst(c.pos.clone(),mv.color,50,5,.7); SHAKE=Math.max(SHAKE,.7); if(Math.hypot(player.pos.x-x,player.pos.z-z)<mv.radius+.3) bossHitHero(c,mv); clearSigns(c); } }
  else if(mv.kind==='pull'&&c.pulling){ const dx=c.pos.x-player.pos.x, dz=c.pos.z-player.pos.z, dd=Math.hypot(dx,dz); if(dd>c.rad+2.2) moveHero(dx/dd*18*dt,dz/dd*18*dt); else c.pulling=false; }
  else if(mv.kind==='vanish'&&k>=mv.hide_s){ // he comes out behind you, with a clear sound first (10.9.7 : nothing hits from behind the camera without a sound)
    const bx=player.pos.x-Math.sin(player.h)*2.6, bz=player.pos.z-Math.cos(player.h)*2.6; c.pos.set(bx,hAt(bx,bz),bz); c.g.visible=true; c.invuln=false; burst(c.pos.clone().add(V3(0,1.2,0)),0x5a4a3a,60,4,1);
    beep(180,.5,'sawtooth',.05,0,.4); noiseBurst(.5,.12,600,0,.5); bossStartMove(c,{id:'_behind',name:'behind',kind:'melee',dmg:mv.dmg,min:mv.min,wind:.5,reach:mv.reach||3.2,color:mv.color}); return; }
  if(k>=c.actDur){ c.pulling=false; c.jumpY=0; c.series++; c.mv=null; clearSigns(c);
    if(c.series>=c.seriesN){ c.series=0; c.seriesN=2+Math.floor(Math.random()*3); c.state='open'; c.t=cRS(CBAL.opening_s[0],CBAL.opening_s[1]); }
    else { c.state='chase'; c.cd=cRS(.25,.6); } } }
function bossTick(c,dt,t){ const g=c.g, u=g.userData;
  if(c.dead){ c.dT+=dt; if(c.deadTick) c.deadTick(c,dt,t); else if(u.hum) animHuman(g,0,dt,t); return; }
  if(c.pre&&c.pre(c,dt,t)) return;
  if(!CIN.on||GAME.state!=='play'||UI.dlg){ if(c.anim) c.anim(c,dt,t,0); else if(u.hum) animHuman(g,0,dt,t); return; }
  c.t-=dt; c.cd-=dt; const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  if(!c.engaged){ if(d<c.wake&&!player.dead) bossEngage(c); }
  else if(player.dead){ /* waits */ }
  else if(c.state==='stagger'){ if(c.t<=0){ c.state='chase'; c.cd=.4; } }
  else if(c.state==='open'){ if(c.t<=0) c.state='chase'; if(c.hitRow>=CBAL.riposte.hits_in_a_row) bossRiposte(c); }
  else if(c.state==='wind'){ if(c.mv.kind!=='charge'&&c.mv.kind!=='line'&&c.mv.kind!=='cone'&&c.mv.kind!=='pull') cFace(c,dx,dz,dt,c.turn||5);
    const k=1-c.t/c.wind0; signsTick(c,k); if(c.mv.kind==='ring') for(const s of c.signs){ s.x=c.pos.x; s.z=c.pos.z; }
    if(c.t<=0) bossAct(c,c.mv); }
  else if(c.state==='act') bossActTick(c,c.mv,dt,d);
  else { c.state='chase'; if(player.st==='roll'||d>8) c.hitRow=0;
    if(c.hitRow>=CBAL.riposte.hits_in_a_row) bossRiposte(c);
    else { const mv=c.cd<=0?bossPick(c,d):null; if(mv) bossStartMove(c,mv); else if(d>(c.keep||2.6)){ moveCreature(c,dx,dz,c.speed,dt,c.rad); speed=c.speed; cFace(c,dx,dz,dt,c.turn||5); } else cFace(c,dx,dz,dt,c.turn||5); } }
  if(c.state!=='act'||c.mv&&c.mv.kind!=='vanish'){ const pr=c.rad+.45; if(d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.6; player.pos.z+=dz/d*(pr-d)*.6; } }
  const R=CIN.room; if(R){ c.pos.x=clamp(c.pos.x,POCKET.x-R.w/2+c.rad+.5,POCKET.x+R.w/2-c.rad-.5); c.pos.z=clamp(c.pos.z,POCKET.z-R.d/2+c.rad+.5,POCKET.z+R.d/2-c.rad-.5); }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.position.y+=(c.jumpY||0)+(c.yOff||0); g.rotation.y=c.h;
  if(c.anim) c.anim(c,dt,t,speed); else if(u.hum) animHuman(g,speed,dt,t); }
// 10.10 : 4 hits in a row without rolling or stepping back, and the boss answers fast (0.3 s), with the damage of its base attack
function bossRiposte(c){ c.hitRow=0; const b=c.moves.find(m=>m.kind==='melee')||c.moves[0]; msg('Riposte !',.9);
  bossStartMove(c,{id:'_riposte',name:'Riposte',kind:'melee',dmg:b.dmg,min:b.min,hits:1,wind:CBAL.riposte.wind_s,reach:(b.reach||3)+.5,color:0xffffff,lunge:2}); }
function bossDie(c){ clearSigns(c); c.invuln=false; c.g.visible=true; CIN.arena=null; $('boss').classList.remove('on'); if(player.lock===c) setLock(null);
  for(const a of CIN.extra||[]) if(!a.dead){ a.dead=true; a.dT=0; a.state='dead'; if(a.g.userData.hum) humDie(a.g); }
  if(c.onDie) c.onDie(c); }
// a helper the mini-bosses use : their adds (Berry's knights, Aldric's beasts, Régent's mannequins) are castle foes that fight at once
function bossAdd(c,key,n){ const R=CIN.room; for(let i=0;i<n;i++){ const a=i/n*6.28+cRS(0,1), lx=clamp(c.pos.x-POCKET.x+Math.sin(a)*5,-R.w/2+2,R.w/2-2), lz=clamp(c.pos.z-POCKET.z+Math.cos(a)*5,-R.d/2+2,R.d/2-2);
  const f=cFoe(key,lx,lz,false); f.aggro=true; f.seen=true; (CIN.extra=CIN.extra||[]).push(f); dissolve(f.pos.clone(),0x6a4a3a,30); } }
// the coat pieces the king holds (S.st.coat, filled by the Huntsman's clock, 8.3) : only pieces that exist in data count, and the Pack Mother is always one
function cCoat(){ const P=BAL.king.pieces, have=new Set((S.st.coat||[]).concat(P.filter(p=>p.always).map(p=>p.creature))); return P.filter(p=>have.has(p.creature)); }

// ---------- the test flags : ?castle (the gate), ?castleroom=<id>, ?king (the throne room), ?king2 (phase 2), all with strong gear (balance.json castle.test_kit)
const C_TEST=CQ.has('castle')||CQ.has('castleroom')||CQ.has('king')||CQ.has('king2');
if(C_TEST){ const _hs=heroStats; heroStats=function(){ const s=_hs(), K=CBAL.test_kit; s.health+=K.health; s.defense+=K.defense; s.attack+=K.attack; return s; }; S.bandages=CBAL.test_kit.bandages; }
let C_TEST_DONE=false;
function castleTestStart(){ if(C_TEST_DONE||!C_TEST||GAME.state!=='play') return; C_TEST_DONE=true; S.hp=heroMaxHp(); renderLife(); renderStats&&renderStats();
  const id=CQ.has('king2')?'cellars':CQ.has('king')?'throne':CQ.get('castleroom')||'gate'; if(id==='throne'||id==='cellars') S.st.castle.cp='stair'; cEnterRoom(CROOM(id)||C_ROOMS[0],'entry');
  console.log('[castle test] in',CIN.room.name,'· hero',heroMaxHp(),'Life,',heroStats().defense,'Def,',heroStats().attack,'Att'); }
{ const _tb2=tickBlackwood; tickBlackwood=function(dt){ castleTestStart(); _tb2(dt); }; }

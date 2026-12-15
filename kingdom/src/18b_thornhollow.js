// ===================== 18b THORNHOLLOW COTTAGE (6.2, 6.4 item 2, scene 4) : the door opens, you walk straight in (a small place : no black screen, 6.6).
// The outside is 04g_blackwood_places.js (static, merged at the end). Before you buy it, it is empty : dust, leaves, a grey stone plate in the floor.
// Once it is yours (the Land Office, 18c) : the plate lights up blue (your first teleporter), the shared chest, a sewing machine and room for a second, the workbench, the hearth.
// The additions you buy at the Land Office (6.3) stand around it in the clearing (18e).
const THC_BRASS=new THREE.MeshStandardMaterial({color:0xa08030,metalness:.5,roughness:.45});
const THC=(()=>{ const T=THORNHOLLOW, y0=BWP_THORN.y, W=T.w, D=T.d, DC=-1.5, fr=new Frame(T.x,y0,T.z,T.ry), FL=.28;
  return {T,y0,W,D,DC,fr,FL,fy:y0+FL,c:Math.cos(T.ry),s:Math.sin(T.ry)}; })();
const thW=(x,y,z)=>THC.fr.world(x,y,z);   // cottage local -> world
// ---------- cut static geometry out before it is merged (99_start.js merges SB). test(local x,y,z, size) -> true = remove
function sbCut(fr,test){ const inv=fr.m.clone().invert(), bb=new THREE.Box3(), c=V3(), sz=V3(); let n=0;
  for(const [key,b] of [...SB.entries()]){ const keep=[]; for(const g of b.geos){ if(!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getCenter(c); g.boundingBox.getSize(sz); c.applyMatrix4(inv);
      if(test(c.x,c.y,c.z,sz)){ n++; continue; } keep.push(g); } if(keep.length) b.geos=keep; else SB.delete(key); } return n; }
// the door : its planks go (they were the shut door, 6.6), the frame stays ; the brush and young trees in the yard where the additions stand go too
const THC_CUT=sbCut(THC.fr,(x,y,z,sz)=>Math.abs(x-THC.DC)<.5&&y>-.1&&y<2.1&&Math.abs(z-(THC.D/2+.05))<.12&&sz.y<2.2);
// ---------- solids : the whole-house block of 04g goes off, the walls come back with a doorway
{ const T=THC.T, s=SOLIDS.find(o=>Math.abs(o.x-T.x)<.05&&Math.abs(o.z-T.z)<.05&&o.hw>3.8&&o.hw<4.6); if(s) setSolid(s,false); else console.warn('[18b] Thornhollow block not found');
  const W=THC.W, D=THC.D, DC=THC.DC, top=THC.y0+2.8, wall=(lx,lz,w,d)=>{ const p=thW(lx,0,lz); addSolid(p.x,p.z,w,d,T.ry,top); };
  wall(0,-D/2,W+.4,.4); for(const sx of[-1,1]) wall(sx*W/2,0,.4,D+.4);
  const a=-W/2, b=DC-.6, c=DC+.6, e=W/2; wall((a+b)/2,D/2,b-a,.4); wall((c+e)/2,D/2,e-c,.4); }
// the plank floor sits on the stone plinth : you step up 28 cm at the door
const THC_ROOM={x:THC.T.x,z:THC.T.z,ry:THC.T.ry,w:THC.W-.1,d:THC.D-.1,y:THC.fy,h:2.6-THC.FL,dim:.55};
ROOMS.push(THC_ROOM); bldFloor({x:THC.T.x,z:THC.T.z,ry:THC.T.ry,w:THC.W-.05,d:THC.D-.05,y:THC.fy});
// ---------- the inside : planks, dust, leaves (always) ; the furniture (once it is yours)
const THC_G={empty:new THREE.Group(),home:new THREE.Group()};
const tbox=(grp,w,h,d,mat,x,y,z,ry=0,rx=0,rz=0,shadow=true)=>{ const m=new THREE.Mesh(boxGeo(w,h,d,.8),mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); m.castShadow=shadow; m.receiveShadow=true; grp.add(m); return m; };
const tcyl=(grp,rt,rb,h,mat,x,y,z,seg=10,rx=0,rz=0)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat); m.position.set(x,y,z); m.rotation.set(rx,0,rz); m.castShadow=true; grp.add(m); return m; };
{ const F=THC.FL, W=THC.W, D=THC.D;
  for(const g of [THC_G.empty,THC_G.home]){ const w=thW(0,0,0); g.position.set(w.x,THC.y0,w.z); g.rotation.y=THC.T.ry; scene.add(g); }
  // the floor (shared) : grey planks on the plinth
  const base=new THREE.Group(); { const w=thW(0,0,0); base.position.set(w.x,THC.y0,w.z); base.rotation.y=THC.T.ry; scene.add(base); }
  tbox(base,W-.2,.04,D-.2,MAT.plankG,0,F-.01,0,0,0,0,false);
  for(let i=0;i<6;i++) tbox(base,.05,.012,D-.3,MAT.dark,-W/2+.6+i*1.35,F+.012,0,0,0,0,false);
  // empty : dust, dead leaves, a broken stool, cobwebs in the corners
  const E=THC_G.empty, leaf=MC(0x4a3a2a);
  for(let i=0;i<26;i++) tbox(E,RS(.1,.22),.01,RS(.06,.14),leaf,RS(-3.6,3.6),F+.02,RS(-2.6,2.6),RS(0,6),0,0,false);
  tbox(E,.36,.05,.36,MAT.plankD,2.6,F+.03,1.6,.5); tbox(E,.05,.4,.05,MAT.plankD,2.3,F+.12,1.2,0,1.3,0);
  const web=new THREE.MeshBasicMaterial({color:0xcfc8c0,transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false});
  for(const [x,z,r] of [[-3.8,-2.8,.7],[3.8,-2.8,-.7],[3.8,2.8,-2.3]]){ const m=new THREE.Mesh(new THREE.CircleGeometry(.6,3),web); m.position.set(x,2.3,z); m.rotation.set(0,r,0); E.add(m); }
  // home : the workbench on the back wall, the shared chest on the right wall, the machine on the left wall (6.4 : always in the same places)
  const H=THC_G.home, wood=MAT.plank, dk=MAT.plankD;
  // the hearth under the chimney (back wall, right)
  tbox(H,1.5,1.1,.5,MAT.stone,2.7,F+.55,-D/2+.32); tbox(H,.9,.6,.3,MAT.dark,2.7,F+.35,-D/2+.42,0,0,0,false); tbox(H,1.7,.14,.6,MAT.stone,2.7,F+1.15,-D/2+.32);
  for(let i=0;i<3;i++) tcyl(H,.06,.07,.7,MAT.beam,2.55+i*.15,F+.1,-D/2+.55,6,Math.PI/2,.4*i);
  tbox(H,.5,.03,.3,MAT.ember,2.7,F+.08,-D/2+.55,0,0,0,false);
  // the workbench : a long table, a cutting board, scraps, scissors, a lamp
  tbox(H,2.4,.08,.8,wood,-1.0,F+.86,-D/2+.55); for(const x of[-2.1,.1]) for(const z of[-D/2+.25,-D/2+.85]) tbox(H,.08,.82,.08,dk,x,F+.41,z);
  tbox(H,2.2,.05,.6,dk,-1.0,F+.3,-D/2+.55);
  for(const [x,c] of [[-1.7,0x7a2a24],[-1.1,0xcdbf9c],[-.5,0x4f5d4a]]) tbox(H,.45,.02,.32,MC(c),x,F+.91,-D/2+.5,RS(-.3,.3),0,0,false);
  tbox(H,.25,.015,.03,MAT.iron,-.2,F+.915,-D/2+.7,.6,0,0,false);
  // the sewing machine (left wall) and the chalk outline of the second spot
  const mg=new THREE.Group(); mg.position.set(-W/2+.55,F,-1.0); mg.rotation.y=Math.PI/2; H.add(mg);
  for(const s of[-1,1]){ tbox(mg,.06,.7,.5,MAT.iron,s*.45,.35,0); tbox(mg,.06,.05,.62,MAT.iron,s*.45,.03,0); }
  tbox(mg,1.05,.05,.55,wood,0,.73,0); tbox(mg,.44,.12,.16,MAT.iron,0,.82,0); tbox(mg,.08,.24,.14,MAT.iron,-.2,.94,0); tbox(mg,.4,.08,.13,MAT.iron,-.02,1.08,0);
  { const wh=new THREE.Mesh(new THREE.TorusGeometry(.2,.025,5,14),MAT.iron); wh.position.set(-.38,.38,-.05); wh.rotation.y=Math.PI/2; mg.add(wh); }
  { const cx=-W/2+.55, cz=1.15, ch=MC(0xd8d2c4); for(const k of[-1,1]){ tbox(H,.03,.005,1.1,ch,cx+k*.28,F+.005,cz,0,0,0,false); tbox(H,.58,.005,.03,ch,cx,F+.005,cz+k*.55,0,0,0,false); } }
  // the shared chest (right wall) : planks, iron bands, a heavy lid
  tbox(H,.7,.55,1.1,dk,W/2-.5,F+.28,-.6); for(const z of[-.95,-.25]) tbox(H,.74,.58,.06,MAT.iron,W/2-.5,F+.29,z); tbox(H,.74,.12,1.14,wood,W/2-.5,F+.6,-.6);
  tbox(H,.06,.12,.1,THC_BRASS,W/2-.86,F+.45,-.6);
  // a rug, a stool, a lantern on a hook, a pegboard with patterns
  tbox(H,2.6,.012,1.7,FM('thRug',fabTex('flannel',0x6a2a24,false)),0,F+.006,1.1,0,0,0,false);
  tcyl(H,.2,.18,.46,dk,-W/2+1.3,F+.23,-1.0,8);
  for(const [x,c] of [[-.9,0xe8e0d0],[-.4,0xd8ccb0],[.1,0xe8e0d0]]) tbox(H,.36,.5,.01,MC(c),x,F+1.55,-D/2+.11,0,0,RS(-.1,.1),false);
  H.visible=false; }
// the lights : the hearth (once it is yours) and a cold grey light before
const THC_L={fire:(()=>{ const p=thW(2.7,.6,-THC.D/2+.7); const l=lightSrc(p.x,p.y,p.z,0xff7a2a,0,2.2); return l; })(),
  cold:(()=>{ const p=thW(0,2,0); return lightSrc(p.x,p.y,p.z,0x8a9ab0,6,0); })()};
{ const p=thW(2.7,.4,-THC.D/2+.6); FIRES.push(THC_L.fireFx={x:p.x,y:p.y-.25,z:p.z,s:0}); }
// ---------- the teleporter plate (6.5) : a round stone plate of 2 m, carved with runes ; grey when off, ice blue (#5AD8FF) when on
const PLATE_TEX=canvasTex(256,256,(g,W,H)=>{ g.fillStyle='#000'; g.fillRect(0,0,W,H); g.strokeStyle='#fff'; g.fillStyle='#fff'; g.lineWidth=5;
  g.beginPath(); g.arc(W/2,H/2,112,0,7); g.stroke(); g.lineWidth=3; g.beginPath(); g.arc(W/2,H/2,86,0,7); g.stroke(); g.beginPath(); g.arc(W/2,H/2,30,0,7); g.stroke();
  for(let i=0;i<16;i++){ const a=i/16*6.283; g.save(); g.translate(W/2+Math.cos(a)*99,H/2+Math.sin(a)*99); g.rotate(a+Math.PI/2); g.lineWidth=2.5; g.beginPath();
    const k=i*7%5; g.moveTo(-5,-6); g.lineTo(k>2?5:-5,6); g.moveTo(5,-6); g.lineTo(k%2?-5:5,k>1?6:0); g.moveTo(0,-7); g.lineTo(0,k*2-3); g.stroke(); g.restore(); }
  for(let i=0;i<6;i++){ const a=i/6*6.283; g.lineWidth=2; g.beginPath(); g.moveTo(W/2+Math.cos(a)*30,H/2+Math.sin(a)*30); g.lineTo(W/2+Math.cos(a)*86,H/2+Math.sin(a)*86); g.stroke(); } });
function bldPlate(id,p,yFloor){ const g=new THREE.Group(); g.position.set(p.x,yFloor,p.z); scene.add(g);
  const stone=new THREE.Mesh(new THREE.CylinderGeometry(1,1.04,.1,28),MAT.stone); stone.position.y=.04; stone.receiveShadow=true; g.add(stone);
  const rm=new THREE.MeshLambertMaterial({color:0x6a6a70,emissive:new THREE.Color(0x5ad8ff),emissiveMap:PLATE_TEX,emissiveIntensity:0,transparent:true,opacity:.9,depthWrite:false});
  const top=new THREE.Mesh(new THREE.CircleGeometry(.98,28),rm); top.rotation.x=-Math.PI/2; top.position.y=.095; g.add(top);
  const col=new THREE.Mesh(new THREE.CylinderGeometry(.9,1,6,20,1,true),new THREE.MeshBasicMaterial({color:0x5ad8ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  col.position.y=3; col.visible=false; g.add(col);
  const light=lightSrc(p.x,yFloor+.5,p.z,0x5ad8ff,0,0);
  const P={id,g,rm,col,light,pos:V3(p.x,yFloor,p.z),lit:0,on:false,beam:0};
  P.i=addInteract({pos:P.pos,r:1.7,label:()=>bldOwned(id)?'The teleporter':'A round stone plate',act:()=>bldOwned(id)?openTeleport(id):say('',['(A round stone plate in the floor, carved with runes. Cold, grey, dead.)'])});
  PLATES.push(P); return P; }
const PLATES=[];
function plateTick(dt){ for(const P of PLATES){ const want=bldOwned(P.id)?1:0; P.lit=lerp(P.lit,want,Math.min(1,dt*(P.fast?2.5:.8)));
    P.rm.emissiveIntensity=P.lit*(1.3+.25*Math.sin(GAME.t*2.2+P.pos.x)); P.rm.color.setHex(P.lit>.5?0x8ab8c8:0x6a6a70); P.light.power=P.lit*10+P.beam*30;
    if(P.beam>0){ P.beam=Math.max(0,P.beam-dt*.5); P.col.visible=true; P.col.material.opacity=Math.min(.5,P.beam*.6); P.col.scale.y=1+(1-P.beam)*.3; } else P.col.visible=false; } }
const THC_PLATE=bldPlate('thornhollow',thW(0,0,-.2),THC.fy);
const THC_CHEST=bldChestSpot(thW(THC.W/2-1.3,0,-.6),'thornhollow');
const THC_MACH=bldMachineSpot(thW(-THC.W/2+1.3,0,-1.0),'thornhollow');
addInteract({pos:thW(-THC.W/2+1.25,0,1.15),r:1.4,label:()=>'Room for a second machine',when:()=>bldOwned('thornhollow'),act:()=>say('',['(A chalk outline on the planks. Room for a second machine. Your sewing members will use it.)'])});
addInteract({pos:thW(-1,0,-THC.D/2+1.2),r:1.7,label:()=>bldOwned('thornhollow')?'The workbench':'An old table',act:()=>say('',[bldOwned('thornhollow')?'(Your workbench : patterns, chalk, scissors. You sew at the machine.)':'(An old table, grey with dust.)'])});   // a piece of furniture : you sew at the machine (P70, step 4)
// ---------- the cabin itself, for the maps, the teleporter and waking up
bldPlaceCabin('thornhollow',{pos:V3(THC.T.x,THC.y0,THC.T.z),plate:THC_PLATE,wake:{p:thW(0,0,1.4),h:THC.T.ry+Math.PI},inside:p=>inRoom(THC_ROOM,p,-.1)});
// ---------- every frame : the furniture follows the deed, the fire, the plate ; scene 4 the first time you walk into it once it is yours
let thcShown=null;
function thcTick(dt){ plateTick(dt); const own=bldOwned('thornhollow');
  if(own!==thcShown){ thcShown=own; THC_G.home.visible=own; THC_G.empty.visible=!own; THC_L.fire.power=own?22:0; THC_L.fireFx.s=own?.55:0; THC_L.cold.power=own?0:6; }
  if(GAME.state!=='play'||player.dead) return;
  const inside=inRoom(THC_ROOM,player.pos,-.2);
  if(inside&&!S.st.thornFound){ S.st.thornFound=S.st.thornhollowFound=true; renderGoals(); }
  if(inside&&own&&!S.st.thornLit&&!cam.cine&&!UI.dlg){ S.st.thornLit=true; thcScene4(); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); thcTick(dt); }; }
// scene 4 (15, "La Thornhollow Cottage") : the plate lights up, seen from above ; then a first dot lights up on the map
function thcScene4(){ const P=THC_PLATE; P.fast=true; THC_PLATE.lit=0; document.body.classList.add('cine'); SFX.mythic();
  cine(V3(P.pos.x+.4,P.pos.y+5.2,P.pos.z+.6),P.pos.clone(),1.6);
  setTimeout(()=>{ P.beam=1; burst(P.pos.clone().add(V3(0,.4,0)),0x5ad8ff,120,5,1.4); SFX.good(); },700);
  setTimeout(()=>{ endCine(); P.fast=false; toast(3,'Your first teleporter','The stone plate in the floor. Every cabin you buy gets one.');
    setTimeout(()=>{ msg('<small style="font-size:12px;letter-spacing:.3em;color:#5ad8ff">THE MAP</small><br>A first dot lights up. The rest of the kingdom is still dark.',4); SFX.blip(); },1800); },3000); }

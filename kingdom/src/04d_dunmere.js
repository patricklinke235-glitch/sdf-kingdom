// ===================== 04d DUNMERE : the town for the start of the game (step 4, phase 1)
// The Low market with Thrupp's Machine Stall, the Hoard House (front and back door), Dagny's forge room (10 x 8, open barn door),
// Lucan's Pawn, the Dunmere Vaults door, the sewer grate, the Land Office counter (High Street), the criers' platform,
// the shore boardwalk and the old dock, gulls and delivery drones, and the town people of the start (placed and idle).
// Section 20 : no screens (the shack screens become paper proclamations), no lit windows in the Low, no pawnbroker stick.
// Phase 3 takes over the people and the places through DUNMERE :
//   DUNMERE.npcs.<id> = {id, name, g, h0, line, talk, solid, off}   talk = its INTERACT entry (set .act, .label, .when or .off)
//                                                                    off = true : this file stops turning and animating that person
//   DUNMERE.spots.<id> = INTERACT entries of places (doors, counters, the dock...)   DUNMERE.pos.<id> = useful points (V3)
//   DUNMERE.tick(dt,t) runs every frame (hooked on updateEmitters, see the end of the file)
const DUNMERE={npcs:{},list:[],spots:{},pos:{},drones:[],gulls:[],roofs:[],tick:null};
{
// ---------- small tools (own seeded random : the shared rnd() sequence of the later files stays the same)
let _s=0x5eed04d|0; const dr=()=>{ _s=_s+0x6D2B79F5|0; let t=Math.imul(_s^_s>>>15,1|_s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const dR=(a,b)=>a+(b-a)*dr(), dPick=a=>a[Math.floor(dr()*a.length)];
// a material copy that is not merged with the original (clone() copies userData.sbid)
const own=(m,col)=>{ const c=m.clone(); delete c.userData.sbid; if(col!=null) c.color=new THREE.Color(col); return c; };
const _cl={}; const cloth=c=>_cl[c]||(_cl[c]=SM({map:clothTex(c).map,roughness:1}));
const SOOT=own(MAT.slate,0x4a4246), STONE_D=own(MAT.stone,0x8a8488), RUST=own(MAT.metal,0xa86a48), HULL=own(MAT.plankD,0x9a8a78);
HULL.side=THREE.DoubleSide;
const DARKGLASS=MC(0x16161a), BRASS=SM({color:0xa08030,metalness:.5,roughness:.45}), GLASS_C=new THREE.MeshLambertMaterial({color:0xb8d0d8,transparent:true,opacity:.25,depthWrite:false});
// the way a frame's local direction points in the world (a sign plane faces +z, a person looks down +z)
const face=(fr,lx,lz)=>{ const a=fr.world(0,0,0), b=fr.world(lx,0,lz); return Math.atan2(b.x-a.x,b.z-a.z); };
const solidL=(fr,lx,lz,w,d,ry,top=null)=>{ const p=fr.world(lx,0,lz); return addSolid(p.x,p.z,w,d,ry,top); };
const think=line=>()=>say('',['<i>('+line+')</i>']);
const spot=(id,p,r,label,act)=>DUNMERE.spots[id]=addInteract({pos:p,r,label:()=>label,act});
function putSign(fr,text,w,h,lx,ly,lz,dir,o={}){ const m=sign(text,w,h,o); m.position.copy(fr.world(lx,ly,lz)); m.rotation.y=dir; scene.add(m); return m; }
// a small lantern : iron cage, glass, a bracket going back along local -z (towards the wall)
function lamp(fr,x,y,z,lit=true,ry=0,arm=.3){ const f=fr.sub(x,y,z,ry);
  if(arm) f.box(.04,.04,arm,MAT.iron,0,.16,-arm/2);
  f.box(.24,.04,.24,MAT.iron,0,.13,0); f.box(.22,.04,.22,MAT.iron,0,-.15,0); for(const a of[-1,1]) for(const b of[-1,1]) f.box(.03,.28,.03,MAT.iron,a*.1,0,b*.1);
  f.cone(.17,.14,MAT.iron,0,.22,0,4); f.box(.16,.24,.16,lit?MAT.lantern:DARKGLASS,0,0,0,0,0,0,0,false);
  const w=f.world(0,0,0); if(lit) lightSrc(w.x,w.y,w.z,0xff9a3a,22,1); return w; }
// textures drawn once
const POSTER=new THREE.MeshLambertMaterial({map:canvasTex(256,320,(g,W,H)=>{ g.fillStyle='#d8ccb0'; g.fillRect(0,0,W,H); speckle(g,W,H,900,.12,false,2);
  g.fillStyle='#2a1a10'; g.textAlign='center'; g.textBaseline='middle';
  for(const [t,y,s] of [['BY ORDER',40,34],['OF THE KING',76,28],['CURFEW AT TEN',206,24],['FABRIC SOLD AFTER DARK',236,18],['IS CONTRABAND',262,22]]){ fitFont(g,t,W*.84,s); g.fillText(t,W/2,y); }
  g.beginPath(); g.moveTo(W/2-38,170); g.lineTo(W/2-38,128); g.lineTo(W/2-19,146); g.lineTo(W/2,118); g.lineTo(W/2+19,146); g.lineTo(W/2+38,128); g.lineTo(W/2+38,170); g.closePath(); g.fill();
  g.fillStyle='#7a1a14'; g.beginPath(); g.arc(W*.78,H-24,13,0,6.3); g.fill(); g.strokeStyle='rgba(0,0,0,.45)'; g.lineWidth=6; g.strokeRect(3,3,W-6,H-6); })});
const KINGBAN=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,alphaTest:.5,map:canvasTex(128,320,(g,W,H)=>{ g.clearRect(0,0,W,H);
  const body=()=>{ g.beginPath(); g.moveTo(0,0); g.lineTo(W,0); g.lineTo(W,H); g.lineTo(W/2,H-34); g.lineTo(0,H); g.closePath(); };
  body(); g.fillStyle='#6e6e72'; g.fill(); g.save(); body(); g.clip(); for(let y=0;y<H;y+=3){ g.fillStyle='rgba(0,0,0,.08)'; g.fillRect(0,y,W,1); } folds(g,W,H,14,.2); g.restore();
  g.strokeStyle='#c8c4bc'; g.lineWidth=5; g.beginPath(); g.moveTo(8,8); g.lineTo(W-8,8); g.lineTo(W-8,H-14); g.lineTo(W/2,H-44); g.lineTo(8,H-14); g.closePath(); g.stroke();
  g.fillStyle='#d8d4cc'; const cx=W/2, cy=H*.4; g.beginPath(); g.moveTo(cx-34,cy+22); g.lineTo(cx-34,cy-16); g.lineTo(cx-17,cy+2); g.lineTo(cx,cy-26); g.lineTo(cx+17,cy+2); g.lineTo(cx+34,cy-16); g.lineTo(cx+34,cy+22); g.closePath(); g.fill();
  g.fillRect(cx-36,cy+26,72,8); for(const x of[-34,0,34]){ g.beginPath(); g.arc(cx+x,cy+(x?-20:-30),5,0,6.3); g.fill(); } })});
const NETM=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,alphaTest:.5,map:canvasTex(128,128,(g,W,H)=>{ g.clearRect(0,0,W,H); g.strokeStyle='#8a7a58'; g.lineWidth=2;
  for(let i=0;i<=W;i+=16){ g.beginPath(); g.moveTo(i,0); g.lineTo(i+8,H); g.stroke(); g.beginPath(); g.moveTo(0,i); g.lineTo(W,i+6); g.stroke(); } g.clearRect(70,40,30,26); },false)});
const MAPM=new THREE.MeshLambertMaterial({map:canvasTex(256,180,(g,W,H)=>{ g.fillStyle='#cdbd96'; g.fillRect(0,0,W,H); speckle(g,W,H,700,.12,false,2);
  g.fillStyle='#7a8a90'; g.beginPath(); g.moveTo(0,H); g.lineTo(0,H*.72); g.bezierCurveTo(W*.3,H*.82,W*.6,H*.66,W,H*.8); g.lineTo(W,H); g.fill();
  g.strokeStyle='#5a3a20'; g.lineWidth=3; g.beginPath(); g.moveTo(W*.52,H*.72); g.bezierCurveTo(W*.46,H*.5,W*.56,H*.3,W*.5,H*.04); g.stroke(); g.lineWidth=2; g.beginPath(); g.moveTo(W*.5,H*.42); g.lineTo(W*.12,H*.3); g.stroke();
  g.fillStyle='rgba(60,40,20,.55)'; for(let i=0;i<70;i++) g.fillRect(W*.2+Math.random()*W*.6,H*.1+Math.random()*H*.55,6,5);
  for(const c of['#a01c14','#1c4aa0','#d8c040','#a01c14','#2a7a2a','#a01c14']){ g.fillStyle=c; g.beginPath(); g.arc(W*.15+Math.random()*W*.7,H*.12+Math.random()*H*.55,4,0,6.3); g.fill(); }
  g.strokeStyle='#3a2414'; g.lineWidth=8; g.strokeRect(0,0,W,H); })});
const BLOBM=new THREE.MeshBasicMaterial({color:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
  map:canvasTex(64,64,(g)=>{ const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(0,0,0,.8)'); gr.addColorStop(.5,'rgba(0,0,0,.55)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); },false)});
const BLOBG=new THREE.PlaneGeometry(1.15,1.15).rotateX(-Math.PI/2);

// ---------- people : a body, a round shadow, a solid, one placeholder line (phase 3 replaces talk.act)
function npc(id,name,look,x,z,h,line,{y=null,solid=true,talkAt=null,r=2.3,label=null}={}){
  const g=makeFolk(look), gy=y??hAt(x,z); g.position.set(x,gy,z); g.rotation.y=h; compactRig(g); scene.add(g);
  const blob=new THREE.Mesh(BLOBG,BLOBM); blob.position.y=.04; blob.renderOrder=1; blob.userData.blob=true; g.add(blob);
  const n={id,name,g,h,h0:h,line,blob,off:false,solid:solid?addSolid(x,z,.8,.8):null};
  n.talk=addInteract({pos:talkAt||V3(x,gy,z),r,label:()=>label||('Talk to '+name),act:()=>say(name,[n.line])});
  DUNMERE.npcs[id]=n; DUNMERE.list.push(n); return n; }
// a thing in the right hand (same socket use as the Ironroot dwarves' hammers)
function inHand(n,obj){ const u=n.g.userData; if(!u.hands) return; obj.rotation.x=Math.PI/2; obj.position.set(0,-.07,.01); u.hands[1].add(obj); }
const LOOKS={
  vendor:{female:true,skin:0xd8a882,hair:0x4a3020,hairStyle:'bun',age:1,top:'dress',topC:0x5a4a3a,fab:'twill',tabard:0x8a7a5a,belt:0x3a2a1a,hat:'coif',hatC:0x7a3a2a,bottom:'hose',botC:0x3a2a20,feet:'boots',dirt:.45},
  gideon:{skin:0xe0b494,hair:0x8a8680,hairStyle:'messy',age:2,build:'thin',hgt:.93,hunch:.28,top:'tunic',topC:0x2a3a5a,fab:'denim',belt:0x1a1410,bottom:'hose',botC:0x2a3a5a,feet:'boots',dirt:.35},
  agathe:{female:true,skin:0xe0b494,hair:0x9a968e,hairStyle:'bun',age:2,build:'big',wide:1.18,top:'dress',topC:0x5e5244,fab:'twill',ragged:true,trim:0x7a3a2a,belt:0x2a1a10,bottom:'hose',botC:0x2a2420,feet:'boots'},
  tobin:{skin:0xd89070,hair:0x8a8680,hairStyle:'bald',beard:'stubble',age:1,build:'big',top:'tunic',topC:0x6e6a66,fab:'twill',ragged:true,belt:0x3a2a1a,bottom:'hose',botC:0x4a4440,feet:'boots'},
  dagny:{female:true,skin:0xe0b494,hair:0xd8b860,hairStyle:'braid',hgt:.74,wide:1.3,deep:1.16,headS:1.12,build:'big',top:'tunic',topC:0x6a4a34,fab:'leather',tabard:0x4a2e1a,belt:0x1a1410,trim:0xc8a040,bottom:'hose',botC:0x2a2420,feet:'boots',dirt:.55},
  lucan:{skin:0xe8c4a4,hair:0x161412,hairStyle:'messy',age:1,build:'thin',top:'tunic',topC:0x3a1a3a,fab:'silk',trim:0xc8a040,belt:0x1a1010,bottom:'hose',botC:0x1e1a1a,feet:'boots'},
  crier:{skin:0xd8a882,hair:0x2a1d14,hairStyle:'short',beard:'full',age:1,top:'tunic',topC:0x6e6e72,fab:'twill',tabard:0x4a4a52,trim:0xc8c4bc,belt:0x1a1410,bottom:'hose',botC:0x3a3a40,feet:'boots',hat:'coif',hatC:0x3a3a40},
  quill:{skin:0xe0b494,hair:0x9a968e,hairStyle:'bald',beard:'stubble',age:2,build:'thin',hunch:.15,top:'tunic',topC:0x5a3a24,fab:'corduroy',belt:0x2a1a10,trim:0x8a6a3a,bottom:'hose',botC:0x4a3020,feet:'boots'},
};

// ---------- props
function stallFrame(f,tarp,w=2.9,d=1.7){ for(const sx of[-1,1]) for(const sz of[-1,1]){ const h=sz<0?2.65:2.35; f.box(.12,h,.12,MAT.beam,sx*(w/2-.05),h/2,sz*(d/2),0,dR(-.04,.04),0,dR(-.04,.04)); }
  f.box(w,.1,1.0,MAT.plankG,0,.92,d/2-.55,1); f.box(w,.85,.06,MAT.plankD,0,.46,d/2+.02,1);
  f.box(w+.4,.04,d+.6,cloth(tarp),0,2.52,0,0,-.17,0,dR(-.05,.05)); f.box(dR(.6,1.1),.03,dR(.4,.7),cloth(dPick([0x4a4238,0x3a3a36,0x5a4a3a])),dR(-.8,.8),2.57,dR(-.3,.3),0,-.17,dR(-.4,.4),0); }
function ragStack(f,x,y,z,n=4){ for(let k=0;k<n;k++) f.box(dR(.36,.46),.07,dR(.26,.32),cloth(dPick([0x6e6a66,0x5a4a3a,0x4a4a52,0x7a6a50,0x3a3430,0x6a4a3a])),x+dR(-.03,.03),y+.035+k*.07,z,0,0,dR(-.2,.2),0); }
function ragPile(f,x,z,s=1){ for(let k=0;k<5;k++) f.geo(G('dmrag',()=>{ const g=new THREE.SphereGeometry(.5,7,5); g.scale(1,.55,.9); return jitter(g,.12); }),cloth(dPick([0x6e6a66,0x5a4a3a,0x4a4a52,0x7a6a50,0x6a2a24,0x2a3a4a,0x8a7a5a])),x+dR(-.5,.5)*s,dR(.15,.4)*s,z+dR(-.5,.5)*s,0,dR(0,6),0,s*dR(.8,1.2),s*dR(.8,1.2),s*dR(.8,1.2)); }
function scissors(f,x,y,z){ f.box(.025,.3,.02,MAT.iron,x-.03,y,z,0,0,0,.35); f.box(.025,.3,.02,MAT.iron,x+.03,y,z,0,0,0,-.35); for(const s of[-1,1]) f.geo(G('dmring',()=>new THREE.TorusGeometry(.04,.01,4,8)),MAT.iron,x+s*.09,y-.17,z); }
// a small sewing machine (in the glass case)
function machineProp(f,x,y,z,col){ const m=MC(col); f.box(.4,.05,.2,MAT.plankD,x,y+.025,z); f.box(.08,.22,.13,m,x+.14,y+.16,z); f.box(.36,.08,.12,m,x,y+.3,z); f.box(.07,.14,.1,m,x-.15,y+.2,z); f.geo(cylGeo(.06,.06,.03,10),MAT.iron,x+.2,y+.3,z,0,0,Math.PI/2); }
// the treadle machine : cast iron legs, wooden top, flywheel and pedal
function treadle(f,x,z,ry){ const t=f.sub(x,0,z,ry);
  for(const s of[-1,1]){ t.box(.05,.72,.42,MAT.iron,s*.38,.36,0); t.box(.05,.05,.42,MAT.iron,s*.38,.12,0); }
  t.box(.9,.05,.48,MAT.plankD,0,.75,0); t.box(.8,.04,.04,MAT.iron,0,.12,-.18); t.box(.5,.03,.26,MAT.iron,0,.14,.06,0,-.18,0,0);
  t.geo(cylGeo(.22,.22,.04,14),MAT.iron,.43,.42,0,0,0,Math.PI/2); t.box(.01,.45,.01,MC(0x3a2a1a),.36,.62,0,0,0,0,.18);
  const hm=MC(0x161616); t.box(.36,.06,.14,hm,0,.8,0); t.box(.08,.24,.13,hm,.14,.92,0); t.box(.38,.09,.12,hm,0,1.06,0); t.box(.07,.15,.1,hm,-.16,.95,0); t.geo(cylGeo(.07,.07,.03,10),MC(0x8a7a50),.21,1.06,0,0,0,Math.PI/2); }

// ======================================================================= THE LOW MARKET (LOWMKT, the old Rag Hut yard)
{ const y0=hAt(LOWMKT.x,LOWMKT.z), M=new Frame(LOWMKT.x,y0,LOWMKT.z,LOWMKT.ry);
  M.geo(new THREE.PlaneGeometry(15.4,12.4).rotateX(-Math.PI/2),wmat(dirtTex(),4,3,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),0,.03,0,0,0,0,1,1,1,false);
  // --- Thrupp's Machine Stall (Gideon Thrupp) : the first task of the game
  const ms=M.sub(-4.4,0,-4.7,0); DUNMERE.pos.machineStall=ms.world(0,0,1.9);
  for(const sx of[-1,1]) for(const sz of[-1,1]){ const h=sz<0?2.85:2.6; ms.box(.14,h,.14,MAT.beam,sx*1.72,h/2,sz*1.3,0); }
  ms.box(3.5,2.5,.08,MAT.plankG,0,1.25,-1.3,1.4); for(const sx of[-1,1]) ms.box(.06,1.1,2.6,MAT.plankG,sx*1.74,.55,0,1.4);
  ms.box(3.5,.1,.62,MAT.plank,0,.95,.95,1); ms.box(3.5,.88,.06,MAT.plankD,0,.46,1.26,1);
  ms.box(4.0,.05,3.3,cloth(0x3a4450),0,2.8,0,0,-.12,0,0); ms.box(4.0,.4,.03,cloth(0x3a4450),0,2.58,1.66,0);
  // the glass case (electric machines, behind glass) and the price tags
  ms.box(2.4,.3,.6,MAT.plankD,0,.15,-.86,1); ms.box(2.4,1.3,.6,GLASS_C,0,.95,-.86,0,0,0,0,false); ms.box(2.4,.04,.58,MAT.plankD,0,.92,-.86,1);
  for(const sx of[-1,1]) for(const sz of[-1,1]) ms.box(.04,1.3,.04,MAT.iron,sx*1.18,.95,-.86+sz*.29); ms.box(2.44,.05,.64,MAT.iron,0,1.62,-.86);
  machineProp(ms,-.65,.3,-.86,0xd8ccb0); machineProp(ms,.65,.3,-.86,0x2a2a2e); machineProp(ms,0,.94,-.86,0x6a1a14);
  for(const [t,x,y] of [['$600',-.65,.36],['$4000',.65,.36],['$25000',0,1.0]]) putSign(ms,t,.26,.1,x,y,-.55,face(ms,0,1),{bg:'#e8dcc0',fg:'#2a1a10',wood:false});
  for(let k=0;k<5;k++) scissors(ms,-1.4+k*.32,2.0,-1.24);
  ms.box(.5,.3,.3,MAT.iron,1.3,1.15,.95); ms.box(.04,.04,.4,MAT.iron,-1.2,1.02,.95);   // a toolbox, a screwdriver
  treadle(ms,-1.0,1.85,.25); putSign(ms,'$40',.2,.1,-1.0,.8,2.12,face(ms,0,1)+.25,{bg:'#e8dcc0',fg:'#2a1a10',wood:false});
  putSign(ms,'THRUPP · MACHINES · SCISSORS · REPAIRS',3.4,.4,0,2.36,1.34,face(ms,0,1),{bg:'#2a1c12',fg:'#e8d8b0'});
  putSign(ms,'MACHINES',1.2,.32,-1.8,1.95,.2,face(ms,-1,0),{bg:'#2a1c12',fg:'#e8d8b0'});
  lamp(ms,1.72,2.2,1.48,true,0,.18);
  solidL(ms,0,0,3.7,2.9,LOWMKT.ry); { const p=ms.world(-1.0,0,1.85); addSolid(p.x,p.z,1.0,.6,LOWMKT.ry); DUNMERE.pos.treadle=V3(p.x,y0,p.z); }
  spot('treadle',ms.world(-1.0,0,2.6).setY(y0),1.6,'Treadle machine, $40',think('A treadle machine. Forty dollars on the tag. Gideon watches your hands.'));
  { const p=ms.world(.25,0,.15); npc('gideon','Gideon Thrupp',LOOKS.gideon,p.x,p.z,face(ms,0,1),'Eh? A customer. Mind the treadle, she bites.',{solid:false,talkAt:ms.world(.3,0,1.9).setY(y0),r:2.2}); }
  // --- the vegetable seller's stall (scene 1 starts here)
  const vs=M.sub(-4.4,0,4.7,Math.PI); stallFrame(vs,0x4a3a2a);
  for(let k=0;k<3;k++){ const bx=-.95+k*.95; vs.cyl(.26,.22,.2,MAT.plankD,bx,1.07,.4,10,1,true);
    for(let j=0;j<7;j++){ const x=bx+dR(-.14,.14), z=.4+dR(-.14,.14);
      if(k===0) vs.geo(coneGeo(.035,.22,5),MC(0xc8602a),x,1.18,z,0,dR(0,6),Math.PI/2); else if(k===1) vs.geo(G('dmcab',()=>jitter(new THREE.IcosahedronGeometry(.11,0),.03)),MC(0x4a6a2a),x,1.19,z); else vs.geo(G('dmpot',()=>jitter(new THREE.DodecahedronGeometry(.06,0),.02)),MC(0x8a6a3a),x,1.16,z); } }
  sack(vs,1.75,0,.4); sack(vs,-1.7,0,-.2); crate(vs,-1.75,0,.45,.5,.3);
  lamp(vs,1.4,2.2,.88,true,0,.15); solidL(vs,0,0,3.0,1.9,LOWMKT.ry+Math.PI); DUNMERE.pos.vendorStall=vs.world(0,0,1.5).setY(y0);
  { const p=vs.world(0,0,-.45); npc('vendor','Vegetable seller',LOOKS.vendor,p.x,p.z,face(vs,0,1),"Carrots don't sell themselves. Neither do rags.",{solid:false,talkAt:DUNMERE.pos.vendorStall,r:2.2}); }
  // --- three poor stalls : rags, junk, pots and tools (grey and brown tarps)
  { const a=M.sub(1.3,0,-4.7,0); stallFrame(a,0x5a5652); for(let k=0;k<5;k++) ragStack(a,-1.1+k*.55,.97,.3,2+Math.floor(dr()*3)); ragPile(a,-1.65,1.1,.45); solidL(a,0,0,3.0,1.9,LOWMKT.ry); lamp(a,-1.4,2.2,.88,true,0,.15); }
  { const b=M.sub(1.3,0,4.7,Math.PI); stallFrame(b,0x4a3a2a); for(let k=0;k<4;k++) b.cyl(.13,.11,.16,MAT.iron,-1+k*.6,1.05,.35,8); b.geo(G('dmcoil',()=>new THREE.TorusGeometry(.18,.05,5,10)),MAT.rope,.9,1.0,.15,Math.PI/2,0,0);
    for(let k=0;k<3;k++) b.box(.14,.2,.3,MC(0x2a1c12),-1.1+k*.25,1.07,.05); crate(b,1.75,0,0,.55,.2); solidL(b,0,0,3.0,1.9,LOWMKT.ry+Math.PI); }
  { const c=M.sub(6.7,0,4.7,Math.PI); stallFrame(c,0x6a6258); for(let k=0;k<4;k++){ c.box(.05,.3,.05,MAT.beam,-1+k*.6,1.1,.3,0,0,0,.4); c.box(.12,.08,.05,MAT.iron,-1+k*.6+.06,1.24,.3); }
    ragStack(c,1.0,.97,.3,3); sack(c,-1.7,0,.3); solidL(c,0,0,3.0,1.9,LOWMKT.ry+Math.PI); }
  // a second fire barrel (04_town already left one in the aisle), crates, sacks
  { const p=M.world(-1.0,0,0); barrel(new Frame(p.x,y0,p.z,0),0,0,0,true); addSolid(p.x,p.z,.7,.7); }
  crate(M,-7.2,0,-1.6,.6,.4); crate(M,-7.2,.6,-1.6,.45,.1); sack(M,-7.0,0,-.7); crate(M,7.4,0,-5.6,.6,.2); sack(M,7.2,0,-4.6);
  { const p=M.world(-7.2,0,-1.6); addSolid(p.x,p.z,.9,.9); }
  // the hero's selling spot (a blanket on the ground) : phase 3 puts the selling scene here
  M.box(1.7,.025,1.15,cloth(0x6a2a24),7.0,.045,-.4,0,0,.25,0,false); M.box(1.5,.03,.08,cloth(0xd8ccb0),7.0,.06,-.4,0,0,.25,0,false);
  DUNMERE.pos.pitch=M.world(7.0,0,-.4).setY(y0);
  // the one neon of the market (section 20 : very few neons) : pink, on a post at the road side
  { const p=M.sub(-7.3,0,-2.4,0); p.cyl(.07,.09,3.4,MAT.beam,0,1.7,0,6); p.box(.08,.5,.08,MAT.iron,0,3.1,0);
    const o={bg:'#120a10',fg:'#ff4fa0',glow:1.7,wood:false,font:'Tinos,"Times New Roman",serif'};
    const a=putSign(p,'LOW MARKET',1.9,.42,-.07,2.9,0,face(p,-1,0),o), b=putSign(p,'LOW MARKET',1.9,.42,.07,2.9,0,face(p,1,0),o); b.material=a.material;
    const w=p.world(0,2.9,0); DUNMERE.neon={mat:a.material,k:1.7,src:lightSrc(w.x,w.y,w.z,0xff4fa0,9,0),off:0}; addSolid(w.x,w.z,.3,.3); }
  // Tobin waits at the market, by the fire
  { const p=M.world(3.6,0,.2); npc('tobin','Tobin',LOOKS.tobin,p.x,p.z,face(M,-1,0),'Grey wool my whole life. How much?'); }
}

// ======================================================================= THE HOARD HOUSE (Mother Agathe) : tiny and crooked outside
{ const y0=hAt(HOARD.x,HOARD.z), H=new Frame(HOARD.x,y0,HOARD.z,HOARD.ry), B=H.sub(-2.6,0,0,.03), bry=HOARD.ry+.03;
  const wall=MAT.plankG;
  // ground floor : 6.8 x 6.0, walls 2.9, patched with tin
  for(const s of[-1,1]){ B.box(6.8,2.9,.14,wall,0,1.45,s*3,1.4); B.box(.14,2.9,6,wall,s*3.4,1.45,0,1.4); }
  for(const [x,z] of [[-3.4,-3],[-3.4,3],[3.4,-3],[3.4,3]]) B.box(.2,3.0,.2,MAT.beam,x,1.5,z);
  for(let k=0;k<7;k++){ const s=dPick([-1,1]); if(dr()<.5) B.box(dR(.5,1.1),dR(.4,.8),.04,dPick([MAT.metal,RUST,MAT.plankD]),dR(-2.6,2.6),dR(.4,2.4),s*3.08,1); else B.box(.04,dR(.4,.8),dR(.5,1.1),dPick([MAT.metal,RUST]),s*3.48,dR(.4,2.4),dR(-2.4,2.4),1); }
  // the upper floor juts out and leans the other way ; rusty tin roof, a leaning chimney
  const U=B.sub(.15,2.9,0,-.06); U.box(7.3,.18,6.5,MAT.beam,0,.09,0); U.box(7.2,2.3,6.4,MAT.plasterD,0,1.33,0,1.6);
  const R=U.sub(0,0,0,.04), rise=Math.tan(.62)*3.2; gableRoof(R,7.2,6.4,2.48,.62,RUST,.4,.12);
  for(const s of[-1,1]) R.geo(gableGeo(6.4,rise),wall,s*3.6,2.48,0,0,s*Math.PI/2,0);
  R.box(.7,2.2,.7,STONE_D,-2.2,3.6,1.4,0,0,0,.09); R.box(.8,.12,.8,MAT.stone,-2.1,4.7,1.4,0,0,0,.09); { const w=R.world(-2.05,4.85,1.4); SMOKERS.push({x:w.x,y:w.y,z:w.z,t:0}); }
  // windows stuffed with cloth (6.6 : windows blocked by linen)
  const win=(f,x,y,z,ry)=>{ const w=f.sub(x,y,z,ry); w.box(.95,.85,.08,MAT.plankD,0,0,0); w.box(.75,.66,.1,MAT.dark,0,0,.01);
    for(let k=0;k<3;k++) w.box(dR(.3,.5),dR(.25,.45),.12,cloth(dPick([0x6a2a24,0x8a7a5a,0x2a3a4a,0x6e6a66,0x5a3a5a])),dR(-.18,.18),dR(-.15,.15),.03+k*.01,0,dR(-.1,.1),0,dR(-.4,.4));
    if(dr()<.5) w.box(.16,dR(.5,.9),.03,cloth(dPick([0x8a7a5a,0x6a2a24])),dR(-.2,.2),-.55,.08,0,0,0,dR(-.1,.1)); };
  win(U,3.66,1.3,1.6,Math.PI/2); win(U,3.66,1.3,-.2,Math.PI/2); win(U,-3.66,1.3,0,-Math.PI/2); win(U,.8,1.3,3.26,0); win(U,-1.6,1.3,-3.26,Math.PI);
  win(B,3.48,1.35,1.9,Math.PI/2); win(B,-.6,1.3,3.08,0); win(B,1.2,1.3,-3.08,Math.PI);
  // the outside staircase along the front, the low front door under it, a lit lantern hanging under the landing
  const sx=4.45, z0=3.6, z1=-1.8, top=2.9, n=9;
  for(let i=0;i<n;i++) B.box(1.0,.06,.56,MAT.plank,sx,(i+1)*top/n,z0-(i+.5)*(z0-z1)/n,1);
  const L=Math.hypot(z0-z1,top), an=Math.atan2(top,z0-z1);
  for(const s of[-.5,.5]) B.box(.08,.24,L,MAT.beam,sx+s,top/2-.1,(z0+z1)/2,0,an,0,0);
  B.box(.06,.06,L,MAT.beam,sx+.52,top/2+.85,(z0+z1)/2,0,an,0,0); for(let i=1;i<n;i+=3) B.box(.06,.9,.06,MAT.beam,sx+.52,(i+1)*top/n+.45,z0-(i+.5)*(z0-z1)/n);
  B.box(1.0,.1,1.3,MAT.plank,sx,top,-2.45,1); for(const z of[-1.85,-3.05]) B.box(.14,top,.14,MAT.beam,sx+.45,top/2,z);
  B.geo(archGeo(.95,1.55),MAT.dark,3.49,0,-.7,0,Math.PI/2,0); B.box(.08,1.62,1.12,MAT.plankD,3.45,.81,-.7,0);
  U.geo(archGeo(.9,1.8),MAT.dark,3.67,.05,-2.45,0,Math.PI/2,0);
  B.box(.02,.3,.02,MAT.iron,3.95,2.45,-1.55); lamp(B,3.95,2.15,-1.55,true,0,0); DUNMERE.pos.hoardDoor=B.world(4.35,0,-.7).setY(y0);
  // the back door (open at night, 6.7) : an unlit lantern
  B.geo(archGeo(.95,1.7),MAT.dark,-3.49,0,1.3,0,-Math.PI/2,0); B.box(.08,1.78,1.1,MAT.plankD,-3.45,.89,1.3,0);
  lamp(B,-3.72,2.15,1.3,false,-Math.PI/2,.25); DUNMERE.pos.hoardBack=B.world(-4.2,0,1.3).setY(y0);
  // the yard : rag piles, bins, a hand cart, the painted sign at the gate
  ragPile(H,6.4,-3.9,1.1); ragPile(H,5.0,-4.9,.9); ragPile(H,6.1,3.2,1.0);
  for(const [x,z] of [[2.2,-4.6],[3.0,-4.9]]){ H.cyl(.36,.32,.95,MAT.metal,x,.48,z,10,1); H.cyl(.38,.38,.05,MAT.iron,x,.95,z,10); }
  { const c=H.sub(6.5,0,.9,.4); c.box(1.2,.3,.8,MAT.plankD,0,.55,0,1); for(const s of[-1,1]) c.geo(cylGeo(.32,.32,.06,10),MAT.plankD,0,.32,s*.45,Math.PI/2,0,0); c.box(.06,.06,1.2,MAT.beam,-.8,.62,0,0,0,Math.PI/2,0); ragPile(c,0,0,.45); }
  for(const z of[1.5,4.5]) H.box(.18,2.7,.18,MAT.beam,7.3,1.35,z); H.box(.1,.1,3.2,MAT.beam,7.3,2.6,3.0);
  putSign(H,'THE HOARD HOUSE · MOTHER AGATHE',3.0,.55,7.42,2.2,3.0,face(H,1,0),{bg:'#3a1a14',fg:'#e8d8b0'}); putSign(H,'THE HOARD HOUSE · MOTHER AGATHE',3.0,.55,7.18,2.2,3.0,face(H,-1,0),{bg:'#3a1a14',fg:'#e8d8b0'});
  { const a=H.sub(4.9,0,1.4,Math.PI/2); a.box(.6,.8,.04,MAT.dark,0,.55,.12,0,.18,0,0); a.box(.6,.8,.04,MAT.dark,0,.55,-.12,0,-.18,0,0); putSign(a,'BINS INSIDE',.5,.3,0,.62,.155,face(a,0,1)-.18,{bg:'#141414',fg:'#d8d0c0',wood:false}); }
  // solids
  solidL(B,0,0,7.5,6.9,bry,y0+8); solidL(B,sx,2.4,1.1,2.4,bry); solidL(B,sx+.45,-2.45,.3,1.4,bry);
  for(const [x,z,w] of [[6.4,-3.9,1.6],[5.0,-4.9,1.3],[6.1,3.2,1.5],[2.6,-4.75,1.5],[6.5,.9,1.4]]) solidL(H,x,z,w,w,HOARD.ry);
  for(const z of[1.5,4.5]) solidL(H,7.3,z,.3,.3,HOARD.ry); solidL(H,4.9,1.4,.5,.7,HOARD.ry);
  spot('hoardDoor',DUNMERE.pos.hoardDoor,1.7,'The Hoard House',think('The low door is shut. Mother Agathe is out in the yard.'));
  spot('hoardBack',DUNMERE.pos.hoardBack,1.7,'Back door',think('Locked. Something shifts behind it, soft, like a pile of coats. Not now.'));
  { const p=H.world(4.3,0,-1.9); const a=npc('agathe','Mother Agathe',LOOKS.agathe,p.x,p.z,face(H,1,0),"BINS! Three a dig! Nobody cries at Agathe's!");
    const u=a.g.userData; if(u.head){ const c=part(G('dmcig',()=>new THREE.CylinderGeometry(.006,.006,.07,4)),MC(0xe8e0d0),.03,-.075,.1,u.head,false); c.rotation.set(Math.PI/2-.2,0,.3); } }
}

// ======================================================================= DAGNY'S ROLLING FORGE : a 10 x 8 stone room, open on the street
{ const y0=hAt(FORGE.x,FORGE.z), F=new Frame(FORGE.x,y0,FORGE.z,FORGE.ry), ry=FORGE.ry;
  // walls (the barn door is in the -x wall, facing the King's Road)
  F.box(.6,4,8,STONE_D,4.7,2,0,1.6); for(const s of[-1,1]) F.box(10,4,.6,STONE_D,0,2,s*3.7,1.6);
  for(const s of[-1,1]) F.box(.6,4,1.5,STONE_D,-4.7,2,s*2.95,1.6); F.box(.6,.6,4.4,STONE_D,-4.7,3.7,0,1.6); F.box(.24,.3,4.9,MAT.beam,-5.05,3.32,0);
  for(const s of[-1,1]) F.geo(gableGeo(8.0,Math.tan(.55)*4),STONE_D,s*4.7,4,0,0,s*Math.PI/2,0);
  F.box(9.2,.06,6.8,MAT.rubble,0,.03,0,1.5);
  // the barn door leaves, swung open against the wall
  for(const s of[-1,1]){ F.box(.1,3.3,2.2,MAT.plankD,-5.1,1.65,s*3.3,1.4); F.box(.06,.16,2.5,MAT.beam,-5.18,1.65,s*3.3,0,s*.9,0,0); for(const y of[.5,2.8]) F.box(.06,.14,2.2,MAT.beam,-5.18,y,s*3.3); }
  // the roof (sooty slate) is a real mesh : it hides while you stand inside (in-place cutaway)
  { const roof=new THREE.Group(), d=8, half=d/2+.45, pitch=.55, rise=Math.tan(pitch)*(d/2), slope=half/Math.cos(pitch);
    const add=(geo,mat,x,y,z,rx)=>{ const m=new THREE.Mesh(geo,mat); m.matrixAutoUpdate=false; m.matrix.copy(F.local(x,y,z,rx,0,0)); m.castShadow=true; m.receiveShadow=true; roof.add(m); };
    for(const s of[-1,1]) add(boxGeo(10.9,.16,slope,1.6),SOOT,0,4+rise-Math.tan(pitch)*half/2+.05,s*half/2,s*pitch);
    add(boxGeo(11,.22,.3,0),MAT.beam,0,4+rise+.12,0,0); scene.add(roof);
    DUNMERE.roofs.push({g:roof,fr:F,ry,hw:5.2,hd:4.2}); }
  // the rolling forge : an iron cart under a hood, its fire, the flue through the roof
  { const c=F.sub(2.4,0,-1.7,0); c.box(2.0,.7,1.2,MAT.iron,0,.85,0); for(const sx of[-1,1]) for(const sz of[-1,1]) c.geo(cylGeo(.38,.38,.12,12),MAT.plankD,sx*.7,.38,sz*.66,Math.PI/2,0,0);
    c.box(1.4,.15,.9,MAT.iron,0,1.28,0); c.box(1.2,.08,.7,MAT.ember,0,1.37,0,0,0,0,0,false);
    for(let k=0;k<8;k++) c.geo(G('dmcoal',()=>jitter(new THREE.IcosahedronGeometry(.07,0),.03)),MC(0x141214),dR(-.5,.5),1.43,dR(-.28,.28));
    for(const s of[-1,1]) c.box(1.0,.06,.06,MAT.beam,-1.4,.9,s*.4); c.box(.06,.06,.86,MAT.beam,-1.9,.9,0);
    c.box(.5,.16,.2,MAT.iron,.75,1.5,.45); c.geo(coneGeo(1.15,1.0,4,0),MAT.iron,0,2.9,0,0,Math.PI/4,0); c.cyl(.18,.18,4.6,MAT.iron,0,5.6,0,8); c.cone(.32,.3,MAT.iron,0,8.05,0,8);
    for(let k=0;k<3;k++) c.box(.03,.5,.03,MAT.iron,-.9+k*.12,1.0,.62,0,0,0,dR(-.2,.2));
    const e=c.world(0,1.45,0); FIRES.push({x:e.x,y:e.y,z:e.z,s:.75}); DUNMERE.forgeFire=lightSrc(e.x,e.y+.5,e.z,0xff3a1a,70,2);
    const t=c.world(0,8.1,0); SMOKERS.push({x:t.x,y:t.y,z:t.z,t:0}); DUNMERE.pos.forgeChimney=t; DUNMERE.pos.forgeFire=e; }
  // anvil on its stump, the quench tub (it smokes), weapons on the wall, nails in heaps, coal, a bench
  F.cyl(.32,.36,.55,MAT.plankD,.3,.275,-.2,9,1); F.box(.44,.1,.3,MAT.iron,.3,.6,-.2); F.box(.26,.14,.18,MAT.iron,.3,.72,-.2); F.box(.7,.16,.26,MAT.iron,.3,.87,-.2);
  F.geo(coneGeo(.09,.32,6),MAT.iron,.81,.87,-.2,0,0,-Math.PI/2); DUNMERE.pos.anvil=F.world(.3,0,-.2).setY(y0);
  F.cyl(.5,.46,.7,MAT.plankD,1.6,.35,2.2,12,1,true); for(const y of[.12,.58]) F.cyl(.51,.51,.05,MAT.iron,1.6,y,2.2,12); F.cyl(.47,.47,.02,MC(0x0a141a),1.6,.6,2.2,12);
  { const w=F.world(1.6,.8,2.2); SMOKERS.push({x:w.x,y:w.y,z:w.z,t:.5}); }
  F.box(.1,.1,5.6,MAT.beam,4.32,2.3,0);
  for(const [k,z] of [['club',-2.5],['axe',-1.7],['knife',-1.0],['spear',-.3],['hammer',.5],['club',1.2],['knife',1.8],['axe',2.5]]){ const x=4.3, y=1.75;
    if(k==='club'){ F.geo(cylGeo(.06,.03,.8,6),MAT.plankD,x,y,z); for(let i=0;i<4;i++) F.box(.012,.012,.08,MAT.iron,x-.06,y+.1+i*.07,z+dR(-.04,.04),0,0,Math.PI/2,0); }
    else if(k==='axe'){ F.geo(cylGeo(.025,.025,.85,5),MAT.beam,x,y,z); F.box(.04,.2,.22,MAT.iron,x-.02,y+.32,z+.1); }
    else if(k==='knife'){ F.box(.03,.42,.07,MAT.iron,x,y+.15,z); F.box(.04,.16,.06,MC(0x3a2414),x,y-.12,z); }
    else if(k==='spear'){ F.geo(cylGeo(.018,.02,1.9,5),MAT.beam,x,y+.2,z); F.geo(coneGeo(.05,.22,4),MAT.iron,x,y+1.26,z); }
    else { F.geo(cylGeo(.022,.026,.7,5),MAT.beam,x,y,z); F.box(.1,.12,.24,MAT.iron,x,y+.35,z); } }
  for(let i=0;i<4;i++) F.geo(G('dmshoe',()=>new THREE.TorusGeometry(.09,.018,4,8,Math.PI*1.4)),MAT.iron,-1.8+i*.5,2.3,3.37,0,0,Math.PI*.8);
  F.box(2.2,.08,.7,MAT.plank,-1.5,.9,2.95,1); for(const s of[-1,1]) F.box(.08,.9,.6,MAT.plankD,-1.5+s*1.0,.45,2.95); F.box(.2,.2,.3,MAT.iron,-2.3,1.04,2.9); F.box(.4,.06,.12,MAT.iron,-1.2,.97,2.8);
  for(const [x,z,r] of [[-.6,-2.6,.38],[.4,-2.95,.3]]) F.geo(coneGeo(r,r*.7,7),MAT.iron,x,r*.35,z); F.cyl(.28,.26,.7,MAT.plankD,-1.6,.35,-2.85,9,1); F.cyl(.26,.26,.04,MAT.iron,-1.6,.71,-2.85,9);
  F.geo(coneGeo(.7,.45,7),MC(0x141214),3.7,.22,1.7); F.box(.5,.26,.9,MC(0x4a2e1a),3.7,.75,-.5,0,0,0,.25);
  // the sign over the barn door, a lit lantern beside it
  putSign(F,'DAGNY · FORGE',2.6,.48,-5.2,3.85,0,face(F,-1,0),{bg:'#2a1210',fg:'#f0c8a0'});
  lamp(F,-5.2,2.7,-2.7,true,-Math.PI/2,.15); DUNMERE.pos.forgeDoor=F.world(-5.6,0,0).setY(y0);
  // solids : walls (the door stays open), the cart, the anvil, the tub, the bench, the heaps
  solidL(F,4.7,0,.6,8,ry,y0+6.5); for(const s of[-1,1]){ solidL(F,0,s*3.7,10,.6,ry,y0+6.5); solidL(F,-4.7,s*2.95,.6,1.5,ry,y0+6.5); solidL(F,-5.1,s*3.3,.2,2.2,ry); }
  solidL(F,2.1,-1.7,2.8,1.5,ry); solidL(F,.4,-.2,.9,.5,ry); solidL(F,1.6,2.2,1.05,1.05,ry); solidL(F,-1.5,2.95,2.3,.75,ry); solidL(F,-.6,-2.75,3.0,.8,ry); solidL(F,3.7,1.2,1.3,2.0,ry);
  { const p=F.world(-.9,0,.7); const d=npc('dagny','Dagny',LOOKS.dagny,p.x,p.z,face(F,-1,0),"A weapon? You've got the arms for it, I suppose. Dwarves forge, everyone else pays. It's always been that way.");
    inHand(d,makeHammer()); d.g.userData.hold=true; }
}

// ======================================================================= LUCAN'S PAWN : a narrow front, a barred window, a counter
{ const y0=hAt(PAWN.x,PAWN.z), P=new Frame(PAWN.x,y0,PAWN.z,PAWN.ry), ry=PAWN.ry;
  P.box(5.2,3.4,.2,MAT.plankG,0,1.7,-1.9,1.4); for(const s of[-1,1]) P.box(.2,3.4,4,MAT.plankG,s*2.5,1.7,0,1.4);
  P.box(2.6,3.4,.2,MAT.plankG,-1.3,1.7,2.0,1.4); P.box(.8,3.4,.2,MAT.plankG,2.2,1.7,2.0,1.4); P.box(1.8,1.0,.2,MAT.plankG,.9,.5,2.0,1.4); P.box(1.8,1.3,.2,MAT.plankG,.9,2.75,2.0,1.4);
  P.box(5,.06,3.8,MAT.plank,0,.03,0,1); P.box(5,.1,3.8,MAT.plankD,0,3.3,0,1);
  // what is behind the bars : shelves of pawned things
  for(const y of[.9,1.5,2.1]){ P.box(4.4,.05,.4,MAT.plankD,0,y,-1.6);
    for(let k=0;k<7;k++){ const x=-2+k*.6+dR(-.1,.1), r=dr();
      if(r<.3) P.geo(cylGeo(.11,.11,.05,12),BRASS,x,y+.15,-1.6,Math.PI/2,0,0); else if(r<.6) P.box(dR(.15,.3),dR(.1,.25),.22,MC(dPick([0x3a2414,0x5a3a20,0x2a2a30])),x,y+.1,-1.6); else P.cyl(.04,.06,dR(.15,.3),BRASS,x,y+.12,-1.6,8); } }
  P.geo(G('dmlute',()=>{ const g=new THREE.SphereGeometry(.2,8,6,0,Math.PI*2,0,Math.PI/2); g.scale(1,1,.45); return g; }),MC(0x8a5a2a),-1.9,2.6,-1.6,-Math.PI/2,0,0);
  // the door (shut : you deal at the window), the barred window and its ledge, the three brass balls
  P.box(1.0,2.05,.06,MAT.dark,-1.65,1.02,2.12); P.box(1.2,.1,.1,MAT.beam,-1.65,2.1,2.14); for(let k=0;k<6;k++) P.box(.04,.04,.03,MAT.iron,-1.95+(k%2)*.6,.5+Math.floor(k/2)*.55,2.16);
  for(let i=0;i<7;i++) P.box(.035,1.12,.035,MAT.iron,.08+i*.27,1.56,2.12); for(const y of[1.28,1.86]) P.box(1.86,.04,.04,MAT.iron,.9,y,2.12);
  P.box(1.95,.08,.38,MAT.plank,.9,1.0,2.26,1); for(const x of[.2,1.6]) P.box(.06,.25,.3,MAT.beam,x,.86,2.2);
  P.box(.06,.06,.8,MAT.beam,2.6,3.05,2.45); for(let k=0;k<3;k++){ P.box(.01,.3,.01,MAT.iron,2.6,2.85,2.15+k*.24); P.geo(G('dmball',()=>new THREE.SphereGeometry(.1,8,6)),BRASS,2.6,2.65,2.15+k*.24); }
  // a crooked upper floor, a shingle roof
  const U=P.sub(.1,3.4,0,.04); U.box(5.4,2.4,4.4,MAT.plasterD,0,1.2,0,1.6); for(const x of[-1.4,1.2]){ U.box(.7,.8,.06,MAT.winDark,x,1.3,2.21); U.box(.9,.08,.12,MAT.beam,x,.86,2.24); }
  gableRoof(U,5.4,4.4,2.4,.7,MAT.shingle,.35); for(const s of[-1,1]) U.geo(gableGeo(4.4,Math.tan(.7)*2.2),MAT.plasterD,s*2.7,2.4,0,0,s*Math.PI/2,0);
  putSign(P,"LUCAN'S PAWN",2.3,.45,-.2,3.12,2.14,face(P,0,1),{bg:'#1a2418',fg:'#d8c890'});
  lamp(P,.9,2.42,2.42,true,0,.32); DUNMERE.pos.pawnWindow=P.world(.9,0,2.9).setY(y0);
  solidL(P,0,.1,5.4,4.5,ry,y0+7);
  { const p=P.world(.9,0,1.15); npc('lucan','Lucan Pell',LOOKS.lucan,p.x,p.z,face(P,0,1),"I buy. I don't admire.",{solid:false,talkAt:DUNMERE.pos.pawnWindow,r:2.1}); }
}

// ======================================================================= THE DUNMERE VAULTS : an iron door half sunk under an old stone house
{ const y0=hAt(VAULTS.x,VAULTS.z), V=new Frame(VAULTS.x,y0,VAULTS.z,VAULTS.ry), ry=VAULTS.ry;
  V.box(6.8,3.4,3.8,STONE_D,0,1.7,-1.1,1.6); const Rf=V.sub(0,-.08,-1.1,.02); gableRoof(Rf,6.8,3.8,3.4,.6,MAT.slate,.3);
  for(const s of[-1,1]) Rf.geo(gableGeo(3.8,Math.tan(.6)*1.9),STONE_D,s*3.4,3.4,0,0,s*Math.PI/2,0);
  for(let k=0;k<4;k++){ const s=dPick([-1,1]), z=dR(.3,1.5); Rf.box(dR(.6,1.2),.05,dR(.4,.8),MAT.moss,dR(-2.6,2.6),3.4+Math.tan(.6)*(1.9-z)+.12,s*z,0,s*.6,0,0); }
  for(const x of[-2.2,2.3]){ V.box(.8,.7,.06,MAT.dark,x,2.1,.82); for(const r of[-.4,.4]) V.box(.95,.1,.05,MAT.plankD,x,2.1,.86,0,0,0,r); }
  V.geo(archGeo(1.8,2.25),MAT.stone,0,-.4,.83); V.geo(archGeo(1.3,1.95),MAT.iron,0,-.4,.86); for(let k=0;k<8;k++) V.box(.05,.05,.03,MAT.iron,-.45+(k%4)*.3,.2+Math.floor(k/4)*.7,.88);
  V.box(.06,.6,.06,MAT.iron,.42,.6,.9);
  // the stairwell : two low cheek walls, a step up from the street, three steps down to the door
  for(const s of[-1,1]) V.box(.3,.9,2.2,MAT.stone,s*1.05,.45,1.9,1.6);
  V.box(1.8,.3,.3,MAT.stone,0,.15,3.05,1); for(const [h,z] of [[.6,2.6],[.4,2.05],[.2,1.5]]) V.box(1.8,h,.55,MAT.stone,0,h/2,z,1);
  lamp(V,1.25,2.2,.98,true,0,.15);
  putSign(V,'THE DUNMERE VAULTS',1.7,.28,0,2.42,.85,face(V,0,1),{bg:'#3a3a3a',fg:'#c8c0b0',wood:false});
  ragPile(V,3.3,1.4,.5);
  solidL(V,0,-1.1,7.0,4.0,ry,y0+5); solidL(V,0,1.95,2.5,2.3,ry,y0+1);
  DUNMERE.pos.vaults=V.world(0,0,3.6).setY(y0);
  spot('vaults',DUNMERE.pos.vaults,2.0,'The Dunmere Vaults',think('An iron door, half sunk under the old house. Bolted from the inside. Something hums down there.'));
}

// ======================================================================= THE SEWER GRATE (6.7)
{ const y0=hAt(SEWER.x,SEWER.z), S=new Frame(SEWER.x,y0,SEWER.z,.3);
  S.box(1.5,.02,1.5,MAT.dark,0,.012,0,0,0,0,0,false);
  for(const s of[-1,1]){ S.box(1.56,.08,.1,MAT.iron,0,.04,s*.73); S.box(.1,.08,1.56,MAT.iron,s*.73,.04,0); }
  for(let i=-3;i<=3;i++) S.box(.05,.06,1.4,MAT.iron,i*.18,.04,0); S.box(1.4,.06,.05,MAT.iron,0,.045,0);
  SMOKERS.push({x:SEWER.x,y:y0+.2,z:SEWER.z,t:.2}); DUNMERE.pos.sewer=V3(SEWER.x,y0,SEWER.z);
  spot('sewer',DUNMERE.pos.sewer,1.8,'The sewer grate',think('Locked from below. For now.'));
}

// ======================================================================= THE LAND OFFICE (Master Quill, High Street) : a counter window, no inside
{ const y0=hAt(LANDOFFICE.x,LANDOFFICE.z), L=new Frame(LANDOFFICE.x,y0,LANDOFFICE.z,LANDOFFICE.ry), ry=LANDOFFICE.ry;
  const B=L.sub(-1,0,0,0);   // 7 deep (x) by 5 wide (z), the narrow gable on the street (+x)
  B.box(3.75,3.6,5,MAT.plaster,-1.625,1.8,0,1.6);   // the closed back part
  B.box(.25,3.6,.7,MAT.plaster,3.5,1.8,-2.15,1.6); B.box(.25,3.6,1.9,MAT.plaster,3.5,1.8,1.55,1.6); B.box(.25,.95,2.4,MAT.plaster,3.5,.475,-.6,1.6); B.box(.25,1.2,2.4,MAT.plaster,3.5,3.0,-.6,1.6);
  for(const s of[-1,1]) B.box(3.6,3.6,.2,MAT.plaster,1.85,1.8,s*2.4,1.6);
  for(const [z,w] of [[-2.45,.2],[-1.8,.15],[.6,.15],[2.45,.2]]) B.box(.3,3.7,w,MAT.beam,3.66,1.85,z); B.box(.3,.2,5.1,MAT.beam,3.66,3.6,0); B.box(.3,.16,5.1,MAT.beam,3.66,.95,0);
  // inside the counter window : registers up to the ceiling, the green lamp, the bell, the ledger, the city map with pins
  B.box(3.4,.06,4.6,MAT.plank,1.9,.03,0,1); B.box(3.4,.1,4.6,MAT.plankD,1.9,3.5,0,1);
  for(let r=0;r<6;r++){ const y=.3+r*.55; B.box(.4,.04,4.4,MAT.plankD,.45,y,0);
    for(let z=-2.1;z<2.1;){ const w=dR(.07,.13); B.box(.28,dR(.3,.44),w,MC(dPick([0x3a2414,0x5a1a14,0x2a3a24,0x1a1a1e,0x6a4a24,0x4a3a2a])),.45,y+.2,z+w/2); z+=w+.012; } }
  B.box(.7,.1,2.4,MAT.plank,3.1,.95,-.6,1); B.box(.06,.85,2.4,MAT.plankD,3.4,.47,-.6);
  B.cyl(.07,.09,.05,BRASS,3.0,1.03,-1.5,8); B.box(.02,.3,.02,BRASS,3.0,1.2,-1.5); B.box(.16,.1,.3,glowMat(0x0a3a1a,0x3aff7a,1.6),3.0,1.38,-1.5,0,0,0,0,false);
  { const w=B.world(3.1,1.3,-1.5); lightSrc(w.x,w.y,w.z,0x4aff8a,9,0); }
  B.geo(coneGeo(.06,.07,8),BRASS,3.15,1.04,.15); B.box(.4,.03,.3,MC(0xe8e0d0),3.0,1.015,-.5); B.box(.01,.01,.22,MC(0x1a1a1a),3.05,1.04,-.4,0,0,0,.6);
  B.geo(new THREE.PlaneGeometry(1.6,1.1),MAPM,1.9,2.3,-2.28,0,0,0,1,1,1,false);
  // upper floor (High Street windows may be lit : only the Low stays dark), slate roof, the sign
  const U=B.sub(.15,3.6,0,0); U.box(7.0,2.8,5.4,MAT.plaster,0,1.4,0,1.6); for(const z of[-1.4,1.4]){ U.box(.06,1.0,.7,MAT.winLit,3.51,1.5,z,0,0,0,0,false); U.box(.14,.08,.9,MAT.beam,3.52,.96,z); }
  for(const z of[-2.6,0,2.6]) U.box(.12,2.8,.16,MAT.beam,3.52,1.4,z); gableRoof(U,7.0,5.4,2.8,.78,MAT.slate,.4); for(const s of[-1,1]) U.geo(gableGeo(5.4,Math.tan(.78)*2.7),MAT.plaster,s*3.5,2.8,0,0,s*Math.PI/2,0);
  putSign(B,'LAND OFFICE · MASTER QUILL',3.6,.45,3.84,3.95,0,face(B,1,0),{bg:'#1e2a22',fg:'#e8d8b0'});
  lamp(B,3.82,2.6,2.25,true,Math.PI/2,.2);
  B.box(.06,2.05,.95,MAT.dark,3.64,1.03,1.55); B.box(.08,.08,.08,BRASS,3.7,1.0,1.2);
  solidL(B,.3,0,7.5,5.3,ry,y0+9); DUNMERE.pos.landCounter=B.world(4.5,0,-.6).setY(y0);
  { const p=B.world(2.35,0,-.6); npc('quill','Master Quill',LOOKS.quill,p.x,p.z,face(B,1,0),'Land, lots, roofs. Everything in Dunmere has a page in my books. Yours is still blank.',{solid:false,talkAt:DUNMERE.pos.landCounter,r:2.2}); }
}

// ======================================================================= THE CRIERS' PLATFORM (Market Square)
{ const y0=hAt(PLAZA.x,PLAZA.z), C=new Frame(PLAZA.x,y0,PLAZA.z,0);
  C.box(5,.15,4,MAT.plank,0,1.03,0,1); for(const s of[-1,1]){ C.box(5,1.0,.06,MAT.plankD,0,.5,s*2,1); C.box(.06,1.0,4,MAT.plankD,s*2.5,.5,0,1); }
  for(const sx of[-1,1]) for(const sz of[-1,1]) C.box(.2,1.1,.2,MAT.beam,sx*2.45,.55,sz*1.95);
  C.box(1.6,.37,.42,MAT.plank,0,.185,2.62,1); C.box(1.6,.74,.42,MAT.plank,0,.37,2.2,1);
  for(const [x,z] of [[-2.4,-1.9],[2.4,-1.9],[-2.4,1.9],[2.4,1.9],[-.9,1.9],[.9,1.9],[0,-1.9],[-2.4,0],[2.4,0]]) C.box(.08,.95,.08,MAT.beam,x,1.58,z);
  C.box(4.9,.07,.07,MAT.beam,0,2.05,-1.9); for(const s of[-1,1]){ C.box(.07,.07,3.9,MAT.beam,s*2.4,2.05,0); C.box(1.5,.07,.07,MAT.beam,s*1.65,2.05,1.9); }
  // two grey banners of the King on poles (not the old lord's red)
  for(const s of[-1,1]){ C.cyl(.07,.09,6,MAT.beam,s*2.65,3,-2.3,6); C.box(1.3,.05,.05,MAT.iron,s*2.65,5.65,-2.25); C.cone(.09,.2,BRASS,s*2.65,6.1,-2.3,6);
    C.geo(new THREE.PlaneGeometry(1.2,2.6),KINGBAN,s*2.65,4.3,-2.22,0,0,0,1,1,1,false); }
  // proclamations pinned on the front
  for(const x of[-1.7,1.7]){ const m=new THREE.Mesh(new THREE.PlaneGeometry(.42,.52),POSTER); m.position.copy(C.world(x,.55,2.04)); m.rotation.y=dR(-.05,.05); scene.add(m); }
  addSolid(PLAZA.x,PLAZA.z+.42,5.3,4.95,0,y0+1.1); for(const s of[-1,1]) addSolid(PLAZA.x+s*2.65,PLAZA.z-2.3,.3,.3);
  DUNMERE.pos.platform=C.world(0,1.1,0);
  { const p=C.world(0,0,.9); const c=npc('crier',"King's crier",LOOKS.crier,p.x,p.z,0,'By order of the King: curfew at ten. Fabric sold after dark is contraband.',{y:y0+1.1,solid:false,talkAt:C.world(0,0,3.3).setY(y0),r:3.0});
    const sc=new THREE.Group(), roll=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.32,6),MC(0xd8ccb0)); roll.rotation.z=Math.PI/2; sc.add(roll); inHand(c,sc); }
}

// ======================================================================= THE LOW AT NIGHT (section 20) : no yellow windows, no screens
{ // every candle-lit window of the Low (z > 66) becomes a dark one
  let moved=0; const box=new THREE.Box3(), c=new THREE.Vector3();
  for(const b of [...SB.values()]){ if(b.mat!==MAT.winLit) continue; const keep=[];
    for(const g of b.geos){ box.setFromBufferAttribute(g.attributes.position); box.getCenter(c);
      if(c.z>66&&c.x<=88&&c.x>-130){ const g2=g.clone(); g2.translate(-c.x,-c.y,-c.z); sPush(g2,MAT.winDark,new THREE.Matrix4().makeTranslation(c.x,c.y,c.z),b.shadow); moved++; } else keep.push(g); }
    b.geos=keep; }
  for(const [k,b] of [...SB.entries()]) if(!b.geos.length) SB.delete(k);
  DUNMERE.lowWindows=moved;
  // the little screens on the shacks become paper proclamations, and their blue lights go
  for(const sc of SCREENS){ scene.remove(sc); const m=new THREE.Mesh(new THREE.PlaneGeometry(.5,.62),POSTER); m.position.copy(sc.position); m.rotation.y=sc.rotation.y+dR(-.06,.06); scene.add(m); }
  DUNMERE.posters=SCREENS.length; SCREENS.length=0;
  for(let i=LIGHT_SRC.length-1;i>=0;i--){ const s=LIGHT_SRC[i]; if(s.power===10&&s.flicker===3&&s.color.getHex()===0x4ab8ff) LIGHT_SRC.splice(i,1); }
}

// ======================================================================= BLACKSTRAND BEACH : the boardwalk, the old dock, boats, nets ; street signs
{ // boardwalk along the shore path, from (-60,118) to (30,116) : rotten slats, posts, about one segment in ten missing
  const pts=[[-60,118],[-30,114],[-3,110],[30,116]]; let post=0;
  for(let i=0;i<pts.length-1;i++){ const [ax,az]=pts[i], [bx,bz]=pts[i+1], len=Math.hypot(bx-ax,bz-az), n=Math.floor(len/2), ry=Math.atan2(bx-ax,bz-az);
    for(let k=0;k<n;k++){ const t=(k+.5)/n, x=ax+(bx-ax)*t, z=az+(bz-az)*t; post++; if(dr()<.1) continue; const y=hAt(x,z), f=new Frame(x,y,z,ry);
      for(const s of[-.7,.7]){ const w=f.world(s,0,0); f.box(.1,.08,2.0,MAT.beam,s,hAt(w.x,w.z)-y+.02,0); }
      for(let j=0;j<5;j++){ if(dr()<.08) continue; const lz=-.8+j*.4, w=f.world(0,0,lz); f.box(1.7,.05,.3,dr()<.3?MAT.plankD:MAT.plankG,0,hAt(w.x,w.z)-y+.08,lz,1,0,0,dR(-.04,.04)); }
      if(post%2===0){ const s=post%4?1:-1, w=f.world(s*1.0,0,0); f.cyl(.07,.08,.75,MAT.beam,s*1.0,hAt(w.x,w.z)-y+.3,0,6); } } }
  // the old dock : piles, a rotten deck with holes and one broken span, two lanterns and a rope coil at the head
  const D=new Frame(-24,0,126,0), dy=1.55, z1=26;
  for(let z=-.4;z<z1;z+=.36){ if(z>13.4&&z<15.2) continue; if(dr()<.13) continue; D.box(3.0,.06,.28,dr()<.35?MAT.plankD:MAT.plankG,dR(-.06,.06),dy+dR(-.03,.02),z,1,dR(-.03,.03),0,dR(-.05,.05)); }
  for(const x of[-1.2,0,1.2]){ D.box(.14,.18,13.6,MAT.beam,x,dy-.12,6.4); D.box(.14,.18,10.6,MAT.beam,x,dy-.12,20.6); }
  D.box(.14,.18,2.4,MAT.beam,1.2,dy-.55,14.3,0,.35,0,0);
  for(let z=0;z<=z1;z+=3) for(const x of[-1.45,1.45]){ const g=hAt(-24+x,126+z), h=dy+.25-g; if(h<.2) continue; D.cyl(.16,.19,h,MAT.beam,x,g+h/2,z,7); }
  for(const x of[-1.3,1.3]){ D.cyl(.06,.07,1.6,MAT.beam,x,dy+.8,25.6,6); lamp(D,x,dy+1.55,25.6,true,x<0?-Math.PI/2:Math.PI/2,.2); }
  for(const y of[.07,.17]) D.geo(G('dmcoil2',()=>new THREE.TorusGeometry(.28,.06,5,12)),MAT.rope,.6,dy+y,24.6,Math.PI/2,0,0);
  for(const x of[-1.2,1.2]) D.cyl(.12,.14,.4,MAT.iron,x,dy+.2,22,8);
  addSolid(-24,125.4,3.4,1.0,0,dy); DUNMERE.pos.dockRoot=V3(-24,hAt(-24,124.4),124.4);
  spot('dock',DUNMERE.pos.dockRoot,2.2,'The old dock',think('Rotten through. Nobody sails from Dunmere any more.'));
  // three rotten boats : two half sunk, one on the sand
  const hull=G('dmhull',()=>{ const g=new THREE.CylinderGeometry(.75,.75,4.2,10,1,true,Math.PI/2,Math.PI); g.rotateX(-Math.PI/2); g.scale(1,.7,1); return g; });
  const boat=(x,y,z,ry,rx,rz,beached)=>{ const f=new Frame(x,y,z,ry); f.geo(hull,HULL,0,0,0,rx,0,rz);
    for(let k=-1;k<=1;k++) f.box(1.3,.06,.18,MAT.plankD,0,-.12,k*1.2,0,rx,0,rz); for(const s of[-1,1]) f.box(.05,.06,4.1,MAT.beam,s*.72,0,0,0,rx,0,rz);
    if(beached){ f.box(.08,1.4,.08,MAT.beam,0,.5,-.4,0,rx,0,rz+.2); addSolid(x,z,1.6,4.3,ry); } };
  boat(-41,-.05,145,.6,-.12,.35,false); boat(-12,-.1,146,-.4,.1,-.3,false); boat(-42,hAt(-42,126)+.32,126,1.2,.05,.42,true);
  // nets drying on posts
  const np=[[-58,121],[-61,122.5],[-64,124]];
  for(const [x,z] of np){ new Frame(x,hAt(x,z),z,0).cyl(.07,.08,2.2,MAT.beam,0,1.1,0,6); addSolid(x,z,.3,.3); }
  for(let i=0;i<np.length-1;i++){ const [ax,az]=np[i], [bx,bz]=np[i+1], mx=(ax+bx)/2, mz=(az+bz)/2, l=Math.hypot(bx-ax,bz-az), f=new Frame(mx,hAt(mx,mz),mz,Math.atan2(-(bz-az),bx-ax));
    f.geo(new THREE.PlaneGeometry(l,1.5),NETM,0,1.15,0,0,0,0,1,1,1,false); for(let k=0;k<3;k++) f.geo(G('dmfloat',()=>new THREE.SphereGeometry(.07,6,4)),MC(0xc8a060),-l/2+(k+.5)*l/3,1.92,.03); }
  // street names (5.6 names) on posts, the board across the nearest road
  const street=(text,x,z)=>{ for(let k=0;k<8;k++){ [x,z]=offRoad(x,z,1.0); if(!solidAt(x,z,.6)) break; x+=Math.cos(k*2.1)*1.5; z+=Math.sin(k*2.1)*1.5; }
    const y=hAt(x,z), n=roadNear(x,z), dir=n.p?Math.atan2(n.p.x-x,n.p.z-z):0, f=new Frame(x,y,z,dir);
    f.cyl(.07,.08,2.6,MAT.beam,0,1.3,0,6); f.box(1.6,.34,.06,MAT.plankD,0,2.3,0); putSign(f,text,1.5,.3,0,2.3,.035,dir,{bg:'#2a1c12',fg:'#e8d8b0'}); putSign(f,text,1.5,.3,0,2.3,-.035,dir+Math.PI,{bg:'#2a1c12',fg:'#e8d8b0'}); addSolid(x,z,.3,.3); };
  for(const [t,x,z] of [['MUDLARK LANE',-10,92],["TANNERS' ROW",24,90],['ASHPIT ALLEY',-30,98],['BELLFOUNDER STREET',12,30],["WEAVERS' CLOSE",-14,52],['CROWN TERRACE',10,-70]]) street(t,x,z);
}

// ======================================================================= THINGS THAT MOVE : gulls over the dock, delivery drones over the square
{ const gm=new THREE.MeshLambertMaterial({color:0xd8d4cc,side:THREE.DoubleSide});
  const wg=new THREE.PlaneGeometry(.55,.16).rotateX(-Math.PI/2); wg.translate(.27,0,0);
  for(let i=0;i<4;i++){ const g=new THREE.Group(), l=new THREE.Mesh(wg,gm), r=new THREE.Mesh(wg,gm); r.scale.x=-1; g.add(l,r,new THREE.Mesh(new THREE.BoxGeometry(.08,.07,.3),gm)); scene.add(g);
    DUNMERE.gulls.push({g,l,r,rad:dR(15,25),y:dR(12,18),w:dR(.22,.38)*(i%2?1:-1),a:dR(0,6.3),ph:dR(0,6)}); }
  const body=MC(0x2a2a2e), rot=MC(0x111114), red=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff2a1a).multiplyScalar(3)}), grn=new THREE.MeshBasicMaterial({color:new THREE.Color(0x2aff5a).multiplyScalar(3)});
  for(let i=0;i<2;i++){ const g=new THREE.Group(); const add=(geo,m,x,y,z,ry=0)=>{ const o=new THREE.Mesh(geo,m); o.position.set(x,y,z); o.rotation.y=ry; g.add(o); return o; };
    add(new THREE.BoxGeometry(.45,.1,.45),body,0,0,0); for(const a of[Math.PI/4,-Math.PI/4]) add(new THREE.BoxGeometry(1.0,.04,.06),body,0,.02,0,a);
    const props=[]; for(const [x,z] of [[.35,.35],[-.35,.35],[.35,-.35],[-.35,-.35]]) props.push(add(new THREE.BoxGeometry(.34,.01,.04),rot,x,.07,z));
    add(new THREE.BoxGeometry(.01,.3,.01),rot,0,-.2,0); add(new THREE.BoxGeometry(.3,.24,.3),cloth(0x6a5a3a),0,-.45,0);
    const lr=add(new THREE.BoxGeometry(.06,.05,.06),red,-.25,-.04,0), lg=add(new THREE.BoxGeometry(.06,.05,.06),grn,.25,-.04,0); scene.add(g);
    DUNMERE.drones.push({g,props,lr,lg,ph:i*Math.PI+dR(0,.4),y:15+i*2}); }
}

// ======================================================================= EVERY FRAME (people idle and turn to you, roof cutaway, sparks, neon, gulls, drones)
let lookWas=null, sparkT=1; const plazaY=hAt(PLAZA.x,PLAZA.z);
DUNMERE.tick=(dt,t)=>{ if(!dt) return; const cp=camera.position, pp=player.pos;
  const lk=!!LOOK.on;   // the PS2 look : round shadows under people, no shadow map for them
  if(lk!==lookWas){ lookWas=lk; for(const n of DUNMERE.list){ n.g.traverse(o=>{ if(o.isMesh&&!o.userData.blob) o.castShadow=!lk; }); n.blob.visible=false; } }   // (the round shadow is drawn by 12_look.js lookActors now)
  for(const n of DUNMERE.list){ if(n.off) continue; const g=n.g, d=dxz(g.position,cp); g.visible=d<90; if(!g.visible) continue;
    const talking=!!(UI.dlg&&UI.dlg.who===n.name), near=dxz(g.position,pp)<3.4;
    const want=talking||near?Math.atan2(pp.x-g.position.x,pp.z-g.position.z):n.h0; n.h+=angDiff(want,n.h)*Math.min(1,dt*4); g.rotation.y=n.h;
    g.userData.talk=talking; if(g.userData.hum) setLOD(g,d>24&&!cam.cine); animFolk(g,0,dt,t); }
  for(const r of DUNMERE.roofs){ const dx=pp.x-r.fr.m.elements[12], dz=pp.z-r.fr.m.elements[14], c=Math.cos(r.ry), s=Math.sin(r.ry);
    r.g.visible=!(Math.abs(dx*c-dz*s)<r.hw&&Math.abs(dx*s+dz*c)<r.hd); }
  const ch=DUNMERE.pos.forgeChimney; if(dxz(ch,cp)<80&&(sparkT-=dt)<=0){ sparkT=dR(1,2); sparks(ch,10,0xff8a3a,3); if(dr()<.5) sparks(DUNMERE.pos.forgeFire,6,0xffa040,2); }
  const ne=DUNMERE.neon; if(ne.off>0) ne.off-=dt; else if(dr()<dt*.25) ne.off=dR(.05,.25); { const on=ne.off>0?.15:1; ne.mat.emissiveIntensity=ne.k*on; ne.src.power=9*on; }
  if(Math.hypot(cp.x+20,cp.z-135)<260) for(const q of DUNMERE.gulls){ q.a+=q.w*dt; const x=-20+Math.cos(q.a)*q.rad, z=135+Math.sin(q.a)*q.rad;
    q.g.position.set(x,q.y+Math.sin(t*.6+q.ph)*.8,z); q.g.rotation.y=Math.atan2(-Math.sin(q.a)*q.w,Math.cos(q.a)*q.w);
    const f=Math.sin(t*.9+q.ph)>.3?.15:.25+.35*Math.sin(t*8+q.ph); q.l.rotation.z=f; q.r.rotation.z=-f; }
  if(dxz(PLAZA,cp)<220) for(const q of DUNMERE.drones){ const a=t*.16+q.ph, x=PLAZA.x+Math.sin(a)*18, z=PLAZA.z+Math.sin(2*a)*8;
    q.g.position.set(x,plazaY+q.y+Math.sin(t*.7+q.ph)*.8,z); q.g.rotation.y=Math.atan2(Math.cos(a)*18,Math.cos(2*a)*16); q.g.rotation.z=Math.sin(t*1.3+q.ph)*.05;
    for(const p of q.props) p.rotation.y+=dt*40; const bl=Math.sin(t*6+q.ph)>.6; q.lr.visible=bl; q.lg.visible=!bl; } };
// hooked on a function the loop calls once a frame (09_main.js : updateEmitters(raw,focus)) : no edit to the shared files
{ const _ue=updateEmitters; updateEmitters=function(dt,focus){ DUNMERE.tick(dt,GAME.t); return _ue(dt,focus); }; }

}

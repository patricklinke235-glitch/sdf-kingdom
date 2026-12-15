// ===================== 18f THE ADDITIONS (6.3) : bought at the Land Office (18d), they stand in Thornhollow's yard the moment the deed is signed.
// Workshop (2 more machines), the Chapel (walk-in, renovated piece by piece : 24 pieces, the member cap and the trust come from them),
// Crew Quarters (just to look good), the Armory (5 mannequins), the Sanctuary (a pen), the Banner Tower (+20 % interested people, for step 6).
// Layout in the cottage's frame (door at local +z) : workshop on the left wall, chapel on the right, crew and armory behind, pen front left, tower front right.
const ADD={};
const adHas=id=>!!S.st.adds[id];
function bldRecruitBonusPct(){ return adHas('tower')?20:0; }   // for step 6 : the recruiters' finds
// a building of the yard : a group in the cottage's frame, its solids (off until it is bought), its interactions (only once it is bought)
function adPlace(id,lx,lz,w,d){ const p=thW(lx,0,lz), y=hAt(p.x,p.z), g=new THREE.Group(); g.position.set(p.x,y,p.z); g.rotation.y=THC.T.ry; g.visible=false; scene.add(g);
  const A={id,g,y,lx,lz,w,d,solids:[],at:(x,z)=>thW(lx+x,0,lz+z)}; ADD[id]=A; return A; }
function adSolid(A,x,z,w,d,h=3){ const p=A.at(x,z); const s=addSolid(p.x,p.z,w,d,THC.T.ry,A.y+h); setSolid(s,false); A.solids.push(s); return s; }
function adAct(A,x,z,label,act,r=1.8){ const p=A.at(x,z); return addInteract({pos:V3(p.x,A.y,p.z),r,label:()=>label,when:()=>adHas(A.id),act}); }
const AD_WOOD=wmat(plankTex(0x5a4430,'ad'),1,1), AD_GREY=wmat(plankTex(0x6a625a,'adg'),1,1), AD_STONE=MAT.stone;
// a sloped roof : two slabs meeting at the ridge (along local z)
function adRoof(g,w,d,h,pitch,mat){ const s=Math.hypot(w/2,pitch); for(const k of[-1,1]){ const m=tbox(g,s+.25,.12,d+.5,mat,k*w/4,h+pitch/2,0); m.rotation.z=-k*Math.atan2(pitch,w/2); } }
// ---------- the Workshop : a lean-to on the left wall, two more machines
{ const A=adPlace('workshop',-THC.W/2-1.75,-.3,3.4,5.2), g=A.g;
  for(const [x,z] of[[-1.6,-2.5],[-1.6,2.5]]) tcyl(g,.09,.11,2.4,MAT.beam,x,1.2,z,6);
  { const r=tbox(g,3.8,.1,5.6,MAT.shingle,0,2.55,0); r.rotation.z=.32; }
  tbox(g,3.2,.08,5,AD_GREY,0,.05,0);
  for(const z of[-1.2,1.2]){ const mg=new THREE.Group(); mg.position.set(-.3,0,z); g.add(mg);
    for(const s of[-1,1]) tbox(mg,.06,.7,.5,MAT.iron,s*.45,.35,0); tbox(mg,1.05,.05,.55,AD_WOOD,0,.73,0); tbox(mg,.44,.12,.16,MAT.iron,0,.82,0); tbox(mg,.08,.24,.14,MAT.iron,-.2,.94,0); tbox(mg,.4,.08,.13,MAT.iron,-.02,1.08,0);
    adAct(A,-.3,z,'Sew at the workshop machine',()=>openSew(),1.5); }
  tbox(g,.5,.9,.5,AD_WOOD,1.1,.45,-2.1); tbox(g,.4,.3,.4,MC(0x6a3040),1.1,1.05,-2.1);   // a crate of rolls
  adSolid(A,-1.6,0,.3,5.2,2.5); }
// ---------- the Chapel : walk-in, its pieces appear as you buy them
const CHAP={W:5.4,D:8,H:3.2};
const CHP=[];   // CHP[i] : the meshes of piece i (BLD.chapel_pieces order)
{ const A=adPlace('chapel',7.7,-1,CHAP.W,CHAP.D), g=A.g, W=CHAP.W, D=CHAP.D, H=CHAP.H, F=.18;
  tbox(g,W+.3,F,D+.3,AD_STONE,0,F/2,0); tbox(g,W-.2,.04,D-.2,AD_GREY,0,F+.02,0);
  const wall=(w,h,d,x,y,z)=>tbox(g,w,h,d,AD_WOOD,x,y,z);
  wall(.2,H,D,-W/2,H/2,0); wall(.2,H,D,W/2,H/2,0); wall(W,H,.2,0,H/2,-D/2);
  wall(W/2-.7,H,.2,-(W/4+.35),H/2,D/2); wall(W/2-.7,H,.2,W/4+.35,H/2,D/2); wall(1.4,H-2.3,.2,0,2.3+(H-2.3)/2,D/2);
  { const tri=new THREE.Shape([new THREE.Vector2(-W/2,0),new THREE.Vector2(W/2,0),new THREE.Vector2(0,1.6)]); for(const z of[-D/2,D/2]){ const m=new THREE.Mesh(new THREE.ShapeGeometry(tri),AD_WOOD); m.position.set(0,H,z); g.add(m); const b=m.clone(); b.rotation.y=Math.PI; g.add(b); } }
  adRoof(g,W,D,H,1.6,MAT.shingle);
  // the little steeple at the back
  tbox(g,1.2,2,1.2,AD_WOOD,0,H+1.6+1,-D/2+.8); { const c=new THREE.Mesh(new THREE.ConeGeometry(.95,1.8,4),MAT.shingle); c.position.set(0,H+1.6+2.9,-D/2+.8); c.rotation.y=Math.PI/4; g.add(c); }
  // the old windows (side walls), dark until the stained glass
  const glass=[]; for(const s of[-1,1]) for(const z of[-2,1]){ glass.push(tbox(g,.06,1.1,.7,MAT.winDark,s*(W/2+.02),1.9,z,0,0,0,false)); }
  // ---------- the 24 pieces
  const P=(i,...m)=>{ CHP[i]=(CHP[i]||[]).concat(m); m.forEach(x=>x.visible=false); };
  const pew=(x,z,c)=>{ const pg=new THREE.Group(); pg.position.set(x,F,z); g.add(pg); tbox(pg,1.7,.08,.45,MC(c),0,.45,0); tbox(pg,1.7,.5,.07,MC(c),0,.7,-.22); for(const s of[-1,1]) tbox(pg,.07,.45,.4,MC(c),s*.8,.22,0); return pg; };
  [[-1.25,1.6,0x5a4430],[1.25,1.6,0x6a5040],[-1.25,.2,0x4a3a2a],[1.25,.2,0x705848]].forEach((a,i)=>P(i,pew(...a)));
  { const st=new THREE.Group(); st.position.set(1.9,F,2.9); g.add(st); tcyl(st,.18,.2,.06,AD_WOOD,0,.5,0,8); for(let k=0;k<3;k++){ const l=tcyl(st,.03,.03,.5,AD_WOOD,Math.cos(k*2.1)*.13,.25,Math.sin(k*2.1)*.13,5); } P(4,st); }
  P(5,tbox(g,3.2,.22,1.6,MC(0x7a6a50),0,F+.11,-D/2+1.6));                                   // the pallet stage
  P(6,tbox(g,W-.6,.4,2,AD_WOOD,0,F+.2,-D/2+1.4));                                            // the real wooden stage
  { const cg=new THREE.Group(); g.add(cg); for(let k=0;k<7;k++){ tcyl(cg,.03,.03,.22,MC(0xe8e0c8),-1.5+k*.5,F+.55,-D/2+.35,6); } tbox(cg,3.6,.5,.25,AD_WOOD,0,F+.25,-D/2+.3); P(7,cg); }
  const lantL=[]; { const lg=new THREE.Group(); g.add(lg); for(const s of[-1,1]) for(const z of[-1.5,1.8]){ tbox(lg,.2,.28,.2,glowMat(0x3a2408,0xffb050,2),s*(W/2-.25),2.2,z); } P(8,lg); }
  P(9,...glass.map(m=>{ const c=m.clone(); c.material=glowMat(0x302040,0x8a50ff,1.2); c.position.x*=1.002; g.add(c); return c; }));
  { const hg=new THREE.Group(); g.add(hg); const ring=new THREE.Mesh(new THREE.TorusGeometry(.6,.04,6,18),MAT.iron); ring.rotation.x=Math.PI/2; ring.position.set(0,H-.4,.4); hg.add(ring);
    for(let k=0;k<8;k++) tbox(hg,.06,.12,.06,glowMat(0x3a2408,0xffd080,2.4),Math.cos(k*.785)*.6,H-.3,.4+Math.sin(k*.785)*.6); tbox(hg,.02,.5,.02,MAT.iron,0,H-.05,.4); P(10,hg); }
  { const lc=new THREE.Group(); lc.position.set(-1.6,F+.4,-D/2+1.9); g.add(lc); tbox(lc,.12,1.1,.12,AD_WOOD,0,.55,0); const t=tbox(lc,.5,.06,.4,AD_WOOD,0,1.12,0); t.rotation.x=.35; tbox(lc,.36,.03,.28,MC(0xe8e0c8),0,1.16,0,0,.35); P(11,lc); }
  P(12,tbox(g,1.4,.02,D-3.4,MC(0x6a1a2a),0,F+.03,.9,0,0,0,false));
  { const bt=bannerTex(true); [[-W/2+.12,-2.6],[W/2-.12,-2.6],[-W/2+.12,.4],[W/2-.12,.4]].forEach(([x,z],i)=>{ const b=new THREE.Mesh(new THREE.PlaneGeometry(.55,1.35),new THREE.MeshLambertMaterial({map:bt.map,transparent:true,side:THREE.DoubleSide}));
    b.position.set(x,2.05,z); b.rotation.y=x<0?Math.PI/2:-Math.PI/2; g.add(b); P(13+i,b); }); }
  { const dg=new THREE.Group(); g.add(dg); for(const s of[-1,1]){ const d=tbox(dg,.66,2.2,.08,MC(0x4a2a1a),s*1.05,1.1+F,D/2+.12); d.rotation.y=s*1.1; d.position.x=s*1.25; d.position.z=D/2+.42; } P(17,dg); }
  { const bell=new THREE.Mesh(new THREE.CylinderGeometry(.18,.38,.5,12,1,true),THC_BRASS.clone()); bell.position.set(0,H+1.6+1.1,-D/2+.8); bell.material.side=THREE.DoubleSide; g.add(bell);
    const op=tbox(g,1.24,.7,1.24,MC(0x14101a),0,H+1.6+1.1,-D/2+.8,0,0,0,false); op.scale.set(1,1,.5); P(18,bell); }
  P(19,tbox(g,.07,1.3,2.2,MAT.winLit,-W/2-.03,1.8,2.5,0,0,0,false));
  { const ng=new THREE.Group(); g.add(ng); for(const s of[-1,1]) for(const z of[-2.6,-.4,1.8]) tcyl(ng,.13,.15,H,AD_STONE,s*(W/2-.5),F+H/2,z,8); P(20,ng); }
  { const rl=new THREE.Group(); g.add(rl); tbox(rl,W-.4,.12,1.2,AD_WOOD,0,2.35,D/2-.8); for(let k=0;k<9;k++) tbox(rl,.05,.5,.05,AD_WOOD,-W/2+.5+k*.55,2.65,D/2-1.38); tbox(rl,W-.4,.05,.05,AD_WOOD,0,2.9,D/2-1.38); P(21,rl); }
  { const al=new THREE.Group(); g.add(al); tbox(al,1.6,.9,.7,AD_STONE,0,F+.6,-D/2+1.2); tbox(al,1.7,.04,.8,MC(0xe8e0d0),0,F+1.06,-D/2+1.2); tcyl(al,.06,.08,.3,THC_BRASS,0,F+1.24,-D/2+1.2,8); P(22,al); }
  { const sg=new THREE.Group(); sg.position.set(1.7,F+.4,-D/2+.9); g.add(sg); const ms=MC(0x9a948a); tbox(sg,.6,.4,.5,ms,0,.2,0); tbox(sg,.42,.85,.28,ms,0,.85,0); tcyl(sg,.14,.14,.26,ms,0,1.42,0,10); const tq=new THREE.Mesh(new THREE.ConeGeometry(.16,.3,10),ms); tq.position.y=1.68; sg.add(tq); P(23,sg); }
  CHAP.F=F; CHAP.lights=[0,1].map(k=>{ const p=A.at(0,k?1.5:-2); return lightSrc(p.x,A.y+2.2,p.z,0xffb060,0,.6); });
  // walls and doorway as solids, the floor, the room (camera stays inside, light goes down)
  { const ws=(x,z,w,d)=>adSolid(A,x,z,w,d,H+1.6); ws(0,-D/2,W+.3,.3); ws(-W/2,0,.3,D+.3); ws(W/2,0,.3,D+.3); ws(-(W/4+.35),D/2,W/2-.7,.3); ws(W/4+.35,D/2,W/2-.7,.3); }
  { const c=A.at(0,0); CHAP.room={x:c.x,z:c.z,y:A.y+F,ry:THC.T.ry,w:W-.3,d:D-.3,h:H-.1,dim:.45}; CHAP.floor={x:c.x,z:c.z,ry:THC.T.ry,w:W,d:D,y:A.y+F}; }
  adAct(A,-1.6,-D/2+2.6,'Renovate the chapel',()=>openChapel(),1.8);
  CHAP.A=A; }
let chShown=-1;
function chapelTick(){ const n=S.st.chapelPieces.length+(adHas('chapel')?100:0); if(n===chShown) return; chShown=n;
  const own=new Set(S.st.chapelPieces); CHP.forEach((ms,i)=>ms&&ms.forEach(m=>m.visible=own.has(i)));
  for(const L of CHAP.lights) L.power=adHas('chapel')?(own.has(8)?14:4)+(own.has(10)?14:0):0;
  if(adHas('chapel')&&!CHAP.floorOn){ CHAP.floorOn=true; bldFloor(CHAP.floor); ROOMS.push(CHAP.room); } }
function openChapel(){ bldOpen(()=>{ const own=new Set(S.st.chapelPieces), C=BLD.chapel; let rows='';
  BLD.chapel_pieces.forEach((p,i)=>{ const has=own.has(i), lack=bldLack(p.price,{});
    rows+=bRow(p.n,has?'In place.':lack.length?'Missing '+lack.join(', '):'',has?'IN PLACE':bldCost(p.price),has||lack.length?null:()=>{ if(!bldPay(p.price,{})) return; S.st.chapelPieces.push(i); SFX.forge(); toast(1,p.n,'The chapel looks a little less sad.'); },has?'on':''); });
  const n=own.size, next=C.pieces_per_level-n%C.pieces_per_level;
  return {title:'THE CHAPEL',sub:`${n} of ${BLD.chapel_pieces.length} pieces. Members you can keep : <b>${bldMemberCap()}</b> (every ${C.pieces_per_level} pieces : +${C.members_per_level}, ${next} more for the next). Trust of the faithful : +${bldTrustBonusPct()} %.`,
    body:`<h3>RENOVATION · PIECE BY PIECE</h3>${rows}`}; }); }
// ---------- Crew Quarters : a long bunkhouse, a lit window, a bench outside
{ const A=adPlace('crew',-3.2,-7.4,5.4,3), g=A.g, W=5.4, D=3, H=2.4;
  tbox(g,W+.2,.15,D+.2,AD_STONE,0,.07,0); tbox(g,W,H,D,AD_GREY,0,H/2+.15,0); { const rg=new THREE.Group(); rg.rotation.y=Math.PI/2; g.add(rg); adRoof(rg,D,W,H+.15,.9,MAT.shingle);
    const tri=new THREE.Shape([new THREE.Vector2(-D/2,0),new THREE.Vector2(D/2,0),new THREE.Vector2(0,.9)]); for(const x of[-W/2,W/2]){ const m=new THREE.Mesh(new THREE.ShapeGeometry(tri),AD_GREY); m.material.side=THREE.DoubleSide; m.position.set(x,H+.15,0); m.rotation.y=Math.PI/2; g.add(m); } }
  tbox(g,.9,1.9,.06,MC(0x3a2418),-1.6,1.1,D/2+.02); for(const x of[.2,1.6]) tbox(g,.7,.5,.06,MAT.winLit,x,1.5,D/2+.02,0,0,0,false);
  tbox(g,1.6,.08,.4,AD_WOOD,.9,.45,D/2+.6); for(const s of[-1,1]) tbox(g,.08,.4,.36,AD_WOOD,.9+s*.7,.22,D/2+.6);
  { const p=A.at(.9,D/2+.4); A.light=lightSrc(p.x,A.y+1.6,p.z,0xffb060,0,.4); }
  adSolid(A,0,0,W+.2,D+.2,H+1.2); adAct(A,-1.6,D/2+.6,'Crew Quarters',()=>say('',['(Bunks, a stove, socks drying on a string. Your members with no job hang around here.)']),1.6); }
// ---------- the Armory : an open shed, 5 mannequins
{ const A=adPlace('armory',3.4,-7.4,4.2,2.6), g=A.g, W=4.2, D=2.6, H=2.4;
  tbox(g,W+.2,.15,D+.2,AD_STONE,0,.07,0); tbox(g,W,H,.15,AD_WOOD,0,H/2+.15,-D/2); for(const s of[-1,1]) tbox(g,.15,H,D,AD_WOOD,s*W/2,H/2+.15,0);
  { const r=tbox(g,W+.5,.12,D+.6,MAT.shingle,0,H+.35,0); r.rotation.x=-.2; }
  for(let k=0;k<5;k++){ const x=-1.6+k*.8, mq=new THREE.Group(); mq.position.set(x,.15,-.2); g.add(mq); tcyl(mq,.03,.03,.9,MAT.iron,0,.45,0,5); tcyl(mq,.14,.18,.6,MC(0xc8b89a),0,1.2,0,8); tcyl(mq,.06,.06,.1,MC(0xc8b89a),0,1.55,0,6); const h=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),MC(0xc8b89a)); h.position.y=1.72; mq.add(h); }
  adSolid(A,0,-D/2,W,.3,H+.5); for(const s of[-1,1]) adSolid(A,s*W/2,0,.3,D,H+.5);
  adAct(A,0,D/2+.4,'The armory',()=>say('',['(Five mannequins, five empty hooks. Each one will keep a whole build : clothes, weapon, accessories.)']),1.8); }
// ---------- the Sanctuary : a fenced pen with a shelter and a trough
{ const A=adPlace('sanctuary',-7.4,6,6,5), g=A.g, W=6, D=5;
  const post=(x,z)=>{ const p=A.at(x,z); tcyl(g,.07,.08,1.1,MAT.beam,x,hAt(p.x,p.z)-A.y+.55,z,6); };
  for(let x=-W/2;x<=W/2+.01;x+=1){ post(x,-D/2); post(x,D/2); } for(let z=-D/2+1;z<D/2;z+=1){ post(-W/2,z); if(Math.abs(z)>.6) post(W/2,z); }
  for(const y of[.45,.85]){ tbox(g,W,.06,.05,MAT.beam,0,y,-D/2); tbox(g,W,.06,.05,MAT.beam,0,y,D/2); tbox(g,.05,.06,D,MAT.beam,-W/2,y,0); for(const s of[-1,1]) tbox(g,.05,.06,D/2-.6,MAT.beam,W/2,y,s*(D/4+.3)); }
  tbox(g,2.4,.08,1.8,MAT.shingle,-1.6,1.6,-1.4); for(const [x,z] of[[-2.7,-.6],[-.5,-.6]]) tcyl(g,.06,.06,1.6,MAT.beam,x,.8,z,6); tbox(g,2.4,1.5,.08,AD_GREY,-1.6,.8,-2.25);
  tbox(g,1.2,.3,.4,AD_WOOD,1.4,.15,-1.6); tbox(g,1.1,.05,.3,MC(0x3a5a6a),1.4,.31,-1.6,0,0,0,false); tbox(g,1.4,.25,1,MC(0x8a7a40),-1.6,.12,-1.4);
  for(const [x,z,w,d] of[[0,-D/2,W,.2],[0,D/2,W,.2],[-W/2,0,.2,D],[W/2,-D/4-.3,.2,D/2-.6],[W/2,D/4+.3,.2,D/2-.6]]) adSolid(A,x,z,w,d,1.2);
  adAct(A,W/2+.3,0,'The Sanctuary',()=>say('',[S.mossJoined?'(Old Moss could rest here between two weekly meetings. Your sacred creatures will live here and give you their perks.)':'(Straw, a trough, a shelter. Your sacred creatures will live here and give you their perks.)']),2); }
// ---------- the Banner Tower : wood on a stone foot, a platform, the SDF banner up high
{ const A=adPlace('tower',7,7.2,2.2,2.2), g=A.g, H=8.5;
  tbox(g,2.4,1.2,2.4,AD_STONE,0,.6,0); for(const sx of[-1,1]) for(const sz of[-1,1]) tcyl(g,.12,.14,H,MAT.beam,sx*.9,H/2,sz*.9,6);
  for(let y=2.2;y<H;y+=2.1) for(const k of[0,1]){ const b=tbox(g,2.5,.08,.08,MAT.beam,0,y,k?.9:-.9); b.rotation.z=.6; const c=tbox(g,.08,.08,2.5,MAT.beam,k?.9:-.9,y+1,0); c.rotation.x=.6; }
  tbox(g,2.6,.14,2.6,AD_WOOD,0,H,0); for(const s of[-1,1]){ tbox(g,2.6,.6,.06,AD_WOOD,0,H+.35,s*1.27); tbox(g,.06,.6,2.6,AD_WOOD,s*1.27,H+.35,0); }
  { const c=new THREE.Mesh(new THREE.ConeGeometry(1.9,1.3,4),MAT.shingle); c.position.y=H+2.2; c.rotation.y=Math.PI/4; g.add(c); for(const sx of[-1,1]) for(const sz of[-1,1]) tcyl(g,.06,.06,1.6,MAT.beam,sx*1.2,H+.8,sz*1.2,5); }
  tcyl(g,.04,.04,2.6,MAT.iron,0,H+3.9,0,5);
  const bt=bannerTex(true); A.flag=new THREE.Mesh(new THREE.PlaneGeometry(1.4,3.4),new THREE.MeshLambertMaterial({map:bt.map,transparent:true,side:THREE.DoubleSide,emissive:0x221020}));
  A.flag.position.set(0,H-1.2,1.36); g.add(A.flag); const f2=A.flag.clone(); f2.position.z=-1.36; g.add(f2);
  { const p=A.at(0,0); A.light=lightSrc(p.x,A.y+H+.6,p.z,0xff7a40,0,.7); }
  adSolid(A,0,0,2.4,2.4,H+2); adAct(A,0,1.6,'The Banner Tower',()=>say('',['(Your SDF banner, high above Blackwood. Your recruiters find 20 % more interested people.)']),2); }
// ---------- every frame : what stands follows what you bought
let adShown='';
function addsTick(){ const key=BLD.additions.map(a=>adHas(a.id)?1:0).join(''); chapelTick(); if(key===adShown) return; adShown=key;
  for(const A of Object.values(ADD)){ const on=adHas(A.id); A.g.visible=on; A.solids.forEach(s=>setSolid(s,on)); if(A.light) A.light.power=on?(A.id==='tower'?18:8):0; } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); addsTick(); }; }
{ const _zn=zoneName; zoneName=function(p){ if(CHAP.floorOn&&inRoom(CHAP.room,p,-.1)) return 'THE CHAPEL'; return _zn(p); }; }

// ===================== 18c THE DUNMERE VAULTS (6.4 item 1, 5.8) : the town cabin. The iron door half sunk under an old stone house of the Low is 04d_dunmere.js.
// Inside : a red brick cellar, 12 x 8 m, iron shelves, padlocks everywhere, one oil lamp hanging ; strong colour : the copper of the locks.
// It is underground, so it is a room of its own (a pocket, 18_buildings.js) : down the steps, 1 second of black, and you are in.
const VLT=(()=>{ const R=bldPocket('vaults',12,8,4), fr=new Frame(R.x,R.y,R.z,0); return {R,fr}; })();
{ const {R,fr}=VLT, W=R.w, D=R.d, H=R.h, brick=wmat(stoneTex(0x7a3424,'v'),1,1), copper=SM({color:0xb8682a,metalness:.7,roughness:.35});
  // the floor of worn flagstones, the brick walls, the barrel vault
  fr.box(W+1,.4,D+1,MAT.cobble,0,-.2,0,1.2);
  for(const s of[-1,1]){ fr.box(W+1,H+1,.5,brick,0,H/2,s*(D/2+.25),1.4); fr.box(.5,H+1,D+1,brick,s*(W/2+.25),H/2,0,1.4); }
  for(let i=0;i<9;i++){ const a=i/8*Math.PI, r=D/2+.3; fr.box(W+1,.5,1.0,brick,0,H-1.2+Math.sin(a)*1.6+.25,-Math.cos(a)*r*.98,1.4,a-Math.PI/2,0,0); }
  fr.box(W+1,.4,D+1,brick,0,H+.75,0,1.4);
  for(const x of[-4,0,4]) for(let i=0;i<7;i++){ const a=i/6*Math.PI; fr.box(.3,.18,.55,MAT.stone,x,H-1.2+Math.sin(a)*1.55,-Math.cos(a)*(D/2-.1),0,a-Math.PI/2,0,0); }
  // iron shelves along the long walls, with crates, sacks, padlocked boxes ; copper locks everywhere
  for(const s of[-1,1]) for(const x of[-3.6,3.4]){ for(let k=0;k<4;k++) fr.box(2.2,.05,.6,MAT.iron,x,.35+k*.75,s*(D/2-.4)); for(const dx of[-1.05,1.05]) fr.box(.05,3,.05,MAT.iron,x+dx,1.5,s*(D/2-.1));
    for(let k=0;k<3;k++){ crate(fr,x+RS(-.7,.5),.38+k*.75,s*(D/2-.42),.42,RS(-.2,.2)); fr.box(.08,.1,.04,copper,x+RS(-.5,.5),.6+k*.75,s*(D/2-.73)); } }
  for(let i=0;i<14;i++) fr.box(.06,.09,.04,copper,RS(-5.5,5.5),RS(.6,2.6),(i%2?1:-1)*(D/2-.02));
  sack(fr,-5.2,0,-2.6); sack(fr,5.2,0,2.4); crate(fr,5.1,0,-2.7,.7,.3);
  // the exit : steps up to the iron door in the short wall (local -x)
  for(let k=0;k<4;k++) fr.box(.45,.2+k*.2,1.6,MAT.stone,-W/2+.25+(3-k)*.45,(.2+k*.2)/2,0,1);
  fr.geo(archGeo(1.6,2.6),MAT.stone,-W/2+.01,1.1,0,0,Math.PI/2,0); fr.geo(archGeo(1.2,2.3),MAT.iron,-W/2+.03,1.1,0,0,Math.PI/2,0);
  // the one oil lamp hanging from the vault
  fr.box(.03,1.2,.03,MAT.iron,0,H+.2-.6,1.6); fr.box(.3,.36,.3,MAT.iron,0,H-.85,1.6); fr.box(.22,.26,.22,glowMat(0x3a2210,0xffb050,2.2),0,H-.85,1.6,0,0,0,0,false);
  { const l=lightSrc(R.x,R.y+H-1.1,R.z+1.6,0xffa040,26,1.2); l.cave=true; }
  { const l=lightSrc(R.x-W/2+1.2,R.y+2.2,R.z,0xff8a40,8,.6); l.cave=true; }
  // the solids : the walls, the shelves, the steps you cannot walk through
  for(const s of[-1,1]){ addSolid(R.x,R.z+s*(D/2+.2),W+1,.6,0,R.y+H); addSolid(R.x+s*(W/2+.2),R.z,.6,D+1,0,R.y+H);
    for(const x of[-3.6,3.4]) addSolid(R.x+x,R.z+s*(D/2-.4),2.3,.8,0,R.y+3); }
  addSolid(R.x-W/2+.9,R.z,1.6,1.8,0,R.y+.8); addSolid(R.x+5.1,R.z-2.7,.8,.8,0,R.y+.8); }
// the three things, always in the same places (6.4) : the plate in the middle, the machine against one wall, the chest against the other
const VLT_PLATE=bldPlate('vaults',V3(VLT.R.x+.6,0,VLT.R.z),VLT.R.y);
{ const {R,fr}=VLT; const m=new THREE.Group(); m.position.set(R.x+4.6,R.y,R.z+2.9); scene.add(m);
  const tb=(w,h,d,mt,x,y,z)=>{ const o=new THREE.Mesh(boxGeo(w,h,d,.8),mt); o.position.set(x,y,z); o.castShadow=true; m.add(o); };
  for(const s of[-1,1]){ tb(.5,.7,.06,MAT.iron,0,.35,s*.45); } tb(.55,.05,1.05,MAT.plank,0,.73,0); tb(.16,.12,.44,MAT.iron,0,.82,0); tb(.14,.24,.08,MAT.iron,0,.94,-.2); tb(.13,.08,.4,MAT.iron,0,1.08,-.02);
  const c=new THREE.Group(); c.position.set(R.x+4.6,R.y,R.z-2.9); scene.add(c);
  const cb=(w,h,d,mt,x,y,z)=>{ const o=new THREE.Mesh(boxGeo(w,h,d,.8),mt); o.position.set(x,y,z); o.castShadow=true; c.add(o); };
  cb(1.1,.55,.7,MAT.plankD,0,.28,0); cb(1.14,.12,.74,MAT.plank,0,.6,0); for(const x of[-.35,.35]) cb(.06,.58,.74,MAT.iron,x,.29,0); cb(.1,.12,.06,SM({color:0xb8682a,metalness:.7,roughness:.35}),0,.45,.37);
  addSolid(R.x+4.6,R.z+2.9,.7,1.2,0,R.y+1.1); addSolid(R.x+4.6,R.z-2.9,1.2,.8,0,R.y+.8); }
bldChestSpot(V3(VLT.R.x+4.6,VLT.R.y,VLT.R.z-1.9),'vaults');
bldMachineSpot(V3(VLT.R.x+4.6,VLT.R.y,VLT.R.z+1.9),'vaults');
// the doors : down from the street, up from the cellar (you come out with your back to the door, 6.6)
const VLT_OUT=(()=>{ const y0=hAt(VAULTS.x,VAULTS.z), V=new Frame(VAULTS.x,y0,VAULTS.z,VAULTS.ry); return {door:V.world(0,0,1.35),out:V.world(0,0,3.6),h:VAULTS.ry}; })();
const VLT_IN={p:V3(VLT.R.x-VLT.R.w/2+2.4,0,VLT.R.z),h:Math.PI/2};
VLT.R.dim=1; VLT.R.ry=0;
bldPlaceCabin('vaults',{pos:V3(VAULTS.x,0,VAULTS.z),plate:VLT_PLATE,pocket:VLT.R,wake:VLT_IN,inside:p=>BLDROOM.pocket===VLT.R&&inRoom(VLT.R,p)});
addInteract({pos:VLT_OUT.door,r:2.2,label:()=>bldOwned('vaults')?'Go down into the Vaults':'The Vaults door',
  act:()=>bldOwned('vaults')?bldDoorTo(VLT_IN.p,VLT_IN.h,VLT.R):say('',['(An iron door, half sunk under the house. Padlocked. A paper nailed on it : "Property of the Land Office. Enquire with Master Quill, High Street.")'])});
addInteract({pos:V3(VLT.R.x-VLT.R.w/2+1.3,VLT.R.y,VLT.R.z),r:1.8,label:()=>'Go up to the street',when:()=>BLDROOM.pocket===VLT.R,act:()=>bldDoorTo(VLT_OUT.out,VLT_OUT.h,null)});
{ const _zn=zoneName; zoneName=function(p){ if(BLDROOM.pocket===VLT.R) return 'THE DUNMERE VAULTS'; if(THC_ROOM&&inRoom(THC_ROOM,p,-.1)) return 'THORNHOLLOW COTTAGE'; return _zn(p); }; }

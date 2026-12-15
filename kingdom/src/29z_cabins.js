// ===================== 29z THE BIOME CABINS (step 7, design document 6.4 and 6.6) : the 10 cabins of the step 8 biomes, placed once their biome stands.
// This file sorts after every biome file (21 to 29b), so their anchors, materials and creatures exist. Each cabin gets what Thornhollow and the Vaults have
// (18b, 18c) : bldPlaceCabin, a teleporter plate, the shared chest, a sewing machine (P70 : you sew only at a machine), full Life in 3 s, waking up there.
// The small ones you walk straight into (6.6) : Sporewick, Stillwater Shack, Lampwick Station, Crookbough Hut, Highcairn Refuge.
// The big ones keep the outside step 8 built, and their inside is a room of its own under the chain (a pocket, like the Vaults : 1 second of black at the door) :
// Greyfell Tower, Redmourn House, Frosthold Lodge, Rustgate Depot, Skyreach Light. Numbers : data/buildings.json "biome_cabins".
const CZ=BLD.biome_cabins||{};
const CZ_IDS=['sporewick','greyfell','stillwater','lampwick','crookbough','redmourn','frosthold','rustgate','skyreach','highcairn'];
const CZ8={rooms:{},doors:{},guards:{},neon:null,banners:null};
Object.assign(S_ST_DEFAULTS,{czFeltDay:null,czAltarDay:-1,czWardens:0});
for(const k of ['czFeltDay','czAltarDay','czWardens']) if(S.st[k]===undefined) S.st[k]=JSON.parse(JSON.stringify(S_ST_DEFAULTS[k]));

// ---------- shared helpers
const czFrame=(x,y,z,ry)=>{ const f=new Frame(x,y,z,ry); f.ry0=ry; return f; };
// the highest and lowest ground under a footprint (local half sizes hw, hd), for a floor that never sinks into a slope
function czGround(x,z,ry,hw,hd){ const f=new Frame(x,0,z,ry); let mx=-1e9, mn=1e9;
  for(let a=-hw;a<=hw+.01;a+=hw/3) for(let b=-hd;b<=hd+.01;b+=hd/3){ const p=f.world(a,0,b), h=hAt(p.x,p.z); mx=Math.max(mx,h); mn=Math.min(mn,h); } return {mx,mn}; }
// walls with a door gap in the middle of the local +z wall : the solids only (the look is each cabin's own)
function czWallSolids(fr,W,D,top,door=1.4,t=.4){ const ry=fr.ry0, w=(lx,lz,a,b)=>{ const p=fr.world(lx,0,lz); addSolid(p.x,p.z,a,b,ry,top); };
  w(0,-D/2,W+t,t); for(const s of[-1,1]) w(s*W/2,0,t,D+t); const g=(W-door)/2; for(const s of[-1,1]) w(s*(door/2+g/2),D/2,g,t); }
// a room you walk into (6.6, a small place : no black screen) : the room the camera stays in, and the floor the hero walks on
function czRoom(id,fr,w,d,h,y,o={}){ const c=fr.world(0,0,0), R={x:c.x,z:c.z,ry:fr.ry0,w,d,y,h,dim:o.dim??.55,cz:id}; ROOMS.push(R);
  bldFloor({x:c.x,z:c.z,ry:fr.ry0,w:o.fw??w+.05,d:o.fd??d+.05,y,ramp:o.ramp}); CZ8.rooms[id]=R; return R; }
// the chest and the machine : the same everywhere (6.4 : "toujours aux mêmes endroits"), their front is their local +z
function czChestMesh(fr,trim){ fr.box(1.1,.55,.7,MAT.plankD,0,.28,0).box(1.14,.12,.74,MAT.plank,0,.6,0); for(const s of[-1,1]) fr.box(.06,.58,.74,MAT.iron,s*.35,.29,0); fr.box(.1,.12,.06,trim||MAT.iron,0,.45,.37); }
function czMachineMesh(fr){ for(const s of[-1,1]){ fr.box(.06,.7,.5,MAT.iron,s*.45,.35,0).box(.06,.05,.62,MAT.iron,s*.45,.03,0); }
  fr.box(1.05,.05,.55,MAT.plank,0,.73,0).box(.44,.12,.16,MAT.iron,0,.82,0).box(.08,.24,.14,MAT.iron,-.2,.94,0).box(.4,.08,.13,MAT.iron,-.02,1.08,0);
  fr.geo(G('czWheel',()=>new THREE.TorusGeometry(.2,.025,5,14)),MAT.iron,.38,.38,-.05,0,Math.PI/2,0); }
// the three things (6.4) : the plate in the middle of the floor, the chest against one wall, the machine against the other. o = {plate:[x,z], chest:[x,z,ry], mach:[x,z,ry]}
function czFurnish(id,fr,y,o){ const ry=fr.ry0, put=(a,mesh,w,d)=>{ const f=fr.sub(a[0],0,a[1],a[2]); f.ry0=ry+a[2]; mesh(f); const p=fr.world(a[0],0,a[1]); addSolid(p.x,p.z,w,d,ry+a[2],y+1.1); return f.world(0,0,.95); };
  const cp=put(o.chest,o.chestMesh||(f=>czChestMesh(f,o.trim)),1.2,.8), mp=put(o.mach,czMachineMesh,1.15,.7);
  const plate=bldPlate(id,fr.world(o.plate[0],0,o.plate[1]),y), chest=bldChestSpot(V3(cp.x,y,cp.z),id), mach=bldMachineSpot(V3(mp.x,y,mp.z),id);
  return {plate,chest,mach}; }
// a pocket (18_buildings.js) : a room dug under the chain, its own little scene. The way out is in the local -x wall, like the Vaults
function czPocket(id,W,D,H,m){ const R=bldPocket(id,W,D,H); R.dim=1; R.cz=id; const fr=czFrame(R.x,R.y,R.z,0);
  fr.box(W+1,.4,D+1,m.floor,0,-.2,0,1.2);
  for(const s of[-1,1]){ fr.box(W+1,H+1,.5,m.wall,0,H/2,s*(D/2+.25),1.4); fr.box(.5,H+1,D+1,m.wall,s*(W/2+.25),H/2,0,1.4); }
  fr.box(W+1,.4,D+1,m.roof||m.wall,0,H+.2,0,1.4);
  for(const s of[-1,1]){ addSolid(R.x,R.z+s*(D/2+.2),W+1,.6,0,R.y+H); addSolid(R.x+s*(W/2+.2),R.z,.6,D+1,0,R.y+H); }
  fr.geo(archGeo(1.5,2.5),m.door||MAT.stone,-W/2+.01,0,0,0,Math.PI/2,0); fr.geo(archGeo(1.1,2.2),MAT.dark,-W/2+.03,0,0,0,Math.PI/2,0);
  CZ8.rooms[id]=R; return {R,fr,W,D,H}; }
function czLight(x,y,z,col,pow,fl=1){ const l=lightSrc(x,y,z,col,pow,fl); l.cave=true; return l; }
// the doors of a pocket : in from the world (once it is yours), out to the world. out = {door:V3, out:V3, h} ; the locked text when it is not yours
function czPocketDoors(id,P,out,label,locked){ const R=P.R, IN={p:V3(R.x-P.W/2+2.2,0,R.z),h:Math.PI/2}, def=BLDK[id];
  const d=addInteract({pos:out.door,r:2.3,label:()=>bldOwned(id)?label:def.name,act:()=>bldOwned(id)?bldDoorTo(IN.p,IN.h,R):say('',locked)});
  const x=addInteract({pos:V3(R.x-P.W/2+1.1,R.y,R.z),r:1.8,label:()=>'Go out',when:()=>BLDROOM.pocket===R,act:()=>bldDoorTo(out.out,out.h,null)});
  CZ8.doors[id]={inI:d,outI:x,IN,out}; return IN; }
function czPlace(id,o){ const c=bldPlaceCabin(id,o); c.cz=true; return c; }
const czMine=id=>bldOwned(id);

// ======================================================================= 3 · SPOREWICK (Glimmerhollow) : a giant hollow mushroom, a round door in the stem,
// little windows in the cap. Inside : soft walls that glow, the tray where the Spore Felt grows. Strong colour : blue-green. Guardian : a Great Cap
{ const P=SPOREWICK, ry=.4, R0=4.3, H=5.2, g=czGround(P.x,P.z,ry,R0+.4,R0+.4), fy=g.mx+.12, fr=czFrame(P.x,fy,P.z,ry);
  const glow=glowMat(0x163a36,0x3ac8b0,.35), teal=GILL_M[1], felt=glowMat(0x4a2a5a,0x8a5aa8,.25), n=14, chord=2*Math.PI*R0/n;
  fr.geo(G('czSpFloor',()=>new THREE.CylinderGeometry(R0+.15,R0+.45,.9,20)),MC(0x3a2e3e),0,-.45,0);               // a soft floor of spore moss
  fr.geo(G('czSpMoss',()=>new THREE.CircleGeometry(R0-.3,20).rotateX(-Math.PI/2)),MC(0x5a4a6a),0,.012,0,0,0,0,1,1,1,false);
  for(let i=1;i<n;i++){ const a=i/n*Math.PI*2, x=Math.sin(a)*R0, z=Math.cos(a)*R0;                                       // the stem's wall, a gap for the door at local +z
    fr.box(chord+.12,H,.5,STEM_M,x,H/2,z,0,0,a,0); fr.box(chord,H-.4,.06,glow,Math.sin(a)*(R0-.28),H/2-.1,Math.cos(a)*(R0-.28),0,0,a,0,false);
    const p=fr.world(x,0,z); addSolid(p.x,p.z,chord+.1,.5,ry+a,fy+H); }
  fr.geo(G('czSpDoor',()=>new THREE.TorusGeometry(.95,.13,6,14,Math.PI)),STEM_M,0,1.45,R0+.05); for(const s of[-1,1]) fr.box(.26,1.45,.3,STEM_M,s*.95,.72,R0+.05);
  fr.geo(G('czSpCap',()=>{ const c=new THREE.SphereGeometry(7.4,18,8,0,Math.PI*2,0,Math.PI/2); c.scale(1,.55,1); return c; }),CAP_M,0,H-.35,0);
  fr.geo(G('czSpGill',()=>new THREE.RingGeometry(R0+.2,7.3,20,1).rotateX(Math.PI/2)),teal,0,H-.4,0,0,0,0,1,1,1,false);
  fr.geo(G('czSpCeil',()=>new THREE.CircleGeometry(R0+.3,18).rotateX(Math.PI/2)),glow,0,H-.05,0,0,0,0,1,1,1,false);
  for(let i=0;i<7;i++){ const a=i/7*Math.PI*2+.3; fr.box(.7,.5,.12,glowMat(0x1a3a30,0xb0fff0,1.4),Math.sin(a)*5.9,H+1.75,Math.cos(a)*5.9,0,-.55,a,0,false); }   // little windows in the cap
  // the Spore Felt tray against the back wall, and a few soft lumps
  fr.box(1.8,.42,.7,MAT.plankD,0,.21,-R0+.95).box(1.66,.06,.56,felt,0,.44,-R0+.95,0,0,0,0,false);
  for(let i=0;i<5;i++) fr.geo(G('czSpLump',()=>new THREE.SphereGeometry(.16,6,4)),felt,-.6+i*.3,.5,-R0+.95+RS(-.15,.15),0,0,0,1,.6,1,false);
  czLight(fr.world(0,3.4,0).x,fy+3.4,fr.world(0,3.4,0).z,0x3ac8b0,16,.4); { const w=fr.world(0,1,5.2); lightSrc(w.x,fy+2.6,w.z,0xa0fff0,10,.6); }
  const room=czRoom('sporewick',fr,5.3,5.3,4.6,fy,{fw:2*R0+.6,fd:2*R0+.6,ramp:{x:0,hw:1,z0:R0+.3,z1:R0+2.6},dim:.45});
  const F=czFurnish('sporewick',fr,fy,{plate:[0,0],chest:[3.05,-.8,-Math.PI/2],mach:[-3.05,-.8,Math.PI/2]});
  const tray=fr.world(0,0,-R0+1.9);
  addInteract({pos:V3(tray.x,fy,tray.z),r:1.5,label:()=>{ if(!czMine('sporewick')) return 'An empty tray of moss'; const k=czFeltReady(); return k?`Take the Spore Felt (${k})`:'The Spore Felt tray'; },
    act:()=>{ if(!czMine('sporewick')){ say('',['(A tray of grey moss. Nothing grows in it. Nobody owns it.)']); return; } czFeltTake(); }});
  czPlace('sporewick',{pos:V3(P.x,fy,P.z),plate:F.plate,wake:{p:fr.world(0,0,1.75),h:ry+Math.PI},inside:p=>inRoom(room,p,-.1)}); }
// the tray : 1 Spore Felt a game day (a night), a few days pile up at most
function czFeltReady(){ const d=wpDay(); if(S.st.czFeltDay==null) S.st.czFeltDay=d; return Math.min(CZ.felt_max??7,Math.max(0,(d-S.st.czFeltDay)*(CZ.felt_per_day??1))); }
function czFeltTake(){ const n=czFeltReady(); if(!n){ msg('Nothing yet. The felt grows a little every night.',2); return; }
  if(!bagRoomFor('sporefelt',n)){ msg('Your bag is full.',2); return; } S.mat.sporefelt=(S.mat.sporefelt||0)+n; S.st.czFeltDay=wpDay(); SFX.blip(); toast(1,`Spore Felt ×${n}`,'It grew in the tray while you were away.'); renderInv(); }

// ======================================================================= 4 · GREYFELL TOWER (The Moor) : the round ruined tower of 04b/21 (18 m, black ivy, crows).
// A low doorway in its foot ; inside (a pocket) : the bottom room, a stair going up to a shut hatch, the watch table with the Hollow Rider's map, a brazier,
// grey light through the arrow slits. Strong colour : the grey of the mist. Guardian : the Bog Brute (08_game.js)
{ const G0=GREYFELL, y=hAt(G0.x,G0.z), out=czFrame(G0.x,y,G0.z,.3);
  out.geo(archGeo(1.9,2.9),MAT.stone,0,0,5.28,0,0,0).geo(archGeo(1.3,2.4),MAT.dark,0,0,5.32,0,0,0);
  const P=czPocket('greyfell',9,9,5,{floor:MAT.cobble,wall:MAT.stone,roof:MAT.plankD}), {R,fr}=P, slit=glowMat(0x2a2e34,0xa0aab8,.8);
  for(const x of[-3,0,3]) fr.box(.25,.3,9.6,MAT.beam,x,4.75,0);
  for(const [x,z,a] of [[-1.5,-4.48,0],[1.8,4.48,0],[4.48,-1.2,Math.PI/2],[4.48,2.2,Math.PI/2]]) fr.box(.14,1.1,.04,slit,x,2.6,z,0,0,a,0,false);   // the arrow slits
  for(let i=0;i<11;i++){ const a=i/11*Math.PI*1.6+Math.PI, r=1.05; fr.box(1.1,.16,.5,MAT.stone,-2.9+Math.cos(a)*r*.5,.25+i*.42,-2.9+Math.sin(a)*r*.5,0,0,-a,0); }   // the stair, up to the shut hatch
  fr.cyl(.16,.16,4.8,MAT.stone,-2.9,2.4,-2.9,8).box(1.4,.12,1.4,MAT.plankD,-2.9,4.85,-2.9); addSolid(R.x-2.9,R.z-2.9,1.8,1.8,0,R.y+5);
  fr.box(1.6,.08,1,MAT.plank,3.6,.9,0).box(1.3,.01,.8,MC(0xd8ccb0),3.6,.95,0,0,0,0,0,false); for(const [x,z] of [[3,-.4],[4.2,-.4],[3,.4],[4.2,.4]]) fr.box(.08,.9,.08,MAT.plankD,x,.45,z);   // the watch table
  for(const [x,z] of [[3.3,-.1],[3.7,.15],[3.95,-.2]]) fr.box(.08,.012,.08,MC(0x3a8aff),x,.965,z,0,0,0,0,false);
  addSolid(R.x+3.6,R.z,1.7,1.1,0,R.y+1);
  fr.cyl(.42,.3,.7,MAT.iron,-2.6,.35,2.8,8); FIRES.push({x:R.x-2.6,y:R.y+.75,z:R.z+2.8,s:.5}); czLight(R.x-2.6,R.y+1.4,R.z+2.8,0xff8a3a,22,2); addSolid(R.x-2.6,R.z+2.8,.9,.9,0,R.y+1);   // the brazier
  czLight(R.x,R.y+3.5,R.z,0x9aa4b4,10,.3);
  const F=czFurnish('greyfell',fr,R.y,{plate:[.6,0],chest:[1.4,-4.05,0],mach:[1.4,4.05,Math.PI]});
  addInteract({pos:V3(R.x+2.6,R.y,R.z),r:1.6,label:()=>'The watch table',act:()=>say('',czMine('greyfell')?['(A map of the Moor, pinned with blue pins : the road, the bridge, the bends where the Hollow Rider passes.)','(It is yours now : at night, your map shows when he rides.)']:['(A map of the Moor under the dust, with blue pins along the road.)'])});
  addInteract({pos:V3(R.x-2.9,R.y,R.z-1.6),r:1.3,label:()=>'The stair',act:()=>say('',['(The stair goes up to a hatch, nailed shut. The two floors above are for crows, for now.)'])});
  const IN=czPocketDoors('greyfell',P,{door:out.world(0,0,6.3),out:out.world(0,0,7.6),h:.3},'Go into the tower',['(A low doorway in the foot of the tower, a rusted grille across it. A tag on the padlock : "Land Office, Dunmere".)']);
  czPlace('greyfell',{pos:V3(G0.x,y,G0.z),plate:F.plate,pocket:R,wake:IN,inside:p=>BLDROOM.pocket===R&&inRoom(R,p)}); }

// ======================================================================= 5 · STILLWATER SHACK (The Mire) : a shack on stilts in the stilts pond, a rotten plank pier,
// nets, a green lantern. Inside : 8 x 6 m, a creaking floor, water seen between the planks, a trapdoor over the pond. Guardian : The Drowned Reeve (22_mire.js)
{ const P=STILLWATER, ry=Math.PI/2, cx=P.x+9, cz=P.z, fy=MIRE_WATER+.85, fr=czFrame(cx,fy,cz,ry), W=8, D=6, wood=MAT.plankG, lamp=glowMat(0x0e2a12,0x5aff7a,2.4);
  fr.box(W+.3,.16,D+.3,wood,0,-.08,0,1.2); for(let i=0;i<5;i++) fr.box(.06,.012,D-.4,MAT.dark,-3+i*1.5,.006,.2,0,0,0,0,false);   // the floor, with gaps where the water shows
  fr.box(1.1,.02,1.1,MAT.plankD,-2.6,.012,1.7,0,0,0,0,false).box(.08,.03,1.1,MAT.iron,-2.1,.02,1.7,0,0,0,0,false);   // the trapdoor over the pond
  fr.box(W,2.6,.15,wood,0,1.3,-D/2,1); for(const s of[-1,1]) fr.box(.15,2.6,D,wood,s*W/2,1.3,0,1); for(const s of[-1,1]) fr.box((W-1.4)/2,2.6,.15,wood,s*(.7+(W-1.4)/4),1.3,D/2,1);
  fr.box(1.6,.5,.15,wood,0,2.35,D/2,1);
  { const rise=gableRoof(fr,W,D,2.6,.45,MAT.shingle,.4); for(const s of[-1,1]) fr.geo(gableGeo(D,rise),wood,s*W/2,2.6,0,0,s*Math.PI/2,0); }
  for(const [x,z] of [[-4,-3],[0,-3],[4,-3],[-4,3],[0,3],[4,3],[-4,0],[4,0]]){ const p=fr.world(x,0,z), g=Math.min(hAt(p.x,p.z),MIRE_WATER-.5), L=fy-g+.4; fr.box(.24,L,.24,MAT.beam,x,-L/2,z); }   // the stilts
  // the pier to the bank, its stilts, the slope at its end
  fr.box(1.8,.12,12,MAT.plankD,0,-.06,9,1); for(let z=4;z<=15;z+=2.2) for(const s of[-1,1]){ const p=fr.world(s*.8,0,z), L=fy-Math.min(hAt(p.x,p.z),MIRE_WATER-.4)+.3; fr.box(.16,L,.16,MAT.beam,s*.8,-L/2,z); }
  const e=fr.world(0,0,19), ge=hAt(e.x,e.z), drop=fy-ge; fr.box(1.8,.1,Math.hypot(4,drop),MAT.plankD,0,-drop/2-.04,17,1,Math.atan2(drop,4),0,0);
  // the nets, the green lantern on its pole by the door, a lamp inside
  for(const s of[-1,1]) fr.box(.02,1.6,2.4,MIREMAT.reed||MC(0x6a6a4a),s*(W/2+.1),1.3,-.8,0,0,0,0,false);
  fr.box(.1,2.8,.1,MAT.beam,1.2,1.4,D/2+.5).box(.26,.34,.26,lamp,1.2,2.6,D/2+.5,0,0,0,0,false); { const p=fr.world(1.2,0,D/2+.5); lightSrc(p.x,fy+2.6,p.z,0x5aff7a,22,1.2); }
  { const p=fr.world(0,2.2,0); czLight(p.x,fy+2.2,p.z,0xc8ffb0,12,1); }
  czWallSolids(fr,W,D,fy+2.8,1.4,.3);
  for(const s of[-1,1]){ const p=fr.world(s*1,0,9); addSolid(p.x,p.z,.12,12,ry,fy+1); }   // the pier's edges : you walk along it, not off it
  const room=czRoom('stillwater',fr,W-.2,D-.2,2.5,fy,{fw:W+.2,fd:D+.2,dim:.6});
  { const pc=fr.world(0,0,9); bldFloor({x:pc.x,z:pc.z,ry,w:1.9,d:12,y:fy,ramp:{x:0,hw:.95,z0:6,z1:10}}); }
  const F=czFurnish('stillwater',fr,fy,{plate:[0,-.2],chest:[W/2-.5,-1,-Math.PI/2],mach:[-W/2+.5,-1,Math.PI/2]});
  addInteract({pos:fr.world(-2.6,0,1.7),r:1.1,label:()=>'The trapdoor',act:()=>say('',['(Under the trapdoor : black water, two steps down, a rope tied to a stilt. The pond breathes.)'])});
  czPlace('stillwater',{pos:V3(cx,fy,cz),plate:F.plate,wake:{p:fr.world(0,0,1.7),h:ry+Math.PI},inside:p=>inRoom(room,p,-.1)}); }

// ======================================================================= 6 · LAMPWICK STATION (The Underground) : an old mine station cut in the rock, rails going in,
// a half-rubbed wooden sign, miner's lamps. Inside : timber props, a parked wagon for the chest, the mine plan on the wall, crystals in the cracks.
// On the middle level, by the rails. Strong colour : the yellow of the lamps. Guardian : a Rat Foreman, outside the door
const LAMPWICK=(()=>{ const W=9, D=7;   // the first flat, free spot near the rails of the middle level (24_underground.js) ; the door looks at the rails
  for(let i=0;i<90;i++){ const a=i*2.399, r=(i*.618%1)*26, x=-792+Math.sin(a)*r, z=-34+Math.cos(a)*r; if(!ugFree(x,z,2)) continue;
    const ry=Math.atan2(-780-x,8-z), g=czGround(x,z,ry,W/2+1,D/2+3.5); if(g.mx-g.mn>2.2||g.mn<-4) continue;
    const f=new Frame(x,0,z,ry); let ok=true; for(let a2=-W/2-.5;a2<=W/2+.5;a2+=1) for(let b=-D/2-.5;b<=D/2+3.5;b+=1){ const p=f.world(a2,0,b); if(solidAt(p.x,p.z,.3)||!inUG(p.x,p.z,.85)) ok=false; }
    if(UG_PITS.some(([px,pz,pr])=>Math.hypot(x-px,z-pz)<pr+12)||Math.hypot(x-UG_BORER.x,z-UG_BORER.z)<UG_BORER.r+10) ok=false;
    if(ok) return {x,z,ry,W,D,g}; }
  console.warn('[29z] Lampwick : no flat spot found, it stands by the rails anyway'); return {x:-770,z:-24,ry:0,W,D,g:czGround(-770,-24,0,5.5,7)}; })();
{ const L=LAMPWICK, ry=L.ry, W=L.W, D=L.D, Hh=3.8, fy=L.g.mx+.2, fr=czFrame(L.x,fy,L.z,ry), rock=MC(0x4a3e34), rock2=MC(0x3a302a), lampM=UGM.lamp;
  const sign=new THREE.MeshLambertMaterial({map:canvasTex(256,64,(g,w,h)=>{ g.fillStyle='#5a4430'; g.fillRect(0,0,w,h); g.fillStyle='rgba(30,20,10,.85)'; g.font='bold 34px serif'; g.textAlign='center'; g.fillText('LAMPW CK  ST TION',w/2,44);
    for(let i=0;i<40;i++){ g.fillStyle=`rgba(90,68,48,${Math.random()*.7})`; g.fillRect(Math.random()*w,Math.random()*h,8+Math.random()*30,3+Math.random()*8); } })});
  fr.box(W+1.6,fy-L.g.mn+.4,D+1.6,rock2,0,-(fy-L.g.mn+.4)/2,0,1.2).box(W,.08,D,MAT.plankD,0,-.03,0,1);   // the floor : planks on a rock plinth
  fr.box(W+1.6,Hh,.8,rock,0,Hh/2,-D/2-.4,1.4); for(const s of[-1,1]) fr.box(.8,Hh,D+1.6,rock,s*(W/2+.4),Hh/2,0,1.4);
  for(const s of[-1,1]) fr.box((W-1.8)/2+.8,Hh,.8,rock,s*(.9+(W-1.8)/4+.4),Hh/2,D/2+.4,1.4); fr.box(1.8,Hh-2.6,.8,rock,0,2.6+(Hh-2.6)/2,D/2+.4,1.4);
  fr.box(W+1.6,.8,D+1.6,rock,0,Hh+.4,0,1.4);
  for(const z of[-2.4,0,2.4]){ for(const s of[-1,1]) fr.box(.26,Hh,.26,MAT.beam,s*(W/2-.15),Hh/2,z); fr.box(W,.3,.3,MAT.beam,0,Hh-.15,z); }   // the timber props
  for(const s of[-1,1]) fr.box(.3,2.8,.3,MAT.beam,s*1.05,1.4,D/2+.9); fr.box(2.5,.32,.32,MAT.beam,0,2.8,D/2+.9);
  fr.geo(G('czLwSign',()=>new THREE.PlaneGeometry(2.2,.55)),sign,0,3.25,D/2+.82,0,0,.04,1,1,1,false);
  for(const [x,z] of [[-1.5,D/2+.85],[1.5,D/2+.85],[-W/2+.1,-1.2],[W/2-.1,1.2],[0,-D/2+.1]]) fr.box(.24,.3,.24,lampM,x,2.4,z,0,0,0,0,false);
  for(const [x,z] of [[0,D/2+1.6],[0,0]]){ const p=fr.world(x,2.4,z); czLight(p.x,fy+2.4,p.z,0xffc840,x===0&&z===0?20:16,1.3); }
  // the rails : in through the door to a buffer, and out toward the main line
  { const len=D/2+6.5; for(let z=1.6;z<D/2+6.5;z+=1.2){ const p=fr.world(0,0,z), gy=Math.min(0,hAt(p.x,p.z)-fy+.02); fr.box(1.6,.08,.22,MAT.beam,0,gy+.04,z,0); for(const o of[-.55,.55]) fr.box(.08,.1,1.25,UGM.rail,o,gy+.12,z,0); }
    fr.box(1.4,.4,.3,MAT.beam,0,.2,1.3); }
  // the mine plan on the back wall, crystals in the cracks
  fr.box(1.6,1.1,.02,MC(0xd8c8a0),-1.4,1.9,-D/2+.02,0,0,0,0,false); for(let i=0;i<7;i++) fr.box(RS(.2,.9),.025,.01,MC(0x3a2a1a),-1.4+RS(-.5,.5),1.9+RS(-.4,.4),-D/2+.035,0,0,0,RS(-1,1),false);
  for(let i=0;i<9;i++){ const s=i%2?1:-1; fr.geo(G('czLwCry',()=>new THREE.ConeGeometry(.12,.5,5)),CRY_M[i%CRY_M.length],s*(W/2-.05),RS(.4,3.2),RS(-D/2+.6,D/2-.6),RS(-.5,.5),0,s*RS(.8,1.4),1,1,1,false); }
  czWallSolids(fr,W,D,fy+Hh,1.8,.8);
  const ramp={x:0,hw:1.1,z0:D/2,z1:D/2+Math.max(2,(fy-hAt(fr.world(0,0,D/2+2).x,fr.world(0,0,D/2+2).z))*2.6)};
  const room=czRoom('lampwick',fr,W-.3,D-.3,Hh-.3,fy,{fw:W,fd:D,ramp,dim:.5});
  const wagon=f=>{ f.box(1.3,.75,.85,UGM.iron,0,.62,0,1).box(1.16,.06,.72,MAT.plankD,0,.97,0); for(const [wx,wz] of [[-.5,-.45],[.5,-.45],[-.5,.45],[.5,.45]]) f.box(.1,.4,.4,UGM.iron,wx,.2,wz); };
  const F=czFurnish('lampwick',fr,fy,{plate:[0,-.5],chest:[W/2-.6,-1.2,-Math.PI/2],mach:[-W/2+.55,-1.2,Math.PI/2],chestMesh:wagon});
  addInteract({pos:fr.world(-1.4,0,-D/2+1.1),r:1.3,label:()=>'The mine plan',act:()=>say('',czMine('lampwick')?['(The old mine plan, nailed to the rock : every gallery, every shaft, every black pit.)','(It is yours : the pits and the shafts of the Underground show on your map now.)']:['(An old mine plan nailed to the rock, too dirty to read from here.)'])});
  { const p=fr.world(2.6,0,D/2+5); const c=bSpawn('ratforeman','ratforeman',makeRat(true),p.x,p.z,{rad:.55,lockY:1.2,tall:2.2,fadeC:0xd0a060,diff:CZ.foreman_diff??34}); c.cabinGuard='lampwick'; c.bname='The Rat Foreman of Lampwick'; UG8.rats.push(c); CZ8.guards.lampwick=c; }
  czPlace('lampwick',{pos:V3(L.x,fy,L.z),plate:F.plate,wake:{p:fr.world(0,0,1.85),h:ry+Math.PI},inside:p=>inRoom(room,p,-.1)}); }

// ======================================================================= 7 · CROOKBOUGH HUT (The Random Forest) : a hut built in a twisted tree, 6 m up, a rope ladder,
// branches through the roof. Inside : a room round the trunk, branches out of the walls, the Peddler's map pinned on the bark. Strong colour : the green-brown
// of the leaves. Guardian : the biggest of the wolf pack that prowls round the tree
{ const P=CROOKBOUGH, ry=-.5, y0=hAt(P.x,P.z), fy=y0+6, fr=czFrame(P.x,fy,P.z,ry), W=6.4, D=6.4, leaf=MC(0x5a6626), leaf2=MC(0x6e6a2e), wood=MAT.plankD;
  // the tree : a twisted trunk from the roots to above the roof, branches, leaves
  const T=[[.6,-6,-2.5,1.15],[.3,-3,-2.2,1],[0,0,-1.9,.85],[-.4,3,-1.7,.75],[-.9,6,-1.3,.6],[-1.6,8.6,-.6,.45]];
  for(let i=0;i<T.length-1;i++){ const [ax,ay,az,ar]=T[i], [bx,by,bz,br]=T[i+1], L=Math.hypot(bx-ax,by-ay,bz-az);
    fr.geo(G('czCbT'+i,()=>new THREE.CylinderGeometry(br,ar,L+.3,9)),BARK,(ax+bx)/2,(ay+by)/2,(az+bz)/2,Math.atan2(bz-az,by-ay),0,-Math.atan2(bx-ax,by-ay)); }
  for(let i=0;i<5;i++){ const a=i/5*6.28+.4; fr.geo(G('czCbRoot',()=>new THREE.CylinderGeometry(.18,.42,3.4,6)),BARK,.6+Math.sin(a)*1.3,-5.6,-2.5+Math.cos(a)*1.3,Math.cos(a)*1.1,0,-Math.sin(a)*1.1); }
  for(const [x,y,z,a,b,l] of [[-1,4.4,-1.5,.9,-.6,4],[.6,4,-1.6,-.4,1,3.6],[-1.4,6.6,-1,.6,.7,4.2],[-.2,7.4,-.9,-1,-.5,3.8],[1.2,3.4,-2,.3,1.3,3.2]]){
    fr.geo(G('czCbBr'+l,()=>new THREE.CylinderGeometry(.12,.26,l,6).translate(0,l/2,0)),BARK,x,y,z,a,0,b); }
  for(let i=0;i<14;i++){ const a=i*2.4, r=RS(1.5,4.6), s=RS(1.4,2.6); fr.geo(G('czCbLeaf'+(i%3),()=>jitter(new THREE.IcosahedronGeometry(1,1),.35)),i%2?leaf:leaf2,-1+Math.sin(a)*r,RS(6.4,10.5),-.8+Math.cos(a)*r,RS(0,3),RS(0,3),0,s,s*.7,s); }
  // the deck, its braces to the trunk, the railing
  fr.box(9,.2,9,wood,0,-.1,0,1.2); for(const [x,z] of [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2]]){ const L=Math.hypot(x,3.2,z+1.9); fr.geo(G('czCbBrace',()=>new THREE.CylinderGeometry(.1,.12,1,5)),MAT.beam,x/2,-1.6,(z-1.9)/2,Math.atan2(z+1.9,3.2),0,-Math.atan2(x,3.2),1,L,1); }
  for(const [x,z,w,d] of [[0,-4.4,9,.1],[0,4.4,9,.1],[-4.4,0,.1,9],[4.4,0,.1,9]]){ fr.box(w,.08,d,MAT.beam,x,1,z); const p=fr.world(x,0,z); addSolid(p.x,p.z,Math.max(w,.3),Math.max(d,.3),ry,fy+1.1); }
  for(let i=-4;i<=4;i+=2) for(const [x,z] of [[i,-4.4],[i,4.4],[-4.4,i],[4.4,i]]) fr.box(.1,1,.1,MAT.beam,x,.5,z);
  // the hut : plank walls round the trunk, a door onto the deck, a gable roof the branches go through
  fr.box(W,2.6,.15,wood,0,1.3,-D/2,1); for(const s of[-1,1]) fr.box(.15,2.6,D,wood,s*W/2,1.3,0,1); for(const s of[-1,1]) fr.box((W-1.2)/2,2.6,.15,wood,s*(.6+(W-1.2)/4),1.3,D/2,1); fr.box(1.2,.5,.15,wood,0,2.35,D/2,1);
  { const rise=gableRoof(fr,W,D,2.6,.5,MAT.shingle,.4); for(const s of[-1,1]) fr.geo(gableGeo(D,rise),wood,s*W/2,2.6,0,0,s*Math.PI/2,0); }
  fr.box(.5,.5,.04,glowMat(0x2a2208,0xffd080,1.4),W/2+.01,1.6,1.4,0,0,Math.PI/2,0,false);   // a window
  for(const [x,y,z,a] of [[-2.4,1.8,-3.2,.8],[2.6,2.2,-3.2,-.7],[-3.2,1.5,1.2,2.1]]) fr.geo(G('czCbIn',()=>new THREE.CylinderGeometry(.06,.13,1.4,5)),BARK,x,y,z,a,0,a*.6,1,1,1,false);   // branches out of the walls
  fr.box(1.1,.8,.02,MC(0xd8c8a0),.9,1.6,-1.08,0,.3,0,0,false); for(let i=0;i<5;i++) fr.box(RS(.2,.6),.02,.01,MC(0x5a3a1a),.9+RS(-.3,.3),1.6+RS(-.3,.3),-1.06,0,.3,0,RS(-1,1),false);   // the Peddler's map on the bark
  { const p=fr.world(0,2.2,.6); czLight(p.x,fy+2.2,p.z,0xffc880,14,1); }
  // the rope ladder down to the roots
  const LX=2.2, LZ=4.5, lb=fr.world(LX,0,LZ+.15), gL=hAt(lb.x,lb.z), Lh=fy-gL;
  for(const s of[-1,1]) fr.box(.04,Lh,.04,MAT.rope,LX+s*.25,-Lh/2,LZ+.15); for(let k=.35;k<Lh;k+=.4) fr.box(.54,.05,.07,MAT.plankD,LX,-k,LZ+.15);
  czWallSolids(fr,W,D,fy+2.8,1.2,.3); { const p=fr.world(.25,0,-2.05); addSolid(p.x,p.z,1.6,1.6,ry,fy+7); }   // the walls, the trunk
  const room=czRoom('crookbough',fr,W-.25,D-.25,2.5,fy,{fw:9,fd:9,dim:.5});
  const F=czFurnish('crookbough',fr,fy,{plate:[0,.7],chest:[W/2-.5,-.2,-Math.PI/2],mach:[-W/2+.5,-.2,Math.PI/2]});
  const top=fr.world(LX,0,3.85), foot=fr.world(LX,0,6.3);
  addInteract({pos:foot,r:1.6,when:()=>player.pos.y<fy-2,label:()=>'Climb the rope ladder',act:()=>bldDoorTo(top,ry+Math.PI,null)});
  addInteract({pos:top,r:1.2,when:()=>player.pos.y>fy-1,label:()=>'Climb down the rope ladder',act:()=>bldDoorTo(foot,ry,null)});
  addInteract({pos:fr.world(.9,0,-.2),r:1.1,label:()=>"The Peddler's map",act:()=>say('',czMine('crookbough')?[`(A map of the forest pinned on the bark. Today a red pin says : ${czPeddlerWhere()}.)`,"(It is yours : the Peddler's wagon shows on your map while you are in the forest.)"]:["(A map of the forest pinned on the bark, with red pins in six corners.)"])});
  CZ8.crook={fy,top,foot,ry};
  // the pack round the tree, and its leader : the guardian (6.4, "le plus gros de la meute qui rôde autour")
  { const V=CZ.wolves||{}, pack=[]; for(let i=0;i<(V.n??3)+1;i++){ const a=i*1.7+.6, p=fr.world(Math.sin(a)*9,0,6+Math.cos(a)*4), lead=i===0, g=rfBody('rfwolf'); if(lead) g.scale.setScalar(V.leader_scale??1.45);
      const c=bSpawn('rfwolf','rfwolf',g,p.x,p.z,{rad:lead?1:.7,lockY:lead?1.3:.9,tall:lead?2.2:1.6,fadeC:0x6a5a4a,diff:lead?(V.leader_diff??64):(V.pack_diff??58)}); c.rf=true; pack.push(c);
      if(lead){ c.cabinGuard='crookbough'; c.bname='The leader of the pack'; CZ8.guards.crookbough=c; } } }
  czPlace('crookbough',{pos:V3(P.x,fy,P.z),plate:F.plate,wake:{p:fr.world(0,0,2.25),h:ry+Math.PI},inside:p=>inRoom(room,p,-.1)});
  for(const o of [F.plate.i,F.chest,F.mach]) o.when=()=>player.pos.y>fy-1; }
// up in the hut, the pack below cannot reach you (creatures bite by distance on the ground : this keeps the hut a safe place, 6.4)
{ const _hp=hurtPlayer; hurtPlayer=function(n,from,min){ const K=CZ8.crook; if(K&&player.pos.y>K.fy-.5&&dxz(player.pos,CROOKBOUGH)<7) return false; return _hp(n,from,min); }; }
// and a beast that leaps at you lands back on the ground under the deck (the deck is a raised floor : it would stand on it)
function czDeckGuard(){ const K=CZ8.crook; if(!K||dxz(player.pos,CROOKBOUGH)>60) return; const c0=Math.cos(K.ry), s0=Math.sin(K.ry);
  for(const c of CREATURES){ if(c.dead||dxz(c.pos,CROOKBOUGH)>8) continue; const dx=c.pos.x-CROOKBOUGH.x, dz=c.pos.z-CROOKBOUGH.z, lx=dx*c0-dz*s0, lz=dx*s0+dz*c0;
    if(Math.abs(lx)>4.9||Math.abs(lz)>4.9) continue; const k=5.6/Math.max(Math.abs(lx),Math.abs(lz),.01), nx=lx*k, nz=lz*k;
    c.pos.x=CROOKBOUGH.x+nx*c0+nz*s0; c.pos.z=CROOKBOUGH.z-nx*s0+nz*c0; c.pos.y=hAt(c.pos.x,c.pos.z); if(c.g) c.g.position.copy(c.pos); } }
// a walk-in cabin of yours is a safe place : a beast that walks in is pushed back out the way it came (the deck rule of Crookbough, for every walk-in cabin)
const CZ_WALKIN=['sporewick','stillwater','lampwick','highcairn'];
function czKeepOut(){ for(const id of CZ_WALKIN){ const K=CABINS[id]; if(!K||!K.inside||!czMine(id)||dxz(player.pos,K.pos)>60) continue;
    for(const c of CREATURES){ if(c.dead||dxz(c.pos,K.pos)>14||!K.inside(c.pos)) continue; let dx=c.pos.x-K.pos.x, dz=c.pos.z-K.pos.z; const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
      for(let i=0;i<40&&K.inside(c.pos);i++){ c.pos.x+=dx*.35; c.pos.z+=dz*.35; } c.pos.y=hAt(c.pos.x,c.pos.z); if(c.g) c.g.position.copy(c.pos); } } }
function czPeddlerWhere(){ const i=(st8().nightN||0)%PEDDLER_SPOTS.length, [x,z]=PEDDLER_SPOTS[i], d=Math.round(Math.hypot(x-CROOKBOUGH.x,z-CROOKBOUGH.z)/10)*10;
  return `the wagon is ${d} m from here, ${['toward the Mire','toward the Mire, on the west side','in the middle of the forest','toward the Blood Quarter, west','toward the Blood Quarter','at the far end, by the Blood Quarter'][i]||'somewhere'}`; }

// ======================================================================= 8 · REDMOURN HOUSE (The Blood Quarter) : the dark red stone house of 25_bloodq.js. Inside (a pocket) :
// 2 rooms ; in the second, the altar that heals, under a red light. The torn Khemdeck banners outside become yours once you own it. Guardian : the Khemdeck Warlord
{ const R0=REDMOURN, y=hAt(R0.x,R0.z), out=czFrame(R0.x,y,R0.z,.3);
  { const p=out.world(0,0,5.4); addSolid(p.x,p.z,3,2,.3,y+3.4); }   // the porch (the house's own block stops at its front wall)
  { const g=new THREE.Group(), m=new THREE.MeshLambertMaterial({color:0x1a1a30}), gold=MC(0xd8b46a); for(const s of[-1,1]){ const b=new THREE.Mesh(boxGeo(1.6,4,.05),m), p=out.world(s*5,4.6,4.7); b.position.copy(p); b.rotation.y=.3; g.add(b);
      const t=new THREE.Mesh(boxGeo(1.2,.18,.06),gold), q=out.world(s*5,5.6,4.72); t.position.copy(q); t.rotation.y=.3; g.add(t); const k=new THREE.Mesh(boxGeo(.5,.5,.06),gold), r=out.world(s*5,4.4,4.72); k.position.copy(r); k.rotation.set(0,.3,Math.PI/4); g.add(k); }
    g.visible=false; scene.add(g); CZ8.banners=g; }
  const P=czPocket('redmourn',14,8,4.6,{floor:MAT.cobble,wall:BQM.redstone,roof:BQM.stone}), {R,fr}=P, red=glowMat(0x3a0808,0xff2a2a,1.6);
  for(const z of[-2.5,-1.4]) for(const s of[-1,1]) fr.box(.5,4.6,1.1,BQM.redstone,1.5,2.3,s*(Math.abs(z)+1.3),1.4);   // the wall between the 2 rooms, a wide opening in it
  for(const s of[-1,1]) addSolid(R.x+1.5,R.z+s*2.7,.6,2.7,0,R.y+4.6); fr.box(.5,.8,2.2,BQM.redstone,1.5,4.2,0,1.4);
  for(const [x,z,a] of [[-4.5,-3.98,0],[-1,3.98,0],[4.4,-3.98,0],[4.4,3.98,0]]) fr.box(1.2,1.5,.06,BQM.iron,x,2.3,z,0,0,a,0);   // the iron shutters, shut
  for(const x of[-5,-1.5,3,5.5]) fr.box(.3,.3,8.6,BQM.wood,x,4.4,0);
  // the altar, under a red light
  fr.box(1.6,1,1,BQM.stone,5.6,.5,0,1).box(1.8,.14,1.2,BQM.redstone,5.6,1.06,0).box(.9,.04,.5,red,5.6,1.15,0,0,0,0,0,false); for(const s of[-1,1]) fr.box(.14,.5,.14,BQM.iron,5.6,1.4,s*.45).box(.12,.12,.12,red,5.6,1.7,s*.45,0,0,0,0,false);
  addSolid(R.x+5.6,R.z,1.8,1.2,0,R.y+1.2); czLight(R.x+5.4,R.y+3.2,R.z,0xff2020,26,.8); czLight(R.x-3,R.y+3.3,R.z,0xffa060,16,1);
  fr.box(.03,1,.03,MAT.iron,-2.6,4.1,0).box(.3,.36,.3,BQM.iron,-2.6,3.45,0).box(.22,.26,.22,glowMat(0x3a2210,0xffb050,2.2),-2.6,3.45,0,0,0,0,0,false);
  const F=czFurnish('redmourn',fr,R.y,{plate:[-2.6,0],chest:[-2.6,3.55,Math.PI],mach:[-2.6,-3.55,0],trim:MC(0xa01818)});
  addInteract({pos:V3(R.x+4.4,R.y,R.z),r:1.6,label:()=>czMine('redmourn')?(S.st.czAltarDay===wpDay()?'The altar (cold until tomorrow)':'Lay your hands on the altar'):'An old altar',
    act:()=>{ if(!czMine('redmourn')){ say('',['(A red stone altar. Somebody\'s, not yours.)']); return; } if(S.st.czAltarDay===wpDay()){ msg('The altar is cold. Tomorrow.',2); return; } czAltarHeal('The altar burns red. <b>Your Life is full.</b> (Once a day.)'); }});
  const IN=czPocketDoors('redmourn',P,{door:out.world(0,0,7.3),out:out.world(0,0,8.8),h:.3},'Go into Redmourn House',['(The iron curtain of the porch is chained. A Land Office tag hangs on the chain.)']);
  czPlace('redmourn',{pos:V3(R0.x,y,R0.z),plate:F.plate,pocket:R,wake:IN,inside:p=>BLDROOM.pocket===R&&inRoom(R,p)}); }
// the altar (6.4) : once a game day, your Life in full ; by hand at the altar, or by itself anywhere in the Blood Quarter when your Life falls low
function czAltarHeal(text){ S.st.czAltarDay=wpDay(); S.hp=heroMaxHp(); renderLife(); burst(player.pos.clone().add(V3(0,1,0)),0xff2a2a,40,3,.8); beep(330,1,'sine',.04,0,1.2); msg(text,2.6); }

// ======================================================================= 9 · FROSTHOLD LODGE (The Whitepeaks) : the big log chalet of 26_whitepeaks.js. Inside (a pocket) :
// a hall with a big fire, furs on the walls, benches, the blue of the windows. The plate stays in the middle (6.4), so the fire burns at the far end.
// Guardian : the ancient Glacier Tortoise in its yard
{ const P0=FROSTHOLD, y=hAt(P0.x,P0.z), out=czFrame(P0.x,y,P0.z,-.3);
  const P=czPocket('frosthold',11,8,4.4,{floor:MAT.plank,wall:WPM.logs,roof:WPM.wood}), {R,fr}=P, win=glowMat(0x10203a,0x5a8aff,.9);
  for(const x of[-3.5,0,3.5]) fr.box(.35,.35,8.6,WPM.wood,x,4.2,0);
  for(const [x,z] of [[-2,-3.98],[2,3.98],[2,-3.98]]) fr.box(1.4,1.1,.05,win,x,2.3,z,0,0,0,0,false);   // the windows, snow-blue
  for(const [x,z,c] of [[-1,-3.95,0x8a6a4a],[4,3.95,0x6a5040],[-4,3.95,0xa08a6a],[5.45,-2,0x7a5a3a]]) fr.box(z>-3.9&&z<3.9?.04:1.3,1.6,z>-3.9&&z<3.9?1.3:.04,MC(c),x,2.2,z,0,0,0,0,false);   // furs on the walls
  for(let i=0;i<8;i++){ const a=i/8*6.283; fr.box(.4,.3,.3,WPM.stone,3.6+Math.sin(a)*.9,.15,Math.cos(a)*.9,0,0,a,0); }   // the big fire, at the far end
  for(let i=0;i<4;i++) fr.cyl(.1,.12,1.2,MAT.beam,3.6,.25,0,6); FIRES.push({x:R.x+3.6,y:R.y+.2,z:R.z,s:1.1}); czLight(R.x+3.6,R.y+1.2,R.z,0xff7a2a,40,2.6); addSolid(R.x+3.6,R.z,2,2,0,R.y+1);
  for(const s of[-1,1]){ fr.box(2.6,.12,.5,WPM.wood,3.4,.48,s*2.2).box(.12,.45,.4,WPM.wood,2.4,.22,s*2.2).box(.12,.45,.4,WPM.wood,4.4,.22,s*2.2); addSolid(R.x+3.4,R.z+s*2.2,2.6,.5,0,R.y+.6); }   // benches by the fire
  czLight(R.x-3,R.y+3,R.z,0xffb070,10,1);
  const F=czFurnish('frosthold',fr,R.y,{plate:[0,0],chest:[-1.6,3.55,Math.PI],mach:[-1.6,-3.55,0]});
  const IN=czPocketDoors('frosthold',P,{door:out.world(0,0,5.7),out:out.world(0,0,7.2),h:-.3},'Go into Frosthold Lodge',['(The lodge door is barred from outside. A Land Office seal, frozen over.)']);
  czPlace('frosthold',{pos:V3(P0.x,y,P0.z),plate:F.plate,pocket:R,wake:IN,inside:p=>BLDROOM.pocket===R&&inRoom(R,p)}); }

// ======================================================================= 10 · RUSTGATE DEPOT (The Ruins) : the old train depot of 29_ruins.js. Inside (a pocket) : a concrete workshop,
// factory benches, a neon that blinks (one of the few neons of the game), a radio that crackles. Strong colour : rust orange. Guardian : the Rusted Sentinel at its door
{ const P0=RU_DEPOT, y=hAt(P0.x,P0.z), out=czFrame(P0.x,y,P0.z,P0.ry);
  const P=czPocket('rustgate',15,10,6,{floor:RUM.conc,wall:RUM.conc2,roof:RUM.metal,door:RUM.rust}), {R,fr}=P;
  for(const x of[-5,-1.5,2,5.5]) fr.box(.3,.5,10.6,RUM.metal,x,5.7,0); for(const z of[-4.97,4.97]) fr.box(15,.8,.04,RUM.rust,0,.4,z,0,0,0,0,false);
  for(const s of[-1,1]){ fr.box(4,.1,1,RUM.metal,6.3,.95,s*2.6).box(4,.08,.9,RUM.rust2,6.3,.45,s*2.6); for(const x of[4.5,8.1]) fr.box(.08,.95,.9,RUM.metal,x>7.5?8.1-.1:4.5,.47,s*2.6); addSolid(R.x+6.3,R.z+s*2.6,4,1,0,R.y+1); }   // the factory benches
  fr.box(.3,.25,.2,RUM.metal,5,1.1,2.6).box(.2,.2,.3,RUM.rust,7.2,1.12,-2.6).box(.5,.3,.25,RUM.rust2,6,1.12,-2.4);
  fr.box(.46,.3,.22,RUM.dark,7.4,1.15,2.5).box(.12,.12,.02,glowMat(0x2a1a08,0xffa040,1.2),7.3,1.17,2.62,0,0,0,0,false);   // the radio
  const neonM=glowMat(0x1a2a30,0x8afff0,2.2); CZ8.neon={m:neonM,k:2.2,t:0};
  fr.box(2.6,.08,.12,neonM,0,5.3,0,0,0,0,0,false).box(.05,.7,.05,RUM.cable,-1.2,5.65,0).box(.05,.7,.05,RUM.cable,1.2,5.65,0);
  CZ8.neonL=czLight(R.x,R.y+5,R.z,0x8afff0,20,0);
  const F=czFurnish('rustgate',fr,R.y,{plate:[0,0],chest:[3,4.55,Math.PI],mach:[3,-4.55,0],trim:RUM.rust});
  addInteract({pos:V3(R.x+6.6,R.y,R.z+1.7),r:1.4,label:()=>'The radio',act:()=>{ for(let i=0;i<6;i++) beep(180+Math.random()*900,.12,'sawtooth',.015,i*.11,1); say('',czMine('rustgate')?['(The radio crackles. Under the noise, now and then, a voice counts : "...sentinel four... sentinel nine...")','(The depot sees far : the Rusted Sentinels around show on your map.)']:['(An old radio. It crackles, and nothing else.)']); }});
  const IN=czPocketDoors('rustgate',P,{door:out.world(-2,0,7.3),out:out.world(-2,0,8.7),h:P0.ry},'Go into Rustgate Depot',['(The big sliding door is rusted shut, and padlocked. "Land Office, Dunmere. 80 000 $."']);
  czPlace('rustgate',{pos:V3(P0.x,y,P0.z),plate:F.plate,pocket:R,wake:IN,inside:p=>BLDROOM.pocket===R&&inRoom(R,p)}); }

// ======================================================================= 11 · SKYREACH LIGHT (The Floating Isles) : the white Cloud Lighthouse on isle 10 (29b_isles.js). Inside (a pocket) :
// a spiral stair round the walls, the machine and the chest at the bottom, the plate in the middle, the lantern's glow coming down from above, the wind.
// Guardian : the biggest Crystal Rider, at its foot. Master Quill also asks for 3 Rune Hearts (buildings.json "mats")
const SKYREACH=fiI(10);
{ const I=SKYREACH, y=hAt(I.x,I.z), out=czFrame(I.x,y,I.z,0);
  out.geo(archGeo(1.5,2.5),FIM.wood,0,0,3.04,-.06,0,0).geo(archGeo(1.1,2.2),MAT.dark,0,0,3.08,-.06,0,0);
  const P=czPocket('skyreach',8,8,7,{floor:MAT.plank,wall:FIM.stone,roof:FIM.wood}), {R,fr}=P;
  for(let i=0;i<16;i++){ const a=i/16*Math.PI*1.5+Math.PI*.25, x=Math.cos(a)*3.35, z=Math.sin(a)*3.35; fr.box(1.2,.16,.9,FIM.stone,x,.4+i*.4,z,0,0,-a+Math.PI/2,0); }   // the stair, round the walls
  fr.box(2.2,.1,2.2,FIM.wood,2.4,6.9,-2.4).box(1.8,.04,1.8,glowMat(0x6a5a2a,0xfff0b0,1.6),2.4,6.85,-2.4,0,0,0,0,false); czLight(R.x+2.4,R.y+6.2,R.z-2.4,0xfff0b0,26,.5);   // the lantern room's hatch
  czLight(R.x,R.y+3,R.z,0xe8eeff,12,.4);
  const F=czFurnish('skyreach',fr,R.y,{plate:[.3,0],chest:[1.3,3.55,Math.PI],mach:[1.3,-3.55,0]});
  const IN=czPocketDoors('skyreach',P,{door:out.world(0,0,4),out:out.world(0,0,5.3),h:0},'Go into Skyreach Light',['(The lighthouse door is shut with a Land Office seal. "Skyreach Light : 130 000 $ and three Rune Hearts."']);
  czPlace('skyreach',{pos:V3(I.x,y,I.z),plate:F.plate,pocket:R,wake:IN,inside:p=>BLDROOM.pocket===R&&inRoom(R,p)}); }

// ======================================================================= 12 · HIGHCAIRN REFUGE (The Peak) : the black stone refuge of 27_peak.js on the summit, by the stone ring.
// Inside : a low room, a fire, ropes and ice axes on the walls, violet runes that glow faintly ; prayer flags outside. Once it is yours, the cold stops at its door.
// Guardian : the four summit wardens. Master Quill also asks for 4 Rune Stones (buildings.json "mats")
const HIGHCAIRN=PK8.refuge||{x:PEAK.x,z:PEAK.z-18.5,ry:Math.PI,w:7,d:5};
{ const H=HIGHCAIRN, ry=H.ry, W=H.w, D=H.d, g=czGround(H.x,H.z,ry,W/2-.3,D/2-.3), fy=g.mx+.08, fr=czFrame(H.x,fy,H.z,ry), rune=PKM.rune||glowMat(0x2a1a4a,0x8a5cff,1);
  fr.box(W-.5,.1,D-.5,MAT.plankD,0,-.05,0,1).box(W-.5,Math.max(.1,fy-g.mn),D-.5,PKM.dark,0,-.1-Math.max(.1,fy-g.mn)/2,0);
  fr.box(1.4,.9,.5,PKM.dark,0,.45,-D/2+.5).box(.8,.5,.3,MAT.dark,0,.3,-D/2+.62,0,0,0,0,false); for(let i=0;i<3;i++) fr.cyl(.06,.07,.6,MAT.beam,-.15+i*.15,.1,-D/2+.85,6);
  FIRES.push({x:fr.world(0,0,-D/2+.8).x,y:fy+.15,z:fr.world(0,0,-D/2+.8).z,s:.5}); { const p=fr.world(0,.8,-D/2+.9); czLight(p.x,fy+.8,p.z,0xff7a2a,22,2.2); }
  { const p=fr.world(0,2.2,.5); czLight(p.x,fy+2.2,p.z,0x8a5cff,8,.6); }
  for(const [x,z,a] of [[-2.2,-D/2+.27,0],[2,-D/2+.27,0],[-W/2+.27,1.2,Math.PI/2],[W/2-.27,1.2,Math.PI/2]]) fr.box(.3,.5,.02,rune,x,2.1,z,0,0,a,0,false);   // the runes
  fr.geo(G('czHcRope',()=>new THREE.TorusGeometry(.28,.05,5,12)),MAT.rope,-1.4,1.6,-D/2+.32,0,0,0); fr.geo(G('czHcRope',()=>new THREE.TorusGeometry(.28,.05,5,12)),MAT.rope,1.4,1.4,-D/2+.32,0,0,0);
  for(const s of[-1,1]) fr.box(.05,.8,.05,MAT.beam,s*1.6+.3,1.5,D/2-.32,0,0,0,s*.3).box(.3,.05,.05,MAT.iron,s*1.6+.3,1.9,D/2-.32);   // ice axes by the door
  // prayer flags from the roof to a pole, half torn ; snow piled against the walls
  { const pole=fr.world(3.2,0,D/2+3.4); new Frame(pole.x,hAt(pole.x,pole.z),pole.z,ry).box(.1,3,.1,MAT.beam,0,1.5,0);
    const cols=[0xc83a3a,0xe8c040,0x3a8ac8,0x3ac85a,0xe8e8e8]; for(let i=0;i<9;i++){ const t=(i+.5)/9; fr.box(.35,.45,.01,MC(cols[i%5]),lerp(1,3.2,t),lerp(3.3,3-(fy-hAt(pole.x,pole.z)),t)-.25,lerp(D/2,D/2+3.4,t),0,0,-.6,RS(-.2,.2),false); } }
  for(const [x,z,s] of [[-W/2-.4,0,1.6],[W/2+.5,-1,1.4],[0,-D/2-.5,1.8]]) fr.geo(G('czHcDrift',()=>new THREE.SphereGeometry(1,8,5,0,Math.PI*2,0,Math.PI/2)),PKM.snow,x,-.2,z,0,0,0,s*1.4,s*.7,s*1.4,false);
  const room=czRoom('highcairn',fr,W-.7,D-.7,2.8,fy,{fw:W-.45,fd:D-.45,ramp:{x:0,hw:.8,z0:D/2-.25,z1:D/2+1.6},dim:.5});
  const F=czFurnish('highcairn',fr,fy,{plate:[0,.1],chest:[W/2-.75,-.6,-Math.PI/2],mach:[-W/2+.75,-.6,Math.PI/2]});
  WP8.warm.push({x:H.x,z:H.z,r:Math.max(W,D)/2,lit:()=>czMine('highcairn')});
  czPlace('highcairn',{pos:V3(H.x,fy,H.z),plate:F.plate,wake:{p:fr.world(0,0,1.55),h:ry+Math.PI},inside:p=>inRoom(room,p,-.1)}); }

// ======================================================================= the guardians (6.4 : "avoir battu le gardien du coin") : bldGuardianBeaten when the right one falls
const CZ_ST8={stillwater:'reeve',redmourn:'warlord',frosthold:'ancientTortoise'};   // the step 8 bosses that already keep a flag
// the guardians are tagged when they exist (most biomes spawn their creatures later, on the way) : the nearest of the right kind to its spot
const CZ_GUARD_SPOT={sporewick:()=>['greatcap',null,null,null], greyfell:()=>['brute',GREYFELL.x+4,GREYFELL.z+12,9], stillwater:()=>['drownedreeve',STILLWATER.x,STILLWATER.z,30],
  redmourn:()=>['khemwarlord',REDMOURN.x+2,REDMOURN.z+12,40], frosthold:()=>['ancienttortoise',FROSTHOLD.x+14,FROSTHOLD.z+12,30],
  rustgate:()=>['rustedsentinel',RU_DEPOT.x+10,RU_DEPOT.z+2,10], skyreach:()=>['crystalrider',SKYREACH.x+4,SKYREACH.z+3,8]};
function czTagGuards(){ for(const [id,f] of Object.entries(CZ_GUARD_SPOT)){ if(S.st.guardians[id]) continue; const g=CZ8.guards[id]; if(g&&!g.dead&&CREATURES.includes(g)) continue;
    const [kind,x,z,r]=f(); let b=null, bd=r??1e9; for(const c of CREATURES){ if(c.dead||(c.kind!==kind&&c.vk!==kind&&c.bk!==kind)) continue; const d=x==null?0:Math.hypot(c.pos.x-x,c.pos.z-z); if(d<bd){ bd=d; b=c; } }
    if(b){ b.cabinGuard=id; CZ8.guards[id]=b; } }
  for(const c of CREATURES) if(c.kind==='greatcap'&&!c.dead&&!c.cabinGuard) c.cabinGuard='sporewick';   // 6.4 : "une Great Cap" : any of them
  for(const c of PK8.wardens||[]) c.czWarden=true; CZ8.guards.highcairn=(PK8.wardens||[]).find(w=>!w.dead)||null; }
function czBeaten(id){ if(S.st.guardians[id]) return; bldGuardianBeaten(id); const d=BLDK[id]; if(d) setTimeout(()=>toast(2,d.name,'Its guardian is beaten. Master Quill will sell it to you now.'),1200); }
{ const _kc=killCreature; killCreature=function(c){ const r=_kc(c); if(c.dead){ if(c.cabinGuard) czBeaten(c.cabinGuard);
      if(c.czWarden){ S.st.czWardens=(S.st.czWardens||0)+1; if(S.st.czWardens>=(CZ.wardens_to_beat??4)) czBeaten('highcairn'); } } return r; }; }
function czGuardSync(){ czTagGuards(); const S8=st8(); for(const [id,k] of Object.entries(CZ_ST8)) if(S8[k]&&!S.st.guardians[id]) czBeaten(id); }

// ======================================================================= the perks that are simple to hook (6.4 : never too strong). The others : BUGS.md, E7
// Stillwater : the mud no longer sticks to you within 30 m
{ const _mw=mireWading; mireWading=function(){ if(czMine('stillwater')&&CABINS.stillwater&&dxz(player.pos,CABINS.stillwater.pos)<(CZ.mud_m??30)) return false; return _mw(); }; }
// the map perks : Greyfell (the Hollow Rider at night), Crookbough (the Peddler's wagon), Lampwick (the pits and the ways up), Rustgate (the Rusted Sentinels)
function czMapAt(focus,yaw,p){ const W=$('minimap').width, k=(W/2)/MAPR, th=yaw+Math.PI, dx=p.x-focus.x, dz=p.z-focus.z; return [(dx*Math.cos(th)-dz*Math.sin(th))*k,(dx*Math.sin(th)+dz*Math.cos(th))*k,W]; }
function czMapDot(g,focus,yaw,p,col,r=3,edge=false){ let [x,y,W]=czMapAt(focus,yaw,p); const d=Math.hypot(x,y), R=W/2-10; if(d>R){ if(!edge) return; x*=R/d; y*=R/d; }
  g.fillStyle=col; g.strokeStyle='#07050c'; g.lineWidth=1.5; g.beginPath(); g.arc(W/2+x,W/2+y,r,0,7); g.fill(); g.stroke(); }
{ const _dm=drawMinimap; drawMinimap=function(focus,yaw){ _dm(focus,yaw); if(GAME.state==='title') return; const g=$('minimap').getContext('2d'), far=CZ.map_dots_m??160;
  if(czMine('greyfell')&&S.nightK>.5&&!S.riderDead&&RIDER&&!RIDER.dead&&RIDER.pos) czMapDot(g,focus,yaw,RIDER.pos,'#5ad8ff',4,true);
  if(czMine('crookbough')&&boxK(focus.x,focus.z,RFOREST,16)>.5&&PEDDLER.g&&PEDDLER.spot>=0) czMapDot(g,focus,yaw,PEDDLER.g.position,'#e84a3a',4,true);
  if(czMine('lampwick')&&inUG(focus.x,focus.z,.3)){ for(const [x,z,r] of UG_PITS) czMapDot(g,focus,yaw,{x,z},'#000',Math.max(3,r*.5)); for(const A of Object.values(UG_ARRIVE)) czMapDot(g,focus,yaw,A,'#ffc840',3.5); }
  if(czMine('rustgate')&&boxK(focus.x,focus.z,RUINS,10)>.3) for(const c of CREATURES) if(c.vk==='rustedsentinel'&&!c.dead&&dxz(c.pos,focus)<far) czMapDot(g,focus,yaw,c.pos,'#c8641e',3); }; }

// ======================================================================= every frame : the guardians' flags, the banners, the neon, the altar, the zone names
let czT=0;
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='title') return r; czT-=dt;
    if(CZ8.neon){ const N=CZ8.neon; N.t-=dt; if(N.t<=0){ N.t=Math.random()<.15?.05+Math.random()*.1:.4+Math.random()*2.4; N.on=N.t<.2?!N.on:true; } N.m.emissiveIntensity=N.on===false?.15:N.k; if(CZ8.neonL) CZ8.neonL.power=N.on===false?2:20; }
    czDeckGuard(); czKeepOut();
    if(czT<=0){ czT=.5; czGuardSync(); if(CZ8.banners) CZ8.banners.visible=czMine('redmourn');
      if(czMine('redmourn')&&GAME.state==='play'&&!player.dead&&S.st.czAltarDay!==wpDay()&&boxK(player.pos.x,player.pos.z,BLOODQ,14)>.5&&STATS_READY&&S.hp>0&&S.hp<heroMaxHp()*((CZ.altar||{}).low_pct??30)/100)
        czAltarHeal('<b>Redmourn\'s altar</b> burns red far away. <b>Your Life is full.</b> (Once a day.)'); }
    return r; }; }
{ const _zn=zoneName; zoneName=function(p){ for(const id of CZ_IDS){ const c=CABINS[id]; if(c&&c.inside&&c.inside(p)) return c.def.name.toUpperCase(); } return _zn(p); }; }
console.log('[29z] cabins placed :',CZ_IDS.filter(id=>CABINS[id]).length,'of',CZ_IDS.length,'· pockets',ROOMS.filter(r=>r.pocket).length,'· Lampwick at',Math.round(LAMPWICK.x),Math.round(LAMPWICK.z));

// ======================================================================= ?play&cabinprobe : for each of the 10 cabins, the whole loop (prints [cz] lines, then [cz] DONE)
// placed · the wake point is inside, free, on the floor · before : not for sale · the guardian falls (the real one, through killCreature) · bought at the Land Office ·
// Life back in 3 s · woken up there · the door (pockets) or the ladder (Crookbough) · teleported from Thornhollow and back
if(new URLSearchParams(location.search).has('cabinprobe')) setTimeout(async()=>{ const L=(...a)=>console.log('[cz]',...a), sim=n=>__sdf.sim(n), talk=()=>{ while(UI.dlg) nextLine(); }, wait=ms=>new Promise(r=>setTimeout(r,ms));
  const where=()=>{ const p=player.pos; return `${p.x.toFixed(1)},${p.z.toFixed(1)} y${p.y.toFixed(2)}`; }, ground=()=>Math.abs(player.pos.y-hAt(player.pos.x,player.pos.z));
  let nOK=0; const fade0=BLD.teleport.fade_s;
  try{ __sdf.hold(true); BLD.teleport.fade_s=.3; S.st.thornFound=S.st.thornhollowFound=true; S.st.owned.thornhollow=true; S.st.thornLit=true; const TH=CABINS.thornhollow;
    for(const id of CZ_IDS){ const c=CABINS[id], bad=[], note=[]; const chk=(ok,w)=>{ if(!ok) bad.push(w); };
      try{
        if(!c||!c.pos||!c.wake||!c.inside||!c.plate){ L(id,'FAIL not placed'); continue; }
        const why0=bldCanBuy(id); chk(why0==='You have never set foot there.','before : '+why0);
        bldPutHero(c.wake.p,c.wake.h,c.pocket||null); sim(20); const p=player.pos;
        chk(c.inside(p),'wake not inside'); chk(!solidAt(p.x,p.z,.3),'stuck in a solid'); chk(ground()<.06,'not on the floor '+ground().toFixed(2)); chk(dxz(p,c.wake.p)<.35,'pushed '+dxz(p,c.wake.p).toFixed(2));
        note.push('at '+Math.round(c.pos.x)+','+Math.round(c.pos.z)+' floor y'+p.y.toFixed(1));
        bldVisited(id); const why1=bldCanBuy(id); chk(/^Beat /.test(why1),'after visit : '+why1);
        // the guardian : the real creature, through killCreature
        let gd='?'; if(id==='highcairn'){ const W=PK8.wardens||[]; for(const w of W) if(!w.dead) killCreature(w); gd=W.length+' wardens'; }
        else { const g=CZ8.guards[id]; if(g){ if(g.dead){ g.dead=false; } killCreature(g); gd=(g.bk||g.vk||g.kind); } else gd='none'; }
        czGuardSync(); chk(!!S.st.guardians[id],'guardian not beaten ('+gd+')'); note.push('guard '+gd);
        S.money=(S.money||0)+c.def.price; for(const [k,n] of Object.entries(c.def.mats||{})) S.mat[k]=(S.mat[k]||0)+n;
        chk(bldCanBuy(id)==='','still : '+bldCanBuy(id)); loBuy(id); talk(); chk(bldOwned(id),'not bought'); bldClose&&bldClose();
        bldPutHero(V3(c.pos.x+40,0,c.pos.z+40),0,null); sim(2);   // walk in from outside, as after the Land Office
        S.hp=10; player.fightT=0; player.lastHurt=0; bldPutHero(c.wake.p,c.wake.h,c.pocket||null); sim(220); if(S.hp<heroMaxHp()-1) L('debug near',CREATURES.filter(q=>!q.dead&&dxz(q.pos,player.pos)<12).map(q=>(q.vk||q.kind)+'@'+q.pos.x.toFixed(1)+','+q.pos.y.toFixed(1)+','+q.pos.z.toFixed(1)+' '+q.state).join(' | '),'hero',where());
        chk(S.hp>=heroMaxHp()-1,'no heal '+Math.round(S.hp)); chk(S.st.lastCabin===id,'lastCabin '+S.st.lastCabin);
        note.push('heal '+Math.round(S.hp)+'/'+heroMaxHp());
        bldWake=true; spawnPlayer(); sim(2); const wk=c.inside(player.pos); chk(wk,'woke up outside '+where()); if(wk) note.push('wakes inside');
        if(c.pocket){ const D=CZ8.doors[id]; bldPutHero(D.out.out,D.out.h,null); sim(2); D.outI.act(); await wait(1300); sim(2); chk(BLDROOM.pocket===null&&ground()<.06,'out door : '+where());
          D.inI.act(); await wait(1300); sim(5); chk(c.inside(player.pos),'in door : '+where()); note.push('door ok'); }
        if(id==='crookbough'){ const K=CZ8.crook; bldPutHero(K.foot,0,null); sim(2); chk(player.pos.y<K.fy-2,'ladder foot not on the ground'); bldDoorTo(K.top,0,null); await wait(1300); sim(5); chk(Math.abs(player.pos.y-K.fy)<.06,'ladder top : '+where()); note.push('ladder ok'); }
        bldPutHero(TH.wake.p,TH.wake.h,null); sim(5); player.lastHurt=0; tpGo('thornhollow',id); await wait(800); sim(5);
        chk(c.inside(player.pos)&&ground()<.06,'tp there : '+where()+(c.pocket?' pocket '+(BLDROOM.pocket&&BLDROOM.pocket.id):'')); chk(!solidAt(player.pos.x,player.pos.z,.3),'tp there : in a solid');
        player.lastHurt=0; tpGo(id,'thornhollow'); await wait(800); sim(5); chk(TH.inside(player.pos)&&!BLDROOM.pocket,'tp back : '+where()); note.push('tp there and back');
      }catch(e){ bad.push('ERROR '+e.message+' '+(e.stack||'').split('\n')[1]); }
      if(!bad.length) nOK++; L(id,bad.length?'FAIL '+bad.join(' ; '):'OK','·',note.join(' · ')); }
  }catch(e){ L('ERROR',e.message,(e.stack||'').split('\n')[1]); }
  BLD.teleport.fade_s=fade0; L('DONE',nOK+'/'+CZ_IDS.length,'ok'); },+(new URLSearchParams(location.search).get('czt')||1500));
// ?play&probe&czshot=<id>[&inside] : stand outside a cabin (or inside, with "inside") for a headless screenshot ; cx,cy,cz move the camera (cabin frame)
{ const q=new URLSearchParams(location.search), id=q.get('czshot'); if(id) setTimeout(()=>{ const c=CABINS[id]; if(!c) return; __sdf.hold(true); S.st.owned[id]=true;
  if(q.has('inside')) bldPutHero(c.wake.p,c.wake.h+(+q.get('turn')||0),c.pocket||null);
  else { const a=+q.get('a')||0, d=+q.get('d')||16, x=c.pos.x+Math.sin(a)*d, z=c.pos.z+Math.cos(a)*d; bldPutHero(V3(x,0,z),a+Math.PI,null); }
  __sdf.sim(200); if(!q.has('inside')){ const y=hAt(player.pos.x,player.pos.z); camera.position.set(player.pos.x+Math.sin(+q.get('a')||0)*(+q.get('back')||6),y+(+q.get('up')||4),player.pos.z+Math.cos(+q.get('a')||0)*(+q.get('back')||6)); camera.lookAt(c.pos.x,c.pos.y+(+q.get('ly')||3),c.pos.z); }
  __sdf.draw(); console.log('[cz] shot',id); },+(q.get('czt')||1500)); }

// ===================== 25 BLOOD QUARTER : The Blood Quarter (7.7), the kingdom's quarter of blood, doc north-west, far from everything.
// Red earth, black trees, red mist (it costs 2 Life a second : you need lifesteal, or a lot of Life). Fortifications all along the Random Forest
// side : you get in at one of the two barrages (beat its Khemdeck guards, or carry stolen Khemdeck parts so they let you by).
// Inside : the black forest, the Khemdeck camp (Rusk Khemdeck, the Iron Mouth, in his ring of tanks), The Crimson Keep, Redmourn House (the
// Khemdeck Warlord in its yard), The Red Sap Press, the 12 blood huts, and the clearing of the tallest black tree (The Walking Tree, some nights).
// Sister Carmine's chapel (the linen house) is built in 28_linen8.js.
const BQV=()=>(BAL.world8&&BAL.world8.bloodq)||{};
const inBQ=(x,z,k=.5)=>boxK(x,z,BLOODQ,14)>k;
ZONES8.unshift({name:'THE CARMINE CHAPEL',test:p=>dxz(p,CARMINE)<10},{name:'THE CRIMSON KEEP',test:p=>dxz(p,CRIMSON_KEEP)<34},{name:'THE KHEMDECK CAMP',test:p=>dxz(p,KHEMCAMP)<KHEMCAMP.r+6},{name:'REDMOURN HOUSE',test:p=>dxz(p,REDMOURN)<20},
  {name:'THE RED SAP PRESS',test:p=>dxz(p,SAP_PRESS)<16},{name:'THE TALLEST BLACK TREE',test:p=>dxz(p,WALKTREE)<WALKTREE.r+8},{name:'THE BARRAGES',test:p=>inBQ(p.x,p.z,.05)&&Math.abs(p.x-BQ_WALL_X)<22},
  {name:'THE BLOOD QUARTER',test:p=>inBQ(p.x,p.z)});
BIOME_ATMO.push({id:'bloodq',box:BLOODQ,e:30,fog:[0x5a1a1e,0x2a0a0e],dens:[.0125,.018],sky:0x8a3a20,mist:0x7a2a1e,hemi:.95,moon:.6,top:0x6a2a18,stars:0});   // red mist, a copper sky even at noon : never blue
Object.assign(FABRICS,{bloodsilk:{n:'Blood Silk',c:0x8a0a14,r:3,say:'From a Blood Crow\'s nest. Dark red, and warm.'},blackbark:{n:'Blackbark',c:0x0a0808,r:3,say:'Bark of a black tree, smooth as obsidian.'},
  khemmetal:{n:'Khemdeck Metal',c:0x5a5a3a,r:3,mineral:true,say:'Welded scrap from an old tank. The dwarves must recast it before you can sew it.'},heartwood:{n:'Walking Tree Heartwood',c:0xff2a2a,r:4,say:'It still beats, very slowly.'},
  redsap:{n:'Red Sap',c:0x9a1a1a,r:1,say:'The black trees bleed it. The Khemdeck run their engines on it.'},bleederteeth:{n:'Bleeder Teeth',c:0xe8d8b8,r:1,mineral:true,say:'For the Khemdeck Sawaxe.'},
  khemleather:{n:'Khemdeck Red Leather',c:0x6a1a14,r:1,say:'Red-dyed hide from the Khemdeck huts.'},khemengine:{n:'Khemdeck Engine',c:0x4a4a42,r:2,mineral:true,say:'A small two-stroke engine. It still coughs.'},
  khemparts:{n:'Khemdeck Parts',c:0x6a6a52,r:1,mineral:true,say:'Bolts, chain links, a painted claw mark. The Khemdeck know their own.'},tankengine:{n:'Tank Engine',c:0x3a3a34,r:3,mineral:true,say:'A whole tank engine, and it runs. Rusk would want this.'}});
Object.assign(VDOT,{bloodcrow:'#ff4a4a',bleeder:'#c83a3a',khemwarrior:'#c8b070',khemwarlord:'#ffb070',ruskkhemdeck:'#ffd070',walkingtree:'#ff2a2a'});
const BQM={black:new THREE.MeshPhongMaterial({color:0x0a0808,specular:0x5a3030,shininess:70,flatShading:true}),redleaf:new THREE.MeshLambertMaterial({color:0x4a0a10,flatShading:true}),
  rust:MC(0x6a3a22),rust2:MC(0x4a2a1a),khaki:MC(0x5a5a3a),stone:MC(0x1a1416),redstone:MC(0x4a1a1a),wood:MC(0x2a1a14),sap:glowMat(0x3a0606,0xb01818,1.4),banner:MC(0x8a0a10),
  bone:MC(0xd8c8a8),flesh:MC(0x8a1a1a),iron:MC(0x2a2826),lamp:glowMat(0x3a2a10,0xfff0c0,2.4)};
const BQ8={fx:null,camp:[],gates:[[],[]],crows:[],bleeders:[],rusk:null,lord:null,tree:null,huts:[],shelter:[]};
const bqGive=(k,n=1)=>{ S.mat[k]=(S.mat[k]||0)+n; const f=FABRICS[k]; toast(f.r,(n>1?n+' × ':'')+f.n,f.say||''); if(typeof renderInv==='function') renderInv(); SFX.loot&&SFX.loot(); };
const bqDay=()=>st8().nightN||0;
function bqChase(c,dt,dx,dz,d,speed,stop){ vFace(c,dx,dz,dt,5); if(speed>0&&d<=stop) return 0; const l=d||1, s=speed*dt; c.pos.x+=dx/l*s; c.pos.z+=dz/l*s; return Math.abs(speed); }   // walk at you (or back away with a negative speed)
const bqFree=(x,z,c=2)=>inBQ(x,z,.85)&&freeGround(x,z,c)&&Math.abs(x-BQ_WALL_X)>10&&![KHEMCAMP,CRIMSON_KEEP,REDMOURN,SAP_PRESS,CARMINE].some(P=>dxz({x,z},P)<(P.r||16)+14)&&dxz({x,z},WALKTREE)>WALKTREE.r+4
  &&!BLOOD_HUTS.some(([hx,hz])=>Math.hypot(x-hx,z-hz)<9);

// ---------- the fortification : black logs and rusted sheet, heads on pikes, two guarded gates
const BQ_GATE=[];
{ const X=BQ_WALL_X, fr=new Frame(X,0,0,0);
  for(let z=BLOODQ.z0-10;z<=BLOODQ.z1+10;z+=2.4){ if(BQ_GATES.some(g=>Math.abs(z-g)<6.5)) continue; const y=hAt(X,z), lg=rnd()<.65;
    if(lg) fr.cyl(.45,.55,RS(7,9),BQM.black,0,y+3.6,z,6); else fr.box(.3,RS(6,7.5),2.5,pickS([BQM.rust,BQM.rust2]),0,y+3.2,z,1);
    if(rnd()<.06) fr.cyl(.05,.05,3,BQM.iron,-1.2,y+1.5,z,4); }
  for(let z=BLOODQ.z0-10;z<=BLOODQ.z1+10;z+=14){ if(BQ_GATES.some(g=>Math.abs(z-g)<10)) continue; addSolid(X,z+7,2,14.4,0,hAt(X,z)+9); }
  BQ_GATES.forEach((gz,i)=>{ const y=hAt(X,gz);
    for(const s of[-1,1]){ const tz=gz+s*7.5; fr.box(4,1.6,5,BQM.khaki,0,y+.8,tz,1); fr.box(3.4,1.4,4.4,BQM.rust,0,y+2.3,tz,1); fr.box(2.2,1,2.4,BQM.khaki,0,y+3.5,tz,1); fr.geo(G('bqBarrel',()=>new THREE.CylinderGeometry(.18,.22,3,6).rotateX(Math.PI/2)),BQM.iron,-1.4,y+3.6,tz,0,0,0,1,1,1,true);   // a gate tower : tank hulls welded on top of each other
      addSolid(X,tz,4.4,5.4,0,y+5); lightSrc(X+3,y+5,tz,0xfff0c0,30,.2); fr.box(.6,.4,.4,BQM.lamp,1,y+4.4,tz,0);
      for(let k=0;k<3;k++){ const pz=tz+s*(3.4+k*1.3); fr.cyl(.05,.05,3.4,BQM.iron,1.6,y+1.7,pz,4); fr.geo(G('bqHead',()=>new THREE.SphereGeometry(.17,6,5)),BQM.flesh,1.6,y+3.5,pz,0,0,0,1,1.15,1,false); } }   // heads on pikes
    const g=new THREE.Group(); g.position.set(X,y,gz); scene.add(g); for(let k=-2;k<=2;k++){ const m=new THREE.Mesh(G('bqGateL',()=>new THREE.CylinderGeometry(.32,.36,6,6)),BQM.black); m.position.set(0,3,k*1.95); g.add(m); }
    const bar=new THREE.Mesh(G('bqGateB',()=>new THREE.BoxGeometry(.4,.5,10)),BQM.rust); bar.position.y=4.4; g.add(bar);
    BQ_GATE[i]={g,sol:addSolid(X,gz,2,10,0,y+7),open:false,t:0,i}; }); }
const bqHasParts=()=>(S.mat.khemparts||0)>0;
function bqOpenGate(i,why){ const G0=BQ_GATE[i]; if(!G0||G0.open) return; G0.open=true; setSolid(G0.sol,false); (st8().bqGates=st8().bqGates||{})[i]=true; if(why) msg(why,2.6); beep(90,.8,'sawtooth',.04,0,.6); }

// ---------- the black trees : smooth and shining like obsidian, bare claws of branches or dark red leaves ; red sap runs from the cuts
const BQ_BARK=[];
{ const N=820, spots=scatter(N,{x0:BLOODQ.x0+8,x1:BLOODQ.x1-12,z0:BLOODQ.z0+8,z1:BLOODQ.z1-8},(x,z)=>bqFree(x,z,1.5),6.5);
  const bare=[0,1,2].map(i=>treeVariant('dead',i)), leafy=[0,1].map(i=>treeVariant('twisted',i)), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  const groups=new Map(); spots.forEach((s,i)=>{ const key=(i%5)+'|'+Math.floor(s.x/192)+'|'+Math.floor(s.z/192); let l=groups.get(key); if(!l) groups.set(key,l=[]); l.push(s); });
  groups.forEach((list,key)=>{ const vi=+key.split('|')[0], v=vi<3?bare[vi]:leafy[vi-3]; const it=new THREE.InstancedMesh(v.trunk,BQM.black,list.length); it.castShadow=true; it.receiveShadow=true;
    const il=v.leaves?new THREE.InstancedMesh(v.leaves,BQM.redleaf,list.length):null;
    list.forEach((s,j)=>{ const sc=RS(1.6,2.6); e.set(0,s.ry,0); q.setFromEuler(e); m4.compose(V3(s.x,hAt(s.x,s.z)-.3,s.z),q,V3(sc,sc*RS(1,1.3),sc)); it.setMatrixAt(j,m4); if(il) il.setMatrixAt(j,m4); TREES.push({x:s.x,z:s.z}); addSolid(s.x,s.z,.75*sc,.75*sc); s.sc=sc; });
    scene.add(it); farCull(it); if(il){ scene.add(il); farCull(il); } });
  const cutG=G('bqCut',()=>new THREE.BoxGeometry(.12,.7,.06)), cuts=new THREE.InstancedMesh(cutG,BQM.sap,spots.length); let k=0;
  for(const s of spots){ if(rnd()>.5) continue; const a=RS(0,6.28), r=.5*s.sc; m4.compose(V3(s.x+Math.sin(a)*r,hAt(s.x,s.z)+RS(.8,2),s.z+Math.cos(a)*r),q.setFromEuler(e.set(0,a,0)),V3(1,1,1)); cuts.setMatrixAt(k++,m4); }
  cuts.count=k; scene.add(cuts); farCull(cuts);
  for(const s of spots.filter((_,i)=>i%18===0)) BQ_BARK.push({x:s.x,z:s.z,day:-99});   // the trees you can strip : 2 Blackbark, once a week each
  for(const s of scatter(60,BLOODQ,(x,z)=>bqFree(x,z,2),20)){ const y=hAt(s.x,s.z), r=RS(.8,2); new Frame(s.x,y+.05,s.z,0).geo(G('bqPud',()=>new THREE.CircleGeometry(1,10).rotateX(-Math.PI/2)),BQM.sap,0,0,0,0,0,0,r,1,r*RS(.6,1),false); } }   // pools of red sap that glow
for(const B of BQ_BARK) addInteract({pos:V3(B.x,hAt(B.x,B.z),B.z),r:1.9,label:()=>bqDay()-B.day>=(BQV().blackbark_days||7)?'Strip the black bark':'(Stripped. It grows back in a week.)',
  act:()=>{ if(bqDay()-B.day<(BQV().blackbark_days||7)){ msg('The bark is still raw here. Come back in a week.',1.8); return; } B.day=bqDay(); bqGive('blackbark',BQV().blackbark_per_tree||2); SFX.slash&&SFX.slash(); }});
// the tallest black tree (120 m), touching the clouds : a landmark from the whole quarter
{ const T=WALKTREE, x=T.x+T.r*.2, z=T.z-T.r*.9, y=hAt(x,z), fr=new Frame(x,y,z,0);
  fr.geo(G('bqTall',()=>jitter(new THREE.CylinderGeometry(1.6,4.4,120,9,12),.25)),BQM.black,0,60,0,0,0,0,1,1,1,true); addSolid(x,z,8,8,0,y+120);
  for(let i=0;i<14;i++){ const h=RS(40,112), a=RS(0,6.28), l=RS(8,20); fr.geo(G('bqClaw',()=>new THREE.ConeGeometry(.6,1,5).translate(0,.5,0)),BQM.black,Math.sin(a)*1.5,h,Math.cos(a)*1.5,Math.cos(a)*1.1,0,-Math.sin(a)*1.1,1.2,l,1.2,false); }
  lightSrc(x,y+3,z+3,0xb01818,14,.4); }

// ---------- the Khemdeck camp : palisades of rusted sheet and black logs, tank carcasses welded into towers, crackling radios on poles,
// floodlights, pumps sucking sap out of the trees, black smoke. Rusk's ring of tanks in the middle, his throne on the tallest tower
const BQ_RADIOS=[], BQ_SMOKE=[];
function bqTank(fr,x,y,z,ry,tiers=1,tilt=0){ for(let k=0;k<tiers;k++){ const yy=y+k*2.4, r=ry+k*.7; fr.box(4.4,1.4,2.8,k%2?BQM.rust:BQM.khaki,x,yy+.8,z,1,tilt,r,0); fr.box(2.4,1,2,BQM.rust2,x,yy+1.9,z,1,0,r,0);
  fr.geo(G('bqBarrel',()=>new THREE.CylinderGeometry(.18,.22,3,6).rotateX(Math.PI/2)),BQM.iron,x+Math.sin(r+1.57)*1.6,yy+2,z+Math.cos(r+1.57)*1.6,0,r+1.57,0,1,1,1,false); } }
const RUSK_TOWER={x:RUSK_RING.x-RUSK_RING.r-4,z:RUSK_RING.z,h:4*2.4+.4};
{ const C=KHEMCAMP, y=hAt(C.x,C.z), fr=new Frame(C.x,y,C.z,0);
  for(let i=0;i<60;i++){ const a=i/60*6.28; if(Math.abs(angDiff(a,Math.PI/2))<.22) continue; const x=Math.sin(a)*C.r, z=Math.cos(a)*C.r;   // the palisade, open toward the doc east gate
    if(i%3) fr.box(.3,RS(4.5,6),4.4,pickS([BQM.rust,BQM.rust2]),x,2.6,z,1,0,a,0); else fr.cyl(.4,.5,RS(6,7.5),BQM.black,x,3.2,z,6); }
  for(let i=0;i<20;i++){ const a=i/20*6.28; if(Math.abs(angDiff(a,Math.PI/2))<.25) continue; addSolid(C.x+Math.sin(a)*C.r,C.z+Math.cos(a)*C.r,2,7.4,a,y+7); }
  for(const [a,tiers] of [[.4,3],[2.2,2],[3.6,3],[5.2,2]]){ const x=Math.sin(a)*(C.r-7), z=Math.cos(a)*(C.r-7); bqTank(fr,x,0,z,a,tiers); addSolid(C.x+x,C.z+z,4.6,4.6,a,y+tiers*2.4+1);   // towers of tanks
    lightSrc(C.x+x,y+tiers*2.4+2,C.z+z,0xfff0c0,34,.15); fr.box(.7,.5,.5,BQM.lamp,x,tiers*2.4+1.6,z,0); }
  for(let i=0;i<14;i++){ const a=i/14*6.28; if(Math.abs(angDiff(a,Math.PI/2))<.3) continue; const x=Math.sin(a)*RUSK_RING.r, z=Math.cos(a)*RUSK_RING.r; bqTank(fr,x,0,z,a+1.57,1,RS(-.12,.12)); addSolid(C.x+x,C.z+z,4.4,2.8,a+1.57,y+3); }   // Rusk's ring of tanks
  { const T=RUSK_TOWER, lx=T.x-C.x, lz=T.z-C.z; bqTank(fr,lx,0,lz,0,4); fr.box(1.2,1.6,1.1,BQM.iron,lx,T.h+.8,lz,1); fr.box(1.3,.3,1.2,BQM.banner,lx,T.h+.2,lz,1); addSolid(T.x,T.z,4.6,4.6,0,y+T.h);   // the throne : a tank seat on the highest tower
    fr.box(.4,.4,.2,BQM.iron,lx+.8,T.h+1.2,lz,0); }
  for(let i=0;i<5;i++){ const a=i/5*6.28+.6, x=Math.sin(a)*(C.r-14), z=Math.cos(a)*(C.r-14); fr.cyl(.08,.1,6,BQM.iron,x,3,z,5); fr.box(.6,.4,.3,BQM.khaki,x,5.6,z,1); BQ_RADIOS.push(V3(C.x+x,y+5.6,C.z+z)); }   // radios on poles
  for(let i=0;i<4;i++){ const a=i/4*6.28+1.1, x=Math.sin(a)*(C.r-10), z=Math.cos(a)*(C.r-10); fr.box(1.6,2.4,1.6,BQM.rust2,x,1.2,z,1); fr.cyl(.25,.3,5,BQM.iron,x,4.4,z,6); BQ_SMOKE.push(V3(C.x+x,y+7,C.z+z)); }   // pumps and their smoke
  for(let i=0;i<3;i++){ const a=i/3*6.28+2.6, x=Math.sin(a)*(C.r+6), z=Math.cos(a)*(C.r+6); fr.box(.8,.8,.8,BQM.rust,x,.6,z,1); fr.cyl(.12,.12,Math.hypot(x,z)*.2,BQM.iron,x*.95,1.2,z*.95,5); } }   // the sap pumps on the trees outside
const BQ_ENGINE={pos:(()=>{ const a=2.2, x=KHEMCAMP.x+Math.sin(a)*(KHEMCAMP.r-7)+3.4, z=KHEMCAMP.z+Math.cos(a)*(KHEMCAMP.r-7); return V3(x,hAt(x,z),z); })()};
addInteract({pos:BQ_ENGINE.pos,r:2.4,when:()=>!st8().tankEngine,label:()=>'Search the tank carcass',act:()=>{ st8().tankEngine=true; say('',['(Under the rusted plates, an engine. Whole. You turn the crank : it coughs, then runs.)']); bqGive('tankengine'); }});
// ---------- The Crimson Keep : black stone and Khemdeck metal, red banners, chains. A boss place behind a 1 s fade (who waits there : later)
{ const K=CRIMSON_KEEP, y=hAt(K.x,K.z), fr=new Frame(K.x,y,K.z,-Math.PI/2);
  fr.box(36,16,3,BQM.stone,0,8,-8,2); fr.box(3,16,30,BQM.stone,-17,8,6,2); fr.box(3,16,30,BQM.stone,17,8,6,2); fr.box(36,22,3,BQM.stone,0,11,20,2); fr.box(20,26,14,BQM.stone,0,13,10,2);   // walls and the keep
  for(const s of[-1,1]){ fr.cyl(4,4.6,24,BQM.stone,s*17,12,-8,8); fr.geo(G('bqSpire',()=>new THREE.ConeGeometry(5,8,8)),BQM.iron,s*17,28,-8,0,0,0,1,1,1,true); fr.box(2.6,8,.2,BQM.banner,s*7,10,-9.7,0); }
  fr.box(6,8,.6,BQM.iron,0,4,-9.6,1); for(let k=0;k<6;k++) fr.cyl(.08,.08,6,BQM.iron,-2.5+k,9,-9.8,4);   // the iron door and its chains
  for(const [w,d,dx,dz] of [[36,3,0,-8],[3,30,-17,6],[3,30,17,6],[36,3,0,20],[20,14,0,10]]) addSolid(K.x-dz,K.z+dx,d,w,0,y+16);
  lightSrc(K.x+12,y+4,K.z,0xff3a2a,26,.6); }
addInteract({pos:V3(CRIMSON_KEEP.x+10.5,hAt(CRIMSON_KEEP.x+10.5,CRIMSON_KEEP.z),CRIMSON_KEEP.z),r:3,label:()=>'The Crimson Keep',act:()=>say('',['(An iron door in black stone. Chains hang across it, and something big breathes on the other side.)','(Not yet.)'])});
// ---------- Redmourn House : dark red stone, iron shutters, torn Khemdeck banners (your cabin here one day, 6.4). The Warlord holds the yard
{ const R=REDMOURN, y=hAt(R.x,R.z), fr=new Frame(R.x,y,R.z,.3);
  fr.box(12,7,9,BQM.redstone,0,3.5,0,1); fr.geo(G('bqRoof',()=>new THREE.ConeGeometry(9,4,4).rotateY(Math.PI/4)),BQM.stone,0,9,0,0,0,0,1.05,1,.8,true);
  for(const s of[-1,1]){ fr.box(1.4,1.8,.2,BQM.iron,s*3.5,4,4.6,0); fr.box(1.6,4,.15,BQM.banner,s*5,4.6,4.62,0); } fr.box(3,3.4,2,BQM.wood,0,1.7,5.4,1); fr.box(1.8,2.6,.2,BQM.iron,0,1.3,6.42,0);   // the porch and its curtain
  addSolid(R.x,R.z,12,9,.3,y+7); for(let i=0;i<10;i++){ const a=i/10*6.28; fr.cyl(.15,.15,1.6,BQM.iron,Math.sin(a)*13,.8,Math.cos(a)*13+4,4); } }
addInteract({pos:V3(REDMOURN.x+2,hAt(REDMOURN.x,REDMOURN.z),REDMOURN.z+7),r:2.6,label:()=>'Redmourn House',act:()=>say('',['(Dark red stone, iron shutters. Khemdeck banners on the walls : you would hang yours instead.)','(One day it could be yours. Not yet.)'])});
// ---------- The Red Sap Press : an old wooden press, the red sap runs into vats. The sap seller
{ const P=SAP_PRESS, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,.8);
  fr.box(10,.3,8,BQM.wood,0,.15,0,1); for(const [x,z] of [[-4.6,-3.6],[4.6,-3.6],[-4.6,3.6],[4.6,3.6]]) fr.box(.4,5,.4,BQM.wood,x,2.5,z,1); fr.box(10.4,.4,8.4,BQM.wood,0,5.2,0,1);
  fr.box(3,3.6,3,BQM.wood,0,1.8,-1,1); fr.cyl(.25,.25,4,BQM.iron,0,4.2,-1,6); fr.box(4,.3,.3,BQM.wood,0,4.6,-1,0);   // the press and its screw
  for(const [x,z] of [[-3,2.4],[0,2.6],[3,2.4]]){ fr.cyl(1,1.1,1.2,BQM.wood,x,.6,z,10); fr.geo(G('bqVat',()=>new THREE.CircleGeometry(.92,10).rotateX(-Math.PI/2)),BQM.sap,x,1.21,z,0,0,0,1,1,1,false); }
  addSolid(P.x,P.z,3.4,3.4,.8,y+4); lightSrc(P.x,y+3,P.z,0xff5a3a,18,1); }
{ const P=SAP_PRESS, n=npc8('The Sap Seller',{skin:0xc8a088,hair:0x3a2a20,hairStyle:'short',top:'robe',topC:0x6a1a14,bottom:'hose',botC:0x2a1a14,age:2,dirt:2},P.x+3.5,P.z-3,-.8);
  n.talk.act=()=>say('The Sap Seller',['Red Sap, fresh off the press. '+(BQV().sap_price||40)+' a flask.','The Khemdeck buy it by the barrel. Their saws drink it.']);
  addInteract({pos:V3(P.x+4.5,hAt(P.x,P.z),P.z-2),r:2.2,label:()=>'Buy Red Sap ('+(BQV().sap_price||40)+' $)',act:()=>{ const c=BQV().sap_price||40; if((S.money||0)<c){ msg('Not enough money.',1.6); return; } S.money-=c; renderMoney(); bqGive('redsap'); }}); }

// ---------- the 12 blood huts (on rentre direct) : inside, a bit of everything : loot, enemies, traps, decor, mixed at random
const BQ_TRAPS=[];
function bqHut(x,z,ry,kind){ const y=hAt(x,z), fr=new Frame(x,y,z,ry), W=6, D=6, H=3.2, at=(lx,lz)=>[x+Math.cos(ry)*lx+Math.sin(ry)*lz,z-Math.sin(ry)*lx+Math.cos(ry)*lz];
  fr.box(W,.2,D,BQM.wood,0,.1,0,1); fr.box(.25,H,D,BQM.wood,-W/2,H/2,0,1); fr.box(.25,H,D,BQM.wood,W/2,H/2,0,1); fr.box(W,H,.25,BQM.wood,0,H/2,-D/2,1);
  for(const s of[-1,1]) fr.box(1.9,H,.25,BQM.wood,s*2.05,H/2,D/2,1);   // the front, with a doorway
  fr.geo(G('bqHutRoof',()=>new THREE.ConeGeometry(5,2.2,4).rotateY(Math.PI/4)),BQM.black,0,H+1.1,0,0,0,0,1.02,1,1.02,true);
  for(const [lx,lz,w,d] of [[-W/2,0,.5,D],[W/2,0,.5,D],[0,-D/2,W,.5],[-2.05,D/2,1.9,.5],[2.05,D/2,1.9,.5]]){ const [sx,sz]=at(lx,lz); addSolid(sx,sz,w,d,ry,y+H); }
  const L=lightSrc(...(()=>{ const [lx,lz]=at(0,0); return [lx,y+2.4,lz]; })(),0xff5a2a,10,1.2); fr.box(.25,.3,.25,BQM.lamp,0,2.6,-D/2+.3,0);
  const H8={x,z,ry,kind,at,chest:null,day:-99};
  const pick=kind||pickS(['mix','mix','mix']), chest=kind==='butcher'||kind==='smoke'||(kind===0&&rnd()<.6), trap=kind==='tapper'||(kind===0&&rnd()<.5), foe=kind==='butcher'||kind==='smoke'?kind:(kind===0&&rnd()<.4?pickS(['bleeder','warrior']):null);
  if(kind==='butcher'||(kind===0&&rnd()<.4)) for(let k=0;k<3;k++){ fr.cyl(.03,.03,.9,BQM.iron,-1.6+k*1.6,H-.45,-1.2,4); fr.geo(G('bqCarc',()=>new THREE.SphereGeometry(.4,7,5).scale(1,1.8,.7)),BQM.flesh,-1.6+k*1.6,H-1.6,-1.2,0,k,0,1,1,1,false); }   // carcasses
  if(kind==='tapper'||(kind===0&&rnd()<.4)) for(let k=0;k<4;k++){ fr.cyl(.28,.24,.5,BQM.wood,-2+k*.7,.45,-2.2,8); fr.geo(G('bqBuck',()=>new THREE.CircleGeometry(.25,8).rotateX(-Math.PI/2)),BQM.sap,-2+k*.7,.71,-2.2,0,0,0,1,1,1,false); }   // buckets of Red Sap
  if(kind==='smoke'||(kind===0&&rnd()<.35)){ for(let k=0;k<3;k++) fr.box(1.2,1.4,.05,pickS([BQM.flesh,MC(0x6a4a3a)]),-1.6+k*1.6,1.9,-2.6,1); H8.smoke=true; }   // hides drying in red smoke
  if(chest){ const [cx,cz]=at(1.8,-1.8); fr.box(1.1,.7,.7,kind==='smoke'?BQM.wood:BQM.rust2,1.8,kind==='smoke'?.05:.35,-1.8,1); H8.chest=V3(cx,y,cz); }   // a chest (the smokehouse's is under the floor)
  if(trap){ const lx=pickS([-1,0,1]), lz=pickS([.6,1.4]), [tx,tz]=at(lx,lz); BQ_TRAPS.push({x:tx,z:tz,arm:0}); fr.geo(G('bqStraw',()=>new THREE.CircleGeometry(.7,8).rotateX(-Math.PI/2)),MC(0x8a7a40),lx,.21,lz,0,0,0,1,1,1,false); }   // a jaw trap under the straw
  H8.foe=foe; if(kind==='tapper'){ const [sx,sz]=at(-1.6,-1.6); H8.sap=V3(sx,y,sz); }
  BQ8.huts.push(H8); BQ8.shelter.push({x,z,r:2.8}); return H8; }
for(const [x,z,ry,k] of BLOOD_HUTS) bqHut(x,z,ry,k);
const HUT_NAMES={butcher:'The Butcher\'s Hut',tapper:'The Sap Tapper\'s Hut',smoke:'The Hunter\'s Smokehouse'};
for(const H of BQ8.huts){ if(HUT_NAMES[H.kind]) ZONES8.unshift({name:HUT_NAMES[H.kind].toUpperCase(),test:p=>Math.hypot(p.x-H.x,p.z-H.z)<3.2});
  if(H.chest) addInteract({pos:H.chest,r:1.8,label:()=>bqDay()===H.day?'(Empty)':H.kind==='smoke'?'Lift the loose board':'Open the chest',act:()=>{ if(bqDay()===H.day){ msg('Empty. Come back another day.',1.6); return; } H.day=bqDay();
    const L=BQV().hut_loot||{money:[20,90],fabric_chance:.5}, m=Math.round(vRS(L.money[0],L.money[1])); S.money=(S.money||0)+m; renderMoney(); msg('+'+m+' $',1.4);
    if(rnd()<L.fabric_chance) bqGive(H.kind==='butcher'?pickS(['khemleather','khemleather','redsap']):pickS(['khemleather','redsap','redsap','bleederteeth','blackbark','bloodsilk'])); }});
  if(H.sap) addInteract({pos:H.sap,r:1.6,when:()=>H.sapDay!==bqDay(),label:()=>'Take the Red Sap',act:()=>{ H.sapDay=bqDay(); bqGive('redsap',2); }}); }
const bqSheltered=p=>BQ8.shelter.some(s=>Math.hypot(p.x-s.x,p.z-s.z)<s.r)||dxz(p,SAP_PRESS)<5||dxz(p,CARMINE)<9;

// =====================================================================================================================
// ---------- bodies
function makeCrow(){ const g=new THREE.Group(), u=g.userData, f=MBM(0x0e0a0c,0x1a0204), body=new THREE.Group(); g.add(body); u.body=body; g.scale.setScalar(1.25);
  part(G('crB',()=>new THREE.SphereGeometry(.32,8,6).scale(1,.8,1.6)),f,0,0,0,body); part(G('crH',()=>new THREE.SphereGeometry(.18,7,5)),f,0,.12,.5,body); part(G('crBk',()=>new THREE.ConeGeometry(.06,.3,5).rotateX(Math.PI/2)),MBM(0x5a0a0e),0,.08,.74,body);
  for(const x of[-1,1]) part(G('crE',()=>new THREE.SphereGeometry(.03,5,4)),glowMat(0x200000,0xff2020,1.6),x*.09,.17,.62,body);
  u.wings=[-1,1].map(s=>{ const w=new THREE.Group(); w.position.set(s*.22,.08,0); body.add(w); part(G('crW',()=>new THREE.BoxGeometry(.9,.04,.5).translate(.45,0,0)),f,0,0,0,w).scale.x=s; return w; });
  part(G('crT',()=>new THREE.BoxGeometry(.26,.04,.4)),f,0,0,-.55,body); return g; }
function animCrow(g,dt,t,fly){ const u=g.userData; u.ph=(u.ph||0)+dt*(fly?14:3); u.wings.forEach((w,i)=>w.rotation.z=(i?-1:1)*(fly?Math.sin(u.ph)*.8:.9)); }
const BLEED_M=MBM(0x8a1a1a,0x1a0000);
function makeBleeder(){ const g=makeQuad({kind:'wolf',h:.95,mat:BLEED_M,eye:0x2a0606}), u=g.userData; g.scale.setScalar(1.15);
  const W=MBM(0xe8d8b8); if(u.head){ for(let i=0;i<6;i++) part(G('blT',()=>new THREE.ConeGeometry(.03,.12,4)),W,-.1+i*.04,-.08,.3,u.head).rotation.x=Math.PI; } return g; }
function khemLook(female){ return {cls:'poor',female,skin:pickS([0xc8a088,0xa07858,0xd8b090]),hair:0x1e1814,eye:'#e8e8e0',hairStyle:'short',age:1,build:'muscle',top:'armor',topC:0x5a5a3a,bottom:'armor',botC:0x3a3a2a,fab:'twill',ragged:true}; }
function makeKhem(bow,sc=1){ const g=mireHuman(khemLook(rnd()<.35),sc); const W=new THREE.Group(); g.add(W); W.position.set(.42,1.05,.2);
  if(bow){ part(G('khBow',()=>new THREE.BoxGeometry(.9,.08,.12)),BQM.iron,0,.2,.2,W); part(G('khMot',()=>new THREE.BoxGeometry(.2,.2,.3)),BQM.rust,0,.1,0,W); }
  else { part(G('khSaw',()=>new THREE.BoxGeometry(.08,.2,1.1).translate(0,0,.4)),BQM.iron,0,0,0,W); part(G('khChain',()=>new THREE.BoxGeometry(.1,.26,.8).translate(0,0,.6)),BQM.rust,0,.05,0,W); }
  part(G('khTank',()=>new THREE.CylinderGeometry(.14,.14,.6,6)),BQM.sap,-.0,1.25,-.3,g); part(G('khRadio',()=>new THREE.BoxGeometry(.16,.2,.08)),BQM.khaki,-.25,.95,.12,g);
  part(G('khHelm',()=>new THREE.SphereGeometry(.17,8,6)),BQM.khaki,0,1.72*sc,.02,g); g.userData.weapon=W; return g; }

// ---------- Blood Crow : a flock of 5 to 8 circles over you, then they dive one by one. Peck (+ bleeding) on the ground a little, then back up
function crowBrain(c,dt,t,dx,dz,d){ const B=VB('bloodcrow'), M=B.moves, F=c.flock;
  const sees=!player.dead&&dxz(player.pos,c.home)<M.leash_m&&(c.seen||d<M.sight_m||F.seen);
  if(!sees){ c.seen=false; F.seen=false; c.mode='perch'; c.yOff=lerp(c.yOff||0,0,Math.min(1,dt*2)); if(vHome(c,dt,M.speed_mps*.5)>2) return [M.speed_mps*.5,1]; return [vWander(c,dt,3,.6),0]; }
  c.seen=true; F.seen=true; if(!c.mode||c.mode==='perch') c.mode='circle';
  if(c.mode==='circle'){ c.ang=(c.ang??rnd()*6.28)+dt*.85; const tx=player.pos.x+Math.sin(c.ang)*M.circle_m, tz=player.pos.z+Math.cos(c.ang)*M.circle_m, vx=tx-c.pos.x, vz=tz-c.pos.z, l=Math.hypot(vx,vz)||1, s=Math.min(l,M.speed_mps*dt);
    c.pos.x+=vx/l*s; c.pos.z+=vz/l*s; c.h=Math.atan2(vx,vz); c.yOff=lerp(c.yOff||0,M.fly_h+Math.sin(c.ang*2)*1.5,Math.min(1,dt*2));
    c.diveT=(c.diveT??vRS(...M.dive.every_s)*2)-dt; if(c.diveT<=0&&!F.diving){ F.diving=c; c.mode='dive'; c.dt0=M.dive.wind_s; c.dT=c.dt0; c.dfrom=c.pos.clone(); c.dy0=c.yOff; c.tgt=player.pos.clone();
      bAoe(c,c.tgt.x,c.tgt.z,M.dive.radius_m,M.dive.wind_s,B.attacks.dive,0,{col:0xff2a2a}); beep(1400,.3,'sawtooth',.03,0,.5); }   // the screech, and the ring on the ground : it dives there
    return [M.speed_mps,1]; }
  if(c.mode==='dive'){ c.dT-=dt; const k=clamp(1-c.dT/c.dt0,0,1), e=k*k; c.pos.x=lerp(c.dfrom.x,c.tgt.x,e); c.pos.z=lerp(c.dfrom.z,c.tgt.z,e); c.yOff=lerp(c.dy0,.2,e); vFace(c,c.tgt.x-c.dfrom.x,c.tgt.z-c.dfrom.z,dt,20);
    if(c.dT<=0){ c.mode='ground'; c.gT=M.ground_s; F.diving=null; c.diveT=vRS(...M.dive.every_s)*Math.max(1,F.members.filter(o=>!o.dead).length*.5); c.state='chase'; } return [M.speed_mps,1]; }
  c.gT-=dt; c.yOff=lerp(c.yOff||0,0,Math.min(1,dt*4)); if(c.gT<=0&&!vBusy(c)){ c.mode='circle'; return [0,1]; }   // a while on the ground (you can hit it), then back up
  const P=M.peck; return [bMelee(c,dt,{speed:3,reach:P.reach_m,wind:P.wind_s,strike:.18,dmg:B.attacks.peck,cd:P.cd_s,lunge:.8,rec:.35,turn:8,onHit:()=>addEffect('bleed',{dps:P.bleed_dps,s:P.bleed_s})},dx,dz,d),0]; }
CREATURE_UPDATE.bloodcrow=(c,dt,t)=>mTick(c,dt,t,crowBrain,(g,s,dt,t,fly)=>animCrow(g,dt,t,fly||(c.yOff||0)>.6));
// ---------- Bleeder : a pack of skinless hunters. They smell blood : under half Life, they come from far. While one gnaws you, your lifesteal is halved
function bleederBrain(c,dt,t,dx,dz,d){ const B=VB('bleeder'), M=B.moves, A=M.bite, low=S.hp<heroMaxHp()*M.blood_below_pct/100;
  const sight=low?M.blood_sight_m:M.sight_m, fight=!player.dead&&dxz(player.pos,c.home)<M.leash_m+(low?40:0)&&(d<sight||c.seen||vBusy(c)||c.state==='recover'||c.pack.seen>0);
  if(!fight){ c.seen=false; if(vHome(c,dt,M.speed_mps*.6)>2) return [M.speed_mps*.6,0]; return [vWander(c,dt,6,1),0]; }
  if(!c.seen&&low&&d>M.sight_m) msg('<i>Something smells your blood...</i>',1.6); c.seen=true; c.pack.seen=3; c.angry=true;
  return [bMelee(c,dt,{speed:M.speed_mps,reach:A.reach_m,wind:A.wind_s,strike:.2,dmg:B.attacks.bite,cd:A.cd_s,lunge:2.4,rec:.35,turn:7,onHit:()=>addEffect('bleed',{dps:A.bleed_dps,s:A.bleed_s})},dx,dz,d),0]; }
CREATURE_UPDATE.bleeder=(c,dt,t)=>{ if(c.pack&&c.pack.seen>0&&c===c.pack.list[0]) c.pack.seen-=dt; mTick(c,dt,t,bleederBrain,animQuad); };
{ const _hl=heroLifesteal; heroLifesteal=function(dmg){ const g=VM('bleeder'); if(BQ8.bleeders.some(b=>!b.dead&&dxz(b.pos,player.pos)<g.gnaw_m)) dmg*=g.gnaw_lifesteal; return _hl(dmg); }; }
// ---------- Khemdeck Warrior : chain sawaxe (very loud) or motor crossbow (bursts of 3), sap grenades. They radio each other : hit one, the whole camp comes
function khemRadio(c){ if(c.radioed) return; for(const o of c.group){ if(o.dead||o.radioT>0) continue; o.radioed=true; o.radioT=o===c?.01:vRS(...VM('khemwarrior').radio_s); } if(BQ_RADIOS.length) beep(600,.5,'square',.02,0,2.2); }
function khemBrain(c,dt,t,dx,dz,d){ const B=VB('khemwarrior'), M=B.moves, A=B.attacks; c.gcd=(c.gcd??vRS(2,5))-dt; c.bcd=(c.bcd??vRS(1,3))-dt;
  if(c.radioT>0){ c.radioT-=dt; if(c.radioT<=0){ c.alert=40; c.angry=true; c.calm=false; } }
  if(c.gate!=null&&bqHasParts()&&!c.provoked){ c.calm=true; if(vHome(c,dt,2)>1.5) return [2,0]; vFace(c,dx,dz,dt,3); return [0,0]; }   // the parts : they let you by
  c.alert=Math.max(0,(c.alert||0)-dt);
  if(c.bq>0){ c.bqT-=dt; vFace(c,dx,dz,dt,12); if(c.bqT<=0){ c.bq--; c.bqT=M.bolts.gap_s; throwShot(c.pos.clone().add(V3(Math.sin(c.h)*.5,1.4,Math.cos(c.h)*.5)),{speed:M.bolts.speed_mps,dmg:A.bolt,color:0x9a9a80,size:.08,glow:1}); beep(900,.08,'square',.02); } return [0,0]; }
  if(c.state==='bwind'||c.state==='gwind'){ vFace(c,dx,dz,dt,8); if(c.t<=0){ if(c.state==='bwind'){ c.bq=M.bolts.count; c.bqT=0; } c.state='recover'; c.t=.6; } return [0,0]; }
  const fight=vSees(c,M.sight_m,M.leash_m)||c.alert>0||vBusy(c)||c.state==='recover';
  if(!fight){ c.seen=false; if(vHome(c,dt,M.speed_mps*.6)>2) return [M.speed_mps*.6,0]; return [vWander(c,dt,5,1),0]; }
  if(!c.seen){ c.seen=true; khemRadio(c); }
  if(!vBusy(c)&&c.state!=='recover'){
    if(c.bow&&c.bcd<=0&&d>M.bolts.range_m[0]&&d<M.bolts.range_m[1]){ c.state='bwind'; c.t=M.bolts.wind_s; c.bcd=M.bolts.cd_s; return [0,0]; }
    if(c.gcd<=0&&d>M.grenade.range_m[0]&&d<M.grenade.range_m[1]){ const G0=M.grenade; c.state='gwind'; c.t=.5; c.gcd=G0.cd_s; bAoe(c,player.pos.x,player.pos.z,G0.radius_m,G0.wind_s,A.grenade,0,{col:0xff4a1a,fx:()=>addEffect('burn',{dps:G0.burn_dps,s:G0.burn_s})}); return [0,0]; }
    if(c.bow&&d<M.bolts.range_m[0]+1&&d>2.5) return [bqChase(c,dt,dx,dz,d,-M.speed_mps*.7,0),0]; }   // a crossbow keeps its distance
  const S0=M.sawaxe; return [bMelee(c,dt,{speed:M.speed_mps,reach:S0.reach_m,wind:S0.wind_s,strike:.24,dmg:A.sawaxe,cd:S0.cd_s,lunge:1.6,rec:.5,turn:6,
    onWind:o=>{ o.g.userData.swingT=o.g.userData.swingD=S0.wind_s+.2; beep(140,.6,'sawtooth',.04,0,1.8); },onHit:()=>addEffect('bleed',{dps:S0.bleed_dps,s:S0.bleed_s})},dx,dz,d),0]; }
CREATURE_UPDATE.khemwarrior=(c,dt,t)=>mTick(c,dt,t,khemBrain,(g,s,dt,t)=>animMH(g,s,dt,t));
// ---------- The Khemdeck Warlord (guardian, 69) : 2.2 m in a whole tank cut to fit, a double-chain sawaxe ; he yells orders through a megaphone
function lordBrain(c,dt,t,dx,dz,d){ const B=VB('khemwarlord'), M=B.moves, A=B.attacks, N=B.minimum, H=c.home; c.ccd=(c.ccd??5)-dt; c.scd=(c.scd??8)-dt;
  const fight=!player.dead&&dxz(player.pos,H)<M.leash_m&&(c.seen||d<14); bBossBar(c,fight&&c.seen);
  if(!fight){ bClearAoe(c); c.seen=false; if(vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; c.hp=Math.min(c.max,c.hp+c.max*.05*dt); vFace(c,dx,dz,dt,2); return [0,0]; }
  if(!c.seen){ c.seen=true; msg('<b>The Khemdeck Warlord</b> : "OFF MY YARD !"',2.4); SFX.growl(); }
  if(c.state==='dash'){ const k=1-c.t/c.dashT; c.pos.x=lerp(c.jfrom.x,c.jto.x,k); c.pos.z=lerp(c.jfrom.z,c.jto.z,k); if(c.t<=0){ c.state='recover'; c.t=.8; } return [12,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,c.state==='cwind'?3:1.5); if(c.t<=0){ if(c.state==='cwind'){ c.state='dash'; c.jfrom=c.pos.clone(); c.t=c.dashT; } else { c.state='recover'; c.t=.7; } } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.scd<=0&&d<M.shout.radius_m){ c.state='swind'; c.t=M.shout.wind_s; c.scd=M.shout.cd_s; bAoe(c,c.pos.x,c.pos.z,M.shout.radius_m,M.shout.wind_s,A.shout,N.shout,{col:0xffd070,fx:()=>addEffect('stun',{s:M.shout.stun_s})}); beep(220,1,'square',.05,.2,1.4); return [0,0]; }   // the megaphone
  if(c.ccd<=0&&d>6){ const C0=M.charge, fx=dx/(d||1), fz=dz/(d||1), l=Math.min(C0.len_m,d+4); c.state='cwind'; c.t=C0.wind_s; c.ccd=C0.cd_s; c.jto=V3(c.pos.x+fx*l,0,c.pos.z+fz*l); c.dashT=l/C0.speed_mps;
    for(let i=1;i<=5;i++){ const s=i/5*l; bAoe(c,c.pos.x+fx*s,c.pos.z+fz*s,1.8,C0.wind_s+c.dashT*i/5,A.charge,N.charge,{col:0xffb070}); } SFX.growl(); return [0,0]; }
  if(c.cd<=0&&d<M.sawaxe.reach_m+1.5){ const S0=M.sawaxe, h=Math.atan2(dx,dz); c.state='awind'; c.t=S0.wind_s; c.cd=S0.cd_s; c.h=h;   // the double sawaxe : a wide sweep in front
    for(let i=0;i<5;i++){ const a=h+(i/4-.5)*S0.arc_deg*Math.PI/180; bAoe(c,c.pos.x+Math.sin(a)*S0.reach_m*.7,c.pos.z+Math.cos(a)*S0.reach_m*.7,1.7,S0.wind_s,A.sawaxe,N.sawaxe,{col:0xffb070,fx:()=>addEffect('bleed',{dps:S0.bleed_dps,s:S0.bleed_s})}); }
    c.g.userData.swingT=c.g.userData.swingD=S0.wind_s+.3; beep(120,.9,'sawtooth',.05,0,2); return [0,0]; }
  return [bqChase(c,dt,dx,dz,d,M.speed_mps,M.sawaxe.reach_m*.8),0]; }
CREATURE_UPDATE.khemwarlord=(c,dt,t)=>{ if(c.dead) bBossBar(c,false); mTick(c,dt,t,lordBrain,(g,s,dt,t)=>animMH(g,s,dt,t)); };
// ---------- Rusk Khemdeck, the Iron Mouth (chief, 72) : on his tank-seat throne atop the highest tower. Come into his ring and he jumps down.
// A sap flamethrower (red flames), a stomp, and he calls his warriors. You can also buy him (60 000 $, or a tank engine that runs)
function ruskBrain(c,dt,t,dx,dz,d){ const B=VB('ruskkhemdeck'), M=B.moves, A=B.attacks, N=B.minimum, R=RUSK_RING; c.fcd=(c.fcd??3)-dt; c.scd=(c.scd??2)-dt; c.kcd=(c.kcd??8)-dt;
  const done=st8().rusk, inRing=!player.dead&&dxz(player.pos,R)<R.r-1;
  if(c.mode==='throne'){ c.pos.set(RUSK_TOWER.x,0,RUSK_TOWER.z); c.yOff=RUSK_TOWER.h; vFace(c,dx,dz,dt,2); bBossBar(c,false); c.calm=true;
    if(!done&&inRing){ c.mode='jump'; c.jT=.9; c.jfrom=c.pos.clone(); c.jto=V3(R.x-R.r*.4,0,R.z); c.calm=false; msg('<b>Rusk Khemdeck</b>, through the loudspeaker on his chest : <i>"Fresh meat in my ring."</i>',3); beep(300,.6,'square',.04,0,2.4); } return [0,0]; }
  if(c.mode==='jump'){ c.jT-=dt; const k=clamp(1-c.jT/.9,0,1); c.pos.x=lerp(c.jfrom.x,c.jto.x,k); c.pos.z=lerp(c.jfrom.z,c.jto.z,k); c.yOff=RUSK_TOWER.h*(1-k)+Math.sin(k*Math.PI)*3; if(c.jT<=0){ c.mode='fight'; c.yOff=0; SHAKE=Math.max(SHAKE,.7); c.seen=true; } return [6,0]; }
  const fight=!done&&!player.dead&&dxz(player.pos,R)<M.leash_m; bBossBar(c,fight);
  if(!fight){ bClearAoe(c); c.mode='throne'; c.hp=c.max; return [0,0]; }
  if(c.state==='flame'){ c.ft-=dt; vFace(c,dx,dz,dt,1.2); if(c.ft<=0){ c.ft=M.flame.tick_s; c.fn--; const F0=M.flame; for(let i=1;i<=3;i++){ const a=c.h+RS(-.3,.3), r=i*F0.len_m/3; bAoe(c,c.pos.x+Math.sin(a)*r,c.pos.z+Math.cos(a)*r,1.2+i*.35,.4,A.flame,N.flame,{col:0xff2a10,fx:()=>addEffect('burn',{dps:F0.burn_dps,s:F0.burn_s})}); }
      for(let k=0;k<10;k++) SMOKEP.spawn(c.pos.x+Math.sin(c.h)*vRS(1,F0.len_m),c.pos.y+1.4,c.pos.z+Math.cos(c.h)*vRS(1,F0.len_m),0,vRS(.5,1.5),0,.5,.35,new THREE.Color(0xff3a10),1,0,0,.95); if(c.fn<=0){ c.state='recover'; c.t=.8; } } return [0,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,3); if(c.t<=0){ if(c.state==='fwind'){ c.state='flame'; c.ft=0; c.fn=M.flame.ticks; } else { c.state='recover'; c.t=.6; } } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.kcd<=0){ c.kcd=M.call.cd_s; let n=0; for(const o of BQ8.camp) if(!o.dead&&n<M.call.count){ o.radioT=vRS(1,3); o.radioed=true; n++; } if(n) msg('Rusk barks into a radio. <b>Warriors are coming.</b>',2); }
  if(c.fcd<=0&&d<M.flame.len_m+1){ c.state='fwind'; c.t=M.flame.wind_s; c.fcd=M.flame.cd_s; beep(80,.8,'sawtooth',.04,0,1); return [0,0]; }   // the lance-sève : you hear it build up
  if(c.scd<=0&&d<M.stomp.radius_m){ c.state='swind'; c.t=M.stomp.wind_s; c.scd=M.stomp.cd_s; bAoe(c,c.pos.x,c.pos.z,M.stomp.radius_m,M.stomp.wind_s,A.stomp,N.stomp,{col:0xffd070}); return [0,0]; }
  return [bqChase(c,dt,dx,dz,d,M.speed_mps,2.6),0]; }
CREATURE_UPDATE.ruskkhemdeck=(c,dt,t)=>mTick(c,dt,t,ruskBrain,(g,s,dt,t)=>animMH(g,s,dt,t));
// ---------- The Walking Tree (very rare, 82) : a black tree that pulls up its roots at night (1 night in 5). Split down the middle, a red heart
// beats in the split. Branch sweeps, roots in a line, a rain of burning sap ; it drinks the life of the Bleeders around to heal
const WTREE={force:/[?&]w8wt=1/.test(location.search)};
const wtNight=()=>S.nightK>.55&&(WTREE.force||((st8().nightN||0)%VM('walkingtree').night_one_in)===3);
function makeWalkingTree(){ const g=new THREE.Group(), u=g.userData, body=new THREE.Group(); g.add(body); u.body=body;
  for(const s of[-1,1]) part(G('wtHalf',()=>jitter(new THREE.CylinderGeometry(1,1.6,18,7,6,false,0,Math.PI),.12).translate(0,9,0)),BQM.black,s*.35,4,0,body).rotation.y=s>0?0:Math.PI;
  u.heart=part(G('wtHeart',()=>new THREE.SphereGeometry(.7,9,7)),glowMat(0x400000,0xff2a2a,3),0,12,0,body);
  u.arms=[-1,1].map(s=>{ const a=new THREE.Group(); a.position.set(s*1.2,19,0); body.add(a); part(G('wtArm',()=>new THREE.ConeGeometry(.6,9,6).translate(0,4.5,0)),BQM.black,0,0,0,a).rotation.z=-s*1.1; return a; });
  for(let i=0;i<9;i++){ const a=i/9*6.28; part(G('wtCrown',()=>new THREE.ConeGeometry(.35,6,5).translate(0,3,0)),BQM.black,Math.sin(a)*.8,21,Math.cos(a)*.8,body).rotation.set(Math.cos(a)*.9,0,-Math.sin(a)*.9); }
  u.legs=[]; for(let i=0;i<10;i++){ const a=i/10*6.28, l=new THREE.Group(); l.position.set(Math.sin(a)*1.4,4.4,Math.cos(a)*1.4); body.add(l); part(G('wtLeg',()=>new THREE.CylinderGeometry(.25,.5,5.4,5).translate(0,-2.7,0)),BQM.black,0,0,0,l); l.rotation.set(Math.cos(a)*.55,0,-Math.sin(a)*.55); l.userData.a=a; u.legs.push(l); }
  return g; }
function animWT(g,dt,t,speed,awake){ const u=g.userData; u.ph=(u.ph||0)+dt*(awake?2.4:.3); u.heart.scale.setScalar(awake?1+Math.max(0,Math.sin(u.ph*2.2))*.35:.55);
  u.legs.forEach((l,i)=>{ const a=l.userData.a, s=awake?Math.sin(u.ph+i*1.3)*.25*Math.min(1,speed+.3):0; l.rotation.set(Math.cos(a)*(.55+s),0,-Math.sin(a)*(.55+s)); });
  u.arms.forEach((a,i)=>a.rotation.x=awake?Math.sin(u.ph*.6+i*2)*.25+(u.swing||0):0); u.swing=Math.max(0,(u.swing||0)-dt*1.4); }
function wtBrain(c,dt,t,dx,dz,d){ const B=VB('walkingtree'), M=B.moves, A=B.attacks, N=B.minimum, H=WALKTREE; c.bcd=(c.bcd??2)-dt; c.rcd=(c.rcd??4)-dt; c.scd=(c.scd??6)-dt; c.dcd=(c.dcd??8)-dt;
  const awake=wtNight(); c.awake=awake; if(c.heartL) c.heartL.power=awake?40:6;
  if(!awake){ c.calm=true; bBossBar(c,false); bClearAoe(c); if(vHome(c,dt,M.speed_mps)>1) return [M.speed_mps,0]; c.hp=c.max; c.seen=false; return [0,0]; }   // by day : planted like the others (only the split gives it away)
  c.calm=false; const fight=!player.dead&&dxz(player.pos,H)<M.leash_m; bBossBar(c,fight&&c.seen);
  if(!fight){ c.seen=false; if(vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; return [0,0]; }
  if(!c.seen){ c.seen=true; msg('The tallest trees creak. One of them <b>pulls its roots out of the ground</b>.',3); SHAKE=Math.max(SHAKE,.8); }
  c.stepT=(c.stepT||0)-dt; if(c.stepT<=0){ c.stepT=M.step_s; SHAKE=Math.max(SHAKE,dxz(player.pos,c.pos)<30?.3:.1); beep(48,.4,'sine',.05,0,.8); }   // each step shakes the ground
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,.8); if(c.t<=0){ c.state='recover'; c.t=.9; } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.dcd<=0){ c.dcd=M.drain.cd_s; let n=0; for(const b of BQ8.bleeders) if(!b.dead&&dxz(b.pos,c.pos)<M.drain.radius_m){ b.hp=0; killCreature(b); n++; burst(b.pos.clone().add(V3(0,1,0)),0xff2a2a,40,5,.8); }
    if(n){ c.hp=Math.min(c.max,c.hp+c.max*M.drain.heal_pct/100*n); msg('The Walking Tree drinks the Bleeders around it.',1.8); } }
  if(c.bcd<=0&&d<M.branch.reach_m+2){ const P=M.branch, h=Math.atan2(dx,dz); c.state='bwind'; c.t=P.wind_s; c.bcd=P.cd_s; c.g.userData.swing=1.2;
    for(let i=0;i<6;i++){ const a=h+(i/5-.5)*P.arc_deg*Math.PI/180; for(const r of[.45,.85]) bAoe(c,c.pos.x+Math.sin(a)*P.reach_m*r,c.pos.z+Math.cos(a)*P.reach_m*r,2,P.wind_s,A.branch,N.branch,{col:0xff2a2a}); } return [0,0]; }
  if(c.rcd<=0){ const P=M.roots, fx=dx/(d||1), fz=dz/(d||1); c.state='rwind'; c.t=P.wind_s; c.rcd=P.cd_s;   // roots out of the ground, in a line
    for(let i=1;i<=P.count;i++){ const s=i/P.count*P.len_m; bAoe(c,c.pos.x+fx*s,c.pos.z+fz*s,1.5,P.wind_s+i*.08,A.roots,N.roots,{col:0x8a1a1a}); } return [0,0]; }
  if(c.scd<=0){ const P=M.sap; c.state='swind'; c.t=P.wind_s; c.scd=P.cd_s;   // the rain of sap : it burns
    for(let i=0;i<P.count;i++){ const a=vRS(0,6.28), r=i?vRS(2,6):0; bAoe(c,player.pos.x+Math.sin(a)*r,player.pos.z+Math.cos(a)*r,P.radius_m,P.wind_s+i*.12,A.sap,N.sap,{col:0xb01818,fx:()=>addEffect('burn',{dps:P.burn_dps,s:P.burn_s})}); } return [0,0]; }
  if(d>M.branch.reach_m*.6){ const l=d||1, s=M.speed_mps*dt; c.pos.x+=dx/l*s; c.pos.z+=dz/l*s; vFace(c,dx,dz,dt,1); return [M.speed_mps,0]; }
  return [0,0]; }
CREATURE_UPDATE.walkingtree=(c,dt,t)=>mTick(c,dt,t,wtBrain,(g,s,dt,t)=>animWT(g,dt,t,s,c.awake));

// ---------- the spawn
function spawnBloodQ(){ const V=BQV(), R=BLOODQ;
  BQ8.fx=vSpawn('bleeder','bleeder',new THREE.Group(),WX0+10,WZ0+10,{calm:true}); BQ8.fx.kind='bqfx'; CREATURE_UPDATE.bqfx=(c,dt)=>bTickAoe(c,dt);   // owns the traps' warnings : far off in the rock
  const dep=x=>clamp((-x-1000)/320,0,1);   // deeper in (doc north) = harder
  for(const s of scatter(V.crow_flocks||6,R,(x,z)=>bqFree(x,z,3)&&dxz({x,z},KHEMCAMP)>KHEMCAMP.r+20,60)){ const F={members:[],seen:false,diving:null}, n=VM('bloodcrow').flock; const k=n[0]+Math.floor(rnd()*(n[1]-n[0]+1));
    for(let i=0;i<k;i++){ const c=bSpawn('bloodcrow','bloodcrow',makeCrow(),s.x+vRS(-4,4),s.z+vRS(-4,4),{rad:.4,lockY:.6,tall:1,fadeC:0xff4a4a,noShove:true,diff:bDiff('bloodcrow',dep(s.x)*.25)}); c.flock=F; c.mode='perch'; F.members.push(c); BQ8.crows.push(c); } }
  for(const s of scatter(V.bleeder_packs||5,R,(x,z)=>bqFree(x,z,3)&&dxz({x,z},KHEMCAMP)>KHEMCAMP.r+25,70)){ const P={list:[],seen:0}, n=VM('bleeder').pack, k=n[0]+Math.floor(rnd()*(n[1]-n[0]+1));
    for(let i=0;i<k;i++){ const a=i/k*6.28, c=bSpawn('bleeder','bleeder',makeBleeder(),s.x+Math.sin(a)*3,s.z+Math.cos(a)*3,{rad:.55,lockY:.8,fadeC:0xc83a3a,diff:bDiff('bleeder',dep(s.x)*.2)}); c.pack=P; P.list.push(c); BQ8.bleeders.push(c); } }
  const khem=(x,z,group,o={})=>{ const bow=o.bow??rnd()<.4, c=bSpawn('khemwarrior','khemwarrior',makeKhem(bow),x,z,{rad:.45,lockY:1.1,tall:1.9,fadeC:0xc8b070,diff:o.diff??bDiff('khemwarrior',1)}); c.bow=bow; c.group=group; group.push(c);
    c.onHit=(o2,sw)=>{ o2.provoked=true; o2.calm=false; khemRadio(o2); bStaggerOnCharged(o2,sw); }; return c; };
  for(let gi=0;gi<4;gi++){ const a=gi/4*6.28+.4; for(let i=0;i<(V.warriors_camp||5)-(gi%2);i++){ const r=vRS(10,KHEMCAMP.r-6), b=a+vRS(-.5,.5); khem(KHEMCAMP.x+Math.sin(b)*r,KHEMCAMP.z+Math.cos(b)*r,BQ8.camp); } }   // the camp : all on one radio
  BQ_GATES.forEach((gz,i)=>{ for(let k=0;k<(V.warriors_gate||3);k++){ const c=khem(BQ_WALL_X+6,gz+(k-1)*3,BQ8.gates[i],{bow:k===1}); c.gate=i; } });   // the barrage guards
  for(const H of BQ8.huts) if(H.foe){ const [x,z]=H.at(0,-.6), d=BQV().hut_enemy_diff??.2;
    if(H.foe==='bleeder'){ const c=bSpawn('bleeder','bleeder',makeBleeder(),x,z,{rad:.55,lockY:.8,fadeC:0xc83a3a,diff:bDiff('bleeder',d)}); c.pack={list:[c],seen:0}; BQ8.bleeders.push(c); }
    else { const G1=[]; for(let k=0;k<(H.foe==='smoke'?2:1);k++){ const [hx,hz]=H.at(k?-1.2:1.2,-.6); khem(hx,hz,G1,{bow:H.foe==='smoke',diff:bDiff('khemwarrior',d)}); } } }
  { const P=REDMOURN, c=bSpawn('khemwarlord','khemwarlord',makeKhem(false,1.2),P.x+2,P.z+12,{rad:.8,lockY:1.4,tall:2.4,fadeC:0xffb070,noFlinch:true,away:60}); c.onHit=bStaggerOnCharged; BQ8.lord=c;
    c.g.traverse(m=>{ if(m.isMesh&&m.material===BQM.khaki) m.material=BQM.rust; }); c.onDie=o=>{ bBossBar(o,false); st8().warlord=true; msg('<b>The Khemdeck Warlord</b> drops his sawaxe. The yard is yours.',3); return false; }; }
  { const c=bSpawn('ruskkhemdeck','ruskkhemdeck',makeKhem(true,1.15),RUSK_TOWER.x,RUSK_TOWER.z,{rad:.7,lockY:1.3,tall:2.2,fadeC:0xffd070,noFlinch:true,noShove:true,away:60}); BQ8.rusk=c; c.mode='throne'; c.calm=true; c.show=1e5;
    c.onHit=(o,sw)=>{ if(o.mode==='fight') bStaggerOnCharged(o,sw); };
    c.onDie=o=>{ o.hp=o.max; bBossBar(o,false); bClearAoe(o); st8().rusk='beaten'; o.mode='throne'; o.calm=true; msg('<b>Rusk Khemdeck</b> goes down on one knee. The speaker on his chest crackles : <i>"...Fine. You\'ve got iron in you."</i>',4); return true; }; }   // he does not die : he yields
  { const T=WALKTREE, c=bSpawn('walkingtree','walkingtree',makeWalkingTree(),T.x,T.z,{rad:2.6,lockY:12,tall:22,fadeC:0xff2a2a,noFlinch:true,noShove:true,away:120}); BQ8.tree=c; c.show=1e5; c.calm=true;
    c.heartL=lightSrc(T.x,hAt(T.x,T.z)+12,T.z,0xff2a2a,6,.3); c.onHit=bStaggerOnCharged; c.onDie=o=>{ bBossBar(o,false); st8().walkingtree=(st8().walkingtree||0)+1; msg('<b>The Walking Tree</b> falls. Its heart beats once more, then stops.',3.4); return false; }; } }
try{ spawnBloodQ(); }catch(e){ console.error('[25] the Blood Quarter creatures could not spawn',e); }
addInteract({pos:V3(RUSK_TOWER.x+3,hAt(RUSK_TOWER.x,RUSK_TOWER.z),RUSK_TOWER.z),r:3,when:()=>BQ8.rusk&&BQ8.rusk.mode==='throne',label:()=>st8().rusk?'Talk to Rusk Khemdeck':'Call up to Rusk Khemdeck',
  act:()=>{ const S8=st8(); if(S8.rusk==='bought') return say('Rusk Khemdeck',['<i>(crackle)</i> A deal is a deal. My saws are yours.']); if(S8.rusk==='beaten') return say('Rusk Khemdeck',['<i>(crackle)</i> You beat me in my own ring. The Khemdeck will remember.']);
    say('Rusk Khemdeck',['<i>(The loudspeaker on his chest crackles.)</i> You want my clan ? Step into the ring.','Or pay. '+(VB('ruskkhemdeck').buyout||60000).toLocaleString('en')+' in coin. Or bring me a tank engine that RUNS.']); }});
addInteract({pos:V3(RUSK_TOWER.x+3,hAt(RUSK_TOWER.x,RUSK_TOWER.z),RUSK_TOWER.z+2.5),r:2.4,when:()=>!st8().rusk&&BQ8.rusk&&BQ8.rusk.mode==='throne'&&((S.mat.tankengine||0)>0||(S.money||0)>=(VB('ruskkhemdeck').buyout||60000)),
  label:()=>(S.mat.tankengine||0)>0?'Give Rusk the tank engine':'Pay Rusk '+(VB('ruskkhemdeck').buyout||60000).toLocaleString('en')+' $',
  act:()=>{ if((S.mat.tankengine||0)>0) S.mat.tankengine--; else { S.money-=VB('ruskkhemdeck').buyout||60000; renderMoney(); } st8().rusk='bought'; if(typeof renderInv==='function') renderInv();
    say('Rusk Khemdeck',['<i>(He listens to it run, a long time.)</i> ...Ha. HA.','Fine. The Khemdeck work for you now.']); }});

// ---------- the tick : the gates, the traps, the radios, the smoke, and the red mist (2 Life a second outside, a fixed number)
const BQ_T={warned:false,mist:0,sec:0,radio:0};
function bqTick(dt,t){ const P=player.pos;
  BQ_GATE.forEach((G0,i)=>{ if(G0.open){ G0.t=Math.min(1,G0.t+dt*.6); G0.g.position.y=hAt(BQ_WALL_X,BQ_GATES[i])-G0.t*6.4; return; }
    if((st8().bqGates||{})[i]||(BQ8.gates[i].length&&BQ8.gates[i].every(c=>c.dead))) bqOpenGate(i,'The barrage gate drops into the ground. <b>The Blood Quarter</b> is open.');
    else if(bqHasParts()&&dxz(P,{x:BQ_WALL_X,z:BQ_GATES[i]})<14&&!BQ8.gates[i].some(c=>c.provoked)) bqOpenGate(i,'The guards look at your Khemdeck parts, and wave you through.'); });
  for(const T of BQ_TRAPS){ T.arm-=dt; if(T.arm<=0&&!player.dead&&Math.hypot(P.x-T.x,P.z-T.z)<.9){ const C=BQV().trap||{}; T.arm=C.rearm_s||30; beep(1800,.08,'square',.04);   // the click : 0.45 s, then the jaws
      bAoe(BQ8.fx,T.x,T.z,C.radius_m||1.1,C.wind_s||.45,C.dmg||150,0,{col:0xff2a2a,fx:()=>addEffect('grab',{s:C.hold_s||1.2})}); } }
  if(!inBQ(P.x,P.z,.2)) return;
  BQ_T.radio-=dt; if(BQ_T.radio<=0&&BQ_RADIOS.some(r=>dxz(P,r)<30)){ BQ_T.radio=vRS(2,5); beep(vRS(400,1400),vRS(.1,.4),'square',.012,0,vRS(.5,2)); }   // radios crackle
  for(const s of BQ_SMOKE) if(Math.random()<dt*3&&dxz(P,s)<160) SMOKEP.spawn(s.x+vRS(-.4,.4),s.y,s.z+vRS(-.4,.4),vRS(-.3,.3),vRS(1.5,3),vRS(-.3,.3),1.6,.6,new THREE.Color(0x0a0808),1,0,0,.985);
  for(const H of BQ8.huts) if(H.smoke&&Math.random()<dt*2&&Math.hypot(P.x-H.x,P.z-H.z)<40) SMOKEP.spawn(H.x+vRS(-1.5,1.5),hAt(H.x,H.z)+vRS(1,2.6),H.z+vRS(-1.5,1.5),0,vRS(.2,.5),0,.7,.25,new THREE.Color(0x8a1a14),1,0,0,.99);
  if(Math.random()<dt*1.5) beep(55,.35,'sine',.025,0,.6);   // a deep beat, like a heart (the trees)
  if(GAME.state!=='play'||player.dead||cam.cine||!inBQ(P.x,P.z,.5)||bqSheltered(P)) return;
  const dps=BQV().mist_dps??2; if(!BQ_T.warned){ BQ_T.warned=true; msg('The red mist burns. <b>−'+dps+' Life a second</b> out here : take it back by striking (lifesteal), or bring a lot of Life.',4.5); }
  S.hp-=dps*dt; BQ_T.sec-=dt; if(BQ_T.sec<=0){ BQ_T.sec=1; dmgNum(P.clone().add(V3(0,2.1,0)),'-'+dps,'poison'); } renderLife(); if(S.hp<=0) die(); }
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) bqTick(dt,GAME.t); return r; }; }

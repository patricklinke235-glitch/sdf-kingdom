// ===================== 26 WHITEPEAKS : The Whitepeaks (7.6), the snow. You come up the col from the Blood Quarter. Hard from the first step :
// the cold costs (cold - your cold resistance) x 0.25 Life a second (40 at the entry, 50 by the mages' tower, 80 on a storm night).
// The white firs and the frozen lake, Snowdrift Chalet (Hulda Frostbraid sells soup, fur hats and gloves, dry wood), Coldwatch Post (guards, loot),
// the Frostmage Spire (Frostmage Haldis on top), Frosthold Lodge (its ancient Glacier Tortoise), the 4 caves (6.6, 54 to 57), and in storms the Frost Wyrm.
// Grandpa Ulfen's den (the linen house) is built in 28_linen8.js.
const WPV=()=>(BAL.world8&&BAL.world8.peaks)||{};
const inWP=(x,z,k=.5)=>boxK(x,z,WPEAKS,16)>k;
ZONES8.unshift(...WP_CAVES.map(C=>({name:C.name.toUpperCase(),test:p=>dxz(p,C)<7})),{name:'THE FROSTMAGE SPIRE',test:p=>dxz(p,FROSTSPIRE)<30},{name:'COLDWATCH POST',test:p=>dxz(p,COLDWATCH)<20},
  {name:'SNOWDRIFT CHALET',test:p=>dxz(p,SNOWDRIFT)<14},{name:'FROSTHOLD LODGE',test:p=>dxz(p,FROSTHOLD)<22},{name:'THE FROZEN LAKE',test:p=>dxz(p,FROZEN_LAKE)<FROZEN_LAKE.r+4},
  {name:'THE COL',test:p=>Math.abs(p.x+1150)<16&&p.z>-236&&p.z<-170},{name:'THE WHITEPEAKS',test:p=>inWP(p.x,p.z)});
BIOME_ATMO.push({id:'peaks',box:WPEAKS,e:30,fog:[0xc8d2dc,0x1a2232],dens:[.0075,.0105],sky:0xc8d0d8,mist:0xe4e8ee,hemi:1.1,moon:.9});   // white-grey by day ; at night the aurora (green-violet) stays
Object.assign(FABRICS,{frostfur:{n:'Frost Fur',c:0xe0ecf8,r:2,say:'White-blue wool, full of frost. It never feels wet.'},wyrmscale:{n:'Wyrm Scale',c:0xc8e8ff,r:4,mineral:true,say:'Translucent like ice, pearly. It does not melt.'},
  eternalice:{n:'Eternal Ice',c:0x8fd8e8,r:2,mineral:true,say:'Ice that never melts. The dwarves cut it like stone.'},frozenheart:{n:'Frozen Heart',c:0x6ab8e8,r:3,mineral:true,say:'From a Glacier Tortoise. For the Frost Mace.'},
  shivereye:{n:'Shiverling Eye',c:0xd8e0e8,r:1,mineral:true,say:'Sad and wet. The Undercroft pays 150 for one.'},runepage:{n:'Rune Page',c:0x5ad8ff,r:2,say:'Silver runes on blue wool. A frost pattern.'},
  snowmawpelt:{n:'Snowmaw Pelt',c:0xd0dce8,r:2,say:'Flat, thick, cold to the touch.'},mountainwool:{n:'Mountain Wool',c:0xc8c0b0,r:1,say:'Rough wool from the high goats.'},thickhide:{n:'Thick Hide',c:0x6a5040,r:1,say:'A heavy hide for the snow.'},
  colkey:{n:'Col Key',c:0x8a8a7a,r:2,mineral:true,say:'An iron key from Coldwatch Post. It opens something on the way to the Peak.'}});
Object.assign(VDOT,{mitt:'#e0ecf8',glaciertortoise:'#8fd8e8',ancienttortoise:'#5ad8ff',shiverling:'#b0c0d0',snowmaw:'#c8d8e8',dwarfapprentice:'#5a7aff',frostmagehaldis:'#9ad8ff',frostwyrm:'#ffffff'});
const WPM={snow:MC(0xe8eef6),ice:new THREE.MeshPhongMaterial({color:0x8fd8e8,specular:0xffffff,shininess:90,transparent:true,opacity:.78,flatShading:true}),rock:MC(0x3a3e48),wood:MC(0x3a2a20),
  logs:MC(0x4a3424),stone:MC(0x5a5e68),rune:glowMat(0x0a2a3a,0x5ad8ff,2.2),fire:glowMat(0x3a1a08,0xff8a30,2.6),navy:MC(0x1e2a4a),fur:MC(0x8a7a64),grey:MBM(0x7a8088,0x080a0c)};
const WP8={smoke:[],fx:null,walls:[],drops:[],pushed:null,coldPlus:0,coldPlusT:0,soupT:0,fires:[],warm:[],shown:-1,lairs:{}};
const wpDay=()=>st8().nightN||0;
const WPS={force:/[?&]w8storm=1/.test(location.search)};
const wpStorm=()=>WPS.force||(wpDay()%(WPV().storm_every_days||3))===2;
const wpFree=(x,z,c=2)=>inWP(x,z,.85)&&freeGround(x,z,c)&&dxz({x,z},FROZEN_LAKE)>FROZEN_LAKE.r+3&&![FROSTSPIRE,COLDWATCH,SNOWDRIFT,FROSTHOLD,ULFEN,...WP_CAVES].some(P=>dxz({x,z},P)<16)&&!(Math.abs(x+1150)<10&&z<-150);
const wpGive=(k,n=1)=>bqGive(k,n);

// ---------- the white firs (snow on every tier), some fallen ; grey-black rocks coming out of the snow
{ const fir=[0,1,2].map(v=>{ const parts=[]; const tiers=3+v%2;
    for(let t=0;t<tiers;t++){ const r=1.9-t*.42+v*.1, h=2.4-t*.25, y=1.6+t*1.55, g=new THREE.ConeGeometry(r,h,7,2); g.translate(0,y+h/2,0);
      const p=g.attributes.position, cl=new Float32Array(p.count*3); for(let i=0;i<p.count;i++){ const k=(p.getY(i)-y)/h, sn=k>.42||Math.abs(Math.hypot(p.getX(i),p.getZ(i))-r*(1-k))<.05&&k>.3; const c=sn?[.86,.9,.95]:[.118,.165,.157]; cl.set(c,i*3); }
      g.setAttribute('color',new THREE.BufferAttribute(cl,3)); parts.push(g); }
    const tr=new THREE.CylinderGeometry(.16,.26,2.2,6); tr.translate(0,1.1,0); const p=tr.attributes.position, cl=new Float32Array(p.count*3); for(let i=0;i<p.count;i++) cl.set([.2,.14,.1],i*3); tr.setAttribute('color',new THREE.BufferAttribute(cl,3)); parts.push(tr);
    return mergeGeometries(parts); });
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}), spots=scatter(720,WPEAKS,(x,z)=>wpFree(x,z,1.5),5.5), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  const groups=new Map(); spots.forEach((s,i)=>{ const key=(i%3)+'|'+Math.floor(s.x/160)+'|'+Math.floor(s.z/160); let l=groups.get(key); if(!l) groups.set(key,l=[]); l.push(s); });
  groups.forEach((list,key)=>{ const it=new THREE.InstancedMesh(fir[+key.split('|')[0]],mat,list.length); it.castShadow=true; it.receiveShadow=true;
    list.forEach((s,j)=>{ const sc=RS(.9,1.6); m4.compose(V3(s.x,hAt(s.x,s.z)-.2,s.z),q.setFromEuler(e.set(0,s.ry,0)),V3(sc,sc*RS(1,1.25),sc)); it.setMatrixAt(j,m4); TREES.push({x:s.x,z:s.z}); addSolid(s.x,s.z,.6*sc,.6*sc); });
    scene.add(it); farCull(it); });
  for(const s of scatter(40,WPEAKS,(x,z)=>wpFree(x,z,3),20)){ const y=hAt(s.x,s.z), fr=new Frame(s.x,y,s.z,s.ry); fr.geo(G('wpLog',()=>new THREE.CylinderGeometry(.25,.32,8,6).rotateX(Math.PI/2)),WPM.logs,0,.35,0,0,0,0,1,1,1,true); fr.box(.5,.16,7,WPM.snow,0,.62,0,0); addSolid(s.x,s.z,.7,8,s.ry,y+.8); }   // fallen firs
  for(const s of scatter(150,WPEAKS,(x,z)=>wpFree(x,z,2),9)){ const y=hAt(s.x,s.z), r=RS(.8,2.6); new Frame(s.x,y,s.z,s.ry).geo(G('wpRock',()=>jitter(new THREE.DodecahedronGeometry(1,0),.18)),WPM.rock,0,r*.35,0,RS(0,3),0,RS(0,3),r,r*RS(.6,1),r,true);
    new Frame(s.x,y,s.z,0).geo(G('wpCap',()=>new THREE.SphereGeometry(1,7,4,0,Math.PI*2,0,Math.PI/2)),WPM.snow,0,r*.8,0,0,0,0,r*.8,r*.3,r*.8,false); if(r>1.6) addSolid(s.x,s.z,r*1.4,r*1.4); } }
// ---------- the frozen lake : turquoise ice, cracks
{ const L=FROZEN_LAKE, m=new THREE.Mesh(G('wpLake',()=>new THREE.CircleGeometry(L.r+2,40).rotateX(-Math.PI/2)),WPM.ice); m.position.set(L.x,WP_ICE_Y+.02,L.z); m.receiveShadow=true; scene.add(m);
  const fr=new Frame(L.x,WP_ICE_Y+.05,L.z,0); for(let i=0;i<24;i++){ const a=RS(0,6.28), r=RS(2,L.r-2); fr.box(RS(2,6),.02,.06,MC(0xe8f8ff),Math.sin(a)*r,0,Math.cos(a)*r,0,0,RS(0,3),0); } }
// ---------- ice walls (the mages raise them, 5 seconds) : a pool of meshes and solids that move
function wpMoveSolid(s,x,z,ry,top){ const cells=()=>{ const r=s.r+1.2, o=[]; for(let i=Math.floor((s.x-r)/16);i<=Math.floor((s.x+r)/16);i++) for(let j=Math.floor((s.z-r)/16);j<=Math.floor((s.z+r)/16);j++) o.push(i+','+j); return o; };
  for(const k of cells()){ const b=SGRID[k]; if(b){ const i=b.indexOf(s); if(i>=0) b.splice(i,1); } } s.x=x; s.z=z; s.c=Math.cos(ry); s.s=Math.sin(ry); if(top!=null) s.top=top; for(const k of cells()) (SGRID[k]=SGRID[k]||[]).push(s); MAPSTATE.dirty=true; }
for(let i=0;i<10;i++){ const m=new THREE.Mesh(G('wpWall',()=>jitter(new THREE.BoxGeometry(6,3.2,.8,4,2,1),.12).translate(0,1.6,0)),WPM.ice); m.visible=false; m.castShadow=true; scene.add(m);
  WP8.walls.push({m,s:setSolid(addSolid(WX0+20,WZ0+20+i*8,6,.8,0,0),false),t:0}); }
function wpWall(x,z,ry,s=5){ const W=WP8.walls.find(w=>w.t<=0)||WP8.walls[0]; const y=hAt(x,z); W.t=s; W.m.position.set(x,y-3.2,z); W.m.rotation.y=ry; W.m.visible=true; W.rise=0;
  wpMoveSolid(W.s,x,z,ry,y+3.2); setSolid(W.s,true); beep(1500,.25,'triangle',.02,0,.9); return W; }
// falling icicles, falling firs : a pool of meshes, each one lands when its warning ring ends
for(let i=0;i<16;i++){ const m=new THREE.Mesh(G('wpIcicle',()=>new THREE.ConeGeometry(.35,2.4,6).rotateX(Math.PI)),WPM.ice); m.visible=false; scene.add(m); WP8.drops.push({m,t:0,y0:0,y1:0,x:0,z:0,d:0}); }
function wpDrop(x,z,delay,h=14){ const D=WP8.drops.find(d=>d.t<=0); if(!D) return; D.x=x; D.z=z; D.y1=hAt(x,z)+1.2; D.y0=D.y1+h; D.d=delay; D.t=delay+.85; D.m.position.set(x,D.y0,z); D.m.visible=false; }
function wpPush(fx,fz,m){ const dx=player.pos.x-fx, dz=player.pos.z-fz, l=Math.hypot(dx,dz)||1; WP8.pushed={nx:dx/l,nz:dz/l,left:m}; }

// ---------- warm places (no cold) and the fires : the shelter caves, the chalet, the post, the lodge (40 m), Ulfen's den, a lit fire
const wpWarm=p=>WP8.warm.some(W=>dxz(p,W)<W.r&&(!W.lit||W.lit()))||dxz(p,FROSTHOLD)<(WPV().lodge_warm_m||40);
function wpFire(x,z,needWood){ const y=hAt(x,z), fr=new Frame(x,y,z,0); for(let i=0;i<7;i++){ const a=i/7*6.28; fr.geo(G('wpStone',()=>jitter(new THREE.DodecahedronGeometry(.22,0),.05)),MC(0x2a2a2a),Math.sin(a)*.6,.12,Math.cos(a)*.6,0,a,0,1,1,1,false); }
  const F={x,z,r:5,until:needWood?-1:1e12,L:lightSrc(x,y+.8,z,0xff8a30,0,1.4),flame:new THREE.Mesh(G('wpFlame',()=>new THREE.ConeGeometry(.35,.9,6).translate(0,.45,0)),WPM.fire)};
  F.flame.position.set(x,y+.05,z); F.flame.visible=!needWood; scene.add(F.flame); F.lit=()=>GAME.t<F.until; WP8.fires.push(F); WP8.warm.push(F);
  if(needWood) addInteract({pos:V3(x,y,z),r:1.8,when:()=>!F.lit(),label:()=>(S.mat.drywood||0)>0?'Light a fire (1 dry wood)':'(A cold fire pit. Hulda sells dry wood.)',act:()=>{ if(!(S.mat.drywood>0)){ msg('You need dry wood. Hulda Frostbraid sells it at Snowdrift Chalet.',2.2); return; }
    S.mat.drywood--; renderInv(); F.until=GAME.t+(WPV().fire_s||150); beep(200,.6,'sawtooth',.03,0,.4); msg('The fire takes. Warm, for a while.',1.6); }});
  return F; }
FABRICS.drywood=FABRICS.drywood||{n:'Dry Wood',c:0x8a6a40,r:0,mineral:true,say:'For a fire in the snow.'};
for(const [x,z] of [[-1104,-24],[-1196,62],[-1046,58],[-1262,-62],[-1150,-112]]) wpFire(x,z,true);
// ---------- the 4 caves (6.6, 54 to 57) : rock shells you walk into. A shelter is warm (cold 0) ; a lair has its gang and a chest at the back
const WP_CAVE_D={hearth:9,frostbite:12,wyrmglass:18,mitts:12};
for(const C of WP_CAVES){ const D=WP_CAVE_D[C.id], W=C.id==='mitts'?9:7, H=3.6, y=hAt(C.x,C.z), fr=new Frame(C.x,y,C.z,C.ry), at=(lx,lz)=>[C.x+Math.cos(C.ry)*lx+Math.sin(C.ry)*lz,C.z-Math.sin(C.ry)*lx+Math.cos(C.ry)*lz];
  const wall=C.id==='frostbite'||C.id==='wyrmglass'?WPM.ice:WPM.rock;
  for(const s of[-1,1]){ fr.box(2.4,H+1.4,D,WPM.rock,s*(W/2+1.2),(H+1.4)/2,-D/2,1); const [sx,sz]=at(s*(W/2+1.2),-D/2); addSolid(sx,sz,2.4,D,C.ry,y+H+2); }
  fr.box(W+4.8,2.4,2.4,WPM.rock,0,(H+1)/2,-D-1.2,1); { const [bx,bz]=at(0,-D-1.2); addSolid(bx,bz,W+4.8,2.4,C.ry,y+H+2); }
  fr.box(W+4.8,1.6,D+2.4,WPM.rock,0,H+.8,-D/2-1.2,1); fr.box(W+5.4,.6,D+3,WPM.snow,0,H+1.9,-D/2-1.2,0);   // the roof and its snow
  for(let i=0;i<6;i++){ const s=i<3?-1:1; fr.geo(G('wpRock',()=>jitter(new THREE.DodecahedronGeometry(1,0),.18)),WPM.rock,s*(W/2+RS(1.5,3)),RS(.5,2.5),-RS(0,D),RS(0,3),0,RS(0,3),RS(1.6,2.6),RS(1.4,2.4),RS(1.6,2.6),true); }
  for(let i=0;i<5;i++) fr.box(.08,RS(.3,1.2),.08,wall===WPM.ice?WPM.rune:WPM.snow,RS(-W/2,W/2)*.8,H-.4,-RS(1,D-1),0);   // icicles from the roof
  if(wall===WPM.ice) for(const s of[-1,1]) fr.box(.3,H,D-1,WPM.ice,s*(W/2-.15),H/2,-D/2,0);
  lightSrc(...(()=>{ const [lx,lz]=at(0,-D*.5); return [lx,y+2.6,lz]; })(),C.id==='frostbite'||C.id==='wyrmglass'?0x8fd8ff:0xffa060,C.shelter?14:8,.5);
  const shelterD=C.id==='wyrmglass'?6:D; if(C.shelter){ const [cx,cz]=at(0,-shelterD/2); WP8.warm.push({x:cx,z:cz,r:Math.max(3.4,shelterD/2+.6)}); const [fx,fz]=at(1.4,-shelterD/2-.4); const F=wpFire(fx,fz,false); F.r=0; }
  if(C.id==='hearth'){ fr.box(1.6,.06,1.1,MC(0x6a5a4a),-1.8,.05,-5.5,0); for(let i=0;i<5;i++) fr.box(.04,.5,.02,MC(0x1a1814),-W/2+.05,1.2+i*.1,-2-i*.8,0,0,0,.4); }   // a frozen blanket, claw marks
  if(C.id==='wyrmglass'){ const [ix,iz]=at(0,-6.4); const m=new THREE.Mesh(G('wpFall',()=>jitter(new THREE.BoxGeometry(W,H,1,5,4,1),.15).translate(0,H/2,0)),WPM.ice); m.position.set(ix,y,iz); m.rotation.y=C.ry; scene.add(m);   // the frozen waterfall
    const s=addSolid(ix,iz,W,1.2,C.ry,y+H+2); addInteract({pos:V3(ix,y,iz),r:2.6,when:()=>m.visible,label:()=>'Break the frozen waterfall',act:()=>{ m.visible=false; setSolid(s,false); SHAKE=Math.max(SHAKE,.6); burst(V3(ix,y+1.5,iz),0xc8f0ff,60,6,1.2); beep(900,.5,'sawtooth',.04,0,.3); msg('The ice falls in pieces. Something moves in the glass hall.',2.4); WP8.lairs.wyrmglass&&WP8.lairs.wyrmglass.forEach(c=>c.angry=true); }}); }
  if(C.lair){ const [kx,kz]=at(0,-D+1.2); fr.box(1.2,.7,.8,C.id==='frostbite'?WPM.ice:WPM.wood,0,.35,-D+1.2,1); const K={day:-99};
    addInteract({pos:V3(kx,y,kz),r:1.8,label:()=>wpDay()-K.day<(WPV().cave_refill_days||3)?'(Empty. It fills again in a few days.)':'Open the chest',act:()=>{ if(wpDay()-K.day<(WPV().cave_refill_days||3)){ msg('Empty.',1.2); return; }
      if((WP8.lairs[C.id]||[]).some(c=>!c.dead)){ msg('Not with the gang still around.',1.6); return; } K.day=wpDay(); const m=Math.round(vRS(60,180)); S.money=(S.money||0)+m; renderMoney(); msg('+'+m+' $',1.2);
      if(C.id==='frostbite'){ wpGive('frostfur',2); wpGive('snowmawpelt'); } else if(C.id==='wyrmglass'){ wpGive('frostfur'); if(rnd()<.15) wpGive('wyrmscale'); else wpGive('eternalice',2); } else { wpGive(pickS(['flannel','mountainwool','frostfur'])); wpGive('mountainwool',2); } }}); } }
for(const C of WP_CAVES) if(C.id==='mitts'){ const y=hAt(C.x,C.z); new Frame(C.x,y,C.z,C.ry).geo(G('wpBoulder',()=>jitter(new THREE.DodecahedronGeometry(1,1),.12)),WPM.rock,0,4.2,-5,0,0,0,9,4,9,true);   // the big rock over the burrow ; red tuques inside
  const fr=new Frame(C.x,y,C.z,C.ry); for(let i=0;i<14;i++) fr.box(RS(.3,.5),RS(.2,.3),RS(.3,.5),MC(pickS([0xb01818,0xc83a3a,0x8a1010,0xe0ecf8])),RS(-3.5,3.5),.15,-RS(2,11),0,RS(0,3),0); }

// ---------- Snowdrift Chalet : dark wood half buried in the snow, by the frozen lake. Inside a big fire, furs, boots. Hulda Frostbraid sells
{ const P=SNOWDRIFT, ry=.4, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,ry), at=(lx,lz)=>[P.x+Math.cos(ry)*lx+Math.sin(ry)*lz,P.z-Math.sin(ry)*lx+Math.cos(ry)*lz], W=10, D=8, H=3.4;
  fr.box(W,.2,D,WPM.wood,0,.1,0,1); fr.box(.3,H,D,WPM.logs,-W/2,H/2,0,1); fr.box(.3,H,D,WPM.logs,W/2,H/2,0,1); fr.box(W,H,.3,WPM.logs,0,H/2,-D/2,1); for(const s of[-1,1]) fr.box(4,H,.3,WPM.logs,s*3,H/2,D/2,1);
  fr.geo(G('wpChRoof',()=>new THREE.ConeGeometry(7.6,3.2,4).rotateY(Math.PI/4)),WPM.snow,0,H+1.6,0,0,0,0,1,1,.85,true); fr.box(1,4,1,WPM.stone,3,H+1.5,-2,1);   // the snowed roof, the chimney
  for(const [lx,lz,s] of [[-W/2-1,0,2.6],[W/2+1,-1,2.2],[0,-D/2-1,2.4],[-3,D/2+1.4,1.6]]) fr.geo(G('wpDrift',()=>new THREE.SphereGeometry(1,8,5,0,Math.PI*2,0,Math.PI/2)),WPM.snow,lx,0,lz,0,0,0,s*1.6,s*.9,s*1.2,false);   // drifts up the walls
  for(const s of[-1,1]) fr.box(.1,.04,1.9,MC(0x8a2a1a),4.6+s*.25,1,D/2+.25,0,1.2,0,0);   // broken skis against the wall
  fr.box(1.6,.5,1.6,WPM.stone,0,.25,-1.5,1); fr.box(3,1,.6,WPM.wood,2.5,.5,1.2,1); for(let i=0;i<4;i++) fr.box(1.2,.9,.05,WPM.fur,-W/2+.2,1.4+i*.1,-2.5+i*1.4,0,0,1.57,0); for(let i=0;i<3;i++) fr.box(.2,.4,.3,MC(0x3a2a1a),-1.4+i*.4,.2,-D/2+.5,0);
  for(const [lx,lz,w,d] of [[-W/2,0,.6,D],[W/2,0,.6,D],[0,-D/2,W,.6],[-3,D/2,4,.6],[3,D/2,4,.6]]){ const [sx,sz]=at(lx,lz); addSolid(sx,sz,w,d,ry,y+H); }
  const [fx,fz]=at(0,-1.5), F=wpFire(fx,fz,false); F.r=0; WP8.warm.push({x:P.x,z:P.z,r:4.8}); WP8.smoke.push(V3(...(()=>{ const [cx,cz]=at(3,-2); return [cx,y+H+3.6,cz]; })()));
  const [nx,nz]=at(2.5,0), n=npc8('Hulda Frostbraid',{female:true,skin:0xd8b8a0,hair:0xc8c8c8,hairStyle:'long',top:'robe',topC:0x6a5040,bottom:'hose',botC:0x3a2a20,age:2,dirt:1},nx,nz,ry+Math.PI);
  n.talk.act=()=>say('Hulda Frostbraid',['Shut the door, you\'re letting the cold in.','Hot soup, fur hats, fur gloves, dry wood. And I buy wool and hides from up here.']);
  const H8=WPV().hulda||{}, sh=(lx,lz,lab,act)=>{ const [sx,sz]=at(lx,lz); addInteract({pos:V3(sx,y,sz),r:1.3,label:lab,act}); }, pay=c=>{ if((S.money||0)<c){ msg('Not enough money.',1.6); return false; } S.money-=c; renderMoney(); SFX.loot&&SFX.loot(); return true; };
  sh(1.2,1.6,()=>'Hot soup ('+H8.soup.price+' $) : +'+H8.soup.cold_res+' cold res. for '+Math.round(H8.soup.s/60)+' min',()=>{ if(pay(H8.soup.price)){ WP8.soupT=H8.soup.s; msg('Hot soup. Your hands stop shaking.',1.8); renderStats&&renderStats(); } });
  sh(2.5,1.8,()=>st8().wpHat?'(You have Hulda\'s fur hat)':'Fur hat ('+H8.hat.price+' $) : +'+H8.hat.cold_res+' cold res.',()=>{ if(!st8().wpHat&&pay(H8.hat.price)){ st8().wpHat=true; toast(2,'Fur Hat','+'+H8.hat.cold_res+' cold resistance, for good.'); renderStats&&renderStats(); } });
  sh(3.8,1.6,()=>st8().wpGloves?'(You have Hulda\'s fur gloves)':'Fur gloves ('+H8.gloves.price+' $) : +'+H8.gloves.cold_res+' cold res.',()=>{ if(!st8().wpGloves&&pay(H8.gloves.price)){ st8().wpGloves=true; toast(2,'Fur Gloves','+'+H8.gloves.cold_res+' cold resistance, for good.'); renderStats&&renderStats(); } });
  sh(3.6,.4,()=>'Dry wood ('+H8.wood.price+' $)',()=>{ if(pay(H8.wood.price)) wpGive('drywood'); });
  sh(1.2,.4,()=>{ const k=Object.keys(H8.buys).find(k=>S.mat[k]>0); return k?'Sell '+FABRICS[k].n+' ('+H8.buys[k]+' $)':'(Hulda buys Frost Fur, wool and hides)'; },()=>{ const k=Object.keys(H8.buys).find(k=>S.mat[k]>0); if(!k) return; S.mat[k]--; S.money=(S.money||0)+H8.buys[k]; renderMoney(); renderInv(); msg('+'+H8.buys[k]+' $',1.2); }); }
// ---------- Coldwatch Post : stone, a wooden barrier, a frozen bell, torches. Inside camp beds, a weapon rack, a table with maps. Its guards and its chest
{ const P=COLDWATCH, ry=Math.PI/2, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,ry), at=(lx,lz)=>[P.x+Math.cos(ry)*lx+Math.sin(ry)*lz,P.z-Math.sin(ry)*lx+Math.cos(ry)*lz], W=12, D=9, H=4;
  fr.box(W,.3,D,WPM.stone,0,.15,0,1); fr.box(.8,H,D,WPM.stone,-W/2,H/2,0,1); fr.box(.8,H,D,WPM.stone,W/2,H/2,0,1); fr.box(W,H,.8,WPM.stone,0,H/2,-D/2,1); for(const s of[-1,1]) fr.box(4.4,H,.8,WPM.stone,s*3.8,H/2,D/2,1);
  fr.box(W+1,.6,D+1,WPM.stone,0,H+.3,0,1); fr.box(W+1.4,.3,D+1.4,WPM.snow,0,H+.75,0,0); for(let i=-2;i<=2;i++) fr.box(1,1,1,WPM.stone,i*2.6,H+1.1,D/2,1);
  for(let i=0;i<3;i++){ fr.box(.9,.4,2,MC(0x4a4030),-4.5,.4,-3+i*2.2,1); fr.box(.8,.1,1.8,MC(0x6a5a40),-4.5,.65,-3+i*2.2,0); }   // camp beds
  fr.box(2.4,.9,1.4,WPM.wood,2,.45,-1,1); fr.box(2,.02,1.1,MC(0xd8c8a0),2,.92,-1,0); fr.box(.3,1.8,2.6,WPM.wood,5.2,.9,-2,1); for(let i=0;i<4;i++) fr.box(.05,1.5,.05,MC(0x8a8a8a),5,1,-3+i*.6,0);   // the map table, the rack
  fr.box(.3,1.2,.3,WPM.wood,-2,.6,D/2+5,1); fr.box(.3,1.2,.3,WPM.wood,8,.6,D/2+5,1); fr.box(10,.18,.18,MC(0xb01818),3,1.1,D/2+5,0);   // the barrier across the road
  fr.box(.2,3,.2,WPM.wood,-W/2-1.5,1.5,D/2,1); fr.box(.2,3,.2,WPM.wood,-W/2-1.5,1.5,D/2+1.6,1); fr.box(.2,.2,1.8,WPM.wood,-W/2-1.5,3,D/2+.8,0); fr.geo(G('wpBell',()=>new THREE.CylinderGeometry(.25,.45,.6,8,1,true)),MC(0x6a7a8a),-W/2-1.5,2.5,D/2+.8,0,0,0,1,1,1,false);
  for(const s of[-1,1]){ const [tx,tz]=at(s*2.2,D/2+.9); fr.box(.12,1.6,.12,WPM.wood,s*2.2,.8,D/2+.9,0); fr.box(.22,.3,.22,WPM.fire,s*2.2,1.7,D/2+.9,0); lightSrc(tx,y+2,tz,0xff8a30,16,1.3); }
  for(const [lx,lz,w,d] of [[-W/2,0,1,D],[W/2,0,1,D],[0,-D/2,W,1],[-3.8,D/2,4.4,1],[3.8,D/2,4.4,1]]){ const [sx,sz]=at(lx,lz); addSolid(sx,sz,w,d,ry,y+H); }
  const [ix,iz]=at(0,0); WP8.warm.push({x:ix,z:iz,r:3.4}); const [bx,bz]=at(-1,-3.6); fr.box(1.3,.8,.8,WPM.wood,-1,.4,-3.6,1); const K={day:-99};
  addInteract({pos:V3(bx,y,bz),r:1.8,label:()=>wpDay()-K.day<(WPV().cave_refill_days||3)?'(The guards\' chest is empty.)':'Open the guards\' chest',act:()=>{ if(wpDay()-K.day<(WPV().cave_refill_days||3)) return;
    if((WP8.guards||[]).some(c=>!c.dead)){ msg('The guards are still here.',1.4); return; } K.day=wpDay(); const m=Math.round(vRS(200,420)); S.money=(S.money||0)+m; renderMoney(); msg('+'+m+' $',1.2); wpGive('khemmetal'); if(!st8().colkey){ st8().colkey=true; wpGive('colkey'); } }});
  WP8.post={at}; }
// ---------- Frosthold Lodge (cabin 9) : a big log chalet snowed up to the windows, icicles, smoke. Cold does nothing within 40 m. Not for sale yet
{ const P=FROSTHOLD, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,-.3);
  fr.box(12,4.6,9,WPM.logs,0,2.3,0,1); fr.geo(G('wpLdRoof',()=>new THREE.ConeGeometry(9.4,4,4).rotateY(Math.PI/4)),WPM.snow,0,6.6,0,0,0,0,1,1,.8,true); fr.box(1.2,4,1.2,WPM.stone,-3,7,1,1);
  for(const s of[-1,1]) fr.box(1.6,1.2,.1,glowMat(0x2a1a08,0xffa040,1.6),s*3.4,2.4,4.52,0); fr.box(1.6,2.6,.15,WPM.wood,0,1.3,4.55,0); for(let i=0;i<10;i++) fr.box(.08,RS(.4,1.1),.08,WPM.ice,-5.5+i*1.2,4.2,4.6,0);
  for(const [lx,lz,s] of [[-6.6,0,3],[6.6,1,3],[0,-5.6,3]]) fr.geo(G('wpDrift',()=>new THREE.SphereGeometry(1,8,5,0,Math.PI*2,0,Math.PI/2)),WPM.snow,lx,0,lz,0,0,0,s*1.4,s*.9,s*1.4,false);
  addSolid(P.x,P.z,12,9,-.3,y+5); WP8.smoke.push(V3(P.x-3*Math.cos(-.3)+Math.sin(-.3),y+9,P.z+3*Math.sin(-.3)+Math.cos(-.3))); lightSrc(P.x,y+2,P.z+6,0xffa040,18,1); }
addInteract({pos:V3(FROSTHOLD.x+1.4,hAt(FROSTHOLD.x,FROSTHOLD.z),FROSTHOLD.z+6),r:2.6,label:()=>'Frosthold Lodge',act:()=>say('',['(A big fire inside, furs on the walls, benches. The cold stops at its fence.)','(65 000 $ one day. Not yet.)'])});
// ---------- The Frostmage Spire : pure ice, twisted like an upside-down icicle, 40 m, blue runes glowing inside. 4 floors in a spiral (the climb
// is a 1 s fade here), Frostmage Haldis in the top room, a balcony over the frozen lake
const SPIRE_G=hAt(FROSTSPIRE.x,FROSTSPIRE.z), SPIRE_Y=SPIRE_G+40, WPT={top:false};
{ const P=FROSTSPIRE, fr=new Frame(P.x,SPIRE_G,P.z,0);
  for(let i=0;i<10;i++){ const t=i/10, r0=lerp(8,4.4,t), r1=lerp(8,4.4,t+.1); fr.geo(G('wpSp'+i,()=>jitter(new THREE.CylinderGeometry(r1,r0,4.2,8,1),.25)),WPM.ice,Math.sin(t*5)*.8,i*4+2.1,Math.cos(t*5)*.8,0,t*2.4,0,1,1,1,true); }
  for(let i=0;i<40;i++){ const a=i*.7, h=1+i*.95, r=lerp(8,4.4,h/40)-.5; fr.box(.12,.9,.5,WPM.rune,Math.sin(a)*r,h,Math.cos(a)*r,0,0,a,0); }
  fr.geo(G('wpSpTop',()=>new THREE.CylinderGeometry(P.r,P.r-.6,1.2,12)),WPM.ice,0,39.4,0,0,0,0,1,1,1,true); fr.geo(G('wpSpFloor',()=>new THREE.CircleGeometry(P.r-.1,24).rotateX(-Math.PI/2)),MC(0x9ab4c8),0,40.03,0,0,0,0,1,1,1,false);
  fr.geo(G('wpSpPar',()=>new THREE.TorusGeometry(P.r-.25,.18,4,32).rotateX(Math.PI/2)),WPM.ice,0,41.3,0,0,0,0,1,1,1,false); for(let i=0;i<8;i++){ const a=i/8*6.28+.2; fr.box(.12,.5,1.2,WPM.rune,Math.sin(a)*4,40.08,Math.cos(a)*4,0,0,a,1.57); } for(let i=0;i<12;i++){ const a=i/12*6.28; fr.box(.3,1.4,.3,WPM.ice,Math.sin(a)*(P.r-.2),40.7,Math.cos(a)*(P.r-.2),0);
    const s=addSolid(P.x+Math.sin(a+.26)*(P.r+.1),P.z+Math.cos(a+.26)*(P.r+.1),5,.6,a+.26+Math.PI/2,SPIRE_Y+3); }
  fr.box(3,3.6,.4,WPM.navy,0,41.8,-P.r+1.2,0);   // the curtain at the top of the stairs
  for(const r of[0,.785]) addSolid(P.x,P.z,15,15,r,SPIRE_Y-.6); fr.box(2.4,3.4,.4,WPM.navy,0,1.7,8.1,0); lightSrc(P.x,SPIRE_G+42,P.z,0x5ad8ff,40,.4); lightSrc(P.x,SPIRE_G+3,P.z+9.5,0x5ad8ff,16,.6); }
{ const _h=hAt; hAt=function(x,z){ if(WPT.top&&(x-FROSTSPIRE.x)**2+(z-FROSTSPIRE.z)**2<(FROSTSPIRE.r+.4)**2) return SPIRE_Y; return _h(x,z); }; }
addInteract({pos:V3(FROSTSPIRE.x,SPIRE_G,FROSTSPIRE.z+9.4),r:2.6,when:()=>!WPT.top,label:()=>'Climb the Frostmage Spire',act:()=>{ WPT.top=true; ugGo(FROSTSPIRE.x,FROSTSPIRE.z+FROSTSPIRE.r-2.2,Math.PI,()=>msg('Four floors of blue ice, then the top room. <b>Frostmage Haldis</b> waits by the balcony.',3)); }});
addInteract({pos:V3(FROSTSPIRE.x,SPIRE_Y,FROSTSPIRE.z+FROSTSPIRE.r-1.4),r:1.8,when:()=>WPT.top&&!(WP8.haldis&&WP8.haldis.fighting),label:()=>'Go back down the stairs',act:()=>ugGo(FROSTSPIRE.x,FROSTSPIRE.z+12.5,0,()=>{ WPT.top=false; })});

// =====================================================================================================================
// ---------- bodies
function makeMitt(){ const g=new THREE.Group(), u=g.userData, body=new THREE.Group(); g.add(body); u.body=body; const W=MBM(0xe0ecf8,0x0a1420);
  part(G('mtPalm',()=>jitter(new THREE.SphereGeometry(.55,9,7).scale(1,.55,1.15),.04)),W,0,.7,0,body); part(G('mtCuff',()=>new THREE.CylinderGeometry(.42,.46,.4,10).rotateX(Math.PI/2)),MBM(0xc8d8ec,0x0a1420),0,.72,-.7,body);
  part(G('mtMouth',()=>new THREE.CircleGeometry(.2,10)),MBM(0x1a0a10),0,1.01,.05,body).rotation.x=-Math.PI/2; for(let i=0;i<8;i++){ const a=i/8*6.28; part(G('mtTooth',()=>new THREE.ConeGeometry(.035,.1,4)),WPM.ice,Math.sin(a)*.17,1.03,.05+Math.cos(a)*.17,body); }
  u.legs=[]; for(let i=0;i<5;i++){ const l=new THREE.Group(), th=i===4, a=th?-1.9:-.7+i*.47; l.position.set(Math.sin(a)*.5,.7,Math.cos(a)*.55); body.add(l); l.userData.a=a;
    part(G('mtFing',()=>new THREE.CylinderGeometry(.09,.11,.85,6).translate(0,-.42,0)),W,0,0,0,l); l.rotation.set(Math.cos(a)*.6,0,-Math.sin(a)*.6); u.legs.push(l); } return g; }
function animMitt(g,dt,speed){ const u=g.userData; u.ph=(u.ph||0)+dt*(2+speed*2.6); u.legs.forEach((l,i)=>{ const a=l.userData.a, s=Math.sin(u.ph+i*1.3)*.3*Math.min(1,speed*.4); l.rotation.set(Math.cos(a)*(.6+s),0,-Math.sin(a)*(.6+s)); }); }
function makeTortoise(sc=1){ const g=new THREE.Group(), u=g.userData, body=new THREE.Group(); g.add(body); u.body=body; g.scale.setScalar(sc);
  part(G('gtShell',()=>jitter(new THREE.IcosahedronGeometry(2,1),.18).scale(1,.55,1.2).translate(0,1,0)),WPM.ice,0,0,0,body); part(G('gtBelly',()=>new THREE.CylinderGeometry(1.9,1.7,.5,10)),WPM.grey,0,.5,0,body);
  for(let i=0;i<3;i++){ const a=i*2.1+.4; const t=new THREE.Group(); t.position.set(Math.sin(a)*.9,1.9,Math.cos(a)*1.1); body.add(t); part(G('gtFir',()=>new THREE.ConeGeometry(.45,1.6,6).translate(0,.8,0)),MC(0x1e2a28),0,0,0,t); part(G('gtFirS',()=>new THREE.ConeGeometry(.3,.7,6).translate(0,1.3,0)),WPM.snow,0,0,0,t); }
  part(G('gtPond',()=>new THREE.CircleGeometry(.5,10).rotateX(-Math.PI/2)),WPM.ice,-.4,2.04,-.7,body); part(G('wpRock',()=>jitter(new THREE.DodecahedronGeometry(1,0),.18)),WPM.rock,.7,1.8,-.9,body).scale.setScalar(.35);
  u.head=part(G('gtHead',()=>jitter(new THREE.SphereGeometry(.5,8,6).scale(.9,.8,1.2),.05)),WPM.grey,0,.85,2.4,body); for(const x of[-1,1]) part(G('gtEye',()=>new THREE.SphereGeometry(.05,5,4)),MBM(0x101010),x*.28,.12,.35,u.head);
  u.legs=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([sx,sz])=>part(G('gtLeg',()=>new THREE.CylinderGeometry(.32,.38,.8,7).translate(0,-.2,0)),WPM.grey,sx*1.3,.5,sz*1.2,body)); return g; }
function animTortoise(g,dt,speed,c){ const u=g.userData; u.ph=(u.ph||0)+dt*(1+speed*2); u.legs.forEach((l,i)=>l.rotation.x=Math.sin(u.ph+i*1.6)*.3*Math.min(1,speed)); u.head.position.z=lerp(u.head.position.z,c.state==='shell'||c.state==='sleep'?1.7:2.4,Math.min(1,dt*5)); }
function makeShiverling(){ const g=new THREE.Group(), u=g.userData, body=new THREE.Group(); g.add(body); u.body=body; const sk=MBM(0x8a9aa8,0x060a0e);
  part(G('shBody',()=>jitter(new THREE.SphereGeometry(.42,9,7).scale(.8,.75,1.2),.035)),sk,0,1.45,0,body); const neck=part(G('shNeck',()=>new THREE.CylinderGeometry(.06,.09,.8,6).translate(0,.4,0)),sk,0,1.6,.35,body); neck.rotation.x=.4;
  u.head=part(G('shHead',()=>new THREE.SphereGeometry(.15,8,6)),sk,0,2.25,.62,body); part(G('shBeak',()=>new THREE.ConeGeometry(.05,.3,5).rotateX(Math.PI/2)),MBM(0x5a5040),0,-.02,.2,u.head);
  for(const x of[-1,1]) part(G('shEye',()=>new THREE.SphereGeometry(.035,5,4)),MBM(0x101820),x*.08,.05,.11,u.head);
  u.legs=[-1,1].map(s=>{ const l=new THREE.Group(); l.position.set(s*.14,1.2,0); body.add(l); part(G('shLeg',()=>new THREE.CylinderGeometry(.025,.03,1.2,5).translate(0,-.6,0)),sk,0,0,0,l); return l; }); return g; }
function animShiver(g,dt,speed){ const u=g.userData; u.ph=(u.ph||0)+dt*(2+speed*3); u.legs.forEach((l,i)=>l.rotation.x=Math.sin(u.ph+i*Math.PI)*.5*Math.min(1,speed*.4)); u.body.position.x=(Math.random()-.5)*.04; u.body.position.z=(Math.random()-.5)*.03; }
function makeSnowmaw(){ const g=new THREE.Group(), u=g.userData; u.teeth=[]; part(G('smDisc',()=>new THREE.CylinderGeometry(1.5,1.6,.25,14)),MBM(0xd0dce8,0x060a10),0,.1,0,g);
  part(G('smHole',()=>new THREE.CircleGeometry(.9,12).rotateX(-Math.PI/2)),MBM(0x2a0a10),0,.24,0,g);
  for(let i=0;i<12;i++){ const a=i/12*6.28, t=new THREE.Group(); t.position.set(Math.sin(a)*1.25,.2,Math.cos(a)*1.25); t.rotation.y=a; g.add(t); part(G('smTooth',()=>new THREE.ConeGeometry(.1,.35,5).translate(0,.17,0)),WPM.snow,0,0,0,t); u.teeth.push(t); } return g; }
function makeDwarf(sc,look){ const g=mireHuman(Object.assign({cls:'poor',female:false,skin:0xd8b8a0,hair:0xd8d8d8,beard:'long',eye:'#9ad8ff',hairStyle:'short',age:2,build:'muscle',top:'robe',topC:0x1e2a4a,bottom:'hose',botC:0x1a2030},look||{}),sc);
  const W=new THREE.Group(); g.add(W); W.position.set(.38*sc/.72,.9*sc/.72,.15); part(G('dwStaff',()=>new THREE.CylinderGeometry(.03,.035,1.5,5).translate(0,.3,0)),WPM.wood,0,0,0,W);
  part(G('dwShard',()=>new THREE.OctahedronGeometry(.12,0)),WPM.rune,0,1.15,0,W); for(const s of[-1,1]) part(G('dwCuff',()=>new THREE.TorusGeometry(.06,.02,4,8)),WPM.ice,s*.3*sc/.72,.95*sc/.72,.05,g); return g; }
function makeWyrm(){ const g=new THREE.Group(), u=g.userData, S8=MBM(0xd8ecff,0x0a1a2a);
  part(G('wyHead',()=>jitter(new THREE.SphereGeometry(.8,9,7).scale(.9,.5,1.9),.05)),S8,0,0,0,g); for(const s of[-1,1]){ part(G('wyHorn',()=>new THREE.ConeGeometry(.12,1.3,5).rotateX(-Math.PI/2-.4)),WPM.ice,s*.4,.35,-1.1,g);
    part(G('wyEye',()=>new THREE.SphereGeometry(.12,6,5)),glowMat(0x203040,0xe0f4ff,3),s*.42,.18,.8,g); }
  u.jaw=part(G('wyJaw',()=>new THREE.BoxGeometry(.9,.15,1.6)),S8,0,-.35,.6,g);
  const H=new THREE.Group(); scene.add(H); u.segH=H; u.segs=[]; const N=VM('frostwyrm').segments;
  for(let i=0;i<N;i++){ const r=lerp(.85,.25,i/N), s=new THREE.Group(); H.add(s); part(G('wySeg'+i,()=>new THREE.SphereGeometry(r,8,6).scale(1,.9,1.4)),S8,0,0,0,s); part(G('wyCrest'+i,()=>new THREE.ConeGeometry(r*.25,r*1.3,4)),WPM.ice,0,r*.8,0,s); u.segs.push(s); }
  return g; }

// ---------- Mitts : a pack buried under the snow ; when you pass, they all jump out at once. They grab, slap, and two of them clap you between them
function mittBrain(c,dt,t,dx,dz,d){ const B=VB('mitt'), M=B.moves, P=c.pack;
  if(!P.popped){ c.yOff=-.75; if(!player.dead&&P.list.some(o=>!o.dead&&dxz(player.pos,o.pos)<M.pop_m)||c.angry){ P.popped=true; P.list.forEach(o=>{ o.angry=true; burst(o.pos.clone().add(V3(0,.4,0)),0xffffff,20,4,.7); }); beep(500,.2,'square',.03); } return [0,0]; }
  c.yOff=lerp(c.yOff,0,Math.min(1,dt*6)); P.clap=(P.clap??3)-dt;
  const fight=!player.dead&&dxz(player.pos,c.home)<M.leash_m;
  if(!fight){ if(vHome(c,dt,M.speed_mps*.6)>1.5) return [M.speed_mps*.6,0]; P.popped=P.list.every(o=>o.dead||dxz(o.pos,o.home)<2)?false:P.popped; return [0,0]; }
  if(c.state==='cwind'){ vFace(c,dx,dz,dt,8); if(c.t<=0){ c.state='recover'; c.t=.5; } return [0,0]; }
  if(P.clap<=0&&!vBusy(c)&&d<M.clap.pair_m){ const o=P.list.find(o=>o!==c&&!o.dead&&!vBusy(o)&&dxz(o.pos,player.pos)<M.clap.pair_m); if(o){ P.clap=M.clap.cd_s; for(const m of[c,o]){ m.state='cwind'; m.t=M.clap.wind_s; }
    bAoe(c,player.pos.x,player.pos.z,M.clap.radius_m,M.clap.wind_s,B.attacks.clap,0,{col:0xe0ecf8}); return [0,0]; } }
  if(!vBusy(c)&&c.state!=='recover') c.grabNext=c.cd<=0?!c.grabNext:c.grabNext;
  const A=c.grabNext?M.grab:M.slap; return [bMelee(c,dt,{speed:M.speed_mps,reach:A.reach_m,wind:A.wind_s,strike:.2,dmg:c.grabNext?B.attacks.grab:B.attacks.slap,cd:A.cd_s,lunge:1.4,rec:.35,turn:8,
    onHit:()=>{ if(c.grabNext){ addEffect('grab',{s:M.grab.hold_s}); addEffect('slow',{pct:M.grab.slow_pct,s:M.grab.slow_s}); } }},dx,dz,d),0]; }
CREATURE_UPDATE.mitt=(c,dt,t)=>mTick(c,dt,t,mittBrain,(g,s,dt)=>animMitt(g,dt,s));
// ---------- Glacier Tortoise : a hill until you step on it. Slow, very solid. Head, ice spikes in a line, into its shell (Defense x2), firs falling off its back
function tortBrain(c,dt,t,dx,dz,d){ const B=VB(c.vk), M=B.moves, A=B.attacks, N=B.minimum||{}; c.scd=(c.scd??3)-dt; c.fcd=(c.fcd??5)-dt; c.hcd=(c.hcd??4)-dt;
  if(c.state==='sleep'){ c.calm=true; if(!player.dead&&(d<M.wake_m*c.sc||c.angry)){ c.state='chase'; c.calm=false; c.angry=true; SHAKE=Math.max(SHAKE,.5); SFX.growl(); msg(c.vk==='ancienttortoise'?'The hill by the lodge <b>gets up</b>. Its back is a forest.':'The snowy hill <b>moves</b>.',2.2); } return [0,0]; }
  const fight=!player.dead&&dxz(player.pos,c.home)<M.leash_m; if(c.boss) bBossBar(c,fight);
  if(!fight){ bClearAoe(c); if(vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; c.state='sleep'; c.angry=false; c.hp=Math.min(c.max,c.hp+c.max*.1); return [0,0]; }
  if(c.state==='shell'){ if(c.t<=0){ c.def=c.def0; c.state='recover'; c.t=.4; } return [0,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,1); if(c.t<=0){ c.state='recover'; c.t=.7; } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.hcd<=0&&c.hp<c.max*M.shell.below_pct/100){ c.hcd=M.shell.cd_s; c.state='shell'; c.t=M.shell.s; c.def0=c.def0??c.def; c.def=c.def0*M.shell.def_mult; beep(160,.4,'triangle',.03); return [0,0]; }
  if(c.fcd<=0&&d<M.firs.ring_m*c.sc+3){ const F=M.firs; c.fcd=F.cd_s; c.state='fwind'; c.t=F.wind_s; SHAKE=Math.max(SHAKE,.3);   // it shakes : the firs on its back fall around it
    for(let i=0;i<F.count;i++){ const a=i/F.count*6.28+rnd(), r=F.ring_m*c.sc*RS(.7,1.1), x=c.pos.x+Math.sin(a)*r, z=c.pos.z+Math.cos(a)*r; bAoe(c,x,z,F.radius_m,F.wind_s,A.firs,N.firs||0,{col:0x9ad8ff}); wpDrop(x,z,F.wind_s-.35,8); } return [0,0]; }
  if(c.scd<=0&&d>4&&d<M.spikes.len_m){ const P=M.spikes, fx=dx/(d||1), fz=dz/(d||1); c.scd=P.cd_s; c.state='swind'; c.t=P.wind_s; beep(90,.6,'sawtooth',.03,0,.6);   // it hits the ground : ice spikes in a line
    for(let i=1;i<=P.count;i++){ const s=i/P.count*P.len_m; bAoe(c,c.pos.x+fx*s,c.pos.z+fz*s,1.3,P.wind_s+i*.06,A.spikes,N.spikes||0,{col:0x8fd8e8}); } return [0,0]; }
  const H=M.head; return [bMelee(c,dt,{speed:M.speed_mps,reach:H.reach_m*c.sc,wind:H.wind_s,strike:.25,dmg:A.head,min:N.head||0,cd:H.cd_s,lunge:.8,rec:.5,turn:2},dx,dz,d),0]; }
CREATURE_UPDATE.glaciertortoise=CREATURE_UPDATE.ancienttortoise=(c,dt,t)=>mTick(c,dt,t,tortBrain,(g,s,dt)=>animTortoise(g,dt,s,c));
// ---------- The Shiverling : it stares at you, shivering. Too close and it screams (the icicles fall), pecks, shivers the snow loose
function shiverBrain(c,dt,t,dx,dz,d){ const B=VB('shiverling'), M=B.moves, A=B.attacks; c.scd=(c.scd??2)-dt; c.acd=(c.acd??4)-dt;
  if(d<14&&Math.random()<dt*3) beep(2600,.02,'square',.006);   // its teeth, from afar
  if(!c.angry){ const near=!player.dead&&d<M.near_m; if(d<M.stare_m) vFace(c,dx,dz,dt,3); if(!near){ if(vHome(c,dt,1.6)>2) return [1.6,0]; return [0,0]; }
    c.angry=true; c.scd=0; beep(1200,.7,'sawtooth',.04,0,1.6); }
  const fight=!player.dead&&dxz(player.pos,c.home)<M.leash_m; if(!fight){ c.angry=false; if(vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; return [0,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,6); if(c.t<=0){ c.state='recover'; c.t=.5; } return [0,0]; }
  if(!vBusy(c)&&c.state!=='recover'){
    if(c.scd<=0){ const P=M.scream; c.scd=P.cd_s; c.state='swind'; c.t=P.wind_s; beep(1400,.8,'sawtooth',.04,0,1.4);   // the scream : icicles off the rocks
      for(let i=0;i<P.count;i++){ const a=rnd()*6.28, r=i?RS(1.5,3):0, x=player.pos.x+Math.sin(a)*r, z=player.pos.z+Math.cos(a)*r; bAoe(c,x,z,P.radius_m,P.wind_s+i*.15,A.icicle,0,{col:0x9ad8ff}); wpDrop(x,z,P.wind_s+i*.15-.35); } return [0,0]; }
    if(c.acd<=0&&d<7){ const P=M.avalanche, fx=dx/(d||1), fz=dz/(d||1), x=c.pos.x+fx*Math.min(d,3), z=c.pos.z+fz*Math.min(d,3); c.acd=P.cd_s; c.state='awind'; c.t=P.wind_s;   // it shivers so hard the snow slides
      bAoe(c,x,z,P.radius_m,P.wind_s,A.avalanche,0,{col:0xffffff,fx:()=>wpPush(c.pos.x,c.pos.z,P.push_m)}); return [0,0]; } }
  const P=M.peck; return [bMelee(c,dt,{speed:M.speed_mps,reach:P.reach_m,wind:P.wind_s,strike:.2,dmg:A.peck,cd:P.cd_s,lunge:1.2,rec:.4,turn:7},dx,dz,d),0]; }
CREATURE_UPDATE.shiverling=(c,dt,t)=>mTick(c,dt,t,shiverBrain,(g,s,dt)=>animShiver(g,dt,s));
// ---------- Snowmaw : a living trap, flat under the snow. Only a ring of little bumps gives it away. It closes, holds you 2 s, opens again
function mawBrain(c,dt,t,dx,dz,d){ const B=VB('snowmaw'), M=B.moves, u=c.g.userData;
  const shut=c.state==='close'||c.state==='open'; u.teeth.forEach(th=>th.rotation.x=lerp(th.rotation.x,shut?-.9:0,Math.min(1,dt*10))); c.yOff=lerp(c.yOff??-.18,c.state==='open'?.12:-.18,Math.min(1,dt*6));
  if(c.state==='close'){ if(c.t<=0){ c.state='open'; c.t=M.open_s; } return [0,0]; }
  if(c.state==='open'){ if(c.t<=0){ c.state='rearm'; c.t=M.rearm_s; } return [0,0]; }
  if(c.state==='rearm'){ if(c.t<=0) c.state='idle'; return [0,0]; }
  if(!player.dead&&d<M.trigger_m){ c.state='close'; c.t=M.wind_s+.1; bAoe(c,c.pos.x,c.pos.z,M.radius_m,M.wind_s,B.attacks.close,0,{col:0xd0e8ff,fx:()=>addEffect('grab',{s:M.hold_s})}); beep(300,.15,'square',.03); }
  c.state=c.state==='close'?'close':'idle'; return [0,0]; }
CREATURE_UPDATE.snowmaw=(c,dt,t)=>mTick(c,dt,t,mawBrain,null);
// ---------- Dwarf Mage Apprentice : keeps its distance. Ice lance, a wall of ice across your path (5 s), frozen ground under you (you slide)
function dwarfBrain(c,dt,t,dx,dz,d){ const B=VB('dwarfapprentice'), M=B.moves; c.lcd=(c.lcd??vRS(1,2.5))-dt; c.wcd=(c.wcd??vRS(3,8))-dt; c.fcd=(c.fcd??vRS(2,5))-dt;
  const fight=vSees(c,M.sight_m,M.leash_m)||c.angry&&dxz(player.pos,c.home)<M.leash_m||c.state==='lwind'; if(fight&&!c.seen){ c.seen=true; (c.group||[]).forEach(o=>o.angry=true); }
  if(!fight){ c.seen=false; if(vHome(c,dt,M.speed_mps*.6)>2) return [M.speed_mps*.6,0]; return [vWander(c,dt,4,.8),0]; }
  if(c.state==='lwind'||c.state==='fwind'||c.state==='wwind'){ vFace(c,dx,dz,dt,8); if(c.t<=0){ if(c.state==='lwind'){ throwShot(c.pos.clone().add(V3(Math.sin(c.h)*.4,1.1,Math.cos(c.h)*.4)),{speed:M.lance.speed_mps,dmg:B.attacks.lance,color:0x8fd8e8,size:.14,glow:2}); beep(1800,.2,'triangle',.03,0,.6); }
    c.state='recover'; c.t=.5; } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.wcd<=0&&d>5&&d<16){ c.wcd=M.wall.cd_s; c.state='wwind'; c.t=.5; const k=.45; wpWall(c.pos.x+dx*k,c.pos.z+dz*k,Math.atan2(dx,dz)+Math.PI/2,M.wall.s); return [0,0]; }
  if(c.fcd<=0&&d<20){ const F=M.frost; c.fcd=F.cd_s; c.state='fwind'; c.t=.6; bAoe(c,player.pos.x,player.pos.z,F.radius_m,F.wind_s,0,0,{col:0x5ad8ff,fx:()=>{ addEffect('slow',{pct:F.slow_pct,s:F.slow_s}); msg('The ground freezes under you.',1); }}); return [0,0]; }
  if(c.lcd<=0&&d>M.lance.range_m[0]&&d<M.lance.range_m[1]){ c.lcd=M.lance.cd_s; c.state='lwind'; c.t=M.lance.wind_s; return [0,0]; }
  const [k0,k1]=M.keep_m; if(d<k0) return [bqChase(c,dt,dx,dz,d,-M.speed_mps,0),0]; if(d>k1) return [bqChase(c,dt,dx,dz,d,M.speed_mps,k1),0]; vFace(c,dx,dz,dt,5); return [0,0]; }
CREATURE_UPDATE.dwarfapprentice=(c,dt,t)=>mTick(c,dt,t,dwarfBrain,(g,s,dt,t)=>animMH(g,s,dt,t));
// ---------- Frostmage Haldis (faction chief) : the top room of her tower. Stalactites, lances, ice walls she hides behind, a freezing burst
function haldisBrain(c,dt,t,dx,dz,d){ const B=VB('frostmagehaldis'), M=B.moves, A=B.attacks, N=B.minimum; c.scd=(c.scd??2)-dt; c.lcd=(c.lcd??3)-dt; c.wcd=(c.wcd??6)-dt; c.bcd=(c.bcd??5)-dt;
  const up=WPT.top&&!player.dead&&dxz(player.pos,FROSTSPIRE)<FROSTSPIRE.r+2&&!st8().haldis; c.fighting=up&&c.seen; c.yOff=WPT.top?0:40; bBossBar(c,c.fighting);
  if(!up){ bClearAoe(c); c.seen=false; c.hp=c.max; c.calm=true; vFace(c,dx,dz,dt,2); return [0,0]; }
  c.calm=false; if(!c.seen){ c.seen=true; msg('<b>Frostmage Haldis</b> : "Gorrim sends a sewer rat now ? Then freeze, rat."',3); beep(220,1,'sine',.04,0,1); }
  if(c.wallT>0){ c.wallT-=dt; if(c.hp<c.lastHp) c.hp+=(c.lastHp-c.hp)*(1-M.walls.dmg_taken_pct/100); } c.lastHp=c.hp;
  if(c.lq>0){ c.lqT-=dt; vFace(c,dx,dz,dt,10); if(c.lqT<=0){ c.lq--; c.lqT=M.lance.gap_s; throwShot(c.pos.clone().add(V3(0,1.2,0)),{speed:M.lance.speed_mps,dmg:A.lance,min:N.lance,color:0x8fd8e8,size:.16,glow:2}); } return [0,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,4); if(c.t<=0){ if(c.state==='lwind'){ c.lq=M.lance.count; c.lqT=0; } c.state='recover'; c.t=.6; } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.wcd<=0){ c.wcd=M.walls.cd_s; c.wallT=M.walls.s; for(let i=0;i<M.walls.count;i++){ const a=i/M.walls.count*6.28+.4; wpWall(c.pos.x+Math.sin(a)*M.walls.ring_m,c.pos.z+Math.cos(a)*M.walls.ring_m,a+Math.PI/2,M.walls.s); } msg('Haldis hides behind walls of ice.',1.4); return [0,0]; }
  if(c.bcd<=0&&d<M.burst.radius_m+1){ const P=M.burst; c.bcd=P.cd_s; c.state='bwind'; c.t=P.wind_s; bAoe(c,c.pos.x,c.pos.z,P.radius_m,P.wind_s,A.burst,N.burst,{col:0x9ad8ff,fx:()=>addEffect('freeze',{s:P.freeze_s})}); return [0,0]; }
  if(c.scd<=0){ const P=M.stalactite; c.scd=P.cd_s; c.state='swind'; c.t=.6;   // the ceiling of ice comes down
    for(let i=0;i<P.count;i++){ const a=rnd()*6.28, r=i?RS(1.6,3.4):0, x=player.pos.x+Math.sin(a)*r, z=player.pos.z+Math.cos(a)*r; bAoe(c,x,z,P.radius_m,P.wind_s+i*.1,A.stalactite,N.stalactite,{col:0x9ad8ff}); wpDrop(x,z,P.wind_s+i*.1-.35,6); } return [0,0]; }
  if(c.lcd<=0&&d>3){ c.lcd=M.lance.cd_s; c.state='lwind'; c.t=M.lance.wind_s; return [0,0]; }
  if(d<3) return [bqChase(c,dt,dx,dz,d,-M.speed_mps,0),0]; vFace(c,dx,dz,dt,4); return [0,0]; }
CREATURE_UPDATE.frostmagehaldis=(c,dt,t)=>{ mTick(c,dt,t,haldisBrain,(g,s,dt,t)=>animMH(g,s,dt,t)); const dx=c.pos.x-FROSTSPIRE.x, dz=c.pos.z-FROSTSPIRE.z, l=Math.hypot(dx,dz), R=FROSTSPIRE.r-1.2;   // she stays on her floor
  if(l>R){ c.pos.x=FROSTSPIRE.x+dx/l*R; c.pos.z=FROSTSPIRE.z+dz/l*R; } };
// ---------- The Frost Wyrm (very rare) : only in storms, between the frozen lake and the col. It swims under the snow (you see the snow rise in a line),
// comes up to bite, breathes frost, whips its tail, breaks the lake's ice under you. Hit it when it is up
const WYRM_HOME={x:(FROZEN_LAKE.x-1150)/2,z:(FROZEN_LAKE.z-170)/2};
function wyrmBody(c,dt){ const u=c.g.userData, T=c.trail||(c.trail=[]), L=VM('frostwyrm').len_m/VM('frostwyrm').segments, hy=c.pos.y+(c.yOff||0);
  if(!T.length||Math.hypot(c.pos.x-T[0].x,c.pos.z-T[0].z)>.5) T.unshift({x:c.pos.x,y:hy,z:c.pos.z}); else T[0].y=hy; if(T.length>140) T.length=140;
  u.segH.visible=c.g.visible; u.segs.forEach((s,i)=>{ const k=Math.min(T.length-1,Math.round((i+1)*L/.5)), p=T[k]||T[T.length-1], up=c.mode==='up'?Math.sin(Math.min(1,(i+1)/u.segs.length)*Math.PI)*2.2:0;
    s.position.set(p.x,Math.max(p.y,hAt(p.x,p.z)-2.5)+up-(c.mode==='up'?0:0),p.z); const q=T[Math.min(T.length-1,k+2)]||p; s.rotation.y=Math.atan2(p.x-q.x,p.z-q.z); }); }
function wyrmBrain(c,dt,t,dx,dz,d){ const B=VB('frostwyrm'), M=B.moves, A=B.attacks, N=B.minimum; c.bcd=(c.bcd??2)-dt; c.tcd=(c.tcd??3)-dt; c.icd=(c.icd??5)-dt; c.upT-=dt;
  bBossBar(c,true); c.yOff=lerp(c.yOff||0,1.6,Math.min(1,dt*4));
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,2); if(c.t<=0){ c.state='recover'; c.t=.6; } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.upT<=0){ c.mode='under'; c.dead=true; c.hold='under'; c.g.visible=false; bClearAoe(c); return [0,0]; }   // it dives again
  if(c.icd<=0&&dxz(player.pos,FROZEN_LAKE)<FROZEN_LAKE.r){ const P=M.ice; c.icd=P.cd_s; c.state='iwind'; c.t=P.wind_s; SHAKE=Math.max(SHAKE,.5); beep(700,.9,'sawtooth',.03,0,.4);
    bAoe(c,player.pos.x,player.pos.z,P.radius_m,P.wind_s,A.ice,N.ice,{col:0xc8f0ff,fx:()=>{ WP8.coldPlus=P.cold_plus; WP8.coldPlusT=P.cold_s; burst(player.pos.clone().add(V3(0,.5,0)),0xc8f0ff,60,6,1); msg('The ice breaks under you : <b>freezing water</b> (cold +'+P.cold_plus+').',2.4); }}); return [0,0]; }
  if(c.bcd<=0&&d<M.breath.len_m){ const P=M.breath, h=Math.atan2(dx,dz); c.bcd=P.cd_s; c.state='bwind'; c.t=P.wind_s; beep(260,1,'sawtooth',.03,0,.8);   // the frost breath, a cone
    for(let i=1;i<=4;i++) for(const s of[-1,0,1]){ const a=h+s*P.cone_deg*Math.PI/360*(i/4), r=i/4*P.len_m; bAoe(c,c.pos.x+Math.sin(a)*r,c.pos.z+Math.cos(a)*r,1+i*.35,P.wind_s,A.breath,N.breath,{col:0xe0f4ff,fx:()=>addEffect('freeze',{s:P.freeze_s})}); } return [0,0]; }
  if(c.tcd<=0&&d<M.tail.radius_m+4){ const P=M.tail; c.tcd=P.cd_s; c.state='twind'; c.t=P.wind_s; const s=c.g.userData.segs[8]; bAoe(c,(s.position.x+player.pos.x)/2,(s.position.z+player.pos.z)/2,P.radius_m,P.wind_s,A.tail,N.tail,{col:0xd8ecff,fx:()=>wpPush(s.position.x,s.position.z,P.push_m)}); return [0,0]; }
  vFace(c,dx,dz,dt,1.5); return [0,0]; }
CREATURE_UPDATE.frostwyrm=(c,dt,t)=>{ const B=VB('frostwyrm'), M=B.moves, S8=st8();
  const avail=wpStorm()&&(S8.wyrmDay==null||wpDay()-S8.wyrmDay>=M.return_days)&&inWP(player.pos.x,player.pos.z,.2)&&dxz(player.pos,WYRM_HOME)<M.leash_m;
  if(c.killed){ if(!avail||wpDay()===S8.wyrmDay){ mTick(c,dt,t,wyrmBrain,null); wyrmBody(c,dt); return; } c.killed=false; vRevive(c,'chase'); c.mode='under'; }
  if(!avail){ if(c.mode!=='gone'){ c.mode='gone'; c.dead=true; c.hold='storm'; c.g.visible=false; c.g.userData.segH.visible=false; bClearAoe(c); bBossBar(c,false); } return; }
  if(c.mode==='gone'){ c.mode='under'; c.hp=c.max; msg('The storm howls. Out on the snow, <b>something long swims under it</b>.',3); }
  if(c.mode==='under'){ c.dead=true; c.hold='under'; c.g.visible=false; bBossBar(c,true); const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz)||1, s=Math.min(d-1,M.under_speed_mps*dt);
    c.pos.x+=dx/d*s; c.pos.z+=dz/d*s; c.h=Math.atan2(dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); c.yOff=-2.6; c.g.position.set(c.pos.x,c.pos.y+c.yOff,c.pos.z);
    if(Math.random()<dt*30) SMOKEP.spawn(c.pos.x+RS(-.6,.6),c.pos.y+.2,c.pos.z+RS(-.6,.6),RS(-.5,.5),RS(1,2.5),RS(-.5,.5),.9,.5,new THREE.Color(0xf0f6ff),1,0,0,.95);   // the snow rises in a line
    c.g.userData.segH.visible=true; wyrmBody(c,dt);
    if(d<6&&!player.dead){ c.mode='up'; c.dead=false; c.hold=null; c.g.visible=true; c.upT=M.up_s; c.state='uwind'; c.t=M.bite.wind_s; c.yOff=-1; SHAKE=Math.max(SHAKE,.6); burst(c.pos.clone().add(V3(0,.5,0)),0xffffff,50,6,1);
      bAoe(c,player.pos.x,player.pos.z,M.bite.radius_m,M.bite.wind_s,B.attacks.bite,B.minimum.bite,{col:0xffffff}); } return; }
  mTick(c,dt,t,wyrmBrain,null); wyrmBody(c,dt); };

// ---------- the spawn
function spawnPeaks(){ const V=WPV(), R=WPEAKS, d=(k,lo=0,hi=.6)=>bDiff(k,RS(lo,hi));
  WP8.fx=vSpawn('snowmaw','snowmaw',new THREE.Group(),WX0+12,WZ0+30,{calm:true}); WP8.fx.kind='wpfx'; CREATURE_UPDATE.wpfx=(c,dt)=>bTickAoe(c,dt);
  const mittPack=(x,z,n,hi)=>{ const P={list:[],popped:false}; for(let i=0;i<n;i++){ const a=i/n*6.28, c=bSpawn('mitt','mitt',makeMitt(),x+Math.sin(a)*2.4,z+Math.cos(a)*2.4,{rad:.6,lockY:.6,tall:1,fadeC:0xe0ecf8,diff:d('mitt',hi?.6:0,hi?1:.6)}); c.pack=P; P.list.push(c); } return P.list; };
  const mm=VM('mitt').pack; for(const s of scatter(V.mitt_packs||5,R,(x,z)=>wpFree(x,z,3),60)) mittPack(s.x,s.z,mm[0]+Math.floor(rnd()*(mm[1]-mm[0]+1)));
  const tort=(x,z,diff,key='glaciertortoise',sc=1)=>{ const c=bSpawn(key,key,makeTortoise(sc),x,z,{rad:2.2*sc,lockY:1.2*sc,tall:2.4*sc,fadeC:0x8fd8e8,noShove:false,noFlinch:true,diff,away:60}); c.sc=sc; c.state='sleep'; c.calm=true; c.onHit=(o,sw)=>{ o.angry=true; bStaggerOnCharged(o,sw); }; return c; };
  for(const s of scatter(V.tortoises||4,R,(x,z)=>wpFree(x,z,4),70)) tort(s.x,s.z,d('glaciertortoise'));
  const shiver=(x,z,diff)=>{ const c=bSpawn('shiverling','shiverling',makeShiverling(),x,z,{rad:.5,lockY:1.4,tall:2.2,fadeC:0xb0c0d0,diff}); c.onHit=(o,sw)=>{ o.angry=true; bStaggerOnCharged(o,sw); }; return c; };
  for(const s of scatter(V.shiverlings||6,R,(x,z)=>wpFree(x,z,3),50)){ const n=rnd()<.5?1:2; for(let i=0;i<n;i++) shiver(s.x+i*2.5,s.z,d('shiverling')); }
  const maw=(x,z,diff)=>{ const c=bSpawn('snowmaw','snowmaw',makeSnowmaw(),x,z,{rad:1.4,lockY:.2,tall:.5,fadeC:0xc8d8e8,noShove:true,noFlinch:true,diff}); c.state='idle'; return c; };
  for(const s of scatter(V.snowmaws||9,R,(x,z)=>wpFree(x,z,2.5),26)) maw(s.x,s.z,d('snowmaw'));
  const dwarf=(x,z,G0)=>{ const c=bSpawn('dwarfapprentice','dwarfapprentice',makeDwarf(.72),x,z,{rad:.45,lockY:.9,tall:1.3,fadeC:0x5a7aff,diff:d('dwarfapprentice',.4,1)}); c.group=G0; G0.push(c); c.onHit=(o,sw)=>{ o.angry=true; bStaggerOnCharged(o,sw); }; return c; };
  for(let gi=0;gi<(V.apprentice_groups||3);gi++){ const a=gi/(V.apprentice_groups||3)*6.28+.6, x=FROSTSPIRE.x+Math.sin(a)*22, z=FROSTSPIRE.z+Math.cos(a)*22, G0=[], n=2+(gi%2);
    for(let i=0;i<n;i++) dwarf(x+i*2,z+(i%2)*2,G0); if(gi===0){ const t=tort(x+5,z-4,d('glaciertortoise',.6,1)); t.state='chase'; t.calm=false; t.home=V3(x+5,0,z-4); } }   // one group with the tortoise it tamed
  WP8.guards=[]; const at=WP8.post.at; for(let i=0;i<(V.guards||4);i++){ const [x,z]=at(-3+i*2,i<2?1:7.5), bow=i%2===1, c=bSpawn('khemwarrior','coldguard',makeKhem(bow),x,z,{rad:.45,lockY:1.1,tall:1.9,fadeC:0xc8b070,diff:d('coldguard',0,1)}); c.bow=bow; c.group=WP8.guards; WP8.guards.push(c);
    c.g.traverse(m=>{ if(m.isMesh&&m.material===BQM.khaki) m.material=WPM.fur; }); c.onHit=(o,sw)=>{ o.provoked=true; o.calm=false; khemRadio(o); bStaggerOnCharged(o,sw); }; }
  // the lairs : Frostbite Den (Snowmaws asleep), Wyrmglass Cave (Shiverlings and a Tortoise behind the frozen waterfall), the Mitts' Burrow
  for(const C of WP_CAVES){ const D=WP_CAVE_D[C.id], at=(lx,lz)=>[C.x+Math.cos(C.ry)*lx+Math.sin(C.ry)*lz,C.z-Math.sin(C.ry)*lx+Math.cos(C.ry)*lz], L=WP8.lairs[C.id]=[];
    if(C.id==='frostbite') for(let i=0;i<5;i++){ const [x,z]=at((i%2?1.6:-1.6),-2.5-i*1.8); L.push(maw(x,z,d('snowmaw',.7,1))); }
    if(C.id==='wyrmglass'){ for(let i=0;i<2;i++){ const [x,z]=at(i?2:-2,-10); L.push(shiver(x,z,d('shiverling',.7,1))); } const [x,z]=at(0,-14.5); L.push(tort(x,z,d('glaciertortoise',.8,1))); }
    if(C.id==='mitts'){ const [x,z]=at(0,-6); L.push(...mittPack(x,z,6+Math.floor(rnd()*3),true)); } }
  { const c=tort(FROSTHOLD.x+14,FROSTHOLD.z+12,null,'ancienttortoise',1.5); c.boss=true; WP8.ancient=c; c.onDie=o=>{ bBossBar(o,false); st8().ancientTortoise=true; return false; }; }
  { const c=bSpawn('frostmagehaldis','frostmagehaldis',makeDwarf(.78,{female:true,beard:null,hair:0xf0f0f0,hairStyle:'long',topC:0xe8eef6,botC:0xc8d0d8,eye:'#9ae8ff'}),FROSTSPIRE.x,FROSTSPIRE.z-2,{rad:.5,lockY:1,tall:1.5,fadeC:0x9ad8ff,noFlinch:true,noShove:true,away:60});
    WP8.haldis=c; c.pos.set(FROSTSPIRE.x,0,FROSTSPIRE.z-2); c.show=1e5; c.calm=true; c.home=V3(FROSTSPIRE.x,0,FROSTSPIRE.z-2); part(G('haCrown',()=>new THREE.ConeGeometry(.16,.22,6,1,true)),WPM.rune,0,1.32,0,c.g); part(G('haBeard',()=>new THREE.ConeGeometry(.08,.5,6).rotateX(Math.PI)),WPM.snow,0,.95,.1,c.g);
    c.onHit=bStaggerOnCharged; c.onDie=o=>{ o.hp=o.max; bBossBar(o,false); bClearAoe(o); st8().haldis='beaten'; o.fighting=false; msg('<b>Frostmage Haldis</b> lowers her staff. <i>"Enough. The ice listens to you now."</i>',4); return true; }; }   // she yields, she does not die
  { const c=bSpawn('frostwyrm','frostwyrm',makeWyrm(),WYRM_HOME.x,WYRM_HOME.z,{rad:1.2,lockY:.4,tall:1.4,fadeC:0xffffff,noFlinch:true,noShove:true,away:120}); WP8.wyrm=c; c.show=1e5; c.mode='gone'; c.dead=true; c.hold='storm'; c.g.visible=false; c.g.userData.segH.visible=false;
    c.onDie=o=>{ bBossBar(o,false); bClearAoe(o); st8().wyrmDay=wpDay(); o.killed=true; o.mode='dead'; o.g.userData.segH.visible=false; msg('<b>The Frost Wyrm</b> sinks into the snow, and the storm calms around it.',3.4); return false; }; } }
try{ spawnPeaks(); }catch(e){ console.error('[26] the Whitepeaks creatures could not spawn',e); }
addInteract({pos:V3(FROSTSPIRE.x+2,SPIRE_Y,FROSTSPIRE.z-2),r:2.4,when:()=>WPT.top&&st8().haldis!=='bought'&&!(WP8.haldis&&WP8.haldis.fighting)&&(S.money||0)>=(VB('frostmagehaldis').buyout||95000),label:()=>'Pay Haldis '+(VB('frostmagehaldis').buyout||95000).toLocaleString('en')+' $, and promise the forges stay below the lake',
  act:()=>{ S.money-=VB('frostmagehaldis').buyout||95000; renderMoney(); st8().haldis='bought'; say('Frostmage Haldis',['<i>(She counts it twice.)</i> And Gorrim\'s smoke stays down by the lake. Swear it.','Good. The mages will work for you.']); }});

// ---------- the tick : the cold (a fixed number a second, 10.11), the snow and the storm, the falling ice, the ice walls, the push, the fires
const WP_SNOW=(()=>{ const N=1800, g=new THREE.BufferGeometry(), p=new Float32Array(N*3); for(let i=0;i<N;i++){ p[i*3]=RS(-30,30); p[i*3+1]=RS(-6,22); p[i*3+2]=RS(-30,30); }
  g.setAttribute('position',new THREE.BufferAttribute(p,3)); const m=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.13,transparent:true,opacity:.85,depthWrite:false})); m.frustumCulled=false; m.visible=false; scene.add(m); return m; })();
function wpCold(p){ if(wpWarm(p)) return 0; { const pc=pkCold(p); if(pc!=null) return pc+(WP8.coldPlusT>0?WP8.coldPlus:0); } if(!inWP(p.x,p.z,.4)) return 0; const V=WPV(); let c=lerp(V.cold_spire||50,V.cold_entry||40,smooth((dxz(p,FROSTSPIRE)-30)/140));
  if(wpStorm()&&S.nightK>.55) c=V.cold_storm_night||80; return c+(WP8.coldPlusT>0?WP8.coldPlus:0); }
const wpGearRes=()=>{ const H=WPV().hulda||{}; return (st8().wpHat?H.hat.cold_res:0)+(st8().wpGloves?H.gloves.cold_res:0)+(WP8.soupT>0?H.soup.cold_res:0); };
{ const _hs=heroStats; heroStats=function(){ const s=_hs(); s.cold_res=Math.min(BAL.caps.res_max,s.cold_res+wpGearRes()); return s; }; }
{ const _re=renderEffects; renderEffects=function(){ _re(); const e=$('fx'); if(e&&WP8.shown>0) e.innerHTML+=`<span class="fx-freeze">Cold ${WP8.shown}</span>`; }; }
const WPT8={sec:0,wind:0,warned:false};
function wpTick(dt,t){ const P=player.pos;
  if(WP8.pushed){ const s=Math.min(WP8.pushed.left,dt*12); moveHero(WP8.pushed.nx*s,WP8.pushed.nz*s); WP8.pushed.left-=s; if(WP8.pushed.left<=.01) WP8.pushed=null; }
  for(const W of WP8.walls) if(W.t>0||W.m.visible){ W.t-=dt; const y=hAt(W.m.position.x,W.m.position.z); W.m.position.y=W.t>0?lerp(W.m.position.y,y-.1,Math.min(1,dt*10)):W.m.position.y-dt*4; if(W.t<=0){ setSolid(W.s,false); if(W.m.position.y<y-3.4) W.m.visible=false; } }
  for(const D of WP8.drops) if(D.t>0){ D.t-=dt; const k=clamp(1-(D.t-.5)/.35,0,1); if(D.t<.85&&D.t>0){ D.m.visible=true; D.m.position.set(D.x,lerp(D.y0,D.y1,k*k),D.z); } if(D.t<=.5&&!D.hit){ D.hit=true; burst(V3(D.x,D.y1,D.z),0xd8f0ff,14,3,.5); } if(D.t<=0){ D.m.visible=false; D.hit=false; } }
  for(const F of WP8.fires){ const on=F.lit(); F.flame.visible=on; F.L.power=on?(F.r?24:20):0; if(on) F.flame.scale.y=1+Math.sin(t*14+F.x)*.15; }
  if(WP8.soupT>0) WP8.soupT-=dt; if(WP8.coldPlusT>0) WP8.coldPlusT-=dt;
  if(WPT.top&&dxz(P,FROSTSPIRE)>30) WPT.top=false;   // you died up there, or you are somewhere else : the top room is shut
  const w=Math.max(boxK(P.x,P.z,WPEAKS,16),pkSnowK(P)), storm=wpStorm()&&boxK(P.x,P.z,WPEAKS,16)>.2;   // the Peak's snow and cold go through here too (27_peak.js)
  WP_SNOW.visible=w>.2; if(WP_SNOW.visible){ const a=WP_SNOW.geometry.attributes.position, fall=storm?6:1.4, side=storm?5:.6; WP_SNOW.position.copy(camera.position); WP_SNOW.material.opacity=.85*w; WP_SNOW.material.size=storm?.16:.12;
    for(let i=0;i<a.count;i++){ let y=a.getY(i)-fall*dt*(.7+(i%7)*.08), x=a.getX(i)+side*dt; if(y<-6) y+=28; if(x>30) x-=60; a.setY(i,y); a.setX(i,x); } a.needsUpdate=true;
    if(storm){ scene.fog.density=lerp(scene.fog.density,.032,w); scene.fog.color.lerp(_w8c.set(S.nightK>.55?0x2a3242:0xd8dee6),w*.8); WATERU.fogC.value.copy(scene.fog.color); WATERU.fogD.value=scene.fog.density; } }
  if(w<.2){ if(WP8.shown!==-1){ WP8.shown=-1; renderEffects(); } return; }
  WPT8.wind-=dt; if(WPT8.wind<=0){ WPT8.wind=vRS(storm?1.5:4,storm?3:9); beep(vRS(300,700),vRS(1.2,2.4),'sine',storm?.02:.008,0,vRS(.3,.7)); if(Math.random()<.3) beep(1900,.05,'square',.01); }   // the wind, the ice cracking
  for(const s of WP8.smoke) if(Math.random()<dt*3&&dxz(P,s)<120) SMOKEP.spawn(s.x+RS(-.3,.3),s.y,s.z+RS(-.3,.3),RS(-.2,.2),RS(1,2),RS(-.2,.2),1.1,.5,new THREE.Color(0x9aa0a8),1,0,0,.985);
  const cold=GAME.state==='play'&&!player.dead&&!cam.cine?wpCold(P):0, res=heroStats().cold_res, shown=cold>res?Math.round(cold):0;
  if(shown!==WP8.shown){ WP8.shown=shown; renderEffects(); }
  if(shown>0&&!GAME.hold){ const dps=(cold-res)*(WPV().per_point_per_s||.25); if(!WPT8.warned){ WPT8.warned=true; msg('The cold bites : <b>−'+Math.round(dps)+' Life a second</b>. Warm clothes (Snowdrift Chalet, by the lake), a fire, or a shelter cave.',5); }
    S.hp-=dps*dt; WPT8.sec-=dt; if(WPT8.sec<=0){ WPT8.sec=1; dmgNum(P.clone().add(V3(0,2.1,0)),'-'+Math.round(dps),'poison'); } renderLife(); if(S.hp<=0) die(); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) wpTick(dt,GAME.t); return r; }; }

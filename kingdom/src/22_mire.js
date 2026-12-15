// ===================== 22 MIRE : The Mire (7.5). Doc north of the Moor, at the end of its road. Black water to the knee, rotten trees, a green mist.
// You wade slowly ; the beasts swim fast. No faction : the Sharters hide their loot on 8 islands. The Toad Mother's pond, Big Stew's mud pool,
// the Drowned Mapmaker under a sunken boat, the Drowned Reeve in the stilts pond (Stillwater). Level 40 at the bank to 56 deep ; the ground is 20_world8.js's.
ZONES8.unshift({name:'THE TOAD MOTHER\'S POND',test:p=>Math.hypot(p.x-TOADPOND.x,p.z-TOADPOND.z)<TOADPOND.r+8},
  {name:'THE MUD POOL',test:p=>Math.hypot(p.x-STEWPOOL.x,p.z-STEWPOOL.z)<STEWPOOL.r+8},
  {name:'STILLWATER',test:p=>Math.hypot(p.x-STILLWATER.x,p.z-STILLWATER.z)<STILLWATER.r+6},
  {name:'THE RAVINE',test:p=>p.x<-596&&p.x>-700&&p.z<-1170&&p.z>-1240&&Math.hypot(p.x-IRONROOT.x,p.z-IRONROOT.z)>42});
ZONES8.push({name:'THE MIRE',test:p=>boxK(p.x,p.z,MIRE,16)>.5});
BIOME_ATMO.push({id:'mire',box:MIRE,e:36,fog:[0x5a7a4a,0x1a2a1c],dens:[.019,.04],sky:0x6a7a68,mist:0x7a8a70,hemi:1.05,moon:.5,top:0x4e5a50});   // 7.5 : green mist, 40 m by day, 20 m at night ; no sun
Object.assign(FABRICS,{toadskin:{n:'Toad Skin',c:0x4a5a2a,r:2,say:'Lumpy, cold, waterproof. For boots that do not stick.'},leechleather:{n:'Leech Leather',c:0x2a1e18,r:2,say:'Shiny black-brown, with dirty orange stripes.'},
  eelskin:{n:'Eel Skin',c:0x3a4a40,r:2,say:'Slippery. It still tingles.'},reedcloth:{n:'Reed Cloth',c:0x8a8a4a,r:2,say:'Woven reeds from the Mire.'},toadmotherhide:{n:'Toad Mother Hide',c:0x5a6a30,r:3,say:'Bronze-green, warm, enormous.'},
  leechtooth:{n:'Leech Tooth',c:0xd8d0b8,r:1,mineral:true,say:'A ring of tiny teeth. For the Reed Sickle.'},mirepearl:{n:'Mire Pearl',c:0xe8e0f0,r:3,mineral:true,say:'From a leech\'s belly. The Toad Mother would like it.'},
  oxtoadbone:{n:'Ox-Toad Bone',c:0xd8c8a0,r:1,mineral:true,say:'A thick bone. For the Harpoon.'},stewpearl:{n:'Stew Pearl',c:0x6a4a2a,r:2,mineral:true,say:'A brown pearl. It stinks. Someone will buy it.'}});
Object.assign(VDOT,{giantleech:'#c86a2a',oxtoad:'#8aa040',mosquitoswarm:'#a02020',eel:'#6ab0ff',drowned:'#8ab0c0',mireguard:'#e0b050',drownedreeve:'#a0c0d0',toadmother:'#c8ff9a',bigstew:'#8a6a3a',stewheap:'#8a6a3a',drownedmapmaker:'#e0e8f0'});
const MIRE8={water:null,wisps:[],drowned:[],brood:[],heaps:[],caches:[]};
const MIREMAT={water:new THREE.MeshPhongMaterial({color:0x121c16,specular:0x1e2a1e,shininess:12,emissive:0x081008}),weed:new THREE.MeshLambertMaterial({color:0x6a8a2a,side:THREE.DoubleSide}),
  mud:new THREE.MeshLambertMaterial({color:0x2e2216,emissive:0x0a0604,flatShading:true}),moss:new THREE.MeshLambertMaterial({color:0x6e7e56,side:THREE.DoubleSide,transparent:true,opacity:.85}),
  reed:MC(0x6a6a3a),bone:MC(0xd8d0b8),tarp:MC(0x4a3a24),lamp:glowMat(0x3a1a04,0xffa040,2.4),wisp:new THREE.SpriteMaterial({color:0xb8ff9a,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false})};
const inMire=(x,z,k=.6)=>boxK(x,z,MIRE,16)>k;
const wet=(x,z,m=.1)=>hAt(x,z)<MIRE_WATER-m;
const mireFree=(x,z,c=1.4)=>inMire(x,z,.85)&&freeGround(x,z,c)&&Math.hypot(x-TOADPOND.x,z-TOADPOND.z)>TOADPOND.r*.8&&Math.hypot(x-STEWPOOL.x,z-STEWPOOL.z)>STEWPOOL.r+3;

// ---------- the black water (one plane : the basin is the only ground under it) and the duckweed, the mud pool
{ const B=MIRE, w=B.x1-B.x0+40, d=B.z1-B.z0+40, g=new THREE.PlaneGeometry(w,d,1,1).rotateX(-Math.PI/2); const m=new THREE.Mesh(g,MIREMAT.water); m.position.set((B.x0+B.x1)/2,MIRE_WATER,(B.z0+B.z1)/2); m.receiveShadow=true; scene.add(m); MIRE8.water=m;
  const geo=new THREE.CircleGeometry(1,7).rotateX(-Math.PI/2), N=2200, im=new THREE.InstancedMesh(geo,MIREMAT.weed,N), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*5&&k<N;t++){ const x=RS(B.x0+10,B.x1-6), z=RS(B.z0+8,B.z1-8); if(!inMire(x,z,.9)||!wet(x,z,.2)) continue; const n=fbm2(x*.03+2,z*.03); if(n<.42) continue;
    const s=RS(1.4,5)*(n-.22); m4.compose(V3(x,MIRE_WATER+.03,z),q.setFromAxisAngle(V3(0,1,0),RS(0,6)),V3(s,1,s*RS(.6,1))); im.setMatrixAt(k,m4); c.setHex(0x6a8a2a).offsetHSL(RS(-.03,.03),0,RS(-.08,.04)); im.setColorAt(k,c); k++; }
  im.count=k; scene.add(im); farCull(im);
  const S0=STEWPOOL, mud=new THREE.Mesh(jitter(new THREE.CircleGeometry(S0.r+2,18,0).rotateX(-Math.PI/2),.4),MIREMAT.mud); mud.position.set(S0.x,MIRE_WATER+.06,S0.z); scene.add(mud); }

// ---------- rotten willows and cypresses, hanging moss, reeds
const MIRETREES=scatter(220,{x0:MIRE.x0+12,x1:MIRE.x1-8,z0:MIRE.z0+10,z1:MIRE.z1-10},(x,z)=>mireFree(x,z,3)&&Math.hypot(x-MAPMAKER_BOAT.x,z-MAPMAKER_BOAT.z)>12,9);
{ const ring=[]; for(let i=0;i<16;i++){ const a=i/16*6.28+RS(-.1,.1), r=TOADPOND.r+RS(3,7); ring.push({x:TOADPOND.x+Math.sin(a)*r,z:TOADPOND.z+Math.cos(a)*r,ry:RS(0,6)}); }   // the Toad Mother's pond : a ring of dead willows
  plantForest('dead',[...MIRETREES.filter((_,i)=>i%2),...ring],4,c=>c.setHSL(RS(.2,.28),.12,RS(.18,.26)));
  plantForest('twisted',MIRETREES.filter((_,i)=>!(i%2)),3,c=>c.setHSL(RS(.22,.3),.14,RS(.16,.24)));
  const fr=new Frame(0,0,0,0);   // moss hanging from the branches down to the water
  for(const s of [...MIRETREES,...ring]){ if(rnd()<.15) continue; const y=hAt(s.x,s.z); for(let i=0;i<6;i++){ const a=RS(0,6.28), r=RS(1,3.4), h=RS(2.5,5.5), top=RS(5.5,8.5);
    fr.geo(G('moss'+(i%2),()=>jitter(new THREE.PlaneGeometry(.4,1,1,4).translate(0,-.5,0),.06)),MIREMAT.moss,s.x+Math.sin(a)*r,y+top,s.z+Math.cos(a)*r,0,a,0,RS(.5,1),h,1,false); } } }
(()=>{ const geo=new THREE.ConeGeometry(.05,1.8,3).translate(0,.9,0), N=4200, im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({flatShading:true}),N), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*3&&k<N;){ const cx=RS(MIRE.x0+12,MIRE.x1-8), cz=RS(MIRE.z0+10,MIRE.z1-10); t++; if(!inMire(cx,cz,.85)) continue; const h0=hAt(cx,cz); if(h0<MIRE_WATER-1||h0>MIRE_WATER+.8) continue;
    for(let j=0;j<14&&k<N;j++){ const x=cx+RS(-2.5,2.5), z=cz+RS(-2.5,2.5); e.set(RS(-.2,.2),0,RS(-.2,.2)); q.setFromEuler(e); const s=RS(.7,1.4); m4.compose(V3(x,hAt(x,z)-.1,z),q,V3(1,s,1)); im.setMatrixAt(k,m4);
      c.setHex(rnd()<.6?0x6a6a3a:0x8a7a48).offsetHSL(0,0,RS(-.06,.04)); im.setColorAt(k,c); k++; } }
  im.count=k; scene.add(im); farCull(im); })();

// ---------- sunken boats, half-drowned pontoons, bones, abandoned fishers' huts
function boat(x,z,ry,sink,fr0){ const y=MIRE_WATER, fr=fr0||new Frame(x,y,z,ry);
  fr.box(1.6,.6,4.6,MAT.plankD,0,.3-sink,0,1,sink*.3,0,sink*.25); for(const s of[-1,1]) fr.box(.12,.5,4.4,MAT.plankD,s*.8,.55-sink,0,0,sink*.3,0,sink*.25); return fr; }
for(let i=0;i<9;i++){ const p=scatter(1,{x0:MIRE.x0+20,x1:MIRE.x1-20,z0:MIRE.z0+20,z1:MIRE.z1-20},(x,z)=>inMire(x,z,.9)&&wet(x,z,.4)&&freeGround(x,z,3),20)[0]; if(p) boat(p.x,p.z,p.ry,RS(.3,.8)); }
for(const [x,z,ry,n] of [[-182,-1052,1.6,9],[-232,-900,.3,6],[-470,-1110,2.1,5],[-300,-1210,.9,7],[-520,-1040,-.5,6]]){ const y=MIRE_WATER, fr=new Frame(x,y,z,ry);   // pontoons : planks on posts, sagging into the water
  for(let k=0;k<n;k++){ const dip=k>n-3?(k-n+3)*.25:0; fr.box(2.2,.14,1.1,MAT.plankG,0,.35-dip,k*1.2,1,dip*.2,0,RS(-.06,.06)); if(k%2===0) for(const s of[-1,1]) fr.box(.18,1.6,.18,MAT.beam,s*1,-.2,k*1.2,0); } }
for(const [ix,iz,ir] of MIRE_ISLES) for(let i=0;i<4;i++){ const a=RS(0,6.28), r=RS(1,ir*.8), x=ix+Math.sin(a)*r, z=iz+Math.cos(a)*r; new Frame(x,hAt(x,z)+.05,z,RS(0,6)).cyl(.06,.05,RS(.5,.9),MIREMAT.bone,0,0,0,5,0,0,0,Math.PI/2); }
for(const [x,z,ry] of [[-330,-940,.6],[-505,-1150,2.4],[-410,-880,-1]]){ const y=Math.max(hAt(x,z),MIRE_WATER), fr=new Frame(x,y,z,ry);   // abandoned fishers' huts on stilts
  for(const [sx,sz] of [[-1.6,-1.4],[1.6,-1.4],[-1.6,1.4],[1.6,1.4]]) fr.box(.2,2.6,.2,MAT.beam,sx,0,sz,0); fr.box(3.8,.15,3.4,MAT.plankG,0,1.3,0,1);
  fr.box(3.4,2.2,3,MAT.plankD,0,2.5,0,1,0,0,.06); for(const s of[-1,1]) fr.box(2.2,.12,3.6,MAT.thatch,s*1,3.9,0,1,0,0,-s*.5); fr.box(.9,1.5,.1,MAT.dark,0,2.1,1.52,0); addSolid(x,z,3.8,3.4,ry,y+4.2); }

// ---------- the Sharters' caches : a crate under a tarp and an orange lantern on each of the 8 islands, guarded. They fill up again (7.5 : every week)
const MIRE_LOOT=['denim','nylon','fleece','corduroy','flannel','leather','sporefelt'].filter(k=>FABRICS[k]);
for(let i=0;i<SHARTER_ISLES;i++){ const [x,z]=MIRE_ISLES[i], y=hAt(x,z), ry=RS(0,6), fr=new Frame(x,y,z,ry);
  fr.box(1.3,.9,1,MAT.plank,0,.45,0,1); fr.box(1.7,.08,1.5,MIREMAT.tarp,0,1,0,1,.12,0,-.1); fr.box(.08,2.2,.08,MAT.beam,1.4,1.1,.4,0); fr.box(.5,.08,.08,MAT.beam,1.2,2.2,.4,0);
  fr.box(.24,.32,.24,MIREMAT.lamp,1,1.95,.4,0); lightSrc(x+Math.cos(ry)*1.1,y+2,z-Math.sin(ry)*1.1,0xff9a40,26,1.6); addSolid(x,z,1.5,1.2,ry,y+1);
  const C={i,x,z,guards:[]}; MIRE8.caches.push(C);
  addInteract({pos:V3(x,y,z),r:2.4,when:()=>!st8().caches||!(st8().caches[i]>0)||GAME.playT-st8().caches[i]>BAL.world8.cache_refill_s,
    label:()=>C.guards.some(g=>!g.dead)?'The Sharters guard their cache':'Take the Sharters\' cache',
    act:()=>{ if(C.guards.some(g=>!g.dead)){ msg('Not while they stand here.',1.4); return; } const S8=st8(); S8.caches=S8.caches||{}; S8.caches[i]=GAME.playT; S8.sharterRep=(S8.sharterRep||0)-1;
      const R=BAL.world8.cache, n=R.money[0]+Math.floor(Math.random()*(R.money[1]-R.money[0]+1)); S.money=(S.money||0)+n; renderMoney(); dmgNum(V3(x,y+1.6,z),'+'+n+' $','');
      const f=R.fabrics[0]+Math.floor(Math.random()*(R.fabrics[1]-R.fabrics[0]+1)); for(let k=0;k<f;k++) dropLoot(V3(x+vRS(-1.5,1.5),y,z+vRS(-1.5,1.5)),pickS(MIRE_LOOT));
      SFX.loot&&SFX.loot(); msg('You take the Sharters\' cache. <i>They will know.</i>',2.4); }}); }

// ---------- will-o'-wisps over the water at night (7.5 : pale green)
for(let i=0;i<14;i++){ const s=new THREE.Sprite(MIREMAT.wisp); s.scale.setScalar(.5); s.visible=false; scene.add(s); MIRE8.wisps.push({s,x:0,z:0,ph:RS(0,6),t:0}); }

// =====================================================================================================================
// ---------- bodies
const MBM=(c,e)=>new THREE.MeshLambertMaterial({color:c,emissive:e||0,flatShading:true});
function makeLeech(){ const g=new THREE.Group(), u=g.userData, m=MBM(0x2a1e18), st=MBM(0x8a4a1a); u.segs=[];
  let prev=g; for(let i=0;i<5;i++){ const s=new THREE.Group(); s.position.z=i?-.36:0; prev.add(s); prev=s; u.segs.push(s); const r=.24-i*.025;
    part(G('lchS'+i,()=>new THREE.SphereGeometry(r,8,5).scale(1.1,.45,1.25)),m,0,0,0,s); part(G('lchT',()=>new THREE.BoxGeometry(.08,.03,.3)),st,0,r*.42,0,s); }
  part(G('lchM',()=>new THREE.TorusGeometry(.17,.05,6,10)),MBM(0x4a1a1a),0,0,.26,g); return g; }
function makeToad(s,col=0x4a5a2a,eyeC=0xffc040){ const g=new THREE.Group(), u=g.userData, m=MBM(col), b=MBM(0xc8b890), body=new THREE.Group(); g.add(body); u.body=body;
  part(G('tdB',()=>jitter(new THREE.SphereGeometry(.9,10,7).scale(1.1,.62,1.35),.05)),m,0,.55,0,body); part(G('tdBe',()=>new THREE.SphereGeometry(.8,9,6).scale(1,.4,1.2)),b,0,.32,.1,body);
  const head=new THREE.Group(); head.position.set(0,.75,.95); body.add(head); u.head=head; part(G('tdH',()=>new THREE.SphereGeometry(.55,9,6).scale(1.25,.6,1)),m,0,0,0,head);
  for(const x of[-1,1]) part(G('tdE',()=>new THREE.SphereGeometry(.13,7,5)),glowMat(0x302000,eyeC,.6),x*.34,.26,.15,head);
  u.sac=part(G('tdSac',()=>new THREE.SphereGeometry(.38,8,6)),MBM(0xd8c890),0,-.3,.35,head); u.tongue=part(G('tdTg',()=>new THREE.CylinderGeometry(.06,.08,1,5).translate(0,.5,0).rotateX(Math.PI/2)),MBM(0xc86a6a),0,-.08,.45,head); u.tongue.visible=false;
  for(let i=0;i<7;i++) part(G('tdW',()=>new THREE.SphereGeometry(.07,5,4)),MBM(0xb8a83a),RS(-.7,.7),RS(.8,1),RS(-.8,.7),body);
  u.legs=[]; for(const [x,z,f] of [[-.8,.6,0],[.8,.6,0],[-.9,-.7,1],[.9,-.7,1]]){ const L=new THREE.Group(); L.position.set(x,.3,z); body.add(L); part(G('tdL'+f,()=>new THREE.SphereGeometry(f?.42:.24,7,5).scale(1,.55,1.4)),m,0,0,0,L); u.legs.push(L); }
  g.scale.setScalar(s); return g; }
function animToad(g,speed,dt,t,pose){ const u=g.userData; u.ph=(u.ph||0)+dt*(2+speed*2.2); u.body.position.y=Math.max(0,Math.sin(u.ph))*.18*Math.min(1,speed/2)+pose*-.12;
  u.body.rotation.x=lerp(u.body.rotation.x,pose*-.25,Math.min(1,dt*8)); u.sac.scale.setScalar(1+Math.max(0,Math.sin(t*3+u.ph*.1))*.25+(u.croak||0)*1.6); }
function makeSwarm(){ const g=new THREE.Group(), u=g.userData, n=240, p=new Float32Array(n*3); u.base=[]; for(let i=0;i<n;i++){ const v=V3(vRS(-1,1),vRS(-1,1),vRS(-1,1)).normalize().multiplyScalar(Math.cbrt(Math.random())*2); u.base.push(v); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(p,3)); u.geo=geo;
  g.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0x0a0806,size:.09}))); const red=new THREE.Points(geo,new THREE.PointsMaterial({color:0x8a1010,size:.05})); red.position.y=.05; g.add(red); return g; }
function animSwarm(g,dt,t,k=1){ const u=g.userData, a=u.geo.attributes.position; for(let i=0;i<u.base.length;i++){ const b=u.base[i], w=t*3+i;
  a.setXYZ(i,(b.x+Math.sin(w*1.3)*.3)*k,1.6+(b.y*.6+Math.sin(w*1.7)*.25)*k,(b.z+Math.cos(w*1.1)*.3)*k); } a.needsUpdate=true; }
function makeEel(){ const g=new THREE.Group(), u=g.userData, m=MBM(0x3a4a40,0x061008); u.segs=[]; let prev=g;
  for(let i=0;i<7;i++){ const s=new THREE.Group(); s.position.z=i?-.45:0; prev.add(s); prev=s; u.segs.push(s); part(G('eelS'+i,()=>new THREE.CylinderGeometry(.16-i*.017,.17-i*.017,.48,7).rotateX(Math.PI/2)),m,0,0,0,s); }
  part(G('eelH',()=>new THREE.SphereGeometry(.2,8,6).scale(.9,.75,1.5)),m,0,.02,.3,g); u.jaw=part(G('eelJ',()=>new THREE.BoxGeometry(.18,.05,.3)),MBM(0xd8d080),0,-.1,.35,g);
  for(const x of[-1,1]) part(G('eelE',()=>new THREE.SphereGeometry(.035,5,4)),glowMat(0x101010,0xffffa0,.8),x*.11,.1,.42,g); return g; }
function animSnake(g,dt,t,speed,amp=.35){ const u=g.userData; u.ph=(u.ph||0)+dt*(3+speed*1.5); u.segs.forEach((s,i)=>{ if(i) s.rotation.y=Math.sin(u.ph-i*.9)*amp; }); }
function makeBlob(r,col=0x4a3420){ const g=new THREE.Group(), u=g.userData, body=new THREE.Group(); g.add(body); u.body=body;
  part(G('blob'+r,()=>jitter(new THREE.IcosahedronGeometry(r,2),r*.09).scale(1,.75,1).translate(0,r*.55,0)),MIREMAT.mud.clone(),0,0,0,body);
  for(let i=0;i<Math.round(r*4);i++){ const a=RS(0,6.28), y=RS(.2,1.1)*r, rr=Math.sqrt(Math.max(.05,1-((y/r-.55)/.75)**2))*r*.98;   // bones, boots, branches, dead fish
    const k=i%4, o=k===0?part(G('bBone',()=>new THREE.CylinderGeometry(.06,.05,.8,5)),MIREMAT.bone,0,0,0,body):k===1?part(G('bBoot',()=>new THREE.BoxGeometry(.25,.35,.45)),MC(0x1e1610),0,0,0,body):k===2?part(G('bBr',()=>new THREE.CylinderGeometry(.04,.06,1.4,4)),MAT.beam,0,0,0,body):part(G('bFish',()=>new THREE.ConeGeometry(.12,.6,5).rotateX(Math.PI/2)),MC(0x8a9a9a),0,0,0,body);
    o.position.set(Math.sin(a)*rr,y,Math.cos(a)*rr); o.rotation.set(RS(0,3),RS(0,3),RS(0,3)); }
  u.eyes=[-1,1].map(x=>part(G('bEye',()=>new THREE.SphereGeometry(.14,6,5)),glowMat(0x302000,0xffe040,1.2),x*.35*r/2.6,r*1.1,r*.55,body)); return g; }
function animBlob(g,dt,t,k=0){ const u=g.userData; u.body.scale.set(1+Math.sin(t*2.2)*.04+k*.25,1+Math.sin(t*2.2+1)*.05+k*.3,1+Math.sin(t*1.9)*.04+k*.25); }
// a human the Mire keeps (the Drowned, the Reeve, the Mapmaker) : the human rig if it loaded, else a plain body
function mireHuman(o,sc=1){ if(HUM_OK){ const g=makeHuman(Object.assign({cls:'poor',female:false,skin:0x6a7a80,hair:0x1e1814,eye:'#e8e8e0',hairStyle:'short',age:1,build:'thin',top:'robe',topC:0x3a4a40,fab:'twill',ragged:true,bottom:'hose',botC:0x2a3028,feet:'boots',dirt:2,mortal:true},o)), u=g.userData;
    if(u.head) for(let i=0;i<3;i++) part(G('dWeed',()=>new THREE.CircleGeometry(.07,6)),MIREMAT.weed,RS(-.2,.2),-.25,RS(-.1,.1),u.head).rotation.x=-1.2;
    g.scale.multiplyScalar(sc); g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); return g; }
  const g=makeShepherd(); g.scale.setScalar(sc*.85); g.traverse(m=>{ if(m.isMesh&&m.material===SHEP_M.cloak) m.material=MBM(o.topC||0x3a4a40); }); return g; }
function animMH(g,speed,dt,t,pose=0){ if(g.userData.mixer) animHuman(g,speed,dt,t); else animShepherd(g,speed,dt,t,pose); }
function makeToadMother(){ const g=makeToad(4.6,0x5a6a30,0xffd040), u=g.userData;   // 7 m sitting ; lily pads and small toads on her back ; a throat that glows when she sings
  for(let i=0;i<7;i++) part(G('tmLily',()=>new THREE.CircleGeometry(.16,8).rotateX(-Math.PI/2)),MIREMAT.weed,RS(-.6,.6),1.12+RS(-.04,.04),RS(-.7,.5),u.body);
  for(let i=0;i<4;i++) part(G('tmBaby',()=>new THREE.SphereGeometry(.06,6,4).scale(1,.6,1.2)),MBM(0x4a5a2a),RS(-.5,.5),1.14,RS(-.6,.4),u.body);
  u.sac.material=new THREE.MeshLambertMaterial({color:0xc8e0a8,emissive:0x8aff6a,emissiveIntensity:0,transparent:true,opacity:.85}); return g; }

// ---------- the shared frame : dead, far, hurt, the brain ; then the ground or the water, the ground attacks, the shove
function mTick(c,dt,t,brain,anim,o={}){ const g=c.g;
  if(c.dead){ if(c.pool){ if(g.visible) (o.fall||vFall)(c,dt); return; } bDead(c,dt,c.away||45,o.fall||vFall); return; }
  c.t-=dt; c.cd-=dt; if(bFar(c,c.show||100)&&!c.angry) return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let r=[0,0];
  if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0){ c.state='chase'; c.angry=true; } }
  else if(c.state==='stagger'){ vKnock(c,dt); if(c.t<=0) c.state='chase'; }
  else { if(c.state==='recover'&&c.t<=0) c.state='chase'; r=brain(c,dt,t,dx,dz,d)||[0,0]; }
  bTickAoe(c,dt); if(!c.noShove&&!c.under) vShove(c,d,dx,dz);
  const gy=hAt(c.pos.x,c.pos.z); c.pos.y=c.swim?Math.max(gy,MIRE_WATER-c.swim):gy; g.position.set(c.pos.x,c.pos.y+(c.yOff||0),c.pos.z); g.rotation.y=c.h; if(anim) anim(g,r[0],dt,t,r[1],c); }
// hidden (in a hole, under the water, not tonight) : dead for the fists and the lock-on, kept by its own update
function mHold(c,h){ c.dead=true; c.hold=h; c.g.visible=false; bClearAoe(c); }
const mSpeed=(c,water,land)=>hAt(c.pos.x,c.pos.z)<MIRE_WATER-.25?water:land;

// ---------- Giant Leech : under the surface (you see a wave). It sticks to you and drains until you hit it or roll
function leechBrain(c,dt,t,dx,dz,d){ const B=VB('giantleech'), M=B.moves;
  if(c.state==='latch'){ const a=player.h+2.2; c.pos.x=player.pos.x+Math.sin(a)*.5; c.pos.z=player.pos.z+Math.cos(a)*.5; c.h=a+Math.PI; c.swim=0; c.yOff=.6;
    c.dr=(c.dr||0)+dt; if(c.dr>=.5){ c.dr=0; if(hurtPlayer(M.drain.dps*.5,c.pos,0)) c.hp=Math.min(c.max,c.hp+M.drain.dps*.5); }
    if(player.st==='roll'||c.t<=0||player.dead){ c.state='recover'; c.t=.8; c.cd=M.sucker.cd_s; c.yOff=0; c.swim=.15; msg('The leech lets go.',1); } return [0,0]; }
  c.swim=.15; c.yOff=0; const sp=mSpeed(c,M.speed_mps,1.5);
  if(vSees(c,M.sight_m,M.leash_m)||vBusy(c)||c.state==='recover'){ c.seen=true;
    return [bMelee(c,dt,{speed:sp,reach:M.sucker.reach_m,wind:M.sucker.wind_s,strike:.2,dmg:B.attacks.sucker,cd:M.sucker.cd_s,lunge:3,rec:.4,
      onHit:o=>{ o.state='latch'; o.t=M.drain.max_s; o.dr=0; msg('A leech is stuck to you ! Hit it or roll.',1.6); }},dx,dz,d),0]; }
  if(vHome(c,dt,sp)>2) return [sp,0]; c.seen=false; return [vWander(c,dt,8,1.6),0]; }
CREATURE_UPDATE.giantleech=(c,dt,t)=>mTick(c,dt,t,leechBrain,(g,s,dt,t)=>animSnake(g,dt,t,s,.5));

// ---------- Ox-Toad : sits in the water in twos and threes. Tongue (pulls you), crushing jump, the croak that pushes you away
function toadBrain(c,dt,t,dx,dz,d){ const B=VB('oxtoad'), M=B.moves, u=c.g.userData; c.jcd=(c.jcd??RS(2,M.jump.cd_s))-dt; c.kcd=(c.kcd??RS(3,M.croak.cd_s))-dt; u.croak=Math.max(0,(u.croak||0)-dt*2); u.tongue.visible=false;
  const sp=mSpeed(c,M.water_speed_mps,M.land_speed_mps);
  if(c.state==='twind'){ vFace(c,dx,dz,dt,6); if(c.t<=0){ c.state='recover'; c.t=.5; c.cd=M.tongue.cd_s; u.tongue.visible=true; u.tongue.scale.z=Math.min(d,M.tongue.range_m);
      const fr=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.6; if(d<M.tongue.range_m+.6&&fr&&!player.iframe&&hurtPlayer(B.attacks.tongue,c.pos)){ const k=Math.min(M.tongue.pull_m,d-1.8); if(k>0) moveHero(-dx/d*k,-dz/d*k); } } return [0,.5]; }
  if(c.state==='jwind'){ if(c.t<=0){ c.state='jump'; c.t=.45; c.jfrom=c.pos.clone(); } return [0,1]; }
  if(c.state==='jump'){ const k=1-c.t/.45, A=c.jto; c.pos.x=lerp(c.jfrom.x,A.x,k); c.pos.z=lerp(c.jfrom.z,A.z,k); c.yOff=Math.sin(k*Math.PI)*3; if(c.t<=0){ c.yOff=0; c.state='recover'; c.t=.6; } return [0,-.5]; }
  if(c.state==='kwind'){ u.croak=1; if(c.t<=0){ c.state='recover'; c.t=.4; c.kcd=M.croak.cd_s; SFX.growl(); if(d<M.croak.radius_m&&!player.iframe){ moveHero(dx/(d||1)*M.croak.push_m,dz/(d||1)*M.croak.push_m); msg('The croak throws you back.',1); } } return [0,0]; }
  if(vSees(c,M.sight_m,M.leash_m)||vBusy(c)||c.state==='recover'){ c.seen=true; if(c.state==='recover') return [0,0];
    if(c.kcd<=0&&d<M.croak.radius_m){ c.state='kwind'; c.t=M.croak.wind_s; beep(70,.6,'sawtooth',.05,0,1); return [0,0]; }
    if(c.jcd<=0&&d>3&&d<12){ c.state='jwind'; c.t=M.jump.wind_s; c.jcd=M.jump.cd_s; c.jto=player.pos.clone(); bAoe(c,c.jto.x,c.jto.z,M.jump.radius_m,M.jump.wind_s+.45,B.attacks.jump,0,{col:0x8aa040}); return [0,1]; }
    if(c.cd<=0&&d<M.tongue.range_m&&d>1.5){ c.state='twind'; c.t=M.tongue.wind_s; u.croak=.5; return [0,.5]; }
    c.state='chase'; vFace(c,dx,dz,dt,4); if(d>3.5){ moveCreature(c,dx,dz,sp,dt,c.rad); return [sp,0]; } return [0,0]; }
  if(vHome(c,dt,sp)>2) return [sp,0]; c.seen=false; c.state='idle'; return [0,0]; }
CREATURE_UPDATE.oxtoad=(c,dt,t)=>mTick(c,dt,t,toadBrain,animToad);

// ---------- Mosquito Swarm : a black cloud that follows you. 24 a second inside it, and poison. Plain hits do half (a charged blow scatters it)
function swarmBrain(c,dt,t,dx,dz,d){ const B=VB('mosquitoswarm'), M=B.moves; c.noShove=true; c.yOff=0;
  if(st8().toadJoined){ c.dead=true; c.pool=true; c.g.visible=false; return [0,0]; }
  if(vSees(c,M.sight_m,M.leash_m)){ c.seen=true; c.state='chase'; if(d>.6) moveCreature(c,dx,dz,M.speed_mps,dt,.2);
    c.sT=(c.sT||0)+dt; if(d<M.radius_m&&c.sT>=1&&!player.iframe){ c.sT=0; if(hurtPlayer(B.attacks.stings,c.pos,0)) addEffect('poison',{dps:M.poison_dps,s:M.poison_s}); }
    if(d<20&&Math.random()<dt*2) beep(vRS(520,680),.25,'sawtooth',.008,0,.3); return [0,0]; }
  c.state='idle'; if(vHome(c,dt,2)>2) return [2,0]; return [vWander(c,dt,6,1),0]; }
CREATURE_UPDATE.mosquitoswarm=(c,dt,t)=>mTick(c,dt,t,swarmBrain,(g,s,dt,t)=>animSwarm(g,dt,t),{fall:(c,dt)=>{ c.dT+=dt; animSwarm(c.g,dt,GAME.t,1+c.dT*3); if(c.dT>.8) c.g.visible=false; }});
{ const _hd=heroHitDamage; heroHitDamage=function(c,crit,mult=1){ const d=_hd(c,crit,mult); return c&&c.plainRes&&mult<=1?Math.round(d*(1-c.plainRes/100)):d; }; }

// ---------- Eel : waits in a hole in the deep channels ; out when you pass. Bite, and a shock that freezes you 0.5 s
function eelBrain(c,dt,t,dx,dz,d){ const B=VB('eel'), M=B.moves, home=dxz(player.pos,c.home);
  if(c.state==='rise'){ c.swim=lerp(1.4,.2,1-c.t/.5); if(c.t<=0){ c.state='chase'; c.swim=.2; } return [0,0]; }
  c.swim=.2; c.scd=(c.scd??2)-dt;
  if(c.state==='swind'){ if(Math.random()<dt*40) sparks(c.pos.clone().add(V3(vRS(-1,1),.3,vRS(-1,1))),2,0x8ad0ff,3); if(c.t<=0){ c.state='recover'; c.t=.5; c.scd=M.shock.cd_s; } return [0,0]; }
  if(home>M.leash_m||player.dead){ if(vHome(c,dt,M.speed_mps)<1.2){ mHold(c,'hide'); c.hp=c.max; c.seen=false; } return [M.speed_mps,0]; }
  c.seen=true; if(!vBusy(c)&&c.state!=='recover'&&c.scd<=0&&d<M.shock.radius_m){ c.state='swind'; c.t=M.shock.wind_s; beep(1400,.5,'square',.02,0,1.4);
    bAoe(c,c.pos.x,c.pos.z,M.shock.radius_m,M.shock.wind_s,B.attacks.shock,0,{col:0x8ad0ff,fx:()=>addEffect('shock',{s:M.shock.paralyse_s})}); return [0,0]; }
  return [bMelee(c,dt,{speed:M.speed_mps,reach:M.bite.reach_m,wind:M.bite.wind_s,strike:.2,dmg:B.attacks.bite,cd:M.bite.cd_s,lunge:4,rec:.45},dx,dz,d),0]; }
CREATURE_UPDATE.eel=(c,dt,t)=>{ if(c.dead&&c.hold==='hide'){ if(dxz(player.pos,c.home)<VM('eel').sight_m&&!player.dead&&GAME.state==='play'){ vRevive(c,'rise'); c.t=.5; c.swim=1.4; vDirt(c.pos,0x3a4a30,12); } return; } mTick(c,dt,t,eelBrain,(g,s,dt,t)=>{ animSnake(g,dt,t,s+1,.3); g.userData.jaw.rotation.x=Math.max(0,Math.sin(t*6))*.3; }); };

// ---------- The Drowned : bodies the Mire keeps standing. Out of the water without a sound, 3 to 5, mostly at night and in fog. Slow, never stop
const DROWN={t:0};
function drownedBrain(c,dt,t,dx,dz,d){ const B=VB('drowned'), M=B.moves;
if(c.state==='rise'){ c.yOff=lerp(-1.8,0,1-c.t/2); vFace(c,dx,dz,dt,2); if(Math.random()<dt*8) vDirt(c.pos,0x2a3a2a,4); if(c.t<=0){ c.state='chase'; c.yOff=0; } return [0,0]; }
  if(player.dead||dxz(player.pos,c.home)>M.leash_m){ if(vHome(c,dt,M.speed_mps)<1.5){ mHold(c,'under'); c.seen=false; } return [M.speed_mps,0]; }
  c.seen=true; if(c.grab>0){ c.grab-=dt; vFace(c,dx,dz,dt,8); return [0,0]; }
  return [bMelee(c,dt,{speed:M.speed_mps,reach:M.grab.reach_m,wind:M.grab.wind_s,strike:.24,dmg:B.attacks.grab,cd:M.grab.cd_s,lunge:1,rec:.5,turn:5,onWind:o=>{ o.g.userData.swingT=o.g.userData.swingD=.5; },
    onHit:o=>{ o.grab=M.grab.hold_s; addEffect('grab',{s:M.grab.hold_s}); if(MIRE8.drowned.some(x=>x!==o&&x.grab>0)){ DROWN.t=Math.max(DROWN.t,M.grab.hold_s*2); msg('Two of them hold you : they pull you under !',1.6); } }},dx,dz,d),0]; }
CREATURE_UPDATE.drowned=(c,dt,t)=>{ if(c.dead&&c.hold==='under'){ const M=VM('drowned'); if(!player.dead&&GAME.state==='play'&&dxz(player.pos,c.home)<M.rise_m&&(S.nightK>.55||BLIND.t>0||c.day)){ vRevive(c,'rise'); c.t=vRS(1.2,2.2); c.yOff=-1.8; } return; }
  mTick(c,dt,t,drownedBrain,(g,s,dt,t)=>animMH(g,s,dt,t)); };

// ---------- the Sharters on their islands : they guard the cache, then go back to it
function guardBrain(c,dt,t,dx,dz,d){ const B=VB('mireguard'), M=B.moves; c.pcd=(c.pcd??RS(2,M.push.cd_s))-dt;
  if(vSees(c,M.sight_m,M.leash_m)||vBusy(c)||c.state==='recover'){ c.seen=true;
    const push=c.pcd<=0&&!vBusy(c)&&c.state!=='recover'&&d<M.push.reach_m+.4; if(push) c.pcd=M.push.cd_s;
    return [bMelee(c,dt,{speed:M.speed_mps,reach:M.knife.reach_m,wind:push?M.push.wind_s:M.knife.wind_s,strike:.22,dmg:c.atkP?B.attacks.push:B.attacks.knife,cd:M.knife.cd_s,lunge:2,rec:.4,
      onWind:o=>{ o.atkP=push; o.g.userData.swingT=o.g.userData.swingD=.42; },onHit:o=>{ if(o.atkP) addEffect('stun',{s:M.push.fall_s}); }},dx,dz,d),0]; }
  if(vHome(c,dt,M.speed_mps)>1.5) return [M.speed_mps,0]; c.seen=false; c.hp=Math.min(c.max,c.hp+c.max*.05*dt); return [0,0]; }
CREATURE_UPDATE.mireguard=(c,dt,t)=>mTick(c,dt,t,guardBrain,(g,s,dt,t)=>animMH(g,s,dt,t));

// ---------- The Drowned Reeve (guardian of Stillwater, 56) : 2.5 m, an anchor chain round his neck, in the stilts pond
function reeveBrain(c,dt,t,dx,dz,d){ const B=VB('drownedreeve'), M=B.moves; c.ccd=(c.ccd??3)-dt; c.acd=(c.acd??5)-dt; const fight=!player.dead&&dxz(player.pos,c.home)<M.leash_m;
  bBossBar(c,fight&&c.seen); if(c.state==='cwind'||c.state==='awind'){ vFace(c,dx,dz,dt,2); if(c.t<=0){ c.state='recover'; c.t=.6; } return [0,1]; }
  if(!fight){ bClearAoe(c); if(vHome(c,dt,M.speed_mps)>1.5) return [M.speed_mps,0]; c.seen=false; c.hp=Math.min(c.max,c.hp+c.max*.05*dt); return [0,0]; }
  if(!vSees(c,M.leash_m,M.leash_m)&&!c.seen) return [0,0]; c.seen=true;
  if(c.grab>0){ c.grab-=dt; return [0,0]; }
  if(!vBusy(c)&&c.state!=='recover'){
    if(c.ccd<=0&&d<M.chain.radius_m+1){ c.state='cwind'; c.t=M.chain.wind_s; c.ccd=M.chain.cd_s; bAoe(c,c.pos.x,c.pos.z,M.chain.radius_m,M.chain.wind_s,B.attacks.chain,B.minimum.chain,{col:0x9ab0c0}); beep(140,.6,'square',.03,0,1); return [0,1]; }   // the chain swept all round
    if(c.acd<=0&&d>M.anchor.range_m[0]&&d<M.anchor.range_m[1]){ c.state='awind'; c.t=M.anchor.wind_s; c.acd=M.anchor.cd_s; bAoe(c,player.pos.x,player.pos.z,M.anchor.radius_m,M.anchor.wind_s,B.attacks.anchor,B.minimum.anchor,{col:0xff8a4a}); SFX.growl(); return [0,1]; } }
  return [bMelee(c,dt,{speed:M.speed_mps,reach:M.grab.reach_m,wind:M.grab.wind_s,strike:.24,dmg:B.attacks.grab,min:B.minimum.grab,cd:M.grab.cd_s,lunge:1.5,rec:.5,turn:4,
    onWind:o=>{ o.g.userData.swingT=o.g.userData.swingD=.5; },onHit:o=>{ o.grab=M.grab.hold_s; addEffect('grab',{s:M.grab.hold_s}); }},dx,dz,d),0]; }
CREATURE_UPDATE.drownedreeve=(c,dt,t)=>{ if(c.dead) bBossBar(c,false); mTick(c,dt,t,reeveBrain,(g,s,dt,t,p)=>animMH(g,s,dt,t,p)); };

// ---------- Big Stew (extra boss, 64) : a 5 m heap of brown muck. Mud balls that slow you, a wave of mud, he crushes you,
// he hides under the mud and comes up under your feet ; at half his life he splits in 3 heaps : beat them before they stick back together
function stewBrain(c,dt,t,dx,dz,d){ const B=VB('bigstew'), M=B.moves, u=c.g.userData; c.bcd=(c.bcd??4)-dt; c.wcd=(c.wcd??6)-dt; c.scd=(c.scd??9)-dt; c.ucd=(c.ucd??12)-dt; u.swell=Math.max(0,(u.swell||0)-dt);
  const fight=!player.dead&&dxz(player.pos,c.home)<M.leash_m&&(c.seen||vSees(c,M.sight_m,M.leash_m)); bBossBar(c,fight||c.state==='split');
  if(c.state==='split'){ c.g.visible=false; c.t2=(c.t2||0)+dt; const alive=MIRE8.heaps.filter(h=>!h.dead);
    if(!alive.length){ c.g.visible=true; c.hp=0; c.splitDone=true; killCreature(c); return [0,0]; }
    c.hp=alive.reduce((a,h)=>a+h.hp,0); if(c.t2>M.split.rejoin_s){ const p=alive.reduce((a,h)=>a.add(h.pos),V3()).multiplyScalar(1/alive.length);   // they stick back together
      for(const h of alive){ h.dead=true; h.g.visible=false; } c.pos.set(p.x,0,p.z); c.state='chase'; c.g.visible=true; c.scd=10; c.split=false; msg('The heaps crawl back together.',1.8); vDirt(c.pos,0x4a3420,40); }
    return [0,0]; }
  if(c.state==='under'){ c.g.visible=false; if(c.t<=0){ c.state='recover'; c.t=.8; c.g.visible=true; c.pos.set(c.uto.x,0,c.uto.z); vDirt(c.pos,0x4a3420,40); SHAKE=Math.max(SHAKE,.5); } return [0,0]; }
  if(/wind$/.test(c.state)){ if(c.state==='lwind') u.swell=1; vFace(c,dx,dz,dt,2); if(c.t<=0){ if(c.state==='uwind'){ c.state='under'; c.t=.4; } else { c.state='recover'; c.t=.7; } } return [0,0]; }
  if(!fight){ bClearAoe(c); if(vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; c.seen=false; c.hp=Math.min(c.max,c.hp+c.max*.03*dt); return [0,0]; }
  c.seen=true; if(c.state==='recover'){ return [0,0]; }
  if(c.hp<=c.max*M.split.at_pct/100&&!c.split&&c.scd<=0) return stewSplit(c),[0,0];
  if(c.ucd<=0&&d>4){ c.state='uwind'; c.t=M.burrow.wind_s; c.ucd=M.burrow.cd_s; c.uto=player.pos.clone(); bAoe(c,c.uto.x,c.uto.z,M.burrow.radius_m,M.burrow.wind_s+.4,B.attacks.slam,B.minimum.slam,{col:0x8a6a3a}); beep(60,1.2,'sawtooth',.05,0,1.6); return [0,0]; }
  if(c.scd<=0&&d<M.slam.radius_m+1){ c.state='lwind'; c.t=M.slam.wind_s; c.scd=M.slam.cd_s; bAoe(c,c.pos.x,c.pos.z,M.slam.radius_m,M.slam.wind_s,B.attacks.slam,B.minimum.slam,{col:0xff6a2a}); SFX.growl(); return [0,0]; }   // he swells 0.8 s, then flops
  if(c.wcd<=0&&d<M.mudwave.length_m){ c.state='wwind'; c.t=M.mudwave.wind_s; c.wcd=M.mudwave.cd_s; const fx=dx/(d||1), fz=dz/(d||1);
    for(let k=1;k<=3;k++){ const s=k/3*M.mudwave.length_m-1; bAoe(c,c.pos.x+fx*s,c.pos.z+fz*s,M.mudwave.width_m/2,M.mudwave.wind_s,B.attacks.mudwave,B.minimum.mudwave,{col:0x8a6a3a}); } return [0,0]; }
  if(c.bcd<=0){ c.state='bwind'; c.t=M.mudballs.wind_s; c.bcd=M.mudballs.cd_s; for(let k=0;k<M.mudballs.count;k++){ const a=vRS(0,6.28), r=k?vRS(1.5,4):0;
      bAoe(c,player.pos.x+Math.sin(a)*r,player.pos.z+Math.cos(a)*r,M.mudballs.radius_m,M.mudballs.wind_s+.5+k*.15,B.attacks.mudballs,B.minimum.mudballs,{col:0x6a4a2a,fx:()=>addEffect('slow',{pct:M.mudballs.slow_pct,s:M.mudballs.slow_s})}); } beep(110,.4,'triangle',.05,0,1); return [0,0]; }
  vFace(c,dx,dz,dt,1.5); if(d>4){ moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); return [M.speed_mps,0]; } return [0,0]; }
function stewSplit(c){ const M=VM('bigstew'); c.split=true; c.state='split'; c.t2=0; bClearAoe(c); vDirt(c.pos,0x4a3420,60); SHAKE=Math.max(SHAKE,.7); msg('<b>Big Stew</b> splits in three ! Beat the heaps before they stick back together.',2.6);
  const each=Math.max(1,Math.round(c.hp/M.split.heaps)); MIRE8.heaps.forEach((h,i)=>{ const a=i/3*6.28; vRevive(h,'chase'); h.dead=false; h.angry=true; h.seen=true; h.hp=h.max=each; h.pos.set(c.pos.x+Math.sin(a)*4,0,c.pos.z+Math.cos(a)*4); h.g.visible=true; }); }
function heapBrain(c,dt,t,dx,dz,d){ const B=VB('bigstew'), M=B.moves.heap; if(player.dead) return [0,0];
  return [bMelee(c,dt,{speed:M.speed_mps,reach:M.reach_m,wind:M.wind_s,strike:.22,dmg:B.attacks.heaps,min:B.minimum.heaps,cd:M.cd_s,lunge:2,rec:.4},dx,dz,d),0]; }
CREATURE_UPDATE.bigstew=(c,dt,t)=>{ if(c.dead){ bBossBar(c,false); } mTick(c,dt,t,stewBrain,(g,s,dt,t)=>animBlob(g,dt,t,g.userData.swell||0)); };
CREATURE_UPDATE.stewheap=(c,dt,t)=>mTick(c,dt,t,heapBrain,(g,s,dt,t)=>animBlob(g,dt,t*1.6),{fall:(c,dt)=>{ c.dT+=dt; c.g.scale.multiplyScalar(Math.pow(.2,dt)); if(c.dT>1) c.g.visible=false; }});

// ---------- The Toad Mother (very rare and sacred, 64) : on her pond on full-moon nights. Calm until you hit her
function moonFull(){ const S8=st8(); return S.nightK>.6&&((S8.nightN||0)%VM('toadmother').full_moon_every_nights)===1; }
function motherBrain(c,dt,t,dx,dz,d){ const B=VB('toadmother'), M=B.moves, u=c.g.userData; c.tcd=(c.tcd??4)-dt; c.dcd=(c.dcd??8)-dt; c.scd=(c.scd??6)-dt; c.ccd=(c.ccd??0)-dt; u.tongue.visible=false;
  u.sac.material.emissiveIntensity=Math.max(0,u.sac.material.emissiveIntensity-dt);
  if(c.state==='sit'){ vFace(c,dx,dz,dt,.3); if(d<60&&Math.random()<dt*.15){ u.sac.material.emissiveIntensity=1.2; beep(48,2.4,'sine',.06,0,2.5); SHAKE=Math.max(SHAKE,.2); } return [0,0]; }   // her song over the Mire
  const fight=!player.dead&&dxz(player.pos,c.home)<TOADPOND.r+18; bBossBar(c,fight);
  if(!fight){ bClearAoe(c); if(vHome(c,dt,2)<2){ c.state='sit'; c.calm=true; c.angry=false; } return [2,0]; }
  if(c.state==='under'){ c.g.visible=false; if(c.t<=0){ c.state='recover'; c.t=1; c.g.visible=true; c.pos.set(c.uto.x,0,c.uto.z); SHAKE=Math.max(SHAKE,.8); vDirt(c.pos,0x2a3a2a,60); } return [0,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,1.2);
    if(c.state==='dwind'&&Math.random()<dt*30) SMOKEP.spawn(c.uto.x+vRS(-2,2),MIRE_WATER+.1,c.uto.z+vRS(-2,2),0,vRS(.5,1.5),0,.5,.3,new THREE.Color(0xb8d0a8),.8,0,0,.9);   // bubbles where she will come up
    if(c.state==='swind') u.sac.material.emissiveIntensity=1.5;
    if(c.t<=0){ if(c.state==='dwind'){ c.state='under'; c.t=.3; } else if(c.state==='twind'){ c.state='recover'; c.t=.6; u.tongue.visible=true; u.tongue.scale.z=Math.min(d,M.tongue.range_m)/4.6;
        const fr=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.7; if(d<M.tongue.range_m&&fr&&!player.iframe&&hurtPlayer(B.attacks.tongue,c.pos,B.minimum.tongue)){ const k=Math.min(M.tongue.pull_m,d-4); if(k>0) moveHero(-dx/d*k,-dz/d*k); } }
      else { c.state='recover'; c.t=.6; SHAKE=Math.max(SHAKE,1); if(dxz(player.pos,c.pos)<TOADPOND.r+20) addEffect('slow',{pct:M.song.slow_pct,s:M.song.slow_s}); msg('Her song shakes the world. You are slowed.',1.6); } } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.ccd<=0){ c.ccd=M.call.cd_s; let n=0; for(const o of MIRE8.brood) if(o.dead&&n<M.call.toads){ n++; vRevive(o,'chase'); o.dead=false; o.angry=true; o.seen=true; const a=vRS(0,6.28); o.pos.set(c.pos.x+Math.sin(a)*8,0,c.pos.z+Math.cos(a)*8); o.g.visible=true; vDirt(o.pos,0x2a3a2a,20); }
    if(n) msg('The pond fills with Ox-Toads.',1.8); }
  if(c.dcd<=0){ c.state='dwind'; c.t=M.dive.wind_s; c.dcd=M.dive.cd_s; c.uto=player.pos.clone(); bAoe(c,c.uto.x,c.uto.z,M.dive.radius_m,M.dive.wind_s+.3,B.attacks.dive,B.minimum.dive,{col:0xb8ff9a}); return [0,0]; }
  if(c.scd<=0){ c.state='swind'; c.t=M.song.wind_s; c.scd=M.song.cd_s; beep(40,1.2,'sine',.08,0,1.4); return [0,0]; }
  if(c.tcd<=0&&d<M.tongue.range_m){ c.state='twind'; c.t=M.tongue.wind_s; c.tcd=M.tongue.cd_s; u.croak=.6; return [0,0]; }
  vFace(c,dx,dz,dt,.8); if(d>8){ moveCreature(c,dx,dz,2.2,dt,c.rad); return [2.2,0]; } return [0,0]; }
CREATURE_UPDATE.toadmother=(c,dt,t)=>{ const on=moonFull();
  if(c.dead){ bBossBar(c,false); if(c.hold==='moon'){ if(on){ vRevive(c,'sit'); c.calm=true; c.angry=false; } return; } if(c.g.visible) vFall(c,dt); if(!on) mHold(c,'moon'); return; }   // killed : back at the next full moon
  if(!on&&c.state==='sit'){ mHold(c,'moon'); return; } if(c.state==='sit') c.g.visible=dxz(c.pos,camera.position)<160;
  mTick(c,dt,t,motherBrain,(g,s,dt,t,p)=>animToad(g,s*.4,dt,t,p)); };

// ---------- The Drowned Mapmaker (Scroll Master, 56) : under a sunken boat in the reeds. You dive under the hull ; she comes out to fight.
// Card-blades, the drowned hand, she pulls you into the deep water (you drown there). Beaten, she gives the Mire's map
function mapmakerBrain(c,dt,t,dx,dz,d){ const B=VB('drownedmapmaker'), M=B.moves; c.kcd=(c.kcd??2)-dt; c.pcd=(c.pcd??6)-dt;
  const fight=!player.dead&&dxz(player.pos,c.home)<M.leash_m; bBossBar(c,fight); c.swim=.6;
  if(!fight){ bClearAoe(c); if(vHome(c,dt,M.speed_mps)>1.5) return [M.speed_mps,0]; c.hp=Math.min(c.max,c.hp+c.max*.05*dt); return [0,0]; }
  if(c.state==='kwind'){ vFace(c,dx,dz,dt,4); if(c.t<=0){ c.state='recover'; c.t=.5; for(let k=0;k<M.cards.count;k++) setTimeout(()=>{ if(!c.dead&&c.state!=='yield') throwShot(c.pos.clone().add(V3(0,1.6,0)),{speed:M.cards.speed_mps,dmg:B.attacks.cards,min:B.minimum.cards,color:0xe8e8f0,size:.35,glow:1.6}); },k*140); } return [0,1]; }
  if(c.state==='pwind'){ vFace(c,dx,dz,dt,4); if(c.t<=0){ c.state='recover'; c.t=.5; if(d<M.deep_water.range_m&&!player.iframe&&hurtPlayer(B.attacks.deep_water,c.pos,B.minimum.deep_water)){ const k=Math.min(M.deep_water.pull_m,d-1.5); if(k>0) moveHero(-dx/d*k,-dz/d*k); DROWN.t=Math.max(DROWN.t,M.deep_water.drown_s); DROWN.dps=B.attacks.drown; msg('She drags you into the deep water !',1.4); } } return [0,1]; }
  if(!vBusy(c)&&c.state!=='recover'){
    if(c.pcd<=0&&d<M.deep_water.range_m&&d>2.5){ c.state='pwind'; c.t=M.deep_water.wind_s; c.pcd=M.deep_water.cd_s; vSignShow(c.sign||(c.sign=vSignMake(0x6ab0ff)),player.pos.x,player.pos.z,2,0); beep(200,.9,'sine',.05,0,1.2); return [0,1]; }
    if(c.kcd<=0&&d>3){ c.state='kwind'; c.t=M.cards.wind_s; c.kcd=M.cards.cd_s; beep(1800,.3,'triangle',.02,0,.8); return [0,1]; } }
  if(c.sign) c.sign.visible=false;
  return [bMelee(c,dt,{speed:M.speed_mps,reach:M.hand.reach_m,wind:M.hand.wind_s,strike:.22,dmg:B.attacks.hand,min:B.minimum.hand,cd:M.hand.cd_s,lunge:2,rec:.45,turn:6,onWind:o=>{ o.g.userData.swingT=o.g.userData.swingD=.45; }},dx,dz,d),0]; }
CREATURE_UPDATE.drownedmapmaker=(c,dt,t)=>{ if(c.dead&&c.hold==='wait'){ bBossBar(c,false); return; } if(c.state==='yield'){ c.g.visible=true; bBossBar(c,false); if(c.state==='yield'){ c.pos.y=Math.max(hAt(c.pos.x,c.pos.z),MIRE_WATER-.6); c.g.position.copy(c.pos); animMH(c.g,0,dt,t); } return; }
  mTick(c,dt,t,mapmakerBrain,(g,s,dt,t,p)=>animMH(g,s,dt,t,p)); };

// =====================================================================================================================
// ---------- the spawn
function spawnMire(){ const box={x0:MIRE.x0,x1:MIRE.x1,z0:MIRE.z0,z1:MIRE.z1}, dep=(x,z)=>bDepth(x,z,box), spots=(n,test,gap)=>scatter(n,{x0:MIRE.x0+20,x1:MIRE.x1-14,z0:MIRE.z0+16,z1:MIRE.z1-16},test,gap);
  const deep=(x,z)=>inMire(x,z,.9)&&hAt(x,z)<MIRE_WATER-1.2, shallow=(x,z)=>inMire(x,z,.9)&&wet(x,z,.25);
  for(const s of spots(14,deep,22)){ const n=rnd()<.5?2:1; for(let i=0;i<n;i++) bSpawn('giantleech','giantleech',makeLeech(),s.x+i*2,s.z,{rad:.5,lockY:.3,fadeC:0x8a4a1a,swim:.15,diff:bDiff('giantleech',dep(s.x,s.z))}); }
  for(const s of spots(7,shallow,40)){ const n=rnd()<.5?2:3; for(let i=0;i<n;i++){ const a=i*2.1; const c=bSpawn('oxtoad','oxtoad',makeToad(1),s.x+Math.sin(a)*4,s.z+Math.cos(a)*4,{rad:1.2,lockY:1,tall:2,fadeC:0x8aa040,diff:bDiff('oxtoad',dep(s.x,s.z))}); c.swim=.4; } }
  for(const s of spots(9,(x,z)=>inMire(x,z,.9),40)){ const c=bSpawn('mosquitoswarm','mosquitoswarm',makeSwarm(),s.x,s.z,{rad:1,lockY:1.6,fadeC:0x3a0808,plainRes:VM('mosquitoswarm').plain_hit_res_pct,diff:bDiff('mosquitoswarm',dep(s.x,s.z))}); }
  for(const C of MIRE_CHANNELS) for(let i=1;i<C.length;i+=2){ const [x,z]=C[i]; bSpawn('eel','eel',makeEel(),x,z,{rad:.6,lockY:.4,fadeC:0x6ab0ff,diff:bDiff('eel',dep(x,z)),onRevive:o=>mHold(o,'hide')}); mHold(MIRE8.lastEel=CREATURES[CREATURES.length-1],'hide'); }
  // the Drowned : 4 groups ; by day only some groups get up
  for(const [gx,gz] of [[-300,-960],[-420,-1150],[-500,-1000],[-240,-1180]]){ const n=3+Math.floor(rnd()*3), day=rnd()<.35;
    for(let i=0;i<n;i++){ const a=i/n*6.28, x=gx+Math.sin(a)*5, z=gz+Math.cos(a)*5, look=rnd()<.25?{top:'armor',topC:0x5a5a60,bottom:'armor'}:{topC:pickS([0x3a4a40,0x4a4a3a,0x3a3a44]),female:rnd()<.3};
      const c=bSpawn('drowned','drowned',mireHuman(look),x,z,{rad:.45,lockY:1.1,fadeC:0x6a7a80,diff:bDiff('drowned',dep(x,z))}); c.day=day; mHold(c,'under'); c.onRevive=o=>mHold(o,'under'); MIRE8.drowned.push(c); } }
  // the Sharters : 2 to 4 on each cache island
  for(const C of MIRE8.caches){ const n=2+Math.floor(rnd()*3); for(let i=0;i<n;i++){ const a=i/n*6.28+.5, x=C.x+Math.sin(a)*3.5, z=C.z+Math.cos(a)*3.5;
      const g=HUM_OK?makeSharter():mireHuman({topC:0x5a4c3e}); const c=bSpawn('mireguard','mireguard',g,x,z,{rad:.4,lockY:1,fadeC:0x8a7a6a,diff:bDiff('mireguard',dep(x,z))}); C.guards.push(c); } }
  // The Drowned Reeve, in the stilts pond (Stillwater)
  { const R=STILLWATER, c=bSpawn('drownedreeve','drownedreeve',mireHuman({build:'big',topC:0x2a3a3a,hairStyle:'bald',beard:'full'},1.4),R.x,R.z,{rad:.9,lockY:1.8,tall:3,fadeC:0x9ab0c0,noFlinch:true,away:50});
    const chain=new THREE.Group(); for(let i=0;i<10;i++){ const l=part(G('chL',()=>new THREE.TorusGeometry(.07,.022,4,8)),MAT.iron,Math.sin(i/10*6.28)*.18,1.45,Math.cos(i/10*6.28)*.15,chain); l.rotation.y=i/10*6.28+(i%2)*1.57; } c.g.add(chain);
    c.onHit=bStaggerOnCharged; c.onDie=o=>{ bBossBar(o,false); st8().reeve=true; msg('<b>The Drowned Reeve</b> sinks. Stillwater is free.',2.6); return false; }; MIRE8.reeve=c;
    { const fr=new Frame(R.x,MIRE_WATER,R.z,0); for(let i=0;i<14;i++){ const a=i/14*6.28; fr.box(.22,3.4,.22,MAT.beam,Math.sin(a)*R.r*.9,-.4,Math.cos(a)*R.r*.9,0,RS(-.15,.15),0,RS(-.15,.15)); } } }   // the stilts round the pond
  // Big Stew in his mud pool, and his 3 heaps (pooled)
  { const P=STEWPOOL, c=bSpawn('bigstew','bigstew',makeBlob(2.6),P.x,P.z,{rad:2.4,lockY:2.4,tall:5,fadeC:0x6a4a2a,noFlinch:true,away:70}); MIRE8.stew=c;
    c.onHit=bStaggerOnCharged; c.onDie=o=>{ if(!o.splitDone&&!o.split){ o.hp=Math.round(o.max*VM('bigstew').split.at_pct/100); stewSplit(o); return true; } bBossBar(o,false); st8().stew=true; o.split=false; o.splitDone=false;
      msg('<b>Big Stew</b> is a puddle now. The flies leave.',2.6); return false; };
    c.onRevive=o=>{ o.split=false; o.splitDone=false; o.g.visible=true; };
    for(let i=0;i<3;i++){ const h=bSpawn('stewheap','stewheap',makeBlob(1.2),P.x,P.z,{rad:1.1,lockY:1.2,fadeC:0x6a4a2a,pool:true,dead:true,hold:'away'}); h.g.visible=false; MIRE8.heaps.push(h); } }
  // The Toad Mother : sits on her pond on full-moon nights ; her brood of Ox-Toads (pooled)
  { const P=TOADPOND, c=bSpawn('toadmother','toadmother',makeToadMother(),P.x,P.z,{rad:3.6,lockY:3.4,tall:7,fadeC:0xb8ff9a,state:'sit',state0:'sit',calm:true,noFlinch:true,away:80}); c.swim=1.2; mHold(c,'moon'); MIRE8.mother=c;
    c.onHit=(o,sw)=>{ if(o.state==='sit'){ o.state='chase'; o.calm=false; o.angry=true; o.seen=true; o.ccd=0; msg('<b>The Toad Mother</b> stops singing. The pond boils.',2.4); } else bStaggerOnCharged(o,sw); };
    c.onDie=o=>{ bBossBar(o,false); st8().toadKilled=(st8().toadKilled||0)+1; msg('<b>The Toad Mother</b> sinks into her pond.<br>(She is sacred : her boots would bring her to your side. Step 9.)',4); return false; };
    for(let i=0;i<3;i++){ const b=bSpawn('oxtoad','oxtoad',makeToad(1),P.x+4,P.z,{rad:1.2,lockY:1,tall:2,fadeC:0x8aa040,pool:true,dead:true,hold:'away',diff:56}); b.swim=.4; b.g.visible=false; MIRE8.brood.push(b); } }
  // The Drowned Mapmaker : under the sunken boat ; you dive to find her
  { const P=MAPMAKER_BOAT; const fr=boat(P.x,P.z,.7,1.1); fr.box(1.7,.12,4.8,MAT.plankD,0,-.1,0,1,0,0,Math.PI);   // the hull, keel up
    const c=vSpawn('drownedmapmaker','drownedmapmaker',mireHuman({female:true,skin:0xc8d0d8,hair:0x1a1a1e,hairStyle:'long',topC:0x4a5a5a,beard:null}),P.x+2.5,P.z+1,{rad:.5,lockY:1.2,tall:2,fadeC:0xe0e8f0,noFlinch:true}); mHold(c,'wait'); MIRE8.mapmaker=c;
    if(c.g.userData.head) for(let i=0;i<6;i++){ const card=part(G('mmCard',()=>new THREE.PlaneGeometry(.18,.24)),new THREE.MeshLambertMaterial({color:0xd8d0b8,side:THREE.DoubleSide}),RS(-.2,.2),RS(-.9,-.2),RS(-.05,.12),c.g.userData.head); card.rotation.set(RS(-.5,.5),RS(-.5,.5),RS(-.5,.5)); }
    c.onHit=(o,sw)=>{ if(o.state!=='yield') bStaggerOnCharged(o,sw); };
    c.onDie=o=>{ if(o.state==='yield'){ o.hp=o.max; return true; } o.hp=o.max; o.state='yield'; o.calm=true; bClearAoe(o); bBossBar(o,false); DROWN.t=0; const S8=st8(), first=!S8.mapmaker; S8.mapmaker=true; S8.maps.mire=true;
      say('The Drowned Mapmaker',first?['Stop. The water is cold enough.','Here : every island, every channel, the pond, the mud. Peel it off me.','(The Mire\'s map is yours.)']:['You have my map already. Let me sleep.']); return true; };
    if(st8().mapmaker){ vRevive(c,'yield'); c.calm=true; }
    addInteract({pos:V3(P.x,MIRE_WATER,P.z),r:3,when:()=>c.hold==='wait'||c.state==='yield',label:()=>c.state==='yield'?'Talk to the Drowned Mapmaker':'Dive under the sunken boat',
      act:()=>{ if(c.state==='yield'){ say('The Drowned Mapmaker',['The maps on my skin never dry.','Ironroot is up the ravine, past the mud. Follow the black rock.']); return; }
        fade(true); setTimeout(()=>{ fade(false); say('The Drowned Mapmaker',['An air pocket, and maps glued to the planks... and a pale woman covered in them.','"You came to read me ? Then drown with me."'],()=>{ vRevive(c,'chase'); c.angry=true; c.seen=true; SFX.growl(); }); },1000); }}); } }
try{ spawnMire(); }catch(e){ console.error('[22] the Mire creatures could not spawn',e); }

// ---------- every frame : wading (slow), the water's poison, drowning, the wisps, the full moon, bubbles
{ const _hs=heroStats; heroStats=function(){ const s=_hs(); if(mireWading()){ const C=BAL.caps; s.speed_pct=clamp(s.speed_pct-BAL.world8.mud_slow_pct,C.speed_min_pct,C.speed_max_pct); } return s; }; }
function mireWading(){ const p=player.pos; if(!inMire(p.x,p.z,.5)||hAt(p.x,p.z)>MIRE_WATER-.15) return false; const n=roadNear(p.x,p.z); if(n.r&&n.d<n.r.w/2) return false;
  for(const w of Object.values(S.worn||{})){ const P=BAL.pieces[w.id]; if(P&&P.mud_boots) return false; } return true; }
const MIRE_T={poison:0,nightWas:0};
function mireTick(dt,t){ const p=player.pos, inside=inMire(p.x,p.z,.3);
  { const n=S.nightK>.55?1:0; if(n&&!MIRE_T.nightWas){ const S8=st8(); S8.nightN=(S8.nightN||0)+1; if(moonFull()&&inside) msg('The moon is full over the Mire. Something sings on the pond.',3); } MIRE_T.nightWas=n; }
  if(!inside||GAME.state!=='play') { for(const w of MIRE8.wisps) w.s.visible=false; return; }
  const W=BAL.world8.mire_water_poison; if(mireWading()&&!player.dead){ MIRE_T.poison+=dt; if(MIRE_T.poison>W.every_s){ MIRE_T.poison=0; addEffect('poison',{dps:W.dps,s:W.s}); } }
  if(DROWN.t>0){ DROWN.t-=dt; DROWN.acc=(DROWN.acc||0)+dt; if(DROWN.acc>=.5){ DROWN.acc=0; hurtPlayer((DROWN.dps||VB('drowned').attacks.drown)*.5,p,0); } if(DROWN.t<=0) DROWN.dps=0; }
  const night=S.nightK>.5; for(const w of MIRE8.wisps){ if(!night){ w.s.visible=false; continue; } w.t-=dt; if(w.t<=0||dxz(w,p)>45){ const a=Math.random()*6.28, r=vRS(10,40); w.x=p.x+Math.sin(a)*r; w.z=p.z+Math.cos(a)*r; w.t=vRS(6,14); }
    w.s.visible=wet(w.x,w.z,0); w.s.position.set(w.x+Math.sin(t*.4+w.ph)*2,MIRE_WATER+1.2+Math.sin(t*1.3+w.ph)*.4,w.z+Math.cos(t*.3+w.ph)*2); w.s.material.opacity=.6+Math.sin(t*3+w.ph)*.3; }
  if(Math.random()<dt*3){ const a=Math.random()*6.28, r=vRS(3,20), x=p.x+Math.sin(a)*r, z=p.z+Math.cos(a)*r; if(wet(x,z,.2)) GLOWP.spawn(x,MIRE_WATER+.02,z,0,vRS(.2,.5),0,.6,.12,new THREE.Color(0x6a8a5a),1,0,0,.95); }   // bubbles
  if(Math.random()<dt*6){ const a=Math.random()*6.28, r=vRS(6,26), x=p.x+Math.sin(a)*r, z=p.z+Math.cos(a)*r; SMOKEP.spawn(x,MIRE_WATER+vRS(.3,1.4),z,vRS(-.3,.3),vRS(0,.1),vRS(-.3,.3),vRS(5,8),vRS(3,6),new THREE.Color(0x4a6a3a),.25,3,1.4,.95); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ if(GAME.state==='play'&&!GAME.hold) mireTick(dt,GAME.t); return _ul(dt,focus); }; }

// ============================================================================
// Step 8 : The Floating Isles (7.9). Stone isles in a violet night full of stars, over a sea of mauve cloud, joined by rope bridges (the far ones
// drop 3 s after you cross). Green grass and moss on top, rock spikes and hanging roots under, round squat trees, giant glowing mushrooms, singing
// crystals, waterfalls into the void. The Sky Gnomes (eyes never seen) : Puffcap Gliders, Spore Huffers, Crystal Riders, Shroom Seers, and their
// king the Bigcap on his mushroom throne in Capstead. Entered only by the Ruins portal (fiEnter). A sealed bowl : FLOATB, FI_ISLES in 01e_map.js
// ============================================================================
const FIV=()=>BAL.world8.isles||{};
const FI8={bridges:[],shrooms:[],falls:[],blurT:0,confT:0,on:false,falling:false};
const fiIn=p=>p.x>FLOATB.x0&&p.x<FLOATB.x1&&p.z>FLOATB.z0&&p.z<FLOATB.z1;
const fiI=i=>{ const [x,z,r,top]=FI_ISLES[i]; return {x,z,r,top}; };
const fiNear=(p,i,pad=0)=>{ const I=fiI(i); return fiIn(p)&&Math.hypot(p.x-I.x,p.z-I.z)<I.r+pad; };
ZONES8.unshift({name:'THE GLOWDIG',test:p=>fiNear(p,9,-6)},{name:'CAPSTEAD',test:p=>fiNear(p,7)},{name:'THE CLOUD LIGHTHOUSE',test:p=>fiNear(p,10)},{name:'THE FIRST ISLE',test:p=>fiNear(p,0)},
  {name:'THE FOREST OF THE BIG ISLES',test:p=>fiNear(p,4)},{name:'A GNOME VILLAGE',test:p=>fiNear(p,5)||fiNear(p,8)},{name:'THE FLOATING ISLES',test:p=>fiIn(p)});
BIOME_ATMO.push({id:'isles',box:FLOATB,e:8,fog:[0x3a2a5a,0x1a1030],dens:[.006,.008],sky:0x2a1e4a,mist:0x8a6aa8,hemi:1.1,moon:1});
Object.assign(VDOT,{puffcapglider:'#e04a3a',sporehuffer:'#f0f0f0',crystalrider:'#b07cff',shroomseer:'#4ad8c8',bigcap:'#f09a3a'});
for(const [k,F] of Object.entries({cloudplume:{n:'Cloud-plume',c:0xf4f0ff,r:3,say:'A feather from a gnome\'s hat. It weighs less than the air.'},windcloth:{n:'Windcloth',c:0xe8ecf4,r:3,say:'A Spore Huffer\'s robe. The wind goes through it, never the cold.'},
  serpentplume:{n:'Wind Serpent Plume',c:0xf0d070,r:4,say:'Gold and pale blue, warm as a storm.'},runeheart:{n:'Rune Heart',c:0xb07cff,r:3,mineral:true,say:'The heart of a crystal mushroom. Three build the Cloud Lighthouse.'},
  acidcap:{n:'Acid Cap',c:0x8ad84a,r:2,say:'For the Deathspitter. Do not lick it.'},goldnugget:{n:'Gold Nugget',c:0xe8c040,r:1,mineral:true,say:'Sells for 100 to 300 $.'}})) FABRICS[k]=FABRICS[k]||F;
const FIM={rock:MC(0x4a4058),rock2:MC(0x3a3248),grass:MC(0x5a9a3a),moss:MC(0x3e7a3a),root:MC(0x4a3424),plank:MC(0x8a8a86),rope:MC(0x9a8a6a),stone:MC(0x8a8478),cap:MC(0x8a5a3a),spot:MC(0xf0ead8),
  wood:MC(0x6a4a2a),win:glowMat(0x4a3a10,0xffc860,1.8),trunk:MC(0x5a4030),leaf:MC(0x3e8a3a),leaf2:MC(0x4a9a46),cloud:new THREE.MeshLambertMaterial({color:0xa888c8,transparent:true,opacity:.94,depthWrite:false}),
  water:new THREE.MeshBasicMaterial({color:0x9ae0ff,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide}),
  glow:[0xe07ab0,0x4ad8c8,0xf09a3a].map(c=>glowMat(c,c,1.4)),cry:[0xb07cff,0x5ad8ff,0xf0b040].map(c=>glowMat(c,c,1.6))};

// ---------- the isles : grass on top, an upside-down rock under (spikes, hanging roots), the cloud sea and its mauve blocks
for(const [i,[x,z,r,top]] of FI_ISLES.entries()){ const depth=top-FI_CLOUD+8, fr=new Frame(x,top,z,rnd()*6);
  fr.geo(G('fiUnder'+i,()=>new THREE.ConeGeometry(r*1.02,depth,9,1).rotateX(Math.PI)),FIM.rock,0,-depth/2-.6,0,0,0,0,1,1,1);
  for(let k=0;k<Math.round(r*.8);k++){ const a=rnd()*6.28, rr=RS(.3,.8)*r, h=RS(3,9); fr.geo(G('fiSpike',()=>new THREE.ConeGeometry(1,1,5).rotateX(Math.PI)),FIM.rock2,Math.cos(a)*rr,-depth*(1-rr/r)*.6-h/2,Math.sin(a)*rr,0,0,0,RS(.6,1.4),h,RS(.6,1.4),false); }
  for(let k=0;k<Math.round(r*1.2);k++){ const a=rnd()*6.28, rr=r*RS(.75,.98), h=RS(2,7); fr.cyl(.06,.12,h,FIM.root,Math.cos(a)*rr,-h/2-.4,Math.sin(a)*rr,4); }
  fr.geo(G('fiRim'+i,()=>new THREE.CylinderGeometry(r*1.02,r*1.04,1.2,18,1,true)),FIM.moss,0,-.4,0,0,0,0,1,1,1,false);
  if(r>9&&rnd()<.8){ const a=rnd()*6.28, wx=x+Math.cos(a)*(r+.2), wz=z+Math.sin(a)*(r+.2), m=new THREE.Mesh(G('fiFall',()=>new THREE.PlaneGeometry(2.4,1)),FIM.water);   // a waterfall into the void
    m.position.set(wx,(top+FI_CLOUD)/2,wz); m.scale.y=top-FI_CLOUD; m.rotation.y=-a+Math.PI/2; scene.add(m); FI8.falls.push(m); } }
{ const B=FLOATB, m=new THREE.Mesh(new THREE.PlaneGeometry(B.x1-B.x0+30,B.z1-B.z0+30).rotateX(-Math.PI/2),FIM.cloud); m.position.set((B.x0+B.x1)/2,FI_CLOUD,(B.z0+B.z1)/2); m.renderOrder=2; scene.add(m);
  for(let i=0;i<60;i++){ const c=new THREE.Mesh(G('fiCloudB',()=>new THREE.BoxGeometry(1,1,1)),FIM.cloud), s=RS(5,14); c.scale.set(s,s*RS(.3,.6),s*RS(.6,1.2)); c.position.set(RS(B.x0,B.x1),FI_CLOUD+RS(-1,s*.4),RS(B.z0,B.z1)); c.rotation.y=rnd()*3; c.renderOrder=2; scene.add(c); } }

// ---------- the rope bridges : grey planks, frayed ropes ; the far ones drop 3 s after you cross (the ropes let go one by one), back after a minute
for(const [ia,ib] of FI_BRIDGES){ const A=fiI(ia), Bi=fiI(ib), l0=Math.hypot(Bi.x-A.x,Bi.z-A.z), ux=(Bi.x-A.x)/l0, uz=(Bi.z-A.z)/l0;
  const ax=A.x+ux*(A.r-3.2), az=A.z+uz*(A.r-3.2), bx=Bi.x-ux*(Bi.r-3.2), bz=Bi.z-uz*(Bi.r-3.2), ah=hAt(ax,az), bh=hAt(bx,bz), len=Math.hypot(bx-ax,bz-az), ry=Math.atan2(ux,uz);
  const B={ia,ib,ax,az,ah,bx,bz,bh,len,ux,uz,sag:.5,drop:ia>=5||ib>=5,down:0,armed:0,side:0}, n=Math.floor((len-.6)/.7), g=new THREE.Group();
  const im=new THREE.InstancedMesh(G('fiPlank',()=>new THREE.BoxGeometry(1.9,.08,.36)),FIM.plank,n), M4=new THREE.Matrix4(), q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0));
  for(let k=0;k<n;k++){ const s=.6+k*.7, t=s/len; M4.compose(V3(ax+ux*s,lerp(ah,bh,t)-B.sag*Math.sin(Math.PI*t)-.04,az+uz*s),q,V3(1,1,1)); im.setMatrixAt(k,M4); }
  g.add(im); for(const sd of [-1,1]){ const r=new THREE.Mesh(G('fiRope',()=>new THREE.CylinderGeometry(.03,.03,1,4).rotateX(Math.PI/2)),FIM.rope); r.position.set((ax+bx)/2-uz*sd,(ah+bh)/2+.6,(az+bz)/2+ux*sd); r.rotation.y=ry; r.scale.z=len; g.add(r); }
  scene.add(g); B.g=g; FI8.bridges.push(B); for(const [px,pz,ph] of [[ax,az,ah],[bx,bz,bh]]) for(const sd of [-1,1]) new Frame(px-uz*sd,ph,pz+ux*sd,ry).cyl(.09,.11,1.4,FIM.wood,0,.7,0,5); }
const fiBridgeAt=(x,z)=>{ for(const B of FI8.bridges){ if(B.down>0) continue; const px=x-B.ax, pz=z-B.az, t=(px*B.ux+pz*B.uz)/B.len; if(t<0||t>1||Math.abs(px*B.uz-pz*B.ux)>1.15) continue; return [B,lerp(B.ah,B.bh,t)-B.sag*Math.sin(Math.PI*t),t]; } return null; };
{ const _h=hAt; hAt=function(x,z){ if(x<FLOATB.x0||x>FLOATB.x1||z<FLOATB.z0||z>FLOATB.z1) return _h(x,z); const b=fiBridgeAt(x,z); return b?b[1]:_h(x,z); }; }

// ---------- the decor : round squat trees, giant glowing mushrooms (some float), singing crystals, the Capcots (mushroom houses you walk into)
const fiFree=(i,clear=2.5,tries=30)=>{ const I=fiI(i); for(let k=0;k<tries;k++){ const a=rnd()*6.28, r=Math.sqrt(rnd())*(I.r-3), x=I.x+Math.cos(a)*r, z=I.z+Math.sin(a)*r; if(freeGround(x,z,clear)) return {x,z,y:hAt(x,z)}; } return null; };
const fiTree=(i)=>{ const p=fiFree(i,2); if(!p) return; const s=RS(.8,1.5); new Frame(p.x,p.y,p.z,rnd()*6).cyl(.3*s,.45*s,2.2*s,FIM.trunk,0,1.1*s,0,6).geo(G('fiCrown',()=>new THREE.IcosahedronGeometry(1,1)),rnd()<.5?FIM.leaf:FIM.leaf2,0,3*s,0,0,0,0,2.2*s,1.7*s,2.2*s); addSolid(p.x,p.z,.8*s,.8*s,0,p.y+3); };
const fiShroom=(i,big)=>{ const p=fiFree(i,1.5); if(!p) return; const s=big?RS(2,4):RS(.5,1.2), m=pickS(FIM.glow), lean=RS(-.35,.35), fr=new Frame(p.x,p.y,p.z,rnd()*6);
  fr.geo(G('fiStem',()=>new THREE.CylinderGeometry(.18,.26,1,6)),MC(0xe8e0d0),0,s*1.2,0,lean,0,0,s,s*2.4,s).geo(G('fiCap',()=>new THREE.SphereGeometry(1,10,6,0,6.2832,0,Math.PI/2)),m,Math.sin(lean)*s*2,s*2.3,0,lean,0,0,s*1.4,s*.8,s*1.4,false);
  if(big) addSolid(p.x,p.z,s*.6,s*.6,0,p.y+s*2); };
const fiCrystal=(i)=>{ const p=fiFree(i,1.2); if(!p) return; const m=pickS(FIM.cry), fr=new Frame(p.x,p.y,p.z,rnd()*6); for(let k=0;k<3;k++) fr.geo(G('fiCry',()=>new THREE.ConeGeometry(.35,1.8,5)),m,RS(-.5,.5),.7,RS(-.5,.5),RS(-.5,.5),0,RS(-.5,.5),1,RS(.7,1.8),1,false); };
function fiCapcot(x,z,ry,s=1){ const y=hAt(x,z), fr=new Frame(x,y,z,ry), R=2.4*s, H=2.6*s;
  for(let k=0;k<10;k++){ const a=k/10*6.2832; if(Math.abs(angDiff(a,Math.PI/2))<.35) continue; const wx=Math.cos(a)*R, wz=Math.sin(a)*R; fr.box(1.6*s,H,.4,FIM.stone,wx,H/2,wz,0,0,-a+Math.PI/2,0); const w=fr.world(wx,0,wz); addSolid(w.x,w.z,1.6*s,.4,ry-a+Math.PI/2,y+H); }
  fr.geo(G('fiHouseCap',()=>new THREE.SphereGeometry(1,14,8,0,6.2832,0,Math.PI/2)),FIM.cap,0,H-.2,0,0,0,0,R*1.45,R*.95,R*1.45);
  for(let k=0;k<6;k++){ const a=rnd()*6.28, rr=R*RS(.4,1.1); fr.geo(G('fiSpot',()=>new THREE.SphereGeometry(1,6,4)),FIM.spot,Math.cos(a)*rr,H-.2+Math.sqrt(Math.max(0,1-(rr/(R*1.45))**2))*R*.95,Math.sin(a)*rr,0,0,0,.4*s,.12*s,.4*s,false); }
  fr.box(1.2*s,1.9*s,.12,FIM.wood,0,.95*s,R+.1,0).box(.6,.5,.06,FIM.win,R*.7,H*.6,R*.72,0,0,-.8,0,false).box(.6,.5,.06,FIM.win,-R*.7,H*.6,R*.72,0,0,.8,0,false).cyl(.3,.3,2,FIM.stone,R*.6,H+R*.5,-R*.3,6);
  WP8.smoke.push(fr.world(R*.6,H+R*.5+1,-R*.3)); fr.box(1.2,.8,.8,FIM.wood,0,.4,-1,0); lightSrc(x,y+1.5,z,0xffb860,7,1.6); }
for(const i of [4,4,4,4,4,4,4,4,4,4,4,4,7,7,7,1,3,9,0]) fiTree(i);
for(let i=0;i<FI_ISLES.length;i++){ for(let k=0;k<Math.round(fiI(i).r/5);k++) fiShroom(i,k===0&&fiI(i).r>9); for(let k=0;k<Math.round(fiI(i).r/7);k++) fiCrystal(i); }
for(let k=0;k<10;k++){ const I=fiI(Math.floor(rnd()*FI_ISLES.length)), m=new THREE.Mesh(G('fiFloat',()=>new THREE.SphereGeometry(1,10,6,0,6.2832,0,Math.PI/2)),pickS(FIM.glow)); const s=RS(.8,1.6);   // mushrooms that float by themselves
  m.scale.set(s*1.4,s*.8,s*1.4); m.position.set(I.x+RS(-I.r-8,I.r+8),I.top+RS(4,12),I.z+RS(-I.r-8,I.r+8)); scene.add(m); FI8.shrooms.push({m,y:m.position.y,ph:rnd()*6}); }
for(const [i,n] of [[5,3],[8,3]]){ const I=fiI(i); for(let k=0;k<n;k++){ const a=k/n*6.28+.4; fiCapcot(I.x+Math.cos(a)*I.r*.55,I.z+Math.sin(a)*I.r*.55,-a-Math.PI/2+Math.PI); } }
{ const I=fiI(7); for(let k=0;k<7;k++){ const a=k/7*6.28; fiCapcot(I.x+Math.cos(a)*I.r*.62,I.z+Math.sin(a)*I.r*.62,-a-Math.PI/2+Math.PI,k%3===0?1.3:1); }   // Capstead : a ring of Capcots round the Bigcap's throne
  const y=hAt(I.x,I.z), fr=new Frame(I.x,y,I.z,0); fr.cyl(1.6,2,3,MC(0xe8e0d0),0,1.5,0,10).geo(G('fiThrone',()=>new THREE.SphereGeometry(1,14,8,0,6.2832,0,Math.PI/2)),FIM.glow[2],0,3,0,0,0,0,3.4,1.6,3.4).box(2.6,2.4,.5,FIM.cap,0,3.6,-1.4);
  addSolid(I.x,I.z,3.6,3.6,0,y+3); lightSrc(I.x,y+5,I.z,0xf09a3a,16,1.2); }
// The Glowdig : a short crystal mine dug into a hill on isle 9 ; you walk straight in. A chest of gold nuggets at the end
{ const I=fiI(9), y=hAt(I.x,I.z), fr=new Frame(I.x,y,I.z,0);
  fr.geo(G('fiHill',()=>new THREE.SphereGeometry(1,12,8,0,6.2832,0,Math.PI/2)),FIM.rock,0,-.5,-2,0,0,0,9,7,7);
  for(let z=6;z>-8;z-=2.4){ fr.box(1,4,2.4,FIM.rock2,-2.2,2,z).box(1,4,2.4,FIM.rock2,2.2,2,z).box(5.4,1,2.4,FIM.rock2,0,4.3,z); addSolid(I.x-2.2,I.z+z,1,2.4,0,y+5); addSolid(I.x+2.2,I.z+z,1,2.4,0,y+5);
    if(z<4) fr.geo(G('fiCry',()=>new THREE.ConeGeometry(.35,1.8,5)),pickS(FIM.cry),RS(-1.6,1.6)*(rnd()<.5?1:-1),RS(.5,3.5),z,RS(-.6,.6),0,RS(-.6,.6),1,1,1,false); }
  fr.box(6,4.6,1,FIM.rock2,0,2.3,-8.6); addSolid(I.x,I.z-8.6,6,1,0,y+5); for(const s of [-1,1]){ const wx=I.x+s*5.4, wz=I.z-2; addSolid(wx,wz,6,14,0,y+6); }
  fr.box(1.2,.8,.8,FIM.wood,0,.4,-7.4); lightSrc(I.x,y+2.5,I.z-3,0xb07cff,14,1.5);
  addInteract({pos:V3(I.x,y,I.z-7),r:1.6,when:()=>(st8().fiGlowDay??-1)!==wpDay(),label:()=>'Open the miners\' chest',act:()=>{ st8().fiGlowDay=wpDay(); const n=1+Math.floor(rnd()*3); bqGive('goldnugget',n); msg(`${n} gold nugget${n>1?'s':''}. The gnomes will fill it again tomorrow.`,2); }}); }
// the first isle : where the portal lands you ; a ring of old machine to go back down. The Cloud Lighthouse on isle 10 (not for sale yet)
{ const I=fiI(0), y=hAt(I.x,I.z), fr=new Frame(I.x+4,y,I.z+4,.8); fr.geo(G('ruRing',()=>new THREE.TorusGeometry(RU_PORTAL.r,.55,8,28)),RUM.rust,0,RU_PORTAL.r+.6,0,0,0,0,.6,.6,.6);
  const sw=new THREE.Mesh(new THREE.CircleGeometry(RU_PORTAL.r*.6-.3,24),RU8.swirl.material); sw.position.copy(fr.world(0,RU_PORTAL.r*.6+.6,0)); sw.rotation.y=.8; scene.add(sw); FI8.swirl=sw;
  addInteract({pos:V3(I.x+4,y,I.z+4),r:2.4,label:()=>'Step back through the ring (to The Ruins)',act:()=>fiLeave()}); }
{ const I=fiI(10), y=hAt(I.x,I.z), fr=new Frame(I.x,y,I.z,0); fr.cyl(2.4,3,16,FIM.stone,0,8,0,12).cyl(2.8,2.8,.5,FIM.wood,0,16.2,0,12).cyl(1.6,1.6,2.6,glowMat(0x6a5a2a,0xfff0b0,2),0,17.7,0,10).cone(2.4,2.4,FIM.cap,0,20.2,0,10);
  addSolid(I.x,I.z,5.6,5.6,0,y+16); lightSrc(I.x,y+18,I.z,0xfff0b0,30,1);
  addInteract({pos:V3(I.x,y,I.z+3.4),r:2.2,label:()=>'The Cloud Lighthouse (shut)',act:()=>msg('<b>The Cloud Lighthouse</b> : not for sale yet. One day, three Rune Hearts and the money for Master Quill, and a quick way up here.',2.8)}); }

// ---------- going in and out, falling
function fiEnter(){ const I=fiI(0); FI8.on=true; ugGo(I.x-3,I.z-3,Math.atan2(fiI(1).x-I.x,fiI(1).z-I.z),()=>msg('Wind, rope, and a sky full of stars. <b>The Floating Isles</b>.',2.6)); }
function fiLeave(fell){ const P=RU_PORTAL, a=Math.atan2(RU_SPIRE.z-P.z,RU_SPIRE.x-P.x); FI8.on=false;
  ugGo(P.x+Math.cos(a)*6,P.z+Math.sin(a)*6,Math.atan2(Math.cos(a),Math.sin(a)),()=>{ if(fell){ const d=Math.round(heroMaxHp()*(FIV().fall_pct||.3)); S.hp-=d; dmgNum&&dmgNum(player.pos,d); renderLife(); msg('You fall through the clouds and land hard in The Ruins.',2.4); if(S.hp<=0) die(); } FI8.falling=false; }); }

// ---------- the bodies : the Sky Gnomes. A pointed hat, a big beard, never the eyes
function makeGnome(o={}){ const g=new THREE.Group(), s=o.s||1, hat=MC(o.hat||pickS([0xb83a2a,0x3a5ab8,0x3a8a3a])), beard=MC(0xf0ece4), cloth=MC(o.cloth||0xa83a2a);
  pkPart(g,PKB.ball,cloth,0,.32*s,0,.26*s,.3*s,.22*s); pkPart(g,PKB.ball,MC(0xe8b8a0),0,.66*s,0,.17*s,.16*s,.16*s); pkPart(g,PKB.ball,beard,0,.5*s,.1*s,.17*s,.26*s,.12*s);
  const h=pkPart(g,G('gnHat',()=>new THREE.ConeGeometry(1,1,10)),hat,0,(.74+.3*(o.tall||1))*s,0,.2*s,.62*(o.tall||1)*s,.2*s); h.rotation.x=-.18; g.userData.hat=h;
  pkPart(g,PKB.ball,MC(0x2a2a2a),-.1*s,.05*s,.04*s,.08*s,.06*s,.12*s); pkPart(g,PKB.ball,MC(0x2a2a2a),.1*s,.05*s,.04*s,.08*s,.06*s,.12*s); return g; }
function makeGlider(){ const g=makeGnome({s:.9}); const u=new THREE.Group(); u.position.y=1.6; pkPart(u,PKB.cyl,MC(0xe8e0d0),0,-.4,0,.04,.8,.04); pkPart(u,G('fiCap',()=>new THREE.SphereGeometry(1,10,6,0,6.2832,0,Math.PI/2)),FIM.glow[0],0,0,0,1,.5,1); g.add(u); return g; }
function makeHuffer(){ const g=makeGnome({s:1.6,cloth:0xf0f0f4,hat:0xd8d0c0}); pkPart(g,PKB.cyl,FIM.wood,.25,.8,.3,.03,.5,.03).rotation.x=1.1; pkPart(g,PKB.ball,FIM.glow[1],.25,.95,.62,.07,.07,.07); return g; }
function makeRider(big){ const g=new THREE.Group(), s=big?1.5:1, c=pickS(FIM.cry); pkPart(g,PKB.cyl,MC(0xd8d0e8),0,1.3*s,0,.6*s,2.6*s,.6*s);
  for(const k of [0,1,2,3]){ const r=pkPart(g,PKB.cyl,FIM.root,Math.cos(k*1.57)*.6*s,.3*s,Math.sin(k*1.57)*.6*s,.12*s,.8*s,.12*s); r.rotation.z=Math.cos(k*1.57)*.6; r.rotation.x=-Math.sin(k*1.57)*.6; }
  pkPart(g,G('fiCap',()=>new THREE.SphereGeometry(1,10,6,0,6.2832,0,Math.PI/2)),FIM.cry[0],0,2.6*s,0,1.8*s,1*s,1.8*s); pkPart(g,PKB.ball,glowMat(0x3a2a5a,0xd8b0ff,2.4),0,2.9*s,0,.3*s,.3*s,.3*s);
  const gn=makeGnome({}); gn.position.y=3.5*s; g.add(gn); g.userData.gnome=gn; return g; }
function makeSeer(){ const g=makeGnome({s:1.1,tall:2.2,cloth:0x3a3a6a,hat:0x2a2a4a}); for(let k=0;k<5;k++) pkPart(g,PKB.ball,pickS(FIM.glow),RS(-.12,.12),RS(.4,.6),.18,.04,.04,.04); return g; }
function makeBigcap(){ const g=new THREE.Group(), s=1.2; const gn=makeGnome({s:.8}); g.add(gn); g.userData.small=gn;
  const hat=pkPart(g,G('gnHat',()=>new THREE.ConeGeometry(1,1,10)),MC(0x8a2a2a),0,2.2*s,0,1.4*s,3*s,1.4*s); g.userData.hat=hat; for(let k=0;k<8;k++){ const a=rnd()*6.28, h=RS(.4,2.4); pkPart(g,PKB.ball,pickS(FIM.glow),Math.cos(a)*(1.3-h*.4)*s,(.9+h)*s,Math.sin(a)*(1.3-h*.4)*s,.22,.14,.22); }
  for(let k=0;k<2;k++) pkPart(g,PKB.ball,glowMat(0x2a2a2a,0xffe8a0,0),0,.75,.32,.03,.02,.02); return g; }

// ---------- the brains
const fiBlur=s=>{ FI8.blurT=Math.max(FI8.blurT,s); }, fiConfuse=s=>{ FI8.confT=Math.max(FI8.confT,s); msg('Pink and green swirl : <b>your controls are reversed</b> !',1.4); };
var MOVE_FLIP=false;   // read by 10_combat.js : your controls are reversed while it is true
function gliderBrain(c,dt,t,dx,dz,d){ const B=VB('puffcapglider'), M=B.moves, A=B.attacks; c.bcd=(c.bcd??RS(2,4))-dt; const gy=player.pos.y;
  const fly=(x,z,y,sp)=>{ const ex=x-c.pos.x, ez=z-c.pos.z, l=Math.hypot(ex,ez); if(l>.05){ const s=Math.min(l,sp*dt); c.pos.x+=ex/l*s; c.pos.z+=ez/l*s; vFace(c,ex,ez,dt,5); } c.fy=lerp(c.fy??y,y,Math.min(1,dt*2.5)); c.yOff=c.fy-hAt(c.pos.x,c.pos.z); };
  if(!c.angry&&!vSees(c,M.sees_m,M.leash_m)){ c.ang=(c.ang||rnd()*6)+dt*.4; fly(c.home.x+Math.sin(c.ang)*6,c.home.z+Math.cos(c.ang)*6,c.homeY+M.fly_h,2); return [0,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.angry=false; return [0,0]; }
  if(!c.angry){ c.angry=true; beep(1600,.3,'sine',.02,0,1.8); }
  if(c.state==='dwind'){ vFace(c,dx,dz,dt,8); if(c.t<=0){ c.state='dive'; c.hit=false; } return [0,0]; }
  if(c.state==='dive'){ fly(c.aim.x,c.aim.z,c.aim.y+.8,M.dive.speed_mps); if(!c.hit&&d<1.4&&Math.abs(gy+.8-c.fy)<1.6){ c.hit=true; if(hurtPlayer(A.dive,c.pos)) wpPush(c.pos.x,c.pos.z,M.dive.push_m); } if(dxz(c.pos,c.aim)<.8){ c.state='chase'; c.cd=M.dive.cd_s; } return [0,0]; }
  c.ang=(c.ang||0)+dt*.9; fly(player.pos.x+Math.sin(c.ang)*7,player.pos.z+Math.cos(c.ang)*7,gy+M.fly_h,6);
  if(c.bcd<=0){ c.bcd=M.bomb.cd_s+RS(0,2); bAoe(c,player.pos.x,player.pos.z,M.bomb.radius_m,M.bomb.wind_s,A.bomb,0,{col:0xe07ab0,fx:()=>fiBlur(M.bomb.blur_s)}); beep(1200,.2,'square',.02,0,.5); }
  else if(c.cd<=0&&!c.aoes?.length){ c.state='dwind'; c.t=M.dive.wind_s; c.aim={x:player.pos.x,z:player.pos.z,y:gy}; beep(1900,.5,'sawtooth',.02,0,2.2); }
  if(rnd()<dt*.04){ c.angry=false; c.cd=3; }   // they forget what they were doing
  return [1,0]; }
CREATURE_UPDATE.puffcapglider=(c,dt,t)=>mTick(c,dt,t,gliderBrain,(g,s,dt,t)=>{ g.rotation.z=Math.sin(t*2)*.12; });
function hufferBrain(c,dt,t,dx,dz,d){ const B=VB('sporehuffer'), M=B.moves, A=B.attacks; c.ccd=(c.ccd??3)-dt; c.mcd=(c.mcd??5)-dt; c.dcd=(c.dcd??8)-dt;
  if(rnd()<dt*3) SMOKEP.spawn(c.pos.x+.4,c.pos.y+1.6,c.pos.z+.9,RS(-.2,.2),RS(.3,.6),RS(-.2,.2),.6,.3,new THREE.Color(pickS([0xe07ab0,0x4ad8c8,0xf09a3a])),1,0,0,.97);
  if(!c.angry&&!vSees(c,M.sees_m,M.leash_m)) return [0,0];
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.angry=false; return [0,0]; } c.angry=true; vFace(c,dx,dz,dt,3);
  if(c.state==='cwind'){ if(c.t<=0){ c.state='recover'; c.t=.6; if(d<M.cloud.range_m) fiConfuse(M.cloud.s); burst(player.pos.clone().add(V3(0,1,0)),0xe07ab0,30,3,.8); } return [0,0]; }
  if(c.state==='recover'){ return [0,0]; }
  if(c.ccd<=0&&d<M.cloud.range_m){ c.ccd=M.cloud.cd_s; c.state='cwind'; c.t=M.cloud.wind_s; beep(400,.8,'sine',.03,0,.4); return [0,0]; }
  if(c.mcd<=0){ c.mcd=M.shrooms.cd_s; for(let k=0;k<3;k++){ const a=k*2.09+rnd(), x=player.pos.x+Math.cos(a)*1.6, z=player.pos.z+Math.sin(a)*1.6; bAoe(c,x,z,1.3,M.shrooms.wind_s+k*.15,A.shroom,0,{col:0xf09a3a}); } }
  if(c.dcd<=0&&!c.decoys){ c.dcd=M.decoys.cd_s; c.decoys=[0,1,2].map(k=>{ const m=makeHuffer(), a=k*2.09; m.position.set(c.pos.x+Math.cos(a)*3,c.pos.y,c.pos.z+Math.sin(a)*3); scene.add(m); return m; }); msg('The Huffer splits into three... no, four !',1.4); }
  return [0,0]; }
CREATURE_UPDATE.sporehuffer=(c,dt,t)=>mTick(c,dt,t,hufferBrain,null);
function riderBrain(c,dt,t,dx,dz,d){ const B=VB('crystalrider'), M=B.moves, A=B.attacks; c.scd=(c.scd??5)-dt; c.kcd=(c.kcd??8)-dt;
  if(!c.angry&&!vSees(c,M.sees_m,M.leash_m)) return [0,0];
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.angry=false; vHome(c,dt,M.speed_mps); return [M.speed_mps,0]; } c.angry=true;
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,2); if(c.t<=0){ if(c.state==='kwind'){ const b=fiBridgeAt(player.pos.x,player.pos.z); if(b&&d<10){ b[0].down=FIV().bridge_back_s||60; b[0].g.visible=false; msg('The Crystal Rider smashes the bridge !',1.6); } } c.state='recover'; c.t=.8; } return [0,0]; }
  if(c.state!=='recover'&&!vBusy(c)){
    if(c.kcd<=0&&d<10&&fiBridgeAt(player.pos.x,player.pos.z)){ c.kcd=M.smash.cd_s; c.state='kwind'; c.t=M.smash.wind_s; bAoe(c,player.pos.x,player.pos.z,2,M.smash.wind_s,0,0,{col:0xb07cff}); beep(120,1,'sawtooth',.05,0,.5); return [0,0]; }
    if(c.scd<=0&&d<16){ c.scd=M.shards.cd_s; c.state='swind'; c.t=.6; for(let k=0;k<6;k++) bAoe(c,player.pos.x+RS(-2.5,2.5),player.pos.z+RS(-2.5,2.5),1,M.shards.wind_s+k*.12,A.shard,0,{col:0xd8b0ff}); return [0,0]; } }
  const R=M.root; return [bMelee(c,dt,{speed:M.speed_mps,reach:R.reach_m,wind:R.wind_s,strike:.3,dmg:A.root,cd:R.cd_s,rec:.7,turn:2},dx,dz,d),0]; }
CREATURE_UPDATE.crystalrider=(c,dt,t)=>mTick(c,dt,t,riderBrain,null);
function seerBrain(c,dt,t,dx,dz,d){ const B=VB('shroomseer'), M=B.moves, A=B.attacks; c.yOff=1+Math.sin(t*1.6)*.1; c.tcd=(c.tcd??4)-dt; c.acd=(c.acd??2)-dt; c.lcd=(c.lcd??5)-dt; c.ecd=(c.ecd??9)-dt; c.bigT=Math.max(0,(c.bigT||0)-dt);
  c.g.scale.setScalar(c.bigT>0?1.35:1);
  if(!c.angry&&!vSees(c,M.sees_m,M.leash_m)) return [0,0];
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.angry=false; vHome(c,dt,2); return [2,0]; } c.angry=true; vFace(c,dx,dz,dt,6);
  const mul=c.bigT>0?1.5:1;
  if(c.state==='lwind'){ const bm=ruBeam(c), ax=c.aim.x-c.pos.x, az=c.aim.z-c.pos.z, l=Math.hypot(ax,az)||1; bm.visible=true; bm.material.color.set(0xb07cff); bm.position.set(c.pos.x+ax/2,c.pos.y+1.6,c.pos.z+az/2); bm.rotation.y=Math.atan2(ax,az); bm.scale.z=l;
    if(c.t<=0){ bm.visible=false; if(ruLineHit(c,ax,az,1.1)) hurtPlayer(Math.round(A.bolt*mul),c.pos); beep(1500,.3,'sawtooth',.04,0,.4); c.state='recover'; c.t=.6; } return [0,0]; }
  if(c.state==='awind'){ if(c.t<=0){ c.state='recover'; c.t=.5; } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.tcd<=0&&d<14){ c.tcd=M.blink.cd_s; const a=player.h+Math.PI; burst(c.pos.clone().add(V3(0,1,0)),0x4ad8c8,16,2,.5); c.pos.set(player.pos.x+Math.sin(a)*3,0,player.pos.z+Math.cos(a)*3); c.pos.y=hAt(c.pos.x,c.pos.z); beep(1800,.2,'sine',.02,0,2); }
  if(c.ecd<=0){ c.ecd=M.eat.cd_s; c.bigT=M.eat.s; msg('The Seer eats a mushroom and <b>grows</b>.',1.4); }
  if(c.lcd<=0&&d<20){ c.lcd=M.bolt.cd_s; c.state='lwind'; c.t=M.bolt.wind_s; c.aim={x:c.pos.x+dx/(d||1)*22,z:c.pos.z+dz/(d||1)*22}; return [0,0]; }
  if(c.acd<=0&&d<12){ c.acd=M.acid.cd_s; c.state='awind'; c.t=M.acid.wind_s; bAoe(c,player.pos.x,player.pos.z,1.8,M.acid.wind_s,Math.round(A.acid*mul),0,{col:0x8ad84a,fx:()=>addEffect('armor',{pct:M.acid.def_pct,s:M.acid.s})}); return [0,0]; }
  return [0,0]; }
CREATURE_UPDATE.shroomseer=(c,dt,t)=>mTick(c,dt,t,seerBrain,null);
function bigcapBrain(c,dt,t,dx,dz,d){ const B=VB('bigcap'), M=B.moves, A=B.attacks, U=c.g.userData; c.pcd=(c.pcd??4)-dt;
  if(c.state==='throne'){ if(vSees(c,M.wake_m,M.leash_m)){ c.state='chase'; c.angry=true; c.fighting=true; bBossBar(c,true); msg('<b>The Bigcap</b> giggles under his hat. The whole village giggles with him.',2.4); } return [0,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.fighting=false; c.angry=false; bBossBar(c,false); bClearAoe(c); if(vHome(c,dt,2)<1){ c.state='throne'; c.hp=c.max; c.phase=0; c.g.scale.setScalar(1); } return [2,0]; }
  const ph=c.hp/c.max>.66?0:c.hp/c.max>.33?1:2; if(ph!==c.phase){ c.phase=ph; beep(300+ph*200,.8,'sine',.05,0,1.5); msg(['','He eats a blue mushroom : <b>five Bigcaps</b> ! Only one is real.','He eats a gold mushroom and <b>floats</b>. Crystals rain down.'][ph],2); }
  c.g.scale.setScalar(ph===0?2.6:1); c.yOff=ph===2?3+Math.sin(t*1.4)*.4:0;
  if(/wind$/.test(c.state)){ if(c.t<=0){ c.state='recover'; c.t=.6; } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(ph===2&&c.pcd<=0){ c.pcd=M.rain.cd_s; c.state='rwind'; c.t=.5; for(let k=0;k<M.rain.count;k++) bAoe(c,player.pos.x+RS(-4,4),player.pos.z+RS(-4,4),1.2,M.rain.wind_s+k*.1,A.rain,0,{col:0xd8b0ff}); return [0,0]; }
  if(ph===1&&c.pcd<=0){ c.pcd=6; c.state='swind'; c.t=.8; for(let k=0;k<4;k++){ const a=k*1.57; bAoe(c,c.pos.x+Math.cos(a)*3,c.pos.z+Math.sin(a)*3,2,1,A.stomp,0,{col:0xf09a3a}); } return [0,0]; }
  if(ph===2) return [0,0];
  const S2=M.stomp; return [bMelee(c,dt,{speed:ph===0?2.2:3.2,reach:ph===0?3.6:1.6,wind:S2.wind_s,strike:.3,dmg:A.stomp,cd:S2.cd_s,rec:.6,turn:3},dx,dz,d),0]; }
CREATURE_UPDATE.bigcap=(c,dt,t)=>mTick(c,dt,t,bigcapBrain,null);

// ---------- who lives where : Gliders over the bridges, Huffers on the small isles, a Crystal Rider at each crossing, Seers in the forest, the Bigcap in Capstead
function spawnIsles(){ const V=FIV(), dg=(lo,hi,k)=>lerp(lo,hi,k??rnd()), at=(i,pad=3)=>{ const I=fiI(i), a=rnd()*6.28, r=rnd()*(I.r-pad); return [I.x+Math.cos(a)*r,I.z+Math.sin(a)*r]; };
  for(const i of [1,3,6,8]){ const P=[], n=3+Math.floor(rnd()*3); for(let k=0;k<n;k++){ const [x,z]=at(i), c=bSpawn('puffcapglider','puffcapglider',makeGlider(),x,z,{rad:.4,lockY:1,tall:1.8,fadeC:0xe07ab0,noShove:true,diff:dg(82,88,i/8)}); c.homeY=fiI(i).top; c.fy=c.homeY+3; c.show=140; c.pack=P; P.push(c); } }
  for(const i of [2,5,8,9]){ const [x,z]=at(i), c=bSpawn('sporehuffer','sporehuffer',makeHuffer(),x,z,{rad:.6,lockY:.6,tall:1.4,fadeC:0xf0f0f4,noShove:true,diff:dg(84,90,i/9)});
    c.onHit=(o,sw)=>{ o.angry=true; if(o.decoys){ for(const m of o.decoys) scene.remove(m); o.decoys=null; burst(o.pos.clone().add(V3(0,1,0)),0xffffff,20,3,.5); } bStaggerOnCharged(o,sw); }; }
  for(const i of [3,6,7]){ const [x,z]=at(i,6), c=bSpawn('crystalrider','crystalrider',makeRider(),x,z,{rad:1,lockY:1.5,tall:4,fadeC:0xb07cff,noFlinch:true,diff:dg(84,92,i/7)}); c.onHit=(o,sw)=>{ o.angry=true; bStaggerOnCharged(o,sw); }; }
  for(let k=0;k<(V.seers||3);k++){ const [x,z]=at(4,4), c=bSpawn('shroomseer','shroomseer',makeSeer(),x,z,{rad:.5,lockY:1.5,tall:2,fadeC:0x4ad8c8,noFlinch:true,diff:dg(86,92)}); c.onHit=(o,sw)=>{ o.angry=true; bStaggerOnCharged(o,sw); }; }
  { const I=fiI(10), G2=V.lighthouse_guard||{}, c=bSpawn('crystalrider','crystalrider',makeRider(true),I.x+4,I.z+3,{rad:1.5,lockY:2.2,tall:6,fadeC:0xb07cff,noFlinch:true});   // the Cloud Lighthouse's guard : the biggest Crystal Rider
    c.hp=c.max=G2.health||4700; c.def=G2.defense||120; c.diff=G2.difficulty||89; c.onHit=(o,sw)=>{ o.angry=true; bStaggerOnCharged(o,sw); }; }
  { const I=fiI(7), c=bSpawn('bigcap','bigcap',makeBigcap(),I.x,I.z+2.4,{rad:.8,lockY:1,tall:3,fadeC:0xf09a3a,noFlinch:true,noShove:true,away:200}); c.bname=VB('bigcap').name; c.boss=true; c.state='throne'; c.phase=0; FI8.bigcap=c;
    c.onHit=(o,sw)=>{ if(o.state==='throne'){ o.state='chase'; o.angry=true; o.fighting=true; bBossBar(o,true); } bStaggerOnCharged(o,sw); };
    c.onDie=o=>{ bBossBar(o,false); bClearAoe(o); st8().bigcapBeaten=true; msg('<b>The Bigcap</b> sits down in the grass, laughing, his hat over his face. He will not fight you again.',3); return false; };
    if(st8().bigcapBeaten) mHold(c,'beaten'); } }
try{ spawnIsles(); }catch(e){ console.error('[29b] the Floating Isles creatures could not spawn',e); }

// ---------- the tick : the violet starry sky, the bridges that drop behind you, the wind on the bridges, falling, the spell timers
const FIS={c:new THREE.Color()};
function fiTick(dt,t){ const P=player.pos, inside=fiIn(P);
  if(FI8.blurT>0){ FI8.blurT-=dt; renderer.domElement.style.filter=FI8.blurT>0?'blur(3px)':''; }
  if(FI8.confT>0){ FI8.confT-=dt; renderer.domElement.style.filter=FI8.confT>0?'hue-rotate(110deg) saturate(1.8)':''; } MOVE_FLIP=FI8.confT>0;
  if(!inside) return;
  FIS.c.set(0x2a1e4a); SKYU.top.value.lerp(FIS.c.set(0x120a2a),.9); SKYU.mid.value.lerp(FIS.c.set(0x3a2a6a),.9); SKYU.hor.value.lerp(FIS.c.set(0x6a4a8a),.9); SKYU.stars.value=1; SKYU.aur.value=0;
  for(const s of FI8.shrooms){ s.m.position.y=s.y+Math.sin(t*.6+s.ph)*.6; s.m.rotation.y+=dt*.2; }
  for(const m of FI8.falls) m.material.opacity=.45+Math.sin(t*3)*.08; if(FI8.swirl) FI8.swirl.rotateZ(dt*1.4);
  const b=fiBridgeAt(P.x,P.z), onB=b&&Math.abs(b[1]-P.y)<.6;
  for(const B of FI8.bridges){ if(B.down>0){ B.down-=dt; if(B.down<=0){ B.g.visible=true; } continue; }
    if(B.armed>0){ B.armed-=dt; B.g.children[0].position.y=-Math.max(0,1-B.armed/3)*.25; if(B.armed<=0){ B.down=FIV().bridge_back_s||60; B.g.visible=false; B.g.children[0].position.y=0; beep(180,.6,'sawtooth',.03,0,.4); } continue; }
    if(B.drop&&onB&&b[0]===B) B.side=b[2]; else if(B.drop&&B.side&&!(onB&&b[0]===B)){ B.side=0; B.armed=FIV().bridge_drop_s||3; beep(240,.4,'square',.02,0,.6); }
    if(onB&&b[0]===B) B.g.rotation.z=Math.sin(t*1.6)*.004; }
  if(P.y<FI_CLOUD-3&&!FI8.falling&&!player.dead){ FI8.falling=true; fiLeave(true); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) fiTick(dt,GAME.t); return r; }; }

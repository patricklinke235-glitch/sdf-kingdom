// ============================================================================
// Step 8 : The Ruins (7.12). The doc north-east corner : the old world's technology, left to rot. The dead city (cracked concrete streets, ivy,
// hanging cables, dead screens, red lamps blinking), the old factory (stopped lines, vats), the old fields, The Static Chapel and The Antenna Spire
// (both entered, a safe in each), Rustgate Depot, Rivet's Hangar (Tess Rivet's linen house), and behind the tower, hidden, the portal to the
// Floating Isles, guarded by the Warden Engine. The machines are possessed : a dirty red glow in their lamps. Numbers : data/balance.json
// ============================================================================
const RUV=()=>BAL.world8.ruins||{};
const RU8={lamps:[],sparks:[],top:false,portal:null,engine:null,swirl:null,ivyGap:null};
const RUM={conc:MC(0x6e6a62),conc2:MC(0x5a5650),dark:MC(0x2a2826),rust:MC(0x8a4a2a),rust2:MC(0x6a3a22),metal:MC(0x4a4a48),ivy:MC(0x3e5230),ivy2:MC(0x2e4224),
  glass:new THREE.MeshLambertMaterial({color:0x8ab0b8,transparent:true,opacity:.35,depthWrite:false}),screen:glowMat(0x101412,0x3a5a4a,.25),
  lamp:glowMat(0x3a0a08,0xc8302a,2.2),neon:glowMat(0x2a3a40,0x9ae8ff,1.6),cable:MC(0x1a1a1a),grass:MC(0x5a6a3a),wood:MC(0x4a3a2a)};
const ruIn=(p,B,pad=0)=>p.x>B.x0-pad&&p.x<B.x1+pad&&p.z>B.z0-pad&&p.z<B.z1+pad;
const ruNear=(p,P,r)=>Math.hypot(p.x-P.x,p.z-P.z)<r;
ZONES8.unshift({name:'THE HIDDEN POINT',test:p=>ruNear(p,RU_PORTAL,15)},{name:'THE ANTENNA SPIRE',test:p=>ruNear(p,RU_SPIRE,9)},{name:'THE STATIC CHAPEL',test:p=>Math.abs(p.x-RU_CHAPEL.x)<6&&Math.abs(p.z-RU_CHAPEL.z)<9},
  {name:'RUSTGATE DEPOT',test:p=>ruNear(p,RU_DEPOT,12)},{name:"RIVET'S HANGAR",test:p=>ruNear(p,RU_HANGAR,9)},{name:'THE OLD FACTORY',test:p=>ruIn(p,RU_FACTORY)},
  {name:'THE OLD FIELDS',test:p=>ruIn(p,RU_FIELDS)},{name:'THE DEAD CITY',test:p=>ruIn(p,RU_CITY)},{name:'THE RUINS',test:p=>ruIn(p,RUINS)});
BIOME_ATMO.push({id:'ruins',box:RUINS,e:16,fog:[0x6a645a,0x16140f],dens:[.0105,.016],sky:0x7a7064,mist:0x8a8478,hemi:.95,moon:.8});
Object.assign(VDOT,{rustedsentinel:'#c8302a',scuttler:'#8a4a2a',harvester:'#a86a3a',wardenengine:'#9ae8ff'});
for(const [k,F] of Object.entries({copperwire:{n:'Copper Wire',c:0xb8703a,r:0,mineral:true,say:'Pulled from a dead machine. It still hums a little.'},
  meshcloth:{n:'Meshcloth',c:0x8a9098,r:2,say:'Fine metal mesh woven like cloth : light, and it will not tear.'},lightcore:{n:'Core of Light',c:0x9ae8ff,r:3,mineral:true,say:'The Warden Engine\'s old heart. It still burns behind the glass.'}})) FABRICS[k]=FABRICS[k]||F;
const ruRock=G('ruChunk',()=>new THREE.DodecahedronGeometry(1,0));
const ruBox=(x,z,w,d,h,ry,mat,solid=true)=>{ const y=hAt(x,z); new Frame(x,y,z,ry).box(w,h,d,mat,0,h/2-.2,0); if(solid) addSolid(x,z,w,d,ry,y+h); return y; };

// ---------- the dead city : blocks between the streets, broken towers, windows dark, ivy, wrecks, poles with cables and red lamps
const RU_STREET=34, ruSkip=(x,z,r)=>[RU_CHAPEL,RU_DEPOT,RU_HANGAR,RU_SPIRE].some(P=>Math.hypot(x-P.x,z-P.z)<r+(P===RU_SPIRE?14:12));
for(let bx=RU_CITY.x0+RU_STREET/2;bx<RU_CITY.x1;bx+=RU_STREET) for(let bz=RU_CITY.z0+RU_STREET/2;bz<RU_CITY.z1;bz+=RU_STREET){
  if(ruSkip(bx,bz,10)) continue; const n=1+Math.floor(rnd()*3);
  for(let i=0;i<n;i++){ const w=RS(8,13), d=RS(8,13), x=bx+RS(-5,5), z=bz+RS(-5,5), broken=rnd()<.45, h=broken?RS(4,9):RS(9,22), ry=(rnd()<.5?0:Math.PI/2)+RS(-.04,.04), y=hAt(x,z), fr=new Frame(x,y,z,ry);
    fr.box(w,h,d,rnd()<.5?RUM.conc:RUM.conc2,0,h/2-.3,0,1); addSolid(x,z,w,d,ry,y+h);
    for(let f=2.2;f<h-1.4;f+=3.1) for(const s of [-1,1]){ fr.box(w*.86,1.1,.12,RUM.dark,0,f,s*(d/2+.02),0,0,0,0,false); if(rnd()<.6) fr.box(.12,1.1,d*.8,RUM.dark,s*(w/2+.02),f,0,0,0,0,0,false); }
    if(broken) for(let k=0;k<4;k++){ const r=RS(.6,1.6); fr.geo(ruRock,RUM.conc2,RS(-w/2,w/2),h-.2+r*.3,RS(-d/2,d/2),rnd()*3,rnd()*3,0,r,r*.6,r,false); }
    if(rnd()<.7){ const s=rnd()<.5?-1:1; fr.box(RS(2,w*.7),RS(2,h*.8),.25,rnd()<.5?RUM.ivy:RUM.ivy2,RS(-w/4,w/4),RS(1.5,h/2),s*(d/2+.14),0,0,0,0,false); }
    if(rnd()<.35){ fr.box(4,2.2,.2,RUM.metal,0,h*.6,d/2+.3,0).box(3.6,1.9,.1,RUM.screen,0,h*.6,d/2+.42,0,0,0,0,false); } }
  for(let k=0;k<6;k++){ const r=RS(.4,1.2), x=bx+RS(-16,16), z=bz+RS(-16,16); new Frame(x,hAt(x,z),z,rnd()*6).geo(ruRock,RUM.conc,0,r*.3,0,0,0,0,r,r*.5,r*1.2,false); } }
for(let i=0;i<14;i++){ const x=RS(RU_CITY.x0+6,RU_CITY.x1-6), z=RU_CITY.z0+Math.round(RS(0,7))*RU_STREET+RS(-2,2); if(ruSkip(x,z,4)) continue;   // the wrecks of old cars, in the streets
  const ry=Math.PI/2+RS(-.4,.4); ruBox(x,z,1.9,4.2,1.3,ry,rnd()<.6?RUM.rust:RUM.rust2); new Frame(x,hAt(x,z),z,ry).box(1.6,.8,2,RUM.dark,0,1.4,-.2,0); }
{ const poles=[]; for(let x=RU_CITY.x0;x<=RU_CITY.x1;x+=RU_STREET) for(let z=RU_CITY.z0+8;z<RU_CITY.z1;z+=26){ if(ruSkip(x+3,z,3)) continue; poles.push([x+3,z]); }
  for(const [x,z] of [[-950,-1092],[-968,-1101],[-986,-1090],[-1002,-1100]]) poles.push([x,z]);   // the pass from the Random Forest : bent poles
  for(const [i,[x,z]] of poles.entries()){ const y=hAt(x,z), fr=new Frame(x,y,z,rnd()*6); fr.cyl(.14,.18,8,RUM.wood,0,4,0,5); fr.box(2.2,.14,.14,RUM.wood,0,7.6,0);
    const top=fr.world(0,8,0); if(rnd()<.45){ const m=new THREE.Mesh(G('ruLamp',()=>new THREE.SphereGeometry(.16,6,5)),RUM.lamp); m.position.set(top.x,y+7.9,top.z); scene.add(m); RU8.lamps.push(m); }
    const nx=poles[i+1]; if(nx&&Math.hypot(nx[0]-x,nx[1]-z)<40){ const ex=nx[0]-x, ez=nx[1]-z, l=Math.hypot(ex,ez), my=(y+hAt(nx[0],nx[1]))/2+7.2-(rnd()<.3?3:.8);   // the cables between, sagging (some fallen low)
      const c=new THREE.Mesh(G('ruCab',()=>new THREE.CylinderGeometry(.025,.025,1,3).rotateX(Math.PI/2)),RUM.cable); c.position.set(x+ex/2,my,z+ez/2); c.rotation.y=Math.atan2(ex,ez); c.scale.z=l; scene.add(c); }
    if(rnd()<.25) RU8.sparks.push(V3(top.x,y+7.6,top.z)); } }

// ---------- the old factory : a hall with holes in its roof, stopped lines, vats, two chimneys ; sparks at night
{ const B=RU_FACTORY, cx=(B.x0+B.x1)/2, cz=(B.z0+B.z1)/2, W=B.x1-B.x0-14, D=B.z1-B.z0-16, y=hAt(cx,cz), fr=new Frame(cx,y,cz,0), H=11;
  for(const s of [-1,1]){ for(let z=-D/2;z<D/2;z+=12){ const gap=Math.abs(z)<8; if(!gap){ fr.box(.8,H,12,RUM.conc2,s*W/2,H/2,z+6,1); addSolid(cx+s*W/2,cz+z+6,.8,12,0,y+H); } }
    for(let x=-W/2;x<W/2;x+=12){ const gap=Math.abs(x)<7&&s>0; if(!gap){ fr.box(12,H,.8,RUM.conc2,x+6,H/2,s*D/2,1); addSolid(cx+x+6,cz+s*D/2,12,.8,0,y+H); } } }
  for(let x=-W/2+6;x<W/2;x+=12) for(let z=-D/2+6;z<D/2;z+=12) if(rnd()<.55) fr.box(12,.5,12,RUM.rust2,x,H+.2,z,0);   // what is left of the roof
  for(const lz of [-D/4,D/4]){ fr.box(W*.7,1,2,RUM.metal,0,.9,lz,0); addSolid(cx,cz+lz,W*.7,2,0,y+1.4); for(let x=-W*.32;x<W*.33;x+=6){ fr.box(.4,2.4,.4,RUM.rust,x,2.2,lz-1.4,0).box(.3,.3,1.6,RUM.rust,x,3.3,lz-.7,0); RU8.sparks.push(V3(cx+x,y+3.3,cz+lz-.2)); } }
  for(let i=0;i<6;i++){ const x=-W/2+5+i*(W-10)/5, z=D/2-5; fr.cyl(2,2,6,RUM.rust,x,3,z,10).cyl(2.1,2.1,.3,RUM.metal,x,6.1,z,10); addSolid(cx+x,cz+z,4,4,0,y+6); }
  for(const s of [-1,1]){ const x=cx+s*W*.3, z=B.z0+4; new Frame(x,hAt(x,z),z).cyl(1.6,2,26,RUM.conc2,0,13,0,8); addSolid(x,z,3.6,3.6,0,hAt(x,z)+26); }
  lightSrc(cx,y+6,cz,0xc8302a,18,1.2); }

// ---------- The Static Chapel : a concrete chapel with an antenna for a steeple ; inside, pews, an altar that is an old computer full of static, and a safe behind it
{ const P=RU_CHAPEL, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,P.ry), W=10, D=16, H=6;
  for(const s of [-1,1]){ fr.box(.6,H,D,RUM.conc,s*W/2,H/2,0,1); addSolid(P.x+s*W/2,P.z,.6,D,0,y+H); }
  fr.box(W,H,.6,RUM.conc,0,H/2,-D/2,1); addSolid(P.x,P.z-D/2,W,.6,0,y+H); for(const s of [-1,1]){ fr.box(3.6,H,.6,RUM.conc,s*3.2,H/2,D/2,1); addSolid(P.x+s*3.2,P.z+D/2,3.6,.6,0,y+H); }
  fr.box(2.8,H-3,.6,RUM.conc,0,H-1.5+.01,D/2,1); for(const s of [-1,1]) fr.box(W/2+1.4,.4,D+1,RUM.rust2,s*W/4,H+1.3,0,0,0,0,s*.55);
  fr.cyl(.1,.16,9,RUM.metal,0,H+5.5,D/2-1,5).box(2.4,.1,.1,RUM.metal,0,H+8,D/2-1).box(1.4,.1,.1,RUM.metal,0,H+6.8,D/2-1);
  for(let z=-1;z<6;z+=2.2) for(const s of [-1,1]) fr.box(3.2,.5,.6,RUM.wood,s*2.4,.45,z,0);
  fr.box(3.2,1.2,1.1,RUM.metal,0,.6,-5.4,1); for(let i=-1;i<=1;i++) fr.box(.9,.7,.08,RUM.screen,i*1,1.6,-5.2,0,-.2,0,0,false); addSolid(P.x,P.z-5.4,3.2,1.1,0,y+1.4);
  fr.box(1,1.2,.9,RUM.dark,2.6,.6,-7.2,1);   // the old safe
  lightSrc(P.x,y+2.4,P.z-4,0x8ae8c0,9,1.5);
  addInteract({pos:V3(P.x+2.6,y,P.z-6.4),r:1.6,when:()=>!st8().ruChapelSafe,label:()=>'Open the old safe',act:()=>{ st8().ruChapelSafe=true; const m=RUV().chapel_safe||4000; S.money+=m; renderMoney(); beep(520,.3,'square',.03,0,1.5); msg(`The door groans open. <b>+${m} $</b>.`,2.4); }});
  addInteract({pos:V3(P.x,y,P.z-4.6),r:1.6,label:()=>'Look at the altar',act:()=>say('The altar',['<i>(Three dead screens. When you lean close, the static forms a word, then another.)</i> ... STILL ... LISTENING ...','<i>(Then nothing but snow on the glass.)</i>'])}); }

// ---------- The Antenna Spire : a lattice tower, a control room at the top (the safe : 6 000 $), a red lamp blinking above everything
{ const P=RU_SPIRE, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,0), Ht=36, b=4, t=1.6;
  fr.box(9,5,9,RUM.conc2,0,2.5,0,1); for(const [x,z,w,d] of [[-4.5,0,.2,9],[4.5,0,.2,9],[0,-4.5,9,.2]]) addSolid(P.x+x,P.z+z,w,d,0,y+5); for(const s of [-1,1]) addSolid(P.x+s*3,P.z+4.5,3,.2,0,y+5);
  fr.box(3,3,.1,RUM.dark,0,1.5,4.56,0,0,0,0,false);
  for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const lx=(b+t)/2*sx, lz=(b+t)/2*sz, ang=Math.atan2(b-t,Ht); fr.box(.35,Ht/Math.cos(ang),.35,RUM.rust,lx,Ht/2+5,lz,0,-sz*ang,0,sx*ang); }
  for(let h=8;h<Ht+4;h+=4){ const w=lerp(b,t,(h-5)/Ht)*2; for(const s of [-1,1]){ fr.box(w,.18,.18,RUM.rust2,0,h,s*w/2,0,0,0,0,false).box(.18,.18,w,RUM.rust2,s*w/2,h,0,0,0,0,0,false); } }
  const ty=y+Ht+5; RU8.topY=ty;
  fr.box(7,.4,7,RUM.metal,0,Ht+5-.2,0).box(7,3.6,.25,RUM.conc2,0,Ht+5+1.8,-3.4).box(.25,3.6,7,RUM.conc2,-3.4,Ht+5+1.8,0).box(.25,3.6,7,RUM.conc2,3.4,Ht+5+1.8,0).box(7.2,.3,7.2,RUM.rust2,0,Ht+5+3.7,0);
  fr.box(4.6,1.2,.1,RUM.glass,0,Ht+5+2.4,3.45,0,0,0,0,false); for(const s of [-1,1]) fr.box(1.2,3.6,.25,RUM.conc2,s*2.9,Ht+5+1.8,3.4);
  for(const [x,z,w,d] of [[0,-3.4,7,.3],[-3.4,0,.3,7],[3.4,0,.3,7],[-2.9,3.4,1.2,.3],[2.9,3.4,1.2,.3]]) addSolid(P.x+x,P.z+z,w,d,0,ty+3.6);
  fr.box(4,1,1,RUM.metal,0,Ht+5+.5,-2.6).box(1,.9,.8,RUM.dark,2.4,Ht+5+.45,-2.6); for(let i=-1;i<=1;i++) fr.box(1,.7,.06,RUM.screen,i*1.2,Ht+5+1.4,-2.9,0,0,0,0,false);
  fr.geo(G('ruDish',()=>new THREE.SphereGeometry(2.2,10,6,0,Math.PI*2,0,Math.PI/3)),RUM.metal,2,Ht+5+5,0,-1.2,0,.4,1,1,1,false).cyl(.08,.08,6,RUM.metal,-1.5,Ht+5+6.5,-1.5,4);
  { const m=new THREE.Mesh(G('ruLampB',()=>new THREE.SphereGeometry(.4,8,6)),RUM.lamp); m.position.set(P.x-1.5,ty+9.6,P.z-1.5); scene.add(m); RU8.lamps.push(m); }
  lightSrc(P.x,ty+2.5,P.z,0x9ae8c0,9,1.4);
  { const _h=hAt; hAt=function(x,z){ if(RU8.top&&Math.abs(x-P.x)<3.4&&Math.abs(z-P.z)<3.4) return ty; return _h(x,z); }; }
  addInteract({pos:V3(P.x,y,P.z+5.4),r:2.2,when:()=>!RU8.top,label:()=>'Climb the Antenna Spire (the ladders inside)',act:()=>{ RU8.top=true; ugGo(P.x,P.z+1.8,Math.PI,()=>msg('Forty metres of rusty ladders, then the control room.',2)); }});
  addInteract({pos:V3(P.x,ty,P.z+2.6),r:1.4,when:()=>RU8.top,label:()=>'Climb back down',act:()=>ugGo(P.x,P.z+6.4,0,()=>{ RU8.top=false; })});
  addInteract({pos:V3(P.x+2.4,ty,P.z-1.8),r:1.4,when:()=>RU8.top&&!st8().ruSpireSafe,label:()=>'Open the control room safe',act:()=>{ st8().ruSpireSafe=true; const m=RUV().spire_safe||6000; S.money+=m; renderMoney(); beep(520,.3,'square',.03,0,1.5); msg(`Old money, dry as paper. <b>+${m} $</b>.`,2.4); }});
  addInteract({pos:V3(P.x,ty,P.z-2),r:1.4,when:()=>RU8.top,label:()=>'Look at the screens',act:()=>say('The control room',['<i>(One screen still glows. A map of the island, and above the north-east corner a ring that blinks blue.)</i>','<i>(Under it, in old letters : GATE OFFLINE · WARDEN ACTIVE.)</i>'])}); }

// ---------- Rustgate Depot : an old train depot, concrete and sheet metal, a rusted sliding door, a wagon lying in front (to buy, later)
{ const P=RU_DEPOT, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,P.ry), W=18, D=12, H=7;
  fr.box(W,H,D,RUM.conc2,0,H/2-.2,0,1).box(W+.6,.5,D+.6,RUM.rust,0,H,0).box(8,5.4,.3,RUM.rust,-2,2.6,D/2+.2,1).box(8,.3,.4,RUM.metal,-2,5.5,D/2+.25);
  addSolid(P.x,P.z,D,W,P.ry+Math.PI/2,y+H);
  const w=fr.world(-1,0,D/2+6); new Frame(w.x,hAt(w.x,w.z),w.z,P.ry+.3).box(9,2.8,3,RUM.rust2,0,1.2,0,1,0,0,1.25); addSolid(w.x,w.z,9,3,P.ry+.3,hAt(w.x,w.z)+3);
  for(let i=0;i<10;i++) fr.box(RS(.4,1),RS(.4,.9),RS(.4,1),RUM.grass,RS(-W/2,W/2),.3,D/2+RS(.6,3),0,0,rnd()*3,0,false);
  addInteract({pos:V3(P.x,y,P.z),r:9,label:()=>'Rustgate Depot (80 000 $)',act:()=>msg('<b>Rustgate Depot</b> : not for sale yet. One day, a workshop with a neon light and a radio that crackles.',2.6)}); }

// ---------- Rivet's Hangar (linen house) : a rusted container on top of a scrap heap ; a neon that flickers, robots Tess repairs in her corner
{ const P=RU_HANGAR, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,.3);
  fr.box(6.2,.2,2.6,RUM.rust2,0,.1,0).box(6.2,2.6,.15,RUM.rust,0,1.3,-1.25).box(6.2,2.6,.15,RUM.rust,0,1.3,1.25).box(.15,2.6,2.6,RUM.rust,-3.05,1.3,0).box(6.4,.15,2.7,RUM.rust,0,2.65,0);
  for(const [x,z,w,d] of [[0,-1.25,6.2,.2],[0,1.25,6.2,.2],[-3.05,0,.2,2.6]]){ const p=fr.world(x,0,z); addSolid(p.x,p.z,w,d,.3,y+2.6); }
  const neon=new THREE.Mesh(G('ruNeon',()=>new THREE.BoxGeometry(2.4,.08,.12)),RUM.neon); const np=fr.world(0,2.5,0); neon.position.copy(np); neon.rotation.y=.3; scene.add(neon); RU8.neon=neon;
  lightSrc(np.x,np.y-.2,np.z,0x9ae8ff,8,1.6);
  for(let i=0;i<2;i++) fr.box(.5,1,.4,RUM.metal,-2.2+i*.7,.5,-.7,0).box(.3,.3,.3,RUM.lamp,-2.2+i*.7,1.15,-.6,0,0,0,0,false);
  for(let i=0;i<16;i++){ const a=rnd()*6.28, r=RS(4,9), x=P.x+Math.cos(a)*r, z=P.z+Math.sin(a)*r; new Frame(x,hAt(x,z),z,rnd()*6).box(RS(.8,2.2),RS(.4,1.2),RS(.8,2),pickS([RUM.rust,RUM.rust2,RUM.metal]),0,.3,0,0,RS(-.4,.4),0,RS(-.4,.4),false); }
  const n=npc8('Tess Rivet',{skin:0xc89878,hair:0x2a1a12,hairStyle:'bun',build:'slim',top:'tunic',topC:0x4a5a5e,bottom:'hose',botC:0x2a2a2a,age:1,dirt:2},P.x+.4,P.z+.2,Math.PI/2+.3);
  n.talk.act=()=>say('Tess Rivet',['Mind the cables. And the robots : those two are mine, they don\'t bite. Mostly.','I sell what the old world left in its bins : copper wire, meshcloth, engine scraps. Dig, if your money\'s good.','The tall tower ? Something big guards what\'s behind it. I hear it humming at night.']);
  binRow('rivet',P.x+Math.cos(.3)*4.2,P.z-Math.sin(.3)*4.2+2.6,.3,1.4); }

// ---------- the hidden point : behind the tower, a cleft between piles of broken slabs, ivy over the way in ; the portal (a ring of old rusted machine,
// ivy all over it, a swirl of blue light in the middle when it is on) and the Warden Engine in front of it
{ const P=RU_PORTAL, y=hAt(P.x,P.z), gap=Math.atan2(RU_SPIRE.z-P.z,RU_SPIRE.x-P.x)+.9;
  for(let a=0;a<6.2832;a+=.2){ if(Math.abs(angDiff(a,gap))<.12) continue; const r=16+RS(-1,1), x=P.x+Math.cos(a)*r, z=P.z+Math.sin(a)*r, h=RS(5,8);
    new Frame(x,hAt(x,z),z,-a).box(3.6,h,2.4,rnd()<.5?RUM.conc:RUM.conc2,0,h/2-.3,0,1,RS(-.1,.1),0,RS(-.12,.12)); addSolid(x,z,3.6,2.4,-a,hAt(x,z)+h); if(rnd()<.5) new Frame(x,hAt(x,z),z,-a).box(2.6,RS(2,h),.3,RUM.ivy,0,h/2,1.3,0,0,0,0,false); }
  { const gx=P.x+Math.cos(gap)*16.6, gz=P.z+Math.sin(gap)*16.6; new Frame(gx,hAt(gx,gz),gz,-gap).box(.3,4.2,3.4,RUM.ivy2,0,2,0,0,0,0,0,false).box(.3,3.4,2.6,RUM.ivy,-.25,1.7,0,0,0,0,0,false); }   // the ivy curtain (you walk through it)
  const ry=Math.atan2(RU_SPIRE.x-P.x,RU_SPIRE.z-P.z), fr=new Frame(P.x,y,P.z,ry);
  fr.geo(G('ruRing',()=>new THREE.TorusGeometry(P.r,.55,8,28)),RUM.rust,0,P.r+.6,0,0,0,0,1,1,1).box(2,1.2,3,RUM.metal,-P.r,.6,0).box(2,1.2,3,RUM.metal,P.r,.6,0);
  for(let i=0;i<10;i++){ const a=rnd()*6.28; fr.box(RS(.6,1.4),RS(.4,1),.7,RUM.ivy,Math.cos(a)*P.r,P.r+.6+Math.sin(a)*P.r,0,0,0,0,a,false); }
  const sw=new THREE.Mesh(new THREE.CircleGeometry(P.r-.4,32),new THREE.MeshBasicMaterial({map:canvasTex(128,128,(g,w,h)=>{ const gr=g.createRadialGradient(64,64,4,64,64,64); gr.addColorStop(0,'#e8fbff'); gr.addColorStop(.5,'#3a9ae8'); gr.addColorStop(1,'#0a2a5a'); g.fillStyle=gr; g.fillRect(0,0,w,h);
    g.strokeStyle='rgba(255,255,255,.5)'; g.lineWidth=3; for(let k=0;k<5;k++){ g.beginPath(); for(let t=0;t<6;t+=.1){ const r=t*10, a=t*1.4+k*1.25; g.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r); } g.stroke(); } }),transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));
  sw.position.set(P.x,y+P.r+.6,P.z); sw.rotation.y=ry; scene.add(sw); RU8.swirl=sw; sw.visible=false; RU8.portalY=y;
  addInteract({pos:V3(P.x,y,P.z),r:3,when:()=>!!st8().ruWarden,label:()=>'Step into the portal',act:()=>{ if(typeof fiEnter==='function') fiEnter(); else msg('The light swirls and pushes you back : <b>the Floating Isles are not open yet</b>.',2.4); }});
  addInteract({pos:V3(P.x,y,P.z),r:3,when:()=>!st8().ruWarden,label:()=>'The old ring (dead)',act:()=>msg('A ring of old machine, cold. Something nearby keeps it shut.',2)}); }

// ---------- the bodies
const ruL=(c)=>glowMat(0x3a0a08,c||0xc8302a,2.2);
function makeSentinel(){ const g=new THREE.Group(), rs=MC(0x6a5444), dk=MC(0x3a3430), eye=RUM.lamp;
  pkPart(g,PKB.box,rs,0,1.75,0,.9,1,.55); pkPart(g,PKB.box,dk,0,1.1,0,.7,.3,.45); pkPart(g,PKB.box,rs,0,2.45,.02,.5,.42,.46); pkPart(g,PKB.ball,eye,0,2.48,.25,.11,.11,.06);
  g.userData.legs=[-1,1].map(s=>{ const l=new THREE.Group(); l.position.set(s*.26,1,0); pkPart(l,PKB.box,dk,0,-.5,0,.26,1,.3); g.add(l); return l; });
  const arm=(s,tool)=>{ const a=new THREE.Group(); a.position.set(s*.6,2.1,0); pkPart(a,PKB.box,rs,0,-.45,0,.22,.9,.22); if(tool) pkPart(a,PKB.cyl,dk,0,-1.2,.1,.08,.9,.08); else pkPart(a,PKB.box,dk,0,-1,.15,.24,.3,.5); g.add(a); return a; };
  g.userData.baton=arm(1,true); g.userData.gun=arm(-1,false); return g; }
function makeScuttler(){ const g=new THREE.Group(), m=MC(0x5a4a3a);
  pkPart(g,PKB.ball,m,0,.4,0,.42,.22,.5); pkPart(g,PKB.ball,RUM.lamp,0,.5,.42,.08,.08,.06);
  g.userData.legs=[]; for(let i=0;i<6;i++){ const s=i<3?-1:1, z=(i%3-1)*.3, l=pkPart(g,PKB.box,MC(0x2a2826),s*.48,.24,z,.42,.05,.05); l.rotation.z=s*.5; g.userData.legs.push(l); } return g; }
function makeHarvester(){ const g=new THREE.Group(), b=MC(0x9a6a3a), r=RUM.rust, dk=MC(0x2a2826);
  pkPart(g,PKB.box,b,0,1.6,-.4,2.6,1.8,3.2); pkPart(g,PKB.box,dk,0,2.9,-1.2,1.4,1,1.4); pkPart(g,PKB.box,RUM.glass,0,2.9,-.5,1.2,.8,.1); pkPart(g,PKB.ball,RUM.lamp,.5,2.6,1.25,.12,.12,.08);
  for(const [x,z] of [[-1.4,-1.4],[1.4,-1.4],[-1.4,.8],[1.4,.8]]){ const w=pkPart(g,PKB.cyl,dk,x,.7,z,.7,.4,.7); w.rotation.z=Math.PI/2; }
  const reel=new THREE.Group(); reel.position.set(0,.9,2); g.add(reel); g.userData.reel=reel; for(let i=0;i<6;i++){ const bl=pkPart(reel,PKB.box,r,0,0,0,3.4,.08,.9); bl.rotation.x=i/6*Math.PI; bl.position.y=0; }
  pkPart(g,PKB.cyl,r,0,.9,2,.2,3.6,.2).rotation.z=Math.PI/2; return g; }
function makeEngine(){ const g=new THREE.Group(), st=MC(0x5a5048), dk=MC(0x2a2622), core=glowMat(0x2a4a5a,0x9ae8ff,2.6);
  for(const s of [-1,1]) pkPart(g,PKB.box,dk,s*1.6,.6,0,1,1.2,4.6); pkPart(g,PKB.box,st,0,2.2,0,2.6,2,3); pkPart(g,PKB.box,st,0,3.6,.6,1.4,1,1.2); pkPart(g,PKB.ball,RUM.lamp,0,3.7,1.25,.2,.16,.08);
  pkPart(g,PKB.box,RUM.glass,0,3.9,-1,1.6,1.6,1.4); g.userData.core=pkPart(g,PKB.ball,core,0,3.9,-1,.5,.5,.5); g.userData.coreM=core;
  g.userData.arms=[[-1.5,3.2],[1.5,3.2],[-1.5,2.4],[1.5,2.4]].map(([x,y])=>{ const a=new THREE.Group(); a.position.set(x,y,.4); pkPart(a,PKB.box,st,0,-.9,.4,.4,1.8,.4); pkPart(a,PKB.box,dk,0,-1.9,.6,.6,.5,.6); g.add(a); return a; }); return g; }

// ---------- the brains
function ruBeam(c){ if(!c.beam){ c.beam=new THREE.Mesh(G('ruBeam',()=>new THREE.BoxGeometry(.08,.08,1)),new THREE.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:.4,depthWrite:false})); c.beam.visible=false; scene.add(c.beam); } return c.beam; }
const ruLineHit=(c,ax,az,w)=>{ const l=Math.hypot(ax,az)||1, px=player.pos.x-c.pos.x, pz=player.pos.z-c.pos.z, t=(px*ax+pz*az)/(l*l); return t>0&&t<1.3&&Math.hypot(px-ax*t,pz-az*t)<w; };
function sentinelBrain(c,dt,t,dx,dz,d){ const B=VB('rustedsentinel'), M=B.moves, N=M.nails, U=c.g.userData; c.ncd=(c.ncd??3)-dt;
  if(c.state==='nwind'||c.state==='nails'){ const ax=c.aim.x-c.pos.x, az=c.aim.z-c.pos.z, l=Math.hypot(ax,az)||1, bm=ruBeam(c); vFace(c,ax,az,dt,10); U.gun.rotation.x=-1.5;
    bm.visible=true; bm.position.set(c.pos.x+ax/2,c.pos.y+2,c.pos.z+az/2); bm.rotation.y=Math.atan2(ax,az); bm.scale.z=l; bm.material.opacity=c.state==='nails'?.8:.2+.4*(1-c.t/N.wind_s);
    if(c.t<=0){ if(c.state==='nwind'){ c.state='nails'; c.n=0; c.t=0; } else { if(ruLineHit(c,ax,az,N.width_m)) hurtPlayer(B.attacks.nail,c.pos); beep(900,.06,'square',.03); c.n++; c.t=N.gap_s; if(c.n>=N.count){ c.state='recover'; c.t=.5; bm.visible=false; U.gun.rotation.x=0; } } } return [0,0]; }
  if(c.beam) c.beam.visible=false;
  if(!c.angry&&!vSees(c,M.sees_m,M.leash_m)){ const T=c.route[c.ri], ex=T.x-c.pos.x, ez=T.z-c.pos.z; if(Math.hypot(ex,ez)<1.5) c.ri^=1; else { vFace(c,ex,ez,dt,3); moveCreature(c,ex,ez,M.patrol_mps,dt,c.rad); } return [M.patrol_mps,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.angry=false; vHome(c,dt,M.speed_mps); return [M.speed_mps,0]; }
  if(!c.angry){ c.angry=true; beep(140,.4,'sawtooth',.03,0,.6); }
  if(c.ncd<=0&&d>4&&d<N.range_m&&!vBusy(c)&&c.state!=='recover'){ c.ncd=N.cd_s; c.state='nwind'; c.t=N.wind_s; c.aim={x:c.pos.x+dx/(d||1)*N.range_m,z:c.pos.z+dz/(d||1)*N.range_m}; beep(1400,.5,'sine',.02,0,.6); return [0,0]; }
  const Bt=M.baton; U.baton.rotation.x=c.state==='wind'?-2:c.state==='strike'?.6:0;
  return [bMelee(c,dt,{speed:M.speed_mps,reach:Bt.reach_m,wind:Bt.wind_s,strike:.2,dmg:B.attacks.baton,cd:Bt.cd_s,rec:.5,turn:5},dx,dz,d),0]; }
const animWalk=(g,s,dt,t)=>{ const L=g.userData.legs; L.forEach((l,i)=>l.rotation.x=s>.2?Math.sin(t*s*2.6+i*Math.PI)*.5:0); };
CREATURE_UPDATE.rustedsentinel=(c,dt,t)=>mTick(c,dt,t,sentinelBrain,animWalk);
function scuttlerBrain(c,dt,t,dx,dz,d){ const B=VB('scuttler'), M=B.moves;
  if(c.state==='latch'){ c.pos.x=player.pos.x-Math.sin(player.h)*.6; c.pos.z=player.pos.z-Math.cos(player.h)*.6; if(c.t<=0){ c.state='boom'; c.t=M.blast.wind_s; bAoe(WP8.fx,c.pos.x,c.pos.z,M.blast.radius_m,M.blast.wind_s,B.attacks.blast,0,{col:0xff5a2a}); beep(1800,.6,'square',.03,0,3); } return [0,0]; }
  if(c.state==='boom'){ c.g.visible=Math.sin(t*40)>0; if(c.t<=0){ c.dead=true; c.state='dead'; c.g.visible=false; c.respawn=B.respawn_s||200; } return [0,0]; }
  if(!c.angry&&!vSees(c,M.sees_m,M.leash_m)){ vWander(c,dt,4,1.4); return [1.4,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.angry=false; vHome(c,dt,M.speed_mps); return [M.speed_mps,0]; }
  if(!c.angry){ c.angry=true; for(const o of c.pack||[]) o.angry=true; beep(1200,.15,'square',.02,0,1.4); }
  if(d<M.latch.reach_m){ c.state='latch'; c.t=.35; msg('A Scuttler clings to you : <b>get away from it</b> !',1.2); return [0,0]; }
  vFace(c,dx,dz,dt,9); moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); return [M.speed_mps,0]; }
CREATURE_UPDATE.scuttler=(c,dt,t)=>mTick(c,dt,t,scuttlerBrain,(g,s,dt,t)=>g.userData.legs.forEach((l,i)=>l.rotation.x=s>.2?Math.sin(t*22+i)*.6:0));
function harvesterBrain(c,dt,t,dx,dz,d){ const B=VB('harvester'), M=B.moves, C=M.charge, R=c.g.userData.reel; R.rotation.x+=dt*(c.state==='charge'?20:c.state==='cwind'?12:3);
  if(c.state==='charge'){ const s=C.speed_mps*dt, ox=c.pos.x, oz=c.pos.z; c.pos.x+=c.cx*s; c.pos.z+=c.cz*s; const hit=collide(c.pos,c.rad); c.run+=s;
    if(!c.hit&&d<C.reach_m+1){ c.hit=true; if(hurtPlayer(B.attacks.blades,c.pos)) wpPush(c.pos.x,c.pos.z,3); }
    if(c.run>C.max_m||hit||Math.hypot(c.pos.x-ox,c.pos.z-oz)<s*.3){ c.state='recover'; c.t=1.4; c.cd=C.cd_s; if(hit) SHAKE=Math.max(SHAKE,.3); } return [C.speed_mps,0]; }
  if(c.state==='cwind'){ if(c.t<=0){ c.state='charge'; c.run=0; c.hit=false; c.cx=Math.sin(c.h); c.cz=Math.cos(c.h); } return [0,0]; }
  if(!c.angry&&!vSees(c,M.sees_m,M.leash_m)){ vWander(c,dt,8,1.2); return [1.2,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.angry=false; vHome(c,dt,M.speed_mps); return [M.speed_mps,0]; }
  if(!c.angry){ c.angry=true; beep(90,.8,'sawtooth',.04,0,.6); }
  vFace(c,dx,dz,dt,M.turn);   // it turns badly : sidestep it
  const fw=(Math.sin(c.h)*dx+Math.cos(c.h)*dz)/(d||1);
  if(c.cd<=0&&fw>.96&&d<C.max_m&&c.state!=='recover'){ c.state='cwind'; c.t=C.wind_s; beep(200,.9,'sawtooth',.04,0,2.4); return [0,0]; }
  if(d>6) moveCreature(c,Math.sin(c.h),Math.cos(c.h),M.speed_mps,dt,c.rad); return [M.speed_mps,0]; }
CREATURE_UPDATE.harvester=(c,dt,t)=>mTick(c,dt,t,harvesterBrain,null);
function engineBrain(c,dt,t,dx,dz,d){ const B=VB('wardenengine'), M=B.moves, A=B.attacks, U=c.g.userData; c.scd=(c.scd??4)-dt; c.pcd=(c.pcd??6)-dt;
  U.core.scale.setScalar(.5+Math.sin(t*3)*.05); U.coreM.emissiveIntensity=2+Math.sin(t*5)*.6;
  if(c.state==='sleep'){ if(vSees(c,M.wake_m,M.leash_m)){ c.state='chase'; c.angry=true; c.fighting=true; bBossBar(c,true); beep(60,1.5,'sawtooth',.06,0,.5); msg('<b>The Warden Engine</b> grinds awake.',2.2); } return [0,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.fighting=false; c.angry=false; bBossBar(c,false); bClearAoe(c); if(vHome(c,dt,M.speed_mps)<1.2){ c.state='sleep'; c.hp=c.max; } return [M.speed_mps,0]; }
  if(c.state==='spin'){ c.g.rotation.y+=dt*8; if(c.t<=0){ c.state='recover'; c.t=.8; } return [0,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,3); for(const a of U.arms) a.rotation.x=lerp(a.rotation.x,-1.6,Math.min(1,dt*4)); if(c.t<=0){ c.state=c.state==='pwind'?'spin':'recover'; c.t=c.state==='spin'?.5:.8; } return [0,0]; }
  for(const a of U.arms) a.rotation.x=lerp(a.rotation.x,0,Math.min(1,dt*4));
  if(c.state!=='recover'&&!vBusy(c)){
    if(c.scd<=0&&d<12){ const S2=M.slam; c.scd=S2.cd_s; c.state='swind'; c.t=S2.wind_s; bAoe(c,player.pos.x,player.pos.z,S2.radius_m,S2.wind_s,A.slam,0,{col:0x9ae8ff}); return [0,0]; }
    if(c.pcd<=0&&d<M.spin.radius_m+1){ const P=M.spin; c.pcd=P.cd_s; c.state='pwind'; c.t=P.wind_s; bAoe(c,c.pos.x,c.pos.z,P.radius_m,P.wind_s,A.spin,0,{col:0xff5a2a}); beep(300,.8,'sawtooth',.04,0,2); return [0,0]; } }
  const R=M.arms; return [bMelee(c,dt,{speed:M.speed_mps,reach:R.reach_m,wind:R.wind_s,strike:.25,dmg:A.arms,cd:R.cd_s,rec:.6,turn:2.4},dx,dz,d),0]; }
CREATURE_UPDATE.wardenengine=(c,dt,t)=>mTick(c,dt,t,engineBrain,null);

// ---------- who lives where : 72 to 74 in the dead city, 80 at the tower's foot, up to 84 in the factory and the fields
function spawnRuins(){ const V=RUV(), dc=()=>lerp(...(V.diff_city||[72,74]),rnd()), df=()=>lerp(...(V.diff_factory||[80,84]),rnd());
  const sent=(x,z,diff,x2,z2)=>{ const c=bSpawn('rustedsentinel','rustedsentinel',makeSentinel(),x,z,{rad:.55,lockY:1.2,tall:2.5,fadeC:0x6a5444,diff}); c.route=[{x:c.pos.x,z:c.pos.z},{x:x2??x,z:z2??z}]; c.ri=1; c.state='idle'; return c; };
  const st=[]; for(let x=RU_CITY.x0;x<=RU_CITY.x1;x+=RU_STREET) for(let z=RU_CITY.z0;z<=RU_CITY.z1;z+=RU_STREET) if(!ruSkip(x,z,3)) st.push([x,z]);
  for(let i=0;i<Math.min((V.sentinels||12)-4,st.length);i++){ const [x,z]=st[(i*7)%st.length], alongX=i%2; sent(x,z,dc(),x+(alongX?RU_STREET:0),z+(alongX?0:RU_STREET)); }
  sent(RU_DEPOT.x+10,RU_DEPOT.z+2,dc(),RU_DEPOT.x+10,RU_DEPOT.z-14);   // Rustgate Depot's guard
  for(let i=0;i<3;i++){ const a=i*2.1+.3; sent(RU_SPIRE.x+Math.cos(a)*11,RU_SPIRE.z+Math.sin(a)*11,V.diff_tower||80,RU_SPIRE.x+Math.cos(a+1)*11,RU_SPIRE.z+Math.sin(a+1)*11); }
  const pack=(x,z,diff)=>{ const P=[], n=4+Math.floor(rnd()*3); for(let i=0;i<n;i++){ const c=bSpawn('scuttler','scuttler',makeScuttler(),x+RS(-3,3),z+RS(-3,3),{rad:.4,lockY:.4,tall:.7,fadeC:0x5a4a3a,diff:diff()}); c.pack=P; P.push(c); } };
  const F=RU_FACTORY; pack((F.x0+F.x1)/2,(F.z0+F.z1)/2-10,df); pack((F.x0+F.x1)/2+12,(F.z0+F.z1)/2+14,df); pack(-1150,-1060,()=>lerp(74,76,rnd())); pack(RU_SPIRE.x+18,RU_SPIRE.z+16,()=>80);
  const Fd=RU_FIELDS; for(let i=0;i<(V.harvesters||3);i++){ const x=i<2?lerp(Fd.x0+20,Fd.x1-20,i):(F.x0+F.x1)/2, z=i<2?(Fd.z0+Fd.z1)/2+RS(-20,20):F.z0+8; const c=bSpawn('harvester','harvester',makeHarvester(),x,z,{rad:1.8,lockY:1.6,tall:3.4,fadeC:0x9a6a3a,noFlinch:true,diff:i<2?lerp(78,84,rnd()):df()}); c.onHit=(o,sw)=>{ o.angry=true; bStaggerOnCharged(o,sw); }; }
  { const P=RU_PORTAL, a=Math.atan2(RU_SPIRE.z-P.z,RU_SPIRE.x-P.x), c=bSpawn('wardenengine','wardenengine',makeEngine(),P.x+Math.cos(a)*7,P.z+Math.sin(a)*7,{rad:2.2,lockY:2.4,tall:4.6,fadeC:0x5a5048,noFlinch:true,noShove:true,away:1e9});
    c.bname=VB('wardenengine').name; c.boss=true; c.state='sleep'; c.h=a; RU8.engine=c; c.onHit=(o,sw)=>{ if(o.state==='sleep'){ o.state='chase'; o.angry=true; o.fighting=true; bBossBar(o,true); } bStaggerOnCharged(o,sw); };
    c.onDie=o=>{ bBossBar(o,false); bClearAoe(o); st8().ruWarden=true; RU8.swirl.visible=true; beep(330,2,'sine',.05,0,2); msg('The Warden Engine falls silent. Behind it, <b>the old ring lights up blue</b>.',3.2); return false; };
    if(st8().ruWarden){ mHold(c,'beaten'); RU8.swirl.visible=true; } } }
try{ spawnRuins(); }catch(e){ console.error('[29] the Ruins creatures could not spawn',e); }

// ---------- the tick : the red lamps blink, the neon flickers, the machines spark at night, the portal turns
function ruTick(dt,t){ const P=player.pos; if(P.x>RUINS.x1+60||P.z>RUINS.z1+60) return;
  RUM.lamp.emissiveIntensity=(t%(RUV().lamp_blink_s||.9))<.45?2.6:.25;
  RUM.neon.emissiveIntensity=Math.random()<.06?.2:1.6; RUM.screen.emissiveIntensity=.2+Math.random()*.15;
  if(RU8.swirl&&RU8.swirl.visible) RU8.swirl.rotateZ(dt*1.4);
  if(S.nightK>.5&&RU8.sparks.length&&Math.random()<dt*3){ const s=pickS(RU8.sparks); if(dxz(s,P)<60){ burst(s,0xffd88a,10,3,.35); if(dxz(s,P)<18) beep(2400+Math.random()*800,.05,'square',.012); } } }
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) ruTick(dt,GAME.t); return r; }; }

// ----- 00_core.js
// ===================== 00 CORE : helpers, renderer, materials, input, sound
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = id => document.getElementById(id);
let _s = 20261212;
function rnd(){ _s|=0; _s=_s+0x6D2B79F5|0; let t=Math.imul(_s^_s>>>15,1|_s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }
const RS=(a,b)=>a+rnd()*(b-a), pickS=a=>a[Math.floor(rnd()*a.length)];
const R=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const dxz=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2); if(d>Math.PI)d-=Math.PI*2; if(d<-Math.PI)d+=Math.PI*2; return d;};
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const money=n=>'$'+Math.round(n).toLocaleString('en-US');

// ---------- renderer / scene
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
renderer.domElement.id='gl';
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();
const SKY_DAY=new THREE.Color(0xa9b3b5), SKY_DUSK=new THREE.Color(0xb3673f), SKY_NIGHT=new THREE.Color(0x07080d);
scene.background=SKY_DAY.clone();
scene.fog=new THREE.Fog(0xa9b3b5,55,230);
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,700);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});

const hemi=new THREE.HemisphereLight(0xffffff,0x5a5040,1.5); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff4e0,2.3);
sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:260});
sun.shadow.bias=-.0005; sun.shadow.normalBias=.02;
scene.add(sun,sun.target);

// ---------- materials (grimy, semi-realistic : no more toon)
const grad=null;
// dirty(): pulls a colour toward grey, darker, a bit of brown grime
const _GRIME=new THREE.Color(0x5d5240);
function dirty(c,k=1){ const col=new THREE.Color(c); const l=col.r*.3+col.g*.59+col.b*.11; col.lerp(new THREE.Color(l,l,l),.42).multiplyScalar(.84*k).lerp(_GRIME,.1); return col.getHex(); }
function mute(c){ const col=new THREE.Color(c); const l=col.r*.3+col.g*.59+col.b*.11; col.lerp(new THREE.Color(l,l,l),.25).multiplyScalar(.9); return col.getHex(); }
function TM(o={}){ delete o.gradientMap; return new THREE.MeshLambertMaterial(o); }
const _mc={};
function M(c){ return _mc[c]||(_mc[c]=new THREE.MeshLambertMaterial({color:dirty(c)})); }
const _cc={};
function MC(c){ return _cc[c]||(_cc[c]=new THREE.MeshLambertMaterial({color:c})); }
const _bc={};
function MB(c){ return _bc[c]||(_bc[c]=new THREE.MeshBasicMaterial({color:c})); }
const darker=(c,k=.75)=>new THREE.Color(c).multiplyScalar(k).getHex();
const OUTLINE=new THREE.MeshBasicMaterial({color:0x1b1424,side:THREE.BackSide});
function outline(m){ return m; } // outlines removed with the toon look
// night-glow materials (windows, lamps, neon) : updated by the day cycle
const GLOW=[];
function glowMat(dayColor,nightColor,strong=false){ const m=TM({color:dayColor,emissive:new THREE.Color(nightColor),emissiveIntensity:0}); m.userData.strong=strong; GLOW.push(m); return m; }
const GLASS=glowMat(0x4f6670,0xffc46a);
const LAMP=glowMat(0xb9b29a,0xffb04a,true);

function mk(geo,mat,x=0,y=0,z=0,p=scene,o=0){ const m=new THREE.Mesh(geo,typeof mat==='number'?M(mat):mat); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; p.add(m); if(o) outline(m,o); return m; }
const box=(w,h,d,c,x,y,z,p,o)=>mk(new THREE.BoxGeometry(w,h,d),c,x,y,z,p,o);
const rbox=(w,h,d,r,c,x,y,z,p,o)=>mk(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.001,h/2-.001,d/2-.001)),c,x,y,z,p,o);
const cyl=(rt,rb,h,c,x,y,z,p,seg=16,o)=>mk(new THREE.CylinderGeometry(rt,rb,h,seg),c,x,y,z,p,o);
const sph=(r,c,x,y,z,p,o)=>mk(new THREE.SphereGeometry(r,18,14),c,x,y,z,p,o);
const cone=(r,h,c,x,y,z,p,seg=12)=>mk(new THREE.ConeGeometry(r,h,seg),c,x,y,z,p);
function flat(w,d,c,x,y,z,p=scene){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),typeof c==='number'?M(c):c); m.rotation.x=-Math.PI/2; m.position.set(x,y,z); m.receiveShadow=true; p.add(m); return m; }

function canvasTex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
function fitFont(g,text,maxW,size,font='"Arial Black",Impact,sans-serif',weight='900'){ g.font=`${weight} ${size}px ${font}`; while(g.measureText(text).width>maxW&&size>8){ size-=2; g.font=`${weight} ${size}px ${font}`; } return size; }
// a sign board. style: 'board' (painted) | 'neon' (glows at night)
function sign(text,w,h,{bg='#fff6d8',fg='#2b2926',sub=null,font='"Arial Black",Impact,sans-serif',neon=null,border='#2b2926',stretch=1,clean=false}={}){
  const W=512, H=Math.max(64,Math.round(512*h/w));
  const tex=canvasTex(W,H,(g)=>{
    g.fillStyle=bg; g.fillRect(0,0,W,H);
    if(border){ g.strokeStyle=border; g.lineWidth=Math.max(6,H*.06); g.strokeRect(g.lineWidth/2,g.lineWidth/2,W-g.lineWidth,H-g.lineWidth); }
    g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle';
    const size=fitFont(g,text,W*.86,Math.round(H*(sub?.46:.6)/stretch),font);
    g.save(); g.translate(W/2,sub?H*.4:H*.52); g.scale(1,stretch);
    if(neon){ g.shadowColor=neon; g.shadowBlur=18; }
    g.fillText(text,0,0); g.restore();
    if(sub){ g.font=`700 ${Math.round(H*.16)}px "Courier New",monospace`; g.fillText(sub,W/2,H*.8); }
    if(!clean){ // sun-faded, dirty, rust streaks
      g.fillStyle=neon?'rgba(0,0,0,.12)':'rgba(150,140,115,.2)'; g.fillRect(0,0,W,H);
      for(let i=0;i<W*H/60;i++){ g.fillStyle=`rgba(40,30,20,${Math.random()*.18})`; g.fillRect(Math.random()*W,Math.random()*H,2,2); }
      for(let i=0;i<4;i++){ const x=Math.random()*W, gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(90,50,20,.35)'); gr.addColorStop(1,'rgba(90,50,20,0)'); g.fillStyle=gr; g.fillRect(x,0,3+Math.random()*6,H*(.4+Math.random()*.6)); }
    }
  });
  let mat;
  if(neon){ mat=TM({map:tex,emissive:new THREE.Color(0xffffff),emissiveMap:tex,emissiveIntensity:0}); mat.userData.strong=true; GLOW.push(mat); }
  else mat=TM({map:tex});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat); m.castShadow=false; return m;
}
function place(m,x,y,z,ry=0,p=scene){ m.position.set(x,y,z); m.rotation.y=ry; p.add(m); return m; }

// ---------- input
const keys={};
addEventListener('keydown',e=>{
  if(e.target&&e.target.tagName==='INPUT') return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)) e.preventDefault();
  keys[e.code]=true; if(e.repeat) return; if(typeof onKey==='function') onKey(e.code,e);
});
addEventListener('keyup',e=>{ keys[e.code]=false; });
addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; });
const K=c=>!!keys[c];

// ---------- sound (tiny synth, no files)
let AC=null;
function beep(f=600,d=.08,type='square',v=.035,delay=0){ if(!AC) return; const t=AC.currentTime+delay; const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t+d+.02); }
const SFX={
  coin(){ beep(988,.06,'square',.03); beep(1319,.1,'square',.03,.06); },
  cash(){ [784,988,1175,1568].forEach((f,i)=>beep(f,.09,'square',.03,i*.05)); },
  thud(){ beep(90,.18,'sawtooth',.07); },
  punch(){ beep(140,.08,'square',.06); beep(70,.12,'sawtooth',.05,.02); },
  good(){ [523,659,784,1047].forEach((f,i)=>beep(f,.13,'triangle',.05,i*.09)); },
  bad(){ [392,330,262].forEach((f,i)=>beep(f,.16,'sawtooth',.04,i*.12)); },
  blip(){ beep(720,.04,'square',.022); },
  tick(){ beep(1200,.02,'square',.015); },
  rare(){ [660,880,1100,1320,1760].forEach((f,i)=>beep(f,.12,'triangle',.05,i*.07)); },
};

// ----- 01_data.js
// ===================== 01 DATA : fabrics, rarities, patterns, shops, names
const RARITY=[
  {n:'Common',    c:'#b4b9c0', hex:0xb4b9c0, mult:1,   join:0 },
  {n:'Uncommon',  c:'#4cc46a', hex:0x4cc46a, mult:1.5, join:6 },
  {n:'Rare',      c:'#3d8bff', hex:0x3d8bff, mult:2.3, join:14},
  {n:'Epic',      c:'#a55cff', hex:0xa55cff, mult:3.5, join:24},
  {n:'Legendary', c:'#ff9a2e', hex:0xff9a2e, mult:6,   join:38},
  {n:'Chromatic', c:'chroma',  hex:0xff4fd8, mult:12,  join:60},
];
const rcol=r=>r===5?'linear-gradient(90deg,#ff4f4f,#ffb84f,#f7ff4f,#4fff8a,#4fc3ff,#b04fff)':RARITY[r].c;

const FABRICS={
  denim:   {n:'Denim',    c:0x3d6fb6, lvl:1},
  cotton:  {n:'Cotton',   c:0xefe6d2, lvl:1},
  flannel: {n:'Flannel',  c:0xc0392b, lvl:2},
  fleece:  {n:'Fleece',   c:0x4f9d69, lvl:2},
  corduroy:{n:'Corduroy', c:0x9a6430, lvl:3},
  nylon:   {n:'Nylon',    c:0x2c2d33, lvl:3},
  fur:     {n:'Fur',      c:0xcaa27a, lvl:4},
  leather: {n:'Leather',  c:0x5a3422, lvl:5},
  silk:    {n:'Silk',     c:0xf2a7c3, lvl:6},
};
const fabHex=k=>'#'+FABRICS[k].c.toString(16).padStart(6,'0');

const PATTERNS={
  tuque:    {n:'Tuque',     need:1, base:18, slot:'head', lvl:1, price:0 },
  balaclava:{n:'Balaclava', need:1, base:24, slot:'head', lvl:1, price:25},
  tote:     {n:'Tote bag',  need:2, base:34, slot:'bag',  lvl:2, price:40},
  shorts:   {n:'Shorts',    need:2, base:44, slot:'legs', lvl:3, price:60},
  hoodie:   {n:'Hoodie',    need:3, base:70, slot:'body', lvl:4, price:90},
};
const COMBOS=[
  [['denim','fur'],'Rough & Soft'], [['flannel','denim'],'Lumberjack'], [['nylon','fleece'],'Storm'],
  [['leather','fur'],'Outlaw'], [['silk','denim'],'Night Out'], [['corduroy','cotton'],'Vintage'], [['fleece','cotton'],'Cozy'],
];
function comboOf(fabs){ for(const [pair,name] of COMBOS) if(fabs.includes(pair[0])&&fabs.includes(pair[1])) return name; return null; }

const EQUIP={
  machine1:{n:'Old sewing machine', price:40,  lvl:1, shop:'sew',  desc:'Sew your first pieces. Place it in your basement.'},
  shelf:   {n:'Shelf',              price:80,  lvl:1, shop:'sew',  desc:'+12 spots in your home stash.'},
  scissors:{n:'Sharp scissors',     price:60,  lvl:2, shop:'sew',  desc:'Wider stitch zone: cleaner pieces.'},
  backpack:{n:'Backpack',           price:110, lvl:2, shop:'sew',  desc:'+4 spots in your bag.'},
  machine2:{n:'Pro sewing machine', price:320, lvl:3, shop:'sew',  desc:'2 stitches instead of 3. Faster, cleaner.'},
  bat:     {n:'Baseball bat',       price:45,  lvl:2, shop:'pawn', desc:'Hits twice as hard as your fists.'},
};

const BINS={
  cheap:{n:'The Big Bin',  price:3, odds:[70,22,6,1.6,.35,.05]},
  deep: {n:'The Deep Bin', price:8, odds:[44,32,16,6,1.7,.3]},
};
function oddsFor(base,lvl){ const o=base.slice(); const shift=Math.min(o[0]*.55,(lvl-1)*5); o[0]-=shift; const rest=o.slice(1).reduce((a,b)=>a+b,0); for(let i=1;i<6;i++) o[i]+=shift*o[i]/rest; return o; }
function rollRarity(odds){ const t=odds.reduce((a,b)=>a+b,0); let r=Math.random()*t; for(let i=0;i<odds.length;i++){ r-=odds[i]; if(r<=0) return i; } return 0; }
const unlockedFabrics=lvl=>Object.keys(FABRICS).filter(k=>FABRICS[k].lvl<=lvl);

const XPL=[0,0,60,170,340,580,900,1300,1800];  // XPL[level] = xp needed to reach it
const PERKS={
  ghost:  {n:'Ghost',         d:'Night crimes bring half the police.'},
  magnet: {n:'Magnetic',      d:'People near you get curious on their own.'},
  shine:  {n:'Shine',         d:'+25 % on your sale prices.'},
  pockets:{n:'Deep pockets',  d:'+4 spots in your bag.'},
  sticky: {n:'Sticky fingers',d:'On a member: thefts work more often.'},
  smooth: {n:'Smooth talker', d:'On a member: sells for more.'},
};
function perkOf(p){ if(!p||p.r<4) return null; if(p.r===5) return 'shine'; if(p.fab.includes('fur')) return 'magnet'; if(p.pat==='balaclava') return 'ghost'; if(p.pat==='tote') return 'pockets'; return p.pat==='hoodie'?'smooth':'sticky'; }

const JOBS={
  seller:   {n:'Seller',    trust:0,  d:'Sells pieces from your stash during the day.'},
  sewer:    {n:'Sewer',     trust:10, d:'Sews simple pieces with the fabric in your stash.'},
  recruiter:{n:'Recruiter', trust:20, d:'Gets people curious about SDF.'},
  thief:    {n:'Thief',     trust:30, d:'Steals fabric at night. Can get caught.'},
  driver:   {n:'Driver',    trust:40, d:'Delivers custom orders from your stash.'},
};

const FIRST=['Mia','Leo','Tina','Rico','Jade','Omar','Lola','Dex','Nina','Sal','Gigi','Marco','Kiki','Tony','Rae','Benny','Coco','Vince','Luz','Manny','Trish','Ike','Dora','Jules','Paz','Ray','Suki','Hank','Ivy','Lenny','Bea','Cruz','Fifi','Gus','Nell','Ozzie','Pia','Rocco','Skye','Teo','Uma','Wes','Yara','Zeke','Ana','Bo','Chuy','Dina'];
const SKINS=[0xe8c0a0,0xd8a882,0xb88058,0x8c5a3a,0x5e3a24,0xe0b494,0xc8946c];
const HAIRS=[0x2a1d14,0x4a3020,0xa88a50,0x161412,0x6a3a1e,0x8a8680,0x7a2e1e,0x1e1814];
const SHIRTS=[0x8a2e2a,0x2f4f6f,0x8a8a7a,0x3f5a3a,0xc8c0a8,0x5a4a6a,0xd8d4c8,0x222224,0x6b3e26,0xa85a2b,0x46546a,0xb8a888,0x1f2a38,0x6a6a6a,0x7a6a3a,0x9a7a8a];
const PANTS=[0x2e4a6e,0x23344e,0x3a5070,0x5a6a7a,0x1c1c1e,0x6e5a40,0x4a4a46,0x8a7a5a];

const PARENT_LINES=[
  n=>`DAD (upstairs): ${n}, did you call that warehouse yet? Spring is coming.`,
  n=>`MOM (upstairs): Something smells down there, ${n}. Open a window. Oh wait.`,
  n=>`DAD (upstairs): Your cousin just got promoted. Just saying.`,
  n=>`MOM (upstairs): We didn't raise you to sew hats in a basement.`,
  n=>`DAD (upstairs): Real job. Before spring. I'm not joking, ${n}.`,
  n=>`MOM (upstairs): Are those strangers in my yard wearing your hats?`,
];
const STREET_LINES={
  hi:['Yeah?','What do you want?','Hey.','Make it quick.','Oh, hi.','Sup.'],
  member:['(looks away) Not here. Call me.','(whispers) We don\'t know each other. Remember.','(tiny nod)','(pretends to check phone)'],
  refuse:['Nah.','Not for me.','Too much, man.','Maybe another day.','I\'m good.'],
  buy:['Deal.','Okay, I\'m in.','This is actually sick.','Where did you get this?','Fine. Take my money.'],
};

// ----- 01b_tex.js
// ===================== 01b TEX : procedural textures (fabrics, faces, hair, clothes, SDF pieces, grime)
const TEXC={};
function ctex(key,w,h,draw,rep){ if(TEXC[key]) return TEXC[key]; const t=canvasTex(w,h,draw); if(rep){ t.wrapS=t.wrapT=THREE.RepeatWrapping; } return TEXC[key]=t; }
const hx=c=>'#'+new THREE.Color(c).getHexString();
const shade=(c,k)=>'#'+new THREE.Color(c).multiplyScalar(k).getHexString();
const mixHex=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
function speckle(g,W,H,n,a,light,s=1.5){ for(let i=0;i<n;i++){ g.fillStyle=light?`rgba(255,255,255,${Math.random()*a})`:`rgba(0,0,0,${Math.random()*a})`; g.fillRect(Math.random()*W,Math.random()*H,1+Math.random()*s,1+Math.random()*s); } }
const lumOf=c=>{ const k=new THREE.Color(c); return k.r*.3+k.g*.59+k.b*.11; };
const inkFor=c=>lumOf(c)>.45?'#2b2926':'#efe9df';

// ---------- fabric patterns (drawn into any canvas region)
function drawFabric(g,x0,y0,W,H,fab,col){
  const c=col??(FABRICS[fab]?FABRICS[fab].c:0x888888);
  g.save(); g.beginPath(); g.rect(x0,y0,W,H); g.clip(); g.translate(x0,y0);
  if(col!==null){ g.fillStyle=hx(c); g.fillRect(0,0,W,H); }
  switch(fab){
    case 'denim': {
      for(let i=-H;i<W;i+=2.5){ g.strokeStyle=`rgba(255,255,255,${.05+Math.random()*.07})`; g.lineWidth=1; g.beginPath(); g.moveTo(i,0); g.lineTo(i+H*.55,H); g.stroke(); }
      speckle(g,W,H,W*H/10,.16,true,1); speckle(g,W,H,W*H/12,.14,false,1);
      for(let i=0;i<5;i++){ const gr=g.createRadialGradient(Math.random()*W,Math.random()*H,2,Math.random()*W,Math.random()*H,W*.4); gr.addColorStop(0,'rgba(255,255,255,.08)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
      break; }
    case 'flannel': {
      const dk=shade(c,.32), lt=mixHex(c,0xf0e6d0,.55), s=Math.max(16,W/8);
      g.globalAlpha=.55; g.fillStyle=dk; for(let x=0;x<W;x+=s) g.fillRect(x,0,s*.38,H); for(let y=0;y<H;y+=s) g.fillRect(0,y,W,s*.38);
      g.globalAlpha=.5; g.fillStyle=lt; for(let x=s*.6;x<W;x+=s) g.fillRect(x,0,1.5,H); for(let y=s*.6;y<H;y+=s) g.fillRect(0,y,W,1.5);
      g.globalAlpha=1; speckle(g,W,H,W*H/8,.12,true,1); speckle(g,W,H,W*H/10,.12,false,1); break; }
    case 'fleece': {
      for(let i=0;i<W*H/40;i++){ g.fillStyle=Math.random()<.5?`rgba(255,255,255,${Math.random()*.08})`:`rgba(0,0,0,${Math.random()*.1})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,2+Math.random()*5,2+Math.random()*4,Math.random()*3,0,7); g.fill(); }
      speckle(g,W,H,W*H/18,.18,true,2); break; }
    case 'corduroy': {
      for(let x=0;x<W;x+=4){ g.fillStyle='rgba(0,0,0,.28)'; g.fillRect(x,0,1.4,H); g.fillStyle='rgba(255,255,255,.1)'; g.fillRect(x+2.2,0,1,H); }
      speckle(g,W,H,W*H/14,.1,false,1); break; }
    case 'nylon': {
      const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,'rgba(255,255,255,.16)'); gr.addColorStop(.35,'rgba(255,255,255,0)'); gr.addColorStop(.6,'rgba(255,255,255,.12)'); gr.addColorStop(1,'rgba(0,0,0,.1)'); g.fillStyle=gr; g.fillRect(0,0,W,H);
      g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=1; g.setLineDash([3,2]); const s=Math.max(14,W/6); for(let y=s/2;y<H;y+=s){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }
      g.setLineDash([]); for(let y=s/2;y<H;y+=s){ g.fillStyle='rgba(255,255,255,.1)'; g.fillRect(0,y-s*.35,W,s*.2); } break; }
    case 'fur': {
      for(let i=0;i<W*H/2.5;i++){ const x=Math.random()*W, y=Math.random()*H, l=3+Math.random()*6, a=Math.PI/2+(Math.random()-.5)*.9; const k=.7+Math.random()*.6;
        g.strokeStyle=shade(c,k); g.globalAlpha=.55; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); g.stroke(); }
      g.globalAlpha=1; break; }
    case 'leather': {
      for(let i=0;i<W*H/6;i++){ g.fillStyle=`rgba(0,0,0,${Math.random()*.12})`; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,.6+Math.random()*1.2,0,7); g.fill(); }
      g.strokeStyle='rgba(0,0,0,.25)'; g.lineWidth=1; for(let i=0;i<6;i++){ let x=Math.random()*W, y=Math.random()*H; g.beginPath(); g.moveTo(x,y); for(let k=0;k<5;k++){ x+=(Math.random()-.5)*14; y+=Math.random()*10; g.lineTo(x,y); } g.stroke(); }
      const gr=g.createLinearGradient(0,0,W,0); gr.addColorStop(.2,'rgba(255,255,255,0)'); gr.addColorStop(.45,'rgba(255,240,220,.14)'); gr.addColorStop(.7,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); break; }
    case 'silk': {
      for(let i=0;i<4;i++){ const gr=g.createLinearGradient(0,0,W,H*.6); const o=Math.random()*.6; gr.addColorStop(o,'rgba(255,255,255,0)'); gr.addColorStop(o+.12,'rgba(255,255,255,.22)'); gr.addColorStop(o+.25,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
      speckle(g,W,H,W*H/30,.05,false,1); break; }
    case 'knit': {
      const cw=5; for(let x=0;x<W;x+=cw) for(let y=0;y<H;y+=4){ g.strokeStyle='rgba(0,0,0,.25)'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+cw/2,y+3); g.lineTo(x+cw,y); g.stroke(); g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(x+1,y+1,1,2); }
      break; }
    case 'twill': {
      for(let i=-H;i<W;i+=3){ g.strokeStyle=`rgba(0,0,0,${.05+Math.random()*.05})`; g.lineWidth=1; g.beginPath(); g.moveTo(i,0); g.lineTo(i+H*.4,H); g.stroke(); }
      speckle(g,W,H,W*H/14,.1,false,1); break; }
    case 'camo': {
      const cols=['#4d5a3a','#6b6a44','#2f3526','#7a6a4a'];
      for(let i=0;i<W*H/90;i++){ g.fillStyle=cols[i%4]; g.beginPath(); const x=Math.random()*W, y=Math.random()*H; for(let k=0;k<7;k++){ const a=k/7*Math.PI*2, r=6+Math.random()*9; g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.7); } g.fill(); }
      speckle(g,W,H,W*H/12,.12,false,1); break; }
    default: { // cotton
      for(let y=0;y<H;y+=2){ g.fillStyle=`rgba(0,0,0,${.02+Math.random()*.03})`; g.fillRect(0,y,W,1); }
      speckle(g,W,H,W*H/12,.1,false,1); speckle(g,W,H,W*H/20,.08,true,1); }
  }
  g.restore();
}
// soft wrinkles so clothes don't look painted on
function folds(g,W,H,n=10,a=.12){ for(let i=0;i<n;i++){ const x=Math.random()*W, y=Math.random()*H, l=10+Math.random()*30, an=(Math.random()-.5)*1.2+Math.PI/2;
  const gr=g.createLinearGradient(x-4,y,x+4,y); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(.5,`rgba(0,0,0,${a})`); gr.addColorStop(1,'rgba(255,255,255,0)');
  g.save(); g.translate(x,y); g.rotate(an); g.fillStyle=gr; g.fillRect(-l/2,-3,l,6); g.restore(); } }
// the stretched serif SDF logo
function drawSDF(g,cx,cy,h,col,stretch=1.5){ g.save(); g.fillStyle=col; g.textAlign='center'; g.textBaseline='middle'; g.font=`700 ${Math.round(h/stretch)}px Tinos,"Times New Roman",serif`; g.translate(cx,cy); g.scale(1,stretch); g.fillText('SDF',0,0); g.restore(); }
function stitchRect(g,x,y,w,h,col='rgba(240,230,210,.55)'){ g.save(); g.strokeStyle=col; g.lineWidth=1; g.setLineDash([2.5,2]); g.strokeRect(x,y,w,h); g.restore(); }

// square fabric texture (sleeves, legs, bags)
function fabTex(fab,col,clean){ return ctex(`fab|${fab}|${col}|${clean?1:0}`,128,128,(g,W,H)=>{ drawFabric(g,0,0,W,H,fab,col); folds(g,W,H,6,.1); if(!clean) speckle(g,W,H,120,.12,false,2); },true); }

// ---------- materials cache
const _tm={};
function texMat(key,tex,o={}){ if(_tm[key]) return _tm[key]; const m=o.phong?new THREE.MeshPhongMaterial({map:tex,shininess:o.phong,specular:0x2a2a2a,side:THREE.DoubleSide,transparent:!!o.alpha,alphaTest:o.alpha?.5:0}):new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide,transparent:!!o.alpha,alphaTest:o.alpha?.5:0}); return _tm[key]=m; }
const SHINY={leather:40,nylon:55,silk:70};
function pieceMat(key,tex,fab){ return texMat('piece|'+key,tex,{phong:SHINY[fab]}); }
const skinMat=c=>MC(c);

// ---------- faces (painted on the head sphere : front of the face is at u=.25)
const EYES=['#4a2e1a','#3a2412','#5a3a1e','#2c4a6e','#3f5f3a','#6b4a2a'];
function faceTex(o){
  const key=['face',o.skin,o.hair,o.hairStyle,o.eye,o.beard,o.female?1:0,o.age||0].join('|');
  return ctex(key,256,128,(g,W,H)=>{
    const hairC=o.hair??0x2a1d14, fx=64;
    g.fillStyle=hx(o.skin); g.fillRect(0,0,W,H);
    speckle(g,W,H,2200,.05,false,1.5); speckle(g,W,H,900,.04,true,1.5);
    for(let x=0;x<W;x++){ const d=Math.abs((((x/W-.25)%1)+1.5)%1-.5)*2; g.fillStyle=`rgba(50,25,15,${d*.2})`; g.fillRect(x,0,1,H); }
    let gr=g.createLinearGradient(0,H*.68,0,H); gr.addColorStop(0,'rgba(50,25,15,0)'); gr.addColorStop(1,'rgba(50,25,15,.38)'); g.fillStyle=gr; g.fillRect(0,H*.68,W,H*.32);
    // cheeks + forehead light
    for(const s of[-1,1]){ gr=g.createRadialGradient(fx+s*20,76,1,fx+s*20,76,12); gr.addColorStop(0,o.female?'rgba(200,80,70,.16)':'rgba(170,70,60,.1)'); gr.addColorStop(1,'rgba(200,80,70,0)'); g.fillStyle=gr; g.fillRect(fx+s*20-12,64,24,24); }
    gr=g.createRadialGradient(fx,40,2,fx,40,26); gr.addColorStop(0,'rgba(255,240,220,.12)'); gr.addColorStop(1,'rgba(255,240,220,0)'); g.fillStyle=gr; g.fillRect(fx-26,14,52,52);
    // eyes
    for(const s of[-1,1]){ const ex=fx+s*14.5, ey=61;
      gr=g.createRadialGradient(ex,ey-1,1,ex,ey-1,11); gr.addColorStop(0,'rgba(60,30,20,.3)'); gr.addColorStop(1,'rgba(60,30,20,0)'); g.fillStyle=gr; g.fillRect(ex-12,ey-12,24,24);
      g.fillStyle='#e6ded2'; g.beginPath(); g.ellipse(ex,ey,6.2,2.7,0,0,7); g.fill();
      g.save(); g.beginPath(); g.ellipse(ex,ey,6.2,2.7,0,0,7); g.clip();
      g.fillStyle=o.eye||'#4a2e1a'; g.beginPath(); g.arc(ex+s*.4,ey+.2,2.7,0,7); g.fill(); g.fillStyle='#0d0a08'; g.beginPath(); g.arc(ex+s*.4,ey+.2,1.2,0,7); g.fill();
      g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(ex-7,ey-3,14,1.4); g.restore();
      g.fillStyle='rgba(255,255,255,.85)'; g.fillRect(ex+s*.4-1.5,ey-1.4,1,1);
      g.strokeStyle='rgba(25,12,8,.95)'; g.lineWidth=o.female?1.7:1.2; g.beginPath(); g.ellipse(ex,ey+.4,6.6,3.1,0,Math.PI*1.04,Math.PI*1.96); g.stroke();
      g.strokeStyle='rgba(70,35,25,.32)'; g.lineWidth=1; g.beginPath(); g.ellipse(ex,ey+.2,6.4,3.2,0,Math.PI*.12,Math.PI*.88); g.stroke();
      g.strokeStyle='rgba(70,35,25,.25)'; g.beginPath(); g.ellipse(ex,ey-2.2,6.4,2.2,0,Math.PI*1.1,Math.PI*1.9); g.stroke();
      // brow
      const bc=hairC===0xe8e2d6?0x8a847a:hairC; g.strokeStyle=hx(bc); g.lineCap='round'; g.lineWidth=o.female?1.7:2.6; g.globalAlpha=.9;
      g.beginPath(); g.moveTo(fx+s*6.5,55.5); g.quadraticCurveTo(fx+s*14,o.gang?54.5:51.2,fx+s*22,54.5); g.stroke(); g.globalAlpha=1; }
    // nose
    g.strokeStyle='rgba(80,40,25,.28)'; g.lineWidth=2; g.beginPath(); g.moveTo(fx-3.2,60); g.quadraticCurveTo(fx-4,68,fx-5,73); g.stroke();
    g.strokeStyle='rgba(255,235,215,.16)'; g.beginPath(); g.moveTo(fx+1,60); g.lineTo(fx+1.4,71); g.stroke();
    g.fillStyle='rgba(60,25,15,.55)'; for(const s of[-1,1]){ g.beginPath(); g.ellipse(fx+s*2.8,75,1.5,.9,0,0,7); g.fill(); }
    g.strokeStyle='rgba(80,40,25,.3)'; g.lineWidth=1; g.beginPath(); g.arc(fx,72.5,5,Math.PI*.15,Math.PI*.85); g.stroke();
    // mouth
    const lip=mixHex(o.skin,o.female?0xa83a4a:0x8a4a40,o.female?.55:.38);
    g.fillStyle=lip; g.beginPath(); g.moveTo(fx-8,83.5); g.quadraticCurveTo(fx-3,81.6,fx,82.6); g.quadraticCurveTo(fx+3,81.6,fx+8,83.5); g.quadraticCurveTo(fx,84.8,fx-8,83.5); g.fill();
    g.fillStyle=mixHex(lip,0xffffff,.08); g.beginPath(); g.ellipse(fx,85.6,6.4,2,0,0,7); g.fill();
    g.strokeStyle='rgba(40,15,10,.75)'; g.lineWidth=1; g.beginPath(); g.moveTo(fx-8,83.8); g.quadraticCurveTo(fx,84.9,fx+8,83.8); g.stroke();
    g.fillStyle='rgba(60,25,15,.14)'; g.beginPath(); g.ellipse(fx,90,6,2,0,0,7); g.fill();
    // jaw shadow
    g.strokeStyle='rgba(60,30,20,.16)'; g.lineWidth=3; g.beginPath(); g.ellipse(fx,80,25,18,0,Math.PI*.15,Math.PI*.85); g.stroke();
    if(o.age>1){ g.strokeStyle='rgba(70,35,25,.25)'; g.lineWidth=1; for(const s of[-1,1]){ g.beginPath(); g.moveTo(fx+s*7,76); g.quadraticCurveTo(fx+s*10,81,fx+s*9,86); g.stroke(); } g.beginPath(); g.moveTo(fx-9,47); g.lineTo(fx+9,47); g.stroke(); }
    // beard
    if(!o.female&&o.beard){ const bc=hx(hairC);
      for(let i=0;i<(o.beard==='full'?2600:1100);i++){ const x=fx+(Math.random()-.5)*58, y=66+Math.random()*34; const dx=(x-fx)/29, dy=(y-90)/16;
        if(dx*dx+dy*dy>1&&y>74) continue; if(y<74&&Math.abs(x-fx)<22) continue; if(Math.abs(x-fx)<10&&y>80.5&&y<88.5) continue; if(o.beard!=='full'&&y<77&&Math.abs(x-fx)>6) continue;
        g.fillStyle=bc; g.globalAlpha=o.beard==='full'?.55:.22; g.fillRect(x,y,1.2,1.6); }
      g.globalAlpha=1; if(o.beard!=='stubble'){ g.fillStyle=bc; g.globalAlpha=.7; g.beginPath(); g.ellipse(fx,80,8.5,1.8,0,0,7); g.fill(); g.globalAlpha=1; } }
    // hair painted on the skull
    if(o.hairStyle!=='bald'){
      const long=o.hairStyle==='long'||o.hairStyle==='bun'||o.hairStyle==='afro';
      const hy=x=>{ const d=Math.abs((((x/W-.25)%1)+1.5)%1-.5)*2; return (o.hairStyle==='mohawk'?16:26)+(long?60:50)*Math.pow(d,1.35)-(d<.18&&o.female?2:0); };
      g.fillStyle=hx(hairC); g.beginPath(); g.moveTo(0,0); for(let x=0;x<=W;x+=2) g.lineTo(x,hy(x)); g.lineTo(W,0); g.closePath(); g.fill();
      if(o.hairStyle==='mohawk'){ g.fillStyle=hx(o.skin); g.globalAlpha=.85; for(let x=0;x<=W;x+=2){ const d=Math.abs((((x/W-.25)%1)+1.5)%1-.5)*2; if(d>.25&&d<.75) g.fillRect(x,0,2,hy(x)); } g.globalAlpha=1; speckle(g,W,30,300,.2,false); }
      for(let i=0;i<1600;i++){ const x=Math.random()*W, y=Math.random()*hy(x); g.strokeStyle=Math.random()<.5?'rgba(0,0,0,.22)':'rgba(255,255,255,.1)'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y+3+Math.random()*5); g.stroke(); }
      for(let x=0;x<W;x+=1.5){ const y=hy(x); g.strokeStyle=hx(hairC); g.globalAlpha=.5; g.beginPath(); g.moveTo(x,y-2); g.lineTo(x+(Math.random()-.5)*2,y+Math.random()*3); g.stroke(); } g.globalAlpha=1;
      if(!o.female&&!long){ g.fillStyle=hx(hairC); for(const ex of [0,W-4,124]) g.fillRect(ex,hy(ex),4,10); }
    } else { speckle(g,W,40,500,.08,false,1); gr=g.createLinearGradient(0,0,0,30); gr.addColorStop(0,'rgba(255,255,255,.14)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,30); }
  });
}
function hairTex(c,style){ return ctex(`hair|${c}|${style}`,128,64,(g,W,H)=>{ g.fillStyle=hx(c); g.fillRect(0,0,W,H);
  if(style==='afro'){ for(let i=0;i<900;i++){ g.strokeStyle=Math.random()<.5?'rgba(0,0,0,.3)':'rgba(255,255,255,.1)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random()*2,0,5); g.stroke(); } }
  else for(let i=0;i<1400;i++){ const x=Math.random()*W, y=Math.random()*H; g.strokeStyle=Math.random()<.55?'rgba(0,0,0,.25)':'rgba(255,255,255,.12)'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*2,y+5+Math.random()*9); g.stroke(); } },true); }

// ---------- everyday clothes (torso uses a lathe : u wraps around with the front at u=.5, v goes up)
function shirtTex(o){
  const t=o.top||'tee', c=mute(o.shirt), key=['shirt',t,c,o.inner??'',o.print??''].join('|');
  return ctex(key,256,128,(g,W,H)=>{
    const fab=t==='plaid'?'flannel':t==='camo'?'camo':t==='jacket'?(o.jfab||'twill'):(t==='hoodie'||t==='track')?'fleece':'cotton';
    drawFabric(g,0,0,W,H,fab,c); folds(g,W,H,14,.14);
    const cx=W/2;
    if(t==='jacket'){ const ic=mute(o.inner??0x2b2b2b); drawFabric(g,cx-15,0,30,H,'cotton',ic); g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(cx-16,0,3,H); g.fillRect(cx+13,0,3,H);
      g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,0,W,7); for(let y=4;y<H;y+=3){ g.fillStyle='rgba(190,190,190,.5)'; g.fillRect(cx+13.5,y,2,1.2); } stitchRect(g,cx-60,H*.5,26,18,'rgba(0,0,0,.3)'); stitchRect(g,cx+34,H*.5,26,18,'rgba(0,0,0,.3)'); }
    else if(t==='track'){ g.fillStyle='rgba(255,255,255,.75)'; g.fillRect(W*.25-3,0,2,H); g.fillRect(W*.25+1,0,2,H); g.fillRect(W*.75-3,0,2,H); g.fillRect(W*.75+1,0,2,H); g.fillStyle='rgba(30,30,30,.6)'; g.fillRect(cx-1,0,2,H); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,0,W,6); }
    else if(t==='polo'){ g.fillStyle=shade(c,.8); g.fillRect(cx-5,0,10,30); g.fillStyle='#ddd'; g.beginPath(); g.arc(cx,10,1.6,0,7); g.arc(cx,20,1.6,0,7); g.fill(); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,0,W,6); }
    else if(t==='hoodie'){ g.fillStyle='rgba(0,0,0,.12)'; g.beginPath(); g.moveTo(cx-30,H*.68); g.lineTo(cx+30,H*.68); g.lineTo(cx+36,H-8); g.lineTo(cx-36,H-8); g.fill(); stitchRect(g,cx-33,H*.68,66,H*.32-8,'rgba(0,0,0,.25)'); }
    else { // tee / long / tank : crew neck + maybe a print
      g.strokeStyle='rgba(0,0,0,.28)'; g.lineWidth=3; g.beginPath(); g.ellipse(cx,0,18,8,0,0,Math.PI); g.stroke();
      if(o.print===1){ g.fillStyle=inkFor(c); g.globalAlpha=.55; g.fillRect(cx-22,H*.28,44,5); g.fillRect(cx-16,H*.28+9,32,3); g.globalAlpha=1; }
      if(o.print===2){ g.strokeStyle=inkFor(c); g.globalAlpha=.5; g.lineWidth=3; g.beginPath(); g.arc(cx,H*.4,14,0,7); g.stroke(); g.globalAlpha=1; }
      if(o.print===3){ g.fillStyle=shade(c,.75); for(let y=8;y<H;y+=12) g.fillRect(0,y,W,5); } }
    g.fillStyle='rgba(0,0,0,.2)'; g.fillRect(0,H-5,W,5);
    g.fillStyle='rgba(0,0,0,.14)'; g.fillRect(W*.25-1,0,1.5,H); g.fillRect(W*.75-1,0,1.5,H);
    for(let i=0;i<3;i++){ g.fillStyle=`rgba(70,55,30,${Math.random()*.12})`; g.beginPath(); g.ellipse(Math.random()*W,H*.4+Math.random()*H*.5,4+Math.random()*8,3+Math.random()*5,0,0,7); g.fill(); }
  });
}
function sleeveFab(o){ const t=o.top||'tee'; return t==='plaid'?'flannel':t==='camo'?'camo':t==='jacket'?(o.jfab||'twill'):(t==='hoodie'||t==='track')?'fleece':'cotton'; }
function sleeveTex(o){ const t=o.top||'tee', c=mute(o.shirt); return ctex(`sleeve|${t}|${c}`,128,128,(g,W,H)=>{ drawFabric(g,0,0,W,H,sleeveFab(o),c); folds(g,W,H,8,.14);
  if(t==='track'){ g.fillStyle='rgba(255,255,255,.75)'; g.fillRect(W*.75-3,0,2,H); g.fillRect(W*.75+1,0,2,H); } g.fillStyle='rgba(0,0,0,.2)'; g.fillRect(0,H-4,W,4); },true); }
function pantsTex(o){ const t=o.bottom||'jeans', c=t==='jeans'?(o.pants??0x34495e):mute(o.pants); return ctex(`pants|${t}|${c}`,128,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,t==='jeans'||t==='jorts'?'denim':t==='track'?'fleece':'twill',c); folds(g,W,H,10,.16);
  if(t==='jeans'||t==='jorts'){ g.strokeStyle='rgba(214,150,60,.6)'; g.lineWidth=1; g.setLineDash([2,2]); for(const u of [.25,.75]){ g.beginPath(); g.moveTo(W*u-2,0); g.lineTo(W*u-2,H); g.stroke(); g.beginPath(); g.moveTo(W*u+2,0); g.lineTo(W*u+2,H); g.stroke(); } g.setLineDash([]);
    const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,255,255,.1)'); gr.addColorStop(.4,'rgba(255,255,255,0)'); gr.addColorStop(1,'rgba(0,0,0,.15)'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
  if(t==='track'){ g.fillStyle='rgba(255,255,255,.8)'; for(const u of [.25,.75]){ g.fillRect(W*u-3,0,2,H); g.fillRect(W*u+1,0,2,H); } }
  if(t==='cargo'){ for(const u of [.25,.75]){ g.fillStyle='rgba(0,0,0,.14)'; g.fillRect(W*u-12,H*.35,24,26); stitchRect(g,W*u-12,H*.35,24,26,'rgba(0,0,0,.35)'); } }
  speckle(g,W,H,200,.14,false,2); },true); }

// ---------- SDF pieces : clean fabric + the SDF mark, so they read as the nice thing on a person
function tuqueTex(p,part){ const f=p.fab[0], c=FABRICS[f].c; return ctex(`tuque|${f}|${part}`,256,part==='cuff'?48:128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,f,c); drawFabric(g,0,0,W,H,'knit',null); // knit drawn with a transparent base : redraw the rib only
  if(part==='cuff'){ g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(0,0,W,3); g.fillRect(0,H-3,W,3);
    g.shadowColor='rgba(0,0,0,.45)'; g.shadowOffsetY=1; drawSDF(g,W/2,H*.53,H*.68,inkFor(c),1.5); g.shadowColor='transparent'; } }); }
function balaTex(p){ const f=p.fab[0], c=FABRICS[f].c; return ctex(`bala|${f}`,256,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,f,c); g.globalAlpha=.6; drawFabric(g,0,0,W,H,'knit',null); g.globalAlpha=1;
  drawSDF(g,64,38,13,inkFor(c),1.5);
  g.fillStyle=shade(c,.7); g.beginPath(); g.ellipse(64,61,30,12,0,0,7); g.fill();
  g.clearRect(0,0,0,0); g.save(); g.globalCompositeOperation='destination-out'; g.beginPath(); g.ellipse(64,61,27,9.5,0,0,7); g.fill(); g.restore(); }); }
function hoodieTex(p){ const [a,b]=[p.fab[0],p.fab[1]||p.fab[0]], ca=FABRICS[a].c, cb=FABRICS[b].c; return ctex(`hoodie|${a}|${b}|${p.no}`,256,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,a,ca); folds(g,W,H,10,.12); const cx=W/2;
  // kangaroo pocket in the 2nd fabric
  g.save(); g.beginPath(); g.moveTo(cx-30,H*.64); g.lineTo(cx+30,H*.64); g.lineTo(cx+38,H-9); g.lineTo(cx-38,H-9); g.closePath(); g.clip(); drawFabric(g,cx-40,H*.6,80,H*.4,b,cb); g.restore();
  g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(cx-30,H*.64); g.lineTo(cx+30,H*.64); g.lineTo(cx+38,H-9); g.lineTo(cx-38,H-9); g.closePath(); g.stroke();
  drawSDF(g,cx,H*.38,30,inkFor(ca),1.5);
  g.fillStyle=shade(ca,.75); g.fillRect(0,H-8,W,8); for(let x=0;x<W;x+=3){ g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(x,H-8,1,8); }
  g.fillStyle='rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(cx,0,22,10,0,0,Math.PI); g.fill(); }); }
function shortsTex(p,left){ const [a,b]=[p.fab[0],p.fab[1]||p.fab[0]], ca=FABRICS[a].c; return ctex(`shorts|${a}|${b}|${left?1:0}`,128,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,a,ca); folds(g,W,H,6,.12); drawFabric(g,0,H-10,W,10,b,FABRICS[b].c); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,H-11,W,1.5);
  if(left) drawSDF(g,W*.5,H*.66,18,inkFor(ca),1.5); }); }
function toteTex(p){ const [a,b]=[p.fab[0],p.fab[1]||p.fab[0]], ca=FABRICS[a].c; return ctex(`tote|${a}|${b}|${p.no}`,128,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,a,ca); drawFabric(g,0,H*.82,W,H*.18,b,FABRICS[b].c); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,H*.82-1,W,1.5);
  drawSDF(g,W/2,H*.42,44,inkFor(ca),1.5); g.fillStyle=inkFor(ca); g.font='700 9px "Courier New",monospace'; g.textAlign='center'; g.fillText('N°'+String(p.no||1).padStart(3,'0'),W/2,H*.7);
  stitchRect(g,4,4,W-8,H-8,lumOf(ca)>.45?'rgba(40,30,20,.45)':'rgba(240,230,210,.5)'); }); }

// ---------- city grime
function grimeOverlay(g,W,H,amt=1,ppu=10){
  for(let i=0;i<W*H/40*amt;i++){ g.fillStyle=`rgba(30,25,15,${Math.random()*.1})`; g.fillRect(Math.random()*W,Math.random()*H,2,2); }
  for(let i=0;i<Math.ceil(W/ppu*.8*amt);i++){ const x=Math.random()*W, w=2+Math.random()*ppu*.5, l=H*(.2+Math.random()*.7); const gr=g.createLinearGradient(0,0,0,l); gr.addColorStop(0,'rgba(40,35,25,.28)'); gr.addColorStop(1,'rgba(40,35,25,0)'); g.fillStyle=gr; g.fillRect(x,0,w,l); }
  for(let i=0;i<Math.ceil(W/ppu*.25*amt);i++){ g.fillStyle=`rgba(${Math.random()<.5?'235,225,205':'60,50,40'},${.12+Math.random()*.15})`; g.beginPath(); const x=Math.random()*W, y=Math.random()*H; for(let k=0;k<8;k++){ const a=k/8*Math.PI*2, r=ppu*(.2+Math.random()*.5); g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.7); } g.fill(); }
  g.strokeStyle='rgba(20,15,10,.35)'; g.lineWidth=1; for(let i=0;i<Math.ceil(W/ppu*.2*amt);i++){ let x=Math.random()*W, y=Math.random()*H; g.beginPath(); g.moveTo(x,y); for(let k=0;k<6;k++){ x+=(Math.random()-.5)*ppu*.6; y+=Math.random()*ppu*.5; g.lineTo(x,y); } g.stroke(); }
  const gr=g.createLinearGradient(0,H*.82,0,H); gr.addColorStop(0,'rgba(35,28,18,0)'); gr.addColorStop(1,`rgba(35,28,18,${.35*Math.min(1,amt)})`); g.fillStyle=gr; g.fillRect(0,H*.82,W,H*.18);
}
const TAGS=['BS','RAT','KING','FX BCH','404','NO WAY','DUKE','ZERO','808','LOL','MOTEL','4EVA','OK?','RIP','TOXIK','VEX','NOPE','EAT'];
const SPRAY=['#c8302a','#2a62c8','#e8b62a','#38a040','#d052c0','#141414','#ece6da','#e86a20'];
function drawGraffiti(g,x,y,w,h){
  const word=pick(TAGS), c=pick(SPRAY), c2=pick(SPRAY);
  g.save(); g.translate(x+w/2,y+h/2); g.rotate((Math.random()-.5)*.25);
  const size=fitFont(g,word,w*.95,Math.round(h*.8),'"Arial Black",Impact,sans-serif'); g.font=`italic 900 ${size}px "Arial Black",Impact,sans-serif`; g.textAlign='center'; g.textBaseline='middle';
  g.lineJoin='round'; g.lineWidth=Math.max(2,size*.14); g.strokeStyle=c2; g.globalAlpha=.85; g.strokeText(word,0,0); g.fillStyle=c; g.fillText(word,0,0);
  g.fillStyle=c; for(let i=0;i<5;i++){ const dx=(Math.random()-.5)*w*.8; g.fillRect(dx,size*.3,1.5,size*(.2+Math.random()*.6)); }
  g.restore(); g.globalAlpha=1;
  if(Math.random()<.5){ g.strokeStyle=pick(SPRAY); g.globalAlpha=.7; g.lineWidth=2; g.beginPath(); let px=x+Math.random()*w, py=y+h*.8; g.moveTo(px,py); for(let k=0;k<8;k++){ px+=(Math.random()-.3)*w*.15; py+=(Math.random()-.5)*h*.3; g.lineTo(px,py); } g.stroke(); g.globalAlpha=1; }
}
function grassTex(){ return ctex('grass',256,256,(g,W,H)=>{ g.fillStyle='#5f5f36'; g.fillRect(0,0,W,H);
  for(let i=0;i<70;i++){ g.fillStyle=pick(['rgba(130,110,60,.45)','rgba(70,80,40,.45)','rgba(95,78,55,.5)','rgba(140,125,80,.35)']); g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,8+Math.random()*30,6+Math.random()*20,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<5000;i++){ const x=Math.random()*W, y=Math.random()*H; g.strokeStyle=pick(['rgba(160,140,80,.5)','rgba(60,70,35,.5)','rgba(110,100,55,.5)']); g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y-2-Math.random()*4); g.stroke(); }
},true); }
function asphaltTex(lines){ return ctex('asph|'+lines,128,lines?512:128,(g,W,H)=>{ g.fillStyle='#3c3b3e'; g.fillRect(0,0,W,H);
  speckle(g,W,H,W*H/3,.18,true,1.5); speckle(g,W,H,W*H/3,.25,false,1.5);
  for(let i=0;i<3;i++){ g.fillStyle=`rgba(${Math.random()<.5?'20,20,22':'80,78,74'},.35)`; g.fillRect(Math.random()*W*.7,Math.random()*H*.8,8+Math.random()*W*.4,10+Math.random()*30); }
  for(let i=0;i<4;i++){ g.fillStyle='rgba(10,10,12,.35)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,3+Math.random()*9,2+Math.random()*6,Math.random()*3,0,7); g.fill(); }
  g.strokeStyle='rgba(15,15,15,.6)'; g.lineWidth=1; for(let i=0;i<6;i++){ let x=Math.random()*W, y=Math.random()*H; g.beginPath(); g.moveTo(x,y); for(let k=0;k<7;k++){ x+=(Math.random()-.5)*12; y+=(Math.random()-.5)*14; g.lineTo(x,y); } g.stroke(); }
  if(lines){ for(let y=8;y<H*.5;y+=4){ if(Math.random()<.8){ g.fillStyle=`rgba(190,160,60,${.45+Math.random()*.3})`; g.fillRect(W/2-2,y,4,4); } }
    for(let y=0;y<H;y+=3){ if(Math.random()<.7){ g.fillStyle=`rgba(200,195,180,${.3+Math.random()*.3})`; g.fillRect(3,y,2,3); g.fillRect(W-5,y,2,3); } } }
},true); }
function concreteTex(){ return ctex('concrete',128,128,(g,W,H)=>{ g.fillStyle='#8b8780'; g.fillRect(0,0,W,H);
  speckle(g,W,H,3000,.15,false,1.5); speckle(g,W,H,1500,.12,true,1.5);
  for(let i=0;i<6;i++){ g.fillStyle=`rgba(40,35,25,${.1+Math.random()*.15})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,3+Math.random()*10,2+Math.random()*7,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<12;i++){ g.fillStyle='rgba(30,30,30,.4)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random(),0,7); g.fill(); }
  g.strokeStyle='rgba(45,40,35,.5)'; g.lineWidth=1.5; for(let i=0;i<=2;i++){ g.beginPath(); g.moveTo(i*64,0); g.lineTo(i*64,H); g.stroke(); g.beginPath(); g.moveTo(0,i*64); g.lineTo(W,i*64); g.stroke(); }
  g.strokeStyle='rgba(30,28,25,.45)'; g.lineWidth=1; for(let i=0;i<3;i++){ let x=Math.random()*W, y=Math.random()*H; g.beginPath(); g.moveTo(x,y); for(let k=0;k<6;k++){ x+=(Math.random()-.5)*16; y+=(Math.random()-.5)*16; g.lineTo(x,y); } g.stroke(); }
},true); }
function chainTex(){ return ctex('chain',64,64,(g,W,H)=>{ g.clearRect(0,0,W,H); g.strokeStyle='rgba(170,172,170,.95)'; g.lineWidth=1.6; for(let i=-W;i<W*2;i+=10){ g.beginPath(); g.moveTo(i,0); g.lineTo(i+H,H); g.stroke(); g.beginPath(); g.moveTo(i+H,0); g.lineTo(i,H); g.stroke(); } },true); }

// ----- 02_world.js
// ===================== 02 WORLD : Fixe Beach (one small poor neighbourhood + the beach street) : grimy version
const RW=12;                         // road width
const VX=[-110,-30,50], OCEAN_X=100; // north-south streets
const HZ=[-75,0,75];                 // east-west streets
const WORLD={x0:-138,x1:158,z0:-104,z1:104};
const solids=[];   // AABB {x0,x1,z0,z1,h}
const pillars=[];  // circles {x,z,r}
const POI={};      // named places (door points)
const DUMPSTERS=[];
const DOORS=[];    // every door point (nothing gets dumped in front of a door)
function solid(x0,z0,x1,z1,h=10){ const s={x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),h}; solids.push(s); return s; }
const hexs=c=>'#'+c.toString(16).padStart(6,'0');
const FACE={s:{nx:0,nz:1,ry:0},n:{nx:0,nz:-1,ry:Math.PI},e:{nx:1,nz:0,ry:Math.PI/2},w:{nx:-1,nz:0,ry:-Math.PI/2}};
const XS=[...VX,OCEAN_X];
// where things are NOT allowed : roads, sidewalk walking lines, doors, walls
function onRoad(x,z,m=0){ for(const vx of XS) if(Math.abs(x-vx)<RW/2+m&&z>WORLD.z0-5&&z<WORLD.z1+5) return true; for(const hz of HZ) if(Math.abs(z-hz)<RW/2+m&&x<OCEAN_X) return true; return false; }
function railDist(x,z){ let d=1e9; for(const vx of VX) for(const s of[-1,1]) d=Math.min(d,Math.abs(x-(vx+s*7.6))); d=Math.min(d,Math.abs(x-(OCEAN_X-7.6)),Math.abs(x-(OCEAN_X+RW/2+3)));
  if(x<92.4) for(const hz of HZ) for(const s of[-1,1]) d=Math.min(d,Math.abs(z-(hz+s*7.6))); return d; }
function inSolid(x,z,m=0){ for(const s of solids) if(x>s.x0-m&&x<s.x1+m&&z>s.z0-m&&z<s.z1+m) return true; return false; }
function freeSpot(x,z,r=.5,{rail=1.1,door=2.6,road=.3}={}){
  if(onRoad(x,z,road)) return false; if(rail&&railDist(x,z)<rail+r) return false; if(inSolid(x,z,r)) return false;
  for(const p of pillars) if(Math.hypot(x-p.x,z-p.z)<p.r+r+.2) return false; for(const d of DOORS) if(Math.hypot(x-d.x,z-d.z)<door) return false; return true; }

// ---------- ground, roads, blocks
{ const t=grassTex().clone(); t.needsUpdate=true; t.repeat.set(60,60); flat(1200,1200,TM({map:t}),0,-.02,0); }
function texPlane(w,d,tex,rx,rz,x,y,z,o={}){ const t=tex.clone(); t.needsUpdate=true; t.repeat.set(rx,rz); const m=flat(w,d,TM({map:t,...o}),x,y,z); return m; }
function road(x0,z0,x1,z1,vertical){
  const w=x1-x0, d=z1-z0, len=vertical?d:w;
  const t=asphaltTex(true).clone(); t.needsUpdate=true; t.repeat.set(1,len/24);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(vertical?w:d,vertical?d:w),TM({map:t}));
  m.rotation.x=-Math.PI/2; if(!vertical) m.rotation.z=Math.PI/2; m.position.set((x0+x1)/2,.02,(z0+z1)/2); m.receiveShadow=true; scene.add(m);
}
for(const x of VX) road(x-RW/2,WORLD.z0,x+RW/2,WORLD.z1,true);
road(OCEAN_X-RW/2,WORLD.z0,OCEAN_X+RW/2,WORLD.z1,true);
for(const z of HZ) road(WORLD.x0,z-RW/2,OCEAN_X-RW/2,z+RW/2,false);
for(const x of XS) for(const z of HZ){ const m=texPlane(RW,RW,asphaltTex(false),1.5,1.5,x,.03,z); m.renderOrder=1; }
// worn zebra crossings
const zebra=canvasTex(128,32,(g,W,H)=>{ g.clearRect(0,0,W,H); for(let i=0;i<8;i++){ g.fillStyle='rgba(215,210,195,.75)'; g.fillRect(i*16+3,0,9,H); } g.globalCompositeOperation='destination-out'; for(let i=0;i<400;i++){ g.fillStyle=`rgba(0,0,0,${Math.random()*.9})`; g.fillRect(Math.random()*W,Math.random()*H,2+Math.random()*4,2+Math.random()*3); } });
const zebraMat=TM({map:zebra,transparent:true});
for(const x of XS) for(const z of HZ){
  for(const s of [-1,1]){ flat(RW-2,2.4,zebraMat,x,.04,z+s*(RW/2+1.2)); const b=flat(RW-2,2.4,zebraMat,x+s*(RW/2+1.2),.04,z); b.rotation.z=Math.PI/2; }
}
// block slabs (sidewalks)
const COLS=[WORLD.x0,...VX,OCEAN_X], ROWS=[WORLD.z0,...HZ,WORLD.z1];
const BLOCKS=[];
for(let c=0;c<COLS.length-1;c++) for(let r=0;r<ROWS.length-1;r++){
  const x0=COLS[c]+(c>0?RW/2:0), x1=COLS[c+1]-RW/2, z0=ROWS[r]+(r>0?RW/2:0), z1=ROWS[r+1]-(r<ROWS.length-2?RW/2:0);
  const t=concreteTex().clone(); t.needsUpdate=true; t.repeat.set((x1-x0)/4,(z1-z0)/4);
  const side=M(0x8a857c);
  const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,.22,z1-z0),[side,side,TM({map:t}),side,side,side]);
  m.position.set((x0+x1)/2,.11,(z0+z1)/2); m.receiveShadow=true; scene.add(m);
  BLOCKS.push({x0,x1,z0,z1,c,r});
}
function lawn(x0,z0,x1,z1){ texPlane(x1-x0,z1-z0,grassTex(),(x1-x0)/12,(z1-z0)/12,(x0+x1)/2,.235,(z0+z1)/2); }
function asphalt(x0,z0,x1,z1){ texPlane(x1-x0,z1-z0,asphaltTex(false),(x1-x0)/5,(z1-z0)/5,(x0+x1)/2,.235,(z0+z1)/2); }

// ---------- beach & sea (grey sand, dull water)
const sandTex=canvasTex(128,128,(g,W,H)=>{ g.fillStyle='#b9a983'; g.fillRect(0,0,W,H); for(let i=0;i<1400;i++){ g.fillStyle=`rgba(${Math.random()<.5?'70,60,45':'230,220,195'},${Math.random()*.18})`; g.fillRect(Math.random()*W,Math.random()*H,2,2);} for(let i=0;i<6;i++){ g.fillStyle='rgba(60,55,40,.25)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,4+Math.random()*10,2+Math.random()*5,Math.random()*3,0,7); g.fill(); } });
sandTex.wrapS=sandTex.wrapT=THREE.RepeatWrapping; sandTex.repeat.set(12,40);
const sand=flat(60,230,TM({map:sandTex}),OCEAN_X+RW/2+30,.06,0);
const seaTex=canvasTex(256,256,(g,W,H)=>{ g.fillStyle='#2f5a60'; g.fillRect(0,0,W,H); for(let i=0;i<60;i++){ g.fillStyle=`rgba(20,40,40,${Math.random()*.25})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,10+Math.random()*30,4+Math.random()*10,0,0,7); g.fill(); } g.strokeStyle='rgba(200,210,200,.22)'; g.lineWidth=2; for(let i=0;i<14;i++){ const y=Math.random()*H, x=Math.random()*W; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+15,y-5,x+30,y); g.stroke(); } });
seaTex.wrapS=seaTex.wrapT=THREE.RepeatWrapping; seaTex.repeat.set(30,30);
const sea=flat(700,700,new THREE.MeshPhongMaterial({map:seaTex,shininess:70,specular:0x445555,transparent:true,opacity:.96}),152+350,.1,0);
const foam=flat(3,230,new THREE.MeshBasicMaterial({color:0xb8b8a8,transparent:true,opacity:.6}),152,.12,0);
// boardwalk : grey, weathered, missing boards
const boardTex=canvasTex(64,64,(g,W,H)=>{ g.fillStyle='#7d7160'; g.fillRect(0,0,W,H); for(let i=0;i<4;i++){ g.fillStyle=`rgba(${Math.random()<.5?'40,30,20':'150,140,120'},.25)`; g.fillRect(0,i*16+2,W,13); } g.fillStyle='rgba(20,15,10,.6)'; for(let i=0;i<4;i++) g.fillRect(0,i*16,W,2); speckle(g,W,H,400,.2,false); if(Math.random()<1) { g.fillStyle='#171310'; g.fillRect(W*.3,32,W*.4,14); } });
boardTex.wrapS=boardTex.wrapT=THREE.RepeatWrapping; boardTex.repeat.set(1,60);
mk(new THREE.BoxGeometry(4,.3,208),TM({map:boardTex}),OCEAN_X+RW/2+3,.15,0);

// ---------- facade textures : dirty walls, graffiti, boarded / broken windows; windows never under doors or signs
function facadeTex(wu,hu,o){
  const ppu=Math.min(14,340/Math.max(wu,hu)); const W=Math.max(32,Math.round(wu*ppu)), H=Math.max(32,Math.round(hu*ppu));
  const st={}; const floors=o.floors, fh=H/floors, cols=Math.max(1,o.cols), cw=W/cols, grime=o.grime??1;
  const res=(o.reserve||[]).map(r=>({x0:r.u0*W/wu,x1:r.u1*W/wu,y0:H-r.y1*H/hu,y1:H-r.y0*H/hu}));
  const hit=(x,y,w,h)=>res.some(r=>x<r.x1&&x+w>r.x0&&y<r.y1&&y+h>r.y0);
  const roll=k=>st[k]||(st[k]=(()=>{ const r=Math.random(); const bad=o.motel?1.4:1; return r<.08*grime*bad?'board':r<.15*grime*bad?'broken':Math.random()<.42?'lit':'dark'; })());
  const draw=(g,em)=>{
    g.fillStyle=em?'#000':hx(dirty(o.wall,1.08)); g.fillRect(0,0,W,H);
    if(!em){
      speckle(g,W,H,W*H/25,.08,false,2); speckle(g,W,H,W*H/50,.06,true,2);
      if(o.stripe){ g.fillStyle='rgba(225,215,195,.25)'; for(let f=1;f<floors;f++) g.fillRect(0,H-f*fh-ppu*.2,W,ppu*.4); g.fillRect(0,0,W,ppu*.5); }
      grimeOverlay(g,W,H,grime*(o.stains?1.5:1),ppu);
      const nt=o.tags??Math.round(W/ppu/7*grime); for(let i=0;i<nt;i++){ const w=ppu*(2.2+Math.random()*2.6), h=ppu*(.8+Math.random()*.8); const x=Math.random()*(W-w), y=H-fh*.15-h-Math.random()*Math.min(fh*.5,ppu*1.2); if(!hit(x,y,w,h)) drawGraffiti(g,x,y,w,h); }
    }
    if(o.cols) for(let f=0;f<floors;f++) for(let c=0;c<cols;c++){
      if(f===0&&o.ground) continue;
      const k=f*100+c;
      if(o.motel&&c%2===0){ const x=c*cw+cw*.25, y=H-(f+1)*fh+fh*.18, w=cw*.5, h=fh*.78; if(hit(x,y,w,h)) continue; if(em) continue;
        g.fillStyle=o.doorC||'#3b4e5a'; g.fillRect(x,y,w,h); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(x,y,w,h*.08); g.fillStyle='rgba(220,210,190,.55)'; g.fillRect(x+w*.3,y+h*.12,w*.4,h*.08);
        g.fillStyle='#a08a40'; g.beginPath(); g.arc(x+w*.8,y+h*.55,ppu*.1,0,7); g.fill(); if(Math.random()<.3){ g.strokeStyle='rgba(20,15,10,.6)'; g.lineWidth=1; g.beginPath(); g.moveTo(x+w*.2,y+h*.3); g.lineTo(x+w*.5,y+h*.6); g.lineTo(x+w*.3,y+h*.9); g.stroke(); } continue; }
      const x=c*cw+cw*.2, y=H-(f+1)*fh+fh*.24, w=cw*.6, h=fh*.48;
      if(hit(x-ppu*.2,y-ppu*.2,w+ppu*.4,h+ppu*.4)) continue;
      const s=roll(k);
      if(em){ if(s==='lit'){ g.fillStyle=o.motel?'#c87aa0':(Math.random()<.2?'#9fb4c8':'#e8c890'); g.fillRect(x,y,w,h); g.fillStyle='rgba(0,0,0,.4)'; if(Math.random()<.5) g.fillRect(x,y,w,h*.45); } continue; }
      g.fillStyle=hx(dirty(0xd8d2c4)); g.fillRect(x-ppu*.14,y-ppu*.14,w+ppu*.28,h+ppu*.28);
      if(s==='board'){ g.fillStyle='#8a6e48'; g.fillRect(x,y,w,h); g.strokeStyle='rgba(40,25,10,.5)'; g.lineWidth=1; for(let i=1;i<4;i++){ g.beginPath(); g.moveTo(x,y+h*i/4); g.lineTo(x+w,y+h*i/4); g.stroke(); } g.fillStyle='#6e5634'; g.save(); g.translate(x+w/2,y+h/2); g.rotate(.5); g.fillRect(-w*.6,-ppu*.12,w*1.2,ppu*.24); g.rotate(-1); g.fillRect(-w*.6,-ppu*.12,w*1.2,ppu*.24); g.restore(); continue; }
      g.fillStyle=s==='lit'?'#4a5560':'#2e383f'; g.fillRect(x,y,w,h);
      if(s==='broken'){ g.fillStyle='#0c0e10'; g.beginPath(); g.moveTo(x+w*.3,y+h*.2); g.lineTo(x+w*.7,y+h*.35); g.lineTo(x+w*.55,y+h*.8); g.lineTo(x+w*.2,y+h*.6); g.fill(); g.strokeStyle='rgba(220,225,225,.55)'; g.lineWidth=1; for(let i=0;i<5;i++){ g.beginPath(); g.moveTo(x+w*.45,y+h*.5); g.lineTo(x+Math.random()*w,y+Math.random()*h); g.stroke(); } }
      else { g.fillStyle='rgba(200,210,215,.12)'; g.beginPath(); g.moveTo(x+w*.1,y+h); g.lineTo(x+w*.35,y); g.lineTo(x+w*.5,y); g.lineTo(x+w*.25,y+h); g.fill();
        if(Math.random()<.45){ g.fillStyle=pick(['rgba(200,190,160,.75)','rgba(150,60,50,.6)','rgba(90,110,130,.6)','rgba(220,215,200,.7)']); g.fillRect(x,y,w,h*(.3+Math.random()*.5)); }
        if(Math.random()<.15){ g.fillStyle='rgba(235,230,215,.75)'; g.fillRect(x+w*.15,y+h*.2,w*.3,h*.35); } }
      g.fillStyle=hx(dirty(0xd8d2c4)); g.fillRect(x+w/2-ppu*.05,y,ppu*.1,h);
      g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(x-ppu*.2,y+h+ppu*.14,w+ppu*.4,ppu*.18);
      if(f>0&&Math.random()<.13*grime){ const ax=x+w*.15, ay=y+h+ppu*.35; g.fillStyle='#9a978e'; g.fillRect(ax,ay,w*.7,ppu*.6); g.fillStyle='rgba(0,0,0,.3)'; for(let i=0;i<5;i++) g.fillRect(ax+w*.08+i*w*.12,ay+ppu*.1,1,ppu*.4); const gr=g.createLinearGradient(0,ay,0,ay+ppu*2.5); gr.addColorStop(0,'rgba(100,60,25,.45)'); gr.addColorStop(1,'rgba(100,60,25,0)'); g.fillStyle=gr; g.fillRect(ax+w*.3,ay+ppu*.6,ppu*.3,ppu*2.5); }
    }
    if(o.ground){
      const y=H-fh+fh*.16, h=fh*.6; let segs=[[W*.06,W*.94]];
      for(const r of res){ if(!(y<r.y1&&y+h>r.y0)) continue; const nx=[]; for(const [a,b] of segs){ if(r.x1<=a||r.x0>=b){ nx.push([a,b]); continue; } if(r.x0-a>ppu*.6) nx.push([a,r.x0]); if(b-r.x1>ppu*.6) nx.push([r.x1,b]); } segs=nx; }
      for(const [x0,x1] of segs){
        if(em){ const gr=g.createLinearGradient(0,y,0,y+h); gr.addColorStop(0,'#b8a070'); gr.addColorStop(1,'#4a3c26'); g.fillStyle=gr; g.fillRect(x0,y,x1-x0,h); if(o.goods){ g.fillStyle='rgba(0,0,0,.55)'; for(let i=0;i<Math.floor((x1-x0)/(ppu*1.1));i++) g.fillRect(x0+ppu*.4+i*ppu*1.1,y+h*.45,ppu*.7,h*.5); } if(o.bars){ g.fillStyle='rgba(0,0,0,.8)'; for(let bx=x0+ppu*.3;bx<x1;bx+=ppu*.35) g.fillRect(bx,y,ppu*.06,h); } g.fillStyle='rgba(0,0,0,.5)'; g.fillRect(x0,y,x1-x0,ppu*.12); continue; }
        g.fillStyle=hx(dirty(0xb8b2a4)); g.fillRect(x0-ppu*.18,y-ppu*.18,x1-x0+ppu*.36,h+ppu*.36);
        g.fillStyle=o.shopGlass||'#34454c'; g.fillRect(x0,y,x1-x0,h);
        if(o.goods){ for(let i=0;i<Math.floor((x1-x0)/(ppu*1.1));i++){ g.fillStyle=o.goods[i%o.goods.length]; g.globalAlpha=.55; const gx=x0+ppu*.4+i*ppu*1.1; g.fillRect(gx,y+h*.45,ppu*.7,h*.5); } g.globalAlpha=1; }
        g.fillStyle='rgba(200,210,215,.14)'; for(let i=0;i<3;i++){ const gx=x0+(x1-x0)*(.1+i*.3); g.beginPath(); g.moveTo(gx,y+h); g.lineTo(gx+ppu*.8,y); g.lineTo(gx+ppu*1.2,y); g.lineTo(gx+ppu*.4,y+h); g.fill(); }
        if(Math.random()<.8){ g.fillStyle='#e8e0c8'; const px=x0+Math.random()*(x1-x0-ppu*1.4); g.fillRect(px,y+h*.15,ppu*1.2,ppu*.8); g.fillStyle='#a02020'; g.font=`900 ${Math.round(ppu*.32)}px Arial`; g.fillText(pick(['CASH ONLY','SALE','NO ATM','OPEN','HELP WANTED']),px+ppu*.08,y+h*.15+ppu*.5); }
        if(o.bars){ g.fillStyle='rgba(30,30,30,.8)'; for(let bx=x0+ppu*.3;bx<x1;bx+=ppu*.35) g.fillRect(bx,y,ppu*.06,h); }
        speckle(g,x1,y+h,0,0); }
    }
  };
  const map=canvasTex(W,H,g=>draw(g,false)), em=canvasTex(W,H,g=>draw(g,true));
  return {map,em};
}
function facadeMat(t,emColor=0xffc890){ const m=TM({map:t.map,emissive:new THREE.Color(emColor),emissiveMap:t.em,emissiveIntensity:0}); GLOW.push(m); return m; }

// gable roof prism (old shingles)
const shingleTex=canvasTex(64,64,(g,W,H)=>{ g.fillStyle='#777'; g.fillRect(0,0,W,H); for(let y=0;y<H;y+=8) for(let x=(y/8)%2*8;x<W;x+=16){ g.fillStyle=`rgba(0,0,0,${.1+Math.random()*.2})`; g.fillRect(x,y,15,7); } g.fillStyle='rgba(0,0,0,.35)'; for(let y=7;y<H;y+=8) g.fillRect(0,y,W,1); speckle(g,W,H,300,.2,false); });
shingleTex.wrapS=shingleTex.wrapT=THREE.RepeatWrapping; shingleTex.repeat.set(3,3);
function gableRoof(w,d,rh,face,color,x,y,z){
  const ridgeX=(face==='s'||face==='n'); const W=(ridgeX?w:d)+1, D=(ridgeX?d:w)+1.2;
  const sh=new THREE.Shape(); sh.moveTo(-D/2,0); sh.lineTo(D/2,0); sh.lineTo(0,rh); sh.lineTo(-D/2,0);
  const geo=new THREE.ExtrudeGeometry(sh,{depth:W,bevelEnabled:false}); geo.translate(0,0,-W/2); if(ridgeX) geo.rotateY(Math.PI/2);
  return mk(geo,TM({map:shingleTex,color:dirty(color,1.2)}),x,y,z);
}
function awning(x,y,z,w,face,c1,c2){
  const t=canvasTex(128,32,(g,W,H)=>{ for(let i=0;i<8;i++){ g.fillStyle=i%2?c1:c2; g.fillRect(i*16,0,16,H);} g.fillStyle='rgba(120,110,90,.35)'; g.fillRect(0,0,W,H); speckle(g,W,H,500,.25,false,2); g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(0,H-5,W,5); g.clearRect(W*.6,H-9,14,9); });
  const F=FACE[face]; const tm=TM({map:t,transparent:true,alphaTest:.5}); const a=new THREE.Mesh(new THREE.BoxGeometry(w,.08,2.2),[M(0xdddddd),M(0xdddddd),tm,M(0xbbbbbb),tm,M(0xdddddd)]);
  a.castShadow=true; a.position.set(x+F.nx*1.05,y,z+F.nz*1.05); a.rotation.y=F.ry; a.rotateX(.32); scene.add(a); return a;
}

// ---------- building
function building(o){
  const {x,z,w,d,h}=o, face=o.face||'s', F=FACE[face];
  const floors=o.floors||Math.max(1,Math.round(h/3.6));
  const frontW=(face==='s'||face==='n')?w:d, sideW=(face==='s'||face==='n')?d:w;
  const dOff=o.doorOff||0, dW=o.glassDoor?1.8:1.3, dH=2.45;
  const reserve=[];
  if(o.door!==false) reserve.push({u0:frontW/2+dOff-dW/2-.35,u1:frontW/2+dOff+dW/2+.35,y0:0,y1:dH+.4});
  let sw,sh,sy; if(o.sign){ const s=o.sign; sw=s.w||Math.min(frontW*.8,13); sh=s.h||1.7; sy=s.y||Math.min(h-1,(h/floors)+.4+sh/2); reserve.push({u0:frontW/2+(s.off||0)-sw/2-.3,u1:frontW/2+(s.off||0)+sw/2+.3,y0:sy-sh/2-.3,y1:sy+sh/2+.3}); }
  const base={wall:o.wall,floors,stripe:o.stripe,stains:o.stains,motel:o.motel,doorC:o.doorC,grime:o.grime,bars:o.bars,tags:o.tags};
  const colW=o.colW||4;
  const fT=facadeTex(frontW,h,{...base,cols:o.noWin?0:Math.max(1,Math.round(frontW/colW)),ground:!!o.shop,goods:o.goods,shopGlass:o.shopGlass,reserve});
  const sT=facadeTex(sideW,h,{...base,motel:false,cols:o.noWin?0:Math.max(1,Math.round(sideW/(colW+1)))});
  const bT=facadeTex(frontW,h,{...base,motel:false,tags:2,cols:o.noWin?0:Math.max(1,Math.round(frontW/(colW+1)))});
  const fm=facadeMat(fT,o.emC), sm=facadeMat(sT,o.emC), bm=facadeMat(bT,o.emC), top=M(o.roofC||darker(o.wall,.6));
  const idx={s:[4,5,0,1],n:[5,4,0,1],e:[0,1,4,5],w:[1,0,4,5]}[face];
  const mats=[sm,sm,top,top,sm,sm]; mats[idx[0]]=fm; mats[idx[1]]=bm;
  if(o.sideRes) for(const [k,r] of Object.entries(o.sideRes)){ const i={px:0,nx:1,pz:4,nz:5}[k]; mats[i]=facadeMat(facadeTex(sideW,h,{...base,motel:false,cols:Math.max(1,Math.round(sideW/(colW+1))),reserve:r}),o.emC); }
  const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats); body.position.set(x,h/2,z); body.castShadow=body.receiveShadow=true; scene.add(body);
  if(o.roof==='gable') gableRoof(w,d,o.rh||2.6,face,o.roofC||0x6a4a3a,x,h,z);
  else {
    const trim=o.trim||darker(o.wall,.7);
    box(w+.5,.55,d+.5,trim,x,h+.27,z);
    if(h>5&&!o.clean){ box(1.8,1,1.4,0x8a8c8e,x+w*.22,h+.9,z-d*.15); if(w>14) box(1.4,.8,1.2,0x7a7c7e,x-w*.25,h+.8,z+d*.2);
      if(rnd()<.6){ const dish=cyl(.5,.05,.2,0x9a9a96,x-w*.3,h+1.1,z-d*.3,scene,10); dish.rotation.x=.9; }
      if(rnd()<.4){ for(let i=0;i<3;i++) box(.08,RS(.6,1.4),.08,0x5a5650,x+RS(-w*.4,w*.4),h+.9,z+RS(-d*.4,d*.4)); } }
  }
  const fx=x+F.nx*(w/2), fz=z+F.nz*(d/2), tx=F.nz, tz=-F.nx;
  const dx=fx+tx*dOff, dz=fz+tz*dOff;
  if(o.door!==false){
    const fr=box(dW+.3,dH+.15,.16,0x5a5650,dx+F.nx*.04,dH/2+.07,dz+F.nz*.04); fr.rotation.y=F.ry;
    const door=box(dW,dH,.12,dirty(o.doorColor||0x5a3a24,.9),dx+F.nx*.1,dH/2,dz+F.nz*.1); door.rotation.y=F.ry;
    if(o.glassDoor){ const gl=box(dW-.4,dH-.8,.04,new THREE.MeshPhongMaterial({color:0x2a3438,shininess:80,specular:0x556066}),0,.15,.07,door); gl.castShadow=false; }
    else { box(dW-.3,.05,.02,0x2a2622,0,.3,.07,door); box(dW-.3,.05,.02,0x2a2622,0,-.5,.07,door); }
    sph(.05,0xa08a50,dW*.36,-.05,.1,door);
    const step=box(dW+.9,.16,.8,0x6e6a62,dx+F.nx*.45,.3,dz+F.nz*.45); step.rotation.y=F.ry;
  }
  if(o.sign){
    const s=o.sign;
    const m=sign(s.text,sw,sh,s); place(m,fx+tx*(s.off||0)+F.nx*.2,sy,fz+tz*(s.off||0)+F.nz*.2,F.ry);
    if(!s.neon){ const back=box(sw+.3,sh+.3,.15,s.frameC||0x2b2926,fx+tx*(s.off||0)+F.nx*.12,sy,fz+tz*(s.off||0)+F.nz*.12); back.rotation.y=F.ry; }
  }
  if(o.awning) awning(dx,(h/floors)*.85,dz,Math.min(frontW*.85,o.awningW||frontW*.85),face,o.awning[0],o.awning[1]);
  solid(x-w/2,z-d/2,x+w/2,z+d/2,h);
  const door={x:dx+F.nx*2.2,z:dz+F.nz*2.2,face,ry:F.ry};
  if(o.door!==false) DOORS.push({x:dx+F.nx*1.2,z:dz+F.nz*1.2});
  return {body,door,fx,fz,F};
}
function house(x,z,face,wall,roofC,o={}){
  const w=o.w||12, d=o.d||10, h=o.h||4.4;
  return building({x,z,w,d,h,face,wall,roof:'gable',roofC,floors:o.floors||1,colW:3.6,doorColor:o.doorColor||pickS([0x3a4e65,0x6a3434,0x2f4d3b,0x5a3a24]),door:o.door,doorOff:o.doorOff,stains:o.stains,sideRes:o.sideRes,grime:o.grime});
}

// ---------- props
const DEADLAMP=TM({color:0x6a6656});
function palm(x,z,s=1){
  if(onRoad(x,z,-.4)||railDist(x,z)<1.2||inSolid(x,z,1)){ console.warn('palm skipped (street / walkway / wall)',x,z); return null; }
  const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  const dir=rnd()*Math.PI*2, bend=RS(.15,.35); let px=0,pz=0,py=0;
  for(let i=0;i<6;i++){ const seg=cyl(.22*s*(1-i*.06),.27*s*(1-i*.06),1.4*s,i%2?0x6e5a45:0x5e4c3a,px,py+.7*s,pz,g,8); seg.rotation.z=Math.cos(dir)*bend*i*.12; seg.rotation.x=Math.sin(dir)*bend*i*.12; px+=Math.sin(dir)*bend*i*.12*1.4*s*.5; pz+=Math.cos(dir)*bend*i*.12*1.4*s*.5; py+=1.33*s; }
  const top=new THREE.Group(); top.position.set(px,py,pz); g.add(top);
  for(let i=0;i<9;i++){ const a=i/9*Math.PI*2+RS(-.2,.2); const lp=new THREE.Group(); lp.rotation.y=a; top.add(lp); const dead=rnd()<.35;
    const leaf=mk(new THREE.SphereGeometry(1,8,5),dead?0x7a6440:(i%2?0x4a5a30:0x55622f),0,dead?-.9*s:-.25*s,(dead?1.0:1.5)*s,lp); leaf.scale.set(.38*s,.07*s,1.7*s); leaf.rotation.x=dead?1.2:.45; }
  for(let i=0;i<3;i++) sph(.18*s,0x4a3a22,Math.cos(i*2.1)*.3*s,-.25*s,Math.sin(i*2.1)*.3*s,top);
  pillars.push({x,z,r:.42*s}); return g;
}
function lamp(x,z,ry=0){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; scene.add(g); const dead=rnd()<.28;
  cyl(.1,.14,6.2,0x4a4a46,0,3.1,0,g,8); box(.14,.14,1.6,0x4a4a46,0,6.15,.75,g); const head=mk(new THREE.BoxGeometry(.6,.25,.9),dead?DEADLAMP:LAMP,0,6,1.45,g); if(dead) head.rotation.x=.25;
  pillars.push({x,z,r:.18}); return g;
}
function hydrant(x,z){ const g=new THREE.Group(); g.position.set(x,.22,z); scene.add(g); cyl(.2,.24,.7,0x8a2a22,0,.35,0,g,10); sph(.2,0x8a2a22,0,.72,0,g); cyl(.08,.08,.5,0x7a241e,0,.45,0,g,8).rotation.z=Math.PI/2; pillars.push({x,z,r:.25}); }
function bench(x,z,ry=0){ const g=new THREE.Group(); g.position.set(x,.22,z); g.rotation.y=ry; scene.add(g); const wt=boardTex.clone(); wt.needsUpdate=true; wt.repeat.set(1,1); const wood=TM({map:wt,color:0x9a8a70}); mk(new THREE.BoxGeometry(2.4,.12,.7),wood,0,.55,0,g); const bk=mk(new THREE.BoxGeometry(2.4,.6,.1),wood,0,.95,-.32,g); if(rnd()<.6) bk.rotation.x=-.15; for(const s of[-1,1]) box(.1,.55,.6,0x3a3a36,s*1.05,.27,0,g); pillars.push({x,z,r:.6}); }
function trashcan(x,z){ const g=new THREE.Group(); g.position.set(x,.22,z); scene.add(g); cyl(.35,.3,1,0x3f4a40,0,.5,0,g,12); cyl(.38,.38,.08,0x2e3830,0,1.02,0,g,12);
  for(let i=0;i<2;i++){ const b=sph(.28,0x1c1c1e,RS(-.12,.12),1.15+i*.18,RS(-.12,.12),g); b.scale.set(1,.75,1); } pillars.push({x,z,r:.38}); return g; }
function hedge(x0,z0,x1,z1,h=1.1){ const w=Math.abs(x1-x0)||.9, d=Math.abs(z1-z0)||.9; const m=rbox(w,h,d,.35,0x3a4a2a,(x0+x1)/2,.22+h/2,(z0+z1)/2,scene); m.scale.y=RS(.8,1.05); solid(Math.min(x0,x1)-(w===.9?.45:0),Math.min(z0,z1)-(d===.9?.45:0),Math.max(x0,x1)+(w===.9?.45:0),Math.max(z0,z1)+(d===.9?.45:0),h); }
function fence(x0,z0,x1,z1,c=0xa8a294){ const len=Math.hypot(x1-x0,z1-z0), a=Math.atan2(x1-x0,z1-z0); const g=new THREE.Group(); g.position.set((x0+x1)/2,.22,(z0+z1)/2); g.rotation.y=a; scene.add(g);
  box(.08,.12,len,c,0,.8,0,g); box(.08,.12,len,c,0,.4,0,g); for(let i=0;i<=len/1.2;i++){ if(rnd()<.08) continue; const p=box(.12,1.1,.12,c,0,.55,-len/2+i*1.2,g); if(rnd()<.15) p.rotation.x=RS(-.25,.25); }
  const t=.15; solid(Math.min(x0,x1)-t,Math.min(z0,z1)-t,Math.max(x0,x1)+t,Math.max(z0,z1)+t,1.2); }
const CHAIN=TM({map:chainTex(),transparent:true,alphaTest:.4,side:THREE.DoubleSide});
function chainFence(x0,z0,x1,z1,h=2.2){ const len=Math.hypot(x1-x0,z1-z0), a=Math.atan2(x1-x0,z1-z0); const g=new THREE.Group(); g.position.set((x0+x1)/2,.22,(z0+z1)/2); g.rotation.y=a; scene.add(g);
  const t=CHAIN.map.clone(); t.needsUpdate=true; t.repeat.set(len/1.4,h/1.4); const mesh=new THREE.Mesh(new THREE.PlaneGeometry(len,h),TM({map:t,transparent:true,alphaTest:.4,side:THREE.DoubleSide})); mesh.rotation.y=Math.PI/2; mesh.position.y=h/2; g.add(mesh);
  for(let i=0;i<=len/3;i++) cyl(.05,.05,h+.1,0x6a6a66,0,h/2,-len/2+i*3,g,6); cyl(.03,.03,len,0x6a6a66,0,h,0,g,5).rotation.x=Math.PI/2;
  const tt=.12; solid(Math.min(x0,x1)-tt,Math.min(z0,z1)-tt,Math.max(x0,x1)+tt,Math.max(z0,z1)+tt,h); }
function parkedCar(x,z,ry,c){ const g=makeCar(c); g.position.set(x,0,z); g.rotation.y=ry; scene.add(g); const s=Math.abs(Math.sin(ry))>.7; solid(x-(s?2.3:1.1),z-(s?1.1:2.3),x+(s?2.3:1.1),z+(s?1.1:2.3),1.6); return g; }
function umbrella(x,z,c){ const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g); cyl(.06,.06,3,0xa8a294,0,1.5,0,g,6); const u=mk(new THREE.ConeGeometry(2,.9,10),c,0,3.1,0,g); u.rotation.z=RS(-.15,.15); box(1.4,.06,2.6,pickS([0x8a3a3a,0x3a5a8a,0x8a7a3a,0x4a7a6a]),1.5,.12,.6,g); pillars.push({x,z,r:.15}); }
const dumpTex=canvasTex(128,64,(g,W,H)=>{ g.fillStyle='#2f4a3a'; g.fillRect(0,0,W,H); grimeOverlay(g,W,H,2,12); drawGraffiti(g,10,10,70,30); g.fillStyle='#ddd6c4'; g.fillRect(84,40,40,14); g.fillStyle='#8a2020'; g.font='900 7px Arial'; g.fillText('NO DUMPING',86,50); });
function dumpster(x,z,ry=0,name){
  const g=new THREE.Group(); g.position.set(x,.22,z); g.rotation.y=ry; scene.add(g);
  const m=TM({map:dumpTex}); mk(new RoundedBoxGeometry(2.8,1.4,1.6,2,.06),[M(0x2f4a3a),M(0x2f4a3a),M(0x2f4a3a),M(0x2f4a3a),m,m],0,.75,0,g); const lid=box(2.9,.1,1.7,0x223528,0,1.58,-.25,g); lid.rotation.x=-.45;
  for(let i=0;i<3;i++){ const b=sph(.32,0x1a1a1c,RS(-1,1),1.5+RS(0,.15),RS(-.3,.4),g); b.scale.set(1.1,.8,1); }
  box(.12,.12,1.7,0x1c2a20,-1.45,.4,0,g);
  const sx=Math.abs(Math.sin(ry))>.7; solid(x-(sx?.9:1.5),z-(sx?1.5:.9),x+(sx?.9:1.5),z+(sx?1.5:.9),1.6);
  const door={x:x+Math.sin(ry)*1.9,z:z+Math.cos(ry)*1.9}; DOORS.push(door);
  DUMPSTERS.push({x,z,g,name,lastNight:-1,door});
}
function garageSale(x,z,ry,id){
  const g=new THREE.Group(); g.position.set(x,.22,z); g.rotation.y=ry; scene.add(g);
  box(3.4,.1,1.3,0xb8b0a0,0,.85,0,g); for(const s of[-1,1]) for(const t of[-1,1]) box(.08,.85,.08,0x5a5650,s*1.5,.42,t*.5,g);
  const piles=[]; for(let i=0;i<3;i++){ const p=rbox(.8,.35,.7,.12,0x999999,-1.05+i*1.05,1.08,0,g); piles.push(p); }
  const board=sign('GARAGE SALE',2.4,.9,{bg:'#e8e0b0',fg:'#a02a20',border:'#a02a20',font:'"Comic Sans MS","Marker Felt",cursive'});
  place(board,0,1.45,-1.6,0,g); box(.08,1.1,.08,0x6a5034,0,.6,-1.62,g);
  pillars.push({x,z,r:1.2}); DOORS.push({x:x+Math.sin(ry)*1.8,z:z+Math.cos(ry)*1.8});
  return {g,piles};
}
// trash, junk, decals
const BAGM=[new THREE.MeshPhongMaterial({color:0x141416,shininess:45,specular:0x3a3a3a}),new THREE.MeshPhongMaterial({color:0x1c1c1e,shininess:45,specular:0x3a3a3a}),new THREE.MeshPhongMaterial({color:0x26321f,shininess:35,specular:0x2a2a2a}),new THREE.MeshPhongMaterial({color:0x4a4f55,shininess:30,specular:0x2a2a2a})];
function bagGeo(){ const g=new THREE.SphereGeometry(.34,10,8), p=g.attributes.position; for(let i=0;i<p.count;i++){ let x=p.getX(i),y=p.getY(i),z=p.getZ(i); const k=1+(Math.random()-.5)*.22; x*=k; z*=k*(.9+Math.random()*.15); y*=1+(Math.random()-.5)*.12; if(y<-.12) y=-.12-(y+.12)*.25; if(y>.22){ const t=(y-.22)/.12; x*=1-t*.55; z*=1-t*.55; } p.setXYZ(i,x,y,z); } g.computeVertexNormals(); return g; }
const BAGGS=[bagGeo(),bagGeo(),bagGeo(),bagGeo()], BAGG=BAGGS[0];
function trashBag(x,z,y=0,s=1){ const b=new THREE.Mesh(pickS(BAGGS),BAGM[Math.floor(rnd()*BAGM.length)]); b.position.set(x,groundAt(x,z)+.13*s+y,z); b.scale.set(s*RS(.9,1.2),s*RS(.7,.95),s*RS(.85,1.1)); b.rotation.y=rnd()*6; b.castShadow=true; scene.add(b);
  const k=new THREE.Mesh(CYL0,b.material); k.position.set(0,.33,0); b.add(k); return b; }
const CYL0=new THREE.ConeGeometry(.07,.16,6);
function bagPile(x,z,n=4,check=true){ if(check&&!freeSpot(x,z,.9,{rail:.6,door:2.2})){ console.warn('bag pile skipped',x,z); return; } for(let i=0;i<n;i++){ trashBag(x+RS(-.7,.7),z+RS(-.6,.6),i>2?.3:0,RS(.8,1.15)); } pillars.push({x,z,r:.75}); }
function groundAt(x,z){ if(x>OCEAN_X+RW/2) return .06; for(const b of BLOCKS) if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1) return .22; return 0; }
function mattress(x,z,ry,lean=true){ const g=new THREE.Group(); g.position.set(x,groundAt(x,z),z); g.rotation.y=ry; scene.add(g); const t=canvasTex(64,128,(c,W,H)=>{ c.fillStyle='#bdb39a'; c.fillRect(0,0,W,H); c.strokeStyle='rgba(0,0,0,.15)'; for(let i=8;i<W;i+=12){ c.beginPath(); c.moveTo(i,0); c.lineTo(i,H); c.stroke(); } for(let i=0;i<5;i++){ c.fillStyle=`rgba(${pick(['110,80,30','60,50,30','140,100,40'])},.35)`; c.beginPath(); c.ellipse(Math.random()*W,Math.random()*H,5+Math.random()*12,4+Math.random()*10,0,0,7); c.fill(); } });
  const m=mk(new RoundedBoxGeometry(1.5,2,.25,2,.08),TM({map:t}),0,lean?.95:.14,0,g); m.rotation.x=lean?.28:Math.PI/2-.04; pillars.push({x,z,r:.8}); }
function cart(x,z,ry){ const g=new THREE.Group(); g.position.set(x,groundAt(x,z),z); g.rotation.y=ry; g.rotation.z=rnd()<.4?1.35:0; scene.add(g); const wm=TM({color:0x9a9a96,wireframe:true}); mk(new THREE.BoxGeometry(.6,.5,.9,3,3,4),wm,0,.75,0,g); box(.04,.04,.9,0x777,0,.5,0,g); for(const s of[-1,1]) for(const t of[-1,1]) cyl(.06,.06,.04,0x222,s*.25,.08,t*.38,g,8).rotation.z=Math.PI/2; box(.04,.5,.04,0x777,0,.5,-.45,g); pillars.push({x,z,r:.55}); }
function tires(x,z,n=3){ for(let i=0;i<n;i++){ const t=new THREE.Mesh(new THREE.TorusGeometry(.32,.13,8,14),MC(0x171717)); t.rotation.x=Math.PI/2; t.position.set(x+RS(-.15,.15),groundAt(x,z)+.13+i*.26,z+RS(-.15,.15)); t.castShadow=true; scene.add(t); } pillars.push({x,z,r:.5}); }
function boxes(x,z,n=3){ for(let i=0;i<n;i++){ const b=box(RS(.5,.9),RS(.4,.7),RS(.5,.8),pickS([0x8a6a44,0x7a5a38,0x9a7a50]),x+RS(-.6,.6),groundAt(x,z)+.25+(i>1?.45:0),z+RS(-.5,.5)); b.rotation.y=rnd()*2; if(rnd()<.5) b.rotation.z=RS(-.3,.3); } pillars.push({x,z,r:.7}); }
function burntCar(x,z,ry){ const g=makeCar(0x2a2622); g.position.set(x,-.25,z); g.rotation.y=ry; g.rotation.z=.05; scene.add(g); g.userData.wheels.forEach(w=>w.visible=false); g.traverse(m=>{ if(m.isMesh) m.material=M(0x2a2420); }); for(const s of[-1,1]) for(const t of[-1,1]) box(.4,.35,.4,0x6a6660,s*.7,.17,t*1.4,g); const s=Math.abs(Math.sin(ry))>.7; solid(x-(s?2.3:1.1),z-(s?1.1:2.3),x+(s?2.3:1.1),z+(s?1.1:2.3),1.4); }
function pole(x,z){ cyl(.13,.16,8.5,0x4a3a2a,x,4.25,z,scene,7); box(1.8,.12,.12,0x3a2a1e,x,7.8,z); for(const s of[-1,1]) cyl(.06,.06,.18,0x7a8a80,x+s*.7,7.95,z,scene,6); pillars.push({x,z,r:.2}); return {x,y:7.9,z}; }
function wire(a,b,sag=.7){ const pts=[]; for(let i=0;i<=10;i++){ const t=i/10; pts.push(new THREE.Vector3(lerp(a.x,b.x,t),lerp(a.y,b.y,t)-Math.sin(t*Math.PI)*sag,lerp(a.z,b.z,t))); } const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x151515})); scene.add(l); }
// flat decals (stains, puddles, potholes)
const stainTex=canvasTex(64,64,(g,W,H)=>{ const gr=g.createRadialGradient(32,32,2,32,32,30); gr.addColorStop(0,'rgba(15,12,8,.55)'); gr.addColorStop(.7,'rgba(15,12,8,.25)'); gr.addColorStop(1,'rgba(15,12,8,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); });
const puddleTex=canvasTex(64,64,(g,W,H)=>{ g.fillStyle='rgba(30,35,40,.85)'; g.beginPath(); for(let k=0;k<12;k++){ const a=k/12*Math.PI*2, r=18+Math.random()*12; g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r*.7); } g.fill(); });
const holeTex=canvasTex(64,64,(g,W,H)=>{ g.fillStyle='rgba(20,20,20,.95)'; g.beginPath(); for(let k=0;k<10;k++){ const a=k/10*Math.PI*2, r=14+Math.random()*10; g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r); } g.fill(); g.strokeStyle='rgba(90,85,80,.7)'; g.lineWidth=3; g.stroke(); });
const STAIN=TM({map:stainTex,transparent:true,depthWrite:false}), PUDDLE=new THREE.MeshPhongMaterial({map:puddleTex,transparent:true,depthWrite:false,shininess:100,specular:0x667077}), HOLE=TM({map:holeTex,transparent:true,depthWrite:false});
function decal(mat,x,z,s){ const m=flat(s,s*RS(.6,1),mat,x,groundAt(x,z)+.045+(groundAt(x,z)>.1?.02:0),z); m.rotation.z=rnd()*6; m.renderOrder=2; return m; }

// ---------- ROW HOUSES & NEIGHBOURHOOD (same layout, uglier)
const HOUSE_COLORS=[0xd8b890,0x9ab8a0,0xc89890,0xc8c8a8,0xa8b8c8,0xc8a8b0,0xd8d0a0,0xb0a0b8];
const ROOFS=[0x6a3a2e,0x3a4a5a,0x5a4a40,0x3a4a3a,0x6a5050];
// NW block (residential)
POI.home=house(-70,-18,'s',0xc8b890,0x5a4a40,{stains:true,grime:1.6,doorColor:0x4a3626,sideRes:{px:[{u0:6.1,u1:7.9,y0:0,y1:2.8}]}}); // parents' house
house(-92,-18,'s',0xc89890,0x6a3a2e); house(-48,-18,'s',0xa8b8c8,0x3a4a5a,{grime:1.4});
house(-92,-58,'n',0xd8d0a0,0x5a4a40); house(-70,-58,'n',0x9ab8a0,0x6a3a2e,{grime:1.5}); house(-48,-58,'n',0xb0a0b8,0x3a4a3a);
lawn(-101,-66,-39,-9);
for(const x of [-81,-59]) { fence(x,-9.6,x,-25); }
fence(-101,-38,-39,-38);
asphalt(-64,-23,-54,-9); // driveway
hedge(-100,-9.5,-86,-9.5); hedge(-42,-9.5,-40,-9.5);
// basement side door (east side of parents' house)
{ const d=rbox(.2,2.3,1.4,.04,0x3a2e22,-63.9,1.15,-20); const s=sign('BASEMENT',1.6,.45,{bg:'#2b2926',fg:'#c8c2b4',border:null}); place(s,-63.75,2.6,-20,Math.PI/2);
  box(.6,.12,2.2,0x6e6a62,-63.4,.3,-20); for(let i=0;i<3;i++) box(.08,.9,.08,0x444444,-63.2,.7,-21.1+i*1.1);
  POI.basement={x:-62,z:-20}; DOORS.push({x:-62.6,z:-20}); }
// NC block : the shops
POI.sew=building({x:-14,z:-18,w:14,d:16,h:7,face:'s',wall:0xd8a0a8,trim:0x9a5a6a,shop:true,goods:['#a04a4a','#a89a4a','#4a8a84','#c8c0b0'],floors:2,colW:3.4,glassDoor:true,doorColor:0x7a4a5a,
  sign:{text:'SEW & SEW SUPPLY',bg:'#e8dcd8',fg:'#9a2050',border:'#9a2050',w:11,h:1.6},awning:['#d8d0c0','#a04060']});
POI.thrift=building({x:6,z:-19,w:22,d:18,h:8.5,face:'s',wall:0xd8c080,trim:0xa08040,shop:true,goods:['#8a3a2b','#3d5f86','#4f7d59','#c8bea8','#7a5430'],floors:2,colW:4,glassDoor:true,doorColor:0x2f4e6e,bars:true,
  sign:{text:'BIN PALACE',sub:'THRIFT BY THE POUND',bg:'#2f4e6e',fg:'#e8c870',border:'#e8c870',w:14,h:2.4,y:6.5}});
POI.realty=building({x:28,z:-16,w:10,d:12,h:6.2,face:'s',wall:0xd8d4c8,trim:0x2a6a62,shop:true,goods:['#2a6a62','#a89a5a'],floors:2,colW:3,glassDoor:true,doorColor:0x2a5a52,
  sign:{text:'FIXE BEACH REALTY',bg:'#2a6a62',fg:'#e8e4d8',border:'#e8e4d8',w:8.6,h:1.4},awning:['#2a6a62','#d8d4c8']});
asphalt(34,-26,44,-8);
for(let i=0;i<3;i++) box(.15,.02,4,0xa8a498,35.5+i*3,.25,-14);
building({x:10,z:-57,w:64,d:20,h:14,face:'n',wall:0xa8a0b8,trim:0x6a6080,floors:4,colW:4,stripe:true,door:true,grime:1.5});
// back alley
asphalt(-24,-46,44,-29);
dumpster(-18,-31.6,Math.PI,'behind Sew & Sew'); dumpster(1,-31.6,Math.PI,'behind Bin Palace'); dumpster(14,-31.6,Math.PI,'behind Bin Palace');
chainFence(-21,-46.5,41,-46.5);
// NE block : beach front
building({x:75,z:-52,w:30,d:24,h:30,face:'e',wall:0xd8b8a0,trim:0xa86a50,floors:8,colW:3.6,stripe:true,sign:{text:'FIXE PALMS HOTEL',bg:'#a86a50',fg:'#f0e0d0',neon:'#ffb890',border:null,w:16,h:2.6,y:26.5},emC:0xffd8a8,grime:1.2});
building({x:78,z:-20,w:16,d:14,h:6,face:'e',wall:0x8ab8bc,trim:0x2a7a84,shop:true,goods:['#a05050','#a8902a','#7a9a40'],floors:1,colW:4,sign:{text:'SURF SHACK',bg:'#c8a030',fg:'#1e2a60',border:'#1e2a60',w:10,h:1.5},awning:['#d8d0c0','#2a7a84']});
// SW block : MOTEL BS turf
asphalt(-104,6,-38,34);
POI.motel=building({x:-78,z:40,w:44,d:12,h:7.6,face:'n',wall:0xd0a0a8,trim:0x9a5a6a,floors:2,colW:3.2,motel:true,doorC:'#2f4a5a',stains:true,door:false,grime:2,
  sign:{text:'SUNSET MOTEL',bg:'#7a3a4a',fg:'#f0e0c8',neon:'#ff8ab8',border:null,w:12,h:1.8,y:9}});
// balcony walkway (rusty)
box(44,.25,2,0x8a8478,-78,3.8,33); box(44,.9,.08,0x7a746a,-78,4.4,32.05); for(let i=0;i<9;i++) box(.25,3.8,.25,0x7a746a,-99+i*5.25,1.9,32.2);
for(let i=0;i<8;i++) box(.7,.25,1.8,0x7a7468,-50.4-i*.68,.34+i*.47,33); solid(-56,32,-49.8,34.2,2.5);
POI.office=building({x:-97,z:20,w:8,d:7,h:4,face:'e',wall:0xa05a6a,trim:0x7a3a4a,floors:1,colW:3,shop:true,glassDoor:true,doorColor:0x5a2a3a,bars:true,grime:1.8,sign:{text:'OFFICE',bg:'#d8ccb4',fg:'#7a2a3a',border:'#7a2a3a',w:4,h:1}});
// pool : green and nasty
box(10,.3,6,0x8a8478,-64,.25,20); flat(9,5,new THREE.MeshPhongMaterial({color:0x3f5f34,shininess:60,specular:0x334433}),-64,.415,20); solid(-69,17,-59,23,.8);
for(let i=0;i<4;i++) decal(STAIN,-64+RS(-3.5,3.5),20+RS(-1.8,1.8),RS(.6,1.4));
{ const pole0=cyl(.25,.25,10,0x5a5a56,-60,5,9,scene,8); pillars.push({x:-60,z:9,r:.3}); const s=sign('MOTEL',5,1.8,{bg:'#2a1424',fg:'#ff5fa2',neon:'#ff5fa2',border:'#ff5fa2'}); place(s,-60,10.5,9.3,0); const s2=sign('VACANCY',4,.9,{bg:'#2a1424',fg:'#7dff9a',neon:'#7dff9a',border:null}); place(s2,-60,9.1,9.3,0); }
POI.flamingo=building({x:-44,z:47,w:12,d:30,h:7.6,face:'e',wall:0xc88a98,trim:0x8a4a5a,floors:2,colW:3.2,motel:true,doorC:'#5a3a2a',stains:true,door:false,grime:2,
  sign:{text:'PINK FLAMINGO',bg:'#3a2030',fg:'#ff8fb1',neon:'#ff8fb1',border:null,w:10,h:1.6,y:9}});
chainFence(-101.2,62,-38.8,62);
// SC block : club, pawn, laundromat, houses
POI.club=building({x:-12,z:18,w:18,d:16,h:8,face:'n',wall:0x2a1a30,trim:0x4a2a5a,floors:1,noWin:true,doorColor:0x111111,grime:1.4,tags:6,
  sign:{text:'VELVET',bg:'#14081c',fg:'#ff4fd8',neon:'#ff4fd8',border:null,w:10,h:2.4,y:6}});
for(let i=0;i<4;i++){ cyl(.08,.1,1,0x9a8040,-6+i*1.6,.72,8.6,scene,8); } box(4.8,.06,.06,0x7a2020,-3.6,1.1,8.6);
POI.pawn=building({x:8,z:16,w:12,d:12,h:6,face:'n',wall:0x9ab080,trim:0x5a7a4a,shop:true,goods:['#a88a3a','#8a3a2a','#3a4a7a'],floors:1,colW:3,glassDoor:true,doorColor:0x2a5a58,bars:true,
  sign:{text:'LUCKY PAWN',bg:'#c8a040',fg:'#1c1c34',border:'#1c1c34',w:8,h:1.5},awning:['#2a6a68','#d8d0c0']});
building({x:28,z:16,w:14,d:12,h:6,face:'n',wall:0x88a8b8,trim:0x3a6a84,shop:true,goods:['#c8c4b8','#a8acb0'],floors:1,colW:3,glassDoor:true,
  sign:{text:'SUDS LAUNDROMAT',bg:'#d8d4c8',fg:'#2a5a7a',border:'#2a5a7a',w:10,h:1.4}});
house(-10,58,'s',0xd8d0a0,0x3a4a5a,{grime:1.5}); house(12,58,'s',0x9ab8a0,0x6a3a2e); house(32,58,'s',0xc8a8b0,0x5a4a40,{w:10,grime:1.7});
lawn(-21,48,41,66); for(const x of [1,23]) fence(x,52,x,65.8);
dumpster(-4,28.4,0,'behind Velvet'); dumpster(28,24.6,0,'behind the laundromat');
asphalt(-24,24,44,38);
// SE block : beach club
building({x:80,z:25,w:22,d:22,h:5,face:'e',wall:0xd8d4c0,trim:0x9a5a44,floors:1,colW:3,shop:true,goods:['#a88a5a','#5a8070'],glassDoor:true,
  sign:{text:'THE SANDBAR',sub:'BEACH CLUB',bg:'#9a5a44',fg:'#e8e4d0',border:'#e8e4d0',w:11,h:2},awning:['#9a5a44','#d8d4c0']});
building({x:78,z:56,w:24,d:18,h:12,face:'e',wall:0x98c0b0,trim:0x4a8070,floors:3,colW:3.6,stripe:true,grime:1.3});
building({x:65,z:10,w:5,d:4,h:3.2,face:'e',wall:0xd8d4c8,trim:0xa05070,floors:1,colW:2,door:false,shop:true,goods:['#a05070','#a8903a','#4a8aa0'],sign:{text:'ICE CREAM',bg:'#a05070',fg:'#f0e8e0',border:'#f0e8e0',w:4,h:.9}});
// outer strips
for(const [x,z] of [[-70,-92],[10,-92],[75,-92]]) building({x,z,w:x===75?32:48,d:16,h:9,face:'s',wall:pickS([0xa8a298,0x9a948a,0xb0a898]),trim:0x5a5650,floors:2,colW:6,stains:true,door:true,doorColor:0x3a4048,grime:2,tags:8,sign:{text:pickS(['FIXE STORAGE','DOCK SUPPLY CO.','COLD STORAGE']),bg:'#3a4048',fg:'#c8c4b8',border:null,w:9,h:1.3}});
for(const z of [-55,-25,25,55]) house(-127,z,'e',pickS(HOUSE_COLORS),pickS(ROOFS),{w:10,d:12,grime:RS(1,1.8)});
for(const x of [-92,-70,-48]) house(x,93,'n',pickS(HOUSE_COLORS),pickS(ROOFS),{d:12,grime:RS(1,1.8)});
{ asphalt(0,82,40,103); for(const s of[-1,1]){ cyl(.12,.12,3.4,0x8a8a86,20+s*17,1.9,92.5,scene,6); box(1.8,1.1,.1,0xa8a49a,20+s*16.6,3.2,92.5).rotation.y=Math.PI/2; } box(.15,.02,20,0xa8a498,20,.26,92.5); }
house(70,93,'n',0xd8b890,0x6a3a2e,{w:16});
// street dressing
for(const x of XS) for(const z of [-90,-45,-30,30,45,90]) if(rnd()<.85) lamp(x+(x===OCEAN_X?RW/2+.6:-RW/2-.6),z,x===OCEAN_X?-Math.PI/2:Math.PI/2);
for(const z of HZ) for(const x of [-125,-100,-80,-42,16,40,70]) lamp(x,z-RW/2-.6,0);
for(const [x,z] of [[-37,-6.7],[-23,6.7],[43,-6.7],[57,6.7],[-103,-6.7],[-37,6.7]]) hydrant(x,z);
for(const [x,z,r] of [[-21,-9.2,0],[20,9.4,Math.PI],[58.6,-30,Math.PI/2],[58.6,44,Math.PI/2],[111.4,-40,-Math.PI/2],[111.4,40,-Math.PI/2],[111.4,0,-Math.PI/2]]) bench(x,z,r);
for(const [x,z] of [[-20,-6.8],[22,-6.8],[-39,6.8],[40,6.8],[56.8,-14],[93.2,14]]) trashcan(x,z);
// palms : along the ocean road (never at the crossings) + a few scraggly ones in lots
for(let z=-96;z<=96;z+=12){ if(HZ.some(h=>Math.abs(z-h)<RW/2+3)) continue; palm(OCEAN_X-RW/2-.3,z+RS(-1,1),RS(.9,1.15)); }
for(let z=-92;z<=92;z+=16) palm(OCEAN_X+RW/2+6.5,z,RS(1,1.25));
for(const [x,z] of [[-101,29.5],[-41,11],[-86,-11.5],[-52,-11.5],[61,40],[89.5,-10.5],[-20,64],[40,66],[-128,12],[-128,-12],[-128,-88],[-128,88]]) palm(x,z,RS(.85,1.1));
for(let i=0;i<9;i++) umbrella(RS(118,146),RS(-90,90),pickS([0x8a3a3a,0x8a7a3a,0x3a5a8a,0x7a4a6a,0x4a7a6a]));
{ const g=new THREE.Group(); g.position.set(135,0,-10); scene.add(g); for(const s of[-1,1]) for(const t of[-1,1]) cyl(.1,.1,3.5,0x9a948a,s*1,1.75,t*1,g,6); box(2.8,.2,2.8,0x9a948a,0,3.5,0,g); rbox(2.6,1.6,2.6,.1,0x8a3030,0,4.4,0,g); box(3,.25,3,0xb8b2a4,0,5.3,0,g); pillars.push({x:135,z:-10,r:1.6}); const s=sign('LIFEGUARD',2.2,.5,{bg:'#d8d2c4',fg:'#8a2020'}); place(s,0,4.5,1.32,0,g); }
for(let i=0;i<4;i++) parkedCar(-96+i*12,14,0,pickS([0x8a4a4a,0x4a7a74,0x9a8a4a,0x6a5a80,0x6a6e70]));
parkedCar(38,-20,Math.PI/2,0xb8b4ac);
// ---------- the ugly part : trash, junk, wires, stains
for(const D of DUMPSTERS){ const s=Math.abs(Math.sin(D.g.rotation.y))>.7; for(const side of[-1,1]){ const bx=D.x+(s?0:side*2.6), bz=D.z+(s?side*2.6:0); if(rnd()<.8) bagPile(bx,bz,Math.floor(RS(2,6))); } }
for(const [x,z,n] of [[-26.5,-28,4],[19.4,-27,3],[36,-28.5,5],[-92,31.5,4],[-58.8,30,3],[-40,30.5,4],[-22,30,3],[9,30.5,5],[40.5,35,3],[-36.8,-13,3],[-104,-12,2],[46.5,-12.5,3],[-61,-46,3],[17,-34,4],[-1.5,-44,5],[30,-44,3],[60,-9.4,3],[64,-38,4],[-127,-38,3],[-80,-48,2],[-31.5,52,3]]) bagPile(x,z,n);
mattress(-96.4,33.2,0); mattress(5.8,-45.6,Math.PI); mattress(40.4,30.4,-1.2,false);
cart(-70,29,1.2); cart(19.4,-10,2.4); cart(-20.3,-42,0); cart(120,30,.6);
tires(12,32.5,3); tires(-20,-44,4); tires(-100,31,2);
boxes(0.5,33,4); boxes(-12.5,-43,3); boxes(41,-28,3);
burntCar(35.5,31,1.3);
{ const ps=[]; for(let x=-20;x<=39.1;x+=14.75) ps.push(pole(x,-44.8)); for(let i=0;i<ps.length-1;i++){ const a=ps[i], b=ps[i+1]; for(const o of[-.7,0,.7]) wire({x:a.x+o,y:a.y,z:a.z},{x:b.x+o,y:b.y,z:b.z},.6+Math.abs(o)*.2); } }
{ const ps=[pole(-104,10),pole(-104,30),pole(-104,50)]; for(let i=0;i<2;i++) for(const o of[-.7,.7]) wire({x:ps[i].x+o,y:7.9,z:ps[i].z},{x:ps[i+1].x+o,y:7.9,z:ps[i+1].z},.8); }
// sneakers on the wire, because of course
{ const sm=MC(0xd8d4cc); for(const s of[-1,1]){ const k=box(.12,.1,.3,sm,4.6+s*.12,7.0,-44.8); k.rotation.x=1.2; } }
// decals : stains on sidewalks, puddles and potholes on the streets
for(let i=0;i<70;i++){ const b=pickS(BLOCKS); const x=RS(b.x0+1,b.x1-1), z=RS(b.z0+1,b.z1-1); if(inSolid(x,z,.6)) continue; decal(STAIN,x,z,RS(.8,2.4)); }
for(let i=0;i<26;i++){ const v=rnd()<.5; const x=v?pickS(XS)+RS(-5,5):RS(-130,90), z=v?RS(-100,100):pickS(HZ)+RS(-5,5); decal(rnd()<.55?HOLE:PUDDLE,x,z,RS(.8,2.2)); }
// litter : one instanced mesh, hundreds of bits on every block
{ const n=900, cols=[0xd8d4c8,0xb8b0a0,0x8a2a22,0x2a4a8a,0x4a6a2a,0xc8a040,0x1a1a1a,0x6a6a66];
  const geo=new THREE.BoxGeometry(.18,.03,.12), im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial(),n); const mtx=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let i=0;i<n*3&&k<n;i++){ const onBeach=rnd()<.12; const b=pickS(BLOCKS); const x=onBeach?RS(108,150):RS(b.x0+.3,b.x1-.3), z=onBeach?RS(-95,95):RS(b.z0+.3,b.z1-.3); if(inSolid(x,z,.1)) continue;
    e.set(RS(-.3,.3),rnd()*6,RS(-.3,.3)); q.setFromEuler(e); const s=RS(.6,1.6); mtx.compose(new THREE.Vector3(x,groundAt(x,z)+.03,z),q,new THREE.Vector3(s,s*RS(.8,3),s)); im.setMatrixAt(k,mtx); im.setColorAt(k,c.setHex(pickS(cols))); k++; }
  im.count=k; im.receiveShadow=true; scene.add(im); }
// map edges
solid(WORLD.x0-10,WORLD.z0-10,WORLD.x0,WORLD.z1+10,6); solid(WORLD.x0-10,WORLD.z0-10,WORLD.x1+10,WORLD.z0,6);
solid(WORLD.x0-10,WORLD.z1,WORLD.x1+10,WORLD.z1+10,6); solid(WORLD.x1,WORLD.z0-10,WORLD.x1+10,WORLD.z1+10,6);
const GARAGE=[ {id:0,name:"Bev's garage sale",x:-96.5,z:-11.2,ry:0,...garageSale(-96.5,-11.2,0,0),stock:[],open:[8,16]},
               {id:1,name:"Ray's garage sale",x:-14.5,z:65.2,ry:0,...garageSale(-14.5,65.2,0,1),stock:[],open:[8,16]} ];
const zoneOf=(x,z)=> x>OCEAN_X-RW/2?'beach': (x<-30&&z>0&&z<75)?'motel': (x>50)?'beachstreet':'hood';

// ---------- the BASEMENT (interior, far away, dollhouse cut-away)
const BX=800, BZ=800;
const basement=new THREE.Group(); basement.position.set(BX,0,BZ); scene.add(basement);
const B={w:16,d:11};
{ const fl=canvasTex(128,128,(g,W,H)=>{ g.fillStyle='#6f6a5c'; g.fillRect(0,0,W,H); for(let i=0;i<4;i++) for(let j=0;j<4;j++){ g.fillStyle=(i+j)%2?'#7a7464':'#645e50'; g.fillRect(i*32,j*32,32,32);} for(let i=0;i<10;i++){ g.fillStyle=`rgba(50,40,15,${.15+Math.random()*.25})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*12,4+Math.random()*8,0,0,7); g.fill(); } speckle(g,W,H,1500,.15,false); });
  fl.wrapS=fl.wrapT=THREE.RepeatWrapping; fl.repeat.set(4,3);
  const f=new THREE.Mesh(new THREE.BoxGeometry(B.w,.3,B.d),TM({map:fl})); f.position.y=-.15; f.receiveShadow=true; basement.add(f);
  const wallT=canvasTex(128,64,(g,W,H)=>{ g.fillStyle='#8f887a'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(0,0,0,.18)'; for(let y=0;y<H;y+=8){ for(let x=(y/8)%2*8;x<W;x+=16){ g.strokeRect(x,y,16,8);} } for(let i=0;i<8;i++){ g.fillStyle=`rgba(50,60,25,${.12+Math.random()*.2})`; g.fillRect(Math.random()*W,Math.random()*H*.6,6,H*.5);} speckle(g,W,H,800,.15,false); });
  wallT.wrapS=wallT.wrapT=THREE.RepeatWrapping; wallT.repeat.set(3,1);
  const wm=TM({map:wallT});
  mk(new THREE.BoxGeometry(B.w,4.2,.4),wm,0,2.1,-B.d/2,basement); mk(new THREE.BoxGeometry(.4,4.2,B.d),wm,-B.w/2,2.1,0,basement); mk(new THREE.BoxGeometry(.4,4.2,B.d),wm,B.w/2,2.1,0,basement);
  mk(new THREE.BoxGeometry(B.w,.7,.3),wm,0,.35,B.d/2,basement);
  mk(new THREE.BoxGeometry(2.4,.8,.1),GLASS,-3,3.4,-B.d/2+.25,basement);
  cyl(.12,.12,B.w-.6,0x5a5c5e,0,3.8,-B.d/2+.5,basement,8).rotation.z=Math.PI/2; cyl(.09,.09,4,0x7a5030,B.w/2-.5,2,-B.d/2+.5,basement,8);
  cyl(.02,.02,1,0x222222,0,4.2,0,basement,4); sph(.18,LAMP,0,3.6,0,basement);
  rbox(2.4,.5,4.2,.1,0x4a4036,-6.4,.25,-2.8,basement); rbox(2.2,.25,4,.12,0xa89a80,-6.4,.6,-2.8,basement); rbox(1.5,.25,.8,.12,0xb8b0a0,-6.4,.82,-4.3,basement);
  rbox(2.25,.12,2.4,.06,0x3a4a5a,-6.4,.78,-2,basement);
  rbox(4,.8,1.6,.25,0x5a4630,-3.2,.4,3.2,basement); rbox(4,1.2,.5,.2,0x4a3a26,-3.2,1,3.9,basement); for(const s of[-1,1]) rbox(.5,1,1.6,.2,0x4a3a26,-3.2+s*2.05,.7,3.2,basement);
  rbox(1.4,.5,.9,.1,0x3a2e22,-3.2,.25,.2,basement); const tv=rbox(1.8,1.1,.8,.12,0x1a1a1a,-3.2,1.05,.2,basement); const scr=box(1.5,.8,.05,new THREE.MeshBasicMaterial({color:0x5a8aa8}),0,0,-.43,tv); scr.castShadow=false; tv.rotation.y=Math.PI;
  rbox(3.4,.15,1.8,.05,0x7a5c3a,2.5,1.25,-3.6,basement); for(const s of[-1,1]) for(const t of[-1,1]) box(.12,1.2,.12,0x5a4428,2.5+s*1.55,.6,-3.6+t*.75,basement);
  rbox(1,.12,1,.05,0x7a5c3a,2.5,.75,-2.1,basement); box(1,1,.12,0x7a5c3a,2.5,1.25,-1.6,basement); for(const s of[-1,1]) for(const t of[-1,1]) box(.09,.75,.09,0x5a4428,2.5+s*.42,.37,-2.1+t*.42,basement);
  for(let i=0;i<3;i++) rbox(1.2,.9+i*.2,1.1,.05,i%2?0x8a6a44:0x9a7a50,4.2+i*1.3,.45+i*.1,4.7,basement);
  for(let i=0;i<7;i++) box(2,.3+i*.42,.85,0x6a5c4a,6.6,(.3+i*.42)/2,1.2-i*.85,basement); box(1.8,2.6,.2,0x3a2e22,6.6,4.2,-5.3,basement);
  for(let i=0;i<3;i++) rbox(.9,.1,.9,.02,0xa8844a,0.5+i*.4,.05+i*.1,4.2-i*.2,basement);
  rbox(1.6,.6,1.2,.3,0x5a6a7a,-2.6,.3,-4.4,basement);
  for(const [x,z] of [[-7.2,4.4],[-.4,-4.9],[1.2,4.6]]){ const b=new THREE.Mesh(BAGGS[1],BAGM[0]); b.position.set(x,.11,z); b.rotation.y=x; basement.add(b); }
  const ss=sign('SDF',1.6,1,{bg:'#efe9df',fg:'#2b2926',font:'Tinos,"Times New Roman",serif',stretch:1.5,clean:true}); place(ss,0,2.6,-B.d/2+.22,0,basement);
}
const machineSpot=new THREE.Group(); machineSpot.position.set(2.5,1.33,-3.7); basement.add(machineSpot);
function buildMachine(pro){ machineSpot.clear(); const c=pro?0x2b4c70:0xc8c2b0; rbox(1.4,.5,.6,.1,c,0,.25,0,machineSpot); rbox(.35,.9,.5,.1,c,-.5,.7,0,machineSpot); rbox(1.2,.3,.5,.1,c,-.05,1.05,0,machineSpot); cyl(.04,.04,.45,0x999999,.45,.7,0,machineSpot,6); sph(.12,0x222222,-.62,.95,.3,machineSpot); }
const ghostSpot=mk(new THREE.BoxGeometry(1.5,.05,.7),new THREE.MeshBasicMaterial({color:0xffe14d,transparent:true,opacity:.6}),2.5,1.36,-3.7,basement);
const BPOI={ exit:{x:BX+6.6,z:BZ+2.5}, machine:{x:BX+2.5,z:BZ-1.4}, stash:{x:BX+4.6,z:BZ+3.4}, couch:{x:BX-3.2,z:BZ+1.7}, tv:{x:BX-1.4,z:BZ+.2}, bed:{x:BX-4.6,z:BZ-2.8} };
const IN_SOLIDS=[
  [-B.w/2-1,-B.d/2-1,B.w/2+1,-B.d/2+.25],[-B.w/2-1,-B.d/2,-B.w/2+.25,B.d/2+1],[B.w/2-.25,-B.d/2,B.w/2+1,B.d/2+1],[-B.w/2,B.d/2-.2,B.w/2,B.d/2+1],
  [-7.6,-5,-5.2,-.6],[-5.3,2.3,-1.1,4.5],[-4,-.3,-2.4,.7],[.7,-4.6,4.3,-2.7],[3.5,4.1,7.6,5.5],[5.6,-5.5,7.6,1.65],
].map(([a,b,c,d])=>solid(BX+a,BZ+b,BX+c,BZ+d,4));

// ----- 03_actors.js
// ===================== 03 ACTORS : semi-realistic people (PS2-style) + cars
const _geo={};
const G=(k,f)=>_geo[k]||(_geo[k]=f());
// cylinder whose front (+z) sits at u=.5 of the texture
const CYL=(rt,rb,h,seg=12,open=false)=>G(`c|${rt}|${rb}|${h}|${seg}|${open}`,()=>new THREE.CylinderGeometry(rt,rb,h,seg,1,open,Math.PI,Math.PI*2));
function part(geo,mat,x,y,z,p,shadow=true){ const m=new THREE.Mesh(geo,typeof mat==='number'?MC(mat):mat); m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=false; p.add(m); return m; }
function torsoGeo(female){ return G('torso'+(female?'f':'m'),()=>{ const R=female?[.172,.162,.14,.142,.156,.162,.158,.124,.064]:[.17,.16,.15,.158,.17,.18,.178,.138,.07]; return new THREE.LatheGeometry(R.map((r,i)=>new THREE.Vector2(r,i*.58/(R.length-1))),18,Math.PI,Math.PI*2); }); }
const SHOE_C=[0x1e1e1e,0xd8d4cc,0x5a3a24,0x2a2f3a,0x8a1f1f];

// o: {skin,shirt,pants,shoes,hair,hairStyle,hat,hatC,build,female,top,bottom,inner,eye,beard,age,chain,shades,gang}
function makePerson(o={}){
  const g=new THREE.Group(); const u=g.userData; u.o=o;
  const female=!!o.female, big=o.build==='big', thin=o.build==='thin';
  const sx=(female?1.0:1.12)*(big?1.18:thin?.92:1), sz=big?.86:.66;
  const body=new THREE.Group(); g.add(body); u.body=body;
  const skin=MC(o.skin), shirtM=texMat('shirt|'+[o.top,o.shirt,o.inner,o.print].join(),shirtTex(o)), sleeveM=texMat('sleeve|'+[o.top,o.shirt].join(),sleeveTex(o)), pantsM=texMat('pants|'+[o.bottom,o.pants].join(),pantsTex(o));
  const shoeM=MC(o.shoes??0x1e1e1e), soleM=MC(0xcfc9be);
  const shortsLegs=o.bottom==='shorts'||o.bottom==='jorts';
  // pelvis + legs
  const pelvis=part(CYL(.15,.148,.16,14),pantsM,0,.97,0,body); pelvis.scale.set(sx,1,sz); u.pelvis=pelvis;
  const legs=[];
  for(const s of[-1,1]){
    const L=new THREE.Group(); L.position.set(s*.088*sx,.93,0); body.add(L);
    const th=part(CYL(.074*(big?1.15:1),.056,.45),pantsM,0,-.225,0,L);
    const knee=new THREE.Group(); knee.position.y=-.45; L.add(knee);
    const sh=part(CYL(.054,.04,.43),shortsLegs?skin:pantsM,0,-.215,0,knee);
    const shoe=part(G('shoe',()=>new RoundedBoxGeometry(.1,.075,.25,2,.03)),shoeM,0,-.442,.045,knee);
    part(G('sole',()=>new THREE.BoxGeometry(.104,.02,.255)),soleM,0,-.47,.045,knee,false);
    L.userData={th,sh,knee}; legs.push(L);
  }
  // torso
  const torso=part(torsoGeo(female),shirtM,0,1.0,0,body); torso.scale.set(sx,1,sz); u.torso=torso;
  // arms
  const arms=[], hands=[];
  const longSl=['long','jacket','plaid','hoodie','camo','track'].includes(o.top);
  for(const s of[-1,1]){
    const A=new THREE.Group(); A.position.set(s*(.15*sx+.012),1.47,0); A.rotation.z=s*.085; body.add(A);
    const shoulder=part(G('shoulder',()=>new THREE.SphereGeometry(.057,12,8)),o.top==='tank'?skin:sleeveM,-s*.008,.004,0,A); shoulder.scale.set(1.12,1,1.08);
    const up=part(CYL(.05,.043,.29),longSl?sleeveM:skin,0,-.145,0,A);
    const sleeve=o.top==='tank'||longSl?null:part(CYL(.064,.059,.15,12,true),sleeveM,0,-.07,0,A);
    const elbow=new THREE.Group(); elbow.position.y=-.29; A.add(elbow);
    const fore=part(CYL(.042,.033,.26),longSl?sleeveM:skin,0,-.13,0,elbow);
    const hand=new THREE.Group(); hand.position.y=-.27; elbow.add(hand);
    part(G('hand',()=>new RoundedBoxGeometry(.055,.1,.032,2,.014)),skin,0,-.04,0,hand); part(G('thumb',()=>new THREE.BoxGeometry(.018,.045,.02)),skin,-s*.03,-.02,.012,hand,false);
    A.userData={up,fore,sleeve,elbow,hand,shoulder}; arms.push(A); hands.push(hand);
  }
  part(CYL(.047,.052,.11),skin,0,1.6,0,body);
  // head
  const head=new THREE.Group(); head.position.y=1.725; body.add(head); u.head=head;
  const skull=part(G('skull',()=>new THREE.SphereGeometry(.1,24,18)),texMat('face|'+[o.skin,o.hair,o.hairStyle,o.eye,o.beard,o.female,o.age].join(),faceTex(o)),0,0,0,head); skull.scale.set(.9,1.15,1); u.skull=skull;
  const nose=part(G('nose',()=>new THREE.CylinderGeometry(.004,.013,.046,4,1)),skin,0,-.016,.094,head,false); nose.rotation.x=-.3; nose.scale.set(.9,1,.85);
  for(const s of[-1,1]){ const e=part(G('ear',()=>new THREE.SphereGeometry(.03,8,6)),skin,s*.088,-.005,-.006,head,false); e.scale.set(.35,1,.7); }
  const hairG=new THREE.Group(); head.add(hairG); u.hairG=hairG; buildHair(hairG,o);
  const hat=new THREE.Group(); head.add(hat); u.hat=hat;
  if(o.hat) buildHat(hat,o.hat,o.hatC,null,u);
  const bag=new THREE.Group(); body.add(bag); u.bag=bag;
  if(o.chain){ const ch=part(G('chain',()=>new THREE.TorusGeometry(.085,.007,6,22)),new THREE.MeshPhongMaterial({color:0xd8b040,shininess:80,specular:0x886622}),0,1.5,.035*sz/.66,body,false); ch.rotation.x=1.25; ch.scale.set(sx*.9,1,1); }
  if(o.shades){ const sm=new THREE.MeshPhongMaterial({color:0x0c0c0e,shininess:90,specular:0x666666}); for(const s of[-1,1]) part(G('lens',()=>new THREE.BoxGeometry(.04,.02,.008)),sm,s*.031,.008,.101,head,false); part(G('bridge',()=>new THREE.BoxGeometry(.1,.006,.006)),sm,0,.014,.101,head,false); }
  Object.assign(u,{legs,arms,hands,phase:Math.random()*6,punchT:0,base:{shirt:o.shirt,pants:o.pants}});
  return g;
}
function hairMat(o,style){ return texMat('hairm|'+o.hair+'|'+style,hairTex(o.hair??0x2a1d14,style)); }
function buildHair(h,o){
  h.clear(); const st=o.hairStyle||'short'; if(st==='bald') return;
  const hm=hairMat(o,st==='afro'?'afro':'s');
  const top=(m)=>{ m.userData.top=true; return m; };
  if(st==='afro'){ const a=top(part(G('afro',()=>new THREE.SphereGeometry(.128,16,12,0,Math.PI*2,0,Math.PI*.62)),hm,0,.03,-.02,h)); a.rotation.x=-.5; a.scale.set(1,1,1.02); return; }
  const shell=top(part(G('hshell',()=>new THREE.SphereGeometry(.1,18,10,0,Math.PI*2,0,Math.PI*.44)),hm,0,.006,-.004,h)); shell.scale.set(.97,1.2,1.07); shell.rotation.x=-.34;
  if(st==='long'){ const b=part(G('hlong',()=>new RoundedBoxGeometry(.19,o.female?.26:.18,.04,2,.015)),hm,0,o.female?-.11:-.07,-.083,h); b.rotation.x=.12; for(const s of[-1,1]){ const sd=part(G('hside',()=>new RoundedBoxGeometry(.03,.16,.07,2,.01)),hm,s*.088,-.04,-.03,h); } }
  if(st==='bun') top(part(G('bun',()=>new THREE.SphereGeometry(.042,10,8)),hm,0,.085,-.085,h));
  if(st==='spiky') for(let i=0;i<6;i++){ const k=top(part(G('spike',()=>new THREE.ConeGeometry(.022,.055,5)),hm,(i%3-1)*.035,.11,(Math.floor(i/3)-.5)*.05,h)); k.rotation.z=(i%3-1)*.4; }
  if(st==='mohawk'){ const m=top(part(G('mohawk',()=>new THREE.BoxGeometry(.028,.07,.2)),hm,0,.11,-.015,h)); m.rotation.x=.2; }
}
function setHairTop(u,vis){ u.hairG.children.forEach(m=>{ if(m.userData.top) m.visible=vis; }); }
function plainTuqueTex(col,part){ return ctex(`ptuque|${col}|${part}`,256,part==='cuff'?48:128,(g,W,H)=>{ drawFabric(g,0,0,W,H,'cotton',col); drawFabric(g,0,0,W,H,'knit',null);
  if(part==='cuff'){ g.fillStyle='rgba(0,0,0,.2)'; g.fillRect(0,0,W,3); g.fillRect(0,H-3,W,3); g.fillStyle='#efe9df'; g.fillRect(W/2-15,H*.22,30,H*.56); drawSDF(g,W/2,H*.5,H*.42,'#2b2926',1.5); } }); }
// hats. p = an SDF piece (or null for ordinary hats)
function buildHat(h,type,col,p,u){
  h.clear(); u=u||h.parent?.parent?.parent?.userData;
  if(type==='tuque'){
    const crownM=p?pieceMat('tq|'+p.fab[0],tuqueTex(p,'crown'),p.fab[0]):texMat('ptq|'+col,plainTuqueTex(col??0xb3261e,'crown'));
    const cuffM=p?pieceMat('tqc|'+p.fab[0],tuqueTex(p,'cuff'),p.fab[0]):texMat('ptqc|'+col,plainTuqueTex(col??0xb3261e,'cuff'));
    const crown=part(G('tqcrown',()=>new THREE.SphereGeometry(.108,22,12,Math.PI,Math.PI*2,0,Math.PI*.5)),crownM,0,.04,-.006,h); crown.scale.set(.96,1.22,1.06);
    const cuff=part(CYL(.1,.104,.05,22,true),cuffM,0,.045,-.004,h); cuff.scale.set(.96,1,1.07);
    if(u) setHairTop(u,false); return; }
  if(type==='balaclava'){
    const m=p?texMat('bala|'+p.fab[0],balaTex(p),{alpha:true}):texMat('bala|plain',balaTex({fab:['nylon']}),{alpha:true});
    const s=part(G('bala',()=>new THREE.SphereGeometry(.104,24,16)),m,0,0,.002,h); s.scale.set(.93,1.16,1.03);
    const nm=p?pieceMat('fab|'+p.fab[0]+'|c',fabTex(p.fab[0],FABRICS[p.fab[0]].c,true),p.fab[0]):MC(0x222222);
    part(CYL(.056,.068,.12,14,true),nm,0,-.14,0,h);
    if(u) u.hairG.visible=false; return; }
  if(u) setHairTop(u,false);
  if(type==='cap'){ const c=mute(col??0x2d3436), m=texMat('cap|'+c,fabTex('cotton',c));
    const cr=part(G('capcrown',()=>new THREE.SphereGeometry(.106,18,10,0,Math.PI*2,0,Math.PI*.46)),m,0,.026,-.004,h); cr.scale.set(.94,1.1,1.04);
    const v=part(G('capbill',()=>new RoundedBoxGeometry(.14,.01,.09,1,.004)),m,0,.045,.1,h); v.rotation.x=.18; return; }
  if(type==='sunhat'){ const c=mute(col??0xd8c69a), m=texMat('straw|'+c,fabTex('twill',c)); part(CYL(.2,.2,.008,22),m,0,.07,0,h); part(CYL(.094,.1,.08,18),m,0,.11,0,h); return; }
  if(type==='fedora'){ const c=mute(col??0x2b2b2b), m=texMat('felt|'+c,fabTex('fleece',c)); part(CYL(.165,.165,.008,22),m,0,.075,0,h); part(CYL(.082,.094,.095,18),m,0,.125,0,h); part(CYL(.097,.097,.022,18),MC(0x151515),0,.088,0,h); return; }
}
// show an SDF piece on a person (clean fabric + the SDF mark)
function wearPiece(g,p){
  const u=g.userData; if(!p) return; const f0=p.fab[0], f1=p.fab[1]||f0, f2=p.fab[2]||f1;
  const fm=f=>pieceMat('fab|'+f+'|c',fabTex(f,FABRICS[f].c,true),f);
  if(p.pat==='tuque'||p.pat==='balaclava'){ u.hairG.visible=true; buildHat(u.hat,p.pat,null,p,u); }
  if(p.pat==='hoodie'){
    u.torso.material=pieceMat('hoodie|'+f0+'|'+f1+'|'+p.no,hoodieTex(p),f0);
    const sm=fm(f1); u.arms.forEach(a=>{ a.userData.up.material=sm; a.userData.fore.material=sm; a.userData.shoulder.material=sm; if(a.userData.sleeve) a.userData.sleeve.visible=false; });
    if(!u.hood){ const zb=-.118*u.torso.scale.z/.66; u.hood=part(G('hood',()=>new THREE.SphereGeometry(.13,16,10,0,Math.PI*2,0,Math.PI*.5)),fm(f2),0,1.5,zb,u.body); u.hood.rotation.x=-Math.PI/2; u.hood.scale.set(.95*u.torso.scale.x/1.12,.8,.5);
      for(const s of[-1,1]){ const d=part(CYL(.004,.004,.09,5),MC(0xe8e2d6),s*.042,1.49,.112*u.torso.scale.z/.66,u.body,false); d.rotation.x=-.1; } }
    else u.hood.material=fm(f2); }
  if(p.pat==='shorts'){ u.legs.forEach((L,i)=>{ L.userData.th.material=pieceMat('shorts|'+f0+'|'+f1+'|'+i,shortsTex(p,i===1),f0); L.userData.sh.material=MC(u.o.skin); }); u.pelvis.material=fm(f1); }
  if(p.pat==='tote'){ u.bag.clear(); const sx=u.torso.scale.x; const b=part(G('tote',()=>new RoundedBoxGeometry(.3,.34,.05,2,.012)),pieceMat('tote|'+f0+'|'+f1+'|'+p.no,toteTex(p),f0),.215*sx+.05,1.0,.03,u.bag); b.rotation.y=Math.PI/2*.15;
    const st=part(G('strap',()=>new THREE.BoxGeometry(.03,.6,.012)),fm(f1),.13*sx+.03,1.33,.03,u.bag,false); st.rotation.z=.32; }
  if(p.r>=4&&!u.aura){ u.aura=new THREE.Mesh(G('aura',()=>new THREE.TorusGeometry(.42,.02,6,28)),new THREE.MeshBasicMaterial({color:RARITY[p.r].hex,transparent:true,opacity:.55})); u.aura.rotation.x=Math.PI/2; u.aura.position.y=.06; g.add(u.aura); }
}
function animPerson(g,speed,dt,t){
  const u=g.userData; u.phase+=dt*(2.2+speed*1.45);
  const k=Math.min(1,speed/3.2), a=Math.sin(u.phase)*k*(.55+k*.15);
  u.legs[0].rotation.x=a; u.legs[1].rotation.x=-a;
  u.legs[0].userData.knee.rotation.x=Math.max(0,Math.sin(u.phase+1.4))*k*(.9+k*.4); u.legs[1].userData.knee.rotation.x=Math.max(0,Math.sin(u.phase+1.4+Math.PI))*k*(.9+k*.4);
  u.arms[0].rotation.x=-a*.75; u.arms[1].rotation.x=a*.75;
  for(const A of u.arms) A.userData.elbow.rotation.x=-(.12+k*.55);
  const breathe=speed<.1?Math.sin(t*1.8+u.phase)*.006:0;
  u.body.position.y=Math.abs(Math.cos(u.phase))*k*.045+breathe; u.torso.scale.y=1+breathe*.6;
  u.head.rotation.x=speed>4?.08:0;
  if(u.punchT>0){ u.punchT-=dt; const q=Math.sin((1-u.punchT/.28)*Math.PI); u.arms[1].rotation.x=-1.55*q; u.arms[1].userData.elbow.rotation.x=-.1; u.body.rotation.y=-.35*q; }
  else u.body.rotation.y=0;
}

// ---------- cars
function makeCar(color,type='sedan'){
  const g=new THREE.Group(); const body=new THREE.Group(); g.add(body); g.userData.body=body;
  const van=type==='van', police=type==='police', minoune=type==='minoune';
  const L=van?5:4.4, W=2.05, H=van?1.15:.75;
  const paint=new THREE.MeshPhongMaterial({color:dirty(color,1.05),shininess:minoune?6:28,specular:0x222222});
  const glass=new THREE.MeshPhongMaterial({color:0x151b22,shininess:90,specular:0x667788});
  const lower=mk(new RoundedBoxGeometry(W,H,L,3,.16),paint,0,.55+H/2,0,body);
  if(van){ mk(new RoundedBoxGeometry(W-.06,1.15,L*.72,3,.16),paint,0,2.3,-.5,body);
    const ws=mk(new THREE.BoxGeometry(W-.2,.7,.08),glass,0,2.2,L*.5-.95,body); ws.rotation.x=-.25;
    for(const s of[-1,1]) mk(new THREE.BoxGeometry(.05,.55,2.2),glass,s*(W/2-.02),2.25,-.6,body);
    const sd=sign('SDF',1.6,.7,{bg:'#efe9df',fg:'#2b2926',font:'Tinos,"Times New Roman",serif',stretch:1.5}); for(const s of[-1,1]) place(sd.clone(),s*(W/2+.03),1.4,-.6,s*Math.PI/2,body);
  } else {
    mk(new RoundedBoxGeometry(W-.25,.66,L*.5,3,.14),paint,0,.55+H+.3,-.25,body);
    for(const s of[-1,1]) mk(new THREE.BoxGeometry(.05,.42,L*.42),glass,s*(W/2-.12),.55+H+.33,-.25,body);
    const fw=mk(new THREE.BoxGeometry(W-.5,.44,.05),glass,0,.55+H+.33,L*.25-.27,body); fw.rotation.x=-.35;
    const bw=mk(new THREE.BoxGeometry(W-.5,.42,.05),glass,0,.55+H+.33,-L*.25-.23,body); bw.rotation.x=.35;
  }
  const chrome=new THREE.MeshPhongMaterial({color:0x8a8a86,shininess:60,specular:0x999999});
  mk(new THREE.BoxGeometry(W+.05,.2,.22),minoune?MC(0x3a3a38):chrome,0,.6,L/2+.02,body); mk(new THREE.BoxGeometry(W+.05,.2,.22),minoune?MC(0x3a3a38):chrome,0,.6,-L/2-.02,body);
  const hl=[]; for(const s of[-1,1]){ hl.push(mk(new THREE.BoxGeometry(.38,.16,.06),LAMP,s*.65,.88,L/2+.02,body)); box(.36,.15,.05,MB(0x6a1414),s*.65,.9,-L/2-.03,body); }
  mk(new THREE.BoxGeometry(.5,.12,.02),MC(0xc8c2a8),0,.7,-L/2-.14,body);
  const wheels=[];
  for(const sx of[-1,1]) for(const sz of[-1,1]){
    const w=new THREE.Group(); w.position.set(sx*(W/2-.12),.42,sz*(L/2-.85)); body.add(w);
    const t=cyl(.42,.42,.3,0x161616,0,0,0,w,16); t.rotation.z=Math.PI/2; const hub=cyl(.2,.2,.32,minoune?0x5a5650:0x9a9ea4,0,0,0,w,10); hub.rotation.z=Math.PI/2;
    wheels.push(w);
  }
  if(minoune){ for(let i=0;i<7;i++){ const r=box(RS(.3,.8),RS(.15,.4),.03,0x6a3a1a,(rnd()<.5?-1:1)*(W/2+.01),.6+RS(0,.5),RS(-1.8,1.8),body); r.rotation.y=Math.PI/2; } mk(new RoundedBoxGeometry(.22,.5,1,1,.04),MC(0x8a9aa0),W/2-.05,1.0,.9,body); }
  if(police){ const bar=box(1.2,.14,.32,0x1a1a1a,0,.55+H+.7,-.25,body); const r=box(.55,.18,.3,MB(0xff2a2a),-.3,.1,0,bar), b=box(.55,.18,.3,MB(0x2a6bff),.3,.1,0,bar); g.userData.lights=[r,b];
    box(W+.02,.3,L*.5,0x141414,0,.85,0,body); const s=sign('POLICE',1.6,.4,{bg:'#e8e8e4',fg:'#111111',border:null}); for(const sx of[-1,1]) place(s.clone(),sx*(W/2+.04),1.05,0,sx*Math.PI/2,body); }
  Object.assign(g.userData,{wheels,hl,L,W});
  return g;
}

// ----- 04_state.js
// ===================== 04 STATE : money, bag, stash, pieces, levels
const S={
  name:'Kid', money:50, xp:0, lvl:1, abs:1440+8*60, day:1, time:8*60, uid:1,
  bag:[], stash:[], has:{}, machine:'none', // none | bag | placed
  patterns:['tuque'], wear:{head:null,body:null,legs:null,bag:null},
  pieceNo:0, orders:[], gang:{power:100,status:'active'}, wanted:0,
  goals:{}, van:false, demoEnded:false, stats:{sold:0,earned:0,sewn:0,dug:0},
  lastMeeting:0, inside:false, hp:100, tips:{},
};
const pad3=n=>String(n).padStart(3,'0');
const bagCap=()=>8+(S.has.backpack?4:0)+(hasPerk('pockets')?4:0);
const stashCap=()=>12+(S.has.shelf?12:0);
function makeFabric(fab,r){ return {kind:'fab',id:S.uid++,fab,r}; }
function makePiece(pat,fabItems,q){
  const fab=fabItems.map(f=>f.fab), r=Math.max(...fabItems.map(f=>f.r));
  const combo=PATTERNS[pat].need>1?comboOf(fab):null;
  let value=PATTERNS[pat].base*RARITY[r].mult*(.8+q*.15)*(combo?1.25:1);
  S.pieceNo++;
  return {kind:'piece',id:S.uid++,pat,fab,r,q,combo,value:Math.round(value),no:S.pieceNo};
}
const QUAL=['Rough','Clean','Perfect'];
function itemName(it){ return it.kind==='fab'?`${RARITY[it.r].n} ${FABRICS[it.fab].n}`:`${FABRICS[it.fab[0]].n} ${PATTERNS[it.pat].n}`; }
function itemTag(it){ return it.kind==='piece'?`SDF N°${pad3(it.no)}`:'fabric'; }
function chip(it){ const bg=rcol(it.r); return `<span class="chip" style="background:${bg}">${RARITY[it.r].n}</span>`; }
function swatch(it){ const fabs=it.kind==='fab'?[it.fab]:it.fab; return `<span class="sw">${fabs.map(f=>`<i style="background:${fabHex(f)}"></i>`).join('')}</span>`; }
function addToBag(it,quiet){ if(S.bag.length>=bagCap()){ if(!quiet) toast('Your bag is full. Drop things in your stash at home.','bad'); return false; } S.bag.push(it); return true; }
function removeItem(list,it){ const i=list.indexOf(it); if(i>=0) list.splice(i,1); }
function addMoney(n){ S.money=Math.max(0,S.money+n); if(n>0){ S.stats.earned+=n; } flashMoney(n); }
function addXP(n){
  S.xp+=n;
  while(S.lvl<XPL.length-1 && S.xp>=XPL[S.lvl+1]){
    S.lvl++; SFX.good();
    const un=[...Object.keys(FABRICS).filter(k=>FABRICS[k].lvl===S.lvl).map(k=>FABRICS[k].n+' fabric'),
              ...Object.keys(PATTERNS).filter(k=>PATTERNS[k].lvl===S.lvl).map(k=>PATTERNS[k].n+' pattern (Sew & Sew)'),
              ...Object.keys(EQUIP).filter(k=>EQUIP[k].lvl===S.lvl).map(k=>EQUIP[k].n)];
    toast(`<b>LEVEL ${S.lvl}</b> Thrift odds got better.${un.length?'<br>Unlocked: '+un.join(', '):''}`,'level',7000);
  }
}
const lvlProgress=()=>{ const a=XPL[S.lvl], b=XPL[Math.min(S.lvl+1,XPL.length-1)]; return b>a?(S.xp-a)/(b-a):1; };
function wornPieces(){ return Object.values(S.wear).filter(Boolean); }
function hasPerk(k){ return wornPieces().some(p=>perkOf(p)===k); }
// clock
const absT=()=>S.abs;
function advanceTime(min){ const h0=Math.floor(S.abs/60); S.abs+=min; S.day=Math.floor(S.abs/1440); S.time=S.abs%1440; const h1=Math.floor(S.abs/60); for(let h=h0+1;h<=h1;h++) hourTick(h%24); }
const hourOf=()=>Math.floor(S.time/60)%24;
const isNight=()=>{ const h=hourOf(); return h>=22||h<6; };
const clockStr=()=>{ const h=hourOf(), m=Math.floor(S.time%60); return `${String(h).padStart(2,'0')}:${String(Math.floor(m/10)*10).padStart(2,'0')}`; };
const openAt=(o)=>{ const h=hourOf(); return o[0]<o[1]?(h>=o[0]&&h<o[1]):(h>=o[0]||h<o[1]); };

// ----- 05_ui.js
// ===================== 05 UI : menus, dialog, reel, sewing, toasts, minimap, tag
const UI={menu:null,dlg:null,reel:null,sew:null,card:null,t0:0};
const uiOpen=()=>!!(UI.menu||UI.dlg||UI.reel||UI.sew||UI.card);

// ---------- toasts / prompt / hint
function toast(html,cls='',ms=4500){ const d=document.createElement('div'); d.className='toast '+cls; d.innerHTML=html; $('toasts').appendChild(d); while($('toasts').children.length>4) $('toasts').firstChild.remove(); setTimeout(()=>{ d.classList.add('out'); setTimeout(()=>d.remove(),500); },ms); }
let _prompt='';
function setPrompt(h){ if(h===_prompt) return; _prompt=h; $('prompt').innerHTML=h; $('prompt').classList.toggle('on',!!h); }
let hintT=0;
function hint(h,ms=7000){ $('hint').innerHTML=h; $('hint').classList.add('on'); hintT=ms/1000; }
let moneyFlashT=0, lastMoneyDelta=0;
function flashMoney(n){ moneyFlashT=.6; lastMoneyDelta=n; const d=document.createElement('div'); d.className='mdelta '+(n>=0?'up':'down'); d.textContent=(n>=0?'+':'-')+money(Math.abs(n)); $('hud').appendChild(d); setTimeout(()=>d.remove(),1200); }

// ---------- generic menu
function openMenu(spec){ UI.menu=spec; spec.sel=spec.sel||0; UI.t0=performance.now(); $('menu').classList.add('on'); renderMenu(); }
function closeMenu(){ const s=UI.menu; UI.menu=null; $('menu').classList.remove('on'); if(s&&s.onClose) s.onClose(); }
function renderMenu(){
  const s=UI.menu; if(!s) return; const v=s.build(s); s.items=v.items||[];
  s.sel=clamp(s.sel,0,Math.max(0,s.items.length-1));
  const P=$('menu');
  P.querySelector('.mtabs').innerHTML=s.tabs?s.tabs.map((t,i)=>`<span data-t="${i}" class="${i===s.tab?'on':''}">${t}</span>`).join(''):'';
  P.querySelector('h2').innerHTML=v.title||'';
  P.querySelector('.mtext').innerHTML=v.text||'';
  P.querySelector('.mitems').innerHTML=s.items.map((it,i)=>`<div class="mi ${i===s.sel?'sel':''} ${it.disabled?'dis':''} ${it.cls||''}" data-i="${i}">
     <div class="ml">${it.left?'<b class="arr">◀</b>':''}${it.label}${it.left?'<b class="arr">▶</b>':''}${it.sub?`<small>${it.sub}</small>`:''}</div>${it.right!=null?`<div class="mr">${it.right}</div>`:''}</div>`).join('')||'<div class="empty">Nothing here.</div>';
  P.querySelector('.mfoot').innerHTML=v.foot??`<kbd>↑↓</kbd> choose  <kbd>E</kbd> select  ${s.tabs?'<kbd>◀ ▶</kbd> tabs  ':''}<kbd>ESC</kbd> ${s.backLabel||'close'}`;
  const sel=P.querySelector('.mi.sel'); if(sel) sel.scrollIntoView({block:'nearest'});
}
function menuAct(i){ const s=UI.menu; const it=s.items[i]; if(!it) return; s.sel=i; if(it.disabled){ SFX.bad(); if(it.why) toast(it.why,'bad',2500); renderMenu(); return; } SFX.blip(); it.act&&it.act(); if(UI.menu===s) renderMenu(); }
function menuKey(code){
  const s=UI.menu; if(performance.now()-UI.t0<120) return;
  const it=s.items[s.sel];
  if(code==='ArrowUp'||code==='KeyW'){ s.sel=(s.sel-1+s.items.length)%Math.max(1,s.items.length); SFX.tick(); renderMenu(); }
  else if(code==='ArrowDown'||code==='KeyS'){ s.sel=(s.sel+1)%Math.max(1,s.items.length); SFX.tick(); renderMenu(); }
  else if(code==='ArrowLeft'||code==='KeyA'){ if(it&&it.left){ it.left(); SFX.tick(); renderMenu(); } else if(s.tabs){ s.tab=(s.tab-1+s.tabs.length)%s.tabs.length; s.sel=0; SFX.tick(); renderMenu(); } }
  else if(code==='ArrowRight'||code==='KeyD'){ if(it&&it.left){ it.rightAct(); SFX.tick(); renderMenu(); } else if(s.tabs){ s.tab=(s.tab+1)%s.tabs.length; s.sel=0; SFX.tick(); renderMenu(); } }
  else if(code==='Enter'||code==='Space'||code==='KeyE'){ menuAct(s.sel); }
  else if(code.startsWith('Digit')){ const n=+code.slice(5)-1; if(n>=0&&n<s.items.length) menuAct(n); }
  else if(code==='Escape'||code==='Backspace'||(code==='Tab'&&s.phone)){ if(s.back){ SFX.tick(); s.back(); } else closeMenu(); }
}
$('menu').addEventListener('click',e=>{ const t=e.target.closest('[data-t]'); if(t&&UI.menu){ UI.menu.tab=+t.dataset.t; UI.menu.sel=0; renderMenu(); return; }
  const m=e.target.closest('.mi'); if(m&&UI.menu){ const it=UI.menu.items[+m.dataset.i]; const arr=e.target.closest('.arr'); if(arr&&it&&it.left){ (arr.textContent==='◀'?it.left:it.rightAct)(); renderMenu(); return; } menuAct(+m.dataset.i); } });
$('menu').addEventListener('mousemove',e=>{ const m=e.target.closest('.mi'); if(m&&UI.menu&&UI.menu.sel!==+m.dataset.i){ UI.menu.sel=+m.dataset.i; renderMenu(); } });

// ---------- dialog
function say(name,text,choices=null){
  return new Promise(res=>{
    UI.dlg={res,choices,sel:0}; UI.t0=performance.now();
    $('dialog').querySelector('.dname').textContent=name; $('dialog').querySelector('.dtext').innerHTML=text;
    renderDlg(); $('dialog').classList.add('on');
  });
}
function renderDlg(){ const d=UI.dlg; $('dialog').querySelector('.dchoices').innerHTML=d.choices?d.choices.map((c,i)=>`<div class="dc ${i===d.sel?'sel':''}" data-i="${i}"><kbd>${i+1}</kbd> ${c}</div>`).join(''):'<div class="dnext"><kbd>E</kbd> continue</div>'; }
function closeDlg(i){ const d=UI.dlg; if(!d) return; UI.dlg=null; $('dialog').classList.remove('on'); d.res(i); }
function dlgKey(code){
  const d=UI.dlg; if(performance.now()-UI.t0<250) return;
  if(d.choices){
    if(code==='ArrowUp'||code==='KeyW'){ d.sel=(d.sel-1+d.choices.length)%d.choices.length; renderDlg(); SFX.tick(); }
    else if(code==='ArrowDown'||code==='KeyS'){ d.sel=(d.sel+1)%d.choices.length; renderDlg(); SFX.tick(); }
    else if(code==='Enter'||code==='Space'||code==='KeyE'){ SFX.blip(); closeDlg(d.sel); }
    else if(code.startsWith('Digit')){ const n=+code.slice(5)-1; if(n>=0&&n<d.choices.length){ SFX.blip(); closeDlg(n);} }
    else if(code==='Escape'){ closeDlg(d.choices.length-1); }
  } else if(['Enter','Space','KeyE','Escape'].includes(code)){ SFX.blip(); closeDlg(0); }
}
$('dialog').addEventListener('click',e=>{ const c=e.target.closest('.dc'); if(c) closeDlg(+c.dataset.i); else if(UI.dlg&&!UI.dlg.choices) closeDlg(0); });

// ---------- cinematic card
function card(big,small='',ms=2600){ return new Promise(res=>{ UI.card={res}; UI.t0=performance.now(); $('card').querySelector('.ck').innerHTML=big; $('card').querySelector('.ct').innerHTML=small; $('card').classList.add('on'); UI.card.timer=setTimeout(()=>closeCard(),ms); }); }
function closeCard(){ const c=UI.card; if(!c) return; clearTimeout(c.timer); UI.card=null; $('card').classList.remove('on'); setTimeout(c.res,250); }
function fade(on){ return new Promise(r=>{ $('fade').classList.toggle('on',on); setTimeout(r,380); }); }

// ---------- thrift reel (casino)
function reel(title,r,fab){
  return new Promise(res=>{
    UI.reel={res,done:false}; UI.t0=performance.now();
    const R=$('reel'); R.querySelector('.rtitle').innerHTML=title; R.querySelector('.rresult').innerHTML='';
    const strip=R.querySelector('.rstrip'); const N=34, WIN=30; const fabs=unlockedFabrics(S.lvl);
    let html=''; for(let i=0;i<N;i++){ let rr=i===WIN?r:rollRarity([40,30,16,9,4,1.2]); let ff=i===WIN?fab:pick(fabs); html+=`<div class="rc" style="--rc:${rcol(rr)}"><i style="background:${fabHex(ff)}"></i><b>${RARITY[rr].n}</b><small>${FABRICS[ff].n}</small></div>`; }
    strip.innerHTML=html; strip.style.transition='none'; strip.style.transform='translateX(0)';
    R.classList.add('on');
    const cw=112, off=R.querySelector('.rwin').clientWidth/2-cw/2-WIN*cw+R.querySelector('.rwin').clientWidth*0;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{ strip.style.transition='transform 2.7s cubic-bezier(.12,.75,.18,1)'; strip.style.transform=`translateX(${off+RS(-30,30)*0}px)`; }));
    let ticks=0; const tk=setInterval(()=>{ ticks++; if(ticks<26) SFX.tick(); },95);
    setTimeout(()=>{ clearInterval(tk); UI.reel.done=true; const rr=RARITY[r];
      R.querySelector('.rresult').innerHTML=`<span class="big" style="background:${rcol(r)}">${rr.n.toUpperCase()}</span> ${FABRICS[fab].n}${r>=3?'<em>!!!</em>':''}<div class="dnext"><kbd>E</kbd> continue</div>`;
      if(r>=2) SFX.rare(); else SFX.coin(); },2800);
  });
}
function reelKey(code){ if(!UI.reel.done) return; if(['Enter','Space','KeyE','Escape'].includes(code)){ const r=UI.reel; UI.reel=null; $('reel').classList.remove('on'); r.res(); } }

// ---------- sewing mini-game
const SEWG={};
function sewGame(title,stitches,zoneW){
  return new Promise(res=>{
    Object.assign(SEWG,{res,hits:0,tries:0,stitches,zoneW,x:0,dir:1,speed:1.15,lock:0});
    UI.sew=SEWG; UI.t0=performance.now();
    $('sew').querySelector('.stitle').innerHTML=title; newZone(); updSew(); $('sew').classList.add('on');
  });
}
function newZone(){ SEWG.z0=R(.1,.9-SEWG.zoneW); $('sew').querySelector('.szone').style.cssText=`left:${SEWG.z0*100}%;width:${SEWG.zoneW*100}%`; }
function updSew(){ $('sew').querySelector('.scount').innerHTML=Array.from({length:SEWG.stitches},(_,i)=>`<i class="${i<SEWG.tries?(SEWG.marks[i]?'ok':'no'):''}"></i>`).join(''); }
function sewKey(code){
  if(code!=='Space'&&code!=='KeyE'&&code!=='Enter') return; if(SEWG.lock>0||performance.now()-UI.t0<300) return;
  SEWG.marks=SEWG.marks||[]; const ok=SEWG.x>=SEWG.z0&&SEWG.x<=SEWG.z0+SEWG.zoneW; SEWG.marks[SEWG.tries]=ok; SEWG.tries++; if(ok){ SEWG.hits++; beep(1046,.08,'triangle',.05); } else beep(150,.15,'sawtooth',.05);
  updSew(); SEWG.lock=.35;
  if(SEWG.tries>=SEWG.stitches){ setTimeout(()=>{ UI.sew=null; $('sew').classList.remove('on'); const h=SEWG.hits; SEWG.marks=[]; SEWG.res(h); },450); } else { newZone(); SEWG.speed+=.18; }
}
function updateSew(dt){ if(!UI.sew) return; SEWG.lock-=dt; SEWG.x+=SEWG.dir*SEWG.speed*dt; if(SEWG.x>1){SEWG.x=1;SEWG.dir=-1;} if(SEWG.x<0){SEWG.x=0;SEWG.dir=1;} $('sew').querySelector('.sneedle').style.left=(SEWG.x*100)+'%'; }

// ---------- key routing for UI
function uiKey(code){
  if(UI.card){ if(performance.now()-UI.t0>400&&['Enter','Space','KeyE','Escape'].includes(code)) closeCard(); return true; }
  if(UI.reel){ reelKey(code); return true; }
  if(UI.sew){ sewKey(code); return true; }
  if(UI.dlg){ dlgKey(code); return true; }
  if(UI.menu){ menuKey(code); return true; }
  return false;
}

// ---------- minimap
const MAPK=2; // px per unit for the static map
const mapImg=document.createElement('canvas');
function buildStaticMap(){
  const W=(WORLD.x1-WORLD.x0+80)*MAPK, H=(WORLD.z1-WORLD.z0)*MAPK; mapImg.width=W; mapImg.height=H; const g=mapImg.getContext('2d');
  const X=x=>(x-WORLD.x0)*MAPK, Z=z=>(z-WORLD.z0)*MAPK;
  g.fillStyle='#57573a'; g.fillRect(0,0,W,H);
  g.fillStyle='#a89a78'; g.fillRect(X(OCEAN_X+RW/2),0,X(160)-X(OCEAN_X+RW/2),H);
  g.fillStyle='#2f555e'; g.fillRect(X(152),0,W,H);
  g.fillStyle='#8f8a80'; for(const b of BLOCKS) g.fillRect(X(b.x0),Z(b.z0),(b.x1-b.x0)*MAPK,(b.z1-b.z0)*MAPK);
  g.fillStyle='#36353a'; for(const x of [...VX,OCEAN_X]) g.fillRect(X(x-RW/2),0,RW*MAPK,H); for(const z of HZ) g.fillRect(0,Z(z-RW/2),X(OCEAN_X),RW*MAPK);
  g.fillStyle='#5e5852'; for(const s of solids){ if(s.x0<WORLD.x0||s.x1>WORLD.x1||s.z0<WORLD.z0||s.z1>WORLD.z1) continue; if(s.h<3) continue; g.fillRect(X(s.x0),Z(s.z0),(s.x1-s.x0)*MAPK,(s.z1-s.z0)*MAPK); }
  g.fillStyle='rgba(165,92,255,.18)'; g.fillRect(X(-110+RW/2),Z(RW/2),(80-RW)*MAPK,(75-RW)*MAPK);
}
const MAPICONS=[]; // {x,z,ch,c,when}
function drawMinimap(view){
  const cv=$('minimap'), g=cv.getContext('2d'), W=cv.width, cx=W/2, cy=W/2, Rr=W/2-6;
  g.clearRect(0,0,W,W);
  g.save(); g.beginPath(); g.arc(cx,cy,Rr,0,7); g.clip();
  if(S.inside){ g.fillStyle='#3b3328'; g.fillRect(0,0,W,W); g.fillStyle='#efe9df'; g.font='900 22px "Arial Black",sans-serif'; g.textAlign='center'; g.fillText('HOME',cx,cy-4); g.font='700 12px sans-serif'; g.fillText("Parents' basement",cx,cy+16); g.restore(); drawRim(g,cx,cy,Rr,0); return; }
  const {x:px,z:pz,yaw,k,heading}=view; const th=yaw-Math.PI, ct=Math.cos(th), st=Math.sin(th);
  g.translate(cx,cy); g.rotate(th); g.scale(k/MAPK,k/MAPK); g.translate(-(px-WORLD.x0)*MAPK,-(pz-WORLD.z0)*MAPK); g.drawImage(mapImg,0,0); g.setTransform(1,0,0,1,0,0);
  const toM=(x,z)=>{ const dx=x-px, dz=z-pz; return [cx+(dx*ct-dz*st)*k, cy+(dx*st+dz*ct)*k]; };
  for(const ic of [...MAPICONS,...DYN_ICONS]){ if(ic.when&&!ic.when()) continue; let [mx,my]=toM(ic.x,ic.z); const d=Math.hypot(mx-cx,my-cy);
    if(d>Rr-9){ if(!ic.edge) continue; mx=cx+(mx-cx)/d*(Rr-9); my=cy+(my-cy)/d*(Rr-9); }
    if(ic.dot){ g.fillStyle=ic.c; g.beginPath(); g.arc(mx,my,ic.dot,0,7); g.fill(); g.strokeStyle='#1b1424'; g.lineWidth=1.5; g.stroke(); continue; }
    const pulse=ic.edge?1+Math.sin(performance.now()/180)*.12:1; g.fillStyle=ic.c; g.beginPath(); g.arc(mx,my,8.5*pulse,0,7); g.fill(); g.strokeStyle='#1b1424'; g.lineWidth=2; g.stroke();
    g.fillStyle=ic.fg||'#fff'; g.font='900 10px "Arial Black",sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(ic.ch,mx,my+.5); }
  for(const p of DYN_DOTS){ const [mx,my]=toM(p.x,p.z); if(Math.hypot(mx-cx,my-cy)>Rr-3) continue; g.fillStyle=p.c; g.beginPath(); g.arc(mx,my,p.r||3.2,0,7); g.fill(); }
  // player arrow
  const a=Math.atan2(Math.cos(heading),Math.sin(heading)); const ang=a+th;
  g.save(); g.translate(cx,cy); g.rotate(ang+Math.PI/2); g.fillStyle='#ffd23f'; g.strokeStyle='#1b1424'; g.lineWidth=2; g.beginPath(); g.moveTo(0,-9); g.lineTo(6.5,7); g.lineTo(0,3.5); g.lineTo(-6.5,7); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.restore();
  drawRim(g,cx,cy,Rr,th);
}
let DYN_DOTS=[], DYN_ICONS=[];
function drawRim(g,cx,cy,Rr,th){
  g.lineWidth=6; g.strokeStyle='#1b1424'; g.beginPath(); g.arc(cx,cy,Rr+1,0,7); g.stroke(); g.lineWidth=3; g.strokeStyle='#ffd23f'; g.beginPath(); g.arc(cx,cy,Rr-2,0,7); g.stroke();
  const nx=-Math.sin(th)*-1, ny=-Math.cos(th); // north (0,-1) rotated by th
  const vx=0*Math.cos(th)-(-1)*Math.sin(th), vy=0*Math.sin(th)+(-1)*Math.cos(th);
  const mx=cx+vx*(Rr-1), my=cy+vy*(Rr-1); g.fillStyle='#e63b2e'; g.beginPath(); g.arc(mx,my,9,0,7); g.fill(); g.strokeStyle='#1b1424'; g.lineWidth=2; g.stroke(); g.fillStyle='#fff'; g.font='900 11px "Arial Black",sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('N',mx,my+.5);
}

// ---------- floating tag over the nearest person
function showTag(n,cam){
  const el=$('tag'); if(!n){ el.classList.remove('on'); return; }
  const v=V3(n.g.position.x,n.g.position.y+2.15,n.g.position.z).project(cam); if(v.z>1){ el.classList.remove('on'); return; }
  el.style.left=((v.x+1)/2*innerWidth)+'px'; el.style.top=((1-v.y)/2*innerHeight)+'px';
  let h=`<b>${n.name}</b>`;
  if(n.member) h+=`<div class="tg mem">SDF · trust ${Math.round(n.trust)}%</div>`;
  else if(n.kind==='cop') h+='';
  else { h+=`<div class="jb"><i style="width:${n.join}%"></i></div>`; if(n.likesKnown) h+=`<div class="tg">♥ ${FABRICS[n.likes].n}${n.kind==='pimp'?' · Fur!':''}</div>`; if(n.hate) h+='<div class="tg bad">hates SDF</div>'; }
  if(n.order) h+=`<div class="tg ord">! order</div>`;
  el.innerHTML=h; el.classList.add('on');
}

// ----- 06_people.js
// ===================== 06 PEOPLE : pedestrians, Motel BS, traffic, police
const peds=[];
const RAILS=[];
for(const x of VX) for(const s of[-1,1]) RAILS.push({v:true,c:x+s*7.6,a0:-100,a1:100});
RAILS.push({v:true,c:OCEAN_X-7.6,a0:-100,a1:100});
RAILS.push({v:true,c:OCEAN_X+RW/2+3,a0:-100,a1:100});
for(const z of HZ) for(const s of[-1,1]) RAILS.push({v:false,c:z+s*7.6,a0:-134,a1:92.4});
for(const A of RAILS) A.cross=RAILS.filter(B=>B.v!==A.v&&A.c>=B.a0&&A.c<=B.a1&&B.c>=A.a0&&B.c<=A.a1).map(B=>({t:B.c,rail:RAILS.indexOf(B),at:A.c}));
const railPos=(r,t)=>RAILS[r].v?{x:RAILS[r].c,z:t}:{x:t,z:RAILS[r].c};
function nearestRail(x,z){ let best=null,bd=1e9; RAILS.forEach((R,i)=>{ const t=clamp(R.v?z:x,R.a0,R.a1); const p=railPos(i,t); const d=Math.hypot(p.x-x,p.z-z); if(d<bd){bd=d;best={rail:i,t};} }); return best; }
function groundY(x,z){ if(x>BX-50) return 0; if(x>OCEAN_X+RW/2) return .06; for(const b of BLOCKS) if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1) return .22; return 0; }

const LIKES=['denim','denim','denim','cotton','cotton','flannel','flannel','fleece','fleece','corduroy','nylon','fur','leather','silk'];
function personLook(){ const female=rnd()<.45;
  return {female,skin:pickS(SKINS),shirt:pickS(SHIRTS),inner:pickS(SHIRTS),top:pickS(['tee','tee','tee','long','jacket','jacket','plaid','hoodie','camo','tank','polo','track']),print:rnd()<.35?1+Math.floor(rnd()*3):0,jfab:pickS(['twill','denim','leather','nylon','corduroy']),
  pants:pickS(PANTS),bottom:pickS(['jeans','jeans','jeans','chinos','track','cargo','shorts']),shoes:pickS(SHOE_C),hair:pickS(HAIRS),
  hairStyle:female?pickS(['long','long','long','bun','afro','short']):pickS(['short','short','short','spiky','afro','bald','mohawk','long']),eye:pickS(EYES),beard:female?null:pickS([null,null,'stubble','stubble','full','goatee']),age:Math.floor(rnd()*3),
  build:pickS(['avg','avg','avg','thin','big']),hat:rnd()<.16?pickS(['cap','sunhat','cap']):null,hatC:pickS([0x2d3436,0x8a4a3a,0x2a4a6a,0x9a8a5a]),shades:rnd()<.2}; }
function wanderTarget(w){ for(let i=0;i<25;i++){ const x=RS(w.x0,w.x1), z=RS(w.z0,w.z1); if(!inSolid(x,z,.8)&&!pillars.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.7)) return {x,z}; } return {x:(w.x0+w.x1)/2,z:(w.z0+w.z1)/2}; }
function addPed(o){
  const look=Object.assign(personLook(),o.look||{});
  const g=makePerson(look); scene.add(g);
  const n=Object.assign({id:peds.length,name:FIRST[peds.length%FIRST.length],g,look,kind:'ped',likes:pickS(LIKES),likesKnown:false,join:rnd()<.4?Math.round(RS(5,35)):0,
    member:false,trust:0,job:null,owned:[],pieces:[],hp:60,maxhp:60,state:'walk',speed:RS(1.3,2.2),wealth:1,refuseUntil:-1,hate:false,order:null,
    rail:0,t:0,dir:1,idleT:0,vel:V3(),koT:0,spin:0,home:null,wander:null,target:null,attackCD:0,aggroT:0,jail:-1,nod:0},o);
  g.position.set(0,.22,0);
  if(n.wander){ const q=wanderTarget(n.wander); g.position.set(q.x,groundY(q.x,q.z),q.z); n.target=null; }
  else if(n.post){ g.position.set(n.post.x,groundY(n.post.x,n.post.z),n.post.z); g.rotation.y=n.post.ry||0; n.state='idle'; }
  else { n.rail=o.rail??Math.floor(rnd()*RAILS.length); const R=RAILS[n.rail]; n.t=RS(R.a0+4,R.a1-4); n.dir=rnd()<.5?1:-1; const p=railPos(n.rail,n.t); g.position.set(p.x,groundY(p.x,p.z),p.z); }
  if(!o.wealthFixed){ const zn=zoneOf(g.position.x,g.position.z); n.wealth=zn==='beach'||zn==='beachstreet'?2:zn==='motel'?0:1; }
  peds.push(n); return n;
}
// town folk
for(let i=0;i<34;i++) addPed({});
// beach people (richer, wander on the sand)
for(let i=0;i<10;i++) addPed({wander:{x0:114,x1:148,z0:-90,z1:90},look:{top:pickS(['tank','tee','polo']),shirt:pickS([0xd8d4c8,0xb86a7a,0x5a9aa0,0xc8b878]),bottom:pickS(['shorts','shorts','chinos']),pants:pickS([0xb89a5a,0x3a6a7a,0x9a4a4a,0xc8c0b0]),hat:pickS(['sunhat','cap',null]),shades:true},wealth:2,wealthFixed:true});
// MOTEL BS
const GANG_LOOK={top:'track',shirt:0x5a2a9a,bottom:'track',pants:0x3a1a6a,shoes:0xd8d4cc,hat:'cap',hatC:0x2b0f5e,chain:true,female:false,beard:'stubble',hairStyle:'short'};
const gang={
  boss:addPed({name:'Big Duke',kind:'boss',post:{x:-90.6,z:22.5,ry:Math.PI/2},look:{...GANG_LOOK,build:'big',hat:'fedora',hatC:0x4a1a7a,shades:true,top:'jacket',jfab:'leather',shirt:0x1e1a1a,inner:0xd8d4cc,bottom:'chinos',pants:0x1c1c1e,beard:'goatee',age:2},likes:'fur',wealth:2,wealthFixed:true,gang:true,hp:140,maxhp:140,join:0}),
  pimps:[ addPed({name:'Velvet Vic',kind:'pimp',post:{x:-17,z:9.2,ry:0},look:{top:'jacket',jfab:'fleece',shirt:0xb0307a,inner:0x1c1c1e,bottom:'chinos',pants:0x2b0f5e,hat:'fedora',hatC:0xb0307a,chain:true,shades:true,female:false,beard:'full'},likes:'fur',wealth:2,wealthFixed:true,gang:true,join:10}),
          addPed({name:'Sugar Ray',kind:'pimp',post:{x:-7,z:9.2,ry:0},look:{top:'jacket',jfab:'leather',shirt:0xc89a3a,inner:0x1c1c1e,bottom:'chinos',pants:0x4a2a7a,hat:'fedora',hatC:0xc89a3a,chain:true,female:false,beard:'stubble'},likes:'fur',wealth:2,wealthFixed:true,gang:true,join:5}) ],
  thugs:['Knuckles','Tiny','Bones','Slick'].map(nm=>addPed({name:nm,kind:'thug',wander:{x0:-98,x1:-58,z0:10,z1:31},look:{...GANG_LOOK,build:nm==='Tiny'?'big':'avg'},gang:true,hp:70,maxhp:70,wealth:0,wealthFixed:true,speed:1.6})),
};
const gangAll=()=>[gang.boss,...gang.pimps,...gang.thugs];
const inTurf=(x,z)=>x>-104&&x<-36&&z>6&&z<69;

function fullJoin(n){ return n.member?100:n.join; }
const memberCount=()=>peds.filter(n=>n.member).length;
const civilians=()=>peds.filter(n=>!n.member&&!n.gang&&n.state!=='dead');

// ---------- ped update
function pedMove(n,tx,tz,sp,dt){ const p=n.g.position, dx=tx-p.x, dz=tz-p.z, d=Math.hypot(dx,dz); if(d<.05) return true; const s=Math.min(d,sp*dt); p.x+=dx/d*s; p.z+=dz/d*s; n.g.rotation.y=Math.atan2(dx,dz); return d<.3; }
function updatePeds(dt,t,focus){
  for(const n of peds){
    const g=n.g, p=g.position, far=dxz(p,focus)>140;
    g.visible=(!far||n.state==='fly')&&!(n.state==='dead'&&g.userData.fadeT<0);
    if(n.attackCD>0) n.attackCD-=dt; if(n.aggroT>0) n.aggroT-=dt; if(n.nod>0) n.nod-=dt;
    let sp=0;
    switch(n.state){
      case 'talk': break;
      case 'dead': if(g.userData.fadeT!==undefined){ g.userData.fadeT-=dt; if(g.userData.fadeT<0) g.visible=false; } break;
      case 'fly': n.vel.y-=22*dt; p.addScaledVector(n.vel,dt); g.rotation.x+=n.spin*dt; const gy=groundY(p.x,p.z);
        if(p.y<=gy&&n.vel.y<0){ p.y=gy; n.vel.multiplyScalar(.3); if(Math.abs(n.vel.y)<2){ n.state='landed'; koPed(n,n.dead?'dead':'ko'); } else n.vel.y*=-.4; }
        pushOut(p,.3); break;
      case 'ko': n.koT-=dt; if(n.koT<=0){ n.state='return'; g.rotation.x=0; p.y=groundY(p.x,p.z); n.hp=n.maxhp; } break;
      case 'hurt': n.koT-=dt; p.addScaledVector(n.vel,dt); n.vel.multiplyScalar(Math.max(0,1-dt*6)); pushOut(p,.35); if(n.koT<=0) n.state=n.gang&&n.kind==='thug'?'chase':'flee'; break;
      case 'flee': { n.koT-=dt; const ax=p.x-player.pos.x, az=p.z-player.pos.z, d=Math.hypot(ax,az)||1; pedMove(n,p.x+ax/d*5,p.z+az/d*5,5.2,dt); pushOut(p,.35); sp=5; if(n.koT<=0&&d>18) n.state='return'; break; }
      case 'chase': { if(n.member||S.gang.status!=='active'){ n.state='return'; break; }
        const tp=player.inCar?player.veh.pos:player.pos, d=dxz(p,tp);
        if(d>32||(!isNight()&&n.aggroT<=0)||S.inside){ n.state='return'; break; }
        if(d>1.15){ pedMove(n,tp.x,tp.z,player.inCar?3:4.6,dt); pushOut(p,.35); sp=4.6; }
        else { g.rotation.y=Math.atan2(tp.x-p.x,tp.z-p.z); if(n.attackCD<=0&&!player.inCar){ n.attackCD=1.3; g.userData.punchT=.28; hurtPlayer(7,n); } }
        break; }
      case 'return': {
        if(n.wander){ n.state='walk'; break; }
        if(n.post){ if(pedMove(n,n.post.x,n.post.z,2,dt)){ n.state='idle'; g.rotation.y=n.post.ry||0; } sp=2; pushOut(p,.35); break; }
        const nr=n.back||(n.back=nearestRail(p.x,p.z)); const q=railPos(nr.rail,nr.t);
        if(pedMove(n,q.x,q.z,2.2,dt)){ n.rail=nr.rail; n.t=nr.t; n.back=null; n.state='walk'; } sp=2.2; pushOut(p,.35); break; }
      case 'idle': if(n.post) break; n.idleT-=dt; if(n.idleT<=0) n.state='walk'; break;
      case 'walk':
        if(n.wander){ const d0=n.target?Math.hypot(n.target.x-p.x,n.target.z-p.z):0;
          if(!n.target||pedMove(n,n.target.x,n.target.z,n.speed,dt)){ if(n.target&&rnd()<.6){ n.state='idle'; n.idleT=RS(2,7); } n.target=wanderTarget(n.wander); n.stuckT=0; }
          else { pushOut(p,.35); const d1=Math.hypot(n.target.x-p.x,n.target.z-p.z); n.stuckT=(d1>d0-n.speed*dt*.4)?(n.stuckT||0)+dt:0; if(n.stuckT>1){ n.target=wanderTarget(n.wander); n.stuckT=0; } }
          sp=n.speed; break; }
        if(n.post){ n.state='idle'; break; }
        { const R=RAILS[n.rail]; const old=n.t; n.t+=n.dir*n.speed*dt;
          if(n.t>R.a1){ n.t=R.a1; n.dir=-1; } if(n.t<R.a0){ n.t=R.a0; n.dir=1; }
          for(const c of R.cross){ if((old-c.t)*(n.t-c.t)<=0&&rnd()<.3){ n.rail=c.rail; n.t=c.at; n.dir=rnd()<.5?1:-1; break; } }
          const q=railPos(n.rail,n.t); const dx=q.x-p.x, dz=q.z-p.z; if(Math.abs(dx)+Math.abs(dz)>.001) g.rotation.y=Math.atan2(dx,dz); p.x=q.x; p.z=q.z;
          if(rnd()<dt*.04){ n.state='idle'; n.idleT=RS(1.5,5); }
          sp=n.speed; }
        break;
    }
    if(n.state!=='fly'&&n.state!=='ko'&&n.state!=='dead'){ const gy=groundY(p.x,p.z); p.y+=(gy-p.y)*Math.min(1,dt*12); }
    if(!far&&n.state!=='ko'&&n.state!=='dead'&&n.state!=='fly') animPerson(g,sp,dt,t);
    // night thugs on their turf
    if(n.kind==='thug'&&(n.state==='walk'||n.state==='idle')&&S.gang.status==='active'&&S.gang.power>=30&&isNight()&&!S.inside&&!player.inCar&&inTurf(player.pos.x,player.pos.z)&&dxz(p,player.pos)<20){ if(n.state!=='chase'){ n.state='chase'; if(!n.warned){ n.warned=1; toast(`<b>${n.name}</b>: "Wrong motel, wrong night."`,'bad'); } } }
  }
}
function pushOut(p,r){ for(const s of solids){ if(p.x<s.x0-r||p.x>s.x1+r||p.z<s.z0-r||p.z>s.z1+r) continue; const cx=clamp(p.x,s.x0,s.x1), cz=clamp(p.z,s.z0,s.z1); let dx=p.x-cx, dz=p.z-cz, d=Math.hypot(dx,dz);
    if(d<r){ if(d<1e-4){ const l=p.x-s.x0, rr=s.x1-p.x, u=p.z-s.z0, b=s.z1-p.z, m=Math.min(l,rr,u,b); if(m===l) p.x=s.x0-r; else if(m===rr) p.x=s.x1+r; else if(m===u) p.z=s.z0-r; else p.z=s.z1+r; } else { p.x=cx+dx/d*r; p.z=cz+dz/d*r; } } }
  for(const c of pillars){ const dx=p.x-c.x, dz=p.z-c.z, d=Math.hypot(dx,dz), m=r+c.r; if(d<m&&d>1e-4){ p.x=c.x+dx/d*m; p.z=c.z+dz/d*m; } } }
function koPed(n,how){ // how: 'ko' | 'dead'
  if(n.state==='dead') return; n.g.rotation.x=-Math.PI/2; n.g.position.y=groundY(n.g.position.x,n.g.position.z)+.1;
  if(how==='dead'){ n.state='dead'; n.dead=true; n.g.userData.fadeT=20; n.deadDay=S.day; } else { n.state='ko'; n.koT=n.gang?40:25; }
}

// ---------- traffic
const traffic=[];
const LANES=[]; for(const x of [...VX,OCEAN_X]){ LANES.push({v:true,c:x-3,dir:1,a0:-102,a1:102}); LANES.push({v:true,c:x+3,dir:-1,a0:-102,a1:102}); }
for(const z of HZ){ LANES.push({v:false,c:z+3,dir:1,a0:-136,a1:93}); LANES.push({v:false,c:z-3,dir:-1,a0:-136,a1:93}); }
const TCOL=[0xff6b6b,0x4ecdc4,0xffe66d,0xaa96da,0xf8a5c2,0x74b9ff,0x55efc4,0xfab1a0];
for(let i=0;i<9;i++){ const L=LANES[Math.floor(rnd()*LANES.length)]; const g=makeCar(pickS(TCOL)); scene.add(g); traffic.push({g,L,t:RS(L.a0+10,L.a1-10),speed:RS(9,13),cur:0,pos:g.position}); }
function updateTraffic(dt,focus){
  for(const c of traffic){
    const L=c.L, dir=L.dir; let block=false;
    const fx=L.v?0:dir, fz=L.v?dir:0; const P=L.v?{x:L.c,z:c.t}:{x:c.t,z:L.c};
    const ahead=(o,dist,wide)=>{ const dx=o.x-P.x, dz=o.z-P.z; const f=dx*fx+dz*fz, s=Math.abs(dx*fz-dz*fx); return f>0&&f<dist&&s<wide; };
    if(VEHS().some(v=>ahead(v.pos,9,2.6))||(!player.inCar&&ahead(player.pos,7,2.2))) block=true;
    if(!block) for(const o of traffic) if(o!==c&&o.L===L&&ahead(o.pos,8,1.5)){ block=true; break; }
    if(!block) for(const pc of police) if(pc.active&&ahead(pc.pos,8,2.6)){ block=true; break; }
    if(!block) for(const n of peds){ if(n.state==='walk') continue; if(ahead(n.g.position,6,1.8)&&n.state!=='dead'){ block=true; break; } }
    c.cur=lerp(c.cur,block?0:c.speed,Math.min(1,dt*(block?5:1.2)));
    c.t+=dir*c.cur*dt;
    if(c.t>L.a1||c.t<L.a0){ const other=LANES.filter(l=>l.v===L.v&&l!==L&&l.dir===L.dir); const nl=pick(LANES); const np=nl.dir>0?nl.a0:nl.a1; const sp=nl.v?{x:nl.c,z:np}:{x:np,z:nl.c};
      if(dxz(sp,focus)>45){ c.L=nl; c.t=np; } else { c.t=clamp(c.t,L.a0,L.a1); c.L=LANES.find(l=>l.v===L.v&&Math.abs(l.c-L.c)===6&&l.dir===-L.dir)||L; } }
    const Q=c.L.v?{x:c.L.c,z:c.t}:{x:c.t,z:c.L.c};
    c.g.position.set(Q.x,0,Q.z); c.g.rotation.y=c.L.v?(c.L.dir>0?0:Math.PI):(c.L.dir>0?Math.PI/2:-Math.PI/2);
    c.g.visible=dxz(Q,focus)<160; c.g.userData.wheels.forEach(w=>w.rotation.x+=c.cur*dt/.46);
  }
}

// ---------- police
const police=[];
for(let i=0;i<3;i++){ const g=makeCar(0xffffff,'police'); g.visible=false; scene.add(g); police.push({g,pos:g.position,h:0,speed:0,active:false,bustT:0,stuck:0}); }
let lastCrime=-99, sirenT=0;
function crime(stars,why){
  if(stars<=0) return; if(isNight()&&hasPerk('ghost')) stars*=.5;
  S.wanted=Math.min(5,S.wanted+stars); lastCrime=performance.now()/1000;
  if(why) toast(`<b>★ Police</b> ${why}`,'bad',2600);
}
function spawnPolice(pc){
  const focus=player.inCar?player.veh.pos:player.pos; let best=null;
  for(let k=0;k<30;k++){ const L=pick(LANES); const t=RS(L.a0+5,L.a1-5); const p=L.v?{x:L.c,z:t}:{x:t,z:L.c}; const d=dxz(p,focus); if(d>55&&d<95){ best={p,L}; break; } }
  if(!best) return; pc.pos.set(best.p.x,0,best.p.z); pc.h=Math.atan2(focus.x-best.p.x,focus.z-best.p.z); pc.speed=18; pc.active=true; pc.g.visible=true; pc.bustT=0; pc.stuck=0;
}
function updatePolice(dt,t){
  const want=S.wanted>=.95?Math.min(3,Math.ceil(S.wanted-.05)):0;
  const act=police.filter(p=>p.active).length;
  if(act<want&&!S.inside){ const pc=police.find(p=>!p.active); if(pc) spawnPolice(pc); }
  const tp=player.inCar?player.veh.pos:player.pos; let near=false;
  for(const pc of police){ if(!pc.active) continue;
    if(want===0||S.inside){ if(dxz(pc.pos,tp)>40||S.inside){ pc.active=false; pc.g.visible=false; continue; } }
    const d=dxz(pc.pos,tp); if(d<45) near=true;
    const tx=want>0?tp.x:pc.pos.x+Math.sin(pc.h)*20, tz=want>0?tp.z:pc.pos.z+Math.cos(pc.h)*20;
    const desired=Math.atan2(tx-pc.pos.x,tz-pc.pos.z); pc.h+=clamp(angDiff(desired,pc.h),-2.6*dt,2.6*dt);
    const target=want===0?10:d<10?Math.max(4,d*1.3):Math.min(31,12+d*.6);
    pc.speed=lerp(pc.speed,target,Math.min(1,dt*1.8)); if(UI.menu||UI.dlg) pc.speed*=.9;
    pc.pos.x+=Math.sin(pc.h)*pc.speed*dt; pc.pos.z+=Math.cos(pc.h)*pc.speed*dt;
    const push=carCollide(pc.pos,pc.h,pc); if(push>.05){ pc.speed*=.7; pc.stuck+=dt; } else pc.stuck=Math.max(0,pc.stuck-dt*.5);
    if(pc.stuck>2.5){ spawnPolice(pc); }
    pc.g.position.copy(pc.pos); pc.g.rotation.y=pc.h; pc.g.userData.wheels.forEach(w=>w.rotation.x+=pc.speed*dt/.46);
    const L=pc.g.userData.lights; const on=Math.floor(t*6)%2; L[0].material=MB(on?0xff2a2a:0x551111); L[1].material=MB(on?0x220d55:0x2a6bff);
    if(want>0&&d<6.5&&(!player.inCar||Math.abs(player.veh.speed)<6)){ pc.bustT+=dt; if(pc.bustT>1.3){ busted(); return; } } else pc.bustT=Math.max(0,pc.bustT-dt);
    // police hitting peds just pushes them
  }
  if(S.wanted>0){ sirenT-=dt; if(sirenT<=0&&police.some(p=>p.active&&dxz(p.pos,tp)<70)){ sirenT=.5; beep(Math.floor(t*2)%2?880:660,.4,'triangle',.012); }
    if(!near&&t-lastCrime>10){ S.wanted=Math.max(0,S.wanted-dt*.07); if(S.wanted<.6) S.wanted=0; } }
}

// ----- 07_gameplay.js
// ===================== 07 GAMEPLAY : shops, thrift, sewing, selling, members, orders, Motel BS, phone, goals, save
const INTER=[];
function inter(o){ INTER.push(Object.assign({r:2.3,inside:false},o)); }
const closedMsg=(name,o)=>say(name,`Closed right now. Open from ${o[0]}:00 to ${o[1]}:00.`);

// ---------- Sew & Sew Supply
function buyEquip(k){ const e=EQUIP[k]; if(S.money<e.price) return toast('Not enough money.','bad'); addMoney(-e.price); S.has[k]=true; SFX.cash();
  if(k==='machine1'){ S.machine='bag'; toast('<b>Old sewing machine</b> is in your bag.<br>Bring it home and put it on the basement table.','good',7000); }
  else if(k==='machine2'){ toast('<b>Pro machine</b>: it replaces the old one at home.','good'); if(S.machine==='placed') buildMachine(true); }
  else if(k==='bat'){ toast('<b>Baseball bat</b>. SPACE hits twice as hard now.','good'); refreshPlayerLook(); }
  else toast(`<b>${e.n}</b> bought.`,'good'); }
function openSewShop(){ if(!openAt([8,20])) return closedMsg('Sew & Sew Supply',[8,20]);
  openMenu({build(){ const items=[];
    for(const k of ['machine1','shelf','scissors','backpack','machine2']){ const e=EQUIP[k]; if(S.has[k]) continue; if(k==='machine2'&&!S.has.machine1) continue; const lock=S.lvl<e.lvl;
      items.push({label:e.n,sub:lock?`Unlocks at level ${e.lvl}`:e.desc,right:money(e.price),disabled:lock||S.money<e.price,why:lock?`Level ${e.lvl} needed.`:'Not enough money.',act(){ buyEquip(k); }}); }
    for(const k of Object.keys(PATTERNS)){ const p=PATTERNS[k]; if(S.patterns.includes(k)) continue; const lock=S.lvl<p.lvl;
      items.push({label:`${p.n} pattern`,sub:lock?`Unlocks at level ${p.lvl}`:`Needs ${p.need} fabric${p.need>1?'s':''}. Worth ${money(p.base)} and way more if rare.`,right:money(p.price),disabled:lock||S.money<p.price,why:lock?`Level ${p.lvl} needed.`:'Not enough money.',
        act(){ addMoney(-p.price); S.patterns.push(k); SFX.cash(); toast(`<b>${p.n} pattern</b> learned.`,'good'); }}); }
    items.push({label:'Leave',act:closeMenu});
    return {title:'SEW & SEW SUPPLY',text:`"Machines, scissors, patterns. Cash only, hun." · You have <b>${money(S.money)}</b>`,items}; }}); }

// ---------- Bin Palace (the casino)
const rarePct=o=>{ const t=o.reduce((a,b)=>a+b,0); return (o.slice(2).reduce((a,b)=>a+b,0)/t*100).toFixed(1); };
async function digBin(k){ const b=BINS[k]; if(S.money<b.price) return toast('Not enough money.','bad'); if(S.bag.length>=bagCap()) return toast('Your bag is full. Empty it in your stash at home.','bad');
  addMoney(-b.price); closeMenu(); const r=rollRarity(oddsFor(b.odds,S.lvl)), f=pick(unlockedFabrics(S.lvl));
  await reel(`${b.n} · ${money(b.price)}`,r,f); addToBag(makeFabric(f,r)); S.stats.dug++; S.stats.gotFabric=true; addXP(2+r*4); advanceTime(10); openThrift(); }
function openThrift(){ if(!openAt([8,20])) return closedMsg('Bin Palace',[8,20]);
  openMenu({build(){ const o1=oddsFor(BINS.cheap.odds,S.lvl), o2=oddsFor(BINS.deep.odds,S.lvl);
    return {title:'BIN PALACE',text:`Dig blind. Whatever you pull, you keep. · Bag ${S.bag.length}/${bagCap()} · <b>${money(S.money)}</b>`,items:[
      {label:`Dig in ${BINS.cheap.n}`,sub:`${rarePct(o1)} % chance of Rare or better`,right:money(BINS.cheap.price),act(){ digBin('cheap'); }},
      {label:`Dig in ${BINS.deep.n}`,sub:`${rarePct(o2)} % chance of Rare or better`,right:money(BINS.deep.price),act(){ digBin('deep'); }},
      {label:'Leave',act:closeMenu}]}; }}); }
async function breakIn(){ if(!isNight()) return say('Back door','In daylight? Somebody would see you. At night, maybe.');
  if(S.brokeIn===S.day) return say('Back door','They put a new lock on it. Not tonight.');
  const i=await say('Back door','The back door of Bin Palace. The lock looks old.',['Break in (crime)','Leave it']); if(i!==0) return;
  S.brokeIn=S.day; advanceTime(20); let got=[]; for(let k=0;k<2;k++){ if(S.bag.length>=bagCap()) break; const f=makeFabric(pick(unlockedFabrics(S.lvl)),rollRarity(oddsFor(BINS.deep.odds,S.lvl+1))); addToBag(f,true); got.push(`${itemName(f)} ${chip(f)}`); }
  S.stats.gotFabric=true; SFX.coin(); toast(`You grabbed: ${got.join(', ')||'nothing (bag full)'}`,'',5000);
  if(Math.random()<.5) crime(2,'An alarm went off at Bin Palace.'); }

// ---------- garage sales
function restockGarage(G){ G.stock=[]; for(let i=0;i<3;i++){ const r=rollRarity(oddsFor([48,32,14,4.5,1.2,.3],S.lvl)); const f=pick(unlockedFabrics(S.lvl)); G.stock.push({it:makeFabric(f,r),price:Math.round(4+r*r*6+R(0,4))}); } updatePiles(G); }
function updatePiles(G){ G.piles.forEach((p,i)=>{ const s=G.stock[i]; p.visible=!!s&&openAt(G.open); if(s) p.material=M(FABRICS[s.it.fab].c); }); }
function openGarage(G){ if(!openAt(G.open)) return say(G.name,'(The table is empty. Garage sales run from 8:00 to 16:00.)');
  openMenu({build(){ const items=G.stock.map((s,i)=>({label:`${swatch(s.it)} ${itemName(s.it)}`,right:`${chip(s.it)} ${money(s.price)}`,disabled:S.money<s.price,why:'Not enough money.',
      act(){ if(S.bag.length>=bagCap()) return toast('Bag full.','bad'); addMoney(-s.price); addToBag(s.it); G.stock.splice(i,1); S.stats.gotFabric=true; SFX.coin(); updatePiles(G); addXP(2+s.it.r*3); }}));
    items.push({label:'Leave',act:closeMenu}); return {title:G.name.toUpperCase(),text:G.stock.length?'"Everything must go. It was my husband\'s."':'"Sold out, sweetie. New stuff tomorrow morning."',items}; }}); }

// ---------- dumpsters
const nightId=()=>hourOf()>=22?S.day:S.day-1;
async function digDumpster(D){ if(!isNight()) return say('Dumpster','Broad daylight, people watching. Come back at night (22:00 to 6:00).');
  if(D.lastNight===nightId()) return say('Dumpster','You already went through this one tonight.');
  D.lastNight=nightId(); advanceTime(15); const roll=Math.random();
  if(roll<.5){ SFX.bad(); return toast(pick(['Old pizza. Gross.','A single wet sock.','Coffee grounds. So many coffee grounds.','A broken umbrella.','Nothing. Just the smell.'])); }
  if(S.bag.length>=bagCap()) return toast('Bag full: you leave it there.','bad');
  const r=roll<.9?rollRarity([75,25,0,0,0,0]):roll<.985?rollRarity([0,0,60,40,0,0]):rollRarity([0,0,0,0,80,20]);
  const f=pick(unlockedFabrics(S.lvl)); await reel('Dumpster dive',r,f); addToBag(makeFabric(f,r)); S.stats.gotFabric=true; addXP(3+r*4); }

// ---------- pawn, realty, club, beach club
function openPawn(){ if(!openAt([9,21])) return closedMsg('Lucky Pawn',[9,21]);
  openMenu({build(){ const items=[];
    if(!S.has.bat){ const e=EQUIP.bat, lock=S.lvl<e.lvl; items.push({label:e.n,sub:lock?`Unlocks at level ${e.lvl}`:e.desc,right:money(e.price),disabled:lock||S.money<e.price,why:lock?`Level ${e.lvl} needed.`:'Not enough money.',act(){ buyEquip('bat'); }}); }
    for(const it of S.bag.filter(i=>i.kind==='piece')){ const v=Math.round(it.value*.4); items.push({label:`Pawn ${itemTag(it)} · ${itemName(it)}`,sub:'Quick cash. Nobody joins anything.',right:money(v),act(){ removeItem(S.bag,it); addMoney(v); SFX.coin(); }}); }
    items.push({label:'Leave',act:closeMenu}); return {title:'LUCKY PAWN',text:`"I buy, I sell, I don't ask." · <b>${money(S.money)}</b>`,items}; }}); }
const VAN_PRICE=1200;
function openRealty(){ if(!openAt([9,18])) return closedMsg('Fixe Beach Realty',[9,18]);
  openMenu({build(){ const items=[{label:'Used van',sub:S.van?'Yours. Parked in the lot next door.':'Pop-up events, more stock, the beach club. DEMO GOAL',right:S.van?'OWNED':money(VAN_PRICE),disabled:S.van||S.money<VAN_PRICE,why:S.van?'Already yours.':'Not enough money.',
      act(){ addMoney(-VAN_PRICE); S.van=true; SFX.good(); spawnVan(); toast('<b>The van is yours.</b> It\'s parked in the lot right next door. F to get in.','good',7000); checkDemoEnd(); }}];
    for(const [n,p] of [['A first workshop',4000],['The old church on the hill',9000],['A beach lot',15000],['Houses, one by one','$$$']]) items.push({label:n,sub:'Not in the demo. Coming in the full game.',right:typeof p==='number'?money(p):p,disabled:true,why:'Not in the demo.'});
    items.push({label:'Leave',act:closeMenu}); return {title:'FIXE BEACH REALTY',text:'"Everything in this town is for sale, kid. Everything."',items}; }}); }

// ---------- home (basement)
async function enterHome(){ GAME.busy=true; await fade(true); S.inside=true; player.pos.set(BX+5.3,0,BZ+1.2); player.h=-Math.PI/2; setInside(true); camPos.set(BX+.5,12.5,BZ+12.5); camLook.set(BX+.4,0,BZ-.4); await fade(false); GAME.busy=false;
  if(S.machine==='bag') hint('Walk to the table (yellow spot) and press <kbd>E</kbd> to place your machine.',7000);
  else if(Math.random()<.5) toast(pick(PARENT_LINES)(S.name),'parent',5500); }
async function exitHome(){ GAME.busy=true; await fade(true); S.inside=false; player.pos.set(POI.basement.x+1.2,.22,POI.basement.z+1.5); player.h=0; cam.yaw=0; setInside(false); camPos.set(player.pos.x,player.pos.y+5,player.pos.z-6.5); camLook.set(player.pos.x,player.pos.y+1.75,player.pos.z); await fade(false); GAME.busy=false; }
const homeFabrics=()=>[...S.bag,...S.stash].filter(i=>i.kind==='fab');
function openSewMenu(){
  if(S.machine==='bag'){ S.machine='placed'; buildMachine(S.has.machine2); ghostSpot.visible=false; SFX.good(); toast('Machine placed. Now you need fabric.','good'); return; }
  if(S.machine==='none') return say('You','I need a sewing machine first. Sew & Sew Supply has one.');
  openMenu({build(){ const fabs=homeFabrics(); const items=S.patterns.map(k=>{ const p=PATTERNS[k]; return {label:p.n,sub:`Needs ${p.need} fabric${p.need>1?'s':''} · worth ${money(p.base)} × rarity`,disabled:fabs.length<p.need,why:'Not enough fabric in your bag + stash.',act(){ pickFabrics(k); }}; });
    items.push({label:'Leave',act:closeMenu}); return {title:'SEWING MACHINE',text:`Pick a pattern. Fabric comes from your bag and your stash.${S.has.scissors?' · Sharp scissors ✓':''}${S.has.machine2?' · Pro machine ✓':''}`,items}; }}); }
function pickFabrics(pat){ const P=PATTERNS[pat]; const chosen=[];
  openMenu({back(){ openSewMenu(); },backLabel:'back',build(){ const fabs=homeFabrics();
    const items=fabs.map(f=>({label:`${chosen.includes(f)?'✓ ':''}${swatch(f)} ${itemName(f)}`,sub:S.bag.includes(f)?'in your bag':'in your stash',right:chip(f),cls:chosen.includes(f)?'pick':'',
      act(){ if(chosen.includes(f)) removeItem(chosen,f); else { if(chosen.length>=P.need) chosen.shift(); chosen.push(f); } }}));
    let preview=''; if(chosen.length===P.need){ const fab=chosen.map(c=>c.fab), r=Math.max(...chosen.map(c=>c.r)), combo=P.need>1?comboOf(fab):null, v=P.base*RARITY[r].mult*(combo?1.25:1); preview=`Worth about <b>${money(v*.8)} to ${money(v*1.1)}</b>${combo?` · COMBO <b>${combo}</b> +25 %`:''}`; }
    items.unshift({label:chosen.length===P.need?'<b>START SEWING</b>':`Pick ${P.need-chosen.length} more fabric${P.need-chosen.length>1?'s':''}`,disabled:chosen.length!==P.need,why:'Pick the fabrics first.',cls:'go',act(){ doSew(pat,chosen.slice()); }});
    return {title:P.n.toUpperCase(),text:preview||`Pick ${P.need} fabric${P.need>1?'s':''}.${P.need>1?' Two fabrics that go together make a combo.':''}`,items}; }}); }
async function doSew(pat,fabs){ closeMenu(); const st=S.has.machine2?2:3, zw=.15+(S.has.scissors?.07:0)+(S.has.machine2?.03:0);
  const hits=await sewGame(`Sewing a ${PATTERNS[pat].n}`,st,zw); const q=hits>=st?2:hits>=st-1?1:0;
  for(const f of fabs){ removeItem(S.bag,f); removeItem(S.stash,f); }
  const p=makePiece(pat,fabs,q); if(!addToBag(p,true)){ S.stash.push(p); toast('Bag full: the piece went in your stash.'); }
  S.stats.sewn++; addXP(8+p.r*3); advanceTime(60); SFX.good();
  toast(`<b>SDF N°${pad3(p.no)}</b> · ${QUAL[q]} ${itemName(p)} ${chip(p)}<br>Worth about ${money(p.value)}${p.combo?` · combo ${p.combo}`:''}${perkOf(p)?`<br>✨ PERK: <b>${PERKS[perkOf(p)].n}</b> (${PERKS[perkOf(p)].d})`:''}`,'good',7000); }
async function meeting(){ const mem=peds.filter(n=>n.member); if(!mem.length) return say('You','A meeting with... nobody. Get members first.');
  if(S.lastMeeting===S.day) return say('You','Already had a meeting today. Let them miss you a little.');
  const i=await say('Basement meeting',`Bring your ${mem.length} member${mem.length>1?'s':''} down here and tell them they were chosen? (trust +8 for everyone, takes 1 hour)`,['Hold the meeting','Not now']); if(i!==0) return;
  S.lastMeeting=S.day; GAME.busy=true; await fade(true); advanceTime(60); for(const n of mem) n.trust=Math.min(100,n.trust+8); await fade(false); GAME.busy=false; SFX.good();
  await say('The meeting',pick(['You told them the city tried to make them ordinary. A few of them cried.','You gave each of them a number. Nobody asked why it felt so good.','You said: "Out there you\'re nobody. Down here you\'re SDF." They clapped for a long time.'])+' <span class="plus">Trust +8 for everyone</span>'); }
const NEWS=['FIXE BEACH NEWS: rich tourists on the boardwalk only buy rare stuff.','FIXE BEACH NEWS: the pimps on the club strip pay double for fur.','FIXE BEACH NEWS: Bin Palace\'s Deep Bin pays off more often. It costs more too.','FIXE BEACH NEWS: garage sales restock every morning at 8.','FIXE BEACH NEWS: police patrols get heavier after dark.','FIXE BEACH NEWS: a man was found wearing three hats from "a basement brand". He seemed happy.'];

// ---------- selling
function npcFair(n,p){ let v=p.value*[.75,1,1.45][n.wealth]; if(n.kind==='pimp'&&p.fab.includes('fur')) v*=1.8; if(n.kind==='boss') v*=1.5; if(hasPerk('shine')) v*=1.25; return Math.max(3,Math.round(v)); }
function saleChance(n,p,price){ const fair=npcFair(n,p); let c=.32; if(p.fab.includes(n.likes)) c+=.33; c+=p.r*.06+p.q*.04; if(n.wealth===2&&p.r<2) c-=.22; if(n.kind==='pimp'&&p.fab.includes('fur')) c+=.3; c+=n.join*.003; if(n.owned.includes(p.pat)) c*=.6;
  const ratio=price/fair; c*=ratio<=1?1+(1-ratio)*.9:Math.max(0,1-(ratio-1)*1.7); if(n.kind==='boss'&&p.r<3) c=0; return clamp(c,0,.96); }
const moodOf=c=>c>=.7?['😍','They love it']:c>=.45?['🙂','Interested']:c>=.22?['🤔','Hesitant']:c>0?['😒','Not into it']:['🚫','No way'];
function joinGain(n,p,price){ let g=20+RARITY[p.r].join+p.q*4; if(p.fab.includes(n.likes)) g+=18; if(p.combo) g+=10; if(n.kind==='pimp'&&p.fab.includes('fur')) g+=15; if(n.owned.includes(p.pat)) g*=.5; if(price>npcFair(n,p)*1.15) g*=.7; if(n.kind==='boss') g*=.6; return Math.round(g); }
function startTalk(n){ n.prev=n.state; n.state='talk'; const p=n.g.position; n.g.rotation.y=Math.atan2(player.pos.x-p.x,player.pos.z-p.z); player.h=Math.atan2(p.x-player.pos.x,p.z-player.pos.z); }
function endTalk(n){ if(n.state==='talk') n.state=n.post?'idle':(n.prev==='idle'||n.prev==='walk')?n.prev:'return'; }
function openSell(n){ const pieces=S.bag.filter(i=>i.kind==='piece'); if(!pieces.length){ say(n.name,'You got nothing to show me.').then(()=>endTalk(n)); return; }
  openMenu({onClose(){ endTalk(n); },build(){ return {title:`SELL TO ${n.name.toUpperCase()}`,text:`${n.likesKnown?`♥ Likes <b>${FABRICS[n.likes].n}</b>`:'You don\'t know what they like yet.'} · Join <b>${Math.round(n.join)} %</b>`,
    items:[...S.bag.filter(i=>i.kind==='piece').map(p=>{ const m=moodOf(saleChance(n,p,p.value)); return {label:`${swatch(p)} ${itemTag(p)} · ${itemName(p)}`,sub:`${QUAL[p.q]}${p.combo?' · '+p.combo:''} · ${m[0]} ${m[1]}`,right:chip(p),act(){ openPrice(n,p); }}; }),{label:'Never mind',act:closeMenu}]}; }}); }
function openPrice(n,p){ let price=p.value; const step=()=>Math.max(1,Math.round(p.value*.05));
  openMenu({onClose(){ endTalk(n); },back(){ openSell(n); },backLabel:'back',build(){ const c=saleChance(n,p,price), m=moodOf(c);
    return {title:`${itemTag(p)} · ${itemName(p)}`,text:`<div class="mood">${m[0]} <b>${m[1]}</b></div>Suggested ${money(p.value)}. Cheaper = easier yes. Pricier = more cash, less join.`,items:[
      {label:`Price: <b>${money(price)}</b>`,sub:'◀ ▶ to change the price',left(){ price=Math.max(1,price-step()); },rightAct(){ price+=step(); }},
      {label:'<b>Make the offer</b>',cls:'go',act(){ offer(n,p,price,c); }},
      {label:'Back',act(){ openSell(n); }}]}; }}); }
async function offer(n,p,price,c){ UI.menu.onClose=null; closeMenu(); advanceTime(5);
  if(Math.random()<c){ removeItem(S.bag,p); addMoney(price); S.stats.sold++; SFX.cash(); const g=joinGain(n,p,price); n.owned.push(p.pat); n.pieces.push(p); wearPiece(n.g,p); addXP(10+p.r*5);
    await say(n.name,`${pick(STREET_LINES.buy)} <span class="plus">+${money(price)} · join +${g} %</span>`); addJoin(n,g); spreadWord(n); }
  else { n.refuseUntil=absT()+60; n.join=Math.max(0,n.join-2); SFX.bad(); await say(n.name,pick(STREET_LINES.refuse)); }
  endTalk(n); }
function addJoin(n,g){ if(n.member||n.hate) return; n.join=Math.min(100,n.join+g); if(n.join>=100) becomeMember(n); }
function spreadWord(src){ for(const o of peds){ if(o===src||o.member||o.hate||o.gang) continue; if(dxz(o.g.position,src.g.position)<11) o.join=Math.min(95,o.join+3); } }
function becomeMember(n,quiet){ if(n.member) return; n.member=true; n.join=100; n.trust=Math.round(RS(0,10)); if(n.order){ removeItem(S.orders,n.order); n.order=null; }
  if(!quiet){ SFX.good(); toast(`<b>NEW MEMBER · ${n.name}</b><br>SDF member N°${pad3(memberCount())}. In public, you don't know each other.`,'member',7000); addXP(40); }
  if(n.kind==='boss'&&S.gang.status==='active') gangFall('assimilated');
  checkDemoEnd(); }
const likeLine=n=>`I'm into ${FABRICS[n.likes].n.toLowerCase()}. ${n.wealth===2?'And it better be rare.':n.wealth===0?'Something that lasts.':'Something nobody else has.'}`;
async function talkTo(n){
  if(['ko','dead','fly','chase','flee','hurt'].includes(n.state)) return;
  startTalk(n);
  if(n.member){ await say(n.name,pick(STREET_LINES.member)); return endTalk(n); }
  if(n.hate){ await say(n.name,'Get away from me. I know what you people do.'); return endTalk(n); }
  if(n.kind==='thug'&&S.gang.status==='active'){ await say(n.name,isNight()?'You lost? This is Motel BS turf.':'Keep walking, sewing boy. Duke runs this block.'); return endTalk(n); }
  if(n.kind==='boss') return talkBoss(n);
  const ch=[], acts=[];
  if(n.order&&n.order.accepted){ const o=n.order, match=S.bag.find(i=>pieceFits(i,o)); ch.push(match?`Here's your order (${itemTag(match)})`:'About your order...'); acts.push(()=>deliverOrder(n,match)); }
  else if(n.order){ ch.push('You look like you need something.'); acts.push(()=>offerOrder(n)); }
  ch.push('Want to see a piece?'); acts.push(()=>{ if(absT()<n.refuseUntil){ say(n.name,'I said no. Come back later.').then(()=>endTalk(n)); return 'wait'; } openSell(n); return 'wait'; });
  if(!n.likesKnown){ ch.push('What do you like to wear?'); acts.push(async()=>{ n.likesKnown=true; addJoin(n,2); await say(n.name,n.kind==='pimp'?'Fur, baby. Always fur. Real fur, I pay real money.':likeLine(n)); }); }
  ch.push('Nothing. Bye.'); acts.push(()=>{});
  const i=await say(n.name,pick(STREET_LINES.hi)+(n.join>40?' Oh, it\'s you. The SDF one.':''),ch);
  const r=await acts[i](); if(r!=='wait') endTalk(n); }
function takeBack(n){ const p=n.pieces[n.pieces.length-1]; if(!p) return; if(S.bag.length>=bagCap()) return toast('Bag full.','bad');
  n.pieces.pop(); S.bag.push(p); n.hate=true; n.join=0; rebuildPed(n); SFX.coin(); toast(`You took back <b>${itemTag(p)}</b>. ${n.name} will hate SDF now.`,'',4500); crime(.6); }
function rebuildPed(n){ const old=n.g; const g=makePerson(n.look); g.position.copy(old.position); g.rotation.copy(old.rotation); scene.remove(old); scene.add(g); n.g=g; for(const p of n.pieces) wearPiece(g,p); }

// ---------- custom orders
const pieceFits=(it,o)=>it.kind==='piece'&&it.pat===o.pat&&it.fab.includes(o.fab)&&it.r>=o.minR;
const orderText=o=>`${o.minR>0?RARITY[o.minR].n+'+ ':''}${FABRICS[o.fab].n} ${PATTERNS[o.pat].n}`;
function rollOrder(force){ if(S.orders.length>=2) return; if(!force&&Math.random()>.4+S.lvl*.05) return;
  const cands=civilians().filter(n=>!n.order&&!n.hate&&!n.wander); if(!cands.length) return; const n=pick(cands);
  const pat=pick(S.patterns), fab=pick(unlockedFabrics(S.lvl)), minR=Math.random()<.55?0:(Math.random()<S.lvl*.08?2:1);
  const reward=Math.round(PATTERNS[pat].base*RARITY[minR].mult*1.9+10), src=pick(['phone','site','street']);
  const o={id:S.uid++,cust:n.id,pat,fab,minR,reward,src,until:S.day+2,accepted:src!=='street'}; n.order=o;
  if(o.accepted){ S.orders.push(o); toast(`<b>📱 Custom order</b> ${src==='site'?'from the SDF site':'by phone'}<br>${n.name} wants a <b>${orderText(o)}</b> · ${money(reward)} · 2 days`,'order',8000); }
  else toast('Someone on the street is asking for you. Look for the <b>!</b> on your map.','order',6000); }
async function offerOrder(n){ const o=n.order; const i=await say(n.name,`You're the SDF one? Make me a <b>${orderText(o)}</b>. ${money(o.reward)}. You've got two days.`,['Deal.','Not now.']); if(i===0){ o.accepted=true; S.orders.push(o); SFX.blip(); toast('Order saved in your phone.','order'); } }
async function deliverOrder(n,it){ const o=n.order; if(!it){ await say(n.name,`So? Where's my ${orderText(o)}?`); return; } const rw=o.reward; completeOrder(n,it,false); await say(n.name,`That's exactly it. Here. <span class="plus">+${money(rw)}</span>`); }
function completeOrder(n,it,byDriver){ const o=n.order; removeItem(byDriver?S.stash:S.bag,it); addMoney(o.reward); removeItem(S.orders,o); n.order=null; n.owned.push(it.pat); n.pieces.push(it); wearPiece(n.g,it); addXP(30); SFX.cash();
  S.stats.orders=(S.stats.orders||0)+1; if(byDriver) toast(`Your driver delivered ${itemTag(it)} to ${n.name}: +${money(o.reward)}`,'good'); addJoin(n,45+(it.fab.includes(n.likes)?15:0)); }

// ---------- Motel BS
async function talkBoss(n){
  if(S.gang.status!=='active'){ await say(n.name,S.gang.status==='beaten'?'(He looks at the ground.) Your block now.':'SDF all day. Whatever you need.'); return endTalk(n); }
  const i=await say(n.name,`Big Duke. Motel BS. Everything that moves on this block pays me. Power on the block: <b>${S.gang.power} %</b>. You sell your little hats on my sidewalk?`,['Want to see a real piece?',`Buy you out (${money(900)})`,'Leave']);
  if(i===0){ if(!S.bag.some(p=>p.kind==='piece'&&p.r>=3)){ await say(n.name,'I don\'t wear rags. Come back with something Epic. Or better.'); return endTalk(n); } openSell(n); return; }
  if(i===1){ if(S.money<900){ await say(n.name,'With what money? Get out of here.'); return endTalk(n); }
    const j=await say(n.name,`${money(900)} and Motel BS works for SDF. Final offer.`,['Pay him','No']); if(j===0){ addMoney(-900); endTalk(n); gangFall('bought'); return; } }
  endTalk(n); }
function gangFall(how){ if(S.gang.status!=='active') return; S.gang.status=how; S.gang.power=0; SFX.good();
  for(const g of gangAll()){ if(g.state==='chase') g.state='return'; }
  if(how==='beaten'){ for(const g of gangAll()) if(!g.member) g.join=Math.max(g.join,40); }
  else if(how==='bought'){ for(const g of gang.thugs) becomeMember(g,true); for(const g of [gang.boss,...gang.pimps]) g.join=Math.max(g.join,60); }
  else for(const g of gangAll()) becomeMember(g,true);
  card('MOTEL BS IS DONE',how==='beaten'?'You beat them on their own turf. The motels are quiet now.':how==='bought'?'Bought. Duke keeps his motels, but his four boys work for SDF now.':'Big Duke wears SDF now. And so does his whole gang.',4200);
  addXP(80); checkDemoEnd(); }
function gangRaid(){ if(S.gang.status!=='active'||Math.random()>S.gang.power/140) return;
  const ps=S.stash.filter(i=>i.kind==='piece'), mem=peds.filter(n=>n.member&&!n.gang);
  if(ps.length&&Math.random()<.6){ const lost=ps.slice(0,1+(Math.random()<.4?1:0)); lost.forEach(p=>removeItem(S.stash,p)); toast(`🌙 <b>Motel BS</b> broke into your stash. Lost: ${lost.map(itemTag).join(', ')}`,'bad',8000); }
  else if(mem.length){ const m=pick(mem); m.trust=Math.max(0,m.trust-10); toast(`🌙 <b>Motel BS</b> jumped ${m.name} last night. Trust -10.`,'bad',8000); } }

// ---------- hourly & daily ticks
function hourTick(h){
  const mem=peds.filter(n=>n.member&&n.job&&!n.dead);
  for(const n of mem){ if(n.jail>=S.day) continue; const bonus=n.pieces.some(p=>p.r>=4)?1.25:1; let worked=false;
    if(n.job==='seller'&&h>=9&&h<20){ const ps=S.stash.filter(i=>i.kind==='piece'); if(ps.length){ worked=true; if(Math.random()<.35){ const p=ps[0]; removeItem(S.stash,p); const price=Math.round(p.value*.9*bonus); addMoney(price); S.stats.sold++;
        const buyer=pick(civilians().filter(c=>!c.hate)); if(buyer){ buyer.owned.push(p.pat); buyer.pieces.push(p); wearPiece(buyer.g,p); addJoin(buyer,Math.round(joinGain(buyer,p,price)*.6)); }
        toast(`${n.name} sold ${itemTag(p)} from your stash: +${money(price)}`); } } }
    if(n.job==='sewer'&&h>=9&&h<21&&S.machine==='placed'){ const fs=S.stash.filter(i=>i.kind==='fab'); if(fs.length){ worked=true; if(Math.random()<.3){ const f=fs[0]; removeItem(S.stash,f); const pat=S.patterns.includes('balaclava')&&Math.random()<.5?'balaclava':'tuque'; const p=makePiece(pat,[f],Math.random()<.5?1:0); S.stash.push(p); S.stats.sewn++; toast(`${n.name} sewed ${itemTag(p)} (${itemName(p)}) into your stash.`); } } }
    if(n.job==='recruiter'&&h>=10&&h<22){ worked=true; if(Math.random()<.5){ const c=pick(civilians().filter(c=>!c.hate&&c.join<100)); if(c) addJoin(c,Math.round(8*bonus)); } }
    if(n.job==='driver'){ worked=true; for(const o of S.orders.slice()){ const it=S.stash.find(i=>pieceFits(i,o)), cust=peds[o.cust]; if(it&&cust&&!cust.dead){ completeOrder(cust,it,true); break; } } }
    if(n.job==='thief'&&h===1){ worked=true; if(Math.random()<.5+n.trust*.004+(bonus>1?.2:0)){ const got=[]; for(let i=0;i<1+(Math.random()<.4?1:0);i++){ if(S.stash.length>=stashCap()) break; const f=makeFabric(pick(unlockedFabrics(S.lvl)),rollRarity(oddsFor(BINS.deep.odds,S.lvl))); S.stash.push(f); got.push(itemName(f)); } toast(`🌙 ${n.name} came back with: ${got.join(', ')||'nothing (stash full)'}`); }
      else { n.trust=Math.max(0,n.trust-12); n.jail=S.day+1; toast(`🚔 ${n.name} got caught stealing. Gone for a day. Trust -12.`,'bad'); } }
    if(worked) n.trust=Math.min(100,n.trust+.6);
  }
  if(h===3) gangRaid();
  if(h===6) newDay();
  if(h===8||h===16) GARAGE.forEach(updatePiles);
  if(h===22){ hint('<b>NIGHT</b> · Dumpsters are open. Shops are closed. Motel BS gets mean.',6500); GARAGE.forEach(updatePiles); }
}
function newDay(){
  for(const G of GARAGE) restockGarage(G);
  for(const o of S.orders.slice()) if(S.day>o.until){ removeItem(S.orders,o); const c=peds[o.cust]; if(c){ c.order=null; c.join=Math.max(0,c.join-5); } toast(`Order expired: ${orderText(o)}.`,'bad'); }
  for(const n of peds) if(n.order&&!n.order.accepted&&S.day>n.order.until) n.order=null;
  rollOrder(S.day===2);
  if(S.gang.status==='active') S.gang.power=Math.min(100,S.gang.power+6);
  for(const n of peds) if(n.dead) reviveAsNew(n);
  saveGame(); toast(`<b>DAY ${S.day}</b> · game saved`,'',3500); }
function reviveAsNew(n){ Object.assign(n,{dead:false,member:false,join:0,owned:[],pieces:[],hate:false,trust:0,job:null,order:null,name:pick(FIRST),hp:n.maxhp}); n.look=personLook(); const r=nearestRail(n.g.position.x,n.g.position.z); rebuildPed(n); n.g.rotation.set(0,0,0); n.g.userData.fadeT=undefined; n.g.visible=true; const p=railPos(r.rail,r.t); n.g.position.set(p.x,.22,p.z); n.rail=r.rail; n.t=r.t; n.state=n.post?'idle':'walk'; }

// ---------- phone
const PHONE_TABS=['Bag','Stash','Crew','Orders','Goals'];
function openPhone(tab=0){ SFX.blip(); openMenu({phone:true,tabs:PHONE_TABS,tab,build:phoneBuild}); }
function backToPhone(tab){ return ()=>openPhone(tab); }
function phoneBuild(s){
  const tab=PHONE_TABS[s.tab];
  if(tab==='Bag'){ const items=[];
    for(const [slot,p] of Object.entries(S.wear)) if(p) items.push({label:`<span class="wear">WEARING</span> ${swatch(p)} ${itemTag(p)} · ${itemName(p)}`,sub:perkOf(p)?`✨ ${PERKS[perkOf(p)].n}: ${PERKS[perkOf(p)].d}`:`${QUAL[p.q]} · take it off`,right:chip(p),act(){ if(S.bag.length>=bagCap()) return toast('Bag full.','bad'); S.wear[slot]=null; S.bag.push(p); refreshPlayerLook(); }});
    for(const it of [...S.bag].sort((a,b)=>(a.kind===b.kind?b.r-a.r:a.kind==='piece'?-1:1))) items.push({label:`${swatch(it)} ${it.kind==='piece'?itemTag(it)+' · ':''}${itemName(it)}`,sub:it.kind==='piece'?`${QUAL[it.q]}${it.combo?' · '+it.combo:''} · worth ${money(it.value)}${perkOf(it)?' · ✨ '+PERKS[perkOf(it)].n:''}`:'fabric',right:chip(it),act(){ itemMenu(it); }});
    if(S.machine==='bag') items.unshift({label:'Old sewing machine',sub:'Place it on the basement table.',right:'',disabled:true,why:'Go home and press E at the table.'});
    return {title:`BAG ${S.bag.length}/${bagCap()}`,text:`<b>${money(S.money)}</b> · Level <b>${S.lvl}</b> <span class="xp"><i style="width:${lvlProgress()*100}%"></i></span> · Day ${S.day}, ${clockStr()}`,items}; }
  if(tab==='Stash'){ const items=[];
    if(S.inside&&S.bag.length) items.push({label:'<b>Put my whole bag in the stash</b>',cls:'go',act(){ while(S.bag.length&&S.stash.length<stashCap()) S.stash.push(S.bag.shift()); if(S.bag.length) toast('Stash full.','bad'); SFX.blip(); }});
    for(const it of S.stash) items.push({label:`${swatch(it)} ${it.kind==='piece'?itemTag(it)+' · ':''}${itemName(it)}`,sub:it.kind==='piece'?`worth ${money(it.value)}`:'fabric',right:chip(it),disabled:!S.inside,why:'You can only take things out of your stash at home.',act(){ if(!addToBag(it)) return; removeItem(S.stash,it); }});
    return {title:`STASH ${S.stash.length}/${stashCap()}`,text:S.inside?'Your boxes in the basement. Sellers, sewers and drivers work from here.':'Your boxes in the basement. Read only: you\'re not home.',items}; }
  if(tab==='Crew'){ const mem=peds.filter(n=>n.member); const items=mem.map(n=>({label:`${n.name}${n.gang?' <span class="gtag">ex-Motel BS</span>':''}`,sub:`${n.job?JOBS[n.job].n:'No job'}${n.jail>=S.day?' · caught, back tomorrow':''}${n.pieces.some(p=>p.r>=4)?' · ✨ wears a perk piece':''}`,right:`<span class="tb"><i style="width:${n.trust}%"></i></span> ${Math.round(n.trust)}%`,act(){ memberMenu(n); }}));
    return {title:`CREW · ${mem.length} member${mem.length===1?'':'s'}`,text:mem.length?'Trust grows when they work, when you give them pieces, and at basement meetings (couch).':'Nobody yet. Sell to the same person until their bar is full.',items}; }
  if(tab==='Orders'){ const items=S.orders.map(o=>{ const c=peds[o.cust]; const has=S.bag.some(i=>pieceFits(i,o))||S.stash.some(i=>pieceFits(i,o)); return {label:orderText(o),sub:`${c?c.name:'?'} · ${o.src==='street'?'met on the street':o.src==='site'?'from the site':'by phone'} · ${o.until-S.day<=0?'last day':'2 days'}${has?' · ✓ you have one':''}`,right:money(o.reward),act(){ toast(`${c.name} is marked on your map with a <b>!</b>`,'order',3000); }}; });
    return {title:'CUSTOM ORDERS',text:'Deliver in person, or give a member the Driver job (from your stash). A custom piece makes people join much faster.',items}; }
  // Goals
  const items=GOALS.map((g,i)=>({label:`${g.done()?'✓':i===curGoal?'▸':'·'} ${g.t}`,cls:g.done()?'done':i===curGoal?'cur':'',disabled:true}));
  items.push({label:`Motel BS: ${S.gang.status==='active'?`power ${S.gang.power} %`:S.gang.status==='beaten'?'beaten':S.gang.status==='bought'?'bought out':'assimilated'}`,disabled:true});
  return {title:'GOALS',text:`Members <b>${memberCount()}/10</b> · Van <b>${S.van?'✓':money(VAN_PRICE)}</b> · Level ${S.lvl}`,items,foot:'<kbd>◀ ▶</kbd> tabs <kbd>TAB</kbd> close · WASD move · SHIFT run · E interact · F car · SPACE punch / handbrake · drag mouse: camera'}; }
function itemMenu(it){ openMenu({back:backToPhone(0),backLabel:'back',build(){ const items=[];
  if(it.kind==='piece'){ const slot=PATTERNS[it.pat].slot; items.push({label:`Wear it${S.wear[slot]?' (swap with what you wear)':''}`,sub:perkOf(it)?`✨ ${PERKS[perkOf(it)].n}: ${PERKS[perkOf(it)].d}`:'Show it off. People notice.',act(){ const old=S.wear[slot]; removeItem(S.bag,it); S.wear[slot]=it; if(old) S.bag.push(old); refreshPlayerLook(); SFX.blip(); openPhone(0); }}); }
  if(S.inside) items.push({label:'Put it in the stash',disabled:S.stash.length>=stashCap(),why:'Stash full. Buy a shelf at Sew & Sew.',act(){ removeItem(S.bag,it); S.stash.push(it); openPhone(0); }});
  items.push({label:'Throw it away',act(){ removeItem(S.bag,it); openPhone(0); }}); items.push({label:'Back',act:backToPhone(0)});
  return {title:`${it.kind==='piece'?itemTag(it)+' · ':''}${itemName(it)}`,text:`${chip(it)} ${it.kind==='piece'?`${QUAL[it.q]} · worth ${money(it.value)}${it.combo?' · combo '+it.combo:''}`:'fabric'}`,items}; }}); }
function memberMenu(n){ openMenu({back:backToPhone(2),backLabel:'back',build(){ return {title:n.name.toUpperCase(),text:`Trust <b>${Math.round(n.trust)} %</b> · ${n.job?JOBS[n.job].n:'no job'}`,items:[
  {label:'Give them a job',act(){ jobMenu(n); }},
  {label:'Give them a piece from your bag',sub:'+trust. A perk piece makes them better at their job.',disabled:!S.bag.some(i=>i.kind==='piece'),why:'No piece in your bag.',act(){ giveMenu(n); }},
  {label:'Back',act:backToPhone(2)}]}; }}); }
function jobMenu(n){ openMenu({back:()=>memberMenu(n),backLabel:'back',build(){ const items=Object.entries(JOBS).map(([k,j])=>({label:`${n.job===k?'✓ ':''}${j.n}`,sub:`${j.d}${j.trust?` · needs ${j.trust} % trust`:''}`,disabled:n.trust<j.trust,why:`${n.name} doesn't trust you enough yet (${j.trust} %).`,act(){ n.job=k; SFX.good(); toast(`${n.name} is now your <b>${j.n}</b>.`,'good'); memberMenu(n); }}));
  items.push({label:'No job',act(){ n.job=null; memberMenu(n); }}); return {title:`JOB FOR ${n.name.toUpperCase()}`,text:`Trust ${Math.round(n.trust)} %`,items}; }}); }
function giveMenu(n){ openMenu({back:()=>memberMenu(n),backLabel:'back',build(){ return {title:`GIVE TO ${n.name.toUpperCase()}`,text:'They will wear it everywhere. Free pieces make members feel chosen.',items:S.bag.filter(i=>i.kind==='piece').map(p=>({label:`${swatch(p)} ${itemTag(p)} · ${itemName(p)}`,sub:`trust +${10+p.r*6}${p.r>=4?' · ✨ perk for their job':''}`,right:chip(p),act(){ removeItem(S.bag,p); n.pieces.push(p); wearPiece(n.g,p); n.trust=Math.min(100,n.trust+10+p.r*6); SFX.good(); toast(`${n.name} got ${itemTag(p)}. Trust +${10+p.r*6}.`,'good'); memberMenu(n); }}))}; }}); }

// ---------- goals
const GOALS=[
  {t:'Buy a sewing machine at Sew & Sew Supply.',done:()=>S.machine!=='none',at:()=>POI.sew.door},
  {t:'Bring it home and put it on the basement table.',done:()=>S.machine==='placed',at:()=>S.inside?null:POI.basement},
  {t:'Find fabric: dig at Bin Palace, or check a garage sale (8:00 to 16:00).',done:()=>!!S.stats.gotFabric,at:()=>POI.thrift.door},
  {t:'Sew your first piece at home.',done:()=>S.stats.sewn>0,at:()=>S.inside?null:POI.basement},
  {t:'Sell a piece to someone on the street. Ask what they like first.',done:()=>S.stats.sold>0},
  {t:'Keep selling to the same person until their bar is full: your first member.',done:()=>memberCount()>0},
  {t:'Open your phone (TAB), go to Crew and give your member a job.',done:()=>peds.some(n=>n.member&&n.job)},
  {t:'Motel BS runs the motels. Beat them, buy them out, or bring Big Duke in.',done:()=>S.gang.status!=='active',at:()=>({x:-90.6,z:21})},
  {t:'DEMO GOAL: 10 members and the van from Fixe Beach Realty.',done:()=>memberCount()>=10&&S.van,at:()=>S.van?null:POI.realty.door},
];
let curGoal=-2;
function updateGoals(){ const i=GOALS.findIndex(g=>!g.done()); if(i!==curGoal){ if(curGoal>=0&&(i>curGoal||i<0)) SFX.good(); curGoal=i; if(i>=0) hint(`<b>GOAL</b> · ${GOALS[i].t}`,9000); } }
function checkDemoEnd(){ if(S.demoEnded||memberCount()<10||!S.van) return; S.demoEnded=true; setTimeout(endDemo,1200); }
async function endDemo(){ await card('TEN OF THEM','Ten people in Fixe Beach wear SDF now. None of them can say why it feels like family.',5000);
  await card('END OF THE DEMO',`Day ${S.day} · ${memberCount()} members · ${S.stats.sold} pieces sold · ${money(S.stats.earned)} earned`,6500);
  toast('Keep playing if you want. The church, the beach events and the rest of the city come in the full game.','level',10000); }

// ---------- save
const SAVE_KEY='sdf-fixe-beach-demo-v1';
function saveGame(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify({S,peds:peds.map(n=>({join:n.join,member:n.member,trust:n.trust,job:n.job,owned:n.owned,pieces:n.pieces,likesKnown:n.likesKnown,hate:n.hate,name:n.name,jail:n.jail,order:n.order&&n.order.accepted?n.order.id:null})),garage:GARAGE.map(G=>G.stock),dump:DUMPSTERS.map(d=>d.lastNight)})); }catch(e){ console.warn('save failed',e); } }
const hasSave=()=>!!localStorage.getItem(SAVE_KEY);
function loadGame(){ const raw=localStorage.getItem(SAVE_KEY); if(!raw) return false; const d=JSON.parse(raw);
  Object.assign(S,d.S); S.inside=false; S.wanted=0; S.hp=100;
  d.peds.forEach((p,i)=>{ const n=peds[i]; if(!n) return; Object.assign(n,{join:p.join,member:p.member,trust:p.trust,job:p.job,owned:p.owned||[],pieces:p.pieces||[],likesKnown:p.likesKnown,hate:p.hate,name:p.name,jail:p.jail??-1}); n.pieces.forEach(pc=>wearPiece(n.g,pc)); n.order=p.order?S.orders.find(o=>o.id===p.order)||null:null; });
  GARAGE.forEach((G,i)=>{ G.stock=d.garage[i]||[]; updatePiles(G); }); DUMPSTERS.forEach((D,i)=>D.lastNight=d.dump[i]??-1);
  if(S.machine==='placed'){ buildMachine(S.has.machine2); ghostSpot.visible=false; } if(S.van) spawnVan(); refreshPlayerLook(); return true; }

// ---------- world interactables
inter({x:POI.basement.x,z:POI.basement.z,label:()=>'Go down to the basement',act:enterHome});
inter({x:POI.sew.door.x,z:POI.sew.door.z,label:()=>`Sew & Sew Supply${openAt([8,20])?'':' (closed)'}`,act:openSewShop});
inter({x:POI.thrift.door.x,z:POI.thrift.door.z,r:3,label:()=>`Bin Palace${openAt([8,20])?'':' (closed)'}`,act:openThrift});
inter({x:6,z:-29.6,label:()=>'Back door of Bin Palace',act:breakIn,when:isNight});
inter({x:POI.realty.door.x,z:POI.realty.door.z,label:()=>`Fixe Beach Realty${openAt([9,18])?'':' (closed)'}`,act:openRealty});
inter({x:POI.pawn.door.x,z:POI.pawn.door.z,label:()=>`Lucky Pawn${openAt([9,21])?'':' (closed)'}`,act:openPawn});
inter({x:POI.club.door.x,z:POI.club.door.z,label:()=>'Club Velvet',act:()=>say('Bouncer',isNight()||hourOf()>=20?'VIP only. (He stares at your tuque.) Come back when people know your name.':'We open at 20:00. Beat it.')});
inter({x:69,z:25,label:()=>'The Sandbar beach club',act:()=>say('Manager',S.van?'Pop-up events on the beach? Come back in the full game, partner.':'You want to throw an event here? Get yourself a van first. Then we talk.')});
for(const G of GARAGE) inter({x:G.x,z:G.z+2.2,label:()=>G.name+(openAt(G.open)?'':' (closed)'),act:()=>openGarage(G)});
for(const D of DUMPSTERS) inter({x:D.door.x,z:D.door.z,r:2.2,label:()=>`Dumpster ${D.name}${isNight()?'':' (at night)'}`,act:()=>digDumpster(D)});
inter({inside:true,x:BPOI.exit.x,z:BPOI.exit.z,label:()=>'Stairs: go outside',act:exitHome});
inter({inside:true,x:BPOI.machine.x,z:BPOI.machine.z,label:()=>S.machine==='bag'?'Place your sewing machine':S.machine==='placed'?'Sew':'Table (no machine yet)',act:openSewMenu});
inter({inside:true,r:1.7,x:BPOI.stash.x,z:BPOI.stash.z,label:()=>`Your stash (${S.stash.length}/${stashCap()})`,act:()=>openPhone(1)});
inter({inside:true,x:BPOI.couch.x,z:BPOI.couch.z,r:1.8,label:()=>'Couch: hold a meeting',act:meeting});
inter({inside:true,x:BPOI.tv.x,z:BPOI.tv.z,r:1.5,label:()=>'Watch TV',act:()=>say('TV',pick(NEWS))});
inter({inside:true,x:BPOI.bed.x,z:BPOI.bed.z,r:1.8,label:()=>'Bed',act:()=>say('You','It smells like a wet dog. You don\'t sleep, you work. (Days go by on their own.)')});

// map icons
MAPICONS.push({x:POI.basement.x,z:POI.basement.z,ch:'⌂',c:'#ff1a1a'},{x:POI.sew.door.x,z:POI.sew.door.z,ch:'S',c:'#e05780'},{x:POI.thrift.door.x,z:POI.thrift.door.z,ch:'T',c:'#2f6e9e'},
  {x:POI.realty.door.x,z:POI.realty.door.z,ch:'R',c:'#2a9d8f'},{x:POI.pawn.door.x,z:POI.pawn.door.z,ch:'P',c:'#f6b93b',fg:'#2c2c54'},
  ...GARAGE.map(G=>({x:G.x,z:G.z,ch:'G',c:'#ffe14d',fg:'#c0392b',when:()=>openAt(G.open)&&G.stock.length>0})),
  ...DUMPSTERS.map(D=>({x:D.x,z:D.z,ch:'D',c:'#2f7d5b',when:()=>isNight()&&D.lastNight!==nightId()})),
  {x:-90.6,z:22.5,ch:'BS',c:'#6c2bd9',when:()=>S.gang.status==='active'},
  {get x(){ const a=curGoal>=0&&GOALS[curGoal].at&&GOALS[curGoal].at(); return a?a.x:0; },get z(){ const a=curGoal>=0&&GOALS[curGoal].at&&GOALS[curGoal].at(); return a?a.z:0; },ch:'★',c:'#ffd23f',fg:'#1b1424',edge:true,when:()=>curGoal>=0&&!!(GOALS[curGoal].at&&GOALS[curGoal].at())});

// ----- 08_player.js
// ===================== 08 PLAYER : walking, driving, collisions, fighting, camera
const player={g:null,pos:V3(BX+5.3,0,BZ+1.2),h:-Math.PI/2,inCar:false,veh:null,punchCD:0,hurtT:0,busy:false};
const PLAYER_LOOK={skin:0xe0b494,top:'tee',shirt:0x232325,bottom:'jeans',pants:0x2e4a6e,shoes:0xd8d4cc,hair:0x3a2616,hairStyle:'short',hat:'tuque',hatC:0xb3261e,build:'avg',eye:'#4a3a2a',beard:'stubble'};
function refreshPlayerLook(){ const old=player.g; player.g=makePerson(PLAYER_LOOK); scene.add(player.g); if(old){ player.g.visible=old.visible; scene.remove(old); }
  for(const p of wornPieces()) wearPiece(player.g,p);
  if(S.has.bat){ const gp=new THREE.Group(); gp.rotation.x=-1.05; player.g.userData.hands[1].add(gp); cyl(.022,.04,.84,0x8a6a44,0,-.38,0,gp,8); } }
refreshPlayerLook();
const car={g:makeCar(0x4fb3a5,'minoune'),pos:V3(-59,0,-15),h:0,speed:0,steer:0,type:'minoune'}; scene.add(car.g);
let van=null;
function spawnVan(){ if(van) return; van={g:makeCar(0xefe9df,'van'),pos:V3(39,0,-12.5),h:-Math.PI/2,speed:0,steer:0,type:'van'}; scene.add(van.g); van.g.position.copy(van.pos); van.g.rotation.y=van.h; }
const VEHS=()=>van?[car,van]:[car];
function allCars(){ const a=VEHS().map(v=>({o:v,x:v.pos.x,z:v.pos.z,h:v.h})); for(const t of traffic) if(t.g.visible) a.push({o:t,x:t.g.position.x,z:t.g.position.z,h:t.g.rotation.y}); for(const p of police) if(p.active) a.push({o:p,x:p.pos.x,z:p.pos.z,h:p.h}); return a; }

// ---------- collisions
function circlePush(p,r){ let moved=0;
  for(const s of solids){ if(p.x<s.x0-r||p.x>s.x1+r||p.z<s.z0-r||p.z>s.z1+r) continue; const cx=clamp(p.x,s.x0,s.x1), cz=clamp(p.z,s.z0,s.z1); const dx=p.x-cx, dz=p.z-cz, d=Math.hypot(dx,dz);
    if(d<r){ if(d<1e-4){ const l=p.x-s.x0, rr=s.x1-p.x, u=p.z-s.z0, b=s.z1-p.z, m=Math.min(l,rr,u,b); if(m===l) p.x=s.x0-r; else if(m===rr) p.x=s.x1+r; else if(m===u) p.z=s.z0-r; else p.z=s.z1+r; moved+=m+r; } else { p.x+=dx/d*(r-d); p.z+=dz/d*(r-d); moved+=r-d; } } }
  for(const c of pillars){ const dx=p.x-c.x, dz=p.z-c.z, d=Math.hypot(dx,dz), m=r+c.r; if(d<m&&d>1e-4){ p.x+=dx/d*(m-d); p.z+=dz/d*(m-d); moved+=m-d; } }
  return moved; }
function carCollide(pos,h,self){ const fx=Math.sin(h), fz=Math.cos(h); let tot=0; const others=allCars().filter(c=>c.o!==self);
  for(const o of [1.45,0,-1.45]){ const c={x:pos.x+fx*o,z:pos.z+fz*o}; const bx=c.x, bz=c.z; tot+=circlePush(c,1.02);
    for(const other of others) for(const oo of [1.2,-1.2]){ const ox=other.x+Math.sin(other.h)*oo, oz=other.z+Math.cos(other.h)*oo; const dx=c.x-ox, dz=c.z-oz, d=Math.hypot(dx,dz); if(d<2.05&&d>1e-4){ c.x+=dx/d*(2.05-d); c.z+=dz/d*(2.05-d); tot+=2.05-d; } }
    pos.x+=c.x-bx; pos.z+=c.z-bz; }
  return tot; }
// point vs a car's real rectangle (used for people)
function carLocal(v,x,z){ const fx=Math.sin(v.h), fz=Math.cos(v.h), dx=x-v.pos.x, dz=z-v.pos.z; return {f:dx*fx+dz*fz, s:dx*fz-dz*fx, fx, fz}; }
function pushFromCars(p,r){ for(const c of allCars()){ const v={pos:{x:c.x,z:c.z},h:c.h}; const L=(c.o.type==='van'?5:4.4)/2+r, W=2.05/2+r; const q=carLocal(v,p.x,p.z);
    if(Math.abs(q.f)<L&&Math.abs(q.s)<W){ const pf=L-Math.abs(q.f), ps=W-Math.abs(q.s); if(pf<ps){ const k=Math.sign(q.f)*pf; p.x+=q.fx*k; p.z+=q.fz*k; } else { const k=Math.sign(q.s)*ps; p.x+=q.fz*k; p.z-=q.fx*k; } } } }

// ---------- on foot
const cam={yaw:Math.PI/2,pitch:.32,dist:7,drag:false,manualT:0};
function updatePlayerFoot(dt){
  const f=(K('KeyW')||K('ArrowUp')?1:0)-(K('KeyS')||K('ArrowDown')?1:0), s=(K('KeyD')||K('ArrowRight')?1:0)-(K('KeyA')||K('ArrowLeft')?1:0);
  const run=K('ShiftLeft')||K('ShiftRight'); let sp=0; const yaw=S.inside?Math.PI:cam.yaw;
  if(f||s){ const Fx=Math.sin(yaw), Fz=Math.cos(yaw), Rx=-Fz, Rz=Fx; let dx=Fx*f+Rx*s, dz=Fz*f+Rz*s; const l=Math.hypot(dx,dz); dx/=l; dz/=l;
    sp=run?7.6:4.2; const th=Math.atan2(dx,dz); player.h+=angDiff(th,player.h)*Math.min(1,dt*12);
    player.pos.x+=dx*sp*dt; player.pos.z+=dz*sp*dt; }
  circlePush(player.pos,.38); if(!S.inside){ pushFromCars(player.pos,.38); for(const n of peds){ if(n.state==='dead'||n.state==='ko'||n.state==='fly') continue; const q=n.g.position, dx=player.pos.x-q.x, dz=player.pos.z-q.z, d=Math.hypot(dx,dz); if(d<.72&&d>1e-4){ player.pos.x=q.x+dx/d*.72; player.pos.z=q.z+dz/d*.72; } } }
  const gy=S.inside?0:groundY(player.pos.x,player.pos.z); player.pos.y+=(gy-player.pos.y)*Math.min(1,dt*14);
  player.g.position.copy(player.pos); player.g.rotation.y=player.h; animPerson(player.g,sp,dt,performance.now()/1000);
  if(player.punchCD>0) player.punchCD-=dt;
  if(!S.inside&&sp>0&&f>0&&cam.manualT<=0) cam.yaw+=angDiff(player.h,cam.yaw)*Math.min(1,dt*1.6);
}
function punch(){ if(player.punchCD>0||player.inCar||S.inside) return; player.punchCD=.45; player.g.userData.punchT=.28; SFX.punch();
  const fx=Math.sin(player.h), fz=Math.cos(player.h); let best=null, bd=1.9;
  for(const n of peds){ if(n.state==='dead'||n.state==='fly') continue; const dx=n.g.position.x-player.pos.x, dz=n.g.position.z-player.pos.z, d=Math.hypot(dx,dz); if(d>bd||d<1e-3) continue; if((dx*fx+dz*fz)/d<.35) continue; best=n; bd=d; }
  if(best) hitPed(best,S.has.bat?40:20,fx,fz); }
function hitPed(n,dmg,fx,fz){
  if(n.state==='talk') endTalk(n);
  if(n.state==='ko'){ if(S.has.bat&&!n.gang){ koPed(n,'dead'); if(n.member){ n.member=false; toast(`${n.name} was SDF. Was.`,'bad'); } crime(5,'You killed someone. Every cop in Fixe Beach is coming.'); } return; }
  n.hp-=dmg; n.vel.set(fx*4,0,fz*4); shake=.12;
  if(n.member){ n.trust=Math.max(0,n.trust-30); toast(`You hit ${n.name}. Trust -30.`,'bad'); }
  if(n.hp<=0){ koPed(n,'ko'); onKO(n); } else { n.state='hurt'; n.koT=.35; }
  if(!n.gang){ crime(n.hp<=0?1.2:.5,null); if(!n.member){ n.join=Math.max(0,n.join-30); } }
  if(n.gang&&S.gang.status==='active') for(const g of gang.thugs) if(g.state!=='ko'&&g.state!=='dead'&&dxz(g.g.position,n.g.position)<28){ g.aggroT=25; if(g.state!=='hurt') g.state='chase'; }
  for(const o of peds) if(o!==n&&!o.gang&&!o.member&&(o.state==='walk'||o.state==='idle')&&!o.post&&dxz(o.g.position,n.g.position)<10){ o.state='flee'; o.koT=6; }
}
function onKO(n){
  if(n.kind==='thug'&&S.gang.status==='active'){ S.gang.power=Math.max(0,S.gang.power-14); addXP(6); toast(`${n.name} is down. Motel BS power: <b>${S.gang.power} %</b>`,'bad',3000); if(S.gang.power<=0) gangFall('beaten'); }
  else if(n.kind==='boss'&&S.gang.status==='active'){ S.gang.power=Math.max(0,S.gang.power-25); toast(`Big Duke is down. Motel BS power: <b>${S.gang.power} %</b>`,'bad',3000); if(S.gang.power<=0) gangFall('beaten'); }
  else if(!n.gang&&!n.member&&n.pieces.length) toast(`${n.name} is down. You could take back the piece they bought.`,'',3500);
}
function hurtPlayer(d,src){ if(S.inside||player.busy) return; S.hp-=d; player.hurtT=5; shake=.18; SFX.punch(); if(S.hp<=0) beatenUp(src); }
async function beatenUp(src){ if(player.busy) return; player.busy=true; GAME.busy=true; const lost=S.bag.length; S.bag=[]; S.hp=100;
  await fade(true); if(player.inCar) exitCar(true); for(const g of gang.thugs) if(g.state==='chase'){ g.state='return'; g.aggroT=0; }
  player.pos.set(POI.basement.x+1.2,.22,POI.basement.z); S.wanted=0; advanceTime(120); await fade(false); GAME.busy=false; player.busy=false;
  SFX.bad(); toast(`<b>BEATEN UP</b> by ${src?src.name:'somebody'}. You woke up outside your parents' house. Everything in your bag is gone (${lost}).`,'bad',8000); }
async function busted(){ if(player.busy) return; player.busy=true; GAME.busy=true; for(const pc of police){ pc.active=false; pc.g.visible=false; } S.wanted=0; const lost=S.bag.length; S.bag=[];
  await fade(true); if(player.inCar) exitCar(true); player.pos.set(POI.basement.x+1.2,.22,POI.basement.z); advanceTime(180); await fade(false); GAME.busy=false; player.busy=false;
  SFX.bad(); toast(`<b>BUSTED.</b> Three hours at the station. They kept everything in your bag (${lost}).`,'bad',8000); }

// ---------- driving
function enterCar(v){ player.inCar=true; player.veh=v; player.g.visible=false; SFX.blip(); }
function exitCar(force){ const v=player.veh; if(!v) return; if(!force&&Math.abs(v.speed)>9) return; player.inCar=false; v.speed=0;
  const sx=-Math.cos(v.h), sz=Math.sin(v.h); player.pos.set(v.pos.x+sx*1.9,groundY(v.pos.x,v.pos.z),v.pos.z+sz*1.9); circlePush(player.pos,.4); pushFromCars(player.pos,.4);
  player.h=v.h; player.g.visible=true; player.veh=null; cam.yaw=v.h; }
function updateVehicle(v,dt,drive){
  const up=drive&&(K('KeyW')||K('ArrowUp')), dn=drive&&(K('KeyS')||K('ArrowDown')), lf=drive&&(K('KeyA')||K('ArrowLeft')), rt=drive&&(K('KeyD')||K('ArrowRight')), hb=drive&&K('Space');
  const st=(lf?1:0)-(rt?1:0);
  if(up) v.speed+=(v.speed<0?45:24)*dt; if(dn) v.speed-=(v.speed>0?45:16)*dt;
  if(!up&&!dn){ v.speed-=v.speed*1.1*dt; if(Math.abs(v.speed)<.3) v.speed=0; }
  if(hb) v.speed-=v.speed*1.4*dt;
  v.speed=clamp(v.speed,-14,v.type==='van'?33:41);
  v.steer=lerp(v.steer,st*.6,Math.min(1,dt*8));
  v.h+=v.steer*clamp(v.speed/9,-1,1)*(hb?3.6:2.3)*dt;
  v.pos.x+=Math.sin(v.h)*v.speed*dt; v.pos.z+=Math.cos(v.h)*v.speed*dt;
  const push=carCollide(v.pos,v.h,v); if(push>.03){ if(Math.abs(v.speed)>14&&drive){ shake=.25; SFX.thud(); } v.speed*=Math.max(.35,1-push*.9); }
  v.pos.y+=(groundY(v.pos.x,v.pos.z)-v.pos.y)*Math.min(1,dt*10);
  v.g.position.copy(v.pos); v.g.rotation.y=v.h+v.steer*(hb?.35:.12)*clamp(v.speed/20,-1,1);
  v.g.userData.body.rotation.z=-v.steer*clamp(v.speed/40,-1,1)*.12; v.g.userData.body.rotation.x=-clamp(v.speed,-20,20)*.0;
  v.g.userData.wheels.forEach(w=>w.rotation.x+=v.speed*dt/.46);
  if(drive&&Math.abs(v.speed)>3.5) runOver(v);
}
function runOver(v){ const L=(v.type==='van'?5:4.4)/2+.3, W=2.05/2+.25;
  for(const n of peds){ if(['dead','fly','ko'].includes(n.state)) continue; const p=n.g.position, q=carLocal(v,p.x,p.z); if(Math.abs(q.f)>L||Math.abs(q.s)>W) continue;
    const sp=Math.abs(v.speed), dir=Math.sign(v.speed); n.state='fly'; if(n.state==='talk') endTalk(n);
    n.vel.set(q.fx*sp*.45*dir+R(-1.5,1.5),6+sp*.12,q.fz*sp*.45*dir+R(-1.5,1.5)); n.spin=R(6,10); SFX.thud(); shake=.2; v.speed*=.85;
    if(sp>30&&!n.gang){ n.dead=true; crime(5,'You ran someone over. That\'s murder. Every cop is coming.'); if(n.member){ n.member=false; } } else { n.dead=false; if(!n.gang) crime(1,'Hit and run.'); if(n.member) n.trust=Math.max(0,n.trust-25); if(n.kind==='thug'&&S.gang.status==='active'){ n.hp=0; setTimeout(()=>onKO(n),50); } }
    if(!n.member&&!n.gang) n.join=Math.max(0,n.join-30);
  }
}

// ---------- interaction
let nearNPC=null, curAct=null;
function findInteract(){ if(player.inCar) return null; let best=null, bd=1e9; const P=player.pos;
  for(const it of INTER){ if(!!it.inside!==S.inside) continue; if(it.when&&!it.when()) continue; const d=Math.hypot(it.x-P.x,it.z-P.z); if(d<it.r&&d<bd){ bd=d; best={kind:'inter',it,label:it.label()}; } }
  nearNPC=null; if(!S.inside){ let nd=6;
    for(const n of peds){ if(n.state==='dead'||n.state==='fly') continue; const d=dxz(n.g.position,P);
      if(d<nd&&n.state!=='ko'){ nd=d; nearNPC=n; }
      if(d<2.3&&d<bd+.6){ if(n.state==='ko'){ if(n.pieces.length&&!n.member){ bd=d; best={kind:'take',n,label:`Take back ${itemTag(n.pieces[n.pieces.length-1])} from ${n.name}`}; } continue; } if(['chase','flee','hurt'].includes(n.state)) continue; bd=d; best={kind:'npc',n,label:n.member?`${n.name} (member)`:`Talk to ${n.name}`}; } } }
  return best; }
function interact(){ const a=curAct; if(!a) return; if(a.kind==='inter') a.it.act(); else if(a.kind==='npc') talkTo(a.n); else if(a.kind==='take') takeBack(a.n); }

// ---------- camera
let shake=0;
addEventListener('mousedown',e=>{ if(e.target.id==='gl') cam.drag=true; });
addEventListener('mouseup',()=>cam.drag=false);
addEventListener('mousemove',e=>{ if(!cam.drag||S.inside) return; cam.yaw-=e.movementX*.006; cam.pitch=clamp(cam.pitch+e.movementY*.004,.12,.9); cam.manualT=2.5; });
const camPos=V3(), camLook=V3();
function updateCamera(dt){
  if(cam.manualT>0) cam.manualT-=dt;
  let tx,ty,tz,dist,ht;
  if(S.inside){ camPos.lerp(V3(BX+.5,12.5,BZ+12.5),Math.min(1,dt*6)); camLook.lerp(V3(BX+.4,0,BZ-.4),Math.min(1,dt*6)); camera.position.copy(camPos); camera.lookAt(camLook); return; }
  if(player.inCar){ const v=player.veh; if(cam.manualT<=0) cam.yaw+=angDiff(v.h,cam.yaw)*Math.min(1,dt*3.2); tx=v.pos.x; ty=1.4; tz=v.pos.z; dist=10.5+Math.abs(v.speed)*.06; ht=4.4; }
  else { tx=player.pos.x; ty=player.pos.y+1.75; tz=player.pos.z; dist=cam.dist; ht=0; }
  const pitch=player.inCar?.33:cam.pitch; const h=dist*Math.sin(pitch)+(player.inCar?1.2:.6), back=dist*Math.cos(pitch);
  let want=V3(tx-Math.sin(cam.yaw)*back,ty+h,tz-Math.cos(cam.yaw)*back);
  // don't go inside buildings
  const from=V3(tx,ty,tz); for(let i=1;i<=10;i++){ const k=i/10; const q=from.clone().lerp(want,k); if(insideSolid(q.x,q.y,q.z)){ want=from.clone().lerp(want,Math.max(.25,(i-1.5)/10)); break; } }
  camPos.lerp(want,Math.min(1,dt*(player.inCar?7:9))); camLook.lerp(V3(tx,ty+(player.inCar?.6:0),tz),Math.min(1,dt*14));
  camera.position.copy(camPos); if(shake>0){ shake-=dt; camera.position.x+=R(-.15,.15); camera.position.y+=R(-.1,.1); } camera.lookAt(camLook);
}
function insideSolid(x,y,z){ for(const s of solids) if(x>s.x0-.3&&x<s.x1+.3&&z>s.z0-.3&&z<s.z1+.3&&y<s.h+.6&&s.h>2) return true; return false; }

// ----- 09_main.js
// ===================== 09 MAIN : lighting, HUD, keys, title, intro, loop
const GAME={state:'title',busy:false};
const bulb=new THREE.PointLight(0xffd59a,0,26,1.2); bulb.position.set(BX,3.3,BZ); scene.add(bulb);
const headlight=new THREE.SpotLight(0xfff2c0,0,45,.55,.6,1); scene.add(headlight,headlight.target);
function setInside(on){ cam.manualT=0; }
function updateLighting(){
  const hf=GAME.state==='title'?18.7:S.time/60;
  let dl= hf<5?0: hf<7?(hf-5)/2: hf<19?1: hf<21?1-(hf-19)/2: 0;
  const dusk=Math.max(0,1-Math.abs(hf-19.6)/1.6)*.85+Math.max(0,1-Math.abs(hf-6)/1.2)*.5;
  const focus=S.inside?player.pos:player.inCar?player.veh.pos:GAME.state==='title'?V3(30,0,-10):player.pos;
  const a=clamp((hf-6)/14,0,1)*Math.PI; const sx=dl>0?-Math.cos(a)*80:-40, sy=dl>0?Math.max(Math.sin(a),.25)*110:100, sz=dl>0?50:60;
  sun.position.set(focus.x+sx,sy,focus.z+sz); sun.target.position.copy(focus);
  if(S.inside&&GAME.state!=='title'){ scene.background.set(0x15110d); scene.fog.color.set(0x15110d); hemi.intensity=1.05; hemi.color.set(0xfff0d8); hemi.groundColor.set(0x5a4a3a); sun.intensity=.55; sun.color.set(0xffe4c0); bulb.intensity=30; headlight.intensity=0; for(const m of GLOW) m.emissiveIntensity=m.userData.strong?1.2:.5; return; }
  bulb.intensity=0;
  const sky=SKY_NIGHT.clone().lerp(SKY_DAY,dl); sky.lerp(SKY_DUSK,clamp(dusk*(1-dl*.45),0,.75));
  scene.background.copy(sky); scene.fog.color.copy(sky);
  hemi.intensity=.3+dl*.85; hemi.color.setRGB(lerp(.45,1,dl),lerp(.5,.98,dl),lerp(.75,.92,dl)); hemi.groundColor.setRGB(lerp(.12,.42,dl),lerp(.12,.38,dl),lerp(.18,.3,dl));
  sun.intensity=.18+dl*1.95; sun.color.setRGB(lerp(.62,1,dl),lerp(.7,.95,dl)-dusk*.12,lerp(.95,.86,dl)-dusk*.3);
  const nf=1-dl; for(const m of GLOW) m.emissiveIntensity=nf*(m.userData.strong?1.7:1.05);
  if(player.inCar&&nf>.3){ const v=player.veh, fx=Math.sin(v.h), fz=Math.cos(v.h); headlight.position.set(v.pos.x+fx*2.4,1.1,v.pos.z+fz*2.4); headlight.target.position.set(v.pos.x+fx*18,0,v.pos.z+fz*18); headlight.intensity=60*nf; } else headlight.intensity=0;
}

// ---------- markers
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,70,18,1,true),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide})); beam.position.y=35; scene.add(beam);
const bangTex=canvasTex(64,64,(g)=>{ g.fillStyle='#ffd23f'; g.beginPath(); g.arc(32,32,28,0,7); g.fill(); g.lineWidth=5; g.strokeStyle='#1b1424'; g.stroke(); g.fillStyle='#1b1424'; g.font='900 40px "Arial Black",sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('!',32,35); });
const bangs=[0,1,2,3].map(()=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:bangTex,depthTest:false})); s.scale.set(.9,.9,.9); s.visible=false; scene.add(s); return s; });
function updateMarkers(t){
  const g=curGoal>=0&&GOALS[curGoal].at&&GOALS[curGoal].at();
  beam.visible=!!g&&!S.inside&&GAME.state==='play'; if(beam.visible){ beam.position.x=g.x; beam.position.z=g.z; beam.material.opacity=.18+Math.sin(t*3)*.07; }
  const withOrder=peds.filter(n=>n.order&&!n.dead); bangs.forEach((b,i)=>{ const n=withOrder[i]; b.visible=!!n&&!S.inside; if(n){ b.position.set(n.g.position.x,2.45+Math.sin(t*4+i)*.1,n.g.position.z); } });
}

// ---------- HUD
let goalT=0, magnetT=0, saveT=0;
function nearestVehicle(){ let best=null,bd=3.8; for(const v of VEHS()){ const d=dxz(v.pos,player.pos); if(d<bd){ bd=d; best=v; } } return best; }
function updateHUD(dt,t){
  if(GAME.state!=='play'){ return; }
  $('money').textContent=money(S.money); $('money').classList.toggle('flash',moneyFlashT>0); if(moneyFlashT>0) moneyFlashT-=dt;
  $('clock').textContent=`DAY ${S.day} · ${clockStr()}`; $('clock').classList.toggle('night',isNight());
  const st=Math.ceil(S.wanted-.05); $('stars').innerHTML=st>0?'★'.repeat(st)+`<s>${'★'.repeat(5-st)}</s>`:''; $('stars').classList.toggle('on',st>0);
  if(player.hurtT>0) player.hurtT-=dt; else S.hp=Math.min(100,S.hp+dt*7);
  $('hpbar').classList.toggle('on',S.hp<99.5); $('hpbar').firstElementChild.style.width=S.hp+'%';
  if(hintT>0){ hintT-=dt; if(hintT<=0) $('hint').classList.remove('on'); }
  // prompt
  let pr=''; if(!uiOpen()&&!GAME.busy){ if(curAct) pr=`<kbd>E</kbd> ${curAct.label}`; if(!player.inCar&&!S.inside){ const v=nearestVehicle(); if(v) pr+=(pr?' &nbsp; ':'')+`<kbd>F</kbd> ${v.type==='van'?'Drive the van':'Drive'}`; } else if(player.inCar&&Math.abs(player.veh.speed)<2) pr='<kbd>F</kbd> Get out'; }
  setPrompt(pr);
  showTag(!uiOpen()&&!player.inCar&&!S.inside?nearNPC:null,camera);
  // minimap
  DYN_DOTS=[]; for(const n of peds){ if(n.member&&!n.dead&&dxz(n.g.position,player.pos)<90) DYN_DOTS.push({x:n.g.position.x,z:n.g.position.z,c:'#4cd964',r:3}); }
  for(const p of police) if(p.active) DYN_DOTS.push({x:p.pos.x,z:p.pos.z,c:Math.floor(t*6)%2?'#ff2a2a':'#2a6bff',r:4.5});
  for(const v of VEHS()) if(v!==player.veh) DYN_DOTS.push({x:v.pos.x,z:v.pos.z,c:'#4fb3a5',r:3.6});
  if(isNight()&&S.gang.status==='active') for(const g of gang.thugs) if(g.state!=='ko') DYN_DOTS.push({x:g.g.position.x,z:g.g.position.z,c:'#a55cff',r:3});
  DYN_ICONS=peds.filter(n=>n.order&&!n.dead).map(n=>({x:n.g.position.x,z:n.g.position.z,ch:'!',c:'#ffd23f',fg:'#1b1424',edge:!!n.order.accepted}));
  const fv=player.inCar?player.veh:null;
  drawMinimap({x:fv?fv.pos.x:player.pos.x,z:fv?fv.pos.z:player.pos.z,yaw:cam.yaw,k:fv?1.15:1.7,heading:fv?fv.h:player.h});
}

// ---------- keys
function onKey(code){
  if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(_){} }
  if(GAME.state!=='play') { if(UI.card) uiKey(code); return; }
  if(uiKey(code)) return;
  if(GAME.busy) return;
  if(code==='KeyE') interact();
  else if(code==='KeyF'){ if(player.inCar) exitCar(); else if(!S.inside){ const v=nearestVehicle(); if(v) enterCar(v); } }
  else if(code==='Space'){ if(!player.inCar) punch(); }
  else if(code==='Tab'||code==='KeyI') openPhone(0);
  else if(code==='Escape') openPause();
}
function openPause(){ openMenu({build(){ return {title:'PAUSED',text:`SDF · Fixe Beach demo · Day ${S.day}`,items:[
  {label:'Resume',act:closeMenu},
  {label:'Save the game',sub:'The game also saves every morning at 6:00.',act(){ saveGame(); toast('Saved.','good'); closeMenu(); }},
  {label:'Controls',sub:'WASD move · SHIFT run · E interact · F car · SPACE punch / handbrake · TAB phone · drag the mouse to turn the camera',disabled:true},
  {label:'Back to the title screen',sub:'Unsaved progress since the last save is lost.',act(){ location.reload(); }}]}; }}); }

// ---------- title + intro
function ensureAudio(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(_){} } }
document.body.classList.add('title');
$('btnCont').style.display=hasSave()?'':'none';
$('btnNew').onclick=()=>{ ensureAudio(); SFX.blip(); $('title').classList.add('off'); $('namebox').classList.add('on'); setTimeout(()=>$('nameIn').focus(),50); };
$('nameIn').addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Enter') startNew(); });
$('btnGo').onclick=()=>startNew();
async function startNew(){
  S.name=($('nameIn').value.trim()||'Kid').slice(0,16); $('namebox').classList.remove('on'); $('nameIn').blur();
  GAME.state='intro'; S.inside=true; player.pos.set(BX+5.3,0,BZ+1.2); player.h=-Math.PI/2; player.g.position.copy(player.pos); camPos.set(BX+.5,12.5,BZ+12.5); camLook.set(BX,0,BZ);
  for(const G of GARAGE) restockGarage(G);
  await card('Another winter up north.','Another shift at a job you hate.',3400);
  await card('So you packed one bag and drove south.','',2600);
  await card('FIXE BEACH','',2200);
  await card('Your parents\' basement.','Rent free. For now.',2800);
  document.body.classList.remove('title'); $('title').classList.add('gone'); GAME.state='play';
  await say('DAD (upstairs)',`${S.name}! You've got until spring to find a real job. A REAL one.`);
  await say('MOM (upstairs)','And do something about that smell down there. It\'s coming through the vents.');
  await say(S.name,'A real job. Sure. Or I make something of my own. Something people would follow.');
  updateGoals(); saveGame();
}
$('btnCont').onclick=()=>{ ensureAudio(); if(!loadGame()) return; $('title').classList.add('off','gone'); document.body.classList.remove('title'); GAME.state='play';
  player.pos.set(POI.basement.x+1.2,.22,POI.basement.z); player.h=Math.PI/2; cam.yaw=Math.PI/2; camPos.set(player.pos.x-8,6,player.pos.z); camLook.copy(player.pos);
  toast(`Welcome back, ${S.name}. Day ${S.day}.`,'',4000); updateGoals(); };

// ---------- loop
buildStaticMap();
let last=performance.now();
function frame(){
  requestAnimationFrame(frame);
  const now=performance.now(), dt=Math.min(.05,(now-last)/1000), t=now/1000; last=now;
  updateSew(dt);
  const run=GAME.state==='play'&&!uiOpen()&&!GAME.busy;
  if(GAME.state==='title'){ const a=t*.05; camera.position.set(30+Math.cos(a)*95,42,-10+Math.sin(a)*95); camera.lookAt(30,0,-10); updatePeds(dt,t,V3(30,0,-10)); updateTraffic(dt,V3(30,0,-10)); }
  if(run){
    advanceTime(dt*2);
    if(player.inCar) updateVehicle(player.veh,dt,true); else updatePlayerFoot(dt);
    for(const v of VEHS()) if(v!==player.veh&&Math.abs(v.speed)>.05) updateVehicle(v,dt,false);
    const focus=player.inCar?player.veh.pos:player.pos;
    if(!S.inside){ updatePeds(dt,t,focus); updateTraffic(dt,focus); }
    updatePolice(dt,t);
    if(hasPerk('magnet')&&!S.inside){ magnetT-=dt; if(magnetT<=0){ magnetT=1; for(const n of peds) if(!n.member&&!n.hate&&!n.gang&&n.join<90&&dxz(n.g.position,player.pos)<8) n.join+=1; } }
    curAct=findInteract();
    goalT-=dt; if(goalT<=0){ goalT=.5; updateGoals(); }
  } else if(GAME.state==='play'){ curAct=null; }
  if(GAME.state!=='title') updateCamera(dt);
  updateLighting(); updateMarkers(t); updateHUD(dt,t);
  seaTex.offset.x+=dt*.004; seaTex.offset.y+=dt*.002; foam.material.opacity=.55+Math.sin(t*1.4)*.2;
  renderer.render(scene,camera);
}
frame();
window.__sdf={ev:(c)=>eval(c),cam,camera,van:()=>van,S,player,car,peds,gang,police,traffic,GAME,INTER,POI,BPOI,advanceTime,openPhone,becomeMember,addJoin,makePiece,makeFabric,saveGame,loadGame,GOALS,DUMPSTERS,GARAGE,solids};

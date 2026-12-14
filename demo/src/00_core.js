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

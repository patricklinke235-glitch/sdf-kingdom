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
renderer.domElement.id='gl';
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();
const SKY_DAY=new THREE.Color(0x9fdcff), SKY_DUSK=new THREE.Color(0xff9a6b), SKY_NIGHT=new THREE.Color(0x141a3a);
scene.background=SKY_DAY.clone();
scene.fog=new THREE.Fog(0x9fdcff,110,300);
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,700);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});

const hemi=new THREE.HemisphereLight(0xffffff,0x7aa860,1.5); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff4e0,2.3);
sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:260});
sun.shadow.bias=-.0005; sun.shadow.normalBias=.02;
scene.add(sun,sun.target);

// ---------- toon materials
const grad=new THREE.DataTexture(new Uint8Array([85,160,220,255]),4,1,THREE.RedFormat);
grad.minFilter=grad.magFilter=THREE.NearestFilter; grad.needsUpdate=true;
const _mc={};
function M(c){ return _mc[c]||(_mc[c]=new THREE.MeshToonMaterial({color:c,gradientMap:grad})); }
const _bc={};
function MB(c){ return _bc[c]||(_bc[c]=new THREE.MeshBasicMaterial({color:c})); }
const darker=(c,k=.75)=>new THREE.Color(c).multiplyScalar(k).getHex();
const OUTLINE=new THREE.MeshBasicMaterial({color:0x1b1424,side:THREE.BackSide});
function outline(m,t=.05){ const o=new THREE.Mesh(m.geometry,OUTLINE); o.scale.setScalar(1+t); o.castShadow=false; o.receiveShadow=false; o.userData.isOutline=true; m.add(o); return m; }
// night-glow materials (windows, lamps, neon) : updated by the day cycle
const GLOW=[];
function glowMat(dayColor,nightColor,strong=false){ const m=new THREE.MeshToonMaterial({color:dayColor,gradientMap:grad,emissive:new THREE.Color(nightColor),emissiveIntensity:0}); m.userData.strong=strong; GLOW.push(m); return m; }
const GLASS=glowMat(0x8fd0f0,0xffd27a);
const LAMP=glowMat(0xf6f1d8,0xfff1b0,true);

function mk(geo,mat,x=0,y=0,z=0,p=scene,o=0){ const m=new THREE.Mesh(geo,typeof mat==='number'?M(mat):mat); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; p.add(m); if(o) outline(m,o); return m; }
const box=(w,h,d,c,x,y,z,p,o)=>mk(new THREE.BoxGeometry(w,h,d),c,x,y,z,p,o);
const rbox=(w,h,d,r,c,x,y,z,p,o)=>mk(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.001,h/2-.001,d/2-.001)),c,x,y,z,p,o);
const cyl=(rt,rb,h,c,x,y,z,p,seg=16,o)=>mk(new THREE.CylinderGeometry(rt,rb,h,seg),c,x,y,z,p,o);
const sph=(r,c,x,y,z,p,o)=>mk(new THREE.SphereGeometry(r,18,14),c,x,y,z,p,o);
const cone=(r,h,c,x,y,z,p,seg=12)=>mk(new THREE.ConeGeometry(r,h,seg),c,x,y,z,p);
function flat(w,d,c,x,y,z,p=scene){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),typeof c==='number'?M(c):c); m.rotation.x=-Math.PI/2; m.position.set(x,y,z); m.receiveShadow=true; p.add(m); return m; }

function canvasTex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
function fitFont(g,text,maxW,size,font='"Arial Black",Impact,sans-serif',weight='900'){ g.font=`${weight} ${size}px ${font}`; while(g.measureText(text).width>maxW&&size>8){ size-=2; g.font=`${weight} ${size}px ${font}`; } return size; }
// a sign board. style: 'board' (painted) | 'neon' (glows at night)
function sign(text,w,h,{bg='#fff6d8',fg='#2b2926',sub=null,font='"Arial Black",Impact,sans-serif',neon=null,border='#2b2926',stretch=1}={}){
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
  });
  let mat;
  if(neon){ mat=new THREE.MeshToonMaterial({map:tex,gradientMap:grad,emissive:new THREE.Color(0xffffff),emissiveMap:tex,emissiveIntensity:0}); mat.userData.strong=true; GLOW.push(mat); }
  else mat=new THREE.MeshToonMaterial({map:tex,gradientMap:grad});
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

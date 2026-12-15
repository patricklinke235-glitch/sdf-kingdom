// ----- 00_core.js
// ===================== 00 CORE : helpers, renderer, post-processing, materials, input, sound
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const $ = id => document.getElementById(id);
let _s = 20261213;
function rnd(){ _s|=0; _s=_s+0x6D2B79F5|0; let t=Math.imul(_s^_s>>>15,1|_s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }
const RS=(a,b)=>a+rnd()*(b-a), pickS=a=>a[Math.floor(rnd()*a.length)];
const R=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{ t=clamp(t,0,1); return t*t*(3-2*t); };
const dxz=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2); if(d>Math.PI)d-=Math.PI*2; if(d<-Math.PI)d+=Math.PI*2; return d;};
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// deterministic value noise (terrain, placement)
function hash2(x,y){ let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263); h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }
function vnoise(x,y){ const xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi; const u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  const a=hash2(xi,yi), b=hash2(xi+1,yi), c=hash2(xi,yi+1), d=hash2(xi+1,yi+1); return lerp(lerp(a,b,u),lerp(c,d,u),v); }
function fbm2(x,y,o=4){ let s=0,a=.5,f=1,n=0; for(let i=0;i<o;i++){ s+=a*vnoise(x*f+i*17.3,y*f-i*9.1); n+=a; a*=.5; f*=2.03; } return s/n; }

// ---------- renderer / scene
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
const PR=Math.min(devicePixelRatio,1.5);
renderer.setPixelRatio(PR);
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0;
renderer.domElement.id='gl';
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x2a1d45,.0085);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,2000);

const hemi=new THREE.HemisphereLight(0x8a7ad8,0x1a2412,.9); scene.add(hemi);
const moon=new THREE.DirectionalLight(0xb9b4ff,1.6);
moon.castShadow=true; moon.shadow.mapSize.set(2048,2048);
Object.assign(moon.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:320});
moon.shadow.bias=-.0004; moon.shadow.normalBias=.04;
scene.add(moon,moon.target);
// warm light pool : a few real point lights jump to the nearest lanterns / torches / fires
const LIGHT_SRC=[]; // {pos:Vector3, color, power, flicker}
const LPOOL=[]; for(let i=0;i<8;i++){ const l=new THREE.PointLight(0xffa040,0,16,2); l.castShadow=false; scene.add(l); LPOOL.push(l); }
function lightSrc(x,y,z,color=0xff9a3a,power=26,flicker=1){ const s={pos:V3(x,y,z),color:new THREE.Color(color),power,flicker,ph:Math.random()*9}; LIGHT_SRC.push(s); return s; }

// ---------- post-processing : bloom + grade (purple shadows, vignette, grain)
const RT=new THREE.WebGLRenderTarget(innerWidth*PR,innerHeight*PR,{type:THREE.HalfFloatType,samples:4});
const composer=new EffectComposer(renderer,RT);
composer.setPixelRatio(PR);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.85,.55,.72);
composer.addPass(bloom);
const GradeShader={ uniforms:{tDiffuse:{value:null},time:{value:0},tint:{value:new THREE.Color(0x6a5ad8)},sat:{value:1.12},vig:{value:.55},flash:{value:0},hurt:{value:0},trip:{value:0}},
  vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform sampler2D tDiffuse; uniform float time,sat,vig,flash,hurt,trip; uniform vec3 tint; varying vec2 vUv;
    vec3 hueRot(vec3 c,float a){ const vec3 k=vec3(.57735); float ca=cos(a); return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.-ca); }
    void main(){ vec2 uv=vUv; vec4 c;
      if(trip>.001){ vec2 w=vec2(sin(uv.y*9.+time*1.1)+sin(uv.y*23.-time*1.7)*.4, cos(uv.x*8.-time*.9)+cos(uv.x*19.+time*1.3)*.4)*.0032*trip;
        float r=length(uv-.5); uv+=w+(uv-.5)*sin(time*.7)*.012*trip*r;
        vec2 sp=(uv-.5)*.006*trip*(.6+.4*sin(time*.5));
        c=vec4(texture2D(tDiffuse,uv+sp).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-sp).b,1.);
        c.rgb=mix(c.rgb,hueRot(c.rgb,sin(time*.23)*.9+r*1.4),trip*.35);
        c.rgb+=vec3(.5,.1,.6)*pow(r,2.)*trip*.18; }
      else c=texture2D(tDiffuse,uv);
      float l=dot(c.rgb,vec3(.299,.587,.114));
      c.rgb=mix(vec3(l),c.rgb,sat);
      c.rgb=mix(c.rgb,c.rgb*tint*1.6,(1.-smoothstep(0.,.35,l))*.45);
      vec2 d=vUv-.5; float v=smoothstep(.82,.2,length(d*vec2(1.15,1.))); c.rgb*=mix(1.-vig,1.,v);
      c.rgb=mix(c.rgb,vec3(.55,0.,.02)*(1.2-v),hurt*.55*(1.-v*.6));
      float n=fract(sin(dot(vUv*vec2(1234.,567.)+fract(time)*7.,vec2(12.9898,78.233)))*43758.5453); c.rgb+=(n-.5)*.025;
      c.rgb+=flash*vec3(.8,.75,1.);
      gl_FragColor=c; }` };
const grade=new ShaderPass(GradeShader); composer.addPass(grade);
composer.addPass(new OutputPass());
// old-PS2 finish : 15-bit colour with an ordered (Bayer) dither, done after the sRGB output like the console did on its frame buffer
const PS2Shader={ uniforms:{tDiffuse:{value:null},k:{value:1}}, vertexShader:GradeShader.vertexShader,
  fragmentShader:`uniform sampler2D tDiffuse; uniform float k; varying vec2 vUv;
    float b2(vec2 a){ a=floor(a); return fract(dot(a,vec2(.5,a.y*.75))); } float b4(vec2 a){ return b2(.5*a)*.25+b2(a); }
    void main(){ vec4 c=texture2D(tDiffuse,vUv); float d=b4(gl_FragCoord.xy)-.5; vec3 q=floor(c.rgb*31.+.5+d)/31.; gl_FragColor=vec4(mix(c.rgb,q,k),c.a); }` };
const ps2=new ShaderPass(PS2Shader); composer.addPass(ps2);
addEventListener('resize',()=>{ renderer.setSize(innerWidth,innerHeight); composer.setSize(innerWidth,innerHeight); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); });

// ---------- materials
const _mc={};
function M(c){ return _mc[c]||(_mc[c]=new THREE.MeshLambertMaterial({color:c})); }
function MC(c){ return _mc['f'+c]||(_mc['f'+c]=new THREE.MeshLambertMaterial({color:c,flatShading:true})); }
const _bc={};
function MB(c){ return _bc[c]||(_bc[c]=new THREE.MeshBasicMaterial({color:c})); }
function TM(o={}){ return new THREE.MeshLambertMaterial(o); }
function SM(o={}){ return new THREE.MeshStandardMaterial({roughness:.92,metalness:0,...o}); }
const dirty=c=>c, mute=c=>c;
const darker=(c,k=.75)=>new THREE.Color(c).multiplyScalar(k).getHex();
function outline(m){ return m; }
// night-glow materials (windows, lanterns) : emissive scaled by the night factor
const GLOW=[];
function glowMat(base,em,k=1,o={}){ const m=new THREE.MeshLambertMaterial({color:base,emissive:new THREE.Color(em),emissiveIntensity:k,...o}); m.userData.k=k; GLOW.push(m); return m; }
const LAMP=glowMat(0x2a1a08,0xffb050,3.2);
const GLASS=glowMat(0x1a1410,0xffa040,2.2);

function mk(geo,mat,x=0,y=0,z=0,p=scene){ const m=new THREE.Mesh(geo,typeof mat==='number'?M(mat):mat); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; p.add(m); return m; }
const box=(w,h,d,c,x,y,z,p)=>mk(new THREE.BoxGeometry(w,h,d),c,x,y,z,p);
const rbox=(w,h,d,r,c,x,y,z,p)=>mk(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2-.001,h/2-.001,d/2-.001)),c,x,y,z,p);
const cyl=(rt,rb,h,c,x,y,z,p,seg=12)=>mk(new THREE.CylinderGeometry(rt,rb,h,seg),c,x,y,z,p);
const sph=(r,c,x,y,z,p,ws=14,hs=10)=>mk(new THREE.SphereGeometry(r,ws,hs),c,x,y,z,p);
const cone=(r,h,c,x,y,z,p,seg=12)=>mk(new THREE.ConeGeometry(r,h,seg),c,x,y,z,p);
function flat(w,d,c,x,y,z,p=scene){ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),typeof c==='number'?M(c):c); m.rotation.x=-Math.PI/2; m.position.set(x,y,z); m.receiveShadow=true; p.add(m); return m; }
function place(m,x,y,z,ry=0,p=scene){ m.position.set(x,y,z); m.rotation.y=ry; p.add(m); return m; }

function canvasTex(w,h,draw,srgb=true){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
// normal map from the brightness of a canvas texture (bright = high)
function normalFrom(tex,strength=2.5){ const cv=tex.image, w=cv.width, h=cv.height; const src=cv.getContext('2d').getImageData(0,0,w,h).data;
  const out=document.createElement('canvas'); out.width=w; out.height=h; const og=out.getContext('2d'); const id=og.createImageData(w,h);
  const L=(x,y)=>{ x=(x+w)%w; y=(y+h)%h; const i=(y*w+x)*4; return (src[i]+src[i+1]+src[i+2])/765; };
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const dx=(L(x+1,y)-L(x-1,y))*strength, dy=(L(x,y-1)-L(x,y+1))*strength; const l=Math.hypot(dx,dy,1); const i=(y*w+x)*4;
    id.data[i]=(-dx/l*.5+.5)*255; id.data[i+1]=(-dy/l*.5+.5)*255; id.data[i+2]=(1/l*.5+.5)*255; id.data[i+3]=255; }
  og.putImageData(id,0,0); const t=new THREE.CanvasTexture(out); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; }
function fitFont(g,text,maxW,size,font='Cinzel,Georgia,serif',weight='700'){ g.font=`${weight} ${size}px ${font}`; while(g.measureText(text).width>maxW&&size>8){ size-=2; g.font=`${weight} ${size}px ${font}`; } return size; }
// painted wooden sign
function sign(text,w,h,{bg='#3a2616',fg='#e8d8b0',font='Cinzel,Georgia,serif',stretch=1,glow=0,wood=true}={}){
  const W=512, H=Math.max(64,Math.round(512*h/w));
  const tex=canvasTex(W,H,g=>{
    g.fillStyle=bg; g.fillRect(0,0,W,H);
    if(wood){ for(let y=0;y<H;y+=H/4){ g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,y,W,2); } for(let i=0;i<500;i++){ g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,220,170'},${Math.random()*.08})`; g.fillRect(Math.random()*W,Math.random()*H,8+Math.random()*30,1.5); } }
    g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle';
    fitFont(g,text,W*.84,Math.round(H*.62/stretch),font);
    g.save(); g.translate(W/2,H*.53); g.scale(1,stretch); if(glow){ g.shadowColor=fg; g.shadowBlur=14; } g.fillText(text,0,0); g.restore();
    g.strokeStyle='rgba(0,0,0,.5)'; g.lineWidth=8; g.strokeRect(4,4,W-8,H-8);
  });
  const mat=glow?new THREE.MeshLambertMaterial({map:tex,emissive:new THREE.Color(0xffffff),emissiveMap:tex,emissiveIntensity:glow}):new THREE.MeshLambertMaterial({map:tex});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat); m.castShadow=false; m.userData.tex=tex; return m;
}

// ---------- input
const keys={};
let BOOTED=false;   // true once every file is loaded (99_start.js). Before that a key is only remembered : the game is not there yet to answer it
addEventListener('keydown',e=>{
  if(e.target&&e.target.tagName==='INPUT') return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)) e.preventDefault();
  keys[e.code]=true; if(e.repeat) return; if(BOOTED&&typeof onKey==='function') onKey(e.code,e);
});
addEventListener('keyup',e=>{ keys[e.code]=false; });
addEventListener('blur',()=>{ for(const k in keys) keys[k]=false; });
const K=c=>!!keys[c];

// ---------- sound : tiny synth + a dark ambient drone, no files
let AC=null, MASTER=null;
function initAudio(){ if(AC) return; try{ AC=new (window.AudioContext||window.webkitAudioContext)(); MASTER=AC.createGain(); MASTER.gain.value=.9; MASTER.connect(AC.destination); startAmbient(); }catch(e){} }
function beep(f=600,d=.08,type='square',v=.035,delay=0,slide=0){ if(!AC) return; const t=AC.currentTime+delay; const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g).connect(MASTER); o.start(t); o.stop(t+d+.02); }
function noiseBurst(d=.15,v=.12,freq=1200,delay=0,q=.8){ if(!AC) return; const t=AC.currentTime+delay; const len=Math.floor(AC.sampleRate*d); const b=AC.createBuffer(1,len,AC.sampleRate), ch=b.getChannelData(0); for(let i=0;i<len;i++) ch[i]=(Math.random()*2-1)*(1-i/len);
  const s=AC.createBufferSource(); s.buffer=b; const f=AC.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq; f.Q.value=q; const g=AC.createGain(); g.gain.value=v; s.connect(f).connect(g).connect(MASTER); s.start(t); }
let AMB=null;
function startAmbient(){ if(!AC) return; const g=AC.createGain(); g.gain.value=0; g.connect(MASTER); const lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=420; lp.connect(g);
  const os=[55,55.4,82.4,110.2].map((f,i)=>{ const o=AC.createOscillator(); o.type=i<2?'sawtooth':'triangle'; o.frequency.value=f; const og=AC.createGain(); og.gain.value=i<2?.05:.035; o.connect(og).connect(lp); o.start(); return o; });
  const lfo=AC.createOscillator(); lfo.frequency.value=.07; const lg=AC.createGain(); lg.gain.value=180; lfo.connect(lg).connect(lp.frequency); lfo.start();
  // wind
  const len=AC.sampleRate*4, b=AC.createBuffer(1,len,AC.sampleRate), ch=b.getChannelData(0); let last=0; for(let i=0;i<len;i++){ last=last*.985+(Math.random()*2-1)*.015; ch[i]=last*6; }
  const ws=AC.createBufferSource(); ws.buffer=b; ws.loop=true; const wf=AC.createBiquadFilter(); wf.type='bandpass'; wf.frequency.value=500; wf.Q.value=.6; const wg=AC.createGain(); wg.gain.value=.25; ws.connect(wf).connect(wg).connect(g); ws.start();
  const wl=AC.createOscillator(); wl.frequency.value=.11; const wlg=AC.createGain(); wlg.gain.value=300; wl.connect(wlg).connect(wf.frequency); wl.start();
  g.gain.linearRampToValueAtTime(.55,AC.currentTime+4); AMB={g,lp,os};
}
const SFX={
  slash(){ noiseBurst(.16,.2,2400,0,1.2); beep(380,.09,'sawtooth',.025,0,.5); },
  punch(){ noiseBurst(.1,.16,900,0,.9); beep(150,.07,'triangle',.03,0,.6); },
  orb(){ beep(520,.5,'sine',.035,0,.4); beep(780,.4,'sine',.02,.05,.5); },
  forge(){ noiseBurst(.06,.22,3200,0,2); beep(1800,.18,'triangle',.025,0,.98); },
  hit(){ noiseBurst(.1,.25,500); beep(110,.15,'square',.06,0,.5); },
  hurt(){ beep(160,.22,'sawtooth',.07,0,.6); noiseBurst(.12,.15,300); },
  growl(){ beep(70,.6,'sawtooth',.05,0,1.4); beep(52,.7,'sawtooth',.04,.05,1.2); },
  howl(){ beep(330,1.4,'sine',.04,0,1.6); beep(335,1.3,'sine',.025,.1,1.5); },
  shriek(){ beep(900,.8,'sawtooth',.03,0,.4); beep(1200,.6,'sine',.03,.1,.5); },
  loot(){ [523,659,784,1047,1319].forEach((f,i)=>beep(f,.25,'triangle',.05,i*.08)); },
  mythic(){ [392,523,659,784,1047,1319,1568].forEach((f,i)=>beep(f,.35,'sine',.05,i*.09)); },
  good(){ [523,659,784,1047].forEach((f,i)=>beep(f,.16,'triangle',.05,i*.09)); },
  blip(){ beep(720,.04,'triangle',.03); },
  sew(){ beep(1400,.025,'square',.015); },
  engine(){ beep(60,.3,'sawtooth',.05,0,1.5); },
  fanfare(){ [392,392,523,659,784,659,784,1047].forEach((f,i)=>beep(f,.3,'triangle',.06,i*.16)); [196,262,330].forEach((f,i)=>beep(f,1.6,'sine',.05,.9+i*.02)); },
};

// ----- 00a_data.js
// ===================== 00a DATA : the numbers live in JSON files (design document 18.3), so the balance changes without touching the code
async function loadData(name){ const r=await fetch('data/'+name+'.json',{cache:'no-store'}); if(!r.ok) throw new Error('SDF Kingdom : data/'+name+'.json is missing ('+r.status+')'); return r.json(); }
const DATA={combat:await loadData('combat'),balance:await loadData('balance')};
let STATS_READY=false;   // true once 11_stats.js has run : the life bar uses the real maximum from then on

// ----- 01_data.js
// ===================== 01 DATA : fabrics, rarities, palettes, the town
const TOWN='Dunmere';
const RARITY=[
  {n:'Common',    c:'#b4b9c0', hex:0xb4b9c0},
  {n:'Uncommon',  c:'#4cc46a', hex:0x4cc46a},
  {n:'Rare',      c:'#3d8bff', hex:0x3d8bff},
  {n:'Epic',      c:'#a55cff', hex:0xa55cff},
  {n:'Legendary', c:'#ff9a2e', hex:0xff9a2e},
  {n:'Mythic',    c:'#5ad8ff', hex:0x5ad8ff},
];
// keys are the weave patterns drawFabric() knows
const FABRICS={
  cotton:  {n:'Linen',       c:0xcdbf9c, r:0},
  twill:   {n:'Wool',        c:0x6a5a44, r:0},
  leather: {n:'Leather',     c:0x4a3020, r:1},
  denim:   {n:'Old-world denim', c:0x34507a, r:2},
  fleece:  {n:'Fleece',      c:0x4f5d4a, r:1},
  corduroy:{n:'Corduroy',    c:0x7a5430, r:1},
  nylon:   {n:'Nylon',       c:0x2c2d33, r:2},
  flannel: {n:'Flannel',     c:0x7a2a24, r:1},
  fur:     {n:'Gloomfur',    c:0x3a2c4c, r:3, say:'Dark, warm, never worn. Sew it at your machine.'},
  hide:    {n:'Imp hide',    c:0x6a2420, r:2, say:'Red, tough, still warm. Two make a balaclava.'},
  spore:   {n:'Glowcap felt', c:0x6a3a9a, r:3, say:'Soft, purple, it glows a little. The dwarves want three.'},
  pelt:    {n:'Pack Mother pelt', c:0x1e1828, r:2, say:'Almost black, with grey streaks. Three make a cloak.'},
  silk:    {n:'Wraith silk', c:0x4ec8f0, r:5, say:'Cold as moonlight. It glows in the dark.'},
};
const fabHex=k=>'#'+FABRICS[k].c.toString(16).padStart(6,'0');
const SKINS=[0xe0b494,0xd8a882,0xc08a62,0x9a6844,0x6e4a30,0xe8c4a4,0xb07a52];
const HAIRS=[0x2a1d14,0x4a3020,0x7a5a34,0x161412,0x6a3a1e,0x8a8680,0x9a7a48,0x1e1814];
// peasants wear earth : linen, wool, dyed browns and dull reds
const TUNICS=[0x6a5a44,0x5a4a32,0x7a3a2a,0x4a5a3a,0x8a7a5a,0x3a4a5a,0x6a4a5a,0x9a8a6a,0x5a3a24];
const LEGS=[0x4a3a2a,0x3a3a34,0x5a4a3a,0x2e2a26,0x6a5a44];
const RICH=[0x5a1a2a,0x1a2a5a,0x2a4a2a,0x4a1a5a,0x6a4a10];
const NAMES=['Aldric','Cedric','Dunstan','Edda','Fenna','Gisla','Hamon','Isolde','Jory','Lys','Maud','Nell','Osric','Perrin','Rowan','Sabine','Tamsin','Ulric','Wynn','Brannoc','Hild','Mirela','Elric','Yseult'];
// SDF pieces : {kind:'piece',pat,fab:[..],r,no,name}
let PIECE_NO=0;
function newPiece(pat,fab,r,name){ PIECE_NO++; return {kind:'piece',pat,fab,r,no:PIECE_NO,name}; }
const RECIPES=[
  {id:'mantle', n:'Sacred Mantle',        d:'A gift for a creature. Creatures who wear SDF serve SDF.', need:{fur:1}, pat:'mantle', fab:['fur','cotton'], r:3, forCreature:true},
  {id:'hoodie', n:'Gloomfur Hoodie',      d:'For you. People follow what they want to wear.',           need:{fur:1,cotton:1}, pat:'hoodie', fab:['fur','cotton','cotton'], r:3},
  {id:'bala',   n:'Imp-hide Balaclava',   d:'Cut from what bit you. Wear it : a third less damage.',       need:{hide:2}, pat:'balaclava', fab:['hide','hide'], r:2},
  {id:'ghood',  n:'Glowcap Hood',         d:'Sacred. For Thane Gorrim of Ironroot Hold. Dwarves who wear SDF forge for SDF.', need:{spore:3}, pat:'hood', fab:['spore'], r:3, forCreature:true},
  {id:'bandage',n:'Bandages ×3',          d:'Linen torn into strips (design document 10.6). H : 80 Life in 2 seconds. You carry 5 at most.', need:{cotton:1}, r:0, consumable:true},
  {id:'tuque',  n:'Wraith-silk Tuque',    d:'Mythic. It glows. Hits harder, scares nobody away.',       need:{silk:1}, pat:'tuque', fab:['silk'], r:5},
];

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
    case 'spore': { // Glowcap felt : matted purple fibres with little glowing spores in it
      for(let i=0;i<W*H/5;i++){ g.fillStyle=Math.random()<.5?`rgba(255,200,255,${Math.random()*.08})`:`rgba(10,0,20,${Math.random()*.14})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,1+Math.random()*2.5,.6+Math.random()*1.4,Math.random()*3,0,7); g.fill(); }
      for(let i=0;i<W*H/90;i++){ const x=Math.random()*W, y=Math.random()*H, r=.8+Math.random()*1.8; const gr=g.createRadialGradient(x,y,0,x,y,r*2.4); gr.addColorStop(0,Math.random()<.6?'rgba(240,170,255,.95)':'rgba(140,240,255,.9)'); gr.addColorStop(1,'rgba(200,120,255,0)'); g.fillStyle=gr; g.fillRect(x-r*2.4,y-r*2.4,r*4.8,r*4.8); }
      break; }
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
function texMat(key,tex,o={}){ if(_tm[key]) return _tm[key]; const m=o.phong?new THREE.MeshPhongMaterial({map:tex,shininess:o.phong,specular:0x2a2a2a,side:THREE.DoubleSide,flatShading:true,alphaTest:o.alpha?.5:0}):new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide,flatShading:true,alphaTest:o.alpha?.5:0}); return _tm[key]=m; }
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

// ----- 01c_tex.js
// ===================== 01c WORLD TEXTURES : stone, cobble, shingles, thatch, planks, metal, bark, leaves, slate, moss, fur, bone, banners
const WT={};
function wtex(key,w,h,draw,normal=0){ if(WT[key]) return WT[key]; const map=canvasTex(w,h,draw); map.wrapS=map.wrapT=THREE.RepeatWrapping; return WT[key]={map,normal:normal?normalFrom(map,normal):null}; }
function trep(o,rx,ry){ const m=o.map.clone(); m.repeat.set(rx,ry); m.needsUpdate=true; let n=null; if(o.normal){ n=o.normal.clone(); n.repeat.set(rx,ry); n.needsUpdate=true; } return {map:m,normal:n}; }
function wmat(o,rx=1,ry=1,extra={}){ const t=trep(o,rx,ry); return SM({map:t.map,normalMap:t.normal,normalScale:new THREE.Vector2(1,1),...extra}); }
const cs=(hex,k)=>{ const c=new THREE.Color(hex); c.offsetHSL(0,0,0); return '#'+c.multiplyScalar(k).getHexString(); };
// draw something that tiles : repeat it at x±W / y±H when it crosses an edge
function wrapDraw(W,H,x,y,w,h,f){ for(const ox of [0,-W,W]) for(const oy of [0,-H,H]){ if(x+ox+w<0||x+ox>W||y+oy+h<0||y+oy>H) continue; f(x+ox,y+oy); } }
function rr(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.lineTo(x+w-r,y); g.quadraticCurveTo(x+w,y,x+w,y+r); g.lineTo(x+w,y+h-r); g.quadraticCurveTo(x+w,y+h,x+w-r,y+h); g.lineTo(x+r,y+h); g.quadraticCurveTo(x,y+h,x,y+h-r); g.lineTo(x,y+r); g.quadraticCurveTo(x,y,x+r,y); }

// cut stone blocks (2 m tile)
function stoneTex(tone=0x6a6474,key='a'){ return wtex('stone|'+tone+key,256,256,(g,W,H)=>{
  g.fillStyle='#17151a'; g.fillRect(0,0,W,H); const rows=8, rh=H/rows;
  for(let r=0;r<rows;r++){ let x=(r%2)*22+Math.random()*8; const x0=x; while(x<x0+W){ const bw=34+Math.random()*34; const k=.62+Math.random()*.5;
      wrapDraw(W,H,x,r*rh,bw,rh,(X,Y)=>{ const gr=g.createLinearGradient(X,Y,X+bw,Y+rh); gr.addColorStop(0,cs(tone,k*1.15)); gr.addColorStop(1,cs(tone,k*.8)); g.fillStyle=gr; rr(g,X+2,Y+2,bw-4,rh-4,3); g.fill();
        g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(X+3,Y+3,bw-6,2); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(X+3,Y+rh-5,bw-6,2); });
      x+=bw; } }
  speckle(g,W,H,5000,.14,false,1.5); speckle(g,W,H,2500,.08,true,1.5);
  for(let i=0;i<14;i++){ let x=Math.random()*W, y=Math.random()*H; g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); for(let k=0;k<4;k++) g.lineTo(x+=(Math.random()-.5)*12,y+=Math.random()*10); g.stroke(); }
  for(let i=0;i<10;i++){ const x=Math.random()*W; const gr=g.createLinearGradient(0,H*.5,0,H); gr.addColorStop(0,'rgba(40,60,30,0)'); gr.addColorStop(1,'rgba(40,60,30,.35)'); g.fillStyle=gr; g.fillRect(x,H*.5,6+Math.random()*14,H*.5); }
},3); }
// rough rubble stone (foundations, slum walls)
function rubbleTex(){ return wtex('rubble',256,256,(g,W,H)=>{ g.fillStyle='#1a181c'; g.fillRect(0,0,W,H);
  for(let i=0;i<120;i++){ const x=Math.random()*W, y=Math.random()*H, r=10+Math.random()*16, k=.5+Math.random()*.55;
    wrapDraw(W,H,x-r,y-r,r*2,r*2,(X,Y)=>{ g.fillStyle=cs(pick([0x6a6458,0x5a5a60,0x7a6a58]),k); g.beginPath(); for(let a=0;a<7;a++){ const an=a/7*Math.PI*2, rr2=r*(.7+Math.random()*.3); g.lineTo(X+r+Math.cos(an)*rr2,Y+r+Math.sin(an)*rr2*.8); } g.fill(); }); }
  speckle(g,W,H,4000,.15,false,1.5); },3); }
// cobblestones (road)
function cobbleTex(){ return wtex('cobble',256,256,(g,W,H)=>{ g.fillStyle='#141210'; g.fillRect(0,0,W,H);
  const n=11; for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const cx=(i+.5+(j%2)*.5)*W/n+(Math.random()-.5)*6, cy=(j+.5)*H/n+(Math.random()-.5)*6, r=W/n*.46;
    wrapDraw(W,H,cx-r,cy-r,r*2,r*2,(X,Y)=>{ const k=.55+Math.random()*.4; const gr=g.createRadialGradient(X+r*.8,Y+r*.7,1,X+r,Y+r,r); gr.addColorStop(0,cs(pick([0x6e6a66,0x5e5a60,0x6a5e52]),k*1.25)); gr.addColorStop(1,cs(0x3a3634,k)); g.fillStyle=gr; rr(g,X+1,Y+1,r*2-2,r*2-2,r*.6); g.fill(); }); }
  speckle(g,W,H,3000,.12,false,1.2); for(let i=0;i<8;i++){ g.fillStyle='rgba(20,30,15,.25)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,8+Math.random()*20,6+Math.random()*12,0,0,7); g.fill(); } },2.2); }
function dirtTex(){ return wtex('dirt',256,256,(g,W,H)=>{ g.fillStyle='#4a3a2a'; g.fillRect(0,0,W,H);
  for(let i=0;i<40;i++){ g.fillStyle=`rgba(${pick(['30,22,14','70,56,40','40,34,28'])},${.2+Math.random()*.3})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*30,4+Math.random()*16,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<300;i++){ g.fillStyle=`rgba(${pick(['90,80,70','60,55,50','110,100,85'])},.6)`; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random()*2.5,0,7); g.fill(); }
  g.strokeStyle='rgba(20,14,8,.4)'; g.lineWidth=3; for(let i=0;i<5;i++){ const y=Math.random()*H; g.beginPath(); g.moveTo(0,y); g.bezierCurveTo(W*.3,y+Math.random()*20-10,W*.6,y+Math.random()*20-10,W,y); g.stroke(); }
  speckle(g,W,H,5000,.15,false,1.5); },2.5); }
function shingleTex(tone=0x5a4434){ return wtex('shingle|'+tone,256,256,(g,W,H)=>{ g.fillStyle='#120e0a'; g.fillRect(0,0,W,H); const rows=12, rh=H/rows;
  for(let r=0;r<rows;r++){ let x=(r%2)*10-10; while(x<W){ const bw=16+Math.random()*10, k=.55+Math.random()*.55; if(Math.random()<.03){ x+=bw; continue; }
      const gr=g.createLinearGradient(0,r*rh,0,r*rh+rh); gr.addColorStop(0,cs(tone,k*.7)); gr.addColorStop(1,cs(tone,k*1.15)); g.fillStyle=gr; g.fillRect(x+1,r*rh,bw-2,rh-1);
      g.fillStyle='rgba(0,0,0,.18)'; for(let l=0;l<3;l++) g.fillRect(x+3+Math.random()*(bw-6),r*rh+2,1,rh-4); x+=bw; } }
  for(let i=0;i<9;i++){ g.fillStyle=`rgba(${pick(['50,70,30','70,80,40'])},.35)`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,10+Math.random()*24,6+Math.random()*12,0,0,7); g.fill(); }
  speckle(g,W,H,3000,.12,false,1.2); },3); }
function thatchTex(){ return wtex('thatch',256,256,(g,W,H)=>{ g.fillStyle='#4a3a1c'; g.fillRect(0,0,W,H);
  for(let i=0;i<5200;i++){ const x=Math.random()*W, y=Math.random()*H, l=10+Math.random()*18; g.strokeStyle=`rgba(${pick(['190,150,80','150,115,55','110,85,40','210,175,100','80,62,30'])},${.35+Math.random()*.5})`; g.lineWidth=1+Math.random(); g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y+l); g.stroke(); }
  for(let r=0;r<8;r++){ const y=r*H/8; const gr=g.createLinearGradient(0,y,0,y+H/8); gr.addColorStop(0,'rgba(0,0,0,.35)'); gr.addColorStop(.3,'rgba(0,0,0,0)'); g.fillStyle=gr; g.fillRect(0,y,W,H/8); }
  for(let i=0;i<6;i++){ g.fillStyle='rgba(50,70,30,.3)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,12+Math.random()*20,8,0,0,7); g.fill(); } },2.5); }
function plankTex(tone=0x5a4430,key=''){ return wtex('plank|'+tone+key,256,256,(g,W,H)=>{ g.fillStyle='#0e0a08'; g.fillRect(0,0,W,H); let x=0;
  while(x<W){ const bw=22+Math.random()*16, k=.55+Math.random()*.5; g.fillStyle=cs(tone,k); g.fillRect(x+1,0,bw-2,H);
    for(let l=0;l<9;l++){ g.strokeStyle=`rgba(0,0,0,${.1+Math.random()*.15})`; g.lineWidth=1; g.beginPath(); const lx=x+3+Math.random()*(bw-6); g.moveTo(lx,0); g.bezierCurveTo(lx+3,H*.3,lx-3,H*.6,lx+1,H); g.stroke(); }
    for(let n=0;n<2;n++){ g.fillStyle='rgba(30,25,20,.8)'; g.beginPath(); g.arc(x+bw/2,8+Math.random()*4+n*(H-20),1.6,0,7); g.fill(); }
    if(Math.random()<.3){ g.fillStyle='rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x+bw/2,Math.random()*H,3,5,0,0,7); g.fill(); }
    x+=bw; }
  speckle(g,W,H,2500,.12,false,1.3); for(let i=0;i<5;i++){ const gr=g.createLinearGradient(0,H*.6,0,H); gr.addColorStop(0,'rgba(30,40,20,0)'); gr.addColorStop(1,'rgba(30,40,20,.4)'); g.fillStyle=gr; g.fillRect(Math.random()*W,H*.6,20+Math.random()*30,H*.4); } },2.5); }
function metalTex(){ return wtex('metal',256,256,(g,W,H)=>{ for(let x=0;x<W;x+=16){ const gr=g.createLinearGradient(x,0,x+16,0); gr.addColorStop(0,'#3a3a3c'); gr.addColorStop(.5,'#7a7a78'); gr.addColorStop(1,'#2a2a2c'); g.fillStyle=gr; g.fillRect(x,0,16,H); }
  for(let i=0;i<30;i++){ g.fillStyle=`rgba(${pick(['120,60,20','150,80,30','90,40,15'])},${.3+Math.random()*.4})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*30,4+Math.random()*20,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<14;i++){ const x=Math.random()*W, gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(110,50,15,.5)'); gr.addColorStop(1,'rgba(110,50,15,0)'); g.fillStyle=gr; g.fillRect(x,0,3,H*Math.random()); }
  speckle(g,W,H,3000,.2,false,1.5); },2); }
function barkTex(){ return wtex('bark',128,256,(g,W,H)=>{ g.fillStyle='#2a2018'; g.fillRect(0,0,W,H);
  for(let i=0;i<260;i++){ const x=Math.random()*W, y=Math.random()*H, l=20+Math.random()*60; g.strokeStyle=`rgba(${pick(['70,56,44','40,32,24','90,80,70','20,16,12'])},.7)`; g.lineWidth=2+Math.random()*4; g.beginPath(); g.moveTo(x,y); g.bezierCurveTo(x+4,y+l*.3,x-4,y+l*.6,x+(Math.random()-.5)*6,y+l); g.stroke(); }
  for(let i=0;i<20;i++){ g.fillStyle='rgba(50,80,40,.3)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,4+Math.random()*10,6+Math.random()*16,0,0,7); g.fill(); } },3); }
function leafTex(tone='dark'){ return wtex('leaf|'+tone,256,256,(g,W,H)=>{ const P=tone==='dark'?['#16240f','#1f3214','#2a4019','#344d1f','#203a2a','#2a2440']:tone==='autumn'?['#4a2a0c','#7a4a12','#a8661a','#5a3a10','#c88a2a','#3a2a10']:['#1e3a1a','#2a4a20','#3a5a26','#4a6a2a','#2a3a2a','#304a30'];
  g.fillStyle=P[0]; g.fillRect(0,0,W,H);
  for(let i=0;i<2600;i++){ const x=Math.random()*W, y=Math.random()*H, r=3+Math.random()*6; g.fillStyle=P[Math.floor(Math.random()*P.length)]; g.save(); g.translate(x,y); g.rotate(Math.random()*6); g.beginPath(); g.ellipse(0,0,r,r*.45,0,0,7); g.fill(); g.restore(); }
  for(let i=0;i<500;i++){ g.fillStyle='rgba(0,0,0,.35)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,2+Math.random()*5,0,7); g.fill(); }
  for(let i=0;i<300;i++){ g.fillStyle='rgba(180,210,140,.12)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random()*2,0,7); g.fill(); } },2); }
function slateTex(){ return wtex('slate',256,256,(g,W,H)=>{ g.fillStyle='#0c0d14'; g.fillRect(0,0,W,H); const rows=14, rh=H/rows, cw=18;
  for(let r=0;r<rows;r++) for(let x=-(r%2)*cw/2;x<W+cw;x+=cw){ const k=.6+Math.random()*.5; g.fillStyle=cs(pick([0x3a3e52,0x323648,0x40405a]),k); g.beginPath(); g.moveTo(x+1,r*rh); g.lineTo(x+cw-1,r*rh); g.lineTo(x+cw-1,r*rh+rh*.7); g.quadraticCurveTo(x+cw/2,r*rh+rh*1.25,x+1,r*rh+rh*.7); g.fill(); }
  speckle(g,W,H,2000,.15,true,1.2); },3); }
function groundDetailTex(){ return wtex('gdetail',256,256,(g,W,H)=>{ g.fillStyle='#c8c8c8'; g.fillRect(0,0,W,H);
  for(let i=0;i<9000;i++){ const x=Math.random()*W, y=Math.random()*H; g.strokeStyle=`rgba(${Math.random()<.5?'255,255,255':'30,30,30'},${Math.random()*.35})`; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y-2-Math.random()*5); g.stroke(); }
  for(let i=0;i<40;i++){ g.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},.08)`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,10+Math.random()*30,8+Math.random()*20,0,0,7); g.fill(); } },1.5); }
function mossTex(){ return wtex('moss',256,256,(g,W,H)=>{ g.fillStyle='#2a3418'; g.fillRect(0,0,W,H);
  for(let i=0;i<3000;i++){ g.fillStyle=pick(['#3a4a1e','#4a5a24','#1e2a12','#5a6a2a','#3a3a2a','#6a7a3a']); g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random()*3.5,0,7); g.fill(); }
  for(let i=0;i<40;i++){ g.fillStyle=`rgba(${pick(['90,85,75','70,70,70','110,100,80'])},.7)`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*16,4+Math.random()*10,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<30;i++){ g.fillStyle='rgba(170,180,120,.5)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,2+Math.random()*4,0,7); g.fill(); } },3); }
function furTex(tone=0x2a2034){ return wtex('fur|'+tone,256,256,(g,W,H)=>{ g.fillStyle=cs(tone,.8); g.fillRect(0,0,W,H);
  for(let i=0;i<7000;i++){ const x=Math.random()*W, y=Math.random()*H, l=6+Math.random()*12; g.strokeStyle=Math.random()<.5?`rgba(0,0,0,${.2+Math.random()*.3})`:cs(tone,1.3+Math.random()*.6); g.globalAlpha=.6; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+2,y+l*.5,x+(Math.random()-.5)*4,y+l); g.stroke(); } g.globalAlpha=1; },2); }
function boneTex(){ return wtex('bone',128,128,(g,W,H)=>{ g.fillStyle='#cfc4a4'; g.fillRect(0,0,W,H); speckle(g,W,H,2500,.15,false,1.5);
  for(let i=0;i<10;i++){ g.strokeStyle='rgba(60,45,25,.5)'; g.lineWidth=1; g.beginPath(); let x=Math.random()*W, y=Math.random()*H; g.moveTo(x,y); for(let k=0;k<4;k++) g.lineTo(x+=(Math.random()-.5)*14,y+=(Math.random()-.5)*14); g.stroke(); }
  for(let i=0;i<8;i++){ g.fillStyle='rgba(90,70,40,.25)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*10,4+Math.random()*8,0,0,7); g.fill(); } },2); }
// plain dyed cloth (tarps, awnings, cloaks)
function clothTex(col){ return wtex('cloth|'+col,128,128,(g,W,H)=>{ g.fillStyle=hx(col); g.fillRect(0,0,W,H); for(let y=0;y<H;y+=2){ g.fillStyle='rgba(0,0,0,.06)'; g.fillRect(0,y,W,1); } for(let x=0;x<W;x+=2){ g.fillStyle='rgba(255,255,255,.04)'; g.fillRect(x,0,1,H); }
  folds(g,W,H,10,.18); for(let i=0;i<6;i++){ g.fillStyle='rgba(40,30,20,.2)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*14,4+Math.random()*8,0,0,7); g.fill(); } speckle(g,W,H,600,.12,false,1.5); }); }
// banner : the old lord's sigil, or SDF
function bannerTex(sdf){ return wtex('banner|'+(sdf?1:0),128,320,(g,W,H)=>{ g.clearRect(0,0,W,H); const body=()=>{ g.beginPath(); g.moveTo(0,0); g.lineTo(W,0); g.lineTo(W,H); g.lineTo(W/2,H-34); g.lineTo(0,H); g.closePath(); };
  body(); g.fillStyle=sdf?'#1e1c1a':'#5a1018'; g.fill(); g.save(); body(); g.clip(); for(let y=0;y<H;y+=3){ g.fillStyle='rgba(0,0,0,.08)'; g.fillRect(0,y,W,1); } folds(g,W,H,14,.2); g.restore();
  g.strokeStyle=sdf?'#efe9df':'#c8a040'; g.lineWidth=5; g.beginPath(); g.moveTo(8,8); g.lineTo(W-8,8); g.lineTo(W-8,H-14); g.lineTo(W/2,H-44); g.lineTo(8,H-14); g.closePath(); g.stroke();
  if(sdf){ drawSDF(g,W/2,H*.36,78,'#efe9df',1.5); g.fillStyle='#efe9df'; g.font='700 15px Cinzel,Georgia,serif'; g.textAlign='center'; g.fillText('KINGDOM',W/2,H*.6); }
  else { g.fillStyle='#c8a040'; g.save(); g.translate(W/2,H*.38); g.beginPath(); g.moveTo(-22,30); g.lineTo(-22,-10); g.lineTo(-30,-10); g.lineTo(-30,-26); g.lineTo(-18,-26); g.lineTo(-18,-18); g.lineTo(-6,-18); g.lineTo(-6,-30); g.lineTo(6,-30); g.lineTo(6,-18); g.lineTo(18,-18); g.lineTo(18,-26); g.lineTo(30,-26); g.lineTo(30,-10); g.lineTo(22,-10); g.lineTo(22,30); g.closePath(); g.fill(); g.restore();
    g.beginPath(); g.arc(W/2,H*.62,14,0,Math.PI*2); g.fill(); g.fillStyle='#5a1018'; g.beginPath(); g.arc(W/2+6,H*.62-3,12,0,Math.PI*2); g.fill(); }
}); }
// ragged cloak cloth : torn bottom edge (alpha)
function ragTex(col,key=''){ return wtex('rag|'+col+key,128,256,(g,W,H)=>{ g.fillStyle=hx(col); g.fillRect(0,0,W,H); for(let y=0;y<H;y+=2){ g.fillStyle='rgba(0,0,0,.07)'; g.fillRect(0,y,W,1); } folds(g,W,H,18,.25);
  for(let i=0;i<10;i++){ g.fillStyle='rgba(30,20,10,.25)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*12,6+Math.random()*16,0,0,7); g.fill(); }
  g.globalCompositeOperation='destination-out'; g.beginPath(); g.moveTo(0,H); let x=0; while(x<W){ g.lineTo(x,H-6-Math.random()*30); x+=4+Math.random()*8; g.lineTo(x,H-2-Math.random()*8); x+=3+Math.random()*5; } g.lineTo(W,H); g.closePath(); g.fill();
  for(let i=0;i<5;i++){ g.beginPath(); g.ellipse(Math.random()*W,H*.4+Math.random()*H*.5,2+Math.random()*4,3+Math.random()*6,0,0,7); g.fill(); } g.globalCompositeOperation='source-over'; }); }

// ----- 01d_folk_tex.js
// ===================== 01d FOLK TEXTURES : painted bodies + medieval clothes (lathe torso : front at u=.5, top of canvas = neck)

// bare torso with painted muscles (pecs, abs, obliques, back), dirt, maybe chest hair
function muscleTex(o){ const s=o.skin, hair=o.hair??0x2a1d14; return ctex(['muscle',s,hair,o.chestHair?1:0,o.build].join('|'),256,128,(g,W,H)=>{
  g.fillStyle=hx(s); g.fillRect(0,0,W,H); speckle(g,W,H,2500,.05,false,1.5); speckle(g,W,H,900,.05,true,1.5);
  const cx=W/2; let gr;
  // round body : darker toward the sides and the back
  for(let x=0;x<W;x++){ const d=Math.abs(x-cx)/(W/2); g.fillStyle=`rgba(40,18,10,${Math.pow(d,1.6)*.32})`; g.fillRect(x,0,1,H); }
  gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,230,200,.06)'); gr.addColorStop(.75,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(40,18,10,.25)'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  const dk=(a)=>`rgba(60,25,12,${a})`, lt=(a)=>`rgba(255,225,190,${a})`;
  // collarbones + neck pit
  g.strokeStyle=dk(.35); g.lineWidth=2; for(const k of[-1,1]){ g.beginPath(); g.moveTo(cx+k*3,9); g.quadraticCurveTo(cx+k*18,4,cx+k*34,8); g.stroke(); }
  g.fillStyle=dk(.35); g.beginPath(); g.ellipse(cx,7,4,3,0,0,7); g.fill();
  // pecs : light mass + dark lower fold
  for(const k of[-1,1]){ gr=g.createRadialGradient(cx+k*18,24,2,cx+k*18,28,24); gr.addColorStop(0,lt(.22)); gr.addColorStop(1,lt(0)); g.fillStyle=gr; g.fillRect(cx+k*18-26,2,52,52);
    g.strokeStyle=dk(.55); g.lineWidth=3.2; g.beginPath(); g.moveTo(cx+k*2,44); g.quadraticCurveTo(cx+k*22,50,cx+k*38,32); g.stroke();
    g.strokeStyle=dk(.2); g.lineWidth=6; g.beginPath(); g.moveTo(cx+k*4,47); g.quadraticCurveTo(cx+k*22,53,cx+k*38,36); g.stroke();
    g.fillStyle=mixHex(s,0x5a2a1a,.45); g.beginPath(); g.ellipse(cx+k*20,37,2.6,2.2,0,0,7); g.fill(); }
  g.strokeStyle=dk(.4); g.lineWidth=2; g.beginPath(); g.moveTo(cx,12); g.lineTo(cx,46); g.stroke();
  // abs : 3 rows x 2
  for(let r=0;r<3;r++) for(const k of[-1,1]){ const x=cx+k*9, y=58+r*17; gr=g.createRadialGradient(x,y,1,x,y,10); gr.addColorStop(0,lt(.2)); gr.addColorStop(1,lt(0)); g.fillStyle=gr; g.fillRect(x-11,y-9,22,18);
    g.strokeStyle=dk(.4); g.lineWidth=1.8; g.beginPath(); g.moveTo(cx+k*2,y+8); g.quadraticCurveTo(cx+k*10,y+10,cx+k*17,y+6); g.stroke(); }
  g.strokeStyle=dk(.45); g.lineWidth=2.2; g.beginPath(); g.moveTo(cx,50); g.lineTo(cx,108); g.stroke();
  // obliques : the V toward the belt
  for(const k of[-1,1]){ g.strokeStyle=dk(.4); g.lineWidth=2.6; g.beginPath(); g.moveTo(cx+k*26,60); g.quadraticCurveTo(cx+k*24,95,cx+k*8,124); g.stroke();
    g.strokeStyle=dk(.2); g.lineWidth=2; for(let i=0;i<3;i++){ g.beginPath(); g.moveTo(cx+k*28,52+i*10); g.lineTo(cx+k*40,46+i*10); g.stroke(); } }
  g.fillStyle=dk(.6); g.beginPath(); g.ellipse(cx,106,2.2,3,0,0,7); g.fill();
  // lats + back : spine and shoulder blades (back = both ends of the canvas)
  for(const x0 of[0,W]){ g.strokeStyle=dk(.35); g.lineWidth=2.4; g.beginPath(); g.moveTo(x0,8); g.lineTo(x0,120); g.stroke();
    for(const k of[-1,1]){ const bx=x0+k*20; if(bx<-30||bx>W+30) continue; g.strokeStyle=dk(.3); g.lineWidth=3; g.beginPath(); g.moveTo(bx-k*8,14); g.quadraticCurveTo(bx+k*10,22,bx+k*2,46); g.stroke(); } }
  for(const k of[-1,1]){ g.strokeStyle=dk(.25); g.lineWidth=4; g.beginPath(); g.moveTo(cx+k*44,24); g.quadraticCurveTo(cx+k*54,60,cx+k*46,100); g.stroke(); }
  if(o.chestHair){ g.fillStyle=hx(hair); g.globalAlpha=.35; for(let i=0;i<500;i++){ const a=Math.random()*6.28, r=Math.random(); const x=cx+Math.cos(a)*r*22, y=30+Math.sin(a)*r*12+(Math.random()<.4?Math.random()*70:0); if(Math.abs(x-cx)>4+Math.max(0,40-(y-30))*.5&&y>46) continue; g.fillRect(x,y,1,2); } g.globalAlpha=1; }
  // dirt : you live in the Low
  for(let i=0;i<14;i++){ g.fillStyle=`rgba(50,35,20,${.06+Math.random()*.1})`; g.beginPath(); g.ellipse(Math.random()*W,30+Math.random()*H,6+Math.random()*16,4+Math.random()*10,Math.random()*3,0,7); g.fill(); }
}); }
function limbSkinTex(s){ return ctex('limb|'+s,64,64,(g,W,H)=>{ g.fillStyle=hx(s); g.fillRect(0,0,W,H); for(let x=0;x<W;x++){ const d=Math.abs(x-W/2)/(W/2); g.fillStyle=`rgba(40,18,10,${Math.pow(d,1.5)*.28})`; g.fillRect(x,0,1,H); }
  speckle(g,W,H,500,.06,false,1.2); for(let i=0;i<4;i++){ g.fillStyle='rgba(50,35,20,.12)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,4+Math.random()*8,6+Math.random()*10,0,0,7); g.fill(); } },true); }
// burlap / jute, with a torn hem (alpha) when torn=true
function burlapTex(c,torn=false,key=''){ return ctex(['burlap',c,torn?1:0,key].join('|'),128,128,(g,W,H)=>{ g.fillStyle=hx(c); g.fillRect(0,0,W,H);
  for(let y=0;y<H;y+=4){ g.fillStyle='rgba(0,0,0,.16)'; g.fillRect(0,y,W,1.6); } for(let x=0;x<W;x+=4){ g.fillStyle='rgba(255,230,180,.1)'; g.fillRect(x,0,1.6,H); }
  for(let i=0;i<900;i++){ g.fillStyle=Math.random()<.5?'rgba(0,0,0,.18)':'rgba(255,235,190,.12)'; g.fillRect(Math.random()*W,Math.random()*H,2+Math.random()*3,1); }
  folds(g,W,H,8,.2); for(let i=0;i<7;i++){ g.fillStyle=`rgba(40,28,14,${.12+Math.random()*.2})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,5+Math.random()*12,4+Math.random()*9,0,0,7); g.fill(); }
  // patches + stitches
  for(let i=0;i<2;i++){ const x=10+Math.random()*(W-40), y=10+Math.random()*(H-50), w=14+Math.random()*12, h=12+Math.random()*10; g.fillStyle=shade(c,.75+Math.random()*.4); g.fillRect(x,y,w,h); stitchRect(g,x+1,y+1,w-2,h-2,'rgba(30,20,10,.6)'); }
  if(torn){ g.globalCompositeOperation='destination-out'; g.beginPath(); g.moveTo(0,H); let x=0; while(x<=W){ g.lineTo(x,H-4-Math.random()*26); x+=3+Math.random()*6; g.lineTo(x,H-Math.random()*6); x+=2+Math.random()*4; } g.lineTo(W,H); g.closePath(); g.fill();
    for(let i=0;i<3;i++){ g.beginPath(); g.ellipse(Math.random()*W,H*.45+Math.random()*H*.3,2+Math.random()*3,2+Math.random()*4,0,0,7); g.fill(); } g.globalCompositeOperation='source-over';
    g.strokeStyle='rgba(200,170,110,.6)'; g.lineWidth=1; for(let i=0;i<40;i++){ const x=Math.random()*W, y=H-30+Math.random()*24; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y+4+Math.random()*6); g.stroke(); } }
}); }
// tunic / dress bodice / robe torso
function tunicTex(o){ const c=o.topC??0x6a5a44, t=o.top; return ctex(['tunic',t,c,o.trim??'',o.belt??''].join('|'),256,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,o.fab||'twill',c); folds(g,W,H,16,.18); const cx=W/2;
  for(let x=0;x<W;x++){ const d=Math.abs(x-cx)/(W/2); g.fillStyle=`rgba(0,0,0,${Math.pow(d,2)*.18})`; g.fillRect(x,0,1,H); }
  if(t==='dress'){ g.fillStyle=shade(c,.7); g.beginPath(); g.moveTo(cx-28,0); g.lineTo(cx+28,0); g.lineTo(cx+20,H*.75); g.lineTo(cx-20,H*.75); g.fill(); drawFabric(g,cx-14,0,28,26,'cotton',0xd8ccb0); }
  // laced V neck
  g.fillStyle=t==='robe'?'rgba(0,0,0,.4)':hx(o.skin??0xc08a62); g.beginPath(); g.moveTo(cx-12,0); g.lineTo(cx+12,0); g.lineTo(cx,30); g.closePath(); g.fill();
  if(t!=='robe'){ g.strokeStyle='#2a1a0e'; g.lineWidth=1.4; for(let i=0;i<4;i++){ const y=4+i*6, w=10-i*2.2; g.beginPath(); g.moveTo(cx-w,y); g.lineTo(cx+w,y+5); g.moveTo(cx+w,y); g.lineTo(cx-w,y+5); g.stroke(); } }
  if(o.trim){ g.fillStyle=hx(o.trim); g.fillRect(0,0,W,4); g.fillRect(cx-2,30,4,H-30); }
  // belt
  if(t!=='dress'){ const by=H-18; g.fillStyle=hx(o.belt??0x2a1a10); g.fillRect(0,by,W,10); g.fillStyle='rgba(255,255,255,.08)'; g.fillRect(0,by,W,2); g.fillStyle='#8a7a50'; g.fillRect(cx-6,by-1,12,12); g.fillStyle=hx(o.belt??0x2a1a10); g.fillRect(cx-3,by+2,6,6);
    g.fillStyle='#3a2a1a'; g.fillRect(cx+30,by+8,14,16); stitchRect(g,cx+30,by+8,14,16,'rgba(0,0,0,.5)'); }
  speckle(g,W,H,300,.12,false,2); for(let i=0;i<5;i++){ g.fillStyle=`rgba(60,45,25,${.08+Math.random()*.12})`; g.beginPath(); g.ellipse(Math.random()*W,H*.3+Math.random()*H*.7,5+Math.random()*10,4+Math.random()*7,0,0,7); g.fill(); }
}); }
function clothLimbTex(c,fab='twill'){ return ctex('climb|'+c+'|'+fab,64,64,(g,W,H)=>{ drawFabric(g,0,0,W,H,fab,c); folds(g,W,H,6,.2); for(let x=0;x<W;x++){ const d=Math.abs(x-W/2)/(W/2); g.fillStyle=`rgba(0,0,0,${Math.pow(d,2)*.2})`; g.fillRect(x,0,1,H); } },true); }
// skirt / robe / tunic hem (open cone around the hips). torn = ragged hem
function skirtTex(c,fab='twill',torn=false){ return ctex(['skirt',c,fab,torn?1:0].join('|'),256,128,(g,W,H)=>{ drawFabric(g,0,0,W,H,fab,c); for(let i=0;i<22;i++){ const x=Math.random()*W; const gr=g.createLinearGradient(x-5,0,x+5,0); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(.5,'rgba(0,0,0,.22)'); gr.addColorStop(1,'rgba(255,255,255,.05)'); g.fillStyle=gr; g.fillRect(x-5,0,10,H); }
  g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,H-6,W,6); g.fillStyle='rgba(60,40,20,.3)'; g.fillRect(0,H-20,W,14);
  if(torn){ g.globalCompositeOperation='destination-out'; g.beginPath(); g.moveTo(0,H); let x=0; while(x<=W){ g.lineTo(x,H-3-Math.random()*16); x+=4+Math.random()*7; g.lineTo(x,H-Math.random()*4); x+=2+Math.random()*4; } g.lineTo(W,H); g.closePath(); g.fill(); g.globalCompositeOperation='source-over'; }
}); }
// plate armour (guards)
function plateTex(tone=0x8a8c94,tabard=0x5a1018){ return ctex('plate|'+tone+'|'+tabard,256,128,(g,W,H)=>{ const cx=W/2;
  for(let x=0;x<W;x++){ const d=Math.abs(((x/W*2+.5)%1)-.5)*2; const k=.55+.6*Math.pow(1-d,2); g.fillStyle=shade(tone,k); g.fillRect(x,0,1,H); }
  for(let y=0;y<H;y+=22){ g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(0,y,W,2); g.fillStyle='rgba(255,255,255,.18)'; g.fillRect(0,y+2,W,1); for(let x=6;x<W;x+=16){ g.fillStyle='#d8d8d0'; g.beginPath(); g.arc(x,y+6,1.6,0,7); g.fill(); } }
  for(let i=0;i<30;i++){ g.fillStyle=`rgba(${pick(['110,60,20','80,40,15'])},${Math.random()*.25})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,3+Math.random()*10,2+Math.random()*8,0,0,7); g.fill(); }
  // tabard with the old lord's tower
  g.fillStyle=hx(tabard); g.fillRect(cx-26,18,52,H-18); g.fillStyle='rgba(0,0,0,.2)'; folds(g,W,H,6,.2); g.strokeStyle='#c8a040'; g.lineWidth=2; g.strokeRect(cx-23,21,46,H-24);
  g.fillStyle='#c8a040'; g.fillRect(cx-8,46,16,32); g.fillRect(cx-12,40,6,8); g.fillRect(cx-3,40,6,8); g.fillRect(cx+6,40,6,8);
}); }
function metalLimbTex(tone=0x8a8c94){ return ctex('mlimb|'+tone,64,64,(g,W,H)=>{ for(let x=0;x<W;x++){ const d=Math.abs(x-W/2)/(W/2); g.fillStyle=shade(tone,.5+.7*Math.pow(1-d,2)); g.fillRect(x,0,1,H); } for(let y=0;y<H;y+=16){ g.fillStyle='rgba(0,0,0,.4)'; g.fillRect(0,y,W,2); } speckle(g,W,H,300,.15,false,1.5); },true); }
// the SDF sacred mantle (a creature-size cloak)
function mantleTex(){ return ctex('mantle',256,256,(g,W,H)=>{ drawFabric(g,0,0,W,H,'fur',FABRICS.fur.c); folds(g,W,H,20,.25);
  g.fillStyle='#d8ccb0'; g.fillRect(0,0,W,22); drawFabric(g,0,0,W,22,'cotton',0xd8ccb0); g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(0,22,W,3);
  drawSDF(g,W/2,H*.48,96,'#efe9df',1.5); g.fillStyle='#efe9df'; g.font='700 12px "Courier New",monospace'; g.textAlign='center'; g.fillText('SACRED · N°'+String(PIECE_NO||1).padStart(3,'0'),W/2,H*.68);
  g.globalCompositeOperation='destination-out'; g.beginPath(); g.moveTo(0,H); let x=0; while(x<=W){ g.lineTo(x,H-4-Math.random()*20); x+=5+Math.random()*8; g.lineTo(x,H-Math.random()*5); x+=3; } g.lineTo(W,H); g.closePath(); g.fill(); g.globalCompositeOperation='source-over'; }); }

// ----- 01e_map.js
// ===================== 01e MAP : step 4 ("La vallée de départ"). The ONE place for the valley's frame, bounds, anchors, road lines,
// the S.st defaults, the new fabric and recipe ids, and the small shared registries. Only plain data and pure helpers here :
// this file runs before 02_terrain.js, so it must not call hAt, rawH, addPad or anything built later.
//
// ---------- frame (design document 5.1 [DÉCIDÉ] : "le haut du schéma est l'est")
// world -z = doc EAST (the castle)   world +z = doc WEST (the sea)   world -x = doc NORTH (the Peak)   world +x = doc SOUTH
const FRAME={north:{x:-1,z:0},south:{x:1,z:0},east:{x:0,z:-1},west:{x:0,z:1}};
// a world direction (dx,dz) as a doc compass word : 'north', 'south-east'...
function docDir(dx,dz){ const n=-dx, e=-dz, a=Math.atan2(e,n); const W=['north','north-east','east','south-east','south','south-west','west','north-west'];
  return W[((Math.round(a/(Math.PI/4))%8)+8)%8]; }
// ---------- world bounds (metres). The terrain grid, the hero clamp, the creature net and the minimap all follow these
const WX0=-1360, WX1=300, WZ0=-1300, WZ1=215, CELL=2;   // step 8 : grown doc north (x) and doc east (z) for the Moor, the Mire, the Random Forest, the Underground and the Blood Quarter
// ---------- the northern chain and the Peak (doc north = world -x). The ridge line is a heightfield ridge about 110 m high ;
// its walkable foot is about 48 m inside the line. The Peak's summit stands just past the west edge of the grid
const PEAK={x:-640,z:-200,h:240};
const CHAIN=[[-560,280],[-575,120],[-580,0],[-585,-130],[-640,-200],[-560,-320],[-440,-420],[-300,-500],[-318,-590]], CHAIN_H=110;   // the last point runs into Blackwood's west rim
// ---------- your cave (6.1) : at the Peak's foot, mouth 10 x 6 facing doc south (+x), cut into the cliff.
// Local frame : 'across' runs along the mouth, 'depth' goes into the rock (0 = the mouth, 12 = end of your corner, 30 = end of the first room, 35 = the rockfall)
// CAVE.y is the floor height : 02_terrain.js fills it in before any pad uses it
const CAVE={x:-540,z:-130,ry:Math.PI/2,y:0,width:14,depth:44,corner:12,room:30,rockfall:35};
function caveAt(across,depth,y=0){ const c=Math.cos(CAVE.ry), s=Math.sin(CAVE.ry); return V3(CAVE.x+across*c-depth*s,CAVE.y+y,CAVE.z-across*s-depth*c); }
function inCave(x,z,pad=0){ const dx=x-CAVE.x, dz=z-CAVE.z, c=Math.cos(CAVE.ry), s=Math.sin(CAVE.ry); const across=dx*c-dz*s, depth=-(dx*s+dz*c); return depth>-pad&&depth<CAVE.depth&&Math.abs(across)<CAVE.width/2+pad; }
const UNDERFALL={x:-531,z:-86};                 // the waterfall pool at the cliff foot, a little doc west of the cave (6.7 #9)
const CAVE_W={x:-520,z:90}, CAVE_E={x:-470,z:-330};   // the two other holes (crystal cave, giant-roots tunnel) : later steps
// ---------- Glimmerhollow (7.3) : a ring round the town. North band (world x < -95) and east band behind the castle (world z < -222),
// stopped by the Blackwood ridge. The deep basin (hollowK, HOLLOW / HEART in 02_terrain.js) is the poisonous part
function glimK(x,z){ const n=smooth((-x-95)/45), e=smooth((-z-222)/30)*(1-smooth((x-215)/20)); return Math.max(n,e)*smooth((z+506)/8); }
const HOLLOWSTEP={x:-420,z:130,r:12};           // ring of dead mushrooms, far from the paths
const SPOREWICK={x:-250,z:-470,r:10};           // east edge of the Glimmerhollow, toward Blackwood
// ---------- the exit (00.8 item 2) : the old road leaves the High Street doc east, passes south of the castle, ends at the doc south-east corner
const BARRIER={x:170,z:-505,ry:Math.atan2(35,-95)};   // Hobb Garrow's barrier ; ry lines a Frame's local z up with the road
const RIDGE_Z=-513;                             // the bank between the valley and Blackwood, open only at the barrier
// ---------- Blackwood, past the barrier (7.1). Look and names of the demo forest, moved here
const BLACKWOOD={x0:-300,x1:280,z0:-810,z1:-525};
const GLADE={x:60,z:-585,r:15};                 // Old Moss
const GCAMP={x:-180,z:-745};                    // the goblin camp, deep, across the black brook
const WOODHUT={x:125,z:-625,w:9,d:8,ry:0};      // The Woodcutter's Hut, on the brook bank (Bram Ashfell)
const THORNHOLLOW={x:245,z:-770,w:8,d:6,ry:-.4};// Thornhollow Cottage, a hidden corner across the brook
const HOUND_HOMES=[[40,-640],[150,-700],[-40,-700],[220,-600],[-130,-705]];   // the last one is nearest GCAMP : the Pack Mother's den
const IMP_HOMES=[[0,-580],[190,-660],[-90,-770]];
// ---------- step 8 (00.8, 7.2 to 7.14) : the rest of the island, biome by biome. Boxes in world metres (x0<x1, z0<z1).
// The land past Blackwood is closed rock (about 75 m) except these boxes ; the passes below are the only ways between them.
// 20_world8.js shapes the ground (biomeH, called by 02_terrain.js) ; the biome files (21_ to 29_) build what stands on it
const MOOR={x0:-118,x1:330,z0:-1340,z1:-834};    // The Moor (7.2) : doc east of Blackwood, by the sea doc south and doc east
const MOOR_SEA_X=246, EAST_SEA_Z=-1238;         // where the Moor slides into the sea
const MIRE={x0:-600,x1:-146,z0:-1262,z1:-838};   // The Mire (7.5) : doc north of the Moor, in the middle of the island
const RFOREST={x0:-962,x1:-618,z0:-1150,z1:-250};// The Random Forest (7.13) : doc north of the Mire, toward the Blood Quarter
const UNDERGROUND={x0:-960,x1:-660,z0:-120,z1:140}; // The Underground (7.14) : a sealed hollow past the Peak, entered by fading in (never seen from outside)
const BLOODQ={x0:-1335,x1:-992,z0:-760,z1:-210};    // The Blood Quarter (7.7) : doc north of the Random Forest, behind its fortifications
const WPEAKS={x0:-1342,x1:-1004,z0:-188,z1:140};   // The Whitepeaks (7.6) : past the col, doc west of the Blood Quarter (the map has no room doc east of it)
const PEAKB={x0:-790,x1:-490,z0:-350,z1:-50};       // The Peak (7.10) : its box, for the light and the names ; the mountain itself is round (PK below), on the old PEAK
// the Peak's shape (landH reads it at load) : the Foot, a plateau ring with a sheer cliff all round ; above it a cone too steep to climb, with a ledge road
// winding up it (1.75 turns, from doc north) to a flat top. Not carved near your cave (it is carved there) : the foot on that side is only scenery
const PK={r_foot:112,r_cone:80,h_edge:150,h_foot:166,ramp_r0:78,ramp_r1:26,ramp_h0:166,ramp_h1:452,turns:1.75,a0:Math.PI,half:3.4,top_r:22,top_h:452,land:[.2,.52,.975],land_w:7};   // land : where the road widens on its outer side for a shelter
// Summit Road (7.10) : from the back of the Whitepeaks, a ledge along two mountains (one hangs over it), then a gorge full of cloud and its floating isles
const SROAD=[[-1002,-168,64],[-972,-186,74],[-940,-204,88],[-908,-206,104],[-884,-196,116]];   // x, z, height of the road
const SR_HILLS=[[-952,-238,40,205],[-900,-152,38,196],[-1004,-230,30,150],[-930,-160,26,160]];   // x, z, r, height : the mountains beside it
const SR_GORGE={x0:-880,x1:-756,z0:-246,z1:-152,floor:40,cloud:100};
// The Ruins (7.12) : the doc north-east corner, old technology left to rot. Entered from the Random Forest (forestruins below)
const RUINS={x0:-1340,x1:-985,z0:-1290,z1:-790};
const RU_CITY={x0:-1250,x1:-1012,z0:-1128,z1:-862};    // the dead city : cracked concrete streets, ivy
const RU_FACTORY={x0:-1326,x1:-1240,z0:-962,z1:-818};   // the old factory : stopped lines, vats
const RU_FIELDS={x0:-1110,x1:-1000,z0:-1282,z1:-1150};  // the old fields : the Harvesters
const RU_CHAPEL={x:-1112,z:-936,ry:0};                  // The Static Chapel, in the dead city
const RU_SPIRE={x:-1214,z:-1182,h:42};                  // The Antenna Spire
const RU_DEPOT={x:-1238,z:-1108,ry:Math.PI/2};          // Rustgate Depot, at the city's edge, about 120 m from the portal
const RU_HANGAR={x:-1046,z:-1150};                      // Rivet's Hangar : a container on a scrap heap
const RU_PORTAL={x:-1312,z:-1244,r:4};                  // the hidden point behind the tower : the portal and the Warden Engine
const SR_ISLES=[[-876,-197,6,116],[-859,-213,5,121],[-844,-196,6,124],[-828,-178,5,127],[-812,-195,6,131],[-796,-214,5,135],[-780,-200,6,140],[-766,-200,7,146]];   // x, z, r, top
// the passes : a straight cut through the rock between two places (a and b, width w each side). h0/h1 : floor heights, or null = the ground at that end
const BIOME_PASSES=[
  {id:'bwgap',a:[126,-808],b:[128,-866],w:6,h0:17,h1:null},   // the one gap in Blackwood's doc east wall : the Moor road goes through
  {id:'moormire',a:[-96,-1024],b:[-178,-1038],w:6,h0:null,h1:6.2},   // the Moor road goes down to the Mire's bank
  {id:'ironroot',a:[-586,-1192],b:[-672,-1204],w:20,h0:6.2,h1:8},   // the narrow ravine to Ironroot Hold, doc north of the Mire
  {id:'mireforest',a:[-574,-1030],b:[-664,-1040],w:7,h0:6.2,h1:null},   // a muddy track climbs from the Mire's bank into the Random Forest
  {id:'barrageA',a:[-936,-560],b:[-1016,-560],w:7,h0:null,h1:null},   // the two barrages : the only ways from the Random Forest into the Blood Quarter
  {id:'barrageB',a:[-936,-330],b:[-1016,-330],w:7,h0:null,h1:null},
  {id:'col',a:[-1150,-236],b:[-1150,-160],w:6,h0:null,h1:null},     // the col : a road that climbs between two cliffs, from the Blood Quarter into the snow
  {id:'forestruins',a:[-944,-1096],b:[-1004,-1096],w:6,h0:null,h1:null},   // from the Random Forest's doc north edge into the Ruins : bent power poles
];
// the Moor's places
const GREYFELL={x:100,z:-1068,r:6};             // Greyfell Tower : round, ruined, 18 m, black ivy, crows. The Bog Brute guards it
const QUEENHILL={x:136,z:-1118,r:22,h:15,gate:-.62};   // the Queen's big anthill : a ring of earth (radius r, h high), open on one side (angle 'gate'), her crater inside
const ANTHILLS=[[205,-1010,7],[-48,-1078,6],[62,-1192,8],[182,-1182,6],[-58,-890,6]];   // [x,z,height] the smaller anthills, worker ants round each
const BLIGHTFIELD={x:194,z:-924,w:11,d:8,ry:.35}; // Blightfield Farm, by the road : a merchant
const MILL={x:-46,z:-944,r:5,hill:5};           // Creakwind Mill, on a low butte near the old bridge
const MILLSTONE={x:-34,z:-955,r:3.2};           // the big millstone, rolled out in front of the mill : the Millgrinder's nest
const MOORBRIDGE={x:-8,z:-990};                 // the old stone bridge : the Moor road over the stream
const SHEPHERD_RING={x:-72,z:-1172,r:12};       // a ring of standing stones in the mist ; one leans : the Stone Shepherd (Scroll Master)
const MOORROAD_PTS=[[150,-575],[168,-612],[158,-662],[140,-722],[128,-778],[126,-826],[132,-872],[155,-905],[160,-945],[132,-984],[82,-1002],[30,-1000],[-8,-990],[-50,-1006],[-92,-1022],[-128,-1030],[-160,-1036],[-176,-1038]];   // out of Blackwood, doc east
const MOORSTREAM_A=[[-100,-902],[-64,-934],[-30,-966],[-11.5,-985]];            // the stream, cut in two under the bridge
const MOORSTREAM_B=[[-4.5,-995],[14,-1040],[28,-1100],[48,-1170],[88,-1228],[128,-1278]];
// the Mire (7.5) : black water at MIRE_WATER over a basin ; islands (the first 8 : the Sharters' caches ; the last : Grisk's), deep channels, the ponds
const MIRE_WATER=5.3;
const MIRE_ISLES=[[-262,-930,9],[-300,-1012,8],[-250,-1122,10],[-362,-900,8],[-388,-1052,9],[-420,-1190,8],[-478,-960,9],[-530,-1072,10],[-196,-1104,7]], SHARTER_ISLES=8;
const MIRE_CHANNELS=[[[-186,-962],[-262,-992],[-340,-978],[-420,-1004],[-500,-1012],[-566,-992]],[[-292,-1176],[-360,-1146],[-416,-1128]]];
const TOADPOND={x:-450,z:-1125,r:24}, STEWPOOL={x:-555,z:-885,r:20}, MAPMAKER_BOAT={x:-330,z:-1228,r:9};
const STILLWATER={x:-212,z:-884,r:15}, GRISK_SHACK={x:-196,z:-1104};   // the Mire's two cabins (7.5) : named anchors, step 7 builds the cabins
const IRONROOT8={x:-648,z:-1214};   // Ironroot Hold (7.5 : the black hills doc north of the Mire, before the snow) : 02_terrain.js reads it
// the Random Forest's places (7.13) : a forest to explore, no way in but the Mire track. Its two places : Crookbough Hut (step 7 builds it) and the Peddler's caravan
const MEGATREE={x:-790,z:-370,r:34,lean:[0,-1]};   // The Mega Tree, at the forest's doc west end (toward the Blood Quarter) : 120 m, it leans doc east when its knots break
const CROOKBOUGH={x:-792,z:-700};                 // Crookbough Hut : a cabin in a twisted tree, in the heart of the forest (a named anchor : step 7)
const PEDDLER_SPOTS=[[-700,-1080],[-900,-980],[-680,-820],[-930,-640],[-700,-520],[-900,-420]];   // the Peddler's caravan : a different corner each game day
const RF_GLADES=[[-760,-1010,9],[-880,-860,8],[-720,-620,10],[-870,-520,9],[-660,-420,8]];   // the small mythic touches : a glowing pond in each glade
// the Underground (7.14) : a cave under the mountains. 3 ways in from 3 holes round Glimmerhollow, each arriving near a village ; they all meet at The Great Borer
const UG_HOLES={mine:null,crystal:{x:-531,z:40,ry:Math.PI/2},roots:{x:-531,z:-226,ry:Math.PI/2}};   // the mine way starts in your cave (04e : 'The way down') ; the other two in the Peak's cliff
const UG_ARRIVE={mine:{x:-684,z:-8},crystal:{x:-800,z:112},roots:{x:-930,z:-96}};   // the rat galleries (top, Candlemoss), the crystal hall (middle, Drip End), the bottom (Grubhollow)
const CANDLEMOSS={x:-700,z:-70,lake:16}, DRIP_END={x:-760,z:118}, GRUBHOLLOW={x:-930,z:-60};   // the 3 villages : named anchors (their people come later), Candlemoss round a black lake
const UG_BORER={x:-840,z:10,r:26};                 // where the 3 paths meet : The Great Borer's hall
const UG_PITS=[[-900,60,7],[-880,-40,6],[-945,10,6]];   // the black pits : bottomless (a fall sends you back up hurt)
const DUNNA_CART={x:-736,z:128};                  // Old Dunna : an overturned mine cart at the end of an old gallery, behind a rockslide
// the Blood Quarter (7.7) : red earth, black trees, red mist. The fortification runs along BQ_WALL_X with two guarded gates (the barrages)
// the Whitepeaks (7.6) : the frozen lake and the white firs, the Frostmage Spire deep in, Coldwatch Post where the mountains start toward the Peak
const FROZEN_LAKE={x:-1175,z:-35,r:34}, WP_ICE_Y=57.4;
const SNOWDRIFT={x:-1122,z:-72}, FROSTSPIRE={x:-1292,z:78,r:9}, COLDWATCH={x:-1046,z:92}, FROSTHOLD={x:-1318,z:-92}, ULFEN={x:-1074,z:-128};
const WP_CAVES=[{id:'hearth',name:'Old Hearth Hollow',x:-1128,z:-166,ry:0,shelter:true},{id:'frostbite',name:'Frostbite Den',x:-1262,z:-146,ry:1.2,lair:'snowmaw'},
  {id:'wyrmglass',name:'Wyrmglass Cave',x:-1222,z:-4,ry:.9,shelter:true,lair:'mixed'},{id:'mitts',name:'The Mitts\' Burrow',x:-1066,z:26,ry:-1.6,lair:'mitt'}];
const BQ_WALL_X=-990, BQ_GATES=[-560,-330];
const KHEMCAMP={x:-1112,z:-600,r:40};             // the Khemdeck camp : rusted sheet and black logs, tank carcasses welded into towers ; Rusk's ring of tanks in the middle
const RUSK_RING={x:-1112,z:-600,r:15};
const CRIMSON_KEEP={x:-1296,z:-470};              // The Crimson Keep : black stone and Khemdeck metal, at the back of the quarter (a boss place, entered by a 1 s fade)
const REDMOURN={x:-1186,z:-290};                  // Redmourn House : your cabin here (6.4, bought later). The Khemdeck Warlord guards its yard
const SAP_PRESS={x:-1050,z:-440};                 // The Red Sap Press : a wooden press, vats of red sap, a sap seller
const CARMINE={x:-1046,z:-706};                   // The Carmine Chapel : Sister Carmine's linen house (9.5)
const WALKTREE={x:-1292,z:-270,r:24};             // the clearing of the tallest black tree (120 m) : The Walking Tree's ground
const BLOOD_HUTS=[[-1030,-640,.4,'butcher'],[-1075,-500,2.1,'tapper'],[-1160,-700,1.2,'smoke'],[-1020,-260,3,0],[-1140,-380,.8,0],[-1230,-560,2.6,0],
  [-1250,-700,1.7,0],[-1200,-440,.2,0],[-1300,-620,2.2,0],[-1080,-260,1.1,0],[-1250,-360,2.8,0],[-1170,-500,.6,0]];   // the 12 blood huts (on rentre direct)
// the linen houses of the Moor and the Mire (9.5) : hidden, no marker
const HARL_MILL={x:-80,z:-1160,dip:5};            // Widow Harl : a ruined mill in a misty hollow of the Moor, you hear her wheel before you see it
const GRISK_HOUSE={x:-566,z:-1168};               // Grisk : a stilt shack in the tall reeds ; at night, green lanterns lead to it
// ---------- Dunmere (00.8, 5.2). Pads are reserved in 02_terrain.js before the house and shack loops
const LOWMKT={x:16,z:102,w:16,d:13,ry:0};       // the Low market (reuses the old Rag Hut yard)
const HOARD={x:-36,z:88,w:16,d:12,ry:.1};       // Mother Agathe's Hoard House
const FORGE={x:31,z:80,w:10,d:8,ry:-.2};        // Dagny's Rolling Forge
const PAWN={x:-36,z:107,w:6,d:5,ry:.2};         // Lucan's Pawn
const VAULTS={x:-22,z:104,w:8,d:6,ry:0};        // the Dunmere Vaults entrance, by the quay
const SEWER={x:-6,z:92};                        // the sewer grate (6.7 #22)
const LANDOFFICE={x:-20,z:-68,w:10,d:9,ry:0};   // Master Quill's Land Office, on the High Street
const WRECK_AT={x:26,z:94};                     // the old junk car stays in the Low (Patrick, 14 Dec.)
// ---------- road lines (registered in 02_terrain.js with addRoad, before the road buckets)
const CAVEPATH_PTS=[[-4,40],[-30,44],[-60,36],[-95,28],[-125,22],[-150,18],[-250,0],[-350,-30],[-440,-70],[-505,-110],[-535,-128]];   // the safe path : the old Blackwood path, then on to the cave
const EXITROAD_PTS=[[2,-102],[30,-108],[80,-140],[88,-215],[78,-300],[105,-390],[150,-465],[BARRIER.x,BARRIER.z],[185,-560]];          // "the old road"
const BWTRAIL_PTS=[[185,-560],[150,-575],[105,-582],[GLADE.x+12,GLADE.z]];          // from the end of the old road to Old Moss's glade
const HUTSPUR_PTS=[[150,-575],[134,-600],[WOODHUT.x+2,WOODHUT.z+5]];               // the spur to the Woodcutter's Hut
const BROOK_PTS=[[-300,-650],[-150,-630],[0,-660],[120,-640],[280,-670]];           // the black brook : a 1.2 m groove, kind 'brook' (no ribbon)
// ---------- step-4 story state : ONE namespace, S.st (08_game.js copies these in)
const S_ST_DEFAULTS={scene:false,base:'cave',machine:'none',hobb:0,gateOpen:false,thornFound:false,thornhollowFound:false,bramNote:false,binSpins:0,firstFurOk:false,agatheGift:false,patterns:{ember:false},cultOpen:false};
S_ST_DEFAULTS.step8={maps:{},queen:false,grinder:false,shepherd:false};   // step 8 : the biomes' story state (one sub-object, so the other steps' fields stay apart)
function freshSt(){ return JSON.parse(JSON.stringify(S_ST_DEFAULTS)); }
// ---------- new fabrics and the Ember Coat (one id each)
FABRICS.oldfur={n:'Old Fur',c:0x6e5a48,r:0,say:'Stiff, smells of attic. Still warm.'};
FABRICS.ember={n:'Ember Crystal',c:0xc2471e,r:0,mineral:true,say:'Warm in the hand. It glows like a coal.'};
RECIPES.push({id:'ember',n:'Ember Coat',d:'For Hobb Garrow. Ember Crystals sewn into old fur.',need:{ember:3,oldfur:1},pat:'coat',fab:['oldfur'],r:0,gift:true,needPattern:'ember'});
function recipeOpen(r){ return !r.needPattern||!!(S.st&&S.st.patterns&&S.st.patterns[r.needPattern]); }   // (runtime only : S lives in 08_game.js)
// ---------- shared registries
const CREATURE_UPDATE={};                       // kind -> function(c,dt,t). 09_main.js fills the demo kinds ; an unknown kind does nothing
const MAPSTATE={dirty:true};                    // the minimap repaints its roads and solids when this is set
function mapDirty(){ MAPSTATE.dirty=true; }
// far culling : the valley is 5x bigger than the fog lets you see (fog density .0036 at least : 99% fog at 600 m). Big static meshes
// registered here are hidden when their nearest point is past FAR_CULL_D from the camera (09_main.js, 4 times a second).
// Only for meshes in world coordinates that nothing else hides or shows (terrain chunks, merged static cells, tree groves)
const FAR_CULL=[], FAR_CULL_D=600;
function farCull(o){ if(o.isInstancedMesh) o.computeBoundingSphere(); else if(!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); FAR_CULL.push(o); return o; }
function farCullTick(cp){ for(const o of FAR_CULL){ const s=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere; o.visible=s.center.distanceTo(cp)-s.radius<FAR_CULL_D; } }

// ----- 02_terrain.js
// ===================== 02 TERRAIN : the valley of Dunmere (sea doc west, castle doc east, the Peak doc north), roads, pads, sky, water, grass
// the bounds, the compass frame and every step-4 anchor live in 01e_map.js
const CASTLE={x:0,z:-170,w:88,d:58,gateZ:-141};
// the Glimmerhollow basin (the deep, poisonous part, by the castle) and Ironroot Hold (dwarves in the doc south-east cliffs)
const HOLLOW={x:-128,z:-170}, HEART={x:-108,z:-188}, IRONROOT={x:IRONROOT8.x,z:IRONROOT8.z};   // step 8 : moved doc north of the Mire (01e_map.js)
function hollowK(x,z){ const dx=x-HOLLOW.x; let dz=z-HOLLOW.z; if(dz>0) dz*=.72; return 1-smooth((Math.hypot(dx,dz)-30)/30); }
function cliffK(x,z){ return smooth((IRONROOT.z-6-z)/9)*(1-smooth((Math.abs(x-IRONROOT.x)-30)/20))*smooth((z-IRONROOT.z+150)/30); }
// distance to the chain's ridge line (01e CHAIN)
function chainD(x,z){ let best=1e9; for(let i=0;i<CHAIN.length-1;i++){ const ax=CHAIN[i][0], az=CHAIN[i][1], vx=CHAIN[i+1][0]-ax, vz=CHAIN[i+1][1]-az;
    const t=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz),0,1), d=Math.hypot(x-ax-vx*t,z-az-vz*t); if(d<best) best=d; } return best; }
// the beach line : straight below the town, it bends seaward (doc west) along the north band
const coastZ=x=>114+62*smooth((-x-120)/140);
// ---------- layout : roads (polylines) and building pads, decided before the ground is shaped
function rawH(x,z){
  const t=clamp((135-z)/280,0,1); let h=1.4+41*Math.pow(t,1.12);
  h=lerp(h,-6,smooth((z-coastZ(x))/52));                            // the beach slides into the sea
  const away=smooth((Math.abs(x)-28)/70);
  h+=(fbm2(x*.011+3,z*.011-2)-.5)*18*away+(fbm2(x*.045,z*.045)-.5)*2.4;
  h+=x>0?smooth((x-70)/90)*15*smooth((60-z)/80)*smooth((z+300)/60):-smooth((-x-75)/60)*3;   // the moor rises (doc south), the north band dips
  const hk=hollowK(x,z); if(hk>0) h-=hk*(16+(fbm2(x*.06,z*.06)-.5)*3);
  h+=cliffK(x,z)*(30+fbm2(x*.08+5,z*.08)*10);
  return valleyH(x,z,h);
}
// the valley's shape (step 4) : east descent, the doc south shore, Blackwood's floor and its bank, Blackwood's rims, the chain and the Peak.
// Every edge is steeper than 45 degrees, which moveHero refuses (00.12), so the valley closes by itself except at the barrier
function valleyH(x,z,h){
  h-=20*smooth((-z-235)/190);                                       // past the castle the land steps down toward Blackwood
  h+=12*smooth((-x-110)/90)*(1-smooth((z-coastZ(x)+8)/30));         // the north band stays above the sea up to its own beach
  h=lerp(h,-6,smooth((x-222)/40)*smooth((z+497)/10));               // doc south : the valley slides into the sea
  const bw=smooth((-z-508)/16); if(bw>0) h=lerp(h,17+(fbm2(x*.02+7,z*.02)-.5)*8,bw);   // Blackwood's floor
  { const r=1-smooth((Math.abs(z-RIDGE_Z)-2)/7); if(r>0) h+=r*9*smooth((Math.abs(x-BARRIER.x-3)-10)/8); }   // the bank, open at the barrier
  h=biomeH(x,z,h);                                                  // Blackwood's rims, then the land past them (step 8, 20_world8.js)
  const d=chainD(x,z); if(d<48) h+=CHAIN_H*(1-smooth((d-8)/40))*(.8+fbm2(x*.025+3,z*.025)*.4);
  const dp=Math.hypot(x-PEAK.x,z-PEAK.z); if(dp<115) h+=PEAK.h*(1-smooth((dp-20)/95));
  return peakH(x,z,h); }   // step 8 : the Peak's ledge road and Summit Road (20_world8.js)
const ROADS=[];
function addRoad(ctrl,w,kind,name){ const curve=new THREE.CatmullRomCurve3(ctrl.map(([x,z])=>V3(x,0,z)),false,'catmullrom',.5); const len=curve.getLength(); const n=Math.max(8,Math.round(len/1.5));
  const pts=curve.getSpacedPoints(n).map(p=>({x:p.x,z:p.z,h:0}));
  for(const p of pts) p.h=rawH(p.x,p.z);
  for(let pass=0;pass<4;pass++){ const hs=pts.map(p=>p.h); for(let i=0;i<pts.length;i++){ let s=0,c=0; for(let k=-6;k<=6;k++){ const j=clamp(i+k,0,pts.length-1); s+=hs[j]; c++; } pts[i].h=s/c; } }
  const r={pts,w,kind,name}; ROADS.push(r); return r; }
const MAIN=addRoad([[4,124],[-3,108],[8,88],[-4,70],[6,50],[-2,30],[10,10],[0,-10],[-12,-32],[4,-56],[-6,-80],[2,-102],[0,-122],[0,-141]],7,'main','the King\'s Road');
const CAVEPATH=addRoad(CAVEPATH_PTS,4.5,'dirt','the cave path');   // the old Blackwood path, on to your cave (the safe path, 7.3)
const SOUTHTRACK=addRoad([[2,-30],[30,-34],[62,-46],[95,-58],[128,-66],[150,-72],[165,-58],[160,-30],[140,-14],[112,-20],[88,-38],[62,-46]],5,'dirt','the south track');   // (the old 'Moor road' loop : step 8 moved the name to the real Moor)
const MOORROAD=addRoad(MOORROAD_PTS,4.5,'dirt','the Moor road');   // step 8 : out of Blackwood to the Moor (7.2)
const HOLLOWPATH=addRoad([[-95,28],[-104,0],[-100,-30],[-112,-62],[-118,-95],[-124,-125],[-130,-150],[-134,-164]],4,'dirt','the Hollow path');
const DEEPROAD=addRoad([[165,-58],[174,-84],[170,-110],[163,-128],[160,-138]],5,'dirt','the Deep road');
const SHOREPATH=addRoad([[-60,118],[-30,114],[-3,110],[30,116],[56,124]],4,'dirt','the shore');
// step 4 : the old road to the barrier, the trails past it, and the black brook (a groove with no ribbon)
const EXITROAD=addRoad(EXITROAD_PTS,4.5,'dirt','the old road');
const BWTRAIL=addRoad(BWTRAIL_PTS,3,'dirt','the Blackwood trail'), HUTSPUR=addRoad(HUTSPUR_PTS,2.6,'dirt','the hut path');
const BROOK=addRoad(BROOK_PTS,3,'brook','the black brook'); for(const p of BROOK.pts) p.h-=1.2;
biomeRoads();                                                       // step 8 : the biomes' roads and streams (20_world8.js)
// road samples bucketed for quick distance queries
const RB={}; const rbk=(x,z)=>Math.floor(x/10)+','+Math.floor(z/10);
for(const r of ROADS) r.pts.forEach((p,i)=>{ const k=rbk(p.x,p.z); (RB[k]=RB[k]||[]).push({p,r,i}); });
function roadNear(x,z){ let best=null, bd=1e9; const cx=Math.floor(x/10), cz=Math.floor(z/10);
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){ const b=RB[(cx+i)+','+(cz+j)]; if(!b) continue; for(const s of b){ const d=(s.p.x-x)**2+(s.p.z-z)**2; if(d<bd){ bd=d; best=s; } } }
  return best?{d:Math.sqrt(bd),p:best.p,r:best.r,i:best.i}:{d:99,p:null,r:null}; }
// pads : flat ground under every building
// pads are also bucketed (32 m cells, in the order they were added : the last pad still wins) so the big valley stays quick to build
const PADS=[], PADB=new Map(), PADB_C=32;
function addPad(x,z,w,d,ry,margin=1.6,blend=5,h=null){ const pad={x,z,w,d,ry,margin,blend,h:h??((rawH(x,z)*2+rawH(x+w/2,z+d/2)+rawH(x-w/2,z-d/2)+rawH(x+w/2,z-d/2)+rawH(x-w/2,z+d/2))/6)}; PADS.push(pad);
  const r=Math.hypot(w,d)/2+margin+Math.max(blend,3);
  for(let i=Math.floor((x-r)/PADB_C);i<=Math.floor((x+r)/PADB_C);i++) for(let j=Math.floor((z-r)/PADB_C);j<=Math.floor((z+r)/PADB_C);j++){ const k=i*4096+j; let b=PADB.get(k); if(!b) PADB.set(k,b=[]); b.push(pad); }
  return pad; }
const _noPads=[];
function padsAt(x,z){ return PADB.get(Math.floor(x/PADB_C)*4096+Math.floor(z/PADB_C))||_noPads; }
// is (x,z) inside pad p grown by m metres (the pad's own rotation counts)
function inPad(p,x,z,m=0){ const dx=x-p.x, dz=z-p.z, c=Math.cos(-p.ry), s=Math.sin(-p.ry); return Math.abs(dx*c-dz*s)<p.w/2+m&&Math.abs(dx*s+dz*c)<p.d/2+m; }
// the height of road r at its sample nearest to (x,z) : pads that sit on a road take it, so there is no step at their edge
function roadH(r,x,z){ let b=null, bd=1e9; for(const p of r.pts){ const d=(p.x-x)**2+(p.z-z)**2; if(d<bd){ bd=d; b=p; } } return b.h; }
function padHit(x,z,w,d,margin){ const r=Math.hypot(w,d)/2+margin; for(const p of PADS){ if(Math.hypot(p.x-x,p.z-z)<r+Math.hypot(p.w,p.d)/2) return true; } return false; }
function roadClear(x,z,w,d,extra=1.2){ const r=Math.hypot(w,d)/2; const n=roadNear(x,z); if(!n.r) return true; return n.d>r+n.r.w/2+extra; }
// ---------- the town plan
const HOUSES=[], SHACKS=[], STALLS=[];
const PLAZA={x:0,z:38,r:13};
// step 4 : every pad the new places need, reserved here (after the castle pad, before the houses and shacks, before the height grid).
// The places themselves are built later (04d..04g) : a pad added after the height grid changes nothing
function reservePads(){
  // your cave : the apron outside the mouth, the floor of your corner and the first room, then the mine tunnel going down
  CAVE.y=rawH(CAVE.x+6,CAVE.z);
  { const a=caveAt(0,-6); addPad(a.x,a.z,18,12,CAVE.ry,1,6,CAVE.y); }
  { const a=caveAt(0,CAVE.room/2); addPad(a.x,a.z,CAVE.width,CAVE.room+1,CAVE.ry,.3,1.6,CAVE.y); }
  { const a=caveAt(0,(CAVE.room+CAVE.depth)/2); addPad(a.x,a.z,4.2,CAVE.depth-CAVE.room,CAVE.ry,.3,2.5,CAVE.y-1.5); }
  addPad(UNDERFALL.x,UNDERFALL.z,16,14,0,1,5);                       // the Underfall's pool ledge
  // the Low and the High Street
  for(const P of [LOWMKT,HOARD,FORGE,PAWN,VAULTS,LANDOFFICE]) addPad(P.x,P.z,P.w,P.d,P.ry,1.2,4);
  addPad(SEWER.x,SEWER.z,3,3,0,.6,2);
  // the exit : the barrier sits on the old road
  addPad(BARRIER.x,BARRIER.z,16,12,BARRIER.ry,1,5,roadH(EXITROAD,BARRIER.x,BARRIER.z));
  // the Glimmerhollow ring
  addPad(HOLLOWSTEP.x,HOLLOWSTEP.z,24,24,0,1,6); addPad(SPOREWICK.x,SPOREWICK.z,20,20,0,1,6);
  // Blackwood : Old Moss's glade, the goblin camp, the Woodcutter's Hut (yard, then the hut), Thornhollow (clearing, then the cottage)
  addPad(GLADE.x,GLADE.z,22,22,0,1,8,roadH(BWTRAIL,GLADE.x,GLADE.z));
  addPad(GCAMP.x,GCAMP.z,26,22,0,1,6);
  { const h=roadH(HUTSPUR,WOODHUT.x,WOODHUT.z); addPad(WOODHUT.x,WOODHUT.z+2,16,14,0,1,5,h); addPad(WOODHUT.x,WOODHUT.z,WOODHUT.w,WOODHUT.d,WOODHUT.ry,.8,3,h); }
  { const P=THORNHOLLOW; addPad(P.x,P.z,22,20,0,1,6); addPad(P.x,P.z,P.w,P.d,P.ry,.8,3,PADS[PADS.length-1].h); } }
{ // castle plateau + gate
  addPad(CASTLE.x,CASTLE.z,CASTLE.w+20,CASTLE.d+20,0,2,16,43.5);
  reservePads();
  addPad(PLAZA.x,PLAZA.z,26,22,0,1,7);
  biomePads();                 // step 8 : the biomes' pads (20_world8.js ; the old moor ruin moved there as Greyfell Tower)
  addPad(HEART.x,HEART.z,18,18,0,1,6); addPad(IRONROOT.x,IRONROOT.z+12,36,24,0,2,8); // the crystal heart, the dwarf court
  // the chapel + market stalls come first so houses make room
  HOUSES.push({...addPad(-36,-46,12,18,.25,2,6),chapel:true,wealth:3,fl:1,roof:'slate'});
  for(const [x,z,ry] of [[-9,30,.3],[9,32,-.4],[-10,45,2.8],[8,46,3.4],[-1,49,3.14]]) STALLS.push({x,z,ry});
  const M=MAIN.pts;
  for(let i=4;i<M.length-6;i+=1){ const p=M[i], q=M[Math.min(i+1,M.length-1)], o=M[Math.max(i-1,0)]; const tx=q.x-o.x, tz=q.z-o.z, tl=Math.hypot(tx,tz); const nx=-tz/tl, nz=tx/tl;
    for(const side of[-1,1]){ if(rnd()<.18) continue;
      const poor=p.z>66, mid=p.z>-12&&p.z<=66, rich=p.z<=-12;
      if(p.z<-128) continue; if(Math.hypot(p.x-PLAZA.x,p.z-PLAZA.z)<PLAZA.r+4) continue;
      let w,d,off; if(poor){ w=RS(3.6,5.6); d=RS(3.2,4.6); off=RS(5.5,9); } else if(mid){ w=RS(7,9.5); d=RS(6,7.5); off=RS(9,11); } else { w=RS(9,12.5); d=RS(7.5,9.5); off=RS(10.5,13); }
      const x=p.x+nx*side*(off+d/2-2), z=p.z+nz*side*(off+d/2-2); const ry=Math.atan2(-nx*side,-nz*side)+(poor?RS(-.35,.35):RS(-.06,.06));
      if(padHit(x,z,w,d,poor?1.2:2.2)||!roadClear(x,z,w,d,poor?1:1.6)) continue;
      addPad(x,z,w,d,ry,poor?1:1.6,poor?3:5);
      if(poor){ SHACKS.push({x,z,w,d,ry}); if(rnd()<.7){ const x2=x+nx*side*RS(8,12)+RS(-3,3), z2=z+nz*side*RS(8,12)+RS(-3,3), w2=RS(3.4,5), d2=RS(3,4.4); if(!padHit(x2,z2,w2,d2,1)&&roadClear(x2,z2,w2,d2,1)){ addPad(x2,z2,w2,d2,ry+RS(-.5,.5),1,3); SHACKS.push({x:x2,z:z2,w:w2,d:d2,ry:ry+RS(-.5,.5)}); } } }
      else HOUSES.push({x,z,w,d,ry,wealth:rich?(p.z<-60?3:2):1,fl:rich?(p.z<-60?3:2):(rnd()<.5?2:1),roof:mid&&rnd()<.45?'thatch':'shingle'});
    } }
  // packed rows : neighbours wall to wall along the street, a second row behind with a lane between (a real old town, not a suburb)
  const inRect=(px,pz,p,m)=>{ const dx=px-p.x, dz=pz-p.z, c=Math.cos(p.ry), s=Math.sin(p.ry); return Math.abs(dx*c-dz*s)<p.w/2+m&&Math.abs(dx*s+dz*c)<p.d/2+m; };
  const pts=(x,z,w,d,ry)=>{ const c=Math.cos(ry), s=Math.sin(ry), o=[[x,z]]; for(const [lx,lz] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[0,1],[-1,0],[1,0]]){ const X=lx*w/2, Z=lz*d/2; o.push([x+X*c+Z*s,z-X*s+Z*c]); } return o; };
  const boxFree=(x,z,w,d,ry,m)=>{ const me={x,z,w,d,ry}; const mine=pts(x,z,w,d,ry); for(const p of PADS){ if(Math.hypot(p.x-x,p.z-z)>Math.hypot(p.w,p.d)/2+Math.hypot(w,d)/2+m+1) continue;
      if(mine.some(([px,pz])=>inRect(px,pz,p,m))||pts(p.x,p.z,p.w,p.d,p.ry).some(([px,pz])=>inRect(px,pz,me,m))) return false; }
    const hs=mine.map(([px,pz])=>rawH(px,pz)); return Math.max(...hs)-Math.min(...hs)<2.6; };
  let added=0;
  for(let i=0;i<HOUSES.length&&added<44;i++){ const h=HOUSES[i]; if(h.chapel||h.z>62||h.z<-122) continue; const fx=Math.sin(h.ry), fz=Math.cos(h.ry), lx=Math.cos(h.ry), lz=-Math.sin(h.ry), rich=h.z<=-12;
    for(const T of [{lat:-1},{lat:1},{back:1},{back:1,lat:-1},{back:1,lat:1}]){ if(added>=44) break; const w=rich?RS(6.5,9.5):RS(5,8), d=rich?RS(6.5,8.5):RS(5.2,7.4);
      let x=h.x, z=h.z, ry=h.ry; const side=(h.w/2+RS(.15,1.2)+w/2)*(T.lat||0);
      if(T.back){ const b=h.d/2+RS(4.2,6.5)+d/2; x-=fx*b; z-=fz*b; ry+=RS(-.1,.1); } else { const k=RS(-.6,.5); x+=fx*k; z+=fz*k; ry+=RS(-.05,.05); }
      x+=lx*side; z+=lz*side;
      if(Math.abs(x)>62||(x>30&&x<82&&z>2&&z<56)||rawH(x,z)<1.6) continue;
      if(!boxFree(x,z,w,d,ry,.5)||!roadClear(x,z,w,d,T.back?1.8:1.3)) continue;
      addPad(x,z,w,d,ry,.8,4); const wl=rich?(z<-60?3:2):1; HOUSES.push({x,z,w,d,ry,wealth:wl,fl:wl>=3?3:wl===2?2:(rnd()<.55?2:1),roof:"shingle"}); added++; } }
  // a second ring of shacks closer to the shore
  for(let i=0;i<26;i++){ const x=RS(-70,70), z=RS(80,112), w=RS(3.4,5.2), d=RS(3,4.4), ry=RS(-3,3); if(rawH(x,z)<1.6||padHit(x,z,w,d,1.2)||!roadClear(x,z,w,d,1)) continue; addPad(x,z,w,d,ry,1,3); SHACKS.push({x,z,w,d,ry}); }
}
// ---------- the height grid
const GW=Math.round((WX1-WX0)/CELL)+1, GD=Math.round((WZ1-WZ0)/CELL)+1;
const HG=new Float32Array(GW*GD), ROADW=new Float32Array(GW*GD);
function finalH(x,z){ let h=rawH(x,z); let rw=0;
  const n=roadNear(x,z); if(n.r){ const half=n.r.w/2; const k=1-smooth((n.d-half)/7); if(k>0){ h=lerp(h,n.p.h,k); } rw=1-smooth((n.d-half+.4)/1.6); }
  for(const p of padsAt(x,z)){ const dx=x-p.x, dz=z-p.z; const c=Math.cos(-p.ry), s=Math.sin(-p.ry); const lx=dx*c-dz*s, lz=dx*s+dz*c;
    const ex=Math.max(0,Math.abs(lx)-p.w/2-p.margin), ez=Math.max(0,Math.abs(lz)-p.d/2-p.margin); const e=Math.hypot(ex,ez); if(e>=p.blend) continue; h=lerp(h,p.h,1-smooth(e/p.blend)); }
  return [h,rw]; }
for(let j=0;j<GD;j++) for(let i=0;i<GW;i++){ const [h,rw]=finalH(WX0+i*CELL,WZ0+j*CELL); HG[j*GW+i]=h; ROADW[j*GW+i]=rw; }
function hAt(x,z){ const fx=clamp((x-WX0)/CELL,0,GW-1.001), fz=clamp((z-WZ0)/CELL,0,GD-1.001); const i=Math.floor(fx), j=Math.floor(fz), u=fx-i, v=fz-j;
  // same triangle split as PlaneGeometry
  const a=HG[j*GW+i], b=HG[j*GW+i+1], c=HG[(j+1)*GW+i], d=HG[(j+1)*GW+i+1];
  return u+v<1? a+(b-a)*u+(c-a)*v : d+(c-d)*(1-u)+(b-d)*(1-v); }
function slopeAt(x,z){ const e=1.5; return Math.hypot(hAt(x+e,z)-hAt(x-e,z),hAt(x,z+e)-hAt(x,z-e))/(2*e); }
const padH=p=>p.h;
// ---------- terrain mesh : one colour per grid vertex, then square chunks (192 m) so the camera only draws what it faces
const TERRAIN_CH=96;
const terrain=(()=>{
  const N=GW*GD, col=new Float32Array(N*3), nor=new Float32Array(N*3); const c=new THREE.Color();
  const G1=new THREE.Color(0x2a3a1a), G2=new THREE.Color(0x3c5022), G3=new THREE.Color(0x1c2a18), MOOR1=new THREE.Color(0x3a2e3e), MOOR2=new THREE.Color(0x4a4232),
        ROCK=new THREE.Color(0x4a4652), HOL1=new THREE.Color(0x2c1642), HOL2=new THREE.Color(0x14324a), HOL3=new THREE.Color(0x4a1c4a), ASH=new THREE.Color(0x2a2224), SAND=new THREE.Color(0x8a7a58), WET=new THREE.Color(0x4a4232), DIRT=new THREE.Color(0x3a2e20), MUD=new THREE.Color(0x2e2418), HMUD=new THREE.Color(0x2a1830),
        GLM1=new THREE.Color(0x261c38), GLM2=new THREE.Color(0x1a2c3a), GLM3=new THREE.Color(0x34203e), BW1=new THREE.Color(0x1a2620), BW2=new THREE.Color(0x221a2c), BROOKC=new THREE.Color(0x0e0c14);
  for(let j=0;j<GD;j++) for(let i=0;i<GW;i++){ const k=j*GW+i, x=WX0+i*CELL, z=WZ0+j*CELL, h=HG[k];
    // normal from the height grid (central differences), the same on both sides of a chunk seam
    const hl=HG[j*GW+Math.max(0,i-1)], hr=HG[j*GW+Math.min(GW-1,i+1)], hd=HG[Math.max(0,j-1)*GW+i], hu=HG[Math.min(GD-1,j+1)*GW+i];
    { const nx=(hl-hr)/(2*CELL), nz=(hd-hu)/(2*CELL), l=Math.hypot(nx,1,nz); nor[k*3]=nx/l; nor[k*3+1]=1/l; nor[k*3+2]=nz/l; }
    const n=fbm2(x*.05,z*.05), n2=fbm2(x*.18+9,z*.18);
    c.copy(G1).lerp(G2,smooth(n*1.4-.2)).lerp(G3,smooth(n2*1.2-.4)*.6);
    if(x>85&&z>-300) c.lerp(n2>.5?MOOR1:MOOR2,smooth((x-85)/30)*.75*smooth((z+300)/40));
    { const g=glimK(x,z); if(g>0) c.lerp(n2>.58?GLM2:n>.55?GLM3:GLM1,g*.85); }
    if(z<-500){ const b=smooth((-z-510)/12); if(b>0) c.lerp(n2>.55?BW2:BW1,b*.85); }
    biomeTint(c,x,z,h,n,n2);                                          // step 8 : the biomes' ground colours (20_world8.js)
    if(z>60&&z<118&&x>-90) c.lerp(n>.45?MUD:DIRT,smooth((z-60)/16)*.55*(1-smooth((z-112)/8)));
    { const hk=hollowK(x,z); if(hk>0) c.lerp(n2>.58?HOL2:n>.5?HOL3:HOL1,smooth(hk*1.4)*.92); const ik=1-smooth((Math.hypot(x-IRONROOT.x,z-IRONROOT.z)-24)/22); if(ik>0) c.lerp(ASH,ik*.7); }
    const sl=Math.hypot(hr-hl,hu-hd)/(2*CELL); if(sl>.55) c.lerp(ROCK,smooth((sl-.55)/.4)*(1-biomeNoRock(x,z)));   // step 8 : an anthill's steep earth stays ochre (20_world8.js)
    const shore=z>coastZ(x)-18||x>205; if(h<3.2&&shore) c.lerp(SAND,smooth((3.2-h)/1.6)); if(h<.6&&shore) c.lerp(WET,smooth((.6-h)/1));
    const hm=hollowK(x,z)>.2?HMUD:DIRT; const rw=ROADW[k]; if(rw>0){ const nr=roadNear(x,z); c.lerp(nr.r&&nr.r.kind==='brook'?BROOKC:hm,rw*.85); }
    for(const p of padsAt(x,z)){ if(inPad(p,x,z,p.margin+2)){ c.lerp(hm,.35); break; } }
    c.multiplyScalar(.9+(n2-.5)*.25); col[k*3]=c.r; col[k*3+1]=c.g; col[k*3+2]=c.b; }
  const det=groundDetailTex(); det.map.colorSpace=THREE.NoColorSpace; const t=trep(det,1,1);
  const mat=SM({vertexColors:true,map:t.map,normalMap:t.normal,normalScale:new THREE.Vector2(.6,.6),roughness:.97});
  const UX=1/3.14, UZ=1/3.2, group=new THREE.Group(); group.name='terrain';
  for(let j0=0;j0<GD-1;j0+=TERRAIN_CH) for(let i0=0;i0<GW-1;i0+=TERRAIN_CH){ const i1=Math.min(GW-1,i0+TERRAIN_CH), j1=Math.min(GD-1,j0+TERRAIN_CH), cw=i1-i0+1, cd=j1-j0+1;
    const P=new Float32Array(cw*cd*3), C=new Float32Array(cw*cd*3), NN=new Float32Array(cw*cd*3), U=new Float32Array(cw*cd*2), idx=[];
    for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const k=j*GW+i, q=(j-j0)*cw+(i-i0), x=WX0+i*CELL, z=WZ0+j*CELL;
      P[q*3]=x; P[q*3+1]=HG[k]; P[q*3+2]=z; for(let e=0;e<3;e++){ C[q*3+e]=col[k*3+e]; NN[q*3+e]=nor[k*3+e]; } U[q*2]=x*UX; U[q*2+1]=-z*UZ; }
    // the same triangle split as hAt (and as the old PlaneGeometry)
    for(let j=0;j<cd-1;j++) for(let i=0;i<cw-1;i++){ const a=j*cw+i, b=(j+1)*cw+i, cc=(j+1)*cw+i+1, d=j*cw+i+1; idx.push(a,b,d,b,cc,d); }
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(P,3)); geo.setAttribute('normal',new THREE.BufferAttribute(NN,3)); geo.setAttribute('color',new THREE.BufferAttribute(C,3)); geo.setAttribute('uv',new THREE.BufferAttribute(U,2));
    geo.setIndex(cw*cd>65535?new THREE.Uint32BufferAttribute(idx,1):new THREE.Uint16BufferAttribute(idx,1)); geo.computeBoundingSphere();
    const m=new THREE.Mesh(geo,mat); m.receiveShadow=true; m.matrixAutoUpdate=false; group.add(m); farCull(m); }
  scene.add(group); return group; })();
// ---------- road ribbons
function roadMesh(r){ const pts=r.pts, n=pts.length; const pos=[], uv=[], idx=[]; let along=0;
  for(let i=0;i<n;i++){ const p=pts[i], q=pts[Math.min(i+1,n-1)], o=pts[Math.max(i-1,0)]; const tx=q.x-o.x, tz=q.z-o.z, tl=Math.hypot(tx,tz)||1; const nx=-tz/tl, nz=tx/tl;
    if(i>0) along+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);
    const segs=4; for(let s=0;s<=segs;s++){ const o2=(s/segs-.5)*r.w; const x=p.x+nx*o2, z=p.z+nz*o2; pos.push(x,hAt(x,z)+.07,z); uv.push(s/segs*r.w/2.4,along/2.4); } }
  for(let i=0;i<n-1;i++) for(let s=0;s<4;s++){ const a=i*5+s, b=a+1, c=a+5, d=c+1; idx.push(a,c,b,b,c,d); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(idx); geo.computeVertexNormals();
  const T=r.kind==='main'?cobbleTex():dirtTex(); const mat=SM({map:T.map,normalMap:T.normal,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  if(r.kind==='main'){ // the cobbles turn to mud in the slum
    const cm=SM({map:dirtTex().map,normalMap:dirtTex().normal,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const split=pts.findIndex(p=>p.z<70); const g1=geo.clone(), g2=geo.clone(); g1.setIndex(idx.slice(0,split*24)); g2.setIndex(idx.slice(split*24));
    for(const [g,m] of [[g1,cm],[g2,mat]]){ const me=new THREE.Mesh(g,m); me.receiveShadow=true; scene.add(me); } return; }
  const me=new THREE.Mesh(geo,mat); me.receiveShadow=true; scene.add(me); }
ROADS.forEach(r=>{ if(r.kind!=='brook') roadMesh(r); });   // the brook has no ribbon : its water is 04g's
// ---------- sky : gradient + nebula clouds + stars + moon, two moods (ember dusk / violet night)
const SKY_P={
  night:{top:0x080414,mid:0x2a1254,hor:0x7a3aa8,cd:0x140a2a,cl:0xa070e0,fog:0x3a2268,hemi:0x9a7af0,gnd:0x3a3058,moon:0xc0b0ff,moonI:3.4,hemiI:3.3,stars:1,tint:0x7a5ae0,aur:1},
  dusk: {top:0x22103a,mid:0xa23c6e,hor:0xffa46e,cd:0x2c1232,cl:0xffa6a0,fog:0x8a4a72,hemi:0xf0b4cc,gnd:0x4a3044,moon:0xffb488,moonI:6.4,hemiI:3.2,stars:.3,tint:0xc884c0,aur:.25},
};
const SKYU={time:{value:0},top:{value:new THREE.Color()},mid:{value:new THREE.Color()},hor:{value:new THREE.Color()},cd:{value:new THREE.Color()},cl:{value:new THREE.Color()},stars:{value:1},moonDir:{value:V3(.3,.5,-.8).normalize()},moonC:{value:new THREE.Color(0xe8e0ff)},aur:{value:0},planetDir:{value:V3(-.5,.3,-.81).normalize()}};
const NOISE_GLSL=`float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(17.,9.); a*=.5; } return s; }`;
const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,32,20),new THREE.ShaderMaterial({uniforms:SKYU,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:`varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader:`uniform float time,stars,aur; uniform vec3 top,mid,hor,cd,cl,moonDir,moonC,planetDir; varying vec3 vD; ${NOISE_GLSL}
    void main(){ vec3 d=normalize(vD); float h=d.y;
      vec3 c=mix(hor,mid,smoothstep(-.02,.28,h)); c=mix(c,top,smoothstep(.28,.9,h));
      vec2 uv=d.xz/(max(h,.02)+.32)*1.4+vec2(time*.006,time*.002);
      float n=fbm(uv*1.1), n2=fbm(uv*2.7+n*1.8);
      float cloud=smoothstep(.42,.78,n*.65+n2*.55)*smoothstep(-.05,.12,h);
      vec3 cc=mix(cd,cl,smoothstep(.45,.9,n2)*.9+.1*n);
      float md=dot(d,normalize(moonDir)); vec3 moonGlow=moonC*(smoothstep(.9986,.9993,md)*3.+pow(max(md,0.),90.)*.9+pow(max(md,0.),12.)*.12);
      cc+=moonC*pow(max(md,0.),30.)*.6*cloud;
      c=mix(c,cc,cloud*.92);
      vec3 sp=floor(d*420.); float s=fract(sin(dot(sp,vec3(12.9898,78.233,37.719)))*43758.5453);
      float tw=.6+.4*sin(time*3.+s*90.);
      c+=stars*step(.9978,s)*tw*(1.-cloud)*smoothstep(.02,.3,h)*vec3(1.,.95,1.2)*1.4;
      c+=moonGlow*(1.-cloud*.7);
      // the aurora : green-violet curtains with fine vertical streaks
      { float ax=atan(d.x,d.z); float wv=sin(ax*5.+fbm(vec2(ax*2.,time*.04))*5.+time*.15); float band=exp(-pow((h-.3-.07*wv)*7.,2.))*smoothstep(.05,.2,h);
        float st=.5+.5*vn(vec2(ax*60.,h*4.-time*.6)); vec3 ac=mix(vec3(.15,1.,.65),vec3(.75,.3,1.),smoothstep(.2,.45,h+.05*wv)); c+=ac*band*st*aur*(1.-cloud*.85)*.9; }
      // a ringed planet low over the north-west (the Glimmerhollow side)
      { vec3 P=normalize(planetDir); vec3 T=normalize(cross(P,vec3(0.,1.,0.))), B=cross(T,P); float sz=.075; vec2 q=vec2(dot(d,T),dot(d,B))/sz; float fr=dot(d,P);
        if(fr>.9){ float r=length(q); float ca=cos(.42), sa=sin(.42); vec2 rq=vec2(q.x*ca-q.y*sa,(q.x*sa+q.y*ca)*3.4); float rl=length(rq);
          float ring=smoothstep(1.32,1.4,rl)*(1.-smoothstep(1.9,2.05,rl))*(.55+.45*sin(rl*40.)); bool behind=rq.y>0.&&r<1.;
          if(r<1.){ vec3 n=vec3(q,sqrt(1.-r*r)); float li=clamp(dot(n,normalize(vec3(.55,.35,.75))),0.,1.); float bands=.5+.5*sin(q.y*9.+fbm(q*2.5+3.)*3.);
            vec3 pc=mix(vec3(.32,.14,.42),vec3(1.,.62,.78),bands*.7)*(.12+li*1.1); c=mix(c,pc,1.-cloud*.75); }
          else c+=vec3(.9,.55,1.)*exp(-(r-1.)*6.)*.18*(1.-cloud*.6);
          if(!behind) c=mix(c,vec3(.95,.75,.9)*.9,ring*.75*(1.-cloud*.7)); } }
      c=mix(c,hor*.55,smoothstep(0.,-.25,h));
      gl_FragColor=vec4(c,1.); }`}));
sky.renderOrder=-10; sky.frustumCulled=false; scene.add(sky);
// ---------- water : glowing dark-fantasy sea
const WATERU={time:{value:0},deep:{value:new THREE.Color(0x04122a)},mid:{value:new THREE.Color(0x0d3a7a)},glow:{value:new THREE.Color(0x3ab8ff)},skyC:{value:new THREE.Color(0x6a3a9a)},fogC:{value:new THREE.Color()},fogD:{value:.0085},glowAmt:{value:1.4}};
const water=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000,1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:WATERU,transparent:false,
  vertexShader:`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`uniform float time,fogD,glowAmt; uniform vec3 deep,mid,glow,skyC,fogC; varying vec3 vW; ${NOISE_GLSL}
    void main(){ vec2 p=vW.xz;
      float n1=fbm(p*.03+vec2(time*.018,time*.011));
      float n2=fbm(p*.085-vec2(time*.03,-time*.022)+n1*2.2);
      float lines=pow(1.-abs(sin((n2*6.+n1*3.)*3.1416)),9.);
      float fine=pow(1.-abs(sin((fbm(p*.25+time*.05)*9.)*3.1416)),14.);
      vec3 c=mix(deep,mid,smoothstep(.25,.85,n1));
      c+=glow*(lines*glowAmt+fine*.5);
      vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-clamp(V.y,0.,1.),5.);
      c=mix(c,skyC,fr*.65);
      float dist=length(cameraPosition-vW); float f=1.-exp(-fogD*fogD*dist*dist); c=mix(c,fogC,clamp(f,0.,1.));
      gl_FragColor=vec4(c,1.); }`}));
water.position.y=0; water.renderOrder=-5; scene.add(water);
// ---------- far mountains : the Peak (doc north) and the chain round the valley, past the edge of the grid. Flat silhouettes that the fog
// does not swallow (they are landmarks you see from town) ; each frame they take a dark shade of the fog colour
const FARMTN=(()=>{ const geos=[], top=new THREE.Color(1,1,1), base=new THREE.Color(.62,.6,.7);
  const cone=(x,z,r,h,seg=9)=>{ const g=new THREE.ConeGeometry(r,h,seg,6,true); jitter(g,r*.12); g.translate(x,h/2-30,z); const p=g.attributes.position, cl=new Float32Array(p.count*3), cc=new THREE.Color();
    for(let i=0;i<p.count;i++){ cc.copy(base).lerp(top,clamp((p.getY(i)+30)/h,0,1)); cl[i*3]=cc.r; cl[i*3+1]=cc.g; cl[i*3+2]=cc.b; } g.setAttribute('color',new THREE.BufferAttribute(cl,3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); geos.push(g.index?g.toNonIndexed():g); };
  cone(PEAK.x-140,PEAK.z,220,470,11); cone(PEAK.x-60,PEAK.z+150,150,260); cone(PEAK.x-80,PEAK.z-170,160,300);
  for(let z=-760;z<=300;z+=105){ if(Math.abs(z-PEAK.z)<190) continue; cone(-790+Math.sin(z)*30,z,150,170+((z*7919)%90+90)%90); }
  for(const [x,z,r,h] of [[-560,-560,150,210],[-420,-680,140,170],[-300,-930,150,130],[-100,-960,170,110],[120,-950,160,120],[330,-900,150,130],[470,-720,140,90]]) cone(x,z,r,h);
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false}); const m=new THREE.Mesh(mergeGeometries(geos),mat); m.frustumCulled=false; m.renderOrder=-8;
  m.onBeforeRender=()=>{ mat.color.copy(scene.fog.color).multiplyScalar(.6); }; scene.add(m); return m; })();
// ---------- grass : instanced crossed blades with wind
const GRASS_U={value:0};
(()=>{ const tex=canvasTex(64,64,(g,W,H)=>{ g.clearRect(0,0,W,H); for(let i=0;i<20;i++){ const x=4+Math.random()*(W-8), h=H*(.45+Math.random()*.55), b=x+(Math.random()-.5)*14; const gr=g.createLinearGradient(0,H,0,H-h); gr.addColorStop(0,'#1a2610'); gr.addColorStop(1,pick(['#5a7a30','#4a6a28','#6a8a3a','#3a5a26'])); g.fillStyle=gr; g.beginPath(); g.moveTo(x-1.6,H); g.quadraticCurveTo(x,H-h*.5,b,H-h); g.lineTo(x+1.6,H); g.fill(); } });
  const q1=new THREE.PlaneGeometry(1.1,.8); q1.translate(0,.4,0); const q2=q1.clone(); q2.rotateY(Math.PI/2); const geo=mergeGeometries([q1,q2]);
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide});
  mat.onBeforeCompile=s=>{ s.uniforms.uT=GRASS_U; s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.27; transformed.x+=sin(uT*1.9+ph)*.12*position.y; transformed.z+=cos(uT*1.4+ph)*.06*position.y;'); };
  const N=11000, im=new THREE.InstancedMesh(geo,mat,N); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*4&&k<N;t++){ const x=RS(-175,175), z=RS(-200,112); const h=hAt(x,z); if(h<2.5) continue; const rn=roadNear(x,z); if(rn.r&&rn.d<rn.r.w/2+1) continue; if(slopeAt(x,z)>.6) continue;
    if(padsAt(x,z).some(p=>inPad(p,x,z,p.margin))) continue; if(z>64&&z<112&&Math.abs(x)<75&&rnd()<.65) continue; if(hollowK(x,z)>.25||glimK(x,z)>.3) continue;
    e.set(0,rnd()*6,0); q.setFromEuler(e); const s=RS(.7,1.5); m4.compose(V3(x,h-.05,z),q,V3(s,s*RS(.7,1.3),s)); im.setMatrixAt(k,m4); c.setHSL(RS(.2,.3),RS(.25,.45),RS(.32,.5)); if(x>85) c.setHSL(RS(.08,.14),.25,.38); im.setColorAt(k,c); k++; }
  im.count=k; im.receiveShadow=true; im.castShadow=false; scene.add(im); })();

// ----- 02b_static.js
// ===================== 02b STATIC BUILD : parts in a local frame, merged per material and per 80 m cell (few draw calls)
const SB=new Map(); let _sbid=0;
const _q=new THREE.Quaternion(), _e=new THREE.Euler(), _sv=new THREE.Vector3(), _pv=new THREE.Vector3();
const KEEP=['position','normal','uv'];
function sPush(geo,mat,m4,shadow=true){
  const g=geo.index?geo.toNonIndexed():geo.clone(); g.applyMatrix4(m4);
  for(const k of Object.keys(g.attributes)) if(!KEEP.includes(k)) g.deleteAttribute(k);
  if(!g.attributes.uv) g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  g.morphAttributes={};
  const id=mat.userData.sbid??(mat.userData.sbid=++_sbid);
  const key=id+'|'+Math.floor(m4.elements[12]/80)+'|'+Math.floor(m4.elements[14]/80)+'|'+(shadow?1:0);
  let b=SB.get(key); if(!b){ b={mat,geos:[],shadow}; SB.set(key,b); } b.geos.push(g);
}
function sFlush(){ let n=0; for(const b of SB.values()){ const g=mergeGeometries(b.geos,false); if(!g){ console.warn('merge failed'); continue; } g.computeBoundingSphere(); const m=new THREE.Mesh(g,b.mat); m.castShadow=b.shadow; m.receiveShadow=true; m.matrixAutoUpdate=false; scene.add(m); farCull(m); n++; } SB.clear(); return n; }
// a local frame : position + heading, parts given in local metres
class Frame{
  constructor(x,y,z,ry=0,parent=null){ this.m=new THREE.Matrix4().compose(_pv.set(x,y,z),_q.setFromEuler(_e.set(0,ry,0)),_sv.set(1,1,1)); if(parent) this.m.premultiply(parent.m); }
  sub(x,y,z,ry=0){ return new Frame(x,y,z,ry,this); }
  local(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){ return new THREE.Matrix4().compose(_pv.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_sv.set(sx,sy,sz)).premultiply(this.m); }
  geo(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,shadow=true){ sPush(geo,typeof mat==='number'?MC(mat):mat,this.local(x,y,z,rx,ry,rz,sx,sy,sz),shadow); return this; }
  box(w,h,d,mat,x,y,z,tile=0,rx=0,ry=0,rz=0,shadow=true){ return this.geo(boxGeo(w,h,d,tile),mat,x,y,z,rx,ry,rz,1,1,1,shadow); }
  cyl(rt,rb,h,mat,x,y,z,seg=10,tile=0,open=false,shadow=true){ return this.geo(cylGeo(rt,rb,h,seg,tile,open),mat,x,y,z,0,0,0,1,1,1,shadow); }
  cone(r,h,mat,x,y,z,seg=10,tile=0){ return this.geo(coneGeo(r,h,seg,tile),mat,x,y,z); }
  world(x,y,z){ return _pv.set(x,y,z).applyMatrix4(this.m).clone(); }
}
// ---------- geometry with world-scaled UVs (tile = metres per texture repeat; 0 = plain 0..1)
const _gc={};
function boxGeo(w,h,d,tile=0){ const k=`b|${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${tile}`; if(_gc[k]) return _gc[k];
  const g=new THREE.BoxGeometry(w,h,d); if(tile){ const uv=g.attributes.uv; const dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let f=0;f<6;f++) for(let i=0;i<4;i++){ const j=f*4+i; uv.setXY(j,uv.getX(j)*dims[f][0]/tile,uv.getY(j)*dims[f][1]/tile); } }
  return _gc[k]=g; }
function cylGeo(rt,rb,h,seg=10,tile=0,open=false){ const k=`c|${rt}|${rb}|${h}|${seg}|${tile}|${open}`; if(_gc[k]) return _gc[k];
  const g=new THREE.CylinderGeometry(rt,rb,h,seg,1,open); if(tile){ const uv=g.attributes.uv, per=Math.PI*2*Math.max(rt,rb); for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*per/tile,uv.getY(i)*h/tile); }
  return _gc[k]=g; }
function coneGeo(r,h,seg=10,tile=0){ const k=`k|${r}|${h}|${seg}|${tile}`; if(_gc[k]) return _gc[k];
  const g=new THREE.ConeGeometry(r,h,seg,4,true); if(tile){ const uv=g.attributes.uv, per=Math.PI*2*r, sl=Math.hypot(r,h); for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*per/tile,uv.getY(i)*sl/tile); }
  return _gc[k]=g; }
// gable wall triangle (in the xy plane, base on y=0)
function gableGeo(w,h){ const k=`gable|${w}|${h}`; if(_gc[k]) return _gc[k]; const s=new THREE.Shape(); s.moveTo(-w/2,0); s.lineTo(w/2,0); s.lineTo(0,h); s.closePath(); const g=new THREE.ShapeGeometry(s);
  const uv=g.attributes.uv, p=g.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,p.getX(i)/3,p.getY(i)/3); return _gc[k]=g; }
// pointed (gothic) arch opening, flat in xy
function archGeo(w,h){ const k=`arch|${w}|${h}`; if(_gc[k]) return _gc[k]; const s=new THREE.Shape(); s.moveTo(-w/2,0); s.lineTo(-w/2,h-w*.6); s.quadraticCurveTo(-w/2,h-w*.1,0,h); s.quadraticCurveTo(w/2,h-w*.1,w/2,h-w*.6); s.lineTo(w/2,0); s.closePath(); const g=new THREE.ShapeGeometry(s,6);
  const uv=g.attributes.uv, p=g.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h); return _gc[k]=g; }
// gable roof : two slabs + ridge, ridge along local x. fr = frame, y0 = eaves height
function gableRoof(fr,w,d,y0,pitch,mat,over=.45,thick=.16){
  const half=d/2+over, rise=Math.tan(pitch)*(d/2), slope=Math.hypot(half,Math.tan(pitch)*half);
  for(const s of[-1,1]){ const cz=s*half/2, cy=y0+rise-Math.tan(pitch)*half/2; fr.box(w+over*2,thick,slope,mat,0,cy+.05,cz,1.6,s*pitch,0,0); }
  fr.box(w+over*2+.1,.22,.3,MAT.beam,0,y0+rise+.12,0,0,0,0,0);
  return rise; }
// shared world materials (built once)
const MAT={};
function initMats(){
  const st=stoneTex(0x6a6474), st2=stoneTex(0x7a7060,'w'), rb=rubbleTex(), cb=cobbleTex(), pl=plankTex(0x5a4430), pld=plankTex(0x3a2a1e,'d'), plg=plankTex(0x5a5448,'g'),
    sh=shingleTex(0x5a4434), shr=shingleTex(0x6a3a2a), th=thatchTex(), mt=metalTex(), sl=slateTex(), mo=mossTex();
  Object.assign(MAT,{
    stone:wmat(st,1,1), stoneW:wmat(st2,1,1), rubble:wmat(rb,1,1), cobble:wmat(cb,1,1),
    plank:wmat(pl,1,1), plankD:wmat(pld,1,1), plankG:wmat(plg,1,1), beam:SM({map:trep(pld,.4,1).map,color:0x8a7a6a,roughness:.9}),
    shingle:wmat(sh,1,1), shingleR:wmat(shr,1,1), thatch:wmat(th,1,1), metal:wmat(mt,1,1,{metalness:.35,roughness:.65}), slate:wmat(sl,1,1,{roughness:.7}), moss:wmat(mo,1,1),
    plaster:SM({map:plasterTex().map,roughness:.95}), plasterD:SM({map:plasterTex('d').map,roughness:.95}),
    iron:SM({color:0x2a2a2e,metalness:.6,roughness:.5}), dark:MC(0x0c0a0a), rope:MC(0x8a7a50),
    winLit:glowMat(0x2a1a0a,0xffa040,2.4,{map:windowTex(true)}), winDark:SM({map:windowTex(false),roughness:.3,metalness:.1}),
    stained:glowMat(0x101018,0xffffff,1.6,{map:stainedTex(),emissiveMap:stainedTex()}),
    lantern:LAMP, ember:glowMat(0x3a1404,0xff6a1a,4), techBlue:glowMat(0x0a1a2a,0x3ab8ff,3.5), bulb:glowMat(0x302010,0xffc070,4),
  });
  MAT.stained.userData.k=1.6;
}
function plasterTex(v=''){ return wtex('plaster'+v,256,256,(g,W,H)=>{ g.fillStyle=v?'#a89c86':'#cfc2a6'; g.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){ g.fillStyle=`rgba(${pick(['120,100,70','90,80,60','160,150,120'])},${Math.random()*.18})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,10+Math.random()*40,8+Math.random()*30,0,0,7); g.fill(); }
  for(let i=0;i<14;i++){ const x=Math.random()*W, gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(60,50,30,.0)'); gr.addColorStop(1,'rgba(60,50,30,.3)'); g.fillStyle=gr; g.fillRect(x,Math.random()*H*.5,3+Math.random()*8,H); }
  for(let i=0;i<5;i++){ const x=Math.random()*W, y=Math.random()*H, w=10+Math.random()*30, h=8+Math.random()*20; g.fillStyle='#7a6a50'; g.fillRect(x,y,w,h); for(let k=0;k<6;k++){ g.fillStyle='rgba(60,40,30,.6)'; g.fillRect(x+Math.random()*w,y+Math.random()*h,6,3); } }
  speckle(g,W,H,4000,.1,false,1.5); }); }
function windowTex(lit){ return canvasTex(64,96,(g,W,H)=>{
  if(lit){ const gr=g.createRadialGradient(W/2,H*.6,4,W/2,H*.6,W*.9); gr.addColorStop(0,'#fff0c0'); gr.addColorStop(.5,'#ffb050'); gr.addColorStop(1,'#a04a10'); g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle='rgba(40,20,10,.55)'; g.fillRect(W*.15,H*.62,W*.3,H*.38); g.fillRect(W*.6,H*.7,W*.25,H*.3); }
  else { g.fillStyle='#0e1218'; g.fillRect(0,0,W,H); g.fillStyle='rgba(120,130,170,.25)'; g.beginPath(); g.moveTo(0,0); g.lineTo(W*.5,0); g.lineTo(0,H*.5); g.fill(); }
  g.strokeStyle='#1a1008'; g.lineWidth=5; g.strokeRect(2,2,W-4,H-4); g.lineWidth=3; g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.moveTo(0,H*.45); g.lineTo(W,H*.45); g.stroke();
  g.lineWidth=1; g.strokeStyle='rgba(20,10,5,.6)'; for(let y=12;y<H;y+=12){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y-10); g.stroke(); } }); }
function stainedTex(){ return WT.stained?.map||(WT.stained={map:canvasTex(128,256,(g,W,H)=>{ g.fillStyle='#0a0810'; g.fillRect(0,0,W,H);
  const C=['#3a2aff','#ff2a4a','#ffb02a','#2aff9a','#a02aff','#2ac8ff'];
  for(let y=0;y<H;y+=14) for(let x=0;x<W;x+=14){ g.fillStyle=C[Math.floor(Math.random()*C.length)]; g.globalAlpha=.5+Math.random()*.5; g.fillRect(x+1,y+1,12,12); } g.globalAlpha=1;
  g.strokeStyle='#0a0810'; g.lineWidth=3; for(let i=0;i<30;i++){ g.beginPath(); g.moveTo(Math.random()*W,Math.random()*H); g.lineTo(Math.random()*W,Math.random()*H); g.stroke(); }
  g.fillStyle='rgba(255,240,200,.9)'; g.beginPath(); g.arc(W/2,H*.3,18,0,7); g.fill(); })}).map; }

// ----- 03_actors.js
// ===================== 03 ACTORS : faceted low-poly folk (flat shading + painted textures), guards, weapons
const _geo={};
const G=(k,f)=>_geo[k]||(_geo[k]=f());
// cylinder whose front (+z) sits at u=.5 of the texture
const CYL=(rt,rb,h,seg=7,open=false)=>G(`c|${rt}|${rb}|${h}|${seg}|${open}`,()=>new THREE.CylinderGeometry(rt,rb,h,seg,1,open,Math.PI,Math.PI*2));
function part(geo,mat,x,y,z,p,shadow=true){ const m=new THREE.Mesh(geo,typeof mat==='number'?MC(mat):mat); m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=false; p.add(m); return m; }
const _fm={};
function FM(key,tex,o={}){ return _fm[key]||(_fm[key]=new THREE.MeshLambertMaterial({map:tex,flatShading:true,side:o.side??THREE.FrontSide,alphaTest:o.alpha?.5:0})); }
function torsoGeo(female,musc){ return G('torso'+(female?'f':'m')+(musc?'x':''),()=>{ const R=female?[.172,.162,.14,.142,.156,.162,.158,.124,.064]:musc?[.168,.158,.152,.165,.182,.198,.196,.15,.072]:[.17,.16,.15,.158,.17,.18,.178,.138,.07]; return new THREE.LatheGeometry(R.map((r,i)=>new THREE.Vector2(r,i*.58/(R.length-1))),10,Math.PI,Math.PI*2); }); }

// o: {skin,hair,hairStyle,beard,eye,female,age,build('avg'|'big'|'thin'|'muscle'),chestHair,
//     top('bare'|'tunic'|'dress'|'robe'|'armor'),topC,fab,trim,belt,short, bottom('rags'|'hose'|'armor'),botC, feet('bare'|'boots'|'armor'), cloak(color),hat,hatC,tabard}
function makeFolk(o={}){
  if(typeof HUM_OK!=="undefined"&&HUM_OK&&!o.oldFolk) return makeHuman(o);
  const g=new THREE.Group(); const u=g.userData; u.o=o;
  const female=!!o.female, big=o.build==='big', thin=o.build==='thin', musc=o.build==='muscle';
  const sx=(female?1.0:1.12)*(big?1.18:thin?.92:musc?1.08:1), sz=big?.86:musc?.74:.66;
  const body=new THREE.Group(); g.add(body); u.body=body;
  const top=o.top||'tunic', bottom=o.bottom||'hose', feet=o.feet||'boots';
  const skin=FM('skin|'+o.skin,limbSkinTex(o.skin));
  let torsoM, upM, foreM;
  if(top==='bare'){ torsoM=FM('mus|'+[o.skin,o.hair,o.chestHair,o.build].join(),muscleTex(o)); upM=foreM=skin; }
  else if(top==='armor'){ torsoM=FM('plate|'+o.topC+'|'+o.tabard,plateTex(o.topC,o.tabard)); upM=foreM=FM('mlimb|'+o.topC,metalLimbTex(o.topC)); }
  else { torsoM=FM('tun|'+[top,o.topC,o.trim,o.belt,o.skin,o.fab].join(),tunicTex(o)); upM=FM('cl|'+o.topC+'|'+(o.fab||'twill'),clothLimbTex(o.topC??0x6a5a44,o.fab||'twill')); foreM=o.short?skin:upM; }
  const legM=bottom==='rags'?skin:bottom==='armor'?FM('mlimb|'+o.topC,metalLimbTex(o.topC)):FM('cl|'+o.botC+'|twill',clothLimbTex(o.botC??0x4a3a2a,'twill'));
  const pelvisM=bottom==='rags'?FM('burlap|'+o.botC,burlapTex(o.botC??0x8a7450)):legM;
  // pelvis + legs
  const pelvis=part(CYL(.15,.148,.16,10),pelvisM,0,.97,0,body); pelvis.scale.set(sx,1,sz); u.pelvis=pelvis;
  const legs=[];
  for(const s of[-1,1]){
    const L=new THREE.Group(); L.position.set(s*.088*sx,.93,0); body.add(L);
    const thick=(big||musc?1.12:1);
    const th=part(CYL(.074*thick,.056,.45),legM,0,-.225,0,L);
    if(bottom==='rags'){ const sh=part(CYL(.09*thick,.082,.3,8,true),FM('burlapT|'+o.botC,burlapTex(o.botC??0x8a7450,true),{alpha:true,side:THREE.DoubleSide}),0,-.13,0,L); sh.rotation.y=s; }
    const knee=new THREE.Group(); knee.position.y=-.45; L.add(knee);
    const sh=part(CYL(.054*thick,.04,.43),legM,0,-.215,0,knee);
    let foot;
    if(feet==='bare'){ foot=part(G('foot',()=>{ const b=new THREE.BoxGeometry(.088,.055,.2,1,1,2); const p=b.attributes.position; for(let i=0;i<p.count;i++){ if(p.getZ(i)>.05) p.setY(i,p.getY(i)*.6-.01); if(p.getZ(i)<-.05) p.setX(i,p.getX(i)*.85); } b.computeVertexNormals(); return b; }),MC(darker(o.skin,.82)),0,-.44,.04,knee); }
    else if(feet==='armor') foot=part(G('sabaton',()=>new THREE.BoxGeometry(.1,.08,.25)),FM('mlimb|'+o.topC,metalLimbTex(o.topC)),0,-.437,.045,knee);
    else { foot=part(G('boot',()=>new RoundedBoxGeometry(.1,.1,.24,1,.03)),MC(o.bootC??0x2a1c12),0,-.43,.04,knee); part(G('bootTop',()=>new THREE.CylinderGeometry(.058,.05,.14,7)),MC(o.bootC??0x2a1c12),0,-.36,0,knee); }
    L.userData={th,sh,knee,foot}; legs.push(L);
  }
  // hem / skirt
  if(top==='tunic'){ const h=part(CYL(.158,.205,.3,10,true),FM('sk|'+o.topC+'|'+(o.fab||'twill'),skirtTex(o.topC??0x6a5a44,o.fab||'twill',!!o.ragged),{alpha:!!o.ragged,side:THREE.DoubleSide}),0,.84,0,body); h.scale.set(sx,1,sz*1.2); u.hem=h; }
  if(top==='dress'||top==='robe'){ const h=part(CYL(.158,.33,.9,10,true),FM('skl|'+o.topC+'|'+(o.fab||'twill'),skirtTex(o.topC??0x6a5a44,o.fab||'twill',!!o.ragged),{alpha:!!o.ragged,side:THREE.DoubleSide}),0,.53,0,body); h.scale.set(sx,1,sz*1.25); u.hem=h; }
  if(bottom==='rags'){ // rope belt with a knot
    const rope=part(G('rope',()=>new THREE.TorusGeometry(.15,.014,5,12)),MC(0x9a8458),0,1.03,0,body); rope.rotation.x=Math.PI/2; rope.scale.set(sx*1.03,sz*1.05,1);
    const kn=part(G('ropeEnd',()=>new THREE.CylinderGeometry(.01,.008,.14,4)),MC(0x9a8458),.05,.96,.15*sz/.66*.95,body); kn.rotation.z=.25; }
  // torso
  const torso=part(torsoGeo(female,musc),torsoM,0,1.0,0,body); torso.scale.set(sx,1,sz); u.torso=torso;
  // arms
  const arms=[], hands=[];
  for(const s of[-1,1]){
    const A=new THREE.Group(); A.position.set(s*(.15*sx+.012),1.47,0); A.rotation.z=s*.085; body.add(A);
    const shoulder=part(G('shoulder',()=>new THREE.SphereGeometry(.06,7,5)),top==='armor'?upM:upM,-s*.008,.004,0,A); shoulder.scale.set(1.12*(musc?1.15:1),1,1.08);
    const up=part(CYL(.052*(musc?1.15:1),.043,.29),upM,0,-.145,0,A);
    const elbow=new THREE.Group(); elbow.position.y=-.29; A.add(elbow);
    const fore=part(CYL(.043*(musc?1.12:1),.033,.26),foreM,0,-.13,0,elbow);
    const hand=new THREE.Group(); hand.position.y=-.27; elbow.add(hand);
    part(G('hand',()=>new THREE.BoxGeometry(.055,.1,.034)),top==='armor'?MC(0x3a3a3e):skin,0,-.04,0,hand); part(G('thumb',()=>new THREE.BoxGeometry(.018,.045,.02)),top==='armor'?MC(0x3a3a3e):skin,-s*.03,-.02,.012,hand,false);
    if(top==='armor'){ const pd=part(G('pauldron',()=>new THREE.SphereGeometry(.1,7,4,0,Math.PI*2,0,Math.PI*.5)),upM,-s*.01,.03,0,A); pd.scale.set(1.1,.8,1.1); }
    A.userData={up,fore,elbow,hand,shoulder}; arms.push(A); hands.push(hand);
  }
  part(CYL(.047,.052,.11),skin,0,1.6,0,body);
  // head
  const head=new THREE.Group(); head.position.y=1.725; body.add(head); u.head=head;
  const skull=part(G('skull',()=>new THREE.SphereGeometry(.1,12,10)),FM('face|'+[o.skin,o.hair,o.hairStyle,o.eye,o.beard,o.female,o.age].join(),faceTex(o)),0,0,0,head); skull.scale.set(.9,1.15,1); u.skull=skull;
  const nose=part(G('nose',()=>new THREE.CylinderGeometry(.004,.014,.048,4,1)),skin,0,-.016,.094,head,false); nose.rotation.x=-.3; nose.scale.set(.9,1,.85);
  for(const s of[-1,1]){ const e=part(G('ear',()=>new THREE.SphereGeometry(.03,5,4)),skin,s*.088,-.005,-.006,head,false); e.scale.set(.35,1,.7); }
  if(!female&&(o.beard==='full'||o.beard==='long')){ const bd=part(G('beard',()=>new THREE.ConeGeometry(.07,o.beard==='long'?.16:.09,6,1,true)),MC(o.hair??0x2a1d14),0,o.beard==='long'?-.15:-.12,.055,head); bd.rotation.x=Math.PI+.25; }
  const hairG=new THREE.Group(); head.add(hairG); u.hairG=hairG; buildHair(hairG,o);
  const hat=new THREE.Group(); head.add(hat); u.hat=hat;
  if(o.hat) buildHat(hat,o.hat,o.hatC,null,u);
  const bag=new THREE.Group(); body.add(bag); u.bag=bag;
  if(o.cloak!=null) addCloak(g,o.cloak,o.cloakTorn!==false);
  Object.assign(u,{legs,arms,hands,phase:Math.random()*6,swingT:0,hurtT:0,sx,sz});
  return g;
}
function addCloak(g,col,torn=true,tex=null){ const u=g.userData; if(u.cloak){ u.cloak.parent.remove(u.cloak); }
  const piv=new THREE.Group(); if(u.hum){ piv.position.set(0,.045,-.1); u.chest.add(piv); } else { piv.position.set(0,1.53,-.02); u.body.add(piv); } u.cloak=piv;
  const m=tex?FM('cloakT|'+tex.uuid,tex,{alpha:true,side:THREE.DoubleSide}):FM('cloak|'+col+torn,ragTex(col,torn?'':'n').map,{alpha:true,side:THREE.DoubleSide});
  const cg=G('cloakGeo',()=>new THREE.CylinderGeometry(.19,.36,1.08,9,3,true,Math.PI-Math.PI*.6,Math.PI*1.2));
  const c=part(cg,m,0,-.54,0,piv); if(u.hum) c.scale.set(1.32,1,1.12); else c.scale.set(u.sx?u.sx/1.12*1.05:1.05,1,.95);
  return piv; }
function hairMat(o,style){ return texMat('hairm|'+o.hair+'|'+style,hairTex(o.hair??0x2a1d14,style)); }
function buildHair(h,o){
  h.clear(); const st=o.hairStyle||'short'; if(st==='bald') return;
  const hm=hairMat(o,st==='afro'?'afro':'s');
  const top=(m)=>{ m.userData.top=true; return m; };
  const shell=top(part(G('hshell',()=>new THREE.SphereGeometry(.1,12,7,0,Math.PI*2,0,Math.PI*.46)),hm,0,.006,-.004,h)); shell.scale.set(.98,1.22,1.08); shell.rotation.x=-.34;
  if(st==='messy') for(let i=0;i<7;i++){ const k=top(part(G('tuft',()=>new THREE.ConeGeometry(.03,.07,4)),hm,(i%4-1.5)*.035,.1+Math.random()*.012,(Math.floor(i/4)-.5)*.06,h)); k.rotation.set(-.4+Math.random()*.5,Math.random()*3,(i%4-1.5)*.35); }
  if(st==='long'){ const b=part(G('hlong',()=>new THREE.BoxGeometry(.19,o.female?.28:.18,.045,2,2,1)),hm,0,o.female?-.12:-.07,-.083,h); b.rotation.x=.12; for(const s of[-1,1]) part(G('hside',()=>new THREE.BoxGeometry(.03,.18,.07)),hm,s*.088,-.05,-.03,h); }
  if(st==='bun') top(part(G('bun',()=>new THREE.SphereGeometry(.042,6,5)),hm,0,.085,-.085,h));
  if(st==='braid'){ const b=part(G('braid',()=>new THREE.CylinderGeometry(.025,.015,.34,5)),hm,0,-.2,-.1,h); b.rotation.x=.2; }
}
function setHairTop(u,vis){ u.hairG.children.forEach(m=>{ if(m.userData.top) m.visible=vis; }); }
// hats. p = an SDF piece (or null for ordinary hats)
function buildHat(h,type,col,p,u){
  h.clear(); u=u||h.parent?.parent?.parent?.userData;
  if(type==='tuque'){
    const crownM=p?pieceMat('tq|'+p.fab[0],tuqueTex(p,'crown'),p.fab[0]):texMat('ptq|'+col,fabTex('twill',col??0x8a2a1e));
    const cuffM=p?pieceMat('tqc|'+p.fab[0],tuqueTex(p,'cuff'),p.fab[0]):texMat('ptqc|'+col,fabTex('twill',col??0x8a2a1e));
    const crown=part(G('tqcrown',()=>new THREE.SphereGeometry(.108,12,7,Math.PI,Math.PI*2,0,Math.PI*.5)),crownM,0,.04,-.006,h); crown.scale.set(.96,1.22,1.06);
    const cuff=part(CYL(.1,.104,.05,12,true),cuffM,0,.045,-.004,h); cuff.scale.set(.96,1,1.07);
    if(p&&p.r>=5){ const glow=part(G('tqglow',()=>new THREE.TorusGeometry(.104,.006,4,16)),new THREE.MeshBasicMaterial({color:new THREE.Color(0x5ad8ff).multiplyScalar(3)}),0,.07,-.004,h,false); glow.rotation.x=Math.PI/2; glow.scale.set(.96,1.07,1); }
    if(u) setHairTop(u,false); return; }
  if(type==='coif'){ const m=texMat('coif|'+col,fabTex('cotton',col??0xd8ccb0)); const c=part(G('coif',()=>new THREE.SphereGeometry(.112,10,7,0,Math.PI*2,0,Math.PI*.62)),m,0,.01,-.01,h); c.scale.set(.95,1.15,1.08); if(u&&u.hum){ c.rotation.x=-.55; c.position.set(0,.02,-.012); } if(u) setHairTop(u,false); return; }
  if(type==='straw'){ const m=texMat('straw|'+col,fabTex('twill',col??0xb89a58)); part(CYL(.21,.22,.01,12),m,0,.075,0,h); const c=part(CYL(.08,.1,.1,10),m,0,.12,0,h); if(u) setHairTop(u,false); return; }
  if(type==='hood'){ const m=FM('hood|'+col,ragTex(col??0x2a2420,'h').map,{side:THREE.DoubleSide});
    // a closed crown with the face opening only below the forehead (the old one was open to the top of the skull)
    const c=part(G('hoodUp2',()=>mergeGeometries([new THREE.SphereGeometry(.135,12,3,0,Math.PI*2,0,Math.PI*.3).toNonIndexed(),new THREE.SphereGeometry(.135,12,5,Math.PI/2+.8,Math.PI*2-1.6,Math.PI*.3,Math.PI*.44).toNonIndexed()])),m,0,.012,-.016,h); c.scale.set(1.04,1.16,1.14);
    const tip=part(G('hoodTip',()=>new THREE.ConeGeometry(.06,.14,6)),m,0,.1,-.13,h); tip.rotation.x=-1.2; if(u) u.hairG.visible=false; return; }
  if(type==='helm'){ const m=FM('mlimb|'+(col??0x8a8c94),metalLimbTex(col??0x8a8c94));
    const c=part(G('helm',()=>new THREE.SphereGeometry(.125,10,8,0,Math.PI*2,0,Math.PI*.62)),m,0,.02,0,h); c.scale.set(1,1.15,1.1);
    const face=part(G('helmFace',()=>new THREE.CylinderGeometry(.118,.1,.14,10,1,true,-Math.PI*.55,Math.PI*1.1)),m,0,-.06,.005,h); face.scale.set(1,1,1.1);
    part(G('visor',()=>new THREE.BoxGeometry(.17,.016,.02)),new THREE.MeshBasicMaterial({color:new THREE.Color(0x4ac8ff).multiplyScalar(4)}),0,-.005,.128,h,false);
    const cr=part(G('crest',()=>new THREE.BoxGeometry(.02,.06,.22)),MC(0x6a1018),0,.15,-.01,h); if(u) u.hairG.visible=false; return; }
  if(type==='dhelm'){ const m=MAT.iron; // a dwarf war-cap : iron dome, rim, nose guard, two curled horns
    const c=part(G('dhelm',()=>new THREE.SphereGeometry(.122,10,6,0,Math.PI*2,0,Math.PI*.52)),m,0,.042,-.004,h); c.scale.set(1.02,1.05,1.1);
    const rim=part(G('dhrim',()=>new THREE.TorusGeometry(.122,.012,4,14)),MC(0x6a4a1a),0,.04,-.004,h); rim.rotation.x=Math.PI/2; rim.scale.set(1.04,1.12,1);
    part(G('dhnose',()=>new THREE.BoxGeometry(.02,.075,.016)),m,0,.008,.126,h);
    for(const s of[-1,1]){ const hn=part(G('dhorn',()=>{ const g=new THREE.ConeGeometry(.026,.2,6,3); g.translate(0,.1,0); const p=g.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i); p.setZ(i,p.getZ(i)-y*y*1.6); } g.computeVertexNormals(); return g; }),MC(0xd8cba8),s*.11,.078,-.01,h); hn.rotation.set(-.2,0,-s*1.05); }
    if(u) u.hairG.visible=false; return; }
  if(type==='balaclava'){
    const m=p?texMat('bala|'+p.fab[0],balaTex(p),{alpha:true}):texMat('bala|plain',balaTex({fab:['nylon']}),{alpha:true});
    const s=part(G('bala',()=>new THREE.SphereGeometry(.104,12,9)),m,0,0,.002,h); s.scale.set(.93,1.16,1.03);
    if(u) u.hairG.visible=false; return; }
}
// SDF pieces on a person
function wearPiece(g,p){
  const u=g.userData; if(!p) return; const f0=p.fab[0], f1=p.fab[1]||f0, f2=p.fab[2]||f1;
  const fm=f=>pieceMat('fab|'+f+'|c',fabTex(f,FABRICS[f].c,true),f);
  if(u.hum){ if(p.pat==='tuque'||p.pat==='balaclava'){ u.hairG.visible=true; buildHat(u.hat,p.pat,null,p,u); }
    if(p.pat==='hoodie'){ u.o={...u.o,top:'hoodie',hoodie:{fab:p.fab.slice(),no:p.no}}; u.skin.material=humBodyMat(u.o);
      if(!u.hood){ u.hood=part(G('hood',()=>new THREE.SphereGeometry(.13,10,6,0,Math.PI*2,0,Math.PI*.5)),fm(f2),0,-.015,-.125,u.chest); u.hood.rotation.x=-Math.PI/2; u.hood.scale.set(1.18,.85,.62);
        for(const s of[-1,1]){ const d=part(CYL(.004,.004,.09,4),MC(0xe8e2d6),s*.042,-.045,.118,u.chest,false); d.rotation.x=-.1; } } else u.hood.material=fm(f2); }
    if(p.r>=4&&!u.aura){ u.aura=new THREE.Mesh(G('aura',()=>new THREE.TorusGeometry(.42,.02,6,28)),new THREE.MeshBasicMaterial({color:new THREE.Color(RARITY[p.r].hex).multiplyScalar(2),transparent:true,opacity:.6,depthWrite:false})); u.aura.rotation.x=Math.PI/2; u.aura.position.y=.06; g.add(u.aura); }
    return; }
  if(p.pat==='tuque'||p.pat==='balaclava'){ u.hairG.visible=true; buildHat(u.hat,p.pat,null,p,u); }
  if(p.pat==='hoodie'){
    u.torso.material=pieceMat('hoodie|'+f0+'|'+f1+'|'+p.no,hoodieTex(p),f0);
    const sm=fm(f1); u.arms.forEach(a=>{ a.userData.up.material=sm; a.userData.fore.material=sm; a.userData.shoulder.material=sm; });
    if(!u.hood){ const zb=-.118*u.torso.scale.z/.66; u.hood=part(G('hood',()=>new THREE.SphereGeometry(.13,10,6,0,Math.PI*2,0,Math.PI*.5)),fm(f2),0,1.5,zb,u.body); u.hood.rotation.x=-Math.PI/2; u.hood.scale.set(.95*u.torso.scale.x/1.12,.8,.5);
      for(const s of[-1,1]){ const d=part(CYL(.004,.004,.09,4),MC(0xe8e2d6),s*.042,1.49,.112*u.torso.scale.z/.66,u.body,false); d.rotation.x=-.1; } }
    else u.hood.material=fm(f2); }
  if(p.r>=4&&!u.aura){ u.aura=new THREE.Mesh(G('aura',()=>new THREE.TorusGeometry(.42,.02,6,28)),new THREE.MeshBasicMaterial({color:new THREE.Color(RARITY[p.r].hex).multiplyScalar(2),transparent:true,opacity:.6,depthWrite:false})); u.aura.rotation.x=Math.PI/2; u.aura.position.y=.06; g.add(u.aura); }
}
// walk cycle + cloak + attack swing + hurt flinch
function animFolk(g,speed,dt,t){
  if(g.userData.hum) return animHuman(g,speed,dt,t);
  const u=g.userData; u.phase+=dt*(2.2+speed*1.45);
  const k=Math.min(1,speed/3.2), a=Math.sin(u.phase)*k*(.55+k*.15);
  u.legs[0].rotation.x=a; u.legs[1].rotation.x=-a;
  u.legs[0].userData.knee.rotation.x=Math.max(0,Math.sin(u.phase+1.4))*k*(.9+k*.4); u.legs[1].userData.knee.rotation.x=Math.max(0,Math.sin(u.phase+1.4+Math.PI))*k*(.9+k*.4);
  u.arms[0].rotation.x=-a*.75; u.arms[1].rotation.x=a*.75; u.arms[0].rotation.z=-.085; u.arms[1].rotation.z=.085;
  for(const A of u.arms) A.userData.elbow.rotation.x=-(.12+k*.55);
  const breathe=speed<.1?Math.sin(t*1.8+u.phase)*.006:0;
  u.body.position.y=Math.abs(Math.cos(u.phase))*k*.045+breathe; u.torso.scale.y=1+breathe*.6;
  u.body.rotation.set(0,0,0);
  if(u.hold){ u.arms[1].rotation.x=-.35; u.arms[1].userData.elbow.rotation.x=-.9; }
  if(u.swingT>0){ u.swingT-=dt; const p=1-u.swingT/u.swingD; // wind up then slash across
    const q=p<.3?p/.3:1-(p-.3)/.7; const s=p<.3?0:Math.min(1,(p-.3)/.25);
    u.arms[1].rotation.x=lerp(-2.6*q,.5,s*(1-q)); u.arms[1].rotation.z=lerp(.9,-.5,s); u.arms[1].userData.elbow.rotation.x=-.3*(1-s);
    u.body.rotation.y=lerp(.45,-.55,s)*(p<.3?q:1-Math.max(0,(p-.6)/.4)); }
  if(u.hurtT>0){ u.hurtT-=dt; u.body.rotation.x=-.25*Math.sin(Math.max(0,u.hurtT)/.3*Math.PI); }
  if(u.cloak) u.cloak.rotation.x=lerp(u.cloak.rotation.x,.08+k*.42+Math.sin(t*2.1+u.phase)*.035,Math.min(1,dt*6));
  if(u.hem) u.hem.rotation.x=Math.sin(u.phase*2)*k*.05;
}
// ---------- weapons
function makeShockBlade(){ const g=new THREE.Group();
  part(G('hilt',()=>new THREE.CylinderGeometry(.018,.02,.2,6)),MC(0x3a2618),0,0,0,g);
  part(G('wrap',()=>new THREE.CylinderGeometry(.022,.022,.12,6)),MC(0x7a6a50),0,.01,0,g);
  part(G('guard',()=>new THREE.BoxGeometry(.2,.03,.05)),MAT.iron,0,.11,0,g);
  const bl=part(G('bladeGeo',()=>{ const s=new THREE.Shape(); s.moveTo(-.035,0); s.lineTo(.04,0); s.lineTo(.05,.5); s.lineTo(.03,.82); s.lineTo(-.01,.9); s.lineTo(-.04,.6); s.closePath(); const e=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1}); e.translate(0,0,-.006); return e; }),SM({color:0x6a6a70,metalness:.7,roughness:.45,flatShading:true}),0,.12,0,g);
  const edge=part(G('edgeGeo',()=>{ const s=new THREE.Shape(); s.moveTo(.04,0); s.lineTo(.052,0); s.lineTo(.062,.5); s.lineTo(.04,.84); s.lineTo(-.005,.92); s.lineTo(.03,.82); s.lineTo(.05,.5); s.closePath(); return new THREE.ShapeGeometry(s); }),new THREE.MeshBasicMaterial({color:new THREE.Color(0x4ad8ff).multiplyScalar(3.2),side:THREE.DoubleSide}),0,.12,.008,g,false);
  const edge2=edge.clone(); edge2.position.z=-.008; g.add(edge2);
  g.userData.edge=[edge,edge2];
  for(let i=0;i<3;i++) part(G('bolt',()=>new THREE.CylinderGeometry(.008,.008,.03,5)),MC(0xb0a890),-.005,.25+i*.18,0,g,false).rotation.x=Math.PI/2;
  return g; }
// ---------- folk weapons : a goblin club, spear and staff, a dwarf axe and hammer (all built along +y from the grip)
function makeClub(){ const g=new THREE.Group(); part(G('club',()=>{ const c=new THREE.CylinderGeometry(.07,.025,.75,6,3); c.translate(0,.32,0); return jitter(c,.02); }),MC(0x4a3420),0,0,0,g);
  for(let i=0;i<6;i++){ const a=i*1.9; part(G('cspike',()=>new THREE.ConeGeometry(.012,.07,4)),MC(0x8a8478),Math.sin(a)*.06,.45+i*.04,Math.cos(a)*.06,g,false).rotation.set(Math.cos(a)*1.3,0,-Math.sin(a)*1.3); } return g; }
function makeSpear(){ const g=new THREE.Group(); part(G('spshaft',()=>new THREE.CylinderGeometry(.014,.018,1.7,5)),MC(0x5a4028),0,.35,0,g);
  part(G('sptip',()=>{ const c=new THREE.ConeGeometry(.04,.22,4); return c; }),MC(0x2a2630),0,1.3,0,g); part(G('spwrap',()=>new THREE.CylinderGeometry(.022,.022,.08,5)),MC(0x8a2a1a),0,1.16,0,g); return g; }
function makeStaff(){ const g=new THREE.Group(); part(G('stshaft',()=>jitter(new THREE.CylinderGeometry(.018,.024,1.5,5,4),.015)),MC(0x3a2a1a),0,.3,0,g);
  const orb=part(G('storb',()=>new THREE.IcosahedronGeometry(.07,0)),new THREE.MeshBasicMaterial({color:new THREE.Color(0xc070ff).multiplyScalar(3.2)}),0,1.12,0,g,false);
  for(let i=0;i<3;i++) part(G('stclaw',()=>new THREE.ConeGeometry(.012,.14,4)),MC(0x2a2018),Math.sin(i*2.1)*.05,1.08,Math.cos(i*2.1)*.05,g).rotation.set(Math.cos(i*2.1)*.5,0,-Math.sin(i*2.1)*.5); g.userData.orb=orb; return g; }
function makeAxe(){ const g=new THREE.Group(); part(G('axshaft',()=>new THREE.CylinderGeometry(.02,.024,.9,6)),MC(0x3a2618),0,.3,0,g);
  const bl=G('axblade',()=>{ const s=new THREE.Shape(); s.moveTo(0,-.1); s.quadraticCurveTo(.2,-.2,.24,0); s.quadraticCurveTo(.2,.2,0,.1); s.closePath(); const e=new THREE.ExtrudeGeometry(s,{depth:.016,bevelEnabled:false}); e.translate(0,0,-.008); return e; });
  part(bl,MAT.iron,.015,.66,0,g); part(bl,MAT.iron,-.015,.66,0,g).rotation.y=Math.PI; part(G('axrune',()=>new THREE.BoxGeometry(.05,.05,.04)),new THREE.MeshBasicMaterial({color:new THREE.Color(0xff8a2a).multiplyScalar(3)}),0,.66,0,g,false); return g; }
function makeHammer(){ const g=new THREE.Group(); part(G('hmshaft',()=>new THREE.CylinderGeometry(.022,.026,.8,6)),MC(0x3a2618),0,.25,0,g);
  part(G('hmhead',()=>new THREE.BoxGeometry(.24,.13,.13)),MAT.iron,0,.66,0,g); part(G('hmband',()=>new THREE.BoxGeometry(.06,.14,.14)),MC(0x8a6a2a),0,.66,0,g); return g; }
function makeHalberd(){ const g=new THREE.Group(); part(G('pole',()=>new THREE.CylinderGeometry(.018,.022,2.3,6)),MC(0x3a2618),0,.6,0,g);
  const ax=part(G('axe',()=>{ const s=new THREE.Shape(); s.moveTo(0,-.12); s.quadraticCurveTo(.26,-.16,.3,0); s.quadraticCurveTo(.26,.16,0,.12); s.closePath(); return new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}); }),MAT.iron,.01,1.58,-.006,g);
  part(G('spike',()=>new THREE.ConeGeometry(.03,.32,5)),MAT.iron,0,1.88,0,g);
  const coil=part(G('coil',()=>new THREE.TorusGeometry(.03,.008,4,10)),new THREE.MeshBasicMaterial({color:new THREE.Color(0x4ac8ff).multiplyScalar(3)}),0,1.45,0,g,false); coil.rotation.x=Math.PI/2;
  return g; }
// ---------- fewer draw calls : inside a rig, merge the still parts that share a node and a material
// (anything the animation or the outfits refer to through userData is left alone)
function compactRig(root){
  const keep=new Set([root]); const addRef=v=>{ if(!v) return; if(v.isObject3D) keep.add(v); else if(Array.isArray(v)) v.forEach(addRef); };
  root.traverse(o=>{ for(const k in o.userData) addRef(o.userData[k]); });
  const nodes=[]; root.traverse(o=>nodes.push(o)); let saved=0;
  for(const node of nodes){
    const leaves=node.children.filter(c=>c.isMesh&&!c.isInstancedMesh&&!c.isSkinnedMesh&&c.children.length===0&&!keep.has(c)&&!Array.isArray(c.material)&&Object.keys(c.userData).length===0&&c.visible);
    const by=new Map(); for(const m of leaves){ const k=m.material.uuid+'|'+m.castShadow+'|'+m.receiveShadow+'|'+m.renderOrder+'|'+m.frustumCulled; if(!by.has(k)) by.set(k,[]); by.get(k).push(m); }
    for(const list of by.values()){ if(list.length<2) continue;
      const geos=list.map(m=>{ m.updateMatrix(); let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone(); g.applyMatrix4(m.matrix); for(const a of Object.keys(g.attributes)) if(a!=='position'&&a!=='normal'&&a!=='uv') g.deleteAttribute(a); if(!g.attributes.uv) g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); if(!g.attributes.normal) g.computeVertexNormals(); g.morphAttributes={}; return g; });
      const merged=mergeGeometries(geos,false); if(!merged) continue;
      const mm=new THREE.Mesh(merged,list[0].material); mm.castShadow=list[0].castShadow; mm.receiveShadow=list[0].receiveShadow; mm.renderOrder=list[0].renderOrder; mm.frustumCulled=list[0].frustumCulled;
      for(const m of list) node.remove(m); node.add(mm); saved+=list.length-1; } }
  return saved; }
// far version of a person : the whole rig frozen and merged, one mesh per material (used past ~24 m)
function makeImpostor(g){
  const keepRot=g.rotation.y, keepPos=g.position.clone(); g.rotation.y=0; g.position.set(0,0,0); g.updateMatrixWorld(true);
  const by=new Map();
  g.traverse(o=>{ if(!o.isMesh||o===g.userData.far) return; let p=o; while(p&&p!==g){ if(!p.visible) return; p=p.parent; } if(o.material.transparent&&o.material.depthWrite===false) return;
    let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
    for(const a of Object.keys(geo.attributes)) if(a!=='position'&&a!=='normal'&&a!=='uv') geo.deleteAttribute(a);
    if(!geo.attributes.uv) geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2)); geo.morphAttributes={};
    const k=o.material.uuid; if(!by.has(k)) by.set(k,{m:o.material,list:[]}); by.get(k).list.push(geo); });
  const far=new THREE.Group(); for(const {m,list} of by.values()){ const mg=mergeGeometries(list,false); if(mg) far.add(new THREE.Mesh(mg,m)); }
  g.rotation.y=keepRot; g.position.copy(keepPos); g.updateMatrixWorld(true); far.visible=false; return far; }
function setLOD(g,lod){ const u=g.userData; if(u.hum){ u.lod=lod; return; } if(u.lod===lod) return; u.lod=lod;
  if(lod&&!u.far){ u.far=makeImpostor(g); g.add(u.far); }
  for(const c of g.children){ if(c===u.far) continue; if(lod){ c.userData._v=c.visible; c.visible=false; } else if(c.userData._v!==undefined){ c.visible=c.userData._v; } }
  if(u.far) u.far.visible=lod; }
function dropImpostor(g){ const u=g.userData; if(!u.far) return; const was=u.lod; setLOD(g,false); g.remove(u.far); u.far.children.forEach(m=>m.geometry.dispose()); u.far=null; u.lod=undefined; if(was) setLOD(g,true); }

// ----- 03b_kit.js
// ===================== 03b KIT : Quaternius village pieces + bestiary monsters (free QAL packs), redone for a dark old-PS2 look
// low-poly (decimated in Blender), 256-512 px darkened textures, no normal maps, Lambert shading.
// If the files fail to load, the old procedural houses come back and the monsters stay away.
const KIT={}, KMAT={}, BEAST_SRC={}; let KIT_OK=false;
const _tl=new THREE.TextureLoader();
function ktex(f,repeat=true){ const t=_tl.load('assets/tex/'+f); t.colorSpace=THREE.SRGBColorSpace; t.flipY=false; if(repeat) t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=2; return t; }
const KL=(f,c=0xffffff)=>new THREE.MeshLambertMaterial({map:ktex(f),color:c});
// lit window panes : a fire or a candle somewhere inside, a curtain, a shape moving past. glTF UVs : v=0 is the top
function paneTex(v){ const t=canvasTex(64,128,(g,W,H)=>{ const pal=[['#fff0c4','#ff9a3a','#3a1206'],['#ffd8a0','#d85a1a','#2a0a04'],['#fff4d8','#ffb050','#4a2010']][v];
  const cx=W*(.3+.4*Math.random()), gr=g.createRadialGradient(cx,H*.78,2,cx,H*.66,H*.8); gr.addColorStop(0,pal[0]); gr.addColorStop(.4,pal[1]); gr.addColorStop(1,pal[2]); g.fillStyle=gr; g.fillRect(0,0,W,H);
  g.fillStyle='rgba(20,6,2,.55)'; g.fillRect(0,0,W,H*.16); if(v!==1){ g.fillStyle='rgba(70,14,10,.7)'; g.beginPath(); g.moveTo(0,0); g.lineTo(W*.32,0); g.quadraticCurveTo(W*.12,H*.5,W*.22,H); g.lineTo(0,H); g.fill(); }
  if(v===2){ g.fillStyle='rgba(18,6,2,.75)'; g.beginPath(); g.ellipse(W*.62,H*.5,W*.13,W*.15,0,0,7); g.fill(); g.fillRect(W*.45,H*.58,W*.34,H*.42); }
  g.fillStyle='rgba(25,10,4,.6)'; g.fillRect(0,H*.9,W,H*.1); });
  t.flipY=false; t.needsUpdate=true; return t; }
try{
  const ld=new GLTFLoader();
  const [kv,ki,kp]=await Promise.all(['kit_village','imp','puglin'].map(n=>ld.loadAsync('assets/'+n+'.glb')));
  kv.scene.updateMatrixWorld(true);
  for(const root of kv.scene.children){ const parts=[]; let maxY=-9;
    root.traverse(o=>{ if(!o.isMesh) return; const g=o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.computeBoundingBox(); maxY=Math.max(maxY,g.boundingBox.max.y); parts.push({g,m:(o.material.name||'').replace(/\.\d+$/,'')}); });
    KIT[root.name]={parts,maxY}; }
  BEAST_SRC.imp=ki.scene; BEAST_SRC.brute=kp.scene;
  // plaster : cream / soot-ochre / cold grey. tiles : old rust / moss / slate
  Object.assign(KMAT,{ MI_WoodTrim:KL('wood.jpg'), MI_WoodTrim_Wear:KL('wood.jpg',0xc8beb4), MI_Brick:KL('brick.jpg'), MI_UnevenBrick:KL('ubrick.jpg'), MI_RockTrim:KL('rock.jpg'),
    plaster:[KL('plaster.jpg',0xe8dccb),KL('plaster.jpg',0xb09c80),KL('plaster.jpg',0x949cae)],
    tiles:[KL('tiles.jpg',0xa87868),KL('tiles.jpg',0x74906a),KL('tiles.jpg',0x7884a4)],
    glassLit:[0,1,2].map(v=>{ const t=paneTex(v); return glowMat(0x201008,0xffffff,1.55,{map:t,emissiveMap:t}); }), glassDark:new THREE.MeshLambertMaterial({color:0x0b0f18}) });
  KMAT.MI_Plaster=KMAT.plaster[0]; KMAT.MI_RoundTiles=KMAT.tiles[0]; KMAT.MI_WindowGlass=KMAT.glassDark;
  KIT_OK=true;
}catch(e){ console.warn('SDF kit failed to load, using the procedural houses',e); }
// put one kit piece in a frame (merged into the static batches like everything else)
function kitPut(fr,name,x,y,z,ry=0,over=null,shadow=true){ const k=KIT[name]; if(!k){ console.warn('no kit piece',name); return 0; } const m=fr.local(x,y,z,0,ry,0);
  for(const p of k.parts) sPush(p.g,(over&&over[p.m])||KMAT[p.m]||KMAT.MI_WoodTrim,m,shadow); return k.maxY; }

// ----- 03c_human.js
// ===================== 03c HUMANS : every person is a Quaternius base body (CC0) moved by the Universal Animation Library (CC0),
// redone as an old PS2 character : ~3.8k triangles, ONE 512 px skin per person with the clothes PAINTED on it at load
// (from baked position / normal / ambient-occlusion maps : folds, seams, stubble, wrinkles, scars, dirt), smooth Lambert shading.
// Hair, eyes, hats, hoods and weapons are rigid pieces carried by the bones. If anything fails, the old folk come back.
const HUM={clips:{},tex:{},mat:{},hairMat:{}}; let HUM_OK=false;
const HUM_LOWER=/^(root|pelvis|thigh_|calf_|foot_|ball_)/;
const HUM_V={walk:1.45,jog:3.6,run:6.4};
const HUM_EYES={m:{l:[.0338,1.6985,.0696],r:[-.0338,1.6985,.0696],hmin:[-.089,1.578,-.107],hmax:[.089,1.811,.116]},
                f:{l:[.0345,1.6559,.0631],r:[-.0345,1.6559,.0631],hmin:[-.088,1.538,-.112],hmax:[.088,1.767,.111]}};
async function humPixels(f){ const b=await (await fetch('assets/'+f)).blob(); const bm=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const c=document.createElement('canvas'); c.width=bm.width; c.height=bm.height; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(bm,0,0); return g.getImageData(0,0,c.width,c.height).data; }
function humPrep(sex,gl,maps,skin){
  const H={scene:gl.scene,parts:{},rest:{},restInv:{},L:{}}; const sc=gl.scene; sc.updateMatrixWorld(true);
  const bones={}; sc.traverse(n=>{ if(n.isBone) bones[n.name]=n; });
  for(const n in bones){ H.rest[n]=bones[n].matrixWorld.clone(); H.restInv[n]=H.rest[n].clone().invert(); }
  const bp=n=>new THREE.Vector3().setFromMatrixPosition(H.rest[n]);
  const st=[]; sc.traverse(n=>{ if(n.isMesh&&!n.isSkinnedMesh) st.push(n); });
  for(const m of st){ const g=m.geometry.clone(); g.applyMatrix4(H.restInv.Head.clone().multiply(m.matrixWorld)); H.parts[m.name]={g,mat:(m.material.name||'').replace(/\.\d+$/,'')}; m.parent.remove(m); }
  const E=HUM_EYES[sex];
  Object.assign(H.L,{yHip:bp('pelvis').y,yKnee:bp('calf_l').y,yAnkle:bp('foot_l').y,yNeck:bp('neck_01').y,yHead:bp('Head').y,yArm:bp('upperarm_l').y,zArm:bp('upperarm_l').z,
    xSh:bp('upperarm_l').x,xEl:bp('lowerarm_l').x,xWr:bp('hand_l').x,xThigh:bp('thigh_l').x,eye:[E.l,E.r],hmin:E.hmin,hmax:E.hmax});
  const N=512*512, F=()=>new Float32Array(N), P={X:F(),Y:F(),Z:F(),NX:F(),NY:F(),NZ:F(),AO:F(),SR:F(),SG:F(),SB:F()}; const idx=[];
  for(let i=0;i<N;i++){ const a=i*4, b=(i+N)*4, c=(i+2*N)*4; if(maps[a]===0&&maps[a+1]===0&&maps[a+2]===0) continue; idx.push(i);
    P.X[i]=maps[a]/127.5-1; P.Y[i]=maps[a+1]/127.5; P.Z[i]=maps[a+2]/255-.5; P.NX[i]=maps[b]/127.5-1; P.NY[i]=maps[b+1]/127.5-1; P.NZ[i]=maps[b+2]/127.5-1; P.AO[i]=maps[c]/255;
    P.SR[i]=skin[a]/255; P.SG[i]=skin[a+1]/255; P.SB[i]=skin[a+2]/255; }
  P.idx=Int32Array.from(idx);
  // mean skin tone on the chest : the painted detail is the texture divided by it
  let n=0, r=0, g=0, b=0; for(const i of P.idx){ const y=P.Y[i]; if(y>1.12&&y<1.4&&Math.abs(P.X[i])<.12&&P.NZ[i]>.4){ const l=P.SR[i]+P.SG[i]+P.SB[i]; if(l>.9){ r+=P.SR[i]; g+=P.SG[i]; b+=P.SB[i]; n++; } } }
  P.mR=r/n; P.mG=g/n; P.mB=b/n; H.P=P; return H; }
try{
  const ld=new GLTFLoader();
  const [gm,gf,ga]=await Promise.all(['hum_m','hum_f','hum_anim'].map(n=>ld.loadAsync('assets/'+n+'.glb')));
  const [mm,mf,sm,sf]=await Promise.all(['maps_m.png','maps_f.png','tex/hum_skin_m.jpg','tex/hum_skin_f.jpg'].map(humPixels));
  HUM.m=humPrep('m',gm,mm,sm); HUM.f=humPrep('f',gf,mf,sf);
  for(const c of ga.animations){
    const tr=c.tracks.filter(t=>{ const d=t.name.lastIndexOf('.'), b=t.name.slice(0,d), p=t.name.slice(d+1); if(p==='scale') return false; if(p==='position') return b==='pelvis'; return true; });
    HUM.clips[c.name]=new THREE.AnimationClip(c.name,c.duration,tr);
    HUM.clips[c.name+'_lo']=new THREE.AnimationClip(c.name+'_lo',c.duration,tr.filter(t=>HUM_LOWER.test(t.name)));
    HUM.clips[c.name+'_up']=new THREE.AnimationClip(c.name+'_up',c.duration,tr.filter(t=>!HUM_LOWER.test(t.name))); }
  HUM.hairTex=[null,ktex('hum_hair1.jpg',false),ktex('hum_hair2.jpg',false)];
  HUM.eyeMat=new THREE.MeshLambertMaterial({map:ktex('hum_eye.png',false)});
  HUM_OK=['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Sword_Attack','Roll','Hit_Chest'].every(n=>HUM.clips[n]);
}catch(e){ console.warn('SDF humans failed to load, using the old folk',e); }

// ---------- the painter : one texel at a time, in 3D (x side, y up, z forward), like painting straight on the model
function _hh(x,y,z){ let h=(x|0)*374761393+(y|0)*668265263+(z|0)*1440662683; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }
function vn3(x,y,z){ const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z); let a=x-xi,b=y-yi,c=z-zi; a=a*a*(3-2*a); b=b*b*(3-2*b); c=c*c*(3-2*c);
  const h000=_hh(xi,yi,zi),h100=_hh(xi+1,yi,zi),h010=_hh(xi,yi+1,zi),h110=_hh(xi+1,yi+1,zi),h001=_hh(xi,yi,zi+1),h101=_hh(xi+1,yi,zi+1),h011=_hh(xi,yi+1,zi+1),h111=_hh(xi+1,yi+1,zi+1);
  const x0=h000+(h100-h000)*a, x1=h010+(h110-h010)*a, x2=h001+(h101-h001)*a, x3=h011+(h111-h011)*a; const y0=x0+(x1-x0)*b, y1=x2+(x3-x2)*b; return y0+(y1-y0)*c; }
const hcol=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255];
function segD(px,py,ax,ay,bx,by){ const dx=bx-ax, dy=by-ay, t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy))); const qx=ax+dx*t-px, qy=ay+dy*t-py; return [Math.sqrt(qx*qx+qy*qy),t]; }
function humSeed(s){ let h=1779033703; for(let i=0;i<s.length;i++){ h=Math.imul(h^s.charCodeAt(i),3432918353); h=h<<13|h>>>19; } return ()=>{ h=Math.imul(h^(h>>>16),2246822507); h=Math.imul(h^(h>>>13),3266489909); return ((h^=h>>>16)>>>0)/4294967296; }; }
let _sdfDecal=null;
function sdfDecal(){ if(_sdfDecal) return _sdfDecal; const c=document.createElement('canvas'); c.width=128; c.height=64; const g=c.getContext('2d');
  g.fillStyle='#fff'; g.font='bold 40px "Times New Roman",Tinos,serif'; g.textAlign='center'; g.textBaseline='middle'; g.save(); g.translate(64,33); g.scale(1,1.5); g.fillText('SDF',0,0); g.restore();
  const d=g.getImageData(0,0,128,64).data, a=new Float32Array(128*64); for(let i=0;i<a.length;i++) a[i]=d[i*4+3]/255; return _sdfDecal=a; }
// fabric weave / material look, as a brightness multiplier (plus a sheen added on top)
function fabLook(f,x,y,z,ny,nz,n){
  switch(f){
    case 'twill': return [1+.06*Math.sin((x*.8+y)*260+1.6*Math.sin(z*90))+.16*(n-.5),0];
    case 'cotton': return [1+.05*Math.sin(x*420)*Math.sin(y*420)+.12*(n-.5),0];
    case 'burlap': return [1+.17*Math.sin((x+z)*190)*Math.sin(y*190)+.34*(n-.5),0];
    case 'leather': case 'hide': return [1+.22*(vn3(x*38,y*38,z*38)-.5)+.12*(n-.5),.22*Math.pow(Math.max(0,ny*.7+nz*.3),5)];
    case 'denim': return [1+.09*Math.sin((x*.7+y)*330)+.14*(n-.5)+(nz>.4?.12*nz:0),0];
    case 'fleece': return [1+.1*(n-.5)+.05*(vn3(x*70,y*70,z*70)-.5),0];
    case 'corduroy': return [1+.13*Math.sin((x+z)*520),0];
    case 'nylon': return [1+.05*(n-.5),.35*Math.pow(Math.max(0,ny),6)+.12*Math.pow(Math.max(0,nz),5)];
    case 'flannel': { const a=Math.sin(x*70+z*70)>.55, b=Math.sin(y*70)>.55; return [(a&&b)?.62:(a||b)?.8:1.06,0]; }
    case 'fur': return [1+.36*(vn3(x*90,y*22,z*90)-.5)+.2*(vn3(x*230,y*60,z*230)-.5),0];
    case 'silk': return [1+.06*(n-.5),.4*Math.pow(Math.max(0,ny*.6+nz*.4),4)];
    case 'plate': { const band=((y*13.3)%1+1)%1; return [(.5+.95*Math.pow(Math.max(0,ny*.62+nz*.38),2.2))*(band<.07?.55:1)*(1+.08*(n-.5)),.25*Math.pow(Math.max(0,ny),12)]; }
    case 'mail': { const r=Math.sin(x*950+y*480)*Math.sin(y*950); return [(r>.25?1.25:.68)*(.7+.45*Math.max(0,ny*.6+nz*.4)),0]; }
    default: return [1+.1*(n-.5),0]; } }
const FOLDS={twill:1,cotton:1,burlap:1,denim:1,fleece:1,corduroy:1,nylon:1,flannel:1,silk:1,fur:.5,leather:.6,hide:.6};
function humKey(o){ return ['hum',o.female?'f':'m',o.skin,o.hair,o.hairStyle,o.beard,o.age,o.top,o.topC,o.fab,o.trim,o.belt,o.short,o.ragged,o.bottom,o.botC,o.feet,o.bootC,o.tabard,o.scar,o.dirt,o.cls,o.hoodie?o.hoodie.no+':'+o.hoodie.fab.join(','):''].join('|'); }
function paintHuman(o){
  const key=humKey(o); if(HUM.tex[key]) return HUM.tex[key];
  const sex=o.female?'f':'m', H=HUM[sex], P=H.P, L=H.L, R=humSeed(key);
  const {X,Y,Z,NX,NY,NZ,AO,SR,SG,SB}=P, iR=1/P.mR, iG=1/P.mG, iB=1/P.mB;
  const cv=document.createElement('canvas'); cv.width=cv.height=512; const cg=cv.getContext('2d'); const im=cg.createImageData(512,512), D=im.data;
  const sk=hcol(o.skin??0xd4a07a), hr=hcol(o.hair??0x2a1d14), age=o.age||0, fem=!!o.female;
  const top=o.top||'tunic', bot=o.bottom||'hose', feet=o.feet||'boots', hd=o.hoodie;
  const tC=hd?hcol(FABRICS[hd.fab[0]].c):hcol(o.topC??0x6a5a44), sC=hd?hcol(FABRICS[hd.fab[1]||hd.fab[0]].c):tC;
  const tF=hd?hd.fab[0]:top==='armor'?'plate':(o.fab||'twill'), sF=hd?(hd.fab[1]||hd.fab[0]):top==='armor'?'mail':tF;
  const bC=hcol(o.botC??(bot==='rags'?0x8a7450:0x4a3a2a)), bF=bot==='rags'?'burlap':bot==='armor'?'mail':'twill';
  const btC=hcol(o.bootC??0x2a1c12), beltC=hcol(o.belt??0x3a2414), trim=o.trim!=null?hcol(o.trim):null, tab=o.tabard!=null?hcol(o.tabard):null;
  const ragged=!!o.ragged, dirt=o.dirt??(bot==='rags'?.7:ragged?.55:o.cls==='mid'?.18:o.cls==='rich'?0:.1);
  const sl=hd?.985:top==='armor'?1.04:top==='bare'?-1:o.short?.36:top==='robe'?1.0:.955;
  const hemY=top==='tunic'?L.yHip-.25:top==='dress'?L.yAnkle+.1:top==='robe'?L.yAnkle+.05:top==='armor'?L.yHip-.12:hd?L.yHip-.04:9;
  const vDepth=top==='tunic'?.08:top==='dress'?.065:top==='robe'?.13:0;
  const collarY=top==='armor'?L.yNeck+.035:hd?L.yNeck-.004:L.yNeck-.022;
  const waistY=L.yHip+.07, shortsHem=L.yKnee+.14, bootTop=L.yAnkle+.23, armLen=L.xWr-L.xSh;
  const hasBelt=top==='tunic'||top==='robe'||top==='armor'||(top==='dress'&&o.belt!=null);
  const hairStyle=o.hairStyle||'short', scalpHair=hairStyle!=='bald', beard=fem?null:o.beard;
  const scar=o.scar?(()=>{ const s=R()<.5?0:1, e=L.eye[s]; return [e[0]+(R()-.3)*.02,e[1]+.045,e[0]-(R()-.5)*.03,e[1]-.05-.02*R()]; })():null;
  const dec=hd?sdfDecal():null, decC=hd?((tC[0]+tC[1]+tC[2])<1.1?[.92,.89,.83]:[.17,.16,.15]):null;
  const ex=L.eye[0][0], ey=L.eye[0][1], ez=L.eye[0][2];
  for(let k=0;k<P.idx.length;k++){ const i=P.idx[k];
    const x=X[i], y=Y[i], z=Z[i], ax=x<0?-x:x, nx=NX[i], ny=NY[i], nz=NZ[i], ao=AO[i];
    const arm=ax>L.xSh-.018&&y>L.yArm-.15, armT=(ax-L.xSh)/armLen, head=!arm&&y>L.yHead-.025, leg=!arm&&y<L.yHip+.005;
    const n=vn3(x*9,y*9,z*9);
    // skin, detail from the original painting, pushed a little
    let dr=SR[i]*iR, dg=SG[i]*iG, db=SB[i]*iB; dr=Math.min(1.22,Math.max(.5,1+(dr-1)*1.3)); dg=Math.min(1.22,Math.max(.5,1+(dg-1)*1.3)); db=Math.min(1.22,Math.max(.5,1+(db-1)*1.3));
    let r=sk[0]*dr, g=sk[1]*dg, b=sk[2]*db, cov=null, fab=null, edge=1, isSkin=true, sheen=0;
    // bottoms
    if(bot!=='none'&&!arm&&!head&&(leg||y<waistY)){ let lim=bot==='rags'?shortsHem+(vn3(x*34,y*34,z*34)-.5)*.06:L.yAnkle+.012; if(y>lim){ cov=bC; fab=bF; edge=Math.min(y-lim,waistY-y); } }
    // tops
    if(top!=='bare'){ let d=-1;
      if(arm){ if(armT<sl) d=(sl-armT)*armLen; }
      else if(!head){ let cy=collarY; if(vDepth&&z>0) cy-=Math.max(0,vDepth-ax*1.7); if(y<cy){ if(!leg) d=cy-y; else if(y>hemY) d=Math.min(cy-y,y-hemY); } }
      if(d>-1&&ragged) d+=(vn3(x*28,y*28,z*28)-.42)*.05;
      if(d>0){ cov=arm?sC:tC; fab=arm?sF:tF; edge=d; } }
    // tabard over armour
    if(tab&&!arm&&!head&&ax<.115&&y<L.yNeck-.06&&y>L.yHip-.3&&Math.abs(nx)<.75){ cov=tab; fab='twill'; edge=Math.min(.115-ax,L.yNeck-.06-y,y-(L.yHip-.3)); }
    // belt + buckle
    let metal=false;
    if(hasBelt&&!arm&&!leg&&y>L.yHip+.03&&y<L.yHip+.085){ cov=beltC; fab='leather'; edge=Math.min(y-L.yHip-.03,L.yHip+.085-y); if(z>0&&ax<.028){ cov=[.62,.5,.24]; metal=true; } }
    // boots
    if(!arm&&feet==='boots'&&y<bootTop){ cov=btC; fab='leather'; edge=bootTop-y; }
    if(!arm&&feet==='armor'&&y<L.yAnkle+.13){ cov=hcol(o.topC??0x7a7c84); fab='plate'; edge=L.yAnkle+.13-y; }
    if(cov){ isSkin=false; r=cov[0]; g=cov[1]; b=cov[2];
      const [m,sh]=fabLook(metal?'plate':fab,x,y,z,ny,nz,n); r*=m; g*=m; b*=m; sheen=sh;
      const fk=FOLDS[fab]||0;
      if(fk){ let f=-1;
        if(arm&&Math.abs(ax-L.xEl)<.065) f=Math.sin((ax-L.xEl)*150+n*4);
        else if(arm&&armT>sl-.22&&armT<sl-.03) f=Math.sin(ax*130+n*3)*.8;
        else if(leg&&Math.abs(y-L.yKnee)<.075) f=Math.sin((y-L.yKnee)*140+n*4);
        else if(leg&&z>0&&y>L.yHip-.24&&ax<.16) f=Math.sin(((L.yHip-y)+ax*.9)*85+n*3);
        else if(!arm&&!leg&&y>L.yHip+.085&&y<L.yHip+.17) f=Math.sin(x*95+n*3)*.8;
        else if(!arm&&!leg&&ax>.12&&y>L.yArm-.2&&y<L.yArm-.04) f=Math.sin((y-ax*.8)*110+n*3);
        if(f>0){ const c=1-.3*fk*Math.pow(f,6); r*=c; g*=c; b*=c; } else if(f>-1){ const c=1+.07*fk*Math.pow(-f,4); r*=c; g*=c; b*=c; } }
      // seams, hems, stitches
      if(edge<.006){ r*=.55; g*=.55; b*=.55; }
      else if(edge<.017){ r*=.9; g*=.9; b*=.9; if(edge>.009&&edge<.0115&&Math.sin((x+y+z)*1100)>.2){ r*=1.2; g*=1.2; b*=1.2; } if(trim&&fab!=='leather'){ r=trim[0]*1.1; g=trim[1]*1.1; b=trim[2]*1.1; sheen=.2*Math.max(0,ny); } }
      if(fab!=='plate'&&fab!=='mail'&&!arm&&Math.abs(nz)<.06&&Math.abs(nx)>.9){ r*=.72; g*=.72; b*=.72; }
      if(arm&&Math.abs(ax-L.xSh-.004)<.004){ r*=.65; g*=.65; b*=.65; }
      // boots : turned-down cuff, sole, laces
      if(fab==='leather'&&feet==='boots'&&!arm&&y<bootTop){ if(edge<.032&&edge>.006){ r*=1.18; g*=1.18; b*=1.18; } if(edge>.03&&edge<.036){ r*=.6; g*=.6; b*=.6; }
        if(y<.024){ r=g=b=.09; } else if(nz>.55&&y>L.yAnkle-.02&&y<bootTop-.04&&Math.abs(Math.sin((ax-L.xThigh)*260+y*260))<.22&&Math.abs(ax-L.xThigh)<.02){ r=g=b=.55; } }
      // the SDF hoodie : kangaroo pocket, ribbed cuffs + hem, the print
      if(hd){ if(!arm&&!leg&&z>0&&ax<.095&&y>L.yHip+.03&&y<L.yHip+.16&&(.095-ax<.005||L.yHip+.16-y<.005)){ r*=.6; g*=.6; b*=.6; }
        if((arm&&armT>sl-.06)||(!arm&&y<hemY+.05)){ const rib=Math.sin((arm?Math.atan2(y-L.yArm,z-L.zArm):Math.atan2(x,z))*(arm?24:90)); const c=rib>0?.86:1.04; r*=c; g*=c; b*=c; }
        if(dec&&!arm&&z>.04&&ax<.075&&y>L.yNeck-.2&&y<L.yNeck-.09){ const u=Math.floor((x+.075)/.15*127), v=Math.floor((1-(y-(L.yNeck-.2))/.11)*63); const a=dec[v*128+u]||0; if(a>0){ const w=a*(.75+.25*n); r+=(decC[0]-r)*w; g+=(decC[1]-g)*w; b+=(decC[2]-b)*w; } } }
    }
    else { // bare skin : face painting, scalp, dirty feet
      if(head){ for(let s=0;s<2;s++){ const e=L.eye[s], dx=x-e[0], dy=y-e[1], front=z>e[2]-.035; if(!front||dx*e[0]<-.0005&&Math.abs(dx)>.03) continue;
          const rr=Math.sqrt(dx*dx+dy*dy*1.6); if(rr<.03){ const c=1-.22*Math.pow(1-rr/.03,1.4); r*=c; g*=c; b*=c; }
          const adx=Math.abs(dx);
          if(adx<.017){ const dd=Math.abs(dy-.0105-.004*(1-(dx/.017)**2)); if(dd<.0022){ const c=1-.3*(1-dd/.0022); r*=c; g*=c; b*=c; } }
          if(adx<.026){ const by=.021+.0045*(1-(dx/.026)**2)-(dx*e[0]<0?.002:0), th=(fem?.0032:.0048)*(1-.45*(adx/.026)**2), dd=Math.abs(dy-by); if(dd<th){ const w=.8*Math.min(1,(th-dd)/.0012)*(.85+.3*(vn3(x*300,y*300,z*300)-.5)); r+=(hr[0]*.8-r)*w; g+=(hr[1]*.8-g)*w; b+=(hr[2]*.8-b)*w; } }
          if((age>0||!fem)&&adx<.016&&dy<-.012&&dy>-.024){ const c=age>1?.8:.9; r*=c; g*=c; b*=c; }
          if(age>1&&dx*e[0]>0&&adx>.022&&adx<.034&&Math.abs(dy)<.012&&Math.sin(dy*900+adx*200)>.6){ r*=.8; g*=.8; b*=.8; } }
        if(z>ez-.03){ const sx=x<0?-1:1, [dn]=segD(ax,y,.017,ey-.036,.031,ey-.074); if(dn<(age>1?.003:.0022)){ const c=fem?.88:age>1?.62:.74; r*=c; g*=c; b*=c; }
          if(ax>.035&&ax<.066&&y>ey-.042&&y<ey-.014){ const c=1+.13*Math.max(0,ny+.3); r*=c; g*=c; b*=c; }
          if(age>1&&ax<.045&&[.045,.056,.067].some(o2=>Math.abs(y-ey-o2-.0022*Math.sin(x*120))<.0013)){ r*=.74; g*=.74; b*=.74; } }
        // stubble / beard, painted (the full beard also gets its mesh)
        if(beard&&y<ey-.03-Math.max(0,.055-ax)*.25&&y>L.yNeck-.03&&z>-.03&&!(ax<.024&&y>ey-.086&&y<ey-.062)){ const dense=beard==='stubble'?.34:.8, sp=.8+.5*(vn3(x*260,y*260,z*260)-.5), edgeF=Math.min(1,(ey-.03-y)/.012);
          const w=dense*sp*edgeF*(.75+.5*(vn3(x*60,y*60,z*60)-.5)); r+=(hr[0]*.85-r)*w; g+=(hr[1]*.85-g)*w; b+=(hr[2]*.85-b)*w; }
        // scalp under the hair, or the bald shine
        const back=z<ez-.07&&y>ey-.02, scalp=y>ey+.066||back;
        if(scalp&&scalpHair){ const w=(hairStyle==='short'?.72:.9)*(back?1:Math.min(1,(y-ey-.066)/.009)), sp=.85+.3*(vn3(x*180,y*180,z*180)-.5); r+=(hr[0]-r)*w*sp; g+=(hr[1]-g)*w*sp; b+=(hr[2]-b)*w*sp; }
        else if(scalp){ const c=1+.18*Math.pow(Math.max(0,ny),8); r*=c; g*=c; b*=c; }
        // a scar : pale core, dark edges, old stitches
        if(scar&&z>ez-.03){ const [d,t]=segD(x,y,scar[0],scar[1],scar[2],scar[3]); if(d<.0028){ if(d<.0012){ r=r*.6+.4*.84; g=g*.6+.4*.6; b=b*.6+.4*.56; } else { const c=.78+.22*(d-.0012)/.0016; r*=c; g*=c*.97; b*=c*.97; } } }
        if(fem&&o.cls==='rich'&&ax<.022&&y>ey-.084&&y<ey-.064&&z>ez){ r*=1.15; g*=.82; b*=.84; }
      }
      if(feet==='bare'&&y<L.yAnkle+.18){ const w=Math.min(1,(L.yAnkle+.18-y)/.2)*(.5+.5*n); r*=1-.45*w; g*=1-.5*w; b*=1-.55*w; }
    }
    // grime
    if(dirt>0){ const dd=dirt*(.45*Math.max(0,1-y/1.1)+.75*vn3(x*6+3,y*6,z*6))-.38; if(dd>0){ const w=Math.min(.6,dd*1.1); r+=(.2-r)*w; g+=(.15-g)*w; b+=(.1-b)*w; } }
    // painted light : top light + ambient occlusion baked in (old PS2 skins carried their own shading)
    const lit=isSkin?(.58+.42*ao)*(.84+.24*ny+.05*nz)*.84:(.44+.56*ao)*(.8+.3*ny+.06*nz)*.95;
    r=r*lit+sheen; g=g*lit+sheen; b=b*lit+sheen;
    const o4=i*4; D[o4]=r>1?255:r<0?0:r*255; D[o4+1]=g>1?255:g<0?0:g*255; D[o4+2]=b>1?255:b<0?0:b*255; D[o4+3]=255; }
  cg.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(cv); t.flipY=false; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; t.needsUpdate=true; return HUM.tex[key]=t; }
function humBodyMat(o){ const k=humKey(o); return HUM.mat[k]||(HUM.mat[k]=new THREE.MeshLambertMaterial({map:paintHuman(o)})); }
function humHairMat(o,mat){ const old=(o.age||0)>1, k=mat+'|'+o.hair+'|'+old; if(HUM.hairMat[k]) return HUM.hairMat[k];
  const c=new THREE.Color(o.hair??0x2a1d14); if(old) c.lerp(new THREE.Color(0x9a968e),.6); c.multiplyScalar(1.7);
  return HUM.hairMat[k]=new THREE.MeshLambertMaterial({map:HUM.hairTex[mat==='MI_Hair_2'?2:1],color:c}); }
// a group on a bone, placed at a rest-pose model point, axes = the model's axes in the rest pose (or a given basis)
function humAttach(H,bones,bone,p,basis=null){ const g=new THREE.Group(); const m=new THREE.Matrix4().makeTranslation(p[0],p[1],p[2]); if(basis) m.multiply(basis); m.premultiply(H.restInv[bone]); m.decompose(g.position,g.quaternion,g.scale); bones[bone].add(g); return g; }
const HUM_HAIR={m:{short:'hair_buzzed',messy:'hair_simpleparted',long:'hair_long',afro:'hair_buzzed'},f:{long:'hair_long',bun:'hair_buns',braid:'hair_buns',short:'hair_buzzed'}};
function humDummyArm(){ const a=new THREE.Object3D(); a.userData={elbow:new THREE.Object3D(),up:new THREE.Object3D(),fore:new THREE.Object3D(),hand:new THREE.Object3D(),shoulder:new THREE.Object3D()}; return a; }
function makeHuman(o){
  const sex=o.female?'f':'m', H=HUM[sex], L=H.L;
  const g=new THREE.Group(), u=g.userData; u.o=o; u.hum=true; u.female=!!o.female;
  const body=new THREE.Group(); g.add(body); u.body=body;
  const sc=SkeletonUtils.clone(H.scene); body.add(sc);
  const bones={}; let skin=null; sc.traverse(n=>{ if(n.isBone) bones[n.name]=n; if(n.isSkinnedMesh) skin=n; });
  skin.material=humBodyMat(o); skin.castShadow=true; u.skin=skin; u.bones=bones;
  // build + a little height spread
  const hgt=o.hgt??(.955+Math.random()*.07), bld=o.build||'avg';
  const w=(o.female?{avg:.97,thin:.93,big:1.06,muscle:1}:{avg:.95,thin:.9,big:1.08,muscle:1})[bld]||1, dz=(bld==='big'?1.12:w);
  body.scale.set(w*hgt*(o.wide||1),hgt,dz*hgt*(o.deep||o.wide||1)); if(o.headS) bones.Head.scale.setScalar(o.headS);
  // head pieces : eyes + hair are rigid on the Head bone ; the head group matches the old hats' head size
  const eyes=new THREE.Mesh(H.parts.eyes.g,HUM.eyeMat); bones.Head.add(eyes);
  const hairG=new THREE.Group(); bones.Head.add(hairG); u.hairG=hairG;
  const hs=HUM_HAIR[sex][o.hairStyle||'short'];
  if(hs&&H.parts[hs]&&o.hairStyle!=='bald'){ const hm=new THREE.Mesh(H.parts[hs].g,humHairMat(o,H.parts[hs].mat)); hm.castShadow=true; hm.userData.top=!/long|buns/.test(hs); hairG.add(hm); }
  if(!o.female&&(o.beard==='full'||o.beard==='long')&&H.parts.hair_beard){ const bm=new THREE.Mesh(H.parts.hair_beard.g,humHairMat(o,H.parts.hair_beard.mat)); if(o.beard==='long') bm.scale.set(1.05,1.25,1.08); bones.Head.add(bm); }
  const mn=L.hmin, mx=L.hmax;
  const head=humAttach(H,bones,'Head',[0,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2]); head.scale.set((mx[0]-mn[0])/2/.09,(mx[1]-mn[1])/2/.115,(mx[2]-mn[2])/2/.1); u.head=head;
  const hat=new THREE.Group(); head.add(hat); u.hat=hat;
  u.chest=humAttach(H,bones,'spine_03',[0,L.yNeck-.03,0]);
  u.pelv=humAttach(H,bones,'pelvis',[0,L.yHip,0]);
  const bag=new THREE.Group(); u.chest.add(bag); u.bag=bag;
  // weapon sockets : like the old hands (y up the forearm, z forward), origin at the wrist
  const bR=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,-1,0),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1));
  const bL=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,0,1));
  const hp=n=>new THREE.Vector3().setFromMatrixPosition(H.rest[n]).toArray();
  u.hands=[humAttach(H,bones,'hand_l',hp('hand_l'),bL),humAttach(H,bones,'hand_r',hp('hand_r'),bR)]; u.hands[1].rotateY(.6); u.hands[0].rotateY(-.6);
  u.arms=[humDummyArm(),humDummyArm()]; u.legs=[]; u.torso=new THREE.Object3D();
  // silhouettes the paint can't give : the tunic / dress hem, the rope belt, the guard's pauldrons
  const top=o.top||'tunic';
  if(top==='tunic'){ const h=part(CYL(.158,.205,.3,10,true),FM('sk|'+o.topC+'|'+(o.fab||'twill'),skirtTex(o.topC??0x6a5a44,o.fab||'twill',!!o.ragged),{alpha:!!o.ragged,side:THREE.DoubleSide}),0,-.105,0,u.pelv); h.scale.set(1.22,1,.92); u.hem=h; }
  if(top==='dress'||top==='robe'){ const h=part(CYL(.158,.33,.9,10,true),FM('skl|'+o.topC+'|'+(o.fab||'twill'),skirtTex(o.topC??0x6a5a44,o.fab||'twill',!!o.ragged),{alpha:!!o.ragged,side:THREE.DoubleSide}),0,-.42,0,u.pelv); h.scale.set(1.18,1,.95); u.hem=h; }
  if(o.bottom==='rags'){ const rope=part(G('rope',()=>new THREE.TorusGeometry(.15,.014,5,12)),MC(0x9a8458),0,.075,0,u.pelv); rope.rotation.x=Math.PI/2; rope.scale.set(1.2,.92,1);
    const kn=part(G('ropeEnd',()=>new THREE.CylinderGeometry(.01,.008,.14,4)),MC(0x9a8458),.05,.01,.135,u.pelv); kn.rotation.z=.25; }
  if(top==='armor'){ const pm=FM('mlimb|'+o.topC,metalLimbTex(o.topC)); for(const s of[-1,1]){ const sh=humAttach(H,bones,s>0?'upperarm_l':'upperarm_r',[s*(L.xSh+.035),L.yArm+.035,L.zArm]); const pd=part(G('pauldron',()=>new THREE.SphereGeometry(.1,7,4,0,Math.PI*2,0,Math.PI*.5)),pm,0,0,0,sh); pd.scale.set(1.15,.85,1.15); } }
  if(o.hat) buildHat(hat,o.hat,o.hatC,null,u);
  if(o.cloak!=null) addCloak(g,o.cloak,o.cloakTorn!==false);
  // animation : legs and upper body are separate layers, so a swing or a hit can play over walking
  const mxr=new THREE.AnimationMixer(sc); u.mixer=mxr;
  const ca=(n,once)=>{ const a=mxr.clipAction(HUM.clips[n]); if(once){ a.setLoop(THREE.LoopOnce); a.clampWhenFinished=true; } else a.time=Math.random()*a.getClip().duration; a.play(); a.enabled=false; a.setEffectiveWeight(0); return a; };
  u.act={iL:ca('Idle_Loop_lo'),wL:ca('Walk_Loop_lo'),jL:ca('Jog_Fwd_Loop_lo'),rL:ca('Sprint_Loop_lo'),
    iU:ca('Idle_Loop_up'),wU:ca('Walk_Loop_up'),jU:ca('Jog_Fwd_Loop_up'),rU:ca('Sprint_Loop_up'),
    hold:ca('Sword_Idle_up'),torch:ca('Idle_Torch_Loop_up'),talk:ca('Idle_Talking_Loop_up'),
    atk:ca(o.fist?'Punch_Jab_up':'Sword_Attack_up',1),hit:ca('Hit_Chest_up',1),roll:ca('Roll',1)};
  if(o.mortal&&HUM.clips.Death01) u.act.die=ca('Death01',1);
  if(o.hunch) u.hunch=o.hunch;
  Object.assign(u,{lw:[1,0,0,0],phase:Math.random()*6,swingT:0,hurtT:0,sx:1.12,sz:.66,rollW:0,atkW:0,hitW:0});
  animHuman(g,0,0,0);
  return g; }
// a death that plays once and stays down (goblins)
function humDie(g){ const u=g.userData; if(!u.act||!u.act.die) return; u.dieT=0; u.act.die.reset(); u.act.die.timeScale=1.15; }
function humRevive(g){ const u=g.userData; u.dieT=null; if(u.act&&u.act.die){ u.act.die.enabled=false; u.act.die.setEffectiveWeight(0); } }
// bend a bone forward around the model's own left axis (a goblin hunch), applied after the mixer
const _hq1=new THREE.Quaternion(), _hq2=new THREE.Quaternion(), _hv1=new THREE.Vector3();
function humBend(g,bone,ang){ if(!bone||!bone.parent) return; g.getWorldQuaternion(_hq1); _hv1.set(1,0,0).applyQuaternion(_hq1); bone.parent.getWorldQuaternion(_hq2); _hv1.applyQuaternion(_hq2.invert()).normalize(); bone.quaternion.premultiply(_hq1.setFromAxisAngle(_hv1,ang)); }
function humOnce(u,a,name,dur){ const A=u.act[a]; A.reset(); A.timeScale=A.getClip().duration/dur; u[name]=0; u[name+'D']=dur; }
function humEnv(t,d,fi,fo){ return t>=d?0:Math.min(1,t/fi,(d-t)/fo); }
function animHuman(g,speed,dt,t){
  const u=g.userData, A=u.act; let d=dt;
  if(u.swingT>0) u.swingT-=dt; if(u.hurtT>0) u.hurtT-=dt;
  if(u.lod){ u.acc=(u.acc||0)+dt; if(u.acc<.11) return; d=u.acc; u.acc=0; }
  if(u.dieT!=null){ u.dieT+=d; for(const k in A){ const w=k==='die'?1:0; A[k].enabled=w>0; A[k].setEffectiveWeight(w); } u.mixer.update(d); return; }
  // one-shots : the sword swing, a hit, the roll
  if(u.swingT>0&&(u.atkT==null||u.swingT>(u._sw||0)+.001)) humOnce(u,'atk','atkT',(u.swingD||.42)*1.55);
  u._sw=Math.max(0,u.swingT);
  if(u.hurtT>.2&&u.hitT==null) humOnce(u,'hit','hitT',.42);
  if(u.rollT>0&&u.rT==null) humOnce(u,'roll','rT',u.rollD||.5);
  if(u.rollT<=0&&u.rT!=null&&u.rT>(u.rollD||.5)) u.rT=null;
  let aw=0, hw=0, rw=0;
  if(u.atkT!=null){ u.atkT+=d; aw=humEnv(u.atkT,u.atkTD,.05,.16); if(u.atkT>=u.atkTD) u.atkT=null; }
  if(u.hitT!=null){ u.hitT+=d; hw=.75*humEnv(u.hitT,u.hitTD,.04,.18); if(u.hitT>=u.hitTD) u.hitT=null; }
  if(u.rT!=null){ u.rT+=d; rw=humEnv(u.rT,u.rTD,.04,.1); }
  // u.charge : the hero holds a charged hit. The punch clip is frozen near its start, the fist pulled back
  if(u.charge){ if(!u._ch){ u._ch=true; u.chW=0; A.atk.reset(); } A.atk.timeScale=0; A.atk.time=A.atk.getClip().duration*.14; u.chW=Math.min(1,u.chW+d*7); aw=u.chW; u.atkT=null; } else if(u._ch) u._ch=false;
  // locomotion blend + speed-matched playback
  // u.air : the hero is in a jump. There is no jump clip yet, so the flight part of the sprint stride (both feet off the ground, legs wide apart) is held, almost frozen
  if(u.air&&!u._air) A.rL.time=A.rU.time=A.rL.getClip().duration*.27; u._air=u.air;
  const s=u.air?HUM_V.run+1:speed; let w0=0,w1=0,w2=0,w3=0;
  if(s<.15) w0=1; else if(s<.6){ const k=(s-.15)/.45; w0=1-k; w1=k; } else if(s<2.3) w1=1; else if(s<HUM_V.jog){ const k=(s-2.3)/(HUM_V.jog-2.3); w1=1-k; w2=k; } else if(s<HUM_V.run){ const k=(s-HUM_V.jog)/(HUM_V.run-HUM_V.jog); w2=1-k; w3=k; } else w3=1;
  const lw=u.lw, kk=Math.min(1,d*(u.air?18:10)); lw[0]+=(w0-lw[0])*kk; lw[1]+=(w1-lw[1])*kk; lw[2]+=(w2-lw[2])*kk; lw[3]+=(w3-lw[3])*kk;
  const tsW=Math.min(1.7,Math.max(.6,s/HUM_V.walk)), tsJ=Math.min(1.5,Math.max(.75,s/HUM_V.jog)), tsR=u.air?.22:Math.min(1.4,Math.max(.8,s/HUM_V.run));
  const dirA=u.back?-1:1; // u.back : the hero backs away from a locked target, the same clips run backwards
  A.wL.timeScale=A.wU.timeScale=tsW*dirA; A.jL.timeScale=A.jU.timeScale=tsJ*dirA; A.rL.timeScale=A.rU.timeScale=tsR*dirA;
  const base=1-rw, ub=base*(1-aw)*(1-hw), mv=lw[1]+lw[2]+lw[3], hk=u.hold?.4:0;
  const set=(a,w)=>{ a.enabled=w>.002; a.setEffectiveWeight(w); };
  set(A.iL,lw[0]*base); set(A.wL,lw[1]*base); set(A.jL,lw[2]*base); set(A.rL,lw[3]*base);
  const idleU=lw[0]*ub;
  set(A.torch,u.guard?idleU:0); set(A.hold,(u.guard?0:u.hold?idleU:0)+mv*ub*hk); set(A.talk,!u.guard&&!u.hold&&u.talk?idleU:0); set(A.iU,!u.guard&&!u.hold&&!u.talk?idleU:0);
  set(A.wU,lw[1]*ub*(1-hk)); set(A.jU,lw[2]*ub*(1-hk)); set(A.rU,lw[3]*ub*(1-hk));
  set(A.atk,aw*base); set(A.hit,hw*base*(1-aw)); set(A.roll,rw);
  u.mixer.update(d);
  if(u.hunch){ humBend(g,u.bones.spine_02,u.hunch); humBend(g,u.bones.neck_01,-u.hunch*.6); }
  u.phase+=d*(2.2+s*1.45);
  const k=Math.min(1,s/3.2);
  if(u.cloak) u.cloak.rotation.x=lerp(u.cloak.rotation.x,.08+k*.42+Math.sin(t*2.1+u.phase)*.035,Math.min(1,d*6));
  if(u.hem) u.hem.rotation.x=Math.sin(u.phase*2)*k*.05;
}

// ----- 04_town.js
// ===================== 04 TOWN : the Low (shacks), the middle town (half-timbered), the chapel, the market, the castle
initMats();
{ const wt=windowTex(true); MAT.winLit=glowMat(0x201008,0xffffff,2.2,{map:wt,emissiveMap:wt}); }
// ---------- colliders (oriented boxes in a 16 m grid) + things you can use with E
const SOLIDS=[], SGRID={}, INTERACT=[];
function addSolid(x,z,w,d,ry=0,top=null){ const s={x,z,hw:w/2,hd:d/2,c:Math.cos(ry),s:Math.sin(ry),r:Math.hypot(w,d)/2,top:top??hAt(x,z)+(Math.hypot(w,d)>3?9:2.5),off:false}; SOLIDS.push(s); MAPSTATE.dirty=true; const r=s.r+1.2;
  for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++) for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++) (SGRID[i+','+j]=SGRID[i+','+j]||[]).push(s); return s; }
function collide(p,rad){ let hit=false; const b=SGRID[Math.floor(p.x/16)+','+Math.floor(p.z/16)]; if(!b) return false;
  for(const s of b){ if(s.off) continue; const dx=p.x-s.x, dz=p.z-s.z; if(dx*dx+dz*dz>(s.r+rad)**2) continue;
    const lx=dx*s.c-dz*s.s, lz=dx*s.s+dz*s.c; const cx=clamp(lx,-s.hw,s.hw), cz=clamp(lz,-s.hd,s.hd); const ox=lx-cx, oz=lz-cz, d=Math.hypot(ox,oz);
    if(d>=rad) continue; let nx,nz,pen;
    if(d>1e-4){ nx=ox/d; nz=oz/d; pen=rad-d; } else { const ex=s.hw-Math.abs(lx), ez=s.hd-Math.abs(lz); if(ex<ez){ nx=Math.sign(lx)||1; nz=0; pen=ex+rad; } else { nx=0; nz=Math.sign(lz)||1; pen=ez+rad; } }
    p.x+=(nx*s.c+nz*s.s)*pen; p.z+=(-nx*s.s+nz*s.c)*pen; hit=true; }
  return hit; }
// is a point inside a building (used to keep the camera out of walls)
function insideSolid(x,y,z){ const b=SGRID[Math.floor(x/16)+','+Math.floor(z/16)]; if(!b) return false; for(const s of b){ if(s.off||s.r<1.3||y>s.top) continue; const dx=x-s.x, dz=z-s.z, lx=dx*s.c-dz*s.s, lz=dx*s.s+dz*s.c; if(Math.abs(lx)<s.hw+.35&&Math.abs(lz)<s.hd+.35) return true; } return false; }
function solidAt(x,z,rad=.4){ const p={x,z}; return collide(p,rad); }   // (collide skips switched-off solids, so this does too)
// the off-switch (step 4) : a gate that opens, a rockfall that is cleared. An off solid stops nothing and leaves the minimap
function setSolid(s,on){ if(!s||s.off===!on) return s; s.off=!on; MAPSTATE.dirty=true; return s; }
function addInteract(o){ INTERACT.push(o); return o; }
function offRoad(x,z,clear){ for(let k=0;k<6;k++){ const n=roadNear(x,z); if(!n.r||n.d>n.r.w/2+clear) break; const dx=x-n.p.x, dz=z-n.p.z, l=Math.hypot(dx,dz)||1; x+=dx/l*(n.r.w/2+clear-n.d+.2); z+=dz/l*(n.r.w/2+clear-n.d+.2); } return [x,z]; }
// ---------- small reusable props
const FIRES=[], FLICKER=[], SMOKERS=[];
function lantern(fr,x,y,z,hang=true){ fr.box(.06,.06,.5,MAT.iron,x,y+.18,z-.25,0); fr.box(.26,.34,.26,MAT.iron,x,y-.12,z,0); fr.box(.2,.26,.2,MAT.lantern,x,y-.12,z,0,0,0,0,false); fr.cone(.2,.16,MAT.iron,x,y+.13,z,4);
  const w=fr.world(x,y-.12,z); lightSrc(w.x,w.y,w.z,0xff9a3a,22,1); return w; }
function lampPost(x,z,ry){ const y=hAt(x,z); const fr=new Frame(x,y,z,ry); fr.cyl(.08,.11,3.2,MAT.beam,0,1.6,0,6); fr.box(.08,.08,.9,MAT.beam,0,3.1,.4,0); lantern(fr,0,2.85,.82); addSolid(x,z,.3,.3); }
function barrel(fr,x,y,z,fire=false){ fr.cyl(.32,.3,.9,MAT.plankD,x,y+.45,z,9,1); for(const k of[.18,.72]) fr.cyl(.335,.335,.06,MAT.iron,x,y+k,z,9);
  if(fire){ fr.cyl(.26,.26,.05,MAT.ember,x,y+.86,z,8); const w=fr.world(x,y+1.1,z); FIRES.push({x:w.x,y:w.y,z:w.z,s:.6}); lightSrc(w.x,w.y+.3,w.z,0xff7a2a,30,2.2); } }
function crate(fr,x,y,z,s=.6,ry=0){ fr.box(s,s,s,MAT.plank,x,y+s/2,z,.8,0,ry,0); }
function sack(fr,x,y,z){ fr.geo(G('sack',()=>{ const g=new THREE.SphereGeometry(.3,6,5); g.scale(1,.75,.85); return g; }),FM('sackm',burlapTex(0x8a7450,false,'s')),x,y+.2,z); }
function fence(x0,z0,x1,z1){ const len=Math.hypot(x1-x0,z1-z0), n=Math.ceil(len/2.2), ry=Math.atan2(x1-x0,z1-z0);
  for(let i=0;i<=n;i++){ const x=lerp(x0,x1,i/n), z=lerp(z0,z1,i/n), y=hAt(x,z); new Frame(x,y,z,ry).box(.14,1.2,.14,MAT.plankD,0,.6,0,0,RS(-.06,.06),0,RS(-.06,.06)); }
  for(let i=0;i<n;i++){ const xa=lerp(x0,x1,i/n), za=lerp(z0,z1,i/n), xb=lerp(x0,x1,(i+1)/n), zb=lerp(z0,z1,(i+1)/n); const ya=hAt(xa,za), yb=hAt(xb,zb); const l=Math.hypot(xb-xa,zb-za);
    for(const h of[.45,.95]){ const fr=new Frame((xa+xb)/2,(ya+yb)/2,(za+zb)/2,ry); fr.box(.06,.12,l+.1,MAT.plank,0,h,0,1.5,-Math.atan2(yb-ya,l),0,0); } } }
// ---------- the half-timbered house
let TAVERN=null;
function buildHouse(h){
  if(KIT_OK) return buildKitHouse(h);
  const y0=hAt(h.x,h.z), fr=new Frame(h.x,y0,h.z,h.ry), w=h.w, d=h.d, rich=h.wealth>=2;
  const cottage=h.fl===1&&!rich, G1=3.0, FL=2.7;
  // ground floor : stone (or plaster for cottages)
  fr.box(w,G1+.6,d,cottage?MAT.plaster:(rich?MAT.stoneW:MAT.rubble),0,G1/2-.3,0,2.2);
  fr.box(w+.12,.35,d+.12,MAT.rubble,0,.05,0,2);
  let top=G1, ow=w, od=d;
  const floors=[]; if(cottage) floors.push({y:0,h:G1,w,d,ground:true});
  for(let f=1;f<h.fl;f++){ od=d+.7*Math.min(f,2); ow=w+(rich?.2:0); fr.box(ow,FL,od,rich?MAT.plaster:MAT.plasterD,0,top+FL/2,0,0);
    fr.box(ow+.1,.2,od+.1,MAT.beam,0,top+.1,0,0); // floor beam
    for(let i=-Math.floor(w/1.1)/2;i<=Math.floor(w/1.1)/2;i++) fr.box(.16,.16,.4,MAT.beam,i*1.1,top-.08,od/2-.15,0); // joist ends under the jetty
    floors.push({y:top,h:FL,w:ow,d:od}); top+=FL; }
  // window slots between the studs (timber floors)
  for(const F of floors){ const n=Math.max(2,Math.round(F.w/1.25)), cw=F.w/n; F.n=n; F.wins=[]; for(let i=1;i<n-1;i+=2) F.wins.push(-F.w/2+(i+.5)*cw); if(!F.wins.length) F.wins.push(0); F.ww=Math.min(.8,cw-.3); }
  // timber frame on plaster floors
  for(const F of floors){ const bt=.17, hw=F.w/2, hd=F.d/2;
    for(const sx of[-1,1]) for(const sz of[-1,1]) fr.box(bt,F.h,bt,MAT.beam,sx*(hw-bt/2+.04),F.y+F.h/2,sz*(hd-bt/2+.04),0);
    for(const sz of[-1,1]){ fr.box(F.w+.08,bt,bt,MAT.beam,0,F.y+F.h-bt/2,sz*(hd+.03),0); fr.box(F.w+.08,bt,bt,MAT.beam,0,F.y+bt/2+(F.ground?.5:0),sz*(hd+.03),0);
      const n=F.n; for(let i=1;i<n;i++){ const x=-hw+i*F.w/n; if(F.wins.some(wx=>Math.abs(wx-x)<F.ww/2+.12)) continue; fr.box(bt*.85,F.h-.2,bt*.8,MAT.beam,x,F.y+F.h/2,sz*(hd+.03),0); }
      // braces at both ends : the X / K look
      for(const sx of[-1,1]){ const L=Math.hypot(F.w/n,F.h-.4), an=Math.atan2(F.w/n,F.h-.4); fr.box(bt*.8,L,bt*.75,MAT.beam,sx*(hw-F.w/n/2),F.y+F.h/2,sz*(hd+.035),0,0,0,sx*an*(F.ground?1:-1)); } }
    for(const sx of[-1,1]){ fr.box(bt,bt,F.d+.08,MAT.beam,sx*(hw+.03),F.y+F.h-bt/2,0,0); fr.box(bt,bt,F.d+.08,MAT.beam,sx*(hw+.03),F.y+bt/2,0,0);
      fr.box(bt*.85,F.h-.2,bt*.8,MAT.beam,sx*(hw+.03),F.y+F.h/2,0,0); } }
  // windows : front + back on every level, sides on upper floors
  const lit=()=>rnd()<.72?MAT.winLit:MAT.winDark;
  const gw=[]; { const n=Math.max(1,Math.floor(w/2.3)); for(let i=0;i<n;i++) gw.push(-w/2+(i+.5)*w/n); }
  const levels=[cottage?{y:.95,h:.95,d,w,ground:true,wins:floors[0].wins,ww:Math.min(.62,floors[0].ww)}:{y:1.1,h:.9,d,w,ground:true,wins:gw,ww:.62}, ...floors.filter(F=>!F.ground).map(F=>({y:F.y+.85,h:1.15,d:F.d,w:F.w,wins:F.wins,ww:F.ww}))];
  for(const L of levels){
    for(const sz of[-1,1]) for(const x of L.wins){ if(L.ground&&sz>0&&Math.abs(x)<1.05) continue;
      const ww=L.ww; fr.box(ww+.2,L.h+.2,.12,MAT.beam,x,L.y+L.h/2,sz*(L.d/2+.04),0); fr.box(ww,L.h,.06,lit(),x,L.y+L.h/2,sz*(L.d/2+.08),0,0,0,0,false);
      if(L.ground) fr.box(ww+.35,.1,.25,MAT.plankD,x,L.y-.05,sz*(L.d/2+.15),0);
      if(!L.ground&&rnd()<.4) for(const s of[-1,1]) fr.box(.4,L.h+.1,.05,MAT.plankD,x+s*(ww/2+.22),L.y+L.h/2,sz*(L.d/2+.1),0,0,s*.4,0); }
    if(!L.ground) for(const sx of[-1,1]){ if(rnd()<.5) continue; const z=RS(-L.d/4,L.d/4); fr.box(.12,L.h+.2,.95,MAT.beam,sx*(L.w/2+.04),L.y+L.h/2,z,0); fr.box(.06,L.h,.75,lit(),sx*(L.w/2+.08),L.y+L.h/2,z,0,0,0,0,false); } }
  // door + step + lantern
  fr.box(1.25,2.35,.16,MAT.beam,0,1.17,d/2+.02,0); fr.box(1.0,2.15,.1,MAT.plankD,0,1.075,d/2+.1,1); fr.box(1.4,.22,.7,MAT.stone,0,.05,d/2+.38,1.5);
  for(let i=0;i<3;i++) fr.box(.9,.05,.04,MAT.iron,0,.45+i*.7,d/2+.16,0);
  lantern(fr,.95,2.55,d/2+.35);
  // roof
  const pitch=h.roof==='thatch'?.86:.95, rm=h.roof==='thatch'?MAT.thatch:h.roof==='slate'||h.wealth>=3?MAT.slate:(rnd()<.5?MAT.shingle:MAT.shingleR);
  const rise=gableRoof(fr,ow,od,top,pitch,rm,h.roof==='thatch'?.7:.45,h.roof==='thatch'?.4:.16);
  for(const sx of[-1,1]){ fr.geo(gableGeo(od,rise),rich?MAT.plaster:MAT.plasterD,sx*(ow/2),top,0,0,sx*Math.PI/2,0);
    fr.box(.17,.17,od,MAT.beam,sx*(ow/2+.04),top+.08,0,0); fr.box(.15,rise-.1,.15,MAT.beam,sx*(ow/2+.04),top+(rise-.1)/2,0,0);
    if(rnd()<.6){ fr.box(.1,.75,.6,MAT.beam,sx*(ow/2+.04),top+rise*.35,0,0); fr.box(.06,.6,.46,lit(),sx*(ow/2+.08),top+rise*.35,0,0,0,0,0,false); } }
  // chimney + smoke
  const cx=ow*.28*(rnd()<.5?-1:1), cz=-od*.12; fr.box(.75,rise+1.6,.75,MAT.stone,cx,top+(rise+1.6)/2-.2,cz,1); fr.box(.9,.18,.9,MAT.stone,cx,top+rise+1.4,cz,1);
  const sw=fr.world(cx,top+rise+1.55,cz); SMOKERS.push({x:sw.x,y:sw.y,z:sw.z,t:Math.random()*3});
  // rich : corner turret with a slate cone
  if(h.wealth>=3&&!h.chapel){ const tx=ow/2+.2, tz=od/2+.2, R=1.25, H=top+2; fr.cyl(R,R,H,MAT.stoneW,tx,H/2,tz,10,2); fr.cyl(R+.15,R+.15,.3,MAT.stone,tx,H,tz,10,2); fr.cone(R+.35,4.2,MAT.slate,tx,H+2.1,tz,10,1.5);
    fr.box(.36,.7,.05,MAT.winLit,tx,H-1.2,tz+R+.02,0,0,0,0,false); addSolid(fr.world(tx,0,tz).x,fr.world(tx,0,tz).z,R*2,R*2); }
  addSolid(h.x,h.z,w+.3,d+.3,h.ry,y0+top+rise);
  if(!TAVERN&&h.wealth===1&&Math.hypot(h.x-PLAZA.x,h.z-PLAZA.z)<34){ TAVERN=h; const s=sign('THE DROWNED LANTERN',2.4,.6,{bg:'#2a1a10',fg:'#e8c878'}); const p=fr.world(1.9,2.9,d/2+.75); s.position.copy(p); s.rotation.y=h.ry; scene.add(s);
    const ar=new Frame(h.x,y0,h.z,h.ry); ar.box(.06,.06,1.0,MAT.iron,1.9,3.35,d/2+.45,0); }
}
// ---------- the kit house : Quaternius modular pieces on their 2 m grid, stone ground floor, plaster + timber above, round-tile roof
const KGLASS={Window_Wide_Round:'Window_Wide_Round1',Window_Thin_Round:'Window_Thin_Round1',Window_Wide_Flat:'Window_Wide_Flat1'};
function buildKitHouse(h){
  const y0=hAt(h.x,h.z), fr=new Frame(h.x,y0,h.z,h.ry);
  const sn=(v,a,b)=>clamp(2*Math.round((v-.2)/2),a,b), ok=(a,b)=>!!KIT['Roof_RoundTiles_'+a+'x'+b];
  let W=sn(h.w,4,14), D=sn(h.d,4,8), gf=W<=8&&rnd()<.6; // gf : the gable faces the street
  if(gf&&!ok(W,D)) gf=false;
  if(!gf&&!ok(D,W)) D=6;
  const fl=Math.max(1,h.fl), FH=3, top=fl*FH, low=h.wealth<=1&&h.z>40;
  const st=h.wealth>=3?2:h.wealth===2?(rnd()<.6?2:0):(rnd()<.45?1:0), pl=h.wealth>=2?(rnd()<.55?0:2):(rnd()<.6?1:0);
  const over={MI_Plaster:KMAT.plaster[pl],MI_RoundTiles:KMAT.tiles[st]}, litP=low?.55:.75;
  fr.box(W+.7,1.8,D+.7,MAT.rubble,0,-.75,0,2); // stone plinth : hides the slope
  const doorI=Math.floor(W/4); let door=0;
  for(let f=0;f<fl;f++){ const y=f*FH, g=f===0, stone=g&&h.wealth<3, base=stone?'Wall_UnevenBrick_':'Wall_Plaster_';
    const wins=g?['Window_Wide_Round','Window_Thin_Round','Window_Wide_Flat','Straight']:['Window_Wide_Round','Window_Thin_Round','Window_Wide_Flat','WoodGrid','Straight','Window_Thin_Round'];
    const segs=[]; for(let i=0;i<W/2;i++){ segs.push([-W/2+1+2*i,D/2,0,'F',i]); segs.push([-W/2+1+2*i,-D/2,Math.PI,'B',i]); }
    for(let j=0;j<D/2;j++){ segs.push([W/2,-D/2+1+2*j,Math.PI/2,'S',j]); segs.push([-W/2,-D/2+1+2*j,-Math.PI/2,'S',j]); }
    for(const [x,z,ry,side,i] of segs){
      if(g&&side==='F'&&i===doorI){ kitPut(fr,base+'Door_Round',x,y,z,ry,over); kitPut(fr,'Door_1_Round',x-.53,y,z,ry,{MI_WindowGlass:pickS(KMAT.glassLit)}); door=x; continue; }
      let w=pickS(wins); if((side==='B'||side==='S')&&g&&rnd()<.5) w='Straight'; if(stone&&w==='WoodGrid') w='Straight';
      kitPut(fr,base+w,x,y,z,ry,over); if(KGLASS[w]) kitPut(fr,KGLASS[w],x,y,z,ry,{MI_WindowGlass:rnd()<litP?pickS(KMAT.glassLit):KMAT.glassDark},false); }
    const cor=stone?'Corner_Exterior_Brick':'Corner_Exterior_Wood';
    for(const [sx,sz,cr] of [[-1,1,0],[1,1,Math.PI/2],[1,-1,Math.PI],[-1,-1,-Math.PI/2]]) kitPut(fr,cor,sx*W/2,y,sz*D/2,cr,over); }
  // roof + gables + chimney
  let rise;
  if(gf){ rise=kitPut(fr,'Roof_RoundTiles_'+W+'x'+D,0,top,0,0,over); kitPut(fr,'Roof_Front_Brick'+W,0,top,D/2,0,over); kitPut(fr,'Roof_Front_Brick'+W,0,top,-D/2,Math.PI,over); }
  else { rise=kitPut(fr,'Roof_RoundTiles_'+D+'x'+W,0,top,0,Math.PI/2,over); kitPut(fr,'Roof_Front_Brick'+D,W/2,top,0,Math.PI/2,over); kitPut(fr,'Roof_Front_Brick'+D,-W/2,top,0,-Math.PI/2,over); }
  const cx=gf?-(W/2-1.1):W/4*(rnd()<.5?-1:1), cz=gf?-D/4:-(D/2-1.1), cy=top+rise*.25; kitPut(fr,'Prop_Chimney',cx,cy,cz,0,over);
  const sw=fr.world(cx,cy+3.1,cz); SMOKERS.push({x:sw.x,y:sw.y,z:sw.z,t:Math.random()*3});
  // a lantern by the door, a crate on the street side of poor houses
  const ls=door>=0?-1:1; lantern(fr,door+ls*.95,2.55,D/2+.38);
  if(h.wealth<=1&&rnd()<.5) kitPut(fr,'Prop_Crate',-ls*(W/2-.7),0,D/2+.8,RS(0,1.5),null);
  // the richest : a stone turret with a slate cone on a back corner
  if(h.wealth>=3){ const tx=W/2+.2, tz=-D/2-.2, R=1.25, H=top+2; fr.cyl(R,R,H,MAT.stoneW,tx,H/2,tz,10,2); fr.cyl(R+.15,R+.15,.3,MAT.stone,tx,H,tz,10,2); fr.cone(R+.35,4.2,MAT.slate,tx,H+2.1,tz,10,1.5);
    fr.box(.36,.7,.05,MAT.winLit,tx,H-1.2,tz+R+.02,0,0,0,0,false); const tw=fr.world(tx,0,tz); addSolid(tw.x,tw.z,R*2,R*2); }
  addSolid(h.x,h.z,W+.6,D+.6,h.ry,y0+top+rise);
  if(!TAVERN&&h.wealth===1&&Math.hypot(h.x-PLAZA.x,h.z-PLAZA.z)<34){ TAVERN=h; const sx=door+ls*2.1; const s=sign('THE DROWNED LANTERN',2.4,.6,{bg:'#2a1a10',fg:'#e8c878'}); s.position.copy(fr.world(sx,3.6,D/2+.75)); s.rotation.y=h.ry; scene.add(s);
    fr.box(.06,.06,1.0,MAT.iron,sx,4.05,D/2+.45,0); }
}
// ---------- the shacks of the Low : crooked planks, rusty tin, tarps, cables with bulbs, screens that still flicker
const SCREENS=[];
function screenTex(){ return canvasTex(128,96,(g,W,H)=>{ g.fillStyle='#061018'; g.fillRect(0,0,W,H); for(let i=0;i<1600;i++){ g.fillStyle=`rgba(120,200,255,${Math.random()*.35})`; g.fillRect(Math.random()*W,Math.random()*H,2,1); }
  g.fillStyle='#7ad8ff'; g.font='700 13px "Courier New",monospace'; g.textAlign='center'; g.fillText('THE KING',W/2,36); g.fillText('PROVIDES',W/2,52); g.fillStyle='#ff4a6a'; g.fillText('▲ OBEY ▲',W/2,74);
  for(let y=0;y<H;y+=3){ g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(0,y,W,1); } g.fillStyle='rgba(120,220,255,.25)'; g.fillRect(0,Math.random()*H,W,6); }); }
const SCREEN_MAT=new THREE.MeshBasicMaterial({map:screenTex(),color:new THREE.Color(1.6,1.8,2)});
function buildShack(s,i){
  const y0=hAt(s.x,s.z), fr=new Frame(s.x,y0,s.z,s.ry), w=s.w, d=s.d, H=RS(2.3,2.8), wm=rnd()<.5?MAT.plankG:MAT.plank;
  fr.box(w+.2,.3,d+.2,MAT.rubble,0,.05,0,1.5);
  for(const sz of[-1,1]) fr.box(w,H,.1,wm,0,H/2,sz*d/2,1.4,0,0,RS(-.03,.03));
  for(const sx of[-1,1]) fr.box(.1,H*(sx<0?1:.92),d,wm,sx*w/2,H*(sx<0?1:.92)/2,0,1.4,RS(-.03,.03),0,0);
  for(let k=0;k<3;k++) fr.box(RS(.5,1.2),RS(.3,.8),.04,rnd()<.5?MAT.metal:MAT.plankD,RS(-w/3,w/3),RS(.4,H-.4),(rnd()<.5?1:-1)*(d/2+.06),1); // patches
  // tin roof, one slope, sometimes a tarp on top
  const tilt=RS(.12,.22); fr.box(w+.7,.06,d+.7,MAT.metal,0,H+.12,0,1.2,tilt,0,RS(-.03,.03));
  if(rnd()<.45){ const c=pickS([0x3a4a6a,0x6a2a24,0x5a5a3a,0x2a4a4a]); fr.box(RS(1.2,w),.04,RS(1,d),SM({map:clothTex(c).map,roughness:1}),RS(-.4,.4),H+.2,RS(-.4,.4),0,tilt,RS(-.3,.3),0); }
  // door : a hanging cloth or planks
  fr.box(.9,1.9,.05,rnd()<.5?SM({map:clothTex(pickS([0x5a3a2a,0x3a3a4a,0x6a5a3a])).map,roughness:1}):MAT.dark,RS(-w/4,w/4),.95,d/2+.07,0);
  // a window : candle-lit or boarded
  const wx=w/2-.7; if(rnd()<.6){ fr.box(.55,.5,.05,MAT.winLit,wx,1.5,d/2+.07,0,0,0,0,false); fr.box(.7,.08,.12,MAT.plankD,wx,1.22,d/2+.1,0); }
  else { fr.box(.55,.5,.05,MAT.dark,wx,1.5,d/2+.07,0); for(const r of[-.5,.5]) fr.box(.75,.1,.05,MAT.plankD,wx,1.5,d/2+.11,0,0,0,r); }
  // stuff around
  if(rnd()<.6) crate(fr,-w/2-.45,0,RS(-d/3,d/3),RS(.45,.7),RS(0,1)); if(rnd()<.5) sack(fr,w/2+.4,0,d/2-.3); if(rnd()<.35) barrel(fr,-w/2+.2,0,d/2+.7);
  if(rnd()<.25){ const bx=RS(-w/4,w/4); fr.box(1.0,.7,.06,MAT.iron,bx,1.9,-(d/2+.05),0); const sc=new THREE.Mesh(new THREE.PlaneGeometry(.86,.58),SCREEN_MAT); sc.position.copy(fr.world(bx,1.9,-(d/2+.1))); sc.rotation.y=s.ry+Math.PI; sc.userData.ph=Math.random()*9; scene.add(sc); SCREENS.push(sc);
    const w2=fr.world(0,1.9,-(d/2+.4)); lightSrc(w2.x,w2.y,w2.z,0x4ab8ff,10,3); }
  addSolid(s.x,s.z,w+.25,d+.25,s.ry,y0+H+.4);
  return fr.world(0,H+.2,0);
}
// sagging cable with glowing bulbs between two points
function cable(a,b,bulbs=4){ const mid=V3((a.x+b.x)/2,(a.y+b.y)/2-RS(.6,1.2),(a.z+b.z)/2); const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
  sPush(new THREE.TubeGeometry(curve,10,.018,3),MC(0x111111),new THREE.Matrix4(),false);
  for(let i=1;i<=bulbs;i++){ const p=curve.getPoint(i/(bulbs+1)); const m=new THREE.Matrix4().makeTranslation(p.x,p.y-.12,p.z); sPush(G('bulb',()=>new THREE.SphereGeometry(.07,6,4)),MAT.bulb,m,false); sPush(G('bulbw',()=>new THREE.CylinderGeometry(.006,.006,.12,3)),MC(0x111111),new THREE.Matrix4().makeTranslation(p.x,p.y-.04,p.z),false); } }
// ---------- chapel with a spire and stained glass
function buildChapel(h){
  const y0=hAt(h.x,h.z), fr=new Frame(h.x,y0,h.z,h.ry), W=8.5, D=15, H=7.5;
  fr.box(W,H,D,MAT.stone,0,H/2,-.5,2.2); fr.box(W+.3,.5,D+.3,MAT.rubble,0,.1,-.5,2);
  gableRoof(fr.sub(0,0,-.5,Math.PI/2),D,W,H,1.05,MAT.slate,.4);
  for(const sz of[-1,1]) fr.geo(gableGeo(W,Math.tan(1.05)*W/2),MAT.stone,0,H,sz*(D/2)-.5+sz*.01,0,sz>0?0:Math.PI,0);
  for(const sx of[-1,1]) for(let i=0;i<4;i++){ const z=-D/2+2.2+i*3.3; fr.geo(archGeo(1.1,3.2),MAT.stained,sx*(W/2+.03),2.2,z-.5,0,sx*Math.PI/2,0,1,1,1,false); fr.box(.5,H+.5,.6,MAT.stone,sx*(W/2+.2),(H+.5)/2,z+1.15-.5,2); }
  // bell tower + spire at the front
  const T=3.6, TH=15; fr.box(T,TH,T,MAT.stoneW,0,TH/2,D/2+.6,2); fr.box(T+.4,.4,T+.4,MAT.stone,0,TH,D/2+.6,2);
  fr.geo(G('spire4',()=>{ const g=new THREE.ConeGeometry(T*.78,11,4,1,true); g.rotateY(Math.PI/4); return g; }),MAT.slate,0,TH+5.5,D/2+.6); fr.box(.08,1.4,.08,MAT.iron,0,TH+11.5,D/2+.6,0); fr.box(.7,.08,.08,MAT.iron,0,TH+11.7,D/2+.6,0);
  for(const [x,z,ry] of[[0,D/2+.6+T/2+.02,0],[T/2+.02,D/2+.6,Math.PI/2],[-T/2-.02,D/2+.6,-Math.PI/2]]) fr.geo(archGeo(1,2.2),MAT.winLit,x,TH-4,z,0,ry,0,1,1,1,false);
  fr.geo(archGeo(1.6,3),MAT.dark,0,0,D/2+.6+T/2+.03,0,0,0,1,1,1,false); fr.geo(G('rose',()=>new THREE.CircleGeometry(1,10)),MAT.stained,0,8,D/2+.6+T/2+.03,0,0,0,1,1,1,false);
  lantern(fr,1.4,2.8,D/2+.6+T/2+.3); lantern(fr,-1.4,2.8,D/2+.6+T/2+.3);
  addSolid(h.x,h.z,W+.6,D+.6,h.ry); const tw=fr.world(0,0,D/2+.6); addSolid(tw.x,tw.z,T+.4,T+.4,h.ry);
}
// ---------- market stalls
function stripeTex(a,b){ return canvasTex(128,64,(g,W,H)=>{ for(let x=0;x<W;x+=16){ g.fillStyle=(x/16)%2?hx(a):hx(b); g.fillRect(x,0,16,H); } folds(g,W,H,8,.25); speckle(g,W,H,400,.15,false,1.5); g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(0,H-5,W,5); }); }
function buildStall(x,z,ry,i){ [x,z]=offRoad(x,z,2.4); const y=hAt(x,z), fr=new Frame(x,y,z,ry);
  for(const sx of[-1,1]) for(const sz of[-1,1]) fr.box(.12,2.4,.12,MAT.beam,sx*1.3,1.2,sz*.8,0);
  fr.box(2.8,.12,1.4,MAT.plank,0,.95,.2,1); fr.box(2.8,.9,.06,MAT.plankD,0,.5,.88,1);
  const cl=[[0x7a2a24,0xd8ccb0],[0x2a3a5a,0xd8ccb0],[0x4a5a2a,0xc8b890],[0x6a4a10,0xd8ccb0],[0x3a2a4a,0xc8b890]][i%5];
  fr.box(3.1,.04,2.1,SM({map:stripeTex(cl[0],cl[1]),roughness:1}),0,2.5,.1,0,-.22,0,0);
  const goods=[[0xa82a1a,.11],[0x5a8a2a,.16],[0xc89a3a,.12],[0x6a3a6a,.1],[0xd8c8a0,.13]];
  for(let k=0;k<14;k++){ const [c,r]=goods[(i+k)%5]; fr.geo(G('fruit'+r,()=>new THREE.IcosahedronGeometry(r,0)),MC(c),RS(-1.2,1.2),1.06+r*.8,RS(-.3,.6)); }
  crate(fr,-1.8,0,.3,.55); sack(fr,1.8,0,.5); lantern(fr,1.25,2.2,.95);
  addSolid(x,z,3,1.9,ry); }
// ---------- your bench is in the cave now (section 20 removes the Rag Hut ; 6.1). It is only furniture : you sew at the machine (04e_cave.js),
// the workbench comes with the house (6.2). BENCH stays declared here, 04e_cave.js may move it before 08 runs.
let BENCH=caveAt(2.8,8), MANNEQUIN=null, SDF_WALL=null;
// a plain work bench so the sewing spot is visible until 04e_cave.js builds the real corner (04e : delete this call and build your own)
function buildCaveBench(){ const fr=new Frame(BENCH.x,BENCH.y,BENCH.z,CAVE.ry+Math.PI/2);
  fr.box(2.2,.1,.9,MAT.plank,0,.92,0,1); for(const sx of[-1,1]) for(const sz of[-1,1]) fr.box(.1,.9,.1,MAT.beam,sx*1,.45,sz*.35,0);
  for(const [x,c,fab] of [[-.6,0xcdbf9c,'cotton'],[-.2,0x7a2a24,'flannel']]) fr.geo(G('roll',()=>new THREE.CylinderGeometry(.1,.1,.7,7)),FM('rollm|'+c,fabTex(fab,c,true)),x,1.08,0,0,0,Math.PI/2);
  lantern(fr,.8,1.9,-.2,false); addSolid(BENCH.x,BENCH.z,1.2,2.4,CAVE.ry); }
// ---------- plaza : cobbles, well, banner pole, notice board
let POLE=null, POLE_FLAG=null, TOWN_SIGN=null, BANNERS=[];
function buildPlaza(){
  const y=hAt(PLAZA.x,PLAZA.z); const c=new THREE.Mesh(new THREE.CircleGeometry(PLAZA.r,28).rotateX(-Math.PI/2),wmat(cobbleTex(),PLAZA.r*2/2.2,PLAZA.r*2/2.2,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})); c.position.set(PLAZA.x,y+.06,PLAZA.z); c.receiveShadow=true; scene.add(c);
  let [wx,wz]=offRoad(PLAZA.x-7,PLAZA.z+2,2.5); const wy=hAt(wx,wz), fr=new Frame(wx,wy,wz,0);
  fr.cyl(1.3,1.4,1.0,MAT.stone,0,.5,0,12,1.5); fr.cyl(1.0,1.0,.06,SM({color:0x0a1a30,emissive:new THREE.Color(0x1a4a8a),emissiveIntensity:.6}),0,.85,0,12);
  for(const sx of[-1,1]) fr.box(.16,2.6,.16,MAT.beam,sx*1.05,1.3,0,0); gableRoof(fr,2.6,2.0,2.6,.7,MAT.shingle,.15); fr.box(.1,.1,2.3,MAT.beam,0,2.2,0,0,0,Math.PI/2,0);
  addSolid(wx,wz,2.8,2.8); addInteract({pos:V3(wx,wy,wz),r:2.4,label:()=>'Look into the well',act:()=>say('Well',['The water glows blue down there. Nobody in the Low knows why.','Somebody carved "SDF?" on the stone. Not you. Interesting.'])});
  let [px,pz]=offRoad(PLAZA.x+7,PLAZA.z-2,2); const py=hAt(px,pz); POLE=V3(px,py,pz);
  const pf=new Frame(px,py,pz,0); pf.cyl(.12,.16,9,MAT.beam,0,4.5,0,7); pf.cyl(.5,.7,.6,MAT.stone,0,.3,0,8); addSolid(px,pz,1.2,1.2);
  POLE_FLAG=new THREE.Mesh(new THREE.PlaneGeometry(1.6,2.8,8,1),new THREE.MeshLambertMaterial({map:bannerTex(false).map,side:THREE.DoubleSide,alphaTest:.5})); POLE_FLAG.position.set(px+.82,py+7.4,pz); scene.add(POLE_FLAG); POLE_FLAG.userData.base=POLE_FLAG.geometry.attributes.position.array.slice();
  let [nx,nz]=offRoad(PLAZA.x+10,PLAZA.z+8,2); const nf=new Frame(nx,hAt(nx,nz),nz,-.8); for(const sx of[-1,1]) nf.box(.14,2.3,.14,MAT.beam,sx*.9,1.15,0,0); nf.box(2.1,1.3,.08,MAT.plank,0,1.55,0,1);
  const note=sign('BY ORDER OF THE KING : NO GATHERING',1.8,.5,{bg:'#d8ccb0',fg:'#3a2a1a',wood:false}); note.position.copy(nf.world(0,1.6,.06)); note.rotation.y=-.8; scene.add(note);
  // the town sign at the bottom of the King's Road
  let [sx,sz]=offRoad(12,114,1.2); const sy=hAt(sx,sz), sf=new Frame(sx,sy,sz,-.3); for(const k of[-1,1]) sf.box(.2,2.8,.2,MAT.beam,k*1.5,1.4,0,0);
  TOWN_SIGN=sign(TOWN.toUpperCase(),3.2,.9,{bg:'#2a1a10',fg:'#e8d8b0'}); TOWN_SIGN.position.copy(sf.world(0,2.2,.12)); TOWN_SIGN.rotation.y=-.3; scene.add(TOWN_SIGN); addSolid(sx,sz,3.4,.5,-.3);
  const back=TOWN_SIGN.clone(); back.position.copy(sf.world(0,2.2,-.12)); back.rotation.y=-.3+Math.PI; scene.add(back); TOWN_SIGN.userData.back=back;
}
// ---------- the castle on the hill
let GATE=null, GATE_FIELD=null;
function buildCastle(){
  const C=CASTLE, y0=43.5, fr=new Frame(C.x,y0,C.z,0), W=C.w, D=C.d, WH=13, T=3;
  const merlons=(x0,z0,x1,z1,y)=>{ const len=Math.hypot(x1-x0,z1-z0), n=Math.floor(len/2), ry=Math.atan2(x1-x0,z1-z0); for(let i=0;i<n;i++){ const t=(i+.5)/n; fr.box(.9,1.3,.9,MAT.stone,lerp(x0,x1,t),y+.65,lerp(z0,z1,t),1.5,0,ry,0); } };
  // curtain walls (front wall has the gate)
  const walls=[[-W/2,-D/2,W/2,-D/2],[-W/2,D/2,-5,D/2],[5,D/2,W/2,D/2],[-W/2,-D/2,-W/2,D/2],[W/2,-D/2,W/2,D/2]];
  for(const [x0,z0,x1,z1] of walls){ const len=Math.hypot(x1-x0,z1-z0), ry=Math.atan2(x1-x0,z1-z0), mx=(x0+x1)/2, mz=(z0+z1)/2;
    fr.box(T,WH+4,len,MAT.stone,mx,(WH-4)/2,mz,2.5,0,ry,0); fr.box(T+.8,.6,len,MAT.stone,mx,WH,mz,2,0,ry,0);
    const nx=Math.cos(ry), nz=-Math.sin(ry); for(const s of[-1,1]) merlons(x0+nx*s*(T/2+.2),z0+nz*s*(T/2+.2),x1+nx*s*(T/2+.2),z1+nz*s*(T/2+.2),WH+.3);
    const wp=fr.world(mx,0,mz); addSolid(wp.x,wp.z,ry===0||Math.abs(ry-Math.PI)<.1?T:len,ry===0||Math.abs(ry-Math.PI)<.1?len:T,0); }
  const tower=(x,z,R,H,cone=1)=>{ fr.cyl(R,R*1.06,H+4,MAT.stone,x,(H-4)/2,z,12,2.5); fr.cyl(R+.5,R+.3,1.4,MAT.stone,x,H+.7,z,12,2);
    fr.cone(R+.9,R*2.6*cone,MAT.slate,x,H+1.4+R*1.3*cone,z,12,1.5); fr.box(.1,2,.1,MAT.iron,x,H+1.4+R*2.6*cone+.8,z,0);
    for(let k=0;k<4;k++){ const a=k/4*Math.PI*2+.4, yy=H*(.35+.18*k); fr.box(.35,.9,.1,rnd()<.75?MAT.winLit:MAT.winDark,x+Math.sin(a)*(R+.02),yy,z+Math.cos(a)*(R+.02),0,0,a,0,false); }
    const wp=fr.world(x,0,z); addSolid(wp.x,wp.z,R*2,R*2); };
  for(const sx of[-1,1]) for(const sz of[-1,1]) tower(sx*W/2,sz*D/2,5.5,22);
  for(const sx of[-1,1]) tower(sx*W/2,0,4,17,1.1);
  // gatehouse
  for(const sx of[-1,1]) tower(sx*7,D/2+1,3.8,19,1.2);
  fr.box(10,6,4,MAT.stone,0,WH+1,D/2+1,2); merlons(-5,D/2+3,5,D/2+3,WH+4);
  fr.geo(archGeo(6,9),MAT.dark,0,0,D/2+3.02,0,0,0,1,1,1,false);
  for(let i=-2;i<=2;i++) fr.box(.14,8.6,.14,MAT.iron,i*1.2,4.3,D/2+2.6,0); for(let j=1;j<4;j++) fr.box(6,.14,.14,MAT.iron,0,j*2.2,D/2+2.6,0);
  GATE_FIELD=new THREE.Mesh(archGeo(5.8,8.8),new THREE.MeshBasicMaterial({color:new THREE.Color(0x2a9aff).multiplyScalar(1.4),transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  GATE_FIELD.position.copy(fr.world(0,0,D/2+2.9)); scene.add(GATE_FIELD);
  GATE=fr.world(0,0,D/2+3); addSolid(GATE.x,GATE.z+.4,6,1.2);
  for(const sx of[-1,1]){ const p=fr.world(sx*4,5,D/2+3.4); fr.box(.12,.7,.12,MAT.iron,sx*4,5,D/2+3.3,0); fr.cone(.2,.5,MAT.ember,sx*4,5.5,D/2+3.4,6); FIRES.push({x:p.x,y:p.y+.9,z:p.z,s:.5}); lightSrc(p.x,p.y+1,p.z,0xff8a2a,60,2); }
  // banners of the old lord on the front wall
  for(const sx of[-1,1]) for(const k of[0,1]){ const b=new THREE.Mesh(new THREE.PlaneGeometry(2.4,6),new THREE.MeshLambertMaterial({map:bannerTex(false).map,alphaTest:.5,side:THREE.DoubleSide})); b.position.copy(fr.world(sx*(13+k*14),WH-3.6,D/2+1.6)); scene.add(b); BANNERS.push(b); }
  // the keep + great tower + spires
  const KW=26, KD=18, KH=20, kz=-6; fr.box(KW,KH,KD,MAT.stoneW,0,KH/2,kz,2.5); gableRoof(fr.sub(0,0,kz),KW,KD,KH,1.0,MAT.slate,.5);
  for(const sx of[-1,1]) fr.geo(gableGeo(KD,Math.tan(1.0)*KD/2),MAT.stoneW,sx*KW/2,KH,kz,0,sx*Math.PI/2,0);
  for(let i=0;i<6;i++) for(let j=0;j<2;j++){ const x=-KW/2+2.5+i*4.2; fr.geo(archGeo(1.3,3.2),rnd()<.8?MAT.winLit:MAT.winDark,x,6+j*7,kz+KD/2+.03,0,0,0,1,1,1,false); fr.geo(archGeo(1.3,3.2),rnd()<.7?MAT.winLit:MAT.winDark,x,6+j*7,kz-KD/2-.03,0,Math.PI,0,1,1,1,false); }
  fr.geo(G('rose2',()=>new THREE.CircleGeometry(2.2,12)),MAT.stained,0,KH-1,kz+KD/2+.05,0,0,0,1,1,1,false);
  const gt=(x,z,R,H,c)=>{ fr.cyl(R,R,H,MAT.stoneW,x,H/2,z,12,2.5); fr.cyl(R+.4,R+.4,1,MAT.stone,x,H,z,12,2); fr.cone(R+.7,c,MAT.slate,x,H+c/2+.5,z,12,1.5);
    for(let k=0;k<8;k++){ const a=k/8*Math.PI*2, yy=8+(k%4)*7; fr.box(.4,1.2,.1,rnd()<.7?MAT.winLit:MAT.winDark,x+Math.sin(a)*(R+.02),yy,z+Math.cos(a)*(R+.02),0,0,a,0,false); } };
  gt(9,kz-8,6,40,22); gt(-KW/2+1,kz+KD/2-1,2.2,30,12); gt(KW/2-1,kz+KD/2-1,2.2,30,12); gt(-9,kz-9,3,32,14);
  const kp=fr.world(0,0,kz); addSolid(kp.x,kp.z,KW,KD);
  // courtyard cobbles
  const cy=new THREE.Mesh(new THREE.PlaneGeometry(W-4,D-4).rotateX(-Math.PI/2),wmat(cobbleTex(),(W-4)/2.4,(D-4)/2.4)); cy.position.set(C.x,y0+.05,C.z); cy.receiveShadow=true; scene.add(cy);
}
// ---------- run the builders
SHACKS.forEach(buildShack);
{ // cables with bulbs between neighbouring shacks
  const tops=SHACKS.map(s=>({s,p:V3(s.x,hAt(s.x,s.z)+RS(2.6,3),s.z)})); let n=0;
  for(let i=0;i<tops.length&&n<26;i++){ let best=null,bd=1e9; for(let j=0;j<tops.length;j++){ if(j===i) continue; const d=dxz(tops[i].p,tops[j].p); if(d>7&&d<16&&d<bd){ bd=d; best=tops[j]; } } if(best&&rnd()<.7){ cable(tops[i].p,best.p,Math.round(bd/3)); n++; } }
  // fire barrels in the Low
  for(let i=0;i<9;i++){ for(let t=0;t<20;t++){ const x=RS(-55,55), z=RS(78,110); if(solidAt(x,z,1.2)) continue; const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+1) continue; if(hAt(x,z)<1.2) continue; barrel(new Frame(x,hAt(x,z),z,0),0,0,0,true); addSolid(x,z,.7,.7); break; } }
}
HOUSES.forEach(h=>h.chapel?buildChapel(h):buildHouse(h));
STALLS.forEach((s,i)=>buildStall(s.x,s.z,s.ry,i));
buildCaveBench(); buildPlaza(); buildCastle();
{ // lantern posts along the King's Road (from the market up)
  const M=MAIN.pts; let side=1; for(let i=10;i<M.length-4;i+=11){ const p=M[i], q=M[i+1]; if(p.z>70) continue; const tx=q.x-p.x, tz=q.z-p.z, tl=Math.hypot(tx,tz); const nx=-tz/tl, nz=tx/tl; side=-side;
    const x=p.x+nx*side*(MAIN.w/2+.9), z=p.z+nz*side*(MAIN.w/2+.9); if(solidAt(x,z,.6)) continue; lampPost(x,z,Math.atan2(-nx*side,-nz*side)); } }
// fences around the crop field
const FIELD={x0:34,x1:78,z0:6,z1:52};
fence(FIELD.x0,FIELD.z0,FIELD.x1,FIELD.z0); fence(FIELD.x1,FIELD.z0,FIELD.x1,FIELD.z1); fence(FIELD.x0,FIELD.z1,FIELD.x1-14,FIELD.z1);

// ----- 04b_nature.js
// ===================== 04b NATURE : Blackwood (purple forest), pines, dead trees, rocks, glowing mushrooms, wheat, mountains, glade, ruins, pier
// (BLACKWOOD and GLADE moved to 01e_map.js : Blackwood is past Hobb Garrow's barrier now, step 4)
function jitter(g,a){ const p=g.attributes.position, m=new Map(); for(let i=0;i<p.count;i++){ const k=p.getX(i).toFixed(3)+p.getY(i).toFixed(3)+p.getZ(i).toFixed(3); if(!m.has(k)) m.set(k,[(Math.random()-.5)*a,(Math.random()-.5)*a,(Math.random()-.5)*a]); const j=m.get(k); p.setXYZ(i,p.getX(i)+j[0],p.getY(i)+j[1],p.getZ(i)+j[2]); } g.computeVertexNormals(); return g; }
// trunk : a stacked cylinder bent by a function of height, tapering
function trunkGeo(h,r0,r1,bend,seg=6){ const g=new THREE.CylinderGeometry(r1,r0,h,seg,8); g.translate(0,h/2,0); const p=g.attributes.position;
  for(let i=0;i<p.count;i++){ const y=p.getY(i), t=y/h; const [bx,bz]=bend(t); p.setX(i,p.getX(i)+bx); p.setZ(i,p.getZ(i)+bz); } g.computeVertexNormals(); return g; }
function branch(len,r,ax,ay,ox,oy,oz){ const g=new THREE.CylinderGeometry(r*.5,r,len,5,1); g.translate(0,len/2,0); g.rotateZ(ax); g.rotateY(ay); g.translate(ox,oy,oz); return g; }
function clump(r,x,y,z,sy=.8){ const g=new THREE.IcosahedronGeometry(r,1); jitter(g,r*.35); g.scale(1,sy,1); g.translate(x,y,z); return g; }
function treeVariant(type,i){
  const tr=[], lv=[];
  if(type==='twisted'){ const h=RS(7,12), ph=RS(0,6), amp=RS(.6,1.6); const bend=t=>[Math.sin(t*3.2+ph)*amp*t,Math.cos(t*2.6+ph)*amp*t*.8];
    tr.push(trunkGeo(h,RS(.32,.48),.1,bend)); const top=bend(1);
    for(let k=0;k<RS(3,5);k++){ const t=RS(.45,.85), [bx,bz]=bend(t), a=RS(0,6.28), l=RS(2,3.6); tr.push(branch(l,.11,RS(.7,1.2),a,bx,h*t,bz)); const ex=bx+Math.sin(a)*Math.sin(1)*l*.85, ez=bz+Math.cos(a)*Math.sin(1)*l*.85;
      lv.push(clump(RS(1.3,2.1),ex,h*t+l*.55,ez,.7)); }
    lv.push(clump(RS(1.8,2.6),top[0],h+.4,top[1],.75)); lv.push(clump(RS(1.2,1.8),top[0]+RS(-1,1),h-.6,top[1]+RS(-1,1),.7)); }
  else if(type==='oak'){ const h=RS(4.5,6.5); tr.push(trunkGeo(h,RS(.32,.42),.2,t=>[Math.sin(t*2+i)*.3*t,0]));
    for(let k=0;k<3;k++) tr.push(branch(RS(1.5,2.4),.14,RS(.6,1),k*2.1+RS(0,1),0,h*.7,0));
    for(let k=0;k<6;k++){ const a=k/6*6.28+RS(0,.6), rr=RS(1,2); lv.push(clump(RS(1.4,2.1),Math.sin(a)*rr,h+RS(-.3,1.4),Math.cos(a)*rr,.75)); } lv.push(clump(2.2,0,h+1.6,0,.8)); }
  else if(type==='pine'){ const h=RS(9,15); tr.push(trunkGeo(h*.4,.3,.18,()=>[0,0]));
    for(let k=0;k<4;k++){ const t=k/4, r=lerp(2.6,.9,t)*RS(.85,1.1), ch=lerp(4.2,2.6,t); const g=new THREE.ConeGeometry(r,ch,7,1); jitter(g,.25); g.translate(0,h*.25+t*h*.62+ch/2,0); lv.push(g); } }
  else { const h=RS(4,7), ph=RS(0,6); const bend=t=>[Math.sin(t*2.5+ph)*.7*t,Math.cos(t*2+ph)*.5*t]; tr.push(trunkGeo(h,.28,.06,bend));
    for(let k=0;k<5;k++){ const t=RS(.35,.9), [bx,bz]=bend(t); tr.push(branch(RS(1,2.4),.07,RS(.5,1.3),RS(0,6.28),bx,h*t,bz)); } }
  return {trunk:mergeGeometries(tr.map(g=>g.index?g.toNonIndexed():g)), leaves:lv.length?mergeGeometries(lv.map(g=>{ const n=g.index?g.toNonIndexed():g; n.deleteAttribute('uv'); n.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count*2).map((_,j)=>Math.random()),2)); return n; })):null};
}
const BARK=wmat(barkTex(),1,2);
const LEAF={twisted:new THREE.MeshLambertMaterial({map:leafTex('dark').map,flatShading:true}), oak:new THREE.MeshLambertMaterial({map:leafTex('green').map,flatShading:true}), pine:new THREE.MeshLambertMaterial({map:leafTex('green').map,flatShading:true})};
const TREES=[]; // {x,z,r} for collisions
function plantForest(type,spots,variants=4,tint){
  // one instanced mesh per variant ; a forest wider than 300 m (Blackwood) is also cut into 192 m cells, so far groves are culled (farCull)
  const V=[...Array(variants)].map((_,i)=>treeVariant(type,i)); const per=new Map();
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const s of spots){ x0=Math.min(x0,s.x); x1=Math.max(x1,s.x); z0=Math.min(z0,s.z); z1=Math.max(z1,s.z); } const C=Math.max(x1-x0,z1-z0)>300?192:1e9;
  spots.forEach((s,i)=>{ const key=(i%variants)+'|'+Math.floor(s.x/C)+'|'+Math.floor(s.z/C); let l=per.get(key); if(!l) per.set(key,l=[]); l.push(s); });
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color();
  per.forEach((list,key)=>{ const v=V[+key.split('|')[0]]; if(!list.length) return;
    const it=new THREE.InstancedMesh(v.trunk,BARK,list.length); it.castShadow=true; it.receiveShadow=true;
    const il=v.leaves?new THREE.InstancedMesh(v.leaves,LEAF[type],list.length):null; if(il){ il.castShadow=true; il.receiveShadow=true; }
    list.forEach((s,j)=>{ e.set(0,s.ry,0); q.setFromEuler(e); m4.compose(V3(s.x,hAt(s.x,s.z)-.3,s.z),q,V3(s.s,s.s*RS(.9,1.15),s.s)); it.setMatrixAt(j,m4); if(il){ il.setMatrixAt(j,m4); tint(c); il.setColorAt(j,c); } TREES.push({x:s.x,z:s.z}); addSolid(s.x,s.z,.7*s.s,.7*s.s); });
    scene.add(it); farCull(it); if(il){ scene.add(il); farCull(il); } }); }
function freeGround(x,z,clear=1.5,padM=1.5){ if(hAt(x,z)<1.8) return false; const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+clear) return false;
  for(const p of padsAt(x,z)) if(inPad(p,x,z,p.margin+padM)) return false; if(solidAt(x,z,clear)) return false; return true; }
function scatter(n,box,test,minD=0){ const out=[]; for(let t=0;t<n*8&&out.length<n;t++){ const x=RS(box.x0,box.x1), z=RS(box.z0,box.z1); if(!test(x,z)) continue; if(minD&&out.some(o=>(o.x-x)**2+(o.z-z)**2<minD*minD)) continue; out.push({x,z,ry:RS(0,6.28),s:RS(.8,1.25)}); } return out; }
// Blackwood : purple and teal canopies
// (step 4 : the box is 5x bigger, past the barrier ; a denser band stands along the bank as the "wall of Blackwood", 00.8 item 2)
const BW_OK=(x,z)=>freeGround(x,z,2.2)&&Math.hypot(x-GLADE.x,z-GLADE.z)>GLADE.r+2&&Math.hypot(x-GCAMP.x,z-GCAMP.z)>18&&Math.hypot(x-THORNHOLLOW.x,z-THORNHOLLOW.z)>14&&Math.hypot(x-WOODHUT.x,z-WOODHUT.z)>11;
plantForest('twisted',[...scatter(1150,BLACKWOOD,BW_OK,3.6),...scatter(170,{x0:BLACKWOOD.x0,x1:BLACKWOOD.x1,z0:RIDGE_Z-26,z1:RIDGE_Z-5},(x,z)=>BW_OK(x,z)&&Math.abs(x-BARRIER.x-3)>14,2.6)],6,c=>c.setHSL(pickS([.72,.76,.8,.52,.55,.68]),RS(.25,.5),RS(.42,.62)));
// town trees : a few dark oaks between the houses
plantForest('oak',scatter(46,{x0:-80,x1:80,z0:-125,z1:72},(x,z)=>freeGround(x,z,2.4,2.5)&&!(x>FIELD.x0-3&&x<FIELD.x1+3&&z>FIELD.z0-3&&z<FIELD.z1+3),9),4,c=>c.setHSL(RS(.22,.32),RS(.25,.4),RS(.4,.55)));
// pines on the hills + the moor + dead trees
plantForest('pine',scatter(380,{x0:-200,x1:200,z0:-228,z1:30},(x,z)=>freeGround(x,z,2)&&hollowK(x,z)<.1&&Math.hypot(x-IRONROOT.x,z-IRONROOT.z)>42&&(z<-128||x>92||x<-150)&&Math.hypot(x-CASTLE.x,z-CASTLE.z)>70&&glimK(x,z)<.2,4),5,c=>c.setHSL(RS(.38,.5),RS(.2,.35),RS(.32,.45)));
plantForest('dead',scatter(46,{x0:90,x1:190,z0:-120,z1:10},(x,z)=>freeGround(x,z,2.5),7),4,c=>c);
// rocks
{ const RG=[0,1,2].map(()=>{ const g=new THREE.DodecahedronGeometry(1,0); jitter(g,.35); return g; }); const rm=new THREE.MeshLambertMaterial({map:mossTex().map,flatShading:true});
  const spots=scatter(170,{x0:-205,x1:205,z0:-225,z1:118},(x,z)=>freeGround(x,z,1.8)&&hollowK(x,z)<.2&&Math.hypot(x-IRONROOT.x,z-IRONROOT.z)>38&&!(Math.abs(x)<60&&z>-130&&z<70)); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  RG.forEach((g,k)=>{ const list=spots.filter((_,i)=>i%3===k); const im=new THREE.InstancedMesh(g,rm,list.length); list.forEach((s,j)=>{ const sc=RS(.5,2.4); e.set(RS(0,3),RS(0,6),RS(0,3)); q.setFromEuler(e); m4.compose(V3(s.x,hAt(s.x,s.z)-sc*.25,s.z),q,V3(sc,sc*RS(.6,1),sc*RS(.8,1.2))); im.setMatrixAt(j,m4); if(sc>1.2) addSolid(s.x,s.z,sc*1.4,sc*1.4); }); im.castShadow=im.receiveShadow=true; scene.add(im); }); }
// glowing mushrooms in Blackwood
const SHROOM_MAT=new THREE.MeshLambertMaterial({color:0x2a1040,emissive:new THREE.Color(0x8a4aff),emissiveIntensity:2.4});
const SHROOM_MAT2=new THREE.MeshLambertMaterial({color:0x0a2a30,emissive:new THREE.Color(0x3ae0ff),emissiveIntensity:2.4});
{ const cap=new THREE.SphereGeometry(.16,7,4,0,Math.PI*2,0,Math.PI/2); cap.scale(1,.7,1); const stem=new THREE.CylinderGeometry(.04,.055,.25,5); stem.translate(0,-.12,0);
  const capG=mergeGeometries([cap.toNonIndexed(),stem.toNonIndexed()]);
  const spots=scatter(260,BLACKWOOD,(x,z)=>freeGround(x,z,1,0)); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  for(const [k,mat] of [[0,SHROOM_MAT],[1,SHROOM_MAT2]]){ const list=[]; spots.forEach((s,i)=>{ if(i%2!==k) return; for(let n=0;n<RS(3,7);n++) list.push({x:s.x+RS(-.8,.8),z:s.z+RS(-.8,.8),s:RS(.6,1.8)}); });
    const im=new THREE.InstancedMesh(capG,mat,list.length); list.forEach((s,j)=>{ e.set(RS(-.2,.2),RS(0,6),RS(-.2,.2)); q.setFromEuler(e); m4.compose(V3(s.x,hAt(s.x,s.z)+.25*s.s,s.z),q,V3(s.s,s.s,s.s)); im.setMatrixAt(j,m4); }); scene.add(im); }
  spots.filter((_,i)=>i%9===0).forEach((s,i)=>lightSrc(s.x,hAt(s.x,s.z)+.8,s.z,i%2?0x3ae0ff:0x9a5aff,10,.4)); }
// wheat field : instanced golden clumps
{ const tex=canvasTex(64,64,(g,W,H)=>{ g.clearRect(0,0,W,H); for(let i=0;i<14;i++){ const x=4+Math.random()*(W-8), h=H*(.6+Math.random()*.4); g.strokeStyle=pick(['#a8842a','#c8a040','#8a6a20']); g.lineWidth=1.4; g.beginPath(); g.moveTo(x,H); g.lineTo(x+(Math.random()-.5)*6,H-h); g.stroke();
    g.fillStyle=pick(['#e8c060','#d8a840','#f0d080']); g.beginPath(); g.ellipse(x+(Math.random()-.5)*6,H-h+5,2.2,6,0,0,7); g.fill(); } });
  const q1=new THREE.PlaneGeometry(1.2,1.25); q1.translate(0,.62,0); const q2=q1.clone(); q2.rotateY(Math.PI/2); const geo=mergeGeometries([q1,q2]);
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.4,side:THREE.DoubleSide}); mat.onBeforeCompile=s=>{ s.uniforms.uT=GRASS_U; s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17; transformed.x+=sin(uT*1.3+ph)*.18*position.y;'); };
  const list=[]; for(let x=FIELD.x0+1;x<FIELD.x1-1;x+=.85) for(let z=FIELD.z0+1;z<FIELD.z1-1;z+=.85){ const xx=x+RS(-.3,.3), zz=z+RS(-.3,.3); const n=roadNear(xx,zz); if(n.r&&n.d<n.r.w/2+.5) continue; if(solidAt(xx,zz,.3)) continue; list.push([xx,zz]); }
  const im=new THREE.InstancedMesh(geo,mat,list.length), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color();
  list.forEach(([x,z],j)=>{ e.set(0,RS(0,6),0); q.setFromEuler(e); const s=RS(.85,1.2); m4.compose(V3(x,hAt(x,z)-.05,z),q,V3(s,s,s)); im.setMatrixAt(j,m4); c.setHSL(RS(.1,.13),RS(.5,.7),RS(.45,.6)); im.setColorAt(j,c); });
  im.receiveShadow=true; scene.add(im); }
// sea stacks off the beach (the land mountains are the chain, the Peak and the far silhouettes of 02_terrain.js now)
{ const mm=new THREE.MeshLambertMaterial({color:0x3a3248,flatShading:true}), sm=new THREE.MeshLambertMaterial({color:0x2a2a34,flatShading:true});
  for(let i=0;i<54;i++){ const a=i/54*Math.PI*2; const dx=Math.sin(a), dz=-Math.cos(a); const sea=dz>.45; const R=sea?RS(330,520):RS(250,340); if(!sea||dx*R<-120) continue;
    const r=sea?RS(14,30):RS(70,130), h=sea?RS(20,55):RS(80,170); const g=new THREE.ConeGeometry(r,h,7,4); jitter(g,r*.18); const m=new THREE.Mesh(g,sea?sm:mm); m.position.set(dx*R,h/2-(sea?8:12),-40+dz*R); m.rotation.y=RS(0,6); scene.add(m); } }
// ---------- Old Moss's glade : a campfire ring
{ const y=hAt(GLADE.x,GLADE.z), fr=new Frame(GLADE.x,y,GLADE.z,0); for(let k=0;k<10;k++){ const a=k/10*6.28; fr.geo(G('fireStone',()=>jitter(new THREE.DodecahedronGeometry(.32,0),.1)),MAT.stone,Math.sin(a)*1.1,.12,Math.cos(a)*1.1); }
  for(let k=0;k<4;k++) fr.box(.18,.18,1.5,MAT.plankD,0,.2,0,0,0,k*.8,.2);
  fr.geo(G('logSeat',()=>new THREE.CylinderGeometry(.35,.38,3.2,7)),BARK,3.4,.35,1.2,0,.4,Math.PI/2);
  FIRES.push({x:GLADE.x,y:y+.35,z:GLADE.z,s:1.4,big:true}); lightSrc(GLADE.x,y+1.6,GLADE.z,0xff7a2a,90,2.5); addSolid(GLADE.x,GLADE.z,2.4,2.4); }
// ---------- ruined tower on the moor + graves
const RUIN={x:GREYFELL.x,z:GREYFELL.z};   // step 8 : the demo's moor ruin is Greyfell Tower now (7.2), on the real Moor
{ const y=hAt(RUIN.x,RUIN.z), fr=new Frame(RUIN.x,y,RUIN.z,.3); const R=5;
  const g=new THREE.CylinderGeometry(R,R*1.05,16,14,6,true); const p=g.attributes.position; for(let i=0;i<p.count;i++){ const yy=p.getY(i), a=Math.atan2(p.getX(i),p.getZ(i)); if(yy>0) p.setY(i,yy-(Math.sin(a*3)*.5+.5)*9-Math.random()*1.5); } g.computeVertexNormals();
  const uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*R*6.28/2.5,uv.getY(i)*16/2.5);
  fr.geo(g,SM({map:trep(stoneTex(0x5a5664,'r'),1,1).map,normalMap:stoneTex(0x5a5664,'r').normal,side:THREE.DoubleSide}),0,8-1,0);
  for(let k=0;k<14;k++){ const a=RS(0,6.28), r=RS(R+1,R+7); fr.geo(G('rubbleB'+(k%3),()=>jitter(new THREE.BoxGeometry(1,.7,.8),.3)),MAT.stone,Math.sin(a)*r,.2,Math.cos(a)*r,RS(0,1),RS(0,6),RS(0,1)); }
  for(let k=0;k<9;k++){ const x=RS(-14,14), z=RS(8,18); fr.box(.7,1.1,.18,MAT.stone,x,.45,z,1,RS(-.2,.2),RS(-.3,.3),RS(-.15,.15)); }
  addSolid(RUIN.x,RUIN.z,R*2,R*2,.3); lightSrc(RUIN.x,y+3,RUIN.z,0x3a8aff,40,1.5); }
// ---------- pier + rowboat on the glowing sea
const PIER={x:-34,z:118};
{ const fr=new Frame(PIER.x,0,PIER.z,0); const L=22; for(let i=0;i<=L;i+=2.2){ for(const sx of[-1,1]) fr.cyl(.13,.15,4,MAT.plankD,sx*1.1,.3,i,6); }
  fr.box(2.6,.14,L+1,MAT.plank,0,1.45,L/2,1.3); lantern(fr,1.2,2.7,L); fr.box(.12,2.2,.12,MAT.beam,1.2,1.5,L,0);
  const bt=new Frame(PIER.x+3.2,0,PIER.z+L-2,.3); const hull=new THREE.SphereGeometry(1,8,6,0,Math.PI*2,Math.PI/2,Math.PI/2); hull.scale(.95,.55,2.3);
  bt.geo(hull,MAT.plank,0,.45,0,0,0,0,1,1,1); bt.box(1.5,.08,.35,MAT.plankD,0,.42,.4,0); bt.box(.08,.08,3.2,MAT.plankD,.4,.5,0,0,0,0,.3);
  for(let z=PIER.z;z<PIER.z+L;z+=3) addSolid(PIER.x,z,.2,.2); }

// ----- 04c_mythic.js
// ===================== 04c MYTHIC : the Glimmerhollow (giant glowing mushrooms, purple glow-grass, crystals, the Crystal Heart, the goblin camp),
// floating islands with glowing falls, Ironroot Hold (the dwarf gate in the north-east cliff : carved face, stone statues, forge, braziers, mine cart)
const MYTH={islands:[],runes:[],gfire:[],cauldron:null,heart:null,falls:[],trip:0,seen:{},t:0};
const inHollow=(x,z,k=.35)=>hollowK(x,z)>k, NI=g=>g.index?g.toNonIndexed():g;
// ---------- textures
const SHROOM_CAP=canvasTex(256,128,(g,W,H)=>{ const gr=g.createLinearGradient(0,0,0,H*.55); gr.addColorStop(0,'#b8a8c8'); gr.addColorStop(1,'#7a6890'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  for(let i=0;i<70;i++){ g.fillStyle=`rgba(40,10,60,${Math.random()*.18})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H*.6,6+Math.random()*26,3+Math.random()*10,0,0,7); g.fill(); }
  for(let i=0;i<60;i++){ g.strokeStyle=`rgba(255,255,255,${Math.random()*.12})`; g.lineWidth=1; const x=Math.random()*W; g.beginPath(); g.moveTo(x,0); g.lineTo(x+(Math.random()-.5)*10,H*.6); g.stroke(); }
  speckle(g,W,H,2500,.12,false,1.5); });
const SHROOM_SPOTS=canvasTex(256,128,(g,W,H)=>{ g.fillStyle='#000'; g.fillRect(0,0,W,H);
  for(let i=0;i<46;i++){ const x=Math.random()*W, y=Math.random()*H*.52, r=2+Math.random()*7; const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,'#fff'); gr.addColorStop(.6,'rgba(255,220,255,.8)'); gr.addColorStop(1,'rgba(255,200,255,0)'); g.fillStyle=gr; g.beginPath(); g.ellipse(x,y,r*1.4,r,0,0,7); g.fill(); } });
const STEM_TEX=canvasTex(64,128,(g,W,H)=>{ g.fillStyle='#d8cce0'; g.fillRect(0,0,W,H); for(let i=0;i<90;i++){ g.strokeStyle=`rgba(${Math.random()<.5?'60,30,80':'255,255,255'},${Math.random()*.16})`; g.lineWidth=1+Math.random(); const x=Math.random()*W; g.beginPath(); g.moveTo(x,0); g.bezierCurveTo(x+4,H*.3,x-4,H*.6,x+(Math.random()-.5)*6,H); g.stroke(); } speckle(g,W,H,900,.12,false,1.2); });
STEM_TEX.wrapS=STEM_TEX.wrapT=THREE.RepeatWrapping;
const RUNE_TEX=canvasTex(64,128,(g,W,H)=>{ g.fillStyle='#000'; g.fillRect(0,0,W,H); g.strokeStyle='#fff'; g.lineWidth=3; g.lineCap='round'; g.shadowColor='#fff'; g.shadowBlur=6;
  for(let y=16;y<H-10;y+=26){ const x=W/2, s=8; g.beginPath(); const k=Math.floor(Math.random()*5);
    if(k===0){ g.moveTo(x,y-s); g.lineTo(x,y+s); g.moveTo(x,y-s); g.lineTo(x+s,y); } else if(k===1){ g.moveTo(x-s,y-s); g.lineTo(x+s,y+s); g.moveTo(x+s,y-s); g.lineTo(x-s,y+s); }
    else if(k===2){ g.moveTo(x,y-s); g.lineTo(x,y+s); g.moveTo(x-s,y-s*.3); g.lineTo(x+s,y+s*.3); } else if(k===3){ g.moveTo(x-s,y+s); g.lineTo(x,y-s); g.lineTo(x+s,y+s); } else { g.arc(x,y,s*.8,0,6.3); g.moveTo(x,y-s); g.lineTo(x,y+s); }
    g.stroke(); } });
// materials
const CAP_M=new THREE.MeshLambertMaterial({map:SHROOM_CAP,emissive:new THREE.Color(0xffb8ff),emissiveMap:SHROOM_SPOTS,emissiveIntensity:1.5,flatShading:true});
const STEM_M=new THREE.MeshLambertMaterial({map:STEM_TEX,flatShading:true});
const GILL_M=[new THREE.MeshLambertMaterial({color:0x1a0820,emissive:new THREE.Color(0xff4ad0),emissiveIntensity:1.5,side:THREE.DoubleSide}),new THREE.MeshLambertMaterial({color:0x08181e,emissive:new THREE.Color(0x3ae0ff),emissiveIntensity:1.5,side:THREE.DoubleSide})];
const CRY_M=[new THREE.MeshLambertMaterial({color:0x2a0a4a,emissive:new THREE.Color(0xa04aff),emissiveIntensity:1.25,flatShading:true}),new THREE.MeshLambertMaterial({color:0x061a24,emissive:new THREE.Color(0x3ad8ff),emissiveIntensity:1.15,flatShading:true})];
const RUNE_M=new THREE.MeshLambertMaterial({map:trep(stoneTex(0x4a4458,'r'),1,2).map,emissive:new THREE.Color(0xc070ff),emissiveMap:RUNE_TEX,emissiveIntensity:2.2,flatShading:true}); MYTH.runes.push({m:RUNE_M,k:2.2});
// ---------- giant mushroom : a bent stem, a drooping cap, glowing gills underneath (base size : 9 m tall, cap radius 4.5)
function shroomVariant(seed){ const H=9, R=4.5, ph=seed*1.7, bend=RS(.4,1.6);
  const bx=t=>Math.sin(t*2.2+ph)*bend*t, bz=t=>Math.cos(t*1.8+ph)*bend*t*.7;
  const stem=trunkGeo(H,R*.17,R*.1,t=>[bx(t),bz(t)],8); { const uv=stem.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*2,uv.getY(i)*3); }
  const foot=new THREE.SphereGeometry(R*.25,8,4,0,Math.PI*2,0,Math.PI*.5); foot.scale(1,.45,1); jitter(foot,.12);
  const cap=new THREE.SphereGeometry(R,14,7,0,Math.PI*2,0,Math.PI*.56); cap.scale(1,RS(.42,.62),1);
  { const p=cap.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i), x=p.getX(i), z=p.getZ(i), rr=Math.hypot(x,z)/R; const a=Math.atan2(z,x); p.setY(i,y-Math.pow(rr,4)*R*.18*(1+.5*Math.sin(a*3+ph))); } cap.computeVertexNormals(); }
  const top=[bx(1),H-R*.05,bz(1)]; cap.translate(...top);
  const gill=new THREE.CylinderGeometry(R*.96,R*.16,R*.26,16,1,true); gill.translate(top[0],top[1]-R*.2,top[2]);
  return {stem:mergeGeometries([NI(stem),NI(foot)]),cap,gill}; }
const SHROOM_V=[0,1,2,3,4].map(shroomVariant);
const GIANT=[]; // {x,z,s,ry,v,col}
function giantAt(x,z,s,v=null,col=null){ GIANT.push({x,z,s,ry:RS(0,6.28),v:v??Math.floor(rnd()*SHROOM_V.length),col}); addSolid(x,z,4.5*.34*s,4.5*.34*s,0,hAt(x,z)+9*s); }
// the hollow : a forest of them, the biggest in the middle ; a few lean out of Blackwood too
for(const s of scatter(46,{x0:-188,x1:-68,z0:-228,z1:-112},(x,z)=>inHollow(x,z,.3)&&freeGround(x,z,3,3)&&Math.hypot(x-HEART.x,z-HEART.z)>15&&Math.hypot(x-GCAMP.x,z-GCAMP.z)>17,10.5)) giantAt(s.x,s.z,RS(.55,1.55)*(.7+hollowK(s.x,s.z)*.6));
for(const s of scatter(14,{x0:-330,x1:-110,z0:-110,z1:110},(x,z)=>glimK(x,z)>.6&&freeGround(x,z,3,2),14)) giantAt(s.x,s.z,RS(.4,.8));   // a few stand in the Glimmerhollow's north band (step 4)
for(const [x,z,s] of [[-118,-140,1.25],[-142,-150,1.05],[-96,-172,1.4],[-160,-196,1.3]]) giantAt(x,z,s); // landmarks you see from the path
{ const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); const PAL=[0xa060d8,0x7a48c8,0xc8509a,0x5a80c8,0x6a50b8,0xb070d0,0x8a3a8a];
  SHROOM_V.forEach((v,k)=>{ const list=GIANT.filter(o=>o.v===k); if(!list.length) return;
    const st=new THREE.InstancedMesh(v.stem,STEM_M,list.length), cp=new THREE.InstancedMesh(v.cap,CAP_M,list.length), gl=new THREE.InstancedMesh(v.gill,GILL_M[k%2],list.length);
    list.forEach((o,j)=>{ e.set(0,o.ry,0); q.setFromEuler(e); m4.compose(V3(o.x,hAt(o.x,o.z)-.2,o.z),q,V3(o.s,o.s,o.s)); st.setMatrixAt(j,m4); cp.setMatrixAt(j,m4); gl.setMatrixAt(j,m4);
      c.set(o.col??PAL[(j*7+k)%PAL.length]); cp.setColorAt(j,c); c.setHSL(.78,.15,RS(.6,.85)); st.setColorAt(j,c); });
    st.castShadow=cp.castShadow=true; st.receiveShadow=cp.receiveShadow=true; scene.add(st,cp,gl); });
  // their glow lights the hollow : every third giant carries a pool light
  GIANT.forEach((o,i)=>{ if(i%3===0) lightSrc(o.x,hAt(o.x,o.z)+7.5*o.s,o.z,o.v%2?0x3ae0ff:0xff5ad8,o.s>1?34:20,.25); }); }
// ---------- small glowing mushrooms, by the thousand
{ const cap=new THREE.SphereGeometry(.2,8,4,0,Math.PI*2,0,Math.PI/2); cap.scale(1,.7,1); const stem=new THREE.CylinderGeometry(.045,.065,.36,5); stem.translate(0,-.17,0);
  const spots=scatter(300,{x0:-190,x1:-66,z0:-230,z1:-110},(x,z)=>inHollow(x,z,.2)&&freeGround(x,z,1,0));
  const stemM=new THREE.MeshLambertMaterial({color:0x8a7a9a,emissive:new THREE.Color(0x3a1a4a),emissiveIntensity:.6});
  const COLS=[[0x2a0a40,0xb050ff],[0x08242a,0x30d0ff],[0x3a0a2a,0xff50c0]];
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  COLS.forEach(([base,em],k)=>{ const list=[]; spots.forEach((p,i)=>{ if(i%3!==k) return; for(let n=0;n<RS(3,9);n++) list.push({x:p.x+RS(-1.3,1.3),z:p.z+RS(-1.3,1.3),s:RS(.55,1.7)}); });
    const capM=new THREE.MeshLambertMaterial({color:base,emissive:new THREE.Color(em),emissiveIntensity:.75});
    const ic=new THREE.InstancedMesh(cap,capM,list.length), is=new THREE.InstancedMesh(stem,stemM,list.length);
    list.forEach((p,j)=>{ e.set(RS(-.25,.25),RS(0,6),RS(-.25,.25)); q.setFromEuler(e); m4.compose(V3(p.x,hAt(p.x,p.z)+.32*p.s,p.z),q,V3(p.s,p.s,p.s)); ic.setMatrixAt(j,m4); is.setMatrixAt(j,m4); }); scene.add(ic,is); }); }
// ---------- glow-grass : violet blades with bright tips, only in the hollow
{ const tex=canvasTex(64,64,(g,W,H)=>{ g.clearRect(0,0,W,H); for(let i=0;i<18;i++){ const x=4+Math.random()*(W-8), h=H*(.45+Math.random()*.55), b=x+(Math.random()-.5)*14; const gr=g.createLinearGradient(0,H,0,H-h); gr.addColorStop(0,'#1a0a28'); gr.addColorStop(.7,pick(['#6a3aa8','#5a2a8a','#2a5a8a','#7a3a9a'])); gr.addColorStop(1,pick(['#f0a0ff','#9af0ff','#ff9ae0'])); g.fillStyle=gr; g.beginPath(); g.moveTo(x-1.6,H); g.quadraticCurveTo(x,H-h*.5,b,H-h); g.lineTo(x+1.6,H); g.fill(); } });
  const q1=new THREE.PlaneGeometry(1.1,.85); q1.translate(0,.42,0); const q2=q1.clone(); q2.rotateY(Math.PI/2); const geo=mergeGeometries([q1,q2]);
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide,emissive:new THREE.Color(0x6a3a9a),emissiveMap:tex,emissiveIntensity:.55});
  mat.onBeforeCompile=s=>{ s.uniforms.uT=GRASS_U; s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.27; transformed.x+=sin(uT*1.3+ph)*.14*position.y; transformed.z+=cos(uT*.9+ph)*.08*position.y;'); };
  const N=4200, im=new THREE.InstancedMesh(geo,mat,N), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(); let k=0;
  for(let t=0;t<N*5&&k<N;t++){ const x=RS(-190,-66), z=RS(-230,-108); if(!inHollow(x,z,.25)) continue; const rn=roadNear(x,z); if(rn.r&&rn.d<rn.r.w/2+.8) continue; if(PADS.some(p=>Math.abs(x-p.x)<p.w/2&&Math.abs(z-p.z)<p.d/2)) continue;
    e.set(0,rnd()*6,0); q.setFromEuler(e); const s=RS(.55,1.15); m4.compose(V3(x,hAt(x,z)-.05,z),q,V3(s,s*RS(.65,1.15),s)); im.setMatrixAt(k++,m4); }
  im.count=k; im.receiveShadow=true; scene.add(im); }
// ---------- crystals : clusters of long octahedra, violet and ice-blue
function crystalVariant(n){ const parts=[]; for(let i=0;i<n;i++){ const g=new THREE.OctahedronGeometry(1,0); const len=i===0?2.4:RS(.9,1.9), r=i===0?.5:RS(.22,.4); g.scale(r,len,r); g.translate(0,len*.75,0);
    const a=RS(0,6.28), tilt=i===0?RS(0,.15):RS(.35,.8); g.rotateX(tilt*Math.cos(a)); g.rotateZ(tilt*Math.sin(a)); g.translate(i?Math.sin(a)*.3:0,0,i?Math.cos(a)*.3:0); parts.push(NI(g)); }
  return mergeGeometries(parts); }
const CRY_V=[crystalVariant(5),crystalVariant(7),crystalVariant(4)];
const CRYSTALS=[]; function crystalAt(x,z,s,y=null,teal=false){ CRYSTALS.push({x,z,s,y,teal,ry:RS(0,6.28),v:Math.floor(rnd()*3)}); if(s>1.2&&y==null) addSolid(x,z,s*1.2,s*1.2); }
for(const s of scatter(60,{x0:-195,x1:-62,z0:-232,z1:-110},(x,z)=>{ const k=hollowK(x,z); return k>.45&&slopeAt(x,z)<.42&&freeGround(x,z,1.5,1); },3)) crystalAt(s.x,s.z,RS(.6,2.4),null,rnd()<.3);
for(const s of scatter(50,{x0:-205,x1:205,z0:-230,z1:60},(x,z)=>freeGround(x,z,2,2)&&slopeAt(x,z)<.4&&(Math.abs(x)>75||z<-200)&&Math.hypot(x-CASTLE.x,z-CASTLE.z)>75&&!inHollow(x,z,.05),9)) crystalAt(s.x,s.z,RS(.5,1.8),null,rnd()<.4);
for(let i=0;i<12;i++){ const a=i/12*6.28+RS(-.2,.2), r=RS(11,15); crystalAt(HEART.x+Math.sin(a)*r,HEART.z+Math.cos(a)*r,RS(.9,2.1)); }
for(const s of scatter(18,{x0:IRONROOT.x-32,x1:IRONROOT.x+32,z0:IRONROOT.z-2,z1:IRONROOT.z+26},(x,z)=>Math.abs(x-IRONROOT.x)>19&&slopeAt(x,z)<.45&&!solidAt(x,z,1),3)) crystalAt(s.x,s.z,RS(.6,1.5),null,rnd()<.3);
{ const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
  for(let k=0;k<3;k++) for(const teal of[false,true]){ const list=CRYSTALS.filter(o=>o.v===k&&o.teal===teal); if(!list.length) continue; const im=new THREE.InstancedMesh(CRY_V[k],CRY_M[teal?1:0],list.length);
    list.forEach((o,j)=>{ e.set(RS(-.15,.15),o.ry,RS(-.15,.15)); q.setFromEuler(e); m4.compose(V3(o.x,o.y??hAt(o.x,o.z)-.3*o.s,o.z),q,V3(o.s,o.s,o.s)); im.setMatrixAt(j,m4); }); im.castShadow=true; scene.add(im); }
  for(const [i,o] of CRYSTALS.entries()) if(o.s>1.6&&i%2===0) lightSrc(o.x,hAt(o.x,o.z)+2.5,o.z,o.teal?0x3ad8ff:0xa050ff,22,.2); }
// ---------- the Crystal Heart : a ring of rune stones, an altar, a huge crystal turning in the air, a beam into the sky
{ const y=hAt(HEART.x,HEART.z), fr=new Frame(HEART.x,y,HEART.z,0);
  for(let i=0;i<9;i++){ const a=i/9*6.28, r=7.5; const h=RS(3.4,4.6); fr.geo(G('rstone'+(i%3),()=>jitter(new THREE.BoxGeometry(1.3,1,.8,1,3,1),.12)),RUNE_M,Math.sin(a)*r,h/2-.3,Math.cos(a)*r,RS(-.06,.06),a,RS(-.06,.06),1,h,1);
    addSolid(HEART.x+Math.sin(a)*r,HEART.z+Math.cos(a)*r,1.3,1.3); }
  fr.geo(G('altar',()=>jitter(new THREE.CylinderGeometry(1.6,2,1.1,8),.1)),MAT.stone,0,.4,0); addSolid(HEART.x,HEART.z,3.4,3.4);
  const g=new THREE.Group(); g.position.set(HEART.x,y+6.5,HEART.z); scene.add(g);
  const core=new THREE.Mesh(G('heartCry',()=>{ const o=new THREE.OctahedronGeometry(1,0); o.scale(1.3,3,1.3); return o; }),new THREE.MeshLambertMaterial({color:0x4a1a8a,emissive:new THREE.Color(0xc070ff),emissiveIntensity:2.2,flatShading:true})); g.add(core);
  const inner=new THREE.Mesh(G('heartIn',()=>new THREE.OctahedronGeometry(.8,0)),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffd0ff).multiplyScalar(3)})); inner.scale.set(1,2.2,1); g.add(inner);
  const orbit=[]; for(let i=0;i<4;i++){ const m=new THREE.Mesh(CRY_V[i%3],CRY_M[i%2]); m.scale.setScalar(.45); g.add(m); orbit.push(m); }
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.6,140,12,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(0xb060ff),transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  beam.position.set(HEART.x,y+70,HEART.z); scene.add(beam);
  lightSrc(HEART.x,y+6,HEART.z,0xc070ff,90,.3); MYTH.heart={g,core,inner,orbit,beam,y:y+6.5}; }
// ---------- the goblin camp : hide tents, a green bonfire, a skull totem, a bubbling cauldron, stakes, stolen dwarf crates
{ const y=hAt(GCAMP.x,GCAMP.z), fr=new Frame(GCAMP.x,y,GCAMP.z,0);
  const hide=FM('ghide',fabTex('leather',0x5a4028)), hide2=FM('ghide2',fabTex('fur',0x3a2a1c)), wood=MC(0x3a2618), bone=new THREE.MeshLambertMaterial({map:boneTex().map,flatShading:true});
  for(const [x,z,s] of [[-7,-4,1],[6,-6,1.2],[-5,7,.9],[8,5,1]]){ fr.geo(G('gtent',()=>jitter(new THREE.ConeGeometry(2.2,3.2,7,2,true),.15)),s>1.05?hide2:hide,x,1.55*s,z,0,RS(0,6),0,s,s,s);
    for(let k=0;k<3;k++) fr.cyl(.05,.06,1.4,wood,x+Math.sin(k*2.1)*.25,3.4*s,z+Math.cos(k*2.1)*.25,5); fr.box(.9,1.3,.1,MAT.dark,x+Math.sin(Math.atan2(-x,-z))*1.8*s,.65,z+Math.cos(Math.atan2(-x,-z))*1.8*s,0,0,Math.atan2(-x,-z)); addSolid(GCAMP.x+x,GCAMP.z+z,3.6*s,3.6*s); }
  for(let k=0;k<9;k++){ const a=k/9*6.28; fr.geo(G('fireStone',()=>jitter(new THREE.DodecahedronGeometry(.32,0),.1)),MAT.stone,Math.sin(a)*1.2,.12,Math.cos(a)*1.2); }
  for(let k=0;k<5;k++) fr.box(.18,.18,1.6,MAT.plankD,0,.2,0,0,0,k*.63,.25);
  MYTH.gfire.push({x:GCAMP.x,y:y+.3,z:GCAMP.z,s:1.5}); lightSrc(GCAMP.x,y+2,GCAMP.z,0x5aff4a,80,2.5); addSolid(GCAMP.x,GCAMP.z,2.6,2.6);
  // the totem : three skulls stacked on a pole, horns, green eyes
  { const tx=2.5, tz=-10; fr.cyl(.22,.28,5.5,wood,tx,2.75,tz,7); const eye=new THREE.MeshBasicMaterial({color:new THREE.Color(0x7aff4a).multiplyScalar(4)});
    for(let i=0;i<3;i++){ const yy=2+i*1.35; fr.geo(G('skull',()=>{ const s=new THREE.SphereGeometry(.42,8,6); s.scale(1,1.05,1.15); return s; }),bone,tx,yy,tz+.25); fr.box(.5,.16,.42,bone,tx,yy-.42,tz+.4);
      for(const s of[-1,1]){ fr.geo(G('socketG',()=>new THREE.SphereGeometry(.09,5,4)),eye,tx+s*.16,yy+.05,tz+.68,0,0,0,1,1,1,false); fr.geo(G('ghorn',()=>new THREE.ConeGeometry(.09,.7,5)),bone,tx+s*.45,yy+.35,tz+.1,0,0,-s*.9); } }
    addSolid(GCAMP.x+tx,GCAMP.z+tz,1,1); lightSrc(GCAMP.x+tx,y+4,GCAMP.z+tz+1,0x7aff4a,16,.4); }
  // the cauldron
  { const cx=-3.5, cz=-9; fr.geo(G('cauld',()=>new THREE.SphereGeometry(1,10,6,0,Math.PI*2,Math.PI*.45,Math.PI*.55)),MAT.iron,cx,1.05,cz,0,0,0,1,.9,1);
    const liq=new THREE.Mesh(new THREE.CircleGeometry(.96,14),new THREE.MeshBasicMaterial({color:new THREE.Color(0xb050ff).multiplyScalar(2.2)})); liq.rotation.x=-Math.PI/2; liq.position.copy(fr.world(cx,1.2,cz)); scene.add(liq);
    for(let k=0;k<3;k++){ const a=k*2.1; fr.geo(G('fireStone',()=>jitter(new THREE.DodecahedronGeometry(.32,0),.1)),MAT.stone,cx+Math.sin(a)*.8,.15,cz+Math.cos(a)*.8); }
    MYTH.cauldron=fr.world(cx,1.25,cz); lightSrc(MYTH.cauldron.x,MYTH.cauldron.y+1,MYTH.cauldron.z,0xb050ff,20,.5); addSolid(GCAMP.x+cx,GCAMP.z+cz,2,2); }
  // stakes all around (open to the south, where the path comes in), bones, stolen crates with dwarf runes
  for(let k=0;k<34;k++){ const a=k/34*6.28; if(Math.cos(a)>.82) continue; const r=12.5+RS(-.4,.4); fr.geo(G('stake',()=>{ const c=new THREE.CylinderGeometry(0,.12,2.2,5); c.translate(0,1.1,0); return c; }),wood,Math.sin(a)*r,-.1,Math.cos(a)*r,RS(-.35,-.15)*Math.cos(a),0,RS(-.35,-.15)*Math.sin(a)*-1); }
  for(let k=0;k<14;k++) fr.geo(G('gbone',()=>new THREE.CylinderGeometry(.04,.05,.6,4)),bone,RS(-10,10),.06,RS(-10,10),Math.PI/2,RS(0,6),0);
  const rune=glowMat(0x1a0804,0xff7a2a,2.4);
  for(const [x,z] of [[9,-1],[9.8,.6],[-9,-1]]){ fr.box(1,1,1,MAT.plankD,x,.5,z,1,0,RS(-.3,.3),0); fr.box(.3,.3,.02,rune,x,.6,z+.51,0); addSolid(GCAMP.x+x,GCAMP.z+z,1,1); }
}
// ---------- floating islands : rock spikes turned upside down, purple turf, crystals, a giant mushroom, a glowing fall
const FALL_U={t:{value:0}};
const FALL_M=new THREE.ShaderMaterial({uniforms:FALL_U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
  vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform float t; varying vec2 vUv; void main(){ float s=fract(vUv.y*5.+t*.45+sin(vUv.x*19.)*.08); float streak=.5+.5*sin(vUv.x*34.+sin(vUv.y*9.+t)*2.);
    float a=smoothstep(0.,.2,vUv.x)*smoothstep(1.,.8,vUv.x)*smoothstep(0.,.6,vUv.y)*(.3+.7*streak)*(.55+.45*s); gl_FragColor=vec4(vec3(.5,.55,1.)*a*.9,1.); }`});
const ISLE_TOP=new THREE.MeshLambertMaterial({map:mossTex().map,color:0xb08ad8,flatShading:true}), ISLE_ROCK=new THREE.MeshLambertMaterial({map:stoneTex(0x5a5068,'r').map,color:0x9a90a8,flatShading:true});
function makeIsland(x,y,z,R,fall=true){ const g=new THREE.Group(); g.position.set(x,y,z);
  const top=new THREE.CylinderGeometry(R,R*.9,R*.22,12,2); jitter(top,R*.05); top.translate(0,-R*.11,0);
  const und=new THREE.ConeGeometry(R*.92,R*2.2,11,5); und.rotateX(Math.PI); jitter(und,R*.16); und.translate(0,-R*.22-R*1.1,0);
  const roots=[]; for(let i=0;i<8;i++){ const a=RS(0,6.28), r=RS(.2,.8)*R; const c=new THREE.ConeGeometry(R*.03,R*RS(.6,1.3),4); c.rotateX(Math.PI); c.translate(Math.sin(a)*r,-R*.4-R*.5,Math.cos(a)*r); roots.push(NI(c)); }
  g.add(new THREE.Mesh(top,ISLE_TOP)); g.add(new THREE.Mesh(mergeGeometries([NI(und),...roots]),ISLE_ROCK));
  const v=SHROOM_V[Math.floor(rnd()*5)], s=R/14; for(const [geo,mat] of [[v.stem,STEM_M],[v.cap,CAP_M],[v.gill,GILL_M[0]]]){ const m=new THREE.Mesh(geo,mat); m.scale.setScalar(s); m.position.set(R*.25,0,-R*.2); g.add(m); }
  for(let i=0;i<4;i++){ const m=new THREE.Mesh(CRY_V[i%3],CRY_M[i%2]); const a=RS(0,6.28); m.position.set(Math.sin(a)*R*.6,-.2,Math.cos(a)*R*.6); m.scale.setScalar(R*RS(.07,.14)); m.rotation.y=RS(0,6); g.add(m); }
  if(fall){ for(const ry of[0,Math.PI/2]){ const f=new THREE.Mesh(new THREE.PlaneGeometry(R*.22,R*5.5),FALL_M); f.position.set(R*.8,-R*2.75,0); f.rotation.y=ry; g.add(f); } }
  scene.add(g); MYTH.islands.push({g,y,ph:RS(0,6.28),sp:RS(.1,.2)}); return g; }
// no floating islands in the Glimmerhollow (7.3 and section 20 [DÉCIDÉ]) : makeIsland stays for later use, the list is empty
for(const [x,y,z,R,f] of []) makeIsland(x,y,z,R,!!f);
// ---------- Ironroot Hold : the dwarf gate cut into the north-east cliff
const IRON_Y=hAt(IRONROOT.x,IRONROOT.z+4);
{ const fr=new Frame(IRONROOT.x,IRON_Y,IRONROOT.z,0), st=MAT.stone, dark=MAT.dark, ember=glowMat(0x2a0a04,0xff7a2a,2.8), gold=MC(0x8a6a2a);
  MYTH.runes.push({m:ember,k:2.8,glow:true});
  // steps, pillars, lintel, the dark doorway, the great doors with a glowing seam
  for(let i=0;i<3;i++) fr.box(18-i*1.2,.16,2.2,st,0,.08+i*.16,1.2-i*1.4,2.5);
  for(const s of[-1,1]){ fr.box(3.4,17,3.4,st,s*6.8,8.5,-4.5,2.5); fr.box(.35,14,.12,ember,s*6.8,8,-2.75,0); fr.box(4,1.2,4,st,s*6.8,17.4,-4.5,2.5); addSolid(IRONROOT.x+s*6.8,IRONROOT.z-4.5,3.6,3.6); }
  fr.box(17.6,3.2,4,st,0,18.4,-4.5,2.5); fr.box(14,.3,.12,ember,0,17.2,-2.45,0);
  fr.box(10.2,13.6,1,dark,0,6.8,-6.2,0);
  for(const s of[-1,1]){ fr.box(4.9,12.8,.6,MAT.metal,s*2.5,6.6,-5.2,1.2); for(let r=0;r<6;r++) for(let c=0;c<3;c++) fr.box(.22,.22,.12,gold,s*2.5+(c-1)*1.4,1.6+r*2,-4.86,0); }
  fr.box(.14,12.6,.14,ember,0,6.6,-4.9,0); addSolid(IRONROOT.x,IRONROOT.z-5.2,10,1.6);
  // the stone king above the gate : brow, nose, a beard of stone, burning eyes
  fr.box(7,6,3,st,0,23,-5.2,2.5); fr.box(7.6,1.1,1.6,st,0,24.4,-3.3,2.5); fr.geo(G('kNose',()=>new THREE.ConeGeometry(.9,2.6,4)),st,0,22.6,-3.4,-.35,Math.PI/4,0);
  fr.geo(G('kBeard',()=>jitter(new THREE.ConeGeometry(3.6,7,8,3),.25)),st,0,18.6,-3.6,Math.PI,0,0,1,1,.55);
  for(const s of[-1,1]) fr.box(1.3,.55,.3,ember,s*1.8,23.6,-3.6,0);
  // banners hanging from the lintel
  const ban=new THREE.MeshLambertMaterial({map:canvasTex(64,256,(g,W,H)=>{ g.fillStyle='#4a0e12'; g.fillRect(0,0,W,H); g.fillStyle='#c8a040'; g.fillRect(4,6,W-8,4); g.fillRect(4,H-30,W-8,4);
    g.strokeStyle='#e0b850'; g.lineWidth=5; g.beginPath(); g.moveTo(W/2,60); g.lineTo(W/2,170); g.moveTo(W/2-22,90); g.lineTo(W/2,60); g.lineTo(W/2+22,90); g.moveTo(W/2-20,150); g.lineTo(W/2+20,130); g.stroke();
    g.fillStyle='#4a0e12'; g.beginPath(); g.moveTo(0,H); g.lineTo(W/2,H-24); g.lineTo(W,H); g.fill(); speckle(g,W,H,600,.15,false,1.5); }),side:THREE.DoubleSide,alphaTest:.5});
  for(const s of[-1,1]) fr.geo(G('banP',()=>new THREE.PlaneGeometry(2.2,8.6)),ban,s*10.5,12.6,-2.6,0,0,0,1,1,1,false);
  for(const s of[-1,1]) fr.box(.2,.2,3,MAT.iron,s*10.5,17,-3.6,0);
  // braziers on tripods (fire + light) at the steps and the court corners
  for(const [x,z] of [[-9.5,2.5],[9.5,2.5],[-15,16],[15,16]]){ for(let k=0;k<3;k++){ const a=k*2.1; fr.geo(G('tripod',()=>new THREE.CylinderGeometry(.05,.05,1.6,4)),MAT.iron,x+Math.sin(a)*.3,.75,z+Math.cos(a)*.3,Math.cos(a)*.25,0,-Math.sin(a)*.25); }
    fr.geo(G('bowl',()=>new THREE.SphereGeometry(.6,8,4,0,Math.PI*2,Math.PI*.5,Math.PI*.5)),MAT.iron,x,1.65,z); fr.box(.8,.2,.8,ember,x,1.55,z,0); const p=fr.world(x,1.7,z);
    FIRES.push({x:p.x,y:p.y,z:p.z,s:1}); lightSrc(p.x,p.y+1.2,p.z,0xff8a3a,44,2); addSolid(p.x,p.z,1.2,1.2); }
  // the forge : hearth, coals, a chimney into the cliff, the anvil, a quench trough
  { const x=-10, z=10; fr.box(3.4,1.3,2.4,st,x,.65,z,2.5); fr.box(2.6,.2,1.6,ember,x,1.35,z,0); fr.cyl(.7,1.1,9,st,x,5.8,z-1.2,8,2.5); fr.box(3.6,.5,2.8,st,x,2.6,z-.6,2.5);
    const p=fr.world(x,1.5,z); lightSrc(p.x,p.y+.8,p.z,0xff6a1a,60,2.2); SMOKERS.push({x:p.x,y:p.y+9,z:p.z-1.2,t:0}); addSolid(p.x,p.z,3.6,2.6);
    fr.box(.7,.42,.42,MAT.iron,x+4.2,.21,z,0); fr.box(1.2,.26,.46,MAT.iron,x+4.2,.55,z,0); fr.geo(G('anvHorn',()=>new THREE.ConeGeometry(.15,.55,5)),MAT.iron,x+5.05,.55,z,0,0,-Math.PI/2); addSolid(p.x+4.4,p.z,1.6,.8);
    fr.box(2.4,.6,.9,MAT.plankD,x+1,.3,z+3,1); fr.box(2.2,.05,.7,new THREE.MeshLambertMaterial({color:0x101828}),x+1,.58,z+3,0); MYTH.anvil=fr.world(x+4.2,.72,z); }
  // the lava channel along the cliff foot, and the mine : rails, sleepers, a cart full of crystal, a side tunnel
  fr.box(30,.12,1.2,ember,0,.06,-8.6,0);
  { const tx=16, tz=-6; fr.box(5,6,1,dark,tx,3,tz-1.5,0); fr.box(6.4,1,2,st,tx,6.4,tz-1,2.5); for(const s of[-1,1]) fr.box(1,6.4,2,st,tx+s*2.9,3.2,tz-1,2.5);
    for(let i=0;i<10;i++) fr.box(1.6,.1,.25,MAT.plankD,tx,.05,tz+i*1.6,0); for(const s of[-1,1]) fr.box(.08,.08,16,MAT.iron,tx+s*.55,.12,tz+7.2,0);
    fr.box(1.6,1,2.2,MAT.metal,tx,.85,tz+8,1.2); for(let i=0;i<4;i++){ const p=fr.world(tx+RS(-.5,.5),1.2,tz+8+RS(-.7,.7)); CRYSTALS.length; const m=new THREE.Mesh(CRY_V[i%3],CRY_M[0]); m.position.copy(p); m.scale.setScalar(.35); m.rotation.set(RS(-.4,.4),RS(0,6),RS(-.4,.4)); scene.add(m); }
    addSolid(IRONROOT.x+tx,IRONROOT.z+tz+8,1.8,2.4); }
  // boulders frame the cliff so the terrain seam never shows
  const BR=new THREE.MeshLambertMaterial({map:stoneTex(0x4a4450,'b').map,flatShading:true});
  for(let i=0;i<22;i++){ const x=RS(-34,34), s=RS(2.5,7); if(Math.abs(x)<10) continue; fr.geo(G('cliffB'+(i%4),()=>jitter(new THREE.DodecahedronGeometry(1,0),.3)),BR,x,s*.3,-8-RS(0,4),RS(0,3),RS(0,6),RS(0,3),s,s*RS(.8,1.3),s); }
  addSolid(IRONROOT.x,IRONROOT.z-8.5,70,3);
}
// a dwarf look (used by the statues here and by the living dwarves later)
function dwarfLook(o={}){ return {skin:pickS([0xd8a882,0xc08a62,0xe0b494,0xb07a52]),hair:pickS([0x8a3a1a,0x5a2a14,0x2a1d14,0x9a8a7a,0xb05a2a,0x6a5a4a]),hairStyle:'short',beard:'long',hgt:.74,wide:1.32,deep:1.18,headS:1.12,build:'big',
  top:'tunic',topC:pickS([0x4a3020,0x5a2a1a,0x3a3a44,0x2a3a2a]),fab:'leather',belt:0x1a1410,trim:0xc8a040,bottom:'hose',botC:0x2a2420,feet:'boots',hat:'dhelm',scar:rnd()<.4?1:0,age:rnd()<.3?2:1,...o}; }
function dwarfBeard(g,o){ const u=g.userData, H=HUM[o.female?'f':'m']; for(const m of u.bones.Head.children){ if(m.isMesh&&H.parts.hair_beard&&m.geometry===H.parts.hair_beard.g){ m.scale.set(1.28,1.85,1.35); } }
  const bm=humHairMat(o,H.parts.hair_beard?H.parts.hair_beard.mat:'MI_Hair');
  const bc=part(G('dbeardC',()=>{ const c=new THREE.ConeGeometry(.1,.34,7,3); c.rotateX(Math.PI); c.translate(0,-.17,0); jitter(c,.012); return c; }),bm,0,-.075,.062,u.head); bc.scale.set(1,1,.5); bc.rotation.x=-.38;
  for(const s of[-1,1]){ const b=part(G('dbraid',()=>{ const c=new THREE.ConeGeometry(.022,.2,5); c.translate(0,-.1,0); return c; }),bm,s*.05,-.25,.12,u.head); b.rotation.x=-.3; part(G('dring',()=>new THREE.TorusGeometry(.024,.008,4,8)),MC(0xc8a040),s*.05,-.31,.15,u.head).rotation.x=Math.PI/2-.3; } }
// the two stone kings flanking the gate (a dwarf body turned to stone, 6 m tall, holding a hammer)
const STATUE_M=new THREE.MeshLambertMaterial({map:trep(stoneTex(0x8a8478,'s'),1,1).map,color:0xe0d8d0,emissive:new THREE.Color(0x2a1a10),flatShading:true});
if(HUM_OK) for(const s of[-1,1]){ const o=dwarfLook({hat:'dhelm',beard:'long'}); const g=makeHuman(o); dwarfBeard(g,o); const hm=makeHammer(); hm.rotation.x=Math.PI/2; hm.position.set(0,-.07,.01); g.userData.hands[1].add(hm);
  g.userData.hold=true; animHuman(g,0,0,0); g.traverse(m=>{ if(m.isMesh){ m.material=STATUE_M; m.castShadow=true; m.receiveShadow=true; } });
  const x=IRONROOT.x+s*13.6, z=IRONROOT.z-1.8; g.position.set(x,IRON_Y+1.2,z); g.scale.setScalar(6.4); g.rotation.y=-s*.25; scene.add(g);
  const fr=new Frame(x,IRON_Y,z,0); fr.box(3.4,1.2,3.4,MAT.stone,0,.6,0,2.5); addSolid(x,z,3.4,3.4); }

// ----- 04d_dunmere.js
// ===================== 04d DUNMERE : the town for the start of the game (step 4, phase 1)
// The Low market with Thrupp's Machine Stall, the Hoard House (front and back door), Dagny's forge room (10 x 8, open barn door),
// Lucan's Pawn, the Dunmere Vaults door, the sewer grate, the Land Office counter (High Street), the criers' platform,
// the shore boardwalk and the old dock, gulls and delivery drones, and the town people of the start (placed and idle).
// Section 20 : no screens (the shack screens become paper proclamations), no lit windows in the Low, no pawnbroker stick.
// Phase 3 takes over the people and the places through DUNMERE :
//   DUNMERE.npcs.<id> = {id, name, g, h0, line, talk, solid, off}   talk = its INTERACT entry (set .act, .label, .when or .off)
//                                                                    off = true : this file stops turning and animating that person
//   DUNMERE.spots.<id> = INTERACT entries of places (doors, counters, the dock...)   DUNMERE.pos.<id> = useful points (V3)
//   DUNMERE.tick(dt,t) runs every frame (hooked on updateEmitters, see the end of the file)
const DUNMERE={npcs:{},list:[],spots:{},pos:{},drones:[],gulls:[],roofs:[],tick:null};
{
// ---------- small tools (own seeded random : the shared rnd() sequence of the later files stays the same)
let _s=0x5eed04d|0; const dr=()=>{ _s=_s+0x6D2B79F5|0; let t=Math.imul(_s^_s>>>15,1|_s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const dR=(a,b)=>a+(b-a)*dr(), dPick=a=>a[Math.floor(dr()*a.length)];
// a material copy that is not merged with the original (clone() copies userData.sbid)
const own=(m,col)=>{ const c=m.clone(); delete c.userData.sbid; if(col!=null) c.color=new THREE.Color(col); return c; };
const _cl={}; const cloth=c=>_cl[c]||(_cl[c]=SM({map:clothTex(c).map,roughness:1}));
const SOOT=own(MAT.slate,0x4a4246), STONE_D=own(MAT.stone,0x8a8488), RUST=own(MAT.metal,0xa86a48), HULL=own(MAT.plankD,0x9a8a78);
HULL.side=THREE.DoubleSide;
const DARKGLASS=MC(0x16161a), BRASS=SM({color:0xa08030,metalness:.5,roughness:.45}), GLASS_C=new THREE.MeshLambertMaterial({color:0xb8d0d8,transparent:true,opacity:.25,depthWrite:false});
// the way a frame's local direction points in the world (a sign plane faces +z, a person looks down +z)
const face=(fr,lx,lz)=>{ const a=fr.world(0,0,0), b=fr.world(lx,0,lz); return Math.atan2(b.x-a.x,b.z-a.z); };
const solidL=(fr,lx,lz,w,d,ry,top=null)=>{ const p=fr.world(lx,0,lz); return addSolid(p.x,p.z,w,d,ry,top); };
const think=line=>()=>say('',['<i>('+line+')</i>']);
const spot=(id,p,r,label,act)=>DUNMERE.spots[id]=addInteract({pos:p,r,label:()=>label,act});
function putSign(fr,text,w,h,lx,ly,lz,dir,o={}){ const m=sign(text,w,h,o); m.position.copy(fr.world(lx,ly,lz)); m.rotation.y=dir; scene.add(m); return m; }
// a small lantern : iron cage, glass, a bracket going back along local -z (towards the wall)
function lamp(fr,x,y,z,lit=true,ry=0,arm=.3){ const f=fr.sub(x,y,z,ry);
  if(arm) f.box(.04,.04,arm,MAT.iron,0,.16,-arm/2);
  f.box(.24,.04,.24,MAT.iron,0,.13,0); f.box(.22,.04,.22,MAT.iron,0,-.15,0); for(const a of[-1,1]) for(const b of[-1,1]) f.box(.03,.28,.03,MAT.iron,a*.1,0,b*.1);
  f.cone(.17,.14,MAT.iron,0,.22,0,4); f.box(.16,.24,.16,lit?MAT.lantern:DARKGLASS,0,0,0,0,0,0,0,false);
  const w=f.world(0,0,0); if(lit) lightSrc(w.x,w.y,w.z,0xff9a3a,22,1); return w; }
// textures drawn once
const POSTER=new THREE.MeshLambertMaterial({map:canvasTex(256,320,(g,W,H)=>{ g.fillStyle='#d8ccb0'; g.fillRect(0,0,W,H); speckle(g,W,H,900,.12,false,2);
  g.fillStyle='#2a1a10'; g.textAlign='center'; g.textBaseline='middle';
  for(const [t,y,s] of [['BY ORDER',40,34],['OF THE KING',76,28],['CURFEW AT TEN',206,24],['FABRIC SOLD AFTER DARK',236,18],['IS CONTRABAND',262,22]]){ fitFont(g,t,W*.84,s); g.fillText(t,W/2,y); }
  g.beginPath(); g.moveTo(W/2-38,170); g.lineTo(W/2-38,128); g.lineTo(W/2-19,146); g.lineTo(W/2,118); g.lineTo(W/2+19,146); g.lineTo(W/2+38,128); g.lineTo(W/2+38,170); g.closePath(); g.fill();
  g.fillStyle='#7a1a14'; g.beginPath(); g.arc(W*.78,H-24,13,0,6.3); g.fill(); g.strokeStyle='rgba(0,0,0,.45)'; g.lineWidth=6; g.strokeRect(3,3,W-6,H-6); })});
const KINGBAN=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,alphaTest:.5,map:canvasTex(128,320,(g,W,H)=>{ g.clearRect(0,0,W,H);
  const body=()=>{ g.beginPath(); g.moveTo(0,0); g.lineTo(W,0); g.lineTo(W,H); g.lineTo(W/2,H-34); g.lineTo(0,H); g.closePath(); };
  body(); g.fillStyle='#6e6e72'; g.fill(); g.save(); body(); g.clip(); for(let y=0;y<H;y+=3){ g.fillStyle='rgba(0,0,0,.08)'; g.fillRect(0,y,W,1); } folds(g,W,H,14,.2); g.restore();
  g.strokeStyle='#c8c4bc'; g.lineWidth=5; g.beginPath(); g.moveTo(8,8); g.lineTo(W-8,8); g.lineTo(W-8,H-14); g.lineTo(W/2,H-44); g.lineTo(8,H-14); g.closePath(); g.stroke();
  g.fillStyle='#d8d4cc'; const cx=W/2, cy=H*.4; g.beginPath(); g.moveTo(cx-34,cy+22); g.lineTo(cx-34,cy-16); g.lineTo(cx-17,cy+2); g.lineTo(cx,cy-26); g.lineTo(cx+17,cy+2); g.lineTo(cx+34,cy-16); g.lineTo(cx+34,cy+22); g.closePath(); g.fill();
  g.fillRect(cx-36,cy+26,72,8); for(const x of[-34,0,34]){ g.beginPath(); g.arc(cx+x,cy+(x?-20:-30),5,0,6.3); g.fill(); } })});
const NETM=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,alphaTest:.5,map:canvasTex(128,128,(g,W,H)=>{ g.clearRect(0,0,W,H); g.strokeStyle='#8a7a58'; g.lineWidth=2;
  for(let i=0;i<=W;i+=16){ g.beginPath(); g.moveTo(i,0); g.lineTo(i+8,H); g.stroke(); g.beginPath(); g.moveTo(0,i); g.lineTo(W,i+6); g.stroke(); } g.clearRect(70,40,30,26); },false)});
const MAPM=new THREE.MeshLambertMaterial({map:canvasTex(256,180,(g,W,H)=>{ g.fillStyle='#cdbd96'; g.fillRect(0,0,W,H); speckle(g,W,H,700,.12,false,2);
  g.fillStyle='#7a8a90'; g.beginPath(); g.moveTo(0,H); g.lineTo(0,H*.72); g.bezierCurveTo(W*.3,H*.82,W*.6,H*.66,W,H*.8); g.lineTo(W,H); g.fill();
  g.strokeStyle='#5a3a20'; g.lineWidth=3; g.beginPath(); g.moveTo(W*.52,H*.72); g.bezierCurveTo(W*.46,H*.5,W*.56,H*.3,W*.5,H*.04); g.stroke(); g.lineWidth=2; g.beginPath(); g.moveTo(W*.5,H*.42); g.lineTo(W*.12,H*.3); g.stroke();
  g.fillStyle='rgba(60,40,20,.55)'; for(let i=0;i<70;i++) g.fillRect(W*.2+Math.random()*W*.6,H*.1+Math.random()*H*.55,6,5);
  for(const c of['#a01c14','#1c4aa0','#d8c040','#a01c14','#2a7a2a','#a01c14']){ g.fillStyle=c; g.beginPath(); g.arc(W*.15+Math.random()*W*.7,H*.12+Math.random()*H*.55,4,0,6.3); g.fill(); }
  g.strokeStyle='#3a2414'; g.lineWidth=8; g.strokeRect(0,0,W,H); })});
const BLOBM=new THREE.MeshBasicMaterial({color:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
  map:canvasTex(64,64,(g)=>{ const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(0,0,0,.8)'); gr.addColorStop(.5,'rgba(0,0,0,.55)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); },false)});
const BLOBG=new THREE.PlaneGeometry(1.15,1.15).rotateX(-Math.PI/2);

// ---------- people : a body, a round shadow, a solid, one placeholder line (phase 3 replaces talk.act)
function npc(id,name,look,x,z,h,line,{y=null,solid=true,talkAt=null,r=2.3,label=null}={}){
  const g=makeFolk(look), gy=y??hAt(x,z); g.position.set(x,gy,z); g.rotation.y=h; compactRig(g); scene.add(g);
  const blob=new THREE.Mesh(BLOBG,BLOBM); blob.position.y=.04; blob.renderOrder=1; blob.userData.blob=true; g.add(blob);
  const n={id,name,g,h,h0:h,line,blob,off:false,solid:solid?addSolid(x,z,.8,.8):null};
  n.talk=addInteract({pos:talkAt||V3(x,gy,z),r,label:()=>label||('Talk to '+name),act:()=>say(name,[n.line])});
  DUNMERE.npcs[id]=n; DUNMERE.list.push(n); return n; }
// a thing in the right hand (same socket use as the Ironroot dwarves' hammers)
function inHand(n,obj){ const u=n.g.userData; if(!u.hands) return; obj.rotation.x=Math.PI/2; obj.position.set(0,-.07,.01); u.hands[1].add(obj); }
const LOOKS={
  vendor:{female:true,skin:0xd8a882,hair:0x4a3020,hairStyle:'bun',age:1,top:'dress',topC:0x5a4a3a,fab:'twill',tabard:0x8a7a5a,belt:0x3a2a1a,hat:'coif',hatC:0x7a3a2a,bottom:'hose',botC:0x3a2a20,feet:'boots',dirt:.45},
  gideon:{skin:0xe0b494,hair:0x8a8680,hairStyle:'messy',age:2,build:'thin',hgt:.93,hunch:.28,top:'tunic',topC:0x2a3a5a,fab:'denim',belt:0x1a1410,bottom:'hose',botC:0x2a3a5a,feet:'boots',dirt:.35},
  agathe:{female:true,skin:0xe0b494,hair:0x9a968e,hairStyle:'bun',age:2,build:'big',wide:1.18,top:'dress',topC:0x5e5244,fab:'twill',ragged:true,trim:0x7a3a2a,belt:0x2a1a10,bottom:'hose',botC:0x2a2420,feet:'boots'},
  tobin:{skin:0xd89070,hair:0x8a8680,hairStyle:'bald',beard:'stubble',age:1,build:'big',top:'tunic',topC:0x6e6a66,fab:'twill',ragged:true,belt:0x3a2a1a,bottom:'hose',botC:0x4a4440,feet:'boots'},
  dagny:{female:true,skin:0xe0b494,hair:0xd8b860,hairStyle:'braid',hgt:.74,wide:1.3,deep:1.16,headS:1.12,build:'big',top:'tunic',topC:0x6a4a34,fab:'leather',tabard:0x4a2e1a,belt:0x1a1410,trim:0xc8a040,bottom:'hose',botC:0x2a2420,feet:'boots',dirt:.55},
  lucan:{skin:0xe8c4a4,hair:0x161412,hairStyle:'messy',age:1,build:'thin',top:'tunic',topC:0x3a1a3a,fab:'silk',trim:0xc8a040,belt:0x1a1010,bottom:'hose',botC:0x1e1a1a,feet:'boots'},
  crier:{skin:0xd8a882,hair:0x2a1d14,hairStyle:'short',beard:'full',age:1,top:'tunic',topC:0x6e6e72,fab:'twill',tabard:0x4a4a52,trim:0xc8c4bc,belt:0x1a1410,bottom:'hose',botC:0x3a3a40,feet:'boots',hat:'coif',hatC:0x3a3a40},
  quill:{skin:0xe0b494,hair:0x9a968e,hairStyle:'bald',beard:'stubble',age:2,build:'thin',hunch:.15,top:'tunic',topC:0x5a3a24,fab:'corduroy',belt:0x2a1a10,trim:0x8a6a3a,bottom:'hose',botC:0x4a3020,feet:'boots'},
};

// ---------- props
function stallFrame(f,tarp,w=2.9,d=1.7){ for(const sx of[-1,1]) for(const sz of[-1,1]){ const h=sz<0?2.65:2.35; f.box(.12,h,.12,MAT.beam,sx*(w/2-.05),h/2,sz*(d/2),0,dR(-.04,.04),0,dR(-.04,.04)); }
  f.box(w,.1,1.0,MAT.plankG,0,.92,d/2-.55,1); f.box(w,.85,.06,MAT.plankD,0,.46,d/2+.02,1);
  f.box(w+.4,.04,d+.6,cloth(tarp),0,2.52,0,0,-.17,0,dR(-.05,.05)); f.box(dR(.6,1.1),.03,dR(.4,.7),cloth(dPick([0x4a4238,0x3a3a36,0x5a4a3a])),dR(-.8,.8),2.57,dR(-.3,.3),0,-.17,dR(-.4,.4),0); }
function ragStack(f,x,y,z,n=4){ for(let k=0;k<n;k++) f.box(dR(.36,.46),.07,dR(.26,.32),cloth(dPick([0x6e6a66,0x5a4a3a,0x4a4a52,0x7a6a50,0x3a3430,0x6a4a3a])),x+dR(-.03,.03),y+.035+k*.07,z,0,0,dR(-.2,.2),0); }
function ragPile(f,x,z,s=1){ for(let k=0;k<5;k++) f.geo(G('dmrag',()=>{ const g=new THREE.SphereGeometry(.5,7,5); g.scale(1,.55,.9); return jitter(g,.12); }),cloth(dPick([0x6e6a66,0x5a4a3a,0x4a4a52,0x7a6a50,0x6a2a24,0x2a3a4a,0x8a7a5a])),x+dR(-.5,.5)*s,dR(.15,.4)*s,z+dR(-.5,.5)*s,0,dR(0,6),0,s*dR(.8,1.2),s*dR(.8,1.2),s*dR(.8,1.2)); }
function scissors(f,x,y,z){ f.box(.025,.3,.02,MAT.iron,x-.03,y,z,0,0,0,.35); f.box(.025,.3,.02,MAT.iron,x+.03,y,z,0,0,0,-.35); for(const s of[-1,1]) f.geo(G('dmring',()=>new THREE.TorusGeometry(.04,.01,4,8)),MAT.iron,x+s*.09,y-.17,z); }
// a small sewing machine (in the glass case)
function machineProp(f,x,y,z,col){ const m=MC(col); f.box(.4,.05,.2,MAT.plankD,x,y+.025,z); f.box(.08,.22,.13,m,x+.14,y+.16,z); f.box(.36,.08,.12,m,x,y+.3,z); f.box(.07,.14,.1,m,x-.15,y+.2,z); f.geo(cylGeo(.06,.06,.03,10),MAT.iron,x+.2,y+.3,z,0,0,Math.PI/2); }
// the treadle machine : cast iron legs, wooden top, flywheel and pedal
function treadle(f,x,z,ry){ const t=f.sub(x,0,z,ry);
  for(const s of[-1,1]){ t.box(.05,.72,.42,MAT.iron,s*.38,.36,0); t.box(.05,.05,.42,MAT.iron,s*.38,.12,0); }
  t.box(.9,.05,.48,MAT.plankD,0,.75,0); t.box(.8,.04,.04,MAT.iron,0,.12,-.18); t.box(.5,.03,.26,MAT.iron,0,.14,.06,0,-.18,0,0);
  t.geo(cylGeo(.22,.22,.04,14),MAT.iron,.43,.42,0,0,0,Math.PI/2); t.box(.01,.45,.01,MC(0x3a2a1a),.36,.62,0,0,0,0,.18);
  const hm=MC(0x161616); t.box(.36,.06,.14,hm,0,.8,0); t.box(.08,.24,.13,hm,.14,.92,0); t.box(.38,.09,.12,hm,0,1.06,0); t.box(.07,.15,.1,hm,-.16,.95,0); t.geo(cylGeo(.07,.07,.03,10),MC(0x8a7a50),.21,1.06,0,0,0,Math.PI/2); }

// ======================================================================= THE LOW MARKET (LOWMKT, the old Rag Hut yard)
{ const y0=hAt(LOWMKT.x,LOWMKT.z), M=new Frame(LOWMKT.x,y0,LOWMKT.z,LOWMKT.ry);
  M.geo(new THREE.PlaneGeometry(15.4,12.4).rotateX(-Math.PI/2),wmat(dirtTex(),4,3,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),0,.03,0,0,0,0,1,1,1,false);
  // --- Thrupp's Machine Stall (Gideon Thrupp) : the first task of the game
  const ms=M.sub(-4.4,0,-4.7,0); DUNMERE.pos.machineStall=ms.world(0,0,1.9);
  for(const sx of[-1,1]) for(const sz of[-1,1]){ const h=sz<0?2.85:2.6; ms.box(.14,h,.14,MAT.beam,sx*1.72,h/2,sz*1.3,0); }
  ms.box(3.5,2.5,.08,MAT.plankG,0,1.25,-1.3,1.4); for(const sx of[-1,1]) ms.box(.06,1.1,2.6,MAT.plankG,sx*1.74,.55,0,1.4);
  ms.box(3.5,.1,.62,MAT.plank,0,.95,.95,1); ms.box(3.5,.88,.06,MAT.plankD,0,.46,1.26,1);
  ms.box(4.0,.05,3.3,cloth(0x3a4450),0,2.8,0,0,-.12,0,0); ms.box(4.0,.4,.03,cloth(0x3a4450),0,2.58,1.66,0);
  // the glass case (electric machines, behind glass) and the price tags
  ms.box(2.4,.3,.6,MAT.plankD,0,.15,-.86,1); ms.box(2.4,1.3,.6,GLASS_C,0,.95,-.86,0,0,0,0,false); ms.box(2.4,.04,.58,MAT.plankD,0,.92,-.86,1);
  for(const sx of[-1,1]) for(const sz of[-1,1]) ms.box(.04,1.3,.04,MAT.iron,sx*1.18,.95,-.86+sz*.29); ms.box(2.44,.05,.64,MAT.iron,0,1.62,-.86);
  machineProp(ms,-.65,.3,-.86,0xd8ccb0); machineProp(ms,.65,.3,-.86,0x2a2a2e); machineProp(ms,0,.94,-.86,0x6a1a14);
  for(const [t,x,y] of [['$600',-.65,.36],['$4000',.65,.36],['$25000',0,1.0]]) putSign(ms,t,.26,.1,x,y,-.55,face(ms,0,1),{bg:'#e8dcc0',fg:'#2a1a10',wood:false});
  for(let k=0;k<5;k++) scissors(ms,-1.4+k*.32,2.0,-1.24);
  ms.box(.5,.3,.3,MAT.iron,1.3,1.15,.95); ms.box(.04,.04,.4,MAT.iron,-1.2,1.02,.95);   // a toolbox, a screwdriver
  treadle(ms,-1.0,1.85,.25); putSign(ms,'$40',.2,.1,-1.0,.8,2.12,face(ms,0,1)+.25,{bg:'#e8dcc0',fg:'#2a1a10',wood:false});
  putSign(ms,'THRUPP · MACHINES · SCISSORS · REPAIRS',3.4,.4,0,2.36,1.34,face(ms,0,1),{bg:'#2a1c12',fg:'#e8d8b0'});
  putSign(ms,'MACHINES',1.2,.32,-1.8,1.95,.2,face(ms,-1,0),{bg:'#2a1c12',fg:'#e8d8b0'});
  lamp(ms,1.72,2.2,1.48,true,0,.18);
  solidL(ms,0,0,3.7,2.9,LOWMKT.ry); { const p=ms.world(-1.0,0,1.85); addSolid(p.x,p.z,1.0,.6,LOWMKT.ry); DUNMERE.pos.treadle=V3(p.x,y0,p.z); }
  spot('treadle',ms.world(-1.0,0,2.6).setY(y0),1.6,'Treadle machine, $40',think('A treadle machine. Forty dollars on the tag. Gideon watches your hands.'));
  { const p=ms.world(.25,0,.15); npc('gideon','Gideon Thrupp',LOOKS.gideon,p.x,p.z,face(ms,0,1),'Eh? A customer. Mind the treadle, she bites.',{solid:false,talkAt:ms.world(.3,0,1.9).setY(y0),r:2.2}); }
  // --- the vegetable seller's stall (scene 1 starts here)
  const vs=M.sub(-4.4,0,4.7,Math.PI); stallFrame(vs,0x4a3a2a);
  for(let k=0;k<3;k++){ const bx=-.95+k*.95; vs.cyl(.26,.22,.2,MAT.plankD,bx,1.07,.4,10,1,true);
    for(let j=0;j<7;j++){ const x=bx+dR(-.14,.14), z=.4+dR(-.14,.14);
      if(k===0) vs.geo(coneGeo(.035,.22,5),MC(0xc8602a),x,1.18,z,0,dR(0,6),Math.PI/2); else if(k===1) vs.geo(G('dmcab',()=>jitter(new THREE.IcosahedronGeometry(.11,0),.03)),MC(0x4a6a2a),x,1.19,z); else vs.geo(G('dmpot',()=>jitter(new THREE.DodecahedronGeometry(.06,0),.02)),MC(0x8a6a3a),x,1.16,z); } }
  sack(vs,1.75,0,.4); sack(vs,-1.7,0,-.2); crate(vs,-1.75,0,.45,.5,.3);
  lamp(vs,1.4,2.2,.88,true,0,.15); solidL(vs,0,0,3.0,1.9,LOWMKT.ry+Math.PI); DUNMERE.pos.vendorStall=vs.world(0,0,1.5).setY(y0);
  { const p=vs.world(0,0,-.45); npc('vendor','Vegetable seller',LOOKS.vendor,p.x,p.z,face(vs,0,1),"Carrots don't sell themselves. Neither do rags.",{solid:false,talkAt:DUNMERE.pos.vendorStall,r:2.2}); }
  // --- three poor stalls : rags, junk, pots and tools (grey and brown tarps)
  { const a=M.sub(1.3,0,-4.7,0); stallFrame(a,0x5a5652); for(let k=0;k<5;k++) ragStack(a,-1.1+k*.55,.97,.3,2+Math.floor(dr()*3)); ragPile(a,-1.65,1.1,.45); solidL(a,0,0,3.0,1.9,LOWMKT.ry); lamp(a,-1.4,2.2,.88,true,0,.15); }
  { const b=M.sub(1.3,0,4.7,Math.PI); stallFrame(b,0x4a3a2a); for(let k=0;k<4;k++) b.cyl(.13,.11,.16,MAT.iron,-1+k*.6,1.05,.35,8); b.geo(G('dmcoil',()=>new THREE.TorusGeometry(.18,.05,5,10)),MAT.rope,.9,1.0,.15,Math.PI/2,0,0);
    for(let k=0;k<3;k++) b.box(.14,.2,.3,MC(0x2a1c12),-1.1+k*.25,1.07,.05); crate(b,1.75,0,0,.55,.2); solidL(b,0,0,3.0,1.9,LOWMKT.ry+Math.PI); }
  { const c=M.sub(6.7,0,4.7,Math.PI); stallFrame(c,0x6a6258); for(let k=0;k<4;k++){ c.box(.05,.3,.05,MAT.beam,-1+k*.6,1.1,.3,0,0,0,.4); c.box(.12,.08,.05,MAT.iron,-1+k*.6+.06,1.24,.3); }
    ragStack(c,1.0,.97,.3,3); sack(c,-1.7,0,.3); solidL(c,0,0,3.0,1.9,LOWMKT.ry+Math.PI); }
  // a second fire barrel (04_town already left one in the aisle), crates, sacks
  { const p=M.world(-1.0,0,0); barrel(new Frame(p.x,y0,p.z,0),0,0,0,true); addSolid(p.x,p.z,.7,.7); }
  crate(M,-7.2,0,-1.6,.6,.4); crate(M,-7.2,.6,-1.6,.45,.1); sack(M,-7.0,0,-.7); crate(M,7.4,0,-5.6,.6,.2); sack(M,7.2,0,-4.6);
  { const p=M.world(-7.2,0,-1.6); addSolid(p.x,p.z,.9,.9); }
  // the hero's selling spot (a blanket on the ground) : phase 3 puts the selling scene here
  M.box(1.7,.025,1.15,cloth(0x6a2a24),7.0,.045,-.4,0,0,.25,0,false); M.box(1.5,.03,.08,cloth(0xd8ccb0),7.0,.06,-.4,0,0,.25,0,false);
  DUNMERE.pos.pitch=M.world(7.0,0,-.4).setY(y0);
  // the one neon of the market (section 20 : very few neons) : pink, on a post at the road side
  { const p=M.sub(-7.3,0,-2.4,0); p.cyl(.07,.09,3.4,MAT.beam,0,1.7,0,6); p.box(.08,.5,.08,MAT.iron,0,3.1,0);
    const o={bg:'#120a10',fg:'#ff4fa0',glow:1.7,wood:false,font:'Tinos,"Times New Roman",serif'};
    const a=putSign(p,'LOW MARKET',1.9,.42,-.07,2.9,0,face(p,-1,0),o), b=putSign(p,'LOW MARKET',1.9,.42,.07,2.9,0,face(p,1,0),o); b.material=a.material;
    const w=p.world(0,2.9,0); DUNMERE.neon={mat:a.material,k:1.7,src:lightSrc(w.x,w.y,w.z,0xff4fa0,9,0),off:0}; addSolid(w.x,w.z,.3,.3); }
  // Tobin waits at the market, by the fire
  { const p=M.world(3.6,0,.2); npc('tobin','Tobin',LOOKS.tobin,p.x,p.z,face(M,-1,0),'Grey wool my whole life. How much?'); }
}

// ======================================================================= THE HOARD HOUSE (Mother Agathe) : tiny and crooked outside
{ const y0=hAt(HOARD.x,HOARD.z), H=new Frame(HOARD.x,y0,HOARD.z,HOARD.ry), B=H.sub(-2.6,0,0,.03), bry=HOARD.ry+.03;
  const wall=MAT.plankG;
  // ground floor : 6.8 x 6.0, walls 2.9, patched with tin
  for(const s of[-1,1]){ B.box(6.8,2.9,.14,wall,0,1.45,s*3,1.4); B.box(.14,2.9,6,wall,s*3.4,1.45,0,1.4); }
  for(const [x,z] of [[-3.4,-3],[-3.4,3],[3.4,-3],[3.4,3]]) B.box(.2,3.0,.2,MAT.beam,x,1.5,z);
  for(let k=0;k<7;k++){ const s=dPick([-1,1]); if(dr()<.5) B.box(dR(.5,1.1),dR(.4,.8),.04,dPick([MAT.metal,RUST,MAT.plankD]),dR(-2.6,2.6),dR(.4,2.4),s*3.08,1); else B.box(.04,dR(.4,.8),dR(.5,1.1),dPick([MAT.metal,RUST]),s*3.48,dR(.4,2.4),dR(-2.4,2.4),1); }
  // the upper floor juts out and leans the other way ; rusty tin roof, a leaning chimney
  const U=B.sub(.15,2.9,0,-.06); U.box(7.3,.18,6.5,MAT.beam,0,.09,0); U.box(7.2,2.3,6.4,MAT.plasterD,0,1.33,0,1.6);
  const R=U.sub(0,0,0,.04), rise=Math.tan(.62)*3.2; gableRoof(R,7.2,6.4,2.48,.62,RUST,.4,.12);
  for(const s of[-1,1]) R.geo(gableGeo(6.4,rise),wall,s*3.6,2.48,0,0,s*Math.PI/2,0);
  R.box(.7,2.2,.7,STONE_D,-2.2,3.6,1.4,0,0,0,.09); R.box(.8,.12,.8,MAT.stone,-2.1,4.7,1.4,0,0,0,.09); { const w=R.world(-2.05,4.85,1.4); SMOKERS.push({x:w.x,y:w.y,z:w.z,t:0}); }
  // windows stuffed with cloth (6.6 : windows blocked by linen)
  const win=(f,x,y,z,ry)=>{ const w=f.sub(x,y,z,ry); w.box(.95,.85,.08,MAT.plankD,0,0,0); w.box(.75,.66,.1,MAT.dark,0,0,.01);
    for(let k=0;k<3;k++) w.box(dR(.3,.5),dR(.25,.45),.12,cloth(dPick([0x6a2a24,0x8a7a5a,0x2a3a4a,0x6e6a66,0x5a3a5a])),dR(-.18,.18),dR(-.15,.15),.03+k*.01,0,dR(-.1,.1),0,dR(-.4,.4));
    if(dr()<.5) w.box(.16,dR(.5,.9),.03,cloth(dPick([0x8a7a5a,0x6a2a24])),dR(-.2,.2),-.55,.08,0,0,0,dR(-.1,.1)); };
  win(U,3.66,1.3,1.6,Math.PI/2); win(U,3.66,1.3,-.2,Math.PI/2); win(U,-3.66,1.3,0,-Math.PI/2); win(U,.8,1.3,3.26,0); win(U,-1.6,1.3,-3.26,Math.PI);
  win(B,3.48,1.35,1.9,Math.PI/2); win(B,-.6,1.3,3.08,0); win(B,1.2,1.3,-3.08,Math.PI);
  // the outside staircase along the front, the low front door under it, a lit lantern hanging under the landing
  const sx=4.45, z0=3.6, z1=-1.8, top=2.9, n=9;
  for(let i=0;i<n;i++) B.box(1.0,.06,.56,MAT.plank,sx,(i+1)*top/n,z0-(i+.5)*(z0-z1)/n,1);
  const L=Math.hypot(z0-z1,top), an=Math.atan2(top,z0-z1);
  for(const s of[-.5,.5]) B.box(.08,.24,L,MAT.beam,sx+s,top/2-.1,(z0+z1)/2,0,an,0,0);
  B.box(.06,.06,L,MAT.beam,sx+.52,top/2+.85,(z0+z1)/2,0,an,0,0); for(let i=1;i<n;i+=3) B.box(.06,.9,.06,MAT.beam,sx+.52,(i+1)*top/n+.45,z0-(i+.5)*(z0-z1)/n);
  B.box(1.0,.1,1.3,MAT.plank,sx,top,-2.45,1); for(const z of[-1.85,-3.05]) B.box(.14,top,.14,MAT.beam,sx+.45,top/2,z);
  B.geo(archGeo(.95,1.55),MAT.dark,3.49,0,-.7,0,Math.PI/2,0); B.box(.08,1.62,1.12,MAT.plankD,3.45,.81,-.7,0);
  U.geo(archGeo(.9,1.8),MAT.dark,3.67,.05,-2.45,0,Math.PI/2,0);
  B.box(.02,.3,.02,MAT.iron,3.95,2.45,-1.55); lamp(B,3.95,2.15,-1.55,true,0,0); DUNMERE.pos.hoardDoor=B.world(4.35,0,-.7).setY(y0);
  // the back door (open at night, 6.7) : an unlit lantern
  B.geo(archGeo(.95,1.7),MAT.dark,-3.49,0,1.3,0,-Math.PI/2,0); B.box(.08,1.78,1.1,MAT.plankD,-3.45,.89,1.3,0);
  lamp(B,-3.72,2.15,1.3,false,-Math.PI/2,.25); DUNMERE.pos.hoardBack=B.world(-4.2,0,1.3).setY(y0);
  // the yard : rag piles, bins, a hand cart, the painted sign at the gate
  ragPile(H,6.4,-3.9,1.1); ragPile(H,5.0,-4.9,.9); ragPile(H,6.1,3.2,1.0);
  for(const [x,z] of [[2.2,-4.6],[3.0,-4.9]]){ H.cyl(.36,.32,.95,MAT.metal,x,.48,z,10,1); H.cyl(.38,.38,.05,MAT.iron,x,.95,z,10); }
  { const c=H.sub(6.5,0,.9,.4); c.box(1.2,.3,.8,MAT.plankD,0,.55,0,1); for(const s of[-1,1]) c.geo(cylGeo(.32,.32,.06,10),MAT.plankD,0,.32,s*.45,Math.PI/2,0,0); c.box(.06,.06,1.2,MAT.beam,-.8,.62,0,0,0,Math.PI/2,0); ragPile(c,0,0,.45); }
  for(const z of[1.5,4.5]) H.box(.18,2.7,.18,MAT.beam,7.3,1.35,z); H.box(.1,.1,3.2,MAT.beam,7.3,2.6,3.0);
  putSign(H,'THE HOARD HOUSE · MOTHER AGATHE',3.0,.55,7.42,2.2,3.0,face(H,1,0),{bg:'#3a1a14',fg:'#e8d8b0'}); putSign(H,'THE HOARD HOUSE · MOTHER AGATHE',3.0,.55,7.18,2.2,3.0,face(H,-1,0),{bg:'#3a1a14',fg:'#e8d8b0'});
  { const a=H.sub(4.9,0,1.4,Math.PI/2); a.box(.6,.8,.04,MAT.dark,0,.55,.12,0,.18,0,0); a.box(.6,.8,.04,MAT.dark,0,.55,-.12,0,-.18,0,0); putSign(a,'BINS INSIDE',.5,.3,0,.62,.155,face(a,0,1)-.18,{bg:'#141414',fg:'#d8d0c0',wood:false}); }
  // solids
  solidL(B,0,0,7.5,6.9,bry,y0+8); solidL(B,sx,2.4,1.1,2.4,bry); solidL(B,sx+.45,-2.45,.3,1.4,bry);
  for(const [x,z,w] of [[6.4,-3.9,1.6],[5.0,-4.9,1.3],[6.1,3.2,1.5],[2.6,-4.75,1.5],[6.5,.9,1.4]]) solidL(H,x,z,w,w,HOARD.ry);
  for(const z of[1.5,4.5]) solidL(H,7.3,z,.3,.3,HOARD.ry); solidL(H,4.9,1.4,.5,.7,HOARD.ry);
  spot('hoardDoor',DUNMERE.pos.hoardDoor,1.7,'The Hoard House',think('The low door is shut. Mother Agathe is out in the yard.'));
  spot('hoardBack',DUNMERE.pos.hoardBack,1.7,'Back door',think('Locked. Something shifts behind it, soft, like a pile of coats. Not now.'));
  { const p=H.world(4.3,0,-1.9); const a=npc('agathe','Mother Agathe',LOOKS.agathe,p.x,p.z,face(H,1,0),"BINS! Three a dig! Nobody cries at Agathe's!");
    const u=a.g.userData; if(u.head){ const c=part(G('dmcig',()=>new THREE.CylinderGeometry(.006,.006,.07,4)),MC(0xe8e0d0),.03,-.075,.1,u.head,false); c.rotation.set(Math.PI/2-.2,0,.3); } }
}

// ======================================================================= DAGNY'S ROLLING FORGE : a 10 x 8 stone room, open on the street
{ const y0=hAt(FORGE.x,FORGE.z), F=new Frame(FORGE.x,y0,FORGE.z,FORGE.ry), ry=FORGE.ry;
  // walls (the barn door is in the -x wall, facing the King's Road)
  F.box(.6,4,8,STONE_D,4.7,2,0,1.6); for(const s of[-1,1]) F.box(10,4,.6,STONE_D,0,2,s*3.7,1.6);
  for(const s of[-1,1]) F.box(.6,4,1.5,STONE_D,-4.7,2,s*2.95,1.6); F.box(.6,.6,4.4,STONE_D,-4.7,3.7,0,1.6); F.box(.24,.3,4.9,MAT.beam,-5.05,3.32,0);
  for(const s of[-1,1]) F.geo(gableGeo(8.0,Math.tan(.55)*4),STONE_D,s*4.7,4,0,0,s*Math.PI/2,0);
  F.box(9.2,.06,6.8,MAT.rubble,0,.03,0,1.5);
  // the barn door leaves, swung open against the wall
  for(const s of[-1,1]){ F.box(.1,3.3,2.2,MAT.plankD,-5.1,1.65,s*3.3,1.4); F.box(.06,.16,2.5,MAT.beam,-5.18,1.65,s*3.3,0,s*.9,0,0); for(const y of[.5,2.8]) F.box(.06,.14,2.2,MAT.beam,-5.18,y,s*3.3); }
  // the roof (sooty slate) is a real mesh : it hides while you stand inside (in-place cutaway)
  { const roof=new THREE.Group(), d=8, half=d/2+.45, pitch=.55, rise=Math.tan(pitch)*(d/2), slope=half/Math.cos(pitch);
    const add=(geo,mat,x,y,z,rx)=>{ const m=new THREE.Mesh(geo,mat); m.matrixAutoUpdate=false; m.matrix.copy(F.local(x,y,z,rx,0,0)); m.castShadow=true; m.receiveShadow=true; roof.add(m); };
    for(const s of[-1,1]) add(boxGeo(10.9,.16,slope,1.6),SOOT,0,4+rise-Math.tan(pitch)*half/2+.05,s*half/2,s*pitch);
    add(boxGeo(11,.22,.3,0),MAT.beam,0,4+rise+.12,0,0); scene.add(roof);
    DUNMERE.roofs.push({g:roof,fr:F,ry,hw:5.2,hd:4.2}); }
  // the rolling forge : an iron cart under a hood, its fire, the flue through the roof
  { const c=F.sub(2.4,0,-1.7,0); c.box(2.0,.7,1.2,MAT.iron,0,.85,0); for(const sx of[-1,1]) for(const sz of[-1,1]) c.geo(cylGeo(.38,.38,.12,12),MAT.plankD,sx*.7,.38,sz*.66,Math.PI/2,0,0);
    c.box(1.4,.15,.9,MAT.iron,0,1.28,0); c.box(1.2,.08,.7,MAT.ember,0,1.37,0,0,0,0,0,false);
    for(let k=0;k<8;k++) c.geo(G('dmcoal',()=>jitter(new THREE.IcosahedronGeometry(.07,0),.03)),MC(0x141214),dR(-.5,.5),1.43,dR(-.28,.28));
    for(const s of[-1,1]) c.box(1.0,.06,.06,MAT.beam,-1.4,.9,s*.4); c.box(.06,.06,.86,MAT.beam,-1.9,.9,0);
    c.box(.5,.16,.2,MAT.iron,.75,1.5,.45); c.geo(coneGeo(1.15,1.0,4,0),MAT.iron,0,2.9,0,0,Math.PI/4,0); c.cyl(.18,.18,4.6,MAT.iron,0,5.6,0,8); c.cone(.32,.3,MAT.iron,0,8.05,0,8);
    for(let k=0;k<3;k++) c.box(.03,.5,.03,MAT.iron,-.9+k*.12,1.0,.62,0,0,0,dR(-.2,.2));
    const e=c.world(0,1.45,0); FIRES.push({x:e.x,y:e.y,z:e.z,s:.75}); DUNMERE.forgeFire=lightSrc(e.x,e.y+.5,e.z,0xff3a1a,70,2);
    const t=c.world(0,8.1,0); SMOKERS.push({x:t.x,y:t.y,z:t.z,t:0}); DUNMERE.pos.forgeChimney=t; DUNMERE.pos.forgeFire=e; }
  // anvil on its stump, the quench tub (it smokes), weapons on the wall, nails in heaps, coal, a bench
  F.cyl(.32,.36,.55,MAT.plankD,.3,.275,-.2,9,1); F.box(.44,.1,.3,MAT.iron,.3,.6,-.2); F.box(.26,.14,.18,MAT.iron,.3,.72,-.2); F.box(.7,.16,.26,MAT.iron,.3,.87,-.2);
  F.geo(coneGeo(.09,.32,6),MAT.iron,.81,.87,-.2,0,0,-Math.PI/2); DUNMERE.pos.anvil=F.world(.3,0,-.2).setY(y0);
  F.cyl(.5,.46,.7,MAT.plankD,1.6,.35,2.2,12,1,true); for(const y of[.12,.58]) F.cyl(.51,.51,.05,MAT.iron,1.6,y,2.2,12); F.cyl(.47,.47,.02,MC(0x0a141a),1.6,.6,2.2,12);
  { const w=F.world(1.6,.8,2.2); SMOKERS.push({x:w.x,y:w.y,z:w.z,t:.5}); }
  F.box(.1,.1,5.6,MAT.beam,4.32,2.3,0);
  for(const [k,z] of [['club',-2.5],['axe',-1.7],['knife',-1.0],['spear',-.3],['hammer',.5],['club',1.2],['knife',1.8],['axe',2.5]]){ const x=4.3, y=1.75;
    if(k==='club'){ F.geo(cylGeo(.06,.03,.8,6),MAT.plankD,x,y,z); for(let i=0;i<4;i++) F.box(.012,.012,.08,MAT.iron,x-.06,y+.1+i*.07,z+dR(-.04,.04),0,0,Math.PI/2,0); }
    else if(k==='axe'){ F.geo(cylGeo(.025,.025,.85,5),MAT.beam,x,y,z); F.box(.04,.2,.22,MAT.iron,x-.02,y+.32,z+.1); }
    else if(k==='knife'){ F.box(.03,.42,.07,MAT.iron,x,y+.15,z); F.box(.04,.16,.06,MC(0x3a2414),x,y-.12,z); }
    else if(k==='spear'){ F.geo(cylGeo(.018,.02,1.9,5),MAT.beam,x,y+.2,z); F.geo(coneGeo(.05,.22,4),MAT.iron,x,y+1.26,z); }
    else { F.geo(cylGeo(.022,.026,.7,5),MAT.beam,x,y,z); F.box(.1,.12,.24,MAT.iron,x,y+.35,z); } }
  for(let i=0;i<4;i++) F.geo(G('dmshoe',()=>new THREE.TorusGeometry(.09,.018,4,8,Math.PI*1.4)),MAT.iron,-1.8+i*.5,2.3,3.37,0,0,Math.PI*.8);
  F.box(2.2,.08,.7,MAT.plank,-1.5,.9,2.95,1); for(const s of[-1,1]) F.box(.08,.9,.6,MAT.plankD,-1.5+s*1.0,.45,2.95); F.box(.2,.2,.3,MAT.iron,-2.3,1.04,2.9); F.box(.4,.06,.12,MAT.iron,-1.2,.97,2.8);
  for(const [x,z,r] of [[-.6,-2.6,.38],[.4,-2.95,.3]]) F.geo(coneGeo(r,r*.7,7),MAT.iron,x,r*.35,z); F.cyl(.28,.26,.7,MAT.plankD,-1.6,.35,-2.85,9,1); F.cyl(.26,.26,.04,MAT.iron,-1.6,.71,-2.85,9);
  F.geo(coneGeo(.7,.45,7),MC(0x141214),3.7,.22,1.7); F.box(.5,.26,.9,MC(0x4a2e1a),3.7,.75,-.5,0,0,0,.25);
  // the sign over the barn door, a lit lantern beside it
  putSign(F,'DAGNY · FORGE',2.6,.48,-5.2,3.85,0,face(F,-1,0),{bg:'#2a1210',fg:'#f0c8a0'});
  lamp(F,-5.2,2.7,-2.7,true,-Math.PI/2,.15); DUNMERE.pos.forgeDoor=F.world(-5.6,0,0).setY(y0);
  // solids : walls (the door stays open), the cart, the anvil, the tub, the bench, the heaps
  solidL(F,4.7,0,.6,8,ry,y0+6.5); for(const s of[-1,1]){ solidL(F,0,s*3.7,10,.6,ry,y0+6.5); solidL(F,-4.7,s*2.95,.6,1.5,ry,y0+6.5); solidL(F,-5.1,s*3.3,.2,2.2,ry); }
  solidL(F,2.1,-1.7,2.8,1.5,ry); solidL(F,.4,-.2,.9,.5,ry); solidL(F,1.6,2.2,1.05,1.05,ry); solidL(F,-1.5,2.95,2.3,.75,ry); solidL(F,-.6,-2.75,3.0,.8,ry); solidL(F,3.7,1.2,1.3,2.0,ry);
  { const p=F.world(-.9,0,.7); const d=npc('dagny','Dagny',LOOKS.dagny,p.x,p.z,face(F,-1,0),"A weapon? You've got the arms for it, I suppose. Dwarves forge, everyone else pays. It's always been that way.");
    inHand(d,makeHammer()); d.g.userData.hold=true; }
}

// ======================================================================= LUCAN'S PAWN : a narrow front, a barred window, a counter
{ const y0=hAt(PAWN.x,PAWN.z), P=new Frame(PAWN.x,y0,PAWN.z,PAWN.ry), ry=PAWN.ry;
  P.box(5.2,3.4,.2,MAT.plankG,0,1.7,-1.9,1.4); for(const s of[-1,1]) P.box(.2,3.4,4,MAT.plankG,s*2.5,1.7,0,1.4);
  P.box(2.6,3.4,.2,MAT.plankG,-1.3,1.7,2.0,1.4); P.box(.8,3.4,.2,MAT.plankG,2.2,1.7,2.0,1.4); P.box(1.8,1.0,.2,MAT.plankG,.9,.5,2.0,1.4); P.box(1.8,1.3,.2,MAT.plankG,.9,2.75,2.0,1.4);
  P.box(5,.06,3.8,MAT.plank,0,.03,0,1); P.box(5,.1,3.8,MAT.plankD,0,3.3,0,1);
  // what is behind the bars : shelves of pawned things
  for(const y of[.9,1.5,2.1]){ P.box(4.4,.05,.4,MAT.plankD,0,y,-1.6);
    for(let k=0;k<7;k++){ const x=-2+k*.6+dR(-.1,.1), r=dr();
      if(r<.3) P.geo(cylGeo(.11,.11,.05,12),BRASS,x,y+.15,-1.6,Math.PI/2,0,0); else if(r<.6) P.box(dR(.15,.3),dR(.1,.25),.22,MC(dPick([0x3a2414,0x5a3a20,0x2a2a30])),x,y+.1,-1.6); else P.cyl(.04,.06,dR(.15,.3),BRASS,x,y+.12,-1.6,8); } }
  P.geo(G('dmlute',()=>{ const g=new THREE.SphereGeometry(.2,8,6,0,Math.PI*2,0,Math.PI/2); g.scale(1,1,.45); return g; }),MC(0x8a5a2a),-1.9,2.6,-1.6,-Math.PI/2,0,0);
  // the door (shut : you deal at the window), the barred window and its ledge, the three brass balls
  P.box(1.0,2.05,.06,MAT.dark,-1.65,1.02,2.12); P.box(1.2,.1,.1,MAT.beam,-1.65,2.1,2.14); for(let k=0;k<6;k++) P.box(.04,.04,.03,MAT.iron,-1.95+(k%2)*.6,.5+Math.floor(k/2)*.55,2.16);
  for(let i=0;i<7;i++) P.box(.035,1.12,.035,MAT.iron,.08+i*.27,1.56,2.12); for(const y of[1.28,1.86]) P.box(1.86,.04,.04,MAT.iron,.9,y,2.12);
  P.box(1.95,.08,.38,MAT.plank,.9,1.0,2.26,1); for(const x of[.2,1.6]) P.box(.06,.25,.3,MAT.beam,x,.86,2.2);
  P.box(.06,.06,.8,MAT.beam,2.6,3.05,2.45); for(let k=0;k<3;k++){ P.box(.01,.3,.01,MAT.iron,2.6,2.85,2.15+k*.24); P.geo(G('dmball',()=>new THREE.SphereGeometry(.1,8,6)),BRASS,2.6,2.65,2.15+k*.24); }
  // a crooked upper floor, a shingle roof
  const U=P.sub(.1,3.4,0,.04); U.box(5.4,2.4,4.4,MAT.plasterD,0,1.2,0,1.6); for(const x of[-1.4,1.2]){ U.box(.7,.8,.06,MAT.winDark,x,1.3,2.21); U.box(.9,.08,.12,MAT.beam,x,.86,2.24); }
  gableRoof(U,5.4,4.4,2.4,.7,MAT.shingle,.35); for(const s of[-1,1]) U.geo(gableGeo(4.4,Math.tan(.7)*2.2),MAT.plasterD,s*2.7,2.4,0,0,s*Math.PI/2,0);
  putSign(P,"LUCAN'S PAWN",2.3,.45,-.2,3.12,2.14,face(P,0,1),{bg:'#1a2418',fg:'#d8c890'});
  lamp(P,.9,2.42,2.42,true,0,.32); DUNMERE.pos.pawnWindow=P.world(.9,0,2.9).setY(y0);
  solidL(P,0,.1,5.4,4.5,ry,y0+7);
  { const p=P.world(.9,0,1.15); npc('lucan','Lucan Pell',LOOKS.lucan,p.x,p.z,face(P,0,1),"I buy. I don't admire.",{solid:false,talkAt:DUNMERE.pos.pawnWindow,r:2.1}); }
}

// ======================================================================= THE DUNMERE VAULTS : an iron door half sunk under an old stone house
{ const y0=hAt(VAULTS.x,VAULTS.z), V=new Frame(VAULTS.x,y0,VAULTS.z,VAULTS.ry), ry=VAULTS.ry;
  V.box(6.8,3.4,3.8,STONE_D,0,1.7,-1.1,1.6); const Rf=V.sub(0,-.08,-1.1,.02); gableRoof(Rf,6.8,3.8,3.4,.6,MAT.slate,.3);
  for(const s of[-1,1]) Rf.geo(gableGeo(3.8,Math.tan(.6)*1.9),STONE_D,s*3.4,3.4,0,0,s*Math.PI/2,0);
  for(let k=0;k<4;k++){ const s=dPick([-1,1]), z=dR(.3,1.5); Rf.box(dR(.6,1.2),.05,dR(.4,.8),MAT.moss,dR(-2.6,2.6),3.4+Math.tan(.6)*(1.9-z)+.12,s*z,0,s*.6,0,0); }
  for(const x of[-2.2,2.3]){ V.box(.8,.7,.06,MAT.dark,x,2.1,.82); for(const r of[-.4,.4]) V.box(.95,.1,.05,MAT.plankD,x,2.1,.86,0,0,0,r); }
  V.geo(archGeo(1.8,2.25),MAT.stone,0,-.4,.83); V.geo(archGeo(1.3,1.95),MAT.iron,0,-.4,.86); for(let k=0;k<8;k++) V.box(.05,.05,.03,MAT.iron,-.45+(k%4)*.3,.2+Math.floor(k/4)*.7,.88);
  V.box(.06,.6,.06,MAT.iron,.42,.6,.9);
  // the stairwell : two low cheek walls, a step up from the street, three steps down to the door
  for(const s of[-1,1]) V.box(.3,.9,2.2,MAT.stone,s*1.05,.45,1.9,1.6);
  V.box(1.8,.3,.3,MAT.stone,0,.15,3.05,1); for(const [h,z] of [[.6,2.6],[.4,2.05],[.2,1.5]]) V.box(1.8,h,.55,MAT.stone,0,h/2,z,1);
  lamp(V,1.25,2.2,.98,true,0,.15);
  putSign(V,'THE DUNMERE VAULTS',1.7,.28,0,2.42,.85,face(V,0,1),{bg:'#3a3a3a',fg:'#c8c0b0',wood:false});
  ragPile(V,3.3,1.4,.5);
  solidL(V,0,-1.1,7.0,4.0,ry,y0+5); solidL(V,0,1.95,2.5,2.3,ry,y0+1);
  DUNMERE.pos.vaults=V.world(0,0,3.6).setY(y0);
  spot('vaults',DUNMERE.pos.vaults,2.0,'The Dunmere Vaults',think('An iron door, half sunk under the old house. Bolted from the inside. Something hums down there.'));
}

// ======================================================================= THE SEWER GRATE (6.7)
{ const y0=hAt(SEWER.x,SEWER.z), S=new Frame(SEWER.x,y0,SEWER.z,.3);
  S.box(1.5,.02,1.5,MAT.dark,0,.012,0,0,0,0,0,false);
  for(const s of[-1,1]){ S.box(1.56,.08,.1,MAT.iron,0,.04,s*.73); S.box(.1,.08,1.56,MAT.iron,s*.73,.04,0); }
  for(let i=-3;i<=3;i++) S.box(.05,.06,1.4,MAT.iron,i*.18,.04,0); S.box(1.4,.06,.05,MAT.iron,0,.045,0);
  SMOKERS.push({x:SEWER.x,y:y0+.2,z:SEWER.z,t:.2}); DUNMERE.pos.sewer=V3(SEWER.x,y0,SEWER.z);
  spot('sewer',DUNMERE.pos.sewer,1.8,'The sewer grate',think('Locked from below. For now.'));
}

// ======================================================================= THE LAND OFFICE (Master Quill, High Street) : a counter window, no inside
{ const y0=hAt(LANDOFFICE.x,LANDOFFICE.z), L=new Frame(LANDOFFICE.x,y0,LANDOFFICE.z,LANDOFFICE.ry), ry=LANDOFFICE.ry;
  const B=L.sub(-1,0,0,0);   // 7 deep (x) by 5 wide (z), the narrow gable on the street (+x)
  B.box(3.75,3.6,5,MAT.plaster,-1.625,1.8,0,1.6);   // the closed back part
  B.box(.25,3.6,.7,MAT.plaster,3.5,1.8,-2.15,1.6); B.box(.25,3.6,1.9,MAT.plaster,3.5,1.8,1.55,1.6); B.box(.25,.95,2.4,MAT.plaster,3.5,.475,-.6,1.6); B.box(.25,1.2,2.4,MAT.plaster,3.5,3.0,-.6,1.6);
  for(const s of[-1,1]) B.box(3.6,3.6,.2,MAT.plaster,1.85,1.8,s*2.4,1.6);
  for(const [z,w] of [[-2.45,.2],[-1.8,.15],[.6,.15],[2.45,.2]]) B.box(.3,3.7,w,MAT.beam,3.66,1.85,z); B.box(.3,.2,5.1,MAT.beam,3.66,3.6,0); B.box(.3,.16,5.1,MAT.beam,3.66,.95,0);
  // inside the counter window : registers up to the ceiling, the green lamp, the bell, the ledger, the city map with pins
  B.box(3.4,.06,4.6,MAT.plank,1.9,.03,0,1); B.box(3.4,.1,4.6,MAT.plankD,1.9,3.5,0,1);
  for(let r=0;r<6;r++){ const y=.3+r*.55; B.box(.4,.04,4.4,MAT.plankD,.45,y,0);
    for(let z=-2.1;z<2.1;){ const w=dR(.07,.13); B.box(.28,dR(.3,.44),w,MC(dPick([0x3a2414,0x5a1a14,0x2a3a24,0x1a1a1e,0x6a4a24,0x4a3a2a])),.45,y+.2,z+w/2); z+=w+.012; } }
  B.box(.7,.1,2.4,MAT.plank,3.1,.95,-.6,1); B.box(.06,.85,2.4,MAT.plankD,3.4,.47,-.6);
  B.cyl(.07,.09,.05,BRASS,3.0,1.03,-1.5,8); B.box(.02,.3,.02,BRASS,3.0,1.2,-1.5); B.box(.16,.1,.3,glowMat(0x0a3a1a,0x3aff7a,1.6),3.0,1.38,-1.5,0,0,0,0,false);
  { const w=B.world(3.1,1.3,-1.5); lightSrc(w.x,w.y,w.z,0x4aff8a,9,0); }
  B.geo(coneGeo(.06,.07,8),BRASS,3.15,1.04,.15); B.box(.4,.03,.3,MC(0xe8e0d0),3.0,1.015,-.5); B.box(.01,.01,.22,MC(0x1a1a1a),3.05,1.04,-.4,0,0,0,.6);
  B.geo(new THREE.PlaneGeometry(1.6,1.1),MAPM,1.9,2.3,-2.28,0,0,0,1,1,1,false);
  // upper floor (High Street windows may be lit : only the Low stays dark), slate roof, the sign
  const U=B.sub(.15,3.6,0,0); U.box(7.0,2.8,5.4,MAT.plaster,0,1.4,0,1.6); for(const z of[-1.4,1.4]){ U.box(.06,1.0,.7,MAT.winLit,3.51,1.5,z,0,0,0,0,false); U.box(.14,.08,.9,MAT.beam,3.52,.96,z); }
  for(const z of[-2.6,0,2.6]) U.box(.12,2.8,.16,MAT.beam,3.52,1.4,z); gableRoof(U,7.0,5.4,2.8,.78,MAT.slate,.4); for(const s of[-1,1]) U.geo(gableGeo(5.4,Math.tan(.78)*2.7),MAT.plaster,s*3.5,2.8,0,0,s*Math.PI/2,0);
  putSign(B,'LAND OFFICE · MASTER QUILL',3.6,.45,3.84,3.95,0,face(B,1,0),{bg:'#1e2a22',fg:'#e8d8b0'});
  lamp(B,3.82,2.6,2.25,true,Math.PI/2,.2);
  B.box(.06,2.05,.95,MAT.dark,3.64,1.03,1.55); B.box(.08,.08,.08,BRASS,3.7,1.0,1.2);
  solidL(B,.3,0,7.5,5.3,ry,y0+9); DUNMERE.pos.landCounter=B.world(4.5,0,-.6).setY(y0);
  { const p=B.world(2.35,0,-.6); npc('quill','Master Quill',LOOKS.quill,p.x,p.z,face(B,1,0),'Land, lots, roofs. Everything in Dunmere has a page in my books. Yours is still blank.',{solid:false,talkAt:DUNMERE.pos.landCounter,r:2.2}); }
}

// ======================================================================= THE CRIERS' PLATFORM (Market Square)
{ const y0=hAt(PLAZA.x,PLAZA.z), C=new Frame(PLAZA.x,y0,PLAZA.z,0);
  C.box(5,.15,4,MAT.plank,0,1.03,0,1); for(const s of[-1,1]){ C.box(5,1.0,.06,MAT.plankD,0,.5,s*2,1); C.box(.06,1.0,4,MAT.plankD,s*2.5,.5,0,1); }
  for(const sx of[-1,1]) for(const sz of[-1,1]) C.box(.2,1.1,.2,MAT.beam,sx*2.45,.55,sz*1.95);
  C.box(1.6,.37,.42,MAT.plank,0,.185,2.62,1); C.box(1.6,.74,.42,MAT.plank,0,.37,2.2,1);
  for(const [x,z] of [[-2.4,-1.9],[2.4,-1.9],[-2.4,1.9],[2.4,1.9],[-.9,1.9],[.9,1.9],[0,-1.9],[-2.4,0],[2.4,0]]) C.box(.08,.95,.08,MAT.beam,x,1.58,z);
  C.box(4.9,.07,.07,MAT.beam,0,2.05,-1.9); for(const s of[-1,1]){ C.box(.07,.07,3.9,MAT.beam,s*2.4,2.05,0); C.box(1.5,.07,.07,MAT.beam,s*1.65,2.05,1.9); }
  // two grey banners of the King on poles (not the old lord's red)
  for(const s of[-1,1]){ C.cyl(.07,.09,6,MAT.beam,s*2.65,3,-2.3,6); C.box(1.3,.05,.05,MAT.iron,s*2.65,5.65,-2.25); C.cone(.09,.2,BRASS,s*2.65,6.1,-2.3,6);
    C.geo(new THREE.PlaneGeometry(1.2,2.6),KINGBAN,s*2.65,4.3,-2.22,0,0,0,1,1,1,false); }
  // proclamations pinned on the front
  for(const x of[-1.7,1.7]){ const m=new THREE.Mesh(new THREE.PlaneGeometry(.42,.52),POSTER); m.position.copy(C.world(x,.55,2.04)); m.rotation.y=dR(-.05,.05); scene.add(m); }
  addSolid(PLAZA.x,PLAZA.z+.42,5.3,4.95,0,y0+1.1); for(const s of[-1,1]) addSolid(PLAZA.x+s*2.65,PLAZA.z-2.3,.3,.3);
  DUNMERE.pos.platform=C.world(0,1.1,0);
  { const p=C.world(0,0,.9); const c=npc('crier',"King's crier",LOOKS.crier,p.x,p.z,0,'By order of the King: curfew at ten. Fabric sold after dark is contraband.',{y:y0+1.1,solid:false,talkAt:C.world(0,0,3.3).setY(y0),r:3.0});
    const sc=new THREE.Group(), roll=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.32,6),MC(0xd8ccb0)); roll.rotation.z=Math.PI/2; sc.add(roll); inHand(c,sc); }
}

// ======================================================================= THE LOW AT NIGHT (section 20) : no yellow windows, no screens
{ // every candle-lit window of the Low (z > 66) becomes a dark one
  let moved=0; const box=new THREE.Box3(), c=new THREE.Vector3();
  for(const b of [...SB.values()]){ if(b.mat!==MAT.winLit) continue; const keep=[];
    for(const g of b.geos){ box.setFromBufferAttribute(g.attributes.position); box.getCenter(c);
      if(c.z>66&&c.x<=88&&c.x>-130){ const g2=g.clone(); g2.translate(-c.x,-c.y,-c.z); sPush(g2,MAT.winDark,new THREE.Matrix4().makeTranslation(c.x,c.y,c.z),b.shadow); moved++; } else keep.push(g); }
    b.geos=keep; }
  for(const [k,b] of [...SB.entries()]) if(!b.geos.length) SB.delete(k);
  DUNMERE.lowWindows=moved;
  // the little screens on the shacks become paper proclamations, and their blue lights go
  for(const sc of SCREENS){ scene.remove(sc); const m=new THREE.Mesh(new THREE.PlaneGeometry(.5,.62),POSTER); m.position.copy(sc.position); m.rotation.y=sc.rotation.y+dR(-.06,.06); scene.add(m); }
  DUNMERE.posters=SCREENS.length; SCREENS.length=0;
  for(let i=LIGHT_SRC.length-1;i>=0;i--){ const s=LIGHT_SRC[i]; if(s.power===10&&s.flicker===3&&s.color.getHex()===0x4ab8ff) LIGHT_SRC.splice(i,1); }
}

// ======================================================================= BLACKSTRAND BEACH : the boardwalk, the old dock, boats, nets ; street signs
{ // boardwalk along the shore path, from (-60,118) to (30,116) : rotten slats, posts, about one segment in ten missing
  const pts=[[-60,118],[-30,114],[-3,110],[30,116]]; let post=0;
  for(let i=0;i<pts.length-1;i++){ const [ax,az]=pts[i], [bx,bz]=pts[i+1], len=Math.hypot(bx-ax,bz-az), n=Math.floor(len/2), ry=Math.atan2(bx-ax,bz-az);
    for(let k=0;k<n;k++){ const t=(k+.5)/n, x=ax+(bx-ax)*t, z=az+(bz-az)*t; post++; if(dr()<.1) continue; const y=hAt(x,z), f=new Frame(x,y,z,ry);
      for(const s of[-.7,.7]){ const w=f.world(s,0,0); f.box(.1,.08,2.0,MAT.beam,s,hAt(w.x,w.z)-y+.02,0); }
      for(let j=0;j<5;j++){ if(dr()<.08) continue; const lz=-.8+j*.4, w=f.world(0,0,lz); f.box(1.7,.05,.3,dr()<.3?MAT.plankD:MAT.plankG,0,hAt(w.x,w.z)-y+.08,lz,1,0,0,dR(-.04,.04)); }
      if(post%2===0){ const s=post%4?1:-1, w=f.world(s*1.0,0,0); f.cyl(.07,.08,.75,MAT.beam,s*1.0,hAt(w.x,w.z)-y+.3,0,6); } } }
  // the old dock : piles, a rotten deck with holes and one broken span, two lanterns and a rope coil at the head
  const D=new Frame(-24,0,126,0), dy=1.55, z1=26;
  for(let z=-.4;z<z1;z+=.36){ if(z>13.4&&z<15.2) continue; if(dr()<.13) continue; D.box(3.0,.06,.28,dr()<.35?MAT.plankD:MAT.plankG,dR(-.06,.06),dy+dR(-.03,.02),z,1,dR(-.03,.03),0,dR(-.05,.05)); }
  for(const x of[-1.2,0,1.2]){ D.box(.14,.18,13.6,MAT.beam,x,dy-.12,6.4); D.box(.14,.18,10.6,MAT.beam,x,dy-.12,20.6); }
  D.box(.14,.18,2.4,MAT.beam,1.2,dy-.55,14.3,0,.35,0,0);
  for(let z=0;z<=z1;z+=3) for(const x of[-1.45,1.45]){ const g=hAt(-24+x,126+z), h=dy+.25-g; if(h<.2) continue; D.cyl(.16,.19,h,MAT.beam,x,g+h/2,z,7); }
  for(const x of[-1.3,1.3]){ D.cyl(.06,.07,1.6,MAT.beam,x,dy+.8,25.6,6); lamp(D,x,dy+1.55,25.6,true,x<0?-Math.PI/2:Math.PI/2,.2); }
  for(const y of[.07,.17]) D.geo(G('dmcoil2',()=>new THREE.TorusGeometry(.28,.06,5,12)),MAT.rope,.6,dy+y,24.6,Math.PI/2,0,0);
  for(const x of[-1.2,1.2]) D.cyl(.12,.14,.4,MAT.iron,x,dy+.2,22,8);
  addSolid(-24,125.4,3.4,1.0,0,dy); DUNMERE.pos.dockRoot=V3(-24,hAt(-24,124.4),124.4);
  spot('dock',DUNMERE.pos.dockRoot,2.2,'The old dock',think('Rotten. Not today.'));
  // three rotten boats : two half sunk, one on the sand
  const hull=G('dmhull',()=>{ const g=new THREE.CylinderGeometry(.75,.75,4.2,10,1,true,Math.PI/2,Math.PI); g.rotateX(-Math.PI/2); g.scale(1,.7,1); return g; });
  const boat=(x,y,z,ry,rx,rz,beached)=>{ const f=new Frame(x,y,z,ry); f.geo(hull,HULL,0,0,0,rx,0,rz);
    for(let k=-1;k<=1;k++) f.box(1.3,.06,.18,MAT.plankD,0,-.12,k*1.2,0,rx,0,rz); for(const s of[-1,1]) f.box(.05,.06,4.1,MAT.beam,s*.72,0,0,0,rx,0,rz);
    if(beached){ f.box(.08,1.4,.08,MAT.beam,0,.5,-.4,0,rx,0,rz+.2); addSolid(x,z,1.6,4.3,ry); } };
  boat(-41,-.05,145,.6,-.12,.35,false); boat(-12,-.1,146,-.4,.1,-.3,false); boat(-42,hAt(-42,126)+.32,126,1.2,.05,.42,true);
  // nets drying on posts
  const np=[[-58,121],[-61,122.5],[-64,124]];
  for(const [x,z] of np){ new Frame(x,hAt(x,z),z,0).cyl(.07,.08,2.2,MAT.beam,0,1.1,0,6); addSolid(x,z,.3,.3); }
  for(let i=0;i<np.length-1;i++){ const [ax,az]=np[i], [bx,bz]=np[i+1], mx=(ax+bx)/2, mz=(az+bz)/2, l=Math.hypot(bx-ax,bz-az), f=new Frame(mx,hAt(mx,mz),mz,Math.atan2(-(bz-az),bx-ax));
    f.geo(new THREE.PlaneGeometry(l,1.5),NETM,0,1.15,0,0,0,0,1,1,1,false); for(let k=0;k<3;k++) f.geo(G('dmfloat',()=>new THREE.SphereGeometry(.07,6,4)),MC(0xc8a060),-l/2+(k+.5)*l/3,1.92,.03); }
  // street names (5.6 names) on posts, the board across the nearest road
  const street=(text,x,z)=>{ for(let k=0;k<8;k++){ [x,z]=offRoad(x,z,1.0); if(!solidAt(x,z,.6)) break; x+=Math.cos(k*2.1)*1.5; z+=Math.sin(k*2.1)*1.5; }
    const y=hAt(x,z), n=roadNear(x,z), dir=n.p?Math.atan2(n.p.x-x,n.p.z-z):0, f=new Frame(x,y,z,dir);
    f.cyl(.07,.08,2.6,MAT.beam,0,1.3,0,6); f.box(1.6,.34,.06,MAT.plankD,0,2.3,0); putSign(f,text,1.5,.3,0,2.3,.035,dir,{bg:'#2a1c12',fg:'#e8d8b0'}); putSign(f,text,1.5,.3,0,2.3,-.035,dir+Math.PI,{bg:'#2a1c12',fg:'#e8d8b0'}); addSolid(x,z,.3,.3); };
  for(const [t,x,z] of [['MUDLARK LANE',-10,92],["TANNERS' ROW",24,90],['ASHPIT ALLEY',-30,98],['BELLFOUNDER STREET',12,30],["WEAVERS' CLOSE",-14,52],['CROWN TERRACE',10,-70]]) street(t,x,z);
}

// ======================================================================= THINGS THAT MOVE : gulls over the dock, delivery drones over the square
{ const gm=new THREE.MeshLambertMaterial({color:0xd8d4cc,side:THREE.DoubleSide});
  const wg=new THREE.PlaneGeometry(.55,.16).rotateX(-Math.PI/2); wg.translate(.27,0,0);
  for(let i=0;i<4;i++){ const g=new THREE.Group(), l=new THREE.Mesh(wg,gm), r=new THREE.Mesh(wg,gm); r.scale.x=-1; g.add(l,r,new THREE.Mesh(new THREE.BoxGeometry(.08,.07,.3),gm)); scene.add(g);
    DUNMERE.gulls.push({g,l,r,rad:dR(15,25),y:dR(12,18),w:dR(.22,.38)*(i%2?1:-1),a:dR(0,6.3),ph:dR(0,6)}); }
  const body=MC(0x2a2a2e), rot=MC(0x111114), red=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff2a1a).multiplyScalar(3)}), grn=new THREE.MeshBasicMaterial({color:new THREE.Color(0x2aff5a).multiplyScalar(3)});
  for(let i=0;i<2;i++){ const g=new THREE.Group(); const add=(geo,m,x,y,z,ry=0)=>{ const o=new THREE.Mesh(geo,m); o.position.set(x,y,z); o.rotation.y=ry; g.add(o); return o; };
    add(new THREE.BoxGeometry(.45,.1,.45),body,0,0,0); for(const a of[Math.PI/4,-Math.PI/4]) add(new THREE.BoxGeometry(1.0,.04,.06),body,0,.02,0,a);
    const props=[]; for(const [x,z] of [[.35,.35],[-.35,.35],[.35,-.35],[-.35,-.35]]) props.push(add(new THREE.BoxGeometry(.34,.01,.04),rot,x,.07,z));
    add(new THREE.BoxGeometry(.01,.3,.01),rot,0,-.2,0); add(new THREE.BoxGeometry(.3,.24,.3),cloth(0x6a5a3a),0,-.45,0);
    const lr=add(new THREE.BoxGeometry(.06,.05,.06),red,-.25,-.04,0), lg=add(new THREE.BoxGeometry(.06,.05,.06),grn,.25,-.04,0); scene.add(g);
    DUNMERE.drones.push({g,props,lr,lg,ph:i*Math.PI+dR(0,.4),y:15+i*2}); }
}

// ======================================================================= EVERY FRAME (people idle and turn to you, roof cutaway, sparks, neon, gulls, drones)
let lookWas=null, sparkT=1; const plazaY=hAt(PLAZA.x,PLAZA.z);
DUNMERE.tick=(dt,t)=>{ if(!dt) return; const cp=camera.position, pp=player.pos;
  const lk=!!LOOK.on;   // the PS2 look : round shadows under people, no shadow map for them
  if(lk!==lookWas){ lookWas=lk; for(const n of DUNMERE.list){ n.g.traverse(o=>{ if(o.isMesh&&!o.userData.blob) o.castShadow=!lk; }); n.blob.visible=false; } }   // (the round shadow is drawn by 12_look.js lookActors now)
  for(const n of DUNMERE.list){ if(n.off) continue; const g=n.g, d=dxz(g.position,cp); g.visible=d<90; if(!g.visible) continue;
    const talking=!!(UI.dlg&&UI.dlg.who===n.name), near=dxz(g.position,pp)<3.4;
    const want=talking||near?Math.atan2(pp.x-g.position.x,pp.z-g.position.z):n.h0; n.h+=angDiff(want,n.h)*Math.min(1,dt*4); g.rotation.y=n.h;
    g.userData.talk=talking; if(g.userData.hum) setLOD(g,d>24&&!cam.cine); animFolk(g,0,dt,t); }
  for(const r of DUNMERE.roofs){ const dx=pp.x-r.fr.m.elements[12], dz=pp.z-r.fr.m.elements[14], c=Math.cos(r.ry), s=Math.sin(r.ry);
    r.g.visible=!(Math.abs(dx*c-dz*s)<r.hw&&Math.abs(dx*s+dz*c)<r.hd); }
  const ch=DUNMERE.pos.forgeChimney; if(dxz(ch,cp)<80&&(sparkT-=dt)<=0){ sparkT=dR(1,2); sparks(ch,10,0xff8a3a,3); if(dr()<.5) sparks(DUNMERE.pos.forgeFire,6,0xffa040,2); }
  const ne=DUNMERE.neon; if(ne.off>0) ne.off-=dt; else if(dr()<dt*.25) ne.off=dR(.05,.25); { const on=ne.off>0?.15:1; ne.mat.emissiveIntensity=ne.k*on; ne.src.power=9*on; }
  if(Math.hypot(cp.x+20,cp.z-135)<260) for(const q of DUNMERE.gulls){ q.a+=q.w*dt; const x=-20+Math.cos(q.a)*q.rad, z=135+Math.sin(q.a)*q.rad;
    q.g.position.set(x,q.y+Math.sin(t*.6+q.ph)*.8,z); q.g.rotation.y=Math.atan2(-Math.sin(q.a)*q.w,Math.cos(q.a)*q.w);
    const f=Math.sin(t*.9+q.ph)>.3?.15:.25+.35*Math.sin(t*8+q.ph); q.l.rotation.z=f; q.r.rotation.z=-f; }
  if(dxz(PLAZA,cp)<220) for(const q of DUNMERE.drones){ const a=t*.16+q.ph, x=PLAZA.x+Math.sin(a)*18, z=PLAZA.z+Math.sin(2*a)*8;
    q.g.position.set(x,plazaY+q.y+Math.sin(t*.7+q.ph)*.8,z); q.g.rotation.y=Math.atan2(Math.cos(a)*18,Math.cos(2*a)*16); q.g.rotation.z=Math.sin(t*1.3+q.ph)*.05;
    for(const p of q.props) p.rotation.y+=dt*40; const bl=Math.sin(t*6+q.ph)>.6; q.lr.visible=bl; q.lg.visible=!bl; } };
// hooked on a function the loop calls once a frame (09_main.js : updateEmitters(raw,focus)) : no edit to the shared files
{ const _ue=updateEmitters; updateEmitters=function(dt,focus){ DUNMERE.tick(dt,GAME.t); return _ue(dt,focus); }; }

}

// ----- 04e_cave.js
// ===================== 04e CAVE : your cave at the foot of the Peak (6.1, 6.6 #6), the first room and its Ember Crystals (7.14),
// the old mine tunnel and its rockslide (6.7 #3-#4), the Underfall pool, the lantern posts of the safe path (6.7 #2).
// Everything is built in place around CAVE (01e) : depth = metres into the rock (doc north), across = metres to the side.
// Tuning numbers come from data/balance.json "cave" (read at runtime, defaults here).
const CAVE_B=()=>(DATA.balance&&DATA.balance.cave)||{};
const caveD=p=>CAVE.x-p.x, caveA=p=>CAVE.z-p.z;                       // world point -> depth, across
const caveDir=(na,nd)=>V3(-nd,0,-na).normalize();                      // a direction given in (across, depth) -> world
const CF=new Frame(CAVE.x,CAVE.y,CAVE.z,CAVE.ry+Math.PI);              // local x = -across, local y = up from the cave floor, local z = depth
const cgeo=(geo,m,a,y,d,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,sh=true)=>CF.geo(geo,m,-a,y,d,rx,ry,rz,sx,sy,sz,sh);
const cbox=(w,h,dd,m,a,y,d,ry=0,sh=true,tile=0)=>CF.box(w,h,dd,m,-a,y,d,tile,0,ry,0,sh);
// rooms along the depth axis : half width and roof height above CAVE.y (y0 : the lowest floor, for the wall blocks)
const CAVE_ROOMS=[
  {id:'mouth',d0:.3,d1:2.7,hw:2.6,roof:3.15,nowall:true},
  {id:'entrance',d0:2.7,d1:7.5,hw:5,roof:3.9},           // the entrance, 10 x 6 m with the mouth (6.6 #6)
  {id:'corner',d0:7.5,d1:13,hw:6.2,roof:4.4},            // your corner
  {id:'passage',d0:13,d1:16,hw:1.25,roof:2.15},          // the low passage, you stoop (6.7 #3)
  {id:'first',d0:16,d1:30,hw:6,roof:2.9,dark:true,y0:-.5},// the first room, low (7.14)
  {id:'mine',d0:30,d1:32,hw:2.1,roof:2.55,dark:true,y0:-1.6},   // the old mine goes down (6.7 #4)
  {id:'mine',d0:32,d1:44,hw:2.1,roof:1.45,dark:true,y0:-1.6}];
function caveRoom(d){ for(const r of CAVE_ROOMS) if(d>=r.d0&&d<r.d1) return r; return null; }
function caveFloor(a,d){ const p=caveAt(a,d); return hAt(p.x,p.z)-CAVE.y; }
// ---------- materials : wet grey rock, the darker rock of the first room (#2E2620), the floor
function caveRockTex(tone,key){ return wtex('caverock|'+tone+key,256,256,(g,W,H)=>{ g.fillStyle=hx(tone); g.fillRect(0,0,W,H);
  for(let i=0;i<700;i++){ const r=3+Math.random()*16, x=Math.random()*W, y=Math.random()*H, e=.35+Math.random()*.7, ro=Math.random()*3; g.fillStyle=cs(tone,.62+Math.random()*.7); g.globalAlpha=.32;
    wrapDraw(W,H,x-r,y-r,r*2,r*2,(X,Y)=>{ g.beginPath(); g.ellipse(X+r,Y+r,r,r*e,ro,0,6.28); g.fill(); }); }
  g.globalAlpha=1; for(let i=0;i<22;i++){ let x=Math.random()*W, y=Math.random()*H; g.strokeStyle='rgba(0,0,0,.45)'; g.lineWidth=1+Math.random(); g.beginPath(); g.moveTo(x,y); for(let k=0;k<6;k++) g.lineTo(x+=(Math.random()-.5)*22,y+=(Math.random()-.5)*22); g.stroke(); }
  if(key!=='f') for(let i=0;i<14;i++){ const x=Math.random()*W; g.fillStyle='rgba(180,190,200,.07)'; g.fillRect(x,0,2+Math.random()*5,H); }   // wet streaks
  speckle(g,W,H,3500,.16,false,1.5); speckle(g,W,H,1500,.08,true,1.5); },2.2); }
const CAVE_M={ rock:wmat(caveRockTex(0x55525a,'g'),1,1,{roughness:.55,flatShading:true}), dark:wmat(caveRockTex(0x2e2620,'d'),1,1,{roughness:.6,flatShading:true}),
  floor:wmat(caveRockTex(0x3a3634,'f'),1,1,{roughness:.45}), black:MC(0x030303), root:MC(0x0c0a0a), fir:MC(0x1c3422),
  ember:()=>new THREE.MeshLambertMaterial({color:0x3a0e06,emissive:new THREE.Color(0xc2471e),emissiveIntensity:1.5,flatShading:true}) };
const CV_BLK=[0,1,2,3].map(i=>G('cvBlk'+i,()=>jitter(new THREE.BoxGeometry(1,1,1,3,3,3),.3)));
const CV_BLD=[0,1,2].map(i=>G('cvBld'+i,()=>jitter(new THREE.DodecahedronGeometry(1,1),.36)));
const CV_MOSS=[0,1].map(i=>G('cvMoss'+i,()=>{ const g=new THREE.IcosahedronGeometry(1,1); jitter(g,.3); g.scale(1,.3,1); return g; }));
const rk=(m,a,y,d,w,h,dd,ry=0,sh=true)=>cgeo(CV_BLK[Math.random()*4|0],m,a,y,d,0,ry,0,w,h,dd,sh);
const bld=(m,a,y,d,sx,sy,sz,sh=true)=>cgeo(CV_BLD[Math.random()*3|0],m,a,y,d,RS(-.3,.3),RS(0,6),RS(-.3,.3),sx,sy,sz,sh);
const moss=(a,y,d,s)=>cgeo(CV_MOSS[Math.random()*2|0],ISLE_TOP,a,y,d,RS(-.15,.15),RS(0,6),RS(-.15,.15),s,s,s,false);
function hangRoot(a,y,d,len){ const ph=RS(0,6), amp=RS(.08,.25); cgeo(trunkGeo(len,RS(.035,.06),.012,t=>[Math.sin(t*4+ph)*amp*t,Math.cos(t*3+ph)*amp*t],4),CAVE_M.root,a,y,d,Math.PI,RS(0,6),0,1,1,1,false); }
// a wall of rock blocks between across a0..a1 and depth d0..d1, from y0 (under the floor) up to h ; with its collider
function caveWall(m,a0,a1,d0,d1,y0,h,solid=true){ const wa=a1-a0, wd=d1-d0, along=wd>=wa, L=along?wd:wa, n=Math.max(1,Math.round(L/1.9)), st=L/n;
  for(let i=0;i<n;i++){ const t=(i+.5)*st, a=along?(a0+a1)/2:a0+t, d=along?d0+t:(d0+d1)/2; rk(m,a,(y0+h)/2-.4,d,(along?wa:st)*1.15,h-y0+1,(along?st:wd)*1.15,RS(-.05,.05)); }
  if(!solid) return null; const c=caveAt((a0+a1)/2,(d0+d1)/2); return addSolid(c.x,c.z,wd,wa,0,CAVE.y+h+8); }
const CAVE_SOL=[];
// ---------- the rooms : walls, roof, the rock that fills the cut above the roof
(function buildCaveShell(){ const T=1.7, R=CAVE_ROOMS;
  R.forEach((r,i)=>{ if(r.nowall) return; const m=r.dark?CAVE_M.dark:CAVE_M.rock, pv=R[i-1], nx=R[i+1], outer=Math.max(r.hw,pv&&!pv.nowall?pv.hw:0,nx?nx.hw:0)+T, y0=r.y0??0;
    for(const s of[-1,1]) CAVE_SOL.push(caveWall(m,s<0?-outer:r.hw,s<0?-r.hw:outer,r.d0,r.d1,y0,r.roof+.3));
    // the roof : jittered slabs, their underside at the roof height
    const n=Math.max(1,Math.round((r.d1-r.d0)/2.2)), st=(r.d1-r.d0)/n;
    for(let k=0;k<n;k++){ const d=r.d0+(k+.5)*st; rk(m,0,r.roof+.62,d,(outer+.4)*2,1.15,st*1.18,RS(-.04,.04)); }
    // fill the cut in the cliff above the roof, up to the rock on both sides
    for(let k=0;k<n;k++){ const d=r.d0+(k+.5)*st, top=Math.max(caveFloor(-outer-.3,d),caveFloor(outer+.3,d),r.roof+3)+1.2, y1=r.roof+1.1;
      cbox((outer+.6)*2,top-y1,st+.05,m,0,(top+y1)/2,d,0,false,3); }
  });
  // the end of the old mine : black, then rock
  CAVE_SOL.push(caveWall(CAVE_M.dark,-2.1-T,2.1+T,44,45.6,-1.6,1.45+3));
  cbox(4.3,3.4,.2,CAVE_M.black,0,-.2,43.9,0,false);
})();
// ---------- the mouth : a low opening in the cliff, black roots hanging, violet moss (6.1)
(function buildCaveMouth(){ const m=CAVE_M.rock;
  rk(m,0,3.62,1.5,5.6,.95,2.6);                                   // the lintel, its underside at about 3.15
  for(const s of[-1,1]){
    bld(m,s*4.1,1.1,1.6,1.3,2.1,1.3); bld(m,s*3.9,3.5,1.7,1.4,1.3,1.4); bld(m,s*7.1,1.4,1.9,2.2,2.7,1.7); bld(m,s*10.7,1.3,2.4,2.4,2.4,2.1);
    bld(m,s*6,5.4,3.1,2.8,2.3,2.4); bld(m,s*10.2,4.8,4,2.6,2.5,2.6); bld(m,s*5.2,8.3,5.4,3.4,2.3,3); bld(m,s*12.6,3.2,4.4,2,3,2.4);
    const c=caveAt(s*7.55,1.5); CAVE_SOL.push(addSolid(c.x,c.z,2.4,9.9,0,CAVE.y+12)); }
  bld(m,0,6,2.7,3.4,2.2,2.3); bld(m,0,8.7,4.6,5,2.5,3);
  for(let i=0;i<11;i++) hangRoot(RS(-2.3,2.3),3.25,RS(.6,1.4),RS(.6,1.7));   // over the opening : short, you pass under them
  for(let i=0;i<14;i++){ const s=Math.random()<.5?-1:1; hangRoot(s*RS(3,9),RS(4.5,7.5),RS(.2,.9),RS(1.4,3.6)); }
  for(let i=0;i<4;i++) hangRoot(RS(-3,3),3.85,RS(3.2,6.5),RS(.5,1.1));   // a few inside the entrance
  for(const [a,y,d,s] of [[-4.4,4.3,1.2,.8],[4.6,4.2,1.1,.7],[-7.2,4,1.3,1],[7.4,4.1,1.5,.9],[0,4.3,.9,1.1],[-1.8,4.1,.95,.6],[2,4.15,1,.65],[-10.5,3.6,1.6,1],[10.8,3.5,1.9,.9],[-5.8,7.6,2.6,1.2],[6.2,7.4,2.9,1.1],[0,9.9,3.4,1.4],[-3.5,.2,.4,.8],[3.6,.2,.3,.7],[-6.4,.25,.6,.9],[6.8,.25,.5,1]]) moss(a,y,d,s);
  // the two lantern posts at the mouth, the end of the safe path ; their arms lean over the way in
  for(const s of[-1,1]){ const p=caveAt(s*4.2,-2.4); lampPost(p.x,p.z,s>0?0:Math.PI); }
})();
// ---------- the floor : one skin of wet rock that follows the ground (the ramp down into the mine included)
(function buildCaveFloor(){ const NA=14, pos=[], uv=[], idx=[]; let rows=0;
  for(let d=.5;d<=44.01;d+=.5){ const r=caveRoom(d), hw=(r?r.hw:2.6)+.5, cf=caveFloor(0,d);
    for(let i=0;i<=NA;i++){ const a=-hw+2*hw*i/NA, p=caveAt(a,d), y=Math.min(hAt(p.x,p.z),CAVE.y+cf+.5)+.04; pos.push(p.x,y,p.z); uv.push(p.x/3,p.z/3); } rows++; }
  for(let j=0;j<rows-1;j++) for(let i=0;i<NA;i++){ const k=j*(NA+1)+i; idx.push(k,k+NA+1,k+1,k+1,k+NA+1,k+NA+2); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
  const n=g.attributes.normal; let up=0; for(let i=0;i<n.count;i++) up+=n.getY(i); if(up<0){ idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
  new Frame(0,0,0,0).geo(g,CAVE_M.floor,0,0,0,0,0,0,1,1,1,false); })();
// ---------- your corner (6.1) : the fire, the bench (04_town), the mannequin, the SDF wall, the machine spot, the Rag Stash, your sleeping corner, water on the rock
const CAVE_FIRE=caveAt(-1.6,10.4,.35);
(function buildCaveCorner(){ const fa=-1.6, fd=10.4, logG=G('cvLog',()=>new THREE.CylinderGeometry(.08,.1,1.1,6));
  for(let i=0;i<10;i++){ const t=i/10*6.28; bld(CAVE_M.rock,fa+Math.cos(t)*.78,.08,fd+Math.sin(t)*.78,.2,.16,.2); }
  for(let i=0;i<4;i++){ const t=i/4*6.28+.4; cgeo(logG,MAT.beam,fa+Math.cos(t)*.25,.2,fd+Math.sin(t)*.25,Math.PI/2-.35,-t,0); }
  cgeo(G('cvEmb',()=>new THREE.CylinderGeometry(.42,.48,.06,9)),MAT.ember,fa,.05,fd,0,0,0,1,1,1,false);
  FIRES.push({x:CAVE_FIRE.x,y:CAVE_FIRE.y,z:CAVE_FIRE.z,s:.9}); lightSrc(CAVE_FIRE.x,CAVE_FIRE.y+.9,CAVE_FIRE.z,0xff7a2a,45,2.5).cave=true;
  { const c=caveAt(fa,fd); addSolid(c.x,c.z,1.5,1.5,0,CAVE.y+.7); }
  for(let i=0;i<6;i++) cgeo(logG,MAT.plankD,-2.6+(i%3)*.2,.1+(i>2?.17:0),12.35,0,0,Math.PI/2);   // firewood
  // the bench is 04_town's buildCaveBench (at BENCH) ; a stool, scraps and a basket around it
  cgeo(G('cvStool',()=>new THREE.CylinderGeometry(.22,.2,.48,8)),MAT.plankD,1.7,.24,8.7);
  for(const [a,d,c] of [[1.9,7.2,0x7a2a24],[2.2,9.6,0xcdbf9c],[3.9,8.6,0x4f5d4a]]) cbox(.32,.015,.24,MC(c),a,.012,d,RS(0,3),false);
  cgeo(G('cvBasket',()=>new THREE.CylinderGeometry(.3,.24,.32,9,1,true)),FM('cvBask',burlapTex(0x7a6440,false,'b'),{side:THREE.DoubleSide}),3.8,.16,7.3);
  // the mannequin : a dress form on a tripod
  { const a=4.4, d=10.6, mf=FM('cvMq',burlapTex(0xb8a888,false,'m')); MANNEQUIN=caveAt(a,d,0);
    for(let i=0;i<3;i++){ const t=i/3*6.28; cgeo(G('cvLeg',()=>new THREE.CylinderGeometry(.025,.03,.75,5)),MAT.beam,a+Math.cos(t)*.2,.33,d+Math.sin(t)*.2,Math.sin(t)*.45,0,-Math.cos(t)*.45); }
    cgeo(G('cvPole',()=>new THREE.CylinderGeometry(.025,.025,.6,5)),MAT.beam,a,.9,d);
    cgeo(G('cvTorso',()=>{ const g=new THREE.CylinderGeometry(.2,.17,.62,10); g.scale(1,1,.7); return g; }),mf,a,1.45,d);
    cgeo(G('cvHip',()=>{ const g=new THREE.SphereGeometry(.19,10,6,0,6.28,Math.PI/2,Math.PI/2); g.scale(1,.5,.72); return g; }),mf,a,1.14,d);
    cgeo(G('cvNeck',()=>new THREE.CylinderGeometry(.05,.09,.14,8)),mf,a,1.82,d);
    cbox(.46,.5,.05,MC(0x5a2a24),a,1.42,d-.14,0,false); }      // a scrap of flannel pinned on it
  // the SDF wall : the mark painted in chalk on a flat face of the rock
  { const a=5.95, d=11.1; cbox(.4,1.7,2.8,CAVE_M.rock,a+.15,2.05,d,0,true);
    const t=canvasTex(256,128,g=>{ g.clearRect(0,0,256,128); drawSDF(g,128,66,104,'#efe9df',1.5); g.globalCompositeOperation='destination-out'; for(let i=0;i<600;i++){ g.globalAlpha=Math.random()*.7; g.fillRect(Math.random()*256,Math.random()*128,2+Math.random()*4,1+Math.random()*2); } });
    const m=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.1),new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false})); m.position.copy(caveAt(a-.07,d,2.1)); m.rotation.y=-Math.PI/2; scene.add(m); SDF_WALL=m; }
  // the Rag Stash (6.4.1, level 1) : rag bundles tied with rope on a pallet
  { const a=-5, d=8.4; cbox(1.4,.12,.95,MAT.plankD,a,.06,d,0,true,.8);
    for(const [x,z,c,s,y] of [[-.35,-.2,0x6a5a48,.36,0],[.3,-.15,0x7a2a24,.32,0],[0,.22,0x4f5d4a,.34,0],[.05,-.05,0xcdbf9c,.28,.3]])
      cgeo(G('cvBundle',()=>{ const g=new THREE.SphereGeometry(1,8,6); jitter(g,.18); g.scale(1,.7,.85); return g; }),FM('cvRag|'+c,clothTex(c).map),a+x,.12+s*.6+y,d+z,0,RS(0,6),0,s,s,s);
    cgeo(G('cvRope',()=>new THREE.TorusGeometry(.34,.025,4,12)),MAT.rope,a,.36,d,Math.PI/2,0,0);
    crate(CF,5.4,0,9.7,.55,.3); sack(CF,5.7,0,9.0);
    const c=caveAt(a,d); addSolid(c.x,c.z,1,1.45,0,CAVE.y+1.1); }
  // your sleeping corner : an old blanket on fir branches, your bag for a pillow (decor only : nobody sleeps, 6.1)
  { const a=-4.6, d=11.7;
    for(let i=0;i<9;i++) cgeo(G('cvFir',()=>{ const g=new THREE.ConeGeometry(.28,1.3,5); g.scale(1,1,.35); return g; }),CAVE_M.fir,a+RS(-.4,.4),.08,d+RS(-.9,.9),Math.PI/2,RS(-.4,.4),0,1,1,1,false);
    cbox(1.05,.05,1.75,FM('cvBlanket',fabTex('flannel',0x6a5848,false)),a+.05,.2,d+.1,.08,false); sack(CF,-a-.05,.05,d+1.05); }
  // water running on the rock, and its puddle
  { const a=-4.62, d=4.6, f=new THREE.Mesh(new THREE.PlaneGeometry(.9,3.3),FALL_M); f.position.copy(caveAt(a,d,1.65)); f.rotation.y=-Math.PI/2; scene.add(f);
    const p=new THREE.Mesh(new THREE.CircleGeometry(.85,14),SM({color:0x0c141c,roughness:.08,metalness:.35})); p.rotation.x=-Math.PI/2; p.position.copy(caveAt(-4.1,4.7,.07)); p.scale.set(1,1.4,1); scene.add(p); }
  for(const [a,d,s] of [[-4.6,7.9,.7],[5.6,12.5,.8],[-5.6,12.8,.6],[0,13,.7],[4.4,3,.5]]) bld(CAVE_M.rock,a,.1,d,s,s*.6,s);
})();
// ---------- the machine spot : a flat rock with a chalk outline, empty until you set the machine up (S.st.machine)
const CAVE_MACHINE=(()=>{ const a=3.3, d=12.15, spot=caveAt(a,d,0);
  cbox(1.35,.28,.8,CAVE_M.rock,a,.14,d,0,true); for(const [w,dd,x,z] of [[1.15,.03,0,-.3],[1.15,.03,0,.3],[.03,.63,-.56,0],[.03,.63,.56,0]]) cbox(w,.01,dd,MC(0xd8d2c4),a+x,.285,d+z,0,false);
  const g=new THREE.Group(); g.position.set(spot.x,spot.y+.28,spot.z); g.rotation.y=CAVE.ry+Math.PI; g.visible=false; scene.add(g);
  const add=(geo,m,x,y,z,rx=0,rz=0)=>{ const me=new THREE.Mesh(geo,m); me.position.set(x,y,z); me.rotation.set(rx,0,rz); me.castShadow=true; g.add(me); return me; };
  for(const s of[-1,1]){ add(boxGeo(.06,.7,.5),MAT.iron,s*.45,.35,0); add(boxGeo(.06,.05,.62),MAT.iron,s*.45,.03,0); }
  add(boxGeo(1.05,.05,.55),MAT.plank,0,.73,0); add(boxGeo(.9,.04,.3),MAT.iron,0,.12,.05,.25,0);
  add(new THREE.TorusGeometry(.2,.025,5,14),MAT.iron,-.38,.38,-.05,0,Math.PI/2);
  add(boxGeo(.44,.12,.16),MAT.iron,0,.82,0); add(boxGeo(.08,.24,.14),MAT.iron,-.2,.94,0); add(boxGeo(.4,.08,.13),MAT.iron,-.02,1.08,0); add(boxGeo(.07,.2,.1),MAT.iron,.16,.99,0);
  add(new THREE.CylinderGeometry(.06,.06,.04,10),MAT.metal,.24,.98,0,0,Math.PI/2);
  const sol=setSolid(addSolid(spot.x,spot.z,.8,1.2,0,CAVE.y+1.2),false);
  return {spot,g,sol,on:false}; })();
function caveSetMachine(on){ const M=CAVE_MACHINE; M.on=!!on; M.g.visible=M.on; setSolid(M.sol,M.on); }
addInteract({pos:CAVE_MACHINE.spot,r:1.9,label:()=>{ const m=S.st.machine; return m==='placed'?'Sew at your machine':m==='bag'?'Set up your sewing machine':'The flat rock'; },
  act:()=>{ const m=S.st.machine;
    if(m==='placed'){ openSew(); return; }
    if(m==='bag'){ S.st.machine='placed'; S.st.base='cave'; caveSetMachine(true); SFX.sew(); msg('(The Treadle Machine sits on the flat rock. It fits.)',3); renderGoals(); return; }
    say('',['(A flat rock with a chalk outline. The right size for a sewing machine. You do not have one yet.)']); }});
const CAVE_STASH=addInteract({pos:caveAt(-5,8.4,0),r:1.9,label:()=>'The Rag Stash',act:()=>say('',['(The Rag Stash. Your rags, tied with rope. Room for 60 things.)'])});   // the chest step (6.4.1) replaces act
addInteract({pos:caveAt(-4.6,11.7,0),r:1.8,label:()=>'Your sleeping corner',act:()=>say('',['(An old blanket on fir branches, your bag for a pillow. It smells of wet dog.)','(Nobody sleeps. Not here, not anywhere.)'])});
// ---------- the first room (7.14) : low, darker rock, three Ember Crystals (#C2471E) that you strike loose
const CAVE_VEINS=[];
(function buildFirstRoom(){ const m=CAVE_M.dark;
  for(const [a,d,s] of [[-5,17.3,.55],[5.2,18.2,.6],[4.9,28.4,.5],[-5.3,26.3,.65],[5.3,20.8,.45],[-2.2,16.6,.4]]) cgeo(G('cvMite',()=>jitter(new THREE.ConeGeometry(.5,1.6,6,3),.12)),m,a,s*.75,d,0,RS(0,6),0,s,s*RS(.8,1.3),s);
  for(const [a,d] of [[-3,19],[2.5,22],[-1,25.5],[3.4,26.5],[-4,22.8],[1,18.4],[4.2,16.8]]){ const s=RS(.35,.7); cgeo(G('cvTite',()=>{ const g=jitter(new THREE.ConeGeometry(.3,1,5,2),.08); g.rotateX(Math.PI); return g; }),m,a,2.9-s*.5,d,0,RS(0,6),0,s,s,s,false); }
  for(let i=0;i<9;i++) hangRoot(RS(-5,5),2.85,RS(17,29),RS(.4,1.2));
  for(let i=0;i<16;i++){ const s=Math.random()<.5?-1:1; bld(m,s*RS(4.4,5.6),.05,RS(16.5,29.5),RS(.18,.4),RS(.12,.25),RS(.18,.4)); }
  for(const [a,d,r] of [[1.5,20,.7],[-2.4,23.4,.5]]){ const p=new THREE.Mesh(new THREE.CircleGeometry(r,12),SM({color:0x0c0e12,roughness:.06,metalness:.4})); p.rotation.x=-Math.PI/2; p.position.copy(caveAt(a,d,caveFloor(a,d)+.07)); scene.add(p); }
  for(const [x,z] of [[-1,0],[1.2,.4]]) cgeo(G('cvBone',()=>new THREE.CylinderGeometry(.03,.025,.5,5)),MC(0xcfc6b0),3+x*.4,.04,19.5+z,Math.PI/2,RS(0,3),0);
  // the three veins : on the left wall, the right wall, and the back wall beside the mine
  for(const [a,d,y,na,nd] of [[-6,19.6,.9,1,0],[6,24.1,1.25,-1,0],[-4.3,30,1.05,0,-1]]){
    const n=caveDir(na,nd), base=caveAt(a,d,y), mat=CAVE_M.ember(), g=new THREE.Group(); g.position.copy(base); scene.add(g);
    const lump=new THREE.Mesh(CV_BLD[0],m); lump.scale.set(.55,.5,.55); lump.position.copy(n).multiplyScalar(-.2); g.add(lump);
    const up=V3(0,1,0); for(let i=0;i<5;i++){ const c=new THREE.Mesh(CRY_V[i%3],mat), dir=n.clone().multiplyScalar(.85).add(V3(RS(-.45,.45),RS(.2,.8),RS(-.45,.45))).normalize();
      c.quaternion.setFromUnitVectors(up,dir); c.scale.setScalar(i?RS(.16,.24):.3); c.position.copy(n).multiplyScalar(.1).add(V3(RS(-.15,.15),RS(-.15,.15),RS(-.15,.15))); c.castShadow=true; g.add(c); }
    const lp=base.clone().addScaledVector(n,.7), light=lightSrc(lp.x,lp.y+.3,lp.z,0xd2501e,14,0); light.cave=true;
    const hit=caveAt(a+na,d+nd,0), drop=caveAt(a+na*1.7,d+nd*1.7,0);
    const v={g,mat,base,n,light,pow:14,hit,drop,hits:0,gone:false,t:0,shake:0,flash:0,ph:RS(0,6)}; CAVE_VEINS.push(v);
    addInteract({pos:hit,r:1.9,label:()=>'Strike the Ember Crystal loose',act:()=>caveVeinHit(v),when:()=>!v.gone}); }
})();
function caveVeinHit(v){ if(v.gone) return; const B=CAVE_B(); v.hits++; v.shake=1; v.flash=1; SFX.hit(); const tip=v.base.clone().addScaledVector(v.n,.4); sparks(tip,22,0xff7a3a,6);
  if(v.hits<(B.ember_hits??3)) return;
  v.gone=true; v.g.visible=false; v.light.power=0; v.t=B.ember_respawn_s??600; SFX.forge(); burst(tip,0xc2471e,60,7,1.1); dropLoot(v.drop.clone(),'ember'); }
// a punch that lands on a vein counts as a hit (one per swing)
{ const _strike=strike; strike=function(sw){ const r=_strike(sw);
  if(sw&&!sw.cave){ const fx=Math.sin(player.h), fz=Math.cos(player.h);
    for(const v of CAVE_VEINS){ if(v.gone) continue; const dx=v.hit.x-player.pos.x, dz=v.hit.z-player.pos.z, d=Math.hypot(dx,dz); if(d>1.6) continue;
      const tx=v.base.x-player.pos.x, tz=v.base.z-player.pos.z; if((tx*fx+tz*fz)/(Math.hypot(tx,tz)||1)<.35) continue; sw.cave=true; caveVeinHit(v); break; } }
  return r; }; }
// what the beasts of the first room need (they are built in 06c_valley_creatures.js) : the room box and their spots
const CAVE_FIRST={d0:16.5,d1:29.5,hw:5.3,y:CAVE.y,center:caveAt(0,23,0),
  spots:[caveAt(-2.5,19.5,0),caveAt(2.8,21.5,0),caveAt(-1.5,26,0),caveAt(3,27.2,0)],
  inside:(x,z,pad=0)=>{ const d=CAVE.x-x, a=CAVE.z-z; return d>16.5-pad&&d<29.5+pad&&Math.abs(a)<5.3+pad; }};
// ---------- the old mine (6.7 #4) : timber props, rusty rails, a stolen lantern, and the rockslide
(function buildMine(){
  for(let d=30.8;d<43.6;d+=1.5){ const r=caveRoom(d), f=caveFloor(0,d), h=r.roof-f;
    for(const s of[-1,1]) cgeo(G('cvProp',()=>new THREE.CylinderGeometry(.09,.11,1,6)),MAT.beam,s*1.85,f+h/2,d,0,0,s*.04,1,h,1);
    cbox(4,.18,.2,MAT.beam,0,r.roof-.12,d,0,false); }
  for(let d=30.2;d<43.6;d+=.7){ const f=caveFloor(0,d); cbox(1.5,.07,.2,MAT.plankD,0,f+.04,d,RS(-.06,.06),false); }
  for(let d=30;d<43.5;d+=1){ const f0=caveFloor(0,d), f1=caveFloor(0,d+1), tilt=-Math.atan2(f1-f0,1);
    for(const s of[-1,1]) CF.box(.07,.08,1.02,MAT.iron,-s*.55,(f0+f1)/2+.11,d+.5,0,tilt,0,0,false); }
  { const r=caveRoom(33.5); lantern(CF,-1.55,r.roof-.45,33.5,true); const L=LIGHT_SRC[LIGHT_SRC.length-1]; L.cave=true; L.power=14; }   // a lantern the miner rats left
  { const f=caveFloor(1.2,33); cbox(.85,.55,1.2,MAT.plankD,1.15,f+.42,33.2,.12); for(const [x,z] of [[-.33,-.4],[.33,-.4],[-.33,.4],[.33,.4]]) cgeo(G('cvWheel',()=>new THREE.CylinderGeometry(.13,.13,.06,10)),MAT.iron,1.15+x,f+.13,33.2+z,0,0,Math.PI/2); }
})();
const CAVE_SLIDE=(()=>{ const g=new THREE.Group(); scene.add(g); const c0=caveAt(0,36.2,caveFloor(0,36.2)); g.position.copy(c0);
  for(let i=0;i<14;i++){ const m=new THREE.Mesh(CV_BLD[i%3],CAVE_M.dark), s=i<6?RS(.8,1.1):RS(.35,.7), p=caveAt(RS(-1.7,1.7),36.2+RS(-.9,.9),0).sub(caveAt(0,36.2,0));
    m.position.set(p.x,(i<6?.6:RS(1.2,2)),p.z); m.scale.set(s,s*RS(.7,1),s); m.rotation.set(RS(0,3),RS(0,3),0); m.castShadow=true; m.receiveShadow=true; g.add(m); }
  const sol=addSolid(c0.x,c0.z,2.6,4.6,0,CAVE.y+3); return {g,sol,open:false,t:0}; })();
function caveClearRockslide(){ const R=CAVE_SLIDE; if(R.open) return; R.open=true; R.t=1; setSolid(R.sol,false); }   // the miner rats clear it once Hobb has his coat (6.7 #4)
addInteract({pos:caveAt(0,34.4,0),r:2.4,label:()=>'The rockslide',when:()=>!CAVE_SLIDE.open,act:()=>say('',['(Rock, floor to roof. The old mine goes on behind it, down into the dark.)'])});
addInteract({pos:caveAt(0,42.6,0),r:2.2,label:()=>'The way down',when:()=>CAVE_SLIDE.open,act:()=>say('',['(The rails go on down into the black. The Underground. Not today.)'])});
// ---------- the Underfall : a waterfall down the cliff into a pool, a little doc west of the cave
(function buildUnderfall(){ const U=UNDERFALL, y0=hAt(U.x,U.z), px=U.x-2.5, x0=U.x-6.6, x1=U.x-25, N=26, pos=[], uv=[], idx=[];
  for(let i=0;i<=N;i++){ const t=i/N, x=lerp(x0,x1,t), w=lerp(3.2,2,t); for(const s of[-1,1]){ const z=U.z+s*w/2; pos.push(x,Math.max(hAt(x,z),hAt(x,U.z))+.45,z); uv.push(s<0?0:1,lerp(.62,1,t)); } }
  for(let i=0;i<N;i++){ const k=i*2; idx.push(k,k+1,k+2,k+1,k+3,k+2); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx);
  const fall=new THREE.Mesh(g,FALL_M); fall.frustumCulled=false; scene.add(fall);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(4.3,30),SM({color:0x0a1a28,roughness:.08,metalness:.45,transparent:true,opacity:.93})); pool.rotation.x=-Math.PI/2; pool.position.set(px,y0+.12,U.z); scene.add(pool);
  const fr=new Frame(px,y0,U.z,0); for(let i=0;i<13;i++){ const t=i/13*6.28+RS(-.1,.1), s=RS(.5,1.1); fr.geo(CV_BLD[i%3],CAVE_M.rock,Math.cos(t)*4.6,s*.3,Math.sin(t)*4.6,RS(0,3),RS(0,3),0,s*1.2,s*.7,s); }
  for(let i=0;i<6;i++){ const t=RS(0,6.28); fr.geo(CV_MOSS[i%2],ISLE_TOP,Math.cos(t)*5.2,.3,Math.sin(t)*5.2,0,RS(0,6),0,.9,.9,.9,false); }
  lightSrc(px,y0+2.2,U.z,0x6a8cff,16,0); })();
// ---------- the lantern posts of the safe path (6.7 #2), every ~28 m, on alternate sides
(function caveLampPosts(){ const P=CAVEPATH.pts, half=CAVEPATH.w/2+.9, SP=CAVE_B().lamp_spacing_m??28, mouth=caveAt(0,-2); let acc=0, side=1;
  const ok=(x,z,h)=>{ if(hAt(x,z)<1||Math.abs(hAt(x,z)-h)>1.6||solidAt(x,z,.9)) return false; const n=roadNear(x,z); if(n.r&&n.r!==CAVEPATH&&n.d<n.r.w/2+.6) return false;
    for(const p of padsAt(x,z)) if(inPad(p,x,z,.4)) return false; return true; };
  for(let i=1;i<P.length-1;i++){ acc+=Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z); if(acc<SP) continue;
    if(Math.hypot(P[i].x+4,P[i].z-40)<30||Math.hypot(P[i].x-mouth.x,P[i].z-mouth.z)<18) continue;
    const dx=P[i+1].x-P[i-1].x, dz=P[i+1].z-P[i-1].z, L=Math.hypot(dx,dz)||1, nx=-dz/L, nz=dx/L;
    for(const sd of[side,-side]){ const x=P[i].x+nx*half*sd, z=P[i].z+nz*half*sd; if(!ok(x,z,P[i].h)) continue; lampPost(x,z,Math.atan2(-nx*sd,-nz*sd)); acc=0; side=-side; break; } } })();
// ---------- inside : the cave is dark at any hour, its own lights burn at full power ; the camera stays under the roof
const CAVE_FOG=new THREE.Color(0x14100d);
CAVE.k=0;
let caveSeen1=false;
function caveTick(dt){ if(GAME.state==='title') return; const p=player.pos, d=caveD(p), a=caveA(p), t=GAME.t;
  const inside=d>2.4&&d<45&&Math.abs(a)<7.5; CAVE.k=lerp(CAVE.k,inside?smooth(clamp((d-2.2)/3.2,0,1)):0,Math.min(1,dt*3)); const k=CAVE.k;
  if(k>.002){ scene.fog.color.lerp(CAVE_FOG,k*.9); scene.fog.density=lerp(scene.fog.density,.016,k); hemi.intensity*=1-.62*k; moon.intensity*=1-.9*k; }
  const nk=.35+.65*smooth(S.nightK); LPOOL.forEach((l,i)=>{ const s=near8[i]; if(s&&s.cave) l.intensity/=nk; });
  for(const v of CAVE_VEINS){
    if(v.gone){ v.t-=dt; if(v.t<=0&&dxz(p,v.drop)>14){ v.gone=false; v.hits=0; v.g.visible=true; v.light.power=v.pow; } continue; }
    v.flash=Math.max(0,v.flash-dt*5); v.shake=Math.max(0,v.shake-dt*4); v.mat.emissiveIntensity=1.35+.28*Math.sin(t*1.6+v.ph)+v.flash*3;
    v.g.position.copy(v.base); if(v.shake>0) v.g.position.add(V3(RS(-1,1),RS(-1,1),RS(-1,1)).multiplyScalar(.05*v.shake)); }
  const R=CAVE_SLIDE; if(!R.open&&S.st&&(S.st.hobb>=2||S.st.gateOpen)) caveClearRockslide();
  if(R.open&&R.t>0){ R.t=Math.max(0,R.t-dt*.6); R.g.position.y-=dt*1.2; if(R.t<=0) R.g.visible=false; }
  if(S.st&&S.st.machine==='placed'&&!CAVE_MACHINE.on) caveSetMachine(true);
  if(GAME.state!=='play'||player.dead) return;
  // your cave heals you : full Life in 3 seconds (10.6)
  if(d>2.7&&d<13&&Math.abs(a)<6.5&&!S.heal&&STATS_READY&&S.hp<heroMaxHp()&&!(player.fightT>0)){ const s=CAVE_B().heal_s??3; S.heal={t:s,per:(heroMaxHp()-S.hp)/s}; }
  if(!caveSeen1&&d>16.5&&d<30&&Math.abs(a)<6){ caveSeen1=true; msg('(A low room. Red light in the rock : Ember Crystals, warm to the touch.)',3.6); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); caveTick(dt); }; }
{ const _uc=updateCamera; updateCamera=function(dt){ _uc(dt); if(cam.cine||GAME.state!=='play') return;
  const hd=caveD(player.pos), ha=caveA(player.pos); if(hd<.8||hd>45||Math.abs(ha)>7.5) return;
  const c=camera.position; let d=caveD(c), a=caveA(c);
  if(d<.3){ if(hd<4) return; d=2.9; } d=Math.min(d,43.4); const r=caveRoom(d); if(!r) return;
  a=clamp(a,-(r.hw-.3),r.hw-.3); const w=caveAt(a,d), fl=hAt(w.x,w.z), y=clamp(c.y,fl+.5,Math.max(fl+.6,CAVE.y+r.roof-.3));
  if(Math.abs(w.x-c.x)+Math.abs(w.z-c.z)+Math.abs(y-c.y)<1e-4) return;
  c.set(w.x,y,w.z); cam.pos.copy(c); camera.lookAt(cam.look); camera.updateMatrixWorld(); }; }
{ const _zn=zoneName; zoneName=function(p){ if(inCave(p.x,p.z)){ const d=caveD(p); if(d>30.5) return 'THE OLD MINE'; if(d>13.5) return 'THE FIRST ROOM'; }
  if(Math.hypot(p.x-UNDERFALL.x,p.z-UNDERFALL.z)<16) return 'THE UNDERFALL'; return _zn(p); }; }

// ----- 04f_exit.js
// ===================== 04f EXIT : the old road out of the valley (00.8 item 2), Hobb Garrow's barrier (8.2, 6.7 #10), the bank that closes the valley
// Step 4, phase 1. Built here :
//  - along EXITROAD : lantern posts (the safe path, 7.3), a fingerpost where it leaves the King's Road, old boulders on its sides ;
//  - the barrier of wood and iron : a faded-red gate that lifts (a real Mesh, so it can move) and its solid, switched off when S.st.gateOpen ;
//    palisade wings from its posts to the bank, a rotten sentry box, a small brazier the rain keeps putting out, a local drizzle ;
//  - Hobb Garrow's body at his brazier (his talk is a placeholder : the quest lives in 14_valley_flow.js) ;
//  - blockers along the whole Blackwood bank (solids, boulders, brambles), so the barrier is the only way out.
// For later files : set S.st.gateOpen=true and the gate lifts by itself, Hobb puts the coat on (hobbWarm). EXIT.gate is the solid,
// EXIT.open says if it is up, HOBB.g / HOBB.pos / HOBB.talk (the placeholder interaction : replace its label/act, or set off=true).
// Own seeded random (the global RS stream stays as it was for the files after this one)
const EXIT=(()=>{ let s=40518; const r=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  return {R:(a,b)=>a+r()*(b-a), gate:null, open:false, k:0, pivot:null, posts:[], wings:[], bank:[], lamps:[], fire:null, rain:null}; })();
let HOBB=null;
{ const XR=EXIT.R, B=BARRIER, yB=hAt(B.x,B.z), fr=new Frame(B.x,yB,B.z,B.ry);
  // a point is free for decor : not on a road, not in a pad, not in a solid, above the sea
  const freeAt=(x,z,clear=1)=>{ if(hAt(x,z)<1.8||solidAt(x,z,clear)) return false; const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+clear) return false;
    for(const p of padsAt(x,z)) if(inPad(p,x,z,p.margin+.5)) return false; return true; };
  const rockGeo=k=>G('exRock'+k,()=>{ const g=new THREE.DodecahedronGeometry(1,0); jitter(g,.38); return g; });

  // ---------- the old road : distance along it, the barrier's sample
  const P=EXITROAD.pts, dist=[0]; for(let i=1;i<P.length;i++) dist.push(dist[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z));
  let iB=0; P.forEach((p,i)=>{ if(Math.hypot(p.x-B.x,p.z-B.z)<Math.hypot(P[iB].x-B.x,P[iB].z-B.z)) iB=i; });
  const at=d=>{ let i=1; while(i<P.length-1&&dist[i]<d) i++; const a=P[i-1], b=P[i], k=clamp((d-dist[i-1])/Math.max(1e-6,dist[i]-dist[i-1]),0,1), tl=Math.hypot(b.x-a.x,b.z-a.z)||1;
    return {x:lerp(a.x,b.x,k), z:lerp(a.z,b.z,k), tx:(b.x-a.x)/tl, tz:(b.z-a.z)/tl}; };
  // lantern posts every 24 m, sides alternating, from the High Street to 14 m before the barrier (the brazier and the sentry lantern light the rest)
  { let side=1; for(let d=22;d<dist[iB]-14;d+=24){ const p=at(d);
      for(const s of [side,-side]){ const nx=-p.tz*s, nz=p.tx*s, x=p.x+nx*3.5, z=p.z+nz*3.5; if(!freeAt(x,z,.9)) continue;
        lampPost(x,z,Math.atan2(-nx,-nz)); EXIT.lamps.push({x,z}); break; }
      side=-side; } }
  // the fingerpost where the old road leaves the King's Road
  { for(const d of [11,14,17,8]){ const p=at(d); let done=false;
      for(const s of [1,-1]){ const nx=-p.tz*s, nz=p.tx*s, x=p.x+nx*3.6, z=p.z+nz*3.6; if(!freeAt(x,z,.8)) continue;
        const y=hAt(x,z), ry=Math.atan2(-p.tx,-p.tz), f=new Frame(x,y,z,ry); f.cyl(.07,.09,2.5,MAT.beam,0,1.25,0,6); f.cone(.1,.14,MAT.beam,0,2.56,0,6);
        const b=sign('THE OLD ROAD',1.5,.34,{bg:'#3a2616',fg:'#d8c8a0'}); b.position.copy(f.world(s*.62,2.15,.1)); b.rotation.set(0,ry,s*.04); scene.add(b);
        f.box(1.56,.38,.06,MAT.plankD,s*.62,2.15,.06,0,0,0,s*.04); addSolid(x,z,.3,.3); done=true; break; }
      if(done) break; } }
  // old boulders along the sides (moss on the big ones), from the High Street to the barrier
  for(let d=30;d<dist[iB]-10;d+=XR(7,12)){ const p=at(d); if(XR(0,1)<.35) continue; const s=XR(0,1)<.5?1:-1, off=XR(4.2,9);
    const x=p.x-p.tz*s*off, z=p.z+p.tx*s*off; if(!freeAt(x,z,1.4)) continue; const y=hAt(x,z), f=new Frame(x,y,z,XR(0,6.28));
    for(let k=0,n=XR(0,1)<.4?2:1;k<n;k++){ const sc=k?XR(.35,.6):XR(.5,1.4), ox=k?XR(-1.2,1.2):0, oz=k?XR(-1.2,1.2):0;
      f.geo(rockGeo(k%3),MAT.stone,ox,-sc*.25,oz,XR(0,3),XR(0,6),XR(0,3),sc,sc*XR(.6,.9),sc*XR(.8,1.2));
      if(sc>.9) f.geo(rockGeo(2),MAT.moss,ox,sc*.42,oz,0,XR(0,6),0,sc*.7,sc*.18,sc*.7,false); }
    if(XR(0,1)<.5) f.geo(rockGeo(1),MAT.stone,0,-.1,0,0,0,0,.2,.12,.2,false);
    addSolid(x,z,1.6,1.6); }

  // ---------- the barrier (Frame fr : local z runs along the road, +z toward Blackwood ; local x across it)
  const redTex=canvasTex(256,32,(g,W,H)=>{ g.fillStyle='#7a4038'; g.fillRect(0,0,W,H);
    for(let i=0;i<260;i++){ g.fillStyle=`rgba(${Math.random()<.5?'40,20,14':'150,110,90'},${Math.random()*.25})`; g.fillRect(Math.random()*W,Math.random()*H,4+Math.random()*24,1+Math.random()*2); }
    for(let x=10;x<W;x+=64){ g.fillStyle='rgba(200,190,170,.3)'; g.beginPath(); g.moveTo(x,0); g.lineTo(x+18,0); g.lineTo(x+30,H); g.lineTo(x+12,H); g.fill(); }   // flaking white stripes
    for(let i=0;i<90;i++){ g.fillStyle='rgba(90,64,44,.8)'; g.fillRect(Math.random()*W,Math.random()*H,2+Math.random()*5,1+Math.random()*2); } });   // bare wood where the paint fell
  const RED=new THREE.MeshLambertMaterial({map:redTex,flatShading:true});
  // the posts : beams with iron caps and bands ; the far one carries the iron fork the gate rests in
  for(const sx of [-3.6,3.6]){ fr.box(.36,1.9,.36,MAT.beam,sx,.95,0,0); fr.box(.42,.12,.42,MAT.iron,sx,1.93,0,0); for(const h of [.35,1.45]) fr.box(.4,.07,.4,MAT.iron,sx,h,0,0);
    const w=fr.world(sx,0,0); EXIT.posts.push(addSolid(w.x,w.z,.5,.5,B.ry,yB+2.4)); }
  fr.box(.1,.32,.08,MAT.iron,-3.6,1.13,.12,0); fr.box(.1,.32,.08,MAT.iron,-3.6,1.13,-.12,0);
  // the gate : a lifting leaf hinged on the near post (a separate Mesh group, it moves). Two red rails, slats, braces, iron bands, a stone counterweight
  { const piv=new THREE.Group(), hw=fr.world(3.6,1.08,0); piv.position.copy(hw); piv.rotation.y=B.ry; scene.add(piv); EXIT.pivot=piv;
    const m=(geo,mat,x,y,z,rz=0)=>{ const o=new THREE.Mesh(geo,mat); o.position.set(x,y,z); o.rotation.z=rz; o.castShadow=true; o.receiveShadow=true; piv.add(o); return o; };
    m(boxGeo(7.3,.2,.16,0),RED,-3.75,0,0); m(boxGeo(7.0,.16,.13,0),RED,-3.6,-.55,0);
    for(let x=-1.0;x>-7.2;x-=1.2) m(boxGeo(.1,.55,.09,0),MAT.plankD,x,-.27,0);
    for(const [x0,x1] of [[-.3,-3.6],[-3.9,-7.1]]){ const dx=x1-x0, l=Math.hypot(dx,.5); m(boxGeo(l,.09,.07,0),MAT.plankD,(x0+x1)/2,-.27,-.02,Math.atan2(.5,dx)); }
    for(const x of [-.4,-2.6,-4.8,-6.9]) m(boxGeo(.08,.24,.2,0),MAT.iron,x,0,0);
    m(boxGeo(.9,.5,.5,1),MAT.stone,.72,-.02,0); m(boxGeo(.94,.08,.54,0),MAT.iron,.72,.12,0); m(boxGeo(.22,.26,.26,0),MAT.iron,0,0,0);
    const gw=fr.world(0,0,0); EXIT.gate=addSolid(gw.x,gw.z,7.6,.8,B.ry,yB+1.8); }
  // the palisade wings : from each post to the bank, sharpened stakes and two rails. With the bank they close the gap the old road goes through
  const stakes=(x0,z0,x1,z1)=>{ const len=Math.hypot(x1-x0,z1-z0), ry=Math.atan2(x1-x0,z1-z0), n=Math.ceil(len/.42);
    for(let i=0;i<=n;i++){ const x=lerp(x0,x1,i/n), z=lerp(z0,z1,i/n), y=hAt(x,z), h=XR(1.8,2.3), f=new Frame(x,y,z,ry);
      f.cyl(.1,.12,h,MAT.plankD,0,h/2-.2,0,6); f.cone(.11,.32,MAT.plankD,0,h-.04,0,6); }
    for(const hh of [.55,1.35]){ const m=Math.ceil(len/2.5); for(let i=0;i<m;i++){ const xa=lerp(x0,x1,i/m), za=lerp(z0,z1,i/m), xb=lerp(x0,x1,(i+1)/m), zb=lerp(z0,z1,(i+1)/m), ya=hAt(xa,za), yb=hAt(xb,zb), l=Math.hypot(xb-xa,zb-za);
      new Frame((xa+xb)/2,(ya+yb)/2,(za+zb)/2,ry).box(.07,.12,l+.1,MAT.beam,0,hh,-.13,1.5,-Math.atan2(yb-ya,l),0,0); } }
    const m=Math.ceil(len/2.6); for(let i=0;i<m;i++){ const x=lerp(x0,x1,(i+.5)/m), z=lerp(z0,z1,(i+.5)/m); EXIT.wings.push(addSolid(x,z,.7,len/m+.5,ry,hAt(x,z)+2.6)); } };
  const wl=fr.world(3.85,0,0), wr=fr.world(-3.85,0,0);
  stakes(wl.x,wl.z,153,RIDGE_Z-1.5); stakes(wr.x,wr.z,191,RIDGE_Z-1.5);
  // the sentry box : rotten grey planks, one skewed, one missing, a lean-to roof, a lantern over the door, the King's notice on the side
  { const sb=fr.sub(6.4,0,-1.6,-Math.PI/2);
    sb.box(1.7,.1,1.7,MAT.plankD,0,.05,0,1); sb.box(1.7,2.3,.08,MAT.plankG,0,1.15,-.82,1.2);
    for(const s of[-1,1]){ sb.box(.08,2.25,.7,MAT.plankG,s*.82,1.12,-.45,1.2); sb.box(.08,1.0,.7,MAT.plankG,s*.82,1.75,.45,1.2); }
    sb.box(.08,1.15,.7,MAT.plankG,-.82,.62,.42,1.2,0,0,.15);           // the skewed plank ; the other side has a hole where one fell off
    for(const s of[-1,1]) sb.box(.3,2.3,.08,MAT.plankG,s*.66,1.15,.82,1.2);
    sb.box(1.7,.3,.08,MAT.plankG,0,2.15,.82,1.2); for(const s of[-1,1]) for(const z of[-.84,.84]) sb.box(.1,2.4,.1,MAT.beam,s*.84,1.2,z,0);
    sb.box(2.1,.08,2.2,MAT.shingle,0,2.48,0,1,-.2,0,0); lantern(sb,.62,2.08,1.0);
    const nt=canvasTex(256,192,(g,W,H)=>{ g.fillStyle='#cfc2a4'; g.fillRect(0,0,W,H); for(let i=0;i<40;i++){ g.fillStyle=`rgba(60,50,40,${Math.random()*.12})`; g.fillRect(0,Math.random()*H,W,1+Math.random()*3); }   // a wet, streaked notice
      g.fillStyle='#3a2a1a'; g.textAlign='center'; g.font='700 22px Cinzel,Georgia,serif'; g.fillText('BY ORDER OF THE KING',W/2,48); g.font='700 34px Cinzel,Georgia,serif'; g.fillText('NO ONE',W/2,104); g.fillText('LEAVES DUNMERE',W/2,146);
      g.fillStyle='#7a2a20'; g.beginPath(); g.arc(W/2,174,9,0,7); g.fill(); g.strokeStyle='rgba(0,0,0,.4)'; g.lineWidth=6; g.strokeRect(3,3,W-6,H-6); });
    const n=new THREE.Mesh(new THREE.PlaneGeometry(.72,.54),new THREE.MeshLambertMaterial({map:nt})); n.position.copy(sb.world(-.87,1.5,.1)); n.rotation.set(0,B.ry+Math.PI,-.04); scene.add(n);
    const w=sb.world(0,0,0); addSolid(w.x,w.z,1.9,1.9,B.ry); }
  // the brazier : small, on an iron tripod, at Hobb's feet. Its embers are their own Mesh so the rain can put them out
  { const bx=3.7, bz=-3.1, H0=.95;
    for(let k=0;k<3;k++){ const a=k*2.1; fr.geo(G('exTripod',()=>new THREE.CylinderGeometry(.035,.035,1.05,4)),MAT.iron,bx+Math.sin(a)*.22,H0/2,bz+Math.cos(a)*.22,Math.cos(a)*.24,0,-Math.sin(a)*.24); }
    fr.geo(G('exBowl',()=>new THREE.SphereGeometry(.38,8,4,0,Math.PI*2,Math.PI*.5,Math.PI*.5)),MAT.iron,bx,H0+.06,bz);
    const em=glowMat(0x3a1404,0xff6a1a,4), coals=new THREE.Mesh(G('exCoals',()=>new THREE.CylinderGeometry(.3,.26,.12,7)),em); coals.position.copy(fr.world(bx,H0+.02,bz)); scene.add(coals);
    const p=fr.world(bx,H0+.12,bz), F={x:p.x,y:p.y,z:p.z,s:.55}; FIRES.push(F); const L=lightSrc(p.x,p.y+.8,p.z,0xff8a3a,30,2);
    EXIT.fire={F,L,em,p,power:30,on:true,t:XR(5,9)}; addSolid(p.x,p.z,.9,.9,B.ry); }

  // ---------- Hobb Garrow (8.2) : fifty, big, drooping grey moustache, red nose, a well-kept steel cuirass (#6E737A), halberd, sword at his side,
  // the grey tabard of the Guard, a soaked wool cloak (#3E3A36). Hunched under the rain, his shoulders shake
  { const g=makeFolk({skin:0xd6a888,hair:0x8a8680,hairStyle:'short',age:2,build:'big',wide:1.08,top:'armor',topC:0x6e737a,tabard:0x5e5e62,bottom:'armor',feet:'armor',
      cloak:0x3e3a36,cloakTorn:false,hunch:.2,hgt:1.0});
    const u=g.userData, hb=makeHalberd(); hb.position.set(0,-.05,0); for(const c of [...hb.children]) if(c.material&&c.material.isMeshBasicMaterial) hb.remove(c);   // an old halberd : no blue coil u.hands[1].add(hb); u.hold=true; if(u.arms[1].userData.elbow) u.arms[1].userData.elbow.rotation.x=-1.4;
    if(u.hum){ hb.rotation.x=Math.PI/2; hb.position.set(0,-.07,-.5); u.hold=false; u.guard=true; }
    // an open kettle-hat (the castle helm's face plate would hide the moustache) : steel dome and a wide brim the rain runs off
    { const hm=FM('mlimb|'+0x6e737a,metalLimbTex(0x6e737a)), d=part(G('helm',()=>new THREE.SphereGeometry(.125,10,8,0,Math.PI*2,0,Math.PI*.62)),hm,0,.02,0,u.hat); d.scale.set(1,1.05,1.1);
      const br=part(G('hobbBrim',()=>new THREE.CylinderGeometry(.17,.18,.012,12)),hm,0,.0,-.01,u.hat); br.rotation.x=-.12; }
    // the face : a red nose, a grey moustache that hangs down past the mouth
    part(G('hobbNose',()=>new THREE.SphereGeometry(.024,6,5)),MC(0xb8483e),0,-.012,.098,u.head,false);
    for(const s of[-1,1]){ const mu=part(G('hobbMou',()=>{ const c=new THREE.ConeGeometry(.02,.1,5); c.translate(0,-.04,0); return c; }),MC(0xa8a39b),s*.024,-.038,.1,u.head,false); mu.rotation.set(-.2,0,s*.38); }
    // the sword on the left hip : scabbard, cross-guard, grip
    { const hip=u.pelv||u.pelvis||u.body, sw=new THREE.Group(); hip.add(sw); sw.position.set(.19,-.02,.02); sw.rotation.set(-.35,0,.12);
      part(G('hobbScab',()=>new THREE.BoxGeometry(.045,.72,.07)),MC(0x2a1c14),0,-.38,0,sw); part(G('hobbXg',()=>new THREE.BoxGeometry(.05,.03,.2)),MAT.iron,0,.01,0,sw);
      part(G('hobbGrip',()=>new THREE.CylinderGeometry(.016,.016,.14,5)),MC(0x3a2618),0,.09,0,sw); part(G('hobbPom',()=>new THREE.SphereGeometry(.026,5,4)),MAT.iron,0,.17,0,sw); }
    const w=fr.world(2.6,0,-2.2); g.position.set(w.x,hAt(w.x,w.z),w.z); g.rotation.y=B.ry+Math.PI; compactRig(g); scene.add(g); g.traverse(m=>{ if(m.isMesh) m.castShadow=true; });
    HOBB={g,pos:V3(w.x,hAt(w.x,w.z)+1,w.z),home:B.ry+Math.PI,warm:false,chat:0,talk:null,solid:addSolid(w.x,w.z,.9,.9,B.ry)};
    // placeholder talk (the real lines and the Ember Coat quest : 14_valley_flow.js, doc 15.5)
    HOBB.talk=addInteract({pos:HOBB.pos,r:2.8,label:()=>S.st&&S.st.gateOpen?'Talk to Hobb Garrow':'Talk to the guard',
      act:()=>say(S.st&&S.st.gateOpen?'Hobb Garrow':'The guard',S.st&&S.st.gateOpen?['Still warm.']:['Halt. King\'s orders : nobody from Dunmere goes past the barrier. Nobody.','<i>(his teeth chatter)</i> … Three weeks it\'s been raining inside my armour.'])}); }

  // ---------- the drizzle round the barrier (he "freezes in the rain for weeks", 8.2) : thin falling streaks, only drawn when you are near
  { const N=420, R=24, c=fr.world(0,0,-3), pos=new Float32Array(N*6), base=new Float32Array(N*3);
    for(let i=0;i<N;i++){ const a=XR(0,6.28), r=R*Math.sqrt(XR(0,1)), x=c.x+Math.sin(a)*r, z=c.z+Math.cos(a)*r; base[i*3]=x; base[i*3+1]=hAt(x,z); base[i*3+2]=z; pos[i*6+1]=base[i*3+1]+XR(0,16); }
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.boundingSphere=new THREE.Sphere(V3(c.x,yB+8,c.z),R+10);
    const L=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0x9aa2bc,transparent:true,opacity:.34,depthWrite:false,fog:true})); L.frustumCulled=true; L.visible=false; scene.add(L);
    EXIT.rain={L,pos,base,N}; }

  // ---------- the bank between the valley and Blackwood (RIDGE_Z) : already too steep to climb (00.12) ; solids, boulders and brambles
  // make it a wall you can see and that nothing slips through. Open only between the palisade wings
  { const BR=MC(0x1e1626), BRT=MC(0x2c2034), bush=k=>G('exBramble'+k,()=>{ const g=new THREE.IcosahedronGeometry(1,0); jitter(g,.45); return g; });
    const seg=(x0,x1)=>{ for(let x=x0;x<x1;x+=6){ const xc=Math.min(x+3,x1-1), w=Math.min(6.4,x1-x+.4); EXIT.bank.push(addSolid(xc,RIDGE_Z,w,2.6,0,hAt(xc,RIDGE_Z)+4)); }
      for(let x=x0;x<x1;x+=XR(1.6,2.6)){ const z=RIDGE_Z+XR(-2.4,2.6), y=hAt(x,z), s=XR(.7,1.4), f=new Frame(x,y,z,XR(0,6.28));
        f.geo(bush(0),XR(0,1)<.5?BR:BRT,0,s*.35,0,0,0,0,s*1.1,s*.75,s); f.geo(bush(1),BR,XR(-.6,.6),s*.2,XR(-.6,.6),0,0,0,s*.7,s*.55,s*.7,false);
        if(XR(0,1)<.28){ const r=XR(.9,1.9); f.geo(rockGeo(Math.floor(XR(0,3))),MAT.stone,XR(-1,1),-r*.2,XR(-1,1),XR(0,3),XR(0,6),XR(0,3),r,r*XR(.6,.9),r); }
        if(XR(0,1)<.22) for(let k=0;k<3;k++) f.geo(G('exThorn',()=>new THREE.ConeGeometry(.05,.9,4)),BRT,XR(-.6,.6),s*.6,XR(-.6,.6),XR(-.5,.5),0,XR(-.5,.5),1,XR(.8,1.4),1,false); } };
    seg(BLACKWOOD.x0-4,154); seg(190,BLACKWOOD.x1-6); }
}

// ---------- the living parts : the gate lifting, Hobb shivering and watching you, the brazier the rain puts out, the drizzle
function openGate(snap){ if(EXIT.open) return; EXIT.open=true; setSolid(EXIT.gate,false); if(snap) EXIT.k=1;
  else { noiseBurst(.5,.05,600); beep(180,.6,'sawtooth',.02,0,.7); beep(120,.35,'triangle',.03,.55); } }
// the Ember Coat on his shoulders (8.2 : "il porte ton manteau") : brown fur with ember-red crystals that glow, and a little warm light
function hobbWarm(){ if(!HOBB||HOBB.warm) return; HOBB.warm=true; const g=HOBB.g;
  const mk=(em)=>canvasTex(128,128,(c,W,H)=>{ c.fillStyle=em?'#000':'#5a4636'; c.fillRect(0,0,W,H);
    if(!em) for(let i=0;i<900;i++){ c.strokeStyle=`rgba(${Math.random()<.5?'40,28,20':'150,120,92'},${.2+Math.random()*.3})`; c.lineWidth=1; const x=Math.random()*W, y=Math.random()*H; c.beginPath(); c.moveTo(x,y); c.lineTo(x+Math.random()*3-1.5,y+4+Math.random()*5); c.stroke(); }
    for(let i=0;i<26;i++){ const x=(i*37)%W+Math.random()*8, y=(i*53)%H+Math.random()*8; c.fillStyle=em?'#ff7a2a':'#c2471e'; c.beginPath(); c.moveTo(x,y-4); c.lineTo(x+3,y); c.lineTo(x,y+4); c.lineTo(x-3,y); c.fill(); } });
  const piv=addCloak(g,0x5a4636,false), mesh=piv.children[0];
  if(mesh){ mesh.material=new THREE.MeshLambertMaterial({map:mk(false),emissive:new THREE.Color(0xffffff),emissiveMap:mk(true),emissiveIntensity:1.6,side:THREE.DoubleSide}); mesh.scale.multiplyScalar(1.06); mesh.castShadow=true; }
  g.rotation.z=0; HOBB.light=lightSrc(HOBB.pos.x,HOBB.pos.y+.4,HOBB.pos.z,0xff6a2a,8,.6); }
function exitTick(dt,focus){ if(!HOBB) return; const st=typeof S!=='undefined'&&S.st;
  const d=dxz(focus,BARRIER), play=GAME.state==='play';
  if(st&&st.gateOpen&&!EXIT.open){ openGate(!play||d>70); }
  if(st&&st.gateOpen&&!HOBB.warm) hobbWarm();
  if(EXIT.open&&EXIT.k<1){ EXIT.k=Math.min(1,EXIT.k+dt/1.6); }
  if(EXIT.pivot) EXIT.pivot.rotation.z=-1.32*smooth(EXIT.k)+(EXIT.open&&EXIT.k<1?Math.sin(EXIT.k*30)*.01:0);
  const R=EXIT.rain; R.L.visible=d<110; if(d>140) return;
  // Hobb : the idle clip, a shiver while he is cold, he turns to look at you when you come close, his teeth chatter
  const g=HOBB.g, u=g.userData; u.lod=d>30&&!cam.cine; animFolk(g,0,dt,GAME.t);
  const pd=play?dxz(player.pos,HOBB.pos):99, want=pd<6?Math.atan2(player.pos.x-HOBB.pos.x,player.pos.z-HOBB.pos.z):HOBB.home;
  let da=want-g.rotation.y; da=Math.atan2(Math.sin(da),Math.cos(da)); g.rotation.y+=da*Math.min(1,dt*2.5);
  if(!HOBB.warm){ g.rotation.z=Math.sin(GAME.t*41)*.007*(.6+.4*Math.sin(GAME.t*1.3)); if(pd<7&&(HOBB.chat-=dt)<=0){ HOBB.chat=R0(1.6,3.4); for(let k=0;k<4;k++) beep(1700+k*60,.016,'square',.006,k*.05); } }
  // the brazier : the rain puts it out, it sputters back
  const f=EXIT.fire; f.t-=dt;
  if(f.t<=0){ if(f.on){ f.on=false; f.t=R0(2.2,3.8); const i=FIRES.indexOf(f.F); if(i>=0) FIRES.splice(i,1); f.L.power=0; f.em.userData.k=.25;
      for(let k=0;k<6;k++) SMOKEP.spawn(f.p.x+R0(-.15,.15),f.p.y+.1,f.p.z+R0(-.15,.15),R0(-.2,.2),R0(.6,1.1),R0(-.2,.2),R0(1.5,2.6),.6,COL(0x7a7480),.32,-.02,1.1,.99);
      if(pd<14) noiseBurst(.35,.03,2600); }
    else { f.on=true; f.t=R0(6,12); FIRES.push(f.F); f.L.power=f.power; f.em.userData.k=4; } }
  else if(!f.on&&f.L.power<f.power*.3&&f.t<.6){ f.L.power=f.power*(.6-f.t)*.5; }
  // the drizzle : streaks fall at 11 m/s, slanted by the wind, and start again at the top
  if(R.L.visible){ const P=R.pos, Bs=R.base, fall=11*dt;
    for(let i=0;i<R.N;i++){ let y=P[i*6+1]-fall; if(y<Bs[i*3+1]) y=Bs[i*3+1]+R0(12,16); const x=Bs[i*3]+(y-Bs[i*3+1])*.12, z=Bs[i*3+2];
      P[i*6]=x; P[i*6+1]=y; P[i*6+2]=z; P[i*6+3]=x+.06; P[i*6+4]=y-.55; P[i*6+5]=z; }
    R.L.geometry.attributes.position.needsUpdate=true; } }
const R0=(a,b)=>a+Math.random()*(b-a);   // runtime randomness (the brazier, the rain) : not the seeded build stream
// hooked on the per-frame emitters (05_fx.js), with a fresh call so a later wrapper still runs
{ const _ue=updateEmitters; updateEmitters=function(dt,focus){ _ue(dt,focus); exitTick(dt,focus); }; }
// Hobb gets a round shadow like the other people (12_look.js)
{ const _la=lookActors; lookActors=function(all){ const a=_la(all); if(HOBB) a.push(HOBB.g); return a; }; }

// ----- 04g_blackwood_places.js
// ===================== 04g BLACKWOOD PLACES (step 4, design document 7.1, 6.2, 6.4 item 2, the Places section) : past Hobb Garrow's barrier.
// The black brook (its water ; the groove and its black bed are in 02_terrain.js), The Woodcutter's Hut (Bram Ashfell's cabin, his notebook),
// Thornhollow Cottage (outside only, hidden in a corner : walking near it finds it), the goblin camp's stake fence and its smoke.
// Anchors (WOODHUT, THORNHOLLOW, GCAMP, BROOK_PTS) are in 01e_map.js ; their pads are reserved in 02_terrain.js.
// Static parts go through Frame (merged at the end) ; the hut's roof is a real mesh, hidden while you stand inside (the cutaway).
// a small private random stream, so this file does not shift the shared RS / rnd stream the other files use
let _bwpS=0x2b1d9;
function bwpR(a=0,b=1){ _bwpS=(_bwpS+0x6D2B79F5)|0; let t=Math.imul(_bwpS^_bwpS>>>15,1|_bwpS); t=t+Math.imul(t^t>>>7,61|t)^t; return a+(b-a)*(((t^t>>>14)>>>0)/4294967296); }
const bwpQ=v=>Math.round(v*10)/10;   // lengths rounded, so the geometry cache stays small
// a Frame whose parts become real meshes in one Group (it can be hidden), instead of being merged into the static cells
class BwpDyn extends Frame{
  constructor(x,y,z,ry=0,bag=null){ super(x,y,z,ry); this.bk=bag||new Map(); }   // frames that share a bag end up in the same few meshes
  geo(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){ const m=typeof mat==='number'?MC(mat):mat, g=geo.index?geo.toNonIndexed():geo.clone(); g.applyMatrix4(this.local(x,y,z,rx,ry,rz,sx,sy,sz));
    for(const k of Object.keys(g.attributes)) if(!KEEP.includes(k)) g.deleteAttribute(k);
    if(!g.attributes.uv) g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); g.morphAttributes={};
    let b=this.bk.get(m); if(!b) this.bk.set(m,b=[]); b.push(g); return this; }
  build(cull=false){ return bwpBuild(this.bk,cull); } }
function bwpBuild(bag,cull){ const grp=new THREE.Group(); for(const [m,list] of bag){ const g=mergeGeometries(list,false); g.computeBoundingSphere(); const me=new THREE.Mesh(g,m); me.castShadow=me.receiveShadow=true; me.matrixAutoUpdate=false; grp.add(me); if(cull) farCull(me); } scene.add(grp); return grp; }
// ---------- materials
const BWP={water:[],hutRoof:null,hutIn:false};
const BWP_LOG=new THREE.MeshLambertMaterial({map:barkTex().map,color:0x5a4a62});            // black logs (#1A1420 once the bark is under it)
const BWP_PLOG=new THREE.MeshLambertMaterial({map:barkTex().map,color:0xb07ad0});           // purple logs (the Places section : "piles de bûches violettes")
const BWP_CUT=MC(0x7a5a40), BWP_HAFT=MC(0x3a2618), BWP_STAKE=MC(0x2e2018);
const BWP_STONE=new THREE.MeshLambertMaterial({map:mossTex().map,color:0x9a84c0,flatShading:true});   // stones with violet moss (#4B3A63, 7.1)
const BWP_BONE=new THREE.MeshLambertMaterial({map:boneTex().map,flatShading:true});
const BWP_LEAF=new THREE.MeshLambertMaterial({map:LEAF.twisted.map,color:0x8a5cc0,flatShading:true});  // the Blackwood canopy colour, for trees built by hand here
const BWP_CLAW=new THREE.MeshLambertMaterial({map:canvasTex(64,128,(g,W,H)=>{ g.fillStyle='#1e1612'; g.fillRect(0,0,W,H);
  for(let x=0;x<W;x+=16){ g.fillStyle=`rgb(${46+Math.random()*14},${34+Math.random()*10},${26+Math.random()*8})`; g.fillRect(x+1,0,14,H); }
  g.strokeStyle='rgba(200,184,150,.85)'; g.lineCap='round'; for(let k=0;k<4;k++){ g.lineWidth=2.4; g.beginPath(); g.moveTo(12+k*10,40+k*3); g.lineTo(24+k*10,96+k*2); g.stroke(); }   // four claw gouges
  speckle(g,W,H,500,.2,false,1.5); })});
const BWP_WIN=(()=>{ const t=canvasTex(64,64,(g,W,H)=>{ const gr=g.createRadialGradient(W/2,H*.55,3,W/2,H*.55,W*.8); gr.addColorStop(0,'#fff6c0'); gr.addColorStop(.5,'#ffd060'); gr.addColorStop(1,'#8a5a10'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  g.strokeStyle='#1a1008'; g.lineWidth=5; g.strokeRect(2,2,W-4,H-4); g.lineWidth=3; g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.moveTo(0,H/2); g.lineTo(W,H/2); g.stroke(); });
  return glowMat(0x302008,0xffd060,1.6,{map:t,emissiveMap:t}); })();                     // Thornhollow's one yellow window (6.4 item 2 : strong colour, yellow)
// ---------- the black brook (7.1) : black water with slow violet streaks, draped in its groove ; mossy stones on the banks, beast bones, two fords
{ const P=BROOK.pts; let i0=0, i1=P.length-1;
  while(i0<i1&&(P[i0].x<BLACKWOOD.x0+16||slopeAt(P[i0].x,P[i0].z)>.2)) i0++;                // the ends climb into Blackwood's rims : the water starts and stops before that
  while(i1>i0&&(P[i1].x>BLACKWOOD.x1-30||slopeAt(P[i1].x,P[i1].z)>.2)) i1--;
  const streak=(glow)=>{ const t=canvasTex(64,256,(g,W,H)=>{ g.fillStyle=glow?'#262626':'#2a2236'; g.fillRect(0,0,W,H);
      for(let i=0;i<46;i++){ const x=Math.random()*W, y=Math.random()*H, l=10+Math.random()*40; g.strokeStyle=glow?`rgba(255,255,255,${.25+Math.random()*.5})`:`rgba(120,100,170,${.2+Math.random()*.4})`; g.lineWidth=1+Math.random()*1.5;
        g.beginPath(); g.moveTo(x,y); g.bezierCurveTo(x+3,y+l*.3,x-3,y+l*.6,x+(Math.random()-.5)*4,y+l); g.stroke(); } });
    t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
  const map=streak(false), em=streak(true); BWP.water.push(map,em);
  const mat=glowMat(0x4a4058,0x6a44c8,1.1,{map,emissiveMap:em,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const pos=[], uv=[], idx=[], W=2.8, SEG=4; let along=0;
  for(let i=i0;i<=i1;i++){ const p=P[i], q=P[Math.min(i+1,P.length-1)], o=P[Math.max(i-1,0)], tx=q.x-o.x, tz=q.z-o.z, tl=Math.hypot(tx,tz)||1, nx=-tz/tl, nz=tx/tl;
    if(i>i0) along+=Math.hypot(p.x-P[i-1].x,p.z-P[i-1].z);
    const w=W*Math.min(1,.4+.6*smooth((i-i0)/6))*Math.min(1,.4+.6*smooth((i1-i)/6));   // narrow at the spring and at the sink
    for(let s=0;s<=SEG;s++){ const k=s/SEG-.5, x=p.x+nx*k*w, z=p.z+nz*k*w; pos.push(x,hAt(x,z)+.08,z); uv.push(s/SEG,along/5); } }
  for(let i=0;i<i1-i0;i++) for(let s=0;s<SEG;s++){ const a=i*(SEG+1)+s, b=a+1, c=a+SEG+1, d=c+1; idx.push(a,b,c,b,d,c); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,mat); m.receiveShadow=true; m.matrixAutoUpdate=false; scene.add(m); farCull(m);
  // stones on both banks, beast bones here and there (7.1 "des os de bêtes") : all in one bag, a few long meshes instead of a dozen static cells
  const BAG=new Map(), at=(x,y,z,ry)=>new BwpDyn(x,y,z,ry,BAG);
  const RG=[0,1,2].map(k=>G('bwpStone'+k,()=>jitter(new THREE.DodecahedronGeometry(1,0),.35)));
  for(let i=i0+1;i<i1;i+=2){ const p=P[i], q=P[i+1], tx=q.x-p.x, tz=q.z-p.z, tl=Math.hypot(tx,tz)||1, nx=-tz/tl, nz=tx/tl;
    for(const side of[-1,1]){ if(bwpR()<.35) continue; const d=bwpR(1.5,2.4)*side, x=p.x+nx*d+bwpR(-.4,.4), z=p.z+nz*d+bwpR(-.4,.4), r=bwpR(.22,.6);
      at(x,hAt(x,z)-r*.35,z,bwpR(0,6.28)).geo(RG[i%3],BWP_STONE,0,0,0,bwpR(0,3),0,bwpR(0,3),r,r*bwpR(.55,.9),r*bwpR(.8,1.2)); } }
  const bone=(x,z)=>{ const f=at(x,hAt(x,z),z,bwpR(0,6.28)); for(let k=0;k<3;k++) f.geo(G('bwpBone',()=>new THREE.CylinderGeometry(.04,.05,.7,5)),BWP_BONE,bwpR(-.3,.3),.05,bwpR(-.3,.3),Math.PI/2,bwpR(0,3),0);
    if(bwpR()<.6) f.geo(G('bwpSkull',()=>{ const s=new THREE.SphereGeometry(.2,7,5); s.scale(1,.85,1.3); return s; }),BWP_BONE,bwpR(-.4,.4),.12,bwpR(-.4,.4),bwpR(-.4,.4),0,bwpR(-.5,.5)); };
  for(let n=0;n<14;n++){ const i=Math.floor(bwpR(i0+4,i1-4)), p=P[i], q=P[i+1], tx=q.x-p.x, tz=q.z-p.z, tl=Math.hypot(tx,tz)||1, d=bwpR(2.6,5)*(bwpR()<.5?-1:1); bone(p.x-tz/tl*d,p.z+tx/tl*d); }
  // two fords of flat stones (one below the hut, one on the way to the far corner) : the brook is shallow, the stones only show where to cross
  for(const fx of[WOODHUT.x-18,THORNHOLLOW.x-22]){ let i=i0, bd=1e9; for(let j=i0;j<=i1;j++){ const d=Math.abs(P[j].x-fx); if(d<bd){ bd=d; i=j; } }
    const p=P[i], q=P[i+1], tx=q.x-p.x, tz=q.z-p.z, tl=Math.hypot(tx,tz)||1, nx=-tz/tl, nz=tx/tl;
    for(let k=-2;k<=2;k++){ const x=p.x+nx*k*1.15+tx/tl*bwpR(-.3,.3), z=p.z+nz*k*1.15+tz/tl*bwpR(-.3,.3); at(x,hAt(x,z),z,bwpR(0,6)).geo(G('bwpStep',()=>jitter(new THREE.CylinderGeometry(.5,.56,.3,7),.08)),BWP_STONE,0,.06,0); } }
  // the spring (doc south end, under the rim) and the sink (doc north end, where the water goes into the rocks)
  for(const [i,dir] of [[i1,1],[i0,-1]]){ const p=P[i], q=P[i-dir], tx=p.x-q.x, tz=p.z-q.z, tl=Math.hypot(tx,tz)||1, ux=tx/tl, uz=tz/tl;
    for(let k=0;k<9;k++){ const a=(k/8-.5)*2.6, r=bwpR(1.6,2.6), x=p.x+(ux*Math.cos(a)-uz*Math.sin(a))*r, z=p.z+(uz*Math.cos(a)+ux*Math.sin(a))*r, s=bwpR(.5,1.1);
      at(x,hAt(x,z)-s*.3,z,bwpR(0,6)).geo(RG[k%3],BWP_STONE,0,0,0,bwpR(0,3),0,bwpR(0,3),s,s*bwpR(.7,1),s); if(s>.8) addSolid(x,z,s*1.3,s*1.3); }
    if(dir<0){ const h=new THREE.Mesh(new THREE.CircleGeometry(1.3,10).rotateX(-Math.PI/2),MAT.dark); h.position.set(p.x+ux*.8,hAt(p.x+ux*.8,p.z+uz*.8)+.1,p.z+uz*.8); scene.add(h); } }
  bwpBuild(BAG,true); }
// ---------- The Woodcutter's Hut (the Places section, 7.1, 6.7 : Direct). Black logs, an axe in the stump before the door, smoke still coming from the chimney.
// Inside : the stove (still warm), purple logs, beast hides on the walls, the table with Bram Ashfell's notebook. The door was clawed open.
const BWP_HUT=(()=>{ const H=WOODHUT, y0=hAt(H.x,H.z), fr=new Frame(H.x,y0,H.z,H.ry), W=7, D=6, HW=2.5, LR=.17, LS=.32, NL=8, DX0=-1.8, DX1=-.6, DH=2.05, PITCH=.62;
  const logX=(xa,xb,z,y)=>fr.geo(cylGeo(LR,LR,bwpQ(xb-xa),7,1.2),BWP_LOG,(xa+xb)/2,y,z,0,0,Math.PI/2), logZ=(x,za,zb,y)=>fr.geo(cylGeo(LR,LR,bwpQ(zb-za),7,1.2),BWP_LOG,x,y,(za+zb)/2,Math.PI/2,0,0);
  for(let k=0;k<NL;k++){ const y=LR+k*LS;
    logX(-W/2-.3,W/2+.3,-D/2,y);                                                              // back wall
    if(y<DH){ logX(-W/2-.3,DX0,D/2,y); logX(DX1,W/2+.3,D/2,y); } else logX(-W/2-.3,W/2+.3,D/2,y);   // front wall, the door gap
    for(const sx of[-1,1]) logZ(sx*W/2,-D/2-.3,D/2+.3,y+LS/2); }                              // side walls, a half log up (the corners notch)
  const rise=Math.tan(PITCH)*D/2; for(const sx of[-1,1]) fr.geo(gableGeo(D+.2,rise),MAT.plankD,sx*(W/2+.02),HW+.05,0,0,sx*Math.PI/2,0);
  // the roof : a real mesh (hidden while you are inside)
  { const dy=new BwpDyn(H.x,y0,H.z,H.ry); gableRoof(dy,W+.2,D,HW+.08,PITCH,MAT.shingle,.45); BWP.hutRoof=dy.build(); }
  // door frame, and the door : torn open, hanging on one hinge against the wall, four claw gouges on it
  for(const x of[DX0,DX1]) fr.box(.14,DH,.14,MAT.beam,x,DH/2,D/2+.12,0); fr.box(DX1-DX0+.3,.16,.16,MAT.beam,(DX0+DX1)/2,DH+.05,D/2+.12,0);
  fr.box(1.15,1.95,.07,BWP_CLAW,DX0-.62,1.02,D/2+.34,0,0,-.32,.04);
  lantern(fr,(DX0+DX1)/2,2.42,D/2+.52);                                                         // the lit lantern over a door you can go in (6.6)
  fr.box(.08,.62,.7,MAT.winDark,-W/2-.2,1.45,.6,0); for(const z of[.22,.98]) fr.box(.1,.72,.08,MAT.beam,-W/2-.22,1.45,z,0);   // a small dark window
  // the chimney (stone, on the doc south gable) : smoke still coming
  { const ch=HW+rise+1.3; fr.box(1,ch,.9,MAT.stone,W/2+.55,ch/2,-.8,1.2); fr.box(1.2,.16,1.1,MAT.stone,W/2+.55,ch+.08,-.8,1.2);
    const w=fr.world(W/2+.55,ch+.4,-.8); SMOKERS.push({x:w.x,y:w.y,z:w.z,t:0}); const s=fr.world(W/2+.55,0,-.8); addSolid(s.x,s.z,1.1,1,H.ry,y0+ch); }
  // inside : plank floor, the stove (warm), the table and the notebook, a cot without a mattress, purple logs, hides on the walls
  fr.box(W-.35,.06,D-.35,MAT.plankD,0,.03,0,1.4);
  { const sx=2.55, sz=-2.15; fr.box(.8,.85,.7,MAT.iron,sx,.45,sz,0); fr.box(.9,.06,.8,MAT.iron,sx,.9,sz,0); fr.box(.42,.07,.02,glowMat(0x2a0a04,0xff6a1a,2.6),sx,.5,sz+.36,0,0,0,0,false);
    fr.cyl(.08,.08,1.4,MAT.iron,sx,1.62,sz,6); fr.geo(cylGeo(.08,.08,1.05,6),MAT.iron,sx+.5,2.3,sz,0,0,Math.PI/2);
    const w=fr.world(sx,1.3,sz+.5); lightSrc(w.x,w.y,w.z,0xff7a2a,16,1.3); const s=fr.world(sx,0,sz); addSolid(s.x,s.z,1,.9,H.ry,y0+1); }
  const TB={x:-.5,z:-1.75}; fr.box(1.3,.07,.78,MAT.plank,TB.x,.76,TB.z,.8); for(const ax of[-.55,.55]) for(const az of[-.3,.3]) fr.box(.07,.74,.07,MAT.beam,TB.x+ax,.37,TB.z+az,0);
  fr.box(.24,.02,.32,MC(0xd8ccb0),TB.x-.12,.805,TB.z+.05,0,0,.12,-.06); fr.box(.24,.02,.32,MC(0xd0c4a4),TB.x+.12,.805,TB.z+.05,0,0,.12,.06); fr.box(.03,.03,.32,MC(0x3a2618),TB.x,.8,TB.z+.05,0,0,.12,0);   // the notebook, open
  fr.cyl(.04,.04,.1,MC(0xd8d0b0),TB.x+.45,.84,TB.z-.2,6); fr.box(.4,.45,.4,MAT.plankD,TB.x+.1,.23,TB.z+.85,.6);                     // a burnt-down candle, a stool
  { const s=fr.world(TB.x,0,TB.z); addSolid(s.x,s.z,1.35,.85,H.ry,y0+.8); }
  { const cx=-2.85, cz=-1.1; for(const ax of[-.38,.38]) fr.box(.08,.08,1.9,MAT.beam,cx+ax,.42,cz,0); for(const az of[-.9,.9]) fr.box(.84,.08,.08,MAT.beam,cx,.42,cz+az,0);
    for(let k=-3;k<=3;k++) fr.box(.76,.03,.12,MAT.plankD,cx,.45,cz+k*.26,0); for(const ax of[-.38,.38]) for(const az of[-.9,.9]) fr.box(.08,.42,.08,MAT.beam,cx+ax,.21,cz+az,0);
    const s=fr.world(cx,0,cz); addSolid(s.x,s.z,.9,2,H.ry,y0+.5); }
  const logPile=(cx,cz,rows,along='x')=>{ for(let r=0;r<rows;r++) for(let k=0;k<rows-r+1;k++){ const o=(k-(rows-r)/2)*.27; along==='x'?fr.geo(cylGeo(.13,.13,.7,6,.8),BWP_PLOG,cx,.13+r*.23,cz+o,0,0,Math.PI/2):fr.geo(cylGeo(.13,.13,.7,6,.8),BWP_PLOG,cx+o,.13+r*.23,cz,Math.PI/2,0,0); } };
  logPile(1.1,-2.4,3,'z'); logPile(2.75,.9,3,'x'); { const a=fr.world(1.1,0,-2.4), b=fr.world(2.75,0,.9); addSolid(a.x,a.z,1.2,.7,H.ry,y0+.8); addSolid(b.x,b.z,.75,1.2,H.ry,y0+.8); }
  const hide=FM('ghide2',fabTex('fur',0x3a2a1c)), leather=FM('ghide',fabTex('leather',0x5a4028));
  fr.box(1.1,.8,.02,hide,-1.6,1.55,-D/2+.2,0,0,0,.06); fr.box(.9,1.05,.02,leather,.75,1.5,-D/2+.2,0,0,0,-.05); fr.box(.02,.85,1.0,hide,W/2-.2,1.5,-.1,0,.04,0,0);
  // outside : the stump with the axe in it, chips, split logs, the woodpile under the eaves
  { const sx=1.5, sz=D/2+1.7; fr.cyl(.42,.52,.62,BWP_LOG,sx,.31,sz,9,1); fr.cyl(.41,.41,.02,BWP_CUT,sx,.625,sz,9);
    const ax=fr.sub(sx+.05,.6,sz,.7); ax.geo(cylGeo(.024,.028,.82,6),BWP_HAFT,0,.39*Math.cos(.62),.39*Math.sin(.62),.62,0,0); ax.box(.05,.2,.16,MAT.iron,0,.02,-.03,0,.62,0,0);
    for(let k=0;k<9;k++){ const a=bwpR(0,6.28), r=bwpR(.6,1.4); fr.box(.12,.03,.07,BWP_CUT,sx+Math.sin(a)*r,.02,sz+Math.cos(a)*r,0,0,bwpR(0,3),0); }
    for(let k=0;k<4;k++) fr.geo(G('bwpHalf',()=>new THREE.CylinderGeometry(.14,.14,.5,6,1,false,0,Math.PI)),BWP_PLOG,sx-.9+k*.22,.07,sz+.7,0,bwpR(-.3,.3),Math.PI/2);
    const s=fr.world(sx,0,sz); addSolid(s.x,s.z,.9,.9,H.ry,y0+.7); }
  for(let r=0;r<4;r++) for(let k=0;k<14;k++) fr.geo(cylGeo(.13,.13,.62,6,.8),BWP_PLOG,-W/2-.72,.13+r*.24,-1.9+k*.27+(r%2)*.13,0,0,Math.PI/2);
  for(const z of[-2.1,2.05]) fr.box(.1,1.1,.1,MAT.beam,-W/2-.72,.55,z,0);
  { const s=fr.world(-W/2-.72,0,0); addSolid(s.x,s.z,.8,4.4,H.ry,y0+1); }
  // the walls (the front one in two pieces round the door)
  { const top=y0+HW+.1, P=(x,z,w,d)=>{ const s=fr.world(x,0,z); addSolid(s.x,s.z,w,d,H.ry,top); };
    P(0,-D/2,W+.6,.4); for(const sx of[-1,1]) P(sx*W/2,0,.4,D+.6); P((-W/2-.3+DX0)/2,D/2,DX0+W/2+.3,.4); P((DX1+W/2+.3)/2,D/2,W/2+.3-DX1,.4); }
  return {x:H.x,z:H.z,ry:H.ry,W,D,y:y0,note:fr.world(TB.x,.8,TB.z),door:fr.world((DX0+DX1)/2,0,D/2+1)}; })();
// Bram's notebook (the Places section [PROPOSÉ] lines). Reading it the first time, you keep his last page : S.st.bramNote
function bwpReadNotebook(){ const first=!S.st.bramNote, way=docDir(GCAMP.x-WOODHUT.x,GCAMP.z-WOODHUT.z);
  say("Bram's notebook",['<i>Bram Ashfell. Wood for the castle, every tenth day.</i>','<i>Ninth night. Goblins at the brook again. Four of them.</i>',
    '<i>They carried cloth sacks toward their camp. The sacks were moving.</i>','<i>Something scratched at the door all night. I am going to look. If I don\'t come back, it\'s the camp.</i>'],
    ()=>{ if(!first) return; S.st.bramNote=true; say('',[`<i>(You tear out the last page and keep it. The tracks in the mud go ${way}, across the black brook, toward the goblin camp.)</i>`],()=>msg('<b>Bram\'s last page</b><br>"If I don\'t come back, it\'s the camp."',3.5)); }); }
addInteract({pos:BWP_HUT.note,r:1.9,label:()=>S.st.bramNote?'Read Bram\'s notebook again':'Read Bram\'s notebook',act:bwpReadNotebook});
// ---------- Thornhollow Cottage, outside (6.2, 6.4 item 2) : one storey half eaten by the forest, grey planks, a leaning shingle roof, a stone chimney,
// one yellow window. Hidden in the far corner, no path goes there. Its door has no handle yet : you can go in from step 7 (the Land Office, 6.2)
const BWP_THORN=(()=>{ const T=THORNHOLLOW, y0=hAt(T.x,T.z), fr=new Frame(T.x,y0,T.z,T.ry), W=T.w, D=T.d, H=2.6, PITCH=.55, LEAN=.06;
  fr.box(W+.35,.4,D+.35,MAT.rubble,0,.08,0,1.5);
  const wall=(xa,xb,ya,yb)=>fr.box(xb-xa,yb-ya,.18,MAT.plankG,(xa+xb)/2,(ya+yb)/2,D/2,1.5);
  fr.box(W,H,.18,MAT.plankG,0,H/2,-D/2,1.5); for(const sx of[-1,1]) fr.box(.18,H,D,MAT.plankG,sx*W/2,H/2,0,1.5);
  const DC=-1.5, WC=1.4; wall(-W/2,DC-.55,0,H); wall(DC+.55,WC-.5,0,H); wall(WC+.5,W/2,0,H); wall(WC-.5,WC+.5,0,1); wall(WC-.5,WC+.5,1.8,H); wall(DC-.55,DC+.55,2.02,H);
  for(const k of[-.58,.58]) fr.box(.09,2,.12,MAT.beam,DC+k,1,D/2+.06,0);
  fr.box(1.08,1.98,.08,MAT.plankD,DC,.99,D/2+.02,1.2); for(const y of[.45,1.5]) fr.box(1,.12,.05,MAT.plankD,DC,y,D/2+.08,0);   // the door : planks, no handle (6.6)
  fr.box(1,.8,.05,BWP_WIN,WC,1.4,D/2+.03,0,0,0,0,false); for(const [w,h,x,y] of [[1.15,.1,WC,1.83],[1.25,.12,WC,.97],[.1,.86,WC-.55,1.4],[.1,.86,WC+.55,1.4]]) fr.box(w,h,.12,MAT.beam,x,y,D/2+.06,0);
  { const w=fr.world(WC,1.4,D/2+.7); lightSrc(w.x,w.y,w.z,0xffd060,12,.2); }
  // corner posts (one leans) and the dark gaps where planks are missing
  for(const sx of[-1,1]) for(const sz of[-1,1]) fr.box(.2,H+.1,.2,MAT.beam,sx*(W/2+.02),H/2,sz*(D/2+.02),0,0,0,sx<0&&sz<0?.07:0);
  for(const [x,y] of [[-2.6,1.9],[2.9,.6],[-.2,2.2]]) fr.box(.9,.07,.02,MAT.dark,x,y,-D/2-.1,0);
  // the leaning roof : two shingle slopes that sag toward the doc west end, moss on them
  const rise=Math.tan(PITCH)*D/2, half=D/2+.4, sl=Math.hypot(half,Math.tan(PITCH)*half);
  for(const s of[-1,1]){ fr.box(W+.8,.14,sl,MAT.shingle,0,H+rise-Math.tan(PITCH)*half/2+.05,s*half/2,1.6,s*PITCH,0,LEAN);
    for(let k=0;k<3;k++){ const x=bwpR(-3,3), t=bwpR(.2,.8); fr.box(bwpR(.8,1.8),.05,bwpR(.6,1.2),MAT.moss,x,H+rise-Math.tan(PITCH)*half*t+.13+x*LEAN,s*half*t,1,s*PITCH,0,LEAN); } }
  fr.box(W+.9,.2,.26,MAT.beam,0,H+rise+.1,0,0,0,0,LEAN);
  for(const sx of[-1,1]) fr.geo(gableGeo(D+.1,rise+sx*W/2*Math.sin(LEAN)),MAT.plankG,sx*(W/2+.03),H,0,0,sx*Math.PI/2,0);
  { const cx=W/2-1.3, cz=-D/2-.45, ch=H+rise+1; fr.box(1,ch,.9,MAT.stone,cx,ch/2,cz,1.2); fr.box(1.2,.16,1.1,MAT.stone,cx,ch+.08,cz,1.2); const s=fr.world(cx,0,cz); addSolid(s.x,s.z,1.1,1,T.ry,y0+ch); }
  // the forest eating it : a twisted trunk grown against the doc north wall and leaning over the roof, roots over the back corner, ivy, young trees, brush
  { const tf=fr.sub(-W/2-.7,0,-1.1,.3), h=9.5; tf.geo(trunkGeo(h,.62,.16,t=>[t*t*3.6,Math.sin(t*3)*.5]),BARK,0,-.3,0);
    for(const [t,a,l] of [[.55,.6,3.2],[.7,-.8,2.8],[.85,2.2,2.4]]) tf.geo(branch(l,.14,1,a,t*t*3.6,h*t,Math.sin(t*3)*.5),BARK,0,-.3,0);
    for(const [x,y,z,r] of [[3.6,h+.2,.3,2.5],[2.2,h-.8,1.8,2],[4.4,h-1.4,-1.2,1.9],[1.2,h-2.4,-1.4,1.6],[3,h-.4,-2.4,1.7]]) tf.geo(clump(r,x,y,z,.7),BWP_LEAF,0,0,0);
    const s=fr.world(-W/2-.7,0,-1.1); addSolid(s.x,s.z,1.3,1.3,T.ry,y0+9); }
  for(const [x,y,z,rx,ry,rz,l] of [[-W/2+.6,H+.35,-D/2+.4,.2,.4,1.25,3.6],[-W/2-.2,1.4,-D/2-.1,0,.8,.5,3.2],[-W/2+1.6,H+.9,-.6,.5,-.3,1.4,3.4],[-W/2-.15,.3,1.8,1.45,0,.15,2.6]])
    fr.geo(cylGeo(.13,.09,l,6,1),BARK,x,y,z,rx,ry,rz);
  for(const [x,y,z,w,h] of [[-W/2-.11,1.1,-1.8,0,2],[-W/2-.11,.7,.6,0,1.3],[-2,.8,-D/2-.11,1.8,1.5],[1.2,1.6,-D/2-.11,1.2,1.1]]) fr.box(w||.04,h,w?.04:1.4,MAT.moss,x,y,z,1);
  for(const [x,z,s] of [[-6.5,-4.5,.8],[6.2,-5.5,.95],[-7.5,2.5,.7]]){ const tf=fr.sub(x,0,z,bwpR(0,6)), h=8*s; tf.geo(trunkGeo(h,.35*s,.1,t=>[Math.sin(t*3.2+x)*t,Math.cos(t*2.6+z)*t*.8]),BARK,0,-.3,0);
    const top=[Math.sin(3.2+x),Math.cos(2.6+z)*.8]; tf.geo(clump(2*s,top[0],h+.3,top[1],.75),BWP_LEAF,0,0,0); tf.geo(clump(1.5*s,top[0]+.8,h-1,top[1]-.6,.7),BWP_LEAF,0,0,0);
    const w=fr.world(x,0,z); addSolid(w.x,w.z,.6,.6); }
  for(const [x,z,r] of [[-5.2,1.5,1.3],[-5.4,-2.6,1.5],[-3,-4.6,1.4],[.5,-4.8,1.2],[3.8,-4.5,1.5],[5.3,-1.5,1.2],[5.6,2.4,1],[-5,3.8,.9]]) fr.geo(clump(r,x,r*.45,z,.6),BWP_LEAF,0,0,0);
  { const s=fr.world(0,0,0); addSolid(s.x,s.z,W+.45,D+.45,T.ry,y0+H+.2); }
  return {x:T.x,z:T.z,y:y0}; })();
const BWP_FIND_R=15;   // walking this close to Thornhollow finds it (6.2 : "tu la découvres en explorant")
// ---------- the goblin camp (7.1 : "derrière une clôture de pieux", 10 #28 : "la palissade et la fumée du camp se voient de loin") : a stake palisade
// outside 04c's ring of short stakes, open on the same side (world +z, toward the brook), a skull on each gate post, and smoke over the fire
{ const C=GCAMP, R=14.6, GATE=.62, y0=hAt(C.x,C.z), step=.4/R, wood=BWP_STAKE;
  const stake=G('bwpStake',()=>{ const c=new THREE.CylinderGeometry(.15,.17,1,6); c.translate(0,.5,0); return c; }), tip=G('bwpTip',()=>{ const c=new THREE.ConeGeometry(.15,.45,6); c.translate(0,.22,0); return c; });
  for(let a=GATE;a<=Math.PI*2-GATE+1e-6;a+=step){ const x=C.x+Math.sin(a)*R, z=C.z+Math.cos(a)*R, y=hAt(x,z), h=bwpR(2.5,3.3), f=new Frame(x,y,z,a);
    f.geo(stake,wood,0,-.3,0,0,0,0,1,h+.3,1); f.geo(tip,wood,0,h,0); }
  for(let a=GATE+.05;a<Math.PI*2-GATE-.1;a+=.2){ const b=Math.min(a+.2,Math.PI*2-GATE-.05); for(const hy of[.9,2.0]){ const xa=C.x+Math.sin(a)*(R-.22), za=C.z+Math.cos(a)*(R-.22), xb=C.x+Math.sin(b)*(R-.22), zb=C.z+Math.cos(b)*(R-.22);
      const l=Math.hypot(xb-xa,zb-za), ya=hAt(xa,za), yb=hAt(xb,zb); new Frame((xa+xb)/2,(ya+yb)/2,(za+zb)/2,Math.atan2(xb-xa,zb-za)).box(.1,.14,bwpQ(l+.2),MAT.plankD,0,hy,0,0,-Math.atan2(yb-ya,l),0,0); } }
  for(let a=GATE;a<Math.PI*2-GATE-1e-6;){ const b=Math.min(a+3/R,Math.PI*2-GATE), xa=C.x+Math.sin(a)*R, za=C.z+Math.cos(a)*R, xb=C.x+Math.sin(b)*R, zb=C.z+Math.cos(b)*R;
    addSolid((xa+xb)/2,(za+zb)/2,.5,Math.hypot(xb-xa,zb-za)+.4,Math.atan2(xb-xa,zb-za),y0+3); a=b; }
  for(const s of[-1,1]){ const a=s>0?GATE-.03:Math.PI*2-GATE+.03, x=C.x+Math.sin(a)*R, z=C.z+Math.cos(a)*R, f=new Frame(x,hAt(x,z),z,a);
    f.cyl(.22,.26,4.3,wood,0,1.95,0,7); f.geo(G('skull',()=>{ const k=new THREE.SphereGeometry(.42,8,6); k.scale(1,1.05,1.15); return k; }),BWP_BONE,0,4.35,0,0,Math.PI,0,.8,.8,.8);
    for(const h of[-1,1]) f.geo(G('ghorn',()=>new THREE.ConeGeometry(.09,.7,5)),BWP_BONE,h*.34,4.62,0,0,0,-h*.9); addSolid(x,z,.6,.6); }
  SMOKERS.push({x:C.x,y:y0+2.6,z:C.z,t:0}); }
// ---------- names on the zone line, and each frame (the hut's roof cutaway, the water, finding Thornhollow)
{ const _zn=zoneName; zoneName=function(p){ if(p.z<RIDGE_Z-4){ const d=(P)=>Math.hypot(p.x-P.x,p.z-P.z);
      if(d(WOODHUT)<13) return 'THE WOODCUTTER\'S HUT'; if(S.st.thornFound&&d(THORNHOLLOW)<13) return 'THORNHOLLOW COTTAGE'; if(d(GCAMP)<22) return 'THE GOBLIN CAMP';
      const n=roadNear(p.x,p.z); if(n.r===BROOK&&n.d<3.2) return 'THE BLACK BROOK'; }
    return _zn(p); }; }
function bwpTick(dt){ for(const t of BWP.water) t.offset.y+=dt*.12;
  { const H=BWP_HUT, dx=player.pos.x-H.x, dz=player.pos.z-H.z, c=Math.cos(H.ry), s=Math.sin(H.ry), lx=dx*c-dz*s, lz=dx*s+dz*c, inside=Math.abs(lx)<H.W/2-.1&&Math.abs(lz)<H.D/2-.1;
    if(inside!==BWP.hutIn){ BWP.hutIn=inside; BWP.hutRoof.visible=!inside; } }
  if(!S.st.thornFound&&!player.dead&&Math.hypot(player.pos.x-BWP_THORN.x,player.pos.z-BWP_THORN.z)<BWP_FIND_R){ S.st.thornFound=S.st.thornhollowFound=true;
    msg('<b>Thornhollow Cottage</b><br>A little cabin, half eaten by the forest. One window still glows.',4.5); SFX.good(); } }
{ const _tb=tickBlackwood; tickBlackwood=function(dt){ bwpTick(dt); return _tb(dt); }; }


// ----- 05_fx.js
// ===================== 05 FX : particle pools (embers, flames, sparks, smoke, fireworks), fireflies, fire + chimney emitters
const DOT_TEX=canvasTex(64,64,(g,W,H)=>{ const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.25,'rgba(255,255,255,.8)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); },false);
const PUFF_TEX=canvasTex(64,64,(g,W,H)=>{ for(let i=0;i<9;i++){ const x=20+Math.random()*24, y=20+Math.random()*24, r=10+Math.random()*12; const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,'rgba(255,255,255,.5)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); } },false);
class PPool{
  constructor(n,additive,tex){ this.n=n; this.i=0;
    this.pos=new Float32Array(n*3); this.col=new Float32Array(n*3); this.size=new Float32Array(n); this.alpha=new Float32Array(n);
    this.vel=new Float32Array(n*3); this.life=new Float32Array(n); this.max=new Float32Array(n); this.grav=new Float32Array(n); this.grow=new Float32Array(n); this.drag=new Float32Array(n); this.a0=new Float32Array(n);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color',new THREE.BufferAttribute(this.col,3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size',new THREE.BufferAttribute(this.size,1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('alpha',new THREE.BufferAttribute(this.alpha,1).setUsage(THREE.DynamicDrawUsage));
    this.geo=g; for(let k=0;k<n;k++) this.pos[k*3+1]=-999;
    const mat=new THREE.ShaderMaterial({uniforms:{map:{value:tex},scale:{value:innerHeight*PR*.5},fogColor:{value:scene.fog.color},fogDensity:{value:.005}},transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
      vertexShader:`attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; varying float vF; uniform float scale,fogDensity;
        void main(){ vC=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*scale/-mv.z; gl_Position=projectionMatrix*mv; float d=-mv.z; vF=1.-exp(-fogDensity*fogDensity*d*d); }`,
      fragmentShader:`uniform sampler2D map; uniform vec3 fogColor; varying vec3 vC; varying float vA; varying float vF; void main(){ vec4 t=texture2D(map,gl_PointCoord); ${additive?'gl_FragColor=vec4(vC*t.rgb*vA*t.a*(1.-vF),1.);':'gl_FragColor=vec4(mix(vC,fogColor,vF),t.a*vA);'} }`});
    this.mat=mat; this.pts=new THREE.Points(g,mat); this.pts.frustumCulled=false; scene.add(this.pts); }
  spawn(x,y,z,vx,vy,vz,life,size,c,a=1,grav=0,grow=0,drag=1){ const k=this.i; this.i=(this.i+1)%this.n;
    this.pos.set([x,y,z],k*3); this.vel.set([vx,vy,vz],k*3); this.col.set([c.r,c.g,c.b],k*3); this.life[k]=life; this.max[k]=life; this.size[k]=size; this.a0[k]=a; this.alpha[k]=a; this.grav[k]=grav; this.grow[k]=grow; this.drag[k]=drag; }
  update(dt){ const P=this.pos,V=this.vel; for(let k=0;k<this.n;k++){ if(this.life[k]<=0) continue; this.life[k]-=dt; if(this.life[k]<=0){ P[k*3+1]=-999; this.alpha[k]=0; continue; }
      const d=Math.pow(this.drag[k],dt*60); V[k*3]*=d; V[k*3+1]=V[k*3+1]*d-this.grav[k]*dt; V[k*3+2]*=d;
      P[k*3]+=V[k*3]*dt; P[k*3+1]+=V[k*3+1]*dt; P[k*3+2]+=V[k*3+2]*dt; this.size[k]+=this.grow[k]*dt;
      const f=this.life[k]/this.max[k]; this.alpha[k]=this.a0[k]*Math.min(1,f*2.5)*Math.min(1,(1-f)*8+.2); }
    for(const n of['position','color','size','alpha']) this.geo.attributes[n].needsUpdate=true; this.mat.uniforms.fogDensity.value=scene.fog.density; }
}
const GLOWP=new PPool(2600,true,DOT_TEX), SMOKEP=new PPool(700,false,PUFF_TEX);
const _c=new THREE.Color();
const COL=(h)=>_c.set(h).clone();
function sparks(p,n=18,color=0x8ae8ff,speed=6){ const c=new THREE.Color(color).multiplyScalar(2.2); for(let i=0;i<n;i++){ const a=Math.random()*6.28, u=Math.random()*2-1, s=speed*(.4+Math.random()); const r=Math.sqrt(1-u*u);
  GLOWP.spawn(p.x,p.y,p.z,Math.cos(a)*r*s,u*s*.8+2,Math.sin(a)*r*s,.25+Math.random()*.35,.12+Math.random()*.1,c,1,9,0,.92); } }
function bloodPuff(p,color=0x2a1838){ for(let i=0;i<10;i++) SMOKEP.spawn(p.x+RS(-.2,.2),p.y+RS(-.2,.2),p.z+RS(-.2,.2),RS(-1,1),RS(0,1.5),RS(-1,1),.5+Math.random()*.4,.5,new THREE.Color(color),.7,3,1.2,.9); }
function burst(p,color,n=120,speed=14,life=1.6){ const c=new THREE.Color(color).multiplyScalar(2.6); for(let i=0;i<n;i++){ const a=Math.random()*6.28, u=Math.random()*2-1, r=Math.sqrt(1-u*u), s=speed*(.75+Math.random()*.25);
  GLOWP.spawn(p.x,p.y,p.z,Math.cos(a)*r*s,u*s,Math.sin(a)*r*s,life*(.7+Math.random()*.5),.35,c,1,3.5,-.1,.965); } }
function dissolve(p,color=0x8a5aff,n=40){ const c=new THREE.Color(color).multiplyScalar(1.8); for(let i=0;i<n;i++) GLOWP.spawn(p.x+RS(-.6,.6),p.y+RS(0,1.4),p.z+RS(-.6,.6),RS(-.4,.4),RS(.8,2.4),RS(-.4,.4),1+Math.random(),.18,c,1,-.5,0,.97); }
// fireflies + forest wisps : persistent drifting points
const FLIES=(()=>{ const N=420, pos=new Float32Array(N*3), col=new Float32Array(N*3), size=new Float32Array(N), alpha=new Float32Array(N), base=[];
  for(let i=0;i<N;i++){ let x,z,kind; const r=Math.random(); if(r<.55){ x=RS(BLACKWOOD.x0,BLACKWOOD.x1); z=RS(BLACKWOOD.z0,BLACKWOOD.z1); kind=Math.random()<.5?1:2; } else if(r<.75){ x=RS(FIELD.x0,FIELD.x1); z=RS(FIELD.z0,FIELD.z1); kind=0; } else if(r<.88){ x=GLADE.x+RS(-14,14); z=GLADE.z+RS(-14,14); kind=0; } else { x=RS(-60,60); z=RS(74,114); kind=0; }
    const y=hAt(x,z)+RS(.4,3); base.push([x,y,z,Math.random()*9,RS(.3,1)]); const c=kind===0?new THREE.Color(0xd8ff6a):kind===1?new THREE.Color(0x6ae8ff):new THREE.Color(0xb07aff); c.multiplyScalar(2.4); col.set([c.r,c.g,c.b],i*3); size[i]=kind?RS(.12,.22):RS(.08,.14); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.setAttribute('size',new THREE.BufferAttribute(size,1)); g.setAttribute('alpha',new THREE.BufferAttribute(alpha,1));
  const pts=new THREE.Points(g,GLOWP.mat.clone()); pts.frustumCulled=false; scene.add(pts);
  return {update(t,night){ for(let i=0;i<N;i++){ const b=base[i]; pos[i*3]=b[0]+Math.sin(t*.4*b[4]+b[3])*1.6; pos[i*3+1]=b[1]+Math.sin(t*.7*b[4]+b[3]*2)*.6; pos[i*3+2]=b[2]+Math.cos(t*.33*b[4]+b[3])*1.6; alpha[i]=(.35+.65*Math.max(0,Math.sin(t*1.7*b[4]+b[3]*3)))*(.25+night*.75); }
    g.attributes.position.needsUpdate=true; g.attributes.alpha.needsUpdate=true; pts.material.uniforms.fogDensity.value=scene.fog.density; }}; })();
// emitters near the camera : fires (flames + embers), chimneys (smoke)
let fxAcc=0;
function updateEmitters(dt,focus){ fxAcc+=dt; if(fxAcc<1/30) return; const step=fxAcc; fxAcc=0;
  for(const f of FIRES){ const d=Math.hypot(f.x-focus.x,f.z-focus.z); if(d>70) continue; const n=f.big?3:1;
    for(let i=0;i<n;i++){ const s=f.s; GLOWP.spawn(f.x+RS(-.15,.15)*s,f.y+RS(0,.1),f.z+RS(-.15,.15)*s,RS(-.2,.2),RS(1.2,2.2)*s,RS(-.2,.2),RS(.35,.6),RS(.5,.8)*s,COL(Math.random()<.5?0xff7a1a:0xffb040).multiplyScalar(2.2),1,-1,-.6*s,.96); }
    if(Math.random()<.5*n) GLOWP.spawn(f.x,f.y+.3,f.z,RS(-.5,.5),RS(1.5,3.5),RS(-.5,.5),RS(1.2,2.4),.07,COL(0xffa040).multiplyScalar(3),1,-.3,0,.99);
    if(f.big&&Math.random()<.4) SMOKEP.spawn(f.x,f.y+1.6,f.z,RS(-.2,.2),RS(.8,1.4),RS(-.2,.2),RS(2.5,4),1.2,COL(0x2a2430),.35,-.05,1.4,.99); }
  for(const s of SMOKERS){ const d=Math.hypot(s.x-focus.x,s.z-focus.z); if(d>110) continue; s.t-=step; if(s.t>0) continue; s.t=RS(.25,.5);
    SMOKEP.spawn(s.x+RS(-.1,.1),s.y,s.z+RS(-.1,.1),RS(.2,.6),RS(.7,1.1),RS(-.2,.2),RS(3,5),.9,COL(0x6a6070),.28,-.02,1.1,.995); }
}

// ----- 05b_spores.js
// ===================== 05b SPORES : glowing spores drifting up through the Glimmerhollow (always, not only at night)
const SPORES=(()=>{ const N=900, pos=new Float32Array(N*3), col=new Float32Array(N*3), size=new Float32Array(N), alpha=new Float32Array(N), base=[];
  const pal=[0xd070ff,0xff70d0,0x60e0ff,0xb0a0ff,0xffc0ff];
  for(let i=0;i<N;i++){ let x,z,t=0; do{ x=RS(-190,-66); z=RS(-230,-108); t++; } while(hollowK(x,z)<.3&&t<30);
    const g=hAt(x,z); base.push([x,g,z,RS(0,12),RS(.25,.8),Math.random()*9]); const c=new THREE.Color(pal[i%pal.length]).multiplyScalar(RS(1.6,2.8)); col.set([c.r,c.g,c.b],i*3); size[i]=RS(.07,.2); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(col,3)); geo.setAttribute('size',new THREE.BufferAttribute(size,1)); geo.setAttribute('alpha',new THREE.BufferAttribute(alpha,1));
  const pts=new THREE.Points(geo,GLOWP.mat.clone()); pts.frustumCulled=false; scene.add(pts);
  return {update(t,dt,near){ pts.visible=near; if(!near) return; for(let i=0;i<N;i++){ const b=base[i]; b[3]+=dt*b[4]; if(b[3]>12) b[3]-=12; const y=b[1]+.3+b[3];
      pos[i*3]=b[0]+Math.sin(t*.3+b[5])*1.4+b[3]*.15; pos[i*3+1]=y; pos[i*3+2]=b[2]+Math.cos(t*.25+b[5])*1.4; alpha[i]=Math.min(1,b[3]*1.5)*Math.min(1,(12-b[3])*.4)*(.55+.45*Math.sin(t*2+b[5]*3)); }
    geo.attributes.position.needsUpdate=true; geo.attributes.alpha.needsUpdate=true; pts.material.uniforms.fogDensity.value=scene.fog.density; }}; })();

// ----- 06_creatures.js
// ===================== 06 CREATURES : Gloomhound (beast), Hollow Rider (skeleton on a spectral horse), Old Moss (mossy giant)
const GHOSTS=[];
function ghostMat(col,k=1){ const m=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(col)},t:{value:0},k:{value:k}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`uniform vec3 c; uniform float t,k; varying vec3 vW; void main(){ vec3 n=normalize(cross(dFdx(vW),dFdy(vW))); vec3 v=normalize(cameraPosition-vW);
    float f=pow(1.-abs(dot(n,v)),1.6); float fl=.8+.2*sin(t*7.+vW.y*5.+vW.x*3.); float band=.5+.5*sin(vW.y*10.-t*5.);
    gl_FragColor=vec4(c*(.16+f*1.7+band*.1)*fl*k,1.); }`}); GHOSTS.push(m); return m; }
const eyeMat=(c,k=4)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k)});
const ell=(rx,ry,rz,ws=8,hs=6)=>G(`ell|${rx}|${ry}|${rz}|${ws}|${hs}`,()=>{ const g=new THREE.SphereGeometry(1,ws,hs); g.scale(rx,ry,rz); return g; });
// ---------- shared quadruped rig
function makeQuad(o){
  const g=new THREE.Group(), body=new THREE.Group(); g.add(body); const u=g.userData; const H=o.h, horse=o.kind==='horse';
  const M=o.mat, add=(geo,x,y,z,p=body,m=M)=>part(geo,m,x,y,z,p);
  const chest=add(ell(...(horse?[.42,.55,.72]:[.4,.5,.55])),0,H,horse?.45:.32), hips=add(ell(...(horse?[.42,.5,.62]:[.3,.36,.48])),0,H*(horse?1:.9),horse?-.55:-.42);
  add(ell(...(horse?[.38,.42,.9]:[.3,.34,.7])),0,H-.08,0);
  const neck=new THREE.Group(); neck.position.set(0,H+(horse?.25:.15),horse?.95:.72); body.add(neck); neck.rotation.x=horse?-.75:-1.15;
  add(G(o.kind+'neck',()=>new THREE.CylinderGeometry(horse?.22:.2,horse?.34:.27,horse?1.0:.55,7)),0,horse?.45:.25,0,neck);
  const head=new THREE.Group(); head.position.set(0,horse?.95:.5,0); neck.add(head); head.rotation.x=horse?1.25:1.05;
  let jaw=null;
  if(horse){ add(ell(.17,.2,.36),0,0,.15,head); add(G('hsnout',()=>new THREE.CylinderGeometry(.11,.15,.5,6)),0,-.04,.5,head).rotation.x=Math.PI/2;
    for(const s of[-1,1]){ add(G('hear',()=>new THREE.ConeGeometry(.05,.18,4)),s*.09,.2,-.05,head).rotation.z=-s*.2; part(G('heye',()=>new THREE.SphereGeometry(.035,5,4)),eyeMat(o.eye,5),s*.15,.06,.18,head,false); }
    for(let i=0;i<7;i++){ const m=add(G('mane',()=>new THREE.ConeGeometry(.07,.42,4)),0,.15+i*.12,-.16,neck); m.rotation.x=-1.9; m.userData.mane=i; }
  } else { add(ell(.22,.2,.3,7,5),0,0,0,head);
    const sn=add(G('wsnout',()=>new THREE.CylinderGeometry(.07,.13,.42,6)),0,-.04,.32,head); sn.rotation.x=Math.PI/2;
    jaw=new THREE.Group(); jaw.position.set(0,-.1,.1); head.add(jaw); const jw=add(G('wjaw',()=>new THREE.BoxGeometry(.14,.06,.38)),0,0,.18,jaw);
    for(let i=0;i<5;i++) for(const s of[-1,1]){ part(G('tooth',()=>new THREE.ConeGeometry(.014,.06,3)),MC(0xd8d0b8),s*.05,.04,.06+i*.07,jaw,false); part(G('tooth',()=>new THREE.ConeGeometry(.014,.06,3)),MC(0xd8d0b8),s*.055,-.1,.2+i*.06,head,false).rotation.x=Math.PI; }
    for(const s of[-1,1]){ const e=add(G('wear',()=>new THREE.ConeGeometry(.07,.26,4)),s*.13,.2,-.08,head); e.rotation.set(-.5,0,-s*.35); part(G('weye',()=>new THREE.SphereGeometry(.04,5,4)),eyeMat(o.eye,6),s*.11,.06,.2,head,false); }
    for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; const sp=add(G('ruff',()=>new THREE.ConeGeometry(.08,.4,4)),Math.sin(a)*.24,.1+Math.cos(a)*.18,-.05,neck); sp.rotation.set(-1.4+Math.cos(a)*.6,0,-Math.sin(a)*.8); }
    for(let i=0;i<7;i++){ const s=add(G('spine',()=>new THREE.ConeGeometry(.05,.34,4)),0,H+.42-i*.035,.55-i*.19,body,MC(0xc8bc9c)); s.rotation.x=-.6; s.scale.y=1.2-i*.1; } }
  // legs : front + hind, two segments each (hind knee bends back)
  const legs=[]; const lw=horse?1:.9;
  for(const [fz,fy,hind] of [[horse?.62:.48,H-.08,0],[horse?-.7:-.58,H*(horse?.98:.88)-.08,1]]) for(const s of[-1,1]){
    const L=new THREE.Group(); L.position.set(s*(horse?.27:.22),fy,fz); body.add(L); const up=(H-.05)*.52, lo=(H-.05)*.5;
    add(G(o.kind+'up'+hind,()=>new THREE.CylinderGeometry(horse?.12:.11*lw,horse?.08:.07,up,6)),0,-up/2,0,L);
    const knee=new THREE.Group(); knee.position.y=-up; L.add(knee); add(G(o.kind+'lo',()=>new THREE.CylinderGeometry(horse?.07:.06,horse?.055:.045,lo,6)),0,-lo/2,0,knee);
    add(G(o.kind+'paw',()=>horse?new THREE.CylinderGeometry(.075,.09,.12,6):new THREE.BoxGeometry(.11,.06,.16)),0,-lo,horse?0:.03,knee,horse?MC(0x0a1820):M);
    if(hind){ L.rotation.x=.35; knee.rotation.x=-.6; } L.userData={knee,hind,side:s,base:hind?.35:0,kb:hind?-.6:0}; legs.push(L); }
  const tail=new THREE.Group(); tail.position.set(0,H*(horse?1.02:.92),horse?-1.1:-.88); body.add(tail); tail.rotation.x=horse?2.5:2.2;
  add(G(o.kind+'tail',()=>new THREE.ConeGeometry(horse?.14:.11,horse?1.2:.85,5)),0,horse?.6:.42,0,tail);
  Object.assign(u,{body,legs,neck,head,jaw,tail,phase:Math.random()*6,H});
  return g; }
function animQuad(g,speed,dt,t){ const u=g.userData; u.phase+=dt*(1.5+speed*1.1); const k=Math.min(1,speed/5), gal=speed>7;
  for(const L of u.legs){ const ph=u.phase+(L.userData.side>0?0:Math.PI)+(L.userData.hind?Math.PI*(gal?.35:1):0); const s=Math.sin(ph);
    L.rotation.x=L.userData.base+s*k*.7; L.userData.knee.rotation.x=L.userData.kb+(L.userData.hind?-1:1)*Math.max(0,-Math.cos(ph))*k*.9; }
  u.body.position.y=Math.abs(Math.sin(u.phase*(gal?1:2)))*k*.07+(speed<.1?Math.sin(t*2+u.phase)*.01:0);
  u.body.rotation.x=gal?Math.sin(u.phase)*.06:0; u.tail.rotation.y=Math.sin(t*3+u.phase)*.25; u.tail.rotation.x+=((u.tailX??u.tail.rotation.x)-u.tail.rotation.x);
  if(u.jaw) u.jaw.rotation.x=lerp(u.jaw.rotation.x,u.bite?.55:.06+Math.sin(t*3)*.03,Math.min(1,dt*14)); }
// ---------- Gloomhound
const HOUND_FUR=new THREE.MeshLambertMaterial({map:furTex(0x2e2440).map,flatShading:true});
function makeHound(){ const g=makeQuad({kind:'wolf',h:1.12,mat:HOUND_FUR,eye:0x4af0ff}); g.scale.setScalar(1.1); return g; }
// ---------- skeleton (for the Hollow Rider)
const BONE=new THREE.MeshLambertMaterial({map:boneTex().map,flatShading:true});
function makeSkeleton(){ const g=new THREE.Group(), body=new THREE.Group(); g.add(body); const u=g.userData; const b=(geo,x,y,z,p=body,m=BONE)=>part(geo,m,x,y,z,p);
  b(G('spineB',()=>new THREE.CylinderGeometry(.03,.035,.6,5)),0,1.25,-.04); b(G('pelvisB',()=>new THREE.BoxGeometry(.3,.12,.16)),0,.97,0);
  for(let i=0;i<5;i++){ const r=b(G('rib'+i,()=>new THREE.TorusGeometry(.15-i*.012,.016,3,9,Math.PI*1.5)),0,1.48-i*.08,0); r.rotation.set(Math.PI/2,0,Math.PI*.75); r.scale.set(1.1,.8,1); }
  const legs=[], arms=[], hands=[];
  for(const s of[-1,1]){ const L=new THREE.Group(); L.position.set(s*.1,.95,0); body.add(L); b(G('femur',()=>new THREE.CylinderGeometry(.03,.025,.45,5)),0,-.225,0,L); const kn=new THREE.Group(); kn.position.y=-.45; L.add(kn);
    b(G('tibia',()=>new THREE.CylinderGeometry(.025,.02,.43,5)),0,-.215,0,kn); b(G('footB',()=>new THREE.BoxGeometry(.07,.04,.18)),0,-.44,.05,kn); L.userData={knee:kn}; legs.push(L);
    const A=new THREE.Group(); A.position.set(s*.19,1.5,0); body.add(A); b(G('humerus',()=>new THREE.CylinderGeometry(.025,.022,.3,5)),0,-.15,0,A); const el=new THREE.Group(); el.position.y=-.3; A.add(el);
    b(G('radius',()=>new THREE.CylinderGeometry(.022,.018,.27,5)),0,-.135,0,el); const hd=new THREE.Group(); hd.position.y=-.28; el.add(hd); b(G('handB',()=>new THREE.BoxGeometry(.05,.09,.03)),0,-.03,0,hd);
    A.userData={elbow:el,hand:hd}; arms.push(A); hands.push(hd); }
  const head=new THREE.Group(); head.position.y=1.72; body.add(head); b(ell(.105,.12,.12,8,6),0,0,0,head); b(G('jawB',()=>new THREE.BoxGeometry(.13,.04,.1)),0,-.1,.04,head);
  for(const s of[-1,1]){ b(G('socket',()=>new THREE.SphereGeometry(.03,5,4)),s*.042,.01,.095,head,MC(0x050505)); part(G('seye',()=>new THREE.SphereGeometry(.016,5,4)),eyeMat(0x5ad8ff,8),s*.042,.01,.11,head,false); }
  // black hood + torn cloak
  const hm=FM('hood|'+0x0e0c14,ragTex(0x0e0c14,'h').map,{side:THREE.DoubleSide});
  const hood=part(G('hoodUp',()=>new THREE.SphereGeometry(.135,10,8,Math.PI/2+.75,Math.PI*2-1.5,0,Math.PI*.72)),hm,0,.03,-.02,head); hood.scale.set(1.15,1.3,1.25);
  part(G('hoodTip',()=>new THREE.ConeGeometry(.06,.14,6)),hm,0,.13,-.16,head).rotation.x=-1.2;
  Object.assign(u,{body,legs,arms,hands,head,sx:1.1,phase:0,swingT:0,hurtT:0});
  addCloak(g,0x0e0c14,true); u.cloak.scale.set(1.15,1.25,1.2);
  return g; }
function makeGreatsword(){ const g=new THREE.Group(); part(G('gshilt',()=>new THREE.CylinderGeometry(.02,.022,.26,5)),MC(0x1a1410),0,0,0,g); part(G('gsguard',()=>new THREE.BoxGeometry(.3,.035,.05)),MAT.iron,0,.14,0,g);
  part(G('gsblade',()=>{ const s=new THREE.Shape(); s.moveTo(-.04,0); s.lineTo(.04,0); s.lineTo(.03,1.15); s.lineTo(0,1.3); s.lineTo(-.03,1.15); s.closePath(); return new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}); }),new THREE.MeshBasicMaterial({color:new THREE.Color(0x5ad8ff).multiplyScalar(2.6)}),0,.15,-.006,g,false);
  return g; }
// ---------- Old Moss : a mossy giant at the glade fire
const MOSS=new THREE.MeshLambertMaterial({map:mossTex().map,flatShading:true});
function makeOldMoss(){ const g=new THREE.Group(), body=new THREE.Group(); g.add(body); const u=g.userData; const m=(geo,x,y,z,p=body,mat=MOSS)=>part(geo,mat,x,y,z,p);
  const torso=m(G('mossT',()=>jitter(new THREE.SphereGeometry(1,9,7),.12)),0,2.0,0); torso.scale.set(1.15,1.25,.95);
  m(G('mossBelly',()=>jitter(new THREE.SphereGeometry(.9,8,6),.1)),0,1.4,.25);
  const head=new THREE.Group(); head.position.set(0,3.25,.35); body.add(head); u.head=head;
  m(G('mossHead',()=>jitter(new THREE.SphereGeometry(.55,8,6),.08)),0,0,0,head).scale.set(1,.9,1.05);
  m(G('mossBrow',()=>new THREE.BoxGeometry(.8,.16,.3)),0,.12,.4,head,MAT.plankD).rotation.x=.2;
  for(const s of[-1,1]){ part(G('mossEye',()=>new THREE.SphereGeometry(.07,6,5)),eyeMat(0xffb040,5),s*.2,0,.47,head,false);
    // wooden antlers
    const an=new THREE.Group(); an.position.set(s*.35,.35,0); head.add(an); an.rotation.z=-s*.5;
    m(G('ant1',()=>new THREE.CylinderGeometry(.04,.08,1.1,5)),0,.55,0,an,BARK); const t1=m(G('ant2',()=>new THREE.CylinderGeometry(.03,.05,.6,5)),s*.18,.75,0,an,BARK); t1.rotation.z=-s*.8; const t2=m(G('ant2',()=>new THREE.CylinderGeometry(.03,.05,.6,5)),-s*.1,1.0,.1,an,BARK); t2.rotation.z=s*.6; }
  m(G('mossBeard',()=>new THREE.ConeGeometry(.35,.7,6)),0,-.5,.3,head).rotation.x=Math.PI+.2;
  const arms=[]; for(const s of[-1,1]){ const A=new THREE.Group(); A.position.set(s*1.15,2.6,.1); body.add(A); m(G('mossUp',()=>new THREE.CylinderGeometry(.32,.26,1.2,7)),0,-.6,0,A);
    const el=new THREE.Group(); el.position.y=-1.2; A.add(el); m(G('mossFore',()=>new THREE.CylinderGeometry(.26,.3,1.1,7)),0,-.55,0,el); m(G('mossHand',()=>jitter(new THREE.SphereGeometry(.3,6,5),.06)),0,-1.15,0,el);
    A.rotation.set(-.5,0,s*.15); el.rotation.x=-.9; A.userData={elbow:el}; arms.push(A); }
  const legs=[]; for(const s of[-1,1]){ const L=new THREE.Group(); L.position.set(s*.55,1.05,0); body.add(L); m(G('mossThigh',()=>new THREE.CylinderGeometry(.38,.32,1.1,7)),0,-.55,0,L);
    const kn=new THREE.Group(); kn.position.y=-1.1; L.add(kn); m(G('mossShin',()=>new THREE.CylinderGeometry(.32,.36,1.0,7)),0,-.5,0,kn); L.userData={knee:kn}; legs.push(L); }
  // little glowing mushrooms on the shoulders
  for(let i=0;i<9;i++){ const a=RS(-1.2,1.2), s=i%2?1:-1; part(G('mshroom',()=>{ const c=new THREE.SphereGeometry(.08,6,3,0,Math.PI*2,0,Math.PI/2); c.scale(1,.6,1); return c; }),i%3?SHROOM_MAT2:SHROOM_MAT,s*RS(.5,1.1),2.6+RS(0,.6),RS(-.3,.5),body,false); }
  Object.assign(u,{body,arms,legs,sitting:true});
  sitMoss(g,1); return g; }
function sitMoss(g,k){ const u=g.userData; // k=1 sitting cross-legged, 0 standing
  u.body.position.y=lerp(1.05,-.65,k); u.legs.forEach((L,i)=>{ L.rotation.x=-1.45*k; L.rotation.z=(i?-1:1)*.5*k; L.userData.knee.rotation.x=2.0*k; });
  u.arms.forEach(A=>{ A.rotation.x=lerp(-.1,-.5,k); A.userData.elbow.rotation.x=lerp(-.25,-.9,k); }); }
// big mantle for a creature
function mossMantle(g){ const u=g.userData; const t=mantleTex(); const m=new THREE.MeshLambertMaterial({map:t,flatShading:true,side:THREE.DoubleSide,alphaTest:.5});
  const c=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.55,2.6,12,2,true,Math.PI-Math.PI*.62,Math.PI*1.24),m); c.position.set(0,1.75,-.15); c.castShadow=true; u.body.add(c);
  const col=new THREE.Mesh(new THREE.TorusGeometry(.95,.16,5,14),FM('mantleCol',fabTex('fur',0x4a3a5c,true))); col.rotation.x=Math.PI/2; col.position.set(0,3.0,0); u.body.add(col); u.mantle=c; }

// ----- 06b_beasts.js
// ===================== 06b BEASTS : Cinder Imps (small, quick, in packs, Blackwood) and the Bog Brute (huge, slow, the ruined tower on the Moor)
// skinned Quaternius models (decimated), 256 px darkened skins, glowing eyes, procedural PS2-style animation on their bones
const BEAST_MAT={};
function beastMat(kind,v){ const key=kind+v; if(BEAST_MAT[key]) return BEAST_MAT[key]; const imp=kind==='imp';
  const m=new THREE.MeshLambertMaterial({map:ktex(imp?`imp${v}.jpg`:`puglin${v}.jpg`,false),emissiveMap:ktex(imp?'imp_e.png':'puglin_e.png',false),emissive:new THREE.Color(imp?0xff6a1a:0x8aff3a),emissiveIntensity:imp?4:3});
  return BEAST_MAT[key]=m; }
const AXX=V3(1,0,0), AXY=V3(0,1,0), AXZ=V3(0,0,1), _bq1=new THREE.Quaternion(), _bq2=new THREE.Quaternion(), _bq3=new THREE.Quaternion();
const RIG_BONES=['pelvis','spine_01','spine_02','spine_03','neck_01','Head','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r','thigh_l','thigh_r','calf_l','calf_r'];
function makeBeast(kind,height,v=1){
  const inner=SkeletonUtils.clone(BEAST_SRC[kind]), g=new THREE.Group(); g.add(inner); let weapon=null;
  inner.traverse(o=>{ if(o.isSkinnedMesh){ o.material=beastMat(kind,v); o.castShadow=true; o.receiveShadow=false; o.frustumCulled=false;
    if(/Mace|Stick/.test(o.name)){ const si=o.geometry.attributes.skinIndex, sw=o.geometry.attributes.skinWeight; let b=0,w=0; for(let k=0;k<4;k++) if(sw.getComponent(0,k)>w){ w=sw.getComponent(0,k); b=si.getComponent(0,k); } weapon=o.skeleton.bones[b]; } } });
  inner.updateMatrixWorld(true); const box=new THREE.Box3().setFromObject(inner), s=height/(box.max.y-box.min.y); inner.scale.setScalar(s); inner.position.y=-box.min.y*s; inner.updateMatrixWorld(true);
  const B={}; inner.traverse(o=>{ if(o.isBone) B[o.name]=o; }); const rig={};
  for(const n of RIG_BONES){ const b=B[n]; if(!b) continue; const W0=b.getWorldQuaternion(new THREE.Quaternion()); rig[n]={b,L0:b.quaternion.clone(),W0,W0i:W0.clone().invert()}; }
  for(const sd of['l','r']){ const a=B['upperarm_'+sd], c=B['lowerarm_'+sd]; rig['side_'+sd]=a&&c?(Math.sign(c.getWorldPosition(V3()).x-a.getWorldPosition(V3()).x)||1):1; }
  let hand='r'; for(let b=weapon; b; b=b.parent) if(/_l$/.test(b.name)){ hand='l'; break; } else if(/_r$/.test(b.name)) break;
  Object.assign(g.userData,{rig,hand,inner,baseY:inner.position.y,phase:Math.random()*6,kind,armX:0,lean:0,hurtT:0,pose:'idle'});
  return g; }
// rotate a bone by q, expressed in the model's own axes (x = its left/right, y = up, z = forward), children follow
function setBone(r,n,q){ const e=r[n]; if(!e) return; e.b.quaternion.copy(e.L0).multiply(_bq3.copy(e.W0i).multiply(q).multiply(e.W0)); }
function animBeast(g,speed,dt,t){ const u=g.userData, r=u.rig, brute=u.kind==='brute';
  u.phase+=dt*(speed>.1?(brute?1.9:3.2)+speed*(brute?.7:.95):0); const k=Math.min(1,speed/(brute?2.6:4.5)), ph=u.phase;
  const br=Math.sin(t*(brute?1.5:2.6)+u.phase);
  for(const [sd,o] of [['l',0],['r',Math.PI]]){ const p=ph+o, a=Math.sin(p)*k*(brute?.55:.75);
    setBone(r,'thigh_'+sd,_bq1.setFromAxisAngle(AXX,-a-(brute?.12:.06))); setBone(r,'calf_'+sd,_bq1.setFromAxisAngle(AXX,Math.max(0,-Math.cos(p))*k*1.1+(brute?.2:.1))); }
  // arms : out of the T-pose, swinging against the legs; the weapon arm follows the attack pose
  const atkArm=u.pose==='wind'?-2.65:u.pose==='strike'?-.55:null;
  u.armX=lerp(u.armX,atkArm??0,Math.min(1,dt*(u.pose==='strike'?26:u.pose==='wind'?7:5)));
  for(const [sd,o] of [['l',0],['r',Math.PI]]){ const side=r['side_'+sd], p=ph+o; const weap=sd===u.hand;
    const swing=Math.sin(p)*k*.55+br*.04+(weap?u.armX:0), down=(brute?1.12:1.22)*(weap?1-Math.min(1,Math.abs(u.armX)/2.6)*.35:1);
    _bq1.setFromAxisAngle(AXZ,-side*down); _bq2.setFromAxisAngle(AXX,swing); setBone(r,'upperarm_'+sd,_bq2.multiply(_bq1));
    setBone(r,'lowerarm_'+sd,_bq1.setFromAxisAngle(AXY,-side*(.45+(weap&&u.pose==='wind'?.7:0)+Math.max(0,Math.sin(p))*k*.25))); }
  // body : hunched forward, breathes, leans into strikes, recoils when hit
  const leanT=u.pose==='wind'?-.2:u.pose==='strike'?.45:u.pose==='down'?1.15:0; u.lean=lerp(u.lean,leanT,Math.min(1,dt*(u.pose==='strike'?18:6))); u.hurtT=Math.max(0,u.hurtT-dt*3);
  setBone(r,'spine_01',_bq1.setFromAxisAngle(AXX,(brute?.16:.22)+br*.03+u.lean*.5-u.hurtT*.5));
  setBone(r,'spine_02',_bq1.setFromAxisAngle(AXX,u.lean*.5+k*.08));
  setBone(r,'Head',_bq1.setFromAxisAngle(AXX,-(brute?.1:.25)+Math.sin(t*.7+u.phase)*.06).multiply(_bq2.setFromAxisAngle(AXY,Math.sin(t*.45+u.phase*2)*.3*(1-k))));
  u.inner.position.y=u.baseY+Math.abs(Math.sin(ph))*k*(brute?.09:.06)-(brute?.08:.03); }

// ----- 06c_valley_creatures.js
// ===================== 06c VALLEY CREATURES : the starting valley's own beasts (step 4 ; design document 7.3, 7.4, 7.14, 10.9.6, 10.9.7, 10.11)
// Glimmerhollow : Sporelings (they pop out of the ground in groups), Crystal Prowlers (they hide by the crystals, then pounce), one Great Cap (a living giant mushroom).
// Dunmere's Low : Stray Dogs (they flee after one hit), Sharters at night (hit, run, steal). The cave's first room : Cave Rats.
// The numbers are in data/balance.json (creatures). Every attack is announced at least 0.4 s ahead. The homes stay 60 m from the safe paths and the cave.
// This file sorts before 08 and 11 : it spawns from a wrap of applyBalance (11_stats.js, called once at load), and wraps addPoise and killCreature for its hits and deaths.
const VALLEY=[];
const VB=k=>BAL.creatures[k], VM=k=>BAL.creatures[k].moves;
const vRS=(a,b)=>a+Math.random()*(b-a);   // runtime randomness : Math.random, so the seeded world rnd is not consumed
const VDOT={sporeling:'#e07aff',prowler:'#8fe4ff',greatcap:'#ff6ad8',straydog:'#c8b89a',sharter:'#e0b050',caverat:'#d0805a'};   // minimap colours (07_ui.js reads c.dotC once it is wired)
// ---------- what they drop (7.3, 7.4)
Object.assign(FABRICS,{
  sporefelt:{n:'Spore Felt',c:0x8a5aa8,r:2,say:'Spongy, mauve, faintly warm. It smells of the hollow.'},
  shard:{n:'Crystal Shard',c:0xb07cff,r:1,mineral:true,say:'Violet glass that hums in the hand.'},
  capwood:{n:'Great Cap Wood',c:0xd8c8b8,r:2,mineral:true,say:'Pale and light, hard as oak. A slice of a Great Cap.'},
  holedcoin:{n:'Holed Coin',c:0xb89a58,r:1,mineral:true,say:'An old coin with a hole in it. Every Sharter carries one.'}});
// (their chips are listed by 07_ui.js renderInv)

// ---------- placement : 60 m from the safe paths (CAVEPATH, EXITROAD) and the cave, on real ground
function vSegD(x,z,P){ let b=1e9; for(let i=0;i<P.length-1;i++){ const [ax,az]=P[i], [bx,bz]=P[i+1], dx=bx-ax, dz=bz-az, L=dx*dx+dz*dz||1, k=clamp(((x-ax)*dx+(z-az)*dz)/L,0,1); b=Math.min(b,Math.hypot(x-ax-dx*k,z-az-dz*k)); } return b; }
function vAway(x,z){ return vSegD(x,z,CAVEPATH_PTS)>=60&&vSegD(x,z,EXITROAD_PTS)>=60&&Math.hypot(x-CAVE.x,z-CAVE.z)>=60; }
function vGround(x,z,r=.8){ return hAt(x,z)>1.5&&slopeAt(x,z)<.45&&!solidAt(x,z,r); }
function vFree(x,z,r=.6){ for(let k=0;k<60;k++){ const a=k*2.4, d=k*.5, px=x+Math.sin(a)*d, pz=z+Math.cos(a)*d; if(!solidAt(px,pz,r)&&hAt(px,pz)>.3&&slopeAt(px,pz)<.6) return [px,pz]; } return [x,z]; }
const vHash=(i,j)=>{ let h=Math.imul((i|0)*374761393+(j|0)*668265263,1274126177); h^=h>>>13; h=Math.imul(h,1103515245); return ((h^h>>>16)>>>0)/4294967296; };
// the same spots every load : a 6 m grid, in a fixed shuffled order, at least minD apart
function vPick(n,box,test,minD,taken=[]){ const C=[]; for(let x=box.x0;x<=box.x1;x+=6) for(let z=box.z0;z<=box.z1;z+=6) if(test(x,z)) C.push([x,z,vHash(x,z)]);
  C.sort((a,b)=>a[2]-b[2]); const out=[]; for(const [x,z] of C){ if(out.length>=n) break; if(out.concat(taken).some(p=>Math.hypot(p[0]-x,p[1]-z)<minD)) continue; out.push([x,z]); } return out; }
// the cave frame : [across, depth] (depth grows into the mountain)
function caveDA(x,z){ const dx=x-CAVE.x, dz=z-CAVE.z, c=Math.cos(CAVE.ry), s=Math.sin(CAVE.ry); return [dx*c-dz*s,-(dx*s+dz*c)]; }

// ---------- shared bits
function vSpawn(kind,key,g,x,z,o={}){ const st=creatureStats(key), B=VB(key);
  const c=Object.assign({kind,vk:key,g,home:V3(x,0,z),pos:V3(x,0,z),hp:st.health,max:st.health,def:st.defense,rank:st.rank,boss:BOSS_RANKS.includes(st.rank),bname:B.name,
    state:'idle',t:vRS(0,2),cd:0,vel:V3(),dead:false,hold:null,seen:false,h:vRS(0,6.28),dotC:VDOT[kind],rad:.5,respawn:0,dT:0},o);
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; g.userData.sc0=g.scale.clone(); scene.add(g); CREATURES.push(c); VALLEY.push(c); return c; }
function vSees(c,range,leash){ return !player.dead&&GAME.state==='play'&&!cam.cine&&dxz(c.pos,player.pos)<range&&dxz(player.pos,c.home)<leash; }
function vFace(c,dx,dz,dt,k=8){ c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*k); }
function vKnock(c,dt){ c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,c.rad); }
function vHitHero(c,dmg,reach){ const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz), front=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.3;
  return d<reach&&front&&!player.iframe&&hurtPlayer(dmg,c.pos); }
function vShove(c,d,dx,dz){ const pr=c.rad+.45; if(d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; } }
function vHome(c,dt,speed){ const hx=c.home.x-c.pos.x, hz=c.home.z-c.pos.z, hd=Math.hypot(hx,hz); if(hd>1.2) moveCreature(c,hx,hz,speed,dt,c.rad); return hd; }
function vWander(c,dt,r,speed){ if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<.8){ c.tgt=V3(c.home.x+vRS(-r,r),0,c.home.z+vRS(-r,r)); c.t=vRS(3,7); }
  const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>.8&&c.t<4.5){ moveCreature(c,tx,tz,speed,dt,c.rad); return speed; } return 0; }
// the shared melee loop (10.9.7) : chase, announce (wind), strike once, recover
function vMelee(c,dt,o,dx,dz,d){
  if(c.state==='wind'){ vFace(c,dx,dz,dt); if(c.t<=0){ c.state='strike'; c.t=o.strike; c.hit=false; } return 0; }
  if(c.state==='strike'){ if(o.lunge) moveCreature(c,Math.sin(c.h),Math.cos(c.h),o.lunge,dt,c.rad); if(!c.hit&&c.t<o.strike*.5){ c.hit=true; vHitHero(c,o.dmg,o.reach+.35); }
    if(c.t<=0){ c.state='recover'; c.t=o.rec||.4; c.cd=o.cd+Math.random()*.5; } return o.lunge||0; }
  if(c.state==='recover'){ if(c.t<=0) c.state='chase'; return 0; }
  c.state='chase'; if(d>o.reach*.8){ moveCreature(c,dx,dz,o.speed,dt,c.rad); return o.speed; }
  vFace(c,dx,dz,dt); if(c.cd<=0){ c.state='wind'; c.t=o.wind; if(o.onWind) o.onWind(c); } return 0; }
const vBusy=c=>c.state==='wind'||c.state==='strike';
function vRevive(c,state,hold=null){ Object.assign(c,{dead:!!hold,hold,hp:c.max,state,t:vRS(0,2),cd:0,seen:false,calm:false,stole:0,dT:0,hit:false});
  c.pos.set(c.home.x,0,c.home.z); c.pos.y=hAt(c.pos.x,c.pos.z); c.vel.set(0,0,0); const g=c.g, u=g.userData;
  g.position.copy(c.pos); g.rotation.set(0,c.h,0); g.scale.copy(u.sc0); g.visible=!hold; if(u.hum) humRevive(g); if(u.body) u.body.rotation.set(0,0,0); }
// a quadruped falls on its side, sinks, fades
function vFall(c,dt){ const g=c.g; c.dT+=dt; g.rotation.z=lerp(g.rotation.z,1.45,Math.min(1,dt*8)); if(c.dT>1.4) g.position.y-=dt*.25; if(c.dT>1.6&&c.dT<1.7) dissolve(c.pos.clone().add(V3(0,.2,0)),c.fadeC||0x9a5aff,24); if(c.dT>2.2) g.visible=false; }
function vDirt(p,col=0x4a3a2a,n=10){ for(let i=0;i<n;i++) SMOKEP.spawn(p.x+vRS(-.3,.3),p.y+.1,p.z+vRS(-.3,.3),vRS(-1.2,1.2),vRS(.8,2.2),vRS(-1.2,1.2),.5+Math.random()*.4,.45,new THREE.Color(col),.7,3,1.2,.9); }
// the ground sign of a big attack (10.9.7) : a ring, and a disc that fills as the strike comes
const VRING_G=new THREE.RingGeometry(.92,1,48).rotateX(-Math.PI/2), VDISC_G=new THREE.CircleGeometry(1,48).rotateX(-Math.PI/2);
function vSignMake(col){ const grp=new THREE.Group(); const m1=new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(2),transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
  const m2=m1.clone(); m2.opacity=.22; const ring=new THREE.Mesh(VRING_G,m1), disc=new THREE.Mesh(VDISC_G,m2); ring.renderOrder=disc.renderOrder=2; grp.add(ring,disc); grp.visible=false; grp.userData={ring,disc}; scene.add(grp); return grp; }
function vSignShow(s,x,z,r,k){ s.visible=true; s.position.set(x,hAt(x,z)+.15,z); const U=s.userData; U.ring.scale.setScalar(r); U.disc.scale.setScalar(Math.max(.01,r*clamp(k,0,1))); U.ring.material.opacity=.55+.35*Math.sin(GAME.t*18); }
// the loot of a balance entry : a number, [a, b], or {chance}
function vLoot(c){ const L=VB(c.vk).loot||{}, p=c.pos; let i=0;
  for(const [m,v] of Object.entries(L)){
    if(m==='money'){ const n=v[0]+Math.floor(Math.random()*(v[1]-v[0]+1))+(c.stole||0); S.money=(S.money||0)+n; renderMoney(); dmgNum(p.clone().add(V3(0,1.7,0)),'+'+n+' $',''); c.stole=0; continue; }
    if(!FABRICS[m]) continue; const n=Array.isArray(v)?v[0]+Math.floor(Math.random()*(v[1]-v[0]+1)):typeof v==='object'?(Math.random()<v.chance?1:0):v;
    for(let k=0;k<n;k++){ dropLoot(p.clone().add(V3(i?vRS(-1.4,1.4):0,0,i?vRS(-1.4,1.4):0)),m); i++; } } }

// ---------- hits and deaths : wrapped, 10_combat.js and 08_game.js are not touched
// strike() sends an unknown kind to addPoise(c,sw,very_rare). Ours answer false (no stagger) and react here instead.
{ const _ap=addPoise; addPoise=function(c,sw,max){ if(!c.vk) return _ap(c,sw,max); vHit(c,sw); return false; }; }
{ const _kc=killCreature; killCreature=function(c){ if(!c.vk) return _kc(c); vDie(c); }; }
function vHit(c,sw){ c.seen=true; const dx=c.pos.x-player.pos.x, dz=c.pos.z-player.pos.z, d=Math.hypot(dx,dz)||1, nx=dx/d, nz=dz/d;
  if(c.hp<=0) return;
  if(c.kind==='greatcap'){ // a big one : only a charged hit makes it flinch, and it breaks the swing it was announcing (10.9.6)
    if(c.state==='sleep') vCapWake(c);
    else if(sw.charged&&/wind$/.test(c.state)){ c.state='stagger'; c.t=.8; SFX.growl(); msg('The Great Cap reels !',1.2); }
    return; }
  if(c.kind==='straydog'){ c.state='flee'; c.t=VM('straydog').flee_s; c.shy=VM('straydog').shy_s; c.vel.set(nx*8,0,nz*8); c.g.userData.bite=false; beep(1400,.18,'triangle',.04,0,.6); beep(1100,.22,'triangle',.03,.12,.5); return; }
  if(c.kind==='prowler'&&c.state==='lurk'){ c.calm=false; }
  if(c.kind==='sharter'&&!vBusy(c)){ c.state='hurt'; c.t=.3; c.after='run'; c.vel.set(nx*6,0,nz*6); c.g.userData.hurtT=.45; return; }
  // the commons flinch 0.3 s on every hit, unless the bite is already on its way (10.9.6). The charged uppercut throws them back
  if(c.state!=='strike'&&c.state!=='pounce'){ c.state='hurt'; c.t=sw.charged?.45:.3; c.after='chase'; const k=sw.charged?9.5:7; c.vel.set(nx*k,0,nz*k); if(c.g.userData.bite!=null) c.g.userData.bite=false; } }
function vDie(c){ c.dead=true; c.hold=null; c.state='dead'; c.dT=0; c.calm=false; c.respawn=VB(c.vk).respawn_s||90; vLoot(c);
  const u=c.g.userData; if(u.hum){ humDie(c.g); u.swingT=0; } if(u.bite!=null) u.bite=false;
  if(dxz(c.pos,player.pos)<30){ if(c.kind==='greatcap'){ SFX.growl(); msg('The Great Cap topples. The hollow goes quiet.',3); } else if(c.kind==='sporeling') beep(300,.3,'sine',.04,0,.4); else if(c.kind==='sharter') beep(220,.3,'sawtooth',.03,0,.6); else beep(900,.25,'triangle',.035,0,.4); }
  if(c.kind==='sporeling'){ const C=VM('sporeling').cloud; c.cloud={t:C.lasts_s,p:c.pos.clone(),done:false}; }   // the death cloud (7.3)
  if(c.kind==='greatcap'){ c.ringA.visible=c.ringB.visible=c.spikes.visible=false; burst(c.pos.clone().add(V3(0,5,0)),0xe07aff,160,9,1.8); } }

// =====================================================================================================================
// ---------- SPORELING (7.3) : a 0.6 m mushroom on root legs, mauve cap with white dots, a mouth full of teeth, no eyes. Groups of 5-8 under the ground
const SPORE_STEM=new THREE.MeshLambertMaterial({color:0xd8c8b8,flatShading:true});
const SPORE_CAP=new THREE.MeshLambertMaterial({color:0x9a62c0,emissive:new THREE.Color(0x3a1050),emissiveIntensity:.7,flatShading:true});
const SPORE_DOT=new THREE.MeshLambertMaterial({color:0xffffff,emissive:new THREE.Color(0xffe8ff),emissiveIntensity:.8});
const SPORE_GILL=new THREE.MeshLambertMaterial({color:0x2a0830,emissive:new THREE.Color(0xe07aff),emissiveIntensity:1.3,side:THREE.DoubleSide});
const VROOT_M=new THREE.MeshLambertMaterial({color:0x5a4636,flatShading:true});
const VTOOTH=()=>G('vsTooth',()=>new THREE.ConeGeometry(.011,.04,3));
function makeSporeling(){ const g=new THREE.Group(), body=new THREE.Group(); g.add(body); const u=g.userData;
  part(G('vsStem',()=>new THREE.CylinderGeometry(.1,.14,.3,8)),SPORE_STEM,0,.3,0,body);
  const capG=new THREE.Group(); capG.position.y=.45; body.add(capG);
  part(G('vsCap',()=>{ const s=new THREE.SphereGeometry(.28,12,6,0,Math.PI*2,0,Math.PI*.55); s.scale(1,.72,1); return s; }),SPORE_CAP,0,-.02,0,capG);
  part(G('vsGill',()=>new THREE.CylinderGeometry(.27,.09,.06,12,1,true)),SPORE_GILL,0,-.04,0,capG,false);
  for(let i=0;i<10;i++){ const a=i*2.4, r=.05+(i%4)*.055, y=Math.sqrt(Math.max(0,.28*.28-r*r))*.72-.02; part(G('vsDot',()=>new THREE.SphereGeometry(.026,5,4)),SPORE_DOT,Math.sin(a)*r,y,Math.cos(a)*r,capG,false); }
  // the mouth : a dark slit on the front of the stem, a row of teeth above, a jaw with teeth below
  part(G('vsMouth',()=>new THREE.BoxGeometry(.15,.07,.03)),MC(0x1a0810),0,.3,.118,body,false);
  for(let i=0;i<5;i++) part(VTOOTH(),MC(0xe8e0d0),-.06+i*.03,.322,.13,body,false).rotation.x=Math.PI;
  const jaw=new THREE.Group(); jaw.position.set(0,.272,.112); body.add(jaw);
  part(G('vsLip',()=>new THREE.BoxGeometry(.15,.026,.04)),SPORE_STEM,0,-.012,.008,jaw);
  for(let i=0;i<5;i++) part(VTOOTH(),MC(0xe8e0d0),-.06+i*.03,.012,.02,jaw,false);
  // four root legs
  const legs=[]; for(let k=0;k<4;k++){ const a=Math.PI/4+k*Math.PI/2, L=new THREE.Group(); L.position.set(Math.sin(a)*.08,.17,Math.cos(a)*.08); L.rotation.y=a; body.add(L);
    const r=part(G('vsRoot',()=>{ const c=new THREE.ConeGeometry(.035,.2,5); c.rotateX(Math.PI); c.translate(0,-.1,0); return c; }),VROOT_M,0,0,0,L); r.rotation.x=-.5; legs.push(r); }
  Object.assign(u,{body,capG,jaw,legs,phase:Math.random()*6,tilt:0,open:0}); return g; }
function animSporeling(g,speed,dt,t){ const u=g.userData; u.phase+=dt*(3+speed*3.2); const k=Math.min(1,speed/3);
  u.legs.forEach((r,i)=>{ r.rotation.x=-.5+Math.sin(u.phase+i*Math.PI/2)*k*.55; });
  u.body.position.y=Math.abs(Math.sin(u.phase))*.035*k+(speed<.1?Math.sin(t*2.6+u.phase)*.008:0);
  u.capG.rotation.x=lerp(u.capG.rotation.x,u.tilt,Math.min(1,dt*12)); u.capG.rotation.z=Math.sin(t*1.7+u.phase)*.04;
  u.jaw.rotation.x=lerp(u.jaw.rotation.x,u.open?.75:.04+Math.sin(t*5+u.phase)*.05,Math.min(1,dt*16)); }
function vSporeling(c,dt,t){ const g=c.g, u=g.userData, M=VM('sporeling');
  if(c.dead){
    if(c.hold==='under'){ // under the ground : the whole group wakes when the hero comes close
      if(vSees(c,M.wake_m,M.leash_m)) for(const o of c.grp) if(o.dead&&o.hold==='under'){ Object.assign(o,{dead:false,hold:null,state:'emerge',t:.5+o.grpI*.12,calm:false,seen:true,popped:false}); o.pos.y=hAt(o.pos.x,o.pos.z); }
      return; }
    c.dT+=dt; c.respawn-=dt;
    if(c.cloud){ const C=VM('sporeling').cloud, cl=c.cloud; cl.t-=dt;   // the spore cloud of its death : poison 5/s for 4 s if you stand in it
      if(Math.random()<dt*40) SMOKEP.spawn(cl.p.x+vRS(-1.2,1.2),cl.p.y+vRS(.1,1.2),cl.p.z+vRS(-1.2,1.2),vRS(-.6,.6),vRS(.2,.9),vRS(-.6,.6),1+Math.random()*.6,1.1,new THREE.Color(0xa060c8),.55,2,1.2,.92);
      if(Math.random()<dt*25) GLOWP.spawn(cl.p.x+vRS(-1.4,1.4),cl.p.y+vRS(.2,1.6),cl.p.z+vRS(-1.4,1.4),vRS(-.3,.3),vRS(.2,.6),vRS(-.3,.3),1.2,.1,COL(0xf0a0ff).multiplyScalar(2),1,0,0,.97);
      if(!cl.done&&!player.dead&&dxz(player.pos,cl.p)<C.radius_m){ cl.done=true; addEffect('poison',{dps:C.poison_per_s,s:C.poison_s}); dmgNum(player.pos.clone().add(V3(0,2.2,0)),'spores','poison'); }
      if(cl.t<=0) c.cloud=null; }
    if(g.visible){ const s=Math.max(.01,1-c.dT*1.6); g.scale.copy(u.sc0).multiplyScalar(s); if(s<=.02) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>40) vRevive(c,'under','under');
    return; }
  c.t-=dt; c.cd-=dt; const camD=dxz(c.pos,camera.position); g.visible=camD<90; u.tilt=0; u.open=0;
  const gy=hAt(c.pos.x,c.pos.z);
  if(c.state==='emerge'){ g.visible=c.t<.5&&camD<90; if(c.t<.5&&!c.popped){ c.popped=true; vDirt(V3(c.pos.x,gy,c.pos.z),0x3a2a3a,12); if(dxz(c.pos,player.pos)<25) beep(180,.25,'sine',.04,0,1.8); }
    vFace(c,player.pos.x-c.pos.x,player.pos.z-c.pos.z,dt,4); g.position.set(c.pos.x,gy-.7*clamp(c.t/.5,0,1),c.pos.z); g.rotation.y=c.h; if(c.t<=0) c.state='chase'; animSporeling(g,0,dt,t); return; }
  if(c.state==='burrow'){ g.position.set(c.pos.x,gy-.7*clamp(1-c.t/.6,0,1),c.pos.z); if(c.t<=0){ c.dead=true; c.hold='under'; c.hp=c.max; c.seen=false; g.visible=false; } animSporeling(g,0,dt,t); return; }
  if(camD>130&&c.state==='idle'){ g.visible=false; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const see=vSees(c,M.sight_m,M.leash_m);
  if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0) c.state=see?'chase':'return'; }
  else if(see||vBusy(c)||c.state==='recover'){
    speed=vMelee(c,dt,{speed:M.speed_mps,reach:M.bite_reach_m,wind:M.bite_wind_s,strike:.2,dmg:VB('sporeling').attacks.bite,cd:1.2,lunge:3.5,rec:.35,
      onWind:o=>{ if(dxz(o.pos,player.pos)<20) beep(1500,.12,'square',.02,0,.7); }},dx,dz,d);
    if(c.state==='wind'){ u.tilt=-.45; u.open=1; } else if(c.state==='strike'){ u.tilt=.25; u.open=1; } }
  else { c.state='return'; if(vHome(c,dt,2.4)>1.2) speed=2.4; else { c.state='burrow'; c.t=.6; vDirt(V3(c.pos.x,gy,c.pos.z),0x3a2a3a,8); } }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animSporeling(g,speed,dt,t); }
CREATURE_UPDATE.sporeling=vSporeling;

// ---------- CRYSTAL PROWLER (7.3) : 1.4 m, four legs, violet and ice-blue crystal plates on dark skin, white eyes. Alone ; it lies still by the crystals, then pounces
const PROWL_SKIN=new THREE.MeshLambertMaterial({color:0x221c30,flatShading:true});
const PROWL_V=new THREE.MeshLambertMaterial({color:0x3a1a6a,emissive:new THREE.Color(0xb07cff),emissiveIntensity:.9,flatShading:true});
const PROWL_B=new THREE.MeshLambertMaterial({color:0x0c2a36,emissive:new THREE.Color(0x8fe4ff),emissiveIntensity:.8,flatShading:true});
// the wolf rig carries the hound's ruff and spines : the other beasts drop them
function vStrip(g){ const ruff=G('ruff',()=>null), spine=G('spine',()=>null), kill=[]; g.traverse(o=>{ if(o.isMesh&&(o.geometry===ruff||o.geometry===spine)) kill.push(o); }); for(const o of kill) o.parent.remove(o); }
function makeProwler(){ const g=makeQuad({kind:'wolf',h:1.0,mat:PROWL_SKIN,eye:0xffffff}), u=g.userData; vStrip(g);
  const plate=G('vpPlate',()=>{ const o=new THREE.OctahedronGeometry(1,0); o.scale(.16,.3,.1); return o; });
  for(let i=0;i<7;i++){ const p=part(plate,i%2?PROWL_B:PROWL_V,0,u.H+.34-Math.abs(i-2)*.02,.5-i*.17,u.body); p.rotation.x=-.5; p.scale.setScalar(1.15-i*.07); }
  for(const s of[-1,1]) for(let i=0;i<4;i++){ const p=part(plate,(i+(s>0?1:0))%2?PROWL_V:PROWL_B,s*.3,u.H+.1,.35-i*.25,u.body); p.rotation.set(0,0,s*1.0); p.scale.setScalar(.8); }
  for(let i=0;i<3;i++){ const p=part(plate,PROWL_V,0,.2+i*.02,-.06-i*.1,u.head); p.rotation.x=-.9; p.scale.setScalar(.6-i*.1); }
  const tip=part(G('vpTip',()=>new THREE.OctahedronGeometry(.14,0)),PROWL_B,0,.9,0,u.tail); tip.scale.y=2;
  return g; }
function vProwler(c,dt,t){ const g=c.g, u=g.userData, B=VB('prowler'), M=B.moves;
  if(c.dead){ c.respawn-=dt; if(g.visible) vFall(c,dt); if(c.respawn<=0&&dxz(player.pos,c.home)>50){ vRevive(c,'lurk'); c.calm=true; c.h=c.h0; } return; }
  c.t-=dt; c.cd-=dt; c.scd=(c.scd||0)-dt; const camD=dxz(c.pos,camera.position); g.visible=camD<110; if(camD>130&&c.state==='lurk') return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0, low=0;
  const see=vSees(c,M.sight_m,M.leash_m); u.bite=false;
  if(c.state==='lurk'){ c.calm=true; low=.32;   // lying among the crystals : no lock-on, no minimap dot
    if(vSees(c,M.pounce.range_m,M.leash_m)){ c.state='pwind'; c.t=M.pounce.wind_s; c.calm=false; c.seen=true;
      if(d<30){ beep(1760,.4,'sine',.04,0,1.3); beep(2350,.3,'sine',.03,.05,1.2); } const hp=new THREE.Vector3(); u.head.getWorldPosition(hp); sparks(hp,16,0xd8c8ff,3); } }
  else if(c.state==='pwind'){ vFace(c,dx,dz,dt,10); low=.18; u.bite=true; if(c.t<=0){ c.state='pounce'; c.t=M.pounce.time_s; c.hit=false; c.cdir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } }   // it crouches lower, mouth open : 0.5 s to roll
  else if(c.state==='pounce'){ moveCreature(c,c.cdir.x,c.cdir.z,M.pounce.speed_mps,dt,c.rad); speed=M.pounce.speed_mps; u.bite=true;
    if(!c.hit&&d<1.9&&!player.iframe){ c.hit=true; hurtPlayer(B.attacks.claws,c.pos); } if(c.t<=0){ c.state='recover'; c.t=.55; c.cd=.8; } }
  else if(c.state==='swind'){ vFace(c,dx,dz,dt); if(Math.random()<dt*30){ const hp=new THREE.Vector3(); u.head.getWorldPosition(hp); GLOWP.spawn(hp.x+vRS(-.3,.3),hp.y+vRS(0,.4),hp.z+vRS(-.3,.3),0,vRS(.4,1),0,.4,.12,COL(0xb07cff).multiplyScalar(2.4),1,0,0,.95); }
    if(c.t<=0){ const S2=M.shard, hp=new THREE.Vector3(); u.head.getWorldPosition(hp); throwShot(hp,{speed:16,dmg:S2.damage,color:0xb07cff,glow:3,size:.16,trail:true}); beep(2100,.2,'sine',.03,0,.5); c.state='recover'; c.t=.4; c.scd=S2.cooldown_s; } }
  else if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0) c.state=see?'chase':'return'; }
  else if(see||vBusy(c)||c.state==='recover'){ const S2=M.shard;
    if(!vBusy(c)&&c.state!=='recover'&&c.scd<=0&&d>S2.range_m[0]&&d<S2.range_m[1]){ c.state='swind'; c.t=S2.wind_s; }   // the shard at range : 0.6 s of glow first
    else { speed=vMelee(c,dt,{speed:M.speed_mps,reach:M.claws_reach_m,wind:M.claws_wind_s,strike:.22,dmg:B.attacks.claws,cd:1.3,lunge:4,rec:.45,onWind:o=>{ if(dxz(o.pos,player.pos)<25) SFX.growl(); }},dx,dz,d); u.bite=vBusy(c); } }
  else { c.state='return'; if(vHome(c,dt,4)>1.2) speed=4; else { c.state='lurk'; c.hp=c.max; c.seen=false; } }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); u.low=lerp(u.low||0,low,Math.min(1,dt*6)); g.position.set(c.pos.x,c.pos.y-u.low,c.pos.z); g.rotation.y=c.h; animQuad(g,speed,dt,t); }
CREATURE_UPDATE.prowler=vProwler;

// ---------- GREAT CAP (7.3, more rare) : a 9 m living mushroom, a face in the stem (pink glowing eyes, a slit mouth), root feet, slow. Still until you come within 10 m
const GC_STEM=new THREE.MeshLambertMaterial({map:STEM_TEX,color:0xe8dcd0,flatShading:true});
const GC_CAP=new THREE.MeshLambertMaterial({map:SHROOM_CAP,color:0x8a58b8,emissive:new THREE.Color(0xffb8ff),emissiveMap:SHROOM_SPOTS,emissiveIntensity:1.2,flatShading:true});
const GC_GILL=new THREE.MeshLambertMaterial({color:0x2a0830,emissive:new THREE.Color(0xe07aff),emissiveIntensity:1.4,side:THREE.DoubleSide});
function makeGreatCap(){ const g=new THREE.Group(), body=new THREE.Group(); g.add(body); const u=g.userData;
  part(G('gcStem',()=>{ const c=new THREE.CylinderGeometry(.85,1.25,6.4,12,4); c.translate(0,3.2,0); return jitter(c,.08); }),GC_STEM,0,0,0,body);
  const face=new THREE.Group(); body.add(face); u.eyes=[];
  for(const s of[-1,1]){ const e=part(G('gcEye',()=>new THREE.SphereGeometry(.2,8,6)),eyeMat(0xff6ad8,5),s*.4,4.35,.93,face,false); u.eyes.push(e);
    const b=part(G('gcBrow',()=>new THREE.BoxGeometry(.5,.14,.2)),GC_STEM,s*.42,4.62,.95,face); b.rotation.z=-s*.25; }
  const mouth=part(G('gcMouth',()=>new THREE.BoxGeometry(1.1,.14,.14)),MC(0x1a0612),0,3.4,1.0,face,false); u.mouth=mouth;
  const capG=new THREE.Group(); capG.position.y=6.1; body.add(capG);
  part(G('gcCap',()=>{ const s=new THREE.SphereGeometry(4,18,8,0,Math.PI*2,0,Math.PI*.55); s.scale(1,.55,1); return s; }),GC_CAP,0,-.2,0,capG);
  part(G('gcGill',()=>new THREE.CylinderGeometry(3.85,.85,.9,18,1,true)),GC_GILL,0,-.55,0,capG,false);
  const roots=[]; for(let k=0;k<6;k++){ const a=k/6*Math.PI*2+.3, R=new THREE.Group(); R.position.set(Math.sin(a)*.9,.5,Math.cos(a)*.9); R.rotation.y=a; body.add(R);
    const r=part(G('gcRoot',()=>{ const c=new THREE.CylinderGeometry(.34,.1,2.6,6); c.translate(0,-1.3,0); return jitter(c,.05); }),VROOT_M,0,0,0,R); r.rotation.x=-1.15; roots.push(r); }
  Object.assign(u,{body,face,capG,roots,phase:0}); return g; }
function vCapWake(c){ c.state='wake'; c.t=1.2; c.calm=false; c.seen=true; if(dxz(c.pos,player.pos)<40){ SFX.growl(); beep(60,1.2,'sawtooth',.05,0,1.5); } }
function vGreatCap(c,dt,t){ const g=c.g, u=g.userData, B=VB('greatcap'), M=B.moves;
  const hideSigns=()=>{ c.ringA.visible=c.ringB.visible=false; };
  if(c.dead){ c.dT+=dt; c.respawn-=dt; if(g.visible){ g.rotation.x=lerp(g.rotation.x,1.35,Math.min(1,dt*1.4)); if(c.dT>3) g.position.y-=dt*.6; if(c.dT>3&&Math.random()<dt*30) dissolve(c.pos.clone().add(V3(vRS(-3,3),1,vRS(-3,3))),0xe07aff,6); if(c.dT>6) g.visible=false; }
    if(c.spikes.visible){ c.spikes.position.y-=dt*3; if(c.dT>.5) c.spikes.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>70){ vRevive(c,'sleep'); c.calm=true; c.h=c.h0; g.rotation.set(0,c.h,0); } return; }
  c.t-=dt; c.cd-=dt; c.rcd-=dt; c.tcd-=dt; const camD=dxz(c.pos,camera.position); g.visible=camD<220;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0, tilt=0, mouth=.3;
  const see=vSees(c,M.sight_m,M.leash_m), fx=Math.sin(c.h), fz=Math.cos(c.h);
  for(const e of u.eyes) e.visible=c.state!=='sleep';   // asleep, it is one more giant mushroom
  if(c.state==='sleep'){ c.calm=true; hideSigns(); if(see&&d<M.wake_m) vCapWake(c); if(camD>160) return; }
  else if(c.state==='wake'){ u.capG.rotation.z=Math.sin(c.t*30)*.04*c.t; mouth=1; vFace(c,dx,dz,dt,1.5); if(c.t<=0){ c.state='fight'; c.cd=.6; } }
  else if(c.state==='slamwind'){ // the cap rises and leans back, 1 s ; the ring in front shows where it lands
    if(c.t>M.cap.wind_s*.5) vFace(c,dx,dz,dt,2.5); const k=1-c.t/M.cap.wind_s; tilt=-.38*smooth(k); mouth=1;
    const sx=c.pos.x+Math.sin(c.h)*3, sz=c.pos.z+Math.cos(c.h)*3; vSignShow(c.ringA,sx,sz,M.cap.radius_m,k);
    if(c.t<=0){ c.state='slam'; c.t=.3; c.hit=false; c.sp=V3(sx,0,sz); } }
  else if(c.state==='slam'){ tilt=.3; c.ringA.visible=false;
    if(!c.hit){ c.hit=true; const p=V3(c.sp.x,hAt(c.sp.x,c.sp.z)+.2,c.sp.z); SHAKE=Math.max(SHAKE,dxz(player.pos,p)<14?.9:.25); vDirt(p,0x6a4a6a,18); burst(p,0xe07aff,40,6,.8); SFX.hit();
      if(dxz(player.pos,c.sp)<M.cap.radius_m&&!player.iframe) hurtPlayer(B.attacks.cap,c.pos); }
    if(c.t<=0){ c.state='recover'; c.t=.9; c.cd=M.cap.cooldown_s; } }
  else if(c.state==='rainwind'){ // the gills glow, spores gather, 1.2 s ; the ring is the whole 8 m
    const k=1-c.t/M.rain.wind_s; vSignShow(c.ringA,c.pos.x,c.pos.z,M.rain.radius_m,k); mouth=.8; u.capG.rotation.z=Math.sin(GAME.t*22)*.03;
    if(Math.random()<dt*50){ const a=Math.random()*6.28, r=vRS(1,3.8); GLOWP.spawn(c.pos.x+Math.sin(a)*r,c.pos.y+5.4,c.pos.z+Math.cos(a)*r,0,vRS(-.4,.3),0,.7,.14,COL(0xf090ff).multiplyScalar(2.2),1,0,0,.96); }
    if(c.t<=0){ c.ringA.visible=false; const R=M.rain; for(let i=0;i<60;i++){ const a=Math.random()*6.28, r=Math.sqrt(Math.random())*R.radius_m; SMOKEP.spawn(c.pos.x+Math.sin(a)*r,c.pos.y+vRS(.3,3),c.pos.z+Math.cos(a)*r,vRS(-.4,.4),vRS(-.6,.2),vRS(-.4,.4),1.4+Math.random(),1.3,new THREE.Color(0xa060c8),.5,2,1.2,.94); }
      if(dxz(player.pos,c.pos)<R.radius_m&&!player.dead){ addEffect('poison',{dps:R.poison_per_s,s:R.poison_s}); dmgNum(player.pos.clone().add(V3(0,2.2,0)),'spores','poison'); }
      beep(140,.8,'sine',.04,0,.5); c.state='recover'; c.t=.8; c.rcd=R.cooldown_s; } }
  else if(c.state==='rootwind'){ // the ground cracks under you, 0.9 s : move away
    const k=1-c.t/M.roots.wind_s; vSignShow(c.ringB,c.rp.x,c.rp.z,M.roots.radius_m,k); mouth=.6;
    if(Math.random()<dt*24) vDirt(V3(c.rp.x+vRS(-1,1),hAt(c.rp.x,c.rp.z),c.rp.z+vRS(-1,1)),0x4a3626,1);
    if(c.t<=0){ c.ringB.visible=false; c.state='roots'; c.t=.7; c.hit=false; const sy=hAt(c.rp.x,c.rp.z); c.spikes.position.set(c.rp.x,sy-1.8,c.rp.z); c.spikes.visible=true; c.spikeT=0; } }
  else if(c.state==='roots'){ c.spikeT+=dt; c.spikes.position.y=hAt(c.rp.x,c.rp.z)-1.8+Math.min(1,c.spikeT/.12)*1.8-Math.max(0,c.spikeT-.45)*6;
    if(!c.hit){ c.hit=true; vDirt(V3(c.rp.x,hAt(c.rp.x,c.rp.z),c.rp.z),0x4a3626,14); SFX.growl(); if(dxz(player.pos,c.rp)<M.roots.radius_m&&!player.iframe) hurtPlayer(B.attacks.roots,c.rp); }
    if(c.t<=0){ c.spikes.visible=false; c.state='recover'; c.t=.6; c.tcd=M.roots.cooldown_s; } }
  else if(c.state==='stagger'){ hideSigns(); tilt=Math.sin(c.t*14)*.12; if(c.t<=0){ c.state='recover'; c.t=.4; } }
  else if(c.state==='recover'){ hideSigns(); if(c.t<=0) c.state=see?'fight':'return'; }
  else if(c.state==='fight'){ hideSigns();
    if(!see){ c.state='return'; }
    else if(c.cd<=0&&d<M.cap.range_m){ c.state='slamwind'; c.t=M.cap.wind_s; }
    else if(c.rcd<=0&&d<M.rain.radius_m-1){ c.state='rainwind'; c.t=M.rain.wind_s; }
    else if(c.tcd<=0&&d>M.roots.range_m[0]&&d<M.roots.range_m[1]){ c.state='rootwind'; c.t=M.roots.wind_s; c.rp=V3(player.pos.x,0,player.pos.z); }
    else if(d>3.4){ moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); speed=M.speed_mps; } else vFace(c,dx,dz,dt,2); }
  else if(c.state==='return'){ hideSigns(); if(see){ c.state='fight'; } else if(vHome(c,dt,1.6)>1.2) speed=1.6; else { c.state='sleep'; c.hp=c.max; c.seen=false; c.calm=true; c.h=c.h0; } }
  // animation : the cap leans, the roots shuffle, the mouth opens
  u.phase+=dt*speed*2.2; u.roots.forEach((r,i)=>{ r.rotation.x=-1.15+Math.sin(u.phase+i*2.1)*(speed>0?.18:0); });
  u.capG.rotation.x=lerp(u.capG.rotation.x,tilt,Math.min(1,dt*(c.state==='slam'?22:5))); u.mouth.scale.y=lerp(u.mouth.scale.y,1+mouth*3,Math.min(1,dt*8));
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; }
CREATURE_UPDATE.greatcap=vGreatCap;

// =====================================================================================================================
// ---------- STRAY DOG (7.4) : a thin 0.6 m dog, dirty grey-brown short fur, ribs showing, torn ears. 2-3 in the Low, more at night. One hit and it runs
const DOG_FUR=new THREE.MeshLambertMaterial({map:furTex(0x6a5a48).map,color:0xc8b8a0,flatShading:true});
function makeStrayDog(){ const g=makeQuad({kind:'wolf',h:1.0,mat:DOG_FUR,eye:0x3a2a14}), u=g.userData; vStrip(g);
  for(let i=0;i<4;i++){ const r=part(G('vdRib',()=>new THREE.TorusGeometry(.34,.02,4,14,Math.PI*1.1)),MC(0x4a3c2e),0,u.H,.44-i*.1,u.body,false); r.rotation.z=-Math.PI*1.05; r.scale.set(1.26,1.5,1); }
  const ear=G('wear',()=>null); let n=0; g.traverse(o=>{ if(o.isMesh&&o.geometry===ear&&n++===0){ o.scale.set(1,.55,1); o.rotation.z+=.5; } });   // one ear torn short
  g.scale.set(.42,.52,.5); return g; }
function vDog(c,dt,t){ const g=c.g, u=g.userData, B=VB('straydog'), M=B.moves;
  const night=S.nightK>.5;
  if(c.dead){
    if(c.hold==='away'){ if(night&&dxz(player.pos,c.home)>35) vRevive(c,'idle'); return; }   // the night dogs come out when you are not looking
    c.respawn-=dt; if(g.visible) vFall(c,dt); if(c.respawn<=0&&dxz(player.pos,c.home)>45&&(!c.night||night)) vRevive(c,'idle'); return; }
  c.t-=dt; c.cd-=dt; c.shy=(c.shy||0)-dt; const camD=dxz(c.pos,camera.position); g.visible=camD<90;
  if(c.night&&!night&&camD>40&&!vBusy(c)){ c.dead=true; c.hold='away'; g.visible=false; return; }   // day : the night dogs are gone
  if(camD>120&&c.state==='idle'){ return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0; u.bite=false;
  const see=c.shy<=0&&vSees(c,M.sight_m,M.leash_m);
  if(c.state==='flee'){ vKnock(c,dt); moveCreature(c,-dx,-dz,7,dt,c.rad); speed=7; if(c.t<=0||dxz(c.pos,c.home)>30){ c.state='idle'; c.t=0; } }
  else if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0) c.state='idle'; }
  else if(see||vBusy(c)||c.state==='recover'){
    speed=vMelee(c,dt,{speed:M.speed_mps,reach:M.bite_reach_m,wind:M.bite_wind_s,strike:.18,dmg:B.attacks.bite,cd:1.6,lunge:4,rec:.5,
      onWind:o=>{ if(dxz(o.pos,player.pos)<25){ beep(420,.1,'sawtooth',.04,0,.7); beep(380,.12,'sawtooth',.035,.14,.7); } }},dx,dz,d);   // two barks, then the bite
    u.bite=vBusy(c); }
  else { c.state='idle'; speed=vWander(c,dt,6,1.3); }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animQuad(g,speed,dt,t); }
CREATURE_UPDATE.straydog=vDog;

// ---------- SHARTER (7.4) : grey-brown long coat, hood, scarf, a knife. 2 at a time in the Low, only at night. He hits, then runs into the alleys ; he steals 5 % of your money
function makeSharter(){ const coat=[0x5a4c3e,0x4a4036,0x62523e][Math.floor(Math.random()*3)];
  const g=makeHuman({cls:'poor',female:false,skin:SKINS[Math.floor(Math.random()*SKINS.length)],hair:HAIRS[Math.floor(Math.random()*HAIRS.length)],eye:'#3a2412',hairStyle:'short',beard:'stubble',age:0,scar:Math.random()<.4?1:0,
    build:'thin',top:'robe',topC:coat,fab:'twill',ragged:true,bottom:'hose',botC:0x2a241c,feet:'boots',hat:'hood',hatC:0x3a3228,dirt:2,mortal:true}), u=g.userData;
  const scarf=part(G('vshScarf',()=>new THREE.TorusGeometry(.075,.03,5,12)),MC(0x6a2a24),0,-.12,0,u.head); scarf.rotation.x=Math.PI/2;
  const knife=new THREE.Group(); part(G('vshHandle',()=>new THREE.CylinderGeometry(.016,.016,.1,6)),MC(0x3a2818),0,0,0,knife); part(G('vshBlade',()=>new THREE.BoxGeometry(.012,.17,.032)),MC(0xb8bcc0),0,.13,0,knife);
  knife.rotation.x=Math.PI/2; knife.position.set(0,-.07,.01); u.hands[1].add(knife); u.hold=true;
  g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); return g; }
function vSharter(c,dt,t){ const g=c.g, u=g.userData, B=VB('sharter'), M=B.moves; const night=S.nightK>.55;
  if(c.dead){
    if(c.hold==='away'){ if(night&&dxz(player.pos,c.home)>35) vRevive(c,'lurk'); return; }
    c.dT+=dt; c.respawn-=dt; if(g.visible){ if(dxz(c.pos,camera.position)<110) animHuman(g,0,dt,t); if(c.dT>3.2&&c.dT<3.3) dissolve(c.pos.clone(),0x8a7a6a,30); if(c.dT>3.6) g.visible=false; }
    if(c.respawn<=0&&night&&dxz(player.pos,c.home)>45) vRevive(c,'lurk'); return; }
  c.t-=dt; c.cd-=dt; const camD=dxz(c.pos,camera.position); u.lod=camD>30&&!cam.cine; g.visible=camD<110;
  if(!night&&camD>40&&!vBusy(c)){ c.dead=true; c.hold='away'; g.visible=false; return; }   // dawn : they are gone
  if(camD>120&&c.state==='lurk') return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const see=vSees(c,M.sight_m,M.leash_m);
  if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0){ c.state='run'; c.t=vRS(M.run_s[0],M.run_s[1]); } }
  else if(c.state==='wind'){ vFace(c,dx,dz,dt); if(c.t<=0){ c.state='strike'; c.t=.22; c.hit=false; } }
  else if(c.state==='strike'){ if(!c.hit&&c.t<.11){ c.hit=true;
      if(c.atk==='steal'){ const front=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.3; if(d<1.9&&front&&!player.iframe&&(S.money||0)>0){ const n=Math.max(1,Math.round(S.money*M.steal_pct/100)); S.money-=n; c.stole=(c.stole||0)+n; renderMoney(); dmgNum(player.pos.clone().add(V3(0,2,0)),'-'+n+' $','hurt'); msg(`A Sharter lifts ${n} $ from your pocket ! Catch him.`,2.6); beep(1300,.12,'square',.04); beep(900,.16,'square',.03,.08); } }
      else if(c.atk==='push'){ if(vHitHero(c,B.attacks.push,1.9)) addEffect('stun',{s:M.push_fall_s}); }   // the push : 7, and you are down 1 s
      else vHitHero(c,B.attacks.knife,1.9); }
    if(c.t<=0){ c.state='run'; c.t=c.atk==='steal'&&c.stole?4:vRS(M.run_s[0],M.run_s[1]); c.cd=1; } }
  else if(c.state==='run'){ // into the alleys : away from you, never far from his corner
    const hx=c.home.x-c.pos.x, hz=c.home.z-c.pos.z, far=Math.hypot(hx,hz)>18, ax=far?hx:-dx, az=far?hz:-dz; moveCreature(c,ax,az,M.speed_mps*1.2,dt,.4); speed=M.speed_mps*1.2; if(c.t<=0) c.state=see?'approach':'lurk'; }
  else if(see){ c.state='approach'; c.seen=true;
    if(d>1.6){ moveCreature(c,dx,dz,M.speed_mps,dt,.4); speed=M.speed_mps; }
    else { vFace(c,dx,dz,dt); if(c.cd<=0){ const r=Math.random(); c.atk=!c.stole&&(S.money||0)>0&&r<M.steal_share?'steal':r<M.steal_share+M.push_share?'push':'knife';
      c.state='wind'; c.t=c.atk==='steal'?M.steal_wind_s:c.atk==='push'?M.push_wind_s:M.knife_wind_s; u.swingT=u.swingD=c.t+.22; if(d<20) beep(c.atk==='knife'?700:500,.08,'square',.025); } } }
  else { c.state='lurk'; speed=vWander(c,dt,4,1.1); }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animHuman(g,speed,dt,t); }
CREATURE_UPDATE.sharter=vSharter;

// ---------- CAVE RAT (7.14, the first room's weak beasts, difficulty 5-10) : a grey-brown rat as long as your forearm, round ears, a long pink tail.
// They never leave the first room, and only bite when you step into it : your corner stays safe
const RAT_FUR=new THREE.MeshLambertMaterial({map:furTex(0x4a4038).map,color:0xa8a098,flatShading:true});
function makeCaveRat(){ const g=makeQuad({kind:'wolf',h:1.0,mat:RAT_FUR,eye:0xff3020}), u=g.userData; vStrip(g);
  const ear=G('wear',()=>null), tail=G('wolftail',()=>null); g.traverse(o=>{ if(!o.isMesh) return; if(o.geometry===ear){ o.scale.set(1.8,.55,1.6); } if(o.geometry===tail) o.visible=false; });
  part(G('vrTail',()=>{ const c=new THREE.CylinderGeometry(.03,.07,1.5,5); c.translate(0,.75,0); return c; }),MC(0xc89088),0,0,0,u.tail);
  g.scale.set(.3,.28,.36); return g; }
function vRat(c,dt,t){ const g=c.g, u=g.userData, B=VB('caverat'), M=B.moves;
  const [pa,pd]=caveDA(player.pos.x,player.pos.z), inRoom=inCave(player.pos.x,player.pos.z)&&pd>=M.aggro_depth_m;
  if(c.dead){ c.respawn-=dt; if(g.visible) vFall(c,dt); if(c.respawn<=0&&!inRoom&&dxz(player.pos,c.home)>14) vRevive(c,'idle'); return; }
  c.t-=dt; c.cd-=dt; const camD=dxz(c.pos,camera.position); g.visible=camD<70; if(camD>90) return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0; u.bite=false;
  const see=inRoom&&!player.dead&&GAME.state==='play'&&!cam.cine;
  if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0) c.state=see?'chase':'idle'; }
  else if(see||vBusy(c)||c.state==='recover'){ c.seen=true;
    speed=vMelee(c,dt,{speed:M.speed_mps,reach:M.bite_reach_m,wind:M.bite_wind_s,strike:.16,dmg:B.attacks.bite,cd:1.2,lunge:3.5,rec:.5,
      onWind:o=>{ if(dxz(o.pos,player.pos)<20) beep(2200,.14,'square',.02,0,1.4); }},dx,dz,d);   // a squeak, it rears, then it bites
    u.bite=vBusy(c); }
  else { c.state='idle'; speed=vWander(c,dt,2.5,1.4); }
  // the room box (cave frame) : never back into your corner
  const [a,dp]=caveDA(c.pos.x,c.pos.z), R=M.room_depth_m, W=M.room_across_m; if(dp<R[0]||dp>R[1]||Math.abs(a)>W){ const p=caveAt(clamp(a,-W,W),clamp(dp,R[0],R[1])); c.pos.x=p.x; c.pos.z=p.z; }
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animQuad(g,speed,dt,t); if(c.state==='wind') u.body.rotation.x=-.35; }
CREATURE_UPDATE.caverat=vRat;

// =====================================================================================================================
// ---------- the spawn : once, when the balance is applied (11_stats.js), so CREATURES, BAL and the player all exist
let VALLEY_READY=false;
const VSPOTS={};   // what was placed where (for tests and the report)
function spawnValley(){ if(VALLEY_READY) return; VALLEY_READY=true;
  const away=(x,z,p)=>Math.hypot(x-p.x,z-p.z);
  const valleyOK=(x,z)=>vAway(x,z)&&vGround(x,z,1.2)&&z>RIDGE_Z+14&&x>WX0+40&&z<WZ1-20&&away(x,z,SPOREWICK)>45&&away(x,z,HOLLOWSTEP)>45&&away(x,z,CASTLE)>80&&away(x,z,CAVE_W)>40;
  const band=(x,z)=>glimK(x,z)>.75&&hollowK(x,z)<.15&&valleyOK(x,z);
  const deep=(x,z)=>hollowK(x,z)>.5&&valleyOK(x,z)&&away(x,z,HEART)>30;   // the goblin trio keeps the Crystal Heart (critique A6)
  const WB={x0:WX0+40,x1:WX1-20,z0:RIDGE_Z+14,z1:WZ1-20}, HB={x0:HOLLOW.x-70,x1:HOLLOW.x+70,z0:HOLLOW.z-70,z1:HOLLOW.z+70};
  // Sporelings : 3 groups in the outer Glimmerhollow, 1 in the deep hollow
  const sg=vPick(3,WB,band,90).concat(vPick(1,HB,deep,40)); VSPOTS.sporeling=sg;
  sg.forEach(([x,z],gi)=>{ const R=VM('sporeling').group, n=R[0]+Math.floor(vHash(x+7,z-3)*(R[1]-R[0]+1)), grp=[];
    for(let i=0;i<n;i++){ const a=i/n*6.28+gi, r=i?vRS(1.5,4):0; const [px,pz]=vFree(x+Math.sin(a)*r,z+Math.cos(a)*r,.4);
      const c=vSpawn('sporeling','sporeling',makeSporeling(),px,pz,{rad:.35,lockY:.4,fadeC:0xe07aff,grp,grpI:i,dead:true,hold:'under',state:'under'}); c.g.visible=false; grp.push(c); } });
  // Crystal Prowlers : beside 3 big crystal clusters of the outer Glimmerhollow (or open ground if the crystals are missing)
  let pc=CRYSTALS.filter(o=>o.s>1&&glimK(o.x,o.z)>.6&&hollowK(o.x,o.z)<.3&&valleyOK(o.x+2.6,o.z)).map(o=>[o.x+2.6,o.z,vHash(o.x,o.z)]).sort((a,b)=>a[2]-b[2]), pr=[];
  for(const [x,z] of pc){ if(pr.length>=3) break; if(pr.concat(sg).some(p=>Math.hypot(p[0]-x,p[1]-z)<(pr.includes(p)?70:35))) continue; pr.push([x,z]); }
  if(pr.length<3) pr=pr.concat(vPick(3-pr.length,WB,band,70,pr.concat(sg)));
  VSPOTS.prowler=pr; for(const [x,z] of pr){ const [px,pz]=vFree(x,z,.7); const c=vSpawn('prowler','prowler',makeProwler(),px,pz,{rad:.6,lockY:.9,fadeC:0xb07cff,state:'lurk',calm:true}); c.h0=c.h; }
  // the Great Cap : one, in the deep hollow, on open ground among the giant mushrooms
  const gc=vPick(1,HB,(x,z)=>deep(x,z)&&away(x,z,HEART)>35&&!solidAt(x,z,3),40,sg); VSPOTS.greatcap=gc;
  for(const [x,z] of gc){ const c=vSpawn('greatcap','greatcap',makeGreatCap(),x,z,{rad:1.5,lockY:4.3,tall:9,state:'sleep',calm:true,rcd:0,tcd:0,fadeC:0xe07aff});
    c.h0=c.h; c.ringA=vSignMake(0xff5ad0); c.ringB=vSignMake(0xffa040);
    const sp=new THREE.Group(); for(let i=0;i<5;i++){ const a=i/5*6.28; part(G('gcSpike',()=>{ const k=new THREE.ConeGeometry(.22,1.8,5); k.translate(0,.9,0); return k; }),VROOT_M,Math.sin(a)*.7,0,Math.cos(a)*.7,sp).rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3); }
    sp.visible=false; scene.add(sp); c.spikes=sp; }
  // Stray Dogs : 3 corners of the Low (dunmere plan). The first is there by day too ; the other two come out at night
  VSPOTS.straydog=[];
  for(const [x,z,n,night] of [[25,108,2,false],[-5,84,3,true],[-30,96,2,true]]) for(let i=0;i<n;i++){ const [px,pz]=vFree(x+vRS(-2,2),z+vRS(-2,2),.4); VSPOTS.straydog.push([px,pz]);
    const c=vSpawn('straydog','straydog',makeStrayDog(),px,pz,{rad:.35,lockY:.45,fadeC:0x8a7a6a,night}); if(night){ c.dead=true; c.hold='away'; c.g.visible=false; } }
  // Sharters : 2 by Ashpit Alley, 2 on Mudlark Lane, only at night
  VSPOTS.sharter=[];
  if(HUM_OK) for(const [x,z] of [[-30,100],[-30,103],[-10,92],[-12,95]]){ const [px,pz]=vFree(x,z,.45); VSPOTS.sharter.push([px,pz]);
    const c=vSpawn('sharter','sharter',makeSharter(),px,pz,{rad:.4,lockY:1.0,fadeC:0x8a7a6a,dead:true,hold:'away',state:'lurk'}); c.g.visible=false; }
  // Cave Rats : 3 in the first room, behind your corner
  VSPOTS.caverat=[];
  for(const [a,d] of [[-3,19],[2.5,23],[-1,27]]){ const p=caveAt(a,d); VSPOTS.caverat.push([p.x,p.z]); vSpawn('caverat','caverat',makeCaveRat(),p.x,p.z,{rad:.3,lockY:.3,fadeC:0x8a6a5a}); } }
{ const _ab=applyBalance; applyBalance=function(){ try{ spawnValley(); }catch(e){ console.error('[06c] the valley creatures could not spawn',e); } return _ab(); }; }

// ----- 07_ui.js
// ===================== 07 UI : dialogue, toasts, goals, inventory, damage numbers, minimap, cards, fades
const UI={dlg:null,sewOpen:false};
// ---------- dialogue : say(who, [lines], onDone)
function say(who,lines,done){ UI.dlg={who,lines:[...lines],i:0,done}; $('dlg').classList.add('on'); showLine(); SFX.blip(); }
function showLine(){ const d=UI.dlg, w=$('dlg').querySelector('.who'); w.textContent=d.who.toUpperCase(); w.style.display=d.who?'':'none'; $('dlg').querySelector('.txt').innerHTML=d.lines[d.i]; }   // who = '' : a line in parentheses, nobody speaks (the hero is mute)
function nextLine(){ const d=UI.dlg; if(!d) return; d.i++; SFX.blip(); if(d.i>=d.lines.length){ UI.dlg=null; $('dlg').classList.remove('on'); if(d.done) d.done(); } else showLine(); }
// ---------- loot toast + small message
let toastT=0, msgT=0;
function toast(r,name,desc){ const t=$('toast'); const c=RARITY[r].c; t.querySelector('.r').textContent=RARITY[r].n.toUpperCase(); t.querySelector('.r').style.color=c; t.querySelector('.n').innerHTML=name.toUpperCase().replace(/CLASS="NO"/g,'class="no"').replace(/<SPAN/g,'<span').replace(/<\/SPAN>/g,'</span>'); t.querySelector('.n').style.color=c; t.querySelector('.d').textContent=desc||''; t.classList.add('on'); toastT=3.6; }
function msg(text,dur=2.6){ $('msg').innerHTML=text; $('msg').classList.add('on'); msgT=dur; }
function tickUI(dt){ if(toastT>0){ toastT-=dt; if(toastT<=0) $('toast').classList.remove('on'); } if(msgT>0){ msgT-=dt; if(msgT<=0) $('msg').classList.remove('on'); } }
// ---------- goals + inventory + life
function renderGoals(){ const L=QUEST.list(); $('glist').innerHTML=L.map(g=>`<div class="g ${g.done?'done':g.cur?'cur':''}">${g.t}${g.s&&g.cur?`<small>${g.s}</small>`:''}</div>`).join(''); }
function renderInv(){ const chips=[], order=['cotton','fur','hide','spore','silk','oldfur','ember','sporefelt','shard','capwood','holedcoin'];
  for(const k of [...order,...Object.keys(S.mat).filter(k=>!order.includes(k))]){ const n=S.mat[k]||0; if(!n&&k!=='cotton'&&k!=='fur') continue; const f=FABRICS[k]; if(!f) continue; chips.push(`<div class="chip panel" style="color:${RARITY[f.r].c}"><i></i><span style="color:var(--cream)">${f.n} ×${n}</span></div>`); }
  if(S.bandages) chips.push(`<div class="chip panel" style="color:#e8dcc0"><i></i><span style="color:var(--cream)">Bandages ×${S.bandages} <kbd>H</kbd></span></div>`);
  for(const p of S.pieces) chips.push(`<div class="chip panel" style="color:${RARITY[p.r].c}"><i></i><span style="color:var(--cream)">SDF N°${String(p.no).padStart(3,'0')} · ${p.name}${p.given?' (given)':''}</span></div>`);
  $('inv').innerHTML=chips.join(''); }
function renderLife(){ const mx=STATS_READY?heroMaxHp():100; $('hpbar').firstElementChild.style.width=Math.max(0,Math.min(100,S.hp/mx*100))+'%'; const hn=$('hpn'); if(hn) hn.textContent=Math.max(0,Math.ceil(S.hp))+' / '+mx; $('fol').textContent=`MEMBERS ${S.followers.length} / 5`; }
// ---------- damage numbers (projected each frame)
const DNUMS=[]; const _pv2=new THREE.Vector3();
function dmgNum(p,val,kind=''){ const el=document.createElement('div'); el.className='dn '+kind; el.textContent=val; $('dmg').appendChild(el); DNUMS.push({el,p:p.clone().add(V3(RS(-.3,.3),0,RS(-.3,.3))),t:0,vx:RS(-.6,.6)}); }
function tickDmg(dt){ for(let i=DNUMS.length-1;i>=0;i--){ const d=DNUMS[i]; d.t+=dt; d.p.y+=dt*(1.8-d.t*1.6); d.p.x+=d.vx*dt; _pv2.copy(d.p).project(camera);
  if(d.t>1.1||_pv2.z>1){ d.el.remove(); DNUMS.splice(i,1); continue; } d.el.style.left=((_pv2.x*.5+.5)*innerWidth)+'px'; d.el.style.top=((-_pv2.y*.5+.5)*innerHeight)+'px'; d.el.style.opacity=Math.min(1,(1.1-d.t)*3); d.el.style.transform=`translate(-50%,-50%) scale(${1+Math.max(0,.25-d.t)*2})`; } }
// ---------- minimap : the ground is painted once (downsampled, at most ~900 px on the long side) ; roads, solids and the castle are
// painted over it again whenever MAPSTATE.dirty is set (a solid added or switched off : setSolid, mapDirty)
const MAPR=110; // metres shown from centre to edge
const mapBase=(()=>{ const S2=Math.min(2,900/Math.max(WX1-WX0,WZ1-WZ0)), W=Math.round((WX1-WX0)*S2), H=Math.round((WZ1-WZ0)*S2);
  const ground=document.createElement('canvas'); ground.width=W; ground.height=H; const gg0=ground.getContext('2d');
  const id=gg0.createImageData(W,H); for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const wx=WX0+x/S2, wz=WZ0+y/S2; const h=hAt(wx,wz); const i=(y*W+x)*4;
    let r,gg,b; if(h<.2){ r=10;gg=30;b=70; } else if(wz<RIDGE_Z-4&&wx>BLACKWOOD.x0-10){ r=30;gg=24;b=44; } else { const k=clamp(h/60,0,1); r=40+k*30; gg=48+k*20; b=36+k*30; const gk=glimK(wx,wz); if(gk>0){ r=lerp(r,52,gk*.6); gg=lerp(gg,36,gk*.6); b=lerp(b,70,gk*.6); } }
    { const bc=biomeMapC(wx,wz,h); if(bc){ r=bc[0]; gg=bc[1]; b=bc[2]; } }   // step 8 : the biomes past Blackwood (20_world8.js)
    id.data[i]=r; id.data[i+1]=gg; id.data[i+2]=b; id.data[i+3]=255; }
  gg0.putImageData(id,0,0);
  const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); const P=(x,z)=>[(x-WX0)*S2,(z-WZ0)*S2];
  function paint(){ MAPSTATE.dirty=false; g.drawImage(ground,0,0);
    for(const r of ROADS){ g.strokeStyle=r.kind==='main'?'#b8a27a':r.kind==='brook'?'#2a2440':'#7a6a4a'; g.lineWidth=(r.kind==='main'?2:r.kind==='brook'?1.4:1.25)*S2; g.beginPath(); r.pts.forEach((p,i)=>{ const [x,y]=P(p.x,p.z); i?g.lineTo(x,y):g.moveTo(x,y); }); g.stroke(); }
    g.fillStyle='#1a1410'; for(const s of SOLIDS){ if(s.off||s.r>14||s.r<1.2) continue; const [x,y]=P(s.x,s.z); g.save(); g.translate(x,y); g.rotate(-Math.atan2(s.s,s.c)); g.fillRect(-s.hw*S2,-s.hd*S2,s.hw*2*S2,s.hd*2*S2); g.restore(); }
    g.fillStyle='#3a3448'; { const [x,y]=P(CASTLE.x-CASTLE.w/2,CASTLE.z-CASTLE.d/2); g.fillRect(x,y,CASTLE.w*S2,CASTLE.d*S2); } }
  return {c,S2,P,paint}; })();
function renderMoney(){ const e=$('cash'); if(e) e.textContent=S.money; }   // the money, above the mini-map (design document 16.9)
// the hour, around the mini-map (16.9) : a small sun low on the frame at dusk, which climbs and turns into a moon as the night comes
let _skyK=-1;
function renderSky(){ const k=Math.round(S.nightK*50)/50; if(k===_skyK) return; _skyK=k; const e=$('sky'); if(!e) return;
  const a=(-112+k*76)*Math.PI/180, R=99;   // from 8 o'clock (dusk) to 11 o'clock (night), on the frame of the map, whose middle is 113 px from the right and 145 px from the bottom
  e.style.right=(113-Math.sin(a)*R-5.5).toFixed(1)+'px'; e.style.bottom=(145+Math.cos(a)*R-5.5).toFixed(1)+'px'; e.classList.toggle('moon',k>.5); }
function drawMinimap(focus,yaw){ if(MAPSTATE.dirty) mapBase.paint(); const cv=$('minimap'), g=cv.getContext('2d'), W=cv.width; g.save(); g.clearRect(0,0,W,W); g.fillStyle='#05030a'; g.fillRect(0,0,W,W);
  g.translate(W/2,W/2); g.rotate(yaw+Math.PI); const k=(W/2)/MAPR, s=k/mapBase.S2; g.scale(s,s); const [fx,fy]=mapBase.P(focus.x,focus.z); g.translate(-fx,-fy); g.drawImage(mapBase.c,0,0);
  const dot=(x,z,col,r=9)=>{ const [px,py]=mapBase.P(x,z); g.fillStyle=col; g.beginPath(); g.arc(px,py,r/s*.9,0,7); g.fill(); };
  for(const c of CREATURES) if(!c.dead&&c.seen) dot(c.g.position.x,c.g.position.z,c.dotC||(c.kind==='rider'?'#5ad8ff':c.kind==='goblin'?'#9aff5a':c.kind==='beast'?(c.bk==='brute'?'#8aff4a':'#ff6a2a'):'#c05aff'),c.bk==='brute'?11:8);
  for(const v of FOLK) if(v.follower) dot(v.g.position.x,v.g.position.z,'#efe9df',6);
  g.restore();
  // the compass (16.9) : the map turns with the camera, so a gold N rides the rim and always shows the north ; three small dots are east, south and west.
  // North is world -x (the Peak), east is world -z (the castle) : design document 5.1. No objective marker on the map (00.11)
  { const th=yaw+Math.PI, nx=-Math.cos(th), ny=-Math.sin(th), R=W/2-22, cx=W/2+nx*R, cy=W/2+ny*R; g.fillStyle='rgba(5,3,10,.78)'; g.beginPath(); g.arc(cx,cy,19,0,7); g.fill();
    g.font='900 28px Cinzel,serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#ffcf7a'; g.fillText('N',cx,cy+2);
    g.fillStyle='rgba(239,233,223,.6)'; for(const [a,b] of [[-ny,nx],[-nx,-ny],[ny,-nx]]){ g.beginPath(); g.arc(W/2+a*(R+8),W/2+b*(R+8),4.5,0,7); g.fill(); } }
  g.fillStyle='#efe9df'; g.beginPath(); g.moveTo(W/2,W/2-12); g.lineTo(W/2+8,W/2+9); g.lineTo(W/2,W/2+4); g.lineTo(W/2-8,W/2+9); g.closePath(); g.fill();
  g.strokeStyle='rgba(216,180,106,.6)'; g.lineWidth=3; g.beginPath(); g.arc(W/2,W/2,W/2-2,0,7); g.stroke(); }
function zoneName(p){ if(inCave(p.x,p.z)) return 'YOUR CAVE'; if(p.z<RIDGE_Z-4) return 'BLACKWOOD'; if(hollowK(p.x,p.z)>.35) return 'THE GLIMMERHOLLOW'; if(Math.hypot(p.x-IRONROOT.x,p.z-IRONROOT.z)<42) return 'IRONROOT HOLD';
  if(p.z<-128&&p.z>-215&&Math.abs(p.x)<70) return 'THE CASTLE'; if(glimK(p.x,p.z)>.5) return 'THE GLIMMERHOLLOW'; if(p.z<-300&&p.x>20) return 'THE OLD ROAD'; if(p.x>88) return 'THE MOOR'; if(p.z>66) return 'THE LOW'; if(p.z<-12) return 'THE HIGH STREET'; return 'MARKET TOWN'; }
// ---------- black cards + fades
function fade(on){ $('fade').classList.toggle('on',on); }
function cards(list,done){ const c=$('cards'), t=$('cardtxt'); c.classList.add('on'); let i=0, timer=null;
  const show=()=>{ t.classList.remove('on'); clearTimeout(timer); setTimeout(()=>{ if(i>=list.length){ c.classList.remove('on'); removeEventListener('keydown',sk); c.onclick=null; done&&done(); return; } t.innerHTML=list[i++]; t.classList.add('on'); timer=setTimeout(show,4200); },i?700:300); };
  const sk=e=>{ if(e.code==='Space'||e.code==='Enter'||e.code==='KeyE') show(); }; addEventListener('keydown',sk); c.onclick=show; show(); }

// ----- 08_game.js
// ===================== 08 GAME : state, the player object, creatures + their AI, villagers + followers, quest, sewing, finale
// (the hero's controller, the combat, the lock-on and the camera are in 10_combat.js)
const GAME={state:'title',t:0,playT:0};
const S={hp:100,mat:{cotton:2,fur:0,silk:0,oldfur:0,ember:0},st:freshSt(),pieces:[],followers:[],mossJoined:false,finale:false,riderDead:false,wear:null,hurtT:0,nightTarget:0,nightK:0,autoNight:true,riderSeen:false,money:50};   // money : the hero arrives with 50 $ (design document, 00.1)
let HITSTOP=0, SHAKE=0;
// ---------- the player (you start in rags : jute shorts, rope belt, barefoot)
const PLAYER_LOOK={skin:0xd4a07a,hair:0x2a1c12,hairStyle:'messy',beard:'stubble',scar:1,hgt:1,fist:1,eye:'#4a3a2a',build:'muscle',top:'bare',bottom:'rags',botC:0x8a7450,feet:'bare',mortal:true};
const player={g:makeFolk(PLAYER_LOOK),pos:V3(),h:0,speed:0,dead:false,lastHurt:0};
scene.add(player.g); player.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
// no weapon : you fight with your fists (Patrick, 13 Dec.). A cold light still follows you so the night stays playable
player.g.userData.hold=false;
const BLADE_LIGHT=new THREE.PointLight(0x5ac8ff,0,10,1.6); scene.add(BLADE_LIGHT);
function spawnPlayer(){ const sp=caveAt(0,5); player.pos.set(sp.x,0,sp.z); player.pos.y=hAt(player.pos.x,player.pos.z); player.h=CAVE.ry; S.hp=STATS_READY?heroMaxHp():100; player.dead=false; }   // in your cave, facing the mouth (step 4)
spawnPlayer();
// ---------- camera : the state lives here, the camera itself (orbit, lock-on) is in 10_combat.js
const cam={yaw:Math.PI,pitch:.3,dist:6.4,pos:V3(),look:V3(),dragging:false,moved:0,lastDrag:-9,cine:null};
function cine(p1,l1,dur=2,p0=null,l0=null){ cam.cine={t:0,dur,p0:(p0||camera.position).clone(),l0:(l0||cam.look).clone(),p1,l1}; }
// pick the first camera spot that is not inside / behind a building
function clearShot(look,cands){ for(const c of cands){ let ok=!insideSolid(c.x,c.y,c.z)&&c.y>hAt(c.x,c.z)+.8; const dx=look.x-c.x, dy=look.y-c.y, dz=look.z-c.z, L=Math.hypot(dx,dy,dz); for(let t=.5;ok&&t<L-1;t+=.5){ const x=c.x+dx*t/L, y=c.y+dy*t/L, z=c.z+dz*t/L; if(insideSolid(x,y,z)||y<hAt(x,z)+.2) ok=false; } if(ok) return c; } return cands[cands.length-1]; }
function endCine(){ cam.cine=null; document.body.classList.remove('cine'); }
// ---------- creatures
const CREATURES=[];
// (HOUND_HOMES : 01e_map.js, in Blackwood past the barrier)
function spawnHound(home){ const g=makeHound(); scene.add(g); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); const c={kind:'hound',g,home:V3(home[0],0,home[1]),pos:V3(home[0]+RS(-4,4),0,home[1]+RS(-4,4)),hp:90,max:90,state:'wander',t:0,cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),bit:false};
  c.pos.y=hAt(c.pos.x,c.pos.z); compactRig(c.g); CREATURES.push(c); return c; }
HOUND_HOMES.forEach(spawnHound);
// ---------- Cinder Imps (packs in Blackwood) + the Bog Brute (the ruined tower on the Moor)
const BEAST_K={imp:{hp:55,h:1.3,chase:5.4,walk:1.7,reach:2.1,wind:.4,strike:.22,dmg:7,cd:1.3,sight:17,rad:.45,poise:0,leash:60,drop:['hide']},
  brute:{hp:340,h:2.8,chase:2.8,walk:1.0,reach:3.4,wind:.8,strike:.3,dmg:24,cd:1.7,sight:20,rad:1.05,poise:70,leash:34,drop:['hide','hide','hide']}};
function spawnBeast(kind,x,z,v){ const K=BEAST_K[kind], g=makeBeast(kind,K.h,v); scene.add(g);
  const c={kind:'beast',bk:kind,K,g,home:V3(x,0,z),pos:V3(x+RS(-3,3),0,z+RS(-3,3)),hp:K.hp,max:K.hp,state:'wander',t:RS(0,3),cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),staggerAcc:0};
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); CREATURES.push(c); return c; }
if(KIT_OK){ for(const [x,z] of IMP_HOMES) for(let i=0;i<3;i++) spawnBeast('imp',x+RS(-5,5),z+RS(-5,5),1+i%3); spawnBeast('brute',GREYFELL.x+4,GREYFELL.z+12,1); }   // step 8 : the Bog Brute guards Greyfell Tower (7.2)

// the Hollow Rider : skeleton on a spectral horse, the Moor at night
const RIDER=(()=>{ const g=new THREE.Group(); const horse=makeQuad({kind:'horse',h:1.6,mat:ghostMat(0x3ab8ff,1),eye:0x9af0ff}); g.add(horse);
  const sk=makeSkeleton(); sk.position.set(0,.75,-.05); horse.userData.body.add(sk); const su=sk.userData;
  su.legs.forEach((L,i)=>{ L.rotation.set(-1.25,0,(i?-1:1)*.35); L.userData.knee.rotation.x=1.6; }); su.arms[0].rotation.set(-.7,0,.2); su.arms[0].userData.elbow.rotation.x=-.8;
  const sword=makeGreatsword(); sword.rotation.x=Math.PI/2; sword.position.y=-.06; su.hands[1].add(sword);
  scene.add(g); g.visible=false;
  const c={kind:'rider',g,horse,sk,sword,pos:V3(riderPath()[0].x,0,riderPath()[0].z),hp:240,max:240,state:'patrol',t:0,cd:0,wp:0,h:0,speed:0,dead:false,seen:false,vis:0,staggerAcc:0,slashed:false};
  compactRig(c.g); CREATURES.push(c); return c; })();
// ---------- Old Moss
const MOSS_G=makeOldMoss(); MOSS_G.position.set(GLADE.x+2.6,hAt(GLADE.x+2.6,GLADE.z+1.2),GLADE.z+1.2); MOSS_G.rotation.y=-1.9; compactRig(MOSS_G); scene.add(MOSS_G); MOSS_G.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
addSolid(MOSS_G.position.x,MOSS_G.position.z,2.6,2.6);
let mossStand=0;
// ---------- villagers
const FOLK=[];
function folkLook(cls){ const female=rnd()<.45, skin=pickS(SKINS), hair=pickS(HAIRS);
  const o={cls,scar:!female&&cls!=='rich'&&rnd()<.22?1:0,skin,hair,female,eye:pickS(['#4a2e1a','#3a2412','#2c4a6e','#3f5f3a']),hairStyle:female?pickS(['long','bun','braid']):pickS(['short','messy','bald','long']),beard:female?null:pickS([null,'stubble','full','long']),age:rnd()<.3?2:0,build:pickS(['avg','avg','thin','big'])};
  if(cls==='poor'){ Object.assign(o,{top:female?'dress':'tunic',topC:pickS([0x5a4a32,0x4a3a2a,0x6a5a44,0x3a3a34]),fab:'twill',ragged:true,bottom:'hose',botC:pickS(LEGS),feet:rnd()<.4?'bare':'boots',short:rnd()<.5,cloak:rnd()<.4?pickS([0x3a3028,0x2a2a2a,0x4a3a2a]):null,hat:rnd()<.3?'hood':null,hatC:0x3a3028}); }
  else if(cls==='mid'){ Object.assign(o,{top:female?'dress':'tunic',topC:pickS(TUNICS),fab:rnd()<.5?'twill':'cotton',bottom:'hose',botC:pickS(LEGS),feet:'boots',hat:rnd()<.35?(female?'coif':'straw'):null,hatC:pickS([0xd8ccb0,0xb89a58])}); }
  else { Object.assign(o,{top:female?'dress':'tunic',topC:pickS(RICH),fab:'cotton',trim:0xc8a040,belt:0x1a1410,bottom:'hose',botC:0x1a1a20,feet:'boots',cloak:pickS(RICH),cloakTorn:false}); }
  return o; }
function spawnFolk(cls,x,z){ const o=folkLook(cls); const g=makeFolk(o); scene.add(g); g.traverse(m=>{ if(m.isMesh) m.castShadow=true; });
  const v={g,cls,o,name:pickS(NAMES),home:V3(x,0,z),pos:V3(x,hAt(x,z),z),tgt:null,h:RS(0,6),speed:0,idle:RS(0,4),follower:false,joined:false,talked:0}; g.position.copy(v.pos); compactRig(g); FOLK.push(v); return v; }
function freeSpot(x0,x1,z0,z1){ for(let t=0;t<60;t++){ const x=RS(x0,x1), z=RS(z0,z1); if(hAt(x,z)<1.4) continue; if(solidAt(x,z,.8)) continue; return [x,z]; } return [x0,z0]; }
for(let i=0;i<13;i++) spawnFolk('poor',...freeSpot(-45,45,78,108));
for(let i=0;i<14;i++) spawnFolk('mid',...freeSpot(-28,28,-8,64));
for(let i=0;i<7;i++) spawnFolk('rich',...freeSpot(-26,26,-118,-30));
// guards at the castle gate
const GUARDS=[]; for(const s of[-1,1]){ const g=makeFolk({skin:pickS(SKINS),hair:0x2a1d14,top:'armor',topC:0x7a7c84,tabard:0x5a1018,bottom:'armor',feet:'armor',hat:'helm',hatC:0x7a7c84,build:'big'});
  const hb=makeHalberd(); hb.position.set(0,-.05,0); g.userData.hands[1].add(hb); g.userData.hold=true; g.userData.arms[1].userData.elbow.rotation.x=-1.4; if(g.userData.hum){ hb.rotation.x=Math.PI/2; hb.position.set(0,-.07,-.5); g.userData.hold=false; g.userData.guard=true; }
  const x=GATE.x+s*3.2, z=GATE.z+3; g.position.set(x,hAt(x,z),z); compactRig(g); scene.add(g); GUARDS.push(g); g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); addSolid(x,z,.8,.8); }
// ---------- the old junk car : nobody drives any more (Patrick, 14 Dec.). It stays in the Low as a dead wreck, part of the scenery
const WRECK=(()=>{ const g=new THREE.Group(), body=new THREE.Group(); g.add(body);
  const pl=MAT.plank, mt=MAT.metal;
  const b=(w,h,d,m,x,y,z,rx=0,ry=0,rz=0)=>{ const me=new THREE.Mesh(boxGeo(w,h,d,1.4),m); me.position.set(x,y,z); me.rotation.set(rx,ry,rz); me.castShadow=true; me.receiveShadow=true; body.add(me); return me; };
  b(2.0,.5,4.2,mt,0,.95,0); b(1.9,.7,1.6,pl,0,1.45,-.7); b(2.04,.12,4.3,MAT.beam,0,.72,0); b(1.6,.06,1.2,MAT.iron,0,1.2,1.3,-.15);
  b(.1,.7,1.0,pl,-.95,1.5,.35,0,0,.15); b(.1,.7,1.0,pl,.95,1.5,.35,0,0,-.15); b(1.9,.08,1.8,SM({map:clothTex(0x6a2a24).map,roughness:1}),0,2.25,-.5,.05);
  for(const s of[-1,1]) b(.08,.9,.08,MAT.beam,s*.9,1.85,.25);
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.6,8),MC(0x10141a)); core.rotation.z=Math.PI/2; core.position.set(0,1.25,-2.15); body.add(core);
  for(let i=0;i<4;i++){ const r=new THREE.Mesh(new THREE.TorusGeometry(.25,.03,4,10),MAT.iron); r.rotation.y=Math.PI/2; r.position.set(-.22+i*.15,1.25,-2.15); body.add(r); }
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,1.3,6),MAT.iron); pipe.position.set(.7,1.9,-1.9); body.add(pipe);
  const hl=[]; for(const s of[-1,1]){ const l=new THREE.Mesh(new THREE.BoxGeometry(.28,.3,.28),MAT.iron); l.position.set(s*.75,1.25,2.18); body.add(l); hl.push(l); const c=new THREE.Mesh(new THREE.ConeGeometry(.22,.16,4),MAT.iron); c.position.set(s*.75,1.47,2.18); c.rotation.y=Math.PI/4; body.add(c); }
  const wheels=[]; const wg=new THREE.CylinderGeometry(.55,.55,.32,10); wg.rotateZ(Math.PI/2);
  for(const sx of[-1,1]) for(const sz of[-1,1]){ if(sx>0&&sz>0) continue; const w=new THREE.Group(); w.position.set(sx*1.12,.55,sz*1.45); body.add(w); const t=new THREE.Mesh(wg,MC(0x1a1612)); t.castShadow=true; w.add(t);
    for(let k=0;k<5;k++){ const sp=new THREE.Mesh(boxGeo(.06,.9,.08,0),MAT.beam); sp.rotation.x=k/5*Math.PI; sp.position.x=sx*.12; w.add(sp); } const hub=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.36,6).rotateZ(Math.PI/2),MAT.iron); w.add(hub); wheels.push(w); }
  const px=WRECK_AT.x, pz=WRECK_AT.z; g.position.set(px,hAt(px,pz)-.12,pz); g.rotation.set(.03,2.6,-.09); scene.add(g); addSolid(px,pz,2.5,4.7,2.6,hAt(px,pz)+2.4);
  return g; })();
// ---------- quest
const QUEST={
  list(){ const has=id=>S.pieces.some(p=>p.id===id), wearing=!!S.wear;
    const L=[
      {t:`Hunt Gloomhounds in Blackwood (${Math.min(2,S.mat.fur+S.pieces.filter(p=>p.id==='mantle'||p.id==='hoodie').length)}/2 fur)`,s:'East of town, at the end of the old road, past the barrier. Their fur has never been worn.',done:S.mat.fur+S.pieces.filter(p=>p.id==='mantle'||p.id==='hoodie').length>=2,id:'hunt'},
      {t:'Sew a Sacred Mantle at your machine',s:'Your cave, at the foot of the Peak. [E] at the machine.',done:has('mantle'),id:'mantle'},
      {t:'Offer the mantle to Old Moss',s:'He sits by a fire deep in Blackwood.',done:S.mossJoined,id:'moss'},
      {t:'Sew a Gloomfur Hoodie and wear it',s:'People follow what they want to wear.',done:has('hoodie'),id:'hoodie'},
      {t:`Recruit members in town (${S.followers.length}/5)`,s:'Walk up to people and press [E].',done:S.followers.length>=5,id:'recruit'},
      {t:'Raise the SDF banner in the square',s:'Bring your members and Old Moss to the market square.',done:S.finale,id:'banner'},
    ];
    { const felt=Math.min(3,(S.mat.spore||0)+(has('ghood')?3:0));
      L.push({t:'Optional · Find the dwarves of Ironroot Hold (south-east cliffs)',s:'Past the Moor, where the mountain glows orange.',done:S.dw>=1,id:'dw1'});
      if(S.dw>=1){ L.push({t:`Optional · Take Glowcap felt from the goblins (${felt}/3)`,s:'The sunken Glimmerhollow, north of the castle. Follow the purple light.',done:felt>=3,id:'dw2'});
        L.push({t:'Optional · Sew a Glowcap Hood for Thane Gorrim',s:'At your machine, with 3 Glowcap felt.',done:has('ghood'),id:'dw3'});
        L.push({t:'Optional · Give the hood to Thane Gorrim',s:'Ironroot Hold. Dwarves who wear SDF forge for SDF.',done:S.dw>=2,id:'dw4'}); } }
    if(S.nightK>.5||S.riderSeen||S.riderDead) L.push({t:'Optional · The Hollow Rider haunts the Moor',s:'The Moor road, south of the High Street, only at night. It carries Mythic silk.',done:S.riderDead,id:'rider'});
    let cur=null; for(const g of L){ if(!g.done&&!cur&&g.id!=='rider'){ // hunting can wait if you already have enough to sew
        g.cur=true; cur=g; } }
    if(!cur){ const r=L.find(g=>(g.id==='rider'||g.id[0]==='d'&&g.id[1]==='w')&&!g.done); if(r) r.cur=true; }
    return L; },
  cur(){ return this.list().find(g=>g.cur); }
  // (no QUEST.at : there is no objective marker, design document 00.11)
};
// make the hunt step smarter : once you have a fur, the next thing is the machine
const _ql=QUEST.list.bind(QUEST);
QUEST.list=function(){ const L=_ql(); const hunt=L[0], mantle=L[1], hoodie=L[3];
  if(!hunt.done&&S.mat.fur>=1&&!mantle.done){ L.forEach(g=>g.cur=false); mantle.cur=true; }
  else if(!hunt.done&&mantle.done&&S.mossJoined&&S.mat.fur>=1&&!hoodie.done){ L.forEach(g=>g.cur=false); hoodie.cur=true; }
  return L; };
// ---------- damage
// no game over : he falls (a real death animation, PS2 style), the screen goes black, and he wakes up at his hut
function die(){ player.dead=true; humDie(player.g); msg('You fall.',2.4); setTimeout(()=>fade(true),900);
  setTimeout(()=>{ humRevive(player.g); spawnPlayer(); renderLife(); fade(false); msg('You wake up in your cave. Rags heal.',3); },2500); }
const LOOT=[];
function killCreature(c){ c.dead=true; c.state='dead'; c.t=0; if(c.kind!=='goblin') SFX.howl();
  if(c.kind==='hound'&&c.mother) killMother(c);
  else if(c.kind==='hound'){ c.g.userData.bite=false; const L=BAL.creatures.hound.loot.fur, n=L[0]+Math.floor(Math.random()*(L[1]-L[0]+1)); for(let i=0;i<n;i++) dropLoot(c.pos.clone().add(V3(i?RS(-1.2,1.2):0,0,i?RS(-1.2,1.2):0)),'fur'); c.respawn=c.escort?1e9:50; }   // 1 or 2 Gloomfur (7.1)
  else if(c.kind==='beast'){ c.respawn=c.bk==='brute'?120:60; c.K.drop.forEach((m,i)=>dropLoot(c.pos.clone().add(V3(i?RS(-1.6,1.6):0,0,i?RS(-1.6,1.6):0)),m));
    if(c.bk==='brute'){ burst(c.pos.clone().add(V3(0,1.5,0)),0x8aff4a,140,9,1.6); msg('The Bog Brute goes down. Its hide is thick as a door.',3); } }
  else if(c.kind==='goblin') killGoblin(c);
  else { S.riderDead=true; $('boss').classList.remove('on'); burst(c.pos.clone().add(V3(0,2,0)),0x5ad8ff,220,12,2); SFX.mythic(); msg('The Hollow Rider falls apart.',3); dropLoot(c.pos.clone(),'silk'); } }
// loot : a beam of light you walk into
function dropLoot(p,mat){ p.y=hAt(p.x,p.z); const r=FABRICS[mat].r, col=new THREE.Color(RARITY[r].hex);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.35,.6,14,10,1,true),new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(1.4),transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})); beam.position.set(p.x,p.y+7,p.z); scene.add(beam);
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.28,0),new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(2.5)})); gem.position.set(p.x,p.y+1,p.z); scene.add(gem);
  LOOT.push({p,mat,beam,gem,t:0}); burst(p.clone().add(V3(0,1,0)),RARITY[r].hex,60,6,1.2); }
function updateLoot(dt){ for(let i=LOOT.length-1;i>=0;i--){ const L=LOOT[i]; L.t+=dt; L.gem.rotation.y+=dt*2; L.gem.position.y=L.p.y+1+Math.sin(L.t*3)*.15; L.beam.material.opacity=.25+Math.sin(L.t*4)*.08;
  if(Math.random()<dt*14) GLOWP.spawn(L.p.x+RS(-.4,.4),L.p.y+.2,L.p.z+RS(-.4,.4),0,RS(1,3),0,1.2,.12,new THREE.Color(RARITY[FABRICS[L.mat].r].hex).multiplyScalar(2.5),1,0,0,1);
  if(dxz(player.pos,L.p)<1.6){ scene.remove(L.beam,L.gem); LOOT.splice(i,1); S.mat[L.mat]=(S.mat[L.mat]||0)+1; const f=FABRICS[L.mat]; toast(f.r,f.n,f.say||''); L.mat==='silk'?SFX.mythic():SFX.loot(); renderInv(); renderGoals(); } } }
// ---------- creature AI
const _v=V3();
function moveCreature(c,dx,dz,speed,dt,rad=.6){ const l=Math.hypot(dx,dz); if(l<1e-4) return; c.pos.x+=dx/l*speed*dt; c.pos.z+=dz/l*speed*dt; collide(c.pos,rad); if(c.kind==='hound'){ c.pos.x=clamp(c.pos.x,BLACKWOOD.x0+5,BLACKWOOD.x1-5); c.pos.z=clamp(c.pos.z,BLACKWOOD.z0+5,BLACKWOOD.z1-5); } c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); }
function updateHound(c,dt,t){
  if((c.mother||c.escort)&&!PACK.out){ c.g.visible=false; return; }   // the Pack Mother and her pack only come out some nights (13b_blackwood.js)
  const g=c.g, u=g.userData, PM=c.mother?BAL.creatures.packmother:null; c.t-=dt; c.cd-=dt;
  if(c.dead){ c.respawn-=dt; g.rotation.z=lerp(g.rotation.z,1.45,Math.min(1,dt*6)); if(c.respawn<46&&g.visible){ if(Math.random()<dt*20) dissolve(c.pos.clone(),0x8a5aff,4); g.position.y-=dt*.4; if(c.respawn<42) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>40){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false}); c.pos.set(c.home.x,0,c.home.z); g.rotation.z=0; g.visible=true; } g.position.x=c.pos.x; g.position.z=c.pos.z; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&d<(PM?28:18)&&GAME.state==='play'&&!cam.cine;
  if(c.state==='hurt'){ c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,.6); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ u.bite=true; u.body.position.y-=c.atk==='bite'?.08:.2; if(PM&&c.atk==='charge') moveCreature(c,-dx,-dz,2.5,dt,1.2);   // the Pack Mother backs off before her charge (10.11)
    if(c.t<=0){ if(c.atk==='bite'){ const H=PM?PM.moves:MOVE('hound'), fr=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.3; if(d<H.bite_reach_m&&fr) hurtPlayer(PM?PM.attacks.bite:BAL.creatures.hound.attacks.bite,c.pos,PM?PM.minimum.bite:0); SFX.growl(); c.state='recover'; c.t=PM?.7:.45; u.bite=false; c.cd=PM?1.4:1; }   // the bite : the base hit (10.11)
      else { c.state='lunge'; c.t=PM?(c.atk==='charge'?.6:.4):.3; c.bit=false; c.ldir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } } }   // the leap : he crouches 0.5 s before
  else if(c.state==='lunge'){ const lv=PM?15:12; moveCreature(c,c.ldir.x,c.ldir.z,lv,dt,PM?1.2:.6); speed=lv; if(!c.bit&&d<(PM?3.4:1.7)){ c.bit=true; hurtPlayer(PM?PM.attacks[c.atk]:HOUND_LEAP(),c.pos,PM?PM.minimum[c.atk]:0); } if(c.t<=0){ c.state='recover'; c.t=PM?.9:.55; u.bite=false; c.cd=PM?1.8:1.2; } }
  else if(c.state==='recover'){ if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<14)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; SFX.growl(); } const far=PM&&c.cd<=0&&d>6&&d<14;   // the Pack Mother charges from afar
    if(d>(PM?4.2:2.4)&&!far){ moveCreature(c,dx,dz,PM?7.5:6.6,dt,PM?1.2:.6); speed=PM?7.5:6.6; } else { c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); if(c.cd<=0){
      if(PM){ const M=PM.moves, r=Math.random(); c.atk=far?'charge':r<M.share[0]?'bite':r<M.share[0]+M.share[1]?'charge':'throat'; c.state='wind'; c.t=M[c.atk+'_wind_s']; if(c.atk!=='bite') SFX.growl(); }
      else { const H=MOVE('hound'); c.atk=Math.random()<H.bite_share?'bite':'leap'; c.state='wind'; c.t=c.atk==='bite'?H.bite_wind_s:H.leap_wind_s; } } } }
  else { c.state='wander'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-14,14),0,c.home.z+RS(-14,14)); c.t=RS(3,7); } const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1){ moveCreature(c,tx,tz,1.8,dt); speed=1.8; } }
  const pr=PM?2.6:1.3; if(d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animQuad(g,speed,dt,t); }
function updateBeast(c,dt,t){ const g=c.g, u=g.userData, K=c.K, brute=c.bk==='brute'; c.t-=dt; c.cd-=dt;
  if(c.dead){ c.respawn-=dt; g.rotation.z=lerp(g.rotation.z,1.5,Math.min(1,dt*5)); u.pose='idle';
    if(c.respawn<56&&g.visible){ if(Math.random()<dt*20) dissolve(c.pos.clone().add(V3(0,.6,0)),brute?0x8aff4a:0xff6a2a,4); g.position.y-=dt*.4; if(c.respawn<52) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>45){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false,staggerAcc:0,poise:0,down:false,offBal:false}); c.pos.set(c.home.x,0,c.home.z); c.pos.y=hAt(c.pos.x,c.pos.z); g.rotation.z=0; g.visible=true; }
    g.position.x=c.pos.x; g.position.z=c.pos.z; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&d<K.sight&&GAME.state==='play'&&!cam.cine&&dxz(player.pos,c.home)<K.leash;
  if(c.state==='hurt'){ u.pose=c.down?'down':'idle'; c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,K.rad); if(c.t<=0){ c.state='chase'; c.down=false; } }   // c.down : off balance, bent over for 2 s (poise, 10.9.6)
  else if(c.state==='throw'){ u.pose='wind'; c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); if(c.t<=0){ brute?stoneThrow(c):emberThrow(c); u.pose='strike'; c.state='recover'; c.t=brute?.8:.5; c.cd=K.cd; } }   // a thrown ember or stone, announced by the wind-up pose
  else if(c.state==='wind'){ u.pose='wind'; c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*(brute?2.5:8)); if(c.t<=0){ c.state='strike'; c.t=K.strike; c.hit=false; u.pose='strike'; brute?SFX.growl():SFX.slash(); } }
  else if(c.state==='strike'){ u.pose='strike'; if(!brute) moveCreature(c,Math.sin(c.h),Math.cos(c.h),6,dt,K.rad);
    if(!c.hit&&c.t<K.strike*.55){ c.hit=true; const fx=Math.sin(c.h), fz=Math.cos(c.h), front=(dx*fx+dz*fz)/(d||1)>.3;
      // the Brute slams the ground : you roll through it (i-frames) or you jump over the shockwave (design document, Bog Brute)
      const slam=brute&&c.atk!=='punch', dmg=brute&&!slam?BAL.creatures.brute.attacks.punch:K.dmg;   // the Brute : the ground slam (jump or roll) or the plain punch (roll only)
      if(d<K.reach&&front&&!(slam&&player.hop>.5)){ if(hurtPlayer(dmg,c.pos)&&brute&&d>.1){ player.pos.x+=dx/d*1.8; player.pos.z+=dz/d*1.8; } }
      if(slam){ const p=c.pos.clone().add(V3(fx*2.5,.15,fz*2.5)); p.y=hAt(p.x,p.z)+.15; SHAKE=Math.max(SHAKE,dxz(player.pos,p)<14?1:.3);
        for(let i=0;i<26;i++) SMOKEP.spawn(p.x+RS(-.6,.6),p.y,p.z+RS(-.6,.6),RS(-3.5,3.5),RS(.5,2.5),RS(-3.5,3.5),.9+Math.random()*.7,1,new THREE.Color(0x4a3a2a),.85,3,1.4,.9); sparks(p,16,0xffa040,5); } }
    if(c.t<=0){ c.state='recover'; c.t=brute?.95:.45; c.cd=K.cd+RS(0,.7); u.pose='idle'; } }
  else if(c.state==='recover'){ u.pose='idle'; if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<K.sight*.8)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; SFX.growl(); if(brute&&!S.bruteSeen){ S.bruteSeen=true; msg('Something huge wakes up in the ruins.',3); } }
    u.pose='idle'; const R=brute?MOVE('brute').stone:MOVE('imp').ember; c.rcd=(c.rcd||0)-dt;
    if(c.cd<=0&&c.rcd<=0&&d>R.range_m[0]&&d<R.range_m[1]){ c.state='throw'; c.t=R.wind_s; c.rcd=R.cooldown_s+RS(0,1.5); }
    else if(d>K.reach*.75){ moveCreature(c,dx,dz,K.chase,dt,K.rad); speed=K.chase; } else { c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*6); if(c.cd<=0){ c.atk=brute&&Math.random()>=MOVE('brute').slam_share?'punch':'slam'; c.state='wind'; c.t=c.atk==='punch'?MOVE('brute').punch_wind_s:K.wind; } } }
  else { c.state='wander'; u.pose='idle'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-10,10),0,c.home.z+RS(-10,10)); c.t=RS(4,9); }
    const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1&&c.t<6){ moveCreature(c,tx,tz,K.walk,dt,K.rad); speed=K.walk; } }
  const pr=K.rad+.5; if(d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animBeast(g,speed,dt,t); }
// The Rider's blow is announced (design document 10.9.7 : never less than 0.4 s) : the blade goes up, it rings and glints, and it can only land warn_min_s + hit_delay_s later.
// Everything runs on the game clock, so a hit-stop or a frozen game delays the blow too.
const RIDER_K=DATA.combat.rider;
function updateRider(c,dt,t){
  const want=(S.nightK>.55&&!c.dead)?1:0; c.vis=lerp(c.vis,want,Math.min(1,dt*.8)); c.g.visible=c.vis>.02||c.dead&&c.t<3;
  for(const m of GHOSTS) m.uniforms.k.value=c.dead?Math.max(0,1-c.t):c.vis;
  if(c.dead){ c.t+=dt; c.sk.rotation.z=Math.min(1.5,c.t*2); c.sk.position.y=Math.max(-1,.75-c.t*1.2); if(c.t>3) c.g.visible=false; return; }
  if(c.vis<.05){ c.tele=c.hitT=null; return; }
  if(c.hitT!=null){ c.hitT-=dt; if(c.hitT<=0){ c.hitT=c.tele=null; if(dxz(c.pos,player.pos)<RIDER_K.hit_reach_m) hurtPlayer(RIDER_K.damage,c.pos,RIDER_K.min); } }
  if(!S.riderSeen&&c.vis>.5){ S.riderSeen=true; msg('A cold wind crosses the Moor…',3); renderGoals(); }
  c.t-=dt; c.cd-=dt; const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); const su=c.sk.userData;
  const engaged=!player.dead&&d<30&&GAME.state==='play'&&!cam.cine; let target=null, sp=5.5;
  if(c.state==='rear'){ const RD=RIDER_K.rear_s; sp=0; c.horse.userData.body.rotation.x=-.55*Math.sin(Math.min(1,(RD-c.t)/RD)*Math.PI); if(c.t<=0){ c.state='charge'; c.horse.userData.body.rotation.x=0; } }
  else if(engaged){ if(!c.seen){ c.seen=true; SFX.shriek(); } $('boss').classList.add('on'); c.cryT=(c.cryT??3)-dt; if(c.cryT<=0&&d<20){ c.cryT=MOVE('rider').cry.every_s; riderCry(c); }
    if(c.state==='pass'){ sp=12; target=c.passTo; if(c.t<=0||dxz(c.pos,c.passTo)<2){ c.state='charge'; } }
    else { c.state='charge'; sp=12.5; target=player.pos;
      if(c.tele==null&&!c.slashed&&d<RIDER_K.warn_at_m){ c.tele=0; beep(1500,.3,'sine',.05); beep(2250,.36,'sine',.03,.04); }   // the warning
      else if(c.tele!=null&&c.hitT==null){ c.tele+=dt; if(d>RIDER_K.warn_at_m+5) c.tele=null; }
      if(c.tele!=null&&c.hitT==null&&c.tele>=RIDER_K.warn_min_s&&d<RIDER_K.slash_at_m&&!c.slashed){ c.slashed=true; su.swingT=su.swingD=.34; SFX.slash(); c.hitT=RIDER_K.hit_delay_s;
        c.state='pass'; c.t=1.3; c.passTo=V3(c.pos.x+dx/(d||1)*16,0,c.pos.z+dz/(d||1)*16); } if(d>6) c.slashed=false; } }
  else { $('boss').classList.toggle('on',false); c.state='patrol'; if(c.hitT==null) c.tele=null; const P=riderPath(); let wp=P[c.wp]; if(dxz(c.pos,wp)<2.5){ c.wp=(c.wp+3)%P.length; wp=P[c.wp]; } target=wp; sp=5.5; }
  if(target){ const tx=target.x-c.pos.x, tz=target.z-c.pos.z; c.h+=angDiff(Math.atan2(tx,tz),c.h)*Math.min(1,dt*(c.state==='pass'?1.2:3)); }
  c.speed=lerp(c.speed,sp,Math.min(1,dt*2)); c.pos.x+=Math.sin(c.h)*c.speed*dt; c.pos.z+=Math.cos(c.h)*c.speed*dt; collide(c.pos,1.0);
  c.pos.x=clamp(c.pos.x,0,185); c.pos.z=clamp(c.pos.z,-125,10);
  c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.rotation.y=c.h; animQuad(c.horse,c.speed,dt,t);
  const arm=su.arms[1].rotation;
  if(su.swingT>0){ su.swingT-=dt; const p=Math.min(1,(1-su.swingT/su.swingD)*1.5); arm.x=-2.9+3.1*p*p; arm.z=.5-1.1*p; }   // the chop : the blade was already up
  else if(c.tele!=null){ const k=Math.min(1,dt*16); arm.x=lerp(arm.x,-2.9,k); arm.z=lerp(arm.z,.5,k);   // blade raised, cold light on it
    if(Math.random()<dt*70) GLOWP.spawn(c.pos.x+RS(-.5,.5),c.pos.y+RS(3.1,4.1),c.pos.z+RS(-.5,.5),RS(-.4,.4),RS(.1,.8),RS(-.4,.4),RS(.25,.45),RS(.1,.2),COL(0xcfeaff).multiplyScalar(2.6),1,0,0,1); }
  else { const k=Math.min(1,dt*9); arm.x=lerp(arm.x,-.9,k); arm.z=lerp(arm.z,.25,k); }
  if(su.cloak) su.cloak.rotation.x=.3+c.speed*.06+Math.sin(t*5)*.05;
  if(Math.random()<dt*30*c.vis) GLOWP.spawn(c.pos.x+RS(-.6,.6),c.pos.y+RS(.5,2.4),c.pos.z+RS(-.6,.6),RS(-.3,.3),RS(.2,1),RS(-.3,.3),RS(.6,1.2),RS(.15,.3),COL(0x3ab8ff).multiplyScalar(1.6),.8,-.2,.2,.97);
  $('boss').querySelector('i').style.width=Math.max(0,c.hp/c.max*100)+'%'; }
// ---------- villagers + followers
function updateFolk(v,dt,t){ const g=v.g; let speed=0;
  if(S.finale&&v.joined&&v.slot){ const tx=v.slot.x-v.pos.x, tz=v.slot.z-v.pos.z, d=Math.hypot(tx,tz); if(d>.4){ speed=Math.min(3.2,d*2); v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*6); } else v.h+=angDiff(Math.atan2(POLE.x-v.pos.x,POLE.z-v.pos.z),v.h)*Math.min(1,dt*3); }
  else if(v.follower){ const i=S.followers.indexOf(v); const back=2.2+Math.floor(i/2)*1.6, side=(i%2?1:-1)*1.2; const fx=Math.sin(player.h), fz=Math.cos(player.h);
    const ref=player.pos; const tx=ref.x-fx*back+fz*side-v.pos.x, tz=ref.z-fz*back-fx*side-v.pos.z, d=Math.hypot(tx,tz);
    if(d>.6){ speed=Math.min(d>8?8.5:player.speed>5?7.5:4.6,d*2.2); v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*7); }
    if(d>40){ v.pos.set(ref.x-fx*3+RS(-1,1),0,ref.z-fz*3+RS(-1,1)); } }
  else { v.idle-=dt; if(UI.dlg&&UI.dlg.v===v){ v.h+=angDiff(Math.atan2(player.pos.x-v.pos.x,player.pos.z-v.pos.z),v.h)*Math.min(1,dt*5); }
    else if(v.idle<=0){ if(!v.tgt){ for(let k=0;k<6;k++){ const x=v.home.x+RS(-10,10), z=v.home.z+RS(-10,10); if(hAt(x,z)>1.4&&!solidAt(x,z,.5)){ v.tgt=V3(x,0,z); break; } } v.stuck=0; if(!v.tgt) v.idle=RS(1,3); }
      if(v.tgt){ const tx=v.tgt.x-v.pos.x, tz=v.tgt.z-v.pos.z, d=Math.hypot(tx,tz); if(d<.5){ v.tgt=null; v.idle=RS(2,7); } else { speed=1.35; const ox=v.pos.x, oz=v.pos.z; v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*5);
          collide(v.pos,.35); if(Math.hypot(v.pos.x-ox,v.pos.z-oz)<speed*dt*.3){ v.stuck+=dt; if(v.stuck>1){ v.tgt=null; v.idle=RS(.5,2); } } } } } }
  if(v.follower||S.finale) collide(v.pos,.35);
  const pd=dxz(v.pos,player.pos); if(pd<.75&&pd>0){ v.pos.x+=(v.pos.x-player.pos.x)/pd*(.75-pd); v.pos.z+=(v.pos.z-player.pos.z)/pd*(.75-pd); }
  v.pos.y=hAt(v.pos.x,v.pos.z); g.position.copy(v.pos); g.rotation.y=v.h; v.speed=speed; const cd=dxz(v.pos,camera.position); farFolk(g,cd); const lod=cd>24&&!cam.cine; setLOD(g,lod); if(!lod||g.userData.hum) animFolk(g,speed,dt,t); else if(g.userData.far) g.userData.far.position.y=Math.abs(Math.sin(t*7+g.userData.phase))*.05*Math.min(1,speed); }
// far people : no shadow past 28 m, hidden past 110 m (the fog eats them anyway)
function farFolk(g,d){ const u=g.userData; g.visible=d<90; const sh=d<28; if(u.sh!==sh){ u.sh=sh; g.traverse(o=>{ if(o.isMesh) o.castShadow=sh; }); } }
const PITCH_NO=['Nice rags. Everyone in the Low wears rags.','You want me to follow… a man in burlap shorts?','Come back wearing something worth following.','The King says new things are dangerous. Go away.'];
const PITCH_YES=['That fur… it\'s warm. Where do I sign?','Nobody wears that. That\'s why I want it.','SDF? Never heard of it. Perfect.','My whole life in grey wool. Take me with you.','Is it true you hunted it yourself?'];
function pitch(v){ if(v.joined){ say(v.name,[pickS(['For SDF.','Where we going, boss?','The square. I know.'])]); return; }
  if(v.cls==='rich'){ say(v.name,['The High Street does not follow. The High Street is followed.','(Maybe when SDF owns the square.)']); return; }
  if(!S.wear){ say(v.name,[pick(PITCH_NO)]); return; }
  say(v.name,[pick(PITCH_YES),'<i>'+v.name+' joins SDF.</i>'],()=>{ v.joined=true; const tq=newPiece('tuque',['flannel'],2,'Cult Tuque'); PIECE_NO--; buildHat(v.g.userData.hat,'tuque',null,tq,v.g.userData); dropImpostor(v.g);
    if(S.followers.length<5){ v.follower=true; S.followers.push(v); } SFX.good(); burst(v.pos.clone().add(V3(0,1.9,0)),0xefe9df,40,4,1); renderLife(); renderGoals();
    if(S.followers.length===5) msg('Five members. Take them to the square.',3.2); }); UI.dlg.v=v; }
// ---------- sewing at your machine (it opens from the machine in your cave, 04e_cave.js)
function openSew(){ UI.sewOpen=true; $('sew').classList.add('on'); renderSew(); }
function closeSew(){ UI.sewOpen=false; $('sew').classList.remove('on'); }
function canSew(r){ return Object.entries(r.need).every(([k,n])=>(S.mat[k]||0)>=n); }
function renderSew(){ $('rec').innerHTML=RECIPES.map((r,i)=>{ if(!recipeOpen(r)) return ''; const ok=canSew(r)&&!(r.consumable&&(S.bandages||0)>=BAL.bandage.max), made=!r.consumable&&S.pieces.some(p=>p.id===r.id); return `<div class="rc ${ok&&!made?'':'no'}" data-i="${i}"><kbd class="k">${i+1}</kbd><div class="r" style="color:${RARITY[r.r].c}">${RARITY[r.r].n.toUpperCase()}</div><div class="t">${r.n}</div><div class="d">${r.d}</div><div class="need">${made?'SEWN':Object.entries(r.need).map(([k,n])=>`${FABRICS[k].n} ×${n} <span style="opacity:.6">(you have ${S.mat[k]||0})</span>`).join(' · ')}</div></div>`; }).join('');
  $('rec').querySelectorAll('.rc').forEach(el=>el.onclick=()=>sew(+el.dataset.i)); }
function sew(i){ const r=RECIPES[i]; if(r&&r.consumable){ sewBandages(r); return; } if(!r||!recipeOpen(r)||!canSew(r)||S.pieces.some(p=>p.id===r.id)){ SFX.blip(); return; } for(const [k,n] of Object.entries(r.need)) S.mat[k]-=n; closeSew();
  fade(true); let n=0; const iv=setInterval(()=>{ SFX.sew(); if(++n>14) clearInterval(iv); },90);
  setTimeout(()=>{ const p=newPiece(r.pat,r.fab,r.r,r.n); p.id=r.id; S.pieces.push(p); fade(false); toast(r.r,`<span class="no">SDF N°${String(p.no).padStart(3,'0')}</span>${r.n}`,r.id==='ghood'?'Made for a Thane. Ironroot will know the name.':r.forCreature?'Sacred. Made for something that is not a person.':'Unique. Numbered. Yours.'); SFX.loot();
    if(!r.forCreature&&!r.gift){ wearPiece(player.g,p); S.wear=p; wearStats(p); if(!LOOK.on) player.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); }
    renderInv(); renderGoals(); },1500); }
// ---------- Old Moss
function talkMoss(){ const mantle=S.pieces.find(p=>p.id==='mantle'&&!p.given);
  if(S.mossJoined){ say('Old Moss',[pickS(['The square, little sewer. I will be there.','Warm. Warmer than moss.','Your King never gave me anything. Not once.'])]); return; }
  if(!mantle){ say('Old Moss',['Hhhmmm. A small one, in rags.','Three hundred winters I have sat by this fire. Nobody ever made me a thing to wear.','Bring me something sacred, and I will walk where you walk.']); return; }
  document.body.classList.add('cine'); const mp=MOSS_G.position; { const ry=MOSS_G.rotation.y, c=Math.cos(ry), sn=Math.sin(ry), L=V3(mp.x,mp.y+2.4,mp.z); const at=(f,side,h)=>V3(mp.x+sn*f+c*side,mp.y+h,mp.z+c*f-sn*side); cine(at(6.5,-2.4,3),L,1.6); }
  say('Old Moss',['…','You made this. For me.','<i>You put the Sacred Mantle on Old Moss.</i>'],()=>{ mantle.given=true; mossMantle(MOSS_G); MOSS_G.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); mossStand=.001; SFX.growl(); setTimeout(()=>{ SFX.howl(); burst(mp.clone().add(V3(0,3,0)),0xa55cff,160,8,1.8); cine(V3(mp.x+Math.sin(MOSS_G.rotation.y)*10,mp.y+5,mp.z+Math.cos(MOSS_G.rotation.y)*10),V3(mp.x,mp.y+3.4,mp.z),2); },600);
    setTimeout(()=>say('Old Moss',['I wear SDF now.','The little ones in town will see. Go. Bring them to the square — I will be there when you raise your banner.'],()=>{ S.mossJoined=true; endCine(); toast(4,'Old Moss joined SDF','Your first sacred member.'); SFX.fanfare(); renderInv(); renderGoals(); }),2800); }); }
// ---------- the finale
function raiseBanner(){ S.finale=true; document.body.classList.add('cine'); closeSew(); renderGoals();
  // Old Moss walks out of the woods (well… appears) next to the pole; followers stand around
  const mx=POLE.x-4.5, mz=POLE.z-3.5; MOSS_G.position.set(mx,hAt(mx,mz),mz); MOSS_G.rotation.y=Math.atan2(POLE.x-mx,POLE.z-mz); sitMoss(MOSS_G,0);
  S.followers.forEach((v,i)=>{ const a=-1.2+i/(S.followers.length-1||1)*2.4+Math.PI; v.slot=V3(POLE.x+Math.sin(a)*6,0,POLE.z+Math.cos(a)*6); });
  FOLK.filter(v=>v.joined&&!v.follower).forEach((v,i)=>{ const a=-1.6+i*.5; v.slot=V3(POLE.x+Math.sin(a)*9,0,POLE.z+Math.cos(a)*9); });
  // everyone who joined steps out of the crowd, a few metres from their spot
  FOLK.filter(v=>v.slot).forEach(v=>{ const a=Math.atan2(v.slot.x-POLE.x,v.slot.z-POLE.z); v.pos.set(v.slot.x+Math.sin(a)*4+RS(-1,1),0,v.slot.z+Math.cos(a)*4+RS(-1,1)); v.pos.y=hAt(v.pos.x,v.pos.z); });
  player.pos.set(POLE.x+2,0,POLE.z+2.2); player.h=Math.atan2(POLE.x-player.pos.x,POLE.z-player.pos.z);
  S.nightTarget=1; const P=POLE;
  { const L=V3(P.x,P.y+4.5,P.z); cine(clearShot(L,[V3(P.x+3,P.y+5,P.z+15),V3(P.x-3,P.y+5,P.z+15),V3(P.x+10,P.y+6,P.z+8),V3(P.x-10,P.y+6,P.z+8),V3(P.x+2,P.y+5,P.z-14),V3(P.x,P.y+14,P.z+10)]),L,2.2); }
  const fl=POLE_FLAG; let k=0; const down=setInterval(()=>{ k+=.04; fl.position.y=P.y+7.4-k*5.4; if(k>=1){ clearInterval(down); fl.material.map=bannerTex(true).map; fl.material.needsUpdate=true; SFX.good();
    let u=0; const up=setInterval(()=>{ u+=.02; fl.position.y=P.y+2+u*5.4; if(u>=1){ clearInterval(up); finaleBurst(); } },30); } },30);
  SFX.engine(); }
function finaleBurst(){ const P=POLE; SFX.fanfare(); msg('<span style="font-size:40px;letter-spacing:.3em">SDF</span>',3);
  BANNERS.forEach(b=>{ b.material.map=bannerTex(true).map; b.material.needsUpdate=true; });
  const ns=sign('SDF KINGDOM',3.2,.9,{bg:'#1e1c1a',fg:'#efe9df',font:'Tinos,"Times New Roman",serif',stretch:1.2}); for(const m of[TOWN_SIGN,TOWN_SIGN.userData.back]){ m.material=ns.material; }
  let n=0; const fw=setInterval(()=>{ const c=pickS([0xff4a4a,0xffcf5a,0x5ad8ff,0xa55cff,0xefe9df,0x4fff8a]); burst(V3(P.x+RS(-22,22),P.y+RS(16,26),P.z+RS(-34,-8)),c,220,RS(9,14),2.2); beep(RS(200,500),.4,'sine',.03,0,.3); noiseBurst(.3,.08,300,.15); if(++n>26) clearInterval(fw); },320);
  setTimeout(()=>{ const L=V3(P.x,P.y+9,P.z-20); cine(clearShot(L,[V3(P.x+4,P.y+2.6,P.z+14),V3(P.x-4,P.y+2.6,P.z+14),V3(P.x+2,P.y+3.5,P.z+9),V3(P.x,P.y+8,P.z+8)]),L,3); },2600);
  setTimeout(()=>cine(V3(P.x+4,P.y+34,P.z+30),V3(CASTLE.x,50,CASTLE.z+20),4.5),6200);
  setTimeout(()=>{ $('endtxt').innerHTML=`Dunmere is <b>SDF Kingdom</b> now. ${S.followers.length} members, Old Moss, and a banner nobody can take down.<br><br>Up the hill, behind the blue gate, the King has heard your name.<br><i>— end of the mini demo —</i>`; $('end').classList.add('on'); },11500); }
// ---------- interaction (E)
function interactions(){ const L=[]; const near=(p,r)=>dxz(p,player.pos)<r;
  if(near(MOSS_G.position,4.6)&&!S.finale) L.push({d:dxz(MOSS_G.position,player.pos)-1.5,label:S.pieces.some(p=>p.id==='mantle'&&!p.given)?'Offer the Sacred Mantle':'Talk to Old Moss',act:talkMoss});
  if(near(POLE,3.2)&&!S.finale) L.push({d:dxz(POLE,player.pos),label:S.mossJoined&&S.followers.length>=5?'Raise the SDF banner':'The old banner',act:()=>S.mossJoined&&S.followers.length>=5?raiseBanner():say('',[`<i>(Not yet. ${S.mossJoined?'':'Old Moss is not with you. '}${S.followers.length<5?`You need ${5-S.followers.length} more ${5-S.followers.length===1?'member':'members'}.`:''})</i>`])});
  for(const g of GUARDS) if(near(g.position,2.6)) L.push({d:dxz(g.position,player.pos),label:'Talk to the guard',act:()=>say('Gate guard',S.finale?['…The King has heard of you, rag-sewer.','He will send for you. Pray he doesn\'t.']:['The King of Dunmere receives no one.','Least of all a rag-sewer in burlap. Move along.'])});
  for(const v of FOLK) if(!v.follower&&near(v.pos,2.1)) L.push({d:dxz(v.pos,player.pos),label:v.joined?`Talk to ${v.name}`:`Talk to ${v.name}`,act:()=>pitch(v)});
  for(const o of INTERACT) if(!o.off&&(!o.when||o.when())&&near(o.pos,o.r)) L.push({d:dxz(o.pos,player.pos),label:o.label(),act:o.act});
  L.sort((a,b)=>a.d-b.d); return L; }
let CUR_I=null;

// ----- 08b_mythic_game.js
// ===================== 08b MYTHIC GAME : the goblins of the Glimmerhollow (grunts, spears, shamans who throw orbs, the boss),
// the dwarves of Ironroot Hold (Thane Gorrim, a smith, guards, miners), the Glowcap Hood quest, rune knuckles, zone moods
S.dw=0; S.knuckles=false;
// ---------- goblins : the human rig, shrunk, hunched, a big head, green skin, long ears, glowing eyes
const GEYE=eyeMat(0xffc020,4), GTUSK=MC(0xd8cca8);
const GOB_K={grunt:{hp:60,chase:5.3,walk:1.5,reach:2.1,wind:.32,strike:.22,dmg:8,cd:1.1,sight:17,rad:.4,leash:42,drop:1},
  spear:{hp:55,chase:5,walk:1.4,reach:2.8,wind:.42,strike:.24,dmg:10,cd:1.4,sight:18,rad:.4,leash:42,drop:1},
  shaman:{hp:48,chase:3.6,walk:1.2,reach:0,wind:.55,strike:.3,dmg:9,cd:2.6,sight:22,rad:.4,leash:46,keep:9,drop:1},
  guard:{hp:200,chase:4.6,walk:1.2,reach:2.4,wind:.55,strike:.26,dmg:59,cd:1.6,sight:15,rad:.5,leash:14,drop:1},   // the Pocket Guards : they never leave the camp (7.1)
  boss:{hp:230,chase:4.3,walk:1.3,reach:2.8,wind:.55,strike:.28,dmg:18,cd:1.6,sight:20,rad:.62,leash:36,poise:60,drop:2}};
function goblinLook(kind){ const boss=kind==='boss', guard=kind==='guard';
  return {skin:pickS([0x5a7a3a,0x6a8a40,0x4a6a38,0x7a8a4a,0x5a6a30]),hair:0x141210,hairStyle:boss?'bald':pickS(['bald','bald','long','messy']),beard:null,eye:'#c8a020',
    hgt:boss?.84:guard?.78:RS(.58,.66),build:boss||guard?'big':'thin',headS:boss?1.22:guard?1.26:1.38,top:'bare',bottom:'rags',botC:pickS([0x3a2a1a,0x2a2018,0x4a3020]),feet:'bare',dirt:2,cls:'poor',
    scar:rnd()<.35?1:0,age:rnd()<.3?2:1,hunch:boss?.2:guard?.24:.36,mortal:true,wide:boss?1.15:guard?1.12:1,cloak:boss?0x3a2a1c:undefined}; }
function makeGoblin(kind){ const o=goblinLook(kind), g=makeHuman(o), u=g.userData; const sk=new THREE.MeshLambertMaterial({color:new THREE.Color(o.skin).multiplyScalar(.62),flatShading:true});
  for(const s of[-1,1]){ const e=part(G('gear',()=>{ const c=new THREE.ConeGeometry(.034,.21,4); c.translate(0,.105,0); c.scale(1,1,.4); return c; }),sk,s*.084,.012,-.012,u.head); e.rotation.set(-.4,0,-s*1.22);
    part(G('geye',()=>new THREE.SphereGeometry(.015,5,4)),GEYE,s*.034,.008,.072,u.head,false); part(G('gtusk',()=>new THREE.ConeGeometry(.008,.035,4)),GTUSK,s*.022,-.072,.086,u.head,false); }
  part(G('gnose',()=>{ const c=new THREE.ConeGeometry(.02,.085,5); c.translate(0,.042,0); return c; }),sk,0,-.012,.096,u.head).rotation.x=1.25;
  if(kind==='boss') for(let i=0;i<7;i++){ const a=i/7*6.28; part(G('gcrown',()=>new THREE.ConeGeometry(.018,.09,4)),GTUSK,Math.sin(a)*.085,.1,Math.cos(a)*.09,u.head).rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3); }
  if(kind==='guard'){ const pot=part(G('gpot',()=>new THREE.CylinderGeometry(.13,.12,.11,8)),0x6a6c70,0,.1,0,u.head); part(G('gpoth',()=>new THREE.BoxGeometry(.04,.025,.12)),0x2a2a2c,.15,.02,0,pot);   // a cooking-pot helmet
    const sh=part(G('gshield',()=>new THREE.CylinderGeometry(.24,.24,.03,10)),0x7a7c80,0,0,.06,u.hands[0]); sh.rotation.x=Math.PI/2; }   // a sheet-metal shield
  const w=kind==='spear'?makeSpear():kind==='shaman'?makeStaff():kind==='guard'?makeAxe():makeClub(); w.rotation.x=Math.PI/2; w.position.set(0,-.07,kind==='spear'?-.35:.01); if(kind==='boss') w.scale.setScalar(1.4); u.hands[1].add(w);
  if(kind==='shaman'){ u.staff=w; u.guard=true; } else u.hold=true;
  g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); return g; }
function spawnGoblin(kind,x,z){ const K=GOB_K[kind], g=makeGoblin(kind); scene.add(g);
  const c={kind:'goblin',gk:kind,K,g,home:V3(x,0,z),pos:V3(x+RS(-2,2),0,z+RS(-2,2)),hp:K.hp,max:K.hp,state:'wander',t:RS(0,3),cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),staggerAcc:0};
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); CREATURES.push(c); return c; }
if(HUM_OK){
  spawnGoblin('boss',GCAMP.x+3,GCAMP.z+3); spawnGoblin('grunt',GCAMP.x-4,GCAMP.z+5); spawnGoblin('grunt',GCAMP.x+6,GCAMP.z-2); spawnGoblin('shaman',GCAMP.x-6,GCAMP.z-6); spawnGoblin('spear',GCAMP.x+2,GCAMP.z+8);
  spawnGoblin('shaman',HEART.x+4,HEART.z+9); spawnGoblin('spear',HEART.x-9,HEART.z+3); spawnGoblin('grunt',HEART.x+9,HEART.z-2);
  spawnGoblin('grunt',GCAMP.x+16,GCAMP.z+30); spawnGoblin('spear',GCAMP.x+9,GCAMP.z+24); spawnGoblin('grunt',GCAMP.x+21,GCAMP.z+20);   // the camp's lookouts, toward the brook (step 4 : the camp is in Blackwood)
}
function gobYell(c){ if(dxz(c.pos,player.pos)>30) return; const f=c.gk==='boss'?180:RS(520,760); beep(f,.12,'square',.03,0,1.5); beep(f*1.3,.1,'square',.02,.1,.7); }
function updateGoblin(c,dt,t){ const g=c.g, u=g.userData, K=c.K; c.t-=dt; c.cd-=dt; const camD=dxz(c.pos,camera.position); u.lod=camD>30&&!cam.cine;
  if(c.dead){ c.respawn-=dt; if(g.visible){ if(camD<110) animHuman(g,0,dt,t); if(c.respawn<64){ if(Math.random()<dt*14) dissolve(c.pos.clone().add(V3(0,.4,0)),0x9a5aff,3); if(c.respawn<61) g.visible=false; } }
    if(c.respawn<=0&&dxz(player.pos,c.home)>45){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false,staggerAcc:0}); c.pos.set(c.home.x,0,c.home.z); c.pos.y=hAt(c.pos.x,c.pos.z); humRevive(g); g.visible=true; }
    g.position.copy(c.pos); return; }
  g.visible=camD<110; if(camD>120) return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&d<K.sight&&GAME.state==='play'&&!cam.cine&&dxz(player.pos,c.home)<K.leash;
  const face=()=>{ c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); };
  if(c.state==='hurt'){ c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,K.rad); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ face(); if(c.t<=0){ c.state='strike'; c.t=K.strike; c.hit=false; if(c.gk==='shaman') castOrb(c); } }
  else if(c.state==='strike'){ if(c.gk==='grunt'||c.gk==='spear') moveCreature(c,Math.sin(c.h),Math.cos(c.h),4.5,dt,K.rad);
    if(!c.hit&&c.gk!=='shaman'&&c.t<K.strike*.5){ c.hit=true; const fx=Math.sin(c.h), fz=Math.cos(c.h), front=(dx*fx+dz*fz)/(d||1)>.3; if(d<K.reach&&front&&!player.iframe){ if(!(c.gk==='grunt'&&Math.random()<MOVE('grunt').steal_chance&&goblinSteal(c))){ const bash=c.atk==='shield'; if(hurtPlayer(bash?BAL.creatures.guard.attacks.shield:K.dmg,c.pos,K.min)&&bash&&d>.1){ const P=MOVE('guard').shield_push_m; player.pos.x+=dx/d*P; player.pos.z+=dz/d*P; } } }   // the guard's shield pushes you back (10.11)
      if(c.gk==='boss'){ const p=c.pos.clone().add(V3(fx*1.6,.15,fz*1.6)); p.y=hAt(p.x,p.z)+.15; SHAKE=Math.max(SHAKE,dxz(player.pos,p)<10?.7:.2); sparks(p,12,0x9aff5a,4); } }
    if(c.t<=0){ c.state='recover'; c.t=c.gk==='boss'?.7:.4; c.cd=K.cd+RS(0,.6); } }
  else if(c.state==='cwind'){ face(); if(c.t<=0){ c.state='charge'; c.t=(c.gk==='boss'?MOVE('boss').dive:MOVE('spear').charge).time_s; c.hit=false; c.cdir=V3(Math.sin(c.h),0,Math.cos(c.h)); gobYell(c); } }   // the spearman lowers his spear 0.6 s, then runs in a straight line : roll aside (10.11)
  else if(c.state==='charge'){ const boss=c.gk==='boss', M=boss?MOVE('boss').dive:MOVE('spear').charge; moveCreature(c,c.cdir.x,c.cdir.z,M.speed_mps,dt,K.rad); speed=M.speed_mps; if(!c.hit&&d<(boss?1.9:1.4)){ c.hit=true; hurtPlayer(boss?BAL.creatures.boss.attacks.dive:M.damage,c.pos,boss?BAL.creatures.boss.minimum.dive:0); if(boss){ SHAKE=Math.max(SHAKE,.8); } } if(c.t<=0){ c.state='recover'; c.t=.6; c.cd=K.cd; } }   // the spear charge, and the King's big dive : 150, he throws all his weight at you
  else if(c.state==='recover'){ if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<K.sight*.8)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; gobYell(c); }
    if(c.gk==='shaman'){ if(d<K.keep-2){ moveCreature(c,-dx,-dz,K.chase,dt,K.rad); speed=K.chase; } else if(d>K.keep+3){ moveCreature(c,dx,dz,K.chase,dt,K.rad); speed=K.chase; } else face();
      if(c.cd<=0&&d<K.keep+7){ c.state='wind'; c.t=K.wind; u.swingT=u.swingD=K.wind+.2; } }
    else if((c.gk==='spear'||c.gk==='boss')&&c.cd<=0&&((c.ccd=(c.ccd||0)-dt)<=0)&&(()=>{ const M=c.gk==='boss'?MOVE('boss').dive:MOVE('spear').charge; return d>M.range_m[0]&&d<M.range_m[1]; })()){ const M=c.gk==='boss'?MOVE('boss').dive:MOVE('spear').charge; c.state='cwind'; c.t=M.wind_s; c.ccd=M.cooldown_s; u.swingT=u.swingD=c.t+.3; }
    else if(d>K.reach*.8){ moveCreature(c,dx,dz,K.chase,dt,K.rad); speed=K.chase; } else { face(); if(c.cd<=0){ c.state='wind'; c.t=K.wind; c.atk=c.gk==='guard'&&Math.random()<MOVE('guard').shield_share?'shield':'hit'; u.swingT=u.swingD=K.wind+K.strike; } } }
  else { c.state='wander'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-7,7),0,c.home.z+RS(-7,7)); c.t=RS(3,8); }
    const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1&&c.t<5.5){ moveCreature(c,tx,tz,K.walk,dt,K.rad); speed=K.walk; } }
  const pr=K.rad+.45; if(d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animHuman(g,speed,dt,t); }
function hitGoblin(c,dx,dz,d,dmg){ const u=c.g.userData; u.hurtT=.45; const nx=dx/(d||1)*(c.gk==='guard'?.35:1), nz=dz/(d||1)*(c.gk==='guard'?.35:1);
  if(c.gk==='boss'){ c.staggerAcc+=dmg; if(c.staggerAcc>=c.K.poise){ c.staggerAcc=0; c.state='hurt'; c.t=.6; c.vel.set(nx*3,0,nz*3); gobYell(c); } }
  else if(c.state!=='strike'){ c.state='hurt'; c.t=.32; c.vel.set(nx*7,0,nz*7); } }
function killGoblin(c){ humDie(c.g); c.respawn=70; c.g.userData.swingT=0; if(dxz(c.pos,player.pos)<30){ beep(c.gk==='boss'?140:900,.3,'square',.04,0,.4); beep(c.gk==='boss'?90:600,.35,'sawtooth',.03,.12,.3); }
  for(let i=0;i<c.K.drop;i++) dropLoot(c.pos.clone().add(V3(i?RS(-1.4,1.4):0,0,i?RS(-1.4,1.4):0)),'spore');
  if(c.stolen) for(const k of c.stolen.splice(0)) dropLoot(c.pos.clone().add(V3(RS(-1.2,1.2),0,RS(-1.2,1.2))),k);   // what the thief took
  burst(c.pos.clone().add(V3(0,1,0)),0x9a5aff,50,5,1); if(c.gk==='boss') msg('The goblin boss goes down. The camp goes quiet.',3); }
// shaman orbs : slow, a little homing, a roll goes through them
const ORBS=[], ORB_M=new THREE.MeshBasicMaterial({color:new THREE.Color(0xd070ff).multiplyScalar(3)});
function castOrb(c){ const p=new THREE.Vector3(); (c.g.userData.staff?c.g.userData.staff.userData.orb:c.g.userData.hands[1]).getWorldPosition(p);
  const v=V3(player.pos.x-p.x,player.pos.y+1.1-p.y,player.pos.z-p.z).normalize().multiplyScalar(9);
  const m=new THREE.Mesh(G('orbG',()=>new THREE.IcosahedronGeometry(.17,1)),ORB_M); m.position.copy(p); scene.add(m); ORBS.push({m,v,life:3.2,dmg:c.K.dmg}); if(dxz(c.pos,player.pos)<35) SFX.orb(); }
function updateOrbs(dt){ for(let i=ORBS.length-1;i>=0;i--){ const o=ORBS[i]; o.life-=dt; const p=o.m.position; p.addScaledVector(o.v,dt);
    const tx=player.pos.x-p.x, ty=player.pos.y+1.1-p.y, tz=player.pos.z-p.z, td=Math.hypot(tx,ty,tz); if(td>2.5){ o.v.x+=tx/td*dt*4; o.v.y+=ty/td*dt*4; o.v.z+=tz/td*dt*4; o.v.setLength(9); }
    GLOWP.spawn(p.x,p.y,p.z,RS(-.3,.3),RS(-.3,.3),RS(-.3,.3),.45,.24,COL(0xd070ff).multiplyScalar(2.2),1,0,0,.96);
    let end=o.life<=0||p.y<hAt(p.x,p.z)+.05||solidAt(p.x,p.z,.1)&&p.y<hAt(p.x,p.z)+3; if(td<.85&&!player.dead&&!player.iframe){ hurtPlayer(o.dmg,p); end=true; }
    if(end){ burst(p.clone(),0xd070ff,40,4,.7); scene.remove(o.m); ORBS.splice(i,1); } } }
// ---------- the dwarves of Ironroot Hold
const DWARVES=[];
function spawnDwarf(o,x,z,h,role,weapon,name){ const g=makeFolk(o); if(g.userData.hum) dwarfBeard(g,o); if(weapon){ const w=weapon(); w.rotation.x=Math.PI/2; w.position.set(0,-.07,.01); g.userData.hands[1].add(w); g.userData.hold=role!=='guard'; }
  if(role==='guard') g.userData.guard=true; g.traverse(m=>{ if(m.isMesh) m.castShadow=true; });
  const d={g,o,role,name,pos:V3(x,hAt(x,z),z),h,h0:h,home:V3(x,0,z),t:RS(0,2),tgt:null,speed:0,imp:0}; g.position.copy(d.pos); g.rotation.y=h; scene.add(g); DWARVES.push(d); return d; }
const THANE=spawnDwarf(dwarfLook({hat:'dhelm',topC:0x5a1a1a,trim:0xd8b050,age:2,hair:0x9a8a7a,cloak:0x4a0e12,cloakTorn:false,scar:1}),IRONROOT.x,IRONROOT.z+7,0,'thane',makeAxe,'Thane Gorrim');
THANE.g.userData.hold=false;
const SMITH=spawnDwarf(dwarfLook({hat:null,hairStyle:'bald',top:'bare',bottom:'hose',hair:0x5a2a14}),MYTH.anvil.x,MYTH.anvil.z+1.05,Math.PI,'smith',makeHammer,'Varn the smith');
for(const s of[-1,1]) spawnDwarf(dwarfLook({top:'armor',topC:0x6a6a70,bottom:'armor',tabard:0x4a0e12}),IRONROOT.x+s*5.4,IRONROOT.z+3.4,0,'guard',makeAxe,s<0?'Holda':'Torvi');
spawnDwarf(dwarfLook({hat:'dhelm'}),IRONROOT.x+15,IRONROOT.z+4,RS(0,6),'miner',makeHammer,'Kelk'); spawnDwarf(dwarfLook({}),IRONROOT.x+18,IRONROOT.z+8,RS(0,6),'miner',null,'Bofri');
const DWARF_SAY={smith:['(clang) Not now, tall one. (clang)','Good iron sings. Goblin iron coughs.'],guard:['The gate opens for dwarves. And for whoever the Thane says.','Mind the lava. It does not mind you.'],
  miner:['The Glimmerhollow crystal is ours. The goblins say it is theirs. The crystal says nothing.','Deeper is warmer. Deeper is better.']};
for(const d of DWARVES) addInteract({pos:d.pos,r:d.role==='thane'?3.4:2.4,label:()=>d.role==='thane'?(S.dw===1&&S.pieces.some(p=>p.id==='ghood'&&!p.given)?'Give the Glowcap Hood to Thane Gorrim':'Talk to Thane Gorrim'):`Talk to ${d.name}`,act:()=>d.role==='thane'?talkThane():say(d.name,[pickS(S.dw>=2?['Ironroot forges for SDF.','Rune knuckles suit you. Hit something.']:DWARF_SAY[d.role])])});
function talkThane(){ const hood=S.pieces.find(p=>p.id==='ghood'&&!p.given);
  if(S.dw>=2){ say('Thane Gorrim',[pickS(['Ironroot forges for SDF. Hit them with the runes, tall one.','When your banner rises in the square, Ironroot will stand under it.','Warm. Warmer than any helm.'])]); return; }
  if(S.dw===0){ say('Thane Gorrim',['Hold there, tall one. This is Ironroot. The gate does not open for rags.','…Rags. Hm. You sewed those yourself?','The goblins of the Glimmerhollow steal our crystal and grow fat on mushroom felt.','Bring three Glowcap felt. Sew me a hood fit for a Thane, and Ironroot will forge for you.'],
    ()=>{ S.dw=1; renderGoals(); msg('Glowcap felt : goblins wear it. In the sunken Glimmerhollow, north of the castle, and deep in Blackwood.',3.4); }); return; }
  if(!hood){ say('Thane Gorrim',[(S.mat.spore||0)>=3?'You have the felt. Now sew. At your bench, not at my gate.':`Three Glowcap felt. You have ${S.mat.spore||0}. The goblins have the rest.`]); return; }
  document.body.classList.add('cine'); const p=THANE.pos; cine(V3(p.x+3.2,p.y+2.2,p.z+5.5),V3(p.x,p.y+1.1,p.z),1.4);
  say('Thane Gorrim',['A hood. Purple. Glowing. Hm.','<i>You put the Glowcap Hood on Thane Gorrim.</i>'],()=>{ hood.given=true; glowHood(THANE.g); SFX.mythic(); burst(p.clone().add(V3(0,1.4,0)),0xc070ff,90,5,1.4);
    setTimeout(()=>say('Thane Gorrim',['By the deep roots… it is warm.','Ironroot wears SDF now. Give me your hands, tall one.','<i>Varn hammers two rune knuckles onto your fists.</i>'],()=>{ S.dw=2; giveKnuckles(); endCine(); renderGoals(); renderInv();
      toast(4,'Ironroot Hold joined SDF','Rune knuckles : your punches hit 50 % harder.'); SFX.good(); }),600); }); }
function glowHood(g){ const u=g.userData; u.hairG.visible=true; buildHat(u.hat,'hood',0x6a3a9a,null,u); const m=new THREE.MeshLambertMaterial({map:fabTex('spore',0x6a3a9a,true),emissive:new THREE.Color(0xb060ff),emissiveMap:fabTex('spore',0x6a3a9a,true),emissiveIntensity:.9,side:THREE.DoubleSide});
  u.hat.traverse(o=>{ if(o.isMesh) o.material=m; }); }
const KN_M=new THREE.MeshBasicMaterial({color:new THREE.Color(0xc070ff).multiplyScalar(2.6)}), KN_BASE=KN_M.color.clone(), KNUCKLES=[];
function giveKnuckles(){ S.knuckles=true; holdWeapon('rune_knuckles'); for(const h of player.g.userData.hands) for(const y of[-.05,-.095]){ const r=part(G('knuck',()=>new THREE.TorusGeometry(.048,.012,4,10)),KN_M,0,y,.005,h,false); r.rotation.x=Math.PI/2; KNUCKLES.push(r); } }
// the finale : if Ironroot joined, the Thane and his dwarves stand in the square too
{ const _rb=raiseBanner; raiseBanner=function(){ _rb(); if(S.dw<2) return; DWARVES.filter(d=>d.role!=='smith').slice(0,4).forEach((d,i)=>{ const a=.95+i*.38; d.pos.set(POLE.x+Math.sin(a)*7.5,0,POLE.z+Math.cos(a)*7.5); d.pos.y=hAt(d.pos.x,d.pos.z); d.h=Math.atan2(POLE.x-d.pos.x,POLE.z-d.pos.z); d.square=true; }); }; }
function updateDwarves(dt,t){ for(const d of DWARVES){ const g=d.g, u=g.userData, cd=dxz(d.pos,camera.position); g.visible=cd<110; if(cd>110) continue; u.lod=cd>30&&!cam.cine; let speed=0;
    const pd=dxz(d.pos,player.pos);
    if(d.role==='thane'||(d.role==='guard'&&pd<4)){ const want=pd<7?Math.atan2(player.pos.x-d.pos.x,player.pos.z-d.pos.z):d.h0; d.h+=angDiff(want,d.h)*Math.min(1,dt*3); u.talk=!!(UI.dlg&&UI.dlg.who===d.name); }
    else if(d.role==='smith'&&!d.square){ d.t-=dt; if(d.t<=0){ d.t=1.2; u.swingT=u.swingD=.5; d.imp=.42; } if(d.imp>0){ d.imp-=dt; if(d.imp<=0&&cd<60){ sparks(MYTH.anvil.clone(),16,0xffa040,4.5); if(pd<26) SFX.forge(); } } }
    else if(d.role==='miner'&&!d.square){ d.t-=dt; if(!d.tgt&&d.t<=0) d.tgt=V3(d.home.x+RS(-4,4),0,d.home.z+RS(-5,5)); if(d.tgt){ const tx=d.tgt.x-d.pos.x, tz=d.tgt.z-d.pos.z, l=Math.hypot(tx,tz); if(l<.5){ d.tgt=null; d.t=RS(2,6); } else { speed=1.2; d.pos.x+=tx/l*speed*dt; d.pos.z+=tz/l*speed*dt; d.h+=angDiff(Math.atan2(tx,tz),d.h)*Math.min(1,dt*6); collide(d.pos,.35); } } }
    if(pd<.8&&pd>0){ player.pos.x-=(d.pos.x-player.pos.x)/pd*(.8-pd); player.pos.z-=(d.pos.z-player.pos.z)/pd*(.8-pd); }
    d.pos.y=hAt(d.pos.x,d.pos.z); g.position.copy(d.pos); g.rotation.y=d.h; (u.hum?animHuman:animFolk)(g,speed,dt,t); } }
// ---------- per-frame : islands, the heart, runes, green fire, cauldron, spores, orbs, dwarves, the trip and the zone moods
const TRIP_FOG=new THREE.Color(0x7a2a9a), TRIP_SKY=new THREE.Color(0xd080ff), FORGE_FOG=new THREE.Color(0x7a3a24);
MYTH.update=function(dt,t,focus,raw){
  for(const I of MYTH.islands){ I.g.position.y=I.y+Math.sin(t*I.sp+I.ph)*2.2; I.g.rotation.y+=raw*.01; }
  FALL_U.t.value=t;
  const H=MYTH.heart; if(H){ H.g.rotation.y+=raw*.45; H.g.position.y=H.y+Math.sin(t*.8)*.5; const pl=1+Math.sin(t*2.4)*.12; H.inner.scale.set(pl,2.2*pl,pl); H.core.material.emissiveIntensity=2+Math.sin(t*1.7)*.5;
    H.orbit.forEach((m,i)=>{ const a=t*.6+i*1.57; m.position.set(Math.sin(a)*3.6,Math.sin(t*1.3+i)*1.2,Math.cos(a)*3.6); m.rotation.y=t+i; }); H.beam.material.opacity=.13+Math.sin(t*1.2)*.04; }
  for(const r of MYTH.runes) if(!r.glow) r.m.emissiveIntensity=r.k*(.7+.3*Math.sin(t*1.8));
  for(const f of MYTH.gfire){ if(dxz(f,focus)>70) continue; for(let i=0;i<3;i++) GLOWP.spawn(f.x+RS(-.2,.2)*f.s,f.y+RS(0,.1),f.z+RS(-.2,.2)*f.s,RS(-.2,.2),RS(1.2,2.4)*f.s,RS(-.2,.2),RS(.35,.65),RS(.5,.85)*f.s,COL(Math.random()<.5?0x4aff3a:0xb0ff5a).multiplyScalar(2.2),1,-.5,-.4,.97);
    if(Math.random()<.6) GLOWP.spawn(f.x,f.y+.3,f.z,RS(-.5,.5),RS(1.5,3.5),RS(-.5,.5),RS(1.2,2.4),.07,COL(0x9aff5a).multiplyScalar(3),1,-.3,0,.99); }
  const C=MYTH.cauldron; if(C&&dxz(C,focus)<60&&Math.random()<raw*12) GLOWP.spawn(C.x+RS(-.6,.6),C.y,C.z+RS(-.6,.6),0,RS(.3,.9),0,RS(.6,1.2),RS(.12,.25),COL(0xc060ff).multiplyScalar(2.4),1,-.2,.2,.98);
  const hk=hollowK(focus.x,focus.z); SPORES.update(t,raw,hk>.02||Math.hypot(focus.x-HOLLOW.x,focus.z-HOLLOW.z)<110);
  updateOrbs(dt); updateDwarves(dt,t);
  KN_M.color.lerp(KN_BASE,Math.min(1,raw*10));
  // the trip : inside the hollow the picture breathes and the colours drift; fog turns violet. Near the forge the air turns warm
  MYTH.trip=lerp(MYTH.trip,smooth(hk*1.25),Math.min(1,raw*.7)); const tr=MYTH.trip;
  grade.uniforms.trip.value=tr; scene.fog.color.lerp(TRIP_FOG,tr*.65); scene.fog.density+=tr*.005; hemi.color.lerp(TRIP_SKY,tr*.3);
  const ik=1-smooth((Math.hypot(focus.x-IRONROOT.x,focus.z-IRONROOT.z)-25)/45); if(ik>0) scene.fog.color.lerp(FORGE_FOG,ik*.45);
  SKYU.aur.value=lerp(SKY_P.dusk.aur,SKY_P.night.aur,smooth(S.nightK))+tr*.6;
  if(GAME.state==='play'&&!cam.cine){ const zn=zoneName(player.pos); if(!MYTH.seen[zn]){ MYTH.seen[zn]=1;
    if(zn==='THE GLIMMERHOLLOW') msg('<b>The Glimmerhollow</b><br>The air tastes purple. Something giggles in the mushrooms.',3.6);
    else if(zn==='IRONROOT HOLD') msg('<b>Ironroot Hold</b><br>Hammers ring inside the mountain.',3.4); } } };

// ----- 09_main.js
// ===================== 09 MAIN : time of day (mauve dusk -> violet night), light pool, title, loop (it is started in 99_start.js)
{ // better quest pointer : mantle in hand -> Old Moss, fur in hand -> bench
  QUEST.list=function(){ const L=_ql(); const by=id=>L.find(g=>g.id===id); const set=g=>{ L.forEach(x=>x.cur=false); g.cur=true; };
    const mantleHeld=S.pieces.some(p=>p.id==='mantle'&&!p.given);
    if(mantleHeld&&!S.mossJoined) set(by('moss'));
    else if(S.mat.fur>=1&&!by('mantle').done) set(by('mantle'));
    else if(S.mat.fur>=1&&by('mantle').done&&!by('hoodie').done) set(by('hoodie'));
    return L; }; }   // (no objective marker on the map any more, 00.11 : QUEST.at is only read by the demo code now)
const DIR_DUSK=V3(-1,.2,-.42).normalize(), DIR_NIGHT=V3(.38,.72,-.58).normalize();
const _ca=new THREE.Color(), _cb=new THREE.Color(), _dir=V3();
function mixC(a,b,k){ return _ca.set(a).lerp(_cb.set(b),k); }
function updateTime(dt,focus){
  if(S.autoNight&&GAME.playT>150&&S.nightTarget<.5){ S.nightTarget=1; S.autoNight=false; msg('Night falls on Dunmere…',2.4); }
  S.nightK=lerp(S.nightK,S.nightTarget,Math.min(1,dt*.35)); const k=smooth(S.nightK), D=SKY_P.dusk, N=SKY_P.night;
  for(const key of['top','mid','hor','cd','cl']) SKYU[key].value.copy(mixC(D[key],N[key],k));
  SKYU.stars.value=lerp(D.stars,N.stars,k); SKYU.time.value=GAME.t; SKYU.moonC.value.copy(mixC(0xffb060,0xe8e0ff,k)).multiplyScalar(lerp(1.6,1,k));
  _dir.copy(DIR_DUSK).lerp(DIR_NIGHT,k).normalize(); SKYU.moonDir.value.copy(_dir);
  scene.fog.color.copy(mixC(D.fog,N.fog,k)); scene.fog.density=lerp(.0036,.0048,k);
  hemi.color.copy(mixC(D.hemi,N.hemi,k)); hemi.groundColor.copy(mixC(D.gnd,N.gnd,k)); hemi.intensity=lerp(D.hemiI,N.hemiI,k);
  moon.color.copy(mixC(D.moon,N.moon,k)); moon.intensity=lerp(D.moonI,N.moonI,k);
  moon.position.copy(focus).addScaledVector(_dir,150); moon.target.position.copy(focus);
  grade.uniforms.tint.value.copy(mixC(D.tint,N.tint,k)); grade.uniforms.time.value=GAME.t; grade.uniforms.hurt.value=Math.max(0,S.hurtT)*1.6+(S.hp<30&&GAME.state==='play'?(.25+Math.sin(GAME.t*5)*.1):0); S.hurtT-=dt;
  renderer.toneMappingExposure=lerp(1.05,1.2,k);
  for(const m of GLOW) m.emissiveIntensity=m.userData.k*(.5+.7*k);
  WATERU.time.value=GAME.t; WATERU.fogC.value.copy(scene.fog.color); WATERU.fogD.value=scene.fog.density; WATERU.skyC.value.copy(SKYU.hor.value); WATERU.glowAmt.value=.6+k*1.1;
  WATERU.mid.value.copy(mixC(0x3a2a40,0x0d3a7a,k)); WATERU.glow.value.copy(mixC(0xffa050,0x3ab8ff,k));
  sky.position.copy(camera.position);
}
// the light pool : 8 real lights jump to the nearest lanterns, fires, mushrooms
let poolT=0; const near8=[];
function updateLights(dt,focus){ poolT-=dt; if(poolT<=0){ poolT=.25; near8.length=0; for(const s of LIGHT_SRC){ s.d=(s.pos.x-focus.x)**2+(s.pos.z-focus.z)**2; } const sorted=[...LIGHT_SRC].sort((a,b)=>a.d-b.d); for(let i=0;i<LPOOL.length;i++) near8[i]=sorted[i]; }
  const nk=.35+.65*smooth(S.nightK);
  LPOOL.forEach((l,i)=>{ const s=near8[i]; if(!s){ l.intensity=0; return; } l.position.copy(s.pos); l.color.copy(s.color); l.distance=s.flicker>2?24:s.power>50?30:16;
    const fl=s.flicker>=1?1-.18*s.flicker*.5*(.5+.5*Math.sin(GAME.t*13+s.ph)*Math.sin(GAME.t*7.3+s.ph*2)):1; l.intensity=s.power*fl*nk; }); }
// ---------- title + start   (the hero never speaks, design document 00.1 : what he does is written in parentheses, with no name above)
$('start').onclick=()=>{ if(GAME.state!=='title') return; $('start').blur();   // (the button keeps the keyboard after the click : without this, Enter pressed it again in the middle of the game)
  initAudio(); SFX.good(); $('title').classList.add('off'); document.body.classList.remove('title');
  scene1(); };   // the opening scene, the truck to the Low and up to your cave (15_start.js)
$('again').onclick=()=>{ $('end').classList.remove('on'); endCine(); };
// the demo creature kinds. Each goes through a fresh call so a later wrapper of updateHound (13b...) is still the one that runs.
// A new kind : CREATURE_UPDATE.mykind=(c,dt,t)=>{...} in its own file (any file, any time before the first frame)
for(const [k,f] of [['hound',(c,dt,t)=>updateHound(c,dt,t)],['beast',(c,dt,t)=>updateBeast(c,dt,t)],['goblin',(c,dt,t)=>updateGoblin(c,dt,t)],['dummy',(c,dt,t)=>updateDummy(c,dt,t)],['rider',(c,dt,t)=>updateRider(c,dt,t)]]) if(!CREATURE_UPDATE[k]) CREATURE_UPDATE[k]=f;
// far hounds are not drawn at all (each sits in its own wrapper so death fades keep working)
for(const c of CREATURES) if(c.kind==='hound'||c.kind==='beast'){ const w=new THREE.Group(); scene.add(w); w.add(c.g); c.wrap=w; }
// ---------- dynamic resolution : drop pixels when the frame rate falls, give them back when there is room
const DYN={max:Math.min(devicePixelRatio,1.5),pr:Math.min(devicePixelRatio,1),acc:0,n:0,cool:2,ceil:9,ceilT:0};
function setPR(pr){ DYN.pr=pr; renderer.setPixelRatio(pr); composer.setPixelRatio(pr); const sc=innerHeight*pr*.5; for(const p of[GLOWP,SMOKEP]) p.mat.uniforms.scale.value=sc; scene.traverse(o=>{ if(o.isPoints&&o.material.uniforms&&o.material.uniforms.scale) o.material.uniforms.scale.value=sc; }); }
// the real PS2 picture (design document 00.10 and 16.2) : draw only 448 lines and let the screen stretch them. Key F2, or ?448 at the end of the address
const PS2={on:new URLSearchParams(location.search).has('448'),lines:448,keep:DYN.pr};
function setPS2(on){ if(on&&!PS2.on) PS2.keep=DYN.pr; PS2.on=on; setPR(on?Math.min(DYN.max,PS2.lines/innerHeight):PS2.keep); }
setPR(PS2.on?Math.min(DYN.max,PS2.lines/innerHeight):DYN.pr); addEventListener('resize',()=>setPR(PS2.on?Math.min(DYN.max,PS2.lines/innerHeight):DYN.pr));
function dynRes(raw){ if(PS2.on||GAME.state==='title'&&GAME.t<3) return; DYN.acc+=raw; DYN.n++; DYN.cool-=raw; DYN.ceilT-=raw; if(DYN.ceilT<=0) DYN.ceil=9; if(DYN.acc<1.2) return; const fps=DYN.n/DYN.acc; DYN.acc=0; DYN.n=0; if(DYN.cool>0) return;
  if(fps<47&&DYN.pr>.6){ DYN.ceil=DYN.pr; DYN.ceilT=25; setPR(Math.max(.6,DYN.pr-(fps<35?.25:.12))); DYN.cool=1.5; }
  else if(fps>57.5&&DYN.pr<DYN.max&&DYN.pr+.1<DYN.ceil){ setPR(Math.min(DYN.max,DYN.pr+.1)); DYN.cool=3; } }
// ---------- loop
const clock=new THREE.Clock(); let fpsN=0, fpsT=0, mapT=0, cullT=0;
function tick(raw){ // one image of the game : everything except drawing it. During a hit-stop the hero freezes and the rest crawls
  GAME.t+=raw; let dt=raw, frozen=false; if(HITSTOP>0){ HITSTOP-=raw; dt=raw*.05; frozen=true; }
  if(GAME.state==='play') GAME.playT+=raw;
  const focus=GAME.state==='title'?V3(0,20,20):player.pos;
  updatePlayer(frozen?0:dt,GAME.t);
  for(const c of CREATURES){ const f=CREATURE_UPDATE[c.kind]; if(f) f(c,dt,GAME.t); }   // one update per kind (01e_map.js) ; an unknown kind just stands still
  for(const c of CREATURES) creatureNet(c);   // nobody falls out of the world
  if(GAME.state==='play'&&dt>0) for(const c of CREATURES) if(c.kind==='hound'&&c.state==='wind') c.g.userData.body.position.y-=.18;
  for(const c of CREATURES) if(c.wrap) c.wrap.visible=dxz(c.pos,camera.position)<105;
  for(const v of FOLK) updateFolk(v,dt,GAME.t);
  for(const g of GUARDS) animFolk(g,0,dt,GAME.t);
  if(mossStand>0&&mossStand<1){ mossStand=Math.min(1,mossStand+dt*.45); sitMoss(MOSS_G,1-smooth(mossStand)); }
  MOSS_G.userData.head.rotation.x=Math.sin(GAME.t*.8)*.05; MOSS_G.userData.body.scale.y=1+Math.sin(GAME.t*1.1)*.012;
  updateLoot(dt);
  updateShots(dt); if(GAME.state==='play') tickBlackwood(dt); tickBlobs(raw); if(GAME.state==='play') tickEffects(dt);
  updateCamera(raw);
  if((cullT-=raw)<=0||cam.cine){ cullT=.25; farCullTick(camera.position); }   // far terrain chunks, static cells and groves (01e_map.js)
  updateTime(raw,focus); MYTH.update(dt,GAME.t,focus,raw); updateLights(raw,focus);
  // little living details
  GRASS_U.value=GAME.t; for(const m of GHOSTS) m.uniforms.t.value=GAME.t;
  if(POLE_FLAG){ const p=POLE_FLAG.geometry.attributes.position, b=POLE_FLAG.userData.base; for(let i=0;i<p.count;i++){ const x=b[i*3]+.8; p.setZ(i,Math.sin(x*2.2-GAME.t*4)*x*.12); } p.needsUpdate=true; }
  if(GATE_FIELD) GATE_FIELD.material.opacity=.2+Math.sin(GAME.t*2.3)*.06+Math.random()*.03;
  { BLADE_LIGHT.position.set(player.pos.x+Math.sin(player.h)*1.1,player.pos.y+2.7,player.pos.z+Math.cos(player.h)*1.1); BLADE_LIGHT.intensity=(.3+3.2*smooth(S.nightK))*(1+Math.max(0,player.g.userData.swingT||0)*3); }
  FLIES.update(GAME.t,smooth(S.nightK)); updateEmitters(raw,focus); GLOWP.update(dt); SMOKEP.update(dt);
  // HUD
  tickUI(raw); tickDmg(raw); tickCombatHUD(raw);
  if(GAME.state==='play'){ const L=cam.cine||UI.dlg||UI.sewOpen?[]:interactions(); CUR_I=L[0]||null; const pr=$('prompt');
    if(CUR_I){ pr.innerHTML=`<kbd>${CUR_I.key||'E'}</kbd> ${CUR_I.label}`; pr.classList.add('on'); } else pr.classList.remove('on');
    mapT-=raw; if(mapT<=0){ mapT=.05; drawMinimap(focus,cam.yaw); $('zone').textContent=zoneName(focus); $('tod').textContent=S.nightK>.5?'violet night':'mauve dusk'; renderSky(); } }
}
function loop(){ requestAnimationFrame(loop); const raw=Math.min(clock.getDelta(),.05); if(!GAME.hold) tick(raw);
  composer.render(); if(!GAME.hold) dynRes(raw);
  fpsN++; fpsT+=raw; if(fpsT>=1){ $('fps').textContent=fpsN+' fps · '+DYN.pr.toFixed(2)+'x'; fpsN=0; fpsT=0; }
}

// ----- 10_combat.js
// ===================== 10 COMBAT : the hero's controller, the fists, the roll and its i-frames, the stamina, the lock-on, the camera
// Design document, sections 10.9 and 00.12. Every number comes from data/combat.json : change the feel there, not here.
// The hero's logic runs at a fixed 60 steps per second (stepPlayer), so an i-frame window is the same on every computer.
const CB=DATA.combat, STEP=1/CB.tick_rate_hz, ST=CB.stamina, MV=CB.movement, LK=CB.lock_on, HR=CB.hit_reactions, HF=CB.hit_feel, HERO_R=CB.capsule.radius_m;
// one punch = startup, active, recovery (10.9.5). With the fists' attack speed of 2.0 : 9 + 5 + 16 = 30 frames
const PUNCH=(()=>{ const P=CB.attack_phases_pct, total=Math.round(60/CB.fists.attack_speed), startup=Math.round(total*P.startup/100), active=Math.round(total*P.active/100), recovery=total-startup-active;
  return {total,startup,active,recovery,chain:startup+active,rollCancel:startup+active+Math.round(recovery*P.roll_cancel_from_recovery_pct/100)}; })();
// a hit lasts 60 / attack speed frames (10.9.3) : the weapon and the clothes change it (section 10.1)
function setPunchSpeed(va){ const P=CB.attack_phases_pct, total=Math.round(60/Math.max(.3,va)), startup=Math.round(total*P.startup/100), active=Math.max(1,Math.round(total*P.active/100)), recovery=total-startup-active;
  Object.assign(PUNCH,{total,startup,active,recovery,chain:startup+active,rollCancel:startup+active+Math.round(recovery*P.roll_cancel_from_recovery_pct/100)}); }
const JUMP_N=Math.round(MV.jump_air_time_s*CB.tick_rate_hz);   // a jump lasts 36 frames (10.9.4)
// the charged hit (hold the click 1 s, 10.9.5) : 6 frames startup, 8 active, 40 recovery. No chaining out of it, a roll after 20 frames of recovery
const CH=CB.charged_attack, CHARGED={total:CH.startup+CH.active+CH.recovery,startup:CH.startup,active:CH.active,recovery:CH.recovery,chain:CH.startup+CH.active,
  rollCancel:CH.startup+CH.active+CH.roll_cancel_after_recovery_frames,chainFrom:CH.startup+CH.active+CH.roll_cancel_after_recovery_frames};
// st : 'free' | 'roll' | 'atk' | 'flinch' | 'jump' | 'charge'   hold : the left click ('down', 'up' = just let go, 'drag' = it was a camera drag)   f : frames spent in that state   buf : the last key pressed, kept a few frames   airF : frames in the air (0 = on the ground)
Object.assign(player,{st:'free',f:0,stam:ST.max,stamWait:0,exhausted:false,iframe:false,roll:null,rdx:0,rdz:0,swing:null,buf:null,vx:0,vz:0,back:false,hop:0,airF:0,jsp:0,combo:0,hold:null,heldF:0,
  lock:null,lockLost:0,prev:player.pos.clone(),vis:player.pos.clone(),safe:player.pos.clone(),safeF:0,hitTimes:[],fightT:0,acc:0});
const SAFETY_LOG=[];
const _lp=V3(), _lq=V3(), _ct=V3(), _cl=V3();

// ---------- stamina (10.9.1) : an action starts as long as there is some left ; at 0 you are winded until a little comes back
function spendStamina(n){ player.stam-=n; player.stamWait=ST.regen_delay_frames;
  if(player.stam<=0){ player.stam=0; player.exhausted=true; player.stamWait=ST.exhausted_delay_frames; } }
function canAct(){ return player.stam>0&&!player.exhausted&&!heroStopped(); }
function rollKind(){ const pct=heroSpeedPct(); for(const k of['light','normal','heavy']) if(pct>=CB.roll[k].min_speed_pct) return CB.roll[k]; return CB.roll.heavy; }

// ---------- input : a press is remembered for 12 frames, so a roll or a punch asked a little early still comes out (10.9.2)
function heroBusy(){ return !!(UI.dlg||UI.sewOpen||cam.cine)||GAME.state!=='play'; }
function pressAttack(){ if(heroBusy()||player.dead) return; initAudio(); player.buf={a:'atk',f:CB.input_buffer_frames}; }
function pressRoll(){ if(heroBusy()||player.dead) return; initAudio(); player.buf={a:'roll',f:CB.input_buffer_frames}; }
function pressJump(){ if(heroBusy()||player.dead) return; initAudio(); player.buf={a:'jump',f:CB.input_buffer_frames}; }
let wQuiet=0, wArm=false;   // time of the last wheel event, or of the last lock ; wArm : this wheel gesture can still change target
{ const cv=renderer.domElement; let lx=0, ly=0, fAcc=0, fWin=0, fLast=0, wLast=0;
  cv.addEventListener('mousedown',e=>{ initAudio();
    if(e.button===1){ e.preventDefault(); if(!heroBusy()) toggleLock(); return; }   // wheel click : lock on / let go
    cam.dragging=true; cam.moved=0; lx=e.clientX; ly=e.clientY; if(e.button===0){ player.hold='down'; player.heldF=0; } });
  addEventListener('blur',()=>{ player.hold=null; cam.dragging=false; });
  cv.addEventListener('auxclick',e=>e.preventDefault());
  addEventListener('mousemove',e=>{ if(!cam.dragging) return; const dx=e.clientX-lx, dy=e.clientY-ly; lx=e.clientX; ly=e.clientY; cam.moved+=Math.abs(dx)+Math.abs(dy);
    if(player.hold==='down'&&cam.moved>=(player.st==='charge'?60:6)) player.hold='drag';   // the mouse moved : it is a camera drag, not a held click
    if(player.lock){ // locked : the mouse does not turn the camera, but a sharp flick left or right changes target
      const now=performance.now(); if(now-fWin>100){ fWin=now; fAcc=0; } fAcc+=dx;
      if(Math.abs(fAcc)>LK.flick_threshold_px_per_s*.1&&now-fLast>350){ fLast=now; switchLock(fAcc>0?1:-1); fAcc=0; } return; }
    cam.yaw-=dx*.0055; cam.pitch=clamp(cam.pitch+dy*.004,-.05,1.1); cam.lastDrag=GAME.t; });
  addEventListener('mouseup',e=>{ if(e.button===0){ if(cam.dragging&&cam.moved<6&&GAME.state==='play'&&player.st!=='charge') pressAttack(); player.hold=player.hold==='down'?'up':null; } cam.dragging=false; });
  cv.addEventListener('wheel',e=>{ if(player.lock){ const now=performance.now(); if(now-wQuiet>160) wArm=true; wQuiet=now;   // one wheel gesture = one change : a trackpad keeps sending wheel events for a second, and its first one is often too small to count
      if(wArm&&now-wLast>280&&Math.abs(e.deltaY)>2){ wArm=false; wLast=now; switchLock(e.deltaY<0?1:-1); } return; }
    cam.dist=clamp(cam.dist+e.deltaY*.006,3.2,13); },{passive:true}); }
function onKey(code){ initAudio();
  if(code==='KeyI'){ toggleStats(); return; }
  if(code==='KeyH'){ useBandage(); return; }
  if(code==='F3'){ setLook(!LOOK.on); msg(LOOK.on?'Old PS2 materials · round shadows':'Modern materials · soft shadows',1.6); return; }
  if(code==='F2'){ setPS2(!PS2.on); msg(PS2.on?'PS2 picture · 448 lines':'Sharp picture',1.6); return; }
  if(GAME.state==='cards') return;
  if(code==='KeyT'){ S.nightTarget=S.nightTarget>.5?0:1; S.autoNight=false; msg(S.nightTarget?'Night falls…':'Back to mauve dusk.',1.4); return; }
  if(GAME.state!=='play') return;
  if(UI.dlg){ if(code==='KeyE'||code==='Space'||code==='Enter') nextLine(); return; }
  if(UI.sewOpen){ if(code==='Escape'||code==='KeyE') closeSew(); if(code==='Digit1') sew(0); if(code==='Digit2') sew(1); if(code==='Digit3') sew(2); if(code==='Digit4') sew(3); if(code==='Digit5') sew(4); if(code==='Digit6') sew(5); return; }
  if(cam.cine) return;
  if(code==='KeyE'&&CUR_I){ CUR_I.act(); return; }
  if(code==='Space') pressJump();
  if(code==='KeyQ') pressRoll();
  if(code==='KeyX') toggleLock(); }

// ---------- starting a roll, a jump or a punch (returns false when the hero is out of breath)
function startAction(a,I){ if(player.airF>0) return false;   // in the air nothing starts, even after a hit taken during the jump : no roll, no punch, no invincibility up there (10.9.4)
  const u=player.g.userData; player.buf=null;
  if(!canAct()){ if(GAME.t-(player.windedT||-9)>.5){ player.windedT=GAME.t; beep(140,.09,'sine',.03,0,.7); } return false; }
  if(a==='roll'){
    if(I.ml>0){ const R=rollKind(); player.roll=R; player.rdx=I.mx; player.rdz=I.mz; player.h=Math.atan2(I.mx,I.mz); spendStamina(R.stamina); u.rollD=R.total_frames*STEP; u.rT=null; u.rollT=u.rollD; }
    else { // no direction : a short hop back, still facing the same way
      player.roll={...CB.roll.backstep,hop:.16}; player.rdx=-Math.sin(player.h); player.rdz=-Math.cos(player.h); spendStamina(ST.cost_backstep); u.rollT=0; }
    player.st='roll'; player.f=0; player.swing=null; u.swingT=0; u.atkT=null; noiseBurst(.15,.08,600); }
  else if(a==='jump'){ if(player.airF>0) return false;   // 1.2 m high, 0.6 s in the air, no invincibility (10.9.4)
    spendStamina(ST.cost_jump); player.st='jump'; player.f=0; player.airF=1; player.jsp=Math.hypot(player.vx,player.vz); player.swing=null; u.swingT=0; u.atkT=null; u.rollT=0; noiseBurst(.06,.05,900); }
  else { // a normal attack is a chain of 3 hits : the 3rd does 130 %. A hit thrown while getting up from a roll does 120 % (10.3)
    const from=player.st, n=from==='atk'?player.combo%CB.combo.hits+1:1, mult=n===CB.combo.hits?CB.combo.third_hit_mult:from==='roll'?CB.combo.roll_attack_mult:1; player.combo=n;
    spendStamina(ST.cost_light_attack.fists); player.st='atk'; player.f=0; player.swing={hit:new Set(),mult,big:n===CB.combo.hits,roll:from==='roll'}; u.swingT=u.swingD=PUNCH.total*STEP/1.55; SFX.punch(); }
  return true; }
function startCharged(){ const u=player.g.userData; if(!canAct()) return; spendStamina(ST.cost_charged_attack); player.st='atk'; player.f=0; player.combo=0;
  player.swing={hit:new Set(),mult:CH.damage_mult,big:true,charged:true,P:CHARGED}; u.swingT=u.swingD=Math.round((CH.startup+2)/.31)*STEP/1.55; SFX.punch(); noiseBurst(.12,.07,300); }
// the fist gathers embers while the click is held ; brighter when the charge is ready
function chargeFx(full){ const u=player.g.userData; if(!u.hands||Math.random()>(full?.85:.3)) return; u.hands[1].getWorldPosition(_lq);
  GLOWP.spawn(_lq.x+RS(-.12,.12),_lq.y+RS(-.1,.1),_lq.z+RS(-.12,.12),RS(-.3,.3),RS(.2,.7),RS(-.3,.3),.35,full?.085:.05,COL(full?0xffe0a0:0xc89a5a).multiplyScalar(full?2.2:1.3),1,0,0,1); }
// small steps, so a fast move (the roll) never goes through a thin wall ; the sea stops you.
// Step 4 (design document 00.12) : ground steeper than 45 degrees cannot be climbed, but a step of 0.3 m or less can.
// A refused step tries its x part, then its z part, so the hero slides along a slope instead of sticking to it
const SLOPE_MAX=Math.tan((MV.slope_max_deg??45)*Math.PI/180), STEP_MAX=MV.step_max_m??.3;   // rise per metre ; the highest step climbed without a slope (data/combat.json)
function slopeOK(x0,z0,x1,z1){ const h0=hAt(x0,z0), run=Math.hypot(x1-x0,z1-z0); if(run<1e-6||hAt(x1,z1)-h0<=run*SLOPE_MAX) return true;
  const k=.6/run; return hAt(x0+(x1-x0)*k,z0+(z1-z0)*k)-h0<=STEP_MAX; }
function moveHero(dx,dz){ const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2)), sx=dx/n, sz=dz/n;
  for(let i=0;i<n;i++){ const ox=player.pos.x, oz=player.pos.z;
    let mx=sx, mz=sz; if(!slopeOK(ox,oz,ox+mx,oz+mz)){ if(sx&&slopeOK(ox,oz,ox+sx,oz)) mz=0; else if(sz&&slopeOK(ox,oz,ox,oz+sz)) mx=0; else continue; }
    player.pos.x+=mx; player.pos.z+=mz; collide(player.pos,HERO_R);
    if(hAt(player.pos.x,player.pos.z)<-.35){ player.pos.x=ox; player.pos.z=oz; } } }
// The same net for the creatures (design document, section 00) : a creature that leaves the world, or whose position breaks (NaN), goes back to where it was born.
function creatureNet(c){ const p=c.pos; if(c.dead) return; if(!c.netHome){ if(Number.isFinite(p.x+p.y+p.z)) c.netHome=p.clone(); return; }
  if(p.x>WX0+2&&p.x<WX1-2&&p.z>WZ0+2&&p.z<WZ1-2&&Number.isFinite(p.y)) return;   // a NaN fails these tests, so it is caught too
  console.warn('[SDF safety net] a '+(c.bk||c.kind)+' left the world : it is put back where it was born'); SAFETY_LOG.push({t:GAME.t,why:'creature '+(c.bk||c.kind),x:p.x,z:p.z});
  p.copy(c.netHome); p.y=hAt(p.x,p.z); if(c.vel) c.vel.set(0,0,0); if(!Number.isFinite(c.h)) c.h=0; if(!Number.isFinite(c.speed)) c.speed=0; c.g.position.copy(p); }
function safetyNet(why){ console.warn('[SDF safety net] '+why+' : the hero is put back at his last safe spot'); SAFETY_LOG.push({t:GAME.t,why,x:player.pos.x,z:player.pos.z});
  player.pos.copy(player.safe); player.prev.copy(player.safe); player.vx=player.vz=0; player.st='free'; player.f=0; }

// ---------- one step of the hero : 1/60 s
function stepPlayer(){ const u=player.g.userData, dt=STEP; player.prev.copy(player.pos);
  if(player.stamWait>0) player.stamWait--; else if(player.stam<ST.max) player.stam=Math.min(ST.max,player.stam+ST.regen_per_s*dt);
  if(player.exhausted&&player.stam>=ST.exhausted_recover_at) player.exhausted=false;
  if(player.fightT>0) player.fightT-=dt;
  if(player.dead){ Object.assign(player,{st:'free',f:0,iframe:false,buf:null,vx:0,vz:0,speed:0,swing:null,back:false,hop:0,airF:0,hold:null,heldF:0,stam:ST.max,stamWait:0,exhausted:false}); u.rollT=0; u.rT=null; u.charge=false; if(player.lock) setLock(null); return; }
  if(player.airF>0&&++player.airF>JUMP_N){ player.airF=0; if(player.st==='jump'){ player.st='free'; player.f=0; } noiseBurst(.07,.06,240); }   // he lands
  const busy=heroBusy(); let ix=0, iz=0;
  if(busy) player.buf=player.hold=null; else if(player.hold==='down'&&(player.st==='free'||player.st==='charge')) player.heldF++;   // the held click only counts while he stands free or charges
  if(player.hold==='up'&&player.st!=='charge') player.hold=null;
  if(!busy){ if(K('KeyW')||K('ArrowUp')) iz+=1; if(K('KeyS')||K('ArrowDown')) iz-=1; if(K('KeyA')) ix+=1; if(K('KeyD')) ix-=1; }
  stepLock(dt);
  // the stick : seen from the camera, or around the target when locked (W = towards it, A and D = circle it)
  const T=player.lock; let tx=0, tz=0;
  if(T){ tx=T.pos.x-player.pos.x; tz=T.pos.z-player.pos.z; const d=Math.hypot(tx,tz); if(d>1e-3){ tx/=d; tz/=d; } else { tx=Math.sin(player.h); tz=Math.cos(player.h); } }
  const fx=T?tx:Math.sin(cam.yaw), fz=T?tz:Math.cos(cam.yaw);
  let mx=fx*iz+fz*ix, mz=fz*iz-fx*ix; const ml=Math.hypot(mx,mz); if(ml>0){ mx/=ml; mz/=ml; }
  const I={mx,mz,ml};
  let b=player.buf; if(b&&--b.f<0) b=player.buf=null;
  player.f++; player.iframe=false; player.back=false; player.hop=0;
  let want=0, face=null, steer=1;
  if(player.st==='roll'){ const R=player.roll, f=player.f, mvF=R.cancel_frame?R.cancel_frame-1:R.total_frames-4, ease=k=>1-(1-k)*(1-k);
    player.iframe=f>=R.iframes_start&&f<R.iframes_start+R.iframes_count;                     // the hits go through him
    const ds=R.distance_m*(ease(Math.min(1,f/mvF))-ease(Math.min(1,(f-1)/mvF)));
    moveHero(player.rdx*ds,player.rdz*ds); player.vx=player.rdx*ds/dt; player.vz=player.rdz*ds/dt;
    if(R.hop) player.hop=Math.sin(Math.min(1,f/R.total_frames)*Math.PI)*R.hop;
    u.rollT=R.hop?0:Math.max(0,(R.total_frames-f)*dt);
    if(b&&f>=(R.cancel_frame||R.total_frames)&&startAction(b.a,I)){ /* chained : another roll or a punch */ }
    else if(f>=R.total_frames){ player.st='free'; player.f=0; player.vx=player.vz=0; } }
  else if(player.st==='atk'){ const f=player.f, P=player.swing.P||PUNCH;                                     // a punch commits you : you stay planted
    if(f<=P.startup){ if(T) face=Math.atan2(tx,tz); else if(ml>0) face=Math.atan2(mx,mz); }
    else if(f<=P.chain) strike(player.swing);
    if(b&&f>(P.chainFrom||P.chain)&&(b.a==='atk'||f>=P.rollCancel)) startAction(b.a,I);
    if(player.st==='atk'&&player.f>=P.total){ player.st='free'; player.f=0; } }
  else if(player.st==='flinch'){ if(b&&b.a==='roll'&&player.f>=HR.flinch_roll_cancel_frame) startAction('roll',I);
    if(player.st==='flinch'&&player.f>=HR.flinch_frames){ player.st='free'; player.f=0; } }
  else if(player.st==='jump'){ /* in the air : nothing starts, a press waits for the landing */ }
  else if(player.st==='charge'){ // the click is held : he winds up, planted. A roll cancels it. Let go after 1 s = the charged hit, sooner = a normal punch
    if(T) face=Math.atan2(tx,tz); else if(ml>0) face=Math.atan2(mx,mz);
    if(b&&b.a==='roll'){ if(startAction('roll',I)) player.heldF=0; }   // the roll cancels the charge : it starts again from zero
    else if(player.hold==='down'){ const full=player.heldF>=CH.hold_frames; chargeFx(full); if(player.heldF===CH.hold_frames){ beep(740,.09,'triangle',.03); beep(1110,.12,'triangle',.02,.05); } }
    else { const tap=player.hold==='up', full=tap&&player.heldF>=CH.hold_frames; player.hold=null; player.st='free'; player.f=0; if(full) startCharged(); else if(tap) startAction('atk',I); } }
  else if(player.hold==='down'&&player.heldF>=CH.windup_after_frames&&canAct()&&!b&&player.airF===0){ player.st='charge'; player.f=0; player.heldF=CH.windup_after_frames; }
  else if(!(b&&startAction(b.a,I))){ const vit=heroSpeedPct()/100, sprint=ml>0&&(K('ShiftLeft')||K('ShiftRight'))&&canAct();
    if(ml>0){ const mAng=Math.atan2(mx,mz);
      if(sprint){ want=MV.run_mps*vit; face=mAng; spendStamina(ST.cost_sprint_per_s*dt); }   // running breaks the face-off
      else if(T){ const tAng=Math.atan2(tx,tz), off=angDiff(mAng,tAng), fwd=mx*tx+mz*tz; player.back=fwd<-.5;
        want=MV.walk_mps*vit*(fwd>.7?1:LK.strafe_speed_pct/100);
        face=tAng+(player.back?(off>0?off-Math.PI:off+Math.PI):off)*.4; }                    // he faces the target, the hips turn a little into the step
      else { want=MV.walk_mps*vit; face=mAng; } }
    else if(T) face=Math.atan2(tx,tz); }
  if(player.airF>0&&player.st!=='flinch'){ // in the air he keeps the speed he took off with (none left after a hit), and steers with 30 % of the control he has on the ground
    if(ml>0){ want=Math.max(player.jsp,MV.walk_mps*.5); face=Math.atan2(mx,mz); steer=MV.air_control_pct/100; } else steer=0; }
  if(player.airF>0){ const k=player.airF/JUMP_N; player.hop=4*MV.jump_height_m*k*(1-k); }
  // velocity : full speed in 0.15 s, stopped in 0.10 s, so the hero never slides
  if(player.st!=='roll'){ if(steer>0){ const tvx=mx*want, tvz=mz*want, sp=Math.hypot(player.vx,player.vz), braking=want<=0||player.vx*tvx+player.vz*tvz<0;
      const rate=(braking?MV.run_mps/(MV.decel_time_s*60):Math.max(want,sp)/(MV.accel_time_s*60))*steer;
      const dvx=tvx-player.vx, dvz=tvz-player.vz, dl=Math.hypot(dvx,dvz);
      if(dl<=rate){ player.vx=tvx; player.vz=tvz; } else { player.vx+=dvx/dl*rate; player.vz+=dvz/dl*rate; } }
    if(player.vx||player.vz) moveHero(player.vx*dt,player.vz*dt); }
  if(face!=null){ const turn=MV.turn_speed_deg_per_s*Math.PI/180*dt*steer; player.h+=clamp(angDiff(face,player.h),-turn,turn); }
  // the world always wins : walls push back (also after a creature shoved him), the edge of the map, the ground
  collide(player.pos,HERO_R);
  player.pos.x=clamp(player.pos.x,WX0+8,WX1-8); player.pos.z=clamp(player.pos.z,WZ0+8,WZ1-8);
  if(!(isFinite(player.pos.x)&&isFinite(player.pos.z))) safetyNet('his position is not a number');
  player.pos.y=Math.max(hAt(player.pos.x,player.pos.z),-.35);
  // the animation follows the real speed (blocked by a wall = he stops walking), so the feet do not slide
  player.speed=Math.min(Math.hypot(player.pos.x-player.prev.x,player.pos.z-player.prev.z)/dt,Math.hypot(player.vx,player.vz));
  if(++player.safeF>=30){ player.safeF=0; if(hAt(player.pos.x,player.pos.z)>-.2&&!solidAt(player.pos.x,player.pos.z,HERO_R*.9)) player.safe.copy(player.pos); } }

// ---------- the hero, once per image : run the steps that are due, then show him between the last two (smooth on any screen)
function updatePlayer(dt,t){ const u=player.g.userData;
  // A true accumulator : 60 steps a second on every screen (60, 75, 120, 144 Hz...). The snap is hair-thin (2 %) on purpose : it only keeps a 60 Hz screen at exactly one step per image.
  // (It was 25 % at first : a 144 Hz screen then gave 72 steps a second, a hero 20 % too fast. Found by the code review, see BUGS.md.)
  if(dt>0){ player.acc+=dt; if(Math.abs(player.acc-STEP)<STEP*.02) player.acc=STEP;
    let n=0; while(player.acc>=STEP-1e-9&&n<5){ stepPlayer(); player.acc-=STEP; n++; } if(n>=5) player.acc=0; }
  if(player.prev.distanceToSquared(player.pos)>9) player.prev.copy(player.pos);              // a teleport (waking up in the Low) is not smoothed
  player.vis.lerpVectors(player.prev,player.pos,clamp(player.acc/STEP,0,1));
  player.g.position.copy(player.vis); player.g.position.y+=player.hop; player.g.rotation.y=player.h;
  u.back=player.back; u.air=player.airF>0; u.charge=player.st==='charge'&&!player.dead; animFolk(player.g,player.dead||player.st==='roll'?0:player.speed,dt,t);
  if(!u.hum&&player.st==='roll'&&!player.roll.hop){ const k=player.f/player.roll.total_frames; u.body.rotation.x=k*Math.PI*2; u.body.position.y=.35*Math.sin(k*Math.PI); }
  // out of a fight (no hit given or taken for 6 s) the life comes back, 10 a second (10.6)
  if(!player.dead&&player.fightT<=0&&!(BAL.effects.regen_paused_by_damage_over_time&&S.dot>0)&&S.hp<heroMaxHp()){ S.hp=Math.min(heroMaxHp(),S.hp+dt*CB.heal.out_of_combat_per_s); renderLife(); }
  // the rune knuckles hum (after the dwarves forge them)
  if(S.knuckles&&Math.random()<dt*10){ const p=new THREE.Vector3(); u.hands[Math.random()<.5?0:1].getWorldPosition(p); GLOWP.spawn(p.x,p.y,p.z,RS(-.2,.2),RS(.1,.5),RS(-.2,.2),.4,.06,COL(0xc070ff).multiplyScalar(2),1,0,0,1); } }

// ---------- the fists : the hit zone is live only during the active frames, and one punch never hits the same creature twice
// Poise (10.9.6) : every hit fills the big one's poise (a normal hit 10, a hit out of a roll 15, a charged hit 35) and it empties by 10 a second once he has not been hit for 2 s.
// Full, he is off balance for 2 s and the next hit does x 1.5. Before that, a big one only flinches to a charged hit. Used by the Bog Brute.
function poiseNow(c){ const P=CB.poise; return Math.max(0,(c.poise||0)-P.decay_per_s*Math.max(0,GAME.t-(c.poiseT??GAME.t)-P.decay_after_s)); }
function addPoise(c,sw,max){ const P=CB.poise; c.poise=poiseNow(c)+(sw.charged?P.add_charged:sw.roll?P.add_roll_attack:P.add_light); c.poiseT=GAME.t;
  if(c.poise<max) return false; c.poise=0; c.offBal=true; return true; }
function strike(sw){ const fx=Math.sin(player.h), fz=Math.cos(player.h), F=CB.fists, arc=Math.cos(F.arc_deg*Math.PI/180); let any=false;
  for(const c of CREATURES){ if(c.dead||sw.hit.has(c)||(c.kind==='rider'&&c.vis<.5)) continue;
    const dx=c.pos.x-player.pos.x, dz=c.pos.z-player.pos.z, d=Math.hypot(dx,dz), reach=c.kind==='rider'||c.bk==='brute'?F.reach_big_m:F.reach_m;
    if(d>reach) continue; if((dx*fx+dz*fz)/(d||1)<arc&&d>1.2) continue;
    sw.hit.add(c); any=true; const crit=Math.random()<heroCritChance(), dmg=heroHitDamage(c,crit,sw.mult*(c.offBal?CB.poise.stagger_damage_mult:1)), heavy=crit||sw.big||!!c.offBal; c.hp-=dmg; c.offBal=false; if(c.kind!=='dummy') heroLifesteal(dmg);
    const hp=lockPoint(c,V3()), dummy=c.kind==='dummy';
    sparks(hp,crit?34:20,S.knuckles?0xc070ff:dummy?0xd8c090:c.kind==='rider'?0x9af0ff:0xffd8a0,crit?9:6);
    bloodPuff(hp,dummy?0x6a5a3a:c.kind==='rider'?0x1a3a5a:c.bk==='imp'?0x3a0806:c.bk==='brute'?0x1a2a08:0x2a1838); dmgNum(hp,crit?dmg+'!':dmg,crit?'crit':'');
    HITSTOP=(heavy?HF.hitstop_crit_frames:HF.hitstop_frames)*STEP; SHAKE=Math.max(SHAKE,heavy?HF.shake_crit:HF.shake); SFX.hit(); flashCreature(c);
    const nx=dx/(d||1), nz=dz/(d||1);
    if(dummy){ c.wa=Math.atan2(nx,nz); c.wv+=crit?9:5.5; c.hp=c.max; }
    else if(c.mother){ c.seen=true; if(addPoise(c,sw,CB.poise.very_rare)){ c.state='hurt'; c.t=CB.poise.stagger_s; c.vel.set(nx*2,0,nz*2); SFX.growl(); msg('Off balance !',1.2); } }   // the Pack Mother : very rare, poise 100 (10.9.6)
    else if(c.kind==='hound'){ c.seen=true; if(c.state==='lunge'){ c.vel.set(nx*2,0,nz*2); } else { c.hits=(GAME.t-(c.lastHit||0)<2.2?(c.hits||0):0)+1; c.lastHit=GAME.t; c.vel.set(nx*7,0,nz*7); c.state='hurt'; c.t=.28; if(c.hits>=2){ c.hits=0; c.vel.set(nx*14,0,nz*14); c.t=.55; SFX.growl(); } } }
    else if(c.kind==='beast'){ c.seen=true; c.g.userData.hurtT=1;
      if(c.bk==='imp'){ if(c.state!=='strike'){ c.state='hurt'; c.t=.3; c.vel.set(nx*8,0,nz*8); } }
      else if(addPoise(c,sw,CB.poise.very_rare)){ c.state='hurt'; c.down=true; c.t=CB.poise.stagger_s; c.vel.set(nx*3,0,nz*3); SFX.growl(); msg('Off balance !',1.2); } }
    else if(c.kind==='goblin'){ c.seen=true; if(c.gk==='boss'){ c.g.userData.hurtT=.45; if(addPoise(c,sw,CB.poise.faction_chief)){ c.state='hurt'; c.t=CB.poise.stagger_s; c.vel.set(nx*3,0,nz*3); gobYell(c); msg('Off balance !',1.2); } } else hitGoblin(c,dx,dz,d,dmg); }   // the goblin chief : the poise of a faction chief (10.9.6)
    else if(addPoise(c,sw,CB.poise.very_rare)){ c.state='rear'; c.t=CB.poise.stagger_s; c.tele=c.hitT=null; SFX.shriek(); msg('Off balance !',1.2); }   // the Hollow Rider : very rare, poise 100 (10.9.6). With his 7 000 Life of section 10.10 he lives long enough for it now
    if(sw.charged&&c.hp>0){ // the charged fist is an uppercut : it throws small creatures back 2 m, and it is the one hit that makes a big one flinch
      if((c.kind==='hound'&&!c.mother)||c.bk==='imp'){ c.state='hurt'; c.t=.45; c.vel.set(nx*9.5,0,nz*9.5); } else if(c.bk==='brute'&&c.state!=='hurt'){ c.state='hurt'; c.t=.75; c.vel.set(nx*3,0,nz*3); SFX.growl(); } }
    if(c.hp<=0) killCreature(c); }
  if(any){ player.fightT=CB.heal.out_of_combat_delay_s; if(S.knuckles) for(const r of KNUCKLES) r.material.color.setRGB(9,6,12); } }
// a white flash on what you hit (00.12). Each creature gets its own copy of its materials the first time, so only it flashes
const FLASHING=[];
// A material whose glow comes from a picture (the imps' embers, the Brute's moss) cannot flash through its glow : the picture is black almost everywhere. Its skin colour is pushed up instead.
function flashCreature(c){ if(!c.flashM){ c.flashM=[]; c.g.traverse(o=>{ if(!o.isMesh||!o.material||!o.material.emissive) return; const m=o.material.clone(); o.material=m; c.flashM.push({m,e:m.emissive.clone(),i:m.emissiveIntensity,map:!!m.emissiveMap,col:m.color.clone()}); }); }
  c.flashF=HF.flash_frames; for(const f of c.flashM){ if(f.map) f.m.color.copy(f.col).multiplyScalar(HF.flash_skin_mult); else { f.m.emissive.setRGB(1,1,1); f.m.emissiveIntensity=HF.flash_strength; } } if(!FLASHING.includes(c)) FLASHING.push(c); }
function tickFlash(dt){ for(let i=FLASHING.length-1;i>=0;i--){ const c=FLASHING[i]; c.flashF-=dt*60; if(c.flashF<=0){ for(const f of c.flashM){ f.m.emissive.copy(f.e); f.m.emissiveIntensity=f.i; f.m.color.copy(f.col); } FLASHING.splice(i,1); } } }

// ---------- getting hit (10.9.6) : not during the i-frames, never more than 3 times a second, and a hit makes you flinch
function hurtPlayer(n,from,min){ if(player.dead||player.iframe||cam.cine||UI.dlg||UI.sewOpen||GAME.state!=='play') return false;
  const now=GAME.t; player.hitTimes=player.hitTimes.filter(t=>now-t<1); if(player.hitTimes.length>=HR.max_boss_hits_per_s) return false; player.hitTimes.push(now);
  const u=player.g.userData; n=heroDamageTaken(n,from,min); S.hp-=n; S.hurtT=.5; player.lastHurt=now; player.fightT=CB.heal.out_of_combat_delay_s; u.hurtT=.3; SHAKE=Math.max(SHAKE,.9); SFX.hurt(); dmgNum(player.pos.clone().add(V3(0,2,0)),'-'+n,'hurt');
  // he does not flinch while he charges a hit, nor during the charged hit itself : he takes the damage and finishes his blow (10.9.6)
  const armor=player.st==='charge'||player.st==='atk'&&player.swing&&player.swing.charged&&player.f<=CHARGED.chain;
  if(!armor){ if(from){ const dx=player.pos.x-from.x, dz=player.pos.z-from.z, l=Math.hypot(dx,dz)||1; moveHero(dx/l*.9,dz/l*.9); }
    player.st='flinch'; player.f=0; player.swing=null; player.buf=null; player.vx=player.vz=0; player.jsp=0; u.swingT=0; u.atkT=null; u.rollT=0; u.rT=null; }   // (u.rT : the roll clip is cut, or it would hide the flinch)
  renderLife(); if(S.hp<=0) die(); return true; }

// ---------- lock-on (10.9.3) : wheel click or X. The nearest enemy to the middle of the screen, 20 m or less, not behind a wall
function lockPoint(c,out){ out.copy(c.pos); out.y+=c.lockY??(c.kind==='rider'?2.2:c.kind==='beast'?c.K.h*.6:c.kind==='goblin'?(c.gk==='boss'?1.05:.72):c.kind==='dummy'?1.2:.85); return out; }
function lockable(c){ return !c.dead&&c.hp>0&&!c.calm&&(c.kind!=='rider'||c.vis>.5); }
function seesTarget(c){ lockPoint(c,_lq); const o=camera.position, dx=_lq.x-o.x, dy=_lq.y-o.y, dz=_lq.z-o.z, L=Math.hypot(dx,dy,dz);
  for(let s=1;s<L-.8;s+=.5) if(insideSolid(o.x+dx*s/L,o.y+dy*s/L,o.z+dz*s/L)) return false; return true; }
function lockCandidates(range){ const out=[]; for(const c of CREATURES){ if(!lockable(c)||dxz(c.pos,player.pos)>range) continue;
    lockPoint(c,_lp).project(camera); const x=_lp.x, y=_lp.y; if(_lp.z>1||Math.abs(x)>1.05||Math.abs(y)>1.05||!seesTarget(c)) continue; out.push({c,x,y}); } return out; }
function setLock(c){ if(c===player.lock) return; if(!player.lock||!c) cam.lockDist=null;   // the camera distance starts again only when a lock begins or ends, not when it changes target
  player.lock=c; player.lockLost=0; wQuiet=performance.now(); wArm=false; $('lock').classList.toggle('on',!!c); beep(c?880:520,.05,'triangle',.025); }
function toggleLock(){ if(player.dead) return; if(player.lock){ setLock(null); return; }
  const L=lockCandidates(LK.acquire_range_m); if(!L.length){ cam.recenter=.25; return; }     // nobody : the camera comes back behind the hero
  L.sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y)); setLock(L[0].c); }
function switchLock(dir){ const cur=player.lock; if(!cur) return; lockPoint(cur,_lp).project(camera); const cx=_lp.x; let best=null, bd=9;
  for(const k of lockCandidates(LK.acquire_range_m)){ if(k.c===cur) continue; const d=(k.x-cx)*dir; if(d>0&&d<bd){ bd=d; best=k.c; } } if(best) setLock(best); }
function stepLock(dt){ const c=player.lock; if(!c) return; if(GAME.state!=='play'){ setLock(null); return; }
  if(!lockable(c)){ // the target fell : jump to another enemy 10 m or less away, or let go
    let best=null, bd=LK.auto_switch_range_m; for(const o of CREATURES){ if(o===c||!lockable(o)||o.kind==='dummy') continue; const od=dxz(o.pos,player.pos); if(od<=bd){ bd=od; best=o; } } setLock(best); return; }
  if(dxz(c.pos,player.pos)>LK.break_range_m){ setLock(null); return; }
  if(seesTarget(c)) player.lockLost=0; else if((player.lockLost+=dt)>LK.lost_sight_break_s) setLock(null); }

// ---------- camera : orbit behind the hero (drag to turn, wheel to zoom) ; locked, it keeps the hero and the target on screen
function updateCamera(dt){
  if(cam.cine){ const c=cam.cine; c.t+=dt; const k=smooth(c.t/c.dur); cam.pos.lerpVectors(c.p0,c.p1,k); cam.look.lerpVectors(c.l0,c.l1,k); camera.position.copy(cam.pos); camera.lookAt(cam.look); return; }
  if(GAME.state==='title'){ const a=GAME.t*.045; cam.pos.set(Math.sin(a)*95,58+Math.sin(a*.7)*8,40+Math.cos(a)*95); cam.look.set(0,30,-70); camera.position.copy(cam.pos); camera.lookAt(cam.look); return; }
  const tgt=_ct.copy(player.vis); tgt.y+=1.55; const T=player.lock; let dist=cam.dist, look=tgt, raise=0;
  if(T){ lockPoint(T,_lp); const dx=_lp.x-player.vis.x, dz=_lp.z-player.vis.z, d=Math.hypot(dx,dz), a=1-Math.exp(-dt/LK.camera_smoothing_s), big=(T.tall||0)>LK.big_boss_height_m;
    if(d>.7) cam.yaw+=angDiff(Math.atan2(dx,dz),cam.yaw)*a;
    cam.pitch+=((big?.4:.3)-cam.pitch)*a; cam.lockDist=lerp(cam.lockDist??cam.dist,big?LK.big_boss_camera_distance_m:LK.camera_distance_m,a); dist=cam.lockDist; if(big) raise=LK.big_boss_camera_raise_m;
    const k=Math.min(.5,3.2/Math.max(d,.01)); look=_cl.set(player.vis.x+dx*k,lerp(tgt.y,_lp.y,.3),player.vis.z+dz*k); }
  else { if(cam.recenter>0){ cam.recenter-=dt; cam.yaw+=angDiff(player.h,cam.yaw)*(1-Math.exp(-dt/.05)); }
    else if(player.speed>.5&&GAME.t-cam.lastDrag>1.6) cam.yaw+=angDiff(player.h,cam.yaw)*Math.min(1,dt*1.1);
    if(K('ArrowLeft')) cam.yaw+=dt*2; if(K('ArrowRight')) cam.yaw-=dt*2; }
  const cp=Math.cos(cam.pitch), want=V3(tgt.x-Math.sin(cam.yaw)*cp*dist,tgt.y+Math.sin(cam.pitch)*dist+.4+raise,tgt.z-Math.cos(cam.yaw)*cp*dist);
  want.y=Math.max(want.y,hAt(want.x,want.z)+.7);
  let occl=false; { const dx=want.x-tgt.x, dy=want.y-tgt.y, dz=want.z-tgt.z, L=Math.hypot(dx,dy,dz); for(let s=.8;s<L;s+=.35){ if(insideSolid(tgt.x+dx*s/L,tgt.y+dy*s/L,tgt.z+dz*s/L)){ const k=Math.max(.9,s-.45)/L; want.set(tgt.x+dx*k,tgt.y+dy*k,tgt.z+dz*k); occl=true; break; } } }
  cam.pos.lerp(want,occl?Math.min(1,dt*30):Math.min(1,dt*9)); cam.look.lerp(look,Math.min(1,dt*14));
  camera.position.copy(cam.pos); if(SHAKE>0){ camera.position.x+=RS(-1,1)*SHAKE*.25; camera.position.y+=RS(-1,1)*SHAKE*.25; SHAKE=Math.max(0,SHAKE-dt*3); }
  camera.lookAt(cam.look); camera.updateMatrixWorld(); }   // up to date now, so the lock ring is drawn where the target is this image, not the last one

// ---------- HUD : the green stamina bar (only in a fight or when it is not full) and the white stitched ring on the locked target
let _stW=-1, _stOn=null, _stOut=null;
function tickCombatHUD(dt){ tickFlash(dt);
  const on=GAME.state==='play'&&!cam.cine&&(player.stam<ST.max-.5||player.fightT>0||!!player.lock), w=Math.round(player.stam/ST.max*200)/2;
  if(on!==_stOn){ _stOn=on; $('stw').classList.toggle('on',on); } if(w!==_stW){ _stW=w; $('stbar').firstElementChild.style.width=w+'%'; }
  if(player.exhausted!==_stOut){ _stOut=player.exhausted; $('stbar').classList.toggle('out',_stOut); }
  const T=player.lock, el=$('lock'); if(T){ lockPoint(T,_lp).project(camera); const ok=_lp.z<1&&!cam.cine; el.style.opacity=ok?1:0; if(ok){ el.style.left=((_lp.x*.5+.5)*innerWidth)+'px'; el.style.top=((-_lp.y*.5+.5)*innerHeight)+'px'; } } }

// ---------- the rag dummy : a sack on a post outside your cave, to learn the fists, the roll and the lock-on. It never breaks
const DUMMY=(()=>{ const g=new THREE.Group(), sw=new THREE.Group(); g.add(sw);
  const jute=SM({map:clothTex(0x7a6844).map,roughness:1}), dark=SM({map:clothTex(0x5a4a30).map,roughness:1});
  const m=(geo,mat,x,y,z)=>{ const me=new THREE.Mesh(geo,mat); me.position.set(x,y,z); me.castShadow=true; sw.add(me); return me; };
  m(new THREE.CylinderGeometry(.06,.085,1.9,6),MAT.beam,0,.95,0); m(boxGeo(1.25,.09,.09,0),MAT.beam,0,1.42,0);
  m(new THREE.CylinderGeometry(.3,.24,.78,7),jute,0,1.1,0); m(new THREE.CylinderGeometry(.2,.3,.16,7),jute,0,1.56,0);
  const head=m(new THREE.SphereGeometry(.2,6,5),dark,0,1.84,0); head.scale.set(1,1.12,1);
  const rope=m(new THREE.TorusGeometry(.16,.022,4,8),MC(0x9a8458),0,1.66,0); rope.rotation.x=Math.PI/2;
  for(const s of[-1,1]){ const h=m(new THREE.CylinderGeometry(.07,.05,.3,5),dark,s*.6,1.3,0); h.rotation.z=s*.25; }
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.34,.4,.12,7),MAT.beam); base.position.y=.06; base.castShadow=true; g.add(base);
  // step 4 : on the apron outside your cave's mouth (the first spot that is free)
  let x=0, z=0; for(const [ac,dp] of [[4,-7],[-4,-7],[5,-4],[-5,-4],[0,-9]]){ const q=caveAt(ac,dp); x=q.x; z=q.z; if(!solidAt(x,z,1.1)) break; }
  g.position.set(x,hAt(x,z),z); scene.add(g); addSolid(x,z,.5,.5,0,hAt(x,z)+1.9);
  const c={kind:'dummy',g,sw,pos:g.position.clone(),hp:9999,max:9999,dead:false,seen:false,state:'idle',t:0,cd:0,vel:V3(),wob:0,wv:0,wa:0,tall:1.9};
  CREATURES.push(c); return c; })();
function updateDummy(c,dt){ c.wv+=(-c.wob*70-c.wv*5)*dt; c.wob+=c.wv*dt; c.sw.rotation.set(Math.cos(c.wa)*c.wob*.12,0,-Math.sin(c.wa)*c.wob*.12); }

// ----- 11_stats.js
// ===================== 11 STATS : step 2 of the design document (section 10). The hero's stats come from what he wears and his weapon,
// the hits follow the formula of 10.3, the creatures get the stats of 10.4 and 10.10, the effects of 10.5. Every number is in data/balance.json
const BAL=DATA.balance;
S.worn={}; S.weapon='bare_fists'; S.fx={};   // what he wears, by slot ; his weapon ; the effects on him now
// ---------- the hero's stats (10.1 and 10.2)
function heroStats(){ const H=BAL.hero, C=BAL.caps, w=BAL.weapons[S.weapon]||BAL.weapons.bare_fists;
  const s={health:H.health,defense:H.defense,attack:H.attack,speed_pct:H.speed_pct,attack_speed_pct:0,crit:H.crit,lifesteal:H.lifesteal,poison_res:H.poison_res,cold_res:H.cold_res,damage_reduction:H.damage_reduction,damage_bonus:0,style:H.style};
  for(const p of Object.values(S.worn)){ const P=BAL.pieces[p.id]; if(!P) continue; const q=p.q||1;   // 10.8 : every stat of a piece x its quality
    for(const k of['health','defense','attack','crit','lifesteal','poison_res','cold_res','damage_reduction','damage_bonus','style']) if(P[k]) s[k]+=P[k]*q;
    if(P.speed_pct) s.speed_pct+=P.speed_pct*q; if(P.attack_speed_pct) s.attack_speed_pct+=P.attack_speed_pct*q; }
  s.attack+=w.attack; s.weapon=w.name; s.attack_speed=w.attack_speed*(1+s.attack_speed_pct/100);
  if(S.fx.slow) s.speed_pct-=S.fx.slow.pct, s.attack_speed*=1-S.fx.slow.pct/100;
  if(S.fx.armor) s.defense*=1-S.fx.armor.pct*S.fx.armor.n/100;
  s.speed_pct=clamp(s.speed_pct,C.speed_min_pct,C.speed_max_pct); s.crit=Math.min(C.crit_max,s.crit); s.lifesteal=Math.min(C.lifesteal_max,s.lifesteal);
  s.damage_reduction=Math.min(C.damage_reduction_max,s.damage_reduction); s.poison_res=Math.min(C.res_max,s.poison_res); s.cold_res=Math.min(C.res_max,s.cold_res);
  s.health=Math.round(s.health); s.defense=Math.round(s.defense); s.attack=Math.round(s.attack); return s; }
function heroSpeedPct(){ return heroStats().speed_pct; }       // it picks the light, normal or heavy roll and scales walking and running
function heroMaxHp(){ return heroStats().health; }
function heroCritChance(){ return heroStats().crit; }
// ---------- the damage of a hit (10.3) : Att x hit multiplier x 100 / (100 + Def of the target) x 2 if critical x random 0.9-1.1 x (1 - Red of the target)
function rollDamage(att,mult,def,crit,red){ const D=BAL.damage; return att*mult*100/(100+Math.max(0,def))*(crit?BAL.hero.crit_mult:1)*RS(D.random_min,D.random_max)*(1-(red||0)); }
function heroHitDamage(c,crit,mult=1){ const s=heroStats(), w=BAL.weapons[S.weapon]||{};
  const n=rollDamage(s.attack,mult,c.def||0,crit,c.red)*(1+s.damage_bonus)*(1+(w.fist_damage_bonus||0));
  return Math.max(1,Math.round(n)); }
// a creature's attack : its fixed damage, lowered by the hero's Defense, never under the boss minimum (10.11)
function heroDamageTaken(n,from,min){ const s=heroStats(); let d=rollDamage(n,1,s.defense,false,s.damage_reduction); if(min) d=Math.max(min,d); return Math.max(1,Math.round(d)); }
// life stolen back on each hit (10.1), half while he bleeds (10.5)
function heroLifesteal(dmg){ const s=heroStats(); if(!s.lifesteal||player.dead) return; const k=S.fx.bleed?BAL.damage.lifesteal_while_bleeding:1; S.hp=Math.min(s.health,S.hp+dmg*s.lifesteal*k); renderLife(); }
// ---------- wearing a piece and holding a weapon
function wearStats(p){ const P=BAL.pieces[p.id]; if(!P) return; S.worn[P.slot]=p; const m=heroMaxHp(); if(S.hp>m) S.hp=m; renderLife(); renderStats(); }
function holdWeapon(id){ S.weapon=id; setPunchSpeed(heroStats().attack_speed); renderStats(); }
// ---------- the creatures (10.4 and 10.10)
function creatureKey(c){ return c.kind==='hound'?(c.mother?'packmother':'hound'):c.kind==='beast'?c.bk:c.kind==='goblin'?c.gk:c.kind==='rider'?'rider':null; }
function creatureStats(key){ const B=BAL.creatures[key]; if(!B) return null; const F=BAL.formula, n=B.difficulty;
  if(B.health) return {health:B.health,attack:B.attack,defense:B.defense,rank:B.rank};
  const r=B.rank==='more_rare'?F.more_rare:{health:1,attack:1,defense:1};
  return {health:Math.round((F.health[0]+F.health[1]*n)*r.health),attack:Math.round((F.attack[0]+F.attack[1]*n)*r.attack),defense:Math.round((F.defense[0]+F.defense[1]*n)*r.defense),rank:B.rank}; }
const BOSS_RANKS=['chief','very_rare','king'];
function applyBalance(){ const B=BAL.creatures;
  BEAST_K.imp.dmg=B.imp.attacks.claws; BEAST_K.brute.dmg=B.brute.attacks.ground_slam;
  GOB_K.grunt.dmg=B.grunt.attacks.knife; GOB_K.spear.dmg=B.spear.attacks.spear; GOB_K.shaman.dmg=B.shaman.attacks.orb; GOB_K.boss.dmg=B.boss.attacks.belly; GOB_K.boss.min=B.boss.minimum.belly; GOB_K.guard.dmg=B.guard.attacks.axe;
  RIDER_K.damage=B.rider.attacks.sword; RIDER_K.min=B.rider.minimum.sword;
  for(const c of CREATURES){ const k=creatureKey(c), st=k&&creatureStats(k); if(!st) continue; c.hp=c.max=st.health; c.def=st.defense; c.rank=st.rank; c.boss=BOSS_RANKS.includes(st.rank); c.bname=B[k].name; } }
const HOUND_LEAP=()=>BAL.creatures.hound.attacks.leap;
// ---------- the effects (10.5) on the hero. Damage over time is a fixed number per second ; freeze, shock and stun stop him
function addEffect(kind,o={}){ const E=BAL.effects, f=S.fx;
  if(kind==='armor'){ const a=f.armor||{n:0,pct:o.pct||20}; a.n=Math.min(E.armor_break_max_stacks,a.n+1); a.t=o.s||E.armor_break_s; f.armor=a; }
  else f[kind]={t:o.s||E[kind+'_s']||1,dps:o.dps||0,pct:o.pct||0}; renderEffects(); }
function heroStopped(){ return !!(S.fx.freeze||S.fx.shock||S.fx.stun||S.fx.grab); }
let _zoneTick=0;
function tickEffects(dt){ if(player.dead){ if(Object.keys(S.fx).length){ S.fx={}; renderEffects(); } return; }
  const s=heroStats(); let dot=0, changed=false;
  for(const [k,e] of Object.entries(S.fx)){ e.t-=dt; if(e.dps) dot+=k==='poison'?e.dps*(1-s.poison_res/100):e.dps; if(e.t<=0){ delete S.fx[k]; changed=true; } }
  // the poison of the Glimmerhollow (10.5) : (poison - RPoi) x 0.1 Life per second, stronger towards the Crystal Heart
  const Z=BAL.zones.glimmerhollow_poison, hk=hollowK(player.pos.x,player.pos.z);
  S.zonePoison=hk>.35?Math.round(lerp(Z.edge,Z.heart,clamp((hk-.35)/.6,0,1))):0;
  if(S.zonePoison>s.poison_res&&GAME.state==='play'&&!cam.cine) dot+=(S.zonePoison-s.poison_res)*Z.per_point_per_s;
  S.dot=dot; if(dot>0){ S.hp-=dot*dt; _zoneTick-=dt; if(_zoneTick<=0){ _zoneTick=1; dmgNum(player.pos.clone().add(V3(0,2.1,0)),'-'+(Math.round(dot*10)/10),'poison'); } renderLife(); if(S.hp<=0) die(); }
  tickHeal(dt); if(changed) renderEffects(); }
// ---------- bandages (10.6) : 1 linen = 3 bandages, at the bench. H : 80 Life in 2 seconds. 5 at most. They work in a fight
S.bandages=0; S.heal=null;
function sewBandages(r){ const B=BAL.bandage; if(!canSew(r)||(S.bandages||0)>=B.max){ SFX.blip(); return; } for(const [k,n] of Object.entries(r.need)) S.mat[k]-=n;
  S.bandages=Math.min(B.max,S.bandages+B.per_linen); SFX.sew(); SFX.loot(); toast(0,r.n,'H to use one : '+B.heal+' Life in '+B.heal_s+' s.'); renderInv(); renderSew(); }
function useBandage(){ const B=BAL.bandage; if(player.dead||GAME.state!=='play'||UI.sewOpen||UI.dlg) return;
  if(!S.bandages){ msg('No bandages. Sew some at your bench (1 linen = 3).',1.8); SFX.blip(); return; }
  if(S.heal){ return; } if(S.hp>=heroMaxHp()){ msg('You are not hurt.',1.2); return; }
  S.bandages--; S.heal={t:B.heal_s,per:B.heal/B.heal_s}; SFX.sew(); msg('Bandage',1); renderInv(); }
function tickHeal(dt){ const h=S.heal; if(!h) return; if(player.dead){ S.heal=null; return; } const k=Math.min(dt,h.t); h.t-=dt; S.hp=Math.min(heroMaxHp(),S.hp+h.per*k); renderLife(); if(h.t<=0) S.heal=null; }
// ---------- the HUD : the effects under the life bar, the stats panel (I, design document 3.9)
function renderEffects(){ const e=$('fx'); if(!e) return; const N={poison:'Poisoned',bleed:'Bleeding',burn:'Burning',slow:'Slowed',freeze:'Frozen',shock:'Shocked',stun:'Stunned',armor:'Armor broken',grab:'Grabbed'};
  e.innerHTML=Object.keys(S.fx).map(k=>`<span class="fx-${k}">${N[k]||k}${k==='armor'&&S.fx.armor.n>1?' ×'+S.fx.armor.n:''}</span>`).join('')+(S.zonePoison>0?`<span class="fx-poison">Spore poison ${S.zonePoison}</span>`:''); }
function renderStats(){ const e=$('stats'); if(!e) return; const s=heroStats(), pct=x=>Math.round(x*100)+' %';
  const worn=Object.entries(S.worn).map(([sl,p])=>`<div class="wr"><b>${sl}</b> ${p.name||p.id}</div>`).join('')||'<div class="wr dim">Nothing sewn yet. Rags.</div>';
  e.innerHTML=`<h3>${s.weapon}</h3>${worn}<table>
    <tr><td>Life</td><td>${s.health}</td><td>Defense</td><td>${s.defense}</td></tr>
    <tr><td>Attack</td><td>${s.attack}</td><td>Speed</td><td>${Math.round(s.speed_pct)} %</td></tr>
    <tr><td>Attack speed</td><td>${s.attack_speed.toFixed(2)} /s</td><td>Crit</td><td>${pct(s.crit)}</td></tr>
    <tr><td>Lifesteal</td><td>${pct(s.lifesteal)}</td><td>Damage cut</td><td>${pct(s.damage_reduction)}</td></tr>
    <tr><td>Poison res.</td><td>${s.poison_res}</td><td>Cold res.</td><td>${s.cold_res}</td></tr></table>
    <div class="dim">What you sew, you wear. <kbd>I</kbd> to close</div>`; }
function toggleStats(on){ const e=$('stats'); if(!e) return; on=on??!e.classList.contains('on'); if(on) renderStats(); e.classList.toggle('on',on); }
applyBalance(); STATS_READY=true; S.hp=heroMaxHp(); renderLife();

// ----- 12_look.js
// ===================== 12 LOOK : the old-PS2 materials and the round shadows (design document 00.10 and 16.2, step 0 of 00.6)
// "No normal maps, no PBR, no soft shadows. Round shadows under the characters and the creatures." Key F3 switches it, to compare with the old look.
const LOOK={on:!new URLSearchParams(location.search).has('modern'), mats:new WeakMap(), back:new WeakMap()};
const _plainOBC=THREE.Material.prototype.onBeforeCompile;   // a material with its own shader patch (the waving grass) is left alone
// a modern (PBR) material becomes a plain lit one : same picture and colours, no normal map, no roughness or metal. Made once and shared, like the original.
function ps2Mat(m){ let l=LOOK.mats.get(m); if(l) return l;
  l=new THREE.MeshLambertMaterial({map:m.map,vertexColors:m.vertexColors,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,side:m.side,
    transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,alphaMap:m.alphaMap,aoMap:m.aoMap,aoMapIntensity:m.aoMapIntensity,depthWrite:m.depthWrite,fog:m.fog,flatShading:m.flatShading,
    polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});
  // the colours stay the SAME objects, so a hit flash or a lit window changes both looks. Metal keeps a darker colour (it had almost no diffuse light)
  if(m.metalness>.05) l.color.copy(m.color).multiplyScalar(1-m.metalness*.6); else l.color=m.color;
  l.emissive=m.emissive; l.name=m.name; l.userData=m.userData;
  LOOK.mats.set(m,l); LOOK.back.set(l,m); return l; }
// the characters and the creatures : they get a round shadow and stop drawing into the shadow map
function lookActors(all){ const a=[player.g,...GUARDS]; for(const v of FOLK) a.push(v.g); for(const c of CREATURES) if(all||!c.dead&&(!c.wrap||c.wrap.visible)) a.push(c.g); for(const d of DWARVES) a.push(d.g); for(const n of DUNMERE.list) if(!n.off) a.push(n.g); return a; }
const BLOB=(()=>{ const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'), gr=x.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(0,0,0,.85)'); gr.addColorStop(.5,'rgba(0,0,0,.6)'); gr.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=gr; x.fillRect(0,0,64,64);
  const geo=new THREE.PlaneGeometry(1,1); geo.rotateX(-Math.PI/2);
  const mat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),color:0x000000,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  const m=new THREE.InstancedMesh(geo,mat,256); m.frustumCulled=false; m.renderOrder=1; m.count=0; scene.add(m); return m; })();
const _bm=new THREE.Matrix4(), _bq=new THREE.Quaternion(), _bs=new THREE.Vector3(), _bp=new THREE.Vector3(), _bb=new THREE.Box3();
function blobR(g){ let r=g.userData.blobR; if(r==null){ _bb.setFromObject(g); const w=Math.max(_bb.max.x-_bb.min.x,_bb.max.z-_bb.min.z); r=g.userData.blobR=clamp(isFinite(w)?w*.75:.65,.62,3.4); } return r; }
// some pieces are added to the world after the start (the town fills in while you play) : every 2 s, the new ones get the same materials
let _lookT=0;
function lookSweep(){ scene.traverse(o=>{ if(!o.isMesh) return; const m=o.material; if(m&&m.isMeshStandardMaterial&&m.onBeforeCompile===_plainOBC) o.material=ps2Mat(m); else if(Array.isArray(m)) o.material=m.map(x=>x&&x.isMeshStandardMaterial&&x.onBeforeCompile===_plainOBC?ps2Mat(x):x); }); }
function tickBlobs(raw=0){ if(!LOOK.on){ BLOB.count=0; return; } let n=0; _lookT-=raw; if(_lookT<=0){ _lookT=2; lookSweep(); }
  for(const g of lookActors()){ if(n>=256) break; if(!g||!g.parent||!g.visible) continue;
    g.getWorldPosition(_bp); if(_bp.distanceToSquared(camera.position)>70*70) continue;
    const r=blobR(g)*2; _bp.y=hAt(_bp.x,_bp.z)+.04; _bs.set(r,1,r); _bm.compose(_bp,_bq,_bs); BLOB.setMatrixAt(n++,_bm); }
  BLOB.count=n; BLOB.instanceMatrix.needsUpdate=true; }
function setLook(on){ LOOK.on=on;
  const swap=m=>{ if(!m) return m; if(on) return (m.isMeshStandardMaterial&&m.onBeforeCompile===_plainOBC)?ps2Mat(m):m; return LOOK.back.get(m)||m; };
  scene.traverse(o=>{ if(!o.isMesh) return; o.material=Array.isArray(o.material)?o.material.map(swap):swap(o.material); });
  for(const g of lookActors(true)) g&&g.traverse(o=>{ if(!o.isMesh||o===BLOB) return; if(o.userData.castKeep==null) o.userData.castKeep=o.castShadow; o.castShadow=on?false:o.userData.castKeep; });
  renderer.shadowMap.type=on?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;   // hard edges : no soft shadows
  scene.traverse(o=>{ if(!o.material) return; for(const m of [].concat(o.material)) m.needsUpdate=true; });
  if(!on) BLOB.count=0; }
setLook(LOOK.on);

// ----- 13_attacks.js
// ===================== 13 ATTACKS : step 3 of the design document. The demo creatures get the attacks of section 10.11 they were missing,
// each one announced (10.9.7 : at least 0.4 s, 0.8 s for a heavy one), each one taking a fixed number of Life. The numbers are in data/balance.json
const MOVE=k=>BAL.creatures[k].moves;
// ---------- thrown things : the imps' embers, the Brute's stones. They fly in an arc and a roll goes through them
const SHOTS=[];
const SHOT_G=new THREE.IcosahedronGeometry(1,0);
function throwShot(from,o){ const to=player.pos.clone().add(V3(player.vel?player.vel.x*.3:0,1,player.vel?player.vel.z*.3:0)); const dx=to.x-from.x, dz=to.z-from.z, d=Math.hypot(dx,dz)||1, T=d/o.speed;
  const m=new THREE.Mesh(SHOT_G,new THREE.MeshBasicMaterial({color:new THREE.Color(o.color).multiplyScalar(o.glow||1)})); m.scale.setScalar(o.size); m.position.copy(from); scene.add(m);
  SHOTS.push({m,v:V3(dx/T,(to.y-from.y)/T+4.9*T,dz/T),life:T+1.2,o}); }
function updateShots(dt){ for(let i=SHOTS.length-1;i>=0;i--){ const s=SHOTS[i], p=s.m.position; s.life-=dt; s.v.y-=9.8*dt; p.addScaledVector(s.v,dt); s.m.rotation.x+=dt*7; s.m.rotation.y+=dt*5;
    if(s.o.trail) GLOWP.spawn(p.x,p.y,p.z,RS(-.3,.3),RS(0,.4),RS(-.3,.3),.35,.14,COL(s.o.color).multiplyScalar(2),1,0,0,.95);
    const td=Math.hypot(player.pos.x-p.x,player.pos.y+1-p.y,player.pos.z-p.z); let end=s.life<=0||p.y<hAt(p.x,p.z)+.05||solidAt(p.x,p.z,.1)&&p.y<hAt(p.x,p.z)+3;
    if(!end&&td<.8+s.o.size&&!player.dead&&!player.iframe){ if(hurtPlayer(s.o.dmg,p,s.o.min||0)&&s.o.burn) addEffect('burn',{dps:s.o.burn,s:s.o.burn_s}); end=true; }
    if(end){ burst(p.clone(),s.o.color,s.o.size>.25?30:18,3,.6); if(s.o.size>.25){ SHAKE=Math.max(SHAKE,dxz(player.pos,p)<8?.5:.1); } scene.remove(s.m); s.m.material.dispose(); SHOTS.splice(i,1); } } }
function emberThrow(c){ const M=MOVE('imp').ember, p=c.pos.clone().add(V3(Math.sin(c.h)*.5,1.1,Math.cos(c.h)*.5)); throwShot(p,{speed:13,dmg:M.damage,burn:M.burn_per_s,burn_s:M.burn_s,color:0xff6a1a,glow:3,size:.14,trail:true}); SFX.slash(); }
function stoneThrow(c){ const M=MOVE('brute').stone, p=c.pos.clone().add(V3(Math.sin(c.h)*1.2,2.8,Math.cos(c.h)*1.2)); throwShot(p,{speed:15,dmg:M.damage,color:0x5a5248,size:.42}); SFX.growl(); }
// ---------- the goblin thief : no damage, he takes one fabric and keeps it until he dies (10.11, Blackwood)
const STEAL_ORDER=['silk','spore','hide','fur','cotton'];
function goblinSteal(c){ const k=STEAL_ORDER.find(k=>(S.mat[k]||0)>0); if(!k) return false; S.mat[k]--; (c.stolen=c.stolen||[]).push(k); renderInv(); renderGoals();
  msg('A goblin thief snatches your '+FABRICS[k].n+' ! Kill him to get it back.',2.6); beep(1300,.12,'square',.04); beep(900,.16,'square',.03,.08); return true; }
// ---------- the Hollow Rider's icy cry : no damage, you are slowed 3 s (10.11, The Moor)
function riderCry(c){ const M=MOVE('rider').cry; addEffect('slow',{pct:M.slow_pct,s:M.slow_s}); msg('An icy cry. Your legs go heavy.',2); SFX.shriek(); for(let i=0;i<30;i++) GLOWP.spawn(c.pos.x+RS(-1,1),c.pos.y+2.2,c.pos.z+RS(-1,1),RS(-4,4),RS(0,1),RS(-4,4),1.1,.3,COL(0x9af0ff).multiplyScalar(2),1,0,0,.92); }

// ----- 13b_blackwood.js
// ===================== 13b BLACKWOOD : step 3 of the design document, the creatures of Blackwood (section 7.1) the demo was missing.
// The Pack Mother and her pack (some nights only), the 4 Pocket Guards of the goblin camp, the shaman's heal, the Pocket King's thrown junk and his reinforcements,
// and the money the goblins carry. The numbers are in data/balance.json
function setCreatureStats(c){ const k=creatureKey(c), st=k&&creatureStats(k); if(!st) return c; c.hp=c.max=st.health; c.def=st.defense; c.rank=st.rank; c.boss=BOSS_RANKS.includes(st.rank); c.bname=BAL.creatures[k].name; return c; }
function wrapCreature(c){ const w=new THREE.Group(); scene.add(w); w.add(c.g); c.wrap=w; return c; }
// ---------- The Pack Mother : a giant Gloomhound, 2.4 m at the shoulder, almost black with grey streaks. 1 night in 6, with 4 Gloomhounds (7.1)
const PACK={out:false,wasNight:false,mother:null,escorts:[],force:new URLSearchParams(location.search).has('packmother')};
const PACK_DEN=(()=>{ let b=HOUND_HOMES[0], bd=1e9; for(const h of HOUND_HOMES){ const d=Math.hypot(h[0]-GCAMP.x,h[1]-GCAMP.z); if(d<bd){ bd=d; b=h; } } return [b[0],b[1]]; })();   // the den closest to the goblin camp : the back of Blackwood
function hidePack(c){ c.dead=true; c.state='dead'; c.g.visible=false; c.respawn=1e9; }
{ const m=wrapCreature(spawnHound(PACK_DEN)); m.mother=true; m.g.scale.setScalar(1.1*2.4/1.12); setCreatureStats(m);
  m.g.traverse(o=>{ if(o.isMesh&&o.material&&o.material.color&&!o.material.emissive?.getHex?.()){ o.material=o.material.clone(); o.material.color.multiplyScalar(.55); } });   // darker fur
  PACK.mother=m; hidePack(m);
  for(let i=0;i<BAL.creatures.packmother.moves.escort;i++){ const e=wrapCreature(spawnHound([PACK_DEN[0]+RS(-5,5),PACK_DEN[1]+RS(-5,5)])); e.escort=true; setCreatureStats(e); hidePack(e); PACK.escorts.push(e); } }
function bringOut(c,x,z){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false,howled:false,poise:0,t:0,cd:1,tgt:null}); c.pos.set(x,0,z); c.pos.y=hAt(x,z); c.g.rotation.z=0; c.g.position.copy(c.pos); c.g.visible=true; }
function packOut(){ PACK.out=true; bringOut(PACK.mother,PACK_DEN[0],PACK_DEN[1]); for(const e of PACK.escorts) bringOut(e,PACK_DEN[0]+RS(-6,6),PACK_DEN[1]+RS(-6,6));
  SFX.howl(); setTimeout(()=>SFX.howl(),900); msg('A long howl rolls over the whole island. The Pack Mother is out tonight.',4); }
function packIn(){ PACK.out=false; hidePack(PACK.mother); for(const e of PACK.escorts) hidePack(e); }
function killMother(c){ c.g.userData.bite=false; c.respawn=1e9; const n=BAL.creatures.packmother.loot.pelt;
  for(let i=0;i<n;i++) dropLoot(c.pos.clone().add(V3(i?RS(-2,2):0,0,i?RS(-2,2):0)),'pelt');
  burst(c.pos.clone().add(V3(0,1.6,0)),0x4af0ff,160,9,1.6); msg('The Pack Mother goes down. Her pelt is almost black.',3.5); }
// the howl : once, under half her Life, 2 more Gloomhounds come
function motherHowl(m){ m.howled=true; const M=BAL.creatures.packmother.moves; let n=0;
  for(const e of PACK.escorts) if(e.dead&&n<M.howl_calls){ bringOut(e,m.pos.x+RS(-8,8),m.pos.z+RS(-8,8)); e.state='chase'; n++; }
  while(n<M.howl_calls){ const e=wrapCreature(spawnHound([m.pos.x+RS(-8,8),m.pos.z+RS(-8,8)])); e.escort=true; setCreatureStats(e); e.state='chase'; PACK.escorts.push(e); n++; }
  SFX.howl(); msg('The Pack Mother howls. Two more hounds answer.',2.5); }
// ---------- the 4 Pocket Guards of the camp (7.1)
if(HUM_OK) for(let i=0;i<4;i++){ const a=i/4*6.28+.4; setCreatureStats(spawnGoblin('guard',GCAMP.x+3+Math.sin(a)*5,GCAMP.z+3+Math.cos(a)*5)); }
// ---------- the Pocket King : junk thrown 3 in a row, and 2 goblin thieves every 20 s (10.11)
const JUNK=[0x8a7a5a,0x5a6a7a,0x7a3a2a,0xa8a090,0x3a5a3a];
function junkThrow(c){ const p=new THREE.Vector3(); c.g.userData.hands[1].getWorldPosition(p); const B=BAL.creatures.boss;
  throwShot(p,{speed:14,dmg:B.attacks.throw,min:B.minimum.throw,color:JUNK[Math.floor(Math.random()*JUNK.length)],size:.2}); }
function kingMoves(c,dt){ const M=MOVE('boss'), d=dxz(c.pos,player.pos);
  if(c.kq&&c.kq.length){ c.kt+=dt; while(c.kq.length&&c.kt>=c.kq[0]){ c.kq.shift(); junkThrow(c); } }
  c.tcd=(c.tcd??3)-dt;
  if(c.state==='chase'&&c.tcd<=0&&c.cd<=0&&d>M.throw.range_m[0]&&d<M.throw.range_m[1]){ const T=M.throw; c.tcd=T.cooldown_s; c.state='recover'; c.t=T.wind_s+T.gap_s*T.count+.4; c.kt=0;
    c.kq=Array.from({length:T.count},(_,i)=>T.wind_s+i*T.gap_s); c.g.userData.swingT=c.g.userData.swingD=c.t; gobYell(c); }   // he digs in his pockets (the wind-up), then throws
  if(c.seen&&c.state!=='wander'&&d<30){ c.callT=(c.callT??M.call.every_s)-dt;
    if(c.callT<=0){ c.callT=M.call.every_s; const mine=CREATURES.filter(g=>g.called&&!g.dead).length; let n=Math.min(M.call.count,M.call.max_alive-mine);
      for(const g of CREATURES) if(n>0&&g.called&&g.dead&&g.respawn>0){ Object.assign(g,{dead:false,hp:g.max,state:'chase',seen:true,staggerAcc:0,stolen:null}); g.pos.set(c.pos.x+RS(-4,4),0,c.pos.z+RS(-4,4)); g.pos.y=hAt(g.pos.x,g.pos.z); humRevive(g.g); g.g.visible=true; n--; }
      while(n-->0){ const g=setCreatureStats(spawnGoblin('grunt',c.pos.x+RS(-4,4),c.pos.z+RS(-4,4))); g.called=true; g.state='chase'; g.seen=true; g.home=GCAMP; }
      beep(1700,.1,'square',.03); beep(2100,.14,'square',.03,.12); msg('The Pocket King whistles. Two thieves come running.',2.2); } } }
// ---------- the shaman heals the goblins around him : 15 Life every 8 s (7.1)
function shamanHeal(c,dt){ if(!c.seen||c.state==='wander') return; const M=MOVE('shaman'); c.healT=(c.healT??M.heal_every_s)-dt; if(c.healT>0) return; c.healT=M.heal_every_s;
  for(const g of CREATURES){ if(g.kind!=='goblin'||g.dead||g.hp>=g.max||dxz(g.pos,c.pos)>M.heal_radius_m) continue; g.hp=Math.min(g.max,g.hp+M.heal);
    dmgNum(g.pos.clone().add(V3(0,1.5,0)),'+'+M.heal,'poison'); for(let i=0;i<10;i++) GLOWP.spawn(g.pos.x+RS(-.4,.4),g.pos.y+RS(.3,1.4),g.pos.z+RS(-.4,.4),0,RS(.6,1.4),0,.5,.12,COL(0x6aff5a).multiplyScalar(2),1,0,0,.95); } }
{ const _ug=updateGoblin; updateGoblin=function(c,dt,t){ if(!c.dead&&GAME.state==='play'){ if(c.gk==='boss') kingMoves(c,dt); else if(c.gk==='shaman') shamanHeal(c,dt); } _ug(c,dt,t); }; }
// ---------- what the goblins carry : money (and the guards' Imp hide)
{ const _kg=killGoblin; killGoblin=function(c){ _kg(c); const L=BAL.creatures[c.gk]?.loot; if(!L) return;
  if(L.money){ const n=L.money[0]+Math.floor(Math.random()*(L.money[1]-L.money[0]+1)); S.money+=n; renderMoney(); dmgNum(c.pos.clone().add(V3(0,1.7,0)),'+'+n+' $',''); }
  if(L.hide) for(let i=0;i<L.hide;i++) dropLoot(c.pos.clone().add(V3(RS(-1.2,1.2),0,RS(-1.2,1.2))),'hide'); }; }
// ---------- each frame
function tickBlackwood(dt){ const night=S.nightK>.55;
  if(night&&!PACK.wasNight&&(PACK.force||Math.random()<BAL.creatures.packmother.moves.night_chance)) packOut();
  if(!night&&PACK.wasNight&&PACK.out) packIn(); PACK.wasNight=night;
  const m=PACK.mother; if(PACK.out&&!m.dead&&!m.howled&&m.hp<m.max*BAL.creatures.packmother.moves.howl_below) motherHowl(m); }

// ----- 14_valley_flow.js
// ===================== 14 VALLEY FLOW : the start of the game (design document 00.7, steps 1 and 2 ; the lines : 15.5)
// The machine from Gideon's stall, Mother Agathe's bins, Hobb Garrow and his Ember Coat, the journal (J), the members counter.
// The places are built elsewhere : the Low (04d_dunmere.js), your cave (04e_cave.js), the barrier and Hobb (04f_exit.js), Blackwood (04g).
// The numbers are in data/balance.json, block "valley". The opening scene is 15_start.js.
const VAL=()=>(DATA.balance&&DATA.balance.valley)||{};
const VPRICE=()=>(VAL().machine||{}).treadle_price??40;
const VBIN=()=>(VAL().bins||{}).rag||{price:3,odds:[.8,.18,.02],pool:[['cotton','twill','oldfur'],['flannel','corduroy','fleece'],['denim']]};
S.money=VAL().start_money??S.money;
const FLOW={knock:null,lastCur:null,goalsKey:'',goalsT:0,journal:false,shown:false};
const hasPiece=id=>S.pieces.some(p=>p.id===id);
const coatMade=()=>hasPiece('ember');
const hobbMission=()=>S.st.hobb>=1&&!S.st.gateOpen;

// ---------- Gideon Thrupp's Machine Stall (11.3 : the Treadle Machine, 40 $). It goes in your bag ; you set it up in your cave
function buyMachine(){ const G='Gideon Thrupp';
  if(S.st.machine!=='none'){ say(G,[pickS(['Pedal, wheel, needle. Older than me and it still runs. Mind your fingers.','She runs on oil and patience. Mostly patience.','Eh? You again. The machine treating you right?'])]); return; }
  const price=VPRICE(), pay=Math.min(price,S.money), short=pay<price;
  S.money-=pay; S.st.machine='bag'; renderMoney(); SFX.loot(); renderGoals();
  say(G,short?['A Treadle Machine. Forty.','<i>(You empty your pockets on the counter : '+pay+' $.)</i>','...Short. Take her anyway. You look like you need it more than I need '+(price-pay)+' dollars.','Pedal, wheel, needle. Older than me and it still runs. Mind your fingers.']
    :['A Treadle Machine. Forty.','<i>(You count forty dollars onto the counter.)</i>','Pedal, wheel, needle. Older than me and it still runs. Mind your fingers.'],
    ()=>{ toast(0,'Treadle Machine','In your bag. Set it up in your cave.'); renderGoals(); }); }
{ const n=DUNMERE.npcs.gideon, sp=DUNMERE.spots.treadle;
  if(n){ n.talk.label=()=>S.st.machine==='none'?`Buy a Treadle Machine · ${VPRICE()} $`:'Talk to Gideon Thrupp'; n.talk.act=buyMachine; }
  if(sp){ sp.label=()=>`Treadle Machine · ${VPRICE()} $`; sp.act=buyMachine; sp.when=()=>S.st.machine==='none'; } }

// ---------- Mother Agathe's bins (9.5 : the Rag Bin, 3 $ a dig, 80 / 18 / 2 Common / Uncommon / Rare)
// Two guards against a dead end : the first dig during Hobb's mission always gives Old Fur, and if you are broke she throws you one, once.
function digBin(){ const A='Mother Agathe', B=VBIN();
  if(!S.st.binSpins&&!FLOW.metAgathe){ FLOW.metAgathe=true; say(A,["BINS! Three a dig! Nobody cries at Agathe's!",'<i>(Three big wooden bins, full to the brim. Something smells of wet dog.)</i>'],digBin); return; }
  const needFur=hobbMission()&&!(S.mat.oldfur>0)&&!coatMade();
  if(S.money<B.price){
    if(needFur&&!S.st.agatheGift){ S.st.agatheGift=true; S.mat.oldfur=(S.mat.oldfur||0)+1; renderInv(); renderGoals();
      say(A,['No money? Hmph.','<i>(She pulls a stiff old fur from the bottom of a bin and throws it at your face.)</i>','Take it. It stinks anyway. Next time you pay.'],()=>{ const f=FABRICS.oldfur; toast(f.r,f.n,f.say); SFX.loot(); }); return; }
    say(A,[`${B.price} a dig. No money, no dig.`]); return; }
  S.money-=B.price; S.st.binSpins=(S.st.binSpins||0)+1; renderMoney();
  let k;
  if(needFur&&!S.st.firstFurOk){ k='oldfur'; S.st.firstFurOk=true; }
  else { const o=B.odds, r=Math.random(), tier=r<o[0]?0:r<o[0]+o[1]?1:2; k=pickS(B.pool[tier]); }
  if(!FABRICS[k]) k='cotton';
  S.mat[k]=(S.mat[k]||0)+1; const f=FABRICS[k]; SFX.blip(); setTimeout(()=>{ toast(f.r,f.n,f.say||'From the bottom of the bin. Still yours now.'); f.r>=2?SFX.mythic():SFX.loot(); },250);
  msg(`<i>(You dig through the bin. ${B.price} $.)</i>`,1.6); renderInv(); renderGoals(); }
{ const n=DUNMERE.npcs.agathe;
  if(n){ n.talk.label=()=>`Dig in Agathe's bins · ${VBIN().price} $`; n.talk.act=digBin; n.talk.r=2.6; } }

// ---------- Hobb Garrow at the barrier (8.2, 15.5). The Ember Coat : 3 Ember Crystals sewn into Old Fur (the recipe : 01e_map.js)
function hobbName(){ return S.st.hobb>=1?'Hobb Garrow':'The guard'; }
function talkHobb(){ const st=S.st, coat=S.pieces.find(p=>p.id==='ember'&&!p.given);
  if(st.gateOpen){ const first=!FLOW.hobbThanks; FLOW.hobbThanks=true;
    say('Hobb Garrow',first?['Still warm.','The King has his tailors, but they sew for the pretty ones. You sew for the ones who freeze.']:[pickS(['Still warm.','Mind the dogs out there. They do not mind you.','If anybody asks, you jumped the fence.'])]); return; }
  if(coat){ giveCoat(coat); return; }
  if(st.hobb<1){
    say('The guard',['Halt. King\'s orders : nobody from Dunmere goes past the barrier. Nobody.','<i>(his teeth chatter)</i> ...Three weeks it\'s been raining inside my armour.','I know you. You\'re the one who sews rags.','...Listen. Make me a piece. Something warm. Really warm. And maybe I\'ll look the other way.',
      'Down in the caves there are red crystals that keep the heat, like embers. Sew them into fur.','I\'m out here all day. In the rain. All. Day.'],
      ()=>{ st.hobb=1; st.patterns.ember=true; toast(0,'Ember Coat pattern','Wet paper, drawn in charcoal.'); SFX.good(); renderGoals(); }); return; }
  const need=VAL().hobb||{ember:3,oldfur:1}, hint=[];
  if((S.mat.ember||0)<need.ember) hint.push('Red crystals. Down in the caves. Like embers.');
  if((S.mat.oldfur||0)<need.oldfur) hint.push('And fur. Old Agathe in the Low sells anything that ever had a smell.');
  say('Hobb Garrow',['No coat, no crossing. And hurry up, my moustache is freezing.',...hint.slice(0,1)]); }
function giveCoat(coat){ const H=HOBB, a=H.home, p=H.pos, look=V3(p.x,p.y+.5,p.z);
  document.body.classList.add('cine'); cine(V3(p.x+Math.sin(a)*3.6+Math.cos(a)*1.4,p.y+.9,p.z+Math.cos(a)*3.6-Math.sin(a)*1.4),look,1.4);
  say('',['<i>(You hold out the Ember Coat. The crystals glow in the rain.)</i>'],()=>{ coat.given=true; hobbWarm(); SFX.sew(); burst(look.clone().add(V3(0,.4,0)),0xff6a2a,70,4,1.2);
    say('Hobb Garrow',['...Oh. Oh, that\'s warm.','<i>(He closes his eyes.)</i>','...Fine. Go. And if anybody asks, you jumped the fence.'],()=>{ S.st.hobb=2; S.st.gateOpen=true; FLOW.hobbThanks=true;
      cine(V3(BARRIER.x+Math.sin(a)*9,p.y+3.2,BARRIER.z+Math.cos(a)*9),V3(BARRIER.x,p.y+1,BARRIER.z),2.4);
      setTimeout(()=>{ endCine(); toast(1,'The barrier is open','The old road goes on to Blackwood.'); SFX.fanfare(); renderGoals(); },2600); }); }); }
if(HOBB&&HOBB.talk){ HOBB.talk.label=()=>{ if(S.st.gateOpen) return 'Talk to Hobb Garrow'; if(S.pieces.some(p=>p.id==='ember'&&!p.given)) return 'Give the Ember Coat to Hobb Garrow'; return S.st.hobb>=1?'Talk to Hobb Garrow':'Talk to the guard'; };
  HOBB.talk.act=talkHobb; }
// hit him and he puts you down with one swing of his sword's shaft : no damage, about a second on the ground, two metres back (exit.md)
function hobbKnock(){ if(FLOW.knock||!HOBB) return; const u=HOBB.g.userData; u.swingT=u.swingD=.42;
  const dx=player.pos.x-HOBB.pos.x, dz=player.pos.z-HOBB.pos.z, l=Math.hypot(dx,dz)||1;
  FLOW.knock={t:0,nx:dx/l,nz:dz/l,pushed:0}; addEffect('stun',{s:1.2}); humDie(player.g); player.vx=player.vz=0;   // (the punch in progress just ends : stun stops the next one)
  SFX.punch(); SFX.hurt(); SHAKE=Math.max(SHAKE,1.3); HITSTOP=4*STEP; }
function knockTick(dt){ const K=FLOW.knock; if(!K) return; K.t+=dt;
  if(K.pushed<2.2){ const s=Math.min(2.2-K.pushed,dt*9); moveHero(K.nx*s,K.nz*s); K.pushed+=s; }
  if(K.t>=1.2&&!K.up){ K.up=true; humRevive(player.g); }
  if(K.t>=1.35){ FLOW.knock=null; if(GAME.state==='play') say(hobbName(),S.st.gateOpen?['Easy. Still warm, but not that warm.']:['No coat, no crossing. And no funny business either.']); } }
{ const _strike=strike; strike=function(sw){ const r=_strike(sw);
  if(sw&&!sw.hobb&&HOBB&&GAME.state==='play'&&!player.dead){ const dx=HOBB.pos.x-player.pos.x, dz=HOBB.pos.z-player.pos.z, d=Math.hypot(dx,dz);
    if(d<1.9&&(dx*Math.sin(player.h)+dz*Math.cos(player.h))/(d||1)>.3){ sw.hobb=true; hobbKnock(); } }
  return r; }; }

// ---------- the other people of the Low say a little more now that you live here
{ const L=(id,lines)=>{ const n=DUNMERE.npcs[id]; if(n) n.talk.act=()=>say(n.name,[pickS(lines)]); };
  L('vendor',["Carrots don't sell themselves. Neither do rags.","Still alive? The dogs must not like the taste of you.","Up the hill, the cave by the falls. I'd sooner sleep in a bin."]);
  L('tobin',['Grey wool my whole life. How much?','Grey wool. Grey wool. You ever wear grey wool for thirty years?']); }

// ---------- the journal (J) : what you are doing now, what you did. No marker on the map (00.11)
// Step 1 first (00.7) ; the demo's goals (Blackwood, Old Moss, the members, the dwarves) come once the barrier is open.
{ const _base=QUEST.list.bind(QUEST);
  QUEST.list=function(){ const st=S.st, need=VAL().hobb||{ember:3,oldfur:1}, coat=coatMade(), L=[];
    const add=(id,t,s,done,soft)=>L.push({id,t,s,done:!!done,soft:!!soft});
    add('m1','Fetch your sewing machine',`Gideon Thrupp's Machine Stall, in the Low market. A Treadle Machine costs ${VPRICE()} $.`,st.machine!=='none');
    add('m2','Set the machine up in your cave','The flat rock with the chalk outline, at the back of your cave.',st.machine==='placed');
    if(st.machine==='placed') add('m3',"Optional · Dig in Mother Agathe's bins",`Behind the Hoard House, in the Low. ${VBIN().price} $ a dig. Fabric to sew with.`,st.binSpins>0,true);
    add('m4','Find a way out of the valley','The old road leaves the High Street and climbs to Blackwood. Somebody guards it.',st.hobb>=1);
    if(st.hobb>=1){
      add('m5',`Ember Crystals (${Math.min(need.ember,S.mat.ember||0)}/${need.ember})`,'Red light in the rock : the low room at the back of your cave. Strike them loose.',coat||(S.mat.ember||0)>=need.ember);
      add('m6','Old Fur',`Mother Agathe's bins, in the Low. ${VBIN().price} $ a dig.`,coat||(S.mat.oldfur||0)>=need.oldfur);
      add('m7','Sew the Ember Coat','At your machine.',coat);
      add('m8','Give the Ember Coat to Hobb Garrow','The barrier on the old road. He is freezing.',st.gateOpen); }
    if(st.gateOpen){ for(const g of _base()){ if((g.id==='recruit'||g.id==='banner')&&!st.cultOpen) continue; g.soft=g.id==='rider'||g.id.startsWith('dw'); L.push(g); } }
    if(st.thornFound||st.thornhollowFound) add('thorn','Thornhollow Cottage',`Somebody owns this land. The Land Office on the High Street (${(VAL().thornhollow_price??1200).toLocaleString('en').replace(',',' ')} $).`,false,true);
    if(st.bramNote) add('bram',"Bram Ashfell went to the goblin camp","His last page : \"If I don't come back, it's the camp.\"",false,true);
    // the current goal : the demo's own pick once it is your turn, otherwise the first one not done
    let cur=L.find(g=>g.cur&&!g.done&&!g.soft)||L.find(g=>!g.done&&!g.soft)||L.find(g=>!g.done); L.forEach(g=>g.cur=g===cur);
    // no spoilers : what you did, what you do now, and the side things you already know about
    return L.filter(g=>g.done||g.cur||g.soft); }; }
{ const _rg=renderGoals; renderGoals=function(){ _rg(); const c=QUEST.cur();
  if(c&&c.id!==FLOW.lastCur&&GAME.state==='play'){ if(FLOW.lastCur!==null) msg(`<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">NEW GOAL</small><br>${c.t}`,3.2); }
  if(GAME.state==='play') FLOW.lastCur=c?c.id:''; }; }
function setJournal(on){ FLOW.journal=on; $('goals').classList.toggle('shut',!on); }
{ const st=document.createElement('style'); st.textContent=
    '#goals.shut{width:auto;padding:7px 12px}#goals.shut h3{margin:0}#goals.shut #glist{display:none}#goals h3 kbd{font:600 10px Spectral,serif;letter-spacing:0;opacity:.7;margin-left:8px}'+
    // the cinema bars : 2.35:1 (section 15)
    'body.cine #bars:before,body.cine #bars:after{height:max(0px,calc((100vh - 100vw / 2.35) / 2))}';
  document.head.appendChild(st);
  const g=$('goals'); if(g){ g.querySelector('h3').innerHTML='JOURNAL<kbd>J</kbd>'; setJournal(false); }
  const f=$('fol'); if(f) f.style.display='none'; }

// ---------- keys : J opens the journal, 7 to 9 sew the recipes past the sixth (the Ember Coat is the 7th)
{ const _ok=onKey; onKey=function(code,e){
  if(GAME.state==='intro'){ if(UI.dlg&&(code==='KeyE'||code==='Space'||code==='Enter')) nextLine(); return; }   // the opening scene (15_start.js)
  if(code==='KeyJ'&&GAME.state==='play'&&!UI.dlg){ setJournal(!FLOW.journal); SFX.blip(); return; }
  if(UI.sewOpen&&GAME.state==='play'&&/^Digit[789]$/.test(code)){ sew(+code.slice(5)-1); return; }
  return _ok(code,e); }; }

// ---------- every frame : Hobb's knock-down, the cult counter once Old Moss joins, the journal kept fresh
function flowTick(dt){ if(GAME.state!=='play') return; knockTick(dt);
  if(S.mossJoined&&!S.st.cultOpen){ S.st.cultOpen=true; const f=$('fol'); if(f) f.style.display=''; renderLife(); }
  if((FLOW.goalsT-=dt)<=0){ FLOW.goalsT=.5; const L=QUEST.list(), key=L.map(g=>g.id+(g.done?1:0)+(g.cur?'*':'')+g.t).join('|'); if(key!==FLOW.goalsKey){ FLOW.goalsKey=key; renderGoals(); } } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); flowTick(dt); }; }

// ----- 15_start.js
// ===================== 15 START : scene 1, "the descent" (design document 15.4 #1). Hold Esc 1 s to skip it.
// A convoy truck on the snowy coast road, a worker's card thrown overboard, the kingdom at sunset, the truck leaves you at the Low market
// with a bag and 50 $, the vegetable seller (15.5), night falls, you climb to your cave and get the control. First goal : the machine (14_valley_flow.js).
// The whole scene runs on game time (one tick = one step), so __sdf.sim(n) plays it too. ?play and __sdf.play() skip it.

// ---------- the grey banner of the King on the highest tower (15.4 #1 : "sur la plus haute tour du château, une bannière grise")
const KING_FLAG=(()=>{ const top=V3(CASTLE.x+9,43.5+62.5,CASTLE.z-14);   // the great tower of 04_town.js buildCastle : gt(9,kz-8,6,40,22), its spire tip
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,7,6),MAT.iron); pole.position.set(top.x,top.y+3.2,top.z); scene.add(pole);
  const geo=new THREE.PlaneGeometry(4.2,2.4,10,4); geo.translate(2.1,0,0);
  const f=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:0x8e8c8a,side:THREE.DoubleSide})); f.position.set(top.x+.1,top.y+5.4,top.z); f.rotation.y=Math.PI/2; scene.add(f);
  return {f,base:Float32Array.from(geo.attributes.position.array)}; })();
function kingFlagTick(){ const F=KING_FLAG, p=F.f.geometry.attributes.position; if(dxz(camera.position,F.f.position)>520) return;
  for(let i=0;i<p.count;i++){ const x=F.base[i*3]; p.setZ(i,Math.sin(x*1.6-GAME.t*3.4)*x*.09); } p.needsUpdate=true; }

// ---------- the convoy truck : a cab, a canvas-covered box full of people fleeing the Cold, six wheels
const S1_TRUCK=(()=>{ const g=new THREE.Group(), M=c=>new THREE.MeshLambertMaterial({color:c}), add=(geo,m,x,y,z)=>{ const o=new THREE.Mesh(geo,m); o.position.set(x,y,z); o.castShadow=true; g.add(o); return o; };
  add(new THREE.BoxGeometry(2.3,.35,6.4),M(0x1e1c1a),0,.78,0);
  add(new THREE.BoxGeometry(2.2,1.6,1.8),M(0x4a5a4e),0,1.75,2.2); add(new THREE.BoxGeometry(2.0,.6,.05),M(0x1a2228),0,2.1,3.12);   // the cab, its windscreen
  add(new THREE.BoxGeometry(2.35,2.1,4.3),M(0x6a6452),0,2.05,-1.0);                                                                 // the canvas box
  for(const z of[-2.4,-1.0,.4]) add(new THREE.BoxGeometry(2.42,.08,.08),M(0x2a2622),0,3.12,z);                                     // its hoops
  add(new THREE.BoxGeometry(2.2,1.2,.04),M(0x14120f),0,1.65,-3.16);                                                                // the open back : dark
  const wg=new THREE.CylinderGeometry(.46,.46,.34,10); wg.rotateZ(Math.PI/2); for(const z of[2.1,-1.6,-2.6]) for(const s of[-1,1]) add(wg,M(0x121212),s*1.08,.46,z);
  const hl=new THREE.MeshBasicMaterial({color:0xffe2a0}), tl=new THREE.MeshBasicMaterial({color:0xff2a1a});
  for(const s of[-1,1]){ add(new THREE.BoxGeometry(.3,.2,.05),hl,s*.8,1.1,3.12); add(new THREE.BoxGeometry(.2,.14,.05),tl,s*.95,.95,-3.22); }
  g.visible=false; scene.add(g); return g; })();
// the worker's card he throws overboard
const S1_CARD=(()=>{ const t=canvasTex(160,100,(c,W,H)=>{ c.fillStyle='#e9e4d6'; c.fillRect(0,0,W,H); c.fillStyle='#3a5a8a'; c.fillRect(0,0,W,18);
    c.fillStyle='#efe9df'; c.font='bold 11px sans-serif'; c.fillText('NORTH LINE WORKS · EMPLOYEE',8,13); c.fillStyle='#8a8478'; c.fillRect(10,28,44,56);
    c.fillStyle='#2a2622'; c.font='10px sans-serif'; c.fillText('No. 04417',64,40); c.fillText('Shift : nights',64,56); c.fillText('Section : cold store',64,72); c.fillStyle='#c0392b'; c.fillText('VOID',112,92); });
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.34,.21),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide})); m.visible=false; scene.add(m); return m; })();

// ---------- the overlay : captions on black, the stretched name, the skip hint
{ const st=document.createElement('style'); st.textContent=
  '#s1cap{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);max-width:720px;text-align:center;font:italic 400 24px Spectral,serif;line-height:1.5;color:var(--cream);opacity:0;transition:opacity 1s;z-index:16;pointer-events:none}#s1cap.on{opacity:1}'+
  '#s1name{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%) scaleX(1.55);font:700 64px Tinos,"Times New Roman",serif;letter-spacing:.12em;color:#efe9df;text-shadow:0 2px 18px rgba(0,0,0,.6);opacity:0;transition:opacity 1.6s;z-index:16;pointer-events:none;white-space:nowrap}#s1name.on{opacity:1}'+
  '#s1skip{position:fixed;right:24px;bottom:20px;font:13px Cinzel,serif;letter-spacing:.2em;color:rgba(239,233,223,.55);z-index:16;display:none;pointer-events:none}#s1skip i{display:block;height:2px;margin-top:5px;background:#efe9df;width:0}';
  document.head.appendChild(st);
  for(const id of['s1cap','s1name','s1skip']){ const e=document.createElement('div'); e.id=id; document.body.appendChild(e); }
  $('s1skip').innerHTML='HOLD ESC · SKIP<i></i>'; }
const s1cap=h=>{ const e=$('s1cap'); if(h){ e.innerHTML=h; e.classList.add('on'); } else e.classList.remove('on'); };

// ---------- the scene
const SC={on:false,ph:'',t:0,esc:0,stop:0,u:0,card:null};
function s1Path(u){ const P=SHOREPATH.pts, f=clamp(u*SC.stop,0,P.length-1.001), i=Math.floor(f), k=f-i, a=P[i], b=P[i+1];
  const x=lerp(a.x,b.x,k), z=lerp(a.z,b.z,k); return {x,z,y:hAt(x,z),h:Math.atan2(b.x-a.x,b.z-a.z)}; }
function s1Truck(u){ const p=s1Path(u); SC.u=u; S1_TRUCK.position.set(p.x,p.y,p.z); S1_TRUCK.rotation.y=p.h; return p; }
function s1Cam(P,L){ cam.cine={t:0,dur:1e-4,p0:P.clone(),l0:L.clone(),p1:P.clone(),l1:L.clone()}; }
function s1Go(ph){ SC.ph=ph; SC.t=0; }
function scene1(){ GAME.state='intro'; Object.assign(SC,{on:true,esc:0,card:null,off:false,money:false,talk:false,cap:false,mute:false}); document.body.classList.add('cine'); fade(true); $('s1skip').style.display='block';
  { let bi=0,bd=1e9; SHOREPATH.pts.forEach((p,i)=>{ const d=Math.hypot(p.x-DUNMERE.pos.vendorStall.x,p.z-DUNMERE.pos.vendorStall.z); if(d<bd){ bd=d; bi=i; } }); SC.stop=bi; }
  S.nightTarget=0; S.nightK=0; S.autoNight=false; S1_TRUCK.visible=true; s1Truck(0); player.g.visible=false;
  for(let i=0;i<4;i++) noiseBurst(2.6,.05,380,i*2.2,.5);   // the wind
  s1Go('black'); }
function sceneTick(dt){ if(!SC.on) return; SC.t+=dt; const t=SC.t;
  // hold Esc one second to skip (15.4)
  SC.esc=K('Escape')?SC.esc+dt:0; $('s1skip').lastChild.style.width=Math.min(100,SC.esc*100)+'%'; if(SC.esc>=1){ s1Finish(true); return; }
  const T=S1_TRUCK, fw=()=>V3(Math.sin(T.rotation.y),0,Math.cos(T.rotation.y));
  if(SC.ph==='black'){ if(t>1.4){ fade(false); s1Go('road'); } return; }
  if(SC.ph==='road'){ // wide shot of the truck from behind, snow on the coast road (it thins out : the snow becomes rain, then sun)
    const p=s1Truck(.5*smooth(t/6.6)+.05*t/6.6), f=fw(); s1Cam(V3(p.x-f.x*11,p.y+4.2,p.z-f.z*11),V3(p.x+f.x*4,p.y+1.8,p.z+f.z*4));
    if(Math.random()<dt*60*(1-t/7)) for(let i=0;i<4;i++){ const c=camera.position; GLOWP.spawn(c.x+RS(-12,12),c.y+RS(2,7),c.z+RS(-12,12),RS(-.6,.2),RS(-1.8,-1.1),RS(-.3,.3),3.2,.07,COL(0xffffff).multiplyScalar(1.3),.9,0,0,1); }
    if(t>3.4&&!SC.card){ const b=T.position.clone().addScaledVector(f,-3.3); b.y+=2.1; SC.card={p:b,v:f.clone().multiplyScalar(-2.4).add(V3(RS(-.5,.5),2.6,0)),r:V3(0,0,0)}; S1_CARD.visible=true; SFX.blip(); }
    if(SC.card) s1CardMove(dt);
    if(t>4.6){ s1Go('card'); } return; }
  if(SC.ph==='card'){ // close on the card turning in the wind
    s1Truck(Math.min(.62,SC.u+dt*.06)); s1CardMove(dt); const c=SC.card.p; s1Cam(V3(c.x+1.1,c.y+.25,c.z+1.1),c);
    if(t>2.6){ S1_CARD.visible=false; s1Go('pano');
      cine(V3(58,96,236),V3(170,24,-600),9,V3(-24,92,232),V3(-470,96,-140)); }   // the slow pan, left to right : the Peak, the castle, Blackwood
    return; }
  if(SC.ph==='pano'){ if(t>1.6&&t<7.6) $('s1name').classList.add('on'); else $('s1name').classList.remove('on');
    if(t>8.4){ fade(true); s1Go('fadeA'); } return; }
  if(SC.ph==='fadeA'){ if(t>1){ s1Truck(.78); s1Go('drop'); fade(false); } return; }
  if(SC.ph==='drop'){ // the truck stops at the Low market and you get off
    const p=s1Truck(Math.min(1,.78+.22*smooth(t/2.4))), f=fw(), V=DUNMERE.pos.vendorStall;
    const hx=lerp(p.x,V.x,.45), hz=lerp(p.z,V.z,.45);
    if(!SC.off&&t>2.5){ SC.off=true; player.pos.set(hx,hAt(hx,hz),hz); player.prev.copy(player.pos); player.h=Math.atan2(V.x-hx,V.z-hz); player.g.visible=true; SFX.punch(); }
    if(!SC.off) s1Cam(V3(p.x+f.z*9-f.x*6,p.y+3.4,p.z-f.x*9-f.z*6),V3(p.x,p.y+1.6,p.z));
    else { const M=V3((hx+V.x)/2,player.pos.y+1.5,(hz+V.z)/2), dx=V.x-hx, dz=V.z-hz, l=Math.hypot(dx,dz)||1;
      s1Cam(clearShot(M,[V3(M.x-dz/l*5,M.y+.8,M.z+dx/l*5),V3(M.x+dz/l*5,M.y+.8,M.z-dx/l*5),V3(M.x-dx/l*5,M.y+1.6,M.z-dz/l*5),V3(M.x,M.y+5,M.z+5)]),M); }
    if(SC.off&&t>3.2&&!SC.money){ SC.money=true; msg('<i>(A bag, and '+S.money+' $. That is all.)</i>',3); renderMoney(); }
    if(SC.off&&t>5&&!SC.talk){ SC.talk=true; s1Vendor(()=>s1Go('leave')); }
    return; }
  if(SC.ph==='leave'){ // the truck goes on along the coast, night falls
    if(t<.1){ S.nightTarget=1; } s1Truck(1+.35*smooth(t/4)); if(t>3.6){ fade(true); s1Go('climb'); } return; }
  if(SC.ph==='climb'){ // black : no room, no friend ; you climb the valley along Glimmerhollow to the foot of the Peak
    if(t>.9&&!SC.cap){ SC.cap=true; S1_TRUCK.visible=false; spawnPlayer(); player.prev.copy(player.pos); S.nightK=1;
      s1cap('(Night falls. No room, no friend.)<br><br>(You climb the valley by the path along Glimmerhollow, to the foot of the Peak. A cave.)'); }
    if(t>6.2){ s1cap(null); fade(false); s1Go('cave');
      cine(caveAt(-1.2,6.6,1.7),caveAt(-4.4,11.6,.4),4.4,caveAt(1.6,2.6,2.1),caveAt(-1.6,10.4,.6)); }
    return; }
  if(SC.ph==='cave'){ if(t>4.6&&!SC.mute){ SC.mute=true;
      say('',['<i>(Water running down the rock. An old hearth. A pallet of fir branches.)</i>','<i>(It is disgusting. It is yours.)</i>'],()=>s1Finish(false)); } return; } }
function s1CardMove(dt){ const C=SC.card; C.v.y-=1.4*dt; C.v.multiplyScalar(1-dt*.25); C.p.addScaledVector(C.v,dt); C.r.x+=dt*5.2; C.r.y+=dt*3.1;
  S1_CARD.position.copy(C.p); S1_CARD.rotation.set(C.r.x,C.r.y,0); }
// the vegetable seller of the Low (15.5) : the hero answers with his hands only
function s1Vendor(done){ const n=DUNMERE.npcs.vendor, V=n?n.name:'Vegetable seller';
  const seq=[[V,'You took the convoy all the way here for... what, exactly?'],['','<i>(You rub your thumb against your fingers : money.)</i>'],[V,'Doing what job?'],['','<i>(You shrug.)</i>'],
    [V,'And where are you staying?'],['','<i>(You point up the hill, at the foot of the Peak.)</i>'],[V,'...There? Good luck with the dogs.']];
  let i=0; const next=()=>{ if(!SC.on) return; if(i>=seq.length){ done(); return; } const [w,l]=seq[i++]; say(w,[l],next); }; next(); }
function s1Finish(skip){ if(!SC.on) return; SC.on=false;
  if(UI.dlg){ UI.dlg=null; $('dlg').classList.remove('on'); }
  s1cap(null); $('s1name').classList.remove('on'); $('s1skip').style.display='none'; S1_TRUCK.visible=false; S1_CARD.visible=false;
  if(skip||!SC.cap){ spawnPlayer(); player.prev.copy(player.pos); }
  S.nightTarget=1; S.nightK=Math.max(S.nightK,skip?1:S.nightK); S.autoNight=false; player.g.visible=true; S.st.scene=true;
  endCine(); fade(false); GAME.state='play'; cam.yaw=player.h; cam.pos.set(player.pos.x-Math.sin(cam.yaw)*6,player.pos.y+3,player.pos.z-Math.cos(cam.yaw)*6); cam.look.copy(player.pos);
  renderGoals(); renderInv(); renderLife(); renderMoney();
  setTimeout(()=>msg('<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">FIRST GOAL</small><br>Fetch your sewing machine.<br><small style="font-size:12px;opacity:.7">J · journal</small>',4.5),skip?900:300); }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); sceneTick(dt); kingFlagTick(); }; }

// ----- 20_world8.js
// ===================== 20 WORLD 8 : step 8 ("Le reste de l'île"), the shared part. The ground past Blackwood (biomeH, called by
// 02_terrain.js while it builds the height grid), the biomes' roads, pads and ground colours, each biome's light, fog and sky (16.4),
// the zone names, the far mountains, and the small helpers every biome's creatures use.
// IMPORTANT : biomeH, landH, biomeRoads, biomePads, biomeTint and biomeMapC run BEFORE this file (from 02 and 07). They are function
// declarations and read only 01e constants ; what they keep goes in 'var' slots (a 'const' here is not ready yet when they run).
var BIOME_R, BIOME_TINT;
function boxK(x,z,b,e){ return smooth((x-b.x0)/e)*smooth((b.x1-x)/e)*smooth((z-b.z0)/e)*smooth((b.z1-z)/e); }
function segDT(x,z,a,b){ const vx=b[0]-a[0], vz=b[1]-a[1], L=vx*vx+vz*vz||1, t=clamp(((x-a[0])*vx+(z-a[1])*vz)/L,0,1); return [Math.hypot(x-a[0]-vx*t,z-a[1]-vz*t),t]; }
// ---------- the ground. Blackwood keeps its doc north and doc south rims ; its doc east edge is now a thick wall of rock with one gap
function biomeH(x,z,h){
  if(z>-498&&x>-598) return h;
  if(z<-500) h+=(60*smooth((-x-296)/16)+45*smooth((x-266)/14))*(1-smooth((-z-812)/6));
  const far=Math.max(smooth((-z-816)/6),smooth((-x-604)/8)); if(far<=0) return h;
  return lerp(h,landH(x,z,true),far); }
// the land past the old valley : closed rock, the biome boxes, the passes. pass=false : without the passes (their own end heights)
function landH(x,z,pass){
  const n=fbm2(x*.012+11,z*.012-4), n2=fbm2(x*.045+3,z*.045+8);
  let h=72+n*34+(n2-.5)*6;                                          // the closed rock
  h=lerp(h,-6,Math.max(smooth((z-150)/40),smooth((x-288)/12),smooth((-z-1286)/12)));   // the rock goes down into the sea at the edges
  let k;
  if((k=boxK(x,z,MOOR,14))>0){ let m=19+(n-.5)*16+(n2-.5)*3;       // the Moor : low rolling heath
    { const d=Math.hypot(x-MILL.x,z-MILL.z); m+=MILL.hill*(1-smooth((d-MILL.r*2.2)/16)); }   // Creakwind Mill's butte
    { const d=Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z), a=Math.atan2(x-QUEENHILL.x,z-QUEENHILL.z), g=Math.abs(angDiff(a,QUEENHILL.gate));   // the Queen's anthill : a ring with a crater, open at the gate
      const dr=d-QUEENHILL.r*.72, ring=(1-smooth((Math.abs(dr)-QUEENHILL.r*.12)/(QUEENHILL.r*(dr>0?.5:.3))))*smooth((g-.16)/.14); m+=QUEENHILL.h*ring; if(d<QUEENHILL.r*.6) m=lerp(m,m-1.2,1-smooth(d/(QUEENHILL.r*.5))); }
    m=lerp(m,-6,smooth((x-MOOR_SEA_X)/34)); m=lerp(m,-6,smooth((EAST_SEA_Z-z)/30)); h=lerp(h,m,k); }
  if((k=boxK(x,z,MIRE,16))>0){ let m=4.6+(n2-.5)*1.4;             // the Mire : a knee-deep basin under MIRE_WATER (its water is 22_mire.js's)
    for(const C of MIRE_CHANNELS) for(let i=0;i<C.length-1;i++){ const [d]=segDT(x,z,C[i],C[i+1]); if(d<9) m=lerp(m,3.4,1-smooth((d-3)/6)); }   // deep channels (waist deep : eels, leeches)
    for(const P of [TOADPOND,STILLWATER,MAPMAKER_BOAT]){ const d=Math.hypot(x-P.x,z-P.z); if(d<P.r+6) m=lerp(m,3.2,1-smooth((d-P.r*.6)/(P.r*.4+4))); }
    { const d=Math.hypot(x-STEWPOOL.x,z-STEWPOOL.z); if(d<STEWPOOL.r+8) m=lerp(m,4.9,1-smooth((d-STEWPOOL.r)/6)); }   // Big Stew's mud pool : flat
    for(const [ix,iz,ir] of MIRE_ISLES){ const d=Math.hypot(x-ix,z-iz); if(d<ir+10) m=Math.max(m,lerp(7.6+(n2-.5),m,smooth((d-ir+2)/8))); }
    m=Math.max(m,lerp(m,7,smooth((x-MIRE.x1+10)/8)));               // the bank at the end of the Moor road
    h=lerp(h,m,k); }
  if((k=boxK(x,z,RFOREST,16))>0) h=lerp(h,32+(n-.5)*22+(n2-.5)*3,k);   // the Random Forest : rolling woodland, higher up
  if((k=boxK(x,z,UNDERGROUND,18))>0){ const w=clamp((-684-x)/250,0,1); let m=28-18*w+(n-.5)*8+(n2-.5)*2;   // the Underground : a closed cave, going down from the mine (top) to the black pits
    { const d=Math.hypot(x-UG_BORER.x,z-UG_BORER.z); if(d<UG_BORER.r+10) m=lerp(12,m,smooth((d-UG_BORER.r)/10)); }
    { const d=Math.hypot(x-CANDLEMOSS.x,z-CANDLEMOSS.z); if(d<CANDLEMOSS.lake+6) m-=3*(1-smooth((d-CANDLEMOSS.lake*.7)/6)); }
    for(const [px,pz,pr] of UG_PITS){ const d=Math.hypot(x-px,z-pz); if(d<pr+3) m=lerp(-40,m,smooth((d-pr)/3)); }
    h=lerp(h,m,k); }
  if((k=boxK(x,z,BLOODQ,14))>0){ let m=38+(n-.5)*14+(n2-.5)*3;   // the Blood Quarter : red rolling ground, a little above the forest
    for(const P of [KHEMCAMP,WALKTREE]){ const d=Math.hypot(x-P.x,z-P.z); if(d<P.r+14) m=lerp(38,m,smooth((d-P.r)/14)); }
    h=lerp(h,m,k); }
  if((k=boxK(x,z,WPEAKS,16))>0){ const n3=fbm2(x*.028-7,z*.028+5); let m=62+(n-.5)*22+(n2-.5)*4+Math.max(0,n3-.56)*150;   // the Whitepeaks : a snow plateau, white hills, and mountains doc north and doc west
    const ed=Math.min(x-WPEAKS.x0,WPEAKS.z1-z); m+=92*(1-smooth(ed/64));
    { const d=Math.hypot(x-FROZEN_LAKE.x,z-FROZEN_LAKE.z); if(d<FROZEN_LAKE.r+16) m=lerp(WP_ICE_Y-.06,m,smooth((d-FROZEN_LAKE.r)/16)); }   // the frozen lake : flat ice (the mesh is 26_whitepeaks.js's)
    for(const P of [FROSTSPIRE,SNOWDRIFT,COLDWATCH]){ const d=Math.hypot(x-P.x,z-P.z); if(d<40) m=lerp(Math.min(m,66),m,smooth((d-18)/22)); }
    h=lerp(h,m,k); }
  if((k=boxK(x,z,RUINS,16))>0){ let m=30+(n-.5)*5+(n2-.5)*1.2;   // the Ruins : flat old concrete, a little broken
    if(boxK(x,z,RU_CITY,10)>0||boxK(x,z,RU_FACTORY,10)>0) m=lerp(m,30+(n2-.5)*.4,.85);
    { const d=Math.hypot(x-RU_HANGAR.x,z-RU_HANGAR.z); if(d<12) m+=5*(1-smooth((d-2)/10)); }   // Rivet's scrap heap
    { const d=Math.hypot(x-RU_PORTAL.x,z-RU_PORTAL.z); if(d<26) m=lerp(30,m,smooth((d-16)/10)); }
    h=lerp(h,m,k); }
  if(pass) for(const P of BIOME_PASSES){ const [d,t]=segDT(x,z,P.a,P.b); if(d>P.w+10) continue;
    if(P._h0==null){ P._h0=P.h0??landH(P.a[0],P.a[1],false); P._h1=P.h1??landH(P.b[0],P.b[1],false); }
    const ph=lerp(P._h0,P._h1,smooth(t)), kk=1-smooth((d-P.w)/10); if(ph<h) h=lerp(h,ph,kk); }
  return h; }
// is (x,z) in the land past the old valley (where the biome colours and the minimap colours take over)
function farLand(x,z){ return z<-816||x<-604; }
// ---------- roads and streams (from 02, before the road buckets). A stream is a 'brook' : a groove with no ribbon, always going down
function biomeRoads(){ BIOME_R={};
  const stream=(pts,name)=>{ const r=addRoad(pts,3,'brook',name); let lo=1e9; for(const p of r.pts){ lo=Math.min(lo,p.h); p.h=lo-1.3; } return r; };
  BIOME_R.moorA=stream(MOORSTREAM_A,'the moor stream'); BIOME_R.moorB=stream(MOORSTREAM_B,'the moor stream'); }
// ---------- pads (from 02, before the height grid)
function biomePads(){
  addPad(GREYFELL.x,GREYFELL.z,24,24,0,1,9);                                       // Greyfell Tower (the demo's ruin, moved)
  { const P=BLIGHTFIELD; addPad(P.x,P.z,26,22,P.ry,1,7); }                          // Blightfield Farm : the yard
  addPad(MILL.x,MILL.z,14,14,0,1,8);                                                // Creakwind Mill, on its butte
  addPad(MILLSTONE.x,MILLSTONE.z,12,12,0,1,6,PADS[PADS.length-1].h);
  addPad(SHEPHERD_RING.x,SHEPHERD_RING.z,30,30,0,1,8);                            // the Stone Shepherd's ring
  addPad(HARL_MILL.x,HARL_MILL.z,16,16,0,1,14,landH(HARL_MILL.x,HARL_MILL.z,true)-HARL_MILL.dip);   // Widow Harl's hollow
  addPad(MEGATREE.x,MEGATREE.z,MEGATREE.r*2,MEGATREE.r*2,0,1,12,32);
  addPad(CRIMSON_KEEP.x,CRIMSON_KEEP.z,44,52,0,1,12); addPad(REDMOURN.x,REDMOURN.z,30,30,0,1,10); addPad(SAP_PRESS.x,SAP_PRESS.z,22,18,0,1,8); addPad(CARMINE.x,CARMINE.z,16,16,0,1,8);   // the Blood Quarter's places
  for(const [x,z,ry] of BLOOD_HUTS) addPad(x,z,9,9,ry,1,5);
  for(const gz of BQ_GATES) addPad(BQ_WALL_X,gz,16,14,0,1,8);
  addPad(SNOWDRIFT.x,SNOWDRIFT.z,18,16,.4,1,8); addPad(FROSTSPIRE.x,FROSTSPIRE.z,34,34,0,1,10); addPad(COLDWATCH.x,COLDWATCH.z,28,24,0,1,10); addPad(FROSTHOLD.x,FROSTHOLD.z,22,22,0,1,10);   // the Whitepeaks' places
  for(const C of WP_CAVES) addPad(C.x,C.z,16,16,C.ry,1,8);
  { const g=landH(ULFEN.x,ULFEN.z,true); addPad(ULFEN.x,ULFEN.z,12,12,0,1,6,g); addPad(ULFEN.x,ULFEN.z,7,7,0,.2,2,g-3.2); } }   // Ulfen's Den : a room dug under the snow              // the Mega Tree's clearing                            // the Stone Shepherd's ring
// ---------- ground colours (from 02's colour loop)
// where the slope must not turn the ground to grey rock (the anthills are steep earth)
function biomeNoRock(x,z){ const d=Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z); return 1-smooth((d-QUEENHILL.r*1.05)/6); }
function biomeTint(c,x,z,h,n,n2){ if(Math.hypot(x-PEAK.x,z-PEAK.z)<PK.r_foot+8||(x>-1012&&x<-750&&z>-262&&z<-140)){ peakTint(c,x,z,h,n2); return; }
  if(!farLand(x,z)&&!(z<-780&&Math.abs(x-126)<20)) return;
  if(!BIOME_TINT){ const C=v=>new THREE.Color(v); BIOME_TINT={rock:C(0x3e3a40),rock2:C(0x4c4648),heather:C(0x5a3e5e),dead:C(0x7a7650),heath:C(0x4e5038),ochre:C(0x8a5a34),sand:C(0x8a7a58),
    mud:C(0x1e2418),weed:C(0x4a6a24),bank:C(0x2e3424),moss:C(0x3e4a2c),leaf:C(0x2a3a1c),leaf2:C(0x3a4a20),ug:C(0x2e2620),ug2:C(0x1e1814),blood:C(0x6a1418),blood2:C(0x5a1e1a),sap:C(0x9a1a1a),snow:C(0xd8e4f0),snow2:C(0xb4c4d8),ice:C(0x8fd8e8)}; }
  const T=BIOME_TINT, far=Math.max(smooth((-z-812)/10),smooth((-x-600)/10)); if(far<=0) return;
  c.lerp(n2>.5?T.rock:T.rock2,far*.9);
  let k;
  if((k=boxK(x,z,MOOR,14))>0){ const m=n2>.62?T.heather:n>.52?T.dead:n2<.36?T.heather:T.heath; c.lerp(m,k*.92);
    const dq=Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z); if(dq<QUEENHILL.r*1.15) c.lerp(T.ochre,k*(1-smooth((dq-QUEENHILL.r)/(QUEENHILL.r*.2)))*.85); }
  if((k=boxK(x,z,MIRE,16))>0) c.lerp(h<5.4?(n2>.55?T.weed:T.mud):n2>.5?T.moss:T.bank,k*.92);
  if((k=boxK(x,z,RFOREST,16))>0) c.lerp(n2>.55?T.leaf2:T.leaf,k*.9);
  if((k=boxK(x,z,UNDERGROUND,18))>0) c.lerp(n2>.5?T.ug:T.ug2,k*.95);
  if((k=boxK(x,z,BLOODQ,14))>0) c.lerp(n2>.66?T.sap:n2>.45?T.blood:T.blood2,k*.95);
  if((k=boxK(x,z,RUINS,16))>0){ if(!T.ruC){ T.ruC=new THREE.Color(0x6e6a62); T.ruC2=new THREE.Color(0x5a5650); T.ruR=new THREE.Color(0x6a5444); T.ruI=new THREE.Color(0x3e5230); }
    c.lerp(n2>.66?T.ruI:n>.68?T.ruR:n2>.42?T.ruC:T.ruC2,k*.97); }
  if((k=boxK(x,z,WPEAKS,16))>0){ c.lerp(n2>.58?T.snow2:T.snow,k*.97); if(Math.hypot(x-FROZEN_LAKE.x,z-FROZEN_LAKE.z)<FROZEN_LAKE.r+2) c.lerp(T.ice,k*.8); }
  if(h<3.2&&(x>200||z<-1200)) c.lerp(T.sand,smooth((3.2-h)/1.6)); }
// the minimap's ground colour past the old valley (07_ui.js) : null = keep the usual one
function biomeMapC(x,z,h){ if(Math.hypot(x-PEAK.x,z-PEAK.z)<PK.r_foot+4||(x>-1012&&x<-750&&z>-262&&z<-140)) return h>260?[214,220,232]:h>166?[120,110,100]:h>104?[150,150,140]:[200,206,214];
  if(!farLand(x,z)||h<.2) return null;
  if(boxK(x,z,MOOR,14)>.5) return [78,62,70]; if(boxK(x,z,MIRE,16)>.5) return [34,52,30]; if(boxK(x,z,RFOREST,16)>.5) return [30,56,30];
  if(boxK(x,z,UNDERGROUND,18)>.5) return [20,16,14]; if(boxK(x,z,BLOODQ,14)>.5) return [96,26,28]; if(boxK(x,z,RUINS,16)>.5) return boxK(x,z,RU_CITY,4)>.5?[92,88,80]:[74,70,62]; if(boxK(x,z,WPEAKS,16)>.5) return Math.hypot(x-FROZEN_LAKE.x,z-FROZEN_LAKE.z)<FROZEN_LAKE.r?[120,190,206]:[206,216,228]; return [44,40,46]; }
// ---------- the far mountains (02) had cones standing where the new land is : rebuilt past the new edge of the grid
(function farMountains8(){ const geos=[], top=new THREE.Color(1,1,1), base=new THREE.Color(.62,.6,.7), RSd=(i)=>((i*7919)%97+97)%97/97;
  const cone=(x,z,r,h,seg=9)=>{ const g=new THREE.ConeGeometry(r,h,seg,6,true); jitter(g,r*.12); g.translate(x,h/2-30,z); const p=g.attributes.position, cl=new Float32Array(p.count*3), cc=new THREE.Color();
    for(let i=0;i<p.count;i++){ cc.copy(base).lerp(top,clamp((p.getY(i)+30)/h,0,1)); cl[i*3]=cc.r; cl[i*3+1]=cc.g; cl[i*3+2]=cc.b; } g.setAttribute('color',new THREE.BufferAttribute(cl,3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); geos.push(g.index?g.toNonIndexed():g); };
  for(let z=-1250;z<=250;z+=110) cone(WX0-170+RSd(z)*40,z,160,170+RSd(z+3)*120);   // doc north : the Blood Quarter's and the Whitepeaks' heights, far behind
  cone(WX0-260,-300,240,420,11); cone(WX0-200,-800,200,300);
  const old=FARMTN.geometry; FARMTN.geometry=mergeGeometries(geos); old.dispose(); })();

// ---------- each biome's light, fog and sky (16.4). Weight = how deep the camera's focus is in the box ; the day/night mix stays the game's
const BIOME_ATMO=[
  {id:'moor',box:MOOR,e:40,fog:[0xa8a080,0x2a3040],dens:[.0058,.0072],sky:0x6e6a80,mist:0x9a9aa0,hemi:.95,moon:.7,top:0x4e4e5a},
];
const BLIND={t:0,col:new THREE.Color(0xd8d4c8),dens:.09};    // flour dust, a summoned fog : you see 5 to 10 m for a few seconds
const _w8c=new THREE.Color(), _w8c2=new THREE.Color();
function biomeWeights(p){ const out={}; for(const A of BIOME_ATMO) out[A.id]=boxK(p.x,p.z,A.box,A.e); return out; }
function biomeAtmo(dt,focus){ const k=smooth(S.nightK||0);
  for(const A of BIOME_ATMO){ const w=boxK(focus.x,focus.z,A.box,A.e); if(w<=.001) continue;
    _w8c.set(A.fog[0]).lerp(_w8c2.set(A.fog[1]),k); scene.fog.color.lerp(_w8c,w); scene.fog.density=lerp(scene.fog.density,lerp(A.dens[0],A.dens[1],k),w);
    if(A.sky!=null){ _w8c.set(A.sky).multiplyScalar(lerp(1,.35,k)); SKYU.hor.value.lerp(_w8c,w*.75); SKYU.mid.value.lerp(_w8c,w*.55); SKYU.cd.value.lerp(_w8c2.set(A.mist??A.sky).multiplyScalar(lerp(.9,.3,k)),w*.6); }
    if(A.stars!=null){ SKYU.stars.value=lerp(SKYU.stars.value,A.stars,w); SKYU.aur.value=lerp(SKYU.aur.value,0,w); }
    hemi.intensity*=lerp(1,A.hemi??1,w); if(A.moon!=null) moon.intensity*=lerp(1,A.moon,w);
    if(A.top!=null){ SKYU.top.value.lerp(_w8c.set(A.top),w); SKYU.mid.value.lerp(_w8c,w); SKYU.hor.value.lerp(_w8c,w); } }
  if(BLIND.t>0){ BLIND.t-=dt; const b=clamp(BLIND.t/.6,0,1); scene.fog.color.lerp(BLIND.col,b*.85); scene.fog.density=lerp(scene.fog.density,BLIND.dens,b); }
  WATERU.fogC.value.copy(scene.fog.color); WATERU.fogD.value=scene.fog.density; }
{ const _ul=updateLights; updateLights=function(dt,focus){ if(GAME.state!=='title') biomeAtmo(dt,focus); return _ul(dt,focus); }; }
// ---------- The Peak and Summit Road (7.10) : 02's valleyH calls this last, after the chain and the old Peak mound. Only 01e's numbers here (it runs at load)
// the ledge road : which turn of it is nearest to (x,z), and how far across it you are (off > 0 : the outer side, the drop)
function pkRamp(x,z){ const dx=x-PEAK.x, dz=z-PEAK.z, r=Math.hypot(dx,dz); if(r>PK.ramp_r0+PK.half+3||r<PK.ramp_r1-PK.half-3) return null;
  const a=(((Math.atan2(dz,dx)-PK.a0)%6.2832)+6.2832)%6.2832, A=PK.turns*6.2832; let best=null;
  for(let k=0;k<3;k++){ const th=a+k*6.2832; if(th>A) break; const u=th/A, off=r-lerp(PK.ramp_r0,PK.ramp_r1,u); if(!best||Math.abs(off)<Math.abs(best.off)) best={u,off}; }
  return best; }
function pkRampH(u){ const r0=PK.ramp_r0, r1=PK.ramp_r1; return PK.ramp_h0+(PK.ramp_h1-PK.ramp_h0)*(r0*u-(r0-r1)*u*u/2)/((r0+r1)/2); }   // the height grows with the distance walked : one even slope (0.5) all the way up
function peakH(x,z,h){ const dx=x-PEAK.x, dz=z-PEAK.z, r=Math.hypot(dx,dz);
  if(x>-1012&&x<-750&&z>-262&&z<-140) h=srLand(x,z,h);
  if(r>PK.r_foot+6) return h;
  const a=Math.abs(((Math.atan2(dz,dx)-PK.a0+9.4248)%6.2832)-3.1416), sec=1-smooth((a-1.3)/.25);   // the Foot plateau : only on the doc north face (your cave is on the other side)
  if(sec>0&&r>PK.r_cone-4){ const foot=lerp(PK.h_foot,PK.h_edge,clamp((r-PK.r_cone)/(PK.r_foot-PK.r_cone),0,1))+(fbm2(x*.08,z*.08)-.5)*1.4;
    h=lerp(h,foot,sec*(1-smooth((r-PK.r_foot)/4))); }
  if(r>=PK.r_cone+4) return h;
  const cu=(PK.ramp_r0-r)/(PK.ramp_r0-PK.ramp_r1); let m=Math.min(cu>0?pkRampH(Math.min(1,cu))+5:PK.ramp_h0+5+cu*300,PK.top_h+4)+(fbm2(x*.05+2,z*.05)-.5)*5;   // the cone, too steep to climb, a crown round its top
  const tr=PK.ramp_r1+1;   // the summit plateau reaches the road's end
  if(r<tr) m=PK.top_h+(fbm2(x*.12,z*.12)-.5)*.5; else if(r<tr+1.5) m=lerp(PK.top_h,m,smooth((r-tr)/1.5));
  const R=pkRamp(x,z); if(R){ const rr=lerp(PK.ramp_r0,PK.ramp_r1,R.u), A=PK.turns*6.2832, wide=R.off>0&&PK.land.some(l=>Math.abs(R.u-l)*rr*A<5.5)?PK.land_w:0, o=Math.abs(R.off), hw=PK.half+(R.off>0?wide:0), rh=pkRampH(R.u)+(R.off>0&&!wide?.25:0);
    if(o<hw) m=rh; else if(o<hw+1.4) m=lerp(rh,m,smooth((o-hw)/1.4)); }
  if(sec>0&&r>PK.r_cone-4) m=Math.max(m,h);   // where the road leaves the Foot, the cone never dips under the plateau
  return lerp(m,h,smooth((r-PK.r_cone)/4)); }
// the Peak's colours, by height (7.10) : grass and grey rock at the Foot, brown cliffs, blue ice and snow on the glaciers, black rock at the summit
var PK_TINT;   // var : the terrain is coloured at load, before this line runs
function peakTint(c,x,z,h,n2){ if(!PK_TINT){ const C=v=>new THREE.Color(v); PK_TINT={grass:C(0x6e7a4e),grass2:C(0x8a8a6a),rock:C(0x7a7a78),cliff:C(0x5a5048),cliff2:C(0x6a6056),ice:C(0x7ab0d0),snow:C(0xe2eaf2),black:C(0x2a2a32),rime:C(0xc8ccd8),path:C(0x9a9080),cloudrock:C(0x8a8e96),floor:C(0x3a3e44)}; }
  const T=PK_TINT, dp=Math.hypot(x-PEAK.x,z-PEAK.z), R=dp<PK.r_cone+2?pkRamp(x,z):null, onPath=R&&Math.abs(R.off)<PK.half;
  if(dp>PK.r_foot+2){ if(h<70) c.copy(T.floor); else if(h<104||n2<.45) c.copy(T.cloudrock); else c.copy(n2>.6?T.snow:T.rime); if(h>112&&h<150&&dp>PK.r_foot+8) c.lerp(T.grass,.55); return; }   // Summit Road : grey rock, snow, the isles' tops greener
  if(h<166) c.copy(n2>.55?T.rock:(n2>.42?T.grass2:T.grass));
  else if(h<260) c.copy(n2>.5?T.cliff2:T.cliff);
  else if(h<365) c.copy(n2>.5?T.snow:T.ice);
  else c.copy(n2>.62?T.rime:T.black);
  if(onPath) c.lerp(h<260?T.path:T.snow,.45); }
// Summit Road : two mountains and the ledge along them, then the gorge (a sea of cloud) and its isles, pillars of rock whose feet the cloud hides
function srLand(x,z,h){
  for(const [hx,hz,r,hh] of SR_HILLS){ const d=Math.hypot(x-hx,z-hz); if(d<r*1.7) h=Math.max(h,lerp(hh+(fbm2(x*.06,z*.06)-.5)*14,h,smooth(d/(r*1.7)))); }
  let best=1e9, rh=0; for(let i=0;i<SROAD.length-1;i++){ const [ax,az,ah]=SROAD[i], [bx,bz,bh]=SROAD[i+1], vx=bx-ax, vz=bz-az, t=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz),0,1), d=Math.hypot(x-ax-vx*t,z-az-vz*t); if(d<best){ best=d; rh=lerp(ah,bh,t); } }
  if(best<3.2) h=rh+(fbm2(x*.3,z*.3)-.5)*.3; else if(best<6.5) h=lerp(rh,h,smooth((best-3.2)/3.3));
  const k=boxK(x,z,SR_GORGE,8); if(k>0) h=lerp(h,SR_GORGE.floor+(fbm2(x*.05,z*.05)-.5)*8,k);
  for(const [ix,iz,r,top] of SR_ISLES){ const d=Math.hypot(x-ix,z-iz); if(d<r) h=top+.6*(1-(d/r)**2)+(fbm2(x*.2,z*.2)-.5)*.4; else if(d<r+2.5) h=Math.max(h,lerp(top,SR_GORGE.floor,smooth((d-r)/2.5))); }
  return h; }
// ---------- zone names : the biomes, then the old ones (the valley's doc south band was called 'the Moor' in the demo : it is the South Downs now)
const ZONES8=[];   // {name, test(p)} : the biome files add theirs, the first match wins
{ const _zn=zoneName; zoneName=function(p){ for(const Z of ZONES8) if(Z.test(p)) return Z.name; const n=_zn(p); return n==='THE MOOR'?'THE SOUTH DOWNS':n; }; }
ZONES8.push({name:'BLACKWOOD',test:p=>p.z<-806&&p.z>-834&&Math.abs(p.x-126)<16});

// ---------- the creatures' shared bits (on top of 06c's vSpawn, vMelee, vSign...)
// a balance entry may give a difficulty range : each one placed gets its own difficulty inside it (edge of the biome low, deep high)
function bStats(key,diff){ const B=BAL.creatures[key]; if(diff==null||B.health) return creatureStats(key); const d0=B.difficulty; B.difficulty=Math.round(diff); const st=creatureStats(key); B.difficulty=d0; return st; }
function bSpawn(kind,key,g,x,z,o={}){ const [px,pz]=vFree(x,z,o.rad||.6); const c=vSpawn(kind,key,g,px,pz,o); if(o.diff!=null){ const st=bStats(key,o.diff); c.hp=c.max=st.health; c.def=st.defense; c.diff=Math.round(o.diff); } return c; }
// how deep (0 at the edge, 1 in the middle) a point is in a box : the difficulty goes from the biome's edge value to its deep value
function bDepth(x,z,b){ const m=Math.min(x-b.x0,b.x1-x,z-b.z0,b.z1-z), r=Math.min(b.x1-b.x0,b.z1-b.z0)/2; return clamp(m/r,0,1); }
function bDiff(key,depth){ const R=BAL.creatures[key].difficulty_range||[BAL.creatures[key].difficulty,BAL.creatures[key].difficulty]; return lerp(R[0],R[1],depth); }
// a ground attack announced by a ring that fills (10.9.7 : never less than 0.4 s). Owned by a creature, ticked by it
function bAoe(c,x,z,r,wind,dmg,min,o={}){ (c.aoes=c.aoes||[]).push({x,z,r,wind,t:wind,dmg,min,o,sign:(c.signs=c.signs||[]).find(s=>!s.visible&&!s.userData.busy)||(()=>{ const s=vSignMake(o.col||0xff7a3a); c.signs.push(s); return s; })()});
  const A=c.aoes[c.aoes.length-1]; A.sign.userData.busy=true; return A; }
function bTickAoe(c,dt){ if(!c.aoes) return; for(let i=c.aoes.length-1;i>=0;i--){ const A=c.aoes[i]; A.t-=dt; vSignShow(A.sign,A.x,A.z,A.r,1-A.t/A.wind);
    if(A.t<=0){ A.sign.visible=false; A.sign.userData.busy=false; c.aoes.splice(i,1);
      const p=V3(A.x,hAt(A.x,A.z)+.3,A.z); burst(p,A.o.col||0xff7a3a,40,6,.8); SHAKE=Math.max(SHAKE,dxz(player.pos,p)<A.r+6?.6:.15);
      if(!c.dead&&dxz(player.pos,p)<A.r&&!player.iframe&&!(A.o.jump&&player.hop>.5)){ if(hurtPlayer(A.dmg,p,A.min||0)){ if(A.o.fx) A.o.fx(); } }
      if(A.o.then) A.o.then(A); } } }
function bClearAoe(c){ if(c.aoes) for(const A of c.aoes){ A.sign.visible=false; A.sign.userData.busy=false; } c.aoes=[]; }
// the boss bar (the Hollow Rider's), lent to a big one while you fight it
function bBossBar(c,on){ const el=$('boss'); if(!el) return; if(on){ el.classList.add('on'); el.querySelector('.n').textContent=c.bname.toUpperCase(); el.querySelector('i').style.width=Math.max(0,c.hp/c.max*100)+'%'; c.barOn=true; }
  else if(c.barOn){ el.classList.remove('on'); el.querySelector('.n').textContent='THE HOLLOW RIDER'; c.barOn=false; } }
// dead : falls, then comes back after its respawn time once you are away
function bDead(c,dt,away=50,fall=vFall){ c.respawn-=dt; bClearAoe(c); if(c.g.visible) fall(c,dt); if(c.respawn<=0&&dxz(player.pos,c.home)>away){ vRevive(c,c.state0||'idle'); c.angry=false; if(c.onRevive) c.onRevive(c); } }
function bFar(c,show=110){ const d=dxz(c.pos,camera.position); c.g.visible=d<show; return d>show+20&&c.state!=='chase'&&!vBusy(c); }
// a dying Scroll Master or story boss does not die : onDie(c) answers true to keep it standing (it yields instead)
{ const _kc=killCreature; killCreature=function(c){ if(c.onDie&&c.onDie(c)) return; return _kc(c); }; }

// ---------- bodies : the ant (workers, soldiers, the Wingguard, the Queen, the Millgrinder). Unit size : about 2.3 m long, 1 m high
const ANT_G={};
function antGeo(k,f){ return ANT_G[k]||(ANT_G[k]=f()); }
function makeAnt(o){ const g=new THREE.Group(), body=new THREE.Group(), u=g.userData; g.add(body); body.position.y=.62; u.body=body; u.phase=Math.random()*6; u.legs=[]; u.kind='ant';
  const skin=new THREE.MeshLambertMaterial({color:o.col,emissive:new THREE.Color(o.sheen||0x000000),emissiveIntensity:o.sheen?.35:0,flatShading:true});
  const dark=new THREE.MeshLambertMaterial({color:new THREE.Color(o.col).multiplyScalar(.55),emissive:new THREE.Color(0),flatShading:true});
  const eyeM=new THREE.MeshLambertMaterial({color:0x111111,emissive:new THREE.Color(o.eye||0xff3a1a),emissiveIntensity:o.eye?1.4:.6});
  const sph=antGeo('s',()=>new THREE.SphereGeometry(1,10,8)), leg=antGeo('l',()=>{ const c=new THREE.CylinderGeometry(.035,.05,1,5); c.translate(0,-.5,0); return c; });
  const head=new THREE.Group(); head.position.set(0,.12,.86); body.add(head); u.head=head;
  part(sph,skin,0,0,0,head).scale.set(.27,.24,.3);
  for(const s of[-1,1]){ part(sph,eyeM,s*.18,.08,.14,head).scale.setScalar(.07);
    const m=part(antGeo('md',()=>{ const k=new THREE.ConeGeometry(.06,.42,5); k.rotateX(Math.PI/2); k.translate(0,0,.2); return k; }),dark,s*.1,-.1,.2,head); m.rotation.y=-s*.45; (u.mand=u.mand||[]).push(m);
    const an=part(antGeo('an',()=>{ const k=new THREE.CylinderGeometry(.015,.02,.7,4); k.translate(0,.35,0); return k; }),dark,s*.08,.18,.12,head); an.rotation.set(.9,0,-s*.5); }
  part(sph,skin,0,0,.36,body).scale.set(.24,.2,.34);                       // thorax
  part(sph,skin,0,.02,.02,body).scale.set(.1,.1,.12);                      // waist
  const gas=part(sph,skin,0,.14,-.56,body); gas.scale.set(.46,.4,.62); u.gaster=gas;   // abdomen
  part(sph,dark,0,.3,-.56,body).scale.set(.36,.16,.5);
  for(let i=0;i<3;i++) for(const s of[-1,1]){ const piv=new THREE.Group(); piv.position.set(s*.16,0,.5-i*.2); body.add(piv);
    const up=part(leg,dark,0,0,0,piv); up.scale.set(1,.55,1); up.rotation.z=s*2.2; const knee=new THREE.Group(); knee.position.set(s*.44,.32,0); piv.add(knee);
    const lo=part(leg,dark,0,0,0,knee); lo.scale.set(1,.95,1); lo.rotation.z=-s*.28; piv.rotation.y=s*(i-1)*.5; u.legs.push({piv,s,i,ry:piv.rotation.y}); }
  if(o.wings){ const wm=new THREE.MeshLambertMaterial({color:0x3a1a5a,emissive:new THREE.Color(0x5a2a8a),emissiveIntensity:.5,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false});
    u.wings=[]; for(let i=0;i<4;i++){ const s=i%2?1:-1, w=new THREE.Group(); w.position.set(s*.12,.22,.42-(i>1?.2:0)); body.add(w);
      const m=part(antGeo('wg',()=>{ const p=new THREE.PlaneGeometry(1.3,.36); p.translate(.65,0,0); p.rotateX(-Math.PI/2); return p; }),wm,0,0,0,w,false); m.scale.x=s*(i>1?.8:1); u.wings.push({w,s}); } }
  if(o.crown){ for(let i=0;i<7;i++){ const a=i/7*6.28; part(antGeo('cr',()=>new THREE.ConeGeometry(.04,.22,4)),eyeM,Math.sin(a)*.17,.25,Math.cos(a)*.17,head); } }
  g.scale.setScalar(o.s); return g; }
function animAnt(g,speed,dt,t,pose=0){ const u=g.userData; u.phase+=dt*(2+speed*3.4/Math.max(.6,g.scale.x)); const k=Math.min(1,speed/2);
  for(const L of u.legs){ const p=u.phase+(L.i%2?Math.PI:0)+(L.s>0?Math.PI:0); L.piv.rotation.y=L.ry+Math.sin(p)*.42*k*L.s; L.piv.rotation.z=Math.max(0,Math.cos(p))*.25*k*L.s; }
  u.body.position.y=.62+Math.abs(Math.sin(u.phase))*.03*k; u.body.rotation.x=lerp(u.body.rotation.x,-pose*.5,Math.min(1,dt*8));
  if(u.mand){ const m=u.bite?.8+Math.sin(t*30)*.3:.4+Math.sin(t*2+u.phase)*.05; u.mand[0].rotation.y=m; u.mand[1].rotation.y=-m; }
  u.gaster.rotation.x=Math.sin(t*1.3+u.phase)*.06;
  if(u.wings) for(const W of u.wings) W.w.rotation.z=W.s*(Math.sin(t*38+(W.s>0?0:1))*.5+.15); }
function bAntFall(c,dt){ const g=c.g; c.dT+=dt; g.rotation.z=lerp(g.rotation.z,Math.PI*.95,Math.min(1,dt*6)); if(c.dT>1.4) g.position.y-=dt*.25*g.scale.x; if(c.dT>1.6&&c.dT<1.7) dissolve(c.pos.clone().add(V3(0,.3,0)),c.fadeC||0x8a5a34,24); if(c.dT>2.2) g.visible=false; }
// the Hollow Rider (08_game.js) rides the Moor's stretch of the Moor road, not the Blackwood stretch (step 8)
var RIDER_P; function riderPath(){ return RIDER_P||(RIDER_P=MOORROAD.pts.filter(p=>p.z<-860)); }
// ---------- test hook : ?w8=x,z,yaw[,night] puts the hero there once the game runs (for screenshots and probes)
{ const q=new URLSearchParams(location.search).get('w8'); if(q) for(const ms of [400,1600]) setTimeout(()=>{ const [x,z,yaw,nt]=q.split(',').map(Number); player.pos.set(x,hAt(x,z),z); player.h=yaw||0; cam.yaw=player.h;
    cam.pos.set(x-Math.sin(cam.yaw)*8,player.pos.y+5,z-Math.cos(cam.yaw)*8); cam.look.copy(player.pos); camera.position.copy(cam.pos); farCullTick(cam.pos); if(nt){ S.nightTarget=S.nightK=1; } },ms); }
// vMelee (06c) with a turn speed and a callback when the blow lands (poison, push...)
function bMelee(c,dt,o,dx,dz,d){
  if(c.state==='wind'){ vFace(c,dx,dz,dt,o.turn||8); if(c.t<=0){ c.state='strike'; c.t=o.strike; c.hit=false; } return 0; }
  if(c.state==='strike'){ if(o.lunge) moveCreature(c,Math.sin(c.h),Math.cos(c.h),o.lunge,dt,c.rad); if(!c.hit&&c.t<o.strike*.5){ c.hit=true; const dd=Math.hypot(player.pos.x-c.pos.x,player.pos.z-c.pos.z), fr=((player.pos.x-c.pos.x)*Math.sin(c.h)+(player.pos.z-c.pos.z)*Math.cos(c.h))/(dd||1)>.2;
      if(dd<o.reach+.35+(c.rad>1?c.rad*.5:0)&&fr&&!player.iframe&&hurtPlayer(o.dmg,c.pos,o.min||0)&&o.onHit) o.onHit(c); }
    if(c.t<=0){ c.state='recover'; c.t=o.rec||.4; c.cd=o.cd+Math.random()*.5; } return o.lunge||0; }
  if(c.state==='recover'){ if(c.t<=0) c.state='chase'; return 0; }
  c.state='chase'; if(d>o.reach*.8){ if(o.speed){ moveCreature(c,dx,dz,o.speed,dt,c.rad); vFace(c,dx,dz,dt,o.turn||8); } return o.speed||0; }
  vFace(c,dx,dz,dt,o.turn||8); if(c.cd<=0){ c.state='wind'; c.t=o.wind; if(o.onWind) o.onWind(c); } return 0; }
// the big ones do not flinch at every hit (10.9.6) : c.noFlinch sends the hit to c.onHit instead of 06c's vHit
{ const _ap=addPoise; addPoise=function(c,sw,max){ if(c.noFlinch){ c.seen=true; c.angry=true; if(c.onHit) c.onHit(c,sw); return false; } return _ap(c,sw,max); }; }
// a charged hit breaks a big one's announced attack (10.9.6) : the default onHit of the bosses
function bStaggerOnCharged(c,sw){ if(sw&&sw.charged&&/wind$/.test(c.state)){ bClearAoe(c); c.state='stagger'; c.t=.9; SFX.growl(); msg(c.bname+' reels !',1.2); } }
function st8(){ if(!S.st.step8) S.st.step8=JSON.parse(JSON.stringify(S_ST_DEFAULTS.step8)); return S.st.step8; }
// a person standing in a biome (04d's npc() lives inside its own block) : a body, a solid, a talk spot
function npc8(name,look,x,z,h,r=2.4){ const g=makeFolk(look), gy=hAt(x,z); g.position.set(x,gy,z); g.rotation.y=h; if(typeof compactRig==='function') compactRig(g); scene.add(g);
  const n={name,g,solid:addSolid(x,z,.8,.8)}; n.talk=addInteract({pos:V3(x,gy,z),r,label:()=>'Talk to '+name,act:()=>{}}); return n; }
{ const q=new URLSearchParams(location.search).get('w8eval'); if(q) setTimeout(()=>{ try{ console.log('W8EVAL '+JSON.stringify(eval(q))); }catch(e){ console.log('W8EVAL error '+e.message); } },+(new URLSearchParams(location.search).get('w8t')||900)); }

// ----- 21_moor.js
// ===================== 21 MOOR : The Moor (7.2). Doc east of Blackwood, out through the one gap in its wall, down to the sea.
// Heather and dead grass, standing stones, a pale mist ; the old road, the stone bridge over the stream, Creakwind Mill on its butte,
// Blightfield Farm (a merchant), Greyfell Tower (the demo's ruin, moved here, with the Bog Brute) and the ants : the Queen's big anthill,
// smaller hills with their workers, soldier ants, the Wingguards. Level 28 at the edge to 42 deep. The ground is 20_world8.js's.
ZONES8.unshift({name:'GREYFELL TOWER',test:p=>Math.hypot(p.x-GREYFELL.x,p.z-GREYFELL.z)<24},
  {name:'THE QUEEN\'S HILL',test:p=>Math.hypot(p.x-QUEENHILL.x,p.z-QUEENHILL.z)<QUEENHILL.r+6},
  {name:'CREAKWIND MILL',test:p=>Math.hypot(p.x-MILL.x,p.z-MILL.z)<22},
  {name:'BLIGHTFIELD FARM',test:p=>Math.hypot(p.x-BLIGHTFIELD.x,p.z-BLIGHTFIELD.z)<24});
ZONES8.push({name:'THE MOOR',test:p=>boxK(p.x,p.z,MOOR,14)>.5});
FABRICS.antchitin={n:'Ant Chitin',c:0x6a3a1e,r:1,say:'Hard, brown, light. Ant plates.'};
FABRICS.wgstinger={n:'Wingguard Stinger',c:0x3a1a5a,r:3,say:'A black needle as long as your hand. For the Queen\'s Stinger.'};
FABRICS.grindmandible={n:'Grinder Mandible',c:0x4a2a14,r:3,say:'A jaw as big as a scythe, white with flour.'};
Object.assign(VDOT,{workerant:'#c89050',soldierant:'#e05a3a',wingguard:'#b07cff',antqueen:'#ff9a2e',millgrinder:'#e8e0c8',stoneshepherd:'#9a9aa0'});
const MOOR8={workers:[],soldiers:[],hills:[],stream:[],sails:null,stone:null,crows:null};
const MOORMAT={ochre:new THREE.MeshLambertMaterial({color:0x8a5a34,flatShading:true}),hole:MC(0x140c08),ivy:new THREE.MeshLambertMaterial({color:0x10140e,flatShading:true,side:THREE.DoubleSide}),
  standing:new THREE.MeshLambertMaterial({color:0x5e5a55,flatShading:true}),glyph:glowMat(0x2a2a2e,0xb8c0d0,.7),straw:MC(0x8a7a48),deadcrop:MC(0x5a4a2a),flour:MC(0xd8d2c4),
  water:new THREE.MeshLambertMaterial({color:0x1a2632,emissive:new THREE.Color(0x0c1a24),emissiveIntensity:1,transparent:true,opacity:.86,depthWrite:false}),crow:MC(0x0a0a0c)};
const moorIn=(x,z,k=.9)=>boxK(x,z,MOOR,14)>k&&hAt(x,z)>2.2;
const moorFree=(x,z,c=1.5)=>moorIn(x,z)&&freeGround(x,z,c)&&slopeAt(x,z)<.5&&Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z)>QUEENHILL.r+6;

// ---------- the stream and its water (two pieces : it goes under the bridge)
for(const r of [BIOME_R.moorA,BIOME_R.moorB]){ const pts=r.pts, n=pts.length, pos=[], idx=[];
  for(let i=0;i<n;i++){ const p=pts[i], q=pts[Math.min(i+1,n-1)], o=pts[Math.max(i-1,0)], tx=q.x-o.x, tz=q.z-o.z, tl=Math.hypot(tx,tz)||1, nx=-tz/tl, nz=tx/tl;
    for(const s of[-1.3,1.3]) pos.push(p.x+nx*s,p.h+.55,p.z+nz*s); }
  for(let i=0;i<n-1;i++){ const a=i*2; idx.push(a,a+2,a+1,a+1,a+2,a+3); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,MOORMAT.water); m.renderOrder=1; scene.add(m); farCull(m); MOOR8.stream.push(m); }

// ---------- heather and dead grass : low clumps, instanced
(()=>{ const geo=jitter(new THREE.IcosahedronGeometry(.45,0),.16), mat=new THREE.MeshLambertMaterial({flatShading:true}), N=9000, im=new THREE.InstancedMesh(geo,mat,N);
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*4&&k<N;t++){ const x=RS(MOOR.x0+12,MOOR_SEA_X), z=RS(EAST_SEA_Z,MOOR.z1-12); if(!moorIn(x,z,.85)||hAt(x,z)<2.6||slopeAt(x,z)>.55) continue;
    const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+1) continue; if(padsAt(x,z).some(p=>inPad(p,x,z,p.margin))) continue; if(Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z)<QUEENHILL.r*1.05) continue;
    e.set(0,rnd()*6,0); q.setFromEuler(e); const s=RS(.5,1.2); m4.compose(V3(x,hAt(x,z)-.1,z),q,V3(s*RS(1,1.8),s*RS(.35,.6),s)); im.setMatrixAt(k,m4);
    if(rnd()<.55) c.setHex(0x3e2844).offsetHSL(RS(-.02,.02),RS(-.05,.05),RS(-.06,.04)); else c.setHex(0x5e5a3a).offsetHSL(RS(-.02,.02),RS(-.08,0),RS(-.08,.02)); im.setColorAt(k,c); k++; }
  im.count=k; im.receiveShadow=true; scene.add(im); farCull(im); })();
// a few dead and twisted trees, far apart (the moor is open)
plantForest('dead',scatter(60,{x0:MOOR.x0+20,x1:MOOR_SEA_X-10,z0:EAST_SEA_Z+10,z1:MOOR.z1-20},(x,z)=>moorFree(x,z,3),22),3,c=>c.setHSL(.08,.2,.2));
plantForest('twisted',scatter(26,{x0:MOOR.x0+20,x1:MOOR_SEA_X-10,z0:EAST_SEA_Z+10,z1:MOOR.z1-20},(x,z)=>moorFree(x,z,3)&&x<120,30),3,c=>c.setHSL(RS(.08,.14),.25,RS(.16,.24)));

// ---------- standing stones, alone or in short rows
const MOORSTONES=[];
{ const spots=scatter(42,{x0:MOOR.x0+16,x1:MOOR_SEA_X-8,z0:EAST_SEA_Z+8,z1:MOOR.z1-16},(x,z)=>moorFree(x,z,2.5)&&Math.hypot(x-SHEPHERD_RING.x,z-SHEPHERD_RING.z)>30,14);
  spots.forEach((s,i)=>{ const h=RS(2.2,4.6), w=RS(.8,1.4), d=RS(.5,.8), y=hAt(s.x,s.z); const fr=new Frame(s.x,y,s.z,s.ry);
    fr.geo(G('mstone'+(i%5),()=>jitter(new THREE.BoxGeometry(1,1,1,2,3,1),.12)),MOORMAT.standing,0,h/2-.3,0,RS(-.08,.08),0,RS(-.1,.1),w,h,d);
    addSolid(s.x,s.z,w+.2,d+.2,s.ry,y+h); MOORSTONES.push(s); }); }

// ---------- the anthills : the Queen's (a ring of earth in the ground, 20_world8.js) and the small ones (cones)
function anthill(x,z,h,big=false){ const y=hAt(x,z), r=h*.62, fr=new Frame(x,y,z,RS(0,6));
  fr.geo(G('ahill',()=>{ const P=[]; for(let i=0;i<=10;i++){ const t=i/10; P.push(new THREE.Vector2(Math.max(.02,Math.sqrt(1-t*t*.97)*(1-.3*t)),t)); } return jitter(new THREE.LatheGeometry(P,12),.05); }),MOORMAT.ochre,0,-.4,0,0,0,0,r,h,r);   // a beehive : round shoulders (ref 05)
  for(let i=0;i<4;i++){ const a=i*1.7+.4, k=RS(.25,.6); fr.geo(G('ahole',()=>new THREE.CircleGeometry(.5,8)),MOORMAT.hole,Math.sin(a)*r*Math.sqrt(1-k*k*.97)*(1-.3*k)*1.01,h*k-.4,Math.cos(a)*r*Math.sqrt(1-k*k*.97)*(1-.3*k)*1.01,0,a,0,1.2,1.2,1); }
  addSolid(x,z,r*1.8,r*1.8,0,y+h); MOOR8.hills.push({x,z,r,h}); }
for(const [x,z,h] of ANTHILLS) anthill(x,z,h);
{ const Q=QUEENHILL, y0=hAt(Q.x,Q.z);   // the gate of the Queen's hill : two fire bowls, two posts with skulls of beasts
  for(const s of[-1,1]){ const a=Q.gate+s*.3, x=Q.x+Math.sin(a)*Q.r*1.02, z=Q.z+Math.cos(a)*Q.r*1.02, y=hAt(x,z), fr=new Frame(x,y,z,a);
    fr.cyl(.5,.3,.9,MAT.stone,0,.45,0,8); FIRES.push({x,y:y+1,z,s:.9}); lightSrc(x,y+1.8,z,0xff7a2a,60,2); addSolid(x,z,1.1,1.1); }
  for(let i=0;i<10;i++){ const a=Q.gate+Math.PI+RS(-1.9,1.9), r=Q.r*RS(.75,.95), x=Q.x+Math.sin(a)*r, z=Q.z+Math.cos(a)*r, y=hAt(x,z);   // holes in the ring's flanks
    new Frame(x,y+.05,z,a).geo(G('ahole',()=>new THREE.CircleGeometry(.5,8)),MOORMAT.hole,0,.5,0,-.6,0,0,RS(1.2,2.2),RS(1.2,2.2),1); }
  MOOR8.queenY=y0; }

// ---------- Greyfell Tower : the demo's ruin (04b_nature.js) grown to 18 m, black ivy, a crown of broken merlons, crows
{ const G0=GREYFELL, y=hAt(G0.x,G0.z), fr=new Frame(G0.x,y,G0.z,.3);
  for(let i=0;i<7;i++){ const a=i/7*6.28+.2, h=RS(1.6,3.4); fr.box(1.4,h,1.1,MAT.stone,Math.sin(a)*4.9,14.2+h/2,Math.cos(a)*4.9,1,0,a,0); }   // merlons on the broken top (16 to 18 m)
  for(let i=0;i<26;i++){ const a=RS(0,6.28), yy=RS(.5,14), w=RS(1.2,3.4), h=RS(1.6,5);   // black ivy over the stones
    fr.geo(G('ivy'+(i%3),()=>jitter(new THREE.PlaneGeometry(1,1,3,3),.18)),MOORMAT.ivy,Math.sin(a)*5.12,yy+h/2,Math.cos(a)*5.12,0,a,0,w,h,1,false); }
  const crows=new THREE.Group(); crows.position.set(G0.x,y+19,G0.z);
  for(let i=0;i<9;i++){ const c=new THREE.Group(); part(G('crowB',()=>new THREE.ConeGeometry(.16,.6,5).rotateX(Math.PI/2)),MOORMAT.crow,0,0,0,c,false);
    for(const s of[-1,1]) part(G('crowW',()=>{ const p=new THREE.PlaneGeometry(.7,.28); p.translate(.35,0,0); p.rotateX(-Math.PI/2); return p; }),new THREE.MeshLambertMaterial({color:0x0a0a0c,side:THREE.DoubleSide}),0,0,0,c,false).scale.x=s;
    c.userData={r:RS(5,11),a:RS(0,6.28),s:RS(.4,.8)*(rnd()<.5?1:-1),y:RS(-3,4),ph:RS(0,6)}; crows.add(c); }
  scene.add(crows); MOOR8.crows=crows; }

// ---------- the old stone bridge over the stream : two parapets along the road, the arch's faces go down into the stream's cut
{ const B=MOORBRIDGE, P=MOORROAD.pts; let i=0, bd=1e9; P.forEach((p,j)=>{ const dd=(p.x-B.x)**2+(p.z-B.z)**2; if(dd<bd){ bd=dd; i=j; } });
  const a=P[Math.max(0,i-3)], b=P[Math.min(P.length-1,i+3)], ry=Math.atan2(b.x-a.x,b.z-a.z), y=P[i].h, fr=new Frame(B.x,y,B.z,ry);
  for(const s of[-1,1]){ fr.box(.55,1.1,13,MAT.stone,s*2.85,.45,0,1); fr.box(.7,.25,13.4,MAT.stone,s*2.85,1.05,0,1);
    for(const e of[-1,1]) fr.box(.8,1.6,.8,MAT.stone,s*2.85,.7,e*6.6,1);
    fr.box(.6,2.6,4.2,MAT.stone,s*2.85,-1.4,-4.4,1); fr.box(.6,2.6,4.2,MAT.stone,s*2.85,-1.4,4.4,1); fr.box(.55,.8,4.8,MAT.stone,s*2.85,-.4,0,1); fr.box(.05,1.7,4.6,MAT.dark,s*2.6,-1.6,0,0);
    const c=Math.cos(ry), sn=Math.sin(ry); addSolid(B.x+c*s*2.85,B.z-sn*s*2.85,.6,13.2,ry,y+1.3); } }

// ---------- Creakwind Mill (on its butte) and the big millstone in front : the Millgrinder's nest
{ const M=MILL, y=hAt(M.x,M.z), face=Math.atan2(MOORBRIDGE.x-M.x,MOORBRIDGE.z-M.z), fr=new Frame(M.x,y,M.z,face);
  fr.cyl(3.7,4.6,12,MAT.stone,0,6,0,12,1); fr.cyl(.2,4.9,4.2,MAT.shingle,0,14.1,0,12,1); fr.box(1.6,2.6,.5,MAT.plankD,0,1.3,4.35,1);
  for(const [h,a] of [[5,.9],[8,-.7],[10.5,.3]]) fr.box(.8,1.1,.4,MAT.dark,Math.sin(a)*4.1,h,Math.cos(a)*4.1,0,0,a,0);
  for(let i=0;i<8;i++) fr.box(.9,.6,.6,MOORMAT.flour,RS(-3,3),.3,RS(5,7.5),0,0,RS(0,3),0);   // flour sacks by the door
  addSolid(M.x,M.z,8.6,8.6,0,y+14); lightSrc(M.x+Math.sin(face)*5,y+2.6,M.z+Math.cos(face)*5,0xffb060,30,1.5);
  // the sails : torn, they still turn on their own in the wind (a live group)
  const sails=new THREE.Group(); sails.position.set(M.x+Math.sin(face)*4.6,y+10.2,M.z+Math.cos(face)*4.6); sails.rotation.y=face; const hub=new THREE.Group(); sails.add(hub);
  const cloth=new THREE.MeshLambertMaterial({color:0xb0a488,side:THREE.DoubleSide,flatShading:true});
  part(G('mhub',()=>new THREE.CylinderGeometry(.5,.5,.9,8).rotateX(Math.PI/2)),MAT.beam,0,0,0,hub);
  for(let i=0;i<4;i++){ const arm=new THREE.Group(); arm.rotation.z=i*Math.PI/2; hub.add(arm); part(G('marm',()=>new THREE.BoxGeometry(.3,9,.25).translate(0,4.6,0)),MAT.beam,0,0,.3,arm);
    const cl=part(G('msail'+(i%2),()=>{ const p=new THREE.PlaneGeometry(1.9,6.2,2,5); p.translate(1.1,5.4,0); const a=p.attributes.position; for(let k=0;k<a.count;k++) if(Math.random()<.18) a.setY(k,a.getY(k)-Math.random()*1.5); return p; }),cloth,0,0,.42,arm,false); }
  scene.add(sails); MOOR8.sails=hub;
  // the millstone : lying flat on a stone ring, it turns ; touching it hurts (10.11)
  const S0=MILLSTONE, sy=hAt(S0.x,S0.z), ring=new Frame(S0.x,sy,S0.z,0); ring.cyl(S0.r+.5,S0.r+.7,.6,MAT.stone,0,.3,0,16,1);
  const stone=new THREE.Mesh(G('mstoneW',()=>{ const c=new THREE.CylinderGeometry(S0.r,S0.r,.9,20); return c; }),MAT.stoneW); stone.position.set(S0.x,sy+1.05,S0.z); stone.castShadow=true; scene.add(stone);
  const eye=new THREE.Mesh(G('mstoneE',()=>new THREE.CylinderGeometry(.55,.55,.95,10)),MAT.dark); stone.add(eye); MOOR8.stone=stone; addSolid(S0.x,S0.z,S0.r*1.5,S0.r*1.5,0,sy+1.6); }

// ---------- Blightfield Farm : a low house, a barn, a well, a fenced field of dead crops ; the farmer buys what the Moor gives
{ const F=BLIGHTFIELD, y=hAt(F.x,F.z), fr=new Frame(F.x,y,F.z,F.ry);
  fr.box(9,3.2,6.5,MAT.stoneW,0,1.6,0,1); for(const s of[-1,1]) fr.box(9.8,.35,4.3,MAT.thatch,0,4.15,s*1.65,1,s*.62,0,0); fr.box(9,1.3,.3,MAT.stoneW,0,3.6,0,1);
  fr.box(1.2,2.2,.2,MAT.plankD,0,1.1,3.3,1); fr.box(.9,.9,.2,MAT.dark,2.6,1.8,3.3,0); fr.box(.9,.9,.2,MAT.dark,-2.6,1.8,3.3,0);
  fr.box(7,4.2,9,MAT.plank,-11,2.1,-1,1); for(const s of[-1,1]) fr.box(4.6,.3,9.8,MAT.shingle,-11+s*1.9,5.1,-1,1,0,0,-s*.55);
  fr.cyl(.9,1,.9,MAT.stone,5.5,.45,5,10,1); fr.box(.15,2,.15,MAT.beam,4.8,1.4,5,0); fr.box(.15,2,.15,MAT.beam,6.2,1.4,5,0); fr.box(1.7,.15,.15,MAT.beam,5.5,2.4,5,0);
  addSolid(F.x,F.z,9.4,7,F.ry,y+4.5); { const c=Math.cos(F.ry), s=Math.sin(F.ry); addSolid(F.x-11*c-1*s,F.z+11*s-1*c,7.4,9.4,F.ry,y+5); addSolid(F.x+5.5*c+5*s,F.z-5.5*s+5*c,1.9,1.9,0,y+1); }
  lightSrc(F.x+Math.sin(F.ry)*3.6,y+2.4,F.z+Math.cos(F.ry)*3.6,0xffa050,34,1.4);
  // the field : rows of dead stalks inside a broken fence, doc south of the house
  const fx=F.x+Math.sin(F.ry)*18, fz=F.z+Math.cos(F.ry)*18, ff=new Frame(fx,hAt(fx,fz),fz,F.ry);
  for(let r=-5;r<=5;r++) for(let k=-7;k<=7;k++){ if(rnd()<.3) continue; ff.box(.08,RS(.5,1.2),.08,MOORMAT.deadcrop,k*1.3+RS(-.2,.2),.4,r*1.6,0,RS(-.3,.3),0,RS(-.3,.3)); }
  for(const s of[-1,1]){ for(let k=-10;k<=10;k+=2.5) if(rnd()<.8) ff.box(.14,1.1,.14,MAT.beam,s*11,.5,k,0); ff.box(.08,.1,20,MAT.beam,s*11,.8,0,0,RS(-.05,.05),0,RS(-.04,.04)); }
  // the farmer : buys chitin, stingers and the Millgrinder's jaw (balance.json, shops8)
  const nx=F.x+Math.sin(F.ry)*4.6+Math.cos(F.ry)*1.5, nz=F.z+Math.cos(F.ry)*4.6-Math.sin(F.ry)*1.5;
  const far=npc8('Old Wynn Blight',folkLook('poor'),nx,nz,F.ry,2.6);
  far.talk.label=()=>moorSellable()?'Sell to Old Wynn Blight':'Talk to Old Wynn Blight';
  far.talk.act=()=>{ const n=moorSell(); if(n>0) say('Old Wynn Blight',['Chitin, a stinger... the ants took my field, I\'ll take their shells.','There. '+n+' $ for the lot. Do not tell the Queen.']);
    else say('Old Wynn Blight',['Nothing grows here since the ants came. Only stones and heather.','Bring me what you take off the ants : chitin, stingers. I pay.','And keep off the mill. Something lives under the big stone.']); }; }
function moorSellable(){ const B=BAL.shops8&&BAL.shops8.blightfield; return B?Object.keys(B.buys).some(k=>(S.mat[k]||0)>0):false; }
function moorSell(){ const B=BAL.shops8&&BAL.shops8.blightfield; if(!B) return 0; let n=0; for(const [k,p] of Object.entries(B.buys)){ const c=S.mat[k]||0; if(c>0){ n+=c*p; S.mat[k]=0; } }
  if(n>0){ S.money=(S.money||0)+n; renderMoney(); renderInv(); SFX.loot&&SFX.loot(); } return n; }

// ---------- the Stone Shepherd's ring : nine stones carved with maps, one leans over a stair going down
{ const R=SHEPHERD_RING, y0=hAt(R.x,R.z);
  for(let i=0;i<9;i++){ const a=i/9*6.28, x=R.x+Math.sin(a)*R.r, z=R.z+Math.cos(a)*R.r, y=hAt(x,z), lean=i===0, fr=new Frame(x,y,z,a);
    fr.geo(G('mstone'+(i%5),()=>null),MOORMAT.standing,0,2.2,0,lean?.42:0,0,0,1.5,4.6,.8);
    for(let k=0;k<3;k++) fr.box(.9,.05,.04,MOORMAT.glyph,RS(-.3,.3),RS(1.2,3.6),-.42,0,0,0,RS(-.6,.6));
    if(lean){ fr.box(1.8,.1,2.2,MAT.dark,0,.06,1.6,0); } addSolid(x,z,1.6,.9,a,y+4.6); }
  ZONES8.unshift({name:'THE STONE SHEPHERD\'S RING',test:p=>Math.hypot(p.x-R.x,p.z-R.z)<R.r+4}); }

// =====================================================================================================================
// ---------- the ants
function antClick(c){ if(dxz(c.pos,player.pos)<22) beep(2600,.06,'square',.02,0,.8); }
function antAlarm(c){ const M=VM('workerant'); for(const s of MOOR8.soldiers) if(!s.dead&&dxz(s.pos,c.pos)<M.call_soldiers_m) s.angry=true;
  for(const w of MOOR8.workers) if(!w.dead&&w.hill===c.hill) w.angry=true; if(dxz(c.pos,player.pos)<30){ beep(1900,.08,'square',.025,0,.9); beep(2300,.08,'square',.025,.1,.9); } }
// the shared frame of every ant : dead, far, hurt, then its brain ; then ground, shove, its own attacks, the legs
function antTick(c,dt,t,brain){ const g=c.g, u=g.userData;
  if(c.dead){ if(c.pool){ if(g.visible) bAntFall(c,dt); return; } bDead(c,dt,c.away||45,bAntFall); return; }
  c.t-=dt; c.cd-=dt; if(bFar(c,c.show||110)&&!c.angry) return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let r=[0,0]; u.bite=false;
  if(c.state==='hurt'){ vKnock(c,dt); if(c.t<=0){ c.state='chase'; if(!c.angry){ c.angry=true; if(c.vk==='workerant') antAlarm(c); } } }
  else if(c.state==='stagger'){ vKnock(c,dt); if(c.t<=0) c.state='chase'; }
  else r=brain(c,dt,t,dx,dz,d);
  bTickAoe(c,dt); if(!c.fly) vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.set(c.pos.x,c.pos.y+(c.fly||0),c.pos.z); g.rotation.y=c.h; u.bite=u.bite||vBusy(c); animAnt(g,r[0],dt,t,r[1]); }
function workerBrain(c,dt,t,dx,dz,d){ const B=VB('workerant'), M=B.moves;
  const near=c.hill&&Math.hypot(player.pos.x-c.hill.x,player.pos.z-c.hill.z)<c.hill.r+M.hill_alarm_m;
  if(!c.angry&&near&&vSees(c,M.sight_m,M.leash_m)){ c.angry=true; antAlarm(c); }
  if(c.angry||vBusy(c)||c.state==='recover'){
    if(!vBusy(c)&&c.state!=='recover'&&!vSees(c,M.sight_m*1.8,M.leash_m)){ c.angry=false; c.state='return'; return [0,0]; }
    c.seen=true; const s=bMelee(c,dt,{speed:M.speed_mps,reach:M.bite.reach_m,wind:M.bite.wind_s,strike:.2,dmg:B.attacks.bite,cd:M.bite.cd_s,lunge:3,rec:.4,onWind:antClick},dx,dz,d); return [s,c.state==='wind'?.6:0]; }
  if(c.state==='return'){ if(vHome(c,dt,M.speed_mps)>1.5) return [M.speed_mps,0]; c.state='idle'; c.hp=c.max; c.seen=false; }
  c.state='idle'; return [vWander(c,dt,M.wander_m,1.6),0]; }
function soldierBrain(c,dt,t,dx,dz,d){ const B=VB('soldierant'), M=B.moves, A=M.acid; c.acd=(c.acd??RS(1,A.cd_s))-dt;
  const see=vSees(c,M.sight_m,M.leash_m)||(c.angry&&vSees(c,M.sight_m*1.8,M.leash_m));
  if(c.state==='awind'){ vFace(c,dx,dz,dt,M.turn_per_s); if(Math.random()<dt*30) GLOWP.spawn(c.pos.x+vRS(-.4,.4),c.pos.y+1.2,c.pos.z+vRS(-.4,.4),0,vRS(.4,1.2),0,.4,.14,COL(0x9aff3a).multiplyScalar(2),1,0,0,.95);
    if(c.t<=0){ c.state='recover'; c.t=.5; c.acd=A.cd_s; } return [0,.7]; }
  if(see||vBusy(c)||c.state==='recover'){ c.seen=true;
    if(!vBusy(c)&&c.state!=='recover'&&c.acd<=0&&d>A.range_m[0]&&d<A.range_m[1]){ c.state='awind'; c.t=A.wind_s;   // it rears and aims : the acid lands where you stood (ring, 0.7 s)
      bAoe(c,player.pos.x,player.pos.z,A.radius_m,A.wind_s,B.attacks.acid,0,{col:0x9aff3a,fx:()=>{ addEffect('armor',{pct:A.def_down_pct,s:A.def_down_s}); msg('Acid ! Your defense drops.',1.4); }}); if(d<30) beep(420,.3,'sawtooth',.03,0,1.4); return [0,.7]; }
    if(vBusy(c)||c.state==='recover') return [bMelee(c,dt,{reach:M.shears.reach_m,wind:M.shears.wind_s,strike:.24,dmg:B.attacks.shears,cd:M.shears.cd_s,lunge:2.5,rec:.55,turn:M.turn_per_s},dx,dz,d),c.state==='wind'?.5:0];
    // slow to turn (7.2) : it only walks where it faces, so you can circle it
    c.state='chase'; const dh=angDiff(Math.atan2(dx,dz),c.h); c.h+=clamp(dh,-M.turn_per_s*dt,M.turn_per_s*dt);
    if(d>M.shears.reach_m*.85){ if(Math.abs(dh)<.8){ moveCreature(c,Math.sin(c.h),Math.cos(c.h),M.speed_mps,dt,c.rad); return [M.speed_mps,0]; } return [1.2,0]; }
    if(Math.abs(dh)<.45&&c.cd<=0){ c.state='wind'; c.t=M.shears.wind_s; if(d<25) beep(900,.12,'square',.03,0,.6); } return [0,0]; }
  if(c.state!=='idle'&&vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; if(c.state!=='idle'){ c.state='idle'; c.angry=false; c.hp=c.max; c.seen=false; }
  return [vWander(c,dt,5,1.4),0]; }
function wingBrain(c,dt,t,dx,dz,d){ const B=VB('wingguard'), M=B.moves, D=M.dive, St=M.sting; c.dcd=(c.dcd??D.cd_s*.5)-dt;
  c.fly=lerp(c.fly||M.fly_m,c.state==='dive'?.5:c.state==='dwind'?M.fly_m+2.4:c.state==='wind'||c.state==='strike'?1.2:M.fly_m+Math.sin(t*2+c.h)*.4,Math.min(1,dt*(c.state==='dive'?10:3)));
  const see=vSees(c,M.sight_m,M.leash_m);
  if(c.state==='dwind'){ vFace(c,dx,dz,dt,10); if(Math.random()<dt*40) GLOWP.spawn(c.pos.x+vRS(-.5,.5),c.pos.y+c.fly,c.pos.z+vRS(-.5,.5),0,vRS(-.3,.3),0,.35,.16,COL(0xb07cff).multiplyScalar(2.4),1,0,0,.95);
    if(c.t<=0){ c.state='dive'; c.t=D.time_s; c.hit=false; c.cdir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } return [0,-.5]; }
  if(c.state==='dive'){ moveCreature(c,c.cdir.x,c.cdir.z,D.speed_mps,dt,c.rad); if(!c.hit&&d<2&&!player.iframe){ c.hit=true; hurtPlayer(B.attacks.dive,c.pos); } if(c.t<=0){ c.state='recover'; c.t=.7; c.dcd=D.cd_s; } return [D.speed_mps,.4]; }
  if(see||vBusy(c)||c.state==='recover'){ c.seen=true;
    if(!vBusy(c)&&c.state!=='recover'&&c.dcd<=0&&d>D.range_m[0]&&d<D.range_m[1]){ c.state='dwind'; c.t=D.wind_s; if(d<40){ beep(180,.8,'sawtooth',.035,0,2); } return [0,0]; }   // it climbs and buzzes 0.8 s, then dives
    return [bMelee(c,dt,{speed:M.speed_mps,reach:St.reach_m,wind:St.wind_s,strike:.2,dmg:B.attacks.sting,cd:St.cd_s,lunge:2,rec:.5,onWind:o=>{ if(dxz(o.pos,player.pos)<25) beep(1200,.25,'sawtooth',.02,0,1.2); },
      onHit:()=>{ addEffect('poison',{dps:St.poison_dps,s:St.poison_s}); }},dx,dz,d),c.state==='wind'?-.6:0]; }
  if(vHome(c,dt,M.speed_mps)>3) return [M.speed_mps,0]; c.hp=c.max; c.seen=false; return [vWander(c,dt,10,2.4),0]; }
CREATURE_UPDATE.workerant=(c,dt,t)=>antTick(c,dt,t,workerBrain);
CREATURE_UPDATE.soldierant=(c,dt,t)=>antTick(c,dt,t,soldierBrain);
CREATURE_UPDATE.wingguard=(c,dt,t)=>antTick(c,dt,t,wingBrain);

// ---------- The Ant Queen (chief, sacred, 46) : in the crater of her hill. She wakes when you come in, never leaves it
function queenBrain(c,dt,t,dx,dz,d){ const B=VB('antqueen'), M=B.moves, Q=QUEENHILL, inside=Math.hypot(player.pos.x-Q.x,player.pos.z-Q.z)<Q.r*.66;
  c.lay=(c.lay??M.lay.every_s)-dt; c.acd=(c.acd??3)-dt; c.ccd=(c.ccd??6)-dt; const fight=!player.dead&&GAME.state==='play'&&(inside||c.angry&&d<Q.r*1.2);
  if(c.state==='sleep'){ if(fight&&d<M.wake_m+4||c.angry){ c.state='roar'; c.t=1.2; c.angry=true; SFX.growl(); beep(90,1.2,'sawtooth',.05,0,1.6); msg('<b>The Ant Queen</b> rises from her eggs.',2.6); } return [0,.2]; }
  bBossBar(c,fight&&d<40);
  if(c.state==='roar'){ vFace(c,dx,dz,dt,2); if(c.t<=0) c.state='chase'; return [0,-.6]; }
  if(c.state==='cwind'){ vFace(c,dx,dz,dt,1); if(c.t<=0){ c.state='recover'; c.t=.9; } return [0,-.9]; }
  if(c.state==='qacid'){ vFace(c,dx,dz,dt,2); if(c.t<=0){ c.state='recover'; c.t=.5; } return [0,.6]; }
  if(!fight){ if(!vBusy(c)&&c.state!=='recover'){ c.angry=false; if(vHome(c,dt,1.5)<1.5){ c.state='sleep'; c.hp=Math.min(c.max,c.hp+c.max*.02*dt); } return [1.5,0]; } }
  // she lays : three workers come out of the eggs (pooled, they do not come back by themselves)
  if(c.lay<=0&&!vBusy(c)){ c.lay=M.lay.every_s; let n=0; for(const w of MOOR8.queenBrood) if(w.dead&&n<M.lay.workers){ n++; vRevive(w,'chase'); w.angry=true; w.dead=false; w.hold=null;
      const a=c.h+vRS(-1,1); w.pos.set(c.pos.x+Math.sin(a)*4,0,c.pos.z+Math.cos(a)*4); w.pos.y=hAt(w.pos.x,w.pos.z); w.g.visible=true; vDirt(w.pos,0x6a4a2a,14); }
    if(n){ msg('The Queen lays : workers crawl out of the eggs.',2); beep(300,.5,'square',.03,0,1.5); } }
  if(!vBusy(c)&&c.state!=='recover'){
    if(c.ccd<=0&&d<Q.r*.8){ c.state='cwind'; c.t=M.crush.wind_s; c.ccd=M.crush.cd_s; bAoe(c,player.pos.x,player.pos.z,M.crush.radius_m,M.crush.wind_s,B.attacks.crush,B.minimum.crush,{col:0xff5a2a,jump:false}); SFX.growl(); return [0,-.9]; }   // she rears up and comes down on you
    if(c.acd<=0&&d>M.mandibles.reach_m*.7){ c.state='qacid'; c.t=M.royal_acid.wind_s; c.acd=M.royal_acid.cd_s; const R=M.royal_acid;
      bAoe(c,player.pos.x,player.pos.z,R.radius_m,R.wind_s,B.attacks.royal_acid,B.minimum.royal_acid,{col:0x9aff3a,fx:()=>{ addEffect('armor',{pct:R.def_down_pct,s:R.def_down_s}); msg('Royal acid : your defense drops.',1.6); }}); beep(380,.5,'sawtooth',.04,0,1.5); return [0,.6]; } }
  const s=bMelee(c,dt,{speed:1.6,reach:M.mandibles.reach_m,wind:M.mandibles.wind_s,strike:.26,dmg:B.attacks.mandibles,min:B.minimum.mandibles,cd:M.mandibles.cd_s,lunge:3,rec:.6,turn:M.turn_per_s,onWind:o=>beep(700,.2,'square',.04,0,.6)},dx,dz,d);
  // never out of her crater
  { const hx=c.pos.x-Q.x, hz=c.pos.z-Q.z, hd=Math.hypot(hx,hz), R=Q.r*.5; if(hd>R){ c.pos.x=Q.x+hx/hd*R; c.pos.z=Q.z+hz/hd*R; } }
  return [s,c.state==='wind'?.5:0]; }
CREATURE_UPDATE.antqueen=(c,dt,t)=>{ if(c.dead) bBossBar(c,false); antTick(c,dt,t,queenBrain); };

// ---------- The Millgrinder (mini-boss, 38) : an enormous soldier ant nested under the millstone. The stone turns ; touching it hurts
function grinderBrain(c,dt,t,dx,dz,d){ const B=VB('millgrinder'), M=B.moves, P=M.push; c.pcd=(c.pcd??3)-dt; c.fcd=(c.fcd??M.flour.every_s*.5)-dt;
  const see=vSees(c,M.sight_m,M.leash_m)||c.angry&&vSees(c,M.leash_m,M.leash_m+6); bBossBar(c,see&&d<35);
  if(c.state==='pwind'){ vFace(c,dx,dz,dt,4); if(c.t<=0){ c.state='push'; c.t=P.time_s; c.hit=false; c.cdir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } return [0,-.7]; }
  if(c.state==='push'){ moveCreature(c,c.cdir.x,c.cdir.z,P.speed_mps,dt,c.rad); if(!c.hit&&d<c.rad+1.4&&!player.iframe){ c.hit=true;
      if(hurtPlayer(B.attacks.push,c.pos,B.minimum.push)){ const sx=MILLSTONE.x-player.pos.x, sz=MILLSTONE.z-player.pos.z, sl=Math.hypot(sx,sz)||1, k=Math.min(P.shove_m,Math.max(0,sl-MILLSTONE.r-.6)); moveHero(sx/sl*k,sz/sl*k); msg('It shoves you toward the stone !',1.2); } }
    if(c.t<=0){ c.state='recover'; c.t=.8; c.pcd=P.cd_s; } return [P.speed_mps,.3]; }
  if(see||vBusy(c)||c.state==='recover'){ c.seen=true; c.angry=true;
    if(c.fcd<=0&&!vBusy(c)){ c.fcd=M.flour.every_s; BLIND.t=M.flour.blind_s; BLIND.col.set(0xe8e2d4); BLIND.dens=.11; for(let i=0;i<60;i++) SMOKEP.spawn(c.pos.x+vRS(-4,4),c.pos.y+vRS(.5,3),c.pos.z+vRS(-4,4),vRS(-2,2),vRS(.5,2),vRS(-2,2),1.6,1.4,new THREE.Color(0xe8e2d4),.8,3,1.5,.9);
      msg('Flour sacks burst : you can hardly see !',1.6); beep(160,.4,'triangle',.04,0,1); }
    if(!vBusy(c)&&c.state!=='recover'&&c.pcd<=0&&d<12&&d>2.5){ c.state='pwind'; c.t=P.wind_s; beep(500,.3,'sawtooth',.04,0,1.4); return [0,-.7]; }   // it lowers its head and scrapes 0.8 s, then charges
    return [bMelee(c,dt,{speed:M.speed_mps,reach:M.mandibles.reach_m,wind:M.mandibles.wind_s,strike:.24,dmg:B.attacks.mandibles,min:B.minimum.mandibles,cd:M.mandibles.cd_s,lunge:2.5,rec:.55,turn:4,onWind:o=>beep(800,.15,'square',.04,0,.6)},dx,dz,d),c.state==='wind'?.5:0]; }
  c.angry=false; if(vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; c.state='idle'; c.hp=Math.min(c.max,c.hp+c.max*.03*dt); c.seen=false; vFace(c,MILLSTONE.x-c.pos.x,MILLSTONE.z-c.pos.z,dt,2); return [0,.15]; }
CREATURE_UPDATE.millgrinder=(c,dt,t)=>{ if(c.dead) bBossBar(c,false); antTick(c,dt,t,grinderBrain); };

// ---------- The Stone Shepherd (Scroll Master, 42) : a tall bent man who pushes map-carved stones. Beat him and he gives you the Moor's map
const SHEP_M={cloak:new THREE.MeshLambertMaterial({color:0x4a4640,flatShading:true}),skin:new THREE.MeshLambertMaterial({color:0x8a8478,flatShading:true}),eye:glowMat(0x202020,0xc8d0e0,1.2)};
function makeShepherd(){ const g=new THREE.Group(), body=new THREE.Group(), u=g.userData; g.add(body); u.body=body; u.phase=0;
  part(G('shCloak',()=>jitter(new THREE.ConeGeometry(.75,2.6,9,3,true),.08)),SHEP_M.cloak,0,1.3,0,body);
  const head=new THREE.Group(); head.position.set(0,2.55,.35); body.add(head); u.head=head; part(G('shHead',()=>jitter(new THREE.SphereGeometry(.26,8,6),.04)),SHEP_M.skin,0,0,0,head);
  part(G('shHood',()=>new THREE.ConeGeometry(.36,.7,8,1,true)),SHEP_M.cloak,0,.12,-.05,head).rotation.x=-.35; for(const s of[-1,1]) part(G('shEye',()=>new THREE.SphereGeometry(.04,5,4)),SHEP_M.eye,s*.09,.02,.22,head);
  part(G('shHump',()=>new THREE.SphereGeometry(.55,8,6)),SHEP_M.cloak,0,2.2,-.1,body).scale.set(1,.8,.9);
  const arm=new THREE.Group(); arm.position.set(.5,2.1,.2); body.add(arm); u.arm=arm; part(G('shArm',()=>{ const c=new THREE.CylinderGeometry(.09,.11,1,5); c.translate(0,-.5,0); return c; }),SHEP_M.cloak,0,0,0,arm).rotation.x=-.3;
  const staff=new THREE.Group(); staff.position.set(0,-.95,.3); arm.add(staff); part(G('shStaff',()=>jitter(new THREE.CylinderGeometry(.05,.06,3.2,6,4),.04)),MAT.beam,0,.4,0,staff); part(G('shCrook',()=>new THREE.TorusGeometry(.22,.05,5,10,Math.PI)),MAT.beam,0,2.05,.2,staff).rotation.y=Math.PI/2;
  g.scale.setScalar(1.05); return g; }
function animShepherd(g,speed,dt,t,pose){ const u=g.userData; u.phase+=dt*(1.2+speed*1.6); u.body.rotation.x=lerp(u.body.rotation.x,.12+pose*.35,Math.min(1,dt*6)); u.body.position.y=Math.abs(Math.sin(u.phase))*.06*Math.min(1,speed/2);
  u.body.rotation.z=Math.sin(u.phase)*.05*Math.min(1,speed/2); u.arm.rotation.x=lerp(u.arm.rotation.x,-pose*1.6,Math.min(1,dt*8)); u.head.rotation.y=Math.sin(t*.4)*.2; }
const ROLLERS=[];   // the rolling stones in flight
function shepTick(c,dt,t){ const g=c.g, B=VB('stoneshepherd'), M=B.moves;
  for(let i=ROLLERS.length-1;i>=0;i--){ const R=ROLLERS[i]; R.t+=dt; const k=R.t*M.rolling_stones.speed_mps; if(k>M.rolling_stones.length_m+2){ scene.remove(R.m); ROLLERS.splice(i,1); continue; }
    const x=R.x+R.dx*k, z=R.z+R.dz*k; R.m.position.set(x,hAt(x,z)+.8,z); R.m.rotation.x+=dt*9; if(!R.hit&&Math.hypot(player.pos.x-x,player.pos.z-z)<M.rolling_stones.width_m+.4&&!player.iframe){ R.hit=true; hurtPlayer(B.attacks.rolling_stones,R.m.position,B.minimum.rolling_stones); } }
  if(c.state==='wait'||c.state==='yield'){ c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animShepherd(g,0,dt,t,0); bBossBar(c,false); return; }
  c.t-=dt; c.cd-=dt; c.rcd=(c.rcd??3)-dt; c.scd=(c.scd??5)-dt; c.fcd=(c.fcd??8)-dt;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let sp=0, pose=0; const fight=!player.dead&&GAME.state==='play'&&dxz(player.pos,c.home)<M.leash_m;
  bBossBar(c,fight); bTickAoe(c,dt);
  if(!fight){ bClearAoe(c); if(vHome(c,dt,M.speed_mps)>1.5) sp=M.speed_mps; else { c.state='fight'; c.hp=Math.min(c.max,c.hp+c.max*.05*dt); } }
  else if(c.state==='stagger'){ if(c.t<=0) c.state='chase'; }
  else if(c.state==='rwind'){ vFace(c,c.rdx,c.rdz,dt,3); pose=1; if(c.t<=0){ c.state='recover'; c.t=.6; const m=new THREE.Mesh(G('shRoll',()=>jitter(new THREE.IcosahedronGeometry(.8,1),.15)),MOORMAT.standing); scene.add(m);
      ROLLERS.push({m,x:c.pos.x,z:c.pos.z,dx:c.rdx,dz:c.rdz,t:0,hit:false}); SFX.growl(); } }
  else if(c.state==='swind'){ pose=.8; if(c.t<=0){ c.state='recover'; c.t=.5; } }
  else if(!vBusy(c)&&c.state!=='recover'&&c.fcd<=0){ c.fcd=M.fog.every_s; BLIND.t=M.fog.lasts_s; BLIND.col.set(0xa8a8ac); BLIND.dens=.2; msg('The Shepherd calls the fog.',1.6); beep(120,1.4,'sine',.05,0,2); }
  else if(!vBusy(c)&&c.state!=='recover'&&c.rcd<=0&&d>4){ const R=M.rolling_stones; c.rcd=R.cd_s; c.state='rwind'; c.t=R.wind_s; c.rdx=dx/(d||1); c.rdz=dz/(d||1);   // three rings along the line : roll aside
    for(let k=1;k<=3;k++){ const s=k/3*R.length_m; bAoe(c,c.pos.x+c.rdx*s,c.pos.z+c.rdz*s,R.width_m,R.wind_s,0,0,{col:0xb8c0d0}); } }
  else if(!vBusy(c)&&c.state!=='recover'&&c.scd<=0){ const R=M.standing_stone; c.scd=R.cd_s; c.state='swind'; c.t=R.wind_s;   // a standing stone tips over onto you
    const x=player.pos.x, z=player.pos.z; bAoe(c,x,z,R.radius_m,R.wind_s,B.attacks.standing_stone,B.minimum.standing_stone,{col:0xff8a4a,then:A=>{ const fr=new THREE.Mesh(G('mstone0',()=>null),MOORMAT.standing); fr.scale.set(1.4,4.4,.8); fr.position.set(A.x,hAt(A.x,A.z)+.4,A.z); fr.rotation.set(Math.PI/2,vRS(0,6),0); scene.add(fr); setTimeout(()=>scene.remove(fr),6000); }}); }
  else sp=bMelee(c,dt,{speed:M.speed_mps,reach:M.staff.reach_m,wind:M.staff.wind_s,strike:.24,dmg:B.attacks.staff,min:B.minimum.staff,cd:M.staff.cd_s,lunge:1.5,rec:.5,turn:6},dx,dz,d);
  if(c.state==='wind') pose=1; if(c.state==='strike') pose=-.6;
  vShove(c,d,dx,dz); c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animShepherd(g,sp,dt,t,pose); }
CREATURE_UPDATE.stoneshepherd=shepTick;

// =====================================================================================================================
// ---------- the spawn (this file sorts after 11_stats.js : BAL, CREATURES and the player exist)
function spawnMoor(){ const dep=(x,z)=>bDepth(x,z,{x0:MOOR.x0,x1:MOOR_SEA_X,z0:EAST_SEA_Z,z1:MOOR.z1});
  // workers : three round each small hill, four at the Queen's gate
  for(const H of MOOR8.hills){ for(let i=0;i<3;i++){ const a=i*2.1+H.x, x=H.x+Math.sin(a)*(H.r+3), z=H.z+Math.cos(a)*(H.r+3);
      const c=bSpawn('workerant','workerant',makeAnt({s:.66,col:0x6a3a1e}),x,z,{rad:.55,lockY:.5,fadeC:0x8a5a34,diff:bDiff('workerant',dep(x,z))}); c.hill=H; MOOR8.workers.push(c); } }
  const Q=QUEENHILL, gx=Q.x+Math.sin(Q.gate)*(Q.r+4), gz=Q.z+Math.cos(Q.gate)*(Q.r+4), QH={x:Q.x,z:Q.z,r:Q.r};
  for(let i=0;i<4;i++){ const c=bSpawn('workerant','workerant',makeAnt({s:.66,col:0x6a3a1e}),gx+vRS(-5,5),gz+vRS(-5,5),{rad:.55,lockY:.5,fadeC:0x8a5a34,diff:36}); c.hill=QH; MOOR8.workers.push(c); }
  // soldiers : in threes. Two groups round Greyfell Tower (38), one at the Queen's gate (42)
  const trio=(x,z,diff)=>{ for(let i=0;i<3;i++){ const a=i*2.1, c=bSpawn('soldierant','soldierant',makeAnt({s:.95,col:0x3a1e10,sheen:0x5a0a06}),x+Math.sin(a)*3,z+Math.cos(a)*3,{rad:.85,lockY:.7,fadeC:0x6a2a14,diff}); MOOR8.soldiers.push(c); } };
  trio(GREYFELL.x-24,GREYFELL.z+8,38); trio(GREYFELL.x+18,GREYFELL.z-22,38); trio(gx+Math.sin(Q.gate)*8,gz+Math.cos(Q.gate)*8,42);
  // Wingguards : more rare. One over the Queen's hill, one over the Shepherd's ring
  for(const [x,z,dd] of [[Q.x-30,Q.z+20,44],[SHEPHERD_RING.x+30,SHEPHERD_RING.z+20,40]]){ const c=bSpawn('wingguard','wingguard',makeAnt({s:.87,col:0x1a1020,sheen:0x3a0a5a,wings:true,eye:0xb07cff}),x,z,{rad:.7,lockY:3.6,fadeC:0xb07cff,diff:dd}); c.fly=VM('wingguard').fly_m; }
  // The Ant Queen, in her crater, among her eggs ; her brood (3 workers, pooled)
  { const q=bSpawn('antqueen','antqueen',makeAnt({s:3.4,col:0x4a2410,sheen:0x6a2a06,crown:true,eye:0xffa040}),Q.x,Q.z,{rad:3,lockY:2.4,tall:6,fadeC:0xff9a2e,state:'sleep',state0:'sleep',noFlinch:true,away:60});
    q.onHit=bStaggerOnCharged; q.onDie=c=>{ bBossBar(c,false); st8().queen=true; burst(c.pos.clone().add(V3(0,3,0)),0xff9a2e,220,12,2); SFX.mythic(); msg('<b>The Ant Queen</b> falls. The hill goes still.<br>(She is sacred : her piece will bring her to your side. Step 9.)',4); return false; };
    MOOR8.queen=q; MOOR8.queenBrood=[];
    for(let i=0;i<3;i++){ const w=bSpawn('workerant','workerant',makeAnt({s:.66,col:0x6a3a1e}),Q.x+2,Q.z+2,{rad:.55,lockY:.5,fadeC:0x8a5a34,diff:38,pool:true,dead:true,hold:'away'}); w.g.visible=false; w.hill=QH; MOOR8.queenBrood.push(w); }
    const eggs=new Frame(Q.x,hAt(Q.x,Q.z),Q.z,0); for(let i=0;i<22;i++){ const a=RS(0,6.28), r=RS(4,Q.r*.45); eggs.geo(G('egg',()=>new THREE.SphereGeometry(.45,7,5)),MC(0xd8ccb0),Math.sin(a)*r,.3,Math.cos(a)*r,0,0,0,1,1.4,1); } }
  // The Millgrinder, on its stone
  { const S0=MILLSTONE, a=Math.atan2(MILL.x-S0.x,MILL.z-S0.z)+Math.PI, x=S0.x+Math.sin(a)*(S0.r+3), z=S0.z+Math.cos(a)*(S0.r+3);
    const m=bSpawn('millgrinder','millgrinder',makeAnt({s:2.1,col:0x3a2414,sheen:0x4a1a06,eye:0xffe0a0}),x,z,{rad:1.8,lockY:1.6,tall:3,fadeC:0xe8e0c8,noFlinch:true,away:50});
    m.onHit=bStaggerOnCharged; m.onDie=c=>{ bBossBar(c,false); st8().grinder=true; msg('<b>The Millgrinder</b> goes down. The stone keeps turning.',3); return false; }; MOOR8.grinder=m; }
  // The Stone Shepherd : waits in his ring until you speak to him
  { const R=SHEPHERD_RING, c=vSpawn('stoneshepherd','stoneshepherd',makeShepherd(),R.x,R.z,{rad:.7,lockY:2,tall:3,fadeC:0x9a9aa0,state:'wait',calm:true,noFlinch:true}); MOOR8.shepherd=c;
    c.h=Math.atan2(MOORROAD_PTS[12][0]-R.x,MOORROAD_PTS[12][1]-R.z); c.onHit=(c,sw)=>{ if(c.state==='wait'){ c.state='fight'; c.calm=false; } else if(c.state!=='yield') bStaggerOnCharged(c,sw); };
    c.onDie=c=>{ if(c.state==='yield'){ c.hp=c.max; return true; } c.hp=c.max; c.state='yield'; c.calm=true; bClearAoe(c); bBossBar(c,false); BLIND.t=0; const S8=st8(); const first=!S8.shepherd; S8.shepherd=true; S8.maps.moor=true;
      say('The Stone Shepherd',first?['Enough. Enough ! The stones remember you now.','Take it : every stone of the Moor, every hill, every path. Carved small.','(The Moor\'s map is yours.)']:['You again. The stones are already yours.']); return true; };
    if(st8().shepherd){ c.state='yield'; }
    addInteract({pos:V3(R.x,hAt(R.x,R.z),R.z),r:3.2,when:()=>c.state==='wait'||c.state==='yield',label:()=>c.state==='yield'?'Talk to the Stone Shepherd':'Speak to the Stone Shepherd',
      act:()=>{ if(c.state==='yield'){ say('The Stone Shepherd',['The mist lies on the stones. The stones lie on the map.','Go. The Mire is doc north, past the end of the road.']); return; }
        say('The Stone Shepherd',['Who walks in my ring ? Every stone here carries a piece of the Moor.','You want the map ? Then push me like I push the stones.'],()=>{ c.state='fight'; c.calm=false; c.angry=true; c.seen=true; SFX.growl(); }); }}); } }
try{ spawnMoor(); }catch(e){ console.error('[21] the Moor creatures could not spawn',e); }

// ---------- every frame : the sails, the millstone (it hurts), the crows, the mist on the Moor
const MOOR_STONE_HIT={t:0};
function moorTick(dt,t){ if(MOOR8.sails) MOOR8.sails.rotation.z-=dt*.55;
  if(MOOR8.stone){ const M=VM('millgrinder').millstone; MOOR8.stone.rotation.y+=dt*M.turns_per_s*6.28; MOOR_STONE_HIT.t-=dt;
    if(MOOR_STONE_HIT.t<=0&&Math.hypot(player.pos.x-MILLSTONE.x,player.pos.z-MILLSTONE.z)<MILLSTONE.r+.95&&GAME.state==='play'){ const B=VB('millgrinder');
      if(hurtPlayer(B.attacks.millstone,MOOR8.stone.position,B.minimum.millstone)){ MOOR_STONE_HIT.t=M.hit_every_s; sparks(player.pos.clone().add(V3(0,1,0)),14,0xd8d2c4,4); } } }
  if(MOOR8.crows&&dxz(player.pos,GREYFELL)<160) for(const c of MOOR8.crows.children){ const u=c.userData; u.a+=dt*u.s*.6; c.position.set(Math.sin(u.a)*u.r,u.y+Math.sin(t*.8+u.ph)*.8,Math.cos(u.a)*u.r); c.rotation.y=u.a+(u.s>0?Math.PI/2:-Math.PI/2);
    c.children[1].rotation.z=Math.sin(t*9+u.ph)*.5; c.children[2].rotation.z=-Math.sin(t*9+u.ph)*.5; }
  const w=boxK(player.pos.x,player.pos.z,MOOR,30); if(w>.3&&Math.random()<dt*8*w){ const a=Math.random()*6.28, r=vRS(8,30), x=player.pos.x+Math.sin(a)*r, z=player.pos.z+Math.cos(a)*r;   // pale mist low on the heather
    SMOKEP.spawn(x,hAt(x,z)+vRS(.2,1.2),z,vRS(-.4,.4),vRS(0,.15),vRS(-.4,.4),vRS(5,8),vRS(3,6),new THREE.Color(0x9a9aa0),.22,3,1.4,.95); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ if(GAME.state==='play'&&!GAME.hold) moorTick(dt,GAME.t); return _ul(dt,focus); }; }

// ----- 22_mire.js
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

// ----- 23_rforest.js
// ===================== 23 RANDOM FOREST : The Random Forest (7.13). Doc north of the Mire : a muddy track climbs into it. A normal forest of common
// animals drawn from a big list (balance.json world8.rforest.pool), with a few small mythic touches here and there : glowing ponds, glowing berries,
// pale mushroom rings, mossy carved stones, fireflies. Level 50 at the Mire to 64 at the far end, where The Mega Tree stands (a boss you climb).
// Once in 10 000 a beast is The Thousandface. Its places : Crookbough Hut (a named anchor, step 7) and the Peddler's caravan (28_linen8.js).
ZONES8.unshift({name:'THE MEGA TREE',test:p=>Math.hypot(p.x-MEGATREE.x,p.z-MEGATREE.z)<MEGATREE.r+10});
ZONES8.push({name:'THE RANDOM FOREST',test:p=>boxK(p.x,p.z,RFOREST,16)>.5});
BIOME_ATMO.push({id:'rforest',box:RFOREST,e:40,fog:[0x7a9a84,0x1c2a2a],dens:[.0105,.016],sky:0x8aa0b0,mist:0x9ab0a0,hemi:1,moon:.6,top:0x6a7a8a});
Object.assign(FABRICS,{wolfpelt:{n:'Wolf Pelt',c:0x6a6a70,r:1,say:'Grey and thick. It still smells of the forest.'},boarhide:{n:'Boar Hide',c:0x4a3626,r:1,say:'Bristly. Hard to cut, hard to tear.'},
  deerhide:{n:'Deer Hide',c:0x8a5a34,r:1,say:'Soft red-brown leather.'},antler:{n:'Antler',c:0xc8b090,r:1,mineral:true,say:'A shed antler. Good for buttons and toggles.'},
  bearfur:{n:'Bear Fur',c:0x1e1a18,r:2,say:'Black, heavy, warm as a fire.'},silverbark:{n:'Silver Bark',c:0x8a8c88,r:2,say:'Grey-silver bark from the Mega Tree. It bends like leather.'},
  megaamber:{n:'Mega Tree Amber',c:0xe0a030,r:4,mineral:true,say:'The tree\'s heart, still warm. It beats, very slowly.'},
  shiftingthread:{n:'Shifting Thread',c:0xb8a0e0,r:4,say:'Its colour changes with the angle. For a legendary piece (section 13).'},
  thousandmask:{n:'Thousandface Mask',c:0xf0f0ea,r:4,mineral:true,say:'Smooth, white, warm. The face piece is still to be sewn (section 13).'}});
Object.assign(VDOT,{rfwolf:'#9a9aa0',rfboar:'#8a6a4a',rfdeer:'#c08a5a',rfbear:'#5a4a40',rfant:'#a05a3a',megaknot:'#ffb040',megaheart:'#ffb040',megasprout:'#8ad05a',thousandface:'#fff0c0'});
const RF8={beasts:[]};
const inRF=(x,z,k=.6)=>boxK(x,z,RFOREST,16)>k;
const rfDiff=(z)=>lerp(50,64,clamp((z-RFOREST.z0)/(RFOREST.z1-RFOREST.z0),0,1));   // harder toward the Mega Tree end (doc west)
// the trunk's way once it leans : u along the lean (0 at the foot), v across
function megaUV(x,z){ const [lx,lz]=MEGATREE.lean, dx=x-MEGATREE.x, dz=z-MEGATREE.z; return [dx*lx+dz*lz,dx*-lz+dz*lx]; }
function rfClear(x,z,m=0){ if(Math.hypot(x-MEGATREE.x,z-MEGATREE.z)<MEGATREE.r+m) return true; { const [u,v]=megaUV(x,z); if(u>-12&&u<118&&Math.abs(v)<16+m) return true; }
  for(const [gx,gz,gr] of RF_GLADES) if(Math.hypot(x-gx,z-gz)<gr+6+m) return true; for(const [px,pz] of PEDDLER_SPOTS) if(Math.hypot(x-px,z-pz)<10+m) return true;
  if(Math.hypot(x-CROOKBOUGH.x,z-CROOKBOUGH.z)<12+m) return true; return Math.hypot(x+664,z+1040)<12+m; }

// ---------- the trees (grid with jitter : fast, and even), the bushes, logs and mossy rocks
{ const oak=[], pine=[], tw=[], W=8;
  for(let x=RFOREST.x0+8;x<RFOREST.x1-8;x+=W) for(let z=RFOREST.z0+8;z<RFOREST.z1-8;z+=W){ const px=x+RS(0,W), pz=z+RS(0,W); if(!inRF(px,pz,.9)||rfClear(px,pz,2)) continue;
    const n=fbm2(px*.012+7,pz*.012); if(rnd()>.22+n*.62) continue; if(!freeGround(px,pz,2)) continue;
    (n>.58?pine:rnd()<.07?tw:oak).push({x:px,z:pz,ry:RS(0,6.28),s:RS(.85,1.4)}); }
  plantForest('oak',oak,4,c=>c.offsetHSL(RS(-.02,.03),RS(-.05,.05),RS(-.05,.03))); plantForest('pine',pine,3,c=>c.setHSL(RS(.28,.36),RS(.3,.45),RS(.16,.24))); plantForest('twisted',tw,2,c=>c.setHSL(RS(.2,.28),.2,RS(.18,.26)));
  RF8.trees=oak.length+pine.length+tw.length;
  const geo=new THREE.IcosahedronGeometry(1,0), N=2600, im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({flatShading:true}),N), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*3&&k<N;t++){ const x=RS(RFOREST.x0+10,RFOREST.x1-10), z=RS(RFOREST.z0+10,RFOREST.z1-10); if(!inRF(x,z,.9)||rfClear(x,z)) continue; const s=RS(.6,1.6);
    m4.compose(V3(x,hAt(x,z)+s*.3,z),q.setFromAxisAngle(V3(0,1,0),RS(0,6)),V3(s*RS(1,1.5),s*.75,s)); im.setMatrixAt(k,m4); c.setHex(rnd()<.5?0x22381c:0x2c4422).offsetHSL(0,0,RS(-.04,.03)); im.setColorAt(k,c); k++; }
  im.count=k; scene.add(im); farCull(im);
  for(const s of scatter(60,RFOREST,(x,z)=>inRF(x,z,.9)&&!rfClear(x,z)&&freeGround(x,z,3),20)){ const fr=new Frame(s.x,hAt(s.x,s.z),s.z,s.ry);   // fallen logs, mossy
    const l=RS(4,7); fr.geo(G('rfLog',()=>new THREE.CylinderGeometry(.42,.46,1,7)),MAT.beam,0,.4,0,0,0,Math.PI/2,1,l,1); fr.geo(G('rfLogM',()=>new THREE.CylinderGeometry(.45,.45,1,7)),MC(0x4a6a30),RS(-1,1),.45,0,0,0,Math.PI/2,1,1.2,1); }
  for(const s of scatter(70,RFOREST,(x,z)=>inRF(x,z,.9)&&!rfClear(x,z)&&freeGround(x,z,2),16)){ const r=RS(.8,2.2); new Frame(s.x,hAt(s.x,s.z)-.2,s.z,s.ry).geo(G('rfRock',()=>jitter(new THREE.IcosahedronGeometry(1,1),.18)),MC(0x6a6e66),0,r*.4,0,0,RS(0,3),0,r,r*.7,r,true); } }

// ---------- the small mythic touches (rare and small : one now and then, not at every tree)
const RFGLOW={pond:new THREE.MeshPhongMaterial({color:0x1a4a5a,emissive:0x3ad0e0,emissiveIntensity:.15,shininess:90,transparent:true,opacity:.9}),
  berry:new THREE.MeshLambertMaterial({color:0xd03a6a,emissive:0xff4a8a,emissiveIntensity:.2}),cap:new THREE.MeshLambertMaterial({color:0xe8e4d8,emissive:0xd8f0ff,emissiveIntensity:.1}),
  rune:new THREE.MeshBasicMaterial({color:0x6ad8c0,transparent:true,opacity:.25}),fly:new THREE.SpriteMaterial({color:0xf0ff8a,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false})};
for(const [gx,gz,gr] of RF_GLADES){ const y=hAt(gx,gz), m=new THREE.Mesh(jitter(new THREE.CircleGeometry(gr*.55,16).rotateX(-Math.PI/2),.15),RFGLOW.pond); m.position.set(gx,y+.06,gz); scene.add(m);   // a clear pond that glows softly at night
  lightSrc(gx,y+1,gz,0x6ae0f0,22,.3); for(let i=0;i<10;i++){ const a=i/10*6.28, r=gr*.6; new Frame(gx+Math.sin(a)*r,y,gz+Math.cos(a)*r,a).cyl(.05,.04,RS(.8,1.4),MAT.reed||MC(0x6a6a3a),0,.5,0,3); } }
for(const s of scatter(14,RFOREST,(x,z)=>inRF(x,z,.9)&&!rfClear(x,z)&&freeGround(x,z,2),60)){ const y=hAt(s.x,s.z), fr=new Frame(s.x,y,s.z,s.ry);   // glowing berry bushes
  fr.geo(G('rfBush',()=>jitter(new THREE.IcosahedronGeometry(1,1),.15)),MC(0x2e4a24),0,.7,0,0,0,0,1.3,.9,1.2,true); for(let i=0;i<14;i++) fr.geo(G('rfBerry',()=>new THREE.SphereGeometry(.07,5,4)),RFGLOW.berry,RS(-1,1),RS(.4,1.4),RS(-1,1),0,0,0,1,1,1,false); }
for(const s of scatter(5,RFOREST,(x,z)=>inRF(x,z,.9)&&!rfClear(x,z)&&freeGround(x,z,4),120)){ const y=hAt(s.x,s.z);   // a ring of pale mushrooms
  for(let i=0;i<14;i++){ const a=i/14*6.28, r=3.2, x=s.x+Math.sin(a)*r, z=s.z+Math.cos(a)*r, fr=new Frame(x,hAt(x,z),z,0), h=RS(.25,.5); fr.cyl(.04,.05,h,RFGLOW.cap,0,h/2,0,5); fr.geo(G('rfCap',()=>new THREE.SphereGeometry(.16,8,4,0,6.28,0,1.6)),RFGLOW.cap,0,h,0,0,0,0,1,.7,1,false); } }
for(const s of scatter(6,RFOREST,(x,z)=>inRF(x,z,.9)&&!rfClear(x,z)&&freeGround(x,z,3),110)){ const y=hAt(s.x,s.z), fr=new Frame(s.x,y,s.z,s.ry);   // an old mossy stone with worn symbols
  fr.box(1.2,2.6,.7,MC(0x6a6e66),0,1.2,0,1,RS(-.08,.08),0,RS(-.08,.08)); fr.box(1.25,.5,.75,MC(0x4a6a30),0,2.4,0,1); for(let i=0;i<3;i++) fr.box(.5,.08,.02,RFGLOW.rune,0,.8+i*.45,.36,0,0,0,RS(-.4,.4)); addSolid(s.x,s.z,1.2,.7,s.ry,y+2.6); }
const RF_FLIES=[...Array(36)].map(()=>{ const s=new THREE.Sprite(RFGLOW.fly); s.scale.setScalar(.18); s.visible=false; scene.add(s); return {s,x:0,z:0,y:0,ph:RS(0,6),t:0}; });

// =====================================================================================================================
// ---------- the beasts : one shared brain, each kind with its own trick (balance.json : rfwolf, rfboar, rfdeer, rfbear, rfant)
const RFM={wolf:MBM(0x6a6a70),boar:MBM(0x4a3626),deer:MBM(0x8a5a34),bear:MBM(0x1e1a18),tusk:MBM(0xe8e0c8),antl:MBM(0xc8b090)};
function rfBody(k){ let g;
  if(k==='rfwolf') g=makeQuad({kind:'wolf',h:1,mat:RFM.wolf,eye:0xffd040});
  else if(k==='rfboar'){ g=makeQuad({kind:'wolf',h:.8,mat:RFM.boar,eye:0x2a1a10}); g.scale.set(1.2,1,1.05); for(const x of[-1,1]) part(G('rfTusk',()=>new THREE.ConeGeometry(.04,.3,4).rotateX(-1.1)),RFM.tusk,x*.12,-.08,.32,g.userData.head); }
  else if(k==='rfdeer'){ g=makeQuad({kind:'horse',h:1.25,mat:RFM.deer,eye:0x1a1008}); g.scale.setScalar(.82); for(const x of[-1,1]){ const a=new THREE.Group(); a.position.set(x*.12,.25,0); a.rotation.z=-x*.4; g.userData.head.add(a);
      part(G('rfAnt',()=>new THREE.CylinderGeometry(.025,.04,.8,4).translate(0,.4,0)),RFM.antl,0,0,0,a); for(let i=0;i<2;i++) part(G('rfAntT',()=>new THREE.CylinderGeometry(.015,.025,.35,3).translate(0,.17,0).rotateX(.7)),RFM.antl,0,.3+i*.25,0,a); } }
  else if(k==='rfbear'){ g=makeQuad({kind:'horse',h:1.05,mat:RFM.bear,eye:0x1a0e08}); g.scale.set(1.5,1.25,1.15); }
  else { g=makeAnt({col:0x6a2a1a}); g.scale.setScalar(1.1); }
  return g; }
const RF_BEAST=['rfwolf','rfboar','rfdeer','rfbear','rfant'];
function rfBrain(c,dt,t,dx,dz,d){ const B=VB(c.vk), M=B.moves, A=B.attacks, k=c.vk;
  c.scd=(c.scd??vRS(2,M[k==='rfwolf'?'lunge':k==='rfboar'?'charge':k==='rfbear'?'slam':'bite']?.cd_s||4))-dt;
  if(TF.omen>0||TF.on&&dxz(c.pos,TF.c.pos)<60) c.fleeT=Math.max(c.fleeT||0,1);   // the forest goes silent : everything runs from The Thousandface
  if(c.fleeT>0){ c.fleeT-=dt; const l=d||1; moveCreature(c,-dx/l,-dz/l,M.speed_mps,dt,c.rad); vFace(c,-dx,-dz,dt,6); if(c.fleeT<=0&&k==='rfdeer') c.angry=false; return [M.speed_mps,0]; }
  if(k==='rfdeer'&&!c.angry){ if(d<M.sight_m&&!player.dead){ c.fleeT=M.flee_s; return [0,0]; } return [vWander(c,dt,10,1.2),0]; }   // a deer runs ; hit, it kicks back a while
  if(c.state==='lwind'||c.state==='cwind'||c.state==='swind'){ vFace(c,dx,dz,dt,c.state==='cwind'?3:6); if(c.t<=0){ if(c.state==='swind'){ c.state='recover'; c.t=.6; SHAKE=Math.max(SHAKE,.3); } else { c.state='dash'; c.jfrom=c.pos.clone(); c.t=c.dashT; } } return [0,0]; }
  if(c.state==='dash'){ const kk=1-c.t/c.dashT; c.pos.x=lerp(c.jfrom.x,c.jto.x,kk); c.pos.z=lerp(c.jfrom.z,c.jto.z,kk); c.yOff=k==='rfwolf'?Math.sin(kk*Math.PI)*1.2:0; if(c.t<=0){ c.yOff=0; c.state='recover'; c.t=.7; } return [12,0]; }
  const fight=vSees(c,M.sight_m,M.leash_m)||vBusy(c)||c.state==='recover';
  if(!fight){ c.seen=false; if(vHome(c,dt,M.speed_mps*.6)>3) return [M.speed_mps*.6,0]; return [vWander(c,dt,8,1.2),0]; }
  c.seen=true; if(k==='rfdeer'){ c.fightT=(c.fightT??8)-dt; if(c.fightT<=0){ c.fightT=8; c.fleeT=M.flee_s; } }
  if(!vBusy(c)&&c.state!=='recover'&&c.scd<=0){
    if(k==='rfwolf'&&d>M.lunge.range_m[0]&&d<M.lunge.range_m[1]){ c.state='lwind'; c.t=M.lunge.wind_s; c.scd=M.lunge.cd_s; c.jto=player.pos.clone(); c.dashT=.35; bAoe(c,c.jto.x,c.jto.z,1.8,M.lunge.wind_s+.3,A.lunge,0,{col:0xc0c0c8}); SFX.growl(); return [0,0]; }
    if(k==='rfboar'&&d>M.charge.range_m[0]&&d<M.charge.range_m[1]){ const C=M.charge, l=Math.min(C.range_m[1],d+4), fx=dx/(d||1), fz=dz/(d||1); c.state='cwind'; c.t=C.wind_s; c.scd=C.cd_s;
      c.jto=V3(c.pos.x+fx*l,0,c.pos.z+fz*l); c.dashT=l/C.speed_mps; for(let i=1;i<=4;i++){ const s=i/4*l; bAoe(c,c.pos.x+fx*s,c.pos.z+fz*s,1.3,C.wind_s+c.dashT*i/4,A.charge,0,{col:0x8a6a4a}); } beep(90,.6,'sawtooth',.04,0,1); return [0,0]; }
    if(k==='rfbear'&&d<M.slam.radius_m){ c.state='swind'; c.t=M.slam.wind_s; c.scd=M.slam.cd_s; bAoe(c,c.pos.x,c.pos.z,M.slam.radius_m,M.slam.wind_s,A.slam,0,{col:0xff8a4a}); SFX.growl(); return [0,0]; } }
  const atk=k==='rfboar'?'gore':k==='rfdeer'?'kick':k==='rfbear'?'swipe':'bite', m=M[atk];
  return [bMelee(c,dt,{speed:M.speed_mps,reach:m.reach_m,wind:m.wind_s,strike:.22,dmg:A[atk],cd:m.cd_s,lunge:2,rec:.4},dx,dz,d),0]; }
for(const k of RF_BEAST) CREATURE_UPDATE[k]=(c,dt,t)=>mTick(c,dt,t,rfBrain,k==='rfant'?(g,s,dt,t)=>animAnt(g,s,dt,t):(g,s,dt,t)=>animQuad(g,s,dt,t));

// ---------- the spawn : each corner draws its beast from the big list ; each time a beast appears there, 1 chance in 10 000 it is The Thousandface
function rfRoll(){ const P=BAL.world8.rforest.pool; let s=0; for(const w of Object.values(P)) s+=w; let r=Math.random()*s; for(const [k,w] of Object.entries(P)) if((r-=w)<0) return k; return 'rfdeer'; }
function spawnRForest(){ const n=BAL.world8.rforest.spots, out=[];
  for(const s of scatter(n,RFOREST,(x,z)=>inRF(x,z,.92)&&!rfClear(x,z,6)&&freeGround(x,z,2),34)){ const k=rfRoll(), diff=rfDiff(s.z), cnt=k==='rfwolf'?3:k==='rfdeer'?2+Math.floor(rnd()*2):k==='rfant'?3:1;
    for(let i=0;i<cnt;i++){ const a=i*2.1, x=s.x+Math.sin(a)*3, z=s.z+Math.cos(a)*3; let c;
      if(k==='oxtoad'){ c=bSpawn('oxtoad','oxtoad',makeToad(1),x,z,{rad:1.2,lockY:1,tall:2,fadeC:0x8aa040,diff:clamp(diff,42,56)}); }
      else if(k==='mosquitoswarm'){ c=bSpawn('mosquitoswarm','mosquitoswarm',makeSwarm(),x,z,{rad:1,lockY:1.6,fadeC:0x3a0808,plainRes:VM('mosquitoswarm').plain_hit_res_pct,diff:clamp(diff,40,56)}); }
      else c=bSpawn(k,k,rfBody(k),x,z,{rad:k==='rfbear'?1.1:k==='rfant'?.6:.7,lockY:k==='rfbear'?1.4:.9,tall:k==='rfbear'?2.2:1.6,fadeC:0x6a5a4a,diff});
      c.onRevive=o=>tfRoll(o.home); c.rf=true; out.push(c); tfRoll(c.home); } }
  RF8.beasts=out; }

// =====================================================================================================================
// ---------- The Thousandface (difficulty 70, extra boss). From far, a big black stag ; up close, its body is covered in sleeping animal faces.
// A smooth white mask for a head, huge antlers hung with ribbons of light. It changes shape at each third of its life : the beast, the bird, the mask.
// If you die or go too far, it is gone, and nobody knows when you will see it again. ?w8tf=1 forces it at the first roll (a test mode)
const TF={on:false,omen:0,rolls:0,force:new URLSearchParams(location.search).get('w8tf')==='1',glow:0,bell:0,c:null};
function makeThousandface(){ const g=makeQuad({kind:'horse',h:1.6,mat:MBM(0x0e0c10),eye:0x000000}), u=g.userData; g.scale.setScalar(2.1);
  const faceM=new THREE.MeshLambertMaterial({color:0x2a2228,emissive:0xffd890,emissiveIntensity:0}); u.faceM=faceM;
  for(let i=0;i<26;i++){ const f=part(G('tfFace',()=>new THREE.SphereGeometry(.09,6,4).scale(1,.7,.4)),faceM,RS(-.42,.42),RS(1.2,2),RS(-.9,.9),u.body); f.lookAt(f.position.clone().multiplyScalar(3)); }
  const mask=new THREE.Group(); u.head.add(mask); u.mask=mask; part(G('tfMask',()=>new THREE.SphereGeometry(.34,12,8).scale(.8,1.1,.5)),new THREE.MeshPhongMaterial({color:0xf0f0ea,shininess:80,emissive:0x302e28}),0,.05,.12,mask);
  u.eyeM=new THREE.MeshBasicMaterial({color:0x000000}); for(const x of[-1,1]) part(G('tfEye',()=>new THREE.SphereGeometry(.05,6,4)),u.eyeM,x*.12,.12,.28,mask);
  const ribM=new THREE.MeshBasicMaterial({color:0xffe8a0,transparent:true,opacity:.7,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}); u.ribbons=[];
  for(const x of[-1,1]){ const a=new THREE.Group(); a.position.set(x*.18,.35,0); a.rotation.z=-x*.5; mask.add(a); part(G('tfAntl',()=>new THREE.CylinderGeometry(.035,.06,1.8,5).translate(0,.9,0)),MBM(0x1a1614),0,0,0,a);
    for(let i=0;i<4;i++){ const b=part(G('tfTine',()=>new THREE.CylinderGeometry(.02,.035,.7,4).translate(0,.35,0)),MBM(0x1a1614),0,.4+i*.35,0,a); b.rotation.set(.7,i*1.3,x*.5);
      const r=part(G('tfRib',()=>new THREE.PlaneGeometry(.08,1.6).translate(0,-.8,0)),ribM,0,.7+i*.3,0,a); u.ribbons.push(r); } }
  u.feathers=new THREE.Group(); u.body.add(u.feathers); u.feathers.visible=false;
  for(let i=0;i<18;i++){ const f=part(G('tfFeather',()=>new THREE.ConeGeometry(.12,1.4,3).rotateX(Math.PI/2)),MBM(0x1a1a22),RS(-.5,.5),RS(1.2,2),RS(-.8,.9),u.feathers); f.rotation.y=RS(-.6,.6)+(f.position.x>0?1:-1)*.9; }
  return g; }
function tfRoll(at){ TF.rolls++; if(TF.on||!TF.c||!(TF.force||Math.random()<VM('thousandface').chance)) return false; TF.force=false; tfSummon(at); return true; }
function tfSummon(at){ const c=TF.c; c.home.set(at.x,0,at.z); vRevive(c,'omen'); c.calm=true; c.phase=1; c.g.userData.body.visible=true; c.g.userData.feathers.visible=false; c.yOff=0;
  TF.on=true; TF.omen=VM('thousandface').warn_s; TF.bell=0; for(let i=0;i<40;i++) SMOKEP.spawn(at.x+vRS(-30,30),hAt(at.x,at.z)+vRS(8,16),at.z+vRS(-30,30),vRS(-2,2),vRS(3,6),vRS(-2,2),.6,.25,new THREE.Color(0x14100e),1,0,0,.98);   // the birds fly off all at once
  if(dxz(player.pos,at)<200) msg('The forest goes silent. The birds fly off all at once. <i>Something is here.</i>',3); }
function tfGone(c,why){ c.g.visible=false; bBossBar(c,false); bClearAoe(c); mHold(c,'gone'); TF.on=false; TF.omen=0; dissolve(c.pos.clone().add(V3(0,2,0)),0xffe8a0,40);
  msg(why||'<b>The Thousandface</b> is gone. Who knows when you will see it again.',3); }
function tfBrain(c,dt,t,dx,dz,d){ const B=VB('thousandface'), M=B.moves, A=B.attacks, N=B.minimum, u=c.g.userData;
  if(player.dead||(c.state!=='omen'&&d>M.leave_m)){ if(c.state==='omen'){ mHold(c,'gone'); TF.on=false; TF.omen=0; } else tfGone(c); return [0,0]; }
  u.ribbons.forEach((r,i)=>{ r.rotation.x=Math.sin(t*2+i)*.5; r.rotation.z=Math.sin(t*1.7+i*2)*.4; });
  if(c.state==='omen'){ TF.omen-=dt; vFace(c,dx,dz,dt,.5); if(TF.omen<=0&&d>M.leave_m){ mHold(c,'gone'); TF.on=false; return [0,0]; } if(TF.omen<=0||d<22){ c.state='wake'; c.t=1.4; c.calm=false; c.angry=true; c.seen=true; msg('<b>The Thousandface</b> : a thousand eyes open at once.',2.4); SFX.growl(); } return [0,0]; }
  u.faceM.emissiveIntensity=lerp(u.faceM.emissiveIntensity,1.2,dt*2); u.eyeM.color.setHex(c.phase===3?0xffe8a0:0x200000); bBossBar(c,true);
  if(c.state==='wake'){ if(c.t<=0) c.state='chase'; return [0,0]; }
  const ph=c.hp>c.max*2/3?1:c.hp>c.max/3?2:3;
  if(ph!==c.phase){ c.phase=ph; c.state='shift'; c.t=1.2; bClearAoe(c); SHAKE=Math.max(SHAKE,.6); dissolve(c.pos.clone().add(V3(0,2,0)),0xffe8a0,30);
    if(ph===2){ u.feathers.visible=true; msg('A face takes over. Feathers burst out of its skin.',2); }
    if(ph===3){ u.body.visible=false; u.feathers.visible=false; const skin=new THREE.Mesh(G('tfSkin',()=>new THREE.SphereGeometry(1.2,8,5).scale(1.4,.25,2)),MBM(0x0e0c10)); skin.position.set(c.pos.x,hAt(c.pos.x,c.pos.z)+.2,c.pos.z); scene.add(skin); TF.skin=skin;
      msg('The body falls like an empty skin. Only <b>the mask</b> is left, floating.',2.4); } return [0,0]; }
  if(c.state==='shift'){ if(c.t<=0) c.state='chase'; return [0,0]; }
  c.yOff=lerp(c.yOff||0,ph===2?2.6:ph===3?3.4:0,dt*2); u.mask.position.y=ph===3?-.4:0;
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,c.state==='cwind'?2.5:4); if(c.t<=0){ if(c.state==='cwind'||c.state==='dwind'){ c.state='dash'; c.jfrom=c.pos.clone(); c.t=c.dashT; } else { c.state='recover'; c.t=.6; } } return [0,0]; }
  if(c.state==='dash'){ const k=1-c.t/c.dashT; c.pos.x=lerp(c.jfrom.x,c.jto.x,k); c.pos.z=lerp(c.jfrom.z,c.jto.z,k); if(c.t<=0){ c.state='recover'; c.t=.8; SHAKE=Math.max(SHAKE,.4); } return [14,0]; }
  if(c.state==='recover') return [0,0];
  c.cd1=(c.cd1??2)-dt; c.cd2=(c.cd2??5)-dt; const fx=dx/(d||1), fz=dz/(d||1);
  if(ph===1){ if(c.cd1<=0&&d>M.charge.range_m[0]&&d<M.charge.range_m[1]){ const l=Math.min(M.charge.range_m[1],d+5); c.state='cwind'; c.t=M.charge.wind_s; c.cd1=M.charge.cd_s; c.jto=V3(c.pos.x+fx*l,0,c.pos.z+fz*l); c.dashT=l/M.charge.speed_mps;
      for(let i=1;i<=5;i++){ const s=i/5*l; bAoe(c,c.pos.x+fx*s,c.pos.z+fz*s,2,M.charge.wind_s+c.dashT*i/5,A.charge,N.charge,{col:0xffe8a0}); } SFX.growl(); return [0,0]; }
    return [bMelee(c,dt,{speed:M.speed_mps,reach:M.antlers.reach_m,wind:M.antlers.wind_s,strike:.24,dmg:A.antlers,min:N.antlers,cd:M.antlers.cd_s,lunge:3,rec:.5,turn:5},dx,dz,d),0]; }
  if(ph===2){ if(c.cd2<=0&&d<M.scream.radius_m){ c.state='swind'; c.t=M.scream.wind_s; c.cd2=M.scream.cd_s; beep(1600,.8,'sawtooth',.03,0,.6); bAoe(c,c.pos.x,c.pos.z,M.scream.radius_m,M.scream.wind_s,A.scream,N.scream,{col:0xffffff,fx:()=>addEffect('stun',{s:M.scream.stun_s})}); return [0,0]; }
    if(c.cd1<=0){ c.state='dwind'; c.t=M.dive.wind_s; c.cd1=M.dive.cd_s; c.jto=player.pos.clone(); c.dashT=.45; bAoe(c,c.jto.x,c.jto.z,M.dive.radius_m,M.dive.wind_s+.4,A.dive,N.dive,{col:0xffe8a0}); return [0,0]; }
    vFace(c,dx,dz,dt,3); if(d>7){ moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); return [M.speed_mps,0]; } return [0,0]; }
  if(c.cd2<=0&&d<M.ribbons.radius_m+1){ c.state='rwind'; c.t=M.ribbons.wind_s+.6; c.cd2=M.ribbons.cd_s; for(let i=0;i<M.ribbons.hits;i++) bAoe(c,c.pos.x,c.pos.z,M.ribbons.radius_m,M.ribbons.wind_s+i*.3,A.ribbons,N.ribbons,{col:0xffe8a0}); return [0,0]; }
  if(c.cd1<=0){ c.state='bwind'; c.t=M.beam.wind_s; c.cd1=M.beam.cd_s; for(let i=1;i<=6;i++){ const s=i/6*M.beam.length_m; bAoe(c,c.pos.x+fx*s,c.pos.z+fz*s,M.beam.width_m/2,M.beam.wind_s,A.beam,N.beam,{col:0xfff0c0}); } beep(220,1.1,'sine',.05,0,2); return [0,0]; }
  vFace(c,dx,dz,dt,3); if(d>5){ moveCreature(c,dx,dz,M.speed_mps*.6,dt,c.rad); return [3,0]; } return [0,0]; }
CREATURE_UPDATE.thousandface=(c,dt,t)=>{ if(c.dead){ bBossBar(c,false); if(c.hold!=='gone'&&c.g.visible) vFall(c,dt); return; } mTick(c,dt,t,tfBrain,(g,s,dt,t)=>animQuad(g,s,dt,t)); };

// =====================================================================================================================
// ---------- The Mega Tree (difficulty 66, very rare) : 120 m, silver bark, amber sap in its cracks. Planted : it never walks.
// Phase 1 the roots : they strike and grab ; break the 3 amber knots and the tree leans, which opens a way up its trunk.
// Phase 2 the trunk : branches sweep, it shakes (stand still to hold on), pods burst into sprouts. Phase 3 the crown : the amber heart beats in a hollow, sap sticks.
// Beaten once : it falls asleep, all its leaves turn gold, it stays as a landmark. A free campfire at its foot.
const MEGA={state:'sleep',lean:0,ramp:false,knots:[],sprouts:[],heart:null,boss:null,cd:{},sap:[],g:null,pivot:null,crown:null,leafM:null,lastY:0};
const MEGA_H0=32, MEGA_TAN=Math.tan(Math.PI/2-VM('megatree').lean_deg*Math.PI/180), MEGA_U1=VM('megatree').trunk_m*Math.sin(VM('megatree').lean_deg*Math.PI/180);
function megaRampH(x,z){ const [u,v]=megaUV(x,z); if(u>MEGA_U1-2&&Math.hypot(u-MEGA_U1-2,v)<8) return MEGA_H0+(Math.min(u,MEGA_U1)+9)*MEGA_TAN*MEGA.lean;   // the crown : the slope ends in a flat hollow (no step up onto it)
  if(u<-9||u>MEGA_U1||Math.abs(v)>3.6) return -1e9; return MEGA_H0+(u+9)*MEGA_TAN*MEGA.lean; }
{ const _h=hAt; hAt=function(x,z){ const g=_h(x,z); if(!MEGA.ramp) return g; const r=megaRampH(x,z); return r>g?r:g; }; }
{ const T=MEGATREE, g=new THREE.Group(); g.position.set(T.x,MEGA_H0,T.z); scene.add(g); MEGA.g=g; const pv=new THREE.Group(); g.add(pv); MEGA.pivot=pv;
  pv.rotation.y=Math.atan2(T.lean[0],T.lean[1]);   // the pivot's +z points along the lean
  const bark=new THREE.MeshLambertMaterial({color:0x8a8c88,flatShading:true}), sap=glowMat(0x5a3008,0xe0a030,1.6), H=VM('megatree').trunk_m;
  const trunk=new THREE.Group(); pv.add(trunk); MEGA.trunk=trunk;
  part(G('megaTrunk',()=>jitter(new THREE.CylinderGeometry(3.4,5.6,H,14,10).translate(0,H/2,0),.25)),bark,0,0,0,trunk);
  for(let i=0;i<26;i++){ const a=RS(0,6.28), y=RS(4,H-10), r=lerp(5.6,3.4,y/H); const s=part(G('megaSap',()=>new THREE.BoxGeometry(.25,3,.2)),sap,Math.sin(a)*r,y,Math.cos(a)*r,trunk); s.rotation.y=a; }   // amber in the cracks
  for(let i=0;i<14;i++){ const y=RS(40,H-14), a=RS(0,6.28), b=new THREE.Group(); b.position.set(0,y,0); b.rotation.set(0,a,RS(.9,1.3)); trunk.add(b); part(G('megaBranch',()=>new THREE.CylinderGeometry(.6,1.2,22,7).translate(0,11,0)),bark,0,0,0,b); }
  MEGA.leafM=new THREE.MeshLambertMaterial({color:0x2a4a24,flatShading:true}); const gold=new THREE.MeshLambertMaterial({color:0xc8a040,flatShading:true});
  for(let i=0;i<34;i++){ const a=RS(0,6.28), r=RS(4,22), y=H-RS(-6,24); part(G('megaLeaf',()=>jitter(new THREE.IcosahedronGeometry(6,1),1)),i%4?MEGA.leafM:gold,Math.sin(a)*r,y,Math.cos(a)*r,trunk).scale.setScalar(RS(.8,1.5)); }
  for(let i=0;i<9;i++){ const a=i/9*6.28+RS(-.2,.2), r=new THREE.Group(); r.rotation.y=a; g.add(r); part(G('megaRoot',()=>new THREE.CylinderGeometry(.6,1.6,16,6).translate(0,8,0).rotateX(Math.PI/2-.25)),bark,0,0,0,r); }   // the roots, out on the ground
  addSolid(T.x,T.z,9,9,0,MEGA_H0+H); MEGA.solid=SOLIDS[SOLIDS.length-1];
  const fire=new Frame(T.x+24,MEGA_H0,T.z+18,0); fire.cyl(.9,1,.25,MC(0x5a5a58),0,.1,0,8); lightSrc(T.x+24,MEGA_H0+1,T.z+18,0xff9a40,28,1.4); MEGA.fire=V3(T.x+24,MEGA_H0,T.z+18);   // the free campfire at its foot
  addInteract({pos:MEGA.fire,r:3,when:()=>st8().megatree,label:()=>'Rest by the fire',act:()=>{ fade(true); setTimeout(()=>{ S.hp=heroMaxHp(); renderLife(); fade(false); msg('You rest by the fire, under the golden leaves.',2); },900); }}); }
function megaKnotBody(){ const g=new THREE.Group(); part(G('megaKnot',()=>jitter(new THREE.IcosahedronGeometry(.9,1),.12)),glowMat(0x6a3a08,0xffb040,2),0,.7,0,g); return g; }
function spawnMega(){ const T=MEGATREE, M=VM('megatree');
  MEGA.boss=vSpawn('megatree','megatree',new THREE.Group(),WX0+4,WZ0+4,{rad:.1,noFlinch:true,calm:true});   // holds the bar and the warnings : alive, but far off in the rock and calm, so no fist reaches it
  for(let i=0;i<M.knots;i++){ const a=i/M.knots*6.28+.5, r=11, c=vSpawn('megaknot','megaknot',megaKnotBody(),T.x+Math.sin(a)*r,T.z+Math.cos(a)*r,{rad:.9,lockY:.7,tall:1.4,noFlinch:true,fadeC:0xffb040}); c.calm=true; MEGA.knots.push(c);
    c.onDie=o=>{ msg('An amber knot cracks.'+(MEGA.knots.filter(k=>!k.dead&&k!==o).length?'':' <b>The Mega Tree</b> groans and leans over.'),2); return false; }; }
  const top=MEGA_U1+2, [lx,lz]=T.lean; MEGA.heart=vSpawn('megaheart','megaheart',megaKnotBody(),T.x+lx*top,T.z+lz*top,{rad:1.4,lockY:1.2,tall:2,noFlinch:true,fadeC:0xffb040}); MEGA.heart.g.scale.setScalar(1.8); mHold(MEGA.heart,'crown');
  MEGA.heart.onDie=()=>{ megaWin(); return false; };
  for(let i=0;i<6;i++){ const g=new THREE.Group(); part(G('sproutB',()=>new THREE.ConeGeometry(.35,1.1,6).translate(0,.55,0)),MBM(0x4a7a2a),0,0,0,g); for(let j=0;j<4;j++){ const l=part(G('sproutL',()=>new THREE.PlaneGeometry(.2,.6)),new THREE.MeshLambertMaterial({color:0x6aa03a,side:THREE.DoubleSide}),0,.8,0,g); l.rotation.set(.6,j*1.57,0); }
    const c=vSpawn('megasprout','megasprout',g,T.x,T.z,{rad:.4,lockY:.6,fadeC:0x8ad05a}); mHold(c,'pod'); MEGA.sprouts.push(c); }
  if(st8().megatree) megaSleep(true); }
CREATURE_UPDATE.megatree=()=>{};
CREATURE_UPDATE.megaknot=(c,dt,t)=>{ if(c.dead){ if(c.g.visible){ c.g.scale.multiplyScalar(Math.pow(.15,dt)); if(c.g.scale.x<.05) c.g.visible=false; } return; } c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.children[0].rotation.y+=dt*.4; };
CREATURE_UPDATE.megaheart=(c,dt,t)=>{ if(c.dead){ if(c.g.visible){ c.g.scale.multiplyScalar(Math.pow(.2,dt)); if(c.g.scale.x<.1) c.g.visible=false; } return; } c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.scale.setScalar(1.8*(1+Math.max(0,Math.sin(t*2.4))*.12)); };
CREATURE_UPDATE.megasprout=(c,dt,t)=>{ if(c.dead){ if(c.g.visible){ c.g.scale.multiplyScalar(Math.pow(.2,dt)); if(c.g.scale.x<.1) c.g.visible=false; } return; }
  mTick(c,dt,t,(c,dt,t,dx,dz,d)=>{ const B=VB('megasprout'), M=B.moves; return [bMelee(c,dt,{speed:M.speed_mps,reach:M.lash.reach_m,wind:M.lash.wind_s,strike:.2,dmg:B.attacks.lash,cd:M.lash.cd_s,lunge:1.5,rec:.4},dx,dz,d),0]; },(g,s,dt,t)=>{ g.rotation.z=Math.sin(t*6)*.08; }); };
function megaOnRamp(){ const [u,v]=megaUV(player.pos.x,player.pos.z); return MEGA.ramp&&megaRampH(player.pos.x,player.pos.z)>-1e8&&player.pos.y>MEGA_H0+.5; }
function megaReset(){ MEGA.state='sleep'; MEGA.ramp=false; MEGA.lean=0; MEGA.pivot.rotation.x=0; MEGA.solid.off=false; bBossBar(MEGA.boss,false); bClearAoe(MEGA.boss); for(const k of MEGA.knots){ vRevive(k,'idle'); k.calm=true; k.g.scale.setScalar(1); }
  mHold(MEGA.heart,'crown'); for(const s of MEGA.sprouts) mHold(s,'pod'); for(const s of MEGA.sap){ s.m.visible=false; scene.remove(s.m); } MEGA.sap.length=0; }
function megaWin(){ const S8=st8(); MEGA.state='done'; bBossBar(MEGA.boss,false); bClearAoe(MEGA.boss); for(const s of MEGA.sprouts) if(!s.dead) mHold(s,'pod'); S8.megatree=true; S8.bossMax=Math.max(S8.bossMax||0,66);
  msg('<b>The Mega Tree</b>\'s heart breaks. The tree sighs, and falls asleep.',3); SFX.mythic&&SFX.mythic();
  setTimeout(()=>{ fade(true); setTimeout(()=>{ player.pos.set(MEGA.fire.x-2,0,MEGA.fire.z); MEGA.ramp=false; player.pos.y=hAt(player.pos.x,player.pos.z); megaSleep(false);
    const L=VB('megatree').loot; for(const [k,n] of Object.entries(L)) for(let i=0;i<n;i++) dropLoot(V3(MEGA.fire.x+vRS(-2,2),0,MEGA.fire.z+vRS(-3,-1)),k); fade(false); },900); },2200); }
function megaSleep(now){ MEGA.state='done'; MEGA.ramp=false; MEGA.solid.off=false; MEGA.leafM.color.setHex(0xd8b040); MEGA.knots.forEach(k=>mHold(k,'done')); mHold(MEGA.heart,'done'); MEGA.straight=now?0:1; if(now){ MEGA.lean=0; MEGA.pivot.rotation.x=0; } }
function megaTick(dt,t){ const T=MEGATREE, M=VM('megatree'), B=VB('megatree'), A=B.attacks, N=B.minimum, boss=MEGA.boss, P=player.pos, dBase=dxz(P,T);
  if(MEGA.state==='done'){ if(MEGA.straight>0){ MEGA.straight=Math.max(0,MEGA.straight-dt/4); MEGA.lean=MEGA.straight; MEGA.pivot.rotation.x=MEGA.lean*VM('megatree').lean_deg*Math.PI/180; } return; }
  for(const k in MEGA.cd) MEGA.cd[k]-=dt;
  if(MEGA.state==='sleep'){ if(dBase<T.r&&!player.dead){ MEGA.state='roots'; MEGA.cd={roots:1.5}; msg('The ground moves. <b>The Mega Tree</b> wakes : its roots tear out of the earth. Break the three amber knots !',3); SHAKE=Math.max(SHAKE,.6); } return; }
  if(player.dead||dBase>M.leash_m){ megaReset(); return; }
  boss.hp=MEGA.knots.reduce((a,k)=>a+(k.dead?0:k.hp),0)+(MEGA.heart.dead&&MEGA.heart.hold!=='crown'?0:MEGA.heart.hp); bBossBar(boss,true); bTickAoe(boss,dt);
  // a fall off the trunk hurts
  if(MEGA.lastY-P.y>6){ hurtPlayer(40,P,0); msg('You fall off the trunk.',1.2); } MEGA.lastY=P.y;
  const onTree=megaOnRamp();
  if(!onTree&&dBase<T.r+6&&(MEGA.cd.roots||0)<=0){ const R=M.roots; MEGA.cd.roots=R.cd_s; const grab=Math.random()<R.grab_chance;   // the roots : they strike where you stand, some grab
    bAoe(boss,P.x,P.z,R.radius_m,R.wind_s,A.roots,N.roots,{col:0x8a6a3a,fx:grab?()=>{ addEffect('grab',{s:R.grab_s}); msg('A root holds you ! Struggle.',1.2); }:null}); vDirt(V3(P.x,hAt(P.x,P.z),P.z),0x4a3626,10); }
  if(MEGA.state==='roots'){ if(MEGA.knots.every(k=>k.dead)){ MEGA.state='lean'; MEGA.t=3; SHAKE=Math.max(SHAKE,1); SFX.growl(); } return; }
  if(MEGA.state==='lean'){ MEGA.t-=dt; MEGA.lean=smooth(1-MEGA.t/3); MEGA.pivot.rotation.x=MEGA.lean*M.lean_deg*Math.PI/180; MEGA.solid.off=true;
    if(MEGA.t<=0){ MEGA.lean=1; MEGA.ramp=true; MEGA.state='trunk'; MEGA.cd={branches:3,shake:8,pods:5,roots:2}; msg('<b>The Mega Tree</b> leans over. Climb its trunk to the amber heart !',3); } return; }
  const [u]=megaUV(P.x,P.z);
  if(MEGA.state==='trunk'){
    if(onTree&&(MEGA.cd.branches||0)<=0){ MEGA.cd.branches=M.branches.cd_s; const uu=clamp(u+vRS(4,9),-6,MEGA_U1-4), [lx,lz]=T.lean;   // a branch sweeps across the trunk ahead of you
      for(const v of[-2.6,0,2.6]){ const x=T.x+lx*uu-lz*v, z=T.z+lz*uu+lx*v; bAoe(boss,x,z,M.branches.width_m/2,M.branches.wind_s,A.branches,N.branches,{col:0x9ab07a}); } }
    if(onTree&&(MEGA.cd.shake||0)<=0){ MEGA.cd.shake=M.shake.cd_s; MEGA.shakeT=M.shake.wind_s; msg('The whole tree shakes ! <b>Stand still</b> and hold on !',1.4); beep(50,1.2,'sawtooth',.06,0,1.6); }
    if(MEGA.shakeT>0){ MEGA.shakeT-=dt; SHAKE=Math.max(SHAKE,.35); if(MEGA.shakeT<=0&&megaOnRamp()){ const mv=Math.hypot(player.vx||0,player.vz||0)>.6||player.st==='roll'||player.airF>0;
        if(mv&&!player.iframe){ hurtPlayer(A.shake,P,N.shake); const [lx,lz]=T.lean, k=Math.min(M.shake.slide_m,u+9); moveHero(-lx*k,-lz*k); msg('You lose your grip and slide down.',1.4); } } }
    if((MEGA.cd.pods||0)<=0&&dBase<MEGA_U1+20){ MEGA.cd.pods=M.pods.cd_s; for(let i=0;i<M.pods.count;i++){ const a=vRS(0,6.28), r=i?vRS(2,5):0, x=P.x+Math.sin(a)*r, z=P.z+Math.cos(a)*r;   // pods fall, burst into sprouts
        bAoe(boss,x,z,M.pods.radius_m,M.pods.wind_s+i*.2,A.pods,N.pods,{col:0x8ad05a}); setTimeout(()=>{ if(MEGA.state!=='trunk'&&MEGA.state!=='crown') return; let n=0; for(const s of MEGA.sprouts) if(s.dead&&n<1){ n++; s.home.set(x,0,z); vRevive(s,'chase'); s.angry=true; s.seen=true; } },(M.pods.wind_s+i*.2)*1000+100); } }
    if(onTree&&u>MEGA_U1-3){ MEGA.state='crown'; vRevive(MEGA.heart,'idle'); MEGA.heart.calm=false; MEGA.cd.sap=1.5; msg('The crown. In a hollow of the trunk, <b>the amber heart</b> beats. Break it !',3); } return; }
  if(MEGA.state==='crown'){ if(Math.random()<dt*20) SMOKEP.spawn(P.x+vRS(-12,12),P.y+vRS(6,14),P.z+vRS(-12,12),vRS(-.5,.5),-vRS(1,2),vRS(-.5,.5),.6,.3,new THREE.Color(Math.random()<.5?0x2a4a24:0xc8a040),1,0,0,.995);   // leaves fall
    if(onTree&&(MEGA.cd.sap||0)<=0){ const S0=M.sap; MEGA.cd.sap=S0.cd_s; const x=P.x+vRS(-1,1), z=P.z+vRS(-1,1);   // sap runs and sticks : a puddle that slows
      const m=new THREE.Mesh(G('sapP',()=>new THREE.CircleGeometry(1,14).rotateX(-Math.PI/2)),glowMat(0x5a3008,0xe0a030,.8)); m.scale.setScalar(.1); m.position.set(x,hAt(x,z)+.05,z); scene.add(m); MEGA.sap.push({m,x,z,t:6+S0.wind_s,w:S0.wind_s,w0:S0.wind_s}); }
    for(let i=MEGA.sap.length-1;i>=0;i--){ const s=MEGA.sap[i]; s.t-=dt; if(s.t<=0){ s.m.visible=false; scene.remove(s.m); MEGA.sap.splice(i,1); continue; } if(s.w>0){ s.w-=dt; s.m.scale.setScalar(M.sap.radius_m*Math.max(.1,1-s.w/s.w0)); continue; } if(Math.hypot(P.x-s.x,P.z-s.z)<M.sap.radius_m&&!(S.fx&&S.fx.slow)) addEffect('slow',{pct:M.sap.slow_pct,s:M.sap.slow_s}); }
    if(!onTree&&dBase<T.r+40&&MEGA.heart.dead===false){ /* you fell : the way back up is still open */ } } }

// ---------- every frame : the fireflies, the glow at night, The Thousandface's golden light and its bell, the Mega Tree
const RF_GOLD=new THREE.Color(0xd8b060);
function rfTick(dt,t){ const P=player.pos, inside=inRF(P.x,P.z,.3), night=S.nightK;
  RFGLOW.pond.emissiveIntensity=.15+night*1.1; RFGLOW.berry.emissiveIntensity=.2+night*1.4; RFGLOW.cap.emissiveIntensity=.1+night*.7; RFGLOW.rune.opacity=.2+night*.5;
  for(const f of RF_FLIES){ if(!inside||night<.4){ f.s.visible=false; continue; } f.t-=dt; if(f.t<=0||dxz(f,P)>30){ const a=Math.random()*6.28, r=vRS(4,24); f.x=P.x+Math.sin(a)*r; f.z=P.z+Math.cos(a)*r; f.y=hAt(f.x,f.z)+vRS(.5,2.5); f.t=vRS(5,10); }
    f.s.visible=true; f.s.position.set(f.x+Math.sin(t*.7+f.ph)*1.2,f.y+Math.sin(t*1.3+f.ph)*.4,f.z+Math.cos(t*.6+f.ph)*1.2); f.s.material.opacity=.5+Math.sin(t*4+f.ph)*.4; }
  TF.glow=lerp(TF.glow,TF.on?1:0,Math.min(1,dt*.6)); if(TF.glow>.01&&scene.fog) scene.fog.color.lerp(RF_GOLD,TF.glow*.55);
  if(TF.on&&TF.omen>0){ TF.bell-=dt; if(TF.bell<=0){ TF.bell=4; if(dxz(P,TF.c.pos)<220) beep(55,2.6,'sine',.07,0,3); } }
  if(dxz(P,MEGATREE)<MEGATREE.r+MEGA_U1+60||MEGA.state!=='sleep') megaTick(dt,t); }
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) rfTick(dt,GAME.t); return r; }; }
try{ spawnRForest(); TF.c=vSpawn('thousandface','thousandface',makeThousandface(),RFOREST.x0+40,RFOREST.z0+40,{rad:2.2,lockY:3,tall:6,noFlinch:true,fadeC:0xffe8a0,show:1e5}); mHold(TF.c,'gone');
  TF.c.onHit=bStaggerOnCharged; TF.c.onDie=o=>{ const S8=st8(), again=(S8.tfKills||0)>0; S8.tfKills=(S8.tfKills||0)+1; S8.bossMax=Math.max(S8.bossMax||0,70); TF.on=false; bBossBar(o,false); if(TF.skin){ scene.remove(TF.skin); TF.skin=null; }
    if(again) o.loot={shiftingthread:3};   // killed again : 3 more threads, not a second mask (the Pure mineral : section 12.6, not in the game yet)
    msg('<b>The Thousandface</b> falls. All its faces close at once.',3); return false; };
  for(const c of RF8.beasts) if(TF.force) tfRoll(c.home); spawnMega(); }catch(e){ console.error('[23] the Random Forest creatures could not spawn',e); }

// ----- 24_underground.js
// ===================== 24 UNDERGROUND : The Underground (7.14), the crystal cave under the mountains (past your cave's first room).
// 3 ways in, from 3 holes round Glimmerhollow, each arriving somewhere else : the old mine (your cave, 'The way down') near Candlemoss at the top,
// the crystal cave (the Peak's cliff, doc west) near Drip End in the middle, the giant roots tunnel (doc east, behind fallen mushrooms) near Grubhollow at the bottom.
// The deeper, the harder (22 to 38) : the rat galleries, then the crystal caverns, then the black pits. The 3 paths meet at The Great Borer (40).
// Nobody leaves the valley this way : the only ways out are the 3 holes. The ground is 20_world8.js's ; a roof closes it.
const ugW=x=>clamp((-684-x)/250,0,1);   // 0 at the mine (top) to 1 at the bottom
const inUG=(x,z,k=.5)=>boxK(x,z,UNDERGROUND,18)>k;
ZONES8.unshift({name:'THE GREAT BORER\'S HALL',test:p=>Math.hypot(p.x-UG_BORER.x,p.z-UG_BORER.z)<UG_BORER.r},{name:'CANDLEMOSS',test:p=>Math.hypot(p.x-CANDLEMOSS.x,p.z-CANDLEMOSS.z)<CANDLEMOSS.lake+10},
  {name:'DRIP END',test:p=>Math.hypot(p.x-DRIP_END.x,p.z-DRIP_END.z)<22},{name:'GRUBHOLLOW',test:p=>Math.hypot(p.x-GRUBHOLLOW.x,p.z-GRUBHOLLOW.z)<22},
  {name:'THE RAT GALLERIES',test:p=>inUG(p.x,p.z)&&ugW(p.x)<.33},{name:'THE CRYSTAL CAVERNS',test:p=>inUG(p.x,p.z)&&ugW(p.x)<.7},{name:'THE BLACK PITS',test:p=>inUG(p.x,p.z)});
BIOME_ATMO.push({id:'underground',box:UNDERGROUND,e:18,fog:[0x1c1510,0x1c1510],dens:[.02,.02],sky:0x0a0806,mist:0x120e0a,hemi:.75,moon:.25,top:0x050403,stars:0});   // the cave : black-brown fog ; the rock stays just readable (16.4)
Object.assign(FABRICS,{minerleather:{n:'Miner Rat Leather',c:0x5a5048,r:0,say:'Thin and tough, smells of candle wax.'},crystalthread:{n:'Crystal Thread',c:0x9ad0f0,r:2,say:'From a crawler\'s back. It catches the light.'},
  borerhide:{n:'Borer Hide',c:0x8a7a6a,r:1,say:'Pale, ringed, blind-worm leather.'},glowshard:{n:'Glow Shard',c:0xd05aff,r:1,mineral:true,say:'A shard that glows by itself. An enchanting mineral (section 12.6).'}});
Object.assign(VDOT,{minerrat:'#b0a090',ratforeman:'#d0a060',crystalcrawler:'#9ad0f0',deepborer:'#c0b0a0',greatborer:'#ffb0a0'});
const UGM={rock:MC(0x2e2620),roof:new THREE.MeshBasicMaterial({color:0x050403,side:THREE.DoubleSide}),cry:new THREE.MeshBasicMaterial({color:0xffffff}),
  lamp:glowMat(0x3a1a04,0xffa040,2.2),candle:glowMat(0x302010,0xffd080,2),black:new THREE.MeshBasicMaterial({color:0x020202}),rail:MC(0x5a4a3a),iron:MC(0x3a3634)};
const UG8={fx:null,rats:[],borers:[],back:{}};
const CRY_COL=[0xff5a2a,0x5ac8ff,0x6aff8a,0xb05aff];   // ember red, ice blue, green, violet
function ugSpot(test,gap=6,box=UNDERGROUND){ return scatter(1,{x0:box.x0+14,x1:box.x1-14,z0:box.z0+14,z1:box.z1-14},test,gap)[0]; }
const ugFree=(x,z,c=1.4)=>inUG(x,z,.9)&&hAt(x,z)>-5&&freeGround(x,z,c)&&!UG_PITS.some(([px,pz,pr])=>Math.hypot(x-px,z-pz)<pr+3);

// ---------- the roof, the hanging rocks, the pillars
{ const B=UNDERGROUND, w=B.x1-B.x0+60, d=B.z1-B.z0+60, r=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(Math.PI/2),UGM.roof); r.position.set((B.x0+B.x1)/2,64,(B.z0+B.z1)/2); scene.add(r);
  const geo=new THREE.ConeGeometry(1,1,5).rotateX(Math.PI), N=520, im=new THREE.InstancedMesh(geo,UGM.rock,N), m4=new THREE.Matrix4(), q=new THREE.Quaternion(); let k=0;
  for(let t=0;t<N*3&&k<N;t++){ const x=RS(B.x0,B.x1), z=RS(B.z0,B.z1); if(!inUG(x,z,.8)) continue; const s=RS(1,3.5), h=RS(4,18); m4.compose(V3(x,64-h/2,z),q,V3(s,h,s)); im.setMatrixAt(k++,m4); }
  im.count=k; scene.add(im); farCull(im);
  for(const s of scatter(36,B,(x,z)=>ugFree(x,z,4),26)){ const y=hAt(s.x,s.z), h=66-y; new Frame(s.x,y,s.z,s.ry).geo(G('ugPil',()=>jitter(new THREE.CylinderGeometry(1,1.4,1,7,4),.12)),UGM.rock,0,h/2,0,0,0,0,RS(2,4.5),h,RS(2,4.5),true); addSolid(s.x,s.z,6,6,0,66); } }
// ---------- the crystals : few at the top, a lot in the middle caverns, a few in the pits ; plain bright colour (PS2)
{ const geo=new THREE.OctahedronGeometry(1,0).scale(.45,1.6,.45), N=1100, im=new THREE.InstancedMesh(geo,UGM.cry,N), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*4&&k<N;t++){ const x=RS(UNDERGROUND.x0+10,UNDERGROUND.x1-10), z=RS(UNDERGROUND.z0+10,UNDERGROUND.z1-10); if(!inUG(x,z,.85)) continue; const w=ugW(x), want=w<.3?.15:w<.72?1:.3;
    if(rnd()>want) continue; const n=1+Math.floor(rnd()*4), col=CRY_COL[w<.3?0:Math.floor(rnd()*4)];
    for(let j=0;j<n&&k<N;j++){ const px=x+RS(-1.2,1.2), pz=z+RS(-1.2,1.2), s=RS(.4,1.3); e.set(RS(-.5,.5),RS(0,6),RS(-.5,.5)); m4.compose(V3(px,hAt(px,pz)+s*.6,pz),q.setFromEuler(e),V3(s,s,s)); im.setMatrixAt(k,m4); c.setHex(col).multiplyScalar(RS(.7,1.1)); im.setColorAt(k,c); k++; } }
  im.count=k; scene.add(im); farCull(im);
  for(let i=0;i<10;i++){ const a=i/10*6.28, x=DRIP_END.x+Math.sin(a)*18, z=DRIP_END.z+Math.cos(a)*14; if(!inUG(x,z,.85)) continue; const h=RS(14,30), col=pickS(CRY_COL.slice(1));   // Drip End's giant crystal columns
    const m=new THREE.Mesh(G('ugCol',()=>new THREE.CylinderGeometry(1,1.3,1,6)),new THREE.MeshBasicMaterial({color:col})); m.scale.set(RS(.9,1.5),h,RS(.9,1.5)); m.position.set(x,hAt(x,z)+h/2-1,z); m.rotation.set(RS(-.15,.15),RS(0,3),RS(-.15,.15)); scene.add(m); addSolid(x,z,4,4); lightSrc(x,hAt(x,z)+4,z,col,26,.5); } }
// ---------- the rat galleries : timber props, rails, wagons, stolen lanterns (fewer deeper down)
const UG_RAILS=[[UG_ARRIVE.mine.x,UG_ARRIVE.mine.z],[-730,-4],[-780,8],[UG_BORER.x+20,UG_BORER.z]];
{ for(let i=0;i<UG_RAILS.length-1;i++){ const [ax,az]=UG_RAILS[i], [bx,bz]=UG_RAILS[i+1], L=Math.hypot(bx-ax,bz-az), ry=Math.atan2(bx-ax,bz-az);
    for(let s=0;s<L;s+=1.2){ const x=ax+(bx-ax)*s/L, z=az+(bz-az)*s/L, y=hAt(x,z), fr=new Frame(x,y,z,ry); fr.box(1.6,.08,.22,MAT.beam,0,.04,0,0); for(const o of[-.55,.55]) fr.box(.08,.1,1.25,UGM.rail,o,.12,0,0);
      if(Math.round(s/1.2)%7===0){ for(const o of[-3.2,3.2]) fr.box(.3,5,.3,MAT.beam,o,2.5,0,0); fr.box(7,.35,.35,MAT.beam,0,5,0,0); }   // timber props over the rails
      if(Math.round(s/1.2)%21===10&&ugW(x)<.55){ fr.box(.26,.34,.26,UGM.lamp,2.9,3.6,0,0); lightSrc(x+Math.cos(ry)*2.9,y+3.6,z-Math.sin(ry)*2.9,0xffa040,24,1.3); } } }   // a stolen lantern
  for(const [x,z,ry,tip] of [[-702,-16,.4,0],[-752,12,1.9,.3],[-810,18,.8,1.2],[-858,-4,2.6,1.6]]){ const y=hAt(x,z), fr=new Frame(x,y,z,ry);   // wagons, the last ones twisted in the Borer's hall
    fr.box(1.6,1,2.4,UGM.iron,0,.9,0,1,tip*.5,0,tip); for(const [wx,wz] of [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]]) fr.box(.12,.5,.5,UGM.iron,wx,.3,wz,0); addSolid(x,z,1.6,2.4,ry,y+1.4); }
  for(const s of scatter(20,{x0:-780,x1:-664,z0:-110,z1:130},(x,z)=>ugFree(x,z,2),12)){ const r=RS(.7,1.6); new Frame(s.x,hAt(s.x,s.z)-.2,s.z,s.ry).geo(G('ugHeap',()=>jitter(new THREE.IcosahedronGeometry(1,1),.2)),MC(0x4a4038),0,r*.3,0,0,0,0,r*1.4,r*.6,r*1.4,true); } }   // heaps of stones the rats dug out
// ---------- Candlemoss's black lake (candles round it), Grubhollow's giant roots, the Borer's hall (crystals + rails + roots), the pits' rims
{ const C=CANDLEMOSS, y=hAt(C.x,C.z), m=new THREE.Mesh(new THREE.CircleGeometry(C.lake,20).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({color:0x050608,specular:0x2a3040,shininess:80})); m.position.set(C.x,y+1.6,C.z); scene.add(m);
  for(let i=0;i<18;i++){ const a=i/18*6.28, x=C.x+Math.sin(a)*(C.lake+2), z=C.z+Math.cos(a)*(C.lake+2), f=new Frame(x,hAt(x,z),z,0); f.cyl(.06,.07,.4,MC(0xe8e0c8),0,.2,0,5); f.box(.06,.1,.06,UGM.candle,0,.45,0,0); if(i%6===0) lightSrc(x,hAt(x,z)+.6,z,0xffd080,14,1.4); } }
{ const ROOT=MC(0x3a2a1e), root=(x,z,len,tilt,ry)=>new Frame(x,0,z,ry).geo(G('ugRoot',()=>jitter(new THREE.CylinderGeometry(.6,1.3,1,6,4),.15).translate(0,-.5,0)),ROOT,0,64,0,tilt,0,0,1,len,1,true);
  for(let i=0;i<34;i++){ const a=RS(0,6.28), r=RS(4,26); root(GRUBHOLLOW.x+Math.sin(a)*r,GRUBHOLLOW.z+Math.cos(a)*r,RS(30,62),RS(-.3,.3),RS(0,6)); }   // Grubhollow : roots hang to the floor
  for(let i=0;i<14;i++){ const a=RS(0,6.28), r=RS(8,UG_BORER.r); root(UG_BORER.x+Math.sin(a)*r,UG_BORER.z+Math.cos(a)*r,RS(25,50),RS(-.3,.3),RS(0,6)); }   // the Borer's hall : roots, crystals, rails
  for(let i=0;i<8;i++){ const a=i/8*6.28+.3, x=UG_BORER.x+Math.sin(a)*(UG_BORER.r-2), z=UG_BORER.z+Math.cos(a)*(UG_BORER.r-2), h=RS(10,22), col=pickS(CRY_COL);
    const m=new THREE.Mesh(G('ugCol',()=>new THREE.CylinderGeometry(1,1.3,1,6)),new THREE.MeshBasicMaterial({color:col})); m.scale.set(1.6,h,1.6); m.position.set(x,hAt(x,z)+h/2-1,z); scene.add(m); addSolid(x,z,3,3); }
  for(const [px,pz,pr] of UG_PITS) for(let i=0;i<10;i++){ const a=i/10*6.28, x=px+Math.sin(a)*(pr+2), z=pz+Math.cos(a)*(pr+2); new Frame(x,hAt(x,z),z,a).box(RS(.6,1.2),RS(.4,.9),RS(.6,1),UGM.rock,0,.3,0,1); }
  for(const [px,pz,pr] of UG_PITS){ const m=new THREE.Mesh(new THREE.CircleGeometry(pr+1,14).rotateX(-Math.PI/2),UGM.black); m.position.set(px,-12,pz); scene.add(m); } }   // no bottom to see
// =====================================================================================================================
// ---------- bodies
function makeRat(big){ const g=new THREE.Group(), u=g.userData, fur=MBM(big?0x6a5a4a:0x5a5048), skin=MBM(0xc89a8a), body=new THREE.Group(); g.add(body); u.body=body;
  part(G('ratB',()=>new THREE.SphereGeometry(.42,9,7).scale(1,1.35,.9)),fur,0,.95,0,body); if(big) part(G('ratApron',()=>new THREE.BoxGeometry(.6,.7,.08)),MBM(0x3a2a1e),0,.9,.36,body);
  const head=new THREE.Group(); head.position.set(0,1.55,.1); body.add(head); u.head=head; part(G('ratH',()=>new THREE.SphereGeometry(.26,8,6).scale(1,.9,1.1)),fur,0,0,0,head);
  part(G('ratSn',()=>new THREE.ConeGeometry(.13,.35,6).rotateX(Math.PI/2)),fur,0,-.05,.3,head); part(G('ratNose',()=>new THREE.SphereGeometry(.04,5,4)),skin,0,-.05,.47,head);
  for(const x of[-1,1]){ part(G('ratEar',()=>new THREE.CircleGeometry(.11,8)),skin,x*.16,.2,0,head).rotation.y=x*.5; part(G('ratEye',()=>new THREE.SphereGeometry(.03,5,4)),glowMat(0x100000,0xff3020,.6),x*.1,.06,.2,head); }
  part(G('ratHelm',()=>new THREE.SphereGeometry(.28,9,5,0,6.28,0,1.5)),UGM.iron,0,.06,0,head); part(G('ratCandle',()=>new THREE.CylinderGeometry(.03,.03,.16,5)),MC(0xe8e0c8),0,.35,0,head); part(G('ratFlame',()=>new THREE.SphereGeometry(.035,5,4)),UGM.candle,0,.46,0,head);
  const tail=part(G('ratTail',()=>new THREE.CylinderGeometry(.015,.05,1,5).translate(0,-.5,0)),skin,0,.7,-.35,body); tail.rotation.x=-2.2;
  u.legs=[-1,1].map(x=>{ const l=new THREE.Group(); l.position.set(x*.2,.55,0); body.add(l); part(G('ratLeg',()=>new THREE.CylinderGeometry(.07,.09,.55,5).translate(0,-.27,0)),fur,0,0,0,l); return l; });
  const hand=new THREE.Group(); hand.position.set(.42,1.15,.1); body.add(hand); u.hand=hand; part(G('ratArm',()=>new THREE.CylinderGeometry(.05,.06,.5,5).translate(0,-.25,0)),fur,0,0,0,hand);
  if(big){ part(G('ratWhip',()=>new THREE.CylinderGeometry(.015,.02,1.4,4).translate(0,-.7,0)),MBM(0x2a1a10),0,-.5,0,hand); }
  else { part(G('ratPickH',()=>new THREE.CylinderGeometry(.025,.025,.8,5).translate(0,-.4,0)),MAT.beam,0,-.4,0,hand); part(G('ratPick',()=>new THREE.BoxGeometry(.5,.06,.06)),UGM.iron,0,-.8,0,hand); part(G('ratSack',()=>new THREE.SphereGeometry(.22,6,5)),MC(0x8a7a5a),-.3,1.1,-.35,body); }
  if(big) g.scale.setScalar(1.25); return g; }
function animRat(g,speed,dt,t){ const u=g.userData; u.ph=(u.ph||0)+dt*(3+speed*2.4); const k=Math.min(1,speed/3); u.legs.forEach((l,i)=>l.rotation.x=Math.sin(u.ph+i*Math.PI)*.7*k);
  u.body.position.y=Math.abs(Math.sin(u.ph))*.06*k; u.swingT=Math.max(0,(u.swingT||0)-dt); u.hand.rotation.x=u.swingT>0?-2.4*Math.sin((1-u.swingT/(u.swingD||.4))*Math.PI):Math.sin(u.ph)*.4*k; }
function makeCrawler(){ const g=new THREE.Group(), u=g.userData, sh=MBM(0x3a3440), body=new THREE.Group(); g.add(body); u.body=body; body.position.y=.5;
  part(G('crwB',()=>new THREE.SphereGeometry(.55,9,6).scale(1.2,.5,1)),sh,0,0,0,body); const col=pickS(CRY_COL); u.cry=part(G('crwC',()=>new THREE.OctahedronGeometry(.6,0).scale(.7,1.6,.7)),new THREE.MeshBasicMaterial({color:col}),0,.6,0,body); u.col=col;
  u.legs=[]; for(let i=0;i<6;i++){ const s=i<3?-1:1, l=new THREE.Group(); l.position.set(s*.5,0,(i%3-1)*.35); l.rotation.z=s*.9; body.add(l); part(G('crwL',()=>new THREE.CylinderGeometry(.03,.05,.9,4).translate(0,-.45,0)),sh,0,0,0,l); u.legs.push(l); }
  for(const x of[-1,1]) part(G('crwP',()=>new THREE.ConeGeometry(.09,.5,4).rotateX(Math.PI/2)),sh,x*.3,0,.7,body); return g; }
function animCrawler(g,speed,dt,t){ const u=g.userData; u.ph=(u.ph||0)+dt*(4+speed*3); u.legs.forEach((l,i)=>l.rotation.x=Math.sin(u.ph+i*1.7)*.4*Math.min(1,speed/2)); }
function makeBorer(s,great){ const g=makeEel(), u=g.userData; g.scale.setScalar(s); g.traverse(m=>{ if(m.isMesh&&m!==u.jaw) m.material=MBM(great?0x6a5a50:0x8a7a6a); });
  const mouth=part(G('borM',()=>new THREE.TorusGeometry(.16,.04,5,10)),MC(0x6a6a66),0,0,.48,g); u.mouth=mouth; for(let i=0;i<8;i++){ const a=i/8*6.28; part(G('borT',()=>new THREE.ConeGeometry(.025,.1,4).rotateX(Math.PI/2)),MC(0xb8b0a0),Math.sin(a)*.14,Math.cos(a)*.14,.5,g); }
  if(great) u.segs.forEach((sg,i)=>{ if(i%2) part(G('borCry',()=>new THREE.OctahedronGeometry(.12,0).scale(.6,1.6,.6)),new THREE.MeshBasicMaterial({color:CRY_COL[i%4]}),0,.16,0,sg);
    if(i%3===1) part(G('borRail',()=>new THREE.BoxGeometry(.04,.03,.5)),UGM.rail,.15,.05,0,sg).rotation.y=.6; if(i%3===2) part(G('borRoot',()=>new THREE.TorusGeometry(.17,.025,4,8)),MC(0x3a2a1e),0,0,0,sg); });
  return g; }
function animBorer(g,dt,t,speed,up){ animSnake(g,dt,t,speed,.35); g.userData.mouth.rotation.z+=dt*4; g.rotation.x=lerp(g.rotation.x,up?-1.1:0,Math.min(1,dt*5)); }

// ---------- Miner Rat : in gangs. Pick, thrown stones. Make too much noise (one sees you) and the whole gallery comes. The Foreman makes them faster
function ratHaste(c){ for(const f of UG8.rats) if(f.vk==='ratforeman'&&!f.dead&&dxz(f.pos,c.pos)<VM('ratforeman').haste_m) return 1+VM('ratforeman').haste_pct/100; return 1; }
function ratBrain(c,dt,t,dx,dz,d){ const B=VB(c.vk), M=B.moves, A=B.attacks, fore=c.vk==='ratforeman', sp=M.speed_mps*(fore?1:ratHaste(c)); c.scd=(c.scd??vRS(1,3))-dt; c.alert=Math.max(0,(c.alert||0)-dt);
  if(c.state==='pwind'){ vFace(c,dx,dz,dt,6); if(c.t<=0){ c.state='recover'; c.t=.5; } return [0,0]; }
  const fight=vSees(c,M.sight_m,M.leash_m)||c.alert>0||vBusy(c)||c.state==='recover';
  if(!fight){ c.seen=false; if(vHome(c,dt,sp*.6)>2) return [sp*.6,0]; return [vWander(c,dt,6,1),0]; }
  if(!c.seen&&!fore){ c.seen=true; for(const o of UG8.rats) if(o!==c&&!o.dead&&dxz(o.pos,c.pos)<VM('minerrat').call_m){ o.alert=6; } beep(900,.15,'square',.03,0,1.5); }   // the squeak : the whole gallery comes
  c.seen=true;
  if(!vBusy(c)&&c.state!=='recover'&&c.scd<=0){
    if(!fore&&d>M.stone.range_m[0]&&d<M.stone.range_m[1]){ c.scd=M.stone.cd_s; c.g.userData.swingT=c.g.userData.swingD=.4; vFace(c,dx,dz,dt,20); setTimeout(()=>{ if(!c.dead) throwShot(c.pos.clone().add(V3(0,1.4,0)),{speed:M.stone.speed_mps,dmg:A.stone,min:0,color:0x6a6058,size:.18,glow:0}); },M.stone.wind_s*1000); return [0,0]; }
    if(fore&&d>M.powder.range_m[0]&&d<M.powder.range_m[1]){ c.state='pwind'; c.t=M.powder.wind_s; c.scd=M.powder.cd_s; bAoe(c,player.pos.x,player.pos.z,M.powder.radius_m,M.powder.wind_s+.2,A.powder,0,{col:0xff7a2a}); c.g.userData.swingT=c.g.userData.swingD=.5; return [0,0]; } }   // a pot of black powder
  const at=fore?'whip':'pick', m=M[at];
  return [bMelee(c,dt,{speed:sp,reach:m.reach_m,wind:m.wind_s,strike:.22,dmg:A[at],cd:m.cd_s,lunge:1.5,rec:.4,onWind:o=>{ o.g.userData.swingT=o.g.userData.swingD=m.wind_s+.2; }},dx,dz,d),0]; }
CREATURE_UPDATE.minerrat=CREATURE_UPDATE.ratforeman=(c,dt,t)=>mTick(c,dt,t,ratBrain,animRat);
// ---------- Crystal Crawler : hides in the crystal walls ; out when you come close. Pincers ; dead, its crystal bursts into shards
function crawlerBrain(c,dt,t,dx,dz,d){ const B=VB('crystalcrawler'), M=B.moves;
  if(c.state==='emerge'){ if(c.t<=0) c.state='chase'; return [0,0]; }
  if(player.dead||dxz(player.pos,c.home)>M.leash_m){ if(vHome(c,dt,M.speed_mps)<1.2){ mHold(c,'wall'); c.hp=c.max; c.seen=false; } return [M.speed_mps,0]; }
  c.seen=true; return [bMelee(c,dt,{speed:M.speed_mps,reach:M.pincers.reach_m,wind:M.pincers.wind_s,strike:.2,dmg:B.attacks.pincers,cd:M.pincers.cd_s,lunge:2,rec:.4},dx,dz,d),0]; }
CREATURE_UPDATE.crystalcrawler=(c,dt,t)=>{ if(c.dead&&c.hold==='wall'){ if(!player.dead&&GAME.state==='play'&&dxz(player.pos,c.home)<VM('crystalcrawler').sight_m){ vRevive(c,'emerge'); c.t=.6; burst(c.pos.clone().add(V3(0,.6,0)),c.g.userData.col,20,4,.6); } return; }
  mTick(c,dt,t,crawlerBrain,(g,s,dt,t)=>animCrawler(g,s,dt,t)); };
// ---------- Deep Borer : a blind 3 m worm. You hear it scratch, then it bursts out under you, bites a while, and goes back in
function borerSense(c){ return !player.dead&&GAME.state==='play'&&dxz(player.pos,c.home)<VM('deepborer').sense_m+10; }
CREATURE_UPDATE.deepborer=(c,dt,t)=>{ const B=VB('deepborer'), M=B.moves;
  if(c.dead&&c.hold==='under'){
    if(c.scrT>0){ c.scrT-=dt; if(c.scrT<=0){ const p=c.scrP; c.home.set(p.x,0,p.z); vRevive(c,'up'); c.t=M.up_s; c.st8T=0; c.angry=true; c.seen=true; vDirt(p,0x4a4038,24); } return; }   // out of the rock, where you stood
    c.ut=(c.ut??vRS(...M.under_s))-dt; if(c.ut>0||!borerSense(c)) return;
    c.ut=vRS(...M.under_s); c.scrP=player.pos.clone(); c.scrT=M.scratch_s; beep(160,M.scratch_s,'sawtooth',.03,0,.4); msg('<i>Something scratches under the rock...</i>',1.2);   // the scratching : a warning first
    bAoe(UG8.fx,c.scrP.x,c.scrP.z,M.burst.radius_m,M.scratch_s,B.attacks.burst,0,{col:0xc0b0a0}); return; }
  mTick(c,dt,t,(c,dt,t,dx,dz,d)=>{ if((c.st8T=(c.st8T||0)+dt)>M.up_s){ c.st8T=0; vDirt(c.pos,0x4a4038,16); mHold(c,'under'); return [0,0]; }
    if(c.state==='up') c.state='chase'; return [bMelee(c,dt,{speed:0,reach:M.bite.reach_m,wind:M.bite.wind_s,strike:.24,dmg:B.attacks.bite,cd:M.bite.cd_s,lunge:0,rec:.5,turn:3},dx,dz,d),0]; },(g,s,dt,t)=>animBorer(g,dt,t,2,true)); };
// ---------- The Great Borer (mini-boss, 40) : where the 3 paths meet, a combo of the three. Crystal rain from the roof, a charge down the rails
// (it dives into the rock and comes out somewhere else), roots that hold you 2 s. Its mouth : a ring of stone teeth that turns
function greatBrain(c,dt,t,dx,dz,d){ const B=VB('greatborer'), M=B.moves, A=B.attacks, N=B.minimum, H=UG_BORER; c.rcd=(c.rcd??3)-dt; c.ccd=(c.ccd??6)-dt; c.ocd=(c.ocd??5)-dt;
  const fight=!player.dead&&dxz(player.pos,H)<M.leash_m; bBossBar(c,fight&&c.seen);
  if(!fight){ bClearAoe(c); c.yOff=0; c.g.visible=true; if(vHome(c,dt,M.speed_mps)>2) return [M.speed_mps,0]; c.seen=false; c.hp=Math.min(c.max,c.hp+c.max*.05*dt); return [0,0]; }
  if(!c.seen&&dxz(player.pos,H)>H.r) return [0,0]; if(!c.seen){ c.seen=true; msg('The floor of the hall cracks. <b>The Great Borer</b> !',2.4); SHAKE=Math.max(SHAKE,.8); SFX.growl(); }
  if(c.state==='under'){ c.g.visible=false; if(c.t<=0){ const a=vRS(0,6.28); c.pos.set(H.x+Math.sin(a)*(H.r-6),0,H.z+Math.cos(a)*(H.r-6)); c.g.visible=true; vDirt(c.pos,0x4a4038,40); SHAKE=Math.max(SHAKE,.5); c.state='recover'; c.t=.8; } return [0,0]; }
  if(c.state==='dash'){ const k=1-c.t/c.dashT; c.pos.x=lerp(c.jfrom.x,c.jto.x,k); c.pos.z=lerp(c.jfrom.z,c.jto.z,k); if(c.t<=0){ c.state='under'; c.t=M.charge.under_s; vDirt(c.pos,0x4a4038,30); } return [14,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,2); if(c.t<=0){ if(c.state==='cwind'){ c.state='dash'; c.jfrom=c.pos.clone(); c.t=c.dashT; } else { c.state='recover'; c.t=.6; } } return [0,0]; }
  if(c.state==='recover') return [0,0];
  if(c.rcd<=0){ c.state='rwind'; c.t=M.rain.wind_s; c.rcd=M.rain.cd_s; for(let i=0;i<M.rain.count;i++){ const a=vRS(0,6.28), r=i?vRS(2,7):0; bAoe(c,player.pos.x+Math.sin(a)*r,player.pos.z+Math.cos(a)*r,M.rain.radius_m,M.rain.wind_s+i*.15,A.rain,N.rain,{col:pickS(CRY_COL)}); } beep(1200,.6,'triangle',.02,0,1.6); return [0,0]; }   // crystals fall from the roof
  if(c.ocd<=0){ c.state='owind'; c.t=M.roots.wind_s; c.ocd=M.roots.cd_s; bAoe(c,player.pos.x,player.pos.z,M.roots.radius_m,M.roots.wind_s,A.roots,N.roots,{col:0x8a6a3a,fx:()=>{ addEffect('grab',{s:M.roots.hold_s}); msg('Roots hold you !',1.2); }}); return [0,0]; }
  if(c.ccd<=0&&d>5){ const fx=dx/(d||1), fz=dz/(d||1), l=Math.min(H.r*1.6,d+10); c.state='cwind'; c.t=M.charge.wind_s; c.ccd=M.charge.cd_s; c.jto=V3(c.pos.x+fx*l,0,c.pos.z+fz*l); c.dashT=l/M.charge.speed_mps;
    for(let i=1;i<=6;i++){ const s=i/6*l; bAoe(c,c.pos.x+fx*s,c.pos.z+fz*s,2.2,M.charge.wind_s+c.dashT*i/6,A.charge,N.charge,{col:0xffb0a0}); } SFX.growl(); return [0,0]; }   // the charge down the rails
  return [bMelee(c,dt,{speed:M.speed_mps,reach:M.bite.reach_m,wind:M.bite.wind_s,strike:.25,dmg:A.bite,min:N.bite,cd:M.bite.cd_s,lunge:2,rec:.5,turn:3},dx,dz,d),0]; }
CREATURE_UPDATE.greatborer=(c,dt,t)=>{ if(c.dead) bBossBar(c,false); mTick(c,dt,t,greatBrain,(g,s,dt,t)=>animBorer(g,dt,t,s+1,false)); };

// ---------- the spawn
function spawnUnderground(){ const R=UNDERGROUND;
  UG8.fx=vSpawn('minerrat','minerrat',new THREE.Group(),WX0+6,WZ0+6,{calm:true}); UG8.fx.kind='ugfx'; CREATURE_UPDATE.ugfx=(c,dt)=>bTickAoe(c,dt);   // owns the warnings of the dead and the hidden : far off in the rock
  const top={x0:-780,x1:-666,z0:R.z0,z1:R.z1}, mid={x0:-870,x1:-740,z0:R.z0,z1:R.z1}, bot={x0:R.x0,x1:-850,z0:R.z0,z1:R.z1};
  for(const s of scatter(9,top,(x,z)=>ugFree(x,z,2)&&Math.hypot(x-UG_ARRIVE.mine.x,z-UG_ARRIVE.mine.z)>18,24)){ const n=3+Math.floor(rnd()*2), dp=ugW(s.x)/.4;
    for(let i=0;i<n;i++){ const a=i/n*6.28; UG8.rats.push(bSpawn('minerrat','minerrat',makeRat(false),s.x+Math.sin(a)*3,s.z+Math.cos(a)*3,{rad:.45,lockY:1,tall:1.8,fadeC:0x8a7a6a,diff:bDiff('minerrat',clamp(dp,0,1))})); }
    if(rnd()<.45) UG8.rats.push(bSpawn('ratforeman','ratforeman',makeRat(true),s.x+2,s.z-2,{rad:.55,lockY:1.2,tall:2.2,fadeC:0xd0a060,diff:bDiff('ratforeman',clamp(dp,0,1))})); }
  for(const s of scatter(18,mid,(x,z)=>ugFree(x,z,2)&&Math.hypot(x-UG_BORER.x,z-UG_BORER.z)>UG_BORER.r+6,14)){ const c=bSpawn('crystalcrawler','crystalcrawler',makeCrawler(),s.x,s.z,{rad:.7,lockY:.6,fadeC:0x9ad0f0,diff:bDiff('crystalcrawler',clamp((ugW(s.x)-.3)/.4,0,1))}); mHold(c,'wall'); c.onRevive=o=>mHold(o,'wall');
    c.onDie=o=>{ const S0=VM('crystalcrawler').shards; burst(o.pos.clone().add(V3(0,.8,0)),o.g.userData.col,30,6,.8); bAoe(UG8.fx,o.pos.x,o.pos.z,S0.radius_m,S0.wind_s,VB('crystalcrawler').attacks.shards,0,{col:o.g.userData.col}); o.g.userData.cry.visible=false; return false; }; }
  for(const s of scatter(8,bot,(x,z)=>ugFree(x,z,3)&&Math.hypot(x-UG_BORER.x,z-UG_BORER.z)>UG_BORER.r+4,26)){ const c=bSpawn('deepborer','deepborer',makeBorer(1,false),s.x,s.z,{rad:.6,lockY:.8,tall:2,fadeC:0xc0b0a0,noShove:true,diff:bDiff('deepborer',clamp((ugW(s.x)-.65)/.35,0,1))}); mHold(c,'under'); c.onRevive=o=>mHold(o,'under'); UG8.borers.push(c); }
  { const H=UG_BORER, c=bSpawn('greatborer','greatborer',makeBorer(4,true),H.x,H.z,{rad:2,lockY:1.2,tall:3,fadeC:0xffb0a0,noFlinch:true,away:60}); c.onHit=bStaggerOnCharged; UG8.borer=c;
    c.onDie=o=>{ bBossBar(o,false); st8().borer=true; msg('<b>The Great Borer</b> stops. Its teeth stop turning.',2.6); return false; }; } }
try{ spawnUnderground(); }catch(e){ console.error('[24] the Underground creatures could not spawn',e); }

// ---------- the ways in and out (each one a black screen of 1 s) ; a fall into a black pit sends you back up, hurt
function ugGo(x,z,yaw,then){ fade(true); setTimeout(()=>{ player.pos.set(x,0,z); player.pos.y=hAt(x,z); player.h=yaw; cam.yaw=yaw; cam.pos.set(x-Math.sin(yaw)*8,player.pos.y+5,z-Math.cos(yaw)*8); cam.look.copy(player.pos);
  camera.position.copy(cam.pos); farCullTick(cam.pos); fade(false); if(then) then(); },1000); }
const UG_WAYS={mine:{name:'the old mine',back:()=>{ const p=caveAt(0,40.5,0); return [p.x,p.z,Math.PI/2]; }},crystal:{name:'the crystal cave',back:()=>[UG_HOLES.crystal.x+5,UG_HOLES.crystal.z,Math.PI/2]},roots:{name:'the roots tunnel',back:()=>[UG_HOLES.roots.x+5,UG_HOLES.roots.z,Math.PI/2]}};
const ugIn=k=>{ const A=UG_ARRIVE[k]; st8().ug=Object.assign(st8().ug||{},{[k]:true}); ugGo(A.x-3,A.z,-Math.PI/2,()=>msg(k==='mine'?'The rails go down into the black. <b>The Underground</b> : the rat galleries.':k==='crystal'?'The crystals sing as you pass. <b>The Underground</b> : the crystal hall.':'Roots everywhere, wet, and spores floating. <b>The Underground</b> : the bottom. The hardest corner.',3)); };
for(const k of Object.keys(UG_ARRIVE)){ const A=UG_ARRIVE[k]; addInteract({pos:V3(A.x,hAt(A.x,A.z),A.z),r:2.6,label:()=>'Climb back up to the daylight ('+UG_WAYS[k].name+')',act:()=>{ const [x,z,y]=UG_WAYS[k].back(); ugGo(x,z,y); }});
  const fr=new Frame(A.x,hAt(A.x,A.z),A.z,Math.PI/2); fr.box(.3,4,.3,MAT.beam,-2,2,0,0); fr.box(.3,4,.3,MAT.beam,2,2,0,0); fr.box(4.6,.35,.35,MAT.beam,0,4,0,0); lightSrc(A.x,hAt(A.x,A.z)+3,A.z,0xffc080,20,1); }   // the way up : a timber frame and a lantern
{ const way=INTERACT.find(o=>{ try{ return o.label()==='The way down'; }catch(e){ return false; } }); if(way){ way.label=()=>'Go down the old mine'; way.act=()=>ugIn('mine'); } }   // your cave's way down (04e) now goes in
{ const H=UG_HOLES.crystal, y=hAt(H.x+3,H.z), fr=new Frame(H.x,y,H.z,H.ry), blue=new THREE.MeshBasicMaterial({color:0x6ad0ff});   // the doc west hole : a high narrow slit lined with blue crystals that sing
  fr.box(1.4,9,2.4,UGM.black,0,4.5,-.6,0); for(let i=0;i<16;i++){ const s=i<8?-1:1; fr.geo(G('ugSlitC',()=>new THREE.OctahedronGeometry(.4,0).scale(.6,1.8,.6)),blue,s*RS(.8,1.3),RS(.3,8),RS(-.2,.6),RS(-.4,.4),RS(0,3),s*.5,1,RS(.7,1.4),1,false); }
  lightSrc(H.x+2,y+3,H.z,0x6ad0ff,22,.6); addInteract({pos:V3(H.x+2,y,H.z),r:2.6,label:()=>'Squeeze into the crystal cave',act:()=>ugIn('crystal')}); }
{ const H=UG_HOLES.roots, y=hAt(H.x+3,H.z), fr=new Frame(H.x,y,H.z,H.ry);   // the doc east hole : hidden behind a cascade of fallen mushrooms
  fr.box(2.6,2.6,2.6,UGM.black,0,1.3,-.8,0); for(let i=0;i<7;i++){ const s=RS(1.2,2.6); fr.geo(G('ugMush',()=>new THREE.SphereGeometry(1,10,6,0,6.28,0,1.6)),MC(pickS([0x8a5aa0,0x6a4a8a,0xa07ab0])),RS(-2.2,2.2),RS(.2,3.4),RS(.6,2),RS(-.8,.8),RS(0,3),RS(-.8,.8),s,s*.5,s,true); }
  addInteract({pos:V3(H.x+3,y,H.z),r:2.8,label:()=>'Crawl in behind the fallen mushrooms',act:()=>ugIn('roots')}); }
const UG_T={sing:0,fell:false};
function ugTick(dt,t){ const P=player.pos;
  { const H=UG_HOLES.crystal, d=dxz(P,{x:H.x+3,z:H.z}); if(d<18){ UG_T.sing-=dt; if(UG_T.sing<=0){ UG_T.sing=.9; beep(pickS([880,990,1175,1320]),.6,'sine',.02*(1-d/18),0,1.2); } } }   // the crystals sing as you pass
  if(!inUG(P.x,P.z,.3)) return;
  if(P.y<-6&&!UG_T.fell&&!player.dead){ UG_T.fell=true; const A=Object.values(UG_ARRIVE).sort((a,b)=>dxz(a,P)-dxz(b,P))[0]; msg('You fall into the black...',1.6); hurtPlayer(60,P,0); ugGo(A.x-3,A.z,-Math.PI/2,()=>{ UG_T.fell=false; }); }
  if(Math.hypot(P.x-GRUBHOLLOW.x,P.z-GRUBHOLLOW.z)<40&&Math.random()<dt*8) SMOKEP.spawn(P.x+vRS(-14,14),P.y+vRS(.5,4),P.z+vRS(-14,14),vRS(-.2,.2),vRS(0,.2),vRS(-.2,.2),.5,.15,new THREE.Color(0xd8e0c0),1,0,0,.99);   // floating spores
  if(Math.random()<dt*2) SMOKEP.spawn(P.x+vRS(-8,8),P.y+vRS(2,6),P.z+vRS(-8,8),0,vRS(-.6,-.3),0,.4,.06,new THREE.Color(0x9aa0b0),1,0,0,.99); }   // dripping water
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) ugTick(dt,GAME.t); return r; }; }

// ----- 25_bloodq.js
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

// ----- 26_whitepeaks.js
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

// ----- 27_peak.js
// ============================================================================
// Step 8 : The Peak (7.10) and Summit Road. The highest mountain, climbed only from the back of the Whitepeaks : a ledge road along two mountains
// (one hangs over it), a gorge full of cloud and its isles, then the Peak : the Foot (a plateau, its goats, its falling rocks), the Cliffs (stone eagles,
// the wind), the Glaciers (ice wraiths in the white fog, cold 60), the Summit (black rock above the clouds, a violet sky with stars, cold 90, the stone
// ring, its four wardens and the Peak Elder asleep in it). One shelter and one cave on each tier. The shape itself is 20_world8.js's peakH (01e's numbers)
// ============================================================================
const PKV=()=>BAL.world8.peak||{};
const PK8={fires:[],bridges:[],runes:[],slides:[],gust:{t:6,warn:0,dir:null},soupT:0,wardens:[],elder:null,kills:[],rope:null,lastU:0,cave:null};
const pkA=u=>PK.a0+u*PK.turns*6.2832;
function pkAt(u,off=0){ const th=pkA(u), r=lerp(PK.ramp_r0,PK.ramp_r1,u)+off; return {x:PEAK.x+Math.cos(th)*r,z:PEAK.z+Math.sin(th)*r,y:pkRampH(u),ry:-th,th}; }
const pkIn=P=>Math.atan2(-Math.cos(P.th),-Math.sin(P.th));   // a shelter on a landing : its door looks back at the road
const pkDP=p=>Math.hypot(p.x-PEAK.x,p.z-PEAK.z);
const inSR=p=>p.x>-1012&&p.x<-750&&p.z>-262&&p.z<-140&&pkDP(p)>PK.r_foot+2;
const inPeak=p=>pkDP(p)<PK.r_foot+3&&(p.y??hAt(p.x,p.z))>PK.h_edge-6;
function pkTier(p){ const y=p.y??hAt(p.x,p.z); return y>365?3:y>260?2:y>PK.h_foot+2?1:0; }
function pkSnowK(p){ return inSR(p)||(inPeak(p)&&pkTier(p)>=2)?1:0; }                // 26's tick : the snow falls, the cold counts
function pkCold(p){ const V=PKV(); if(inSR(p)) return PK8.soupT>0?0:(V.cold_road||40); if(!inPeak(p)) return null; if(PK8.soupT>0) return 0; const t=pkTier(p); return t===3?(V.cold_summit||90):t===2?(V.cold_glacier||60):0; }
const pkDiff=(tier,k=RS(0,1))=>{ const T=(PKV().tiers||[[85,87],[88,90],[91,93],[94,96]])[tier]; return lerp(T[0],T[1],k); };

// ---------- the names, the light
ZONES8.unshift({name:'THE STONE RING',test:p=>inPeak(p)&&pkDP(p)<PK.top_r+1},{name:'THE SUMMIT',test:p=>inPeak(p)&&pkTier(p)===3},{name:'THE GLACIERS',test:p=>inPeak(p)&&pkTier(p)===2},
  {name:'THE CLIFFS',test:p=>inPeak(p)&&pkTier(p)===1},{name:'THE FOOT OF THE PEAK',test:p=>inPeak(p)},{name:'THE CLOUD ISLES',test:p=>inSR(p)&&p.x>SR_GORGE.x0-4},{name:'SUMMIT ROAD',test:p=>inSR(p)});
BIOME_ATMO.push({id:'sroad',box:{x0:-1010,x1:-752,z0:-258,z1:-144},e:14,fog:[0xc4ccd4,0x1a2030],dens:[.0062,.009],sky:0xb8c4d0,mist:0xe8ecf0,hemi:1.08,moon:.85});
Object.assign(VDOT,{madgoat:'#d8d0c0',stoneeagle:'#7a7468',icewraith:'#a8d8f0',summitwarden:'#8a5cff',peakelder:'#e8e8f0'});
for(const [k,F] of Object.entries({goatwool:{n:'Goat Wool',c:0xb8b0a0,r:0,say:'Old Tamsin\'s goats. It counts as Grey Wool.'},stonequill:{n:'Stone Quill',c:0x7a7468,r:1,mineral:true,say:'A stone eagle\'s feather, sharp as a flint.'},
  runestone:{n:'Rune Stone',c:0x3a2a5a,r:2,mineral:true,say:'A summit warden\'s heart. Master Quill needs four for the Highcairn Refuge.'},oldrope:{n:'Old Rope',c:0x8a7a5a,r:1,mineral:true,say:'A dead climber\'s rope, stiff with frost.'},
  elderwool:{n:'Elder Wool',c:0xe8e8f0,r:4,say:'Silver wool from a beast older than the kingdom. It snows inside it.'},elderhorn:{n:'Elder Horn',c:0xd8d0b8,r:4,mineral:true,say:'For the Elder\'s Axe.'}})) FABRICS[k]=FABRICS[k]||F;
const PKM={rock:MC(0x6a6a70),dark:MC(0x2a2a32),cliff:MC(0x5a5048),snow:MC(0xe8eef4),wood:MC(0x5a4632),rope:MC(0x8a7a5a),plank:MC(0x7a6248),cloud:new THREE.MeshLambertMaterial({color:0xf2f4f8,transparent:true,opacity:.93,depthWrite:false,fog:true}),
  quartz:glowMat(0xe8b8c8,0xe8a8c0,.9),ice:glowMat(0x5aa8e0,0x3a88c8,.55,{transparent:true,opacity:.82}),rune:glowMat(0x3a2a5a,0x8a5cff,1.6),runeOff:MC(0x2a2236),beam:new THREE.MeshBasicMaterial({color:0xfff4d8,transparent:true,opacity:.16,depthWrite:false}),
  frozen:MC(0x8aa8c0),tent:MC(0x9a4a2a),stoneS:MC(0x4a4a52)};

// ---------- Summit Road : the overhang, the cloud sea, the isles' bridges, a fire half-way
{ const P=SROAD[1], Q=SROAD[2], x=(P[0]+Q[0])/2, z=(P[1]+Q[1])/2, y=(P[2]+Q[2])/2, ry=Math.atan2(Q[0]-P[0],Q[1]-P[1]), fr=new Frame(x,y,z,ry);   // a mountain hangs over the road : you walk in its shadow
  fr.box(15,4,16,PKM.rock,-1,9.5,0,0,.1,0,.06); fr.box(9,3,12,PKM.snow,-1.5,12,0,0,.1,0,.06); for(const s of [-1,1]) fr.box(2.6,9,3,PKM.rock,-5.6,4.5,s*5.4);
  for(const s of [-1,1]){ const w=fr.world(-5.6,0,s*5.4); addSolid(w.x,w.z,2.6,3,ry,y+9); } }
{ const G=SR_GORGE, m=new THREE.Mesh(new THREE.PlaneGeometry(G.x1-G.x0+40,G.z1-G.z0+30).rotateX(-Math.PI/2),PKM.cloud); m.position.set((G.x0+G.x1)/2,G.cloud,(G.z0+G.z1)/2); m.renderOrder=2; scene.add(m);   // the sea of cloud
  const pg=new THREE.IcosahedronGeometry(1,1); for(let i=0;i<46;i++){ const p=new THREE.Mesh(pg,PKM.cloud), s=RS(4,11); p.scale.set(s,s*.4,s*RS(.8,1.3)); p.position.set(RS(G.x0,G.x1),G.cloud+RS(-2,5),RS(G.z0-10,G.z1+10)); p.renderOrder=2; scene.add(p); } }
{ const C=[[SROAD[4][0],SROAD[4][1],0],...SR_ISLES.map(I=>[I[0],I[1],I[2]]),[PEAK.x-PK.r_foot+6,PEAK.z,0]], pts=[];   // rim to rim : each end on the ground it starts from
  for(let i=0;i<C.length-1;i++){ const [x0,z0,r0]=C[i], [x1,z1,r1]=C[i+1], l=Math.hypot(x1-x0,z1-z0), ux=(x1-x0)/l, uz=(z1-z0)/l, a=[x0+ux*Math.max(0,r0-3.2),z0+uz*Math.max(0,r0-3.2)], b=[x1-ux*Math.max(0,r1-3.2),z1-uz*Math.max(0,r1-3.2)];
    pts.push([a[0],a[1],hAt(a[0],a[1])],[b[0],b[1],hAt(b[0],b[1])]); }
  for(let i=0;i<pts.length-1;i+=2){ const [ax,az,ah]=pts[i], [bx,bz,bh]=pts[i+1], len=Math.hypot(bx-ax,bz-az), B={ax,az,ah,bx,bz,bh,len,ux:(bx-ax)/len,uz:(bz-az)/len,sag:.45}; PK8.bridges.push(B);
    const ry=Math.atan2(B.ux,B.uz); for(let s=1.2;s<len-1.2;s+=.7){ const t=s/len, x=ax+B.ux*s, z=az+B.uz*s, y=lerp(ah,bh,t)-B.sag*Math.sin(Math.PI*t); if(y<hAt(x,z)+.05&&s>3&&s<len-3) continue;
      new Frame(x,y,z,ry).box(1.9,.08,.36,PKM.plank,0,-.04,0,0,0,0,0,false); }
    for(const sd of [-1,1]){ const f=new Frame(ax,ah,az,ry); for(const e of [0,len]) f.cyl(.08,.1,1.3,PKM.wood,sd*1,.65+(e?bh-ah:0),e,5); f.geo(G('srRope'+i,()=>new THREE.CylinderGeometry(.03,.03,len,4).rotateX(Math.PI/2)),PKM.rope,sd*1,1.05+(bh-ah)/2,len/2,Math.atan2(-(bh-ah),len),0,0,1,1,1,false); } } }
{ const _h=hAt; hAt=function(x,z){ const g=_h(x,z); if(x<-892||x>-738||z<-252||z>-148) return g;   // the rope bridges : you walk on the planks, between them is the cloud
  for(const B of PK8.bridges){ const px=x-B.ax, pz=z-B.az, t=(px*B.ux+pz*B.uz)/B.len; if(t<0||t>1) continue; if(Math.abs(px*B.uz-pz*B.ux)>1.15) continue; return lerp(B.ah,B.bh,t)-B.sag*Math.sin(Math.PI*t); } return g; }; }   // on the planks, the planks decide (the isles' rims are steep on the 2 m grid)
const pkOnBridge=p=>{ const g=hAt(p.x,p.z); return p.x>-892&&p.x<-738&&PK8.bridges.some(B=>{ const px=p.x-B.ax, pz=p.z-B.az, t=(px*B.ux+pz*B.uz)/B.len; return t>0&&t<1&&Math.abs(px*B.uz-pz*B.ux)<1.15&&Math.abs(lerp(B.ah,B.bh,t)-B.sag*Math.sin(Math.PI*t)-g)<.05; }); };
PK8.fires.push(wpFire(SROAD[4][0]-5,SROAD[4][1]+2.6,false));   // half-way : a free fire at the road's end, before the isles
for(let i=0;i<34;i++){ const t=rnd()*(SROAD.length-1.01), k=Math.floor(t), f=t-k, A=SROAD[k], B=SROAD[k+1], s=rnd()<.5?-1:1, ux=B[0]-A[0], uz=B[1]-A[1], l=Math.hypot(ux,uz), x=lerp(A[0],B[0],f)+uz/l*s*RS(4.5,8), z=lerp(A[1],B[1],f)-ux/l*s*RS(4.5,8), y=hAt(x,z), r=RS(.6,1.6);
  new Frame(x,y,z,rnd()*6).geo(G('pkRock',()=>new THREE.DodecahedronGeometry(1,0)),PKM.rock,0,r*.4,0,0,0,0,r,r*.7,r).geo(G('pkRockS',()=>new THREE.DodecahedronGeometry(1,0)),PKM.snow,0,r*.85,0,0,0,0,r*.8,r*.25,r*.8); }
{ const R={x:SR_GORGE.x0+4,z:-200}; addInteract({pos:V3(R.x,hAt(R.x,R.z),R.z),r:2.2,when:()=>player.pos.y<SR_GORGE.cloud,label:()=>'Climb the old rope (back to the Whitepeaks\' edge)',act:()=>ugGo(SROAD[0][0]+2,SROAD[0][1],-Math.PI/2)});
  new Frame(R.x,hAt(R.x,R.z),R.z).cyl(.05,.05,70,PKM.rope,0,35,0,4); }   // fallen into the cloud : the gorge's floor, and a rope back up

// ---------- the Peak : the Foot's quartz cave (a tunnel on the plateau), the three caves of the ledge road (a roof, an outer wall), the shelters
function pkRoof(u0,u1,o){ const rs=[]; for(let u=u0;u<u1;){ const P=pkAt(u), r=lerp(PK.ramp_r0,PK.ramp_r1,u), du=3.2/(r*PK.turns*6.2832), fr=new Frame(P.x,P.y,P.z,P.ry);
    fr.box(PK.half*2+3,1.8,3.5,o.roof,0,6.6+RS(-.3,.3),0); fr.box(1.6,7,3.5,o.wall,PK.half+.8,3.2,0); const w=fr.world(PK.half+.8,0,0); addSolid(w.x,w.z,1.6,3.5,P.ry,P.y+7);
    if(o.deco) o.deco(fr,u,P); rs.push(P); u+=du; } return rs; }
PK8.caves=[
  {name:'THE WIND TUNNEL',u0:.08,u1:.15,roof:PKM.cliff,wall:PKM.cliff,deco:(fr)=>{ if(rnd()<.45) fr.geo(G('pkNest',()=>new THREE.TorusGeometry(1.1,.45,5,9).rotateX(Math.PI/2)),PKM.wood,RS(-2,2),5.3,0); }},
  {name:'THE BLUE ICE CAVE',u0:.36,u1:.44,roof:PKM.ice,wall:PKM.ice,deco:(fr)=>{ for(let i=0;i<2;i++) fr.geo(G('pkTite',()=>new THREE.ConeGeometry(.22,1.3,5).rotateX(Math.PI)),PKM.ice,RS(-2.5,2.5),5.1,RS(-1.4,1.4),0,0,0,1,1,1,false);
    if(rnd()<.3) fr.box(.5,1.7,.4,PKM.frozen,-(PK.half+.6),.9,0); }},
  {name:'THE RUNE STAIR',u0:.86,u1:.95,roof:PKM.dark,wall:PKM.dark,deco:(fr,u,P)=>{ for(const s of [-1,1]){ const m=new THREE.Mesh(G('pkRune',()=>new THREE.BoxGeometry(.12,.7,.5)),PKM.runeOff), w=fr.world(s*(PK.half+.02),1.7,0); m.position.copy(w); m.rotation.y=P.ry; scene.add(m); PK8.runes.push({m,u}); } }},
];
for(const C of PK8.caves){ C.pts=pkRoof(C.u0,C.u1,C); const M=pkAt((C.u0+C.u1)/2); lightSrc(M.x,M.y+3,M.z,C.wall===PKM.ice?0x7ac8ff:C.wall===PKM.dark?0x8a5cff:0xffd8a8,14,1); ZONES8.unshift({name:C.name,test:p=>{ const R=pkRamp(p.x,p.z); return R&&Math.abs(R.off)<PK.half+1&&R.u>C.u0&&R.u<C.u1&&inPeak(p); }}); }
{ const x0=PEAK.x-PK.r_foot+3, x1=PEAK.x-PK.ramp_r0-1, z=PEAK.z;   // the quartz cave : rosy crystals, holes in the roof where the sun comes in
  for(let x=x0;x<x1;x+=3.2){ const y=hAt(x,z), fr=new Frame(x,y,z,Math.PI/2), hole=Math.abs(x-x0-9)<1.7||Math.abs(x-x0-21)<1.7;
    if(!hole) fr.box(10,1.8,3.4,PKM.rock,0,6.6,0); else fr.geo(G('pkBeam',()=>new THREE.CylinderGeometry(1.2,1.6,7,8,1,true)),PKM.beam,0,3,0,0,0,0,1,1,1,false);
    for(const s of [-1,1]){ fr.box(1.6,7,3.4,PKM.rock,s*4.4,3.2,0); const w=fr.world(s*4.4,0,0); addSolid(w.x,w.z,1.6,3.4,Math.PI/2,y+7);
      for(let i=0;i<2;i++) fr.geo(G('pkQz',()=>new THREE.ConeGeometry(.3,1.6,5)),PKM.quartz,s*RS(3,3.6),RS(.6,4.5),RS(-1.5,1.5),RS(-.5,.5),0,s*RS(.3,.9),1,RS(.8,1.6),1,false); } }
  lightSrc((x0+x1)/2,hAt((x0+x1)/2,z)+3,z,0xffb8d0,16,1); ZONES8.unshift({name:'THE QUARTZ CAVE',test:p=>Math.abs(p.z-z)<4.5&&p.x>x0-1&&p.x<x1+1&&inPeak(p)}); }
// a shelter : four stone walls, a door on the path side, a fire in front ; f(fr,y) puts in what is inside
function pkHut(x,z,ry,w,d,f,stone=PKM.rock){ const y=hAt(x,z), fr=new Frame(x,y,z,ry);
  fr.box(w,3,.5,stone,0,1.5,-d/2); for(const s of [-1,1]){ fr.box(.5,3,d,stone,s*w/2,1.5,0); fr.box((w-1.6)/2,3,.5,stone,s*(w/4+.4),1.5,d/2); } fr.box(w+.6,.4,d+.6,PKM.wood,0,3.1,0).box(w+.2,.3,d+.2,PKM.snow,0,3.4,0);
  for(const [lx,lz,lw,ld] of [[0,-d/2,w,.5],[-w/2,0,.5,d],[w/2,0,.5,d],[-(w/4+.4),d/2,(w-1.6)/2,.5],[w/4+.4,d/2,(w-1.6)/2,.5]]){ const p=fr.world(lx,0,lz); addSolid(p.x,p.z,lw,ld,ry,y+3); }
  WP8.warm.push({x,z,r:Math.max(w,d)/2}); if(f) f(fr,y); return {fr,y}; }
{ const th=PK.a0+.55, x=PEAK.x+Math.cos(th)*97, z=PEAK.z+Math.sin(th)*97, ry=-th-Math.PI/2+Math.PI;   // the Foot : The Goatherd's Shelter, Old Tamsin and her goats' wool
  pkHut(x,z,ry,6,5,fr=>{ fr.box(1.6,.5,.8,PKM.wood,-1.8,.25,-1.6).box(.8,.8,.8,MC(0xd8d0c0),1.9,.4,-1.8); });
  const V=()=>PKV().tamsin||{}; const n=npc8('Old Tamsin',{skin:0xc8a088,hair:0xd8d4cc,hairStyle:'bun',build:'slim',top:'robe',topC:0x6a5a48,bottom:'skirt',botC:0x4a3a2a,age:2,dirt:1},x+Math.sin(ry)*.2,z+Math.cos(ry)*.2,ry+Math.PI);
  n.talk.act=()=>say('Old Tamsin',['Up from the isles, are you ? The goats went mad the day the wind changed. Mind their horns at the edges.','Soup, milk, wool. The soup keeps the cold off you for a while : you will want that higher up.']);
  const at=V3(x,hAt(x,z),z); addInteract({pos:at,r:3,label:()=>`Hot soup (Life, and the cold does nothing for 2 min) · ${V().soup.price} $`,act:()=>{ const P=V().soup; if(S.money<P.price){ msg('Not enough money.',1.4); return; } S.money-=P.price; S.hp=Math.min(heroMaxHp(),S.hp+heroMaxHp()*P.heal); PK8.soupT=P.s; renderLife(); renderMoney(); msg('Hot. The cold can wait.',1.6); }});
  addInteract({pos:at,r:3,label:()=>`Goat milk (Life) · ${V().milk.price} $`,act:()=>{ const P=V().milk; if(S.money<P.price){ msg('Not enough money.',1.4); return; } S.money-=P.price; S.hp=Math.min(heroMaxHp(),S.hp+heroMaxHp()*P.heal); renderLife(); renderMoney(); msg('Warm, a bit sour.',1.4); }});
  addInteract({pos:at,r:3,label:()=>`Goat wool (counts as Grey Wool) · ${V().wool.price} $`,act:()=>{ const P=V().wool; if(S.money<P.price){ msg('Not enough money.',1.4); return; } S.money-=P.price; bqGive('goatwool',1); renderMoney(); }});
  PK8.fires.push(wpFire(x+Math.sin(ry)*5,z+Math.cos(ry)*5,false)); PK8.shelter={x,z}; }
{ const P=pkAt(.2,PK.half+3.6); pkHut(P.x,P.z,pkIn(P),4,4,fr=>fr.box(1.2,.8,.8,PKM.wood,0,.4,-1),PKM.cliff);   // the Cliffs : Eagle Watch, its chest and the rope down
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,when:()=>!st8().pkWatchChest,label:()=>'Open the watchmen\'s chest',act:()=>{ st8().pkWatchChest=true; const m=Math.round(RS(260,420)); S.money+=m; bqGive('stonequill',2); renderMoney(); msg(`<b>+${m} $</b>, and two stone quills.`,2); }});
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,when:()=>!st8().pkRope,label:()=>'Drop the old rope down the cliff (a shortcut)',act:()=>{ st8().pkRope=true; beep(160,.5,'sawtooth',.03,0,.3); msg('The rope unrolls down the cliff. From below, you can climb it now.',2.4); }});
  const B=pkAt(.03,-(PK.half+.25)); new Frame(B.x,B.y,B.z).cyl(.05,.05,P.y-B.y,PKM.rope,0,(P.y-B.y)/2,0,4); PK8.rope=B;
  addInteract({pos:V3(B.x,B.y,B.z),r:2,when:()=>st8().pkRope,label:()=>'Climb the rope to Eagle Watch',act:()=>ugGo(P.x,P.z,P.th+Math.PI)});
  ZONES8.unshift({name:'EAGLE WATCH',test:p=>dxz(p,P)<6&&Math.abs((p.y??0)-P.y)<6}); }
{ const P=pkAt(.52,PK.half+3.6); pkHut(P.x,P.z,pkIn(P),4.6,4,(fr)=>{ fr.cone(2.2,2.6,PKM.tent,0,0,0,6); for(const s of [-1,1]) fr.box(.5,1.8,.5,PKM.frozen,s*1.4,.4,1.2,0,.9,0,0); },PKM.ice);   // the Glaciers : the Frozen Bivouac
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,label:()=>'Read the climbers\' journal',act:()=>say('A frozen journal',['Day 9. Above the clouds at last. The ring of stones is there, as the old songs said, and something sleeps in it, white as the snow.','Day 10. The wardens woke when we came near. Bram stayed behind. The king\'s men went up this road too, long ago, to see the beast that saw the Cloak sewn.','Day 11. Too cold to hold the pen. If you read this, take our furs. We will not need them.'])});
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,when:()=>!st8().pkFurs,label:()=>'Take the climbers\' furs (cold resistance)',act:()=>{ st8().pkFurs=true; msg(`The climbers' furs : <b>+${PKV().furs_cold_res||20} cold resistance</b>, for good.`,2.4); }});
  ZONES8.unshift({name:'THE FROZEN BIVOUAC',test:p=>dxz(p,P)<6&&Math.abs((p.y??0)-P.y)<6}); }
{ const P=pkAt(.975,PK.half+3.6); pkHut(P.x,P.z,pkIn(P),4,4,fr=>{ fr.box(1.4,1,1,PKM.dark,0,.5,-1.2).box(1.2,.08,.8,PKM.rune,0,1.04,-1.2); for(const s of [-1,1]) fr.box(.1,.8,.6,PKM.rune,s*1.76,1.6,0); },PKM.dark);   // the Summit : the Rune Shrine
  lightSrc(P.x,P.y+2,P.z,0x8a5cff,10,1);
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,when:()=>st8().pkShrine!==wpDay(),label:()=>'Lay your hands on the altar',act:()=>{ st8().pkShrine=wpDay(); S.hp=heroMaxHp(); renderLife(); burst(player.pos.clone().add(V3(0,1,0)),0x8a5cff,30,3,.8); beep(440,1.2,'sine',.04,0,1.5); msg('The runes burn violet. <b>Your Life is full.</b> (Once a day.)',2.4); }});
  ZONES8.unshift({name:'THE RUNE SHRINE',test:p=>dxz(p,P)<6&&Math.abs((p.y??0)-P.y)<6}); }
for(const u of [.24,.6]){ const P=pkAt(u,1.6); PK8.fires.push(wpFire(P.x,P.z,false)); }   // free fires between the tiers
// the frozen dead in the glacier walls, the Summit's stone ring, the Highcairn Refuge (not for sale yet), snow on the black rock
for(let i=0;i<7;i++){ const u=RS(.25,.56), P=pkAt(u,-(PK.half+.4)), fr=new Frame(P.x,P.y,P.z,P.ry); fr.box(1.6,2.4,1.2,PKM.ice,0,1.2,0,0,0,0,0,false).box(.45,1.7,.35,PKM.frozen,0,1,.05,0,RS(-.3,.3),0,RS(-.2,.2)); }
{ const y=PK.top_h; for(let i=0;i<12;i++){ const a=i/12*6.2832+.13, x=PEAK.x+Math.cos(a)*14, z=PEAK.z+Math.sin(a)*14, h=RS(3.4,4.8); new Frame(x,y,z,-a).box(1.3,h,.8,PKM.stoneS,0,h/2-.3,0).box(1.32,.18,.82,PKM.snow,0,h-.3,0); addSolid(x,z,1.3,.8,-a,y+h); }
  const th=-Math.PI/2, x=PEAK.x+Math.cos(th)*18.5, z=PEAK.z+Math.sin(th)*18.5; pkHut(x,z,-th+Math.PI/2,5,4,fr=>fr.box(1.4,1,.4,PKM.wood,0,1.2,2.02),PKM.dark); WP8.warm.pop();
  addInteract({pos:V3(x,y,z),r:3,label:()=>'The Highcairn Refuge (shut)',act:()=>msg('<b>The Highcairn Refuge</b> : not for sale yet. One day, four rune stones and the money to Master Quill.',2.6)}); }

// ---------- the bodies
const pkPart=(g,geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; g.add(m); return m; };
const PKB={ball:new THREE.SphereGeometry(1,10,8),box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,8),horn:new THREE.TorusGeometry(.5,.16,5,10,4.4)};
function makeGoat(){ const g=new THREE.Group(), fur=MC(0xd0c8b4), horn=MC(0x8a7a60), eye=glowMat(0xd8c020,0xd8b020,.6);
  pkPart(g,PKB.ball,fur,0,.72,0,.42,.36,.62); const h=pkPart(g,PKB.ball,fur,0,.98,.62,.2,.22,.26); g.userData.head=h;
  for(const s of [-1,1]){ const r=pkPart(g,PKB.horn,horn,s*.16,1.12,.6,.85,.85,.85); r.rotation.set(0,s*1.3,0); pkPart(g,PKB.ball,eye,s*.12,1.02,.8,.04,.03,.03); }
  g.userData.legs=[[-.2,.3],[.2,.3],[-.2,-.3],[.2,-.3]].map(([x,z])=>pkPart(g,PKB.cyl,fur,x,.28,z,.07,.56,.07)); return g; }
function makeEagle(){ const g=new THREE.Group(), st=MC(0x7a7468), dk=MC(0x2a2a2a), eye=glowMat(0xff8a20,0xff7a10,1.4);
  pkPart(g,PKB.ball,st,0,.7,0,.5,.45,.9); pkPart(g,PKB.ball,st,0,1.05,.75,.28,.28,.3); pkPart(g,PKB.box,dk,0,1,1.05,.1,.12,.25); for(const s of [-1,1]) pkPart(g,PKB.ball,eye,s*.13,1.12,.92,.04,.04,.04);
  g.userData.wings=[-1,1].map(s=>{ const w=new THREE.Group(); w.position.set(s*.4,.85,0); pkPart(w,PKB.box,st,s*1,0,0,2,.08,.9); g.add(w); return w; }); pkPart(g,PKB.box,st,0,.7,-.95,.5,.06,.5); return g; }
function makeWraith(){ const g=new THREE.Group(), m=new THREE.MeshLambertMaterial({color:0xa8d8f0,emissive:0x3a6a8a,transparent:true,opacity:.55,depthWrite:false});
  pkPart(g,PKB.cyl,m,0,1,0,.32,1.3,.26); pkPart(g,PKB.ball,m,0,1.86,0,.22,.26,.22); pkPart(g,PKB.ball,MC(0x0a1a2a),0,1.86,.14,.12,.12,.06);
  for(const s of [-1,1]) pkPart(g,PKB.cyl,m,s*.42,1.2,.1,.08,.9,.08).rotation.z=s*.25; pkPart(g,PKB.box,MC(0x3a3a3a),.5,.7,.25,.16,.22,.16); g.traverse(o=>o.castShadow=false); return g; }
function makeWarden(){ const g=new THREE.Group(), st=MC(0x1e1e24), rune=glowMat(0x3a2a5a,0x8a5cff,2);
  pkPart(g,PKB.box,st,0,3.1,0,1.9,1.9,1.1); pkPart(g,PKB.box,st,0,4.4,.05,.9,.9,.8); pkPart(g,PKB.box,rune,0,4.6,.46,.18,.22,.04); g.userData.rune=rune;
  g.userData.arms=[[-1.15,3.7],[1.15,3.7],[-1.1,2.9],[1.1,2.9]].map(([x,y])=>{ const a=new THREE.Group(); a.position.set(x,y,0); pkPart(a,PKB.box,st,0,-.9,0,.45,1.8,.45); pkPart(a,PKB.box,MC(0x3a3a40),0,-1.9,0,.2,.6,.2); g.add(a); return a; });
  for(const s of [-1,1]) pkPart(g,PKB.box,st,s*.55,1.1,0,.6,2.2,.6); return g; }
function makeElder(){ const g=new THREE.Group(), wool=MC(0xa8a8b2), horn=MC(0xb0a890), eye=glowMat(0xffffff,0xd8e0ff,.8), body=new THREE.Group(); g.add(body); g.userData.body=body;
  pkPart(body,PKB.ball,wool,0,3.4,0,3.4,3,4.6); pkPart(body,PKB.ball,wool,0,1.2,0,3.8,1.3,5.2); pkPart(body,PKB.ball,MC(0xc0c4cc),0,5.6,-.5,2.6,1,3.4);
  const h=new THREE.Group(); h.position.set(0,5.4,4.2); body.add(h); g.userData.head=h; pkPart(h,PKB.ball,wool,0,0,.4,1.3,1.4,1.7); pkPart(h,PKB.ball,MC(0x8a8a92),0,-.3,1.8,.7,.6,.7);
  for(const s of [-1,1]) pkPart(h,PKB.ball,eye,s*.62,.25,1.4,.16,.12,.08);
  g.userData.runes=[]; for(const s of [-1,1]) for(const k of [0,1]){ const r=pkPart(h,PKB.horn,horn,s*(1+k*.5),.7+k*.2,-.1,2.2-k*.6,2.2-k*.6,2.2-k*.6); r.rotation.set(k*.6,s*1.4,0); const rm=glowMat(0x3a3a3a,0x8ac8ff,0); g.userData.runes.push(rm); pkPart(r,PKB.box,rm,0,.5,0,.08,.08,.3); }
  return g; }
const animGoat=(g,s,dt,t)=>{ const L=g.userData.legs; for(let i=0;i<4;i++) L[i].rotation.x=s>.2?Math.sin(t*s*3+i*Math.PI/2)*.5:0; };
const animEagle=(g,s,dt,t,c)=>{ const fl=c.state!=='perch'; for(const [i,w] of g.userData.wings.entries()){ const sd=i?1:-1; w.rotation.z=fl?sd*Math.sin(t*(c.state==='dive'?2:7))*.55:sd*1.25; w.scale.x=fl?1:.45; } };

// ---------- the brains
function goatBrain(c,dt,t,dx,dz,d){ const B=VB('madgoat'), M=B.moves, C=M.charge;
  if(c.state==='charge'){ const s=C.speed_mps*dt, y0=hAt(c.pos.x,c.pos.z); c.pos.x+=c.cx*s; c.pos.z+=c.cz*s; c.run+=s; collide(c.pos,c.rad);
    if(!c.hit&&d<C.reach_m+.4){ c.hit=true; if(hurtPlayer(B.attacks.horns,c.pos)) wpPush(c.pos.x,c.pos.z,C.push_m); }
    if(hAt(c.pos.x,c.pos.z)<y0-2.5){ beep(520,.5,'sawtooth',.04,0,.3); msg('The goat charges right off the edge.',1.6); c.hp=0; killCreature(c); return [0,0]; }   // it charges at anything that moves, even into the void
    if(c.run>C.max_m){ c.state='recover'; c.t=1; c.cd=C.cd_s; } return [C.speed_mps,0]; }
  if(c.state==='cwind'){ vFace(c,dx,dz,dt,10); if(c.t<=0){ c.state='charge'; c.run=0; c.hit=false; c.cx=Math.sin(c.h); c.cz=Math.cos(c.h); beep(240,.3,'square',.03); } return [0,0]; }
  if(!vSees(c,M.sees_m,M.leash_m)&&!c.angry){ vWander(c,dt,5,1.2); return [1.2,0]; }
  if(dxz(player.pos,c.home)>M.leash_m){ c.angry=false; return [vHome(c,dt,M.speed_mps)>1.2?M.speed_mps:0,0]; }
  c.angry=true; if(c.cd<=0&&d<C.max_m&&!vBusy(c)){ c.state='cwind'; c.t=C.wind_s; beep(700,.25,'sawtooth',.03,0,.6); return [0,0]; }
  vFace(c,dx,dz,dt,6); if(d>5){ moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); return [M.speed_mps,0]; } return [0,0]; }
CREATURE_UPDATE.madgoat=(c,dt,t)=>mTick(c,dt,t,goatBrain,animGoat);
function eagleBrain(c,dt,t,dx,dz,d){ const B=VB('stoneeagle'), M=B.moves, D=M.dive, gy=player.pos.y;
  const fly=(x,z,y,sp)=>{ const ex=x-c.pos.x, ez=z-c.pos.z, l=Math.hypot(ex,ez); if(l>.05){ const s=Math.min(l,sp*dt); c.pos.x+=ex/l*s; c.pos.z+=ez/l*s; vFace(c,ex,ez,dt,6); } c.fy=lerp(c.fy,y,Math.min(1,dt*3)); c.yOff=c.fy-hAt(c.pos.x,c.pos.z); };
  if(c.state==='perch'){ c.fy=c.perchY; c.yOff=c.perchY-hAt(c.pos.x,c.pos.z); if(vSees(c,M.wake_m,M.leash_m)&&Math.abs(gy-c.perchY)<14){ c.state='circle'; c.cd=1.5; beep(1500,.5,'sawtooth',.03,0,1.8); } return [0,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ fly(c.home.x,c.home.z,c.perchY,8); if(dxz(c.pos,c.home)<1) c.state='perch'; return [0,0]; }
  if(c.state==='circle'){ c.ang=(c.ang||0)+dt*.8; fly(player.pos.x+Math.sin(c.ang)*M.circle_m,player.pos.z+Math.cos(c.ang)*M.circle_m,gy+M.fly_h,10); if(c.cd<=0){ c.state='dwind'; c.t=D.wind_s; c.aim={x:player.pos.x,z:player.pos.z,y:gy}; beep(1800,.6,'sawtooth',.04,0,2.4); } return [1,0]; }
  if(c.state==='dwind'){ vFace(c,dx,dz,dt,10); if(c.t<=0){ c.state='dive'; c.hit=false; } return [0,0]; }
  if(c.state==='dive'){ fly(c.aim.x,c.aim.z,c.aim.y+1.2,D.speed_mps); if(!c.hit&&d<D.reach_m&&Math.abs(gy+1.2-c.fy)<2.5){ c.hit=true; if(hurtPlayer(B.attacks.talons,c.pos)&&rnd()<M.grab_chance){ wpPush(c.pos.x,c.pos.z,M.throw_m); addEffect('stun',{s:.6}); setTimeout(()=>{ if(!player.dead) hurtPlayer(B.attacks.drop,c.pos); },900); msg('The eagle lifts you and lets go.',1.4); } }
    if(dxz(c.pos,c.aim)<1){ c.state='circle'; c.cd=D.cd_s+rnd(); } return [2,0]; }
  c.state='circle'; return [0,0]; }
CREATURE_UPDATE.stoneeagle=(c,dt,t)=>mTick(c,dt,t,eagleBrain,(g,s,dt,t,x,c)=>animEagle(g,s,dt,t,c));
function wraithBrain(c,dt,t,dx,dz,d){ const B=VB('icewraith'), M=B.moves, T=M.touch, S2=M.scream; c.yOff=.2+Math.sin(t*2+c.home.x)*.08; c.scd=(c.scd??4)-dt;
  if(Math.random()<dt*2&&dxz(c.pos,player.pos)<40) SMOKEP.spawn(c.pos.x,c.pos.y+.2,c.pos.z,RS(-.3,.3),RS(.2,.6),RS(-.3,.3),.8,.4,new THREE.Color(0xe8f4ff),1,0,0,.97);
  if(!vSees(c,M.sees_m,M.leash_m)&&!c.angry){ vWander(c,dt,4,1); return [1,0]; }
  if(dxz(player.pos,c.home)>M.leash_m){ c.angry=false; vHome(c,dt,M.speed_mps); return [M.speed_mps,0]; }
  c.angry=true; if(c.state==='swind'){ vFace(c,dx,dz,dt,6); if(c.t<=0){ c.state='recover'; c.t=.4; if(d<14){ WP8.coldPlus=Math.max(WP8.coldPlus||0,S2.cold_plus); WP8.coldPlusT=S2.s; msg('The wraith screams : <b>the cold bites harder</b>.',1.6); } } return [0,0]; }
  if(c.scd<=0&&d<12&&!vBusy(c)&&c.state!=='recover'){ c.scd=S2.cd_s; c.state='swind'; c.t=S2.wind_s; beep(900,.9,'sawtooth',.04,0,.5); return [0,0]; }
  return [bMelee(c,dt,{speed:M.speed_mps,reach:T.reach_m,wind:T.wind_s,strike:.2,dmg:B.attacks.touch,cd:T.cd_s,rec:.4,turn:7,onHit:()=>addEffect('freeze',{s:T.freeze_s})},dx,dz,d),0]; }
CREATURE_UPDATE.icewraith=(c,dt,t)=>mTick(c,dt,t,wraithBrain,null);
function wardenBrain(c,dt,t,dx,dz,d){ const B=VB('summitwarden'), M=B.moves, F=M.fists, SL=M.slam, RY=M.ray, A=B.attacks; c.scd=(c.scd??3)-dt; c.rcd=(c.rcd??2)-dt;
  const arms=c.g.userData.arms;
  if(c.state==='sleep'){ c.yOff=-1.1; c.g.userData.rune.emissiveIntensity=.2; if(vSees(c,M.wake_m,M.leash_m)&&GAME.t>(PK8.wakeT||0)){ PK8.wakeT=GAME.t+1.5; c.state='wake'; c.t=1.2; beep(90,1.2,'sawtooth',.05,0,.5); } return [0,0]; }
  if(c.state==='wake'){ c.yOff=lerp(c.yOff,0,Math.min(1,dt*3)); c.g.userData.rune.emissiveIntensity=2; if(c.t<=0){ c.state='chase'; c.angry=true; } return [0,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.angry=false; if(vHome(c,dt,M.speed_mps)<1.3){ c.state='sleep'; c.hp=c.max; } return [M.speed_mps,0]; }
  if(c.state==='fwind'){ vFace(c,dx,dz,dt,6); for(const a of arms) a.rotation.x=lerp(a.rotation.x,-2.2,Math.min(1,dt*6)); if(c.t<=0){ c.state='fists'; c.n=0; c.t=0; } return [0,0]; }
  if(c.state==='fists'){ vFace(c,dx,dz,dt,4); if(c.t<=0){ const a=arms[c.n%4]; a.rotation.x=.4; const fr=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.2; if(d<F.reach_m+.4&&fr) hurtPlayer(A.fists,c.pos); beep(120,.12,'square',.04); c.n++; c.t=F.gap_s; if(c.n>=F.count){ c.state='recover'; c.t=.8; c.cd=F.cd_s; } } return [0,0]; }
  if(c.state==='rwind'){ c.beam.visible=true; const ax=c.aim.x-c.pos.x, az=c.aim.z-c.pos.z, l=Math.hypot(ax,az)||1; vFace(c,ax,az,dt,10); c.beam.position.set(c.pos.x+ax/2,c.pos.y+4.6,c.pos.z+az/2); c.beam.rotation.set(0,Math.atan2(ax,az),0); c.beam.scale.set(1,1,l); c.beam.material.opacity=.15+.5*(1-c.t/RY.wind_s);
    if(c.t<=0){ c.beam.material.opacity=1; setTimeout(()=>{ c.beam.visible=false; },150); const px=player.pos.x-c.pos.x, pz=player.pos.z-c.pos.z, tt=clamp((px*ax+pz*az)/(l*l),0,1); if(Math.hypot(px-ax*tt,pz-az*tt)<RY.width_m) hurtPlayer(A.ray,c.pos); beep(1200,.3,'sawtooth',.05,0,.4); c.state='recover'; c.t=.6; c.rcd=RY.cd_s; } return [0,0]; }
  for(const a of arms) a.rotation.x=lerp(a.rotation.x,0,Math.min(1,dt*4));
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,6); if(c.t<=0){ c.state='recover'; c.t=.7; } return [0,0]; }
  if(c.state!=='recover'&&!vBusy(c)){
    if(c.scd<=0&&d<SL.radius_m){ c.scd=SL.cd_s; c.state='swind'; c.t=SL.wind_s; bAoe(c,c.pos.x,c.pos.z,SL.radius_m,SL.wind_s,A.slam,0,{col:0x8a5cff}); return [0,0]; }
    if(c.rcd<=0&&d>5&&d<RY.range_m){ c.state='rwind'; c.t=RY.wind_s; c.aim={x:player.pos.x+(dx/(d||1))*6,z:player.pos.z+(dz/(d||1))*6}; beep(600,.8,'sine',.04,0,2); return [0,0]; }
    if(c.cd<=0&&d<F.reach_m){ c.state='fwind'; c.t=F.wind_s; return [0,0]; } }
  if(c.state==='recover'){ if(c.t<=0) c.state='chase'; return [0,0]; }
  vFace(c,dx,dz,dt,4); if(d>F.reach_m*.8) moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); return [M.speed_mps,0]; }
CREATURE_UPDATE.summitwarden=(c,dt,t)=>mTick(c,dt,t,wardenBrain,null);
function elderBrain(c,dt,t,dx,dz,d){ const B=VB('peakelder'), M=B.moves, A=B.attacks, U=c.g.userData; c.acd=(c.acd??4)-dt; c.bcd=(c.bcd??6)-dt;
  U.body.scale.y=1+Math.sin(t*.6)*.015; if(c.state==='sleep'||c.state==='awake'){ U.head.rotation.x=c.state==='sleep'?.5:0; return [0,0]; }
  const ph=Math.min(3,Math.floor((1-c.hp/c.max)*4)), sp=(M.phase_speed||[1,1,1,1])[ph]; U.runes.forEach((m,i)=>m.emissiveIntensity=i<=ph?1.8:0); c.t-=dt*(sp-1);
  if(dxz(player.pos,c.home)>30||player.dead){ c.fighting=false; c.state='awake'; bBossBar(c,false); bClearAoe(c); return [0,0]; }
  if(c.state==='bwind'){ vFace(c,dx,dz,dt,3); if(c.t<=0){ c.state='recover'; c.t=.8; if(d<M.breath.range_m&&(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.5){ WP8.coldPlus=M.breath.cold_plus; WP8.coldPlusT=M.breath.s; msg('The breath of winter : <b>the cold +100</b>.',1.8); } beep(220,1.4,'sawtooth',.05,0,.3); } return [0,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,4); if(c.t<=0){ c.state='recover'; c.t=.8; } return [0,0]; }
  if(c.state!=='recover'&&!vBusy(c)){
    if(c.acd<=0&&d<14){ const P=M.avalanche; c.acd=P.cd_s/sp; c.state='awind'; c.t=P.wind_s; SFX.growl(); for(let i=0;i<P.count;i++){ const x=player.pos.x+RS(-3,3), z=player.pos.z+RS(-3,3); bAoe(c,x,z,P.radius_m*.6,P.wind_s+i*.2,A.avalanche,0,{col:0xffffff,fx:()=>wpPush(PEAK.x,PEAK.z,P.push_m)}); } return [0,0]; }
    if(c.bcd<=0&&d<M.breath.range_m){ c.bcd=M.breath.cd_s/sp; c.state='bwind'; c.t=M.breath.wind_s; return [0,0]; } }
  const H=M.horns; return [bMelee(c,dt,{speed:M.speed_mps*sp,reach:H.reach_m,wind:H.wind_s/sp,strike:.3,dmg:A.horns,cd:H.cd_s/sp,rec:.6,turn:3,onHit:()=>wpPush(c.pos.x,c.pos.z,H.push_m)},dx,dz,d),0]; }
CREATURE_UPDATE.peakelder=(c,dt,t)=>mTick(c,dt,t,elderBrain,null);

// ---------- who lives where
function spawnPeak(){ const V=PKV(), rd=()=>lerp(...(V.road_diff||[80,85]),rnd());
  { const P={list:[],popped:false}, x=SROAD[0][0]+10, z=SROAD[0][1]-4; for(let i=0;i<4;i++){ const a=i/4*6.28, c=bSpawn('mitt','mitt',makeMitt(),x+Math.sin(a)*2.4,z+Math.cos(a)*2.4,{rad:.6,lockY:.6,tall:1,fadeC:0xe0ecf8,diff:rd()}); c.pack=P; P.list.push(c); } }   // the road : the Whitepeaks' beasts
  for(const k of [1,3]){ const [x,z]=SROAD[k], c=bSpawn('glaciertortoise','glaciertortoise',makeTortoise(1),x,z,{rad:2.2,lockY:1.2,tall:2.4,fadeC:0x8fd8e8,noFlinch:true,diff:rd(),away:60}); c.sc=1; c.state='sleep'; c.calm=true; c.onHit=(o,sw)=>{ o.angry=true; bStaggerOnCharged(o,sw); }; }
  const eagle=(x,z,y,diff)=>{ const c=bSpawn('stoneeagle','stoneeagle',makeEagle(),x,z,{rad:.8,lockY:.9,tall:1.4,fadeC:0x7a7468,noShove:true,diff}); c.state='perch'; c.perchY=y; c.fy=y; c.show=160; return c; };
  for(const i of [1,3,5,7].slice(0,V.eagles_road||4)){ const I=SR_ISLES[i]; eagle(I[0]+1,I[1]+1,I[3]+.6,rd()); }
  for(let i=0;i<(V.eagles||5);i++){ const u=.03+i*.19/((V.eagles||5)-1), P=pkAt(u,-1.4); eagle(P.x,P.z,P.y,pkDiff(1,u/.23)); }
  for(const s of scatter(V.goats||6,{x0:PEAK.x-PK.r_foot,x1:PEAK.x-PK.r_cone*.4,z0:PEAK.z-90,z1:PEAK.z+90},(x,z)=>{ const r=Math.hypot(x-PEAK.x,z-PEAK.z), a=Math.abs(((Math.atan2(z-PEAK.z,x-PEAK.x)-PK.a0+9.4248)%6.2832)-3.1416); return r>PK.r_cone+6&&r<PK.r_foot-6&&a<1.1&&dxz({x,z},PK8.shelter)>10; },12))
    bSpawn('madgoat','madgoat',makeGoat(),s.x,s.z,{rad:.5,lockY:.7,tall:1.1,fadeC:0xd0c8b4,diff:pkDiff(0)});
  for(let i=0,n=0;n<(V.wraiths||7);i++){ const u=.26+i*.075, k=1+(i%3), P=pkAt(u); for(let j=0;j<k&&n<(V.wraiths||7);j++,n++){ const Q=pkAt(u+j*.006,RS(-1.5,1.5)), c=bSpawn('icewraith','icewraith',makeWraith(),Q.x,Q.z,{rad:.45,lockY:1.3,tall:2,fadeC:0xa8d8f0,noFlinch:true,diff:pkDiff(2,(u-.24)/.33)});
    c.onHit=(o,sw)=>{ o.angry=true; if(rnd()<VB('icewraith').moves.blink_chance){ const a=player.h+Math.PI; o.pos.x=player.pos.x+Math.sin(a)*2.6; o.pos.z=player.pos.z+Math.cos(a)*2.6; burst(o.pos.clone().add(V3(0,1,0)),0xd8f0ff,16,2,.5); bClearAoe(o); o.state='recover'; o.t=.5; } else bStaggerOnCharged(o,sw); }; } }
  for(let i=0;i<(V.wardens||4);i++){ const a=i/4*6.2832+.4, x=PEAK.x+Math.cos(a)*10, z=PEAK.z+Math.sin(a)*10, c=bSpawn('summitwarden','summitwarden',makeWarden(),x,z,{rad:1.3,lockY:3,tall:5,fadeC:0x2a2a32,noFlinch:true,diff:pkDiff(3,i/3)});
    c.state='sleep'; c.h=a+Math.PI/2; c.beam=new THREE.Mesh(G('pkBeamRay',()=>new THREE.BoxGeometry(.25,.25,1).translate(0,0,0)),new THREE.MeshBasicMaterial({color:0xa87cff,transparent:true,opacity:.3,depthWrite:false})); c.beam.visible=false; scene.add(c.beam);
    c.onHit=(o,sw)=>{ o.angry=true; if(o.state==='sleep'){ o.state='wake'; o.t=.8; } bStaggerOnCharged(o,sw); };
    c.onDie=o=>{ o.beam.visible=false; PK8.kills=PK8.kills.filter(k=>k.n===st8().nightN&&k.night).concat(S.nightK>.55?[{n:st8().nightN,night:true}]:[]); if(PK8.kills.length>=4&&PK8.elder&&PK8.elder.state==='sleep') pkWakeElder(); return false; };
    PK8.wardens.push(c); }
  { const c=bSpawn('peakelder','peakelder',makeElder(),PEAK.x,PEAK.z,{rad:3.6,lockY:4,tall:9,fadeC:0xe8e8f0,noFlinch:true,noShove:true,away:90}); c.bname=VB('peakelder').name; c.boss=true; c.state='sleep'; c.calm=true; c.show=1e5; PK8.elder=c;
    c.onHit=(o,sw)=>{ if(o.state==='sleep'||o.state==='awake'){ o.state='chase'; o.angry=true; o.calm=false; o.fighting=true; bBossBar(o,true); msg('<b>The Peak Elder</b> rises. The whole mountain shakes.',2.4); } bStaggerOnCharged(o,sw); };
    c.onDie=o=>{ bBossBar(o,false); bClearAoe(o); o.fighting=false; st8().elderDay=wpDay(); PK8.elderDeadT=GAME.t; msg('<b>The Peak Elder</b> lies down in the snow. The mountain is quiet. <i>(It will make another, in a month or so.)</i>',4); return false; };
    addInteract({pos:V3(PEAK.x,PK.top_h,PEAK.z+5),r:6,when:()=>c.state==='awake'&&!c.dead,label:()=>'Speak to the Peak Elder',act:()=>say('The Peak Elder',['<i>(Its voice is the wind going down the mountain.)</i> You beat my four stones in one night. Few do.','I saw the Thousand-Hide Cloak sewn, when your kingdom was a camp of tents. One cloth from each land, sewn into one.','Bring me that, little one : a piece of nine cloths, one from every land, the town too. Then I will walk beside you. Strike me, and the mountain answers.'])}); } }
function pkWakeElder(){ const E=PK8.elder; E.state='awake'; E.g.userData.head.rotation.x=0; beep(70,2.5,'sine',.06,0,.4); msg('Under the snow in the ring, <b>something huge opens its eyes</b>.',3); }
try{ spawnPeak(); }catch(e){ console.error('[27] the Peak creatures could not spawn',e); }
{ const _hs=heroStats; heroStats=function(){ const s=_hs(); if(st8().pkFurs) s.cold_res=Math.min(BAL.caps.res_max,s.cold_res+(PKV().furs_cold_res||20)); return s; }; }

// ---------- the tick : the light of each tier, the wind, the falling rocks, the runes of the stair, the Elder's night
const PKS={sky:new THREE.Color(),fog:new THREE.Color()};
const PK_TIERS=[null,{fog:0xa8a49c,dens:.0085,sky:0x9aa8b8},{fog:0xe4eaf0,dens:.019,sky:0xe8eef4},{fog:0x2e2450,dens:.0042,sky:0x2a1e4a,top:0x140e2a,stars:1}];
function pkTick(dt,t){ const P=player.pos, V=PKV(), dp=pkDP(P), onPeak=inPeak(P), onRoad=inSR(P);
  if(PK8.soupT>0) PK8.soupT-=dt;
  if(onPeak){ const y=P.y, k=[0,smooth((y-PK.h_foot)/14)*(1-smooth((y-262)/14)),smooth((y-258)/14)*(1-smooth((y-367)/14)),smooth((y-363)/14)];   // the light changes tier by tier
    for(let i=1;i<4;i++){ const T=PK_TIERS[i], w=k[i]; if(w<=.01) continue; const n=smooth(S.nightK||0);
      scene.fog.color.lerp(PKS.fog.set(T.fog).multiplyScalar(lerp(1,i===3?.7:.35,n)),w); scene.fog.density=lerp(scene.fog.density,T.dens,w);
      PKS.sky.set(T.sky).multiplyScalar(i===3?1:lerp(1,.35,n)); SKYU.hor.value.lerp(PKS.sky,w*.8); SKYU.mid.value.lerp(PKS.sky,w*.7); SKYU.cd.value.lerp(PKS.sky,w*.5);
      if(T.top){ SKYU.top.value.lerp(PKS.sky.set(T.top),w); SKYU.stars.value=lerp(SKYU.stars.value,T.stars,w); SKYU.aur.value=lerp(SKYU.aur.value,0,w); } }
    WATERU.fogC.value.copy(scene.fog.color); WATERU.fogD.value=scene.fog.density; }
  if(!onPeak&&!onRoad&&dp>PK.r_foot+60) return;
  // the wind : on the isles and the cliffs, a gust you hear coming, that pushes you sideways (never on a bridge : the bridges swing instead)
  const G0=PK8.gust, W=V.wind||{}, windy=(onRoad&&P.x>SR_GORGE.x0)||(onPeak&&pkTier(P)===1);
  if(windy){ G0.t-=dt; if(G0.t<=0&&!G0.warn){ G0.warn=W.warn_s||.7; const R=pkRamp(P.x,P.z); G0.dir=onPeak&&R?{x:Math.cos(pkA(R.u)),z:Math.sin(pkA(R.u))}:{x:0,z:rnd()<.5?1:-1}; beep(500,.9,'sine',.025,0,1.8); if(!PK8.windHint){ PK8.windHint=true; msg('A gust is coming : <b>stay away from the edge</b>.',2.2); } }
    if(G0.warn>0){ G0.warn-=dt; if(Math.random()<dt*30) SMOKEP.spawn(P.x-G0.dir.x*6+RS(-3,3),P.y+RS(.3,2.5),P.z-G0.dir.z*6+RS(-3,3),G0.dir.x*9,0,G0.dir.z*9,.4,.25,new THREE.Color(0xffffff),1,0,0,.99);
      if(G0.warn<=0){ G0.warn=0; G0.t=RS(...(W.every_s||[6,10])); if(!pkOnBridge(P)&&!player.dead){ WP8.pushed={nx:G0.dir.x,nz:G0.dir.z,left:W.push_m||3.2}; beep(300,.5,'sawtooth',.03,0,.5); } } } }
  // the falling rocks of the Foot : a shadow on the ground 1.5 s before (10.11)
  if(onPeak&&pkTier(P)===0&&!player.dead){ const R=V.rockslide||{}; PK8.rsT=(PK8.rsT??3)-dt; if(PK8.rsT<=0){ PK8.rsT=RS(...(R.every_s||[5,9])); if(PK8.slides.some(s=>dxz(P,s)<14)){ bAoe(WP8.fx,P.x+RS(-1,1),P.z+RS(-1,1),R.r_m||2.2,R.warn_s||1.5,R.dmg||95,0,{col:0x8a7a6a}); beep(60,1.3,'sawtooth',.04,0,.5); } } }
  // the rune stair lights up as you climb it ; the ice cave drops its icicles when you run in it
  if(onPeak){ const R=pkRamp(P.x,P.z); if(R&&Math.abs(R.off)<PK.half+1){ PK8.lastU=R.u; for(const r of PK8.runes){ const on=R.u>r.u-.004; if(on!==r.on){ r.on=on; r.m.material=on?PKM.rune:PKM.runeOff; if(on) beep(660+r.u*300,.15,'sine',.012); } }
      const C=PK8.caves[1]; if(R.u>C.u0&&R.u<C.u1&&player.speed>6&&Math.random()<dt*.8){ const a=player.h, x=P.x+Math.sin(a)*2, z=P.z+Math.cos(a)*2; bAoe(WP8.fx,x,z,1.1,.7,75,0,{col:0x9ad8ff}); wpDrop(x,z,.35,5); } } }
  // the Elder : asleep by day, awake on the night its four wardens fell ; it goes back to sleep at dawn, comes back a month after it died
  const E=PK8.elder; if(E){ if(E.state==='awake'&&S.nightK<.3&&!E.fighting){ E.state='sleep'; PK8.kills=[]; }
    if(E.dead&&!E.hold&&GAME.t-(PK8.elderDeadT||0)>4) mHold(E,'gone');
    if(E.hold==='gone'&&wpDay()-(st8().elderDay||0)>=(VB('peakelder').return_days||30)){ vRevive(E,'sleep'); E.g.visible=true; E.pos.set(PEAK.x,PK.top_h,PEAK.z); } } }
for(const a of [PK.a0-.5,PK.a0+.3,PK.a0+1]){ const x=PEAK.x+Math.cos(a)*92, z=PEAK.z+Math.sin(a)*92; PK8.slides.push({x,z}); for(let i=0;i<6;i++){ const r=RS(.6,1.4), px=x+RS(-4,4), pz=z+RS(-4,4); new Frame(px,hAt(px,pz),pz,rnd()*6).geo(G('pkRock',()=>new THREE.DodecahedronGeometry(1,0)),PKM.rock,0,r*.5,0,0,0,0,r,r*.8,r); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) pkTick(dt,GAME.t); return r; }; }
// test hook : ?w8pk=u puts you on the ledge road at u (0 the Foot, 1 the top)
{ const q=new URLSearchParams(location.search).get('w8pk'); if(q!=null) setTimeout(()=>{ const P=pkAt(+q); player.pos.set(P.x,P.y,P.z); player.prev.copy(player.pos); player.h=P.th+Math.PI; cam.yaw=player.h; },1700); }

// ----- 28_linen8.js
// ===================== 28 LINEN HOUSES : the linen houses of step 8 (9.5). One per biome, hidden, no marker :
// Widow Harl's ruined mill in a misty hollow of the Moor, Grisk's stilt shack in the Mire's tall reeds, the Peddler's caravan in the Random Forest.
// A bin is a roulette : you pay, it turns, you win a fabric. 8 bin levels (balance.json bins8), each one harder to unlock ; each house keeps some of them.
// Every bin is set out in a row by the house, one button each (the big room inside is for later : BUGS.md E8).
const RAR_N=['Common','Uncommon','Rare','Epic','Legendary','Mythic'];
function binNeed(L){ const S8=st8(), sp=S.st.binSpins||0, R=S8.binR||[]; if(sp<L.spins) return `${sp} / ${L.spins} digs`;
  if(L.rares&&(R[2]||0)<L.rares) return `${R[2]||0} / ${L.rares} Rare fabrics from a bin`; if(L.epics&&(R[3]||0)<L.epics) return `${R[3]||0} / ${L.epics} Epic fabrics from a bin`;
  if(L.legendaries&&(R[4]||0)<L.legendaries) return `${R[4]||0} / ${L.legendaries} Legendary fabric from a bin`; if(L.boss&&(S8.bossMax||0)<L.boss) return `beat a boss of level ${L.boss} or more`; return null; }
function binDig(house,lvl){ const H=BAL.bins8.houses[house], L=BAL.bins8.levels[lvl-1], need=binNeed(L), S8=st8();
  if(need){ msg(`<b>${L.name}</b> is still shut : ${need}.`,2.2); SFX.blip(); return; }
  if((S.money||0)<L.price){ say(H.who,[`${L.price} a dig. No money, no dig.`]); return; }
  S.money-=L.price; S.st.binSpins=(S.st.binSpins||0)+1; renderMoney();
  let r=Math.random()*100, tier=0; while(tier<5&&r>=L.odds[tier]){ r-=L.odds[tier]; tier++; }
  const have=H.fabrics.filter(k=>FABRICS[k]); let k=null;
  for(let d=0;d<6&&!k;d++) for(const t of [tier-d,tier+d]){ const p=have.filter(f=>FABRICS[f].r===t); if(p.length&&!k) k=pickS(p); }   // the nearest rarity this house has
  if(!k) k='cotton'; const f=FABRICS[k]; S.mat[k]=(S.mat[k]||0)+1; (S8.binR=S8.binR||[0,0,0,0,0,0])[f.r]++;
  SFX.blip(); setTimeout(()=>{ toast(f.r,f.n,f.say||'From the bottom of the bin. Yours now.'); f.r>=2?SFX.mythic():SFX.loot(); },250);
  msg(`<i>(The ${L.name} turns... ${L.price} $.)</i>`,1.6); renderInv(); renderGoals(); }
// the bosses you beat open the big bins (6 and 8) : the highest level beaten is kept
{ const _kc=killCreature; killCreature=function(c){ const r=_kc.apply(this,arguments); try{ if(c&&c.dead&&(c.barOn||BOSS_RANKS.includes(c.rank))){ const S8=st8(), d=c.diff||(BAL.creatures[c.vk]||{}).difficulty||0; S8.bossMax=Math.max(S8.bossMax||0,d); } }catch(e){} return r; }; }
// the bins in a row : one crate per level, its name painted on, one button each
function binRow(house,x,z,ry,step=1.6){ const [a,b]=BAL.bins8.houses[house].bins, n=b-a+1, out=[];
  for(let i=0;i<n;i++){ const lvl=a+i, o=(i-(n-1)/2)*step, bx=x+Math.cos(ry)*o, bz=z-Math.sin(ry)*o, y=hAt(bx,bz), L=BAL.bins8.levels[lvl-1], fr=new Frame(bx,y,bz,ry);
    fr.box(1.1,.8,.9,lvl>=6?MC(0x2a2a30):lvl>=4?MAT.plankD:MAT.plank,0,.4,0,1); for(let j=0;j<5;j++) fr.box(.25,.12,.2,MC(pickS([0x8a5a3a,0x5a6a8a,0xa08a5a,0x6a3a4a,0x4a6a4a])),RS(-.35,.35),.84,RS(-.3,.3),0,0,RS(0,3),0);   // cloth spilling over
    if(lvl>=7) fr.box(1.14,.08,.94,glowMat(0x5a4010,0xd8b040,.8),0,.8,0,0);
    const I=addInteract({pos:V3(bx,y,bz),r:1.05,label:()=>{ const nd=binNeed(L); return nd?`${L.name} · shut (${nd})`:`Dig in the ${L.name} · ${L.price} $`; },act:()=>binDig(house,lvl)}); out.push({I,fr}); }
  return out; }

// ---------- Widow Harl (the Moor) : a tall woman in black, a shawl full of holes, a spinning wheel. A ruined mill in a hollow full of mist
const HARL={wheel:null,tick:0};
{ const M=HARL_MILL, y=hAt(M.x,M.z), fr=new Frame(M.x,y,M.z,.4);
  for(let i=0;i<12;i++){ const a=i/12*6.28, h=i%3===0?3.5:RS(5,8); fr.box(1.8,h,.7,MAT.stone||MC(0x7a7468),Math.sin(a)*3.2,h/2,Math.cos(a)*3.2,1,0,a,0); }   // the broken stone ring of the mill
  fr.box(.3,.3,7,MAT.beam,0,6.5,3.6,0,.3,0,.6); fr.box(.3,.3,5,MAT.beam,1,4,3.8,0,-.4,0,-.9); fr.box(4.4,.2,4.4,MAT.plankD,0,.1,0,1);   // two broken sails ; a plank floor
  fr.box(.9,1.6,.08,MAT.dark,0,.8,3.3,0); addSolid(M.x,M.z,7.4,7.4,.4,y+8);
  const wheel=new THREE.Group(); wheel.position.set(M.x+4.6,y+1.1,M.z+1.2); scene.add(wheel); HARL.wheel=wheel;   // her spinning wheel, outside the door
  part(G('harlW',()=>new THREE.TorusGeometry(.5,.04,6,16)),MAT.beam,0,0,0,wheel); for(let i=0;i<6;i++){ const s=part(G('harlS',()=>new THREE.BoxGeometry(.03,1,.03)),MAT.beam,0,0,0,wheel); s.rotation.z=i/6*Math.PI; }
  new Frame(M.x+4.6,y,M.z+1.2,0).box(.12,1.1,.5,MAT.beam,0,.55,0,0);
  const n=npc8('Widow Harl',{female:true,skin:0xd8c0a8,hair:0x8a8a8a,hairStyle:'long',top:'dress',topC:0x1a1a1e,ragged:true,bottom:'hose',botC:0x1a1a1e,age:2},M.x+5.4,M.z+2.2,-1.2);
  n.talk.label=()=>'Talk to Widow Harl'; n.talk.act=()=>say('Widow Harl',['<i>(The wheel creaks round and round.)</i>','Wool and leather, the Moor\'s. Dig if you have coins.','My bins are by the wall. Mind the ants.']);
  binRow('harl',M.x-1,M.z+6.4,.4); }
// ---------- Grisk (the Mire) : a thin man in oilskins, always wet, a green lantern. A stilt shack in the tall reeds ; at night, follow the green lanterns
const GRISK={lamps:[]};
{ const P=GRISK_HOUSE, y=Math.max(hAt(P.x,P.z),MIRE_WATER), fr=new Frame(P.x,y,P.z,.9), green=glowMat(0x0a3a10,0x6aff5a,2);
  for(const [sx,sz] of [[-1.8,-1.6],[1.8,-1.6],[-1.8,1.6],[1.8,1.6]]) fr.box(.2,3,.2,MAT.beam,sx,0,sz,0); fr.box(4.4,.15,4,MAT.plankG,0,1.5,0,1);
  fr.box(3.8,2.4,3.4,MAT.plankD,0,2.8,0,1,0,0,.05); for(const s of[-1,1]) fr.box(2.4,.12,4,MAT.thatch,s*1.1,4.3,0,1,0,0,-s*.5); fr.box(.24,.3,.24,green,1.4,2.4,1.9,0); addSolid(P.x,P.z,4.4,4,.9,y+4.6);
  for(let i=0;i<8;i++){ const k=i/7, x=lerp(-500,P.x,k)+Math.sin(i*1.7)*3, z=lerp(-1120,P.z,k)+Math.cos(i*1.3)*3, yy=Math.max(hAt(x,z),MIRE_WATER), f=new Frame(x,yy,z,0);   // the green lanterns through the reeds
    f.box(.08,1.8,.08,MAT.beam,0,.9,0,0); f.box(.2,.26,.2,green,0,1.9,0,0); if(i%3===0) GRISK.lamps.push(lightSrc(x,yy+1.9,z,0x6aff5a,14,1.2)); }
  const n=npc8('Grisk',{skin:0xc8b8a0,hair:0x2a2a1e,hairStyle:'short',build:'thin',top:'robe',topC:0x8a8a3a,bottom:'hose',botC:0x3a3a2a,dirt:2},P.x+2.6,P.z+2.4,-.8);
  n.talk.act=()=>say('Grisk',['Wet ? I\'m always wet. The bins are dry, mostly.','Toad skin, leech leather, reeds. That\'s what the Mire gives.']);
  binRow('grisk',P.x-1.6,P.z+4.2,.9,1.5); }
// ---------- The Peddler (the Random Forest) : a small man under a pack of linen bigger than himself. A wooden caravan, no horse. It moves every game day
const PEDDLER={g:null,spot:-1,ints:[],npc:null};
{ const g=new THREE.Group(); scene.add(g); PEDDLER.g=g; const wood=MAT.plank, red=MC(0x8a2a24);   // plain meshes : it moves
  const add=(par,w,h,d,mat,x,y,z,rx=0,ry=0,rz=0)=>{ const m=new THREE.Mesh(G('pdB'+w+'|'+h+'|'+d,()=>new THREE.BoxGeometry(w,h,d)),mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); m.castShadow=true; par.add(m); return m; };
  add(g,2.2,1.8,4.2,red,0,1.6,0); add(g,2.4,.15,4.4,wood,0,.65,0); for(const s of[-1,1]) add(g,1.4,.1,4.4,MAT.plankD,s*.62,2.75,0,0,0,-s*.45);   // the body, the curved roof
  for(const [x,z] of [[-1.15,-1.4],[1.15,-1.4],[-1.15,1.4],[1.15,1.4]]){ const w=new THREE.Mesh(G('pdWheel',()=>new THREE.CylinderGeometry(.55,.55,.12,10).rotateZ(Math.PI/2)),MAT.beam); w.position.set(x,.55,z); g.add(w); }
  for(const s of[-1,1]) add(g,.1,.1,2.4,MAT.beam,s*.5,.25,3.2,.15); add(g,.8,1.2,.06,MAT.dark,0,1.4,-2.12);   // the shafts on the ground (no horse), the door
  for(let i=0;i<9;i++) add(g,RS(.4,.8),RS(.2,.4),RS(.3,.6),MC(pickS([0x8a5a3a,0x5a6a8a,0xa08a5a,0x6a3a4a,0x4a6a4a,0xc8b890])),RS(-.8,.8),2.95+RS(0,.3),RS(-1.6,1.6),0,RS(0,3),0);   // linen piled on the roof
  const p=makeFolk({skin:0xc8a888,hair:0x5a4a3a,hairStyle:'short',top:'tunic',topC:0x6a5a3a,bottom:'hose',botC:0x3a3028,age:2}); p.scale.setScalar(.8); p.position.set(1.8,0,-2.6); p.rotation.y=.6; g.add(p);
  if(typeof compactRig==='function') compactRig(p); add(p,1.1,1.6,.9,MC(0xc8b890),0,1.9,-.55); add(p,.9,.4,.7,MC(0x8a5a3a),0,2.85,-.55);   // the pack, taller than him
  PEDDLER.npc=addInteract({pos:V3(),r:2.4,label:()=>'Talk to the Peddler',act:()=>say('The Peddler',['A bit of everything, from all around ! Each day another corner of the forest.','The bins are by the wheels. Dig, dig !'])});
  const [a,b]=BAL.bins8.houses.peddler.bins; for(let l=a;l<=b;l++){ const L=BAL.bins8.levels[l-1], lv=l, cg=new THREE.Group(); g.add(cg);
    add(cg,1,.75,.85,l>=6?MC(0x2a2a30):MAT.plankD,0,.37,0); if(l>=7) add(cg,1.04,.08,.89,glowMat(0x5a4010,0xd8b040,.8),0,.76,0);
    const off=[-2.4,(l-a-(b-a)/2)*1.5]; cg.position.set(off[0],0,off[1]);
    PEDDLER.ints.push({off,I:addInteract({pos:V3(),r:1,label:()=>{ const nd=binNeed(L); return nd?`${L.name} · shut (${nd})`:`Dig in the ${L.name} · ${L.price} $`; },act:()=>binDig('peddler',lv)})}); } }
function peddlerPlace(i){ const [x,z]=PEDDLER_SPOTS[i], y=hAt(x,z), g=PEDDLER.g; PEDDLER.spot=i; g.position.set(x,y,z); g.rotation.y=i*1.1;
  const w=(ox,oz)=>{ const c=Math.cos(g.rotation.y), s=Math.sin(g.rotation.y); return V3(x+ox*c+oz*s,0,z-ox*s+oz*c); };
  const n=w(1.8,-2.6); PEDDLER.npc.pos.set(n.x,hAt(n.x,n.z),n.z); for(const o of PEDDLER.ints){ const p=w(o.off[0],o.off[1]); o.I.pos.set(p.x,hAt(p.x,p.z),p.z); } }
function linenTick(dt,t){ const P=player.pos;
  if(HARL.wheel){ const d=dxz(P,HARL_MILL); HARL.wheel.rotation.z+=dt*2.2; if(d<45){ HARL.tick-=dt; if(HARL.tick<=0){ HARL.tick=.45; beep(320+Math.random()*40,.05,'square',.012*(1-d/45),0,.5); } }   // you hear the wheel before you see it
    if(d<60&&Math.random()<dt*5) SMOKEP.spawn(HARL_MILL.x+vRS(-14,14),hAt(HARL_MILL.x,HARL_MILL.z)+vRS(.3,1.5),HARL_MILL.z+vRS(-14,14),vRS(-.2,.2),vRS(0,.08),vRS(-.2,.2),vRS(5,8),vRS(3,6),new THREE.Color(0xc8c8d0),.3,3,1.4,.95); }   // the hollow's mist
  const day=(st8().nightN||0)%PEDDLER_SPOTS.length; if(day!==PEDDLER.spot&&(PEDDLER.spot<0||dxz(P,PEDDLER.g.position)>120)) peddlerPlace(day); }   // a new corner each game day (never under your nose)
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) linenTick(dt,GAME.t); return r; }; }
try{ peddlerPlace((st8().nightN||0)%PEDDLER_SPOTS.length); }catch(e){ console.error('[28] the Peddler could not set up',e); }

// ---------- (the Underground, 7.14)
// ---------- Old Dunna (9.5) : a blind old miner, a lantern helmet ; she knows a fabric by touch. An overturned mine cart behind a rockslide
{ const P=DUNNA_CART, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,.5); fr.box(2.2,1.6,3.2,MC(0x3a3634),0,.9,0,1,0,0,1.9); fr.box(3,.15,3.6,MAT.plankD,0,.1,0,1);
  for(let i=0;i<14;i++){ const a=RS(-1.2,1.2), r=RS(7,11); new Frame(P.x+Math.sin(a+.5)*r,hAt(P.x,P.z)-.3,P.z-Math.cos(a)*r*.6-6,0).geo(G('ugHeap',()=>jitter(new THREE.IcosahedronGeometry(1,1),.2)),MC(0x4a4038),0,.6,0,0,RS(0,3),0,RS(1.4,2.4),RS(1,2),RS(1.4,2.4),true); }   // the rockslide to go round
  addSolid(P.x,P.z,2.2,3.2,.5,y+2); lightSrc(P.x+1.5,y+2,P.z+1,0xffc070,18,1.2);
  const n=npc8('Old Dunna',{female:true,skin:0xc8b098,hair:0xd8d8d8,hairStyle:'long',top:'robe',topC:0x4a4038,bottom:'hose',botC:0x2a2420,age:2,dirt:2},P.x+2.4,P.z+1.6,-1);
  n.talk.act=()=>say('Old Dunna',['<i>(She touches your sleeve.)</i> Cheap twill. You need better.','My bins are by the cart. Sacks, rat leather, old-world linen from the galleries. Dig.']);
  binRow('dunna',P.x-1.2,P.z+4.6,.5,1.5); }

// ---------- (the Blood Quarter, 7.7) The Carmine Chapel : Sister Carmine, a nun in a dark red robe and a black veil. A small red chapel,
// red linen, candles by the hundred on the piles. Behind the fortifications ; a tank carcass leans against its back wall
{ const P=CARMINE, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,1.2), RED=MC(0x6a1418), DARK=MC(0x2a0a0c), CAND=glowMat(0x3a2a10,0xffd080,2.2);
  fr.box(6,5,8,RED,0,2.5,0,1); fr.geo(G('carRoof',()=>new THREE.ConeGeometry(5.4,3.4,4).rotateY(Math.PI/4)),DARK,0,6.7,0,0,0,0,.8,1,1.1,true);
  fr.box(1.2,5,1.2,RED,0,7.5,-3.4,1); fr.box(.12,1.2,.12,MC(0xd8c8a8),0,10.6,-3.4,0); fr.box(.7,.12,.12,MC(0xd8c8a8),0,10.8,-3.4,0);   // the little bell tower and its cross
  fr.box(1.8,3,.2,DARK,0,1.5,4.05,0); fr.box(4.4,1.4,2.8,MC(0x5a5a3a),0,.8,-6,1,.5,0,0); fr.box(2.4,1,2,MC(0x6a3a22),0,1.9,-6.4,1,.5,0,0);   // the door ; the tank carcass behind
  for(let i=0;i<7;i++){ const a=RS(0,6.28), r=RS(4.6,6.4), x=Math.sin(a)*r, z=Math.cos(a)*r+2; fr.box(RS(.6,1),RS(.4,.8),RS(.5,.8),MC(pickS([0x8a0a14,0x6a1418,0x4a0a10])),x,.3,z,0,0,RS(0,3),0);   // piles of red linen, candles on top
    for(let k=0;k<5;k++) fr.box(.05,.16,.05,CAND,x+RS(-.25,.25),.75,z+RS(-.2,.2),0); }
  addSolid(P.x,P.z,6,8,1.2,y+5); lightSrc(P.x+Math.sin(1.2)*4.5,y+1.4,P.z+Math.cos(1.2)*4.5,0xffd080,22,1.3);
  const n=npc8('Sister Carmine',{female:true,skin:0xd8c0b0,hair:0x0a0808,hairStyle:'long',top:'robe',topC:0x5a0a10,bottom:'hose',botC:0x1a0808,age:2},P.x+Math.sin(1.2)*5.2,P.z+Math.cos(1.2)*5.2,1.2+Math.PI);
  n.talk.act=()=>say('Sister Carmine',['Blessed be the ones who bleed. Sit, child, the mist cannot reach you by the candles.','My bins hold Blood Silk, Blackbark, the Khemdeck\'s red leathers. The deep ones open for the worthy.']);
  binRow('carmine',P.x+Math.sin(1.2)*6.4+Math.cos(1.2)*-1.5,P.z+Math.cos(1.2)*6.4,1.2,1.5); }
// ---------- (the Whitepeaks, 7.6) Ulfen's Den : a cabin buried in the snow, only a smoking chimney shows. Down the ladder : furs in mountains,
// a red cast-iron stove in the middle, and Grandpa Ulfen, a bearded giant rolled in ten furs. Bins 4 to 7 (furs above all)
{ const P=ULFEN, g=landH(P.x,P.z,true), y=hAt(P.x,P.z), fr=new Frame(P.x,g,P.z,0), FUR=[0x8a7a64,0x6a5040,0xd8d0c0,0x4a3a2a];
  fr.box(7.4,.3,5.6,MC(0x3a2a20),0,.05,-.9,1); fr.geo(G('ulMound',()=>new THREE.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2)),MC(0xe8eef6),0,.2,-.9,0,0,0,4.2,1.1,3.4,false);   // the roof under the snow
  fr.box(.8,1.8,.8,MC(0x5a5e68),2.4,1.1,-2.4,1); WP8.smoke.push(V3(P.x+2.4,g+2.4,P.z-2.4)); fr.box(1.6,.12,1.4,MC(0x3a2a20),0,.1,2.6,0); for(let i=0;i<6;i++) fr.box(1,.06,.08,MC(0x6a5040),0,-i*.55,3.2,0);   // the chimney, the hatch, the ladder
  for(let i=0;i<9;i++) fr.box(RS(.8,1.4),RS(.3,.7),RS(.6,1),MC(pickS(FUR)),RS(-3,3),y-g+.25,RS(-3,1.5),0,0,RS(0,3),0);   // furs in mountains
  fr.box(.9,1.1,.9,MC(0x7a1810),0,y-g+.55,-.5,1); fr.box(.5,.3,.05,glowMat(0x3a0a04,0xff6a20,2.4),0,y-g+.5,-.04,0); fr.box(.16,2.6,.16,MC(0x2a2a2a),0,y-g+2.2,-.5,0); lightSrc(P.x,y+1.2,P.z,0xff7a30,22,1.3);   // the red stove
  for(const [x,z,w,d] of [[0,-3.6,7.6,.6],[0,3.6,7.6,.6],[-3.6,0,.6,7.6],[3.6,0,.6,7.6]]) addSolid(P.x+x,P.z+z,w,d,0,g+1);
  WP8.warm.push({x:P.x,z:P.z,r:3.6});
  addInteract({pos:V3(P.x,g,P.z+4.4),r:1.6,label:()=>'Climb down the ladder',act:()=>{ player.pos.set(P.x,hAt(P.x,P.z+2.4),P.z+2.4); player.h=Math.PI; cam.yaw=Math.PI; beep(220,.1,'square',.02); }});
  addInteract({pos:V3(P.x,y,P.z+2.6),r:1.3,label:()=>'Climb up the ladder',act:()=>{ player.pos.set(P.x,hAt(P.x,P.z+4.6),P.z+4.6); player.h=0; cam.yaw=0; beep(260,.1,'square',.02); }});
  const n=npc8('Grandpa Ulfen',{skin:0xd8b8a0,hair:0xc8c0b0,beard:'full',hairStyle:'long',build:'big',top:'robe',topC:0x6a5040,bottom:'hose',botC:0x3a2a20,age:2,dirt:2},P.x-1.8,P.z+.6,1.2);
  n.talk.act=()=>say('Grandpa Ulfen',['<i>(He is rolled in ten furs and still says he\'s cold.)</i> Close the hatch, young one.','Furs. Frost Fur, thick hides, mountain wool. Dig, the stove keeps you warm.']);
  binRow('ulfen',P.x+.6,P.z-2.6,0,1.4); }

// ----- 29_ruins.js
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

// ----- 99_start.js
// ===================== 99 START : always the last file. Everything above is loaded, so the loop can start
const nMerged=sFlush(); console.log('kingdom ready · merged meshes',nMerged,'· lights',LIGHT_SRC.length,'· solids',SOLIDS.length);
// hooks for the browser console (F12) and for automatic tests :
//   __sdf.ev("code")   runs code inside the game            __sdf.play()   skips the title and the cards (or open the page with ?play)
//   __sdf.hold(true)   freezes the game                     __sdf.sim(n)   then plays n images of 1/60 s by hand, exactly
//   __sdf.draw()       draws the current image right now (a hidden browser tab does not draw by itself)
window.__sdf={ev:s=>eval(s),
  play(){ $('title').classList.add('off'); document.body.classList.remove('title'); $('cards').classList.remove('on'); GAME.state='play'; cam.yaw=player.h;
    cam.pos.set(player.pos.x-Math.sin(cam.yaw)*8,player.pos.y+5,player.pos.z-Math.cos(cam.yaw)*8); cam.look.copy(player.pos); renderGoals(); renderInv(); renderLife(); renderMoney(); },
  hold(on=true){ GAME.hold=!!on; },
  sim(n=1){ for(let i=0;i<n;i++) tick(STEP); return GAME.t; },
  draw(){ composer.render(); }};
BOOTED=true;
if(new URLSearchParams(location.search).has('play')) __sdf.play();
loop();

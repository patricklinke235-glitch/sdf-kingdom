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
const WX0=-620, WX1=300, WZ0=-820, WZ1=215, CELL=2;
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
// far culling : the valley is 5x bigger than the fog lets you see. Big static meshes registered here are hidden when their nearest
// point is past the distance where the fog covers 99 % of them (exp2 fog : 2.2 / density, so ~600 m at dusk, ~460 m at night ;
// never more than 600 m). 09_main.js runs it 4 times a second.
// Only for meshes in world coordinates that nothing else hides or shows (terrain chunks, merged static cells, tree groves)
const FAR_CULL=[], FAR_CULL_D=600, FAR_CULL_K=2.2;
function farCull(o){ if(o.isInstancedMesh) o.computeBoundingSphere(); else if(!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); FAR_CULL.push(o); return o; }
function farCullD(){ return Math.min(FAR_CULL_D,FAR_CULL_K/Math.max(1e-4,scene.fog?scene.fog.density:0)); }
// every other top-level object of the scene (people, props, gates, creatures...) is found once at the end of the load (farCullScan, 99_start.js).
// Those are hidden through layer 1, never through .visible, so the code that shows or hides them keeps its own say
const FAR_OBJ=[];
function farCullScan(){ const skip=new Set(FAR_CULL), box=new THREE.Box3(), sp=new THREE.Sphere(); for(const c of CREATURES) if(c.wrap) skip.add(c.wrap);
  for(const o of scene.children){ if(skip.has(o)||o.isLight||o.isInstancedMesh||o.frustumCulled===false||o===player.g||o.name==='terrain') continue;
    const meshes=[]; o.traverse(m=>{ if((m.isMesh||m.isLine||m.isPoints||m.isSprite)&&!skip.has(m)&&!m.isInstancedMesh&&m.frustumCulled!==false) meshes.push(m); }); if(!meshes.length) continue;
    box.setFromObject(o); if(box.isEmpty()) continue; box.getBoundingSphere(sp); if(sp.radius>150) continue;   // spread all over the world : leave it
    const near=o.position.distanceTo(sp.center)<sp.radius+5;   // a group placed where its parts are (it may move) or a container at the origin (its parts stay put)
    FAR_OBJ.push({o,meshes,fixed:!near,c:sp.center.clone(),r:(near?o.position.distanceTo(sp.center):0)+sp.radius+20,off:false}); } }
function farCullTick(cp){ const D=farCullD();
  for(const o of FAR_CULL){ const s=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere; o.visible=s.center.distanceTo(cp)-s.radius<D; }
  for(const f of FAR_OBJ){ const off=(f.fixed?f.c.distanceTo(cp):f.o.position.distanceTo(cp))-f.r>D; if(off!==f.off){ f.off=off; for(const m of f.meshes) m.layers.set(off?1:0); } } }

// ----- 02_terrain.js
// ===================== 02 TERRAIN : the valley of Dunmere (sea doc west, castle doc east, the Peak doc north), roads, pads, sky, water, grass
// the bounds, the compass frame and every step-4 anchor live in 01e_map.js
const CASTLE={x:0,z:-170,w:88,d:58,gateZ:-141};
// the Glimmerhollow basin (the deep, poisonous part, by the castle) and Ironroot Hold (dwarves in the doc south-east cliffs)
const HOLLOW={x:-128,z:-170}, HEART={x:-108,z:-188}, IRONROOT={x:160,z:-150};
function hollowK(x,z){ const dx=x-HOLLOW.x; let dz=z-HOLLOW.z; if(dz>0) dz*=.72; return 1-smooth((Math.hypot(dx,dz)-30)/30); }
function cliffK(x,z){ return smooth((-156-z)/9)*(1-smooth((Math.abs(x-IRONROOT.x)-30)/20))*smooth((z+300)/30); }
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
  h=lerp(h,-6,smooth((x-222)/40)*smooth((z+514)/10));               // doc south : the valley slides into the sea (down to Blackwood's rim)
  const bw=smooth((-z-508)/16); if(bw>0) h=lerp(h,17+(fbm2(x*.02+7,z*.02)-.5)*8,bw);   // Blackwood's floor
  { const r=1-smooth((Math.abs(z-RIDGE_Z)-2)/7); if(r>0) h+=r*9*smooth((Math.abs(x-BARRIER.x-3)-10)/8); }   // the bank, open at the barrier
  if(z<-500) h+=60*smooth((-x-296)/16)+45*smooth((x-266)/14)+45*smooth((-z-790)/14);   // Blackwood's rims
  const d=chainD(x,z); if(d<48) h+=CHAIN_H*(1-smooth((d-8)/40))*(.8+fbm2(x*.025+3,z*.025)*.4);
  const dp=Math.hypot(x-PEAK.x,z-PEAK.z); if(dp<115) h+=PEAK.h*(1-smooth((dp-20)/95));
  h=lerp(h,-6,smooth((z-184)/14)*smooth((-x-470)/40));   // doc north-west : the chain's foot ends in the sea, not at the world's edge
  return h; }
const ROADS=[];
function addRoad(ctrl,w,kind,name){ const curve=new THREE.CatmullRomCurve3(ctrl.map(([x,z])=>V3(x,0,z)),false,'catmullrom',.5); const len=curve.getLength(); const n=Math.max(8,Math.round(len/1.5));
  const pts=curve.getSpacedPoints(n).map(p=>({x:p.x,z:p.z,h:0}));
  for(const p of pts) p.h=rawH(p.x,p.z);
  for(let pass=0;pass<4;pass++){ const hs=pts.map(p=>p.h); for(let i=0;i<pts.length;i++){ let s=0,c=0; for(let k=-6;k<=6;k++){ const j=clamp(i+k,0,pts.length-1); s+=hs[j]; c++; } pts[i].h=s/c; } }
  const r={pts,w,kind,name}; ROADS.push(r); return r; }
const MAIN=addRoad([[4,124],[-3,108],[8,88],[-4,70],[6,50],[-2,30],[10,10],[0,-10],[-12,-32],[4,-56],[-6,-80],[2,-102],[0,-122],[0,-141]],7,'main','the King\'s Road');
const CAVEPATH=addRoad(CAVEPATH_PTS,4.5,'dirt','the cave path');   // the old Blackwood path, on to your cave (the safe path, 7.3)
const MOORROAD=addRoad([[2,-30],[30,-34],[62,-46],[95,-58],[128,-66],[150,-72],[165,-58],[160,-30],[140,-14],[112,-20],[88,-38],[62,-46]],5,'dirt','the Moor road');
const HOLLOWPATH=addRoad([[-95,28],[-104,0],[-100,-30],[-112,-62],[-118,-95],[-124,-125],[-130,-150],[-134,-164]],4,'dirt','the Hollow path');
const DEEPROAD=addRoad([[165,-58],[174,-84],[170,-110],[163,-128],[160,-138]],5,'dirt','the Deep road');
const SHOREPATH=addRoad([[-60,118],[-30,114],[-3,110],[30,116],[56,124]],4,'dirt','the shore');
// step 4 : the old road to the barrier, the trails past it, and the black brook (a groove with no ribbon)
const EXITROAD=addRoad(EXITROAD_PTS,4.5,'dirt','the old road');
const BWTRAIL=addRoad(BWTRAIL_PTS,3,'dirt','the Blackwood trail'), HUTSPUR=addRoad(HUTSPUR_PTS,2.6,'dirt','the hut path');
const BROOK=addRoad(BROOK_PTS,3,'brook','the black brook'); for(const p of BROOK.pts) p.h-=1.2;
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
  addPad(128,-94,22,22,0,1,9); // the ruined tower on the moor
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
    if(z>60&&z<118&&x>-90) c.lerp(n>.45?MUD:DIRT,smooth((z-60)/16)*.55*(1-smooth((z-112)/8)));
    { const hk=hollowK(x,z); if(hk>0) c.lerp(n2>.58?HOL2:n>.5?HOL3:HOL1,smooth(hk*1.4)*.92); const ik=1-smooth((Math.hypot(x-IRONROOT.x,z-IRONROOT.z)-24)/22); if(ik>0) c.lerp(ASH,ik*.7); }
    const sl=Math.hypot(hr-hl,hu-hd)/(2*CELL); if(sl>.55) c.lerp(ROCK,smooth((sl-.55)/.4));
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
const RUIN={x:128,z:-94};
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
  spot('dock',DUNMERE.pos.dockRoot,2.2,'The old dock',think('Rotten through. Nobody sails from Dunmere any more.'));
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
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; g.userData.sc0=g.scale.clone(); compactRig(g); scene.add(g); CREATURES.push(c); VALLEY.push(c); return c; }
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
  if(p.z<-128&&p.z>-215&&Math.abs(p.x)<70) return 'THE CASTLE'; if(p.z<-110&&vSegD(p.x,p.z,EXITROAD_PTS)<12) return 'THE OLD ROAD'; if(glimK(p.x,p.z)>.5) return 'THE GLIMMERHOLLOW'; if(p.z<-300&&p.x>20) return 'THE OLD ROAD'; if(p.x>88) return 'THE MOOR'; if(p.z>66) return 'THE LOW'; if(p.z<-12) return 'THE HIGH STREET'; return 'MARKET TOWN'; }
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
if(KIT_OK){ for(const [x,z] of IMP_HOMES) for(let i=0;i<3;i++) spawnBeast('imp',x+RS(-5,5),z+RS(-5,5),1+i%3); spawnBeast('brute',128,-84,1); }

// the Hollow Rider : skeleton on a spectral horse, the Moor at night
const RIDER=(()=>{ const g=new THREE.Group(); const horse=makeQuad({kind:'horse',h:1.6,mat:ghostMat(0x3ab8ff,1),eye:0x9af0ff}); g.add(horse);
  const sk=makeSkeleton(); sk.position.set(0,.75,-.05); horse.userData.body.add(sk); const su=sk.userData;
  su.legs.forEach((L,i)=>{ L.rotation.set(-1.25,0,(i?-1:1)*.35); L.userData.knee.rotation.x=1.6; }); su.arms[0].rotation.set(-.7,0,.2); su.arms[0].userData.elbow.rotation.x=-.8;
  const sword=makeGreatsword(); sword.rotation.x=Math.PI/2; sword.position.y=-.06; su.hands[1].add(sword);
  scene.add(g); g.visible=false;
  const c={kind:'rider',g,horse,sk,sword,pos:V3(MOORROAD.pts[0].x,0,MOORROAD.pts[0].z),hp:240,max:240,state:'patrol',t:0,cd:0,wp:0,h:0,speed:0,dead:false,seen:false,vis:0,staggerAcc:0,slashed:false};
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
  const px=WRECK_AT.x, pz=WRECK_AT.z; g.position.set(px,hAt(px,pz)-.12,pz); g.rotation.set(.03,2.6,-.09); compactRig(g); scene.add(g); addSolid(px,pz,2.5,4.7,2.6,hAt(px,pz)+2.4);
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
  else { $('boss').classList.toggle('on',false); c.state='patrol'; if(c.hitT==null) c.tele=null; const P=MOORROAD.pts; let wp=P[c.wp]; if(dxz(c.pos,wp)<2.5){ c.wp=(c.wp+3)%P.length; wp=P[c.wp]; } target=wp; sp=5.5; }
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
  setTimeout(()=>{ $('endtxt').innerHTML=`Dunmere is <b>SDF Kingdom</b> now. ${S.followers.length} members, Old Moss, and a banner nobody can take down.<br><br>Up the hill, in his castle, the King has heard your name.<br><i>— end of the mini demo —</i>`; $('end').classList.add('on'); },11500); }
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
  if(!hood){ say('Thane Gorrim',[(S.mat.spore||0)>=3?'You have the felt. Now sew. At your machine, not at my gate.':`Three Glowcap felt. You have ${S.mat.spore||0}. The goblins have the rest.`]); return; }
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
// ---------- bandages (10.6) : 1 linen = 3 bandages, at the machine. H : 80 Life in 2 seconds. 5 at most. They work in a fight
S.bandages=0; S.heal=null;
function sewBandages(r){ const B=BAL.bandage; if(!canSew(r)||(S.bandages||0)>=B.max){ SFX.blip(); return; } for(const [k,n] of Object.entries(r.need)) S.mat[k]-=n;
  S.bandages=Math.min(B.max,S.bandages+B.per_linen); SFX.sew(); SFX.loot(); toast(0,r.n,'H to use one : '+B.heal+' Life in '+B.heal_s+' s.'); renderInv(); renderSew(); }
function useBandage(){ const B=BAL.bandage; if(player.dead||GAME.state!=='play'||UI.sewOpen||UI.dlg) return;
  if(!S.bandages){ msg('No bandages. Sew some at your machine (1 linen = 3).',1.8); SFX.blip(); return; }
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
      add('m5',`Ember Crystals (${coat?need.ember:Math.min(need.ember,S.mat.ember||0)}/${need.ember})`,'Red light in the rock : the low room at the back of your cave. Strike them loose.',coat||(S.mat.ember||0)>=need.ember);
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
    'body.cine #bars:before,body.cine #bars:after{height:max(0px,calc((100vh - 100vw / 2.35) / 2))}'+
    'body.cine #dlg{z-index:16;left:50%;bottom:calc(max(0px,(100vh - 100vw / 2.35) / 2) + 14px)}';   // (the dialogue box stays above the bars)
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
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.34,.21),new THREE.MeshBasicMaterial({map:t,color:0x8a8680,side:THREE.DoubleSide})); m.visible=false; scene.add(m); return m; })();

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
      cine(V3(30,62,172),V3(120,20,-420),9,V3(-40,62,175),V3(-160,60,-200)); }   // the slow pan, left to right : the Peak, the castle, Blackwood
    return; }
  if(SC.ph==='pano'){ if(t>1.6&&t<7.6) $('s1name').classList.add('on'); else $('s1name').classList.remove('on');
    if(t>8.4){ fade(true); s1Go('fadeA'); } return; }
  if(SC.ph==='fadeA'){ if(t>1){ s1Truck(.78); s1Go('drop'); fade(false); } return; }
  if(SC.ph==='drop'){ // the truck stops at the Low market and you get off
    const p=s1Truck(Math.min(1,.78+.22*smooth(t/2.4))), f=fw(), V=DUNMERE.pos.vendorStall;
    const N=(DUNMERE.npcs.vendor?DUNMERE.npcs.vendor.g.position:V);   // you get off at her stall, where her customers stand
    if(!SC.off&&t>2.5){ SC.off=true; player.pos.set(V.x,hAt(V.x,V.z),V.z); player.prev.copy(player.pos); player.h=Math.atan2(N.x-V.x,N.z-V.z); player.g.visible=true; SFX.punch(); }
    if(!SC.off) s1Cam(V3(p.x+f.z*9-f.x*6,p.y+3.4,p.z-f.x*9-f.z*6),V3(p.x,p.y+1.6,p.z));
    else { const dx=N.x-V.x, dz=N.z-V.z, l=Math.hypot(dx,dz)||1, ux=dx/l, uz=dz/l, y=player.pos.y;   // over his shoulder, on her
      s1Cam(V3(V.x-ux*2.6+uz*.9,y+2.0,V.z-uz*2.6-ux*.9),V3(N.x,N.y+1.45,N.z)); }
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

// ----- 16_clothes.js
// ===================== 16 CLOTHES : step 5 of the build order (design document 11, 13, 14.1, 10.2, 10.8, 4.9, 4.10, 8.1).
// Every piece you can sew or wear, its quality, the 7 slots, the sets, the hero's stats from all that, your level and XP.
// The numbers live in data/fabrics.json, patterns.json, clothes.json, sets.json, machines.json (loaded here, so 00a_data.js stays as it is).
// The sewing bench and its mini-game : 16b_sewing.js. The inventory screen (I) : 16c_inventory.js. Weapons and Dagny : 16d_weapons.js.
const SEWD={fabrics:(await loadData('fabrics')).fabrics, patterns:await loadData('patterns'), clothes:await loadData('clothes'),
  sets:await loadData('sets'), machines:await loadData('machines'), materials:(await loadData('materials')).materials};
const PATTERNS=SEWD.patterns.patterns, CUT_SHAPES=SEWD.patterns.shapes, CLOTHES=SEWD.clothes.clothes, CGEAR=SEWD.clothes.creature_gear,
  SETS=SEWD.sets.sets, MACHINES=SEWD.machines.machines, SHEARS=SEWD.machines.shears, SEWQ=SEWD.machines.quality, MINI=SEWD.machines.minigame;
const SLOTS=['head','face','torso','hands','legs','feet','back'];
const SLOT_NAME={head:'Head',face:'Face',torso:'Torso',hands:'Hands',legs:'Legs',feet:'Feet',back:'Back'};
// ---------- the fabrics : the JSON fixes names, colours and rarities on the old FABRICS object (its ids stay, so the older files keep working)
{ const hx=h=>parseInt(String(h).slice(1),16);
  for(const [id,f] of Object.entries(SEWD.fabrics)){ const o=FABRICS[id]||(FABRICS[id]={}); o.n=f.name; o.r=f.rarity; o.c=hx(f.color); o.weave=f.weave; o.family=f.family;
    if(f.style!=null) o.style=f.style; if(f.level!=null) o.level=f.level; if(f.leather_group) o.leather=true; if(f.say) o.say=o.say||f.say; }
  for(const [id,m] of Object.entries(SEWD.materials)){ const o=FABRICS[id]||(FABRICS[id]={}); o.n=m.name; o.r=m.rarity; o.c=hx(m.color); o.weave=m.weave; o.family='material'; o.material=true; o.say=o.say||m.say; } }
// a fabric is drawn with its weave (Jute looks like linen, Imp hide like leather)
{ const _df=drawFabric; drawFabric=function(g,x0,y0,W,H,fab,col){ const f=FABRICS[fab]; if(f&&f.weave&&f.weave!==fab) return _df(g,x0,y0,W,H,f.weave,col===undefined?f.c:col); return _df(g,x0,y0,W,H,fab,col); }; }
// ---------- the catalogue : named pieces, creature gear, and style pieces (any base pattern in any town fabric, 9.2)
const STYLE_CACHE={};
function styleDef(id){ if(STYLE_CACHE[id]) return STYLE_CACHE[id]; const [,pat,fab]=id.split(':'), P=PATTERNS[pat], F=FABRICS[fab]; if(!P||!F) return null;
  const r=F.r, SP=SEWQ.style_piece;
  return STYLE_CACHE[id]={name:F.n+' '+P.name, slot:P.slot, pattern:pat, fabric:fab, style_piece:true, rarity:r,
    stats:{health:SP.health_by_rarity[r]||0, defense:SP.def_per_rank*(r+1), style:F.style||0}, recipe:{[fab]:P.fabrics}, unlock:'level', logo:'optional'}; }
function pieceDef(id){ return CLOTHES[id]||CGEAR[id]||(id&&id.startsWith('style:')?styleDef(id):null); }
function defRarity(d){ return d.rarity??(FABRICS[d.fabric]?FABRICS[d.fabric].r:0); }
// the look a piece takes on the hero (03_actors.js knows 'tuque', 'balaclava', 'hoodie' ; 16 adds the rest)
function lookOf(d){ return d.look||(PATTERNS[d.pattern]&&PATTERNS[d.pattern].look)||d.pattern; }
// ---------- a piece you own : plain data (it can be saved), never a THREE object
function makePiece(id,{q=1,logo=false,fab=null,sewn=true,starter=false,given=false}={}){ const d=pieceDef(id); if(!d) return null;
  const no=starter?0:++PIECE_NO, f=fab||[d.fabric,d.fabric];
  return {kind:'piece',uid:'pc'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),id,no,q:Math.round(q*100)/100,logo:!!logo,fab:f,r:defRarity(d),
    name:d.name,pat:lookOf(d),dye:null,sockets:[],sewn,starter,given,gear:!!CGEAR[id]}; }
const pieceNo=p=>p.no?'SDF N°'+String(p.no).padStart(3,'0'):'';
// 4.9 : value = rarity base x quality x 1.2 with the logo
// pieceValue(p) : la valeur d'une pièce (section 4.9) est dans 17_cult.js (mêmes nombres que machines.json).
// a piece's own stats at its quality (10.8). Penalties stay fixed unless the data says otherwise (question E5 for Patrick)
function pieceStats(p,qOver){ const d=pieceDef(p.id); if(!d) return {}; const q=qOver??(p.q||1), out={};
  for(const [k,v] of Object.entries(d.stats||{})) out[k]=(v<0&&!SEWQ.penalties_scale_with_quality)?v:v*q;
  if(p.logo&&!p.gear) out.style=(out.style||0)+SEWQ.style_piece.logo_style;
  return out; }
// ---------- level and XP (4.10) : XP to go from n to n+1 = 100 x n^1.6, level 50 at most. Sewing gives 10 x (rank + 1) x quality
S.level=S.level||1; S.xp=S.xp||0; S.seenFabrics=S.seenFabrics||{};
function xpNeed(n){ const X=SEWQ.xp_level; return Math.round(X.base*Math.pow(n,X.exp)); }
function gainXP(n){ const X=SEWQ.xp_level; if(S.level>=X.max) return; S.xp+=n; let up=false;
  while(S.level<X.max&&S.xp>=xpNeed(S.level)){ S.xp-=xpNeed(S.level); S.level++; up=true; }
  if(up){ SFX.fanfare(); msg(`<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">LEVEL ${S.level}</small><br>New patterns at your machine.`,3.2); }
  if(typeof renderLevel==='function') renderLevel(); }
function sewXP(p){ return Math.round(SEWQ.xp_sew_per_rank*(p.r+2)*(p.q||1)); }   // rank = index + 1, so (rank + 1) = index + 2
// ---------- the sets (14.1) and the specials
function setsOf(d){ return d.sets||[]; }
function heroSets(){ const n={}; for(const p of Object.values(S.worn)){ const d=pieceDef(p.id); if(!d) continue; for(const s of setsOf(d)) n[s]=(n[s]||0)+1; if(p.logo) n.sdf=(n.sdf||0)+1; }
  return Object.entries(SETS).map(([id,s])=>({id,name:s.name,color:s.color,n:n[id]||0,need:s.need,on:(n[id]||0)>=s.need,special:s.special})); }
function heroHas(sp){ const s=heroStats(); return !!(s.specials&&s.specials[sp]); }
// ---------- the hero's stats (10.2) : Life = (100 + sum of piece Life x q) x (1 + the % bonuses), the same for Defense and Attack
const STAT_KEYS=['health','defense','attack','crit','lifesteal','poison_res','cold_res','damage_reduction','damage_bonus','style','speed_pct','attack_speed_pct','health_pct','defense_pct','attack_pct','all_pct'];
heroStats=function(){ const H=BAL.hero, C=BAL.caps, w=(typeof weaponDef==='function'&&weaponDef(S.weapon))||BAL.weapons[S.weapon]||BAL.weapons.bare_fists, wq=S.weaponQ||1;
  const s={health:H.health,defense:H.defense,attack:H.attack,speed_pct:0,attack_speed_pct:0,crit:H.crit,lifesteal:H.lifesteal,poison_res:H.poison_res,cold_res:H.cold_res,
    damage_reduction:H.damage_reduction,damage_bonus:0,style:H.style,health_pct:0,defense_pct:0,attack_pct:0,all_pct:0,specials:{}};
  const add=o=>{ for(const k of STAT_KEYS) if(o[k]) s[k]+=o[k]; };
  for(const p of Object.values(S.worn)){ const d=pieceDef(p.id); if(!d) continue; add(pieceStats(p)); if(d.special) s.specials[d.special.id]=d.special; }
  s.sets=heroSets(); for(const st of s.sets) if(st.on){ const D=SETS[st.id]; add(D.bonus||{}); if(D.special) s.specials[D.special.id]=D.special; }
  s.attack+=w.attack*wq; s.weapon=w.name; if(w.special&&w.special.kind==='crit_bonus') s.crit+=w.special.crit;
  const all=s.all_pct/100;
  s.health*=1+s.health_pct/100+all; s.defense*=1+s.defense_pct/100+all; s.attack*=1+s.attack_pct/100+all;
  s.speed_pct=H.speed_pct+s.speed_pct*(1+all); s.attack_speed=w.attack_speed*(1+s.attack_speed_pct/100)*(1+all);
  if(S.fx.slow) s.speed_pct-=S.fx.slow.pct, s.attack_speed*=1-S.fx.slow.pct/100;
  if(S.fx.armor) s.defense*=1-S.fx.armor.pct*S.fx.armor.n/100;
  s.speed_pct=clamp(s.speed_pct,C.speed_min_pct,C.speed_max_pct); s.crit=Math.min(C.crit_max,s.crit); s.lifesteal=Math.min(C.lifesteal_max,s.lifesteal);
  s.damage_reduction=Math.min(C.damage_reduction_max,s.damage_reduction); s.poison_res=Math.min(C.res_max,s.poison_res); s.cold_res=Math.min(C.res_max,s.cold_res);
  s.health=Math.round(s.health); s.defense=Math.round(s.defense); s.attack=Math.round(s.attack); s.style=Math.round(s.style); return s; };
// ---------- wearing and taking off (7 slots, 13.0). What you take off goes back in the bag
function wearingSDF(){ return Object.values(S.worn).find(p=>p.sewn&&!p.starter)||null; }
function wear(p){ const d=p&&pieceDef(p.id); if(!d||d.wearable===false||p.given||!S.pieces.includes(p)){ SFX.blip(); return false; }
  S.worn[d.slot]=p; afterWear(); return true; }
function unwear(slot){ if(!S.worn[slot]) return; delete S.worn[slot]; afterWear(); }
function afterWear(){ S.wear=wearingSDF();   // the older files (pitch, the goals) ask "does he wear an SDF piece ?"
  dressHero(); const m=heroMaxHp(); if(S.hp>m) S.hp=m; renderLife(); renderStats(); renderInv(); if(typeof setPunchSpeed==='function') setPunchSpeed(heroStats().attack_speed); }
wearStats=function(p){ wear(p); };
// ---------- what he wears shows on him (13.0). The Quaternius body is repainted (top, bottom, feet) ; hats, hood and cape are meshes
const LOOK_HAT={tuque:'tuque',balaclava:'balaclava',hood:'hood'};
function dressHero(){ const g=player.g, u=g&&g.userData; if(!u||!u.hum) return; const W=S.worn, fc=p=>p.dye?parseInt(p.dye.slice(1),16):FABRICS[p.fab[0]]?FABRICS[p.fab[0]].c:0x6a5a44;
  const o={...u.o}; delete o.hoodie; const T=W.torso, L=W.legs, F=W.feet;
  if(T){ if(lookOf(pieceDef(T.id))==='hoodie'){ o.top='hoodie'; o.hoodie={fab:[T.fab[0],T.fab[1]||T.fab[0]],no:T.no}; } else { o.top='robe'; o.topC=fc(T); o.fab=FABRICS[T.fab[0]].weave||'twill'; } } else o.top='bare';
  if(L){ o.bottom=lookOf(pieceDef(L.id))==='pants'?'hose':'rags'; o.botC=fc(L); } else { o.bottom='rags'; o.botC=0x5a4a3a; }
  if(F){ o.feet='boots'; o.bootC=F.id==='holey_shoes'?0x3a2a20:fc(F); } else o.feet='bare';
  u.o=o; u.skin.material=humBodyMat(o);
  if(T&&o.top==='hoodie') wearPiece(g,{pat:'hoodie',fab:o.hoodie.fab,no:T.no,r:T.r}); if(u.hood) u.hood.visible=!!(T&&o.top==='hoodie');
  const hp=W.head||W.face, lk=hp&&LOOK_HAT[lookOf(pieceDef(hp.id))];
  if(lk){ u.hairG.visible=true; buildHat(u.hat,lk,fc(hp),hp,u); } else if(u.hat){ u.hat.clear(); u.hairG.visible=true; if(typeof setHairTop==='function') setHairTop(u,true); }
  const B=W.back, bl=B&&lookOf(pieceDef(B.id));
  if(B&&(bl==='cape'||B.gear)) addCloak(g,fc(B),bl!=='cape'||B.id==='mantle'); else if(u.cloak){ u.cloak.parent.remove(u.cloak); u.cloak=null; }
  if(u.aura){ g.remove(u.aura); u.aura=null; }   // 13.0 : rarity shows on the piece, not as a ring on the ground (the glow per rarity : later)
  if(typeof LOOK!=='undefined'&&!LOOK.on) g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); }
// ---------- the first pickup of a creature fabric opens its patterns (11.2), at any level
function patternsFor(fab){ return Object.entries(CLOTHES).filter(([,d])=>d.unlock==='first_pickup'&&(d.fabric===fab||Object.keys(d.recipe||{}).includes(fab))).map(([id])=>id); }
function seeFabric(fab){ if(S.seenFabrics[fab]) return; S.seenFabrics[fab]=true; const L=patternsFor(fab).filter(id=>CLOTHES[id].sewable!==false);
  if(L.length) setTimeout(()=>msg(`<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">NEW PATTERNS</small><br>${L.slice(0,4).map(id=>CLOTHES[id].name).join(', ')}${L.length>4?'…':''}`,3.4),1800); }
// every fabric that lands in the bag counts, wherever it comes from (loot, Moss, the bins, a test) : checked a few times a second
{ const _ul=updateLights; let tk=0; updateLights=function(dt,focus){ _ul(dt,focus); if((tk-=dt)>0) return; tk=.3; for(const [k,n] of Object.entries(S.mat)) if(n>0&&!S.seenFabrics[k]) seeFabric(k); }; }
// ---------- the starting outfit (8.1) : the grey wool hoodie with a hole at the elbow, jute shorts held up by a rope, holey shoes
for(const id of SEWD.clothes.starting_outfit){ const p=makePiece(id,{starter:true,sewn:false}); if(!p) continue; if(id==='grey_wool_hoodie') p.fab=['twill','twill']; S.pieces.push(p); S.worn[pieceDef(id).slot]=p; }
for(const k of Object.keys(S.mat)) if(S.mat[k]>0) S.seenFabrics[k]=true;
S.wear=wearingSDF(); dressHero(); S.hp=heroMaxHp(); renderLife();
// ---------- the bag strip at the bottom : fabrics only now (the pieces are in the inventory screen, I)
{ const _ri=renderInv; renderInv=function(){ _ri(); const e=$('inv'); if(!e) return; [...e.children].forEach(c=>{ if(/SDF N°/.test(c.textContent)) c.remove(); });
  const n=S.pieces.filter(p=>!p.given&&!Object.values(S.worn).includes(p)).length;
  if(n) e.insertAdjacentHTML('beforeend',`<div class="chip panel" style="color:#e8c070"><i></i><span style="color:var(--cream)">${n} piece${n>1?'s':''} in the bag <kbd>I</kbd></span></div>`); }; }
// ---------- test hooks (the console) : __sdf.give('fur',3), __sdf.piece('hoodie',1.1)
// the test hooks (__sdf) : 99_start makes __sdf after every file has loaded, so wait for it
function sdfHook(f){ const t=()=>window.__sdf?f(window.__sdf):setTimeout(t,50); setTimeout(t,0); }
sdfHook(T=>{ T.give=(k,n=1)=>{ S.mat[k]=(S.mat[k]||0)+n; seeFabric(k); renderInv(); }; T.piece=(id,q=1,logo=false)=>{ const p=makePiece(id,{q,logo}); S.pieces.push(p); renderInv(); return p; };
  T.level=n=>{ S.level=n; S.xp=0; if(typeof renderLevel==='function') renderLevel(); }; T.wear=wear; T.stats=()=>heroStats(); });
// the demo's hunt goal counted 2 furs for the mantle ; the mantle now takes 6 (choice E5-7)
{ const _l=QUEST.list.bind(QUEST); QUEST.list=function(){ const need=(CLOTHES.mantle.recipe.fur||6); return _l().map(g=>{ const m=/\((\d+)\/2 fur\)/.exec(g.t||''); if(!m) return g;
  const n=Math.min(need,(S.mat.fur||0)+S.pieces.filter(p=>p.id==='mantle').length*need); return {...g,t:g.t.replace(m[0],`(${n}/${need} fur)`)}; }); }; }

// ----- 16b_sewing.js
// ===================== 16b SEWING : the bench screen (16.9) and the sewing mini-game (11.4). Step 5 of the build order.
// Pick a pattern and fabrics ; Sew = Cut, Stitch, Finish (about 30 s) ; Quick Sew = no game, 90 % (or the machine's cap).
// quality = 0.80 + 0.40 x (0.35 cut + 0.45 stitch + 0.20 finish) / 100, capped by the machine (11.3). Numbers : data/machines.json.
S.sew=S.sew||{machine:null,shears:null};
// the machine at your cave : step 4 places the Treadle Machine (S.st.machine = 'placed') ; the Rusty Scissors come with it (choice E5-6)
function benchMachine(){ if(S.st&&S.st.machine==='placed'){ if(!S.sew.machine) S.sew.machine='treadle'; if(!S.sew.shears) S.sew.shears='rusty'; } return S.st&&S.st.machine==='placed'?MACHINES[S.sew.machine]:null; }
function benchShears(){ return SHEARS[S.sew.shears||'rusty']; }
const SEWUI={open:false,game:null,sel:0,fab:{},fab2:{},logo:{},list:[]};
{ const st=document.createElement('style'); st.textContent=`
#bench{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1060px,96vw);height:min(640px,92vh);display:none;pointer-events:auto;z-index:20;padding:16px 18px;box-sizing:border-box;
  background:linear-gradient(rgba(20,14,10,.9),rgba(12,9,20,.92)),repeating-linear-gradient(45deg,rgba(255,255,255,.02) 0 2px,transparent 2px 6px);font:14px Spectral,Georgia,serif;color:var(--cream)}
#bench.on{display:flex;flex-direction:column}
#bench h2{margin:0;font:900 20px Cinzel,serif;letter-spacing:.3em;color:var(--gold)}#bench .hd{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px dashed var(--line);padding-bottom:8px;margin-bottom:10px}
#bench .hd small{font:600 12px Cinzel,serif;letter-spacing:.08em;color:rgba(239,233,223,.75)}
#bench .cols{display:grid;grid-template-columns:300px 1fr 280px;gap:14px;flex:1;min-height:0}
#bench .nb{overflow:auto;border:1px solid var(--line);background:rgba(232,220,192,.06);padding:6px}
#bench .nb .sl{font:700 11px Cinzel,serif;letter-spacing:.3em;color:var(--gold);margin:8px 4px 3px}
#bench .nb .it{display:flex;gap:8px;align-items:center;padding:4px 6px;cursor:pointer;border-left:3px solid transparent}
#bench .nb .it:hover{background:rgba(255,255,255,.05)}#bench .nb .it.on{background:rgba(216,180,106,.16);border-left-color:var(--gold)}
#bench .nb .it.lock{opacity:.42}#bench .nb .it canvas{flex:none;border:1px solid rgba(0,0,0,.5)}#bench .nb .it b{font:600 13px Cinzel,serif}#bench .nb .it i{font-size:11px;opacity:.7;display:block}
#bench .mid{display:flex;flex-direction:column;align-items:center;gap:8px;overflow:auto}#bench .mid canvas.sw{border:2px solid rgba(0,0,0,.6);box-shadow:0 6px 20px rgba(0,0,0,.5)}
#bench .mid .nm{font:700 18px Cinzel,serif;letter-spacing:.06em;text-align:center}#bench .mid .rr{font:700 11px Cinzel,serif;letter-spacing:.3em}
#bench .pick{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}#bench .pick span{padding:2px 7px;border:1px solid var(--line);cursor:pointer;font:600 11px Cinzel,serif}#bench .pick span.on{background:rgba(216,180,106,.3)}#bench .pick span.no{opacity:.4}
#bench .need{font:600 12px Cinzel,serif;color:var(--gold);text-align:center}#bench .why{color:#ff9a7a;font-style:italic;text-align:center}
#bench .rt{border-left:1px dashed var(--line);padding-left:12px;overflow:auto}#bench .rt table{width:100%;border-collapse:collapse;font-size:13px}#bench .rt td{padding:2px 0}#bench .rt td:last-child{text-align:right;color:var(--gold)}
#bench .rt h4{margin:10px 0 4px;font:700 11px Cinzel,serif;letter-spacing:.25em;color:var(--gold)}#bench .rt .sp{font-style:italic;font-size:13px}
#bench .bt{display:flex;gap:10px;justify-content:center;margin-top:10px}#bench .bt button{font:700 14px Cinzel,serif;letter-spacing:.2em;padding:9px 22px;color:var(--cream);background:linear-gradient(rgba(90,50,140,.55),rgba(40,20,70,.75));border:1px solid var(--gold);cursor:pointer}
#bench .bt button:disabled{opacity:.35;cursor:not-allowed}#bench .ft{margin-top:6px;text-align:center;font:11px Cinzel,serif;letter-spacing:.15em;color:rgba(239,233,223,.55)}
#sewgame{position:fixed;inset:0;z-index:30;display:none;cursor:crosshair}#sewgame.on{display:block}#sewgame canvas{position:absolute;inset:0}
#sewgame .card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,92vw);padding:20px 24px;text-align:center;display:none;font:15px Spectral,serif;color:var(--cream)}
#sewgame .card.on{display:block}#sewgame .card h3{margin:4px 0;font:900 22px Cinzel,serif;letter-spacing:.12em}#sewgame .card .q{font:900 40px Cinzel,serif;color:var(--gold)}
#sewgame .card table{margin:8px auto;border-collapse:collapse}#sewgame .card td{padding:2px 10px}#sewgame .card .bt button{font:700 13px Cinzel,serif;letter-spacing:.2em;padding:8px 18px;margin:6px;color:var(--cream);background:linear-gradient(rgba(90,50,140,.55),rgba(40,20,70,.75));border:1px solid var(--gold);cursor:pointer}
#lvl{position:fixed;left:18px;bottom:62px;font:700 11px Cinzel,serif;letter-spacing:.2em;color:var(--gold);pointer-events:none;z-index:5}#lvl i{display:block;width:120px;height:3px;background:rgba(255,255,255,.15);margin-top:3px}#lvl i b{display:block;height:100%;background:var(--gold)}`;
  document.head.appendChild(st);
  const b=document.createElement('div'); b.id='bench'; b.className='panel'; document.body.appendChild(b);
  const g=document.createElement('div'); g.id='sewgame'; g.innerHTML='<canvas></canvas><div class="card panel"></div>'; document.body.appendChild(g);
  const l=document.createElement('div'); l.id='lvl'; document.body.appendChild(l); }
function renderLevel(){ const e=$('lvl'); if(!e) return; const n=xpNeed(S.level); e.innerHTML=`Level ${S.level}<i><b style="width:${Math.min(100,S.xp/n*100)}%"></b></i>`; }
renderLevel();
// ---------- what the notebook lists : the named recipes you know, every base pattern (style pieces, 9.2), bandages
function entryVisible(d){ const u=d.unlock||'level'; if(u==='never') return false; if(u==='level') return true;
  if(u==='first_pickup') return !!S.seenFabrics[d.fabric];
  if(u.startsWith('flag:')){ let o=S.st; for(const k of u.slice(5).split('.')) o=o&&o[k]; return !!o; } return false; }
function benchEntries(){ const L=[];
  for(const [id,d] of Object.entries(CLOTHES)) if(d.sewable!==false&&entryVisible(d)) L.push({kind:'named',id,d,slot:d.slot,lvl:d.unlock==='level'?PATTERNS[d.pattern].level:(d.level||0)});
  for(const [pid,P] of Object.entries(PATTERNS)) if(!P.sacred) L.push({kind:'style',pattern:pid,P,slot:P.slot,lvl:P.level});
  const so=s=>SLOTS.indexOf(s); L.sort((a,b)=>so(a.slot)-so(b.slot)||(a.kind==='named'?0:1)-(b.kind==='named'?0:1)||a.lvl-b.lvl);
  L.push({kind:'bandage',slot:'bandage'}); return L; }
// the town fabrics you could sew a style piece in (opened by level, 4.10)
function townFabrics(){ return Object.entries(FABRICS).filter(([k,f])=>f.family==='town').map(([k])=>k); }
const entryKey=e=>e.kind==='named'?e.id:e.kind==='style'?'style:'+e.pattern:'bandage';
function entryFab(e){ if(e.kind!=='style') return null; const k=entryKey(e); if(SEWUI.fab[k]) return SEWUI.fab[k];
  const ok=townFabrics().filter(f=>(FABRICS[f].level||1)<=S.level).sort((a,b)=>(S.mat[b]||0)-(S.mat[a]||0)); return SEWUI.fab[k]=ok[0]||'twill'; }
function entryDef(e){ return e.kind==='named'?e.d:e.kind==='style'?styleDef(`style:${e.pattern}:${entryFab(e)}`):null; }
function entryPieceId(e){ return e.kind==='named'?e.id:`style:${e.pattern}:${entryFab(e)}`; }
function entryLogo(e,d){ const k=entryKey(e); if(d.logo==='forced'||d.logo==='required') return true; if(d.logo==='none') return false; return !!SEWUI.logo[k]; }
// ---------- the fabrics a recipe takes from your bag : 'any' = any fabric (your pick for the hoodie pocket), 'leather' = the leather group (choice E5-3)
const sewable=k=>FABRICS[k]&&!FABRICS[k].material&&FABRICS[k].family!=='mineral'&&!FABRICS[k].mineral;
function resolveRecipe(rec,pick2){ const use={}, miss=[], left=k=>(S.mat[k]||0)-(use[k]||0);
  for(const [k,n] of Object.entries(rec)){ if(k==='any'||k==='leather') continue; use[k]=(use[k]||0)+n; const h=S.mat[k]||0; if(h<use[k]) miss.push(`${use[k]-h} more ${FABRICS[k]?FABRICS[k].n:k}`); }
  if(rec.leather){ const c=Object.keys(FABRICS).filter(k=>FABRICS[k].leather&&left(k)>=rec.leather).sort((a,b)=>left(b)-left(a))[0];
    if(c) use[c]=(use[c]||0)+rec.leather; else miss.push(`${rec.leather} leather (Leather, Imp hide…)`); }
  let second=null;
  if(rec.any){ const c=(pick2&&sewable(pick2)&&left(pick2)>=rec.any)?pick2:Object.keys(S.mat).filter(k=>sewable(k)&&left(k)>=rec.any).sort((a,b)=>left(b)-left(a))[0];
    if(c){ use[c]=(use[c]||0)+rec.any; second=c; } else miss.push(`${rec.any} more fabric (any)`); }
  return {use,miss,second}; }
// why you cannot sew it now ('' = you can)
function lockReason(e){ const M=benchMachine(); if(!M) return 'No machine. Set yours up in the cave.';
  if(e.kind==='bandage') return (S.bandages||0)>=BAL.bandage.max?`You carry ${BAL.bandage.max} already`:(S.mat.cotton||0)<1?'Bring 1 Linen':'';
  const d=entryDef(e); if(!d) return 'Pick a fabric';
  const lv=e.kind==='style'?Math.max(e.P.level,FABRICS[entryFab(e)].level||1):d.unlock==='level'?PATTERNS[d.pattern].level:(d.level||1);
  if(S.level<lv) return `Level ${lv}`;
  const r=defRarity(d); if(r>M.max_rarity&&!d.ignore_machine_rarity) return `Your ${M.name} can't take ${RARITY[r].n} fabric`;
  const R=resolveRecipe(d.recipe,SEWUI.fab2[entryKey(e)]); if(R.miss.length) return 'Bring '+R.miss.join(', ');
  return ''; }
// ---------- open / close (04e_cave.js calls openSew at the machine ; 10_combat.js and 14 still call closeSew and sew)
openSew=function(){ if(!benchMachine()){ msg('No machine. The Machine Stall in the Low sells one.',2.4); return; } SEWUI.open=true; UI.sewOpen=true; $('bench').classList.add('on'); renderBench(); };
closeSew=function(){ SEWUI.open=false; if(!SEWUI.game) UI.sewOpen=false; $('bench').classList.remove('on'); };
renderSew=function(){ if(SEWUI.open) renderBench(); };
sew=function(i){ if(!SEWUI.open) return; SEWUI.sel=clamp(i,0,SEWUI.list.length-1); renderBench(); };
// a small drawing of the pattern's cut line on its fabric, for the notebook
function patIcon(shape,fab,sz=34,lock=false){ const c=document.createElement('canvas'); c.width=c.height=sz; const g=c.getContext('2d');
  g.fillStyle=lock?'#4a4640':'#e8dcc0'; g.fillRect(0,0,sz,sz); const pts=CUT_SHAPES[shape]||CUT_SHAPES.cap;
  g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x*sz,y*sz):g.moveTo(x*sz,y*sz)); g.closePath();
  if(fab&&!lock){ g.fillStyle=hx(FABRICS[fab].c); g.fill(); } g.strokeStyle=lock?'#8a8478':'#2a2018'; g.lineWidth=1.2; g.stroke(); return c; }
function swatch(fab,sz,shape){ const c=document.createElement('canvas'); c.width=c.height=sz; c.className='sw'; const g=c.getContext('2d');
  g.fillStyle='#5a4028'; g.fillRect(0,0,sz,sz); drawFabric(g,sz*.06,sz*.06,sz*.88,sz*.88,fab);
  if(shape){ g.save(); g.setLineDash([7,5]); g.strokeStyle='rgba(255,255,255,.85)'; g.lineWidth=2; g.beginPath(); CUT_SHAPES[shape].forEach(([x,y],i)=>i?g.lineTo(x*sz,y*sz):g.moveTo(x*sz,y*sz)); g.closePath(); g.stroke(); g.restore(); }
  return c; }
const STAT_N={health:'Life',defense:'Defense',attack:'Attack',speed_pct:'Speed %',attack_speed_pct:'Attack speed %',crit:'Crit',lifesteal:'Lifesteal',poison_res:'Poison res.',cold_res:'Cold res.',damage_reduction:'Damage cut',damage_bonus:'Damage',style:'Style',health_pct:'Life %',defense_pct:'Defense %',attack_pct:'Attack %',all_pct:'All stats %'};
const fmtStat=(k,v)=>['crit','lifesteal','damage_reduction','damage_bonus'].includes(k)?Math.round(v*100)+' %':(Math.round(v*10)/10);
function renderBench(){ const B=$('bench'), M=benchMachine(), Sh=benchShears(); if(!B||!M) return; SEWUI.list=benchEntries(); SEWUI.sel=clamp(SEWUI.sel,0,SEWUI.list.length-1);
  const e=SEWUI.list[SEWUI.sel], why=lockReason(e), d=entryDef(e);
  B.innerHTML=`<div class="hd"><h2>THE BENCH</h2><small>${M.name} · quality up to ${Math.round(M.max_quality*100)} % · ${Sh.name} · Level ${S.level} (${S.xp} / ${xpNeed(S.level)} XP)</small></div>
    <div class="cols"><div class="nb"></div><div class="mid"></div><div class="rt"></div></div>
    <div class="bt"><button class="sw1" ${why?'disabled':''}>SEW <kbd>Enter</kbd></button><button class="qs" ${why||e.kind==='bandage'?'disabled':''}>QUICK SEW <kbd>Q</kbd></button></div>
    <div class="ft"><kbd>↑</kbd><kbd>↓</kbd> pattern · <kbd>←</kbd><kbd>→</kbd> fabric · <kbd>L</kbd> logo · <kbd>Esc</kbd> close</div>`;
  // the notebook (left)
  const nb=B.querySelector('.nb'); let lastSlot='';
  SEWUI.list.forEach((x,i)=>{ if(x.slot!==lastSlot){ lastSlot=x.slot; nb.insertAdjacentHTML('beforeend',`<div class="sl">${x.slot==='bandage'?'CARE':SLOT_NAME[x.slot].toUpperCase()}</div>`); }
    const xd=entryDef(x), r=lockReason(x), lock=!!r&&!/^Bring/.test(r)&&!/^You carry/.test(r);
    const it=document.createElement('div'); it.className='it'+(i===SEWUI.sel?' on':'')+(lock?' lock':'');
    const nm=x.kind==='bandage'?'Bandages ×3':x.kind==='style'?x.P.name+' <span style="opacity:.6">(any town fabric)</span>':x.d.name;
    const sub=x.kind==='bandage'?'1 Linen':r||(xd?RARITY[defRarity(xd)].n:'');
    it.appendChild(patIcon(x.kind==='bandage'?'strip':(PATTERNS[x.kind==='style'?x.pattern:x.d.pattern]||{}).shape,x.kind==='bandage'?'cotton':xd&&xd.fabric,30,lock));
    it.insertAdjacentHTML('beforeend',`<div><b style="color:${xd?RARITY[defRarity(xd)].c:'#e8dcc0'}">${nm}</b><i>${sub}</i></div>`);
    it.onclick=()=>{ SEWUI.sel=i; SFX.blip(); renderBench(); }; nb.appendChild(it); });
  const on=nb.querySelector('.it.on'); if(on) on.scrollIntoView({block:'nearest'});
  // the cloth (centre)
  const mid=B.querySelector('.mid'), rt=B.querySelector('.rt');
  if(e.kind==='bandage'){ mid.appendChild(swatch('cotton',220,'strip')); mid.insertAdjacentHTML('beforeend',`<div class="nm">Bandages ×3</div><div class="need">Linen ×1 (you have ${S.mat.cotton||0}) · you carry ${S.bandages||0} / ${BAL.bandage.max}</div>${why?`<div class="why">${why}</div>`:''}`);
    rt.innerHTML=`<h4>CARE</h4><div class="sp">Linen torn into strips (10.6). H : ${BAL.bandage.heal} Life in ${BAL.bandage.heal_s} s.</div>`; wireBench(e); return; }
  const fab=d.fabric, shape=(PATTERNS[d.pattern]||{}).shape, R=resolveRecipe(d.recipe,SEWUI.fab2[entryKey(e)]), r=defRarity(d), logo=entryLogo(e,d);
  mid.appendChild(swatch(fab,230,shape));
  mid.insertAdjacentHTML('beforeend',`<div class="rr" style="color:${RARITY[r].c}">${RARITY[r].n.toUpperCase()} · ${SLOT_NAME[d.slot]}</div><div class="nm">${d.name}</div>`);
  if(e.kind==='style'){ const pk=document.createElement('div'); pk.className='pick';
    for(const f of townFabrics()){ const s=document.createElement('span'), lv=FABRICS[f].level||1; s.textContent=`${FABRICS[f].n} ${S.mat[f]||0}`; s.title=lv>S.level?'Level '+lv:'';
      s.className=(f===fab?'on':'')+((S.mat[f]||0)<e.P.fabrics||lv>S.level?' no':''); s.style.color=RARITY[FABRICS[f].r].c; s.onclick=()=>{ SEWUI.fab[entryKey(e)]=f; renderBench(); }; pk.appendChild(s); }
    mid.appendChild(pk); }
  if(d.recipe.any){ const pk=document.createElement('div'); pk.className='pick'; pk.insertAdjacentHTML('beforeend','<span style="border:none;cursor:default">Pocket :</span>');
    for(const f of Object.keys(S.mat).filter(k=>sewable(k)&&S.mat[k]>0)){ const s=document.createElement('span'); s.textContent=FABRICS[f].n; s.className=f===R.second?'on':''; s.onclick=()=>{ SEWUI.fab2[entryKey(e)]=f; renderBench(); }; pk.appendChild(s); }
    mid.appendChild(pk); }
  mid.insertAdjacentHTML('beforeend',`<div class="need">${Object.entries(d.recipe).map(([k,n])=>`${k==='any'?'Any fabric':k==='leather'?'Leather (any kind)':FABRICS[k].n} ×${n}${k!=='any'&&k!=='leather'?` <span style="opacity:.6">(you have ${S.mat[k]||0})</span>`:''}`).join(' · ')}</div>`);
  mid.insertAdjacentHTML('beforeend',`<div class="pick"><span class="${logo?'on':''}" id="lgo">${d.logo==='forced'||d.logo==='required'?'SDF logo (always)':d.logo==='none'?'No logo':logo?'SDF logo ✓':'Plain, no logo'}</span></div>`);
  if(why) mid.insertAdjacentHTML('beforeend',`<div class="why">${why}</div>`);
  // what it will give (right) : a range from 80 % to the machine's cap
  const tmp={id:entryPieceId(e),logo,r,q:1,fab:[fab]}, lo=pieceStats(tmp,SEWQ.q_min), hi=pieceStats(tmp,M.max_quality);
  const rows=Object.keys(hi).map(k=>{ const a=fmtStat(k,lo[k]), b=fmtStat(k,hi[k]); return `<tr><td>${STAT_N[k]||k}</td><td>${a===b?a:a+' – '+b}</td></tr>`; }).join('');
  const sets=setsOf(d).map(s=>`<span style="color:${SETS[s].color}">■</span> ${SETS[s].name} (${SETS[s].need} pieces)`).join('<br>');
  const v0=Math.round(SEWQ.value_base_by_rarity[r]), vl=Math.round(v0*SEWQ.logo_value_mult);
  rt.innerHTML=`<h4>THE PIECE</h4><table>${rows||'<tr><td class="dim">No stats</td><td></td></tr>'}</table>
    ${d.special?`<h4>SPECIAL</h4><div class="sp">${d.special.text}</div>`:''}${sets?`<h4>SET</h4><div class="sp">${sets}</div>`:''}
    ${d.gift_for?`<h4>A GIFT</h4><div class="sp">For ${d.gift_for}. Kept, never worn.${d.desc?' '+d.desc:''}</div>`:''}
    <h4>VALUE AT 100 %</h4><table><tr><td>Plain</td><td>${v0} $</td></tr><tr><td>With the logo</td><td>${vl} $</td></tr></table>
    <h4>NUMBER</h4><div class="sp">It will be SDF N°${String(PIECE_NO+1).padStart(3,'0')}.</div>
    <h4>XP</h4><div class="sp">${sewXP({r,q:SEWQ.q_min})} – ${sewXP({r,q:M.max_quality})} XP</div>`;
  const lg=B.querySelector('#lgo'); if(lg) lg.onclick=()=>toggleLogo();
  wireBench(e); }
function wireBench(e){ const B=$('bench'); B.querySelector('.sw1').onclick=()=>startSew(false); B.querySelector('.qs').onclick=()=>startSew(true); }
function toggleLogo(){ const e=SEWUI.list[SEWUI.sel], d=entryDef(e); if(!d||d.logo!=='optional'){ SFX.blip(); return; } const k=entryKey(e); SEWUI.logo[k]=!SEWUI.logo[k]; SFX.sew(); renderBench(); }
function cycleFab(dir){ const e=SEWUI.list[SEWUI.sel]; if(e.kind!=='style') return; const L=townFabrics(), i=L.indexOf(entryFab(e)); SEWUI.fab[entryKey(e)]=L[(i+dir+L.length)%L.length]; SFX.blip(); renderBench(); }
function benchKey(code){ if(code==='Escape'||code==='KeyE'){ closeSew(); return; }
  if(code==='ArrowDown'||code==='KeyS'){ SEWUI.sel=Math.min(SEWUI.list.length-1,SEWUI.sel+1); renderBench(); }
  else if(code==='ArrowUp'||code==='KeyW'){ SEWUI.sel=Math.max(0,SEWUI.sel-1); renderBench(); }
  else if(code==='ArrowLeft'||code==='KeyA') cycleFab(-1); else if(code==='ArrowRight'||code==='KeyD') cycleFab(1);
  else if(code==='Enter'||code==='Space') startSew(false); else if(code==='KeyQ') startSew(true); else if(code==='KeyL') toggleLogo(); }
// ---------- sewing it
function bandageRecipe(){ return RECIPES.find(r=>r.id==='bandage'); }
function startSew(quick){ const e=SEWUI.list[SEWUI.sel], why=lockReason(e); if(why){ SFX.blip(); msg(why,1.8); return; }
  if(e.kind==='bandage'){ sewBandages(bandageRecipe()); renderBench(); return; }
  const d=entryDef(e), plan={id:entryPieceId(e),d,logo:entryLogo(e,d),pick2:SEWUI.fab2[entryKey(e)],logoFree:d.logo==='optional'};
  if(quick){ finishSew(plan,null); return; }
  $('bench').classList.remove('on'); SEWUI.open=false; startMini(plan); }
// quality (11.4) : the three scores, or Quick Sew. The machine caps it
function sewQuality(scores){ const M=benchMachine(), w=MINI.weights; let q=scores?SEWQ.q_min+SEWQ.q_span*(w[0]*scores.cut+w[1]*scores.stitch+w[2]*scores.finish)/100:SEWQ.quick_sew_q;
  q=Math.round(q*1000)/1000; return {raw:q,q:Math.min(q,M.max_quality),capped:q>M.max_quality}; }
function finishSew(plan,scores){ const d=plan.d, R=resolveRecipe(d.recipe,plan.pick2); if(R.miss.length){ SFX.blip(); msg('Bring '+R.miss.join(', '),2); return null; }
  for(const [k,n] of Object.entries(R.use)) S.mat[k]-=n;
  const Q=sewQuality(scores), fab=[d.fabric,R.second||d.fabric];
  const p=makePiece(plan.id,{q:Q.q,logo:plan.logo,fab}); S.pieces.push(p);
  const xp=sewXP(p); gainXP(xp); SFX.loot(); if(p.r>=2) SFX.mythic();
  toast(p.r,`<span class="no">${pieceNo(p)}</span>${p.name}`,`Quality ${Math.round(p.q*100)} %${Q.capped?' (your '+benchMachine().name+' caps it)':''} · +${xp} XP`);
  renderInv(); renderGoals(); if(typeof autosave==='function') autosave();
  if(!scores&&SEWUI.open) renderBench();
  return {p,Q,xp}; }
// ======================================================================= the mini-game (11.4) : Cut, Stitch, Finish
const GAMEEL=()=>$('sewgame');
function startMini(plan){ const el=GAMEEL(), cv=el.querySelector('canvas'); el.classList.add('on'); el.querySelector('.card').classList.remove('on');
  UI.sewOpen=true; const d=plan.d, P=PATTERNS[d.pattern]||PATTERNS.beanie;
  const G=SEWUI.game={plan,phase:'intro',t:0,scores:{cut:0,stitch:0,finish:0},cv,g:cv.getContext('2d'),fab:d.fabric,shape:CUT_SHAPES[P.shape]||CUT_SHAPES.cap,ncorners:clamp(P.corners||4,3,5),
    mx:0,my:0,down:false,clicks:[],sparks:[],logoFree:plan.logoFree,logo:plan.logo,last:performance.now()};
  const fc=document.createElement('canvas'); fc.width=fc.height=512; drawFabric(fc.getContext('2d'),0,0,512,512,G.fab); G.cloth=fc;
  sizeGame(); cv.onmousemove=ev=>{ G.mx=ev.clientX; G.my=ev.clientY; }; cv.onmousedown=ev=>{ G.mx=ev.clientX; G.my=ev.clientY; G.down=true; G.clicks.push(1); initAudio(); }; cv.onmouseup=()=>{ G.down=false; };
  addEventListener('resize',sizeGame); SFX.sew(); requestAnimationFrame(miniFrame); }
function sizeGame(){ const G=SEWUI.game; if(!G) return; const W=G.cv.width=innerWidth, H=G.cv.height=innerHeight, side=Math.min(W,H)*.66;
  G.W=W; G.H=H; G.side=side; G.x0=(W-side)/2; G.y0=(H-side)/2+H*.02;
  // the cut line, resampled to 120 even points (closed)
  const raw=G.shape.map(([x,y])=>[G.x0+x*side,G.y0+y*side]); let L=0; const seg=[]; for(let i=1;i<raw.length;i++){ const l=Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]); seg.push(l); L+=l; }
  const N=120, pts=[]; for(let k=0;k<N;k++){ let s=k/N*L, i=0; while(i<seg.length-1&&s>seg[i]){ s-=seg[i]; i++; } const a=raw[i], b=raw[i+1], f=seg[i]?s/seg[i]:0; pts.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]); }
  const reached=G.pts&&G.pts.length===N?G.reached:new Array(N).fill(false), dots=G.dots||new Array(N).fill(null);
  G.pts=pts; G.len=L; G.reached=reached; G.dots=dots; G.tol=benchShears().tolerance_px*MINI.tolerance_scale*H/MINI.ref_height_px;
  if(G.sx==null){ G.sx=pts[0][0]; G.sy=pts[0][1]; G.ang=Math.atan2(pts[1][1]-pts[0][1],pts[1][0]-pts[0][0]); } }
function endMini(){ const G=SEWUI.game; if(!G) return; removeEventListener('resize',sizeGame); SEWUI.game=null; GAMEEL().classList.remove('on'); UI.sewOpen=false; }
function miniKey(code){ const G=SEWUI.game; if(!G) return;
  if(G.phase==='result'){ if(code==='KeyW'&&G.res&&G.res.p) wearFromCard(); else if(code==='Enter'||code==='Escape'||code==='KeyE'||code==='Space'){ endMini(); openSew(); } return; }
  if(code==='Escape'){ if(G.phase==='intro'){ endMini(); openSew(); msg('Nothing cut. Your fabric is still in the bag.',2); } else miniDone(); return; }   // after the intro, Esc ends the run : the phases left score 0 (choice E5-11)
  if(G.phase==='stitch'&&(code==='KeyE'||code==='Enter')) G.clicks.push(1);
  if(G.phase==='finish'){ if(G.choose){ if(code==='KeyL'){ G.logo=true; G.choose=false; G.tt=0; } if(code==='KeyH'){ G.logo=false; G.choose=false; G.tt=0; } } else if(code==='Space'||code==='Enter'||code==='KeyE') G.clicks.push(1); } }
function miniFrame(now){ const G=SEWUI.game; if(!G) return; const dt=Math.min(.05,(now-G.last)/1000); G.last=now; G.t+=dt;
  if(G.phase==='intro'){ if(G.t>=MINI.intro_s){ G.phase='cut'; G.t=0; G.clicks.length=0; } }
  else if(G.phase==='cut') cutTick(G,dt); else if(G.phase==='stitch') stitchTick(G,dt); else if(G.phase==='finish') finishTick(G,dt);
  drawMini(G); if(SEWUI.game===G) requestAnimationFrame(miniFrame); }
// ---- Cut : hold the mouse, the scissors go forward on their own, the mouse steers. Score = % of the line cut within the scissors' tolerance
function cutTick(G,dt){ const sp=G.len/MINI.cut_s;
  if(G.down){ const want=Math.atan2(G.my-G.sy,G.mx-G.sx); let da=((want-G.ang+Math.PI*3)%(Math.PI*2))-Math.PI; da=clamp(da,-MINI.turn_rate*dt,MINI.turn_rate*dt); G.ang+=da;
    G.sx+=Math.cos(G.ang)*sp*dt; G.sy+=Math.sin(G.ang)*sp*dt; (G.trail=G.trail||[]).push([G.sx,G.sy]); G.cutT=(G.cutT||0)+dt;
    if(Math.random()<dt*14) G.sparks.push({x:G.sx,y:G.sy,vx:RS(-60,60),vy:RS(-90,-20),t:0,c:hx(FABRICS[G.fab].c)}); }
  for(let i=0;i<G.pts.length;i++) if(!G.reached[i]&&Math.hypot(G.pts[i][0]-G.sx,G.pts[i][1]-G.sy)<=G.tol) G.reached[i]=true;
  const n=G.reached.filter(Boolean).length;
  if(n>=G.pts.length-1||(G.cutT||0)>=MINI.cut_s*1.25||G.t>=MINI.cut_s*2.2){ G.scores.cut=Math.min(100,100*n/G.pts.length*(1+benchShears().cut_bonus)); G.phase='stitch'; G.t=0; G.clicks.length=0;
    G.v=0; G.green=0; G.ph=Math.random()*6.28; G.ph2=Math.random()*6.28; G.rot=0; G.rotT=0; G.sewPh=0;
    const n2=G.ncorners; G.corners=[]; for(let k=0;k<n2;k++) G.corners.push({t:1.6+(k+.5)*(MINI.stitch_s-2.6)/n2+RS(-.4,.4),done:false,miss:false}); SFX.good(); } }
// ---- Stitch : Space is the pedal ; keep the needle's speed in the green. Click (or E) at each corner to turn the fabric
function stitchTick(G,dt){ const M=MINI; G.v=clamp(G.v+(K('Space')?M.pedal_accel:-M.pedal_decel)*dt,0,1);
  const c=clamp(.5+M.green_amp*Math.sin(G.t*M.green_speed*6.283+G.ph)+.08*Math.sin(G.t*M.green_speed*10.7+G.ph2),M.green_width/2,1-M.green_width/2); G.gc=c;
  const inG=Math.abs(G.v-c)<=M.green_width/2; if(inG) G.green+=dt;
  G.sewPh+=G.v*22*dt; if(G.sewPh>=1){ G.sewPh-=1; SFX.sew(); }
  const k=Math.min(G.pts.length-1,Math.floor(G.t/M.stitch_s*G.pts.length)); for(let i=0;i<=k;i++) if(G.dots[i]==null) G.dots[i]=inG;
  for(const cn of G.corners) if(!cn.done&&!cn.miss&&G.t>cn.t+M.corner_window_s){ cn.miss=true; SFX.blip(); }
  while(G.clicks.length){ G.clicks.pop(); const cn=G.corners.find(x=>!x.done&&!x.miss&&Math.abs(G.t-x.t)<=M.corner_window_s); if(cn){ cn.done=true; G.rot+=Math.PI/2; SFX.good(); } }
  G.rotT+=(G.rot-G.rotT)*Math.min(1,dt*10);
  if(G.t>=M.stitch_s){ const miss=G.corners.filter(x=>!x.done).length; G.scores.stitch=clamp(100*G.green/M.stitch_s-M.corner_penalty*miss,0,100);
    G.phase='finish'; G.t=0; G.clicks.length=0; G.tries=[]; G.tt=0; G.choose=G.logoFree; G.flash=null; G.rot=G.rotT=0; } }
// ---- Finish : logo or plain hem ; a ring closes, click when it sits on the circle. 3 tries : perfect 100, good 70, miss 30
function finishTick(G,dt){ const M=MINI; if(G.choose){ G.clicks.length=0; return; }
  G.tt+=dt; if(G.flash) G.flash.t-=dt;
  const R=G.side*.13, frac=(G.tt%M.ring_period_s)/M.ring_period_s, r=R*(2.3-1.9*frac); G.ring=r; G.R=R;
  const score=s=>{ G.tries.push(s); G.flash={s,t:.5}; s>=100?SFX.good():s>=70?SFX.sew():SFX.blip(); G.tt=0; };
  if(G.clicks.length){ G.clicks.length=0; const err=Math.abs(r-R)/R; score(err<=M.perfect_tol?M.finish_scores[0]:err<=M.good_tol?M.finish_scores[1]:M.finish_scores[2]); }
  else if(G.tt>=M.ring_period_s) score(M.finish_scores[2]);
  if(G.tries.length>=M.finish_tries&&(!G.flash||G.flash.t<=0)){ G.scores.finish=G.tries.reduce((a,b)=>a+b,0)/G.tries.length; miniDone(); } }
function miniDone(){ const G=SEWUI.game; G.plan.logo=G.logo; const res=finishSew(G.plan,G.scores); G.phase='result'; G.res=res; showCard(G); }
function showCard(G){ const c=GAMEEL().querySelector('.card'), r=G.res; c.classList.add('on');
  if(!r){ c.innerHTML='<h3>The fabric ran short</h3><div class="bt"><button>BACK <kbd>Enter</kbd></button></div>'; c.querySelector('button').onclick=()=>{ endMini(); openSew(); }; return; }
  const p=r.p, st=pieceStats(p), d=pieceDef(p.id), M=benchMachine(), sc=G.scores;
  c.innerHTML=`<div class="rr" style="font:700 11px Cinzel,serif;letter-spacing:.3em;color:${RARITY[p.r].c}">${RARITY[p.r].n.toUpperCase()}</div><h3 style="color:${RARITY[p.r].c}">${p.name}</h3>
    <div style="font:700 13px Cinzel,serif;letter-spacing:.2em;opacity:.8">${pieceNo(p)}${p.logo?' · SDF logo':''}</div>
    <table><tr><td>Cut</td><td>${Math.round(sc.cut)}</td></tr><tr><td>Stitch</td><td>${Math.round(sc.stitch)}</td></tr><tr><td>Finish</td><td>${Math.round(sc.finish)}</td></tr></table>
    <div>Quality</div><div class="q">${Math.round(p.q*100)} %</div>${r.Q.capped?`<div style="font-style:italic;opacity:.8">(${Math.round(r.Q.raw*100)} %, capped by your ${M.name} at ${Math.round(M.max_quality*100)} %)</div>`:''}
    <table>${Object.entries(st).map(([k,v])=>`<tr><td>${STAT_N[k]||k}</td><td style="color:var(--gold)">${fmtStat(k,v)}</td></tr>`).join('')}</table>
    <div style="opacity:.8">+${r.xp} XP · worth ${pieceValue(p)} $</div>
    <div class="bt">${d.wearable!==false?'<button class="w">WEAR IT <kbd>W</kbd></button>':''}<button class="b">BACK TO THE BENCH <kbd>Enter</kbd></button></div>`;
  const w=c.querySelector('.w'); if(w) w.onclick=wearFromCard; c.querySelector('.b').onclick=()=>{ endMini(); openSew(); }; SFX.fanfare&&p.q>=1.1&&SFX.mythic(); }
function wearFromCard(){ const G=SEWUI.game, p=G&&G.res&&G.res.p; endMini(); if(p&&wear(p)) toast(p.r,p.name,'You wear it.'); }
// ---- drawing : the table seen from above, the cloth, the line, the gauges
function drawMini(G){ const g=G.g, W=G.W, H=G.H, sd=G.side, cx=G.x0+sd/2, cy=G.y0+sd/2;
  g.fillStyle='#3a2a1a'; g.fillRect(0,0,W,H); g.globalAlpha=.08; for(let y=0;y<H;y+=9){ g.fillStyle=y%18?'#000':'#fff'; g.fillRect(0,y,W,3); } g.globalAlpha=1;
  const vg=g.createRadialGradient(cx,cy,sd*.3,cx,cy,Math.max(W,H)*.7); vg.addColorStop(0,'rgba(255,200,120,.12)'); vg.addColorStop(1,'rgba(0,0,0,.7)'); g.fillStyle=vg; g.fillRect(0,0,W,H);
  g.save(); g.translate(cx,cy); g.rotate(G.phase==='stitch'?G.rotT:0); g.translate(-cx,-cy);
  g.shadowColor='rgba(0,0,0,.6)'; g.shadowBlur=24; g.drawImage(G.cloth,G.x0,G.y0,sd,sd); g.shadowBlur=0;
  // the pattern's line in white dashes
  g.setLineDash([10,7]); g.lineWidth=2.5; g.strokeStyle='rgba(255,255,255,.85)'; g.beginPath(); G.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.stroke(); g.setLineDash([]);
  if(G.phase==='cut'||G.phase==='intro'){ g.strokeStyle='rgba(20,12,8,.9)'; g.lineWidth=3; g.beginPath(); (G.trail||[]).forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.stroke();
    g.fillStyle='rgba(120,255,140,.5)'; G.pts.forEach((p,i)=>{ if(G.reached[i]){ g.beginPath(); g.arc(p[0],p[1],2.5,0,6.283); g.fill(); } });
    g.save(); g.translate(G.sx,G.sy); g.rotate(G.ang); g.font='34px serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#e8e8f0'; g.fillText('✂',0,0); g.restore();
    g.strokeStyle='rgba(255,255,255,.25)'; g.beginPath(); g.arc(G.sx,G.sy,G.tol,0,6.283); g.stroke(); }
  if(G.phase==='stitch'||G.phase==='finish'||G.phase==='result'){ G.pts.forEach((p,i)=>{ if(G.dots[i]==null) return; g.fillStyle=G.dots[i]?'#f0e6c8':'#c0503a'; g.fillRect(p[0]-3,p[1]-1.2,6,2.4); }); }
  if(G.phase==='finish'||G.phase==='result'){ if(G.logo) drawSDF(g,cx,cy,sd*.16,'rgba(240,230,210,.92)',1.6); else { g.setLineDash([5,4]); g.strokeStyle='rgba(240,230,210,.8)'; g.lineWidth=2; g.strokeRect(cx-sd*.14,cy-sd*.08,sd*.28,sd*.16); g.setLineDash([]); }
    if(G.phase==='finish'&&!G.choose){ g.lineWidth=3; g.strokeStyle='#e8c070'; g.beginPath(); g.arc(cx,cy,G.R,0,6.283); g.stroke(); g.strokeStyle='rgba(255,255,255,.9)'; g.lineWidth=2; g.beginPath(); g.arc(cx,cy,G.ring,0,6.283); g.stroke(); } }
  g.restore();
  for(let i=G.sparks.length-1;i>=0;i--){ const s=G.sparks[i]; s.t+=1/60; s.x+=s.vx/60; s.y+=s.vy/60; s.vy+=200/60; if(s.t>.8){ G.sparks.splice(i,1); continue; } g.strokeStyle=s.c; g.globalAlpha=1-s.t/.8; g.beginPath(); g.moveTo(s.x,s.y); g.lineTo(s.x+s.vx*.04,s.y+s.vy*.04); g.stroke(); } g.globalAlpha=1;
  // the words and gauges
  const title=(t,sub)=>{ g.textAlign='center'; g.fillStyle='#e8c070'; g.font='900 30px Cinzel,serif'; g.fillText(t,W/2,54); g.fillStyle='rgba(239,233,223,.8)'; g.font='italic 17px Spectral,serif'; g.fillText(sub,W/2,82); };
  const bar=(f,col)=>{ g.fillStyle='rgba(0,0,0,.5)'; g.fillRect(W/2-160,96,320,6); g.fillStyle=col; g.fillRect(W/2-160,96,320*clamp(f,0,1),6); };
  if(G.phase==='intro'){ title('CUT','Hold the mouse button : the scissors go on their own. Steer with the mouse. Esc : put the fabric back.'); }
  else if(G.phase==='cut'){ title('CUT','Hold the button and steer along the dashes.'); bar((G.cutT||0)/(MINI.cut_s*1.25),'#e8c070'); }
  else if(G.phase==='stitch'){ title('STITCH','Space is the pedal : keep the needle in the green. Click (or E) at each corner.'); bar(G.t/MINI.stitch_s,'#e8c070');
    const gx=W-90, gy=H*.2, gh=H*.6; g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(gx,gy,26,gh); g.fillStyle='rgba(90,200,110,.75)'; g.fillRect(gx,gy+gh*(1-G.gc-MINI.green_width/2),26,gh*MINI.green_width);
    g.fillStyle='#fff'; g.fillRect(gx-6,gy+gh*(1-G.v)-2,38,4); g.font='700 11px Cinzel,serif'; g.fillStyle='#e8c070'; g.fillText('SPEED',gx+13,gy-10);
    const tx=W/2-240, ty=H-70; g.fillStyle='rgba(0,0,0,.5)'; g.fillRect(tx,ty,480,8); const nx=tx+240; g.fillStyle='#fff'; g.fillRect(nx-1,ty-14,2,36);
    for(const cn of G.corners){ const x=nx+(cn.t-G.t)*80; if(x<tx||x>tx+480) continue; g.fillStyle=cn.done?'#7aff8a':cn.miss?'#ff6a4a':'#e8c070'; g.font='22px serif'; g.fillText('⟳',x,ty+2); } }
  else if(G.phase==='finish'){ if(G.choose) title('FINISH','L : stitch the SDF logo (+20 % value) · H : a plain hem');
    else { title('FINISH',`Click (or Space) when the ring sits on the gold circle. Try ${Math.min(MINI.finish_tries,G.tries.length+1)} of ${MINI.finish_tries}.`);
      if(G.flash&&G.flash.t>0){ g.font='900 34px Cinzel,serif'; g.fillStyle=G.flash.s>=100?'#7aff8a':G.flash.s>=70?'#e8c070':'#ff6a4a'; g.fillText(G.flash.s>=100?'PERFECT':G.flash.s>=70?'GOOD':'MISS',W/2,H-60); } } }
  if(G.phase!=='intro'&&G.phase!=='result'){ g.textAlign='left'; g.font='600 14px Cinzel,serif'; g.fillStyle='rgba(239,233,223,.8)';
    g.fillText(`Cut ${G.phase==='cut'?'…':Math.round(G.scores.cut)}   Stitch ${G.phase==='stitch'||G.phase==='cut'?'…':Math.round(G.scores.stitch)}`,24,H-24); } }
// ---------- keys : the bench and the mini-game take every key while they are open (no punch, no roll behind them)
{ const _ok=onKey; onKey=function(code,e){ if(SEWUI.game){ miniKey(code); return; } if(SEWUI.open){ benchKey(code); return; } return _ok(code,e); }; }
// ---------- test hook : __sdf.sewSim({cut,stitch,finish}) sews the selected bench entry without the game ; __sdf.machine('master')
sdfHook(T=>{
  T.sewSim=(sc={cut:50,stitch:50,finish:50},id)=>{ if(id){ const i=benchEntries().findIndex(e=>entryPieceId(e)===id); if(i<0) return 'not on the bench : '+id; SEWUI.sel=i; } SEWUI.list=benchEntries(); const e=SEWUI.list[SEWUI.sel], why=lockReason(e); if(why) return why; const d=entryDef(e);
    const r=finishSew({id:entryPieceId(e),d,logo:entryLogo(e,d),pick2:SEWUI.fab2[entryKey(e)]},sc); return r&&{id:r.p.id,q:r.p.q,xp:r.xp}; };
  T.machine=k=>{ S.st.machine='placed'; S.sew.machine=k; return MACHINES[k]; }; T.sewQ=sewQuality; });

// ----- 16c_inventory.js
// ===================== 16c INVENTORY : the inventory screen (16.9). Step 5 of the build order. I opens and closes it.
// Left : the 7 slots (click one to take it off). Middle : the bag (click a piece to wear it). Right : the piece you point at,
// your totals, the sets and the weapon you hold. Takes the place of the small stats panel of step 2 (renderStats, toggleStats).
const INVUI={open:false,hover:null};
{ const st=document.createElement('style'); st.textContent=`
#invs{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1060px,96vw);height:min(620px,92vh);display:none;pointer-events:auto;z-index:20;padding:16px 18px;box-sizing:border-box;
  background:linear-gradient(rgba(20,14,10,.9),rgba(12,9,20,.92));font:14px Spectral,Georgia,serif;color:var(--cream)}
#invs.on{display:flex;flex-direction:column}#invs h2{margin:0;font:900 20px Cinzel,serif;letter-spacing:.3em;color:var(--gold)}
#invs .hd{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px dashed var(--line);padding-bottom:8px;margin-bottom:10px}#invs .hd small{font:600 12px Cinzel,serif;letter-spacing:.08em;opacity:.75}
#invs .cols{display:grid;grid-template-columns:230px 1fr 290px;gap:14px;flex:1;min-height:0}
#invs h4{margin:8px 0 5px;font:700 11px Cinzel,serif;letter-spacing:.25em;color:var(--gold)}
#invs .slot,#invs .pc{position:relative;display:flex;gap:8px;align-items:center;padding:4px 6px;margin-bottom:4px;cursor:pointer;border:1px solid rgba(255,255,255,.08);background:rgba(232,220,192,.05)}
#invs .slot:hover,#invs .pc:hover{background:rgba(216,180,106,.14)}#invs .slot canvas,#invs .pc canvas{flex:none;border:2px solid #555}
#invs .slot b,#invs .pc b{font:600 12px Cinzel,serif;display:block}#invs .slot i,#invs .pc i{font-size:11px;opacity:.65;display:block}
#invs .slot.empty{cursor:default;opacity:.5}#invs .corner{position:absolute;right:0;top:0;width:0;height:0;border-style:solid;border-width:0 12px 12px 0}
#invs .bag{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:4px;align-content:start}
#invs .pc.gift{cursor:default}#invs .pc.gift i{color:#e8c070;opacity:.9}
#invs .rt{border-left:1px dashed var(--line);padding-left:12px;overflow:auto}#invs table{width:100%;border-collapse:collapse;font-size:13px}#invs td{padding:1px 0}#invs td:last-child{text-align:right;color:var(--gold)}
#invs .tip{min-height:120px;border:1px solid var(--line);padding:6px 8px;background:rgba(0,0,0,.25);font-size:13px}#invs .tip .nm{font:700 14px Cinzel,serif}#invs .tip .sp{font-style:italic}
#invs .set{font-size:12px}#invs .set.on{color:#9be08a}#invs .wp{padding:2px 6px;cursor:pointer;font:600 12px Cinzel,serif;border-left:3px solid transparent}#invs .wp.on{border-left-color:var(--gold);background:rgba(216,180,106,.14)}
#invs .ft{margin-top:6px;text-align:center;font:11px Cinzel,serif;letter-spacing:.15em;opacity:.55}`;
  document.head.appendChild(st); const b=document.createElement('div'); b.id='invs'; b.className='panel'; document.body.appendChild(b); }
// the piece's little picture : its pattern's cut shape in its fabric, framed in its rarity colour
function pieceIcon(p,sz=34){ const d=pieceDef(p.id)||{}, P=PATTERNS[d.pattern]||{}, c=patIcon(P.shape||'cap',p.fab&&p.fab[0]||d.fabric,sz); c.style.borderColor=RARITY[p.r||0].c; return c; }
function setCorner(p){ const d=pieceDef(p.id); const s=d&&setsOf(d)[0]||(p.logo?'sdf':null); return s&&SETS[s]?`<span class="corner" style="border-color:transparent ${SETS[s].color} transparent transparent"></span>`:''; }
function pieceTip(p){ if(!p) return '<i style="opacity:.6">Point at a piece to see it.</i>'; const d=pieceDef(p.id)||{}, R=RARITY[p.r||0];
  const st=Object.entries(pieceStats(p)).map(([k,v])=>`<tr><td>${STAT_N[k]||k}</td><td>${v>0?'+':''}${fmtStat(k,v)}</td></tr>`).join('');
  const sets=setsOf(d).map(s=>SETS[s]&&SETS[s].name).filter(Boolean); if(p.logo) sets.push(SETS.sdf.name);
  return `<div class="nm" style="color:${R.c}">${p.name}</div><div style="font-size:12px">${pieceNo(p)?pieceNo(p)+' · ':''}${R.n} · quality ${Math.round((p.q||1)*100)} %${p.logo?' · SDF logo':''}</div>
    <table>${st}</table>${d.special?`<div class="sp">${d.special.text||d.special.id}</div>`:''}${sets.length?`<div style="font-size:12px">Set : ${sets.join(', ')}</div>`:''}
    <div style="font-size:12px;opacity:.8">Worth ${pieceValue(p)} $${d.gift_for?' · a gift, keep it for '+(d.gift_for||'its owner'):''}</div>`; }
const isGift=p=>{ const d=pieceDef(p.id); return !d||d.wearable===false||p.given; };
renderStats=function(){ const e=$('invs'); if(!e||!INVUI.open) return; const s=heroStats(), W=S.worn, bag=S.pieces.filter(p=>!Object.values(W).includes(p)&&!p.given);
  e.innerHTML=`<div class="hd"><h2>INVENTORY</h2><small>Level ${S.level} · ${S.money??0} $ · ${S.bandages||0} bandages</small></div><div class="cols">
    <div class="sl"><h4>WORN</h4></div><div><h4>THE BAG · ${bag.length} PIECES</h4><div class="bag"></div></div><div class="rt"><h4>PIECE</h4><div class="tip"></div><h4>YOU</h4><table class="tot"></table><h4>SETS</h4><div class="sets"></div><h4>WEAPON</h4><div class="wps"></div></div></div>
    <div class="ft">CLICK A PIECE TO WEAR IT · CLICK A SLOT TO TAKE IT OFF · I OR ESC TO CLOSE</div>`;
  const tip=e.querySelector('.tip'), show=p=>{ INVUI.hover=p; tip.innerHTML=pieceTip(p); };
  const row=(p,cls,sub)=>{ const it=document.createElement('div'); it.className=cls; it.appendChild(pieceIcon(p)); const t=document.createElement('div'); t.innerHTML=`<b style="color:${RARITY[p.r||0].c}">${p.name}</b><i>${sub}</i>${setCorner(p)}`; it.appendChild(t);
    it.onmouseenter=()=>show(p); return it; };
  const sl=e.querySelector('.sl'); for(const k of SLOTS){ const p=W[k];
    if(!p){ const it=document.createElement('div'); it.className='slot empty'; it.innerHTML=`<div><b>${SLOT_NAME[k]}</b><i>nothing</i></div>`; sl.appendChild(it); continue; }
    const it=row(p,'slot',SLOT_NAME[k]+' · '+Math.round((p.q||1)*100)+' %'); it.onclick=()=>{ unwear(k); SFX.blip(); }; sl.appendChild(it); }
  const bg=e.querySelector('.bag'); bag.forEach(p=>{ const d=pieceDef(p.id)||{}, gift=isGift(p);
    const it=row(p,'pc'+(gift?' gift':''),gift?'a gift : keep it':(SLOT_NAME[d.slot]||'')+' · '+Math.round((p.q||1)*100)+' %');
    if(!gift) it.onclick=()=>{ if(wear(p)) SFX.sew(); }; bg.appendChild(it); });
  if(!bag.length) bg.innerHTML='<i style="opacity:.6">Nothing in the bag. Sew at your machine.</i>';
  show(INVUI.hover&&S.pieces.includes(INVUI.hover)?INVUI.hover:null);
  const T=[['Life',s.health],['Defense',s.defense],['Attack',s.attack],['Speed',Math.round(s.speed_pct)+' %'],['Attack speed',s.attack_speed.toFixed(2)+' /s'],['Crit',Math.round(s.crit*100)+' %'],
    ['Lifesteal',Math.round(s.lifesteal*100)+' %'],['Damage cut',Math.round(s.damage_reduction*100)+' %'],['Poison res.',s.poison_res],['Cold res.',s.cold_res],['Style',s.style]];
  e.querySelector('.tot').innerHTML=T.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('');
  const sets=s.sets.filter(x=>x.n); e.querySelector('.sets').innerHTML=sets.length?sets.map(x=>`<div class="set${x.on?' on':''}"><span style="color:${x.color}">■</span> ${x.name} ${Math.min(x.n,x.need)}/${x.need}${x.on&&x.special?' · '+x.special.text:''}</div>`).join(''):'<i style="font-size:12px;opacity:.6">No set yet.</i>';
  const wp=e.querySelector('.wps'), own=typeof ownedWeapons==='function'?ownedWeapons():[{id:S.weapon,q:1,name:s.weapon}];
  own.forEach(w=>{ const it=document.createElement('div'); it.className='wp'+(w.id===S.weapon?' on':''); it.textContent=w.name+(w.q&&w.q!==1?' · '+Math.round(w.q*100)+' %':'');
    it.onclick=()=>{ if(typeof holdWeapon==='function'){ holdWeapon(w.id); SFX.blip(); renderStats(); } }; wp.appendChild(it); }); };
toggleStats=function(on){ const e=$('invs'); if(!e) return; on=on??!INVUI.open; if(on&&(UI.dlg||UI.sewOpen||GAME.state!=='play')) return;
  INVUI.open=on; UI.sewOpen=on; e.classList.toggle('on',on); if(on){ renderStats(); SFX.blip(); } };
{ const _ok=onKey; onKey=function(code,e){ if(INVUI.open){ if(code==='KeyI'||code==='Escape'||code==='Tab') toggleStats(false); return; } return _ok(code,e); }; }

// ----- 16d_weapons.js
// ===================== 16d WEAPONS : the weapons (12), Dagny's Rolling Forge and Gideon's machines (9.4, 11.3). Step 5 of the build order.
// A weapon gives its Attack and attack speed (x its quality) and its family's reach, arc, stamina and combo (data/weapons.json).
// Dagny sells the Commons (30 $), forges from materials + a fee, raises a weapon one notch, sells iron and nails. Numbers : data/weapons.json, data/shops.json.
var WPN=await loadData('weapons'), SHOPS=await loadData('shops');   // var : heroStats (16_clothes) asks for weaponDef before this file has loaded
function weaponDef(id){ const w=WPN&&WPN.weapons[id]; if(!w) return null; const b=BAL.weapons[id]||{}; return {...b,...w,special:w.special&&w.special.kind==='fist_damage_bonus'?null:w.special}; }
S.weapons=S.weapons||[{id:'bare_fists',q:1}]; S.weaponQ=S.weaponQ||1; S.forge=S.forge||[];
function ownedWeapons(){ return S.weapons.map(o=>({...o,name:(weaponDef(o.id)||{}).name||o.id})); }
function giveWeapon(id,q=WPN.forge.dwarf_quality){ if(!S.weapons.find(o=>o.id===id)) S.weapons.push({id,q}); }
// the family : reach, arc, stamina, combo. The fists' numbers of step 2 stay the base ; hit reach = the family's reach + 1.15 m (the body)
const FIST0={reach:CB.fists.reach_m,big:CB.fists.reach_big_m,arc:CB.fists.arc_deg,st:ST.cost_light_attack.fists,hits:CB.combo.hits,mult:CB.combo.third_hit_mult};
function applyFamily(w){ const F=WPN.families[w.family];
  if(!F||w.family==='fists'){ CB.fists.reach_m=FIST0.reach; CB.fists.reach_big_m=FIST0.big; CB.fists.arc_deg=FIST0.arc; ST.cost_light_attack.fists=FIST0.st; CB.combo.hits=FIST0.hits; CB.combo.third_hit_mult=FIST0.mult; return; }
  CB.fists.reach_m=F.reach_m+WPN.reach_offset_m; CB.fists.reach_big_m=CB.fists.reach_m+(FIST0.big-FIST0.reach); CB.fists.arc_deg=F.arc_deg;
  ST.cost_light_attack.fists=ST.cost_light_attack[w.family]??F.stamina; CB.combo.hits=F.combo_hits; CB.combo.third_hit_mult=F.last_hit_mult; }
// the weapon in his hand : simple meshes (knife, knuckles), the goblins' club, axe and spear for the rest
let WMESH=[];
function weaponMesh(id){ const u=player.g&&player.g.userData; for(const m of WMESH) m.parent&&m.parent.remove(m); WMESH=[]; for(const r of KNUCKLES) r.visible=id==='rune_knuckles';
  const w=weaponDef(id), L=w&&w.look; if(!u||!u.hands||!L||id==='rune_knuckles') return; const col=c=>parseInt((c||'#888888').slice(1),16);
  if(L.kind==='knuckles'){ for(const h of u.hands) for(const y of[-.05,-.095]){ const r=part(G('knuck',()=>new THREE.TorusGeometry(.048,.012,4,10)),MC(col(L.blade)),0,y,.005,h,false); r.rotation.x=Math.PI/2; WMESH.push(r); } return; }
  let g;
  if(L.kind==='club') g=makeClub(); else if(L.kind==='axe') g=makeAxe(); else if(L.kind==='spear') g=makeSpear();
  else { g=new THREE.Group(); const long=L.kind==='machete'?.46:.26;   // knife, dagger, machete : a grip and a flat blade
    part(G('wgrip',()=>new THREE.BoxGeometry(.03,.12,.03)),MC(col(L.grip)),0,0,0,g); part(G('wblade'+long,()=>{ const b=new THREE.BoxGeometry(.012,long,.05); b.translate(0,long/2+.06,0); return b; }),MC(col(L.blade)),0,0,0,g); }
  g.rotation.x=Math.PI/2; g.position.set(0,-.07,L.kind==='spear'?-.35:.01); u.hands[1].add(g); WMESH.push(g); }
holdWeapon=function(id){ const w=weaponDef(id); if(!w) return; giveWeapon(id,id==='bare_fists'?1:WPN.forge.dwarf_quality); const o=S.weapons.find(x=>x.id===id);
  S.weapon=id; S.weaponQ=o.q||1; S.knuckles=id==='rune_knuckles'; applyFamily(w); weaponMesh(id); setPunchSpeed(heroStats().attack_speed); renderStats(); };
// the goblins drop scrap now (materials.json : "goblins, garage sales"). 1 each (choice E5-20)
if(typeof killGoblin==='function'){ const _kg=killGoblin; killGoblin=function(c){ const r=_kg(c); if(c&&c.pos&&FABRICS.scrap) dropLoot(c.pos.clone().add(V3(RS(-.8,.8),0,RS(-.8,.8))),'scrap'); return r; }; }
// ======================================================================= the shop panel (Dagny ; Gideon's machines and shears)
const SHOPUI={open:false,who:null,tab:0,line:''};
{ const st=document.createElement('style'); st.textContent=`
#shop{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,94vw);max-height:88vh;display:none;pointer-events:auto;z-index:20;padding:16px 20px;box-sizing:border-box;flex-direction:column;
  background:linear-gradient(rgba(24,16,10,.92),rgba(14,10,18,.94));font:14px Spectral,Georgia,serif;color:var(--cream)}#shop.on{display:flex}
#shop h2{margin:0;font:900 20px Cinzel,serif;letter-spacing:.25em;color:var(--gold)}#shop .ln{font-style:italic;opacity:.85;margin:4px 0 8px}
#shop .hd{display:flex;justify-content:space-between;align-items:baseline}#shop .hd small{font:600 13px Cinzel,serif;color:var(--gold)}
#shop .tabs{display:flex;gap:4px;border-bottom:1px dashed var(--line);margin-bottom:8px}#shop .tabs span{padding:4px 12px;cursor:pointer;font:700 12px Cinzel,serif;letter-spacing:.15em;opacity:.6}#shop .tabs span.on{opacity:1;border-bottom:2px solid var(--gold)}
#shop .rows{overflow:auto;flex:1}#shop .row{display:flex;align-items:center;gap:10px;padding:5px 6px;border-bottom:1px solid rgba(255,255,255,.06)}
#shop .row .t{flex:1}#shop .row b{font:600 14px Cinzel,serif}#shop .row i{display:block;font-size:12px;opacity:.7}#shop .row .p{font:700 13px Cinzel,serif;color:var(--gold);white-space:nowrap}
#shop button{font:700 12px Cinzel,serif;letter-spacing:.12em;padding:5px 12px;color:var(--cream);background:linear-gradient(rgba(90,50,140,.55),rgba(40,20,70,.75));border:1px solid var(--gold);cursor:pointer}#shop button:disabled{opacity:.35;cursor:not-allowed}
#shop .ft{margin-top:6px;text-align:center;font:11px Cinzel,serif;letter-spacing:.15em;opacity:.55}`;
  document.head.appendChild(st); const b=document.createElement('div'); b.id='shop'; b.className='panel'; document.body.appendChild(b); }
const now_s=()=>performance.now()/1000;
const matName=k=>(FABRICS[k]&&FABRICS[k].n)||k;
function haveAll(m){ return Object.entries(m||{}).every(([k,n])=>(S.mat[k]||0)>=n); }
function needTxt(m){ return Object.entries(m||{}).map(([k,n])=>`${n} ${matName(k)} (${S.mat[k]||0})`).join(', '); }
function pay(n){ if((S.money||0)<n){ SFX.blip(); msg('Not enough money.',1.5); return false; } S.money-=n; renderMoney(); return true; }
function wStats(w){ return `Attack ${w.attack} · ${w.attack_speed}/s · ${(WPN.families[w.family]||{}).name||w.family}${w.special?' · '+w.special.text:''}`; }
// the tabs of each shop : [name, rows()]. A row = {name, sub, price, btn, ok, act}
function shopTabs(who){ const D=SHOPS[who];
  if(who==='dagny') return [
    ['Buy',()=>D.sells_weapons.map(id=>{ const w=weaponDef(id), own=S.weapons.find(o=>o.id===id), pr=Math.round(w.buy_price*D.price_coef);
      return {name:w.name,r:w.rarity,sub:wStats(w),price:own?'':pr+' $',btn:own?(S.weapon===id?'Held':'Hold'):'Buy',ok:own?S.weapon!==id:true,act:()=>{ if(own){ holdWeapon(id); return; } if(!pay(pr)) return; giveWeapon(id); holdWeapon(id); SFX.loot(); toast(w.rarity,w.name,'In your hand. '+wStats(w)); }}; })],
    ['Forge',()=>D.forges.map(id=>{ const w=weaponDef(id), own=S.weapons.find(o=>o.id===id), fee=WPN.forge.fee_by_rarity[w.rarity], h=WPN.forge.game_hours_by_rarity[w.rarity], base=w.upgrade_from, hasBase=!base||S.weapons.find(o=>o.id===base);
      const ord=S.forge.find(o=>o.id===id);
      return {name:w.name,r:w.rarity,sub:wStats(w)+'<br>'+(base?'Raise your '+weaponDef(base).name+' + ':'')+needTxt(w.materials)+(h?` · ready in ${h} h (${h*WPN.forge.game_hour_real_s} s)`:''),price:fee+' $',
        btn:ord?(ord.ready<=now_s()?'Take':Math.ceil(ord.ready-now_s())+' s'):own?'Owned':base?'Raise':'Forge',ok:ord?ord.ready<=now_s():!own&&hasBase&&haveAll(w.materials),
        act:()=>{ if(ord){ collectForge(); return; } if(!pay(fee)) return; for(const [k,n] of Object.entries(w.materials)) S.mat[k]-=n; if(base){ S.weapons=S.weapons.filter(o=>o.id!==base); if(S.weapon===base) holdWeapon('bare_fists'); }
          SFX.forge?SFX.forge():SFX.sew(); renderInv(); if(h) { S.forge.push({id,ready:now_s()+h*WPN.forge.game_hour_real_s}); msg(`Dagny : "Come back in ${h*WPN.forge.game_hour_real_s} seconds."`,2.2); } else { giveWeapon(id); holdWeapon(id); toast(w.rarity,w.name,'Forged. In your hand.'); } }}; })],
    ['Supplies',()=>Object.entries(D.supplies).map(([k,pr])=>({name:matName(k),r:0,sub:'You have '+(S.mat[k]||0)+((FABRICS[k]&&FABRICS[k].say)?' · '+FABRICS[k].say:''),price:pr+' $',btn:'Buy 1',ok:true,act:()=>{ if(!pay(pr)) return; S.mat[k]=(S.mat[k]||0)+1; SFX.loot(); renderInv(); }}))],
    ['Tools',()=>D.tools.map(t=>({name:t.name,r:0,sub:'Not yet. Dagny is still working on it.',price:'',btn:'Later',ok:false,act:()=>{}}))]];
  return [   // Gideon : the machines and the shears (11.3). Level and price gate them
    ['Machines',()=>Object.entries(MACHINES).map(([k,M])=>{ const cur=S.sew.machine||'treadle', has=cur===k, lvl=S.level>=M.level, better=M.max_quality>MACHINES[cur].max_quality;
      return {name:M.name,r:M.max_rarity,sub:`Up to ${RARITY[M.max_rarity].n} fabric · quality up to ${Math.round(M.max_quality*100)} %`+(lvl?'':` · Level ${M.level}`),price:has?'':M.price+' $',btn:has?'Yours':'Buy',ok:!has&&lvl&&better,
        act:()=>{ if(!pay(M.price)) return; S.sew.machine=k; SFX.loot(); toast(M.max_rarity,M.name,'Gideon brings it to your cave.'); }}; })],
    ['Shears',()=>Object.entries(SHEARS).filter(([k,M])=>!M.sold_by).map(([k,M])=>{ const has=(S.sew.shears||'rusty')===k, lvl=S.level>=M.level;
      return {name:M.name,r:0,sub:`Cut line ${M.tolerance_px} px wide${M.cut_bonus?' · +'+Math.round(M.cut_bonus*100)+' % cut':''}`+(lvl?'':` · Level ${M.level}`),price:has?'':M.price+' $',btn:has?'Yours':'Buy',ok:!has&&lvl&&M.tolerance_px>SHEARS[S.sew.shears||'rusty'].tolerance_px,
        act:()=>{ if(!pay(M.price)) return; S.sew.shears=k; SFX.loot(); toast(0,M.name,'Wider cut line in the mini-game.'); }}; })]]; }
function collectForge(){ const t=now_s(), done=S.forge.filter(o=>o.ready<=t); S.forge=S.forge.filter(o=>o.ready>t);
  for(const o of done){ const w=weaponDef(o.id); giveWeapon(o.id); holdWeapon(o.id); SFX.loot(); toast(w.rarity,w.name,'Forged by Dagny. In your hand.'); } if(SHOPUI.open) renderShop(); }
function renderShop(){ const e=$('shop'); if(!e||!SHOPUI.open) return; const who=SHOPUI.who, D=SHOPS[who]||{name:'Gideon Thrupp, Machine Stall'}, T=shopTabs(who); SHOPUI.tab=clamp(SHOPUI.tab,0,T.length-1);
  e.innerHTML=`<div class="hd"><h2>${(D.name||'').toUpperCase()}</h2><small>${S.money??0} $</small></div><div class="ln">${SHOPUI.line}</div>
    <div class="tabs">${T.map((t,i)=>`<span class="${i===SHOPUI.tab?'on':''}" data-i="${i}">${i+1} ${t[0].toUpperCase()}</span>`).join('')}</div><div class="rows"></div><div class="ft">ESC OR E TO LEAVE · 1-${T.length} TABS</div>`;
  e.querySelectorAll('.tabs span').forEach(s=>s.onclick=()=>{ SHOPUI.tab=+s.dataset.i; SFX.blip(); renderShop(); });
  const R=e.querySelector('.rows'); T[SHOPUI.tab][1]().forEach(r=>{ const d=document.createElement('div'); d.className='row';
    d.innerHTML=`<div class="t"><b style="color:${RARITY[Math.max(0,r.r||0)].c}">${r.name}</b><i>${r.sub}</i></div><span class="p">${r.price}</span><button ${r.ok?'':'disabled'}>${r.btn}</button>`;
    d.querySelector('button').onclick=()=>{ r.act(); renderShop(); renderStats(); }; R.appendChild(d); }); }
function openShop(who,line){ if(UI.dlg||UI.sewOpen) return; SHOPUI.open=true; SHOPUI.who=who; SHOPUI.tab=0; SHOPUI.line=line||''; UI.sewOpen=true; $('shop').classList.add('on'); if(who==='dagny') collectForge(); renderShop(); SFX.blip(); }
function closeShop(){ SHOPUI.open=false; UI.sewOpen=false; $('shop').classList.remove('on'); }
{ const _ok=onKey; onKey=function(code,e){ if(SHOPUI.open){ if(code==='Escape'||code==='KeyE'||code==='Tab') closeShop(); else if(/^Digit[1-9]$/.test(code)){ SHOPUI.tab=+code.slice(5)-1; renderShop(); } return; } return _ok(code,e); }; }
// Dagny : her first line once, then the shop. Gideon : the step 4 sale of the Treadle Machine first, then his stall
{ const n=DUNMERE.npcs.dagny; if(n){ const D=SHOPS.dagny; n.talk.label=()=>'Trade with Dagny';
    n.talk.act=()=>{ if(!S.st.metDagny){ S.st.metDagny=true; say('Dagny',D.first_line,()=>openShop('dagny',pickS(D.lines))); } else openShop('dagny','"'+pickS(D.lines)+'"'); }; }
  const g=DUNMERE.npcs.gideon; if(g){ const _act=g.talk.act, _lb=g.talk.label;
    g.talk.label=()=>S.st.machine==='none'?_lb():'Gideon\'s Machine Stall'; g.talk.act=()=>{ if(S.st.machine==='none') return _act(); openShop('gideon','"Machines, shears. All of it older than you. All of it works."'); }; } }
sdfHook(T=>{ T.money=n=>{ S.money=n; renderMoney(); }; T.shop=who=>openShop(who); T.weapon=id=>{ giveWeapon(id); holdWeapon(id); return heroStats(); }; });

// ----- 16e_specials.js
// ===================== 16e SPECIALS : what the weapons, the pieces and the sets do beyond their stats (12.3, 13, 14.1). Step 5.
// Weapon specials on each hit (knockback, stun, poison, bleed, slow, freeze, acid, ignore Defense, shadow, lifesteal),
// the Gloomhounds that ignore you (Gloomfur Set by day, Pack Mother Cloak always), Moss Mantle regen, immunities,
// Old Moss's Moss Mantle when he joins (13.9), and Varn's anvil at Ironroot for weapons 8 to 29 (after Thane Gorrim joins).
// Specials marked later : true in the data (right-click throws, projectiles, islands, bag size, double jump…) wait for their systems.
let SPC={}, SPC_T=0, CURSW=null; const HITQ=[];
function refreshSpecials(){ SPC=heroStats().specials||{}; }
const wSpecial=()=>{ const w=weaponDef(S.weapon); return w&&w.special||{}; };
const isBigC=c=>!!(c.mother||c.gk==='boss'||c.kind==='rider'||c.bk==='brute');
const canHurt=c=>c.kind==='hound'||c.kind==='goblin'||c.kind==='beast';
// ---- lifesteal from the weapon adds to the clothes' (30 % cap, 12.3) ; cold immunity fills the cold resistance
{ const _hs=heroStats; heroStats=function(){ const s=_hs(), w=typeof weaponDef==='function'&&weaponDef(S.weapon), C=BAL.caps;
  if(w&&w.special&&w.special.kind==='lifesteal') s.lifesteal=Math.min(C.lifesteal_max,s.lifesteal+w.special.pct);
  if(s.specials.cold_immune) s.cold_res=C.res_max; if(s.specials.poison_immune) s.poison_res=C.res_max; return s; }; }
// ---- the damage of one hit : Defense ignored or lowered, shadow damage, the roll hit ; then the effects, once the swing is done
{ const _hd=heroHitDamage; heroHitDamage=function(c,crit,mult=1){ const sp=wSpecial(), F=c.wfx||{}; let f=1;
  if(sp.kind==='ignore_def') f*=1-sp.pct; if(F.defdown) f*=1-F.defdown.pct*F.defdown.n/100;
  if(CURSW&&CURSW.roll&&SPC.roll_first_hit) mult*=1+SPC.roll_first_hit.pct/100;
  if(sp.kind==='snow_bonus'&&c.snow) mult*=1+sp.pct; if(sp.kind==='golem_bonus'&&c.golem) mult*=sp.mult;
  const d0=c.def; if(d0) c.def=d0*f; let n=_hd(c,crit,mult); c.def=d0;
  if(sp.kind==='shadow'){ n+=Math.round(heroStats().attack*sp.pct); if(S.nightK>.5) n=Math.round(n*(1+sp.night_pct)); }
  if(CURSW&&c.kind!=='dummy') HITQ.push(c); return n; }; }
{ const _st=strike; strike=function(sw){ CURSW=sw; HITQ.length=0; const r=_st(sw); const L=[...HITQ]; HITQ.length=0; CURSW=null; for(const c of L) onHitFx(c); return r; }; }
function fxOf(c){ return c.wfx||(c.wfx={}); }
function stunC(c,s,label){ if(!canHurt(c)) return; if(isBigC(c)){ if((c.stunCd||0)>GAME.t) return; c.stunCd=GAME.t+15; }   // bosses : once every 15 s (10.5)
  c.state='hurt'; c.t=Math.max(c.t||0,s); if(c.vel) c.vel.set(0,0,0); dmgNum(lockPoint(c,V3()),label,'crit'); }
function onHitFx(c){ c.provokedT=GAME.t; if(c.dead||c.hp<=0) return; const sp=wSpecial(), F=fxOf(c), nx=c.pos.x-player.pos.x, nz=c.pos.z-player.pos.z, l=Math.hypot(nx,nz)||1;
  if(sp.kind==='knockback'&&canHurt(c)&&c.vel){ const m=isBigC(c)?sp.big_m:sp.m; c.vel.set(nx/l*m*3.9,0,nz/l*m*3.9); if(c.state!=='strike'){ c.state='hurt'; c.t=Math.max(c.t||0,.35); } }
  if(sp.kind==='stun'&&Math.random()<sp.chance) stunC(c,sp.s,'Stunned');
  if(sp.kind==='freeze'&&Math.random()<sp.chance){ stunC(c,sp.s,'Frozen'); }
  if(sp.kind==='poison'){ const p=F.poison||(F.poison={n:0,acc:0}); p.n=Math.min(sp.max,p.n+1); p.t=sp.s; p.dps=sp.dps; }
  if(sp.kind==='bleed_noise'){ F.bleed={n:1,acc:0,t:sp.s,dps:sp.dps}; for(const o of CREATURES) if(!o.dead&&o!==c&&o.kind==='hound'&&!o.mother&&dxz(o.pos,player.pos)<sp.noise_m){ o.provokedT=GAME.t; if(o.state==='wander'||o.state==='idle') o.state='chase'; } }
  if(sp.kind==='slow') F.slow={pct:sp.pct,t:sp.s};
  if(SPC.slow_on_hit&&!(F.slow&&F.slow.pct>SPC.slow_on_hit.pct)) F.slow={pct:SPC.slow_on_hit.pct,t:SPC.slow_on_hit.s};   // Frost Gloves
  if(sp.kind==='def_down'){ const d=F.defdown||(F.defdown={n:0,pct:sp.pct}); d.n=Math.min(sp.max,d.n+1); d.t=sp.s; } }
// ---- the effects on the creatures, every frame : damage over time, the slow (a part of each step is taken back)
function tickCreatureFx(dt){ for(const c of CREATURES){ const F=c.wfx; if(!F) continue; if(c.dead){ c.wfx=null; continue; }
  for(const k of ['poison','bleed','burn']){ const p=F[k]; if(!p) continue; p.t-=dt; p.acc+=p.dps*p.n*dt; if(p.acc>=1){ const d=Math.floor(p.acc); p.acc-=d; c.hp-=d; p.show=(p.show||0)+d; }
    if((p.tick=(p.tick||0)+dt)>=1&&p.show){ p.tick=0; dmgNum(lockPoint(c,V3()),p.show,''); p.show=0; } if(c.hp<=0&&!c.dead){ killCreature(c); break; } if(p.t<=0) F[k]=null; }
  if(F.slow){ F.slow.t-=dt; if(c._lp){ const k=F.slow.pct/100; c.pos.x-=(c.pos.x-c._lp.x)*k; c.pos.z-=(c.pos.z-c._lp.z)*k; } if(F.slow.t<=0) F.slow=null; }
  if(F.defdown){ F.defdown.t-=dt; if(F.defdown.t<=0) F.defdown=null; }
  (c._lp||(c._lp=V3())).copy(c.pos); } }
// ---- the Gloomhounds ignore you : Gloomfur Set by day, Pack Mother Cloak always. Never the Pack Mother. Hit one and it fights back (10 s)
{ const _uh=updateHound; updateHound=function(c,dt,t){ const ign=!c.mother&&!c.dead&&(SPC.hounds_ignore||(SPC.hounds_ignore_day&&S.nightK<.5))&&!(c.provokedT&&GAME.t-c.provokedT<10);
  if(!ign) return _uh(c,dt,t); if(c.state==='chase'||c.state==='wind'||c.state==='lunge') c.state='wander';
  const gs=GAME.state; GAME.state='ignored'; try{ return _uh(c,dt,t); } finally{ GAME.state=gs; } }; }
// ---- immunities (poison, cold) : the effect never lands
{ const _ae=addEffect; addEffect=function(kind,o){ if(kind==='poison'&&SPC.poison_immune) return; if(kind==='freeze'&&SPC.cold_immune) return; return _ae(kind,o); }; }
// ---- every frame : the cache of specials, the creatures' effects, the Moss Mantle's regen, Old Moss's gift
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); if(GAME.state!=='play') return;
  if((SPC_T-=dt)<=0){ SPC_T=.25; refreshSpecials();
    if(S.mossJoined&&!S.pieces.some(p=>p.id==='moss_mantle')){ const p=makePiece('moss_mantle',{q:1}); S.pieces.push(p); SFX.mythic(); toast(p.r,'Moss Mantle','Old Moss wraps you in his moss. +3 Life a second while you fight. Wear it : I.'); renderInv(); } }
  tickCreatureFx(dt);
  if(SPC.regen_in_combat&&player.fightT>0&&!player.dead){ const m=heroMaxHp(); if(S.hp<m){ S.hp=Math.min(m,S.hp+SPC.regen_in_combat.per_s*dt); renderLife(); } } }; }
// ======================================================================= Varn's anvil (12.1) : Rare and better, after Thane Gorrim joins
function forgeRow(id){ const w=weaponDef(id), own=S.weapons.find(o=>o.id===id), fee=WPN.forge.fee_by_rarity[w.rarity], h=WPN.forge.game_hours_by_rarity[w.rarity], ord=S.forge.find(o=>o.id===id), sec=h*WPN.forge.game_hour_real_s;
  return {name:w.name,r:w.rarity,sub:wStats(w)+'<br>'+needTxt(w.materials)+(h?` · ready in ${h} h (${sec} s)`:''),price:fee+' $',
    btn:ord?(ord.ready<=now_s()?'Take':Math.ceil(ord.ready-now_s())+' s'):own?'Owned':'Forge',ok:ord?ord.ready<=now_s():!own&&haveAll(w.materials),
    act:()=>{ if(ord){ collectForge(); return; } if(!pay(fee)) return; for(const [k,n] of Object.entries(w.materials)) S.mat[k]-=n; SFX.forge?SFX.forge():SFX.sew(); renderInv();
      if(h){ S.forge.push({id,ready:now_s()+sec}); msg(`Varn : "Come back in ${sec} seconds."`,2.2); } else { giveWeapon(id); holdWeapon(id); toast(w.rarity,w.name,'Forged. In your hand.'); } }}; }
{ const _tabs=shopTabs; shopTabs=function(who){ if(who!=='varn') return _tabs(who); const D=SHOPS.varn;
  return [['Forge',()=>D.forges.map(forgeRow)],['Your weapons',()=>ownedWeapons().map(o=>{ const w=weaponDef(o.id); return {name:w.name,r:Math.max(0,w.rarity),sub:wStats(w),price:'',btn:S.weapon===o.id?'Held':'Hold',ok:S.weapon!==o.id,act:()=>holdWeapon(o.id)}; })]]; }; }
{ const it=INTERACT.find(o=>o.pos===SMITH.pos); if(it){ const _lb=it.label, _act=it.act;
    it.label=()=>S.dw>=2?'Forge with Varn the smith':(typeof _lb==='function'?_lb():_lb);
    it.act=()=>{ if(S.dw<2) return _act(); collectForge(); openShop('varn','"'+pickS(SHOPS.varn.lines)+'"'); }; } }

// ----- 16f_dyes_minerals.js
// ===================== 16f DYES, MINERALS, TOOLS : dyes (11.6), enchantment minerals (12.6), Dagny's sewing tools (12.1). Step 5.
// Dye a piece from the inventory (I) : its colour changes, never its stats. Minerals go in a piece's holes : you set them on
// clothes yourself (inventory), Varn sets them on weapons for a fee. Taking one out breaks it. Numbers : data/dyes_minerals.json.
const DM=await loadData('dyes_minerals'), MINS=DM.minerals, DYES=DM.dyes;
for(const [k,[n,c,src]] of Object.entries(DM.dye_materials)) if(!FABRICS[k]) FABRICS[k]={n,c:parseInt(c.slice(1),16),r:1,material:true,say:n+'. From '+src+'.'};
for(const [id,m] of Object.entries(MINS)) m.mats.forEach((k,q)=>{ if(!FABRICS[k]) FABRICS[k]={n:(q?DM.qualities[q]+' ':'')+m.name,c:parseInt(m.color.slice(1),16),r:Math.min(5,1+q*2),mineral:true,material:true,say:DM.qualities[q]+' '+m.name+'.'}; });
const holesOf=r=>(r||0)>=3?2:1;
// ---- what the minerals add : clothes by stat (with the mineral's cap), the held weapon's own stones
function stoneTotals(){ const by={}; for(const p of Object.values(S.worn)) for(const s of p.stones||[]){ const M=MINS[s.m]; if(M.cloth.later) continue; by[s.m]=Math.min(M.cloth.cap,(by[s.m]||0)+M.cloth.v[s.q]); } return by; }
function heldStones(){ const o=S.weapons.find(x=>x.id===S.weapon); return (o&&o.stones)||[]; }
{ const _hs=heroStats; heroStats=function(){ const s=_hs(), C=BAL.caps;
  for(const [m,v] of Object.entries(stoneTotals())){ const st=MINS[m].cloth.stat;
    if(st==='all_pct'){ s.health=Math.round(s.health*(1+v/100)); s.defense=Math.round(s.defense*(1+v/100)); s.attack=Math.round(s.attack*(1+v/100)); }
    else if(st==='speed_pct') s.speed_pct=clamp(s.speed_pct+v,C.speed_min_pct,C.speed_max_pct);
    else if(st==='poison_res'||st==='cold_res') s[st]=Math.min(C.res_max,s[st]+v); else s[st]=(s[st]||0)+v; }
  for(const t of heldStones()){ const W=MINS[t.m].weapon;
    if(W.kind==='attack_pct') s.attack=Math.round(s.attack*(1+W.v[t.q]/100)); if(W.kind==='attack_speed_pct') s.attack_speed*=1+W.v[t.q]/100;
    if(W.kind==='lifesteal') s.lifesteal=Math.min(C.lifesteal_max,s.lifesteal+W.pct[t.q]); }
  return s; }; }
{ const _oh=onHitFx; onHitFx=function(c){ _oh(c); if(c.dead||c.hp<=0) return; const F=fxOf(c), nx=c.pos.x-player.pos.x, nz=c.pos.z-player.pos.z, l=Math.hypot(nx,nz)||1;
  for(const t of heldStones()){ const W=MINS[t.m].weapon;
    if(W.kind==='burn') F.burn={n:1,acc:0,t:W.s,dps:W.dps[t.q]};
    if(W.kind==='slow'&&!(F.slow&&F.slow.pct>W.pct[t.q])) F.slow={pct:W.pct[t.q],t:W.s};
    if(W.kind==='stun'&&Math.random()<W.chance[t.q]) stunC(c,W.s,'Stunned');
    if(W.kind==='knockback'&&canHurt(c)&&c.vel&&!isBigC(c)){ c.vel.set(nx/l*W.m[t.q]*3.9,0,nz/l*W.m[t.q]*3.9); if(c.state!=='strike'){ c.state='hurt'; c.t=Math.max(c.t||0,.3); } } } }; }
// ---- the inventory : dye and stone buttons under the piece you point at
function ownedMinerals(){ const L=[]; for(const [id,m] of Object.entries(MINS)) m.mats.forEach((k,q)=>{ if((S.mat[k]||0)>0) L.push({id,q,k,n:S.mat[k]}); }); return L; }
{ const _pt=pieceTip; pieceTip=function(p){ let h=_pt(p); if(!p||isGift(p)) return h; p.stones=p.stones||[];
  const dyes=Object.entries(DYES).filter(([k,d])=>(S.mat[d.from]||0)>0);
  h+=`<div style="margin-top:6px;font-size:12px">Dye : ${dyes.length?dyes.map(([k,d])=>`<span data-act="dye:${k}" title="${d.name}" style="display:inline-block;width:14px;height:14px;background:${d.color};border:1px solid #fff;cursor:pointer;vertical-align:middle;margin-right:3px"></span>`).join(''):'<i style="opacity:.6">no dye in the bag</i>'}${p.dye?` <span data-act="undye" style="cursor:pointer;text-decoration:underline">wash</span>`:''}</div>`;
  const holes=holesOf(p.r), mins=ownedMinerals().filter(o=>!p.stones.some(s=>s.m===o.id));
  h+=`<div style="font-size:12px">Holes ${p.stones.length}/${holes} : `+p.stones.map((s,i)=>`<span style="color:${MINS[s.m].color}">◆ ${DM.qualities[s.q]} ${MINS[s.m].name}</span> <span data-act="rm:${i}" style="cursor:pointer;opacity:.7">(take out : it breaks)</span>`).join(' ');
  if(p.stones.length<holes) h+=mins.length?mins.map(o=>`<span data-act="set:${o.id}:${o.q}" style="cursor:pointer;color:${MINS[o.id].color};text-decoration:underline;margin-right:4px">set ${DM.qualities[o.q]} ${MINS[o.id].name}</span>`).join(''):'<i style="opacity:.6">no mineral in the bag</i>';
  return h+'</div>'; }; }
$('invs').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); const p=INVUI.hover; if(!b||!p) return; const [a,x,y]=b.dataset.act.split(':');
  if(a==='dye'){ const d=DYES[x]; S.mat[d.from]--; p.dye=d.color; SFX.sew(); }
  else if(a==='undye'){ p.dye=null; SFX.blip(); }
  else if(a==='rm'){ p.stones.splice(+x,1); SFX.blip(); msg('The mineral breaks.',1.4); }
  else if(a==='set'){ const M=MINS[x], k=M.mats[+y]; if((S.mat[k]||0)<1) return; S.mat[k]--; p.stones.push({m:x,q:+y}); SFX.good(); msg(`${DM.qualities[+y]} ${M.name} set.`,1.4); }
  afterWear(); renderInv(); renderStats(); });
// ---- Dagny's tools (12.1 : the names are DÉCIDÉ, the effects and prices PROPOSÉ). Needles change the stitch, the Tailor's Shears the cut
S.sew.tools=S.sew.tools||{};
{ const _sm=startMini, _em=endMini; let keep=null;
  startMini=function(plan){ keep={g:MINI.green_width,c:MINI.corner_window_s}; for(const t of SHOPS.dagny.tools) if(S.sew.tools[t.id]&&t.effect){ if(t.effect.green_width_mult) MINI.green_width*=t.effect.green_width_mult; if(t.effect.corner_window_add_s) MINI.corner_window_s+=t.effect.corner_window_add_s; } return _sm(plan); };
  endMini=function(){ if(keep){ MINI.green_width=keep.g; MINI.corner_window_s=keep.c; keep=null; } return _em(); }; }
{ const _tabs=shopTabs; shopTabs=function(who){ const T=_tabs(who);
  if(who==='dagny'){ const i=T.findIndex(t=>t[0]==='Tools'); if(i>=0) T[i]=['Tools',()=>SHOPS.dagny.tools.map(t=>{ const has=t.shears?S.sew.shears==='tailor'||SHEARS[S.sew.shears||'rusty'].tolerance_px>=SHEARS.tailor.tolerance_px:!!S.sew.tools[t.id];
      return {name:t.name,r:0,sub:t.text,price:has?'':t.price+' $',btn:has?'Yours':'Buy',ok:!has,act:()=>{ if(!pay(t.price)) return; if(t.shears) S.sew.shears='tailor'; else S.sew.tools[t.id]=true; SFX.loot(); toast(0,t.name,t.text); }}; })]; }
  if(who==='varn') T.push(['Set stones',()=>{ const o=S.weapons.find(x=>x.id===S.weapon), w=weaponDef(S.weapon); if(!o||S.weapon==='bare_fists') return [{name:'Hold a weapon first',r:0,sub:'Varn sets stones in the weapon in your hand.',price:'',btn:'—',ok:false,act:()=>{}}];
    o.stones=o.stones||[]; const holes=holesOf(w.rarity), rows=o.stones.map((s,i)=>({name:DM.qualities[s.q]+' '+MINS[s.m].name,r:s.q*2,sub:'In your '+w.name+' · '+MINS[s.m].weapon.text,price:'',btn:'Take out',ok:true,act:()=>{ o.stones.splice(i,1); msg('The mineral breaks.',1.4); holdWeapon(S.weapon); }}));
    if(o.stones.length<holes) for(const m of ownedMinerals().filter(m=>!o.stones.some(s=>s.m===m.id))){ const fee=DM.socket_fee_weapon[m.q];
      rows.push({name:DM.qualities[m.q]+' '+MINS[m.id].name+' ('+m.n+')',r:m.q*2,sub:'Set it in your '+w.name+' · '+MINS[m.id].weapon.text+(MINS[m.id].weapon.later?' (later)':''),price:fee+' $',btn:'Set',ok:true,
        act:()=>{ if(!pay(fee)) return; S.mat[m.k]--; o.stones.push({m:m.id,q:m.q}); SFX.forge?SFX.forge():SFX.good(); holdWeapon(S.weapon); renderInv(); }}); }
    if(!rows.length) rows.push({name:`${w.name} : ${o.stones.length}/${holes} holes`,r:0,sub:'Bring minerals : Ember Crystals from your cave, the rest from the Underground.',price:'',btn:'—',ok:false,act:()=>{}});
    return rows; }]);
  return T; }; }

// ----- 17_cult.js
// ===================== 17 CULT (build step 6) : the townspeople as people, selling, the Join and Trust bars, members (not followers),
// jobs, the town %, the banners, the P menu. Design document section 4 and the renames of section 20. Numbers : data/cult.json.
// Members never walk behind you (4.3 [DÉCIDÉ]) : they live where they live, and work where you send them.
const CULT=await loadData('cult');
const C6R=a=>a[Math.floor(Math.random()*a.length)], C6I=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const C6STATS=['sewing','selling','recruiting','cunning','brawn'];
const C6CLS={low:'poor',square:'mid',high:'rich'}, C6WORD={poor:'The Low',mid:'Market Square',rich:'The High Street'};

// ---------- the state : ids and numbers only (no THREE objects), so a save (18.6) can write it as it is
S.cult={cit:[],stock:[],prices:{},flags:{},hour:CULT.clock.start_hour,hourT:0,day:0,xp:0,banners:0,padlock:false,paidWeek:-1};
function c6MakeCit(id,district){ const R=CULT.stats_by_district[district], st={};
  for(const k of C6STATS) st[k]=C6I(R[0],R[1]); st.selling+=CULT.stats_by_district.human_selling;
  const talent=Math.random()<CULT.talent.chance; if(talent) st[C6R(C6STATS)]+=CULT.talent.bonus;
  return {id,name:C6R(CULT.passerby_names),street:C6R(CULT.streets[district]),district,cls:C6CLS[district],race:'human',state:'unknown',join:0,trust:0,doubt:false,doubtDay:0,
    job:null,arrestedUntil:-1,bailDue:false,stats:st,talent,spent:0,bought:[],banned:false,triesDay:-1,tries:0,askDay:-1}; }
for(const [d,n] of Object.entries(CULT.town.population)) for(let i=0;i<n;i++) S.cult.cit.push(c6MakeCit(S.cult.cit.length,d));
// Tobin (8.2, 15.4 scene 2) : the first member. He stands at the Low market (04d) ; his record is the first of the Low.
const C6TOBIN=S.cult.cit[0]; Object.assign(C6TOBIN,{name:'Tobin',named:'tobin',street:'the Low market',talent:false});
// the 34 people you can meet carry a record each, for good (E6-8 : no rebinding yet, so who you sold to is who you meet again)
{ const next={low:1,square:0,high:0}, base={low:0,square:CULT.town.population.low,high:CULT.town.population.low+CULT.town.population.square};
  for(const v of FOLK){ const d=v.cls==='poor'?'low':v.cls==='mid'?'square':'high'; const r=S.cult.cit[base[d]+next[d]++]; if(!r) continue; v.cid=r.id; r.actor=true; v.name=r.name; } }
const c6Rec=v=>v&&v.cid!=null?S.cult.cit[v.cid]:null;
const c6Actor=r=>r===C6TOBIN?null:FOLK.find(v=>v.cid===r.id);
const c6Members=()=>S.cult.cit.filter(r=>r.state==='member');
function c6Day(){ return S.cult.day; }
function cultXP(n){ S.cult.xp+=n; }   // 4.10. No levels yet (a later step reads S.cult.xp)

// ---------- pieces : value, what pleases whom (4.1, 4.9). Step 5 gives quality, logo and the clothes table ; until then q = 1 and logo = true
function pieceInfo(p){ const P=(typeof BAL!=='undefined'&&BAL.pieces[p.id])||{}, R=RECIPES.find(x=>x.id===p.id)||{};
  return {r:Math.max(0,Math.min(5,p.r|0)),q:p.q||1,logo:p.logo!==false,warm:(P.health||0)+(P.defense||0)+(P.cold_res||0),style:P.style||0,sacred:!!(R.forCreature||R.gift||p.forCreature||p.gift),perk:p.perk||null}; }
function pieceValue(p){ const I=pieceInfo(p); return Math.max(1,Math.round(CULT.selling.rarity_base[I.r]*I.q*(I.logo?CULT.selling.logo_mult:1))); }
function c6Likes(rec,p){ const I=pieceInfo(p), A=CULT.likes_avg_by_rarity, w=CULT.classes[rec.cls].wants;
  const warm=I.warm>A.warm[I.r], style=I.style>A.style[I.r]; return w==='warm'?warm:w==='style'?style:warm||style; }
// the chance he buys : 100 % up to 0.8 x the value, 0 % at the class limit, a straight line between (E6-4)
function saleChance(rec,p,price,budget,mult=1){ if(price>budget) return 0; const S_=CULT.selling, T=CULT.classes[rec.cls].zero_ratio, ratio=price/pieceValue(p);
  let c=ratio<=S_.full_ratio?1:Math.max(0,(T-ratio)/(T-S_.full_ratio)); if(c<1&&c6Likes(rec,p)) c*=S_.likes_mult; return Math.max(0,Math.min(1,c*mult)); }
function c6HeroStyle(){ try{ return heroStats().style||0; }catch(e){ return 0; } }
function joinGain(rec,p,style){ const J=CULT.join, I=pieceInfo(p);
  return (J.base+J.per_rank*I.r)*(c6Likes(rec,p)?J.likes_mult:1)*(1+style/J.style_div)*I.q*(rec.talent?CULT.join.talent_mult:1); }
function c6PriceBonus(){ return Object.values(S.worn||{}).some(p=>pieceInfo(p).r>=5)?CULT.selling.mythic_worn_price_bonus:0; }   // 4.15 : a Mythic piece worn, +15 %
function c6Worn(p){ return S.wear===p||Object.values(S.worn||{}).includes(p); }
function c6Sellable(p){ return p&&p.kind==='piece'&&!p.given&&!pieceInfo(p).sacred&&!c6Worn(p); }
function c6Budget(rec){ const B=CULT.classes[rec.cls].budget; return C6I(B[0],B[1]); }

// ---------- the town % (4.16) : human members / inhabitants, 99 % while the King lives
function c6Pop(){ return Object.values(CULT.town.population).reduce((a,b)=>a+b,0)+(CULT.town.guards_in_denominator?CULT.town.guards:0); }
function townPct(){ const pop=c6Pop();
  const m=S.cult.cit.filter(r=>r.state==='member'&&r.race==='human').length; return Math.min(S.kingDead?100:CULT.town.lock_pct,m/pop*100); }
function c6PctCheck(){ const pct=townPct();
  for(const e of CULT.events.list) if(pct>=e.pct&&!S.cult.flags[e.key]){ S.cult.flags[e.key]=true; msg(`<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">DUNMERE · ${e.pct} %</small><br>${e.line}`,4.5); }
  c6Banners(pct); }

// ---------- membership
function c6Join(rec,amount){ if(rec.state==='member'||rec.banned) return;
  if(rec.state==='unknown'){ rec.state='interested'; cultXP(CULT.xp.interested); }
  rec.join=Math.min(100,rec.join+amount);
  const cap=CULT.town.lock_pct; if(rec.join>=100&&!S.kingDead&&townPct()+100/c6Pop()>cap+1e-9){ rec.join=99; msg('Not while the King stands.',2.4); return; }   // 99 % lock : the bar stops at 99
  if(rec.join>=100) c6BecomeMember(rec); }
function c6BecomeMember(rec){ rec.state='member'; rec.join=100; rec.trust=0; cultXP(CULT.xp.member);
  const v=c6Actor(rec); toast(2,`${rec.name} joined SDF`,'A member, not a follower. He stays where he lives, and wears the tuque.');
  SFX.good(); const at=v?v.pos:rec===C6TOBIN&&DUNMERE.npcs.tobin?DUNMERE.npcs.tobin.g.position:player.pos; burst(at.clone().add(V3(0,1.9,0)),0xefe9df,40,4,1);
  if(v){ v.joined=true; try{ const tq=newPiece('tuque',['flannel'],2,'Cult Tuque'); PIECE_NO--; buildHat(v.g.userData.hat,'tuque',null,tq,v.g.userData); dropImpostor(v.g); }catch(e){} }
  if(S.followers.length<5) S.followers.push(v||{name:rec.name,joined:true,pos:at.clone()});   // the demo's square goal still counts the first five (they do not follow : v.follower stays false)
  renderLife(); renderGoals(); c6PctCheck(); }
function c6Leave(rec){ const v=c6Actor(rec); rec.state='interested'; rec.join=0; rec.trust=0; rec.job=null; rec.doubt=false; rec.left=true;
  if(v){ v.joined=false; const i=S.followers.indexOf(v); if(i>=0) S.followers.splice(i,1); }
  for(const o of S.cult.cit) if(o!==rec&&o.state==='interested'&&o.district===rec.district) o.join=Math.max(0,o.join-CULT.join.leave_loss_nearby);
  msg(`${rec.name} left SDF. ${C6R(CULT.lines.leave)}`,3.2); renderLife(); c6PctCheck(); }
// asking too much (4.5) : 50 % minus 5 % per 5 trust missing ; yes = -10 trust and Doubt ; again in Doubt = he leaves. At 100 he never doubts.
function c6TooMuch(rec,need){ if(rec.trust>=100) return true; const T=CULT.trust, miss=Math.max(0,need-rec.trust);
  if(rec.doubt){ c6Leave(rec); return false; }
  const ok=Math.random()*100<T.too_much_base-T.too_much_per5*Math.ceil(miss/5);
  if(ok){ rec.trust=Math.max(0,rec.trust-T.too_much_loss); rec.doubt=true; rec.doubtDay=c6Day(); msg(`${rec.name} : "${C6R(CULT.lines.doubt)}"  <i>(Doubt)</i>`,3); }
  else msg(`${rec.name} won't. Not yet.`,2.2);
  return ok; }
function c6AskMoney(rec){ if(rec.state!=='member') return; if(rec.askDay===c6Day()){ msg(`${rec.name} already gave today.`,2); return; }
  const T=CULT.trust; if(rec.trust<25&&!c6TooMuch(rec,25)) return;
  const pct=T.donation_pct_at_25+(T.donation_pct_at_75-T.donation_pct_at_25)*Math.max(0,Math.min(1,(rec.trust-25)/50));
  const n=Math.max(1,Math.round(c6Budget(rec)*pct/100)); rec.askDay=c6Day(); S.money+=n; c6Cash(); msg(`${rec.name} : "${C6R(CULT.lines.money_yes)}"  +${n} $`,2.6); }

// ---------- a sale by hand (4.9). One budget per conversation ; three tries a day per person (no haggling forever)
function c6Sell(rec,p,price){ const C=C6CARD; if(rec.triesDay!==c6Day()){ rec.triesDay=c6Day(); rec.tries=0; }
  if(rec.tries>=3){ say(rec.name,['I said no. Come back tomorrow.']); return false; } rec.tries++;
  if(C.budget==null) C.budget=c6Budget(rec);
  const scripted=rec===C6TOBIN&&rec.state!=='member'&&price<=Math.max(C.budget,30);   // scene 2 : Tobin buys, and his first purchase fills his bar (E6-5)
  if(!scripted&&Math.random()>=saleChance(rec,p,price,C.budget)){ const L=price>C.budget?CULT.lines.refuse_budget:CULT.lines['refuse_'+rec.cls]; say(rec.name,[C6R(L)]); return false; }
  const got=Math.round(price*(1+c6PriceBonus())); S.money+=got; c6Cash(); cultXP(CULT.xp.sale_base+CULT.xp.sale_pct*price);
  const i=S.pieces.indexOf(p); if(i>=0) S.pieces.splice(i,1); rec.bought.push(p.no); rec.spent+=price;
  const gain=scripted?100:joinGain(rec,p,c6HeroStyle()); SFX.loot(); renderInv(); renderGoals();
  say(rec.name,[C6R(CULT.lines.buy),`<i>+${got} $ · ${p.name}</i>`],()=>c6Join(rec,gain)); return true; }
function c6Gift(rec,p){ const i=S.pieces.indexOf(p); if(i<0) return; S.pieces.splice(i,1); rec.bought.push(p.no); renderInv();
  if(rec.state==='member'){ rec.trust=Math.min(100,rec.trust+CULT.trust.gift_by_rarity[pieceInfo(p).r]+(pieceInfo(p).perk?10:0)); say(rec.name,[C6R(CULT.lines.gift),`<i>Trust ${Math.round(rec.trust)}</i>`]); }
  else say(rec.name,[C6R(CULT.lines.gift)],()=>c6Join(rec,joinGain(rec,p,c6HeroStyle())*CULT.join.gift_factor)); }
function c6Cash(){ renderMoney(); const e=$('money'); if(e){ e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); } }

// ---------- the look-at card (E on someone) and the sell list
{ const st=document.createElement('style'); st.textContent=
  '.c6p{position:fixed;padding:16px 20px;background:rgba(40,32,22,.94);border:2px dashed rgba(239,233,223,.35);outline:6px solid rgba(58,46,32,.95);color:#efe9df;font:15px Spectral,serif;pointer-events:none;display:none;z-index:30}'+
  '.c6p.on{display:block}.c6p h2{margin:0 0 2px;font:900 22px "Times New Roman",serif;letter-spacing:.18em;transform:scaleY(1.35);transform-origin:left;color:#e8d8b0}.c6p .s{opacity:.7;font-style:italic;margin:6px 0 8px}'+
  '.c6p .row{display:flex;justify-content:space-between;gap:16px}.c6p .k{display:inline-block;min-width:18px;padding:0 4px;border:1px solid rgba(239,233,223,.5);font:600 11px Cinzel,serif;text-align:center;margin-right:6px}'+
  '.c6p .bar{height:8px;background:rgba(0,0,0,.45);border:1px solid rgba(239,233,223,.3);margin:4px 0 8px}.c6p .bar i{display:block;height:100%;background:#d8c090}.c6p .bar.t i{background:#8ab8e8}'+
  '.c6p .sel{background:rgba(216,192,144,.18)}.c6p .dim{opacity:.45}.c6p table{border-collapse:collapse;width:100%}.c6p td{padding:2px 6px;font-size:14px}'+
  '#c6card{right:24px;top:50%;transform:translateY(-50%);width:340px}#c6menu{left:50%;top:50%;transform:translate(-50%,-50%);width:min(860px,94vw);max-height:84vh;overflow:hidden}'+
  '#c6menu .tabs span{margin-right:18px;font:700 13px Cinzel,serif;letter-spacing:.2em;opacity:.55}#c6menu .tabs span.on{opacity:1;color:#e8d8b0}'+
  '#c6ov{position:fixed;transform:translate(-50%,-100%);pointer-events:none;display:none;text-align:center;font:600 12px Cinzel,serif;letter-spacing:.12em;color:#efe9df;text-shadow:0 1px 2px #000;z-index:5}'+
  '#c6ov .bar{width:90px;height:6px;margin:3px auto 0;background:rgba(20,16,10,.7);border:1px dashed rgba(239,233,223,.45)}#c6ov .bar i{display:block;height:100%;background:#d8c090}#c6ov .bar.t i{background:#8ab8e8}'+
  '#money.pulse{animation:c6pulse .6s}@keyframes c6pulse{0%{transform:scale(1)}30%{transform:scale(1.25);filter:brightness(1.6)}100%{transform:scale(1)}}';
  document.head.appendChild(st);
  for(const id of['c6card','c6menu']){ const d=document.createElement('div'); d.id=id; d.className='c6p'; document.body.appendChild(d); }
  const o=document.createElement('div'); o.id='c6ov'; document.body.appendChild(o); }
UI.cult=null;   // null, 'card', 'sell', 'gift', 'menu'
let C6CARD={rec:null,sel:0,budget:null};
const C6ICON={warm:'⛨',style:'★',either:'⛨ ★'};
function c6StateWord(r){ return r.state==='member'?(r.doubt?'Member · <b style="color:#aaa">? Doubt</b>':'Member'):r.state==='interested'?'Interested':'Unknown'; }
function c6Bar(r,cls=''){ const m=r.state==='member'; return `<div class="bar ${m?'t':''} ${cls}"><i style="width:${Math.round(m?r.trust:r.join)}%"></i></div>`; }
function openCard(rec){ if(!rec) return; if(rec.banned){ say(rec.name,["Don't touch me. Guard!"]); return; }
  if(rec.state==='unknown'){ rec.state='interested'; cultXP(CULT.xp.interested); }   // 4.2 [DÉCIDÉ] : a conversation is enough to make him Interested
  C6CARD={rec,sel:0,budget:C6CARD.rec===rec?C6CARD.budget:null}; UI.cult='card'; c6Draw(); SFX.blip(); }
function closeCult(){ UI.cult=null; $('c6card').classList.remove('on'); $('c6menu').classList.remove('on'); }
function c6List(){ return S.pieces.filter(c6Sellable); }
function c6Draw(){ const r=C6CARD.rec, el=$('c6card'); if(!r) return; el.classList.add('on');
  let h=`<h2>${r.name}${r.talent?' <span style="color:#ffcf7a">★</span>':''}${r.doubt?' <span style="color:#aaa">?</span>':''}</h2><div class="s">${r.named?r.street:'of '+r.street} · ${C6WORD[r.cls]}</div>`;
  h+=`<div class="row"><span>${c6StateWord(r)}</span><span title="what he wants">${C6ICON[CULT.classes[r.cls].wants]}</span></div>`;
  h+=`<div class="row"><span style="opacity:.7">${r.state==='member'?'Trust':'Join'}</span><span>${Math.round(r.state==='member'?r.trust:r.join)} %</span></div>`+c6Bar(r);
  h+=`<div class="s" style="margin:0 0 6px">Human · ${C6STATS.map(k=>`${k[0].toUpperCase()+k.slice(1,4)} ${r.stats[k]}`).join(' · ')}${r.job?` · <b>${CULT.jobs[r.job].name}</b>`:''}</div>`;
  if(UI.cult==='card') h+=`<div><span class="k">1</span>Offer a piece</div><div><span class="k">2</span>Give a piece</div>`+(r.state==='member'?`<div><span class="k">3</span>Ask for money</div>`:`<div><span class="k">3</span>Talk</div>`)+`<div style="opacity:.6;margin-top:6px"><span class="k">Esc</span>Leave</div>`;
  else { const L=c6List(); if(!L.length) h+='<div class="s">Nothing in your bag to sell. (Pieces you wear or sacred pieces stay with you.)</div>';
    L.forEach((p,i)=>{ const v=pieceValue(p), pr=S.cult.prices[p.no]??v; h+=`<div class="row ${i===C6CARD.sel?'sel':''}"><span style="color:${RARITY[pieceInfo(p).r].c}">${p.name}</span><span>${UI.cult==='sell'?`${pr} $ <span style="opacity:.6">(value ${v})</span> · ${c6Hint(r,p,pr)}`:'gift'}</span></div>`; });
    h+=`<div style="opacity:.6;margin-top:8px"><span class="k">↑↓</span>piece ${UI.cult==='sell'?'<span class="k">←→</span>price ':''}<span class="k">E</span>${UI.cult==='sell'?'offer':'give'} <span class="k">Esc</span>back</div>`; }
  el.innerHTML=h; }
// what you read on his face, not the raw % (E6-11)
function c6Hint(r,p,price){ const ref=CULT.classes[r.cls].budget, c=saleChance(r,p,price,(ref[0]+ref[1])/2); return price>ref[1]?'<i>Won\'t</i>':c>.8?'<i>Eager</i>':c>.3?'<i>Unsure</i>':'<i>Won\'t</i>'; }
pitch=function(v){ const r=c6Rec(v); if(r) openCard(r); };   // E on a townsperson : the card (replaces the demo's instant join)
if(DUNMERE.npcs.tobin) DUNMERE.npcs.tobin.talk.act=()=>{ if(C6TOBIN.state==='unknown') say('Tobin',['Grey wool my whole life. How much?'],()=>openCard(C6TOBIN)); else openCard(C6TOBIN); };

// ---------- the P menu (4.12) : Members, Stock, SDF, Sharters. The town % shows only here (16.9). The world does not pause (E6-9)
let C6M={tab:0,sel:0};
const C6TABS=['MEMBERS','STOCK','SDF','SHARTERS'];
function c6StaffLimit(){ return CULT.staff.start_limit+CULT.staff.per_chapel_level*(S.chapelLevel||0); }
const c6Staff=()=>c6Members().filter(r=>r.job);
function c6JobBlock(rec,job){ const J=CULT.jobs[job]; if(!J) return 'no such job';
  if(J.needs==='workshop'&&S.st.base==='cave') return 'no workshop in the cave (6.1)'; if(J.needs==='mount') return 'needs a mount (later step)'; if(J.needs==='biome_building') return 'needs a building in a biome (later step)'; return null; }
function c6SetJob(rec,job){ if(!job){ rec.job=null; return; } const b=c6JobBlock(rec,job); if(b){ msg(`${CULT.jobs[job].name} : ${b}.`,2.4); return; }
  if(!rec.job&&c6Staff().length>=c6StaffLimit()){ msg(`Staff ${c6Staff().length} / ${c6StaffLimit()}. The cave can't hold more.`,2.6); return; }
  if(rec.trust<CULT.jobs[job].min_trust&&!c6TooMuch(rec,CULT.jobs[job].min_trust)) return;
  if(rec.state!=='member') return; rec.job=job; const v=c6Actor(rec); if(v) c6SendToWork(v,rec); msg(`${rec.name} : "${C6R(CULT.lines.job_ok)}" · ${CULT.jobs[job].name}`,2.4); }
function c6Rows(){ return S.cult.cit.filter(r=>r.state==='member'||(r.state==='interested'&&r.actor)).sort((a,b)=>(b.state==='member')-(a.state==='member')||b.trust-a.trust||b.join-a.join); }
function c6Status(r){ return r.arrestedUntil>=c6Day()?`Arrested${r.bailDue?' · bail '+CULT.trust.bail+' $':''}`:r.job?'Working':'Idle'; }
function c6MenuDraw(){ const el=$('c6menu'); el.classList.add('on'); const pct=townPct();
  let h=`<h2>SDF</h2><div class="tabs" style="margin:10px 0 10px">${C6TABS.map((t,i)=>`<span class="${i===C6M.tab?'on':''}">${i+1} ${t}</span>`).join('')}</div>`;
  if(C6M.tab===0){ const R=c6Rows(); C6M.sel=Math.max(0,Math.min(C6M.sel,R.length-1));
    h+=`<div class="row"><span>Dunmere : <b>${pct.toFixed(1)} %</b> SDF</span><span>${c6Members().length} members · Staff ${c6Staff().length} / ${c6StaffLimit()} · day ${S.cult.day+1}, ${String(S.cult.hour).padStart(2,'0')} h</span></div>`;
    if(!R.length) h+='<div class="s">Nobody yet. Talk to people (E), sell them a piece.</div>';
    const top=Math.max(0,C6M.sel-9); h+='<table>'+R.slice(top,top+12).map((r,k)=>{ const i=top+k; return `<tr class="${i===C6M.sel?'sel':''} ${r.state==='member'?'':'dim'}"><td>${r.name}${r.talent?' ★':''}${r.doubt?' ?':''}</td><td>Human</td><td>${r.state==='member'?(r.job?CULT.jobs[r.job].name:'—'):'Interested'}</td><td style="width:120px">${c6Bar(r)}</td><td>${Math.round(r.state==='member'?r.trust:r.join)}</td><td>${r.state==='member'?c6Status(r):''}</td><td style="opacity:.7">${C6WORD[r.cls]}</td></tr>`; }).join('')+'</table>';
    h+='<div style="opacity:.6;margin-top:10px"><span class="k">↑↓</span>member <span class="k">J</span>give a job <span class="k">C</span>call <span class="k">A</span>ask for money <span class="k">B</span>pay bail <span class="k">P</span>close</div>'; }
  else if(C6M.tab===1){ const L=S.pieces.filter(c6Sellable).concat(S.cult.stock); C6M.sel=Math.max(0,Math.min(C6M.sel,L.length-1));
    h+='<div class="s">Your sellers sell what is in the stock, at your prices. "Prices are yours to set." (4.9)</div>';
    if(!L.length) h+='<div class="s">Nothing to put in the stock. Sew something.</div>';
    h+=L.map((p,i)=>{ const v=pieceValue(p), pr=S.cult.prices[p.no]??v, inS=S.cult.stock.includes(p); return `<div class="row ${i===C6M.sel?'sel':''}"><span style="color:${RARITY[pieceInfo(p).r].c}">${p.name}</span><span>${pr} $ (value ${v}) · ${inS?'<b>IN STOCK</b>':'in your bag'}</span></div>`; }).join('');
    h+='<div style="opacity:.6;margin-top:10px"><span class="k">↑↓</span>piece <span class="k">←→</span>price <span class="k">E</span>stock / bag</div>'; }
  else if(C6M.tab===2) h+='<div class="s">SDF Fulfilled, the chapters and the meeting open with your chapel (4.7, 4.8 : a later step).</div>';
  else h+=c6SharterTab();
  el.innerHTML=h; }
function c6SharterTab(){ return '<div class="s">The Sharters leave you alone, for now.</div>'; }   // 17c fills this
function c6Call(rec){ const v=c6Actor(rec); if(!v){ msg(`${rec.name} stays at the Low market.`,2); return; }
  const d=dxz(v.pos,player.pos); if(d>90){ const a=player.h+Math.PI+RS(-.6,.6); for(let k=0;k<8;k++){ const x=player.pos.x+Math.sin(a)*14, z=player.pos.z+Math.cos(a)*14; if(!solidAt(x,z,.6)){ v.pos.set(x,hAt(x,z),z); break; } } }
  v.called=GAME.t+60; msg(`${rec.name} is coming.`,2); }
const C6JOBS=['seller','recruiter','thief','guard','tailor','driver','gatherer'];
function c6MenuKey(code){ const R=C6M.tab===0?c6Rows():S.pieces.filter(c6Sellable).concat(S.cult.stock);
  if(/^Digit[1-4]$/.test(code)){ C6M.tab=+code.slice(5)-1; C6M.sel=0; }
  else if(code==='ArrowUp') C6M.sel=Math.max(0,C6M.sel-1); else if(code==='ArrowDown') C6M.sel=Math.min(R.length-1,C6M.sel+1);
  else if(C6M.tab===0&&R[C6M.sel]){ const r=R[C6M.sel]; if(r.state!=='member'){ if(code==='KeyC') c6Call(r); }
    else if(code==='KeyJ'){ const i=r.job?C6JOBS.indexOf(r.job):-1; let nj=null; for(let k=i+1;k<C6JOBS.length;k++) if(!c6JobBlock(r,C6JOBS[k])){ nj=C6JOBS[k]; break; } if(nj) c6SetJob(r,nj); else { r.job=null; msg(`${r.name} : no job.`,1.6); } }
    else if(code==='KeyC') c6Call(r); else if(code==='KeyA') c6AskMoney(r);
    else if(code==='KeyB'&&r.bailDue){ if(S.money>=CULT.trust.bail){ S.money-=CULT.trust.bail; c6Cash(); r.bailDue=false; r.arrestedUntil=-1; msg(`Bail paid. ${r.name} is out.`,2.2); } else msg('Not enough money for the bail.',2); } }
  else if(C6M.tab===1&&R[C6M.sel]){ const p=R[C6M.sel], v=pieceValue(p), pr=S.cult.prices[p.no]??v;
    if(code==='ArrowLeft') S.cult.prices[p.no]=Math.max(1,Math.round(pr-Math.max(1,v*CULT.selling.price_step))); if(code==='ArrowRight') S.cult.prices[p.no]=Math.round(pr+Math.max(1,v*CULT.selling.price_step));
    if(code==='KeyE'){ const i=S.cult.stock.indexOf(p); if(i>=0){ S.cult.stock.splice(i,1); S.pieces.push(p); } else { S.pieces.splice(S.pieces.indexOf(p),1); S.cult.stock.push(p); } renderInv(); } }
  else if(C6M.tab===3) c6SharterKey(code);
  c6MenuDraw(); }
function c6SharterKey(code){}

// ---------- keys : P opens the menu ; the card and lists take their keys while open
{ const _ok=onKey; onKey=function(code,e){
  if(GAME.state==='play'&&!UI.dlg&&!UI.sewOpen){
    if(UI.cult==='menu'){ if(code==='KeyP'||code==='Escape'){ closeCult(); SFX.blip(); } else c6MenuKey(code); return; }
    if(UI.cult==='card'){ const r=C6CARD.rec;       if(code==='Digit1'||code==='Digit2'){ UI.cult=code==='Digit1'?'sell':'gift'; C6CARD.sel=0; c6Draw(); return; }
      if(code==='Digit3'){ closeCult(); if(r.state==='member') c6AskMoney(r); else say(r.name,[C6R(r.state==='interested'?CULT.lines.talk_interested:CULT.lines.talk_unknown),`<i>${C6ICON[CULT.classes[r.cls].wants]} ${CULT.classes[r.cls].wants==='warm'?'Warm, useful clothes.':CULT.classes[r.cls].wants==='style'?'Style.':'Warm or stylish, either.'}</i>`]); return; }
      if(code==='Escape') closeCult(); return; }
    if(UI.cult==='sell'||UI.cult==='gift'){ const r=C6CARD.rec, L=c6List(), p=L[C6CARD.sel];
      if(code==='Escape'){ UI.cult='card'; c6Draw(); return; }
      if(code==='ArrowUp') C6CARD.sel=Math.max(0,C6CARD.sel-1); if(code==='ArrowDown') C6CARD.sel=Math.min(L.length-1,C6CARD.sel+1);
      if(p&&UI.cult==='sell'){ const v=pieceValue(p), pr=S.cult.prices[p.no]??v; if(code==='ArrowLeft') S.cult.prices[p.no]=Math.max(1,Math.round(pr-Math.max(1,v*CULT.selling.price_step))); if(code==='ArrowRight') S.cult.prices[p.no]=Math.round(pr+Math.max(1,v*CULT.selling.price_step)); }
      if(p&&code==='KeyE'){ const mode=UI.cult; closeCult(); if(mode==='sell') c6Sell(r,p,S.cult.prices[p.no]??pieceValue(p)); else c6Gift(r,p); return; }
      c6Draw(); return; }
    if(code==='KeyP'&&!cam.cine){ UI.cult='menu'; C6M.sel=0; c6MenuDraw(); SFX.blip(); return; } }
  return _ok(code,e); }; }
{ const _hb=heroBusy; heroBusy=function(){ return !!UI.cult||_hb(); }; }

// ---------- the HUD says members (section 20), never followers
{ const _rl=renderLife; renderLife=function(){ _rl(); const f=$('fol'); if(f) f.textContent=`MEMBERS ${c6Members().length}`; }; }

// ---------- the bar over the head of the person you look at (16.9 [DÉCIDÉ] : only when you look at him)
const _c6v=V3(), _c6f=V3();
function c6Looked(){ camera.getWorldDirection(_c6f); let best=null, bd=1e9;
  const cand=FOLK.filter(v=>!v.dead&&v.cid!=null).map(v=>({p:v.pos,r:c6Rec(v)})); if(DUNMERE.npcs.tobin) cand.push({p:DUNMERE.npcs.tobin.g.position,r:C6TOBIN});
  for(const c of cand){ const d=dxz(c.p,player.pos); if(d>7) continue; _c6v.copy(c.p).sub(camera.position).normalize(); if(_c6v.dot(_c6f)<.85) continue; if(d<bd){ bd=d; best=c; } } return best; }
function c6Overhead(){ const el=$('c6ov'), L=GAME.state==='play'&&!UI.cult?c6Looked():null; if(!L||L.r.state==='unknown'){ el.style.display='none'; return; }
  _c6v.copy(L.p); _c6v.y+=2.25; _c6v.project(camera); if(_c6v.z>1){ el.style.display='none'; return; }
  el.style.display='block'; el.style.left=((_c6v.x+1)/2*innerWidth)+'px'; el.style.top=((1-_c6v.y)/2*innerHeight)+'px';
  const r=L.r; el.innerHTML=`${r.name}${r.talent?' <span style="color:#ffcf7a">★</span>':''}${r.doubt?' <span style="color:#aaa">?</span>':''} <span style="opacity:.8">${r.state==='interested'?C6ICON[CULT.classes[r.cls].wants]:''}</span>`+`<div class="bar ${r.state==='member'?'t':''}"><i style="width:${Math.round(r.state==='member'?r.trust:r.join)}%"></i></div>`; }

// ---------- members at work, visible where they work (4.3 [DÉCIDÉ]). They walk there ; far from the camera they are simply there
function c6Work(rec){ const j=rec.job; if(!j||rec.arrestedUntil>=c6Day()) return null;
  if(j==='seller') return V3(LOWMKT.x+RS(-4,4),0,LOWMKT.z+RS(-4,4)); if(j==='recruiter') return V3(PLAZA.x+RS(-8,8),0,PLAZA.z+RS(-8,8));
  if(j==='guard'){ const p=caveAt(RS(-3,3),-5); return V3(p.x,0,p.z); } if(j==='thief') return C6NIGHT()?V3(RS(-40,30),0,RS(82,106)):null; return null; }
function c6SendToWork(v,rec){ const w=c6Work(rec); if(!w) return; v.home=w; v.tgt=null; if(dxz(v.pos,camera.position)>90&&!solidAt(w.x,w.z,.5)) v.pos.set(w.x,hAt(w.x,w.z),w.z); }
{ const _uf=updateFolk; updateFolk=function(v,dt,t){ if(v.dead) return; const r=c6Rec(v);
  if(r&&v.called){ if(GAME.t>v.called){ v.called=0; v.home=v.home0||v.home; } else if(dxz(v.pos,player.pos)>2.5){ v.home0=v.home0||v.home.clone(); v.home=player.pos.clone(); v.tgt=player.pos.clone(); v.idle=0; } }
  else if(r&&r.state==='member'&&(GAME.t%5<dt)){ v.home0=v.home0||v.home.clone(); const w=c6Work(r); if(w&&dxz(v.home,w)>14) c6SendToWork(v,r); else if(!w&&v.home!==v.home0&&!r.job) v.home=v.home0; }
  return _uf(v,dt,t); }; }
const C6NIGHT=()=>S.cult.hour>=22||S.cult.hour<4;

// ---------- the cult's clock (E6-3) : 1 game hour = 30 s (3.1). It only drives the jobs ; the sky keeps its own dusk and night
function c6Tick(dt){ if(GAME.state!=='play') return; c6Overhead();
  S.cult.hourT+=dt; while(S.cult.hourT>=CULT.clock.hour_s){ S.cult.hourT-=CULT.clock.hour_s; S.cult.hour++; if(S.cult.hour>=24){ S.cult.hour=0; S.cult.day++; c6OnDay(); } c6OnHour(S.cult.hour); }
  if(UI.cult==='menu'&&(C6M.drawT=(C6M.drawT||0)+dt)>1){ C6M.drawT=0; c6MenuDraw(); } }
function c6OnDay(){ const d=c6Day();
  for(const r of S.cult.cit){ if(r.doubt&&d-r.doubtDay>=CULT.trust.doubt_clear_days) r.doubt=false;
    if(r.arrestedUntil>=0&&r.arrestedUntil<d){ if(r.bailDue){ r.trust=Math.max(0,r.trust-CULT.trust.bail_unpaid_loss); r.bailDue=false; msg(`${r.name} is out of the cells. Nobody paid his bail.`,3); } r.arrestedUntil=-1; } } }
function c6OnHour(h){ const J=CULT.jobs;
  for(const r of c6Staff()){ if(r.arrestedUntil>=c6Day()) continue; const fast=r.trust>=100?1.25:1;
    if(r.job==='seller'&&h>=J.seller.day_from&&h<J.seller.day_to&&S.cult.stock.length&&Math.random()<fast){ const p=C6R(S.cult.stock), price=S.cult.prices[p.no]??pieceValue(p);
      const pool=S.cult.cit.filter(o=>o.district===r.district&&o.state!=='member'&&!o.banned), c=C6R(pool); if(!c) continue;
      const mult=CULT.selling.seller_penalty*(1+(r.stats.selling-20)/200);
      if(Math.random()<saleChance(c,p,price,c6Budget(c),mult)){ S.cult.stock.splice(S.cult.stock.indexOf(p),1); S.money+=price; c6Cash(); c.bought.push(p.no); c.spent+=price; c6Join(c,joinGain(c,p,0));
        msg(`${r.name} sold ${p.name} to ${c.name} : +${price} $`,2.8); } }
    if(r.job==='recruiter'&&(h===10||h===16)){ const pool=S.cult.cit.filter(o=>o.state==='unknown'&&!o.banned), c=C6R(pool); if(c){ c.state='interested'; c.mark=c6Day()+1; cultXP(CULT.xp.interested); msg(`${r.name} found someone : ${c.name} of ${c.street} is Interested.`,2.6); } }
    if(r.job==='thief'&&h===23){ const ok=Math.random()*100<J.thief.base+r.trust/J.thief.trust_div;
      if(ok){ const n=C6I(J.thief.loot[0],J.thief.loot[1]); S.money+=n; c6Cash(); msg(`${r.name} came back from the night : +${n} $`,2.6); }
      else { r.arrestedUntil=c6Day()+J.thief.arrest_days; r.bailDue=true; msg(`${r.name} was caught by the Guard. Bail : ${CULT.trust.bail} $ (P, Members, B).`,3.4); } } } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); c6Tick(dt); }; }

// ---------- the 40 banners (4.16) : one grey banner turns SDF at each 2.5 %, from the Low up to the castle. The last one waits for the finale
const C6BAN=[];
{ const grey=new THREE.MeshLambertMaterial({map:bannerTex(false).map,alphaTest:.5,side:THREE.DoubleSide}), sdf=new THREE.MeshLambertMaterial({map:bannerTex(true).map,alphaTest:.5,side:THREE.DoubleSide});
  const poleM=new THREE.MeshLambertMaterial({color:0x3a2e22}), poleG=new THREE.CylinderGeometry(.06,.08,4.6,6), flagG=new THREE.PlaneGeometry(.9,2.2);
  const spots=[]; const add=(n,x0,x1,z0,z1)=>{ const L=[]; for(let i=0;i<n;i++) L.push(freeSpot(x0,x1,z0,z1)); L.sort((a,b)=>b[1]-a[1]); spots.push(...L); };
  add(12,-45,45,78,108); add(12,-28,28,-8,64); add(11,-26,26,-118,-30);
  for(const [x,z] of spots){ const y=hAt(x,z), pole=new THREE.Mesh(poleG,poleM); pole.position.set(x,y+2.3,z); scene.add(pole);
    const f=new THREE.Mesh(flagG,grey); f.position.set(x+.47,y+3.4,z); f.rotation.y=RS(0,6.28); scene.add(f); C6BAN.push({m:f,grey,sdf}); }
  if(POLE_FLAG) C6BAN.push({m:POLE_FLAG,grey:POLE_FLAG.material,sdf:null,flag:true});
  for(const b of BANNERS) C6BAN.push({m:b,grey:b.material,sdf:null,castle:true}); }
function c6Banners(pct){ const n=Math.min(C6BAN.length-1,Math.floor(pct/CULT.town.banner_step_pct+1e-9)); if(n===S.cult.banners) return; S.cult.banners=n;
  C6BAN.forEach((b,i)=>{ const on=i<n; if(b.sdf){ b.m.material=on?b.sdf:b.grey; } else { b.m.material.map=bannerTex(on).map; b.m.material.needsUpdate=true; } }); }

// ---------- test hook : ?cult-test checks the formulas of 4.2, 4.5, 4.9 (PASS / FAIL in the console)
if(new URLSearchParams(location.search).has('cult-test')){ const T=(n,a,b)=>console.log((Math.abs(a-b)<.01?'PASS':'FAIL')+' cult '+n+' : '+a+' (want '+b+')');
  const mid=c6MakeCit(-1,'square'); mid.talent=false; const poor=c6MakeCit(-2,'low'), rich=c6MakeCit(-3,'high');
  const unc={kind:'piece',r:1,no:-1,name:'t'}, rare={kind:'piece',r:2,no:-2,name:'t',q:.8,logo:false}, com={kind:'piece',r:0,no:-3,name:'t'};
  T('value uncommon',pieceValue(unc),30); T('value rare q.8 no logo',pieceValue(rare),160);
  T('chance mid ratio 1',saleChance(mid,unc,30,999),.75); T('chance mid ratio .8',saleChance(mid,unc,24,999),1); T('chance mid ratio 1.6',saleChance(mid,unc,48,999),0); T('chance over budget',saleChance(mid,unc,30,20),0);
  T('chance poor ratio 1',saleChance(poor,unc,30,999),.6); T('chance rich ratio 1',saleChance(rich,unc,30,999),.8333);
  T('join common',joinGain(mid,com,0),4); }

// ---------- probe : ?probe&cult runs a short scripted session (sell to Tobin, a job, a day of selling, the % events)
if(new URLSearchParams(location.search).has('cultprobe')) setTimeout(()=>{ try{
  const P=(...a)=>console.log('CULTPROBE',...a);
  const pc=(r,n)=>{ const p=newPiece('tuque',['cotton'],r,n); p.id='probe'; S.pieces.push(p); return p; };
  const a=pc(1,'Probe Tuque'); openCard(C6TOBIN); P('card open',UI.cult,C6TOBIN.state); closeCult();
  C6CARD={rec:C6TOBIN,sel:0,budget:30}; c6Sell(C6TOBIN,a,20); while(UI.dlg) nextLine(); P('tobin',C6TOBIN.state,'money',S.money,'members',c6Members().length,'fol',$('fol').textContent);
  c6SetJob(C6TOBIN,'seller'); P('job',C6TOBIN.job,'staff',c6Staff().length);
  for(let i=0;i<4;i++){ const p=pc(1,'Stock '+i); S.cult.prices[p.no]=20; S.pieces.splice(S.pieces.indexOf(p),1); S.cult.stock.push(p); }
  const m0=S.money; for(let h=0;h<16;h++) c6OnHour(8+h); P('after a day of selling : stock',S.cult.stock.length,'money +',S.money-m0);
  c6AskMoney(C6TOBIN); P('ask at trust 0 -> trust',C6TOBIN.trust,'doubt',C6TOBIN.doubt,'state',C6TOBIN.state);
  for(let i=0;i<16;i++){ const r=S.cult.cit[1+i]; r.join=99; c6Join(r,5); } P('pct',townPct().toFixed(2),'flags',JSON.stringify(S.cult.flags),'banners',S.cult.banners);
  UI.cult='menu'; c6MenuDraw(); P('menu has %',$('c6menu').textContent.slice(0,80)); closeCult();
}catch(e){ console.log('CULTPROBE FAIL',e.stack); } },3000);

// ----- 17b_guard.js
// ===================== 17b GUARD (build step 6) : heat stars, the King's Guard on patrol, who sees what, the chase, the arrest.
// Design document 3.5, 3.6 [DÉCIDÉ : 0 to 5 stars, killing a civilian = the maximum], 3.7, 5.3, 7.4. Numbers : data/guard.json.
// The chase steers around solids by itself : no pathfinding library (Recast needs Patrick's OK, E6-14).
const GUARD=await loadData('guard'); const GH=GUARD.heat, GSI=GUARD.sight, GG=GUARD.guard;
S.heat={stars:0,unseenT:0,lastPos:null,zone:'',closedDone:false,edictDone:false,seen:false};
const G6R=a=>a[Math.floor(Math.random()*a.length)];
const g6Night=()=>S.nightK>.55;   // the sky's night (E6-3) : the same edge the Blackwood uses

// ---------- the guards : grey plate, closed helm, a shock lance (7.4). Patrollers + a pool the dispatch sends in
const ROYALS=[];
function g6Make(kind){ const cap=kind==='captain', kn=kind==='knight';
  const g=makeFolk({skin:pickS(SKINS),hair:cap?0x9a968e:0x2a1d14,female:cap,hairStyle:cap?'short':'short',top:'armor',topC:cap?0x8a8478:0x6e6e72,tabard:cap?0x2e2e36:0x5e5e64,bottom:'armor',feet:'armor',hat:cap?null:'helm',hatC:0x6e6e72,build:'big',hgt:kn?1.14:1});
  compactRig(g); scene.add(g); g.visible=false; g.traverse(m=>{ if(m.isMesh) m.castShadow=true; });
  const lance=new THREE.Group(), shaft=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,2.5,6),new THREE.MeshLambertMaterial({color:0x3a3a40}));
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.06,.32,6),new THREE.MeshLambertMaterial({color:0x9ad8ff,emissive:0x5ab8ff,emissiveIntensity:1.4})); tip.position.y=1.4; lance.add(shaft,tip);
  if(kn){ shaft.scale.set(1.6,.6,1.6); tip.scale.set(2.2,2.6,.5); tip.material=new THREE.MeshLambertMaterial({color:0xb8b8c0}); }   // the knight's greatsword, roughly
  try{ inHand({g},lance); }catch(e){}
  const hp=kn?GUARD.knight.hp:cap?GUARD.captain.hp:GG.hp;
  const c={g,kind,pos:V3(),h:0,speed:0,hp,max:hp,state:'off',route:null,wp:0,slot:0,t:0,active:false,chasing:false,dead:false,hitOnce:false,warned:false,stillT:0,stuck:0,side:1,cd:0,alt:0};
  ROYALS.push(c); return c; }
const G6PATROL=[], G6POOL=[];
{ const P=GUARD.patrols, need=Math.max(...[P.day,P.night].map(L=>L.reduce((a,g)=>a+g.n,0)));
  for(let i=0;i<need;i++) G6PATROL.push(g6Make('guard'));
  for(let i=0;i<P.dispatch_pool;i++) G6POOL.push(g6Make(i<2?'knight':'guard'));
  G6POOL.push(g6Make('captain')); }
{ const _la=lookActors; lookActors=function(all){ const a=_la(all); for(const c of ROYALS) a.push(c.g); return a; }; }
function g6Place(c,x,z){ c.pos.set(x,hAt(x,z),z); c.g.position.copy(c.pos); }
// day : 2 + 2 ; night : 4 on the High Street + 2 in the Low (7.4)
let G6SHIFT=null;
function g6Shift(){ const night=g6Night(); if(G6SHIFT===night) return; G6SHIFT=night; const groups=GUARD.patrols[night?'night':'day']; let k=0;
  for(const c of G6PATROL){ c.route=null; if(!c.chasing){ c.active=false; c.g.visible=false; } }
  for(const gr of groups) for(let i=0;i<gr.n;i++){ const c=G6PATROL[k++]; if(!c) break; c.route=gr.route; c.slot=i; c.wp=0; if(!c.chasing){ c.active=true; c.state='patrol'; const [x,z]=gr.route[0]; g6Place(c,x+i*1.3,z+i*.8); } } }

// ---------- who sees : a guard's cone and range (30 m by day, 15 m at night), a civilian 12 m around, both need a clear line
function g6Los(a,b){ const dx=b.x-a.x, dz=b.z-a.z, L=Math.hypot(dx,dz), n=Math.ceil(L/1.5); for(let i=1;i<n;i++){ const k=i/n; if(insideSolid(a.x+dx*k,Math.max(a.y,b.y)+1.4,a.z+dz*k)) return false; } return true; }
function g6Sees(c){ if(!c.active||c.dead||player.dead) return false; const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz);
  if(c.chasing){ if(d>GSI.chaser_m) return false; }
  else { const R=g6Night()?GSI.guard_night_m:GSI.guard_day_m; if(d>R) return false; if(d>2&&(dx*Math.sin(c.h)+dz*Math.cos(c.h))/d<Math.cos(GSI.guard_cone_deg/2*Math.PI/180)) return false; }
  return g6Los(c.pos,player.pos); }
function g6CivSees(){ for(const v of FOLK){ if(v.dead) continue; const r=typeof c6Rec==='function'?c6Rec(v):null; if(r&&r.state==='member') continue;   // members look away
  if(dxz(v.pos,player.pos)<GSI.civilian_m&&g6Los(v.pos,player.pos)) return v; } return null; }

// ---------- stars
{ const hw=$('hpbar'); if(hw){ const d=document.createElement('div'); d.id='heat'; d.innerHTML='<span>★</span><span>★</span><span>★</span><span>★</span><span>★</span><i></i>'; hw.after(d); }
  const st=document.createElement('style'); st.textContent='#heat{display:none;margin:5px 0 2px;font:700 17px Cinzel,serif;letter-spacing:4px;color:rgba(239,233,223,.18);position:relative}#heat.on{display:block}#heat span.f{color:#e8d8b0;text-shadow:0 0 6px rgba(255,220,150,.5)}'+
    '#heat.seen span.f{color:#ffcf7a;animation:g6p .5s infinite alternate}@keyframes g6p{to{color:#fff}}#heat i{position:absolute;left:0;bottom:-3px;height:2px;background:#8ab8e8;width:0}';
  document.head.appendChild(st); }
function renderHeat(){ const e=$('heat'); if(!e) return; e.classList.toggle('on',S.heat.stars>0); e.classList.toggle('seen',S.heat.seen);
  e.querySelectorAll('span').forEach((s,i)=>s.classList.toggle('f',i<S.heat.stars)); e.querySelector('i').style.width=S.heat.seen?'0':(100-S.heat.unseenT/GH.decay_unseen_s*100)+'%'; }
function g6Whistle(){ try{ beep(2300,.14,'sine',.05,0,1); beep(1900,.2,'sine',.05,.16,1); }catch(e){} }   // 17.2 : the stars sound is a whistle
function heatAdd(n,max){ const was=S.heat.stars; S.heat.stars=max?GH.max_stars:Math.min(GH.max_stars,S.heat.stars+n); S.heat.unseenT=0; S.heat.lastPos=player.pos.clone();
  if(S.heat.stars>was){ g6Whistle(); if(was===0) msg(`<b style="color:#ffcf7a">${G6R(GUARD.barks.notice)}</b>`,2.2); }
  renderHeat(); g6Dispatch(); }
function heatSet(n){ S.heat.stars=Math.max(0,Math.min(GH.max_stars,n)); S.heat.unseenT=0; if(!S.heat.stars) for(const c of ROYALS) if(c.chasing){ c.chasing=false; c.state='search'; c.t=2; } renderHeat(); }
// an illegal act : it counts only if somebody sees it (3.6), except killing a civilian [DÉCIDÉ : always the maximum]
function crime(kind){ const g=GH.gains[kind]||1, watcher=ROYALS.find(g6Sees), civ=watcher?null:g6CivSees();
  if(kind==='kill_civilian'||kind==='kill_guard'){ heatAdd(0,true); return true; }
  if(!watcher&&!civ) return false;
  if(watcher){ watcher.chasing=true; watcher.state=S.heat.stars+g>1?'chase':'warn'; }
  heatAdd(g); return true; }

// ---------- dispatch : who runs after you, by stars (3.6)
function g6Dispatch(){ const want=GH.chasers_by_stars[S.heat.stars]||0; let n=ROYALS.filter(c=>c.chasing&&!c.dead).length; if(n>=want) return;
  const free=G6PATROL.filter(c=>c.active&&!c.chasing&&!c.dead).sort((a,b)=>dxz(a.pos,player.pos)-dxz(b.pos,player.pos));
  for(const c of free){ if(n>=want) break; if(dxz(c.pos,player.pos)>90) continue; c.chasing=true; c.state=S.heat.stars>1?'chase':'warn'; n++; }
  const pool=G6POOL.filter(c=>!c.active&&!c.dead&&(c.kind==='guard'||c.kind==='knight'&&S.heat.stars>=GH.knights_from||c.kind==='captain'&&S.heat.stars>=GH.captain_at));
  pool.sort((a,b)=>(b.kind==='captain')-(a.kind==='captain')||(b.kind==='knight')-(a.kind==='knight'));
  for(const c of pool){ if(n>=want&&c.kind!=='captain') break; const a=player.h+Math.PI+RS(-1.2,1.2);   // they come from behind you, out of the camera
    for(let k=0;k<10;k++){ const r=RS(32,44), x=player.pos.x+Math.sin(a+k*.4)*r, z=player.pos.z+Math.cos(a+k*.4)*r; if(hAt(x,z)>.5&&!solidAt(x,z,.6)){ g6Place(c,x,z); c.active=true; c.g.visible=true; c.chasing=true; c.state='chase'; c.hp=c.max; n++;
      if(c.kind==='captain') msg(`<b style="color:#ffcf7a">${GUARD.captain.name}</b> is here.`,3); break; } } } }

// ---------- one guard, every frame
const G6ANG=[0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6,-2.6];
function g6Steer(c,tx,tz,sp,dt){ const dx=tx-c.pos.x, dz=tz-c.pos.z, d=Math.hypot(dx,dz); if(d<.05) return d; const base=Math.atan2(dx,dz);
  let h=base; for(const o of G6ANG){ const a=base+o*c.side, px=c.pos.x+Math.sin(a)*1.3, pz=c.pos.z+Math.cos(a)*1.3; if(!solidAt(px,pz,.45)&&hAt(px,pz)>-.2){ h=a; break; } }
  c.h+=angDiff(h,c.h)*Math.min(1,dt*8); const ox=c.pos.x, oz=c.pos.z, st=Math.min(sp*dt,d);
  c.pos.x+=Math.sin(c.h)*st; c.pos.z+=Math.cos(c.h)*st; collide(c.pos,.45);
  if(Math.hypot(c.pos.x-ox,c.pos.z-oz)<st*.3){ c.stuck+=dt; if(c.stuck>.7){ c.side=-c.side; c.stuck=0; } } else c.stuck=0;
  c.speed=sp; return d; }
function g6Run(c){ const k=c.kind==='knight'?GUARD.knight.speed_mult:c.kind==='captain'?GUARD.captain.speed_mult:1; return MV.run_mps*GG.run_pct_of_hero/100*k; }
function g6Hit(c){ const shock=S.heat.stars>=GG.shock_from_stars&&(c.alt++%2===1)&&c.kind!=='knight';
  const n=c.kind==='knight'?GUARD.knight.sword:c.kind==='captain'?(shock?GUARD.captain.shock:GUARD.captain.lance):shock?GG.shock:GG.lance;
  c.pos.x+=Math.sin(c.h)*.25; c.pos.z+=Math.cos(c.h)*.25; SFX.punch();
  if(dxz(c.pos,player.pos)<GG.reach_m+.4&&hurtPlayer(n,c.pos)){ player.byGuard=GAME.t; if(shock){ try{ addEffect('shock',{s:GG.shock_s}); }catch(e){} } } }
function g6Update(c,dt,t){ if(!c.active) return; if(c.dead){ c.t-=dt; if(c.t<=0){ humRevive(c.g); c.dead=false; c.hp=c.max; c.active=false; c.g.visible=false; c.chasing=false; G6SHIFT=null; } return; }
  const camD=dxz(c.pos,camera.position); c.speed=0;
  if(c.state==='patrol'&&c.route){ if(camD>160){ c.g.visible=false; return; } const P=c.route, [wx,wz]=P[c.wp], ox=(c.slot%2?1:-1)*.9*Math.ceil(c.slot/2), oz=-1.4*Math.floor(c.slot/2);
    if(g6Steer(c,wx+ox,wz+oz,GG.walk_mps,dt)<1.4) c.wp=(c.wp+1)%P.length;
    if(S.heat.stars>0&&g6Sees(c)){ c.chasing=true; c.state='chase'; } }
  else if(c.state==='warn'){ const d=dxz(c.pos,player.pos);   // 1 star : one guard asks you to stop, then hits (3.6)
    if(d>3) g6Steer(c,player.pos.x,player.pos.z,GG.walk_mps*1.6,dt); else { if(!c.warned){ c.warned=true; c.t=GG.warn_s; c.stillT=0; say('Royal Guard',[G6R(GUARD.barks.warn)]); }
      c.h+=angDiff(Math.atan2(player.pos.x-c.pos.x,player.pos.z-c.pos.z),c.h)*Math.min(1,dt*6); }
    if(c.warned&&!UI.dlg){ c.t-=dt; if(Math.hypot(player.vx||0,player.vz||0)<GG.warn_still_mps) c.stillT+=dt;
      if(c.t<=0){ if(c.stillT>=GG.warn_s*.8){ msg(G6R(GUARD.barks.let_go),2.6); c.warned=false; heatSet(0); } else { c.state='chase'; c.warned=false; } } } }
  else if(c.state==='chase'){ const sees=g6Sees(c), tgt=sees?player.pos:S.heat.lastPos||player.pos; if(sees) S.heat.lastPos=player.pos.clone();
    const d=g6Steer(c,tgt.x,tgt.z,g6Run(c),dt);
    if(sees&&dxz(c.pos,player.pos)<GG.reach_m&&!player.dead){ c.state='wind'; c.t=GG.wind_s*(c.kind==='knight'?1.5:1); }
    else if(!sees&&d<2){ c.state='search'; c.t=GG.search_s; } }
  else if(c.state==='wind'){ c.t-=dt; c.h+=angDiff(Math.atan2(player.pos.x-c.pos.x,player.pos.z-c.pos.z),c.h)*Math.min(1,dt*8); if(c.t<=0){ g6Hit(c); c.state='recover'; c.t=GG.recover_s; } }
  else if(c.state==='recover'){ c.t-=dt; if(c.t<=0) c.state=S.heat.stars?'chase':'search'; }
  else if(c.state==='search'){ c.t-=dt; c.h+=dt*1.4; if(S.heat.stars&&g6Sees(c)){ c.chasing=true; c.state='chase'; } else if(c.t<=0){ c.chasing=false; c.state='return'; } }
  else if(c.state==='return'){ if(G6POOL.includes(c)){ if(camD>50||!S.heat.stars){ c.active=false; c.g.visible=false; c.state='off'; } else g6Steer(c,c.pos.x+1,c.pos.z,GG.walk_mps,dt); }
    else if(c.route){ const [x,z]=c.route[c.wp]; if(g6Steer(c,x,z,GG.walk_mps,dt)<2) c.state='patrol'; } else { c.active=false; c.g.visible=false; } }
  if(dxz(c.pos,c.route?V3(c.route[0][0],0,c.route[0][1]):c.pos)>GG.leash_m&&!S.heat.stars){ c.state='return'; }
  c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.rotation.y=c.h; c.g.visible=camD<110;
  if(c.g.visible){ farFolk(c.g,camD); animFolk(c.g,c.speed,dt,t); } }

// ---------- every frame : guards, star decay, closed zones, the Rag Edict
function g6Tick(dt){ if(GAME.state!=='play') return; g6Shift(); const t=GAME.t;
  for(const c of ROYALS) g6Update(c,dt,t);
  const H=S.heat; H.seen=H.stars>0&&ROYALS.some(c=>c.chasing&&g6Sees(c));
  if(H.stars>0){ if(H.seen) H.unseenT=0; else { H.unseenT+=dt; if(H.unseenT>=GH.decay_unseen_s){ H.stars--; H.unseenT=0; if(!H.stars){ heatSet(0); msg('The Guard lost you.',2.2); } } }
    if(!H.seen&&inCave(player.pos.x,player.pos.z)){ heatSet(0); msg('Home. Nobody saw you come in.',2.4); }   // entering one of your buildings unseen : 0 stars (3.6)
    if((H.dispT=(H.dispT||0)+dt)>2){ H.dispT=0; g6Dispatch(); } }
  // closed zone (the High Street at night) and the Rag Edict (SDF on the High Street from 50 %) : once per passage, if someone sees
  const z=zoneName(player.pos); if(z!==H.zone){ H.zone=z; H.closedDone=false; H.edictDone=false; if(z==='THE HIGH STREET'&&g6Night()) msg(GUARD.barks.closed,2.4); }
  if(z==='THE HIGH STREET'){ if(g6Night()&&!H.closedDone&&crime('closed_zone')) H.closedDone=true;
    const sdf=S.wear||Object.keys(S.worn||{}).length; if(S.cult&&S.cult.flags.ragEdict&&sdf&&!H.edictDone&&crime('edict_logo')){ H.edictDone=true; msg(GUARD.barks.edict,2.6); } }
  if((H.uiT=(H.uiT||0)+dt)>.25){ H.uiT=0; renderHeat(); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); g6Tick(dt); }; }

// ---------- fists on people : civilians, guards (and the Sharters, 17c, through G6HIT). The demo's strike only sees creatures
const G6HIT=[];
function g6InReach(p,sw){ const F=CB.fists, dx=p.x-player.pos.x, dz=p.z-player.pos.z, d=Math.hypot(dx,dz); if(d>F.reach_m+.3) return false;
  return (dx*Math.sin(player.h)+dz*Math.cos(player.h))/(d||1)>=Math.cos(F.arc_deg*Math.PI/180)||d<1.2; }
function g6Dmg(sw){ return heroHitDamage({def:0},Math.random()<heroCritChance(),sw.mult||1); }
function g6Fx(p,dmg){ const hp=p.clone().add(V3(0,1.3,0)); sparks(hp,18,0xffd8a0,6); dmgNum(hp,dmg); SFX.hit(); HITSTOP=HF.hitstop_frames*STEP; }
{ const _st=strike; strike=function(sw){ const r=_st(sw); if(!sw||GAME.state!=='play') return r;
  for(const c of ROYALS){ if(!c.active||c.dead||sw.hit.has(c)||!g6InReach(c.pos,sw)) continue; sw.hit.add(c); const dmg=g6Dmg(sw); c.hp-=dmg; g6Fx(c.pos,dmg);
    if(!c.hitOnce){ c.hitOnce=true; heatAdd(GH.gains.hit_guard); } c.chasing=true; if(c.state!=='wind') c.state='chase';
    if(c.hp<=0){ c.dead=true; c.t=90; humDie(c.g); if(c.kind==='captain'){ c.dead=false; c.active=false; c.g.visible=false; heatSet(0); cultXP&&cultXP(500); msg(`${GUARD.captain.name} pulls back. "Not today, Ragstitch."`,3.4); } else heatAdd(0,true); } }   // Berry retreats when beaten in town (7.4)
  for(const v of FOLK){ if(v.dead||sw.hit.has(v)||!g6InReach(v.pos,sw)) continue; sw.hit.add(v); const dmg=g6Dmg(sw); v.hp=(v.hp??GUARD.civilians.hp)-dmg; g6Fx(v.pos,dmg);
    v.tgt=V3(v.pos.x*2-player.pos.x,0,v.pos.z*2-player.pos.z); v.idle=0;   // he runs
    if(v.hp<=0){ v.dead=true; humDie(v.g); const rec=typeof c6Rec==='function'?c6Rec(v):null; if(rec){ rec.state='dead'; rec.banned=true; if(typeof c6PctCheck==='function') c6PctCheck(); } crime('kill_civilian'); setTimeout(()=>{ v.g.visible=false; },20000); }
    else crime('hit_civilian'); }
  for(const f of G6HIT) f(sw);
  return r; }; }

// ---------- pickpocket (3.7) : from behind, once a day per person. Seen = +1 star, and he never joins (4.1)
{ const _in=interactions; interactions=function(){ const L=_in(); if(GAME.state!=='play') return L;
  for(const v of FOLK){ if(v.dead) continue; const d=dxz(v.pos,player.pos); if(d>2.1) continue; const rec=typeof c6Rec==='function'?c6Rec(v):null; if(rec&&rec.state==='member') continue;
    const bx=player.pos.x-v.pos.x, bz=player.pos.z-v.pos.z; if((bx*Math.sin(v.h)+bz*Math.cos(v.h))/(d||1)>-.4) continue;   // only from behind
    const i=L.findIndex(o=>Math.abs(o.d-d)<1e-6&&/^Talk to /.test(o.label)); if(i>=0) L.splice(i,1);
    L.push({d,label:`Pickpocket ${v.name}`,act:()=>g6Pickpocket(v,rec)}); }
  L.sort((a,b)=>a.d-b.d); return L; }; }
function g6Pickpocket(v,rec){ const day=S.cult?S.cult.day:0; if(v.picked===day){ msg('Empty pockets. You already looked.',1.8); return; } v.picked=day;
  const R=GUARD.civilians.pickpocket[v.cls==='poor'?'low':v.cls==='mid'?'square':'high'], n=R[0]+Math.floor(Math.random()*(R[1]-R[0]+1));
  S.money+=n; if(typeof c6Cash==='function') c6Cash(); else renderMoney(); SFX.blip(); msg(`+${n} $`,1.6);
  if(crime('pickpocket')){ if(rec) rec.banned=true; say(v.name,['Hey! Thief!']); } }

// ---------- the arrest (3.5) : beaten with stars = a night in the King's cells, out in the Low at dawn, the bag lost (Easy, E6-10)
{ const _die=die; die=function(){ if(!(S.heat.stars>0||GAME.t-(player.byGuard||-99)<3)) return _die(); g6Arrest(); }; }
function g6Arrest(){ player.dead=true; humDie(player.g); msg(GUARD.barks.arrest,2.2); setTimeout(()=>fade(true),900);
  setTimeout(()=>{ const lost=[]; for(const k of Object.keys(S.mat)) if(S.mat[k]>0){ lost.push(`${FABRICS[k]?FABRICS[k].n:k} ×${S.mat[k]}`); S.mat[k]=0; }
    for(const p of S.pieces.filter(p=>typeof c6Sellable==='function'?c6Sellable(p):false)){ S.pieces.splice(S.pieces.indexOf(p),1); lost.push(p.name); }
    if(GUARD.arrest.mode==='hard'){ const m=Math.round(S.money*GUARD.arrest.hard_money_pct/100); S.money-=m; lost.push(m+' $'); }
    heatSet(0); for(const c of ROYALS){ c.chasing=false; c.hitOnce=false; c.warned=false; if(G6POOL.includes(c)){ c.active=false; c.g.visible=false; c.state='off'; } else c.state='return'; }
    for(let k=0;k<30;k++){ const x=LOWMKT.x+RS(-12,12), z=LOWMKT.z+RS(9,16); if(!solidAt(x,z,.6)&&hAt(x,z)>1){ player.pos.set(x,hAt(x,z),z); break; } }
    S.nightTarget=0; if(S.cult){ S.cult.day++; S.cult.hour=6; S.cult.hourT=0; if(typeof c6OnDay==='function') c6OnDay(); }
    humRevive(player.g); player.dead=false; S.hp=STATS_READY?heroMaxHp():100; renderLife(); renderInv(); renderMoney(); fade(false);
    say('',[`<i>${GUARD.barks.cell}</i>`,`<i>${GUARD.barks.wake}</i>`+(lost.length?`<br><small>Taken : ${lost.join(', ')}</small>`:'')]); },2600); }

// ---------- test hooks : ?heat=N starts with N stars ; ?guardprobe runs a short check in the console
{ const q=new URLSearchParams(location.search); if(q.has('heat')) setTimeout(()=>heatAdd(+q.get('heat')||1),1500); }
if(new URLSearchParams(location.search).has('guardprobe')) setTimeout(()=>{ try{ const P=(...a)=>console.log('GUARDPROBE',...a);
  P('patrol actors',G6PATROL.length,'pool',G6POOL.length,'active',ROYALS.filter(c=>c.active).length);
  player.pos.set(0,hAt(0,38),38); heatAdd(2); P('stars',S.heat.stars,'chasers',ROYALS.filter(c=>c.chasing).length,'hud',$('heat').className);
  __sdf.sim(60*8); P('after 8 s : stars',S.heat.stars,'nearest chaser m',Math.min(...ROYALS.filter(c=>c.chasing).map(c=>dxz(c.pos,player.pos))).toFixed(1),'hp',S.hp);
  heatSet(0); player.pos.set(-545,hAt(-545,-130),-130); heatAdd(1); for(const c of ROYALS) c.chasing=false; __sdf.sim(60); P('cave unseen -> stars',S.heat.stars);
  S.mat.cotton=3; heatAdd(3); S.hp=1; player.iframe=0; player.hitTimes=[]; P('hurt ok',hurtPlayer(50,player.pos)); setTimeout(()=>P('arrest : dead',player.dead,'stars',S.heat.stars,'zone',zoneName(player.pos),'cotton',S.mat.cotton,'card',UI.dlg?UI.dlg.lines.join(' | '):''),4000);
}catch(e){ console.log('GUARDPROBE FAIL',e.stack); } },3500);

// ----- 17c_sharters.js
// ===================== 17c SHARTERS (build step 6) : the thieves of the Low (5.3, 5.4 [DÉCIDÉ : they rob passers-by, your stock, your sellers ;
// the three protections are all kept]). Their threat once your first member joins, groups at night in the Low that take 5 % of your money
// and run, and from 10 % of the town the nightly roll on your stock and your sellers. Numbers : data/guard.json, block "sharters".
const SHX=GUARD.sharters, SHARTERS=[];
function sh6Make(){ const g=makeFolk({skin:pickS(SKINS),hair:0x2a1d14,top:'tunic',topC:0x5a4a3a,fab:'twill',ragged:true,cloak:0x4a3e30,hat:'hood',hatC:0x3a3028,bottom:'hose',botC:0x2a2420,feet:'boots',build:'thin'});
  compactRig(g); scene.add(g); g.visible=false; g.traverse(m=>{ if(m.isMesh) m.castShadow=true; });
  const coin=new THREE.Mesh(new THREE.TorusGeometry(.05,.018,6,10),new THREE.MeshLambertMaterial({color:0xb89a58,emissive:0x5a4a20})); coin.position.set(0,1.25,.2); g.add(coin);   // the Holed Coin on its cord
  const c={g,pos:V3(),h:0,speed:0,hp:SHX.hp,state:'off',t:0,cd:0,stolen:0,active:false,side:1,stuck:0}; SHARTERS.push(c); return c; }
for(let i=0;i<3;i++) sh6Make();
{ const _la=lookActors; lookActors=function(all){ const a=_la(all); for(const c of SHARTERS) a.push(c.g); return a; }; }
S.sharters={nextNight:0,threat:false,threatT:-1,weeksPaid:0};
const sh6Week=()=>Math.floor((S.cult?S.cult.day:0)/7);
function sh6Protected(){ return S.cult.padlock||S.cult.paidWeek===sh6Week()||(typeof c6Staff==='function'&&c6Staff().some(r=>r.job==='guard')); }

// ---------- spawning : a group of 2 or 3 at night in the Low, out of the camera ; one collector for the threat
function sh6Spawn(n,state){ let k=0; for(const c of SHARTERS){ if(c.active||k>=n) continue; const a=player.h+Math.PI+RS(-1,1);
  for(let j=0;j<10;j++){ const r=RS(20,28), x=player.pos.x+Math.sin(a+j*.5)*r, z=player.pos.z+Math.cos(a+j*.5)*r; if(hAt(x,z)>1&&!solidAt(x,z,.6)){ c.pos.set(x,hAt(x,z),z); c.active=true; c.g.visible=true; c.hp=SHX.hp; c.state=state; c.t=0; c.cd=RS(.5,1.5); c.stolen=0; k++; humRevive(c.g); break; } } } return k; }
function sh6Run(c,tx,tz,sp,dt){ return g6Steer(c,tx,tz,sp,dt); }
function sh6Update(c,dt,t){ if(!c.active) return; const d=dxz(c.pos,player.pos);
  if(c.state==='dead'){ c.t-=dt; if(c.t<=0){ c.active=false; c.g.visible=false; } return; }
  if(c.state==='collect'){ if(d>2.4) sh6Run(c,player.pos.x,player.pos.z,3.2,dt); else { c.state='leave'; c.t=12; say('A Sharter',[...SHX.threat]); S.sharters.threat=true; } }
  else if(c.state==='rob'){ c.cd-=dt; if(d>1.5) sh6Run(c,player.pos.x,player.pos.z,4.6,dt);
    else if(c.cd<=0){ c.cd=1.6; SFX.slash();
      if(!SHARTERS.some(o=>o.stolen)&&S.money>0){ const n=Math.max(1,Math.round(S.money*SHX.steal_money_pct/100)); S.money-=n; c.stolen=n; renderMoney(); msg(`A Sharter cut your purse : -${n} $`,2.4); for(const o of SHARTERS) if(o.active&&o.state==='rob'){ o.state='flee'; o.t=14; } }
      else if(hurtPlayer(SHX.knife,c.pos)) player.bySharter=GAME.t; } }
  else if(c.state==='flee'||c.state==='leave'){ c.t-=dt; const ax=c.pos.x*2-player.pos.x, az=c.pos.z*2-player.pos.z; sh6Run(c,ax,az,c.state==='flee'?5.2:1.6,dt);
    if(c.t<=0||d>55){ c.active=false; c.g.visible=false; c.state='off'; } }
  c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.rotation.y=c.h; const cd=dxz(c.pos,camera.position); farFolk(c.g,cd); animFolk(c.g,c.speed,dt,t); c.speed=0; }
// hitting a Sharter is self-defence, not a crime (E6-13). Beaten : he drops what he took, and a little more
G6HIT.push(sw=>{ for(const c of SHARTERS){ if(!c.active||c.state==='dead'||sw.hit.has(c)||!g6InReach(c.pos,sw)) continue; sw.hit.add(c); const dmg=g6Dmg(sw); c.hp-=dmg; g6Fx(c.pos,dmg);
  if(c.state==='collect'||c.state==='leave'){ c.state='rob'; }
  if(c.hp<=0){ c.state='dead'; c.t=15; humDie(c.g); const n=c.stolen+SHX.loot[0]+Math.floor(Math.random()*(SHX.loot[1]-SHX.loot[0]+1)); S.money+=n; c.stolen=0; if(typeof c6Cash==='function') c6Cash(); msg(`The Sharter drops his purse : +${n} $`,2.4); }
  else if(c.state==='rob'&&c.hp<SHX.hp*.5){ c.state='flee'; c.t=10; } } });

// ---------- every frame
function sh6Tick(dt){ if(GAME.state!=='play') return; const t=GAME.t, X=S.sharters;
  for(const c of SHARTERS) sh6Update(c,dt,t);
  // the threat (5.4) : the first time you are in the Low after your first member joins, a collector comes to say how it works
  if(!X.threat&&S.cult&&S.cult.cit.some(r=>r.state==='member')&&zoneName(player.pos)==='THE LOW'&&!UI.dlg&&!SHARTERS.some(c=>c.active)){ if(X.threatT<0) X.threatT=t+8; else if(t>X.threatT) sh6Spawn(1,'collect'); }
  // at night in the Low, now and then a group (5.3 : groups of 2 to 4, at night, in the Low)
  if(g6Night()&&zoneName(player.pos)==='THE LOW'&&t>X.nextNight&&!SHARTERS.some(c=>c.active)&&!UI.dlg&&!player.dead){ X.nextNight=t+RS(90,160);
    const n=SHX.night_group[0]+Math.floor(Math.random()*(SHX.night_group[1]-SHX.night_group[0]+1)); if(sh6Spawn(n,'rob')) msg('Footsteps behind you…',2); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); sh6Tick(dt); }; }

// ---------- the nightly roll on your stock and your sellers (from 10 % of the town). Any one protection : 1 in 100
{ const _od=c6OnDay; c6OnDay=function(){ _od(); if(townPct()<SHX.from_pct) return; const ch=sh6Protected()?SHX.protected_chance:SHX.stock_chance;
  if(S.cult.stock.length&&Math.random()<ch){ const n=Math.min(S.cult.stock.length,SHX.stock_pieces[0]+Math.floor(Math.random()*(SHX.stock_pieces[1]-SHX.stock_pieces[0]+1)));
    const gone=S.cult.stock.splice(0,n).map(p=>p.name); toast(1,'The Sharters were in your stock',gone.join(', ')); }
  const sellers=c6Staff().filter(r=>r.job==='seller'); if(sellers.length&&!S.cult.chapters?.us_and_them&&Math.random()<ch){ const r=sellers[Math.floor(Math.random()*sellers.length)];
    r.trust=Math.max(0,r.trust-SHX.seller_trust_loss); const lost=S.cult.stock.splice(0,S.cult.stock.length).length; msg(`The Sharters robbed ${r.name}${lost?` : ${lost} pieces gone`:''}. Trust -${SHX.seller_trust_loss}.`,3.4); } }; }

// ---------- the three protections : a Padlock at Gideon's Machine Stall, a member posted as Guard, or the weekly payment (P menu)
if(DUNMERE.npcs.gideon){ const g=DUNMERE.npcs.gideon; addInteract({pos:g.talk.pos,r:2.4,label:()=>`Buy a Padlock (${SHX.padlock_price} $)`,when:()=>S.sharters.threat&&!S.cult.padlock,
  act:()=>{ if(S.money<SHX.padlock_price){ say('Gideon Thrupp',[`${SHX.padlock_price}. Not a coin less. Sharters don't do discounts either.`]); return; } S.money-=SHX.padlock_price; S.cult.padlock=true; c6Cash(); say('Gideon Thrupp',['There. Iron. Let them chew on that.']); }}); }
c6SharterTab=function(){ const w=sh6Week(), paid=S.cult.paidWeek===w, gs=c6Staff().filter(r=>r.job==='guard').map(r=>r.name);
  return `<div class="s">${S.sharters.threat?'The Sharters run the Low. From 10 % of Dunmere they come for your stock and your sellers (1 night in 10).':'Nobody has come asking for money. Yet.'}</div>`+
   `<div class="row"><span>Padlock on your stock</span><span>${S.cult.padlock?'<b>yes</b>':`no · Gideon's Machine Stall, ${SHX.padlock_price} $`}</span></div>`+
   `<div class="row"><span>A member posted as Guard</span><span>${gs.length?'<b>'+gs.join(', ')+'</b>':'nobody'}</span></div>`+
   `<div class="row"><span>Paid this week (${SHX.weekly_payment} $)</span><span>${paid?'<b>yes</b>':'no'}</span></div>`+
   `<div class="row"><span>Protected</span><span>${sh6Protected()?'<b>yes · 1 night in 100</b>':'<b style="color:#e88">no</b>'}</span></div>`+
   (S.sharters.threat&&!paid?`<div style="opacity:.6;margin-top:10px"><span class="k">W</span>pay the Sharters ${SHX.weekly_payment} $ for this week</div>`:''); };
c6SharterKey=function(code){ if(code==='KeyW'&&S.sharters.threat&&S.cult.paidWeek!==sh6Week()){ if(S.money<SHX.weekly_payment){ msg('Not enough money.',1.8); return; } S.money-=SHX.weekly_payment; S.cult.paidWeek=sh6Week(); S.sharters.weeksPaid++; c6Cash(); msg('Paid. The Low leaves your rags alone this week.',2.4); } };
if(new URLSearchParams(location.search).has('sharterprobe')) setTimeout(()=>{ try{ const P=(...a)=>console.log('SHPROBE',...a);
  C6TOBIN.state='member'; player.pos.set(0,hAt(0,96),96); __sdf.sim(60*10); P('threat collector active',SHARTERS.filter(c=>c.active).map(c=>c.state).join(','),'dlg',!!UI.dlg);
  while(UI.dlg) nextLine(); P('threat',S.sharters.threat); S.nightTarget=1; S.nightK=1; S.sharters.nextNight=0; for(const c of SHARTERS){ c.active=false; c.g.visible=false; } S.money=200;
  __sdf.sim(60*12); P('night group',SHARTERS.filter(c=>c.active).map(c=>c.state).join(','),'money',S.money);
  S.cult.flags={}; for(let i=1;i<40;i++) S.cult.cit[i].state='member'; P('pct',townPct().toFixed(1)); S.cult.stock.push(newPiece('tuque',['cotton'],1,'A'),newPiece('tuque',['cotton'],1,'B')); SHX.stock_chance=1; c6OnDay(); P('stock after roll',S.cult.stock.length);
  UI.cult='menu'; C6M.tab=3; c6MenuDraw(); P('tab',$('c6menu').textContent.slice(30,140)); closeCult();
}catch(e){ console.log('SHPROBE FAIL',e.stack); } },3500);

// ----- 17d_cult_more.js
// ===================== 17d CULT, the rest of step 6 : custom orders (4.13), jumps (4.6), the 11 chapters of SDF Fulfilled and the weekly
// meeting (4.7, 4.8 : the engine ; their buttons wait for the chapel, step 7), grades, the chapter effects in the formulas. Numbers : data/cult.json.
S.cult.orders=[]; S.cult.chapters=S.cult.chapters||{}; S.cult.sold={}; S.cult.writing=null; S.cult.meetingWeek=-1;
const c7Week=()=>Math.floor(S.cult.day/7), c7Ch=k=>!!S.cult.chapters[k];
const c7Level=()=>Math.floor((S.cult.xp||0)/100);   // no player level yet : 100 XP a level until a later step gives the real one (E6-18)

// ---------- remember who bought what (for orders and jumps)
{ const _s=c6Sell; c6Sell=function(rec,p,price){ const o=S.cult.orders.find(o=>o.cid===rec.id&&!o.done&&o.id===p.id);
  if(o){ const i=S.pieces.indexOf(p); if(i>=0) S.pieces.splice(i,1); const pay=Math.round(pieceValue(p)*CULT.orders.pay_mult); S.money+=pay; c6Cash(); o.done=true; rec.bought.push(p.no); S.cult.sold[p.no]={p,cid:rec.id};
    renderInv(); say(rec.name,['Exactly what I asked for.',`<i>Order delivered : +${pay} $</i>`],()=>c6Join(rec,CULT.orders.join_gain)); return true; }
  const ok=_s(rec,p,price); if(ok) S.cult.sold[p.no]={p,cid:rec.id}; return ok; }; }

// ---------- custom orders (4.13) : someone asks for a piece ; 3 days ; delivered in person (E on him, Offer)
function c7OrderRoll(){ const O=CULT.orders; if(Math.random()>=Math.min(O.max,O.base_chance+O.per_level*c7Level())) return;
  const kinds=RECIPES.filter(r=>!r.forCreature&&!r.gift&&!r.consumable&&r.pat); const pool=S.cult.cit.filter(r=>r.actor&&!r.banned&&r.state!=='dead'&&!S.cult.orders.some(o=>o.cid===r.id&&!o.done));
  if(!kinds.length||!pool.length) return; const k=C6R(kinds), r=C6R(pool);
  S.cult.orders.push({cid:r.id,id:k.id,name:k.n,due:S.cult.day+O.days,done:false});
  toast(k.r,`Order : ${k.n}`,`${r.name} of ${r.street} wants one. ${O.days} days. Pays ${O.pay_mult} x its value.`); }
function c7OrderDay(){ for(const o of S.cult.orders) if(!o.done&&!o.failed&&S.cult.day>o.due){ o.failed=true; const r=S.cult.cit[o.cid]; if(r.state==='member') r.trust=Math.max(0,r.trust-CULT.orders.fail_loss); else r.join=Math.max(0,r.join-CULT.orders.fail_loss); msg(`${r.name}'s order is late. -${CULT.orders.fail_loss}`,2.6); }
  S.cult.orders=S.cult.orders.filter(o=>!o.done&&!o.failed||S.cult.day-o.due<3); }

// ---------- jumps (4.6) : at night, 2 members at 80+ trust take back a piece someone bought. P menu, Members, K
function c7JumpTargets(){ return Object.entries(S.cult.sold).map(([no,s])=>({no:+no,...s,rec:S.cult.cit[s.cid]})).filter(t=>t.rec&&t.rec.state!=='member'&&!t.rec.banned&&!t.taken); }
function jumpChance(value,avgTrust){ const J=CULT.jump; return Math.max(J.min,Math.min(J.max,J.base-value/J.value_div+avgTrust/J.trust_div)); }
function c7Jump(){ const J=CULT.jump, crew=c6Members().filter(r=>r.trust>=J.need_trust&&r.arrestedUntil<S.cult.day).sort((a,b)=>b.trust-a.trust).slice(0,J.need_members);
  if(crew.length<J.need_members){ msg(`A jump needs ${J.need_members} members at ${J.need_trust} trust or more.`,2.6); return; }
  if(!C6NIGHT()&&!g6Night()){ msg('Jumps happen at night.',2); return; }
  const T=c7JumpTargets().sort((a,b)=>pieceValue(b.p)-pieceValue(a.p))[0]; if(!T){ msg('Nobody outside SDF owns one of your pieces.',2.4); return; }
  const ch=jumpChance(pieceValue(T.p),crew.reduce((a,r)=>a+r.trust,0)/crew.length);
  if(Math.random()*100<ch){ T.taken=true; S.cult.sold[T.no].taken=true; S.pieces.push(T.p); T.rec.banned=true; renderInv(); toast(T.p.r,`${T.p.name} is back`,`${crew.map(r=>r.name).join(' and ')} took it from ${T.rec.name}. He will never join now.`); }
  else { const r=C6R(crew); r.arrestedUntil=S.cult.day+J.arrest_days; r.bailDue=true; heatAdd(J.heat); msg(`The jump went wrong. ${r.name} was caught (${J.arrest_days} days).`,3.2); } }

// ---------- chapters (4.7) and the meeting (4.8). They need the chapel : S.chapelLevel > 0 (step 7 sets it)
function cultWriteChapter(i){ const C=CULT.chapters.list[i]; if(!C) return false; if(!(S.chapelLevel>0)){ msg('Chapters are written in your chapel.',2.2); return false; }
  if(c7Ch(C.key)||S.cult.writing){ msg(S.cult.writing?'A chapter is already being written.':'Already written.',2); return false; }
  if(i>0&&!c7Ch(CULT.chapters.list[i-1].key)){ msg('Write the chapters in order.',2); return false; }
  if(S.money<C.cost){ msg(`${C.name} costs ${C.cost} $.`,2); return false; } S.money-=C.cost; c6Cash(); S.cult.writing={key:C.key,done:S.cult.day+C.days}; msg(`Writing ${C.name}… ${C.days} day${C.days>1?'s':''}.`,2.4); return true; }
function c7Wrote(key){ S.cult.chapters[key]=true; S.cult.writing=null; const C=CULT.chapters.list.find(c=>c.key===key); for(const r of c6Members()) r.trust=Math.min(100,r.trust+3);   // each chapter : +3 trust to all (4.5)
  toast(4,`SDF Fulfilled : ${C.name}`,'A new chapter in the book. +3 trust to every member.');
  if(key==='wall') for(const r of c6Members()){ if(r.trust>=100) continue; r.trust=Math.min(100,r.trust+CULT.chapters.wall_trust); if(Math.random()<CULT.chapters.wall_report){ heatAdd(CULT.chapters.wall_heat); c6Leave(r); } } }
function cultMeeting(){ if(!(S.chapelLevel>0)){ msg('The meeting is held in your chapel.',2); return false; } if(S.cult.meetingWeek===c7Week()){ msg('Already met this week.',2); return false; }
  S.cult.meetingWeek=c7Week(); const M=CULT.meeting, g=c7Ch('word')?M.trust_word:M.trust; for(const r of c6Members()){ r.trust=Math.min(100,r.trust+g); r.doubt=false; }
  if(c7Ch('gathering')) for(const r of S.cult.cit) if(r.state==='interested') c6Join(r,M.interested);
  msg(`The meeting. +${g} trust to every member.`,2.6); return true; }
function c7Grade(r){ const R=CULT.chapters.ranks; return r.trust>=100?R[4]:R[Math.min(3,Math.floor(r.trust/25))]; }
{ const _od=c6OnDay; c6OnDay=function(){ _od(); c7OrderDay(); c7OrderRoll();
  if(S.cult.writing&&S.cult.day>=S.cult.writing.done) c7Wrote(S.cult.writing.key);
  if(S.chapelLevel>0&&S.cult.day%7===0&&S.cult.day>0&&S.cult.meetingWeek<c7Week()-1){ for(const r of c6Members()) r.trust=Math.max(0,r.trust-CULT.meeting.skip_loss); msg(`No meeting last week. -${CULT.meeting.skip_loss} trust to all.`,2.6); S.cult.meetingWeek=c7Week()-1; } }; }

// ---------- chapter effects in the formulas
{ const _pb=c6PriceBonus; c6PriceBonus=function(){ let b=_pb(); if(c7Ch('uniform')){ const n=c6Members().filter(r=>r.bought.length+1>=2).length; b+=Math.min(CULT.chapters.uniform_max,n*CULT.chapters.uniform_per_member)/100; } return b; }; }
{ const _g=c6Gift; c6Gift=function(rec,p){ const t0=rec.trust, j0=rec.join, mem=rec.state==='member'; _g(rec,p);
  if(mem&&c7Ch('gift')) rec.trust=Math.min(100,t0+(rec.trust-t0)*CULT.chapters.gift_trust_mult); }; }   // The Gift : +50 % on gifts. (The Welcome doubles gifts to the Interested : in c7GiftJoin)
{ const _j=c6Join; c6Join=function(rec,a){ return _j(rec,a*(C7GIFTING&&c7Ch('welcome')?2:1)); }; }
let C7GIFTING=false; { const _g=c6Gift; c6Gift=function(rec,p){ C7GIFTING=true; try{ _g(rec,p); } finally{ setTimeout(()=>C7GIFTING=false,0); } }; }
// The Sacrifice : losses halved for a member who spent 500 $ or more. Applied to Doubt losses and the Sharters' seller loss
{ const _tm=c6TooMuch; c6TooMuch=function(rec,need){ const t0=rec.trust, r=_tm(rec,need); if(c7Ch('sacrifice')&&rec.spent>=CULT.chapters.sacrifice_spent&&rec.trust<t0) rec.trust=t0-(t0-rec.trust)/2; return r; }; }

// ---------- the menu : the Orders tab (5), grades in the SDF tab, K for a jump, Compliment with The Welcome
C6TABS.push('ORDERS');
{ const _st=c6SharterTab; c6SharterTab=function(){ if(C6M.tab!==4) return _st();
  const L=S.cult.orders.filter(o=>!o.done&&!o.failed); if(!L.length) return '<div class="s">No orders. People ask now and then (4.13).</div>';
  return L.map(o=>{ const r=S.cult.cit[o.cid]; return `<div class="row"><span>${o.name}</span><span>${r.name} of ${r.street} · ${Math.max(0,o.due-S.cult.day)} days left</span></div>`; }).join('')+'<div class="s" style="margin-top:8px">Deliver in person : E on him, Offer the piece.</div>'; }; }
{ const _mk=c6MenuKey; c6MenuKey=function(code){ if(code==='Digit5'){ C6M.tab=4; C6M.sel=0; c6MenuDraw(); return; } if(C6M.tab===0&&code==='KeyK'){ c7Jump(); c6MenuDraw(); return; } return _mk(code); }; }
{ const _md=c6MenuDraw; c6MenuDraw=function(){ _md(); const el=$('c6menu');
  if(C6M.tab===2){ const W=S.cult.writing; el.innerHTML=el.innerHTML.replace(/<div class="s">SDF Fulfilled[^<]*<\/div>/,'<div class="s">SDF Fulfilled. Chapters are written and the meeting is held in your chapel (step 7).</div>'+
    CULT.chapters.list.map((c,i)=>`<div class="row ${c7Ch(c.key)?'':'dim'}"><span>${i+1}. ${c.name}</span><span>${c7Ch(c.key)?'<b>written</b>':W&&W.key===c.key?'writing…':`${c.cost} $ · ${c.days} d`}</span></div>`).join('')); }
  if(C6M.tab===0) el.innerHTML=el.innerHTML.replace('<span class="k">P</span>close','<span class="k">K</span>jump (night) <span class="k">P</span>close'); }; }
{ const _cd=c6Draw; c6Draw=function(){ _cd(); if(UI.cult==='card'&&c7Ch('welcome')&&C6CARD.rec&&C6CARD.rec.state==='interested') $('c6card').insertAdjacentHTML('beforeend','<div><span class="k">4</span>Compliment</div>');
  if(c7Ch('ranks')&&C6CARD.rec&&C6CARD.rec.state==='member'){ const s=$('c6card').querySelector('.s'); if(s) s.insertAdjacentHTML('beforeend',' · '+c7Grade(C6CARD.rec)); } }; }
{ const _ok=onKey; onKey=function(code,e){ if(UI.cult==='card'&&code==='Digit4'&&c7Ch('welcome')){ const r=C6CARD.rec; if(r.state==='interested'&&r.compDay!==S.cult.day){ r.compDay=S.cult.day; closeCult(); c6Join(r,CULT.chapters.compliment); say(r.name,['…Thank you. Nobody says that.']); } return; } return _ok(code,e); }; }

if(new URLSearchParams(location.search).has('cult-test')){ const T=(n,a,b)=>console.log((Math.abs(a-b)<.01?'PASS':'FAIL')+' cult '+n+' : '+a+' (want '+b+')');
  T('jump value 200 trust 80',jumpChance(200,80),95); T('jump value 2100 trust 80',jumpChance(2100,80),68); }
if(new URLSearchParams(location.search).has('moreprobe')) setTimeout(()=>{ try{ const P=(...a)=>console.log('MOREPROBE',...a);
  CULT.orders.base_chance=1; c6OnDay(); const o=S.cult.orders[0]; P('order',o&&o.name,o&&S.cult.cit[o.cid].name);
  const k=RECIPES.find(r=>r.id===o.id), p=newPiece(k.pat,k.fab,k.r,k.n); p.id=k.id; S.pieces.push(p); const m0=S.money; C6CARD={rec:S.cult.cit[o.cid],sel:0,budget:5}; c6Sell(S.cult.cit[o.cid],p,1); while(UI.dlg) nextLine(); P('delivered',o.done,'paid',S.money-m0);
  const a=S.cult.cit[2], b=S.cult.cit[3]; for(const r of [a,b]){ r.state='member'; r.trust=90; } S.cult.hour=23; const n0=S.pieces.length; c7Jump(); P('jump : pieces',n0,'->',S.pieces.length,'stars',S.heat.stars);
  S.chapelLevel=1; S.money=99999; P('write 1',cultWriteChapter(0)); S.cult.day+=1; c6OnDay(); P('welcome',c7Ch('welcome')); P('meeting',cultMeeting(),'trust a',a.trust);
  UI.cult='menu'; C6M.tab=2; c6MenuDraw(); P('sdf tab',$('c6menu').textContent.slice(40,140)); C6M.tab=4; c6MenuDraw(); closeCult();
}catch(e){ console.log('MOREPROBE FAIL',e.stack); } },3500);

// ----- 17e_guard_more.js
// ===================== 17e GUARD, the rest of step 6 : Guard Drones (3.6, 5.3 : from 2 stars, they follow and reveal you, never hit ; 2 hits
// destroy one), shoplifting at the stalls and Mother Agathe's back door at night (3.7). Numbers : data/guard.json, block "drones".
const GDR=Object.assign({drones_by_stars:[0,0,1,2,2,2],radius_m:25,height_m:2.7,speed_mps:7.5,hits:2},GH.drones||{});
const DRONES=[];
for(let i=0;i<2;i++){ const g=new THREE.Group(), M=new THREE.MeshLambertMaterial({color:0x6e6e72}), D=new THREE.MeshLambertMaterial({color:0x2a2a2e});
  const body=new THREE.Mesh(new THREE.BoxGeometry(.5,.16,.5),M); g.add(body); const rot=[];
  for(const [x,z] of [[.36,.36],[-.36,.36],[.36,-.36],[-.36,-.36]]){ const r=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.02,10),D); r.position.set(x,.1,z); g.add(r); rot.push(r); }
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:0xffffff})); eye.position.set(0,-.1,.2); g.add(eye);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(1.6,2.6,16,1,true),new THREE.MeshBasicMaterial({color:0xe8f0ff,transparent:true,opacity:.07,depthWrite:false,side:THREE.DoubleSide})); cone.position.y=-1.4; g.add(cone);   // a fake searchlight (no real light : the light count stays the same)
  g.visible=false; scene.add(g); DRONES.push({i,g,eye,cone,rot,pos:V3(),active:false,hits:0,seen:false}); }
function gd7Tick(dt){ if(GAME.state!=='play') return; const want=GDR.drones_by_stars[S.heat.stars]||0; let n=0; const t=GAME.t;
  for(const d of DRONES){ if(d.active&&!d.down){ if(n>=want){ d.active=false; d.g.visible=false; continue; } n++; } }
  for(const d of DRONES){ if(n>=want) break; if(d.active||d.down) continue; const a=player.h+Math.PI; d.pos.set(player.pos.x+Math.sin(a)*30,player.pos.y+GDR.height_m,player.pos.z+Math.cos(a)*30); d.active=true; d.hits=0; d.g.visible=true; n++; }
  for(const d of DRONES){ if(d.down){ d.pos.y-=dt*6; d.g.position.copy(d.pos); d.g.rotation.z+=dt*6; if(d.pos.y<hAt(d.pos.x,d.pos.z)){ d.down=false; d.active=false; d.g.visible=false; } continue; } if(!d.active) continue;
    const tp=S.heat.lastPos||player.pos, oa=GAME.t*.4+d.i*Math.PI, tgt={x:tp.x+Math.sin(oa)*3,z:tp.z+Math.cos(oa)*3}, dx=tgt.x-d.pos.x, dz=tgt.z-d.pos.z, L=Math.hypot(dx,dz), s=Math.min(L,GDR.speed_mps*dt);
    if(L>.4){ d.pos.x+=dx/L*s; d.pos.z+=dz/L*s; } d.pos.y=lerp(d.pos.y,Math.max(hAt(d.pos.x,d.pos.z),player.pos.y)+GDR.height_m+Math.sin(t*2+d.pos.x)*.12,Math.min(1,dt*3));
    d.g.position.copy(d.pos); d.g.rotation.y=Math.atan2(player.pos.x-d.pos.x,player.pos.z-d.pos.z); for(const r of d.rot) r.rotation.y+=dt*60;
    d.seen=dxz(d.pos,player.pos)<GDR.radius_m&&g6Los({x:d.pos.x,y:d.pos.y-1.6,z:d.pos.z},player.pos);
    d.eye.material.color.setHex(d.seen&&Math.sin(t*14)>0?0xff2a2a:0xffffff);   // it blinks red once it has seen you
    if(d.seen){ S.heat.seen=true; S.heat.unseenT=0; S.heat.lastPos=player.pos.clone(); } } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); gd7Tick(dt); }; }
// fists : a drone hovers low enough to punch. 2 hits, it falls and drops a Drone Battery (no star for a drone : E6-19)
G6HIT.push(sw=>{ for(const d of DRONES){ if(!d.active||d.down||sw.hit.has(d)||!g6InReach(d.pos,sw)) continue; sw.hit.add(d); d.hits++; g6Fx(V3(d.pos.x,d.pos.y-1.3,d.pos.z),'!');
  if(d.hits>=GDR.hits){ d.down=true; S.cult.batteries=(S.cult.batteries||0)+1; msg('The drone falls. <i>Drone Battery</i> +1',2.2); SFX.forge(); } } });

// ---------- shoplifting (3.7) : a stall, once a day each. One cheap fabric. Seen = +1 star
const SL7={};
STALLS.forEach((s,i)=>addInteract({pos:V3(s.x,hAt(s.x,s.z),s.z),r:2.6,label:()=>'Steal from the stall',when:()=>SL7[i]!==S.cult.day,
  act:()=>{ SL7[i]=S.cult.day; const k=Math.random()<.7?'cotton':'hide'; if(FABRICS[k]){ S.mat[k]=(S.mat[k]||0)+1; renderInv(); msg(`${FABRICS[k].n} +1`,1.6); } SFX.blip(); if(crime('shoplift')) say('Stall keeper',['Thief! THIEF!']); }}));
// ---------- Mother Agathe's back door at night (3.7) : a free dig in the bins. Seen = +1 star and the alarm
{ const bx=HOARD.x-Math.cos(HOARD.ry)*9, bz=HOARD.z+Math.sin(HOARD.ry)*9; let night=-1;
  addInteract({pos:V3(bx,hAt(bx,bz),bz),r:2.4,label:()=>"Mother Agathe's back door",when:()=>g6Night()&&night!==S.cult.day,
    act:()=>{ night=S.cult.day; const B=VBIN(), o=B.odds, r=Math.random(), tier=r<o[0]?0:r<o[0]+o[1]?1:2; let k=pickS(B.pool[tier]); if(!FABRICS[k]) k='cotton';
      S.mat[k]=(S.mat[k]||0)+1; renderInv(); const f=FABRICS[k]; SFX.blip(); toast(f.r,f.n,'From the bins, through the back door. Free.'); msg('<i>(You slip in the back and dig a bin for free.)</i>',1.8);
      if(crime('back_door')){ for(let k=0;k<6;k++) setTimeout(()=>{ try{ beep(880,.18,'square',.05,0,1); }catch(e){} },k*260); msg('<b>The alarm bell!</b>',2.2); } } }); }

if(new URLSearchParams(location.search).has('droneprobe')) setTimeout(()=>{ try{ const P=(...a)=>console.log('DRONEPROBE',...a);
  player.pos.set(0,hAt(0,38),38); heatAdd(3); __sdf.sim(60*6); P('stars',S.heat.stars,'drones',DRONES.filter(d=>d.active).length,'seen',DRONES.map(d=>d.seen).join(','),'dist',DRONES.map(d=>dxz(d.pos,player.pos).toFixed(1)).join(','));
  const d=DRONES.find(d=>d.active); d.pos.set(player.pos.x+Math.sin(player.h)*1,d.pos.y,player.pos.z+Math.cos(player.h)*1); for(let k=0;k<2;k++) G6HIT.forEach(f=>f({hit:new Set(),mult:1})); P('drone down',d.down,'batteries',S.cult.batteries);
  heatSet(0); P('stall interacts',INTERACT.filter(o=>o.label()==='Steal from the stall').length);
}catch(e){ console.log('DRONEPROBE FAIL',e.stack); } },3500);

// ----- 18_buildings.js
// ===================== 18 BUILDINGS (step 7, design document 5.8 and 6) : the cabins, the shared chest, the bag you carry, the rooms you walk into,
// waking up at the last cabin. The numbers are in data/buildings.json. Thornhollow Cottage is 18b, the Land Office 18c, the teleporter 18d.
// For step 8 (the other biomes), see bldPlaceCabin below : one call per cabin, plus bldPlate, bldChestSpot, bldMachineSpot for its inside.
const BLD=await loadData('buildings');
const BLDK=Object.fromEntries(BLD.cabins.map(c=>[c.id,c]));
// ---------- state (S.st, so a new game starts clean : freshSt copies S_ST_DEFAULTS)
Object.assign(S_ST_DEFAULTS,{owned:{},adds:{},chapelPieces:[],chest:{lvl:0,mat:{}},carryLvl:0,lastCabin:null,visited:{},guardians:{},marked:null,thornLit:false,quillMet:false});
for(const [k,v] of Object.entries(S_ST_DEFAULTS)) if(S.st[k]===undefined) S.st[k]=JSON.parse(JSON.stringify(v));
const bldOwned=id=>!!S.st.owned[id];
function bldVisited(id){ S.st.visited[id]=true; }            // step 8 : call it when the hero first reaches a cabin's place (placed cabins do it by themselves at 25 m)
function bldGuardianBeaten(id){ S.st.guardians[id]=true; }   // step 8 : call it when the guardian of a cabin (buildings.json "guardian") is beaten
// what the Land Office asks before it sells a cabin (6.4 : "y être allé et avoir battu le gardien du coin")
function bldCanBuy(id){ const c=BLDK[id]; if(!c) return 'unknown';
  if(id==='thornhollow') return S.st.thornFound||S.st.thornhollowFound?'':'You have never set foot there.';
  if(c.visit&&!S.st.visited[id]) return 'You have never set foot there.';
  if(c.guardian&&!S.st.guardians[id]) return 'Beat '+c.guardian+' first.'; return ''; }
// for the cult (step 6) : how many members can work for you (6.3), and the trust the chapel gives
function bldMemberCap(){ const C=BLD.chapel, n=S.st.chapelPieces.length; if(!S.st.adds.chapel) return C.members_start;
  const big=['The nave','The rood loft','The altar'].every(x=>S.st.chapelPieces.some(i=>(BLD.chapel_pieces[i]||{}).n===x));
  return C.members_start+Math.floor(n/C.pieces_per_level)*C.members_per_level+(big?C.members_chapel_bonus:0); }
function bldTrustBonusPct(){ return S.st.chapelPieces.length*BLD.chapel.trust_per_piece_pct; }
function bldWantedStars(){ return S.stars??S.wanted??S.st.stars??0; }   // step 6 (the Guard) : reassign this if the stars live elsewhere
// ---------- building materials (6.3) : they ride in S.mat like the fabrics, so the bag, the chest and the inventory chips handle them
for(const [k,m] of Object.entries(BLD.materials)) if(!FABRICS[k]) FABRICS[k]={n:m.n,c:parseInt(m.c.slice(1),16),r:0,build:true};
const BLD_MATN=k=>(FABRICS[k]||{n:k}).n;
// ---------- slots : a stack of the same thing takes one slot (up to 99), a sewn piece takes one (6.4.1, 6.4.2)
const stackSlots=m=>Object.values(m).reduce((a,n)=>a+(n>0?Math.ceil(n/BLD.stack_max):0),0);
const bagPieces=()=>S.pieces.filter(p=>!p.given&&!p.stored&&p!==S.wear);
const bagUsed=()=>stackSlots(S.mat)+bagPieces().length;
const bagCap=()=>BLD.carry_levels[S.st.carryLvl].slots+(S.backSlots||0);   // S.backSlots : the backpack worn on the back (13), when step 5 adds it
const chestUsed=()=>stackSlots(S.st.chest.mat)+S.pieces.filter(p=>p.stored).length;
const chestCap=()=>BLD.chest_levels[S.st.chest.lvl].slots;
const needsSlot=(have,add=1)=>Math.ceil(((have||0)+add)/BLD.stack_max)-Math.ceil((have||0)/BLD.stack_max);
function bagRoomFor(k,n=1){ return bagUsed()+needsSlot(S.mat[k],n)<=bagCap(); }
// the bag is full : a loot beam you walk into stays on the ground (the loot code is 08_game.js)
let bldFullT=0;
{ const _ul=updateLoot; updateLoot=function(dt){ bldFullT-=dt; const moved=[];
    if(bagUsed()>=bagCap()) for(const L of LOOT) if(needsSlot(S.mat[L.mat])>0&&dxz(player.pos,L.p)<1.6){ moved.push(L); L.p.x+=1e5; if(bldFullT<=0){ bldFullT=4; msg('Your bag is full.<br><small>Put things in the shared chest, at a cabin or in your cave.</small>',2.6); } }
    _ul(dt); for(const L of moved) L.p.x-=1e5; }; }
// stored pieces stay in S.pieces (so nothing forgets you sewed them) with p.stored = true ; the inventory chips only show what you carry
{ const _ri=renderInv; renderInv=function(){ const keep=S.pieces; S.pieces=keep.filter(p=>!p.stored); try{ _ri(); } finally { S.pieces=keep; }
    const e=$('inv'); if(e) e.insertAdjacentHTML('beforeend',`<div class="chip panel" style="color:#d8b46a"><i></i><span style="color:var(--cream)">Bag ${bagUsed()} / ${bagCap()}</span></div>`); }; }
// ---------- paying : money, and materials from the bag first, then from the chest
function bldLack(price,mats){ const L=[]; if(S.money<price) L.push((price-S.money).toLocaleString('en')+' $');
  for(const [k,n] of Object.entries(mats||{})){ const have=(S.mat[k]||0)+(S.st.chest.mat[k]||0); if(have<n) L.push((n-have)+' '+BLD_MATN(k)); } return L; }
function bldPay(price,mats){ if(bldLack(price,mats).length) return false; S.money-=price;
  for(const [k,n] of Object.entries(mats||{})){ let r=n; const a=Math.min(r,S.mat[k]||0); S.mat[k]=(S.mat[k]||0)-a; r-=a; if(r>0) S.st.chest.mat[k]-=r; }
  renderMoney(); renderInv(); return true; }
const bldCost=(price,mats)=>[price?price.toLocaleString('en').replace(/,/g,' ')+' $':'free',...Object.entries(mats||{}).map(([k,n])=>n+' '+BLD_MATN(k))].join(' · ');

// ======================================================================= the menu panel (the chest, the Land Office, the teleporter, the chapel)
const BUI={open:false,render:null,acts:[]};
{ const st=document.createElement('style'); st.textContent=
  '#bld{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(880px,94vw);max-height:88vh;overflow:auto;padding:20px 24px;display:none;pointer-events:auto;z-index:12}'+
  '#bld.on{display:block}#bld h2{margin:0 0 4px;font:900 22px Cinzel,serif;letter-spacing:.3em;color:var(--gold)}#bld p.h{margin:0 0 12px;font-style:italic;color:rgba(239,233,223,.72)}'+
  '#bld .cols{display:flex;gap:18px}#bld .col{flex:1;min-width:0}#bld h3{font:700 12px Cinzel,serif;letter-spacing:.22em;color:var(--gold);margin:12px 0 6px}'+
  '#bld .row{display:flex;align-items:center;gap:10px;padding:6px 9px;margin:3px 0;border:1px solid rgba(216,180,106,.18);background:rgba(0,0,0,.28);cursor:pointer}'+
  '#bld .row:hover{border-color:var(--gold)}#bld .row.no{opacity:.5;cursor:default}#bld .row.no:hover{border-color:rgba(216,180,106,.18)}#bld .row.on{border-color:var(--blue)}'+
  '#bld .row .t{flex:1;min-width:0}#bld .row small{display:block;opacity:.68;font-size:12px}#bld .row .p{font:700 12px Cinzel,serif;color:var(--gold);white-space:nowrap;text-align:right}'+
  '#bld .dot{width:10px;height:10px;border-radius:50%;flex:none}#bld .x{margin-top:12px;font:12px Cinzel,serif;letter-spacing:.2em;color:rgba(239,233,223,.6)}'+
  '#bld canvas{display:block;width:100%;border:1px solid var(--line);margin:4px 0 8px}#bld .empty{opacity:.5;font-style:italic;padding:4px 9px}'+
  '#tpfade{position:fixed;inset:0;background:#dff6ff;opacity:0;pointer-events:none;transition:opacity 1.5s;z-index:14}#tpfade.on{opacity:1}';
  document.head.appendChild(st);
  const d=document.createElement('div'); d.id='bld'; d.className='panel'; document.body.appendChild(d);
  const f=document.createElement('div'); f.id='tpfade'; document.body.appendChild(f);
  d.addEventListener('click',e=>{ const r=e.target.closest('[data-k]'); if(!r||r.classList.contains('no')) return; const a=BUI.acts[+r.dataset.k]; if(a){ SFX.blip(); a(); if(BUI.open) bldRefresh(); } }); }
// a row : label, small text, price text, what a click does (null = greyed out)
function bRow(label,small,price,act,cls=''){ const k=BUI.acts.length; BUI.acts.push(act||null);
  return `<div class="row ${act?'':'no'} ${cls}" data-k="${k}"><div class="t">${label}${small?`<small>${small}</small>`:''}</div>${price?`<div class="p">${price}</div>`:''}</div>`; }
function bldOpen(render){ BUI.open=true; BUI.render=render; $('bld').classList.add('on'); bldRefresh(); }
function bldRefresh(){ if(!BUI.open) return; BUI.acts=[]; const v=BUI.render(); $('bld').innerHTML=`<h2>${v.title}</h2>${v.sub?`<p class="h">${v.sub}</p>`:''}${v.body}<div class="x">${v.foot||'Click to choose · <kbd>Esc</kbd> close'}</div>`; if(v.after) v.after(); }
function bldClose(){ BUI.open=false; BUI.render=null; $('bld').classList.remove('on'); }
{ const _ok=onKey; onKey=function(code,e){ if(BUI.open){ if(code==='Escape'||code==='KeyE'||code==='Tab') bldClose(); return; } if(BLDTP.on) return; return _ok(code,e); }; }
{ const _hb=heroBusy; heroBusy=function(){ return BUI.open||BLDTP.on||_hb(); }; }
const BLDTP={on:false};   // a teleport in progress (18d)

// ======================================================================= the shared chest (6.4.1) and the bag (6.4.2)
function chestStore(k,n){ const c=S.st.chest.mat; let m=Math.min(n??S.mat[k],S.mat[k]||0);
  while(m>0&&chestUsed()+needsSlot(c[k],m)>chestCap()) m--; if(m<=0){ msg('The chest is full.',2); return; }
  S.mat[k]-=m; c[k]=(c[k]||0)+m; SFX.loot(); renderInv(); renderGoals(); }
function chestTake(k,n){ const c=S.st.chest.mat; let m=Math.min(n??c[k],c[k]||0);
  while(m>0&&!bagRoomFor(k,m)) m--; if(m<=0){ msg('Your bag is full.',2); return; }
  c[k]-=m; S.mat[k]=(S.mat[k]||0)+m; SFX.loot(); renderInv(); renderGoals(); }
function chestPiece(p,store){ if(store){ if(chestUsed()+1>chestCap()){ msg('The chest is full.',2); return; } p.stored=true; }
  else { if(bagUsed()+1>bagCap()){ msg('Your bag is full.',2); return; } p.stored=false; } SFX.loot(); renderInv(); }
function openChest(where){ bldOpen(()=>{ const C=S.st.chest, CL=BLD.chest_levels, KL=BLD.carry_levels, cave=where==='cave';
  const fab=k=>{ const f=FABRICS[k]; return `<span style="color:${RARITY[f.r].c}">●</span> ${f.n}`; };
  let L='', R='';
  for(const [k,n] of Object.entries(S.mat)) if(n>0&&FABRICS[k]) L+=bRow(`${fab(k)} ×${n}`,'','→',()=>chestStore(k));
  for(const p of bagPieces()) L+=bRow(`<span style="color:${RARITY[p.r].c}">SDF N°${String(p.no).padStart(3,'0')}</span> · ${p.name}`,'','→',()=>chestPiece(p,true));
  if(!L) L='<div class="empty">Nothing.</div>'; else L=bRow('Put everything in','Fabrics, materials and the pieces you are not wearing','',()=>{ for(const k of Object.keys(S.mat)) if(S.mat[k]>0) chestStore(k); for(const p of bagPieces()) chestPiece(p,true); })+L;
  for(const [k,n] of Object.entries(C.mat)) if(n>0&&FABRICS[k]) R+=bRow(`${fab(k)} ×${n}`,'','←',()=>chestTake(k));
  for(const p of S.pieces.filter(p=>p.stored&&!p.given)) R+=bRow(`<span style="color:${RARITY[p.r].c}">SDF N°${String(p.no).padStart(3,'0')}</span> · ${p.name}`,'','←',()=>chestPiece(p,false));
  if(!R) R='<div class="empty">Empty.</div>';
  // upgrades : the chest (any cabin ; the cave only up to level 2) and the bag (any cabin)
  let U=''; const nc=CL[C.lvl+1];
  if(nc){ const here=!cave||C.lvl+1<BLD.chest_cave_max_level, lack=bldLack(nc.price,nc.mats);
    U+=bRow(`Chest : ${nc.name} · ${nc.slots} slots`,!here?'Only at a cabin.':lack.length?'Missing : '+lack.join(', '):'Counts in every cabin at once.',bldCost(nc.price,nc.mats),here&&!lack.length?()=>{ if(bldPay(nc.price,nc.mats)){ C.lvl++; SFX.forge(); toast(1,nc.name,`The shared chest holds ${nc.slots} things now, in every cabin.`); } }:null); }
  const nk=KL[S.st.carryLvl+1];
  if(nk){ const lack=bldLack(nk.price,nk.mats);
    U+=bRow(`Bag : ${nk.name} · ${nk.slots} slots`,cave?'Only at a cabin.':lack.length?'Missing : '+lack.join(', '):'What you carry on you.',bldCost(nk.price,nk.mats),!cave&&!lack.length?()=>{ if(bldPay(nk.price,nk.mats)){ S.st.carryLvl++; SFX.forge(); toast(1,nk.name,`You carry ${nk.slots} things now.`); renderInv(); } }:null); }
  return {title:cave?'THE RAG STASH':'THE SHARED CHEST',sub:`${CL[C.lvl].name}. One chest for every cabin : what you put in here waits for you in all of them. It is never lost.`,
    body:`<div class="cols"><div class="col"><h3>ON YOU · ${bagUsed()} / ${bagCap()} · ${KL[S.st.carryLvl].name.toUpperCase()}</h3>${L}</div><div class="col"><h3>IN THE CHEST · ${chestUsed()} / ${chestCap()}</h3>${R}</div></div>${U?'<h3>IMPROVE</h3>'+U:''}`}; }); }
// the cave's Rag Stash is the same chest (6.1, 6.4.1)
if(typeof CAVE_STASH!=='undefined'&&CAVE_STASH){ CAVE_STASH.label=()=>'Open the shared chest'; CAVE_STASH.act=()=>openChest('cave'); }

// ======================================================================= cabins : where each one is, and what is inside
// CABINS[id] = {id, def, pos (V3, outside, for the maps), wake {p,h} (where you stand when you arrive or wake up), inside(p) -> bool, pocket (a dug room, 18 below), plate}
const CABINS={};
// For step 8 : bldPlaceCabin('sporewick',{pos:V3(x,y,z), wake:{p:V3(..),h}, inside:p=>bool}) once its building stands, then inside it
// bldPlate(id, V3 floor point), bldChestSpot(V3), bldMachineSpot(V3). Only the cabins placed this way show on the maps and take teleports.
function bldPlaceCabin(id,o){ const c=Object.assign({id,def:BLDK[id],seen:false},o); CABINS[id]=c; return c; }
// a chest spot and a machine spot, the same in every cabin (they only work once the cabin is yours)
function bldChestSpot(p,id){ return addInteract({pos:p,r:1.9,label:()=>bldOwned(id)?'Open the shared chest':'An old chest',act:()=>bldOwned(id)?openChest(id):say('',['(An old chest, nailed shut. Whoever owns this place owns it.)'])}); }
function bldMachineSpot(p,id){ return addInteract({pos:p,r:1.9,label:()=>bldOwned(id)?'Sew at the machine':'An old sewing machine',act:()=>bldOwned(id)?openSew():say('',['(A sewing machine under a sheet. It is not yours. Yet.)'])}); }
// what a cabin does when you walk in (6.4) : full Life in 3 seconds, and this is where you wake up if you get beaten (3.5)
let bldInside=null;
function bldCabinTick(dt){ if(GAME.state!=='play'||player.dead) return; let now=null;
  for(const c of Object.values(CABINS)){ if(!c.seen&&c.pos&&dxz(c.pos,player.pos)<25){ c.seen=true; bldVisited(c.id); } if(c.inside&&c.inside(player.pos)) now=c; }
  if(now!==bldInside){ bldInside=now;
    if(now&&bldOwned(now.id)) S.st.lastCabin=now.id; }
  // like the cave : inside a cabin of yours, any wound closes in 3 seconds (not in the middle of a fight)
  if(now&&bldOwned(now.id)&&STATS_READY&&S.hp<heroMaxHp()&&!S.heal&&!(player.fightT>0)){ const s=BLD.cabin_heal_s; S.heal={t:s,per:(heroMaxHp()-S.hp)/s}; } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); bldCabinTick(dt); bldRoomTick(dt); bldGatherTick(dt); }; }
// waking up after a beating : the last cabin you were in, your cave if you have none (3.5)
let bldWake=false;
{ const _die=die; die=function(){ bldWake=true; _die(); }; }
{ const _sp=spawnPlayer; spawnPlayer=function(){ _sp(); if(!bldWake) return; bldWake=false; const c=CABINS[S.st.lastCabin];
    if(!c||!bldOwned(c.id)||!c.wake) return; bldPutHero(c.wake.p,c.wake.h,c.pocket); setTimeout(()=>msg(`You wake up in ${c.def.name}. Rags heal.`,3),0); }; }
// put the hero somewhere (teleport, waking up, a door) : the camera and the safety net follow
function bldPutHero(p,h,pocket=null){ BLDROOM.pocket=pocket; player.pos.set(p.x,0,p.z); player.pos.y=hAt(p.x,p.z); if(h!==undefined) player.h=h; player.vx=player.vz=0;
  for(const k of ['prev','vis','safe']) if(player[k]&&player[k].copy) player[k].copy(player.pos); player.g.position.copy(player.pos);
  cam.yaw=player.h; cam.pos.set(player.pos.x-Math.sin(cam.yaw)*3.5,player.pos.y+2.2,player.pos.z-Math.cos(cam.yaw)*3.5); cam.look.copy(player.pos).add(V3(0,1.2,0)); camera.position.copy(cam.pos); }

// ======================================================================= rooms you walk into : the camera stays inside, the light goes down
// ROOMS : {x,y,z,ry,w,d,h,dim, pocket?}. A pocket is a room dug deep under the far side of the chain, where nobody walks : it is its own little
// scene (6.6) that you reach through a door (1 second of black) or the teleporter. The ground there only exists while the hero is inside it.
const ROOMS=[], BLDROOM={pocket:null,k:0,cur:null};
const roomLocal=(r,p)=>{ const dx=p.x-r.x, dz=p.z-r.z, c=Math.cos(r.ry), s=Math.sin(r.ry); return [dx*c-dz*s,dx*s+dz*c]; };
const inRoom=(r,p,m=0)=>{ const [lx,lz]=roomLocal(r,p); return Math.abs(lx)<r.w/2+m&&Math.abs(lz)<r.d/2+m; };
let POCKET_Z=-40;
function bldPocket(id,w,d,h){ // where the chain is high and out of reach : the room floor is 8 m under the lowest ground above it
  const x=-598; let best=null;
  for(let z=POCKET_Z;z<170;z+=4){ let mn=1e9; for(let a=-w/2-3;a<=w/2+3;a+=2) for(let b=-d/2-3;b<=d/2+3;b+=2) mn=Math.min(mn,hAt(x+a,z+b)); if(mn>h+30){ best={z,mn}; break; } }
  if(!best) best={z:POCKET_Z,mn:hAt(x,POCKET_Z)}; POCKET_Z=best.z+d+12;
  const r={id,x,z:best.z,y:Math.round(best.mn-h-8),ry:0,w,d,h,dim:1,pocket:true}; ROOMS.push(r); return r; }
// FLOORS : raised wooden floors (a cabin's planks), so the hero walks on them and not on the ground under them. {x,z,ry,w,d,y} ;
// ramp (optional) {x, hw, z0, z1} in the floor's local frame : the ground rises to the floor between local z1 (outside) and z0 (the door)
const FLOORS=[];
function bldFloor(f){ f.R2=(Math.hypot(f.w,f.d)/2+(f.ramp?Math.abs(f.ramp.z1)+2:2))**2; FLOORS.push(f); return f; }
{ const _h=hAt; hAt=function(x,z){ const p=BLDROOM.pocket; if(p&&Math.abs(x-p.x)<p.w/2+2&&Math.abs(z-p.z)<p.d/2+2) return p.y;
    for(const f of FLOORS){ const dx=x-f.x, dz=z-f.z; if(dx*dx+dz*dz>f.R2) continue; const c=Math.cos(f.ry), s=Math.sin(f.ry), lx=dx*c-dz*s, lz=dx*s+dz*c;
      if(Math.abs(lx)<f.w/2&&Math.abs(lz)<f.d/2) return f.y;
      const R=f.ramp; if(R&&Math.abs(lx-R.x)<R.hw&&lz>=Math.min(R.z0,R.z1)&&lz<=Math.max(R.z0,R.z1)){ const g=_h(x,z), t=(lz-R.z1)/(R.z0-R.z1); return Math.max(g,lerp(g,f.y,t)); } }
    return _h(x,z); }; }
const ROOM_FOG=new THREE.Color(0x120e0c);
function bldRoomTick(dt){ if(GAME.state==='title') return; let cur=null; for(const r of ROOMS) if((!r.pocket||BLDROOM.pocket===r)&&inRoom(r,player.pos,-.05)){ cur=r; break; }
  BLDROOM.cur=cur; const want=cur?cur.dim:0; BLDROOM.k=lerp(BLDROOM.k,want,Math.min(1,dt*3)); const k=BLDROOM.k;
  if(k>.002){ scene.fog.color.lerp(ROOM_FOG,k*.85); scene.fog.density=lerp(scene.fog.density,.02,k); hemi.intensity*=1-.55*k; moon.intensity*=1-.85*k; } }
// the camera never leaves the room you stand in (like the cave, 04e)
{ const _uc=updateCamera; updateCamera=function(dt){ _uc(dt); if(cam.cine||GAME.state!=='play') return; const r=BLDROOM.cur; if(!r) return;
  const c=camera.position, [lx,lz]=roomLocal(r,c), mx=r.w/2-.35, mz=r.d/2-.35; let x=clamp(lx,-mx,mx), z=clamp(lz,-mz,mz);
  const y=clamp(c.y,r.y+.6,r.y+r.h-.25); if(x===lx&&z===lz&&y===c.y) return;
  const cs=Math.cos(r.ry), sn=Math.sin(r.ry); c.set(r.x+x*cs+z*sn,y,r.z-x*sn+z*cs); cam.pos.copy(c); camera.lookAt(cam.look); camera.updateMatrixWorld(); }; }
// a door between the world and a pocket : 1 second of black (6.6), and you come out with your back to the door
function bldDoorTo(p,h,pocket){ if(BLDTP.on) return; BLDTP.on=true; fade(true); SFX.blip();
  setTimeout(()=>{ bldPutHero(p,h,pocket); setTimeout(()=>{ fade(false); BLDTP.on=false; },250); },850); }

// ======================================================================= Blackwood Timber and stone, for the house (6.3 : "des matériaux pris dans les biomes")
// Fallen trunks in Blackwood (you cut timber from them) and heaps of loose stone in the valley. They grow back after a while.
const GATHER=[];
function bldFreeSpot(cx,cz,r0,r1,away=[]){ for(let i=0;i<60;i++){ const a=i*2.399, r=r0+(r1-r0)*((i*.618)%1), x=cx+Math.sin(a)*r, z=cz+Math.cos(a)*r, y=hAt(x,z);
    if(y<1||solidAt(x,z,1.8)) continue; let ok=true; for(const [ax,az] of [[2,0],[-2,0],[0,2],[0,-2]]) if(Math.abs(hAt(x+ax,z+az)-y)>.8) ok=false;
    for(const p of padsAt(x,z)) if(inPad(p,x,z,.5)) ok=false; for(const q of away) if(Math.hypot(x-q.x,z-q.z)<6) ok=false;
    const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+1.2) ok=false; if(ok) return V3(x,y,z); } return null; }
function bldGatherSpot(kind,p){ const g=new THREE.Group(); g.position.copy(p); g.rotation.y=Math.random()*6.28; scene.add(g);
  if(kind==='timber'){ const t=new THREE.Mesh(new THREE.CylinderGeometry(.38,.45,4.2,8),BARK); t.rotation.z=Math.PI/2; t.position.y=.38; t.castShadow=true; g.add(t);
    const s=new THREE.Mesh(new THREE.CylinderGeometry(.47,.5,.12,8),MAT.plank); s.rotation.z=Math.PI/2; s.position.set(2.12,.38,0); g.add(s);
    const b=new THREE.Mesh(new THREE.CylinderGeometry(.08,.05,1.4,5),BARK); b.rotation.set(.6,0,1.1); b.position.set(-.8,.8,.3); g.add(b); }
  else for(let i=0;i<7;i++){ const m=new THREE.Mesh(new THREE.DodecahedronGeometry(RS(.25,.5),0),MAT.stone); m.position.set(RS(-.8,.8),RS(.1,.35),RS(-.7,.7)); m.rotation.set(RS(0,3),RS(0,3),0); m.castShadow=true; g.add(m); }
  const o={kind,p,g,t:0}; GATHER.push(o);
  o.i=addInteract({pos:p,r:2.4,label:()=>kind==='timber'?'Cut Blackwood Timber':'Take loose stone',when:()=>o.t<=0,act:()=>bldGather(o)}); return o; }
function bldGather(o){ const G=BLD.gather, k=o.kind, n=k==='timber'?G.timber_per_take:G.stone_per_take;
  if(!bagRoomFor(k,n)){ msg('Your bag is full.',2); return; }
  o.t=k==='timber'?G.timber_respawn_s:G.stone_respawn_s; o.g.visible=false; S.mat[k]=(S.mat[k]||0)+n; SFX.hit(); if(k==='timber') setTimeout(()=>SFX.hit(),180);
  sparks(o.p.clone().add(V3(0,.6,0)),14,k==='timber'?0xb08a5a:0x9a9aa0,4); toast(0,`${BLD_MATN(k)} ×${n}`,k==='timber'?'Black wood, hard as iron. For the house.':'Good for walls. For the house.'); renderInv(); renderGoals(); }
function bldGatherTick(dt){ for(const o of GATHER) if(o.t>0){ o.t-=dt; if(o.t<=0&&dxz(o.p,player.pos)>20) o.g.visible=true; else if(o.t<=0) o.t=1; } }
{ const T=[], S2=[];
  for(const [cx,cz,r0,r1] of [[WOODHUT.x,WOODHUT.z,9,16],[THORNHOLLOW.x,THORNHOLLOW.z,15,24],[GLADE.x,GLADE.z,20,30],[-60,-610,0,14],[200,-700,0,14]]){ const p=bldFreeSpot(cx,cz,r0,r1,T); if(p){ T.push(p); bldGatherSpot('timber',p); } }
  const m=caveAt(0,-9); for(const [cx,cz,r0,r1] of [[m.x,m.z,6,16],[BARRIER.x,BARRIER.z+18,6,16],[UNDERFALL.x+10,UNDERFALL.z,6,14]]){ const p=bldFreeSpot(cx,cz,r0,r1,S2); if(p){ S2.push(p); bldGatherSpot('stone',p); } } }

// ----- 18b_thornhollow.js
// ===================== 18b THORNHOLLOW COTTAGE (6.2, 6.4 item 2, scene 4) : the door opens, you walk straight in (a small place : no black screen, 6.6).
// The outside is 04g_blackwood_places.js (static, merged at the end). Before you buy it, it is empty : dust, leaves, a grey stone plate in the floor.
// Once it is yours (the Land Office, 18c) : the plate lights up blue (your first teleporter), the shared chest, a sewing machine and room for a second, the workbench, the hearth.
// The additions you buy at the Land Office (6.3) stand around it in the clearing (18e).
const THC_BRASS=new THREE.MeshStandardMaterial({color:0xa08030,metalness:.5,roughness:.45});
const THC=(()=>{ const T=THORNHOLLOW, y0=BWP_THORN.y, W=T.w, D=T.d, DC=-1.5, fr=new Frame(T.x,y0,T.z,T.ry), FL=.28;
  return {T,y0,W,D,DC,fr,FL,fy:y0+FL,c:Math.cos(T.ry),s:Math.sin(T.ry)}; })();
const thW=(x,y,z)=>THC.fr.world(x,y,z);   // cottage local -> world
// ---------- cut static geometry out before it is merged (99_start.js merges SB). test(local x,y,z, size) -> true = remove
function sbCut(fr,test){ const inv=fr.m.clone().invert(), bb=new THREE.Box3(), c=V3(), sz=V3(); let n=0;
  for(const [key,b] of [...SB.entries()]){ const keep=[]; for(const g of b.geos){ if(!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getCenter(c); g.boundingBox.getSize(sz); c.applyMatrix4(inv);
      if(test(c.x,c.y,c.z,sz)){ n++; continue; } keep.push(g); } if(keep.length) b.geos=keep; else SB.delete(key); } return n; }
// the door : its planks go (they were the shut door, 6.6), the frame stays ; the brush and young trees in the yard where the additions stand go too
const THC_CUT=sbCut(THC.fr,(x,y,z,sz)=>Math.abs(x-THC.DC)<.5&&y>-.1&&y<2.1&&Math.abs(z-(THC.D/2+.05))<.12&&sz.y<2.2);
// ---------- solids : the whole-house block of 04g goes off, the walls come back with a doorway
{ const T=THC.T, s=SOLIDS.find(o=>Math.abs(o.x-T.x)<.05&&Math.abs(o.z-T.z)<.05&&o.hw>3.8&&o.hw<4.6); if(s) setSolid(s,false); else console.warn('[18b] Thornhollow block not found');
  const W=THC.W, D=THC.D, DC=THC.DC, top=THC.y0+2.8, wall=(lx,lz,w,d)=>{ const p=thW(lx,0,lz); addSolid(p.x,p.z,w,d,T.ry,top); };
  wall(0,-D/2,W+.4,.4); for(const sx of[-1,1]) wall(sx*W/2,0,.4,D+.4);
  const a=-W/2, b=DC-.6, c=DC+.6, e=W/2; wall((a+b)/2,D/2,b-a,.4); wall((c+e)/2,D/2,e-c,.4); }
// the plank floor sits on the stone plinth : you step up 28 cm at the door
const THC_ROOM={x:THC.T.x,z:THC.T.z,ry:THC.T.ry,w:THC.W-.1,d:THC.D-.1,y:THC.fy,h:2.6-THC.FL,dim:.55};
ROOMS.push(THC_ROOM); bldFloor({x:THC.T.x,z:THC.T.z,ry:THC.T.ry,w:THC.W-.05,d:THC.D-.05,y:THC.fy});
// ---------- the inside : planks, dust, leaves (always) ; the furniture (once it is yours)
const THC_G={empty:new THREE.Group(),home:new THREE.Group()};
const tbox=(grp,w,h,d,mat,x,y,z,ry=0,rx=0,rz=0,shadow=true)=>{ const m=new THREE.Mesh(boxGeo(w,h,d,.8),mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); m.castShadow=shadow; m.receiveShadow=true; grp.add(m); return m; };
const tcyl=(grp,rt,rb,h,mat,x,y,z,seg=10,rx=0,rz=0)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat); m.position.set(x,y,z); m.rotation.set(rx,0,rz); m.castShadow=true; grp.add(m); return m; };
{ const F=THC.FL, W=THC.W, D=THC.D;
  for(const g of [THC_G.empty,THC_G.home]){ const w=thW(0,0,0); g.position.set(w.x,THC.y0,w.z); g.rotation.y=THC.T.ry; scene.add(g); }
  // the floor (shared) : grey planks on the plinth
  const base=new THREE.Group(); { const w=thW(0,0,0); base.position.set(w.x,THC.y0,w.z); base.rotation.y=THC.T.ry; scene.add(base); }
  tbox(base,W-.2,.04,D-.2,MAT.plankG,0,F-.01,0,0,0,0,false);
  for(let i=0;i<6;i++) tbox(base,.05,.012,D-.3,MAT.dark,-W/2+.6+i*1.35,F+.012,0,0,0,0,false);
  // empty : dust, dead leaves, a broken stool, cobwebs in the corners
  const E=THC_G.empty, leaf=MC(0x4a3a2a);
  for(let i=0;i<26;i++) tbox(E,RS(.1,.22),.01,RS(.06,.14),leaf,RS(-3.6,3.6),F+.02,RS(-2.6,2.6),RS(0,6),0,0,false);
  tbox(E,.36,.05,.36,MAT.plankD,2.6,F+.03,1.6,.5); tbox(E,.05,.4,.05,MAT.plankD,2.3,F+.12,1.2,0,1.3,0);
  const web=new THREE.MeshBasicMaterial({color:0xcfc8c0,transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false});
  for(const [x,z,r] of [[-3.8,-2.8,.7],[3.8,-2.8,-.7],[3.8,2.8,-2.3]]){ const m=new THREE.Mesh(new THREE.CircleGeometry(.6,3),web); m.position.set(x,2.3,z); m.rotation.set(0,r,0); E.add(m); }
  // home : the workbench on the back wall, the shared chest on the right wall, the machine on the left wall (6.4 : always in the same places)
  const H=THC_G.home, wood=MAT.plank, dk=MAT.plankD;
  // the hearth under the chimney (back wall, right)
  tbox(H,1.5,1.1,.5,MAT.stone,2.7,F+.55,-D/2+.32); tbox(H,.9,.6,.3,MAT.dark,2.7,F+.35,-D/2+.42,0,0,0,false); tbox(H,1.7,.14,.6,MAT.stone,2.7,F+1.15,-D/2+.32);
  for(let i=0;i<3;i++) tcyl(H,.06,.07,.7,MAT.beam,2.55+i*.15,F+.1,-D/2+.55,6,Math.PI/2,.4*i);
  tbox(H,.5,.03,.3,MAT.ember,2.7,F+.08,-D/2+.55,0,0,0,false);
  // the workbench : a long table, a cutting board, scraps, scissors, a lamp
  tbox(H,2.4,.08,.8,wood,-1.0,F+.86,-D/2+.55); for(const x of[-2.1,.1]) for(const z of[-D/2+.25,-D/2+.85]) tbox(H,.08,.82,.08,dk,x,F+.41,z);
  tbox(H,2.2,.05,.6,dk,-1.0,F+.3,-D/2+.55);
  for(const [x,c] of [[-1.7,0x7a2a24],[-1.1,0xcdbf9c],[-.5,0x4f5d4a]]) tbox(H,.45,.02,.32,MC(c),x,F+.91,-D/2+.5,RS(-.3,.3),0,0,false);
  tbox(H,.25,.015,.03,MAT.iron,-.2,F+.915,-D/2+.7,.6,0,0,false);
  // the sewing machine (left wall) and the chalk outline of the second spot
  const mg=new THREE.Group(); mg.position.set(-W/2+.55,F,-1.0); mg.rotation.y=Math.PI/2; H.add(mg);
  for(const s of[-1,1]){ tbox(mg,.06,.7,.5,MAT.iron,s*.45,.35,0); tbox(mg,.06,.05,.62,MAT.iron,s*.45,.03,0); }
  tbox(mg,1.05,.05,.55,wood,0,.73,0); tbox(mg,.44,.12,.16,MAT.iron,0,.82,0); tbox(mg,.08,.24,.14,MAT.iron,-.2,.94,0); tbox(mg,.4,.08,.13,MAT.iron,-.02,1.08,0);
  { const wh=new THREE.Mesh(new THREE.TorusGeometry(.2,.025,5,14),MAT.iron); wh.position.set(-.38,.38,-.05); wh.rotation.y=Math.PI/2; mg.add(wh); }
  { const cx=-W/2+.55, cz=1.15, ch=MC(0xd8d2c4); for(const k of[-1,1]){ tbox(H,.03,.005,1.1,ch,cx+k*.28,F+.005,cz,0,0,0,false); tbox(H,.58,.005,.03,ch,cx,F+.005,cz+k*.55,0,0,0,false); } }
  // the shared chest (right wall) : planks, iron bands, a heavy lid
  tbox(H,.7,.55,1.1,dk,W/2-.5,F+.28,-.6); for(const z of[-.95,-.25]) tbox(H,.74,.58,.06,MAT.iron,W/2-.5,F+.29,z); tbox(H,.74,.12,1.14,wood,W/2-.5,F+.6,-.6);
  tbox(H,.06,.12,.1,THC_BRASS,W/2-.86,F+.45,-.6);
  // a rug, a stool, a lantern on a hook, a pegboard with patterns
  tbox(H,2.6,.012,1.7,FM('thRug',fabTex('flannel',0x6a2a24,false)),0,F+.006,1.1,0,0,0,false);
  tcyl(H,.2,.18,.46,dk,-W/2+1.3,F+.23,-1.0,8);
  for(const [x,c] of [[-.9,0xe8e0d0],[-.4,0xd8ccb0],[.1,0xe8e0d0]]) tbox(H,.36,.5,.01,MC(c),x,F+1.55,-D/2+.11,0,0,RS(-.1,.1),false);
  H.visible=false; }
// the lights : the hearth (once it is yours) and a cold grey light before
const THC_L={fire:(()=>{ const p=thW(2.7,.6,-THC.D/2+.7); const l=lightSrc(p.x,p.y,p.z,0xff7a2a,0,2.2); return l; })(),
  cold:(()=>{ const p=thW(0,2,0); return lightSrc(p.x,p.y,p.z,0x8a9ab0,6,0); })()};
{ const p=thW(2.7,.4,-THC.D/2+.6); FIRES.push(THC_L.fireFx={x:p.x,y:p.y-.25,z:p.z,s:0}); }
// ---------- the teleporter plate (6.5) : a round stone plate of 2 m, carved with runes ; grey when off, ice blue (#5AD8FF) when on
const PLATE_TEX=canvasTex(256,256,(g,W,H)=>{ g.fillStyle='#000'; g.fillRect(0,0,W,H); g.strokeStyle='#fff'; g.fillStyle='#fff'; g.lineWidth=5;
  g.beginPath(); g.arc(W/2,H/2,112,0,7); g.stroke(); g.lineWidth=3; g.beginPath(); g.arc(W/2,H/2,86,0,7); g.stroke(); g.beginPath(); g.arc(W/2,H/2,30,0,7); g.stroke();
  for(let i=0;i<16;i++){ const a=i/16*6.283; g.save(); g.translate(W/2+Math.cos(a)*99,H/2+Math.sin(a)*99); g.rotate(a+Math.PI/2); g.lineWidth=2.5; g.beginPath();
    const k=i*7%5; g.moveTo(-5,-6); g.lineTo(k>2?5:-5,6); g.moveTo(5,-6); g.lineTo(k%2?-5:5,k>1?6:0); g.moveTo(0,-7); g.lineTo(0,k*2-3); g.stroke(); g.restore(); }
  for(let i=0;i<6;i++){ const a=i/6*6.283; g.lineWidth=2; g.beginPath(); g.moveTo(W/2+Math.cos(a)*30,H/2+Math.sin(a)*30); g.lineTo(W/2+Math.cos(a)*86,H/2+Math.sin(a)*86); g.stroke(); } });
function bldPlate(id,p,yFloor){ const g=new THREE.Group(); g.position.set(p.x,yFloor,p.z); scene.add(g);
  const stone=new THREE.Mesh(new THREE.CylinderGeometry(1,1.04,.1,28),MAT.stone); stone.position.y=.04; stone.receiveShadow=true; g.add(stone);
  const rm=new THREE.MeshLambertMaterial({color:0x6a6a70,emissive:new THREE.Color(0x5ad8ff),emissiveMap:PLATE_TEX,emissiveIntensity:0,transparent:true,opacity:.9,depthWrite:false});
  const top=new THREE.Mesh(new THREE.CircleGeometry(.98,28),rm); top.rotation.x=-Math.PI/2; top.position.y=.095; g.add(top);
  const col=new THREE.Mesh(new THREE.CylinderGeometry(.9,1,6,20,1,true),new THREE.MeshBasicMaterial({color:0x5ad8ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  col.position.y=3; col.visible=false; g.add(col);
  const light=lightSrc(p.x,yFloor+.5,p.z,0x5ad8ff,0,0);
  const P={id,g,rm,col,light,pos:V3(p.x,yFloor,p.z),lit:0,on:false,beam:0};
  P.i=addInteract({pos:P.pos,r:1.7,label:()=>bldOwned(id)?'The teleporter':'A round stone plate',act:()=>bldOwned(id)?openTeleport(id):say('',['(A round stone plate in the floor, carved with runes. Cold, grey, dead.)'])});
  PLATES.push(P); return P; }
const PLATES=[];
function plateTick(dt){ for(const P of PLATES){ const want=bldOwned(P.id)?1:0; P.lit=lerp(P.lit,want,Math.min(1,dt*(P.fast?2.5:.8)));
    P.rm.emissiveIntensity=P.lit*(1.3+.25*Math.sin(GAME.t*2.2+P.pos.x)); P.rm.color.setHex(P.lit>.5?0x8ab8c8:0x6a6a70); P.light.power=P.lit*10+P.beam*30;
    if(P.beam>0){ P.beam=Math.max(0,P.beam-dt*.5); P.col.visible=true; P.col.material.opacity=Math.min(.5,P.beam*.6); P.col.scale.y=1+(1-P.beam)*.3; } else P.col.visible=false; } }
const THC_PLATE=bldPlate('thornhollow',thW(0,0,-.2),THC.fy);
const THC_CHEST=bldChestSpot(thW(THC.W/2-1.3,0,-.6),'thornhollow');
const THC_MACH=bldMachineSpot(thW(-THC.W/2+1.3,0,-1.0),'thornhollow');
addInteract({pos:thW(-THC.W/2+1.25,0,1.15),r:1.4,label:()=>'Room for a second machine',when:()=>bldOwned('thornhollow'),act:()=>say('',['(A chalk outline on the planks. Room for a second machine. Your sewing members will use it.)'])});
addInteract({pos:thW(-1,0,-THC.D/2+1.2),r:1.7,label:()=>bldOwned('thornhollow')?'The workbench':'An old table',act:()=>say('',[bldOwned('thornhollow')?'(Your workbench : patterns, chalk, scissors. You sew at the machine.)':'(An old table, grey with dust.)'])});   // a piece of furniture : you sew at the machine (P70, step 4)
// ---------- the cabin itself, for the maps, the teleporter and waking up
bldPlaceCabin('thornhollow',{pos:V3(THC.T.x,THC.y0,THC.T.z),plate:THC_PLATE,wake:{p:thW(0,0,1.4),h:THC.T.ry+Math.PI},inside:p=>inRoom(THC_ROOM,p,-.1)});
// ---------- every frame : the furniture follows the deed, the fire, the plate ; scene 4 the first time you walk into it once it is yours
let thcShown=null;
function thcTick(dt){ plateTick(dt); const own=bldOwned('thornhollow');
  if(own!==thcShown){ thcShown=own; THC_G.home.visible=own; THC_G.empty.visible=!own; THC_L.fire.power=own?22:0; THC_L.fireFx.s=own?.55:0; THC_L.cold.power=own?0:6; }
  if(GAME.state!=='play'||player.dead) return;
  const inside=inRoom(THC_ROOM,player.pos,-.2);
  if(inside&&!S.st.thornFound){ S.st.thornFound=S.st.thornhollowFound=true; renderGoals(); }
  if(inside&&own&&!S.st.thornLit&&!cam.cine&&!UI.dlg){ S.st.thornLit=true; thcScene4(); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); thcTick(dt); }; }
// scene 4 (15, "La Thornhollow Cottage") : the plate lights up, seen from above ; then a first dot lights up on the map
function thcScene4(){ const P=THC_PLATE; P.fast=true; THC_PLATE.lit=0; document.body.classList.add('cine'); SFX.mythic();
  cine(V3(P.pos.x+.4,P.pos.y+5.2,P.pos.z+.6),P.pos.clone(),1.6);
  setTimeout(()=>{ P.beam=1; burst(P.pos.clone().add(V3(0,.4,0)),0x5ad8ff,120,5,1.4); SFX.good(); },700);
  setTimeout(()=>{ endCine(); P.fast=false; toast(3,'Your first teleporter','The stone plate in the floor. Every cabin you buy gets one.');
    setTimeout(()=>{ msg('<small style="font-size:12px;letter-spacing:.3em;color:#5ad8ff">THE MAP</small><br>A first dot lights up. The rest of the kingdom is still dark.',4); SFX.blip(); },1800); },3000); }

// ----- 18c_vaults.js
// ===================== 18c THE DUNMERE VAULTS (6.4 item 1, 5.8) : the town cabin. The iron door half sunk under an old stone house of the Low is 04d_dunmere.js.
// Inside : a red brick cellar, 12 x 8 m, iron shelves, padlocks everywhere, one oil lamp hanging ; strong colour : the copper of the locks.
// It is underground, so it is a room of its own (a pocket, 18_buildings.js) : down the steps, 1 second of black, and you are in.
const VLT=(()=>{ const R=bldPocket('vaults',12,8,4), fr=new Frame(R.x,R.y,R.z,0); return {R,fr}; })();
{ const {R,fr}=VLT, W=R.w, D=R.d, H=R.h, brick=wmat(stoneTex(0x7a3424,'v'),1,1), copper=SM({color:0xb8682a,metalness:.7,roughness:.35});
  // the floor of worn flagstones, the brick walls, the barrel vault
  fr.box(W+1,.4,D+1,MAT.cobble,0,-.2,0,1.2);
  for(const s of[-1,1]){ fr.box(W+1,H+1,.5,brick,0,H/2,s*(D/2+.25),1.4); fr.box(.5,H+1,D+1,brick,s*(W/2+.25),H/2,0,1.4); }
  for(let i=0;i<9;i++){ const a=i/8*Math.PI, r=D/2+.3; fr.box(W+1,.5,1.0,brick,0,H-1.2+Math.sin(a)*1.6+.25,-Math.cos(a)*r*.98,1.4,a-Math.PI/2,0,0); }
  fr.box(W+1,.4,D+1,brick,0,H+.75,0,1.4);
  for(const x of[-4,0,4]) for(let i=0;i<7;i++){ const a=i/6*Math.PI; fr.box(.3,.18,.55,MAT.stone,x,H-1.2+Math.sin(a)*1.55,-Math.cos(a)*(D/2-.1),0,a-Math.PI/2,0,0); }
  // iron shelves along the long walls, with crates, sacks, padlocked boxes ; copper locks everywhere
  for(const s of[-1,1]) for(const x of[-3.6,3.4]){ for(let k=0;k<4;k++) fr.box(2.2,.05,.6,MAT.iron,x,.35+k*.75,s*(D/2-.4)); for(const dx of[-1.05,1.05]) fr.box(.05,3,.05,MAT.iron,x+dx,1.5,s*(D/2-.1));
    for(let k=0;k<3;k++){ crate(fr,x+RS(-.7,.5),.38+k*.75,s*(D/2-.42),.42,RS(-.2,.2)); fr.box(.08,.1,.04,copper,x+RS(-.5,.5),.6+k*.75,s*(D/2-.73)); } }
  for(let i=0;i<14;i++) fr.box(.06,.09,.04,copper,RS(-5.5,5.5),RS(.6,2.6),(i%2?1:-1)*(D/2-.02));
  sack(fr,-5.2,0,-2.6); sack(fr,5.2,0,2.4); crate(fr,5.1,0,-2.7,.7,.3);
  // the exit : steps up to the iron door in the short wall (local -x)
  for(let k=0;k<4;k++) fr.box(.45,.2+k*.2,1.6,MAT.stone,-W/2+.25+(3-k)*.45,(.2+k*.2)/2,0,1);
  fr.geo(archGeo(1.6,2.6),MAT.stone,-W/2+.01,1.1,0,0,Math.PI/2,0); fr.geo(archGeo(1.2,2.3),MAT.iron,-W/2+.03,1.1,0,0,Math.PI/2,0);
  // the one oil lamp hanging from the vault
  fr.box(.03,1.2,.03,MAT.iron,0,H+.2-.6,1.6); fr.box(.3,.36,.3,MAT.iron,0,H-.85,1.6); fr.box(.22,.26,.22,glowMat(0x3a2210,0xffb050,2.2),0,H-.85,1.6,0,0,0,0,false);
  { const l=lightSrc(R.x,R.y+H-1.1,R.z+1.6,0xffa040,26,1.2); l.cave=true; }
  { const l=lightSrc(R.x-W/2+1.2,R.y+2.2,R.z,0xff8a40,8,.6); l.cave=true; }
  // the solids : the walls, the shelves, the steps you cannot walk through
  for(const s of[-1,1]){ addSolid(R.x,R.z+s*(D/2+.2),W+1,.6,0,R.y+H); addSolid(R.x+s*(W/2+.2),R.z,.6,D+1,0,R.y+H);
    for(const x of[-3.6,3.4]) addSolid(R.x+x,R.z+s*(D/2-.4),2.3,.8,0,R.y+3); }
  addSolid(R.x-W/2+.9,R.z,1.6,1.8,0,R.y+.8); addSolid(R.x+5.1,R.z-2.7,.8,.8,0,R.y+.8); }
// the three things, always in the same places (6.4) : the plate in the middle, the machine against one wall, the chest against the other
const VLT_PLATE=bldPlate('vaults',V3(VLT.R.x+.6,0,VLT.R.z),VLT.R.y);
{ const {R,fr}=VLT; const m=new THREE.Group(); m.position.set(R.x+4.6,R.y,R.z+2.9); scene.add(m);
  const tb=(w,h,d,mt,x,y,z)=>{ const o=new THREE.Mesh(boxGeo(w,h,d,.8),mt); o.position.set(x,y,z); o.castShadow=true; m.add(o); };
  for(const s of[-1,1]){ tb(.5,.7,.06,MAT.iron,0,.35,s*.45); } tb(.55,.05,1.05,MAT.plank,0,.73,0); tb(.16,.12,.44,MAT.iron,0,.82,0); tb(.14,.24,.08,MAT.iron,0,.94,-.2); tb(.13,.08,.4,MAT.iron,0,1.08,-.02);
  const c=new THREE.Group(); c.position.set(R.x+4.6,R.y,R.z-2.9); scene.add(c);
  const cb=(w,h,d,mt,x,y,z)=>{ const o=new THREE.Mesh(boxGeo(w,h,d,.8),mt); o.position.set(x,y,z); o.castShadow=true; c.add(o); };
  cb(1.1,.55,.7,MAT.plankD,0,.28,0); cb(1.14,.12,.74,MAT.plank,0,.6,0); for(const x of[-.35,.35]) cb(.06,.58,.74,MAT.iron,x,.29,0); cb(.1,.12,.06,SM({color:0xb8682a,metalness:.7,roughness:.35}),0,.45,.37);
  addSolid(R.x+4.6,R.z+2.9,.7,1.2,0,R.y+1.1); addSolid(R.x+4.6,R.z-2.9,1.2,.8,0,R.y+.8); }
bldChestSpot(V3(VLT.R.x+4.6,VLT.R.y,VLT.R.z-1.9),'vaults');
bldMachineSpot(V3(VLT.R.x+4.6,VLT.R.y,VLT.R.z+1.9),'vaults');
// the doors : down from the street, up from the cellar (you come out with your back to the door, 6.6)
const VLT_OUT=(()=>{ const y0=hAt(VAULTS.x,VAULTS.z), V=new Frame(VAULTS.x,y0,VAULTS.z,VAULTS.ry); return {door:V.world(0,0,1.35),out:V.world(0,0,3.6),h:VAULTS.ry}; })();
const VLT_IN={p:V3(VLT.R.x-VLT.R.w/2+2.4,0,VLT.R.z),h:Math.PI/2};
VLT.R.dim=1; VLT.R.ry=0;
bldPlaceCabin('vaults',{pos:V3(VAULTS.x,0,VAULTS.z),plate:VLT_PLATE,pocket:VLT.R,wake:VLT_IN,inside:p=>BLDROOM.pocket===VLT.R&&inRoom(VLT.R,p)});
addInteract({pos:VLT_OUT.door,r:2.2,label:()=>bldOwned('vaults')?'Go down into the Vaults':'The Vaults door',
  act:()=>bldOwned('vaults')?bldDoorTo(VLT_IN.p,VLT_IN.h,VLT.R):say('',['(An iron door, half sunk under the house. Padlocked. A paper nailed on it : "Property of the Land Office. Enquire with Master Quill, High Street.")'])});
addInteract({pos:V3(VLT.R.x-VLT.R.w/2+1.3,VLT.R.y,VLT.R.z),r:1.8,label:()=>'Go up to the street',when:()=>BLDROOM.pocket===VLT.R,act:()=>bldDoorTo(VLT_OUT.out,VLT_OUT.h,null)});
{ const _zn=zoneName; zoneName=function(p){ if(BLDROOM.pocket===VLT.R) return 'THE DUNMERE VAULTS'; if(THC_ROOM&&inRoom(THC_ROOM,p,-.1)) return 'THORNHOLLOW COTTAGE'; return _zn(p); }; }

// ----- 18d_land_office.js
// ===================== 18d THE LAND OFFICE (5.8, 6.2, 6.3, 6.4) : every purchase goes through Master Quill, at his counter on the High Street.
// Choosing a lot opens a map : where it is, what is next to it, its name, its price, what it gives, and "Mark it on my map" to go and look first.
// The counter and Quill himself are 04d_dunmere.js ; scene 4 (the signature) starts here and ends when you walk into the cottage (18b).
const QUILL='Master Quill';
const LO={view:null};
const LANDMARKS=[{n:'The Low market',x:LOWMKT.x,z:LOWMKT.z},{n:'The Hoard House',x:HOARD.x,z:HOARD.z},{n:'The quay',x:-30,z:128},{n:'Market Square',x:PLAZA.x,z:PLAZA.z},
  {n:'The castle',x:CASTLE.x,z:CASTLE.z},{n:'The Land Office',x:LANDOFFICE.x,z:LANDOFFICE.z},{n:"The Woodcutter's Hut",x:WOODHUT.x,z:WOODHUT.z},{n:'The goblin camp',x:GCAMP.x,z:GCAMP.z},
  {n:'Old Moss',x:GLADE.x,z:GLADE.z},{n:'The black brook',x:120,z:-640},{n:'The barrier',x:BARRIER.x,z:BARRIER.z}];
// a lot : a cabin (CABINS, BLDK) or a town lot (TOWNK, 18g)
const LO_SECTIONS=[];   // more lists for Quill's menu (18g adds the town lots) : functions returning html rows
function cabinWorld(id){ const c=CABINS[id]; if(c&&c.pos) return c.pos; const L=typeof TOWNK!=='undefined'&&TOWNK[id]; return L?L.pos:null; }
function lotInfo(id){ return BLDK[id]||(typeof TOWNK!=='undefined'&&TOWNK[id])||{name:id,color:'#ffcf7a'}; }
const cabinStatus=id=>{ if(bldOwned(id)) return 'Yours'; const why=bldCanBuy(id); return why||'For sale'; };
// ---------- the maps : a piece of the world map around a lot we have, or the kingdom (section 6.4's island coordinates) for the far ones
function loDrawLot(cv,id){ const g=cv.getContext('2d'), W=cv.width, H=cv.height, p=cabinWorld(id), c=lotInfo(id); g.fillStyle='#07050c'; g.fillRect(0,0,W,H);
  if(p){ const span=id==='vaults'||!BLDK[id]?150:260, k=W/span, M=mapBase, sc=M.S2; if(MAPSTATE.dirty) M.paint();
    const [px,py]=M.P(p.x,p.z); g.imageSmoothingEnabled=false; g.drawImage(M.c,px-span/2*sc,py-span*H/W/2*sc,span*sc,span*H/W*sc,0,0,W,H);
    const at=(x,z)=>[W/2+(x-p.x)*k,H/2+(z-p.z)*k];
    // the other cabins nearby, bought or not, and the landmarks
    g.font='600 11px Spectral,serif'; g.textAlign='left';
    for(const L of LANDMARKS){ const [x,y]=at(L.x,L.z); if(x<8||y<8||x>W-8||y>H-8||Math.hypot(L.x-p.x,L.z-p.z)<4) continue; g.fillStyle='rgba(239,233,223,.85)'; g.beginPath(); g.arc(x,y,2.5,0,7); g.fill(); g.fillStyle='rgba(239,233,223,.8)'; g.fillText(L.n,x+5,y+4); }
    for(const o of Object.values(CABINS)){ if(o.id===id||!o.pos) continue; const [x,y]=at(o.pos.x,o.pos.z); if(x<0||y<0||x>W||y>H) continue; g.fillStyle=bldOwned(o.id)?o.def.color:'#555'; g.beginPath(); g.arc(x,y,4,0,7); g.fill(); }
    // the compass of the minimap : north is world -x
    g.fillStyle='#ffcf7a'; g.font='900 14px Cinzel,serif'; g.fillText('N',12,H/2+5); g.fillStyle='rgba(255,207,122,.6)'; g.fillRect(26,H/2-1,14,2);
    loPin(g,W/2,H/2,c.color); g.fillStyle='#efe9df'; g.font='700 13px Cinzel,serif'; g.textAlign='center'; g.fillText(c.name,W/2,H/2-22); }
  else loDrawKingdom(cv,id); }
function loDrawKingdom(cv,id){ const g=cv.getContext('2d'), W=cv.width, H=cv.height, m=14, k=Math.min((W-2*m)/6000,(H-2*m)/4500);
  g.fillStyle='#07050c'; g.fillRect(0,0,W,H); const ox=(W-6000*k)/2, oy=(H-4500*k)/2, at=(x,y)=>[ox+x*k,oy+(4500-y)*k];
  g.fillStyle='#141020'; g.strokeStyle='rgba(216,180,106,.4)'; g.beginPath(); g.ellipse(W/2,H/2,6000*k/2,4500*k/2,0,0,7); g.fill(); g.stroke();
  g.font='600 10px Spectral,serif'; g.textAlign='center';
  for(const c of BLD.cabins){ const [x,y]=at(...c.doc_xy), own=bldOwned(c.id); g.fillStyle=own?c.color:'#2a2638'; g.beginPath(); g.arc(x,y,own?5:4,0,7); g.fill();
    if(own){ g.strokeStyle=c.color; g.globalAlpha=.4; g.beginPath(); g.arc(x,y,9,0,7); g.stroke(); g.globalAlpha=1; }
    g.fillStyle=own?'#efe9df':'rgba(239,233,223,.45)'; g.fillText(c.biome,x,y+15); }
  if(id){ const c=BLDK[id], [x,y]=at(...c.doc_xy); loPin(g,x,y,c.color); g.fillStyle='#efe9df'; g.font='700 12px Cinzel,serif'; g.fillText(c.name,x,y-22); } }
function loPin(g,x,y,col){ g.fillStyle=col; g.strokeStyle='#07050c'; g.lineWidth=2; g.beginPath(); g.moveTo(x,y); g.lineTo(x-7,y-13); g.arc(x,y-15,7,Math.PI*.8,Math.PI*.2); g.closePath(); g.fill(); g.stroke(); }
// ---------- the menu
function loMain(){ return ()=>{ const own=bldOwned('thornhollow'); let rows='';
  for(const c of BLD.cabins){ const st=cabinStatus(c.id), mine=st==='Yours';
    rows+=bRow(`<span class="dot" style="display:inline-block;background:${mine?c.color:'#3a3448'};margin-right:8px"></span>${c.name} <span style="opacity:.6">· ${c.biome}</span>`,mine?'Yours. '+c.perk:st==='For sale'?c.perk:st,mine?'':bldCost(c.price),()=>{ LO.view=c.id; bldOpen(loLot(c.id)); },mine?'on':''); }
  let adds='';
  if(own) for(const a of BLD.additions){ const has=!!S.st.adds[a.id]; adds+=bRow(a.name,has?'Built. '+a.gives:a.gives,has?'BUILT':bldCost(a.price,a.mats),has?null:()=>bldOpen(loAdd(a.id))); }
  return {title:'THE LAND OFFICE',sub:'"Land, lots, roofs. Everything has a page in my books." Registers up to the ceiling, one green lamp, the bell on the counter.',
    body:`<h3>THE CABINS · ONE PER BIOME</h3>${rows}${own?`<h3>THORNHOLLOW COTTAGE · ADDITIONS</h3>${adds}`:''}${LO_SECTIONS.map(f=>f()).join('')}`}; }; }
function loLot(id){ return ()=>{ const c=BLDK[id], st=cabinStatus(id), mine=st==='Yours', lack=bldLack(c.price,{}), can=!mine&&st==='For sale'&&!lack.length, placed=!!cabinWorld(id);
  let rows='';
  if(!mine) rows+=bRow(`Buy ${c.name}`,st!=='For sale'?st:lack.length?'Missing : '+lack.join(', '):'Master Quill signs, the place is yours.',bldCost(c.price),can?()=>loBuy(id):null);
  if(placed) rows+=bRow(S.st.marked===id?'Remove the mark from my map':'Mark it on my map',S.st.marked===id?'':'A gold pin on your map, to go and look before you pay.','',()=>{ S.st.marked=S.st.marked===id?null:id; msg(S.st.marked?`<b>${c.name}</b><br>Marked on your map.`:'Mark removed.',2); });
  rows+=bRow('Back','','',()=>bldOpen(loMain()));
  return {title:c.name.toUpperCase(),sub:`${c.biome}. ${c.perk}`,body:`<canvas id="lomap" width="760" height="300"></canvas><h3>${mine?'YOURS':st==='For sale'?'FOR SALE · '+bldCost(c.price):'NOT FOR SALE TO YOU · '+bldCost(c.price)}</h3>${c.guardian?`<div class="empty">Master Quill sells it once you have been there and beaten ${c.guardian}.</div>`:''}${rows}`,
    after:()=>{ const cv=$('lomap'); if(cv) loDrawLot(cv,id); }}; }; }
function loAdd(id){ return ()=>{ const a=BLD.additions.find(x=>x.id===id), lack=bldLack(a.price,a.mats); let rows='';
  rows+=bRow(`Build the ${a.name}`,lack.length?'Missing : '+lack.join(', '):'Paid now, standing next to your cottage when you get back.',bldCost(a.price,a.mats),lack.length?null:()=>loBuild(id));
  rows+=bRow('Back','','',()=>bldOpen(loMain()));
  return {title:a.name.toUpperCase(),sub:a.gives+' Money, and materials from the biomes (from your bag, then from the shared chest).',body:rows}; }; }
// ---------- buying (scene 4 the first time)
function loBuy(id){ const c=BLDK[id]; if(bldCanBuy(id)||!bldPay(c.price,{})) return; bldClose(); S.st.owned[id]=true; renderGoals();
  const lines=id==='thornhollow'?['<i>(You count the money out onto the counter. Small dirty bills. A lot of them.)</i>','<i>(Master Quill looks at the pile over his half-moon glasses. Then he laughs.)</i>',
      'Thornhollow. The hole at the back of Blackwood. Nobody has asked for that page in forty years.','<i>(He dips his quill and signs.)</i>','There. A roof, four walls, and the forest trying to eat both. Mind the plate in the floor.']
    :[`<i>(You count out ${c.price.toLocaleString('en')} $.)</i>`,pickS(['Another roof. You collect them like other people collect debts.','Signed. Try not to let anything nest in it.','It is yours. The page is yours. The problems are yours.']),'<i>(He signs.)</i>'];
  say(QUILL,lines,()=>{ SFX.fanfare(); toast(3,`${c.name} is yours`,id==='thornhollow'?'Go home : the cottage at the back of Blackwood.':c.perk); renderGoals(); }); }
function loBuild(id){ const a=BLD.additions.find(x=>x.id===id); if(!bldPay(a.price,a.mats)) return; bldClose(); S.st.adds[id]=1; SFX.forge(); renderGoals();
  say(QUILL,[pickS(['Builders. Expensive, slow, and they eat. It will be standing when you get back.','I will send the men. They do not like the forest. They like your money.','Signed. Another room you will fill with rags.']),'<i>(He signs.)</i>'],()=>toast(2,`The ${a.name}`,'Built next to Thornhollow Cottage.')); }
// ---------- Master Quill's counter
function talkQuill(){ if(!S.st.quillMet){ S.st.quillMet=true;
    say(QUILL,['<i>(A thin, dry man behind a huge leather register. Half-moon glasses, grey whiskers, a quill behind his ear.)</i>','Land, lots, roofs. Everything in Dunmere has a page in my books.','<i>(He looks at your rags.)</i> ...Yours is still blank. Ha.','Well. Money is money. What do you want?'],()=>bldOpen(loMain())); return; }
  bldOpen(loMain()); }
{ const n=DUNMERE.npcs&&DUNMERE.npcs.quill; if(n&&n.talk){ n.talk.label=()=>'Talk to Master Quill · the Land Office'; n.talk.act=talkQuill; } }
// ---------- the mark on your map (5.8 : "Marquer sur ma carte")
{ const _dm=drawMinimap; drawMinimap=function(focus,yaw){ _dm(focus,yaw); const id=S.st.marked, p=id&&cabinWorld(id); if(!p) return;
  const cv=$('minimap'), g=cv.getContext('2d'), W=cv.width, k=(W/2)/MAPR, th=yaw+Math.PI, dx=p.x-focus.x, dz=p.z-focus.z;
  let x=(dx*Math.cos(th)-dz*Math.sin(th))*k, y=(dx*Math.sin(th)+dz*Math.cos(th))*k; const r=Math.hypot(x,y), R=W/2-14; if(r>R){ x*=R/r; y*=R/r; }
  loPin(g,W/2+x,W/2+y,'#ffcf7a'); if(dxz(focus,p)<14){ S.st.marked=null; msg(`<b>${lotInfo(id).name}</b>`,2); } }; }
// ---------- the journal (J)
{ const _ql=QUEST.list; QUEST.list=function(){ const L=_ql.call(QUEST), st=S.st, t=L.find(g=>g.id==='thorn'); if(!t) return L;
    if(!bldOwned('thornhollow')){ t.s=`Somebody owns this land. Master Quill's Land Office, on the High Street : ${BLD.thornhollow_price.toLocaleString('en').replace(/,/g,' ')} $ (you have ${S.money} $).`; return L; }
    if(st.thornLit){ t.t='Thornhollow Cottage is yours'; t.done=true; t.cur=false; return L; }
    t.t='Go home to Thornhollow Cottage'; t.s='The cottage at the back of Blackwood is yours. Walk in.'; t.soft=false;
    if(!L.some(g=>g.cur&&!g.done&&!g.soft&&g!==t)){ L.forEach(g=>g.cur=false); t.cur=true; } return L; }; }

// ----- 18e_teleport.js
// ===================== 18e THE TELEPORTER (6.5) : stand on the plate of a cabin you own, choose another cabin you own, 3 seconds later you are there.
// The doc's rules : runes ice blue, a column of light, the screen fades to bluish white then comes back. Not while the Guard is after you
// (one star or more), not within 10 seconds of being hit. Your members never use it, only you.
function tpWhyNot(){ const T=BLD.teleport;
  if(bldWantedStars()>T.max_stars) return 'The Guard is after you. The runes stay dark.';
  if(player.lastHurt>0&&GAME.t-player.lastHurt<T.no_fight_s) return 'Not in the middle of a fight. The runes need a calm minute.';
  return ''; }
function openTeleport(fromId){ bldOpen(()=>{ const why=tpWhyNot(); let rows='';
  const dest=Object.values(CABINS).filter(c=>c.id!==fromId&&c.plate&&bldOwned(c.id));
  for(const c of dest) rows+=bRow(`<span class="dot" style="display:inline-block;background:${c.def.color};margin-right:8px"></span>${c.def.name} <span style="opacity:.6">· ${c.def.biome}</span>`,why||c.def.perk,'',why?null:()=>tpGo(fromId,c.id));
  if(!dest.length) rows='<div class="empty">No other cabin is yours yet. Every cabin you buy at the Land Office gets a plate like this one.</div>';
  const n=Object.values(CABINS).filter(c=>bldOwned(c.id)).length;
  return {title:'THE TELEPORTER',sub:`The runes glow ice blue under your feet. ${n} of ${BLD.cabins.length} cabins are yours.`,body:`<h3>WHERE TO</h3>${rows}`,
    after:()=>{ const c=document.createElement('canvas'); c.width=760; c.height=260; $('bld').insertBefore(c,$('bld').querySelector('h3')); loDrawKingdom(c,null); }}; }); }
function tpGo(fromId,toId){ const why=tpWhyNot(); if(why){ msg(why,2.5); return; } bldClose();
  const A=CABINS[fromId], B=CABINS[toId], T=BLD.teleport, half=T.fade_s*500; BLDTP.on=true;
  A.plate.beam=1; burst(player.pos.clone().add(V3(0,.6,0)),0x5ad8ff,60,3,1); SFX.mythic();
  $('tpfade').classList.add('on');
  setTimeout(()=>{ const p=B.plate.pos; bldPutHero(V3(p.x,0,p.z),B.wake?B.wake.h:player.h,B.pocket||null); B.plate.beam=1; S.st.lastCabin=toId;
    $('tpfade').classList.remove('on'); SFX.good(); },half);
  setTimeout(()=>{ BLDTP.on=false; msg(`<b>${B.def.name}</b>`,2); },half*2); }
// probe (?probe) : buy Thornhollow, walk in, check the plate, buy the Vaults, teleport there and back, then die and wake up in the last cabin
if(new URLSearchParams(location.search).has('probe')) window.__bld={
  own(id){ S.st.thornFound=true; S.st.owned[id]=true; return Object.keys(S.st.owned); },
  where(){ return {x:+player.pos.x.toFixed(1),y:+player.pos.y.toFixed(2),z:+player.pos.z.toFixed(1),pocket:BLDROOM.pocket&&BLDROOM.pocket.id,inside:bldInside&&bldInside.id,hAt:+hAt(player.pos.x,player.pos.z).toFixed(2)}; },
  go(id){ const c=CABINS[id]; bldPutHero(c.wake.p,c.wake.h,c.pocket||null); return this.where(); },
  tp(a,b){ tpGo(a,b); return BLDTP.on; },
  why:tpWhyNot, cabins:()=>Object.values(CABINS).map(c=>({id:c.id,plate:!!c.plate,pocket:!!c.pocket,owned:bldOwned(c.id)})) };
// ?play&probe&bldtest : runs the whole step 7 loop by itself and prints [bld] lines in the console
if(new URLSearchParams(location.search).has('bldtest')) setTimeout(()=>{ const L=(...a)=>console.log('[bld]',...a), sim=n=>__sdf.sim(n), talk=()=>{ while(UI.dlg) nextLine(); };
  try{ __sdf.hold(true);
    L('door planks cut',THC_CUT,'pockets',ROOMS.filter(r=>r.pocket).map(r=>r.id+'@'+r.x+','+r.z+' y'+r.y).join(' '));
    L('buy before found :',bldCanBuy('thornhollow')||'ok');
    S.money=5000; S.st.thornFound=true; talkQuill(); talk(); L('menu open',BUI.open,$('bld').querySelectorAll('.row').length,'rows'); bldOpen(loLot('vaults')); L('lot view rows',$('bld').querySelectorAll('.row').length,'map',!!$('lomap')); bldClose();
    loBuy('thornhollow'); talk(); L('owned',bldOwned('thornhollow'),'money',S.money);
    L('goal',JSON.stringify(QUEST.list().find(g=>g.id==='thorn')));
    L('outside',JSON.stringify(__bld.go('thornhollow'))); sim(30); L('after 30 frames',JSON.stringify(__bld.where()),'lit',S.st.thornLit,'cine',!!cam.cine);
    sim(240); L('scene 4 over, cine',!!cam.cine,'plate lit',THC_PLATE.lit.toFixed(2));
    player.fightT=0; S.hp=10; sim(200); L('heal in cabin, hp',S.hp,'lastCabin',S.st.lastCabin);
    openTeleport('thornhollow'); L('tp menu rows',$('bld').querySelectorAll('.row').length,$('bld').querySelector('.empty')?'(none yet)':''); bldClose();
    S.money+=2000; loBuy('vaults'); talk(); L('vaults owned',bldOwned('vaults'));
    player.lastHurt=GAME.t; L('right after a hit :',tpWhyNot()); player.lastHurt=GAME.t-20; L('20 s later :',tpWhyNot()||'ok');
    __bld.tp('thornhollow','vaults'); L('tp on',BLDTP.on);
    __sdf.hold(false); setTimeout(()=>{ L('in the vaults',JSON.stringify(__bld.where())); __sdf.hold(true); sim(20); L('after 20 frames',JSON.stringify(__bld.where()));
      __bld.tp('vaults','thornhollow'); __sdf.hold(false); setTimeout(()=>{ L('back home',JSON.stringify(__bld.where()));
        S.st.chest.mat.timber=10; S.st.chest.mat.stone=5; S.money=20000; L('workshop lack',bldLack(1500,{timber:10}).join(',')||'none'); S.st.chest.mat.timber=25;
        loBuild('workshop'); talk(); loBuild('chapel'); talk(); L('adds',JSON.stringify(S.st.adds),'money',S.money,'chest',JSON.stringify(S.st.chest.mat));
        addsTick(); L('workshop shown',ADD.workshop.g.visible,'solids on',ADD.chapel.solids.filter(x=>!x.off).length,'armory hidden',!ADD.armory.g.visible);
        openChapel(); for(let k=0;k<3;k++) $('bld').querySelector('.row:not(.no):not(.on)').click(); L('pieces',JSON.stringify(S.st.chapelPieces),'cap',bldMemberCap(),'trust',bldTrustBonusPct()); bldClose();
        L('lock : armory needs',bldLack(4000,{chitin:5,iron:5}).join(','));
        die(); setTimeout(()=>{ L('woke up',JSON.stringify(__bld.where()),'dead',player.dead); L('DONE'); },3200); },3400); },3400);
  }catch(e){ L('ERROR',e.message,e.stack.split('\n')[1]); } },1500);
// ?play&probe&bldshot=thornhollow : stand in a cabin of yours for a screenshot (headless Chrome --screenshot)
{ const q=new URLSearchParams(location.search), id=q.get('bldshot'); if(id&&q.has('probe')) setTimeout(()=>{ __sdf.hold(true); S.st.thornFound=true; S.st.thornLit=true;
  for(const k of (q.get('own')||'thornhollow,vaults').split(',')) if(k) S.st.owned[k]=true; for(const k of (q.get('adds')||'').split(',')) if(k) S.st.adds[k]=1; if(q.has('pieces')) S.st.chapelPieces=BLD.chapel_pieces.map((_,i)=>i);
  const c=CABINS[id]; if(c) bldPutHero(c.wake.p,c.wake.h+(+q.get('turn')||0),c.pocket||null); else bldPutHero(V3(THORNHOLLOW.x+(+q.get('dx')||0),0,THORNHOLLOW.z+(+q.get('dz')||0)),+q.get('h')||0);
  __sdf.sim(200); if(q.has('cx')){ const T=q.get('lot')?TOWNK[q.get('lot')].pos:THORNHOLLOW, y=hAt(T.x,T.z); camera.position.set(T.x+(+q.get('cx')),y+(+q.get('cy')),T.z+(+q.get('cz'))); camera.lookAt(T.x+(+q.get('lx')||0),y+1,T.z+(+q.get('lz')||0)); }
  __sdf.draw(); console.log('[bld] shot',id); },1200); }

// ----- 18f_additions.js
// ===================== 18f THE ADDITIONS (6.3) : bought at the Land Office (18d), they stand in Thornhollow's yard the moment the deed is signed.
// Workshop (2 more machines), the Chapel (walk-in, renovated piece by piece : 24 pieces, the member cap and the trust come from them),
// Crew Quarters (just to look good), the Armory (5 mannequins), the Sanctuary (a pen), the Banner Tower (+20 % interested people, for step 6).
// Layout in the cottage's frame (door at local +z) : workshop on the left wall, chapel on the right, crew and armory behind, pen front left, tower front right.
const ADD={};
const adHas=id=>!!S.st.adds[id];
function bldRecruitBonusPct(){ return adHas('tower')?20:0; }   // for step 6 : the recruiters' finds
// a building of the yard : a group in the cottage's frame, its solids (off until it is bought), its interactions (only once it is bought)
function adPlace(id,lx,lz,w,d){ const p=thW(lx,0,lz), y=hAt(p.x,p.z), g=new THREE.Group(); g.position.set(p.x,y,p.z); g.rotation.y=THC.T.ry; g.visible=false; scene.add(g);
  const A={id,g,y,lx,lz,w,d,solids:[],at:(x,z)=>thW(lx+x,0,lz+z)}; ADD[id]=A; return A; }
function adSolid(A,x,z,w,d,h=3){ const p=A.at(x,z); const s=addSolid(p.x,p.z,w,d,THC.T.ry,A.y+h); setSolid(s,false); A.solids.push(s); return s; }
function adAct(A,x,z,label,act,r=1.8){ const p=A.at(x,z); return addInteract({pos:V3(p.x,A.y,p.z),r,label:()=>label,when:()=>adHas(A.id),act}); }
const AD_WOOD=wmat(plankTex(0x5a4430,'ad'),1,1), AD_GREY=wmat(plankTex(0x6a625a,'adg'),1,1), AD_STONE=MAT.stone;
// a sloped roof : two slabs meeting at the ridge (along local z)
function adRoof(g,w,d,h,pitch,mat){ const s=Math.hypot(w/2,pitch); for(const k of[-1,1]){ const m=tbox(g,s+.25,.12,d+.5,mat,k*w/4,h+pitch/2,0); m.rotation.z=-k*Math.atan2(pitch,w/2); } }
// ---------- the Workshop : a lean-to on the left wall, two more machines
{ const A=adPlace('workshop',-THC.W/2-1.75,-.3,3.4,5.2), g=A.g;
  for(const [x,z] of[[-1.6,-2.5],[-1.6,2.5]]) tcyl(g,.09,.11,2.4,MAT.beam,x,1.2,z,6);
  { const r=tbox(g,3.8,.1,5.6,MAT.shingle,0,2.55,0); r.rotation.z=.32; }
  tbox(g,3.2,.08,5,AD_GREY,0,.05,0);
  for(const z of[-1.2,1.2]){ const mg=new THREE.Group(); mg.position.set(-.3,0,z); g.add(mg);
    for(const s of[-1,1]) tbox(mg,.06,.7,.5,MAT.iron,s*.45,.35,0); tbox(mg,1.05,.05,.55,AD_WOOD,0,.73,0); tbox(mg,.44,.12,.16,MAT.iron,0,.82,0); tbox(mg,.08,.24,.14,MAT.iron,-.2,.94,0); tbox(mg,.4,.08,.13,MAT.iron,-.02,1.08,0);
    adAct(A,-.3,z,'Sew at the workshop machine',()=>openSew(),1.5); }
  tbox(g,.5,.9,.5,AD_WOOD,1.1,.45,-2.1); tbox(g,.4,.3,.4,MC(0x6a3040),1.1,1.05,-2.1);   // a crate of rolls
  adSolid(A,-1.6,0,.3,5.2,2.5); }
// ---------- the Chapel : walk-in, its pieces appear as you buy them
const CHAP={W:5.4,D:8,H:3.2};
const CHP=[];   // CHP[i] : the meshes of piece i (BLD.chapel_pieces order)
{ const A=adPlace('chapel',7.7,-1,CHAP.W,CHAP.D), g=A.g, W=CHAP.W, D=CHAP.D, H=CHAP.H, F=.18;
  tbox(g,W+.3,F,D+.3,AD_STONE,0,F/2,0); tbox(g,W-.2,.04,D-.2,AD_GREY,0,F+.02,0);
  const wall=(w,h,d,x,y,z)=>tbox(g,w,h,d,AD_WOOD,x,y,z);
  wall(.2,H,D,-W/2,H/2,0); wall(.2,H,D,W/2,H/2,0); wall(W,H,.2,0,H/2,-D/2);
  wall(W/2-.7,H,.2,-(W/4+.35),H/2,D/2); wall(W/2-.7,H,.2,W/4+.35,H/2,D/2); wall(1.4,H-2.3,.2,0,2.3+(H-2.3)/2,D/2);
  { const tri=new THREE.Shape([new THREE.Vector2(-W/2,0),new THREE.Vector2(W/2,0),new THREE.Vector2(0,1.6)]); for(const z of[-D/2,D/2]){ const m=new THREE.Mesh(new THREE.ShapeGeometry(tri),AD_WOOD); m.position.set(0,H,z); g.add(m); const b=m.clone(); b.rotation.y=Math.PI; g.add(b); } }
  adRoof(g,W,D,H,1.6,MAT.shingle);
  // the little steeple at the back
  tbox(g,1.2,2,1.2,AD_WOOD,0,H+1.6+1,-D/2+.8); { const c=new THREE.Mesh(new THREE.ConeGeometry(.95,1.8,4),MAT.shingle); c.position.set(0,H+1.6+2.9,-D/2+.8); c.rotation.y=Math.PI/4; g.add(c); }
  // the old windows (side walls), dark until the stained glass
  const glass=[]; for(const s of[-1,1]) for(const z of[-2,1]){ glass.push(tbox(g,.06,1.1,.7,MAT.winDark,s*(W/2+.02),1.9,z,0,0,0,false)); }
  // ---------- the 24 pieces
  const P=(i,...m)=>{ CHP[i]=(CHP[i]||[]).concat(m); m.forEach(x=>x.visible=false); };
  const pew=(x,z,c)=>{ const pg=new THREE.Group(); pg.position.set(x,F,z); g.add(pg); tbox(pg,1.7,.08,.45,MC(c),0,.45,0); tbox(pg,1.7,.5,.07,MC(c),0,.7,-.22); for(const s of[-1,1]) tbox(pg,.07,.45,.4,MC(c),s*.8,.22,0); return pg; };
  [[-1.25,1.6,0x5a4430],[1.25,1.6,0x6a5040],[-1.25,.2,0x4a3a2a],[1.25,.2,0x705848]].forEach((a,i)=>P(i,pew(...a)));
  { const st=new THREE.Group(); st.position.set(1.9,F,2.9); g.add(st); tcyl(st,.18,.2,.06,AD_WOOD,0,.5,0,8); for(let k=0;k<3;k++){ const l=tcyl(st,.03,.03,.5,AD_WOOD,Math.cos(k*2.1)*.13,.25,Math.sin(k*2.1)*.13,5); } P(4,st); }
  P(5,tbox(g,3.2,.22,1.6,MC(0x7a6a50),0,F+.11,-D/2+1.6));                                   // the pallet stage
  P(6,tbox(g,W-.6,.4,2,AD_WOOD,0,F+.2,-D/2+1.4));                                            // the real wooden stage
  { const cg=new THREE.Group(); g.add(cg); for(let k=0;k<7;k++){ tcyl(cg,.03,.03,.22,MC(0xe8e0c8),-1.5+k*.5,F+.55,-D/2+.35,6); } tbox(cg,3.6,.5,.25,AD_WOOD,0,F+.25,-D/2+.3); P(7,cg); }
  const lantL=[]; { const lg=new THREE.Group(); g.add(lg); for(const s of[-1,1]) for(const z of[-1.5,1.8]){ tbox(lg,.2,.28,.2,glowMat(0x3a2408,0xffb050,2),s*(W/2-.25),2.2,z); } P(8,lg); }
  P(9,...glass.map(m=>{ const c=m.clone(); c.material=glowMat(0x302040,0x8a50ff,1.2); c.position.x*=1.002; g.add(c); return c; }));
  { const hg=new THREE.Group(); g.add(hg); const ring=new THREE.Mesh(new THREE.TorusGeometry(.6,.04,6,18),MAT.iron); ring.rotation.x=Math.PI/2; ring.position.set(0,H-.4,.4); hg.add(ring);
    for(let k=0;k<8;k++) tbox(hg,.06,.12,.06,glowMat(0x3a2408,0xffd080,2.4),Math.cos(k*.785)*.6,H-.3,.4+Math.sin(k*.785)*.6); tbox(hg,.02,.5,.02,MAT.iron,0,H-.05,.4); P(10,hg); }
  { const lc=new THREE.Group(); lc.position.set(-1.6,F+.4,-D/2+1.9); g.add(lc); tbox(lc,.12,1.1,.12,AD_WOOD,0,.55,0); const t=tbox(lc,.5,.06,.4,AD_WOOD,0,1.12,0); t.rotation.x=.35; tbox(lc,.36,.03,.28,MC(0xe8e0c8),0,1.16,0,0,.35); P(11,lc); }
  P(12,tbox(g,1.4,.02,D-3.4,MC(0x6a1a2a),0,F+.03,.9,0,0,0,false));
  { const bt=bannerTex(true); [[-W/2+.12,-2.6],[W/2-.12,-2.6],[-W/2+.12,.4],[W/2-.12,.4]].forEach(([x,z],i)=>{ const b=new THREE.Mesh(new THREE.PlaneGeometry(.55,1.35),new THREE.MeshLambertMaterial({map:bt.map,transparent:true,side:THREE.DoubleSide}));
    b.position.set(x,2.05,z); b.rotation.y=x<0?Math.PI/2:-Math.PI/2; g.add(b); P(13+i,b); }); }
  { const dg=new THREE.Group(); g.add(dg); for(const s of[-1,1]){ const d=tbox(dg,.66,2.2,.08,MC(0x4a2a1a),s*1.05,1.1+F,D/2+.12); d.rotation.y=s*1.1; d.position.x=s*1.25; d.position.z=D/2+.42; } P(17,dg); }
  { const bell=new THREE.Mesh(new THREE.CylinderGeometry(.18,.38,.5,12,1,true),THC_BRASS.clone()); bell.position.set(0,H+1.6+1.1,-D/2+.8); bell.material.side=THREE.DoubleSide; g.add(bell);
    const op=tbox(g,1.24,.7,1.24,MC(0x14101a),0,H+1.6+1.1,-D/2+.8,0,0,0,false); op.scale.set(1,1,.5); P(18,bell); }
  P(19,tbox(g,.07,1.3,2.2,MAT.winLit,-W/2-.03,1.8,2.5,0,0,0,false));
  { const ng=new THREE.Group(); g.add(ng); for(const s of[-1,1]) for(const z of[-2.6,-.4,1.8]) tcyl(ng,.13,.15,H,AD_STONE,s*(W/2-.5),F+H/2,z,8); P(20,ng); }
  { const rl=new THREE.Group(); g.add(rl); tbox(rl,W-.4,.12,1.2,AD_WOOD,0,2.35,D/2-.8); for(let k=0;k<9;k++) tbox(rl,.05,.5,.05,AD_WOOD,-W/2+.5+k*.55,2.65,D/2-1.38); tbox(rl,W-.4,.05,.05,AD_WOOD,0,2.9,D/2-1.38); P(21,rl); }
  { const al=new THREE.Group(); g.add(al); tbox(al,1.6,.9,.7,AD_STONE,0,F+.6,-D/2+1.2); tbox(al,1.7,.04,.8,MC(0xe8e0d0),0,F+1.06,-D/2+1.2); tcyl(al,.06,.08,.3,THC_BRASS,0,F+1.24,-D/2+1.2,8); P(22,al); }
  { const sg=new THREE.Group(); sg.position.set(1.7,F+.4,-D/2+.9); g.add(sg); const ms=MC(0x9a948a); tbox(sg,.6,.4,.5,ms,0,.2,0); tbox(sg,.42,.85,.28,ms,0,.85,0); tcyl(sg,.14,.14,.26,ms,0,1.42,0,10); const tq=new THREE.Mesh(new THREE.ConeGeometry(.16,.3,10),ms); tq.position.y=1.68; sg.add(tq); P(23,sg); }
  CHAP.F=F; CHAP.lights=[0,1].map(k=>{ const p=A.at(0,k?1.5:-2); return lightSrc(p.x,A.y+2.2,p.z,0xffb060,0,.6); });
  // walls and doorway as solids, the floor, the room (camera stays inside, light goes down)
  { const ws=(x,z,w,d)=>adSolid(A,x,z,w,d,H+1.6); ws(0,-D/2,W+.3,.3); ws(-W/2,0,.3,D+.3); ws(W/2,0,.3,D+.3); ws(-(W/4+.35),D/2,W/2-.7,.3); ws(W/4+.35,D/2,W/2-.7,.3); }
  { const c=A.at(0,0); CHAP.room={x:c.x,z:c.z,y:A.y+F,ry:THC.T.ry,w:W-.3,d:D-.3,h:H-.1,dim:.45}; CHAP.floor={x:c.x,z:c.z,ry:THC.T.ry,w:W,d:D,y:A.y+F}; }
  adAct(A,-1.6,-D/2+2.6,'Renovate the chapel',()=>openChapel(),1.8);
  CHAP.A=A; }
let chShown=-1;
function chapelTick(){ const n=S.st.chapelPieces.length+(adHas('chapel')?100:0); if(n===chShown) return; chShown=n;
  const own=new Set(S.st.chapelPieces); CHP.forEach((ms,i)=>ms&&ms.forEach(m=>m.visible=own.has(i)));
  for(const L of CHAP.lights) L.power=adHas('chapel')?(own.has(8)?14:4)+(own.has(10)?14:0):0;
  if(adHas('chapel')&&!CHAP.floorOn){ CHAP.floorOn=true; bldFloor(CHAP.floor); ROOMS.push(CHAP.room); } }
function openChapel(){ bldOpen(()=>{ const own=new Set(S.st.chapelPieces), C=BLD.chapel; let rows='';
  BLD.chapel_pieces.forEach((p,i)=>{ const has=own.has(i), lack=bldLack(p.price,{});
    rows+=bRow(p.n,has?'In place.':lack.length?'Missing '+lack.join(', '):'',has?'IN PLACE':bldCost(p.price),has||lack.length?null:()=>{ if(!bldPay(p.price,{})) return; S.st.chapelPieces.push(i); SFX.forge(); toast(1,p.n,'The chapel looks a little less sad.'); },has?'on':''); });
  const n=own.size, next=C.pieces_per_level-n%C.pieces_per_level;
  return {title:'THE CHAPEL',sub:`${n} of ${BLD.chapel_pieces.length} pieces. Members you can keep : <b>${bldMemberCap()}</b> (every ${C.pieces_per_level} pieces : +${C.members_per_level}, ${next} more for the next). Trust of the faithful : +${bldTrustBonusPct()} %.`,
    body:`<h3>RENOVATION · PIECE BY PIECE</h3>${rows}`}; }); }
// ---------- Crew Quarters : a long bunkhouse, a lit window, a bench outside
{ const A=adPlace('crew',-3.2,-7.4,5.4,3), g=A.g, W=5.4, D=3, H=2.4;
  tbox(g,W+.2,.15,D+.2,AD_STONE,0,.07,0); tbox(g,W,H,D,AD_GREY,0,H/2+.15,0); { const rg=new THREE.Group(); rg.rotation.y=Math.PI/2; g.add(rg); adRoof(rg,D,W,H+.15,.9,MAT.shingle);
    const tri=new THREE.Shape([new THREE.Vector2(-D/2,0),new THREE.Vector2(D/2,0),new THREE.Vector2(0,.9)]); for(const x of[-W/2,W/2]){ const m=new THREE.Mesh(new THREE.ShapeGeometry(tri),AD_GREY); m.material.side=THREE.DoubleSide; m.position.set(x,H+.15,0); m.rotation.y=Math.PI/2; g.add(m); } }
  tbox(g,.9,1.9,.06,MC(0x3a2418),-1.6,1.1,D/2+.02); for(const x of[.2,1.6]) tbox(g,.7,.5,.06,MAT.winLit,x,1.5,D/2+.02,0,0,0,false);
  tbox(g,1.6,.08,.4,AD_WOOD,.9,.45,D/2+.6); for(const s of[-1,1]) tbox(g,.08,.4,.36,AD_WOOD,.9+s*.7,.22,D/2+.6);
  { const p=A.at(.9,D/2+.4); A.light=lightSrc(p.x,A.y+1.6,p.z,0xffb060,0,.4); }
  adSolid(A,0,0,W+.2,D+.2,H+1.2); adAct(A,-1.6,D/2+.6,'Crew Quarters',()=>say('',['(Bunks, a stove, socks drying on a string. Your members with no job hang around here.)']),1.6); }
// ---------- the Armory : an open shed, 5 mannequins
{ const A=adPlace('armory',3.4,-7.4,4.2,2.6), g=A.g, W=4.2, D=2.6, H=2.4;
  tbox(g,W+.2,.15,D+.2,AD_STONE,0,.07,0); tbox(g,W,H,.15,AD_WOOD,0,H/2+.15,-D/2); for(const s of[-1,1]) tbox(g,.15,H,D,AD_WOOD,s*W/2,H/2+.15,0);
  { const r=tbox(g,W+.5,.12,D+.6,MAT.shingle,0,H+.35,0); r.rotation.x=-.2; }
  for(let k=0;k<5;k++){ const x=-1.6+k*.8, mq=new THREE.Group(); mq.position.set(x,.15,-.2); g.add(mq); tcyl(mq,.03,.03,.9,MAT.iron,0,.45,0,5); tcyl(mq,.14,.18,.6,MC(0xc8b89a),0,1.2,0,8); tcyl(mq,.06,.06,.1,MC(0xc8b89a),0,1.55,0,6); const h=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),MC(0xc8b89a)); h.position.y=1.72; mq.add(h); }
  adSolid(A,0,-D/2,W,.3,H+.5); for(const s of[-1,1]) adSolid(A,s*W/2,0,.3,D,H+.5);
  adAct(A,0,D/2+.4,'The armory',()=>say('',['(Five mannequins, five empty hooks. Each one will keep a whole build : clothes, weapon, accessories.)']),1.8); }
// ---------- the Sanctuary : a fenced pen with a shelter and a trough
{ const A=adPlace('sanctuary',-7.4,6,6,5), g=A.g, W=6, D=5;
  const post=(x,z)=>{ const p=A.at(x,z); tcyl(g,.07,.08,1.1,MAT.beam,x,hAt(p.x,p.z)-A.y+.55,z,6); };
  for(let x=-W/2;x<=W/2+.01;x+=1){ post(x,-D/2); post(x,D/2); } for(let z=-D/2+1;z<D/2;z+=1){ post(-W/2,z); if(Math.abs(z)>.6) post(W/2,z); }
  for(const y of[.45,.85]){ tbox(g,W,.06,.05,MAT.beam,0,y,-D/2); tbox(g,W,.06,.05,MAT.beam,0,y,D/2); tbox(g,.05,.06,D,MAT.beam,-W/2,y,0); for(const s of[-1,1]) tbox(g,.05,.06,D/2-.6,MAT.beam,W/2,y,s*(D/4+.3)); }
  tbox(g,2.4,.08,1.8,MAT.shingle,-1.6,1.6,-1.4); for(const [x,z] of[[-2.7,-.6],[-.5,-.6]]) tcyl(g,.06,.06,1.6,MAT.beam,x,.8,z,6); tbox(g,2.4,1.5,.08,AD_GREY,-1.6,.8,-2.25);
  tbox(g,1.2,.3,.4,AD_WOOD,1.4,.15,-1.6); tbox(g,1.1,.05,.3,MC(0x3a5a6a),1.4,.31,-1.6,0,0,0,false); tbox(g,1.4,.25,1,MC(0x8a7a40),-1.6,.12,-1.4);
  for(const [x,z,w,d] of[[0,-D/2,W,.2],[0,D/2,W,.2],[-W/2,0,.2,D],[W/2,-D/4-.3,.2,D/2-.6],[W/2,D/4+.3,.2,D/2-.6]]) adSolid(A,x,z,w,d,1.2);
  adAct(A,W/2+.3,0,'The Sanctuary',()=>say('',[S.mossJoined?'(Old Moss could rest here between two weekly meetings. Your sacred creatures will live here and give you their perks.)':'(Straw, a trough, a shelter. Your sacred creatures will live here and give you their perks.)']),2); }
// ---------- the Banner Tower : wood on a stone foot, a platform, the SDF banner up high
{ const A=adPlace('tower',7,7.2,2.2,2.2), g=A.g, H=8.5;
  tbox(g,2.4,1.2,2.4,AD_STONE,0,.6,0); for(const sx of[-1,1]) for(const sz of[-1,1]) tcyl(g,.12,.14,H,MAT.beam,sx*.9,H/2,sz*.9,6);
  for(let y=2.2;y<H;y+=2.1) for(const k of[0,1]){ const b=tbox(g,2.5,.08,.08,MAT.beam,0,y,k?.9:-.9); b.rotation.z=.6; const c=tbox(g,.08,.08,2.5,MAT.beam,k?.9:-.9,y+1,0); c.rotation.x=.6; }
  tbox(g,2.6,.14,2.6,AD_WOOD,0,H,0); for(const s of[-1,1]){ tbox(g,2.6,.6,.06,AD_WOOD,0,H+.35,s*1.27); tbox(g,.06,.6,2.6,AD_WOOD,s*1.27,H+.35,0); }
  { const c=new THREE.Mesh(new THREE.ConeGeometry(1.9,1.3,4),MAT.shingle); c.position.y=H+2.2; c.rotation.y=Math.PI/4; g.add(c); for(const sx of[-1,1]) for(const sz of[-1,1]) tcyl(g,.06,.06,1.6,MAT.beam,sx*1.2,H+.8,sz*1.2,5); }
  tcyl(g,.04,.04,2.6,MAT.iron,0,H+3.9,0,5);
  const bt=bannerTex(true); A.flag=new THREE.Mesh(new THREE.PlaneGeometry(1.4,3.4),new THREE.MeshLambertMaterial({map:bt.map,transparent:true,side:THREE.DoubleSide,emissive:0x221020}));
  A.flag.position.set(0,H-1.2,1.36); g.add(A.flag); const f2=A.flag.clone(); f2.position.z=-1.36; g.add(f2);
  { const p=A.at(0,0); A.light=lightSrc(p.x,A.y+H+.6,p.z,0xff7a40,0,.7); }
  adSolid(A,0,0,2.4,2.4,H+2); adAct(A,0,1.6,'The Banner Tower',()=>say('',['(Your SDF banner, high above Blackwood. Your recruiters find 20 % more interested people.)']),2); }
// ---------- every frame : what stands follows what you bought
let adShown='';
function addsTick(){ const key=BLD.additions.map(a=>adHas(a.id)?1:0).join(''); chapelTick(); if(key===adShown) return; adShown=key;
  for(const A of Object.values(ADD)){ const on=adHas(A.id); A.g.visible=on; A.solids.forEach(s=>setSolid(s,on)); if(A.light) A.light.power=on?(A.id==='tower'?18:8):0; } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); addsTick(); }; }
{ const _zn=zoneName; zoneName=function(p){ if(CHAP.floorOn&&inRoom(CHAP.room,p,-.1)) return 'THE CHAPEL'; return _zn(p); }; }

// ----- 18g_town_lots.js
// ===================== 18g THE TLOT LOTS (5.8) : 68 lots in Dunmere, all bought from Master Quill like the cabins.
// The 60 houses are the 60 demo houses (HOUSES, 02_terrain.js, the chapel left out) : the 30 nearest the sea are the Low, the next 20 the houses
// of the Place, the 10 highest up the villas of the High Street. Rents come once a "day" (data : town.day_s, the game has no clock yet).
// An owned lot flies a small SDF banner. Data : buildings.json > town.
const TLOT=BLD.town, TOWNK={}, TOWN_LOTS=[];
function townLot(o){ TOWNK[o.id]=o; TOWN_LOTS.push(o); return o; }
const tgroup=id=>TLOT.groups.find(g=>g.id===id);
{ const hs=HOUSES.filter(h=>!h.chapel), sh=SHACKS.slice().sort((a,b)=>b.z-a.z);
  const near=(L,P)=>{ let bi=-1,bd=1e9; L.forEach((h,i)=>{ const d=Math.hypot(h.x-P.x,h.z-P.z); if(d<bd){ bd=d; bi=i; } }); return bi<0?null:L.splice(bi,1)[0]; };
  const nearest=(L,P,k)=>{ const out=[]; for(let i=0;i<k&&L.length;i++) out.push(near(L,P)); return out; };
  const priced=(L,g)=>{ const by=[...L].sort((a,b)=>a.w*a.d-b.w*b.d), r=g.price[1]>=20000?1000:100; L.forEach(h=>{ const k=L.length>1?by.indexOf(h)/(L.length-1):0; h.lotPrice=Math.round((g.price[0]+(g.price[1]-g.price[0])*k)/r)*r; }); };
  const street=(L,g,pre)=>{ const per=Math.ceil(L.length/g.streets.length), byX=[...L].sort((a,b)=>a.x-b.x); priced(L,g);
    g.streets.forEach((st,si)=>byX.slice(si*per,si*per+per).sort((a,b)=>b.z-a.z).forEach((h,k)=>townLot({id:pre+'_'+(si*per+k),group:g.id,name:g.names?g.names[si*per+k]||`${g.name} ${k+1}`:`${k+1} ${st}`,street:st,
      pos:V3(h.x,hAt(h.x,h.z),h.z),price:h.lotPrice,per_day:g.per_day,gives:g.gives,house:h}))); };
  // the Low : its shacks, the nearest the sea first (houses if there are not 30 of them)
  const low=sh.slice(0,30); for(const h of nearest(hs,LOWMKT,Math.max(0,30-low.length))) low.push(h); street(low,tgroup('low'),'low');
  const innH=near(hs,PLAZA), place=nearest(hs,PLAZA,20); street(place,tgroup('place'),'place');
  const villas=hs.sort((a,b)=>a.z-b.z).splice(0,10), gildH=near(hs,LANDOFFICE); street(villas,tgroup('villa'),'villa');
  const one=(id,P,house)=>{ const g=tgroup(id); townLot({id,group:id,name:g.name,street:g.street,pos:V3(P.x,hAt(P.x,P.z),P.z),price:g.price[0],per_day:g.per_day,gives:g.gives,house}); };
  one('stall',{x:LOWMKT.x+4,z:LOWMKT.z+2}); one('inn',innH||{x:PLAZA.x+16,z:PLAZA.z-6},innH); one('beach',{x:40,z:coastZ(40)+6}); one('gilded',gildH||{x:LANDOFFICE.x+16,z:LANDOFFICE.z},gildH);
  const sg=tgroup('shops'); [['shop_thrupp',LOWMKT],['shop_hoard',HOARD],['shop_pawn',PAWN]].forEach(([id,P],i)=>townLot({id,group:'shops',name:sg.names[i],street:sg.street,pos:V3(P.x,hAt(P.x,P.z),P.z),price:sg.price[0],per_day:sg.stand_in_per_day,gives:sg.gives}));
  TLOT.houseCount=HOUSES.length; TLOT.shackCount=SHACKS.length; TLOT.unsold=hs.length; }
// the 68 : the 67 here + the Dunmere Vaults (a cabin, 6.4)
const TOWN_TOTAL=TOWN_LOTS.length+1;
const townOwned=()=>TOWN_LOTS.filter(l=>bldOwned(l.id)).length+(bldOwned('vaults')?1:0);
const townOwnedPct=()=>Math.floor(townOwned()/TOWN_TOTAL*100); // part des lots achetés ; le « % de la ville » (4.16) est townPct() dans 17_cult.js
function bldPlayerLevel(){ return S.level??S.lvl??S.st.level??(typeof heroLevel==='function'?heroLevel():1); }   // reassign when levels exist
function townWhyNot(L){ const g=tgroup(L.group);
  if(g.need_level&&bldPlayerLevel()<g.need_level) return `Level ${g.need_level} needed (you are level ${bldPlayerLevel()}).`;
  if(g.need_town_pct&&townPct()<g.need_town_pct) return `Only once ${g.need_town_pct} % of the town has joined SDF (now ${Math.floor(townPct())} %).`; return ''; }
function townRent(){ return TOWN_LOTS.reduce((s,l)=>s+(bldOwned(l.id)?l.per_day||0:0),0); }
// ---------- Quill's menu : a list per group, a page per lot
LO_SECTIONS.push(()=>{ let rows='';
  const grp=(id,label,ids)=>{ const L=TOWN_LOTS.filter(l=>l.group===id), own=L.filter(l=>bldOwned(l.id)).length, g=tgroup(id);
    rows+=bRow(`${label} <span style="opacity:.6">· ${L.length>1?L.length+' lots':L[0]?L[0].street:''}</span>`,own?`${own} yours. ${g.gives}`:g.gives,L.length>1?`${own} / ${L.length}`:own?'YOURS':bldCost(L[0].price),()=>bldOpen(L.length>1?townList(id,label):townPage(L[0].id)),own===L.length?'on':''); };
  grp('stall','The Ragline Stall'); grp('inn','The Drowned Lantern'); grp('low','The Low houses'); grp('place','The houses of the Place'); grp('villa','The villas of Crown Terrace');
  grp('beach','Blackstrand Beach'); grp('gilded','The Gilded Thread'); grp('shops','The shops of the Low');
  rows+=bRow('The Dunmere Vaults <span style="opacity:.6">· by the quay</span>','The town cabin : teleporter, machine, shared chest.',bldOwned('vaults')?'YOURS':bldCost(BLDK.vaults.price),()=>bldOpen(loLot('vaults')),bldOwned('vaults')?'on':'');
  rows+=bRow(TLOT.hideout.name,TLOT.hideout.gives,'',null);
  return `<h3>DUNMERE · THE TLOT LOTS · ${townOwned()} / ${TOWN_TOTAL} YOURS · RENT ${townRent()} $ A DAY</h3>${rows}`; });
function townList(id,label){ return ()=>{ let rows=''; const L=TOWN_LOTS.filter(l=>l.group===id);
  for(const st of [...new Set(L.map(l=>l.street))]){ rows+=`<h3>${st.toUpperCase()}</h3>`;
    for(const l of L.filter(x=>x.street===st)){ const m=bldOwned(l.id); rows+=bRow(l.name,m?'Yours.':'',m?'YOURS':bldCost(l.price),()=>bldOpen(townPage(l.id)),m?'on':''); } }
  rows+=bRow('Back','','',()=>bldOpen(loMain()));
  return {title:label.toUpperCase(),sub:tgroup(id).gives,body:rows}; }; }
function townPage(id){ return ()=>{ const l=TOWNK[id], mine=bldOwned(id), why=townWhyNot(l), lack=bldLack(l.price,{}); let rows='';
  if(!mine) rows+=bRow(`Buy ${l.name}`,why||(lack.length?'Missing : '+lack.join(', '):'Master Quill signs, the place is yours.'),bldCost(l.price),!why&&!lack.length?()=>townBuy(id):null);
  rows+=bRow(S.st.marked===id?'Remove the mark from my map':'Mark it on my map',S.st.marked===id?'':'A gold pin on your map, to go and look before you pay.','',()=>{ S.st.marked=S.st.marked===id?null:id; msg(S.st.marked?`<b>${l.name}</b><br>Marked on your map.`:'Mark removed.',2); });
  const L=TOWN_LOTS.filter(x=>x.group===l.group); rows+=bRow('Back','','',()=>bldOpen(L.length>1?townList(l.group,l.group==='low'?'The Low houses':l.group==='place'?'The houses of the Place':l.group==='villa'?'The villas of Crown Terrace':'The shops of the Low'):loMain()));
  return {title:l.name.toUpperCase(),sub:`${l.street}. ${l.gives}`,body:`<canvas id="lomap" width="760" height="300"></canvas><h3>${mine?'YOURS':'FOR SALE · '+bldCost(l.price)}</h3>${rows}`,after:()=>{ const cv=$('lomap'); if(cv) loDrawLot(cv,id); }}; }; }
function townBuy(id){ const l=TOWNK[id]; if(townWhyNot(l)||!bldPay(l.price,{})) return; bldClose(); S.st.owned[id]=true;
  say(QUILL,[pickS(['Another page with your name on it. The town is getting crowded with you.','Signed. Collect the rent yourself, I am not your errand boy.','Ha. The rags are buying the street. Signed.']),'<i>(He signs.)</i>'],()=>{ SFX.good(); toast(2,l.name,l.per_day?`Yours. ${l.per_day} $ of rent a day.`:'Yours.'); }); }
// ---------- the rent : once a day of play (day_s), every lot that pays
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); townTick(dt); }; }
function townTick(dt){ townFlags(); if(GAME.state!=='play'||player.dead) return; const r=townRent(); if(!r) return;
  S.st.rentT=(S.st.rentT||0)+dt; if(S.st.rentT<TLOT.day_s) return; S.st.rentT-=TLOT.day_s; S.money+=r; renderMoney(); SFX.coin?SFX.coin():SFX.good(); msg(`<small style="font-size:12px;letter-spacing:.3em;color:var(--gold)">A NEW DAY</small><br>Rent from your lots : +${r} $`,3); }
// ---------- a small SDF banner on a pole on every lot you own
const TOWN_FLAG_TEX=bannerTex(true).map;
let townFlagKey='';
function townFlags(){ const key=TOWN_LOTS.map(l=>bldOwned(l.id)?1:0).join(''); if(key===townFlagKey) return; townFlagKey=key;
  for(const l of TOWN_LOTS){ if(!bldOwned(l.id)||l.flag) continue; const h=l.house, H=5, g=new THREE.Group(); g.position.copy(l.pos);
    if(h){ const c=Math.cos(h.ry||0), sn=Math.sin(h.ry||0), lx=h.w/2+.5, lz=h.d/2+.5, x=h.x+lx*c+lz*sn, z=h.z-lx*sn+lz*c; g.position.set(x,hAt(x,z),z); }   // the corner of the house, at eye level
    scene.add(g);
    tcyl(g,.05,.06,H,MAT.iron,0,H/2,0,6); const f=new THREE.Mesh(new THREE.PlaneGeometry(.7,1.7),new THREE.MeshLambertMaterial({map:TOWN_FLAG_TEX,transparent:true,side:THREE.DoubleSide}));
    f.position.set(.38,H-.95,0); g.add(f); l.flag=g; } }
// ?play&probe&towntest : the town lots by themselves, [town] lines in the console
if(new URLSearchParams(location.search).has('towntest')) setTimeout(()=>{ const L=(...a)=>console.log('[town]',...a), talk=()=>{ while(UI.dlg) nextLine(); };
  try{ __sdf.hold(true); const by={}; TOWN_LOTS.forEach(l=>by[l.group]=(by[l.group]||0)+1);
    L('demo houses',TLOT.houseCount,'shacks',TLOT.shackCount,'houses left unsold',TLOT.unsold,'lots',JSON.stringify(by),'total with vaults',TOWN_TOTAL);
    L('samples',['low_0','low_29','place_0','villa_0','villa_9','inn','gilded','beach'].map(id=>TOWNK[id]?`${id}=${TOWNK[id].name} (${TOWNK[id].street}) ${TOWNK[id].price}$ fl${TOWNK[id].house?TOWNK[id].house.fl||'s':'-'} @${TOWNK[id].pos.x.toFixed(0)},${TOWNK[id].pos.z.toFixed(0)}`:id+' missing').join(' | '));
    S.money=100000; S.st.quillMet=true; talkQuill(); L('main rows',$('bld').querySelectorAll('.row').length);
    bldOpen(townList('low','The Low houses')); L('low list rows',$('bld').querySelectorAll('.row').length); bldOpen(townPage('low_0')); L('page map',!!$('lomap'));
    townBuy('low_0'); talk(); townBuy('villa_0'); talk(); L('owned',bldOwned('low_0'),bldOwned('villa_0'),'money',S.money,'rent/day',townRent(),'town',townOwned()+'/'+TOWN_TOTAL,townOwnedPct()+'%');
    L('gilded :',townWhyNot(TOWNK.gilded)||'ok','| shops :',townWhyNot(TOWNK.shop_pawn)||'ok');
    const m0=S.money; S.st.rentT=TLOT.day_s-.05; __sdf.sim(10); L('rent paid',S.money-m0); townFlags(); L('flags',TOWN_LOTS.filter(l=>l.flag).length);
    S.st.marked='low_0'; __sdf.sim(2); L('marked ok'); L('DONE');
  }catch(e){ L('ERROR',e.message,e.stack.split('\n')[1]); } },1500);

// ----- 99_start.js
// ===================== 99 START : always the last file. Everything above is loaded, so the loop can start
const nMerged=sFlush(); farCullScan(); console.log('kingdom ready · merged meshes',nMerged,'· lights',LIGHT_SRC.length,'· solids',SOLIDS.length);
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

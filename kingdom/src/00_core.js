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

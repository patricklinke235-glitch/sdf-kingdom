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
addEventListener('keydown',e=>{
  if(e.target&&e.target.tagName==='INPUT') return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)) e.preventDefault();
  keys[e.code]=true; if(e.repeat) return; if(typeof onKey==='function') onKey(e.code,e);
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
  fur:     {n:'Gloomfur',    c:0x3a2c4c, r:3, say:'Dark, warm, never worn. Sew it at your bench.'},
  hide:    {n:'Imp hide',    c:0x6a2420, r:2, say:'Red, tough, still warm. Two make a balaclava.'},
  spore:   {n:'Glowcap felt', c:0x6a3a9a, r:3, say:'Soft, purple, it glows a little. The dwarves want three.'},
  silk:    {n:'Wraith silk', c:0x4ec8f0, r:5, say:'Cold as moonlight. It glows in the dark.'},
};
const fabHex=k=>'#'+FABRICS[k].c.toString(16).padStart(6,'0');
const SKINS=[0xe0b494,0xd8a882,0xc08a62,0x9a6844,0x6e4a30,0xe8c4a4,0xb07a52];
const HAIRS=[0x2a1d14,0x4a3020,0x7a5a34,0x161412,0x6a3a1e,0x8a8680,0x9a7a48,0x1e1814];
// peasants wear earth : linen, wool, dyed browns and dull reds
const TUNICS=[0x6a5a44,0x5a4a32,0x7a3a2a,0x4a5a3a,0x8a7a5a,0x3a4a5a,0x6a4a5a,0x9a8a6a,0x5a3a24];
const LEGS=[0x4a3a2a,0x3a3a34,0x5a4a3a,0x2e2a26,0x6a5a44];
const RICH=[0x5a1a2a,0x1a2a5a,0x2a4a2a,0x4a1a5a,0x6a4a10];
const NAMES=['Aldric','Bram','Cedric','Dunstan','Edda','Fenna','Gisla','Hamon','Isolde','Jory','Kester','Lys','Maud','Nell','Osric','Perrin','Quill','Rowan','Sabine','Tamsin','Ulric','Wynn','Brannoc','Hild','Mirela','Tobin','Elric','Yseult'];
// SDF pieces : {kind:'piece',pat,fab:[..],r,no,name}
let PIECE_NO=0;
function newPiece(pat,fab,r,name){ PIECE_NO++; return {kind:'piece',pat,fab,r,no:PIECE_NO,name}; }
const RECIPES=[
  {id:'mantle', n:'Sacred Mantle',        d:'A gift for a creature. Creatures who wear SDF serve SDF.', need:{fur:1}, pat:'mantle', fab:['fur','cotton'], r:3, forCreature:true},
  {id:'hoodie', n:'Gloomfur Hoodie',      d:'For you. People follow what they want to wear.',           need:{fur:1,cotton:1}, pat:'hoodie', fab:['fur','cotton','cotton'], r:3},
  {id:'bala',   n:'Imp-hide Balaclava',   d:'Cut from what bit you. Wear it : a third less damage.',       need:{hide:2}, pat:'balaclava', fab:['hide','hide'], r:2},
  {id:'ghood',  n:'Glowcap Hood',         d:'Sacred. For Thane Gorrim of Ironroot Hold. Dwarves who wear SDF forge for SDF.', need:{spore:3}, pat:'hood', fab:['spore'], r:3, forCreature:true},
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

// ----- 02_terrain.js
// ===================== 02 TERRAIN : the hill of Dunmere (sea at the bottom, castle at the top), roads, sky, water, grass
const WX0=-220, WX1=220, WZ0=-235, WZ1=215, CELL=2;
const CASTLE={x:0,z:-170,w:88,d:58,gateZ:-141};
// the mythic north : the Glimmerhollow (a sunken mushroom valley, goblins) and Ironroot Hold (dwarves in the north-east cliffs)
const HOLLOW={x:-128,z:-170}, GCAMP={x:-140,z:-178}, HEART={x:-108,z:-188}, IRONROOT={x:160,z:-150};
function hollowK(x,z){ const dx=x-HOLLOW.x; let dz=z-HOLLOW.z; if(dz>0) dz*=.72; return 1-smooth((Math.hypot(dx,dz)-30)/30); }
function cliffK(x,z){ return smooth((-156-z)/9)*(1-smooth((Math.abs(x-IRONROOT.x)-30)/20)); }
// ---------- layout : roads (polylines) and building pads, decided before the ground is shaped
function rawH(x,z){
  const t=clamp((135-z)/280,0,1); let h=1.4+41*Math.pow(t,1.12);
  h=lerp(h,-6,smooth((z-114)/52));                                  // the beach slides into the sea
  const away=smooth((Math.abs(x)-28)/70);
  h+=(fbm2(x*.011+3,z*.011-2)-.5)*18*away+(fbm2(x*.045,z*.045)-.5)*2.4;
  h+=x>0?smooth((x-70)/90)*15*smooth((60-z)/80):-smooth((-x-75)/60)*3;   // east moor rises, west wood dips
  const hk=hollowK(x,z); if(hk>0) h-=hk*(16+(fbm2(x*.06,z*.06)-.5)*3);
  h+=cliffK(x,z)*(30+fbm2(x*.08+5,z*.08)*10);
  const bx=Math.max(0,Math.abs(x)-182), bn=Math.max(0,-z-208); const rim=bx+bn;
  h+=rim*1.5+rim*fbm2(x*.03,z*.03)*1.6;
  return h;
}
const ROADS=[];
function addRoad(ctrl,w,kind,name){ const curve=new THREE.CatmullRomCurve3(ctrl.map(([x,z])=>V3(x,0,z)),false,'catmullrom',.5); const len=curve.getLength(); const n=Math.max(8,Math.round(len/1.5));
  const pts=curve.getSpacedPoints(n).map(p=>({x:p.x,z:p.z,h:0}));
  for(const p of pts) p.h=rawH(p.x,p.z);
  for(let pass=0;pass<4;pass++){ const hs=pts.map(p=>p.h); for(let i=0;i<pts.length;i++){ let s=0,c=0; for(let k=-6;k<=6;k++){ const j=clamp(i+k,0,pts.length-1); s+=hs[j]; c++; } pts[i].h=s/c; } }
  const r={pts,w,kind,name}; ROADS.push(r); return r; }
const MAIN=addRoad([[4,124],[-3,108],[8,88],[-4,70],[6,50],[-2,30],[10,10],[0,-10],[-12,-32],[4,-56],[-6,-80],[2,-102],[0,-122],[0,-141]],7,'main','the King\'s Road');
const WOODPATH=addRoad([[-4,40],[-30,44],[-60,36],[-95,28],[-125,22],[-150,18]],4.5,'dirt','Blackwood path');
const MOORROAD=addRoad([[2,-30],[30,-34],[62,-46],[95,-58],[128,-66],[150,-72],[165,-58],[160,-30],[140,-14],[112,-20],[88,-38],[62,-46]],5,'dirt','the Moor road');
const HOLLOWPATH=addRoad([[-95,28],[-104,0],[-100,-30],[-112,-62],[-118,-95],[-124,-125],[-130,-150],[-134,-164]],4,'dirt','the Hollow path');
const DEEPROAD=addRoad([[165,-58],[174,-84],[170,-110],[163,-128],[160,-138]],5,'dirt','the Deep road');
const SHOREPATH=addRoad([[-60,118],[-30,114],[-3,110],[30,116],[56,124]],4,'dirt','the shore');
// road samples bucketed for quick distance queries
const RB={}; const rbk=(x,z)=>Math.floor(x/10)+','+Math.floor(z/10);
for(const r of ROADS) r.pts.forEach((p,i)=>{ const k=rbk(p.x,p.z); (RB[k]=RB[k]||[]).push({p,r,i}); });
function roadNear(x,z){ let best=null, bd=1e9; const cx=Math.floor(x/10), cz=Math.floor(z/10);
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){ const b=RB[(cx+i)+','+(cz+j)]; if(!b) continue; for(const s of b){ const d=(s.p.x-x)**2+(s.p.z-z)**2; if(d<bd){ bd=d; best=s; } } }
  return best?{d:Math.sqrt(bd),p:best.p,r:best.r,i:best.i}:{d:99,p:null,r:null}; }
// pads : flat ground under every building
const PADS=[];
function addPad(x,z,w,d,ry,margin=1.6,blend=5,h=null){ const pad={x,z,w,d,ry,margin,blend,h:h??((rawH(x,z)*2+rawH(x+w/2,z+d/2)+rawH(x-w/2,z-d/2)+rawH(x+w/2,z-d/2)+rawH(x-w/2,z+d/2))/6)}; PADS.push(pad); return pad; }
function padHit(x,z,w,d,margin){ const r=Math.hypot(w,d)/2+margin; for(const p of PADS){ if(Math.hypot(p.x-x,p.z-z)<r+Math.hypot(p.w,p.d)/2) return true; } return false; }
function roadClear(x,z,w,d,extra=1.2){ const r=Math.hypot(w,d)/2; const n=roadNear(x,z); if(!n.r) return true; return n.d>r+n.r.w/2+extra; }
// ---------- the town plan
const HOUSES=[], SHACKS=[], STALLS=[];
const PLAZA={x:0,z:38,r:13};
const RAGHUT={x:17,z:97,w:7,d:5.6,ry:0};
{ // castle plateau + gate
  addPad(CASTLE.x,CASTLE.z,CASTLE.w+20,CASTLE.d+20,0,2,16,43.5);
  addPad(RAGHUT.x,RAGHUT.z,RAGHUT.w,RAGHUT.d,RAGHUT.ry,2.4,5);
  addPad(RAGHUT.x+2,RAGHUT.z+8,15,10,0,1,4); // the yard in front of your hut stays clear
  addPad(PLAZA.x,PLAZA.z,26,22,0,1,7);
  addPad(-150,18,22,22,0,1,8); // Old Moss's glade
  addPad(128,-94,22,22,0,1,9); // the ruined tower on the moor
  addPad(GCAMP.x,GCAMP.z,26,22,0,1,6); addPad(HEART.x,HEART.z,18,18,0,1,6); addPad(IRONROOT.x,IRONROOT.z+12,36,24,0,2,8); // goblin camp, the crystal heart, the dwarf court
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
  for(const p of PADS){ const dx=x-p.x, dz=z-p.z; const c=Math.cos(-p.ry), s=Math.sin(-p.ry); const lx=dx*c-dz*s, lz=dx*s+dz*c;
    const ex=Math.max(0,Math.abs(lx)-p.w/2-p.margin), ez=Math.max(0,Math.abs(lz)-p.d/2-p.margin); const e=Math.hypot(ex,ez); if(e>=p.blend) continue; h=lerp(h,p.h,1-smooth(e/p.blend)); }
  return [h,rw]; }
for(let j=0;j<GD;j++) for(let i=0;i<GW;i++){ const [h,rw]=finalH(WX0+i*CELL,WZ0+j*CELL); HG[j*GW+i]=h; ROADW[j*GW+i]=rw; }
function hAt(x,z){ const fx=clamp((x-WX0)/CELL,0,GW-1.001), fz=clamp((z-WZ0)/CELL,0,GD-1.001); const i=Math.floor(fx), j=Math.floor(fz), u=fx-i, v=fz-j;
  // same triangle split as PlaneGeometry
  const a=HG[j*GW+i], b=HG[j*GW+i+1], c=HG[(j+1)*GW+i], d=HG[(j+1)*GW+i+1];
  return u+v<1? a+(b-a)*u+(c-a)*v : d+(c-d)*(1-u)+(b-d)*(1-v); }
function slopeAt(x,z){ const e=1.5; return Math.hypot(hAt(x+e,z)-hAt(x-e,z),hAt(x,z+e)-hAt(x,z-e))/(2*e); }
const padH=p=>p.h;
// ---------- terrain mesh
const terrain=(()=>{
  const geo=new THREE.PlaneGeometry(WX1-WX0,WZ1-WZ0,GW-1,GD-1); geo.rotateX(-Math.PI/2); geo.translate((WX0+WX1)/2,0,(WZ0+WZ1)/2);
  const pos=geo.attributes.position, col=new Float32Array(pos.count*3); const c=new THREE.Color();
  const G1=new THREE.Color(0x2a3a1a), G2=new THREE.Color(0x3c5022), G3=new THREE.Color(0x1c2a18), WOOD=new THREE.Color(0x1a2620), MOOR1=new THREE.Color(0x3a2e3e), MOOR2=new THREE.Color(0x4a4232),
        ROCK=new THREE.Color(0x4a4652), HOL1=new THREE.Color(0x2c1642), HOL2=new THREE.Color(0x14324a), HOL3=new THREE.Color(0x4a1c4a), ASH=new THREE.Color(0x2a2224), SAND=new THREE.Color(0x8a7a58), WET=new THREE.Color(0x4a4232), DIRT=new THREE.Color(0x3a2e20), MUD=new THREE.Color(0x2e2418), HMUD=new THREE.Color(0x2a1830);
  for(let k=0;k<pos.count;k++){ const x=pos.getX(k), z=pos.getZ(k); const i=Math.round((x-WX0)/CELL), j=Math.round((z-WZ0)/CELL); const h=HG[j*GW+i]; pos.setY(k,h);
    const n=fbm2(x*.05,z*.05), n2=fbm2(x*.18+9,z*.18);
    c.copy(G1).lerp(G2,smooth(n*1.4-.2)).lerp(G3,smooth(n2*1.2-.4)*.6);
    if(x<-80) c.lerp(WOOD,smooth((-x-80)/30)*.8);
    if(x>85) c.lerp(n2>.5?MOOR1:MOOR2,smooth((x-85)/30)*.75);
    if(z>60&&z<118) c.lerp(n>.45?MUD:DIRT,smooth((z-60)/16)*.55*(1-smooth((z-112)/8)));
    { const hk=hollowK(x,z); if(hk>0) c.lerp(n2>.58?HOL2:n>.5?HOL3:HOL1,smooth(hk*1.4)*.92); const ik=1-smooth((Math.hypot(x-IRONROOT.x,z-IRONROOT.z)-24)/22); if(ik>0) c.lerp(ASH,ik*.7); }
    const sl=slopeAt(x,z); if(sl>.55) c.lerp(ROCK,smooth((sl-.55)/.4));
    if(h<3.2&&z>96) c.lerp(SAND,smooth((3.2-h)/1.6)); if(h<.6&&z>96) c.lerp(WET,smooth((.6-h)/1));
    const hm=hollowK(x,z)>.2?HMUD:DIRT; const rw=ROADW[j*GW+i]; if(rw>0) c.lerp(hm,rw*.85);
    for(const p of PADS){ if(Math.abs(x-p.x)<p.w/2+p.margin+2&&Math.abs(z-p.z)<p.d/2+p.margin+2){ c.lerp(hm,.35); break; } }
    c.multiplyScalar(.9+(n2-.5)*.25); col[k*3]=c.r; col[k*3+1]=c.g; col[k*3+2]=c.b; }
  geo.setAttribute('color',new THREE.BufferAttribute(col,3)); geo.computeVertexNormals();
  const det=groundDetailTex(); det.map.colorSpace=THREE.NoColorSpace; const t=trep(det,140,140);
  const m=new THREE.Mesh(geo,SM({vertexColors:true,map:t.map,normalMap:t.normal,normalScale:new THREE.Vector2(.6,.6),roughness:.97}));
  m.receiveShadow=true; scene.add(m); return m; })();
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
ROADS.forEach(roadMesh);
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
// ---------- grass : instanced crossed blades with wind
const GRASS_U={value:0};
(()=>{ const tex=canvasTex(64,64,(g,W,H)=>{ g.clearRect(0,0,W,H); for(let i=0;i<20;i++){ const x=4+Math.random()*(W-8), h=H*(.45+Math.random()*.55), b=x+(Math.random()-.5)*14; const gr=g.createLinearGradient(0,H,0,H-h); gr.addColorStop(0,'#1a2610'); gr.addColorStop(1,pick(['#5a7a30','#4a6a28','#6a8a3a','#3a5a26'])); g.fillStyle=gr; g.beginPath(); g.moveTo(x-1.6,H); g.quadraticCurveTo(x,H-h*.5,b,H-h); g.lineTo(x+1.6,H); g.fill(); } });
  const q1=new THREE.PlaneGeometry(1.1,.8); q1.translate(0,.4,0); const q2=q1.clone(); q2.rotateY(Math.PI/2); const geo=mergeGeometries([q1,q2]);
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide});
  mat.onBeforeCompile=s=>{ s.uniforms.uT=GRASS_U; s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.27; transformed.x+=sin(uT*1.9+ph)*.12*position.y; transformed.z+=cos(uT*1.4+ph)*.06*position.y;'); };
  const N=11000, im=new THREE.InstancedMesh(geo,mat,N); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*4&&k<N;t++){ const x=RS(-175,175), z=RS(-200,112); const h=hAt(x,z); if(h<2.5) continue; const rn=roadNear(x,z); if(rn.r&&rn.d<rn.r.w/2+1) continue; if(slopeAt(x,z)>.6) continue;
    if(PADS.some(p=>Math.abs(x-p.x)<p.w/2+p.margin&&Math.abs(z-p.z)<p.d/2+p.margin)) continue; if(z>64&&z<112&&Math.abs(x)<75&&rnd()<.65) continue; if(hollowK(x,z)>.25) continue;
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
function sFlush(){ let n=0; for(const b of SB.values()){ const g=mergeGeometries(b.geos,false); if(!g){ console.warn('merge failed'); continue; } g.computeBoundingSphere(); const m=new THREE.Mesh(g,b.mat); m.castShadow=b.shadow; m.receiveShadow=true; m.matrixAutoUpdate=false; scene.add(m); n++; } SB.clear(); return n; }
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
  if(u.rollT>0&&u.rT==null) humOnce(u,'roll','rT',.5);
  if(u.rollT<=0&&u.rT!=null&&u.rT>.5) u.rT=null;
  let aw=0, hw=0, rw=0;
  if(u.atkT!=null){ u.atkT+=d; aw=humEnv(u.atkT,u.atkTD,.05,.16); if(u.atkT>=u.atkTD) u.atkT=null; }
  if(u.hitT!=null){ u.hitT+=d; hw=.75*humEnv(u.hitT,u.hitTD,.04,.18); if(u.hitT>=u.hitTD) u.hitT=null; }
  if(u.rT!=null){ u.rT+=d; rw=humEnv(u.rT,u.rTD,.04,.1); }
  // locomotion blend + speed-matched playback
  const s=speed; let w0=0,w1=0,w2=0,w3=0;
  if(s<.15) w0=1; else if(s<.6){ const k=(s-.15)/.45; w0=1-k; w1=k; } else if(s<2.3) w1=1; else if(s<HUM_V.jog){ const k=(s-2.3)/(HUM_V.jog-2.3); w1=1-k; w2=k; } else if(s<HUM_V.run){ const k=(s-HUM_V.jog)/(HUM_V.run-HUM_V.jog); w2=1-k; w3=k; } else w3=1;
  const lw=u.lw, kk=Math.min(1,d*10); lw[0]+=(w0-lw[0])*kk; lw[1]+=(w1-lw[1])*kk; lw[2]+=(w2-lw[2])*kk; lw[3]+=(w3-lw[3])*kk;
  const tsW=Math.min(1.7,Math.max(.6,s/HUM_V.walk)), tsJ=Math.min(1.5,Math.max(.75,s/HUM_V.jog)), tsR=Math.min(1.4,Math.max(.8,s/HUM_V.run));
  A.wL.timeScale=A.wU.timeScale=tsW; A.jL.timeScale=A.jU.timeScale=tsJ; A.rL.timeScale=A.rU.timeScale=tsR;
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
function addSolid(x,z,w,d,ry=0,top=null){ const s={x,z,hw:w/2,hd:d/2,c:Math.cos(ry),s:Math.sin(ry),r:Math.hypot(w,d)/2,top:top??hAt(x,z)+(Math.hypot(w,d)>3?9:2.5)}; SOLIDS.push(s); const r=s.r+1.2;
  for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++) for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++) (SGRID[i+','+j]=SGRID[i+','+j]||[]).push(s); return s; }
function collide(p,rad){ let hit=false; const b=SGRID[Math.floor(p.x/16)+','+Math.floor(p.z/16)]; if(!b) return false;
  for(const s of b){ const dx=p.x-s.x, dz=p.z-s.z; if(dx*dx+dz*dz>(s.r+rad)**2) continue;
    const lx=dx*s.c-dz*s.s, lz=dx*s.s+dz*s.c; const cx=clamp(lx,-s.hw,s.hw), cz=clamp(lz,-s.hd,s.hd); const ox=lx-cx, oz=lz-cz, d=Math.hypot(ox,oz);
    if(d>=rad) continue; let nx,nz,pen;
    if(d>1e-4){ nx=ox/d; nz=oz/d; pen=rad-d; } else { const ex=s.hw-Math.abs(lx), ez=s.hd-Math.abs(lz); if(ex<ez){ nx=Math.sign(lx)||1; nz=0; pen=ex+rad; } else { nx=0; nz=Math.sign(lz)||1; pen=ez+rad; } }
    p.x+=(nx*s.c+nz*s.s)*pen; p.z+=(-nx*s.s+nz*s.c)*pen; hit=true; }
  return hit; }
// is a point inside a building (used to keep the camera out of walls)
function insideSolid(x,y,z){ const b=SGRID[Math.floor(x/16)+','+Math.floor(z/16)]; if(!b) return false; for(const s of b){ if(s.r<1.3||y>s.top) continue; const dx=x-s.x, dz=z-s.z, lx=dx*s.c-dz*s.s, lz=dx*s.s+dz*s.c; if(Math.abs(lx)<s.hw+.35&&Math.abs(lz)<s.hd+.35) return true; } return false; }
function solidAt(x,z,rad=.4){ const p={x,z}; return collide(p,rad); }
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
  g.fillStyle='#7ad8ff'; g.font='700 13px "Courier New",monospace'; g.textAlign='center'; g.fillText('THE LORD',W/2,36); g.fillText('PROVIDES',W/2,52); g.fillStyle='#ff4a6a'; g.fillText('▲ OBEY ▲',W/2,74);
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
  if(rnd()<.25){ fr.box(1.0,.7,.06,MAT.iron,RS(-w/4,w/4),1.9,-(d/2+.05),0); const sc=new THREE.Mesh(new THREE.PlaneGeometry(.86,.58),SCREEN_MAT); sc.position.copy(fr.world(sc.position.x,1.9,-(d/2+.1))); sc.rotation.y=s.ry+Math.PI; sc.userData.ph=Math.random()*9; scene.add(sc); SCREENS.push(sc);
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
// ---------- the Rag Hut : your workshop
let BENCH=null, MANNEQUIN=null, SDF_WALL=null;
function buildRagHut(){
  const r=RAGHUT, y0=hAt(r.x,r.z), fr=new Frame(r.x,y0,r.z,r.ry), w=r.w, d=r.d, H=2.9;
  fr.box(w+.3,.3,d+.3,MAT.rubble,0,.05,0,1.5);
  fr.box(w,H,.12,MAT.plankG,0,H/2,-d/2,1.4); for(const sx of[-1,1]) fr.box(.12,H,d,MAT.plankG,sx*w/2,H/2,0,1.4,0,0,sx*.02);
  fr.box(w*.35,H,.12,MAT.plankG,-w/2+w*.175,H/2,d/2,1.4); fr.box(w*.35,H,.12,MAT.plankG,w/2-w*.175,H/2,d/2,1.4); fr.box(w*.3,.5,.12,MAT.plankG,0,H-.25,d/2,1.4);
  fr.box(w+.8,.06,d+.8,MAT.metal,0,H+.15,0,1.2,.14,0,0);
  // tarp awning over the bench
  fr.box(w*.9,.04,2.8,SM({map:clothTex(0x3a4a6a).map,roughness:1}),0,2.55,d/2+1.4,0,-.18,0,0); for(const sx of[-1,1]) fr.box(.1,2.5,.1,MAT.beam,sx*(w*.42),1.25,d/2+2.7,0);
  // the bench, fabric rolls, scissors, a lamp
  const bz=d/2+1.2; fr.box(2.6,.1,1.0,MAT.plank,0,.92,bz,1); for(const sx of[-1,1]) for(const sz of[-1,1]) fr.box(.1,.9,.1,MAT.beam,sx*1.2,.45,bz+sz*.4,0);
  for(const [x,c,fab] of [[-.8,0x4f5d4a,'fleece'],[-.4,0x7a2a24,'flannel'],[.35,0xcdbf9c,'cotton']]){ fr.geo(G('roll',()=>new THREE.CylinderGeometry(.1,.1,.7,7)),FM('rollm|'+c,fabTex(fab,c,true)),x,1.08,bz,0,0,Math.PI/2); }
  fr.box(.5,.02,.35,SM({map:fabTex('denim',0x34507a,true),roughness:1}),.8,.98,bz,0);
  lantern(fr,1.0,2.3,bz-.1);
  BENCH=fr.world(0,0,bz+1.1);
  // mannequin with the SDF mark
  const mq=fr.world(-w/2-1,0,d/2+.9); MANNEQUIN=mq;
  // SDF painted on the front planks
  const t=canvasTex(256,128,g=>{ g.clearRect(0,0,256,128); drawSDF(g,128,66,104,'#efe9df',1.5); g.globalCompositeOperation='destination-out'; for(let i=0;i<500;i++){ g.globalAlpha=Math.random()*.6; g.fillRect(Math.random()*256,Math.random()*128,2+Math.random()*4,1+Math.random()*2); } });
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.85),new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false})); m.position.copy(fr.world(w/2-w*.175,2.0,d/2+.08)); m.rotation.y=r.ry; scene.add(m); SDF_WALL=m;
  const s2=sign('RAG HUT',1.4,.38,{bg:'#2a1a10',fg:'#e8d8b0'}); s2.position.copy(fr.world(-w/2+w*.175,2.4,d/2+.09)); s2.rotation.y=r.ry; scene.add(s2);
  addSolid(r.x,r.z,w+.3,d+.3,r.ry); addSolid(BENCH.x,BENCH.z-1.1,2.8,1.1,r.ry);
}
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
  const note=sign('BY ORDER OF THE LORD : NO GATHERING',1.8,.5,{bg:'#d8ccb0',fg:'#3a2a1a',wood:false}); note.position.copy(nf.world(0,1.6,.06)); note.rotation.y=-.8; scene.add(note);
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
buildRagHut(); buildPlaza(); buildCastle();
{ // lantern posts along the King's Road (from the market up)
  const M=MAIN.pts; let side=1; for(let i=10;i<M.length-4;i+=11){ const p=M[i], q=M[i+1]; if(p.z>70) continue; const tx=q.x-p.x, tz=q.z-p.z, tl=Math.hypot(tx,tz); const nx=-tz/tl, nz=tx/tl; side=-side;
    const x=p.x+nx*side*(MAIN.w/2+.9), z=p.z+nz*side*(MAIN.w/2+.9); if(solidAt(x,z,.6)) continue; lampPost(x,z,Math.atan2(-nx*side,-nz*side)); } }
// fences around the crop field
const FIELD={x0:34,x1:78,z0:6,z1:52};
fence(FIELD.x0,FIELD.z0,FIELD.x1,FIELD.z0); fence(FIELD.x1,FIELD.z0,FIELD.x1,FIELD.z1); fence(FIELD.x0,FIELD.z1,FIELD.x1-14,FIELD.z1);

// ----- 04b_nature.js
// ===================== 04b NATURE : Blackwood (purple forest), pines, dead trees, rocks, glowing mushrooms, wheat, mountains, glade, ruins, pier
const BLACKWOOD={x0:-205,x1:-82,z0:-125,z1:112}, GLADE={x:-150,z:18,r:15};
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
  const V=[...Array(variants)].map((_,i)=>treeVariant(type,i)); const per=V.map(()=>[]); spots.forEach((s,i)=>per[i%variants].push(s));
  const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color();
  V.forEach((v,k)=>{ const list=per[k]; if(!list.length) return;
    const it=new THREE.InstancedMesh(v.trunk,BARK,list.length); it.castShadow=true; it.receiveShadow=true;
    const il=v.leaves?new THREE.InstancedMesh(v.leaves,LEAF[type],list.length):null; if(il){ il.castShadow=true; il.receiveShadow=true; }
    list.forEach((s,j)=>{ e.set(0,s.ry,0); q.setFromEuler(e); m4.compose(V3(s.x,hAt(s.x,s.z)-.3,s.z),q,V3(s.s,s.s*RS(.9,1.15),s.s)); it.setMatrixAt(j,m4); if(il){ il.setMatrixAt(j,m4); tint(c); il.setColorAt(j,c); } TREES.push({x:s.x,z:s.z}); addSolid(s.x,s.z,.7*s.s,.7*s.s); });
    scene.add(it); if(il) scene.add(il); }); }
function freeGround(x,z,clear=1.5,padM=1.5){ if(hAt(x,z)<1.8) return false; const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+clear) return false;
  for(const p of PADS) if(Math.abs(x-p.x)<p.w/2+p.margin+padM&&Math.abs(z-p.z)<p.d/2+p.margin+padM) return false; if(solidAt(x,z,clear)) return false; return true; }
function scatter(n,box,test,minD=0){ const out=[]; for(let t=0;t<n*8&&out.length<n;t++){ const x=RS(box.x0,box.x1), z=RS(box.z0,box.z1); if(!test(x,z)) continue; if(minD&&out.some(o=>(o.x-x)**2+(o.z-z)**2<minD*minD)) continue; out.push({x,z,ry:RS(0,6.28),s:RS(.8,1.25)}); } return out; }
// Blackwood : purple and teal canopies
plantForest('twisted',scatter(560,BLACKWOOD,(x,z)=>freeGround(x,z,2.2)&&hollowK(x,z)<.3&&Math.hypot(x-GLADE.x,z-GLADE.z)>GLADE.r+2&&!(x>-92&&rnd()<.6),3.2),6,c=>c.setHSL(pickS([.72,.76,.8,.52,.55,.68]),RS(.25,.5),RS(.42,.62)));
// town trees : a few dark oaks between the houses
plantForest('oak',scatter(46,{x0:-80,x1:80,z0:-125,z1:72},(x,z)=>freeGround(x,z,2.4,2.5)&&!(x>FIELD.x0-3&&x<FIELD.x1+3&&z>FIELD.z0-3&&z<FIELD.z1+3),9),4,c=>c.setHSL(RS(.22,.32),RS(.25,.4),RS(.4,.55)));
// pines on the hills + the moor + dead trees
plantForest('pine',scatter(380,{x0:-200,x1:200,z0:-228,z1:30},(x,z)=>freeGround(x,z,2)&&hollowK(x,z)<.1&&Math.hypot(x-IRONROOT.x,z-IRONROOT.z)>42&&(z<-128||x>92||x<-150)&&Math.hypot(x-CASTLE.x,z-CASTLE.z)>70&&!(x<-82&&z>BLACKWOOD.z0),4),5,c=>c.setHSL(RS(.38,.5),RS(.2,.35),RS(.32,.45)));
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
  const spots=scatter(150,BLACKWOOD,(x,z)=>freeGround(x,z,1,0)); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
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
// mountains all around (except the sea) + sea stacks
{ const mm=new THREE.MeshLambertMaterial({color:0x3a3248,flatShading:true}), sm=new THREE.MeshLambertMaterial({color:0x2a2a34,flatShading:true});
  for(let i=0;i<54;i++){ const a=i/54*Math.PI*2; const dx=Math.sin(a), dz=-Math.cos(a); const sea=dz>.45; const R=sea?RS(330,520):RS(250,340);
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
for(const s of scatter(14,BLACKWOOD,(x,z)=>freeGround(x,z,3,2)&&z<40,14)) giantAt(s.x,s.z,RS(.4,.8));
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
for(const [x,y,z,R,f] of [[-125,118,-172,22,1],[-58,150,-238,14,1],[72,136,-252,18,1],[-218,104,-62,12,0],[196,140,-214,16,1],[-165,178,-262,10,0],[246,160,-92,11,0],[10,205,-330,28,1],[-260,170,60,15,1]]) makeIsland(x,y,z,R,!!f);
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
  const leanT=u.pose==='wind'?-.2:u.pose==='strike'?.45:0; u.lean=lerp(u.lean,leanT,Math.min(1,dt*(u.pose==='strike'?18:6))); u.hurtT=Math.max(0,u.hurtT-dt*3);
  setBone(r,'spine_01',_bq1.setFromAxisAngle(AXX,(brute?.16:.22)+br*.03+u.lean*.5-u.hurtT*.5));
  setBone(r,'spine_02',_bq1.setFromAxisAngle(AXX,u.lean*.5+k*.08));
  setBone(r,'Head',_bq1.setFromAxisAngle(AXX,-(brute?.1:.25)+Math.sin(t*.7+u.phase)*.06).multiply(_bq2.setFromAxisAngle(AXY,Math.sin(t*.45+u.phase*2)*.3*(1-k))));
  u.inner.position.y=u.baseY+Math.abs(Math.sin(ph))*k*(brute?.09:.06)-(brute?.08:.03); }

// ----- 07_ui.js
// ===================== 07 UI : dialogue, toasts, goals, inventory, damage numbers, minimap, cards, fades
const UI={dlg:null,sewOpen:false};
// ---------- dialogue : say(who, [lines], onDone)
function say(who,lines,done){ UI.dlg={who,lines:[...lines],i:0,done}; $('dlg').classList.add('on'); showLine(); SFX.blip(); }
function showLine(){ const d=UI.dlg; $('dlg').querySelector('.who').textContent=d.who.toUpperCase(); $('dlg').querySelector('.txt').innerHTML=d.lines[d.i]; }
function nextLine(){ const d=UI.dlg; if(!d) return; d.i++; SFX.blip(); if(d.i>=d.lines.length){ UI.dlg=null; $('dlg').classList.remove('on'); if(d.done) d.done(); } else showLine(); }
// ---------- loot toast + small message
let toastT=0, msgT=0;
function toast(r,name,desc){ const t=$('toast'); const c=RARITY[r].c; t.querySelector('.r').textContent=RARITY[r].n.toUpperCase(); t.querySelector('.r').style.color=c; t.querySelector('.n').innerHTML=name.toUpperCase().replace(/CLASS="NO"/g,'class="no"').replace(/<SPAN/g,'<span').replace(/<\/SPAN>/g,'</span>'); t.querySelector('.n').style.color=c; t.querySelector('.d').textContent=desc||''; t.classList.add('on'); toastT=3.6; }
function msg(text,dur=2.6){ $('msg').innerHTML=text; $('msg').classList.add('on'); msgT=dur; }
function tickUI(dt){ if(toastT>0){ toastT-=dt; if(toastT<=0) $('toast').classList.remove('on'); } if(msgT>0){ msgT-=dt; if(msgT<=0) $('msg').classList.remove('on'); } }
// ---------- goals + inventory + life
function renderGoals(){ const L=QUEST.list(); $('glist').innerHTML=L.map(g=>`<div class="g ${g.done?'done':g.cur?'cur':''}">${g.t}${g.s&&g.cur?`<small>${g.s}</small>`:''}</div>`).join(''); }
function renderInv(){ const chips=[]; for(const k of['cotton','fur','hide','spore','silk']){ const n=S.mat[k]||0; if(!n&&(k==='silk'||k==='hide'||k==='spore')) continue; const f=FABRICS[k]; chips.push(`<div class="chip panel" style="color:${RARITY[f.r].c}"><i></i><span style="color:var(--cream)">${f.n} ×${n}</span></div>`); }
  for(const p of S.pieces) chips.push(`<div class="chip panel" style="color:${RARITY[p.r].c}"><i></i><span style="color:var(--cream)">SDF N°${String(p.no).padStart(3,'0')} · ${p.name}${p.given?' (given)':''}</span></div>`);
  $('inv').innerHTML=chips.join(''); }
function renderLife(){ $('hpbar').firstElementChild.style.width=Math.max(0,S.hp)+'%'; $('fol').textContent=`FOLLOWERS ${S.followers.length} / 5`; }
// ---------- damage numbers (projected each frame)
const DNUMS=[]; const _pv2=new THREE.Vector3();
function dmgNum(p,val,kind=''){ const el=document.createElement('div'); el.className='dn '+kind; el.textContent=val; $('dmg').appendChild(el); DNUMS.push({el,p:p.clone().add(V3(RS(-.3,.3),0,RS(-.3,.3))),t:0,vx:RS(-.6,.6)}); }
function tickDmg(dt){ for(let i=DNUMS.length-1;i>=0;i--){ const d=DNUMS[i]; d.t+=dt; d.p.y+=dt*(1.8-d.t*1.6); d.p.x+=d.vx*dt; _pv2.copy(d.p).project(camera);
  if(d.t>1.1||_pv2.z>1){ d.el.remove(); DNUMS.splice(i,1); continue; } d.el.style.left=((_pv2.x*.5+.5)*innerWidth)+'px'; d.el.style.top=((-_pv2.y*.5+.5)*innerHeight)+'px'; d.el.style.opacity=Math.min(1,(1.1-d.t)*3); d.el.style.transform=`translate(-50%,-50%) scale(${1+Math.max(0,.25-d.t)*2})`; } }
// ---------- minimap : painted once, then markers each frame
const MAPR=110; // metres shown from centre to edge
const mapBase=(()=>{ const S2=2, c=document.createElement('canvas'); c.width=(WX1-WX0)*S2; c.height=(WZ1-WZ0)*S2; const g=c.getContext('2d');
  const id=g.createImageData(c.width,c.height); for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++){ const wx=WX0+x/S2, wz=WZ0+y/S2; const h=hAt(wx,wz); const i=(y*c.width+x)*4;
    let r,gg,b; if(h<.2){ r=10;gg=30;b=70; } else if(wx<-82&&wz>BLACKWOOD.z0){ r=34;gg=26;b=52; } else { const k=clamp(h/50,0,1); r=40+k*30; gg=48+k*20; b=36+k*30; } id.data[i]=r; id.data[i+1]=gg; id.data[i+2]=b; id.data[i+3]=255; }
  g.putImageData(id,0,0); const P=(x,z)=>[(x-WX0)*S2,(z-WZ0)*S2];
  for(const r of ROADS){ g.strokeStyle=r.kind==='main'?'#b8a27a':'#7a6a4a'; g.lineWidth=r.kind==='main'?4:2.5; g.beginPath(); r.pts.forEach((p,i)=>{ const [x,y]=P(p.x,p.z); i?g.lineTo(x,y):g.moveTo(x,y); }); g.stroke(); }
  g.fillStyle='#1a1410'; for(const s of SOLIDS){ if(s.r>14||s.r<1.2) continue; const [x,y]=P(s.x,s.z); g.save(); g.translate(x,y); g.rotate(-Math.atan2(s.s,s.c)); g.fillRect(-s.hw*S2,-s.hd*S2,s.hw*2*S2,s.hd*2*S2); g.restore(); }
  g.fillStyle='#3a3448'; { const [x,y]=P(CASTLE.x-CASTLE.w/2,CASTLE.z-CASTLE.d/2); g.fillRect(x,y,CASTLE.w*S2,CASTLE.d*S2); }
  return {c,S2,P}; })();
function drawMinimap(focus,yaw){ const cv=$('minimap'), g=cv.getContext('2d'), W=cv.width; g.save(); g.clearRect(0,0,W,W); g.fillStyle='#05030a'; g.fillRect(0,0,W,W);
  g.translate(W/2,W/2); g.rotate(yaw+Math.PI); const k=(W/2)/MAPR, s=k/mapBase.S2; g.scale(s,s); const [fx,fy]=mapBase.P(focus.x,focus.z); g.translate(-fx,-fy); g.drawImage(mapBase.c,0,0);
  const dot=(x,z,col,r=9)=>{ const [px,py]=mapBase.P(x,z); g.fillStyle=col; g.beginPath(); g.arc(px,py,r/s*.9,0,7); g.fill(); };
  for(const c of CREATURES) if(!c.dead&&c.seen) dot(c.g.position.x,c.g.position.z,c.kind==='rider'?'#5ad8ff':c.kind==='goblin'?'#9aff5a':c.kind==='beast'?(c.bk==='brute'?'#8aff4a':'#ff6a2a'):'#c05aff',c.bk==='brute'?11:8);
  for(const v of FOLK) if(v.follower) dot(v.g.position.x,v.g.position.z,'#efe9df',6);
  const goal=QUEST.at(); if(goal) dot(goal.x,goal.z,'#ffcf5a',11);
  g.restore(); g.fillStyle='#efe9df'; g.beginPath(); g.moveTo(W/2,W/2-12); g.lineTo(W/2+8,W/2+9); g.lineTo(W/2,W/2+4); g.lineTo(W/2-8,W/2+9); g.closePath(); g.fill();
  if(goal){ const dx=goal.x-focus.x, dz=goal.z-focus.z, d=Math.hypot(dx,dz); if(d>MAPR*.92){ const th=yaw+Math.PI, rx=(dx*Math.cos(th)-dz*Math.sin(th))/d, ry=(dx*Math.sin(th)+dz*Math.cos(th))/d; const ex=W/2+rx*(W/2-16), ey=W/2+ry*(W/2-16); g.fillStyle='#ffcf5a'; g.beginPath(); g.arc(ex,ey,9,0,7); g.fill(); } }
  g.strokeStyle='rgba(216,180,106,.6)'; g.lineWidth=3; g.beginPath(); g.arc(W/2,W/2,W/2-2,0,7); g.stroke(); }
function zoneName(p){ if(hollowK(p.x,p.z)>.35) return 'THE GLIMMERHOLLOW'; if(Math.hypot(p.x-IRONROOT.x,p.z-IRONROOT.z)<42) return 'IRONROOT HOLD'; if(p.z<-128) return 'THE CASTLE'; if(p.x<-82) return 'BLACKWOOD'; if(p.x>88) return 'THE MOOR'; if(p.z>66) return 'THE LOW'; if(p.z<-12) return 'THE HIGH STREET'; return 'MARKET TOWN'; }
// ---------- black cards + fades
function fade(on){ $('fade').classList.toggle('on',on); }
function cards(list,done){ const c=$('cards'), t=$('cardtxt'); c.classList.add('on'); let i=0, timer=null;
  const show=()=>{ t.classList.remove('on'); clearTimeout(timer); setTimeout(()=>{ if(i>=list.length){ c.classList.remove('on'); removeEventListener('keydown',sk); c.onclick=null; done&&done(); return; } t.innerHTML=list[i++]; t.classList.add('on'); timer=setTimeout(show,4200); },i?700:300); };
  const sk=e=>{ if(e.code==='Space'||e.code==='Enter'||e.code==='KeyE') show(); }; addEventListener('keydown',sk); c.onclick=show; show(); }

// ----- 08_game.js
// ===================== 08 GAME : state, player, camera, combat, creature AI, villagers + followers, quest, sewing, junk car, finale
const GAME={state:'title',t:0,playT:0};
const S={hp:100,mat:{cotton:2,fur:0,silk:0},pieces:[],followers:[],mossJoined:false,finale:false,riderDead:false,wear:null,hurtT:0,nightTarget:0,nightK:0,autoNight:true,riderSeen:false};
let HITSTOP=0, SHAKE=0;
// ---------- the player (you start in rags : jute shorts, rope belt, barefoot)
const PLAYER_LOOK={skin:0xd4a07a,hair:0x2a1c12,hairStyle:'messy',beard:'stubble',scar:1,hgt:1,fist:1,eye:'#4a3a2a',build:'muscle',top:'bare',bottom:'rags',botC:0x8a7450,feet:'bare'};
const player={g:makeFolk(PLAYER_LOOK),pos:V3(),h:0,speed:0,rollT:0,rollCD:0,atkCD:0,hitQ:0,dead:false,inCar:false,lastHurt:0};
scene.add(player.g); player.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
// no weapon : you fight with your fists (Patrick, 13 Dec.). A cold light still follows you so the night stays playable
player.g.userData.hold=false;
const BLADE_LIGHT=new THREE.PointLight(0x5ac8ff,0,10,1.6); scene.add(BLADE_LIGHT);
function spawnPlayer(){ player.pos.set(BENCH.x+.6,0,BENCH.z+3.2); player.pos.y=hAt(player.pos.x,player.pos.z); player.h=Math.PI; S.hp=100; player.dead=false; }
spawnPlayer();
// ---------- camera : orbit behind, drag to turn, wheel to zoom
const cam={yaw:Math.PI,pitch:.3,dist:6.4,pos:V3(),look:V3(),dragging:false,moved:0,lastDrag:-9,cine:null};
{ const cv=renderer.domElement; let lx=0,ly=0;
  cv.addEventListener('mousedown',e=>{ cam.dragging=true; cam.moved=0; lx=e.clientX; ly=e.clientY; initAudio(); });
  addEventListener('mousemove',e=>{ if(!cam.dragging) return; const dx=e.clientX-lx, dy=e.clientY-ly; lx=e.clientX; ly=e.clientY; cam.moved+=Math.abs(dx)+Math.abs(dy); cam.yaw-=dx*.0055; cam.pitch=clamp(cam.pitch+dy*.004,-.05,1.1); cam.lastDrag=GAME.t; });
  addEventListener('mouseup',e=>{ if(cam.dragging&&cam.moved<6&&GAME.state==='play'&&e.button===0) attack(); cam.dragging=false; });
  cv.addEventListener('wheel',e=>{ cam.dist=clamp(cam.dist+e.deltaY*.006,3.2,13); },{passive:true}); }
function updateCamera(dt){
  if(cam.cine){ const c=cam.cine; c.t+=dt; const k=smooth(c.t/c.dur); cam.pos.lerpVectors(c.p0,c.p1,k); cam.look.lerpVectors(c.l0,c.l1,k); camera.position.copy(cam.pos); camera.lookAt(cam.look); return; }
  if(GAME.state==='title'){ const a=GAME.t*.045; cam.pos.set(Math.sin(a)*95,58+Math.sin(a*.7)*8,40+Math.cos(a)*95); cam.look.set(0,30,-70); camera.position.copy(cam.pos); camera.lookAt(cam.look); return; }
  const tgt=(player.inCar?CAR.pos:player.pos).clone(); tgt.y+=player.inCar?2:1.55;
  const moving=player.inCar?Math.abs(CAR.speed)>1:player.speed>.5;
  if(moving&&GAME.t-cam.lastDrag>1.6){ const want=player.inCar?CAR.h:player.h; cam.yaw+=angDiff(want,cam.yaw)*Math.min(1,dt*(player.inCar?2.2:1.1)); }
  if(K('ArrowLeft')) cam.yaw+=dt*2; if(K('ArrowRight')) cam.yaw-=dt*2;
  const dist=player.inCar?Math.max(cam.dist,8.5):cam.dist, cp=Math.cos(cam.pitch);
  const want=V3(tgt.x-Math.sin(cam.yaw)*cp*dist,tgt.y+Math.sin(cam.pitch)*dist+.4,tgt.z-Math.cos(cam.yaw)*cp*dist);
  want.y=Math.max(want.y,hAt(want.x,want.z)+.7);
  let occl=false; { const dx=want.x-tgt.x, dy=want.y-tgt.y, dz=want.z-tgt.z, L=Math.hypot(dx,dy,dz); for(let s=.8;s<L;s+=.35){ if(insideSolid(tgt.x+dx*s/L,tgt.y+dy*s/L,tgt.z+dz*s/L)){ const k=Math.max(.9,s-.45)/L; want.set(tgt.x+dx*k,tgt.y+dy*k,tgt.z+dz*k); occl=true; break; } } }
  cam.pos.lerp(want,occl?Math.min(1,dt*30):Math.min(1,dt*9)); cam.look.lerp(tgt,Math.min(1,dt*14));
  camera.position.copy(cam.pos); if(SHAKE>0){ camera.position.x+=RS(-1,1)*SHAKE*.25; camera.position.y+=RS(-1,1)*SHAKE*.25; SHAKE=Math.max(0,SHAKE-dt*3); }
  camera.lookAt(cam.look); }
function cine(p1,l1,dur=2,p0=null,l0=null){ cam.cine={t:0,dur,p0:(p0||camera.position).clone(),l0:(l0||cam.look).clone(),p1,l1}; }
// pick the first camera spot that is not inside / behind a building
function clearShot(look,cands){ for(const c of cands){ let ok=!insideSolid(c.x,c.y,c.z)&&c.y>hAt(c.x,c.z)+.8; const dx=look.x-c.x, dy=look.y-c.y, dz=look.z-c.z, L=Math.hypot(dx,dy,dz); for(let t=.5;ok&&t<L-1;t+=.5){ const x=c.x+dx*t/L, y=c.y+dy*t/L, z=c.z+dz*t/L; if(insideSolid(x,y,z)||y<hAt(x,z)+.2) ok=false; } if(ok) return c; } return cands[cands.length-1]; }
function endCine(){ cam.cine=null; document.body.classList.remove('cine'); }
// ---------- creatures
const CREATURES=[];
const HOUND_HOMES=[[-112,-10],[-128,60],[-170,-40],[-118,92],[-182,40]];
function spawnHound(home){ const g=makeHound(); scene.add(g); g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); const c={kind:'hound',g,home:V3(home[0],0,home[1]),pos:V3(home[0]+RS(-4,4),0,home[1]+RS(-4,4)),hp:90,max:90,state:'wander',t:0,cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),bit:false};
  c.pos.y=hAt(c.pos.x,c.pos.z); compactRig(c.g); CREATURES.push(c); return c; }
HOUND_HOMES.forEach(spawnHound);
// ---------- Cinder Imps (packs in Blackwood) + the Bog Brute (the ruined tower on the Moor)
const BEAST_K={imp:{hp:55,h:1.3,chase:5.4,walk:1.7,reach:2.1,wind:.4,strike:.22,dmg:7,cd:1.3,sight:17,rad:.45,poise:0,leash:60,drop:['hide']},
  brute:{hp:340,h:2.8,chase:2.8,walk:1.0,reach:3.4,wind:.8,strike:.3,dmg:24,cd:1.7,sight:20,rad:1.05,poise:70,leash:34,drop:['hide','hide','hide']}};
function spawnBeast(kind,x,z,v){ const K=BEAST_K[kind], g=makeBeast(kind,K.h,v); scene.add(g);
  const c={kind:'beast',bk:kind,K,g,home:V3(x,0,z),pos:V3(x+RS(-3,3),0,z+RS(-3,3)),hp:K.hp,max:K.hp,state:'wander',t:RS(0,3),cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),staggerAcc:0};
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); CREATURES.push(c); return c; }
if(KIT_OK){ for(const [x,z] of [[-96,-46],[-160,86],[-190,-6]]) for(let i=0;i<3;i++) spawnBeast('imp',x+RS(-5,5),z+RS(-5,5),1+i%3); spawnBeast('brute',128,-84,1); }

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
// ---------- the junk car : planks + rust + lantern headlights + a blue engine core
const CAR=(()=>{ const g=new THREE.Group(), body=new THREE.Group(); g.add(body);
  const pl=MAT.plank, mt=MAT.metal;
  const b=(w,h,d,m,x,y,z,rx=0,ry=0,rz=0)=>{ const me=new THREE.Mesh(boxGeo(w,h,d,1.4),m); me.position.set(x,y,z); me.rotation.set(rx,ry,rz); me.castShadow=true; me.receiveShadow=true; body.add(me); return me; };
  b(2.0,.5,4.2,mt,0,.95,0); b(1.9,.7,1.6,pl,0,1.45,-.7); b(2.04,.12,4.3,MAT.beam,0,.72,0); b(1.6,.06,1.2,MAT.iron,0,1.2,1.3,-.15);
  b(.1,.7,1.0,pl,-.95,1.5,.35,0,0,.15); b(.1,.7,1.0,pl,.95,1.5,.35,0,0,-.15); b(1.9,.08,1.8,SM({map:clothTex(0x6a2a24).map,roughness:1}),0,2.25,-.5,.05);
  for(const s of[-1,1]) b(.08,.9,.08,MAT.beam,s*.9,1.85,.25);
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.6,8),new THREE.MeshBasicMaterial({color:new THREE.Color(0x3ab8ff).multiplyScalar(3)})); core.rotation.z=Math.PI/2; core.position.set(0,1.25,-2.15); body.add(core);
  for(let i=0;i<4;i++){ const r=new THREE.Mesh(new THREE.TorusGeometry(.25,.03,4,10),MAT.iron); r.rotation.y=Math.PI/2; r.position.set(-.22+i*.15,1.25,-2.15); body.add(r); }
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,1.3,6),MAT.iron); pipe.position.set(.7,1.9,-1.9); body.add(pipe);
  const hl=[]; for(const s of[-1,1]){ const l=new THREE.Mesh(new THREE.BoxGeometry(.28,.3,.28),MAT.lantern); l.position.set(s*.75,1.25,2.18); body.add(l); hl.push(l); const c=new THREE.Mesh(new THREE.ConeGeometry(.22,.16,4),MAT.iron); c.position.set(s*.75,1.47,2.18); c.rotation.y=Math.PI/4; body.add(c); }
  const wheels=[]; const wg=new THREE.CylinderGeometry(.55,.55,.32,10); wg.rotateZ(Math.PI/2);
  for(const sx of[-1,1]) for(const sz of[-1,1]){ const w=new THREE.Group(); w.position.set(sx*1.12,.55,sz*1.45); body.add(w); const t=new THREE.Mesh(wg,MC(0x1a1612)); t.castShadow=true; w.add(t);
    for(let k=0;k<5;k++){ const sp=new THREE.Mesh(boxGeo(.06,.9,.08,0),MAT.beam); sp.rotation.x=k/5*Math.PI; sp.position.x=sx*.12; w.add(sp); } const hub=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.36,6).rotateZ(Math.PI/2),MAT.iron); w.add(hub); wheels.push(w); }
  const spot=new THREE.SpotLight(0xffc070,0,45,.6,.6,1.4); spot.position.set(0,1.3,2.3); body.add(spot); body.add(spot.target); spot.target.position.set(0,0,14);
  const px=RAGHUT.x+9, pz=RAGHUT.z-3; g.position.set(px,hAt(px,pz),pz); scene.add(g);
  return {g,body,wheels,core,spot,pos:g.position,h:2.6,speed:0}; })();
CAR.g.rotation.y=CAR.h;
// ---------- quest
const QUEST={
  list(){ const has=id=>S.pieces.some(p=>p.id===id), wearing=!!S.wear;
    const L=[
      {t:`Hunt Gloomhounds in Blackwood (${Math.min(2,S.mat.fur+S.pieces.filter(p=>p.id==='mantle'||p.id==='hoodie').length)}/2 fur)`,s:'West of the Low. Their fur has never been worn.',done:S.mat.fur+S.pieces.filter(p=>p.id==='mantle'||p.id==='hoodie').length>=2,id:'hunt'},
      {t:'Sew a Sacred Mantle at your bench',s:'The Rag Hut, down in the Low. [E] at the bench.',done:has('mantle'),id:'mantle'},
      {t:'Offer the mantle to Old Moss',s:'He sits by a fire deep in Blackwood.',done:S.mossJoined,id:'moss'},
      {t:'Sew a Gloomfur Hoodie and wear it',s:'People follow what they want to wear.',done:has('hoodie'),id:'hoodie'},
      {t:`Recruit followers in town (${S.followers.length}/5)`,s:'Walk up to people and press [E].',done:S.followers.length>=5,id:'recruit'},
      {t:'Raise the SDF banner in the square',s:'Bring your followers and Old Moss to the market square.',done:S.finale,id:'banner'},
    ];
    { const felt=Math.min(3,(S.mat.spore||0)+(has('ghood')?3:0));
      L.push({t:'Optional · Find the dwarves of Ironroot Hold (north-east cliffs)',s:'Past the Moor, where the mountain glows orange.',done:S.dw>=1,id:'dw1'});
      if(S.dw>=1){ L.push({t:`Optional · Take Glowcap felt from the goblins (${felt}/3)`,s:'The Glimmerhollow, north of Blackwood. Follow the purple light.',done:felt>=3,id:'dw2'});
        L.push({t:'Optional · Sew a Glowcap Hood for Thane Gorrim',s:'At your bench, with 3 Glowcap felt.',done:has('ghood'),id:'dw3'});
        L.push({t:'Optional · Give the hood to Thane Gorrim',s:'Ironroot Hold. Dwarves who wear SDF forge for SDF.',done:S.dw>=2,id:'dw4'}); } }
    if(S.nightK>.5||S.riderSeen||S.riderDead) L.push({t:'Optional · The Hollow Rider haunts the Moor',s:'East road, only at night. It carries Mythic silk.',done:S.riderDead,id:'rider'});
    let cur=null; for(const g of L){ if(!g.done&&!cur&&g.id!=='rider'){ // hunting can wait if you already have enough to sew
        g.cur=true; cur=g; } }
    if(!cur){ const r=L.find(g=>(g.id==='rider'||g.id[0]==='d'&&g.id[1]==='w')&&!g.done); if(r) r.cur=true; }
    return L; },
  cur(){ return this.list().find(g=>g.cur); },
  at(){ const c=this.cur(); if(!c) return null; const id=c.id;
    if(id==='hunt'){ let best=null,bd=1e9; for(const h of CREATURES) if(h.kind==='hound'&&!h.dead){ const d=dxz(h.pos,player.pos); if(d<bd){ bd=d; best=h; } } return best?best.pos:V3(-120,0,30); }
    if(id==='mantle'||id==='hoodie') return S.mat.fur>=1||id==='hoodie'&&S.mat.fur>=1?BENCH:null;
    if(id==='moss') return MOSS_G.position; if(id==='recruit'){ const f=FOLK.find(v=>!v.joined&&v.cls!=='rich'&&dxz(v.pos,PLAZA)<60); return f?f.pos:V3(PLAZA.x,0,PLAZA.z); }
    if(id==='banner') return POLE; if(id==='rider') return RIDER.pos;
    if(id==='dw1'||id==='dw4') return THANE.pos; if(id==='dw2') return V3(HOLLOW.x,0,HOLLOW.z); if(id==='dw3') return BENCH; return null; } };
// make the hunt step smarter : once you have a fur, the next thing is the bench
const _ql=QUEST.list.bind(QUEST);
QUEST.list=function(){ const L=_ql(); const hunt=L[0], mantle=L[1], hoodie=L[3];
  if(!hunt.done&&S.mat.fur>=1&&!mantle.done){ L.forEach(g=>g.cur=false); mantle.cur=true; }
  else if(!hunt.done&&mantle.done&&S.mossJoined&&S.mat.fur>=1&&!hoodie.done){ L.forEach(g=>g.cur=false); hoodie.cur=true; }
  return L; };
// ---------- damage
function hurtPlayer(n,from){ if(player.dead||player.rollT>0||cam.cine||UI.dlg||UI.sewOpen||GAME.state!=='play') return; if(S.wear&&S.wear.id==='bala') n=Math.round(n*.65); S.hp-=n; S.hurtT=.5; player.lastHurt=GAME.t; player.g.userData.hurtT=.3; SHAKE=Math.max(SHAKE,.9); SFX.hurt(); dmgNum(player.pos.clone().add(V3(0,2,0)),'-'+n,'hurt');
  if(from){ const dx=player.pos.x-from.x, dz=player.pos.z-from.z, l=Math.hypot(dx,dz)||1; player.pos.x+=dx/l*.9; player.pos.z+=dz/l*.9; }
  renderLife(); if(S.hp<=0) die(); }
function die(){ player.dead=true; fade(true); msg('You fall.',2); setTimeout(()=>{ if(player.inCar) exitCar(); spawnPlayer(); renderLife(); fade(false); msg('You wake up in the Low. Rags heal.',3); },1600); }
function attack(){ if(player.dead||player.inCar||UI.dlg||UI.sewOpen||cam.cine) return; if(player.atkCD>0) return; initAudio();
  const u=player.g.userData; u.swingT=u.swingD=.42; player.atkCD=.46; player.hitQ=.2; SFX.punch(); }
function resolveHit(){ const fx=Math.sin(player.h), fz=Math.cos(player.h); let any=false;
  for(const c of CREATURES){ if(c.dead||(c.kind==='rider'&&c.vis<.5)) continue; const dx=c.pos.x-player.pos.x, dz=c.pos.z-player.pos.z, d=Math.hypot(dx,dz); const reach=c.kind==='rider'||c.bk==='brute'?3.3:2.35;
    if(d>reach) continue; if((dx*fx+dz*fz)/(d||1)<Math.cos(1.25)&&d>1.2) continue;
    const crit=Math.random()<.18; let dmg=Math.round(RS(17,25)*(crit?2:1)*(S.wear&&S.wear.r>=5?1.5:1)*(S.knuckles?1.5:1)); c.hp-=dmg; any=true;
    const hp=c.pos.clone(); hp.y+=c.kind==='rider'?2.2:c.kind==='beast'?c.K.h*.6:1.1; sparks(hp,crit?34:20,S.knuckles?0xc070ff:c.kind==='rider'?0x9af0ff:0xffd8a0,crit?9:6); bloodPuff(hp,c.kind==='rider'?0x1a3a5a:c.bk==='imp'?0x3a0806:c.bk==='brute'?0x1a2a08:0x2a1838); dmgNum(hp,crit?dmg+'!':dmg,crit?'crit':'');
    HITSTOP=crit?.11:.065; SHAKE=Math.max(SHAKE,crit?.8:.45); SFX.hit();
    if(c.kind==='hound'){ c.seen=true; const nx=dx/(d||1), nz=dz/(d||1); if(c.state==='lunge'){ c.vel.set(nx*2,0,nz*2); } else { c.hits=(GAME.t-(c.lastHit||0)<2.2?(c.hits||0):0)+1; c.lastHit=GAME.t; c.vel.set(nx*7,0,nz*7); c.state='hurt'; c.t=.28; if(c.hits>=2){ c.hits=0; c.vel.set(nx*14,0,nz*14); c.t=.55; SFX.growl(); } } }
    else if(c.kind==='beast'){ c.seen=true; c.g.userData.hurtT=1; const nx=dx/(d||1), nz=dz/(d||1);
      if(c.bk==='imp'){ if(c.state!=='strike'){ c.state='hurt'; c.t=.3; c.vel.set(nx*8,0,nz*8); } }
      else { c.staggerAcc+=dmg; if(c.staggerAcc>=c.K.poise){ c.staggerAcc=0; c.state='hurt'; c.t=.75; c.vel.set(nx*3,0,nz*3); SFX.growl(); } } }
    else if(c.kind==='goblin'){ c.seen=true; hitGoblin(c,dx,dz,d,dmg); }
    else { c.staggerAcc+=dmg; if(c.staggerAcc>=70){ c.staggerAcc=0; c.state='rear'; c.t=1.8; SFX.shriek(); } }
    if(c.hp<=0) killCreature(c); }
  if(any&&S.knuckles) for(const r of KNUCKLES) r.material.color.setRGB(9,6,12); }
const LOOT=[];
function killCreature(c){ c.dead=true; c.state='dead'; c.t=0; if(c.kind!=='goblin') SFX.howl();
  if(c.kind==='hound'){ c.g.userData.bite=false; dropLoot(c.pos.clone(),'fur'); c.respawn=50; }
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
  if(!player.inCar&&dxz(player.pos,L.p)<1.6){ scene.remove(L.beam,L.gem); LOOT.splice(i,1); S.mat[L.mat]=(S.mat[L.mat]||0)+1; const f=FABRICS[L.mat]; toast(f.r,f.n,f.say||''); L.mat==='silk'?SFX.mythic():SFX.loot(); renderInv(); renderGoals(); } } }
// ---------- creature AI
const _v=V3();
function moveCreature(c,dx,dz,speed,dt,rad=.6){ const l=Math.hypot(dx,dz); if(l<1e-4) return; c.pos.x+=dx/l*speed*dt; c.pos.z+=dz/l*speed*dt; collide(c.pos,rad); if(c.kind==='hound'){ c.pos.x=clamp(c.pos.x,-200,-60); c.pos.z=clamp(c.pos.z,-120,112); } c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); }
function updateHound(c,dt,t){
  const g=c.g, u=g.userData; c.t-=dt; c.cd-=dt;
  if(c.dead){ c.respawn-=dt; g.rotation.z=lerp(g.rotation.z,1.45,Math.min(1,dt*6)); if(c.respawn<46&&g.visible){ if(Math.random()<dt*20) dissolve(c.pos.clone(),0x8a5aff,4); g.position.y-=dt*.4; if(c.respawn<42) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>40){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false}); c.pos.set(c.home.x,0,c.home.z); g.rotation.z=0; g.visible=true; } g.position.x=c.pos.x; g.position.z=c.pos.z; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&!player.inCar&&d<18&&GAME.state==='play'&&!cam.cine;
  if(c.state==='hurt'){ c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,.6); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ u.bite=true; u.body.position.y-=.2; if(c.t<=0){ c.state='lunge'; c.t=.3; c.bit=false; c.ldir=V3(dx/(d||1),0,dz/(d||1)); SFX.growl(); } }
  else if(c.state==='lunge'){ moveCreature(c,c.ldir.x,c.ldir.z,12,dt); speed=12; if(!c.bit&&d<1.7){ c.bit=true; hurtPlayer(12,c.pos); } if(c.t<=0){ c.state='recover'; c.t=.55; u.bite=false; c.cd=1.2; } }
  else if(c.state==='recover'){ if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<14)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; SFX.growl(); } if(d>2.4){ moveCreature(c,dx,dz,6.6,dt); speed=6.6; } else { c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); if(c.cd<=0){ c.state='wind'; c.t=.42; } } }
  else { c.state='wander'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-14,14),0,c.home.z+RS(-14,14)); c.t=RS(3,7); } const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1){ moveCreature(c,tx,tz,1.8,dt); speed=1.8; } }
  if(!player.inCar&&d<1.3&&d>0){ player.pos.x+=dx/d*(1.3-d)*.5; player.pos.z+=dz/d*(1.3-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animQuad(g,speed,dt,t); }
function updateBeast(c,dt,t){ const g=c.g, u=g.userData, K=c.K, brute=c.bk==='brute'; c.t-=dt; c.cd-=dt;
  if(c.dead){ c.respawn-=dt; g.rotation.z=lerp(g.rotation.z,1.5,Math.min(1,dt*5)); u.pose='idle';
    if(c.respawn<56&&g.visible){ if(Math.random()<dt*20) dissolve(c.pos.clone().add(V3(0,.6,0)),brute?0x8aff4a:0xff6a2a,4); g.position.y-=dt*.4; if(c.respawn<52) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>45){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false,staggerAcc:0}); c.pos.set(c.home.x,0,c.home.z); c.pos.y=hAt(c.pos.x,c.pos.z); g.rotation.z=0; g.visible=true; }
    g.position.x=c.pos.x; g.position.z=c.pos.z; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&!player.inCar&&d<K.sight&&GAME.state==='play'&&!cam.cine&&dxz(player.pos,c.home)<K.leash;
  if(c.state==='hurt'){ u.pose='idle'; c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,K.rad); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ u.pose='wind'; c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*(brute?2.5:8)); if(c.t<=0){ c.state='strike'; c.t=K.strike; c.hit=false; u.pose='strike'; brute?SFX.growl():SFX.slash(); } }
  else if(c.state==='strike'){ u.pose='strike'; if(!brute) moveCreature(c,Math.sin(c.h),Math.cos(c.h),6,dt,K.rad);
    if(!c.hit&&c.t<K.strike*.55){ c.hit=true; const fx=Math.sin(c.h), fz=Math.cos(c.h), front=(dx*fx+dz*fz)/(d||1)>.3;
      if(d<K.reach&&front){ hurtPlayer(K.dmg,c.pos); if(brute&&d>.1){ player.pos.x+=dx/d*1.8; player.pos.z+=dz/d*1.8; } }
      if(brute){ const p=c.pos.clone().add(V3(fx*2.5,.15,fz*2.5)); p.y=hAt(p.x,p.z)+.15; SHAKE=Math.max(SHAKE,dxz(player.pos,p)<14?1:.3);
        for(let i=0;i<26;i++) SMOKEP.spawn(p.x+RS(-.6,.6),p.y,p.z+RS(-.6,.6),RS(-3.5,3.5),RS(.5,2.5),RS(-3.5,3.5),.9+Math.random()*.7,1,new THREE.Color(0x4a3a2a),.85,3,1.4,.9); sparks(p,16,0xffa040,5); } }
    if(c.t<=0){ c.state='recover'; c.t=brute?.95:.45; c.cd=K.cd+RS(0,.7); u.pose='idle'; } }
  else if(c.state==='recover'){ u.pose='idle'; if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<K.sight*.8)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; SFX.growl(); if(brute&&!S.bruteSeen){ S.bruteSeen=true; msg('Something huge wakes up in the ruins.',3); } }
    u.pose='idle'; if(d>K.reach*.75){ moveCreature(c,dx,dz,K.chase,dt,K.rad); speed=K.chase; } else { c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*6); if(c.cd<=0){ c.state='wind'; c.t=K.wind; } } }
  else { c.state='wander'; u.pose='idle'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-10,10),0,c.home.z+RS(-10,10)); c.t=RS(4,9); }
    const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1&&c.t<6){ moveCreature(c,tx,tz,K.walk,dt,K.rad); speed=K.walk; } }
  const pr=K.rad+.5; if(!player.inCar&&d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animBeast(g,speed,dt,t); }
function updateRider(c,dt,t){
  const want=(S.nightK>.55&&!c.dead)?1:0; c.vis=lerp(c.vis,want,Math.min(1,dt*.8)); c.g.visible=c.vis>.02||c.dead&&c.t<3;
  for(const m of GHOSTS) m.uniforms.k.value=c.dead?Math.max(0,1-c.t):c.vis;
  if(c.dead){ c.t+=dt; c.sk.rotation.z=Math.min(1.5,c.t*2); c.sk.position.y=Math.max(-1,.75-c.t*1.2); if(c.t>3) c.g.visible=false; return; }
  if(c.vis<.05){ return; }
  if(!S.riderSeen&&c.vis>.5){ S.riderSeen=true; msg('A cold wind crosses the Moor…',3); renderGoals(); }
  c.t-=dt; c.cd-=dt; const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); const su=c.sk.userData;
  const engaged=!player.dead&&!player.inCar&&d<30&&GAME.state==='play'&&!cam.cine; let target=null, sp=5.5;
  if(c.state==='rear'){ sp=0; c.horse.userData.body.rotation.x=-.55*Math.sin(Math.min(1,(1.8-c.t)/1.8)*Math.PI); if(c.t<=0){ c.state='charge'; c.horse.userData.body.rotation.x=0; } }
  else if(engaged){ if(!c.seen){ c.seen=true; SFX.shriek(); } $('boss').classList.add('on');
    if(c.state==='pass'){ sp=12; target=c.passTo; if(c.t<=0||dxz(c.pos,c.passTo)<2){ c.state='charge'; } }
    else { c.state='charge'; sp=12.5; target=player.pos; if(d<4.2&&!c.slashed){ c.slashed=true; su.swingT=su.swingD=.5; SFX.slash(); setTimeout(()=>{ if(!c.dead&&dxz(c.pos,player.pos)<3.6) hurtPlayer(20,c.pos); },160);
        c.state='pass'; c.t=1.3; c.passTo=V3(c.pos.x+dx/(d||1)*16,0,c.pos.z+dz/(d||1)*16); } if(d>6) c.slashed=false; } }
  else { $('boss').classList.toggle('on',false); c.state='patrol'; const P=MOORROAD.pts; let wp=P[c.wp]; if(dxz(c.pos,wp)<2.5){ c.wp=(c.wp+3)%P.length; wp=P[c.wp]; } target=wp; sp=5.5; }
  if(target){ const tx=target.x-c.pos.x, tz=target.z-c.pos.z; c.h+=angDiff(Math.atan2(tx,tz),c.h)*Math.min(1,dt*(c.state==='pass'?1.2:3)); }
  c.speed=lerp(c.speed,sp,Math.min(1,dt*2)); c.pos.x+=Math.sin(c.h)*c.speed*dt; c.pos.z+=Math.cos(c.h)*c.speed*dt; collide(c.pos,1.0);
  c.pos.x=clamp(c.pos.x,0,185); c.pos.z=clamp(c.pos.z,-125,10);
  c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.rotation.y=c.h; animQuad(c.horse,c.speed,dt,t);
  if(su.swingT>0){ su.swingT-=dt; const p=1-su.swingT/su.swingD; su.arms[1].rotation.x=-2.4*Math.sin(Math.min(1,p*2)*Math.PI*.5)+(p>.5?(p-.5)*4:0); su.arms[1].rotation.z=p>.5?-.6:.4; } else { su.arms[1].rotation.x=-.9; su.arms[1].rotation.z=.25; }
  if(su.cloak) su.cloak.rotation.x=.3+c.speed*.06+Math.sin(t*5)*.05;
  if(Math.random()<dt*30*c.vis) GLOWP.spawn(c.pos.x+RS(-.6,.6),c.pos.y+RS(.5,2.4),c.pos.z+RS(-.6,.6),RS(-.3,.3),RS(.2,1),RS(-.3,.3),RS(.6,1.2),RS(.15,.3),COL(0x3ab8ff).multiplyScalar(1.6),.8,-.2,.2,.97);
  $('boss').querySelector('i').style.width=Math.max(0,c.hp/c.max*100)+'%'; }
// ---------- villagers + followers
function updateFolk(v,dt,t){ const g=v.g; let speed=0;
  if(S.finale&&v.joined&&v.slot){ const tx=v.slot.x-v.pos.x, tz=v.slot.z-v.pos.z, d=Math.hypot(tx,tz); if(d>.4){ speed=Math.min(3.2,d*2); v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*6); } else v.h+=angDiff(Math.atan2(POLE.x-v.pos.x,POLE.z-v.pos.z),v.h)*Math.min(1,dt*3); }
  else if(v.follower){ const i=S.followers.indexOf(v); const back=2.2+Math.floor(i/2)*1.6, side=(i%2?1:-1)*1.2; const fx=Math.sin(player.h), fz=Math.cos(player.h);
    const ref=player.inCar?CAR.pos:player.pos; const tx=ref.x-fx*back+fz*side-v.pos.x, tz=ref.z-fz*back-fx*side-v.pos.z, d=Math.hypot(tx,tz);
    if(d>.6){ speed=Math.min(d>8?8.5:player.speed>5?7.5:4.6,d*2.2); v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*7); }
    if(d>40){ v.pos.set(ref.x-fx*3+RS(-1,1),0,ref.z-fz*3+RS(-1,1)); } }
  else { v.idle-=dt; if(UI.dlg&&UI.dlg.v===v){ v.h+=angDiff(Math.atan2(player.pos.x-v.pos.x,player.pos.z-v.pos.z),v.h)*Math.min(1,dt*5); }
    else if(v.idle<=0){ if(!v.tgt){ for(let k=0;k<6;k++){ const x=v.home.x+RS(-10,10), z=v.home.z+RS(-10,10); if(hAt(x,z)>1.4&&!solidAt(x,z,.5)){ v.tgt=V3(x,0,z); break; } } v.stuck=0; if(!v.tgt) v.idle=RS(1,3); }
      if(v.tgt){ const tx=v.tgt.x-v.pos.x, tz=v.tgt.z-v.pos.z, d=Math.hypot(tx,tz); if(d<.5){ v.tgt=null; v.idle=RS(2,7); } else { speed=1.35; const ox=v.pos.x, oz=v.pos.z; v.pos.x+=tx/d*speed*dt; v.pos.z+=tz/d*speed*dt; v.h+=angDiff(Math.atan2(tx,tz),v.h)*Math.min(1,dt*5);
          collide(v.pos,.35); if(Math.hypot(v.pos.x-ox,v.pos.z-oz)<speed*dt*.3){ v.stuck+=dt; if(v.stuck>1){ v.tgt=null; v.idle=RS(.5,2); } } } } } }
  if(v.follower||S.finale) collide(v.pos,.35);
  const pd=dxz(v.pos,player.pos); if(pd<.75&&!player.inCar&&pd>0){ v.pos.x+=(v.pos.x-player.pos.x)/pd*(.75-pd); v.pos.z+=(v.pos.z-player.pos.z)/pd*(.75-pd); }
  v.pos.y=hAt(v.pos.x,v.pos.z); g.position.copy(v.pos); g.rotation.y=v.h; v.speed=speed; const cd=dxz(v.pos,camera.position); farFolk(g,cd); const lod=cd>24&&!cam.cine; setLOD(g,lod); if(!lod||g.userData.hum) animFolk(g,speed,dt,t); else if(g.userData.far) g.userData.far.position.y=Math.abs(Math.sin(t*7+g.userData.phase))*.05*Math.min(1,speed); }
// far people : no shadow past 28 m, hidden past 110 m (the fog eats them anyway)
function farFolk(g,d){ const u=g.userData; g.visible=d<90; const sh=d<28; if(u.sh!==sh){ u.sh=sh; g.traverse(o=>{ if(o.isMesh) o.castShadow=sh; }); } }
const PITCH_NO=['Nice rags. Everyone in the Low wears rags.','You want me to follow… a man in burlap shorts?','Come back wearing something worth following.','The Lord says new things are dangerous. Go away.'];
const PITCH_YES=['That fur… it\'s warm. Where do I sign?','Nobody wears that. That\'s why I want it.','SDF? Never heard of it. Perfect.','My whole life in grey wool. Take me with you.','Is it true you hunted it yourself?'];
function pitch(v){ if(v.joined){ say(v.name,[pickS(['For SDF.','Where we going, boss?','The square. I know.'])]); return; }
  if(v.cls==='rich'){ say(v.name,['The High Street does not follow. The High Street is followed.','(Maybe when SDF owns the square.)']); return; }
  if(!S.wear){ say(v.name,[pick(PITCH_NO)]); return; }
  say(v.name,[pick(PITCH_YES),'<i>'+v.name+' joins SDF.</i>'],()=>{ v.joined=true; const tq=newPiece('tuque',['flannel'],2,'Cult Tuque'); PIECE_NO--; buildHat(v.g.userData.hat,'tuque',null,tq,v.g.userData); dropImpostor(v.g);
    if(S.followers.length<5){ v.follower=true; S.followers.push(v); } SFX.good(); burst(v.pos.clone().add(V3(0,1.9,0)),0xefe9df,40,4,1); renderLife(); renderGoals();
    if(S.followers.length===5) msg('Five followers. Take them to the square.',3.2); }); UI.dlg.v=v; }
// ---------- sewing at the bench
function openSew(){ UI.sewOpen=true; $('sew').classList.add('on'); renderSew(); }
function closeSew(){ UI.sewOpen=false; $('sew').classList.remove('on'); }
function canSew(r){ return Object.entries(r.need).every(([k,n])=>(S.mat[k]||0)>=n); }
function renderSew(){ $('rec').innerHTML=RECIPES.map((r,i)=>{ const ok=canSew(r), made=S.pieces.some(p=>p.id===r.id); return `<div class="rc ${ok&&!made?'':'no'}" data-i="${i}"><kbd class="k">${i+1}</kbd><div class="r" style="color:${RARITY[r.r].c}">${RARITY[r.r].n.toUpperCase()}</div><div class="t">${r.n}</div><div class="d">${r.d}</div><div class="need">${made?'SEWN':Object.entries(r.need).map(([k,n])=>`${FABRICS[k].n} ×${n} <span style="opacity:.6">(you have ${S.mat[k]||0})</span>`).join(' · ')}</div></div>`; }).join('');
  $('rec').querySelectorAll('.rc').forEach(el=>el.onclick=()=>sew(+el.dataset.i)); }
function sew(i){ const r=RECIPES[i]; if(!r||!canSew(r)||S.pieces.some(p=>p.id===r.id)){ SFX.blip(); return; } for(const [k,n] of Object.entries(r.need)) S.mat[k]-=n; closeSew();
  fade(true); let n=0; const iv=setInterval(()=>{ SFX.sew(); if(++n>14) clearInterval(iv); },90);
  setTimeout(()=>{ const p=newPiece(r.pat,r.fab,r.r,r.n); p.id=r.id; S.pieces.push(p); fade(false); toast(r.r,`<span class="no">SDF N°${String(p.no).padStart(3,'0')}</span>${r.n}`,r.id==='ghood'?'Made for a Thane. Ironroot will know the name.':r.forCreature?'Sacred. Made for something that is not a person.':'Unique. Numbered. Yours.'); SFX.loot();
    if(!r.forCreature){ wearPiece(player.g,p); S.wear=p; player.g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); }
    renderInv(); renderGoals(); },1500); }
// ---------- Old Moss
function talkMoss(){ const mantle=S.pieces.find(p=>p.id==='mantle'&&!p.given);
  if(S.mossJoined){ say('Old Moss',[pickS(['The square, little sewer. I will be there.','Warm. Warmer than moss.','Your Lord never gave me anything. Not once.'])]); return; }
  if(!mantle){ say('Old Moss',['Hhhmmm. A small one, in rags.','Three hundred winters I have sat by this fire. Nobody ever made me a thing to wear.','Bring me something sacred, and I will walk where you walk.']); return; }
  document.body.classList.add('cine'); const mp=MOSS_G.position; { const ry=MOSS_G.rotation.y, c=Math.cos(ry), sn=Math.sin(ry), L=V3(mp.x,mp.y+2.4,mp.z); const at=(f,side,h)=>V3(mp.x+sn*f+c*side,mp.y+h,mp.z+c*f-sn*side); cine(at(6.5,-2.4,3),L,1.6); }
  say('Old Moss',['…','You made this. For me.','<i>You put the Sacred Mantle on Old Moss.</i>'],()=>{ mantle.given=true; mossMantle(MOSS_G); MOSS_G.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); mossStand=.001; SFX.growl(); setTimeout(()=>{ SFX.howl(); burst(mp.clone().add(V3(0,3,0)),0xa55cff,160,8,1.8); cine(V3(mp.x+Math.sin(MOSS_G.rotation.y)*10,mp.y+5,mp.z+Math.cos(MOSS_G.rotation.y)*10),V3(mp.x,mp.y+3.4,mp.z),2); },600);
    setTimeout(()=>say('Old Moss',['I wear SDF now.','The little ones in town will see. Go. Bring them to the square — I will be there when you raise your banner.'],()=>{ S.mossJoined=true; endCine(); toast(4,'Old Moss joined SDF','Your first sacred follower.'); SFX.fanfare(); renderInv(); renderGoals(); }),2800); }); }
// ---------- the finale
function raiseBanner(){ S.finale=true; document.body.classList.add('cine'); closeSew(); renderGoals();
  // Old Moss walks out of the woods (well… appears) next to the pole; followers stand around
  const mx=POLE.x-4.5, mz=POLE.z-3.5; MOSS_G.position.set(mx,hAt(mx,mz),mz); MOSS_G.rotation.y=Math.atan2(POLE.x-mx,POLE.z-mz); sitMoss(MOSS_G,0);
  S.followers.forEach((v,i)=>{ const a=-1.2+i/(S.followers.length-1||1)*2.4+Math.PI; v.slot=V3(POLE.x+Math.sin(a)*6,0,POLE.z+Math.cos(a)*6); });
  FOLK.filter(v=>v.joined&&!v.follower).forEach((v,i)=>{ const a=-1.6+i*.5; v.slot=V3(POLE.x+Math.sin(a)*9,0,POLE.z+Math.cos(a)*9); });
  // everyone who joined steps out of the crowd, a few metres from their spot
  FOLK.filter(v=>v.slot).forEach(v=>{ const a=Math.atan2(v.slot.x-POLE.x,v.slot.z-POLE.z); v.pos.set(v.slot.x+Math.sin(a)*4+RS(-1,1),0,v.slot.z+Math.cos(a)*4+RS(-1,1)); v.pos.y=hAt(v.pos.x,v.pos.z); });
  if(player.inCar) exitCar(); player.pos.set(POLE.x+2,0,POLE.z+2.2); player.h=Math.atan2(POLE.x-player.pos.x,POLE.z-player.pos.z);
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
  setTimeout(()=>{ $('endtxt').innerHTML=`Dunmere is <b>SDF Kingdom</b> now. ${S.followers.length} followers, Old Moss, and a banner nobody can take down.<br><br>Up the hill, behind the blue gate, the Lord has heard your name.<br><i>— end of the mini demo —</i>`; $('end').classList.add('on'); },11500); }
// ---------- car
function enterCar(){ player.inCar=true; player.g.visible=false; SFX.engine(); msg('The junk car coughs awake.',1.6); }
function exitCar(){ player.inCar=false; player.g.visible=true; const s=CAR.h+Math.PI/2; player.pos.set(CAR.pos.x+Math.sin(s)*2,0,CAR.pos.z+Math.cos(s)*2); collide(player.pos,.4); player.pos.y=hAt(player.pos.x,player.pos.z); CAR.speed=0; }
function updateCar(dt){ const c=CAR; if(player.inCar){ const acc=(K('KeyW')||K('ArrowUp')?1:0)-(K('KeyS')||K('ArrowDown')?1:0), st=(K('KeyA')?1:0)-(K('KeyD')?1:0);
    c.speed+=acc*dt*(acc*c.speed<0?20:9); if(!acc) c.speed*=Math.pow(.35,dt); c.speed=clamp(c.speed,-6,17); c.h+=st*dt*clamp(c.speed/6,-1,1)*1.5;
    const ox=c.pos.x, oz=c.pos.z; c.pos.x+=Math.sin(c.h)*c.speed*dt; c.pos.z+=Math.cos(c.h)*c.speed*dt; const p={x:c.pos.x,z:c.pos.z}; if(collide(p,1.4)){ if(Math.abs(c.speed)>8){ SHAKE=.6; noiseBurst(.2,.2,200); } c.speed*=.4; } c.pos.x=p.x; c.pos.z=p.z;
    if(hAt(c.pos.x,c.pos.z)<.4){ c.pos.x=ox; c.pos.z=oz; c.speed=0; } player.pos.copy(c.pos); player.h=c.h;
    if(Math.random()<dt*Math.abs(c.speed)*.8) SMOKEP.spawn(c.pos.x-Math.sin(c.h)*1.9+Math.cos(c.h)*.7,c.pos.y+2.6,c.pos.z-Math.cos(c.h)*1.9-Math.sin(c.h)*.7,RS(-.2,.2),1,RS(-.2,.2),2,.6,COL(0x4a4450),.4,-.1,1,.99); }
  const fy=hAt(c.pos.x+Math.sin(c.h)*1.6,c.pos.z+Math.cos(c.h)*1.6), by=hAt(c.pos.x-Math.sin(c.h)*1.6,c.pos.z-Math.cos(c.h)*1.6), ly=hAt(c.pos.x+Math.cos(c.h)*1,c.pos.z-Math.sin(c.h)*1), ry=hAt(c.pos.x-Math.cos(c.h)*1,c.pos.z+Math.sin(c.h)*1);
  c.pos.y=(fy+by+ly+ry)/4; c.g.rotation.set(0,c.h,0); c.body.rotation.x=-Math.atan2(fy-by,3.2); c.body.rotation.z=Math.atan2(ly-ry,2)*-1; c.body.position.y=Math.sin(GAME.t*30)*Math.min(.03,Math.abs(c.speed)*.003);
  for(const w of c.wheels) w.rotation.x+=c.speed*dt/.55; c.core.material.color.set(0x3ab8ff).multiplyScalar(2+Math.abs(c.speed)*.25+Math.sin(GAME.t*8)*.4); c.spot.intensity=player.inCar?40*S.nightK+10:0; }
// ---------- interaction (E)
function interactions(){ const L=[]; const near=(p,r)=>dxz(p,player.pos)<r;
  if(player.inCar) return L;
  if(near(BENCH,2.4)) L.push({d:dxz(BENCH,player.pos),label:'Sew at your bench',act:openSew});
  if(near(MOSS_G.position,4.6)&&!S.finale) L.push({d:dxz(MOSS_G.position,player.pos)-1.5,label:S.pieces.some(p=>p.id==='mantle'&&!p.given)?'Offer the Sacred Mantle':'Talk to Old Moss',act:talkMoss});
  if(near(POLE,3.2)&&!S.finale) L.push({d:dxz(POLE,player.pos),label:S.mossJoined&&S.followers.length>=5?'Raise the SDF banner':'The old lord\'s banner',act:()=>S.mossJoined&&S.followers.length>=5?raiseBanner():say('You',[`Not yet. ${S.mossJoined?'':'Old Moss isn\'t with you. '}${S.followers.length<5?`${5-S.followers.length} more followers.`:''}`])});
  if(near(CAR.pos,3.2)) L.push({d:dxz(CAR.pos,player.pos)+.5,label:'Drive the junk car',key:'F',act:enterCar});
  for(const g of GUARDS) if(near(g.position,2.6)) L.push({d:dxz(g.position,player.pos),label:'Talk to the guard',act:()=>say('Gate guard',S.finale?['…The Lord has heard of you, rag-sewer.','He will send for you. Pray he doesn\'t.']:['The Lord of Dunmere receives no one.','Least of all a rag-sewer in burlap. Move along.'])});
  for(const v of FOLK) if(!v.follower&&near(v.pos,2.1)) L.push({d:dxz(v.pos,player.pos),label:v.joined?`Talk to ${v.name}`:`Talk to ${v.name}`,act:()=>pitch(v)});
  for(const o of INTERACT) if(near(o.pos,o.r)) L.push({d:dxz(o.pos,player.pos),label:o.label(),act:o.act});
  L.sort((a,b)=>a.d-b.d); return L; }
let CUR_I=null;
function onKey(code){ initAudio();
  if(GAME.state==='cards') return;
  if(code==='KeyT'){ S.nightTarget=S.nightTarget>.5?0:1; S.autoNight=false; msg(S.nightTarget?'Night falls…':'Back to mauve dusk.',1.4); return; }
  if(GAME.state!=='play') return;
  if(UI.dlg){ if(code==='KeyE'||code==='Space'||code==='Enter') nextLine(); return; }
  if(UI.sewOpen){ if(code==='Escape'||code==='KeyE') closeSew(); if(code==='Digit1') sew(0); if(code==='Digit2') sew(1); if(code==='Digit3') sew(2); if(code==='Digit4') sew(3); if(code==='Digit5') sew(4); return; }
  if(cam.cine) return;
  if(code==='KeyF'){ if(player.inCar) exitCar(); else if(dxz(CAR.pos,player.pos)<3.4) enterCar(); return; }
  if(code==='KeyE'&&CUR_I){ CUR_I.act(); return; }
  if(code==='Space') attack();
  if(code==='KeyQ'&&player.rollCD<=0&&!player.inCar){ player.rollT=.42; player.rollCD=.8; noiseBurst(.15,.08,600); }
}
// ---------- player update
function updatePlayer(dt,t){ const u=player.g.userData;
  player.atkCD-=dt; player.rollCD-=dt; if(player.hitQ>0){ player.hitQ-=dt; if(player.hitQ<=0) resolveHit(); }
  if(player.inCar||player.dead){ player.speed=0; return; }
  let ix=0,iz=0; const busy=UI.dlg||UI.sewOpen||cam.cine||GAME.state!=='play';
  if(!busy){ if(K('KeyW')||K('ArrowUp')) iz+=1; if(K('KeyS')||K('ArrowDown')) iz-=1; if(K('KeyA')) ix+=1; if(K('KeyD')) ix-=1; }
  const fy=Math.sin(cam.yaw), fz=Math.cos(cam.yaw); let mx=fy*iz+fz*ix, mz=fz*iz-fy*ix; const ml=Math.hypot(mx,mz);
  let speed=0;
  if(player.rollT>0){ player.rollT-=dt; speed=11.5; mx=Math.sin(player.h); mz=Math.cos(player.h); if(!u.hum) u.body.rotation.x=(1-player.rollT/.42)*Math.PI*2; }
  else if(ml>0){ mx/=ml; mz/=ml; speed=K('ShiftLeft')||K('ShiftRight')?8.2:4.6; if(u.swingT>0) speed*=.45; player.h+=angDiff(Math.atan2(mx,mz),player.h)*Math.min(1,dt*12); }
  player.speed=lerp(player.speed,speed,Math.min(1,dt*10));
  if(player.speed>.01){ const l=Math.hypot(mx,mz)||1; const ox=player.pos.x, oz=player.pos.z; player.pos.x+=mx/l*player.speed*dt; player.pos.z+=mz/l*player.speed*dt; collide(player.pos,.38);
    if(hAt(player.pos.x,player.pos.z)<-.35){ player.pos.x=ox; player.pos.z=oz; } }
  player.pos.x=clamp(player.pos.x,WX0+8,WX1-8); player.pos.z=clamp(player.pos.z,WZ0+8,WZ1-8);
  player.pos.y=Math.max(hAt(player.pos.x,player.pos.z),-.35); player.g.position.copy(player.pos); player.g.rotation.y=player.h;
  u.rollT=player.rollT; animFolk(player.g,player.rollT>0?0:player.speed,dt,t); if(player.rollT>0&&!u.hum){ u.body.rotation.x=(1-player.rollT/.42)*Math.PI*2; u.body.position.y=.35*Math.sin((1-player.rollT/.42)*Math.PI); }
  if(GAME.t-player.lastHurt>6&&S.hp<100){ S.hp=Math.min(100,S.hp+dt*8); renderLife(); }
  // the rune knuckles hum (after the dwarves forge them)
  if(S.knuckles&&Math.random()<dt*10){ const p=new THREE.Vector3(); u.hands[Math.random()<.5?0:1].getWorldPosition(p); GLOWP.spawn(p.x,p.y,p.z,RS(-.2,.2),RS(.1,.5),RS(-.2,.2),.4,.06,COL(0xc070ff).multiplyScalar(2),1,0,0,1); }
}

// ----- 08b_mythic_game.js
// ===================== 08b MYTHIC GAME : the goblins of the Glimmerhollow (grunts, spears, shamans who throw orbs, the boss),
// the dwarves of Ironroot Hold (Thane Gorrim, a smith, guards, miners), the Glowcap Hood quest, rune knuckles, zone moods
S.dw=0; S.knuckles=false;
// ---------- goblins : the human rig, shrunk, hunched, a big head, green skin, long ears, glowing eyes
const GEYE=eyeMat(0xffc020,4), GTUSK=MC(0xd8cca8);
const GOB_K={grunt:{hp:60,chase:5.3,walk:1.5,reach:2.1,wind:.32,strike:.22,dmg:8,cd:1.1,sight:17,rad:.4,leash:42,drop:1},
  spear:{hp:55,chase:5,walk:1.4,reach:2.8,wind:.42,strike:.24,dmg:10,cd:1.4,sight:18,rad:.4,leash:42,drop:1},
  shaman:{hp:48,chase:3.6,walk:1.2,reach:0,wind:.55,strike:.3,dmg:9,cd:2.6,sight:22,rad:.4,leash:46,keep:9,drop:1},
  boss:{hp:230,chase:4.3,walk:1.3,reach:2.8,wind:.55,strike:.28,dmg:18,cd:1.6,sight:20,rad:.62,leash:36,poise:60,drop:2}};
function goblinLook(kind){ const boss=kind==='boss';
  return {skin:pickS([0x5a7a3a,0x6a8a40,0x4a6a38,0x7a8a4a,0x5a6a30]),hair:0x141210,hairStyle:boss?'bald':pickS(['bald','bald','long','messy']),beard:null,eye:'#c8a020',
    hgt:boss?.84:RS(.58,.66),build:boss?'big':'thin',headS:boss?1.22:1.38,top:'bare',bottom:'rags',botC:pickS([0x3a2a1a,0x2a2018,0x4a3020]),feet:'bare',dirt:2,cls:'poor',
    scar:rnd()<.35?1:0,age:rnd()<.3?2:1,hunch:boss?.2:.36,mortal:true,wide:boss?1.15:1,cloak:boss?0x3a2a1c:undefined}; }
function makeGoblin(kind){ const o=goblinLook(kind), g=makeHuman(o), u=g.userData; const sk=new THREE.MeshLambertMaterial({color:new THREE.Color(o.skin).multiplyScalar(.62),flatShading:true});
  for(const s of[-1,1]){ const e=part(G('gear',()=>{ const c=new THREE.ConeGeometry(.034,.21,4); c.translate(0,.105,0); c.scale(1,1,.4); return c; }),sk,s*.084,.012,-.012,u.head); e.rotation.set(-.4,0,-s*1.22);
    part(G('geye',()=>new THREE.SphereGeometry(.015,5,4)),GEYE,s*.034,.008,.072,u.head,false); part(G('gtusk',()=>new THREE.ConeGeometry(.008,.035,4)),GTUSK,s*.022,-.072,.086,u.head,false); }
  part(G('gnose',()=>{ const c=new THREE.ConeGeometry(.02,.085,5); c.translate(0,.042,0); return c; }),sk,0,-.012,.096,u.head).rotation.x=1.25;
  if(kind==='boss') for(let i=0;i<7;i++){ const a=i/7*6.28; part(G('gcrown',()=>new THREE.ConeGeometry(.018,.09,4)),GTUSK,Math.sin(a)*.085,.1,Math.cos(a)*.09,u.head).rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3); }
  const w=kind==='spear'?makeSpear():kind==='shaman'?makeStaff():makeClub(); w.rotation.x=Math.PI/2; w.position.set(0,-.07,kind==='spear'?-.35:.01); if(kind==='boss') w.scale.setScalar(1.4); u.hands[1].add(w);
  if(kind==='shaman'){ u.staff=w; u.guard=true; } else u.hold=true;
  g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); return g; }
function spawnGoblin(kind,x,z){ const K=GOB_K[kind], g=makeGoblin(kind); scene.add(g);
  const c={kind:'goblin',gk:kind,K,g,home:V3(x,0,z),pos:V3(x+RS(-2,2),0,z+RS(-2,2)),hp:K.hp,max:K.hp,state:'wander',t:RS(0,3),cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),staggerAcc:0};
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); CREATURES.push(c); return c; }
if(HUM_OK){
  spawnGoblin('boss',GCAMP.x+3,GCAMP.z+3); spawnGoblin('grunt',GCAMP.x-4,GCAMP.z+5); spawnGoblin('grunt',GCAMP.x+6,GCAMP.z-2); spawnGoblin('shaman',GCAMP.x-6,GCAMP.z-6); spawnGoblin('spear',GCAMP.x+2,GCAMP.z+8);
  spawnGoblin('shaman',HEART.x+4,HEART.z+9); spawnGoblin('spear',HEART.x-9,HEART.z+3); spawnGoblin('grunt',HEART.x+9,HEART.z-2);
  spawnGoblin('grunt',-124,-140); spawnGoblin('spear',-131,-146); spawnGoblin('grunt',-112,-150);
}
function gobYell(c){ if(dxz(c.pos,player.pos)>30) return; const f=c.gk==='boss'?180:RS(520,760); beep(f,.12,'square',.03,0,1.5); beep(f*1.3,.1,'square',.02,.1,.7); }
function updateGoblin(c,dt,t){ const g=c.g, u=g.userData, K=c.K; c.t-=dt; c.cd-=dt; const camD=dxz(c.pos,camera.position); u.lod=camD>30&&!cam.cine;
  if(c.dead){ c.respawn-=dt; if(g.visible){ if(camD<110) animHuman(g,0,dt,t); if(c.respawn<64){ if(Math.random()<dt*14) dissolve(c.pos.clone().add(V3(0,.4,0)),0x9a5aff,3); if(c.respawn<61) g.visible=false; } }
    if(c.respawn<=0&&dxz(player.pos,c.home)>45){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false,staggerAcc:0}); c.pos.set(c.home.x,0,c.home.z); c.pos.y=hAt(c.pos.x,c.pos.z); humRevive(g); g.visible=true; }
    g.position.copy(c.pos); return; }
  g.visible=camD<110; if(camD>120) return;
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&!player.inCar&&d<K.sight&&GAME.state==='play'&&!cam.cine&&dxz(player.pos,c.home)<K.leash;
  const face=()=>{ c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*8); };
  if(c.state==='hurt'){ c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,K.rad); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ face(); if(c.t<=0){ c.state='strike'; c.t=K.strike; c.hit=false; if(c.gk==='shaman') castOrb(c); } }
  else if(c.state==='strike'){ if(c.gk==='grunt'||c.gk==='spear') moveCreature(c,Math.sin(c.h),Math.cos(c.h),4.5,dt,K.rad);
    if(!c.hit&&c.gk!=='shaman'&&c.t<K.strike*.5){ c.hit=true; const fx=Math.sin(c.h), fz=Math.cos(c.h), front=(dx*fx+dz*fz)/(d||1)>.3; if(d<K.reach&&front) hurtPlayer(K.dmg,c.pos);
      if(c.gk==='boss'){ const p=c.pos.clone().add(V3(fx*1.6,.15,fz*1.6)); p.y=hAt(p.x,p.z)+.15; SHAKE=Math.max(SHAKE,dxz(player.pos,p)<10?.7:.2); sparks(p,12,0x9aff5a,4); } }
    if(c.t<=0){ c.state='recover'; c.t=c.gk==='boss'?.7:.4; c.cd=K.cd+RS(0,.6); } }
  else if(c.state==='recover'){ if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<K.sight*.8)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; gobYell(c); }
    if(c.gk==='shaman'){ if(d<K.keep-2){ moveCreature(c,-dx,-dz,K.chase,dt,K.rad); speed=K.chase; } else if(d>K.keep+3){ moveCreature(c,dx,dz,K.chase,dt,K.rad); speed=K.chase; } else face();
      if(c.cd<=0&&d<K.keep+7){ c.state='wind'; c.t=K.wind; u.swingT=u.swingD=K.wind+.2; } }
    else if(d>K.reach*.8){ moveCreature(c,dx,dz,K.chase,dt,K.rad); speed=K.chase; } else { face(); if(c.cd<=0){ c.state='wind'; c.t=K.wind; u.swingT=u.swingD=K.wind+K.strike; } } }
  else { c.state='wander'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-7,7),0,c.home.z+RS(-7,7)); c.t=RS(3,8); }
    const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1&&c.t<5.5){ moveCreature(c,tx,tz,K.walk,dt,K.rad); speed=K.walk; } }
  const pr=K.rad+.45; if(!player.inCar&&d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animHuman(g,speed,dt,t); }
function hitGoblin(c,dx,dz,d,dmg){ const u=c.g.userData; u.hurtT=.45; const nx=dx/(d||1), nz=dz/(d||1);
  if(c.gk==='boss'){ c.staggerAcc+=dmg; if(c.staggerAcc>=c.K.poise){ c.staggerAcc=0; c.state='hurt'; c.t=.6; c.vel.set(nx*3,0,nz*3); gobYell(c); } }
  else if(c.state!=='strike'){ c.state='hurt'; c.t=.32; c.vel.set(nx*7,0,nz*7); } }
function killGoblin(c){ humDie(c.g); c.respawn=70; c.g.userData.swingT=0; if(dxz(c.pos,player.pos)<30){ beep(c.gk==='boss'?140:900,.3,'square',.04,0,.4); beep(c.gk==='boss'?90:600,.35,'sawtooth',.03,.12,.3); }
  for(let i=0;i<c.K.drop;i++) dropLoot(c.pos.clone().add(V3(i?RS(-1.4,1.4):0,0,i?RS(-1.4,1.4):0)),'spore');
  burst(c.pos.clone().add(V3(0,1,0)),0x9a5aff,50,5,1); if(c.gk==='boss') msg('The goblin boss goes down. The camp goes quiet.',3); }
// shaman orbs : slow, a little homing, a roll goes through them
const ORBS=[], ORB_M=new THREE.MeshBasicMaterial({color:new THREE.Color(0xd070ff).multiplyScalar(3)});
function castOrb(c){ const p=new THREE.Vector3(); (c.g.userData.staff?c.g.userData.staff.userData.orb:c.g.userData.hands[1]).getWorldPosition(p);
  const v=V3(player.pos.x-p.x,player.pos.y+1.1-p.y,player.pos.z-p.z).normalize().multiplyScalar(9);
  const m=new THREE.Mesh(G('orbG',()=>new THREE.IcosahedronGeometry(.17,1)),ORB_M); m.position.copy(p); scene.add(m); ORBS.push({m,v,life:3.2,dmg:c.K.dmg}); if(dxz(c.pos,player.pos)<35) SFX.orb(); }
function updateOrbs(dt){ for(let i=ORBS.length-1;i>=0;i--){ const o=ORBS[i]; o.life-=dt; const p=o.m.position; p.addScaledVector(o.v,dt);
    const tx=player.pos.x-p.x, ty=player.pos.y+1.1-p.y, tz=player.pos.z-p.z, td=Math.hypot(tx,ty,tz); if(td>2.5){ o.v.x+=tx/td*dt*4; o.v.y+=ty/td*dt*4; o.v.z+=tz/td*dt*4; o.v.setLength(9); }
    GLOWP.spawn(p.x,p.y,p.z,RS(-.3,.3),RS(-.3,.3),RS(-.3,.3),.45,.24,COL(0xd070ff).multiplyScalar(2.2),1,0,0,.96);
    let end=o.life<=0||p.y<hAt(p.x,p.z)+.05||solidAt(p.x,p.z,.1)&&p.y<hAt(p.x,p.z)+3; if(td<.85&&!player.dead&&player.rollT<=0){ hurtPlayer(o.dmg,p); end=true; }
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
    ()=>{ S.dw=1; renderGoals(); msg('Glowcap felt : goblins of the Glimmerhollow, north of Blackwood.',3.4); }); return; }
  if(!hood){ say('Thane Gorrim',[(S.mat.spore||0)>=3?'You have the felt. Now sew. At your bench, not at my gate.':`Three Glowcap felt. You have ${S.mat.spore||0}. The goblins have the rest.`]); return; }
  document.body.classList.add('cine'); const p=THANE.pos; cine(V3(p.x+3.2,p.y+2.2,p.z+5.5),V3(p.x,p.y+1.1,p.z),1.4);
  say('Thane Gorrim',['A hood. Purple. Glowing. Hm.','<i>You put the Glowcap Hood on Thane Gorrim.</i>'],()=>{ hood.given=true; glowHood(THANE.g); SFX.mythic(); burst(p.clone().add(V3(0,1.4,0)),0xc070ff,90,5,1.4);
    setTimeout(()=>say('Thane Gorrim',['By the deep roots… it is warm.','Ironroot wears SDF now. Give me your hands, tall one.','<i>Varn hammers two rune knuckles onto your fists.</i>'],()=>{ S.dw=2; giveKnuckles(); endCine(); renderGoals(); renderInv();
      toast(4,'Ironroot Hold joined SDF','Rune knuckles : your punches hit 50 % harder.'); SFX.good(); }),600); }); }
function glowHood(g){ const u=g.userData; u.hairG.visible=true; buildHat(u.hat,'hood',0x6a3a9a,null,u); const m=new THREE.MeshLambertMaterial({map:fabTex('spore',0x6a3a9a,true),emissive:new THREE.Color(0xb060ff),emissiveMap:fabTex('spore',0x6a3a9a,true),emissiveIntensity:.9,side:THREE.DoubleSide});
  u.hat.traverse(o=>{ if(o.isMesh) o.material=m; }); }
const KN_M=new THREE.MeshBasicMaterial({color:new THREE.Color(0xc070ff).multiplyScalar(2.6)}), KN_BASE=KN_M.color.clone(), KNUCKLES=[];
function giveKnuckles(){ S.knuckles=true; for(const h of player.g.userData.hands) for(const y of[-.05,-.095]){ const r=part(G('knuck',()=>new THREE.TorusGeometry(.048,.012,4,10)),KN_M,0,y,.005,h,false); r.rotation.x=Math.PI/2; KNUCKLES.push(r); } }
// the finale : if Ironroot joined, the Thane and his dwarves stand in the square too
{ const _rb=raiseBanner; raiseBanner=function(){ _rb(); if(S.dw<2) return; DWARVES.filter(d=>d.role!=='smith').slice(0,4).forEach((d,i)=>{ const a=.95+i*.38; d.pos.set(POLE.x+Math.sin(a)*7.5,0,POLE.z+Math.cos(a)*7.5); d.pos.y=hAt(d.pos.x,d.pos.z); d.h=Math.atan2(POLE.x-d.pos.x,POLE.z-d.pos.z); d.square=true; }); }; }
function updateDwarves(dt,t){ for(const d of DWARVES){ const g=d.g, u=g.userData, cd=dxz(d.pos,camera.position); g.visible=cd<110; if(cd>110) continue; u.lod=cd>30&&!cam.cine; let speed=0;
    const pd=dxz(d.pos,player.pos);
    if(d.role==='thane'||(d.role==='guard'&&pd<4)){ const want=pd<7?Math.atan2(player.pos.x-d.pos.x,player.pos.z-d.pos.z):d.h0; d.h+=angDiff(want,d.h)*Math.min(1,dt*3); u.talk=!!(UI.dlg&&UI.dlg.who===d.name); }
    else if(d.role==='smith'&&!d.square){ d.t-=dt; if(d.t<=0){ d.t=1.2; u.swingT=u.swingD=.5; d.imp=.42; } if(d.imp>0){ d.imp-=dt; if(d.imp<=0&&cd<60){ sparks(MYTH.anvil.clone(),16,0xffa040,4.5); if(pd<26) SFX.forge(); } } }
    else if(d.role==='miner'&&!d.square){ d.t-=dt; if(!d.tgt&&d.t<=0) d.tgt=V3(d.home.x+RS(-4,4),0,d.home.z+RS(-5,5)); if(d.tgt){ const tx=d.tgt.x-d.pos.x, tz=d.tgt.z-d.pos.z, l=Math.hypot(tx,tz); if(l<.5){ d.tgt=null; d.t=RS(2,6); } else { speed=1.2; d.pos.x+=tx/l*speed*dt; d.pos.z+=tz/l*speed*dt; d.h+=angDiff(Math.atan2(tx,tz),d.h)*Math.min(1,dt*6); collide(d.pos,.35); } } }
    if(!player.inCar&&pd<.8&&pd>0){ player.pos.x-=(d.pos.x-player.pos.x)/pd*(.8-pd); player.pos.z-=(d.pos.z-player.pos.z)/pd*(.8-pd); }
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
// ===================== 09 MAIN : time of day (mauve dusk -> violet night), light pool, title, loop
{ // better quest pointer : mantle in hand -> Old Moss, fur in hand -> bench
  QUEST.list=function(){ const L=_ql(); const by=id=>L.find(g=>g.id===id); const set=g=>{ L.forEach(x=>x.cur=false); g.cur=true; };
    const mantleHeld=S.pieces.some(p=>p.id==='mantle'&&!p.given);
    if(mantleHeld&&!S.mossJoined) set(by('moss'));
    else if(S.mat.fur>=1&&!by('mantle').done) set(by('mantle'));
    else if(S.mat.fur>=1&&by('mantle').done&&!by('hoodie').done) set(by('hoodie'));
    return L; };
  QUEST.at=(f=>function(){ const c=this.cur(); if(c&&(c.id==='mantle'||c.id==='hoodie')) return BENCH; return f.call(this); })(QUEST.at); }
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
// ---------- title + start
$('start').onclick=()=>{ initAudio(); SFX.good(); $('title').classList.add('off'); document.body.classList.remove('title'); GAME.state='cards';
  cards(['This is <b>Dunmere</b>.<br>The bottom of the hill is called <b>the Low</b>.','Up there, the Lord. Banners, blue fire, a gate nobody opens.<br>Down here, rags.','You sew.<br>And in <b>Blackwood</b>, things with fur nobody has ever worn are waiting.','Make pieces nobody else has. Make people want them.<br>Turn Dunmere into <b>SDF Kingdom</b>.'],()=>{
    GAME.state='play'; cam.yaw=player.h; cam.pos.set(player.pos.x-Math.sin(cam.yaw)*8,player.pos.y+5,player.pos.z-Math.cos(cam.yaw)*8); cam.look.copy(player.pos);
    renderGoals(); renderInv(); renderLife(); setTimeout(()=>say('You',['Two rolls of linen and my two fists. That\'s the whole business.','Blackwood is west. Something in there has the fur I need.']),900); }); };
$('again').onclick=()=>{ $('end').classList.remove('on'); endCine(); };
// far hounds are not drawn at all (each sits in its own wrapper so death fades keep working)
for(const c of CREATURES) if(c.kind==='hound'||c.kind==='beast'){ const w=new THREE.Group(); scene.add(w); w.add(c.g); c.wrap=w; }
// ---------- dynamic resolution : drop pixels when the frame rate falls, give them back when there is room
const DYN={max:Math.min(devicePixelRatio,1.5),pr:Math.min(devicePixelRatio,1),acc:0,n:0,cool:2,ceil:9,ceilT:0};
function setPR(pr){ DYN.pr=pr; renderer.setPixelRatio(pr); composer.setPixelRatio(pr); const sc=innerHeight*pr*.5; for(const p of[GLOWP,SMOKEP]) p.mat.uniforms.scale.value=sc; scene.traverse(o=>{ if(o.isPoints&&o.material.uniforms&&o.material.uniforms.scale) o.material.uniforms.scale.value=sc; }); }
setPR(DYN.pr); addEventListener('resize',()=>setPR(DYN.pr));
function dynRes(raw){ if(GAME.state==='title'&&GAME.t<3) return; DYN.acc+=raw; DYN.n++; DYN.cool-=raw; DYN.ceilT-=raw; if(DYN.ceilT<=0) DYN.ceil=9; if(DYN.acc<1.2) return; const fps=DYN.n/DYN.acc; DYN.acc=0; DYN.n=0; if(DYN.cool>0) return;
  if(fps<47&&DYN.pr>.6){ DYN.ceil=DYN.pr; DYN.ceilT=25; setPR(Math.max(.6,DYN.pr-(fps<35?.25:.12))); DYN.cool=1.5; }
  else if(fps>57.5&&DYN.pr<DYN.max&&DYN.pr+.1<DYN.ceil){ setPR(Math.min(DYN.max,DYN.pr+.1)); DYN.cool=3; } }
// ---------- loop
const clock=new THREE.Clock(); let fpsN=0, fpsT=0, mapT=0;
function loop(){ requestAnimationFrame(loop);
  const raw=Math.min(clock.getDelta(),.05); GAME.t+=raw; let dt=raw; if(HITSTOP>0){ HITSTOP-=raw; dt=raw*.05; }
  if(GAME.state==='play') GAME.playT+=raw;
  const focus=GAME.state==='title'?V3(0,20,20):(player.inCar?CAR.pos:player.pos);
  updatePlayer(dt,GAME.t); updateCar(dt);
  for(const c of CREATURES) c.kind==='hound'?updateHound(c,dt,GAME.t):c.kind==='beast'?updateBeast(c,dt,GAME.t):c.kind==='goblin'?updateGoblin(c,dt,GAME.t):updateRider(c,dt,GAME.t);
  if(GAME.state==='play'&&dt>0) for(const c of CREATURES) if(c.kind==='hound'&&c.state==='wind') c.g.userData.body.position.y-=.18;
  for(const c of CREATURES) if(c.wrap) c.wrap.visible=dxz(c.pos,camera.position)<105;
  for(const v of FOLK) updateFolk(v,dt,GAME.t);
  for(const g of GUARDS) animFolk(g,0,dt,GAME.t);
  if(mossStand>0&&mossStand<1){ mossStand=Math.min(1,mossStand+dt*.45); sitMoss(MOSS_G,1-smooth(mossStand)); }
  MOSS_G.userData.head.rotation.x=Math.sin(GAME.t*.8)*.05; MOSS_G.userData.body.scale.y=1+Math.sin(GAME.t*1.1)*.012;
  updateLoot(dt);
  updateCamera(raw);
  updateTime(raw,focus); MYTH.update(dt,GAME.t,focus,raw); updateLights(raw,focus);
  // little living details
  GRASS_U.value=GAME.t; for(const m of GHOSTS) m.uniforms.t.value=GAME.t;
  if(POLE_FLAG){ const p=POLE_FLAG.geometry.attributes.position, b=POLE_FLAG.userData.base; for(let i=0;i<p.count;i++){ const x=b[i*3]+.8; p.setZ(i,Math.sin(x*2.2-GAME.t*4)*x*.12); } p.needsUpdate=true; }
  SCREEN_MAT.color.setScalar(Math.random()<.04?.2:1.5+Math.random()*.4); for(const s of SCREENS) s.visible=Math.sin(GAME.t*.7+s.userData.ph)>-.85;
  if(GATE_FIELD) GATE_FIELD.material.opacity=.2+Math.sin(GAME.t*2.3)*.06+Math.random()*.03;
  { BLADE_LIGHT.position.set(player.pos.x+Math.sin(player.h)*1.1,player.pos.y+2.7,player.pos.z+Math.cos(player.h)*1.1); BLADE_LIGHT.intensity=(player.inCar?0:(.3+3.2*smooth(S.nightK)))*(1+Math.max(0,player.g.userData.swingT||0)*3); }
  FLIES.update(GAME.t,smooth(S.nightK)); updateEmitters(raw,focus); GLOWP.update(dt); SMOKEP.update(dt);
  // HUD
  tickUI(raw); tickDmg(raw);
  if(GAME.state==='play'){ const L=cam.cine||UI.dlg||UI.sewOpen?[]:interactions(); CUR_I=L[0]||null; const pr=$('prompt');
    if(CUR_I){ pr.innerHTML=`<kbd>${CUR_I.key||'E'}</kbd> ${CUR_I.label}`; pr.classList.add('on'); } else pr.classList.remove('on');
    mapT-=raw; if(mapT<=0){ mapT=.05; drawMinimap(focus,cam.yaw); $('zone').textContent=zoneName(focus); $('tod').textContent=S.nightK>.5?'violet night':'mauve dusk'; } }
  composer.render(); dynRes(raw);
  fpsN++; fpsT+=raw; if(fpsT>=1){ $('fps').textContent=fpsN+' fps · '+DYN.pr.toFixed(2)+'x'; fpsN=0; fpsT=0; }
}
const nMerged=sFlush(); console.log('kingdom ready · merged meshes',nMerged,'· lights',LIGHT_SRC.length,'· solids',SOLIDS.length);
window.__sdf={ev:s=>eval(s)};
loop();

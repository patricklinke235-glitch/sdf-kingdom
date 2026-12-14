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

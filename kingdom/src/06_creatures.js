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

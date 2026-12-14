// ===================== 03 ACTORS : cartoon people + cars
const CAP=(r,l)=>new THREE.CapsuleGeometry(r,l,4,10);
function part(geo,c,x,y,z,p,shadow=true){ const m=new THREE.Mesh(geo,typeof c==='number'?M(c):c); m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=false; p.add(m); return m; }
// o: {skin,shirt,pants,shoes,hair,hairStyle,hat,build,female,gang}
function makePerson(o={}){
  const g=new THREE.Group(); const u=g.userData; u.o=o;
  const bw=o.build==='big'?1.25:o.build==='thin'?.88:1;
  const body=new THREE.Group(); g.add(body); u.body=body;
  // legs (thigh + shin so shorts can show skin)
  const legs=[];
  for(const s of[-1,1]){
    const L=new THREE.Group(); L.position.set(s*.14*bw,.95,0); body.add(L);
    const th=part(CAP(.12*bw,.28),o.pants,0,-.24,0,L); const sh=part(CAP(.11*bw,.3),o.pants,0,-.6,0,L);
    part(new RoundedBoxGeometry(.24*bw,.16,.38,2,.06),o.shoes||0x2d2d2d,0,-.86,.06,L);
    L.userData={th,sh}; legs.push(L);
  }
  const torso=part(CAP(.27,.32),o.shirt,0,1.27,0,body); torso.scale.set(1.12*bw,1,.78*bw); outline(torso,.05);
  const belt=part(new THREE.CylinderGeometry(.27*1.12*bw,.27*1.12*bw,.1,14),o.pants,0,.99,0,body,false); belt.scale.z=.7;
  const arms=[];
  for(const s of[-1,1]){
    const A=new THREE.Group(); A.position.set(s*.38*bw,1.5,0); body.add(A);
    const up=part(CAP(.09*bw,.42),o.shirt,0,-.27,0,A); part(new THREE.SphereGeometry(.1,10,8),o.skin,0,-.6,0,A);
    A.userData={up}; arms.push(A);
  }
  part(new THREE.CylinderGeometry(.1,.11,.14,10),o.skin,0,1.66,0,body,false);
  // head
  const head=new THREE.Group(); head.position.y=1.92; body.add(head); u.head=head;
  const skull=part(new THREE.SphereGeometry(.31,20,16),o.skin,0,0,0,head); skull.scale.set(1,1.08,.98); outline(skull,.045);
  for(const s of[-1,1]){
    part(new THREE.SphereGeometry(.078,12,10),0xffffff,s*.11,.05,.265,head,false);
    part(new THREE.SphereGeometry(.042,10,8),0x1b1424,s*.11,.05,.33,head,false);
    const br=part(new THREE.BoxGeometry(.12,.03,.03),o.hair||0x2a1d14,s*.11,.15,.29,head,false); br.rotation.z=s*(o.gang?-.3:.12);
    part(new THREE.SphereGeometry(.06,8,6),o.skin,s*.31,0,0,head,false); // ears
  }
  part(new THREE.SphereGeometry(.055,10,8),darker(o.skin,.9),0,-.02,.31,head,false);
  const mouth=part(new THREE.BoxGeometry(.13,.025,.02),0x7a2e2e,0,-.13,.29,head,false); u.mouth=mouth;
  const hairG=new THREE.Group(); head.add(hairG); u.hairG=hairG;
  buildHair(hairG,o);
  const hat=new THREE.Group(); head.add(hat); u.hat=hat;
  if(o.hat) buildHat(hat,o.hat,o.hatC);
  const bag=new THREE.Group(); body.add(bag); u.bag=bag;
  if(o.chain) part(new THREE.TorusGeometry(.18,.025,6,16),0xf0c040,0,1.5,.16,body,false).rotation.x=1.2;
  if(o.shades){ for(const s of[-1,1]) part(new THREE.BoxGeometry(.14,.07,.03),0x111111,s*.11,.05,.33,head,false); part(new THREE.BoxGeometry(.3,.02,.02),0x111111,0,.07,.33,head,false); }
  Object.assign(u,{legs,arms,torso,phase:Math.random()*6,punchT:0,base:{shirt:o.shirt,pants:o.pants}});
  return g;
}
function buildHair(h,o){
  h.clear(); const c=o.hair||0x2a1d14, st=o.hairStyle||'short';
  if(st==='bald') return;
  const cap=part(new THREE.SphereGeometry(.325,18,12,0,Math.PI*2,0,Math.PI*.48),c,0,.03,-.01,h); cap.scale.set(1,1.1,1);
  if(st==='long'){ const b=part(new RoundedBoxGeometry(.6,.6,.2,2,.08),c,0,-.18,-.2,h); }
  if(st==='bun') part(new THREE.SphereGeometry(.14,10,8),c,0,.32,-.18,h);
  if(st==='spiky') for(let i=0;i<5;i++){ const k=part(new THREE.ConeGeometry(.08,.22,6),c,-.2+i*.1,.34,-.02,h); k.rotation.z=(i-2)*.25; }
  if(st==='afro'){ const a=part(new THREE.SphereGeometry(.42,14,12),c,0,.12,-.05,h); }
  if(st==='mohawk') for(let i=0;i<5;i++) part(new THREE.BoxGeometry(.06,.18,.12),c,0,.36,-.2+i*.1,h);
}
function buildHat(h,type,col){
  h.clear();
  if(type==='tuque'){ const c=col??0xff1a1a; const b=part(new THREE.CylinderGeometry(.335,.34,.22,22),darker(c,.82),0,.12,0,h); part(new THREE.SphereGeometry(.33,22,14,0,Math.PI*2,0,Math.PI*.5),c,0,.2,0,h).scale.set(1,1.05,1); part(new THREE.SphereGeometry(.09,10,8),darker(c,.9),0,.55,0,h); outline(b,.04); }
  if(type==='balaclava'){ const c=col??0x2b2926; const s=part(new THREE.SphereGeometry(.335,20,14),c,0,0,0,h); s.scale.set(1,1.1,1); const slot=part(new THREE.BoxGeometry(.36,.12,.05),0xf2c6a0,0,.05,.31,h,false); outline(s,.04); }
  if(type==='cap'){ const c=col??0x2d3436; part(new THREE.SphereGeometry(.33,18,10,0,Math.PI*2,0,Math.PI*.45),c,0,.06,0,h); const v=part(new THREE.BoxGeometry(.36,.04,.28),c,0,.1,.3,h); v.rotation.x=.12; }
  if(type==='sunhat'){ const c=col??0xe8d6a8; part(new THREE.CylinderGeometry(.62,.62,.04,20),c,0,.2,0,h); part(new THREE.CylinderGeometry(.3,.33,.28,16),c,0,.34,0,h); }
  if(type==='fedora'){ const c=col??0x6c2bd9; part(new THREE.CylinderGeometry(.5,.5,.04,20),c,0,.22,0,h); part(new THREE.CylinderGeometry(.27,.32,.3,16),c,0,.38,0,h); part(new THREE.CylinderGeometry(.33,.33,.06,16),0x111111,0,.27,0,h); }
}
// show an SDF piece on a person
function wearPiece(g,p){
  const u=g.userData; if(!p) return; const c=FABRICS[p.fab[0]].c;
  if(p.pat==='tuque'||p.pat==='balaclava'){ u.hairG.visible=p.pat!=='balaclava'; buildHat(u.hat,p.pat,c); if(p.pat==='tuque') u.hairG.children.forEach(m=>m.visible=false); }
  if(p.pat==='hoodie'){ u.torso.material=M(c); u.arms.forEach(a=>a.userData.up.material=M(c)); if(!u.hood){ u.hood=part(new THREE.SphereGeometry(.24,12,8,0,Math.PI*2,0,Math.PI*.5),darker(c,.85),0,1.6,-.24,u.body); u.hood.rotation.x=-1.1; } else u.hood.material=M(darker(c,.85)); }
  if(p.pat==='shorts'){ u.legs.forEach(L=>{ L.userData.th.material=M(c); L.userData.sh.material=M(u.o.skin); }); }
  if(p.pat==='tote'){ u.bag.clear(); part(new RoundedBoxGeometry(.42,.5,.12,2,.04),c,.42,1.05,.05,u.bag); const s=part(new THREE.BoxGeometry(.04,.75,.04),darker(c,.8),.3,1.45,.05,u.bag,false); s.rotation.z=.5; }
  if(p.r>=4){ if(!u.aura){ u.aura=new THREE.Mesh(new THREE.TorusGeometry(.5,.035,6,24),MB(RARITY[p.r].hex)); u.aura.rotation.x=Math.PI/2; u.aura.position.y=.08; g.add(u.aura); } }
}
function animPerson(g,speed,dt,t){
  const u=g.userData; u.phase+=dt*(3+speed*1.6);
  const a=Math.sin(u.phase)*Math.min(1,speed/3)*.8;
  u.legs[0].rotation.x=a; u.legs[1].rotation.x=-a;
  u.arms[0].rotation.x=-a*.85; u.arms[1].rotation.x=a*.85;
  u.body.position.y=Math.abs(Math.cos(u.phase))*Math.min(1,speed/3)*.07 + (speed<.1?Math.sin(t*2+u.phase)*.012:0);
  if(u.punchT>0){ u.punchT-=dt; const k=Math.sin((1-u.punchT/.28)*Math.PI); u.arms[1].rotation.x=-1.7*k; u.arms[1].rotation.z=-.2*k; u.body.rotation.y=-.3*k; }
  else { u.arms[1].rotation.z=0; u.body.rotation.y=0; }
}

// ---------- cars
function makeCar(color,type='sedan'){
  const g=new THREE.Group(); const body=new THREE.Group(); g.add(body); g.userData.body=body;
  const van=type==='van', police=type==='police', minoune=type==='minoune';
  const L=van?5:4.4, W=2.05, H=van?1.15:.75;
  const lower=rbox(W,H,L,.28,color,0,.55+H/2,0,body); outline(lower,.025);
  if(van){ const cab=rbox(W-.06,1.15,L*.72,.28,color,0,1.8+.5,-.5,body); outline(cab,.025);
    const ws=rbox(W-.2,.7,.1,.06,MB(0x2a3d5c),0,2.2,L*.5-.95,body); ws.rotation.x=-.25;
    for(const s of[-1,1]) box(.06,.55,2.2,MB(0x2a3d5c),s*(W/2-.02),2.25,-.6,body);
    const sd=sign('SDF',1.6,.7,{bg:'#efe9df',fg:'#2b2926',font:'"Times New Roman",Tinos,serif',stretch:1.5}); for(const s of[-1,1]) place(sd,s*(W/2+.03),1.4,-.6,s*Math.PI/2,body);
  } else {
    const cab=rbox(W-.25,.68,L*.5,.25,color,0,.55+H+.3,-.25,body); outline(cab,.025);
    for(const s of[-1,1]){ box(.06,.42,L*.42,MB(0x2a3d5c),s*(W/2-.12),.55+H+.33,-.25,body); }
    box(W-.5,.42,.06,MB(0x2a3d5c),0,.55+H+.33,L*.25-.02-.25+.02,body).position.z=L*.25-.27;
    box(W-.5,.42,.06,MB(0x2a3d5c),0,.55+H+.33,-L*.25-.25+.02,body);
  }
  // bumpers, lights
  box(W+.05,.22,.25,0xd8d8d8,0,.6,L/2+.02,body); box(W+.05,.22,.25,0xd8d8d8,0,.6,-L/2-.02,body);
  const hl=[]; for(const s of[-1,1]){ hl.push(mk(new THREE.BoxGeometry(.42,.2,.08),LAMP,s*.65,.88,L/2+.02,body)); box(.38,.18,.06,MB(0xd92b2b),s*.65,.9,-L/2-.03,body); }
  const wheels=[];
  for(const sx of[-1,1]) for(const sz of[-1,1]){
    const w=new THREE.Group(); w.position.set(sx*(W/2-.12),.46,sz*(L/2-.85)); body.add(w);
    const t=cyl(.46,.46,.34,0x1d1d1d,0,0,0,w,16); t.rotation.z=Math.PI/2; const hub=cyl(.22,.22,.36,0xc9ced6,0,0,0,w,10); hub.rotation.z=Math.PI/2;
    wheels.push(w);
  }
  if(minoune){ for(let i=0;i<4;i++){ const r=box(RS(.3,.6),RS(.2,.4),.03,0x8a4b22,(rnd()<.5?-1:1)*(W/2+.01),.7+RS(0,.4),RS(-1.6,1.6),body); r.rotation.y=Math.PI/2; } box(.7,.25,.03,MB(0xffe14d),0,.78,-L/2-.17,body); const d=rbox(.2,.5,1,.05,0x7aa0b8,W/2-.05,1.0,.9,body); }
  if(police){ const bar=box(1.2,.16,.36,0x222222,0,.55+H+.72,-.25,body); const r=box(.55,.2,.34,MB(0xff2a2a),-.3,.1,0,bar), b=box(.55,.2,.34,MB(0x2a6bff),.3,.1,0,bar); g.userData.lights=[r,b];
    box(W+.02,.3,L*.5,0x111111,0,.85,0,body); const s=sign('POLICE',1.6,.4,{bg:'#ffffff',fg:'#111111',border:null}); for(const sx of[-1,1]) place(s,sx*(W/2+.04),1.05,0,sx*Math.PI/2,body); }
  Object.assign(g.userData,{wheels,hl,L,W});
  return g;
}

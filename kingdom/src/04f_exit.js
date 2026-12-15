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

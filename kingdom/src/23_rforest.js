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

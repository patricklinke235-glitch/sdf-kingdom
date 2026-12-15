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

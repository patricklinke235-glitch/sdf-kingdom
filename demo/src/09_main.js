// ===================== 09 MAIN : lighting, HUD, keys, title, intro, loop
const GAME={state:'title',busy:false};
const bulb=new THREE.PointLight(0xffd59a,0,26,1.2); bulb.position.set(BX,3.3,BZ); scene.add(bulb);
const headlight=new THREE.SpotLight(0xfff2c0,0,45,.55,.6,1); scene.add(headlight,headlight.target);
function setInside(on){ cam.manualT=0; }
function updateLighting(){
  const hf=GAME.state==='title'?18.7:S.time/60;
  let dl= hf<5?0: hf<7?(hf-5)/2: hf<19?1: hf<21?1-(hf-19)/2: 0;
  const dusk=Math.max(0,1-Math.abs(hf-19.6)/1.6)*.85+Math.max(0,1-Math.abs(hf-6)/1.2)*.5;
  const focus=S.inside?player.pos:player.inCar?player.veh.pos:GAME.state==='title'?V3(30,0,-10):player.pos;
  const a=clamp((hf-6)/14,0,1)*Math.PI; const sx=dl>0?-Math.cos(a)*80:-40, sy=dl>0?Math.max(Math.sin(a),.25)*110:100, sz=dl>0?50:60;
  sun.position.set(focus.x+sx,sy,focus.z+sz); sun.target.position.copy(focus);
  if(S.inside&&GAME.state!=='title'){ scene.background.set(0x15110d); scene.fog.color.set(0x15110d); hemi.intensity=1.05; hemi.color.set(0xfff0d8); hemi.groundColor.set(0x5a4a3a); sun.intensity=.55; sun.color.set(0xffe4c0); bulb.intensity=30; headlight.intensity=0; for(const m of GLOW) m.emissiveIntensity=m.userData.strong?1.2:.5; return; }
  bulb.intensity=0;
  const sky=SKY_NIGHT.clone().lerp(SKY_DAY,dl); sky.lerp(SKY_DUSK,clamp(dusk*(1-dl*.45),0,.75));
  scene.background.copy(sky); scene.fog.color.copy(sky);
  hemi.intensity=.3+dl*.85; hemi.color.setRGB(lerp(.45,1,dl),lerp(.5,.98,dl),lerp(.75,.92,dl)); hemi.groundColor.setRGB(lerp(.12,.42,dl),lerp(.12,.38,dl),lerp(.18,.3,dl));
  sun.intensity=.18+dl*1.95; sun.color.setRGB(lerp(.62,1,dl),lerp(.7,.95,dl)-dusk*.12,lerp(.95,.86,dl)-dusk*.3);
  const nf=1-dl; for(const m of GLOW) m.emissiveIntensity=nf*(m.userData.strong?1.7:1.05);
  if(player.inCar&&nf>.3){ const v=player.veh, fx=Math.sin(v.h), fz=Math.cos(v.h); headlight.position.set(v.pos.x+fx*2.4,1.1,v.pos.z+fz*2.4); headlight.target.position.set(v.pos.x+fx*18,0,v.pos.z+fz*18); headlight.intensity=60*nf; } else headlight.intensity=0;
}

// ---------- markers
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,70,18,1,true),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide})); beam.position.y=35; scene.add(beam);
const bangTex=canvasTex(64,64,(g)=>{ g.fillStyle='#ffd23f'; g.beginPath(); g.arc(32,32,28,0,7); g.fill(); g.lineWidth=5; g.strokeStyle='#1b1424'; g.stroke(); g.fillStyle='#1b1424'; g.font='900 40px "Arial Black",sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('!',32,35); });
const bangs=[0,1,2,3].map(()=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:bangTex,depthTest:false})); s.scale.set(.9,.9,.9); s.visible=false; scene.add(s); return s; });
function updateMarkers(t){
  const g=curGoal>=0&&GOALS[curGoal].at&&GOALS[curGoal].at();
  beam.visible=!!g&&!S.inside&&GAME.state==='play'; if(beam.visible){ beam.position.x=g.x; beam.position.z=g.z; beam.material.opacity=.18+Math.sin(t*3)*.07; }
  const withOrder=peds.filter(n=>n.order&&!n.dead); bangs.forEach((b,i)=>{ const n=withOrder[i]; b.visible=!!n&&!S.inside; if(n){ b.position.set(n.g.position.x,2.45+Math.sin(t*4+i)*.1,n.g.position.z); } });
}

// ---------- HUD
let goalT=0, magnetT=0, saveT=0;
function nearestVehicle(){ let best=null,bd=3.8; for(const v of VEHS()){ const d=dxz(v.pos,player.pos); if(d<bd){ bd=d; best=v; } } return best; }
function updateHUD(dt,t){
  if(GAME.state!=='play'){ return; }
  $('money').textContent=money(S.money); $('money').classList.toggle('flash',moneyFlashT>0); if(moneyFlashT>0) moneyFlashT-=dt;
  $('clock').textContent=`DAY ${S.day} · ${clockStr()}`; $('clock').classList.toggle('night',isNight());
  const st=Math.ceil(S.wanted-.05); $('stars').innerHTML=st>0?'★'.repeat(st)+`<s>${'★'.repeat(5-st)}</s>`:''; $('stars').classList.toggle('on',st>0);
  if(player.hurtT>0) player.hurtT-=dt; else S.hp=Math.min(100,S.hp+dt*7);
  $('hpbar').classList.toggle('on',S.hp<99.5); $('hpbar').firstElementChild.style.width=S.hp+'%';
  if(hintT>0){ hintT-=dt; if(hintT<=0) $('hint').classList.remove('on'); }
  // prompt
  let pr=''; if(!uiOpen()&&!GAME.busy){ if(curAct) pr=`<kbd>E</kbd> ${curAct.label}`; if(!player.inCar&&!S.inside){ const v=nearestVehicle(); if(v) pr+=(pr?' &nbsp; ':'')+`<kbd>F</kbd> ${v.type==='van'?'Drive the van':'Drive'}`; } else if(player.inCar&&Math.abs(player.veh.speed)<2) pr='<kbd>F</kbd> Get out'; }
  setPrompt(pr);
  showTag(!uiOpen()&&!player.inCar&&!S.inside?nearNPC:null,camera);
  // minimap
  DYN_DOTS=[]; for(const n of peds){ if(n.member&&!n.dead&&dxz(n.g.position,player.pos)<90) DYN_DOTS.push({x:n.g.position.x,z:n.g.position.z,c:'#4cd964',r:3}); }
  for(const p of police) if(p.active) DYN_DOTS.push({x:p.pos.x,z:p.pos.z,c:Math.floor(t*6)%2?'#ff2a2a':'#2a6bff',r:4.5});
  for(const v of VEHS()) if(v!==player.veh) DYN_DOTS.push({x:v.pos.x,z:v.pos.z,c:'#4fb3a5',r:3.6});
  if(isNight()&&S.gang.status==='active') for(const g of gang.thugs) if(g.state!=='ko') DYN_DOTS.push({x:g.g.position.x,z:g.g.position.z,c:'#a55cff',r:3});
  DYN_ICONS=peds.filter(n=>n.order&&!n.dead).map(n=>({x:n.g.position.x,z:n.g.position.z,ch:'!',c:'#ffd23f',fg:'#1b1424',edge:!!n.order.accepted}));
  const fv=player.inCar?player.veh:null;
  drawMinimap({x:fv?fv.pos.x:player.pos.x,z:fv?fv.pos.z:player.pos.z,yaw:cam.yaw,k:fv?1.15:1.7,heading:fv?fv.h:player.h});
}

// ---------- keys
function onKey(code){
  if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(_){} }
  if(GAME.state!=='play') { if(UI.card) uiKey(code); return; }
  if(uiKey(code)) return;
  if(GAME.busy) return;
  if(code==='KeyE') interact();
  else if(code==='KeyF'){ if(player.inCar) exitCar(); else if(!S.inside){ const v=nearestVehicle(); if(v) enterCar(v); } }
  else if(code==='Space'){ if(!player.inCar) punch(); }
  else if(code==='Tab'||code==='KeyI') openPhone(0);
  else if(code==='Escape') openPause();
}
function openPause(){ openMenu({build(){ return {title:'PAUSED',text:`SDF · Fixe Beach demo · Day ${S.day}`,items:[
  {label:'Resume',act:closeMenu},
  {label:'Save the game',sub:'The game also saves every morning at 6:00.',act(){ saveGame(); toast('Saved.','good'); closeMenu(); }},
  {label:'Controls',sub:'WASD move · SHIFT run · E interact · F car · SPACE punch / handbrake · TAB phone · drag the mouse to turn the camera',disabled:true},
  {label:'Back to the title screen',sub:'Unsaved progress since the last save is lost.',act(){ location.reload(); }}]}; }}); }

// ---------- title + intro
function ensureAudio(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(_){} } }
document.body.classList.add('title');
$('btnCont').style.display=hasSave()?'':'none';
$('btnNew').onclick=()=>{ ensureAudio(); SFX.blip(); $('title').classList.add('off'); $('namebox').classList.add('on'); setTimeout(()=>$('nameIn').focus(),50); };
$('nameIn').addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Enter') startNew(); });
$('btnGo').onclick=()=>startNew();
async function startNew(){
  S.name=($('nameIn').value.trim()||'Kid').slice(0,16); $('namebox').classList.remove('on'); $('nameIn').blur();
  GAME.state='intro'; S.inside=true; player.pos.set(BX+5.3,0,BZ+1.2); player.h=-Math.PI/2; player.g.position.copy(player.pos); camPos.set(BX+.5,12.5,BZ+12.5); camLook.set(BX,0,BZ);
  for(const G of GARAGE) restockGarage(G);
  await card('Another winter up north.','Another shift at a job you hate.',3400);
  await card('So you packed one bag and drove south.','',2600);
  await card('FIXE BEACH','',2200);
  await card('Your parents\' basement.','Rent free. For now.',2800);
  document.body.classList.remove('title'); $('title').classList.add('gone'); GAME.state='play';
  await say('DAD (upstairs)',`${S.name}! You've got until spring to find a real job. A REAL one.`);
  await say('MOM (upstairs)','And do something about that smell down there. It\'s coming through the vents.');
  await say(S.name,'A real job. Sure. Or I make something of my own. Something people would follow.');
  updateGoals(); saveGame();
}
$('btnCont').onclick=()=>{ ensureAudio(); if(!loadGame()) return; $('title').classList.add('off','gone'); document.body.classList.remove('title'); GAME.state='play';
  player.pos.set(POI.basement.x+1.2,.22,POI.basement.z); player.h=Math.PI/2; cam.yaw=Math.PI/2; camPos.set(player.pos.x-8,6,player.pos.z); camLook.copy(player.pos);
  toast(`Welcome back, ${S.name}. Day ${S.day}.`,'',4000); updateGoals(); };

// ---------- loop
buildStaticMap();
let last=performance.now();
function frame(){
  requestAnimationFrame(frame);
  const now=performance.now(), dt=Math.min(.05,(now-last)/1000), t=now/1000; last=now;
  updateSew(dt);
  const run=GAME.state==='play'&&!uiOpen()&&!GAME.busy;
  if(GAME.state==='title'){ const a=t*.05; camera.position.set(30+Math.cos(a)*95,42,-10+Math.sin(a)*95); camera.lookAt(30,0,-10); updatePeds(dt,t,V3(30,0,-10)); updateTraffic(dt,V3(30,0,-10)); }
  if(run){
    advanceTime(dt*2);
    if(player.inCar) updateVehicle(player.veh,dt,true); else updatePlayerFoot(dt);
    for(const v of VEHS()) if(v!==player.veh&&Math.abs(v.speed)>.05) updateVehicle(v,dt,false);
    const focus=player.inCar?player.veh.pos:player.pos;
    if(!S.inside){ updatePeds(dt,t,focus); updateTraffic(dt,focus); }
    updatePolice(dt,t);
    if(hasPerk('magnet')&&!S.inside){ magnetT-=dt; if(magnetT<=0){ magnetT=1; for(const n of peds) if(!n.member&&!n.hate&&!n.gang&&n.join<90&&dxz(n.g.position,player.pos)<8) n.join+=1; } }
    curAct=findInteract();
    goalT-=dt; if(goalT<=0){ goalT=.5; updateGoals(); }
  } else if(GAME.state==='play'){ curAct=null; }
  if(GAME.state!=='title') updateCamera(dt);
  updateLighting(); updateMarkers(t); updateHUD(dt,t);
  seaTex.offset.x+=dt*.004; seaTex.offset.y+=dt*.002; foam.material.opacity=.55+Math.sin(t*1.4)*.2;
  renderer.render(scene,camera);
}
frame();
window.__sdf={ev:(c)=>eval(c),cam,camera,van:()=>van,S,player,car,peds,gang,police,traffic,GAME,INTER,POI,BPOI,advanceTime,openPhone,becomeMember,addJoin,makePiece,makeFabric,saveGame,loadGame,GOALS,DUMPSTERS,GARAGE,solids};

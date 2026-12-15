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

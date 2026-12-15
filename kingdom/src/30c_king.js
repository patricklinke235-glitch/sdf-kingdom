// ===================== 30c THE KING (8.3, 19.2, 10.10, 10.11) : King Merrick Dunmere V. Phase 1 in the throne room, phase 2 in the deep cellars [DÉCIDÉ].
// Numbers : data/balance.json king. Phase 2 has one more attack for each piece of the Thousand-Hide Cloak he holds (S.st.coat, filled by the Huntsman's clock) :
// a piece whose creature is not in the game yet simply is not there. The Pack Mother is always one of them (8.3).
const KB=BAL.king;
FABRICS.shred=FABRICS.shred||{n:'Shred of the Thousand-Hide Cloak',c:0x5a4a3a,r:5,say:'Warm, heavy, a hundred hides in one. Every beast is still in it.'};
const COAT_COL={packmother:0x2a2232,oldcap:0x8a5aa8,rider:0x2a3a4a,toadmother:0x6a8a3a,walkingtree:0x5a4a2a,frostwyrm:0x9af0ff,windserpent:0x5ad8ff,hollowmoon:0xd0d8ff,peakelder:0xe8f0ff};
function coatPatches(g,y0,y1,w,z,pieces,k=1){ const n=Math.max(1,pieces.length), rows=7, cols=6;
  for(let r=0;r<rows;r++) for(let q=0;q<cols;q++){ const p=pieces[(r*cols+q)%n], col=COAT_COL[p.creature]??0x5a4a3a;
    const m=part(CBOX,MC(new THREE.Color(col).multiplyScalar(.75+((r*7+q*3)%5)*.08).getHex()),(q-(cols-1)/2)*w/cols,y0+(y1-y0)*r/(rows-1),z-Math.abs(q-(cols-1)/2)*.04*k,g);
    m.scale.set(w/cols*1.08,(y1-y0)/(rows-1)*1.1,.06*k); m.rotation.z=((r+q)%3-1)*.06; } }
// ---------- phase 1 : a tall old king in the Thousand-Hide Cloak, seated on his throne under the rose window [DÉCIDÉ]
function makeKingLook(){ const g=makeFolk({skin:0xd8b090,hair:0x9a9a9a,beard:'full',top:'robe',topC:0x2a1a28,bottom:'hose',botC:0x1a1418,feet:'boots',build:'big',age:.6}), u=g.userData;
  g.scale.setScalar(1.22);
  const crown=new THREE.Group(); crown.position.set(0,.17,0); u.head.add(crown); part(G('ccrown',()=>new THREE.CylinderGeometry(.13,.12,.07,10,1,true)),MC(0xd8a83a),0,0,0,crown);
  for(let i=0;i<6;i++){ const a=i/6*6.28; part(G('ccsp',()=>new THREE.ConeGeometry(.025,.08,4)),MC(0xd8a83a),Math.sin(a)*.125,.07,Math.cos(a)*.125,crown); }
  const cloak=new THREE.Group(); cloak.position.set(0,0,-.2); g.add(cloak); coatPatches(cloak,.25,1.55,.9,0,cCoat()); u.cloak=cloak;
  const sw=new THREE.Group(); part(CBOX,MC(0xc8ccd4),0,.6,0,sw).scale.set(.06,1.2,.14); part(CBOX,MC(0xd8a83a),0,0,0,sw).scale.set(.34,.07,.09); sw.rotation.x=Math.PI/2; sw.position.set(0,-.07,.02); u.hands[1].add(sw);
  return g; }
C_BOSS.king=R=>{ const P=KB.phase1, D={...P,name:KB.name}, T=R.throneAt;
  const c=makeBoss('king',D,makeKingLook(),T.x,T.z+.6,{h:0,speed:2.8,lockY:1.8,wake:16,turn:4,yOff:1.8,floorHp:P.stop_at,seated:true});
  c.pre=(c,dt,t)=>{
    if(c.seated){ animHuman(c.g,0,dt,t); c.g.position.y=hAt(c.pos.x,c.pos.z)+c.yOff; c.g.rotation.y=0;
      if(!c.engaged&&!player.dead&&(dxz(c.pos,player.pos)<c.wake||c.lastHurt)){ bossEngage(c); } return true; }
    if(c.rising!=null){ c.rising+=dt; const f=Math.min(1,c.rising/1.1); c.pos.z=lerp(POCKET.z+T.z+.6,POCKET.z+T.z+6,f); c.yOff=1.8*(1-f)+Math.sin(f*Math.PI)*1.2; c.pos.y=hAt(c.pos.x,c.pos.z);
      c.g.position.copy(c.pos); c.g.position.y+=c.yOff; animHuman(c.g,f<1?2:0,dt,t); if(f>=1){ c.rising=null; c.yOff=0; SHAKE=Math.max(SHAKE,.6); burst(c.pos.clone(),0x6a6a80,50,5,.8); } return true; }
    if(c.state==='trans') { animHuman(c.g,0,dt,t); return true; }
    if(c.hp<=P.stop_at&&!c.dead) { kingToPhase2(c); return true; }
    return false; };
  c.onEngage=c=>{ cArenaOn(); say(KB.name.split(' ').slice(0,2).join(' '),['My father carried this kingdom on his back. So did I.','And you come to take it from me... with rags?'],()=>{ c.seated=false; c.rising=0; SFX.growl(); }); };
  // the windows attack : his face appears in the rose window, and lightning falls where it looks (8.3)
  c.onWind=(c,mv)=>{ if(mv.id==='windows'&&R.rose){ R.rose.material=R.roseFace; msg('His face appears in the rose window...',1.4); } if(mv.id==='lash') c.g.userData.cloak.scale.z=4; };
  c.onAct=(c,mv)=>{ if(mv.id==='windows'&&R.rose) setTimeout(()=>{ if(R.rose) R.rose.material=R.roseMat; },600); if(mv.id==='lash') setTimeout(()=>{ c.g.userData.cloak.scale.z=1; },300); };
  return c; };
// the Cloak closes over him : the windows burst, the throne room gives way and he falls into the deep cellars with you [DÉCIDÉ]
function kingToPhase2(c){ c.state='trans'; c.invuln=true; c.hp=KB.phase1.stop_at; clearSigns(c); if(player.lock===c) setLock(null); $('boss').classList.remove('on');
  const R=CIN.room, cl=c.g.userData.cloak; if(cl){ cl.scale.set(1.4,1.2,3); cl.position.z=.1; }
  say(KB.name.split(' ').slice(0,2).join(' '),['(the Cloak closes over him) No... not yet... It is hungry...'],()=>{
    CIN.busy=true; SHAKE=2; SFX.howl(); noiseBurst(2.4,.25,180,0,.3);
    for(const gl of R.glass.concat(R.rose?[R.rose]:[])){ const p=gl.getWorldPosition(V3()); burst(p,[0x3a5ad8,0xd83a3a,0xe8c860][Math.floor(Math.random()*3)],60,9,1.4); gl.visible=false; }
    for(let i=0;i<10;i++) setTimeout(()=>{ SHAKE=1.6; sparks(player.pos.clone().add(V3(cRS(-6,6),cRS(4,10),cRS(-6,6))),20,0x8a8a90,6); noiseBurst(.4,.15,300,0,.5); },i*140);
    msg('The windows burst. The floor gives way...',2.4);
    setTimeout(()=>{ GAME.state='fade'; fade(true); },1500);
    setTimeout(()=>{ for(const gl of R.glass.concat(R.rose?[R.rose]:[])) gl.visible=true; CIN.busy=false; cEnterRoom(CROOM('cellars'),'entry'); cPlace(0,14,Math.PI);
      setTimeout(()=>{ fade(false); GAME.state='play'; msg('The deep cellars. Clothes, threads... and the dead.',3); },400); },2400); }); }

// ---------- phase 2 : the thing under the Cloak (19.2, the creature sheet [DÉCIDÉ]) : more than 12 m, olive, purple veins and pustules, pink sucker tentacles,
// two ringed horns, about twelve bloodshot eyes, a huge grin with two rows of teeth, a long tongue, drool, a brown beard, many small clawed arms, spider legs
function makeKingBeast(){ const g=new THREE.Group(), u={legs:[],tent:[],arms:[],eyes:[]}; g.userData=u;
  const OL=0x7E7F4A, VE=0x7A3D63, TE=0xB86A7C, HO=0x6B5B3A, TO=0xD6C48A, BE=0x5A4030;
  const body=new THREE.Group(); body.position.y=7; g.add(body); u.body=body;
  const skin=new THREE.MeshLambertMaterial({color:OL,map:stoneTex(0x7a7a4a,'kb').map});
  part(G('kbody',()=>new THREE.SphereGeometry(1,20,14)),skin,0,0,0,body).scale.set(4.2,3.4,3.6);
  for(let i=0;i<26;i++){ const a=i*2.39, y=Math.sin(i*1.7)*.8; const p=part(G('kpus',()=>new THREE.SphereGeometry(1,8,6)),MC(VE),Math.sin(a)*4*Math.cos(y*.6),y*3,Math.cos(a)*3.4*Math.cos(y*.6),body); p.scale.setScalar(.18+(i%4)*.09); }   // pustules
  for(let i=0;i<9;i++){ const v=part(G('kvein',()=>new THREE.TorusGeometry(1,.035,4,18,2.2)),MC(VE),0,cRS(-1.6,1.8),0,body); v.scale.set(4.1,3.3,3.5); v.rotation.set(cRS(-.6,.6),i*.7,cRS(-.4,.4)); }   // veins
  // the grin : a dark mouth on the front with two rows of teeth
  const mouth=part(G('kmouth',()=>new THREE.SphereGeometry(1,18,8,0,Math.PI*2,Math.PI*.45,Math.PI*.25)),new THREE.MeshBasicMaterial({color:0x1a0608,side:THREE.DoubleSide}),0,.6,0,body); mouth.scale.set(3.2,2.6,3.2); mouth.position.z=.55; u.mouth=mouth;
  for(let row=0;row<2;row++) for(let i=0;i<18;i++){ const a=(i/17-.5)*2.1, r=3.3, y=row?-.65:-.05; const t=part(G('ktooth',()=>new THREE.ConeGeometry(.16,.55,5)),MC(TO),Math.sin(a)*r,y,Math.cos(a)*r*.92,body); t.rotation.x=row?0:Math.PI; }
  // about twelve bloodshot eyes
  for(let i=0;i<12;i++){ const a=(i%6/5-.5)*1.7, up=i<6?1.6:2.3; const e=new THREE.Group(); e.position.set(Math.sin(a)*3.3*(i<6?1:.85),up,Math.cos(a)*3*(i<6?1:.8)); body.add(e);
    part(G('keye',()=>new THREE.SphereGeometry(.36,10,8)),MC(0xf0e8d8),0,0,0,e); part(G('kiris',()=>new THREE.SphereGeometry(.17,8,6)),new THREE.MeshBasicMaterial({color:0xc01a10}),0,0,.24,e).position.applyEuler(new THREE.Euler(0,0,0)); e.lookAt(e.position.clone().multiplyScalar(2)); u.eyes.push(e); }
  // two ringed horns
  for(const s of[-1,1]){ const h=new THREE.Group(); h.position.set(s*2.2,2.6,.4); body.add(h); for(let k=0;k<7;k++){ const seg=part(G('khorn',()=>new THREE.CylinderGeometry(.42,.5,.7,10)),MC(k%2?HO:new THREE.Color(HO).multiplyScalar(.75).getHex()),s*k*.28,k*.62,-k*k*.05,h); seg.scale.setScalar(1-k*.11); seg.rotation.z=-s*k*.13; } }
  // the brown beard under the mouth
  for(let i=0;i<14;i++){ const a=(i/13-.5)*1.8; const b=part(G('kbeard',()=>new THREE.ConeGeometry(.35,2.2,5)),MC(BE),Math.sin(a)*2.9,-1.8-Math.abs(a)*.2,Math.cos(a)*2.6,body); b.rotation.x=Math.PI+.25; }
  // the long tongue (it reaches out on the pull)
  const tongue=new THREE.Group(); tongue.position.set(0,-.3,3.1); body.add(tongue); const tm=part(CBOX,MC(TE),0,0,.5,tongue); tm.scale.set(.7,.25,1); u.tongue=tongue; tongue.scale.z=1.2;
  // pink sucker tentacles
  for(let i=0;i<6;i++){ const t=new THREE.Group(), a=(i/5-.5)*2.6; t.position.set(Math.sin(a)*3.6,-1.2,Math.cos(a)*2.8); body.add(t); const segs=[];
    let par=t; for(let k=0;k<7;k++){ const sg=new THREE.Group(); sg.position.y=k?-.9:0; par.add(sg); part(G('ktent',()=>new THREE.CylinderGeometry(.22,.3,1,8).translate(0,-.5,0)),MC(TE),0,0,0,sg).scale.setScalar(1-k*.1);
      part(G('ksuck',()=>new THREE.SphereGeometry(.08,6,4)),MC(0xe8a0b0),0,-.5,.22,sg); segs.push(sg); par=sg; } t.rotation.x=.6; t.rotation.y=a; u.tent.push(segs); }
  // many small clawed arms
  for(let i=0;i<8;i++){ const ar=new THREE.Group(), a=(i/7-.5)*2.4+(i%2?.1:-.1); ar.position.set(Math.sin(a)*3.9,-.4-(i%2)*.8,Math.cos(a)*3); body.add(ar);
    part(G('karm',()=>new THREE.CylinderGeometry(.12,.16,1.6,6).translate(0,-.8,0)),MC(OL),0,0,0,ar); for(let k=-1;k<=1;k++){ const cl=part(G('kclaw',()=>new THREE.ConeGeometry(.06,.4,4)),MC(HO),k*.08,-1.7,0,ar); cl.rotation.x=Math.PI; } ar.rotation.set(.9,a,0); u.arms.push(ar); }
  // eight spider legs carry it
  for(let i=0;i<8;i++){ const s=i<4?-1:1, k=i%4, a=s*(.55+k*.55); const L=new THREE.Group(); L.position.set(Math.sin(a)*3.2,6.2,Math.cos(a)*2.6); g.add(L); L.rotation.y=a;
    const up=new THREE.Group(); L.add(up); part(G('kleg1',()=>new THREE.CylinderGeometry(.32,.4,5.2,7).translate(0,2.6,0)),MC(HO),0,0,0,up); up.rotation.x=1.05;
    const lo=new THREE.Group(); lo.position.set(0,5.2,0); up.add(lo); part(G('kleg2',()=>new THREE.CylinderGeometry(.14,.3,8.4,7).translate(0,-4.2,0)),MC(OL),0,0,0,lo); lo.rotation.x=1.15;
    u.legs.push({L,up,lo,ph:k*1.3+(s>0?.6:0)}); }
  // the Cloak, sewn into its back : one band of patches for each piece
  const cl=new THREE.Group(); cl.position.set(0,1.2,-3.3); body.add(cl); coatPatches(cl,-2,2.4,6,0,cCoat(),2); cl.rotation.x=-.25;
  g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); return g; }
function kingBeastAnim(c,dt,t,speed){ const u=c.g.userData; const k=t*(speed>0?3:1.2);
  u.body.position.y=7+Math.sin(t*1.6)*.25; u.body.rotation.z=Math.sin(t*.7)*.04;
  for(const l of u.legs){ l.up.rotation.x=1.05+Math.sin(k+l.ph)*(speed>0?.18:.05); l.lo.rotation.x=1.15-Math.sin(k+l.ph)*(speed>0?.12:.03); }
  u.tent.forEach((segs,i)=>segs.forEach((s,j)=>{ s.rotation.x=Math.sin(t*2+i+j*.6)*.22+(c.mv&&c.mv.id==='tentacles'&&c.state==='act'?-.35:0); s.rotation.z=Math.cos(t*1.7+i*1.3+j*.5)*.15; }));
  u.arms.forEach((a,i)=>a.rotation.z=Math.sin(t*5+i)*.35);
  const blink=Math.sin(t*.9)>.97; u.eyes.forEach((e,i)=>e.scale.y=blink&&i%3===0?.15:1);
  const pull=c.state==='act'&&c.mv&&c.mv.kind==='pull'; u.tongue.scale.z=lerp(u.tongue.scale.z,pull?c.mv.length/1.2:1.2,Math.min(1,dt*(pull?18:6)));
  const open=c.state==='wind'&&c.mv&&(c.mv.id==='mouth'||c.mv.kind==='pull')?1:0; u.mouth.scale.y=lerp(u.mouth.scale.y,2.6+open*1.4,Math.min(1,dt*6));
  if(Math.random()<dt*3){ const p=c.g.localToWorld(V3(cRS(-1.5,1.5),6.2,3.3)); GLOWP.spawn(p.x,p.y,p.z,0,-2.5,0,1.2,.14,new THREE.Color(0xc8d0a0),1,-6,0,.98); }   // drool
}
C_BOSS.king2=R=>{ const P=KB.phase2, pieces=cCoat(), H=P.base_health+P.per_piece*pieces.length;
  const D={...P,name:'The Thousand-Hide Cloak',health:H,moves:P.moves.concat(pieces.map(p=>p.move).filter(Boolean))};
  const c=makeBoss('king2',D,makeKingBeast(),0,-10,{h:0,speed:2.2,rad:3.6,lockY:7,wake:60,turn:2.2,keep:6.5,anim:kingBeastAnim});
  c.pieces=pieces.map(p=>p.piece); c.onEngage=c=>{ cArenaOn(); SFX.howl(); SHAKE=1.5; msg('The Thousand-Hide Cloak · '+pieces.length+' piece'+(pieces.length>1?'s':'')+' sewn in',3); };
  c.deadTick=(c,dt,t)=>{ const k=Math.min(1,c.dT/2.6); c.g.scale.setScalar(Math.max(.02,1-k*.98)); c.g.rotation.y+=dt*k*3; if(Math.random()<dt*30) dissolve(c.pos.clone().add(V3(cRS(-4,4),cRS(1,9),cRS(-4,4))),0x7a3d63,6); if(k>=1) c.g.visible=false; };
  c.onDie=c=>kingWin(c);
  bossEngage(c); return c; };

// ---------- the win (8.3) : the Cloak falls apart and under it there is only an ordinary man, on his knees. The Shred of the Thousand-Hide Cloak (Mythic),
// Master Quill writes the castle in your name, Old Moss has a word, and you walk out : the game goes on, and the castle is yours.
function kingWin(c){ SHAKE=1.2; SFX.howl(); burst(c.pos.clone().add(V3(0,6,0)),0x7a3d63,200,14,2); if(player.lock) setLock(null);
  S.st.kingBeaten=true; S.st.castleOwned=true; S.st.castle.beaten.king=true; if(typeof addXp==='function') addXp(KB.xp);
  setTimeout(()=>{ const m=makeKingLook(), u=m.userData; m.remove(u.cloak); u.head.children.forEach(ch=>{ if(ch.children.length>4) ch.visible=false; });
    m.position.copy(c.pos); m.position.y=hAt(c.pos.x,c.pos.z)-.55; m.rotation.y=Math.atan2(player.pos.x-c.pos.x,player.pos.z-c.pos.z); m.rotation.x=.25; scene.add(m); CIN.kneel=m;
    dropLoot(player.pos.clone(),'shred'); SFX.mythic&&SFX.mythic();
    msg('Under the Cloak there is only an ordinary man, on his knees.',4); },2700);
  setTimeout(()=>say('Master Quill',['Technically, the castle no longer has an owner.','I will write it in your name.'],()=>say('Old Moss',['Hmmm. A little one, in rags.','Not so little anymore.'],()=>{
    toast(5,'The Castle','It is yours now. The Royal Guard is gone.'); setTimeout(()=>{ if(CIN.kneel){ scene.remove(CIN.kneel); CIN.kneel=null; } cLeave(); },1800); })),5600); }

// ---------- the probes (?castle / ?king / ?king2 with &probe) : they log one line per check, prefixed KINGPROBE, and run the fight by hand
async function castleProbeRun(){ const L=(...a)=>console.log('KINGPROBE',...a), wait=ms=>new Promise(r=>setTimeout(r,ms)), sim=n=>{ for(let i=0;i<n;i++){ tick(STEP); while(UI.dlg) nextLine(); } };
  const loss=CQ.get('probe')==='loss'; GAME.hold=true; await wait(50); sim(5);
  L('room',CIN.room&&CIN.room.id,'boss',CIN.boss&&CIN.boss.bk,'hp',CIN.boss&&CIN.boss.hp,'foes',CIN.foes.length,'heroHP',S.hp,'y',player.pos.y.toFixed(1));
  if(CIN.room&&!CIN.boss&&CIN.foes.length){ const f=CIN.foes[0]; f.aggro=true; castleAlarm(f); sim(480); L('guards',cAlive().length,'alarm',CIN.alarm,'heroHP',Math.round(S.hp),'nearest',Math.min(...cAlive().map(c=>dxz(c.pos,player.pos))).toFixed(1)+' m');
    for(const c of CIN.foes) if(!c.dead){ c.hp=0; killCreature(c); } sim(5); L('after wave 1 alive',cAlive().length,'wave',CIN.wave,'door',cLocked(CIN.room)||'open'); }
  const B=CIN.boss; if(!B){ L('done (no boss here)'); GAME.hold=false; return; }
  if(B.bk==='king'){ bossEngage(B); sim(120); L('king risen',!B.seated,'state',B.state,'cap',JSON.stringify(B.cap));
    for(const mv of B.moves){ B.state='chase'; bossStartMove(B,mv); sim(Math.round((mv.wind+ (mv.hide_s||0)+1.6)*60)); L('move',mv.id,'ok state',B.state,'heroHP',Math.round(S.hp)); S.hp=heroMaxHp(); }
    HIT_SW={charged:true}; const d=heroHitDamage(B,false,20); HIT_SW=null; const d2=heroHitDamage(B,true,20); L('huge charged hit ->',d,'(cap',B.cap.charged+') · huge crit ->',d2,'(cap',B.cap.crit+')');
    if(loss){ S.hp=1; player.iframe=false; player.hitTimes=[]; hurtPlayer(9999,B.pos); L('hero died',player.dead); for(let i=0;i<32;i++){ await wait(100); sim(2); } L('respawn room',CIN.room&&CIN.room.id,'cp',S.st.castle.cp,'king hp',CIN.boss&&CIN.boss.hp,'alive',!player.dead); GAME.hold=false; return; }
    B.hp=KB.phase1.stop_at+10; B.hp-=20; sim(2); L('transition',B.state); for(let i=0;i<40&&CIN.room.id!=='cellars';i++){ await wait(100); sim(2); } await wait(450); sim(2); }
  const K=CIN.boss;
  if(K&&K.bk==='king2'){ L('phase2 room',CIN.room.id,'hp',K.hp,'max',K.max,'pieces',K.pieces.join(' | '),'moves',K.moves.map(m=>m.id).join(',')); for(const mv of K.moves){ K.state='chase'; bossStartMove(K,mv); sim(Math.round((mv.wind+2)*60)); L('move',mv.id,'state',K.state,'heroHP',Math.round(S.hp)); S.hp=heroMaxHp(); S.fx={}; }
    K.hp=1; killCreature(K); for(let i=0;i<95&&(CIN.on||GAME.state!=='play');i++){ await wait(100); sim(6); }
    L('win kingBeaten',S.st.kingBeaten,'shred',S.mat.shred||0,'inCastle',CIN.on,'state',GAME.state,'at gate',dxz(player.pos,GATE).toFixed(1)+' m'); }
  else if(B.ck==='boss'&&B.bk!=='king'){ bossEngage(B); sim(30); for(const mv of B.moves){ B.state='chase'; bossStartMove(B,mv); sim(Math.round((mv.wind+2)*60)); L('move',mv.id,'state',B.state,'adds',(CIN.extra||[]).length,'heroHP',Math.round(S.hp)); S.hp=heroMaxHp(); S.fx={}; }
    B.hp=1; killCreature(B); sim(30); L('beaten',S.st.castle.beaten[B.bk],'door',cLocked(CIN.room)||'open'); GAME.hold=false; }
  GAME.hold=false; }
{ const _ts=castleTestStart; castleTestStart=function(){ const was=C_TEST_DONE; if(!was&&CQ.has('allcoat')) /* &allcoat : the king holds all 9 pieces */ S.st.coat=KB.pieces.map(p=>p.creature); _ts(); if(!was&&C_TEST_DONE&&CQ.has('probe')) setTimeout(()=>castleProbeRun().catch(e=>console.log('KINGPROBE ERROR',e&&e.stack||e)),100); }; }

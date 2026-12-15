// ===================== 40c SCENES : the scene system and the 13 story scenes (design document 15.4, lines from 15.5), written in data/scenes.json.
// A scene starts from a named event : storyEvent('packMotherFirstFight'). Any file can send one ; a scene whose place or people are not built
// yet plays with stand-ins (an anchor point, a stand-in actor) and never crashes. Each scene plays once (S.st.scenesSeen) ; ctx.force plays it again.
// Black bars (2.35:1), subtitles at the bottom (white, black outline, the speaker's name in colour), hold Esc 1 s to skip, the player gets
// the control back exactly where the scene ends. Test one scene : open the game with ?scene=6 (or ?scene=5&v=buy, ?scene=12.5).
// For other steps :
//   storyEvent(name, ctx)       ctx : {creature, at:{p:Vector3,h}, variant:'beat'|'buy'|'assimilate', force:true}
//   storyOn(name, fn)           runs fn(ctx) when that event happens (also 'sceneEnd:<key>', 'raidChoice', 'kingFightStart')
//   storyAnchor(name, {p,h})    puts a scene somewhere else (the real temple of step 7, the real throne room of step 9, the undercroft of step 6)
//   STORY.crowdMakers.dwarves = ()=>group   adds a group to the crowd of scene 13 (one per faction, 15.4 #13)
const SCENES=await loadData('scenes');
const STORY={sc:null,lineOn:false,storm:false,dark:false,anchors:{},listeners:{},queue:[],log:[],crowdMakers:{},choice:null};
function storyOn(name,fn){ (STORY.listeners[name]=STORY.listeners[name]||[]).push(fn); }
function storyAnchor(name,a){ STORY.anchors[name]=a; }
function storyEmit(name,ctx){ for(const fn of STORY.listeners[name]||[]){ try{ fn(ctx); }catch(e){ console.warn('SDF story listener',name,e); } } }
function storySeen(){ if(!S.st.scenesSeen) S.st.scenesSeen={}; return S.st.scenesSeen; }
function sceneByN(n){ return SCENES.scenes.find(s=>String(s.n)===String(n)||s.key===n); }
function storyEvent(name,ctx={}){ STORY.log.push({t:+GAME.t.toFixed(1),ev:name}); storyEmit(name,ctx);
  const sc=SCENES.scenes.find(s=>s.trigger===name); if(!sc) return false; if(storySeen()[sc.key]&&!ctx.force) return false;
  if(STORY.sc||SC.on){ if(!STORY.queue.some(q=>q.sc===sc)) STORY.queue.push({sc,ctx}); return true; }
  playScene(sc,ctx); return true; }

// ---------- where things are : an anchor is a point and a heading. Offsets in the data are [right, up, forward] around it
function anc(p,h=0){ return {p:p.clone?p.clone():V3(p.x,p.y??hAt(p.x,p.z),p.z),h}; }
function anchorOf(name,ctx={}){ if(ctx.at&&name===STORY.sc?.anchor) return ctx.at; const o=STORY.anchors[name]; if(o) return typeof o==='function'?o():o;
  const g=(x,z)=>V3(x,hAt(x,z),z), face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  switch(name){
    case 'hero': return anc(player.pos,player.h);
    case 'market': { const p=DUNMERE.pos.pitch||g(LOWMKT.x,LOWMKT.z); return anc(p,face(p,g(LOWMKT.x,LOWMKT.z))+Math.PI); }
    case 'moss': return anc(MOSS_G.position,MOSS_G.rotation.y);
    case 'landOffice': { const p=DUNMERE.pos.landCounter||g(LANDOFFICE.x,LANDOFFICE.z), q=DUNMERE.npcs.quill; return anc(p,q?face(p,q.g.position):0); }
    case 'thornhollow': return anc(g(THORNHOLLOW.x,THORNHOLLOW.z),THORNHOLLOW.ry);
    case 'gcamp': return anc(g(GCAMP.x,GCAMP.z),0);
    case 'packMother': { const c=ctx.creature||CREATURES.find(c=>c.mother&&!c.dead), p=c?c.pos.clone():g(HOUND_HOMES[4][0],HOUND_HOMES[4][1]); return anc(p,face(player.pos,p)); }
    case 'temple': { const t=anchorOf('thornhollow'); return anc(sLocal(t,[0,0,11]),t.h+Math.PI); }
    case 'square': return anc(POLE||g(0,0),0);
    case 'undercroft': return anc(DUNMERE.pos.sewer||g(SEWER.x,SEWER.z),0);
    case 'peak': { const p=g(PEAK.x,PEAK.z); return anc(p,face(p,V3(0,0,0))); }
    case 'castle': return anc(V3(CASTLE.x,hAt(CASTLE.x,CASTLE.z),CASTLE.z),0);
    case 'throne': { const p=g(CASTLE.x,CASTLE.z+CASTLE.d/2+14); return anc(p,face(p,V3(CASTLE.x,0,CASTLE.z))); }
    case 'castleRoad': { const p=g(2,-102); return anc(p,face(p,V3(CASTLE.x,0,CASTLE.z))); }
    case 'kingFlag': return anc(KING_FLAG.f.position,0);
    case 'townSign': return anc(TOWN_SIGN.position,TOWN_SIGN.rotation.y);
    case 'caveMouth': return anc(caveAt(0,-3),CAVE.ry);
    case 'cave': return anc(caveAt(0,-1,2),CAVE.ry);
    case 'town': return anc(V3(0,8,40),0);
  } return anc(player.pos,player.h); }
function sLocal(a,o){ const c=Math.cos(a.h), s=Math.sin(a.h), x=o[0]||0, y=o[1]||0, z=o[2]||0; return V3(a.p.x+x*c+z*s,a.p.y+y,a.p.z-x*s+z*c); }
// a camera spot : never under the ground, never inside a wall (then it tries the mirrored side, then higher)
function camSpot(a,o,look){   // the asked spot if the camera is free there and sees the target, else a mirrored, closer or higher one
  const free=q=>q.y>hAt(q.x,q.z)+.5&&![[0,0,0],[1,1,0],[-1,1,0],[0,1,1],[0,1,-1],[0,1.5,0]].some(d=>insideSolid(q.x+d[0],q.y+d[1],q.z+d[2]));   // roofs overhang their walls
  const sees=q=>{ if(!look) return true; const dx=look.x-q.x, dy=look.y-q.y, dz=look.z-q.z, L=Math.hypot(dx,dy,dz); for(let t=.6;t<L-1.2;t+=.6){ const x=q.x+dx*t/L, y=q.y+dy*t/L, z=q.z+dz*t/L; if(insideSolid(x,y,z)||y<hAt(x,z)+.15) return false; } return true; };
  const cands=[]; for(const k of [1,.75,.55,.38]) for(const up of [0,3,6]) for(const side of [1,-1]) cands.push(sLocal(a,[(o[0]||0)*k*side,(o[1]||0)+up,(o[2]||0)*k]));
  for(const q of cands) if(free(q)&&sees(q)) return q;
  for(const q of cands) if(free(q)) return q;
  const p=cands[0]; p.y=Math.max(p.y,hAt(p.x,p.z)+.8); for(let i=0;i<6&&!free(p);i++) p.y+=1.5; return p; }

// ---------- the people of the scenes (stand-ins until the real ones exist)
function storyLook(name){ const L=(cls,o)=>Object.assign(folkLook(cls),o);
  switch(name){
    case 'tobin': return L('poor',{female:false,beard:'stubble',topC:0x6e6a66,hat:'tuque',hatC:0x6e6a66});
    case 'passerMan': return L('mid',{female:false}); case 'passerWoman': return L('mid',{female:true,hairStyle:'bun'}); case 'passerOld': return L('poor',{female:false,age:2});
    case 'passerTuque': return L('poor',{female:false,hat:'tuque',hatC:0x1e1c1a});
    case 'member': return L('poor',{hat:'tuque',hatC:0x1e1c1a,topC:pickS([0x2a2622,0x3a3430,0x1e1c1a])});
    case 'crier': return L('rich',{female:false,beard:'full',topC:0x5a5a60,cloak:0x6a6a70,hat:'coif',hatC:0x8e8c8a});
    case 'guard': return L('mid',{female:false,topC:0x4a4a50,hat:'helm',hatC:0x6a6c70,cloak:0x5a5a5e});
    case 'berry': return L('mid',{female:true,hairStyle:'braid',topC:0x4a4a50,hat:'helm',hatC:0x8a8c90,cloak:0x7a2a2a,cloakTorn:false});
    case 'veneur': return L('poor',{female:false,beard:'full',build:'big',topC:0x4a3a2a,cloak:0x5a4a38,hat:'hood',hatC:0x3a2e22,scar:1});
    case 'kester': return L('poor',{female:false,beard:null,build:'thin',topC:0x2a2a30,hat:'hood',hatC:0x2a2a30});
    case 'jory': return L('poor',{female:false,beard:'stubble',build:'thin',topC:0x3a3028,cloak:0x2a2420});
    case 'sharter': return L('poor',{hat:'hood',hatC:0x22201e,topC:0x2a2622});
    case 'king': return L('rich',{female:false,beard:'long',age:2,build:'big',topC:0x2a1e24,cloak:0x3a2e2a,cloakTorn:true,hat:'dhelm',hatC:0xa08030});
    case 'fallenKing': return L('poor',{female:false,beard:'long',age:2,build:'thin',topC:0x6a6a66,cloak:null,hat:null});
  } return L('mid',{}); }
function storyActor(c,a){ let g=null;
  if(c.look==='goblin'||c.look==='pocketKing'){ try{ g=makeGoblin(c.look==='pocketKing'?'boss':'thief'); }catch(e){ g=null; } if(g) scene.add(g); }
  if(!g){ g=makeFolk(storyLook(c.look)); if(c.look==='goblin') g.scale.setScalar(.62); scene.add(g); compactRig(g); }
  g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
  const p=sLocal(a,[c.at[0],0,c.at[1]]); p.y=hAt(p.x,p.z); if(STORY.anchors[STORY.sc?.anchor]&&a.p.y>hAt(a.p.x,a.p.z)+1) p.y=a.p.y;   // indoors (a given anchor above the ground) : stand on its floor
  g.position.copy(p); const A={id:c.id,g,c,pos:p,speed:0,move:null,seat:c.seated?-.55:0,kneel:!!c.kneel,breath:false,grow:null,fall:null};
  if(A.seat) g.position.y+=A.seat; if(c.hidden) g.visible=false;
  if(c.candle){ const l=new THREE.PointLight(0xffa040,5,9,2); l.position.set(0,1.6,.4); g.add(l); }
  return A; }
function actorFace(A,sc){ const f=A.c.face, a=sc.a; let h=a.h;
  if(f==='hero') h=Math.atan2(player.pos.x-A.g.position.x,player.pos.z-A.g.position.z); else if(f==='anchor') h=Math.atan2(a.p.x-A.g.position.x,a.p.z-A.g.position.z);
  else if(f==='anchorBack'||f==='back') h=a.h+Math.PI; else if(f&&sc.cast[f]){ const o=sc.cast[f].g.position; h=Math.atan2(o.x-A.g.position.x,o.z-A.g.position.z); }
  A.g.rotation.y=h; }

// ---------- the overlay : subtitles, the hold-to-skip bar, the raid choice, the map
{ const st=document.createElement('style'); st.textContent=
  '#stsub{position:fixed;left:50%;bottom:calc(11vh + 18px);transform:translateX(-50%);width:min(980px,88vw);text-align:center;font:400 23px Spectral,serif;line-height:1.4;color:#fff;z-index:16;pointer-events:none;opacity:0;transition:opacity .35s;text-shadow:-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000,0 0 8px #000}#stsub.on{opacity:1}#stsub b{font:700 15px Cinzel,serif;letter-spacing:.22em;display:block;margin-bottom:2px}#stsub i{color:rgba(255,255,255,.88)}'+
  '#stskip{position:fixed;right:24px;bottom:calc(11vh - 30px);font:13px Cinzel,serif;letter-spacing:.2em;color:rgba(239,233,223,.55);z-index:16;display:none;pointer-events:none}#stskip i{display:block;height:2px;margin-top:5px;background:#efe9df;width:0}'+
  '#stchoice{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);width:min(620px,90vw);padding:18px 22px;z-index:17;display:none}#stchoice.on{display:block}#stchoice h3{margin:0 0 4px;font:900 16px Cinzel,serif;letter-spacing:.3em;color:var(--gold)}#stchoice .tm{height:3px;background:rgba(216,180,106,.25);margin:6px 0 12px}#stchoice .tm i{display:block;height:100%;background:var(--gold);width:100%}'+
  '#stchoice .o{padding:9px 12px;margin:6px 0;border:1px solid var(--line);background:rgba(0,0,0,.35);cursor:pointer;pointer-events:auto}#stchoice .o:hover{background:rgba(90,50,140,.4)}#stchoice .o b{font:700 15px Cinzel,serif;letter-spacing:.08em}#stchoice .o small{display:block;font-style:italic;color:rgba(239,233,223,.7)}'+
  '#stmap{position:fixed;inset:0;z-index:15;display:none;align-items:center;justify-content:center;background:#000}#stmap.on{display:flex}#stmap canvas{max-width:70vw;max-height:70vh;filter:saturate(.6)}'+
  '#cash.glow{text-shadow:0 0 14px #ffd36a,0 0 28px #ffb030;transform:scale(1.5);transition:transform .25s,text-shadow .25s;display:inline-block}';
  document.head.appendChild(st);
  for(const id of['stsub','stskip','stmap']){ const e=document.createElement('div'); e.id=id; document.body.appendChild(e); }
  const c=document.createElement('div'); c.id='stchoice'; c.className='panel'; document.body.appendChild(c);
  $('stskip').innerHTML='HOLD ESC · SKIP<i></i>'; }
const SPEAKER_C={'Old Moss':'#a8ff9a','Tobin':'#ffcf7a','Master Quill':'#d8b46a','Aldric Thorne':'#ff7a5a','Captain Berry':'#7ab8ff','Kester':'#c0a0ff','Jory Slate':'#9aff5a','The Pocket King':'#9aff5a','A goblin':'#9aff5a','King Merrick Dunmere V':'#ff4a5a',"The King's crier":'#cfcfd8'};
const SPEAKER_V={'Old Moss':'deep','Master Quill':'old','Captain Berry':'woman','A passer-by':'man','The passer-by':'man','The Pocket King':'goblin','A goblin':'goblin',"The King's crier":'crier','King Merrick Dunmere V':'deep','A guard':'man'};
function stLine(who,text){ const e=$('stsub'); if(!text){ e.classList.remove('on'); STORY.lineOn=false; return; }
  e.innerHTML=who?`<b style="color:${SPEAKER_C[who]||'#ffcf7a'}">${who.toUpperCase()}</b>${text}`:`<i>${text}</i>`; e.classList.add('on'); STORY.lineOn=true;
  if(who) SFX.hm(SPEAKER_V[who]||(/woman|she/i.test(who)?'woman':'man')); }

// ---------- playing a scene
function playScene(sc,ctx={}){ if(typeof sc!=='object') sc=sceneByN(sc); if(!sc) return;
  if(sc.impl==='scene1'){ storySeen()[sc.key]=true; if(typeof scene1==='function') scene1(); return; }
  const shots=sc.variants&&ctx.variant&&sc.variants[ctx.variant]?[...sc.variants[ctx.variant],...sc.shots]:sc.variants?[...(sc.variants.beat||[]),...sc.shots]:sc.shots;
  const R0={sc,ctx,anchor:sc.anchor,shots,i:-1,t:0,shotT:0,esc:0,cast:{},objs:[],fired:new Set(),lines:[],wait:false,night0:S.nightTarget,auto0:S.autoNight,fog0:null};
  STORY.sc=R0; R0.a=anchorOf(sc.anchor,ctx); storySeen()[sc.key]=true;
  closeSew(); if(UI.dlg){ UI.dlg=null; $('dlg').classList.remove('on'); }
  document.body.classList.add('cine'); $('stskip').style.display='block'; fade(true); R0.fadeOff=.7;
  if(sc.night){ S.nightTarget=1; S.nightK=1; S.autoNight=false; }
  if(sc.hero){ const p=sLocal(R0.a,[sc.hero[0],0,sc.hero[2]]); p.y=hAt(p.x,p.z); if(STORY.anchors[sc.anchor]&&R0.a.p.y>p.y+1) p.y=R0.a.p.y;
    player.pos.copy(p); player.prev&&player.prev.copy(p); const d=dxz(p,R0.a.p); player.h=d>.5?Math.atan2(R0.a.p.x-p.x,R0.a.p.z-p.z):R0.a.h; }
  for(const c of sc.cast||[]) R0.cast[c.id]=storyActor(c,R0.a); for(const A of Object.values(R0.cast)) actorFace(A,R0);
  MUSIC.cue=sc.music||null; storyEmit('sceneStart:'+sc.key,ctx); nextShot(); }
function nextShot(){ const R0=STORY.sc; R0.i++; R0.shotT=0; R0.fired.clear(); if(R0.i>=R0.shots.length){ finishScene(false); return; }
  const sh=R0.shots[R0.i]; const a=sh.at?anchorOf(sh.at,R0.ctx):R0.a; R0.sa=a;
  if(sh.cast) for(const c of sh.cast){ const A=storyActor(c,a); R0.cast[c.id]=A; actorFace(A,R0); }
  if(sh.cut&&R0.i>0){ fade(true); R0.fadeOff=.45; }
  if(sh.music) MUSIC.cue=sh.music;
  const lookP=(spec,up)=>typeof spec==='string'?sLocal(anchorOf(spec),[0,up||(spec==='castle'?30:spec==='cave'?1:0),0]):sLocal(a,spec||[0,1.5,0]);
  const l0=sh.lookAt?lookP(sh.lookAt,sh.lookUp):lookP(sh.look), l1=sh.lookTo?lookP(sh.lookTo):l0.clone(), p0=camSpot(a,sh.cam,l0), p1=sh.to?camSpot(a,sh.to,l1):p0.clone();
  cine(p1,l1,sh.dur,p0,l0); camera.position.copy(p0); camera.lookAt(l0);
  R0.lines=(sh.lines||[]).map((L,i,arr)=>({who:L[0],text:L[1],at:L[2]??(.4+i*SCENES.line_default_s),shown:false}));
  stLine(null); }
function finishScene(skip){ const R0=STORY.sc; if(!R0) return; const sc=R0.sc;
  if(skip){ for(const sh of R0.shots) for(const d of sh.do||[]){ const A=typeof d==='string'?{a:d}:d; if(PERSIST.has(A.a)) storyAct(A,true); } if(sc.choice&&!R0.choiceDone) raidResolve(sc.choice.default,true); }
  if(STORY.choice){ $('stchoice').classList.remove('on'); STORY.choice=null; }
  for(const A of Object.values(R0.cast)){ scene.remove(A.g); } for(const o of R0.objs){ if(o.parent) o.parent.remove(o); }
  $('stmap').classList.remove('on'); stLine(null); $('stskip').style.display='none'; STORY.dark=false; if(STORY.storm) stormOff();
  if(sc.night&&!sc.keepNight){ S.nightTarget=R0.night0; }
  MUSIC.cue=null; STORY.sc=null; endCine(); fade(false);
  cam.yaw=player.h; cam.pos.set(player.pos.x-Math.sin(cam.yaw)*6,player.pos.y+3,player.pos.z-Math.cos(cam.yaw)*6); cam.look.copy(player.pos);
  renderGoals(); renderInv(); renderLife(); renderMoney();
  storyEmit('sceneEnd:'+sc.key,R0.ctx);
  if(sc.key==='throne') storyEvent('kingFightStart',R0.ctx);
  if(sc.credits&&typeof rollCredits==='function') rollCredits(true);
  const q=STORY.queue.shift(); if(q) setTimeout(()=>{ if(!STORY.sc) playScene(q.sc,q.ctx); },1200); }
// the scene clock runs on game time (one tick = one step), so __sdf.sim(n) plays scenes too
function storyTick(dt){ const R0=STORY.sc; if(!R0) return;
  if(R0.fadeOff!=null){ R0.fadeOff-=dt; if(R0.fadeOff<=0){ R0.fadeOff=null; fade(false); } }
  R0.esc=K('Escape')?R0.esc+dt:0; $('stskip').lastChild.style.width=Math.min(100,R0.esc/SCENES.skip_hold_s*100)+'%'; if(R0.esc>=SCENES.skip_hold_s){ finishScene(true); return; }
  for(const A of Object.values(R0.cast)) actorTick(A,dt);
  if(STORY.dark){ hemi.intensity*=.35; moon.intensity*=.3; }
  if(STORY.storm) stormTick(dt);
  if(R0.wait){ if(STORY.choice) choiceTick(dt); return; }
  R0.t+=dt; R0.shotT+=dt; const sh=R0.shots[R0.i]; if(!sh) return;
  (sh.do||[]).forEach((d,k)=>{ const A=typeof d==='string'?{a:d}:d; if(!R0.fired.has(k)&&R0.shotT>=(A.at||0)){ R0.fired.add(k); storyAct(A,false); } });
  for(const L of R0.lines) if(!L.shown&&R0.shotT>=L.at){ L.shown=true; stLine(L.who,L.text); }
  if(R0.shotT>=sh.dur&&!R0.wait) nextShot(); }
function actorTick(A,dt){ const g=A.g;
  if(A.move){ const M=A.move; M.t+=dt; const k=smooth(M.t/M.dur); const x=lerp(M.a.x,M.b.x,k), z=lerp(M.a.z,M.b.z,k); A.speed=M.t<M.dur?dxz(M.a,M.b)/M.dur:0;
    if(A.speed>0) g.rotation.y=Math.atan2(M.b.x-M.a.x,M.b.z-M.a.z); g.position.set(x,hAt(x,z)+(A.seat||0),z); if(M.t>=M.dur) A.move=null; } else A.speed=0;
  if(A.seatUp!=null){ A.seatUp+=dt*1.4; const k=smooth(A.seatUp); g.position.y=hAt(g.position.x,g.position.z)+A.seat*(1-k); if(k>=1){ A.seat=0; A.seatUp=null; } }
  if(A.fall){ A.fall.t+=dt; g.rotation.x=-1.45*smooth(A.fall.t/.7); }
  if(A.grow){ A.grow.t+=dt; g.scale.setScalar(1+1.6*smooth(A.grow.t/6)); }
  if(A.kneel) g.position.y=hAt(g.position.x,g.position.z)-.5;
  if(A.breath){ const u=g.userData, s=1+Math.sin(GAME.t*2.6)*.05; if(u.cloak) u.cloak.scale.set(s,1+Math.sin(GAME.t*2.6+1)*.08,s); else if(u.body) u.body.scale.set(s,1,s); }
  if(g.userData&&(g.userData.hum||g.userData.body)) try{ animFolk(g,A.speed,dt,GAME.t); }catch(e){} }

// ---------- the actions of the shots
const PERSIST=new Set(['flagUp','signKingdom','caveBanner','scrap','stormClear']);
function sAdd(o){ scene.add(o); STORY.sc.objs.push(o); return o; }
function storyAct(A,instant){ const R0=STORY.sc, a=(R0&&R0.sa)||(R0&&R0.a), act=R0?R0.cast[A.id]:null;
  try{ switch(A.a){
    case 'walk': if(act){ const b=sLocal(a,[A.to[0],0,A.to[1]]); act.move={a:act.g.position.clone(),b,t:0,dur:A.dur||2}; } break;
    case 'show': if(act) act.g.visible=true; break;
    case 'hide': if(act) act.g.visible=false; break;
    case 'coins': SFX.coins(7); break;
    case 'cashGlow': { const e=$('cash'); if(e){ e.classList.add('glow'); setTimeout(()=>e.classList.remove('glow'),2600); } document.body.classList.remove('cine'); setTimeout(()=>{ if(STORY.sc) document.body.classList.add('cine'); },2600); renderMoney(); } break;
    case 'mossGlow': { const p=MOSS_G.position; burst(p.clone().add(V3(0,3.4,0)),0x9aff6a,140,6,2.4); const l=sAdd(new THREE.PointLight(0x9aff6a,30,22,2)); l.position.set(p.x,p.y+4,p.z); SFX.mythic(); } break;
    case 'bills': { const m=sAdd(new THREE.Mesh(new THREE.BoxGeometry(.26,.08,.14),new THREE.MeshLambertMaterial({color:0x7a8a6a}))); m.position.copy(sLocal(a,[0,1.02,.1])); SFX.coins(2); } break;
    case 'stone': { const m=sAdd(new THREE.Mesh(new THREE.CylinderGeometry(.9,.95,.08,20),new THREE.MeshLambertMaterial({color:0x2a3440,emissive:new THREE.Color(0x3ab8ff),emissiveIntensity:0}))); m.position.copy(sLocal(a,[0,.05,0])); m.position.y=hAt(m.position.x,m.position.z)+.05; R0.stone=m;
      const l=sAdd(new THREE.PointLight(0x5ad8ff,0,10,2)); l.position.copy(m.position).add(V3(0,1,0)); R0.stoneL=l; SFX.teleport(); } break;
    case 'mapDot': showStoryMap(THORNHOLLOW); break;
    case 'tuques': for(const A2 of Object.values(R0.cast)) if(A2.c.look==='goblin'){ const u=A2.g.userData; if(u.hat){ try{ buildHat(u.hat,'tuque',0x1e1c1a,null,u); u.hat.scale.setScalar(1.35); }catch(e){} } } SFX.chuckle('goblin'); break;
    case 'fall': if(act){ act.fall={t:0}; SFX.punch(); setTimeout(()=>SFX.impact('stone',0),500); } break;
    case 'arrow': storyArrow(act); break;
    case 'skin': SFX.impact('flesh',1); if(R0.target){ R0.target.visible=false; } { const aa=R0.cast.aldric; if(aa){ const h=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.9,8),MC(0x3a2e40)); h.rotation.z=Math.PI/2; h.position.set(0,1.5,-.25); aa.g.add(h); } } break;
    case 'candles': for(let i=0;i<6;i++){ const p=sLocal(a,[RS(-3,3),0,RS(-2,3)]); p.y=hAt(p.x,p.z)+.9; const c=sAdd(new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.18,6),new THREE.MeshBasicMaterial({color:0xffd080}))); c.position.copy(p); if(i<3){ const l=sAdd(new THREE.PointLight(0xffa040,4,8,2)); l.position.copy(p).add(V3(0,.3,0)); } } break;
    case 'crier': SFX.crier(); break;
    case 'dark': STORY.dark=true; break;
    case 'knock': SFX.door(); SFX.click(); break;
    case 'murmur': SFX.murmur(5); break;
    case 'posters': SFX.stamp(); setTimeout(()=>SFX.stamp(),700); break;
    case 'hatOff': if(act&&act.g.userData.hat) act.g.userData.hat.visible=false; SFX.bagClose(); break;
    case 'hatOn': if(act&&act.g.userData.hat) act.g.userData.hat.visible=true; SFX.bagOpen(); break;
    case 'drones': for(let i=0;i<3;i++){ const d=sAdd(new THREE.Group()); const b=new THREE.Mesh(new THREE.BoxGeometry(.5,.12,.5),MC(0x2a2a2e)); d.add(b); const l=new THREE.Mesh(new THREE.SphereGeometry(.06,6,4),new THREE.MeshBasicMaterial({color:0xff2a2a})); l.position.y=-.08; d.add(l);
        const from=sLocal(a,[(i-1)*4,4,-6]), to=sLocal(a,[(i-1)*1.8,2.6+i*.3,0]); d.position.copy(from); d.userData.fly={from,to,t:0}; R0.drones=(R0.drones||[]).concat(d); } SFX.drone(4); break;
    case 'door': SFX.door(); grade.uniforms.flash.value=.25; setTimeout(()=>grade.uniforms.flash.value=0,90); break;
    case 'choice': raidChoice(); break;
    case 'storm': stormOn(); break;
    case 'stormClear': stormOff(); grade.uniforms.flash.value=.5; setTimeout(()=>grade.uniforms.flash.value=0,160); S.st.peakClear=true; break;
    case 'rise': if(act){ act.seatUp=0; } SFX.growl(); break;
    case 'cloakBreath': if(act) act.breath=true; SFX.beastCry(); break;
    case 'glass': SFX.glassBreak(); burst(sLocal(a,[RS(-4,4),7,RS(2,6)]),pickS([0xff4a4a,0x5ad8ff,0xffcf5a,0xa55cff]),90,8,1.6); grade.uniforms.flash.value=.35; setTimeout(()=>grade.uniforms.flash.value=0,120); break;
    case 'grow': if(act) act.grow={t:0}; SFX.beastCry(); break;
    case 'collapse': SFX.rumble(4); R0.shake=3; setTimeout(()=>{ if(STORY.sc) fade(true); },2600); break;
    case 'scrap': FABRICS.cloakscrap=FABRICS.cloakscrap||{n:'Scrap of the Cloak',c:0x3a2a22,r:4,say:'All that is left of the Thousand-Hide Cloak.'}; S.mat.cloakscrap=(S.mat.cloakscrap||0)+1; S.st.cloakScrap=true; if(!instant){ toast(4,'Scrap of the Thousand-Hide Cloak','It still feels warm.'); SFX.mythic(); } renderInv(); break;
    case 'voice': SFX.hm(SPEAKER_V[A.who]||'man'); break;
    case 'crowd': storyCrowd(); break;
    case 'flagDown': R0.flag={dir:-1,t:0,y0:KING_FLAG.f.position.y}; SFX.engine(); break;
    case 'flagUp': kingdomFlag(); if(!instant){ R0.flag={dir:1,t:0,y0:KING_FLAG.f.position.y}; SFX.fanfare(); } break;
    case 'fireworks': { let n=0; const C=V3(CASTLE.x,40,CASTLE.z); const iv=setInterval(()=>{ if(!STORY.sc||++n>28){ clearInterval(iv); return; } burst(V3(C.x+RS(-40,40),C.y+RS(10,40),C.z+RS(-30,30)),pickS([0xff4a4a,0xffcf5a,0x5ad8ff,0xa55cff,0xefe9df,0x4fff8a]),200,RS(9,14),2.2); SFX.firework(); },420); } break;
    case 'signKingdom': kingdomSign(); if(!instant){ SFX.stamp(); burst(TOWN_SIGN.position.clone(),0xefe9df,80,4,1.2); } break;
    case 'caveBanner': caveBanner(); break;
  } }catch(e){ console.warn('SDF scene action',A.a,e); } }
function storyArrow(from){ const R0=STORY.sc, tgt=R0.ctx.creature||CREATURES.find(c=>c.mother&&!c.dead);
  let tg=tgt?tgt.g:null; if(!tg){ tg=makeHound(); tg.scale.setScalar(1.55); tg.position.copy(R0.a.p); tg.rotation.y=R0.a.h+Math.PI; sAdd(tg); }
  R0.target=tg; const s=from?from.g.position.clone().add(V3(0,1.5,0)):sLocal(R0.a,[9,1.5,9]), e=tg.position.clone().add(V3(0,1,0));
  const ar=sAdd(new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.9,4),MC(0x3a2a1a))); ar.position.copy(s); ar.lookAt(e); ar.rotateX(Math.PI/2); R0.arrow={ar,s,e,t:0}; SFX.arrow();
  if(tgt){ tgt.state='dead'; tgt.dead=true; tgt.t=0; tgt.veneur=true; tgt.respawn=tgt.respawn||900; S.st.packMotherTaken=true; } }
function storyFx(dt){ const R0=STORY.sc; if(!R0) return;
  if(R0.arrow){ const A=R0.arrow; A.t+=dt/.45; A.ar.position.lerpVectors(A.s,A.e,Math.min(1,A.t)); if(A.t>=1){ R0.arrow=null; SFX.impact('flesh',0); SFX.howl(); if(R0.target) R0.target.rotation.z=Math.PI/2*.9; } }
  if(R0.stone){ R0.stone.material.emissiveIntensity=Math.min(2.4,R0.stone.material.emissiveIntensity+dt*.8); R0.stoneL.intensity=R0.stone.material.emissiveIntensity*8; }
  if(R0.drones) for(const d of R0.drones){ const F=d.userData.fly; F.t=Math.min(1,F.t+dt/2.2); d.position.lerpVectors(F.from,F.to,smooth(F.t)); d.position.y+=Math.sin(GAME.t*3+d.id)*.05; }
  if(R0.flag){ const F=R0.flag; F.t+=dt; KING_FLAG.f.position.y=F.y0+F.dir*Math.min(4.5,F.t*.9); if(F.t>5) R0.flag=null; }
  if(R0.shake>0){ R0.shake-=dt; camera.position.x+=RS(-.15,.15)*R0.shake; camera.position.y+=RS(-.1,.1)*R0.shake; } }
// the town map with the first lit dot (scene 4)
function showStoryMap(pt){ const e=$('stmap'); const c=document.createElement('canvas'); const B=mapBase.c; c.width=B.width; c.height=B.height; const g=c.getContext('2d');
  g.drawImage(B,0,0); g.fillStyle='rgba(0,0,0,.86)'; g.fillRect(0,0,c.width,c.height); const [x,y]=mapBase.P(pt.x,pt.z);
  const gr=g.createRadialGradient(x,y,0,x,y,40); gr.addColorStop(0,'rgba(90,216,255,1)'); gr.addColorStop(.25,'rgba(90,216,255,.5)'); gr.addColorStop(1,'rgba(90,216,255,0)'); g.fillStyle=gr; g.beginPath(); g.arc(x,y,40,0,7); g.fill();
  e.innerHTML=''; e.appendChild(c); e.classList.add('on'); SFX.rarityRise(2); }
// the raid choice (scene 10) : 3 choices, 10 s, otherwise "defend"
function raidChoice(){ const R0=STORY.sc, C=R0.sc.choice; R0.wait=true; STORY.choice={t:C.seconds,C};
  const e=$('stchoice'); e.innerHTML=`<h3>THE GUARD IS IN YOUR HOUSE</h3><div class="tm"><i></i></div>`+C.options.map((o,i)=>`<div class="o" data-id="${o.id}"><b><kbd>${i+1}</kbd> ${o.label}</b><small>${o.hint}</small></div>`).join('');
  e.querySelectorAll('.o').forEach(el=>el.onclick=()=>raidResolve(el.dataset.id)); e.classList.add('on'); SFX.guardWhistle(); }
function choiceTick(dt){ const Ch=STORY.choice; Ch.t-=dt; const b=$('stchoice').querySelector('.tm i'); if(b) b.style.width=Math.max(0,Ch.t/Ch.C.seconds*100)+'%'; if(Ch.t<=0) raidResolve(Ch.C.default); }
addEventListener('keydown',e=>{ if(!STORY.choice) return; const o=STORY.choice.C.options.find(o=>o.key===e.code); if(o) raidResolve(o.id); });
function raidResolve(id,silent){ const R0=STORY.sc; if(!R0||R0.choiceDone) return; R0.choiceDone=true; const C=R0.sc.choice; $('stchoice').classList.remove('on'); STORY.choice=null; SFX.click();
  const trust=+(S.st.berryTrust??0); let out=id; if(id==='stand') out=trust>=C.stand_trust_needed?'stand_ok':'stand_fail';
  S.st.raid={choice:id,result:out,t:GAME.t}; const ctx={choice:id,result:out,extraWave:out==='stand_fail'?1:0};
  if(out==='flee') S.st.stockSeized=true;
  if(silent){ storyEmit('raidChoice',ctx); return; }
  const lines=C.after[out]||[]; R0.lines=lines.map((L,i)=>({who:L[0],text:L[1],at:R0.shotT+.3+i*3.2,shown:false}));
  if(out==='stand_ok'&&R0.cast.berry) R0.cast.berry.move={a:R0.cast.berry.g.position.clone(),b:sLocal(R0.a,[0,0,-12]),t:-lines.length*3.2+3,dur:3};
  const sh=R0.shots[R0.i]; sh.dur=R0.shotT+.6+lines.length*3.2; R0.wait=false; storyEmit('raidChoice',ctx); }
// the storm on the Peak (scene 11)
function stormOn(){ STORY.storm=true; STORY.stormT=0; STORY.fog0=scene.fog.density; }
function stormOff(){ STORY.storm=false; if(STORY.fog0!=null) scene.fog.density=STORY.fog0; }
function stormTick(dt){ scene.fog.density=.03; scene.fog.color.setRGB(.55,.55,.62); STORY.stormT-=dt; if(STORY.stormT<=0){ STORY.stormT=RS(2.5,5); grade.uniforms.flash.value=.6; setTimeout(()=>grade.uniforms.flash.value=0,80); SFX.thunder(); }
  if(Math.random()<dt*50) for(let i=0;i<3;i++){ const c=camera.position; GLOWP.spawn(c.x+RS(-10,10),c.y+RS(-2,6),c.z+RS(-10,10),RS(-4,-2),RS(-1.5,-.5),RS(-1,1),2,.06,COL(0xffffff).multiplyScalar(1.2),.8,0,0,1); } }
// the crowd that climbs the hill (scene 13) : the members, and every group that is in the cult
function storyCrowd(){ const R0=STORY.sc, a=R0.a, n=SCENES.scenes.find(s=>s.n===13).crowd.members, shown=['members'];
  const walker=(g,x,z,dur)=>{ const p=sLocal(a,[x,0,z-24]); p.y=hAt(p.x,p.z); g.position.copy(p); sAdd(g); g.traverse(o=>{ if(o.isMesh) o.castShadow=false; });
    const A={id:'c'+Math.random(),g,c:{},pos:p,speed:0,move:{a:p.clone(),b:sLocal(a,[x,0,z+10]),t:0,dur},seat:0}; R0.cast[A.id]=A; return A; };
  for(let i=0;i<n;i++){ const g=makeFolk(storyLook('member')); compactRig(g); walker(g,RS(-5,5),RS(-6,6),RS(26,34)); if(i%4===0){ const l=new THREE.PointLight(0xffa040,3,8,2); l.position.set(.3,1.8,.3); g.add(l); } }
  if(S.mossJoined){ const m=makeOldMoss(); compactRig(m); walker(m,-7,-2,36); shown.push('moss'); }
  const fl=S.st.factions||{};
  if(fl.goblins||S.st.goblins){ for(let i=0;i<5;i++){ let g; try{ g=makeGoblin('thief'); }catch(e){ g=makeFolk(storyLook('member')); g.scale.setScalar(.62); } walker(g,RS(-4,4),RS(-10,-6),30); } shown.push('goblins'); }
  for(const [k,f] of Object.entries(STORY.crowdMakers)){ if(k==='moss'||k==='goblins') continue; try{ const g=f(); if(g){ walker(g,RS(-6,6),RS(-12,4),32); shown.push(k); } }catch(e){} }
  R0.crowd=shown; }
// what stays after the end (scene 13) : the SDF banner on the highest tower, the new town sign, the small banner at your old cave
function kingdomFlag(){ if(typeof KING_FLAG==='undefined') return; const m=KING_FLAG.f.material; m.map=bannerTex(true).map; m.color.set(0xffffff); m.needsUpdate=true; S.st.kingdomFlag=true; }
function kingdomSign(){ const ns=sign('SDF KINGDOM',3.2,.9,{bg:'#1e1c1a',fg:'#efe9df',font:'Tinos,"Times New Roman",serif',stretch:1.2}); for(const m of[TOWN_SIGN,TOWN_SIGN.userData.back]) if(m) m.material=ns.material; S.st.signKingdom=true; }
let CAVE_BANNER=null;
function caveBanner(){ if(CAVE_BANNER) return; const p=caveAt(1.6,-2.4); p.y=hAt(p.x,p.z); const g=new THREE.Group(); g.position.copy(p);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,2.2,6),MC(0x3a2a1a)); pole.position.y=1.1; g.add(pole);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(.6,.95),new THREE.MeshLambertMaterial({map:bannerTex(true).map,side:THREE.DoubleSide,alphaTest:.5})); f.position.set(.32,1.65,0); g.add(f); g.rotation.y=CAVE.ry;
  scene.add(g); CAVE_BANNER=g; S.st.caveBanner=true; }

// ---------- the triggers this step can see by itself (the others are sent by the steps that build those places)
function townPctNow(){ try{ if(typeof townPct==='function') return +townPct()||0; }catch(e){} return +(S.townPct??S.st.townPct??0)||0; }
let storyWatchT=0;
function storyWatch(dt){ if((storyWatchT-=dt)>0||GAME.state!=='play'||STORY.sc||SC.on||cam.cine||UI.dlg) return; storyWatchT=.5; const seen=storySeen();
  if(S.mossJoined&&!seen.oldMoss) storyEvent('mossJoined');
  if(!seen.veneur){ const c=CREATURES.find(c=>c.mother&&!c.dead&&(c.state==='chase'||c.state==='wind'||c.state==='lunge')); if(c) storyEvent('packMotherFirstFight',{creature:c}); }
  const pct=townPctNow(); if(pct>=50&&!seen.ragEdict) storyEvent('ragEdict'); if(pct>=75&&!seen.raid) STORY.raidArmed=true;
  if(S.st.kingBeaten&&pct>=100&&S.st.allBought&&!seen.kingdom) storyEvent('kingdomComplete'); }
// the raid comes "during the next meeting" once the town is at 75 % (15.3) : step 6 sends storyEvent('meeting') at each meeting
storyOn('meeting',()=>{ if(STORY.raidArmed&&!storySeen().raid) setTimeout(()=>storyEvent('raid'),10); });
storyOn('kingFallen',()=>{ S.st.kingBeaten=true; MUSIC.force=null; });
storyOn('kingFightStart',()=>{ MUSIC.force='king'; }); storyOn('kingHalfLife',()=>{ MUSIC.force='king2'; });
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); storyTick(dt); storyFx(dt); storyWatch(dt); }; }
// after a reload, what scene 13 changed stays changed
storyOn('load',()=>{ if(S.st.kingdomFlag) kingdomFlag(); if(S.st.signKingdom) kingdomSign(); if(S.st.caveBanner) caveBanner(); });
// ?scene=N : play one scene right away, to check it (with &v=buy / beat / assimilate for scene 5)
{ const Q=new URLSearchParams(location.search); if(Q.has('scene')) setTimeout(()=>{ window.__sdf&&window.__sdf.play(); playScene(Q.get('scene'),{force:true,variant:Q.get('v')||undefined}); },400); }

// Zone and game messages wait while a scene plays (they would sit on top of the letterbox) : the last one shows after.
{ const _msg=msg; msg=function(text,dur){ if(STORY.sc){ STORY.heldMsg=[text,dur]; return; } return _msg(text,dur); }; }
{ const _u=updateLights; updateLights=function(...a){ const r=_u.apply(this,a); if(!STORY.sc&&STORY.heldMsg){ const m=STORY.heldMsg; STORY.heldMsg=null; msg(m[0],m[1]); } return r; }; }

// Scene 1 lives in 15_start.js (scene1 / sceneTick / s1Finish) : when it ends, tell the listeners and play what waited.
if(typeof s1Finish==='function'){ const _f=s1Finish; s1Finish=function(...a){ const was=SC.on; const r=_f.apply(this,a);
  if(was&&!SC.on){ storySeen().descent=true; storyEmit('sceneEnd:descent',{skip:!!a[0]}); const q=STORY.queue.shift(); if(q) setTimeout(()=>{ if(!STORY.sc&&!SC.on) playScene(q.sc,q.ctx); },1200); }
  return r; }; }

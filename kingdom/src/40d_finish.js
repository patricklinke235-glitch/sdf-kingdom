// ===================== 40d FINISH : the title screen, the credits, and the end (design document 15.2 #6 and #7, 4.18).
// Title : the music starts with the first click or key on it (the browser wants a gesture), a CREDITS button, the M / G keys.
// The end : after scene 13 the credits roll, then "SDF KINGDOM" and KEEP PLAYING : the game goes on (4.18, 15.2 #7).
{ const st=document.createElement('style'); st.textContent=
  '#credits{position:fixed;inset:0;z-index:21;background:#05030a;display:none;overflow:hidden;cursor:pointer}#credits.on{display:block}'+
  '#credits .roll{position:absolute;left:50%;top:100%;transform:translateX(-50%);width:min(720px,90vw);text-align:center;color:var(--cream);font:400 19px Spectral,serif;line-height:1.6}'+
  '#credits h1{font:700 110px Tinos,"Times New Roman",serif;transform:scaleY(1.5);margin:0 0 50px;text-shadow:0 0 40px rgba(140,90,255,.55)}#credits h2{font:900 15px Cinzel,serif;letter-spacing:.4em;color:var(--gold);margin:46px 0 10px}'+
  '#credits p{margin:4px 0}#credits small{color:rgba(239,233,223,.55);font-style:italic}#credits .x{position:fixed;right:24px;bottom:20px;font:13px Cinzel,serif;letter-spacing:.2em;color:rgba(239,233,223,.5)}'+
  '#tcred{margin-top:14px;font:700 13px Cinzel,serif;letter-spacing:.35em;padding:9px 26px;color:rgba(239,233,223,.8);background:rgba(20,10,30,.55);border:1px solid var(--line);cursor:pointer}#tcred:hover{color:#fff;border-color:var(--gold)}'+
  '#thint{margin-top:16px;font:italic 13px Spectral,serif;color:rgba(239,233,223,.5)}';
  document.head.appendChild(st);
  const c=document.createElement('div'); c.id='credits'; c.innerHTML='<div class="roll"></div><div class="x">CLICK · SKIP</div>'; document.body.appendChild(c);
  // the title : no more "mini demo", a credits button, the two new keys
  const sub=document.querySelector('#title .sub'); if(sub) sub.textContent='a dark-fantasy cult classic';
  const b=document.createElement('button'); b.id='tcred'; b.textContent='CREDITS'; $('start').after(b); b.onclick=e=>{ e.stopPropagation(); initAudio(); rollCredits(false); };
  const h=document.createElement('div'); h.id='thint'; h.innerHTML='<kbd>G</kbd> whistle · <kbd>M</kbd> music on / off · hold <kbd>Esc</kbd> to skip a scene'; b.after(h);
  const keys=document.querySelector('#help'); if(keys) keys.insertAdjacentHTML('beforeend','<br><kbd>G</kbd> whistle · <kbd>M</kbd> music');
  // the first touch on the title wakes the sound up, so the title music plays before BEGIN
  const wake=()=>{ if(GAME.state==='title') initAudio(); }; addEventListener('pointerdown',wake,{once:true}); addEventListener('keydown',wake,{once:true}); }
const CREDITS=[
  ['', '<h1>SDF</h1>'],
  ['A GAME BY', 'Patrick'],
  ['STORY, WORLD AND CHARACTERS', 'Patrick<br><small>SDF Kingdom, the Philmore Malediction, Dunmere and everyone in it</small>'],
  ['BUILT WITH', 'Claude Code<br><small>for Patrick, step by step</small>'],
  ['3D MODELS', 'Quaternius<br><small>Universal Base Characters · Universal Animation Library · Medieval Village MegaKit (CC0)<br>Bestiary, Dungeon Monsters Kit (Quaternius Asset License)</small>'],
  ['ENGINE', 'three.js<br><small>MIT licence</small>'],
  ['FONTS', 'Cinzel · Spectral · Tinos<br><small>SIL Open Font License · Apache</small>'],
  ['MUSIC AND SOUND', 'Made by the code, note by note<br><small>hurdy-gurdy, flute, lute, drums, a tired synth and a cassette that wobbles</small>'],
  ['THE CULT', 'Tobin · Old Moss · Hobb Garrow · Mother Agathe · Dagny<br>Kester · Thane Gorrim · Master Quill<br><small>and everyone who put on a tuque</small>'],
  ['', '<small>No King was harmed. Well. One.</small>'],
  ['', '<h2>THE TOWN OF DUNMERE</h2><p style="font:700 34px Cinzel,serif;letter-spacing:.4em;color:var(--gold)">SDF KINGDOM</p>']];
let CRED=null;
function rollCredits(fromEnd){ const c=$('credits'), r=c.querySelector('.roll'); r.innerHTML=CREDITS.map(([h,t])=>(h?`<h2>${h}</h2>`:'')+`<p>${t}</p>`).join('');
  c.classList.add('on'); CRED={y:0,fromEnd,h:0,prevCue:MUSIC.cue}; MUSIC.cue='hymn'; r.style.top='100%'; c.onclick=()=>endCredits(); }
function endCredits(){ if(!CRED) return; const fromEnd=CRED.fromEnd; MUSIC.cue=CRED.prevCue==='hymn'?null:CRED.prevCue; CRED=null; $('credits').classList.remove('on');
  if(fromEnd){ $('endtxt').innerHTML='The King is gone. The town is yours, every stone of it.<br>Up on the highest tower, a banner nobody can take down.<br><br><i>The rare beasts still walk. The money still comes. Keep going.</i>'; $('end').classList.add('on'); } }
// the roll runs on real time : the credits are watched, not played
{ let last=performance.now(); const step=()=>{ requestAnimationFrame(step); const now=performance.now(), dt=Math.min(.1,(now-last)/1000); last=now; if(!CRED) return;
  const r=$('credits').querySelector('.roll'); CRED.y+=dt*42; r.style.transform=`translate(-50%,${-CRED.y}px)`; if(CRED.y>r.offsetHeight+innerHeight) endCredits(); }; requestAnimationFrame(step); }
addEventListener('keydown',e=>{ if(CRED&&(e.code==='Escape'||e.code==='Space'||e.code==='Enter')) endCredits(); });
// "KEEP PLAYING" after the real end : the game goes on (4.18). The demo's own button still ends its mini-finale.
{ const old=$('again').onclick; $('again').onclick=e=>{ $('end').classList.remove('on'); if(typeof old==='function') old(e); endCine(); GAME.state='play'; }; }
// the old mini-demo finale (the banner on the square) is not the end of the game any more : its card says so, and points to the real one
{ const _fb=finaleBurst; finaleBurst=function(){ _fb(); setTimeout(()=>{ if(!S.st.signKingdom) $('endtxt').innerHTML=`The square is yours. ${S.followers.length} members, Old Moss, and a banner nobody can take down.<br><br>Up the hill, the King has heard your name. The town is not SDF Kingdom yet.`; },11600); }; }
// a scene can be watched again from the console : playScene(7,{force:true})
storyEmit('load',{});
// ?probe&story : plays every scene with big time steps and prints what happened (scenes, actions, sounds and notes scheduled). For tests only.
{ const Q=new URLSearchParams(location.search); if(Q.has('probe')&&Q.has('story')) setTimeout(()=>{ try{ window.__sdf.play(); const out=[];
    for(const sc of SCENES.scenes){ if(sc.impl) continue; const n0=SND.log.length, m0=MUSIC.count; playScene(sc,{force:true,variant:sc.variants?'buy':undefined}); let k=0;
      while(STORY.sc&&k<4000){ tick(.05); k++; } out.push(`scene ${sc.n} ${sc.key}: ${STORY.sc?'STUCK':'ok'} ${(k*.05).toFixed(1)}s sounds ${SND.log.length-n0} notes ${MUSIC.count-m0} track ${MUSIC.log.length?MUSIC.log[MUSIC.log.length-1].track:'-'}`); if(STORY.sc) finishScene(true); }
    console.log('PROBE STORY '+out.join(' | ')); console.log('PROBE SOUNDS '+[...new Set(SND.log.map(s=>s.n))].join(',')); console.log('PROBE TRACKS '+MUSIC.log.map(m=>m.track).join(','));
    console.log('PROBE STATE flag='+S.st.kingdomFlag+' sign='+S.st.signKingdom+' cave='+S.st.caveBanner+' scrap='+S.st.cloakScrap+' raid='+JSON.stringify(S.st.raid)+' AC='+(AC?AC.state:'none'));
  }catch(e){ console.error('PROBE FAIL',e.stack); } },600); }

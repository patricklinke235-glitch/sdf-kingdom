// ===================== 40b MUSIC : the music of design document 17.1, written in data/music.json and played note by note with the Web Audio API.
// "Patched-up" dark fantasy : medieval instruments (hurdy-gurdy, flute, lute, drums) and worn old-world sounds (a detuned guitar, a tired synth,
// a cassette that wobbles). One track per place, calmer by day, sparser by night (same theme), faster with drums in a fight, a theme for the
// big creatures and chiefs, organ and choir for the King, a soft one at the sewing bench where the machine keeps the time. The SDF theme is
// whistled (key G : the hero whistles it) and becomes a hymn in scene 13. Key M : music on / off.
// Other files : MUSIC.force='king' (or any track name) plays that track until set back to null ; STORY scenes set MUSIC.cue.
const MUSIC_DATA=await loadData('music');
const MUSIC={on:true,force:null,cue:null,bus:null,cur:null,old:[],vt:0,log:[],count:0,whistleT:0};
const NOTE_I={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11};
function noteHz(n){ const m=/^([A-G]#?)(-?\d)$/.exec(n); if(!m) return 0; return 440*Math.pow(2,(NOTE_I[m[1]]+(+m[2]+1)*12-69)/12); }
// a voice's pattern -> a list of events {s:step, n:[notes], len:steps, hit:'x'|'X'}
function musParse(p){ const T=p.split(/\s+/).filter(Boolean), ev=[]; let last=null;
  T.forEach((t,i)=>{ if(t==='_'){ if(last) last.len++; return; } if(t==='.'){ last=null; return; }
    if(t==='x'||t==='X'){ last=null; ev.push({s:i,n:[],len:1,hit:t}); return; } last={s:i,n:t.split('+').map(noteHz).filter(f=>f>0),len:1}; ev.push(last); });
  return {len:T.length,ev}; }
for(const tr of Object.values(MUSIC_DATA.tracks)) for(const v of tr.voices) v.P=musParse(v.p);
function musOut(dest){ return dest||MUSIC.bus; }
// ---------- the instruments : f (Hz), t (start time), d (seconds), v (volume), dest, det (cents of tape wobble)
const INST={
  whistle(f,t,d,v,o,det){ const s=AC.createOscillator(), g=AC.createGain(), l=AC.createOscillator(), lg=AC.createGain(); s.frequency.value=f; s.detune.value=det;
    l.frequency.value=5.4; lg.gain.value=f*.009; l.connect(lg).connect(s.frequency); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.5,t+.05); g.gain.setValueAtTime(v*.45,t+Math.max(.06,d-.06)); g.gain.linearRampToValueAtTime(.0001,t+d);
    s.connect(g).connect(o); s.start(t); s.stop(t+d+.02); l.start(t); l.stop(t+d+.02); },
  flute(f,t,d,v,o,det){ for(const [ty,k] of [['triangle',.6],['sine',.4]]){ const s=AC.createOscillator(), g=AC.createGain(); s.type=ty; s.frequency.value=f; s.detune.value=det;
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.32*k,t+.08); g.gain.setValueAtTime(v*.3*k,t+Math.max(.09,d-.1)); g.gain.linearRampToValueAtTime(.0001,t+d); s.connect(g).connect(o); s.start(t); s.stop(t+d+.02); } },
  lute(f,t,d,v,o,det){ const s=AC.createOscillator(), lp=AC.createBiquadFilter(), g=AC.createGain(); s.type='sawtooth'; s.frequency.value=f; s.detune.value=det+R(-6,6);
    lp.type='lowpass'; lp.frequency.setValueAtTime(3200,t); lp.frequency.exponentialRampToValueAtTime(380,t+.5); const L=Math.min(1.4,d+.6);
    g.gain.setValueAtTime(v*.3,t); g.gain.exponentialRampToValueAtTime(.0001,t+L); s.connect(lp).connect(g).connect(o); s.start(t); s.stop(t+L+.02); },
  guitar(f,t,d,v,o,det){ INST.lute(f,t,d,v*.7,o,det+22); INST.lute(f*1.003,t+.012,d,v*.5,o,det-18); },
  gurdy(f,t,d,v,o,det){ const g=AC.createGain(), bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=Math.min(2400,f*5); bp.Q.value=.9;
    for(const [ty,k,dd] of [['sawtooth',1,0],['square',.5,7]]){ const s=AC.createOscillator(); s.type=ty; s.frequency.value=f; s.detune.value=det+dd; s.connect(bp); s.start(t); s.stop(t+d+.3); }
    const am=AC.createOscillator(), ag=AC.createGain(); am.frequency.value=29; ag.gain.value=v*.05; am.connect(ag).connect(g.gain); am.start(t); am.stop(t+d+.3);
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.22,t+.15); g.gain.setValueAtTime(v*.22,t+d); g.gain.linearRampToValueAtTime(.0001,t+d+.25); bp.connect(g).connect(o); },
  drone(f,t,d,v,o,det){ const lp=AC.createBiquadFilter(), g=AC.createGain(); lp.type='lowpass'; lp.frequency.value=f*4;
    for(const dd of [-8,0,9]){ const s=AC.createOscillator(); s.type='sawtooth'; s.frequency.value=f; s.detune.value=det+dd; s.connect(lp); s.start(t); s.stop(t+d+.6); }
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.14,t+.6); g.gain.setValueAtTime(v*.14,t+d); g.gain.linearRampToValueAtTime(.0001,t+d+.5); lp.connect(g).connect(o); },
  organ(f,t,d,v,o,det){ const g=AC.createGain(); for(const [h,k] of [[1,.5],[2,.3],[3,.16],[4,.1],[.5,.2]]){ const s=AC.createOscillator(); s.frequency.value=f*h; s.detune.value=det; s.connect(g); s.start(t); s.stop(t+d+.3); }
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.16,t+.06); g.gain.setValueAtTime(v*.16,t+d); g.gain.linearRampToValueAtTime(.0001,t+d+.25); g.connect(o); },
  choir(f,t,d,v,o,det){ const g=AC.createGain(), mix=AC.createGain(); mix.gain.value=1;
    for(const dd of [-12,0,11]){ const s=AC.createOscillator(); s.type='sawtooth'; s.frequency.value=f; s.detune.value=det+dd; const l=AC.createOscillator(), lg=AC.createGain(); l.frequency.value=R(4.5,5.8); lg.gain.value=f*.006; l.connect(lg).connect(s.frequency); s.connect(mix); s.start(t); s.stop(t+d+.6); l.start(t); l.stop(t+d+.6); }
    for(const [ff,q,k] of [[700,5,1],[1150,7,.6],[2600,8,.25]]){ const b=AC.createBiquadFilter(), bg=AC.createGain(); b.type='bandpass'; b.frequency.value=ff; b.Q.value=q; bg.gain.value=k; mix.connect(b).connect(bg).connect(g); }
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.3,t+.35); g.gain.setValueAtTime(v*.3,t+d); g.gain.linearRampToValueAtTime(.0001,t+d+.5); g.connect(o); },
  bell(f,t,d,v,o,det){ for(const [h,k,L] of [[1,1,2.2],[2.76,.4,1.2],[5.4,.2,.6]]){ const s=AC.createOscillator(), g=AC.createGain(); s.frequency.value=f*h; s.detune.value=det;
    g.gain.setValueAtTime(v*.18*k,t); g.gain.exponentialRampToValueAtTime(.0001,t+L); s.connect(g).connect(o); s.start(t); s.stop(t+L+.02); } },
  synth(f,t,d,v,o,det){ const s=AC.createOscillator(), lp=AC.createBiquadFilter(), g=AC.createGain(); s.type='square'; s.frequency.value=f; s.detune.value=det*1.6; lp.type='lowpass'; lp.frequency.value=900;
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.12,t+.25); g.gain.setValueAtTime(v*.12,t+d); g.gain.linearRampToValueAtTime(.0001,t+d+.4); s.connect(lp).connect(g).connect(o); s.start(t); s.stop(t+d+.45); },
  cello(f,t,d,v,o,det){ const s=AC.createOscillator(), lp=AC.createBiquadFilter(), g=AC.createGain(); s.type='sawtooth'; s.frequency.value=f; s.detune.value=det; lp.type='lowpass'; lp.frequency.value=f*6;
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.25,t+.03); g.gain.exponentialRampToValueAtTime(v*.08,t+d); g.gain.linearRampToValueAtTime(.0001,t+d+.05); s.connect(lp).connect(g).connect(o); s.start(t); s.stop(t+d+.08); },
  trumpet(f,t,d,v,o,det){ const s=AC.createOscillator(), lp=AC.createBiquadFilter(), g=AC.createGain(); s.type='sawtooth'; s.frequency.value=f; s.detune.value=det; lp.type='lowpass'; lp.frequency.setValueAtTime(600,t); lp.frequency.linearRampToValueAtTime(2200,t+.06);
    g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.2,t+.04); g.gain.setValueAtTime(v*.18,t+d); g.gain.linearRampToValueAtTime(.0001,t+d+.08); s.connect(lp).connect(g).connect(o); s.start(t); s.stop(t+d+.1); },
  drum(f,t,d,v,o,det,hit){ const k=hit==='X'?1:.6, s=AC.createOscillator(), g=AC.createGain(); s.frequency.setValueAtTime(120,t); s.frequency.exponentialRampToValueAtTime(52,t+.16);
    g.gain.setValueAtTime(v*.5*k,t); g.gain.exponentialRampToValueAtTime(.0001,t+.32); s.connect(g).connect(o); s.start(t); s.stop(t+.34);
    noise(.08,{v:v*.12*k,freq:900,type:'lowpass',dest:o,delay:t-AC.currentTime}); },
  snare(f,t,d,v,o,det,hit){ noise(.13,{v:v*(hit==='X'?.3:.18),freq:1900,q:.7,dest:o,delay:t-AC.currentTime}); },
  tick(f,t,d,v,o){ noise(.03,{v:v*.12,freq:6500,type:'highpass',dest:o,delay:t-AC.currentTime}); },
  beast(f,t,d,v,o){ const s=AC.createOscillator(), g=AC.createGain(), lp=AC.createBiquadFilter(); s.type='sawtooth'; s.frequency.setValueAtTime(R(110,170),t); s.frequency.exponentialRampToValueAtTime(R(60,90),t+1.3);
    lp.type='lowpass'; lp.frequency.value=900; g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v*.12,t+.1); g.gain.exponentialRampToValueAtTime(.0001,t+1.4); s.connect(lp).connect(g).connect(o); s.start(t); s.stop(t+1.45); }
};
// ---------- which track now
function musFight(){ return GAME.state==='play'&&!cam.cine&&((player.fightT||0)>0||!!player.lock); }
function musBoss(){ if(GAME.state!=='play'||cam.cine) return false; for(const c of CREATURES){ if(c.dead) continue; if((c.mother||c.kind==='rider'||c.bk==='brute'||c.boss)&&c.state&&c.state!=='idle'&&c.state!=='dead'&&dxz(c.pos,player.pos)<34) return true; } return false; }
function musPick(){ if(MUSIC.cue) return MUSIC.cue; if(MUSIC.force) return MUSIC.force; if(GAME.state==='title') return 'title'; if(GAME.state!=='play') return 'theme';
  if(UI.sewOpen) return 'sewing'; if(musBoss()) return 'boss'; const z=zoneName(player.pos); return MUSIC_DATA.zones[z]||MUSIC_DATA.default_zone; }
function musClock(){ return AC?AC.currentTime:MUSIC.vt; }
function musStart(name){ const tr=MUSIC_DATA.tracks[name]; if(!tr) return; const now=musClock(), X=MUSIC_DATA.crossfade_s;
  if(MUSIC.cur){ const c=MUSIC.cur; if(c.g){ c.g.gain.cancelScheduledValues(now); c.g.gain.setValueAtTime(c.g.gain.value,now); c.g.gain.linearRampToValueAtTime(.0001,now+X); const gg=c.g; setTimeout(()=>{ try{ gg.disconnect(); }catch(e){} },X*1000+3000); } }
  let g=null; if(AC){ g=AC.createGain(); g.gain.setValueAtTime(.0001,now); g.gain.linearRampToValueAtTime(1,now+X*.8); g.connect(MUSIC.bus); }
  MUSIC.cur={name,tr,g,step:0,next:now+.08}; MUSIC.log.push({t:+GAME.t.toFixed(1),track:name}); if(MUSIC.log.length>60) MUSIC.log.shift(); }
function musSchedule(){ const c=MUSIC.cur; if(!c) return; const now=musClock(), night=S.nightK>.5, fight=musFight();
  const tempo=c.tr.bpm*(fight?MUSIC_DATA.fight_tempo:1)*(night&&!fight&&!MUSIC.cue?MUSIC_DATA.night_tempo:1), stepD=60/tempo/2;
  if(c.next<now-.5) c.next=now+.05;   // the tab was asleep : start again from now instead of firing a pile of old notes
  while(c.next<now+.3){ const t=c.next;
    for(const v of c.tr.voices){ const w=v.when; if(w==='day'&&night||w==='night'&&!night||w==='fight'&&!fight||w==='calm'&&fight) continue;
      const P=v.P; if(!P.len) continue; const s=c.step%P.len;
      for(const e of P.ev){ if(e.s!==s) continue; MUSIC.count++;
        if(AC){ const det=(c.tr.tape||0)*Math.sin(t*1.7)+(c.tr.tape||0)*.4*Math.sin(t*.31); const f=INST[v.i]; if(!f) continue;
          if(e.hit) f(0,t,stepD,v.v,c.g,det,e.hit); else for(const hz of e.n) f(hz,t,stepD*e.len*.98,v.v/Math.sqrt(e.n.length),c.g,det); } } }
    c.step++; c.next+=stepD; } }
function musicTick(raw){ if(!AC) MUSIC.vt+=raw; if(AC&&!MUSIC.bus){ MUSIC.bus=AC.createGain(); MUSIC.bus.gain.value=MUSIC.on?MUSIC_DATA.volume:0; MUSIC.bus.connect(MASTER); }
  if(AC&&!AC.__sdfStarted) return;   // the music waits for the first click or key (the browser wants a gesture before sound)
  const want=musPick(); if(!MUSIC.cur||MUSIC.cur.name!==want) musStart(want); musSchedule();
  if(AMB&&AMB.g&&AC) AMB.g.gain.setTargetAtTime(MUSIC.on&&want!=='silence'?.22:.55,AC.currentTime,1.5);   // the old demo drone steps back under the music
  if(MUSIC.bus&&AC) MUSIC.bus.gain.setTargetAtTime(MUSIC.on?MUSIC_DATA.volume*(UI.dlg||STORY_LINE_ON()?.7:1):0,AC.currentTime,.3); }
function STORY_LINE_ON(){ return typeof STORY!=='undefined'&&!!STORY.lineOn; }
{ const _ia=initAudio; initAudio=function(){ _ia(); if(AC){ AC.__sdfStarted=true; if(AC.state==='suspended') AC.resume(); } }; }
// the hero whistles the SDF theme (key G) ; M switches the music off and on
function whistleTheme(){ if(MUSIC.whistleT>GAME.t) return; MUSIC.whistleT=GAME.t+4; const th=MUSIC_DATA.theme; let t=0, i=0; const step=.3;
  while(i<th.length){ const n=th[i]; let len=1; while(th[i+len]==='_') len++; if(n!=='.'&&n!=='_') SFX.whistleNote(noteHz(n),step*len*.95,t); t+=step*len; i+=len; } }
{ const _ok=onKey; onKey=function(code,e){ if(code==='KeyM'){ MUSIC.on=!MUSIC.on; msg(MUSIC.on?'Music on':'Music off',1.2); return; }
    if(code==='KeyG'&&GAME.state==='play'&&!UI.dlg&&!UI.sewOpen&&!cam.cine){ whistleTheme(); return; } return _ok(code,e); }; }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); musicTick(dt); }; }

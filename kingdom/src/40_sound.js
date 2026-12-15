// ===================== 40 SOUND : the sound effects of design document 17.2, the voice sounds of 17.3, the ambience beds and the footsteps.
// No files, no library : everything is made with the Web Audio API, like the demo's SFX. New sounds are added to SFX (SFX.step('snow'), SFX.coins()...),
// so any file can call them. Every call is written in SND.log (also when the browser gives no sound, as in a headless test) : open the game
// with ?probe and type SND.log in the console to see what played.
const SND={log:[],noise:null,bus:null,amb:null,surface:null};
function sndLog(name){ SND.log.push({t:+GAME.t.toFixed(2),n:name}); if(SND.log.length>400) SND.log.splice(0,100); }
function sndBus(){ if(!AC) return null; if(!SND.bus){ SND.bus=AC.createGain(); SND.bus.gain.value=1; SND.bus.connect(MASTER); } return SND.bus; }
function sndNoiseBuf(){ if(!SND.noise){ const n=AC.sampleRate*2, b=AC.createBuffer(1,n,AC.sampleRate), c=b.getChannelData(0); for(let i=0;i<n;i++) c[i]=Math.random()*2-1; SND.noise=b; } return SND.noise; }
// one note : f Hz for d seconds. o : type, v (volume), delay, slide (end frequency = f*slide), attack, vib (vibrato Hz), detune (cents), dest
function tone(f,d,o={}){ if(!AC) return; const t=AC.currentTime+(o.delay||0), a=o.attack||.005, v=o.v??.04;
  const osc=AC.createOscillator(), g=AC.createGain(); osc.type=o.type||'sine'; osc.frequency.setValueAtTime(f,t); if(o.detune) osc.detune.value=o.detune;
  if(o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20,f*o.slide),t+d);
  if(o.vib){ const l=AC.createOscillator(), lg=AC.createGain(); l.frequency.value=o.vib; lg.gain.value=f*(o.vibD||.012); l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t+d+.05); }
  g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(a+.01,d));
  let out=g; if(o.lp){ const f2=AC.createBiquadFilter(); f2.type='lowpass'; f2.frequency.value=o.lp; g.connect(f2); out=f2; }
  osc.connect(g); out.connect(o.dest||sndBus()); osc.start(t); osc.stop(t+d+.05); }
// a burst of filtered noise. o : v, freq, q, type (bandpass/lowpass/highpass), delay, attack, to (end filter frequency), dest
function noise(d,o={}){ if(!AC) return; const t=AC.currentTime+(o.delay||0), a=o.attack||.003;
  const s=AC.createBufferSource(); s.buffer=sndNoiseBuf(); const f=AC.createBiquadFilter(); f.type=o.type||'bandpass'; f.frequency.setValueAtTime(o.freq||1200,t); f.Q.value=o.q??.8;
  if(o.to) f.frequency.exponentialRampToValueAtTime(o.to,t+d); const g=AC.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(o.v??.1,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+d);
  s.connect(f).connect(g).connect(o.dest||sndBus()); s.start(t,Math.random()*1.5); s.stop(t+d+.05); }
// a short "voice" : two formant bands over a buzzy tone, the way PS2 games said "hmm" or "hey" under a subtitle (17.3)
const VOICES={hero:{f:110,f1:500,f2:1000},man:{f:120,f1:600,f2:1100},woman:{f:210,f1:800,f2:1500},old:{f:95,f1:450,f2:900},deep:{f:70,f1:380,f2:760},goblin:{f:260,f1:1000,f2:2400},crier:{f:135,f1:700,f2:1250}};
function voice(kind='man',len=.32,shape='hm',delay=0){ if(!AC) return; const V=VOICES[kind]||VOICES.man, t=AC.currentTime+delay;
  const o=AC.createOscillator(); o.type='sawtooth'; const p=V.f*(.94+Math.random()*.12); o.frequency.setValueAtTime(p,t);
  o.frequency.linearRampToValueAtTime(p*(shape==='hey'?1.25:shape==='laugh'?1.1:.88),t+len);
  const g=AC.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(shape==='hm'?.05:.07,t+.03); g.gain.exponentialRampToValueAtTime(.0001,t+len);
  const out=sndBus(); for(const [ff,q] of [[V.f1*(shape==='hm'?.6:1),6],[V.f2,8]]){ const b=AC.createBiquadFilter(); b.type='bandpass'; b.frequency.value=ff; b.Q.value=q; o.connect(b).connect(g); }
  if(shape==='laugh'){ const am=AC.createOscillator(), ag=AC.createGain(); am.frequency.value=7; ag.gain.value=.035; am.connect(ag).connect(g.gain); am.start(t); am.stop(t+len+.05); }
  g.connect(out); o.start(t); o.stop(t+len+.05); }

// ---------- the list of 17.2
const SURF={stone:{f:1900,q:1.4,v:.07,d:.06},wood:{f:700,q:2.2,v:.09,d:.08,tone:180},mud:{f:420,q:.7,v:.08,d:.12},snow:{f:3200,q:.5,v:.06,d:.14},water:{f:1100,q:.6,v:.08,d:.16},grass:{f:2600,q:.6,v:.045,d:.09}};
const NEW_SFX={
  // the hero
  step(s='stone',run=false){ const S2=SURF[s]||SURF.stone, k=run?1.25:1; noise(S2.d,{v:S2.v*k,freq:S2.f*(.85+Math.random()*.3),q:S2.q}); if(S2.tone) tone(S2.tone*(.9+Math.random()*.2),.05,{type:'triangle',v:.025*k});
    if(s==='water') noise(.2,{v:.04,freq:600,to:1800,delay:.03}); if(s==='snow') noise(.1,{v:.03,freq:5200,type:'highpass',delay:.04}); },
  breath(){ noise(.42,{v:.035,freq:900,q:.5,attack:.12}); noise(.36,{v:.025,freq:1300,q:.5,attack:.1,delay:.5}); },
  roll(){ noise(.38,{v:.09,freq:500,to:1600,q:.6,attack:.05}); noise(.16,{v:.06,freq:300,type:'lowpass',delay:.3}); },
  grunt(){ voice('hero',.22,'hm'); noise(.08,{v:.05,freq:400}); },
  whistleNote(f,d=.3,delay=0){ tone(f*2,d,{v:.03,vib:5.5,vibD:.008,attack:.04,delay}); noise(d,{v:.006,freq:f*2,q:12,delay}); },
  mask(){ noise(.6,{v:.05,freq:500,q:3,attack:.2}); tone(90,.5,{type:'sawtooth',v:.01,lp:300}); },
  // the weapons (12.2) : three flesh, two metal, two stone
  impact(kind='flesh',n=0){ if(kind==='flesh'){ noise(.12,{v:.16,freq:[500,380,650][n%3],q:.9}); tone([120,95,140][n%3],.1,{type:'triangle',v:.05,slide:.6}); }
    else if(kind==='metal'){ tone([1650,2210][n%2],.35,{type:'triangle',v:.04,slide:.98}); tone([2470,3120][n%2],.25,{v:.025}); noise(.05,{v:.12,freq:4000,q:2}); }
    else { noise(.16,{v:.14,freq:[260,340][n%2],q:.8}); noise(.05,{v:.08,freq:2400,q:1.5}); } },
  sawAxe(d=1.2){ tone(48,d,{type:'sawtooth',v:.06,lp:900,vib:28,vibD:.06}); tone(96,d,{type:'square',v:.025,lp:1400}); noise(d,{v:.05,freq:2200,q:.7}); },
  crossbow(){ noise(.05,{v:.12,freq:1800,q:2}); tone(220,.18,{type:'triangle',v:.04,slide:.5}); noise(.3,{v:.04,freq:3000,to:900,delay:.03}); },
  nailgun(){ noise(.04,{v:.15,freq:3000,q:1}); tone(900,.04,{type:'square',v:.03,slide:.4}); noise(.05,{v:.06,freq:600,delay:.05}); },
  whip(){ noise(.22,{v:.05,freq:400,to:3500,q:.6,attack:.15}); noise(.04,{v:.2,freq:4200,q:1.4,delay:.2}); },
  shock(){ for(let i=0;i<6;i++) noise(.03,{v:.08,freq:2500+Math.random()*3000,q:4,delay:i*.03}); tone(60,.25,{type:'square',v:.03}); },
  // the sewing (11.3 machines)
  scissors(){ noise(.05,{v:.08,freq:5200,q:3}); noise(.05,{v:.07,freq:4300,q:3,delay:.12}); },
  treadle(n=6){ for(let i=0;i<n;i++){ noise(.04,{v:.06,freq:1500,q:2,delay:i*.32}); tone(70,.12,{type:'triangle',v:.02,delay:i*.32+.12}); } },
  electricMachine(n=12){ for(let i=0;i<n;i++) noise(.025,{v:.05,freq:2200,q:3,delay:i*.11}); tone(120,n*.11,{type:'sawtooth',v:.012,lp:500}); },
  industrialMachine(n=24){ for(let i=0;i<n;i++) noise(.02,{v:.05,freq:2800,q:3,delay:i*.055}); tone(180,n*.055,{type:'square',v:.012,lp:700}); },
  stamp(){ noise(.08,{v:.2,freq:300,q:.7}); tone(80,.12,{type:'triangle',v:.06,slide:.5}); },
  doneBell(){ tone(1318,1.4,{type:'sine',v:.05}); tone(1975,1,{v:.02}); tone(2637,.6,{v:.012}); },
  // the town
  crier(){ voice('crier',.5,'hey'); voice('crier',.4,'hm',.6); voice('crier',.55,'hey',1.1); tone(523,.5,{type:'triangle',v:.02,delay:0}); },
  neon(d=1.5){ tone(120,d,{type:'sawtooth',v:.012,lp:2500}); for(let i=0;i<4;i++) noise(.05,{v:.04,freq:4000,q:5,delay:Math.random()*d}); },
  drone(d=2){ tone(210,d,{type:'sawtooth',v:.02,lp:1600,vib:12,vibD:.02}); tone(213,d,{type:'square',v:.008,lp:1200}); },
  dog(){ tone(520,.12,{type:'sawtooth',v:.04,lp:1400,slide:.7}); tone(480,.12,{type:'sawtooth',v:.04,lp:1400,slide:.7,delay:.22}); },
  agatheBell(){ for(let i=0;i<5;i++){ tone(1568,.5,{v:.05,delay:i*.14}); tone(2349,.3,{v:.02,delay:i*.14}); } },
  laugh(){ voice('man',.6,'laugh'); voice('woman',.5,'laugh',.15); },
  murmur(d=3){ for(let i=0;i<Math.round(d*3);i++) voice(pick(['man','woman','old']),R(.15,.35),'hm',Math.random()*d); },
  // the nature
  owl(){ tone(392,.35,{v:.03,attack:.05,slide:.92}); tone(370,.6,{v:.03,attack:.05,delay:.5,slide:.9}); },
  farHowl(){ tone(330,1.8,{v:.018,attack:.3,slide:1.35,vib:5}); tone(332,1.6,{v:.012,attack:.3,delay:.12,slide:1.3}); },
  bubble(){ tone(R(180,320),.12,{v:.04,slide:2.2}); },
  iceCrack(){ noise(.05,{v:.15,freq:3600,q:2}); noise(.4,{v:.05,freq:900,to:300,delay:.04}); },
  wave(){ noise(2.6,{v:.07,freq:500,to:1400,type:'lowpass',attack:1.1}); },
  gull(){ tone(1400,.25,{type:'triangle',v:.025,slide:.7}); tone(1300,.3,{type:'triangle',v:.02,slide:.65,delay:.3}); },
  drip(){ tone(R(1200,2000),.08,{v:.03,slide:.5}); },
  thunder(){ noise(3,{v:.2,freq:120,type:'lowpass',attack:.05}); noise(.3,{v:.12,freq:900,q:.5}); },
  glassBreak(){ for(let i=0;i<10;i++){ tone(R(2500,6000),R(.1,.5),{type:'triangle',v:.02,delay:Math.random()*.4}); } noise(.4,{v:.12,freq:5000,q:.5}); },
  rumble(d=3){ noise(d,{v:.25,freq:90,type:'lowpass',attack:.3}); tone(40,d,{type:'sawtooth',v:.04,lp:120}); },
  beastCry(){ tone(140,1.2,{type:'sawtooth',v:.05,lp:900,slide:.6,vib:9,vibD:.05}); tone(95,1.4,{type:'sawtooth',v:.04,lp:700,slide:.7,delay:.1}); noise(1,{v:.06,freq:700,q:2}); },
  arrow(){ noise(.35,{v:.06,freq:2500,to:900,q:1}); noise(.06,{v:.14,freq:600,delay:.36}); },
  door(){ noise(.25,{v:.3,freq:180,type:'lowpass'}); noise(.1,{v:.12,freq:1200,delay:.02}); tone(60,.3,{type:'triangle',v:.06}); },
  firework(){ tone(R(300,600),.5,{v:.02,slide:3}); noise(.5,{v:.12,freq:600,type:'lowpass',delay:.6}); for(let i=0;i<8;i++) noise(.04,{v:.03,freq:4000,q:3,delay:.7+Math.random()*.6}); },
  // the interface
  click(){ tone(1800,.02,{type:'square',v:.02}); },
  bagOpen(){ noise(.25,{v:.05,freq:1200,q:.6,attack:.05}); },
  bagClose(){ noise(.18,{v:.05,freq:900,q:.6,attack:.03}); },
  coins(n=4){ for(let i=0;i<n;i++){ tone(R(2600,3400),.12,{type:'triangle',v:.03,delay:i*.07}); tone(R(4200,5000),.08,{v:.015,delay:i*.07}); } },
  rarityRise(r=3){ for(let i=0;i<6+r;i++) tone(330*Math.pow(1.122,i),.25,{type:'triangle',v:.025,delay:i*.07}); },
  teleport(){ noise(.9,{v:.08,freq:300,to:4000,q:3,attack:.2}); tone(220,.9,{v:.02,slide:3}); },
  guardWhistle(){ tone(2900,.35,{v:.05,vib:30,vibD:.03}); tone(2900,.22,{v:.05,vib:30,vibD:.03,delay:.45}); },
  // voice sounds under the subtitles (17.3)
  hm(k='man'){ voice(k,.3,'hm'); }, hey(k='man'){ voice(k,.22,'hey'); }, chuckle(k='man'){ voice(k,.5,'laugh'); },
};
for(const [k,f] of Object.entries(NEW_SFX)) SFX[k]=function(...a){ sndLog(k); return f.apply(this,a); };

// ---------- the footsteps, the running breath, the roll, the grunts and the coins : heard without anyone calling them
// the ground under a point (later biomes wrap this : snow in the Whitepeaks, mud in the Mire)
function surfaceAt(p){ const z=zoneName(p); if(hAt(p.x,p.z)<.35) return 'water'; if(Math.hypot(p.x-PIER.x,p.z-PIER.z)<9) return 'wood';
  if(z==='YOUR CAVE'||z==='THE CASTLE'||z==='IRONROOT HOLD'||z==='THE LOW'||z==='THE HIGH STREET'||z==='MARKET TOWN') return 'stone';
  if(z==='BLACKWOOD') return 'mud'; return 'grass'; }
const FOOT={d:0,last:null,run:0,breathT:0,roll:null,money:null};
function soundTick(dt){ if(!player||GAME.state!=='play') return; const p=player.pos;
  if(FOOT.money===null) FOOT.money=S.money; if(S.money>FOOT.money&&!cam.cine) SFX.coins(Math.min(8,2+Math.round((S.money-FOOT.money)/10))); FOOT.money=S.money;
  if(player.roll&&player.roll!==FOOT.roll) SFX.roll(); FOOT.roll=player.roll;
  if(!FOOT.last){ FOOT.last=p.clone(); return; } const mv=Math.hypot(p.x-FOOT.last.x,p.z-FOOT.last.z); FOOT.last.copy(p);
  if(cam.cine||player.dead||(player.airF||0)>0||mv>2||mv<.0005){ FOOT.run=Math.max(0,FOOT.run-dt); return; }
  const sp=mv/Math.max(dt,1e-4), run=sp>5.2; FOOT.d+=mv; const stride=run?1.55:1.05;
  if(FOOT.d>stride){ FOOT.d=0; SFX.step(surfaceAt(p),run); }
  FOOT.run=run?FOOT.run+dt:Math.max(0,FOOT.run-dt*2); FOOT.breathT-=dt; if(FOOT.run>3.5&&FOOT.breathT<=0){ FOOT.breathT=1.1; SFX.breath(); } }
{ const _hp=hurtPlayer; hurtPlayer=function(...a){ const r=_hp.apply(this,a); if(r) SFX.grunt(); return r; }; }

// ---------- the ambience beds (17.2 "the nature" and "the town") : looping noise per place, plus random calls
function ambBed(type,freq,q){ const s=AC.createBufferSource(); s.buffer=sndNoiseBuf(); s.loop=true; const f=AC.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q; const g=AC.createGain(); g.gain.value=0; s.connect(f).connect(g).connect(sndBus()); s.start(); return {g,f}; }
function ambStart(){ if(!AC||SND.amb) return; SND.amb={crowd:ambBed('bandpass',700,1.2),insects:ambBed('bandpass',5200,6),waves:ambBed('lowpass',420,.7),wind:ambBed('bandpass',600,.6),storm:ambBed('lowpass',900,.5),t:0,oneT:3};
  // the crowd mutters : an amplitude wobble ; the insects pulse
  const lfo=(b,hz,amt)=>{ const o=AC.createOscillator(), g=AC.createGain(); o.frequency.value=hz; g.gain.value=amt; o.connect(g).connect(b.f.frequency); o.start(); };
  lfo(SND.amb.crowd,.6,250); lfo(SND.amb.waves,.09,260); lfo(SND.amb.wind,.13,300); }
const AMB_TARGET={crowd:0,insects:0,waves:0,wind:.012,storm:0};
function ambTick(dt){ if(!AC) return; if(!SND.amb) ambStart(); const A=SND.amb, p=player.pos, z=zoneName(p), night=smooth(S.nightK);
  const town=z==='THE LOW'||z==='MARKET TOWN'||z==='THE HIGH STREET', coast=p.z>60&&Math.abs(p.x)<120;
  AMB_TARGET.crowd=town&&!night?.05:town?.012:0; AMB_TARGET.insects=!town&&z!=='YOUR CAVE'?.006+.012*night:0; AMB_TARGET.waves=coast?.06:0;
  AMB_TARGET.wind=z==='YOUR CAVE'?.004:p.y>60?.05:.012; if(STORY&&STORY.storm) AMB_TARGET.storm=.12; else AMB_TARGET.storm=0;
  for(const k of ['crowd','insects','waves','wind','storm']) A[k].g.gain.setTargetAtTime(cam.cine&&k!=='storm'?AMB_TARGET[k]*.5:AMB_TARGET[k],AC.currentTime,.8);
  A.oneT-=dt; if(A.oneT>0||GAME.state!=='play') return; A.oneT=R(5,12);
  if(z==='BLACKWOOD'&&night>.5) (Math.random()<.5?SFX.owl:SFX.farHowl)();
  else if(z==='YOUR CAVE') SFX.drip();
  else if(coast&&!night) Math.random()<.6?SFX.gull():SFX.dog();
  else if(town&&night>.5&&Math.random()<.3) SFX.dog();
  else if(!town&&night>.5&&Math.random()<.35) SFX.farHowl(); }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); soundTick(dt); if(GAME.state==='play') ambTick(dt); }; }
// sewing gets its own machine sound and the bell when the piece is done (17.2 "la couture")
{ const _sew=sew; sew=function(i){ const was=UI.sewOpen, n=S.pieces.length; _sew(i); if(was&&!UI.sewOpen){ SFX.scissors(); SFX.treadle(4); setTimeout(()=>{ if(S.pieces.length>n){ SFX.stamp(); SFX.doneBell(); } },1550); } }; }

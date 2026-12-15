// ===================== 10 COMBAT : the hero's controller, the fists, the roll and its i-frames, the stamina, the lock-on, the camera
// Design document, sections 10.9 and 00.12. Every number comes from data/combat.json : change the feel there, not here.
// The hero's logic runs at a fixed 60 steps per second (stepPlayer), so an i-frame window is the same on every computer.
const CB=DATA.combat, STEP=1/CB.tick_rate_hz, ST=CB.stamina, MV=CB.movement, LK=CB.lock_on, HR=CB.hit_reactions, HF=CB.hit_feel, HERO_R=CB.capsule.radius_m;
// one punch = startup, active, recovery (10.9.5). With the fists' attack speed of 2.0 : 9 + 5 + 16 = 30 frames
const PUNCH=(()=>{ const P=CB.attack_phases_pct, total=Math.round(60/CB.fists.attack_speed), startup=Math.round(total*P.startup/100), active=Math.round(total*P.active/100), recovery=total-startup-active;
  return {total,startup,active,recovery,chain:startup+active,rollCancel:startup+active+Math.round(recovery*P.roll_cancel_from_recovery_pct/100)}; })();
// a hit lasts 60 / attack speed frames (10.9.3) : the weapon and the clothes change it (section 10.1)
function setPunchSpeed(va){ const P=CB.attack_phases_pct, total=Math.round(60/Math.max(.3,va)), startup=Math.round(total*P.startup/100), active=Math.max(1,Math.round(total*P.active/100)), recovery=total-startup-active;
  Object.assign(PUNCH,{total,startup,active,recovery,chain:startup+active,rollCancel:startup+active+Math.round(recovery*P.roll_cancel_from_recovery_pct/100)}); }
const JUMP_N=Math.round(MV.jump_air_time_s*CB.tick_rate_hz);   // a jump lasts 36 frames (10.9.4)
// the charged hit (hold the click 1 s, 10.9.5) : 6 frames startup, 8 active, 40 recovery. No chaining out of it, a roll after 20 frames of recovery
const CH=CB.charged_attack, CHARGED={total:CH.startup+CH.active+CH.recovery,startup:CH.startup,active:CH.active,recovery:CH.recovery,chain:CH.startup+CH.active,
  rollCancel:CH.startup+CH.active+CH.roll_cancel_after_recovery_frames,chainFrom:CH.startup+CH.active+CH.roll_cancel_after_recovery_frames};
// st : 'free' | 'roll' | 'atk' | 'flinch' | 'jump' | 'charge'   hold : the left click ('down', 'up' = just let go, 'drag' = it was a camera drag)   f : frames spent in that state   buf : the last key pressed, kept a few frames   airF : frames in the air (0 = on the ground)
Object.assign(player,{st:'free',f:0,stam:ST.max,stamWait:0,exhausted:false,iframe:false,roll:null,rdx:0,rdz:0,swing:null,buf:null,vx:0,vz:0,back:false,hop:0,airF:0,jsp:0,combo:0,hold:null,heldF:0,
  lock:null,lockLost:0,prev:player.pos.clone(),vis:player.pos.clone(),safe:player.pos.clone(),safeF:0,hitTimes:[],fightT:0,acc:0});
const SAFETY_LOG=[];
const _lp=V3(), _lq=V3(), _ct=V3(), _cl=V3();

// ---------- stamina (10.9.1) : an action starts as long as there is some left ; at 0 you are winded until a little comes back
function spendStamina(n){ player.stam-=n; player.stamWait=ST.regen_delay_frames;
  if(player.stam<=0){ player.stam=0; player.exhausted=true; player.stamWait=ST.exhausted_delay_frames; } }
function canAct(){ return player.stam>0&&!player.exhausted&&!heroStopped(); }
function rollKind(){ const pct=heroSpeedPct(); for(const k of['light','normal','heavy']) if(pct>=CB.roll[k].min_speed_pct) return CB.roll[k]; return CB.roll.heavy; }

// ---------- input : a press is remembered for 12 frames, so a roll or a punch asked a little early still comes out (10.9.2)
function heroBusy(){ return !!(UI.dlg||UI.sewOpen||cam.cine)||GAME.state!=='play'; }
function pressAttack(){ if(heroBusy()||player.dead) return; initAudio(); player.buf={a:'atk',f:CB.input_buffer_frames}; }
function pressRoll(){ if(heroBusy()||player.dead) return; initAudio(); player.buf={a:'roll',f:CB.input_buffer_frames}; }
function pressJump(){ if(heroBusy()||player.dead) return; initAudio(); player.buf={a:'jump',f:CB.input_buffer_frames}; }
let wQuiet=0, wArm=false;   // time of the last wheel event, or of the last lock ; wArm : this wheel gesture can still change target
{ const cv=renderer.domElement; let lx=0, ly=0, fAcc=0, fWin=0, fLast=0, wLast=0;
  cv.addEventListener('mousedown',e=>{ initAudio();
    if(e.button===1){ e.preventDefault(); if(!heroBusy()) toggleLock(); return; }   // wheel click : lock on / let go
    cam.dragging=true; cam.moved=0; lx=e.clientX; ly=e.clientY; if(e.button===0){ player.hold='down'; player.heldF=0; } });
  addEventListener('blur',()=>{ player.hold=null; cam.dragging=false; });
  cv.addEventListener('auxclick',e=>e.preventDefault());
  addEventListener('mousemove',e=>{ if(!cam.dragging) return; const dx=e.clientX-lx, dy=e.clientY-ly; lx=e.clientX; ly=e.clientY; cam.moved+=Math.abs(dx)+Math.abs(dy);
    if(player.hold==='down'&&cam.moved>=(player.st==='charge'?60:6)) player.hold='drag';   // the mouse moved : it is a camera drag, not a held click
    if(player.lock){ // locked : the mouse does not turn the camera, but a sharp flick left or right changes target
      const now=performance.now(); if(now-fWin>100){ fWin=now; fAcc=0; } fAcc+=dx;
      if(Math.abs(fAcc)>LK.flick_threshold_px_per_s*.1&&now-fLast>350){ fLast=now; switchLock(fAcc>0?1:-1); fAcc=0; } return; }
    cam.yaw-=dx*.0055; cam.pitch=clamp(cam.pitch+dy*.004,-.05,1.1); cam.lastDrag=GAME.t; });
  addEventListener('mouseup',e=>{ if(e.button===0){ if(cam.dragging&&cam.moved<6&&GAME.state==='play'&&player.st!=='charge') pressAttack(); player.hold=player.hold==='down'?'up':null; } cam.dragging=false; });
  cv.addEventListener('wheel',e=>{ if(player.lock){ const now=performance.now(); if(now-wQuiet>160) wArm=true; wQuiet=now;   // one wheel gesture = one change : a trackpad keeps sending wheel events for a second, and its first one is often too small to count
      if(wArm&&now-wLast>280&&Math.abs(e.deltaY)>2){ wArm=false; wLast=now; switchLock(e.deltaY<0?1:-1); } return; }
    cam.dist=clamp(cam.dist+e.deltaY*.006,3.2,13); },{passive:true}); }
function onKey(code){ initAudio();
  if(code==='KeyI'){ toggleStats(); return; }
  if(code==='KeyH'){ useBandage(); return; }
  if(code==='F3'){ setLook(!LOOK.on); msg(LOOK.on?'Old PS2 materials · round shadows':'Modern materials · soft shadows',1.6); return; }
  if(code==='F2'){ setPS2(!PS2.on); msg(PS2.on?'PS2 picture · 448 lines':'Sharp picture',1.6); return; }
  if(GAME.state==='cards') return;
  if(code==='KeyT'){ S.nightTarget=S.nightTarget>.5?0:1; S.autoNight=false; msg(S.nightTarget?'Night falls…':'Back to mauve dusk.',1.4); return; }
  if(GAME.state!=='play') return;
  if(UI.dlg){ if(code==='KeyE'||code==='Space'||code==='Enter') nextLine(); return; }
  if(UI.sewOpen){ if(code==='Escape'||code==='KeyE') closeSew(); if(code==='Digit1') sew(0); if(code==='Digit2') sew(1); if(code==='Digit3') sew(2); if(code==='Digit4') sew(3); if(code==='Digit5') sew(4); if(code==='Digit6') sew(5); return; }
  if(cam.cine) return;
  if(code==='KeyE'&&CUR_I){ CUR_I.act(); return; }
  if(code==='Space') pressJump();
  if(code==='KeyQ') pressRoll();
  if(code==='KeyX') toggleLock(); }

// ---------- starting a roll, a jump or a punch (returns false when the hero is out of breath)
function startAction(a,I){ if(player.airF>0) return false;   // in the air nothing starts, even after a hit taken during the jump : no roll, no punch, no invincibility up there (10.9.4)
  const u=player.g.userData; player.buf=null;
  if(!canAct()){ if(GAME.t-(player.windedT||-9)>.5){ player.windedT=GAME.t; beep(140,.09,'sine',.03,0,.7); } return false; }
  if(a==='roll'){
    if(I.ml>0){ const R=rollKind(); player.roll=R; player.rdx=I.mx; player.rdz=I.mz; player.h=Math.atan2(I.mx,I.mz); spendStamina(R.stamina); u.rollD=R.total_frames*STEP; u.rT=null; u.rollT=u.rollD; }
    else { // no direction : a short hop back, still facing the same way
      player.roll={...CB.roll.backstep,hop:.16}; player.rdx=-Math.sin(player.h); player.rdz=-Math.cos(player.h); spendStamina(ST.cost_backstep); u.rollT=0; }
    player.st='roll'; player.f=0; player.swing=null; u.swingT=0; u.atkT=null; noiseBurst(.15,.08,600); }
  else if(a==='jump'){ if(player.airF>0) return false;   // 1.2 m high, 0.6 s in the air, no invincibility (10.9.4)
    spendStamina(ST.cost_jump); player.st='jump'; player.f=0; player.airF=1; player.jsp=Math.hypot(player.vx,player.vz); player.swing=null; u.swingT=0; u.atkT=null; u.rollT=0; noiseBurst(.06,.05,900); }
  else { // a normal attack is a chain of 3 hits : the 3rd does 130 %. A hit thrown while getting up from a roll does 120 % (10.3)
    const from=player.st, n=from==='atk'?player.combo%CB.combo.hits+1:1, mult=n===CB.combo.hits?CB.combo.third_hit_mult:from==='roll'?CB.combo.roll_attack_mult:1; player.combo=n;
    spendStamina(ST.cost_light_attack.fists); player.st='atk'; player.f=0; player.swing={hit:new Set(),mult,big:n===CB.combo.hits,roll:from==='roll'}; u.swingT=u.swingD=PUNCH.total*STEP/1.55; SFX.punch(); }
  return true; }
function startCharged(){ const u=player.g.userData; if(!canAct()) return; spendStamina(ST.cost_charged_attack); player.st='atk'; player.f=0; player.combo=0;
  player.swing={hit:new Set(),mult:CH.damage_mult,big:true,charged:true,P:CHARGED}; u.swingT=u.swingD=Math.round((CH.startup+2)/.31)*STEP/1.55; SFX.punch(); noiseBurst(.12,.07,300); }
// the fist gathers embers while the click is held ; brighter when the charge is ready
function chargeFx(full){ const u=player.g.userData; if(!u.hands||Math.random()>(full?.85:.3)) return; u.hands[1].getWorldPosition(_lq);
  GLOWP.spawn(_lq.x+RS(-.12,.12),_lq.y+RS(-.1,.1),_lq.z+RS(-.12,.12),RS(-.3,.3),RS(.2,.7),RS(-.3,.3),.35,full?.085:.05,COL(full?0xffe0a0:0xc89a5a).multiplyScalar(full?2.2:1.3),1,0,0,1); }
// small steps, so a fast move (the roll) never goes through a thin wall ; the sea stops you.
// Step 4 (design document 00.12) : ground steeper than 45 degrees cannot be climbed, but a step of 0.3 m or less can.
// A refused step tries its x part, then its z part, so the hero slides along a slope instead of sticking to it
const SLOPE_MAX=Math.tan((MV.slope_max_deg??45)*Math.PI/180), STEP_MAX=MV.step_max_m??.3;   // rise per metre ; the highest step climbed without a slope (data/combat.json)
function slopeOK(x0,z0,x1,z1){ const h0=hAt(x0,z0), run=Math.hypot(x1-x0,z1-z0); if(run<1e-6||hAt(x1,z1)-h0<=run*SLOPE_MAX) return true;
  const k=.6/run; return hAt(x0+(x1-x0)*k,z0+(z1-z0)*k)-h0<=STEP_MAX; }
function moveHero(dx,dz){ const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2)), sx=dx/n, sz=dz/n;
  for(let i=0;i<n;i++){ const ox=player.pos.x, oz=player.pos.z;
    let mx=sx, mz=sz; if(!slopeOK(ox,oz,ox+mx,oz+mz)){ if(sx&&slopeOK(ox,oz,ox+sx,oz)) mz=0; else if(sz&&slopeOK(ox,oz,ox,oz+sz)) mx=0; else continue; }
    player.pos.x+=mx; player.pos.z+=mz; collide(player.pos,HERO_R);
    if(hAt(player.pos.x,player.pos.z)<-.35){ player.pos.x=ox; player.pos.z=oz; } } }
// The same net for the creatures (design document, section 00) : a creature that leaves the world, or whose position breaks (NaN), goes back to where it was born.
function creatureNet(c){ const p=c.pos; if(c.dead) return; if(!c.netHome){ if(Number.isFinite(p.x+p.y+p.z)) c.netHome=p.clone(); return; }
  if(p.x>WX0+2&&p.x<WX1-2&&p.z>WZ0+2&&p.z<WZ1-2&&Number.isFinite(p.y)) return;   // a NaN fails these tests, so it is caught too
  console.warn('[SDF safety net] a '+(c.bk||c.kind)+' left the world : it is put back where it was born'); SAFETY_LOG.push({t:GAME.t,why:'creature '+(c.bk||c.kind),x:p.x,z:p.z});
  p.copy(c.netHome); p.y=hAt(p.x,p.z); if(c.vel) c.vel.set(0,0,0); if(!Number.isFinite(c.h)) c.h=0; if(!Number.isFinite(c.speed)) c.speed=0; c.g.position.copy(p); }
function safetyNet(why){ console.warn('[SDF safety net] '+why+' : the hero is put back at his last safe spot'); SAFETY_LOG.push({t:GAME.t,why,x:player.pos.x,z:player.pos.z});
  player.pos.copy(player.safe); player.prev.copy(player.safe); player.vx=player.vz=0; player.st='free'; player.f=0; }

// ---------- one step of the hero : 1/60 s
function stepPlayer(){ const u=player.g.userData, dt=STEP; player.prev.copy(player.pos);
  if(player.stamWait>0) player.stamWait--; else if(player.stam<ST.max) player.stam=Math.min(ST.max,player.stam+ST.regen_per_s*dt);
  if(player.exhausted&&player.stam>=ST.exhausted_recover_at) player.exhausted=false;
  if(player.fightT>0) player.fightT-=dt;
  if(player.dead){ Object.assign(player,{st:'free',f:0,iframe:false,buf:null,vx:0,vz:0,speed:0,swing:null,back:false,hop:0,airF:0,hold:null,heldF:0,stam:ST.max,stamWait:0,exhausted:false}); u.rollT=0; u.rT=null; u.charge=false; if(player.lock) setLock(null); return; }
  if(player.airF>0&&++player.airF>JUMP_N){ player.airF=0; if(player.st==='jump'){ player.st='free'; player.f=0; } noiseBurst(.07,.06,240); }   // he lands
  const busy=heroBusy(); let ix=0, iz=0;
  if(busy) player.buf=player.hold=null; else if(player.hold==='down'&&(player.st==='free'||player.st==='charge')) player.heldF++;   // the held click only counts while he stands free or charges
  if(player.hold==='up'&&player.st!=='charge') player.hold=null;
  if(!busy){ if(K('KeyW')||K('ArrowUp')) iz+=1; if(K('KeyS')||K('ArrowDown')) iz-=1; if(K('KeyA')) ix+=1; if(K('KeyD')) ix-=1; }
  stepLock(dt);
  // the stick : seen from the camera, or around the target when locked (W = towards it, A and D = circle it)
  const T=player.lock; let tx=0, tz=0;
  if(T){ tx=T.pos.x-player.pos.x; tz=T.pos.z-player.pos.z; const d=Math.hypot(tx,tz); if(d>1e-3){ tx/=d; tz/=d; } else { tx=Math.sin(player.h); tz=Math.cos(player.h); } }
  const fx=T?tx:Math.sin(cam.yaw), fz=T?tz:Math.cos(cam.yaw);
  let mx=fx*iz+fz*ix, mz=fz*iz-fx*ix; const ml=Math.hypot(mx,mz); if(ml>0){ mx/=ml; mz/=ml; }
  if(MOVE_FLIP){ mx=-mx; mz=-mz; }   // a Spore Huffer's colour cloud (29b_isles.js)
  const I={mx,mz,ml};
  let b=player.buf; if(b&&--b.f<0) b=player.buf=null;
  player.f++; player.iframe=false; player.back=false; player.hop=0;
  let want=0, face=null, steer=1;
  if(player.st==='roll'){ const R=player.roll, f=player.f, mvF=R.cancel_frame?R.cancel_frame-1:R.total_frames-4, ease=k=>1-(1-k)*(1-k);
    player.iframe=f>=R.iframes_start&&f<R.iframes_start+R.iframes_count;                     // the hits go through him
    const ds=R.distance_m*(ease(Math.min(1,f/mvF))-ease(Math.min(1,(f-1)/mvF)));
    moveHero(player.rdx*ds,player.rdz*ds); player.vx=player.rdx*ds/dt; player.vz=player.rdz*ds/dt;
    if(R.hop) player.hop=Math.sin(Math.min(1,f/R.total_frames)*Math.PI)*R.hop;
    u.rollT=R.hop?0:Math.max(0,(R.total_frames-f)*dt);
    if(b&&f>=(R.cancel_frame||R.total_frames)&&startAction(b.a,I)){ /* chained : another roll or a punch */ }
    else if(f>=R.total_frames){ player.st='free'; player.f=0; player.vx=player.vz=0; } }
  else if(player.st==='atk'){ const f=player.f, P=player.swing.P||PUNCH;                                     // a punch commits you : you stay planted
    if(f<=P.startup){ if(T) face=Math.atan2(tx,tz); else if(ml>0) face=Math.atan2(mx,mz); }
    else if(f<=P.chain) strike(player.swing);
    if(b&&f>(P.chainFrom||P.chain)&&(b.a==='atk'||f>=P.rollCancel)) startAction(b.a,I);
    if(player.st==='atk'&&player.f>=P.total){ player.st='free'; player.f=0; } }
  else if(player.st==='flinch'){ if(b&&b.a==='roll'&&player.f>=HR.flinch_roll_cancel_frame) startAction('roll',I);
    if(player.st==='flinch'&&player.f>=HR.flinch_frames){ player.st='free'; player.f=0; } }
  else if(player.st==='jump'){ /* in the air : nothing starts, a press waits for the landing */ }
  else if(player.st==='charge'){ // the click is held : he winds up, planted. A roll cancels it. Let go after 1 s = the charged hit, sooner = a normal punch
    if(T) face=Math.atan2(tx,tz); else if(ml>0) face=Math.atan2(mx,mz);
    if(b&&b.a==='roll'){ if(startAction('roll',I)) player.heldF=0; }   // the roll cancels the charge : it starts again from zero
    else if(player.hold==='down'){ const full=player.heldF>=CH.hold_frames; chargeFx(full); if(player.heldF===CH.hold_frames){ beep(740,.09,'triangle',.03); beep(1110,.12,'triangle',.02,.05); } }
    else { const tap=player.hold==='up', full=tap&&player.heldF>=CH.hold_frames; player.hold=null; player.st='free'; player.f=0; if(full) startCharged(); else if(tap) startAction('atk',I); } }
  else if(player.hold==='down'&&player.heldF>=CH.windup_after_frames&&canAct()&&!b&&player.airF===0){ player.st='charge'; player.f=0; player.heldF=CH.windup_after_frames; }
  else if(!(b&&startAction(b.a,I))){ const vit=heroSpeedPct()/100, sprint=ml>0&&(K('ShiftLeft')||K('ShiftRight'))&&canAct();
    if(ml>0){ const mAng=Math.atan2(mx,mz);
      if(sprint){ want=MV.run_mps*vit; face=mAng; spendStamina(ST.cost_sprint_per_s*dt); }   // running breaks the face-off
      else if(T){ const tAng=Math.atan2(tx,tz), off=angDiff(mAng,tAng), fwd=mx*tx+mz*tz; player.back=fwd<-.5;
        want=MV.walk_mps*vit*(fwd>.7?1:LK.strafe_speed_pct/100);
        face=tAng+(player.back?(off>0?off-Math.PI:off+Math.PI):off)*.4; }                    // he faces the target, the hips turn a little into the step
      else { want=MV.walk_mps*vit; face=mAng; } }
    else if(T) face=Math.atan2(tx,tz); }
  if(player.airF>0&&player.st!=='flinch'){ // in the air he keeps the speed he took off with (none left after a hit), and steers with 30 % of the control he has on the ground
    if(ml>0){ want=Math.max(player.jsp,MV.walk_mps*.5); face=Math.atan2(mx,mz); steer=MV.air_control_pct/100; } else steer=0; }
  if(player.airF>0){ const k=player.airF/JUMP_N; player.hop=4*MV.jump_height_m*k*(1-k); }
  // velocity : full speed in 0.15 s, stopped in 0.10 s, so the hero never slides
  if(player.st!=='roll'){ if(steer>0){ const tvx=mx*want, tvz=mz*want, sp=Math.hypot(player.vx,player.vz), braking=want<=0||player.vx*tvx+player.vz*tvz<0;
      const rate=(braking?MV.run_mps/(MV.decel_time_s*60):Math.max(want,sp)/(MV.accel_time_s*60))*steer;
      const dvx=tvx-player.vx, dvz=tvz-player.vz, dl=Math.hypot(dvx,dvz);
      if(dl<=rate){ player.vx=tvx; player.vz=tvz; } else { player.vx+=dvx/dl*rate; player.vz+=dvz/dl*rate; } }
    if(player.vx||player.vz) moveHero(player.vx*dt,player.vz*dt); }
  if(face!=null){ const turn=MV.turn_speed_deg_per_s*Math.PI/180*dt*steer; player.h+=clamp(angDiff(face,player.h),-turn,turn); }
  // the world always wins : walls push back (also after a creature shoved him), the edge of the map, the ground
  collide(player.pos,HERO_R);
  player.pos.x=clamp(player.pos.x,WX0+8,WX1-8); player.pos.z=clamp(player.pos.z,WZ0+8,WZ1-8);
  if(!(isFinite(player.pos.x)&&isFinite(player.pos.z))) safetyNet('his position is not a number');
  player.pos.y=Math.max(hAt(player.pos.x,player.pos.z),-.35);
  // the animation follows the real speed (blocked by a wall = he stops walking), so the feet do not slide
  player.speed=Math.min(Math.hypot(player.pos.x-player.prev.x,player.pos.z-player.prev.z)/dt,Math.hypot(player.vx,player.vz));
  if(++player.safeF>=30){ player.safeF=0; if(hAt(player.pos.x,player.pos.z)>-.2&&!solidAt(player.pos.x,player.pos.z,HERO_R*.9)) player.safe.copy(player.pos); } }

// ---------- the hero, once per image : run the steps that are due, then show him between the last two (smooth on any screen)
function updatePlayer(dt,t){ const u=player.g.userData;
  // A true accumulator : 60 steps a second on every screen (60, 75, 120, 144 Hz...). The snap is hair-thin (2 %) on purpose : it only keeps a 60 Hz screen at exactly one step per image.
  // (It was 25 % at first : a 144 Hz screen then gave 72 steps a second, a hero 20 % too fast. Found by the code review, see BUGS.md.)
  if(dt>0){ player.acc+=dt; if(Math.abs(player.acc-STEP)<STEP*.02) player.acc=STEP;
    let n=0; while(player.acc>=STEP-1e-9&&n<5){ stepPlayer(); player.acc-=STEP; n++; } if(n>=5) player.acc=0; }
  if(player.prev.distanceToSquared(player.pos)>9) player.prev.copy(player.pos);              // a teleport (waking up in the Low) is not smoothed
  player.vis.lerpVectors(player.prev,player.pos,clamp(player.acc/STEP,0,1));
  player.g.position.copy(player.vis); player.g.position.y+=player.hop; player.g.rotation.y=player.h;
  u.back=player.back; u.air=player.airF>0; u.charge=player.st==='charge'&&!player.dead; animFolk(player.g,player.dead||player.st==='roll'?0:player.speed,dt,t);
  if(!u.hum&&player.st==='roll'&&!player.roll.hop){ const k=player.f/player.roll.total_frames; u.body.rotation.x=k*Math.PI*2; u.body.position.y=.35*Math.sin(k*Math.PI); }
  // out of a fight (no hit given or taken for 6 s) the life comes back, 10 a second (10.6)
  if(!player.dead&&player.fightT<=0&&!(BAL.effects.regen_paused_by_damage_over_time&&S.dot>0)&&S.hp<heroMaxHp()){ S.hp=Math.min(heroMaxHp(),S.hp+dt*CB.heal.out_of_combat_per_s); renderLife(); }
  // the rune knuckles hum (after the dwarves forge them)
  if(S.knuckles&&Math.random()<dt*10){ const p=new THREE.Vector3(); u.hands[Math.random()<.5?0:1].getWorldPosition(p); GLOWP.spawn(p.x,p.y,p.z,RS(-.2,.2),RS(.1,.5),RS(-.2,.2),.4,.06,COL(0xc070ff).multiplyScalar(2),1,0,0,1); } }

// ---------- the fists : the hit zone is live only during the active frames, and one punch never hits the same creature twice
// Poise (10.9.6) : every hit fills the big one's poise (a normal hit 10, a hit out of a roll 15, a charged hit 35) and it empties by 10 a second once he has not been hit for 2 s.
// Full, he is off balance for 2 s and the next hit does x 1.5. Before that, a big one only flinches to a charged hit. Used by the Bog Brute.
function poiseNow(c){ const P=CB.poise; return Math.max(0,(c.poise||0)-P.decay_per_s*Math.max(0,GAME.t-(c.poiseT??GAME.t)-P.decay_after_s)); }
function addPoise(c,sw,max){ const P=CB.poise; c.poise=poiseNow(c)+(sw.charged?P.add_charged:sw.roll?P.add_roll_attack:P.add_light); c.poiseT=GAME.t;
  if(c.poise<max) return false; c.poise=0; c.offBal=true; return true; }
function strike(sw){ const fx=Math.sin(player.h), fz=Math.cos(player.h), F=CB.fists, arc=Math.cos(F.arc_deg*Math.PI/180); let any=false;
  for(const c of CREATURES){ if(c.dead||sw.hit.has(c)||(c.kind==='rider'&&c.vis<.5)) continue;
    const dx=c.pos.x-player.pos.x, dz=c.pos.z-player.pos.z, d=Math.hypot(dx,dz), reach=c.kind==='rider'||c.bk==='brute'?F.reach_big_m:F.reach_m;
    if(d>reach) continue; if((dx*fx+dz*fz)/(d||1)<arc&&d>1.2) continue;
    sw.hit.add(c); any=true; const crit=Math.random()<heroCritChance(), dmg=heroHitDamage(c,crit,sw.mult*(c.offBal?CB.poise.stagger_damage_mult:1)), heavy=crit||sw.big||!!c.offBal; c.hp-=dmg; c.offBal=false; if(c.kind!=='dummy') heroLifesteal(dmg);
    const hp=lockPoint(c,V3()), dummy=c.kind==='dummy';
    sparks(hp,crit?34:20,S.knuckles?0xc070ff:dummy?0xd8c090:c.kind==='rider'?0x9af0ff:0xffd8a0,crit?9:6);
    bloodPuff(hp,dummy?0x6a5a3a:c.kind==='rider'?0x1a3a5a:c.bk==='imp'?0x3a0806:c.bk==='brute'?0x1a2a08:0x2a1838); dmgNum(hp,crit?dmg+'!':dmg,crit?'crit':'');
    HITSTOP=(heavy?HF.hitstop_crit_frames:HF.hitstop_frames)*STEP; SHAKE=Math.max(SHAKE,heavy?HF.shake_crit:HF.shake); SFX.hit(); flashCreature(c);
    const nx=dx/(d||1), nz=dz/(d||1);
    if(dummy){ c.wa=Math.atan2(nx,nz); c.wv+=crit?9:5.5; c.hp=c.max; }
    else if(c.mother){ c.seen=true; if(addPoise(c,sw,CB.poise.very_rare)){ c.state='hurt'; c.t=CB.poise.stagger_s; c.vel.set(nx*2,0,nz*2); SFX.growl(); msg('Off balance !',1.2); } }   // the Pack Mother : very rare, poise 100 (10.9.6)
    else if(c.kind==='hound'){ c.seen=true; if(c.state==='lunge'){ c.vel.set(nx*2,0,nz*2); } else { c.hits=(GAME.t-(c.lastHit||0)<2.2?(c.hits||0):0)+1; c.lastHit=GAME.t; c.vel.set(nx*7,0,nz*7); c.state='hurt'; c.t=.28; if(c.hits>=2){ c.hits=0; c.vel.set(nx*14,0,nz*14); c.t=.55; SFX.growl(); } } }
    else if(c.kind==='beast'){ c.seen=true; c.g.userData.hurtT=1;
      if(c.bk==='imp'){ if(c.state!=='strike'){ c.state='hurt'; c.t=.3; c.vel.set(nx*8,0,nz*8); } }
      else if(addPoise(c,sw,CB.poise.very_rare)){ c.state='hurt'; c.down=true; c.t=CB.poise.stagger_s; c.vel.set(nx*3,0,nz*3); SFX.growl(); msg('Off balance !',1.2); } }
    else if(c.kind==='goblin'){ c.seen=true; if(c.gk==='boss'){ c.g.userData.hurtT=.45; if(addPoise(c,sw,CB.poise.faction_chief)){ c.state='hurt'; c.t=CB.poise.stagger_s; c.vel.set(nx*3,0,nz*3); gobYell(c); msg('Off balance !',1.2); } } else hitGoblin(c,dx,dz,d,dmg); }   // the goblin chief : the poise of a faction chief (10.9.6)
    else if(addPoise(c,sw,CB.poise.very_rare)){ c.state='rear'; c.t=CB.poise.stagger_s; c.tele=c.hitT=null; SFX.shriek(); msg('Off balance !',1.2); }   // the Hollow Rider : very rare, poise 100 (10.9.6). With his 7 000 Life of section 10.10 he lives long enough for it now
    if(sw.charged&&c.hp>0){ // the charged fist is an uppercut : it throws small creatures back 2 m, and it is the one hit that makes a big one flinch
      if((c.kind==='hound'&&!c.mother)||c.bk==='imp'){ c.state='hurt'; c.t=.45; c.vel.set(nx*9.5,0,nz*9.5); } else if(c.bk==='brute'&&c.state!=='hurt'){ c.state='hurt'; c.t=.75; c.vel.set(nx*3,0,nz*3); SFX.growl(); } }
    if(c.hp<=0) killCreature(c); }
  if(any){ player.fightT=CB.heal.out_of_combat_delay_s; if(S.knuckles) for(const r of KNUCKLES) r.material.color.setRGB(9,6,12); } }
// a white flash on what you hit (00.12). Each creature gets its own copy of its materials the first time, so only it flashes
const FLASHING=[];
// A material whose glow comes from a picture (the imps' embers, the Brute's moss) cannot flash through its glow : the picture is black almost everywhere. Its skin colour is pushed up instead.
function flashCreature(c){ if(!c.flashM){ c.flashM=[]; c.g.traverse(o=>{ if(!o.isMesh||!o.material||!o.material.emissive) return; const m=o.material.clone(); o.material=m; c.flashM.push({m,e:m.emissive.clone(),i:m.emissiveIntensity,map:!!m.emissiveMap,col:m.color.clone()}); }); }
  c.flashF=HF.flash_frames; for(const f of c.flashM){ if(f.map) f.m.color.copy(f.col).multiplyScalar(HF.flash_skin_mult); else { f.m.emissive.setRGB(1,1,1); f.m.emissiveIntensity=HF.flash_strength; } } if(!FLASHING.includes(c)) FLASHING.push(c); }
function tickFlash(dt){ for(let i=FLASHING.length-1;i>=0;i--){ const c=FLASHING[i]; c.flashF-=dt*60; if(c.flashF<=0){ for(const f of c.flashM){ f.m.emissive.copy(f.e); f.m.emissiveIntensity=f.i; f.m.color.copy(f.col); } FLASHING.splice(i,1); } } }

// ---------- getting hit (10.9.6) : not during the i-frames, never more than 3 times a second, and a hit makes you flinch
function hurtPlayer(n,from,min){ if(player.dead||player.iframe||cam.cine||UI.dlg||UI.sewOpen||GAME.state!=='play') return false;
  const now=GAME.t; player.hitTimes=player.hitTimes.filter(t=>now-t<1); if(player.hitTimes.length>=HR.max_boss_hits_per_s) return false; player.hitTimes.push(now);
  const u=player.g.userData; n=heroDamageTaken(n,from,min); S.hp-=n; S.hurtT=.5; player.lastHurt=now; player.fightT=CB.heal.out_of_combat_delay_s; u.hurtT=.3; SHAKE=Math.max(SHAKE,.9); SFX.hurt(); dmgNum(player.pos.clone().add(V3(0,2,0)),'-'+n,'hurt');
  // he does not flinch while he charges a hit, nor during the charged hit itself : he takes the damage and finishes his blow (10.9.6)
  const armor=player.st==='charge'||player.st==='atk'&&player.swing&&player.swing.charged&&player.f<=CHARGED.chain;
  if(!armor){ if(from){ const dx=player.pos.x-from.x, dz=player.pos.z-from.z, l=Math.hypot(dx,dz)||1; moveHero(dx/l*.9,dz/l*.9); }
    player.st='flinch'; player.f=0; player.swing=null; player.buf=null; player.vx=player.vz=0; player.jsp=0; u.swingT=0; u.atkT=null; u.rollT=0; u.rT=null; }   // (u.rT : the roll clip is cut, or it would hide the flinch)
  renderLife(); if(S.hp<=0) die(); return true; }

// ---------- lock-on (10.9.3) : wheel click or X. The nearest enemy to the middle of the screen, 20 m or less, not behind a wall
function lockPoint(c,out){ out.copy(c.pos); out.y+=c.lockY??(c.kind==='rider'?2.2:c.kind==='beast'?c.K.h*.6:c.kind==='goblin'?(c.gk==='boss'?1.05:.72):c.kind==='dummy'?1.2:.85); return out; }
function lockable(c){ return !c.dead&&c.hp>0&&!c.calm&&(c.kind!=='rider'||c.vis>.5); }
function seesTarget(c){ lockPoint(c,_lq); const o=camera.position, dx=_lq.x-o.x, dy=_lq.y-o.y, dz=_lq.z-o.z, L=Math.hypot(dx,dy,dz);
  for(let s=1;s<L-.8;s+=.5) if(insideSolid(o.x+dx*s/L,o.y+dy*s/L,o.z+dz*s/L)) return false; return true; }
function lockCandidates(range){ const out=[]; for(const c of CREATURES){ if(!lockable(c)||dxz(c.pos,player.pos)>range) continue;
    lockPoint(c,_lp).project(camera); const x=_lp.x, y=_lp.y; if(_lp.z>1||Math.abs(x)>1.05||Math.abs(y)>1.05||!seesTarget(c)) continue; out.push({c,x,y}); } return out; }
function setLock(c){ if(c===player.lock) return; if(!player.lock||!c) cam.lockDist=null;   // the camera distance starts again only when a lock begins or ends, not when it changes target
  player.lock=c; player.lockLost=0; wQuiet=performance.now(); wArm=false; $('lock').classList.toggle('on',!!c); beep(c?880:520,.05,'triangle',.025); }
function toggleLock(){ if(player.dead) return; if(player.lock){ setLock(null); return; }
  const L=lockCandidates(LK.acquire_range_m); if(!L.length){ cam.recenter=.25; return; }     // nobody : the camera comes back behind the hero
  L.sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y)); setLock(L[0].c); }
function switchLock(dir){ const cur=player.lock; if(!cur) return; lockPoint(cur,_lp).project(camera); const cx=_lp.x; let best=null, bd=9;
  for(const k of lockCandidates(LK.acquire_range_m)){ if(k.c===cur) continue; const d=(k.x-cx)*dir; if(d>0&&d<bd){ bd=d; best=k.c; } } if(best) setLock(best); }
function stepLock(dt){ const c=player.lock; if(!c) return; if(GAME.state!=='play'){ setLock(null); return; }
  if(!lockable(c)){ // the target fell : jump to another enemy 10 m or less away, or let go
    let best=null, bd=LK.auto_switch_range_m; for(const o of CREATURES){ if(o===c||!lockable(o)||o.kind==='dummy') continue; const od=dxz(o.pos,player.pos); if(od<=bd){ bd=od; best=o; } } setLock(best); return; }
  if(dxz(c.pos,player.pos)>LK.break_range_m){ setLock(null); return; }
  if(seesTarget(c)) player.lockLost=0; else if((player.lockLost+=dt)>LK.lost_sight_break_s) setLock(null); }

// ---------- camera : orbit behind the hero (drag to turn, wheel to zoom) ; locked, it keeps the hero and the target on screen
function updateCamera(dt){
  if(cam.cine){ const c=cam.cine; c.t+=dt; const k=smooth(c.t/c.dur); cam.pos.lerpVectors(c.p0,c.p1,k); cam.look.lerpVectors(c.l0,c.l1,k); camera.position.copy(cam.pos); camera.lookAt(cam.look); return; }
  if(GAME.state==='title'){ const a=GAME.t*.045; cam.pos.set(Math.sin(a)*95,58+Math.sin(a*.7)*8,40+Math.cos(a)*95); cam.look.set(0,30,-70); camera.position.copy(cam.pos); camera.lookAt(cam.look); return; }
  const tgt=_ct.copy(player.vis); tgt.y+=1.55; const T=player.lock; let dist=cam.dist, look=tgt, raise=0;
  if(T){ lockPoint(T,_lp); const dx=_lp.x-player.vis.x, dz=_lp.z-player.vis.z, d=Math.hypot(dx,dz), a=1-Math.exp(-dt/LK.camera_smoothing_s), big=(T.tall||0)>LK.big_boss_height_m;
    if(d>.7) cam.yaw+=angDiff(Math.atan2(dx,dz),cam.yaw)*a;
    cam.pitch+=((big?.4:.3)-cam.pitch)*a; cam.lockDist=lerp(cam.lockDist??cam.dist,big?LK.big_boss_camera_distance_m:LK.camera_distance_m,a); dist=cam.lockDist; if(big) raise=LK.big_boss_camera_raise_m;
    const k=Math.min(.5,3.2/Math.max(d,.01)); look=_cl.set(player.vis.x+dx*k,lerp(tgt.y,_lp.y,.3),player.vis.z+dz*k); }
  else { if(cam.recenter>0){ cam.recenter-=dt; cam.yaw+=angDiff(player.h,cam.yaw)*(1-Math.exp(-dt/.05)); }
    else if(player.speed>.5&&GAME.t-cam.lastDrag>1.6) cam.yaw+=angDiff(player.h,cam.yaw)*Math.min(1,dt*1.1);
    if(K('ArrowLeft')) cam.yaw+=dt*2; if(K('ArrowRight')) cam.yaw-=dt*2; }
  const cp=Math.cos(cam.pitch), want=V3(tgt.x-Math.sin(cam.yaw)*cp*dist,tgt.y+Math.sin(cam.pitch)*dist+.4+raise,tgt.z-Math.cos(cam.yaw)*cp*dist);
  want.y=Math.max(want.y,hAt(want.x,want.z)+.7);
  let occl=false; { const dx=want.x-tgt.x, dy=want.y-tgt.y, dz=want.z-tgt.z, L=Math.hypot(dx,dy,dz); for(let s=.8;s<L;s+=.35){ if(insideSolid(tgt.x+dx*s/L,tgt.y+dy*s/L,tgt.z+dz*s/L)){ const k=Math.max(.9,s-.45)/L; want.set(tgt.x+dx*k,tgt.y+dy*k,tgt.z+dz*k); occl=true; break; } } }
  cam.pos.lerp(want,occl?Math.min(1,dt*30):Math.min(1,dt*9)); cam.look.lerp(look,Math.min(1,dt*14));
  camera.position.copy(cam.pos); if(SHAKE>0){ camera.position.x+=RS(-1,1)*SHAKE*.25; camera.position.y+=RS(-1,1)*SHAKE*.25; SHAKE=Math.max(0,SHAKE-dt*3); }
  camera.lookAt(cam.look); camera.updateMatrixWorld(); }   // up to date now, so the lock ring is drawn where the target is this image, not the last one

// ---------- HUD : the green stamina bar (only in a fight or when it is not full) and the white stitched ring on the locked target
let _stW=-1, _stOn=null, _stOut=null;
function tickCombatHUD(dt){ tickFlash(dt);
  const on=GAME.state==='play'&&!cam.cine&&(player.stam<ST.max-.5||player.fightT>0||!!player.lock), w=Math.round(player.stam/ST.max*200)/2;
  if(on!==_stOn){ _stOn=on; $('stw').classList.toggle('on',on); } if(w!==_stW){ _stW=w; $('stbar').firstElementChild.style.width=w+'%'; }
  if(player.exhausted!==_stOut){ _stOut=player.exhausted; $('stbar').classList.toggle('out',_stOut); }
  const T=player.lock, el=$('lock'); if(T){ lockPoint(T,_lp).project(camera); const ok=_lp.z<1&&!cam.cine; el.style.opacity=ok?1:0; if(ok){ el.style.left=((_lp.x*.5+.5)*innerWidth)+'px'; el.style.top=((-_lp.y*.5+.5)*innerHeight)+'px'; } } }

// ---------- the rag dummy : a sack on a post outside your cave, to learn the fists, the roll and the lock-on. It never breaks
const DUMMY=(()=>{ const g=new THREE.Group(), sw=new THREE.Group(); g.add(sw);
  const jute=SM({map:clothTex(0x7a6844).map,roughness:1}), dark=SM({map:clothTex(0x5a4a30).map,roughness:1});
  const m=(geo,mat,x,y,z)=>{ const me=new THREE.Mesh(geo,mat); me.position.set(x,y,z); me.castShadow=true; sw.add(me); return me; };
  m(new THREE.CylinderGeometry(.06,.085,1.9,6),MAT.beam,0,.95,0); m(boxGeo(1.25,.09,.09,0),MAT.beam,0,1.42,0);
  m(new THREE.CylinderGeometry(.3,.24,.78,7),jute,0,1.1,0); m(new THREE.CylinderGeometry(.2,.3,.16,7),jute,0,1.56,0);
  const head=m(new THREE.SphereGeometry(.2,6,5),dark,0,1.84,0); head.scale.set(1,1.12,1);
  const rope=m(new THREE.TorusGeometry(.16,.022,4,8),MC(0x9a8458),0,1.66,0); rope.rotation.x=Math.PI/2;
  for(const s of[-1,1]){ const h=m(new THREE.CylinderGeometry(.07,.05,.3,5),dark,s*.6,1.3,0); h.rotation.z=s*.25; }
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.34,.4,.12,7),MAT.beam); base.position.y=.06; base.castShadow=true; g.add(base);
  // step 4 : on the apron outside your cave's mouth (the first spot that is free)
  let x=0, z=0; for(const [ac,dp] of [[4,-7],[-4,-7],[5,-4],[-5,-4],[0,-9]]){ const q=caveAt(ac,dp); x=q.x; z=q.z; if(!solidAt(x,z,1.1)) break; }
  g.position.set(x,hAt(x,z),z); scene.add(g); addSolid(x,z,.5,.5,0,hAt(x,z)+1.9);
  const c={kind:'dummy',g,sw,pos:g.position.clone(),hp:9999,max:9999,dead:false,seen:false,state:'idle',t:0,cd:0,vel:V3(),wob:0,wv:0,wa:0,tall:1.9};
  CREATURES.push(c); return c; })();
function updateDummy(c,dt){ c.wv+=(-c.wob*70-c.wv*5)*dt; c.wob+=c.wv*dt; c.sw.rotation.set(Math.cos(c.wa)*c.wob*.12,0,-Math.sin(c.wa)*c.wob*.12); }

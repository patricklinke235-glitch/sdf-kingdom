// ===================== 15 START : scene 1, "the descent" (design document 15.4 #1). Hold Esc 1 s to skip it.
// A convoy truck on the snowy coast road, a worker's card thrown overboard, the kingdom at sunset, the truck leaves you at the Low market
// with a bag and 50 $, the vegetable seller (15.5), night falls, you climb to your cave and get the control. First goal : the machine (14_valley_flow.js).
// The whole scene runs on game time (one tick = one step), so __sdf.sim(n) plays it too. ?play and __sdf.play() skip it.

// ---------- the grey banner of the King on the highest tower (15.4 #1 : "sur la plus haute tour du château, une bannière grise")
const KING_FLAG=(()=>{ const top=V3(CASTLE.x+9,43.5+62.5,CASTLE.z-14);   // the great tower of 04_town.js buildCastle : gt(9,kz-8,6,40,22), its spire tip
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,7,6),MAT.iron); pole.position.set(top.x,top.y+3.2,top.z); scene.add(pole);
  const geo=new THREE.PlaneGeometry(4.2,2.4,10,4); geo.translate(2.1,0,0);
  const f=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:0x8e8c8a,side:THREE.DoubleSide})); f.position.set(top.x+.1,top.y+5.4,top.z); f.rotation.y=Math.PI/2; scene.add(f);
  return {f,base:Float32Array.from(geo.attributes.position.array)}; })();
function kingFlagTick(){ const F=KING_FLAG, p=F.f.geometry.attributes.position; if(dxz(camera.position,F.f.position)>520) return;
  for(let i=0;i<p.count;i++){ const x=F.base[i*3]; p.setZ(i,Math.sin(x*1.6-GAME.t*3.4)*x*.09); } p.needsUpdate=true; }

// ---------- the convoy truck : a cab, a canvas-covered box full of people fleeing the Cold, six wheels
const S1_TRUCK=(()=>{ const g=new THREE.Group(), M=c=>new THREE.MeshLambertMaterial({color:c}), add=(geo,m,x,y,z)=>{ const o=new THREE.Mesh(geo,m); o.position.set(x,y,z); o.castShadow=true; g.add(o); return o; };
  add(new THREE.BoxGeometry(2.3,.35,6.4),M(0x1e1c1a),0,.78,0);
  add(new THREE.BoxGeometry(2.2,1.6,1.8),M(0x4a5a4e),0,1.75,2.2); add(new THREE.BoxGeometry(2.0,.6,.05),M(0x1a2228),0,2.1,3.12);   // the cab, its windscreen
  add(new THREE.BoxGeometry(2.35,2.1,4.3),M(0x6a6452),0,2.05,-1.0);                                                                 // the canvas box
  for(const z of[-2.4,-1.0,.4]) add(new THREE.BoxGeometry(2.42,.08,.08),M(0x2a2622),0,3.12,z);                                     // its hoops
  add(new THREE.BoxGeometry(2.2,1.2,.04),M(0x14120f),0,1.65,-3.16);                                                                // the open back : dark
  const wg=new THREE.CylinderGeometry(.46,.46,.34,10); wg.rotateZ(Math.PI/2); for(const z of[2.1,-1.6,-2.6]) for(const s of[-1,1]) add(wg,M(0x121212),s*1.08,.46,z);
  const hl=new THREE.MeshBasicMaterial({color:0xffe2a0}), tl=new THREE.MeshBasicMaterial({color:0xff2a1a});
  for(const s of[-1,1]){ add(new THREE.BoxGeometry(.3,.2,.05),hl,s*.8,1.1,3.12); add(new THREE.BoxGeometry(.2,.14,.05),tl,s*.95,.95,-3.22); }
  g.visible=false; scene.add(g); return g; })();
// the worker's card he throws overboard
const S1_CARD=(()=>{ const t=canvasTex(160,100,(c,W,H)=>{ c.fillStyle='#e9e4d6'; c.fillRect(0,0,W,H); c.fillStyle='#3a5a8a'; c.fillRect(0,0,W,18);
    c.fillStyle='#efe9df'; c.font='bold 11px sans-serif'; c.fillText('NORTH LINE WORKS · EMPLOYEE',8,13); c.fillStyle='#8a8478'; c.fillRect(10,28,44,56);
    c.fillStyle='#2a2622'; c.font='10px sans-serif'; c.fillText('No. 04417',64,40); c.fillText('Shift : nights',64,56); c.fillText('Section : cold store',64,72); c.fillStyle='#c0392b'; c.fillText('VOID',112,92); });
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.34,.21),new THREE.MeshBasicMaterial({map:t,color:0x8a8680,side:THREE.DoubleSide})); m.visible=false; scene.add(m); return m; })();

// ---------- the overlay : captions on black, the stretched name, the skip hint
{ const st=document.createElement('style'); st.textContent=
  '#s1cap{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);max-width:720px;text-align:center;font:italic 400 24px Spectral,serif;line-height:1.5;color:var(--cream);opacity:0;transition:opacity 1s;z-index:16;pointer-events:none}#s1cap.on{opacity:1}'+
  '#s1name{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%) scaleX(1.55);font:700 64px Tinos,"Times New Roman",serif;letter-spacing:.12em;color:#efe9df;text-shadow:0 2px 18px rgba(0,0,0,.6);opacity:0;transition:opacity 1.6s;z-index:16;pointer-events:none;white-space:nowrap}#s1name.on{opacity:1}'+
  '#s1skip{position:fixed;right:24px;bottom:20px;font:13px Cinzel,serif;letter-spacing:.2em;color:rgba(239,233,223,.55);z-index:16;display:none;pointer-events:none}#s1skip i{display:block;height:2px;margin-top:5px;background:#efe9df;width:0}';
  document.head.appendChild(st);
  for(const id of['s1cap','s1name','s1skip']){ const e=document.createElement('div'); e.id=id; document.body.appendChild(e); }
  $('s1skip').innerHTML='HOLD ESC · SKIP<i></i>'; }
const s1cap=h=>{ const e=$('s1cap'); if(h){ e.innerHTML=h; e.classList.add('on'); } else e.classList.remove('on'); };

// ---------- the scene
const SC={on:false,ph:'',t:0,esc:0,stop:0,u:0,card:null};
function s1Path(u){ const P=SHOREPATH.pts, f=clamp(u*SC.stop,0,P.length-1.001), i=Math.floor(f), k=f-i, a=P[i], b=P[i+1];
  const x=lerp(a.x,b.x,k), z=lerp(a.z,b.z,k); return {x,z,y:hAt(x,z),h:Math.atan2(b.x-a.x,b.z-a.z)}; }
function s1Truck(u){ const p=s1Path(u); SC.u=u; S1_TRUCK.position.set(p.x,p.y,p.z); S1_TRUCK.rotation.y=p.h; return p; }
function s1Cam(P,L){ cam.cine={t:0,dur:1e-4,p0:P.clone(),l0:L.clone(),p1:P.clone(),l1:L.clone()}; }
function s1Go(ph){ SC.ph=ph; SC.t=0; }
function scene1(){ GAME.state='intro'; Object.assign(SC,{on:true,esc:0,card:null,off:false,money:false,talk:false,cap:false,mute:false}); document.body.classList.add('cine'); fade(true); $('s1skip').style.display='block';
  { let bi=0,bd=1e9; SHOREPATH.pts.forEach((p,i)=>{ const d=Math.hypot(p.x-DUNMERE.pos.vendorStall.x,p.z-DUNMERE.pos.vendorStall.z); if(d<bd){ bd=d; bi=i; } }); SC.stop=bi; }
  S.nightTarget=0; S.nightK=0; S.autoNight=false; S1_TRUCK.visible=true; s1Truck(0); player.g.visible=false;
  for(let i=0;i<4;i++) noiseBurst(2.6,.05,380,i*2.2,.5);   // the wind
  s1Go('black'); }
function sceneTick(dt){ if(!SC.on) return; SC.t+=dt; const t=SC.t;
  // hold Esc one second to skip (15.4)
  SC.esc=K('Escape')?SC.esc+dt:0; $('s1skip').lastChild.style.width=Math.min(100,SC.esc*100)+'%'; if(SC.esc>=1){ s1Finish(true); return; }
  const T=S1_TRUCK, fw=()=>V3(Math.sin(T.rotation.y),0,Math.cos(T.rotation.y));
  if(SC.ph==='black'){ if(t>1.4){ fade(false); s1Go('road'); } return; }
  if(SC.ph==='road'){ // wide shot of the truck from behind, snow on the coast road (it thins out : the snow becomes rain, then sun)
    const p=s1Truck(.5*smooth(t/6.6)+.05*t/6.6), f=fw(); s1Cam(V3(p.x-f.x*11,p.y+4.2,p.z-f.z*11),V3(p.x+f.x*4,p.y+1.8,p.z+f.z*4));
    if(Math.random()<dt*60*(1-t/7)) for(let i=0;i<4;i++){ const c=camera.position; GLOWP.spawn(c.x+RS(-12,12),c.y+RS(2,7),c.z+RS(-12,12),RS(-.6,.2),RS(-1.8,-1.1),RS(-.3,.3),3.2,.07,COL(0xffffff).multiplyScalar(1.3),.9,0,0,1); }
    if(t>3.4&&!SC.card){ const b=T.position.clone().addScaledVector(f,-3.3); b.y+=2.1; SC.card={p:b,v:f.clone().multiplyScalar(-2.4).add(V3(RS(-.5,.5),2.6,0)),r:V3(0,0,0)}; S1_CARD.visible=true; SFX.blip(); }
    if(SC.card) s1CardMove(dt);
    if(t>4.6){ s1Go('card'); } return; }
  if(SC.ph==='card'){ // close on the card turning in the wind
    s1Truck(Math.min(.62,SC.u+dt*.06)); s1CardMove(dt); const c=SC.card.p; s1Cam(V3(c.x+1.1,c.y+.25,c.z+1.1),c);
    if(t>2.6){ S1_CARD.visible=false; s1Go('pano');
      cine(V3(30,62,172),V3(120,20,-420),9,V3(-40,62,175),V3(-160,60,-200)); }   // the slow pan, left to right : the Peak, the castle, Blackwood
    return; }
  if(SC.ph==='pano'){ if(t>1.6&&t<7.6) $('s1name').classList.add('on'); else $('s1name').classList.remove('on');
    if(t>8.4){ fade(true); s1Go('fadeA'); } return; }
  if(SC.ph==='fadeA'){ if(t>1){ s1Truck(.78); s1Go('drop'); fade(false); } return; }
  if(SC.ph==='drop'){ // the truck stops at the Low market and you get off
    const p=s1Truck(Math.min(1,.78+.22*smooth(t/2.4))), f=fw(), V=DUNMERE.pos.vendorStall;
    const N=(DUNMERE.npcs.vendor?DUNMERE.npcs.vendor.g.position:V);   // you get off at her stall, where her customers stand
    if(!SC.off&&t>2.5){ SC.off=true; player.pos.set(V.x,hAt(V.x,V.z),V.z); player.prev.copy(player.pos); player.h=Math.atan2(N.x-V.x,N.z-V.z); player.g.visible=true; SFX.punch(); }
    if(!SC.off) s1Cam(V3(p.x+f.z*9-f.x*6,p.y+3.4,p.z-f.x*9-f.z*6),V3(p.x,p.y+1.6,p.z));
    else { const dx=N.x-V.x, dz=N.z-V.z, l=Math.hypot(dx,dz)||1, ux=dx/l, uz=dz/l, y=player.pos.y;   // over his shoulder, on her
      s1Cam(V3(V.x-ux*2.6+uz*.9,y+2.0,V.z-uz*2.6-ux*.9),V3(N.x,N.y+1.45,N.z)); }
    if(SC.off&&t>3.2&&!SC.money){ SC.money=true; msg('<i>(A bag, and '+S.money+' $. That is all.)</i>',3); renderMoney(); }
    if(SC.off&&t>5&&!SC.talk){ SC.talk=true; s1Vendor(()=>s1Go('leave')); }
    return; }
  if(SC.ph==='leave'){ // the truck goes on along the coast, night falls
    if(t<.1){ S.nightTarget=1; } s1Truck(1+.35*smooth(t/4)); if(t>3.6){ fade(true); s1Go('climb'); } return; }
  if(SC.ph==='climb'){ // black : no room, no friend ; you climb the valley along Glimmerhollow to the foot of the Peak
    if(t>.9&&!SC.cap){ SC.cap=true; S1_TRUCK.visible=false; spawnPlayer(); player.prev.copy(player.pos); S.nightK=1;
      s1cap('(Night falls. No room, no friend.)<br><br>(You climb the valley by the path along Glimmerhollow, to the foot of the Peak. A cave.)'); }
    if(t>6.2){ s1cap(null); fade(false); s1Go('cave');
      cine(caveAt(-1.2,6.6,1.7),caveAt(-4.4,11.6,.4),4.4,caveAt(1.6,2.6,2.1),caveAt(-1.6,10.4,.6)); }
    return; }
  if(SC.ph==='cave'){ if(t>4.6&&!SC.mute){ SC.mute=true;
      say('',['<i>(Water running down the rock. An old hearth. A pallet of fir branches.)</i>','<i>(It is disgusting. It is yours.)</i>'],()=>s1Finish(false)); } return; } }
function s1CardMove(dt){ const C=SC.card; C.v.y-=1.4*dt; C.v.multiplyScalar(1-dt*.25); C.p.addScaledVector(C.v,dt); C.r.x+=dt*5.2; C.r.y+=dt*3.1;
  S1_CARD.position.copy(C.p); S1_CARD.rotation.set(C.r.x,C.r.y,0); }
// the vegetable seller of the Low (15.5) : the hero answers with his hands only
function s1Vendor(done){ const n=DUNMERE.npcs.vendor, V=n?n.name:'Vegetable seller';
  const seq=[[V,'You took the convoy all the way here for... what, exactly?'],['','<i>(You rub your thumb against your fingers : money.)</i>'],[V,'Doing what job?'],['','<i>(You shrug.)</i>'],
    [V,'And where are you staying?'],['','<i>(You point up the hill, at the foot of the Peak.)</i>'],[V,'...There? Good luck with the dogs.']];
  let i=0; const next=()=>{ if(!SC.on) return; if(i>=seq.length){ done(); return; } const [w,l]=seq[i++]; say(w,[l],next); }; next(); }
function s1Finish(skip){ if(!SC.on) return; SC.on=false;
  if(UI.dlg){ UI.dlg=null; $('dlg').classList.remove('on'); }
  s1cap(null); $('s1name').classList.remove('on'); $('s1skip').style.display='none'; S1_TRUCK.visible=false; S1_CARD.visible=false;
  if(skip||!SC.cap){ spawnPlayer(); player.prev.copy(player.pos); }
  S.nightTarget=1; S.nightK=Math.max(S.nightK,skip?1:S.nightK); S.autoNight=false; player.g.visible=true; S.st.scene=true;
  endCine(); fade(false); GAME.state='play'; cam.yaw=player.h; cam.pos.set(player.pos.x-Math.sin(cam.yaw)*6,player.pos.y+3,player.pos.z-Math.cos(cam.yaw)*6); cam.look.copy(player.pos);
  renderGoals(); renderInv(); renderLife(); renderMoney();
  setTimeout(()=>msg('<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">FIRST GOAL</small><br>Fetch your sewing machine.<br><small style="font-size:12px;opacity:.7">J · journal</small>',4.5),skip?900:300); }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); sceneTick(dt); kingFlagTick(); }; }

// ---------- Cinder Imps (packs in Blackwood) + the Bog Brute (the ruined tower on the Moor)
const BEAST_K={imp:{hp:55,h:1.3,chase:5.4,walk:1.7,reach:2.1,wind:.36,strike:.22,dmg:9,cd:.9,sight:17,rad:.45,poise:0,leash:60,drop:['hide']},
  brute:{hp:340,h:2.8,chase:2.8,walk:1.0,reach:3.4,wind:.8,strike:.3,dmg:24,cd:1.7,sight:20,rad:1.05,poise:70,leash:34,drop:['hide','hide','hide']}};
function spawnBeast(kind,x,z,v){ const K=BEAST_K[kind], g=makeBeast(kind,K.h,v); scene.add(g);
  const c={kind:'beast',bk:kind,K,g,home:V3(x,0,z),pos:V3(x+RS(-3,3),0,z+RS(-3,3)),hp:K.hp,max:K.hp,state:'wander',t:RS(0,3),cd:0,tgt:null,vel:V3(),dead:false,seen:false,h:RS(0,6),staggerAcc:0};
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); CREATURES.push(c); return c; }
if(KIT_OK){ for(const [x,z] of [[-96,-46],[-160,86],[-190,-6]]) for(let i=0;i<3;i++) spawnBeast('imp',x+RS(-5,5),z+RS(-5,5),1+i%3); spawnBeast('brute',128,-84,1); }
function updateBeast(c,dt,t){ const g=c.g, u=g.userData, K=c.K, brute=c.bk==='brute'; c.t-=dt; c.cd-=dt;
  if(c.dead){ c.respawn-=dt; g.rotation.z=lerp(g.rotation.z,1.5,Math.min(1,dt*5)); u.pose='idle';
    if(c.respawn<56&&g.visible){ if(Math.random()<dt*20) dissolve(c.pos.clone().add(V3(0,.6,0)),brute?0x8aff4a:0xff6a2a,4); g.position.y-=dt*.4; if(c.respawn<52) g.visible=false; }
    if(c.respawn<=0&&dxz(player.pos,c.home)>45){ Object.assign(c,{dead:false,hp:c.max,state:'wander',seen:false,staggerAcc:0}); c.pos.set(c.home.x,0,c.home.z); c.pos.y=hAt(c.pos.x,c.pos.z); g.rotation.z=0; g.visible=true; }
    g.position.x=c.pos.x; g.position.z=c.pos.z; return; }
  const dx=player.pos.x-c.pos.x, dz=player.pos.z-c.pos.z, d=Math.hypot(dx,dz); let speed=0;
  const canSee=!player.dead&&!player.inCar&&d<K.sight&&GAME.state==='play'&&!cam.cine&&dxz(player.pos,c.home)<K.leash;
  if(c.state==='hurt'){ u.pose='idle'; c.pos.x+=c.vel.x*dt; c.pos.z+=c.vel.z*dt; c.vel.multiplyScalar(Math.pow(.02,dt)); collide(c.pos,K.rad); if(c.t<=0) c.state='chase'; }
  else if(c.state==='wind'){ u.pose='wind'; c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*(brute?2.5:8)); if(c.t<=0){ c.state='strike'; c.t=K.strike; c.hit=false; u.pose='strike'; brute?SFX.growl():SFX.slash(); } }
  else if(c.state==='strike'){ u.pose='strike'; if(!brute) moveCreature(c,Math.sin(c.h),Math.cos(c.h),6,dt,K.rad);
    if(!c.hit&&c.t<K.strike*.55){ c.hit=true; const fx=Math.sin(c.h), fz=Math.cos(c.h), front=(dx*fx+dz*fz)/(d||1)>.3;
      if(d<K.reach&&front){ hurtPlayer(K.dmg,c.pos); if(brute&&d>.1){ player.pos.x+=dx/d*1.8; player.pos.z+=dz/d*1.8; } }
      if(brute){ const p=c.pos.clone().add(V3(fx*2.5,.15,fz*2.5)); p.y=hAt(p.x,p.z)+.15; SHAKE=Math.max(SHAKE,dxz(player.pos,p)<14?1:.3);
        for(let i=0;i<26;i++) SMOKEP.spawn(p.x+RS(-.6,.6),p.y,p.z+RS(-.6,.6),RS(-3.5,3.5),RS(.5,2.5),RS(-3.5,3.5),.9+Math.random()*.7,1,new THREE.Color(0x4a3a2a),.85,3,1.4,.9); sparks(p,16,0xffa040,5); } }
    if(c.t<=0){ c.state='recover'; c.t=brute?.95:.45; c.cd=K.cd; u.pose='idle'; } }
  else if(c.state==='recover'){ u.pose='idle'; if(c.t<=0) c.state=canSee?'chase':'wander'; }
  else if(canSee&&(c.state==='chase'||d<K.sight*.8)){ if(c.state!=='chase'){ c.state='chase'; c.seen=true; SFX.growl(); if(brute&&!S.bruteSeen){ S.bruteSeen=true; msg('Something huge wakes up in the ruins.',3); } }
    u.pose='idle'; if(d>K.reach*.75){ moveCreature(c,dx,dz,K.chase,dt,K.rad); speed=K.chase; } else { c.h+=angDiff(Math.atan2(dx,dz),c.h)*Math.min(1,dt*6); if(c.cd<=0){ c.state='wind'; c.t=K.wind; } } }
  else { c.state='wander'; u.pose='idle'; if(!c.tgt||c.t<=0||dxz(c.pos,c.tgt)<1){ c.tgt=V3(c.home.x+RS(-10,10),0,c.home.z+RS(-10,10)); c.t=RS(4,9); }
    const tx=c.tgt.x-c.pos.x, tz=c.tgt.z-c.pos.z; if(Math.hypot(tx,tz)>1&&c.t<6){ moveCreature(c,tx,tz,K.walk,dt,K.rad); speed=K.walk; } }
  const pr=K.rad+.5; if(!player.inCar&&d<pr&&d>0){ player.pos.x+=dx/d*(pr-d)*.5; player.pos.z+=dz/d*(pr-d)*.5; }
  c.pos.y=hAt(c.pos.x,c.pos.z); g.position.copy(c.pos); g.rotation.y=c.h; animBeast(g,speed,dt,t); }

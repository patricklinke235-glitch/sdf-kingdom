// ===================== 06 PEOPLE : pedestrians, Motel BS, traffic, police
const peds=[];
const RAILS=[];
for(const x of VX) for(const s of[-1,1]) RAILS.push({v:true,c:x+s*7.6,a0:-100,a1:100});
RAILS.push({v:true,c:OCEAN_X-7.6,a0:-100,a1:100});
RAILS.push({v:true,c:OCEAN_X+RW/2+3,a0:-100,a1:100});
for(const z of HZ) for(const s of[-1,1]) RAILS.push({v:false,c:z+s*7.6,a0:-134,a1:92.4});
for(const A of RAILS) A.cross=RAILS.filter(B=>B.v!==A.v&&A.c>=B.a0&&A.c<=B.a1&&B.c>=A.a0&&B.c<=A.a1).map(B=>({t:B.c,rail:RAILS.indexOf(B),at:A.c}));
const railPos=(r,t)=>RAILS[r].v?{x:RAILS[r].c,z:t}:{x:t,z:RAILS[r].c};
function nearestRail(x,z){ let best=null,bd=1e9; RAILS.forEach((R,i)=>{ const t=clamp(R.v?z:x,R.a0,R.a1); const p=railPos(i,t); const d=Math.hypot(p.x-x,p.z-z); if(d<bd){bd=d;best={rail:i,t};} }); return best; }
function groundY(x,z){ if(x>BX-50) return 0; if(x>OCEAN_X+RW/2) return .06; for(const b of BLOCKS) if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1) return .22; return 0; }

const LIKES=['denim','denim','denim','cotton','cotton','flannel','flannel','fleece','fleece','corduroy','nylon','fur','leather','silk'];
function personLook(){ const female=rnd()<.45;
  return {female,skin:pickS(SKINS),shirt:pickS(SHIRTS),inner:pickS(SHIRTS),top:pickS(['tee','tee','tee','long','jacket','jacket','plaid','hoodie','camo','tank','polo','track']),print:rnd()<.35?1+Math.floor(rnd()*3):0,jfab:pickS(['twill','denim','leather','nylon','corduroy']),
  pants:pickS(PANTS),bottom:pickS(['jeans','jeans','jeans','chinos','track','cargo','shorts']),shoes:pickS(SHOE_C),hair:pickS(HAIRS),
  hairStyle:female?pickS(['long','long','long','bun','afro','short']):pickS(['short','short','short','spiky','afro','bald','mohawk','long']),eye:pickS(EYES),beard:female?null:pickS([null,null,'stubble','stubble','full','goatee']),age:Math.floor(rnd()*3),
  build:pickS(['avg','avg','avg','thin','big']),hat:rnd()<.16?pickS(['cap','sunhat','cap']):null,hatC:pickS([0x2d3436,0x8a4a3a,0x2a4a6a,0x9a8a5a]),shades:rnd()<.2}; }
function wanderTarget(w){ for(let i=0;i<25;i++){ const x=RS(w.x0,w.x1), z=RS(w.z0,w.z1); if(!inSolid(x,z,.8)&&!pillars.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.7)) return {x,z}; } return {x:(w.x0+w.x1)/2,z:(w.z0+w.z1)/2}; }
function addPed(o){
  const look=Object.assign(personLook(),o.look||{});
  const g=makePerson(look); scene.add(g);
  const n=Object.assign({id:peds.length,name:FIRST[peds.length%FIRST.length],g,look,kind:'ped',likes:pickS(LIKES),likesKnown:false,join:rnd()<.4?Math.round(RS(5,35)):0,
    member:false,trust:0,job:null,owned:[],pieces:[],hp:60,maxhp:60,state:'walk',speed:RS(1.3,2.2),wealth:1,refuseUntil:-1,hate:false,order:null,
    rail:0,t:0,dir:1,idleT:0,vel:V3(),koT:0,spin:0,home:null,wander:null,target:null,attackCD:0,aggroT:0,jail:-1,nod:0},o);
  g.position.set(0,.22,0);
  if(n.wander){ const q=wanderTarget(n.wander); g.position.set(q.x,groundY(q.x,q.z),q.z); n.target=null; }
  else if(n.post){ g.position.set(n.post.x,groundY(n.post.x,n.post.z),n.post.z); g.rotation.y=n.post.ry||0; n.state='idle'; }
  else { n.rail=o.rail??Math.floor(rnd()*RAILS.length); const R=RAILS[n.rail]; n.t=RS(R.a0+4,R.a1-4); n.dir=rnd()<.5?1:-1; const p=railPos(n.rail,n.t); g.position.set(p.x,groundY(p.x,p.z),p.z); }
  if(!o.wealthFixed){ const zn=zoneOf(g.position.x,g.position.z); n.wealth=zn==='beach'||zn==='beachstreet'?2:zn==='motel'?0:1; }
  peds.push(n); return n;
}
// town folk
for(let i=0;i<34;i++) addPed({});
// beach people (richer, wander on the sand)
for(let i=0;i<10;i++) addPed({wander:{x0:114,x1:148,z0:-90,z1:90},look:{top:pickS(['tank','tee','polo']),shirt:pickS([0xd8d4c8,0xb86a7a,0x5a9aa0,0xc8b878]),bottom:pickS(['shorts','shorts','chinos']),pants:pickS([0xb89a5a,0x3a6a7a,0x9a4a4a,0xc8c0b0]),hat:pickS(['sunhat','cap',null]),shades:true},wealth:2,wealthFixed:true});
// MOTEL BS
const GANG_LOOK={top:'track',shirt:0x5a2a9a,bottom:'track',pants:0x3a1a6a,shoes:0xd8d4cc,hat:'cap',hatC:0x2b0f5e,chain:true,female:false,beard:'stubble',hairStyle:'short'};
const gang={
  boss:addPed({name:'Big Duke',kind:'boss',post:{x:-90.6,z:22.5,ry:Math.PI/2},look:{...GANG_LOOK,build:'big',hat:'fedora',hatC:0x4a1a7a,shades:true,top:'jacket',jfab:'leather',shirt:0x1e1a1a,inner:0xd8d4cc,bottom:'chinos',pants:0x1c1c1e,beard:'goatee',age:2},likes:'fur',wealth:2,wealthFixed:true,gang:true,hp:140,maxhp:140,join:0}),
  pimps:[ addPed({name:'Velvet Vic',kind:'pimp',post:{x:-17,z:9.2,ry:0},look:{top:'jacket',jfab:'fleece',shirt:0xb0307a,inner:0x1c1c1e,bottom:'chinos',pants:0x2b0f5e,hat:'fedora',hatC:0xb0307a,chain:true,shades:true,female:false,beard:'full'},likes:'fur',wealth:2,wealthFixed:true,gang:true,join:10}),
          addPed({name:'Sugar Ray',kind:'pimp',post:{x:-7,z:9.2,ry:0},look:{top:'jacket',jfab:'leather',shirt:0xc89a3a,inner:0x1c1c1e,bottom:'chinos',pants:0x4a2a7a,hat:'fedora',hatC:0xc89a3a,chain:true,female:false,beard:'stubble'},likes:'fur',wealth:2,wealthFixed:true,gang:true,join:5}) ],
  thugs:['Knuckles','Tiny','Bones','Slick'].map(nm=>addPed({name:nm,kind:'thug',wander:{x0:-98,x1:-58,z0:10,z1:31},look:{...GANG_LOOK,build:nm==='Tiny'?'big':'avg'},gang:true,hp:70,maxhp:70,wealth:0,wealthFixed:true,speed:1.6})),
};
const gangAll=()=>[gang.boss,...gang.pimps,...gang.thugs];
const inTurf=(x,z)=>x>-104&&x<-36&&z>6&&z<69;

function fullJoin(n){ return n.member?100:n.join; }
const memberCount=()=>peds.filter(n=>n.member).length;
const civilians=()=>peds.filter(n=>!n.member&&!n.gang&&n.state!=='dead');

// ---------- ped update
function pedMove(n,tx,tz,sp,dt){ const p=n.g.position, dx=tx-p.x, dz=tz-p.z, d=Math.hypot(dx,dz); if(d<.05) return true; const s=Math.min(d,sp*dt); p.x+=dx/d*s; p.z+=dz/d*s; n.g.rotation.y=Math.atan2(dx,dz); return d<.3; }
function updatePeds(dt,t,focus){
  for(const n of peds){
    const g=n.g, p=g.position, far=dxz(p,focus)>140;
    g.visible=(!far||n.state==='fly')&&!(n.state==='dead'&&g.userData.fadeT<0);
    if(n.attackCD>0) n.attackCD-=dt; if(n.aggroT>0) n.aggroT-=dt; if(n.nod>0) n.nod-=dt;
    let sp=0;
    switch(n.state){
      case 'talk': break;
      case 'dead': if(g.userData.fadeT!==undefined){ g.userData.fadeT-=dt; if(g.userData.fadeT<0) g.visible=false; } break;
      case 'fly': n.vel.y-=22*dt; p.addScaledVector(n.vel,dt); g.rotation.x+=n.spin*dt; const gy=groundY(p.x,p.z);
        if(p.y<=gy&&n.vel.y<0){ p.y=gy; n.vel.multiplyScalar(.3); if(Math.abs(n.vel.y)<2){ n.state='landed'; koPed(n,n.dead?'dead':'ko'); } else n.vel.y*=-.4; }
        pushOut(p,.3); break;
      case 'ko': n.koT-=dt; if(n.koT<=0){ n.state='return'; g.rotation.x=0; p.y=groundY(p.x,p.z); n.hp=n.maxhp; } break;
      case 'hurt': n.koT-=dt; p.addScaledVector(n.vel,dt); n.vel.multiplyScalar(Math.max(0,1-dt*6)); pushOut(p,.35); if(n.koT<=0) n.state=n.gang&&n.kind==='thug'?'chase':'flee'; break;
      case 'flee': { n.koT-=dt; const ax=p.x-player.pos.x, az=p.z-player.pos.z, d=Math.hypot(ax,az)||1; pedMove(n,p.x+ax/d*5,p.z+az/d*5,5.2,dt); pushOut(p,.35); sp=5; if(n.koT<=0&&d>18) n.state='return'; break; }
      case 'chase': { if(n.member||S.gang.status!=='active'){ n.state='return'; break; }
        const tp=player.inCar?player.veh.pos:player.pos, d=dxz(p,tp);
        if(d>32||(!isNight()&&n.aggroT<=0)||S.inside){ n.state='return'; break; }
        if(d>1.15){ pedMove(n,tp.x,tp.z,player.inCar?3:4.6,dt); pushOut(p,.35); sp=4.6; }
        else { g.rotation.y=Math.atan2(tp.x-p.x,tp.z-p.z); if(n.attackCD<=0&&!player.inCar){ n.attackCD=1.3; g.userData.punchT=.28; hurtPlayer(7,n); } }
        break; }
      case 'return': {
        if(n.wander){ n.state='walk'; break; }
        if(n.post){ if(pedMove(n,n.post.x,n.post.z,2,dt)){ n.state='idle'; g.rotation.y=n.post.ry||0; } sp=2; pushOut(p,.35); break; }
        const nr=n.back||(n.back=nearestRail(p.x,p.z)); const q=railPos(nr.rail,nr.t);
        if(pedMove(n,q.x,q.z,2.2,dt)){ n.rail=nr.rail; n.t=nr.t; n.back=null; n.state='walk'; } sp=2.2; pushOut(p,.35); break; }
      case 'idle': if(n.post) break; n.idleT-=dt; if(n.idleT<=0) n.state='walk'; break;
      case 'walk':
        if(n.wander){ const d0=n.target?Math.hypot(n.target.x-p.x,n.target.z-p.z):0;
          if(!n.target||pedMove(n,n.target.x,n.target.z,n.speed,dt)){ if(n.target&&rnd()<.6){ n.state='idle'; n.idleT=RS(2,7); } n.target=wanderTarget(n.wander); n.stuckT=0; }
          else { pushOut(p,.35); const d1=Math.hypot(n.target.x-p.x,n.target.z-p.z); n.stuckT=(d1>d0-n.speed*dt*.4)?(n.stuckT||0)+dt:0; if(n.stuckT>1){ n.target=wanderTarget(n.wander); n.stuckT=0; } }
          sp=n.speed; break; }
        if(n.post){ n.state='idle'; break; }
        { const R=RAILS[n.rail]; const old=n.t; n.t+=n.dir*n.speed*dt;
          if(n.t>R.a1){ n.t=R.a1; n.dir=-1; } if(n.t<R.a0){ n.t=R.a0; n.dir=1; }
          for(const c of R.cross){ if((old-c.t)*(n.t-c.t)<=0&&rnd()<.3){ n.rail=c.rail; n.t=c.at; n.dir=rnd()<.5?1:-1; break; } }
          const q=railPos(n.rail,n.t); const dx=q.x-p.x, dz=q.z-p.z; if(Math.abs(dx)+Math.abs(dz)>.001) g.rotation.y=Math.atan2(dx,dz); p.x=q.x; p.z=q.z;
          if(rnd()<dt*.04){ n.state='idle'; n.idleT=RS(1.5,5); }
          sp=n.speed; }
        break;
    }
    if(n.state!=='fly'&&n.state!=='ko'&&n.state!=='dead'){ const gy=groundY(p.x,p.z); p.y+=(gy-p.y)*Math.min(1,dt*12); }
    if(!far&&n.state!=='ko'&&n.state!=='dead'&&n.state!=='fly') animPerson(g,sp,dt,t);
    // night thugs on their turf
    if(n.kind==='thug'&&(n.state==='walk'||n.state==='idle')&&S.gang.status==='active'&&S.gang.power>=30&&isNight()&&!S.inside&&!player.inCar&&inTurf(player.pos.x,player.pos.z)&&dxz(p,player.pos)<20){ if(n.state!=='chase'){ n.state='chase'; if(!n.warned){ n.warned=1; toast(`<b>${n.name}</b>: "Wrong motel, wrong night."`,'bad'); } } }
  }
}
function pushOut(p,r){ for(const s of solids){ if(p.x<s.x0-r||p.x>s.x1+r||p.z<s.z0-r||p.z>s.z1+r) continue; const cx=clamp(p.x,s.x0,s.x1), cz=clamp(p.z,s.z0,s.z1); let dx=p.x-cx, dz=p.z-cz, d=Math.hypot(dx,dz);
    if(d<r){ if(d<1e-4){ const l=p.x-s.x0, rr=s.x1-p.x, u=p.z-s.z0, b=s.z1-p.z, m=Math.min(l,rr,u,b); if(m===l) p.x=s.x0-r; else if(m===rr) p.x=s.x1+r; else if(m===u) p.z=s.z0-r; else p.z=s.z1+r; } else { p.x=cx+dx/d*r; p.z=cz+dz/d*r; } } }
  for(const c of pillars){ const dx=p.x-c.x, dz=p.z-c.z, d=Math.hypot(dx,dz), m=r+c.r; if(d<m&&d>1e-4){ p.x=c.x+dx/d*m; p.z=c.z+dz/d*m; } } }
function koPed(n,how){ // how: 'ko' | 'dead'
  if(n.state==='dead') return; n.g.rotation.x=-Math.PI/2; n.g.position.y=groundY(n.g.position.x,n.g.position.z)+.1;
  if(how==='dead'){ n.state='dead'; n.dead=true; n.g.userData.fadeT=20; n.deadDay=S.day; } else { n.state='ko'; n.koT=n.gang?40:25; }
}

// ---------- traffic
const traffic=[];
const LANES=[]; for(const x of [...VX,OCEAN_X]){ LANES.push({v:true,c:x-3,dir:1,a0:-102,a1:102}); LANES.push({v:true,c:x+3,dir:-1,a0:-102,a1:102}); }
for(const z of HZ){ LANES.push({v:false,c:z+3,dir:1,a0:-136,a1:93}); LANES.push({v:false,c:z-3,dir:-1,a0:-136,a1:93}); }
const TCOL=[0xff6b6b,0x4ecdc4,0xffe66d,0xaa96da,0xf8a5c2,0x74b9ff,0x55efc4,0xfab1a0];
for(let i=0;i<9;i++){ const L=LANES[Math.floor(rnd()*LANES.length)]; const g=makeCar(pickS(TCOL)); scene.add(g); traffic.push({g,L,t:RS(L.a0+10,L.a1-10),speed:RS(9,13),cur:0,pos:g.position}); }
function updateTraffic(dt,focus){
  for(const c of traffic){
    const L=c.L, dir=L.dir; let block=false;
    const fx=L.v?0:dir, fz=L.v?dir:0; const P=L.v?{x:L.c,z:c.t}:{x:c.t,z:L.c};
    const ahead=(o,dist,wide)=>{ const dx=o.x-P.x, dz=o.z-P.z; const f=dx*fx+dz*fz, s=Math.abs(dx*fz-dz*fx); return f>0&&f<dist&&s<wide; };
    if(VEHS().some(v=>ahead(v.pos,9,2.6))||(!player.inCar&&ahead(player.pos,7,2.2))) block=true;
    if(!block) for(const o of traffic) if(o!==c&&o.L===L&&ahead(o.pos,8,1.5)){ block=true; break; }
    if(!block) for(const pc of police) if(pc.active&&ahead(pc.pos,8,2.6)){ block=true; break; }
    if(!block) for(const n of peds){ if(n.state==='walk') continue; if(ahead(n.g.position,6,1.8)&&n.state!=='dead'){ block=true; break; } }
    c.cur=lerp(c.cur,block?0:c.speed,Math.min(1,dt*(block?5:1.2)));
    c.t+=dir*c.cur*dt;
    if(c.t>L.a1||c.t<L.a0){ const other=LANES.filter(l=>l.v===L.v&&l!==L&&l.dir===L.dir); const nl=pick(LANES); const np=nl.dir>0?nl.a0:nl.a1; const sp=nl.v?{x:nl.c,z:np}:{x:np,z:nl.c};
      if(dxz(sp,focus)>45){ c.L=nl; c.t=np; } else { c.t=clamp(c.t,L.a0,L.a1); c.L=LANES.find(l=>l.v===L.v&&Math.abs(l.c-L.c)===6&&l.dir===-L.dir)||L; } }
    const Q=c.L.v?{x:c.L.c,z:c.t}:{x:c.t,z:c.L.c};
    c.g.position.set(Q.x,0,Q.z); c.g.rotation.y=c.L.v?(c.L.dir>0?0:Math.PI):(c.L.dir>0?Math.PI/2:-Math.PI/2);
    c.g.visible=dxz(Q,focus)<160; c.g.userData.wheels.forEach(w=>w.rotation.x+=c.cur*dt/.46);
  }
}

// ---------- police
const police=[];
for(let i=0;i<3;i++){ const g=makeCar(0xffffff,'police'); g.visible=false; scene.add(g); police.push({g,pos:g.position,h:0,speed:0,active:false,bustT:0,stuck:0}); }
let lastCrime=-99, sirenT=0;
function crime(stars,why){
  if(stars<=0) return; if(isNight()&&hasPerk('ghost')) stars*=.5;
  S.wanted=Math.min(5,S.wanted+stars); lastCrime=performance.now()/1000;
  if(why) toast(`<b>★ Police</b> ${why}`,'bad',2600);
}
function spawnPolice(pc){
  const focus=player.inCar?player.veh.pos:player.pos; let best=null;
  for(let k=0;k<30;k++){ const L=pick(LANES); const t=RS(L.a0+5,L.a1-5); const p=L.v?{x:L.c,z:t}:{x:t,z:L.c}; const d=dxz(p,focus); if(d>55&&d<95){ best={p,L}; break; } }
  if(!best) return; pc.pos.set(best.p.x,0,best.p.z); pc.h=Math.atan2(focus.x-best.p.x,focus.z-best.p.z); pc.speed=18; pc.active=true; pc.g.visible=true; pc.bustT=0; pc.stuck=0;
}
function updatePolice(dt,t){
  const want=S.wanted>=.95?Math.min(3,Math.ceil(S.wanted-.05)):0;
  const act=police.filter(p=>p.active).length;
  if(act<want&&!S.inside){ const pc=police.find(p=>!p.active); if(pc) spawnPolice(pc); }
  const tp=player.inCar?player.veh.pos:player.pos; let near=false;
  for(const pc of police){ if(!pc.active) continue;
    if(want===0||S.inside){ if(dxz(pc.pos,tp)>40||S.inside){ pc.active=false; pc.g.visible=false; continue; } }
    const d=dxz(pc.pos,tp); if(d<45) near=true;
    const tx=want>0?tp.x:pc.pos.x+Math.sin(pc.h)*20, tz=want>0?tp.z:pc.pos.z+Math.cos(pc.h)*20;
    const desired=Math.atan2(tx-pc.pos.x,tz-pc.pos.z); pc.h+=clamp(angDiff(desired,pc.h),-2.6*dt,2.6*dt);
    const target=want===0?10:d<10?Math.max(4,d*1.3):Math.min(31,12+d*.6);
    pc.speed=lerp(pc.speed,target,Math.min(1,dt*1.8)); if(UI.menu||UI.dlg) pc.speed*=.9;
    pc.pos.x+=Math.sin(pc.h)*pc.speed*dt; pc.pos.z+=Math.cos(pc.h)*pc.speed*dt;
    const push=carCollide(pc.pos,pc.h,pc); if(push>.05){ pc.speed*=.7; pc.stuck+=dt; } else pc.stuck=Math.max(0,pc.stuck-dt*.5);
    if(pc.stuck>2.5){ spawnPolice(pc); }
    pc.g.position.copy(pc.pos); pc.g.rotation.y=pc.h; pc.g.userData.wheels.forEach(w=>w.rotation.x+=pc.speed*dt/.46);
    const L=pc.g.userData.lights; const on=Math.floor(t*6)%2; L[0].material=MB(on?0xff2a2a:0x551111); L[1].material=MB(on?0x220d55:0x2a6bff);
    if(want>0&&d<6.5&&(!player.inCar||Math.abs(player.veh.speed)<6)){ pc.bustT+=dt; if(pc.bustT>1.3){ busted(); return; } } else pc.bustT=Math.max(0,pc.bustT-dt);
    // police hitting peds just pushes them
  }
  if(S.wanted>0){ sirenT-=dt; if(sirenT<=0&&police.some(p=>p.active&&dxz(p.pos,tp)<70)){ sirenT=.5; beep(Math.floor(t*2)%2?880:660,.4,'triangle',.012); }
    if(!near&&t-lastCrime>10){ S.wanted=Math.max(0,S.wanted-dt*.07); if(S.wanted<.6) S.wanted=0; } }
}

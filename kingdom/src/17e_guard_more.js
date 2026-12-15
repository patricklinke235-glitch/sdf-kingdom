// ===================== 17e GUARD, the rest of step 6 : Guard Drones (3.6, 5.3 : from 2 stars, they follow and reveal you, never hit ; 2 hits
// destroy one), shoplifting at the stalls and Mother Agathe's back door at night (3.7). Numbers : data/guard.json, block "drones".
const GDR=Object.assign({drones_by_stars:[0,0,1,2,2,2],radius_m:25,height_m:2.7,speed_mps:7.5,hits:2},GH.drones||{});
const DRONES=[];
for(let i=0;i<2;i++){ const g=new THREE.Group(), M=new THREE.MeshLambertMaterial({color:0x6e6e72}), D=new THREE.MeshLambertMaterial({color:0x2a2a2e});
  const body=new THREE.Mesh(new THREE.BoxGeometry(.5,.16,.5),M); g.add(body); const rot=[];
  for(const [x,z] of [[.36,.36],[-.36,.36],[.36,-.36],[-.36,-.36]]){ const r=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.02,10),D); r.position.set(x,.1,z); g.add(r); rot.push(r); }
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:0xffffff})); eye.position.set(0,-.1,.2); g.add(eye);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(1.6,2.6,16,1,true),new THREE.MeshBasicMaterial({color:0xe8f0ff,transparent:true,opacity:.07,depthWrite:false,side:THREE.DoubleSide})); cone.position.y=-1.4; g.add(cone);   // a fake searchlight (no real light : the light count stays the same)
  g.visible=false; scene.add(g); DRONES.push({i,g,eye,cone,rot,pos:V3(),active:false,hits:0,seen:false}); }
function gd7Tick(dt){ if(GAME.state!=='play') return; const want=GDR.drones_by_stars[S.heat.stars]||0; let n=0; const t=GAME.t;
  for(const d of DRONES){ if(d.active&&!d.down){ if(n>=want){ d.active=false; d.g.visible=false; continue; } n++; } }
  for(const d of DRONES){ if(n>=want) break; if(d.active||d.down) continue; const a=player.h+Math.PI; d.pos.set(player.pos.x+Math.sin(a)*30,player.pos.y+GDR.height_m,player.pos.z+Math.cos(a)*30); d.active=true; d.hits=0; d.g.visible=true; n++; }
  for(const d of DRONES){ if(d.down){ d.pos.y-=dt*6; d.g.position.copy(d.pos); d.g.rotation.z+=dt*6; if(d.pos.y<hAt(d.pos.x,d.pos.z)){ d.down=false; d.active=false; d.g.visible=false; } continue; } if(!d.active) continue;
    const tp=S.heat.lastPos||player.pos, oa=GAME.t*.4+d.i*Math.PI, tgt={x:tp.x+Math.sin(oa)*3,z:tp.z+Math.cos(oa)*3}, dx=tgt.x-d.pos.x, dz=tgt.z-d.pos.z, L=Math.hypot(dx,dz), s=Math.min(L,GDR.speed_mps*dt);
    if(L>.4){ d.pos.x+=dx/L*s; d.pos.z+=dz/L*s; } d.pos.y=lerp(d.pos.y,Math.max(hAt(d.pos.x,d.pos.z),player.pos.y)+GDR.height_m+Math.sin(t*2+d.pos.x)*.12,Math.min(1,dt*3));
    d.g.position.copy(d.pos); d.g.rotation.y=Math.atan2(player.pos.x-d.pos.x,player.pos.z-d.pos.z); for(const r of d.rot) r.rotation.y+=dt*60;
    d.seen=dxz(d.pos,player.pos)<GDR.radius_m&&g6Los({x:d.pos.x,y:d.pos.y-1.6,z:d.pos.z},player.pos);
    d.eye.material.color.setHex(d.seen&&Math.sin(t*14)>0?0xff2a2a:0xffffff);   // it blinks red once it has seen you
    if(d.seen){ S.heat.seen=true; S.heat.unseenT=0; S.heat.lastPos=player.pos.clone(); } } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); gd7Tick(dt); }; }
// fists : a drone hovers low enough to punch. 2 hits, it falls and drops a Drone Battery (no star for a drone : E6-19)
G6HIT.push(sw=>{ for(const d of DRONES){ if(!d.active||d.down||sw.hit.has(d)||!g6InReach(d.pos,sw)) continue; sw.hit.add(d); d.hits++; g6Fx(V3(d.pos.x,d.pos.y-1.3,d.pos.z),'!');
  if(d.hits>=GDR.hits){ d.down=true; S.cult.batteries=(S.cult.batteries||0)+1; msg('The drone falls. <i>Drone Battery</i> +1',2.2); SFX.forge(); } } });

// ---------- shoplifting (3.7) : a stall, once a day each. One cheap fabric. Seen = +1 star
const SL7={};
STALLS.forEach((s,i)=>addInteract({pos:V3(s.x,hAt(s.x,s.z),s.z),r:2.6,label:()=>'Steal from the stall',when:()=>SL7[i]!==S.cult.day,
  act:()=>{ SL7[i]=S.cult.day; const k=Math.random()<.7?'cotton':'hide'; if(FABRICS[k]){ S.mat[k]=(S.mat[k]||0)+1; renderInv(); msg(`${FABRICS[k].n} +1`,1.6); } SFX.blip(); if(crime('shoplift')) say('Stall keeper',['Thief! THIEF!']); }}));
// ---------- Mother Agathe's back door at night (3.7) : a free dig in the bins. Seen = +1 star and the alarm
{ const bx=HOARD.x-Math.cos(HOARD.ry)*9, bz=HOARD.z+Math.sin(HOARD.ry)*9; let night=-1;
  addInteract({pos:V3(bx,hAt(bx,bz),bz),r:2.4,label:()=>"Mother Agathe's back door",when:()=>g6Night()&&night!==S.cult.day,
    act:()=>{ night=S.cult.day; const B=VBIN(), o=B.odds, r=Math.random(), tier=r<o[0]?0:r<o[0]+o[1]?1:2; let k=pickS(B.pool[tier]); if(!FABRICS[k]) k='cotton';
      S.mat[k]=(S.mat[k]||0)+1; renderInv(); const f=FABRICS[k]; SFX.blip(); toast(f.r,f.n,'From the bins, through the back door. Free.'); msg('<i>(You slip in the back and dig a bin for free.)</i>',1.8);
      if(crime('back_door')){ for(let k=0;k<6;k++) setTimeout(()=>{ try{ beep(880,.18,'square',.05,0,1); }catch(e){} },k*260); msg('<b>The alarm bell!</b>',2.2); } } }); }

if(new URLSearchParams(location.search).has('droneprobe')) setTimeout(()=>{ try{ const P=(...a)=>console.log('DRONEPROBE',...a);
  player.pos.set(0,hAt(0,38),38); heatAdd(3); __sdf.sim(60*6); P('stars',S.heat.stars,'drones',DRONES.filter(d=>d.active).length,'seen',DRONES.map(d=>d.seen).join(','),'dist',DRONES.map(d=>dxz(d.pos,player.pos).toFixed(1)).join(','));
  const d=DRONES.find(d=>d.active); d.pos.set(player.pos.x+Math.sin(player.h)*1,d.pos.y,player.pos.z+Math.cos(player.h)*1); for(let k=0;k<2;k++) G6HIT.forEach(f=>f({hit:new Set(),mult:1})); P('drone down',d.down,'batteries',S.cult.batteries);
  heatSet(0); P('stall interacts',INTERACT.filter(o=>o.label()==='Steal from the stall').length);
}catch(e){ console.log('DRONEPROBE FAIL',e.stack); } },3500);

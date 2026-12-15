// ===================== 13 ATTACKS : step 3 of the design document. The demo creatures get the attacks of section 10.11 they were missing,
// each one announced (10.9.7 : at least 0.4 s, 0.8 s for a heavy one), each one taking a fixed number of Life. The numbers are in data/balance.json
const MOVE=k=>BAL.creatures[k].moves;
// ---------- thrown things : the imps' embers, the Brute's stones. They fly in an arc and a roll goes through them
const SHOTS=[];
const SHOT_G=new THREE.IcosahedronGeometry(1,0);
function throwShot(from,o){ const to=player.pos.clone().add(V3(player.vel?player.vel.x*.3:0,1,player.vel?player.vel.z*.3:0)); const dx=to.x-from.x, dz=to.z-from.z, d=Math.hypot(dx,dz)||1, T=d/o.speed;
  const m=new THREE.Mesh(SHOT_G,new THREE.MeshBasicMaterial({color:new THREE.Color(o.color).multiplyScalar(o.glow||1)})); m.scale.setScalar(o.size); m.position.copy(from); scene.add(m);
  SHOTS.push({m,v:V3(dx/T,(to.y-from.y)/T+4.9*T,dz/T),life:T+1.2,o}); }
function updateShots(dt){ for(let i=SHOTS.length-1;i>=0;i--){ const s=SHOTS[i], p=s.m.position; s.life-=dt; s.v.y-=9.8*dt; p.addScaledVector(s.v,dt); s.m.rotation.x+=dt*7; s.m.rotation.y+=dt*5;
    if(s.o.trail) GLOWP.spawn(p.x,p.y,p.z,RS(-.3,.3),RS(0,.4),RS(-.3,.3),.35,.14,COL(s.o.color).multiplyScalar(2),1,0,0,.95);
    const td=Math.hypot(player.pos.x-p.x,player.pos.y+1-p.y,player.pos.z-p.z); let end=s.life<=0||p.y<hAt(p.x,p.z)+.05||solidAt(p.x,p.z,.1)&&p.y<hAt(p.x,p.z)+3;
    if(!end&&td<.8+s.o.size&&!player.dead&&!player.iframe){ if(hurtPlayer(s.o.dmg,p,s.o.min||0)&&s.o.burn) addEffect('burn',{dps:s.o.burn,s:s.o.burn_s}); end=true; }
    if(end){ burst(p.clone(),s.o.color,s.o.size>.25?30:18,3,.6); if(s.o.size>.25){ SHAKE=Math.max(SHAKE,dxz(player.pos,p)<8?.5:.1); } scene.remove(s.m); s.m.material.dispose(); SHOTS.splice(i,1); } } }
function emberThrow(c){ const M=MOVE('imp').ember, p=c.pos.clone().add(V3(Math.sin(c.h)*.5,1.1,Math.cos(c.h)*.5)); throwShot(p,{speed:13,dmg:M.damage,burn:M.burn_per_s,burn_s:M.burn_s,color:0xff6a1a,glow:3,size:.14,trail:true}); SFX.slash(); }
function stoneThrow(c){ const M=MOVE('brute').stone, p=c.pos.clone().add(V3(Math.sin(c.h)*1.2,2.8,Math.cos(c.h)*1.2)); throwShot(p,{speed:15,dmg:M.damage,color:0x5a5248,size:.42}); SFX.growl(); }
// ---------- the goblin thief : no damage, he takes one fabric and keeps it until he dies (10.11, Blackwood)
const STEAL_ORDER=['silk','spore','hide','fur','cotton'];
function goblinSteal(c){ const k=STEAL_ORDER.find(k=>(S.mat[k]||0)>0); if(!k) return false; S.mat[k]--; (c.stolen=c.stolen||[]).push(k); renderInv(); renderGoals();
  msg('A goblin thief snatches your '+FABRICS[k].n+' ! Kill him to get it back.',2.6); beep(1300,.12,'square',.04); beep(900,.16,'square',.03,.08); return true; }
// ---------- the Hollow Rider's icy cry : no damage, you are slowed 3 s (10.11, The Moor)
function riderCry(c){ const M=MOVE('rider').cry; addEffect('slow',{pct:M.slow_pct,s:M.slow_s}); msg('An icy cry. Your legs go heavy.',2); SFX.shriek(); for(let i=0;i<30;i++) GLOWP.spawn(c.pos.x+RS(-1,1),c.pos.y+2.2,c.pos.z+RS(-1,1),RS(-4,4),RS(0,1),RS(-4,4),1.1,.3,COL(0x9af0ff).multiplyScalar(2),1,0,0,.92); }

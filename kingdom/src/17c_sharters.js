// ===================== 17c SHARTERS (build step 6) : the thieves of the Low (5.3, 5.4 [DÉCIDÉ : they rob passers-by, your stock, your sellers ;
// the three protections are all kept]). Their threat once your first member joins, groups at night in the Low that take 5 % of your money
// and run, and from 10 % of the town the nightly roll on your stock and your sellers. Numbers : data/guard.json, block "sharters".
const SHX=GUARD.sharters, SHARTERS=[];
function sh6Make(){ const g=makeFolk({skin:pickS(SKINS),hair:0x2a1d14,top:'tunic',topC:0x5a4a3a,fab:'twill',ragged:true,cloak:0x4a3e30,hat:'hood',hatC:0x3a3028,bottom:'hose',botC:0x2a2420,feet:'boots',build:'thin'});
  compactRig(g); scene.add(g); g.visible=false; g.traverse(m=>{ if(m.isMesh) m.castShadow=true; });
  const coin=new THREE.Mesh(new THREE.TorusGeometry(.05,.018,6,10),new THREE.MeshLambertMaterial({color:0xb89a58,emissive:0x5a4a20})); coin.position.set(0,1.25,.2); g.add(coin);   // the Holed Coin on its cord
  const c={g,pos:V3(),h:0,speed:0,hp:SHX.hp,state:'off',t:0,cd:0,stolen:0,active:false,side:1,stuck:0}; SHARTERS.push(c); return c; }
for(let i=0;i<3;i++) sh6Make();
{ const _la=lookActors; lookActors=function(all){ const a=_la(all); for(const c of SHARTERS) a.push(c.g); return a; }; }
S.sharters={nextNight:0,threat:false,threatT:-1,weeksPaid:0};
const sh6Week=()=>Math.floor((S.cult?S.cult.day:0)/7);
function sh6Protected(){ return S.cult.padlock||S.cult.paidWeek===sh6Week()||(typeof c6Staff==='function'&&c6Staff().some(r=>r.job==='guard')); }

// ---------- spawning : a group of 2 or 3 at night in the Low, out of the camera ; one collector for the threat
function sh6Spawn(n,state){ let k=0; for(const c of SHARTERS){ if(c.active||k>=n) continue; const a=player.h+Math.PI+RS(-1,1);
  for(let j=0;j<10;j++){ const r=RS(20,28), x=player.pos.x+Math.sin(a+j*.5)*r, z=player.pos.z+Math.cos(a+j*.5)*r; if(hAt(x,z)>1&&!solidAt(x,z,.6)){ c.pos.set(x,hAt(x,z),z); c.active=true; c.g.visible=true; c.hp=SHX.hp; c.state=state; c.t=0; c.cd=RS(.5,1.5); c.stolen=0; k++; humRevive(c.g); break; } } } return k; }
function sh6Run(c,tx,tz,sp,dt){ return g6Steer(c,tx,tz,sp,dt); }
function sh6Update(c,dt,t){ if(!c.active) return; const d=dxz(c.pos,player.pos);
  if(c.state==='dead'){ c.t-=dt; if(c.t<=0){ c.active=false; c.g.visible=false; } return; }
  if(c.state==='collect'){ if(d>2.4) sh6Run(c,player.pos.x,player.pos.z,3.2,dt); else { c.state='leave'; c.t=12; say('A Sharter',[...SHX.threat]); S.sharters.threat=true; } }
  else if(c.state==='rob'){ c.cd-=dt; if(d>1.5) sh6Run(c,player.pos.x,player.pos.z,4.6,dt);
    else if(c.cd<=0){ c.cd=1.6; SFX.slash();
      if(!SHARTERS.some(o=>o.stolen)&&S.money>0){ const n=Math.max(1,Math.round(S.money*SHX.steal_money_pct/100)); S.money-=n; c.stolen=n; renderMoney(); msg(`A Sharter cut your purse : -${n} $`,2.4); for(const o of SHARTERS) if(o.active&&o.state==='rob'){ o.state='flee'; o.t=14; } }
      else if(hurtPlayer(SHX.knife,c.pos)) player.bySharter=GAME.t; } }
  else if(c.state==='flee'||c.state==='leave'){ c.t-=dt; const ax=c.pos.x*2-player.pos.x, az=c.pos.z*2-player.pos.z; sh6Run(c,ax,az,c.state==='flee'?5.2:1.6,dt);
    if(c.t<=0||d>55){ c.active=false; c.g.visible=false; c.state='off'; } }
  c.pos.y=hAt(c.pos.x,c.pos.z); c.g.position.copy(c.pos); c.g.rotation.y=c.h; const cd=dxz(c.pos,camera.position); farFolk(c.g,cd); animFolk(c.g,c.speed,dt,t); c.speed=0; }
// hitting a Sharter is self-defence, not a crime (E6-13). Beaten : he drops what he took, and a little more
G6HIT.push(sw=>{ for(const c of SHARTERS){ if(!c.active||c.state==='dead'||sw.hit.has(c)||!g6InReach(c.pos,sw)) continue; sw.hit.add(c); const dmg=g6Dmg(sw); c.hp-=dmg; g6Fx(c.pos,dmg);
  if(c.state==='collect'||c.state==='leave'){ c.state='rob'; }
  if(c.hp<=0){ c.state='dead'; c.t=15; humDie(c.g); const n=c.stolen+SHX.loot[0]+Math.floor(Math.random()*(SHX.loot[1]-SHX.loot[0]+1)); S.money+=n; c.stolen=0; if(typeof c6Cash==='function') c6Cash(); msg(`The Sharter drops his purse : +${n} $`,2.4); }
  else if(c.state==='rob'&&c.hp<SHX.hp*.5){ c.state='flee'; c.t=10; } } });

// ---------- every frame
function sh6Tick(dt){ if(GAME.state!=='play') return; const t=GAME.t, X=S.sharters;
  for(const c of SHARTERS) sh6Update(c,dt,t);
  // the threat (5.4) : the first time you are in the Low after your first member joins, a collector comes to say how it works
  if(!X.threat&&S.cult&&S.cult.cit.some(r=>r.state==='member')&&zoneName(player.pos)==='THE LOW'&&!UI.dlg&&!SHARTERS.some(c=>c.active)){ if(X.threatT<0) X.threatT=t+8; else if(t>X.threatT) sh6Spawn(1,'collect'); }
  // at night in the Low, now and then a group (5.3 : groups of 2 to 4, at night, in the Low)
  if(g6Night()&&zoneName(player.pos)==='THE LOW'&&t>X.nextNight&&!SHARTERS.some(c=>c.active)&&!UI.dlg&&!player.dead){ X.nextNight=t+RS(90,160);
    const n=SHX.night_group[0]+Math.floor(Math.random()*(SHX.night_group[1]-SHX.night_group[0]+1)); if(sh6Spawn(n,'rob')) msg('Footsteps behind you…',2); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); sh6Tick(dt); }; }

// ---------- the nightly roll on your stock and your sellers (from 10 % of the town). Any one protection : 1 in 100
{ const _od=c6OnDay; c6OnDay=function(){ _od(); if(townPct()<SHX.from_pct) return; const ch=sh6Protected()?SHX.protected_chance:SHX.stock_chance;
  if(S.cult.stock.length&&Math.random()<ch){ const n=Math.min(S.cult.stock.length,SHX.stock_pieces[0]+Math.floor(Math.random()*(SHX.stock_pieces[1]-SHX.stock_pieces[0]+1)));
    const gone=S.cult.stock.splice(0,n).map(p=>p.name); toast(1,'The Sharters were in your stock',gone.join(', ')); }
  const sellers=c6Staff().filter(r=>r.job==='seller'); if(sellers.length&&!S.cult.chapters?.us_and_them&&Math.random()<ch){ const r=sellers[Math.floor(Math.random()*sellers.length)];
    r.trust=Math.max(0,r.trust-SHX.seller_trust_loss); const lost=S.cult.stock.splice(0,S.cult.stock.length).length; msg(`The Sharters robbed ${r.name}${lost?` : ${lost} pieces gone`:''}. Trust -${SHX.seller_trust_loss}.`,3.4); } }; }

// ---------- the three protections : a Padlock at Gideon's Machine Stall, a member posted as Guard, or the weekly payment (P menu)
if(DUNMERE.npcs.gideon){ const g=DUNMERE.npcs.gideon; addInteract({pos:g.talk.pos,r:2.4,label:()=>`Buy a Padlock (${SHX.padlock_price} $)`,when:()=>S.sharters.threat&&!S.cult.padlock,
  act:()=>{ if(S.money<SHX.padlock_price){ say('Gideon Thrupp',[`${SHX.padlock_price}. Not a coin less. Sharters don't do discounts either.`]); return; } S.money-=SHX.padlock_price; S.cult.padlock=true; c6Cash(); say('Gideon Thrupp',['There. Iron. Let them chew on that.']); }}); }
c6SharterTab=function(){ const w=sh6Week(), paid=S.cult.paidWeek===w, gs=c6Staff().filter(r=>r.job==='guard').map(r=>r.name);
  return `<div class="s">${S.sharters.threat?'The Sharters run the Low. From 10 % of Dunmere they come for your stock and your sellers (1 night in 10).':'Nobody has come asking for money. Yet.'}</div>`+
   `<div class="row"><span>Padlock on your stock</span><span>${S.cult.padlock?'<b>yes</b>':`no · Gideon's Machine Stall, ${SHX.padlock_price} $`}</span></div>`+
   `<div class="row"><span>A member posted as Guard</span><span>${gs.length?'<b>'+gs.join(', ')+'</b>':'nobody'}</span></div>`+
   `<div class="row"><span>Paid this week (${SHX.weekly_payment} $)</span><span>${paid?'<b>yes</b>':'no'}</span></div>`+
   `<div class="row"><span>Protected</span><span>${sh6Protected()?'<b>yes · 1 night in 100</b>':'<b style="color:#e88">no</b>'}</span></div>`+
   (S.sharters.threat&&!paid?`<div style="opacity:.6;margin-top:10px"><span class="k">W</span>pay the Sharters ${SHX.weekly_payment} $ for this week</div>`:''); };
c6SharterKey=function(code){ if(code==='KeyW'&&S.sharters.threat&&S.cult.paidWeek!==sh6Week()){ if(S.money<SHX.weekly_payment){ msg('Not enough money.',1.8); return; } S.money-=SHX.weekly_payment; S.cult.paidWeek=sh6Week(); S.sharters.weeksPaid++; c6Cash(); msg('Paid. The Low leaves your rags alone this week.',2.4); } };
if(new URLSearchParams(location.search).has('sharterprobe')) setTimeout(()=>{ try{ const P=(...a)=>console.log('SHPROBE',...a);
  C6TOBIN.state='member'; player.pos.set(0,hAt(0,96),96); __sdf.sim(60*10); P('threat collector active',SHARTERS.filter(c=>c.active).map(c=>c.state).join(','),'dlg',!!UI.dlg);
  while(UI.dlg) nextLine(); P('threat',S.sharters.threat); S.nightTarget=1; S.nightK=1; S.sharters.nextNight=0; for(const c of SHARTERS){ c.active=false; c.g.visible=false; } S.money=200;
  __sdf.sim(60*12); P('night group',SHARTERS.filter(c=>c.active).map(c=>c.state).join(','),'money',S.money);
  S.cult.flags={}; for(let i=1;i<40;i++) S.cult.cit[i].state='member'; P('pct',townPct().toFixed(1)); S.cult.stock.push(newPiece('tuque',['cotton'],1,'A'),newPiece('tuque',['cotton'],1,'B')); SHX.stock_chance=1; c6OnDay(); P('stock after roll',S.cult.stock.length);
  UI.cult='menu'; C6M.tab=3; c6MenuDraw(); P('tab',$('c6menu').textContent.slice(30,140)); closeCult();
}catch(e){ console.log('SHPROBE FAIL',e.stack); } },3500);

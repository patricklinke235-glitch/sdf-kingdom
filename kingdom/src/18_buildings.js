// ===================== 18 BUILDINGS (step 7, design document 5.8 and 6) : the cabins, the shared chest, the bag you carry, the rooms you walk into,
// waking up at the last cabin. The numbers are in data/buildings.json. Thornhollow Cottage is 18b, the Land Office 18c, the teleporter 18d.
// For step 8 (the other biomes), see bldPlaceCabin below : one call per cabin, plus bldPlate, bldChestSpot, bldMachineSpot for its inside.
const BLD=await loadData('buildings');
const BLDK=Object.fromEntries(BLD.cabins.map(c=>[c.id,c]));
// ---------- state (S.st, so a new game starts clean : freshSt copies S_ST_DEFAULTS)
Object.assign(S_ST_DEFAULTS,{owned:{},adds:{},chapelPieces:[],chest:{lvl:0,mat:{}},carryLvl:0,lastCabin:null,visited:{},guardians:{},marked:null,thornLit:false,quillMet:false});
for(const [k,v] of Object.entries(S_ST_DEFAULTS)) if(S.st[k]===undefined) S.st[k]=JSON.parse(JSON.stringify(v));
const bldOwned=id=>!!S.st.owned[id];
function bldVisited(id){ S.st.visited[id]=true; }            // step 8 : call it when the hero first reaches a cabin's place (placed cabins do it by themselves at 25 m)
function bldGuardianBeaten(id){ S.st.guardians[id]=true; }   // step 8 : call it when the guardian of a cabin (buildings.json "guardian") is beaten
// what the Land Office asks before it sells a cabin (6.4 : "y être allé et avoir battu le gardien du coin")
function bldCanBuy(id){ const c=BLDK[id]; if(!c) return 'unknown';
  if(id==='thornhollow') return S.st.thornFound||S.st.thornhollowFound?'':'You have never set foot there.';
  if(c.visit&&!S.st.visited[id]) return 'You have never set foot there.';
  if(c.guardian&&!S.st.guardians[id]) return 'Beat '+c.guardian+' first.'; return ''; }
// for the cult (step 6) : how many members can work for you (6.3), and the trust the chapel gives
function bldMemberCap(){ const C=BLD.chapel, n=S.st.chapelPieces.length; if(!S.st.adds.chapel) return C.members_start;
  const big=['The nave','The rood loft','The altar'].every(x=>S.st.chapelPieces.some(i=>(BLD.chapel_pieces[i]||{}).n===x));
  return C.members_start+Math.floor(n/C.pieces_per_level)*C.members_per_level+(big?C.members_chapel_bonus:0); }
function bldTrustBonusPct(){ return S.st.chapelPieces.length*BLD.chapel.trust_per_piece_pct; }
function bldWantedStars(){ return S.stars??S.wanted??S.st.stars??0; }   // step 6 (the Guard) : reassign this if the stars live elsewhere
// ---------- building materials (6.3) : they ride in S.mat like the fabrics, so the bag, the chest and the inventory chips handle them
for(const [k,m] of Object.entries(BLD.materials)) if(!FABRICS[k]) FABRICS[k]={n:m.n,c:parseInt(m.c.slice(1),16),r:0,build:true};
const BLD_MATN=k=>(FABRICS[k]||{n:k}).n;
// ---------- slots : a stack of the same thing takes one slot (up to 99), a sewn piece takes one (6.4.1, 6.4.2)
const stackSlots=m=>Object.values(m).reduce((a,n)=>a+(n>0?Math.ceil(n/BLD.stack_max):0),0);
const bagPieces=()=>S.pieces.filter(p=>!p.given&&!p.stored&&p!==S.wear);
const bagUsed=()=>stackSlots(S.mat)+bagPieces().length;
const bagCap=()=>BLD.carry_levels[S.st.carryLvl].slots+(S.backSlots||0);   // S.backSlots : the backpack worn on the back (13), when step 5 adds it
const chestUsed=()=>stackSlots(S.st.chest.mat)+S.pieces.filter(p=>p.stored).length;
const chestCap=()=>BLD.chest_levels[S.st.chest.lvl].slots;
const needsSlot=(have,add=1)=>Math.ceil(((have||0)+add)/BLD.stack_max)-Math.ceil((have||0)/BLD.stack_max);
function bagRoomFor(k,n=1){ return bagUsed()+needsSlot(S.mat[k],n)<=bagCap(); }
// the bag is full : a loot beam you walk into stays on the ground (the loot code is 08_game.js)
let bldFullT=0;
{ const _ul=updateLoot; updateLoot=function(dt){ bldFullT-=dt; const moved=[];
    if(bagUsed()>=bagCap()) for(const L of LOOT) if(needsSlot(S.mat[L.mat])>0&&dxz(player.pos,L.p)<1.6){ moved.push(L); L.p.x+=1e5; if(bldFullT<=0){ bldFullT=4; msg('Your bag is full.<br><small>Put things in the shared chest, at a cabin or in your cave.</small>',2.6); } }
    _ul(dt); for(const L of moved) L.p.x-=1e5; }; }
// stored pieces stay in S.pieces (so nothing forgets you sewed them) with p.stored = true ; the inventory chips only show what you carry
{ const _ri=renderInv; renderInv=function(){ const keep=S.pieces; S.pieces=keep.filter(p=>!p.stored); try{ _ri(); } finally { S.pieces=keep; }
    const e=$('inv'); if(e) e.insertAdjacentHTML('beforeend',`<div class="chip panel" style="color:#d8b46a"><i></i><span style="color:var(--cream)">Bag ${bagUsed()} / ${bagCap()}</span></div>`); }; }
// ---------- paying : money, and materials from the bag first, then from the chest
function bldLack(price,mats){ const L=[]; if(S.money<price) L.push((price-S.money).toLocaleString('en')+' $');
  for(const [k,n] of Object.entries(mats||{})){ const have=(S.mat[k]||0)+(S.st.chest.mat[k]||0); if(have<n) L.push((n-have)+' '+BLD_MATN(k)); } return L; }
function bldPay(price,mats){ if(bldLack(price,mats).length) return false; S.money-=price;
  for(const [k,n] of Object.entries(mats||{})){ let r=n; const a=Math.min(r,S.mat[k]||0); S.mat[k]=(S.mat[k]||0)-a; r-=a; if(r>0) S.st.chest.mat[k]-=r; }
  renderMoney(); renderInv(); return true; }
const bldCost=(price,mats)=>[price?price.toLocaleString('en').replace(/,/g,' ')+' $':'free',...Object.entries(mats||{}).map(([k,n])=>n+' '+BLD_MATN(k))].join(' · ');

// ======================================================================= the menu panel (the chest, the Land Office, the teleporter, the chapel)
const BUI={open:false,render:null,acts:[]};
{ const st=document.createElement('style'); st.textContent=
  '#bld{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(880px,94vw);max-height:88vh;overflow:auto;padding:20px 24px;display:none;pointer-events:auto;z-index:12}'+
  '#bld.on{display:block}#bld h2{margin:0 0 4px;font:900 22px Cinzel,serif;letter-spacing:.3em;color:var(--gold)}#bld p.h{margin:0 0 12px;font-style:italic;color:rgba(239,233,223,.72)}'+
  '#bld .cols{display:flex;gap:18px}#bld .col{flex:1;min-width:0}#bld h3{font:700 12px Cinzel,serif;letter-spacing:.22em;color:var(--gold);margin:12px 0 6px}'+
  '#bld .row{display:flex;align-items:center;gap:10px;padding:6px 9px;margin:3px 0;border:1px solid rgba(216,180,106,.18);background:rgba(0,0,0,.28);cursor:pointer}'+
  '#bld .row:hover{border-color:var(--gold)}#bld .row.no{opacity:.5;cursor:default}#bld .row.no:hover{border-color:rgba(216,180,106,.18)}#bld .row.on{border-color:var(--blue)}'+
  '#bld .row .t{flex:1;min-width:0}#bld .row small{display:block;opacity:.68;font-size:12px}#bld .row .p{font:700 12px Cinzel,serif;color:var(--gold);white-space:nowrap;text-align:right}'+
  '#bld .dot{width:10px;height:10px;border-radius:50%;flex:none}#bld .x{margin-top:12px;font:12px Cinzel,serif;letter-spacing:.2em;color:rgba(239,233,223,.6)}'+
  '#bld canvas{display:block;width:100%;border:1px solid var(--line);margin:4px 0 8px}#bld .empty{opacity:.5;font-style:italic;padding:4px 9px}'+
  '#tpfade{position:fixed;inset:0;background:#dff6ff;opacity:0;pointer-events:none;transition:opacity 1.5s;z-index:14}#tpfade.on{opacity:1}';
  document.head.appendChild(st);
  const d=document.createElement('div'); d.id='bld'; d.className='panel'; document.body.appendChild(d);
  const f=document.createElement('div'); f.id='tpfade'; document.body.appendChild(f);
  d.addEventListener('click',e=>{ const r=e.target.closest('[data-k]'); if(!r||r.classList.contains('no')) return; const a=BUI.acts[+r.dataset.k]; if(a){ SFX.blip(); a(); if(BUI.open) bldRefresh(); } }); }
// a row : label, small text, price text, what a click does (null = greyed out)
function bRow(label,small,price,act,cls=''){ const k=BUI.acts.length; BUI.acts.push(act||null);
  return `<div class="row ${act?'':'no'} ${cls}" data-k="${k}"><div class="t">${label}${small?`<small>${small}</small>`:''}</div>${price?`<div class="p">${price}</div>`:''}</div>`; }
function bldOpen(render){ BUI.open=true; BUI.render=render; $('bld').classList.add('on'); bldRefresh(); }
function bldRefresh(){ if(!BUI.open) return; BUI.acts=[]; const v=BUI.render(); $('bld').innerHTML=`<h2>${v.title}</h2>${v.sub?`<p class="h">${v.sub}</p>`:''}${v.body}<div class="x">${v.foot||'Click to choose · <kbd>Esc</kbd> close'}</div>`; if(v.after) v.after(); }
function bldClose(){ BUI.open=false; BUI.render=null; $('bld').classList.remove('on'); }
{ const _ok=onKey; onKey=function(code,e){ if(BUI.open){ if(code==='Escape'||code==='KeyE'||code==='Tab') bldClose(); return; } if(BLDTP.on) return; return _ok(code,e); }; }
{ const _hb=heroBusy; heroBusy=function(){ return BUI.open||BLDTP.on||_hb(); }; }
const BLDTP={on:false};   // a teleport in progress (18d)

// ======================================================================= the shared chest (6.4.1) and the bag (6.4.2)
function chestStore(k,n){ const c=S.st.chest.mat; let m=Math.min(n??S.mat[k],S.mat[k]||0);
  while(m>0&&chestUsed()+needsSlot(c[k],m)>chestCap()) m--; if(m<=0){ msg('The chest is full.',2); return; }
  S.mat[k]-=m; c[k]=(c[k]||0)+m; SFX.loot(); renderInv(); renderGoals(); }
function chestTake(k,n){ const c=S.st.chest.mat; let m=Math.min(n??c[k],c[k]||0);
  while(m>0&&!bagRoomFor(k,m)) m--; if(m<=0){ msg('Your bag is full.',2); return; }
  c[k]-=m; S.mat[k]=(S.mat[k]||0)+m; SFX.loot(); renderInv(); renderGoals(); }
function chestPiece(p,store){ if(store){ if(chestUsed()+1>chestCap()){ msg('The chest is full.',2); return; } p.stored=true; }
  else { if(bagUsed()+1>bagCap()){ msg('Your bag is full.',2); return; } p.stored=false; } SFX.loot(); renderInv(); }
function openChest(where){ bldOpen(()=>{ const C=S.st.chest, CL=BLD.chest_levels, KL=BLD.carry_levels, cave=where==='cave';
  const fab=k=>{ const f=FABRICS[k]; return `<span style="color:${RARITY[f.r].c}">●</span> ${f.n}`; };
  let L='', R='';
  for(const [k,n] of Object.entries(S.mat)) if(n>0&&FABRICS[k]) L+=bRow(`${fab(k)} ×${n}`,'','→',()=>chestStore(k));
  for(const p of bagPieces()) L+=bRow(`<span style="color:${RARITY[p.r].c}">SDF N°${String(p.no).padStart(3,'0')}</span> · ${p.name}`,'','→',()=>chestPiece(p,true));
  if(!L) L='<div class="empty">Nothing.</div>'; else L=bRow('Put everything in','Fabrics, materials and the pieces you are not wearing','',()=>{ for(const k of Object.keys(S.mat)) if(S.mat[k]>0) chestStore(k); for(const p of bagPieces()) chestPiece(p,true); })+L;
  for(const [k,n] of Object.entries(C.mat)) if(n>0&&FABRICS[k]) R+=bRow(`${fab(k)} ×${n}`,'','←',()=>chestTake(k));
  for(const p of S.pieces.filter(p=>p.stored&&!p.given)) R+=bRow(`<span style="color:${RARITY[p.r].c}">SDF N°${String(p.no).padStart(3,'0')}</span> · ${p.name}`,'','←',()=>chestPiece(p,false));
  if(!R) R='<div class="empty">Empty.</div>';
  // upgrades : the chest (any cabin ; the cave only up to level 2) and the bag (any cabin)
  let U=''; const nc=CL[C.lvl+1];
  if(nc){ const here=!cave||C.lvl+1<BLD.chest_cave_max_level, lack=bldLack(nc.price,nc.mats);
    U+=bRow(`Chest : ${nc.name} · ${nc.slots} slots`,!here?'Only at a cabin.':lack.length?'Missing : '+lack.join(', '):'Counts in every cabin at once.',bldCost(nc.price,nc.mats),here&&!lack.length?()=>{ if(bldPay(nc.price,nc.mats)){ C.lvl++; SFX.forge(); toast(1,nc.name,`The shared chest holds ${nc.slots} things now, in every cabin.`); } }:null); }
  const nk=KL[S.st.carryLvl+1];
  if(nk){ const lack=bldLack(nk.price,nk.mats);
    U+=bRow(`Bag : ${nk.name} · ${nk.slots} slots`,cave?'Only at a cabin.':lack.length?'Missing : '+lack.join(', '):'What you carry on you.',bldCost(nk.price,nk.mats),!cave&&!lack.length?()=>{ if(bldPay(nk.price,nk.mats)){ S.st.carryLvl++; SFX.forge(); toast(1,nk.name,`You carry ${nk.slots} things now.`); renderInv(); } }:null); }
  return {title:cave?'THE RAG STASH':'THE SHARED CHEST',sub:`${CL[C.lvl].name}. One chest for every cabin : what you put in here waits for you in all of them. It is never lost.`,
    body:`<div class="cols"><div class="col"><h3>ON YOU · ${bagUsed()} / ${bagCap()} · ${KL[S.st.carryLvl].name.toUpperCase()}</h3>${L}</div><div class="col"><h3>IN THE CHEST · ${chestUsed()} / ${chestCap()}</h3>${R}</div></div>${U?'<h3>IMPROVE</h3>'+U:''}`}; }); }
// the cave's Rag Stash is the same chest (6.1, 6.4.1)
if(typeof CAVE_STASH!=='undefined'&&CAVE_STASH){ CAVE_STASH.label=()=>'Open the shared chest'; CAVE_STASH.act=()=>openChest('cave'); }

// ======================================================================= cabins : where each one is, and what is inside
// CABINS[id] = {id, def, pos (V3, outside, for the maps), wake {p,h} (where you stand when you arrive or wake up), inside(p) -> bool, pocket (a dug room, 18 below), plate}
const CABINS={};
// For step 8 : bldPlaceCabin('sporewick',{pos:V3(x,y,z), wake:{p:V3(..),h}, inside:p=>bool}) once its building stands, then inside it
// bldPlate(id, V3 floor point), bldChestSpot(V3), bldMachineSpot(V3). Only the cabins placed this way show on the maps and take teleports.
function bldPlaceCabin(id,o){ const c=Object.assign({id,def:BLDK[id],seen:false},o); CABINS[id]=c; return c; }
// a chest spot and a machine spot, the same in every cabin (they only work once the cabin is yours)
function bldChestSpot(p,id){ return addInteract({pos:p,r:1.9,label:()=>bldOwned(id)?'Open the shared chest':'An old chest',act:()=>bldOwned(id)?openChest(id):say('',['(An old chest, nailed shut. Whoever owns this place owns it.)'])}); }
function bldMachineSpot(p,id){ return addInteract({pos:p,r:1.9,label:()=>bldOwned(id)?'Sew at the machine':'An old sewing machine',act:()=>bldOwned(id)?openSew():say('',['(A sewing machine under a sheet. It is not yours. Yet.)'])}); }
// what a cabin does when you walk in (6.4) : full Life in 3 seconds, and this is where you wake up if you get beaten (3.5)
let bldInside=null;
function bldCabinTick(dt){ if(GAME.state!=='play'||player.dead) return; let now=null;
  for(const c of Object.values(CABINS)){ if(!c.seen&&c.pos&&dxz(c.pos,player.pos)<25){ c.seen=true; bldVisited(c.id); } if(c.inside&&c.inside(player.pos)) now=c; }
  if(now!==bldInside){ bldInside=now;
    if(now&&bldOwned(now.id)) S.st.lastCabin=now.id; }
  // like the cave : inside a cabin of yours, any wound closes in 3 seconds (not in the middle of a fight)
  if(now&&bldOwned(now.id)&&STATS_READY&&S.hp<heroMaxHp()&&!S.heal&&!(player.fightT>0)){ const s=BLD.cabin_heal_s; S.heal={t:s,per:(heroMaxHp()-S.hp)/s}; } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); bldCabinTick(dt); bldRoomTick(dt); bldGatherTick(dt); }; }
// waking up after a beating : the last cabin you were in, your cave if you have none (3.5)
let bldWake=false;
{ const _die=die; die=function(){ bldWake=true; _die(); }; }
{ const _sp=spawnPlayer; spawnPlayer=function(){ _sp(); if(!bldWake) return; bldWake=false; const c=CABINS[S.st.lastCabin];
    if(!c||!bldOwned(c.id)||!c.wake) return; bldPutHero(c.wake.p,c.wake.h,c.pocket); setTimeout(()=>msg(`You wake up in ${c.def.name}. Rags heal.`,3),0); }; }
// put the hero somewhere (teleport, waking up, a door) : the camera and the safety net follow
function bldPutHero(p,h,pocket=null){ BLDROOM.pocket=pocket; player.pos.set(p.x,0,p.z); player.pos.y=hAt(p.x,p.z); if(h!==undefined) player.h=h; player.vx=player.vz=0;
  for(const k of ['prev','vis','safe']) if(player[k]&&player[k].copy) player[k].copy(player.pos); player.g.position.copy(player.pos);
  cam.yaw=player.h; cam.pos.set(player.pos.x-Math.sin(cam.yaw)*3.5,player.pos.y+2.2,player.pos.z-Math.cos(cam.yaw)*3.5); cam.look.copy(player.pos).add(V3(0,1.2,0)); camera.position.copy(cam.pos); }

// ======================================================================= rooms you walk into : the camera stays inside, the light goes down
// ROOMS : {x,y,z,ry,w,d,h,dim, pocket?}. A pocket is a room dug deep under the far side of the chain, where nobody walks : it is its own little
// scene (6.6) that you reach through a door (1 second of black) or the teleporter. The ground there only exists while the hero is inside it.
const ROOMS=[], BLDROOM={pocket:null,k:0,cur:null};
const roomLocal=(r,p)=>{ const dx=p.x-r.x, dz=p.z-r.z, c=Math.cos(r.ry), s=Math.sin(r.ry); return [dx*c-dz*s,dx*s+dz*c]; };
const inRoom=(r,p,m=0)=>{ const [lx,lz]=roomLocal(r,p); return Math.abs(lx)<r.w/2+m&&Math.abs(lz)<r.d/2+m; };
let POCKET_Z=-40;
function bldPocket(id,w,d,h){ // where the chain is high and out of reach : the room floor is 8 m under the lowest ground above it
  const x=-598; let best=null;
  for(let z=POCKET_Z;z<170;z+=4){ let mn=1e9; for(let a=-w/2-3;a<=w/2+3;a+=2) for(let b=-d/2-3;b<=d/2+3;b+=2) mn=Math.min(mn,hAt(x+a,z+b)); if(mn>h+30){ best={z,mn}; break; } }
  if(!best) best={z:POCKET_Z,mn:hAt(x,POCKET_Z)}; POCKET_Z=best.z+d+12;
  const r={id,x,z:best.z,y:Math.round(best.mn-h-8),ry:0,w,d,h,dim:1,pocket:true}; ROOMS.push(r); return r; }
// FLOORS : raised wooden floors (a cabin's planks), so the hero walks on them and not on the ground under them. {x,z,ry,w,d,y} ;
// ramp (optional) {x, hw, z0, z1} in the floor's local frame : the ground rises to the floor between local z1 (outside) and z0 (the door)
const FLOORS=[];
function bldFloor(f){ f.R2=(Math.hypot(f.w,f.d)/2+(f.ramp?Math.abs(f.ramp.z1)+2:2))**2; FLOORS.push(f); return f; }
{ const _h=hAt; hAt=function(x,z){ const p=BLDROOM.pocket; if(p&&Math.abs(x-p.x)<p.w/2+2&&Math.abs(z-p.z)<p.d/2+2) return p.y;
    for(const f of FLOORS){ const dx=x-f.x, dz=z-f.z; if(dx*dx+dz*dz>f.R2) continue; const c=Math.cos(f.ry), s=Math.sin(f.ry), lx=dx*c-dz*s, lz=dx*s+dz*c;
      if(Math.abs(lx)<f.w/2&&Math.abs(lz)<f.d/2) return f.y;
      const R=f.ramp; if(R&&Math.abs(lx-R.x)<R.hw&&lz>=Math.min(R.z0,R.z1)&&lz<=Math.max(R.z0,R.z1)){ const g=_h(x,z), t=(lz-R.z1)/(R.z0-R.z1); return Math.max(g,lerp(g,f.y,t)); } }
    return _h(x,z); }; }
const ROOM_FOG=new THREE.Color(0x120e0c);
function bldRoomTick(dt){ if(GAME.state==='title') return; let cur=null; for(const r of ROOMS) if((!r.pocket||BLDROOM.pocket===r)&&inRoom(r,player.pos,-.05)){ cur=r; break; }
  BLDROOM.cur=cur; const want=cur?cur.dim:0; BLDROOM.k=lerp(BLDROOM.k,want,Math.min(1,dt*3)); const k=BLDROOM.k;
  if(k>.002){ scene.fog.color.lerp(ROOM_FOG,k*.85); scene.fog.density=lerp(scene.fog.density,.02,k); hemi.intensity*=1-.55*k; moon.intensity*=1-.85*k; } }
// the camera never leaves the room you stand in (like the cave, 04e)
{ const _uc=updateCamera; updateCamera=function(dt){ _uc(dt); if(cam.cine||GAME.state!=='play') return; const r=BLDROOM.cur; if(!r) return;
  const c=camera.position, [lx,lz]=roomLocal(r,c), mx=r.w/2-.35, mz=r.d/2-.35; let x=clamp(lx,-mx,mx), z=clamp(lz,-mz,mz);
  const y=clamp(c.y,r.y+.6,r.y+r.h-.25); if(x===lx&&z===lz&&y===c.y) return;
  const cs=Math.cos(r.ry), sn=Math.sin(r.ry); c.set(r.x+x*cs+z*sn,y,r.z-x*sn+z*cs); cam.pos.copy(c); camera.lookAt(cam.look); camera.updateMatrixWorld(); }; }
// a door between the world and a pocket : 1 second of black (6.6), and you come out with your back to the door
function bldDoorTo(p,h,pocket){ if(BLDTP.on) return; BLDTP.on=true; fade(true); SFX.blip();
  setTimeout(()=>{ bldPutHero(p,h,pocket); setTimeout(()=>{ fade(false); BLDTP.on=false; },250); },850); }

// ======================================================================= Blackwood Timber and stone, for the house (6.3 : "des matériaux pris dans les biomes")
// Fallen trunks in Blackwood (you cut timber from them) and heaps of loose stone in the valley. They grow back after a while.
const GATHER=[];
function bldFreeSpot(cx,cz,r0,r1,away=[]){ for(let i=0;i<60;i++){ const a=i*2.399, r=r0+(r1-r0)*((i*.618)%1), x=cx+Math.sin(a)*r, z=cz+Math.cos(a)*r, y=hAt(x,z);
    if(y<1||solidAt(x,z,1.8)) continue; let ok=true; for(const [ax,az] of [[2,0],[-2,0],[0,2],[0,-2]]) if(Math.abs(hAt(x+ax,z+az)-y)>.8) ok=false;
    for(const p of padsAt(x,z)) if(inPad(p,x,z,.5)) ok=false; for(const q of away) if(Math.hypot(x-q.x,z-q.z)<6) ok=false;
    const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+1.2) ok=false; if(ok) return V3(x,y,z); } return null; }
function bldGatherSpot(kind,p){ const g=new THREE.Group(); g.position.copy(p); g.rotation.y=Math.random()*6.28; scene.add(g);
  if(kind==='timber'){ const t=new THREE.Mesh(new THREE.CylinderGeometry(.38,.45,4.2,8),BARK); t.rotation.z=Math.PI/2; t.position.y=.38; t.castShadow=true; g.add(t);
    const s=new THREE.Mesh(new THREE.CylinderGeometry(.47,.5,.12,8),MAT.plank); s.rotation.z=Math.PI/2; s.position.set(2.12,.38,0); g.add(s);
    const b=new THREE.Mesh(new THREE.CylinderGeometry(.08,.05,1.4,5),BARK); b.rotation.set(.6,0,1.1); b.position.set(-.8,.8,.3); g.add(b); }
  else for(let i=0;i<7;i++){ const m=new THREE.Mesh(new THREE.DodecahedronGeometry(RS(.25,.5),0),MAT.stone); m.position.set(RS(-.8,.8),RS(.1,.35),RS(-.7,.7)); m.rotation.set(RS(0,3),RS(0,3),0); m.castShadow=true; g.add(m); }
  const o={kind,p,g,t:0}; GATHER.push(o);
  o.i=addInteract({pos:p,r:2.4,label:()=>kind==='timber'?'Cut Blackwood Timber':'Take loose stone',when:()=>o.t<=0,act:()=>bldGather(o)}); return o; }
function bldGather(o){ const G=BLD.gather, k=o.kind, n=k==='timber'?G.timber_per_take:G.stone_per_take;
  if(!bagRoomFor(k,n)){ msg('Your bag is full.',2); return; }
  o.t=k==='timber'?G.timber_respawn_s:G.stone_respawn_s; o.g.visible=false; S.mat[k]=(S.mat[k]||0)+n; SFX.hit(); if(k==='timber') setTimeout(()=>SFX.hit(),180);
  sparks(o.p.clone().add(V3(0,.6,0)),14,k==='timber'?0xb08a5a:0x9a9aa0,4); toast(0,`${BLD_MATN(k)} ×${n}`,k==='timber'?'Black wood, hard as iron. For the house.':'Good for walls. For the house.'); renderInv(); renderGoals(); }
function bldGatherTick(dt){ for(const o of GATHER) if(o.t>0){ o.t-=dt; if(o.t<=0&&dxz(o.p,player.pos)>20) o.g.visible=true; else if(o.t<=0) o.t=1; } }
{ const T=[], S2=[];
  for(const [cx,cz,r0,r1] of [[WOODHUT.x,WOODHUT.z,9,16],[THORNHOLLOW.x,THORNHOLLOW.z,15,24],[GLADE.x,GLADE.z,20,30],[-60,-610,0,14],[200,-700,0,14]]){ const p=bldFreeSpot(cx,cz,r0,r1,T); if(p){ T.push(p); bldGatherSpot('timber',p); } }
  const m=caveAt(0,-9); for(const [cx,cz,r0,r1] of [[m.x,m.z,6,16],[BARRIER.x,BARRIER.z+18,6,16],[UNDERFALL.x+10,UNDERFALL.z,6,14]]){ const p=bldFreeSpot(cx,cz,r0,r1,S2); if(p){ S2.push(p); bldGatherSpot('stone',p); } } }

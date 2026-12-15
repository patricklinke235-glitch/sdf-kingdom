// ===================== 18g THE TLOT LOTS (5.8) : 68 lots in Dunmere, all bought from Master Quill like the cabins.
// The 60 houses are the 60 demo houses (HOUSES, 02_terrain.js, the chapel left out) : the 30 nearest the sea are the Low, the next 20 the houses
// of the Place, the 10 highest up the villas of the High Street. Rents come once a "day" (data : town.day_s, the game has no clock yet).
// An owned lot flies a small SDF banner. Data : buildings.json > town.
const TLOT=BLD.town, TOWNK={}, TOWN_LOTS=[];
function townLot(o){ TOWNK[o.id]=o; TOWN_LOTS.push(o); return o; }
const tgroup=id=>TLOT.groups.find(g=>g.id===id);
{ const hs=HOUSES.filter(h=>!h.chapel), sh=SHACKS.slice().sort((a,b)=>b.z-a.z);
  const near=(L,P)=>{ let bi=-1,bd=1e9; L.forEach((h,i)=>{ const d=Math.hypot(h.x-P.x,h.z-P.z); if(d<bd){ bd=d; bi=i; } }); return bi<0?null:L.splice(bi,1)[0]; };
  const nearest=(L,P,k)=>{ const out=[]; for(let i=0;i<k&&L.length;i++) out.push(near(L,P)); return out; };
  const priced=(L,g)=>{ const by=[...L].sort((a,b)=>a.w*a.d-b.w*b.d), r=g.price[1]>=20000?1000:100; L.forEach(h=>{ const k=L.length>1?by.indexOf(h)/(L.length-1):0; h.lotPrice=Math.round((g.price[0]+(g.price[1]-g.price[0])*k)/r)*r; }); };
  const street=(L,g,pre)=>{ const per=Math.ceil(L.length/g.streets.length), byX=[...L].sort((a,b)=>a.x-b.x); priced(L,g);
    g.streets.forEach((st,si)=>byX.slice(si*per,si*per+per).sort((a,b)=>b.z-a.z).forEach((h,k)=>townLot({id:pre+'_'+(si*per+k),group:g.id,name:g.names?g.names[si*per+k]||`${g.name} ${k+1}`:`${k+1} ${st}`,street:st,
      pos:V3(h.x,hAt(h.x,h.z),h.z),price:h.lotPrice,per_day:g.per_day,gives:g.gives,house:h}))); };
  // the Low : its shacks, the nearest the sea first (houses if there are not 30 of them)
  const low=sh.slice(0,30); for(const h of nearest(hs,LOWMKT,Math.max(0,30-low.length))) low.push(h); street(low,tgroup('low'),'low');
  const innH=near(hs,PLAZA), place=nearest(hs,PLAZA,20); street(place,tgroup('place'),'place');
  const villas=hs.sort((a,b)=>a.z-b.z).splice(0,10), gildH=near(hs,LANDOFFICE); street(villas,tgroup('villa'),'villa');
  const one=(id,P,house)=>{ const g=tgroup(id); townLot({id,group:id,name:g.name,street:g.street,pos:V3(P.x,hAt(P.x,P.z),P.z),price:g.price[0],per_day:g.per_day,gives:g.gives,house}); };
  one('stall',{x:LOWMKT.x+4,z:LOWMKT.z+2}); one('inn',innH||{x:PLAZA.x+16,z:PLAZA.z-6},innH); one('beach',{x:40,z:coastZ(40)+6}); one('gilded',gildH||{x:LANDOFFICE.x+16,z:LANDOFFICE.z},gildH);
  const sg=tgroup('shops'); [['shop_thrupp',LOWMKT],['shop_hoard',HOARD],['shop_pawn',PAWN]].forEach(([id,P],i)=>townLot({id,group:'shops',name:sg.names[i],street:sg.street,pos:V3(P.x,hAt(P.x,P.z),P.z),price:sg.price[0],per_day:sg.stand_in_per_day,gives:sg.gives}));
  TLOT.houseCount=HOUSES.length; TLOT.shackCount=SHACKS.length; TLOT.unsold=hs.length; }
// the 68 : the 67 here + the Dunmere Vaults (a cabin, 6.4)
const TOWN_TOTAL=TOWN_LOTS.length+1;
const townOwned=()=>TOWN_LOTS.filter(l=>bldOwned(l.id)).length+(bldOwned('vaults')?1:0);
const townOwnedPct=()=>Math.floor(townOwned()/TOWN_TOTAL*100); // part des lots achetés ; le « % de la ville » (4.16) est townPct() dans 17_cult.js
function bldPlayerLevel(){ return S.level??S.lvl??S.st.level??(typeof heroLevel==='function'?heroLevel():1); }   // reassign when levels exist
function townWhyNot(L){ const g=tgroup(L.group);
  if(g.need_level&&bldPlayerLevel()<g.need_level) return `Level ${g.need_level} needed (you are level ${bldPlayerLevel()}).`;
  if(g.need_town_pct&&townPct()<g.need_town_pct) return `Only once ${g.need_town_pct} % of the town has joined SDF (now ${Math.floor(townPct())} %).`; return ''; }
function townRent(){ return TOWN_LOTS.reduce((s,l)=>s+(bldOwned(l.id)?l.per_day||0:0),0); }
// ---------- Quill's menu : a list per group, a page per lot
LO_SECTIONS.push(()=>{ let rows='';
  const grp=(id,label,ids)=>{ const L=TOWN_LOTS.filter(l=>l.group===id), own=L.filter(l=>bldOwned(l.id)).length, g=tgroup(id);
    rows+=bRow(`${label} <span style="opacity:.6">· ${L.length>1?L.length+' lots':L[0]?L[0].street:''}</span>`,own?`${own} yours. ${g.gives}`:g.gives,L.length>1?`${own} / ${L.length}`:own?'YOURS':bldCost(L[0].price),()=>bldOpen(L.length>1?townList(id,label):townPage(L[0].id)),own===L.length?'on':''); };
  grp('stall','The Ragline Stall'); grp('inn','The Drowned Lantern'); grp('low','The Low houses'); grp('place','The houses of the Place'); grp('villa','The villas of Crown Terrace');
  grp('beach','Blackstrand Beach'); grp('gilded','The Gilded Thread'); grp('shops','The shops of the Low');
  rows+=bRow('The Dunmere Vaults <span style="opacity:.6">· by the quay</span>','The town cabin : teleporter, machine, shared chest.',bldOwned('vaults')?'YOURS':bldCost(BLDK.vaults.price),()=>bldOpen(loLot('vaults')),bldOwned('vaults')?'on':'');
  rows+=bRow(TLOT.hideout.name,TLOT.hideout.gives,'',null);
  return `<h3>DUNMERE · THE TLOT LOTS · ${townOwned()} / ${TOWN_TOTAL} YOURS · RENT ${townRent()} $ A DAY</h3>${rows}`; });
function townList(id,label){ return ()=>{ let rows=''; const L=TOWN_LOTS.filter(l=>l.group===id);
  for(const st of [...new Set(L.map(l=>l.street))]){ rows+=`<h3>${st.toUpperCase()}</h3>`;
    for(const l of L.filter(x=>x.street===st)){ const m=bldOwned(l.id); rows+=bRow(l.name,m?'Yours.':'',m?'YOURS':bldCost(l.price),()=>bldOpen(townPage(l.id)),m?'on':''); } }
  rows+=bRow('Back','','',()=>bldOpen(loMain()));
  return {title:label.toUpperCase(),sub:tgroup(id).gives,body:rows}; }; }
function townPage(id){ return ()=>{ const l=TOWNK[id], mine=bldOwned(id), why=townWhyNot(l), lack=bldLack(l.price,{}); let rows='';
  if(!mine) rows+=bRow(`Buy ${l.name}`,why||(lack.length?'Missing : '+lack.join(', '):'Master Quill signs, the place is yours.'),bldCost(l.price),!why&&!lack.length?()=>townBuy(id):null);
  rows+=bRow(S.st.marked===id?'Remove the mark from my map':'Mark it on my map',S.st.marked===id?'':'A gold pin on your map, to go and look before you pay.','',()=>{ S.st.marked=S.st.marked===id?null:id; msg(S.st.marked?`<b>${l.name}</b><br>Marked on your map.`:'Mark removed.',2); });
  const L=TOWN_LOTS.filter(x=>x.group===l.group); rows+=bRow('Back','','',()=>bldOpen(L.length>1?townList(l.group,l.group==='low'?'The Low houses':l.group==='place'?'The houses of the Place':l.group==='villa'?'The villas of Crown Terrace':'The shops of the Low'):loMain()));
  return {title:l.name.toUpperCase(),sub:`${l.street}. ${l.gives}`,body:`<canvas id="lomap" width="760" height="300"></canvas><h3>${mine?'YOURS':'FOR SALE · '+bldCost(l.price)}</h3>${rows}`,after:()=>{ const cv=$('lomap'); if(cv) loDrawLot(cv,id); }}; }; }
function townBuy(id){ const l=TOWNK[id]; if(townWhyNot(l)||!bldPay(l.price,{})) return; bldClose(); S.st.owned[id]=true;
  say(QUILL,[pickS(['Another page with your name on it. The town is getting crowded with you.','Signed. Collect the rent yourself, I am not your errand boy.','Ha. The rags are buying the street. Signed.']),'<i>(He signs.)</i>'],()=>{ SFX.good(); toast(2,l.name,l.per_day?`Yours. ${l.per_day} $ of rent a day.`:'Yours.'); }); }
// ---------- the rent : once a day of play (day_s), every lot that pays
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); townTick(dt); }; }
function townTick(dt){ townFlags(); if(GAME.state!=='play'||player.dead) return; const r=townRent(); if(!r) return;
  S.st.rentT=(S.st.rentT||0)+dt; if(S.st.rentT<TLOT.day_s) return; S.st.rentT-=TLOT.day_s; S.money+=r; renderMoney(); SFX.coin?SFX.coin():SFX.good(); msg(`<small style="font-size:12px;letter-spacing:.3em;color:var(--gold)">A NEW DAY</small><br>Rent from your lots : +${r} $`,3); }
// ---------- a small SDF banner on a pole on every lot you own
const TOWN_FLAG_TEX=bannerTex(true).map;
let townFlagKey='';
function townFlags(){ const key=TOWN_LOTS.map(l=>bldOwned(l.id)?1:0).join(''); if(key===townFlagKey) return; townFlagKey=key;
  for(const l of TOWN_LOTS){ if(!bldOwned(l.id)||l.flag) continue; const h=l.house, H=5, g=new THREE.Group(); g.position.copy(l.pos);
    if(h){ const c=Math.cos(h.ry||0), sn=Math.sin(h.ry||0), lx=h.w/2+.5, lz=h.d/2+.5, x=h.x+lx*c+lz*sn, z=h.z-lx*sn+lz*c; g.position.set(x,hAt(x,z),z); }   // the corner of the house, at eye level
    scene.add(g);
    tcyl(g,.05,.06,H,MAT.iron,0,H/2,0,6); const f=new THREE.Mesh(new THREE.PlaneGeometry(.7,1.7),new THREE.MeshLambertMaterial({map:TOWN_FLAG_TEX,transparent:true,side:THREE.DoubleSide}));
    f.position.set(.38,H-.95,0); g.add(f); l.flag=g; } }
// ?play&probe&towntest : the town lots by themselves, [town] lines in the console
if(new URLSearchParams(location.search).has('towntest')) setTimeout(()=>{ const L=(...a)=>console.log('[town]',...a), talk=()=>{ while(UI.dlg) nextLine(); };
  try{ __sdf.hold(true); const by={}; TOWN_LOTS.forEach(l=>by[l.group]=(by[l.group]||0)+1);
    L('demo houses',TLOT.houseCount,'shacks',TLOT.shackCount,'houses left unsold',TLOT.unsold,'lots',JSON.stringify(by),'total with vaults',TOWN_TOTAL);
    L('samples',['low_0','low_29','place_0','villa_0','villa_9','inn','gilded','beach'].map(id=>TOWNK[id]?`${id}=${TOWNK[id].name} (${TOWNK[id].street}) ${TOWNK[id].price}$ fl${TOWNK[id].house?TOWNK[id].house.fl||'s':'-'} @${TOWNK[id].pos.x.toFixed(0)},${TOWNK[id].pos.z.toFixed(0)}`:id+' missing').join(' | '));
    S.money=100000; S.st.quillMet=true; talkQuill(); L('main rows',$('bld').querySelectorAll('.row').length);
    bldOpen(townList('low','The Low houses')); L('low list rows',$('bld').querySelectorAll('.row').length); bldOpen(townPage('low_0')); L('page map',!!$('lomap'));
    townBuy('low_0'); talk(); townBuy('villa_0'); talk(); L('owned',bldOwned('low_0'),bldOwned('villa_0'),'money',S.money,'rent/day',townRent(),'town',townOwned()+'/'+TOWN_TOTAL,townOwnedPct()+'%');
    L('gilded :',townWhyNot(TOWNK.gilded)||'ok','| shops :',townWhyNot(TOWNK.shop_pawn)||'ok');
    const m0=S.money; S.st.rentT=TLOT.day_s-.05; __sdf.sim(10); L('rent paid',S.money-m0); townFlags(); L('flags',TOWN_LOTS.filter(l=>l.flag).length);
    S.st.marked='low_0'; __sdf.sim(2); L('marked ok'); L('DONE');
  }catch(e){ L('ERROR',e.message,e.stack.split('\n')[1]); } },1500);

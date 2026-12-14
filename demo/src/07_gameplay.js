// ===================== 07 GAMEPLAY : shops, thrift, sewing, selling, members, orders, Motel BS, phone, goals, save
const INTER=[];
function inter(o){ INTER.push(Object.assign({r:2.3,inside:false},o)); }
const closedMsg=(name,o)=>say(name,`Closed right now. Open from ${o[0]}:00 to ${o[1]}:00.`);

// ---------- Sew & Sew Supply
function buyEquip(k){ const e=EQUIP[k]; if(S.money<e.price) return toast('Not enough money.','bad'); addMoney(-e.price); S.has[k]=true; SFX.cash();
  if(k==='machine1'){ S.machine='bag'; toast('<b>Old sewing machine</b> is in your bag.<br>Bring it home and put it on the basement table.','good',7000); }
  else if(k==='machine2'){ toast('<b>Pro machine</b>: it replaces the old one at home.','good'); if(S.machine==='placed') buildMachine(true); }
  else if(k==='bat'){ toast('<b>Baseball bat</b>. SPACE hits twice as hard now.','good'); refreshPlayerLook(); }
  else toast(`<b>${e.n}</b> bought.`,'good'); }
function openSewShop(){ if(!openAt([8,20])) return closedMsg('Sew & Sew Supply',[8,20]);
  openMenu({build(){ const items=[];
    for(const k of ['machine1','shelf','scissors','backpack','machine2']){ const e=EQUIP[k]; if(S.has[k]) continue; if(k==='machine2'&&!S.has.machine1) continue; const lock=S.lvl<e.lvl;
      items.push({label:e.n,sub:lock?`Unlocks at level ${e.lvl}`:e.desc,right:money(e.price),disabled:lock||S.money<e.price,why:lock?`Level ${e.lvl} needed.`:'Not enough money.',act(){ buyEquip(k); }}); }
    for(const k of Object.keys(PATTERNS)){ const p=PATTERNS[k]; if(S.patterns.includes(k)) continue; const lock=S.lvl<p.lvl;
      items.push({label:`${p.n} pattern`,sub:lock?`Unlocks at level ${p.lvl}`:`Needs ${p.need} fabric${p.need>1?'s':''}. Worth ${money(p.base)} and way more if rare.`,right:money(p.price),disabled:lock||S.money<p.price,why:lock?`Level ${p.lvl} needed.`:'Not enough money.',
        act(){ addMoney(-p.price); S.patterns.push(k); SFX.cash(); toast(`<b>${p.n} pattern</b> learned.`,'good'); }}); }
    items.push({label:'Leave',act:closeMenu});
    return {title:'SEW & SEW SUPPLY',text:`"Machines, scissors, patterns. Cash only, hun." · You have <b>${money(S.money)}</b>`,items}; }}); }

// ---------- Bin Palace (the casino)
const rarePct=o=>{ const t=o.reduce((a,b)=>a+b,0); return (o.slice(2).reduce((a,b)=>a+b,0)/t*100).toFixed(1); };
async function digBin(k){ const b=BINS[k]; if(S.money<b.price) return toast('Not enough money.','bad'); if(S.bag.length>=bagCap()) return toast('Your bag is full. Empty it in your stash at home.','bad');
  addMoney(-b.price); closeMenu(); const r=rollRarity(oddsFor(b.odds,S.lvl)), f=pick(unlockedFabrics(S.lvl));
  await reel(`${b.n} · ${money(b.price)}`,r,f); addToBag(makeFabric(f,r)); S.stats.dug++; S.stats.gotFabric=true; addXP(2+r*4); advanceTime(10); openThrift(); }
function openThrift(){ if(!openAt([8,20])) return closedMsg('Bin Palace',[8,20]);
  openMenu({build(){ const o1=oddsFor(BINS.cheap.odds,S.lvl), o2=oddsFor(BINS.deep.odds,S.lvl);
    return {title:'BIN PALACE',text:`Dig blind. Whatever you pull, you keep. · Bag ${S.bag.length}/${bagCap()} · <b>${money(S.money)}</b>`,items:[
      {label:`Dig in ${BINS.cheap.n}`,sub:`${rarePct(o1)} % chance of Rare or better`,right:money(BINS.cheap.price),act(){ digBin('cheap'); }},
      {label:`Dig in ${BINS.deep.n}`,sub:`${rarePct(o2)} % chance of Rare or better`,right:money(BINS.deep.price),act(){ digBin('deep'); }},
      {label:'Leave',act:closeMenu}]}; }}); }
async function breakIn(){ if(!isNight()) return say('Back door','In daylight? Somebody would see you. At night, maybe.');
  if(S.brokeIn===S.day) return say('Back door','They put a new lock on it. Not tonight.');
  const i=await say('Back door','The back door of Bin Palace. The lock looks old.',['Break in (crime)','Leave it']); if(i!==0) return;
  S.brokeIn=S.day; advanceTime(20); let got=[]; for(let k=0;k<2;k++){ if(S.bag.length>=bagCap()) break; const f=makeFabric(pick(unlockedFabrics(S.lvl)),rollRarity(oddsFor(BINS.deep.odds,S.lvl+1))); addToBag(f,true); got.push(`${itemName(f)} ${chip(f)}`); }
  S.stats.gotFabric=true; SFX.coin(); toast(`You grabbed: ${got.join(', ')||'nothing (bag full)'}`,'',5000);
  if(Math.random()<.5) crime(2,'An alarm went off at Bin Palace.'); }

// ---------- garage sales
function restockGarage(G){ G.stock=[]; for(let i=0;i<3;i++){ const r=rollRarity(oddsFor([48,32,14,4.5,1.2,.3],S.lvl)); const f=pick(unlockedFabrics(S.lvl)); G.stock.push({it:makeFabric(f,r),price:Math.round(4+r*r*6+R(0,4))}); } updatePiles(G); }
function updatePiles(G){ G.piles.forEach((p,i)=>{ const s=G.stock[i]; p.visible=!!s&&openAt(G.open); if(s) p.material=M(FABRICS[s.it.fab].c); }); }
function openGarage(G){ if(!openAt(G.open)) return say(G.name,'(The table is empty. Garage sales run from 8:00 to 16:00.)');
  openMenu({build(){ const items=G.stock.map((s,i)=>({label:`${swatch(s.it)} ${itemName(s.it)}`,right:`${chip(s.it)} ${money(s.price)}`,disabled:S.money<s.price,why:'Not enough money.',
      act(){ if(S.bag.length>=bagCap()) return toast('Bag full.','bad'); addMoney(-s.price); addToBag(s.it); G.stock.splice(i,1); S.stats.gotFabric=true; SFX.coin(); updatePiles(G); addXP(2+s.it.r*3); }}));
    items.push({label:'Leave',act:closeMenu}); return {title:G.name.toUpperCase(),text:G.stock.length?'"Everything must go. It was my husband\'s."':'"Sold out, sweetie. New stuff tomorrow morning."',items}; }}); }

// ---------- dumpsters
const nightId=()=>hourOf()>=22?S.day:S.day-1;
async function digDumpster(D){ if(!isNight()) return say('Dumpster','Broad daylight, people watching. Come back at night (22:00 to 6:00).');
  if(D.lastNight===nightId()) return say('Dumpster','You already went through this one tonight.');
  D.lastNight=nightId(); advanceTime(15); const roll=Math.random();
  if(roll<.5){ SFX.bad(); return toast(pick(['Old pizza. Gross.','A single wet sock.','Coffee grounds. So many coffee grounds.','A broken umbrella.','Nothing. Just the smell.'])); }
  if(S.bag.length>=bagCap()) return toast('Bag full: you leave it there.','bad');
  const r=roll<.9?rollRarity([75,25,0,0,0,0]):roll<.985?rollRarity([0,0,60,40,0,0]):rollRarity([0,0,0,0,80,20]);
  const f=pick(unlockedFabrics(S.lvl)); await reel('Dumpster dive',r,f); addToBag(makeFabric(f,r)); S.stats.gotFabric=true; addXP(3+r*4); }

// ---------- pawn, realty, club, beach club
function openPawn(){ if(!openAt([9,21])) return closedMsg('Lucky Pawn',[9,21]);
  openMenu({build(){ const items=[];
    if(!S.has.bat){ const e=EQUIP.bat, lock=S.lvl<e.lvl; items.push({label:e.n,sub:lock?`Unlocks at level ${e.lvl}`:e.desc,right:money(e.price),disabled:lock||S.money<e.price,why:lock?`Level ${e.lvl} needed.`:'Not enough money.',act(){ buyEquip('bat'); }}); }
    for(const it of S.bag.filter(i=>i.kind==='piece')){ const v=Math.round(it.value*.4); items.push({label:`Pawn ${itemTag(it)} · ${itemName(it)}`,sub:'Quick cash. Nobody joins anything.',right:money(v),act(){ removeItem(S.bag,it); addMoney(v); SFX.coin(); }}); }
    items.push({label:'Leave',act:closeMenu}); return {title:'LUCKY PAWN',text:`"I buy, I sell, I don't ask." · <b>${money(S.money)}</b>`,items}; }}); }
const VAN_PRICE=1200;
function openRealty(){ if(!openAt([9,18])) return closedMsg('Fixe Beach Realty',[9,18]);
  openMenu({build(){ const items=[{label:'Used van',sub:S.van?'Yours. Parked in the lot next door.':'Pop-up events, more stock, the beach club. DEMO GOAL',right:S.van?'OWNED':money(VAN_PRICE),disabled:S.van||S.money<VAN_PRICE,why:S.van?'Already yours.':'Not enough money.',
      act(){ addMoney(-VAN_PRICE); S.van=true; SFX.good(); spawnVan(); toast('<b>The van is yours.</b> It\'s parked in the lot right next door. F to get in.','good',7000); checkDemoEnd(); }}];
    for(const [n,p] of [['A first workshop',4000],['The old church on the hill',9000],['A beach lot',15000],['Houses, one by one','$$$']]) items.push({label:n,sub:'Not in the demo. Coming in the full game.',right:typeof p==='number'?money(p):p,disabled:true,why:'Not in the demo.'});
    items.push({label:'Leave',act:closeMenu}); return {title:'FIXE BEACH REALTY',text:'"Everything in this town is for sale, kid. Everything."',items}; }}); }

// ---------- home (basement)
async function enterHome(){ GAME.busy=true; await fade(true); S.inside=true; player.pos.set(BX+5.3,0,BZ+1.2); player.h=-Math.PI/2; setInside(true); camPos.set(BX+.5,12.5,BZ+12.5); camLook.set(BX+.4,0,BZ-.4); await fade(false); GAME.busy=false;
  if(S.machine==='bag') hint('Walk to the table (yellow spot) and press <kbd>E</kbd> to place your machine.',7000);
  else if(Math.random()<.5) toast(pick(PARENT_LINES)(S.name),'parent',5500); }
async function exitHome(){ GAME.busy=true; await fade(true); S.inside=false; player.pos.set(POI.basement.x+1.2,.22,POI.basement.z+1.5); player.h=0; cam.yaw=0; setInside(false); camPos.set(player.pos.x,player.pos.y+5,player.pos.z-6.5); camLook.set(player.pos.x,player.pos.y+1.75,player.pos.z); await fade(false); GAME.busy=false; }
const homeFabrics=()=>[...S.bag,...S.stash].filter(i=>i.kind==='fab');
function openSewMenu(){
  if(S.machine==='bag'){ S.machine='placed'; buildMachine(S.has.machine2); ghostSpot.visible=false; SFX.good(); toast('Machine placed. Now you need fabric.','good'); return; }
  if(S.machine==='none') return say('You','I need a sewing machine first. Sew & Sew Supply has one.');
  openMenu({build(){ const fabs=homeFabrics(); const items=S.patterns.map(k=>{ const p=PATTERNS[k]; return {label:p.n,sub:`Needs ${p.need} fabric${p.need>1?'s':''} · worth ${money(p.base)} × rarity`,disabled:fabs.length<p.need,why:'Not enough fabric in your bag + stash.',act(){ pickFabrics(k); }}; });
    items.push({label:'Leave',act:closeMenu}); return {title:'SEWING MACHINE',text:`Pick a pattern. Fabric comes from your bag and your stash.${S.has.scissors?' · Sharp scissors ✓':''}${S.has.machine2?' · Pro machine ✓':''}`,items}; }}); }
function pickFabrics(pat){ const P=PATTERNS[pat]; const chosen=[];
  openMenu({back(){ openSewMenu(); },backLabel:'back',build(){ const fabs=homeFabrics();
    const items=fabs.map(f=>({label:`${chosen.includes(f)?'✓ ':''}${swatch(f)} ${itemName(f)}`,sub:S.bag.includes(f)?'in your bag':'in your stash',right:chip(f),cls:chosen.includes(f)?'pick':'',
      act(){ if(chosen.includes(f)) removeItem(chosen,f); else { if(chosen.length>=P.need) chosen.shift(); chosen.push(f); } }}));
    let preview=''; if(chosen.length===P.need){ const fab=chosen.map(c=>c.fab), r=Math.max(...chosen.map(c=>c.r)), combo=P.need>1?comboOf(fab):null, v=P.base*RARITY[r].mult*(combo?1.25:1); preview=`Worth about <b>${money(v*.8)} to ${money(v*1.1)}</b>${combo?` · COMBO <b>${combo}</b> +25 %`:''}`; }
    items.unshift({label:chosen.length===P.need?'<b>START SEWING</b>':`Pick ${P.need-chosen.length} more fabric${P.need-chosen.length>1?'s':''}`,disabled:chosen.length!==P.need,why:'Pick the fabrics first.',cls:'go',act(){ doSew(pat,chosen.slice()); }});
    return {title:P.n.toUpperCase(),text:preview||`Pick ${P.need} fabric${P.need>1?'s':''}.${P.need>1?' Two fabrics that go together make a combo.':''}`,items}; }}); }
async function doSew(pat,fabs){ closeMenu(); const st=S.has.machine2?2:3, zw=.15+(S.has.scissors?.07:0)+(S.has.machine2?.03:0);
  const hits=await sewGame(`Sewing a ${PATTERNS[pat].n}`,st,zw); const q=hits>=st?2:hits>=st-1?1:0;
  for(const f of fabs){ removeItem(S.bag,f); removeItem(S.stash,f); }
  const p=makePiece(pat,fabs,q); if(!addToBag(p,true)){ S.stash.push(p); toast('Bag full: the piece went in your stash.'); }
  S.stats.sewn++; addXP(8+p.r*3); advanceTime(60); SFX.good();
  toast(`<b>SDF N°${pad3(p.no)}</b> · ${QUAL[q]} ${itemName(p)} ${chip(p)}<br>Worth about ${money(p.value)}${p.combo?` · combo ${p.combo}`:''}${perkOf(p)?`<br>✨ PERK: <b>${PERKS[perkOf(p)].n}</b> (${PERKS[perkOf(p)].d})`:''}`,'good',7000); }
async function meeting(){ const mem=peds.filter(n=>n.member); if(!mem.length) return say('You','A meeting with... nobody. Get members first.');
  if(S.lastMeeting===S.day) return say('You','Already had a meeting today. Let them miss you a little.');
  const i=await say('Basement meeting',`Bring your ${mem.length} member${mem.length>1?'s':''} down here and tell them they were chosen? (trust +8 for everyone, takes 1 hour)`,['Hold the meeting','Not now']); if(i!==0) return;
  S.lastMeeting=S.day; GAME.busy=true; await fade(true); advanceTime(60); for(const n of mem) n.trust=Math.min(100,n.trust+8); await fade(false); GAME.busy=false; SFX.good();
  await say('The meeting',pick(['You told them the city tried to make them ordinary. A few of them cried.','You gave each of them a number. Nobody asked why it felt so good.','You said: "Out there you\'re nobody. Down here you\'re SDF." They clapped for a long time.'])+' <span class="plus">Trust +8 for everyone</span>'); }
const NEWS=['FIXE BEACH NEWS: rich tourists on the boardwalk only buy rare stuff.','FIXE BEACH NEWS: the pimps on the club strip pay double for fur.','FIXE BEACH NEWS: Bin Palace\'s Deep Bin pays off more often. It costs more too.','FIXE BEACH NEWS: garage sales restock every morning at 8.','FIXE BEACH NEWS: police patrols get heavier after dark.','FIXE BEACH NEWS: a man was found wearing three hats from "a basement brand". He seemed happy.'];

// ---------- selling
function npcFair(n,p){ let v=p.value*[.75,1,1.45][n.wealth]; if(n.kind==='pimp'&&p.fab.includes('fur')) v*=1.8; if(n.kind==='boss') v*=1.5; if(hasPerk('shine')) v*=1.25; return Math.max(3,Math.round(v)); }
function saleChance(n,p,price){ const fair=npcFair(n,p); let c=.32; if(p.fab.includes(n.likes)) c+=.33; c+=p.r*.06+p.q*.04; if(n.wealth===2&&p.r<2) c-=.22; if(n.kind==='pimp'&&p.fab.includes('fur')) c+=.3; c+=n.join*.003; if(n.owned.includes(p.pat)) c*=.6;
  const ratio=price/fair; c*=ratio<=1?1+(1-ratio)*.9:Math.max(0,1-(ratio-1)*1.7); if(n.kind==='boss'&&p.r<3) c=0; return clamp(c,0,.96); }
const moodOf=c=>c>=.7?['😍','They love it']:c>=.45?['🙂','Interested']:c>=.22?['🤔','Hesitant']:c>0?['😒','Not into it']:['🚫','No way'];
function joinGain(n,p,price){ let g=20+RARITY[p.r].join+p.q*4; if(p.fab.includes(n.likes)) g+=18; if(p.combo) g+=10; if(n.kind==='pimp'&&p.fab.includes('fur')) g+=15; if(n.owned.includes(p.pat)) g*=.5; if(price>npcFair(n,p)*1.15) g*=.7; if(n.kind==='boss') g*=.6; return Math.round(g); }
function startTalk(n){ n.prev=n.state; n.state='talk'; const p=n.g.position; n.g.rotation.y=Math.atan2(player.pos.x-p.x,player.pos.z-p.z); player.h=Math.atan2(p.x-player.pos.x,p.z-player.pos.z); }
function endTalk(n){ if(n.state==='talk') n.state=n.post?'idle':(n.prev==='idle'||n.prev==='walk')?n.prev:'return'; }
function openSell(n){ const pieces=S.bag.filter(i=>i.kind==='piece'); if(!pieces.length){ say(n.name,'You got nothing to show me.').then(()=>endTalk(n)); return; }
  openMenu({onClose(){ endTalk(n); },build(){ return {title:`SELL TO ${n.name.toUpperCase()}`,text:`${n.likesKnown?`♥ Likes <b>${FABRICS[n.likes].n}</b>`:'You don\'t know what they like yet.'} · Join <b>${Math.round(n.join)} %</b>`,
    items:[...S.bag.filter(i=>i.kind==='piece').map(p=>{ const m=moodOf(saleChance(n,p,p.value)); return {label:`${swatch(p)} ${itemTag(p)} · ${itemName(p)}`,sub:`${QUAL[p.q]}${p.combo?' · '+p.combo:''} · ${m[0]} ${m[1]}`,right:chip(p),act(){ openPrice(n,p); }}; }),{label:'Never mind',act:closeMenu}]}; }}); }
function openPrice(n,p){ let price=p.value; const step=()=>Math.max(1,Math.round(p.value*.05));
  openMenu({onClose(){ endTalk(n); },back(){ openSell(n); },backLabel:'back',build(){ const c=saleChance(n,p,price), m=moodOf(c);
    return {title:`${itemTag(p)} · ${itemName(p)}`,text:`<div class="mood">${m[0]} <b>${m[1]}</b></div>Suggested ${money(p.value)}. Cheaper = easier yes. Pricier = more cash, less join.`,items:[
      {label:`Price: <b>${money(price)}</b>`,sub:'◀ ▶ to change the price',left(){ price=Math.max(1,price-step()); },rightAct(){ price+=step(); }},
      {label:'<b>Make the offer</b>',cls:'go',act(){ offer(n,p,price,c); }},
      {label:'Back',act(){ openSell(n); }}]}; }}); }
async function offer(n,p,price,c){ UI.menu.onClose=null; closeMenu(); advanceTime(5);
  if(Math.random()<c){ removeItem(S.bag,p); addMoney(price); S.stats.sold++; SFX.cash(); const g=joinGain(n,p,price); n.owned.push(p.pat); n.pieces.push(p); wearPiece(n.g,p); addXP(10+p.r*5);
    await say(n.name,`${pick(STREET_LINES.buy)} <span class="plus">+${money(price)} · join +${g} %</span>`); addJoin(n,g); spreadWord(n); }
  else { n.refuseUntil=absT()+60; n.join=Math.max(0,n.join-2); SFX.bad(); await say(n.name,pick(STREET_LINES.refuse)); }
  endTalk(n); }
function addJoin(n,g){ if(n.member||n.hate) return; n.join=Math.min(100,n.join+g); if(n.join>=100) becomeMember(n); }
function spreadWord(src){ for(const o of peds){ if(o===src||o.member||o.hate||o.gang) continue; if(dxz(o.g.position,src.g.position)<11) o.join=Math.min(95,o.join+3); } }
function becomeMember(n,quiet){ if(n.member) return; n.member=true; n.join=100; n.trust=Math.round(RS(0,10)); if(n.order){ removeItem(S.orders,n.order); n.order=null; }
  if(!quiet){ SFX.good(); toast(`<b>NEW MEMBER · ${n.name}</b><br>SDF member N°${pad3(memberCount())}. In public, you don't know each other.`,'member',7000); addXP(40); }
  if(n.kind==='boss'&&S.gang.status==='active') gangFall('assimilated');
  checkDemoEnd(); }
const likeLine=n=>`I'm into ${FABRICS[n.likes].n.toLowerCase()}. ${n.wealth===2?'And it better be rare.':n.wealth===0?'Something that lasts.':'Something nobody else has.'}`;
async function talkTo(n){
  if(['ko','dead','fly','chase','flee','hurt'].includes(n.state)) return;
  startTalk(n);
  if(n.member){ await say(n.name,pick(STREET_LINES.member)); return endTalk(n); }
  if(n.hate){ await say(n.name,'Get away from me. I know what you people do.'); return endTalk(n); }
  if(n.kind==='thug'&&S.gang.status==='active'){ await say(n.name,isNight()?'You lost? This is Motel BS turf.':'Keep walking, sewing boy. Duke runs this block.'); return endTalk(n); }
  if(n.kind==='boss') return talkBoss(n);
  const ch=[], acts=[];
  if(n.order&&n.order.accepted){ const o=n.order, match=S.bag.find(i=>pieceFits(i,o)); ch.push(match?`Here's your order (${itemTag(match)})`:'About your order...'); acts.push(()=>deliverOrder(n,match)); }
  else if(n.order){ ch.push('You look like you need something.'); acts.push(()=>offerOrder(n)); }
  ch.push('Want to see a piece?'); acts.push(()=>{ if(absT()<n.refuseUntil){ say(n.name,'I said no. Come back later.').then(()=>endTalk(n)); return 'wait'; } openSell(n); return 'wait'; });
  if(!n.likesKnown){ ch.push('What do you like to wear?'); acts.push(async()=>{ n.likesKnown=true; addJoin(n,2); await say(n.name,n.kind==='pimp'?'Fur, baby. Always fur. Real fur, I pay real money.':likeLine(n)); }); }
  ch.push('Nothing. Bye.'); acts.push(()=>{});
  const i=await say(n.name,pick(STREET_LINES.hi)+(n.join>40?' Oh, it\'s you. The SDF one.':''),ch);
  const r=await acts[i](); if(r!=='wait') endTalk(n); }
function takeBack(n){ const p=n.pieces[n.pieces.length-1]; if(!p) return; if(S.bag.length>=bagCap()) return toast('Bag full.','bad');
  n.pieces.pop(); S.bag.push(p); n.hate=true; n.join=0; rebuildPed(n); SFX.coin(); toast(`You took back <b>${itemTag(p)}</b>. ${n.name} will hate SDF now.`,'',4500); crime(.6); }
function rebuildPed(n){ const old=n.g; const g=makePerson(n.look); g.position.copy(old.position); g.rotation.copy(old.rotation); scene.remove(old); scene.add(g); n.g=g; for(const p of n.pieces) wearPiece(g,p); }

// ---------- custom orders
const pieceFits=(it,o)=>it.kind==='piece'&&it.pat===o.pat&&it.fab.includes(o.fab)&&it.r>=o.minR;
const orderText=o=>`${o.minR>0?RARITY[o.minR].n+'+ ':''}${FABRICS[o.fab].n} ${PATTERNS[o.pat].n}`;
function rollOrder(force){ if(S.orders.length>=2) return; if(!force&&Math.random()>.4+S.lvl*.05) return;
  const cands=civilians().filter(n=>!n.order&&!n.hate&&!n.wander); if(!cands.length) return; const n=pick(cands);
  const pat=pick(S.patterns), fab=pick(unlockedFabrics(S.lvl)), minR=Math.random()<.55?0:(Math.random()<S.lvl*.08?2:1);
  const reward=Math.round(PATTERNS[pat].base*RARITY[minR].mult*1.9+10), src=pick(['phone','site','street']);
  const o={id:S.uid++,cust:n.id,pat,fab,minR,reward,src,until:S.day+2,accepted:src!=='street'}; n.order=o;
  if(o.accepted){ S.orders.push(o); toast(`<b>📱 Custom order</b> ${src==='site'?'from the SDF site':'by phone'}<br>${n.name} wants a <b>${orderText(o)}</b> · ${money(reward)} · 2 days`,'order',8000); }
  else toast('Someone on the street is asking for you. Look for the <b>!</b> on your map.','order',6000); }
async function offerOrder(n){ const o=n.order; const i=await say(n.name,`You're the SDF one? Make me a <b>${orderText(o)}</b>. ${money(o.reward)}. You've got two days.`,['Deal.','Not now.']); if(i===0){ o.accepted=true; S.orders.push(o); SFX.blip(); toast('Order saved in your phone.','order'); } }
async function deliverOrder(n,it){ const o=n.order; if(!it){ await say(n.name,`So? Where's my ${orderText(o)}?`); return; } const rw=o.reward; completeOrder(n,it,false); await say(n.name,`That's exactly it. Here. <span class="plus">+${money(rw)}</span>`); }
function completeOrder(n,it,byDriver){ const o=n.order; removeItem(byDriver?S.stash:S.bag,it); addMoney(o.reward); removeItem(S.orders,o); n.order=null; n.owned.push(it.pat); n.pieces.push(it); wearPiece(n.g,it); addXP(30); SFX.cash();
  S.stats.orders=(S.stats.orders||0)+1; if(byDriver) toast(`Your driver delivered ${itemTag(it)} to ${n.name}: +${money(o.reward)}`,'good'); addJoin(n,45+(it.fab.includes(n.likes)?15:0)); }

// ---------- Motel BS
async function talkBoss(n){
  if(S.gang.status!=='active'){ await say(n.name,S.gang.status==='beaten'?'(He looks at the ground.) Your block now.':'SDF all day. Whatever you need.'); return endTalk(n); }
  const i=await say(n.name,`Big Duke. Motel BS. Everything that moves on this block pays me. Power on the block: <b>${S.gang.power} %</b>. You sell your little hats on my sidewalk?`,['Want to see a real piece?',`Buy you out (${money(900)})`,'Leave']);
  if(i===0){ if(!S.bag.some(p=>p.kind==='piece'&&p.r>=3)){ await say(n.name,'I don\'t wear rags. Come back with something Epic. Or better.'); return endTalk(n); } openSell(n); return; }
  if(i===1){ if(S.money<900){ await say(n.name,'With what money? Get out of here.'); return endTalk(n); }
    const j=await say(n.name,`${money(900)} and Motel BS works for SDF. Final offer.`,['Pay him','No']); if(j===0){ addMoney(-900); endTalk(n); gangFall('bought'); return; } }
  endTalk(n); }
function gangFall(how){ if(S.gang.status!=='active') return; S.gang.status=how; S.gang.power=0; SFX.good();
  for(const g of gangAll()){ if(g.state==='chase') g.state='return'; }
  if(how==='beaten'){ for(const g of gangAll()) if(!g.member) g.join=Math.max(g.join,40); }
  else if(how==='bought'){ for(const g of gang.thugs) becomeMember(g,true); for(const g of [gang.boss,...gang.pimps]) g.join=Math.max(g.join,60); }
  else for(const g of gangAll()) becomeMember(g,true);
  card('MOTEL BS IS DONE',how==='beaten'?'You beat them on their own turf. The motels are quiet now.':how==='bought'?'Bought. Duke keeps his motels, but his four boys work for SDF now.':'Big Duke wears SDF now. And so does his whole gang.',4200);
  addXP(80); checkDemoEnd(); }
function gangRaid(){ if(S.gang.status!=='active'||Math.random()>S.gang.power/140) return;
  const ps=S.stash.filter(i=>i.kind==='piece'), mem=peds.filter(n=>n.member&&!n.gang);
  if(ps.length&&Math.random()<.6){ const lost=ps.slice(0,1+(Math.random()<.4?1:0)); lost.forEach(p=>removeItem(S.stash,p)); toast(`🌙 <b>Motel BS</b> broke into your stash. Lost: ${lost.map(itemTag).join(', ')}`,'bad',8000); }
  else if(mem.length){ const m=pick(mem); m.trust=Math.max(0,m.trust-10); toast(`🌙 <b>Motel BS</b> jumped ${m.name} last night. Trust -10.`,'bad',8000); } }

// ---------- hourly & daily ticks
function hourTick(h){
  const mem=peds.filter(n=>n.member&&n.job&&!n.dead);
  for(const n of mem){ if(n.jail>=S.day) continue; const bonus=n.pieces.some(p=>p.r>=4)?1.25:1; let worked=false;
    if(n.job==='seller'&&h>=9&&h<20){ const ps=S.stash.filter(i=>i.kind==='piece'); if(ps.length){ worked=true; if(Math.random()<.35){ const p=ps[0]; removeItem(S.stash,p); const price=Math.round(p.value*.9*bonus); addMoney(price); S.stats.sold++;
        const buyer=pick(civilians().filter(c=>!c.hate)); if(buyer){ buyer.owned.push(p.pat); buyer.pieces.push(p); wearPiece(buyer.g,p); addJoin(buyer,Math.round(joinGain(buyer,p,price)*.6)); }
        toast(`${n.name} sold ${itemTag(p)} from your stash: +${money(price)}`); } } }
    if(n.job==='sewer'&&h>=9&&h<21&&S.machine==='placed'){ const fs=S.stash.filter(i=>i.kind==='fab'); if(fs.length){ worked=true; if(Math.random()<.3){ const f=fs[0]; removeItem(S.stash,f); const pat=S.patterns.includes('balaclava')&&Math.random()<.5?'balaclava':'tuque'; const p=makePiece(pat,[f],Math.random()<.5?1:0); S.stash.push(p); S.stats.sewn++; toast(`${n.name} sewed ${itemTag(p)} (${itemName(p)}) into your stash.`); } } }
    if(n.job==='recruiter'&&h>=10&&h<22){ worked=true; if(Math.random()<.5){ const c=pick(civilians().filter(c=>!c.hate&&c.join<100)); if(c) addJoin(c,Math.round(8*bonus)); } }
    if(n.job==='driver'){ worked=true; for(const o of S.orders.slice()){ const it=S.stash.find(i=>pieceFits(i,o)), cust=peds[o.cust]; if(it&&cust&&!cust.dead){ completeOrder(cust,it,true); break; } } }
    if(n.job==='thief'&&h===1){ worked=true; if(Math.random()<.5+n.trust*.004+(bonus>1?.2:0)){ const got=[]; for(let i=0;i<1+(Math.random()<.4?1:0);i++){ if(S.stash.length>=stashCap()) break; const f=makeFabric(pick(unlockedFabrics(S.lvl)),rollRarity(oddsFor(BINS.deep.odds,S.lvl))); S.stash.push(f); got.push(itemName(f)); } toast(`🌙 ${n.name} came back with: ${got.join(', ')||'nothing (stash full)'}`); }
      else { n.trust=Math.max(0,n.trust-12); n.jail=S.day+1; toast(`🚔 ${n.name} got caught stealing. Gone for a day. Trust -12.`,'bad'); } }
    if(worked) n.trust=Math.min(100,n.trust+.6);
  }
  if(h===3) gangRaid();
  if(h===6) newDay();
  if(h===8||h===16) GARAGE.forEach(updatePiles);
  if(h===22){ hint('<b>NIGHT</b> · Dumpsters are open. Shops are closed. Motel BS gets mean.',6500); GARAGE.forEach(updatePiles); }
}
function newDay(){
  for(const G of GARAGE) restockGarage(G);
  for(const o of S.orders.slice()) if(S.day>o.until){ removeItem(S.orders,o); const c=peds[o.cust]; if(c){ c.order=null; c.join=Math.max(0,c.join-5); } toast(`Order expired: ${orderText(o)}.`,'bad'); }
  for(const n of peds) if(n.order&&!n.order.accepted&&S.day>n.order.until) n.order=null;
  rollOrder(S.day===2);
  if(S.gang.status==='active') S.gang.power=Math.min(100,S.gang.power+6);
  for(const n of peds) if(n.dead) reviveAsNew(n);
  saveGame(); toast(`<b>DAY ${S.day}</b> · game saved`,'',3500); }
function reviveAsNew(n){ Object.assign(n,{dead:false,member:false,join:0,owned:[],pieces:[],hate:false,trust:0,job:null,order:null,name:pick(FIRST),hp:n.maxhp}); n.look=personLook(); const r=nearestRail(n.g.position.x,n.g.position.z); rebuildPed(n); n.g.rotation.set(0,0,0); n.g.userData.fadeT=undefined; n.g.visible=true; const p=railPos(r.rail,r.t); n.g.position.set(p.x,.22,p.z); n.rail=r.rail; n.t=r.t; n.state=n.post?'idle':'walk'; }

// ---------- phone
const PHONE_TABS=['Bag','Stash','Crew','Orders','Goals'];
function openPhone(tab=0){ SFX.blip(); openMenu({phone:true,tabs:PHONE_TABS,tab,build:phoneBuild}); }
function backToPhone(tab){ return ()=>openPhone(tab); }
function phoneBuild(s){
  const tab=PHONE_TABS[s.tab];
  if(tab==='Bag'){ const items=[];
    for(const [slot,p] of Object.entries(S.wear)) if(p) items.push({label:`<span class="wear">WEARING</span> ${swatch(p)} ${itemTag(p)} · ${itemName(p)}`,sub:perkOf(p)?`✨ ${PERKS[perkOf(p)].n}: ${PERKS[perkOf(p)].d}`:`${QUAL[p.q]} · take it off`,right:chip(p),act(){ if(S.bag.length>=bagCap()) return toast('Bag full.','bad'); S.wear[slot]=null; S.bag.push(p); refreshPlayerLook(); }});
    for(const it of [...S.bag].sort((a,b)=>(a.kind===b.kind?b.r-a.r:a.kind==='piece'?-1:1))) items.push({label:`${swatch(it)} ${it.kind==='piece'?itemTag(it)+' · ':''}${itemName(it)}`,sub:it.kind==='piece'?`${QUAL[it.q]}${it.combo?' · '+it.combo:''} · worth ${money(it.value)}${perkOf(it)?' · ✨ '+PERKS[perkOf(it)].n:''}`:'fabric',right:chip(it),act(){ itemMenu(it); }});
    if(S.machine==='bag') items.unshift({label:'Old sewing machine',sub:'Place it on the basement table.',right:'',disabled:true,why:'Go home and press E at the table.'});
    return {title:`BAG ${S.bag.length}/${bagCap()}`,text:`<b>${money(S.money)}</b> · Level <b>${S.lvl}</b> <span class="xp"><i style="width:${lvlProgress()*100}%"></i></span> · Day ${S.day}, ${clockStr()}`,items}; }
  if(tab==='Stash'){ const items=[];
    if(S.inside&&S.bag.length) items.push({label:'<b>Put my whole bag in the stash</b>',cls:'go',act(){ while(S.bag.length&&S.stash.length<stashCap()) S.stash.push(S.bag.shift()); if(S.bag.length) toast('Stash full.','bad'); SFX.blip(); }});
    for(const it of S.stash) items.push({label:`${swatch(it)} ${it.kind==='piece'?itemTag(it)+' · ':''}${itemName(it)}`,sub:it.kind==='piece'?`worth ${money(it.value)}`:'fabric',right:chip(it),disabled:!S.inside,why:'You can only take things out of your stash at home.',act(){ if(!addToBag(it)) return; removeItem(S.stash,it); }});
    return {title:`STASH ${S.stash.length}/${stashCap()}`,text:S.inside?'Your boxes in the basement. Sellers, sewers and drivers work from here.':'Your boxes in the basement. Read only: you\'re not home.',items}; }
  if(tab==='Crew'){ const mem=peds.filter(n=>n.member); const items=mem.map(n=>({label:`${n.name}${n.gang?' <span class="gtag">ex-Motel BS</span>':''}`,sub:`${n.job?JOBS[n.job].n:'No job'}${n.jail>=S.day?' · caught, back tomorrow':''}${n.pieces.some(p=>p.r>=4)?' · ✨ wears a perk piece':''}`,right:`<span class="tb"><i style="width:${n.trust}%"></i></span> ${Math.round(n.trust)}%`,act(){ memberMenu(n); }}));
    return {title:`CREW · ${mem.length} member${mem.length===1?'':'s'}`,text:mem.length?'Trust grows when they work, when you give them pieces, and at basement meetings (couch).':'Nobody yet. Sell to the same person until their bar is full.',items}; }
  if(tab==='Orders'){ const items=S.orders.map(o=>{ const c=peds[o.cust]; const has=S.bag.some(i=>pieceFits(i,o))||S.stash.some(i=>pieceFits(i,o)); return {label:orderText(o),sub:`${c?c.name:'?'} · ${o.src==='street'?'met on the street':o.src==='site'?'from the site':'by phone'} · ${o.until-S.day<=0?'last day':'2 days'}${has?' · ✓ you have one':''}`,right:money(o.reward),act(){ toast(`${c.name} is marked on your map with a <b>!</b>`,'order',3000); }}; });
    return {title:'CUSTOM ORDERS',text:'Deliver in person, or give a member the Driver job (from your stash). A custom piece makes people join much faster.',items}; }
  // Goals
  const items=GOALS.map((g,i)=>({label:`${g.done()?'✓':i===curGoal?'▸':'·'} ${g.t}`,cls:g.done()?'done':i===curGoal?'cur':'',disabled:true}));
  items.push({label:`Motel BS: ${S.gang.status==='active'?`power ${S.gang.power} %`:S.gang.status==='beaten'?'beaten':S.gang.status==='bought'?'bought out':'assimilated'}`,disabled:true});
  return {title:'GOALS',text:`Members <b>${memberCount()}/10</b> · Van <b>${S.van?'✓':money(VAN_PRICE)}</b> · Level ${S.lvl}`,items,foot:'<kbd>◀ ▶</kbd> tabs <kbd>TAB</kbd> close · WASD move · SHIFT run · E interact · F car · SPACE punch / handbrake · drag mouse: camera'}; }
function itemMenu(it){ openMenu({back:backToPhone(0),backLabel:'back',build(){ const items=[];
  if(it.kind==='piece'){ const slot=PATTERNS[it.pat].slot; items.push({label:`Wear it${S.wear[slot]?' (swap with what you wear)':''}`,sub:perkOf(it)?`✨ ${PERKS[perkOf(it)].n}: ${PERKS[perkOf(it)].d}`:'Show it off. People notice.',act(){ const old=S.wear[slot]; removeItem(S.bag,it); S.wear[slot]=it; if(old) S.bag.push(old); refreshPlayerLook(); SFX.blip(); openPhone(0); }}); }
  if(S.inside) items.push({label:'Put it in the stash',disabled:S.stash.length>=stashCap(),why:'Stash full. Buy a shelf at Sew & Sew.',act(){ removeItem(S.bag,it); S.stash.push(it); openPhone(0); }});
  items.push({label:'Throw it away',act(){ removeItem(S.bag,it); openPhone(0); }}); items.push({label:'Back',act:backToPhone(0)});
  return {title:`${it.kind==='piece'?itemTag(it)+' · ':''}${itemName(it)}`,text:`${chip(it)} ${it.kind==='piece'?`${QUAL[it.q]} · worth ${money(it.value)}${it.combo?' · combo '+it.combo:''}`:'fabric'}`,items}; }}); }
function memberMenu(n){ openMenu({back:backToPhone(2),backLabel:'back',build(){ return {title:n.name.toUpperCase(),text:`Trust <b>${Math.round(n.trust)} %</b> · ${n.job?JOBS[n.job].n:'no job'}`,items:[
  {label:'Give them a job',act(){ jobMenu(n); }},
  {label:'Give them a piece from your bag',sub:'+trust. A perk piece makes them better at their job.',disabled:!S.bag.some(i=>i.kind==='piece'),why:'No piece in your bag.',act(){ giveMenu(n); }},
  {label:'Back',act:backToPhone(2)}]}; }}); }
function jobMenu(n){ openMenu({back:()=>memberMenu(n),backLabel:'back',build(){ const items=Object.entries(JOBS).map(([k,j])=>({label:`${n.job===k?'✓ ':''}${j.n}`,sub:`${j.d}${j.trust?` · needs ${j.trust} % trust`:''}`,disabled:n.trust<j.trust,why:`${n.name} doesn't trust you enough yet (${j.trust} %).`,act(){ n.job=k; SFX.good(); toast(`${n.name} is now your <b>${j.n}</b>.`,'good'); memberMenu(n); }}));
  items.push({label:'No job',act(){ n.job=null; memberMenu(n); }}); return {title:`JOB FOR ${n.name.toUpperCase()}`,text:`Trust ${Math.round(n.trust)} %`,items}; }}); }
function giveMenu(n){ openMenu({back:()=>memberMenu(n),backLabel:'back',build(){ return {title:`GIVE TO ${n.name.toUpperCase()}`,text:'They will wear it everywhere. Free pieces make members feel chosen.',items:S.bag.filter(i=>i.kind==='piece').map(p=>({label:`${swatch(p)} ${itemTag(p)} · ${itemName(p)}`,sub:`trust +${10+p.r*6}${p.r>=4?' · ✨ perk for their job':''}`,right:chip(p),act(){ removeItem(S.bag,p); n.pieces.push(p); wearPiece(n.g,p); n.trust=Math.min(100,n.trust+10+p.r*6); SFX.good(); toast(`${n.name} got ${itemTag(p)}. Trust +${10+p.r*6}.`,'good'); memberMenu(n); }}))}; }}); }

// ---------- goals
const GOALS=[
  {t:'Buy a sewing machine at Sew & Sew Supply.',done:()=>S.machine!=='none',at:()=>POI.sew.door},
  {t:'Bring it home and put it on the basement table.',done:()=>S.machine==='placed',at:()=>S.inside?null:POI.basement},
  {t:'Find fabric: dig at Bin Palace, or check a garage sale (8:00 to 16:00).',done:()=>!!S.stats.gotFabric,at:()=>POI.thrift.door},
  {t:'Sew your first piece at home.',done:()=>S.stats.sewn>0,at:()=>S.inside?null:POI.basement},
  {t:'Sell a piece to someone on the street. Ask what they like first.',done:()=>S.stats.sold>0},
  {t:'Keep selling to the same person until their bar is full: your first member.',done:()=>memberCount()>0},
  {t:'Open your phone (TAB), go to Crew and give your member a job.',done:()=>peds.some(n=>n.member&&n.job)},
  {t:'Motel BS runs the motels. Beat them, buy them out, or bring Big Duke in.',done:()=>S.gang.status!=='active',at:()=>({x:-90.6,z:21})},
  {t:'DEMO GOAL: 10 members and the van from Fixe Beach Realty.',done:()=>memberCount()>=10&&S.van,at:()=>S.van?null:POI.realty.door},
];
let curGoal=-2;
function updateGoals(){ const i=GOALS.findIndex(g=>!g.done()); if(i!==curGoal){ if(curGoal>=0&&(i>curGoal||i<0)) SFX.good(); curGoal=i; if(i>=0) hint(`<b>GOAL</b> · ${GOALS[i].t}`,9000); } }
function checkDemoEnd(){ if(S.demoEnded||memberCount()<10||!S.van) return; S.demoEnded=true; setTimeout(endDemo,1200); }
async function endDemo(){ await card('TEN OF THEM','Ten people in Fixe Beach wear SDF now. None of them can say why it feels like family.',5000);
  await card('END OF THE DEMO',`Day ${S.day} · ${memberCount()} members · ${S.stats.sold} pieces sold · ${money(S.stats.earned)} earned`,6500);
  toast('Keep playing if you want. The church, the beach events and the rest of the city come in the full game.','level',10000); }

// ---------- save
const SAVE_KEY='sdf-fixe-beach-demo-v1';
function saveGame(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify({S,peds:peds.map(n=>({join:n.join,member:n.member,trust:n.trust,job:n.job,owned:n.owned,pieces:n.pieces,likesKnown:n.likesKnown,hate:n.hate,name:n.name,jail:n.jail,order:n.order&&n.order.accepted?n.order.id:null})),garage:GARAGE.map(G=>G.stock),dump:DUMPSTERS.map(d=>d.lastNight)})); }catch(e){ console.warn('save failed',e); } }
const hasSave=()=>!!localStorage.getItem(SAVE_KEY);
function loadGame(){ const raw=localStorage.getItem(SAVE_KEY); if(!raw) return false; const d=JSON.parse(raw);
  Object.assign(S,d.S); S.inside=false; S.wanted=0; S.hp=100;
  d.peds.forEach((p,i)=>{ const n=peds[i]; if(!n) return; Object.assign(n,{join:p.join,member:p.member,trust:p.trust,job:p.job,owned:p.owned||[],pieces:p.pieces||[],likesKnown:p.likesKnown,hate:p.hate,name:p.name,jail:p.jail??-1}); n.pieces.forEach(pc=>wearPiece(n.g,pc)); n.order=p.order?S.orders.find(o=>o.id===p.order)||null:null; });
  GARAGE.forEach((G,i)=>{ G.stock=d.garage[i]||[]; updatePiles(G); }); DUMPSTERS.forEach((D,i)=>D.lastNight=d.dump[i]??-1);
  if(S.machine==='placed'){ buildMachine(S.has.machine2); ghostSpot.visible=false; } if(S.van) spawnVan(); refreshPlayerLook(); return true; }

// ---------- world interactables
inter({x:POI.basement.x,z:POI.basement.z,label:()=>'Go down to the basement',act:enterHome});
inter({x:POI.sew.door.x,z:POI.sew.door.z,label:()=>`Sew & Sew Supply${openAt([8,20])?'':' (closed)'}`,act:openSewShop});
inter({x:POI.thrift.door.x,z:POI.thrift.door.z,r:3,label:()=>`Bin Palace${openAt([8,20])?'':' (closed)'}`,act:openThrift});
inter({x:6,z:-29.6,label:()=>'Back door of Bin Palace',act:breakIn,when:isNight});
inter({x:POI.realty.door.x,z:POI.realty.door.z,label:()=>`Fixe Beach Realty${openAt([9,18])?'':' (closed)'}`,act:openRealty});
inter({x:POI.pawn.door.x,z:POI.pawn.door.z,label:()=>`Lucky Pawn${openAt([9,21])?'':' (closed)'}`,act:openPawn});
inter({x:POI.club.door.x,z:POI.club.door.z,label:()=>'Club Velvet',act:()=>say('Bouncer',isNight()||hourOf()>=20?'VIP only. (He stares at your tuque.) Come back when people know your name.':'We open at 20:00. Beat it.')});
inter({x:69,z:25,label:()=>'The Sandbar beach club',act:()=>say('Manager',S.van?'Pop-up events on the beach? Come back in the full game, partner.':'You want to throw an event here? Get yourself a van first. Then we talk.')});
for(const G of GARAGE) inter({x:G.x,z:G.z+2.2,label:()=>G.name+(openAt(G.open)?'':' (closed)'),act:()=>openGarage(G)});
for(const D of DUMPSTERS) inter({x:D.door.x,z:D.door.z,r:2.2,label:()=>`Dumpster ${D.name}${isNight()?'':' (at night)'}`,act:()=>digDumpster(D)});
inter({inside:true,x:BPOI.exit.x,z:BPOI.exit.z,label:()=>'Stairs: go outside',act:exitHome});
inter({inside:true,x:BPOI.machine.x,z:BPOI.machine.z,label:()=>S.machine==='bag'?'Place your sewing machine':S.machine==='placed'?'Sew':'Table (no machine yet)',act:openSewMenu});
inter({inside:true,r:1.7,x:BPOI.stash.x,z:BPOI.stash.z,label:()=>`Your stash (${S.stash.length}/${stashCap()})`,act:()=>openPhone(1)});
inter({inside:true,x:BPOI.couch.x,z:BPOI.couch.z,r:1.8,label:()=>'Couch: hold a meeting',act:meeting});
inter({inside:true,x:BPOI.tv.x,z:BPOI.tv.z,r:1.5,label:()=>'Watch TV',act:()=>say('TV',pick(NEWS))});
inter({inside:true,x:BPOI.bed.x,z:BPOI.bed.z,r:1.8,label:()=>'Bed',act:()=>say('You','It smells like a wet dog. You don\'t sleep, you work. (Days go by on their own.)')});

// map icons
MAPICONS.push({x:POI.basement.x,z:POI.basement.z,ch:'⌂',c:'#ff1a1a'},{x:POI.sew.door.x,z:POI.sew.door.z,ch:'S',c:'#e05780'},{x:POI.thrift.door.x,z:POI.thrift.door.z,ch:'T',c:'#2f6e9e'},
  {x:POI.realty.door.x,z:POI.realty.door.z,ch:'R',c:'#2a9d8f'},{x:POI.pawn.door.x,z:POI.pawn.door.z,ch:'P',c:'#f6b93b',fg:'#2c2c54'},
  ...GARAGE.map(G=>({x:G.x,z:G.z,ch:'G',c:'#ffe14d',fg:'#c0392b',when:()=>openAt(G.open)&&G.stock.length>0})),
  ...DUMPSTERS.map(D=>({x:D.x,z:D.z,ch:'D',c:'#2f7d5b',when:()=>isNight()&&D.lastNight!==nightId()})),
  {x:-90.6,z:22.5,ch:'BS',c:'#6c2bd9',when:()=>S.gang.status==='active'},
  {get x(){ const a=curGoal>=0&&GOALS[curGoal].at&&GOALS[curGoal].at(); return a?a.x:0; },get z(){ const a=curGoal>=0&&GOALS[curGoal].at&&GOALS[curGoal].at(); return a?a.z:0; },ch:'★',c:'#ffd23f',fg:'#1b1424',edge:true,when:()=>curGoal>=0&&!!(GOALS[curGoal].at&&GOALS[curGoal].at())});

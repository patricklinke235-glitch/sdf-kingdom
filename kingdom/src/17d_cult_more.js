// ===================== 17d CULT, the rest of step 6 : custom orders (4.13), jumps (4.6), the 11 chapters of SDF Fulfilled and the weekly
// meeting (4.7, 4.8 : the engine ; their buttons wait for the chapel, step 7), grades, the chapter effects in the formulas. Numbers : data/cult.json.
S.cult.orders=[]; S.cult.chapters=S.cult.chapters||{}; S.cult.sold={}; S.cult.writing=null; S.cult.meetingWeek=-1;
const c7Week=()=>Math.floor(S.cult.day/7), c7Ch=k=>!!S.cult.chapters[k];
const c7Level=()=>Math.floor((S.cult.xp||0)/100);   // no player level yet : 100 XP a level until a later step gives the real one (E6-18)

// ---------- remember who bought what (for orders and jumps)
{ const _s=c6Sell; c6Sell=function(rec,p,price){ const o=S.cult.orders.find(o=>o.cid===rec.id&&!o.done&&o.id===p.id);
  if(o){ const i=S.pieces.indexOf(p); if(i>=0) S.pieces.splice(i,1); const pay=Math.round(pieceValue(p)*CULT.orders.pay_mult); S.money+=pay; c6Cash(); o.done=true; rec.bought.push(p.no); S.cult.sold[p.no]={p,cid:rec.id};
    renderInv(); say(rec.name,['Exactly what I asked for.',`<i>Order delivered : +${pay} $</i>`],()=>c6Join(rec,CULT.orders.join_gain)); return true; }
  const ok=_s(rec,p,price); if(ok) S.cult.sold[p.no]={p,cid:rec.id}; return ok; }; }

// ---------- custom orders (4.13) : someone asks for a piece ; 3 days ; delivered in person (E on him, Offer)
function c7OrderRoll(){ const O=CULT.orders; if(Math.random()>=Math.min(O.max,O.base_chance+O.per_level*c7Level())) return;
  const kinds=RECIPES.filter(r=>!r.forCreature&&!r.gift&&!r.consumable&&r.pat); const pool=S.cult.cit.filter(r=>r.actor&&!r.banned&&r.state!=='dead'&&!S.cult.orders.some(o=>o.cid===r.id&&!o.done));
  if(!kinds.length||!pool.length) return; const k=C6R(kinds), r=C6R(pool);
  S.cult.orders.push({cid:r.id,id:k.id,name:k.n,due:S.cult.day+O.days,done:false});
  toast(k.r,`Order : ${k.n}`,`${r.name} of ${r.street} wants one. ${O.days} days. Pays ${O.pay_mult} x its value.`); }
function c7OrderDay(){ for(const o of S.cult.orders) if(!o.done&&!o.failed&&S.cult.day>o.due){ o.failed=true; const r=S.cult.cit[o.cid]; if(r.state==='member') r.trust=Math.max(0,r.trust-CULT.orders.fail_loss); else r.join=Math.max(0,r.join-CULT.orders.fail_loss); msg(`${r.name}'s order is late. -${CULT.orders.fail_loss}`,2.6); }
  S.cult.orders=S.cult.orders.filter(o=>!o.done&&!o.failed||S.cult.day-o.due<3); }

// ---------- jumps (4.6) : at night, 2 members at 80+ trust take back a piece someone bought. P menu, Members, K
function c7JumpTargets(){ return Object.entries(S.cult.sold).map(([no,s])=>({no:+no,...s,rec:S.cult.cit[s.cid]})).filter(t=>t.rec&&t.rec.state!=='member'&&!t.rec.banned&&!t.taken); }
function jumpChance(value,avgTrust){ const J=CULT.jump; return Math.max(J.min,Math.min(J.max,J.base-value/J.value_div+avgTrust/J.trust_div)); }
function c7Jump(){ const J=CULT.jump, crew=c6Members().filter(r=>r.trust>=J.need_trust&&r.arrestedUntil<S.cult.day).sort((a,b)=>b.trust-a.trust).slice(0,J.need_members);
  if(crew.length<J.need_members){ msg(`A jump needs ${J.need_members} members at ${J.need_trust} trust or more.`,2.6); return; }
  if(!C6NIGHT()&&!g6Night()){ msg('Jumps happen at night.',2); return; }
  const T=c7JumpTargets().sort((a,b)=>pieceValue(b.p)-pieceValue(a.p))[0]; if(!T){ msg('Nobody outside SDF owns one of your pieces.',2.4); return; }
  const ch=jumpChance(pieceValue(T.p),crew.reduce((a,r)=>a+r.trust,0)/crew.length);
  if(Math.random()*100<ch){ T.taken=true; S.cult.sold[T.no].taken=true; S.pieces.push(T.p); T.rec.banned=true; renderInv(); toast(T.p.r,`${T.p.name} is back`,`${crew.map(r=>r.name).join(' and ')} took it from ${T.rec.name}. He will never join now.`); }
  else { const r=C6R(crew); r.arrestedUntil=S.cult.day+J.arrest_days; r.bailDue=true; heatAdd(J.heat); msg(`The jump went wrong. ${r.name} was caught (${J.arrest_days} days).`,3.2); } }

// ---------- chapters (4.7) and the meeting (4.8). They need the chapel : S.chapelLevel > 0 (step 7 sets it)
function cultWriteChapter(i){ const C=CULT.chapters.list[i]; if(!C) return false; if(!(S.chapelLevel>0)){ msg('Chapters are written in your chapel.',2.2); return false; }
  if(c7Ch(C.key)||S.cult.writing){ msg(S.cult.writing?'A chapter is already being written.':'Already written.',2); return false; }
  if(i>0&&!c7Ch(CULT.chapters.list[i-1].key)){ msg('Write the chapters in order.',2); return false; }
  if(S.money<C.cost){ msg(`${C.name} costs ${C.cost} $.`,2); return false; } S.money-=C.cost; c6Cash(); S.cult.writing={key:C.key,done:S.cult.day+C.days}; msg(`Writing ${C.name}… ${C.days} day${C.days>1?'s':''}.`,2.4); return true; }
function c7Wrote(key){ S.cult.chapters[key]=true; S.cult.writing=null; const C=CULT.chapters.list.find(c=>c.key===key); for(const r of c6Members()) r.trust=Math.min(100,r.trust+3);   // each chapter : +3 trust to all (4.5)
  toast(4,`SDF Fulfilled : ${C.name}`,'A new chapter in the book. +3 trust to every member.');
  if(key==='wall') for(const r of c6Members()){ if(r.trust>=100) continue; r.trust=Math.min(100,r.trust+CULT.chapters.wall_trust); if(Math.random()<CULT.chapters.wall_report){ heatAdd(CULT.chapters.wall_heat); c6Leave(r); } } }
function cultMeeting(){ if(!(S.chapelLevel>0)){ msg('The meeting is held in your chapel.',2); return false; } if(S.cult.meetingWeek===c7Week()){ msg('Already met this week.',2); return false; }
  S.cult.meetingWeek=c7Week(); const M=CULT.meeting, g=c7Ch('word')?M.trust_word:M.trust; for(const r of c6Members()){ r.trust=Math.min(100,r.trust+g); r.doubt=false; }
  if(c7Ch('gathering')) for(const r of S.cult.cit) if(r.state==='interested') c6Join(r,M.interested);
  msg(`The meeting. +${g} trust to every member.`,2.6); return true; }
function c7Grade(r){ const R=CULT.chapters.ranks; return r.trust>=100?R[4]:R[Math.min(3,Math.floor(r.trust/25))]; }
{ const _od=c6OnDay; c6OnDay=function(){ _od(); c7OrderDay(); c7OrderRoll();
  if(S.cult.writing&&S.cult.day>=S.cult.writing.done) c7Wrote(S.cult.writing.key);
  if(S.chapelLevel>0&&S.cult.day%7===0&&S.cult.day>0&&S.cult.meetingWeek<c7Week()-1){ for(const r of c6Members()) r.trust=Math.max(0,r.trust-CULT.meeting.skip_loss); msg(`No meeting last week. -${CULT.meeting.skip_loss} trust to all.`,2.6); S.cult.meetingWeek=c7Week()-1; } }; }

// ---------- chapter effects in the formulas
{ const _pb=c6PriceBonus; c6PriceBonus=function(){ let b=_pb(); if(c7Ch('uniform')){ const n=c6Members().filter(r=>r.bought.length+1>=2).length; b+=Math.min(CULT.chapters.uniform_max,n*CULT.chapters.uniform_per_member)/100; } return b; }; }
{ const _g=c6Gift; c6Gift=function(rec,p){ const t0=rec.trust, j0=rec.join, mem=rec.state==='member'; _g(rec,p);
  if(mem&&c7Ch('gift')) rec.trust=Math.min(100,t0+(rec.trust-t0)*CULT.chapters.gift_trust_mult); }; }   // The Gift : +50 % on gifts. (The Welcome doubles gifts to the Interested : in c7GiftJoin)
{ const _j=c6Join; c6Join=function(rec,a){ return _j(rec,a*(C7GIFTING&&c7Ch('welcome')?2:1)); }; }
let C7GIFTING=false; { const _g=c6Gift; c6Gift=function(rec,p){ C7GIFTING=true; try{ _g(rec,p); } finally{ setTimeout(()=>C7GIFTING=false,0); } }; }
// The Sacrifice : losses halved for a member who spent 500 $ or more. Applied to Doubt losses and the Sharters' seller loss
{ const _tm=c6TooMuch; c6TooMuch=function(rec,need){ const t0=rec.trust, r=_tm(rec,need); if(c7Ch('sacrifice')&&rec.spent>=CULT.chapters.sacrifice_spent&&rec.trust<t0) rec.trust=t0-(t0-rec.trust)/2; return r; }; }

// ---------- the menu : the Orders tab (5), grades in the SDF tab, K for a jump, Compliment with The Welcome
C6TABS.push('ORDERS');
{ const _st=c6SharterTab; c6SharterTab=function(){ if(C6M.tab!==4) return _st();
  const L=S.cult.orders.filter(o=>!o.done&&!o.failed); if(!L.length) return '<div class="s">No orders. People ask now and then (4.13).</div>';
  return L.map(o=>{ const r=S.cult.cit[o.cid]; return `<div class="row"><span>${o.name}</span><span>${r.name} of ${r.street} · ${Math.max(0,o.due-S.cult.day)} days left</span></div>`; }).join('')+'<div class="s" style="margin-top:8px">Deliver in person : E on him, Offer the piece.</div>'; }; }
{ const _mk=c6MenuKey; c6MenuKey=function(code){ if(code==='Digit5'){ C6M.tab=4; C6M.sel=0; c6MenuDraw(); return; } if(C6M.tab===0&&code==='KeyK'){ c7Jump(); c6MenuDraw(); return; } return _mk(code); }; }
{ const _md=c6MenuDraw; c6MenuDraw=function(){ _md(); const el=$('c6menu');
  if(C6M.tab===2){ const W=S.cult.writing; el.innerHTML=el.innerHTML.replace(/<div class="s">SDF Fulfilled[^<]*<\/div>/,'<div class="s">SDF Fulfilled. Chapters are written and the meeting is held in your chapel (step 7).</div>'+
    CULT.chapters.list.map((c,i)=>`<div class="row ${c7Ch(c.key)?'':'dim'}"><span>${i+1}. ${c.name}</span><span>${c7Ch(c.key)?'<b>written</b>':W&&W.key===c.key?'writing…':`${c.cost} $ · ${c.days} d`}</span></div>`).join('')); }
  if(C6M.tab===0) el.innerHTML=el.innerHTML.replace('<span class="k">P</span>close','<span class="k">K</span>jump (night) <span class="k">P</span>close'); }; }
{ const _cd=c6Draw; c6Draw=function(){ _cd(); if(UI.cult==='card'&&c7Ch('welcome')&&C6CARD.rec&&C6CARD.rec.state==='interested') $('c6card').insertAdjacentHTML('beforeend','<div><span class="k">4</span>Compliment</div>');
  if(c7Ch('ranks')&&C6CARD.rec&&C6CARD.rec.state==='member'){ const s=$('c6card').querySelector('.s'); if(s) s.insertAdjacentHTML('beforeend',' · '+c7Grade(C6CARD.rec)); } }; }
{ const _ok=onKey; onKey=function(code,e){ if(UI.cult==='card'&&code==='Digit4'&&c7Ch('welcome')){ const r=C6CARD.rec; if(r.state==='interested'&&r.compDay!==S.cult.day){ r.compDay=S.cult.day; closeCult(); c6Join(r,CULT.chapters.compliment); say(r.name,['…Thank you. Nobody says that.']); } return; } return _ok(code,e); }; }

if(new URLSearchParams(location.search).has('cult-test')){ const T=(n,a,b)=>console.log((Math.abs(a-b)<.01?'PASS':'FAIL')+' cult '+n+' : '+a+' (want '+b+')');
  T('jump value 200 trust 80',jumpChance(200,80),95); T('jump value 2100 trust 80',jumpChance(2100,80),68); }
if(new URLSearchParams(location.search).has('moreprobe')) setTimeout(()=>{ try{ const P=(...a)=>console.log('MOREPROBE',...a);
  CULT.orders.base_chance=1; c6OnDay(); const o=S.cult.orders[0]; P('order',o&&o.name,o&&S.cult.cit[o.cid].name);
  const k=RECIPES.find(r=>r.id===o.id), p=newPiece(k.pat,k.fab,k.r,k.n); p.id=k.id; S.pieces.push(p); const m0=S.money; C6CARD={rec:S.cult.cit[o.cid],sel:0,budget:5}; c6Sell(S.cult.cit[o.cid],p,1); while(UI.dlg) nextLine(); P('delivered',o.done,'paid',S.money-m0);
  const a=S.cult.cit[2], b=S.cult.cit[3]; for(const r of [a,b]){ r.state='member'; r.trust=90; } S.cult.hour=23; const n0=S.pieces.length; c7Jump(); P('jump : pieces',n0,'->',S.pieces.length,'stars',S.heat.stars);
  S.chapelLevel=1; S.money=99999; P('write 1',cultWriteChapter(0)); S.cult.day+=1; c6OnDay(); P('welcome',c7Ch('welcome')); P('meeting',cultMeeting(),'trust a',a.trust);
  UI.cult='menu'; C6M.tab=2; c6MenuDraw(); P('sdf tab',$('c6menu').textContent.slice(40,140)); C6M.tab=4; c6MenuDraw(); closeCult();
}catch(e){ console.log('MOREPROBE FAIL',e.stack); } },3500);

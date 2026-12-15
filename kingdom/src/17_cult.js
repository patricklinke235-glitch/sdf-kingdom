// ===================== 17 CULT (build step 6) : the townspeople as people, selling, the Join and Trust bars, members (not followers),
// jobs, the town %, the banners, the P menu. Design document section 4 and the renames of section 20. Numbers : data/cult.json.
// Members never walk behind you (4.3 [DÉCIDÉ]) : they live where they live, and work where you send them.
const CULT=await loadData('cult');
const C6R=a=>a[Math.floor(Math.random()*a.length)], C6I=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const C6STATS=['sewing','selling','recruiting','cunning','brawn'];
const C6CLS={low:'poor',square:'mid',high:'rich'}, C6WORD={poor:'The Low',mid:'Market Square',rich:'The High Street'};

// ---------- the state : ids and numbers only (no THREE objects), so a save (18.6) can write it as it is
S.cult={cit:[],stock:[],prices:{},flags:{},hour:CULT.clock.start_hour,hourT:0,day:0,xp:0,banners:0,padlock:false,paidWeek:-1};
function c6MakeCit(id,district){ const R=CULT.stats_by_district[district], st={};
  for(const k of C6STATS) st[k]=C6I(R[0],R[1]); st.selling+=CULT.stats_by_district.human_selling;
  const talent=Math.random()<CULT.talent.chance; if(talent) st[C6R(C6STATS)]+=CULT.talent.bonus;
  return {id,name:C6R(CULT.passerby_names),street:C6R(CULT.streets[district]),district,cls:C6CLS[district],race:'human',state:'unknown',join:0,trust:0,doubt:false,doubtDay:0,
    job:null,arrestedUntil:-1,bailDue:false,stats:st,talent,spent:0,bought:[],banned:false,triesDay:-1,tries:0,askDay:-1}; }
for(const [d,n] of Object.entries(CULT.town.population)) for(let i=0;i<n;i++) S.cult.cit.push(c6MakeCit(S.cult.cit.length,d));
// Tobin (8.2, 15.4 scene 2) : the first member. He stands at the Low market (04d) ; his record is the first of the Low.
const C6TOBIN=S.cult.cit[0]; Object.assign(C6TOBIN,{name:'Tobin',named:'tobin',street:'the Low market',talent:false});
// the 34 people you can meet carry a record each, for good (E6-8 : no rebinding yet, so who you sold to is who you meet again)
{ const next={low:1,square:0,high:0}, base={low:0,square:CULT.town.population.low,high:CULT.town.population.low+CULT.town.population.square};
  for(const v of FOLK){ const d=v.cls==='poor'?'low':v.cls==='mid'?'square':'high'; const r=S.cult.cit[base[d]+next[d]++]; if(!r) continue; v.cid=r.id; r.actor=true; v.name=r.name; } }
const c6Rec=v=>v&&v.cid!=null?S.cult.cit[v.cid]:null;
const c6Actor=r=>r===C6TOBIN?null:FOLK.find(v=>v.cid===r.id);
const c6Members=()=>S.cult.cit.filter(r=>r.state==='member');
function c6Day(){ return S.cult.day; }
function cultXP(n){ S.cult.xp+=n; }   // 4.10. No levels yet (a later step reads S.cult.xp)

// ---------- pieces : value, what pleases whom (4.1, 4.9). Step 5 gives quality, logo and the clothes table ; until then q = 1 and logo = true
function pieceInfo(p){ const P=(typeof BAL!=='undefined'&&BAL.pieces[p.id])||{}, R=RECIPES.find(x=>x.id===p.id)||{};
  return {r:Math.max(0,Math.min(5,p.r|0)),q:p.q||1,logo:p.logo!==false,warm:(P.health||0)+(P.defense||0)+(P.cold_res||0),style:P.style||0,sacred:!!(R.forCreature||R.gift||p.forCreature||p.gift),perk:p.perk||null}; }
function pieceValue(p){ const I=pieceInfo(p); return Math.max(1,Math.round(CULT.selling.rarity_base[I.r]*I.q*(I.logo?CULT.selling.logo_mult:1))); }
function c6Likes(rec,p){ const I=pieceInfo(p), A=CULT.likes_avg_by_rarity, w=CULT.classes[rec.cls].wants;
  const warm=I.warm>A.warm[I.r], style=I.style>A.style[I.r]; return w==='warm'?warm:w==='style'?style:warm||style; }
// the chance he buys : 100 % up to 0.8 x the value, 0 % at the class limit, a straight line between (E6-4)
function saleChance(rec,p,price,budget,mult=1){ if(price>budget) return 0; const S_=CULT.selling, T=CULT.classes[rec.cls].zero_ratio, ratio=price/pieceValue(p);
  let c=ratio<=S_.full_ratio?1:Math.max(0,(T-ratio)/(T-S_.full_ratio)); if(c<1&&c6Likes(rec,p)) c*=S_.likes_mult; return Math.max(0,Math.min(1,c*mult)); }
function c6HeroStyle(){ try{ return heroStats().style||0; }catch(e){ return 0; } }
function joinGain(rec,p,style){ const J=CULT.join, I=pieceInfo(p);
  return (J.base+J.per_rank*I.r)*(c6Likes(rec,p)?J.likes_mult:1)*(1+style/J.style_div)*I.q*(rec.talent?CULT.join.talent_mult:1); }
function c6PriceBonus(){ return Object.values(S.worn||{}).some(p=>pieceInfo(p).r>=5)?CULT.selling.mythic_worn_price_bonus:0; }   // 4.15 : a Mythic piece worn, +15 %
function c6Worn(p){ return S.wear===p||Object.values(S.worn||{}).includes(p); }
function c6Sellable(p){ return p&&p.kind==='piece'&&!p.given&&!pieceInfo(p).sacred&&!c6Worn(p); }
function c6Budget(rec){ const B=CULT.classes[rec.cls].budget; return C6I(B[0],B[1]); }

// ---------- the town % (4.16) : human members / inhabitants, 99 % while the King lives
function c6Pop(){ return Object.values(CULT.town.population).reduce((a,b)=>a+b,0)+(CULT.town.guards_in_denominator?CULT.town.guards:0); }
function townPct(){ const pop=c6Pop();
  const m=S.cult.cit.filter(r=>r.state==='member'&&r.race==='human').length; return Math.min(S.kingDead?100:CULT.town.lock_pct,m/pop*100); }
function c6PctCheck(){ const pct=townPct();
  for(const e of CULT.events.list) if(pct>=e.pct&&!S.cult.flags[e.key]){ S.cult.flags[e.key]=true; msg(`<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">DUNMERE · ${e.pct} %</small><br>${e.line}`,4.5); }
  c6Banners(pct); }

// ---------- membership
function c6Join(rec,amount){ if(rec.state==='member'||rec.banned) return;
  if(rec.state==='unknown'){ rec.state='interested'; cultXP(CULT.xp.interested); }
  rec.join=Math.min(100,rec.join+amount);
  const cap=CULT.town.lock_pct; if(rec.join>=100&&!S.kingDead&&townPct()+100/c6Pop()>cap+1e-9){ rec.join=99; msg('Not while the King stands.',2.4); return; }   // 99 % lock : the bar stops at 99
  if(rec.join>=100) c6BecomeMember(rec); }
function c6BecomeMember(rec){ rec.state='member'; rec.join=100; rec.trust=0; cultXP(CULT.xp.member);
  if(!S.st.cultOpen){ S.st.cultOpen=true; const f=$('fol'); if(f) f.style.display=''; }
  const v=c6Actor(rec); toast(2,`${rec.name} joined SDF`,'A member, not a follower. He stays where he lives, and wears the tuque.');
  SFX.good(); const at=v?v.pos:rec===C6TOBIN&&DUNMERE.npcs.tobin?DUNMERE.npcs.tobin.g.position:player.pos; burst(at.clone().add(V3(0,1.9,0)),0xefe9df,40,4,1);
  if(v){ v.joined=true; try{ const tq=newPiece('tuque',['flannel'],2,'Cult Tuque'); PIECE_NO--; buildHat(v.g.userData.hat,'tuque',null,tq,v.g.userData); dropImpostor(v.g); }catch(e){} }
  if(S.followers.length<5) S.followers.push(v||{name:rec.name,joined:true,pos:at.clone()});   // the demo's square goal still counts the first five (they do not follow : v.follower stays false)
  renderLife(); renderGoals(); c6PctCheck(); }
function c6Leave(rec){ const v=c6Actor(rec); rec.state='interested'; rec.join=0; rec.trust=0; rec.job=null; rec.doubt=false; rec.left=true;
  if(v){ v.joined=false; const i=S.followers.indexOf(v); if(i>=0) S.followers.splice(i,1); }
  for(const o of S.cult.cit) if(o!==rec&&o.state==='interested'&&o.district===rec.district) o.join=Math.max(0,o.join-CULT.join.leave_loss_nearby);
  msg(`${rec.name} left SDF. ${C6R(CULT.lines.leave)}`,3.2); renderLife(); c6PctCheck(); }
// asking too much (4.5) : 50 % minus 5 % per 5 trust missing ; yes = -10 trust and Doubt ; again in Doubt = he leaves. At 100 he never doubts.
function c6TooMuch(rec,need){ if(rec.trust>=100) return true; const T=CULT.trust, miss=Math.max(0,need-rec.trust);
  if(rec.doubt){ c6Leave(rec); return false; }
  const ok=Math.random()*100<T.too_much_base-T.too_much_per5*Math.ceil(miss/5);
  if(ok){ rec.trust=Math.max(0,rec.trust-T.too_much_loss); rec.doubt=true; rec.doubtDay=c6Day(); msg(`${rec.name} : "${C6R(CULT.lines.doubt)}"  <i>(Doubt)</i>`,3); }
  else msg(`${rec.name} won't. Not yet.`,2.2);
  return ok; }
function c6AskMoney(rec){ if(rec.state!=='member') return; if(rec.askDay===c6Day()){ msg(`${rec.name} already gave today.`,2); return; }
  const T=CULT.trust; if(rec.trust<25&&!c6TooMuch(rec,25)) return;
  const pct=T.donation_pct_at_25+(T.donation_pct_at_75-T.donation_pct_at_25)*Math.max(0,Math.min(1,(rec.trust-25)/50));
  const n=Math.max(1,Math.round(c6Budget(rec)*pct/100)); rec.askDay=c6Day(); S.money+=n; c6Cash(); msg(`${rec.name} : "${C6R(CULT.lines.money_yes)}"  +${n} $`,2.6); }

// ---------- a sale by hand (4.9). One budget per conversation ; three tries a day per person (no haggling forever)
function c6Sell(rec,p,price){ const C=C6CARD; if(rec.triesDay!==c6Day()){ rec.triesDay=c6Day(); rec.tries=0; }
  if(rec.tries>=3){ say(rec.name,['I said no. Come back tomorrow.']); return false; } rec.tries++;
  if(C.budget==null) C.budget=c6Budget(rec);
  const scripted=rec===C6TOBIN&&rec.state!=='member'&&price<=Math.max(C.budget,30);   // scene 2 : Tobin buys, and his first purchase fills his bar (E6-5)
  if(!scripted&&Math.random()>=saleChance(rec,p,price,C.budget)){ const L=price>C.budget?CULT.lines.refuse_budget:CULT.lines['refuse_'+rec.cls]; say(rec.name,[C6R(L)]); return false; }
  const got=Math.round(price*(1+c6PriceBonus())); S.money+=got; c6Cash(); cultXP(CULT.xp.sale_base+CULT.xp.sale_pct*price);
  const i=S.pieces.indexOf(p); if(i>=0) S.pieces.splice(i,1); rec.bought.push(p.no); rec.spent+=price;
  const gain=scripted?100:joinGain(rec,p,c6HeroStyle()); SFX.loot(); renderInv(); renderGoals();
  say(rec.name,[C6R(CULT.lines.buy),`<i>+${got} $ · ${p.name}</i>`],()=>c6Join(rec,gain)); return true; }
function c6Gift(rec,p){ const i=S.pieces.indexOf(p); if(i<0) return; S.pieces.splice(i,1); rec.bought.push(p.no); renderInv();
  if(rec.state==='member'){ rec.trust=Math.min(100,rec.trust+CULT.trust.gift_by_rarity[pieceInfo(p).r]+(pieceInfo(p).perk?10:0)); say(rec.name,[C6R(CULT.lines.gift),`<i>Trust ${Math.round(rec.trust)}</i>`]); }
  else say(rec.name,[C6R(CULT.lines.gift)],()=>c6Join(rec,joinGain(rec,p,c6HeroStyle())*CULT.join.gift_factor)); }
function c6Cash(){ renderMoney(); const e=$('money'); if(e){ e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); } }

// ---------- the look-at card (E on someone) and the sell list
{ const st=document.createElement('style'); st.textContent=
  '.c6p{position:fixed;padding:16px 20px;background:rgba(40,32,22,.94);border:2px dashed rgba(239,233,223,.35);outline:6px solid rgba(58,46,32,.95);color:#efe9df;font:15px Spectral,serif;pointer-events:none;display:none;z-index:30}'+
  '.c6p.on{display:block}.c6p h2{margin:0 0 2px;font:900 22px "Times New Roman",serif;letter-spacing:.18em;transform:scaleY(1.35);transform-origin:left;color:#e8d8b0}.c6p .s{opacity:.7;font-style:italic;margin:6px 0 8px}'+
  '.c6p .row{display:flex;justify-content:space-between;gap:16px}.c6p .k{display:inline-block;min-width:18px;padding:0 4px;border:1px solid rgba(239,233,223,.5);font:600 11px Cinzel,serif;text-align:center;margin-right:6px}'+
  '.c6p .bar{height:8px;background:rgba(0,0,0,.45);border:1px solid rgba(239,233,223,.3);margin:4px 0 8px}.c6p .bar i{display:block;height:100%;background:#d8c090}.c6p .bar.t i{background:#8ab8e8}'+
  '.c6p .sel{background:rgba(216,192,144,.18)}.c6p .dim{opacity:.45}.c6p table{border-collapse:collapse;width:100%}.c6p td{padding:2px 6px;font-size:14px}'+
  '#c6card{right:24px;top:50%;transform:translateY(-50%);width:340px}#c6menu{left:50%;top:50%;transform:translate(-50%,-50%);width:min(860px,94vw);max-height:84vh;overflow:hidden}'+
  '#c6menu .tabs span{margin-right:18px;font:700 13px Cinzel,serif;letter-spacing:.2em;opacity:.55}#c6menu .tabs span.on{opacity:1;color:#e8d8b0}'+
  '#c6ov{position:fixed;transform:translate(-50%,-100%);pointer-events:none;display:none;text-align:center;font:600 12px Cinzel,serif;letter-spacing:.12em;color:#efe9df;text-shadow:0 1px 2px #000;z-index:5}'+
  '#c6ov .bar{width:90px;height:6px;margin:3px auto 0;background:rgba(20,16,10,.7);border:1px dashed rgba(239,233,223,.45)}#c6ov .bar i{display:block;height:100%;background:#d8c090}#c6ov .bar.t i{background:#8ab8e8}'+
  '#money.pulse{animation:c6pulse .6s}@keyframes c6pulse{0%{transform:scale(1)}30%{transform:scale(1.25);filter:brightness(1.6)}100%{transform:scale(1)}}';
  document.head.appendChild(st);
  for(const id of['c6card','c6menu']){ const d=document.createElement('div'); d.id=id; d.className='c6p'; document.body.appendChild(d); }
  const o=document.createElement('div'); o.id='c6ov'; document.body.appendChild(o); }
UI.cult=null;   // null, 'card', 'sell', 'gift', 'menu'
let C6CARD={rec:null,sel:0,budget:null};
const C6ICON={warm:'⛨',style:'★',either:'⛨ ★'};
function c6StateWord(r){ return r.state==='member'?(r.doubt?'Member · <b style="color:#aaa">? Doubt</b>':'Member'):r.state==='interested'?'Interested':'Unknown'; }
function c6Bar(r,cls=''){ const m=r.state==='member'; return `<div class="bar ${m?'t':''} ${cls}"><i style="width:${Math.round(m?r.trust:r.join)}%"></i></div>`; }
function openCard(rec){ if(!rec) return; if(rec.banned){ say(rec.name,["Don't touch me. Guard!"]); return; }
  if(rec.state==='unknown'){ rec.state='interested'; cultXP(CULT.xp.interested); }   // 4.2 [DÉCIDÉ] : a conversation is enough to make him Interested
  C6CARD={rec,sel:0,budget:C6CARD.rec===rec?C6CARD.budget:null}; UI.cult='card'; c6Draw(); SFX.blip(); }
function closeCult(){ UI.cult=null; $('c6card').classList.remove('on'); $('c6menu').classList.remove('on'); }
function c6List(){ return S.pieces.filter(c6Sellable); }
function c6Draw(){ const r=C6CARD.rec, el=$('c6card'); if(!r) return; el.classList.add('on');
  let h=`<h2>${r.name}${r.talent?' <span style="color:#ffcf7a">★</span>':''}${r.doubt?' <span style="color:#aaa">?</span>':''}</h2><div class="s">${r.named?r.street:'of '+r.street} · ${C6WORD[r.cls]}</div>`;
  h+=`<div class="row"><span>${c6StateWord(r)}</span><span title="what he wants">${C6ICON[CULT.classes[r.cls].wants]}</span></div>`;
  h+=`<div class="row"><span style="opacity:.7">${r.state==='member'?'Trust':'Join'}</span><span>${Math.round(r.state==='member'?r.trust:r.join)} %</span></div>`+c6Bar(r);
  h+=`<div class="s" style="margin:0 0 6px">Human · ${C6STATS.map(k=>`${k[0].toUpperCase()+k.slice(1,4)} ${r.stats[k]}`).join(' · ')}${r.job?` · <b>${CULT.jobs[r.job].name}</b>`:''}</div>`;
  if(UI.cult==='card') h+=`<div><span class="k">1</span>Offer a piece</div><div><span class="k">2</span>Give a piece</div>`+(r.state==='member'?`<div><span class="k">3</span>Ask for money</div>`:`<div><span class="k">3</span>Talk</div>`)+`<div style="opacity:.6;margin-top:6px"><span class="k">Esc</span>Leave</div>`;
  else { const L=c6List(); if(!L.length) h+='<div class="s">Nothing in your bag to sell. (Pieces you wear or sacred pieces stay with you.)</div>';
    L.forEach((p,i)=>{ const v=pieceValue(p), pr=S.cult.prices[p.no]??v; h+=`<div class="row ${i===C6CARD.sel?'sel':''}"><span style="color:${RARITY[pieceInfo(p).r].c}">${p.name}</span><span>${UI.cult==='sell'?`${pr} $ <span style="opacity:.6">(value ${v})</span> · ${c6Hint(r,p,pr)}`:'gift'}</span></div>`; });
    h+=`<div style="opacity:.6;margin-top:8px"><span class="k">↑↓</span>piece ${UI.cult==='sell'?'<span class="k">←→</span>price ':''}<span class="k">E</span>${UI.cult==='sell'?'offer':'give'} <span class="k">Esc</span>back</div>`; }
  el.innerHTML=h; }
// what you read on his face, not the raw % (E6-11)
function c6Hint(r,p,price){ const ref=CULT.classes[r.cls].budget, c=saleChance(r,p,price,(ref[0]+ref[1])/2); return price>ref[1]?'<i>Won\'t</i>':c>.8?'<i>Eager</i>':c>.3?'<i>Unsure</i>':'<i>Won\'t</i>'; }
pitch=function(v){ const r=c6Rec(v); if(r) openCard(r); };   // E on a townsperson : the card (replaces the demo's instant join)
if(DUNMERE.npcs.tobin) DUNMERE.npcs.tobin.talk.act=()=>{ if(C6TOBIN.state==='unknown') say('Tobin',['Grey wool my whole life. How much?'],()=>openCard(C6TOBIN)); else openCard(C6TOBIN); };

// ---------- the P menu (4.12) : Members, Stock, SDF, Sharters. The town % shows only here (16.9). The world does not pause (E6-9)
let C6M={tab:0,sel:0};
const C6TABS=['MEMBERS','STOCK','SDF','SHARTERS'];
function c6StaffLimit(){ return CULT.staff.start_limit+CULT.staff.per_chapel_level*(S.chapelLevel||0); }
const c6Staff=()=>c6Members().filter(r=>r.job);
function c6JobBlock(rec,job){ const J=CULT.jobs[job]; if(!J) return 'no such job';
  if(J.needs==='workshop'&&S.st.base==='cave') return 'no workshop in the cave (6.1)'; if(J.needs==='mount') return 'needs a mount (later step)'; if(J.needs==='biome_building') return 'needs a building in a biome (later step)'; return null; }
function c6SetJob(rec,job){ if(!job){ rec.job=null; return; } const b=c6JobBlock(rec,job); if(b){ msg(`${CULT.jobs[job].name} : ${b}.`,2.4); return; }
  if(!rec.job&&c6Staff().length>=c6StaffLimit()){ msg(`Staff ${c6Staff().length} / ${c6StaffLimit()}. The cave can't hold more.`,2.6); return; }
  if(rec.trust<CULT.jobs[job].min_trust&&!c6TooMuch(rec,CULT.jobs[job].min_trust)) return;
  if(rec.state!=='member') return; rec.job=job; const v=c6Actor(rec); if(v) c6SendToWork(v,rec); msg(`${rec.name} : "${C6R(CULT.lines.job_ok)}" · ${CULT.jobs[job].name}`,2.4); }
function c6Rows(){ return S.cult.cit.filter(r=>r.state==='member'||(r.state==='interested'&&r.actor)).sort((a,b)=>(b.state==='member')-(a.state==='member')||b.trust-a.trust||b.join-a.join); }
function c6Status(r){ return r.arrestedUntil>=c6Day()?`Arrested${r.bailDue?' · bail '+CULT.trust.bail+' $':''}`:r.job?'Working':'Idle'; }
function c6MenuDraw(){ const el=$('c6menu'); el.classList.add('on'); const pct=townPct();
  let h=`<h2>SDF</h2><div class="tabs" style="margin:10px 0 10px">${C6TABS.map((t,i)=>`<span class="${i===C6M.tab?'on':''}">${i+1} ${t}</span>`).join('')}</div>`;
  if(C6M.tab===0){ const R=c6Rows(); C6M.sel=Math.max(0,Math.min(C6M.sel,R.length-1));
    h+=`<div class="row"><span>Dunmere : <b>${pct.toFixed(1)} %</b> SDF</span><span>${c6Members().length} members · Staff ${c6Staff().length} / ${c6StaffLimit()} · day ${S.cult.day+1}, ${String(S.cult.hour).padStart(2,'0')} h</span></div>`;
    if(!R.length) h+='<div class="s">Nobody yet. Talk to people (E), sell them a piece.</div>';
    const top=Math.max(0,C6M.sel-9); h+='<table>'+R.slice(top,top+12).map((r,k)=>{ const i=top+k; return `<tr class="${i===C6M.sel?'sel':''} ${r.state==='member'?'':'dim'}"><td>${r.name}${r.talent?' ★':''}${r.doubt?' ?':''}</td><td>Human</td><td>${r.state==='member'?(r.job?CULT.jobs[r.job].name:'—'):'Interested'}</td><td style="width:120px">${c6Bar(r)}</td><td>${Math.round(r.state==='member'?r.trust:r.join)}</td><td>${r.state==='member'?c6Status(r):''}</td><td style="opacity:.7">${C6WORD[r.cls]}</td></tr>`; }).join('')+'</table>';
    h+='<div style="opacity:.6;margin-top:10px"><span class="k">↑↓</span>member <span class="k">J</span>give a job <span class="k">C</span>call <span class="k">A</span>ask for money <span class="k">B</span>pay bail <span class="k">P</span>close</div>'; }
  else if(C6M.tab===1){ const L=S.pieces.filter(c6Sellable).concat(S.cult.stock); C6M.sel=Math.max(0,Math.min(C6M.sel,L.length-1));
    h+='<div class="s">Your sellers sell what is in the stock, at your prices. "Prices are yours to set." (4.9)</div>';
    if(!L.length) h+='<div class="s">Nothing to put in the stock. Sew something.</div>';
    h+=L.map((p,i)=>{ const v=pieceValue(p), pr=S.cult.prices[p.no]??v, inS=S.cult.stock.includes(p); return `<div class="row ${i===C6M.sel?'sel':''}"><span style="color:${RARITY[pieceInfo(p).r].c}">${p.name}</span><span>${pr} $ (value ${v}) · ${inS?'<b>IN STOCK</b>':'in your bag'}</span></div>`; }).join('');
    h+='<div style="opacity:.6;margin-top:10px"><span class="k">↑↓</span>piece <span class="k">←→</span>price <span class="k">E</span>stock / bag</div>'; }
  else if(C6M.tab===2) h+='<div class="s">SDF Fulfilled, the chapters and the meeting open with your chapel (4.7, 4.8 : a later step).</div>';
  else h+=c6SharterTab();
  el.innerHTML=h; }
function c6SharterTab(){ return '<div class="s">The Sharters leave you alone, for now.</div>'; }   // 17c fills this
function c6Call(rec){ const v=c6Actor(rec); if(!v){ msg(`${rec.name} stays at the Low market.`,2); return; }
  const d=dxz(v.pos,player.pos); if(d>90){ const a=player.h+Math.PI+RS(-.6,.6); for(let k=0;k<8;k++){ const x=player.pos.x+Math.sin(a)*14, z=player.pos.z+Math.cos(a)*14; if(!solidAt(x,z,.6)){ v.pos.set(x,hAt(x,z),z); break; } } }
  v.called=GAME.t+60; msg(`${rec.name} is coming.`,2); }
const C6JOBS=['seller','recruiter','thief','guard','tailor','driver','gatherer'];
function c6MenuKey(code){ const R=C6M.tab===0?c6Rows():S.pieces.filter(c6Sellable).concat(S.cult.stock);
  if(/^Digit[1-4]$/.test(code)){ C6M.tab=+code.slice(5)-1; C6M.sel=0; }
  else if(code==='ArrowUp') C6M.sel=Math.max(0,C6M.sel-1); else if(code==='ArrowDown') C6M.sel=Math.min(R.length-1,C6M.sel+1);
  else if(C6M.tab===0&&R[C6M.sel]){ const r=R[C6M.sel]; if(r.state!=='member'){ if(code==='KeyC') c6Call(r); }
    else if(code==='KeyJ'){ const i=r.job?C6JOBS.indexOf(r.job):-1; let nj=null; for(let k=i+1;k<C6JOBS.length;k++) if(!c6JobBlock(r,C6JOBS[k])){ nj=C6JOBS[k]; break; } if(nj) c6SetJob(r,nj); else { r.job=null; msg(`${r.name} : no job.`,1.6); } }
    else if(code==='KeyC') c6Call(r); else if(code==='KeyA') c6AskMoney(r);
    else if(code==='KeyB'&&r.bailDue){ if(S.money>=CULT.trust.bail){ S.money-=CULT.trust.bail; c6Cash(); r.bailDue=false; r.arrestedUntil=-1; msg(`Bail paid. ${r.name} is out.`,2.2); } else msg('Not enough money for the bail.',2); } }
  else if(C6M.tab===1&&R[C6M.sel]){ const p=R[C6M.sel], v=pieceValue(p), pr=S.cult.prices[p.no]??v;
    if(code==='ArrowLeft') S.cult.prices[p.no]=Math.max(1,Math.round(pr-Math.max(1,v*CULT.selling.price_step))); if(code==='ArrowRight') S.cult.prices[p.no]=Math.round(pr+Math.max(1,v*CULT.selling.price_step));
    if(code==='KeyE'){ const i=S.cult.stock.indexOf(p); if(i>=0){ S.cult.stock.splice(i,1); S.pieces.push(p); } else { S.pieces.splice(S.pieces.indexOf(p),1); S.cult.stock.push(p); } renderInv(); } }
  else if(C6M.tab===3) c6SharterKey(code);
  c6MenuDraw(); }
function c6SharterKey(code){}

// ---------- keys : P opens the menu ; the card and lists take their keys while open
{ const _ok=onKey; onKey=function(code,e){
  if(GAME.state==='play'&&!UI.dlg&&!UI.sewOpen){
    if(UI.cult==='menu'){ if(code==='KeyP'||code==='Escape'){ closeCult(); SFX.blip(); } else c6MenuKey(code); return; }
    if(UI.cult==='card'){ const r=C6CARD.rec;       if(code==='Digit1'||code==='Digit2'){ UI.cult=code==='Digit1'?'sell':'gift'; C6CARD.sel=0; c6Draw(); return; }
      if(code==='Digit3'){ closeCult(); if(r.state==='member') c6AskMoney(r); else say(r.name,[C6R(r.state==='interested'?CULT.lines.talk_interested:CULT.lines.talk_unknown),`<i>${C6ICON[CULT.classes[r.cls].wants]} ${CULT.classes[r.cls].wants==='warm'?'Warm, useful clothes.':CULT.classes[r.cls].wants==='style'?'Style.':'Warm or stylish, either.'}</i>`]); return; }
      if(code==='Escape') closeCult(); return; }
    if(UI.cult==='sell'||UI.cult==='gift'){ const r=C6CARD.rec, L=c6List(), p=L[C6CARD.sel];
      if(code==='Escape'){ UI.cult='card'; c6Draw(); return; }
      if(code==='ArrowUp') C6CARD.sel=Math.max(0,C6CARD.sel-1); if(code==='ArrowDown') C6CARD.sel=Math.min(L.length-1,C6CARD.sel+1);
      if(p&&UI.cult==='sell'){ const v=pieceValue(p), pr=S.cult.prices[p.no]??v; if(code==='ArrowLeft') S.cult.prices[p.no]=Math.max(1,Math.round(pr-Math.max(1,v*CULT.selling.price_step))); if(code==='ArrowRight') S.cult.prices[p.no]=Math.round(pr+Math.max(1,v*CULT.selling.price_step)); }
      if(p&&code==='KeyE'){ const mode=UI.cult; closeCult(); if(mode==='sell') c6Sell(r,p,S.cult.prices[p.no]??pieceValue(p)); else c6Gift(r,p); return; }
      c6Draw(); return; }
    if(code==='KeyP'&&!cam.cine){ UI.cult='menu'; C6M.sel=0; c6MenuDraw(); SFX.blip(); return; } }
  return _ok(code,e); }; }
{ const _hb=heroBusy; heroBusy=function(){ return !!UI.cult||_hb(); }; }

// ---------- the HUD says members (section 20), never followers
{ const _rl=renderLife; renderLife=function(){ _rl(); const f=$('fol'); if(f) f.textContent=`MEMBERS ${c6Members().length}`; }; }

// ---------- the bar over the head of the person you look at (16.9 [DÉCIDÉ] : only when you look at him)
const _c6v=V3(), _c6f=V3();
function c6Looked(){ camera.getWorldDirection(_c6f); let best=null, bd=1e9;
  const cand=FOLK.filter(v=>!v.dead&&v.cid!=null).map(v=>({p:v.pos,r:c6Rec(v)})); if(DUNMERE.npcs.tobin) cand.push({p:DUNMERE.npcs.tobin.g.position,r:C6TOBIN});
  for(const c of cand){ const d=dxz(c.p,player.pos); if(d>7) continue; _c6v.copy(c.p).sub(camera.position).normalize(); if(_c6v.dot(_c6f)<.85) continue; if(d<bd){ bd=d; best=c; } } return best; }
function c6Overhead(){ const el=$('c6ov'), L=GAME.state==='play'&&!UI.cult?c6Looked():null; if(!L||L.r.state==='unknown'){ el.style.display='none'; return; }
  _c6v.copy(L.p); _c6v.y+=2.25; _c6v.project(camera); if(_c6v.z>1){ el.style.display='none'; return; }
  el.style.display='block'; el.style.left=((_c6v.x+1)/2*innerWidth)+'px'; el.style.top=((1-_c6v.y)/2*innerHeight)+'px';
  const r=L.r; el.innerHTML=`${r.name}${r.talent?' <span style="color:#ffcf7a">★</span>':''}${r.doubt?' <span style="color:#aaa">?</span>':''} <span style="opacity:.8">${r.state==='interested'?C6ICON[CULT.classes[r.cls].wants]:''}</span>`+`<div class="bar ${r.state==='member'?'t':''}"><i style="width:${Math.round(r.state==='member'?r.trust:r.join)}%"></i></div>`; }

// ---------- members at work, visible where they work (4.3 [DÉCIDÉ]). They walk there ; far from the camera they are simply there
function c6Work(rec){ const j=rec.job; if(!j||rec.arrestedUntil>=c6Day()) return null;
  if(j==='seller') return V3(LOWMKT.x+RS(-4,4),0,LOWMKT.z+RS(-4,4)); if(j==='recruiter') return V3(PLAZA.x+RS(-8,8),0,PLAZA.z+RS(-8,8));
  if(j==='guard'){ const p=caveAt(RS(-3,3),-5); return V3(p.x,0,p.z); } if(j==='thief') return C6NIGHT()?V3(RS(-40,30),0,RS(82,106)):null; return null; }
function c6SendToWork(v,rec){ const w=c6Work(rec); if(!w) return; v.home=w; v.tgt=null; if(dxz(v.pos,camera.position)>90&&!solidAt(w.x,w.z,.5)) v.pos.set(w.x,hAt(w.x,w.z),w.z); }
{ const _uf=updateFolk; updateFolk=function(v,dt,t){ if(v.dead) return; const r=c6Rec(v);
  if(r&&v.called){ if(GAME.t>v.called){ v.called=0; v.home=v.home0||v.home; } else if(dxz(v.pos,player.pos)>2.5){ v.home0=v.home0||v.home.clone(); v.home=player.pos.clone(); v.tgt=player.pos.clone(); v.idle=0; } }
  else if(r&&r.state==='member'&&(GAME.t%5<dt)){ v.home0=v.home0||v.home.clone(); const w=c6Work(r); if(w&&dxz(v.home,w)>14) c6SendToWork(v,r); else if(!w&&v.home!==v.home0&&!r.job) v.home=v.home0; }
  return _uf(v,dt,t); }; }
const C6NIGHT=()=>S.cult.hour>=22||S.cult.hour<4;

// ---------- the cult's clock (E6-3) : 1 game hour = 30 s (3.1). It only drives the jobs ; the sky keeps its own dusk and night
function c6Tick(dt){ if(GAME.state!=='play') return; c6Overhead();
  S.cult.hourT+=dt; while(S.cult.hourT>=CULT.clock.hour_s){ S.cult.hourT-=CULT.clock.hour_s; S.cult.hour++; if(S.cult.hour>=24){ S.cult.hour=0; S.cult.day++; c6OnDay(); } c6OnHour(S.cult.hour); }
  if(UI.cult==='menu'&&(C6M.drawT=(C6M.drawT||0)+dt)>1){ C6M.drawT=0; c6MenuDraw(); } }
function c6OnDay(){ const d=c6Day();
  for(const r of S.cult.cit){ if(r.doubt&&d-r.doubtDay>=CULT.trust.doubt_clear_days) r.doubt=false;
    if(r.arrestedUntil>=0&&r.arrestedUntil<d){ if(r.bailDue){ r.trust=Math.max(0,r.trust-CULT.trust.bail_unpaid_loss); r.bailDue=false; msg(`${r.name} is out of the cells. Nobody paid his bail.`,3); } r.arrestedUntil=-1; } } }
function c6OnHour(h){ const J=CULT.jobs;
  for(const r of c6Staff()){ if(r.arrestedUntil>=c6Day()) continue; const fast=r.trust>=100?1.25:1;
    if(r.job==='seller'&&h>=J.seller.day_from&&h<J.seller.day_to&&S.cult.stock.length&&Math.random()<fast){ const p=C6R(S.cult.stock), price=S.cult.prices[p.no]??pieceValue(p);
      const pool=S.cult.cit.filter(o=>o.district===r.district&&o.state!=='member'&&!o.banned), c=C6R(pool); if(!c) continue;
      const mult=CULT.selling.seller_penalty*(1+(r.stats.selling-20)/200);
      if(Math.random()<saleChance(c,p,price,c6Budget(c),mult)){ S.cult.stock.splice(S.cult.stock.indexOf(p),1); S.money+=price; c6Cash(); c.bought.push(p.no); c.spent+=price; c6Join(c,joinGain(c,p,0));
        msg(`${r.name} sold ${p.name} to ${c.name} : +${price} $`,2.8); } }
    if(r.job==='recruiter'&&(h===10||h===16)){ const pool=S.cult.cit.filter(o=>o.state==='unknown'&&!o.banned), c=C6R(pool); if(c){ c.state='interested'; c.mark=c6Day()+1; cultXP(CULT.xp.interested); msg(`${r.name} found someone : ${c.name} of ${c.street} is Interested.`,2.6); } }
    if(r.job==='thief'&&h===23){ const ok=Math.random()*100<J.thief.base+r.trust/J.thief.trust_div;
      if(ok){ const n=C6I(J.thief.loot[0],J.thief.loot[1]); S.money+=n; c6Cash(); msg(`${r.name} came back from the night : +${n} $`,2.6); }
      else { r.arrestedUntil=c6Day()+J.thief.arrest_days; r.bailDue=true; msg(`${r.name} was caught by the Guard. Bail : ${CULT.trust.bail} $ (P, Members, B).`,3.4); } } } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); c6Tick(dt); }; }

// ---------- the 40 banners (4.16) : one grey banner turns SDF at each 2.5 %, from the Low up to the castle. The last one waits for the finale
const C6BAN=[];
{ const grey=new THREE.MeshLambertMaterial({map:bannerTex(false).map,alphaTest:.5,side:THREE.DoubleSide}), sdf=new THREE.MeshLambertMaterial({map:bannerTex(true).map,alphaTest:.5,side:THREE.DoubleSide});
  const poleM=new THREE.MeshLambertMaterial({color:0x3a2e22}), poleG=new THREE.CylinderGeometry(.06,.08,4.6,6), flagG=new THREE.PlaneGeometry(.9,2.2);
  const spots=[]; const add=(n,x0,x1,z0,z1)=>{ const L=[]; for(let i=0;i<n;i++) L.push(freeSpot(x0,x1,z0,z1)); L.sort((a,b)=>b[1]-a[1]); spots.push(...L); };
  add(12,-45,45,78,108); add(12,-28,28,-8,64); add(11,-26,26,-118,-30);
  for(const [x,z] of spots){ const y=hAt(x,z), pole=new THREE.Mesh(poleG,poleM); pole.position.set(x,y+2.3,z); scene.add(pole);
    const f=new THREE.Mesh(flagG,grey); f.position.set(x+.47,y+3.4,z); f.rotation.y=RS(0,6.28); scene.add(f); C6BAN.push({m:f,grey,sdf}); }
  if(POLE_FLAG) C6BAN.push({m:POLE_FLAG,grey:POLE_FLAG.material,sdf:null,flag:true});
  for(const b of BANNERS) C6BAN.push({m:b,grey:b.material,sdf:null,castle:true}); }
function c6Banners(pct){ const n=Math.min(C6BAN.length-1,Math.floor(pct/CULT.town.banner_step_pct+1e-9)); if(n===S.cult.banners) return; S.cult.banners=n;
  C6BAN.forEach((b,i)=>{ const on=i<n; if(b.sdf){ b.m.material=on?b.sdf:b.grey; } else { b.m.material.map=bannerTex(on).map; b.m.material.needsUpdate=true; } }); }

// ---------- test hook : ?cult-test checks the formulas of 4.2, 4.5, 4.9 (PASS / FAIL in the console)
if(new URLSearchParams(location.search).has('cult-test')){ const T=(n,a,b)=>console.log((Math.abs(a-b)<.01?'PASS':'FAIL')+' cult '+n+' : '+a+' (want '+b+')');
  const mid=c6MakeCit(-1,'square'); mid.talent=false; const poor=c6MakeCit(-2,'low'), rich=c6MakeCit(-3,'high');
  const unc={kind:'piece',r:1,no:-1,name:'t'}, rare={kind:'piece',r:2,no:-2,name:'t',q:.8,logo:false}, com={kind:'piece',r:0,no:-3,name:'t'};
  T('value uncommon',pieceValue(unc),30); T('value rare q.8 no logo',pieceValue(rare),160);
  T('chance mid ratio 1',saleChance(mid,unc,30,999),.75); T('chance mid ratio .8',saleChance(mid,unc,24,999),1); T('chance mid ratio 1.6',saleChance(mid,unc,48,999),0); T('chance over budget',saleChance(mid,unc,30,20),0);
  T('chance poor ratio 1',saleChance(poor,unc,30,999),.6); T('chance rich ratio 1',saleChance(rich,unc,30,999),.8333);
  T('join common',joinGain(mid,com,0),4); }

// ---------- probe : ?probe&cult runs a short scripted session (sell to Tobin, a job, a day of selling, the % events)
if(new URLSearchParams(location.search).has('cultprobe')) setTimeout(()=>{ try{
  const P=(...a)=>console.log('CULTPROBE',...a);
  const pc=(r,n)=>{ const p=newPiece('tuque',['cotton'],r,n); p.id='probe'; S.pieces.push(p); return p; };
  const a=pc(1,'Probe Tuque'); openCard(C6TOBIN); P('card open',UI.cult,C6TOBIN.state); closeCult();
  C6CARD={rec:C6TOBIN,sel:0,budget:30}; c6Sell(C6TOBIN,a,20); while(UI.dlg) nextLine(); P('tobin',C6TOBIN.state,'money',S.money,'members',c6Members().length,'fol',$('fol').textContent);
  c6SetJob(C6TOBIN,'seller'); P('job',C6TOBIN.job,'staff',c6Staff().length);
  for(let i=0;i<4;i++){ const p=pc(1,'Stock '+i); S.cult.prices[p.no]=20; S.pieces.splice(S.pieces.indexOf(p),1); S.cult.stock.push(p); }
  const m0=S.money; for(let h=0;h<16;h++) c6OnHour(8+h); P('after a day of selling : stock',S.cult.stock.length,'money +',S.money-m0);
  c6AskMoney(C6TOBIN); P('ask at trust 0 -> trust',C6TOBIN.trust,'doubt',C6TOBIN.doubt,'state',C6TOBIN.state);
  for(let i=0;i<16;i++){ const r=S.cult.cit[1+i]; r.join=99; c6Join(r,5); } P('pct',townPct().toFixed(2),'flags',JSON.stringify(S.cult.flags),'banners',S.cult.banners);
  UI.cult='menu'; c6MenuDraw(); P('menu has %',$('c6menu').textContent.slice(0,80)); closeCult();
}catch(e){ console.log('CULTPROBE FAIL',e.stack); } },3000);

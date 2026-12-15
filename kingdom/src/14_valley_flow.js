// ===================== 14 VALLEY FLOW : the start of the game (design document 00.7, steps 1 and 2 ; the lines : 15.5)
// The machine from Gideon's stall, Mother Agathe's bins, Hobb Garrow and his Ember Coat, the journal (J), the members counter.
// The places are built elsewhere : the Low (04d_dunmere.js), your cave (04e_cave.js), the barrier and Hobb (04f_exit.js), Blackwood (04g).
// The numbers are in data/balance.json, block "valley". The opening scene is 15_start.js.
const VAL=()=>(DATA.balance&&DATA.balance.valley)||{};
const VPRICE=()=>(VAL().machine||{}).treadle_price??40;
const VBIN=()=>(VAL().bins||{}).rag||{price:3,odds:[.8,.18,.02],pool:[['cotton','twill','oldfur'],['flannel','corduroy','fleece'],['denim']]};
S.money=VAL().start_money??S.money;
const FLOW={knock:null,lastCur:null,goalsKey:'',goalsT:0,journal:false,shown:false};
const hasPiece=id=>S.pieces.some(p=>p.id===id);
const coatMade=()=>hasPiece('ember');
const hobbMission=()=>S.st.hobb>=1&&!S.st.gateOpen;

// ---------- Gideon Thrupp's Machine Stall (11.3 : the Treadle Machine, 40 $). It goes in your bag ; you set it up in your cave
function buyMachine(){ const G='Gideon Thrupp';
  if(S.st.machine!=='none'){ say(G,[pickS(['Pedal, wheel, needle. Older than me and it still runs. Mind your fingers.','She runs on oil and patience. Mostly patience.','Eh? You again. The machine treating you right?'])]); return; }
  const price=VPRICE(), pay=Math.min(price,S.money), short=pay<price;
  S.money-=pay; S.st.machine='bag'; renderMoney(); SFX.loot(); renderGoals();
  say(G,short?['A Treadle Machine. Forty.','<i>(You empty your pockets on the counter : '+pay+' $.)</i>','...Short. Take her anyway. You look like you need it more than I need '+(price-pay)+' dollars.','Pedal, wheel, needle. Older than me and it still runs. Mind your fingers.']
    :['A Treadle Machine. Forty.','<i>(You count forty dollars onto the counter.)</i>','Pedal, wheel, needle. Older than me and it still runs. Mind your fingers.'],
    ()=>{ toast(0,'Treadle Machine','In your bag. Set it up in your cave.'); renderGoals(); }); }
{ const n=DUNMERE.npcs.gideon, sp=DUNMERE.spots.treadle;
  if(n){ n.talk.label=()=>S.st.machine==='none'?`Buy a Treadle Machine · ${VPRICE()} $`:'Talk to Gideon Thrupp'; n.talk.act=buyMachine; }
  if(sp){ sp.label=()=>`Treadle Machine · ${VPRICE()} $`; sp.act=buyMachine; sp.when=()=>S.st.machine==='none'; } }

// ---------- Mother Agathe's bins (9.5 : the Rag Bin, 3 $ a dig, 80 / 18 / 2 Common / Uncommon / Rare)
// Two guards against a dead end : the first dig during Hobb's mission always gives Old Fur, and if you are broke she throws you one, once.
function digBin(){ const A='Mother Agathe', B=VBIN();
  if(!S.st.binSpins&&!FLOW.metAgathe){ FLOW.metAgathe=true; say(A,["BINS! Three a dig! Nobody cries at Agathe's!",'<i>(Three big wooden bins, full to the brim. Something smells of wet dog.)</i>'],digBin); return; }
  const needFur=hobbMission()&&!(S.mat.oldfur>0)&&!coatMade();
  if(S.money<B.price){
    if(needFur&&!S.st.agatheGift){ S.st.agatheGift=true; S.mat.oldfur=(S.mat.oldfur||0)+1; renderInv(); renderGoals();
      say(A,['No money? Hmph.','<i>(She pulls a stiff old fur from the bottom of a bin and throws it at your face.)</i>','Take it. It stinks anyway. Next time you pay.'],()=>{ const f=FABRICS.oldfur; toast(f.r,f.n,f.say); SFX.loot(); }); return; }
    say(A,[`${B.price} a dig. No money, no dig.`]); return; }
  S.money-=B.price; S.st.binSpins=(S.st.binSpins||0)+1; renderMoney();
  let k;
  if(needFur&&!S.st.firstFurOk){ k='oldfur'; S.st.firstFurOk=true; }
  else { const o=B.odds, r=Math.random(), tier=r<o[0]?0:r<o[0]+o[1]?1:2; k=pickS(B.pool[tier]); }
  if(!FABRICS[k]) k='cotton';
  S.mat[k]=(S.mat[k]||0)+1; const f=FABRICS[k]; SFX.blip(); setTimeout(()=>{ toast(f.r,f.n,f.say||'From the bottom of the bin. Still yours now.'); f.r>=2?SFX.mythic():SFX.loot(); },250);
  msg(`<i>(You dig through the bin. ${B.price} $.)</i>`,1.6); renderInv(); renderGoals(); }
{ const n=DUNMERE.npcs.agathe;
  if(n){ n.talk.label=()=>`Dig in Agathe's bins · ${VBIN().price} $`; n.talk.act=digBin; n.talk.r=2.6; } }

// ---------- Hobb Garrow at the barrier (8.2, 15.5). The Ember Coat : 3 Ember Crystals sewn into Old Fur (the recipe : 01e_map.js)
function hobbName(){ return S.st.hobb>=1?'Hobb Garrow':'The guard'; }
function talkHobb(){ const st=S.st, coat=S.pieces.find(p=>p.id==='ember'&&!p.given);
  if(st.gateOpen){ const first=!FLOW.hobbThanks; FLOW.hobbThanks=true;
    say('Hobb Garrow',first?['Still warm.','The King has his tailors, but they sew for the pretty ones. You sew for the ones who freeze.']:[pickS(['Still warm.','Mind the dogs out there. They do not mind you.','If anybody asks, you jumped the fence.'])]); return; }
  if(coat){ giveCoat(coat); return; }
  if(st.hobb<1){
    say('The guard',['Halt. King\'s orders : nobody from Dunmere goes past the barrier. Nobody.','<i>(his teeth chatter)</i> ...Three weeks it\'s been raining inside my armour.','I know you. You\'re the one who sews rags.','...Listen. Make me a piece. Something warm. Really warm. And maybe I\'ll look the other way.',
      'Down in the caves there are red crystals that keep the heat, like embers. Sew them into fur.','I\'m out here all day. In the rain. All. Day.'],
      ()=>{ st.hobb=1; st.patterns.ember=true; toast(0,'Ember Coat pattern','Wet paper, drawn in charcoal.'); SFX.good(); renderGoals(); }); return; }
  const need=VAL().hobb||{ember:3,oldfur:1}, hint=[];
  if((S.mat.ember||0)<need.ember) hint.push('Red crystals. Down in the caves. Like embers.');
  if((S.mat.oldfur||0)<need.oldfur) hint.push('And fur. Old Agathe in the Low sells anything that ever had a smell.');
  say('Hobb Garrow',['No coat, no crossing. And hurry up, my moustache is freezing.',...hint.slice(0,1)]); }
function giveCoat(coat){ const H=HOBB, a=H.home, p=H.pos, look=V3(p.x,p.y+.5,p.z);
  document.body.classList.add('cine'); cine(V3(p.x+Math.sin(a)*3.6+Math.cos(a)*1.4,p.y+.9,p.z+Math.cos(a)*3.6-Math.sin(a)*1.4),look,1.4);
  say('',['<i>(You hold out the Ember Coat. The crystals glow in the rain.)</i>'],()=>{ coat.given=true; hobbWarm(); SFX.sew(); burst(look.clone().add(V3(0,.4,0)),0xff6a2a,70,4,1.2);
    say('Hobb Garrow',['...Oh. Oh, that\'s warm.','<i>(He closes his eyes.)</i>','...Fine. Go. And if anybody asks, you jumped the fence.'],()=>{ S.st.hobb=2; S.st.gateOpen=true; FLOW.hobbThanks=true;
      cine(V3(BARRIER.x+Math.sin(a)*9,p.y+3.2,BARRIER.z+Math.cos(a)*9),V3(BARRIER.x,p.y+1,BARRIER.z),2.4);
      setTimeout(()=>{ endCine(); toast(1,'The barrier is open','The old road goes on to Blackwood.'); SFX.fanfare(); renderGoals(); },2600); }); }); }
if(HOBB&&HOBB.talk){ HOBB.talk.label=()=>{ if(S.st.gateOpen) return 'Talk to Hobb Garrow'; if(S.pieces.some(p=>p.id==='ember'&&!p.given)) return 'Give the Ember Coat to Hobb Garrow'; return S.st.hobb>=1?'Talk to Hobb Garrow':'Talk to the guard'; };
  HOBB.talk.act=talkHobb; }
// hit him and he puts you down with one swing of his sword's shaft : no damage, about a second on the ground, two metres back (exit.md)
function hobbKnock(){ if(FLOW.knock||!HOBB) return; const u=HOBB.g.userData; u.swingT=u.swingD=.42;
  const dx=player.pos.x-HOBB.pos.x, dz=player.pos.z-HOBB.pos.z, l=Math.hypot(dx,dz)||1;
  FLOW.knock={t:0,nx:dx/l,nz:dz/l,pushed:0}; addEffect('stun',{s:1.2}); humDie(player.g); player.vx=player.vz=0;   // (the punch in progress just ends : stun stops the next one)
  SFX.punch(); SFX.hurt(); SHAKE=Math.max(SHAKE,1.3); HITSTOP=4*STEP; }
function knockTick(dt){ const K=FLOW.knock; if(!K) return; K.t+=dt;
  if(K.pushed<2.2){ const s=Math.min(2.2-K.pushed,dt*9); moveHero(K.nx*s,K.nz*s); K.pushed+=s; }
  if(K.t>=1.2&&!K.up){ K.up=true; humRevive(player.g); }
  if(K.t>=1.35){ FLOW.knock=null; if(GAME.state==='play') say(hobbName(),S.st.gateOpen?['Easy. Still warm, but not that warm.']:['No coat, no crossing. And no funny business either.']); } }
{ const _strike=strike; strike=function(sw){ const r=_strike(sw);
  if(sw&&!sw.hobb&&HOBB&&GAME.state==='play'&&!player.dead){ const dx=HOBB.pos.x-player.pos.x, dz=HOBB.pos.z-player.pos.z, d=Math.hypot(dx,dz);
    if(d<1.9&&(dx*Math.sin(player.h)+dz*Math.cos(player.h))/(d||1)>.3){ sw.hobb=true; hobbKnock(); } }
  return r; }; }

// ---------- the other people of the Low say a little more now that you live here
{ const L=(id,lines)=>{ const n=DUNMERE.npcs[id]; if(n) n.talk.act=()=>say(n.name,[pickS(lines)]); };
  L('vendor',["Carrots don't sell themselves. Neither do rags.","Still alive? The dogs must not like the taste of you.","Up the hill, the cave by the falls. I'd sooner sleep in a bin."]);
  L('tobin',['Grey wool my whole life. How much?','Grey wool. Grey wool. You ever wear grey wool for thirty years?']); }

// ---------- the journal (J) : what you are doing now, what you did. No marker on the map (00.11)
// Step 1 first (00.7) ; the demo's goals (Blackwood, Old Moss, the members, the dwarves) come once the barrier is open.
{ const _base=QUEST.list.bind(QUEST);
  QUEST.list=function(){ const st=S.st, need=VAL().hobb||{ember:3,oldfur:1}, coat=coatMade(), L=[];
    const add=(id,t,s,done,soft)=>L.push({id,t,s,done:!!done,soft:!!soft});
    add('m1','Fetch your sewing machine',`Gideon Thrupp's Machine Stall, in the Low market. A Treadle Machine costs ${VPRICE()} $.`,st.machine!=='none');
    add('m2','Set the machine up in your cave','The flat rock with the chalk outline, at the back of your cave.',st.machine==='placed');
    if(st.machine==='placed') add('m3',"Optional · Dig in Mother Agathe's bins",`Behind the Hoard House, in the Low. ${VBIN().price} $ a dig. Fabric to sew with.`,st.binSpins>0,true);
    add('m4','Find a way out of the valley','The old road leaves the High Street and climbs to Blackwood. Somebody guards it.',st.hobb>=1);
    if(st.hobb>=1){
      add('m5',`Ember Crystals (${coat?need.ember:Math.min(need.ember,S.mat.ember||0)}/${need.ember})`,'Red light in the rock : the low room at the back of your cave. Strike them loose.',coat||(S.mat.ember||0)>=need.ember);
      add('m6','Old Fur',`Mother Agathe's bins, in the Low. ${VBIN().price} $ a dig.`,coat||(S.mat.oldfur||0)>=need.oldfur);
      add('m7','Sew the Ember Coat','At your machine.',coat);
      add('m8','Give the Ember Coat to Hobb Garrow','The barrier on the old road. He is freezing.',st.gateOpen); }
    if(st.gateOpen){ for(const g of _base()){ if((g.id==='recruit'||g.id==='banner')&&!st.cultOpen) continue; g.soft=g.id==='rider'||g.id.startsWith('dw'); L.push(g); } }
    if(st.thornFound||st.thornhollowFound) add('thorn','Thornhollow Cottage',`Somebody owns this land. The Land Office on the High Street (${(VAL().thornhollow_price??1200).toLocaleString('en').replace(',',' ')} $).`,false,true);
    if(st.bramNote) add('bram',"Bram Ashfell went to the goblin camp","His last page : \"If I don't come back, it's the camp.\"",false,true);
    // the current goal : the demo's own pick once it is your turn, otherwise the first one not done
    let cur=L.find(g=>g.cur&&!g.done&&!g.soft)||L.find(g=>!g.done&&!g.soft)||L.find(g=>!g.done); L.forEach(g=>g.cur=g===cur);
    // no spoilers : what you did, what you do now, and the side things you already know about
    return L.filter(g=>g.done||g.cur||g.soft); }; }
{ const _rg=renderGoals; renderGoals=function(){ _rg(); const c=QUEST.cur();
  if(c&&c.id!==FLOW.lastCur&&GAME.state==='play'){ if(FLOW.lastCur!==null) msg(`<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">NEW GOAL</small><br>${c.t}`,3.2); }
  if(GAME.state==='play') FLOW.lastCur=c?c.id:''; }; }
function setJournal(on){ FLOW.journal=on; $('goals').classList.toggle('shut',!on); }
{ const st=document.createElement('style'); st.textContent=
    '#goals.shut{width:auto;padding:7px 12px}#goals.shut h3{margin:0}#goals.shut #glist{display:none}#goals h3 kbd{font:600 10px Spectral,serif;letter-spacing:0;opacity:.7;margin-left:8px}'+
    // the cinema bars : 2.35:1 (section 15)
    'body.cine #bars:before,body.cine #bars:after{height:max(0px,calc((100vh - 100vw / 2.35) / 2))}'+
    'body.cine #dlg{z-index:16;left:50%;bottom:calc(max(0px,(100vh - 100vw / 2.35) / 2) + 14px)}';   // (the dialogue box stays above the bars)
  document.head.appendChild(st);
  const g=$('goals'); if(g){ g.querySelector('h3').innerHTML='JOURNAL<kbd>J</kbd>'; setJournal(false); }
  const f=$('fol'); if(f) f.style.display='none'; }

// ---------- keys : J opens the journal, 7 to 9 sew the recipes past the sixth (the Ember Coat is the 7th)
{ const _ok=onKey; onKey=function(code,e){
  if(GAME.state==='intro'){ if(UI.dlg&&(code==='KeyE'||code==='Space'||code==='Enter')) nextLine(); return; }   // the opening scene (15_start.js)
  if(code==='KeyJ'&&GAME.state==='play'&&!UI.dlg){ setJournal(!FLOW.journal); SFX.blip(); return; }
  if(UI.sewOpen&&GAME.state==='play'&&/^Digit[789]$/.test(code)){ sew(+code.slice(5)-1); return; }
  return _ok(code,e); }; }

// ---------- every frame : Hobb's knock-down, the cult counter once Old Moss joins, the journal kept fresh
function flowTick(dt){ if(GAME.state!=='play') return; knockTick(dt);
  if(S.mossJoined&&!S.st.cultOpen){ S.st.cultOpen=true; const f=$('fol'); if(f) f.style.display=''; renderLife(); }
  if((FLOW.goalsT-=dt)<=0){ FLOW.goalsT=.5; const L=QUEST.list(), key=L.map(g=>g.id+(g.done?1:0)+(g.cur?'*':'')+g.t).join('|'); if(key!==FLOW.goalsKey){ FLOW.goalsKey=key; renderGoals(); } } }
{ const _ul=updateLights; updateLights=function(dt,focus){ _ul(dt,focus); flowTick(dt); }; }

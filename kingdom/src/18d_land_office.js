// ===================== 18d THE LAND OFFICE (5.8, 6.2, 6.3, 6.4) : every purchase goes through Master Quill, at his counter on the High Street.
// Choosing a lot opens a map : where it is, what is next to it, its name, its price, what it gives, and "Mark it on my map" to go and look first.
// The counter and Quill himself are 04d_dunmere.js ; scene 4 (the signature) starts here and ends when you walk into the cottage (18b).
const QUILL='Master Quill';
const LO={view:null};
const LANDMARKS=[{n:'The Low market',x:LOWMKT.x,z:LOWMKT.z},{n:'The Hoard House',x:HOARD.x,z:HOARD.z},{n:'The quay',x:-30,z:128},{n:'Market Square',x:PLAZA.x,z:PLAZA.z},
  {n:'The castle',x:CASTLE.x,z:CASTLE.z},{n:'The Land Office',x:LANDOFFICE.x,z:LANDOFFICE.z},{n:"The Woodcutter's Hut",x:WOODHUT.x,z:WOODHUT.z},{n:'The goblin camp',x:GCAMP.x,z:GCAMP.z},
  {n:'Old Moss',x:GLADE.x,z:GLADE.z},{n:'The black brook',x:120,z:-640},{n:'The barrier',x:BARRIER.x,z:BARRIER.z}];
// a lot : a cabin (CABINS, BLDK) or a town lot (TOWNK, 18g)
const LO_SECTIONS=[];   // more lists for Quill's menu (18g adds the town lots) : functions returning html rows
function cabinWorld(id){ const c=CABINS[id]; if(c&&c.pos) return c.pos; const L=typeof TOWNK!=='undefined'&&TOWNK[id]; return L?L.pos:null; }
function lotInfo(id){ return BLDK[id]||(typeof TOWNK!=='undefined'&&TOWNK[id])||{name:id,color:'#ffcf7a'}; }
const cabinStatus=id=>{ if(bldOwned(id)) return 'Yours'; const why=bldCanBuy(id); return why||'For sale'; };
// ---------- the maps : a piece of the world map around a lot we have, or the kingdom (section 6.4's island coordinates) for the far ones
function loDrawLot(cv,id){ const g=cv.getContext('2d'), W=cv.width, H=cv.height, p=cabinWorld(id), c=lotInfo(id); g.fillStyle='#07050c'; g.fillRect(0,0,W,H);
  if(p){ const span=id==='vaults'||!BLDK[id]?150:260, k=W/span, M=mapBase, sc=M.S2; if(MAPSTATE.dirty) M.paint();
    const [px,py]=M.P(p.x,p.z); g.imageSmoothingEnabled=false; g.drawImage(M.c,px-span/2*sc,py-span*H/W/2*sc,span*sc,span*H/W*sc,0,0,W,H);
    const at=(x,z)=>[W/2+(x-p.x)*k,H/2+(z-p.z)*k];
    // the other cabins nearby, bought or not, and the landmarks
    g.font='600 11px Spectral,serif'; g.textAlign='left';
    for(const L of LANDMARKS){ const [x,y]=at(L.x,L.z); if(x<8||y<8||x>W-8||y>H-8||Math.hypot(L.x-p.x,L.z-p.z)<4) continue; g.fillStyle='rgba(239,233,223,.85)'; g.beginPath(); g.arc(x,y,2.5,0,7); g.fill(); g.fillStyle='rgba(239,233,223,.8)'; g.fillText(L.n,x+5,y+4); }
    for(const o of Object.values(CABINS)){ if(o.id===id||!o.pos) continue; const [x,y]=at(o.pos.x,o.pos.z); if(x<0||y<0||x>W||y>H) continue; g.fillStyle=bldOwned(o.id)?o.def.color:'#555'; g.beginPath(); g.arc(x,y,4,0,7); g.fill(); }
    // the compass of the minimap : north is world -x
    g.fillStyle='#ffcf7a'; g.font='900 14px Cinzel,serif'; g.fillText('N',12,H/2+5); g.fillStyle='rgba(255,207,122,.6)'; g.fillRect(26,H/2-1,14,2);
    loPin(g,W/2,H/2,c.color); g.fillStyle='#efe9df'; g.font='700 13px Cinzel,serif'; g.textAlign='center'; g.fillText(c.name,W/2,H/2-22); }
  else loDrawKingdom(cv,id); }
function loDrawKingdom(cv,id){ const g=cv.getContext('2d'), W=cv.width, H=cv.height, m=14, k=Math.min((W-2*m)/6000,(H-2*m)/4500);
  g.fillStyle='#07050c'; g.fillRect(0,0,W,H); const ox=(W-6000*k)/2, oy=(H-4500*k)/2, at=(x,y)=>[ox+x*k,oy+(4500-y)*k];
  g.fillStyle='#141020'; g.strokeStyle='rgba(216,180,106,.4)'; g.beginPath(); g.ellipse(W/2,H/2,6000*k/2,4500*k/2,0,0,7); g.fill(); g.stroke();
  g.font='600 10px Spectral,serif'; g.textAlign='center';
  for(const c of BLD.cabins){ const [x,y]=at(...c.doc_xy), own=bldOwned(c.id); g.fillStyle=own?c.color:'#2a2638'; g.beginPath(); g.arc(x,y,own?5:4,0,7); g.fill();
    if(own){ g.strokeStyle=c.color; g.globalAlpha=.4; g.beginPath(); g.arc(x,y,9,0,7); g.stroke(); g.globalAlpha=1; }
    g.fillStyle=own?'#efe9df':'rgba(239,233,223,.45)'; g.fillText(c.biome,x,y+15); }
  if(id){ const c=BLDK[id], [x,y]=at(...c.doc_xy); loPin(g,x,y,c.color); g.fillStyle='#efe9df'; g.font='700 12px Cinzel,serif'; g.fillText(c.name,x,y-22); } }
function loPin(g,x,y,col){ g.fillStyle=col; g.strokeStyle='#07050c'; g.lineWidth=2; g.beginPath(); g.moveTo(x,y); g.lineTo(x-7,y-13); g.arc(x,y-15,7,Math.PI*.8,Math.PI*.2); g.closePath(); g.fill(); g.stroke(); }
// ---------- the menu
function loMain(){ return ()=>{ const own=bldOwned('thornhollow'); let rows='';
  for(const c of BLD.cabins){ const st=cabinStatus(c.id), mine=st==='Yours';
    rows+=bRow(`<span class="dot" style="display:inline-block;background:${mine?c.color:'#3a3448'};margin-right:8px"></span>${c.name} <span style="opacity:.6">· ${c.biome}</span>`,mine?'Yours. '+c.perk:st==='For sale'?c.perk:st,mine?'':bldCost(c.price,c.mats||{}),()=>{ LO.view=c.id; bldOpen(loLot(c.id)); },mine?'on':''); }
  let adds='';
  if(own) for(const a of BLD.additions){ const has=!!S.st.adds[a.id]; adds+=bRow(a.name,has?'Built. '+a.gives:a.gives,has?'BUILT':bldCost(a.price,a.mats),has?null:()=>bldOpen(loAdd(a.id))); }
  return {title:'THE LAND OFFICE',sub:'"Land, lots, roofs. Everything has a page in my books." Registers up to the ceiling, one green lamp, the bell on the counter.',
    body:`<h3>THE CABINS · ONE PER BIOME</h3>${rows}${own?`<h3>THORNHOLLOW COTTAGE · ADDITIONS</h3>${adds}`:''}${LO_SECTIONS.map(f=>f()).join('')}`}; }; }
function loLot(id){ return ()=>{ const c=BLDK[id], st=cabinStatus(id), mine=st==='Yours', lack=bldLack(c.price,c.mats||{}), can=!mine&&st==='For sale'&&!lack.length, placed=!!cabinWorld(id);
  let rows='';
  if(!mine) rows+=bRow(`Buy ${c.name}`,st!=='For sale'?st:lack.length?'Missing : '+lack.join(', '):'Master Quill signs, the place is yours.',bldCost(c.price,c.mats||{}),can?()=>loBuy(id):null);
  if(placed) rows+=bRow(S.st.marked===id?'Remove the mark from my map':'Mark it on my map',S.st.marked===id?'':'A gold pin on your map, to go and look before you pay.','',()=>{ S.st.marked=S.st.marked===id?null:id; msg(S.st.marked?`<b>${c.name}</b><br>Marked on your map.`:'Mark removed.',2); });
  rows+=bRow('Back','','',()=>bldOpen(loMain()));
  return {title:c.name.toUpperCase(),sub:`${c.biome}. ${c.perk}`,body:`<canvas id="lomap" width="760" height="300"></canvas><h3>${mine?'YOURS':st==='For sale'?'FOR SALE · '+bldCost(c.price,c.mats||{}):'NOT FOR SALE TO YOU · '+bldCost(c.price,c.mats||{})}</h3>${c.guardian?`<div class="empty">Master Quill sells it once you have been there and beaten ${c.guardian}.</div>`:''}${rows}`,
    after:()=>{ const cv=$('lomap'); if(cv) loDrawLot(cv,id); }}; }; }
function loAdd(id){ return ()=>{ const a=BLD.additions.find(x=>x.id===id), lack=bldLack(a.price,a.mats); let rows='';
  rows+=bRow(`Build the ${a.name}`,lack.length?'Missing : '+lack.join(', '):'Paid now, standing next to your cottage when you get back.',bldCost(a.price,a.mats),lack.length?null:()=>loBuild(id));
  rows+=bRow('Back','','',()=>bldOpen(loMain()));
  return {title:a.name.toUpperCase(),sub:a.gives+' Money, and materials from the biomes (from your bag, then from the shared chest).',body:rows}; }; }
// ---------- buying (scene 4 the first time)
function loBuy(id){ const c=BLDK[id]; if(bldCanBuy(id)||!bldPay(c.price,c.mats||{})) return; bldClose(); S.st.owned[id]=true; renderGoals();
  const lines=id==='thornhollow'?['<i>(You count the money out onto the counter. Small dirty bills. A lot of them.)</i>','<i>(Master Quill looks at the pile over his half-moon glasses. Then he laughs.)</i>',
      'Thornhollow. The hole at the back of Blackwood. Nobody has asked for that page in forty years.','<i>(He dips his quill and signs.)</i>','There. A roof, four walls, and the forest trying to eat both. Mind the plate in the floor.']
    :[`<i>(You count out ${c.price.toLocaleString('en')} $.)</i>`,pickS(['Another roof. You collect them like other people collect debts.','Signed. Try not to let anything nest in it.','It is yours. The page is yours. The problems are yours.']),'<i>(He signs.)</i>'];
  say(QUILL,lines,()=>{ SFX.fanfare(); toast(3,`${c.name} is yours`,id==='thornhollow'?'Go home : the cottage at the back of Blackwood.':c.perk); renderGoals(); }); }
function loBuild(id){ const a=BLD.additions.find(x=>x.id===id); if(!bldPay(a.price,a.mats)) return; bldClose(); S.st.adds[id]=1; SFX.forge(); renderGoals();
  say(QUILL,[pickS(['Builders. Expensive, slow, and they eat. It will be standing when you get back.','I will send the men. They do not like the forest. They like your money.','Signed. Another room you will fill with rags.']),'<i>(He signs.)</i>'],()=>toast(2,`The ${a.name}`,'Built next to Thornhollow Cottage.')); }
// ---------- Master Quill's counter
function talkQuill(){ if(!S.st.quillMet){ S.st.quillMet=true;
    say(QUILL,['<i>(A thin, dry man behind a huge leather register. Half-moon glasses, grey whiskers, a quill behind his ear.)</i>','Land, lots, roofs. Everything in Dunmere has a page in my books.','<i>(He looks at your rags.)</i> ...Yours is still blank. Ha.','Well. Money is money. What do you want?'],()=>bldOpen(loMain())); return; }
  bldOpen(loMain()); }
{ const n=DUNMERE.npcs&&DUNMERE.npcs.quill; if(n&&n.talk){ n.talk.label=()=>'Talk to Master Quill · the Land Office'; n.talk.act=talkQuill; } }
// ---------- the mark on your map (5.8 : "Marquer sur ma carte")
{ const _dm=drawMinimap; drawMinimap=function(focus,yaw){ _dm(focus,yaw); const id=S.st.marked, p=id&&cabinWorld(id); if(!p) return;
  const cv=$('minimap'), g=cv.getContext('2d'), W=cv.width, k=(W/2)/MAPR, th=yaw+Math.PI, dx=p.x-focus.x, dz=p.z-focus.z;
  let x=(dx*Math.cos(th)-dz*Math.sin(th))*k, y=(dx*Math.sin(th)+dz*Math.cos(th))*k; const r=Math.hypot(x,y), R=W/2-14; if(r>R){ x*=R/r; y*=R/r; }
  loPin(g,W/2+x,W/2+y,'#ffcf7a'); if(dxz(focus,p)<14){ S.st.marked=null; msg(`<b>${lotInfo(id).name}</b>`,2); } }; }
// ---------- the journal (J)
{ const _ql=QUEST.list; QUEST.list=function(){ const L=_ql.call(QUEST), st=S.st, t=L.find(g=>g.id==='thorn'); if(!t) return L;
    if(!bldOwned('thornhollow')){ t.s=`Somebody owns this land. Master Quill's Land Office, on the High Street : ${BLD.thornhollow_price.toLocaleString('en').replace(/,/g,' ')} $ (you have ${S.money} $).`; return L; }
    if(st.thornLit){ t.t='Thornhollow Cottage is yours'; t.done=true; t.cur=false; return L; }
    t.t='Go home to Thornhollow Cottage'; t.s='The cottage at the back of Blackwood is yours. Walk in.'; t.soft=false;
    if(!L.some(g=>g.cur&&!g.done&&!g.soft&&g!==t)){ L.forEach(g=>g.cur=false); t.cur=true; } return L; }; }

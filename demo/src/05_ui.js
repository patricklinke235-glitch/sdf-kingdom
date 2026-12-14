// ===================== 05 UI : menus, dialog, reel, sewing, toasts, minimap, tag
const UI={menu:null,dlg:null,reel:null,sew:null,card:null,t0:0};
const uiOpen=()=>!!(UI.menu||UI.dlg||UI.reel||UI.sew||UI.card);

// ---------- toasts / prompt / hint
function toast(html,cls='',ms=4500){ const d=document.createElement('div'); d.className='toast '+cls; d.innerHTML=html; $('toasts').appendChild(d); while($('toasts').children.length>4) $('toasts').firstChild.remove(); setTimeout(()=>{ d.classList.add('out'); setTimeout(()=>d.remove(),500); },ms); }
let _prompt='';
function setPrompt(h){ if(h===_prompt) return; _prompt=h; $('prompt').innerHTML=h; $('prompt').classList.toggle('on',!!h); }
let hintT=0;
function hint(h,ms=7000){ $('hint').innerHTML=h; $('hint').classList.add('on'); hintT=ms/1000; }
let moneyFlashT=0, lastMoneyDelta=0;
function flashMoney(n){ moneyFlashT=.6; lastMoneyDelta=n; const d=document.createElement('div'); d.className='mdelta '+(n>=0?'up':'down'); d.textContent=(n>=0?'+':'-')+money(Math.abs(n)); $('hud').appendChild(d); setTimeout(()=>d.remove(),1200); }

// ---------- generic menu
function openMenu(spec){ UI.menu=spec; spec.sel=spec.sel||0; UI.t0=performance.now(); $('menu').classList.add('on'); renderMenu(); }
function closeMenu(){ const s=UI.menu; UI.menu=null; $('menu').classList.remove('on'); if(s&&s.onClose) s.onClose(); }
function renderMenu(){
  const s=UI.menu; if(!s) return; const v=s.build(s); s.items=v.items||[];
  s.sel=clamp(s.sel,0,Math.max(0,s.items.length-1));
  const P=$('menu');
  P.querySelector('.mtabs').innerHTML=s.tabs?s.tabs.map((t,i)=>`<span data-t="${i}" class="${i===s.tab?'on':''}">${t}</span>`).join(''):'';
  P.querySelector('h2').innerHTML=v.title||'';
  P.querySelector('.mtext').innerHTML=v.text||'';
  P.querySelector('.mitems').innerHTML=s.items.map((it,i)=>`<div class="mi ${i===s.sel?'sel':''} ${it.disabled?'dis':''} ${it.cls||''}" data-i="${i}">
     <div class="ml">${it.left?'<b class="arr">◀</b>':''}${it.label}${it.left?'<b class="arr">▶</b>':''}${it.sub?`<small>${it.sub}</small>`:''}</div>${it.right!=null?`<div class="mr">${it.right}</div>`:''}</div>`).join('')||'<div class="empty">Nothing here.</div>';
  P.querySelector('.mfoot').innerHTML=v.foot??`<kbd>↑↓</kbd> choose  <kbd>E</kbd> select  ${s.tabs?'<kbd>◀ ▶</kbd> tabs  ':''}<kbd>ESC</kbd> ${s.backLabel||'close'}`;
  const sel=P.querySelector('.mi.sel'); if(sel) sel.scrollIntoView({block:'nearest'});
}
function menuAct(i){ const s=UI.menu; const it=s.items[i]; if(!it) return; s.sel=i; if(it.disabled){ SFX.bad(); if(it.why) toast(it.why,'bad',2500); renderMenu(); return; } SFX.blip(); it.act&&it.act(); if(UI.menu===s) renderMenu(); }
function menuKey(code){
  const s=UI.menu; if(performance.now()-UI.t0<120) return;
  const it=s.items[s.sel];
  if(code==='ArrowUp'||code==='KeyW'){ s.sel=(s.sel-1+s.items.length)%Math.max(1,s.items.length); SFX.tick(); renderMenu(); }
  else if(code==='ArrowDown'||code==='KeyS'){ s.sel=(s.sel+1)%Math.max(1,s.items.length); SFX.tick(); renderMenu(); }
  else if(code==='ArrowLeft'||code==='KeyA'){ if(it&&it.left){ it.left(); SFX.tick(); renderMenu(); } else if(s.tabs){ s.tab=(s.tab-1+s.tabs.length)%s.tabs.length; s.sel=0; SFX.tick(); renderMenu(); } }
  else if(code==='ArrowRight'||code==='KeyD'){ if(it&&it.left){ it.rightAct(); SFX.tick(); renderMenu(); } else if(s.tabs){ s.tab=(s.tab+1)%s.tabs.length; s.sel=0; SFX.tick(); renderMenu(); } }
  else if(code==='Enter'||code==='Space'||code==='KeyE'){ menuAct(s.sel); }
  else if(code.startsWith('Digit')){ const n=+code.slice(5)-1; if(n>=0&&n<s.items.length) menuAct(n); }
  else if(code==='Escape'||code==='Backspace'||(code==='Tab'&&s.phone)){ if(s.back){ SFX.tick(); s.back(); } else closeMenu(); }
}
$('menu').addEventListener('click',e=>{ const t=e.target.closest('[data-t]'); if(t&&UI.menu){ UI.menu.tab=+t.dataset.t; UI.menu.sel=0; renderMenu(); return; }
  const m=e.target.closest('.mi'); if(m&&UI.menu){ const it=UI.menu.items[+m.dataset.i]; const arr=e.target.closest('.arr'); if(arr&&it&&it.left){ (arr.textContent==='◀'?it.left:it.rightAct)(); renderMenu(); return; } menuAct(+m.dataset.i); } });
$('menu').addEventListener('mousemove',e=>{ const m=e.target.closest('.mi'); if(m&&UI.menu&&UI.menu.sel!==+m.dataset.i){ UI.menu.sel=+m.dataset.i; renderMenu(); } });

// ---------- dialog
function say(name,text,choices=null){
  return new Promise(res=>{
    UI.dlg={res,choices,sel:0}; UI.t0=performance.now();
    $('dialog').querySelector('.dname').textContent=name; $('dialog').querySelector('.dtext').innerHTML=text;
    renderDlg(); $('dialog').classList.add('on');
  });
}
function renderDlg(){ const d=UI.dlg; $('dialog').querySelector('.dchoices').innerHTML=d.choices?d.choices.map((c,i)=>`<div class="dc ${i===d.sel?'sel':''}" data-i="${i}"><kbd>${i+1}</kbd> ${c}</div>`).join(''):'<div class="dnext"><kbd>E</kbd> continue</div>'; }
function closeDlg(i){ const d=UI.dlg; if(!d) return; UI.dlg=null; $('dialog').classList.remove('on'); d.res(i); }
function dlgKey(code){
  const d=UI.dlg; if(performance.now()-UI.t0<250) return;
  if(d.choices){
    if(code==='ArrowUp'||code==='KeyW'){ d.sel=(d.sel-1+d.choices.length)%d.choices.length; renderDlg(); SFX.tick(); }
    else if(code==='ArrowDown'||code==='KeyS'){ d.sel=(d.sel+1)%d.choices.length; renderDlg(); SFX.tick(); }
    else if(code==='Enter'||code==='Space'||code==='KeyE'){ SFX.blip(); closeDlg(d.sel); }
    else if(code.startsWith('Digit')){ const n=+code.slice(5)-1; if(n>=0&&n<d.choices.length){ SFX.blip(); closeDlg(n);} }
    else if(code==='Escape'){ closeDlg(d.choices.length-1); }
  } else if(['Enter','Space','KeyE','Escape'].includes(code)){ SFX.blip(); closeDlg(0); }
}
$('dialog').addEventListener('click',e=>{ const c=e.target.closest('.dc'); if(c) closeDlg(+c.dataset.i); else if(UI.dlg&&!UI.dlg.choices) closeDlg(0); });

// ---------- cinematic card
function card(big,small='',ms=2600){ return new Promise(res=>{ UI.card={res}; UI.t0=performance.now(); $('card').querySelector('.ck').innerHTML=big; $('card').querySelector('.ct').innerHTML=small; $('card').classList.add('on'); UI.card.timer=setTimeout(()=>closeCard(),ms); }); }
function closeCard(){ const c=UI.card; if(!c) return; clearTimeout(c.timer); UI.card=null; $('card').classList.remove('on'); setTimeout(c.res,250); }
function fade(on){ return new Promise(r=>{ $('fade').classList.toggle('on',on); setTimeout(r,380); }); }

// ---------- thrift reel (casino)
function reel(title,r,fab){
  return new Promise(res=>{
    UI.reel={res,done:false}; UI.t0=performance.now();
    const R=$('reel'); R.querySelector('.rtitle').innerHTML=title; R.querySelector('.rresult').innerHTML='';
    const strip=R.querySelector('.rstrip'); const N=34, WIN=30; const fabs=unlockedFabrics(S.lvl);
    let html=''; for(let i=0;i<N;i++){ let rr=i===WIN?r:rollRarity([40,30,16,9,4,1.2]); let ff=i===WIN?fab:pick(fabs); html+=`<div class="rc" style="--rc:${rcol(rr)}"><i style="background:${fabHex(ff)}"></i><b>${RARITY[rr].n}</b><small>${FABRICS[ff].n}</small></div>`; }
    strip.innerHTML=html; strip.style.transition='none'; strip.style.transform='translateX(0)';
    R.classList.add('on');
    const cw=112, off=R.querySelector('.rwin').clientWidth/2-cw/2-WIN*cw+R.querySelector('.rwin').clientWidth*0;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{ strip.style.transition='transform 2.7s cubic-bezier(.12,.75,.18,1)'; strip.style.transform=`translateX(${off+RS(-30,30)*0}px)`; }));
    let ticks=0; const tk=setInterval(()=>{ ticks++; if(ticks<26) SFX.tick(); },95);
    setTimeout(()=>{ clearInterval(tk); UI.reel.done=true; const rr=RARITY[r];
      R.querySelector('.rresult').innerHTML=`<span class="big" style="background:${rcol(r)}">${rr.n.toUpperCase()}</span> ${FABRICS[fab].n}${r>=3?'<em>!!!</em>':''}<div class="dnext"><kbd>E</kbd> continue</div>`;
      if(r>=2) SFX.rare(); else SFX.coin(); },2800);
  });
}
function reelKey(code){ if(!UI.reel.done) return; if(['Enter','Space','KeyE','Escape'].includes(code)){ const r=UI.reel; UI.reel=null; $('reel').classList.remove('on'); r.res(); } }

// ---------- sewing mini-game
const SEWG={};
function sewGame(title,stitches,zoneW){
  return new Promise(res=>{
    Object.assign(SEWG,{res,hits:0,tries:0,stitches,zoneW,x:0,dir:1,speed:1.15,lock:0});
    UI.sew=SEWG; UI.t0=performance.now();
    $('sew').querySelector('.stitle').innerHTML=title; newZone(); updSew(); $('sew').classList.add('on');
  });
}
function newZone(){ SEWG.z0=R(.1,.9-SEWG.zoneW); $('sew').querySelector('.szone').style.cssText=`left:${SEWG.z0*100}%;width:${SEWG.zoneW*100}%`; }
function updSew(){ $('sew').querySelector('.scount').innerHTML=Array.from({length:SEWG.stitches},(_,i)=>`<i class="${i<SEWG.tries?(SEWG.marks[i]?'ok':'no'):''}"></i>`).join(''); }
function sewKey(code){
  if(code!=='Space'&&code!=='KeyE'&&code!=='Enter') return; if(SEWG.lock>0||performance.now()-UI.t0<300) return;
  SEWG.marks=SEWG.marks||[]; const ok=SEWG.x>=SEWG.z0&&SEWG.x<=SEWG.z0+SEWG.zoneW; SEWG.marks[SEWG.tries]=ok; SEWG.tries++; if(ok){ SEWG.hits++; beep(1046,.08,'triangle',.05); } else beep(150,.15,'sawtooth',.05);
  updSew(); SEWG.lock=.35;
  if(SEWG.tries>=SEWG.stitches){ setTimeout(()=>{ UI.sew=null; $('sew').classList.remove('on'); const h=SEWG.hits; SEWG.marks=[]; SEWG.res(h); },450); } else { newZone(); SEWG.speed+=.18; }
}
function updateSew(dt){ if(!UI.sew) return; SEWG.lock-=dt; SEWG.x+=SEWG.dir*SEWG.speed*dt; if(SEWG.x>1){SEWG.x=1;SEWG.dir=-1;} if(SEWG.x<0){SEWG.x=0;SEWG.dir=1;} $('sew').querySelector('.sneedle').style.left=(SEWG.x*100)+'%'; }

// ---------- key routing for UI
function uiKey(code){
  if(UI.card){ if(performance.now()-UI.t0>400&&['Enter','Space','KeyE','Escape'].includes(code)) closeCard(); return true; }
  if(UI.reel){ reelKey(code); return true; }
  if(UI.sew){ sewKey(code); return true; }
  if(UI.dlg){ dlgKey(code); return true; }
  if(UI.menu){ menuKey(code); return true; }
  return false;
}

// ---------- minimap
const MAPK=2; // px per unit for the static map
const mapImg=document.createElement('canvas');
function buildStaticMap(){
  const W=(WORLD.x1-WORLD.x0+80)*MAPK, H=(WORLD.z1-WORLD.z0)*MAPK; mapImg.width=W; mapImg.height=H; const g=mapImg.getContext('2d');
  const X=x=>(x-WORLD.x0)*MAPK, Z=z=>(z-WORLD.z0)*MAPK;
  g.fillStyle='#57573a'; g.fillRect(0,0,W,H);
  g.fillStyle='#a89a78'; g.fillRect(X(OCEAN_X+RW/2),0,X(160)-X(OCEAN_X+RW/2),H);
  g.fillStyle='#2f555e'; g.fillRect(X(152),0,W,H);
  g.fillStyle='#8f8a80'; for(const b of BLOCKS) g.fillRect(X(b.x0),Z(b.z0),(b.x1-b.x0)*MAPK,(b.z1-b.z0)*MAPK);
  g.fillStyle='#36353a'; for(const x of [...VX,OCEAN_X]) g.fillRect(X(x-RW/2),0,RW*MAPK,H); for(const z of HZ) g.fillRect(0,Z(z-RW/2),X(OCEAN_X),RW*MAPK);
  g.fillStyle='#5e5852'; for(const s of solids){ if(s.x0<WORLD.x0||s.x1>WORLD.x1||s.z0<WORLD.z0||s.z1>WORLD.z1) continue; if(s.h<3) continue; g.fillRect(X(s.x0),Z(s.z0),(s.x1-s.x0)*MAPK,(s.z1-s.z0)*MAPK); }
  g.fillStyle='rgba(165,92,255,.18)'; g.fillRect(X(-110+RW/2),Z(RW/2),(80-RW)*MAPK,(75-RW)*MAPK);
}
const MAPICONS=[]; // {x,z,ch,c,when}
function drawMinimap(view){
  const cv=$('minimap'), g=cv.getContext('2d'), W=cv.width, cx=W/2, cy=W/2, Rr=W/2-6;
  g.clearRect(0,0,W,W);
  g.save(); g.beginPath(); g.arc(cx,cy,Rr,0,7); g.clip();
  if(S.inside){ g.fillStyle='#3b3328'; g.fillRect(0,0,W,W); g.fillStyle='#efe9df'; g.font='900 22px "Arial Black",sans-serif'; g.textAlign='center'; g.fillText('HOME',cx,cy-4); g.font='700 12px sans-serif'; g.fillText("Parents' basement",cx,cy+16); g.restore(); drawRim(g,cx,cy,Rr,0); return; }
  const {x:px,z:pz,yaw,k,heading}=view; const th=yaw-Math.PI, ct=Math.cos(th), st=Math.sin(th);
  g.translate(cx,cy); g.rotate(th); g.scale(k/MAPK,k/MAPK); g.translate(-(px-WORLD.x0)*MAPK,-(pz-WORLD.z0)*MAPK); g.drawImage(mapImg,0,0); g.setTransform(1,0,0,1,0,0);
  const toM=(x,z)=>{ const dx=x-px, dz=z-pz; return [cx+(dx*ct-dz*st)*k, cy+(dx*st+dz*ct)*k]; };
  for(const ic of [...MAPICONS,...DYN_ICONS]){ if(ic.when&&!ic.when()) continue; let [mx,my]=toM(ic.x,ic.z); const d=Math.hypot(mx-cx,my-cy);
    if(d>Rr-9){ if(!ic.edge) continue; mx=cx+(mx-cx)/d*(Rr-9); my=cy+(my-cy)/d*(Rr-9); }
    if(ic.dot){ g.fillStyle=ic.c; g.beginPath(); g.arc(mx,my,ic.dot,0,7); g.fill(); g.strokeStyle='#1b1424'; g.lineWidth=1.5; g.stroke(); continue; }
    const pulse=ic.edge?1+Math.sin(performance.now()/180)*.12:1; g.fillStyle=ic.c; g.beginPath(); g.arc(mx,my,8.5*pulse,0,7); g.fill(); g.strokeStyle='#1b1424'; g.lineWidth=2; g.stroke();
    g.fillStyle=ic.fg||'#fff'; g.font='900 10px "Arial Black",sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(ic.ch,mx,my+.5); }
  for(const p of DYN_DOTS){ const [mx,my]=toM(p.x,p.z); if(Math.hypot(mx-cx,my-cy)>Rr-3) continue; g.fillStyle=p.c; g.beginPath(); g.arc(mx,my,p.r||3.2,0,7); g.fill(); }
  // player arrow
  const a=Math.atan2(Math.cos(heading),Math.sin(heading)); const ang=a+th;
  g.save(); g.translate(cx,cy); g.rotate(ang+Math.PI/2); g.fillStyle='#ffd23f'; g.strokeStyle='#1b1424'; g.lineWidth=2; g.beginPath(); g.moveTo(0,-9); g.lineTo(6.5,7); g.lineTo(0,3.5); g.lineTo(-6.5,7); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.restore();
  drawRim(g,cx,cy,Rr,th);
}
let DYN_DOTS=[], DYN_ICONS=[];
function drawRim(g,cx,cy,Rr,th){
  g.lineWidth=6; g.strokeStyle='#1b1424'; g.beginPath(); g.arc(cx,cy,Rr+1,0,7); g.stroke(); g.lineWidth=3; g.strokeStyle='#ffd23f'; g.beginPath(); g.arc(cx,cy,Rr-2,0,7); g.stroke();
  const nx=-Math.sin(th)*-1, ny=-Math.cos(th); // north (0,-1) rotated by th
  const vx=0*Math.cos(th)-(-1)*Math.sin(th), vy=0*Math.sin(th)+(-1)*Math.cos(th);
  const mx=cx+vx*(Rr-1), my=cy+vy*(Rr-1); g.fillStyle='#e63b2e'; g.beginPath(); g.arc(mx,my,9,0,7); g.fill(); g.strokeStyle='#1b1424'; g.lineWidth=2; g.stroke(); g.fillStyle='#fff'; g.font='900 11px "Arial Black",sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('N',mx,my+.5);
}

// ---------- floating tag over the nearest person
function showTag(n,cam){
  const el=$('tag'); if(!n){ el.classList.remove('on'); return; }
  const v=V3(n.g.position.x,n.g.position.y+2.15,n.g.position.z).project(cam); if(v.z>1){ el.classList.remove('on'); return; }
  el.style.left=((v.x+1)/2*innerWidth)+'px'; el.style.top=((1-v.y)/2*innerHeight)+'px';
  let h=`<b>${n.name}</b>`;
  if(n.member) h+=`<div class="tg mem">SDF · trust ${Math.round(n.trust)}%</div>`;
  else if(n.kind==='cop') h+='';
  else { h+=`<div class="jb"><i style="width:${n.join}%"></i></div>`; if(n.likesKnown) h+=`<div class="tg">♥ ${FABRICS[n.likes].n}${n.kind==='pimp'?' · Fur!':''}</div>`; if(n.hate) h+='<div class="tg bad">hates SDF</div>'; }
  if(n.order) h+=`<div class="tg ord">! order</div>`;
  el.innerHTML=h; el.classList.add('on');
}

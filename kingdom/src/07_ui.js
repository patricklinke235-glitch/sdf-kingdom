// ===================== 07 UI : dialogue, toasts, goals, inventory, damage numbers, minimap, cards, fades
const UI={dlg:null,sewOpen:false};
// ---------- dialogue : say(who, [lines], onDone)
function say(who,lines,done){ UI.dlg={who,lines:[...lines],i:0,done}; $('dlg').classList.add('on'); showLine(); SFX.blip(); }
function showLine(){ const d=UI.dlg; $('dlg').querySelector('.who').textContent=d.who.toUpperCase(); $('dlg').querySelector('.txt').innerHTML=d.lines[d.i]; }
function nextLine(){ const d=UI.dlg; if(!d) return; d.i++; SFX.blip(); if(d.i>=d.lines.length){ UI.dlg=null; $('dlg').classList.remove('on'); if(d.done) d.done(); } else showLine(); }
// ---------- loot toast + small message
let toastT=0, msgT=0;
function toast(r,name,desc){ const t=$('toast'); const c=RARITY[r].c; t.querySelector('.r').textContent=RARITY[r].n.toUpperCase(); t.querySelector('.r').style.color=c; t.querySelector('.n').innerHTML=name.toUpperCase().replace(/CLASS="NO"/g,'class="no"').replace(/<SPAN/g,'<span').replace(/<\/SPAN>/g,'</span>'); t.querySelector('.n').style.color=c; t.querySelector('.d').textContent=desc||''; t.classList.add('on'); toastT=3.6; }
function msg(text,dur=2.6){ $('msg').innerHTML=text; $('msg').classList.add('on'); msgT=dur; }
function tickUI(dt){ if(toastT>0){ toastT-=dt; if(toastT<=0) $('toast').classList.remove('on'); } if(msgT>0){ msgT-=dt; if(msgT<=0) $('msg').classList.remove('on'); } }
// ---------- goals + inventory + life
function renderGoals(){ const L=QUEST.list(); $('glist').innerHTML=L.map(g=>`<div class="g ${g.done?'done':g.cur?'cur':''}">${g.t}${g.s&&g.cur?`<small>${g.s}</small>`:''}</div>`).join(''); }
function renderInv(){ const chips=[]; for(const k of['cotton','fur','hide','spore','silk']){ const n=S.mat[k]||0; if(!n&&(k==='silk'||k==='hide'||k==='spore')) continue; const f=FABRICS[k]; chips.push(`<div class="chip panel" style="color:${RARITY[f.r].c}"><i></i><span style="color:var(--cream)">${f.n} ×${n}</span></div>`); }
  for(const p of S.pieces) chips.push(`<div class="chip panel" style="color:${RARITY[p.r].c}"><i></i><span style="color:var(--cream)">SDF N°${String(p.no).padStart(3,'0')} · ${p.name}${p.given?' (given)':''}</span></div>`);
  $('inv').innerHTML=chips.join(''); }
function renderLife(){ $('hpbar').firstElementChild.style.width=Math.max(0,S.hp)+'%'; $('fol').textContent=`FOLLOWERS ${S.followers.length} / 5`; }
// ---------- damage numbers (projected each frame)
const DNUMS=[]; const _pv2=new THREE.Vector3();
function dmgNum(p,val,kind=''){ const el=document.createElement('div'); el.className='dn '+kind; el.textContent=val; $('dmg').appendChild(el); DNUMS.push({el,p:p.clone().add(V3(RS(-.3,.3),0,RS(-.3,.3))),t:0,vx:RS(-.6,.6)}); }
function tickDmg(dt){ for(let i=DNUMS.length-1;i>=0;i--){ const d=DNUMS[i]; d.t+=dt; d.p.y+=dt*(1.8-d.t*1.6); d.p.x+=d.vx*dt; _pv2.copy(d.p).project(camera);
  if(d.t>1.1||_pv2.z>1){ d.el.remove(); DNUMS.splice(i,1); continue; } d.el.style.left=((_pv2.x*.5+.5)*innerWidth)+'px'; d.el.style.top=((-_pv2.y*.5+.5)*innerHeight)+'px'; d.el.style.opacity=Math.min(1,(1.1-d.t)*3); d.el.style.transform=`translate(-50%,-50%) scale(${1+Math.max(0,.25-d.t)*2})`; } }
// ---------- minimap : painted once, then markers each frame
const MAPR=110; // metres shown from centre to edge
const mapBase=(()=>{ const S2=2, c=document.createElement('canvas'); c.width=(WX1-WX0)*S2; c.height=(WZ1-WZ0)*S2; const g=c.getContext('2d');
  const id=g.createImageData(c.width,c.height); for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++){ const wx=WX0+x/S2, wz=WZ0+y/S2; const h=hAt(wx,wz); const i=(y*c.width+x)*4;
    let r,gg,b; if(h<.2){ r=10;gg=30;b=70; } else if(wx<-82&&wz>BLACKWOOD.z0){ r=34;gg=26;b=52; } else { const k=clamp(h/50,0,1); r=40+k*30; gg=48+k*20; b=36+k*30; } id.data[i]=r; id.data[i+1]=gg; id.data[i+2]=b; id.data[i+3]=255; }
  g.putImageData(id,0,0); const P=(x,z)=>[(x-WX0)*S2,(z-WZ0)*S2];
  for(const r of ROADS){ g.strokeStyle=r.kind==='main'?'#b8a27a':'#7a6a4a'; g.lineWidth=r.kind==='main'?4:2.5; g.beginPath(); r.pts.forEach((p,i)=>{ const [x,y]=P(p.x,p.z); i?g.lineTo(x,y):g.moveTo(x,y); }); g.stroke(); }
  g.fillStyle='#1a1410'; for(const s of SOLIDS){ if(s.r>14||s.r<1.2) continue; const [x,y]=P(s.x,s.z); g.save(); g.translate(x,y); g.rotate(-Math.atan2(s.s,s.c)); g.fillRect(-s.hw*S2,-s.hd*S2,s.hw*2*S2,s.hd*2*S2); g.restore(); }
  g.fillStyle='#3a3448'; { const [x,y]=P(CASTLE.x-CASTLE.w/2,CASTLE.z-CASTLE.d/2); g.fillRect(x,y,CASTLE.w*S2,CASTLE.d*S2); }
  return {c,S2,P}; })();
function drawMinimap(focus,yaw){ const cv=$('minimap'), g=cv.getContext('2d'), W=cv.width; g.save(); g.clearRect(0,0,W,W); g.fillStyle='#05030a'; g.fillRect(0,0,W,W);
  g.translate(W/2,W/2); g.rotate(yaw+Math.PI); const k=(W/2)/MAPR, s=k/mapBase.S2; g.scale(s,s); const [fx,fy]=mapBase.P(focus.x,focus.z); g.translate(-fx,-fy); g.drawImage(mapBase.c,0,0);
  const dot=(x,z,col,r=9)=>{ const [px,py]=mapBase.P(x,z); g.fillStyle=col; g.beginPath(); g.arc(px,py,r/s*.9,0,7); g.fill(); };
  for(const c of CREATURES) if(!c.dead&&c.seen) dot(c.g.position.x,c.g.position.z,c.kind==='rider'?'#5ad8ff':c.kind==='goblin'?'#9aff5a':c.kind==='beast'?(c.bk==='brute'?'#8aff4a':'#ff6a2a'):'#c05aff',c.bk==='brute'?11:8);
  for(const v of FOLK) if(v.follower) dot(v.g.position.x,v.g.position.z,'#efe9df',6);
  const goal=QUEST.at(); if(goal) dot(goal.x,goal.z,'#ffcf5a',11);
  g.restore(); g.fillStyle='#efe9df'; g.beginPath(); g.moveTo(W/2,W/2-12); g.lineTo(W/2+8,W/2+9); g.lineTo(W/2,W/2+4); g.lineTo(W/2-8,W/2+9); g.closePath(); g.fill();
  if(goal){ const dx=goal.x-focus.x, dz=goal.z-focus.z, d=Math.hypot(dx,dz); if(d>MAPR*.92){ const th=yaw+Math.PI, rx=(dx*Math.cos(th)-dz*Math.sin(th))/d, ry=(dx*Math.sin(th)+dz*Math.cos(th))/d; const ex=W/2+rx*(W/2-16), ey=W/2+ry*(W/2-16); g.fillStyle='#ffcf5a'; g.beginPath(); g.arc(ex,ey,9,0,7); g.fill(); } }
  g.strokeStyle='rgba(216,180,106,.6)'; g.lineWidth=3; g.beginPath(); g.arc(W/2,W/2,W/2-2,0,7); g.stroke(); }
function zoneName(p){ if(hollowK(p.x,p.z)>.35) return 'THE GLIMMERHOLLOW'; if(Math.hypot(p.x-IRONROOT.x,p.z-IRONROOT.z)<42) return 'IRONROOT HOLD'; if(p.z<-128) return 'THE CASTLE'; if(p.x<-82) return 'BLACKWOOD'; if(p.x>88) return 'THE MOOR'; if(p.z>66) return 'THE LOW'; if(p.z<-12) return 'THE HIGH STREET'; return 'MARKET TOWN'; }
// ---------- black cards + fades
function fade(on){ $('fade').classList.toggle('on',on); }
function cards(list,done){ const c=$('cards'), t=$('cardtxt'); c.classList.add('on'); let i=0, timer=null;
  const show=()=>{ t.classList.remove('on'); clearTimeout(timer); setTimeout(()=>{ if(i>=list.length){ c.classList.remove('on'); removeEventListener('keydown',sk); c.onclick=null; done&&done(); return; } t.innerHTML=list[i++]; t.classList.add('on'); timer=setTimeout(show,4200); },i?700:300); };
  const sk=e=>{ if(e.code==='Space'||e.code==='Enter'||e.code==='KeyE') show(); }; addEventListener('keydown',sk); c.onclick=show; show(); }

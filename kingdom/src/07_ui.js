// ===================== 07 UI : dialogue, toasts, goals, inventory, damage numbers, minimap, cards, fades
const UI={dlg:null,sewOpen:false};
// ---------- dialogue : say(who, [lines], onDone)
function say(who,lines,done){ UI.dlg={who,lines:[...lines],i:0,done}; $('dlg').classList.add('on'); showLine(); SFX.blip(); }
function showLine(){ const d=UI.dlg, w=$('dlg').querySelector('.who'); w.textContent=d.who.toUpperCase(); w.style.display=d.who?'':'none'; $('dlg').querySelector('.txt').innerHTML=d.lines[d.i]; }   // who = '' : a line in parentheses, nobody speaks (the hero is mute)
function nextLine(){ const d=UI.dlg; if(!d) return; d.i++; SFX.blip(); if(d.i>=d.lines.length){ UI.dlg=null; $('dlg').classList.remove('on'); if(d.done) d.done(); } else showLine(); }
// ---------- loot toast + small message
let toastT=0, msgT=0;
function toast(r,name,desc){ const t=$('toast'); const c=RARITY[r].c; t.querySelector('.r').textContent=RARITY[r].n.toUpperCase(); t.querySelector('.r').style.color=c; t.querySelector('.n').innerHTML=name.toUpperCase().replace(/CLASS="NO"/g,'class="no"').replace(/<SPAN/g,'<span').replace(/<\/SPAN>/g,'</span>'); t.querySelector('.n').style.color=c; t.querySelector('.d').textContent=desc||''; t.classList.add('on'); toastT=3.6; }
function msg(text,dur=2.6){ $('msg').innerHTML=text; $('msg').classList.add('on'); msgT=dur; }
function tickUI(dt){ if(toastT>0){ toastT-=dt; if(toastT<=0) $('toast').classList.remove('on'); } if(msgT>0){ msgT-=dt; if(msgT<=0) $('msg').classList.remove('on'); } }
// ---------- goals + inventory + life
function renderGoals(){ const L=QUEST.list(); $('glist').innerHTML=L.map(g=>`<div class="g ${g.done?'done':g.cur?'cur':''}">${g.t}${g.s&&g.cur?`<small>${g.s}</small>`:''}</div>`).join(''); }
function renderInv(){ const chips=[], order=['cotton','fur','hide','spore','silk','oldfur','ember','sporefelt','shard','capwood','holedcoin'];
  for(const k of [...order,...Object.keys(S.mat).filter(k=>!order.includes(k))]){ const n=S.mat[k]||0; if(!n&&k!=='cotton'&&k!=='fur') continue; const f=FABRICS[k]; if(!f) continue; chips.push(`<div class="chip panel" style="color:${RARITY[f.r].c}"><i></i><span style="color:var(--cream)">${f.n} ×${n}</span></div>`); }
  if(S.bandages) chips.push(`<div class="chip panel" style="color:#e8dcc0"><i></i><span style="color:var(--cream)">Bandages ×${S.bandages} <kbd>H</kbd></span></div>`);
  for(const p of S.pieces) chips.push(`<div class="chip panel" style="color:${RARITY[p.r].c}"><i></i><span style="color:var(--cream)">SDF N°${String(p.no).padStart(3,'0')} · ${p.name}${p.given?' (given)':''}</span></div>`);
  $('inv').innerHTML=chips.join(''); }
function renderLife(){ const mx=STATS_READY?heroMaxHp():100; $('hpbar').firstElementChild.style.width=Math.max(0,Math.min(100,S.hp/mx*100))+'%'; const hn=$('hpn'); if(hn) hn.textContent=Math.max(0,Math.ceil(S.hp))+' / '+mx; $('fol').textContent=`MEMBERS ${S.followers.length} / 5`; }
// ---------- damage numbers (projected each frame)
const DNUMS=[]; const _pv2=new THREE.Vector3();
function dmgNum(p,val,kind=''){ const el=document.createElement('div'); el.className='dn '+kind; el.textContent=val; $('dmg').appendChild(el); DNUMS.push({el,p:p.clone().add(V3(RS(-.3,.3),0,RS(-.3,.3))),t:0,vx:RS(-.6,.6)}); }
function tickDmg(dt){ for(let i=DNUMS.length-1;i>=0;i--){ const d=DNUMS[i]; d.t+=dt; d.p.y+=dt*(1.8-d.t*1.6); d.p.x+=d.vx*dt; _pv2.copy(d.p).project(camera);
  if(d.t>1.1||_pv2.z>1){ d.el.remove(); DNUMS.splice(i,1); continue; } d.el.style.left=((_pv2.x*.5+.5)*innerWidth)+'px'; d.el.style.top=((-_pv2.y*.5+.5)*innerHeight)+'px'; d.el.style.opacity=Math.min(1,(1.1-d.t)*3); d.el.style.transform=`translate(-50%,-50%) scale(${1+Math.max(0,.25-d.t)*2})`; } }
// ---------- minimap : the ground is painted once (downsampled, at most ~900 px on the long side) ; roads, solids and the castle are
// painted over it again whenever MAPSTATE.dirty is set (a solid added or switched off : setSolid, mapDirty)
const MAPR=110; // metres shown from centre to edge
const mapBase=(()=>{ const S2=Math.min(2,900/Math.max(WX1-WX0,WZ1-WZ0)), W=Math.round((WX1-WX0)*S2), H=Math.round((WZ1-WZ0)*S2);
  const ground=document.createElement('canvas'); ground.width=W; ground.height=H; const gg0=ground.getContext('2d');
  const id=gg0.createImageData(W,H); for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const wx=WX0+x/S2, wz=WZ0+y/S2; const h=hAt(wx,wz); const i=(y*W+x)*4;
    let r,gg,b; if(h<.2){ r=10;gg=30;b=70; } else if(wz<RIDGE_Z-4&&wx>BLACKWOOD.x0-10){ r=30;gg=24;b=44; } else { const k=clamp(h/60,0,1); r=40+k*30; gg=48+k*20; b=36+k*30; const gk=glimK(wx,wz); if(gk>0){ r=lerp(r,52,gk*.6); gg=lerp(gg,36,gk*.6); b=lerp(b,70,gk*.6); } }
    { const bc=biomeMapC(wx,wz,h); if(bc){ r=bc[0]; gg=bc[1]; b=bc[2]; } }   // step 8 : the biomes past Blackwood (20_world8.js)
    id.data[i]=r; id.data[i+1]=gg; id.data[i+2]=b; id.data[i+3]=255; }
  gg0.putImageData(id,0,0);
  const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); const P=(x,z)=>[(x-WX0)*S2,(z-WZ0)*S2];
  function paint(){ MAPSTATE.dirty=false; g.drawImage(ground,0,0);
    for(const r of ROADS){ g.strokeStyle=r.kind==='main'?'#b8a27a':r.kind==='brook'?'#2a2440':'#7a6a4a'; g.lineWidth=(r.kind==='main'?2:r.kind==='brook'?1.4:1.25)*S2; g.beginPath(); r.pts.forEach((p,i)=>{ const [x,y]=P(p.x,p.z); i?g.lineTo(x,y):g.moveTo(x,y); }); g.stroke(); }
    g.fillStyle='#1a1410'; for(const s of SOLIDS){ if(s.off||s.r>14||s.r<1.2) continue; const [x,y]=P(s.x,s.z); g.save(); g.translate(x,y); g.rotate(-Math.atan2(s.s,s.c)); g.fillRect(-s.hw*S2,-s.hd*S2,s.hw*2*S2,s.hd*2*S2); g.restore(); }
    g.fillStyle='#3a3448'; { const [x,y]=P(CASTLE.x-CASTLE.w/2,CASTLE.z-CASTLE.d/2); g.fillRect(x,y,CASTLE.w*S2,CASTLE.d*S2); } }
  return {c,S2,P,paint}; })();
function renderMoney(){ const e=$('cash'); if(e) e.textContent=S.money; }   // the money, above the mini-map (design document 16.9)
// the hour, around the mini-map (16.9) : a small sun low on the frame at dusk, which climbs and turns into a moon as the night comes
let _skyK=-1;
function renderSky(){ const k=Math.round(S.nightK*50)/50; if(k===_skyK) return; _skyK=k; const e=$('sky'); if(!e) return;
  const a=(-112+k*76)*Math.PI/180, R=99;   // from 8 o'clock (dusk) to 11 o'clock (night), on the frame of the map, whose middle is 113 px from the right and 145 px from the bottom
  e.style.right=(113-Math.sin(a)*R-5.5).toFixed(1)+'px'; e.style.bottom=(145+Math.cos(a)*R-5.5).toFixed(1)+'px'; e.classList.toggle('moon',k>.5); }
function drawMinimap(focus,yaw){ if(MAPSTATE.dirty) mapBase.paint(); const cv=$('minimap'), g=cv.getContext('2d'), W=cv.width; g.save(); g.clearRect(0,0,W,W); g.fillStyle='#05030a'; g.fillRect(0,0,W,W);
  g.translate(W/2,W/2); g.rotate(yaw+Math.PI); const k=(W/2)/MAPR, s=k/mapBase.S2; g.scale(s,s); const [fx,fy]=mapBase.P(focus.x,focus.z); g.translate(-fx,-fy); g.drawImage(mapBase.c,0,0);
  const dot=(x,z,col,r=9)=>{ const [px,py]=mapBase.P(x,z); g.fillStyle=col; g.beginPath(); g.arc(px,py,r/s*.9,0,7); g.fill(); };
  for(const c of CREATURES) if(!c.dead&&c.seen) dot(c.g.position.x,c.g.position.z,c.dotC||(c.kind==='rider'?'#5ad8ff':c.kind==='goblin'?'#9aff5a':c.kind==='beast'?(c.bk==='brute'?'#8aff4a':'#ff6a2a'):'#c05aff'),c.bk==='brute'?11:8);
  for(const v of FOLK) if(v.follower) dot(v.g.position.x,v.g.position.z,'#efe9df',6);
  g.restore();
  // the compass (16.9) : the map turns with the camera, so a gold N rides the rim and always shows the north ; three small dots are east, south and west.
  // North is world -x (the Peak), east is world -z (the castle) : design document 5.1. No objective marker on the map (00.11)
  { const th=yaw+Math.PI, nx=-Math.cos(th), ny=-Math.sin(th), R=W/2-22, cx=W/2+nx*R, cy=W/2+ny*R; g.fillStyle='rgba(5,3,10,.78)'; g.beginPath(); g.arc(cx,cy,19,0,7); g.fill();
    g.font='900 28px Cinzel,serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#ffcf7a'; g.fillText('N',cx,cy+2);
    g.fillStyle='rgba(239,233,223,.6)'; for(const [a,b] of [[-ny,nx],[-nx,-ny],[ny,-nx]]){ g.beginPath(); g.arc(W/2+a*(R+8),W/2+b*(R+8),4.5,0,7); g.fill(); } }
  g.fillStyle='#efe9df'; g.beginPath(); g.moveTo(W/2,W/2-12); g.lineTo(W/2+8,W/2+9); g.lineTo(W/2,W/2+4); g.lineTo(W/2-8,W/2+9); g.closePath(); g.fill();
  g.strokeStyle='rgba(216,180,106,.6)'; g.lineWidth=3; g.beginPath(); g.arc(W/2,W/2,W/2-2,0,7); g.stroke(); }
function zoneName(p){ if(inCave(p.x,p.z)) return 'YOUR CAVE'; if(p.z<RIDGE_Z-4) return 'BLACKWOOD'; if(hollowK(p.x,p.z)>.35) return 'THE GLIMMERHOLLOW'; if(Math.hypot(p.x-IRONROOT.x,p.z-IRONROOT.z)<42) return 'IRONROOT HOLD';
  if(p.z<-128&&p.z>-215&&Math.abs(p.x)<70) return 'THE CASTLE'; if(p.z<-110&&vSegD(p.x,p.z,EXITROAD_PTS)<12) return 'THE OLD ROAD'; if(glimK(p.x,p.z)>.5) return 'THE GLIMMERHOLLOW'; if(p.z<-300&&p.x>20) return 'THE OLD ROAD'; if(p.x>88) return 'THE MOOR'; if(p.z>66) return 'THE LOW'; if(p.z<-12) return 'THE HIGH STREET'; return 'MARKET TOWN'; }
// ---------- black cards + fades
function fade(on){ $('fade').classList.toggle('on',on); }
function cards(list,done){ const c=$('cards'), t=$('cardtxt'); c.classList.add('on'); let i=0, timer=null;
  const show=()=>{ t.classList.remove('on'); clearTimeout(timer); setTimeout(()=>{ if(i>=list.length){ c.classList.remove('on'); removeEventListener('keydown',sk); c.onclick=null; done&&done(); return; } t.innerHTML=list[i++]; t.classList.add('on'); timer=setTimeout(show,4200); },i?700:300); };
  const sk=e=>{ if(e.code==='Space'||e.code==='Enter'||e.code==='KeyE') show(); }; addEventListener('keydown',sk); c.onclick=show; show(); }

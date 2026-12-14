// ===================== 01c WORLD TEXTURES : stone, cobble, shingles, thatch, planks, metal, bark, leaves, slate, moss, fur, bone, banners
const WT={};
function wtex(key,w,h,draw,normal=0){ if(WT[key]) return WT[key]; const map=canvasTex(w,h,draw); map.wrapS=map.wrapT=THREE.RepeatWrapping; return WT[key]={map,normal:normal?normalFrom(map,normal):null}; }
function trep(o,rx,ry){ const m=o.map.clone(); m.repeat.set(rx,ry); m.needsUpdate=true; let n=null; if(o.normal){ n=o.normal.clone(); n.repeat.set(rx,ry); n.needsUpdate=true; } return {map:m,normal:n}; }
function wmat(o,rx=1,ry=1,extra={}){ const t=trep(o,rx,ry); return SM({map:t.map,normalMap:t.normal,normalScale:new THREE.Vector2(1,1),...extra}); }
const cs=(hex,k)=>{ const c=new THREE.Color(hex); c.offsetHSL(0,0,0); return '#'+c.multiplyScalar(k).getHexString(); };
// draw something that tiles : repeat it at x±W / y±H when it crosses an edge
function wrapDraw(W,H,x,y,w,h,f){ for(const ox of [0,-W,W]) for(const oy of [0,-H,H]){ if(x+ox+w<0||x+ox>W||y+oy+h<0||y+oy>H) continue; f(x+ox,y+oy); } }
function rr(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.lineTo(x+w-r,y); g.quadraticCurveTo(x+w,y,x+w,y+r); g.lineTo(x+w,y+h-r); g.quadraticCurveTo(x+w,y+h,x+w-r,y+h); g.lineTo(x+r,y+h); g.quadraticCurveTo(x,y+h,x,y+h-r); g.lineTo(x,y+r); g.quadraticCurveTo(x,y,x+r,y); }

// cut stone blocks (2 m tile)
function stoneTex(tone=0x6a6474,key='a'){ return wtex('stone|'+tone+key,256,256,(g,W,H)=>{
  g.fillStyle='#17151a'; g.fillRect(0,0,W,H); const rows=8, rh=H/rows;
  for(let r=0;r<rows;r++){ let x=(r%2)*22+Math.random()*8; const x0=x; while(x<x0+W){ const bw=34+Math.random()*34; const k=.62+Math.random()*.5;
      wrapDraw(W,H,x,r*rh,bw,rh,(X,Y)=>{ const gr=g.createLinearGradient(X,Y,X+bw,Y+rh); gr.addColorStop(0,cs(tone,k*1.15)); gr.addColorStop(1,cs(tone,k*.8)); g.fillStyle=gr; rr(g,X+2,Y+2,bw-4,rh-4,3); g.fill();
        g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(X+3,Y+3,bw-6,2); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(X+3,Y+rh-5,bw-6,2); });
      x+=bw; } }
  speckle(g,W,H,5000,.14,false,1.5); speckle(g,W,H,2500,.08,true,1.5);
  for(let i=0;i<14;i++){ let x=Math.random()*W, y=Math.random()*H; g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); for(let k=0;k<4;k++) g.lineTo(x+=(Math.random()-.5)*12,y+=Math.random()*10); g.stroke(); }
  for(let i=0;i<10;i++){ const x=Math.random()*W; const gr=g.createLinearGradient(0,H*.5,0,H); gr.addColorStop(0,'rgba(40,60,30,0)'); gr.addColorStop(1,'rgba(40,60,30,.35)'); g.fillStyle=gr; g.fillRect(x,H*.5,6+Math.random()*14,H*.5); }
},3); }
// rough rubble stone (foundations, slum walls)
function rubbleTex(){ return wtex('rubble',256,256,(g,W,H)=>{ g.fillStyle='#1a181c'; g.fillRect(0,0,W,H);
  for(let i=0;i<120;i++){ const x=Math.random()*W, y=Math.random()*H, r=10+Math.random()*16, k=.5+Math.random()*.55;
    wrapDraw(W,H,x-r,y-r,r*2,r*2,(X,Y)=>{ g.fillStyle=cs(pick([0x6a6458,0x5a5a60,0x7a6a58]),k); g.beginPath(); for(let a=0;a<7;a++){ const an=a/7*Math.PI*2, rr2=r*(.7+Math.random()*.3); g.lineTo(X+r+Math.cos(an)*rr2,Y+r+Math.sin(an)*rr2*.8); } g.fill(); }); }
  speckle(g,W,H,4000,.15,false,1.5); },3); }
// cobblestones (road)
function cobbleTex(){ return wtex('cobble',256,256,(g,W,H)=>{ g.fillStyle='#141210'; g.fillRect(0,0,W,H);
  const n=11; for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const cx=(i+.5+(j%2)*.5)*W/n+(Math.random()-.5)*6, cy=(j+.5)*H/n+(Math.random()-.5)*6, r=W/n*.46;
    wrapDraw(W,H,cx-r,cy-r,r*2,r*2,(X,Y)=>{ const k=.55+Math.random()*.4; const gr=g.createRadialGradient(X+r*.8,Y+r*.7,1,X+r,Y+r,r); gr.addColorStop(0,cs(pick([0x6e6a66,0x5e5a60,0x6a5e52]),k*1.25)); gr.addColorStop(1,cs(0x3a3634,k)); g.fillStyle=gr; rr(g,X+1,Y+1,r*2-2,r*2-2,r*.6); g.fill(); }); }
  speckle(g,W,H,3000,.12,false,1.2); for(let i=0;i<8;i++){ g.fillStyle='rgba(20,30,15,.25)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,8+Math.random()*20,6+Math.random()*12,0,0,7); g.fill(); } },2.2); }
function dirtTex(){ return wtex('dirt',256,256,(g,W,H)=>{ g.fillStyle='#4a3a2a'; g.fillRect(0,0,W,H);
  for(let i=0;i<40;i++){ g.fillStyle=`rgba(${pick(['30,22,14','70,56,40','40,34,28'])},${.2+Math.random()*.3})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*30,4+Math.random()*16,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<300;i++){ g.fillStyle=`rgba(${pick(['90,80,70','60,55,50','110,100,85'])},.6)`; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random()*2.5,0,7); g.fill(); }
  g.strokeStyle='rgba(20,14,8,.4)'; g.lineWidth=3; for(let i=0;i<5;i++){ const y=Math.random()*H; g.beginPath(); g.moveTo(0,y); g.bezierCurveTo(W*.3,y+Math.random()*20-10,W*.6,y+Math.random()*20-10,W,y); g.stroke(); }
  speckle(g,W,H,5000,.15,false,1.5); },2.5); }
function shingleTex(tone=0x5a4434){ return wtex('shingle|'+tone,256,256,(g,W,H)=>{ g.fillStyle='#120e0a'; g.fillRect(0,0,W,H); const rows=12, rh=H/rows;
  for(let r=0;r<rows;r++){ let x=(r%2)*10-10; while(x<W){ const bw=16+Math.random()*10, k=.55+Math.random()*.55; if(Math.random()<.03){ x+=bw; continue; }
      const gr=g.createLinearGradient(0,r*rh,0,r*rh+rh); gr.addColorStop(0,cs(tone,k*.7)); gr.addColorStop(1,cs(tone,k*1.15)); g.fillStyle=gr; g.fillRect(x+1,r*rh,bw-2,rh-1);
      g.fillStyle='rgba(0,0,0,.18)'; for(let l=0;l<3;l++) g.fillRect(x+3+Math.random()*(bw-6),r*rh+2,1,rh-4); x+=bw; } }
  for(let i=0;i<9;i++){ g.fillStyle=`rgba(${pick(['50,70,30','70,80,40'])},.35)`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,10+Math.random()*24,6+Math.random()*12,0,0,7); g.fill(); }
  speckle(g,W,H,3000,.12,false,1.2); },3); }
function thatchTex(){ return wtex('thatch',256,256,(g,W,H)=>{ g.fillStyle='#4a3a1c'; g.fillRect(0,0,W,H);
  for(let i=0;i<5200;i++){ const x=Math.random()*W, y=Math.random()*H, l=10+Math.random()*18; g.strokeStyle=`rgba(${pick(['190,150,80','150,115,55','110,85,40','210,175,100','80,62,30'])},${.35+Math.random()*.5})`; g.lineWidth=1+Math.random(); g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y+l); g.stroke(); }
  for(let r=0;r<8;r++){ const y=r*H/8; const gr=g.createLinearGradient(0,y,0,y+H/8); gr.addColorStop(0,'rgba(0,0,0,.35)'); gr.addColorStop(.3,'rgba(0,0,0,0)'); g.fillStyle=gr; g.fillRect(0,y,W,H/8); }
  for(let i=0;i<6;i++){ g.fillStyle='rgba(50,70,30,.3)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,12+Math.random()*20,8,0,0,7); g.fill(); } },2.5); }
function plankTex(tone=0x5a4430,key=''){ return wtex('plank|'+tone+key,256,256,(g,W,H)=>{ g.fillStyle='#0e0a08'; g.fillRect(0,0,W,H); let x=0;
  while(x<W){ const bw=22+Math.random()*16, k=.55+Math.random()*.5; g.fillStyle=cs(tone,k); g.fillRect(x+1,0,bw-2,H);
    for(let l=0;l<9;l++){ g.strokeStyle=`rgba(0,0,0,${.1+Math.random()*.15})`; g.lineWidth=1; g.beginPath(); const lx=x+3+Math.random()*(bw-6); g.moveTo(lx,0); g.bezierCurveTo(lx+3,H*.3,lx-3,H*.6,lx+1,H); g.stroke(); }
    for(let n=0;n<2;n++){ g.fillStyle='rgba(30,25,20,.8)'; g.beginPath(); g.arc(x+bw/2,8+Math.random()*4+n*(H-20),1.6,0,7); g.fill(); }
    if(Math.random()<.3){ g.fillStyle='rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x+bw/2,Math.random()*H,3,5,0,0,7); g.fill(); }
    x+=bw; }
  speckle(g,W,H,2500,.12,false,1.3); for(let i=0;i<5;i++){ const gr=g.createLinearGradient(0,H*.6,0,H); gr.addColorStop(0,'rgba(30,40,20,0)'); gr.addColorStop(1,'rgba(30,40,20,.4)'); g.fillStyle=gr; g.fillRect(Math.random()*W,H*.6,20+Math.random()*30,H*.4); } },2.5); }
function metalTex(){ return wtex('metal',256,256,(g,W,H)=>{ for(let x=0;x<W;x+=16){ const gr=g.createLinearGradient(x,0,x+16,0); gr.addColorStop(0,'#3a3a3c'); gr.addColorStop(.5,'#7a7a78'); gr.addColorStop(1,'#2a2a2c'); g.fillStyle=gr; g.fillRect(x,0,16,H); }
  for(let i=0;i<30;i++){ g.fillStyle=`rgba(${pick(['120,60,20','150,80,30','90,40,15'])},${.3+Math.random()*.4})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*30,4+Math.random()*20,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<14;i++){ const x=Math.random()*W, gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(110,50,15,.5)'); gr.addColorStop(1,'rgba(110,50,15,0)'); g.fillStyle=gr; g.fillRect(x,0,3,H*Math.random()); }
  speckle(g,W,H,3000,.2,false,1.5); },2); }
function barkTex(){ return wtex('bark',128,256,(g,W,H)=>{ g.fillStyle='#2a2018'; g.fillRect(0,0,W,H);
  for(let i=0;i<260;i++){ const x=Math.random()*W, y=Math.random()*H, l=20+Math.random()*60; g.strokeStyle=`rgba(${pick(['70,56,44','40,32,24','90,80,70','20,16,12'])},.7)`; g.lineWidth=2+Math.random()*4; g.beginPath(); g.moveTo(x,y); g.bezierCurveTo(x+4,y+l*.3,x-4,y+l*.6,x+(Math.random()-.5)*6,y+l); g.stroke(); }
  for(let i=0;i<20;i++){ g.fillStyle='rgba(50,80,40,.3)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,4+Math.random()*10,6+Math.random()*16,0,0,7); g.fill(); } },3); }
function leafTex(tone='dark'){ return wtex('leaf|'+tone,256,256,(g,W,H)=>{ const P=tone==='dark'?['#16240f','#1f3214','#2a4019','#344d1f','#203a2a','#2a2440']:tone==='autumn'?['#4a2a0c','#7a4a12','#a8661a','#5a3a10','#c88a2a','#3a2a10']:['#1e3a1a','#2a4a20','#3a5a26','#4a6a2a','#2a3a2a','#304a30'];
  g.fillStyle=P[0]; g.fillRect(0,0,W,H);
  for(let i=0;i<2600;i++){ const x=Math.random()*W, y=Math.random()*H, r=3+Math.random()*6; g.fillStyle=P[Math.floor(Math.random()*P.length)]; g.save(); g.translate(x,y); g.rotate(Math.random()*6); g.beginPath(); g.ellipse(0,0,r,r*.45,0,0,7); g.fill(); g.restore(); }
  for(let i=0;i<500;i++){ g.fillStyle='rgba(0,0,0,.35)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,2+Math.random()*5,0,7); g.fill(); }
  for(let i=0;i<300;i++){ g.fillStyle='rgba(180,210,140,.12)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random()*2,0,7); g.fill(); } },2); }
function slateTex(){ return wtex('slate',256,256,(g,W,H)=>{ g.fillStyle='#0c0d14'; g.fillRect(0,0,W,H); const rows=14, rh=H/rows, cw=18;
  for(let r=0;r<rows;r++) for(let x=-(r%2)*cw/2;x<W+cw;x+=cw){ const k=.6+Math.random()*.5; g.fillStyle=cs(pick([0x3a3e52,0x323648,0x40405a]),k); g.beginPath(); g.moveTo(x+1,r*rh); g.lineTo(x+cw-1,r*rh); g.lineTo(x+cw-1,r*rh+rh*.7); g.quadraticCurveTo(x+cw/2,r*rh+rh*1.25,x+1,r*rh+rh*.7); g.fill(); }
  speckle(g,W,H,2000,.15,true,1.2); },3); }
function groundDetailTex(){ return wtex('gdetail',256,256,(g,W,H)=>{ g.fillStyle='#c8c8c8'; g.fillRect(0,0,W,H);
  for(let i=0;i<9000;i++){ const x=Math.random()*W, y=Math.random()*H; g.strokeStyle=`rgba(${Math.random()<.5?'255,255,255':'30,30,30'},${Math.random()*.35})`; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y-2-Math.random()*5); g.stroke(); }
  for(let i=0;i<40;i++){ g.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},.08)`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,10+Math.random()*30,8+Math.random()*20,0,0,7); g.fill(); } },1.5); }
function mossTex(){ return wtex('moss',256,256,(g,W,H)=>{ g.fillStyle='#2a3418'; g.fillRect(0,0,W,H);
  for(let i=0;i<3000;i++){ g.fillStyle=pick(['#3a4a1e','#4a5a24','#1e2a12','#5a6a2a','#3a3a2a','#6a7a3a']); g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random()*3.5,0,7); g.fill(); }
  for(let i=0;i<40;i++){ g.fillStyle=`rgba(${pick(['90,85,75','70,70,70','110,100,80'])},.7)`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*16,4+Math.random()*10,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<30;i++){ g.fillStyle='rgba(170,180,120,.5)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,2+Math.random()*4,0,7); g.fill(); } },3); }
function furTex(tone=0x2a2034){ return wtex('fur|'+tone,256,256,(g,W,H)=>{ g.fillStyle=cs(tone,.8); g.fillRect(0,0,W,H);
  for(let i=0;i<7000;i++){ const x=Math.random()*W, y=Math.random()*H, l=6+Math.random()*12; g.strokeStyle=Math.random()<.5?`rgba(0,0,0,${.2+Math.random()*.3})`:cs(tone,1.3+Math.random()*.6); g.globalAlpha=.6; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+2,y+l*.5,x+(Math.random()-.5)*4,y+l); g.stroke(); } g.globalAlpha=1; },2); }
function boneTex(){ return wtex('bone',128,128,(g,W,H)=>{ g.fillStyle='#cfc4a4'; g.fillRect(0,0,W,H); speckle(g,W,H,2500,.15,false,1.5);
  for(let i=0;i<10;i++){ g.strokeStyle='rgba(60,45,25,.5)'; g.lineWidth=1; g.beginPath(); let x=Math.random()*W, y=Math.random()*H; g.moveTo(x,y); for(let k=0;k<4;k++) g.lineTo(x+=(Math.random()-.5)*14,y+=(Math.random()-.5)*14); g.stroke(); }
  for(let i=0;i<8;i++){ g.fillStyle='rgba(90,70,40,.25)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*10,4+Math.random()*8,0,0,7); g.fill(); } },2); }
// plain dyed cloth (tarps, awnings, cloaks)
function clothTex(col){ return wtex('cloth|'+col,128,128,(g,W,H)=>{ g.fillStyle=hx(col); g.fillRect(0,0,W,H); for(let y=0;y<H;y+=2){ g.fillStyle='rgba(0,0,0,.06)'; g.fillRect(0,y,W,1); } for(let x=0;x<W;x+=2){ g.fillStyle='rgba(255,255,255,.04)'; g.fillRect(x,0,1,H); }
  folds(g,W,H,10,.18); for(let i=0;i<6;i++){ g.fillStyle='rgba(40,30,20,.2)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*14,4+Math.random()*8,0,0,7); g.fill(); } speckle(g,W,H,600,.12,false,1.5); }); }
// banner : the old lord's sigil, or SDF
function bannerTex(sdf){ return wtex('banner|'+(sdf?1:0),128,320,(g,W,H)=>{ g.clearRect(0,0,W,H); const body=()=>{ g.beginPath(); g.moveTo(0,0); g.lineTo(W,0); g.lineTo(W,H); g.lineTo(W/2,H-34); g.lineTo(0,H); g.closePath(); };
  body(); g.fillStyle=sdf?'#1e1c1a':'#5a1018'; g.fill(); g.save(); body(); g.clip(); for(let y=0;y<H;y+=3){ g.fillStyle='rgba(0,0,0,.08)'; g.fillRect(0,y,W,1); } folds(g,W,H,14,.2); g.restore();
  g.strokeStyle=sdf?'#efe9df':'#c8a040'; g.lineWidth=5; g.beginPath(); g.moveTo(8,8); g.lineTo(W-8,8); g.lineTo(W-8,H-14); g.lineTo(W/2,H-44); g.lineTo(8,H-14); g.closePath(); g.stroke();
  if(sdf){ drawSDF(g,W/2,H*.36,78,'#efe9df',1.5); g.fillStyle='#efe9df'; g.font='700 15px Cinzel,Georgia,serif'; g.textAlign='center'; g.fillText('KINGDOM',W/2,H*.6); }
  else { g.fillStyle='#c8a040'; g.save(); g.translate(W/2,H*.38); g.beginPath(); g.moveTo(-22,30); g.lineTo(-22,-10); g.lineTo(-30,-10); g.lineTo(-30,-26); g.lineTo(-18,-26); g.lineTo(-18,-18); g.lineTo(-6,-18); g.lineTo(-6,-30); g.lineTo(6,-30); g.lineTo(6,-18); g.lineTo(18,-18); g.lineTo(18,-26); g.lineTo(30,-26); g.lineTo(30,-10); g.lineTo(22,-10); g.lineTo(22,30); g.closePath(); g.fill(); g.restore();
    g.beginPath(); g.arc(W/2,H*.62,14,0,Math.PI*2); g.fill(); g.fillStyle='#5a1018'; g.beginPath(); g.arc(W/2+6,H*.62-3,12,0,Math.PI*2); g.fill(); }
}); }
// ragged cloak cloth : torn bottom edge (alpha)
function ragTex(col,key=''){ return wtex('rag|'+col+key,128,256,(g,W,H)=>{ g.fillStyle=hx(col); g.fillRect(0,0,W,H); for(let y=0;y<H;y+=2){ g.fillStyle='rgba(0,0,0,.07)'; g.fillRect(0,y,W,1); } folds(g,W,H,18,.25);
  for(let i=0;i<10;i++){ g.fillStyle='rgba(30,20,10,.25)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*12,6+Math.random()*16,0,0,7); g.fill(); }
  g.globalCompositeOperation='destination-out'; g.beginPath(); g.moveTo(0,H); let x=0; while(x<W){ g.lineTo(x,H-6-Math.random()*30); x+=4+Math.random()*8; g.lineTo(x,H-2-Math.random()*8); x+=3+Math.random()*5; } g.lineTo(W,H); g.closePath(); g.fill();
  for(let i=0;i<5;i++){ g.beginPath(); g.ellipse(Math.random()*W,H*.4+Math.random()*H*.5,2+Math.random()*4,3+Math.random()*6,0,0,7); g.fill(); } g.globalCompositeOperation='source-over'; }); }

// ===================== 01d FOLK TEXTURES : painted bodies + medieval clothes (lathe torso : front at u=.5, top of canvas = neck)

// bare torso with painted muscles (pecs, abs, obliques, back), dirt, maybe chest hair
function muscleTex(o){ const s=o.skin, hair=o.hair??0x2a1d14; return ctex(['muscle',s,hair,o.chestHair?1:0,o.build].join('|'),256,128,(g,W,H)=>{
  g.fillStyle=hx(s); g.fillRect(0,0,W,H); speckle(g,W,H,2500,.05,false,1.5); speckle(g,W,H,900,.05,true,1.5);
  const cx=W/2; let gr;
  // round body : darker toward the sides and the back
  for(let x=0;x<W;x++){ const d=Math.abs(x-cx)/(W/2); g.fillStyle=`rgba(40,18,10,${Math.pow(d,1.6)*.32})`; g.fillRect(x,0,1,H); }
  gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,230,200,.06)'); gr.addColorStop(.75,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(40,18,10,.25)'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  const dk=(a)=>`rgba(60,25,12,${a})`, lt=(a)=>`rgba(255,225,190,${a})`;
  // collarbones + neck pit
  g.strokeStyle=dk(.35); g.lineWidth=2; for(const k of[-1,1]){ g.beginPath(); g.moveTo(cx+k*3,9); g.quadraticCurveTo(cx+k*18,4,cx+k*34,8); g.stroke(); }
  g.fillStyle=dk(.35); g.beginPath(); g.ellipse(cx,7,4,3,0,0,7); g.fill();
  // pecs : light mass + dark lower fold
  for(const k of[-1,1]){ gr=g.createRadialGradient(cx+k*18,24,2,cx+k*18,28,24); gr.addColorStop(0,lt(.22)); gr.addColorStop(1,lt(0)); g.fillStyle=gr; g.fillRect(cx+k*18-26,2,52,52);
    g.strokeStyle=dk(.55); g.lineWidth=3.2; g.beginPath(); g.moveTo(cx+k*2,44); g.quadraticCurveTo(cx+k*22,50,cx+k*38,32); g.stroke();
    g.strokeStyle=dk(.2); g.lineWidth=6; g.beginPath(); g.moveTo(cx+k*4,47); g.quadraticCurveTo(cx+k*22,53,cx+k*38,36); g.stroke();
    g.fillStyle=mixHex(s,0x5a2a1a,.45); g.beginPath(); g.ellipse(cx+k*20,37,2.6,2.2,0,0,7); g.fill(); }
  g.strokeStyle=dk(.4); g.lineWidth=2; g.beginPath(); g.moveTo(cx,12); g.lineTo(cx,46); g.stroke();
  // abs : 3 rows x 2
  for(let r=0;r<3;r++) for(const k of[-1,1]){ const x=cx+k*9, y=58+r*17; gr=g.createRadialGradient(x,y,1,x,y,10); gr.addColorStop(0,lt(.2)); gr.addColorStop(1,lt(0)); g.fillStyle=gr; g.fillRect(x-11,y-9,22,18);
    g.strokeStyle=dk(.4); g.lineWidth=1.8; g.beginPath(); g.moveTo(cx+k*2,y+8); g.quadraticCurveTo(cx+k*10,y+10,cx+k*17,y+6); g.stroke(); }
  g.strokeStyle=dk(.45); g.lineWidth=2.2; g.beginPath(); g.moveTo(cx,50); g.lineTo(cx,108); g.stroke();
  // obliques : the V toward the belt
  for(const k of[-1,1]){ g.strokeStyle=dk(.4); g.lineWidth=2.6; g.beginPath(); g.moveTo(cx+k*26,60); g.quadraticCurveTo(cx+k*24,95,cx+k*8,124); g.stroke();
    g.strokeStyle=dk(.2); g.lineWidth=2; for(let i=0;i<3;i++){ g.beginPath(); g.moveTo(cx+k*28,52+i*10); g.lineTo(cx+k*40,46+i*10); g.stroke(); } }
  g.fillStyle=dk(.6); g.beginPath(); g.ellipse(cx,106,2.2,3,0,0,7); g.fill();
  // lats + back : spine and shoulder blades (back = both ends of the canvas)
  for(const x0 of[0,W]){ g.strokeStyle=dk(.35); g.lineWidth=2.4; g.beginPath(); g.moveTo(x0,8); g.lineTo(x0,120); g.stroke();
    for(const k of[-1,1]){ const bx=x0+k*20; if(bx<-30||bx>W+30) continue; g.strokeStyle=dk(.3); g.lineWidth=3; g.beginPath(); g.moveTo(bx-k*8,14); g.quadraticCurveTo(bx+k*10,22,bx+k*2,46); g.stroke(); } }
  for(const k of[-1,1]){ g.strokeStyle=dk(.25); g.lineWidth=4; g.beginPath(); g.moveTo(cx+k*44,24); g.quadraticCurveTo(cx+k*54,60,cx+k*46,100); g.stroke(); }
  if(o.chestHair){ g.fillStyle=hx(hair); g.globalAlpha=.35; for(let i=0;i<500;i++){ const a=Math.random()*6.28, r=Math.random(); const x=cx+Math.cos(a)*r*22, y=30+Math.sin(a)*r*12+(Math.random()<.4?Math.random()*70:0); if(Math.abs(x-cx)>4+Math.max(0,40-(y-30))*.5&&y>46) continue; g.fillRect(x,y,1,2); } g.globalAlpha=1; }
  // dirt : you live in the Low
  for(let i=0;i<14;i++){ g.fillStyle=`rgba(50,35,20,${.06+Math.random()*.1})`; g.beginPath(); g.ellipse(Math.random()*W,30+Math.random()*H,6+Math.random()*16,4+Math.random()*10,Math.random()*3,0,7); g.fill(); }
}); }
function limbSkinTex(s){ return ctex('limb|'+s,64,64,(g,W,H)=>{ g.fillStyle=hx(s); g.fillRect(0,0,W,H); for(let x=0;x<W;x++){ const d=Math.abs(x-W/2)/(W/2); g.fillStyle=`rgba(40,18,10,${Math.pow(d,1.5)*.28})`; g.fillRect(x,0,1,H); }
  speckle(g,W,H,500,.06,false,1.2); for(let i=0;i<4;i++){ g.fillStyle='rgba(50,35,20,.12)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,4+Math.random()*8,6+Math.random()*10,0,0,7); g.fill(); } },true); }
// burlap / jute, with a torn hem (alpha) when torn=true
function burlapTex(c,torn=false,key=''){ return ctex(['burlap',c,torn?1:0,key].join('|'),128,128,(g,W,H)=>{ g.fillStyle=hx(c); g.fillRect(0,0,W,H);
  for(let y=0;y<H;y+=4){ g.fillStyle='rgba(0,0,0,.16)'; g.fillRect(0,y,W,1.6); } for(let x=0;x<W;x+=4){ g.fillStyle='rgba(255,230,180,.1)'; g.fillRect(x,0,1.6,H); }
  for(let i=0;i<900;i++){ g.fillStyle=Math.random()<.5?'rgba(0,0,0,.18)':'rgba(255,235,190,.12)'; g.fillRect(Math.random()*W,Math.random()*H,2+Math.random()*3,1); }
  folds(g,W,H,8,.2); for(let i=0;i<7;i++){ g.fillStyle=`rgba(40,28,14,${.12+Math.random()*.2})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,5+Math.random()*12,4+Math.random()*9,0,0,7); g.fill(); }
  // patches + stitches
  for(let i=0;i<2;i++){ const x=10+Math.random()*(W-40), y=10+Math.random()*(H-50), w=14+Math.random()*12, h=12+Math.random()*10; g.fillStyle=shade(c,.75+Math.random()*.4); g.fillRect(x,y,w,h); stitchRect(g,x+1,y+1,w-2,h-2,'rgba(30,20,10,.6)'); }
  if(torn){ g.globalCompositeOperation='destination-out'; g.beginPath(); g.moveTo(0,H); let x=0; while(x<=W){ g.lineTo(x,H-4-Math.random()*26); x+=3+Math.random()*6; g.lineTo(x,H-Math.random()*6); x+=2+Math.random()*4; } g.lineTo(W,H); g.closePath(); g.fill();
    for(let i=0;i<3;i++){ g.beginPath(); g.ellipse(Math.random()*W,H*.45+Math.random()*H*.3,2+Math.random()*3,2+Math.random()*4,0,0,7); g.fill(); } g.globalCompositeOperation='source-over';
    g.strokeStyle='rgba(200,170,110,.6)'; g.lineWidth=1; for(let i=0;i<40;i++){ const x=Math.random()*W, y=H-30+Math.random()*24; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y+4+Math.random()*6); g.stroke(); } }
}); }
// tunic / dress bodice / robe torso
function tunicTex(o){ const c=o.topC??0x6a5a44, t=o.top; return ctex(['tunic',t,c,o.trim??'',o.belt??''].join('|'),256,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,o.fab||'twill',c); folds(g,W,H,16,.18); const cx=W/2;
  for(let x=0;x<W;x++){ const d=Math.abs(x-cx)/(W/2); g.fillStyle=`rgba(0,0,0,${Math.pow(d,2)*.18})`; g.fillRect(x,0,1,H); }
  if(t==='dress'){ g.fillStyle=shade(c,.7); g.beginPath(); g.moveTo(cx-28,0); g.lineTo(cx+28,0); g.lineTo(cx+20,H*.75); g.lineTo(cx-20,H*.75); g.fill(); drawFabric(g,cx-14,0,28,26,'cotton',0xd8ccb0); }
  // laced V neck
  g.fillStyle=t==='robe'?'rgba(0,0,0,.4)':hx(o.skin??0xc08a62); g.beginPath(); g.moveTo(cx-12,0); g.lineTo(cx+12,0); g.lineTo(cx,30); g.closePath(); g.fill();
  if(t!=='robe'){ g.strokeStyle='#2a1a0e'; g.lineWidth=1.4; for(let i=0;i<4;i++){ const y=4+i*6, w=10-i*2.2; g.beginPath(); g.moveTo(cx-w,y); g.lineTo(cx+w,y+5); g.moveTo(cx+w,y); g.lineTo(cx-w,y+5); g.stroke(); } }
  if(o.trim){ g.fillStyle=hx(o.trim); g.fillRect(0,0,W,4); g.fillRect(cx-2,30,4,H-30); }
  // belt
  if(t!=='dress'){ const by=H-18; g.fillStyle=hx(o.belt??0x2a1a10); g.fillRect(0,by,W,10); g.fillStyle='rgba(255,255,255,.08)'; g.fillRect(0,by,W,2); g.fillStyle='#8a7a50'; g.fillRect(cx-6,by-1,12,12); g.fillStyle=hx(o.belt??0x2a1a10); g.fillRect(cx-3,by+2,6,6);
    g.fillStyle='#3a2a1a'; g.fillRect(cx+30,by+8,14,16); stitchRect(g,cx+30,by+8,14,16,'rgba(0,0,0,.5)'); }
  speckle(g,W,H,300,.12,false,2); for(let i=0;i<5;i++){ g.fillStyle=`rgba(60,45,25,${.08+Math.random()*.12})`; g.beginPath(); g.ellipse(Math.random()*W,H*.3+Math.random()*H*.7,5+Math.random()*10,4+Math.random()*7,0,0,7); g.fill(); }
}); }
function clothLimbTex(c,fab='twill'){ return ctex('climb|'+c+'|'+fab,64,64,(g,W,H)=>{ drawFabric(g,0,0,W,H,fab,c); folds(g,W,H,6,.2); for(let x=0;x<W;x++){ const d=Math.abs(x-W/2)/(W/2); g.fillStyle=`rgba(0,0,0,${Math.pow(d,2)*.2})`; g.fillRect(x,0,1,H); } },true); }
// skirt / robe / tunic hem (open cone around the hips). torn = ragged hem
function skirtTex(c,fab='twill',torn=false){ return ctex(['skirt',c,fab,torn?1:0].join('|'),256,128,(g,W,H)=>{ drawFabric(g,0,0,W,H,fab,c); for(let i=0;i<22;i++){ const x=Math.random()*W; const gr=g.createLinearGradient(x-5,0,x+5,0); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(.5,'rgba(0,0,0,.22)'); gr.addColorStop(1,'rgba(255,255,255,.05)'); g.fillStyle=gr; g.fillRect(x-5,0,10,H); }
  g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,H-6,W,6); g.fillStyle='rgba(60,40,20,.3)'; g.fillRect(0,H-20,W,14);
  if(torn){ g.globalCompositeOperation='destination-out'; g.beginPath(); g.moveTo(0,H); let x=0; while(x<=W){ g.lineTo(x,H-3-Math.random()*16); x+=4+Math.random()*7; g.lineTo(x,H-Math.random()*4); x+=2+Math.random()*4; } g.lineTo(W,H); g.closePath(); g.fill(); g.globalCompositeOperation='source-over'; }
}); }
// plate armour (guards)
function plateTex(tone=0x8a8c94,tabard=0x5a1018){ return ctex('plate|'+tone+'|'+tabard,256,128,(g,W,H)=>{ const cx=W/2;
  for(let x=0;x<W;x++){ const d=Math.abs(((x/W*2+.5)%1)-.5)*2; const k=.55+.6*Math.pow(1-d,2); g.fillStyle=shade(tone,k); g.fillRect(x,0,1,H); }
  for(let y=0;y<H;y+=22){ g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(0,y,W,2); g.fillStyle='rgba(255,255,255,.18)'; g.fillRect(0,y+2,W,1); for(let x=6;x<W;x+=16){ g.fillStyle='#d8d8d0'; g.beginPath(); g.arc(x,y+6,1.6,0,7); g.fill(); } }
  for(let i=0;i<30;i++){ g.fillStyle=`rgba(${pick(['110,60,20','80,40,15'])},${Math.random()*.25})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,3+Math.random()*10,2+Math.random()*8,0,0,7); g.fill(); }
  // tabard with the old lord's tower
  g.fillStyle=hx(tabard); g.fillRect(cx-26,18,52,H-18); g.fillStyle='rgba(0,0,0,.2)'; folds(g,W,H,6,.2); g.strokeStyle='#c8a040'; g.lineWidth=2; g.strokeRect(cx-23,21,46,H-24);
  g.fillStyle='#c8a040'; g.fillRect(cx-8,46,16,32); g.fillRect(cx-12,40,6,8); g.fillRect(cx-3,40,6,8); g.fillRect(cx+6,40,6,8);
}); }
function metalLimbTex(tone=0x8a8c94){ return ctex('mlimb|'+tone,64,64,(g,W,H)=>{ for(let x=0;x<W;x++){ const d=Math.abs(x-W/2)/(W/2); g.fillStyle=shade(tone,.5+.7*Math.pow(1-d,2)); g.fillRect(x,0,1,H); } for(let y=0;y<H;y+=16){ g.fillStyle='rgba(0,0,0,.4)'; g.fillRect(0,y,W,2); } speckle(g,W,H,300,.15,false,1.5); },true); }
// the SDF sacred mantle (a creature-size cloak)
function mantleTex(){ return ctex('mantle',256,256,(g,W,H)=>{ drawFabric(g,0,0,W,H,'fur',FABRICS.fur.c); folds(g,W,H,20,.25);
  g.fillStyle='#d8ccb0'; g.fillRect(0,0,W,22); drawFabric(g,0,0,W,22,'cotton',0xd8ccb0); g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(0,22,W,3);
  drawSDF(g,W/2,H*.48,96,'#efe9df',1.5); g.fillStyle='#efe9df'; g.font='700 12px "Courier New",monospace'; g.textAlign='center'; g.fillText('SACRED · N°'+String(PIECE_NO||1).padStart(3,'0'),W/2,H*.68);
  g.globalCompositeOperation='destination-out'; g.beginPath(); g.moveTo(0,H); let x=0; while(x<=W){ g.lineTo(x,H-4-Math.random()*20); x+=5+Math.random()*8; g.lineTo(x,H-Math.random()*5); x+=3; } g.lineTo(W,H); g.closePath(); g.fill(); g.globalCompositeOperation='source-over'; }); }

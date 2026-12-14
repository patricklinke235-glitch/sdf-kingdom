// ===================== 01b TEX : procedural textures (fabrics, faces, hair, clothes, SDF pieces, grime)
const TEXC={};
function ctex(key,w,h,draw,rep){ if(TEXC[key]) return TEXC[key]; const t=canvasTex(w,h,draw); if(rep){ t.wrapS=t.wrapT=THREE.RepeatWrapping; } return TEXC[key]=t; }
const hx=c=>'#'+new THREE.Color(c).getHexString();
const shade=(c,k)=>'#'+new THREE.Color(c).multiplyScalar(k).getHexString();
const mixHex=(a,b,t)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),t).getHexString();
function speckle(g,W,H,n,a,light,s=1.5){ for(let i=0;i<n;i++){ g.fillStyle=light?`rgba(255,255,255,${Math.random()*a})`:`rgba(0,0,0,${Math.random()*a})`; g.fillRect(Math.random()*W,Math.random()*H,1+Math.random()*s,1+Math.random()*s); } }
const lumOf=c=>{ const k=new THREE.Color(c); return k.r*.3+k.g*.59+k.b*.11; };
const inkFor=c=>lumOf(c)>.45?'#2b2926':'#efe9df';

// ---------- fabric patterns (drawn into any canvas region)
function drawFabric(g,x0,y0,W,H,fab,col){
  const c=col??(FABRICS[fab]?FABRICS[fab].c:0x888888);
  g.save(); g.beginPath(); g.rect(x0,y0,W,H); g.clip(); g.translate(x0,y0);
  if(col!==null){ g.fillStyle=hx(c); g.fillRect(0,0,W,H); }
  switch(fab){
    case 'denim': {
      for(let i=-H;i<W;i+=2.5){ g.strokeStyle=`rgba(255,255,255,${.05+Math.random()*.07})`; g.lineWidth=1; g.beginPath(); g.moveTo(i,0); g.lineTo(i+H*.55,H); g.stroke(); }
      speckle(g,W,H,W*H/10,.16,true,1); speckle(g,W,H,W*H/12,.14,false,1);
      for(let i=0;i<5;i++){ const gr=g.createRadialGradient(Math.random()*W,Math.random()*H,2,Math.random()*W,Math.random()*H,W*.4); gr.addColorStop(0,'rgba(255,255,255,.08)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
      break; }
    case 'flannel': {
      const dk=shade(c,.32), lt=mixHex(c,0xf0e6d0,.55), s=Math.max(16,W/8);
      g.globalAlpha=.55; g.fillStyle=dk; for(let x=0;x<W;x+=s) g.fillRect(x,0,s*.38,H); for(let y=0;y<H;y+=s) g.fillRect(0,y,W,s*.38);
      g.globalAlpha=.5; g.fillStyle=lt; for(let x=s*.6;x<W;x+=s) g.fillRect(x,0,1.5,H); for(let y=s*.6;y<H;y+=s) g.fillRect(0,y,W,1.5);
      g.globalAlpha=1; speckle(g,W,H,W*H/8,.12,true,1); speckle(g,W,H,W*H/10,.12,false,1); break; }
    case 'fleece': {
      for(let i=0;i<W*H/40;i++){ g.fillStyle=Math.random()<.5?`rgba(255,255,255,${Math.random()*.08})`:`rgba(0,0,0,${Math.random()*.1})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,2+Math.random()*5,2+Math.random()*4,Math.random()*3,0,7); g.fill(); }
      speckle(g,W,H,W*H/18,.18,true,2); break; }
    case 'corduroy': {
      for(let x=0;x<W;x+=4){ g.fillStyle='rgba(0,0,0,.28)'; g.fillRect(x,0,1.4,H); g.fillStyle='rgba(255,255,255,.1)'; g.fillRect(x+2.2,0,1,H); }
      speckle(g,W,H,W*H/14,.1,false,1); break; }
    case 'nylon': {
      const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,'rgba(255,255,255,.16)'); gr.addColorStop(.35,'rgba(255,255,255,0)'); gr.addColorStop(.6,'rgba(255,255,255,.12)'); gr.addColorStop(1,'rgba(0,0,0,.1)'); g.fillStyle=gr; g.fillRect(0,0,W,H);
      g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=1; g.setLineDash([3,2]); const s=Math.max(14,W/6); for(let y=s/2;y<H;y+=s){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }
      g.setLineDash([]); for(let y=s/2;y<H;y+=s){ g.fillStyle='rgba(255,255,255,.1)'; g.fillRect(0,y-s*.35,W,s*.2); } break; }
    case 'fur': {
      for(let i=0;i<W*H/2.5;i++){ const x=Math.random()*W, y=Math.random()*H, l=3+Math.random()*6, a=Math.PI/2+(Math.random()-.5)*.9; const k=.7+Math.random()*.6;
        g.strokeStyle=shade(c,k); g.globalAlpha=.55; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); g.stroke(); }
      g.globalAlpha=1; break; }
    case 'leather': {
      for(let i=0;i<W*H/6;i++){ g.fillStyle=`rgba(0,0,0,${Math.random()*.12})`; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,.6+Math.random()*1.2,0,7); g.fill(); }
      g.strokeStyle='rgba(0,0,0,.25)'; g.lineWidth=1; for(let i=0;i<6;i++){ let x=Math.random()*W, y=Math.random()*H; g.beginPath(); g.moveTo(x,y); for(let k=0;k<5;k++){ x+=(Math.random()-.5)*14; y+=Math.random()*10; g.lineTo(x,y); } g.stroke(); }
      const gr=g.createLinearGradient(0,0,W,0); gr.addColorStop(.2,'rgba(255,255,255,0)'); gr.addColorStop(.45,'rgba(255,240,220,.14)'); gr.addColorStop(.7,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); break; }
    case 'spore': { // Glowcap felt : matted purple fibres with little glowing spores in it
      for(let i=0;i<W*H/5;i++){ g.fillStyle=Math.random()<.5?`rgba(255,200,255,${Math.random()*.08})`:`rgba(10,0,20,${Math.random()*.14})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,1+Math.random()*2.5,.6+Math.random()*1.4,Math.random()*3,0,7); g.fill(); }
      for(let i=0;i<W*H/90;i++){ const x=Math.random()*W, y=Math.random()*H, r=.8+Math.random()*1.8; const gr=g.createRadialGradient(x,y,0,x,y,r*2.4); gr.addColorStop(0,Math.random()<.6?'rgba(240,170,255,.95)':'rgba(140,240,255,.9)'); gr.addColorStop(1,'rgba(200,120,255,0)'); g.fillStyle=gr; g.fillRect(x-r*2.4,y-r*2.4,r*4.8,r*4.8); }
      break; }
    case 'silk': {
      for(let i=0;i<4;i++){ const gr=g.createLinearGradient(0,0,W,H*.6); const o=Math.random()*.6; gr.addColorStop(o,'rgba(255,255,255,0)'); gr.addColorStop(o+.12,'rgba(255,255,255,.22)'); gr.addColorStop(o+.25,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
      speckle(g,W,H,W*H/30,.05,false,1); break; }
    case 'knit': {
      const cw=5; for(let x=0;x<W;x+=cw) for(let y=0;y<H;y+=4){ g.strokeStyle='rgba(0,0,0,.25)'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+cw/2,y+3); g.lineTo(x+cw,y); g.stroke(); g.fillStyle='rgba(255,255,255,.07)'; g.fillRect(x+1,y+1,1,2); }
      break; }
    case 'twill': {
      for(let i=-H;i<W;i+=3){ g.strokeStyle=`rgba(0,0,0,${.05+Math.random()*.05})`; g.lineWidth=1; g.beginPath(); g.moveTo(i,0); g.lineTo(i+H*.4,H); g.stroke(); }
      speckle(g,W,H,W*H/14,.1,false,1); break; }
    case 'camo': {
      const cols=['#4d5a3a','#6b6a44','#2f3526','#7a6a4a'];
      for(let i=0;i<W*H/90;i++){ g.fillStyle=cols[i%4]; g.beginPath(); const x=Math.random()*W, y=Math.random()*H; for(let k=0;k<7;k++){ const a=k/7*Math.PI*2, r=6+Math.random()*9; g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.7); } g.fill(); }
      speckle(g,W,H,W*H/12,.12,false,1); break; }
    default: { // cotton
      for(let y=0;y<H;y+=2){ g.fillStyle=`rgba(0,0,0,${.02+Math.random()*.03})`; g.fillRect(0,y,W,1); }
      speckle(g,W,H,W*H/12,.1,false,1); speckle(g,W,H,W*H/20,.08,true,1); }
  }
  g.restore();
}
// soft wrinkles so clothes don't look painted on
function folds(g,W,H,n=10,a=.12){ for(let i=0;i<n;i++){ const x=Math.random()*W, y=Math.random()*H, l=10+Math.random()*30, an=(Math.random()-.5)*1.2+Math.PI/2;
  const gr=g.createLinearGradient(x-4,y,x+4,y); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(.5,`rgba(0,0,0,${a})`); gr.addColorStop(1,'rgba(255,255,255,0)');
  g.save(); g.translate(x,y); g.rotate(an); g.fillStyle=gr; g.fillRect(-l/2,-3,l,6); g.restore(); } }
// the stretched serif SDF logo
function drawSDF(g,cx,cy,h,col,stretch=1.5){ g.save(); g.fillStyle=col; g.textAlign='center'; g.textBaseline='middle'; g.font=`700 ${Math.round(h/stretch)}px Tinos,"Times New Roman",serif`; g.translate(cx,cy); g.scale(1,stretch); g.fillText('SDF',0,0); g.restore(); }
function stitchRect(g,x,y,w,h,col='rgba(240,230,210,.55)'){ g.save(); g.strokeStyle=col; g.lineWidth=1; g.setLineDash([2.5,2]); g.strokeRect(x,y,w,h); g.restore(); }

// square fabric texture (sleeves, legs, bags)
function fabTex(fab,col,clean){ return ctex(`fab|${fab}|${col}|${clean?1:0}`,128,128,(g,W,H)=>{ drawFabric(g,0,0,W,H,fab,col); folds(g,W,H,6,.1); if(!clean) speckle(g,W,H,120,.12,false,2); },true); }

// ---------- materials cache
const _tm={};
function texMat(key,tex,o={}){ if(_tm[key]) return _tm[key]; const m=o.phong?new THREE.MeshPhongMaterial({map:tex,shininess:o.phong,specular:0x2a2a2a,side:THREE.DoubleSide,flatShading:true,alphaTest:o.alpha?.5:0}):new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide,flatShading:true,alphaTest:o.alpha?.5:0}); return _tm[key]=m; }
const SHINY={leather:40,nylon:55,silk:70};
function pieceMat(key,tex,fab){ return texMat('piece|'+key,tex,{phong:SHINY[fab]}); }
const skinMat=c=>MC(c);

// ---------- faces (painted on the head sphere : front of the face is at u=.25)
const EYES=['#4a2e1a','#3a2412','#5a3a1e','#2c4a6e','#3f5f3a','#6b4a2a'];
function faceTex(o){
  const key=['face',o.skin,o.hair,o.hairStyle,o.eye,o.beard,o.female?1:0,o.age||0].join('|');
  return ctex(key,256,128,(g,W,H)=>{
    const hairC=o.hair??0x2a1d14, fx=64;
    g.fillStyle=hx(o.skin); g.fillRect(0,0,W,H);
    speckle(g,W,H,2200,.05,false,1.5); speckle(g,W,H,900,.04,true,1.5);
    for(let x=0;x<W;x++){ const d=Math.abs((((x/W-.25)%1)+1.5)%1-.5)*2; g.fillStyle=`rgba(50,25,15,${d*.2})`; g.fillRect(x,0,1,H); }
    let gr=g.createLinearGradient(0,H*.68,0,H); gr.addColorStop(0,'rgba(50,25,15,0)'); gr.addColorStop(1,'rgba(50,25,15,.38)'); g.fillStyle=gr; g.fillRect(0,H*.68,W,H*.32);
    // cheeks + forehead light
    for(const s of[-1,1]){ gr=g.createRadialGradient(fx+s*20,76,1,fx+s*20,76,12); gr.addColorStop(0,o.female?'rgba(200,80,70,.16)':'rgba(170,70,60,.1)'); gr.addColorStop(1,'rgba(200,80,70,0)'); g.fillStyle=gr; g.fillRect(fx+s*20-12,64,24,24); }
    gr=g.createRadialGradient(fx,40,2,fx,40,26); gr.addColorStop(0,'rgba(255,240,220,.12)'); gr.addColorStop(1,'rgba(255,240,220,0)'); g.fillStyle=gr; g.fillRect(fx-26,14,52,52);
    // eyes
    for(const s of[-1,1]){ const ex=fx+s*14.5, ey=61;
      gr=g.createRadialGradient(ex,ey-1,1,ex,ey-1,11); gr.addColorStop(0,'rgba(60,30,20,.3)'); gr.addColorStop(1,'rgba(60,30,20,0)'); g.fillStyle=gr; g.fillRect(ex-12,ey-12,24,24);
      g.fillStyle='#e6ded2'; g.beginPath(); g.ellipse(ex,ey,6.2,2.7,0,0,7); g.fill();
      g.save(); g.beginPath(); g.ellipse(ex,ey,6.2,2.7,0,0,7); g.clip();
      g.fillStyle=o.eye||'#4a2e1a'; g.beginPath(); g.arc(ex+s*.4,ey+.2,2.7,0,7); g.fill(); g.fillStyle='#0d0a08'; g.beginPath(); g.arc(ex+s*.4,ey+.2,1.2,0,7); g.fill();
      g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(ex-7,ey-3,14,1.4); g.restore();
      g.fillStyle='rgba(255,255,255,.85)'; g.fillRect(ex+s*.4-1.5,ey-1.4,1,1);
      g.strokeStyle='rgba(25,12,8,.95)'; g.lineWidth=o.female?1.7:1.2; g.beginPath(); g.ellipse(ex,ey+.4,6.6,3.1,0,Math.PI*1.04,Math.PI*1.96); g.stroke();
      g.strokeStyle='rgba(70,35,25,.32)'; g.lineWidth=1; g.beginPath(); g.ellipse(ex,ey+.2,6.4,3.2,0,Math.PI*.12,Math.PI*.88); g.stroke();
      g.strokeStyle='rgba(70,35,25,.25)'; g.beginPath(); g.ellipse(ex,ey-2.2,6.4,2.2,0,Math.PI*1.1,Math.PI*1.9); g.stroke();
      // brow
      const bc=hairC===0xe8e2d6?0x8a847a:hairC; g.strokeStyle=hx(bc); g.lineCap='round'; g.lineWidth=o.female?1.7:2.6; g.globalAlpha=.9;
      g.beginPath(); g.moveTo(fx+s*6.5,55.5); g.quadraticCurveTo(fx+s*14,o.gang?54.5:51.2,fx+s*22,54.5); g.stroke(); g.globalAlpha=1; }
    // nose
    g.strokeStyle='rgba(80,40,25,.28)'; g.lineWidth=2; g.beginPath(); g.moveTo(fx-3.2,60); g.quadraticCurveTo(fx-4,68,fx-5,73); g.stroke();
    g.strokeStyle='rgba(255,235,215,.16)'; g.beginPath(); g.moveTo(fx+1,60); g.lineTo(fx+1.4,71); g.stroke();
    g.fillStyle='rgba(60,25,15,.55)'; for(const s of[-1,1]){ g.beginPath(); g.ellipse(fx+s*2.8,75,1.5,.9,0,0,7); g.fill(); }
    g.strokeStyle='rgba(80,40,25,.3)'; g.lineWidth=1; g.beginPath(); g.arc(fx,72.5,5,Math.PI*.15,Math.PI*.85); g.stroke();
    // mouth
    const lip=mixHex(o.skin,o.female?0xa83a4a:0x8a4a40,o.female?.55:.38);
    g.fillStyle=lip; g.beginPath(); g.moveTo(fx-8,83.5); g.quadraticCurveTo(fx-3,81.6,fx,82.6); g.quadraticCurveTo(fx+3,81.6,fx+8,83.5); g.quadraticCurveTo(fx,84.8,fx-8,83.5); g.fill();
    g.fillStyle=mixHex(lip,0xffffff,.08); g.beginPath(); g.ellipse(fx,85.6,6.4,2,0,0,7); g.fill();
    g.strokeStyle='rgba(40,15,10,.75)'; g.lineWidth=1; g.beginPath(); g.moveTo(fx-8,83.8); g.quadraticCurveTo(fx,84.9,fx+8,83.8); g.stroke();
    g.fillStyle='rgba(60,25,15,.14)'; g.beginPath(); g.ellipse(fx,90,6,2,0,0,7); g.fill();
    // jaw shadow
    g.strokeStyle='rgba(60,30,20,.16)'; g.lineWidth=3; g.beginPath(); g.ellipse(fx,80,25,18,0,Math.PI*.15,Math.PI*.85); g.stroke();
    if(o.age>1){ g.strokeStyle='rgba(70,35,25,.25)'; g.lineWidth=1; for(const s of[-1,1]){ g.beginPath(); g.moveTo(fx+s*7,76); g.quadraticCurveTo(fx+s*10,81,fx+s*9,86); g.stroke(); } g.beginPath(); g.moveTo(fx-9,47); g.lineTo(fx+9,47); g.stroke(); }
    // beard
    if(!o.female&&o.beard){ const bc=hx(hairC);
      for(let i=0;i<(o.beard==='full'?2600:1100);i++){ const x=fx+(Math.random()-.5)*58, y=66+Math.random()*34; const dx=(x-fx)/29, dy=(y-90)/16;
        if(dx*dx+dy*dy>1&&y>74) continue; if(y<74&&Math.abs(x-fx)<22) continue; if(Math.abs(x-fx)<10&&y>80.5&&y<88.5) continue; if(o.beard!=='full'&&y<77&&Math.abs(x-fx)>6) continue;
        g.fillStyle=bc; g.globalAlpha=o.beard==='full'?.55:.22; g.fillRect(x,y,1.2,1.6); }
      g.globalAlpha=1; if(o.beard!=='stubble'){ g.fillStyle=bc; g.globalAlpha=.7; g.beginPath(); g.ellipse(fx,80,8.5,1.8,0,0,7); g.fill(); g.globalAlpha=1; } }
    // hair painted on the skull
    if(o.hairStyle!=='bald'){
      const long=o.hairStyle==='long'||o.hairStyle==='bun'||o.hairStyle==='afro';
      const hy=x=>{ const d=Math.abs((((x/W-.25)%1)+1.5)%1-.5)*2; return (o.hairStyle==='mohawk'?16:26)+(long?60:50)*Math.pow(d,1.35)-(d<.18&&o.female?2:0); };
      g.fillStyle=hx(hairC); g.beginPath(); g.moveTo(0,0); for(let x=0;x<=W;x+=2) g.lineTo(x,hy(x)); g.lineTo(W,0); g.closePath(); g.fill();
      if(o.hairStyle==='mohawk'){ g.fillStyle=hx(o.skin); g.globalAlpha=.85; for(let x=0;x<=W;x+=2){ const d=Math.abs((((x/W-.25)%1)+1.5)%1-.5)*2; if(d>.25&&d<.75) g.fillRect(x,0,2,hy(x)); } g.globalAlpha=1; speckle(g,W,30,300,.2,false); }
      for(let i=0;i<1600;i++){ const x=Math.random()*W, y=Math.random()*hy(x); g.strokeStyle=Math.random()<.5?'rgba(0,0,0,.22)':'rgba(255,255,255,.1)'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y+3+Math.random()*5); g.stroke(); }
      for(let x=0;x<W;x+=1.5){ const y=hy(x); g.strokeStyle=hx(hairC); g.globalAlpha=.5; g.beginPath(); g.moveTo(x,y-2); g.lineTo(x+(Math.random()-.5)*2,y+Math.random()*3); g.stroke(); } g.globalAlpha=1;
      if(!o.female&&!long){ g.fillStyle=hx(hairC); for(const ex of [0,W-4,124]) g.fillRect(ex,hy(ex),4,10); }
    } else { speckle(g,W,40,500,.08,false,1); gr=g.createLinearGradient(0,0,0,30); gr.addColorStop(0,'rgba(255,255,255,.14)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,W,30); }
  });
}
function hairTex(c,style){ return ctex(`hair|${c}|${style}`,128,64,(g,W,H)=>{ g.fillStyle=hx(c); g.fillRect(0,0,W,H);
  if(style==='afro'){ for(let i=0;i<900;i++){ g.strokeStyle=Math.random()<.5?'rgba(0,0,0,.3)':'rgba(255,255,255,.1)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random()*2,0,5); g.stroke(); } }
  else for(let i=0;i<1400;i++){ const x=Math.random()*W, y=Math.random()*H; g.strokeStyle=Math.random()<.55?'rgba(0,0,0,.25)':'rgba(255,255,255,.12)'; g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*2,y+5+Math.random()*9); g.stroke(); } },true); }

// ---------- everyday clothes (torso uses a lathe : u wraps around with the front at u=.5, v goes up)
function shirtTex(o){
  const t=o.top||'tee', c=mute(o.shirt), key=['shirt',t,c,o.inner??'',o.print??''].join('|');
  return ctex(key,256,128,(g,W,H)=>{
    const fab=t==='plaid'?'flannel':t==='camo'?'camo':t==='jacket'?(o.jfab||'twill'):(t==='hoodie'||t==='track')?'fleece':'cotton';
    drawFabric(g,0,0,W,H,fab,c); folds(g,W,H,14,.14);
    const cx=W/2;
    if(t==='jacket'){ const ic=mute(o.inner??0x2b2b2b); drawFabric(g,cx-15,0,30,H,'cotton',ic); g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(cx-16,0,3,H); g.fillRect(cx+13,0,3,H);
      g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,0,W,7); for(let y=4;y<H;y+=3){ g.fillStyle='rgba(190,190,190,.5)'; g.fillRect(cx+13.5,y,2,1.2); } stitchRect(g,cx-60,H*.5,26,18,'rgba(0,0,0,.3)'); stitchRect(g,cx+34,H*.5,26,18,'rgba(0,0,0,.3)'); }
    else if(t==='track'){ g.fillStyle='rgba(255,255,255,.75)'; g.fillRect(W*.25-3,0,2,H); g.fillRect(W*.25+1,0,2,H); g.fillRect(W*.75-3,0,2,H); g.fillRect(W*.75+1,0,2,H); g.fillStyle='rgba(30,30,30,.6)'; g.fillRect(cx-1,0,2,H); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,0,W,6); }
    else if(t==='polo'){ g.fillStyle=shade(c,.8); g.fillRect(cx-5,0,10,30); g.fillStyle='#ddd'; g.beginPath(); g.arc(cx,10,1.6,0,7); g.arc(cx,20,1.6,0,7); g.fill(); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,0,W,6); }
    else if(t==='hoodie'){ g.fillStyle='rgba(0,0,0,.12)'; g.beginPath(); g.moveTo(cx-30,H*.68); g.lineTo(cx+30,H*.68); g.lineTo(cx+36,H-8); g.lineTo(cx-36,H-8); g.fill(); stitchRect(g,cx-33,H*.68,66,H*.32-8,'rgba(0,0,0,.25)'); }
    else { // tee / long / tank : crew neck + maybe a print
      g.strokeStyle='rgba(0,0,0,.28)'; g.lineWidth=3; g.beginPath(); g.ellipse(cx,0,18,8,0,0,Math.PI); g.stroke();
      if(o.print===1){ g.fillStyle=inkFor(c); g.globalAlpha=.55; g.fillRect(cx-22,H*.28,44,5); g.fillRect(cx-16,H*.28+9,32,3); g.globalAlpha=1; }
      if(o.print===2){ g.strokeStyle=inkFor(c); g.globalAlpha=.5; g.lineWidth=3; g.beginPath(); g.arc(cx,H*.4,14,0,7); g.stroke(); g.globalAlpha=1; }
      if(o.print===3){ g.fillStyle=shade(c,.75); for(let y=8;y<H;y+=12) g.fillRect(0,y,W,5); } }
    g.fillStyle='rgba(0,0,0,.2)'; g.fillRect(0,H-5,W,5);
    g.fillStyle='rgba(0,0,0,.14)'; g.fillRect(W*.25-1,0,1.5,H); g.fillRect(W*.75-1,0,1.5,H);
    for(let i=0;i<3;i++){ g.fillStyle=`rgba(70,55,30,${Math.random()*.12})`; g.beginPath(); g.ellipse(Math.random()*W,H*.4+Math.random()*H*.5,4+Math.random()*8,3+Math.random()*5,0,0,7); g.fill(); }
  });
}
function sleeveFab(o){ const t=o.top||'tee'; return t==='plaid'?'flannel':t==='camo'?'camo':t==='jacket'?(o.jfab||'twill'):(t==='hoodie'||t==='track')?'fleece':'cotton'; }
function sleeveTex(o){ const t=o.top||'tee', c=mute(o.shirt); return ctex(`sleeve|${t}|${c}`,128,128,(g,W,H)=>{ drawFabric(g,0,0,W,H,sleeveFab(o),c); folds(g,W,H,8,.14);
  if(t==='track'){ g.fillStyle='rgba(255,255,255,.75)'; g.fillRect(W*.75-3,0,2,H); g.fillRect(W*.75+1,0,2,H); } g.fillStyle='rgba(0,0,0,.2)'; g.fillRect(0,H-4,W,4); },true); }
function pantsTex(o){ const t=o.bottom||'jeans', c=t==='jeans'?(o.pants??0x34495e):mute(o.pants); return ctex(`pants|${t}|${c}`,128,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,t==='jeans'||t==='jorts'?'denim':t==='track'?'fleece':'twill',c); folds(g,W,H,10,.16);
  if(t==='jeans'||t==='jorts'){ g.strokeStyle='rgba(214,150,60,.6)'; g.lineWidth=1; g.setLineDash([2,2]); for(const u of [.25,.75]){ g.beginPath(); g.moveTo(W*u-2,0); g.lineTo(W*u-2,H); g.stroke(); g.beginPath(); g.moveTo(W*u+2,0); g.lineTo(W*u+2,H); g.stroke(); } g.setLineDash([]);
    const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(255,255,255,.1)'); gr.addColorStop(.4,'rgba(255,255,255,0)'); gr.addColorStop(1,'rgba(0,0,0,.15)'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
  if(t==='track'){ g.fillStyle='rgba(255,255,255,.8)'; for(const u of [.25,.75]){ g.fillRect(W*u-3,0,2,H); g.fillRect(W*u+1,0,2,H); } }
  if(t==='cargo'){ for(const u of [.25,.75]){ g.fillStyle='rgba(0,0,0,.14)'; g.fillRect(W*u-12,H*.35,24,26); stitchRect(g,W*u-12,H*.35,24,26,'rgba(0,0,0,.35)'); } }
  speckle(g,W,H,200,.14,false,2); },true); }

// ---------- SDF pieces : clean fabric + the SDF mark, so they read as the nice thing on a person
function tuqueTex(p,part){ const f=p.fab[0], c=FABRICS[f].c; return ctex(`tuque|${f}|${part}`,256,part==='cuff'?48:128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,f,c); drawFabric(g,0,0,W,H,'knit',null); // knit drawn with a transparent base : redraw the rib only
  if(part==='cuff'){ g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(0,0,W,3); g.fillRect(0,H-3,W,3);
    g.shadowColor='rgba(0,0,0,.45)'; g.shadowOffsetY=1; drawSDF(g,W/2,H*.53,H*.68,inkFor(c),1.5); g.shadowColor='transparent'; } }); }
function balaTex(p){ const f=p.fab[0], c=FABRICS[f].c; return ctex(`bala|${f}`,256,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,f,c); g.globalAlpha=.6; drawFabric(g,0,0,W,H,'knit',null); g.globalAlpha=1;
  drawSDF(g,64,38,13,inkFor(c),1.5);
  g.fillStyle=shade(c,.7); g.beginPath(); g.ellipse(64,61,30,12,0,0,7); g.fill();
  g.clearRect(0,0,0,0); g.save(); g.globalCompositeOperation='destination-out'; g.beginPath(); g.ellipse(64,61,27,9.5,0,0,7); g.fill(); g.restore(); }); }
function hoodieTex(p){ const [a,b]=[p.fab[0],p.fab[1]||p.fab[0]], ca=FABRICS[a].c, cb=FABRICS[b].c; return ctex(`hoodie|${a}|${b}|${p.no}`,256,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,a,ca); folds(g,W,H,10,.12); const cx=W/2;
  // kangaroo pocket in the 2nd fabric
  g.save(); g.beginPath(); g.moveTo(cx-30,H*.64); g.lineTo(cx+30,H*.64); g.lineTo(cx+38,H-9); g.lineTo(cx-38,H-9); g.closePath(); g.clip(); drawFabric(g,cx-40,H*.6,80,H*.4,b,cb); g.restore();
  g.strokeStyle='rgba(0,0,0,.35)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(cx-30,H*.64); g.lineTo(cx+30,H*.64); g.lineTo(cx+38,H-9); g.lineTo(cx-38,H-9); g.closePath(); g.stroke();
  drawSDF(g,cx,H*.38,30,inkFor(ca),1.5);
  g.fillStyle=shade(ca,.75); g.fillRect(0,H-8,W,8); for(let x=0;x<W;x+=3){ g.fillStyle='rgba(0,0,0,.18)'; g.fillRect(x,H-8,1,8); }
  g.fillStyle='rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(cx,0,22,10,0,0,Math.PI); g.fill(); }); }
function shortsTex(p,left){ const [a,b]=[p.fab[0],p.fab[1]||p.fab[0]], ca=FABRICS[a].c; return ctex(`shorts|${a}|${b}|${left?1:0}`,128,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,a,ca); folds(g,W,H,6,.12); drawFabric(g,0,H-10,W,10,b,FABRICS[b].c); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,H-11,W,1.5);
  if(left) drawSDF(g,W*.5,H*.66,18,inkFor(ca),1.5); }); }
function toteTex(p){ const [a,b]=[p.fab[0],p.fab[1]||p.fab[0]], ca=FABRICS[a].c; return ctex(`tote|${a}|${b}|${p.no}`,128,128,(g,W,H)=>{
  drawFabric(g,0,0,W,H,a,ca); drawFabric(g,0,H*.82,W,H*.18,b,FABRICS[b].c); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(0,H*.82-1,W,1.5);
  drawSDF(g,W/2,H*.42,44,inkFor(ca),1.5); g.fillStyle=inkFor(ca); g.font='700 9px "Courier New",monospace'; g.textAlign='center'; g.fillText('N°'+String(p.no||1).padStart(3,'0'),W/2,H*.7);
  stitchRect(g,4,4,W-8,H-8,lumOf(ca)>.45?'rgba(40,30,20,.45)':'rgba(240,230,210,.5)'); }); }

// ---------- city grime
function grimeOverlay(g,W,H,amt=1,ppu=10){
  for(let i=0;i<W*H/40*amt;i++){ g.fillStyle=`rgba(30,25,15,${Math.random()*.1})`; g.fillRect(Math.random()*W,Math.random()*H,2,2); }
  for(let i=0;i<Math.ceil(W/ppu*.8*amt);i++){ const x=Math.random()*W, w=2+Math.random()*ppu*.5, l=H*(.2+Math.random()*.7); const gr=g.createLinearGradient(0,0,0,l); gr.addColorStop(0,'rgba(40,35,25,.28)'); gr.addColorStop(1,'rgba(40,35,25,0)'); g.fillStyle=gr; g.fillRect(x,0,w,l); }
  for(let i=0;i<Math.ceil(W/ppu*.25*amt);i++){ g.fillStyle=`rgba(${Math.random()<.5?'235,225,205':'60,50,40'},${.12+Math.random()*.15})`; g.beginPath(); const x=Math.random()*W, y=Math.random()*H; for(let k=0;k<8;k++){ const a=k/8*Math.PI*2, r=ppu*(.2+Math.random()*.5); g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.7); } g.fill(); }
  g.strokeStyle='rgba(20,15,10,.35)'; g.lineWidth=1; for(let i=0;i<Math.ceil(W/ppu*.2*amt);i++){ let x=Math.random()*W, y=Math.random()*H; g.beginPath(); g.moveTo(x,y); for(let k=0;k<6;k++){ x+=(Math.random()-.5)*ppu*.6; y+=Math.random()*ppu*.5; g.lineTo(x,y); } g.stroke(); }
  const gr=g.createLinearGradient(0,H*.82,0,H); gr.addColorStop(0,'rgba(35,28,18,0)'); gr.addColorStop(1,`rgba(35,28,18,${.35*Math.min(1,amt)})`); g.fillStyle=gr; g.fillRect(0,H*.82,W,H*.18);
}
const TAGS=['BS','RAT','KING','FX BCH','404','NO WAY','DUKE','ZERO','808','LOL','MOTEL','4EVA','OK?','RIP','TOXIK','VEX','NOPE','EAT'];
const SPRAY=['#c8302a','#2a62c8','#e8b62a','#38a040','#d052c0','#141414','#ece6da','#e86a20'];
function drawGraffiti(g,x,y,w,h){
  const word=pick(TAGS), c=pick(SPRAY), c2=pick(SPRAY);
  g.save(); g.translate(x+w/2,y+h/2); g.rotate((Math.random()-.5)*.25);
  const size=fitFont(g,word,w*.95,Math.round(h*.8),'"Arial Black",Impact,sans-serif'); g.font=`italic 900 ${size}px "Arial Black",Impact,sans-serif`; g.textAlign='center'; g.textBaseline='middle';
  g.lineJoin='round'; g.lineWidth=Math.max(2,size*.14); g.strokeStyle=c2; g.globalAlpha=.85; g.strokeText(word,0,0); g.fillStyle=c; g.fillText(word,0,0);
  g.fillStyle=c; for(let i=0;i<5;i++){ const dx=(Math.random()-.5)*w*.8; g.fillRect(dx,size*.3,1.5,size*(.2+Math.random()*.6)); }
  g.restore(); g.globalAlpha=1;
  if(Math.random()<.5){ g.strokeStyle=pick(SPRAY); g.globalAlpha=.7; g.lineWidth=2; g.beginPath(); let px=x+Math.random()*w, py=y+h*.8; g.moveTo(px,py); for(let k=0;k<8;k++){ px+=(Math.random()-.3)*w*.15; py+=(Math.random()-.5)*h*.3; g.lineTo(px,py); } g.stroke(); g.globalAlpha=1; }
}
function grassTex(){ return ctex('grass',256,256,(g,W,H)=>{ g.fillStyle='#5f5f36'; g.fillRect(0,0,W,H);
  for(let i=0;i<70;i++){ g.fillStyle=pick(['rgba(130,110,60,.45)','rgba(70,80,40,.45)','rgba(95,78,55,.5)','rgba(140,125,80,.35)']); g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,8+Math.random()*30,6+Math.random()*20,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<5000;i++){ const x=Math.random()*W, y=Math.random()*H; g.strokeStyle=pick(['rgba(160,140,80,.5)','rgba(60,70,35,.5)','rgba(110,100,55,.5)']); g.lineWidth=1; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(Math.random()-.5)*3,y-2-Math.random()*4); g.stroke(); }
},true); }
function asphaltTex(lines){ return ctex('asph|'+lines,128,lines?512:128,(g,W,H)=>{ g.fillStyle='#3c3b3e'; g.fillRect(0,0,W,H);
  speckle(g,W,H,W*H/3,.18,true,1.5); speckle(g,W,H,W*H/3,.25,false,1.5);
  for(let i=0;i<3;i++){ g.fillStyle=`rgba(${Math.random()<.5?'20,20,22':'80,78,74'},.35)`; g.fillRect(Math.random()*W*.7,Math.random()*H*.8,8+Math.random()*W*.4,10+Math.random()*30); }
  for(let i=0;i<4;i++){ g.fillStyle='rgba(10,10,12,.35)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,3+Math.random()*9,2+Math.random()*6,Math.random()*3,0,7); g.fill(); }
  g.strokeStyle='rgba(15,15,15,.6)'; g.lineWidth=1; for(let i=0;i<6;i++){ let x=Math.random()*W, y=Math.random()*H; g.beginPath(); g.moveTo(x,y); for(let k=0;k<7;k++){ x+=(Math.random()-.5)*12; y+=(Math.random()-.5)*14; g.lineTo(x,y); } g.stroke(); }
  if(lines){ for(let y=8;y<H*.5;y+=4){ if(Math.random()<.8){ g.fillStyle=`rgba(190,160,60,${.45+Math.random()*.3})`; g.fillRect(W/2-2,y,4,4); } }
    for(let y=0;y<H;y+=3){ if(Math.random()<.7){ g.fillStyle=`rgba(200,195,180,${.3+Math.random()*.3})`; g.fillRect(3,y,2,3); g.fillRect(W-5,y,2,3); } } }
},true); }
function concreteTex(){ return ctex('concrete',128,128,(g,W,H)=>{ g.fillStyle='#8b8780'; g.fillRect(0,0,W,H);
  speckle(g,W,H,3000,.15,false,1.5); speckle(g,W,H,1500,.12,true,1.5);
  for(let i=0;i<6;i++){ g.fillStyle=`rgba(40,35,25,${.1+Math.random()*.15})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,3+Math.random()*10,2+Math.random()*7,Math.random()*3,0,7); g.fill(); }
  for(let i=0;i<12;i++){ g.fillStyle='rgba(30,30,30,.4)'; g.beginPath(); g.arc(Math.random()*W,Math.random()*H,1+Math.random(),0,7); g.fill(); }
  g.strokeStyle='rgba(45,40,35,.5)'; g.lineWidth=1.5; for(let i=0;i<=2;i++){ g.beginPath(); g.moveTo(i*64,0); g.lineTo(i*64,H); g.stroke(); g.beginPath(); g.moveTo(0,i*64); g.lineTo(W,i*64); g.stroke(); }
  g.strokeStyle='rgba(30,28,25,.45)'; g.lineWidth=1; for(let i=0;i<3;i++){ let x=Math.random()*W, y=Math.random()*H; g.beginPath(); g.moveTo(x,y); for(let k=0;k<6;k++){ x+=(Math.random()-.5)*16; y+=(Math.random()-.5)*16; g.lineTo(x,y); } g.stroke(); }
},true); }
function chainTex(){ return ctex('chain',64,64,(g,W,H)=>{ g.clearRect(0,0,W,H); g.strokeStyle='rgba(170,172,170,.95)'; g.lineWidth=1.6; for(let i=-W;i<W*2;i+=10){ g.beginPath(); g.moveTo(i,0); g.lineTo(i+H,H); g.stroke(); g.beginPath(); g.moveTo(i+H,0); g.lineTo(i,H); g.stroke(); } },true); }

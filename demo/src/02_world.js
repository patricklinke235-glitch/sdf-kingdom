// ===================== 02 WORLD : Fixe Beach (one small poor neighbourhood + the beach street) : grimy version
const RW=12;                         // road width
const VX=[-110,-30,50], OCEAN_X=100; // north-south streets
const HZ=[-75,0,75];                 // east-west streets
const WORLD={x0:-138,x1:158,z0:-104,z1:104};
const solids=[];   // AABB {x0,x1,z0,z1,h}
const pillars=[];  // circles {x,z,r}
const POI={};      // named places (door points)
const DUMPSTERS=[];
const DOORS=[];    // every door point (nothing gets dumped in front of a door)
function solid(x0,z0,x1,z1,h=10){ const s={x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),h}; solids.push(s); return s; }
const hexs=c=>'#'+c.toString(16).padStart(6,'0');
const FACE={s:{nx:0,nz:1,ry:0},n:{nx:0,nz:-1,ry:Math.PI},e:{nx:1,nz:0,ry:Math.PI/2},w:{nx:-1,nz:0,ry:-Math.PI/2}};
const XS=[...VX,OCEAN_X];
// where things are NOT allowed : roads, sidewalk walking lines, doors, walls
function onRoad(x,z,m=0){ for(const vx of XS) if(Math.abs(x-vx)<RW/2+m&&z>WORLD.z0-5&&z<WORLD.z1+5) return true; for(const hz of HZ) if(Math.abs(z-hz)<RW/2+m&&x<OCEAN_X) return true; return false; }
function railDist(x,z){ let d=1e9; for(const vx of VX) for(const s of[-1,1]) d=Math.min(d,Math.abs(x-(vx+s*7.6))); d=Math.min(d,Math.abs(x-(OCEAN_X-7.6)),Math.abs(x-(OCEAN_X+RW/2+3)));
  if(x<92.4) for(const hz of HZ) for(const s of[-1,1]) d=Math.min(d,Math.abs(z-(hz+s*7.6))); return d; }
function inSolid(x,z,m=0){ for(const s of solids) if(x>s.x0-m&&x<s.x1+m&&z>s.z0-m&&z<s.z1+m) return true; return false; }
function freeSpot(x,z,r=.5,{rail=1.1,door=2.6,road=.3}={}){
  if(onRoad(x,z,road)) return false; if(rail&&railDist(x,z)<rail+r) return false; if(inSolid(x,z,r)) return false;
  for(const p of pillars) if(Math.hypot(x-p.x,z-p.z)<p.r+r+.2) return false; for(const d of DOORS) if(Math.hypot(x-d.x,z-d.z)<door) return false; return true; }

// ---------- ground, roads, blocks
{ const t=grassTex().clone(); t.needsUpdate=true; t.repeat.set(60,60); flat(1200,1200,TM({map:t}),0,-.02,0); }
function texPlane(w,d,tex,rx,rz,x,y,z,o={}){ const t=tex.clone(); t.needsUpdate=true; t.repeat.set(rx,rz); const m=flat(w,d,TM({map:t,...o}),x,y,z); return m; }
function road(x0,z0,x1,z1,vertical){
  const w=x1-x0, d=z1-z0, len=vertical?d:w;
  const t=asphaltTex(true).clone(); t.needsUpdate=true; t.repeat.set(1,len/24);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(vertical?w:d,vertical?d:w),TM({map:t}));
  m.rotation.x=-Math.PI/2; if(!vertical) m.rotation.z=Math.PI/2; m.position.set((x0+x1)/2,.02,(z0+z1)/2); m.receiveShadow=true; scene.add(m);
}
for(const x of VX) road(x-RW/2,WORLD.z0,x+RW/2,WORLD.z1,true);
road(OCEAN_X-RW/2,WORLD.z0,OCEAN_X+RW/2,WORLD.z1,true);
for(const z of HZ) road(WORLD.x0,z-RW/2,OCEAN_X-RW/2,z+RW/2,false);
for(const x of XS) for(const z of HZ){ const m=texPlane(RW,RW,asphaltTex(false),1.5,1.5,x,.03,z); m.renderOrder=1; }
// worn zebra crossings
const zebra=canvasTex(128,32,(g,W,H)=>{ g.clearRect(0,0,W,H); for(let i=0;i<8;i++){ g.fillStyle='rgba(215,210,195,.75)'; g.fillRect(i*16+3,0,9,H); } g.globalCompositeOperation='destination-out'; for(let i=0;i<400;i++){ g.fillStyle=`rgba(0,0,0,${Math.random()*.9})`; g.fillRect(Math.random()*W,Math.random()*H,2+Math.random()*4,2+Math.random()*3); } });
const zebraMat=TM({map:zebra,transparent:true});
for(const x of XS) for(const z of HZ){
  for(const s of [-1,1]){ flat(RW-2,2.4,zebraMat,x,.04,z+s*(RW/2+1.2)); const b=flat(RW-2,2.4,zebraMat,x+s*(RW/2+1.2),.04,z); b.rotation.z=Math.PI/2; }
}
// block slabs (sidewalks)
const COLS=[WORLD.x0,...VX,OCEAN_X], ROWS=[WORLD.z0,...HZ,WORLD.z1];
const BLOCKS=[];
for(let c=0;c<COLS.length-1;c++) for(let r=0;r<ROWS.length-1;r++){
  const x0=COLS[c]+(c>0?RW/2:0), x1=COLS[c+1]-RW/2, z0=ROWS[r]+(r>0?RW/2:0), z1=ROWS[r+1]-(r<ROWS.length-2?RW/2:0);
  const t=concreteTex().clone(); t.needsUpdate=true; t.repeat.set((x1-x0)/4,(z1-z0)/4);
  const side=M(0x8a857c);
  const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,.22,z1-z0),[side,side,TM({map:t}),side,side,side]);
  m.position.set((x0+x1)/2,.11,(z0+z1)/2); m.receiveShadow=true; scene.add(m);
  BLOCKS.push({x0,x1,z0,z1,c,r});
}
function lawn(x0,z0,x1,z1){ texPlane(x1-x0,z1-z0,grassTex(),(x1-x0)/12,(z1-z0)/12,(x0+x1)/2,.235,(z0+z1)/2); }
function asphalt(x0,z0,x1,z1){ texPlane(x1-x0,z1-z0,asphaltTex(false),(x1-x0)/5,(z1-z0)/5,(x0+x1)/2,.235,(z0+z1)/2); }

// ---------- beach & sea (grey sand, dull water)
const sandTex=canvasTex(128,128,(g,W,H)=>{ g.fillStyle='#b9a983'; g.fillRect(0,0,W,H); for(let i=0;i<1400;i++){ g.fillStyle=`rgba(${Math.random()<.5?'70,60,45':'230,220,195'},${Math.random()*.18})`; g.fillRect(Math.random()*W,Math.random()*H,2,2);} for(let i=0;i<6;i++){ g.fillStyle='rgba(60,55,40,.25)'; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,4+Math.random()*10,2+Math.random()*5,Math.random()*3,0,7); g.fill(); } });
sandTex.wrapS=sandTex.wrapT=THREE.RepeatWrapping; sandTex.repeat.set(12,40);
const sand=flat(60,230,TM({map:sandTex}),OCEAN_X+RW/2+30,.06,0);
const seaTex=canvasTex(256,256,(g,W,H)=>{ g.fillStyle='#2f5a60'; g.fillRect(0,0,W,H); for(let i=0;i<60;i++){ g.fillStyle=`rgba(20,40,40,${Math.random()*.25})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,10+Math.random()*30,4+Math.random()*10,0,0,7); g.fill(); } g.strokeStyle='rgba(200,210,200,.22)'; g.lineWidth=2; for(let i=0;i<14;i++){ const y=Math.random()*H, x=Math.random()*W; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+15,y-5,x+30,y); g.stroke(); } });
seaTex.wrapS=seaTex.wrapT=THREE.RepeatWrapping; seaTex.repeat.set(30,30);
const sea=flat(700,700,new THREE.MeshPhongMaterial({map:seaTex,shininess:70,specular:0x445555,transparent:true,opacity:.96}),152+350,.1,0);
const foam=flat(3,230,new THREE.MeshBasicMaterial({color:0xb8b8a8,transparent:true,opacity:.6}),152,.12,0);
// boardwalk : grey, weathered, missing boards
const boardTex=canvasTex(64,64,(g,W,H)=>{ g.fillStyle='#7d7160'; g.fillRect(0,0,W,H); for(let i=0;i<4;i++){ g.fillStyle=`rgba(${Math.random()<.5?'40,30,20':'150,140,120'},.25)`; g.fillRect(0,i*16+2,W,13); } g.fillStyle='rgba(20,15,10,.6)'; for(let i=0;i<4;i++) g.fillRect(0,i*16,W,2); speckle(g,W,H,400,.2,false); if(Math.random()<1) { g.fillStyle='#171310'; g.fillRect(W*.3,32,W*.4,14); } });
boardTex.wrapS=boardTex.wrapT=THREE.RepeatWrapping; boardTex.repeat.set(1,60);
mk(new THREE.BoxGeometry(4,.3,208),TM({map:boardTex}),OCEAN_X+RW/2+3,.15,0);

// ---------- facade textures : dirty walls, graffiti, boarded / broken windows; windows never under doors or signs
function facadeTex(wu,hu,o){
  const ppu=Math.min(14,340/Math.max(wu,hu)); const W=Math.max(32,Math.round(wu*ppu)), H=Math.max(32,Math.round(hu*ppu));
  const st={}; const floors=o.floors, fh=H/floors, cols=Math.max(1,o.cols), cw=W/cols, grime=o.grime??1;
  const res=(o.reserve||[]).map(r=>({x0:r.u0*W/wu,x1:r.u1*W/wu,y0:H-r.y1*H/hu,y1:H-r.y0*H/hu}));
  const hit=(x,y,w,h)=>res.some(r=>x<r.x1&&x+w>r.x0&&y<r.y1&&y+h>r.y0);
  const roll=k=>st[k]||(st[k]=(()=>{ const r=Math.random(); const bad=o.motel?1.4:1; return r<.08*grime*bad?'board':r<.15*grime*bad?'broken':Math.random()<.42?'lit':'dark'; })());
  const draw=(g,em)=>{
    g.fillStyle=em?'#000':hx(dirty(o.wall,1.08)); g.fillRect(0,0,W,H);
    if(!em){
      speckle(g,W,H,W*H/25,.08,false,2); speckle(g,W,H,W*H/50,.06,true,2);
      if(o.stripe){ g.fillStyle='rgba(225,215,195,.25)'; for(let f=1;f<floors;f++) g.fillRect(0,H-f*fh-ppu*.2,W,ppu*.4); g.fillRect(0,0,W,ppu*.5); }
      grimeOverlay(g,W,H,grime*(o.stains?1.5:1),ppu);
      const nt=o.tags??Math.round(W/ppu/7*grime); for(let i=0;i<nt;i++){ const w=ppu*(2.2+Math.random()*2.6), h=ppu*(.8+Math.random()*.8); const x=Math.random()*(W-w), y=H-fh*.15-h-Math.random()*Math.min(fh*.5,ppu*1.2); if(!hit(x,y,w,h)) drawGraffiti(g,x,y,w,h); }
    }
    if(o.cols) for(let f=0;f<floors;f++) for(let c=0;c<cols;c++){
      if(f===0&&o.ground) continue;
      const k=f*100+c;
      if(o.motel&&c%2===0){ const x=c*cw+cw*.25, y=H-(f+1)*fh+fh*.18, w=cw*.5, h=fh*.78; if(hit(x,y,w,h)) continue; if(em) continue;
        g.fillStyle=o.doorC||'#3b4e5a'; g.fillRect(x,y,w,h); g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(x,y,w,h*.08); g.fillStyle='rgba(220,210,190,.55)'; g.fillRect(x+w*.3,y+h*.12,w*.4,h*.08);
        g.fillStyle='#a08a40'; g.beginPath(); g.arc(x+w*.8,y+h*.55,ppu*.1,0,7); g.fill(); if(Math.random()<.3){ g.strokeStyle='rgba(20,15,10,.6)'; g.lineWidth=1; g.beginPath(); g.moveTo(x+w*.2,y+h*.3); g.lineTo(x+w*.5,y+h*.6); g.lineTo(x+w*.3,y+h*.9); g.stroke(); } continue; }
      const x=c*cw+cw*.2, y=H-(f+1)*fh+fh*.24, w=cw*.6, h=fh*.48;
      if(hit(x-ppu*.2,y-ppu*.2,w+ppu*.4,h+ppu*.4)) continue;
      const s=roll(k);
      if(em){ if(s==='lit'){ g.fillStyle=o.motel?'#c87aa0':(Math.random()<.2?'#9fb4c8':'#e8c890'); g.fillRect(x,y,w,h); g.fillStyle='rgba(0,0,0,.4)'; if(Math.random()<.5) g.fillRect(x,y,w,h*.45); } continue; }
      g.fillStyle=hx(dirty(0xd8d2c4)); g.fillRect(x-ppu*.14,y-ppu*.14,w+ppu*.28,h+ppu*.28);
      if(s==='board'){ g.fillStyle='#8a6e48'; g.fillRect(x,y,w,h); g.strokeStyle='rgba(40,25,10,.5)'; g.lineWidth=1; for(let i=1;i<4;i++){ g.beginPath(); g.moveTo(x,y+h*i/4); g.lineTo(x+w,y+h*i/4); g.stroke(); } g.fillStyle='#6e5634'; g.save(); g.translate(x+w/2,y+h/2); g.rotate(.5); g.fillRect(-w*.6,-ppu*.12,w*1.2,ppu*.24); g.rotate(-1); g.fillRect(-w*.6,-ppu*.12,w*1.2,ppu*.24); g.restore(); continue; }
      g.fillStyle=s==='lit'?'#4a5560':'#2e383f'; g.fillRect(x,y,w,h);
      if(s==='broken'){ g.fillStyle='#0c0e10'; g.beginPath(); g.moveTo(x+w*.3,y+h*.2); g.lineTo(x+w*.7,y+h*.35); g.lineTo(x+w*.55,y+h*.8); g.lineTo(x+w*.2,y+h*.6); g.fill(); g.strokeStyle='rgba(220,225,225,.55)'; g.lineWidth=1; for(let i=0;i<5;i++){ g.beginPath(); g.moveTo(x+w*.45,y+h*.5); g.lineTo(x+Math.random()*w,y+Math.random()*h); g.stroke(); } }
      else { g.fillStyle='rgba(200,210,215,.12)'; g.beginPath(); g.moveTo(x+w*.1,y+h); g.lineTo(x+w*.35,y); g.lineTo(x+w*.5,y); g.lineTo(x+w*.25,y+h); g.fill();
        if(Math.random()<.45){ g.fillStyle=pick(['rgba(200,190,160,.75)','rgba(150,60,50,.6)','rgba(90,110,130,.6)','rgba(220,215,200,.7)']); g.fillRect(x,y,w,h*(.3+Math.random()*.5)); }
        if(Math.random()<.15){ g.fillStyle='rgba(235,230,215,.75)'; g.fillRect(x+w*.15,y+h*.2,w*.3,h*.35); } }
      g.fillStyle=hx(dirty(0xd8d2c4)); g.fillRect(x+w/2-ppu*.05,y,ppu*.1,h);
      g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(x-ppu*.2,y+h+ppu*.14,w+ppu*.4,ppu*.18);
      if(f>0&&Math.random()<.13*grime){ const ax=x+w*.15, ay=y+h+ppu*.35; g.fillStyle='#9a978e'; g.fillRect(ax,ay,w*.7,ppu*.6); g.fillStyle='rgba(0,0,0,.3)'; for(let i=0;i<5;i++) g.fillRect(ax+w*.08+i*w*.12,ay+ppu*.1,1,ppu*.4); const gr=g.createLinearGradient(0,ay,0,ay+ppu*2.5); gr.addColorStop(0,'rgba(100,60,25,.45)'); gr.addColorStop(1,'rgba(100,60,25,0)'); g.fillStyle=gr; g.fillRect(ax+w*.3,ay+ppu*.6,ppu*.3,ppu*2.5); }
    }
    if(o.ground){
      const y=H-fh+fh*.16, h=fh*.6; let segs=[[W*.06,W*.94]];
      for(const r of res){ if(!(y<r.y1&&y+h>r.y0)) continue; const nx=[]; for(const [a,b] of segs){ if(r.x1<=a||r.x0>=b){ nx.push([a,b]); continue; } if(r.x0-a>ppu*.6) nx.push([a,r.x0]); if(b-r.x1>ppu*.6) nx.push([r.x1,b]); } segs=nx; }
      for(const [x0,x1] of segs){
        if(em){ const gr=g.createLinearGradient(0,y,0,y+h); gr.addColorStop(0,'#b8a070'); gr.addColorStop(1,'#4a3c26'); g.fillStyle=gr; g.fillRect(x0,y,x1-x0,h); if(o.goods){ g.fillStyle='rgba(0,0,0,.55)'; for(let i=0;i<Math.floor((x1-x0)/(ppu*1.1));i++) g.fillRect(x0+ppu*.4+i*ppu*1.1,y+h*.45,ppu*.7,h*.5); } if(o.bars){ g.fillStyle='rgba(0,0,0,.8)'; for(let bx=x0+ppu*.3;bx<x1;bx+=ppu*.35) g.fillRect(bx,y,ppu*.06,h); } g.fillStyle='rgba(0,0,0,.5)'; g.fillRect(x0,y,x1-x0,ppu*.12); continue; }
        g.fillStyle=hx(dirty(0xb8b2a4)); g.fillRect(x0-ppu*.18,y-ppu*.18,x1-x0+ppu*.36,h+ppu*.36);
        g.fillStyle=o.shopGlass||'#34454c'; g.fillRect(x0,y,x1-x0,h);
        if(o.goods){ for(let i=0;i<Math.floor((x1-x0)/(ppu*1.1));i++){ g.fillStyle=o.goods[i%o.goods.length]; g.globalAlpha=.55; const gx=x0+ppu*.4+i*ppu*1.1; g.fillRect(gx,y+h*.45,ppu*.7,h*.5); } g.globalAlpha=1; }
        g.fillStyle='rgba(200,210,215,.14)'; for(let i=0;i<3;i++){ const gx=x0+(x1-x0)*(.1+i*.3); g.beginPath(); g.moveTo(gx,y+h); g.lineTo(gx+ppu*.8,y); g.lineTo(gx+ppu*1.2,y); g.lineTo(gx+ppu*.4,y+h); g.fill(); }
        if(Math.random()<.8){ g.fillStyle='#e8e0c8'; const px=x0+Math.random()*(x1-x0-ppu*1.4); g.fillRect(px,y+h*.15,ppu*1.2,ppu*.8); g.fillStyle='#a02020'; g.font=`900 ${Math.round(ppu*.32)}px Arial`; g.fillText(pick(['CASH ONLY','SALE','NO ATM','OPEN','HELP WANTED']),px+ppu*.08,y+h*.15+ppu*.5); }
        if(o.bars){ g.fillStyle='rgba(30,30,30,.8)'; for(let bx=x0+ppu*.3;bx<x1;bx+=ppu*.35) g.fillRect(bx,y,ppu*.06,h); }
        speckle(g,x1,y+h,0,0); }
    }
  };
  const map=canvasTex(W,H,g=>draw(g,false)), em=canvasTex(W,H,g=>draw(g,true));
  return {map,em};
}
function facadeMat(t,emColor=0xffc890){ const m=TM({map:t.map,emissive:new THREE.Color(emColor),emissiveMap:t.em,emissiveIntensity:0}); GLOW.push(m); return m; }

// gable roof prism (old shingles)
const shingleTex=canvasTex(64,64,(g,W,H)=>{ g.fillStyle='#777'; g.fillRect(0,0,W,H); for(let y=0;y<H;y+=8) for(let x=(y/8)%2*8;x<W;x+=16){ g.fillStyle=`rgba(0,0,0,${.1+Math.random()*.2})`; g.fillRect(x,y,15,7); } g.fillStyle='rgba(0,0,0,.35)'; for(let y=7;y<H;y+=8) g.fillRect(0,y,W,1); speckle(g,W,H,300,.2,false); });
shingleTex.wrapS=shingleTex.wrapT=THREE.RepeatWrapping; shingleTex.repeat.set(3,3);
function gableRoof(w,d,rh,face,color,x,y,z){
  const ridgeX=(face==='s'||face==='n'); const W=(ridgeX?w:d)+1, D=(ridgeX?d:w)+1.2;
  const sh=new THREE.Shape(); sh.moveTo(-D/2,0); sh.lineTo(D/2,0); sh.lineTo(0,rh); sh.lineTo(-D/2,0);
  const geo=new THREE.ExtrudeGeometry(sh,{depth:W,bevelEnabled:false}); geo.translate(0,0,-W/2); if(ridgeX) geo.rotateY(Math.PI/2);
  return mk(geo,TM({map:shingleTex,color:dirty(color,1.2)}),x,y,z);
}
function awning(x,y,z,w,face,c1,c2){
  const t=canvasTex(128,32,(g,W,H)=>{ for(let i=0;i<8;i++){ g.fillStyle=i%2?c1:c2; g.fillRect(i*16,0,16,H);} g.fillStyle='rgba(120,110,90,.35)'; g.fillRect(0,0,W,H); speckle(g,W,H,500,.25,false,2); g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(0,H-5,W,5); g.clearRect(W*.6,H-9,14,9); });
  const F=FACE[face]; const tm=TM({map:t,transparent:true,alphaTest:.5}); const a=new THREE.Mesh(new THREE.BoxGeometry(w,.08,2.2),[M(0xdddddd),M(0xdddddd),tm,M(0xbbbbbb),tm,M(0xdddddd)]);
  a.castShadow=true; a.position.set(x+F.nx*1.05,y,z+F.nz*1.05); a.rotation.y=F.ry; a.rotateX(.32); scene.add(a); return a;
}

// ---------- building
function building(o){
  const {x,z,w,d,h}=o, face=o.face||'s', F=FACE[face];
  const floors=o.floors||Math.max(1,Math.round(h/3.6));
  const frontW=(face==='s'||face==='n')?w:d, sideW=(face==='s'||face==='n')?d:w;
  const dOff=o.doorOff||0, dW=o.glassDoor?1.8:1.3, dH=2.45;
  const reserve=[];
  if(o.door!==false) reserve.push({u0:frontW/2+dOff-dW/2-.35,u1:frontW/2+dOff+dW/2+.35,y0:0,y1:dH+.4});
  let sw,sh,sy; if(o.sign){ const s=o.sign; sw=s.w||Math.min(frontW*.8,13); sh=s.h||1.7; sy=s.y||Math.min(h-1,(h/floors)+.4+sh/2); reserve.push({u0:frontW/2+(s.off||0)-sw/2-.3,u1:frontW/2+(s.off||0)+sw/2+.3,y0:sy-sh/2-.3,y1:sy+sh/2+.3}); }
  const base={wall:o.wall,floors,stripe:o.stripe,stains:o.stains,motel:o.motel,doorC:o.doorC,grime:o.grime,bars:o.bars,tags:o.tags};
  const colW=o.colW||4;
  const fT=facadeTex(frontW,h,{...base,cols:o.noWin?0:Math.max(1,Math.round(frontW/colW)),ground:!!o.shop,goods:o.goods,shopGlass:o.shopGlass,reserve});
  const sT=facadeTex(sideW,h,{...base,motel:false,cols:o.noWin?0:Math.max(1,Math.round(sideW/(colW+1)))});
  const bT=facadeTex(frontW,h,{...base,motel:false,tags:2,cols:o.noWin?0:Math.max(1,Math.round(frontW/(colW+1)))});
  const fm=facadeMat(fT,o.emC), sm=facadeMat(sT,o.emC), bm=facadeMat(bT,o.emC), top=M(o.roofC||darker(o.wall,.6));
  const idx={s:[4,5,0,1],n:[5,4,0,1],e:[0,1,4,5],w:[1,0,4,5]}[face];
  const mats=[sm,sm,top,top,sm,sm]; mats[idx[0]]=fm; mats[idx[1]]=bm;
  if(o.sideRes) for(const [k,r] of Object.entries(o.sideRes)){ const i={px:0,nx:1,pz:4,nz:5}[k]; mats[i]=facadeMat(facadeTex(sideW,h,{...base,motel:false,cols:Math.max(1,Math.round(sideW/(colW+1))),reserve:r}),o.emC); }
  const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats); body.position.set(x,h/2,z); body.castShadow=body.receiveShadow=true; scene.add(body);
  if(o.roof==='gable') gableRoof(w,d,o.rh||2.6,face,o.roofC||0x6a4a3a,x,h,z);
  else {
    const trim=o.trim||darker(o.wall,.7);
    box(w+.5,.55,d+.5,trim,x,h+.27,z);
    if(h>5&&!o.clean){ box(1.8,1,1.4,0x8a8c8e,x+w*.22,h+.9,z-d*.15); if(w>14) box(1.4,.8,1.2,0x7a7c7e,x-w*.25,h+.8,z+d*.2);
      if(rnd()<.6){ const dish=cyl(.5,.05,.2,0x9a9a96,x-w*.3,h+1.1,z-d*.3,scene,10); dish.rotation.x=.9; }
      if(rnd()<.4){ for(let i=0;i<3;i++) box(.08,RS(.6,1.4),.08,0x5a5650,x+RS(-w*.4,w*.4),h+.9,z+RS(-d*.4,d*.4)); } }
  }
  const fx=x+F.nx*(w/2), fz=z+F.nz*(d/2), tx=F.nz, tz=-F.nx;
  const dx=fx+tx*dOff, dz=fz+tz*dOff;
  if(o.door!==false){
    const fr=box(dW+.3,dH+.15,.16,0x5a5650,dx+F.nx*.04,dH/2+.07,dz+F.nz*.04); fr.rotation.y=F.ry;
    const door=box(dW,dH,.12,dirty(o.doorColor||0x5a3a24,.9),dx+F.nx*.1,dH/2,dz+F.nz*.1); door.rotation.y=F.ry;
    if(o.glassDoor){ const gl=box(dW-.4,dH-.8,.04,new THREE.MeshPhongMaterial({color:0x2a3438,shininess:80,specular:0x556066}),0,.15,.07,door); gl.castShadow=false; }
    else { box(dW-.3,.05,.02,0x2a2622,0,.3,.07,door); box(dW-.3,.05,.02,0x2a2622,0,-.5,.07,door); }
    sph(.05,0xa08a50,dW*.36,-.05,.1,door);
    const step=box(dW+.9,.16,.8,0x6e6a62,dx+F.nx*.45,.3,dz+F.nz*.45); step.rotation.y=F.ry;
  }
  if(o.sign){
    const s=o.sign;
    const m=sign(s.text,sw,sh,s); place(m,fx+tx*(s.off||0)+F.nx*.2,sy,fz+tz*(s.off||0)+F.nz*.2,F.ry);
    if(!s.neon){ const back=box(sw+.3,sh+.3,.15,s.frameC||0x2b2926,fx+tx*(s.off||0)+F.nx*.12,sy,fz+tz*(s.off||0)+F.nz*.12); back.rotation.y=F.ry; }
  }
  if(o.awning) awning(dx,(h/floors)*.85,dz,Math.min(frontW*.85,o.awningW||frontW*.85),face,o.awning[0],o.awning[1]);
  solid(x-w/2,z-d/2,x+w/2,z+d/2,h);
  const door={x:dx+F.nx*2.2,z:dz+F.nz*2.2,face,ry:F.ry};
  if(o.door!==false) DOORS.push({x:dx+F.nx*1.2,z:dz+F.nz*1.2});
  return {body,door,fx,fz,F};
}
function house(x,z,face,wall,roofC,o={}){
  const w=o.w||12, d=o.d||10, h=o.h||4.4;
  return building({x,z,w,d,h,face,wall,roof:'gable',roofC,floors:o.floors||1,colW:3.6,doorColor:o.doorColor||pickS([0x3a4e65,0x6a3434,0x2f4d3b,0x5a3a24]),door:o.door,doorOff:o.doorOff,stains:o.stains,sideRes:o.sideRes,grime:o.grime});
}

// ---------- props
const DEADLAMP=TM({color:0x6a6656});
function palm(x,z,s=1){
  if(onRoad(x,z,-.4)||railDist(x,z)<1.2||inSolid(x,z,1)){ console.warn('palm skipped (street / walkway / wall)',x,z); return null; }
  const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  const dir=rnd()*Math.PI*2, bend=RS(.15,.35); let px=0,pz=0,py=0;
  for(let i=0;i<6;i++){ const seg=cyl(.22*s*(1-i*.06),.27*s*(1-i*.06),1.4*s,i%2?0x6e5a45:0x5e4c3a,px,py+.7*s,pz,g,8); seg.rotation.z=Math.cos(dir)*bend*i*.12; seg.rotation.x=Math.sin(dir)*bend*i*.12; px+=Math.sin(dir)*bend*i*.12*1.4*s*.5; pz+=Math.cos(dir)*bend*i*.12*1.4*s*.5; py+=1.33*s; }
  const top=new THREE.Group(); top.position.set(px,py,pz); g.add(top);
  for(let i=0;i<9;i++){ const a=i/9*Math.PI*2+RS(-.2,.2); const lp=new THREE.Group(); lp.rotation.y=a; top.add(lp); const dead=rnd()<.35;
    const leaf=mk(new THREE.SphereGeometry(1,8,5),dead?0x7a6440:(i%2?0x4a5a30:0x55622f),0,dead?-.9*s:-.25*s,(dead?1.0:1.5)*s,lp); leaf.scale.set(.38*s,.07*s,1.7*s); leaf.rotation.x=dead?1.2:.45; }
  for(let i=0;i<3;i++) sph(.18*s,0x4a3a22,Math.cos(i*2.1)*.3*s,-.25*s,Math.sin(i*2.1)*.3*s,top);
  pillars.push({x,z,r:.42*s}); return g;
}
function lamp(x,z,ry=0){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; scene.add(g); const dead=rnd()<.28;
  cyl(.1,.14,6.2,0x4a4a46,0,3.1,0,g,8); box(.14,.14,1.6,0x4a4a46,0,6.15,.75,g); const head=mk(new THREE.BoxGeometry(.6,.25,.9),dead?DEADLAMP:LAMP,0,6,1.45,g); if(dead) head.rotation.x=.25;
  pillars.push({x,z,r:.18}); return g;
}
function hydrant(x,z){ const g=new THREE.Group(); g.position.set(x,.22,z); scene.add(g); cyl(.2,.24,.7,0x8a2a22,0,.35,0,g,10); sph(.2,0x8a2a22,0,.72,0,g); cyl(.08,.08,.5,0x7a241e,0,.45,0,g,8).rotation.z=Math.PI/2; pillars.push({x,z,r:.25}); }
function bench(x,z,ry=0){ const g=new THREE.Group(); g.position.set(x,.22,z); g.rotation.y=ry; scene.add(g); const wt=boardTex.clone(); wt.needsUpdate=true; wt.repeat.set(1,1); const wood=TM({map:wt,color:0x9a8a70}); mk(new THREE.BoxGeometry(2.4,.12,.7),wood,0,.55,0,g); const bk=mk(new THREE.BoxGeometry(2.4,.6,.1),wood,0,.95,-.32,g); if(rnd()<.6) bk.rotation.x=-.15; for(const s of[-1,1]) box(.1,.55,.6,0x3a3a36,s*1.05,.27,0,g); pillars.push({x,z,r:.6}); }
function trashcan(x,z){ const g=new THREE.Group(); g.position.set(x,.22,z); scene.add(g); cyl(.35,.3,1,0x3f4a40,0,.5,0,g,12); cyl(.38,.38,.08,0x2e3830,0,1.02,0,g,12);
  for(let i=0;i<2;i++){ const b=sph(.28,0x1c1c1e,RS(-.12,.12),1.15+i*.18,RS(-.12,.12),g); b.scale.set(1,.75,1); } pillars.push({x,z,r:.38}); return g; }
function hedge(x0,z0,x1,z1,h=1.1){ const w=Math.abs(x1-x0)||.9, d=Math.abs(z1-z0)||.9; const m=rbox(w,h,d,.35,0x3a4a2a,(x0+x1)/2,.22+h/2,(z0+z1)/2,scene); m.scale.y=RS(.8,1.05); solid(Math.min(x0,x1)-(w===.9?.45:0),Math.min(z0,z1)-(d===.9?.45:0),Math.max(x0,x1)+(w===.9?.45:0),Math.max(z0,z1)+(d===.9?.45:0),h); }
function fence(x0,z0,x1,z1,c=0xa8a294){ const len=Math.hypot(x1-x0,z1-z0), a=Math.atan2(x1-x0,z1-z0); const g=new THREE.Group(); g.position.set((x0+x1)/2,.22,(z0+z1)/2); g.rotation.y=a; scene.add(g);
  box(.08,.12,len,c,0,.8,0,g); box(.08,.12,len,c,0,.4,0,g); for(let i=0;i<=len/1.2;i++){ if(rnd()<.08) continue; const p=box(.12,1.1,.12,c,0,.55,-len/2+i*1.2,g); if(rnd()<.15) p.rotation.x=RS(-.25,.25); }
  const t=.15; solid(Math.min(x0,x1)-t,Math.min(z0,z1)-t,Math.max(x0,x1)+t,Math.max(z0,z1)+t,1.2); }
const CHAIN=TM({map:chainTex(),transparent:true,alphaTest:.4,side:THREE.DoubleSide});
function chainFence(x0,z0,x1,z1,h=2.2){ const len=Math.hypot(x1-x0,z1-z0), a=Math.atan2(x1-x0,z1-z0); const g=new THREE.Group(); g.position.set((x0+x1)/2,.22,(z0+z1)/2); g.rotation.y=a; scene.add(g);
  const t=CHAIN.map.clone(); t.needsUpdate=true; t.repeat.set(len/1.4,h/1.4); const mesh=new THREE.Mesh(new THREE.PlaneGeometry(len,h),TM({map:t,transparent:true,alphaTest:.4,side:THREE.DoubleSide})); mesh.rotation.y=Math.PI/2; mesh.position.y=h/2; g.add(mesh);
  for(let i=0;i<=len/3;i++) cyl(.05,.05,h+.1,0x6a6a66,0,h/2,-len/2+i*3,g,6); cyl(.03,.03,len,0x6a6a66,0,h,0,g,5).rotation.x=Math.PI/2;
  const tt=.12; solid(Math.min(x0,x1)-tt,Math.min(z0,z1)-tt,Math.max(x0,x1)+tt,Math.max(z0,z1)+tt,h); }
function parkedCar(x,z,ry,c){ const g=makeCar(c); g.position.set(x,0,z); g.rotation.y=ry; scene.add(g); const s=Math.abs(Math.sin(ry))>.7; solid(x-(s?2.3:1.1),z-(s?1.1:2.3),x+(s?2.3:1.1),z+(s?1.1:2.3),1.6); return g; }
function umbrella(x,z,c){ const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g); cyl(.06,.06,3,0xa8a294,0,1.5,0,g,6); const u=mk(new THREE.ConeGeometry(2,.9,10),c,0,3.1,0,g); u.rotation.z=RS(-.15,.15); box(1.4,.06,2.6,pickS([0x8a3a3a,0x3a5a8a,0x8a7a3a,0x4a7a6a]),1.5,.12,.6,g); pillars.push({x,z,r:.15}); }
const dumpTex=canvasTex(128,64,(g,W,H)=>{ g.fillStyle='#2f4a3a'; g.fillRect(0,0,W,H); grimeOverlay(g,W,H,2,12); drawGraffiti(g,10,10,70,30); g.fillStyle='#ddd6c4'; g.fillRect(84,40,40,14); g.fillStyle='#8a2020'; g.font='900 7px Arial'; g.fillText('NO DUMPING',86,50); });
function dumpster(x,z,ry=0,name){
  const g=new THREE.Group(); g.position.set(x,.22,z); g.rotation.y=ry; scene.add(g);
  const m=TM({map:dumpTex}); mk(new RoundedBoxGeometry(2.8,1.4,1.6,2,.06),[M(0x2f4a3a),M(0x2f4a3a),M(0x2f4a3a),M(0x2f4a3a),m,m],0,.75,0,g); const lid=box(2.9,.1,1.7,0x223528,0,1.58,-.25,g); lid.rotation.x=-.45;
  for(let i=0;i<3;i++){ const b=sph(.32,0x1a1a1c,RS(-1,1),1.5+RS(0,.15),RS(-.3,.4),g); b.scale.set(1.1,.8,1); }
  box(.12,.12,1.7,0x1c2a20,-1.45,.4,0,g);
  const sx=Math.abs(Math.sin(ry))>.7; solid(x-(sx?.9:1.5),z-(sx?1.5:.9),x+(sx?.9:1.5),z+(sx?1.5:.9),1.6);
  const door={x:x+Math.sin(ry)*1.9,z:z+Math.cos(ry)*1.9}; DOORS.push(door);
  DUMPSTERS.push({x,z,g,name,lastNight:-1,door});
}
function garageSale(x,z,ry,id){
  const g=new THREE.Group(); g.position.set(x,.22,z); g.rotation.y=ry; scene.add(g);
  box(3.4,.1,1.3,0xb8b0a0,0,.85,0,g); for(const s of[-1,1]) for(const t of[-1,1]) box(.08,.85,.08,0x5a5650,s*1.5,.42,t*.5,g);
  const piles=[]; for(let i=0;i<3;i++){ const p=rbox(.8,.35,.7,.12,0x999999,-1.05+i*1.05,1.08,0,g); piles.push(p); }
  const board=sign('GARAGE SALE',2.4,.9,{bg:'#e8e0b0',fg:'#a02a20',border:'#a02a20',font:'"Comic Sans MS","Marker Felt",cursive'});
  place(board,0,1.45,-1.6,0,g); box(.08,1.1,.08,0x6a5034,0,.6,-1.62,g);
  pillars.push({x,z,r:1.2}); DOORS.push({x:x+Math.sin(ry)*1.8,z:z+Math.cos(ry)*1.8});
  return {g,piles};
}
// trash, junk, decals
const BAGM=[new THREE.MeshPhongMaterial({color:0x141416,shininess:45,specular:0x3a3a3a}),new THREE.MeshPhongMaterial({color:0x1c1c1e,shininess:45,specular:0x3a3a3a}),new THREE.MeshPhongMaterial({color:0x26321f,shininess:35,specular:0x2a2a2a}),new THREE.MeshPhongMaterial({color:0x4a4f55,shininess:30,specular:0x2a2a2a})];
function bagGeo(){ const g=new THREE.SphereGeometry(.34,10,8), p=g.attributes.position; for(let i=0;i<p.count;i++){ let x=p.getX(i),y=p.getY(i),z=p.getZ(i); const k=1+(Math.random()-.5)*.22; x*=k; z*=k*(.9+Math.random()*.15); y*=1+(Math.random()-.5)*.12; if(y<-.12) y=-.12-(y+.12)*.25; if(y>.22){ const t=(y-.22)/.12; x*=1-t*.55; z*=1-t*.55; } p.setXYZ(i,x,y,z); } g.computeVertexNormals(); return g; }
const BAGGS=[bagGeo(),bagGeo(),bagGeo(),bagGeo()], BAGG=BAGGS[0];
function trashBag(x,z,y=0,s=1){ const b=new THREE.Mesh(pickS(BAGGS),BAGM[Math.floor(rnd()*BAGM.length)]); b.position.set(x,groundAt(x,z)+.13*s+y,z); b.scale.set(s*RS(.9,1.2),s*RS(.7,.95),s*RS(.85,1.1)); b.rotation.y=rnd()*6; b.castShadow=true; scene.add(b);
  const k=new THREE.Mesh(CYL0,b.material); k.position.set(0,.33,0); b.add(k); return b; }
const CYL0=new THREE.ConeGeometry(.07,.16,6);
function bagPile(x,z,n=4,check=true){ if(check&&!freeSpot(x,z,.9,{rail:.6,door:2.2})){ console.warn('bag pile skipped',x,z); return; } for(let i=0;i<n;i++){ trashBag(x+RS(-.7,.7),z+RS(-.6,.6),i>2?.3:0,RS(.8,1.15)); } pillars.push({x,z,r:.75}); }
function groundAt(x,z){ if(x>OCEAN_X+RW/2) return .06; for(const b of BLOCKS) if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1) return .22; return 0; }
function mattress(x,z,ry,lean=true){ const g=new THREE.Group(); g.position.set(x,groundAt(x,z),z); g.rotation.y=ry; scene.add(g); const t=canvasTex(64,128,(c,W,H)=>{ c.fillStyle='#bdb39a'; c.fillRect(0,0,W,H); c.strokeStyle='rgba(0,0,0,.15)'; for(let i=8;i<W;i+=12){ c.beginPath(); c.moveTo(i,0); c.lineTo(i,H); c.stroke(); } for(let i=0;i<5;i++){ c.fillStyle=`rgba(${pick(['110,80,30','60,50,30','140,100,40'])},.35)`; c.beginPath(); c.ellipse(Math.random()*W,Math.random()*H,5+Math.random()*12,4+Math.random()*10,0,0,7); c.fill(); } });
  const m=mk(new RoundedBoxGeometry(1.5,2,.25,2,.08),TM({map:t}),0,lean?.95:.14,0,g); m.rotation.x=lean?.28:Math.PI/2-.04; pillars.push({x,z,r:.8}); }
function cart(x,z,ry){ const g=new THREE.Group(); g.position.set(x,groundAt(x,z),z); g.rotation.y=ry; g.rotation.z=rnd()<.4?1.35:0; scene.add(g); const wm=TM({color:0x9a9a96,wireframe:true}); mk(new THREE.BoxGeometry(.6,.5,.9,3,3,4),wm,0,.75,0,g); box(.04,.04,.9,0x777,0,.5,0,g); for(const s of[-1,1]) for(const t of[-1,1]) cyl(.06,.06,.04,0x222,s*.25,.08,t*.38,g,8).rotation.z=Math.PI/2; box(.04,.5,.04,0x777,0,.5,-.45,g); pillars.push({x,z,r:.55}); }
function tires(x,z,n=3){ for(let i=0;i<n;i++){ const t=new THREE.Mesh(new THREE.TorusGeometry(.32,.13,8,14),MC(0x171717)); t.rotation.x=Math.PI/2; t.position.set(x+RS(-.15,.15),groundAt(x,z)+.13+i*.26,z+RS(-.15,.15)); t.castShadow=true; scene.add(t); } pillars.push({x,z,r:.5}); }
function boxes(x,z,n=3){ for(let i=0;i<n;i++){ const b=box(RS(.5,.9),RS(.4,.7),RS(.5,.8),pickS([0x8a6a44,0x7a5a38,0x9a7a50]),x+RS(-.6,.6),groundAt(x,z)+.25+(i>1?.45:0),z+RS(-.5,.5)); b.rotation.y=rnd()*2; if(rnd()<.5) b.rotation.z=RS(-.3,.3); } pillars.push({x,z,r:.7}); }
function burntCar(x,z,ry){ const g=makeCar(0x2a2622); g.position.set(x,-.25,z); g.rotation.y=ry; g.rotation.z=.05; scene.add(g); g.userData.wheels.forEach(w=>w.visible=false); g.traverse(m=>{ if(m.isMesh) m.material=M(0x2a2420); }); for(const s of[-1,1]) for(const t of[-1,1]) box(.4,.35,.4,0x6a6660,s*.7,.17,t*1.4,g); const s=Math.abs(Math.sin(ry))>.7; solid(x-(s?2.3:1.1),z-(s?1.1:2.3),x+(s?2.3:1.1),z+(s?1.1:2.3),1.4); }
function pole(x,z){ cyl(.13,.16,8.5,0x4a3a2a,x,4.25,z,scene,7); box(1.8,.12,.12,0x3a2a1e,x,7.8,z); for(const s of[-1,1]) cyl(.06,.06,.18,0x7a8a80,x+s*.7,7.95,z,scene,6); pillars.push({x,z,r:.2}); return {x,y:7.9,z}; }
function wire(a,b,sag=.7){ const pts=[]; for(let i=0;i<=10;i++){ const t=i/10; pts.push(new THREE.Vector3(lerp(a.x,b.x,t),lerp(a.y,b.y,t)-Math.sin(t*Math.PI)*sag,lerp(a.z,b.z,t))); } const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x151515})); scene.add(l); }
// flat decals (stains, puddles, potholes)
const stainTex=canvasTex(64,64,(g,W,H)=>{ const gr=g.createRadialGradient(32,32,2,32,32,30); gr.addColorStop(0,'rgba(15,12,8,.55)'); gr.addColorStop(.7,'rgba(15,12,8,.25)'); gr.addColorStop(1,'rgba(15,12,8,0)'); g.fillStyle=gr; g.fillRect(0,0,W,H); });
const puddleTex=canvasTex(64,64,(g,W,H)=>{ g.fillStyle='rgba(30,35,40,.85)'; g.beginPath(); for(let k=0;k<12;k++){ const a=k/12*Math.PI*2, r=18+Math.random()*12; g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r*.7); } g.fill(); });
const holeTex=canvasTex(64,64,(g,W,H)=>{ g.fillStyle='rgba(20,20,20,.95)'; g.beginPath(); for(let k=0;k<10;k++){ const a=k/10*Math.PI*2, r=14+Math.random()*10; g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r); } g.fill(); g.strokeStyle='rgba(90,85,80,.7)'; g.lineWidth=3; g.stroke(); });
const STAIN=TM({map:stainTex,transparent:true,depthWrite:false}), PUDDLE=new THREE.MeshPhongMaterial({map:puddleTex,transparent:true,depthWrite:false,shininess:100,specular:0x667077}), HOLE=TM({map:holeTex,transparent:true,depthWrite:false});
function decal(mat,x,z,s){ const m=flat(s,s*RS(.6,1),mat,x,groundAt(x,z)+.045+(groundAt(x,z)>.1?.02:0),z); m.rotation.z=rnd()*6; m.renderOrder=2; return m; }

// ---------- ROW HOUSES & NEIGHBOURHOOD (same layout, uglier)
const HOUSE_COLORS=[0xd8b890,0x9ab8a0,0xc89890,0xc8c8a8,0xa8b8c8,0xc8a8b0,0xd8d0a0,0xb0a0b8];
const ROOFS=[0x6a3a2e,0x3a4a5a,0x5a4a40,0x3a4a3a,0x6a5050];
// NW block (residential)
POI.home=house(-70,-18,'s',0xc8b890,0x5a4a40,{stains:true,grime:1.6,doorColor:0x4a3626,sideRes:{px:[{u0:6.1,u1:7.9,y0:0,y1:2.8}]}}); // parents' house
house(-92,-18,'s',0xc89890,0x6a3a2e); house(-48,-18,'s',0xa8b8c8,0x3a4a5a,{grime:1.4});
house(-92,-58,'n',0xd8d0a0,0x5a4a40); house(-70,-58,'n',0x9ab8a0,0x6a3a2e,{grime:1.5}); house(-48,-58,'n',0xb0a0b8,0x3a4a3a);
lawn(-101,-66,-39,-9);
for(const x of [-81,-59]) { fence(x,-9.6,x,-25); }
fence(-101,-38,-39,-38);
asphalt(-64,-23,-54,-9); // driveway
hedge(-100,-9.5,-86,-9.5); hedge(-42,-9.5,-40,-9.5);
// basement side door (east side of parents' house)
{ const d=rbox(.2,2.3,1.4,.04,0x3a2e22,-63.9,1.15,-20); const s=sign('BASEMENT',1.6,.45,{bg:'#2b2926',fg:'#c8c2b4',border:null}); place(s,-63.75,2.6,-20,Math.PI/2);
  box(.6,.12,2.2,0x6e6a62,-63.4,.3,-20); for(let i=0;i<3;i++) box(.08,.9,.08,0x444444,-63.2,.7,-21.1+i*1.1);
  POI.basement={x:-62,z:-20}; DOORS.push({x:-62.6,z:-20}); }
// NC block : the shops
POI.sew=building({x:-14,z:-18,w:14,d:16,h:7,face:'s',wall:0xd8a0a8,trim:0x9a5a6a,shop:true,goods:['#a04a4a','#a89a4a','#4a8a84','#c8c0b0'],floors:2,colW:3.4,glassDoor:true,doorColor:0x7a4a5a,
  sign:{text:'SEW & SEW SUPPLY',bg:'#e8dcd8',fg:'#9a2050',border:'#9a2050',w:11,h:1.6},awning:['#d8d0c0','#a04060']});
POI.thrift=building({x:6,z:-19,w:22,d:18,h:8.5,face:'s',wall:0xd8c080,trim:0xa08040,shop:true,goods:['#8a3a2b','#3d5f86','#4f7d59','#c8bea8','#7a5430'],floors:2,colW:4,glassDoor:true,doorColor:0x2f4e6e,bars:true,
  sign:{text:'BIN PALACE',sub:'THRIFT BY THE POUND',bg:'#2f4e6e',fg:'#e8c870',border:'#e8c870',w:14,h:2.4,y:6.5}});
POI.realty=building({x:28,z:-16,w:10,d:12,h:6.2,face:'s',wall:0xd8d4c8,trim:0x2a6a62,shop:true,goods:['#2a6a62','#a89a5a'],floors:2,colW:3,glassDoor:true,doorColor:0x2a5a52,
  sign:{text:'FIXE BEACH REALTY',bg:'#2a6a62',fg:'#e8e4d8',border:'#e8e4d8',w:8.6,h:1.4},awning:['#2a6a62','#d8d4c8']});
asphalt(34,-26,44,-8);
for(let i=0;i<3;i++) box(.15,.02,4,0xa8a498,35.5+i*3,.25,-14);
building({x:10,z:-57,w:64,d:20,h:14,face:'n',wall:0xa8a0b8,trim:0x6a6080,floors:4,colW:4,stripe:true,door:true,grime:1.5});
// back alley
asphalt(-24,-46,44,-29);
dumpster(-18,-31.6,Math.PI,'behind Sew & Sew'); dumpster(1,-31.6,Math.PI,'behind Bin Palace'); dumpster(14,-31.6,Math.PI,'behind Bin Palace');
chainFence(-21,-46.5,41,-46.5);
// NE block : beach front
building({x:75,z:-52,w:30,d:24,h:30,face:'e',wall:0xd8b8a0,trim:0xa86a50,floors:8,colW:3.6,stripe:true,sign:{text:'FIXE PALMS HOTEL',bg:'#a86a50',fg:'#f0e0d0',neon:'#ffb890',border:null,w:16,h:2.6,y:26.5},emC:0xffd8a8,grime:1.2});
building({x:78,z:-20,w:16,d:14,h:6,face:'e',wall:0x8ab8bc,trim:0x2a7a84,shop:true,goods:['#a05050','#a8902a','#7a9a40'],floors:1,colW:4,sign:{text:'SURF SHACK',bg:'#c8a030',fg:'#1e2a60',border:'#1e2a60',w:10,h:1.5},awning:['#d8d0c0','#2a7a84']});
// SW block : MOTEL BS turf
asphalt(-104,6,-38,34);
POI.motel=building({x:-78,z:40,w:44,d:12,h:7.6,face:'n',wall:0xd0a0a8,trim:0x9a5a6a,floors:2,colW:3.2,motel:true,doorC:'#2f4a5a',stains:true,door:false,grime:2,
  sign:{text:'SUNSET MOTEL',bg:'#7a3a4a',fg:'#f0e0c8',neon:'#ff8ab8',border:null,w:12,h:1.8,y:9}});
// balcony walkway (rusty)
box(44,.25,2,0x8a8478,-78,3.8,33); box(44,.9,.08,0x7a746a,-78,4.4,32.05); for(let i=0;i<9;i++) box(.25,3.8,.25,0x7a746a,-99+i*5.25,1.9,32.2);
for(let i=0;i<8;i++) box(.7,.25,1.8,0x7a7468,-50.4-i*.68,.34+i*.47,33); solid(-56,32,-49.8,34.2,2.5);
POI.office=building({x:-97,z:20,w:8,d:7,h:4,face:'e',wall:0xa05a6a,trim:0x7a3a4a,floors:1,colW:3,shop:true,glassDoor:true,doorColor:0x5a2a3a,bars:true,grime:1.8,sign:{text:'OFFICE',bg:'#d8ccb4',fg:'#7a2a3a',border:'#7a2a3a',w:4,h:1}});
// pool : green and nasty
box(10,.3,6,0x8a8478,-64,.25,20); flat(9,5,new THREE.MeshPhongMaterial({color:0x3f5f34,shininess:60,specular:0x334433}),-64,.415,20); solid(-69,17,-59,23,.8);
for(let i=0;i<4;i++) decal(STAIN,-64+RS(-3.5,3.5),20+RS(-1.8,1.8),RS(.6,1.4));
{ const pole0=cyl(.25,.25,10,0x5a5a56,-60,5,9,scene,8); pillars.push({x:-60,z:9,r:.3}); const s=sign('MOTEL',5,1.8,{bg:'#2a1424',fg:'#ff5fa2',neon:'#ff5fa2',border:'#ff5fa2'}); place(s,-60,10.5,9.3,0); const s2=sign('VACANCY',4,.9,{bg:'#2a1424',fg:'#7dff9a',neon:'#7dff9a',border:null}); place(s2,-60,9.1,9.3,0); }
POI.flamingo=building({x:-44,z:47,w:12,d:30,h:7.6,face:'e',wall:0xc88a98,trim:0x8a4a5a,floors:2,colW:3.2,motel:true,doorC:'#5a3a2a',stains:true,door:false,grime:2,
  sign:{text:'PINK FLAMINGO',bg:'#3a2030',fg:'#ff8fb1',neon:'#ff8fb1',border:null,w:10,h:1.6,y:9}});
chainFence(-101.2,62,-38.8,62);
// SC block : club, pawn, laundromat, houses
POI.club=building({x:-12,z:18,w:18,d:16,h:8,face:'n',wall:0x2a1a30,trim:0x4a2a5a,floors:1,noWin:true,doorColor:0x111111,grime:1.4,tags:6,
  sign:{text:'VELVET',bg:'#14081c',fg:'#ff4fd8',neon:'#ff4fd8',border:null,w:10,h:2.4,y:6}});
for(let i=0;i<4;i++){ cyl(.08,.1,1,0x9a8040,-6+i*1.6,.72,8.6,scene,8); } box(4.8,.06,.06,0x7a2020,-3.6,1.1,8.6);
POI.pawn=building({x:8,z:16,w:12,d:12,h:6,face:'n',wall:0x9ab080,trim:0x5a7a4a,shop:true,goods:['#a88a3a','#8a3a2a','#3a4a7a'],floors:1,colW:3,glassDoor:true,doorColor:0x2a5a58,bars:true,
  sign:{text:'LUCKY PAWN',bg:'#c8a040',fg:'#1c1c34',border:'#1c1c34',w:8,h:1.5},awning:['#2a6a68','#d8d0c0']});
building({x:28,z:16,w:14,d:12,h:6,face:'n',wall:0x88a8b8,trim:0x3a6a84,shop:true,goods:['#c8c4b8','#a8acb0'],floors:1,colW:3,glassDoor:true,
  sign:{text:'SUDS LAUNDROMAT',bg:'#d8d4c8',fg:'#2a5a7a',border:'#2a5a7a',w:10,h:1.4}});
house(-10,58,'s',0xd8d0a0,0x3a4a5a,{grime:1.5}); house(12,58,'s',0x9ab8a0,0x6a3a2e); house(32,58,'s',0xc8a8b0,0x5a4a40,{w:10,grime:1.7});
lawn(-21,48,41,66); for(const x of [1,23]) fence(x,52,x,65.8);
dumpster(-4,28.4,0,'behind Velvet'); dumpster(28,24.6,0,'behind the laundromat');
asphalt(-24,24,44,38);
// SE block : beach club
building({x:80,z:25,w:22,d:22,h:5,face:'e',wall:0xd8d4c0,trim:0x9a5a44,floors:1,colW:3,shop:true,goods:['#a88a5a','#5a8070'],glassDoor:true,
  sign:{text:'THE SANDBAR',sub:'BEACH CLUB',bg:'#9a5a44',fg:'#e8e4d0',border:'#e8e4d0',w:11,h:2},awning:['#9a5a44','#d8d4c0']});
building({x:78,z:56,w:24,d:18,h:12,face:'e',wall:0x98c0b0,trim:0x4a8070,floors:3,colW:3.6,stripe:true,grime:1.3});
building({x:65,z:10,w:5,d:4,h:3.2,face:'e',wall:0xd8d4c8,trim:0xa05070,floors:1,colW:2,door:false,shop:true,goods:['#a05070','#a8903a','#4a8aa0'],sign:{text:'ICE CREAM',bg:'#a05070',fg:'#f0e8e0',border:'#f0e8e0',w:4,h:.9}});
// outer strips
for(const [x,z] of [[-70,-92],[10,-92],[75,-92]]) building({x,z,w:x===75?32:48,d:16,h:9,face:'s',wall:pickS([0xa8a298,0x9a948a,0xb0a898]),trim:0x5a5650,floors:2,colW:6,stains:true,door:true,doorColor:0x3a4048,grime:2,tags:8,sign:{text:pickS(['FIXE STORAGE','DOCK SUPPLY CO.','COLD STORAGE']),bg:'#3a4048',fg:'#c8c4b8',border:null,w:9,h:1.3}});
for(const z of [-55,-25,25,55]) house(-127,z,'e',pickS(HOUSE_COLORS),pickS(ROOFS),{w:10,d:12,grime:RS(1,1.8)});
for(const x of [-92,-70,-48]) house(x,93,'n',pickS(HOUSE_COLORS),pickS(ROOFS),{d:12,grime:RS(1,1.8)});
{ asphalt(0,82,40,103); for(const s of[-1,1]){ cyl(.12,.12,3.4,0x8a8a86,20+s*17,1.9,92.5,scene,6); box(1.8,1.1,.1,0xa8a49a,20+s*16.6,3.2,92.5).rotation.y=Math.PI/2; } box(.15,.02,20,0xa8a498,20,.26,92.5); }
house(70,93,'n',0xd8b890,0x6a3a2e,{w:16});
// street dressing
for(const x of XS) for(const z of [-90,-45,-30,30,45,90]) if(rnd()<.85) lamp(x+(x===OCEAN_X?RW/2+.6:-RW/2-.6),z,x===OCEAN_X?-Math.PI/2:Math.PI/2);
for(const z of HZ) for(const x of [-125,-100,-80,-42,16,40,70]) lamp(x,z-RW/2-.6,0);
for(const [x,z] of [[-37,-6.7],[-23,6.7],[43,-6.7],[57,6.7],[-103,-6.7],[-37,6.7]]) hydrant(x,z);
for(const [x,z,r] of [[-21,-9.2,0],[20,9.4,Math.PI],[58.6,-30,Math.PI/2],[58.6,44,Math.PI/2],[111.4,-40,-Math.PI/2],[111.4,40,-Math.PI/2],[111.4,0,-Math.PI/2]]) bench(x,z,r);
for(const [x,z] of [[-20,-6.8],[22,-6.8],[-39,6.8],[40,6.8],[56.8,-14],[93.2,14]]) trashcan(x,z);
// palms : along the ocean road (never at the crossings) + a few scraggly ones in lots
for(let z=-96;z<=96;z+=12){ if(HZ.some(h=>Math.abs(z-h)<RW/2+3)) continue; palm(OCEAN_X-RW/2-.3,z+RS(-1,1),RS(.9,1.15)); }
for(let z=-92;z<=92;z+=16) palm(OCEAN_X+RW/2+6.5,z,RS(1,1.25));
for(const [x,z] of [[-101,29.5],[-41,11],[-86,-11.5],[-52,-11.5],[61,40],[89.5,-10.5],[-20,64],[40,66],[-128,12],[-128,-12],[-128,-88],[-128,88]]) palm(x,z,RS(.85,1.1));
for(let i=0;i<9;i++) umbrella(RS(118,146),RS(-90,90),pickS([0x8a3a3a,0x8a7a3a,0x3a5a8a,0x7a4a6a,0x4a7a6a]));
{ const g=new THREE.Group(); g.position.set(135,0,-10); scene.add(g); for(const s of[-1,1]) for(const t of[-1,1]) cyl(.1,.1,3.5,0x9a948a,s*1,1.75,t*1,g,6); box(2.8,.2,2.8,0x9a948a,0,3.5,0,g); rbox(2.6,1.6,2.6,.1,0x8a3030,0,4.4,0,g); box(3,.25,3,0xb8b2a4,0,5.3,0,g); pillars.push({x:135,z:-10,r:1.6}); const s=sign('LIFEGUARD',2.2,.5,{bg:'#d8d2c4',fg:'#8a2020'}); place(s,0,4.5,1.32,0,g); }
for(let i=0;i<4;i++) parkedCar(-96+i*12,14,0,pickS([0x8a4a4a,0x4a7a74,0x9a8a4a,0x6a5a80,0x6a6e70]));
parkedCar(38,-20,Math.PI/2,0xb8b4ac);
// ---------- the ugly part : trash, junk, wires, stains
for(const D of DUMPSTERS){ const s=Math.abs(Math.sin(D.g.rotation.y))>.7; for(const side of[-1,1]){ const bx=D.x+(s?0:side*2.6), bz=D.z+(s?side*2.6:0); if(rnd()<.8) bagPile(bx,bz,Math.floor(RS(2,6))); } }
for(const [x,z,n] of [[-26.5,-28,4],[19.4,-27,3],[36,-28.5,5],[-92,31.5,4],[-58.8,30,3],[-40,30.5,4],[-22,30,3],[9,30.5,5],[40.5,35,3],[-36.8,-13,3],[-104,-12,2],[46.5,-12.5,3],[-61,-46,3],[17,-34,4],[-1.5,-44,5],[30,-44,3],[60,-9.4,3],[64,-38,4],[-127,-38,3],[-80,-48,2],[-31.5,52,3]]) bagPile(x,z,n);
mattress(-96.4,33.2,0); mattress(5.8,-45.6,Math.PI); mattress(40.4,30.4,-1.2,false);
cart(-70,29,1.2); cart(19.4,-10,2.4); cart(-20.3,-42,0); cart(120,30,.6);
tires(12,32.5,3); tires(-20,-44,4); tires(-100,31,2);
boxes(0.5,33,4); boxes(-12.5,-43,3); boxes(41,-28,3);
burntCar(35.5,31,1.3);
{ const ps=[]; for(let x=-20;x<=39.1;x+=14.75) ps.push(pole(x,-44.8)); for(let i=0;i<ps.length-1;i++){ const a=ps[i], b=ps[i+1]; for(const o of[-.7,0,.7]) wire({x:a.x+o,y:a.y,z:a.z},{x:b.x+o,y:b.y,z:b.z},.6+Math.abs(o)*.2); } }
{ const ps=[pole(-104,10),pole(-104,30),pole(-104,50)]; for(let i=0;i<2;i++) for(const o of[-.7,.7]) wire({x:ps[i].x+o,y:7.9,z:ps[i].z},{x:ps[i+1].x+o,y:7.9,z:ps[i+1].z},.8); }
// sneakers on the wire, because of course
{ const sm=MC(0xd8d4cc); for(const s of[-1,1]){ const k=box(.12,.1,.3,sm,4.6+s*.12,7.0,-44.8); k.rotation.x=1.2; } }
// decals : stains on sidewalks, puddles and potholes on the streets
for(let i=0;i<70;i++){ const b=pickS(BLOCKS); const x=RS(b.x0+1,b.x1-1), z=RS(b.z0+1,b.z1-1); if(inSolid(x,z,.6)) continue; decal(STAIN,x,z,RS(.8,2.4)); }
for(let i=0;i<26;i++){ const v=rnd()<.5; const x=v?pickS(XS)+RS(-5,5):RS(-130,90), z=v?RS(-100,100):pickS(HZ)+RS(-5,5); decal(rnd()<.55?HOLE:PUDDLE,x,z,RS(.8,2.2)); }
// litter : one instanced mesh, hundreds of bits on every block
{ const n=900, cols=[0xd8d4c8,0xb8b0a0,0x8a2a22,0x2a4a8a,0x4a6a2a,0xc8a040,0x1a1a1a,0x6a6a66];
  const geo=new THREE.BoxGeometry(.18,.03,.12), im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial(),n); const mtx=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let i=0;i<n*3&&k<n;i++){ const onBeach=rnd()<.12; const b=pickS(BLOCKS); const x=onBeach?RS(108,150):RS(b.x0+.3,b.x1-.3), z=onBeach?RS(-95,95):RS(b.z0+.3,b.z1-.3); if(inSolid(x,z,.1)) continue;
    e.set(RS(-.3,.3),rnd()*6,RS(-.3,.3)); q.setFromEuler(e); const s=RS(.6,1.6); mtx.compose(new THREE.Vector3(x,groundAt(x,z)+.03,z),q,new THREE.Vector3(s,s*RS(.8,3),s)); im.setMatrixAt(k,mtx); im.setColorAt(k,c.setHex(pickS(cols))); k++; }
  im.count=k; im.receiveShadow=true; scene.add(im); }
// map edges
solid(WORLD.x0-10,WORLD.z0-10,WORLD.x0,WORLD.z1+10,6); solid(WORLD.x0-10,WORLD.z0-10,WORLD.x1+10,WORLD.z0,6);
solid(WORLD.x0-10,WORLD.z1,WORLD.x1+10,WORLD.z1+10,6); solid(WORLD.x1,WORLD.z0-10,WORLD.x1+10,WORLD.z1+10,6);
const GARAGE=[ {id:0,name:"Bev's garage sale",x:-96.5,z:-11.2,ry:0,...garageSale(-96.5,-11.2,0,0),stock:[],open:[8,16]},
               {id:1,name:"Ray's garage sale",x:-14.5,z:65.2,ry:0,...garageSale(-14.5,65.2,0,1),stock:[],open:[8,16]} ];
const zoneOf=(x,z)=> x>OCEAN_X-RW/2?'beach': (x<-30&&z>0&&z<75)?'motel': (x>50)?'beachstreet':'hood';

// ---------- the BASEMENT (interior, far away, dollhouse cut-away)
const BX=800, BZ=800;
const basement=new THREE.Group(); basement.position.set(BX,0,BZ); scene.add(basement);
const B={w:16,d:11};
{ const fl=canvasTex(128,128,(g,W,H)=>{ g.fillStyle='#6f6a5c'; g.fillRect(0,0,W,H); for(let i=0;i<4;i++) for(let j=0;j<4;j++){ g.fillStyle=(i+j)%2?'#7a7464':'#645e50'; g.fillRect(i*32,j*32,32,32);} for(let i=0;i<10;i++){ g.fillStyle=`rgba(50,40,15,${.15+Math.random()*.25})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*12,4+Math.random()*8,0,0,7); g.fill(); } speckle(g,W,H,1500,.15,false); });
  fl.wrapS=fl.wrapT=THREE.RepeatWrapping; fl.repeat.set(4,3);
  const f=new THREE.Mesh(new THREE.BoxGeometry(B.w,.3,B.d),TM({map:fl})); f.position.y=-.15; f.receiveShadow=true; basement.add(f);
  const wallT=canvasTex(128,64,(g,W,H)=>{ g.fillStyle='#8f887a'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(0,0,0,.18)'; for(let y=0;y<H;y+=8){ for(let x=(y/8)%2*8;x<W;x+=16){ g.strokeRect(x,y,16,8);} } for(let i=0;i<8;i++){ g.fillStyle=`rgba(50,60,25,${.12+Math.random()*.2})`; g.fillRect(Math.random()*W,Math.random()*H*.6,6,H*.5);} speckle(g,W,H,800,.15,false); });
  wallT.wrapS=wallT.wrapT=THREE.RepeatWrapping; wallT.repeat.set(3,1);
  const wm=TM({map:wallT});
  mk(new THREE.BoxGeometry(B.w,4.2,.4),wm,0,2.1,-B.d/2,basement); mk(new THREE.BoxGeometry(.4,4.2,B.d),wm,-B.w/2,2.1,0,basement); mk(new THREE.BoxGeometry(.4,4.2,B.d),wm,B.w/2,2.1,0,basement);
  mk(new THREE.BoxGeometry(B.w,.7,.3),wm,0,.35,B.d/2,basement);
  mk(new THREE.BoxGeometry(2.4,.8,.1),GLASS,-3,3.4,-B.d/2+.25,basement);
  cyl(.12,.12,B.w-.6,0x5a5c5e,0,3.8,-B.d/2+.5,basement,8).rotation.z=Math.PI/2; cyl(.09,.09,4,0x7a5030,B.w/2-.5,2,-B.d/2+.5,basement,8);
  cyl(.02,.02,1,0x222222,0,4.2,0,basement,4); sph(.18,LAMP,0,3.6,0,basement);
  rbox(2.4,.5,4.2,.1,0x4a4036,-6.4,.25,-2.8,basement); rbox(2.2,.25,4,.12,0xa89a80,-6.4,.6,-2.8,basement); rbox(1.5,.25,.8,.12,0xb8b0a0,-6.4,.82,-4.3,basement);
  rbox(2.25,.12,2.4,.06,0x3a4a5a,-6.4,.78,-2,basement);
  rbox(4,.8,1.6,.25,0x5a4630,-3.2,.4,3.2,basement); rbox(4,1.2,.5,.2,0x4a3a26,-3.2,1,3.9,basement); for(const s of[-1,1]) rbox(.5,1,1.6,.2,0x4a3a26,-3.2+s*2.05,.7,3.2,basement);
  rbox(1.4,.5,.9,.1,0x3a2e22,-3.2,.25,.2,basement); const tv=rbox(1.8,1.1,.8,.12,0x1a1a1a,-3.2,1.05,.2,basement); const scr=box(1.5,.8,.05,new THREE.MeshBasicMaterial({color:0x5a8aa8}),0,0,-.43,tv); scr.castShadow=false; tv.rotation.y=Math.PI;
  rbox(3.4,.15,1.8,.05,0x7a5c3a,2.5,1.25,-3.6,basement); for(const s of[-1,1]) for(const t of[-1,1]) box(.12,1.2,.12,0x5a4428,2.5+s*1.55,.6,-3.6+t*.75,basement);
  rbox(1,.12,1,.05,0x7a5c3a,2.5,.75,-2.1,basement); box(1,1,.12,0x7a5c3a,2.5,1.25,-1.6,basement); for(const s of[-1,1]) for(const t of[-1,1]) box(.09,.75,.09,0x5a4428,2.5+s*.42,.37,-2.1+t*.42,basement);
  for(let i=0;i<3;i++) rbox(1.2,.9+i*.2,1.1,.05,i%2?0x8a6a44:0x9a7a50,4.2+i*1.3,.45+i*.1,4.7,basement);
  for(let i=0;i<7;i++) box(2,.3+i*.42,.85,0x6a5c4a,6.6,(.3+i*.42)/2,1.2-i*.85,basement); box(1.8,2.6,.2,0x3a2e22,6.6,4.2,-5.3,basement);
  for(let i=0;i<3;i++) rbox(.9,.1,.9,.02,0xa8844a,0.5+i*.4,.05+i*.1,4.2-i*.2,basement);
  rbox(1.6,.6,1.2,.3,0x5a6a7a,-2.6,.3,-4.4,basement);
  for(const [x,z] of [[-7.2,4.4],[-.4,-4.9],[1.2,4.6]]){ const b=new THREE.Mesh(BAGGS[1],BAGM[0]); b.position.set(x,.11,z); b.rotation.y=x; basement.add(b); }
  const ss=sign('SDF',1.6,1,{bg:'#efe9df',fg:'#2b2926',font:'Tinos,"Times New Roman",serif',stretch:1.5,clean:true}); place(ss,0,2.6,-B.d/2+.22,0,basement);
}
const machineSpot=new THREE.Group(); machineSpot.position.set(2.5,1.33,-3.7); basement.add(machineSpot);
function buildMachine(pro){ machineSpot.clear(); const c=pro?0x2b4c70:0xc8c2b0; rbox(1.4,.5,.6,.1,c,0,.25,0,machineSpot); rbox(.35,.9,.5,.1,c,-.5,.7,0,machineSpot); rbox(1.2,.3,.5,.1,c,-.05,1.05,0,machineSpot); cyl(.04,.04,.45,0x999999,.45,.7,0,machineSpot,6); sph(.12,0x222222,-.62,.95,.3,machineSpot); }
const ghostSpot=mk(new THREE.BoxGeometry(1.5,.05,.7),new THREE.MeshBasicMaterial({color:0xffe14d,transparent:true,opacity:.6}),2.5,1.36,-3.7,basement);
const BPOI={ exit:{x:BX+6.6,z:BZ+2.5}, machine:{x:BX+2.5,z:BZ-1.4}, stash:{x:BX+4.6,z:BZ+3.4}, couch:{x:BX-3.2,z:BZ+1.7}, tv:{x:BX-1.4,z:BZ+.2}, bed:{x:BX-4.6,z:BZ-2.8} };
const IN_SOLIDS=[
  [-B.w/2-1,-B.d/2-1,B.w/2+1,-B.d/2+.25],[-B.w/2-1,-B.d/2,-B.w/2+.25,B.d/2+1],[B.w/2-.25,-B.d/2,B.w/2+1,B.d/2+1],[-B.w/2,B.d/2-.2,B.w/2,B.d/2+1],
  [-7.6,-5,-5.2,-.6],[-5.3,2.3,-1.1,4.5],[-4,-.3,-2.4,.7],[.7,-4.6,4.3,-2.7],[3.5,4.1,7.6,5.5],[5.6,-5.5,7.6,1.65],
].map(([a,b,c,d])=>solid(BX+a,BZ+b,BX+c,BZ+d,4));

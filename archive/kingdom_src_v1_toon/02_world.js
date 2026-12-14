// ===================== 02 WORLD : Fixe Beach (one small poor neighbourhood + the beach street)
const RW=12;                         // road width
const VX=[-110,-30,50], OCEAN_X=100; // north-south streets
const HZ=[-75,0,75];                 // east-west streets
const WORLD={x0:-138,x1:158,z0:-104,z1:104};
const solids=[];   // AABB {x0,x1,z0,z1,h}
const pillars=[];  // circles {x,z,r}
const POI={};      // named places (door points)
const DUMPSTERS=[];
function solid(x0,z0,x1,z1,h=10){ const s={x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),h}; solids.push(s); return s; }
const hexs=c=>'#'+c.toString(16).padStart(6,'0');
const FACE={s:{nx:0,nz:1,ry:0},n:{nx:0,nz:-1,ry:Math.PI},e:{nx:1,nz:0,ry:Math.PI/2},w:{nx:-1,nz:0,ry:-Math.PI/2}};

// ---------- ground, roads, blocks
flat(1200,1200,0x86d15e,0,-.02,0);
const roadTex=canvasTex(64,256,(g,W,H)=>{ g.fillStyle='#6f5e93'; g.fillRect(0,0,W,H);
  for(let i=0;i<900;i++){ g.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},255,${Math.random()*.06})`; g.fillRect(Math.random()*W,Math.random()*H,2,2); }
  g.fillStyle='#ffd23f'; g.fillRect(W/2-2,10,4,H*.45); g.fillStyle='rgba(255,255,255,.75)'; g.fillRect(3,0,2,H); g.fillRect(W-5,0,2,H); });
roadTex.wrapS=roadTex.wrapT=THREE.RepeatWrapping;
function road(x0,z0,x1,z1,vertical){
  const w=x1-x0, d=z1-z0, len=vertical?d:w;
  const t=roadTex.clone(); t.needsUpdate=true; t.repeat.set(1,len/24);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(vertical?w:d,vertical?d:w),new THREE.MeshToonMaterial({map:t,gradientMap:grad}));
  m.rotation.x=-Math.PI/2; if(!vertical) m.rotation.z=Math.PI/2; m.position.set((x0+x1)/2,.02,(z0+z1)/2); m.receiveShadow=true; scene.add(m);
}
for(const x of VX) road(x-RW/2,WORLD.z0,x+RW/2,WORLD.z1,true);
road(OCEAN_X-RW/2,WORLD.z0,OCEAN_X+RW/2,WORLD.z1,true);
for(const z of HZ) road(WORLD.x0,z-RW/2,OCEAN_X-RW/2,z+RW/2,false);
// intersections : plain patches over the dashes
const XS=[...VX,OCEAN_X];
for(const x of XS) for(const z of HZ){ const m=flat(RW,RW,0x6f5e93,x,.03,z); m.renderOrder=1; }
// zebra crossings
const zebra=canvasTex(128,32,(g,W,H)=>{ g.fillStyle='rgba(0,0,0,0)'; g.clearRect(0,0,W,H); g.fillStyle='#f4f1e8'; for(let i=0;i<8;i++) g.fillRect(i*16+3,0,9,H); });
const zebraMat=new THREE.MeshToonMaterial({map:zebra,gradientMap:grad,transparent:true});
for(const x of XS) for(const z of HZ){
  for(const s of [-1,1]){ const a=flat(RW-2,2.4,zebraMat,x,.04,z+s*(RW/2+1.2)); const b=flat(RW-2,2.4,zebraMat,x+s*(RW/2+1.2),.04,z); b.rotation.z=Math.PI/2; }
}
// block slabs (sidewalks) : grid cells between roads
const COLS=[WORLD.x0,...VX,OCEAN_X], ROWS=[WORLD.z0,...HZ,WORLD.z1];
const sideTex=canvasTex(128,128,(g,W,H)=>{ g.fillStyle='#e9d6c1'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(120,90,70,.25)'; g.lineWidth=2; for(let i=0;i<=4;i++){ g.beginPath(); g.moveTo(i*32,0); g.lineTo(i*32,H); g.stroke(); g.beginPath(); g.moveTo(0,i*32); g.lineTo(W,i*32); g.stroke(); } });
sideTex.wrapS=sideTex.wrapT=THREE.RepeatWrapping;
const BLOCKS=[];
for(let c=0;c<COLS.length-1;c++) for(let r=0;r<ROWS.length-1;r++){
  const x0=COLS[c]+(c>0?RW/2:0), x1=COLS[c+1]-RW/2, z0=ROWS[r]+(r>0?RW/2:0), z1=ROWS[r+1]-(r<ROWS.length-2?RW/2:0);
  const t=sideTex.clone(); t.needsUpdate=true; t.repeat.set((x1-x0)/4,(z1-z0)/4);
  const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,.22,z1-z0),[M(0xcdb7a1),M(0xcdb7a1),new THREE.MeshToonMaterial({map:t,gradientMap:grad}),M(0xcdb7a1),M(0xcdb7a1),M(0xcdb7a1)]);
  m.position.set((x0+x1)/2,.11,(z0+z1)/2); m.receiveShadow=true; scene.add(m);
  BLOCKS.push({x0,x1,z0,z1,c,r});
}
function lawn(x0,z0,x1,z1,c=0x7fd35b){ flat(x1-x0,z1-z0,c,(x0+x1)/2,.235,(z0+z1)/2); }
function asphalt(x0,z0,x1,z1){ flat(x1-x0,z1-z0,0x55506a,(x0+x1)/2,.235,(z0+z1)/2); }

// ---------- beach & sea
flat(60,230,0xf3dda0,OCEAN_X+RW/2+30,.05,0);
const sandTex=canvasTex(128,128,(g,W,H)=>{ g.fillStyle='#f3dda0'; g.fillRect(0,0,W,H); for(let i=0;i<500;i++){ g.fillStyle=`rgba(160,120,60,${Math.random()*.15})`; g.fillRect(Math.random()*W,Math.random()*H,2,2);} });
sandTex.wrapS=sandTex.wrapT=THREE.RepeatWrapping; sandTex.repeat.set(12,40);
const sand=flat(60,230,new THREE.MeshToonMaterial({map:sandTex,gradientMap:grad}),OCEAN_X+RW/2+30,.06,0);
const seaTex=canvasTex(256,256,(g,W,H)=>{ g.fillStyle='#22b4d8'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(255,255,255,.35)'; g.lineWidth=3; for(let i=0;i<14;i++){ const y=Math.random()*H, x=Math.random()*W; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+15,y-6,x+30,y); g.stroke(); } });
seaTex.wrapS=seaTex.wrapT=THREE.RepeatWrapping; seaTex.repeat.set(30,30);
const sea=flat(700,700,new THREE.MeshToonMaterial({map:seaTex,gradientMap:grad,transparent:true,opacity:.95}),152+350,.1,0);
const foam=flat(3,230,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7}),152,.12,0);
// boardwalk
const boardTex=canvasTex(64,64,(g,W,H)=>{ g.fillStyle='#b98a5a'; g.fillRect(0,0,W,H); g.fillStyle='rgba(60,30,10,.35)'; for(let i=0;i<4;i++) g.fillRect(0,i*16,W,2); });
boardTex.wrapS=boardTex.wrapT=THREE.RepeatWrapping; boardTex.repeat.set(1,60);
mk(new THREE.BoxGeometry(4,.3,208),new THREE.MeshToonMaterial({map:boardTex,gradientMap:grad}),OCEAN_X+RW/2+3,.15,0);

// ---------- facade textures (windows glow at night)
function facadeTex(wu,hu,o){
  const ppu=Math.min(14,340/Math.max(wu,hu)); const W=Math.max(32,Math.round(wu*ppu)), H=Math.max(32,Math.round(hu*ppu));
  const lit={}; const floors=o.floors, fh=H/floors, cols=Math.max(1,o.cols), cw=W/cols;
  const draw=(g,em)=>{
    g.fillStyle=em?'#000':o.wall; g.fillRect(0,0,W,H);
    if(!em){
      for(let i=0;i<W*H/50;i++){ g.fillStyle=`rgba(0,0,0,${Math.random()*.06})`; g.fillRect(Math.random()*W,Math.random()*H,2,2); }
      const gr=g.createLinearGradient(0,H-fh*.5,0,H); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(40,20,10,.25)'); g.fillStyle=gr; g.fillRect(0,H-fh*.5,W,fh*.5);
      if(o.stripe){ g.fillStyle=o.stripe; for(let f=1;f<floors;f++) g.fillRect(0,H-f*fh-ppu*.2,W,ppu*.4); g.fillRect(0,0,W,ppu*.5); }
      if(o.stains){ for(let i=0;i<6;i++){ g.fillStyle=`rgba(60,50,20,${.08+Math.random()*.1})`; const x=Math.random()*W; g.fillRect(x,Math.random()*H*.5,ppu*.5,H*.4); } }
    }
    if(!o.cols) return;
    for(let f=0;f<floors;f++) for(let c=0;c<cols;c++){
      if(f===0&&o.ground) continue;
      const k=f*100+c; if(lit[k]===undefined) lit[k]=Math.random()<.6;
      if(o.motel&&c%2===0){ // motel door
        const x=c*cw+cw*.25, y=H-(f+1)*fh+fh*.18, w=cw*.5, h=fh*.78;
        if(em) continue;
        g.fillStyle=o.doorC||'#3b6e8f'; g.fillRect(x,y,w,h); g.fillStyle='rgba(255,255,255,.8)'; g.fillRect(x+w*.3,y+h*.12,w*.4,h*.1);
        g.fillStyle='#e6c35c'; g.beginPath(); g.arc(x+w*.8,y+h*.55,ppu*.12,0,7); g.fill(); continue;
      }
      const x=c*cw+cw*.2, y=H-(f+1)*fh+fh*.24, w=cw*.6, h=fh*.48;
      if(em){ if(lit[k]){ g.fillStyle=o.motel?'#ff9ad0':'#fff'; g.fillRect(x,y,w,h);} continue; }
      g.fillStyle=o.frame; g.fillRect(x-ppu*.14,y-ppu*.14,w+ppu*.28,h+ppu*.28);
      g.fillStyle=o.glass; g.fillRect(x,y,w,h);
      g.fillStyle='rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(x+w*.1,y+h); g.lineTo(x+w*.35,y); g.lineTo(x+w*.5,y); g.lineTo(x+w*.25,y+h); g.fill();
      g.fillStyle=o.frame; g.fillRect(x+w/2-ppu*.05,y,ppu*.1,h);
      if(o.blinds&&Math.random()<.4){ g.fillStyle='rgba(240,230,200,.85)'; g.fillRect(x,y,w,h*.45); }
      g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(x-ppu*.2,y+h+ppu*.14,w+ppu*.4,ppu*.18);
    }
    if(o.ground){
      const y=H-fh+fh*.16, h=fh*.6, x0=W*.06, x1=W*.94;
      if(em){ g.fillStyle='#fff'; g.fillRect(x0,y,x1-x0,h); return; }
      g.fillStyle=o.frame; g.fillRect(x0-ppu*.18,y-ppu*.18,x1-x0+ppu*.36,h+ppu*.36);
      g.fillStyle=o.shopGlass||'#6fb6d6'; g.fillRect(x0,y,x1-x0,h);
      if(o.goods){ for(let i=0;i<Math.floor((x1-x0)/(ppu*1.1));i++){ g.fillStyle=o.goods[i%o.goods.length]; const gx=x0+ppu*.4+i*ppu*1.1; g.fillRect(gx,y+h*.45,ppu*.7,h*.5); } }
      g.fillStyle='rgba(255,255,255,.35)'; for(let i=0;i<4;i++){ const gx=x0+(x1-x0)*(.1+i*.24); g.beginPath(); g.moveTo(gx,y+h); g.lineTo(gx+ppu*.8,y); g.lineTo(gx+ppu*1.2,y); g.lineTo(gx+ppu*.4,y+h); g.fill(); }
    }
  };
  const map=canvasTex(W,H,g=>draw(g,false)), em=canvasTex(W,H,g=>draw(g,true));
  return {map,em};
}
function facadeMat(t,emColor=0xffd9a0){ const m=new THREE.MeshToonMaterial({map:t.map,gradientMap:grad,emissive:new THREE.Color(emColor),emissiveMap:t.em,emissiveIntensity:0}); GLOW.push(m); return m; }

// gable roof prism
function gableRoof(w,d,rh,face,color,x,y,z){
  const ridgeX=(face==='s'||face==='n'); const W=(ridgeX?w:d)+1, D=(ridgeX?d:w)+1.2;
  const sh=new THREE.Shape(); sh.moveTo(-D/2,0); sh.lineTo(D/2,0); sh.lineTo(0,rh); sh.lineTo(-D/2,0);
  const geo=new THREE.ExtrudeGeometry(sh,{depth:W,bevelEnabled:false}); geo.translate(0,0,-W/2); if(ridgeX) geo.rotateY(Math.PI/2);
  const m=mk(geo,color,x,y,z); outline(m,.02); return m;
}
function awning(x,y,z,w,face,c1,c2){
  const t=canvasTex(128,32,(g,W,H)=>{ for(let i=0;i<8;i++){ g.fillStyle=i%2?c1:c2; g.fillRect(i*16,0,16,H);} g.fillStyle='rgba(0,0,0,.2)'; g.fillRect(0,H-5,W,5); });
  const F=FACE[face]; const a=new THREE.Mesh(new THREE.BoxGeometry(w,.12,2.2),[M(0xffffff),M(0xffffff),new THREE.MeshToonMaterial({map:t,gradientMap:grad}),M(0xdddddd),new THREE.MeshToonMaterial({map:t,gradientMap:grad}),M(0xffffff)]);
  a.castShadow=true; a.position.set(x+F.nx*1.05,y,z+F.nz*1.05); a.rotation.y=F.ry; a.rotateX(.32); scene.add(a); return a;
}

// ---------- building
function building(o){
  const {x,z,w,d,h}=o, face=o.face||'s', F=FACE[face];
  const floors=o.floors||Math.max(1,Math.round(h/3.6));
  const frontW=(face==='s'||face==='n')?w:d, sideW=(face==='s'||face==='n')?d:w;
  const base={wall:hexs(o.wall),frame:o.frame||'#ffffff',glass:o.glass||'#8fd0ee',floors,stripe:o.stripe,stains:o.stains,motel:o.motel,doorC:o.doorC,blinds:o.blinds};
  const colW=o.colW||4;
  const fT=facadeTex(frontW,h,{...base,cols:o.noWin?0:Math.max(1,Math.round(frontW/colW)),ground:!!o.shop,goods:o.goods,shopGlass:o.shopGlass});
  const sT=facadeTex(sideW,h,{...base,motel:false,cols:o.noWin?0:Math.max(1,Math.round(sideW/(colW+1)))});
  const bT=facadeTex(frontW,h,{...base,motel:false,cols:o.noWin?0:Math.max(1,Math.round(frontW/(colW+1)))});
  const fm=facadeMat(fT,o.emC), sm=facadeMat(sT,o.emC), bm=facadeMat(bT,o.emC), top=M(o.roofC||darker(o.wall,.8));
  const idx={s:[4,5,0,1],n:[5,4,0,1],e:[0,1,4,5],w:[1,0,4,5]}[face];
  const mats=[sm,sm,top,top,sm,sm]; mats[idx[0]]=fm; mats[idx[1]]=bm;
  const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats); body.position.set(x,h/2,z); body.castShadow=body.receiveShadow=true; scene.add(body);
  outline(body,.012);
  if(o.roof==='gable') gableRoof(w,d,o.rh||2.6,face,o.roofC||0xc8553d,x,h,z);
  else { // parapet + roof junk
    const trim=o.trim||darker(o.wall,.7);
    box(w+.5,.55,d+.5,trim,x,h+.27,z);
    if(h>5&&!o.clean){ box(1.8,1,1.4,0xb8bcc4,x+w*.22,h+.9,z-d*.15); if(w>14) box(1.4,.8,1.2,0xb8bcc4,x-w*.25,h+.8,z+d*.2); }
  }
  // front centre & tangent
  const fx=x+F.nx*(w/2), fz=z+F.nz*(d/2), tx=F.nz, tz=-F.nx; // tangent (to the right when looking at the facade)... sign irrelevant
  const dOff=o.doorOff||0;
  const dx=fx+tx*dOff, dz=fz+tz*dOff;
  if(o.door!==false){
    const door=rbox(2.1,2.9,.3,.08,o.doorColor||0x7a4a2c,dx+F.nx*.1,1.45,dz+F.nz*.1); door.rotation.y=F.ry;
    if(o.glassDoor){ const gl=box(1.5,2,.06,MB(0x9ad7ef),0,.15,.17,door); gl.castShadow=false; }
    const knob=sph(.09,0xf0c040,.7,-.05,.2,door);
    const step=box(3,.18,1,0xb9aa96,dx+F.nx*.6,.3,dz+F.nz*.6); step.rotation.y=F.ry;
  }
  if(o.sign){
    const s=o.sign; const sw=s.w||Math.min(frontW*.8,13), sh=s.h||1.7;
    const sy=s.y||Math.min(h-1, (h/floors)+.4+sh/2);
    const m=sign(s.text,sw,sh,s); place(m,fx+tx*(s.off||0)+F.nx*.2,sy,fz+tz*(s.off||0)+F.nz*.2,F.ry);
    if(!s.neon){ const back=box(sw+.3,sh+.3,.15,s.frameC||0x2b2926,fx+tx*(s.off||0)+F.nx*.12,sy,fz+tz*(s.off||0)+F.nz*.12); back.rotation.y=F.ry; }
  }
  if(o.awning) awning(dx,(h/floors)*.85,dz,Math.min(frontW*.85,o.awningW||frontW*.85),face,o.awning[0],o.awning[1]);
  solid(x-w/2,z-d/2,x+w/2,z+d/2,h);
  const door={x:dx+F.nx*2.2,z:dz+F.nz*2.2,face,ry:F.ry};
  return {body,door,fx,fz,F};
}
function house(x,z,face,wall,roofC,o={}){
  const w=o.w||12, d=o.d||10, h=o.h||4.4;
  const b=building({x,z,w,d,h,face,wall,roof:'gable',roofC,floors:o.floors||1,colW:3.6,frame:'#ffffff',blinds:true,doorColor:o.doorColor||pickS([0x3a6ea5,0xd35454,0x2f7d5b,0x7a4a2c]),door:o.door,doorOff:o.doorOff,stains:o.stains});
  return b;
}

// ---------- props
function palm(x,z,s=1){
  const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g);
  const dir=rnd()*Math.PI*2, bend=RS(.15,.35); let px=0,pz=0,py=0;
  for(let i=0;i<6;i++){ const seg=cyl(.24*s*(1-i*.06),.28*s*(1-i*.06),1.4*s,i%2?0xa17a52:0x8d6744,px,py+.7*s,pz,g,8); seg.rotation.z=Math.cos(dir)*bend*i*.12; seg.rotation.x=Math.sin(dir)*bend*i*.12; px+=Math.sin(dir)*bend*i*.12*1.4*s*.5; pz+=Math.cos(dir)*bend*i*.12*1.4*s*.5; py+=1.33*s; }
  const top=new THREE.Group(); top.position.set(px,py,pz); g.add(top);
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2+RS(-.2,.2); const lp=new THREE.Group(); lp.rotation.y=a; top.add(lp);
    const leaf=mk(new THREE.SphereGeometry(1,10,6),i%2?0x37a64a:0x2c8f3c,0,-.25*s,1.55*s,lp); leaf.scale.set(.45*s,.09*s,1.75*s); leaf.rotation.x=.42; }
  for(let i=0;i<3;i++) sph(.2*s,0x6b4a2a,Math.cos(i*2.1)*.3*s,-.25*s,Math.sin(i*2.1)*.3*s,top);
  pillars.push({x,z,r:.42*s}); return g;
}
function lamp(x,z,ry=0){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; scene.add(g);
  cyl(.1,.14,6.2,0x3d4a5c,0,3.1,0,g,8); box(.14,.14,1.6,0x3d4a5c,0,6.15,.75,g); const head=mk(new THREE.BoxGeometry(.6,.25,.9),LAMP,0,6,1.45,g);
  pillars.push({x,z,r:.18}); return g;
}
function hydrant(x,z){ const g=new THREE.Group(); g.position.set(x,.22,z); scene.add(g); cyl(.2,.24,.7,0xe63b2e,0,.35,0,g,10); sph(.2,0xe63b2e,0,.72,0,g); cyl(.08,.08,.5,0xe63b2e,0,.45,0,g,8).rotation.z=Math.PI/2; pillars.push({x,z,r:.25}); }
function bench(x,z,ry=0){ const g=new THREE.Group(); g.position.set(x,.22,z); g.rotation.y=ry; scene.add(g); box(2.4,.12,.7,0xc0773a,0,.55,0,g); box(2.4,.6,.1,0xc0773a,0,.95,-.32,g); for(const s of[-1,1]) box(.1,.55,.6,0x3d4a5c,s*1.05,.27,0,g); pillars.push({x,z,r:.6}); }
function trashcan(x,z){ const g=new THREE.Group(); g.position.set(x,.22,z); scene.add(g); cyl(.35,.3,1,0x2f7d5b,0,.5,0,g,12); cyl(.38,.38,.1,0x24614a,0,1.02,0,g,12); pillars.push({x,z,r:.38}); return g; }
function hedge(x0,z0,x1,z1,h=1.1){ const w=Math.abs(x1-x0)||.9, d=Math.abs(z1-z0)||.9; rbox(w,h,d,.35,0x3f9e46,(x0+x1)/2,.22+h/2,(z0+z1)/2,scene); solid(Math.min(x0,x1)-(w===.9?.45:0),Math.min(z0,z1)-(d===.9?.45:0),Math.max(x0,x1)+(w===.9?.45:0),Math.max(z0,z1)+(d===.9?.45:0),h); }
function fence(x0,z0,x1,z1,c=0xf4efe4){ const len=Math.hypot(x1-x0,z1-z0), a=Math.atan2(x1-x0,z1-z0); const g=new THREE.Group(); g.position.set((x0+x1)/2,.22,(z0+z1)/2); g.rotation.y=a; scene.add(g);
  box(.08,.12,len,c,0,.8,0,g); box(.08,.12,len,c,0,.4,0,g); for(let i=0;i<=len/1.2;i++) box(.12,1.1,.12,c,0,.55,-len/2+i*1.2,g);
  const t=.15; solid(Math.min(x0,x1)-t,Math.min(z0,z1)-t,Math.max(x0,x1)+t,Math.max(z0,z1)+t,1.2); }
function parkedCar(x,z,ry,c){ const g=makeCar(c); g.position.set(x,0,z); g.rotation.y=ry; scene.add(g); const s=Math.abs(Math.sin(ry))>.7; solid(x-(s?2.3:1.1),z-(s?1.1:2.3),x+(s?2.3:1.1),z+(s?1.1:2.3),1.6); return g; }
function umbrella(x,z,c){ const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g); cyl(.06,.06,3,0xf4f1e8,0,1.5,0,g,6); const u=mk(new THREE.ConeGeometry(2,.9,10),c,0,3.1,0,g); outline(u,.03); box(1.4,.06,2.6,pickS([0xff5a5a,0x3d8bff,0xffe14d,0x4cd4a0]),1.5,.12,.6,g); pillars.push({x,z,r:.15}); }
function dumpster(x,z,ry=0,name){
  const g=new THREE.Group(); g.position.set(x,.22,z); g.rotation.y=ry; scene.add(g);
  rbox(2.8,1.4,1.6,.08,0x2f7d5b,0,.75,0,g,.02); const lid=box(2.9,.12,1.7,0x24614a,0,1.5,-.05,g); lid.rotation.x=-.08;
  box(.12,.12,1.7,0x1c4a38,-1.45,.4,0,g); const s=sign('NO DUMPING',1.6,.4,{bg:'#f4f1e8',fg:'#a62020',border:'#a62020'}); place(s,0,.85,.81,0,g);
  const sx=Math.abs(Math.sin(ry))>.7; solid(x-(sx?.9:1.5),z-(sx?1.5:.9),x+(sx?.9:1.5),z+(sx?1.5:.9),1.6);
  DUMPSTERS.push({x,z,g,name,lastNight:-1,door:{x:x+Math.sin(ry)*1.9,z:z+Math.cos(ry)*1.9}});
}
function garageSale(x,z,ry,id){
  const g=new THREE.Group(); g.position.set(x,.22,z); g.rotation.y=ry; scene.add(g);
  box(3.4,.1,1.3,0xf4efe4,0,.85,0,g); for(const s of[-1,1]) for(const t of[-1,1]) box(.08,.85,.08,0x8a8f96,s*1.5,.42,t*.5,g);
  const piles=[]; for(let i=0;i<3;i++){ const p=rbox(.8,.35,.7,.12,0x999999,-1.05+i*1.05,1.08,0,g); piles.push(p); }
  const board=sign('GARAGE SALE',2.4,.9,{bg:'#fff8c4',fg:'#c0392b',border:'#c0392b',font:'"Comic Sans MS","Marker Felt",cursive'});
  place(board,0,1.45,-1.6,0,g); box(.08,1.1,.08,0x8a6644,0,.6,-1.62,g);
  pillars.push({x,z,r:1.6});
  return {g,piles};
}

// ---------- ROW HOUSES & NEIGHBOURHOOD
const HOUSE_COLORS=[0xffd4a3,0xa8e6cf,0xffaaa5,0xdcedc1,0xbde0fe,0xffc8dd,0xfff1a8,0xcdb4db];
const ROOFS=[0xc8553d,0x5b7db1,0x8d6e63,0x4f7d5c,0xb5838d];
// NW block (residential) : houses facing the 0-street
POI.home=house(-70,-18,'s',0xd9c7a0,0x8d6e63,{stains:true,doorColor:0x6b4a32}); // parents' house
house(-92,-18,'s',0xffaaa5,0xc8553d); house(-48,-18,'s',0xbde0fe,0x5b7db1);
house(-92,-58,'n',0xfff1a8,0x8d6e63); house(-70,-58,'n',0xa8e6cf,0xc8553d); house(-48,-58,'n',0xcdb4db,0x4f7d5c);
lawn(-101,-66,-39,-9);
for(const x of [-81,-59]) { fence(x,-9.6,x,-25); }
fence(-101,-38,-39,-38,0xe8dcc8);
asphalt(-64,-23,-54,-9); // driveway
hedge(-100,-9.5,-86,-9.5); hedge(-42,-9.5,-40,-9.5);
// basement side door (east side of parents' house)
{ const d=rbox(.25,2.4,1.6,.05,0x4a3a2a,-63.9,1.1,-20); const s=sign('BASEMENT',1.6,.45,{bg:'#2b2926',fg:'#efe9df',border:null}); place(s,-63.7,2.65,-20,Math.PI/2);
  box(.6,.12,2.4,0x9a8f80,-63.4,.3,-20); for(let i=0;i<3;i++) box(.08,.9,.08,0x555555,-63.2,.7,-21.2+i*1.2);
  POI.basement={x:-62,z:-20}; }
// NC block : the shops
POI.sew=building({x:-14,z:-18,w:14,d:16,h:7,face:'s',wall:0xf7a8b8,trim:0xd9668a,shop:true,goods:['#ff6b6b','#ffe66d','#4ecdc4','#ffffff'],floors:2,colW:3.4,glassDoor:true,doorColor:0xd9668a,
  sign:{text:'SEW & SEW SUPPLY',bg:'#fff4f6',fg:'#c2185b',border:'#c2185b',w:11,h:1.6},awning:['#ffffff','#e05780']});
POI.thrift=building({x:6,z:-19,w:22,d:18,h:8.5,face:'s',wall:0xffe08a,trim:0xe3a92f,shop:true,goods:['#c0392b','#3d6fb6','#4f9d69','#efe6d2','#9a6430'],floors:2,colW:4,glassDoor:true,doorColor:0x2f6e9e,
  sign:{text:'BIN PALACE',sub:'THRIFT BY THE POUND',bg:'#2f6e9e',fg:'#ffe08a',border:'#ffe08a',w:14,h:2.4,y:6.5}});
POI.realty=building({x:28,z:-16,w:10,d:12,h:6.2,face:'s',wall:0xffffff,trim:0x2a9d8f,shop:true,goods:['#2a9d8f','#e9c46a'],floors:2,colW:3,glassDoor:true,doorColor:0x2a9d8f,
  sign:{text:'FIXE BEACH REALTY',bg:'#2a9d8f',fg:'#ffffff',border:'#ffffff',w:8.6,h:1.4},awning:['#2a9d8f','#ffffff']});
asphalt(34,-26,44,-8);
for(let i=0;i<3;i++) box(.15,.02,4,0xffffff,35.5+i*3,.25,-14);
building({x:10,z:-57,w:64,d:20,h:14,face:'n',wall:0xc9b8e8,trim:0x8e7cc3,floors:4,colW:4,stripe:'rgba(255,255,255,.45)',door:true});
// back alley
asphalt(-24,-46,44,-29);
dumpster(-18,-31.6,Math.PI,'behind Sew & Sew'); dumpster(1,-31.6,Math.PI,'behind Bin Palace'); dumpster(14,-31.6,Math.PI,'behind Bin Palace');
fence(-24,-46.5,44,-46.5,0xb0a89a);
// NE block : beach front
building({x:75,z:-52,w:30,d:24,h:30,face:'e',wall:0xffc9a8,trim:0xff8a65,floors:8,colW:3.6,stripe:'rgba(255,255,255,.6)',sign:{text:'FIXE PALMS HOTEL',bg:'#ff8a65',fg:'#ffffff',neon:'#ffd0b8',border:null,w:16,h:2.6,y:26.5},emC:0xfff0c8});
building({x:78,z:-20,w:16,d:14,h:6,face:'e',wall:0x7ed6df,trim:0x22a6b3,shop:true,goods:['#ff7979','#f9ca24','#badc58'],floors:1,colW:4,sign:{text:'SURF SHACK',bg:'#f9ca24',fg:'#1e3799',border:'#1e3799',w:10,h:1.5},awning:['#ffffff','#22a6b3']});
// SW block : MOTEL BS turf
asphalt(-104,6,-38,34);
POI.motel=building({x:-78,z:40,w:44,d:12,h:7.6,face:'n',wall:0xffb6c1,trim:0xe56b8a,floors:2,colW:3.2,motel:true,doorC:'#2f6e9e',stains:true,door:false,
  sign:{text:'SUNSET MOTEL',bg:'#e56b8a',fg:'#fff7d6',neon:'#ff9ad0',border:null,w:12,h:1.8,y:9}});
// balcony walkway
box(44,.25,2,0xe8e0d0,-78,3.8,33); box(44,.9,.08,0xf4efe4,-78,4.4,32.05); for(let i=0;i<9;i++) box(.25,3.8,.25,0xf4efe4,-99+i*5.25,1.9,32.2);
for(let i=0;i<8;i++) box(.7,.25,1.8,0xd8d0c0,-50.4-i*.68,.34+i*.47,33); solid(-56,32,-49.8,34.2,2.5);
POI.office=building({x:-97,z:20,w:8,d:7,h:4,face:'e',wall:0xe56b8a,trim:0xb34766,floors:1,colW:3,shop:true,glassDoor:true,doorColor:0xb34766,sign:{text:'OFFICE',bg:'#fff7d6',fg:'#b34766',border:'#b34766',w:4,h:1}});
// pool
box(10,.3,6,0xf4efe4,-64,.25,20); flat(9,5,new THREE.MeshToonMaterial({color:0x3fd0e8,gradientMap:grad,emissive:0x1a8fb0,emissiveIntensity:.15}),-64,.42,20); solid(-69,17,-59,23,.8);
{ const pole=cyl(.25,.25,10,0x8a8f96,-60,5,9,scene,8); pillars.push({x:-60,z:9,r:.3}); const s=sign('MOTEL',5,1.8,{bg:'#3a1d3a',fg:'#ff5fa2',neon:'#ff5fa2',border:'#ff5fa2'}); place(s,-60,10.5,9.3,0); const s2=sign('VACANCY',4,.9,{bg:'#3a1d3a',fg:'#7dff9a',neon:'#7dff9a',border:null}); place(s2,-60,9.1,9.3,0); }
POI.flamingo=building({x:-44,z:47,w:12,d:30,h:7.6,face:'e',wall:0xff8fb1,trim:0xd65a86,floors:2,colW:3.2,motel:true,doorC:'#7a4a2c',stains:true,door:false,
  sign:{text:'PINK FLAMINGO',bg:'#ffffff',fg:'#d65a86',neon:'#ff8fb1',border:null,w:10,h:1.6,y:9}});
fence(-104,62,-38,62,0xb0a89a);
// SC block : club, pawn, laundromat, houses
POI.club=building({x:-12,z:18,w:18,d:16,h:8,face:'n',wall:0x3b1f4a,trim:0x7b2cbf,floors:1,noWin:true,doorColor:0x111111,
  sign:{text:'VELVET',bg:'#1a0d24',fg:'#ff4fd8',neon:'#ff4fd8',border:null,w:10,h:2.4,y:6}});
for(let i=0;i<4;i++){ cyl(.08,.1,1,0xf0c040,-6+i*1.6,.72,8.6,scene,8); } box(4.8,.06,.06,0xc0392b,-3.6,1.1,8.6);
POI.pawn=building({x:8,z:16,w:12,d:12,h:6,face:'n',wall:0xb8e994,trim:0x78e08f,shop:true,goods:['#f6b93b','#e55039','#4a69bd'],floors:1,colW:3,glassDoor:true,doorColor:0x38ada9,
  sign:{text:'LUCKY PAWN',bg:'#f6b93b',fg:'#2c2c54',border:'#2c2c54',w:8,h:1.5},awning:['#38ada9','#ffffff']});
building({x:28,z:16,w:14,d:12,h:6,face:'n',wall:0x9ad0ec,trim:0x3c8dbc,shop:true,goods:['#ffffff','#dfe6e9'],floors:1,colW:3,glassDoor:true,
  sign:{text:'SUDS LAUNDROMAT',bg:'#ffffff',fg:'#3c8dbc',border:'#3c8dbc',w:10,h:1.4}});
house(-10,58,'s',0xfff1a8,0x5b7db1); house(12,58,'s',0xa8e6cf,0xc8553d); house(32,58,'s',0xffc8dd,0x8d6e63,{w:10});
lawn(-21,48,41,66); for(const x of [1,23]) fence(x,52,x,68);
dumpster(-4,28.4,0,'behind Velvet'); dumpster(28,24.6,0,'behind the laundromat');
asphalt(-24,24,44,38);
// SE block : beach club
building({x:80,z:25,w:22,d:22,h:5,face:'e',wall:0xf4f1de,trim:0xe07a5f,floors:1,colW:3,shop:true,goods:['#f2cc8f','#81b29a'],glassDoor:true,
  sign:{text:'THE SANDBAR',sub:'BEACH CLUB',bg:'#e07a5f',fg:'#f4f1de',border:'#f4f1de',w:11,h:2},awning:['#e07a5f','#f4f1de']});
building({x:78,z:56,w:24,d:18,h:12,face:'e',wall:0xb5ead7,trim:0x55c2a0,floors:3,colW:3.6,stripe:'rgba(255,255,255,.6)'});
{ const k=building({x:65,z:10,w:5,d:4,h:3.2,face:'e',wall:0xffffff,trim:0xff6b9d,floors:1,colW:2,door:false,shop:true,goods:['#ff6b9d','#feca57','#48dbfb'],sign:{text:'ICE CREAM',bg:'#ff6b9d',fg:'#ffffff',border:'#ffffff',w:4,h:.9}}); }
// outer strips
for(const [x,z] of [[-70,-92],[10,-92],[75,-92]]) building({x,z,w:x===75?36:48,d:16,h:9,face:'s',wall:pickS([0xd6cfc4,0xc7c1b5,0xe0d4c0]),trim:0x8a8278,floors:2,colW:6,stains:true,door:true,doorColor:0x5a6270,sign:{text:pickS(['FIXE STORAGE','DOCK SUPPLY CO.','COLD STORAGE']),bg:'#5a6270',fg:'#f4f1e8',border:null,w:9,h:1.3}});
for(const z of [-55,-25,25,55]) house(-127,z,'e',pickS(HOUSE_COLORS),pickS(ROOFS),{w:10,d:12});
for(const x of [-90,-62,-34]) house(x,93,'n',pickS(HOUSE_COLORS),pickS(ROOFS),{d:12});
{ asphalt(0,82,40,103); for(const s of[-1,1]){ cyl(.12,.12,3.4,0xdddddd,20+s*17,1.9,92.5,scene,6); box(1.8,1.1,.1,0xffffff,20+s*16.6,3.2,92.5).rotation.y=Math.PI/2; } box(.15,.02,20,0xffffff,20,.26,92.5); }
house(70,93,'n',0xffd4a3,0xc8553d,{w:16});
// street dressing
for(const x of XS) for(const z of [-90,-45,-30,30,45,90]) if(rnd()<.85) lamp(x+(x===OCEAN_X?RW/2+.6:-RW/2-.6),z,x===OCEAN_X?-Math.PI/2:Math.PI/2);
for(const z of HZ) for(const x of [-125,-100,-80,-38,16,46,70]) lamp(x,z-RW/2-.6,0);
for(const [x,z] of [[-37,-6.7],[-23,6.7],[43,-6.7],[57,6.7],[-103,-6.7],[-37,6.7]]) hydrant(x,z);
for(const [x,z,r] of [[-21,-9.2,0],[20,9.4,Math.PI],[58.6,-30,Math.PI/2],[58.6,44,Math.PI/2],[111.4,-40,-Math.PI/2],[111.4,40,-Math.PI/2],[111.4,0,-Math.PI/2]]) bench(x,z,r);
for(const [x,z] of [[-25,-6.8],[22,-6.8],[-39,6.8],[45,6.8],[56.8,-14],[93.2,14]]) trashcan(x,z);
// palms
for(let z=-96;z<=96;z+=12) palm(OCEAN_X-RW/2-1.4,z+RS(-1,1),RS(.9,1.15));
for(let z=-92;z<=92;z+=16) palm(OCEAN_X+RW/2+6.5,z,RS(1,1.25));
for(const [x,z] of [[-100,24],[-40,10],[-86,-11],[-52,-11],[60,40],[92,-8],[-20,64],[40,66],[-128,0],[-128,-75],[-128,75]]) palm(x,z,RS(.85,1.1));
for(let i=0;i<9;i++) umbrella(RS(118,146),RS(-90,90),pickS([0xff5a5a,0xffe14d,0x3d8bff,0xff9ad0,0x4cd4a0]));
{ const g=new THREE.Group(); g.position.set(135,0,-10); scene.add(g); for(const s of[-1,1]) for(const t of[-1,1]) cyl(.1,.1,3.5,0xf4f1e8,s*1,1.75,t*1,g,6); box(2.8,.2,2.8,0xf4f1e8,0,3.5,0,g); rbox(2.6,1.6,2.6,.1,0xff4444,0,4.4,0,g); box(3,.25,3,0xffffff,0,5.3,0,g); pillars.push({x:135,z:-10,r:1.6}); const s=sign('LIFEGUARD',2.2,.5,{bg:'#ffffff',fg:'#ff4444'}); place(s,0,4.5,1.32,0,g); }
for(let i=0;i<4;i++) parkedCar(-96+i*12,14,0,pickS([0xff6b6b,0x4ecdc4,0xffe66d,0xaa96da,0x95a5a6]));
parkedCar(38,-20,Math.PI/2,0xe0e0e0);
// map edges
solid(WORLD.x0-10,WORLD.z0-10,WORLD.x0,WORLD.z1+10,6); solid(WORLD.x0-10,WORLD.z0-10,WORLD.x1+10,WORLD.z0,6);
solid(WORLD.x0-10,WORLD.z1,WORLD.x1+10,WORLD.z1+10,6); solid(WORLD.x1,WORLD.z0-10,WORLD.x1+10,WORLD.z1+10,6);
const GARAGE=[ {id:0,name:"Bev's garage sale",x:-96.5,z:-11.2,ry:0,...garageSale(-96.5,-11.2,0,0),stock:[],open:[8,16]},
               {id:1,name:"Ray's garage sale",x:-14.5,z:65.6,ry:0,...garageSale(-14.5,65.6,0,1),stock:[],open:[8,16]} ];
const zoneOf=(x,z)=> x>OCEAN_X-RW/2?'beach': (x<-30&&z>0&&z<75)?'motel': (x>50)?'beachstreet':'hood';

// ---------- the BASEMENT (interior, far away, dollhouse cut-away)
const BX=800, BZ=800;
const basement=new THREE.Group(); basement.position.set(BX,0,BZ); scene.add(basement);
const B={w:16,d:11};
{ const fl=canvasTex(128,128,(g,W,H)=>{ g.fillStyle='#8f8a7a'; g.fillRect(0,0,W,H); for(let i=0;i<4;i++) for(let j=0;j<4;j++){ g.fillStyle=(i+j)%2?'#9c9684':'#857f6f'; g.fillRect(i*32,j*32,32,32);} for(let i=0;i<8;i++){ g.fillStyle=`rgba(70,60,20,${.15+Math.random()*.2})`; g.beginPath(); g.ellipse(Math.random()*W,Math.random()*H,6+Math.random()*12,4+Math.random()*8,0,0,7); g.fill(); } });
  fl.wrapS=fl.wrapT=THREE.RepeatWrapping; fl.repeat.set(4,3);
  const f=new THREE.Mesh(new THREE.BoxGeometry(B.w,.3,B.d),new THREE.MeshToonMaterial({map:fl,gradientMap:grad})); f.position.y=-.15; f.receiveShadow=true; basement.add(f);
  const wallT=canvasTex(128,64,(g,W,H)=>{ g.fillStyle='#b9b0a0'; g.fillRect(0,0,W,H); g.strokeStyle='rgba(0,0,0,.12)'; for(let y=0;y<H;y+=8){ for(let x=(y/8)%2*8;x<W;x+=16){ g.strokeRect(x,y,16,8);} } for(let i=0;i<5;i++){ g.fillStyle=`rgba(60,70,30,${.1+Math.random()*.15})`; g.fillRect(Math.random()*W,Math.random()*H*.6,6,H*.5);} });
  wallT.wrapS=wallT.wrapT=THREE.RepeatWrapping; wallT.repeat.set(3,1);
  const wm=new THREE.MeshToonMaterial({map:wallT,gradientMap:grad});
  const back=mk(new THREE.BoxGeometry(B.w,4.2,.4),wm,0,2.1,-B.d/2,basement); const l=mk(new THREE.BoxGeometry(.4,4.2,B.d),wm,-B.w/2,2.1,0,basement); const r=mk(new THREE.BoxGeometry(.4,4.2,B.d),wm,B.w/2,2.1,0,basement);
  mk(new THREE.BoxGeometry(B.w,.7,.3),wm,0,.35,B.d/2,basement); // low front wall (cut-away)
  // small high window with daylight
  const win=mk(new THREE.BoxGeometry(2.4,.8,.1),GLASS,-3,3.4,-B.d/2+.25,basement);
  // pipes
  cyl(.12,.12,B.w-.6,0x8a8f96,0,3.8,-B.d/2+.5,basement,8).rotation.z=Math.PI/2; cyl(.09,.09,4,0xb87333,B.w/2-.5,2,-B.d/2+.5,basement,8);
  // bulb
  cyl(.02,.02,1,0x222222,0,4.2,0,basement,4); const bulb=sph(.18,LAMP,0,3.6,0,basement);
  // bed (decor)
  rbox(2.4,.5,4.2,.1,0x6b5d4f,-6.4,.25,-2.8,basement); rbox(2.2,.25,4,.12,0xd8cfb8,-6.4,.6,-2.8,basement); rbox(1.5,.25,.8,.12,0xf4efe4,-6.4,.82,-4.3,basement);
  const blanket=rbox(2.25,.12,2.4,.06,0x5f7d95,-6.4,.78,-2,basement);
  // couch + TV
  rbox(4,.8,1.6,.25,0x8e6b3e,-3.2,.4,3.2,basement); rbox(4,1.2,.5,.2,0x7a5a33,-3.2,1,3.9,basement); for(const s of[-1,1]) rbox(.5,1,1.6,.2,0x7a5a33,-3.2+s*2.05,.7,3.2,basement);
  rbox(1.4,.5,.9,.1,0x4a3a2a,-3.2,.25,.2,basement); const tv=rbox(1.8,1.1,.8,.12,0x222222,-3.2,1.05,.2,basement); const scr=box(1.5,.8,.05,new THREE.MeshBasicMaterial({color:0x6fc3ff}),0,0,-.43,tv); scr.castShadow=false; tv.rotation.y=Math.PI;
  // table + chair (sewing spot)
  rbox(3.4,.15,1.8,.05,0xa0784a,2.5,1.25,-3.6,basement); for(const s of[-1,1]) for(const t of[-1,1]) box(.12,1.2,.12,0x7a5a33,2.5+s*1.55,.6,-3.6+t*.75,basement);
  rbox(1,.12,1,.05,0xa0784a,2.5,.75,-2.1,basement); box(1,1,.12,0xa0784a,2.5,1.25,-1.6,basement); for(const s of[-1,1]) for(const t of[-1,1]) box(.09,.75,.09,0x7a5a33,2.5+s*.42,.37,-2.1+t*.42,basement);
  // shelf / stash (cardboard boxes)
  for(let i=0;i<3;i++) rbox(1.2,.9+i*.2,1.1,.05,i%2?0xb08a5b:0xc29a6b,4.2+i*1.3,.45+i*.1,4.7,basement);
  // stairs (exit) back-right
  for(let i=0;i<7;i++) box(2,.3+i*.42,.85,0x8a7a66,6.6,(.3+i*.42)/2,1.2-i*.85,basement); box(1.8,2.6,.2,0x4a3a2a,6.6,4.2,-5.3,basement);
  // gross details
  for(let i=0;i<3;i++) rbox(.9,.1,.9,.02,0xd8a45a,0.5+i*.4,.05+i*.1,4.2-i*.2,basement); // pizza boxes
  rbox(1.6,.6,1.2,.3,0x7d8fa3,-2.6,.3,-4.4,basement); // laundry pile
  const ss=sign('SDF',1.6,1,{bg:'#efe9df',fg:'#2b2926',font:'"Times New Roman",Tinos,serif',stretch:1.5}); place(ss,0,2.6,-B.d/2+.22,0,basement);
}
const machineSpot=new THREE.Group(); machineSpot.position.set(2.5,1.33,-3.7); basement.add(machineSpot);
function buildMachine(pro){ machineSpot.clear(); const c=pro?0x2b6cb0:0xe8e2d0; rbox(1.4,.5,.6,.1,c,0,.25,0,machineSpot); rbox(.35,.9,.5,.1,c,-.5,.7,0,machineSpot); rbox(1.2,.3,.5,.1,c,-.05,1.05,0,machineSpot); cyl(.04,.04,.45,0x999999,.45,.7,0,machineSpot,6); sph(.12,0x222222,-.62,.95,.3,machineSpot); }
const ghostSpot=mk(new THREE.BoxGeometry(1.5,.05,.7),new THREE.MeshBasicMaterial({color:0xffe14d,transparent:true,opacity:.6}),2.5,1.36,-3.7,basement);
const BPOI={ exit:{x:BX+6.6,z:BZ+2.5}, machine:{x:BX+2.5,z:BZ-1.4}, stash:{x:BX+4.6,z:BZ+3.4}, couch:{x:BX-3.2,z:BZ+1.7}, tv:{x:BX-1.4,z:BZ+.2}, bed:{x:BX-4.6,z:BZ-2.8} };
const IN_SOLIDS=[
  [-B.w/2-1,-B.d/2-1,B.w/2+1,-B.d/2+.25],[-B.w/2-1,-B.d/2,-B.w/2+.25,B.d/2+1],[B.w/2-.25,-B.d/2,B.w/2+1,B.d/2+1],[-B.w/2,B.d/2-.2,B.w/2,B.d/2+1],
  [-7.6,-5,-5.2,-.6],[-5.3,2.3,-1.1,4.5],[-4,-.3,-2.4,.7],[.7,-4.6,4.3,-2.7],[3.5,4.1,7.6,5.5],[5.6,-5.5,7.6,1.65],
].map(([a,b,c,d])=>solid(BX+a,BZ+b,BX+c,BZ+d,4));

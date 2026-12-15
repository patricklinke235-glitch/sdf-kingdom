// ===================== 04g BLACKWOOD PLACES (step 4, design document 7.1, 6.2, 6.4 item 2, the Places section) : past Hobb Garrow's barrier.
// The black brook (its water ; the groove and its black bed are in 02_terrain.js), The Woodcutter's Hut (Bram Ashfell's cabin, his notebook),
// Thornhollow Cottage (outside only, hidden in a corner : walking near it finds it), the goblin camp's stake fence and its smoke.
// Anchors (WOODHUT, THORNHOLLOW, GCAMP, BROOK_PTS) are in 01e_map.js ; their pads are reserved in 02_terrain.js.
// Static parts go through Frame (merged at the end) ; the hut's roof is a real mesh, hidden while you stand inside (the cutaway).
// a small private random stream, so this file does not shift the shared RS / rnd stream the other files use
let _bwpS=0x2b1d9;
function bwpR(a=0,b=1){ _bwpS=(_bwpS+0x6D2B79F5)|0; let t=Math.imul(_bwpS^_bwpS>>>15,1|_bwpS); t=t+Math.imul(t^t>>>7,61|t)^t; return a+(b-a)*(((t^t>>>14)>>>0)/4294967296); }
const bwpQ=v=>Math.round(v*10)/10;   // lengths rounded, so the geometry cache stays small
// a Frame whose parts become real meshes in one Group (it can be hidden), instead of being merged into the static cells
class BwpDyn extends Frame{
  constructor(x,y,z,ry=0,bag=null){ super(x,y,z,ry); this.bk=bag||new Map(); }   // frames that share a bag end up in the same few meshes
  geo(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){ const m=typeof mat==='number'?MC(mat):mat, g=geo.index?geo.toNonIndexed():geo.clone(); g.applyMatrix4(this.local(x,y,z,rx,ry,rz,sx,sy,sz));
    for(const k of Object.keys(g.attributes)) if(!KEEP.includes(k)) g.deleteAttribute(k);
    if(!g.attributes.uv) g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); g.morphAttributes={};
    let b=this.bk.get(m); if(!b) this.bk.set(m,b=[]); b.push(g); return this; }
  build(cull=false){ return bwpBuild(this.bk,cull); } }
function bwpBuild(bag,cull){ const grp=new THREE.Group(); for(const [m,list] of bag){ const g=mergeGeometries(list,false); g.computeBoundingSphere(); const me=new THREE.Mesh(g,m); me.castShadow=me.receiveShadow=true; me.matrixAutoUpdate=false; grp.add(me); if(cull) farCull(me); } scene.add(grp); return grp; }
// ---------- materials
const BWP={water:[],hutRoof:null,hutIn:false};
const BWP_LOG=new THREE.MeshLambertMaterial({map:barkTex().map,color:0x5a4a62});            // black logs (#1A1420 once the bark is under it)
const BWP_PLOG=new THREE.MeshLambertMaterial({map:barkTex().map,color:0xb07ad0});           // purple logs (the Places section : "piles de bûches violettes")
const BWP_CUT=MC(0x7a5a40), BWP_HAFT=MC(0x3a2618), BWP_STAKE=MC(0x2e2018);
const BWP_STONE=new THREE.MeshLambertMaterial({map:mossTex().map,color:0x9a84c0,flatShading:true});   // stones with violet moss (#4B3A63, 7.1)
const BWP_BONE=new THREE.MeshLambertMaterial({map:boneTex().map,flatShading:true});
const BWP_LEAF=new THREE.MeshLambertMaterial({map:LEAF.twisted.map,color:0x8a5cc0,flatShading:true});  // the Blackwood canopy colour, for trees built by hand here
const BWP_CLAW=new THREE.MeshLambertMaterial({map:canvasTex(64,128,(g,W,H)=>{ g.fillStyle='#1e1612'; g.fillRect(0,0,W,H);
  for(let x=0;x<W;x+=16){ g.fillStyle=`rgb(${46+Math.random()*14},${34+Math.random()*10},${26+Math.random()*8})`; g.fillRect(x+1,0,14,H); }
  g.strokeStyle='rgba(200,184,150,.85)'; g.lineCap='round'; for(let k=0;k<4;k++){ g.lineWidth=2.4; g.beginPath(); g.moveTo(12+k*10,40+k*3); g.lineTo(24+k*10,96+k*2); g.stroke(); }   // four claw gouges
  speckle(g,W,H,500,.2,false,1.5); })});
const BWP_WIN=(()=>{ const t=canvasTex(64,64,(g,W,H)=>{ const gr=g.createRadialGradient(W/2,H*.55,3,W/2,H*.55,W*.8); gr.addColorStop(0,'#fff6c0'); gr.addColorStop(.5,'#ffd060'); gr.addColorStop(1,'#8a5a10'); g.fillStyle=gr; g.fillRect(0,0,W,H);
  g.strokeStyle='#1a1008'; g.lineWidth=5; g.strokeRect(2,2,W-4,H-4); g.lineWidth=3; g.beginPath(); g.moveTo(W/2,0); g.lineTo(W/2,H); g.moveTo(0,H/2); g.lineTo(W,H/2); g.stroke(); });
  return glowMat(0x302008,0xffd060,1.6,{map:t,emissiveMap:t}); })();                     // Thornhollow's one yellow window (6.4 item 2 : strong colour, yellow)
// ---------- the black brook (7.1) : black water with slow violet streaks, draped in its groove ; mossy stones on the banks, beast bones, two fords
{ const P=BROOK.pts; let i0=0, i1=P.length-1;
  while(i0<i1&&(P[i0].x<BLACKWOOD.x0+16||slopeAt(P[i0].x,P[i0].z)>.2)) i0++;                // the ends climb into Blackwood's rims : the water starts and stops before that
  while(i1>i0&&(P[i1].x>BLACKWOOD.x1-30||slopeAt(P[i1].x,P[i1].z)>.2)) i1--;
  const streak=(glow)=>{ const t=canvasTex(64,256,(g,W,H)=>{ g.fillStyle=glow?'#262626':'#2a2236'; g.fillRect(0,0,W,H);
      for(let i=0;i<46;i++){ const x=Math.random()*W, y=Math.random()*H, l=10+Math.random()*40; g.strokeStyle=glow?`rgba(255,255,255,${.25+Math.random()*.5})`:`rgba(120,100,170,${.2+Math.random()*.4})`; g.lineWidth=1+Math.random()*1.5;
        g.beginPath(); g.moveTo(x,y); g.bezierCurveTo(x+3,y+l*.3,x-3,y+l*.6,x+(Math.random()-.5)*4,y+l); g.stroke(); } });
    t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
  const map=streak(false), em=streak(true); BWP.water.push(map,em);
  const mat=glowMat(0x4a4058,0x6a44c8,1.1,{map,emissiveMap:em,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const pos=[], uv=[], idx=[], W=2.8, SEG=4; let along=0;
  for(let i=i0;i<=i1;i++){ const p=P[i], q=P[Math.min(i+1,P.length-1)], o=P[Math.max(i-1,0)], tx=q.x-o.x, tz=q.z-o.z, tl=Math.hypot(tx,tz)||1, nx=-tz/tl, nz=tx/tl;
    if(i>i0) along+=Math.hypot(p.x-P[i-1].x,p.z-P[i-1].z);
    const w=W*Math.min(1,.4+.6*smooth((i-i0)/6))*Math.min(1,.4+.6*smooth((i1-i)/6));   // narrow at the spring and at the sink
    for(let s=0;s<=SEG;s++){ const k=s/SEG-.5, x=p.x+nx*k*w, z=p.z+nz*k*w; pos.push(x,hAt(x,z)+.08,z); uv.push(s/SEG,along/5); } }
  for(let i=0;i<i1-i0;i++) for(let s=0;s<SEG;s++){ const a=i*(SEG+1)+s, b=a+1, c=a+SEG+1, d=c+1; idx.push(a,b,c,b,d,c); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,mat); m.receiveShadow=true; m.matrixAutoUpdate=false; scene.add(m); farCull(m);
  // stones on both banks, beast bones here and there (7.1 "des os de bêtes") : all in one bag, a few long meshes instead of a dozen static cells
  const BAG=new Map(), at=(x,y,z,ry)=>new BwpDyn(x,y,z,ry,BAG);
  const RG=[0,1,2].map(k=>G('bwpStone'+k,()=>jitter(new THREE.DodecahedronGeometry(1,0),.35)));
  for(let i=i0+1;i<i1;i+=2){ const p=P[i], q=P[i+1], tx=q.x-p.x, tz=q.z-p.z, tl=Math.hypot(tx,tz)||1, nx=-tz/tl, nz=tx/tl;
    for(const side of[-1,1]){ if(bwpR()<.35) continue; const d=bwpR(1.5,2.4)*side, x=p.x+nx*d+bwpR(-.4,.4), z=p.z+nz*d+bwpR(-.4,.4), r=bwpR(.22,.6);
      at(x,hAt(x,z)-r*.35,z,bwpR(0,6.28)).geo(RG[i%3],BWP_STONE,0,0,0,bwpR(0,3),0,bwpR(0,3),r,r*bwpR(.55,.9),r*bwpR(.8,1.2)); } }
  const bone=(x,z)=>{ const f=at(x,hAt(x,z),z,bwpR(0,6.28)); for(let k=0;k<3;k++) f.geo(G('bwpBone',()=>new THREE.CylinderGeometry(.04,.05,.7,5)),BWP_BONE,bwpR(-.3,.3),.05,bwpR(-.3,.3),Math.PI/2,bwpR(0,3),0);
    if(bwpR()<.6) f.geo(G('bwpSkull',()=>{ const s=new THREE.SphereGeometry(.2,7,5); s.scale(1,.85,1.3); return s; }),BWP_BONE,bwpR(-.4,.4),.12,bwpR(-.4,.4),bwpR(-.4,.4),0,bwpR(-.5,.5)); };
  for(let n=0;n<14;n++){ const i=Math.floor(bwpR(i0+4,i1-4)), p=P[i], q=P[i+1], tx=q.x-p.x, tz=q.z-p.z, tl=Math.hypot(tx,tz)||1, d=bwpR(2.6,5)*(bwpR()<.5?-1:1); bone(p.x-tz/tl*d,p.z+tx/tl*d); }
  // two fords of flat stones (one below the hut, one on the way to the far corner) : the brook is shallow, the stones only show where to cross
  for(const fx of[WOODHUT.x-18,THORNHOLLOW.x-22]){ let i=i0, bd=1e9; for(let j=i0;j<=i1;j++){ const d=Math.abs(P[j].x-fx); if(d<bd){ bd=d; i=j; } }
    const p=P[i], q=P[i+1], tx=q.x-p.x, tz=q.z-p.z, tl=Math.hypot(tx,tz)||1, nx=-tz/tl, nz=tx/tl;
    for(let k=-2;k<=2;k++){ const x=p.x+nx*k*1.15+tx/tl*bwpR(-.3,.3), z=p.z+nz*k*1.15+tz/tl*bwpR(-.3,.3); at(x,hAt(x,z),z,bwpR(0,6)).geo(G('bwpStep',()=>jitter(new THREE.CylinderGeometry(.5,.56,.3,7),.08)),BWP_STONE,0,.06,0); } }
  // the spring (doc south end, under the rim) and the sink (doc north end, where the water goes into the rocks)
  for(const [i,dir] of [[i1,1],[i0,-1]]){ const p=P[i], q=P[i-dir], tx=p.x-q.x, tz=p.z-q.z, tl=Math.hypot(tx,tz)||1, ux=tx/tl, uz=tz/tl;
    for(let k=0;k<9;k++){ const a=(k/8-.5)*2.6, r=bwpR(1.6,2.6), x=p.x+(ux*Math.cos(a)-uz*Math.sin(a))*r, z=p.z+(uz*Math.cos(a)+ux*Math.sin(a))*r, s=bwpR(.5,1.1);
      at(x,hAt(x,z)-s*.3,z,bwpR(0,6)).geo(RG[k%3],BWP_STONE,0,0,0,bwpR(0,3),0,bwpR(0,3),s,s*bwpR(.7,1),s); if(s>.8) addSolid(x,z,s*1.3,s*1.3); }
    if(dir<0){ const h=new THREE.Mesh(new THREE.CircleGeometry(1.3,10).rotateX(-Math.PI/2),MAT.dark); h.position.set(p.x+ux*.8,hAt(p.x+ux*.8,p.z+uz*.8)+.1,p.z+uz*.8); scene.add(h); } }
  bwpBuild(BAG,true); }
// ---------- The Woodcutter's Hut (the Places section, 7.1, 6.7 : Direct). Black logs, an axe in the stump before the door, smoke still coming from the chimney.
// Inside : the stove (still warm), purple logs, beast hides on the walls, the table with Bram Ashfell's notebook. The door was clawed open.
const BWP_HUT=(()=>{ const H=WOODHUT, y0=hAt(H.x,H.z), fr=new Frame(H.x,y0,H.z,H.ry), W=7, D=6, HW=2.5, LR=.17, LS=.32, NL=8, DX0=-1.8, DX1=-.6, DH=2.05, PITCH=.62;
  const logX=(xa,xb,z,y)=>fr.geo(cylGeo(LR,LR,bwpQ(xb-xa),7,1.2),BWP_LOG,(xa+xb)/2,y,z,0,0,Math.PI/2), logZ=(x,za,zb,y)=>fr.geo(cylGeo(LR,LR,bwpQ(zb-za),7,1.2),BWP_LOG,x,y,(za+zb)/2,Math.PI/2,0,0);
  for(let k=0;k<NL;k++){ const y=LR+k*LS;
    logX(-W/2-.3,W/2+.3,-D/2,y);                                                              // back wall
    if(y<DH){ logX(-W/2-.3,DX0,D/2,y); logX(DX1,W/2+.3,D/2,y); } else logX(-W/2-.3,W/2+.3,D/2,y);   // front wall, the door gap
    for(const sx of[-1,1]) logZ(sx*W/2,-D/2-.3,D/2+.3,y+LS/2); }                              // side walls, a half log up (the corners notch)
  const rise=Math.tan(PITCH)*D/2; for(const sx of[-1,1]) fr.geo(gableGeo(D+.2,rise),MAT.plankD,sx*(W/2+.02),HW+.05,0,0,sx*Math.PI/2,0);
  // the roof : a real mesh (hidden while you are inside)
  { const dy=new BwpDyn(H.x,y0,H.z,H.ry); gableRoof(dy,W+.2,D,HW+.08,PITCH,MAT.shingle,.45); BWP.hutRoof=dy.build(); }
  // door frame, and the door : torn open, hanging on one hinge against the wall, four claw gouges on it
  for(const x of[DX0,DX1]) fr.box(.14,DH,.14,MAT.beam,x,DH/2,D/2+.12,0); fr.box(DX1-DX0+.3,.16,.16,MAT.beam,(DX0+DX1)/2,DH+.05,D/2+.12,0);
  fr.box(1.15,1.95,.07,BWP_CLAW,DX0-.62,1.02,D/2+.34,0,0,-.32,.04);
  lantern(fr,(DX0+DX1)/2,2.42,D/2+.52);                                                         // the lit lantern over a door you can go in (6.6)
  fr.box(.08,.62,.7,MAT.winDark,-W/2-.2,1.45,.6,0); for(const z of[.22,.98]) fr.box(.1,.72,.08,MAT.beam,-W/2-.22,1.45,z,0);   // a small dark window
  // the chimney (stone, on the doc south gable) : smoke still coming
  { const ch=HW+rise+1.3; fr.box(1,ch,.9,MAT.stone,W/2+.55,ch/2,-.8,1.2); fr.box(1.2,.16,1.1,MAT.stone,W/2+.55,ch+.08,-.8,1.2);
    const w=fr.world(W/2+.55,ch+.4,-.8); SMOKERS.push({x:w.x,y:w.y,z:w.z,t:0}); const s=fr.world(W/2+.55,0,-.8); addSolid(s.x,s.z,1.1,1,H.ry,y0+ch); }
  // inside : plank floor, the stove (warm), the table and the notebook, a cot without a mattress, purple logs, hides on the walls
  fr.box(W-.35,.06,D-.35,MAT.plankD,0,.03,0,1.4);
  { const sx=2.55, sz=-2.15; fr.box(.8,.85,.7,MAT.iron,sx,.45,sz,0); fr.box(.9,.06,.8,MAT.iron,sx,.9,sz,0); fr.box(.42,.07,.02,glowMat(0x2a0a04,0xff6a1a,2.6),sx,.5,sz+.36,0,0,0,0,false);
    fr.cyl(.08,.08,1.4,MAT.iron,sx,1.62,sz,6); fr.geo(cylGeo(.08,.08,1.05,6),MAT.iron,sx+.5,2.3,sz,0,0,Math.PI/2);
    const w=fr.world(sx,1.3,sz+.5); lightSrc(w.x,w.y,w.z,0xff7a2a,16,1.3); const s=fr.world(sx,0,sz); addSolid(s.x,s.z,1,.9,H.ry,y0+1); }
  const TB={x:-.5,z:-1.75}; fr.box(1.3,.07,.78,MAT.plank,TB.x,.76,TB.z,.8); for(const ax of[-.55,.55]) for(const az of[-.3,.3]) fr.box(.07,.74,.07,MAT.beam,TB.x+ax,.37,TB.z+az,0);
  fr.box(.24,.02,.32,MC(0xd8ccb0),TB.x-.12,.805,TB.z+.05,0,0,.12,-.06); fr.box(.24,.02,.32,MC(0xd0c4a4),TB.x+.12,.805,TB.z+.05,0,0,.12,.06); fr.box(.03,.03,.32,MC(0x3a2618),TB.x,.8,TB.z+.05,0,0,.12,0);   // the notebook, open
  fr.cyl(.04,.04,.1,MC(0xd8d0b0),TB.x+.45,.84,TB.z-.2,6); fr.box(.4,.45,.4,MAT.plankD,TB.x+.1,.23,TB.z+.85,.6);                     // a burnt-down candle, a stool
  { const s=fr.world(TB.x,0,TB.z); addSolid(s.x,s.z,1.35,.85,H.ry,y0+.8); }
  { const cx=-2.85, cz=-1.1; for(const ax of[-.38,.38]) fr.box(.08,.08,1.9,MAT.beam,cx+ax,.42,cz,0); for(const az of[-.9,.9]) fr.box(.84,.08,.08,MAT.beam,cx,.42,cz+az,0);
    for(let k=-3;k<=3;k++) fr.box(.76,.03,.12,MAT.plankD,cx,.45,cz+k*.26,0); for(const ax of[-.38,.38]) for(const az of[-.9,.9]) fr.box(.08,.42,.08,MAT.beam,cx+ax,.21,cz+az,0);
    const s=fr.world(cx,0,cz); addSolid(s.x,s.z,.9,2,H.ry,y0+.5); }
  const logPile=(cx,cz,rows,along='x')=>{ for(let r=0;r<rows;r++) for(let k=0;k<rows-r+1;k++){ const o=(k-(rows-r)/2)*.27; along==='x'?fr.geo(cylGeo(.13,.13,.7,6,.8),BWP_PLOG,cx,.13+r*.23,cz+o,0,0,Math.PI/2):fr.geo(cylGeo(.13,.13,.7,6,.8),BWP_PLOG,cx+o,.13+r*.23,cz,Math.PI/2,0,0); } };
  logPile(1.1,-2.4,3,'z'); logPile(2.75,.9,3,'x'); { const a=fr.world(1.1,0,-2.4), b=fr.world(2.75,0,.9); addSolid(a.x,a.z,1.2,.7,H.ry,y0+.8); addSolid(b.x,b.z,.75,1.2,H.ry,y0+.8); }
  const hide=FM('ghide2',fabTex('fur',0x3a2a1c)), leather=FM('ghide',fabTex('leather',0x5a4028));
  fr.box(1.1,.8,.02,hide,-1.6,1.55,-D/2+.2,0,0,0,.06); fr.box(.9,1.05,.02,leather,.75,1.5,-D/2+.2,0,0,0,-.05); fr.box(.02,.85,1.0,hide,W/2-.2,1.5,-.1,0,.04,0,0);
  // outside : the stump with the axe in it, chips, split logs, the woodpile under the eaves
  { const sx=1.5, sz=D/2+1.7; fr.cyl(.42,.52,.62,BWP_LOG,sx,.31,sz,9,1); fr.cyl(.41,.41,.02,BWP_CUT,sx,.625,sz,9);
    const ax=fr.sub(sx+.05,.6,sz,.7); ax.geo(cylGeo(.024,.028,.82,6),BWP_HAFT,0,.39*Math.cos(.62),.39*Math.sin(.62),.62,0,0); ax.box(.05,.2,.16,MAT.iron,0,.02,-.03,0,.62,0,0);
    for(let k=0;k<9;k++){ const a=bwpR(0,6.28), r=bwpR(.6,1.4); fr.box(.12,.03,.07,BWP_CUT,sx+Math.sin(a)*r,.02,sz+Math.cos(a)*r,0,0,bwpR(0,3),0); }
    for(let k=0;k<4;k++) fr.geo(G('bwpHalf',()=>new THREE.CylinderGeometry(.14,.14,.5,6,1,false,0,Math.PI)),BWP_PLOG,sx-.9+k*.22,.07,sz+.7,0,bwpR(-.3,.3),Math.PI/2);
    const s=fr.world(sx,0,sz); addSolid(s.x,s.z,.9,.9,H.ry,y0+.7); }
  for(let r=0;r<4;r++) for(let k=0;k<14;k++) fr.geo(cylGeo(.13,.13,.62,6,.8),BWP_PLOG,-W/2-.72,.13+r*.24,-1.9+k*.27+(r%2)*.13,0,0,Math.PI/2);
  for(const z of[-2.1,2.05]) fr.box(.1,1.1,.1,MAT.beam,-W/2-.72,.55,z,0);
  { const s=fr.world(-W/2-.72,0,0); addSolid(s.x,s.z,.8,4.4,H.ry,y0+1); }
  // the walls (the front one in two pieces round the door)
  { const top=y0+HW+.1, P=(x,z,w,d)=>{ const s=fr.world(x,0,z); addSolid(s.x,s.z,w,d,H.ry,top); };
    P(0,-D/2,W+.6,.4); for(const sx of[-1,1]) P(sx*W/2,0,.4,D+.6); P((-W/2-.3+DX0)/2,D/2,DX0+W/2+.3,.4); P((DX1+W/2+.3)/2,D/2,W/2+.3-DX1,.4); }
  return {x:H.x,z:H.z,ry:H.ry,W,D,y:y0,note:fr.world(TB.x,.8,TB.z),door:fr.world((DX0+DX1)/2,0,D/2+1)}; })();
// Bram's notebook (the Places section [PROPOSÉ] lines). Reading it the first time, you keep his last page : S.st.bramNote
function bwpReadNotebook(){ const first=!S.st.bramNote, way=docDir(GCAMP.x-WOODHUT.x,GCAMP.z-WOODHUT.z);
  say("Bram's notebook",['<i>Bram Ashfell. Wood for the castle, every tenth day.</i>','<i>Ninth night. Goblins at the brook again. Four of them.</i>',
    '<i>They carried cloth sacks toward their camp. The sacks were moving.</i>','<i>Something scratched at the door all night. I am going to look. If I don\'t come back, it\'s the camp.</i>'],
    ()=>{ if(!first) return; S.st.bramNote=true; say('',[`<i>(You tear out the last page and keep it. The tracks in the mud go ${way}, across the black brook, toward the goblin camp.)</i>`],()=>msg('<b>Bram\'s last page</b><br>"If I don\'t come back, it\'s the camp."',3.5)); }); }
addInteract({pos:BWP_HUT.note,r:1.9,label:()=>S.st.bramNote?'Read Bram\'s notebook again':'Read Bram\'s notebook',act:bwpReadNotebook});
// ---------- Thornhollow Cottage, outside (6.2, 6.4 item 2) : one storey half eaten by the forest, grey planks, a leaning shingle roof, a stone chimney,
// one yellow window. Hidden in the far corner, no path goes there. Its door has no handle yet : you can go in from step 7 (the Land Office, 6.2)
const BWP_THORN=(()=>{ const T=THORNHOLLOW, y0=hAt(T.x,T.z), fr=new Frame(T.x,y0,T.z,T.ry), W=T.w, D=T.d, H=2.6, PITCH=.55, LEAN=.06;
  fr.box(W+.35,.4,D+.35,MAT.rubble,0,.08,0,1.5);
  const wall=(xa,xb,ya,yb)=>fr.box(xb-xa,yb-ya,.18,MAT.plankG,(xa+xb)/2,(ya+yb)/2,D/2,1.5);
  fr.box(W,H,.18,MAT.plankG,0,H/2,-D/2,1.5); for(const sx of[-1,1]) fr.box(.18,H,D,MAT.plankG,sx*W/2,H/2,0,1.5);
  const DC=-1.5, WC=1.4; wall(-W/2,DC-.55,0,H); wall(DC+.55,WC-.5,0,H); wall(WC+.5,W/2,0,H); wall(WC-.5,WC+.5,0,1); wall(WC-.5,WC+.5,1.8,H); wall(DC-.55,DC+.55,2.02,H);
  for(const k of[-.58,.58]) fr.box(.09,2,.12,MAT.beam,DC+k,1,D/2+.06,0);
  fr.box(1.08,1.98,.08,MAT.plankD,DC,.99,D/2+.02,1.2); for(const y of[.45,1.5]) fr.box(1,.12,.05,MAT.plankD,DC,y,D/2+.08,0);   // the door : planks, no handle (6.6)
  fr.box(1,.8,.05,BWP_WIN,WC,1.4,D/2+.03,0,0,0,0,false); for(const [w,h,x,y] of [[1.15,.1,WC,1.83],[1.25,.12,WC,.97],[.1,.86,WC-.55,1.4],[.1,.86,WC+.55,1.4]]) fr.box(w,h,.12,MAT.beam,x,y,D/2+.06,0);
  { const w=fr.world(WC,1.4,D/2+.7); lightSrc(w.x,w.y,w.z,0xffd060,12,.2); }
  // corner posts (one leans) and the dark gaps where planks are missing
  for(const sx of[-1,1]) for(const sz of[-1,1]) fr.box(.2,H+.1,.2,MAT.beam,sx*(W/2+.02),H/2,sz*(D/2+.02),0,0,0,sx<0&&sz<0?.07:0);
  for(const [x,y] of [[-2.6,1.9],[2.9,.6],[-.2,2.2]]) fr.box(.9,.07,.02,MAT.dark,x,y,-D/2-.1,0);
  // the leaning roof : two shingle slopes that sag toward the doc west end, moss on them
  const rise=Math.tan(PITCH)*D/2, half=D/2+.4, sl=Math.hypot(half,Math.tan(PITCH)*half);
  for(const s of[-1,1]){ fr.box(W+.8,.14,sl,MAT.shingle,0,H+rise-Math.tan(PITCH)*half/2+.05,s*half/2,1.6,s*PITCH,0,LEAN);
    for(let k=0;k<3;k++){ const x=bwpR(-3,3), t=bwpR(.2,.8); fr.box(bwpR(.8,1.8),.05,bwpR(.6,1.2),MAT.moss,x,H+rise-Math.tan(PITCH)*half*t+.13+x*LEAN,s*half*t,1,s*PITCH,0,LEAN); } }
  fr.box(W+.9,.2,.26,MAT.beam,0,H+rise+.1,0,0,0,0,LEAN);
  for(const sx of[-1,1]) fr.geo(gableGeo(D+.1,rise+sx*W/2*Math.sin(LEAN)),MAT.plankG,sx*(W/2+.03),H,0,0,sx*Math.PI/2,0);
  { const cx=W/2-1.3, cz=-D/2-.45, ch=H+rise+1; fr.box(1,ch,.9,MAT.stone,cx,ch/2,cz,1.2); fr.box(1.2,.16,1.1,MAT.stone,cx,ch+.08,cz,1.2); const s=fr.world(cx,0,cz); addSolid(s.x,s.z,1.1,1,T.ry,y0+ch); }
  // the forest eating it : a twisted trunk grown against the doc north wall and leaning over the roof, roots over the back corner, ivy, young trees, brush
  { const tf=fr.sub(-W/2-.7,0,-1.1,.3), h=9.5; tf.geo(trunkGeo(h,.62,.16,t=>[t*t*3.6,Math.sin(t*3)*.5]),BARK,0,-.3,0);
    for(const [t,a,l] of [[.55,.6,3.2],[.7,-.8,2.8],[.85,2.2,2.4]]) tf.geo(branch(l,.14,1,a,t*t*3.6,h*t,Math.sin(t*3)*.5),BARK,0,-.3,0);
    for(const [x,y,z,r] of [[3.6,h+.2,.3,2.5],[2.2,h-.8,1.8,2],[4.4,h-1.4,-1.2,1.9],[1.2,h-2.4,-1.4,1.6],[3,h-.4,-2.4,1.7]]) tf.geo(clump(r,x,y,z,.7),BWP_LEAF,0,0,0);
    const s=fr.world(-W/2-.7,0,-1.1); addSolid(s.x,s.z,1.3,1.3,T.ry,y0+9); }
  for(const [x,y,z,rx,ry,rz,l] of [[-W/2+.6,H+.35,-D/2+.4,.2,.4,1.25,3.6],[-W/2-.2,1.4,-D/2-.1,0,.8,.5,3.2],[-W/2+1.6,H+.9,-.6,.5,-.3,1.4,3.4],[-W/2-.15,.3,1.8,1.45,0,.15,2.6]])
    fr.geo(cylGeo(.13,.09,l,6,1),BARK,x,y,z,rx,ry,rz);
  for(const [x,y,z,w,h] of [[-W/2-.11,1.1,-1.8,0,2],[-W/2-.11,.7,.6,0,1.3],[-2,.8,-D/2-.11,1.8,1.5],[1.2,1.6,-D/2-.11,1.2,1.1]]) fr.box(w||.04,h,w?.04:1.4,MAT.moss,x,y,z,1);
  for(const [x,z,s] of [[-6.5,-4.5,.8],[6.2,-5.5,.95],[-7.5,2.5,.7]]){ const tf=fr.sub(x,0,z,bwpR(0,6)), h=8*s; tf.geo(trunkGeo(h,.35*s,.1,t=>[Math.sin(t*3.2+x)*t,Math.cos(t*2.6+z)*t*.8]),BARK,0,-.3,0);
    const top=[Math.sin(3.2+x),Math.cos(2.6+z)*.8]; tf.geo(clump(2*s,top[0],h+.3,top[1],.75),BWP_LEAF,0,0,0); tf.geo(clump(1.5*s,top[0]+.8,h-1,top[1]-.6,.7),BWP_LEAF,0,0,0);
    const w=fr.world(x,0,z); addSolid(w.x,w.z,.6,.6); }
  for(const [x,z,r] of [[-5.2,1.5,1.3],[-5.4,-2.6,1.5],[-3,-4.6,1.4],[.5,-4.8,1.2],[3.8,-4.5,1.5],[5.3,-1.5,1.2],[5.6,2.4,1],[-5,3.8,.9]]) fr.geo(clump(r,x,r*.45,z,.6),BWP_LEAF,0,0,0);
  { const s=fr.world(0,0,0); addSolid(s.x,s.z,W+.45,D+.45,T.ry,y0+H+.2); }
  return {x:T.x,z:T.z,y:y0}; })();
const BWP_FIND_R=15;   // walking this close to Thornhollow finds it (6.2 : "tu la découvres en explorant")
// ---------- the goblin camp (7.1 : "derrière une clôture de pieux", 10 #28 : "la palissade et la fumée du camp se voient de loin") : a stake palisade
// outside 04c's ring of short stakes, open on the same side (world +z, toward the brook), a skull on each gate post, and smoke over the fire
{ const C=GCAMP, R=14.6, GATE=.62, y0=hAt(C.x,C.z), step=.4/R, wood=BWP_STAKE;
  const stake=G('bwpStake',()=>{ const c=new THREE.CylinderGeometry(.15,.17,1,6); c.translate(0,.5,0); return c; }), tip=G('bwpTip',()=>{ const c=new THREE.ConeGeometry(.15,.45,6); c.translate(0,.22,0); return c; });
  for(let a=GATE;a<=Math.PI*2-GATE+1e-6;a+=step){ const x=C.x+Math.sin(a)*R, z=C.z+Math.cos(a)*R, y=hAt(x,z), h=bwpR(2.5,3.3), f=new Frame(x,y,z,a);
    f.geo(stake,wood,0,-.3,0,0,0,0,1,h+.3,1); f.geo(tip,wood,0,h,0); }
  for(let a=GATE+.05;a<Math.PI*2-GATE-.1;a+=.2){ const b=Math.min(a+.2,Math.PI*2-GATE-.05); for(const hy of[.9,2.0]){ const xa=C.x+Math.sin(a)*(R-.22), za=C.z+Math.cos(a)*(R-.22), xb=C.x+Math.sin(b)*(R-.22), zb=C.z+Math.cos(b)*(R-.22);
      const l=Math.hypot(xb-xa,zb-za), ya=hAt(xa,za), yb=hAt(xb,zb); new Frame((xa+xb)/2,(ya+yb)/2,(za+zb)/2,Math.atan2(xb-xa,zb-za)).box(.1,.14,bwpQ(l+.2),MAT.plankD,0,hy,0,0,-Math.atan2(yb-ya,l),0,0); } }
  for(let a=GATE;a<Math.PI*2-GATE-1e-6;){ const b=Math.min(a+3/R,Math.PI*2-GATE), xa=C.x+Math.sin(a)*R, za=C.z+Math.cos(a)*R, xb=C.x+Math.sin(b)*R, zb=C.z+Math.cos(b)*R;
    addSolid((xa+xb)/2,(za+zb)/2,.5,Math.hypot(xb-xa,zb-za)+.4,Math.atan2(xb-xa,zb-za),y0+3); a=b; }
  for(const s of[-1,1]){ const a=s>0?GATE-.03:Math.PI*2-GATE+.03, x=C.x+Math.sin(a)*R, z=C.z+Math.cos(a)*R, f=new Frame(x,hAt(x,z),z,a);
    f.cyl(.22,.26,4.3,wood,0,1.95,0,7); f.geo(G('skull',()=>{ const k=new THREE.SphereGeometry(.42,8,6); k.scale(1,1.05,1.15); return k; }),BWP_BONE,0,4.35,0,0,Math.PI,0,.8,.8,.8);
    for(const h of[-1,1]) f.geo(G('ghorn',()=>new THREE.ConeGeometry(.09,.7,5)),BWP_BONE,h*.34,4.62,0,0,0,-h*.9); addSolid(x,z,.6,.6); }
  SMOKERS.push({x:C.x,y:y0+2.6,z:C.z,t:0}); }
// ---------- names on the zone line, and each frame (the hut's roof cutaway, the water, finding Thornhollow)
{ const _zn=zoneName; zoneName=function(p){ if(p.z<RIDGE_Z-4){ const d=(P)=>Math.hypot(p.x-P.x,p.z-P.z);
      if(d(WOODHUT)<13) return 'THE WOODCUTTER\'S HUT'; if(S.st.thornFound&&d(THORNHOLLOW)<13) return 'THORNHOLLOW COTTAGE'; if(d(GCAMP)<22) return 'THE GOBLIN CAMP';
      const n=roadNear(p.x,p.z); if(n.r===BROOK&&n.d<3.2) return 'THE BLACK BROOK'; }
    return _zn(p); }; }
function bwpTick(dt){ for(const t of BWP.water) t.offset.y+=dt*.12;
  { const H=BWP_HUT, dx=player.pos.x-H.x, dz=player.pos.z-H.z, c=Math.cos(H.ry), s=Math.sin(H.ry), lx=dx*c-dz*s, lz=dx*s+dz*c, inside=Math.abs(lx)<H.W/2-.1&&Math.abs(lz)<H.D/2-.1;
    if(inside!==BWP.hutIn){ BWP.hutIn=inside; BWP.hutRoof.visible=!inside; } }
  if(!S.st.thornFound&&!player.dead&&Math.hypot(player.pos.x-BWP_THORN.x,player.pos.z-BWP_THORN.z)<BWP_FIND_R){ S.st.thornFound=S.st.thornhollowFound=true;
    msg('<b>Thornhollow Cottage</b><br>A little cabin, half eaten by the forest. One window still glows.',4.5); SFX.good(); } }
{ const _tb=tickBlackwood; tickBlackwood=function(dt){ bwpTick(dt); return _tb(dt); }; }


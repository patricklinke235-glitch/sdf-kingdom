// ===================== 04 TOWN : the Low (shacks), the middle town (half-timbered), the chapel, the market, the castle
initMats();
{ const wt=windowTex(true); MAT.winLit=glowMat(0x201008,0xffffff,2.2,{map:wt,emissiveMap:wt}); }
// ---------- colliders (oriented boxes in a 16 m grid) + things you can use with E
const SOLIDS=[], SGRID={}, INTERACT=[];
function addSolid(x,z,w,d,ry=0,top=null){ const s={x,z,hw:w/2,hd:d/2,c:Math.cos(ry),s:Math.sin(ry),r:Math.hypot(w,d)/2,top:top??hAt(x,z)+(Math.hypot(w,d)>3?9:2.5)}; SOLIDS.push(s); const r=s.r+1.2;
  for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++) for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++) (SGRID[i+','+j]=SGRID[i+','+j]||[]).push(s); return s; }
function collide(p,rad){ let hit=false; const b=SGRID[Math.floor(p.x/16)+','+Math.floor(p.z/16)]; if(!b) return false;
  for(const s of b){ const dx=p.x-s.x, dz=p.z-s.z; if(dx*dx+dz*dz>(s.r+rad)**2) continue;
    const lx=dx*s.c-dz*s.s, lz=dx*s.s+dz*s.c; const cx=clamp(lx,-s.hw,s.hw), cz=clamp(lz,-s.hd,s.hd); const ox=lx-cx, oz=lz-cz, d=Math.hypot(ox,oz);
    if(d>=rad) continue; let nx,nz,pen;
    if(d>1e-4){ nx=ox/d; nz=oz/d; pen=rad-d; } else { const ex=s.hw-Math.abs(lx), ez=s.hd-Math.abs(lz); if(ex<ez){ nx=Math.sign(lx)||1; nz=0; pen=ex+rad; } else { nx=0; nz=Math.sign(lz)||1; pen=ez+rad; } }
    p.x+=(nx*s.c+nz*s.s)*pen; p.z+=(-nx*s.s+nz*s.c)*pen; hit=true; }
  return hit; }
// is a point inside a building (used to keep the camera out of walls)
function insideSolid(x,y,z){ const b=SGRID[Math.floor(x/16)+','+Math.floor(z/16)]; if(!b) return false; for(const s of b){ if(s.r<1.3||y>s.top) continue; const dx=x-s.x, dz=z-s.z, lx=dx*s.c-dz*s.s, lz=dx*s.s+dz*s.c; if(Math.abs(lx)<s.hw+.35&&Math.abs(lz)<s.hd+.35) return true; } return false; }
function solidAt(x,z,rad=.4){ const p={x,z}; return collide(p,rad); }
function addInteract(o){ INTERACT.push(o); return o; }
function offRoad(x,z,clear){ for(let k=0;k<6;k++){ const n=roadNear(x,z); if(!n.r||n.d>n.r.w/2+clear) break; const dx=x-n.p.x, dz=z-n.p.z, l=Math.hypot(dx,dz)||1; x+=dx/l*(n.r.w/2+clear-n.d+.2); z+=dz/l*(n.r.w/2+clear-n.d+.2); } return [x,z]; }
// ---------- small reusable props
const FIRES=[], FLICKER=[], SMOKERS=[];
function lantern(fr,x,y,z,hang=true){ fr.box(.06,.06,.5,MAT.iron,x,y+.18,z-.25,0); fr.box(.26,.34,.26,MAT.iron,x,y-.12,z,0); fr.box(.2,.26,.2,MAT.lantern,x,y-.12,z,0,0,0,0,false); fr.cone(.2,.16,MAT.iron,x,y+.13,z,4);
  const w=fr.world(x,y-.12,z); lightSrc(w.x,w.y,w.z,0xff9a3a,22,1); return w; }
function lampPost(x,z,ry){ const y=hAt(x,z); const fr=new Frame(x,y,z,ry); fr.cyl(.08,.11,3.2,MAT.beam,0,1.6,0,6); fr.box(.08,.08,.9,MAT.beam,0,3.1,.4,0); lantern(fr,0,2.85,.82); addSolid(x,z,.3,.3); }
function barrel(fr,x,y,z,fire=false){ fr.cyl(.32,.3,.9,MAT.plankD,x,y+.45,z,9,1); for(const k of[.18,.72]) fr.cyl(.335,.335,.06,MAT.iron,x,y+k,z,9);
  if(fire){ fr.cyl(.26,.26,.05,MAT.ember,x,y+.86,z,8); const w=fr.world(x,y+1.1,z); FIRES.push({x:w.x,y:w.y,z:w.z,s:.6}); lightSrc(w.x,w.y+.3,w.z,0xff7a2a,30,2.2); } }
function crate(fr,x,y,z,s=.6,ry=0){ fr.box(s,s,s,MAT.plank,x,y+s/2,z,.8,0,ry,0); }
function sack(fr,x,y,z){ fr.geo(G('sack',()=>{ const g=new THREE.SphereGeometry(.3,6,5); g.scale(1,.75,.85); return g; }),FM('sackm',burlapTex(0x8a7450,false,'s')),x,y+.2,z); }
function fence(x0,z0,x1,z1){ const len=Math.hypot(x1-x0,z1-z0), n=Math.ceil(len/2.2), ry=Math.atan2(x1-x0,z1-z0);
  for(let i=0;i<=n;i++){ const x=lerp(x0,x1,i/n), z=lerp(z0,z1,i/n), y=hAt(x,z); new Frame(x,y,z,ry).box(.14,1.2,.14,MAT.plankD,0,.6,0,0,RS(-.06,.06),0,RS(-.06,.06)); }
  for(let i=0;i<n;i++){ const xa=lerp(x0,x1,i/n), za=lerp(z0,z1,i/n), xb=lerp(x0,x1,(i+1)/n), zb=lerp(z0,z1,(i+1)/n); const ya=hAt(xa,za), yb=hAt(xb,zb); const l=Math.hypot(xb-xa,zb-za);
    for(const h of[.45,.95]){ const fr=new Frame((xa+xb)/2,(ya+yb)/2,(za+zb)/2,ry); fr.box(.06,.12,l+.1,MAT.plank,0,h,0,1.5,-Math.atan2(yb-ya,l),0,0); } } }
// ---------- the half-timbered house
let TAVERN=null;
function buildHouse(h){
  if(KIT_OK) return buildKitHouse(h);
  const y0=hAt(h.x,h.z), fr=new Frame(h.x,y0,h.z,h.ry), w=h.w, d=h.d, rich=h.wealth>=2;
  const cottage=h.fl===1&&!rich, G1=3.0, FL=2.7;
  // ground floor : stone (or plaster for cottages)
  fr.box(w,G1+.6,d,cottage?MAT.plaster:(rich?MAT.stoneW:MAT.rubble),0,G1/2-.3,0,2.2);
  fr.box(w+.12,.35,d+.12,MAT.rubble,0,.05,0,2);
  let top=G1, ow=w, od=d;
  const floors=[]; if(cottage) floors.push({y:0,h:G1,w,d,ground:true});
  for(let f=1;f<h.fl;f++){ od=d+.7*Math.min(f,2); ow=w+(rich?.2:0); fr.box(ow,FL,od,rich?MAT.plaster:MAT.plasterD,0,top+FL/2,0,0);
    fr.box(ow+.1,.2,od+.1,MAT.beam,0,top+.1,0,0); // floor beam
    for(let i=-Math.floor(w/1.1)/2;i<=Math.floor(w/1.1)/2;i++) fr.box(.16,.16,.4,MAT.beam,i*1.1,top-.08,od/2-.15,0); // joist ends under the jetty
    floors.push({y:top,h:FL,w:ow,d:od}); top+=FL; }
  // window slots between the studs (timber floors)
  for(const F of floors){ const n=Math.max(2,Math.round(F.w/1.25)), cw=F.w/n; F.n=n; F.wins=[]; for(let i=1;i<n-1;i+=2) F.wins.push(-F.w/2+(i+.5)*cw); if(!F.wins.length) F.wins.push(0); F.ww=Math.min(.8,cw-.3); }
  // timber frame on plaster floors
  for(const F of floors){ const bt=.17, hw=F.w/2, hd=F.d/2;
    for(const sx of[-1,1]) for(const sz of[-1,1]) fr.box(bt,F.h,bt,MAT.beam,sx*(hw-bt/2+.04),F.y+F.h/2,sz*(hd-bt/2+.04),0);
    for(const sz of[-1,1]){ fr.box(F.w+.08,bt,bt,MAT.beam,0,F.y+F.h-bt/2,sz*(hd+.03),0); fr.box(F.w+.08,bt,bt,MAT.beam,0,F.y+bt/2+(F.ground?.5:0),sz*(hd+.03),0);
      const n=F.n; for(let i=1;i<n;i++){ const x=-hw+i*F.w/n; if(F.wins.some(wx=>Math.abs(wx-x)<F.ww/2+.12)) continue; fr.box(bt*.85,F.h-.2,bt*.8,MAT.beam,x,F.y+F.h/2,sz*(hd+.03),0); }
      // braces at both ends : the X / K look
      for(const sx of[-1,1]){ const L=Math.hypot(F.w/n,F.h-.4), an=Math.atan2(F.w/n,F.h-.4); fr.box(bt*.8,L,bt*.75,MAT.beam,sx*(hw-F.w/n/2),F.y+F.h/2,sz*(hd+.035),0,0,0,sx*an*(F.ground?1:-1)); } }
    for(const sx of[-1,1]){ fr.box(bt,bt,F.d+.08,MAT.beam,sx*(hw+.03),F.y+F.h-bt/2,0,0); fr.box(bt,bt,F.d+.08,MAT.beam,sx*(hw+.03),F.y+bt/2,0,0);
      fr.box(bt*.85,F.h-.2,bt*.8,MAT.beam,sx*(hw+.03),F.y+F.h/2,0,0); } }
  // windows : front + back on every level, sides on upper floors
  const lit=()=>rnd()<.72?MAT.winLit:MAT.winDark;
  const gw=[]; { const n=Math.max(1,Math.floor(w/2.3)); for(let i=0;i<n;i++) gw.push(-w/2+(i+.5)*w/n); }
  const levels=[cottage?{y:.95,h:.95,d,w,ground:true,wins:floors[0].wins,ww:Math.min(.62,floors[0].ww)}:{y:1.1,h:.9,d,w,ground:true,wins:gw,ww:.62}, ...floors.filter(F=>!F.ground).map(F=>({y:F.y+.85,h:1.15,d:F.d,w:F.w,wins:F.wins,ww:F.ww}))];
  for(const L of levels){
    for(const sz of[-1,1]) for(const x of L.wins){ if(L.ground&&sz>0&&Math.abs(x)<1.05) continue;
      const ww=L.ww; fr.box(ww+.2,L.h+.2,.12,MAT.beam,x,L.y+L.h/2,sz*(L.d/2+.04),0); fr.box(ww,L.h,.06,lit(),x,L.y+L.h/2,sz*(L.d/2+.08),0,0,0,0,false);
      if(L.ground) fr.box(ww+.35,.1,.25,MAT.plankD,x,L.y-.05,sz*(L.d/2+.15),0);
      if(!L.ground&&rnd()<.4) for(const s of[-1,1]) fr.box(.4,L.h+.1,.05,MAT.plankD,x+s*(ww/2+.22),L.y+L.h/2,sz*(L.d/2+.1),0,0,s*.4,0); }
    if(!L.ground) for(const sx of[-1,1]){ if(rnd()<.5) continue; const z=RS(-L.d/4,L.d/4); fr.box(.12,L.h+.2,.95,MAT.beam,sx*(L.w/2+.04),L.y+L.h/2,z,0); fr.box(.06,L.h,.75,lit(),sx*(L.w/2+.08),L.y+L.h/2,z,0,0,0,0,false); } }
  // door + step + lantern
  fr.box(1.25,2.35,.16,MAT.beam,0,1.17,d/2+.02,0); fr.box(1.0,2.15,.1,MAT.plankD,0,1.075,d/2+.1,1); fr.box(1.4,.22,.7,MAT.stone,0,.05,d/2+.38,1.5);
  for(let i=0;i<3;i++) fr.box(.9,.05,.04,MAT.iron,0,.45+i*.7,d/2+.16,0);
  lantern(fr,.95,2.55,d/2+.35);
  // roof
  const pitch=h.roof==='thatch'?.86:.95, rm=h.roof==='thatch'?MAT.thatch:h.roof==='slate'||h.wealth>=3?MAT.slate:(rnd()<.5?MAT.shingle:MAT.shingleR);
  const rise=gableRoof(fr,ow,od,top,pitch,rm,h.roof==='thatch'?.7:.45,h.roof==='thatch'?.4:.16);
  for(const sx of[-1,1]){ fr.geo(gableGeo(od,rise),rich?MAT.plaster:MAT.plasterD,sx*(ow/2),top,0,0,sx*Math.PI/2,0);
    fr.box(.17,.17,od,MAT.beam,sx*(ow/2+.04),top+.08,0,0); fr.box(.15,rise-.1,.15,MAT.beam,sx*(ow/2+.04),top+(rise-.1)/2,0,0);
    if(rnd()<.6){ fr.box(.1,.75,.6,MAT.beam,sx*(ow/2+.04),top+rise*.35,0,0); fr.box(.06,.6,.46,lit(),sx*(ow/2+.08),top+rise*.35,0,0,0,0,0,false); } }
  // chimney + smoke
  const cx=ow*.28*(rnd()<.5?-1:1), cz=-od*.12; fr.box(.75,rise+1.6,.75,MAT.stone,cx,top+(rise+1.6)/2-.2,cz,1); fr.box(.9,.18,.9,MAT.stone,cx,top+rise+1.4,cz,1);
  const sw=fr.world(cx,top+rise+1.55,cz); SMOKERS.push({x:sw.x,y:sw.y,z:sw.z,t:Math.random()*3});
  // rich : corner turret with a slate cone
  if(h.wealth>=3&&!h.chapel){ const tx=ow/2+.2, tz=od/2+.2, R=1.25, H=top+2; fr.cyl(R,R,H,MAT.stoneW,tx,H/2,tz,10,2); fr.cyl(R+.15,R+.15,.3,MAT.stone,tx,H,tz,10,2); fr.cone(R+.35,4.2,MAT.slate,tx,H+2.1,tz,10,1.5);
    fr.box(.36,.7,.05,MAT.winLit,tx,H-1.2,tz+R+.02,0,0,0,0,false); addSolid(fr.world(tx,0,tz).x,fr.world(tx,0,tz).z,R*2,R*2); }
  addSolid(h.x,h.z,w+.3,d+.3,h.ry,y0+top+rise);
  if(!TAVERN&&h.wealth===1&&Math.hypot(h.x-PLAZA.x,h.z-PLAZA.z)<34){ TAVERN=h; const s=sign('THE DROWNED LANTERN',2.4,.6,{bg:'#2a1a10',fg:'#e8c878'}); const p=fr.world(1.9,2.9,d/2+.75); s.position.copy(p); s.rotation.y=h.ry; scene.add(s);
    const ar=new Frame(h.x,y0,h.z,h.ry); ar.box(.06,.06,1.0,MAT.iron,1.9,3.35,d/2+.45,0); }
}
// ---------- the kit house : Quaternius modular pieces on their 2 m grid, stone ground floor, plaster + timber above, round-tile roof
const KGLASS={Window_Wide_Round:'Window_Wide_Round1',Window_Thin_Round:'Window_Thin_Round1',Window_Wide_Flat:'Window_Wide_Flat1'};
function buildKitHouse(h){
  const y0=hAt(h.x,h.z), fr=new Frame(h.x,y0,h.z,h.ry);
  const sn=(v,a,b)=>clamp(2*Math.round((v-.2)/2),a,b), ok=(a,b)=>!!KIT['Roof_RoundTiles_'+a+'x'+b];
  let W=sn(h.w,4,14), D=sn(h.d,4,8), gf=W<=8&&rnd()<.6; // gf : the gable faces the street
  if(gf&&!ok(W,D)) gf=false;
  if(!gf&&!ok(D,W)) D=6;
  const fl=Math.max(1,h.fl), FH=3, top=fl*FH, low=h.wealth<=1&&h.z>40;
  const st=h.wealth>=3?2:h.wealth===2?(rnd()<.6?2:0):(rnd()<.45?1:0), pl=h.wealth>=2?(rnd()<.55?0:2):(rnd()<.6?1:0);
  const over={MI_Plaster:KMAT.plaster[pl],MI_RoundTiles:KMAT.tiles[st]}, litP=low?.55:.75;
  fr.box(W+.7,1.8,D+.7,MAT.rubble,0,-.75,0,2); // stone plinth : hides the slope
  const doorI=Math.floor(W/4); let door=0;
  for(let f=0;f<fl;f++){ const y=f*FH, g=f===0, stone=g&&h.wealth<3, base=stone?'Wall_UnevenBrick_':'Wall_Plaster_';
    const wins=g?['Window_Wide_Round','Window_Thin_Round','Window_Wide_Flat','Straight']:['Window_Wide_Round','Window_Thin_Round','Window_Wide_Flat','WoodGrid','Straight','Window_Thin_Round'];
    const segs=[]; for(let i=0;i<W/2;i++){ segs.push([-W/2+1+2*i,D/2,0,'F',i]); segs.push([-W/2+1+2*i,-D/2,Math.PI,'B',i]); }
    for(let j=0;j<D/2;j++){ segs.push([W/2,-D/2+1+2*j,Math.PI/2,'S',j]); segs.push([-W/2,-D/2+1+2*j,-Math.PI/2,'S',j]); }
    for(const [x,z,ry,side,i] of segs){
      if(g&&side==='F'&&i===doorI){ kitPut(fr,base+'Door_Round',x,y,z,ry,over); kitPut(fr,'Door_1_Round',x-.53,y,z,ry,{MI_WindowGlass:pickS(KMAT.glassLit)}); door=x; continue; }
      let w=pickS(wins); if((side==='B'||side==='S')&&g&&rnd()<.5) w='Straight'; if(stone&&w==='WoodGrid') w='Straight';
      kitPut(fr,base+w,x,y,z,ry,over); if(KGLASS[w]) kitPut(fr,KGLASS[w],x,y,z,ry,{MI_WindowGlass:rnd()<litP?pickS(KMAT.glassLit):KMAT.glassDark},false); }
    const cor=stone?'Corner_Exterior_Brick':'Corner_Exterior_Wood';
    for(const [sx,sz,cr] of [[-1,1,0],[1,1,Math.PI/2],[1,-1,Math.PI],[-1,-1,-Math.PI/2]]) kitPut(fr,cor,sx*W/2,y,sz*D/2,cr,over); }
  // roof + gables + chimney
  let rise;
  if(gf){ rise=kitPut(fr,'Roof_RoundTiles_'+W+'x'+D,0,top,0,0,over); kitPut(fr,'Roof_Front_Brick'+W,0,top,D/2,0,over); kitPut(fr,'Roof_Front_Brick'+W,0,top,-D/2,Math.PI,over); }
  else { rise=kitPut(fr,'Roof_RoundTiles_'+D+'x'+W,0,top,0,Math.PI/2,over); kitPut(fr,'Roof_Front_Brick'+D,W/2,top,0,Math.PI/2,over); kitPut(fr,'Roof_Front_Brick'+D,-W/2,top,0,-Math.PI/2,over); }
  const cx=gf?-(W/2-1.1):W/4*(rnd()<.5?-1:1), cz=gf?-D/4:-(D/2-1.1), cy=top+rise*.25; kitPut(fr,'Prop_Chimney',cx,cy,cz,0,over);
  const sw=fr.world(cx,cy+3.1,cz); SMOKERS.push({x:sw.x,y:sw.y,z:sw.z,t:Math.random()*3});
  // a lantern by the door, a crate on the street side of poor houses
  const ls=door>=0?-1:1; lantern(fr,door+ls*.95,2.55,D/2+.38);
  if(h.wealth<=1&&rnd()<.5) kitPut(fr,'Prop_Crate',-ls*(W/2-.7),0,D/2+.8,RS(0,1.5),null);
  // the richest : a stone turret with a slate cone on a back corner
  if(h.wealth>=3){ const tx=W/2+.2, tz=-D/2-.2, R=1.25, H=top+2; fr.cyl(R,R,H,MAT.stoneW,tx,H/2,tz,10,2); fr.cyl(R+.15,R+.15,.3,MAT.stone,tx,H,tz,10,2); fr.cone(R+.35,4.2,MAT.slate,tx,H+2.1,tz,10,1.5);
    fr.box(.36,.7,.05,MAT.winLit,tx,H-1.2,tz+R+.02,0,0,0,0,false); const tw=fr.world(tx,0,tz); addSolid(tw.x,tw.z,R*2,R*2); }
  addSolid(h.x,h.z,W+.6,D+.6,h.ry,y0+top+rise);
  if(!TAVERN&&h.wealth===1&&Math.hypot(h.x-PLAZA.x,h.z-PLAZA.z)<34){ TAVERN=h; const sx=door+ls*2.1; const s=sign('THE DROWNED LANTERN',2.4,.6,{bg:'#2a1a10',fg:'#e8c878'}); s.position.copy(fr.world(sx,3.6,D/2+.75)); s.rotation.y=h.ry; scene.add(s);
    fr.box(.06,.06,1.0,MAT.iron,sx,4.05,D/2+.45,0); }
}
// ---------- the shacks of the Low : crooked planks, rusty tin, tarps, cables with bulbs, screens that still flicker
const SCREENS=[];
function screenTex(){ return canvasTex(128,96,(g,W,H)=>{ g.fillStyle='#061018'; g.fillRect(0,0,W,H); for(let i=0;i<1600;i++){ g.fillStyle=`rgba(120,200,255,${Math.random()*.35})`; g.fillRect(Math.random()*W,Math.random()*H,2,1); }
  g.fillStyle='#7ad8ff'; g.font='700 13px "Courier New",monospace'; g.textAlign='center'; g.fillText('THE LORD',W/2,36); g.fillText('PROVIDES',W/2,52); g.fillStyle='#ff4a6a'; g.fillText('▲ OBEY ▲',W/2,74);
  for(let y=0;y<H;y+=3){ g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(0,y,W,1); } g.fillStyle='rgba(120,220,255,.25)'; g.fillRect(0,Math.random()*H,W,6); }); }
const SCREEN_MAT=new THREE.MeshBasicMaterial({map:screenTex(),color:new THREE.Color(1.6,1.8,2)});
function buildShack(s,i){
  const y0=hAt(s.x,s.z), fr=new Frame(s.x,y0,s.z,s.ry), w=s.w, d=s.d, H=RS(2.3,2.8), wm=rnd()<.5?MAT.plankG:MAT.plank;
  fr.box(w+.2,.3,d+.2,MAT.rubble,0,.05,0,1.5);
  for(const sz of[-1,1]) fr.box(w,H,.1,wm,0,H/2,sz*d/2,1.4,0,0,RS(-.03,.03));
  for(const sx of[-1,1]) fr.box(.1,H*(sx<0?1:.92),d,wm,sx*w/2,H*(sx<0?1:.92)/2,0,1.4,RS(-.03,.03),0,0);
  for(let k=0;k<3;k++) fr.box(RS(.5,1.2),RS(.3,.8),.04,rnd()<.5?MAT.metal:MAT.plankD,RS(-w/3,w/3),RS(.4,H-.4),(rnd()<.5?1:-1)*(d/2+.06),1); // patches
  // tin roof, one slope, sometimes a tarp on top
  const tilt=RS(.12,.22); fr.box(w+.7,.06,d+.7,MAT.metal,0,H+.12,0,1.2,tilt,0,RS(-.03,.03));
  if(rnd()<.45){ const c=pickS([0x3a4a6a,0x6a2a24,0x5a5a3a,0x2a4a4a]); fr.box(RS(1.2,w),.04,RS(1,d),SM({map:clothTex(c).map,roughness:1}),RS(-.4,.4),H+.2,RS(-.4,.4),0,tilt,RS(-.3,.3),0); }
  // door : a hanging cloth or planks
  fr.box(.9,1.9,.05,rnd()<.5?SM({map:clothTex(pickS([0x5a3a2a,0x3a3a4a,0x6a5a3a])).map,roughness:1}):MAT.dark,RS(-w/4,w/4),.95,d/2+.07,0);
  // a window : candle-lit or boarded
  const wx=w/2-.7; if(rnd()<.6){ fr.box(.55,.5,.05,MAT.winLit,wx,1.5,d/2+.07,0,0,0,0,false); fr.box(.7,.08,.12,MAT.plankD,wx,1.22,d/2+.1,0); }
  else { fr.box(.55,.5,.05,MAT.dark,wx,1.5,d/2+.07,0); for(const r of[-.5,.5]) fr.box(.75,.1,.05,MAT.plankD,wx,1.5,d/2+.11,0,0,0,r); }
  // stuff around
  if(rnd()<.6) crate(fr,-w/2-.45,0,RS(-d/3,d/3),RS(.45,.7),RS(0,1)); if(rnd()<.5) sack(fr,w/2+.4,0,d/2-.3); if(rnd()<.35) barrel(fr,-w/2+.2,0,d/2+.7);
  if(rnd()<.25){ fr.box(1.0,.7,.06,MAT.iron,RS(-w/4,w/4),1.9,-(d/2+.05),0); const sc=new THREE.Mesh(new THREE.PlaneGeometry(.86,.58),SCREEN_MAT); sc.position.copy(fr.world(sc.position.x,1.9,-(d/2+.1))); sc.rotation.y=s.ry+Math.PI; sc.userData.ph=Math.random()*9; scene.add(sc); SCREENS.push(sc);
    const w2=fr.world(0,1.9,-(d/2+.4)); lightSrc(w2.x,w2.y,w2.z,0x4ab8ff,10,3); }
  addSolid(s.x,s.z,w+.25,d+.25,s.ry,y0+H+.4);
  return fr.world(0,H+.2,0);
}
// sagging cable with glowing bulbs between two points
function cable(a,b,bulbs=4){ const mid=V3((a.x+b.x)/2,(a.y+b.y)/2-RS(.6,1.2),(a.z+b.z)/2); const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
  sPush(new THREE.TubeGeometry(curve,10,.018,3),MC(0x111111),new THREE.Matrix4(),false);
  for(let i=1;i<=bulbs;i++){ const p=curve.getPoint(i/(bulbs+1)); const m=new THREE.Matrix4().makeTranslation(p.x,p.y-.12,p.z); sPush(G('bulb',()=>new THREE.SphereGeometry(.07,6,4)),MAT.bulb,m,false); sPush(G('bulbw',()=>new THREE.CylinderGeometry(.006,.006,.12,3)),MC(0x111111),new THREE.Matrix4().makeTranslation(p.x,p.y-.04,p.z),false); } }
// ---------- chapel with a spire and stained glass
function buildChapel(h){
  const y0=hAt(h.x,h.z), fr=new Frame(h.x,y0,h.z,h.ry), W=8.5, D=15, H=7.5;
  fr.box(W,H,D,MAT.stone,0,H/2,-.5,2.2); fr.box(W+.3,.5,D+.3,MAT.rubble,0,.1,-.5,2);
  gableRoof(fr.sub(0,0,-.5,Math.PI/2),D,W,H,1.05,MAT.slate,.4);
  for(const sz of[-1,1]) fr.geo(gableGeo(W,Math.tan(1.05)*W/2),MAT.stone,0,H,sz*(D/2)-.5+sz*.01,0,sz>0?0:Math.PI,0);
  for(const sx of[-1,1]) for(let i=0;i<4;i++){ const z=-D/2+2.2+i*3.3; fr.geo(archGeo(1.1,3.2),MAT.stained,sx*(W/2+.03),2.2,z-.5,0,sx*Math.PI/2,0,1,1,1,false); fr.box(.5,H+.5,.6,MAT.stone,sx*(W/2+.2),(H+.5)/2,z+1.15-.5,2); }
  // bell tower + spire at the front
  const T=3.6, TH=15; fr.box(T,TH,T,MAT.stoneW,0,TH/2,D/2+.6,2); fr.box(T+.4,.4,T+.4,MAT.stone,0,TH,D/2+.6,2);
  fr.geo(G('spire4',()=>{ const g=new THREE.ConeGeometry(T*.78,11,4,1,true); g.rotateY(Math.PI/4); return g; }),MAT.slate,0,TH+5.5,D/2+.6); fr.box(.08,1.4,.08,MAT.iron,0,TH+11.5,D/2+.6,0); fr.box(.7,.08,.08,MAT.iron,0,TH+11.7,D/2+.6,0);
  for(const [x,z,ry] of[[0,D/2+.6+T/2+.02,0],[T/2+.02,D/2+.6,Math.PI/2],[-T/2-.02,D/2+.6,-Math.PI/2]]) fr.geo(archGeo(1,2.2),MAT.winLit,x,TH-4,z,0,ry,0,1,1,1,false);
  fr.geo(archGeo(1.6,3),MAT.dark,0,0,D/2+.6+T/2+.03,0,0,0,1,1,1,false); fr.geo(G('rose',()=>new THREE.CircleGeometry(1,10)),MAT.stained,0,8,D/2+.6+T/2+.03,0,0,0,1,1,1,false);
  lantern(fr,1.4,2.8,D/2+.6+T/2+.3); lantern(fr,-1.4,2.8,D/2+.6+T/2+.3);
  addSolid(h.x,h.z,W+.6,D+.6,h.ry); const tw=fr.world(0,0,D/2+.6); addSolid(tw.x,tw.z,T+.4,T+.4,h.ry);
}
// ---------- market stalls
function stripeTex(a,b){ return canvasTex(128,64,(g,W,H)=>{ for(let x=0;x<W;x+=16){ g.fillStyle=(x/16)%2?hx(a):hx(b); g.fillRect(x,0,16,H); } folds(g,W,H,8,.25); speckle(g,W,H,400,.15,false,1.5); g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(0,H-5,W,5); }); }
function buildStall(x,z,ry,i){ [x,z]=offRoad(x,z,2.4); const y=hAt(x,z), fr=new Frame(x,y,z,ry);
  for(const sx of[-1,1]) for(const sz of[-1,1]) fr.box(.12,2.4,.12,MAT.beam,sx*1.3,1.2,sz*.8,0);
  fr.box(2.8,.12,1.4,MAT.plank,0,.95,.2,1); fr.box(2.8,.9,.06,MAT.plankD,0,.5,.88,1);
  const cl=[[0x7a2a24,0xd8ccb0],[0x2a3a5a,0xd8ccb0],[0x4a5a2a,0xc8b890],[0x6a4a10,0xd8ccb0],[0x3a2a4a,0xc8b890]][i%5];
  fr.box(3.1,.04,2.1,SM({map:stripeTex(cl[0],cl[1]),roughness:1}),0,2.5,.1,0,-.22,0,0);
  const goods=[[0xa82a1a,.11],[0x5a8a2a,.16],[0xc89a3a,.12],[0x6a3a6a,.1],[0xd8c8a0,.13]];
  for(let k=0;k<14;k++){ const [c,r]=goods[(i+k)%5]; fr.geo(G('fruit'+r,()=>new THREE.IcosahedronGeometry(r,0)),MC(c),RS(-1.2,1.2),1.06+r*.8,RS(-.3,.6)); }
  crate(fr,-1.8,0,.3,.55); sack(fr,1.8,0,.5); lantern(fr,1.25,2.2,.95);
  addSolid(x,z,3,1.9,ry); }
// ---------- the Rag Hut : your workshop
let BENCH=null, MANNEQUIN=null, SDF_WALL=null;
function buildRagHut(){
  const r=RAGHUT, y0=hAt(r.x,r.z), fr=new Frame(r.x,y0,r.z,r.ry), w=r.w, d=r.d, H=2.9;
  fr.box(w+.3,.3,d+.3,MAT.rubble,0,.05,0,1.5);
  fr.box(w,H,.12,MAT.plankG,0,H/2,-d/2,1.4); for(const sx of[-1,1]) fr.box(.12,H,d,MAT.plankG,sx*w/2,H/2,0,1.4,0,0,sx*.02);
  fr.box(w*.35,H,.12,MAT.plankG,-w/2+w*.175,H/2,d/2,1.4); fr.box(w*.35,H,.12,MAT.plankG,w/2-w*.175,H/2,d/2,1.4); fr.box(w*.3,.5,.12,MAT.plankG,0,H-.25,d/2,1.4);
  fr.box(w+.8,.06,d+.8,MAT.metal,0,H+.15,0,1.2,.14,0,0);
  // tarp awning over the bench
  fr.box(w*.9,.04,2.8,SM({map:clothTex(0x3a4a6a).map,roughness:1}),0,2.55,d/2+1.4,0,-.18,0,0); for(const sx of[-1,1]) fr.box(.1,2.5,.1,MAT.beam,sx*(w*.42),1.25,d/2+2.7,0);
  // the bench, fabric rolls, scissors, a lamp
  const bz=d/2+1.2; fr.box(2.6,.1,1.0,MAT.plank,0,.92,bz,1); for(const sx of[-1,1]) for(const sz of[-1,1]) fr.box(.1,.9,.1,MAT.beam,sx*1.2,.45,bz+sz*.4,0);
  for(const [x,c,fab] of [[-.8,0x4f5d4a,'fleece'],[-.4,0x7a2a24,'flannel'],[.35,0xcdbf9c,'cotton']]){ fr.geo(G('roll',()=>new THREE.CylinderGeometry(.1,.1,.7,7)),FM('rollm|'+c,fabTex(fab,c,true)),x,1.08,bz,0,0,Math.PI/2); }
  fr.box(.5,.02,.35,SM({map:fabTex('denim',0x34507a,true),roughness:1}),.8,.98,bz,0);
  lantern(fr,1.0,2.3,bz-.1);
  BENCH=fr.world(0,0,bz+1.1);
  // mannequin with the SDF mark
  const mq=fr.world(-w/2-1,0,d/2+.9); MANNEQUIN=mq;
  // SDF painted on the front planks
  const t=canvasTex(256,128,g=>{ g.clearRect(0,0,256,128); drawSDF(g,128,66,104,'#efe9df',1.5); g.globalCompositeOperation='destination-out'; for(let i=0;i<500;i++){ g.globalAlpha=Math.random()*.6; g.fillRect(Math.random()*256,Math.random()*128,2+Math.random()*4,1+Math.random()*2); } });
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.85),new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false})); m.position.copy(fr.world(w/2-w*.175,2.0,d/2+.08)); m.rotation.y=r.ry; scene.add(m); SDF_WALL=m;
  const s2=sign('RAG HUT',1.4,.38,{bg:'#2a1a10',fg:'#e8d8b0'}); s2.position.copy(fr.world(-w/2+w*.175,2.4,d/2+.09)); s2.rotation.y=r.ry; scene.add(s2);
  addSolid(r.x,r.z,w+.3,d+.3,r.ry); addSolid(BENCH.x,BENCH.z-1.1,2.8,1.1,r.ry);
}
// ---------- plaza : cobbles, well, banner pole, notice board
let POLE=null, POLE_FLAG=null, TOWN_SIGN=null, BANNERS=[];
function buildPlaza(){
  const y=hAt(PLAZA.x,PLAZA.z); const c=new THREE.Mesh(new THREE.CircleGeometry(PLAZA.r,28).rotateX(-Math.PI/2),wmat(cobbleTex(),PLAZA.r*2/2.2,PLAZA.r*2/2.2,{polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})); c.position.set(PLAZA.x,y+.06,PLAZA.z); c.receiveShadow=true; scene.add(c);
  let [wx,wz]=offRoad(PLAZA.x-7,PLAZA.z+2,2.5); const wy=hAt(wx,wz), fr=new Frame(wx,wy,wz,0);
  fr.cyl(1.3,1.4,1.0,MAT.stone,0,.5,0,12,1.5); fr.cyl(1.0,1.0,.06,SM({color:0x0a1a30,emissive:new THREE.Color(0x1a4a8a),emissiveIntensity:.6}),0,.85,0,12);
  for(const sx of[-1,1]) fr.box(.16,2.6,.16,MAT.beam,sx*1.05,1.3,0,0); gableRoof(fr,2.6,2.0,2.6,.7,MAT.shingle,.15); fr.box(.1,.1,2.3,MAT.beam,0,2.2,0,0,0,Math.PI/2,0);
  addSolid(wx,wz,2.8,2.8); addInteract({pos:V3(wx,wy,wz),r:2.4,label:()=>'Look into the well',act:()=>say('Well',['The water glows blue down there. Nobody in the Low knows why.','Somebody carved "SDF?" on the stone. Not you. Interesting.'])});
  let [px,pz]=offRoad(PLAZA.x+7,PLAZA.z-2,2); const py=hAt(px,pz); POLE=V3(px,py,pz);
  const pf=new Frame(px,py,pz,0); pf.cyl(.12,.16,9,MAT.beam,0,4.5,0,7); pf.cyl(.5,.7,.6,MAT.stone,0,.3,0,8); addSolid(px,pz,1.2,1.2);
  POLE_FLAG=new THREE.Mesh(new THREE.PlaneGeometry(1.6,2.8,8,1),new THREE.MeshLambertMaterial({map:bannerTex(false).map,side:THREE.DoubleSide,alphaTest:.5})); POLE_FLAG.position.set(px+.82,py+7.4,pz); scene.add(POLE_FLAG); POLE_FLAG.userData.base=POLE_FLAG.geometry.attributes.position.array.slice();
  let [nx,nz]=offRoad(PLAZA.x+10,PLAZA.z+8,2); const nf=new Frame(nx,hAt(nx,nz),nz,-.8); for(const sx of[-1,1]) nf.box(.14,2.3,.14,MAT.beam,sx*.9,1.15,0,0); nf.box(2.1,1.3,.08,MAT.plank,0,1.55,0,1);
  const note=sign('BY ORDER OF THE LORD : NO GATHERING',1.8,.5,{bg:'#d8ccb0',fg:'#3a2a1a',wood:false}); note.position.copy(nf.world(0,1.6,.06)); note.rotation.y=-.8; scene.add(note);
  // the town sign at the bottom of the King's Road
  let [sx,sz]=offRoad(12,114,1.2); const sy=hAt(sx,sz), sf=new Frame(sx,sy,sz,-.3); for(const k of[-1,1]) sf.box(.2,2.8,.2,MAT.beam,k*1.5,1.4,0,0);
  TOWN_SIGN=sign(TOWN.toUpperCase(),3.2,.9,{bg:'#2a1a10',fg:'#e8d8b0'}); TOWN_SIGN.position.copy(sf.world(0,2.2,.12)); TOWN_SIGN.rotation.y=-.3; scene.add(TOWN_SIGN); addSolid(sx,sz,3.4,.5,-.3);
  const back=TOWN_SIGN.clone(); back.position.copy(sf.world(0,2.2,-.12)); back.rotation.y=-.3+Math.PI; scene.add(back); TOWN_SIGN.userData.back=back;
}
// ---------- the castle on the hill
let GATE=null, GATE_FIELD=null;
function buildCastle(){
  const C=CASTLE, y0=43.5, fr=new Frame(C.x,y0,C.z,0), W=C.w, D=C.d, WH=13, T=3;
  const merlons=(x0,z0,x1,z1,y)=>{ const len=Math.hypot(x1-x0,z1-z0), n=Math.floor(len/2), ry=Math.atan2(x1-x0,z1-z0); for(let i=0;i<n;i++){ const t=(i+.5)/n; fr.box(.9,1.3,.9,MAT.stone,lerp(x0,x1,t),y+.65,lerp(z0,z1,t),1.5,0,ry,0); } };
  // curtain walls (front wall has the gate)
  const walls=[[-W/2,-D/2,W/2,-D/2],[-W/2,D/2,-5,D/2],[5,D/2,W/2,D/2],[-W/2,-D/2,-W/2,D/2],[W/2,-D/2,W/2,D/2]];
  for(const [x0,z0,x1,z1] of walls){ const len=Math.hypot(x1-x0,z1-z0), ry=Math.atan2(x1-x0,z1-z0), mx=(x0+x1)/2, mz=(z0+z1)/2;
    fr.box(T,WH+4,len,MAT.stone,mx,(WH-4)/2,mz,2.5,0,ry,0); fr.box(T+.8,.6,len,MAT.stone,mx,WH,mz,2,0,ry,0);
    const nx=Math.cos(ry), nz=-Math.sin(ry); for(const s of[-1,1]) merlons(x0+nx*s*(T/2+.2),z0+nz*s*(T/2+.2),x1+nx*s*(T/2+.2),z1+nz*s*(T/2+.2),WH+.3);
    const wp=fr.world(mx,0,mz); addSolid(wp.x,wp.z,ry===0||Math.abs(ry-Math.PI)<.1?T:len,ry===0||Math.abs(ry-Math.PI)<.1?len:T,0); }
  const tower=(x,z,R,H,cone=1)=>{ fr.cyl(R,R*1.06,H+4,MAT.stone,x,(H-4)/2,z,12,2.5); fr.cyl(R+.5,R+.3,1.4,MAT.stone,x,H+.7,z,12,2);
    fr.cone(R+.9,R*2.6*cone,MAT.slate,x,H+1.4+R*1.3*cone,z,12,1.5); fr.box(.1,2,.1,MAT.iron,x,H+1.4+R*2.6*cone+.8,z,0);
    for(let k=0;k<4;k++){ const a=k/4*Math.PI*2+.4, yy=H*(.35+.18*k); fr.box(.35,.9,.1,rnd()<.75?MAT.winLit:MAT.winDark,x+Math.sin(a)*(R+.02),yy,z+Math.cos(a)*(R+.02),0,0,a,0,false); }
    const wp=fr.world(x,0,z); addSolid(wp.x,wp.z,R*2,R*2); };
  for(const sx of[-1,1]) for(const sz of[-1,1]) tower(sx*W/2,sz*D/2,5.5,22);
  for(const sx of[-1,1]) tower(sx*W/2,0,4,17,1.1);
  // gatehouse
  for(const sx of[-1,1]) tower(sx*7,D/2+1,3.8,19,1.2);
  fr.box(10,6,4,MAT.stone,0,WH+1,D/2+1,2); merlons(-5,D/2+3,5,D/2+3,WH+4);
  fr.geo(archGeo(6,9),MAT.dark,0,0,D/2+3.02,0,0,0,1,1,1,false);
  for(let i=-2;i<=2;i++) fr.box(.14,8.6,.14,MAT.iron,i*1.2,4.3,D/2+2.6,0); for(let j=1;j<4;j++) fr.box(6,.14,.14,MAT.iron,0,j*2.2,D/2+2.6,0);
  GATE_FIELD=new THREE.Mesh(archGeo(5.8,8.8),new THREE.MeshBasicMaterial({color:new THREE.Color(0x2a9aff).multiplyScalar(1.4),transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  GATE_FIELD.position.copy(fr.world(0,0,D/2+2.9)); scene.add(GATE_FIELD);
  GATE=fr.world(0,0,D/2+3); addSolid(GATE.x,GATE.z+.4,6,1.2);
  for(const sx of[-1,1]){ const p=fr.world(sx*4,5,D/2+3.4); fr.box(.12,.7,.12,MAT.iron,sx*4,5,D/2+3.3,0); fr.cone(.2,.5,MAT.ember,sx*4,5.5,D/2+3.4,6); FIRES.push({x:p.x,y:p.y+.9,z:p.z,s:.5}); lightSrc(p.x,p.y+1,p.z,0xff8a2a,60,2); }
  // banners of the old lord on the front wall
  for(const sx of[-1,1]) for(const k of[0,1]){ const b=new THREE.Mesh(new THREE.PlaneGeometry(2.4,6),new THREE.MeshLambertMaterial({map:bannerTex(false).map,alphaTest:.5,side:THREE.DoubleSide})); b.position.copy(fr.world(sx*(13+k*14),WH-3.6,D/2+1.6)); scene.add(b); BANNERS.push(b); }
  // the keep + great tower + spires
  const KW=26, KD=18, KH=20, kz=-6; fr.box(KW,KH,KD,MAT.stoneW,0,KH/2,kz,2.5); gableRoof(fr.sub(0,0,kz),KW,KD,KH,1.0,MAT.slate,.5);
  for(const sx of[-1,1]) fr.geo(gableGeo(KD,Math.tan(1.0)*KD/2),MAT.stoneW,sx*KW/2,KH,kz,0,sx*Math.PI/2,0);
  for(let i=0;i<6;i++) for(let j=0;j<2;j++){ const x=-KW/2+2.5+i*4.2; fr.geo(archGeo(1.3,3.2),rnd()<.8?MAT.winLit:MAT.winDark,x,6+j*7,kz+KD/2+.03,0,0,0,1,1,1,false); fr.geo(archGeo(1.3,3.2),rnd()<.7?MAT.winLit:MAT.winDark,x,6+j*7,kz-KD/2-.03,0,Math.PI,0,1,1,1,false); }
  fr.geo(G('rose2',()=>new THREE.CircleGeometry(2.2,12)),MAT.stained,0,KH-1,kz+KD/2+.05,0,0,0,1,1,1,false);
  const gt=(x,z,R,H,c)=>{ fr.cyl(R,R,H,MAT.stoneW,x,H/2,z,12,2.5); fr.cyl(R+.4,R+.4,1,MAT.stone,x,H,z,12,2); fr.cone(R+.7,c,MAT.slate,x,H+c/2+.5,z,12,1.5);
    for(let k=0;k<8;k++){ const a=k/8*Math.PI*2, yy=8+(k%4)*7; fr.box(.4,1.2,.1,rnd()<.7?MAT.winLit:MAT.winDark,x+Math.sin(a)*(R+.02),yy,z+Math.cos(a)*(R+.02),0,0,a,0,false); } };
  gt(9,kz-8,6,40,22); gt(-KW/2+1,kz+KD/2-1,2.2,30,12); gt(KW/2-1,kz+KD/2-1,2.2,30,12); gt(-9,kz-9,3,32,14);
  const kp=fr.world(0,0,kz); addSolid(kp.x,kp.z,KW,KD);
  // courtyard cobbles
  const cy=new THREE.Mesh(new THREE.PlaneGeometry(W-4,D-4).rotateX(-Math.PI/2),wmat(cobbleTex(),(W-4)/2.4,(D-4)/2.4)); cy.position.set(C.x,y0+.05,C.z); cy.receiveShadow=true; scene.add(cy);
}
// ---------- run the builders
SHACKS.forEach(buildShack);
{ // cables with bulbs between neighbouring shacks
  const tops=SHACKS.map(s=>({s,p:V3(s.x,hAt(s.x,s.z)+RS(2.6,3),s.z)})); let n=0;
  for(let i=0;i<tops.length&&n<26;i++){ let best=null,bd=1e9; for(let j=0;j<tops.length;j++){ if(j===i) continue; const d=dxz(tops[i].p,tops[j].p); if(d>7&&d<16&&d<bd){ bd=d; best=tops[j]; } } if(best&&rnd()<.7){ cable(tops[i].p,best.p,Math.round(bd/3)); n++; } }
  // fire barrels in the Low
  for(let i=0;i<9;i++){ for(let t=0;t<20;t++){ const x=RS(-55,55), z=RS(78,110); if(solidAt(x,z,1.2)) continue; const n=roadNear(x,z); if(n.r&&n.d<n.r.w/2+1) continue; if(hAt(x,z)<1.2) continue; barrel(new Frame(x,hAt(x,z),z,0),0,0,0,true); addSolid(x,z,.7,.7); break; } }
}
HOUSES.forEach(h=>h.chapel?buildChapel(h):buildHouse(h));
STALLS.forEach((s,i)=>buildStall(s.x,s.z,s.ry,i));
buildRagHut(); buildPlaza(); buildCastle();
{ // lantern posts along the King's Road (from the market up)
  const M=MAIN.pts; let side=1; for(let i=10;i<M.length-4;i+=11){ const p=M[i], q=M[i+1]; if(p.z>70) continue; const tx=q.x-p.x, tz=q.z-p.z, tl=Math.hypot(tx,tz); const nx=-tz/tl, nz=tx/tl; side=-side;
    const x=p.x+nx*side*(MAIN.w/2+.9), z=p.z+nz*side*(MAIN.w/2+.9); if(solidAt(x,z,.6)) continue; lampPost(x,z,Math.atan2(-nx*side,-nz*side)); } }
// fences around the crop field
const FIELD={x0:34,x1:78,z0:6,z1:52};
fence(FIELD.x0,FIELD.z0,FIELD.x1,FIELD.z0); fence(FIELD.x1,FIELD.z0,FIELD.x1,FIELD.z1); fence(FIELD.x0,FIELD.z1,FIELD.x1-14,FIELD.z1);

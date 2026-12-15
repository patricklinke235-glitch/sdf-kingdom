// ===================== 20 WORLD 8 : step 8 ("Le reste de l'île"), the shared part. The ground past Blackwood (biomeH, called by
// 02_terrain.js while it builds the height grid), the biomes' roads, pads and ground colours, each biome's light, fog and sky (16.4),
// the zone names, the far mountains, and the small helpers every biome's creatures use.
// IMPORTANT : biomeH, landH, biomeRoads, biomePads, biomeTint and biomeMapC run BEFORE this file (from 02 and 07). They are function
// declarations and read only 01e constants ; what they keep goes in 'var' slots (a 'const' here is not ready yet when they run).
var BIOME_R, BIOME_TINT;
function boxK(x,z,b,e){ return smooth((x-b.x0)/e)*smooth((b.x1-x)/e)*smooth((z-b.z0)/e)*smooth((b.z1-z)/e); }
function segDT(x,z,a,b){ const vx=b[0]-a[0], vz=b[1]-a[1], L=vx*vx+vz*vz||1, t=clamp(((x-a[0])*vx+(z-a[1])*vz)/L,0,1); return [Math.hypot(x-a[0]-vx*t,z-a[1]-vz*t),t]; }
// ---------- the ground. Blackwood keeps its doc north and doc south rims ; its doc east edge is now a thick wall of rock with one gap
function fiGround(x,z){ let m=FI_VOID;   // the Floating Isles : a void under the cloud, the isles standing out of it (their undersides are 29b_isles.js's meshes)
  const n=Math.sin(x*.37+z*.21)*.5+Math.sin(x*.13-z*.29)*.5;
  for(const [ix,iz,ir,it] of FI_ISLES){ const d=Math.hypot(x-ix,z-iz); if(d<ir+2) m=Math.max(m,lerp(it+n*.6+(d<ir*.5?n*.5:0),FI_VOID,smooth((d-ir+1.2)/2.6))); }
  return m; }
function biomeH(x,z,h){
  if(z>-498&&x>-598) return h;
  if(z<-500) h+=(60*smooth((-x-296)/16)+45*smooth((x-266)/14))*(1-smooth((-z-812)/6));
  { const k=boxK(x,z,FLOATB,10); if(k>0) h=lerp(h,fiGround(x,z),k); }
  const far=Math.max(smooth((-z-816)/6),smooth((-x-604)/8)); if(far<=0) return h;
  return lerp(h,landH(x,z,true),far); }
// the land past the old valley : closed rock, the biome boxes, the passes. pass=false : without the passes (their own end heights)
function landH(x,z,pass){
  const n=fbm2(x*.012+11,z*.012-4), n2=fbm2(x*.045+3,z*.045+8);
  let h=72+n*34+(n2-.5)*6;                                          // the closed rock
  h=lerp(h,-6,Math.max(smooth((z-150)/40),smooth((x-288)/12),smooth((-z-1286)/12)));   // the rock goes down into the sea at the edges
  let k;
  if((k=boxK(x,z,MOOR,14))>0){ let m=19+(n-.5)*16+(n2-.5)*3;       // the Moor : low rolling heath
    { const d=Math.hypot(x-MILL.x,z-MILL.z); m+=MILL.hill*(1-smooth((d-MILL.r*2.2)/16)); }   // Creakwind Mill's butte
    { const d=Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z), a=Math.atan2(x-QUEENHILL.x,z-QUEENHILL.z), g=Math.abs(angDiff(a,QUEENHILL.gate));   // the Queen's anthill : a ring with a crater, open at the gate
      const dr=d-QUEENHILL.r*.72, ring=(1-smooth((Math.abs(dr)-QUEENHILL.r*.12)/(QUEENHILL.r*(dr>0?.5:.3))))*smooth((g-.16)/.14); m+=QUEENHILL.h*ring; if(d<QUEENHILL.r*.6) m=lerp(m,m-1.2,1-smooth(d/(QUEENHILL.r*.5))); }
    m=lerp(m,-6,smooth((x-MOOR_SEA_X)/34)); m=lerp(m,-6,smooth((EAST_SEA_Z-z)/30)); h=lerp(h,m,k); }
  if((k=boxK(x,z,MIRE,16))>0){ let m=4.6+(n2-.5)*1.4;             // the Mire : a knee-deep basin under MIRE_WATER (its water is 22_mire.js's)
    for(const C of MIRE_CHANNELS) for(let i=0;i<C.length-1;i++){ const [d]=segDT(x,z,C[i],C[i+1]); if(d<9) m=lerp(m,3.4,1-smooth((d-3)/6)); }   // deep channels (waist deep : eels, leeches)
    for(const P of [TOADPOND,STILLWATER,MAPMAKER_BOAT]){ const d=Math.hypot(x-P.x,z-P.z); if(d<P.r+6) m=lerp(m,3.2,1-smooth((d-P.r*.6)/(P.r*.4+4))); }
    { const d=Math.hypot(x-STEWPOOL.x,z-STEWPOOL.z); if(d<STEWPOOL.r+8) m=lerp(m,4.9,1-smooth((d-STEWPOOL.r)/6)); }   // Big Stew's mud pool : flat
    for(const [ix,iz,ir] of MIRE_ISLES){ const d=Math.hypot(x-ix,z-iz); if(d<ir+10) m=Math.max(m,lerp(7.6+(n2-.5),m,smooth((d-ir+2)/8))); }
    m=Math.max(m,lerp(m,7,smooth((x-MIRE.x1+10)/8)));               // the bank at the end of the Moor road
    h=lerp(h,m,k); }
  if((k=boxK(x,z,RFOREST,16))>0) h=lerp(h,32+(n-.5)*22+(n2-.5)*3,k);   // the Random Forest : rolling woodland, higher up
  if((k=boxK(x,z,UNDERGROUND,18))>0){ const w=clamp((-684-x)/250,0,1); let m=28-18*w+(n-.5)*8+(n2-.5)*2;   // the Underground : a closed cave, going down from the mine (top) to the black pits
    { const d=Math.hypot(x-UG_BORER.x,z-UG_BORER.z); if(d<UG_BORER.r+10) m=lerp(12,m,smooth((d-UG_BORER.r)/10)); }
    { const d=Math.hypot(x-CANDLEMOSS.x,z-CANDLEMOSS.z); if(d<CANDLEMOSS.lake+6) m-=3*(1-smooth((d-CANDLEMOSS.lake*.7)/6)); }
    for(const [px,pz,pr] of UG_PITS){ const d=Math.hypot(x-px,z-pz); if(d<pr+3) m=lerp(-40,m,smooth((d-pr)/3)); }
    h=lerp(h,m,k); }
  if((k=boxK(x,z,BLOODQ,14))>0){ let m=38+(n-.5)*14+(n2-.5)*3;   // the Blood Quarter : red rolling ground, a little above the forest
    for(const P of [KHEMCAMP,WALKTREE]){ const d=Math.hypot(x-P.x,z-P.z); if(d<P.r+14) m=lerp(38,m,smooth((d-P.r)/14)); }
    h=lerp(h,m,k); }
  if((k=boxK(x,z,WPEAKS,16))>0){ const n3=fbm2(x*.028-7,z*.028+5); let m=62+(n-.5)*22+(n2-.5)*4+Math.max(0,n3-.56)*150;   // the Whitepeaks : a snow plateau, white hills, and mountains doc north and doc west
    const ed=Math.min(x-WPEAKS.x0,WPEAKS.z1-z); m+=92*(1-smooth(ed/64));
    { const d=Math.hypot(x-FROZEN_LAKE.x,z-FROZEN_LAKE.z); if(d<FROZEN_LAKE.r+16) m=lerp(WP_ICE_Y-.06,m,smooth((d-FROZEN_LAKE.r)/16)); }   // the frozen lake : flat ice (the mesh is 26_whitepeaks.js's)
    for(const P of [FROSTSPIRE,SNOWDRIFT,COLDWATCH]){ const d=Math.hypot(x-P.x,z-P.z); if(d<40) m=lerp(Math.min(m,66),m,smooth((d-18)/22)); }
    h=lerp(h,m,k); }
  if((k=boxK(x,z,RUINS,16))>0){ let m=30+(n-.5)*5+(n2-.5)*1.2;   // the Ruins : flat old concrete, a little broken
    if(boxK(x,z,RU_CITY,10)>0||boxK(x,z,RU_FACTORY,10)>0) m=lerp(m,30+(n2-.5)*.4,.85);
    { const d=Math.hypot(x-RU_HANGAR.x,z-RU_HANGAR.z); if(d<12) m+=5*(1-smooth((d-2)/10)); }   // Rivet's scrap heap
    { const d=Math.hypot(x-RU_PORTAL.x,z-RU_PORTAL.z); if(d<26) m=lerp(30,m,smooth((d-16)/10)); }
    h=lerp(h,m,k); }
  if(pass) for(const P of BIOME_PASSES){ const [d,t]=segDT(x,z,P.a,P.b); if(d>P.w+10) continue;
    if(P._h0==null){ P._h0=P.h0??landH(P.a[0],P.a[1],false); P._h1=P.h1??landH(P.b[0],P.b[1],false); }
    const ph=lerp(P._h0,P._h1,smooth(t)), kk=1-smooth((d-P.w)/10); if(ph<h) h=lerp(h,ph,kk); }
  return h; }
// is (x,z) in the land past the old valley (where the biome colours and the minimap colours take over)
function farLand(x,z){ return z<-816||x<-604; }
// ---------- roads and streams (from 02, before the road buckets). A stream is a 'brook' : a groove with no ribbon, always going down
function biomeRoads(){ BIOME_R={};
  const stream=(pts,name)=>{ const r=addRoad(pts,3,'brook',name); let lo=1e9; for(const p of r.pts){ lo=Math.min(lo,p.h); p.h=lo-1.3; } return r; };
  BIOME_R.moorA=stream(MOORSTREAM_A,'the moor stream'); BIOME_R.moorB=stream(MOORSTREAM_B,'the moor stream'); }
// ---------- pads (from 02, before the height grid)
function biomePads(){
  addPad(GREYFELL.x,GREYFELL.z,24,24,0,1,9);                                       // Greyfell Tower (the demo's ruin, moved)
  { const P=BLIGHTFIELD; addPad(P.x,P.z,26,22,P.ry,1,7); }                          // Blightfield Farm : the yard
  addPad(MILL.x,MILL.z,14,14,0,1,8);                                                // Creakwind Mill, on its butte
  addPad(MILLSTONE.x,MILLSTONE.z,12,12,0,1,6,PADS[PADS.length-1].h);
  addPad(SHEPHERD_RING.x,SHEPHERD_RING.z,30,30,0,1,8);                            // the Stone Shepherd's ring
  addPad(HARL_MILL.x,HARL_MILL.z,16,16,0,1,14,landH(HARL_MILL.x,HARL_MILL.z,true)-HARL_MILL.dip);   // Widow Harl's hollow
  addPad(MEGATREE.x,MEGATREE.z,MEGATREE.r*2,MEGATREE.r*2,0,1,12,32);
  addPad(CRIMSON_KEEP.x,CRIMSON_KEEP.z,44,52,0,1,12); addPad(REDMOURN.x,REDMOURN.z,30,30,0,1,10); addPad(SAP_PRESS.x,SAP_PRESS.z,22,18,0,1,8); addPad(CARMINE.x,CARMINE.z,16,16,0,1,8);   // the Blood Quarter's places
  for(const [x,z,ry] of BLOOD_HUTS) addPad(x,z,9,9,ry,1,5);
  for(const gz of BQ_GATES) addPad(BQ_WALL_X,gz,16,14,0,1,8);
  addPad(SNOWDRIFT.x,SNOWDRIFT.z,18,16,.4,1,8); addPad(FROSTSPIRE.x,FROSTSPIRE.z,34,34,0,1,10); addPad(COLDWATCH.x,COLDWATCH.z,28,24,0,1,10); addPad(FROSTHOLD.x,FROSTHOLD.z,22,22,0,1,10);   // the Whitepeaks' places
  for(const C of WP_CAVES) addPad(C.x,C.z,16,16,C.ry,1,8);
  { const g=landH(ULFEN.x,ULFEN.z,true); addPad(ULFEN.x,ULFEN.z,12,12,0,1,6,g); addPad(ULFEN.x,ULFEN.z,7,7,0,.2,2,g-3.2); } }   // Ulfen's Den : a room dug under the snow              // the Mega Tree's clearing                            // the Stone Shepherd's ring
// ---------- ground colours (from 02's colour loop)
// where the slope must not turn the ground to grey rock (the anthills are steep earth)
function biomeNoRock(x,z){ const d=Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z); return 1-smooth((d-QUEENHILL.r*1.05)/6); }
function biomeTint(c,x,z,h,n,n2){ if(Math.hypot(x-PEAK.x,z-PEAK.z)<PK.r_foot+8||(x>-1012&&x<-750&&z>-262&&z<-140)){ peakTint(c,x,z,h,n2); return; }
  if(!farLand(x,z)&&!(z<-780&&Math.abs(x-126)<20)) return;
  if(!BIOME_TINT){ const C=v=>new THREE.Color(v); BIOME_TINT={rock:C(0x3e3a40),rock2:C(0x4c4648),heather:C(0x5a3e5e),dead:C(0x7a7650),heath:C(0x4e5038),ochre:C(0x8a5a34),sand:C(0x8a7a58),
    mud:C(0x1e2418),weed:C(0x4a6a24),bank:C(0x2e3424),moss:C(0x3e4a2c),leaf:C(0x2a3a1c),leaf2:C(0x3a4a20),ug:C(0x2e2620),ug2:C(0x1e1814),blood:C(0x6a1418),blood2:C(0x5a1e1a),sap:C(0x9a1a1a),snow:C(0xd8e4f0),snow2:C(0xb4c4d8),ice:C(0x8fd8e8)}; }
  const T=BIOME_TINT, far=Math.max(smooth((-z-812)/10),smooth((-x-600)/10)); if(far<=0) return;
  c.lerp(n2>.5?T.rock:T.rock2,far*.9);
  let k;
  if((k=boxK(x,z,MOOR,14))>0){ const m=n2>.62?T.heather:n>.52?T.dead:n2<.36?T.heather:T.heath; c.lerp(m,k*.92);
    const dq=Math.hypot(x-QUEENHILL.x,z-QUEENHILL.z); if(dq<QUEENHILL.r*1.15) c.lerp(T.ochre,k*(1-smooth((dq-QUEENHILL.r)/(QUEENHILL.r*.2)))*.85); }
  if((k=boxK(x,z,MIRE,16))>0) c.lerp(h<5.4?(n2>.55?T.weed:T.mud):n2>.5?T.moss:T.bank,k*.92);
  if((k=boxK(x,z,RFOREST,16))>0) c.lerp(n2>.55?T.leaf2:T.leaf,k*.9);
  if((k=boxK(x,z,UNDERGROUND,18))>0) c.lerp(n2>.5?T.ug:T.ug2,k*.95);
  if((k=boxK(x,z,BLOODQ,14))>0) c.lerp(n2>.66?T.sap:n2>.45?T.blood:T.blood2,k*.95);
  if((k=boxK(x,z,FLOATB,10))>0){ if(!T.fiG){ T.fiG=new THREE.Color(0x5a9a3a); T.fiM=new THREE.Color(0x3e7a3a); T.fiR=new THREE.Color(0x4a4058); }   // the isles : green grass and moss on top, dark rock
    c.lerp(h>30?(n2>.56?T.fiM:T.fiG):T.fiR,k); }
  if((k=boxK(x,z,RUINS,16))>0){ if(!T.ruC){ T.ruC=new THREE.Color(0x6e6a62); T.ruC2=new THREE.Color(0x5a5650); T.ruR=new THREE.Color(0x6a5444); T.ruI=new THREE.Color(0x3e5230); }
    c.lerp(n2>.66?T.ruI:n>.68?T.ruR:n2>.42?T.ruC:T.ruC2,k*.97); }
  if((k=boxK(x,z,WPEAKS,16))>0){ c.lerp(n2>.58?T.snow2:T.snow,k*.97); if(Math.hypot(x-FROZEN_LAKE.x,z-FROZEN_LAKE.z)<FROZEN_LAKE.r+2) c.lerp(T.ice,k*.8); }
  if(h<3.2&&(x>200||z<-1200)) c.lerp(T.sand,smooth((3.2-h)/1.6)); }
// the minimap's ground colour past the old valley (07_ui.js) : null = keep the usual one
function biomeMapC(x,z,h){ if(Math.hypot(x-PEAK.x,z-PEAK.z)<PK.r_foot+4||(x>-1012&&x<-750&&z>-262&&z<-140)) return h>260?[214,220,232]:h>166?[120,110,100]:h>104?[150,150,140]:[200,206,214];
  if(boxK(x,z,FLOATB,10)>.5) return h>30?[70,130,60]:[40,30,60];
  if(!farLand(x,z)||h<.2) return null;
  if(boxK(x,z,MOOR,14)>.5) return [78,62,70]; if(boxK(x,z,MIRE,16)>.5) return [34,52,30]; if(boxK(x,z,RFOREST,16)>.5) return [30,56,30];
  if(boxK(x,z,UNDERGROUND,18)>.5) return [20,16,14]; if(boxK(x,z,BLOODQ,14)>.5) return [96,26,28]; if(boxK(x,z,RUINS,16)>.5) return boxK(x,z,RU_CITY,4)>.5?[92,88,80]:[74,70,62]; if(boxK(x,z,WPEAKS,16)>.5) return Math.hypot(x-FROZEN_LAKE.x,z-FROZEN_LAKE.z)<FROZEN_LAKE.r?[120,190,206]:[206,216,228]; return [44,40,46]; }
// ---------- the far mountains (02) had cones standing where the new land is : rebuilt past the new edge of the grid
(function farMountains8(){ const geos=[], top=new THREE.Color(1,1,1), base=new THREE.Color(.62,.6,.7), RSd=(i)=>((i*7919)%97+97)%97/97;
  const cone=(x,z,r,h,seg=9)=>{ const g=new THREE.ConeGeometry(r,h,seg,6,true); jitter(g,r*.12); g.translate(x,h/2-30,z); const p=g.attributes.position, cl=new Float32Array(p.count*3), cc=new THREE.Color();
    for(let i=0;i<p.count;i++){ cc.copy(base).lerp(top,clamp((p.getY(i)+30)/h,0,1)); cl[i*3]=cc.r; cl[i*3+1]=cc.g; cl[i*3+2]=cc.b; } g.setAttribute('color',new THREE.BufferAttribute(cl,3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); geos.push(g.index?g.toNonIndexed():g); };
  for(let z=-1250;z<=250;z+=110) cone(WX0-170+RSd(z)*40,z,160,170+RSd(z+3)*120);   // doc north : the Blood Quarter's and the Whitepeaks' heights, far behind
  cone(WX0-260,-300,240,420,11); cone(WX0-200,-800,200,300);
  const old=FARMTN.geometry; FARMTN.geometry=mergeGeometries(geos); old.dispose(); })();

// ---------- each biome's light, fog and sky (16.4). Weight = how deep the camera's focus is in the box ; the day/night mix stays the game's
const BIOME_ATMO=[
  {id:'moor',box:MOOR,e:40,fog:[0xa8a080,0x2a3040],dens:[.0058,.0072],sky:0x6e6a80,mist:0x9a9aa0,hemi:.95,moon:.7,top:0x4e4e5a},
];
const BLIND={t:0,col:new THREE.Color(0xd8d4c8),dens:.09};    // flour dust, a summoned fog : you see 5 to 10 m for a few seconds
const _w8c=new THREE.Color(), _w8c2=new THREE.Color();
function biomeWeights(p){ const out={}; for(const A of BIOME_ATMO) out[A.id]=boxK(p.x,p.z,A.box,A.e); return out; }
function biomeAtmo(dt,focus){ const k=smooth(S.nightK||0);
  for(const A of BIOME_ATMO){ const w=boxK(focus.x,focus.z,A.box,A.e); if(w<=.001) continue;
    _w8c.set(A.fog[0]).lerp(_w8c2.set(A.fog[1]),k); scene.fog.color.lerp(_w8c,w); scene.fog.density=lerp(scene.fog.density,lerp(A.dens[0],A.dens[1],k),w);
    if(A.sky!=null){ _w8c.set(A.sky).multiplyScalar(lerp(1,.35,k)); SKYU.hor.value.lerp(_w8c,w*.75); SKYU.mid.value.lerp(_w8c,w*.55); SKYU.cd.value.lerp(_w8c2.set(A.mist??A.sky).multiplyScalar(lerp(.9,.3,k)),w*.6); }
    if(A.stars!=null){ SKYU.stars.value=lerp(SKYU.stars.value,A.stars,w); SKYU.aur.value=lerp(SKYU.aur.value,0,w); }
    hemi.intensity*=lerp(1,A.hemi??1,w); if(A.moon!=null) moon.intensity*=lerp(1,A.moon,w);
    if(A.top!=null){ SKYU.top.value.lerp(_w8c.set(A.top),w); SKYU.mid.value.lerp(_w8c,w); SKYU.hor.value.lerp(_w8c,w); } }
  if(BLIND.t>0){ BLIND.t-=dt; const b=clamp(BLIND.t/.6,0,1); scene.fog.color.lerp(BLIND.col,b*.85); scene.fog.density=lerp(scene.fog.density,BLIND.dens,b); }
  WATERU.fogC.value.copy(scene.fog.color); WATERU.fogD.value=scene.fog.density; }
{ const _ul=updateLights; updateLights=function(dt,focus){ if(GAME.state!=='title') biomeAtmo(dt,focus); return _ul(dt,focus); }; }
// ---------- The Peak and Summit Road (7.10) : 02's valleyH calls this last, after the chain and the old Peak mound. Only 01e's numbers here (it runs at load)
// the ledge road : which turn of it is nearest to (x,z), and how far across it you are (off > 0 : the outer side, the drop)
function pkRamp(x,z){ const dx=x-PEAK.x, dz=z-PEAK.z, r=Math.hypot(dx,dz); if(r>PK.ramp_r0+PK.half+3||r<PK.ramp_r1-PK.half-3) return null;
  const a=(((Math.atan2(dz,dx)-PK.a0)%6.2832)+6.2832)%6.2832, A=PK.turns*6.2832; let best=null;
  for(let k=0;k<3;k++){ const th=a+k*6.2832; if(th>A) break; const u=th/A, off=r-lerp(PK.ramp_r0,PK.ramp_r1,u); if(!best||Math.abs(off)<Math.abs(best.off)) best={u,off}; }
  return best; }
function pkRampH(u){ const r0=PK.ramp_r0, r1=PK.ramp_r1; return PK.ramp_h0+(PK.ramp_h1-PK.ramp_h0)*(r0*u-(r0-r1)*u*u/2)/((r0+r1)/2); }   // the height grows with the distance walked : one even slope (0.5) all the way up
function peakH(x,z,h){ const dx=x-PEAK.x, dz=z-PEAK.z, r=Math.hypot(dx,dz);
  if(x>-1012&&x<-750&&z>-262&&z<-140) h=srLand(x,z,h);
  if(r>PK.r_foot+6) return h;
  const a=Math.abs(((Math.atan2(dz,dx)-PK.a0+9.4248)%6.2832)-3.1416), sec=1-smooth((a-1.3)/.25);   // the Foot plateau : only on the doc north face (your cave is on the other side)
  if(sec>0&&r>PK.r_cone-4){ const foot=lerp(PK.h_foot,PK.h_edge,clamp((r-PK.r_cone)/(PK.r_foot-PK.r_cone),0,1))+(fbm2(x*.08,z*.08)-.5)*1.4;
    h=lerp(h,foot,sec*(1-smooth((r-PK.r_foot)/4))); }
  if(r>=PK.r_cone+4) return h;
  const cu=(PK.ramp_r0-r)/(PK.ramp_r0-PK.ramp_r1); let m=Math.min(cu>0?pkRampH(Math.min(1,cu))+5:PK.ramp_h0+5+cu*300,PK.top_h+4)+(fbm2(x*.05+2,z*.05)-.5)*5;   // the cone, too steep to climb, a crown round its top
  const tr=PK.ramp_r1+1;   // the summit plateau reaches the road's end
  if(r<tr) m=PK.top_h+(fbm2(x*.12,z*.12)-.5)*.5; else if(r<tr+1.5) m=lerp(PK.top_h,m,smooth((r-tr)/1.5));
  const R=pkRamp(x,z); if(R){ const rr=lerp(PK.ramp_r0,PK.ramp_r1,R.u), A=PK.turns*6.2832, wide=R.off>0&&PK.land.some(l=>Math.abs(R.u-l)*rr*A<5.5)?PK.land_w:0, o=Math.abs(R.off), hw=PK.half+(R.off>0?wide:0), rh=pkRampH(R.u)+(R.off>0&&!wide?.25:0);
    if(o<hw) m=rh; else if(o<hw+1.4) m=lerp(rh,m,smooth((o-hw)/1.4)); }
  if(sec>0&&r>PK.r_cone-4) m=Math.max(m,h);   // where the road leaves the Foot, the cone never dips under the plateau
  return lerp(m,h,smooth((r-PK.r_cone)/4)); }
// the Peak's colours, by height (7.10) : grass and grey rock at the Foot, brown cliffs, blue ice and snow on the glaciers, black rock at the summit
var PK_TINT;   // var : the terrain is coloured at load, before this line runs
function peakTint(c,x,z,h,n2){ if(!PK_TINT){ const C=v=>new THREE.Color(v); PK_TINT={grass:C(0x6e7a4e),grass2:C(0x8a8a6a),rock:C(0x7a7a78),cliff:C(0x5a5048),cliff2:C(0x6a6056),ice:C(0x7ab0d0),snow:C(0xe2eaf2),black:C(0x2a2a32),rime:C(0xc8ccd8),path:C(0x9a9080),cloudrock:C(0x8a8e96),floor:C(0x3a3e44)}; }
  const T=PK_TINT, dp=Math.hypot(x-PEAK.x,z-PEAK.z), R=dp<PK.r_cone+2?pkRamp(x,z):null, onPath=R&&Math.abs(R.off)<PK.half;
  if(dp>PK.r_foot+2){ if(h<70) c.copy(T.floor); else if(h<104||n2<.45) c.copy(T.cloudrock); else c.copy(n2>.6?T.snow:T.rime); if(h>112&&h<150&&dp>PK.r_foot+8) c.lerp(T.grass,.55); return; }   // Summit Road : grey rock, snow, the isles' tops greener
  if(h<166) c.copy(n2>.55?T.rock:(n2>.42?T.grass2:T.grass));
  else if(h<260) c.copy(n2>.5?T.cliff2:T.cliff);
  else if(h<365) c.copy(n2>.5?T.snow:T.ice);
  else c.copy(n2>.62?T.rime:T.black);
  if(onPath) c.lerp(h<260?T.path:T.snow,.45); }
// Summit Road : two mountains and the ledge along them, then the gorge (a sea of cloud) and its isles, pillars of rock whose feet the cloud hides
function srLand(x,z,h){
  for(const [hx,hz,r,hh] of SR_HILLS){ const d=Math.hypot(x-hx,z-hz); if(d<r*1.7) h=Math.max(h,lerp(hh+(fbm2(x*.06,z*.06)-.5)*14,h,smooth(d/(r*1.7)))); }
  let best=1e9, rh=0; for(let i=0;i<SROAD.length-1;i++){ const [ax,az,ah]=SROAD[i], [bx,bz,bh]=SROAD[i+1], vx=bx-ax, vz=bz-az, t=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz),0,1), d=Math.hypot(x-ax-vx*t,z-az-vz*t); if(d<best){ best=d; rh=lerp(ah,bh,t); } }
  if(best<3.2) h=rh+(fbm2(x*.3,z*.3)-.5)*.3; else if(best<6.5) h=lerp(rh,h,smooth((best-3.2)/3.3));
  const k=boxK(x,z,SR_GORGE,8); if(k>0) h=lerp(h,SR_GORGE.floor+(fbm2(x*.05,z*.05)-.5)*8,k);
  for(const [ix,iz,r,top] of SR_ISLES){ const d=Math.hypot(x-ix,z-iz); if(d<r) h=top+.6*(1-(d/r)**2)+(fbm2(x*.2,z*.2)-.5)*.4; else if(d<r+2.5) h=Math.max(h,lerp(top,SR_GORGE.floor,smooth((d-r)/2.5))); }
  return h; }
// ---------- zone names : the biomes, then the old ones (the valley's doc south band was called 'the Moor' in the demo : it is the South Downs now)
const ZONES8=[];   // {name, test(p)} : the biome files add theirs, the first match wins
{ const _zn=zoneName; zoneName=function(p){ for(const Z of ZONES8) if(Z.test(p)) return Z.name; const n=_zn(p); return n==='THE MOOR'?'THE SOUTH DOWNS':n; }; }
ZONES8.push({name:'BLACKWOOD',test:p=>p.z<-806&&p.z>-834&&Math.abs(p.x-126)<16});

// ---------- the creatures' shared bits (on top of 06c's vSpawn, vMelee, vSign...)
// a balance entry may give a difficulty range : each one placed gets its own difficulty inside it (edge of the biome low, deep high)
function bStats(key,diff){ const B=BAL.creatures[key]; if(diff==null||B.health) return creatureStats(key); const d0=B.difficulty; B.difficulty=Math.round(diff); const st=creatureStats(key); B.difficulty=d0; return st; }
function bSpawn(kind,key,g,x,z,o={}){ const [px,pz]=vFree(x,z,o.rad||.6); const c=vSpawn(kind,key,g,px,pz,o); if(o.diff!=null){ const st=bStats(key,o.diff); c.hp=c.max=st.health; c.def=st.defense; c.diff=Math.round(o.diff); } return c; }
// how deep (0 at the edge, 1 in the middle) a point is in a box : the difficulty goes from the biome's edge value to its deep value
function bDepth(x,z,b){ const m=Math.min(x-b.x0,b.x1-x,z-b.z0,b.z1-z), r=Math.min(b.x1-b.x0,b.z1-b.z0)/2; return clamp(m/r,0,1); }
function bDiff(key,depth){ const R=BAL.creatures[key].difficulty_range||[BAL.creatures[key].difficulty,BAL.creatures[key].difficulty]; return lerp(R[0],R[1],depth); }
// a ground attack announced by a ring that fills (10.9.7 : never less than 0.4 s). Owned by a creature, ticked by it
function bAoe(c,x,z,r,wind,dmg,min,o={}){ (c.aoes=c.aoes||[]).push({x,z,r,wind,t:wind,dmg,min,o,sign:(c.signs=c.signs||[]).find(s=>!s.visible&&!s.userData.busy)||(()=>{ const s=vSignMake(o.col||0xff7a3a); c.signs.push(s); return s; })()});
  const A=c.aoes[c.aoes.length-1]; A.sign.userData.busy=true; return A; }
function bTickAoe(c,dt){ if(!c.aoes) return; for(let i=c.aoes.length-1;i>=0;i--){ const A=c.aoes[i]; A.t-=dt; vSignShow(A.sign,A.x,A.z,A.r,1-A.t/A.wind);
    if(A.t<=0){ A.sign.visible=false; A.sign.userData.busy=false; c.aoes.splice(i,1);
      const p=V3(A.x,hAt(A.x,A.z)+.3,A.z); burst(p,A.o.col||0xff7a3a,40,6,.8); SHAKE=Math.max(SHAKE,dxz(player.pos,p)<A.r+6?.6:.15);
      if(!c.dead&&dxz(player.pos,p)<A.r&&!player.iframe&&!(A.o.jump&&player.hop>.5)){ if(hurtPlayer(A.dmg,p,A.min||0)){ if(A.o.fx) A.o.fx(); } }
      if(A.o.then) A.o.then(A); } } }
function bClearAoe(c){ if(c.aoes) for(const A of c.aoes){ A.sign.visible=false; A.sign.userData.busy=false; } c.aoes=[]; }
// the boss bar (the Hollow Rider's), lent to a big one while you fight it
function bBossBar(c,on){ const el=$('boss'); if(!el) return; if(on){ el.classList.add('on'); el.querySelector('.n').textContent=c.bname.toUpperCase(); el.querySelector('i').style.width=Math.max(0,c.hp/c.max*100)+'%'; c.barOn=true; }
  else if(c.barOn){ el.classList.remove('on'); el.querySelector('.n').textContent='THE HOLLOW RIDER'; c.barOn=false; } }
// dead : falls, then comes back after its respawn time once you are away
function bDead(c,dt,away=50,fall=vFall){ c.respawn-=dt; bClearAoe(c); if(c.g.visible) fall(c,dt); if(c.respawn<=0&&dxz(player.pos,c.home)>away){ vRevive(c,c.state0||'idle'); c.angry=false; if(c.onRevive) c.onRevive(c); } }
function bFar(c,show=110){ const d=dxz(c.pos,camera.position); c.g.visible=d<show; return d>show+20&&c.state!=='chase'&&!vBusy(c); }
// a dying Scroll Master or story boss does not die : onDie(c) answers true to keep it standing (it yields instead)
{ const _kc=killCreature; killCreature=function(c){ if(c.onDie&&c.onDie(c)) return; return _kc(c); }; }

// ---------- bodies : the ant (workers, soldiers, the Wingguard, the Queen, the Millgrinder). Unit size : about 2.3 m long, 1 m high
const ANT_G={};
function antGeo(k,f){ return ANT_G[k]||(ANT_G[k]=f()); }
function makeAnt(o){ const g=new THREE.Group(), body=new THREE.Group(), u=g.userData; g.add(body); body.position.y=.62; u.body=body; u.phase=Math.random()*6; u.legs=[]; u.kind='ant';
  const skin=new THREE.MeshLambertMaterial({color:o.col,emissive:new THREE.Color(o.sheen||0x000000),emissiveIntensity:o.sheen?.35:0,flatShading:true});
  const dark=new THREE.MeshLambertMaterial({color:new THREE.Color(o.col).multiplyScalar(.55),emissive:new THREE.Color(0),flatShading:true});
  const eyeM=new THREE.MeshLambertMaterial({color:0x111111,emissive:new THREE.Color(o.eye||0xff3a1a),emissiveIntensity:o.eye?1.4:.6});
  const sph=antGeo('s',()=>new THREE.SphereGeometry(1,10,8)), leg=antGeo('l',()=>{ const c=new THREE.CylinderGeometry(.035,.05,1,5); c.translate(0,-.5,0); return c; });
  const head=new THREE.Group(); head.position.set(0,.12,.86); body.add(head); u.head=head;
  part(sph,skin,0,0,0,head).scale.set(.27,.24,.3);
  for(const s of[-1,1]){ part(sph,eyeM,s*.18,.08,.14,head).scale.setScalar(.07);
    const m=part(antGeo('md',()=>{ const k=new THREE.ConeGeometry(.06,.42,5); k.rotateX(Math.PI/2); k.translate(0,0,.2); return k; }),dark,s*.1,-.1,.2,head); m.rotation.y=-s*.45; (u.mand=u.mand||[]).push(m);
    const an=part(antGeo('an',()=>{ const k=new THREE.CylinderGeometry(.015,.02,.7,4); k.translate(0,.35,0); return k; }),dark,s*.08,.18,.12,head); an.rotation.set(.9,0,-s*.5); }
  part(sph,skin,0,0,.36,body).scale.set(.24,.2,.34);                       // thorax
  part(sph,skin,0,.02,.02,body).scale.set(.1,.1,.12);                      // waist
  const gas=part(sph,skin,0,.14,-.56,body); gas.scale.set(.46,.4,.62); u.gaster=gas;   // abdomen
  part(sph,dark,0,.3,-.56,body).scale.set(.36,.16,.5);
  for(let i=0;i<3;i++) for(const s of[-1,1]){ const piv=new THREE.Group(); piv.position.set(s*.16,0,.5-i*.2); body.add(piv);
    const up=part(leg,dark,0,0,0,piv); up.scale.set(1,.55,1); up.rotation.z=s*2.2; const knee=new THREE.Group(); knee.position.set(s*.44,.32,0); piv.add(knee);
    const lo=part(leg,dark,0,0,0,knee); lo.scale.set(1,.95,1); lo.rotation.z=-s*.28; piv.rotation.y=s*(i-1)*.5; u.legs.push({piv,s,i,ry:piv.rotation.y}); }
  if(o.wings){ const wm=new THREE.MeshLambertMaterial({color:0x3a1a5a,emissive:new THREE.Color(0x5a2a8a),emissiveIntensity:.5,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false});
    u.wings=[]; for(let i=0;i<4;i++){ const s=i%2?1:-1, w=new THREE.Group(); w.position.set(s*.12,.22,.42-(i>1?.2:0)); body.add(w);
      const m=part(antGeo('wg',()=>{ const p=new THREE.PlaneGeometry(1.3,.36); p.translate(.65,0,0); p.rotateX(-Math.PI/2); return p; }),wm,0,0,0,w,false); m.scale.x=s*(i>1?.8:1); u.wings.push({w,s}); } }
  if(o.crown){ for(let i=0;i<7;i++){ const a=i/7*6.28; part(antGeo('cr',()=>new THREE.ConeGeometry(.04,.22,4)),eyeM,Math.sin(a)*.17,.25,Math.cos(a)*.17,head); } }
  g.scale.setScalar(o.s); return g; }
function animAnt(g,speed,dt,t,pose=0){ const u=g.userData; u.phase+=dt*(2+speed*3.4/Math.max(.6,g.scale.x)); const k=Math.min(1,speed/2);
  for(const L of u.legs){ const p=u.phase+(L.i%2?Math.PI:0)+(L.s>0?Math.PI:0); L.piv.rotation.y=L.ry+Math.sin(p)*.42*k*L.s; L.piv.rotation.z=Math.max(0,Math.cos(p))*.25*k*L.s; }
  u.body.position.y=.62+Math.abs(Math.sin(u.phase))*.03*k; u.body.rotation.x=lerp(u.body.rotation.x,-pose*.5,Math.min(1,dt*8));
  if(u.mand){ const m=u.bite?.8+Math.sin(t*30)*.3:.4+Math.sin(t*2+u.phase)*.05; u.mand[0].rotation.y=m; u.mand[1].rotation.y=-m; }
  u.gaster.rotation.x=Math.sin(t*1.3+u.phase)*.06;
  if(u.wings) for(const W of u.wings) W.w.rotation.z=W.s*(Math.sin(t*38+(W.s>0?0:1))*.5+.15); }
function bAntFall(c,dt){ const g=c.g; c.dT+=dt; g.rotation.z=lerp(g.rotation.z,Math.PI*.95,Math.min(1,dt*6)); if(c.dT>1.4) g.position.y-=dt*.25*g.scale.x; if(c.dT>1.6&&c.dT<1.7) dissolve(c.pos.clone().add(V3(0,.3,0)),c.fadeC||0x8a5a34,24); if(c.dT>2.2) g.visible=false; }
// the Hollow Rider (08_game.js) rides the Moor's stretch of the Moor road, not the Blackwood stretch (step 8)
var RIDER_P; function riderPath(){ return RIDER_P||(RIDER_P=MOORROAD.pts.filter(p=>p.z<-860)); }
// ---------- test hook : ?w8=x,z,yaw[,night] puts the hero there once the game runs (for screenshots and probes)
{ const q=new URLSearchParams(location.search).get('w8'); if(q) for(const ms of [400,1600]) setTimeout(()=>{ const [x,z,yaw,nt]=q.split(',').map(Number); player.pos.set(x,hAt(x,z),z); player.h=yaw||0; cam.yaw=player.h;
    cam.pos.set(x-Math.sin(cam.yaw)*8,player.pos.y+5,z-Math.cos(cam.yaw)*8); cam.look.copy(player.pos); camera.position.copy(cam.pos); farCullTick(cam.pos); if(nt){ S.nightTarget=S.nightK=1; } },ms); }
// vMelee (06c) with a turn speed and a callback when the blow lands (poison, push...)
function bMelee(c,dt,o,dx,dz,d){
  if(c.state==='wind'){ vFace(c,dx,dz,dt,o.turn||8); if(c.t<=0){ c.state='strike'; c.t=o.strike; c.hit=false; } return 0; }
  if(c.state==='strike'){ if(o.lunge) moveCreature(c,Math.sin(c.h),Math.cos(c.h),o.lunge,dt,c.rad); if(!c.hit&&c.t<o.strike*.5){ c.hit=true; const dd=Math.hypot(player.pos.x-c.pos.x,player.pos.z-c.pos.z), fr=((player.pos.x-c.pos.x)*Math.sin(c.h)+(player.pos.z-c.pos.z)*Math.cos(c.h))/(dd||1)>.2;
      if(dd<o.reach+.35+(c.rad>1?c.rad*.5:0)&&fr&&!player.iframe&&hurtPlayer(o.dmg,c.pos,o.min||0)&&o.onHit) o.onHit(c); }
    if(c.t<=0){ c.state='recover'; c.t=o.rec||.4; c.cd=o.cd+Math.random()*.5; } return o.lunge||0; }
  if(c.state==='recover'){ if(c.t<=0) c.state='chase'; return 0; }
  c.state='chase'; if(d>o.reach*.8){ if(o.speed){ moveCreature(c,dx,dz,o.speed,dt,c.rad); vFace(c,dx,dz,dt,o.turn||8); } return o.speed||0; }
  vFace(c,dx,dz,dt,o.turn||8); if(c.cd<=0){ c.state='wind'; c.t=o.wind; if(o.onWind) o.onWind(c); } return 0; }
// the big ones do not flinch at every hit (10.9.6) : c.noFlinch sends the hit to c.onHit instead of 06c's vHit
{ const _ap=addPoise; addPoise=function(c,sw,max){ if(c.noFlinch){ c.seen=true; c.angry=true; if(c.onHit) c.onHit(c,sw); return false; } return _ap(c,sw,max); }; }
// a charged hit breaks a big one's announced attack (10.9.6) : the default onHit of the bosses
function bStaggerOnCharged(c,sw){ if(sw&&sw.charged&&/wind$/.test(c.state)){ bClearAoe(c); c.state='stagger'; c.t=.9; SFX.growl(); msg(c.bname+' reels !',1.2); } }
function st8(){ if(!S.st.step8) S.st.step8=JSON.parse(JSON.stringify(S_ST_DEFAULTS.step8)); return S.st.step8; }
// a person standing in a biome (04d's npc() lives inside its own block) : a body, a solid, a talk spot
function npc8(name,look,x,z,h,r=2.4){ const g=makeFolk(look), gy=hAt(x,z); g.position.set(x,gy,z); g.rotation.y=h; if(typeof compactRig==='function') compactRig(g); scene.add(g);
  const n={name,g,solid:addSolid(x,z,.8,.8)}; n.talk=addInteract({pos:V3(x,gy,z),r,label:()=>'Talk to '+name,act:()=>{}}); return n; }
{ const q=new URLSearchParams(location.search).get('w8eval'); if(q) setTimeout(()=>{ try{ console.log('W8EVAL '+JSON.stringify(eval(q))); }catch(e){ console.log('W8EVAL error '+e.message); } },+(new URLSearchParams(location.search).get('w8t')||900)); }

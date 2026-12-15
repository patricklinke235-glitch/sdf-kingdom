// ===================== 02 TERRAIN : the valley of Dunmere (sea doc west, castle doc east, the Peak doc north), roads, pads, sky, water, grass
// the bounds, the compass frame and every step-4 anchor live in 01e_map.js
const CASTLE={x:0,z:-170,w:88,d:58,gateZ:-141};
// the Glimmerhollow basin (the deep, poisonous part, by the castle) and Ironroot Hold (dwarves in the doc south-east cliffs)
const HOLLOW={x:-128,z:-170}, HEART={x:-108,z:-188}, IRONROOT={x:IRONROOT8.x,z:IRONROOT8.z};   // step 8 : moved doc north of the Mire (01e_map.js)
function hollowK(x,z){ const dx=x-HOLLOW.x; let dz=z-HOLLOW.z; if(dz>0) dz*=.72; return 1-smooth((Math.hypot(dx,dz)-30)/30); }
function cliffK(x,z){ return smooth((IRONROOT.z-6-z)/9)*(1-smooth((Math.abs(x-IRONROOT.x)-30)/20))*smooth((z-IRONROOT.z+150)/30); }
// distance to the chain's ridge line (01e CHAIN)
function chainD(x,z){ let best=1e9; for(let i=0;i<CHAIN.length-1;i++){ const ax=CHAIN[i][0], az=CHAIN[i][1], vx=CHAIN[i+1][0]-ax, vz=CHAIN[i+1][1]-az;
    const t=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz),0,1), d=Math.hypot(x-ax-vx*t,z-az-vz*t); if(d<best) best=d; } return best; }
// the beach line : straight below the town, it bends seaward (doc west) along the north band
const coastZ=x=>114+62*smooth((-x-120)/140);
// ---------- layout : roads (polylines) and building pads, decided before the ground is shaped
function rawH(x,z){
  const t=clamp((135-z)/280,0,1); let h=1.4+41*Math.pow(t,1.12);
  h=lerp(h,-6,smooth((z-coastZ(x))/52));                            // the beach slides into the sea
  const away=smooth((Math.abs(x)-28)/70);
  h+=(fbm2(x*.011+3,z*.011-2)-.5)*18*away+(fbm2(x*.045,z*.045)-.5)*2.4;
  h+=x>0?smooth((x-70)/90)*15*smooth((60-z)/80)*smooth((z+300)/60):-smooth((-x-75)/60)*3;   // the moor rises (doc south), the north band dips
  const hk=hollowK(x,z); if(hk>0) h-=hk*(16+(fbm2(x*.06,z*.06)-.5)*3);
  h+=cliffK(x,z)*(30+fbm2(x*.08+5,z*.08)*10);
  return valleyH(x,z,h);
}
// the valley's shape (step 4) : east descent, the doc south shore, Blackwood's floor and its bank, Blackwood's rims, the chain and the Peak.
// Every edge is steeper than 45 degrees, which moveHero refuses (00.12), so the valley closes by itself except at the barrier
function valleyH(x,z,h){
  h-=20*smooth((-z-235)/190);                                       // past the castle the land steps down toward Blackwood
  h+=12*smooth((-x-110)/90)*(1-smooth((z-coastZ(x)+8)/30));         // the north band stays above the sea up to its own beach
  h=lerp(h,-6,smooth((x-222)/40)*smooth((z+514)/10));               // doc south : the valley slides into the sea (down to Blackwood's rim)
  const bw=smooth((-z-508)/16); if(bw>0) h=lerp(h,17+(fbm2(x*.02+7,z*.02)-.5)*8,bw);   // Blackwood's floor
  { const r=1-smooth((Math.abs(z-RIDGE_Z)-2)/7); if(r>0) h+=r*9*smooth((Math.abs(x-BARRIER.x-3)-10)/8); }   // the bank, open at the barrier
  h=biomeH(x,z,h);                                                  // Blackwood's rims, then the land past them (step 8, 20_world8.js)
  const d=chainD(x,z); if(d<48) h+=CHAIN_H*(1-smooth((d-8)/40))*(.8+fbm2(x*.025+3,z*.025)*.4);
  const dp=Math.hypot(x-PEAK.x,z-PEAK.z); if(dp<115) h+=PEAK.h*(1-smooth((dp-20)/95));
  h=lerp(h,-6,smooth((z-184)/14)*smooth((-x-470)/40));   // doc north-west : the chain's foot ends in the sea, not at the world's edge
  return peakH(x,z,h); }   // step 8 : the Peak's ledge road and Summit Road (20_world8.js)
const ROADS=[];
function addRoad(ctrl,w,kind,name){ const curve=new THREE.CatmullRomCurve3(ctrl.map(([x,z])=>V3(x,0,z)),false,'catmullrom',.5); const len=curve.getLength(); const n=Math.max(8,Math.round(len/1.5));
  const pts=curve.getSpacedPoints(n).map(p=>({x:p.x,z:p.z,h:0}));
  for(const p of pts) p.h=rawH(p.x,p.z);
  for(let pass=0;pass<4;pass++){ const hs=pts.map(p=>p.h); for(let i=0;i<pts.length;i++){ let s=0,c=0; for(let k=-6;k<=6;k++){ const j=clamp(i+k,0,pts.length-1); s+=hs[j]; c++; } pts[i].h=s/c; } }
  const r={pts,w,kind,name}; ROADS.push(r); return r; }
const MAIN=addRoad([[4,124],[-3,108],[8,88],[-4,70],[6,50],[-2,30],[10,10],[0,-10],[-12,-32],[4,-56],[-6,-80],[2,-102],[0,-122],[0,-141]],7,'main','the King\'s Road');
const CAVEPATH=addRoad(CAVEPATH_PTS,4.5,'dirt','the cave path');   // the old Blackwood path, on to your cave (the safe path, 7.3)
const SOUTHTRACK=addRoad([[2,-30],[30,-34],[62,-46],[95,-58],[128,-66],[150,-72],[165,-58],[160,-30],[140,-14],[112,-20],[88,-38],[62,-46]],5,'dirt','the south track');   // (the old 'Moor road' loop : step 8 moved the name to the real Moor)
const MOORROAD=addRoad(MOORROAD_PTS,4.5,'dirt','the Moor road');   // step 8 : out of Blackwood to the Moor (7.2)
const HOLLOWPATH=addRoad([[-95,28],[-104,0],[-100,-30],[-112,-62],[-118,-95],[-124,-125],[-130,-150],[-134,-164]],4,'dirt','the Hollow path');
const DEEPROAD=addRoad([[165,-58],[174,-84],[170,-110],[163,-128],[160,-138]],5,'dirt','the Deep road');
const SHOREPATH=addRoad([[-60,118],[-30,114],[-3,110],[30,116],[56,124]],4,'dirt','the shore');
// step 4 : the old road to the barrier, the trails past it, and the black brook (a groove with no ribbon)
const EXITROAD=addRoad(EXITROAD_PTS,4.5,'dirt','the old road');
const BWTRAIL=addRoad(BWTRAIL_PTS,3,'dirt','the Blackwood trail'), HUTSPUR=addRoad(HUTSPUR_PTS,2.6,'dirt','the hut path');
const BROOK=addRoad(BROOK_PTS,3,'brook','the black brook'); for(const p of BROOK.pts) p.h-=1.2;
biomeRoads();                                                       // step 8 : the biomes' roads and streams (20_world8.js)
// road samples bucketed for quick distance queries
const RB={}; const rbk=(x,z)=>Math.floor(x/10)+','+Math.floor(z/10);
for(const r of ROADS) r.pts.forEach((p,i)=>{ const k=rbk(p.x,p.z); (RB[k]=RB[k]||[]).push({p,r,i}); });
function roadNear(x,z){ let best=null, bd=1e9; const cx=Math.floor(x/10), cz=Math.floor(z/10);
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){ const b=RB[(cx+i)+','+(cz+j)]; if(!b) continue; for(const s of b){ const d=(s.p.x-x)**2+(s.p.z-z)**2; if(d<bd){ bd=d; best=s; } } }
  return best?{d:Math.sqrt(bd),p:best.p,r:best.r,i:best.i}:{d:99,p:null,r:null}; }
// pads : flat ground under every building
// pads are also bucketed (32 m cells, in the order they were added : the last pad still wins) so the big valley stays quick to build
const PADS=[], PADB=new Map(), PADB_C=32;
function addPad(x,z,w,d,ry,margin=1.6,blend=5,h=null){ const pad={x,z,w,d,ry,margin,blend,h:h??((rawH(x,z)*2+rawH(x+w/2,z+d/2)+rawH(x-w/2,z-d/2)+rawH(x+w/2,z-d/2)+rawH(x-w/2,z+d/2))/6)}; PADS.push(pad);
  const r=Math.hypot(w,d)/2+margin+Math.max(blend,3);
  for(let i=Math.floor((x-r)/PADB_C);i<=Math.floor((x+r)/PADB_C);i++) for(let j=Math.floor((z-r)/PADB_C);j<=Math.floor((z+r)/PADB_C);j++){ const k=i*4096+j; let b=PADB.get(k); if(!b) PADB.set(k,b=[]); b.push(pad); }
  return pad; }
const _noPads=[];
function padsAt(x,z){ return PADB.get(Math.floor(x/PADB_C)*4096+Math.floor(z/PADB_C))||_noPads; }
// is (x,z) inside pad p grown by m metres (the pad's own rotation counts)
function inPad(p,x,z,m=0){ const dx=x-p.x, dz=z-p.z, c=Math.cos(-p.ry), s=Math.sin(-p.ry); return Math.abs(dx*c-dz*s)<p.w/2+m&&Math.abs(dx*s+dz*c)<p.d/2+m; }
// the height of road r at its sample nearest to (x,z) : pads that sit on a road take it, so there is no step at their edge
function roadH(r,x,z){ let b=null, bd=1e9; for(const p of r.pts){ const d=(p.x-x)**2+(p.z-z)**2; if(d<bd){ bd=d; b=p; } } return b.h; }
function padHit(x,z,w,d,margin){ const r=Math.hypot(w,d)/2+margin; for(const p of PADS){ if(Math.hypot(p.x-x,p.z-z)<r+Math.hypot(p.w,p.d)/2) return true; } return false; }
function roadClear(x,z,w,d,extra=1.2){ const r=Math.hypot(w,d)/2; const n=roadNear(x,z); if(!n.r) return true; return n.d>r+n.r.w/2+extra; }
// ---------- the town plan
const HOUSES=[], SHACKS=[], STALLS=[];
const PLAZA={x:0,z:38,r:13};
// step 4 : every pad the new places need, reserved here (after the castle pad, before the houses and shacks, before the height grid).
// The places themselves are built later (04d..04g) : a pad added after the height grid changes nothing
function reservePads(){
  // your cave : the apron outside the mouth, the floor of your corner and the first room, then the mine tunnel going down
  CAVE.y=rawH(CAVE.x+6,CAVE.z);
  { const a=caveAt(0,-6); addPad(a.x,a.z,18,12,CAVE.ry,1,6,CAVE.y); }
  { const a=caveAt(0,CAVE.room/2); addPad(a.x,a.z,CAVE.width,CAVE.room+1,CAVE.ry,.3,1.6,CAVE.y); }
  { const a=caveAt(0,(CAVE.room+CAVE.depth)/2); addPad(a.x,a.z,4.2,CAVE.depth-CAVE.room,CAVE.ry,.3,2.5,CAVE.y-1.5); }
  addPad(UNDERFALL.x,UNDERFALL.z,16,14,0,1,5);                       // the Underfall's pool ledge
  // the Low and the High Street
  for(const P of [LOWMKT,HOARD,FORGE,PAWN,VAULTS,LANDOFFICE]) addPad(P.x,P.z,P.w,P.d,P.ry,1.2,4);
  addPad(SEWER.x,SEWER.z,3,3,0,.6,2);
  // the exit : the barrier sits on the old road
  addPad(BARRIER.x,BARRIER.z,16,12,BARRIER.ry,1,5,roadH(EXITROAD,BARRIER.x,BARRIER.z));
  // the Glimmerhollow ring
  addPad(HOLLOWSTEP.x,HOLLOWSTEP.z,24,24,0,1,6); addPad(SPOREWICK.x,SPOREWICK.z,20,20,0,1,6);
  // Blackwood : Old Moss's glade, the goblin camp, the Woodcutter's Hut (yard, then the hut), Thornhollow (clearing, then the cottage)
  addPad(GLADE.x,GLADE.z,22,22,0,1,8,roadH(BWTRAIL,GLADE.x,GLADE.z));
  addPad(GCAMP.x,GCAMP.z,26,22,0,1,6);
  { const h=roadH(HUTSPUR,WOODHUT.x,WOODHUT.z); addPad(WOODHUT.x,WOODHUT.z+2,16,14,0,1,5,h); addPad(WOODHUT.x,WOODHUT.z,WOODHUT.w,WOODHUT.d,WOODHUT.ry,.8,3,h); }
  { const P=THORNHOLLOW; addPad(P.x,P.z,22,20,0,1,6); addPad(P.x,P.z,P.w,P.d,P.ry,.8,3,PADS[PADS.length-1].h); } }
{ // castle plateau + gate
  addPad(CASTLE.x,CASTLE.z,CASTLE.w+20,CASTLE.d+20,0,2,16,43.5);
  reservePads();
  addPad(PLAZA.x,PLAZA.z,26,22,0,1,7);
  biomePads();                 // step 8 : the biomes' pads (20_world8.js ; the old moor ruin moved there as Greyfell Tower)
  addPad(HEART.x,HEART.z,18,18,0,1,6); addPad(IRONROOT.x,IRONROOT.z+12,36,24,0,2,8); // the crystal heart, the dwarf court
  // the chapel + market stalls come first so houses make room
  HOUSES.push({...addPad(-36,-46,12,18,.25,2,6),chapel:true,wealth:3,fl:1,roof:'slate'});
  for(const [x,z,ry] of [[-9,30,.3],[9,32,-.4],[-10,45,2.8],[8,46,3.4],[-1,49,3.14]]) STALLS.push({x,z,ry});
  const M=MAIN.pts;
  for(let i=4;i<M.length-6;i+=1){ const p=M[i], q=M[Math.min(i+1,M.length-1)], o=M[Math.max(i-1,0)]; const tx=q.x-o.x, tz=q.z-o.z, tl=Math.hypot(tx,tz); const nx=-tz/tl, nz=tx/tl;
    for(const side of[-1,1]){ if(rnd()<.18) continue;
      const poor=p.z>66, mid=p.z>-12&&p.z<=66, rich=p.z<=-12;
      if(p.z<-128) continue; if(Math.hypot(p.x-PLAZA.x,p.z-PLAZA.z)<PLAZA.r+4) continue;
      let w,d,off; if(poor){ w=RS(3.6,5.6); d=RS(3.2,4.6); off=RS(5.5,9); } else if(mid){ w=RS(7,9.5); d=RS(6,7.5); off=RS(9,11); } else { w=RS(9,12.5); d=RS(7.5,9.5); off=RS(10.5,13); }
      const x=p.x+nx*side*(off+d/2-2), z=p.z+nz*side*(off+d/2-2); const ry=Math.atan2(-nx*side,-nz*side)+(poor?RS(-.35,.35):RS(-.06,.06));
      if(padHit(x,z,w,d,poor?1.2:2.2)||!roadClear(x,z,w,d,poor?1:1.6)) continue;
      addPad(x,z,w,d,ry,poor?1:1.6,poor?3:5);
      if(poor){ SHACKS.push({x,z,w,d,ry}); if(rnd()<.7){ const x2=x+nx*side*RS(8,12)+RS(-3,3), z2=z+nz*side*RS(8,12)+RS(-3,3), w2=RS(3.4,5), d2=RS(3,4.4); if(!padHit(x2,z2,w2,d2,1)&&roadClear(x2,z2,w2,d2,1)){ addPad(x2,z2,w2,d2,ry+RS(-.5,.5),1,3); SHACKS.push({x:x2,z:z2,w:w2,d:d2,ry:ry+RS(-.5,.5)}); } } }
      else HOUSES.push({x,z,w,d,ry,wealth:rich?(p.z<-60?3:2):1,fl:rich?(p.z<-60?3:2):(rnd()<.5?2:1),roof:mid&&rnd()<.45?'thatch':'shingle'});
    } }
  // packed rows : neighbours wall to wall along the street, a second row behind with a lane between (a real old town, not a suburb)
  const inRect=(px,pz,p,m)=>{ const dx=px-p.x, dz=pz-p.z, c=Math.cos(p.ry), s=Math.sin(p.ry); return Math.abs(dx*c-dz*s)<p.w/2+m&&Math.abs(dx*s+dz*c)<p.d/2+m; };
  const pts=(x,z,w,d,ry)=>{ const c=Math.cos(ry), s=Math.sin(ry), o=[[x,z]]; for(const [lx,lz] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[0,1],[-1,0],[1,0]]){ const X=lx*w/2, Z=lz*d/2; o.push([x+X*c+Z*s,z-X*s+Z*c]); } return o; };
  const boxFree=(x,z,w,d,ry,m)=>{ const me={x,z,w,d,ry}; const mine=pts(x,z,w,d,ry); for(const p of PADS){ if(Math.hypot(p.x-x,p.z-z)>Math.hypot(p.w,p.d)/2+Math.hypot(w,d)/2+m+1) continue;
      if(mine.some(([px,pz])=>inRect(px,pz,p,m))||pts(p.x,p.z,p.w,p.d,p.ry).some(([px,pz])=>inRect(px,pz,me,m))) return false; }
    const hs=mine.map(([px,pz])=>rawH(px,pz)); return Math.max(...hs)-Math.min(...hs)<2.6; };
  let added=0;
  for(let i=0;i<HOUSES.length&&added<44;i++){ const h=HOUSES[i]; if(h.chapel||h.z>62||h.z<-122) continue; const fx=Math.sin(h.ry), fz=Math.cos(h.ry), lx=Math.cos(h.ry), lz=-Math.sin(h.ry), rich=h.z<=-12;
    for(const T of [{lat:-1},{lat:1},{back:1},{back:1,lat:-1},{back:1,lat:1}]){ if(added>=44) break; const w=rich?RS(6.5,9.5):RS(5,8), d=rich?RS(6.5,8.5):RS(5.2,7.4);
      let x=h.x, z=h.z, ry=h.ry; const side=(h.w/2+RS(.15,1.2)+w/2)*(T.lat||0);
      if(T.back){ const b=h.d/2+RS(4.2,6.5)+d/2; x-=fx*b; z-=fz*b; ry+=RS(-.1,.1); } else { const k=RS(-.6,.5); x+=fx*k; z+=fz*k; ry+=RS(-.05,.05); }
      x+=lx*side; z+=lz*side;
      if(Math.abs(x)>62||(x>30&&x<82&&z>2&&z<56)||rawH(x,z)<1.6) continue;
      if(!boxFree(x,z,w,d,ry,.5)||!roadClear(x,z,w,d,T.back?1.8:1.3)) continue;
      addPad(x,z,w,d,ry,.8,4); const wl=rich?(z<-60?3:2):1; HOUSES.push({x,z,w,d,ry,wealth:wl,fl:wl>=3?3:wl===2?2:(rnd()<.55?2:1),roof:"shingle"}); added++; } }
  // a second ring of shacks closer to the shore
  for(let i=0;i<26;i++){ const x=RS(-70,70), z=RS(80,112), w=RS(3.4,5.2), d=RS(3,4.4), ry=RS(-3,3); if(rawH(x,z)<1.6||padHit(x,z,w,d,1.2)||!roadClear(x,z,w,d,1)) continue; addPad(x,z,w,d,ry,1,3); SHACKS.push({x,z,w,d,ry}); }
}
// ---------- the height grid
const GW=Math.round((WX1-WX0)/CELL)+1, GD=Math.round((WZ1-WZ0)/CELL)+1;
const HG=new Float32Array(GW*GD), ROADW=new Float32Array(GW*GD);
function finalH(x,z){ let h=rawH(x,z); let rw=0;
  const n=roadNear(x,z); if(n.r){ const half=n.r.w/2; const k=1-smooth((n.d-half)/7); if(k>0){ h=lerp(h,n.p.h,k); } rw=1-smooth((n.d-half+.4)/1.6); }
  for(const p of padsAt(x,z)){ const dx=x-p.x, dz=z-p.z; const c=Math.cos(-p.ry), s=Math.sin(-p.ry); const lx=dx*c-dz*s, lz=dx*s+dz*c;
    const ex=Math.max(0,Math.abs(lx)-p.w/2-p.margin), ez=Math.max(0,Math.abs(lz)-p.d/2-p.margin); const e=Math.hypot(ex,ez); if(e>=p.blend) continue; h=lerp(h,p.h,1-smooth(e/p.blend)); }
  return [h,rw]; }
for(let j=0;j<GD;j++) for(let i=0;i<GW;i++){ const [h,rw]=finalH(WX0+i*CELL,WZ0+j*CELL); HG[j*GW+i]=h; ROADW[j*GW+i]=rw; }
function hAt(x,z){ const fx=clamp((x-WX0)/CELL,0,GW-1.001), fz=clamp((z-WZ0)/CELL,0,GD-1.001); const i=Math.floor(fx), j=Math.floor(fz), u=fx-i, v=fz-j;
  // same triangle split as PlaneGeometry
  const a=HG[j*GW+i], b=HG[j*GW+i+1], c=HG[(j+1)*GW+i], d=HG[(j+1)*GW+i+1];
  return u+v<1? a+(b-a)*u+(c-a)*v : d+(c-d)*(1-u)+(b-d)*(1-v); }
function slopeAt(x,z){ const e=1.5; return Math.hypot(hAt(x+e,z)-hAt(x-e,z),hAt(x,z+e)-hAt(x,z-e))/(2*e); }
const padH=p=>p.h;
// ---------- terrain mesh : one colour per grid vertex, then square chunks (192 m) so the camera only draws what it faces
const TERRAIN_CH=96;
const terrain=(()=>{
  const N=GW*GD, col=new Float32Array(N*3), nor=new Float32Array(N*3); const c=new THREE.Color();
  const G1=new THREE.Color(0x2a3a1a), G2=new THREE.Color(0x3c5022), G3=new THREE.Color(0x1c2a18), MOOR1=new THREE.Color(0x3a2e3e), MOOR2=new THREE.Color(0x4a4232),
        ROCK=new THREE.Color(0x4a4652), HOL1=new THREE.Color(0x2c1642), HOL2=new THREE.Color(0x14324a), HOL3=new THREE.Color(0x4a1c4a), ASH=new THREE.Color(0x2a2224), SAND=new THREE.Color(0x8a7a58), WET=new THREE.Color(0x4a4232), DIRT=new THREE.Color(0x3a2e20), MUD=new THREE.Color(0x2e2418), HMUD=new THREE.Color(0x2a1830),
        GLM1=new THREE.Color(0x261c38), GLM2=new THREE.Color(0x1a2c3a), GLM3=new THREE.Color(0x34203e), BW1=new THREE.Color(0x1a2620), BW2=new THREE.Color(0x221a2c), BROOKC=new THREE.Color(0x0e0c14);
  for(let j=0;j<GD;j++) for(let i=0;i<GW;i++){ const k=j*GW+i, x=WX0+i*CELL, z=WZ0+j*CELL, h=HG[k];
    // normal from the height grid (central differences), the same on both sides of a chunk seam
    const hl=HG[j*GW+Math.max(0,i-1)], hr=HG[j*GW+Math.min(GW-1,i+1)], hd=HG[Math.max(0,j-1)*GW+i], hu=HG[Math.min(GD-1,j+1)*GW+i];
    { const nx=(hl-hr)/(2*CELL), nz=(hd-hu)/(2*CELL), l=Math.hypot(nx,1,nz); nor[k*3]=nx/l; nor[k*3+1]=1/l; nor[k*3+2]=nz/l; }
    const n=fbm2(x*.05,z*.05), n2=fbm2(x*.18+9,z*.18);
    c.copy(G1).lerp(G2,smooth(n*1.4-.2)).lerp(G3,smooth(n2*1.2-.4)*.6);
    if(x>85&&z>-300) c.lerp(n2>.5?MOOR1:MOOR2,smooth((x-85)/30)*.75*smooth((z+300)/40));
    { const g=glimK(x,z); if(g>0) c.lerp(n2>.58?GLM2:n>.55?GLM3:GLM1,g*.85); }
    if(z<-500){ const b=smooth((-z-510)/12); if(b>0) c.lerp(n2>.55?BW2:BW1,b*.85); }
    biomeTint(c,x,z,h,n,n2);                                          // step 8 : the biomes' ground colours (20_world8.js)
    if(z>60&&z<118&&x>-90) c.lerp(n>.45?MUD:DIRT,smooth((z-60)/16)*.55*(1-smooth((z-112)/8)));
    { const hk=hollowK(x,z); if(hk>0) c.lerp(n2>.58?HOL2:n>.5?HOL3:HOL1,smooth(hk*1.4)*.92); const ik=1-smooth((Math.hypot(x-IRONROOT.x,z-IRONROOT.z)-24)/22); if(ik>0) c.lerp(ASH,ik*.7); }
    const sl=Math.hypot(hr-hl,hu-hd)/(2*CELL); if(sl>.55) c.lerp(ROCK,smooth((sl-.55)/.4)*(1-biomeNoRock(x,z)));   // step 8 : an anthill's steep earth stays ochre (20_world8.js)
    const shore=z>coastZ(x)-18||x>205; if(h<3.2&&shore) c.lerp(SAND,smooth((3.2-h)/1.6)); if(h<.6&&shore) c.lerp(WET,smooth((.6-h)/1));
    const hm=hollowK(x,z)>.2?HMUD:DIRT; const rw=ROADW[k]; if(rw>0){ const nr=roadNear(x,z); c.lerp(nr.r&&nr.r.kind==='brook'?BROOKC:hm,rw*.85); }
    for(const p of padsAt(x,z)){ if(inPad(p,x,z,p.margin+2)){ c.lerp(hm,.35); break; } }
    c.multiplyScalar(.9+(n2-.5)*.25); col[k*3]=c.r; col[k*3+1]=c.g; col[k*3+2]=c.b; }
  const det=groundDetailTex(); det.map.colorSpace=THREE.NoColorSpace; const t=trep(det,1,1);
  const mat=SM({vertexColors:true,map:t.map,normalMap:t.normal,normalScale:new THREE.Vector2(.6,.6),roughness:.97});
  const UX=1/3.14, UZ=1/3.2, group=new THREE.Group(); group.name='terrain';
  for(let j0=0;j0<GD-1;j0+=TERRAIN_CH) for(let i0=0;i0<GW-1;i0+=TERRAIN_CH){ const i1=Math.min(GW-1,i0+TERRAIN_CH), j1=Math.min(GD-1,j0+TERRAIN_CH), cw=i1-i0+1, cd=j1-j0+1;
    const P=new Float32Array(cw*cd*3), C=new Float32Array(cw*cd*3), NN=new Float32Array(cw*cd*3), U=new Float32Array(cw*cd*2), idx=[];
    for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const k=j*GW+i, q=(j-j0)*cw+(i-i0), x=WX0+i*CELL, z=WZ0+j*CELL;
      P[q*3]=x; P[q*3+1]=HG[k]; P[q*3+2]=z; for(let e=0;e<3;e++){ C[q*3+e]=col[k*3+e]; NN[q*3+e]=nor[k*3+e]; } U[q*2]=x*UX; U[q*2+1]=-z*UZ; }
    // the same triangle split as hAt (and as the old PlaneGeometry)
    for(let j=0;j<cd-1;j++) for(let i=0;i<cw-1;i++){ const a=j*cw+i, b=(j+1)*cw+i, cc=(j+1)*cw+i+1, d=j*cw+i+1; idx.push(a,b,d,b,cc,d); }
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(P,3)); geo.setAttribute('normal',new THREE.BufferAttribute(NN,3)); geo.setAttribute('color',new THREE.BufferAttribute(C,3)); geo.setAttribute('uv',new THREE.BufferAttribute(U,2));
    geo.setIndex(cw*cd>65535?new THREE.Uint32BufferAttribute(idx,1):new THREE.Uint16BufferAttribute(idx,1)); geo.computeBoundingSphere();
    const m=new THREE.Mesh(geo,mat); m.receiveShadow=true; m.matrixAutoUpdate=false; group.add(m); farCull(m); }
  scene.add(group); return group; })();
// ---------- road ribbons
function roadMesh(r){ const pts=r.pts, n=pts.length; const pos=[], uv=[], idx=[]; let along=0;
  for(let i=0;i<n;i++){ const p=pts[i], q=pts[Math.min(i+1,n-1)], o=pts[Math.max(i-1,0)]; const tx=q.x-o.x, tz=q.z-o.z, tl=Math.hypot(tx,tz)||1; const nx=-tz/tl, nz=tx/tl;
    if(i>0) along+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);
    const segs=4; for(let s=0;s<=segs;s++){ const o2=(s/segs-.5)*r.w; const x=p.x+nx*o2, z=p.z+nz*o2; pos.push(x,hAt(x,z)+.07,z); uv.push(s/segs*r.w/2.4,along/2.4); } }
  for(let i=0;i<n-1;i++) for(let s=0;s<4;s++){ const a=i*5+s, b=a+1, c=a+5, d=c+1; idx.push(a,c,b,b,c,d); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(idx); geo.computeVertexNormals();
  const T=r.kind==='main'?cobbleTex():dirtTex(); const mat=SM({map:T.map,normalMap:T.normal,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  if(r.kind==='main'){ // the cobbles turn to mud in the slum
    const cm=SM({map:dirtTex().map,normalMap:dirtTex().normal,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const split=pts.findIndex(p=>p.z<70); const g1=geo.clone(), g2=geo.clone(); g1.setIndex(idx.slice(0,split*24)); g2.setIndex(idx.slice(split*24));
    for(const [g,m] of [[g1,cm],[g2,mat]]){ const me=new THREE.Mesh(g,m); me.receiveShadow=true; scene.add(me); } return; }
  const me=new THREE.Mesh(geo,mat); me.receiveShadow=true; scene.add(me); }
ROADS.forEach(r=>{ if(r.kind!=='brook') roadMesh(r); });   // the brook has no ribbon : its water is 04g's
// ---------- sky : gradient + nebula clouds + stars + moon, two moods (ember dusk / violet night)
const SKY_P={
  night:{top:0x080414,mid:0x2a1254,hor:0x7a3aa8,cd:0x140a2a,cl:0xa070e0,fog:0x3a2268,hemi:0x9a7af0,gnd:0x3a3058,moon:0xc0b0ff,moonI:3.4,hemiI:3.3,stars:1,tint:0x7a5ae0,aur:1},
  dusk: {top:0x22103a,mid:0xa23c6e,hor:0xffa46e,cd:0x2c1232,cl:0xffa6a0,fog:0x8a4a72,hemi:0xf0b4cc,gnd:0x4a3044,moon:0xffb488,moonI:6.4,hemiI:3.2,stars:.3,tint:0xc884c0,aur:.25},
};
const SKYU={time:{value:0},top:{value:new THREE.Color()},mid:{value:new THREE.Color()},hor:{value:new THREE.Color()},cd:{value:new THREE.Color()},cl:{value:new THREE.Color()},stars:{value:1},moonDir:{value:V3(.3,.5,-.8).normalize()},moonC:{value:new THREE.Color(0xe8e0ff)},aur:{value:0},planetDir:{value:V3(-.5,.3,-.81).normalize()}};
const NOISE_GLSL=`float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(17.,9.); a*=.5; } return s; }`;
const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,32,20),new THREE.ShaderMaterial({uniforms:SKYU,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:`varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader:`uniform float time,stars,aur; uniform vec3 top,mid,hor,cd,cl,moonDir,moonC,planetDir; varying vec3 vD; ${NOISE_GLSL}
    void main(){ vec3 d=normalize(vD); float h=d.y;
      vec3 c=mix(hor,mid,smoothstep(-.02,.28,h)); c=mix(c,top,smoothstep(.28,.9,h));
      vec2 uv=d.xz/(max(h,.02)+.32)*1.4+vec2(time*.006,time*.002);
      float n=fbm(uv*1.1), n2=fbm(uv*2.7+n*1.8);
      float cloud=smoothstep(.42,.78,n*.65+n2*.55)*smoothstep(-.05,.12,h);
      vec3 cc=mix(cd,cl,smoothstep(.45,.9,n2)*.9+.1*n);
      float md=dot(d,normalize(moonDir)); vec3 moonGlow=moonC*(smoothstep(.9986,.9993,md)*3.+pow(max(md,0.),90.)*.9+pow(max(md,0.),12.)*.12);
      cc+=moonC*pow(max(md,0.),30.)*.6*cloud;
      c=mix(c,cc,cloud*.92);
      vec3 sp=floor(d*420.); float s=fract(sin(dot(sp,vec3(12.9898,78.233,37.719)))*43758.5453);
      float tw=.6+.4*sin(time*3.+s*90.);
      c+=stars*step(.9978,s)*tw*(1.-cloud)*smoothstep(.02,.3,h)*vec3(1.,.95,1.2)*1.4;
      c+=moonGlow*(1.-cloud*.7);
      // the aurora : green-violet curtains with fine vertical streaks
      { float ax=atan(d.x,d.z); float wv=sin(ax*5.+fbm(vec2(ax*2.,time*.04))*5.+time*.15); float band=exp(-pow((h-.3-.07*wv)*7.,2.))*smoothstep(.05,.2,h);
        float st=.5+.5*vn(vec2(ax*60.,h*4.-time*.6)); vec3 ac=mix(vec3(.15,1.,.65),vec3(.75,.3,1.),smoothstep(.2,.45,h+.05*wv)); c+=ac*band*st*aur*(1.-cloud*.85)*.9; }
      // a ringed planet low over the north-west (the Glimmerhollow side)
      { vec3 P=normalize(planetDir); vec3 T=normalize(cross(P,vec3(0.,1.,0.))), B=cross(T,P); float sz=.075; vec2 q=vec2(dot(d,T),dot(d,B))/sz; float fr=dot(d,P);
        if(fr>.9){ float r=length(q); float ca=cos(.42), sa=sin(.42); vec2 rq=vec2(q.x*ca-q.y*sa,(q.x*sa+q.y*ca)*3.4); float rl=length(rq);
          float ring=smoothstep(1.32,1.4,rl)*(1.-smoothstep(1.9,2.05,rl))*(.55+.45*sin(rl*40.)); bool behind=rq.y>0.&&r<1.;
          if(r<1.){ vec3 n=vec3(q,sqrt(1.-r*r)); float li=clamp(dot(n,normalize(vec3(.55,.35,.75))),0.,1.); float bands=.5+.5*sin(q.y*9.+fbm(q*2.5+3.)*3.);
            vec3 pc=mix(vec3(.32,.14,.42),vec3(1.,.62,.78),bands*.7)*(.12+li*1.1); c=mix(c,pc,1.-cloud*.75); }
          else c+=vec3(.9,.55,1.)*exp(-(r-1.)*6.)*.18*(1.-cloud*.6);
          if(!behind) c=mix(c,vec3(.95,.75,.9)*.9,ring*.75*(1.-cloud*.7)); } }
      c=mix(c,hor*.55,smoothstep(0.,-.25,h));
      gl_FragColor=vec4(c,1.); }`}));
sky.renderOrder=-10; sky.frustumCulled=false; scene.add(sky);
// ---------- water : glowing dark-fantasy sea
const WATERU={time:{value:0},deep:{value:new THREE.Color(0x04122a)},mid:{value:new THREE.Color(0x0d3a7a)},glow:{value:new THREE.Color(0x3ab8ff)},skyC:{value:new THREE.Color(0x6a3a9a)},fogC:{value:new THREE.Color()},fogD:{value:.0085},glowAmt:{value:1.4}};
const water=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000,1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:WATERU,transparent:false,
  vertexShader:`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`uniform float time,fogD,glowAmt; uniform vec3 deep,mid,glow,skyC,fogC; varying vec3 vW; ${NOISE_GLSL}
    void main(){ vec2 p=vW.xz;
      float n1=fbm(p*.03+vec2(time*.018,time*.011));
      float n2=fbm(p*.085-vec2(time*.03,-time*.022)+n1*2.2);
      float lines=pow(1.-abs(sin((n2*6.+n1*3.)*3.1416)),9.);
      float fine=pow(1.-abs(sin((fbm(p*.25+time*.05)*9.)*3.1416)),14.);
      vec3 c=mix(deep,mid,smoothstep(.25,.85,n1));
      c+=glow*(lines*glowAmt+fine*.5);
      vec3 V=normalize(cameraPosition-vW); float fr=pow(1.-clamp(V.y,0.,1.),5.);
      c=mix(c,skyC,fr*.65);
      float dist=length(cameraPosition-vW); float f=1.-exp(-fogD*fogD*dist*dist); c=mix(c,fogC,clamp(f,0.,1.));
      gl_FragColor=vec4(c,1.); }`}));
water.position.y=0; water.renderOrder=-5; scene.add(water);
// ---------- far mountains : the Peak (doc north) and the chain round the valley, past the edge of the grid. Flat silhouettes that the fog
// does not swallow (they are landmarks you see from town) ; each frame they take a dark shade of the fog colour
const FARMTN=(()=>{ const geos=[], top=new THREE.Color(1,1,1), base=new THREE.Color(.62,.6,.7);
  const cone=(x,z,r,h,seg=9)=>{ const g=new THREE.ConeGeometry(r,h,seg,6,true); jitter(g,r*.12); g.translate(x,h/2-30,z); const p=g.attributes.position, cl=new Float32Array(p.count*3), cc=new THREE.Color();
    for(let i=0;i<p.count;i++){ cc.copy(base).lerp(top,clamp((p.getY(i)+30)/h,0,1)); cl[i*3]=cc.r; cl[i*3+1]=cc.g; cl[i*3+2]=cc.b; } g.setAttribute('color',new THREE.BufferAttribute(cl,3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); geos.push(g.index?g.toNonIndexed():g); };
  cone(PEAK.x-140,PEAK.z,220,470,11); cone(PEAK.x-60,PEAK.z+150,150,260); cone(PEAK.x-80,PEAK.z-170,160,300);
  for(let z=-760;z<=300;z+=105){ if(Math.abs(z-PEAK.z)<190) continue; cone(-790+Math.sin(z)*30,z,150,170+((z*7919)%90+90)%90); }
  for(const [x,z,r,h] of [[-560,-560,150,210],[-420,-680,140,170],[-300,-930,150,130],[-100,-960,170,110],[120,-950,160,120],[330,-900,150,130],[470,-720,140,90]]) cone(x,z,r,h);
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false}); const m=new THREE.Mesh(mergeGeometries(geos),mat); m.frustumCulled=false; m.renderOrder=-8;
  m.onBeforeRender=()=>{ mat.color.copy(scene.fog.color).multiplyScalar(.6); }; scene.add(m); return m; })();
// ---------- grass : instanced crossed blades with wind
const GRASS_U={value:0};
(()=>{ const tex=canvasTex(64,64,(g,W,H)=>{ g.clearRect(0,0,W,H); for(let i=0;i<20;i++){ const x=4+Math.random()*(W-8), h=H*(.45+Math.random()*.55), b=x+(Math.random()-.5)*14; const gr=g.createLinearGradient(0,H,0,H-h); gr.addColorStop(0,'#1a2610'); gr.addColorStop(1,pick(['#5a7a30','#4a6a28','#6a8a3a','#3a5a26'])); g.fillStyle=gr; g.beginPath(); g.moveTo(x-1.6,H); g.quadraticCurveTo(x,H-h*.5,b,H-h); g.lineTo(x+1.6,H); g.fill(); } });
  const q1=new THREE.PlaneGeometry(1.1,.8); q1.translate(0,.4,0); const q2=q1.clone(); q2.rotateY(Math.PI/2); const geo=mergeGeometries([q1,q2]);
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:.45,side:THREE.DoubleSide});
  mat.onBeforeCompile=s=>{ s.uniforms.uT=GRASS_U; s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.27; transformed.x+=sin(uT*1.9+ph)*.12*position.y; transformed.z+=cos(uT*1.4+ph)*.06*position.y;'); };
  const N=11000, im=new THREE.InstancedMesh(geo,mat,N); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let t=0;t<N*4&&k<N;t++){ const x=RS(-175,175), z=RS(-200,112); const h=hAt(x,z); if(h<2.5) continue; const rn=roadNear(x,z); if(rn.r&&rn.d<rn.r.w/2+1) continue; if(slopeAt(x,z)>.6) continue;
    if(padsAt(x,z).some(p=>inPad(p,x,z,p.margin))) continue; if(z>64&&z<112&&Math.abs(x)<75&&rnd()<.65) continue; if(hollowK(x,z)>.25||glimK(x,z)>.3) continue;
    e.set(0,rnd()*6,0); q.setFromEuler(e); const s=RS(.7,1.5); m4.compose(V3(x,h-.05,z),q,V3(s,s*RS(.7,1.3),s)); im.setMatrixAt(k,m4); c.setHSL(RS(.2,.3),RS(.25,.45),RS(.32,.5)); if(x>85) c.setHSL(RS(.08,.14),.25,.38); im.setColorAt(k,c); k++; }
  im.count=k; im.receiveShadow=true; im.castShadow=false; scene.add(im); })();

// ============================================================================
// Step 8 : The Peak (7.10) and Summit Road. The highest mountain, climbed only from the back of the Whitepeaks : a ledge road along two mountains
// (one hangs over it), a gorge full of cloud and its isles, then the Peak : the Foot (a plateau, its goats, its falling rocks), the Cliffs (stone eagles,
// the wind), the Glaciers (ice wraiths in the white fog, cold 60), the Summit (black rock above the clouds, a violet sky with stars, cold 90, the stone
// ring, its four wardens and the Peak Elder asleep in it). One shelter and one cave on each tier. The shape itself is 20_world8.js's peakH (01e's numbers)
// ============================================================================
const PKV=()=>BAL.world8.peak||{};
const PK8={fires:[],bridges:[],runes:[],slides:[],gust:{t:6,warn:0,dir:null},soupT:0,wardens:[],elder:null,kills:[],rope:null,lastU:0,cave:null};
const pkA=u=>PK.a0+u*PK.turns*6.2832;
function pkAt(u,off=0){ const th=pkA(u), r=lerp(PK.ramp_r0,PK.ramp_r1,u)+off; return {x:PEAK.x+Math.cos(th)*r,z:PEAK.z+Math.sin(th)*r,y:pkRampH(u),ry:-th,th}; }
const pkIn=P=>Math.atan2(-Math.cos(P.th),-Math.sin(P.th));   // a shelter on a landing : its door looks back at the road
const pkDP=p=>Math.hypot(p.x-PEAK.x,p.z-PEAK.z);
const inSR=p=>p.x>-1012&&p.x<-750&&p.z>-262&&p.z<-140&&pkDP(p)>PK.r_foot+2;
const inPeak=p=>pkDP(p)<PK.r_foot+3&&(p.y??hAt(p.x,p.z))>PK.h_edge-6;
function pkTier(p){ const y=p.y??hAt(p.x,p.z); return y>365?3:y>260?2:y>PK.h_foot+2?1:0; }
function pkSnowK(p){ return inSR(p)||(inPeak(p)&&pkTier(p)>=2)?1:0; }                // 26's tick : the snow falls, the cold counts
function pkCold(p){ const V=PKV(); if(inSR(p)) return PK8.soupT>0?0:(V.cold_road||40); if(!inPeak(p)) return null; if(PK8.soupT>0) return 0; const t=pkTier(p); return t===3?(V.cold_summit||90):t===2?(V.cold_glacier||60):0; }
const pkDiff=(tier,k=RS(0,1))=>{ const T=(PKV().tiers||[[85,87],[88,90],[91,93],[94,96]])[tier]; return lerp(T[0],T[1],k); };

// ---------- the names, the light
ZONES8.unshift({name:'THE STONE RING',test:p=>inPeak(p)&&pkDP(p)<PK.top_r+1},{name:'THE SUMMIT',test:p=>inPeak(p)&&pkTier(p)===3},{name:'THE GLACIERS',test:p=>inPeak(p)&&pkTier(p)===2},
  {name:'THE CLIFFS',test:p=>inPeak(p)&&pkTier(p)===1},{name:'THE FOOT OF THE PEAK',test:p=>inPeak(p)},{name:'THE CLOUD ISLES',test:p=>inSR(p)&&p.x>SR_GORGE.x0-4},{name:'SUMMIT ROAD',test:p=>inSR(p)});
BIOME_ATMO.push({id:'sroad',box:{x0:-1010,x1:-752,z0:-258,z1:-144},e:14,fog:[0xc4ccd4,0x1a2030],dens:[.0062,.009],sky:0xb8c4d0,mist:0xe8ecf0,hemi:1.08,moon:.85});
Object.assign(VDOT,{madgoat:'#d8d0c0',stoneeagle:'#7a7468',icewraith:'#a8d8f0',summitwarden:'#8a5cff',peakelder:'#e8e8f0'});
for(const [k,F] of Object.entries({goatwool:{n:'Goat Wool',c:0xb8b0a0,r:0,say:'Old Tamsin\'s goats. It counts as Grey Wool.'},stonequill:{n:'Stone Quill',c:0x7a7468,r:1,mineral:true,say:'A stone eagle\'s feather, sharp as a flint.'},
  runestone:{n:'Rune Stone',c:0x3a2a5a,r:2,mineral:true,say:'A summit warden\'s heart. Master Quill needs four for the Highcairn Refuge.'},oldrope:{n:'Old Rope',c:0x8a7a5a,r:1,mineral:true,say:'A dead climber\'s rope, stiff with frost.'},
  elderwool:{n:'Elder Wool',c:0xe8e8f0,r:4,say:'Silver wool from a beast older than the kingdom. It snows inside it.'},elderhorn:{n:'Elder Horn',c:0xd8d0b8,r:4,mineral:true,say:'For the Elder\'s Axe.'}})) FABRICS[k]=FABRICS[k]||F;
const PKM={rock:MC(0x6a6a70),dark:MC(0x2a2a32),cliff:MC(0x5a5048),snow:MC(0xe8eef4),wood:MC(0x5a4632),rope:MC(0x8a7a5a),plank:MC(0x7a6248),cloud:new THREE.MeshLambertMaterial({color:0xf2f4f8,transparent:true,opacity:.93,depthWrite:false,fog:true}),
  quartz:glowMat(0xe8b8c8,0xe8a8c0,.9),ice:glowMat(0x5aa8e0,0x3a88c8,.55,{transparent:true,opacity:.82}),rune:glowMat(0x3a2a5a,0x8a5cff,1.6),runeOff:MC(0x2a2236),beam:new THREE.MeshBasicMaterial({color:0xfff4d8,transparent:true,opacity:.16,depthWrite:false}),
  frozen:MC(0x8aa8c0),tent:MC(0x9a4a2a),stoneS:MC(0x4a4a52)};

// ---------- Summit Road : the overhang, the cloud sea, the isles' bridges, a fire half-way
{ const P=SROAD[1], Q=SROAD[2], x=(P[0]+Q[0])/2, z=(P[1]+Q[1])/2, y=(P[2]+Q[2])/2, ry=Math.atan2(Q[0]-P[0],Q[1]-P[1]), fr=new Frame(x,y,z,ry);   // a mountain hangs over the road : you walk in its shadow
  fr.box(15,4,16,PKM.rock,-1,9.5,0,0,.1,0,.06); fr.box(9,3,12,PKM.snow,-1.5,12,0,0,.1,0,.06); for(const s of [-1,1]) fr.box(2.6,9,3,PKM.rock,-5.6,4.5,s*5.4);
  for(const s of [-1,1]){ const w=fr.world(-5.6,0,s*5.4); addSolid(w.x,w.z,2.6,3,ry,y+9); } }
{ const G=SR_GORGE, m=new THREE.Mesh(new THREE.PlaneGeometry(G.x1-G.x0+40,G.z1-G.z0+30).rotateX(-Math.PI/2),PKM.cloud); m.position.set((G.x0+G.x1)/2,G.cloud,(G.z0+G.z1)/2); m.renderOrder=2; scene.add(m);   // the sea of cloud
  const pg=new THREE.IcosahedronGeometry(1,1); for(let i=0;i<46;i++){ const p=new THREE.Mesh(pg,PKM.cloud), s=RS(4,11); p.scale.set(s,s*.4,s*RS(.8,1.3)); p.position.set(RS(G.x0,G.x1),G.cloud+RS(-2,5),RS(G.z0-10,G.z1+10)); p.renderOrder=2; scene.add(p); } }
{ const C=[[SROAD[4][0],SROAD[4][1],0],...SR_ISLES.map(I=>[I[0],I[1],I[2]]),[PEAK.x-PK.r_foot+6,PEAK.z,0]], pts=[];   // rim to rim : each end on the ground it starts from
  for(let i=0;i<C.length-1;i++){ const [x0,z0,r0]=C[i], [x1,z1,r1]=C[i+1], l=Math.hypot(x1-x0,z1-z0), ux=(x1-x0)/l, uz=(z1-z0)/l, a=[x0+ux*Math.max(0,r0-3.2),z0+uz*Math.max(0,r0-3.2)], b=[x1-ux*Math.max(0,r1-3.2),z1-uz*Math.max(0,r1-3.2)];
    pts.push([a[0],a[1],hAt(a[0],a[1])],[b[0],b[1],hAt(b[0],b[1])]); }
  for(let i=0;i<pts.length-1;i+=2){ const [ax,az,ah]=pts[i], [bx,bz,bh]=pts[i+1], len=Math.hypot(bx-ax,bz-az), B={ax,az,ah,bx,bz,bh,len,ux:(bx-ax)/len,uz:(bz-az)/len,sag:.45}; PK8.bridges.push(B);
    const ry=Math.atan2(B.ux,B.uz); for(let s=1.2;s<len-1.2;s+=.7){ const t=s/len, x=ax+B.ux*s, z=az+B.uz*s, y=lerp(ah,bh,t)-B.sag*Math.sin(Math.PI*t); if(y<hAt(x,z)+.05&&s>3&&s<len-3) continue;
      new Frame(x,y,z,ry).box(1.9,.08,.36,PKM.plank,0,-.04,0,0,0,0,0,false); }
    for(const sd of [-1,1]){ const f=new Frame(ax,ah,az,ry); for(const e of [0,len]) f.cyl(.08,.1,1.3,PKM.wood,sd*1,.65+(e?bh-ah:0),e,5); f.geo(G('srRope'+i,()=>new THREE.CylinderGeometry(.03,.03,len,4).rotateX(Math.PI/2)),PKM.rope,sd*1,1.05+(bh-ah)/2,len/2,Math.atan2(-(bh-ah),len),0,0,1,1,1,false); } } }
{ const _h=hAt; hAt=function(x,z){ const g=_h(x,z); if(x<-892||x>-738||z<-252||z>-148) return g;   // the rope bridges : you walk on the planks, between them is the cloud
  for(const B of PK8.bridges){ const px=x-B.ax, pz=z-B.az, t=(px*B.ux+pz*B.uz)/B.len; if(t<0||t>1) continue; if(Math.abs(px*B.uz-pz*B.ux)>1.15) continue; return lerp(B.ah,B.bh,t)-B.sag*Math.sin(Math.PI*t); } return g; }; }   // on the planks, the planks decide (the isles' rims are steep on the 2 m grid)
const pkOnBridge=p=>{ const g=hAt(p.x,p.z); return p.x>-892&&p.x<-738&&PK8.bridges.some(B=>{ const px=p.x-B.ax, pz=p.z-B.az, t=(px*B.ux+pz*B.uz)/B.len; return t>0&&t<1&&Math.abs(px*B.uz-pz*B.ux)<1.15&&Math.abs(lerp(B.ah,B.bh,t)-B.sag*Math.sin(Math.PI*t)-g)<.05; }); };
PK8.fires.push(wpFire(SROAD[4][0]-5,SROAD[4][1]+2.6,false));   // half-way : a free fire at the road's end, before the isles
for(let i=0;i<34;i++){ const t=rnd()*(SROAD.length-1.01), k=Math.floor(t), f=t-k, A=SROAD[k], B=SROAD[k+1], s=rnd()<.5?-1:1, ux=B[0]-A[0], uz=B[1]-A[1], l=Math.hypot(ux,uz), x=lerp(A[0],B[0],f)+uz/l*s*RS(4.5,8), z=lerp(A[1],B[1],f)-ux/l*s*RS(4.5,8), y=hAt(x,z), r=RS(.6,1.6);
  new Frame(x,y,z,rnd()*6).geo(G('pkRock',()=>new THREE.DodecahedronGeometry(1,0)),PKM.rock,0,r*.4,0,0,0,0,r,r*.7,r).geo(G('pkRockS',()=>new THREE.DodecahedronGeometry(1,0)),PKM.snow,0,r*.85,0,0,0,0,r*.8,r*.25,r*.8); }
{ const R={x:SR_GORGE.x0+4,z:-200}; addInteract({pos:V3(R.x,hAt(R.x,R.z),R.z),r:2.2,when:()=>player.pos.y<SR_GORGE.cloud,label:()=>'Climb the old rope (back to the Whitepeaks\' edge)',act:()=>ugGo(SROAD[0][0]+2,SROAD[0][1],-Math.PI/2)});
  new Frame(R.x,hAt(R.x,R.z),R.z).cyl(.05,.05,70,PKM.rope,0,35,0,4); }   // fallen into the cloud : the gorge's floor, and a rope back up

// ---------- the Peak : the Foot's quartz cave (a tunnel on the plateau), the three caves of the ledge road (a roof, an outer wall), the shelters
function pkRoof(u0,u1,o){ const rs=[]; for(let u=u0;u<u1;){ const P=pkAt(u), r=lerp(PK.ramp_r0,PK.ramp_r1,u), du=3.2/(r*PK.turns*6.2832), fr=new Frame(P.x,P.y,P.z,P.ry);
    fr.box(PK.half*2+3,1.8,3.5,o.roof,0,6.6+RS(-.3,.3),0); fr.box(1.6,7,3.5,o.wall,PK.half+.8,3.2,0); const w=fr.world(PK.half+.8,0,0); addSolid(w.x,w.z,1.6,3.5,P.ry,P.y+7);
    if(o.deco) o.deco(fr,u,P); rs.push(P); u+=du; } return rs; }
PK8.caves=[
  {name:'THE WIND TUNNEL',u0:.08,u1:.15,roof:PKM.cliff,wall:PKM.cliff,deco:(fr)=>{ if(rnd()<.45) fr.geo(G('pkNest',()=>new THREE.TorusGeometry(1.1,.45,5,9).rotateX(Math.PI/2)),PKM.wood,RS(-2,2),5.3,0); }},
  {name:'THE BLUE ICE CAVE',u0:.36,u1:.44,roof:PKM.ice,wall:PKM.ice,deco:(fr)=>{ for(let i=0;i<2;i++) fr.geo(G('pkTite',()=>new THREE.ConeGeometry(.22,1.3,5).rotateX(Math.PI)),PKM.ice,RS(-2.5,2.5),5.1,RS(-1.4,1.4),0,0,0,1,1,1,false);
    if(rnd()<.3) fr.box(.5,1.7,.4,PKM.frozen,-(PK.half+.6),.9,0); }},
  {name:'THE RUNE STAIR',u0:.86,u1:.95,roof:PKM.dark,wall:PKM.dark,deco:(fr,u,P)=>{ for(const s of [-1,1]){ const m=new THREE.Mesh(G('pkRune',()=>new THREE.BoxGeometry(.12,.7,.5)),PKM.runeOff), w=fr.world(s*(PK.half+.02),1.7,0); m.position.copy(w); m.rotation.y=P.ry; scene.add(m); PK8.runes.push({m,u}); } }},
];
for(const C of PK8.caves){ C.pts=pkRoof(C.u0,C.u1,C); const M=pkAt((C.u0+C.u1)/2); lightSrc(M.x,M.y+3,M.z,C.wall===PKM.ice?0x7ac8ff:C.wall===PKM.dark?0x8a5cff:0xffd8a8,14,1); ZONES8.unshift({name:C.name,test:p=>{ const R=pkRamp(p.x,p.z); return R&&Math.abs(R.off)<PK.half+1&&R.u>C.u0&&R.u<C.u1&&inPeak(p); }}); }
{ const x0=PEAK.x-PK.r_foot+3, x1=PEAK.x-PK.ramp_r0-1, z=PEAK.z;   // the quartz cave : rosy crystals, holes in the roof where the sun comes in
  for(let x=x0;x<x1;x+=3.2){ const y=hAt(x,z), fr=new Frame(x,y,z,Math.PI/2), hole=Math.abs(x-x0-9)<1.7||Math.abs(x-x0-21)<1.7;
    if(!hole) fr.box(10,1.8,3.4,PKM.rock,0,6.6,0); else fr.geo(G('pkBeam',()=>new THREE.CylinderGeometry(1.2,1.6,7,8,1,true)),PKM.beam,0,3,0,0,0,0,1,1,1,false);
    for(const s of [-1,1]){ fr.box(1.6,7,3.4,PKM.rock,s*4.4,3.2,0); const w=fr.world(s*4.4,0,0); addSolid(w.x,w.z,1.6,3.4,Math.PI/2,y+7);
      for(let i=0;i<2;i++) fr.geo(G('pkQz',()=>new THREE.ConeGeometry(.3,1.6,5)),PKM.quartz,s*RS(3,3.6),RS(.6,4.5),RS(-1.5,1.5),RS(-.5,.5),0,s*RS(.3,.9),1,RS(.8,1.6),1,false); } }
  lightSrc((x0+x1)/2,hAt((x0+x1)/2,z)+3,z,0xffb8d0,16,1); ZONES8.unshift({name:'THE QUARTZ CAVE',test:p=>Math.abs(p.z-z)<4.5&&p.x>x0-1&&p.x<x1+1&&inPeak(p)}); }
// a shelter : four stone walls, a door on the path side, a fire in front ; f(fr,y) puts in what is inside
function pkHut(x,z,ry,w,d,f,stone=PKM.rock){ const y=hAt(x,z), fr=new Frame(x,y,z,ry);
  fr.box(w,3,.5,stone,0,1.5,-d/2); for(const s of [-1,1]){ fr.box(.5,3,d,stone,s*w/2,1.5,0); fr.box((w-1.6)/2,3,.5,stone,s*(w/4+.4),1.5,d/2); } fr.box(w+.6,.4,d+.6,PKM.wood,0,3.1,0).box(w+.2,.3,d+.2,PKM.snow,0,3.4,0);
  for(const [lx,lz,lw,ld] of [[0,-d/2,w,.5],[-w/2,0,.5,d],[w/2,0,.5,d],[-(w/4+.4),d/2,(w-1.6)/2,.5],[w/4+.4,d/2,(w-1.6)/2,.5]]){ const p=fr.world(lx,0,lz); addSolid(p.x,p.z,lw,ld,ry,y+3); }
  WP8.warm.push({x,z,r:Math.max(w,d)/2}); if(f) f(fr,y); return {fr,y}; }
{ const th=PK.a0+.55, x=PEAK.x+Math.cos(th)*97, z=PEAK.z+Math.sin(th)*97, ry=-th-Math.PI/2+Math.PI;   // the Foot : The Goatherd's Shelter, Old Tamsin and her goats' wool
  pkHut(x,z,ry,6,5,fr=>{ fr.box(1.6,.5,.8,PKM.wood,-1.8,.25,-1.6).box(.8,.8,.8,MC(0xd8d0c0),1.9,.4,-1.8); });
  const V=()=>PKV().tamsin||{}; const n=npc8('Old Tamsin',{skin:0xc8a088,hair:0xd8d4cc,hairStyle:'bun',build:'slim',top:'robe',topC:0x6a5a48,bottom:'skirt',botC:0x4a3a2a,age:2,dirt:1},x+Math.sin(ry)*.2,z+Math.cos(ry)*.2,ry+Math.PI);
  n.talk.act=()=>say('Old Tamsin',['Up from the isles, are you ? The goats went mad the day the wind changed. Mind their horns at the edges.','Soup, milk, wool. The soup keeps the cold off you for a while : you will want that higher up.']);
  const at=V3(x,hAt(x,z),z); addInteract({pos:at,r:3,label:()=>`Hot soup (Life, and the cold does nothing for 2 min) · ${V().soup.price} $`,act:()=>{ const P=V().soup; if(S.money<P.price){ msg('Not enough money.',1.4); return; } S.money-=P.price; S.hp=Math.min(heroMaxHp(),S.hp+heroMaxHp()*P.heal); PK8.soupT=P.s; renderLife(); renderMoney(); msg('Hot. The cold can wait.',1.6); }});
  addInteract({pos:at,r:3,label:()=>`Goat milk (Life) · ${V().milk.price} $`,act:()=>{ const P=V().milk; if(S.money<P.price){ msg('Not enough money.',1.4); return; } S.money-=P.price; S.hp=Math.min(heroMaxHp(),S.hp+heroMaxHp()*P.heal); renderLife(); renderMoney(); msg('Warm, a bit sour.',1.4); }});
  addInteract({pos:at,r:3,label:()=>`Goat wool (counts as Grey Wool) · ${V().wool.price} $`,act:()=>{ const P=V().wool; if(S.money<P.price){ msg('Not enough money.',1.4); return; } S.money-=P.price; bqGive('goatwool',1); renderMoney(); }});
  PK8.fires.push(wpFire(x+Math.sin(ry)*5,z+Math.cos(ry)*5,false)); PK8.shelter={x,z}; }
{ const P=pkAt(.2,PK.half+3.6); pkHut(P.x,P.z,pkIn(P),4,4,fr=>fr.box(1.2,.8,.8,PKM.wood,0,.4,-1),PKM.cliff);   // the Cliffs : Eagle Watch, its chest and the rope down
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,when:()=>!st8().pkWatchChest,label:()=>'Open the watchmen\'s chest',act:()=>{ st8().pkWatchChest=true; const m=Math.round(RS(260,420)); S.money+=m; bqGive('stonequill',2); renderMoney(); msg(`<b>+${m} $</b>, and two stone quills.`,2); }});
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,when:()=>!st8().pkRope,label:()=>'Drop the old rope down the cliff (a shortcut)',act:()=>{ st8().pkRope=true; beep(160,.5,'sawtooth',.03,0,.3); msg('The rope unrolls down the cliff. From below, you can climb it now.',2.4); }});
  const B=pkAt(.03,-(PK.half+.25)); new Frame(B.x,B.y,B.z).cyl(.05,.05,P.y-B.y,PKM.rope,0,(P.y-B.y)/2,0,4); PK8.rope=B;
  addInteract({pos:V3(B.x,B.y,B.z),r:2,when:()=>st8().pkRope,label:()=>'Climb the rope to Eagle Watch',act:()=>ugGo(P.x,P.z,P.th+Math.PI)});
  ZONES8.unshift({name:'EAGLE WATCH',test:p=>dxz(p,P)<6&&Math.abs((p.y??0)-P.y)<6}); }
{ const P=pkAt(.52,PK.half+3.6); pkHut(P.x,P.z,pkIn(P),4.6,4,(fr)=>{ fr.cone(2.2,2.6,PKM.tent,0,0,0,6); for(const s of [-1,1]) fr.box(.5,1.8,.5,PKM.frozen,s*1.4,.4,1.2,0,.9,0,0); },PKM.ice);   // the Glaciers : the Frozen Bivouac
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,label:()=>'Read the climbers\' journal',act:()=>say('A frozen journal',['Day 9. Above the clouds at last. The ring of stones is there, as the old songs said, and something sleeps in it, white as the snow.','Day 10. The wardens woke when we came near. Bram stayed behind. The king\'s men went up this road too, long ago, to see the beast that saw the Cloak sewn.','Day 11. Too cold to hold the pen. If you read this, take our furs. We will not need them.'])});
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,when:()=>!st8().pkFurs,label:()=>'Take the climbers\' furs (cold resistance)',act:()=>{ st8().pkFurs=true; msg(`The climbers' furs : <b>+${PKV().furs_cold_res||20} cold resistance</b>, for good.`,2.4); }});
  ZONES8.unshift({name:'THE FROZEN BIVOUAC',test:p=>dxz(p,P)<6&&Math.abs((p.y??0)-P.y)<6}); }
{ const P=pkAt(.975,PK.half+3.6); pkHut(P.x,P.z,pkIn(P),4,4,fr=>{ fr.box(1.4,1,1,PKM.dark,0,.5,-1.2).box(1.2,.08,.8,PKM.rune,0,1.04,-1.2); for(const s of [-1,1]) fr.box(.1,.8,.6,PKM.rune,s*1.76,1.6,0); },PKM.dark);   // the Summit : the Rune Shrine
  lightSrc(P.x,P.y+2,P.z,0x8a5cff,10,1);
  addInteract({pos:V3(P.x,P.y,P.z),r:2.4,when:()=>st8().pkShrine!==wpDay(),label:()=>'Lay your hands on the altar',act:()=>{ st8().pkShrine=wpDay(); S.hp=heroMaxHp(); renderLife(); burst(player.pos.clone().add(V3(0,1,0)),0x8a5cff,30,3,.8); beep(440,1.2,'sine',.04,0,1.5); msg('The runes burn violet. <b>Your Life is full.</b> (Once a day.)',2.4); }});
  ZONES8.unshift({name:'THE RUNE SHRINE',test:p=>dxz(p,P)<6&&Math.abs((p.y??0)-P.y)<6}); }
for(const u of [.24,.6]){ const P=pkAt(u,1.6); PK8.fires.push(wpFire(P.x,P.z,false)); }   // free fires between the tiers
// the frozen dead in the glacier walls, the Summit's stone ring, the Highcairn Refuge (not for sale yet), snow on the black rock
for(let i=0;i<7;i++){ const u=RS(.25,.56), P=pkAt(u,-(PK.half+.4)), fr=new Frame(P.x,P.y,P.z,P.ry); fr.box(1.6,2.4,1.2,PKM.ice,0,1.2,0,0,0,0,0,false).box(.45,1.7,.35,PKM.frozen,0,1,.05,0,RS(-.3,.3),0,RS(-.2,.2)); }
{ const y=PK.top_h; for(let i=0;i<12;i++){ const a=i/12*6.2832+.13, x=PEAK.x+Math.cos(a)*14, z=PEAK.z+Math.sin(a)*14, h=RS(3.4,4.8); new Frame(x,y,z,-a).box(1.3,h,.8,PKM.stoneS,0,h/2-.3,0).box(1.32,.18,.82,PKM.snow,0,h-.3,0); addSolid(x,z,1.3,.8,-a,y+h); }
  const th=-Math.PI/2, x=PEAK.x+Math.cos(th)*18.5, z=PEAK.z+Math.sin(th)*18.5; pkHut(x,z,-th+Math.PI/2,5,4,fr=>fr.box(1.4,1,.4,PKM.wood,0,1.2,2.02),PKM.dark); WP8.warm.pop();
  addInteract({pos:V3(x,y,z),r:3,label:()=>'The Highcairn Refuge (shut)',act:()=>msg('<b>The Highcairn Refuge</b> : not for sale yet. One day, four rune stones and the money to Master Quill.',2.6)}); }

// ---------- the bodies
const pkPart=(g,geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; g.add(m); return m; };
const PKB={ball:new THREE.SphereGeometry(1,10,8),box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,8),horn:new THREE.TorusGeometry(.5,.16,5,10,4.4)};
function makeGoat(){ const g=new THREE.Group(), fur=MC(0xd0c8b4), horn=MC(0x8a7a60), eye=glowMat(0xd8c020,0xd8b020,.6);
  pkPart(g,PKB.ball,fur,0,.72,0,.42,.36,.62); const h=pkPart(g,PKB.ball,fur,0,.98,.62,.2,.22,.26); g.userData.head=h;
  for(const s of [-1,1]){ const r=pkPart(g,PKB.horn,horn,s*.16,1.12,.6,.85,.85,.85); r.rotation.set(0,s*1.3,0); pkPart(g,PKB.ball,eye,s*.12,1.02,.8,.04,.03,.03); }
  g.userData.legs=[[-.2,.3],[.2,.3],[-.2,-.3],[.2,-.3]].map(([x,z])=>pkPart(g,PKB.cyl,fur,x,.28,z,.07,.56,.07)); return g; }
function makeEagle(){ const g=new THREE.Group(), st=MC(0x7a7468), dk=MC(0x2a2a2a), eye=glowMat(0xff8a20,0xff7a10,1.4);
  pkPart(g,PKB.ball,st,0,.7,0,.5,.45,.9); pkPart(g,PKB.ball,st,0,1.05,.75,.28,.28,.3); pkPart(g,PKB.box,dk,0,1,1.05,.1,.12,.25); for(const s of [-1,1]) pkPart(g,PKB.ball,eye,s*.13,1.12,.92,.04,.04,.04);
  g.userData.wings=[-1,1].map(s=>{ const w=new THREE.Group(); w.position.set(s*.4,.85,0); pkPart(w,PKB.box,st,s*1,0,0,2,.08,.9); g.add(w); return w; }); pkPart(g,PKB.box,st,0,.7,-.95,.5,.06,.5); return g; }
function makeWraith(){ const g=new THREE.Group(), m=new THREE.MeshLambertMaterial({color:0xa8d8f0,emissive:0x3a6a8a,transparent:true,opacity:.55,depthWrite:false});
  pkPart(g,PKB.cyl,m,0,1,0,.32,1.3,.26); pkPart(g,PKB.ball,m,0,1.86,0,.22,.26,.22); pkPart(g,PKB.ball,MC(0x0a1a2a),0,1.86,.14,.12,.12,.06);
  for(const s of [-1,1]) pkPart(g,PKB.cyl,m,s*.42,1.2,.1,.08,.9,.08).rotation.z=s*.25; pkPart(g,PKB.box,MC(0x3a3a3a),.5,.7,.25,.16,.22,.16); g.traverse(o=>o.castShadow=false); return g; }
function makeWarden(){ const g=new THREE.Group(), st=MC(0x1e1e24), rune=glowMat(0x3a2a5a,0x8a5cff,2);
  pkPart(g,PKB.box,st,0,3.1,0,1.9,1.9,1.1); pkPart(g,PKB.box,st,0,4.4,.05,.9,.9,.8); pkPart(g,PKB.box,rune,0,4.6,.46,.18,.22,.04); g.userData.rune=rune;
  g.userData.arms=[[-1.15,3.7],[1.15,3.7],[-1.1,2.9],[1.1,2.9]].map(([x,y])=>{ const a=new THREE.Group(); a.position.set(x,y,0); pkPart(a,PKB.box,st,0,-.9,0,.45,1.8,.45); pkPart(a,PKB.box,MC(0x3a3a40),0,-1.9,0,.2,.6,.2); g.add(a); return a; });
  for(const s of [-1,1]) pkPart(g,PKB.box,st,s*.55,1.1,0,.6,2.2,.6); return g; }
function makeElder(){ const g=new THREE.Group(), wool=MC(0xa8a8b2), horn=MC(0xb0a890), eye=glowMat(0xffffff,0xd8e0ff,.8), body=new THREE.Group(); g.add(body); g.userData.body=body;
  pkPart(body,PKB.ball,wool,0,3.4,0,3.4,3,4.6); pkPart(body,PKB.ball,wool,0,1.2,0,3.8,1.3,5.2); pkPart(body,PKB.ball,MC(0xc0c4cc),0,5.6,-.5,2.6,1,3.4);
  const h=new THREE.Group(); h.position.set(0,5.4,4.2); body.add(h); g.userData.head=h; pkPart(h,PKB.ball,wool,0,0,.4,1.3,1.4,1.7); pkPart(h,PKB.ball,MC(0x8a8a92),0,-.3,1.8,.7,.6,.7);
  for(const s of [-1,1]) pkPart(h,PKB.ball,eye,s*.62,.25,1.4,.16,.12,.08);
  g.userData.runes=[]; for(const s of [-1,1]) for(const k of [0,1]){ const r=pkPart(h,PKB.horn,horn,s*(1+k*.5),.7+k*.2,-.1,2.2-k*.6,2.2-k*.6,2.2-k*.6); r.rotation.set(k*.6,s*1.4,0); const rm=glowMat(0x3a3a3a,0x8ac8ff,0); g.userData.runes.push(rm); pkPart(r,PKB.box,rm,0,.5,0,.08,.08,.3); }
  return g; }
const animGoat=(g,s,dt,t)=>{ const L=g.userData.legs; for(let i=0;i<4;i++) L[i].rotation.x=s>.2?Math.sin(t*s*3+i*Math.PI/2)*.5:0; };
const animEagle=(g,s,dt,t,c)=>{ const fl=c.state!=='perch'; for(const [i,w] of g.userData.wings.entries()){ const sd=i?1:-1; w.rotation.z=fl?sd*Math.sin(t*(c.state==='dive'?2:7))*.55:sd*1.25; w.scale.x=fl?1:.45; } };

// ---------- the brains
function goatBrain(c,dt,t,dx,dz,d){ const B=VB('madgoat'), M=B.moves, C=M.charge;
  if(c.state==='charge'){ const s=C.speed_mps*dt, y0=hAt(c.pos.x,c.pos.z); c.pos.x+=c.cx*s; c.pos.z+=c.cz*s; c.run+=s; collide(c.pos,c.rad);
    if(!c.hit&&d<C.reach_m+.4){ c.hit=true; if(hurtPlayer(B.attacks.horns,c.pos)) wpPush(c.pos.x,c.pos.z,C.push_m); }
    if(hAt(c.pos.x,c.pos.z)<y0-2.5){ beep(520,.5,'sawtooth',.04,0,.3); msg('The goat charges right off the edge.',1.6); c.hp=0; killCreature(c); return [0,0]; }   // it charges at anything that moves, even into the void
    if(c.run>C.max_m){ c.state='recover'; c.t=1; c.cd=C.cd_s; } return [C.speed_mps,0]; }
  if(c.state==='cwind'){ vFace(c,dx,dz,dt,10); if(c.t<=0){ c.state='charge'; c.run=0; c.hit=false; c.cx=Math.sin(c.h); c.cz=Math.cos(c.h); beep(240,.3,'square',.03); } return [0,0]; }
  if(!vSees(c,M.sees_m,M.leash_m)&&!c.angry){ vWander(c,dt,5,1.2); return [1.2,0]; }
  if(dxz(player.pos,c.home)>M.leash_m){ c.angry=false; return [vHome(c,dt,M.speed_mps)>1.2?M.speed_mps:0,0]; }
  c.angry=true; if(c.cd<=0&&d<C.max_m&&!vBusy(c)){ c.state='cwind'; c.t=C.wind_s; beep(700,.25,'sawtooth',.03,0,.6); return [0,0]; }
  vFace(c,dx,dz,dt,6); if(d>5){ moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); return [M.speed_mps,0]; } return [0,0]; }
CREATURE_UPDATE.madgoat=(c,dt,t)=>mTick(c,dt,t,goatBrain,animGoat);
function eagleBrain(c,dt,t,dx,dz,d){ const B=VB('stoneeagle'), M=B.moves, D=M.dive, gy=player.pos.y;
  const fly=(x,z,y,sp)=>{ const ex=x-c.pos.x, ez=z-c.pos.z, l=Math.hypot(ex,ez); if(l>.05){ const s=Math.min(l,sp*dt); c.pos.x+=ex/l*s; c.pos.z+=ez/l*s; vFace(c,ex,ez,dt,6); } c.fy=lerp(c.fy,y,Math.min(1,dt*3)); c.yOff=c.fy-hAt(c.pos.x,c.pos.z); };
  if(c.state==='perch'){ c.fy=c.perchY; c.yOff=c.perchY-hAt(c.pos.x,c.pos.z); if(vSees(c,M.wake_m,M.leash_m)&&Math.abs(gy-c.perchY)<14){ c.state='circle'; c.cd=1.5; beep(1500,.5,'sawtooth',.03,0,1.8); } return [0,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ fly(c.home.x,c.home.z,c.perchY,8); if(dxz(c.pos,c.home)<1) c.state='perch'; return [0,0]; }
  if(c.state==='circle'){ c.ang=(c.ang||0)+dt*.8; fly(player.pos.x+Math.sin(c.ang)*M.circle_m,player.pos.z+Math.cos(c.ang)*M.circle_m,gy+M.fly_h,10); if(c.cd<=0){ c.state='dwind'; c.t=D.wind_s; c.aim={x:player.pos.x,z:player.pos.z,y:gy}; beep(1800,.6,'sawtooth',.04,0,2.4); } return [1,0]; }
  if(c.state==='dwind'){ vFace(c,dx,dz,dt,10); if(c.t<=0){ c.state='dive'; c.hit=false; } return [0,0]; }
  if(c.state==='dive'){ fly(c.aim.x,c.aim.z,c.aim.y+1.2,D.speed_mps); if(!c.hit&&d<D.reach_m&&Math.abs(gy+1.2-c.fy)<2.5){ c.hit=true; if(hurtPlayer(B.attacks.talons,c.pos)&&rnd()<M.grab_chance){ wpPush(c.pos.x,c.pos.z,M.throw_m); addEffect('stun',{s:.6}); setTimeout(()=>{ if(!player.dead) hurtPlayer(B.attacks.drop,c.pos); },900); msg('The eagle lifts you and lets go.',1.4); } }
    if(dxz(c.pos,c.aim)<1){ c.state='circle'; c.cd=D.cd_s+rnd(); } return [2,0]; }
  c.state='circle'; return [0,0]; }
CREATURE_UPDATE.stoneeagle=(c,dt,t)=>mTick(c,dt,t,eagleBrain,(g,s,dt,t,x,c)=>animEagle(g,s,dt,t,c));
function wraithBrain(c,dt,t,dx,dz,d){ const B=VB('icewraith'), M=B.moves, T=M.touch, S2=M.scream; c.yOff=.2+Math.sin(t*2+c.home.x)*.08; c.scd=(c.scd??4)-dt;
  if(Math.random()<dt*2&&dxz(c.pos,player.pos)<40) SMOKEP.spawn(c.pos.x,c.pos.y+.2,c.pos.z,RS(-.3,.3),RS(.2,.6),RS(-.3,.3),.8,.4,new THREE.Color(0xe8f4ff),1,0,0,.97);
  if(!vSees(c,M.sees_m,M.leash_m)&&!c.angry){ vWander(c,dt,4,1); return [1,0]; }
  if(dxz(player.pos,c.home)>M.leash_m){ c.angry=false; vHome(c,dt,M.speed_mps); return [M.speed_mps,0]; }
  c.angry=true; if(c.state==='swind'){ vFace(c,dx,dz,dt,6); if(c.t<=0){ c.state='recover'; c.t=.4; if(d<14){ WP8.coldPlus=Math.max(WP8.coldPlus||0,S2.cold_plus); WP8.coldPlusT=S2.s; msg('The wraith screams : <b>the cold bites harder</b>.',1.6); } } return [0,0]; }
  if(c.scd<=0&&d<12&&!vBusy(c)&&c.state!=='recover'){ c.scd=S2.cd_s; c.state='swind'; c.t=S2.wind_s; beep(900,.9,'sawtooth',.04,0,.5); return [0,0]; }
  return [bMelee(c,dt,{speed:M.speed_mps,reach:T.reach_m,wind:T.wind_s,strike:.2,dmg:B.attacks.touch,cd:T.cd_s,rec:.4,turn:7,onHit:()=>addEffect('freeze',{s:T.freeze_s})},dx,dz,d),0]; }
CREATURE_UPDATE.icewraith=(c,dt,t)=>mTick(c,dt,t,wraithBrain,null);
function wardenBrain(c,dt,t,dx,dz,d){ const B=VB('summitwarden'), M=B.moves, F=M.fists, SL=M.slam, RY=M.ray, A=B.attacks; c.scd=(c.scd??3)-dt; c.rcd=(c.rcd??2)-dt;
  const arms=c.g.userData.arms;
  if(c.state==='sleep'){ c.yOff=-1.1; c.g.userData.rune.emissiveIntensity=.2; if(vSees(c,M.wake_m,M.leash_m)&&GAME.t>(PK8.wakeT||0)){ PK8.wakeT=GAME.t+1.5; c.state='wake'; c.t=1.2; beep(90,1.2,'sawtooth',.05,0,.5); } return [0,0]; }
  if(c.state==='wake'){ c.yOff=lerp(c.yOff,0,Math.min(1,dt*3)); c.g.userData.rune.emissiveIntensity=2; if(c.t<=0){ c.state='chase'; c.angry=true; } return [0,0]; }
  if(dxz(player.pos,c.home)>M.leash_m||player.dead){ c.angry=false; if(vHome(c,dt,M.speed_mps)<1.3){ c.state='sleep'; c.hp=c.max; } return [M.speed_mps,0]; }
  if(c.state==='fwind'){ vFace(c,dx,dz,dt,6); for(const a of arms) a.rotation.x=lerp(a.rotation.x,-2.2,Math.min(1,dt*6)); if(c.t<=0){ c.state='fists'; c.n=0; c.t=0; } return [0,0]; }
  if(c.state==='fists'){ vFace(c,dx,dz,dt,4); if(c.t<=0){ const a=arms[c.n%4]; a.rotation.x=.4; const fr=(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.2; if(d<F.reach_m+.4&&fr) hurtPlayer(A.fists,c.pos); beep(120,.12,'square',.04); c.n++; c.t=F.gap_s; if(c.n>=F.count){ c.state='recover'; c.t=.8; c.cd=F.cd_s; } } return [0,0]; }
  if(c.state==='rwind'){ c.beam.visible=true; const ax=c.aim.x-c.pos.x, az=c.aim.z-c.pos.z, l=Math.hypot(ax,az)||1; vFace(c,ax,az,dt,10); c.beam.position.set(c.pos.x+ax/2,c.pos.y+4.6,c.pos.z+az/2); c.beam.rotation.set(0,Math.atan2(ax,az),0); c.beam.scale.set(1,1,l); c.beam.material.opacity=.15+.5*(1-c.t/RY.wind_s);
    if(c.t<=0){ c.beam.material.opacity=1; setTimeout(()=>{ c.beam.visible=false; },150); const px=player.pos.x-c.pos.x, pz=player.pos.z-c.pos.z, tt=clamp((px*ax+pz*az)/(l*l),0,1); if(Math.hypot(px-ax*tt,pz-az*tt)<RY.width_m) hurtPlayer(A.ray,c.pos); beep(1200,.3,'sawtooth',.05,0,.4); c.state='recover'; c.t=.6; c.rcd=RY.cd_s; } return [0,0]; }
  for(const a of arms) a.rotation.x=lerp(a.rotation.x,0,Math.min(1,dt*4));
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,6); if(c.t<=0){ c.state='recover'; c.t=.7; } return [0,0]; }
  if(c.state!=='recover'&&!vBusy(c)){
    if(c.scd<=0&&d<SL.radius_m){ c.scd=SL.cd_s; c.state='swind'; c.t=SL.wind_s; bAoe(c,c.pos.x,c.pos.z,SL.radius_m,SL.wind_s,A.slam,0,{col:0x8a5cff}); return [0,0]; }
    if(c.rcd<=0&&d>5&&d<RY.range_m){ c.state='rwind'; c.t=RY.wind_s; c.aim={x:player.pos.x+(dx/(d||1))*6,z:player.pos.z+(dz/(d||1))*6}; beep(600,.8,'sine',.04,0,2); return [0,0]; }
    if(c.cd<=0&&d<F.reach_m){ c.state='fwind'; c.t=F.wind_s; return [0,0]; } }
  if(c.state==='recover'){ if(c.t<=0) c.state='chase'; return [0,0]; }
  vFace(c,dx,dz,dt,4); if(d>F.reach_m*.8) moveCreature(c,dx,dz,M.speed_mps,dt,c.rad); return [M.speed_mps,0]; }
CREATURE_UPDATE.summitwarden=(c,dt,t)=>mTick(c,dt,t,wardenBrain,null);
function elderBrain(c,dt,t,dx,dz,d){ const B=VB('peakelder'), M=B.moves, A=B.attacks, U=c.g.userData; c.acd=(c.acd??4)-dt; c.bcd=(c.bcd??6)-dt;
  U.body.scale.y=1+Math.sin(t*.6)*.015; if(c.state==='sleep'||c.state==='awake'){ U.head.rotation.x=c.state==='sleep'?.5:0; return [0,0]; }
  const ph=Math.min(3,Math.floor((1-c.hp/c.max)*4)), sp=(M.phase_speed||[1,1,1,1])[ph]; U.runes.forEach((m,i)=>m.emissiveIntensity=i<=ph?1.8:0); c.t-=dt*(sp-1);
  if(dxz(player.pos,c.home)>30||player.dead){ c.fighting=false; c.state='awake'; bBossBar(c,false); bClearAoe(c); return [0,0]; }
  if(c.state==='bwind'){ vFace(c,dx,dz,dt,3); if(c.t<=0){ c.state='recover'; c.t=.8; if(d<M.breath.range_m&&(dx*Math.sin(c.h)+dz*Math.cos(c.h))/(d||1)>.5){ WP8.coldPlus=M.breath.cold_plus; WP8.coldPlusT=M.breath.s; msg('The breath of winter : <b>the cold +100</b>.',1.8); } beep(220,1.4,'sawtooth',.05,0,.3); } return [0,0]; }
  if(/wind$/.test(c.state)){ vFace(c,dx,dz,dt,4); if(c.t<=0){ c.state='recover'; c.t=.8; } return [0,0]; }
  if(c.state!=='recover'&&!vBusy(c)){
    if(c.acd<=0&&d<14){ const P=M.avalanche; c.acd=P.cd_s/sp; c.state='awind'; c.t=P.wind_s; SFX.growl(); for(let i=0;i<P.count;i++){ const x=player.pos.x+RS(-3,3), z=player.pos.z+RS(-3,3); bAoe(c,x,z,P.radius_m*.6,P.wind_s+i*.2,A.avalanche,0,{col:0xffffff,fx:()=>wpPush(PEAK.x,PEAK.z,P.push_m)}); } return [0,0]; }
    if(c.bcd<=0&&d<M.breath.range_m){ c.bcd=M.breath.cd_s/sp; c.state='bwind'; c.t=M.breath.wind_s; return [0,0]; } }
  const H=M.horns; return [bMelee(c,dt,{speed:M.speed_mps*sp,reach:H.reach_m,wind:H.wind_s/sp,strike:.3,dmg:A.horns,cd:H.cd_s/sp,rec:.6,turn:3,onHit:()=>wpPush(c.pos.x,c.pos.z,H.push_m)},dx,dz,d),0]; }
CREATURE_UPDATE.peakelder=(c,dt,t)=>mTick(c,dt,t,elderBrain,null);

// ---------- who lives where
function spawnPeak(){ const V=PKV(), rd=()=>lerp(...(V.road_diff||[80,85]),rnd());
  { const P={list:[],popped:false}, x=SROAD[0][0]+10, z=SROAD[0][1]-4; for(let i=0;i<4;i++){ const a=i/4*6.28, c=bSpawn('mitt','mitt',makeMitt(),x+Math.sin(a)*2.4,z+Math.cos(a)*2.4,{rad:.6,lockY:.6,tall:1,fadeC:0xe0ecf8,diff:rd()}); c.pack=P; P.list.push(c); } }   // the road : the Whitepeaks' beasts
  for(const k of [1,3]){ const [x,z]=SROAD[k], c=bSpawn('glaciertortoise','glaciertortoise',makeTortoise(1),x,z,{rad:2.2,lockY:1.2,tall:2.4,fadeC:0x8fd8e8,noFlinch:true,diff:rd(),away:60}); c.sc=1; c.state='sleep'; c.calm=true; c.onHit=(o,sw)=>{ o.angry=true; bStaggerOnCharged(o,sw); }; }
  const eagle=(x,z,y,diff)=>{ const c=bSpawn('stoneeagle','stoneeagle',makeEagle(),x,z,{rad:.8,lockY:.9,tall:1.4,fadeC:0x7a7468,noShove:true,diff}); c.state='perch'; c.perchY=y; c.fy=y; c.show=160; return c; };
  for(const i of [1,3,5,7].slice(0,V.eagles_road||4)){ const I=SR_ISLES[i]; eagle(I[0]+1,I[1]+1,I[3]+.6,rd()); }
  for(let i=0;i<(V.eagles||5);i++){ const u=.03+i*.19/((V.eagles||5)-1), P=pkAt(u,-1.4); eagle(P.x,P.z,P.y,pkDiff(1,u/.23)); }
  for(const s of scatter(V.goats||6,{x0:PEAK.x-PK.r_foot,x1:PEAK.x-PK.r_cone*.4,z0:PEAK.z-90,z1:PEAK.z+90},(x,z)=>{ const r=Math.hypot(x-PEAK.x,z-PEAK.z), a=Math.abs(((Math.atan2(z-PEAK.z,x-PEAK.x)-PK.a0+9.4248)%6.2832)-3.1416); return r>PK.r_cone+6&&r<PK.r_foot-6&&a<1.1&&dxz({x,z},PK8.shelter)>10; },12))
    bSpawn('madgoat','madgoat',makeGoat(),s.x,s.z,{rad:.5,lockY:.7,tall:1.1,fadeC:0xd0c8b4,diff:pkDiff(0)});
  for(let i=0,n=0;n<(V.wraiths||7);i++){ const u=.26+i*.075, k=1+(i%3), P=pkAt(u); for(let j=0;j<k&&n<(V.wraiths||7);j++,n++){ const Q=pkAt(u+j*.006,RS(-1.5,1.5)), c=bSpawn('icewraith','icewraith',makeWraith(),Q.x,Q.z,{rad:.45,lockY:1.3,tall:2,fadeC:0xa8d8f0,noFlinch:true,diff:pkDiff(2,(u-.24)/.33)});
    c.onHit=(o,sw)=>{ o.angry=true; if(rnd()<VB('icewraith').moves.blink_chance){ const a=player.h+Math.PI; o.pos.x=player.pos.x+Math.sin(a)*2.6; o.pos.z=player.pos.z+Math.cos(a)*2.6; burst(o.pos.clone().add(V3(0,1,0)),0xd8f0ff,16,2,.5); bClearAoe(o); o.state='recover'; o.t=.5; } else bStaggerOnCharged(o,sw); }; } }
  for(let i=0;i<(V.wardens||4);i++){ const a=i/4*6.2832+.4, x=PEAK.x+Math.cos(a)*10, z=PEAK.z+Math.sin(a)*10, c=bSpawn('summitwarden','summitwarden',makeWarden(),x,z,{rad:1.3,lockY:3,tall:5,fadeC:0x2a2a32,noFlinch:true,diff:pkDiff(3,i/3)});
    c.state='sleep'; c.h=a+Math.PI/2; c.beam=new THREE.Mesh(G('pkBeamRay',()=>new THREE.BoxGeometry(.25,.25,1).translate(0,0,0)),new THREE.MeshBasicMaterial({color:0xa87cff,transparent:true,opacity:.3,depthWrite:false})); c.beam.visible=false; scene.add(c.beam);
    c.onHit=(o,sw)=>{ o.angry=true; if(o.state==='sleep'){ o.state='wake'; o.t=.8; } bStaggerOnCharged(o,sw); };
    c.onDie=o=>{ o.beam.visible=false; PK8.kills=PK8.kills.filter(k=>k.n===st8().nightN&&k.night).concat(S.nightK>.55?[{n:st8().nightN,night:true}]:[]); if(PK8.kills.length>=4&&PK8.elder&&PK8.elder.state==='sleep') pkWakeElder(); return false; };
    PK8.wardens.push(c); }
  { const c=bSpawn('peakelder','peakelder',makeElder(),PEAK.x,PEAK.z,{rad:3.6,lockY:4,tall:9,fadeC:0xe8e8f0,noFlinch:true,noShove:true,away:90}); c.bname=VB('peakelder').name; c.boss=true; c.state='sleep'; c.calm=true; c.show=1e5; PK8.elder=c;
    c.onHit=(o,sw)=>{ if(o.state==='sleep'||o.state==='awake'){ o.state='chase'; o.angry=true; o.calm=false; o.fighting=true; bBossBar(o,true); msg('<b>The Peak Elder</b> rises. The whole mountain shakes.',2.4); } bStaggerOnCharged(o,sw); };
    c.onDie=o=>{ bBossBar(o,false); bClearAoe(o); o.fighting=false; st8().elderDay=wpDay(); PK8.elderDeadT=GAME.t; msg('<b>The Peak Elder</b> lies down in the snow. The mountain is quiet. <i>(It will make another, in a month or so.)</i>',4); return false; };
    addInteract({pos:V3(PEAK.x,PK.top_h,PEAK.z+5),r:6,when:()=>c.state==='awake'&&!c.dead,label:()=>'Speak to the Peak Elder',act:()=>say('The Peak Elder',['<i>(Its voice is the wind going down the mountain.)</i> You beat my four stones in one night. Few do.','I saw the Thousand-Hide Cloak sewn, when your kingdom was a camp of tents. One cloth from each land, sewn into one.','Bring me that, little one : a piece of nine cloths, one from every land, the town too. Then I will walk beside you. Strike me, and the mountain answers.'])}); } }
function pkWakeElder(){ const E=PK8.elder; E.state='awake'; E.g.userData.head.rotation.x=0; beep(70,2.5,'sine',.06,0,.4); msg('Under the snow in the ring, <b>something huge opens its eyes</b>.',3); }
try{ spawnPeak(); }catch(e){ console.error('[27] the Peak creatures could not spawn',e); }
{ const _hs=heroStats; heroStats=function(){ const s=_hs(); if(st8().pkFurs) s.cold_res=Math.min(BAL.caps.res_max,s.cold_res+(PKV().furs_cold_res||20)); return s; }; }

// ---------- the tick : the light of each tier, the wind, the falling rocks, the runes of the stair, the Elder's night
const PKS={sky:new THREE.Color(),fog:new THREE.Color()};
const PK_TIERS=[null,{fog:0xa8a49c,dens:.0085,sky:0x9aa8b8},{fog:0xe4eaf0,dens:.019,sky:0xe8eef4},{fog:0x2e2450,dens:.0042,sky:0x2a1e4a,top:0x140e2a,stars:1}];
function pkTick(dt,t){ const P=player.pos, V=PKV(), dp=pkDP(P), onPeak=inPeak(P), onRoad=inSR(P);
  if(PK8.soupT>0) PK8.soupT-=dt;
  if(onPeak){ const y=P.y, k=[0,smooth((y-PK.h_foot)/14)*(1-smooth((y-262)/14)),smooth((y-258)/14)*(1-smooth((y-367)/14)),smooth((y-363)/14)];   // the light changes tier by tier
    for(let i=1;i<4;i++){ const T=PK_TIERS[i], w=k[i]; if(w<=.01) continue; const n=smooth(S.nightK||0);
      scene.fog.color.lerp(PKS.fog.set(T.fog).multiplyScalar(lerp(1,i===3?.7:.35,n)),w); scene.fog.density=lerp(scene.fog.density,T.dens,w);
      PKS.sky.set(T.sky).multiplyScalar(i===3?1:lerp(1,.35,n)); SKYU.hor.value.lerp(PKS.sky,w*.8); SKYU.mid.value.lerp(PKS.sky,w*.7); SKYU.cd.value.lerp(PKS.sky,w*.5);
      if(T.top){ SKYU.top.value.lerp(PKS.sky.set(T.top),w); SKYU.stars.value=lerp(SKYU.stars.value,T.stars,w); SKYU.aur.value=lerp(SKYU.aur.value,0,w); } }
    WATERU.fogC.value.copy(scene.fog.color); WATERU.fogD.value=scene.fog.density; }
  if(!onPeak&&!onRoad&&dp>PK.r_foot+60) return;
  // the wind : on the isles and the cliffs, a gust you hear coming, that pushes you sideways (never on a bridge : the bridges swing instead)
  const G0=PK8.gust, W=V.wind||{}, windy=(onRoad&&P.x>SR_GORGE.x0)||(onPeak&&pkTier(P)===1);
  if(windy){ G0.t-=dt; if(G0.t<=0&&!G0.warn){ G0.warn=W.warn_s||.7; const R=pkRamp(P.x,P.z); G0.dir=onPeak&&R?{x:Math.cos(pkA(R.u)),z:Math.sin(pkA(R.u))}:{x:0,z:rnd()<.5?1:-1}; beep(500,.9,'sine',.025,0,1.8); if(!PK8.windHint){ PK8.windHint=true; msg('A gust is coming : <b>stay away from the edge</b>.',2.2); } }
    if(G0.warn>0){ G0.warn-=dt; if(Math.random()<dt*30) SMOKEP.spawn(P.x-G0.dir.x*6+RS(-3,3),P.y+RS(.3,2.5),P.z-G0.dir.z*6+RS(-3,3),G0.dir.x*9,0,G0.dir.z*9,.4,.25,new THREE.Color(0xffffff),1,0,0,.99);
      if(G0.warn<=0){ G0.warn=0; G0.t=RS(...(W.every_s||[6,10])); if(!pkOnBridge(P)&&!player.dead){ WP8.pushed={nx:G0.dir.x,nz:G0.dir.z,left:W.push_m||3.2}; beep(300,.5,'sawtooth',.03,0,.5); } } } }
  // the falling rocks of the Foot : a shadow on the ground 1.5 s before (10.11)
  if(onPeak&&pkTier(P)===0&&!player.dead){ const R=V.rockslide||{}; PK8.rsT=(PK8.rsT??3)-dt; if(PK8.rsT<=0){ PK8.rsT=RS(...(R.every_s||[5,9])); if(PK8.slides.some(s=>dxz(P,s)<14)){ bAoe(WP8.fx,P.x+RS(-1,1),P.z+RS(-1,1),R.r_m||2.2,R.warn_s||1.5,R.dmg||95,0,{col:0x8a7a6a}); beep(60,1.3,'sawtooth',.04,0,.5); } } }
  // the rune stair lights up as you climb it ; the ice cave drops its icicles when you run in it
  if(onPeak){ const R=pkRamp(P.x,P.z); if(R&&Math.abs(R.off)<PK.half+1){ PK8.lastU=R.u; for(const r of PK8.runes){ const on=R.u>r.u-.004; if(on!==r.on){ r.on=on; r.m.material=on?PKM.rune:PKM.runeOff; if(on) beep(660+r.u*300,.15,'sine',.012); } }
      const C=PK8.caves[1]; if(R.u>C.u0&&R.u<C.u1&&player.speed>6&&Math.random()<dt*.8){ const a=player.h, x=P.x+Math.sin(a)*2, z=P.z+Math.cos(a)*2; bAoe(WP8.fx,x,z,1.1,.7,75,0,{col:0x9ad8ff}); wpDrop(x,z,.35,5); } } }
  // the Elder : asleep by day, awake on the night its four wardens fell ; it goes back to sleep at dawn, comes back a month after it died
  const E=PK8.elder; if(E){ if(E.state==='awake'&&S.nightK<.3&&!E.fighting){ E.state='sleep'; PK8.kills=[]; }
    if(E.dead&&!E.hold&&GAME.t-(PK8.elderDeadT||0)>4) mHold(E,'gone');
    if(E.hold==='gone'&&wpDay()-(st8().elderDay||0)>=(VB('peakelder').return_days||30)){ vRevive(E,'sleep'); E.g.visible=true; E.pos.set(PEAK.x,PK.top_h,PEAK.z); } } }
for(const a of [PK.a0-.5,PK.a0+.3,PK.a0+1]){ const x=PEAK.x+Math.cos(a)*92, z=PEAK.z+Math.sin(a)*92; PK8.slides.push({x,z}); for(let i=0;i<6;i++){ const r=RS(.6,1.4), px=x+RS(-4,4), pz=z+RS(-4,4); new Frame(px,hAt(px,pz),pz,rnd()*6).geo(G('pkRock',()=>new THREE.DodecahedronGeometry(1,0)),PKM.rock,0,r*.5,0,0,0,0,r,r*.8,r); } }
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) pkTick(dt,GAME.t); return r; }; }
// test hook : ?w8pk=u puts you on the ledge road at u (0 the Foot, 1 the top)
{ const q=new URLSearchParams(location.search).get('w8pk'); if(q!=null) setTimeout(()=>{ const P=pkAt(+q); player.pos.set(P.x,P.y,P.z); player.prev.copy(player.pos); player.h=P.th+Math.PI; cam.yaw=player.h; },1700); }

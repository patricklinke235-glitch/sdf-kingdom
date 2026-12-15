// ===================== 28 LINEN HOUSES : the linen houses of step 8 (9.5). One per biome, hidden, no marker :
// Widow Harl's ruined mill in a misty hollow of the Moor, Grisk's stilt shack in the Mire's tall reeds, the Peddler's caravan in the Random Forest.
// A bin is a roulette : you pay, it turns, you win a fabric. 8 bin levels (balance.json bins8), each one harder to unlock ; each house keeps some of them.
// Every bin is set out in a row by the house, one button each (the big room inside is for later : BUGS.md E8).
const RAR_N=['Common','Uncommon','Rare','Epic','Legendary','Mythic'];
function binNeed(L){ const S8=st8(), sp=S.st.binSpins||0, R=S8.binR||[]; if(sp<L.spins) return `${sp} / ${L.spins} digs`;
  if(L.rares&&(R[2]||0)<L.rares) return `${R[2]||0} / ${L.rares} Rare fabrics from a bin`; if(L.epics&&(R[3]||0)<L.epics) return `${R[3]||0} / ${L.epics} Epic fabrics from a bin`;
  if(L.legendaries&&(R[4]||0)<L.legendaries) return `${R[4]||0} / ${L.legendaries} Legendary fabric from a bin`; if(L.boss&&(S8.bossMax||0)<L.boss) return `beat a boss of level ${L.boss} or more`; return null; }
function binDig(house,lvl){ const H=BAL.bins8.houses[house], L=BAL.bins8.levels[lvl-1], need=binNeed(L), S8=st8();
  if(need){ msg(`<b>${L.name}</b> is still shut : ${need}.`,2.2); SFX.blip(); return; }
  if((S.money||0)<L.price){ say(H.who,[`${L.price} a dig. No money, no dig.`]); return; }
  S.money-=L.price; S.st.binSpins=(S.st.binSpins||0)+1; renderMoney();
  let r=Math.random()*100, tier=0; while(tier<5&&r>=L.odds[tier]){ r-=L.odds[tier]; tier++; }
  const have=H.fabrics.filter(k=>FABRICS[k]); let k=null;
  for(let d=0;d<6&&!k;d++) for(const t of [tier-d,tier+d]){ const p=have.filter(f=>FABRICS[f].r===t); if(p.length&&!k) k=pickS(p); }   // the nearest rarity this house has
  if(!k) k='cotton'; const f=FABRICS[k]; S.mat[k]=(S.mat[k]||0)+1; (S8.binR=S8.binR||[0,0,0,0,0,0])[f.r]++;
  SFX.blip(); setTimeout(()=>{ toast(f.r,f.n,f.say||'From the bottom of the bin. Yours now.'); f.r>=2?SFX.mythic():SFX.loot(); },250);
  msg(`<i>(The ${L.name} turns... ${L.price} $.)</i>`,1.6); renderInv(); renderGoals(); }
// the bosses you beat open the big bins (6 and 8) : the highest level beaten is kept
{ const _kc=killCreature; killCreature=function(c){ const r=_kc.apply(this,arguments); try{ if(c&&c.dead&&(c.barOn||BOSS_RANKS.includes(c.rank))){ const S8=st8(), d=c.diff||(BAL.creatures[c.vk]||{}).difficulty||0; S8.bossMax=Math.max(S8.bossMax||0,d); } }catch(e){} return r; }; }
// the bins in a row : one crate per level, its name painted on, one button each
function binRow(house,x,z,ry,step=1.6){ const [a,b]=BAL.bins8.houses[house].bins, n=b-a+1, out=[];
  for(let i=0;i<n;i++){ const lvl=a+i, o=(i-(n-1)/2)*step, bx=x+Math.cos(ry)*o, bz=z-Math.sin(ry)*o, y=hAt(bx,bz), L=BAL.bins8.levels[lvl-1], fr=new Frame(bx,y,bz,ry);
    fr.box(1.1,.8,.9,lvl>=6?MC(0x2a2a30):lvl>=4?MAT.plankD:MAT.plank,0,.4,0,1); for(let j=0;j<5;j++) fr.box(.25,.12,.2,MC(pickS([0x8a5a3a,0x5a6a8a,0xa08a5a,0x6a3a4a,0x4a6a4a])),RS(-.35,.35),.84,RS(-.3,.3),0,0,RS(0,3),0);   // cloth spilling over
    if(lvl>=7) fr.box(1.14,.08,.94,glowMat(0x5a4010,0xd8b040,.8),0,.8,0,0);
    const I=addInteract({pos:V3(bx,y,bz),r:1.05,label:()=>{ const nd=binNeed(L); return nd?`${L.name} · shut (${nd})`:`Dig in the ${L.name} · ${L.price} $`; },act:()=>binDig(house,lvl)}); out.push({I,fr}); }
  return out; }

// ---------- Widow Harl (the Moor) : a tall woman in black, a shawl full of holes, a spinning wheel. A ruined mill in a hollow full of mist
const HARL={wheel:null,tick:0};
{ const M=HARL_MILL, y=hAt(M.x,M.z), fr=new Frame(M.x,y,M.z,.4);
  for(let i=0;i<12;i++){ const a=i/12*6.28, h=i%3===0?3.5:RS(5,8); fr.box(1.8,h,.7,MAT.stone||MC(0x7a7468),Math.sin(a)*3.2,h/2,Math.cos(a)*3.2,1,0,a,0); }   // the broken stone ring of the mill
  fr.box(.3,.3,7,MAT.beam,0,6.5,3.6,0,.3,0,.6); fr.box(.3,.3,5,MAT.beam,1,4,3.8,0,-.4,0,-.9); fr.box(4.4,.2,4.4,MAT.plankD,0,.1,0,1);   // two broken sails ; a plank floor
  fr.box(.9,1.6,.08,MAT.dark,0,.8,3.3,0); addSolid(M.x,M.z,7.4,7.4,.4,y+8);
  const wheel=new THREE.Group(); wheel.position.set(M.x+4.6,y+1.1,M.z+1.2); scene.add(wheel); HARL.wheel=wheel;   // her spinning wheel, outside the door
  part(G('harlW',()=>new THREE.TorusGeometry(.5,.04,6,16)),MAT.beam,0,0,0,wheel); for(let i=0;i<6;i++){ const s=part(G('harlS',()=>new THREE.BoxGeometry(.03,1,.03)),MAT.beam,0,0,0,wheel); s.rotation.z=i/6*Math.PI; }
  new Frame(M.x+4.6,y,M.z+1.2,0).box(.12,1.1,.5,MAT.beam,0,.55,0,0);
  const n=npc8('Widow Harl',{female:true,skin:0xd8c0a8,hair:0x8a8a8a,hairStyle:'long',top:'dress',topC:0x1a1a1e,ragged:true,bottom:'hose',botC:0x1a1a1e,age:2},M.x+5.4,M.z+2.2,-1.2);
  n.talk.label=()=>'Talk to Widow Harl'; n.talk.act=()=>say('Widow Harl',['<i>(The wheel creaks round and round.)</i>','Wool and leather, the Moor\'s. Dig if you have coins.','My bins are by the wall. Mind the ants.']);
  binRow('harl',M.x-1,M.z+6.4,.4); }
// ---------- Grisk (the Mire) : a thin man in oilskins, always wet, a green lantern. A stilt shack in the tall reeds ; at night, follow the green lanterns
const GRISK={lamps:[]};
{ const P=GRISK_HOUSE, y=Math.max(hAt(P.x,P.z),MIRE_WATER), fr=new Frame(P.x,y,P.z,.9), green=glowMat(0x0a3a10,0x6aff5a,2);
  for(const [sx,sz] of [[-1.8,-1.6],[1.8,-1.6],[-1.8,1.6],[1.8,1.6]]) fr.box(.2,3,.2,MAT.beam,sx,0,sz,0); fr.box(4.4,.15,4,MAT.plankG,0,1.5,0,1);
  fr.box(3.8,2.4,3.4,MAT.plankD,0,2.8,0,1,0,0,.05); for(const s of[-1,1]) fr.box(2.4,.12,4,MAT.thatch,s*1.1,4.3,0,1,0,0,-s*.5); fr.box(.24,.3,.24,green,1.4,2.4,1.9,0); addSolid(P.x,P.z,4.4,4,.9,y+4.6);
  for(let i=0;i<8;i++){ const k=i/7, x=lerp(-500,P.x,k)+Math.sin(i*1.7)*3, z=lerp(-1120,P.z,k)+Math.cos(i*1.3)*3, yy=Math.max(hAt(x,z),MIRE_WATER), f=new Frame(x,yy,z,0);   // the green lanterns through the reeds
    f.box(.08,1.8,.08,MAT.beam,0,.9,0,0); f.box(.2,.26,.2,green,0,1.9,0,0); if(i%3===0) GRISK.lamps.push(lightSrc(x,yy+1.9,z,0x6aff5a,14,1.2)); }
  const n=npc8('Grisk',{skin:0xc8b8a0,hair:0x2a2a1e,hairStyle:'short',build:'thin',top:'robe',topC:0x8a8a3a,bottom:'hose',botC:0x3a3a2a,dirt:2},P.x+2.6,P.z+2.4,-.8);
  n.talk.act=()=>say('Grisk',['Wet ? I\'m always wet. The bins are dry, mostly.','Toad skin, leech leather, reeds. That\'s what the Mire gives.']);
  binRow('grisk',P.x-1.6,P.z+4.2,.9,1.5); }
// ---------- The Peddler (the Random Forest) : a small man under a pack of linen bigger than himself. A wooden caravan, no horse. It moves every game day
const PEDDLER={g:null,spot:-1,ints:[],npc:null};
{ const g=new THREE.Group(); scene.add(g); PEDDLER.g=g; const wood=MAT.plank, red=MC(0x8a2a24);   // plain meshes : it moves
  const add=(par,w,h,d,mat,x,y,z,rx=0,ry=0,rz=0)=>{ const m=new THREE.Mesh(G('pdB'+w+'|'+h+'|'+d,()=>new THREE.BoxGeometry(w,h,d)),mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); m.castShadow=true; par.add(m); return m; };
  add(g,2.2,1.8,4.2,red,0,1.6,0); add(g,2.4,.15,4.4,wood,0,.65,0); for(const s of[-1,1]) add(g,1.4,.1,4.4,MAT.plankD,s*.62,2.75,0,0,0,-s*.45);   // the body, the curved roof
  for(const [x,z] of [[-1.15,-1.4],[1.15,-1.4],[-1.15,1.4],[1.15,1.4]]){ const w=new THREE.Mesh(G('pdWheel',()=>new THREE.CylinderGeometry(.55,.55,.12,10).rotateZ(Math.PI/2)),MAT.beam); w.position.set(x,.55,z); g.add(w); }
  for(const s of[-1,1]) add(g,.1,.1,2.4,MAT.beam,s*.5,.25,3.2,.15); add(g,.8,1.2,.06,MAT.dark,0,1.4,-2.12);   // the shafts on the ground (no horse), the door
  for(let i=0;i<9;i++) add(g,RS(.4,.8),RS(.2,.4),RS(.3,.6),MC(pickS([0x8a5a3a,0x5a6a8a,0xa08a5a,0x6a3a4a,0x4a6a4a,0xc8b890])),RS(-.8,.8),2.95+RS(0,.3),RS(-1.6,1.6),0,RS(0,3),0);   // linen piled on the roof
  const p=makeFolk({skin:0xc8a888,hair:0x5a4a3a,hairStyle:'short',top:'tunic',topC:0x6a5a3a,bottom:'hose',botC:0x3a3028,age:2}); p.scale.setScalar(.8); p.position.set(1.8,0,-2.6); p.rotation.y=.6; g.add(p);
  if(typeof compactRig==='function') compactRig(p); add(p,1.1,1.6,.9,MC(0xc8b890),0,1.9,-.55); add(p,.9,.4,.7,MC(0x8a5a3a),0,2.85,-.55);   // the pack, taller than him
  PEDDLER.npc=addInteract({pos:V3(),r:2.4,label:()=>'Talk to the Peddler',act:()=>say('The Peddler',['A bit of everything, from all around ! Each day another corner of the forest.','The bins are by the wheels. Dig, dig !'])});
  const [a,b]=BAL.bins8.houses.peddler.bins; for(let l=a;l<=b;l++){ const L=BAL.bins8.levels[l-1], lv=l, cg=new THREE.Group(); g.add(cg);
    add(cg,1,.75,.85,l>=6?MC(0x2a2a30):MAT.plankD,0,.37,0); if(l>=7) add(cg,1.04,.08,.89,glowMat(0x5a4010,0xd8b040,.8),0,.76,0);
    const off=[-2.4,(l-a-(b-a)/2)*1.5]; cg.position.set(off[0],0,off[1]);
    PEDDLER.ints.push({off,I:addInteract({pos:V3(),r:1,label:()=>{ const nd=binNeed(L); return nd?`${L.name} · shut (${nd})`:`Dig in the ${L.name} · ${L.price} $`; },act:()=>binDig('peddler',lv)})}); } }
function peddlerPlace(i){ const [x,z]=PEDDLER_SPOTS[i], y=hAt(x,z), g=PEDDLER.g; PEDDLER.spot=i; g.position.set(x,y,z); g.rotation.y=i*1.1;
  const w=(ox,oz)=>{ const c=Math.cos(g.rotation.y), s=Math.sin(g.rotation.y); return V3(x+ox*c+oz*s,0,z-ox*s+oz*c); };
  const n=w(1.8,-2.6); PEDDLER.npc.pos.set(n.x,hAt(n.x,n.z),n.z); for(const o of PEDDLER.ints){ const p=w(o.off[0],o.off[1]); o.I.pos.set(p.x,hAt(p.x,p.z),p.z); } }
function linenTick(dt,t){ const P=player.pos;
  if(HARL.wheel){ const d=dxz(P,HARL_MILL); HARL.wheel.rotation.z+=dt*2.2; if(d<45){ HARL.tick-=dt; if(HARL.tick<=0){ HARL.tick=.45; beep(320+Math.random()*40,.05,'square',.012*(1-d/45),0,.5); } }   // you hear the wheel before you see it
    if(d<60&&Math.random()<dt*5) SMOKEP.spawn(HARL_MILL.x+vRS(-14,14),hAt(HARL_MILL.x,HARL_MILL.z)+vRS(.3,1.5),HARL_MILL.z+vRS(-14,14),vRS(-.2,.2),vRS(0,.08),vRS(-.2,.2),vRS(5,8),vRS(3,6),new THREE.Color(0xc8c8d0),.3,3,1.4,.95); }   // the hollow's mist
  const day=(st8().nightN||0)%PEDDLER_SPOTS.length; if(day!==PEDDLER.spot&&(PEDDLER.spot<0||dxz(P,PEDDLER.g.position)>120)) peddlerPlace(day); }   // a new corner each game day (never under your nose)
{ const _ul=updateLights; updateLights=function(dt,focus){ const r=_ul(dt,focus); if(GAME.state==='play'&&!GAME.hold) linenTick(dt,GAME.t); return r; }; }
try{ peddlerPlace((st8().nightN||0)%PEDDLER_SPOTS.length); }catch(e){ console.error('[28] the Peddler could not set up',e); }

// ---------- (the Underground, 7.14)
// ---------- Old Dunna (9.5) : a blind old miner, a lantern helmet ; she knows a fabric by touch. An overturned mine cart behind a rockslide
{ const P=DUNNA_CART, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,.5); fr.box(2.2,1.6,3.2,MC(0x3a3634),0,.9,0,1,0,0,1.9); fr.box(3,.15,3.6,MAT.plankD,0,.1,0,1);
  for(let i=0;i<14;i++){ const a=RS(-1.2,1.2), r=RS(7,11); new Frame(P.x+Math.sin(a+.5)*r,hAt(P.x,P.z)-.3,P.z-Math.cos(a)*r*.6-6,0).geo(G('ugHeap',()=>jitter(new THREE.IcosahedronGeometry(1,1),.2)),MC(0x4a4038),0,.6,0,0,RS(0,3),0,RS(1.4,2.4),RS(1,2),RS(1.4,2.4),true); }   // the rockslide to go round
  addSolid(P.x,P.z,2.2,3.2,.5,y+2); lightSrc(P.x+1.5,y+2,P.z+1,0xffc070,18,1.2);
  const n=npc8('Old Dunna',{female:true,skin:0xc8b098,hair:0xd8d8d8,hairStyle:'long',top:'robe',topC:0x4a4038,bottom:'hose',botC:0x2a2420,age:2,dirt:2},P.x+2.4,P.z+1.6,-1);
  n.talk.act=()=>say('Old Dunna',['<i>(She touches your sleeve.)</i> Cheap twill. You need better.','My bins are by the cart. Sacks, rat leather, old-world linen from the galleries. Dig.']);
  binRow('dunna',P.x-1.2,P.z+4.6,.5,1.5); }


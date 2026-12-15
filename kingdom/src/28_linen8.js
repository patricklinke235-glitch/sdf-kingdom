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

// ---------- (the Blood Quarter, 7.7) The Carmine Chapel : Sister Carmine, a nun in a dark red robe and a black veil. A small red chapel,
// red linen, candles by the hundred on the piles. Behind the fortifications ; a tank carcass leans against its back wall
{ const P=CARMINE, y=hAt(P.x,P.z), fr=new Frame(P.x,y,P.z,1.2), RED=MC(0x6a1418), DARK=MC(0x2a0a0c), CAND=glowMat(0x3a2a10,0xffd080,2.2);
  fr.box(6,5,8,RED,0,2.5,0,1); fr.geo(G('carRoof',()=>new THREE.ConeGeometry(5.4,3.4,4).rotateY(Math.PI/4)),DARK,0,6.7,0,0,0,0,.8,1,1.1,true);
  fr.box(1.2,5,1.2,RED,0,7.5,-3.4,1); fr.box(.12,1.2,.12,MC(0xd8c8a8),0,10.6,-3.4,0); fr.box(.7,.12,.12,MC(0xd8c8a8),0,10.8,-3.4,0);   // the little bell tower and its cross
  fr.box(1.8,3,.2,DARK,0,1.5,4.05,0); fr.box(4.4,1.4,2.8,MC(0x5a5a3a),0,.8,-6,1,.5,0,0); fr.box(2.4,1,2,MC(0x6a3a22),0,1.9,-6.4,1,.5,0,0);   // the door ; the tank carcass behind
  for(let i=0;i<7;i++){ const a=RS(0,6.28), r=RS(4.6,6.4), x=Math.sin(a)*r, z=Math.cos(a)*r+2; fr.box(RS(.6,1),RS(.4,.8),RS(.5,.8),MC(pickS([0x8a0a14,0x6a1418,0x4a0a10])),x,.3,z,0,0,RS(0,3),0);   // piles of red linen, candles on top
    for(let k=0;k<5;k++) fr.box(.05,.16,.05,CAND,x+RS(-.25,.25),.75,z+RS(-.2,.2),0); }
  addSolid(P.x,P.z,6,8,1.2,y+5); lightSrc(P.x+Math.sin(1.2)*4.5,y+1.4,P.z+Math.cos(1.2)*4.5,0xffd080,22,1.3);
  const n=npc8('Sister Carmine',{female:true,skin:0xd8c0b0,hair:0x0a0808,hairStyle:'long',top:'robe',topC:0x5a0a10,bottom:'hose',botC:0x1a0808,age:2},P.x+Math.sin(1.2)*5.2,P.z+Math.cos(1.2)*5.2,1.2+Math.PI);
  n.talk.act=()=>say('Sister Carmine',['Blessed be the ones who bleed. Sit, child, the mist cannot reach you by the candles.','My bins hold Blood Silk, Blackbark, the Khemdeck\'s red leathers. The deep ones open for the worthy.']);
  binRow('carmine',P.x+Math.sin(1.2)*6.4+Math.cos(1.2)*-1.5,P.z+Math.cos(1.2)*6.4,1.2,1.5); }
// ---------- (the Whitepeaks, 7.6) Ulfen's Den : a cabin buried in the snow, only a smoking chimney shows. Down the ladder : furs in mountains,
// a red cast-iron stove in the middle, and Grandpa Ulfen, a bearded giant rolled in ten furs. Bins 4 to 7 (furs above all)
{ const P=ULFEN, g=landH(P.x,P.z,true), y=hAt(P.x,P.z), fr=new Frame(P.x,g,P.z,0), FUR=[0x8a7a64,0x6a5040,0xd8d0c0,0x4a3a2a];
  fr.box(7.4,.3,5.6,MC(0x3a2a20),0,.05,-.9,1); fr.geo(G('ulMound',()=>new THREE.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2)),MC(0xe8eef6),0,.2,-.9,0,0,0,4.2,1.1,3.4,false);   // the roof under the snow
  fr.box(.8,1.8,.8,MC(0x5a5e68),2.4,1.1,-2.4,1); WP8.smoke.push(V3(P.x+2.4,g+2.4,P.z-2.4)); fr.box(1.6,.12,1.4,MC(0x3a2a20),0,.1,2.6,0); for(let i=0;i<6;i++) fr.box(1,.06,.08,MC(0x6a5040),0,-i*.55,3.2,0);   // the chimney, the hatch, the ladder
  for(let i=0;i<9;i++) fr.box(RS(.8,1.4),RS(.3,.7),RS(.6,1),MC(pickS(FUR)),RS(-3,3),y-g+.25,RS(-3,1.5),0,0,RS(0,3),0);   // furs in mountains
  fr.box(.9,1.1,.9,MC(0x7a1810),0,y-g+.55,-.5,1); fr.box(.5,.3,.05,glowMat(0x3a0a04,0xff6a20,2.4),0,y-g+.5,-.04,0); fr.box(.16,2.6,.16,MC(0x2a2a2a),0,y-g+2.2,-.5,0); lightSrc(P.x,y+1.2,P.z,0xff7a30,22,1.3);   // the red stove
  for(const [x,z,w,d] of [[0,-3.6,7.6,.6],[0,3.6,7.6,.6],[-3.6,0,.6,7.6],[3.6,0,.6,7.6]]) addSolid(P.x+x,P.z+z,w,d,0,g+1);
  WP8.warm.push({x:P.x,z:P.z,r:3.6});
  addInteract({pos:V3(P.x,g,P.z+4.4),r:1.6,label:()=>'Climb down the ladder',act:()=>{ player.pos.set(P.x,hAt(P.x,P.z+2.4),P.z+2.4); player.h=Math.PI; cam.yaw=Math.PI; beep(220,.1,'square',.02); }});
  addInteract({pos:V3(P.x,y,P.z+2.6),r:1.3,label:()=>'Climb up the ladder',act:()=>{ player.pos.set(P.x,hAt(P.x,P.z+4.6),P.z+4.6); player.h=0; cam.yaw=0; beep(260,.1,'square',.02); }});
  const n=npc8('Grandpa Ulfen',{skin:0xd8b8a0,hair:0xc8c0b0,beard:'full',hairStyle:'long',build:'big',top:'robe',topC:0x6a5040,bottom:'hose',botC:0x3a2a20,age:2,dirt:2},P.x-1.8,P.z+.6,1.2);
  n.talk.act=()=>say('Grandpa Ulfen',['<i>(He is rolled in ten furs and still says he\'s cold.)</i> Close the hatch, young one.','Furs. Frost Fur, thick hides, mountain wool. Dig, the stove keeps you warm.']);
  binRow('ulfen',P.x+.6,P.z-2.6,0,1.4); }

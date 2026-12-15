// ===================== 01e MAP : step 4 ("La vallée de départ"). The ONE place for the valley's frame, bounds, anchors, road lines,
// the S.st defaults, the new fabric and recipe ids, and the small shared registries. Only plain data and pure helpers here :
// this file runs before 02_terrain.js, so it must not call hAt, rawH, addPad or anything built later.
//
// ---------- frame (design document 5.1 [DÉCIDÉ] : "le haut du schéma est l'est")
// world -z = doc EAST (the castle)   world +z = doc WEST (the sea)   world -x = doc NORTH (the Peak)   world +x = doc SOUTH
const FRAME={north:{x:-1,z:0},south:{x:1,z:0},east:{x:0,z:-1},west:{x:0,z:1}};
// a world direction (dx,dz) as a doc compass word : 'north', 'south-east'...
function docDir(dx,dz){ const n=-dx, e=-dz, a=Math.atan2(e,n); const W=['north','north-east','east','south-east','south','south-west','west','north-west'];
  return W[((Math.round(a/(Math.PI/4))%8)+8)%8]; }
// ---------- world bounds (metres). The terrain grid, the hero clamp, the creature net and the minimap all follow these
const WX0=-620, WX1=300, WZ0=-820, WZ1=215, CELL=2;
// ---------- the northern chain and the Peak (doc north = world -x). The ridge line is a heightfield ridge about 110 m high ;
// its walkable foot is about 48 m inside the line. The Peak's summit stands just past the west edge of the grid
const PEAK={x:-640,z:-200,h:240};
const CHAIN=[[-560,280],[-575,120],[-580,0],[-585,-130],[-640,-200],[-560,-320],[-440,-420],[-300,-500],[-318,-590]], CHAIN_H=110;   // the last point runs into Blackwood's west rim
// ---------- your cave (6.1) : at the Peak's foot, mouth 10 x 6 facing doc south (+x), cut into the cliff.
// Local frame : 'across' runs along the mouth, 'depth' goes into the rock (0 = the mouth, 12 = end of your corner, 30 = end of the first room, 35 = the rockfall)
// CAVE.y is the floor height : 02_terrain.js fills it in before any pad uses it
const CAVE={x:-540,z:-130,ry:Math.PI/2,y:0,width:14,depth:44,corner:12,room:30,rockfall:35};
function caveAt(across,depth,y=0){ const c=Math.cos(CAVE.ry), s=Math.sin(CAVE.ry); return V3(CAVE.x+across*c-depth*s,CAVE.y+y,CAVE.z-across*s-depth*c); }
function inCave(x,z,pad=0){ const dx=x-CAVE.x, dz=z-CAVE.z, c=Math.cos(CAVE.ry), s=Math.sin(CAVE.ry); const across=dx*c-dz*s, depth=-(dx*s+dz*c); return depth>-pad&&depth<CAVE.depth&&Math.abs(across)<CAVE.width/2+pad; }
const UNDERFALL={x:-531,z:-86};                 // the waterfall pool at the cliff foot, a little doc west of the cave (6.7 #9)
const CAVE_W={x:-520,z:90}, CAVE_E={x:-470,z:-330};   // the two other holes (crystal cave, giant-roots tunnel) : later steps
// ---------- Glimmerhollow (7.3) : a ring round the town. North band (world x < -95) and east band behind the castle (world z < -222),
// stopped by the Blackwood ridge. The deep basin (hollowK, HOLLOW / HEART in 02_terrain.js) is the poisonous part
function glimK(x,z){ const n=smooth((-x-95)/45), e=smooth((-z-222)/30)*(1-smooth((x-215)/20)); return Math.max(n,e)*smooth((z+506)/8); }
const HOLLOWSTEP={x:-420,z:130,r:12};           // ring of dead mushrooms, far from the paths
const SPOREWICK={x:-250,z:-470,r:10};           // east edge of the Glimmerhollow, toward Blackwood
// ---------- the exit (00.8 item 2) : the old road leaves the High Street doc east, passes south of the castle, ends at the doc south-east corner
const BARRIER={x:170,z:-505,ry:Math.atan2(35,-95)};   // Hobb Garrow's barrier ; ry lines a Frame's local z up with the road
const RIDGE_Z=-513;                             // the bank between the valley and Blackwood, open only at the barrier
// ---------- Blackwood, past the barrier (7.1). Look and names of the demo forest, moved here
const BLACKWOOD={x0:-300,x1:280,z0:-810,z1:-525};
const GLADE={x:60,z:-585,r:15};                 // Old Moss
const GCAMP={x:-180,z:-745};                    // the goblin camp, deep, across the black brook
const WOODHUT={x:125,z:-625,w:9,d:8,ry:0};      // The Woodcutter's Hut, on the brook bank (Bram Ashfell)
const THORNHOLLOW={x:245,z:-770,w:8,d:6,ry:-.4};// Thornhollow Cottage, a hidden corner across the brook
const HOUND_HOMES=[[40,-640],[150,-700],[-40,-700],[220,-600],[-130,-705]];   // the last one is nearest GCAMP : the Pack Mother's den
const IMP_HOMES=[[0,-580],[190,-660],[-90,-770]];
// ---------- Dunmere (00.8, 5.2). Pads are reserved in 02_terrain.js before the house and shack loops
const LOWMKT={x:16,z:102,w:16,d:13,ry:0};       // the Low market (reuses the old Rag Hut yard)
const HOARD={x:-36,z:88,w:16,d:12,ry:.1};       // Mother Agathe's Hoard House
const FORGE={x:31,z:80,w:10,d:8,ry:-.2};        // Dagny's Rolling Forge
const PAWN={x:-36,z:107,w:6,d:5,ry:.2};         // Lucan's Pawn
const VAULTS={x:-22,z:104,w:8,d:6,ry:0};        // the Dunmere Vaults entrance, by the quay
const SEWER={x:-6,z:92};                        // the sewer grate (6.7 #22)
const LANDOFFICE={x:-20,z:-68,w:10,d:9,ry:0};   // Master Quill's Land Office, on the High Street
const WRECK_AT={x:26,z:94};                     // the old junk car stays in the Low (Patrick, 14 Dec.)
// ---------- road lines (registered in 02_terrain.js with addRoad, before the road buckets)
const CAVEPATH_PTS=[[-4,40],[-30,44],[-60,36],[-95,28],[-125,22],[-150,18],[-250,0],[-350,-30],[-440,-70],[-505,-110],[-535,-128]];   // the safe path : the old Blackwood path, then on to the cave
const EXITROAD_PTS=[[2,-102],[30,-108],[80,-140],[88,-215],[78,-300],[105,-390],[150,-465],[BARRIER.x,BARRIER.z],[185,-560]];          // "the old road"
const BWTRAIL_PTS=[[185,-560],[150,-575],[105,-582],[GLADE.x+12,GLADE.z]];          // from the end of the old road to Old Moss's glade
const HUTSPUR_PTS=[[150,-575],[134,-600],[WOODHUT.x+2,WOODHUT.z+5]];               // the spur to the Woodcutter's Hut
const BROOK_PTS=[[-300,-650],[-150,-630],[0,-660],[120,-640],[280,-670]];           // the black brook : a 1.2 m groove, kind 'brook' (no ribbon)
// ---------- step-4 story state : ONE namespace, S.st (08_game.js copies these in)
const S_ST_DEFAULTS={scene:false,base:'cave',machine:'none',hobb:0,gateOpen:false,thornFound:false,thornhollowFound:false,bramNote:false,binSpins:0,firstFurOk:false,agatheGift:false,patterns:{ember:false},cultOpen:false};
function freshSt(){ return JSON.parse(JSON.stringify(S_ST_DEFAULTS)); }
// ---------- new fabrics and the Ember Coat (one id each)
FABRICS.oldfur={n:'Old Fur',c:0x6e5a48,r:0,say:'Stiff, smells of attic. Still warm.'};
FABRICS.ember={n:'Ember Crystal',c:0xc2471e,r:0,mineral:true,say:'Warm in the hand. It glows like a coal.'};
RECIPES.push({id:'ember',n:'Ember Coat',d:'For Hobb Garrow. Ember Crystals sewn into old fur.',need:{ember:3,oldfur:1},pat:'coat',fab:['oldfur'],r:0,gift:true,needPattern:'ember'});
function recipeOpen(r){ return !r.needPattern||!!(S.st&&S.st.patterns&&S.st.patterns[r.needPattern]); }   // (runtime only : S lives in 08_game.js)
// ---------- shared registries
const CREATURE_UPDATE={};                       // kind -> function(c,dt,t). 09_main.js fills the demo kinds ; an unknown kind does nothing
const MAPSTATE={dirty:true};                    // the minimap repaints its roads and solids when this is set
function mapDirty(){ MAPSTATE.dirty=true; }
// far culling : the valley is 5x bigger than the fog lets you see. Big static meshes registered here are hidden when their nearest
// point is past the distance where the fog covers 99 % of them (exp2 fog : 2.2 / density, so ~600 m at dusk, ~460 m at night ;
// never more than 600 m). 09_main.js runs it 4 times a second.
// Only for meshes in world coordinates that nothing else hides or shows (terrain chunks, merged static cells, tree groves)
const FAR_CULL=[], FAR_CULL_D=600, FAR_CULL_K=2.2;
function farCull(o){ if(o.isInstancedMesh) o.computeBoundingSphere(); else if(!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); FAR_CULL.push(o); return o; }
function farCullD(){ return Math.min(FAR_CULL_D,FAR_CULL_K/Math.max(1e-4,scene.fog?scene.fog.density:0)); }
// every other top-level object of the scene (people, props, gates, creatures...) is found once at the end of the load (farCullScan, 99_start.js).
// Those are hidden through layer 1, never through .visible, so the code that shows or hides them keeps its own say
const FAR_OBJ=[];
function farCullScan(){ const skip=new Set(FAR_CULL), box=new THREE.Box3(), sp=new THREE.Sphere(); for(const c of CREATURES) if(c.wrap) skip.add(c.wrap);
  for(const o of scene.children){ if(skip.has(o)||o.isLight||o.isInstancedMesh||o.frustumCulled===false||o===player.g||o.name==='terrain') continue;
    const meshes=[]; o.traverse(m=>{ if((m.isMesh||m.isLine||m.isPoints||m.isSprite)&&!skip.has(m)&&!m.isInstancedMesh&&m.frustumCulled!==false) meshes.push(m); }); if(!meshes.length) continue;
    box.setFromObject(o); if(box.isEmpty()) continue; box.getBoundingSphere(sp); if(sp.radius>150) continue;   // spread all over the world : leave it
    const near=o.position.distanceTo(sp.center)<sp.radius+5;   // a group placed where its parts are (it may move) or a container at the origin (its parts stay put)
    FAR_OBJ.push({o,meshes,fixed:!near,c:sp.center.clone(),r:(near?o.position.distanceTo(sp.center):0)+sp.radius+20,off:false}); } }
function farCullTick(cp){ const D=farCullD();
  for(const o of FAR_CULL){ const s=o.isInstancedMesh?o.boundingSphere:o.geometry.boundingSphere; o.visible=s.center.distanceTo(cp)-s.radius<D; }
  for(const f of FAR_OBJ){ const off=(f.fixed?f.c.distanceTo(cp):f.o.position.distanceTo(cp))-f.r>D; if(off!==f.off){ f.off=off; for(const m of f.meshes) m.layers.set(off?1:0); } } }

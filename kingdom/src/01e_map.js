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
const WX0=-1360, WX1=300, WZ0=-1300, WZ1=215, CELL=2;   // step 8 : grown doc north (x) and doc east (z) for the Moor, the Mire, the Random Forest, the Underground and the Blood Quarter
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
// ---------- step 8 (00.8, 7.2 to 7.14) : the rest of the island, biome by biome. Boxes in world metres (x0<x1, z0<z1).
// The land past Blackwood is closed rock (about 75 m) except these boxes ; the passes below are the only ways between them.
// 20_world8.js shapes the ground (biomeH, called by 02_terrain.js) ; the biome files (21_ to 29_) build what stands on it
const MOOR={x0:-118,x1:330,z0:-1340,z1:-834};    // The Moor (7.2) : doc east of Blackwood, by the sea doc south and doc east
const MOOR_SEA_X=246, EAST_SEA_Z=-1238;         // where the Moor slides into the sea
const MIRE={x0:-600,x1:-146,z0:-1262,z1:-838};   // The Mire (7.5) : doc north of the Moor, in the middle of the island
const RFOREST={x0:-962,x1:-618,z0:-1150,z1:-250};// The Random Forest (7.13) : doc north of the Mire, toward the Blood Quarter
const UNDERGROUND={x0:-960,x1:-660,z0:-120,z1:140}; // The Underground (7.14) : a sealed hollow past the Peak, entered by fading in (never seen from outside)
const BLOODQ={x0:-1335,x1:-992,z0:-760,z1:-210};    // The Blood Quarter (7.7) : doc north of the Random Forest, behind its fortifications
const WPEAKS={x0:-1342,x1:-1004,z0:-188,z1:140};   // The Whitepeaks (7.6) : past the col, doc west of the Blood Quarter (the map has no room doc east of it)
const PEAKB={x0:-790,x1:-490,z0:-350,z1:-50};       // The Peak (7.10) : its box, for the light and the names ; the mountain itself is round (PK below), on the old PEAK
// the Peak's shape (landH reads it at load) : the Foot, a plateau ring with a sheer cliff all round ; above it a cone too steep to climb, with a ledge road
// winding up it (1.75 turns, from doc north) to a flat top. Not carved near your cave (it is carved there) : the foot on that side is only scenery
const PK={r_foot:112,r_cone:80,h_edge:150,h_foot:166,ramp_r0:78,ramp_r1:26,ramp_h0:166,ramp_h1:452,turns:1.75,a0:Math.PI,half:3.4,top_r:22,top_h:452,land:[.2,.52,.975],land_w:7};   // land : where the road widens on its outer side for a shelter
// Summit Road (7.10) : from the back of the Whitepeaks, a ledge along two mountains (one hangs over it), then a gorge full of cloud and its floating isles
const SROAD=[[-1002,-168,64],[-972,-186,74],[-940,-204,88],[-908,-206,104],[-884,-196,116]];   // x, z, height of the road
const SR_HILLS=[[-952,-238,40,205],[-900,-152,38,196],[-1004,-230,30,150],[-930,-160,26,160]];   // x, z, r, height : the mountains beside it
const SR_GORGE={x0:-880,x1:-756,z0:-246,z1:-152,floor:40,cloud:100};
// The Ruins (7.12) : the doc north-east corner, old technology left to rot. Entered from the Random Forest (forestruins below)
const RUINS={x0:-1340,x1:-985,z0:-1290,z1:-790};
const RU_CITY={x0:-1250,x1:-1012,z0:-1128,z1:-862};    // the dead city : cracked concrete streets, ivy
const RU_FACTORY={x0:-1326,x1:-1240,z0:-962,z1:-818};   // the old factory : stopped lines, vats
const RU_FIELDS={x0:-1110,x1:-1000,z0:-1282,z1:-1150};  // the old fields : the Harvesters
const RU_CHAPEL={x:-1112,z:-936,ry:0};                  // The Static Chapel, in the dead city
const RU_SPIRE={x:-1214,z:-1182,h:42};                  // The Antenna Spire
const RU_DEPOT={x:-1238,z:-1108,ry:Math.PI/2};          // Rustgate Depot, at the city's edge, about 120 m from the portal
const RU_HANGAR={x:-1046,z:-1150};                      // Rivet's Hangar : a container on a scrap heap
const RU_PORTAL={x:-1312,z:-1244,r:4};                  // the hidden point behind the tower : the portal and the Warden Engine
// The Floating Isles (7.9) : a sealed bowl in the closed rock between Blackwood and the Mire (never seen from outside, entered only by the Ruins portal).
// Inside : a void, a sea of mauve cloud, and the isles standing out of it. FI_ISLES : x, z, r, top height (filled in by 29b_isles.js)
const FLOATB={x0:-590,x1:-350,z0:-815,z1:-600}, FI_VOID=-60, FI_CLOUD=22;
const FI_ISLES=[[-380,-634,12,40],[-400,-660,8,42],[-424,-638,8,44],[-448,-664,10,45],[-494,-642,24,48],[-432,-708,16,46],[-468,-694,8,47],[-520,-728,38,52],[-446,-772,15,50],[-486,-782,13,56],[-558,-786,9,58]];
// 0 the first isle (the portal lands here), 1-3 the bridges, 4 the forest of big isles, 5 and 8 gnome villages, 6 a crossing, 7 Capstead, 9 The Glowdig, 10 the Cloud Lighthouse
const FI_BRIDGES=[[0,1],[1,2],[2,3],[3,4],[3,6],[6,5],[6,7],[4,7],[5,8],[8,9],[9,7],[7,10]];   // the ones from 5 on drop 3 s after you cross
const SR_ISLES=[[-876,-197,6,116],[-859,-213,5,121],[-844,-196,6,124],[-828,-178,5,127],[-812,-195,6,131],[-796,-214,5,135],[-780,-200,6,140],[-766,-200,7,146]];   // x, z, r, top
// the passes : a straight cut through the rock between two places (a and b, width w each side). h0/h1 : floor heights, or null = the ground at that end
const BIOME_PASSES=[
  {id:'bwgap',a:[126,-808],b:[128,-866],w:6,h0:17,h1:null},   // the one gap in Blackwood's doc east wall : the Moor road goes through
  {id:'moormire',a:[-96,-1024],b:[-178,-1038],w:6,h0:null,h1:6.2},   // the Moor road goes down to the Mire's bank
  {id:'ironroot',a:[-586,-1192],b:[-672,-1204],w:20,h0:6.2,h1:8},   // the narrow ravine to Ironroot Hold, doc north of the Mire
  {id:'mireforest',a:[-574,-1030],b:[-664,-1040],w:7,h0:6.2,h1:null},   // a muddy track climbs from the Mire's bank into the Random Forest
  {id:'barrageA',a:[-936,-560],b:[-1016,-560],w:7,h0:null,h1:null},   // the two barrages : the only ways from the Random Forest into the Blood Quarter
  {id:'barrageB',a:[-936,-330],b:[-1016,-330],w:7,h0:null,h1:null},
  {id:'col',a:[-1150,-236],b:[-1150,-160],w:6,h0:null,h1:null},     // the col : a road that climbs between two cliffs, from the Blood Quarter into the snow
  {id:'forestruins',a:[-944,-1096],b:[-1004,-1096],w:6,h0:null,h1:null},   // from the Random Forest's doc north edge into the Ruins : bent power poles
];
// the Moor's places
const GREYFELL={x:100,z:-1068,r:6};             // Greyfell Tower : round, ruined, 18 m, black ivy, crows. The Bog Brute guards it
const QUEENHILL={x:136,z:-1118,r:22,h:15,gate:-.62};   // the Queen's big anthill : a ring of earth (radius r, h high), open on one side (angle 'gate'), her crater inside
const ANTHILLS=[[205,-1010,7],[-48,-1078,6],[62,-1192,8],[182,-1182,6],[-58,-890,6]];   // [x,z,height] the smaller anthills, worker ants round each
const BLIGHTFIELD={x:194,z:-924,w:11,d:8,ry:.35}; // Blightfield Farm, by the road : a merchant
const MILL={x:-46,z:-944,r:5,hill:5};           // Creakwind Mill, on a low butte near the old bridge
const MILLSTONE={x:-34,z:-955,r:3.2};           // the big millstone, rolled out in front of the mill : the Millgrinder's nest
const MOORBRIDGE={x:-8,z:-990};                 // the old stone bridge : the Moor road over the stream
const SHEPHERD_RING={x:-72,z:-1172,r:12};       // a ring of standing stones in the mist ; one leans : the Stone Shepherd (Scroll Master)
const MOORROAD_PTS=[[150,-575],[168,-612],[158,-662],[140,-722],[128,-778],[126,-826],[132,-872],[155,-905],[160,-945],[132,-984],[82,-1002],[30,-1000],[-8,-990],[-50,-1006],[-92,-1022],[-128,-1030],[-160,-1036],[-176,-1038]];   // out of Blackwood, doc east
const MOORSTREAM_A=[[-100,-902],[-64,-934],[-30,-966],[-11.5,-985]];            // the stream, cut in two under the bridge
const MOORSTREAM_B=[[-4.5,-995],[14,-1040],[28,-1100],[48,-1170],[88,-1228],[128,-1278]];
// the Mire (7.5) : black water at MIRE_WATER over a basin ; islands (the first 8 : the Sharters' caches ; the last : Grisk's), deep channels, the ponds
const MIRE_WATER=5.3;
const MIRE_ISLES=[[-262,-930,9],[-300,-1012,8],[-250,-1122,10],[-362,-900,8],[-388,-1052,9],[-420,-1190,8],[-478,-960,9],[-530,-1072,10],[-196,-1104,7]], SHARTER_ISLES=8;
const MIRE_CHANNELS=[[[-186,-962],[-262,-992],[-340,-978],[-420,-1004],[-500,-1012],[-566,-992]],[[-292,-1176],[-360,-1146],[-416,-1128]]];
const TOADPOND={x:-450,z:-1125,r:24}, STEWPOOL={x:-555,z:-885,r:20}, MAPMAKER_BOAT={x:-330,z:-1228,r:9};
const STILLWATER={x:-212,z:-884,r:15}, GRISK_SHACK={x:-196,z:-1104};   // the Mire's two cabins (7.5) : named anchors, step 7 builds the cabins
const IRONROOT8={x:-648,z:-1214};   // Ironroot Hold (7.5 : the black hills doc north of the Mire, before the snow) : 02_terrain.js reads it
// the Random Forest's places (7.13) : a forest to explore, no way in but the Mire track. Its two places : Crookbough Hut (step 7 builds it) and the Peddler's caravan
const MEGATREE={x:-790,z:-370,r:34,lean:[0,-1]};   // The Mega Tree, at the forest's doc west end (toward the Blood Quarter) : 120 m, it leans doc east when its knots break
const CROOKBOUGH={x:-792,z:-700};                 // Crookbough Hut : a cabin in a twisted tree, in the heart of the forest (a named anchor : step 7)
const PEDDLER_SPOTS=[[-700,-1080],[-900,-980],[-680,-820],[-930,-640],[-700,-520],[-900,-420]];   // the Peddler's caravan : a different corner each game day
const RF_GLADES=[[-760,-1010,9],[-880,-860,8],[-720,-620,10],[-870,-520,9],[-660,-420,8]];   // the small mythic touches : a glowing pond in each glade
// the Underground (7.14) : a cave under the mountains. 3 ways in from 3 holes round Glimmerhollow, each arriving near a village ; they all meet at The Great Borer
const UG_HOLES={mine:null,crystal:{x:-531,z:40,ry:Math.PI/2},roots:{x:-531,z:-226,ry:Math.PI/2}};   // the mine way starts in your cave (04e : 'The way down') ; the other two in the Peak's cliff
const UG_ARRIVE={mine:{x:-684,z:-8},crystal:{x:-800,z:112},roots:{x:-930,z:-96}};   // the rat galleries (top, Candlemoss), the crystal hall (middle, Drip End), the bottom (Grubhollow)
const CANDLEMOSS={x:-700,z:-70,lake:16}, DRIP_END={x:-760,z:118}, GRUBHOLLOW={x:-930,z:-60};   // the 3 villages : named anchors (their people come later), Candlemoss round a black lake
const UG_BORER={x:-840,z:10,r:26};                 // where the 3 paths meet : The Great Borer's hall
const UG_PITS=[[-900,60,7],[-880,-40,6],[-945,10,6]];   // the black pits : bottomless (a fall sends you back up hurt)
const DUNNA_CART={x:-736,z:128};                  // Old Dunna : an overturned mine cart at the end of an old gallery, behind a rockslide
// the Blood Quarter (7.7) : red earth, black trees, red mist. The fortification runs along BQ_WALL_X with two guarded gates (the barrages)
// the Whitepeaks (7.6) : the frozen lake and the white firs, the Frostmage Spire deep in, Coldwatch Post where the mountains start toward the Peak
const FROZEN_LAKE={x:-1175,z:-35,r:34}, WP_ICE_Y=57.4;
const SNOWDRIFT={x:-1122,z:-72}, FROSTSPIRE={x:-1292,z:78,r:9}, COLDWATCH={x:-1046,z:92}, FROSTHOLD={x:-1318,z:-92}, ULFEN={x:-1074,z:-128};
const WP_CAVES=[{id:'hearth',name:'Old Hearth Hollow',x:-1128,z:-166,ry:0,shelter:true},{id:'frostbite',name:'Frostbite Den',x:-1262,z:-146,ry:1.2,lair:'snowmaw'},
  {id:'wyrmglass',name:'Wyrmglass Cave',x:-1222,z:-4,ry:.9,shelter:true,lair:'mixed'},{id:'mitts',name:'The Mitts\' Burrow',x:-1066,z:26,ry:-1.6,lair:'mitt'}];
const BQ_WALL_X=-990, BQ_GATES=[-560,-330];
const KHEMCAMP={x:-1112,z:-600,r:40};             // the Khemdeck camp : rusted sheet and black logs, tank carcasses welded into towers ; Rusk's ring of tanks in the middle
const RUSK_RING={x:-1112,z:-600,r:15};
const CRIMSON_KEEP={x:-1296,z:-470};              // The Crimson Keep : black stone and Khemdeck metal, at the back of the quarter (a boss place, entered by a 1 s fade)
const REDMOURN={x:-1186,z:-290};                  // Redmourn House : your cabin here (6.4, bought later). The Khemdeck Warlord guards its yard
const SAP_PRESS={x:-1050,z:-440};                 // The Red Sap Press : a wooden press, vats of red sap, a sap seller
const CARMINE={x:-1046,z:-706};                   // The Carmine Chapel : Sister Carmine's linen house (9.5)
const WALKTREE={x:-1292,z:-270,r:24};             // the clearing of the tallest black tree (120 m) : The Walking Tree's ground
const BLOOD_HUTS=[[-1030,-640,.4,'butcher'],[-1075,-500,2.1,'tapper'],[-1160,-700,1.2,'smoke'],[-1020,-260,3,0],[-1140,-380,.8,0],[-1230,-560,2.6,0],
  [-1250,-700,1.7,0],[-1200,-440,.2,0],[-1300,-620,2.2,0],[-1080,-260,1.1,0],[-1250,-360,2.8,0],[-1170,-500,.6,0]];   // the 12 blood huts (on rentre direct)
// the linen houses of the Moor and the Mire (9.5) : hidden, no marker
const HARL_MILL={x:-80,z:-1160,dip:5};            // Widow Harl : a ruined mill in a misty hollow of the Moor, you hear her wheel before you see it
const GRISK_HOUSE={x:-566,z:-1168};               // Grisk : a stilt shack in the tall reeds ; at night, green lanterns lead to it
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
S_ST_DEFAULTS.step8={maps:{},queen:false,grinder:false,shepherd:false};   // step 8 : the biomes' story state (one sub-object, so the other steps' fields stay apart)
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

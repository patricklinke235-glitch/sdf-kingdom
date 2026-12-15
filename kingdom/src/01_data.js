// ===================== 01 DATA : fabrics, rarities, palettes, the town
const TOWN='Dunmere';
const RARITY=[
  {n:'Common',    c:'#b4b9c0', hex:0xb4b9c0},
  {n:'Uncommon',  c:'#4cc46a', hex:0x4cc46a},
  {n:'Rare',      c:'#3d8bff', hex:0x3d8bff},
  {n:'Epic',      c:'#a55cff', hex:0xa55cff},
  {n:'Legendary', c:'#ff9a2e', hex:0xff9a2e},
  {n:'Mythic',    c:'#5ad8ff', hex:0x5ad8ff},
];
// keys are the weave patterns drawFabric() knows
const FABRICS={
  cotton:  {n:'Linen',       c:0xcdbf9c, r:0},
  twill:   {n:'Wool',        c:0x6a5a44, r:0},
  leather: {n:'Leather',     c:0x4a3020, r:1},
  denim:   {n:'Old-world denim', c:0x34507a, r:2},
  fleece:  {n:'Fleece',      c:0x4f5d4a, r:1},
  corduroy:{n:'Corduroy',    c:0x7a5430, r:1},
  nylon:   {n:'Nylon',       c:0x2c2d33, r:2},
  flannel: {n:'Flannel',     c:0x7a2a24, r:1},
  fur:     {n:'Gloomfur',    c:0x3a2c4c, r:3, say:'Dark, warm, never worn. Sew it at your machine.'},
  hide:    {n:'Imp hide',    c:0x6a2420, r:2, say:'Red, tough, still warm. Two make a balaclava.'},
  spore:   {n:'Glowcap felt', c:0x6a3a9a, r:3, say:'Soft, purple, it glows a little. The dwarves want three.'},
  pelt:    {n:'Pack Mother pelt', c:0x1e1828, r:2, say:'Almost black, with grey streaks. Three make a cloak.'},
  silk:    {n:'Wraith silk', c:0x4ec8f0, r:5, say:'Cold as moonlight. It glows in the dark.'},
};
const fabHex=k=>'#'+FABRICS[k].c.toString(16).padStart(6,'0');
const SKINS=[0xe0b494,0xd8a882,0xc08a62,0x9a6844,0x6e4a30,0xe8c4a4,0xb07a52];
const HAIRS=[0x2a1d14,0x4a3020,0x7a5a34,0x161412,0x6a3a1e,0x8a8680,0x9a7a48,0x1e1814];
// peasants wear earth : linen, wool, dyed browns and dull reds
const TUNICS=[0x6a5a44,0x5a4a32,0x7a3a2a,0x4a5a3a,0x8a7a5a,0x3a4a5a,0x6a4a5a,0x9a8a6a,0x5a3a24];
const LEGS=[0x4a3a2a,0x3a3a34,0x5a4a3a,0x2e2a26,0x6a5a44];
const RICH=[0x5a1a2a,0x1a2a5a,0x2a4a2a,0x4a1a5a,0x6a4a10];
const NAMES=['Aldric','Cedric','Dunstan','Edda','Fenna','Gisla','Hamon','Isolde','Jory','Lys','Maud','Nell','Osric','Perrin','Rowan','Sabine','Tamsin','Ulric','Wynn','Brannoc','Hild','Mirela','Elric','Yseult'];
// SDF pieces : {kind:'piece',pat,fab:[..],r,no,name}
let PIECE_NO=0;
function newPiece(pat,fab,r,name){ PIECE_NO++; return {kind:'piece',pat,fab,r,no:PIECE_NO,name}; }
const RECIPES=[
  {id:'mantle', n:'Sacred Mantle',        d:'A gift for a creature. Creatures who wear SDF serve SDF.', need:{fur:1}, pat:'mantle', fab:['fur','cotton'], r:3, forCreature:true},
  {id:'hoodie', n:'Gloomfur Hoodie',      d:'For you. People follow what they want to wear.',           need:{fur:1,cotton:1}, pat:'hoodie', fab:['fur','cotton','cotton'], r:3},
  {id:'bala',   n:'Imp-hide Balaclava',   d:'Cut from what bit you. Wear it : a third less damage.',       need:{hide:2}, pat:'balaclava', fab:['hide','hide'], r:2},
  {id:'ghood',  n:'Glowcap Hood',         d:'Sacred. For Thane Gorrim of Ironroot Hold. Dwarves who wear SDF forge for SDF.', need:{spore:3}, pat:'hood', fab:['spore'], r:3, forCreature:true},
  {id:'bandage',n:'Bandages ×3',          d:'Linen torn into strips (design document 10.6). H : 80 Life in 2 seconds. You carry 5 at most.', need:{cotton:1}, r:0, consumable:true},
  {id:'tuque',  n:'Wraith-silk Tuque',    d:'Mythic. It glows. Hits harder, scares nobody away.',       need:{silk:1}, pat:'tuque', fab:['silk'], r:5},
];

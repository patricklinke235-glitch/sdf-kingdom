// ===================== 01 DATA : fabrics, rarities, patterns, shops, names
const RARITY=[
  {n:'Common',    c:'#b4b9c0', hex:0xb4b9c0, mult:1,   join:0 },
  {n:'Uncommon',  c:'#4cc46a', hex:0x4cc46a, mult:1.5, join:6 },
  {n:'Rare',      c:'#3d8bff', hex:0x3d8bff, mult:2.3, join:14},
  {n:'Epic',      c:'#a55cff', hex:0xa55cff, mult:3.5, join:24},
  {n:'Legendary', c:'#ff9a2e', hex:0xff9a2e, mult:6,   join:38},
  {n:'Chromatic', c:'chroma',  hex:0xff4fd8, mult:12,  join:60},
];
const rcol=r=>r===5?'linear-gradient(90deg,#ff4f4f,#ffb84f,#f7ff4f,#4fff8a,#4fc3ff,#b04fff)':RARITY[r].c;

const FABRICS={
  denim:   {n:'Denim',    c:0x3d6fb6, lvl:1},
  cotton:  {n:'Cotton',   c:0xefe6d2, lvl:1},
  flannel: {n:'Flannel',  c:0xc0392b, lvl:2},
  fleece:  {n:'Fleece',   c:0x4f9d69, lvl:2},
  corduroy:{n:'Corduroy', c:0x9a6430, lvl:3},
  nylon:   {n:'Nylon',    c:0x2c2d33, lvl:3},
  fur:     {n:'Fur',      c:0xcaa27a, lvl:4},
  leather: {n:'Leather',  c:0x5a3422, lvl:5},
  silk:    {n:'Silk',     c:0xf2a7c3, lvl:6},
};
const fabHex=k=>'#'+FABRICS[k].c.toString(16).padStart(6,'0');

const PATTERNS={
  tuque:    {n:'Tuque',     need:1, base:18, slot:'head', lvl:1, price:0 },
  balaclava:{n:'Balaclava', need:1, base:24, slot:'head', lvl:1, price:25},
  tote:     {n:'Tote bag',  need:2, base:34, slot:'bag',  lvl:2, price:40},
  shorts:   {n:'Shorts',    need:2, base:44, slot:'legs', lvl:3, price:60},
  hoodie:   {n:'Hoodie',    need:3, base:70, slot:'body', lvl:4, price:90},
};
const COMBOS=[
  [['denim','fur'],'Rough & Soft'], [['flannel','denim'],'Lumberjack'], [['nylon','fleece'],'Storm'],
  [['leather','fur'],'Outlaw'], [['silk','denim'],'Night Out'], [['corduroy','cotton'],'Vintage'], [['fleece','cotton'],'Cozy'],
];
function comboOf(fabs){ for(const [pair,name] of COMBOS) if(fabs.includes(pair[0])&&fabs.includes(pair[1])) return name; return null; }

const EQUIP={
  machine1:{n:'Old sewing machine', price:40,  lvl:1, shop:'sew',  desc:'Sew your first pieces. Place it in your basement.'},
  shelf:   {n:'Shelf',              price:80,  lvl:1, shop:'sew',  desc:'+12 spots in your home stash.'},
  scissors:{n:'Sharp scissors',     price:60,  lvl:2, shop:'sew',  desc:'Wider stitch zone: cleaner pieces.'},
  backpack:{n:'Backpack',           price:110, lvl:2, shop:'sew',  desc:'+4 spots in your bag.'},
  machine2:{n:'Pro sewing machine', price:320, lvl:3, shop:'sew',  desc:'2 stitches instead of 3. Faster, cleaner.'},
  bat:     {n:'Baseball bat',       price:45,  lvl:2, shop:'pawn', desc:'Hits twice as hard as your fists.'},
};

const BINS={
  cheap:{n:'The Big Bin',  price:3, odds:[70,22,6,1.6,.35,.05]},
  deep: {n:'The Deep Bin', price:8, odds:[44,32,16,6,1.7,.3]},
};
function oddsFor(base,lvl){ const o=base.slice(); const shift=Math.min(o[0]*.55,(lvl-1)*5); o[0]-=shift; const rest=o.slice(1).reduce((a,b)=>a+b,0); for(let i=1;i<6;i++) o[i]+=shift*o[i]/rest; return o; }
function rollRarity(odds){ const t=odds.reduce((a,b)=>a+b,0); let r=Math.random()*t; for(let i=0;i<odds.length;i++){ r-=odds[i]; if(r<=0) return i; } return 0; }
const unlockedFabrics=lvl=>Object.keys(FABRICS).filter(k=>FABRICS[k].lvl<=lvl);

const XPL=[0,0,60,170,340,580,900,1300,1800];  // XPL[level] = xp needed to reach it
const PERKS={
  ghost:  {n:'Ghost',         d:'Night crimes bring half the police.'},
  magnet: {n:'Magnetic',      d:'People near you get curious on their own.'},
  shine:  {n:'Shine',         d:'+25 % on your sale prices.'},
  pockets:{n:'Deep pockets',  d:'+4 spots in your bag.'},
  sticky: {n:'Sticky fingers',d:'On a member: thefts work more often.'},
  smooth: {n:'Smooth talker', d:'On a member: sells for more.'},
};
function perkOf(p){ if(!p||p.r<4) return null; if(p.r===5) return 'shine'; if(p.fab.includes('fur')) return 'magnet'; if(p.pat==='balaclava') return 'ghost'; if(p.pat==='tote') return 'pockets'; return p.pat==='hoodie'?'smooth':'sticky'; }

const JOBS={
  seller:   {n:'Seller',    trust:0,  d:'Sells pieces from your stash during the day.'},
  sewer:    {n:'Sewer',     trust:10, d:'Sews simple pieces with the fabric in your stash.'},
  recruiter:{n:'Recruiter', trust:20, d:'Gets people curious about SDF.'},
  thief:    {n:'Thief',     trust:30, d:'Steals fabric at night. Can get caught.'},
  driver:   {n:'Driver',    trust:40, d:'Delivers custom orders from your stash.'},
};

const FIRST=['Mia','Leo','Tina','Rico','Jade','Omar','Lola','Dex','Nina','Sal','Gigi','Marco','Kiki','Tony','Rae','Benny','Coco','Vince','Luz','Manny','Trish','Ike','Dora','Jules','Paz','Ray','Suki','Hank','Ivy','Lenny','Bea','Cruz','Fifi','Gus','Nell','Ozzie','Pia','Rocco','Skye','Teo','Uma','Wes','Yara','Zeke','Ana','Bo','Chuy','Dina'];
const SKINS=[0xe8c0a0,0xd8a882,0xb88058,0x8c5a3a,0x5e3a24,0xe0b494,0xc8946c];
const HAIRS=[0x2a1d14,0x4a3020,0xa88a50,0x161412,0x6a3a1e,0x8a8680,0x7a2e1e,0x1e1814];
const SHIRTS=[0x8a2e2a,0x2f4f6f,0x8a8a7a,0x3f5a3a,0xc8c0a8,0x5a4a6a,0xd8d4c8,0x222224,0x6b3e26,0xa85a2b,0x46546a,0xb8a888,0x1f2a38,0x6a6a6a,0x7a6a3a,0x9a7a8a];
const PANTS=[0x2e4a6e,0x23344e,0x3a5070,0x5a6a7a,0x1c1c1e,0x6e5a40,0x4a4a46,0x8a7a5a];

const PARENT_LINES=[
  n=>`DAD (upstairs): ${n}, did you call that warehouse yet? Spring is coming.`,
  n=>`MOM (upstairs): Something smells down there, ${n}. Open a window. Oh wait.`,
  n=>`DAD (upstairs): Your cousin just got promoted. Just saying.`,
  n=>`MOM (upstairs): We didn't raise you to sew hats in a basement.`,
  n=>`DAD (upstairs): Real job. Before spring. I'm not joking, ${n}.`,
  n=>`MOM (upstairs): Are those strangers in my yard wearing your hats?`,
];
const STREET_LINES={
  hi:['Yeah?','What do you want?','Hey.','Make it quick.','Oh, hi.','Sup.'],
  member:['(looks away) Not here. Call me.','(whispers) We don\'t know each other. Remember.','(tiny nod)','(pretends to check phone)'],
  refuse:['Nah.','Not for me.','Too much, man.','Maybe another day.','I\'m good.'],
  buy:['Deal.','Okay, I\'m in.','This is actually sick.','Where did you get this?','Fine. Take my money.'],
};

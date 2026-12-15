// ===================== 16 CLOTHES : step 5 of the build order (design document 11, 13, 14.1, 10.2, 10.8, 4.9, 4.10, 8.1).
// Every piece you can sew or wear, its quality, the 7 slots, the sets, the hero's stats from all that, your level and XP.
// The numbers live in data/fabrics.json, patterns.json, clothes.json, sets.json, machines.json (loaded here, so 00a_data.js stays as it is).
// The sewing bench and its mini-game : 16b_sewing.js. The inventory screen (I) : 16c_inventory.js. Weapons and Dagny : 16d_weapons.js.
const SEWD={fabrics:(await loadData('fabrics')).fabrics, patterns:await loadData('patterns'), clothes:await loadData('clothes'),
  sets:await loadData('sets'), machines:await loadData('machines'), materials:(await loadData('materials')).materials};
const PATTERNS=SEWD.patterns.patterns, CUT_SHAPES=SEWD.patterns.shapes, CLOTHES=SEWD.clothes.clothes, CGEAR=SEWD.clothes.creature_gear,
  SETS=SEWD.sets.sets, MACHINES=SEWD.machines.machines, SHEARS=SEWD.machines.shears, SEWQ=SEWD.machines.quality, MINI=SEWD.machines.minigame;
const SLOTS=['head','face','torso','hands','legs','feet','back'];
const SLOT_NAME={head:'Head',face:'Face',torso:'Torso',hands:'Hands',legs:'Legs',feet:'Feet',back:'Back'};
// ---------- the fabrics : the JSON fixes names, colours and rarities on the old FABRICS object (its ids stay, so the older files keep working)
{ const hx=h=>parseInt(String(h).slice(1),16);
  for(const [id,f] of Object.entries(SEWD.fabrics)){ const o=FABRICS[id]||(FABRICS[id]={}); o.n=f.name; o.r=f.rarity; o.c=hx(f.color); o.weave=f.weave; o.family=f.family;
    if(f.style!=null) o.style=f.style; if(f.level!=null) o.level=f.level; if(f.leather_group) o.leather=true; if(f.say) o.say=o.say||f.say; }
  for(const [id,m] of Object.entries(SEWD.materials)){ const o=FABRICS[id]||(FABRICS[id]={}); o.n=m.name; o.r=m.rarity; o.c=hx(m.color); o.weave=m.weave; o.family='material'; o.material=true; o.say=o.say||m.say; } }
// a fabric is drawn with its weave (Jute looks like linen, Imp hide like leather)
{ const _df=drawFabric; drawFabric=function(g,x0,y0,W,H,fab,col){ const f=FABRICS[fab]; if(f&&f.weave&&f.weave!==fab) return _df(g,x0,y0,W,H,f.weave,col===undefined?f.c:col); return _df(g,x0,y0,W,H,fab,col); }; }
// ---------- the catalogue : named pieces, creature gear, and style pieces (any base pattern in any town fabric, 9.2)
const STYLE_CACHE={};
function styleDef(id){ if(STYLE_CACHE[id]) return STYLE_CACHE[id]; const [,pat,fab]=id.split(':'), P=PATTERNS[pat], F=FABRICS[fab]; if(!P||!F) return null;
  const r=F.r, SP=SEWQ.style_piece;
  return STYLE_CACHE[id]={name:F.n+' '+P.name, slot:P.slot, pattern:pat, fabric:fab, style_piece:true, rarity:r,
    stats:{health:SP.health_by_rarity[r]||0, defense:SP.def_per_rank*(r+1), style:F.style||0}, recipe:{[fab]:P.fabrics}, unlock:'level', logo:'optional'}; }
function pieceDef(id){ return CLOTHES[id]||CGEAR[id]||(id&&id.startsWith('style:')?styleDef(id):null); }
function defRarity(d){ return d.rarity??(FABRICS[d.fabric]?FABRICS[d.fabric].r:0); }
// the look a piece takes on the hero (03_actors.js knows 'tuque', 'balaclava', 'hoodie' ; 16 adds the rest)
function lookOf(d){ return d.look||(PATTERNS[d.pattern]&&PATTERNS[d.pattern].look)||d.pattern; }
// ---------- a piece you own : plain data (it can be saved), never a THREE object
function makePiece(id,{q=1,logo=false,fab=null,sewn=true,starter=false,given=false}={}){ const d=pieceDef(id); if(!d) return null;
  const no=starter?0:++PIECE_NO, f=fab||[d.fabric,d.fabric];
  return {kind:'piece',uid:'pc'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),id,no,q:Math.round(q*100)/100,logo:!!logo,fab:f,r:defRarity(d),
    name:d.name,pat:lookOf(d),dye:null,sockets:[],sewn,starter,given,gear:!!CGEAR[id]}; }
const pieceNo=p=>p.no?'SDF N°'+String(p.no).padStart(3,'0'):'';
// 4.9 : value = rarity base x quality x 1.2 with the logo
function pieceValue(p){ return Math.round(SEWQ.value_base_by_rarity[p.r]*(p.q||1)*(p.logo?SEWQ.logo_value_mult:1)); }
// a piece's own stats at its quality (10.8). Penalties stay fixed unless the data says otherwise (question E5 for Patrick)
function pieceStats(p,qOver){ const d=pieceDef(p.id); if(!d) return {}; const q=qOver??(p.q||1), out={};
  for(const [k,v] of Object.entries(d.stats||{})) out[k]=(v<0&&!SEWQ.penalties_scale_with_quality)?v:v*q;
  if(p.logo&&!p.gear) out.style=(out.style||0)+SEWQ.style_piece.logo_style;
  return out; }
// ---------- level and XP (4.10) : XP to go from n to n+1 = 100 x n^1.6, level 50 at most. Sewing gives 10 x (rank + 1) x quality
S.level=S.level||1; S.xp=S.xp||0; S.seenFabrics=S.seenFabrics||{};
function xpNeed(n){ const X=SEWQ.xp_level; return Math.round(X.base*Math.pow(n,X.exp)); }
function gainXP(n){ const X=SEWQ.xp_level; if(S.level>=X.max) return; S.xp+=n; let up=false;
  while(S.level<X.max&&S.xp>=xpNeed(S.level)){ S.xp-=xpNeed(S.level); S.level++; up=true; }
  if(up){ SFX.fanfare(); msg(`<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">LEVEL ${S.level}</small><br>New patterns at your machine.`,3.2); }
  if(typeof renderLevel==='function') renderLevel(); }
function sewXP(p){ return Math.round(SEWQ.xp_sew_per_rank*(p.r+2)*(p.q||1)); }   // rank = index + 1, so (rank + 1) = index + 2
// ---------- the sets (14.1) and the specials
function setsOf(d){ return d.sets||[]; }
function heroSets(){ const n={}; for(const p of Object.values(S.worn)){ const d=pieceDef(p.id); if(!d) continue; for(const s of setsOf(d)) n[s]=(n[s]||0)+1; if(p.logo) n.sdf=(n.sdf||0)+1; }
  return Object.entries(SETS).map(([id,s])=>({id,name:s.name,color:s.color,n:n[id]||0,need:s.need,on:(n[id]||0)>=s.need,special:s.special})); }
function heroHas(sp){ const s=heroStats(); return !!(s.specials&&s.specials[sp]); }
// ---------- the hero's stats (10.2) : Life = (100 + sum of piece Life x q) x (1 + the % bonuses), the same for Defense and Attack
const STAT_KEYS=['health','defense','attack','crit','lifesteal','poison_res','cold_res','damage_reduction','damage_bonus','style','speed_pct','attack_speed_pct','health_pct','defense_pct','attack_pct','all_pct'];
heroStats=function(){ const H=BAL.hero, C=BAL.caps, w=(typeof weaponDef==='function'&&weaponDef(S.weapon))||BAL.weapons[S.weapon]||BAL.weapons.bare_fists, wq=S.weaponQ||1;
  const s={health:H.health,defense:H.defense,attack:H.attack,speed_pct:0,attack_speed_pct:0,crit:H.crit,lifesteal:H.lifesteal,poison_res:H.poison_res,cold_res:H.cold_res,
    damage_reduction:H.damage_reduction,damage_bonus:0,style:H.style,health_pct:0,defense_pct:0,attack_pct:0,all_pct:0,specials:{}};
  const add=o=>{ for(const k of STAT_KEYS) if(o[k]) s[k]+=o[k]; };
  for(const p of Object.values(S.worn)){ const d=pieceDef(p.id); if(!d) continue; add(pieceStats(p)); if(d.special) s.specials[d.special.id]=d.special; }
  s.sets=heroSets(); for(const st of s.sets) if(st.on){ const D=SETS[st.id]; add(D.bonus||{}); if(D.special) s.specials[D.special.id]=D.special; }
  s.attack+=w.attack*wq; s.weapon=w.name; if(w.special&&w.special.kind==='crit_bonus') s.crit+=w.special.crit;
  const all=s.all_pct/100;
  s.health*=1+s.health_pct/100+all; s.defense*=1+s.defense_pct/100+all; s.attack*=1+s.attack_pct/100+all;
  s.speed_pct=H.speed_pct+s.speed_pct*(1+all); s.attack_speed=w.attack_speed*(1+s.attack_speed_pct/100)*(1+all);
  if(S.fx.slow) s.speed_pct-=S.fx.slow.pct, s.attack_speed*=1-S.fx.slow.pct/100;
  if(S.fx.armor) s.defense*=1-S.fx.armor.pct*S.fx.armor.n/100;
  s.speed_pct=clamp(s.speed_pct,C.speed_min_pct,C.speed_max_pct); s.crit=Math.min(C.crit_max,s.crit); s.lifesteal=Math.min(C.lifesteal_max,s.lifesteal);
  s.damage_reduction=Math.min(C.damage_reduction_max,s.damage_reduction); s.poison_res=Math.min(C.res_max,s.poison_res); s.cold_res=Math.min(C.res_max,s.cold_res);
  s.health=Math.round(s.health); s.defense=Math.round(s.defense); s.attack=Math.round(s.attack); s.style=Math.round(s.style); return s; };
// ---------- wearing and taking off (7 slots, 13.0). What you take off goes back in the bag
function wearingSDF(){ return Object.values(S.worn).find(p=>p.sewn&&!p.starter)||null; }
function wear(p){ const d=p&&pieceDef(p.id); if(!d||d.wearable===false||p.given||!S.pieces.includes(p)){ SFX.blip(); return false; }
  S.worn[d.slot]=p; afterWear(); return true; }
function unwear(slot){ if(!S.worn[slot]) return; delete S.worn[slot]; afterWear(); }
function afterWear(){ S.wear=wearingSDF();   // the older files (pitch, the goals) ask "does he wear an SDF piece ?"
  dressHero(); const m=heroMaxHp(); if(S.hp>m) S.hp=m; renderLife(); renderStats(); renderInv(); if(typeof setPunchSpeed==='function') setPunchSpeed(heroStats().attack_speed); }
wearStats=function(p){ wear(p); };
// ---------- what he wears shows on him (13.0). The Quaternius body is repainted (top, bottom, feet) ; hats, hood and cape are meshes
const LOOK_HAT={tuque:'tuque',balaclava:'balaclava',hood:'hood'};
function dressHero(){ const g=player.g, u=g&&g.userData; if(!u||!u.hum) return; const W=S.worn, fc=p=>p.dye?parseInt(p.dye.slice(1),16):FABRICS[p.fab[0]]?FABRICS[p.fab[0]].c:0x6a5a44;
  const o={...u.o}; delete o.hoodie; const T=W.torso, L=W.legs, F=W.feet;
  if(T){ if(lookOf(pieceDef(T.id))==='hoodie'){ o.top='hoodie'; o.hoodie={fab:[T.fab[0],T.fab[1]||T.fab[0]],no:T.no}; } else { o.top='robe'; o.topC=fc(T); o.fab=FABRICS[T.fab[0]].weave||'twill'; } } else o.top='bare';
  if(L){ o.bottom=lookOf(pieceDef(L.id))==='pants'?'hose':'rags'; o.botC=fc(L); } else { o.bottom='rags'; o.botC=0x5a4a3a; }
  if(F){ o.feet='boots'; o.bootC=F.id==='holey_shoes'?0x3a2a20:fc(F); } else o.feet='bare';
  u.o=o; u.skin.material=humBodyMat(o);
  if(T&&o.top==='hoodie') wearPiece(g,{pat:'hoodie',fab:o.hoodie.fab,no:T.no,r:T.r}); if(u.hood) u.hood.visible=!!(T&&o.top==='hoodie');
  const hp=W.head||W.face, lk=hp&&LOOK_HAT[lookOf(pieceDef(hp.id))];
  if(lk){ u.hairG.visible=true; buildHat(u.hat,lk,fc(hp),hp,u); } else if(u.hat){ u.hat.clear(); u.hairG.visible=true; if(typeof setHairTop==='function') setHairTop(u,true); }
  const B=W.back, bl=B&&lookOf(pieceDef(B.id));
  if(B&&(bl==='cape'||B.gear)) addCloak(g,fc(B),bl!=='cape'||B.id==='mantle'); else if(u.cloak){ u.cloak.parent.remove(u.cloak); u.cloak=null; }
  if(u.aura){ g.remove(u.aura); u.aura=null; }   // 13.0 : rarity shows on the piece, not as a ring on the ground (the glow per rarity : later)
  if(typeof LOOK!=='undefined'&&!LOOK.on) g.traverse(m=>{ if(m.isMesh) m.castShadow=true; }); }
// ---------- the first pickup of a creature fabric opens its patterns (11.2), at any level
function patternsFor(fab){ return Object.entries(CLOTHES).filter(([,d])=>d.unlock==='first_pickup'&&(d.fabric===fab||Object.keys(d.recipe||{}).includes(fab))).map(([id])=>id); }
function seeFabric(fab){ if(S.seenFabrics[fab]) return; S.seenFabrics[fab]=true; const L=patternsFor(fab).filter(id=>CLOTHES[id].sewable!==false);
  if(L.length) setTimeout(()=>msg(`<small style="font-size:12px;letter-spacing:.3em;color:#ffcf7a">NEW PATTERNS</small><br>${L.slice(0,4).map(id=>CLOTHES[id].name).join(', ')}${L.length>4?'…':''}`,3.4),1800); }
// every fabric that lands in the bag counts, wherever it comes from (loot, Moss, the bins, a test) : checked a few times a second
{ const _ul=updateLights; let tk=0; updateLights=function(dt,focus){ _ul(dt,focus); if((tk-=dt)>0) return; tk=.3; for(const [k,n] of Object.entries(S.mat)) if(n>0&&!S.seenFabrics[k]) seeFabric(k); }; }
// ---------- the starting outfit (8.1) : the grey wool hoodie with a hole at the elbow, jute shorts held up by a rope, holey shoes
for(const id of SEWD.clothes.starting_outfit){ const p=makePiece(id,{starter:true,sewn:false}); if(!p) continue; if(id==='grey_wool_hoodie') p.fab=['twill','twill']; S.pieces.push(p); S.worn[pieceDef(id).slot]=p; }
for(const k of Object.keys(S.mat)) if(S.mat[k]>0) S.seenFabrics[k]=true;
S.wear=wearingSDF(); dressHero(); S.hp=heroMaxHp(); renderLife();
// ---------- the bag strip at the bottom : fabrics only now (the pieces are in the inventory screen, I)
{ const _ri=renderInv; renderInv=function(){ _ri(); const e=$('inv'); if(!e) return; [...e.children].forEach(c=>{ if(/SDF N°/.test(c.textContent)) c.remove(); });
  const n=S.pieces.filter(p=>!p.given&&!Object.values(S.worn).includes(p)).length;
  if(n) e.insertAdjacentHTML('beforeend',`<div class="chip panel" style="color:#e8c070"><i></i><span style="color:var(--cream)">${n} piece${n>1?'s':''} in the bag <kbd>I</kbd></span></div>`); }; }
// ---------- test hooks (the console) : __sdf.give('fur',3), __sdf.piece('hoodie',1.1)
// the test hooks (__sdf) : 99_start makes __sdf after every file has loaded, so wait for it
function sdfHook(f){ const t=()=>window.__sdf?f(window.__sdf):setTimeout(t,50); setTimeout(t,0); }
sdfHook(T=>{ T.give=(k,n=1)=>{ S.mat[k]=(S.mat[k]||0)+n; seeFabric(k); renderInv(); }; T.piece=(id,q=1,logo=false)=>{ const p=makePiece(id,{q,logo}); S.pieces.push(p); renderInv(); return p; };
  T.level=n=>{ S.level=n; S.xp=0; if(typeof renderLevel==='function') renderLevel(); }; T.wear=wear; T.stats=()=>heroStats(); });
// the demo's hunt goal counted 2 furs for the mantle ; the mantle now takes 6 (choice E5-7)
{ const _l=QUEST.list.bind(QUEST); QUEST.list=function(){ const need=(CLOTHES.mantle.recipe.fur||6); return _l().map(g=>{ const m=/\((\d+)\/2 fur\)/.exec(g.t||''); if(!m) return g;
  const n=Math.min(need,(S.mat.fur||0)+S.pieces.filter(p=>p.id==='mantle').length*need); return {...g,t:g.t.replace(m[0],`(${n}/${need} fur)`)}; }); }; }

// ===================== 11 STATS : step 2 of the design document (section 10). The hero's stats come from what he wears and his weapon,
// the hits follow the formula of 10.3, the creatures get the stats of 10.4 and 10.10, the effects of 10.5. Every number is in data/balance.json
const BAL=DATA.balance;
S.worn={}; S.weapon='bare_fists'; S.fx={};   // what he wears, by slot ; his weapon ; the effects on him now
// ---------- the hero's stats (10.1 and 10.2)
function heroStats(){ const H=BAL.hero, C=BAL.caps, w=BAL.weapons[S.weapon]||BAL.weapons.bare_fists;
  const s={health:H.health,defense:H.defense,attack:H.attack,speed_pct:H.speed_pct,attack_speed_pct:0,crit:H.crit,lifesteal:H.lifesteal,poison_res:H.poison_res,cold_res:H.cold_res,damage_reduction:H.damage_reduction,damage_bonus:0,style:H.style};
  for(const p of Object.values(S.worn)){ const P=BAL.pieces[p.id]; if(!P) continue; const q=p.q||1;   // 10.8 : every stat of a piece x its quality
    for(const k of['health','defense','attack','crit','lifesteal','poison_res','cold_res','damage_reduction','damage_bonus','style']) if(P[k]) s[k]+=P[k]*q;
    if(P.speed_pct) s.speed_pct+=P.speed_pct*q; if(P.attack_speed_pct) s.attack_speed_pct+=P.attack_speed_pct*q; }
  s.attack+=w.attack; s.weapon=w.name; s.attack_speed=w.attack_speed*(1+s.attack_speed_pct/100);
  if(S.fx.slow) s.speed_pct-=S.fx.slow.pct, s.attack_speed*=1-S.fx.slow.pct/100;
  if(S.fx.armor) s.defense*=1-S.fx.armor.pct*S.fx.armor.n/100;
  s.speed_pct=clamp(s.speed_pct,C.speed_min_pct,C.speed_max_pct); s.crit=Math.min(C.crit_max,s.crit); s.lifesteal=Math.min(C.lifesteal_max,s.lifesteal);
  s.damage_reduction=Math.min(C.damage_reduction_max,s.damage_reduction); s.poison_res=Math.min(C.res_max,s.poison_res); s.cold_res=Math.min(C.res_max,s.cold_res);
  s.health=Math.round(s.health); s.defense=Math.round(s.defense); s.attack=Math.round(s.attack); return s; }
function heroSpeedPct(){ return heroStats().speed_pct; }       // it picks the light, normal or heavy roll and scales walking and running
function heroMaxHp(){ return heroStats().health; }
function heroCritChance(){ return heroStats().crit; }
// ---------- the damage of a hit (10.3) : Att x hit multiplier x 100 / (100 + Def of the target) x 2 if critical x random 0.9-1.1 x (1 - Red of the target)
function rollDamage(att,mult,def,crit,red){ const D=BAL.damage; return att*mult*100/(100+Math.max(0,def))*(crit?BAL.hero.crit_mult:1)*RS(D.random_min,D.random_max)*(1-(red||0)); }
function heroHitDamage(c,crit,mult=1){ const s=heroStats(), w=BAL.weapons[S.weapon]||{};
  const n=rollDamage(s.attack,mult,c.def||0,crit,c.red)*(1+s.damage_bonus)*(1+(w.fist_damage_bonus||0));
  return Math.max(1,Math.round(n)); }
// a creature's attack : its fixed damage, lowered by the hero's Defense, never under the boss minimum (10.11)
function heroDamageTaken(n,from,min){ const s=heroStats(); let d=rollDamage(n,1,s.defense,false,s.damage_reduction); if(min) d=Math.max(min,d); return Math.max(1,Math.round(d)); }
// life stolen back on each hit (10.1), half while he bleeds (10.5)
function heroLifesteal(dmg){ const s=heroStats(); if(!s.lifesteal||player.dead) return; const k=S.fx.bleed?BAL.damage.lifesteal_while_bleeding:1; S.hp=Math.min(s.health,S.hp+dmg*s.lifesteal*k); renderLife(); }
// ---------- wearing a piece and holding a weapon
function wearStats(p){ const P=BAL.pieces[p.id]; if(!P) return; S.worn[P.slot]=p; const m=heroMaxHp(); if(S.hp>m) S.hp=m; renderLife(); renderStats(); }
function holdWeapon(id){ S.weapon=id; setPunchSpeed(heroStats().attack_speed); renderStats(); }
// ---------- the creatures (10.4 and 10.10)
function creatureKey(c){ return c.kind==='hound'?(c.mother?'packmother':'hound'):c.kind==='beast'?c.bk:c.kind==='goblin'?c.gk:c.kind==='rider'?'rider':null; }
function creatureStats(key){ const B=BAL.creatures[key]; if(!B) return null; const F=BAL.formula, n=B.difficulty;
  if(B.health) return {health:B.health,attack:B.attack,defense:B.defense,rank:B.rank};
  const r=B.rank==='more_rare'?F.more_rare:{health:1,attack:1,defense:1};
  return {health:Math.round((F.health[0]+F.health[1]*n)*r.health),attack:Math.round((F.attack[0]+F.attack[1]*n)*r.attack),defense:Math.round((F.defense[0]+F.defense[1]*n)*r.defense),rank:B.rank}; }
const BOSS_RANKS=['chief','very_rare','king'];
function applyBalance(){ const B=BAL.creatures;
  BEAST_K.imp.dmg=B.imp.attacks.claws; BEAST_K.brute.dmg=B.brute.attacks.ground_slam;
  GOB_K.grunt.dmg=B.grunt.attacks.knife; GOB_K.spear.dmg=B.spear.attacks.spear; GOB_K.shaman.dmg=B.shaman.attacks.orb; GOB_K.boss.dmg=B.boss.attacks.belly; GOB_K.boss.min=B.boss.minimum.belly; GOB_K.guard.dmg=B.guard.attacks.axe;
  RIDER_K.damage=B.rider.attacks.sword; RIDER_K.min=B.rider.minimum.sword;
  for(const c of CREATURES){ const k=creatureKey(c), st=k&&creatureStats(k); if(!st) continue; c.hp=c.max=st.health; c.def=st.defense; c.rank=st.rank; c.boss=BOSS_RANKS.includes(st.rank); c.bname=B[k].name; } }
const HOUND_LEAP=()=>BAL.creatures.hound.attacks.leap;
// ---------- the effects (10.5) on the hero. Damage over time is a fixed number per second ; freeze, shock and stun stop him
function addEffect(kind,o={}){ const E=BAL.effects, f=S.fx;
  if(kind==='armor'){ const a=f.armor||{n:0,pct:o.pct||20}; a.n=Math.min(E.armor_break_max_stacks,a.n+1); a.t=o.s||E.armor_break_s; f.armor=a; }
  else f[kind]={t:o.s||E[kind+'_s']||1,dps:o.dps||0,pct:o.pct||0}; renderEffects(); }
function heroStopped(){ return !!(S.fx.freeze||S.fx.shock||S.fx.stun||S.fx.grab); }
let _zoneTick=0;
function tickEffects(dt){ if(player.dead){ if(Object.keys(S.fx).length){ S.fx={}; renderEffects(); } return; }
  const s=heroStats(); let dot=0, changed=false;
  for(const [k,e] of Object.entries(S.fx)){ e.t-=dt; if(e.dps) dot+=k==='poison'?e.dps*(1-s.poison_res/100):e.dps; if(e.t<=0){ delete S.fx[k]; changed=true; } }
  // the poison of the Glimmerhollow (10.5) : (poison - RPoi) x 0.1 Life per second, stronger towards the Crystal Heart
  const Z=BAL.zones.glimmerhollow_poison, hk=hollowK(player.pos.x,player.pos.z);
  S.zonePoison=hk>.35?Math.round(lerp(Z.edge,Z.heart,clamp((hk-.35)/.6,0,1))):0;
  if(S.zonePoison>s.poison_res&&GAME.state==='play'&&!cam.cine) dot+=(S.zonePoison-s.poison_res)*Z.per_point_per_s;
  S.dot=dot; if(dot>0){ S.hp-=dot*dt; _zoneTick-=dt; if(_zoneTick<=0){ _zoneTick=1; dmgNum(player.pos.clone().add(V3(0,2.1,0)),'-'+(Math.round(dot*10)/10),'poison'); } renderLife(); if(S.hp<=0) die(); }
  tickHeal(dt); if(changed) renderEffects(); }
// ---------- bandages (10.6) : 1 linen = 3 bandages, at the machine. H : 80 Life in 2 seconds. 5 at most. They work in a fight
S.bandages=0; S.heal=null;
function sewBandages(r){ const B=BAL.bandage; if(!canSew(r)||(S.bandages||0)>=B.max){ SFX.blip(); return; } for(const [k,n] of Object.entries(r.need)) S.mat[k]-=n;
  S.bandages=Math.min(B.max,S.bandages+B.per_linen); SFX.sew(); SFX.loot(); toast(0,r.n,'H to use one : '+B.heal+' Life in '+B.heal_s+' s.'); renderInv(); renderSew(); }
function useBandage(){ const B=BAL.bandage; if(player.dead||GAME.state!=='play'||UI.sewOpen||UI.dlg) return;
  if(!S.bandages){ msg('No bandages. Sew some at your machine (1 linen = 3).',1.8); SFX.blip(); return; }
  if(S.heal){ return; } if(S.hp>=heroMaxHp()){ msg('You are not hurt.',1.2); return; }
  S.bandages--; S.heal={t:B.heal_s,per:B.heal/B.heal_s}; SFX.sew(); msg('Bandage',1); renderInv(); }
function tickHeal(dt){ const h=S.heal; if(!h) return; if(player.dead){ S.heal=null; return; } const k=Math.min(dt,h.t); h.t-=dt; S.hp=Math.min(heroMaxHp(),S.hp+h.per*k); renderLife(); if(h.t<=0) S.heal=null; }
// ---------- the HUD : the effects under the life bar, the stats panel (I, design document 3.9)
function renderEffects(){ const e=$('fx'); if(!e) return; const N={poison:'Poisoned',bleed:'Bleeding',burn:'Burning',slow:'Slowed',freeze:'Frozen',shock:'Shocked',stun:'Stunned',armor:'Armor broken',grab:'Grabbed'};
  e.innerHTML=Object.keys(S.fx).map(k=>`<span class="fx-${k}">${N[k]||k}${k==='armor'&&S.fx.armor.n>1?' ×'+S.fx.armor.n:''}</span>`).join('')+(S.zonePoison>0?`<span class="fx-poison">Spore poison ${S.zonePoison}</span>`:''); }
function renderStats(){ const e=$('stats'); if(!e) return; const s=heroStats(), pct=x=>Math.round(x*100)+' %';
  const worn=Object.entries(S.worn).map(([sl,p])=>`<div class="wr"><b>${sl}</b> ${p.name||p.id}</div>`).join('')||'<div class="wr dim">Nothing sewn yet. Rags.</div>';
  e.innerHTML=`<h3>${s.weapon}</h3>${worn}<table>
    <tr><td>Life</td><td>${s.health}</td><td>Defense</td><td>${s.defense}</td></tr>
    <tr><td>Attack</td><td>${s.attack}</td><td>Speed</td><td>${Math.round(s.speed_pct)} %</td></tr>
    <tr><td>Attack speed</td><td>${s.attack_speed.toFixed(2)} /s</td><td>Crit</td><td>${pct(s.crit)}</td></tr>
    <tr><td>Lifesteal</td><td>${pct(s.lifesteal)}</td><td>Damage cut</td><td>${pct(s.damage_reduction)}</td></tr>
    <tr><td>Poison res.</td><td>${s.poison_res}</td><td>Cold res.</td><td>${s.cold_res}</td></tr></table>
    <div class="dim">What you sew, you wear. <kbd>I</kbd> to close</div>`; }
function toggleStats(on){ const e=$('stats'); if(!e) return; on=on??!e.classList.contains('on'); if(on) renderStats(); e.classList.toggle('on',on); }
applyBalance(); STATS_READY=true; S.hp=heroMaxHp(); renderLife();

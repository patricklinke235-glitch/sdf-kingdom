// ===================== 04 STATE : money, bag, stash, pieces, levels
const S={
  name:'Kid', money:50, xp:0, lvl:1, abs:1440+8*60, day:1, time:8*60, uid:1,
  bag:[], stash:[], has:{}, machine:'none', // none | bag | placed
  patterns:['tuque'], wear:{head:null,body:null,legs:null,bag:null},
  pieceNo:0, orders:[], gang:{power:100,status:'active'}, wanted:0,
  goals:{}, van:false, demoEnded:false, stats:{sold:0,earned:0,sewn:0,dug:0},
  lastMeeting:0, inside:false, hp:100, tips:{},
};
const pad3=n=>String(n).padStart(3,'0');
const bagCap=()=>8+(S.has.backpack?4:0)+(hasPerk('pockets')?4:0);
const stashCap=()=>12+(S.has.shelf?12:0);
function makeFabric(fab,r){ return {kind:'fab',id:S.uid++,fab,r}; }
function makePiece(pat,fabItems,q){
  const fab=fabItems.map(f=>f.fab), r=Math.max(...fabItems.map(f=>f.r));
  const combo=PATTERNS[pat].need>1?comboOf(fab):null;
  let value=PATTERNS[pat].base*RARITY[r].mult*(.8+q*.15)*(combo?1.25:1);
  S.pieceNo++;
  return {kind:'piece',id:S.uid++,pat,fab,r,q,combo,value:Math.round(value),no:S.pieceNo};
}
const QUAL=['Rough','Clean','Perfect'];
function itemName(it){ return it.kind==='fab'?`${RARITY[it.r].n} ${FABRICS[it.fab].n}`:`${FABRICS[it.fab[0]].n} ${PATTERNS[it.pat].n}`; }
function itemTag(it){ return it.kind==='piece'?`SDF N°${pad3(it.no)}`:'fabric'; }
function chip(it){ const bg=rcol(it.r); return `<span class="chip" style="background:${bg}">${RARITY[it.r].n}</span>`; }
function swatch(it){ const fabs=it.kind==='fab'?[it.fab]:it.fab; return `<span class="sw">${fabs.map(f=>`<i style="background:${fabHex(f)}"></i>`).join('')}</span>`; }
function addToBag(it,quiet){ if(S.bag.length>=bagCap()){ if(!quiet) toast('Your bag is full. Drop things in your stash at home.','bad'); return false; } S.bag.push(it); return true; }
function removeItem(list,it){ const i=list.indexOf(it); if(i>=0) list.splice(i,1); }
function addMoney(n){ S.money=Math.max(0,S.money+n); if(n>0){ S.stats.earned+=n; } flashMoney(n); }
function addXP(n){
  S.xp+=n;
  while(S.lvl<XPL.length-1 && S.xp>=XPL[S.lvl+1]){
    S.lvl++; SFX.good();
    const un=[...Object.keys(FABRICS).filter(k=>FABRICS[k].lvl===S.lvl).map(k=>FABRICS[k].n+' fabric'),
              ...Object.keys(PATTERNS).filter(k=>PATTERNS[k].lvl===S.lvl).map(k=>PATTERNS[k].n+' pattern (Sew & Sew)'),
              ...Object.keys(EQUIP).filter(k=>EQUIP[k].lvl===S.lvl).map(k=>EQUIP[k].n)];
    toast(`<b>LEVEL ${S.lvl}</b> Thrift odds got better.${un.length?'<br>Unlocked: '+un.join(', '):''}`,'level',7000);
  }
}
const lvlProgress=()=>{ const a=XPL[S.lvl], b=XPL[Math.min(S.lvl+1,XPL.length-1)]; return b>a?(S.xp-a)/(b-a):1; };
function wornPieces(){ return Object.values(S.wear).filter(Boolean); }
function hasPerk(k){ return wornPieces().some(p=>perkOf(p)===k); }
// clock
const absT=()=>S.abs;
function advanceTime(min){ const h0=Math.floor(S.abs/60); S.abs+=min; S.day=Math.floor(S.abs/1440); S.time=S.abs%1440; const h1=Math.floor(S.abs/60); for(let h=h0+1;h<=h1;h++) hourTick(h%24); }
const hourOf=()=>Math.floor(S.time/60)%24;
const isNight=()=>{ const h=hourOf(); return h>=22||h<6; };
const clockStr=()=>{ const h=hourOf(), m=Math.floor(S.time%60); return `${String(h).padStart(2,'0')}:${String(Math.floor(m/10)*10).padStart(2,'0')}`; };
const openAt=(o)=>{ const h=hourOf(); return o[0]<o[1]?(h>=o[0]&&h<o[1]):(h>=o[0]||h<o[1]); };

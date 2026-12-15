// ===================== 18e THE TELEPORTER (6.5) : stand on the plate of a cabin you own, choose another cabin you own, 3 seconds later you are there.
// The doc's rules : runes ice blue, a column of light, the screen fades to bluish white then comes back. Not while the Guard is after you
// (one star or more), not within 10 seconds of being hit. Your members never use it, only you.
function tpWhyNot(){ const T=BLD.teleport;
  if(bldWantedStars()>T.max_stars) return 'The Guard is after you. The runes stay dark.';
  if(player.lastHurt>0&&GAME.t-player.lastHurt<T.no_fight_s) return 'Not in the middle of a fight. The runes need a calm minute.';
  return ''; }
function openTeleport(fromId){ bldOpen(()=>{ const why=tpWhyNot(); let rows='';
  const dest=Object.values(CABINS).filter(c=>c.id!==fromId&&c.plate&&bldOwned(c.id));
  for(const c of dest) rows+=bRow(`<span class="dot" style="display:inline-block;background:${c.def.color};margin-right:8px"></span>${c.def.name} <span style="opacity:.6">· ${c.def.biome}</span>`,why||c.def.perk,'',why?null:()=>tpGo(fromId,c.id));
  if(!dest.length) rows='<div class="empty">No other cabin is yours yet. Every cabin you buy at the Land Office gets a plate like this one.</div>';
  const n=Object.values(CABINS).filter(c=>bldOwned(c.id)).length;
  return {title:'THE TELEPORTER',sub:`The runes glow ice blue under your feet. ${n} of ${BLD.cabins.length} cabins are yours.`,body:`<h3>WHERE TO</h3>${rows}`,
    after:()=>{ const c=document.createElement('canvas'); c.width=760; c.height=260; $('bld').insertBefore(c,$('bld').querySelector('h3')); loDrawKingdom(c,null); }}; }); }
function tpGo(fromId,toId){ const why=tpWhyNot(); if(why){ msg(why,2.5); return; } bldClose();
  const A=CABINS[fromId], B=CABINS[toId], T=BLD.teleport, half=T.fade_s*500; BLDTP.on=true;
  A.plate.beam=1; burst(player.pos.clone().add(V3(0,.6,0)),0x5ad8ff,60,3,1); SFX.mythic();
  $('tpfade').classList.add('on');
  setTimeout(()=>{ const p=B.plate.pos; bldPutHero(V3(p.x,0,p.z),B.wake?B.wake.h:player.h,B.pocket||null); B.plate.beam=1; S.st.lastCabin=toId;
    $('tpfade').classList.remove('on'); SFX.good(); },half);
  setTimeout(()=>{ BLDTP.on=false; msg(`<b>${B.def.name}</b>`,2); },half*2); }
// probe (?probe) : buy Thornhollow, walk in, check the plate, buy the Vaults, teleport there and back, then die and wake up in the last cabin
if(new URLSearchParams(location.search).has('probe')) window.__bld={
  own(id){ S.st.thornFound=true; S.st.owned[id]=true; return Object.keys(S.st.owned); },
  where(){ return {x:+player.pos.x.toFixed(1),y:+player.pos.y.toFixed(2),z:+player.pos.z.toFixed(1),pocket:BLDROOM.pocket&&BLDROOM.pocket.id,inside:bldInside&&bldInside.id,hAt:+hAt(player.pos.x,player.pos.z).toFixed(2)}; },
  go(id){ const c=CABINS[id]; bldPutHero(c.wake.p,c.wake.h,c.pocket||null); return this.where(); },
  tp(a,b){ tpGo(a,b); return BLDTP.on; },
  why:tpWhyNot, cabins:()=>Object.values(CABINS).map(c=>({id:c.id,plate:!!c.plate,pocket:!!c.pocket,owned:bldOwned(c.id)})) };
// ?play&probe&bldtest : runs the whole step 7 loop by itself and prints [bld] lines in the console
if(new URLSearchParams(location.search).has('bldtest')) setTimeout(()=>{ const L=(...a)=>console.log('[bld]',...a), sim=n=>__sdf.sim(n), talk=()=>{ while(UI.dlg) nextLine(); };
  try{ __sdf.hold(true);
    L('door planks cut',THC_CUT,'pockets',ROOMS.filter(r=>r.pocket).map(r=>r.id+'@'+r.x+','+r.z+' y'+r.y).join(' '));
    L('buy before found :',bldCanBuy('thornhollow')||'ok');
    S.money=5000; S.st.thornFound=true; talkQuill(); talk(); L('menu open',BUI.open,$('bld').querySelectorAll('.row').length,'rows'); bldOpen(loLot('vaults')); L('lot view rows',$('bld').querySelectorAll('.row').length,'map',!!$('lomap')); bldClose();
    loBuy('thornhollow'); talk(); L('owned',bldOwned('thornhollow'),'money',S.money);
    L('goal',JSON.stringify(QUEST.list().find(g=>g.id==='thorn')));
    L('outside',JSON.stringify(__bld.go('thornhollow'))); sim(30); L('after 30 frames',JSON.stringify(__bld.where()),'lit',S.st.thornLit,'cine',!!cam.cine);
    sim(240); L('scene 4 over, cine',!!cam.cine,'plate lit',THC_PLATE.lit.toFixed(2));
    player.fightT=0; S.hp=10; sim(200); L('heal in cabin, hp',S.hp,'lastCabin',S.st.lastCabin);
    openTeleport('thornhollow'); L('tp menu rows',$('bld').querySelectorAll('.row').length,$('bld').querySelector('.empty')?'(none yet)':''); bldClose();
    S.money+=2000; loBuy('vaults'); talk(); L('vaults owned',bldOwned('vaults'));
    player.lastHurt=GAME.t; L('right after a hit :',tpWhyNot()); player.lastHurt=GAME.t-20; L('20 s later :',tpWhyNot()||'ok');
    __bld.tp('thornhollow','vaults'); L('tp on',BLDTP.on);
    __sdf.hold(false); setTimeout(()=>{ L('in the vaults',JSON.stringify(__bld.where())); __sdf.hold(true); sim(20); L('after 20 frames',JSON.stringify(__bld.where()));
      __bld.tp('vaults','thornhollow'); __sdf.hold(false); setTimeout(()=>{ L('back home',JSON.stringify(__bld.where()));
        S.st.chest.mat.timber=10; S.st.chest.mat.stone=5; S.money=20000; L('workshop lack',bldLack(1500,{timber:10}).join(',')||'none'); S.st.chest.mat.timber=25;
        loBuild('workshop'); talk(); loBuild('chapel'); talk(); L('adds',JSON.stringify(S.st.adds),'money',S.money,'chest',JSON.stringify(S.st.chest.mat));
        addsTick(); L('workshop shown',ADD.workshop.g.visible,'solids on',ADD.chapel.solids.filter(x=>!x.off).length,'armory hidden',!ADD.armory.g.visible);
        openChapel(); for(let k=0;k<3;k++) $('bld').querySelector('.row:not(.no):not(.on)').click(); L('pieces',JSON.stringify(S.st.chapelPieces),'cap',bldMemberCap(),'trust',bldTrustBonusPct()); bldClose();
        L('lock : armory needs',bldLack(4000,{chitin:5,iron:5}).join(','));
        die(); setTimeout(()=>{ L('woke up',JSON.stringify(__bld.where()),'dead',player.dead); L('DONE'); },3200); },3400); },3400);
  }catch(e){ L('ERROR',e.message,e.stack.split('\n')[1]); } },1500);
// ?play&probe&bldshot=thornhollow : stand in a cabin of yours for a screenshot (headless Chrome --screenshot)
{ const q=new URLSearchParams(location.search), id=q.get('bldshot'); if(id&&q.has('probe')) setTimeout(()=>{ __sdf.hold(true); S.st.thornFound=true; S.st.thornLit=true;
  for(const k of (q.get('own')||'thornhollow,vaults').split(',')) if(k) S.st.owned[k]=true; for(const k of (q.get('adds')||'').split(',')) if(k) S.st.adds[k]=1; if(q.has('pieces')) S.st.chapelPieces=BLD.chapel_pieces.map((_,i)=>i);
  const c=CABINS[id]; if(c) bldPutHero(c.wake.p,c.wake.h+(+q.get('turn')||0),c.pocket||null); else bldPutHero(V3(THORNHOLLOW.x+(+q.get('dx')||0),0,THORNHOLLOW.z+(+q.get('dz')||0)),+q.get('h')||0);
  __sdf.sim(200); if(q.has('cx')){ const T=q.get('lot')?TOWNK[q.get('lot')].pos:THORNHOLLOW, y=hAt(T.x,T.z); camera.position.set(T.x+(+q.get('cx')),y+(+q.get('cy')),T.z+(+q.get('cz'))); camera.lookAt(T.x+(+q.get('lx')||0),y+1,T.z+(+q.get('lz')||0)); }
  __sdf.draw(); console.log('[bld] shot',id); },1200); }

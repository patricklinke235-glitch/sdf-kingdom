// ===================== 30b CASTLE MINI-BOSSES (6.6, 7.4, 10.11) : Captain Bristol Berry (the courtyard), Aldric Thorne the Huntsman (the trophy hall),
// Régent the King's Couturier (the royal workshop). Numbers and attacks : data/balance.json castle.bosses. The engine is at the end of 30_castle.js.
// A beaten mini-boss stays beaten (S.st.castle.beaten) ; dying sends you back to the last blue lantern, the Guard comes back, they do not.
function cMiniBeaten(c,line){ S.st.castle.beaten[c.bk]=true; CIN.arena=null; SFX.fanfare&&SFX.fanfare(); msg(line,4); toast(4,c.bname,'Beaten. The black threads on the door fall away.');
  if(typeof addXp==='function') addXp(c.D.xp||800); }

// ---------- Captain Bristol Berry, the courtyard (7.4 "Capitaine Bristol Berry" : the captain of the Royal Guard, the shock-lance)
function makeBerryLook(){ const g=makeFolk({female:true,skin:0xd8a882,hair:0x8a2a1a,hairStyle:'short',top:'armor',topC:0x8a8c94,tabard:0x5a1018,bottom:'armor',botC:0x5a5a60,feet:'armor',build:'muscle',scar:true}), u=g.userData;
  g.scale.setScalar(1.12); const hb=makeHalberd(); hb.rotation.x=Math.PI/2; hb.position.set(0,-.07,-.6); u.hands[1].add(hb);
  part(G('cbtip',()=>new THREE.OctahedronGeometry(.12,0)),cGlow(0x6ab8ff,2.2),0,-.07,1.15,u.hands[1]);   // the blue spark at the end of the lance
  const plume=part(G('cplume',()=>new THREE.ConeGeometry(.12,.5,6)),MC(0x8a1a1a),0,.32,-.05,u.head); plume.rotation.x=-.5; return g; }
C_BOSS.berry=R=>{ const D=CBAL.bosses.berry, c=makeBoss('berry',D,makeBerryLook(),0,-14,{h:0,speed:3,lockY:1.5,wake:18});
  // 6.6 : with enough trust (70 % or more, from step 7's choices) she does not fight : she opens the door for you
  if((S.st.berryTrust||0)>=CBAL.berry_trust_open){ c.letPass=true; c.engaged=false; c.pre=(c,dt,t)=>{ animHuman(c.g,0,dt,t); const d=dxz(c.pos,player.pos);
      if(d<7&&!c.talked){ c.talked=true; say('Captain Berry',['You again. The ragged one.','I have seen enough of what is under that Cloak.','Go. The door is open. I never saw you.'],()=>{ S.st.castle.beaten.berry=true; }); } return true; }; return c; }
  c.onEngage=c=>{ say('Captain Berry',['Halt. This is the King\'s courtyard.','Turn back, or I take you back in pieces.']); };
  c.onSummon=(c,mv)=>{ bossAdd(c,mv.what,mv.n); msg('Berry calls two knights to her side !',2.2); };
  c.onWind=(c,mv)=>{ if(mv.id==='shock'||mv.id==='spin') for(let i=0;i<6;i++) sparks(c.pos.clone().add(V3(0,1.4,0)),3,0x6ab8ff,3); };
  c.onDie=c=>cMiniBeaten(c,'Captain Berry kneels. "Go on, then. He is waiting for you."');
  return c; };

// ---------- Aldric Thorne, the Huntsman (7.4) : bow, skinning knife, wolf traps ; the stuffed beasts on the walls rise, one for each piece of the Cloak
function makeAldricLook(){ const g=makeFolk({skin:0xc08a62,hair:0x4a3020,beard:'full',top:'tunic',topC:0x5a3a20,bottom:'hose',botC:0x3a2a18,feet:'boots',hat:'hood',hatC:0x3a2a18,build:'thin'}), u=g.userData;
  const bow=part(G('cbow2',()=>new THREE.TorusGeometry(.7,.03,4,14,Math.PI)),MC(0x3a2414),0,0,0,u.hands[0]); bow.rotation.set(0,Math.PI/2,Math.PI/2);
  const kn=part(CBOX,MC(0xc8c8d0),0,-.1,.2,u.hands[1]); kn.scale.set(.04,.04,.35);
  const cape=part(CBOX,new THREE.MeshLambertMaterial({map:furTex(0x6a4a2a).map}),0,-.2,-.18,u.body||g); cape.scale.set(.6,.9,.06); return g; }
C_BOSS.aldric=R=>{ const D=CBAL.bosses.aldric, c=makeBoss('aldric',D,makeAldricLook(),0,-12,{h:0,speed:3.2,lockY:1.4,wake:16,keep:6});
  c.onEngage=c=>{ say('Aldric Thorne',['Every one of them, I brought down myself.','The King wore each one. You will hang next to them.']); };
  c.onSummon=(c,mv)=>{ const n=cCoat().length; bossAdd(c,mv.what,n); const R=CIN.room; if(R.heads) R.heads.forEach(h=>h.visible=false); msg(n+' stuffed beast'+(n>1?'s':'')+' climb down from the walls !',2.4); };
  c.onDie=c=>cMiniBeaten(c,'The Huntsman falls among his trophies.');
  return c; };

// ---------- Régent, the King's Couturier (7.4) : scissor fingers, binding threads, the great stitch, mannequins, and at 30 % he sews the floor
function makeRegentLook(){ const g=makeFolk({skin:0xe0c4a4,hair:0xe8e8e0,hairStyle:'short',top:'robe',topC:0x8a1a2a,bottom:'hose',botC:0x2a1010,feet:'boots',build:'thin',age:.7}), u=g.userData;
  g.scale.setScalar(1.06); for(const h of[0,1]) for(let i=-1;i<=1;i++){ const b=part(CBOX,MC(0xb8b8c0),i*.04,-.08,.25,u.hands[h]); b.scale.set(.02,.02,.42); }   // the long scissor fingers
  const sp=part(G('cspool',()=>new THREE.CylinderGeometry(.1,.1,.2,8)),MC(0x1a1418),0,.1,-.22,u.body||g); sp.rotation.z=Math.PI/2; return g; }
C_BOSS.regent=R=>{ const D=CBAL.bosses.regent, c=makeBoss('regent',D,makeRegentLook(),0,-12,{h:0,speed:2.8,lockY:1.4,wake:15});
  c.onEngage=c=>{ say('Régent',['Ah. Rags. Badly sewn, too.','Hold still. I will take your measurements.']); SFX.sew&&SFX.sew(); };
  c.onSummon=(c,mv)=>{ bossAdd(c,mv.what,mv.n); msg('He sews the mannequins awake !',2.2); };
  c.onAct=(c,mv)=>{ if(mv.kind==='pull'){ const o=c.pos, e=V3(o.x+c.dir.x*mv.length,0,o.z+c.dir.z*mv.length); for(let k=0;k<mv.length;k+=.8) GLOWP.spawn(o.x+c.dir.x*k,hAt(o.x,o.z)+1.2,o.z+c.dir.z*k,0,0,0,.5,.12,new THREE.Color(0x1a1018),1,0,0,1); } };
  c.onDie=c=>cMiniBeaten(c,'The Couturier comes apart at the seams.');
  return c; };

// ===================== 03 ACTORS : faceted low-poly folk (flat shading + painted textures), guards, weapons
const _geo={};
const G=(k,f)=>_geo[k]||(_geo[k]=f());
// cylinder whose front (+z) sits at u=.5 of the texture
const CYL=(rt,rb,h,seg=7,open=false)=>G(`c|${rt}|${rb}|${h}|${seg}|${open}`,()=>new THREE.CylinderGeometry(rt,rb,h,seg,1,open,Math.PI,Math.PI*2));
function part(geo,mat,x,y,z,p,shadow=true){ const m=new THREE.Mesh(geo,typeof mat==='number'?MC(mat):mat); m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=false; p.add(m); return m; }
const _fm={};
function FM(key,tex,o={}){ return _fm[key]||(_fm[key]=new THREE.MeshLambertMaterial({map:tex,flatShading:true,side:o.side??THREE.FrontSide,alphaTest:o.alpha?.5:0})); }
function torsoGeo(female,musc){ return G('torso'+(female?'f':'m')+(musc?'x':''),()=>{ const R=female?[.172,.162,.14,.142,.156,.162,.158,.124,.064]:musc?[.168,.158,.152,.165,.182,.198,.196,.15,.072]:[.17,.16,.15,.158,.17,.18,.178,.138,.07]; return new THREE.LatheGeometry(R.map((r,i)=>new THREE.Vector2(r,i*.58/(R.length-1))),10,Math.PI,Math.PI*2); }); }

// o: {skin,hair,hairStyle,beard,eye,female,age,build('avg'|'big'|'thin'|'muscle'),chestHair,
//     top('bare'|'tunic'|'dress'|'robe'|'armor'),topC,fab,trim,belt,short, bottom('rags'|'hose'|'armor'),botC, feet('bare'|'boots'|'armor'), cloak(color),hat,hatC,tabard}
function makeFolk(o={}){
  if(typeof HUM_OK!=="undefined"&&HUM_OK&&!o.oldFolk) return makeHuman(o);
  const g=new THREE.Group(); const u=g.userData; u.o=o;
  const female=!!o.female, big=o.build==='big', thin=o.build==='thin', musc=o.build==='muscle';
  const sx=(female?1.0:1.12)*(big?1.18:thin?.92:musc?1.08:1), sz=big?.86:musc?.74:.66;
  const body=new THREE.Group(); g.add(body); u.body=body;
  const top=o.top||'tunic', bottom=o.bottom||'hose', feet=o.feet||'boots';
  const skin=FM('skin|'+o.skin,limbSkinTex(o.skin));
  let torsoM, upM, foreM;
  if(top==='bare'){ torsoM=FM('mus|'+[o.skin,o.hair,o.chestHair,o.build].join(),muscleTex(o)); upM=foreM=skin; }
  else if(top==='armor'){ torsoM=FM('plate|'+o.topC+'|'+o.tabard,plateTex(o.topC,o.tabard)); upM=foreM=FM('mlimb|'+o.topC,metalLimbTex(o.topC)); }
  else { torsoM=FM('tun|'+[top,o.topC,o.trim,o.belt,o.skin,o.fab].join(),tunicTex(o)); upM=FM('cl|'+o.topC+'|'+(o.fab||'twill'),clothLimbTex(o.topC??0x6a5a44,o.fab||'twill')); foreM=o.short?skin:upM; }
  const legM=bottom==='rags'?skin:bottom==='armor'?FM('mlimb|'+o.topC,metalLimbTex(o.topC)):FM('cl|'+o.botC+'|twill',clothLimbTex(o.botC??0x4a3a2a,'twill'));
  const pelvisM=bottom==='rags'?FM('burlap|'+o.botC,burlapTex(o.botC??0x8a7450)):legM;
  // pelvis + legs
  const pelvis=part(CYL(.15,.148,.16,10),pelvisM,0,.97,0,body); pelvis.scale.set(sx,1,sz); u.pelvis=pelvis;
  const legs=[];
  for(const s of[-1,1]){
    const L=new THREE.Group(); L.position.set(s*.088*sx,.93,0); body.add(L);
    const thick=(big||musc?1.12:1);
    const th=part(CYL(.074*thick,.056,.45),legM,0,-.225,0,L);
    if(bottom==='rags'){ const sh=part(CYL(.09*thick,.082,.3,8,true),FM('burlapT|'+o.botC,burlapTex(o.botC??0x8a7450,true),{alpha:true,side:THREE.DoubleSide}),0,-.13,0,L); sh.rotation.y=s; }
    const knee=new THREE.Group(); knee.position.y=-.45; L.add(knee);
    const sh=part(CYL(.054*thick,.04,.43),legM,0,-.215,0,knee);
    let foot;
    if(feet==='bare'){ foot=part(G('foot',()=>{ const b=new THREE.BoxGeometry(.088,.055,.2,1,1,2); const p=b.attributes.position; for(let i=0;i<p.count;i++){ if(p.getZ(i)>.05) p.setY(i,p.getY(i)*.6-.01); if(p.getZ(i)<-.05) p.setX(i,p.getX(i)*.85); } b.computeVertexNormals(); return b; }),MC(darker(o.skin,.82)),0,-.44,.04,knee); }
    else if(feet==='armor') foot=part(G('sabaton',()=>new THREE.BoxGeometry(.1,.08,.25)),FM('mlimb|'+o.topC,metalLimbTex(o.topC)),0,-.437,.045,knee);
    else { foot=part(G('boot',()=>new RoundedBoxGeometry(.1,.1,.24,1,.03)),MC(o.bootC??0x2a1c12),0,-.43,.04,knee); part(G('bootTop',()=>new THREE.CylinderGeometry(.058,.05,.14,7)),MC(o.bootC??0x2a1c12),0,-.36,0,knee); }
    L.userData={th,sh,knee,foot}; legs.push(L);
  }
  // hem / skirt
  if(top==='tunic'){ const h=part(CYL(.158,.205,.3,10,true),FM('sk|'+o.topC+'|'+(o.fab||'twill'),skirtTex(o.topC??0x6a5a44,o.fab||'twill',!!o.ragged),{alpha:!!o.ragged,side:THREE.DoubleSide}),0,.84,0,body); h.scale.set(sx,1,sz*1.2); u.hem=h; }
  if(top==='dress'||top==='robe'){ const h=part(CYL(.158,.33,.9,10,true),FM('skl|'+o.topC+'|'+(o.fab||'twill'),skirtTex(o.topC??0x6a5a44,o.fab||'twill',!!o.ragged),{alpha:!!o.ragged,side:THREE.DoubleSide}),0,.53,0,body); h.scale.set(sx,1,sz*1.25); u.hem=h; }
  if(bottom==='rags'){ // rope belt with a knot
    const rope=part(G('rope',()=>new THREE.TorusGeometry(.15,.014,5,12)),MC(0x9a8458),0,1.03,0,body); rope.rotation.x=Math.PI/2; rope.scale.set(sx*1.03,sz*1.05,1);
    const kn=part(G('ropeEnd',()=>new THREE.CylinderGeometry(.01,.008,.14,4)),MC(0x9a8458),.05,.96,.15*sz/.66*.95,body); kn.rotation.z=.25; }
  // torso
  const torso=part(torsoGeo(female,musc),torsoM,0,1.0,0,body); torso.scale.set(sx,1,sz); u.torso=torso;
  // arms
  const arms=[], hands=[];
  for(const s of[-1,1]){
    const A=new THREE.Group(); A.position.set(s*(.15*sx+.012),1.47,0); A.rotation.z=s*.085; body.add(A);
    const shoulder=part(G('shoulder',()=>new THREE.SphereGeometry(.06,7,5)),top==='armor'?upM:upM,-s*.008,.004,0,A); shoulder.scale.set(1.12*(musc?1.15:1),1,1.08);
    const up=part(CYL(.052*(musc?1.15:1),.043,.29),upM,0,-.145,0,A);
    const elbow=new THREE.Group(); elbow.position.y=-.29; A.add(elbow);
    const fore=part(CYL(.043*(musc?1.12:1),.033,.26),foreM,0,-.13,0,elbow);
    const hand=new THREE.Group(); hand.position.y=-.27; elbow.add(hand);
    part(G('hand',()=>new THREE.BoxGeometry(.055,.1,.034)),top==='armor'?MC(0x3a3a3e):skin,0,-.04,0,hand); part(G('thumb',()=>new THREE.BoxGeometry(.018,.045,.02)),top==='armor'?MC(0x3a3a3e):skin,-s*.03,-.02,.012,hand,false);
    if(top==='armor'){ const pd=part(G('pauldron',()=>new THREE.SphereGeometry(.1,7,4,0,Math.PI*2,0,Math.PI*.5)),upM,-s*.01,.03,0,A); pd.scale.set(1.1,.8,1.1); }
    A.userData={up,fore,elbow,hand,shoulder}; arms.push(A); hands.push(hand);
  }
  part(CYL(.047,.052,.11),skin,0,1.6,0,body);
  // head
  const head=new THREE.Group(); head.position.y=1.725; body.add(head); u.head=head;
  const skull=part(G('skull',()=>new THREE.SphereGeometry(.1,12,10)),FM('face|'+[o.skin,o.hair,o.hairStyle,o.eye,o.beard,o.female,o.age].join(),faceTex(o)),0,0,0,head); skull.scale.set(.9,1.15,1); u.skull=skull;
  const nose=part(G('nose',()=>new THREE.CylinderGeometry(.004,.014,.048,4,1)),skin,0,-.016,.094,head,false); nose.rotation.x=-.3; nose.scale.set(.9,1,.85);
  for(const s of[-1,1]){ const e=part(G('ear',()=>new THREE.SphereGeometry(.03,5,4)),skin,s*.088,-.005,-.006,head,false); e.scale.set(.35,1,.7); }
  if(!female&&(o.beard==='full'||o.beard==='long')){ const bd=part(G('beard',()=>new THREE.ConeGeometry(.07,o.beard==='long'?.16:.09,6,1,true)),MC(o.hair??0x2a1d14),0,o.beard==='long'?-.15:-.12,.055,head); bd.rotation.x=Math.PI+.25; }
  const hairG=new THREE.Group(); head.add(hairG); u.hairG=hairG; buildHair(hairG,o);
  const hat=new THREE.Group(); head.add(hat); u.hat=hat;
  if(o.hat) buildHat(hat,o.hat,o.hatC,null,u);
  const bag=new THREE.Group(); body.add(bag); u.bag=bag;
  if(o.cloak!=null) addCloak(g,o.cloak,o.cloakTorn!==false);
  Object.assign(u,{legs,arms,hands,phase:Math.random()*6,swingT:0,hurtT:0,sx,sz});
  return g;
}
function addCloak(g,col,torn=true,tex=null){ const u=g.userData; if(u.cloak){ u.cloak.parent.remove(u.cloak); }
  const piv=new THREE.Group(); if(u.hum){ piv.position.set(0,.045,-.1); u.chest.add(piv); } else { piv.position.set(0,1.53,-.02); u.body.add(piv); } u.cloak=piv;
  const m=tex?FM('cloakT|'+tex.uuid,tex,{alpha:true,side:THREE.DoubleSide}):FM('cloak|'+col+torn,ragTex(col,torn?'':'n').map,{alpha:true,side:THREE.DoubleSide});
  const cg=G('cloakGeo',()=>new THREE.CylinderGeometry(.19,.36,1.08,9,3,true,Math.PI-Math.PI*.6,Math.PI*1.2));
  const c=part(cg,m,0,-.54,0,piv); if(u.hum) c.scale.set(1.32,1,1.12); else c.scale.set(u.sx?u.sx/1.12*1.05:1.05,1,.95);
  return piv; }
function hairMat(o,style){ return texMat('hairm|'+o.hair+'|'+style,hairTex(o.hair??0x2a1d14,style)); }
function buildHair(h,o){
  h.clear(); const st=o.hairStyle||'short'; if(st==='bald') return;
  const hm=hairMat(o,st==='afro'?'afro':'s');
  const top=(m)=>{ m.userData.top=true; return m; };
  const shell=top(part(G('hshell',()=>new THREE.SphereGeometry(.1,12,7,0,Math.PI*2,0,Math.PI*.46)),hm,0,.006,-.004,h)); shell.scale.set(.98,1.22,1.08); shell.rotation.x=-.34;
  if(st==='messy') for(let i=0;i<7;i++){ const k=top(part(G('tuft',()=>new THREE.ConeGeometry(.03,.07,4)),hm,(i%4-1.5)*.035,.1+Math.random()*.012,(Math.floor(i/4)-.5)*.06,h)); k.rotation.set(-.4+Math.random()*.5,Math.random()*3,(i%4-1.5)*.35); }
  if(st==='long'){ const b=part(G('hlong',()=>new THREE.BoxGeometry(.19,o.female?.28:.18,.045,2,2,1)),hm,0,o.female?-.12:-.07,-.083,h); b.rotation.x=.12; for(const s of[-1,1]) part(G('hside',()=>new THREE.BoxGeometry(.03,.18,.07)),hm,s*.088,-.05,-.03,h); }
  if(st==='bun') top(part(G('bun',()=>new THREE.SphereGeometry(.042,6,5)),hm,0,.085,-.085,h));
  if(st==='braid'){ const b=part(G('braid',()=>new THREE.CylinderGeometry(.025,.015,.34,5)),hm,0,-.2,-.1,h); b.rotation.x=.2; }
}
function setHairTop(u,vis){ u.hairG.children.forEach(m=>{ if(m.userData.top) m.visible=vis; }); }
// hats. p = an SDF piece (or null for ordinary hats)
function buildHat(h,type,col,p,u){
  h.clear(); u=u||h.parent?.parent?.parent?.userData;
  if(type==='tuque'){
    const crownM=p?pieceMat('tq|'+p.fab[0],tuqueTex(p,'crown'),p.fab[0]):texMat('ptq|'+col,fabTex('twill',col??0x8a2a1e));
    const cuffM=p?pieceMat('tqc|'+p.fab[0],tuqueTex(p,'cuff'),p.fab[0]):texMat('ptqc|'+col,fabTex('twill',col??0x8a2a1e));
    const crown=part(G('tqcrown',()=>new THREE.SphereGeometry(.108,12,7,Math.PI,Math.PI*2,0,Math.PI*.5)),crownM,0,.04,-.006,h); crown.scale.set(.96,1.22,1.06);
    const cuff=part(CYL(.1,.104,.05,12,true),cuffM,0,.045,-.004,h); cuff.scale.set(.96,1,1.07);
    if(p&&p.r>=5){ const glow=part(G('tqglow',()=>new THREE.TorusGeometry(.104,.006,4,16)),new THREE.MeshBasicMaterial({color:new THREE.Color(0x5ad8ff).multiplyScalar(3)}),0,.07,-.004,h,false); glow.rotation.x=Math.PI/2; glow.scale.set(.96,1.07,1); }
    if(u) setHairTop(u,false); return; }
  if(type==='coif'){ const m=texMat('coif|'+col,fabTex('cotton',col??0xd8ccb0)); const c=part(G('coif',()=>new THREE.SphereGeometry(.112,10,7,0,Math.PI*2,0,Math.PI*.62)),m,0,.01,-.01,h); c.scale.set(.95,1.15,1.08); if(u&&u.hum){ c.rotation.x=-.55; c.position.set(0,.02,-.012); } if(u) setHairTop(u,false); return; }
  if(type==='straw'){ const m=texMat('straw|'+col,fabTex('twill',col??0xb89a58)); part(CYL(.21,.22,.01,12),m,0,.075,0,h); const c=part(CYL(.08,.1,.1,10),m,0,.12,0,h); if(u) setHairTop(u,false); return; }
  if(type==='hood'){ const m=FM('hood|'+col,ragTex(col??0x2a2420,'h').map,{side:THREE.DoubleSide});
    // a closed crown with the face opening only below the forehead (the old one was open to the top of the skull)
    const c=part(G('hoodUp2',()=>mergeGeometries([new THREE.SphereGeometry(.135,12,3,0,Math.PI*2,0,Math.PI*.3).toNonIndexed(),new THREE.SphereGeometry(.135,12,5,Math.PI/2+.8,Math.PI*2-1.6,Math.PI*.3,Math.PI*.44).toNonIndexed()])),m,0,.012,-.016,h); c.scale.set(1.04,1.16,1.14);
    const tip=part(G('hoodTip',()=>new THREE.ConeGeometry(.06,.14,6)),m,0,.1,-.13,h); tip.rotation.x=-1.2; if(u) u.hairG.visible=false; return; }
  if(type==='helm'){ const m=FM('mlimb|'+(col??0x8a8c94),metalLimbTex(col??0x8a8c94));
    const c=part(G('helm',()=>new THREE.SphereGeometry(.125,10,8,0,Math.PI*2,0,Math.PI*.62)),m,0,.02,0,h); c.scale.set(1,1.15,1.1);
    const face=part(G('helmFace',()=>new THREE.CylinderGeometry(.118,.1,.14,10,1,true,-Math.PI*.55,Math.PI*1.1)),m,0,-.06,.005,h); face.scale.set(1,1,1.1);
    part(G('visor',()=>new THREE.BoxGeometry(.17,.016,.02)),new THREE.MeshBasicMaterial({color:new THREE.Color(0x4ac8ff).multiplyScalar(4)}),0,-.005,.128,h,false);
    const cr=part(G('crest',()=>new THREE.BoxGeometry(.02,.06,.22)),MC(0x6a1018),0,.15,-.01,h); if(u) u.hairG.visible=false; return; }
  if(type==='dhelm'){ const m=MAT.iron; // a dwarf war-cap : iron dome, rim, nose guard, two curled horns
    const c=part(G('dhelm',()=>new THREE.SphereGeometry(.122,10,6,0,Math.PI*2,0,Math.PI*.52)),m,0,.042,-.004,h); c.scale.set(1.02,1.05,1.1);
    const rim=part(G('dhrim',()=>new THREE.TorusGeometry(.122,.012,4,14)),MC(0x6a4a1a),0,.04,-.004,h); rim.rotation.x=Math.PI/2; rim.scale.set(1.04,1.12,1);
    part(G('dhnose',()=>new THREE.BoxGeometry(.02,.075,.016)),m,0,.008,.126,h);
    for(const s of[-1,1]){ const hn=part(G('dhorn',()=>{ const g=new THREE.ConeGeometry(.026,.2,6,3); g.translate(0,.1,0); const p=g.attributes.position; for(let i=0;i<p.count;i++){ const y=p.getY(i); p.setZ(i,p.getZ(i)-y*y*1.6); } g.computeVertexNormals(); return g; }),MC(0xd8cba8),s*.11,.078,-.01,h); hn.rotation.set(-.2,0,-s*1.05); }
    if(u) u.hairG.visible=false; return; }
  if(type==='balaclava'){
    const m=p?texMat('bala|'+p.fab[0],balaTex(p),{alpha:true}):texMat('bala|plain',balaTex({fab:['nylon']}),{alpha:true});
    const s=part(G('bala',()=>new THREE.SphereGeometry(.104,12,9)),m,0,0,.002,h); s.scale.set(.93,1.16,1.03);
    if(u) u.hairG.visible=false; return; }
}
// SDF pieces on a person
function wearPiece(g,p){
  const u=g.userData; if(!p) return; const f0=p.fab[0], f1=p.fab[1]||f0, f2=p.fab[2]||f1;
  const fm=f=>pieceMat('fab|'+f+'|c',fabTex(f,FABRICS[f].c,true),f);
  if(u.hum){ if(p.pat==='tuque'||p.pat==='balaclava'){ u.hairG.visible=true; buildHat(u.hat,p.pat,null,p,u); }
    if(p.pat==='hoodie'){ u.o={...u.o,top:'hoodie',hoodie:{fab:p.fab.slice(),no:p.no}}; u.skin.material=humBodyMat(u.o);
      if(!u.hood){ u.hood=part(G('hood',()=>new THREE.SphereGeometry(.13,10,6,0,Math.PI*2,0,Math.PI*.5)),fm(f2),0,-.015,-.125,u.chest); u.hood.rotation.x=-Math.PI/2; u.hood.scale.set(1.18,.85,.62);
        for(const s of[-1,1]){ const d=part(CYL(.004,.004,.09,4),MC(0xe8e2d6),s*.042,-.045,.118,u.chest,false); d.rotation.x=-.1; } } else u.hood.material=fm(f2); }
    if(p.r>=4&&!u.aura){ u.aura=new THREE.Mesh(G('aura',()=>new THREE.TorusGeometry(.42,.02,6,28)),new THREE.MeshBasicMaterial({color:new THREE.Color(RARITY[p.r].hex).multiplyScalar(2),transparent:true,opacity:.6,depthWrite:false})); u.aura.rotation.x=Math.PI/2; u.aura.position.y=.06; g.add(u.aura); }
    return; }
  if(p.pat==='tuque'||p.pat==='balaclava'){ u.hairG.visible=true; buildHat(u.hat,p.pat,null,p,u); }
  if(p.pat==='hoodie'){
    u.torso.material=pieceMat('hoodie|'+f0+'|'+f1+'|'+p.no,hoodieTex(p),f0);
    const sm=fm(f1); u.arms.forEach(a=>{ a.userData.up.material=sm; a.userData.fore.material=sm; a.userData.shoulder.material=sm; });
    if(!u.hood){ const zb=-.118*u.torso.scale.z/.66; u.hood=part(G('hood',()=>new THREE.SphereGeometry(.13,10,6,0,Math.PI*2,0,Math.PI*.5)),fm(f2),0,1.5,zb,u.body); u.hood.rotation.x=-Math.PI/2; u.hood.scale.set(.95*u.torso.scale.x/1.12,.8,.5);
      for(const s of[-1,1]){ const d=part(CYL(.004,.004,.09,4),MC(0xe8e2d6),s*.042,1.49,.112*u.torso.scale.z/.66,u.body,false); d.rotation.x=-.1; } }
    else u.hood.material=fm(f2); }
  if(p.r>=4&&!u.aura){ u.aura=new THREE.Mesh(G('aura',()=>new THREE.TorusGeometry(.42,.02,6,28)),new THREE.MeshBasicMaterial({color:new THREE.Color(RARITY[p.r].hex).multiplyScalar(2),transparent:true,opacity:.6,depthWrite:false})); u.aura.rotation.x=Math.PI/2; u.aura.position.y=.06; g.add(u.aura); }
}
// walk cycle + cloak + attack swing + hurt flinch
function animFolk(g,speed,dt,t){
  if(g.userData.hum) return animHuman(g,speed,dt,t);
  const u=g.userData; u.phase+=dt*(2.2+speed*1.45);
  const k=Math.min(1,speed/3.2), a=Math.sin(u.phase)*k*(.55+k*.15);
  u.legs[0].rotation.x=a; u.legs[1].rotation.x=-a;
  u.legs[0].userData.knee.rotation.x=Math.max(0,Math.sin(u.phase+1.4))*k*(.9+k*.4); u.legs[1].userData.knee.rotation.x=Math.max(0,Math.sin(u.phase+1.4+Math.PI))*k*(.9+k*.4);
  u.arms[0].rotation.x=-a*.75; u.arms[1].rotation.x=a*.75; u.arms[0].rotation.z=-.085; u.arms[1].rotation.z=.085;
  for(const A of u.arms) A.userData.elbow.rotation.x=-(.12+k*.55);
  const breathe=speed<.1?Math.sin(t*1.8+u.phase)*.006:0;
  u.body.position.y=Math.abs(Math.cos(u.phase))*k*.045+breathe; u.torso.scale.y=1+breathe*.6;
  u.body.rotation.set(0,0,0);
  if(u.hold){ u.arms[1].rotation.x=-.35; u.arms[1].userData.elbow.rotation.x=-.9; }
  if(u.swingT>0){ u.swingT-=dt; const p=1-u.swingT/u.swingD; // wind up then slash across
    const q=p<.3?p/.3:1-(p-.3)/.7; const s=p<.3?0:Math.min(1,(p-.3)/.25);
    u.arms[1].rotation.x=lerp(-2.6*q,.5,s*(1-q)); u.arms[1].rotation.z=lerp(.9,-.5,s); u.arms[1].userData.elbow.rotation.x=-.3*(1-s);
    u.body.rotation.y=lerp(.45,-.55,s)*(p<.3?q:1-Math.max(0,(p-.6)/.4)); }
  if(u.hurtT>0){ u.hurtT-=dt; u.body.rotation.x=-.25*Math.sin(Math.max(0,u.hurtT)/.3*Math.PI); }
  if(u.cloak) u.cloak.rotation.x=lerp(u.cloak.rotation.x,.08+k*.42+Math.sin(t*2.1+u.phase)*.035,Math.min(1,dt*6));
  if(u.hem) u.hem.rotation.x=Math.sin(u.phase*2)*k*.05;
}
// ---------- weapons
function makeShockBlade(){ const g=new THREE.Group();
  part(G('hilt',()=>new THREE.CylinderGeometry(.018,.02,.2,6)),MC(0x3a2618),0,0,0,g);
  part(G('wrap',()=>new THREE.CylinderGeometry(.022,.022,.12,6)),MC(0x7a6a50),0,.01,0,g);
  part(G('guard',()=>new THREE.BoxGeometry(.2,.03,.05)),MAT.iron,0,.11,0,g);
  const bl=part(G('bladeGeo',()=>{ const s=new THREE.Shape(); s.moveTo(-.035,0); s.lineTo(.04,0); s.lineTo(.05,.5); s.lineTo(.03,.82); s.lineTo(-.01,.9); s.lineTo(-.04,.6); s.closePath(); const e=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1}); e.translate(0,0,-.006); return e; }),SM({color:0x6a6a70,metalness:.7,roughness:.45,flatShading:true}),0,.12,0,g);
  const edge=part(G('edgeGeo',()=>{ const s=new THREE.Shape(); s.moveTo(.04,0); s.lineTo(.052,0); s.lineTo(.062,.5); s.lineTo(.04,.84); s.lineTo(-.005,.92); s.lineTo(.03,.82); s.lineTo(.05,.5); s.closePath(); return new THREE.ShapeGeometry(s); }),new THREE.MeshBasicMaterial({color:new THREE.Color(0x4ad8ff).multiplyScalar(3.2),side:THREE.DoubleSide}),0,.12,.008,g,false);
  const edge2=edge.clone(); edge2.position.z=-.008; g.add(edge2);
  g.userData.edge=[edge,edge2];
  for(let i=0;i<3;i++) part(G('bolt',()=>new THREE.CylinderGeometry(.008,.008,.03,5)),MC(0xb0a890),-.005,.25+i*.18,0,g,false).rotation.x=Math.PI/2;
  return g; }
// ---------- folk weapons : a goblin club, spear and staff, a dwarf axe and hammer (all built along +y from the grip)
function makeClub(){ const g=new THREE.Group(); part(G('club',()=>{ const c=new THREE.CylinderGeometry(.07,.025,.75,6,3); c.translate(0,.32,0); return jitter(c,.02); }),MC(0x4a3420),0,0,0,g);
  for(let i=0;i<6;i++){ const a=i*1.9; part(G('cspike',()=>new THREE.ConeGeometry(.012,.07,4)),MC(0x8a8478),Math.sin(a)*.06,.45+i*.04,Math.cos(a)*.06,g,false).rotation.set(Math.cos(a)*1.3,0,-Math.sin(a)*1.3); } return g; }
function makeSpear(){ const g=new THREE.Group(); part(G('spshaft',()=>new THREE.CylinderGeometry(.014,.018,1.7,5)),MC(0x5a4028),0,.35,0,g);
  part(G('sptip',()=>{ const c=new THREE.ConeGeometry(.04,.22,4); return c; }),MC(0x2a2630),0,1.3,0,g); part(G('spwrap',()=>new THREE.CylinderGeometry(.022,.022,.08,5)),MC(0x8a2a1a),0,1.16,0,g); return g; }
function makeStaff(){ const g=new THREE.Group(); part(G('stshaft',()=>jitter(new THREE.CylinderGeometry(.018,.024,1.5,5,4),.015)),MC(0x3a2a1a),0,.3,0,g);
  const orb=part(G('storb',()=>new THREE.IcosahedronGeometry(.07,0)),new THREE.MeshBasicMaterial({color:new THREE.Color(0xc070ff).multiplyScalar(3.2)}),0,1.12,0,g,false);
  for(let i=0;i<3;i++) part(G('stclaw',()=>new THREE.ConeGeometry(.012,.14,4)),MC(0x2a2018),Math.sin(i*2.1)*.05,1.08,Math.cos(i*2.1)*.05,g).rotation.set(Math.cos(i*2.1)*.5,0,-Math.sin(i*2.1)*.5); g.userData.orb=orb; return g; }
function makeAxe(){ const g=new THREE.Group(); part(G('axshaft',()=>new THREE.CylinderGeometry(.02,.024,.9,6)),MC(0x3a2618),0,.3,0,g);
  const bl=G('axblade',()=>{ const s=new THREE.Shape(); s.moveTo(0,-.1); s.quadraticCurveTo(.2,-.2,.24,0); s.quadraticCurveTo(.2,.2,0,.1); s.closePath(); const e=new THREE.ExtrudeGeometry(s,{depth:.016,bevelEnabled:false}); e.translate(0,0,-.008); return e; });
  part(bl,MAT.iron,.015,.66,0,g); part(bl,MAT.iron,-.015,.66,0,g).rotation.y=Math.PI; part(G('axrune',()=>new THREE.BoxGeometry(.05,.05,.04)),new THREE.MeshBasicMaterial({color:new THREE.Color(0xff8a2a).multiplyScalar(3)}),0,.66,0,g,false); return g; }
function makeHammer(){ const g=new THREE.Group(); part(G('hmshaft',()=>new THREE.CylinderGeometry(.022,.026,.8,6)),MC(0x3a2618),0,.25,0,g);
  part(G('hmhead',()=>new THREE.BoxGeometry(.24,.13,.13)),MAT.iron,0,.66,0,g); part(G('hmband',()=>new THREE.BoxGeometry(.06,.14,.14)),MC(0x8a6a2a),0,.66,0,g); return g; }
function makeHalberd(){ const g=new THREE.Group(); part(G('pole',()=>new THREE.CylinderGeometry(.018,.022,2.3,6)),MC(0x3a2618),0,.6,0,g);
  const ax=part(G('axe',()=>{ const s=new THREE.Shape(); s.moveTo(0,-.12); s.quadraticCurveTo(.26,-.16,.3,0); s.quadraticCurveTo(.26,.16,0,.12); s.closePath(); return new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}); }),MAT.iron,.01,1.58,-.006,g);
  part(G('spike',()=>new THREE.ConeGeometry(.03,.32,5)),MAT.iron,0,1.88,0,g);
  const coil=part(G('coil',()=>new THREE.TorusGeometry(.03,.008,4,10)),new THREE.MeshBasicMaterial({color:new THREE.Color(0x4ac8ff).multiplyScalar(3)}),0,1.45,0,g,false); coil.rotation.x=Math.PI/2;
  return g; }
// ---------- fewer draw calls : inside a rig, merge the still parts that share a node and a material
// (anything the animation or the outfits refer to through userData is left alone)
function compactRig(root){
  const keep=new Set([root]); const addRef=v=>{ if(!v) return; if(v.isObject3D) keep.add(v); else if(Array.isArray(v)) v.forEach(addRef); };
  root.traverse(o=>{ for(const k in o.userData) addRef(o.userData[k]); });
  const nodes=[]; root.traverse(o=>nodes.push(o)); let saved=0;
  for(const node of nodes){
    const leaves=node.children.filter(c=>c.isMesh&&!c.isInstancedMesh&&!c.isSkinnedMesh&&c.children.length===0&&!keep.has(c)&&!Array.isArray(c.material)&&Object.keys(c.userData).length===0&&c.visible);
    const by=new Map(); for(const m of leaves){ const k=m.material.uuid+'|'+m.castShadow+'|'+m.receiveShadow+'|'+m.renderOrder+'|'+m.frustumCulled; if(!by.has(k)) by.set(k,[]); by.get(k).push(m); }
    for(const list of by.values()){ if(list.length<2) continue;
      const geos=list.map(m=>{ m.updateMatrix(); let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone(); g.applyMatrix4(m.matrix); for(const a of Object.keys(g.attributes)) if(a!=='position'&&a!=='normal'&&a!=='uv') g.deleteAttribute(a); if(!g.attributes.uv) g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2)); if(!g.attributes.normal) g.computeVertexNormals(); g.morphAttributes={}; return g; });
      const merged=mergeGeometries(geos,false); if(!merged) continue;
      const mm=new THREE.Mesh(merged,list[0].material); mm.castShadow=list[0].castShadow; mm.receiveShadow=list[0].receiveShadow; mm.renderOrder=list[0].renderOrder; mm.frustumCulled=list[0].frustumCulled;
      for(const m of list) node.remove(m); node.add(mm); saved+=list.length-1; } }
  return saved; }
// far version of a person : the whole rig frozen and merged, one mesh per material (used past ~24 m)
function makeImpostor(g){
  const keepRot=g.rotation.y, keepPos=g.position.clone(); g.rotation.y=0; g.position.set(0,0,0); g.updateMatrixWorld(true);
  const by=new Map();
  g.traverse(o=>{ if(!o.isMesh||o===g.userData.far) return; let p=o; while(p&&p!==g){ if(!p.visible) return; p=p.parent; } if(o.material.transparent&&o.material.depthWrite===false) return;
    let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
    for(const a of Object.keys(geo.attributes)) if(a!=='position'&&a!=='normal'&&a!=='uv') geo.deleteAttribute(a);
    if(!geo.attributes.uv) geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2)); geo.morphAttributes={};
    const k=o.material.uuid; if(!by.has(k)) by.set(k,{m:o.material,list:[]}); by.get(k).list.push(geo); });
  const far=new THREE.Group(); for(const {m,list} of by.values()){ const mg=mergeGeometries(list,false); if(mg) far.add(new THREE.Mesh(mg,m)); }
  g.rotation.y=keepRot; g.position.copy(keepPos); g.updateMatrixWorld(true); far.visible=false; return far; }
function setLOD(g,lod){ const u=g.userData; if(u.hum){ u.lod=lod; return; } if(u.lod===lod) return; u.lod=lod;
  if(lod&&!u.far){ u.far=makeImpostor(g); g.add(u.far); }
  for(const c of g.children){ if(c===u.far) continue; if(lod){ c.userData._v=c.visible; c.visible=false; } else if(c.userData._v!==undefined){ c.visible=c.userData._v; } }
  if(u.far) u.far.visible=lod; }
function dropImpostor(g){ const u=g.userData; if(!u.far) return; const was=u.lod; setLOD(g,false); g.remove(u.far); u.far.children.forEach(m=>m.geometry.dispose()); u.far=null; u.lod=undefined; if(was) setLOD(g,true); }

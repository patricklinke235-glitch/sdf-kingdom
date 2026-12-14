// ===================== 03 ACTORS : semi-realistic people (PS2-style) + cars
const _geo={};
const G=(k,f)=>_geo[k]||(_geo[k]=f());
// cylinder whose front (+z) sits at u=.5 of the texture
const CYL=(rt,rb,h,seg=12,open=false)=>G(`c|${rt}|${rb}|${h}|${seg}|${open}`,()=>new THREE.CylinderGeometry(rt,rb,h,seg,1,open,Math.PI,Math.PI*2));
function part(geo,mat,x,y,z,p,shadow=true){ const m=new THREE.Mesh(geo,typeof mat==='number'?MC(mat):mat); m.position.set(x,y,z); m.castShadow=shadow; m.receiveShadow=false; p.add(m); return m; }
function torsoGeo(female){ return G('torso'+(female?'f':'m'),()=>{ const R=female?[.172,.162,.14,.142,.156,.162,.158,.124,.064]:[.17,.16,.15,.158,.17,.18,.178,.138,.07]; return new THREE.LatheGeometry(R.map((r,i)=>new THREE.Vector2(r,i*.58/(R.length-1))),18,Math.PI,Math.PI*2); }); }
const SHOE_C=[0x1e1e1e,0xd8d4cc,0x5a3a24,0x2a2f3a,0x8a1f1f];

// o: {skin,shirt,pants,shoes,hair,hairStyle,hat,hatC,build,female,top,bottom,inner,eye,beard,age,chain,shades,gang}
function makePerson(o={}){
  const g=new THREE.Group(); const u=g.userData; u.o=o;
  const female=!!o.female, big=o.build==='big', thin=o.build==='thin';
  const sx=(female?1.0:1.12)*(big?1.18:thin?.92:1), sz=big?.86:.66;
  const body=new THREE.Group(); g.add(body); u.body=body;
  const skin=MC(o.skin), shirtM=texMat('shirt|'+[o.top,o.shirt,o.inner,o.print].join(),shirtTex(o)), sleeveM=texMat('sleeve|'+[o.top,o.shirt].join(),sleeveTex(o)), pantsM=texMat('pants|'+[o.bottom,o.pants].join(),pantsTex(o));
  const shoeM=MC(o.shoes??0x1e1e1e), soleM=MC(0xcfc9be);
  const shortsLegs=o.bottom==='shorts'||o.bottom==='jorts';
  // pelvis + legs
  const pelvis=part(CYL(.15,.148,.16,14),pantsM,0,.97,0,body); pelvis.scale.set(sx,1,sz); u.pelvis=pelvis;
  const legs=[];
  for(const s of[-1,1]){
    const L=new THREE.Group(); L.position.set(s*.088*sx,.93,0); body.add(L);
    const th=part(CYL(.074*(big?1.15:1),.056,.45),pantsM,0,-.225,0,L);
    const knee=new THREE.Group(); knee.position.y=-.45; L.add(knee);
    const sh=part(CYL(.054,.04,.43),shortsLegs?skin:pantsM,0,-.215,0,knee);
    const shoe=part(G('shoe',()=>new RoundedBoxGeometry(.1,.075,.25,2,.03)),shoeM,0,-.442,.045,knee);
    part(G('sole',()=>new THREE.BoxGeometry(.104,.02,.255)),soleM,0,-.47,.045,knee,false);
    L.userData={th,sh,knee}; legs.push(L);
  }
  // torso
  const torso=part(torsoGeo(female),shirtM,0,1.0,0,body); torso.scale.set(sx,1,sz); u.torso=torso;
  // arms
  const arms=[], hands=[];
  const longSl=['long','jacket','plaid','hoodie','camo','track'].includes(o.top);
  for(const s of[-1,1]){
    const A=new THREE.Group(); A.position.set(s*(.15*sx+.012),1.47,0); A.rotation.z=s*.085; body.add(A);
    const shoulder=part(G('shoulder',()=>new THREE.SphereGeometry(.057,12,8)),o.top==='tank'?skin:sleeveM,-s*.008,.004,0,A); shoulder.scale.set(1.12,1,1.08);
    const up=part(CYL(.05,.043,.29),longSl?sleeveM:skin,0,-.145,0,A);
    const sleeve=o.top==='tank'||longSl?null:part(CYL(.064,.059,.15,12,true),sleeveM,0,-.07,0,A);
    const elbow=new THREE.Group(); elbow.position.y=-.29; A.add(elbow);
    const fore=part(CYL(.042,.033,.26),longSl?sleeveM:skin,0,-.13,0,elbow);
    const hand=new THREE.Group(); hand.position.y=-.27; elbow.add(hand);
    part(G('hand',()=>new RoundedBoxGeometry(.055,.1,.032,2,.014)),skin,0,-.04,0,hand); part(G('thumb',()=>new THREE.BoxGeometry(.018,.045,.02)),skin,-s*.03,-.02,.012,hand,false);
    A.userData={up,fore,sleeve,elbow,hand,shoulder}; arms.push(A); hands.push(hand);
  }
  part(CYL(.047,.052,.11),skin,0,1.6,0,body);
  // head
  const head=new THREE.Group(); head.position.y=1.725; body.add(head); u.head=head;
  const skull=part(G('skull',()=>new THREE.SphereGeometry(.1,24,18)),texMat('face|'+[o.skin,o.hair,o.hairStyle,o.eye,o.beard,o.female,o.age].join(),faceTex(o)),0,0,0,head); skull.scale.set(.9,1.15,1); u.skull=skull;
  const nose=part(G('nose',()=>new THREE.CylinderGeometry(.004,.013,.046,4,1)),skin,0,-.016,.094,head,false); nose.rotation.x=-.3; nose.scale.set(.9,1,.85);
  for(const s of[-1,1]){ const e=part(G('ear',()=>new THREE.SphereGeometry(.03,8,6)),skin,s*.088,-.005,-.006,head,false); e.scale.set(.35,1,.7); }
  const hairG=new THREE.Group(); head.add(hairG); u.hairG=hairG; buildHair(hairG,o);
  const hat=new THREE.Group(); head.add(hat); u.hat=hat;
  if(o.hat) buildHat(hat,o.hat,o.hatC,null,u);
  const bag=new THREE.Group(); body.add(bag); u.bag=bag;
  if(o.chain){ const ch=part(G('chain',()=>new THREE.TorusGeometry(.085,.007,6,22)),new THREE.MeshPhongMaterial({color:0xd8b040,shininess:80,specular:0x886622}),0,1.5,.035*sz/.66,body,false); ch.rotation.x=1.25; ch.scale.set(sx*.9,1,1); }
  if(o.shades){ const sm=new THREE.MeshPhongMaterial({color:0x0c0c0e,shininess:90,specular:0x666666}); for(const s of[-1,1]) part(G('lens',()=>new THREE.BoxGeometry(.04,.02,.008)),sm,s*.031,.008,.101,head,false); part(G('bridge',()=>new THREE.BoxGeometry(.1,.006,.006)),sm,0,.014,.101,head,false); }
  Object.assign(u,{legs,arms,hands,phase:Math.random()*6,punchT:0,base:{shirt:o.shirt,pants:o.pants}});
  return g;
}
function hairMat(o,style){ return texMat('hairm|'+o.hair+'|'+style,hairTex(o.hair??0x2a1d14,style)); }
function buildHair(h,o){
  h.clear(); const st=o.hairStyle||'short'; if(st==='bald') return;
  const hm=hairMat(o,st==='afro'?'afro':'s');
  const top=(m)=>{ m.userData.top=true; return m; };
  if(st==='afro'){ const a=top(part(G('afro',()=>new THREE.SphereGeometry(.128,16,12,0,Math.PI*2,0,Math.PI*.62)),hm,0,.03,-.02,h)); a.rotation.x=-.5; a.scale.set(1,1,1.02); return; }
  const shell=top(part(G('hshell',()=>new THREE.SphereGeometry(.1,18,10,0,Math.PI*2,0,Math.PI*.44)),hm,0,.006,-.004,h)); shell.scale.set(.97,1.2,1.07); shell.rotation.x=-.34;
  if(st==='long'){ const b=part(G('hlong',()=>new RoundedBoxGeometry(.19,o.female?.26:.18,.04,2,.015)),hm,0,o.female?-.11:-.07,-.083,h); b.rotation.x=.12; for(const s of[-1,1]){ const sd=part(G('hside',()=>new RoundedBoxGeometry(.03,.16,.07,2,.01)),hm,s*.088,-.04,-.03,h); } }
  if(st==='bun') top(part(G('bun',()=>new THREE.SphereGeometry(.042,10,8)),hm,0,.085,-.085,h));
  if(st==='spiky') for(let i=0;i<6;i++){ const k=top(part(G('spike',()=>new THREE.ConeGeometry(.022,.055,5)),hm,(i%3-1)*.035,.11,(Math.floor(i/3)-.5)*.05,h)); k.rotation.z=(i%3-1)*.4; }
  if(st==='mohawk'){ const m=top(part(G('mohawk',()=>new THREE.BoxGeometry(.028,.07,.2)),hm,0,.11,-.015,h)); m.rotation.x=.2; }
}
function setHairTop(u,vis){ u.hairG.children.forEach(m=>{ if(m.userData.top) m.visible=vis; }); }
function plainTuqueTex(col,part){ return ctex(`ptuque|${col}|${part}`,256,part==='cuff'?48:128,(g,W,H)=>{ drawFabric(g,0,0,W,H,'cotton',col); drawFabric(g,0,0,W,H,'knit',null);
  if(part==='cuff'){ g.fillStyle='rgba(0,0,0,.2)'; g.fillRect(0,0,W,3); g.fillRect(0,H-3,W,3); g.fillStyle='#efe9df'; g.fillRect(W/2-15,H*.22,30,H*.56); drawSDF(g,W/2,H*.5,H*.42,'#2b2926',1.5); } }); }
// hats. p = an SDF piece (or null for ordinary hats)
function buildHat(h,type,col,p,u){
  h.clear(); u=u||h.parent?.parent?.parent?.userData;
  if(type==='tuque'){
    const crownM=p?pieceMat('tq|'+p.fab[0],tuqueTex(p,'crown'),p.fab[0]):texMat('ptq|'+col,plainTuqueTex(col??0xb3261e,'crown'));
    const cuffM=p?pieceMat('tqc|'+p.fab[0],tuqueTex(p,'cuff'),p.fab[0]):texMat('ptqc|'+col,plainTuqueTex(col??0xb3261e,'cuff'));
    const crown=part(G('tqcrown',()=>new THREE.SphereGeometry(.108,22,12,Math.PI,Math.PI*2,0,Math.PI*.5)),crownM,0,.04,-.006,h); crown.scale.set(.96,1.22,1.06);
    const cuff=part(CYL(.1,.104,.05,22,true),cuffM,0,.045,-.004,h); cuff.scale.set(.96,1,1.07);
    if(u) setHairTop(u,false); return; }
  if(type==='balaclava'){
    const m=p?texMat('bala|'+p.fab[0],balaTex(p),{alpha:true}):texMat('bala|plain',balaTex({fab:['nylon']}),{alpha:true});
    const s=part(G('bala',()=>new THREE.SphereGeometry(.104,24,16)),m,0,0,.002,h); s.scale.set(.93,1.16,1.03);
    const nm=p?pieceMat('fab|'+p.fab[0]+'|c',fabTex(p.fab[0],FABRICS[p.fab[0]].c,true),p.fab[0]):MC(0x222222);
    part(CYL(.056,.068,.12,14,true),nm,0,-.14,0,h);
    if(u) u.hairG.visible=false; return; }
  if(u) setHairTop(u,false);
  if(type==='cap'){ const c=mute(col??0x2d3436), m=texMat('cap|'+c,fabTex('cotton',c));
    const cr=part(G('capcrown',()=>new THREE.SphereGeometry(.106,18,10,0,Math.PI*2,0,Math.PI*.46)),m,0,.026,-.004,h); cr.scale.set(.94,1.1,1.04);
    const v=part(G('capbill',()=>new RoundedBoxGeometry(.14,.01,.09,1,.004)),m,0,.045,.1,h); v.rotation.x=.18; return; }
  if(type==='sunhat'){ const c=mute(col??0xd8c69a), m=texMat('straw|'+c,fabTex('twill',c)); part(CYL(.2,.2,.008,22),m,0,.07,0,h); part(CYL(.094,.1,.08,18),m,0,.11,0,h); return; }
  if(type==='fedora'){ const c=mute(col??0x2b2b2b), m=texMat('felt|'+c,fabTex('fleece',c)); part(CYL(.165,.165,.008,22),m,0,.075,0,h); part(CYL(.082,.094,.095,18),m,0,.125,0,h); part(CYL(.097,.097,.022,18),MC(0x151515),0,.088,0,h); return; }
}
// show an SDF piece on a person (clean fabric + the SDF mark)
function wearPiece(g,p){
  const u=g.userData; if(!p) return; const f0=p.fab[0], f1=p.fab[1]||f0, f2=p.fab[2]||f1;
  const fm=f=>pieceMat('fab|'+f+'|c',fabTex(f,FABRICS[f].c,true),f);
  if(p.pat==='tuque'||p.pat==='balaclava'){ u.hairG.visible=true; buildHat(u.hat,p.pat,null,p,u); }
  if(p.pat==='hoodie'){
    u.torso.material=pieceMat('hoodie|'+f0+'|'+f1+'|'+p.no,hoodieTex(p),f0);
    const sm=fm(f1); u.arms.forEach(a=>{ a.userData.up.material=sm; a.userData.fore.material=sm; a.userData.shoulder.material=sm; if(a.userData.sleeve) a.userData.sleeve.visible=false; });
    if(!u.hood){ const zb=-.118*u.torso.scale.z/.66; u.hood=part(G('hood',()=>new THREE.SphereGeometry(.13,16,10,0,Math.PI*2,0,Math.PI*.5)),fm(f2),0,1.5,zb,u.body); u.hood.rotation.x=-Math.PI/2; u.hood.scale.set(.95*u.torso.scale.x/1.12,.8,.5);
      for(const s of[-1,1]){ const d=part(CYL(.004,.004,.09,5),MC(0xe8e2d6),s*.042,1.49,.112*u.torso.scale.z/.66,u.body,false); d.rotation.x=-.1; } }
    else u.hood.material=fm(f2); }
  if(p.pat==='shorts'){ u.legs.forEach((L,i)=>{ L.userData.th.material=pieceMat('shorts|'+f0+'|'+f1+'|'+i,shortsTex(p,i===1),f0); L.userData.sh.material=MC(u.o.skin); }); u.pelvis.material=fm(f1); }
  if(p.pat==='tote'){ u.bag.clear(); const sx=u.torso.scale.x; const b=part(G('tote',()=>new RoundedBoxGeometry(.3,.34,.05,2,.012)),pieceMat('tote|'+f0+'|'+f1+'|'+p.no,toteTex(p),f0),.215*sx+.05,1.0,.03,u.bag); b.rotation.y=Math.PI/2*.15;
    const st=part(G('strap',()=>new THREE.BoxGeometry(.03,.6,.012)),fm(f1),.13*sx+.03,1.33,.03,u.bag,false); st.rotation.z=.32; }
  if(p.r>=4&&!u.aura){ u.aura=new THREE.Mesh(G('aura',()=>new THREE.TorusGeometry(.42,.02,6,28)),new THREE.MeshBasicMaterial({color:RARITY[p.r].hex,transparent:true,opacity:.55})); u.aura.rotation.x=Math.PI/2; u.aura.position.y=.06; g.add(u.aura); }
}
function animPerson(g,speed,dt,t){
  const u=g.userData; u.phase+=dt*(2.2+speed*1.45);
  const k=Math.min(1,speed/3.2), a=Math.sin(u.phase)*k*(.55+k*.15);
  u.legs[0].rotation.x=a; u.legs[1].rotation.x=-a;
  u.legs[0].userData.knee.rotation.x=Math.max(0,Math.sin(u.phase+1.4))*k*(.9+k*.4); u.legs[1].userData.knee.rotation.x=Math.max(0,Math.sin(u.phase+1.4+Math.PI))*k*(.9+k*.4);
  u.arms[0].rotation.x=-a*.75; u.arms[1].rotation.x=a*.75;
  for(const A of u.arms) A.userData.elbow.rotation.x=-(.12+k*.55);
  const breathe=speed<.1?Math.sin(t*1.8+u.phase)*.006:0;
  u.body.position.y=Math.abs(Math.cos(u.phase))*k*.045+breathe; u.torso.scale.y=1+breathe*.6;
  u.head.rotation.x=speed>4?.08:0;
  if(u.punchT>0){ u.punchT-=dt; const q=Math.sin((1-u.punchT/.28)*Math.PI); u.arms[1].rotation.x=-1.55*q; u.arms[1].userData.elbow.rotation.x=-.1; u.body.rotation.y=-.35*q; }
  else u.body.rotation.y=0;
}

// ---------- cars
function makeCar(color,type='sedan'){
  const g=new THREE.Group(); const body=new THREE.Group(); g.add(body); g.userData.body=body;
  const van=type==='van', police=type==='police', minoune=type==='minoune';
  const L=van?5:4.4, W=2.05, H=van?1.15:.75;
  const paint=new THREE.MeshPhongMaterial({color:dirty(color,1.05),shininess:minoune?6:28,specular:0x222222});
  const glass=new THREE.MeshPhongMaterial({color:0x151b22,shininess:90,specular:0x667788});
  const lower=mk(new RoundedBoxGeometry(W,H,L,3,.16),paint,0,.55+H/2,0,body);
  if(van){ mk(new RoundedBoxGeometry(W-.06,1.15,L*.72,3,.16),paint,0,2.3,-.5,body);
    const ws=mk(new THREE.BoxGeometry(W-.2,.7,.08),glass,0,2.2,L*.5-.95,body); ws.rotation.x=-.25;
    for(const s of[-1,1]) mk(new THREE.BoxGeometry(.05,.55,2.2),glass,s*(W/2-.02),2.25,-.6,body);
    const sd=sign('SDF',1.6,.7,{bg:'#efe9df',fg:'#2b2926',font:'Tinos,"Times New Roman",serif',stretch:1.5}); for(const s of[-1,1]) place(sd.clone(),s*(W/2+.03),1.4,-.6,s*Math.PI/2,body);
  } else {
    mk(new RoundedBoxGeometry(W-.25,.66,L*.5,3,.14),paint,0,.55+H+.3,-.25,body);
    for(const s of[-1,1]) mk(new THREE.BoxGeometry(.05,.42,L*.42),glass,s*(W/2-.12),.55+H+.33,-.25,body);
    const fw=mk(new THREE.BoxGeometry(W-.5,.44,.05),glass,0,.55+H+.33,L*.25-.27,body); fw.rotation.x=-.35;
    const bw=mk(new THREE.BoxGeometry(W-.5,.42,.05),glass,0,.55+H+.33,-L*.25-.23,body); bw.rotation.x=.35;
  }
  const chrome=new THREE.MeshPhongMaterial({color:0x8a8a86,shininess:60,specular:0x999999});
  mk(new THREE.BoxGeometry(W+.05,.2,.22),minoune?MC(0x3a3a38):chrome,0,.6,L/2+.02,body); mk(new THREE.BoxGeometry(W+.05,.2,.22),minoune?MC(0x3a3a38):chrome,0,.6,-L/2-.02,body);
  const hl=[]; for(const s of[-1,1]){ hl.push(mk(new THREE.BoxGeometry(.38,.16,.06),LAMP,s*.65,.88,L/2+.02,body)); box(.36,.15,.05,MB(0x6a1414),s*.65,.9,-L/2-.03,body); }
  mk(new THREE.BoxGeometry(.5,.12,.02),MC(0xc8c2a8),0,.7,-L/2-.14,body);
  const wheels=[];
  for(const sx of[-1,1]) for(const sz of[-1,1]){
    const w=new THREE.Group(); w.position.set(sx*(W/2-.12),.42,sz*(L/2-.85)); body.add(w);
    const t=cyl(.42,.42,.3,0x161616,0,0,0,w,16); t.rotation.z=Math.PI/2; const hub=cyl(.2,.2,.32,minoune?0x5a5650:0x9a9ea4,0,0,0,w,10); hub.rotation.z=Math.PI/2;
    wheels.push(w);
  }
  if(minoune){ for(let i=0;i<7;i++){ const r=box(RS(.3,.8),RS(.15,.4),.03,0x6a3a1a,(rnd()<.5?-1:1)*(W/2+.01),.6+RS(0,.5),RS(-1.8,1.8),body); r.rotation.y=Math.PI/2; } mk(new RoundedBoxGeometry(.22,.5,1,1,.04),MC(0x8a9aa0),W/2-.05,1.0,.9,body); }
  if(police){ const bar=box(1.2,.14,.32,0x1a1a1a,0,.55+H+.7,-.25,body); const r=box(.55,.18,.3,MB(0xff2a2a),-.3,.1,0,bar), b=box(.55,.18,.3,MB(0x2a6bff),.3,.1,0,bar); g.userData.lights=[r,b];
    box(W+.02,.3,L*.5,0x141414,0,.85,0,body); const s=sign('POLICE',1.6,.4,{bg:'#e8e8e4',fg:'#111111',border:null}); for(const sx of[-1,1]) place(s.clone(),sx*(W/2+.04),1.05,0,sx*Math.PI/2,body); }
  Object.assign(g.userData,{wheels,hl,L,W});
  return g;
}

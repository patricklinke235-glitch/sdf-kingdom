// ===================== 06b BEASTS : Cinder Imps (small, quick, in packs, Blackwood) and the Bog Brute (huge, slow, the ruined tower on the Moor)
// skinned Quaternius models (decimated), 256 px darkened skins, glowing eyes, procedural PS2-style animation on their bones
const BEAST_MAT={};
function beastMat(kind,v){ const key=kind+v; if(BEAST_MAT[key]) return BEAST_MAT[key]; const imp=kind==='imp';
  const m=new THREE.MeshLambertMaterial({map:ktex(imp?`imp${v}.jpg`:`puglin${v}.jpg`,false),emissiveMap:ktex(imp?'imp_e.png':'puglin_e.png',false),emissive:new THREE.Color(imp?0xff6a1a:0x8aff3a),emissiveIntensity:imp?4:3});
  return BEAST_MAT[key]=m; }
const AXX=V3(1,0,0), AXY=V3(0,1,0), AXZ=V3(0,0,1), _bq1=new THREE.Quaternion(), _bq2=new THREE.Quaternion(), _bq3=new THREE.Quaternion();
const RIG_BONES=['pelvis','spine_01','spine_02','spine_03','neck_01','Head','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r','thigh_l','thigh_r','calf_l','calf_r'];
function makeBeast(kind,height,v=1){
  const inner=SkeletonUtils.clone(BEAST_SRC[kind]), g=new THREE.Group(); g.add(inner); let weapon=null;
  inner.traverse(o=>{ if(o.isSkinnedMesh){ o.material=beastMat(kind,v); o.castShadow=true; o.receiveShadow=false; o.frustumCulled=false;
    if(/Mace|Stick/.test(o.name)){ const si=o.geometry.attributes.skinIndex, sw=o.geometry.attributes.skinWeight; let b=0,w=0; for(let k=0;k<4;k++) if(sw.getComponent(0,k)>w){ w=sw.getComponent(0,k); b=si.getComponent(0,k); } weapon=o.skeleton.bones[b]; } } });
  inner.updateMatrixWorld(true); const box=new THREE.Box3().setFromObject(inner), s=height/(box.max.y-box.min.y); inner.scale.setScalar(s); inner.position.y=-box.min.y*s; inner.updateMatrixWorld(true);
  const B={}; inner.traverse(o=>{ if(o.isBone) B[o.name]=o; }); const rig={};
  for(const n of RIG_BONES){ const b=B[n]; if(!b) continue; const W0=b.getWorldQuaternion(new THREE.Quaternion()); rig[n]={b,L0:b.quaternion.clone(),W0,W0i:W0.clone().invert()}; }
  for(const sd of['l','r']){ const a=B['upperarm_'+sd], c=B['lowerarm_'+sd]; rig['side_'+sd]=a&&c?(Math.sign(c.getWorldPosition(V3()).x-a.getWorldPosition(V3()).x)||1):1; }
  let hand='r'; for(let b=weapon; b; b=b.parent) if(/_l$/.test(b.name)){ hand='l'; break; } else if(/_r$/.test(b.name)) break;
  Object.assign(g.userData,{rig,hand,inner,baseY:inner.position.y,phase:Math.random()*6,kind,armX:0,lean:0,hurtT:0,pose:'idle'});
  return g; }
// rotate a bone by q, expressed in the model's own axes (x = its left/right, y = up, z = forward), children follow
function setBone(r,n,q){ const e=r[n]; if(!e) return; e.b.quaternion.copy(e.L0).multiply(_bq3.copy(e.W0i).multiply(q).multiply(e.W0)); }
function animBeast(g,speed,dt,t){ const u=g.userData, r=u.rig, brute=u.kind==='brute';
  u.phase+=dt*(speed>.1?(brute?1.9:3.2)+speed*(brute?.7:.95):0); const k=Math.min(1,speed/(brute?2.6:4.5)), ph=u.phase;
  const br=Math.sin(t*(brute?1.5:2.6)+u.phase);
  for(const [sd,o] of [['l',0],['r',Math.PI]]){ const p=ph+o, a=Math.sin(p)*k*(brute?.55:.75);
    setBone(r,'thigh_'+sd,_bq1.setFromAxisAngle(AXX,-a-(brute?.12:.06))); setBone(r,'calf_'+sd,_bq1.setFromAxisAngle(AXX,Math.max(0,-Math.cos(p))*k*1.1+(brute?.2:.1))); }
  // arms : out of the T-pose, swinging against the legs; the weapon arm follows the attack pose
  const atkArm=u.pose==='wind'?-2.65:u.pose==='strike'?-.55:null;
  u.armX=lerp(u.armX,atkArm??0,Math.min(1,dt*(u.pose==='strike'?26:u.pose==='wind'?7:5)));
  for(const [sd,o] of [['l',0],['r',Math.PI]]){ const side=r['side_'+sd], p=ph+o; const weap=sd===u.hand;
    const swing=Math.sin(p)*k*.55+br*.04+(weap?u.armX:0), down=(brute?1.12:1.22)*(weap?1-Math.min(1,Math.abs(u.armX)/2.6)*.35:1);
    _bq1.setFromAxisAngle(AXZ,-side*down); _bq2.setFromAxisAngle(AXX,swing); setBone(r,'upperarm_'+sd,_bq2.multiply(_bq1));
    setBone(r,'lowerarm_'+sd,_bq1.setFromAxisAngle(AXY,-side*(.45+(weap&&u.pose==='wind'?.7:0)+Math.max(0,Math.sin(p))*k*.25))); }
  // body : hunched forward, breathes, leans into strikes, recoils when hit
  const leanT=u.pose==='wind'?-.2:u.pose==='strike'?.45:u.pose==='down'?1.15:0; u.lean=lerp(u.lean,leanT,Math.min(1,dt*(u.pose==='strike'?18:6))); u.hurtT=Math.max(0,u.hurtT-dt*3);
  setBone(r,'spine_01',_bq1.setFromAxisAngle(AXX,(brute?.16:.22)+br*.03+u.lean*.5-u.hurtT*.5));
  setBone(r,'spine_02',_bq1.setFromAxisAngle(AXX,u.lean*.5+k*.08));
  setBone(r,'Head',_bq1.setFromAxisAngle(AXX,-(brute?.1:.25)+Math.sin(t*.7+u.phase)*.06).multiply(_bq2.setFromAxisAngle(AXY,Math.sin(t*.45+u.phase*2)*.3*(1-k))));
  u.inner.position.y=u.baseY+Math.abs(Math.sin(ph))*k*(brute?.09:.06)-(brute?.08:.03); }

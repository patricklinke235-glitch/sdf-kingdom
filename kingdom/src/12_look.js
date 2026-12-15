// ===================== 12 LOOK : the old-PS2 materials and the round shadows (design document 00.10 and 16.2, step 0 of 00.6)
// "No normal maps, no PBR, no soft shadows. Round shadows under the characters and the creatures." Key F3 switches it, to compare with the old look.
const LOOK={on:!new URLSearchParams(location.search).has('modern'), mats:new WeakMap(), back:new WeakMap()};
const _plainOBC=THREE.Material.prototype.onBeforeCompile;   // a material with its own shader patch (the waving grass) is left alone
// a modern (PBR) material becomes a plain lit one : same picture and colours, no normal map, no roughness or metal. Made once and shared, like the original.
function ps2Mat(m){ let l=LOOK.mats.get(m); if(l) return l;
  l=new THREE.MeshLambertMaterial({map:m.map,vertexColors:m.vertexColors,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,side:m.side,
    transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,alphaMap:m.alphaMap,aoMap:m.aoMap,aoMapIntensity:m.aoMapIntensity,depthWrite:m.depthWrite,fog:m.fog,flatShading:m.flatShading,
    polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});
  // the colours stay the SAME objects, so a hit flash or a lit window changes both looks. Metal keeps a darker colour (it had almost no diffuse light)
  if(m.metalness>.05) l.color.copy(m.color).multiplyScalar(1-m.metalness*.6); else l.color=m.color;
  l.emissive=m.emissive; l.name=m.name; l.userData=m.userData;
  LOOK.mats.set(m,l); LOOK.back.set(l,m); return l; }
// the characters and the creatures : they get a round shadow and stop drawing into the shadow map
function lookActors(all){ const a=[player.g,...GUARDS]; for(const v of FOLK) a.push(v.g); for(const c of CREATURES) if(all||!c.dead&&(!c.wrap||c.wrap.visible)) a.push(c.g); for(const d of DWARVES) a.push(d.g); for(const n of DUNMERE.list) if(!n.off) a.push(n.g); return a; }
const BLOB=(()=>{ const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'), gr=x.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(0,0,0,.85)'); gr.addColorStop(.5,'rgba(0,0,0,.6)'); gr.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=gr; x.fillRect(0,0,64,64);
  const geo=new THREE.PlaneGeometry(1,1); geo.rotateX(-Math.PI/2);
  const mat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),color:0x000000,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  const m=new THREE.InstancedMesh(geo,mat,256); m.frustumCulled=false; m.renderOrder=1; m.count=0; scene.add(m); return m; })();
const _bm=new THREE.Matrix4(), _bq=new THREE.Quaternion(), _bs=new THREE.Vector3(), _bp=new THREE.Vector3(), _bb=new THREE.Box3();
function blobR(g){ let r=g.userData.blobR; if(r==null){ _bb.setFromObject(g); const w=Math.max(_bb.max.x-_bb.min.x,_bb.max.z-_bb.min.z); r=g.userData.blobR=clamp(isFinite(w)?w*.75:.65,.62,3.4); } return r; }
// some pieces are added to the world after the start (the town fills in while you play) : every 2 s, the new ones get the same materials
let _lookT=0;
function lookSweep(){ scene.traverse(o=>{ if(!o.isMesh) return; const m=o.material; if(m&&m.isMeshStandardMaterial&&m.onBeforeCompile===_plainOBC) o.material=ps2Mat(m); else if(Array.isArray(m)) o.material=m.map(x=>x&&x.isMeshStandardMaterial&&x.onBeforeCompile===_plainOBC?ps2Mat(x):x); }); }
function tickBlobs(raw=0){ if(!LOOK.on){ BLOB.count=0; return; } let n=0; _lookT-=raw; if(_lookT<=0){ _lookT=2; lookSweep(); }
  for(const g of lookActors()){ if(n>=256) break; if(!g||!g.parent||!g.visible) continue;
    g.getWorldPosition(_bp); if(_bp.distanceToSquared(camera.position)>70*70) continue;
    const r=blobR(g)*2; _bp.y=hAt(_bp.x,_bp.z)+.04; _bs.set(r,1,r); _bm.compose(_bp,_bq,_bs); BLOB.setMatrixAt(n++,_bm); }
  BLOB.count=n; BLOB.instanceMatrix.needsUpdate=true; }
function setLook(on){ LOOK.on=on;
  const swap=m=>{ if(!m) return m; if(on) return (m.isMeshStandardMaterial&&m.onBeforeCompile===_plainOBC)?ps2Mat(m):m; return LOOK.back.get(m)||m; };
  scene.traverse(o=>{ if(!o.isMesh) return; o.material=Array.isArray(o.material)?o.material.map(swap):swap(o.material); });
  for(const g of lookActors(true)) g&&g.traverse(o=>{ if(!o.isMesh||o===BLOB) return; if(o.userData.castKeep==null) o.userData.castKeep=o.castShadow; o.castShadow=on?false:o.userData.castKeep; });
  renderer.shadowMap.type=on?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;   // hard edges : no soft shadows
  scene.traverse(o=>{ if(!o.material) return; for(const m of [].concat(o.material)) m.needsUpdate=true; });
  if(!on) BLOB.count=0; }
setLook(LOOK.on);

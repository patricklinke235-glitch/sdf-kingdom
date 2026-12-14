// ===================== 03b KIT : Quaternius village pieces + bestiary monsters (free QAL packs), redone for a dark old-PS2 look
// low-poly (decimated in Blender), 256-512 px darkened textures, no normal maps, Lambert shading.
// If the files fail to load, the old procedural houses come back and the monsters stay away.
const KIT={}, KMAT={}, BEAST_SRC={}; let KIT_OK=false;
const _tl=new THREE.TextureLoader();
function ktex(f,repeat=true){ const t=_tl.load('assets/tex/'+f); t.colorSpace=THREE.SRGBColorSpace; t.flipY=false; if(repeat) t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=2; return t; }
const KL=(f,c=0xffffff)=>new THREE.MeshLambertMaterial({map:ktex(f),color:c});
// lit window panes : a fire or a candle somewhere inside, a curtain, a shape moving past. glTF UVs : v=0 is the top
function paneTex(v){ const t=canvasTex(64,128,(g,W,H)=>{ const pal=[['#fff0c4','#ff9a3a','#3a1206'],['#ffd8a0','#d85a1a','#2a0a04'],['#fff4d8','#ffb050','#4a2010']][v];
  const cx=W*(.3+.4*Math.random()), gr=g.createRadialGradient(cx,H*.78,2,cx,H*.66,H*.8); gr.addColorStop(0,pal[0]); gr.addColorStop(.4,pal[1]); gr.addColorStop(1,pal[2]); g.fillStyle=gr; g.fillRect(0,0,W,H);
  g.fillStyle='rgba(20,6,2,.55)'; g.fillRect(0,0,W,H*.16); if(v!==1){ g.fillStyle='rgba(70,14,10,.7)'; g.beginPath(); g.moveTo(0,0); g.lineTo(W*.32,0); g.quadraticCurveTo(W*.12,H*.5,W*.22,H); g.lineTo(0,H); g.fill(); }
  if(v===2){ g.fillStyle='rgba(18,6,2,.75)'; g.beginPath(); g.ellipse(W*.62,H*.5,W*.13,W*.15,0,0,7); g.fill(); g.fillRect(W*.45,H*.58,W*.34,H*.42); }
  g.fillStyle='rgba(25,10,4,.6)'; g.fillRect(0,H*.9,W,H*.1); });
  t.flipY=false; t.needsUpdate=true; return t; }
try{
  const ld=new GLTFLoader();
  const [kv,ki,kp]=await Promise.all(['kit_village','imp','puglin'].map(n=>ld.loadAsync('assets/'+n+'.glb')));
  kv.scene.updateMatrixWorld(true);
  for(const root of kv.scene.children){ const parts=[]; let maxY=-9;
    root.traverse(o=>{ if(!o.isMesh) return; const g=o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.computeBoundingBox(); maxY=Math.max(maxY,g.boundingBox.max.y); parts.push({g,m:(o.material.name||'').replace(/\.\d+$/,'')}); });
    KIT[root.name]={parts,maxY}; }
  BEAST_SRC.imp=ki.scene; BEAST_SRC.brute=kp.scene;
  // plaster : cream / soot-ochre / cold grey. tiles : old rust / moss / slate
  Object.assign(KMAT,{ MI_WoodTrim:KL('wood.jpg'), MI_WoodTrim_Wear:KL('wood.jpg',0xc8beb4), MI_Brick:KL('brick.jpg'), MI_UnevenBrick:KL('ubrick.jpg'), MI_RockTrim:KL('rock.jpg'),
    plaster:[KL('plaster.jpg',0xe8dccb),KL('plaster.jpg',0xb09c80),KL('plaster.jpg',0x949cae)],
    tiles:[KL('tiles.jpg',0xa87868),KL('tiles.jpg',0x74906a),KL('tiles.jpg',0x7884a4)],
    glassLit:[0,1,2].map(v=>{ const t=paneTex(v); return glowMat(0x201008,0xffffff,1.55,{map:t,emissiveMap:t}); }), glassDark:new THREE.MeshLambertMaterial({color:0x0b0f18}) });
  KMAT.MI_Plaster=KMAT.plaster[0]; KMAT.MI_RoundTiles=KMAT.tiles[0]; KMAT.MI_WindowGlass=KMAT.glassDark;
  KIT_OK=true;
}catch(e){ console.warn('SDF kit failed to load, using the procedural houses',e); }
// put one kit piece in a frame (merged into the static batches like everything else)
function kitPut(fr,name,x,y,z,ry=0,over=null,shadow=true){ const k=KIT[name]; if(!k){ console.warn('no kit piece',name); return 0; } const m=fr.local(x,y,z,0,ry,0);
  for(const p of k.parts) sPush(p.g,(over&&over[p.m])||KMAT[p.m]||KMAT.MI_WoodTrim,m,shadow); return k.maxY; }

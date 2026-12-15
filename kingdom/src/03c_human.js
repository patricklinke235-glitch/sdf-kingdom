// ===================== 03c HUMANS : every person is a Quaternius base body (CC0) moved by the Universal Animation Library (CC0),
// redone as an old PS2 character : ~3.8k triangles, ONE 512 px skin per person with the clothes PAINTED on it at load
// (from baked position / normal / ambient-occlusion maps : folds, seams, stubble, wrinkles, scars, dirt), smooth Lambert shading.
// Hair, eyes, hats, hoods and weapons are rigid pieces carried by the bones. If anything fails, the old folk come back.
const HUM={clips:{},tex:{},mat:{},hairMat:{}}; let HUM_OK=false;
const HUM_LOWER=/^(root|pelvis|thigh_|calf_|foot_|ball_)/;
const HUM_V={walk:1.45,jog:3.6,run:6.4};
const HUM_EYES={m:{l:[.0338,1.6985,.0696],r:[-.0338,1.6985,.0696],hmin:[-.089,1.578,-.107],hmax:[.089,1.811,.116]},
                f:{l:[.0345,1.6559,.0631],r:[-.0345,1.6559,.0631],hmin:[-.088,1.538,-.112],hmax:[.088,1.767,.111]}};
async function humPixels(f){ const b=await (await fetch('assets/'+f)).blob(); const bm=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const c=document.createElement('canvas'); c.width=bm.width; c.height=bm.height; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(bm,0,0); return g.getImageData(0,0,c.width,c.height).data; }
function humPrep(sex,gl,maps,skin){
  const H={scene:gl.scene,parts:{},rest:{},restInv:{},L:{}}; const sc=gl.scene; sc.updateMatrixWorld(true);
  const bones={}; sc.traverse(n=>{ if(n.isBone) bones[n.name]=n; });
  for(const n in bones){ H.rest[n]=bones[n].matrixWorld.clone(); H.restInv[n]=H.rest[n].clone().invert(); }
  const bp=n=>new THREE.Vector3().setFromMatrixPosition(H.rest[n]);
  const st=[]; sc.traverse(n=>{ if(n.isMesh&&!n.isSkinnedMesh) st.push(n); });
  for(const m of st){ const g=m.geometry.clone(); g.applyMatrix4(H.restInv.Head.clone().multiply(m.matrixWorld)); H.parts[m.name]={g,mat:(m.material.name||'').replace(/\.\d+$/,'')}; m.parent.remove(m); }
  const E=HUM_EYES[sex];
  Object.assign(H.L,{yHip:bp('pelvis').y,yKnee:bp('calf_l').y,yAnkle:bp('foot_l').y,yNeck:bp('neck_01').y,yHead:bp('Head').y,yArm:bp('upperarm_l').y,zArm:bp('upperarm_l').z,
    xSh:bp('upperarm_l').x,xEl:bp('lowerarm_l').x,xWr:bp('hand_l').x,xThigh:bp('thigh_l').x,eye:[E.l,E.r],hmin:E.hmin,hmax:E.hmax});
  const N=512*512, F=()=>new Float32Array(N), P={X:F(),Y:F(),Z:F(),NX:F(),NY:F(),NZ:F(),AO:F(),SR:F(),SG:F(),SB:F()}; const idx=[];
  for(let i=0;i<N;i++){ const a=i*4, b=(i+N)*4, c=(i+2*N)*4; if(maps[a]===0&&maps[a+1]===0&&maps[a+2]===0) continue; idx.push(i);
    P.X[i]=maps[a]/127.5-1; P.Y[i]=maps[a+1]/127.5; P.Z[i]=maps[a+2]/255-.5; P.NX[i]=maps[b]/127.5-1; P.NY[i]=maps[b+1]/127.5-1; P.NZ[i]=maps[b+2]/127.5-1; P.AO[i]=maps[c]/255;
    P.SR[i]=skin[a]/255; P.SG[i]=skin[a+1]/255; P.SB[i]=skin[a+2]/255; }
  P.idx=Int32Array.from(idx);
  // mean skin tone on the chest : the painted detail is the texture divided by it
  let n=0, r=0, g=0, b=0; for(const i of P.idx){ const y=P.Y[i]; if(y>1.12&&y<1.4&&Math.abs(P.X[i])<.12&&P.NZ[i]>.4){ const l=P.SR[i]+P.SG[i]+P.SB[i]; if(l>.9){ r+=P.SR[i]; g+=P.SG[i]; b+=P.SB[i]; n++; } } }
  P.mR=r/n; P.mG=g/n; P.mB=b/n; H.P=P; return H; }
try{
  const ld=new GLTFLoader();
  const [gm,gf,ga]=await Promise.all(['hum_m','hum_f','hum_anim'].map(n=>ld.loadAsync('assets/'+n+'.glb')));
  const [mm,mf,sm,sf]=await Promise.all(['maps_m.png','maps_f.png','tex/hum_skin_m.jpg','tex/hum_skin_f.jpg'].map(humPixels));
  HUM.m=humPrep('m',gm,mm,sm); HUM.f=humPrep('f',gf,mf,sf);
  for(const c of ga.animations){
    const tr=c.tracks.filter(t=>{ const d=t.name.lastIndexOf('.'), b=t.name.slice(0,d), p=t.name.slice(d+1); if(p==='scale') return false; if(p==='position') return b==='pelvis'; return true; });
    HUM.clips[c.name]=new THREE.AnimationClip(c.name,c.duration,tr);
    HUM.clips[c.name+'_lo']=new THREE.AnimationClip(c.name+'_lo',c.duration,tr.filter(t=>HUM_LOWER.test(t.name)));
    HUM.clips[c.name+'_up']=new THREE.AnimationClip(c.name+'_up',c.duration,tr.filter(t=>!HUM_LOWER.test(t.name))); }
  HUM.hairTex=[null,ktex('hum_hair1.jpg',false),ktex('hum_hair2.jpg',false)];
  HUM.eyeMat=new THREE.MeshLambertMaterial({map:ktex('hum_eye.png',false)});
  HUM_OK=['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Sword_Attack','Roll','Hit_Chest'].every(n=>HUM.clips[n]);
}catch(e){ console.warn('SDF humans failed to load, using the old folk',e); }

// ---------- the painter : one texel at a time, in 3D (x side, y up, z forward), like painting straight on the model
function _hh(x,y,z){ let h=(x|0)*374761393+(y|0)*668265263+(z|0)*1440662683; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; }
function vn3(x,y,z){ const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z); let a=x-xi,b=y-yi,c=z-zi; a=a*a*(3-2*a); b=b*b*(3-2*b); c=c*c*(3-2*c);
  const h000=_hh(xi,yi,zi),h100=_hh(xi+1,yi,zi),h010=_hh(xi,yi+1,zi),h110=_hh(xi+1,yi+1,zi),h001=_hh(xi,yi,zi+1),h101=_hh(xi+1,yi,zi+1),h011=_hh(xi,yi+1,zi+1),h111=_hh(xi+1,yi+1,zi+1);
  const x0=h000+(h100-h000)*a, x1=h010+(h110-h010)*a, x2=h001+(h101-h001)*a, x3=h011+(h111-h011)*a; const y0=x0+(x1-x0)*b, y1=x2+(x3-x2)*b; return y0+(y1-y0)*c; }
const hcol=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255];
function segD(px,py,ax,ay,bx,by){ const dx=bx-ax, dy=by-ay, t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy))); const qx=ax+dx*t-px, qy=ay+dy*t-py; return [Math.sqrt(qx*qx+qy*qy),t]; }
function humSeed(s){ let h=1779033703; for(let i=0;i<s.length;i++){ h=Math.imul(h^s.charCodeAt(i),3432918353); h=h<<13|h>>>19; } return ()=>{ h=Math.imul(h^(h>>>16),2246822507); h=Math.imul(h^(h>>>13),3266489909); return ((h^=h>>>16)>>>0)/4294967296; }; }
let _sdfDecal=null;
function sdfDecal(){ if(_sdfDecal) return _sdfDecal; const c=document.createElement('canvas'); c.width=128; c.height=64; const g=c.getContext('2d');
  g.fillStyle='#fff'; g.font='bold 40px "Times New Roman",Tinos,serif'; g.textAlign='center'; g.textBaseline='middle'; g.save(); g.translate(64,33); g.scale(1,1.5); g.fillText('SDF',0,0); g.restore();
  const d=g.getImageData(0,0,128,64).data, a=new Float32Array(128*64); for(let i=0;i<a.length;i++) a[i]=d[i*4+3]/255; return _sdfDecal=a; }
// fabric weave / material look, as a brightness multiplier (plus a sheen added on top)
function fabLook(f,x,y,z,ny,nz,n){
  switch(f){
    case 'twill': return [1+.06*Math.sin((x*.8+y)*260+1.6*Math.sin(z*90))+.16*(n-.5),0];
    case 'cotton': return [1+.05*Math.sin(x*420)*Math.sin(y*420)+.12*(n-.5),0];
    case 'burlap': return [1+.17*Math.sin((x+z)*190)*Math.sin(y*190)+.34*(n-.5),0];
    case 'leather': case 'hide': return [1+.22*(vn3(x*38,y*38,z*38)-.5)+.12*(n-.5),.22*Math.pow(Math.max(0,ny*.7+nz*.3),5)];
    case 'denim': return [1+.09*Math.sin((x*.7+y)*330)+.14*(n-.5)+(nz>.4?.12*nz:0),0];
    case 'fleece': return [1+.1*(n-.5)+.05*(vn3(x*70,y*70,z*70)-.5),0];
    case 'corduroy': return [1+.13*Math.sin((x+z)*520),0];
    case 'nylon': return [1+.05*(n-.5),.35*Math.pow(Math.max(0,ny),6)+.12*Math.pow(Math.max(0,nz),5)];
    case 'flannel': { const a=Math.sin(x*70+z*70)>.55, b=Math.sin(y*70)>.55; return [(a&&b)?.62:(a||b)?.8:1.06,0]; }
    case 'fur': return [1+.36*(vn3(x*90,y*22,z*90)-.5)+.2*(vn3(x*230,y*60,z*230)-.5),0];
    case 'silk': return [1+.06*(n-.5),.4*Math.pow(Math.max(0,ny*.6+nz*.4),4)];
    case 'plate': { const band=((y*13.3)%1+1)%1; return [(.5+.95*Math.pow(Math.max(0,ny*.62+nz*.38),2.2))*(band<.07?.55:1)*(1+.08*(n-.5)),.25*Math.pow(Math.max(0,ny),12)]; }
    case 'mail': { const r=Math.sin(x*950+y*480)*Math.sin(y*950); return [(r>.25?1.25:.68)*(.7+.45*Math.max(0,ny*.6+nz*.4)),0]; }
    default: return [1+.1*(n-.5),0]; } }
const FOLDS={twill:1,cotton:1,burlap:1,denim:1,fleece:1,corduroy:1,nylon:1,flannel:1,silk:1,fur:.5,leather:.6,hide:.6};
function humKey(o){ return ['hum',o.female?'f':'m',o.skin,o.hair,o.hairStyle,o.beard,o.age,o.top,o.topC,o.fab,o.trim,o.belt,o.short,o.ragged,o.bottom,o.botC,o.feet,o.bootC,o.tabard,o.scar,o.dirt,o.cls,o.hoodie?o.hoodie.no+':'+o.hoodie.fab.join(','):''].join('|'); }
function paintHuman(o){
  const key=humKey(o); if(HUM.tex[key]) return HUM.tex[key];
  const sex=o.female?'f':'m', H=HUM[sex], P=H.P, L=H.L, R=humSeed(key);
  const {X,Y,Z,NX,NY,NZ,AO,SR,SG,SB}=P, iR=1/P.mR, iG=1/P.mG, iB=1/P.mB;
  const cv=document.createElement('canvas'); cv.width=cv.height=512; const cg=cv.getContext('2d'); const im=cg.createImageData(512,512), D=im.data;
  const sk=hcol(o.skin??0xd4a07a), hr=hcol(o.hair??0x2a1d14), age=o.age||0, fem=!!o.female;
  const top=o.top||'tunic', bot=o.bottom||'hose', feet=o.feet||'boots', hd=o.hoodie;
  const tC=hd?hcol(FABRICS[hd.fab[0]].c):hcol(o.topC??0x6a5a44), sC=hd?hcol(FABRICS[hd.fab[1]||hd.fab[0]].c):tC;
  const tF=hd?hd.fab[0]:top==='armor'?'plate':(o.fab||'twill'), sF=hd?(hd.fab[1]||hd.fab[0]):top==='armor'?'mail':tF;
  const bC=hcol(o.botC??(bot==='rags'?0x8a7450:0x4a3a2a)), bF=bot==='rags'?'burlap':bot==='armor'?'mail':'twill';
  const btC=hcol(o.bootC??0x2a1c12), beltC=hcol(o.belt??0x3a2414), trim=o.trim!=null?hcol(o.trim):null, tab=o.tabard!=null?hcol(o.tabard):null;
  const ragged=!!o.ragged, dirt=o.dirt??(bot==='rags'?.7:ragged?.55:o.cls==='mid'?.18:o.cls==='rich'?0:.1);
  const sl=hd?.985:top==='armor'?1.04:top==='bare'?-1:o.short?.36:top==='robe'?1.0:.955;
  const hemY=top==='tunic'?L.yHip-.25:top==='dress'?L.yAnkle+.1:top==='robe'?L.yAnkle+.05:top==='armor'?L.yHip-.12:hd?L.yHip-.04:9;
  const vDepth=top==='tunic'?.08:top==='dress'?.065:top==='robe'?.13:0;
  const collarY=top==='armor'?L.yNeck+.035:hd?L.yNeck-.004:L.yNeck-.022;
  const waistY=L.yHip+.07, shortsHem=L.yKnee+.14, bootTop=L.yAnkle+.23, armLen=L.xWr-L.xSh;
  const hasBelt=top==='tunic'||top==='robe'||top==='armor'||(top==='dress'&&o.belt!=null);
  const hairStyle=o.hairStyle||'short', scalpHair=hairStyle!=='bald', beard=fem?null:o.beard;
  const scar=o.scar?(()=>{ const s=R()<.5?0:1, e=L.eye[s]; return [e[0]+(R()-.3)*.02,e[1]+.045,e[0]-(R()-.5)*.03,e[1]-.05-.02*R()]; })():null;
  const dec=hd?sdfDecal():null, decC=hd?((tC[0]+tC[1]+tC[2])<1.1?[.92,.89,.83]:[.17,.16,.15]):null;
  const ex=L.eye[0][0], ey=L.eye[0][1], ez=L.eye[0][2];
  for(let k=0;k<P.idx.length;k++){ const i=P.idx[k];
    const x=X[i], y=Y[i], z=Z[i], ax=x<0?-x:x, nx=NX[i], ny=NY[i], nz=NZ[i], ao=AO[i];
    const arm=ax>L.xSh-.018&&y>L.yArm-.15, armT=(ax-L.xSh)/armLen, head=!arm&&y>L.yHead-.025, leg=!arm&&y<L.yHip+.005;
    const n=vn3(x*9,y*9,z*9);
    // skin, detail from the original painting, pushed a little
    let dr=SR[i]*iR, dg=SG[i]*iG, db=SB[i]*iB; dr=Math.min(1.22,Math.max(.5,1+(dr-1)*1.3)); dg=Math.min(1.22,Math.max(.5,1+(dg-1)*1.3)); db=Math.min(1.22,Math.max(.5,1+(db-1)*1.3));
    let r=sk[0]*dr, g=sk[1]*dg, b=sk[2]*db, cov=null, fab=null, edge=1, isSkin=true, sheen=0;
    // bottoms
    if(bot!=='none'&&!arm&&!head&&(leg||y<waistY)){ let lim=bot==='rags'?shortsHem+(vn3(x*34,y*34,z*34)-.5)*.06:L.yAnkle+.012; if(y>lim){ cov=bC; fab=bF; edge=Math.min(y-lim,waistY-y); } }
    // tops
    if(top!=='bare'){ let d=-1;
      if(arm){ if(armT<sl) d=(sl-armT)*armLen; }
      else if(!head){ let cy=collarY; if(vDepth&&z>0) cy-=Math.max(0,vDepth-ax*1.7); if(y<cy){ if(!leg) d=cy-y; else if(y>hemY) d=Math.min(cy-y,y-hemY); } }
      if(d>-1&&ragged) d+=(vn3(x*28,y*28,z*28)-.42)*.05;
      if(d>0){ cov=arm?sC:tC; fab=arm?sF:tF; edge=d; } }
    // tabard over armour
    if(tab&&!arm&&!head&&ax<.115&&y<L.yNeck-.06&&y>L.yHip-.3&&Math.abs(nx)<.75){ cov=tab; fab='twill'; edge=Math.min(.115-ax,L.yNeck-.06-y,y-(L.yHip-.3)); }
    // belt + buckle
    let metal=false;
    if(hasBelt&&!arm&&!leg&&y>L.yHip+.03&&y<L.yHip+.085){ cov=beltC; fab='leather'; edge=Math.min(y-L.yHip-.03,L.yHip+.085-y); if(z>0&&ax<.028){ cov=[.62,.5,.24]; metal=true; } }
    // boots
    if(!arm&&feet==='boots'&&y<bootTop){ cov=btC; fab='leather'; edge=bootTop-y; }
    if(!arm&&feet==='armor'&&y<L.yAnkle+.13){ cov=hcol(o.topC??0x7a7c84); fab='plate'; edge=L.yAnkle+.13-y; }
    if(cov){ isSkin=false; r=cov[0]; g=cov[1]; b=cov[2];
      const [m,sh]=fabLook(metal?'plate':fab,x,y,z,ny,nz,n); r*=m; g*=m; b*=m; sheen=sh;
      const fk=FOLDS[fab]||0;
      if(fk){ let f=-1;
        if(arm&&Math.abs(ax-L.xEl)<.065) f=Math.sin((ax-L.xEl)*150+n*4);
        else if(arm&&armT>sl-.22&&armT<sl-.03) f=Math.sin(ax*130+n*3)*.8;
        else if(leg&&Math.abs(y-L.yKnee)<.075) f=Math.sin((y-L.yKnee)*140+n*4);
        else if(leg&&z>0&&y>L.yHip-.24&&ax<.16) f=Math.sin(((L.yHip-y)+ax*.9)*85+n*3);
        else if(!arm&&!leg&&y>L.yHip+.085&&y<L.yHip+.17) f=Math.sin(x*95+n*3)*.8;
        else if(!arm&&!leg&&ax>.12&&y>L.yArm-.2&&y<L.yArm-.04) f=Math.sin((y-ax*.8)*110+n*3);
        if(f>0){ const c=1-.3*fk*Math.pow(f,6); r*=c; g*=c; b*=c; } else if(f>-1){ const c=1+.07*fk*Math.pow(-f,4); r*=c; g*=c; b*=c; } }
      // seams, hems, stitches
      if(edge<.006){ r*=.55; g*=.55; b*=.55; }
      else if(edge<.017){ r*=.9; g*=.9; b*=.9; if(edge>.009&&edge<.0115&&Math.sin((x+y+z)*1100)>.2){ r*=1.2; g*=1.2; b*=1.2; } if(trim&&fab!=='leather'){ r=trim[0]*1.1; g=trim[1]*1.1; b=trim[2]*1.1; sheen=.2*Math.max(0,ny); } }
      if(fab!=='plate'&&fab!=='mail'&&!arm&&Math.abs(nz)<.06&&Math.abs(nx)>.9){ r*=.72; g*=.72; b*=.72; }
      if(arm&&Math.abs(ax-L.xSh-.004)<.004){ r*=.65; g*=.65; b*=.65; }
      // boots : turned-down cuff, sole, laces
      if(fab==='leather'&&feet==='boots'&&!arm&&y<bootTop){ if(edge<.032&&edge>.006){ r*=1.18; g*=1.18; b*=1.18; } if(edge>.03&&edge<.036){ r*=.6; g*=.6; b*=.6; }
        if(y<.024){ r=g=b=.09; } else if(nz>.55&&y>L.yAnkle-.02&&y<bootTop-.04&&Math.abs(Math.sin((ax-L.xThigh)*260+y*260))<.22&&Math.abs(ax-L.xThigh)<.02){ r=g=b=.55; } }
      // the SDF hoodie : kangaroo pocket, ribbed cuffs + hem, the print
      if(hd){ if(!arm&&!leg&&z>0&&ax<.095&&y>L.yHip+.03&&y<L.yHip+.16&&(.095-ax<.005||L.yHip+.16-y<.005)){ r*=.6; g*=.6; b*=.6; }
        if((arm&&armT>sl-.06)||(!arm&&y<hemY+.05)){ const rib=Math.sin((arm?Math.atan2(y-L.yArm,z-L.zArm):Math.atan2(x,z))*(arm?24:90)); const c=rib>0?.86:1.04; r*=c; g*=c; b*=c; }
        if(dec&&!arm&&z>.04&&ax<.075&&y>L.yNeck-.2&&y<L.yNeck-.09){ const u=Math.floor((x+.075)/.15*127), v=Math.floor((1-(y-(L.yNeck-.2))/.11)*63); const a=dec[v*128+u]||0; if(a>0){ const w=a*(.75+.25*n); r+=(decC[0]-r)*w; g+=(decC[1]-g)*w; b+=(decC[2]-b)*w; } } }
    }
    else { // bare skin : face painting, scalp, dirty feet
      if(head){ for(let s=0;s<2;s++){ const e=L.eye[s], dx=x-e[0], dy=y-e[1], front=z>e[2]-.035; if(!front||dx*e[0]<-.0005&&Math.abs(dx)>.03) continue;
          const rr=Math.sqrt(dx*dx+dy*dy*1.6); if(rr<.03){ const c=1-.22*Math.pow(1-rr/.03,1.4); r*=c; g*=c; b*=c; }
          const adx=Math.abs(dx);
          if(adx<.017){ const dd=Math.abs(dy-.0105-.004*(1-(dx/.017)**2)); if(dd<.0022){ const c=1-.3*(1-dd/.0022); r*=c; g*=c; b*=c; } }
          if(adx<.026){ const by=.021+.0045*(1-(dx/.026)**2)-(dx*e[0]<0?.002:0), th=(fem?.0032:.0048)*(1-.45*(adx/.026)**2), dd=Math.abs(dy-by); if(dd<th){ const w=.8*Math.min(1,(th-dd)/.0012)*(.85+.3*(vn3(x*300,y*300,z*300)-.5)); r+=(hr[0]*.8-r)*w; g+=(hr[1]*.8-g)*w; b+=(hr[2]*.8-b)*w; } }
          if((age>0||!fem)&&adx<.016&&dy<-.012&&dy>-.024){ const c=age>1?.8:.9; r*=c; g*=c; b*=c; }
          if(age>1&&dx*e[0]>0&&adx>.022&&adx<.034&&Math.abs(dy)<.012&&Math.sin(dy*900+adx*200)>.6){ r*=.8; g*=.8; b*=.8; } }
        if(z>ez-.03){ const sx=x<0?-1:1, [dn]=segD(ax,y,.017,ey-.036,.031,ey-.074); if(dn<(age>1?.003:.0022)){ const c=fem?.88:age>1?.62:.74; r*=c; g*=c; b*=c; }
          if(ax>.035&&ax<.066&&y>ey-.042&&y<ey-.014){ const c=1+.13*Math.max(0,ny+.3); r*=c; g*=c; b*=c; }
          if(age>1&&ax<.045&&[.045,.056,.067].some(o2=>Math.abs(y-ey-o2-.0022*Math.sin(x*120))<.0013)){ r*=.74; g*=.74; b*=.74; } }
        // stubble / beard, painted (the full beard also gets its mesh)
        if(beard&&y<ey-.03-Math.max(0,.055-ax)*.25&&y>L.yNeck-.03&&z>-.03&&!(ax<.024&&y>ey-.086&&y<ey-.062)){ const dense=beard==='stubble'?.34:.8, sp=.8+.5*(vn3(x*260,y*260,z*260)-.5), edgeF=Math.min(1,(ey-.03-y)/.012);
          const w=dense*sp*edgeF*(.75+.5*(vn3(x*60,y*60,z*60)-.5)); r+=(hr[0]*.85-r)*w; g+=(hr[1]*.85-g)*w; b+=(hr[2]*.85-b)*w; }
        // scalp under the hair, or the bald shine
        const back=z<ez-.07&&y>ey-.02, scalp=y>ey+.066||back;
        if(scalp&&scalpHair){ const w=(hairStyle==='short'?.72:.9)*(back?1:Math.min(1,(y-ey-.066)/.009)), sp=.85+.3*(vn3(x*180,y*180,z*180)-.5); r+=(hr[0]-r)*w*sp; g+=(hr[1]-g)*w*sp; b+=(hr[2]-b)*w*sp; }
        else if(scalp){ const c=1+.18*Math.pow(Math.max(0,ny),8); r*=c; g*=c; b*=c; }
        // a scar : pale core, dark edges, old stitches
        if(scar&&z>ez-.03){ const [d,t]=segD(x,y,scar[0],scar[1],scar[2],scar[3]); if(d<.0028){ if(d<.0012){ r=r*.6+.4*.84; g=g*.6+.4*.6; b=b*.6+.4*.56; } else { const c=.78+.22*(d-.0012)/.0016; r*=c; g*=c*.97; b*=c*.97; } } }
        if(fem&&o.cls==='rich'&&ax<.022&&y>ey-.084&&y<ey-.064&&z>ez){ r*=1.15; g*=.82; b*=.84; }
      }
      if(feet==='bare'&&y<L.yAnkle+.18){ const w=Math.min(1,(L.yAnkle+.18-y)/.2)*(.5+.5*n); r*=1-.45*w; g*=1-.5*w; b*=1-.55*w; }
    }
    // grime
    if(dirt>0){ const dd=dirt*(.45*Math.max(0,1-y/1.1)+.75*vn3(x*6+3,y*6,z*6))-.38; if(dd>0){ const w=Math.min(.6,dd*1.1); r+=(.2-r)*w; g+=(.15-g)*w; b+=(.1-b)*w; } }
    // painted light : top light + ambient occlusion baked in (old PS2 skins carried their own shading)
    const lit=isSkin?(.58+.42*ao)*(.84+.24*ny+.05*nz)*.84:(.44+.56*ao)*(.8+.3*ny+.06*nz)*.95;
    r=r*lit+sheen; g=g*lit+sheen; b=b*lit+sheen;
    const o4=i*4; D[o4]=r>1?255:r<0?0:r*255; D[o4+1]=g>1?255:g<0?0:g*255; D[o4+2]=b>1?255:b<0?0:b*255; D[o4+3]=255; }
  cg.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(cv); t.flipY=false; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; t.needsUpdate=true; return HUM.tex[key]=t; }
function humBodyMat(o){ const k=humKey(o); return HUM.mat[k]||(HUM.mat[k]=new THREE.MeshLambertMaterial({map:paintHuman(o)})); }
function humHairMat(o,mat){ const old=(o.age||0)>1, k=mat+'|'+o.hair+'|'+old; if(HUM.hairMat[k]) return HUM.hairMat[k];
  const c=new THREE.Color(o.hair??0x2a1d14); if(old) c.lerp(new THREE.Color(0x9a968e),.6); c.multiplyScalar(1.7);
  return HUM.hairMat[k]=new THREE.MeshLambertMaterial({map:HUM.hairTex[mat==='MI_Hair_2'?2:1],color:c}); }
// a group on a bone, placed at a rest-pose model point, axes = the model's axes in the rest pose (or a given basis)
function humAttach(H,bones,bone,p,basis=null){ const g=new THREE.Group(); const m=new THREE.Matrix4().makeTranslation(p[0],p[1],p[2]); if(basis) m.multiply(basis); m.premultiply(H.restInv[bone]); m.decompose(g.position,g.quaternion,g.scale); bones[bone].add(g); return g; }
const HUM_HAIR={m:{short:'hair_buzzed',messy:'hair_simpleparted',long:'hair_long',afro:'hair_buzzed'},f:{long:'hair_long',bun:'hair_buns',braid:'hair_buns',short:'hair_buzzed'}};
function humDummyArm(){ const a=new THREE.Object3D(); a.userData={elbow:new THREE.Object3D(),up:new THREE.Object3D(),fore:new THREE.Object3D(),hand:new THREE.Object3D(),shoulder:new THREE.Object3D()}; return a; }
function makeHuman(o){
  const sex=o.female?'f':'m', H=HUM[sex], L=H.L;
  const g=new THREE.Group(), u=g.userData; u.o=o; u.hum=true; u.female=!!o.female;
  const body=new THREE.Group(); g.add(body); u.body=body;
  const sc=SkeletonUtils.clone(H.scene); body.add(sc);
  const bones={}; let skin=null; sc.traverse(n=>{ if(n.isBone) bones[n.name]=n; if(n.isSkinnedMesh) skin=n; });
  skin.material=humBodyMat(o); skin.castShadow=true; u.skin=skin; u.bones=bones;
  // build + a little height spread
  const hgt=o.hgt??(.955+Math.random()*.07), bld=o.build||'avg';
  const w=(o.female?{avg:.97,thin:.93,big:1.06,muscle:1}:{avg:.95,thin:.9,big:1.08,muscle:1})[bld]||1, dz=(bld==='big'?1.12:w);
  body.scale.set(w*hgt*(o.wide||1),hgt,dz*hgt*(o.deep||o.wide||1)); if(o.headS) bones.Head.scale.setScalar(o.headS);
  // head pieces : eyes + hair are rigid on the Head bone ; the head group matches the old hats' head size
  const eyes=new THREE.Mesh(H.parts.eyes.g,HUM.eyeMat); bones.Head.add(eyes);
  const hairG=new THREE.Group(); bones.Head.add(hairG); u.hairG=hairG;
  const hs=HUM_HAIR[sex][o.hairStyle||'short'];
  if(hs&&H.parts[hs]&&o.hairStyle!=='bald'){ const hm=new THREE.Mesh(H.parts[hs].g,humHairMat(o,H.parts[hs].mat)); hm.castShadow=true; hm.userData.top=!/long|buns/.test(hs); hairG.add(hm); }
  if(!o.female&&(o.beard==='full'||o.beard==='long')&&H.parts.hair_beard){ const bm=new THREE.Mesh(H.parts.hair_beard.g,humHairMat(o,H.parts.hair_beard.mat)); if(o.beard==='long') bm.scale.set(1.05,1.25,1.08); bones.Head.add(bm); }
  const mn=L.hmin, mx=L.hmax;
  const head=humAttach(H,bones,'Head',[0,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2]); head.scale.set((mx[0]-mn[0])/2/.09,(mx[1]-mn[1])/2/.115,(mx[2]-mn[2])/2/.1); u.head=head;
  const hat=new THREE.Group(); head.add(hat); u.hat=hat;
  u.chest=humAttach(H,bones,'spine_03',[0,L.yNeck-.03,0]);
  u.pelv=humAttach(H,bones,'pelvis',[0,L.yHip,0]);
  const bag=new THREE.Group(); u.chest.add(bag); u.bag=bag;
  // weapon sockets : like the old hands (y up the forearm, z forward), origin at the wrist
  const bR=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,-1,0),new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1));
  const bL=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,0,1));
  const hp=n=>new THREE.Vector3().setFromMatrixPosition(H.rest[n]).toArray();
  u.hands=[humAttach(H,bones,'hand_l',hp('hand_l'),bL),humAttach(H,bones,'hand_r',hp('hand_r'),bR)]; u.hands[1].rotateY(.6); u.hands[0].rotateY(-.6);
  u.arms=[humDummyArm(),humDummyArm()]; u.legs=[]; u.torso=new THREE.Object3D();
  // silhouettes the paint can't give : the tunic / dress hem, the rope belt, the guard's pauldrons
  const top=o.top||'tunic';
  if(top==='tunic'){ const h=part(CYL(.158,.205,.3,10,true),FM('sk|'+o.topC+'|'+(o.fab||'twill'),skirtTex(o.topC??0x6a5a44,o.fab||'twill',!!o.ragged),{alpha:!!o.ragged,side:THREE.DoubleSide}),0,-.105,0,u.pelv); h.scale.set(1.22,1,.92); u.hem=h; }
  if(top==='dress'||top==='robe'){ const h=part(CYL(.158,.33,.9,10,true),FM('skl|'+o.topC+'|'+(o.fab||'twill'),skirtTex(o.topC??0x6a5a44,o.fab||'twill',!!o.ragged),{alpha:!!o.ragged,side:THREE.DoubleSide}),0,-.42,0,u.pelv); h.scale.set(1.18,1,.95); u.hem=h; }
  if(o.bottom==='rags'){ const rope=part(G('rope',()=>new THREE.TorusGeometry(.15,.014,5,12)),MC(0x9a8458),0,.075,0,u.pelv); rope.rotation.x=Math.PI/2; rope.scale.set(1.2,.92,1);
    const kn=part(G('ropeEnd',()=>new THREE.CylinderGeometry(.01,.008,.14,4)),MC(0x9a8458),.05,.01,.135,u.pelv); kn.rotation.z=.25; }
  if(top==='armor'){ const pm=FM('mlimb|'+o.topC,metalLimbTex(o.topC)); for(const s of[-1,1]){ const sh=humAttach(H,bones,s>0?'upperarm_l':'upperarm_r',[s*(L.xSh+.035),L.yArm+.035,L.zArm]); const pd=part(G('pauldron',()=>new THREE.SphereGeometry(.1,7,4,0,Math.PI*2,0,Math.PI*.5)),pm,0,0,0,sh); pd.scale.set(1.15,.85,1.15); } }
  if(o.hat) buildHat(hat,o.hat,o.hatC,null,u);
  if(o.cloak!=null) addCloak(g,o.cloak,o.cloakTorn!==false);
  // animation : legs and upper body are separate layers, so a swing or a hit can play over walking
  const mxr=new THREE.AnimationMixer(sc); u.mixer=mxr;
  const ca=(n,once)=>{ const a=mxr.clipAction(HUM.clips[n]); if(once){ a.setLoop(THREE.LoopOnce); a.clampWhenFinished=true; } else a.time=Math.random()*a.getClip().duration; a.play(); a.enabled=false; a.setEffectiveWeight(0); return a; };
  u.act={iL:ca('Idle_Loop_lo'),wL:ca('Walk_Loop_lo'),jL:ca('Jog_Fwd_Loop_lo'),rL:ca('Sprint_Loop_lo'),
    iU:ca('Idle_Loop_up'),wU:ca('Walk_Loop_up'),jU:ca('Jog_Fwd_Loop_up'),rU:ca('Sprint_Loop_up'),
    hold:ca('Sword_Idle_up'),torch:ca('Idle_Torch_Loop_up'),talk:ca('Idle_Talking_Loop_up'),
    atk:ca(o.fist?'Punch_Jab_up':'Sword_Attack_up',1),hit:ca('Hit_Chest_up',1),roll:ca('Roll',1)};
  if(o.mortal&&HUM.clips.Death01) u.act.die=ca('Death01',1);
  if(o.hunch) u.hunch=o.hunch;
  Object.assign(u,{lw:[1,0,0,0],phase:Math.random()*6,swingT:0,hurtT:0,sx:1.12,sz:.66,rollW:0,atkW:0,hitW:0});
  animHuman(g,0,0,0);
  return g; }
// a death that plays once and stays down (goblins)
function humDie(g){ const u=g.userData; if(!u.act||!u.act.die) return; u.dieT=0; u.act.die.reset(); u.act.die.timeScale=1.15; }
function humRevive(g){ const u=g.userData; u.dieT=null; if(u.act&&u.act.die){ u.act.die.enabled=false; u.act.die.setEffectiveWeight(0); } }
// bend a bone forward around the model's own left axis (a goblin hunch), applied after the mixer
const _hq1=new THREE.Quaternion(), _hq2=new THREE.Quaternion(), _hv1=new THREE.Vector3();
function humBend(g,bone,ang){ if(!bone||!bone.parent) return; g.getWorldQuaternion(_hq1); _hv1.set(1,0,0).applyQuaternion(_hq1); bone.parent.getWorldQuaternion(_hq2); _hv1.applyQuaternion(_hq2.invert()).normalize(); bone.quaternion.premultiply(_hq1.setFromAxisAngle(_hv1,ang)); }
function humOnce(u,a,name,dur){ const A=u.act[a]; A.reset(); A.timeScale=A.getClip().duration/dur; u[name]=0; u[name+'D']=dur; }
function humEnv(t,d,fi,fo){ return t>=d?0:Math.min(1,t/fi,(d-t)/fo); }
function animHuman(g,speed,dt,t){
  const u=g.userData, A=u.act; let d=dt;
  if(u.swingT>0) u.swingT-=dt; if(u.hurtT>0) u.hurtT-=dt;
  if(u.lod){ u.acc=(u.acc||0)+dt; if(u.acc<.11) return; d=u.acc; u.acc=0; }
  if(u.dieT!=null){ u.dieT+=d; for(const k in A){ const w=k==='die'?1:0; A[k].enabled=w>0; A[k].setEffectiveWeight(w); } u.mixer.update(d); return; }
  // one-shots : the sword swing, a hit, the roll
  if(u.swingT>0&&(u.atkT==null||u.swingT>(u._sw||0)+.001)) humOnce(u,'atk','atkT',(u.swingD||.42)*1.55);
  u._sw=Math.max(0,u.swingT);
  if(u.hurtT>.2&&u.hitT==null) humOnce(u,'hit','hitT',.42);
  if(u.rollT>0&&u.rT==null) humOnce(u,'roll','rT',u.rollD||.5);
  if(u.rollT<=0&&u.rT!=null&&u.rT>(u.rollD||.5)) u.rT=null;
  let aw=0, hw=0, rw=0;
  if(u.atkT!=null){ u.atkT+=d; aw=humEnv(u.atkT,u.atkTD,.05,.16); if(u.atkT>=u.atkTD) u.atkT=null; }
  if(u.hitT!=null){ u.hitT+=d; hw=.75*humEnv(u.hitT,u.hitTD,.04,.18); if(u.hitT>=u.hitTD) u.hitT=null; }
  if(u.rT!=null){ u.rT+=d; rw=humEnv(u.rT,u.rTD,.04,.1); }
  // u.charge : the hero holds a charged hit. The punch clip is frozen near its start, the fist pulled back
  if(u.charge){ if(!u._ch){ u._ch=true; u.chW=0; A.atk.reset(); } A.atk.timeScale=0; A.atk.time=A.atk.getClip().duration*.14; u.chW=Math.min(1,u.chW+d*7); aw=u.chW; u.atkT=null; } else if(u._ch) u._ch=false;
  // locomotion blend + speed-matched playback
  // u.air : the hero is in a jump. There is no jump clip yet, so the flight part of the sprint stride (both feet off the ground, legs wide apart) is held, almost frozen
  if(u.air&&!u._air) A.rL.time=A.rU.time=A.rL.getClip().duration*.27; u._air=u.air;
  const s=u.air?HUM_V.run+1:speed; let w0=0,w1=0,w2=0,w3=0;
  if(s<.15) w0=1; else if(s<.6){ const k=(s-.15)/.45; w0=1-k; w1=k; } else if(s<2.3) w1=1; else if(s<HUM_V.jog){ const k=(s-2.3)/(HUM_V.jog-2.3); w1=1-k; w2=k; } else if(s<HUM_V.run){ const k=(s-HUM_V.jog)/(HUM_V.run-HUM_V.jog); w2=1-k; w3=k; } else w3=1;
  const lw=u.lw, kk=Math.min(1,d*(u.air?18:10)); lw[0]+=(w0-lw[0])*kk; lw[1]+=(w1-lw[1])*kk; lw[2]+=(w2-lw[2])*kk; lw[3]+=(w3-lw[3])*kk;
  const tsW=Math.min(1.7,Math.max(.6,s/HUM_V.walk)), tsJ=Math.min(1.5,Math.max(.75,s/HUM_V.jog)), tsR=u.air?.22:Math.min(1.4,Math.max(.8,s/HUM_V.run));
  const dirA=u.back?-1:1; // u.back : the hero backs away from a locked target, the same clips run backwards
  A.wL.timeScale=A.wU.timeScale=tsW*dirA; A.jL.timeScale=A.jU.timeScale=tsJ*dirA; A.rL.timeScale=A.rU.timeScale=tsR*dirA;
  const base=1-rw, ub=base*(1-aw)*(1-hw), mv=lw[1]+lw[2]+lw[3], hk=u.hold?.4:0;
  const set=(a,w)=>{ a.enabled=w>.002; a.setEffectiveWeight(w); };
  set(A.iL,lw[0]*base); set(A.wL,lw[1]*base); set(A.jL,lw[2]*base); set(A.rL,lw[3]*base);
  const idleU=lw[0]*ub;
  set(A.torch,u.guard?idleU:0); set(A.hold,(u.guard?0:u.hold?idleU:0)+mv*ub*hk); set(A.talk,!u.guard&&!u.hold&&u.talk?idleU:0); set(A.iU,!u.guard&&!u.hold&&!u.talk?idleU:0);
  set(A.wU,lw[1]*ub*(1-hk)); set(A.jU,lw[2]*ub*(1-hk)); set(A.rU,lw[3]*ub*(1-hk));
  set(A.atk,aw*base); set(A.hit,hw*base*(1-aw)); set(A.roll,rw);
  u.mixer.update(d);
  if(u.hunch){ humBend(g,u.bones.spine_02,u.hunch); humBend(g,u.bones.neck_01,-u.hunch*.6); }
  u.phase+=d*(2.2+s*1.45);
  const k=Math.min(1,s/3.2);
  if(u.cloak) u.cloak.rotation.x=lerp(u.cloak.rotation.x,.08+k*.42+Math.sin(t*2.1+u.phase)*.035,Math.min(1,d*6));
  if(u.hem) u.hem.rotation.x=Math.sin(u.phase*2)*k*.05;
}

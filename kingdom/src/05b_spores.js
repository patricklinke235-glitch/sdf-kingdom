// ===================== 05b SPORES : glowing spores drifting up through the Glimmerhollow (always, not only at night)
const SPORES=(()=>{ const N=900, pos=new Float32Array(N*3), col=new Float32Array(N*3), size=new Float32Array(N), alpha=new Float32Array(N), base=[];
  const pal=[0xd070ff,0xff70d0,0x60e0ff,0xb0a0ff,0xffc0ff];
  for(let i=0;i<N;i++){ let x,z,t=0; do{ x=RS(-190,-66); z=RS(-230,-108); t++; } while(hollowK(x,z)<.3&&t<30);
    const g=hAt(x,z); base.push([x,g,z,RS(0,12),RS(.25,.8),Math.random()*9]); const c=new THREE.Color(pal[i%pal.length]).multiplyScalar(RS(1.6,2.8)); col.set([c.r,c.g,c.b],i*3); size[i]=RS(.07,.2); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(col,3)); geo.setAttribute('size',new THREE.BufferAttribute(size,1)); geo.setAttribute('alpha',new THREE.BufferAttribute(alpha,1));
  const pts=new THREE.Points(geo,GLOWP.mat.clone()); pts.frustumCulled=false; scene.add(pts);
  return {update(t,dt,near){ pts.visible=near; if(!near) return; for(let i=0;i<N;i++){ const b=base[i]; b[3]+=dt*b[4]; if(b[3]>12) b[3]-=12; const y=b[1]+.3+b[3];
      pos[i*3]=b[0]+Math.sin(t*.3+b[5])*1.4+b[3]*.15; pos[i*3+1]=y; pos[i*3+2]=b[2]+Math.cos(t*.25+b[5])*1.4; alpha[i]=Math.min(1,b[3]*1.5)*Math.min(1,(12-b[3])*.4)*(.55+.45*Math.sin(t*2+b[5]*3)); }
    geo.attributes.position.needsUpdate=true; geo.attributes.alpha.needsUpdate=true; pts.material.uniforms.fogDensity.value=scene.fog.density; }}; })();

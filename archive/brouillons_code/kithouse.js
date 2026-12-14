// ---------- the kit house : Quaternius modular pieces on their 2 m grid, stone ground floor, plaster + timber above, round-tile roof
const KGLASS={Window_Wide_Round:'Window_Wide_Round1',Window_Thin_Round:'Window_Thin_Round1',Window_Wide_Flat:'Window_Wide_Flat1'};
function buildKitHouse(h){
  const y0=hAt(h.x,h.z), fr=new Frame(h.x,y0,h.z,h.ry);
  const sn=(v,a,b)=>clamp(2*Math.round((v-.2)/2),a,b), ok=(a,b)=>!!KIT['Roof_RoundTiles_'+a+'x'+b];
  let W=sn(h.w,4,14), D=sn(h.d,4,8), gf=W<=8&&rnd()<.6; // gf : the gable faces the street
  if(gf&&!ok(W,D)) gf=false;
  if(!gf&&!ok(D,W)) D=6;
  const fl=Math.max(1,h.fl), FH=3, top=fl*FH, low=h.wealth<=1&&h.z>40;
  const st=h.wealth>=3?2:h.wealth===2?(rnd()<.6?2:0):(rnd()<.45?1:0), pl=h.wealth>=2?(rnd()<.55?0:2):(rnd()<.6?1:0);
  const over={MI_Plaster:KMAT.plaster[pl],MI_RoundTiles:KMAT.tiles[st]}, litP=low?.55:.75;
  fr.box(W+.7,1.8,D+.7,MAT.rubble,0,-.75,0,2); // stone plinth : hides the slope
  const doorI=Math.floor(W/4); let door=0;
  for(let f=0;f<fl;f++){ const y=f*FH, g=f===0, stone=g&&h.wealth<3, base=stone?'Wall_UnevenBrick_':'Wall_Plaster_';
    const wins=g?['Window_Wide_Round','Window_Thin_Round','Window_Wide_Flat','Straight']:['Window_Wide_Round','Window_Thin_Round','Window_Wide_Flat','WoodGrid','Straight','Window_Thin_Round'];
    const segs=[]; for(let i=0;i<W/2;i++){ segs.push([-W/2+1+2*i,D/2,0,'F',i]); segs.push([-W/2+1+2*i,-D/2,Math.PI,'B',i]); }
    for(let j=0;j<D/2;j++){ segs.push([W/2,-D/2+1+2*j,Math.PI/2,'S',j]); segs.push([-W/2,-D/2+1+2*j,-Math.PI/2,'S',j]); }
    for(const [x,z,ry,side,i] of segs){
      if(g&&side==='F'&&i===doorI){ kitPut(fr,base+'Door_Round',x,y,z,ry,over); kitPut(fr,'Door_1_Round',x-.53,y,z,ry,{MI_WindowGlass:KMAT.glassLit}); door=x; continue; }
      let w=pickS(wins); if((side==='B'||side==='S')&&g&&rnd()<.5) w='Straight'; if(stone&&w==='WoodGrid') w='Straight';
      kitPut(fr,base+w,x,y,z,ry,over); if(KGLASS[w]) kitPut(fr,KGLASS[w],x,y,z,ry,{MI_WindowGlass:rnd()<litP?KMAT.glassLit:KMAT.glassDark},false); }
    const cor=stone?'Corner_Exterior_Brick':'Corner_Exterior_Wood';
    for(const [sx,sz,cr] of [[-1,1,0],[1,1,Math.PI/2],[1,-1,Math.PI],[-1,-1,-Math.PI/2]]) kitPut(fr,cor,sx*W/2,y,sz*D/2,cr,over); }
  // roof + gables + chimney
  let rise;
  if(gf){ rise=kitPut(fr,'Roof_RoundTiles_'+W+'x'+D,0,top,0,0,over); kitPut(fr,'Roof_Front_Brick'+W,0,top,D/2,0,over); kitPut(fr,'Roof_Front_Brick'+W,0,top,-D/2,Math.PI,over); }
  else { rise=kitPut(fr,'Roof_RoundTiles_'+D+'x'+W,0,top,0,Math.PI/2,over); kitPut(fr,'Roof_Front_Brick'+D,W/2,top,0,Math.PI/2,over); kitPut(fr,'Roof_Front_Brick'+D,-W/2,top,0,-Math.PI/2,over); }
  const cx=gf?-(W/2-1.1):W/4*(rnd()<.5?-1:1), cz=gf?-D/4:-(D/2-1.1), cy=top+rise*.25; kitPut(fr,'Prop_Chimney',cx,cy,cz,0,over);
  const sw=fr.world(cx,cy+3.1,cz); SMOKERS.push({x:sw.x,y:sw.y,z:sw.z,t:Math.random()*3});
  // a lantern by the door, a crate on the street side of poor houses
  const ls=door>=0?-1:1; lantern(fr,door+ls*.95,2.55,D/2+.38);
  if(h.wealth<=1&&rnd()<.5) kitPut(fr,'Prop_Crate',-ls*(W/2-.7),0,D/2+.8,RS(0,1.5),null);
  // the richest : a stone turret with a slate cone on a back corner
  if(h.wealth>=3){ const tx=W/2+.2, tz=-D/2-.2, R=1.25, H=top+2; fr.cyl(R,R,H,MAT.stoneW,tx,H/2,tz,10,2); fr.cyl(R+.15,R+.15,.3,MAT.stone,tx,H,tz,10,2); fr.cone(R+.35,4.2,MAT.slate,tx,H+2.1,tz,10,1.5);
    fr.box(.36,.7,.05,MAT.winLit,tx,H-1.2,tz+R+.02,0,0,0,0,false); const tw=fr.world(tx,0,tz); addSolid(tw.x,tw.z,R*2,R*2); }
  addSolid(h.x,h.z,W+.6,D+.6,h.ry,y0+top+rise);
  if(!TAVERN&&h.wealth===1&&Math.hypot(h.x-PLAZA.x,h.z-PLAZA.z)<34){ TAVERN=h; const sx=door+ls*2.1; const s=sign('THE DROWNED LANTERN',2.4,.6,{bg:'#2a1a10',fg:'#e8c878'}); s.position.copy(fr.world(sx,3.6,D/2+.75)); s.rotation.y=h.ry; scene.add(s);
    fr.box(.06,.06,1.0,MAT.iron,sx,4.05,D/2+.45,0); }
}

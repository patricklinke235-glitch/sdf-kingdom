// ===================== 99 START : always the last file. Everything above is loaded, so the loop can start
const nMerged=sFlush(); farCullScan(); console.log('kingdom ready · merged meshes',nMerged,'· lights',LIGHT_SRC.length,'· solids',SOLIDS.length);
// hooks for the browser console (F12) and for automatic tests :
//   __sdf.ev("code")   runs code inside the game            __sdf.play()   skips the title and the cards (or open the page with ?play)
//   __sdf.hold(true)   freezes the game                     __sdf.sim(n)   then plays n images of 1/60 s by hand, exactly
//   __sdf.draw()       draws the current image right now (a hidden browser tab does not draw by itself)
window.__sdf={ev:s=>eval(s),
  play(){ $('title').classList.add('off'); document.body.classList.remove('title'); $('cards').classList.remove('on'); GAME.state='play'; cam.yaw=player.h;
    cam.pos.set(player.pos.x-Math.sin(cam.yaw)*8,player.pos.y+5,player.pos.z-Math.cos(cam.yaw)*8); cam.look.copy(player.pos); renderGoals(); renderInv(); renderLife(); renderMoney(); },
  hold(on=true){ GAME.hold=!!on; },
  sim(n=1){ for(let i=0;i<n;i++) tick(STEP); return GAME.t; },
  draw(){ composer.render(); }};
BOOTED=true;
if(new URLSearchParams(location.search).has('play')) __sdf.play();
loop();

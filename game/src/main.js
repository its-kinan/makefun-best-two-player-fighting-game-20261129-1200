/* main.js — boot + fixed-timestep loop. Reads ?shot=<scene> for the
   deterministic screenshot mode; otherwise runs the playable game. */
(function () {
  'use strict';
  var CFG = window.FG_CONFIG;

  function boot() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    canvas.width = CFG.canvasWidth;
    canvas.height = CFG.canvasHeight;
    window.FG_INPUT.attach();
    var g = window.FG_GAME.newMatch();
    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    if (shot) window.FG_GAME.applyShot(g, shot);
    canvas.addEventListener('click', function () { g._click = true; });
    var frame = 0;
    var last = 0;
    function loop(ts) {
      requestAnimationFrame(loop);
      if (ts - last < 16) return; // ~60fps fixed step
      last = ts;
      frame++;
      window.FG_GAME.step(g);
      window.FG_GAME.draw(g, ctx, frame);
      window.FG_INPUT.endFrame();
    }
    requestAnimationFrame(loop);
    window.__FG_GAME__ = g; // play-test hook: drives assertions from the console
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

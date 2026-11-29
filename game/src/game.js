/* game.js — match state machine: title → intro → fight → round-end → ko →
   match-end. Owns the timer, rounds, hit-stop, shake, sparks and floaters. */
(function () {
  'use strict';
  var CFG = window.FG_CONFIG;
  var F = window.FG_FIGHTERS;
  var PH = window.FG_PHYSICS;
  var R = window.FG_RENDER;
  var IN = window.FG_INPUT;
  var AU = window.FG_AUDIO;

  function newMatch() {
    return {
      phase: 'title', // title | intro | fight | roundEnd | matchEnd
      phaseFrame: 0,
      round: 1,
      timer: CFG.roundTime,
      timerAcc: 0,
      p1: F.makeFighter(F.EMBER, 430, 1),
      p2: F.makeFighter(F.TIDE, 850, -1),
      hitStop: 0, shake: 0,
      sparks: [], floaters: [],
      winner: null, bannerText: '', bannerSub: '',
      rng: window.FG_RNG.makeRng(20261129),
      shot: null
    };
  }

  function resetRound(g) {
    g.p1 = F.makeFighter(F.EMBER, 430, 1);
    g.p2 = F.makeFighter(F.TIDE, 850, -1);
    g.p1.roundsWon = g._w1; g.p2.roundsWon = g._w2;
    g.timer = CFG.roundTime; g.timerAcc = 0;
    g.sparks = []; g.floaters = [];
    g.hitStop = 0; g.shake = 0;
  }

  function addSparks(g, x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = g.rng.range(0, Math.PI * 2);
      var sp = g.rng.range(2, 8);
      g.sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: g.rng.int(10, 22), maxLife: 22, size: g.rng.range(6, 16), rot: g.rng.range(0, 3), color: color });
    }
  }

  function addFloater(g, x, y, text, color) {
    g.floaters.push({ x: x, y: y, text: text, color: color || '#fff', life: 40 });
  }

  function startRound(g) {
    g._w1 = g.p1.roundsWon; g._w2 = g.p2.roundsWon;
    resetRound(g);
    g.phase = 'intro'; g.phaseFrame = 0;
    g.bannerText = 'ROUND ' + g.round;
    g.bannerSub = 'FIGHT!';
  }

  function endRound(g, winner, reason) {
    winner.roundsWon++;
    g._w1 = g.p1.roundsWon; g._w2 = g.p2.roundsWon;
    if (winner.roundsWon >= CFG.roundsToWin) {
      g.phase = 'matchEnd'; g.phaseFrame = 0;
      g.winner = winner;
      g.bannerText = winner.def.name + ' WINS!';
      g.bannerSub = 'Press R for a rematch — ' + winner.def.name + ' takes the rooftop crown';
      AU.ko();
    } else {
      g.phase = 'roundEnd'; g.phaseFrame = 0;
      g.bannerText = winner.def.name + ' TAKES ROUND ' + g.round;
      g.bannerSub = reason === 'time' ? 'Time up — more health wins the round' : 'K.O.!';
      AU.ko();
      g.round++;
    }
  }

  function step(g) {
    g.phaseFrame++;
    // Screenshot scenes are frozen tableaus: nothing advances, so sparks,
    // floaters and poses are exactly as staged when the shot is taken.
    var frozen = !!g.shot;
    if (!frozen) {
    // Particles always animate.
    for (var i = g.sparks.length - 1; i >= 0; i--) {
      var s = g.sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += 0.3; s.life--;
      if (s.life <= 0) g.sparks.splice(i, 1);
    }
    for (var j = g.floaters.length - 1; j >= 0; j--) {
      var fl = g.floaters[j];
      fl.y -= 1.2; fl.life--;
      if (fl.life <= 0) g.floaters.splice(j, 1);
    }
    if (g.shake > 0) g.shake *= 0.85;
    if (g.shake < 0.4) g.shake = 0;
    } // end !frozen particle/shake block

    if (g.phase === 'title') {
      if (frozen) return; // title shot: hold the title screen as staged
      if (IN.anyKey() || g._click) { g._click = false; g.round = 1; g.p1.roundsWon = 0; g.p2.roundsWon = 0; startRound(g); AU.round(); }
      return;
    }
    if (g.phase === 'intro') {
      if (g.phaseFrame === 1) AU.round();
      if (g.phaseFrame > 70) { g.phase = 'fight'; g.phaseFrame = 0; }
      return;
    }
    if (g.phase === 'roundEnd') {
      if (g.phaseFrame > 110) startRound(g);
      return;
    }
    if (g.phase === 'matchEnd') {
      if (IN.anyKey() || g._click) { g._click = false; g.round = 1; g.p1.roundsWon = 0; g.p2.roundsWon = 0; startRound(g); }
      return;
    }
    // Fight phase.
    if (frozen) return; // shot tableau: hold the staged pose and sparks
    if (g.hitStop > 0) { g.hitStop--; return; }
    g.timerAcc++;
    if (g.timerAcc >= 60) { g.timerAcc = 0; g.timer--; }
    var in1 = IN.readPlayer(CFG.controls.p1);
    var in2 = IN.readPlayer(CFG.controls.p2);
    var prevJump1 = g.p1.onGround, prevJump2 = g.p2.onGround;
    PH.stepFighter(g.p1, g.p2, in1, 1);
    PH.stepFighter(g.p2, g.p1, in2, 1);
    if (!prevJump1 && g.p1.onGround === false) AU.jump();
    if (!prevJump2 && g.p2.onGround === false) AU.jump();
    var ev1 = PH.resolveHit(g.p1, g.p2, g);
    var ev2 = PH.resolveHit(g.p2, g.p1, g);
    handleEvent(g, ev1); handleEvent(g, ev2);
    if (g.p2.hp <= 0) { endRound(g, g.p1, 'ko'); return; }
    if (g.p1.hp <= 0) { endRound(g, g.p2, 'ko'); return; }
    if (g.timer <= 0) {
      var w = g.p1.hp === g.p2.hp ? (g.p1.meter >= g.p2.meter ? g.p1 : g.p2) : (g.p1.hp > g.p2.hp ? g.p1 : g.p2);
      endRound(g, w, 'time');
    }
  }

  function handleEvent(g, ev) {
    if (!ev) return;
    if (ev.type === 'hit') {
      addSparks(g, ev.x, ev.y, '#ffd23e', 14);
      addSparks(g, ev.x, ev.y, '#ff7e3c', 8);
      addFloater(g, ev.x, ev.y - 30, '-' + ev.damage, '#ffd23e');
      AU.hit();
    } else if (ev.type === 'block') {
      addSparks(g, ev.x, ev.y, '#8cdcff', 10);
      addFloater(g, ev.x, ev.y - 30, 'BLOCK', '#8cdcff');
      AU.block();
    } else if (ev.type === 'ko') {
      addSparks(g, ev.x, ev.y, '#ff4d4d', 26);
      addSparks(g, ev.x, ev.y, '#ffd23e', 16);
      AU.heavy();
    }
  }

  // Deterministic screenshot scenes: fixed seeded state, no input needed.
  function applyShot(g, scene) {
    g.shot = scene;
    if (scene === 'title') { g.phase = 'title'; g.phaseFrame = 30; return; }
    g.phase = 'fight'; g.phaseFrame = 1; g.timer = 87;
    g.p1.x = 560; g.p2.x = 720; g.p1.y = g.p2.y = CFG.floorY;
    g.p1.facing = 1; g.p2.facing = -1;
    if (scene === 'fight') {
      g.p1.hp = 78; g.p2.hp = 64; g.p1.meter = 42; g.p2.meter = 58;
      g.p1.state = 'punch'; g.p1.attack = F.moveData(g.p1, 'punch'); g.p1.stateFrame = 6;
      g.p2.state = 'block'; g.p2.blocking = true; g.p2.crouching = true;
      addSparks(g, 660, 460, '#ffd23e', 18);
      addSparks(g, 660, 460, '#ff7e3c', 10);
      addFloater(g, 660, 415, '-6', '#ffd23e');
    } else if (scene === 'special') {
      g.p1.hp = 61; g.p2.hp = 88; g.p1.meter = 12; g.p2.meter = 74;
      g.p1.state = 'special'; g.p1.attack = F.moveData(g.p1, 'special'); g.p1.stateFrame = 15;
      g.p2.state = 'hit'; g.p2.stateFrame = 4; g.p2.flash = 6;
      addSparks(g, 700, 450, '#ffd23e', 26);
      addSparks(g, 700, 450, '#ff7e3c', 14);
      addFloater(g, 700, 400, '-16', '#ffd23e');
      g.shake = 6;
    } else if (scene === 'ko') {
      g.phase = 'matchEnd'; g.phaseFrame = 40;
      g.p1.hp = 34; g.p2.hp = 0; g.p1.roundsWon = 2; g.p2.roundsWon = 1;
      g.p2.state = 'ko'; g.p2.stateFrame = 20;
      g.winner = g.p1;
      g.bannerText = 'EMBER WINS!'; g.bannerSub = 'Press R for a rematch — EMBER takes the rooftop crown';
      addSparks(g, 720, 520, '#ff4d4d', 22);
      addSparks(g, 720, 520, '#ffd23e', 14);
    }
  }

  function draw(g, ctx, t) {
    ctx.save();
    if (g.shake > 0.5) ctx.translate(g.rng.range(-g.shake, g.shake), g.rng.range(-g.shake, g.shake));
    R.drawStage(ctx, t, g.rng);
    R.drawFighter(ctx, g.p2, t);
    R.drawFighter(ctx, g.p1, t);
    R.drawEffects(ctx, g);
    ctx.restore();
    R.drawHUD(ctx, g);
    if (g.phase === 'title') {
      // Banner rides high so the fighters stand clear beneath it.
      R.banner(ctx, 'EMBER vs TIDE', 'A two-player rooftop brawl — press ENTER or click to fight', '#ffd23e', 150);
      ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H special', 640, 312);
      ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 640, 336);
      ctx.restore();
    } else if (g.phase === 'intro') {
      R.banner(ctx, g.bannerText, g.bannerSub, '#ffd23e');
    } else if (g.phase === 'roundEnd') {
      R.banner(ctx, g.bannerText, g.bannerSub, '#ff9a5c');
    } else if (g.phase === 'matchEnd') {
      R.banner(ctx, g.bannerText, g.bannerSub, '#ffd23e');
    }
    if (g.phase !== 'title') R.drawControls(ctx, g);
  }

  window.FG_GAME = { newMatch: newMatch, step: step, draw: draw, applyShot: applyShot, startRound: startRound };
})();

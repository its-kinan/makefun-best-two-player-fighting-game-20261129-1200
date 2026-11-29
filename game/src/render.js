/* render.js — all canvas drawing: sunset rooftop-garden stage, the two
   fighters (vector art, distinct silhouettes), HUD, effects, screens.
   No external assets: every pixel is drawn from code. */
(function () {
  'use strict';
  var CFG = window.FG_CONFIG;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStage(ctx, t, rng) {
    // Sunset sky.
    var sky = ctx.createLinearGradient(0, 0, 0, CFG.floorY);
    sky.addColorStop(0, '#2b1055');
    sky.addColorStop(0.45, '#7597de');
    sky.addColorStop(0.72, '#ff7e5f');
    sky.addColorStop(1, '#feb47b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CFG.canvasWidth, CFG.floorY + 2);
    // Low sun.
    var sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
    sun.addColorStop(0, 'rgba(255,236,180,0.95)');
    sun.addColorStop(0.35, 'rgba(255,170,90,0.75)');
    sun.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(380, 220, 520, 500);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(640, 470, 62, 0, Math.PI * 2); ctx.fill();
    // Distant rooftops + pagoda silhouette.
    ctx.fillStyle = '#3a2b5e';
    ctx.fillRect(0, 500, 220, 100);
    ctx.fillRect(90, 452, 120, 60);
    ctx.fillRect(1060, 492, 220, 108);
    ctx.fillRect(1120, 440, 110, 60);
    ctx.fillStyle = '#2c2148';
    ctx.beginPath(); ctx.moveTo(330, 540); ctx.lineTo(430, 540); ctx.lineTo(430, 500); ctx.lineTo(380, 470); ctx.lineTo(330, 500); ctx.closePath(); ctx.fill();
    ctx.fillRect(356, 540, 48, 60);
    // Lantern strings.
    ctx.strokeStyle = 'rgba(40,20,60,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 120); ctx.quadraticCurveTo(320, 190, 640, 130); ctx.quadraticCurveTo(960, 190, 1280, 120); ctx.stroke();
    var lx = [120, 300, 480, 800, 980, 1160];
    for (var i = 0; i < lx.length; i++) {
      var ly = 120 + Math.sin(lx[i] / 640 * Math.PI) * 40 + 18;
      ctx.fillStyle = i % 2 ? '#ff5a4e' : '#ffb03a';
      ctx.beginPath(); ctx.ellipse(lx[i], ly, 16, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,120,0.9)';
      ctx.beginPath(); ctx.ellipse(lx[i], ly, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Floor: stone tiles with perspective lines.
    var fl = ctx.createLinearGradient(0, CFG.floorY, 0, CFG.canvasHeight);
    fl.addColorStop(0, '#6b4a8f'); fl.addColorStop(1, '#33204d');
    ctx.fillStyle = fl; ctx.fillRect(0, CFG.floorY, CFG.canvasWidth, CFG.canvasHeight - CFG.floorY);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 2;
    for (var gx = 0; gx <= CFG.canvasWidth; gx += 160) {
      ctx.beginPath(); ctx.moveTo(gx, CFG.floorY); ctx.lineTo(gx + (gx - 640) * 0.25, CFG.canvasHeight); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, 650); ctx.lineTo(CFG.canvasWidth, 650); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 690); ctx.lineTo(CFG.canvasWidth, 690); ctx.stroke();
    // Garden planters at the edges.
    ctx.fillStyle = '#4a2f6e'; ctx.fillRect(18, 566, 130, 34); ctx.fillRect(1132, 566, 130, 34);
    ctx.fillStyle = '#3f9e57';
    for (var p = 0; p < 5; p++) {
      ctx.beginPath(); ctx.ellipse(40 + p * 22, 560, 12, 22, (p - 2) * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(1150 + p * 22, 560, 12, 22, (p - 2) * 0.25, 0, Math.PI * 2); ctx.fill();
    }
    // Drifting embers (seeded positions, time-based drift).
    for (var e = 0; e < 26; e++) {
      var ex = (rng.range(0, CFG.canvasWidth) + t * (12 + e)) % CFG.canvasWidth;
      var ey = 80 + ((e * 67 + t * 9) % 480);
      ctx.fillStyle = 'rgba(255,' + (140 + (e % 5) * 18) + ',60,' + (0.25 + (e % 3) * 0.15) + ')';
      ctx.beginPath(); ctx.arc(ex, ey, 2 + (e % 3), 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawFighter(ctx, f, t) {
    var d = f.def;
    var dir = f.facing;
    var flash = f.flash > 0;
    var body = flash ? '#ffffff' : d.body;
    var dark = flash ? '#eeeeee' : d.dark;
    var light = flash ? '#ffffff' : d.light;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(dir, 1);
    // A knocked-out fighter lies flat on the floor.
    if (f.state === 'ko') {
      ctx.translate(0, -14);
      ctx.rotate(-1.35);
    }
    var crouch = f.crouching ? 0.62 : 1;
    var bob = f.state === 'walk' ? Math.sin(f.walkPhase) * 3 : Math.sin(t * 0.09) * 1.5;
    var h = d.height * crouch;
    var air = f.onGround ? 0 : -30;
    ctx.translate(0, air + bob * 0.4);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, -air + 4, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
    // Tail (Ember) / crest feathers (Tide) behind body.
    if (d.id === 'ember') {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(-34, -h * 0.55, 26, 12, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.ellipse(-48, -h * 0.5, 12, 8, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    // Legs.
    ctx.strokeStyle = dark; ctx.lineWidth = 13; ctx.lineCap = 'round';
    var legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
    ctx.beginPath(); ctx.moveTo(-6, -h * 0.45); ctx.lineTo(-10 + legSwing, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -h * 0.45); ctx.lineTo(12 - legSwing, 0); ctx.stroke();
    // Torso.
    ctx.fillStyle = body;
    rr(ctx, -24, -h * 0.92, 48, h * 0.52, 14); ctx.fill();
    ctx.fillStyle = light;
    rr(ctx, -14, -h * 0.88, 28, h * 0.34, 10); ctx.fill();
    // Head.
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(6, -h * 0.98, 22, 0, Math.PI * 2); ctx.fill();
    if (d.id === 'ember') {
      // Fox ears.
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.moveTo(-8, -h * 0.98 - 14); ctx.lineTo(-2, -h * 0.98 - 34); ctx.lineTo(6, -h * 0.98 - 16); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(12, -h * 0.98 - 16); ctx.lineTo(20, -h * 0.98 - 36); ctx.lineTo(26, -h * 0.98 - 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.moveTo(-4, -h * 0.98 - 16); ctx.lineTo(-1, -h * 0.98 - 28); ctx.lineTo(4, -h * 0.98 - 17); ctx.closePath(); ctx.fill();
      // Snout.
      ctx.fillStyle = d.skin;
      ctx.beginPath(); ctx.ellipse(24, -h * 0.98 + 4, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1a0d08'; ctx.beginPath(); ctx.arc(33, -h * 0.98 + 3, 3.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Heron crest + long beak.
      ctx.strokeStyle = d.accent; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-8, -h * 0.98 - 14); ctx.quadraticCurveTo(-26, -h * 0.98 - 34, -40, -h * 0.98 - 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, -h * 0.98 - 16); ctx.quadraticCurveTo(-18, -h * 0.98 - 36, -30, -h * 0.98 - 30); ctx.stroke();
      ctx.fillStyle = '#ffb03a';
      ctx.beginPath(); ctx.moveTo(24, -h * 0.98 - 2); ctx.lineTo(52, -h * 0.98 + 4); ctx.lineTo(24, -h * 0.98 + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = d.accent;
      ctx.beginPath(); ctx.ellipse(4, -h * 0.98 - 20, 16, 5, -0.3, 0, Math.PI * 2); ctx.fill();
    }
    // Eye (determined, white + pupil; closed line when blocking).
    if (f.blocking) {
      ctx.strokeStyle = '#1a0d08'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(8, -h * 0.98 - 4); ctx.lineTo(18, -h * 0.98 - 4); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(14, -h * 0.98 - 5, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1a0d08'; ctx.beginPath(); ctx.arc(16, -h * 0.98 - 5, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    // Arms — pose by state.
    drawArms(ctx, f, d, body, dark, light);
    // Block shield.
    if (f.blocking) {
      ctx.strokeStyle = 'rgba(140,220,255,0.9)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(52, -h * 0.55, 34, -1.2, 1.2); ctx.stroke();
      ctx.fillStyle = 'rgba(140,220,255,0.18)';
      ctx.beginPath(); ctx.arc(52, -h * 0.55, 34, -1.2, 1.2); ctx.fill();
    }
    ctx.restore();
  }

  function drawArms(ctx, f, d, body, dark, light) {
    var h = d.height * (f.crouching ? 0.62 : 1);
    var m = f.attack;
    var ext = 0, lift = 0;
    if (m && f.stateFrame >= m.startup && f.stateFrame < m.startup + m.active) {
      ext = m.kind === 'kick' ? 0 : 1;
      lift = m.kind === 'special' ? -30 : -6;
    } else if (m) {
      ext = 0.45; lift = -10;
    }
    ctx.strokeStyle = body; ctx.lineWidth = 12; ctx.lineCap = 'round';
    if (f.state === 'kick' && m) {
      // Extended leg for the kick.
      ctx.strokeStyle = dark; ctx.lineWidth = 13;
      var reach = m.reach * 0.72;
      ctx.beginPath(); ctx.moveTo(6, -h * 0.4); ctx.lineTo(6 + reach, -h * 0.42 - lift); ctx.stroke();
      ctx.fillStyle = d.accent;
      ctx.beginPath(); ctx.arc(6 + reach, -h * 0.42 - lift, 8, 0, Math.PI * 2); ctx.fill();
    }
    // Front arm (punch extension) + rear arm guard.
    var fx = 18 + ext * (m ? m.reach * 0.55 : 0);
    ctx.beginPath(); ctx.moveTo(10, -h * 0.72); ctx.lineTo(fx, -h * 0.72 + lift); ctx.stroke();
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.arc(fx, -h * 0.72 + lift, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark;
    ctx.beginPath(); ctx.moveTo(-4, -h * 0.68); ctx.lineTo(12, -h * 0.6); ctx.stroke();
    // Special: glowing fist.
    if (f.state === 'special' && m) {
      ctx.fillStyle = 'rgba(255,210,62,0.85)';
      ctx.beginPath(); ctx.arc(fx, -h * 0.72 + lift, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(fx, -h * 0.72 + lift, 8, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawEffects(ctx, game) {
    for (var i = 0; i < game.sparks.length; i++) {
      var s = game.sparks[i];
      var a = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = a;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot + s.life * 0.2);
      ctx.fillRect(-s.size / 2, -s.size / 4, s.size, s.size / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (var j = 0; j < game.floaters.length; j++) {
      var fl = game.floaters[j];
      ctx.globalAlpha = Math.max(0, fl.life / 40);
      ctx.font = 'bold 26px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
  }

  function bar(ctx, x, y, w, h, frac, fill, back, flip) {
    ctx.fillStyle = back; rr(ctx, x, y, w, h, 6); ctx.fill();
    ctx.fillStyle = fill;
    var bw = Math.max(0, w * frac);
    if (flip) { rr(ctx, x + w - bw, y, bw, h, 6); ctx.fill(); }
    else { rr(ctx, x, y, bw, h, 6); ctx.fill(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 6); ctx.stroke();
  }

  function drawHUD(ctx, game) {
    var CFG2 = CFG;
    // Top panel.
    ctx.fillStyle = 'rgba(10,8,28,0.55)';
    ctx.fillRect(0, 0, CFG2.canvasWidth, 108);
    // P1 health (left, drains right-to-left visually via flip=false fill from left).
    bar(ctx, 40, 26, 480, 26, game.p1.hp / CFG2.maxHp, '#ff4d4d', '#3a0d12', false);
    bar(ctx, 760, 26, 480, 26, game.p2.hp / CFG2.maxHp, '#ff4d4d', '#3a0d12', true);
    ctx.font = 'bold 22px Arial, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb37a'; ctx.fillText('EMBER', 44, 76);
    ctx.textAlign = 'right'; ctx.fillStyle = '#7dd8f0'; ctx.fillText('TIDE', 1236, 76);
    // Round pips.
    for (var i = 0; i < 2; i++) {
      ctx.fillStyle = i < game.p1.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(60 + i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < game.p2.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1220 - i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
    }
    // Timer.
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 62);
    ctx.font = 'bold 13px Arial, sans-serif'; ctx.fillStyle = '#ffd23e';
    ctx.fillText('ROUND ' + game.round, 640, 88);
    // Meter bars.
    bar(ctx, 40, 84, 300, 12, game.p1.meter / CFG2.maxMeter, game.p1.meter >= 50 ? '#ffd23e' : '#c98a2e', '#241a08', false);
    bar(ctx, 940, 84, 300, 12, game.p2.meter / CFG2.maxMeter, game.p2.meter >= 50 ? '#ffd23e' : '#c98a2e', '#241a08', true);
    ctx.font = 'bold 11px Arial, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23e';
    ctx.fillText('METER — H / SLASH = SPECIAL (50)', 350, 95);
  }

  function drawControls(ctx, game) {
    ctx.fillStyle = 'rgba(10,8,28,0.6)';
    rr(ctx, 24, 632, 600, 72, 10); ctx.fill();
    rr(ctx, 656, 632, 600, 72, 10); ctx.fill();
    ctx.font = 'bold 15px Arial, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
    ctx.fillText('P1 EMBER — A/D move · W jump · S block · F punch · G kick · H special', 40, 660);
    ctx.fillText('P2 TIDE — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 672, 660);
    ctx.font = '13px Arial, sans-serif'; ctx.fillStyle = '#cfc4e8';
    ctx.fillText('First to 2 rounds wins. ENTER starts · R rematch', 40, 686);
    ctx.fillText('Block chips only 2 damage. Special costs 50 meter.', 672, 686);
  }

  function banner(ctx, big, small, color, y0) {
    var top = (y0 === undefined ? 240 : y0);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,8,28,0.72)';
    ctx.fillRect(0, top, CFG.canvasWidth, 190);
    ctx.fillStyle = color || '#ffd23e';
    ctx.font = 'bold 84px Arial, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18;
    ctx.fillText(big, 640, top + 90);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(small, 640, top + 144);
    ctx.restore();
  }

  window.FG_RENDER = { drawStage: drawStage, drawFighter: drawFighter, drawEffects: drawEffects, drawHUD: drawHUD, drawControls: drawControls, banner: banner, rr: rr };
})();

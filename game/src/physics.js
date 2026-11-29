/* physics.js — movement, collision and hit resolution. Pure state updates:
   no drawing here. Hitboxes are computed from fighter position + facing. */
(function () {
  'use strict';
  var CFG = window.FG_CONFIG;
  var F = window.FG_FIGHTERS;

  function startAttack(fighter, kind) {
    if (fighter.state === 'hit' || fighter.state === 'ko') return false;
    if (kind === 'special' && fighter.meter < CFG.specialCost) return false;
    if (kind === 'special') fighter.meter -= CFG.specialCost;
    fighter.attack = F.moveData(fighter, kind);
    fighter.attackHasHit = false;
    fighter.state = kind; // 'punch' | 'kick' | 'special'
    fighter.stateFrame = 0;
    fighter.vx = 0;
    return true;
  }

  function bodyBox(f) {
    var w = f.def.width, h = f.def.height;
    if (f.crouching) h = Math.round(h * 0.62);
    return { x: f.x - w / 2, y: f.y - h, w: w, h: h };
  }

  function attackBox(f) {
    if (!f.attack) return null;
    var m = f.attack;
    var inActive = f.stateFrame >= m.startup && f.stateFrame < m.startup + m.active;
    if (!inActive) return null;
    var reach = m.reach;
    var x0 = f.facing === 1 ? f.x + 10 : f.x - 10 - reach;
    var yTop = f.y - (m.kind === 'kick' ? 95 : 125);
    return { x: x0, y: yTop, w: reach, h: m.kind === 'kick' ? 46 : 42, kind: m.kind };
  }

  function boxesOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // Resolve one frame of combat between attacker and defender.
  // Returns an event object or null: {type:'hit'|'block'|'ko', damage, ...}
  function resolveHit(attacker, defender, game) {
    if (attacker.attackHasHit || !attacker.attack) return null;
    var ab = attackBox(attacker);
    if (!ab) return null;
    if (!boxesOverlap(ab, bodyBox(defender))) return null;
    attacker.attackHasHit = true;
    var m = attacker.attack;
    var blocked = defender.blocking && defender.onGround && defender.facing === -attacker.facing;
    var dmg = blocked ? CFG.chipDamage : m.damage;
    defender.hp = Math.max(0, defender.hp - dmg);
    defender.meter = Math.min(CFG.maxMeter, defender.meter + CFG.meterOnTakeHit);
    attacker.meter = Math.min(CFG.maxMeter, attacker.meter + m.meter);
    if (blocked) {
      defender.state = 'blockstun'; defender.stateFrame = 0;
      defender.vx = m.knock * 0.6 * attacker.facing;
      game.hitStop = Math.max(game.hitStop, 3);
      game.shake = Math.max(game.shake, CFG.shakeLight);
      return { type: 'block', damage: dmg, x: defender.x - attacker.facing * 30, y: ab.y + 20 };
    }
    defender.state = 'hit'; defender.stateFrame = 0;
    defender.flash = 6;
    defender.vx = m.knock * attacker.facing;
    defender.vy = m.kind === 'kick' ? -4 : 0;
    game.hitStop = Math.max(game.hitStop, m.hitstop);
    game.shake = Math.max(game.shake, m.kind === 'kick' || m.kind === 'special' ? CFG.shakeHeavy : CFG.shakeLight);
    if (defender.hp <= 0) {
      defender.state = 'ko'; defender.stateFrame = 0;
      return { type: 'ko', damage: dmg, x: defender.x, y: ab.y + 20 };
    }
    return { type: 'hit', damage: dmg, x: (ab.x + ab.w / 2 + defender.x) / 2, y: ab.y + 20 };
  }

  function stepFighter(f, other, input, dt) {
    // Advance attack / stun timers.
    f.stateFrame += dt;
    if (f.flash > 0) f.flash -= dt;
    if (f.state === 'punch' || f.state === 'kick' || f.state === 'special') {
      if (f.stateFrame >= f.attack.total) { f.state = 'idle'; f.stateFrame = 0; f.attack = null; }
    } else if (f.state === 'hit' || f.state === 'blockstun') {
      var stun = f.state === 'hit' ? 14 : 10;
      if (f.stateFrame >= stun) { f.state = 'idle'; f.stateFrame = 0; }
    } else if (f.state === 'ko') {
      // stays down
    }
    var busy = (f.state === 'punch' || f.state === 'kick' || f.state === 'special' || f.state === 'hit' || f.state === 'blockstun' || f.state === 'ko');
    f.blocking = false; f.crouching = false;
    if (!busy && f.onGround) {
      if (input.block) { f.blocking = true; f.crouching = true; f.state = 'block'; }
      else if (input.down) { f.crouching = true; f.state = 'crouch'; }
      else if (input.left || input.right) {
        f.state = 'walk';
        f.walkPhase += 0.35;
        f.vx = (input.right ? 1 : 0) * CFG.walkSpeed * f.def.speed - (input.left ? 1 : 0) * CFG.walkSpeed * f.def.speed;
      } else { f.state = 'idle'; f.vx = 0; }
      if (input.jump) { f.vy = CFG.jumpSpeed * f.def.jump; f.onGround = false; f.state = 'jump'; }
      if (input.punch) startAttack(f, 'punch');
      else if (input.kick) startAttack(f, 'kick');
      else if (input.special) startAttack(f, 'special');
    }
    if (!f.onGround) f.state = 'jump';
    // Integrate.
    f.x += f.vx;
    f.y += f.vy;
    if (!f.onGround) f.vy += CFG.gravity;
    if (f.y >= CFG.floorY) { f.y = CFG.floorY; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateFrame = 0; } }
    // Friction / knockback decay on ground.
    if (f.onGround && (f.state === 'hit' || f.state === 'blockstun' || f.state === 'ko')) f.vx *= 0.82;
    if (f.state === 'idle' || f.state === 'block' || f.state === 'crouch') f.vx = 0;
    // Stage bounds + push-apart.
    f.x = Math.max(50, Math.min(CFG.canvasWidth - 50, f.x));
    var gap = (f.def.width + other.def.width) / 2 - 6;
    var dx = other.x - f.x;
    if (Math.abs(dx) < gap && Math.abs(f.y - other.y) < 120) {
      var push = (gap - Math.abs(dx)) / 2;
      var dir = dx >= 0 ? 1 : -1;
      f.x -= push * dir; other.x += push * dir;
      f.x = Math.max(50, Math.min(CFG.canvasWidth - 50, f.x));
      other.x = Math.max(50, Math.min(CFG.canvasWidth - 50, other.x));
    }
    // Face each other.
    if (f.state !== 'ko' && other.state !== 'ko') f.facing = other.x > f.x ? 1 : -1;
  }

  window.FG_PHYSICS = { startAttack: startAttack, bodyBox: bodyBox, attackBox: attackBox, resolveHit: resolveHit, stepFighter: stepFighter };
})();

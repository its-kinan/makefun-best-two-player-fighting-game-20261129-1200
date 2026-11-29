/* config.js — tuning constants for Ember vs Tide. One place, every number. */
(function () {
  'use strict';
  window.FG_CONFIG = {
    canvasWidth: 1280,
    canvasHeight: 720,
    floorY: 600,
    gravity: 1.6,
    walkSpeed: 4.6,
    jumpSpeed: -17,
    roundTime: 99,
    roundsToWin: 2,
    maxHp: 100,
    maxMeter: 100,
    hitStopLight: 4,
    hitStopHeavy: 9,
    shakeLight: 3,
    shakeHeavy: 9,
    chipDamage: 2,
    meterOnHit: 9,
    meterOnBlock: 4,
    meterOnTakeHit: 6,
    specialCost: 50,
    // Attack data: reach in px, damage, startup/active/recovery frames, knockback, hitstop.
    moves: {
      punch:   { reach: 92,  damage: 6,  startup: 5,  active: 4, recovery: 9,  knock: 3,  hitstop: 4, meter: 9 },
      kick:    { reach: 138, damage: 11, startup: 11, active: 5, recovery: 17, knock: 7,  hitstop: 9, meter: 14 },
      special: { reach: 190, damage: 16, startup: 14, active: 6, recovery: 22, knock: 11, hitstop: 12, meter: 0 }
    },
    controls: {
      p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
      p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'Comma', kick: 'Period', special: 'Slash' }
    },
    labels: {
      p1: { left: 'A / D', jump: 'W', block: 'S', punch: 'F', kick: 'G', special: 'H' },
      p2: { left: '← / →', jump: '↑', block: '↓', punch: ',', kick: '.', special: '/' }
    }
  };
})();

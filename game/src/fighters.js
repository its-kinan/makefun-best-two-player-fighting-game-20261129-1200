/* fighters.js — fighter definitions and move data. Two original fighters:
   EMBER, a red-orange fox brawler (fast fists, short reach); TIDE, a blue-teal
   heron striker (long legs, slow heavy kicks). No commercial characters. */
(function () {
  'use strict';
  var CFG = window.FG_CONFIG;

  function makeFighter(def, x, facing) {
    return {
      def: def,
      x: x, y: CFG.floorY, vx: 0, vy: 0,
      facing: facing, // 1 = faces right, -1 = faces left
      hp: CFG.maxHp, meter: 0,
      state: 'idle', stateFrame: 0, attack: null, attackHasHit: false,
      blocking: false, crouching: false, onGround: true,
      roundsWon: 0, wins: 0,
      flash: 0, // white hit-flash frames
      walkPhase: 0
    };
  }

  var EMBER = {
    id: 'ember', name: 'EMBER', title: 'the Fox Brawler',
    body: '#e8542f', dark: '#a83218', light: '#ff9a5c', accent: '#ffd23e',
    skin: '#ffb37a', height: 205, width: 76,
    punchScale: 1.15, kickScale: 0.9, // fox fists hit harder up close
    speed: 1.12, jump: 1.0,
    blurb: 'Fast fists. Short reach. Relentless pressure.'
  };
  var TIDE = {
    id: 'tide', name: 'TIDE', title: 'the Heron Striker',
    body: '#1f7fb8', dark: '#12507a', light: '#5ec8e8', accent: '#7dffd4',
    skin: '#cfeef7', height: 240, width: 70,
    punchScale: 0.85, kickScale: 1.25, // heron legs reach across the screen
    speed: 0.92, jump: 1.08,
    blurb: 'Long legs. Slow heavy kicks. Space is her weapon.'
  };

  // Move table per fighter: same frame data, scaled damage/reach by archetype.
  function moveData(fighter, kind) {
    var base = CFG.moves[kind];
    var scale = kind === 'punch' ? fighter.def.punchScale : (kind === 'kick' ? fighter.def.kickScale : 1);
    var reachScale = kind === 'kick' ? (fighter.def.id === 'tide' ? 1.25 : 0.9) : 1;
    return {
      kind: kind,
      reach: Math.round(base.reach * reachScale),
      damage: Math.round(base.damage * scale),
      startup: base.startup, active: base.active, recovery: base.recovery,
      knock: base.knock, hitstop: base.hitstop, meter: base.meter,
      total: base.startup + base.active + base.recovery
    };
  }

  window.FG_FIGHTERS = { EMBER: EMBER, TIDE: TIDE, makeFighter: makeFighter, moveData: moveData };
})();

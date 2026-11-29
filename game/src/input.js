/* input.js — keyboard state with edge detection. Tracks held keys and
   just-pressed keys so a tap is one attack, not a held-down flurry. */
(function () {
  'use strict';
  var held = {};
  var pressed = {}; // keys pressed since last frame consumption

  function keyDown(e) {
    if (e.repeat) return;
    held[e.code] = true;
    pressed[e.code] = true;
    // Keep arrows/space from scrolling the page.
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'Space') e.preventDefault();
  }
  function keyUp(e) { held[e.code] = false; }
  function blur() { held = {}; pressed = {}; }

  // Read one player's controls for this frame; attack keys are edge-triggered.
  function readPlayer(map) {
    var out = {
      left: !!held[map.left], right: !!held[map.right],
      jump: !!pressed[map.jump], down: !!held[map.block] || !!held[map.down],
      block: !!held[map.block],
      punch: !!pressed[map.punch], kick: !!pressed[map.kick], special: !!pressed[map.special]
    };
    return out;
  }
  function endFrame() { pressed = {}; }
  function anyKey() { return Object.keys(pressed).length > 0; }
  function attach() {
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', blur);
  }
  window.FG_INPUT = { attach: attach, readPlayer: readPlayer, endFrame: endFrame, anyKey: anyKey, held: held };
})();

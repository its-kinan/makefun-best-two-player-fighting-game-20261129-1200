/* audio.js — tiny WebAudio synth effects. No audio files: every sound is
   an oscillator + noise burst built in code. Silent until first input. */
(function () {
  'use strict';
  var ctx = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) { ctx = null; }
    return ctx;
  }
  function tone(freq, dur, type, vol, slide) {
    var ac = ensure(); if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  }
  window.FG_AUDIO = {
    hit: function () { tone(180, 0.09, 'square', 0.1, 60); },
    heavy: function () { tone(110, 0.18, 'sawtooth', 0.14, 40); },
    block: function () { tone(520, 0.06, 'triangle', 0.07, 380); },
    jump: function () { tone(300, 0.12, 'sine', 0.06, 620); },
    special: function () { tone(880, 0.25, 'sawtooth', 0.1, 180); },
    ko: function () { tone(90, 0.6, 'sawtooth', 0.16, 30); },
    round: function () { tone(660, 0.12, 'square', 0.09); setTimeout(function () { tone(880, 0.18, 'square', 0.09); }, 130); }
  };
})();

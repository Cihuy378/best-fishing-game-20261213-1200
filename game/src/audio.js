/*
 * Lantern Cove — all sound is synthesised with WebAudio: no audio files,
 * no network. The context is created lazily on the first user gesture
 * (browser autoplay rules) and stays silent in screenshot mode.
 */
(function () {
  'use strict';

  var LC = window.LC;

  var ctx = null;
  var master = null;
  var ambientNodes = null;
  var muted = false;
  var lastReelClick = 0;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    return true;
  }

  /* A short burst of filtered noise — the raw material for splashes,
   * whooshes and the ambient harbor wash. */
  function noiseBurst(duration, filterType, freqFrom, freqTo, gainPeak, q) {
    if (!ctx) return;
    var now = ctx.currentTime;
    var frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    var buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q || 0.8;
    filter.frequency.setValueAtTime(freqFrom, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + duration);
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + duration * 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(now);
    src.stop(now + duration + 0.05);
  }

  /* One sine/triangle note with a soft envelope. */
  function tone(freq, delay, duration, gainPeak, type, glideTo) {
    if (!ctx) return;
    var start = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + duration);
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  /* Gentle looping water: brown-ish noise through a slow-breathing
   * lowpass. Started once, after the first gesture. */
  function startAmbient() {
    if (!ctx || ambientNodes) return;
    var frames = ctx.sampleRate * 3;
    var buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    var last = 0;
    for (var i = 0; i < frames; i++) {
      var white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    var gain = ctx.createGain();
    gain.gain.value = 0.16;
    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 150;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    var swell = ctx.createOscillator();
    swell.frequency.value = 0.05;
    var swellGain = ctx.createGain();
    swellGain.gain.value = 0.05;
    swell.connect(swellGain);
    swellGain.connect(gain.gain);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    lfo.start();
    swell.start();
    ambientNodes = { src: src, lfo: lfo, swell: swell };
  }

  LC.audio = {
    /* Call from any pointer/key handler. Safe to call repeatedly. */
    unlock: function () {
      if (LC.query.shot) return;
      if (ensureContext()) startAmbient();
    },

    toggleMute: function () {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },

    isMuted: function () { return muted; },

    /* Rod sweeping through the air on release. */
    castWhoosh: function (power01) {
      if (!ctx) return;
      noiseBurst(0.38, 'bandpass', 500 + power01 * 700, 1800, 0.22, 1.6);
    },

    /* Bobber (or leaping fish) hitting the water. */
    splash: function (size01) {
      if (!ctx) return;
      var s = LC.clamp(size01 || 0.4, 0, 1);
      noiseBurst(0.32 + s * 0.3, 'lowpass', 2400, 500, 0.16 + s * 0.22, 0.7);
      tone(320 + s * 160, 0.02, 0.16, 0.05, 'sine', 140);
    },

    /* The little 'plip' when a fish mouths the bait. */
    nibble: function () {
      if (!ctx) return;
      tone(880, 0, 0.09, 0.06, 'sine', 620);
    },

    /* Urgent bite alarm — two quick rising notes. */
    bite: function () {
      if (!ctx) return;
      tone(1046, 0, 0.1, 0.11, 'triangle');
      tone(1568, 0.09, 0.14, 0.11, 'triangle');
    },

    /* Reel ratchet while holding. Throttled by the caller via time. */
    reelClick: function (tension01) {
      if (!ctx) return;
      var now = performance.now();
      if (now - lastReelClick < 70) return;
      lastReelClick = now;
      tone(1500 + tension01 * 900, 0, 0.03, 0.035, 'square');
    },

    /* Line strain creak when tension sits in the red. */
    strain: function () {
      if (!ctx) return;
      tone(190, 0, 0.22, 0.05, 'sawtooth', 150);
    },

    /* The snap. */
    lineBreak: function () {
      if (!ctx) return;
      noiseBurst(0.14, 'highpass', 1800, 4200, 0.3, 0.9);
      tone(1400, 0, 0.28, 0.09, 'sine', 300);
    },

    /* Fish slips the hook. */
    escape: function () {
      if (!ctx) return;
      tone(660, 0, 0.3, 0.08, 'sine', 330);
      noiseBurst(0.25, 'lowpass', 1600, 600, 0.12, 0.8);
    },

    /* Catch fanfare: a pentatonic arpeggio, longer for rarer fish. */
    catchChime: function (rarity) {
      if (!ctx) return;
      var scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.5];
      var notes = 3 + Math.min(4, rarity);
      for (var i = 0; i < notes; i++) {
        tone(scale[i], i * 0.09, 0.5, 0.1, 'triangle');
        tone(scale[i] * 2, i * 0.09, 0.3, 0.03, 'sine');
      }
      if (rarity >= 4) {
        tone(1567.98, notes * 0.09, 0.8, 0.09, 'triangle');
        tone(2093, notes * 0.09 + 0.12, 0.9, 0.06, 'sine');
      }
    },

    /* Coins landing in the purse / shop purchase. */
    coin: function () {
      if (!ctx) return;
      tone(1318.5, 0, 0.09, 0.08, 'square');
      tone(1760, 0.07, 0.22, 0.08, 'square');
    },

    /* Denied purchase buzz. */
    denied: function () {
      if (!ctx) return;
      tone(220, 0, 0.16, 0.07, 'square', 185);
    },

    /* Quest complete jingle. */
    questDone: function () {
      if (!ctx) return;
      [659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone(f, i * 0.11, 0.45, 0.09, 'triangle');
      });
    },

    /* Soft UI tick for panel toggles. */
    tick: function () {
      if (!ctx) return;
      tone(740, 0, 0.05, 0.04, 'sine');
    }
  };
})();

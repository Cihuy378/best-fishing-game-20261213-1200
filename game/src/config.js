/*
 * Lantern Cove — shared constants, layout anchors and tiny math helpers.
 * Everything hangs off the single global `LC` namespace so the game can run
 * from plain <script> tags with no build step and no network access.
 */
(function () {
  'use strict';

  var LC = window.LC = window.LC || {};

  /* Logical stage size. The canvas backing store is scaled by
   * devicePixelRatio in main.js, but every drawing coordinate in the game
   * is expressed in this fixed 1280x720 space. */
  LC.W = 1280;
  LC.H = 720;

  /* Scene anchors (logical pixels). */
  LC.LAYOUT = {
    horizonY: 468,          // where sky meets water
    waterTopY: 468,
    dockDeckY: 512,         // top surface of the wooden dock planks
    dockLeftX: 0,
    dockRightX: 430,        // dock ends here; open water beyond
    anglerX: 268,           // angler stands here, feet on the deck
    anglerFeetY: 512,
    rodBaseX: 292,          // hands grip the rod here
    rodBaseY: 424,
    rodLength: 238,
    lanternPostX: 118,      // dock lantern on its post
    lanternPostTopY: 372,
    lighthouseX: 712,       // distant point of land, mid-frame
    lighthouseBaseY: 470,
    moonX: 588,
    moonY: 124,
    moonR: 34,
    castMinX: 520,          // nearest legal bobber landing
    castMaxX: 1210,         // farthest legal bobber landing
    fishLaneTopY: 516,      // ambient fish swim between these depths
    fishLaneBottomY: 688,
    logPanel: { x: 966, y: 118, w: 296, h: 336 },
    hudTopY: 18
  };

  /* Dusk palette. render.js lerps between keyframes of these stops as the
   * in-game clock runs from dusk through night to dawn. */
  LC.PALETTE = {
    ink: '#10142e',
    panel: 'rgba(13, 17, 40, 0.82)',
    panelEdge: 'rgba(244, 234, 210, 0.28)',
    parchment: '#f4ead2',
    parchmentDim: '#cdbf9e',
    gold: '#ffc94d',
    goldDeep: '#e89b2e',
    coral: '#ff7a59',
    danger: '#ff4d5e',
    safe: '#57d977',
    teal: '#2ec4b6',
    skyDusk: ['#1d2452', '#4a2f63', '#a34a6b', '#e8835a', '#f7b267'],
    skyNight: ['#05081f', '#0d1233', '#1c2150', '#2c2a5e', '#3d3670'],
    skyDawn: ['#2a3568', '#5d4a7a', '#b06a7d', '#ef9a6a', '#ffd29d'],
    waterDusk: ['#274b73', '#173a5e', '#0e2c4c', '#081f38'],
    waterNight: ['#12294d', '#0b1e3d', '#071630', '#040e20'],
    waterDawn: ['#2e5a80', '#1d4568', '#123252', '#0a2238']
  };

  LC.FONT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';

  /* Timing / tuning knobs for the fishing loop. */
  LC.TUNE = {
    chargeSeconds: 1.15,        // hold time for a full-power cast
    castFlightSeconds: 0.85,    // bobber arc duration
    biteWindowSeconds: 0.95,    // reaction window once a fish bites
    perfectWindowSeconds: 0.28, // hook this fast for the perfect bonus
    overTensionSeconds: 1.1,    // time in the red before the line snaps
    slackSeconds: 2.6,          // time with a slack line before escape
    dayLengthSeconds: 300,      // full dusk -> night -> dawn cycle
    reelSpeed: 26,              // distance units per second while reeling
    fishPullSpeed: 17,          // distance regained per second in a burst
    tensionRise: 46,            // tension per second while holding reel
    tensionFall: 58,            // tension per second while letting go
    cardSeconds: 4.2            // how long the catch card stays up
  };

  /* ---- tiny math helpers, used everywhere ---- */

  LC.clamp = function (v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  };

  LC.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  LC.smoothstep = function (t) {
    t = LC.clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };

  LC.easeOutCubic = function (t) {
    t = LC.clamp(t, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  };

  LC.easeInOutQuad = function (t) {
    t = LC.clamp(t, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  };

  /* Parse '#rrggbb' into [r, g, b]. */
  LC.hexRgb = function (hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  /* Mix two '#rrggbb' colours; returns an rgb() string. */
  LC.mixHex = function (a, b, t) {
    var ca = LC.hexRgb(a);
    var cb = LC.hexRgb(b);
    var r = Math.round(LC.lerp(ca[0], cb[0], t));
    var g = Math.round(LC.lerp(ca[1], cb[1], t));
    var bl = Math.round(LC.lerp(ca[2], cb[2], t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  };

  /* Mix two equal-length stop lists element by element. */
  LC.mixStops = function (a, b, t) {
    var out = [];
    for (var i = 0; i < a.length; i++) out.push(LC.mixHex(a[i], b[i], t));
    return out;
  };

  /* Deterministic PRNG (mulberry32) so screenshot modes compose the same
   * scene on every load. Normal play seeds it from the clock. */
  LC.makeRng = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  LC.randRange = function (rng, lo, hi) {
    return lo + rng() * (hi - lo);
  };

  LC.pickWeighted = function (rng, items, weightOf) {
    var total = 0;
    var i;
    for (i = 0; i < items.length; i++) total += weightOf(items[i]);
    var roll = rng() * total;
    for (i = 0; i < items.length; i++) {
      roll -= weightOf(items[i]);
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  };

  LC.formatCoins = function (n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  LC.formatWeight = function (kg) {
    return kg < 1 ? Math.round(kg * 1000) + ' g' : kg.toFixed(2) + ' kg';
  };

  /* URL query parsing for screenshot modes: ?shot=cover&seed=7 */
  LC.query = (function () {
    var out = {};
    var q = window.location.search.replace(/^\?/, '');
    if (!q) return out;
    q.split('&').forEach(function (pair) {
      var idx = pair.indexOf('=');
      if (idx > 0) out[decodeURIComponent(pair.slice(0, idx))] = decodeURIComponent(pair.slice(idx + 1));
    });
    return out;
  })();
})();

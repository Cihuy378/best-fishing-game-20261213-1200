/*
 * Lantern Cove — scene rendering. Pure Canvas 2D, no image assets: the
 * dusk sky, lighthouse, dock, angler and every fish are painted from
 * shapes each frame. ui.js draws HUD/panels on top of this scene.
 */
(function () {
  'use strict';

  var LC = window.LC;
  var L = LC.LAYOUT;
  var P = LC.PALETTE;

  /* Sky/water stops for the current point in the day cycle. */
  function phaseStops() {
    var t = LC.state.dayT;
    var sky, water;
    if (t < 0.3) {
      var k1 = LC.smoothstep(t / 0.3);
      sky = LC.mixStops(P.skyDusk, P.skyNight, k1);
      water = LC.mixStops(P.waterDusk, P.waterNight, k1);
    } else if (t < 0.62) {
      sky = P.skyNight; water = P.waterNight;
    } else if (t < 0.88) {
      var k2 = LC.smoothstep((t - 0.62) / 0.26);
      sky = LC.mixStops(P.skyNight, P.skyDawn, k2);
      water = LC.mixStops(P.waterNight, P.waterDawn, k2);
    } else {
      var k3 = LC.smoothstep((t - 0.88) / 0.12);
      sky = LC.mixStops(P.skyDawn, P.skyDusk, k3);
      water = LC.mixStops(P.waterDawn, P.waterDusk, k3);
    }
    return { sky: sky, water: water };
  }

  function verticalGradient(ctx, y0, y1, stops) {
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(i / (stops.length - 1), stops[i]);
    return g;
  }

  /* ---------------- sky ---------------- */

  function drawSky(ctx, stops) {
    ctx.fillStyle = verticalGradient(ctx, 0, L.horizonY, stops.sky);
    ctx.fillRect(0, 0, LC.W, L.horizonY + 2);
    /* Warm glow pooled at the horizon where the sun went down. */
    var glow = ctx.createRadialGradient(430, L.horizonY, 20, 430, L.horizonY, 560);
    var night = LC.nightFactor();
    glow.addColorStop(0, 'rgba(255,150,90,' + (0.34 * (1 - night * 0.75)).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, LC.W, L.horizonY + 2);
  }

  function drawStars(ctx) {
    var alpha = 0.25 + LC.nightFactor() * 0.75;
    var time = LC.state.time;
    ctx.save();
    LC.state.stars.forEach(function (s) {
      var tw = 0.55 + 0.45 * Math.sin(time * 2.1 + s.phase);
      ctx.globalAlpha = alpha * tw * (1 - s.y / (L.horizonY * 1.25));
      ctx.fillStyle = '#fdf6dd';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawMoon(ctx) {
    var x = L.moonX, y = L.moonY, r = L.moonR;
    var halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.4);
    halo.addColorStop(0, 'rgba(253,240,200,0.35)');
    halo.addColorStop(1, 'rgba(253,240,200,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
    ctx.fillStyle = '#fdf0c8';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(214,192,140,0.55)';
    [[-11, -6, 7], [9, 8, 5.5], [13, -13, 4], [-4, 15, 4.5]].forEach(function (c) {
      ctx.beginPath();
      ctx.arc(x + c[0], y + c[1], c[2], 0, Math.PI * 2);
      ctx.fill();
    });
    /* Crescent shadow, softened by the dusk. */
    ctx.fillStyle = 'rgba(29,36,82,0.28)';
    ctx.beginPath();
    ctx.arc(x + r * 0.55, y - r * 0.28, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawClouds(ctx) {
    var time = LC.state.time;
    var night = LC.nightFactor();
    ctx.save();
    ctx.fillStyle = 'rgba(38,34,78,' + (0.32 + night * 0.2).toFixed(3) + ')';
    var bands = [
      { y: 74, speed: 3.2, scale: 1.25, seed: 0 },
      { y: 138, speed: 2.1, scale: 0.9, seed: 420 },
      { y: 205, speed: 4.4, scale: 1.5, seed: 900 }
    ];
    bands.forEach(function (band) {
      for (var i = 0; i < 4; i++) {
        var cx = ((band.seed + i * 390 + time * band.speed) % (LC.W + 420)) - 210;
        var cy = band.y + Math.sin(i * 2.3 + band.seed) * 12;
        var s = band.scale;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 118 * s, 17 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 62 * s, cy + 7 * s, 74 * s, 13 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 70 * s, cy + 6 * s, 82 * s, 14 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    /* Lit undersides catching the last of the sun. */
    ctx.fillStyle = 'rgba(255,150,100,' + (0.16 * (1 - night)).toFixed(3) + ')';
    bands.forEach(function (band) {
      for (var i = 0; i < 4; i++) {
        var cx = ((band.seed + i * 390 + time * band.speed) % (LC.W + 420)) - 210;
        ctx.beginPath();
        ctx.ellipse(cx, band.y + 13 * band.scale, 104 * band.scale, 7 * band.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  /* ---------------- land & harbor ---------------- */

  function ridgePath(ctx, baseY, peaks) {
    ctx.beginPath();
    ctx.moveTo(-10, baseY);
    peaks.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
    ctx.lineTo(LC.W + 10, baseY);
    ctx.closePath();
  }

  function drawMountains(ctx) {
    var night = LC.nightFactor();
    ctx.fillStyle = LC.mixHex('#4a3a6e', '#141a3d', night);
    ridgePath(ctx, L.horizonY + 2, [
      [0, 420], [110, 352], [215, 404], [330, 330], [455, 398],
      [560, 356], [660, 410], [790, 344], [905, 402], [1030, 338],
      [1150, 396], [1280, 362]
    ]);
    ctx.fill();
    ctx.fillStyle = LC.mixHex('#33264f', '#0d1230', night);
    ridgePath(ctx, L.horizonY + 2, [
      [0, 452], [150, 402], [285, 446], [420, 396], [545, 444],
      [700, 408], [845, 450], [985, 404], [1120, 446], [1280, 416]
    ]);
    ctx.fill();
  }

  function drawHarborSilhouettes(ctx) {
    var night = LC.nightFactor();
    ctx.save();
    ctx.fillStyle = LC.mixHex('#241a3e', '#090e26', night);
    /* Rooftops of the harbor town, far left. */
    var houses = [[6, 408, 54, 62], [58, 392, 46, 78], [102, 414, 58, 56], [158, 398, 42, 72]];
    houses.forEach(function (h) {
      ctx.fillRect(h[0], h[1], h[2], h[3]);
      ctx.beginPath();
      ctx.moveTo(h[0] - 4, h[1]);
      ctx.lineTo(h[0] + h[2] / 2, h[1] - 20);
      ctx.lineTo(h[0] + h[2] + 4, h[1]);
      ctx.closePath();
      ctx.fill();
    });
    /* Lit windows. */
    ctx.fillStyle = 'rgba(255,201,77,' + (0.55 + night * 0.45).toFixed(3) + ')';
    [[22, 428], [38, 446], [74, 414], [86, 438], [120, 432], [140, 448], [172, 420], [184, 442]].forEach(function (w) {
      ctx.fillRect(w[0], w[1], 7, 9);
    });
    /* Moored boats with masts, mid-distance. */
    ctx.fillStyle = LC.mixHex('#1d1533', '#070c20', night);
    drawBoat(ctx, 492, L.horizonY - 4, 0.85);
    drawBoat(ctx, 1058, L.horizonY - 2, 1.05);
    ctx.restore();
  }

  function drawBoat(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-52, 0);
    ctx.lineTo(52, 0);
    ctx.lineTo(36, 17);
    ctx.lineTo(-36, 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-2, -72, 4, 72);
    ctx.beginPath();
    ctx.moveTo(3, -68);
    ctx.lineTo(3, -8);
    ctx.lineTo(38, -8);
    ctx.closePath();
    ctx.globalAlpha *= 0.82;
    ctx.fill();
    ctx.restore();
  }

  function drawLighthouse(ctx) {
    var x = L.lighthouseX;
    var baseY = L.lighthouseBaseY;
    var time = LC.state.time;
    var night = LC.nightFactor();

    /* Rocky point. */
    ctx.fillStyle = '#191233';
    ctx.beginPath();
    ctx.moveTo(x - 92, baseY + 4);
    ctx.lineTo(x - 46, baseY - 26);
    ctx.lineTo(x + 8, baseY - 34);
    ctx.lineTo(x + 62, baseY - 18);
    ctx.lineTo(x + 104, baseY + 4);
    ctx.closePath();
    ctx.fill();

    /* Rotating beam, drawn before the tower so the lamp sits on top. */
    var lampX = x;
    var lampY = baseY - 168;
    var beamAngle = Math.sin(time * 0.42) * 0.85;
    ctx.save();
    ctx.translate(lampX, lampY);
    ctx.rotate(beamAngle);
    var beam = ctx.createLinearGradient(0, 0, 430, 0);
    beam.addColorStop(0, 'rgba(255,236,170,' + (0.34 + night * 0.3).toFixed(3) + ')');
    beam.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(430, -46);
    ctx.lineTo(430, 46);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(330, -34);
    ctx.lineTo(330, 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    /* Striped tower. */
    var towerTopY = baseY - 150;
    var stripes = ['#f4ead2', '#d64550', '#f4ead2', '#d64550', '#f4ead2'];
    for (var i = 0; i < stripes.length; i++) {
      var y0 = towerTopY + i * 24;
      var wTop = 17 + i * 2.4;
      var wBot = 17 + (i + 1) * 2.4;
      ctx.fillStyle = stripes[i];
      ctx.beginPath();
      ctx.moveTo(x - wTop, y0);
      ctx.lineTo(x + wTop, y0);
      ctx.lineTo(x + wBot, y0 + 24);
      ctx.lineTo(x - wBot, y0 + 24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(16,20,46,0.35)';
    ctx.fillRect(x + 4, towerTopY, 22, 120);
    /* Gallery, lamp room, roof. */
    ctx.fillStyle = '#232048';
    ctx.fillRect(x - 24, towerTopY - 8, 48, 9);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x - 13, lampY - 12, 26, 24);
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.arc(lampX, lampY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#232048';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 13, lampY - 12, 26, 24);
    ctx.fillStyle = '#232048';
    ctx.beginPath();
    ctx.moveTo(x - 20, lampY - 12);
    ctx.lineTo(x, lampY - 34);
    ctx.lineTo(x + 20, lampY - 12);
    ctx.closePath();
    ctx.fill();
    /* Keeper's cottage with one warm window. */
    ctx.fillStyle = '#2a2148';
    ctx.fillRect(x + 34, baseY - 52, 58, 34);
    ctx.beginPath();
    ctx.moveTo(x + 28, baseY - 52);
    ctx.lineTo(x + 63, baseY - 72);
    ctx.lineTo(x + 98, baseY - 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,201,77,0.95)';
    ctx.fillRect(x + 56, baseY - 42, 11, 13);
  }

  /* ---------------- water ---------------- */

  function drawWater(ctx, stops) {
    ctx.fillStyle = verticalGradient(ctx, L.waterTopY, LC.H, stops.water);
    ctx.fillRect(0, L.waterTopY, LC.W, LC.H - L.waterTopY);
    /* Underwater light falloff toward the harbor floor. */
    var shade = ctx.createLinearGradient(0, L.waterTopY, 0, LC.H);
    shade.addColorStop(0, 'rgba(120,200,230,0.13)');
    shade.addColorStop(0.45, 'rgba(20,60,110,0.05)');
    shade.addColorStop(1, 'rgba(2,10,28,0.42)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, L.waterTopY, LC.W, LC.H - L.waterTopY);
  }

  function drawReflections(ctx) {
    var time = LC.state.time;
    ctx.save();
    /* Moon glitter path. */
    ctx.fillStyle = 'rgba(253,240,200,0.5)';
    for (var i = 0; i < 26; i++) {
      var y = L.waterTopY + 10 + i * 9.2;
      var wob = Math.sin(time * 1.7 + i * 1.35) * (6 + i * 0.9);
      var w = 16 + i * 2.6 + Math.sin(time * 2.6 + i * 2.1) * 7;
      ctx.globalAlpha = 0.34 * (1 - i / 30);
      ctx.beginPath();
      ctx.ellipse(L.moonX + wob, y, w, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    /* Lantern glitter near the dock. */
    ctx.fillStyle = 'rgba(255,180,84,0.55)';
    for (var j = 0; j < 14; j++) {
      var ly = L.waterTopY + 16 + j * 12;
      var lw = 10 + j * 2.2 + Math.sin(time * 3 + j * 1.8) * 5;
      ctx.globalAlpha = 0.3 * (1 - j / 16);
      ctx.beginPath();
      ctx.ellipse(L.lanternPostX + 44 + Math.sin(time * 2 + j) * 7, ly, lw, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSurfaceWaves(ctx) {
    var time = LC.state.time;
    ctx.save();
    ctx.lineCap = 'round';
    for (var row = 0; row < 5; row++) {
      var y = L.waterTopY + 8 + row * 30;
      ctx.strokeStyle = 'rgba(190,225,245,' + (0.2 - row * 0.028).toFixed(3) + ')';
      ctx.lineWidth = 2.2 - row * 0.25;
      ctx.beginPath();
      for (var x = 0; x <= LC.W; x += 26) {
        var yy = y + Math.sin(x * 0.018 + time * (1.15 + row * 0.22) + row * 2.2) * 2.6;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRipples(ctx) {
    ctx.save();
    LC.state.ripples.forEach(function (r) {
      if (r.life < 0) return;
      var t = r.life / r.ttl;
      ctx.strokeStyle = 'rgba(210,238,250,' + (0.55 * (1 - t)).toFixed(3) + ')';
      ctx.lineWidth = 2.4 * (1 - t) + 0.6;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  /* ---------------- fish painter ---------------- */

  /* Paint one fish centred on (x, y), nose toward +x when dir=1.
   * `size` is body length in pixels; species params shape the rest. */
  LC.drawFish = function (ctx, sp, x, y, size, dir, phase, opts) {
    opts = opts || {};
    var len = size;
    var halfH = size * sp.girth * 0.5;
    var tailWag = Math.sin(phase) * size * 0.07;
    ctx.save();
    ctx.translate(x, y);
    if (opts.rot) ctx.rotate(opts.rot);
    ctx.scale(dir || 1, 1);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

    if (sp.pattern === 'glow' || opts.glow) {
      var halo = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.95);
      halo.addColorStop(0, 'rgba(255,183,3,0.5)');
      halo.addColorStop(1, 'rgba(255,183,3,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Tail fin, forked by species. */
    var tailLen = size * 0.26;
    var fork = sp.tailFork * halfH * 1.5;
    ctx.fillStyle = sp.fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.quadraticCurveTo(-len * 0.42 - tailLen * 0.6, -halfH * 0.9 + tailWag,
      -len * 0.42 - tailLen, -halfH * 1.25 - fork * 0.4 + tailWag);
    ctx.quadraticCurveTo(-len * 0.42 - tailLen * 0.55, tailWag * 0.6,
      -len * 0.42 - tailLen, halfH * 1.25 + fork * 0.4 + tailWag);
    ctx.quadraticCurveTo(-len * 0.42 - tailLen * 0.6, halfH * 0.9 + tailWag, -len * 0.42, 0);
    ctx.closePath();
    ctx.fill();

    /* Dorsal fin. */
    ctx.beginPath();
    ctx.moveTo(-len * 0.22, -halfH * 0.82);
    ctx.quadraticCurveTo(len * 0.02, -halfH * 1.65, len * 0.2, -halfH * 0.78);
    ctx.quadraticCurveTo(0, -halfH * 0.55, -len * 0.22, -halfH * 0.82);
    ctx.closePath();
    ctx.fill();

    /* Body: teardrop from nose to tail peduncle. */
    var bodyGrad = ctx.createLinearGradient(0, -halfH, 0, halfH);
    bodyGrad.addColorStop(0, sp.body);
    bodyGrad.addColorStop(0.62, sp.body);
    bodyGrad.addColorStop(1, sp.belly);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.bezierCurveTo(len * 0.34, -halfH * 1.02, -len * 0.1, -halfH * 1.05, -len * 0.44, -halfH * 0.34);
    ctx.quadraticCurveTo(-len * 0.5, 0, -len * 0.44, halfH * 0.34);
    ctx.bezierCurveTo(-len * 0.1, halfH * 1.05, len * 0.34, halfH * 1.02, len * 0.5, 0);
    ctx.closePath();
    ctx.fill();

    /* Pattern, clipped to the body. */
    ctx.save();
    ctx.clip();
    drawPattern(ctx, sp, len, halfH, phase);
    /* Top-light sheen. */
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(len * 0.08, -halfH * 0.52, len * 0.34, halfH * 0.4, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(10,16,40,0.35)';
    ctx.lineWidth = Math.max(1, size * 0.018);
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.bezierCurveTo(len * 0.34, -halfH * 1.02, -len * 0.1, -halfH * 1.05, -len * 0.44, -halfH * 0.34);
    ctx.quadraticCurveTo(-len * 0.5, 0, -len * 0.44, halfH * 0.34);
    ctx.bezierCurveTo(-len * 0.1, halfH * 1.05, len * 0.34, halfH * 1.02, len * 0.5, 0);
    ctx.stroke();

    /* Pectoral fin, flapping with the swim phase. */
    var flap = Math.sin(phase * 1.4) * 0.35;
    ctx.fillStyle = sp.fin;
    ctx.save();
    ctx.translate(len * 0.14, halfH * 0.34);
    ctx.rotate(0.7 + flap);
    ctx.beginPath();
    ctx.ellipse(size * 0.1, 0, size * 0.13, size * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    /* Gill curve, eye, mouth. */
    ctx.strokeStyle = 'rgba(10,16,40,0.4)';
    ctx.lineWidth = Math.max(1, size * 0.02);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, halfH * 0.72, -1.05, 1.05);
    ctx.stroke();
    var eyeR = Math.max(2.2, size * 0.045);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(len * 0.36, -halfH * 0.28, eyeR * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10142e';
    ctx.beginPath();
    ctx.arc(len * 0.375, -halfH * 0.28, eyeR * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(len * 0.39, -halfH * 0.36, eyeR * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,16,40,0.55)';
    ctx.lineWidth = Math.max(1.2, size * 0.022);
    ctx.beginPath();
    if (opts.openMouth) {
      ctx.ellipse(len * 0.47, halfH * 0.16, size * 0.045, size * 0.06, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(90,20,30,0.85)';
      ctx.fill();
    } else {
      ctx.arc(len * 0.44, halfH * 0.1, size * 0.05, 0.25, 1.7);
      ctx.stroke();
    }
    ctx.restore();
  };

  function drawPattern(ctx, sp, len, halfH, phase) {
    ctx.fillStyle = sp.accent;
    ctx.strokeStyle = sp.accent;
    var i, x;
    switch (sp.pattern) {
      case 'stripe':
        ctx.globalAlpha *= 0.75;
        ctx.fillRect(-len * 0.46, -halfH * 0.16, len * 0.96, halfH * 0.3);
        ctx.globalAlpha /= 0.75;
        break;
      case 'bars':
        ctx.globalAlpha *= 0.55;
        for (i = 0; i < 4; i++) {
          x = len * (0.22 - i * 0.19);
          ctx.beginPath();
          ctx.ellipse(x, 0, len * 0.045, halfH * 1.05, 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha /= 0.55;
        break;
      case 'scales':
        ctx.globalAlpha *= 0.4;
        ctx.lineWidth = Math.max(1, len * 0.014);
        for (var row = -2; row <= 2; row++) {
          for (i = 0; i < 7; i++) {
            x = len * (0.34 - i * 0.13) + (row % 2) * len * 0.06;
            ctx.beginPath();
            ctx.arc(x, row * halfH * 0.42, len * 0.075, 0.3, Math.PI - 0.3);
            ctx.stroke();
          }
        }
        ctx.globalAlpha /= 0.4;
        break;
      case 'zigzag':
        ctx.globalAlpha *= 0.8;
        ctx.lineWidth = Math.max(1.6, halfH * 0.22);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (i = 0; i <= 8; i++) {
          x = len * (0.44 - i * 0.115);
          var y = (i % 2 === 0 ? -1 : 1) * halfH * 0.34;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.globalAlpha /= 0.8;
        break;
      case 'spots':
        ctx.globalAlpha *= 0.65;
        var spots = [[0.28, -0.4], [0.05, 0.25], [-0.16, -0.35], [-0.3, 0.3], [0.18, 0.5], [-0.02, -0.62]];
        spots.forEach(function (s) {
          ctx.beginPath();
          ctx.arc(len * s[0], halfH * s[1], Math.max(2, len * 0.045), 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha /= 0.65;
        break;
      case 'patches':
        ctx.globalAlpha *= 0.9;
        [[0.24, -0.3, 0.17], [-0.08, 0.34, 0.2], [-0.32, -0.24, 0.14]].forEach(function (s) {
          ctx.beginPath();
          ctx.ellipse(len * s[0], halfH * s[1], len * s[2], halfH * 0.62, 0.4, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha /= 0.9;
        break;
      case 'glow':
        ctx.globalAlpha *= 0.85;
        for (i = 0; i < 6; i++) {
          x = len * (0.36 - i * 0.15);
          var pulse = 0.75 + 0.25 * Math.sin(phase * 2 + i * 1.3);
          ctx.beginPath();
          ctx.arc(x, Math.sin(i * 2.1) * halfH * 0.3, Math.max(2.4, len * 0.04) * pulse, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha /= 0.85;
        break;
      default:
        break;
    }
  }

  function drawAmbientFish(ctx) {
    var time = LC.state.time;
    LC.state.ambientFish.forEach(function (f) {
      var y = f.y + Math.sin(time * 0.9 + f.phase) * f.bobAmp;
      var depthFade = 1 - (f.y - L.fishLaneTopY) / (L.fishLaneBottomY - L.fishLaneTopY) * 0.35;
      LC.drawFish(ctx, f.species, f.x, y, f.size, f.dir, f.phase, { alpha: 0.88 * depthFade });
    });
  }

  /* ---------------- dock & angler ---------------- */

  function drawDock(ctx) {
    var deckY = L.dockDeckY;
    var rightX = L.dockRightX;
    /* Posts going down into the water. */
    ctx.fillStyle = '#3a2a20';
    [36, 150, 268, 392].forEach(function (x) {
      ctx.fillRect(x, deckY, 17, LC.H - deckY);
      ctx.fillStyle = 'rgba(120,200,230,0.14)';
      ctx.fillRect(x, L.waterTopY + 34, 17, LC.H - L.waterTopY - 34);
      ctx.fillStyle = '#3a2a20';
    });
    /* Cross braces. */
    ctx.strokeStyle = '#2e2119';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(44, deckY + 66);
    ctx.lineTo(158, deckY + 128);
    ctx.moveTo(276, deckY + 66);
    ctx.lineTo(400, deckY + 128);
    ctx.stroke();
    /* Deck planks with warm lantern-side grading. */
    for (var x = -6; x < rightX; x += 46) {
      var tone = 0.9 + ((x / 46) % 3) * 0.07;
      ctx.fillStyle = 'rgb(' + Math.round(122 * tone) + ',' + Math.round(84 * tone) + ',' + Math.round(52 * tone) + ')';
      ctx.fillRect(x, deckY, 43, 20);
      ctx.fillStyle = 'rgba(255,190,110,0.14)';
      ctx.fillRect(x, deckY, 43, 4);
      ctx.fillStyle = 'rgba(20,12,6,0.5)';
      ctx.fillRect(x + 40, deckY, 3, 20);
    }
    ctx.fillStyle = '#4a3421';
    ctx.fillRect(-6, deckY + 20, rightX + 6, 12);
    /* Edge bollard + coiled rope. */
    ctx.fillStyle = '#33241a';
    ctx.fillRect(rightX - 26, deckY - 30, 18, 32);
    ctx.fillRect(rightX - 31, deckY - 36, 28, 9);
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 5;
    for (var r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.ellipse(352, deckY - 4 - r * 5, 30 - r * 6, 8 - r * 1.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    /* Crate and bucket of bait. */
    ctx.fillStyle = '#7a5a38';
    ctx.fillRect(24, deckY - 44, 52, 44);
    ctx.strokeStyle = '#54391f';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, deckY - 44, 52, 44);
    ctx.beginPath();
    ctx.moveTo(24, deckY - 44);
    ctx.lineTo(76, deckY);
    ctx.moveTo(76, deckY - 44);
    ctx.lineTo(24, deckY);
    ctx.stroke();
    ctx.fillStyle = '#546e7a';
    ctx.beginPath();
    ctx.moveTo(150, deckY - 34);
    ctx.lineTo(188, deckY - 34);
    ctx.lineTo(182, deckY);
    ctx.lineTo(156, deckY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8fb6c4';
    ctx.beginPath();
    ctx.ellipse(169, deckY - 34, 19, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLanternPost(ctx) {
    var x = L.lanternPostX;
    var topY = L.lanternPostTopY;
    var deckY = L.dockDeckY;
    var time = LC.state.time;
    var tier = LC.state.gear.lantern;
    var flicker = 0.92 + Math.sin(time * 11) * 0.04 + Math.sin(time * 23.7) * 0.04;
    var glowR = (120 + tier * 46) * flicker;

    /* Halo of warm light over the dock and water. */
    var halo = ctx.createRadialGradient(x + 26, topY + 22, 6, x + 26, topY + 22, glowR * 2.1);
    halo.addColorStop(0, 'rgba(255,190,90,0.42)');
    halo.addColorStop(0.5, 'rgba(255,160,70,0.14)');
    halo.addColorStop(1, 'rgba(255,160,70,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x + 26 - glowR * 2.1, topY + 22 - glowR * 2.1, glowR * 4.2, glowR * 4.2);

    /* Post and curved arm. */
    ctx.strokeStyle = '#2c2016';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, deckY);
    ctx.lineTo(x, topY);
    ctx.quadraticCurveTo(x, topY - 16, x + 26, topY - 12);
    ctx.stroke();

    /* Hanging lantern, swaying gently. */
    var sway = Math.sin(time * 1.3) * 0.06;
    ctx.save();
    ctx.translate(x + 26, topY - 12);
    ctx.rotate(sway);
    ctx.strokeStyle = '#2c2016';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 12);
    ctx.stroke();
    ctx.fillStyle = '#3a2c1c';
    ctx.beginPath();
    ctx.moveTo(-15, 22);
    ctx.lineTo(0, 10);
    ctx.lineTo(15, 22);
    ctx.closePath();
    ctx.fill();
    var glass = ctx.createLinearGradient(0, 22, 0, 52);
    glass.addColorStop(0, '#ffe9a8');
    glass.addColorStop(1, '#ffb84d');
    ctx.fillStyle = glass;
    ctx.fillRect(-12, 22, 24, 30);
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.ellipse(0, 38, 5.5, 9 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2016';
    ctx.lineWidth = 3;
    ctx.strokeRect(-12, 22, 24, 30);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(-14, 52, 28, 6);
    ctx.restore();
  }

  function drawAngler(ctx) {
    var st = LC.state;
    var x = L.anglerX;
    var feetY = L.anglerFeetY;
    var time = st.time;
    var lean = 0;
    if (st.mode === 'charging') lean = -0.05 - st.power / 100 * 0.09;
    else if (st.mode === 'casting') lean = 0.14;
    else if (st.mode === 'reeling') lean = -0.1 - st.tension / 100 * 0.1 + (st.holding ? Math.sin(time * 10) * 0.012 : 0);
    else if (st.mode === 'card') lean = 0.03;
    var bob = Math.sin(time * 1.8) * 1.6;
    var hipY = feetY - 78 + bob;
    var shoulderX = x + Math.sin(lean) * 62;
    var shoulderY = hipY - 62;

    ctx.save();
    ctx.lineCap = 'round';
    /* Soft shadow on the planks. */
    ctx.fillStyle = 'rgba(8,10,26,0.4)';
    ctx.beginPath();
    ctx.ellipse(x + 8, feetY + 6, 52, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    /* Legs: waders and boots, braced stance. */
    ctx.strokeStyle = '#2e4a5a';
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(x - 4, hipY);
    ctx.lineTo(x - 22, feetY - 34);
    ctx.lineTo(x - 26, feetY - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 8, hipY);
    ctx.lineTo(x + 30, feetY - 36);
    ctx.lineTo(x + 40, feetY - 6);
    ctx.stroke();
    ctx.fillStyle = '#1d2b33';
    ctx.fillRect(x - 40, feetY - 12, 34, 12);
    ctx.fillRect(x + 28, feetY - 12, 36, 12);

    /* Coat body, mustard-yellow oilskin. */
    var coat = ctx.createLinearGradient(shoulderX - 30, shoulderY, shoulderX + 34, hipY + 16);
    coat.addColorStop(0, '#f2b33d');
    coat.addColorStop(1, '#d98a2b');
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 26, shoulderY + 6);
    ctx.quadraticCurveTo(shoulderX - 34, hipY - 6, x - 24, hipY + 18);
    ctx.lineTo(x + 30, hipY + 18);
    ctx.quadraticCurveTo(shoulderX + 36, hipY - 14, shoulderX + 27, shoulderY + 4);
    ctx.quadraticCurveTo(shoulderX, shoulderY - 12, shoulderX - 26, shoulderY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,52,10,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shoulderX + 2, shoulderY + 2);
    ctx.lineTo(x + 4, hipY + 16);
    ctx.stroke();
    /* Pocket with a spare lure peeking out. */
    ctx.fillStyle = '#c97a24';
    ctx.fillRect(x + 8, hipY - 16, 22, 18);
    ctx.fillStyle = '#ff7a59';
    ctx.beginPath();
    ctx.arc(x + 19, hipY - 18, 5, 0, Math.PI * 2);
    ctx.fill();

    /* Scarf, fluttering. */
    var flutter = Math.sin(time * 3.4) * 5;
    ctx.fillStyle = '#c73e54';
    ctx.beginPath();
    ctx.moveTo(shoulderX - 14, shoulderY - 4);
    ctx.quadraticCurveTo(shoulderX - 46, shoulderY + 8 + flutter, shoulderX - 58, shoulderY + 30 + flutter);
    ctx.lineTo(shoulderX - 38, shoulderY + 34 + flutter);
    ctx.quadraticCurveTo(shoulderX - 24, shoulderY + 16, shoulderX - 8, shoulderY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(shoulderX + 2, shoulderY - 2, 21, 10, 0.1, 0, Math.PI * 2);
    ctx.fill();

    /* Head with beanie. */
    var headX = shoulderX + 6;
    var headY = shoulderY - 30;
    ctx.fillStyle = '#f0b98a';
    ctx.beginPath();
    ctx.arc(headX, headY, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e6f8e';
    ctx.beginPath();
    ctx.arc(headX, headY - 4, 22, Math.PI * 1.02, Math.PI * 2.02);
    ctx.quadraticCurveTo(headX + 22, headY - 12, headX - 22, headY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(headX - 23, headY - 14, 46, 9);
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(headX, headY - 28, 7, 0, Math.PI * 2);
    ctx.fill();
    /* Face: eye, rosy cheek, determined mouth. */
    ctx.fillStyle = '#23203a';
    ctx.beginPath();
    ctx.arc(headX + 11, headY + 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,122,89,0.55)';
    ctx.beginPath();
    ctx.arc(headX + 14, headY + 9, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a4a2b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (st.mode === 'card') ctx.arc(headX + 10, headY + 9, 6, 0.15, Math.PI * 0.75);
    else ctx.moveTo(headX + 7, headY + 13), ctx.lineTo(headX + 16, headY + 12);
    ctx.stroke();

    /* Arms reaching to the rod grip; rear hand works the reel. */
    var pose = LC.rodPose();
    ctx.strokeStyle = '#e8a33a';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(shoulderX + 14, shoulderY + 12);
    ctx.quadraticCurveTo(shoulderX + 44, shoulderY + 34, pose.baseX + 16, pose.baseY - 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(shoulderX + 8, shoulderY + 18);
    ctx.quadraticCurveTo(shoulderX + 34, shoulderY + 52, pose.baseX - 4, pose.baseY + 12);
    ctx.stroke();
    ctx.fillStyle = '#f0b98a';
    ctx.beginPath();
    ctx.arc(pose.baseX + 16, pose.baseY - 4, 8, 0, Math.PI * 2);
    ctx.arc(pose.baseX - 4, pose.baseY + 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRodAndLine(ctx) {
    var st = LC.state;
    var pose = LC.rodPose();
    /* Line first, under the rod blank. */
    var target = null;
    if (st.mode === 'casting' || st.mode === 'waiting' || st.mode === 'bite') {
      target = { x: st.bobber.x, y: st.bobber.y };
    } else if (st.mode === 'reeling' && st.hooked) {
      var fp = LC.hookedFishPos();
      target = { x: fp.x + 30, y: fp.y - 6 };
    }
    if (target) {
      var taut = st.mode === 'reeling' ? st.tension / 100 : 0.25;
      var midX = (pose.tipX + target.x) / 2;
      var midY = (pose.tipY + target.y) / 2 + (1 - taut) * 46;
      ctx.strokeStyle = st.mode === 'reeling' && st.tension > 78
        ? 'rgba(255,120,120,0.95)' : 'rgba(244,240,220,0.85)';
      ctx.lineWidth = st.mode === 'reeling' ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.moveTo(pose.tipX, pose.tipY);
      ctx.quadraticCurveTo(midX, midY, target.x, target.y);
      ctx.stroke();
    }
    /* Rod blank, tapered, with guide rings and a cork grip. */
    var grad = ctx.createLinearGradient(pose.baseX, pose.baseY, pose.tipX, pose.tipY);
    grad.addColorStop(0, '#6e4a2f');
    grad.addColorStop(0.25, '#8a5a38');
    grad.addColorStop(1, '#4a3421');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(pose.baseX - 26, pose.baseY + 20);
    ctx.quadraticCurveTo(pose.ctrlX, pose.ctrlY, pose.tipX, pose.tipY);
    ctx.stroke();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(pose.baseX - 26, pose.baseY + 20);
    ctx.lineTo(pose.baseX + 8, pose.baseY - 6);
    ctx.stroke();
    /* Reel spool. */
    ctx.fillStyle = '#37474f';
    ctx.beginPath();
    ctx.arc(pose.baseX + 2, pose.baseY + 16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#90a4ae';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pose.baseX + 2, pose.baseY + 16, 7, st.reelSpin, st.reelSpin + Math.PI * 1.4);
    ctx.stroke();
    /* Guide rings along the blank. */
    ctx.strokeStyle = 'rgba(200,215,225,0.8)';
    ctx.lineWidth = 2;
    [0.45, 0.68, 0.88].forEach(function (t) {
      var gx = (1 - t) * (1 - t) * pose.baseX + 2 * (1 - t) * t * pose.ctrlX + t * t * pose.tipX;
      var gy = (1 - t) * (1 - t) * pose.baseY + 2 * (1 - t) * t * pose.ctrlY + t * t * pose.tipY;
      ctx.beginPath();
      ctx.arc(gx, gy + 5, 4.5 - t * 1.6, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  function drawBobber(ctx) {
    var st = LC.state;
    if (!st.bobber.visible) return;
    var bobY = st.bobber.y;
    if (st.mode === 'waiting' || st.mode === 'bite') {
      bobY += Math.sin(st.time * 2.4) * 2.4 + st.bobber.dip * 7;
    }
    ctx.save();
    ctx.translate(st.bobber.x, bobY);
    ctx.rotate(Math.sin(st.time * 2.1) * 0.14);
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(0, 0, 10, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-2, -24, 4, 15);
    ctx.fillStyle = '#ffc94d';
    ctx.beginPath();
    ctx.arc(0, -26, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAimMarker(ctx) {
    var st = LC.state;
    if (st.mode !== 'idle' && st.mode !== 'charging') return;
    if (st.shopOpen || st.helpOpen) return;
    var x = st.mode === 'charging'
      ? LC.clamp(st.aimX + (st.power - 62) * 1.35, L.castMinX, L.castMaxX)
      : st.aimX;
    var pulse = 1 + Math.sin(st.time * 4) * 0.08;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,201,77,0.9)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.ellipse(x, L.waterTopY + 10, 42 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,201,77,0.9)';
    ctx.beginPath();
    ctx.arc(x, L.waterTopY + 10, 3.6, 0, Math.PI * 2);
    ctx.fill();
    /* Dotted preview arc while charging. */
    if (st.mode === 'charging') {
      var pose = LC.rodPose();
      ctx.fillStyle = 'rgba(244,234,210,0.75)';
      for (var i = 1; i <= 9; i++) {
        var t = i / 10;
        var px = LC.lerp(pose.tipX, x, t);
        var py = LC.lerp(pose.tipY, L.waterTopY + 8, t) - Math.sin(t * Math.PI) * (150 + st.power * 1.1);
        ctx.beginPath();
        ctx.arc(px, py, 3 - t * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawHookedFish(ctx) {
    var st = LC.state;
    if (st.mode !== 'reeling' || !st.hooked) return;
    var pos = LC.hookedFishPos();
    var sp = st.hooked.species;
    var size = 74 + sp.rarity * 22 + (st.hooked.kg / sp.kgMax) * 46;
    var dir = st.leapT >= 0 ? 1 : (st.bursting ? 1 : -1);
    /* Underwater the fish faces away while bursting, toward us while calm. */
    LC.drawFish(ctx, sp, pos.x, pos.y, size, dir, st.time * (st.bursting ? 13 : 7), {
      rot: pos.rot * dir,
      glow: sp.rarity >= 4,
      openMouth: st.leapT >= 0
    });
    if (st.leapT >= 0) {
      /* Droplets trailing the leap. */
      ctx.fillStyle = 'rgba(207,233,247,0.8)';
      for (var i = 0; i < 7; i++) {
        var dx = pos.x - 30 - i * 13;
        var dy = pos.y + 26 + i * 9 + Math.sin(st.time * 9 + i) * 4;
        ctx.beginPath();
        ctx.arc(dx, dy, 3.4 - i * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawParticles(ctx) {
    ctx.save();
    LC.state.particles.forEach(function (p) {
      var t = p.life / p.ttl;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        var s = p.size * (1 - t * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.7);
        ctx.lineTo(s * 0.45, 0);
        ctx.lineTo(0, s * 1.7);
        ctx.lineTo(-s * 0.45, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  function drawFireflies(ctx) {
    var time = LC.state.time;
    var night = LC.nightFactor();
    ctx.save();
    LC.state.fireflies.forEach(function (f) {
      var x = f.x + Math.sin(time * f.speed + f.phase) * f.drift;
      var y = f.y + Math.cos(time * f.speed * 1.3 + f.phase * 1.7) * 16;
      var glow = Math.pow(0.5 + 0.5 * Math.sin(time * 1.8 + f.phase * 3), 2);
      ctx.globalAlpha = (0.25 + night * 0.75) * glow;
      var halo = ctx.createRadialGradient(x, y, 0, x, y, 13);
      halo.addColorStop(0, 'rgba(255,240,170,0.9)');
      halo.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  /* Kelp beds, rocks and shells along the harbor floor. */
  function drawSeabed(ctx) {
    var time = LC.state.time;
    ctx.save();
    /* Sandy floor glow at the very bottom. */
    var floor = ctx.createLinearGradient(0, LC.H - 46, 0, LC.H);
    floor.addColorStop(0, 'rgba(90,80,60,0)');
    floor.addColorStop(1, 'rgba(90,80,60,0.35)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, LC.H - 46, LC.W, 46);
    /* Rocks. */
    ctx.fillStyle = 'rgba(24,34,58,0.9)';
    [[520, 706, 66, 26], [700, 714, 92, 30], [1010, 708, 74, 28], [1190, 716, 88, 26], [430, 716, 52, 20]].forEach(function (r) {
      ctx.beginPath();
      ctx.ellipse(r[0], r[1], r[2], r[3], 0, Math.PI, Math.PI * 2);
      ctx.fill();
    });
    /* Swaying kelp strands with leaf blades. */
    var kelpSpots = [486, 560, 648, 920, 1086, 1164, 1246];
    kelpSpots.forEach(function (baseX, idx) {
      var height = 74 + (idx % 3) * 30;
      var sway = Math.sin(time * 0.9 + idx * 1.7) * 13;
      ctx.strokeStyle = 'rgba(46,140,100,0.75)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, LC.H);
      ctx.quadraticCurveTo(baseX + sway * 0.4, LC.H - height * 0.55, baseX + sway, LC.H - height);
      ctx.stroke();
      ctx.fillStyle = 'rgba(72,180,120,0.7)';
      for (var b = 1; b <= 3; b++) {
        var t = b / 3.4;
        var bx = baseX + sway * t * t;
        var by = LC.H - height * t;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate((b % 2 === 0 ? 1 : -1) * (0.7 + Math.sin(time * 1.3 + idx + b) * 0.16));
        ctx.beginPath();
        ctx.ellipse(13, 0, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
    /* A half-buried treasure chest someone dropped long ago. */
    ctx.save();
    ctx.translate(812, LC.H - 16);
    ctx.rotate(-0.06);
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(-30, -20, 60, 22);
    ctx.beginPath();
    ctx.ellipse(0, -20, 30, 13, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(-4, -32, 8, 34);
    ctx.beginPath();
    ctx.arc(0, -12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  /* Gulls heading home across the dusk, wings beating. */
  function drawBirds(ctx) {
    var time = LC.state.time;
    if (LC.nightFactor() > 0.75) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(20,18,44,0.8)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (var i = 0; i < 4; i++) {
      var speed = 26 + i * 5;
      var x = ((time * speed + i * 340) % (LC.W + 240)) - 120;
      var y = 120 + i * 34 + Math.sin(time * 0.8 + i * 2.1) * 12;
      var flap = Math.sin(time * 7 + i * 1.9) * 7;
      var w = 17 - i * 1.6;
      ctx.beginPath();
      ctx.moveTo(x - w, y - flap);
      ctx.quadraticCurveTo(x - w * 0.4, y + 3, x, y);
      ctx.quadraticCurveTo(x + w * 0.4, y + 3, x + w, y - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* A shooting star every so often, once the sky is dark enough. */
  function drawShootingStar(ctx) {
    var time = LC.state.time;
    var cycle = time % 19;
    if (cycle > 1.1 || LC.nightFactor() < 0.35) return;
    var t = cycle / 1.1;
    var seedIdx = Math.floor(time / 19);
    var startX = 240 + (seedIdx * 397) % 760;
    var startY = 56 + (seedIdx * 131) % 110;
    var x = startX + t * 300;
    var y = startY + t * 128;
    var alpha = Math.sin(t * Math.PI) * 0.9;
    ctx.save();
    var grad = ctx.createLinearGradient(x, y, x - 130, y - 55);
    grad.addColorStop(0, 'rgba(255,250,225,' + alpha.toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(255,250,225,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 130, y - 55);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,250,225,' + alpha.toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawVignette(ctx) {
    var g = ctx.createRadialGradient(LC.W / 2, LC.H / 2, LC.H * 0.52, LC.W / 2, LC.H / 2, LC.H * 1.05);
    g.addColorStop(0, 'rgba(4,6,20,0)');
    g.addColorStop(1, 'rgba(4,6,20,0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LC.W, LC.H);
  }

  /* Full scene, back to front. */
  LC.drawScene = function (ctx) {
    var stops = phaseStops();
    drawSky(ctx, stops);
    drawStars(ctx);
    drawShootingStar(ctx);
    drawMoon(ctx);
    drawBirds(ctx);
    drawClouds(ctx);
    drawMountains(ctx);
    drawHarborSilhouettes(ctx);
    drawLighthouse(ctx);
    drawWater(ctx, stops);
    drawReflections(ctx);
    drawSeabed(ctx);
    drawAmbientFish(ctx);
    if (LC.state.leapT < 0) drawHookedFish(ctx);
    drawSurfaceWaves(ctx);
    drawRipples(ctx);
    drawAimMarker(ctx);
    drawDock(ctx);
    drawLanternPost(ctx);
    drawAngler(ctx);
    drawRodAndLine(ctx);
    drawBobber(ctx);
    if (LC.state.leapT >= 0) drawHookedFish(ctx);
    drawParticles(ctx);
    drawFireflies(ctx);
    drawVignette(ctx);
  };
})();

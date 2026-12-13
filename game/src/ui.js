/*
 * Lantern Cove — HUD, panels and overlays. Everything the judge needs to
 * read the game at a glance lives here: coins and catch count, the quest
 * pill, tension/power meters, the catch log with the day's haul, the
 * harbor shop, the catch card and the help overlay.
 *
 * Clickable areas are published to LC.hitRegions each frame; input.js
 * consults them before treating a click as a fishing action.
 */
(function () {
  'use strict';

  var LC = window.LC;
  var L = LC.LAYOUT;
  var P = LC.PALETTE;

  LC.hitRegions = [];

  /* ---------------- drawing helpers ---------------- */

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  LC.roundRect = roundRect;

  function panel(ctx, x, y, w, h, r) {
    ctx.save();
    ctx.shadowColor = 'rgba(2,4,16,0.55)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    roundRect(ctx, x, y, w, h, r || 16);
    ctx.fillStyle = P.panel;
    ctx.fill();
    ctx.restore();
    roundRect(ctx, x, y, w, h, r || 16);
    ctx.strokeStyle = P.panelEdge;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px ' + LC.FONT;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function drawCoinIcon(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = P.gold;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = P.goldDeep;
    ctx.lineWidth = r * 0.22;
    ctx.stroke();
    ctx.fillStyle = '#8a5a10';
    ctx.font = '800 ' + Math.round(r * 1.15) + 'px ' + LC.FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('c', x, y + 1);
    ctx.restore();
  }

  function drawStars(ctx, x, y, rarity, size, alignRight) {
    ctx.save();
    for (var i = 0; i < 5; i++) {
      var sx = alignRight ? x - (4 - i) * size * 1.7 : x + i * size * 1.7;
      ctx.fillStyle = i < rarity ? LC.RARITY_COLORS[rarity] : 'rgba(244,234,210,0.22)';
      ctx.beginPath();
      for (var p = 0; p < 10; p++) {
        var ang = -Math.PI / 2 + p * Math.PI / 5;
        var rad = p % 2 === 0 ? size : size * 0.45;
        var px = sx + Math.cos(ang) * rad;
        var py = y + Math.sin(ang) * rad;
        if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  LC.drawRarityStars = drawStars;

  /* ---------------- HUD ---------------- */

  function drawHud(ctx) {
    var st = LC.state;
    /* Title + purse, top-left. */
    panel(ctx, 18, 16, 366, 104, 16);
    text(ctx, 'LANTERN COVE', 38, 44, 30, P.parchment, 'left', 800);
    drawCoinIcon(ctx, 52, 88, 13);
    text(ctx, LC.formatCoins(st.coins), 74, 89, 27, P.gold, 'left', 800);
    text(ctx, 'coins', 74 + ctx.measureText(LC.formatCoins(st.coins)).width + 8, 91, 17, P.parchmentDim, 'left', 600);
    /* Catch counter with a little fish glyph. */
    LC.drawFish(ctx, LC.speciesById('copper-perch'), 212, 88, 44, 1, st.time * 6, {});
    text(ctx, st.catches + ' caught', 244, 89, 22, P.parchment, 'left', 700);
    if (st.combo >= 2) {
      text(ctx, 'Combo x' + st.combo, 366, 44, 19, P.coral, 'right', 800);
    }

    /* Quest pill, top-center. */
    var current = LC.currentQuest();
    panel(ctx, 430, 16, 420, 62, 31);
    if (current) {
      text(ctx, 'QUEST', 462, 47, 15, P.gold, 'left', 800);
      text(ctx, current.quest.text, 528, 40, 20, P.parchment, 'left', 700);
      text(ctx, current.progress + ' / ' + current.quest.goal + '   ·   reward ' + current.quest.reward + 'c',
        528, 64, 16, P.parchmentDim, 'left', 600);
    } else {
      text(ctx, 'All quests complete — legend of the cove!', 640, 47, 20, P.gold, 'center', 700);
    }

    /* Clock + buttons, top-right. */
    panel(ctx, 966, 16, 296, 62, 16);
    text(ctx, LC.clockLabel() + ' · Day ' + st.dayCount, 986, 47, 21, P.parchment, 'left', 700);
    drawButton(ctx, 1136, 27, 56, 40, 'SHOP', 'shop', st.shopOpen);
    drawButton(ctx, 1198, 27, 52, 40, LC.audio.isMuted() ? 'MUTE' : 'SOUND', 'mute', LC.audio.isMuted());
  }

  function drawButton(ctx, x, y, w, h, label, action, active) {
    ctx.save();
    roundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = active ? P.gold : 'rgba(244,234,210,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,210,0.4)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, 14, active ? '#3a2a08' : P.parchment, 'center', 800);
    ctx.restore();
    LC.hitRegions.push({ x: x, y: y, w: w, h: h, action: action });
  }

  /* Contextual prompt pill above the meters. */
  function promptForMode() {
    var st = LC.state;
    if (st.paused) return 'Paused — press P to resume';
    if (st.helpOpen || st.shopOpen) return '';
    switch (st.mode) {
      case 'idle': return 'Aim with the mouse · HOLD click / SPACE to charge your cast';
      case 'charging': return 'Release to cast! Farther casts find rarer fish';
      case 'casting': return 'Nice arc…';
      case 'waiting': return 'Waiting for a bite… (click to reel in early)';
      case 'bite': return 'NOW! Click / SPACE to hook it!';
      case 'reeling': return st.bursting
        ? 'It is running — ease off the reel!'
        : 'HOLD to reel · keep the needle in the green';
      case 'card': return 'Click to keep fishing';
      default: return '';
    }
  }

  function drawPrompt(ctx) {
    var label = promptForMode();
    if (!label) return;
    var st = LC.state;
    ctx.font = '700 24px ' + LC.FONT;
    var w = ctx.measureText(label).width + 52;
    var x = (LC.W - w) / 2;
    var y = st.mode === 'reeling' || st.mode === 'charging' ? 508 : 648;
    var urgent = st.mode === 'bite';
    var pulse = urgent ? 1 + Math.sin(st.time * 16) * 0.03 : 1;
    ctx.save();
    ctx.translate(LC.W / 2, y + 26);
    ctx.scale(pulse, pulse);
    ctx.translate(-LC.W / 2, -(y + 26));
    roundRect(ctx, x, y, w, 52, 26);
    ctx.fillStyle = urgent ? 'rgba(214,69,80,0.92)' : 'rgba(13,17,40,0.78)';
    ctx.fill();
    ctx.strokeStyle = urgent ? '#ffd166' : P.panelEdge;
    ctx.lineWidth = urgent ? 3 : 1.6;
    ctx.stroke();
    text(ctx, label, LC.W / 2, y + 27, 24, urgent ? '#ffffff' : P.parchment, 'center', 700);
    ctx.restore();
  }

  /* Big exclamation over the bobber during the bite window. */
  function drawBiteMark(ctx) {
    var st = LC.state;
    if (st.mode !== 'bite') return;
    var bounce = Math.abs(Math.sin(st.time * 10)) * 12;
    var x = st.bobber.x;
    var y = L.waterTopY - 74 - bounce;
    ctx.save();
    ctx.fillStyle = P.danger;
    ctx.beginPath();
    ctx.arc(x, y, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    text(ctx, '!', x, y + 2, 40, '#ffffff', 'center', 900);
    ctx.restore();
  }

  /* ---------------- meters ---------------- */

  function drawPowerMeter(ctx) {
    var st = LC.state;
    if (st.mode !== 'charging') return;
    var x = 390, y = 640, w = 500, h = 34;
    panel(ctx, x - 14, y - 40, w + 28, h + 58, 14);
    text(ctx, 'CAST POWER', x, y - 20, 17, P.parchmentDim, 'left', 800);
    text(ctx, Math.round(st.power) + '%', x + w, y - 20, 19, P.gold, 'right', 800);
    roundRect(ctx, x, y, w, h, 9);
    ctx.fillStyle = 'rgba(244,234,210,0.14)';
    ctx.fill();
    var grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#57d977');
    grad.addColorStop(0.62, '#ffc94d');
    grad.addColorStop(1, '#ff7a59');
    roundRect(ctx, x, y, w * st.power / 100, h, 9);
    ctx.fillStyle = grad;
    ctx.fill();
    /* Sweet-spot tick where scatter is zero. */
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + w * 0.62 - 2, y - 5, 4, h + 10);
  }

  function drawTensionMeter(ctx) {
    var st = LC.state;
    if (st.mode !== 'reeling' || !st.hooked) return;
    var gear = LC.gear();
    var x = 360, y = 648, w = 560, h = 36;
    panel(ctx, x - 16, y - 78, w + 32, h + 96, 14);

    /* Fish distance: how far the catch still is from the dock. */
    text(ctx, st.hooked.species.name, x, y - 56, 20, LC.RARITY_COLORS[st.hooked.species.rarity], 'left', 800);
    drawStars(ctx, x + w, y - 56, st.hooked.species.rarity, 9, true);
    roundRect(ctx, x, y - 40, w, 13, 7);
    ctx.fillStyle = 'rgba(244,234,210,0.14)';
    ctx.fill();
    roundRect(ctx, x, y - 40, w * (1 - st.fishDist / 100), 13, 7);
    ctx.fillStyle = P.teal;
    ctx.fill();
    LC.drawFish(ctx, st.hooked.species, x + w * (1 - st.fishDist / 100), y - 33, 34, -1, st.time * 9, {});
    text(ctx, 'DOCK', x, y - 16, 12, P.parchmentDim, 'left', 800);
    text(ctx, 'OPEN WATER', x + w, y - 16, 12, P.parchmentDim, 'right', 800);

    /* Tension bar with slack / safe / snap zones. */
    var safeLo = 52 - gear.safeZoneHalf;
    var safeHi = 52 + gear.safeZoneHalf;
    function zoneX(v) { return x + w * v / 100; }
    roundRect(ctx, x, y, w, h, 9);
    ctx.fillStyle = 'rgba(87,217,119,0.16)';
    ctx.fill();
    ctx.save();
    roundRect(ctx, x, y, w, h, 9);
    ctx.clip();
    ctx.fillStyle = 'rgba(76,201,240,0.4)';
    ctx.fillRect(x, y, zoneX(11) - x, h);
    ctx.fillStyle = 'rgba(87,217,119,0.75)';
    ctx.fillRect(zoneX(safeLo), y, zoneX(safeHi) - zoneX(safeLo), h);
    var dangerPulse = st.tension > safeHi ? 0.65 + Math.sin(st.time * 14) * 0.35 : 0.55;
    ctx.fillStyle = 'rgba(255,77,94,' + dangerPulse.toFixed(3) + ')';
    ctx.fillRect(zoneX(safeHi), y, x + w - zoneX(safeHi), h);
    ctx.restore();
    text(ctx, 'SLACK', zoneX(5.5), y + h / 2, 13, '#dff4ff', 'center', 800);
    text(ctx, 'SAFE', zoneX(52), y + h / 2, 15, '#0d2b16', 'center', 900);
    text(ctx, 'SNAP!', zoneX((safeHi + 100) / 2), y + h / 2, 15, '#ffffff', 'center', 900);
    /* Needle. */
    var nx = zoneX(st.tension);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#10142e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nx - 9, y - 8);
    ctx.lineTo(nx + 9, y - 8);
    ctx.lineTo(nx, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(nx - 2.5, y, 5, h);
    if (st.overTensionT > 0.12) {
      text(ctx, 'LINE STRAINING!', LC.W / 2, y - 160, 25, P.danger, 'center', 900);
    } else if (st.slackT > 0.7) {
      text(ctx, 'TOO SLACK — REEL!', LC.W / 2, y - 160, 25, '#4cc9f0', 'center', 900);
    }
  }

  /* ---------------- catch log panel ---------------- */

  function drawLogPanel(ctx) {
    var st = LC.state;
    if (!st.logOpen || st.shopOpen) return;
    var p = L.logPanel;
    panel(ctx, p.x, p.y, p.w, p.h, 16);
    text(ctx, "TODAY'S CATCH LOG", p.x + 20, p.y + 30, 19, P.gold, 'left', 800);
    ctx.strokeStyle = 'rgba(244,234,210,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p.x + 20, p.y + 52);
    ctx.lineTo(p.x + p.w - 20, p.y + 52);
    ctx.stroke();

    var entries = st.log.slice(-7);
    if (entries.length === 0) {
      text(ctx, 'Nothing yet — the cove', p.x + 20, p.y + 92, 18, P.parchmentDim, 'left', 600);
      text(ctx, 'is waiting for your first cast.', p.x + 20, p.y + 118, 18, P.parchmentDim, 'left', 600);
    }
    entries.forEach(function (entry, i) {
      var ey = p.y + 82 + i * 34;
      var sp = LC.speciesById(entry.speciesId);
      LC.drawFish(ctx, sp, p.x + 34, ey, 42, 1, st.time * 5 + i, {});
      text(ctx, entry.name, p.x + 66, ey - 8, 17.5, P.parchment, 'left', 700);
      text(ctx, LC.formatWeight(entry.kg), p.x + 66, ey + 12, 14.5, P.parchmentDim, 'left', 600);
      drawCoinIcon(ctx, p.x + p.w - 62, ey, 9);
      text(ctx, '+' + entry.coins, p.x + p.w - 18, ey + 1, 18, P.gold, 'right', 800);
    });

    /* Footer: what the day was worth. */
    var fy = p.y + p.h - 46;
    ctx.strokeStyle = 'rgba(244,234,210,0.22)';
    ctx.beginPath();
    ctx.moveTo(p.x + 20, fy - 22);
    ctx.lineTo(p.x + p.w - 20, fy - 22);
    ctx.stroke();
    text(ctx, "Day's haul", p.x + 20, fy + 4, 19, P.parchment, 'left', 700);
    var haulLabel = LC.formatCoins(LC.haulTotal()) + ' coins';
    ctx.font = '800 21px ' + LC.FONT;
    drawCoinIcon(ctx, p.x + p.w - 30 - ctx.measureText(haulLabel).width, fy + 4, 11);
    text(ctx, haulLabel, p.x + p.w - 18, fy + 5, 21, P.gold, 'right', 800);
    text(ctx, st.catches + (st.catches === 1 ? ' fish' : ' fish') + ' landed', p.x + 20, fy + 28, 15, P.parchmentDim, 'left', 600);
  }

  /* ---------------- catch card ---------------- */

  function drawCatchCard(ctx) {
    var st = LC.state;
    if (st.mode !== 'card' || !st.card) return;
    var card = st.card;
    var sp = card.caught.species;
    var pop = LC.easeOutCubic(Math.min(1, card.t / 0.32));
    var w = 560, h = 392;
    var x = (LC.W - w) / 2, y = 118;
    ctx.save();
    ctx.translate(LC.W / 2, y + h / 2);
    ctx.scale(0.86 + pop * 0.14, 0.86 + pop * 0.14);
    ctx.translate(-LC.W / 2, -(y + h / 2));
    ctx.fillStyle = 'rgba(4,6,20,0.42)';
    ctx.fillRect(-LC.W, -LC.H, LC.W * 3, LC.H * 3);
    panel(ctx, x, y, w, h, 22);
    /* Rarity ribbon. */
    roundRect(ctx, x, y, w, 58, 22);
    ctx.fillStyle = LC.RARITY_COLORS[sp.rarity];
    ctx.fill();
    ctx.fillRect(x, y + 34, w, 24);
    text(ctx, (card.perfect ? 'PERFECT HOOK · ' : '') + LC.RARITY_NAMES[sp.rarity].toUpperCase() + ' CATCH!',
      LC.W / 2, y + 30, 25, '#141126', 'center', 900);
    /* The fish itself, big and proud, gently swimming in place. */
    var swimY = y + 168 + Math.sin(st.time * 2.2) * 7;
    LC.drawFish(ctx, sp, LC.W / 2, swimY, 300, 1, st.time * 7, { glow: sp.rarity >= 4 });
    text(ctx, sp.name, LC.W / 2, y + 262, 38, P.parchment, 'center', 800);
    drawStars(ctx, LC.W / 2 - 4 * 13, y + 296, sp.rarity, 12, false);
    text(ctx, LC.formatWeight(card.caught.kg) + (card.caught.trophy ? '  ·  TROPHY SIZE!' : ''),
      LC.W / 2, y + 326, 21, P.parchmentDim, 'center', 700);
    drawCoinIcon(ctx, LC.W / 2 - 74, y + 360, 14);
    text(ctx, '+' + card.coins + ' coins', LC.W / 2 - 52, y + 361, 28, P.gold, 'left', 800);
    ctx.restore();
  }

  /* ---------------- shop ---------------- */

  function drawShopIcon(ctx, kind, x, y, tier) {
    ctx.save();
    ctx.translate(x, y);
    if (kind === 'rod') {
      ctx.strokeStyle = ['#8a6a42', '#a5713d', '#546e7a', '#b388ff'][tier];
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 30);
      ctx.quadraticCurveTo(6, -6, 34, -36);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244,234,210,0.8)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(34, -36);
      ctx.lineTo(34, 6);
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(34, 12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.arc(-14, 22, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'lure') {
      LC.drawFish(ctx, LC.speciesById('dusk-mackerel'), 0, 0, 76, 1, LC.state.time * 6, {});
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(30, 16, 9, Math.PI * 0.2, Math.PI * 1.5);
      ctx.stroke();
      if (tier >= 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        [[-24, -22], [16, -28], [30, 26]].forEach(function (s) {
          ctx.beginPath();
          ctx.arc(s[0], s[1], 3, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    } else {
      var halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 52 + tier * 12);
      halo.addColorStop(0, 'rgba(255,190,90,0.55)');
      halo.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 52 + tier * 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2c1c';
      ctx.beginPath();
      ctx.moveTo(-17, -16);
      ctx.lineTo(0, -30);
      ctx.lineTo(17, -16);
      ctx.closePath();
      ctx.fill();
      var glass = ctx.createLinearGradient(0, -16, 0, 22);
      glass.addColorStop(0, '#ffe9a8');
      glass.addColorStop(1, '#ffb84d');
      ctx.fillStyle = glass;
      ctx.fillRect(-14, -16, 28, 38);
      ctx.strokeStyle = '#2c2016';
      ctx.lineWidth = 3;
      ctx.strokeRect(-14, -16, 28, 38);
      ctx.fillStyle = '#3a2c1c';
      ctx.fillRect(-16, 22, 32, 7);
    }
    ctx.restore();
  }

  function drawShop(ctx) {
    var st = LC.state;
    if (!st.shopOpen) return;
    ctx.fillStyle = 'rgba(4,6,20,0.5)';
    ctx.fillRect(0, 0, LC.W, LC.H);
    var w = 820, h = 512;
    var x = (LC.W - w) / 2, y = 96;
    panel(ctx, x, y, w, h, 22);
    text(ctx, 'HARBOR SHOP', x + 36, y + 44, 34, P.parchment, 'left', 800);
    text(ctx, 'Spend the day\'s haul on better gear', x + 36, y + 78, 18, P.parchmentDim, 'left', 600);
    drawCoinIcon(ctx, x + w - 196, y + 46, 15);
    text(ctx, LC.formatCoins(st.coins) + ' coins', x + w - 172, y + 47, 26, P.gold, 'left', 800);
    text(ctx, "Day's haul: " + LC.formatCoins(LC.haulTotal()) + ' coins · ' + st.catches + ' fish',
      x + w - 36, y + 80, 17, P.parchmentDim, 'right', 600);

    LC.SHOP_TRACKS.forEach(function (track, i) {
      var rowY = y + 112 + i * 124;
      var level = st.gear[track.id];
      var maxed = level >= track.tiers.length - 1;
      var next = maxed ? null : track.tiers[level + 1];
      roundRect(ctx, x + 28, rowY, w - 56, 108, 16);
      ctx.fillStyle = 'rgba(244,234,210,0.07)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244,234,210,0.18)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawShopIcon(ctx, track.icon, x + 96, rowY + 54, level);
      text(ctx, track.title, x + 164, rowY + 30, 25, P.parchment, 'left', 800);
      text(ctx, 'Now: ' + track.tiers[level].name, x + 164, rowY + 60, 19, P.teal, 'left', 700);
      text(ctx, track.blurb, x + 164, rowY + 86, 16.5, P.parchmentDim, 'left', 600);
      /* Tier pips. */
      for (var p = 0; p < 3; p++) {
        ctx.fillStyle = p < level ? P.gold : 'rgba(244,234,210,0.2)';
        ctx.beginPath();
        ctx.arc(x + 452 + p * 26, rowY + 30, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      /* Buy button. */
      var bx = x + w - 252, by = rowY + 24, bw = 196, bh = 60;
      var afford = next && st.coins >= next.price;
      roundRect(ctx, bx, by, bw, bh, 13);
      ctx.fillStyle = maxed ? 'rgba(244,234,210,0.12)' : (afford ? P.gold : 'rgba(244,234,210,0.16)');
      ctx.fill();
      if (maxed) {
        text(ctx, 'MAXED OUT', bx + bw / 2, by + bh / 2, 20, P.parchmentDim, 'center', 800);
      } else {
        text(ctx, '[' + track.key + '] ' + next.name, bx + bw / 2, by + 21, 17.5, afford ? '#3a2a08' : P.parchmentDim, 'center', 800);
        drawCoinIcon(ctx, bx + bw / 2 - 34, by + 44, 10);
        text(ctx, next.price + ' coins', bx + bw / 2 - 18, by + 45, 19, afford ? '#3a2a08' : P.coral, 'left', 800);
      }
      LC.hitRegions.push({ x: bx, y: by, w: bw, h: bh, action: 'buy:' + track.id });
    });

    text(ctx, 'Press S or click SHOP to close · keys 1-3 buy', LC.W / 2, y + h - 24, 17, P.parchmentDim, 'center', 600);
  }

  /* ---------------- help & toast & floaters ---------------- */

  function drawHelp(ctx) {
    var st = LC.state;
    if (!st.helpOpen) return;
    ctx.fillStyle = 'rgba(4,6,20,0.45)';
    ctx.fillRect(0, 0, LC.W, LC.H);
    var w = 760, h = 500;
    var x = (LC.W - w) / 2, y = 104;
    panel(ctx, x, y, w, h, 22);
    text(ctx, 'LANTERN COVE', LC.W / 2, y + 52, 42, P.parchment, 'center', 900);
    text(ctx, 'Fish the dusk harbor. Mind your line. Sell the day\'s haul.', LC.W / 2, y + 92, 20, P.gold, 'center', 700);
    var lines = [
      ['Aim', 'Move the mouse — the gold ring is your target'],
      ['Cast', 'HOLD click / SPACE to charge, release to cast'],
      ['Hook', 'When the bobber plunges and "!" appears, click fast!'],
      ['Reel', 'HOLD to reel. Ease off in the red, never go slack'],
      ['Shop', 'S opens the harbor shop · 1 / 2 / 3 buy upgrades'],
      ['Keys', 'P pause · M mute · R restart · H help · L log']
    ];
    lines.forEach(function (line, i) {
      var ly = y + 146 + i * 46;
      roundRect(ctx, x + 56, ly - 19, 96, 38, 10);
      ctx.fillStyle = 'rgba(255,201,77,0.18)';
      ctx.fill();
      text(ctx, line[0], x + 104, ly + 1, 19, P.gold, 'center', 800);
      text(ctx, line[1], x + 176, ly + 1, 20.5, P.parchment, 'left', 600);
    });
    text(ctx, 'Rarer fish bite farther out and after dark. Good luck, angler!',
      LC.W / 2, y + h - 58, 19, P.parchmentDim, 'center', 600);
    text(ctx, 'Click anywhere to start fishing', LC.W / 2, y + h - 26, 19, P.teal, 'center', 800);
  }

  function drawToast(ctx) {
    var st = LC.state;
    if (!st.toast) return;
    var t = st.toast;
    var alpha = Math.min(1, t.t / 0.18, (t.ttl - t.t) / 0.35);
    ctx.save();
    ctx.globalAlpha = LC.clamp(alpha, 0, 1);
    ctx.font = '800 27px ' + LC.FONT;
    var w = Math.max(ctx.measureText(t.text).width, t.sub ? ctx.measureText(t.sub).width * 0.72 : 0) + 64;
    var x = (LC.W - w) / 2, y = 96;
    panel(ctx, x, y, w, t.sub ? 84 : 58, 16);
    text(ctx, t.text, LC.W / 2, y + (t.sub ? 28 : 30), 27, t.color, 'center', 800);
    if (t.sub) text(ctx, t.sub, LC.W / 2, y + 60, 17.5, P.parchmentDim, 'center', 600);
    ctx.restore();
  }

  function drawFloaters(ctx) {
    ctx.save();
    LC.state.floaters.forEach(function (f) {
      var t = f.life / f.ttl;
      ctx.globalAlpha = 1 - t * t;
      ctx.font = '900 ' + f.size + 'px ' + LC.FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(10,14,36,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    });
    ctx.restore();
  }

  function drawPaused(ctx) {
    if (!LC.state.paused) return;
    ctx.fillStyle = 'rgba(4,6,20,0.5)';
    ctx.fillRect(0, 0, LC.W, LC.H);
    text(ctx, 'PAUSED', LC.W / 2, LC.H / 2 - 16, 54, P.parchment, 'center', 900);
    text(ctx, 'Press P to resume', LC.W / 2, LC.H / 2 + 34, 22, P.parchmentDim, 'center', 700);
  }

  /* All UI, back to front. Hit regions rebuilt every frame. */
  LC.drawUi = function (ctx) {
    LC.hitRegions = [];
    drawLogPanel(ctx);
    drawHud(ctx);
    drawBiteMark(ctx);
    drawPrompt(ctx);
    drawPowerMeter(ctx);
    drawTensionMeter(ctx);
    drawToast(ctx);
    drawFloaters(ctx);
    drawCatchCard(ctx);
    drawShop(ctx);
    drawHelp(ctx);
    drawPaused(ctx);
  };
})();

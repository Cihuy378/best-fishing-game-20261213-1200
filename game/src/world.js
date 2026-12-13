/*
 * Lantern Cove — game state and simulation.
 *
 * The loop: aim -> hold to charge -> release to cast -> wait for the bite
 * -> hook inside the window -> reel against the fish's bursts, keeping
 * line tension inside the safe zone -> catch card, coins, log entry.
 * render.js only reads this state; input.js only calls the action verbs.
 */
(function () {
  'use strict';

  var LC = window.LC;
  var L = LC.LAYOUT;
  var T = LC.TUNE;

  var state = null;
  LC.state = null;

  /* ---------------- construction ---------------- */

  function makeAmbientFish(rng) {
    var fish = [];
    for (var i = 0; i < 15; i++) {
      var sp = LC.pickWeighted(rng, LC.SPECIES, function (s) {
        return s.rarity >= 4 ? 0.4 : s.weight;
      });
      var dir = rng() < 0.5 ? -1 : 1;
      fish.push({
        species: sp,
        x: LC.randRange(rng, 470, 1240),
        y: LC.lerp(L.fishLaneTopY, L.fishLaneBottomY, LC.clamp(sp.depth + LC.randRange(rng, -0.16, 0.16), 0, 1)),
        dir: dir,
        speed: LC.randRange(rng, 14, 34) * (1.25 - sp.depth * 0.4),
        size: LC.randRange(rng, 34, 62) * (0.7 + sp.lengthRatio * 0.45),
        phase: rng() * Math.PI * 2,
        bobAmp: LC.randRange(rng, 3, 9)
      });
    }
    return fish;
  }

  function makeStars(rng) {
    var stars = [];
    for (var i = 0; i < 150; i++) {
      stars.push({
        x: rng() * LC.W,
        y: Math.pow(rng(), 1.5) * (L.horizonY - 60),
        r: LC.randRange(rng, 0.7, 2.1),
        phase: rng() * Math.PI * 2
      });
    }
    return stars;
  }

  function makeFireflies(rng) {
    var flies = [];
    for (var i = 0; i < 18; i++) {
      flies.push({
        x: LC.randRange(rng, 40, 560),
        y: LC.randRange(rng, 330, 500),
        phase: rng() * Math.PI * 2,
        speed: LC.randRange(rng, 0.25, 0.7),
        drift: LC.randRange(rng, 14, 42)
      });
    }
    return flies;
  }

  LC.newGame = function (seed) {
    var rng = LC.makeRng(seed);
    state = {
      rng: rng,
      seed: seed,
      mode: 'idle',            // idle|charging|casting|waiting|bite|reeling|card
      time: 0,
      dayT: 0.06,              // 0 dusk -> 0.4 night -> 0.75 dawn -> 1 dusk
      dayCount: 1,
      paused: false,
      helpOpen: true,
      shopOpen: false,
      logOpen: true,
      coins: 35,
      catches: 0,
      earned: 0,
      rareCatches: 0,
      epicCatches: 0,
      legendaryCatches: 0,
      combo: 0,
      bestCombo: 0,
      gear: { rod: 0, lure: 0, lantern: 0 },
      log: [],
      questIndex: 0,
      aimX: 860,
      power: 0,
      chargeDir: 1,
      holding: false,
      castFrom: { x: 0, y: 0 },
      castToX: 860,
      castT: 0,
      bobber: { x: 0, y: 0, visible: false, dip: 0 },
      waitTimer: 0,
      waitElapsed: 0,
      nibbleTimer: 0,
      biteTimer: 0,
      hooked: null,            // {species, kg, coins, trophy}
      perfectHook: false,
      fishDist: 0,             // 100 = far end of the cove, 0 = at the dock
      tension: 0,
      overTensionT: 0,
      slackT: 0,
      fightTimer: 0,
      bursting: false,
      leapT: -1,               // >=0 while the hooked fish is airborne
      leapCooldown: 2,
      card: null,              // {catch, coins, perfect, t}
      toast: null,             // {text, sub, color, t, ttl}
      particles: [],
      floaters: [],
      ripples: [],
      ambientFish: makeAmbientFish(rng),
      stars: makeStars(rng),
      fireflies: makeFireflies(rng),
      rodFlick: 0,             // cast animation 0..1
      reelSpin: 0,
      shake: 0
    };
    LC.state = state;
    return state;
  };

  /* ---------------- derived helpers ---------------- */

  LC.gear = function () { return LC.gearStats(state.gear); };

  /* Night factor 0 (dusk/dawn) .. 1 (deep night), from the day clock. */
  LC.nightFactor = function () {
    var t = state.dayT;
    if (t < 0.18) return LC.smoothstep(t / 0.18) * 0.85;
    if (t < 0.55) return 0.85 + LC.smoothstep((t - 0.18) / 0.37) * 0.15;
    if (t < 0.8) return 1 - LC.smoothstep((t - 0.55) / 0.25);
    return 0;
  };

  LC.clockLabel = function () {
    var t = state.dayT;
    if (t < 0.18) return 'Dusk';
    if (t < 0.55) return 'Night';
    if (t < 0.8) return 'Dawn';
    return 'Golden hour';
  };

  /* Rod geometry shared by simulation (cast origin) and rendering.
   * The rod bends toward the fish as tension climbs. */
  LC.rodPose = function () {
    var baseX = L.rodBaseX;
    var baseY = L.rodBaseY;
    var angle;
    var sway = Math.sin(state.time * 1.4) * 0.02;
    if (state.mode === 'charging') {
      angle = LC.lerp(-0.92, -1.32, state.power / 100);
    } else if (state.mode === 'casting') {
      angle = LC.lerp(-1.32, -0.5, LC.easeOutCubic(Math.min(1, state.castT * 2.4)));
    } else if (state.mode === 'reeling' || state.mode === 'bite') {
      angle = -0.78 + sway;
    } else if (state.mode === 'waiting') {
      angle = -0.66 + sway;
    } else {
      angle = -0.92 + sway;
    }
    var bend = state.mode === 'reeling' ? (state.tension / 100) * 0.34 : 0.05;
    var tipAngle = angle + bend;
    var tipX = baseX + Math.cos(tipAngle) * L.rodLength;
    var tipY = baseY + Math.sin(tipAngle) * L.rodLength;
    var ctrlX = baseX + Math.cos(angle) * L.rodLength * 0.55;
    var ctrlY = baseY + Math.sin(angle) * L.rodLength * 0.55;
    return { baseX: baseX, baseY: baseY, ctrlX: ctrlX, ctrlY: ctrlY, tipX: tipX, tipY: tipY, angle: angle, bend: bend };
  };

  /* Where the hooked fish is right now (also used for the line endpoint). */
  LC.hookedFishPos = function () {
    if (!state.hooked) return null;
    var x = LC.lerp(L.dockRightX + 120, state.castToX, state.fishDist / 100);
    var laneY = LC.lerp(L.fishLaneTopY + 26, L.fishLaneBottomY - 30, state.hooked.species.depth);
    var struggle = Math.sin(state.time * (state.bursting ? 9 : 4)) * (state.bursting ? 14 : 6);
    var y = laneY + struggle;
    var rot = state.bursting ? Math.sin(state.time * 9) * 0.22 : Math.sin(state.time * 4) * 0.08;
    if (state.leapT >= 0) {
      /* Airborne arc: rises out of the water and dives back, nose first. */
      var t = state.leapT;
      y = L.waterTopY + 6 - Math.sin(t * Math.PI) * 150;
      rot = LC.lerp(-0.95, 0.85, t);
    } else if (state.fishDist < 16) {
      y = LC.lerp(L.waterTopY + 26, y, state.fishDist / 16);
    }
    return { x: x, y: y, rot: rot };
  };

  LC.toast = function (text, sub, color, ttl) {
    state.toast = { text: text, sub: sub || '', color: color || LC.PALETTE.parchment, t: 0, ttl: ttl || 2.6 };
  };

  /* ---------------- particles & floaters ---------------- */

  function spawnSplash(x, y, strength, color) {
    var n = Math.round(10 + strength * 26);
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + LC.randRange(state.rng, -0.85, 0.85);
      var sp = LC.randRange(state.rng, 60, 190) * (0.5 + strength);
      state.particles.push({
        kind: 'drop', x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, ttl: LC.randRange(state.rng, 0.35, 0.8),
        size: LC.randRange(state.rng, 1.6, 3.6),
        color: color || '#cfe9f7'
      });
    }
    state.ripples.push({ x: x, y: y, r: 6, life: 0, ttl: 1.4, strength: strength });
    state.ripples.push({ x: x, y: y, r: 2, life: -0.18, ttl: 1.4, strength: strength * 0.7 });
  }
  LC.spawnSplash = spawnSplash;

  function spawnSparkles(x, y, color, count) {
    for (var i = 0; i < count; i++) {
      var a = state.rng() * Math.PI * 2;
      var sp = LC.randRange(state.rng, 24, 130);
      state.particles.push({
        kind: 'spark', x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
        life: 0, ttl: LC.randRange(state.rng, 0.5, 1.15),
        size: LC.randRange(state.rng, 2, 4.6),
        color: color
      });
    }
  }
  LC.spawnSparkles = spawnSparkles;

  LC.addFloater = function (x, y, text, color, size) {
    state.floaters.push({ x: x, y: y, text: text, color: color, size: size || 26, life: 0, ttl: 1.7 });
  };

  /* ---------------- action verbs (called by input) ---------------- */

  LC.pressAction = function () {
    if (!state || state.paused) return;
    if (state.helpOpen) { state.helpOpen = false; return; }
    if (state.shopOpen) return; // shop clicks handled via hit regions
    switch (state.mode) {
      case 'idle':
        state.mode = 'charging';
        state.power = 0;
        state.chargeDir = 1;
        break;
      case 'waiting':
        if (state.waitElapsed > 0.45) {
          state.mode = 'idle';
          state.bobber.visible = false;
          LC.toast('Reeled in', 'No bite yet — cast again when ready.', LC.PALETTE.parchmentDim, 1.6);
          LC.audio.tick();
        }
        break;
      case 'bite':
        hookFish();
        break;
      case 'reeling':
        state.holding = true;
        break;
      case 'card':
        dismissCard();
        break;
      default:
        break;
    }
  };

  LC.releaseAction = function () {
    if (!state) return;
    state.holding = false;
    if (state.mode === 'charging' && !state.paused) releaseCast();
  };

  function releaseCast() {
    var pose = LC.rodPose();
    state.castFrom = { x: pose.tipX, y: pose.tipY };
    var scatter = (state.power - 62) * 1.35;
    state.castToX = LC.clamp(state.aimX + scatter, L.castMinX, L.castMaxX);
    state.castT = 0;
    state.mode = 'casting';
    state.bobber.visible = true;
    LC.audio.castWhoosh(state.power / 100);
  }

  function landBobber() {
    state.mode = 'waiting';
    state.waitElapsed = 0;
    var gear = LC.gear();
    var farBonus = (state.castToX - L.castMinX) / (L.castMaxX - L.castMinX);
    state.waitTimer = LC.randRange(state.rng, 2.4, 6.2) / (gear.biteSpeed * (1 + farBonus * 0.25));
    state.nibbleTimer = LC.randRange(state.rng, 0.9, 2.0);
    state.bobber.x = state.castToX;
    state.bobber.y = L.waterTopY + 8;
    spawnSplash(state.castToX, L.waterTopY + 6, 0.35 + state.power / 220);
    LC.audio.splash(0.3 + state.power / 250);
  }

  function hookFish() {
    var gear = LC.gear();
    var farBonus = (state.castToX - L.castMinX) / (L.castMaxX - L.castMinX);
    var luck = gear.luck + farBonus * 0.85 + LC.nightFactor() * gear.nightLuck;
    state.hooked = LC.rollCatch(state.rng, luck);
    state.perfectHook = (T.biteWindowSeconds - state.biteTimer) <= T.perfectWindowSeconds;
    state.mode = 'reeling';
    state.holding = false;
    state.fishDist = 52 + state.hooked.species.rarity * 8 + state.hooked.species.fight * 6;
    state.tension = 34;
    state.overTensionT = 0;
    state.slackT = 0;
    state.bursting = false;
    state.fightTimer = LC.randRange(state.rng, 0.7, 1.4);
    state.leapT = -1;
    state.leapCooldown = LC.randRange(state.rng, 1.6, 3.2);
    state.bobber.visible = false;
    var pos = LC.hookedFishPos();
    spawnSplash(pos.x, L.waterTopY + 6, 0.7);
    LC.audio.splash(0.65);
    if (state.perfectHook) {
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      LC.addFloater(pos.x, L.waterTopY - 66, 'PERFECT HOOK!', LC.PALETTE.gold, 30);
    }
  }

  function endFight(reason) {
    var pos = LC.hookedFishPos();
    if (reason === 'break') {
      LC.toast('The line snapped!', 'Ease off when the tension needle burns red.', LC.PALETTE.danger);
      LC.audio.lineBreak();
      state.shake = 7;
    } else if (reason === 'escape') {
      LC.toast('It shook the hook loose…', 'Keep some tension on — a slack line frees the fish.', LC.PALETTE.coral);
      LC.audio.escape();
    }
    if (pos) spawnSplash(pos.x, L.waterTopY + 6, 0.55);
    state.combo = 0;
    state.hooked = null;
    state.mode = 'idle';
    state.holding = false;
    state.leapT = -1;
  }

  function landCatch() {
    var caught = state.hooked;
    var gear = LC.gear();
    var coins = caught.coins;
    if (state.perfectHook) coins = Math.round(coins * 1.5);
    if (LC.nightFactor() > 0.45) coins = Math.round(coins * gear.nightValueBonus);
    if (state.combo >= 2) coins += state.combo * 3;

    state.coins += coins;
    state.earned += coins;
    state.catches += 1;
    if (caught.species.rarity >= 3) state.rareCatches += 1;
    if (caught.species.rarity >= 4) state.epicCatches += 1;
    if (caught.species.rarity >= 5) state.legendaryCatches += 1;
    state.log.push({
      speciesId: caught.species.id,
      name: caught.species.name,
      kg: caught.kg,
      coins: coins,
      rarity: caught.species.rarity
    });

    state.card = { caught: caught, coins: coins, perfect: state.perfectHook, t: 0 };
    state.mode = 'card';
    state.hooked = null;
    state.holding = false;
    state.leapT = -1;

    spawnSplash(L.dockRightX + 70, L.waterTopY + 6, 0.8);
    spawnSparkles(L.dockRightX + 70, L.waterTopY - 60, LC.RARITY_COLORS[caught.species.rarity], 14 + caught.species.rarity * 8);
    LC.addFloater(L.dockRightX + 70, L.waterTopY - 120, '+' + coins + ' coins', LC.PALETTE.gold, 30);
    LC.audio.catchChime(caught.species.rarity);
    LC.audio.splash(0.7);
    checkQuests();
  }

  function dismissCard() {
    state.card = null;
    state.mode = 'idle';
  }

  function checkQuests() {
    while (state.questIndex < LC.QUESTS.length) {
      var q = LC.QUESTS[state.questIndex];
      if (state[q.metric] < q.goal) break;
      state.coins += q.reward;
      state.questIndex += 1;
      LC.toast('Quest complete: ' + q.text, '+' + q.reward + ' coins from the harbor board.', LC.PALETTE.gold, 3.4);
      LC.audio.questDone();
      LC.audio.coin();
    }
  }
  LC.checkQuests = checkQuests;

  LC.currentQuest = function () {
    if (state.questIndex >= LC.QUESTS.length) return null;
    var q = LC.QUESTS[state.questIndex];
    return { quest: q, progress: Math.min(state[q.metric], q.goal) };
  };

  LC.buyTrack = function (trackId) {
    var track = null;
    LC.SHOP_TRACKS.forEach(function (t) { if (t.id === trackId) track = t; });
    if (!track) return false;
    var level = state.gear[trackId];
    if (level >= track.tiers.length - 1) {
      LC.toast(track.title + ' is fully upgraded', '', LC.PALETTE.parchmentDim, 1.8);
      LC.audio.denied();
      return false;
    }
    var next = track.tiers[level + 1];
    if (state.coins < next.price) {
      LC.toast('Not enough coins', next.name + ' costs ' + next.price + ' — catch and sell more fish.', LC.PALETTE.coral, 2.2);
      LC.audio.denied();
      return false;
    }
    state.coins -= next.price;
    state.gear[trackId] = level + 1;
    LC.toast(track.title + ': ' + next.name, track.blurb, LC.PALETTE.gold, 2.8);
    LC.audio.coin();
    spawnSparkles(640, 300, LC.PALETTE.gold, 22);
    return true;
  };

  LC.toggleShop = function () {
    state.shopOpen = !state.shopOpen;
    if (state.shopOpen) state.helpOpen = false;
    LC.audio.tick();
  };

  LC.toggleHelp = function () {
    state.helpOpen = !state.helpOpen;
    if (state.helpOpen) state.shopOpen = false;
    LC.audio.tick();
  };

  /* ---------------- per-frame simulation ---------------- */

  function updateAmbient(dt) {
    state.ambientFish.forEach(function (f) {
      f.x += f.dir * f.speed * dt;
      f.phase += dt * (2.2 + f.speed * 0.05);
      if (f.dir > 0 && f.x > LC.W + 90) { f.x = 440; }
      if (f.dir < 0 && f.x < 420) { f.x = LC.W + 60; }
    });
    state.particles = state.particles.filter(function (p) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'drop' ? 620 : 130) * dt;
      if (p.kind === 'spark') { p.vx *= (1 - dt * 1.6); }
      return p.life < p.ttl;
    });
    state.floaters = state.floaters.filter(function (f) {
      f.life += dt;
      f.y -= 42 * dt;
      return f.life < f.ttl;
    });
    state.ripples = state.ripples.filter(function (r) {
      r.life += dt;
      if (r.life > 0) r.r += (46 + r.strength * 60) * dt;
      return r.life < r.ttl;
    });
    if (state.toast) {
      state.toast.t += dt;
      if (state.toast.t > state.toast.ttl) state.toast = null;
    }
    state.shake = Math.max(0, state.shake - dt * 22);
  }

  function updateCharging(dt) {
    state.power += state.chargeDir * (100 / T.chargeSeconds) * dt;
    if (state.power >= 100) { state.power = 100; state.chargeDir = -1; }
    if (state.power <= 0) { state.power = 0; state.chargeDir = 1; }
  }

  function updateCasting(dt) {
    state.castT += dt / T.castFlightSeconds;
    var t = Math.min(1, state.castT);
    var from = state.castFrom;
    var toX = state.castToX;
    var toY = L.waterTopY + 8;
    state.bobber.x = LC.lerp(from.x, toX, t);
    var arc = Math.sin(t * Math.PI) * (150 + state.power * 1.1);
    state.bobber.y = LC.lerp(from.y, toY, t) - arc;
    if (state.castT >= 1) landBobber();
  }

  function updateWaiting(dt) {
    state.waitElapsed += dt;
    state.waitTimer -= dt;
    state.nibbleTimer -= dt;
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 3);
    if (state.nibbleTimer <= 0 && state.waitTimer > 0.7) {
      state.nibbleTimer = LC.randRange(state.rng, 0.8, 2.2);
      state.bobber.dip = 1;
      state.ripples.push({ x: state.bobber.x, y: L.waterTopY + 8, r: 4, life: 0, ttl: 1.1, strength: 0.3 });
      LC.audio.nibble();
    }
    if (state.waitTimer <= 0) {
      state.mode = 'bite';
      state.biteTimer = T.biteWindowSeconds;
      state.bobber.dip = 2.2;
      spawnSplash(state.bobber.x, L.waterTopY + 6, 0.4);
      LC.audio.bite();
    }
  }

  function updateBite(dt) {
    state.biteTimer -= dt;
    state.bobber.dip = 2.2;
    if (state.biteTimer <= 0) {
      state.mode = 'idle';
      state.bobber.visible = false;
      state.combo = 0;
      LC.toast('Too slow — it took the bait!', 'Strike the moment the bobber plunges.', LC.PALETTE.coral);
      LC.audio.escape();
    }
  }

  function updateReeling(dt) {
    var gear = LC.gear();
    var fight = state.hooked.species.fight;
    var safeHalf = gear.safeZoneHalf;
    var safeHi = 52 + safeHalf;

    /* Fight rhythm: calm spells broken by determined bursts. */
    state.fightTimer -= dt;
    if (state.fightTimer <= 0) {
      state.bursting = !state.bursting;
      state.fightTimer = state.bursting
        ? LC.randRange(state.rng, 0.65, 1.25) * (0.7 + fight * 0.4)
        : LC.randRange(state.rng, 1.1, 2.3) / (0.7 + fight * 0.35);
      if (state.bursting) {
        var pos = LC.hookedFishPos();
        if (pos && state.leapT < 0) spawnSplash(pos.x, L.waterTopY + 6, 0.45);
      }
    }

    if (state.holding) {
      var reelRate = T.reelSpeed * gear.reelSpeedBonus * (state.bursting ? 0.42 : 1);
      state.fishDist -= reelRate * dt;
      state.tension += T.tensionRise * (0.62 + fight * 0.42) * (state.bursting ? 1.55 : 1) * dt;
      state.reelSpin += dt * 14;
      LC.audio.reelClick(state.tension / 100);
    } else {
      state.tension -= T.tensionFall * dt;
      if (state.bursting) state.fishDist += T.fishPullSpeed * fight * dt;
      else state.fishDist += 2.2 * dt;
    }
    state.tension = LC.clamp(state.tension, 0, 100);
    state.fishDist = LC.clamp(state.fishDist, 0, 104);

    /* Danger bookkeeping: red-zone strain and slack-line escape. */
    if (state.tension > safeHi) {
      state.overTensionT += dt * (0.55 + (state.tension - safeHi) / 26);
      if (state.overTensionT > 0.25 && Math.random() < dt * 3) LC.audio.strain();
    } else {
      state.overTensionT = Math.max(0, state.overTensionT - dt * 1.8);
    }
    if (state.tension < 11) state.slackT += dt;
    else state.slackT = Math.max(0, state.slackT - dt * 2);

    /* Leaps near the dock: pure theatre, plus a splash. */
    state.leapCooldown -= dt;
    if (state.leapT >= 0) {
      state.leapT += dt / 0.85;
      if (state.leapT >= 1) {
        state.leapT = -1;
        var p2 = LC.hookedFishPos();
        if (p2) { spawnSplash(p2.x, L.waterTopY + 6, 0.75); LC.audio.splash(0.6); }
      }
    } else if (state.fishDist < 46 && state.leapCooldown <= 0 && state.rng() < dt * 0.55) {
      state.leapT = 0;
      state.leapCooldown = LC.randRange(state.rng, 2.2, 4.2);
      var p3 = LC.hookedFishPos();
      if (p3) spawnSplash(p3.x, L.waterTopY + 6, 0.6);
    }

    if (state.overTensionT >= T.overTensionSeconds) { endFight('break'); return; }
    if (state.slackT >= T.slackSeconds || state.fishDist >= 100) { endFight('escape'); return; }
    if (state.fishDist <= 0) { landCatch(); }
  }

  LC.update = function (dt) {
    if (!state || state.paused) return;
    state.time += dt;
    var prevDayT = state.dayT;
    state.dayT = (state.dayT + dt / T.dayLengthSeconds) % 1;
    if (state.dayT < prevDayT) state.dayCount += 1;
    updateAmbient(dt);
    switch (state.mode) {
      case 'charging': updateCharging(dt); break;
      case 'casting': updateCasting(dt); break;
      case 'waiting': updateWaiting(dt); break;
      case 'bite': updateBite(dt); break;
      case 'reeling': updateReeling(dt); break;
      case 'card':
        if (state.card) {
          state.card.t += dt;
          if (state.card.t > T.cardSeconds) dismissCard();
        }
        break;
      default: break;
    }
  };

  /* Total value of everything in the log — the day's haul. */
  LC.haulTotal = function () {
    var total = 0;
    state.log.forEach(function (entry) { total += entry.coins; });
    return total;
  };
})();

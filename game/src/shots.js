/*
 * Lantern Cove — deterministic screenshot compositions.
 *
 * ?shot=cover|reel|catch|shop&seed=7 freezes a composed, lively moment
 * of the real game (same state, same renderer — just seeded and staged)
 * so the entry's screenshots show actual gameplay: the leaping catch,
 * the tension fight, the catch card, and the harbor shop.
 */
(function () {
  'use strict';

  var LC = window.LC;

  function seedLog(st, entries) {
    st.log = entries.map(function (e) {
      var sp = LC.speciesById(e[0]);
      return { speciesId: sp.id, name: sp.name, kg: e[1], coins: e[2], rarity: sp.rarity };
    });
    st.catches = entries.length;
    st.earned = entries.reduce(function (sum, e) { return sum + e[2]; }, 0);
  }

  function stageCommon(st, dayT, coins, gear) {
    st.helpOpen = false;
    st.shopOpen = false;
    st.logOpen = true;
    st.dayT = dayT;
    st.coins = coins;
    st.gear = gear;
    st.time = 12.4;
  }

  /* Cover: mid-fight, the Lantern Leviathan airborne on a taut line,
   * log and HUD telling the day's story beside it. */
  function shotCover(st) {
    stageCommon(st, 0.13, 214, { rod: 1, lure: 1, lantern: 1 });
    seedLog(st, [
      ['copper-perch', 0.62, 14],
      ['dusk-mackerel', 1.34, 31],
      ['lantern-puffer', 0.71, 30],
      ['ember-koi', 2.18, 74],
      ['kelp-bream', 1.05, 22],
      ['violet-angel', 0.94, 52]
    ]);
    st.rareCatches = 2;
    st.questIndex = 2;
    st.combo = 2;
    st.mode = 'reeling';
    st.castToX = 905;
    st.hooked = { species: LC.speciesById('cove-leviathan'), kg: 11.4, coins: 420, trophy: true };
    st.fishDist = 30;
    st.tension = 57;
    st.bursting = true;
    st.leapT = 0.42;
    st.holding = true;
    var pos = LC.hookedFishPos();
    LC.spawnSplash(pos.x - 60, LC.LAYOUT.waterTopY + 6, 0.9);
    LC.spawnSparkles(pos.x, pos.y, '#ffc94d', 26);
    LC.addFloater(pos.x + 40, pos.y - 130, 'LEGENDARY!', LC.PALETTE.gold, 34);
  }

  /* Reel: deep night, a Gilded Sturgeon running hard, needle in the red. */
  function shotReel(st) {
    stageCommon(st, 0.44, 96, { rod: 1, lure: 0, lantern: 1 });
    seedLog(st, [
      ['harbor-sardine', 0.21, 8],
      ['copper-perch', 0.78, 16],
      ['dusk-mackerel', 1.62, 36],
      ['lantern-puffer', 0.55, 24]
    ]);
    st.questIndex = 1;
    st.mode = 'reeling';
    st.castToX = 1180;
    st.hooked = { species: LC.speciesById('gilded-sturgeon'), kg: 5.9, coins: 138, trophy: false };
    st.fishDist = 85;
    st.tension = 85;
    st.overTensionT = 0.34;
    st.bursting = true;
    st.holding = true;
    var pos = LC.hookedFishPos();
    LC.spawnSplash(pos.x, LC.LAYOUT.waterTopY + 6, 0.65);
  }

  /* Catch: the card for a trophy Ember Koi, log updated behind it. */
  function shotCatch(st) {
    stageCommon(st, 0.16, 342, { rod: 1, lure: 2, lantern: 1 });
    seedLog(st, [
      ['dock-minnow', 0.14, 5],
      ['kelp-bream', 1.28, 26],
      ['violet-angel', 1.02, 56],
      ['dusk-mackerel', 1.47, 33],
      ['ember-koi', 2.86, 128]
    ]);
    st.rareCatches = 2;
    st.questIndex = 2;
    st.combo = 3;
    st.mode = 'card';
    st.card = {
      caught: { species: LC.speciesById('ember-koi'), kg: 2.86, coins: 85, trophy: true },
      coins: 128,
      perfect: true,
      t: 0.6
    };
    LC.spawnSparkles(500, 330, '#ff7a59', 24);
    LC.spawnSplash(LC.LAYOUT.dockRightX + 70, LC.LAYOUT.waterTopY + 6, 0.7);
  }

  /* Shop: upgrades on offer, haul total in the header, cove behind. */
  function shotShop(st) {
    stageCommon(st, 0.3, 386, { rod: 1, lure: 2, lantern: 1 });
    seedLog(st, [
      ['copper-perch', 0.66, 15],
      ['dusk-mackerel', 1.51, 34],
      ['violet-angel', 0.88, 49],
      ['ember-koi', 2.4, 82],
      ['moon-jellyfish-eater', 3.1, 84],
      ['aurora-eel', 2.2, 158],
      ['kelp-bream', 1.12, 24]
    ]);
    st.rareCatches = 4;
    st.epicCatches = 1;
    st.questIndex = 4;
    st.mode = 'idle';
    st.shopOpen = true;
    st.aimX = 880;
  }

  LC.applyShot = function (name) {
    var st = LC.state;
    switch (name) {
      case 'cover': shotCover(st); return true;
      case 'reel': shotReel(st); return true;
      case 'catch': shotCatch(st); return true;
      case 'shop': shotShop(st); return true;
      default: return false;
    }
  };
})();

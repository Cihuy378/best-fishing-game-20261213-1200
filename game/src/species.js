/*
 * Lantern Cove — the cove's fish catalogue, the harbor shop's upgrade
 * tracks, and the quest line pinned to the dock notice board.
 *
 * Every species carries its own drawing parameters (body proportions, fin
 * shape, pattern, palette) so render.js can paint twelve recognisably
 * different fish from one parametric painter.
 */
(function () {
  'use strict';

  var LC = window.LC;

  /* rarity: 1 common .. 5 legendary. `weight` is the encounter weight
   * before lure / distance / lantern bonuses. `depth` is the preferred
   * swim lane, 0 = just under the surface, 1 = near the harbor floor.
   * `fight` scales burst strength in the reel mini-game. */
  LC.SPECIES = [
    {
      id: 'dock-minnow', name: 'Dock Minnow', rarity: 1, weight: 30,
      kgMin: 0.04, kgMax: 0.22, coinBase: 4, depth: 0.15, fight: 0.35,
      body: '#9fd8e8', belly: '#e8f6f9', fin: '#5aa7c4', accent: '#2e6f8e',
      pattern: 'stripe', lengthRatio: 0.62, girth: 0.34, tailFork: 0.4,
      blurb: 'A silver flicker that lives in the lantern light.'
    },
    {
      id: 'harbor-sardine', name: 'Harbor Sardine', rarity: 1, weight: 26,
      kgMin: 0.08, kgMax: 0.35, coinBase: 6, depth: 0.3, fight: 0.45,
      body: '#7fb2d9', belly: '#dfeef7', fin: '#4a7fae', accent: '#274b73',
      pattern: 'stripe', lengthRatio: 0.78, girth: 0.3, tailFork: 0.65,
      blurb: 'Travels in gossiping schools under the moored boats.'
    },
    {
      id: 'copper-perch', name: 'Copper Perch', rarity: 1, weight: 22,
      kgMin: 0.25, kgMax: 0.9, coinBase: 11, depth: 0.45, fight: 0.6,
      body: '#d98a4b', belly: '#f7d9ae', fin: '#a85a2a', accent: '#6e3a17',
      pattern: 'bars', lengthRatio: 0.7, girth: 0.46, tailFork: 0.35,
      blurb: 'Wears the sunset on its flanks all year round.'
    },
    {
      id: 'kelp-bream', name: 'Kelp Bream', rarity: 2, weight: 17,
      kgMin: 0.4, kgMax: 1.6, coinBase: 18, depth: 0.55, fight: 0.75,
      body: '#5fae7a', belly: '#cfe8c9', fin: '#35714c', accent: '#1e4a30',
      pattern: 'scales', lengthRatio: 0.66, girth: 0.52, tailFork: 0.3,
      blurb: 'Grazes the kelp beds and startles at its own shadow.'
    },
    {
      id: 'dusk-mackerel', name: 'Dusk Mackerel', rarity: 2, weight: 15,
      kgMin: 0.5, kgMax: 1.9, coinBase: 24, depth: 0.35, fight: 0.95,
      body: '#3e6fb0', belly: '#c9dcf2', fin: '#274b7d', accent: '#ffd166',
      pattern: 'zigzag', lengthRatio: 0.92, girth: 0.34, tailFork: 0.8,
      blurb: 'A blue torpedo that only feeds while the sky is violet.'
    },
    {
      id: 'lantern-puffer', name: 'Lantern Puffer', rarity: 2, weight: 12,
      kgMin: 0.3, kgMax: 1.1, coinBase: 27, depth: 0.5, fight: 0.55,
      body: '#f2c14e', belly: '#fbeecb', fin: '#d98a2b', accent: '#8a5a17',
      pattern: 'spots', lengthRatio: 0.55, girth: 0.72, tailFork: 0.2,
      blurb: 'Inflates when surprised, glows faintly when pleased.'
    },
    {
      id: 'violet-angel', name: 'Violet Angelfish', rarity: 3, weight: 9,
      kgMin: 0.35, kgMax: 1.3, coinBase: 42, depth: 0.6, fight: 0.8,
      body: '#8a5fc0', belly: '#e2d4f7', fin: '#5d3a8a', accent: '#ffd166',
      pattern: 'bars', lengthRatio: 0.58, girth: 0.78, tailFork: 0.25,
      blurb: 'A stained-glass window that learned to swim.'
    },
    {
      id: 'ember-koi', name: 'Ember Koi', rarity: 3, weight: 8,
      kgMin: 0.8, kgMax: 3.2, coinBase: 55, depth: 0.4, fight: 1.05,
      body: '#f4ead2', belly: '#fffaf0', fin: '#e4572e', accent: '#c73e1d',
      pattern: 'patches', lengthRatio: 0.88, girth: 0.42, tailFork: 0.55,
      blurb: 'Escaped a garden pond decades ago. Nobody minds.'
    },
    {
      id: 'moon-jellyfish-eater', name: 'Moonback Ray', rarity: 3, weight: 6,
      kgMin: 1.2, kgMax: 4.5, coinBase: 68, depth: 0.8, fight: 1.15,
      body: '#5b7fb8', belly: '#dbe7f7', fin: '#3a5585', accent: '#f4ead2',
      pattern: 'spots', lengthRatio: 1.0, girth: 0.2, tailFork: 0.1,
      blurb: 'Glides over the harbor floor like slow weather.'
    },
    {
      id: 'gilded-sturgeon', name: 'Gilded Sturgeon', rarity: 4, weight: 4,
      kgMin: 2.5, kgMax: 8.5, coinBase: 120, depth: 0.85, fight: 1.45,
      body: '#c9a227', belly: '#f2dfa0', fin: '#8a6d14', accent: '#5c4708',
      pattern: 'scales', lengthRatio: 1.05, girth: 0.38, tailFork: 0.7,
      blurb: 'Old enough to remember when the lighthouse was lit by hand.'
    },
    {
      id: 'aurora-eel', name: 'Aurora Eel', rarity: 4, weight: 3,
      kgMin: 1.0, kgMax: 3.8, coinBase: 145, depth: 0.7, fight: 1.3,
      body: '#2ec4b6', belly: '#c9f5ee', fin: '#178f83', accent: '#b388ff',
      pattern: 'zigzag', lengthRatio: 1.35, girth: 0.22, tailFork: 0.15,
      blurb: 'Its flank shimmers green-violet, like sky-fire in water.'
    },
    {
      id: 'cove-leviathan', name: 'Lantern Leviathan', rarity: 5, weight: 1.1,
      kgMin: 6.0, kgMax: 18.0, coinBase: 420, depth: 0.65, fight: 1.9,
      body: '#ffb703', belly: '#ffe9b0', fin: '#fb8500', accent: '#9d4edd',
      pattern: 'glow', lengthRatio: 1.15, girth: 0.5, tailFork: 0.85,
      blurb: 'The cove\'s own lantern, older than the dock, older than the town.'
    }
  ];

  LC.speciesById = function (id) {
    for (var i = 0; i < LC.SPECIES.length; i++) {
      if (LC.SPECIES[i].id === id) return LC.SPECIES[i];
    }
    return LC.SPECIES[0];
  };

  LC.RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  LC.RARITY_COLORS = ['', '#cdbf9e', '#57d977', '#4cc9f0', '#b388ff', '#ffc94d'];

  /* Roll one caught fish. `luck` (0..~2.5) comes from cast distance, lure
   * tier and the night-lantern bonus; it multiplies the encounter weight
   * of rare species, so better gear visibly changes what bites. */
  LC.rollCatch = function (rng, luck) {
    var species = LC.pickWeighted(rng, LC.SPECIES, function (sp) {
      return sp.weight * Math.pow(1 + luck, (sp.rarity - 1) * 1.35);
    });
    /* Weight skews small: square the roll so trophies stay special. */
    var t = Math.pow(rng(), 1.6);
    var kg = LC.lerp(species.kgMin, species.kgMax, t);
    var sizeFactor = 0.55 + (kg / species.kgMax) * 1.15;
    var coins = Math.max(1, Math.round(species.coinBase * sizeFactor));
    return { species: species, kg: kg, coins: coins, trophy: t > 0.82 };
  };

  /* ---- harbor shop: three upgrade tracks, three tiers each ---- */

  LC.SHOP_TRACKS = [
    {
      id: 'rod', key: '1', icon: 'rod',
      title: 'Fishing Rod',
      blurb: 'Widens the safe tension zone, reels faster.',
      tiers: [
        { name: 'Bamboo Pole', price: 0 },
        { name: 'Cedar Rod', price: 90 },
        { name: 'Carbon Harbor Rod', price: 240 },
        { name: 'Leviathan-Spine Rod', price: 520 }
      ]
    },
    {
      id: 'lure', key: '2', icon: 'lure',
      title: 'Lure & Bait',
      blurb: 'Shinier lures call rarer fish and shorten the wait for a bite.',
      tiers: [
        { name: 'Bread Crumb', price: 0 },
        { name: 'Copper Spoon', price: 70 },
        { name: 'Prism Minnow', price: 210 },
        { name: 'Moonlight Jig', price: 460 }
      ]
    },
    {
      id: 'lantern', key: '3', icon: 'lantern',
      title: 'Dock Lantern',
      blurb: 'Draws curious fish after dark (+value).',
      tiers: [
        { name: 'Candle Jar', price: 0 },
        { name: 'Oil Lantern', price: 60 },
        { name: 'Storm Lantern', price: 180 },
        { name: 'Aurora Lantern', price: 400 }
      ]
    }
  ];

  /* Derived stats for a set of owned tiers {rod, lure, lantern}. */
  LC.gearStats = function (gear) {
    return {
      safeZoneHalf: 17 + gear.rod * 6,          // tension safe-zone half width
      reelSpeedBonus: 1 + gear.rod * 0.16,
      luck: gear.lure * 0.55,
      biteSpeed: 1 + gear.lure * 0.22,
      nightLuck: gear.lantern * 0.4,
      nightValueBonus: 1 + gear.lantern * 0.12
    };
  };

  /* ---- quest line on the notice board ---- */

  LC.QUESTS = [
    { id: 'first-five', text: 'Catch 5 fish', goal: 5, reward: 40, metric: 'catches' },
    { id: 'rare-one', text: 'Land a Rare (3-star) fish', goal: 1, reward: 80, metric: 'rareCatches' },
    { id: 'haul-300', text: 'Earn 300 coins from catches', goal: 300, reward: 90, metric: 'earned' },
    { id: 'epic-one', text: 'Land an Epic (4-star) fish', goal: 1, reward: 180, metric: 'epicCatches' },
    { id: 'haul-1200', text: 'Earn 1,200 coins from catches', goal: 1200, reward: 300, metric: 'earned' },
    { id: 'legend', text: 'Meet the Lantern Leviathan', goal: 1, reward: 500, metric: 'legendaryCatches' }
  ];
})();

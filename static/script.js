(function () {
  'use strict';

  /* ================================================================
     Constants & helpers
     ================================================================ */
  var cv = document.getElementById('cv');
  var ctx = cv.getContext('2d');
  var W = 960, H = 560, TS = 40, ROWS = 14;
  var stageEl = document.getElementById('stage');
  var VIEW_SCALE = 1;

  /* Render at native device-pixel resolution so every pixel stays crisp (no CSS upscale blur) */
  function resizeCanvas() {
    var dpr = window.devicePixelRatio || 1;
    var cssW = (stageEl && stageEl.clientWidth) ? stageEl.clientWidth : W;
    var scale = Math.min(3, Math.max(0.5, (cssW * dpr) / W));
    var newW = Math.max(320, Math.round(W * scale));
    var newH = Math.max(187, Math.round(H * scale));
    if (cv.width !== newW || cv.height !== newH) {
      cv.width = newW;
      cv.height = newH;
    }
    VIEW_SCALE = cv.width / W;
  }

  var GRAV = 2200, MAXFALL = 980, MAX_RUN = 270;
  var JUMP_V = -850;
  var DOUBLE_JUMP_V = -790;
  var SOLID = { '#': 1, 'S': 1, 'B': 1, '?': 1, 'U': 1, 'P': 1, 'M': 1, 'T': 1 };

  var overlay = document.getElementById('overlay');
  var hudLevel = document.getElementById('hudLevel');
  var hudCoins = document.getElementById('hudCoins');
  var hudScore = document.getElementById('hudScore');
  var hudLives = document.getElementById('hudLives');
  var hudBuffs = document.getElementById('hudBuffs');
  var hudStars = document.getElementById('hudStars');
  var hudHard = document.getElementById('hudHard');
  var hudMode = document.getElementById('hudMode');
  var hudStarsTotal = document.getElementById('hudStarsTotal');
  var sleepBtnEl = document.getElementById('sleepBtn');
  var hudComboEl = document.getElementById('hudCombo');
  var hudAssistEl = document.getElementById('hudAssist');
  var hudScoreWrap = document.getElementById('hudScoreWrap');
  var hudP1 = document.getElementById('hudP1');
  var hudP2 = document.getElementById('hudP2');
  var hudP1Score = document.getElementById('hudP1Score');
  var hudP2Score = document.getElementById('hudP2Score');
  var hudP1Lives = document.getElementById('hudP1Lives');
  var hudP2Lives = document.getElementById('hudP2Lives');
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  /* ================================================================
     Themes
     ================================================================ */
  var THEMES = {
    grass: {
      skyTop: '#5fb8ff', skyBot: '#d9f2ff',
      orb: '#fff4b8', orbGlow: 'rgba(255, 244, 184, .55)',
      cloud: 'rgba(255, 255, 255, .92)',
      hills: true, hill: '#63c063', hill2: '#42a04c',
      ground: '#9a6234', groundDark: '#7a4a22', groundLine: '#6a3f1c', groundHi: '#b07a45',
      top: '#58c04d', topDark: '#3e9a3a', topHi: '#86dd6f',
      brick: '#cf7a3f', brickHi: '#e89a5f', brickDark: '#9c4f22',
      stone: '#c9c4b8', stoneHi: '#ece7db', stoneDark: '#948e80',
      spike: '#c4c0b8', spikeHi: '#ffffff',
      bush: '#2f8f3d', bushHi: '#58c04d', flower: '#ff7eb6',
      stars: false, stalactites: false, pillars: false, snow: false, ember: false
    },
    sunset: {
      skyTop: '#ff8b5e', skyBot: '#ffe0a8',
      orb: '#fff1c4', orbGlow: 'rgba(255, 170, 90, .6)',
      cloud: 'rgba(255, 228, 205, .78)',
      hills: true, hill: '#d1754f', hill2: '#a3523a',
      ground: '#cb9b5d', groundDark: '#a87a41', groundLine: '#8f6532', groundHi: '#e3b97e',
      top: '#edc987', topDark: '#d3a55b', topHi: '#ffe4ad',
      brick: '#c46a3c', brickHi: '#e3895c', brickDark: '#934720',
      stone: '#d8c6a4', stoneHi: '#f3e6c8', stoneDark: '#a08c68',
      spike: '#c4b8a4', spikeHi: '#fff3dd',
      bush: '#b5744a', bushHi: '#d99a6c', flower: '#ffe28a',
      stars: false, stalactites: false, pillars: false, snow: false, ember: false
    },
    sky: {
      skyTop: '#4fa4ff', skyBot: '#d6ecff',
      orb: '#ffffff', orbGlow: 'rgba(255, 255, 255, .6)',
      cloud: 'rgba(255, 255, 255, .95)',
      hills: false,
      ground: '#c8d4e6', groundDark: '#a8b6cc', groundLine: '#94a4bd', groundHi: '#e4edf9',
      top: '#ffffff', topDark: '#dbe7f6', topHi: '#ffffff',
      brick: '#bcc8dc', brickHi: '#dde6f3', brickDark: '#8ea0bd',
      stone: '#e3ecf8', stoneHi: '#ffffff', stoneDark: '#a9bdd8',
      spike: '#bfd2ea', spikeHi: '#ffffff',
      bush: 'rgba(255, 255, 255, .92)', bushHi: 'rgba(255, 255, 255, .7)', flower: '#ffd35a',
      stars: false, stalactites: false, pillars: false, snow: false, ember: false
    },
    cave: {
      skyTop: '#0f1b2d', skyBot: '#22344e',
      orb: null,
      cloud: null,
      hills: false,
      ground: '#3c4b66', groundDark: '#2b374d', groundLine: '#232d40', groundHi: '#50617f',
      top: '#5a6f92', topDark: '#45587a', topHi: '#7b91b4',
      brick: '#6c7a99', brickHi: '#8b9bbd', brickDark: '#47536e',
      stone: '#5f7190', stoneHi: '#8396b8', stoneDark: '#42506b',
      spike: '#9aa8bd', spikeHi: '#d7e2f2',
      bush: '#4a5a78', bushHi: '#7d92b5', flower: '#7fd6ff',
      stars: true, starColor: '#cfe4ff', stalactites: true, pillars: false, snow: false, ember: false
    },
    snow: {
      skyTop: '#9cc2e8', skyBot: '#eef6ff',
      orb: '#fff9e8', orbGlow: 'rgba(255, 249, 232, .6)',
      cloud: 'rgba(255, 255, 255, .9)',
      hills: true, hill: '#dbe9f6', hill2: '#c2d6e8',
      ground: '#8391a8', groundDark: '#646f85', groundLine: '#535e72', groundHi: '#9daabd',
      top: '#ffffff', topDark: '#dbe9f8', topHi: '#ffffff',
      brick: '#9dabc2', brickHi: '#c0cde0', brickDark: '#6f7e96',
      stone: '#dfe9f5', stoneHi: '#ffffff', stoneDark: '#9fb2c9',
      spike: '#bfe4ff', spikeHi: '#ffffff',
      bush: '#e8f2fc', bushHi: '#ffffff', flower: '#bfe4ff',
      stars: false, stalactites: false, pillars: false, snow: true, ember: false
    },
    castle: {
      skyTop: '#2b0f1e', skyBot: '#5c1f2e',
      orb: '#ffe2b8', orbGlow: 'rgba(255, 150, 110, .45)',
      cloud: null,
      hills: false,
      ground: '#4d3743', groundDark: '#35252e', groundLine: '#2b1e25', groundHi: '#63485a',
      top: '#6f4c5c', topDark: '#57394a', topHi: '#8f6478',
      brick: '#7a4a52', brickHi: '#9c6570', brickDark: '#4e2c34',
      stone: '#6a5560', stoneHi: '#8d7480', stoneDark: '#47363f',
      spike: '#ff7a3c', spikeHi: '#ffd0a0',
      bush: '#5c3a46', bushHi: '#7a4a52', flower: '#ff9a5c',
      stars: true, starColor: '#ffd9c2', stalactites: false, pillars: true, snow: false, ember: true
    },
    night: {
      skyTop: '#0b1026', skyBot: '#2a2356',
      orb: '#fff3cf', orbGlow: 'rgba(255, 243, 207, .42)',
      cloud: 'rgba(120, 130, 200, .26)',
      hills: true, hill: '#262d66', hill2: '#1b2149',
      ground: '#3b3f78', groundDark: '#2a2d5c', groundLine: '#22244c', groundHi: '#4c5194',
      top: '#6d74c9', topDark: '#535aa8', topHi: '#9aa0ef',
      brick: '#5b5fa8', brickHi: '#7d82c9', brickDark: '#3d4080',
      stone: '#7d82c9', stoneHi: '#a4a9e8', stoneDark: '#555a9e',
      spike: '#a9e8ff', spikeHi: '#ffffff',
      bush: '#4a4f9a', bushHi: '#7d82c9', flower: '#ffe28a',
      stars: true, starColor: '#e6ecff', stalactites: false, pillars: false, snow: false, ember: false, fireflies: true
    },
    rainbow: {
      skyTop: '#ffb3e6', skyBot: '#b3f0ff',
      orb: '#fff7c2', orbGlow: 'rgba(255, 247, 194, .55)',
      cloud: 'rgba(255, 255, 255, .92)',
      hills: true, hill: '#ffd1ec', hill2: '#d6c4ff',
      ground: '#a78bfa', groundDark: '#7c5cd6', groundLine: '#6a4bc4', groundHi: '#c4b0ff',
      top: '#ff9ad5', topDark: '#e06bb4', topHi: '#ffd1ec',
      brick: '#ffb347', brickHi: '#ffd27a', brickDark: '#d6852a',
      stone: '#ff9ad5', stoneHi: '#ffd1ec', stoneDark: '#c95f9f',
      spike: '#9be8ff', spikeHi: '#ffffff',
      bush: '#ff9ad5', bushHi: '#ffd1ec', flower: '#fff36b',
      stars: false, stalactites: false, pillars: false, snow: false, ember: false
    },
    xianxia: {
      skyTop: '#2b1f5e', skyBot: '#8a6fd6',
      orb: '#fff3c2', orbGlow: 'rgba(255, 243, 194, .6)',
      cloud: 'rgba(214, 202, 255, .55)',
      hills: true, hill: '#4b3a94', hill2: '#2f2466',
      ground: '#3e3470', groundDark: '#2a2352', groundLine: '#221c44', groundHi: '#5a4b96',
      top: '#7f6fe0', topDark: '#5a4bb8', topHi: '#b8a8ff',
      brick: '#8f7a4a', brickHi: '#c9ad6a', brickDark: '#5e4e2a',
      stone: '#c9bfe6', stoneHi: '#efe8ff', stoneDark: '#8f83b8',
      spike: '#bfb3e0', spikeHi: '#ffffff',
      bush: '#5a4bb8', bushHi: '#9f8cff', flower: '#ffe38a',
      stars: true, starColor: '#ffe9b0', stalactites: false, pillars: false, snow: false, ember: false
    }
  };

  /* Extra unique themes for the 6-x / H-x / endless maps */
  (function () {
    var extraThemes = {
  "emerald": {
    "skyTop": "#1e5f4a",
    "skyBot": "#a8e6a0",
    "orb": "#f5ffd0",
    "orbGlow": "rgba(230,255,210,.55)",
    "cloud": "rgba(220,255,230,.55)",
    "hills": true,
    "ground": "#5a4a2f",
    "groundDark": "#403521",
    "groundLine": "#342a1b",
    "groundHi": "#7e715c",
    "top": "#2fa85a",
    "topDark": "#237f44",
    "topHi": "#6dc28b",
    "brick": "#8a6a3a",
    "brickHi": "#ad9675",
    "brickDark": "#594425",
    "stone": "#9fd6a8",
    "stoneHi": "#c0e4c6",
    "stoneDark": "#678b6d",
    "spike": "#d8f0c0",
    "spikeHi": "#eff9e5",
    "bush": "#1f8a4a",
    "bushHi": "#58d87a",
    "flower": "#ffd35a",
    "stars": false,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "hill": "#2f8f5a",
    "hill2": "#1f6a44",
    "fireflies": true,
    "leaves": true,
    "leafCols": [
      "#58d87a",
      "#9be86a",
      "#2fa85a"
    ]
  },
  "amethyst": {
    "skyTop": "#160b2e",
    "skyBot": "#3a2260",
    "orb": null,
    "orbGlow": null,
    "cloud": null,
    "hills": false,
    "ground": "#3a2c5e",
    "groundDark": "#291f43",
    "groundLine": "#211936",
    "groundHi": "#655a81",
    "top": "#7a58c8",
    "topDark": "#5c4298",
    "topHi": "#a18ad8",
    "brick": "#8a5ad6",
    "brickHi": "#ad8be2",
    "brickDark": "#593a8b",
    "stone": "#7a6aa8",
    "stoneHi": "#a89ec6",
    "stoneDark": "#4f446d",
    "spike": "#d7c4ff",
    "spikeHi": "#efe7ff",
    "bush": "#5a3a9a",
    "bushHi": "#a07cff",
    "flower": "#ff8ad8",
    "stars": true,
    "stalactites": true,
    "pillars": false,
    "snow": false,
    "ember": false,
    "starColor": "#e0d0ff",
    "crystalRgb": "210, 140, 255",
    "fireflies": true
  },
  "duststorm": {
    "skyTop": "#6a3a14",
    "skyBot": "#d9a04a",
    "orb": "#ffe8b0",
    "orbGlow": "rgba(255,180,90,.5)",
    "cloud": "rgba(230,190,140,.35)",
    "hills": true,
    "ground": "#8a5a2e",
    "groundDark": "#634021",
    "groundLine": "#50341a",
    "groundHi": "#a37e5b",
    "top": "#d9a04a",
    "topDark": "#a47938",
    "topHi": "#e4bc80",
    "brick": "#a05a2e",
    "brickHi": "#bc8b6c",
    "brickDark": "#683a1d",
    "stone": "#c9a06a",
    "stoneHi": "#dbc19e",
    "stoneDark": "#826844",
    "spike": "#f0d0a0",
    "spikeHi": "#f9ecd9",
    "bush": "#8a5a2e",
    "bushHi": "#c98a4a",
    "flower": "#ffd35a",
    "stars": false,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": true,
    "hill": "#b87a3a",
    "hill2": "#8a5628",
    "lightning": true,
    "boltCol": "#fff3d0",
    "wind": true,
    "windCol": "rgba(255,230,180,.35)"
  },
  "duskcloud": {
    "skyTop": "#6a4fb0",
    "skyBot": "#ffc0a0",
    "orb": "#fff0c8",
    "orbGlow": "rgba(255,190,150,.55)",
    "cloud": "rgba(255,225,225,.85)",
    "hills": false,
    "ground": "#8a7ab8",
    "groundDark": "#635784",
    "groundLine": "#50466a",
    "groundHi": "#a397c7",
    "top": "#d9a0d0",
    "topDark": "#a4799e",
    "topHi": "#e4bcde",
    "brick": "#b08ad0",
    "brickHi": "#c7adde",
    "brickDark": "#725987",
    "stone": "#e0d0f0",
    "stoneHi": "#eae0f5",
    "stoneDark": "#91879c",
    "spike": "#ffe0f0",
    "spikeHi": "#fff2f9",
    "bush": "#b08ad0",
    "bushHi": "#e0c0ff",
    "flower": "#ffd35a",
    "stars": false,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "petals": true,
    "goldMotes": true
  },
  "glacier": {
    "skyTop": "#123a6a",
    "skyBot": "#8fd0ff",
    "orb": "#eaf8ff",
    "orbGlow": "rgba(200,240,255,.5)",
    "cloud": "rgba(230,248,255,.7)",
    "hills": true,
    "ground": "#4a6a8a",
    "groundDark": "#354c63",
    "groundLine": "#2a3d50",
    "groundHi": "#718aa3",
    "top": "#eaf8ff",
    "topDark": "#b1bcc1",
    "topHi": "#f0faff",
    "brick": "#8fb0d0",
    "brickHi": "#b0c7de",
    "brickDark": "#5c7287",
    "stone": "#d0ecff",
    "stoneHi": "#e0f2ff",
    "stoneDark": "#8799a5",
    "spike": "#bff0ff",
    "spikeHi": "#e5f9ff",
    "bush": "#cfeaff",
    "bushHi": "#ffffff",
    "flower": "#9be8ff",
    "stars": false,
    "stalactites": false,
    "pillars": false,
    "snow": true,
    "ember": false,
    "hill": "#bfe6ff",
    "hill2": "#8fc4ea",
    "aurora": true,
    "auroraCols": [
      "#54ffd0",
      "#6fc3ff",
      "#b86bff"
    ]
  },
  "inferno": {
    "skyTop": "#1a0a0a",
    "skyBot": "#5a1a10",
    "orb": "#ffb060",
    "orbGlow": "rgba(255,110,50,.5)",
    "cloud": null,
    "hills": false,
    "ground": "#2c1f24",
    "groundDark": "#1f1619",
    "groundLine": "#191114",
    "groundHi": "#5a5054",
    "top": "#ff7a2f",
    "topDark": "#c15c23",
    "topHi": "#ffa16d",
    "brick": "#7a3a24",
    "brickHi": "#a17565",
    "brickDark": "#4f2517",
    "stone": "#8a5a4a",
    "stoneHi": "#b29389",
    "stoneDark": "#593a30",
    "spike": "#ff5a2a",
    "spikeHi": "#ffbda9",
    "bush": "#5a2a1a",
    "bushHi": "#ff8a4a",
    "flower": "#ffb45c",
    "stars": false,
    "stalactites": false,
    "pillars": true,
    "snow": false,
    "ember": true,
    "glowBottom": true,
    "glowRgb": "255, 100, 40",
    "pillarRgb": "255, 190, 150"
  },
  "midnight": {
    "skyTop": "#080c22",
    "skyBot": "#1a2a66",
    "orb": "#fff3cf",
    "orbGlow": "rgba(255,243,207,.4)",
    "cloud": "rgba(90,110,200,.25)",
    "hills": true,
    "ground": "#2a3a7a",
    "groundDark": "#1e2957",
    "groundLine": "#182146",
    "groundHi": "#586597",
    "top": "#5a7ae0",
    "topDark": "#445caa",
    "topHi": "#8ba1e9",
    "brick": "#4a5ab8",
    "brickHi": "#808bcd",
    "brickDark": "#303a77",
    "stone": "#7a8ae0",
    "stoneHi": "#a8b2ea",
    "stoneDark": "#4f5991",
    "spike": "#b8e8ff",
    "spikeHi": "#e2f5ff",
    "bush": "#3a4a9a",
    "bushHi": "#7a8ae0",
    "flower": "#ffe28a",
    "stars": true,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "starColor": "#e6ecff",
    "hill": "#1c2a5a",
    "hill2": "#121a40",
    "fireflies": true,
    "goldMotes": true
  },
  "candy": {
    "skyTop": "#ff9ad5",
    "skyBot": "#a8f0ff",
    "orb": "#fff6c8",
    "orbGlow": "rgba(255,240,200,.55)",
    "cloud": "rgba(255,255,255,.9)",
    "hills": true,
    "ground": "#a06ad0",
    "groundDark": "#734c95",
    "groundLine": "#5c3d78",
    "groundHi": "#b48ada",
    "top": "#7cf0c0",
    "topDark": "#5eb691",
    "topHi": "#a3f4d2",
    "brick": "#ff9a6a",
    "brickHi": "#ffb896",
    "brickDark": "#a56444",
    "stone": "#ffd0ec",
    "stoneHi": "#ffe0f2",
    "stoneDark": "#a58799",
    "spike": "#b0f0ff",
    "spikeHi": "#dff9ff",
    "bush": "#ff8ad0",
    "bushHi": "#ffe0f4",
    "flower": "#fff36b",
    "stars": false,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "hill": "#ffb8e0",
    "hill2": "#b8f0e0",
    "petals": true,
    "stripedOrb": true,
    "orbStripe": "#ff9ad5"
  },
  "twilight": {
    "skyTop": "#1a1030",
    "skyBot": "#5a3a6a",
    "orb": "#ffd0a0",
    "orbGlow": "rgba(255,160,120,.45)",
    "cloud": "rgba(160,130,190,.35)",
    "hills": true,
    "ground": "#3a2e52",
    "groundDark": "#29213b",
    "groundLine": "#211a2f",
    "groundHi": "#655b78",
    "top": "#6a4a8a",
    "topDark": "#503868",
    "topHi": "#9680ad",
    "brick": "#5a3e6a",
    "brickHi": "#8b7796",
    "brickDark": "#3a2844",
    "stone": "#8a7aa8",
    "stoneHi": "#b2a8c6",
    "stoneDark": "#594f6d",
    "spike": "#ffb8a0",
    "spikeHi": "#ffe2d9",
    "bush": "#4a3a6a",
    "bushHi": "#8a6aa8",
    "flower": "#ff9ac0",
    "stars": true,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "starColor": "#ffd8c8",
    "hill": "#3a2a56",
    "hill2": "#261a3e",
    "fog": true,
    "fogCol": "rgba(180,150,220,.10)",
    "fireflies": true
  },
  "throne": {
    "skyTop": "#24080a",
    "skyBot": "#6a1420",
    "orb": "#ffe9a8",
    "orbGlow": "rgba(255,210,120,.55)",
    "cloud": null,
    "hills": false,
    "ground": "#3a1a1e",
    "groundDark": "#291215",
    "groundLine": "#210f11",
    "groundHi": "#654c4f",
    "top": "#d9a83a",
    "topDark": "#a47f2c",
    "topHi": "#e4c275",
    "brick": "#a02a2a",
    "brickHi": "#bc6969",
    "brickDark": "#681b1b",
    "stone": "#c9a04a",
    "stoneHi": "#dbc189",
    "stoneDark": "#826830",
    "spike": "#ffd35a",
    "spikeHi": "#ffedbd",
    "bush": "#7a2a2a",
    "bushHi": "#d9a83a",
    "flower": "#ffd35a",
    "stars": false,
    "stalactites": false,
    "pillars": true,
    "snow": false,
    "ember": false,
    "pillarRgb": "255, 210, 160",
    "goldMotes": true
  },
  "gale": {
    "skyTop": "#1a6a7a",
    "skyBot": "#a8f0e8",
    "orb": "#f0fff8",
    "orbGlow": "rgba(200,255,240,.5)",
    "cloud": "rgba(240,255,250,.75)",
    "hills": true,
    "ground": "#3a6a62",
    "groundDark": "#294c46",
    "groundLine": "#213d38",
    "groundHi": "#658a84",
    "top": "#6fe0c8",
    "topDark": "#54aa98",
    "topHi": "#9ae9d8",
    "brick": "#4a9a8a",
    "brickHi": "#80b8ad",
    "brickDark": "#306459",
    "stone": "#b8e8e0",
    "stoneHi": "#d0f0ea",
    "stoneDark": "#779691",
    "spike": "#e0fff8",
    "spikeHi": "#f2fffc",
    "bush": "#2a8a7a",
    "bushHi": "#7cf0d8",
    "flower": "#fff36b",
    "stars": false,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "hill": "#3aa89a",
    "hill2": "#267a72",
    "wind": true,
    "windCol": "rgba(255,255,255,.5)"
  },
  "blaze": {
    "skyTop": "#3a1a00",
    "skyBot": "#ff9a3c",
    "orb": "#fff0b0",
    "orbGlow": "rgba(255,200,100,.6)",
    "cloud": "rgba(255,190,120,.3)",
    "hills": true,
    "ground": "#4a2a1e",
    "groundDark": "#351e15",
    "groundLine": "#2a1811",
    "groundHi": "#71584f",
    "top": "#ffb13c",
    "topDark": "#c1862d",
    "topHi": "#ffc876",
    "brick": "#b04a1a",
    "brickHi": "#c7805e",
    "brickDark": "#723010",
    "stone": "#d98a4a",
    "stoneHi": "#e6b289",
    "stoneDark": "#8d5930",
    "spike": "#ffe066",
    "spikeHi": "#fff2c1",
    "bush": "#8a3a1a",
    "bushHi": "#ffb13c",
    "flower": "#ffee88",
    "stars": false,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": true,
    "hill": "#c25a1a",
    "hill2": "#8a3a10",
    "glowBottom": true,
    "glowRgb": "255, 170, 60"
  },
  "frostbite": {
    "skyTop": "#6a8ab8",
    "skyBot": "#f0f8ff",
    "orb": "#ffffff",
    "orbGlow": "rgba(255,255,255,.5)",
    "cloud": "rgba(255,255,255,.85)",
    "hills": true,
    "ground": "#5a6e8a",
    "groundDark": "#404f63",
    "groundLine": "#343f50",
    "groundHi": "#7e8da3",
    "top": "#ffffff",
    "topDark": "#c1c1c1",
    "topHi": "#ffffff",
    "brick": "#8aa0c0",
    "brickHi": "#adbcd2",
    "brickDark": "#59687c",
    "stone": "#e4f0fa",
    "stoneHi": "#edf5fb",
    "stoneDark": "#949ca2",
    "spike": "#d0f0ff",
    "spikeHi": "#ecf9ff",
    "bush": "#e8f4ff",
    "bushHi": "#ffffff",
    "flower": "#c0e8ff",
    "stars": false,
    "stalactites": false,
    "pillars": false,
    "snow": true,
    "ember": false,
    "hill": "#d0e4f4",
    "hill2": "#b0c8de",
    "wind": true,
    "windCol": "rgba(255,255,255,.6)"
  },
  "abyss": {
    "skyTop": "#040c14",
    "skyBot": "#0c2a3a",
    "orb": null,
    "orbGlow": null,
    "cloud": null,
    "hills": false,
    "ground": "#142a36",
    "groundDark": "#0e1e26",
    "groundLine": "#0b181f",
    "groundHi": "#475862",
    "top": "#2a6a6a",
    "topDark": "#1f5050",
    "topHi": "#699696",
    "brick": "#2a4a5a",
    "brickHi": "#69808b",
    "brickDark": "#1b303a",
    "stone": "#4a7a8a",
    "stoneHi": "#89a8b2",
    "stoneDark": "#304f59",
    "spike": "#6ff0e0",
    "spikeHi": "#c5f9f2",
    "bush": "#1a4a4a",
    "bushHi": "#3a9a8a",
    "flower": "#6ff0e0",
    "stars": false,
    "stalactites": true,
    "pillars": false,
    "snow": false,
    "ember": false,
    "crystalRgb": "90, 240, 220",
    "bubbles": true,
    "fog": true,
    "fogCol": "rgba(90,200,200,.08)"
  },
  "scorch": {
    "skyTop": "#5a1a1a",
    "skyBot": "#ffb07a",
    "orb": "#fff3c4",
    "orbGlow": "rgba(255,150,100,.6)",
    "cloud": "rgba(255,200,170,.35)",
    "hills": true,
    "ground": "#6a3a2a",
    "groundDark": "#4c291e",
    "groundLine": "#3d2118",
    "groundHi": "#8a6558",
    "top": "#e87a4a",
    "topDark": "#b05c38",
    "topHi": "#eea180",
    "brick": "#b85a3a",
    "brickHi": "#cd8b75",
    "brickDark": "#773a25",
    "stone": "#d9a07a",
    "stoneHi": "#e6c1a8",
    "stoneDark": "#8d684f",
    "spike": "#ffe0a0",
    "spikeHi": "#fff2d9",
    "bush": "#8a3a2a",
    "bushHi": "#e87a4a",
    "flower": "#ffd35a",
    "stars": false,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "hill": "#b84a3a",
    "hill2": "#7a2e26",
    "stripedOrb": true,
    "orbStripe": "#ff9a6a",
    "wind": true,
    "windCol": "rgba(255,220,180,.4)"
  },
  "stratosphere": {
    "skyTop": "#0a2a6a",
    "skyBot": "#4aa8f0",
    "orb": "#ffffff",
    "orbGlow": "rgba(255,255,255,.45)",
    "cloud": "rgba(255,255,255,.9)",
    "hills": false,
    "ground": "#7a9ac8",
    "groundDark": "#576e90",
    "groundLine": "#465974",
    "groundHi": "#97b0d4",
    "top": "#ffffff",
    "topDark": "#c1c1c1",
    "topHi": "#ffffff",
    "brick": "#9ab0d8",
    "brickHi": "#b8c7e3",
    "brickDark": "#64728c",
    "stone": "#d0e4f8",
    "stoneHi": "#e0edfa",
    "stoneDark": "#8794a1",
    "spike": "#d0f0ff",
    "spikeHi": "#ecf9ff",
    "bush": "#e8f4ff",
    "bushHi": "#ffffff",
    "flower": "#ffd35a",
    "stars": true,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "starColor": "#ffffff",
    "goldMotes": true
  },
  "neon": {
    "skyTop": "#12002e",
    "skyBot": "#5a0a8a",
    "orb": "#ff4fd8",
    "orbGlow": "rgba(255,80,220,.55)",
    "cloud": null,
    "hills": true,
    "ground": "#1c0a3a",
    "groundDark": "#140729",
    "groundLine": "#100521",
    "groundHi": "#4d3f65",
    "top": "#ff4fd8",
    "topDark": "#c13ca4",
    "topHi": "#ff83e3",
    "brick": "#7a2ad8",
    "brickHi": "#a169e3",
    "brickDark": "#4f1b8c",
    "stone": "#c04af0",
    "stoneHi": "#d689f5",
    "stoneDark": "#7c309c",
    "spike": "#4ff0ff",
    "spikeHi": "#b8f9ff",
    "bush": "#3a1a6a",
    "bushHi": "#ff4fd8",
    "flower": "#4ff0ff",
    "stars": true,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "starColor": "#ffd1f8",
    "hill": "#2a0a4a",
    "hill2": "#18062e",
    "stripedOrb": true,
    "orbStripe": "#5a0a8a",
    "neonGrid": true,
    "neonA": "#ff4fd8",
    "neonB": "#4ff0ff"
  },
  "hellfire": {
    "skyTop": "#140000",
    "skyBot": "#3a0808",
    "orb": "#ff5a3a",
    "orbGlow": "rgba(255,60,40,.4)",
    "cloud": null,
    "hills": false,
    "ground": "#1e0e10",
    "groundDark": "#150a0b",
    "groundLine": "#110809",
    "groundHi": "#4f4344",
    "top": "#b82a1a",
    "topDark": "#8b1f13",
    "topHi": "#cd695e",
    "brick": "#6a1a1a",
    "brickHi": "#965e5e",
    "brickDark": "#441010",
    "stone": "#8a3a2a",
    "stoneHi": "#b27e74",
    "stoneDark": "#59251b",
    "spike": "#ff3a2a",
    "spikeHi": "#ffb0a9",
    "bush": "#4a1212",
    "bushHi": "#b82a1a",
    "flower": "#ff6a3a",
    "stars": false,
    "stalactites": false,
    "pillars": true,
    "snow": false,
    "ember": true,
    "glowBottom": true,
    "glowRgb": "255, 40, 30",
    "lightning": true,
    "boltCol": "#ffb0a0",
    "pillarRgb": "255, 120, 100"
  },
  "eternight": {
    "skyTop": "#020208",
    "skyBot": "#14102e",
    "orb": "#d8d0ff",
    "orbGlow": "rgba(200,190,255,.35)",
    "cloud": "rgba(80,80,140,.2)",
    "hills": true,
    "ground": "#1a1636",
    "groundDark": "#120f26",
    "groundLine": "#0f0c1f",
    "groundHi": "#4c4962",
    "top": "#4a3a9a",
    "topDark": "#382c75",
    "topHi": "#8075b8",
    "brick": "#2e2a6a",
    "brickHi": "#6c6996",
    "brickDark": "#1d1b44",
    "stone": "#5a4ab0",
    "stoneHi": "#9389cb",
    "stoneDark": "#3a3072",
    "spike": "#b0a0ff",
    "spikeHi": "#dfd9ff",
    "bush": "#241e4a",
    "bushHi": "#5a4ab0",
    "flower": "#9a8aff",
    "stars": true,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "starColor": "#dcd8ff",
    "hill": "#16122e",
    "hill2": "#0c0a20",
    "fireflies": true,
    "fog": true,
    "fogCol": "rgba(140,130,220,.08)"
  },
  "void": {
    "skyTop": "#050508",
    "skyBot": "#160a24",
    "orb": null,
    "orbGlow": null,
    "cloud": null,
    "hills": false,
    "ground": "#1c1026",
    "groundDark": "#140b1b",
    "groundLine": "#100916",
    "groundHi": "#4d4455",
    "top": "#6a2ad8",
    "topDark": "#501fa4",
    "topHi": "#9669e3",
    "brick": "#4a2a7a",
    "brickHi": "#8069a1",
    "brickDark": "#301b4f",
    "stone": "#5a3a8a",
    "stoneHi": "#937eb2",
    "stoneDark": "#3a2559",
    "spike": "#c06aff",
    "spikeHi": "#e5c3ff",
    "bush": "#2a1a3a",
    "bushHi": "#6a2ad8",
    "flower": "#d0a0ff",
    "stars": true,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "starColor": "#6a5fa8",
    "aurora": true,
    "auroraCols": [
      "#7a3aff",
      "#c06aff",
      "#4a2a9a"
    ],
    "fog": true,
    "fogCol": "rgba(120,80,200,.08)"
  },
  "icefang": {
    "skyTop": "#07162e",
    "skyBot": "#1a3a6a",
    "orb": "#eaf6ff",
    "orbGlow": "rgba(180,230,255,.4)",
    "cloud": "rgba(170,210,255,.3)",
    "hills": true,
    "ground": "#1e3a55",
    "groundDark": "#15293d",
    "groundLine": "#112131",
    "groundHi": "#4f657a",
    "top": "#a8e8ff",
    "topDark": "#7fb0c1",
    "topHi": "#c2eeff",
    "brick": "#5a8ab8",
    "brickHi": "#8badcd",
    "brickDark": "#3a5977",
    "stone": "#bfe8ff",
    "stoneHi": "#d5f0ff",
    "stoneDark": "#7c96a5",
    "spike": "#bff0ff",
    "spikeHi": "#e5f9ff",
    "bush": "#8fd0e8",
    "bushHi": "#ffffff",
    "flower": "#9be8ff",
    "stars": false,
    "stalactites": false,
    "pillars": true,
    "snow": true,
    "ember": false,
    "hill": "#2a5a8a",
    "hill2": "#183a5e",
    "aurora": true,
    "auroraCols": [
      "#54ffd0",
      "#8fe0ff",
      "#a86bff"
    ],
    "pillarRgb": "170, 230, 255"
  },
  "finale": {
    "skyTop": "#1a0010",
    "skyBot": "#5a1040",
    "orb": "#ff3a6a",
    "orbGlow": "rgba(255,60,100,.5)",
    "cloud": "rgba(255,120,150,.25)",
    "hills": true,
    "ground": "#220a1a",
    "groundDark": "#180712",
    "groundLine": "#13050f",
    "groundHi": "#523f4c",
    "top": "#ff3a8a",
    "topDark": "#c12c68",
    "topHi": "#ff75ad",
    "brick": "#8a1a4a",
    "brickHi": "#ad5e80",
    "brickDark": "#591030",
    "stone": "#b03a7a",
    "stoneHi": "#cb7ea8",
    "stoneDark": "#72254f",
    "spike": "#fff066",
    "spikeHi": "#fff9c1",
    "bush": "#4a0a2a",
    "bushHi": "#ff3a8a",
    "flower": "#ffd35a",
    "stars": true,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": true,
    "starColor": "#ffd0e0",
    "hill": "#3a0a2a",
    "hill2": "#24061a",
    "lightning": true,
    "boltCol": "#fff0b0",
    "glowBottom": true,
    "glowRgb": "255, 50, 110",
    "wind": true,
    "windCol": "rgba(255,180,220,.4)"
  },
  "hyperspace": {
    "skyTop": "#0a0620",
    "skyBot": "#2a1a5a",
    "orb": "#fff3cf",
    "orbGlow": "rgba(255,243,207,.4)",
    "cloud": "rgba(150,130,255,.2)",
    "hills": false,
    "ground": "#2a1a5a",
    "groundDark": "#1e1240",
    "groundLine": "#180f34",
    "groundHi": "#584c7e",
    "top": "#ff5ad8",
    "topDark": "#c144a4",
    "topHi": "#ff8be3",
    "brick": "#6a3ad8",
    "brickHi": "#9675e3",
    "brickDark": "#44258c",
    "stone": "#a86aff",
    "stoneHi": "#c69eff",
    "stoneDark": "#6d44a5",
    "spike": "#6ff0ff",
    "spikeHi": "#c5f9ff",
    "bush": "#5a2ab0",
    "bushHi": "#c88aff",
    "flower": "#fff36b",
    "stars": true,
    "stalactites": false,
    "pillars": false,
    "snow": false,
    "ember": false,
    "starColor": "#f0e8ff",
    "aurora": true,
    "auroraCols": [
      "#ff5ad8",
      "#6ff0ff",
      "#b86bff"
    ],
    "neonGrid": true,
    "neonA": "#ff5ad8",
    "neonB": "#6ff0ff",
    "goldMotes": true
  }
};
    for (var tk in extraThemes) THEMES[tk] = extraThemes[tk];
  })();


  /* ================================================================
     Playable characters & rewards
     ================================================================ */
  var CHARS = [
    {
      name: '红帽小子', en: 'Balanced', color: '#e0392c', desc: '均衡 · 二段跳',
      runMul: 1, jumpMul: 1, djMul: 1, airJumps: 1, float: false, scale: 1.45,
      pal: { R: '#e0392c', T: '#ff5a48', r: '#a8221a', B: '#2b5fb8', L: '#4f86dd', b: '#1c3f82', Y: '#ffd35a', H: '#5d3415' }
    },
    {
      name: '绿帽路易', en: 'High Jump', color: '#2fa84f', desc: '高跳 · 二段跳',
      runMul: 0.94, jumpMul: 1.12, djMul: 1.1, airJumps: 1, float: false, scale: 1.56,
      pal: { R: '#2fa84f', T: '#66e585', r: '#1c7a36', B: '#2b4fa8', L: '#5279d8', b: '#1c3a82', Y: '#ffd35a', H: '#4a2a10' }
    },
    {
      name: '粉裙公主', en: 'Triple Jump · Float', color: '#ff6fa8', desc: '三段跳 · 漂浮',
      runMul: 0.97, jumpMul: 0.99, djMul: 0.97, airJumps: 2, float: true, scale: 1.44,
      pal: { R: '#ff6fa8', T: '#ffa6cc', r: '#d64a84', B: '#ffb3d1', L: '#ffe0ee', b: '#e06a9a', Y: '#fff3b0', H: '#8a4a6a' }
    },
    {
      name: '蓝蘑菇', en: 'Speedster', color: '#2f86e0', desc: '飞毛腿 · 二段跳',
      runMul: 1.18, jumpMul: 0.94, djMul: 0.95, airJumps: 1, float: false, scale: 1.38,
      pal: { R: '#2f86e0', T: '#7fc4ff', r: '#1f5fa8', B: '#eef4ff', L: '#ffffff', b: '#b8cbe8', Y: '#ffd35a', H: '#3a2a4a' }
    },
    {
      name: '彩虹星人', en: 'Rainbow', color: '#ffd35a', desc: '全能 · 三段跳', shopId: 'char_rainbow',
      runMul: 1.06, jumpMul: 1.05, djMul: 1.05, airJumps: 2, float: false, scale: 1.5,
      pal: { R: '#ff5a8a', T: '#ffd35a', r: '#c23a6a', B: '#5ad8ff', L: '#c8f4ff', b: '#2f86c9', Y: '#ffd35a', H: '#8a3a6a' }
    },
    {
      name: '黑帽忍者', en: 'Ninja', color: '#5a4fa8', desc: '高跳 · 三段跳', shopId: 'char_ninja',
      runMul: 1.12, jumpMul: 1.1, djMul: 1.08, airJumps: 2, float: false, scale: 1.5,
      pal: { R: '#3a3550', T: '#6a6490', r: '#221f36', B: '#2a2f4a', L: '#4a5578', b: '#191d30', Y: '#ffd35a', H: '#1f1b2e' }
    },
    {
      name: '黄金国王', en: 'Golden King', color: '#ffcf3a', desc: '全能王者 · 三段跳 · 漂浮', shopId: 'char_gold',
      runMul: 1.15, jumpMul: 1.1, djMul: 1.1, airJumps: 2, float: true, scale: 1.58,
      pal: { R: '#ffcf3a', T: '#fff0a0', r: '#c98a10', B: '#fff3c4', L: '#ffffff', b: '#d9b25a', Y: '#ff8a3c', H: '#8a5a10' }
    },
    {
      name: '滑板阿飞', en: 'Skater', color: '#ff9a3c', desc: '极速 · 二段跳', shopId: 'char_skater',
      runMul: 1.26, jumpMul: 0.95, djMul: 0.96, airJumps: 1, float: false, scale: 1.42,
      pal: { R: '#ff9a3c', T: '#ffc46b', r: '#b8621a', B: '#1c9aa8', L: '#5ad4e0', b: '#0f5f6a', Y: '#ffe066', H: '#4a2a10' }
    },
    {
      name: '幽灵小姐', en: 'Ghost', color: '#b8e8ff', desc: '三段跳 · 漂浮', shopId: 'char_ghost',
      runMul: 0.98, jumpMul: 1.02, djMul: 1, airJumps: 2, float: true, scale: 1.48,
      pal: { R: '#c8ecff', T: '#f0fbff', r: '#8ab8d8', B: '#9fd4f5', L: '#ffffff', b: '#6fa3c9', Y: '#ffffff', H: '#5a7890' }
    }
  ];
  var selectedChar = 0;
  var charPalCache = [];
  function curChar() { return CHARS[selectedChar] || CHARS[0]; }
  function charPalette(i) {
    if (!charPalCache[i]) {
      var base = {};
      for (var k in HERO_PAL) base[k] = HERO_PAL[k];
      var ov = CHARS[i].pal;
      for (var j in ov) base[j] = ov[j];
      charPalCache[i] = base;
    }
    return charPalCache[i];
  }

  var GOOD_REWARDS = ['star', 'shield', 'bolt', 'magnet', 'gem', 'clock', 'x2', 'giant', 'heart', 'chest'];
  var TRAP_REWARDS = ['blind', 'hurt', 'invert', 'slip', 'heavy', 'broke'];
  /* 60% good rewards, 40% sneaky traps */
  function pickRewardKind() {
    /* novice assist / casual mode: star blocks only give good rewards */
    if (noviceAssistOn() || casualOn()) return GOOD_REWARDS[Math.floor(Math.random() * GOOD_REWARDS.length)];
    var goodChance = 0.6 + (perkActive('perk_lucky') ? 0.15 : 0);
    if (Math.random() < goodChance) return GOOD_REWARDS[Math.floor(Math.random() * GOOD_REWARDS.length)];
    return TRAP_REWARDS[Math.floor(Math.random() * TRAP_REWARDS.length)];
  }

  /* ================================================================
     Four game modes (selected before starting)
     ================================================================ */
  var GAME_MODES = [
    { id: 'normal', name: '普通', en: 'Normal', desc: '经典闯关', color: '#5fd3a0' },
    { id: 'coins', name: '金币挑战', en: 'Coin Rush', desc: '每关须 >800 金币', color: '#ffd35a' },
    { id: 'time', name: '极限计时', en: 'Time Attack', desc: '每关限时 60 秒', color: '#6fc3ff' },
    { id: 'casual', name: '休闲', en: 'Casual', desc: '轻松游玩 · 全好礼', color: '#9fe0b8' },
    { id: 'xianxia', name: '修仙', en: 'Xianxia', desc: '吸灵气突破境界', color: '#c9a8ff' },
    { id: 'duo', name: '双人', en: '2P Co-op', desc: '同屏双人合作', color: '#ffc46b' },
    { id: 'hard', name: '难关', en: 'Hard', desc: '12 张超高难关卡', color: '#ff5a5a' },
    { id: 'endless', name: '无尽', en: 'Endless', desc: '无限向前 · 越来越难', color: '#ffcf3a' },
    { id: 'custom', name: '自定义', en: 'Custom', desc: '自选规则组合', color: '#ff8ad8' }
  ];
  function casualOn() { return gameMode === 'casual'; }
  function xianxiaOn() { return gameMode === 'xianxia'; }
  function duoOn() { return gameMode === 'duo'; }
  function hardOn() { return gameMode === 'hard'; }
  function normalBoostOn() {
    return gameMode === 'normal' && currentLevel !== 0 && levelFamily(currentLevel) === 'normal';
  }
  function endlessOn() { return gameMode === 'endless'; }
  function levelFamily(idx) {
    if (idx === XIANXIA_LEVEL_INDEX) return 'xianxia';
    if (idx >= CASUAL_FIRST_INDEX && idx <= CASUAL_LAST_INDEX) return 'casual';
    if (idx >= HARD_FIRST_INDEX && idx <= HARD_LAST_INDEX) return 'hard';
    if (idx === ENDLESS_INDEX) return 'endless';
    return 'normal';
  }
  function finalLevelIndex() {
    if (xianxiaOn()) return XIANXIA_LEVEL_INDEX;
    if (casualOn()) return CASUAL_LAST_INDEX;
    if (hardOn()) return HARD_LAST_INDEX;
    if (endlessOn()) return -1;
    return NORMAL_PLUS_LAST_INDEX;
  }
  function nextLevelIndex(cur) {
    if (cur === 8 || cur === 9) return NORMAL_PLUS_FIRST_INDEX;
    if (cur === ENDLESS_INDEX) return null;
    var nx = cur + 1;
    if (nx >= LEVELS.length) return null;
    if (levelFamily(nx) !== levelFamily(cur)) return null;
    return nx;
  }
  var COIN_MODE_MULT = 30;
  function modeUsesCoins() {
    return gameMode === 'coins' || (gameMode === 'custom' && !!settings.custom.useCoins);
  }
  function modeCoinTarget() {
    return gameMode === 'coins' ? 800 : (settings.custom.coinTarget | 0 || 800);
  }
  function modeUsesTime() {
    return gameMode === 'time' || (gameMode === 'custom' && !!settings.custom.useTime);
  }
  function modeTimeLimit() {
    return gameMode === 'time' ? 60 : (settings.custom.timeLimit | 0 || 60);
  }
  function initialLives() {
    if (gameMode === 'custom') {
      var lv = settings.custom.lives | 0;
      return Math.max(1, Math.min(5, lv || 3));
    }
    if (gameMode === 'casual') return settings.hard ? 4 : 5;
    if (gameMode === 'duo') return settings.hard ? 3 : 4;
    if (gameMode === 'endless') return settings.hard ? 2 : 3;
    return settings.hard ? 2 : 3;
  }

  /* --- Endless mode (procedural run: 1200 columns, biome cycling, 8 escalating bosses, wave rewards) --- */
  var endlessRun = { wave: 1, dist: 0 };
  var ENDLESS_BIOMES = [
    { theme: 'hyperspace', name: '超空间' },
    { theme: 'neon', name: '霓虹都市' },
    { theme: 'emerald', name: '翡翠密林' },
    { theme: 'glacier', name: '极地冰川' },
    { theme: 'inferno', name: '熔岩炼狱' },
    { theme: 'candy', name: '糖果幻境' },
    { theme: 'abyss', name: '深海深渊' },
    { theme: 'midnight', name: '星夜城邦' },
    { theme: 'throne', name: '黄金王座' },
    { theme: 'finale', name: '终焉极境' }
  ];
  function makeEndlessDef() {
    var W = 1200;
    var ops = [];
    ops.push(['G', 0, 18]);
    ops.push(['Cr', 4, 9, 4]);
    ops.push(['?', 8, 8]);
    ops.push(['B', 9, 8]);
    ops.push(['?', 10, 8]);
    var c = 20;
    var seg = 0;
    while (c < W - 32) {
      var diff = c / W;
      var gap = 2 + Math.floor(diff * 2.4 + Math.random() * 1.99);
      if (gap > 5) gap = 5;
      var segLen = Math.max(10, 24 - Math.floor(diff * 8)) + Math.floor(Math.random() * 6);
      var segEnd = c + segLen;
      if (segEnd > W - 26) segEnd = W - 26;
      if (segEnd <= c + 4) break;
      ops.push(['G', c, segEnd]);
      seg++;
      var cn = Math.min(5, segEnd - c - 2);
      if (cn > 0) ops.push(['Cr', c + 2, 9, cn]);
      if (seg > 2 && Math.random() < 0.5 + diff * 0.35) {
        var spLen = 2 + Math.floor(Math.random() * (1 + diff * 2));
        var sx = c + 4 + Math.floor(Math.random() * Math.max(1, segEnd - c - 10));
        if (sx + spLen <= segEnd - 1) ops.push(['X', sx, spLen]);
      }
      var enCount = 1 + Math.floor(Math.random() * (1.2 + diff * 2));
      for (var ei = 0; ei < enCount; ei++) {
        var ex = c + 5 + Math.floor(Math.random() * Math.max(1, segEnd - c - 8));
        ops.push(['E', ex]);
      }
      if (Math.random() < 0.78) {
        var row = 8 + Math.floor(Math.random() * 2);
        var plen = 2 + Math.floor(Math.random() * Math.min(2, Math.max(1, segEnd - c - 8)));
        var pc = c + 5 + Math.floor(Math.random() * Math.max(1, segEnd - c - plen - 7));
        ops.push(['S', pc, row, plen]);
        ops.push(['Cr', pc, row - 1, plen]);
        if (row <= 8 && Math.random() < 0.45) ops.push(['E', pc, row]);
      }
      if (Math.random() < 0.55) {
        var bc = c + 7 + Math.floor(Math.random() * Math.max(1, segEnd - c - 11));
        ops.push([Math.random() < 0.5 ? '?' : 'B', bc, 8]);
      }
      if (seg % 4 === 1) ops.push(['T', c + 3, 1]);
      if (gap >= 4) ops.push(['MP', segEnd + 1, 10, 2, 'x', 1, 1 + Math.min(0.8, diff)]);
      c = segEnd + 1 + gap;
    }
    if (c < W) ops.push(['G', c, W - 1]);
    ops.push(['Cr', W - 20, 9, 4]);
    /* endless bosses every ~140 columns: flat arenas bridged over pits, hazards cleared */
    var bossCols = [140, 280, 420, 560, 700, 840, 980, 1120];
    ops = ops.filter(function (op) {
      if (op[0] === 'E' || op[0] === 'X') {
        for (var bcI = 0; bcI < bossCols.length; bcI++) {
          if (op[1] >= bossCols[bcI] - 7 && op[1] <= bossCols[bcI] + 7) return false;
        }
      }
      return true;
    });
    var eBosses = [];
    var EB_NAMES = ['虚空魔将', '霓虹霸主', '古木妖王', '冰封魔君', '熔岩暴君', '糖霜魔女', '深渊海妖', '终焉魔神'];
    var EB_PALS = ['chaos', 'rainbow', 'leaf', 'snow', 'lava', 'hill', 'xianxia', 'king'];
    var eskillSets = [
      ['charge', 'slam'],
      ['fire', 'teleport'],
      ['summon', 'slam', 'charge'],
      ['ice', 'rocks'],
      ['fire', 'slam', 'charge'],
      ['teleport', 'summon', 'rocks'],
      ['ice', 'fire', 'teleport', 'summon'],
      ['fire', 'ice', 'rocks', 'teleport', 'summon', 'slam', 'charge']
    ];
    for (var ebi = 0; ebi < bossCols.length; ebi++) {
      var bcol = bossCols[ebi];
      ops.push(['G', bcol - 6, bcol + 6]);
      ops.push(['Cr', bcol - 5, 9, 2]);
      ops.push(['?', bcol - 5, 8]);
      var ecode = 'E' + (ebi + 1);
      BOSS_SPECS[ecode] = {
        name: EB_NAMES[ebi], hp: 4 + Math.floor(ebi * 0.9), pal: EB_PALS[ebi], scale: 3.2 + ebi * 0.08,
        reward: 1500 + ebi * 400, speedMul: 1.05 + ebi * 0.035, skills: eskillSets[ebi]
      };
      eBosses.push({ code: ecode, col: bcol, min: bcol - 5, max: bcol + 5 });
    }
    return { code: '∞-1', name: '无尽征途', theme: 'hyperspace', width: W, flag: 99999, endless: true, ops: ops, bosses: eBosses };
  }
  function startEndlessRun() {
    LEVELS[ENDLESS_INDEX] = makeEndlessDef();
    lives = initialLives();
    lives2 = initialLives();
    score = 0;
    score2 = 0;
    coins = 0;
    currentLevel = ENDLESS_INDEX;
    loadLevel(ENDLESS_INDEX);
    applyNoviceLives();
    hideOverlay();
    updateHUD();
    ensureAudio();
    startBgm('hyperspace');
    beginStory(ENDLESS_INDEX);
  }
  function grantEndlessBlessing(nw) {
    var bl = (Math.floor(nw / 4) - 1) % 5;
    var bName = '';
    if (bl === 0) { p.buffs.shield = true; bName = '护体护盾'; }
    else if (bl === 1) { p.buffs.star = Math.max(p.buffs.star, 6); bName = '无敌星 ×6s'; }
    else if (bl === 2) { p.buffs.magnet = Math.max(p.buffs.magnet, 10); bName = '金币磁铁 ×10s'; }
    else if (bl === 3) { p.buffs.bolt = Math.max(p.buffs.bolt, 8); bName = '疾风闪电 ×8s'; }
    else { p.buffs.giant = Math.max(p.buffs.giant, 6); bName = '巨大化 ×6s'; }
    sfx('reward');
    ringPuff(p.x + p.w / 2, p.y + p.h / 2);
    addFloat(p.x + p.w / 2, p.y - 90, '∞ 波次赐福：' + bName, '#9af4ff');
    showToast('∞ 第 ' + nw + ' 波赐福 · ' + bName);
  }
  function updateEndless(dt) {
    if (!endlessOn() || state !== 'playing') return;
    if (endlessRun.bannerT > 0) endlessRun.bannerT -= dt;
    var tiles = Math.max(0, Math.floor((p.x + p.w / 2) / TS));
    if (tiles > endlessRun.dist) {
      var gained = tiles - endlessRun.dist;
      endlessRun.dist = tiles;
      /* distance score grows with the wave: 5 + wave*2 per meter */
      score += gained * (5 + endlessRun.wave * 2);
      var w = 1 + Math.floor(tiles / 45);
      while (endlessRun.wave < w) {
        endlessRun.wave++;
        var nw = endlessRun.wave;
        var bio = ENDLESS_BIOMES[(nw - 1) % ENDLESS_BIOMES.length];
        if (level.theme !== bio.theme) {
          level.theme = bio.theme;
          startBgm(bio.theme);
          flashChange();
        }
        var wBonus = nw * 100;
        score += wBonus;
        endlessRun.bannerWave = nw;
        endlessRun.bannerT = 2.2;
        showToast('∞ 第 ' + nw + ' 波 · 进入「' + bio.name + '」 · 波次奖励 +' + wBonus + ' 分');
        sfx('levelup');
        addFloat(p.x + p.w / 2, p.y - 46, '第 ' + nw + ' 波 · ' + bio.name, '#ffe066');
        if (nw % 3 === 0) {
          lives = Math.min(5, lives + 1);
          if (hudLives) hudLives.textContent = heartsStr(lives);
          addFloat(p.x + p.w / 2, p.y - 68, '+1 生命 ∞', '#ff8a9a');
        }
        if (nw % 4 === 0) grantEndlessBlessing(nw);
      }
      if (hudScore) hudScore.textContent = score;
      lastModeStr = '';
      updateModeHud();
    }
  }
  function drawEndlessBanner(t) {
    if (!endlessOn() || !endlessRun || !(endlessRun.bannerT > 0)) return;
    var total = 2.2;
    var bt = endlessRun.bannerT;
    var shown = total - bt;
    var alpha = Math.min(1, shown / 0.25, bt / 0.3);
    if (alpha <= 0) return;
    var cy = 152;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(10, 4, 26, .62)';
    ctx.fillRect(0, cy - 56, W, 112);
    ctx.fillStyle = '#ff5ad8';
    ctx.fillRect(0, cy - 56, W, 4);
    ctx.fillStyle = '#6ff0ff';
    ctx.fillRect(0, cy + 52, W, 4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var pop = shown < 0.22 ? 0.82 + 0.18 * (shown / 0.22) : 1;
    ctx.font = 'bold ' + Math.round(44 * pop) + 'px "Courier New", monospace';
    ctx.fillStyle = '#14002e';
    ctx.fillText('∞ WAVE ' + endlessRun.bannerWave, W / 2 + 3, cy - 8 + 3);
    ctx.fillStyle = '#ffd35a';
    ctx.fillText('∞ WAVE ' + endlessRun.bannerWave, W / 2, cy - 8);
    ctx.font = 'bold 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#9af4ff';
    var bioName = ENDLESS_BIOMES[(Math.max(1, endlessRun.bannerWave) - 1) % ENDLESS_BIOMES.length].name;
    ctx.fillText('第 ' + endlessRun.bannerWave + ' 波 · ' + bioName + ' · 距离倍率 ×' + (5 + endlessRun.bannerWave * 2), W / 2, cy + 28);
    ctx.restore();
  }

  /* --- accounts + per-account persistent progress --- */
  var ACCOUNTS_KEY = 'mario_adventure_accounts_k1';
  var SESSION_KEY = 'mario_adventure_session_k1';
  var LEGACY_SAVE_KEY = 'mario_adventure_save_k1';
  var accounts = {};
  var currentUser = null;
  var saveData = { stars: [], clears: [], ranks: [], ach: {}, gifts: {}, mini: {}, boss: false, bonusStars: 0, shop: { owned: {} } };
  var acctFlushTimer = null;

  function loadAccounts() {
    try {
      var raw = localStorage.getItem(ACCOUNTS_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === 'object') accounts = d;
      }
    } catch (e) {}
  }
  function persistAccounts() {
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); } catch (e) {}
  }
  function hashPw(user, pw) {
    var s = 'mario$' + user + '#' + pw + '#salt';
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'h' + (h >>> 0).toString(36);
  }
  function loadLegacyProgress() {
    var prog = { stars: [], clears: [], ranks: [], ach: {}, gifts: {}, mini: {}, boss: false, bonusStars: 0, shop: { owned: {} } };
    try {
      var raw = localStorage.getItem(LEGACY_SAVE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d) {
          if (Array.isArray(d.stars)) prog.stars = d.stars;
          if (Array.isArray(d.clears)) prog.clears = d.clears;
          if (typeof d.boss === 'boolean') prog.boss = d.boss;
          if (typeof d.bonusStars === 'number') prog.bonusStars = Math.max(0, d.bonusStars | 0);
          if (d.shop && d.shop.owned && typeof d.shop.owned === 'object') prog.shop.owned = d.shop.owned;
          localStorage.removeItem(LEGACY_SAVE_KEY);
        }
      }
    } catch (e) {}
    return prog;
  }
  function loadSave() {
    var p = (currentUser && accounts[currentUser] && accounts[currentUser].progress) ? accounts[currentUser].progress : null;
    saveData = { stars: [], clears: [], ranks: [], ach: {}, gifts: {}, mini: {}, boss: false, bonusStars: 0, shop: { owned: {} } };
    if (p) {
      if (Array.isArray(p.stars)) saveData.stars = p.stars.slice();
      if (Array.isArray(p.clears)) saveData.clears = p.clears.slice();
      if (Array.isArray(p.ranks)) saveData.ranks = p.ranks.slice();
      if (p.ach && typeof p.ach === 'object') {
        for (var ak in p.ach) if (p.ach[ak]) saveData.ach[ak] = true;
      }
      if (p.gifts && typeof p.gifts === 'object') {
        for (var gk in p.gifts) if (p.gifts[gk] > 0) saveData.gifts[gk] = p.gifts[gk] | 0;
      }
      if (p.mini && typeof p.mini === 'object') {
        for (var mk in p.mini) if (p.mini[mk] > 0) saveData.mini[mk] = p.mini[mk] | 0;
      }
      if (typeof p.boss === 'boolean') saveData.boss = p.boss;
      if (typeof p.bonusStars === 'number') saveData.bonusStars = Math.max(0, p.bonusStars | 0);
      if (p.shop && p.shop.owned && typeof p.shop.owned === 'object') {
        for (var k in p.shop.owned) if (p.shop.owned[k]) saveData.shop.owned[k] = true;
      }
    }
    saveData.hardBest = (p && typeof p.hardBest === 'number')
      ? Math.max(0, p.hardBest | 0)
      : ((currentUser && accounts[currentUser] && accounts[currentUser].hardBest) ? Math.max(0, accounts[currentUser].hardBest | 0) : 0);
    saveData.endlessBest = (p && typeof p.endlessBest === 'number')
      ? Math.max(0, p.endlessBest | 0)
      : ((currentUser && accounts[currentUser] && accounts[currentUser].endlessBest) ? Math.max(0, accounts[currentUser].endlessBest | 0) : 0);
    while (saveData.stars.length < LEVELS.length) saveData.stars.push(0);
    saveData.stars.length = LEVELS.length;
    while (saveData.clears.length < LEVELS.length) saveData.clears.push(false);
    saveData.clears.length = LEVELS.length;
    while (saveData.ranks.length < LEVELS.length) saveData.ranks.push('');
    saveData.ranks.length = LEVELS.length;
  }
  function persistSave() {
    if (!currentUser || !accounts[currentUser]) return;
    var owned = {};
    for (var k in saveData.shop.owned) if (saveData.shop.owned[k]) owned[k] = true;
    accounts[currentUser].progress = {
      stars: saveData.stars.slice(),
      clears: saveData.clears.slice(),
      ranks: saveData.ranks.slice(),
      ach: (function () { var o = {}; for (var k in saveData.ach) if (saveData.ach[k]) o[k] = true; return o; })(),
      gifts: (function () { var o = {}; for (var gk in saveData.gifts) if (saveData.gifts[gk] > 0) o[gk] = saveData.gifts[gk] | 0; return o; })(),
      mini: (function () { var o = {}; for (var mk in saveData.mini) if (saveData.mini[mk] > 0) o[mk] = saveData.mini[mk] | 0; return o; })(),
      boss: !!saveData.boss,
      bonusStars: saveData.bonusStars | 0,
      hardBest: saveData.hardBest | 0,
      endlessBest: saveData.endlessBest | 0,
      shop: { owned: owned }
    };
    accounts[currentUser].hardBest = saveData.hardBest | 0;
    accounts[currentUser].endlessBest = saveData.endlessBest | 0;
    persistAccounts();
  }
  function starCountFor(idx) {
    var v = saveData.stars[idx] | 0;
    return (v & 1 ? 1 : 0) + (v & 2 ? 1 : 0) + (v & 4 ? 1 : 0);
  }
  function totalStarCoins() {
    var n = 0;
    for (var i = 0; i < saveData.stars.length; i++) n += starCountFor(i);
    return n;
  }
  function recordScore() {
    /* best score is committed at run end only: death / challenge fail / all clear */
  }
  var lastRunScore = 0;
  var lastRunHardNew = false;
  var lastRunEndlessNew = false;
  function finalizeRunScore(resetScore) {
    lastRunScore = score + (duoOn() ? score2 : 0);
    var isNewBest = false;
    var hardNew = false;
    var endlessNew = false;
    if (currentUser && accounts[currentUser]) {
      if (lastRunScore > (accounts[currentUser].bestScore | 0)) {
        accounts[currentUser].bestScore = lastRunScore;
        persistAccounts();
        isNewBest = true;
      }
      if (hardOn() && lastRunScore > (accounts[currentUser].hardBest | 0)) {
        accounts[currentUser].hardBest = lastRunScore;
        saveData.hardBest = lastRunScore;
        persistAccounts();
        hardNew = true;
      }
      if (endlessOn() && endlessRun.dist > (accounts[currentUser].endlessBest | 0)) {
        accounts[currentUser].endlessBest = endlessRun.dist;
        saveData.endlessBest = endlessRun.dist;
        persistAccounts();
        persistSave();
        endlessNew = true;
      }
    }
    lastRunHardNew = hardNew;
    lastRunEndlessNew = endlessNew;
    if (resetScore) {
      score = 0;
      score2 = 0;
      if (hudScore) hudScore.textContent = '0';
      if (hudP1Score) hudP1Score.textContent = '0';
      if (hudP2Score) hudP2Score.textContent = '0';
      comboCount = 0;
      comboT = 0;
      if (hudComboEl) hudComboEl.style.display = 'none';
    }
    if (isNewBest) showToast('🏆 新最佳成绩 · ' + lastRunScore + ' 分已存入排行榜');
    else if (hardNew) showToast('🏆 难关新纪录 · ' + lastRunScore + ' 分已存入难关排行榜');
    else if (endlessNew) showToast('∞ 无尽最远新纪录 · ' + endlessRun.dist + 'm 已存入无尽榜');
    return isNewBest || hardNew || endlessNew;
  }

  /* --- avatars --- */
  var AVATARS = [
    { id: 'red', name: '红帽', char: '马', color: '#e0392c' },
    { id: 'green', name: '绿帽', char: '路', color: '#2fa84f' },
    { id: 'pink', name: '粉裙', char: '公', color: '#ff6fa8' },
    { id: 'blue', name: '蓝菇', char: '菇', color: '#2f86e0' },
    { id: 'gold', name: '金星', char: '星', color: '#ffb830' },
    { id: 'crown', name: '皇冠', char: '冠', color: '#c08b2e' },
    { id: 'ninja', name: '忍者', char: '忍', color: '#5a4fa8' },
    { id: 'king', name: '国王', char: '王', color: '#ff8a3d' }
  ];
  function avatarInfo(id) {
    for (var i = 0; i < AVATARS.length; i++) if (AVATARS[i].id === id) return AVATARS[i];
    return AVATARS[0];
  }
  function avatarHtml(id, cls) {
    var a = avatarInfo(id);
    return '<span class="avatar ' + (cls || '') + '" style="background:' + a.color + '">' + a.char + '</span>';
  }
  function curAvatarId() {
    return (currentUser && accounts[currentUser] && accounts[currentUser].avatar) || 'red';
  }
  function avatarPickerHtml() {
    var cur = curAvatarId();
    return AVATARS.map(function (a) {
      return '<button class="avatar-pick' + (a.id === cur ? ' is-active' : '') + '" type="button" data-avatar="' + a.id + '" title="' + a.name + '">' + avatarHtml(a.id, 'sm') + '</button>';
    }).join('');
  }
  function setAvatar(id) {
    if (!currentUser || !accounts[currentUser]) return;
    var info = avatarInfo(id);
    if (!info || info.id !== id) return;
    accounts[currentUser].avatar = id;
    persistAccounts();
  }

  /* --- star wallet + shop (unlockables are bought here with stars) --- */
  var SHOP_ITEMS = [
    { id: 'level_rainbow', kind: '关卡', name: '隐藏关 · 4-1 彩虹之路', desc: '七彩天空 · 移动平台 · 弹跳蘑菇', price: 3, color: '#ff8ad8' },
    { id: 'char_skater', kind: '角色', name: '滑板阿飞', desc: '极速 · 二段跳（跑得最快）', price: 2, color: '#ff9a3c' },
    { id: 'char_ninja', kind: '角色', name: '黑帽忍者', desc: '高跳 · 三段跳', price: 3, color: '#5a4fa8' },
    { id: 'char_rainbow', kind: '角色', name: '彩虹星人', desc: '全能 · 三段跳', price: 4, color: '#ff5a8a' },
    { id: 'char_gold', kind: '角色', name: '黄金国王', desc: '全能王者 · 三段跳 · 漂浮', price: 4, color: '#ffcf3a' },
    { id: 'char_ghost', kind: '角色', name: '幽灵小姐', desc: '三段跳 · 漂浮（轻飘飘）', price: 3, color: '#b8e8ff' },
    { id: 'trail_stardust', kind: '拖尾', name: '拖尾 · 星尘', desc: '移动时身后飘落白色星尘', price: 1, color: '#ffefc2' },
    { id: 'trail_rainbow', kind: '拖尾', name: '拖尾 · 彩虹', desc: '彩虹色粒子拖尾', price: 2, color: '#7ef0ff' },
    { id: 'trail_fire', kind: '拖尾', name: '拖尾 · 星火', desc: '橙色火星向上飘散', price: 2, color: '#ff9a4d' },
    { id: 'trail_sakura', kind: '拖尾', name: '拖尾 · 樱花', desc: '粉色花瓣随风飘落', price: 1, color: '#ffb8d0' },
    { id: 'trail_thunder', kind: '拖尾', name: '拖尾 · 雷光', desc: '蓝黄电光噼啪闪烁', price: 2, color: '#8fe6ff' },
    { id: 'perk_jump', kind: '护符', name: '护符 · 跳跳鞋', desc: '所有角色额外 +1 段空中跳（设置里可开关）', price: 2, color: '#7cf0a8' },
    { id: 'perk_shield', kind: '护符', name: '护符 · 护身符', desc: '每关开局自带一次护盾（设置里可开关）', price: 2, color: '#6fc3ff' },
    { id: 'perk_magnet', kind: '护符', name: '护符 · 吸金铃铛', desc: '常驻吸附身边 120 范围内金币（设置里可开关）', price: 2, color: '#ff8a8a' },
    { id: 'perk_lucky', kind: '护符', name: '护符 · 幸运星', desc: '星砖好奖励概率 60% → 75%（设置里可开关）', price: 2, color: '#ffe066' },
    { id: 'title_rookie', kind: '称号', name: '称号 · 冒险新星', desc: '显示在标题页用户名旁', price: 1, color: '#9fe0b8' },
    { id: 'title_collector', kind: '称号', name: '称号 · 星之收藏家', desc: '显示在标题页用户名旁', price: 1, color: '#ffd35a' },
    { id: 'title_legend', kind: '称号', name: '称号 · 传说勇者', desc: '显示在标题页用户名旁', price: 2, color: '#ff8ad8' },
    { id: 'hard_mode', kind: '模式', name: '困难模式', desc: '敌人速度 +35% · 开局只有 2 条命', price: 2, color: '#ff5a5a' }
  ];

  function shopItem(id) {
    for (var i = 0; i < SHOP_ITEMS.length; i++) if (SHOP_ITEMS[i].id === id) return SHOP_ITEMS[i];
    return null;
  }
  function isOwned(id) {
    return !!(saveData.shop && saveData.shop.owned && saveData.shop.owned[id]);
  }
  function spentStars() {
    var n = 0;
    for (var i = 0; i < SHOP_ITEMS.length; i++) {
      if (isOwned(SHOP_ITEMS[i].id)) n += SHOP_ITEMS[i].price;
    }
    return n;
  }
  function starWallet() {
    return Math.max(0, totalStarCoins() + (saveData.bonusStars | 0) - spentStars());
  }
  function levelLocked(lv) {
    return !!(lv && lv.shopId && !isOwned(lv.shopId));
  }
  function charLocked(c) {
    if (!c) return true;
    if (c.shopId) return !isOwned(c.shopId);
    return false;
  }
  function charUnlockText(c) {
    if (c && c.shopId) {
      var it = shopItem(c.shopId);
      return '商店购买 ' + (it ? it.price + '★' : '解锁');
    }
    return '';
  }
  function trailUnlocked(id) {
    if (id === 'none') return true;
    if (id === 'stardust') return isOwned('trail_stardust');
    if (id === 'rainbow') return isOwned('trail_rainbow');
    if (id === 'fire') return isOwned('trail_fire');
    if (id === 'sakura') return isOwned('trail_sakura');
    if (id === 'thunder') return isOwned('trail_thunder');
    return false;
  }
  function hardUnlocked() {
    return isOwned('hard_mode');
  }
  /* perk items (toggleable in settings once bought) */
  function perkActive(itemId) {
    if (!isOwned(itemId)) return false;
    var key = itemId.replace('perk_', '');
    return !(settings.perks && settings.perks[key] === false);
  }

  /* ================================================================
     Level definitions
     ================================================================ */
  var LEVELS = [
    {
      code: '1-1', name: '草原启程', theme: 'grass', width: 120, flag: 112, boss: 104,
      ops: [
        ['G', 0, 29], ['G', 32, 59], ['G', 62, 95], ['G', 98, 119],
        ['Cr', 5, 9, 3], ['?', 8, 8], ['B', 10, 8], ['?', 11, 8], ['B', 12, 8],
        ['E', 14], ['Cr', 16, 8, 3], ['P', 19, 2], ['T', 21, 1],
        ['B', 24, 8], ['?', 25, 8], ['B', 26, 8], ['E', 28],
        ['S', 34, 9, 3], ['Cr', 34, 8, 3], ['?', 38, 8], ['?', 39, 8], ['E', 42], ['Cr', 45, 9, 4],
        ['P', 48, 3], ['B', 52, 8], ['B', 53, 8], ['?', 54, 8], ['B', 55, 8], ['E', 56],
        ['S', 64, 9, 4], ['Cr', 64, 8, 4], ['E', 68], ['?', 70, 8], ['B', 71, 8], ['?', 72, 8],
        ['E', 76], ['Cr', 78, 9, 3], ['P', 82, 2], ['E', 85], ['Cr', 88, 8, 3], ['E', 90],
        ['Cr', 101, 9, 4]
      ]
    },
    {
      code: '1-2', name: '幽暗洞窟', theme: 'cave', width: 104, flag: 100, boss: 98, bossMin: 96.2,
      ops: [
        ['G', 0, 14], ['G', 17, 34], ['G', 37, 56], ['G', 59, 76], ['G', 79, 103],
        ['Cr', 5, 9, 3], ['?', 7, 8], ['E', 10], ['S', 12, 9, 2], ['Cr', 12, 8, 2],
        ['E', 20], ['B', 20, 8], ['?', 21, 8], ['B', 22, 8],
        ['X', 26, 2], ['Cr', 26, 8, 2], ['E', 30], ['S', 32, 9, 2], ['Cr', 32, 8, 2],
        ['?', 40, 8], ['B', 41, 8], ['?', 42, 8], ['E', 44], ['E', 47],
        ['P', 50, 3], ['Cr', 52, 8, 3],
        ['S', 60, 9, 3], ['Cr', 60, 8, 3], ['X', 64, 2], ['E', 67],
        ['B', 68, 8], ['?', 69, 8], ['B', 70, 8], ['E', 72],
        ['S', 80, 9, 2], ['Cr', 80, 8, 2],
        ['E', 84], ['E', 87], ['X', 90, 3], ['Cr', 90, 8, 3], ['P', 94, 2], ['Cr', 97, 9, 3]
      ]
    },
    {
      code: '1-3', name: '蘑菇山谷', theme: 'grass', width: 132, flag: 126, boss: 118,
      ops: [
        ['G', 0, 20], ['G', 24, 40], ['G', 44, 64], ['G', 68, 86], ['G', 90, 110], ['G', 114, 131],
        ['Cr', 5, 9, 3], ['?', 8, 8], ['B', 9, 8], ['?', 10, 8], ['E', 12], ['E', 15],
        ['P', 18, 2], ['T', 17, 1],
        ['S', 21, 10, 2], ['Cr', 21, 9, 2],
        ['E', 26], ['B', 27, 8], ['?', 28, 8], ['B', 29, 8],
        ['S', 32, 9, 3], ['Cr', 32, 8, 3], ['E', 36],
        ['S', 41, 10, 2], ['Cr', 41, 9, 2],
        ['?', 46, 8], ['?', 47, 8], ['E', 49], ['P', 52, 3], ['Cr', 53, 7, 2],
        ['S', 56, 9, 3], ['Cr', 56, 8, 3], ['E', 60],
        ['S', 65, 10, 2], ['Cr', 65, 9, 2],
        ['E', 70], ['B', 71, 8], ['?', 72, 8], ['?', 73, 8], ['B', 74, 8], ['E', 77],
        ['S', 80, 9, 4], ['Cr', 80, 8, 4],
        ['S', 87, 10, 3], ['Cr', 87, 9, 3],
        ['E', 93], ['X', 96, 2], ['Cr', 96, 8, 2], ['E', 100],
        ['P', 103, 2], ['Cr', 105, 9, 3], ['S', 108, 9, 2],
        ['Cr', 112, 9, 2],
        ['E', 117], ['?', 119, 8], ['B', 120, 8], ['?', 121, 8], ['E', 124]
      ]
    },
    {
      code: '2-1', name: '落日沙丘', theme: 'sunset', width: 124, flag: 118, boss: 110,
      ops: [
        ['G', 0, 18], ['G', 22, 38], ['G', 42, 60], ['G', 64, 82], ['G', 86, 123],
        ['Cr', 4, 8, 2], ['?', 7, 8], ['E', 9], ['P', 12, 2], ['T', 10, 1], ['E', 14], ['B', 16, 8], ['?', 17, 8],
        ['S', 19, 10, 3], ['Cr', 19, 9, 3],
        ['?', 25, 8], ['B', 26, 8], ['?', 27, 8], ['E', 29],
        ['S', 32, 9, 3], ['Cr', 32, 8, 3], ['E', 36],
        ['?', 44, 8], ['?', 45, 8], ['?', 46, 8], ['E', 48], ['E', 50],
        ['P', 53, 3], ['Cr', 55, 7, 2],
        ['S', 57, 9, 2], ['Cr', 57, 8, 2],
        ['E', 67], ['X', 70, 2], ['Cr', 70, 8, 2], ['S', 74, 9, 3], ['Cr', 74, 8, 3],
        ['E', 78], ['B', 80, 8], ['?', 81, 8],
        ['S', 84, 10, 2], ['Cr', 84, 9, 2],
        ['E', 88], ['?', 90, 8], ['E', 93], ['P', 96, 2], ['Cr', 99, 9, 4], ['E', 103],
        ['B', 104, 8], ['B', 105, 8], ['?', 106, 8], ['B', 107, 8], ['Cr', 108, 9, 4]
      ]
    },
    {
      code: '2-2', name: '云端阶梯', theme: 'sky', width: 112, flag: 108, boss: 105,
      ops: [
        ['G', 0, 10], ['G', 100, 111],
        ['?', 5, 8], ['B', 6, 8], ['E', 8],
        ['S', 13, 10, 3], ['Cr', 13, 9, 3],
        ['S', 18, 9, 3], ['Cr', 18, 8, 3],
        ['S', 23, 8, 3], ['Cr', 23, 7, 3],
        ['S', 28, 8, 3], ['Cr', 28, 7, 3], ['E', 29, 8],
        ['S', 33, 7, 3], ['Cr', 33, 6, 3],
        ['S', 38, 9, 3], ['Cr', 38, 8, 3],
        ['S', 43, 10, 3], ['Cr', 43, 9, 3],
        ['S', 48, 9, 4], ['Cr', 48, 8, 4], ['E', 49, 9],
        ['S', 54, 8, 3], ['Cr', 54, 7, 3],
        ['S', 59, 7, 3], ['Cr', 59, 6, 3],
        ['S', 64, 6, 3], ['Cr', 64, 5, 3], ['E', 65, 6],
        ['S', 69, 7, 3], ['Cr', 69, 6, 3],
        ['S', 74, 8, 4], ['Cr', 74, 7, 4],
        ['S', 80, 9, 3], ['Cr', 80, 8, 3],
        ['S', 85, 10, 3], ['Cr', 85, 9, 3],
        ['S', 90, 9, 4], ['Cr', 90, 8, 4], ['E', 91, 9],
        ['S', 96, 10, 4], ['Cr', 96, 9, 4],
        ['?', 107, 8]
      ]
    },
    {
      code: '2-3', name: '云海尽头', theme: 'sky', width: 124, flag: 120, boss: 116,
      ops: [
        ['G', 0, 12], ['G', 112, 123],
        ['?', 5, 8], ['B', 6, 8], ['E', 8], ['T', 3, 1],
        ['S', 15, 10, 3], ['Cr', 15, 9, 3],
        ['S', 20, 9, 3], ['Cr', 20, 8, 3],
        ['S', 25, 8, 3], ['E', 25, 8], ['Cr', 25, 7, 3],
        ['S', 30, 7, 3], ['Cr', 30, 6, 3],
        ['S', 35, 8, 3], ['E', 36, 8], ['Cr', 35, 7, 3],
        ['S', 40, 9, 4], ['Cr', 40, 8, 4],
        ['S', 46, 8, 3], ['Cr', 46, 7, 3],
        ['S', 51, 7, 3], ['E', 52, 7], ['Cr', 51, 6, 3],
        ['S', 56, 6, 3], ['Cr', 56, 5, 3],
        ['S', 61, 7, 4], ['Cr', 61, 6, 4],
        ['S', 67, 8, 3], ['E', 68, 8],
        ['S', 72, 9, 3], ['Cr', 72, 8, 3],
        ['S', 77, 8, 3], ['?', 78, 6],
        ['S', 82, 7, 3], ['E', 83, 7], ['Cr', 82, 6, 3],
        ['S', 87, 8, 4], ['Cr', 87, 7, 4],
        ['S', 93, 9, 3], ['Cr', 93, 8, 3],
        ['S', 98, 10, 3], ['E', 99, 10], ['Cr', 98, 9, 3],
        ['S', 103, 9, 3], ['Cr', 103, 8, 3],
        ['S', 108, 10, 3], ['Cr', 108, 9, 3], ['MP', 111, 9, 2, 'y', 1, 1.4],
        ['S', 113, 10, 2], ['Cr', 113, 9, 2],
        ['?', 118, 8]
      ]
    },
    {
      code: '3-1', name: '雪原寒冬', theme: 'snow', width: 118, flag: 113, boss: 107,
      ops: [
        ['G', 0, 16], ['G', 20, 36], ['G', 40, 58], ['G', 62, 78], ['G', 82, 117],
        ['Cr', 5, 9, 3], ['?', 7, 8], ['?', 8, 8], ['E', 10], ['E', 13], ['P', 15, 2],
        ['S', 22, 9, 3], ['Cr', 22, 8, 3], ['X', 28, 2], ['Cr', 28, 8, 2], ['E', 31],
        ['B', 33, 8], ['?', 34, 8], ['B', 35, 8],
        ['S', 38, 10, 2], ['Cr', 38, 9, 2],
        ['E', 43], ['E', 46], ['?', 48, 8], ['?', 49, 8], ['P', 52, 3], ['Cr', 53, 7, 2], ['S', 56, 9, 2],
        ['S', 60, 10, 2], ['Cr', 60, 9, 2],
        ['X', 65, 3], ['Cr', 65, 8, 3], ['E', 69], ['B', 70, 8], ['?', 71, 8], ['B', 72, 8], ['E', 73],
        ['Cr', 75, 9, 3],
        ['S', 80, 9, 3], ['Cr', 80, 8, 3],
        ['E', 85], ['E', 88], ['X', 91, 2], ['?', 94, 8], ['S', 96, 9, 4], ['Cr', 96, 8, 4],
        ['E', 101], ['P', 104, 2], ['Cr', 106, 9, 4], ['E', 108]
      ]
    },
    {
      code: '3-2', name: '熔岩城堡', theme: 'castle', width: 128, flag: 122, boss: 114,
      ops: [
        ['G', 0, 14], ['G', 18, 30], ['G', 34, 44], ['G', 47, 52], ['G', 56, 70], ['G', 74, 88], ['G', 92, 103], ['G', 107, 127],
        ['?', 4, 8], ['B', 5, 8], ['E', 7], ['Cr', 8, 9, 3], ['E', 10], ['P', 13, 2], ['T', 19, 1],
        ['S', 16, 10, 2], ['Cr', 16, 9, 2],
        ['X', 21, 3], ['Cr', 21, 8, 3], ['E', 25], ['B', 26, 8], ['?', 27, 8], ['B', 28, 8],
        ['S', 32, 10, 2], ['Cr', 32, 9, 2],
        ['E', 36], ['E', 40], ['X', 42, 2],
        ['S', 48, 9, 3], ['Cr', 48, 8, 3], ['P', 51, 2],
        ['S', 54, 10, 2], ['Cr', 54, 9, 2],
        ['E', 58], ['X', 60, 2], ['E', 62], ['?', 65, 8], ['?', 66, 8], ['S', 67, 9, 3], ['Cr', 67, 8, 3],
        ['S', 72, 9, 3], ['Cr', 72, 8, 3],
        ['P', 77, 3], ['Cr', 78, 7, 2], ['X', 81, 3], ['Cr', 81, 8, 3], ['E', 84], ['E', 87],
        ['S', 90, 10, 2], ['Cr', 90, 9, 2],
        ['E', 94], ['B', 95, 8], ['?', 96, 8], ['B', 97, 8], ['X', 100, 2], ['Cr', 100, 8, 2],
        ['S', 105, 10, 2], ['Cr', 105, 9, 2],
        ['E', 110], ['Cr', 112, 9, 3], ['E', 114], ['?', 116, 8]
      ]
    },
    {
      code: '3-3', name: '星夜终章', theme: 'night', width: 140, flag: 137, boss: 130,
      ops: [
        ['G', 0, 12], ['G', 16, 26], ['G', 30, 40], ['G', 44, 50], ['G', 54, 66],
        ['G', 70, 80], ['G', 84, 94], ['G', 98, 106], ['G', 110, 124], ['G', 128, 139],
        ['Cr', 4, 9, 3], ['?', 6, 8], ['B', 7, 8], ['E', 9],
        ['S', 14, 10, 2], ['Cr', 14, 9, 2],
        ['E', 18], ['X', 21, 2], ['Cr', 21, 8, 2], ['?', 24, 8],
        ['S', 28, 10, 2], ['Cr', 28, 9, 2],
        ['E', 32], ['E', 35], ['P', 38, 2], ['Cr', 38, 8, 2], ['T', 33, 1],
        ['S', 42, 10, 2], ['Cr', 42, 9, 2],
        ['X', 46, 2], ['Cr', 46, 8, 2], ['E', 49],
        ['S', 52, 10, 2], ['Cr', 52, 9, 2],
        ['S', 57, 9, 3], ['Cr', 57, 8, 3], ['E', 61], ['B', 62, 8], ['?', 63, 8], ['B', 64, 8],
        ['S', 68, 10, 2], ['Cr', 68, 9, 2],
        ['E', 72], ['X', 75, 3], ['Cr', 75, 8, 3], ['S', 78, 9, 3],
        ['S', 82, 10, 2], ['Cr', 82, 9, 2],
        ['E', 86], ['E', 89], ['P', 91, 3], ['Cr', 91, 7, 2],
        ['S', 96, 10, 2], ['Cr', 96, 9, 2],
        ['X', 100, 3], ['Cr', 100, 8, 3], ['?', 103, 8], ['E', 105],
        ['S', 108, 10, 2], ['Cr', 108, 9, 2],
        ['S', 113, 9, 4], ['Cr', 113, 8, 4], ['E', 117], ['E', 120], ['P', 122, 2],
        ['S', 126, 10, 2], ['Cr', 126, 9, 2],
        ['?', 133, 8]
      ]
    },
    {
      code: '4-1', name: '彩虹之路', theme: 'rainbow', width: 124, flag: 118, shopId: 'level_rainbow', boss: 112, bossMin: 110.2, bossMax: 117.2,
      ops: [
        ['G', 0, 14], ['G', 20, 32], ['G', 38, 50], ['G', 56, 68], ['G', 74, 86], ['G', 92, 104], ['G', 110, 123],
        ['Cr', 2, 9, 3], ['T', 5, 1], ['?', 6, 8], ['B', 7, 8], ['E', 9], ['Cr', 11, 8, 3],
        ['MP', 15, 10, 2, 'x', 1.2, 1.6], ['Cr', 16, 7, 3],
        ['E', 23], ['T', 24, 1], ['?', 26, 8], ['B', 27, 8], ['?', 28, 8], ['S', 30, 9, 2], ['Cr', 30, 8, 2],
        ['MP', 34, 10, 2, 'x', 1.2, 1.5], ['Cr', 34, 8, 3],
        ['T', 42, 1], ['?', 44, 8], ['?', 45, 8], ['B', 46, 8], ['Cr', 47, 9, 3],
        ['MP', 52, 10, 2, 'x', 1.2, 1.7], ['Cr', 52, 8, 3],
        ['P', 58, 2], ['E', 61], ['S', 62, 9, 3], ['Cr', 62, 8, 3],
        ['MP', 70, 10, 2, 'x', 1.1, 1.8], ['Cr', 70, 8, 3],
        ['MP', 60, 9, 2, 'y', 1.2, 1.3], ['Cr', 60, 7, 2],
        ['E', 76], ['T', 78, 1], ['?', 80, 8], ['B', 81, 8], ['Cr', 82, 9, 3], ['E', 84],
        ['MP', 88, 9, 2, 'x', 1.0, 1.4], ['Cr', 88, 7, 3],
        ['E', 94], ['?', 96, 8], ['B', 97, 8], ['?', 98, 8], ['Cr', 100, 9, 3],
        ['MP', 106, 10, 2, 'x', 1.2, 1.7], ['Cr', 106, 8, 3],
        ['E', 113], ['T', 116, 1], ['Cr', 114, 9, 3], ['?', 120, 8]
      ]
    },
    {
      code: '5-1', name: '问道仙途', theme: 'xianxia', width: 150, flag: 143,
      bosses: [{ code: '5-1a', col: 42, min: 40.5, max: 48 }, { code: '5-1b', col: 80, min: 77, max: 88 }, { code: '5-1c', col: 126, min: 121.8, max: 128 }],
      ops: [
        ['G', 0, 16], ['G', 20, 34], ['G', 38, 54], ['G', 58, 70], ['G', 74, 94], ['G', 98, 116], ['G', 120, 136], ['G', 140, 149],
        ['Cr', 3, 9, 3], ['T', 4, 1], ['?', 6, 8], ['B', 8, 8], ['E', 9], ['Cr', 11, 8, 3],
        ['S', 14, 10, 3], ['Cr', 14, 9, 3],
        ['MP', 17, 9, 2, 'x', 1.2, 1.5], ['Cr', 17, 7, 2],
        ['E', 23], ['?', 25, 8], ['B', 26, 8], ['?', 27, 8], ['Cr', 28, 9, 3], ['S', 31, 10, 3], ['Cr', 31, 9, 3],
        ['MP', 35, 9, 2, 'x', 1.2, 1.4],
        ['E', 40], ['T', 42, 1], ['?', 44, 8], ['?', 45, 8], ['B', 46, 8], ['Cr', 47, 9, 3],
        ['S', 50, 10, 3], ['Cr', 50, 9, 3], ['S', 56, 10, 2],
        ['E', 60], ['E', 63], ['?', 64, 8], ['B', 65, 8], ['Cr', 66, 9, 3], ['Cr', 72, 9, 2],
        ['?', 96, 8], ['Cr', 99, 9, 3], ['E', 101], ['T', 103, 1],
        ['S', 106, 9, 3], ['Cr', 106, 8, 3], ['MP', 110, 8, 2, 'y', 1, 1.3],
        ['S', 113, 10, 2], ['Cr', 113, 9, 2],
        ['?', 122, 8], ['B', 123, 8], ['Cr', 125, 9, 3], ['S', 131, 9, 3], ['Cr', 131, 8, 3],
        ['MP', 137, 10, 2, 'x', 1.2, 1.5], ['Cr', 137, 8, 3],
        ['?', 145, 8]
      ]
    },
    {
      code: 'C-1', name: '悠闲牧场', theme: 'grass', width: 100, flag: 92, boss: 85, bossMin: 83, bossMax: 88,
      ops: [
        ['G', 0, 30], ['G', 33, 55], ['G', 58, 99],
        ['Cr', 4, 9, 4], ['T', 6, 1], ['?', 8, 8], ['B', 9, 8], ['?', 10, 8],
        ['E', 14], ['Cr', 17, 9, 4], ['S', 22, 10, 3], ['Cr', 22, 9, 3],
        ['E', 27], ['Cr', 31, 9, 3], ['T', 35, 1], ['Cr', 38, 9, 4], ['?', 41, 8], ['B', 42, 8],
        ['S', 47, 10, 3], ['Cr', 47, 9, 3], ['E', 52],
        ['Cr', 60, 9, 4], ['T', 66, 1], ['?', 69, 8], ['?', 70, 8], ['B', 71, 8], ['Cr', 74, 9, 3],
        ['?', 94, 8]
      ]
    },
    {
      code: 'C-2', name: '暖阳沙滩', theme: 'sunset', width: 104, flag: 96, boss: 88, bossMin: 86, bossMax: 91,
      ops: [
        ['G', 0, 24], ['G', 27, 50], ['G', 53, 78], ['G', 81, 103],
        ['Cr', 3, 9, 4], ['T', 5, 1], ['?', 7, 8], ['B', 8, 8],
        ['E', 12], ['Cr', 15, 9, 4], ['S', 19, 10, 3], ['Cr', 19, 9, 3],
        ['Cr', 28, 9, 4], ['T', 32, 1], ['?', 35, 8], ['?', 36, 8], ['B', 37, 8], ['E', 41],
        ['S', 44, 10, 3], ['Cr', 44, 9, 3], ['Cr', 48, 9, 2],
        ['Cr', 54, 9, 4], ['T', 58, 1], ['E', 62], ['S', 66, 10, 3], ['Cr', 66, 9, 3],
        ['Cr', 71, 8, 3], ['?', 75, 8], ['B', 76, 8],
        ['Cr', 83, 9, 2], ['?', 98, 8]
      ]
    },
    {
      code: 'C-3', name: '云上花园', theme: 'sky', width: 108, flag: 100, boss: 92, bossMin: 90, bossMax: 95,
      ops: [
        ['G', 0, 26], ['G', 29, 54], ['G', 57, 82], ['G', 85, 107],
        ['Cr', 3, 9, 4], ['T', 6, 1], ['?', 8, 8], ['B', 9, 8], ['E', 13],
        ['Cr', 16, 9, 4], ['S', 21, 10, 3], ['Cr', 21, 9, 3],
        ['Cr', 30, 9, 4], ['T', 34, 1], ['?', 38, 8], ['?', 39, 8], ['B', 40, 8], ['E', 45],
        ['S', 48, 10, 3], ['Cr', 48, 9, 3], ['Cr', 52, 9, 2],
        ['Cr', 58, 9, 4], ['T', 62, 1], ['E', 67], ['S', 70, 10, 3], ['Cr', 70, 9, 3],
        ['MP', 76, 9, 2, 'x', 1, 1.2], ['?', 79, 8], ['B', 80, 8],
        ['Cr', 86, 9, 3], ['?', 102, 8]
      ]
    },
    {
      code: '6-1', name: '蘑菇密林', theme: 'emerald', width: 142, flag: 137, boss: 128,
      ops: [["G", 0, 17], ["G", 21, 42], ["G", 46, 63], ["G", 67, 88], ["G", 92, 141], ["E", 12], ["S", 5, 8, 3], ["Cr", 5, 7, 3], ["?", 8, 8], ["B", 9, 8], ["?", 10, 8], ["Cr", 4, 9, 4], ["X", 24, 2], ["E", 38], ["E", 29], ["S", 29, 9, 2], ["Cr", 29, 8, 2], ["Cr", 36, 9, 3], ["T", 34, 1], ["X", 60, 2], ["E", 53], ["S", 48, 8, 3], ["Cr", 48, 7, 3], ["B", 57, 8], ["B", 58, 8], ["?", 59, 8], ["Cr", 55, 9, 4], ["X", 83, 3], ["E", 78], ["S", 72, 9, 3], ["Cr", 72, 8, 3], ["B", 79, 8], ["?", 80, 8], ["B", 81, 8], ["Cr", 75, 9, 3], ["X", 107, 3], ["E", 104], ["S", 102, 10, 3], ["Cr", 102, 9, 3], ["?", 106, 8], ["B", 107, 8], ["?", 108, 8], ["Cr", 105, 9, 3], ["T", 100, 1], ["Cr", 18, 8, 3], ["Cr", 43, 8, 3], ["Cr", 64, 8, 3], ["Cr", 89, 8, 3], ["?", 138, 8], ["Cr", 134, 9, 3]]
    },
    {
      code: '6-2', name: '尖刺洞窟', theme: 'amethyst', width: 145, flag: 140, boss: 131,
      ops: [["G", 0, 17], ["G", 21, 36], ["G", 41, 56], ["G", 60, 80], ["G", 84, 99], ["G", 104, 144], ["E", 6], ["S", 7, 10, 2], ["Cr", 7, 9, 2], ["B", 5, 8], ["?", 6, 8], ["B", 7, 8], ["Cr", 6, 9, 4], ["X", 26, 2], ["S", 28, 9, 2], ["Cr", 28, 8, 2], ["?", 29, 8], ["B", 30, 8], ["?", 31, 8], ["Cr", 31, 9, 3], ["T", 25, 1], ["X", 49, 3], ["S", 46, 8, 2], ["Cr", 46, 7, 2], ["B", 46, 8], ["B", 47, 8], ["?", 48, 8], ["Cr", 50, 9, 3], ["X", 71, 2], ["E", 65], ["S", 70, 10, 2], ["Cr", 70, 9, 2], ["Cr", 62, 9, 5], ["X", 94, 2], ["S", 88, 9, 3], ["Cr", 88, 8, 3], ["B", 87, 8], ["?", 88, 8], ["B", 89, 8], ["Cr", 90, 9, 5], ["T", 89, 1], ["X", 105, 2], ["S", 108, 9, 3], ["Cr", 108, 8, 3], ["Cr", 109, 9, 5], ["Cr", 18, 8, 3], ["Cr", 37, 8, 4], ["MP", 37, 10, 2, "x", 1, 1.0], ["Cr", 57, 8, 3], ["Cr", 81, 8, 3], ["Cr", 100, 8, 4], ["MP", 100, 10, 2, "x", 1, 1.0], ["?", 141, 8], ["Cr", 137, 9, 3]]
    },
    {
      code: '6-3', name: '风暴沙丘', theme: 'duststorm', width: 148, flag: 143, boss: 134,
      ops: [["G", 0, 16], ["G", 20, 38], ["G", 42, 61], ["G", 66, 87], ["G", 92, 111], ["G", 116, 147], ["E", 12], ["E", 5], ["S", 4, 9, 3], ["Cr", 4, 8, 3], ["Cr", 12, 9, 3], ["X", 35, 2], ["E", 28], ["E", 25], ["S", 22, 9, 2], ["Cr", 22, 8, 2], ["?", 27, 8], ["B", 28, 8], ["?", 29, 8], ["Cr", 25, 9, 5], ["T", 29, 1], ["X", 55, 3], ["E", 46], ["S", 50, 9, 2], ["Cr", 50, 8, 2], ["Cr", 52, 9, 4], ["X", 83, 3], ["S", 81, 8, 2], ["Cr", 81, 7, 2], ["Cr", 73, 9, 5], ["E", 98], ["S", 101, 9, 3], ["Cr", 101, 8, 3], ["B", 97, 8], ["B", 98, 8], ["?", 99, 8], ["Cr", 99, 9, 6], ["T", 96, 1], ["Cr", 17, 8, 3], ["Cr", 39, 8, 3], ["Cr", 62, 8, 4], ["MP", 62, 10, 2, "x", 1, 1.0], ["Cr", 88, 8, 4], ["MP", 88, 10, 2, "x", 1, 1.0], ["Cr", 112, 8, 4], ["MP", 112, 10, 2, "x", 1, 1.0], ["?", 144, 8], ["Cr", 140, 9, 3]]
    },
    {
      code: '6-4', name: '断桥云海', theme: 'duskcloud', width: 151, flag: 146, boss: 137,
      ops: [["G", 0, 17], ["G", 21, 38], ["G", 42, 58], ["G", 62, 80], ["G", 85, 105], ["G", 110, 150], ["E", 11], ["S", 7, 9, 3], ["Cr", 7, 8, 3], ["Cr", 11, 9, 4], ["X", 31, 3], ["E", 24], ["S", 28, 9, 3], ["Cr", 28, 8, 3], ["?", 30, 8], ["B", 31, 8], ["?", 32, 8], ["Cr", 27, 9, 4], ["T", 30, 1], ["E", 44], ["E", 48], ["S", 46, 8, 3], ["Cr", 46, 7, 3], ["E", 47, 8], ["?", 52, 8], ["Cr", 45, 9, 3], ["E", 66], ["S", 69, 8, 2], ["Cr", 69, 7, 2], ["?", 71, 8], ["B", 72, 8], ["Cr", 69, 9, 6], ["E", 95], ["E", 88], ["S", 101, 8, 2], ["Cr", 101, 7, 2], ["B", 89, 8], ["B", 90, 8], ["?", 91, 8], ["Cr", 95, 9, 6], ["T", 100, 1], ["X", 120, 2], ["E", 118], ["S", 113, 10, 3], ["Cr", 113, 9, 3], ["?", 114, 8], ["?", 115, 8], ["Cr", 113, 9, 6], ["Cr", 18, 8, 3], ["Cr", 39, 8, 3], ["Cr", 59, 8, 3], ["Cr", 81, 8, 4], ["MP", 81, 10, 2, "x", 1, 1.0], ["Cr", 106, 8, 4], ["MP", 106, 10, 2, "x", 1, 1.0], ["?", 147, 8], ["Cr", 143, 9, 3]]
    },
    {
      code: '6-5', name: '极寒冰原', theme: 'glacier', width: 154, flag: 149, boss: 140,
      ops: [["G", 0, 18], ["G", 22, 39], ["G", 43, 58], ["G", 62, 80], ["G", 84, 103], ["G", 107, 153], ["E", 2], ["S", 14, 8, 2], ["Cr", 14, 7, 2], ["B", 12, 8], ["?", 13, 8], ["B", 14, 8], ["Cr", 4, 9, 3], ["X", 35, 2], ["E", 30], ["S", 28, 8, 3], ["Cr", 28, 7, 3], ["E", 29, 8], ["?", 26, 8], ["B", 27, 8], ["?", 28, 8], ["Cr", 27, 9, 4], ["T", 26, 1], ["X", 53, 3], ["E", 45], ["S", 54, 9, 2], ["Cr", 54, 8, 2], ["B", 52, 8], ["?", 53, 8], ["B", 54, 8], ["Cr", 51, 9, 6], ["E", 69], ["S", 74, 9, 3], ["Cr", 74, 8, 3], ["?", 74, 8], ["?", 75, 8], ["Cr", 73, 9, 6], ["X", 89, 2], ["S", 93, 8, 2], ["Cr", 93, 7, 2], ["Cr", 89, 9, 4], ["T", 97, 1], ["X", 122, 3], ["E", 112], ["E", 113], ["S", 114, 8, 3], ["Cr", 114, 7, 3], ["E", 115, 8], ["?", 110, 8], ["B", 111, 8], ["?", 112, 8], ["Cr", 116, 9, 4], ["Cr", 19, 8, 3], ["Cr", 40, 8, 3], ["Cr", 59, 8, 3], ["Cr", 81, 8, 3], ["Cr", 104, 8, 3], ["?", 150, 8], ["Cr", 146, 9, 3]]
    },
    {
      code: '6-6', name: '熔岩回廊', theme: 'inferno', width: 157, flag: 152, boss: 143,
      ops: [["G", 0, 14], ["G", 18, 36], ["G", 40, 55], ["G", 60, 78], ["G", 82, 99], ["G", 104, 156], ["E", 5], ["S", 8, 8, 3], ["Cr", 8, 7, 3], ["B", 5, 8], ["B", 6, 8], ["?", 7, 8], ["Cr", 8, 9, 3], ["X", 19, 3], ["E", 28], ["E", 27], ["S", 21, 8, 3], ["Cr", 21, 7, 3], ["?", 30, 8], ["Cr", 25, 9, 5], ["T", 22, 1], ["X", 50, 3], ["E", 43], ["S", 43, 10, 2], ["Cr", 43, 9, 2], ["?", 45, 8], ["Cr", 48, 9, 3], ["X", 67, 3], ["E", 75], ["S", 68, 9, 2], ["Cr", 68, 8, 2], ["Cr", 62, 9, 6], ["E", 94], ["E", 89], ["S", 89, 9, 3], ["Cr", 89, 8, 3], ["?", 88, 8], ["B", 89, 8], ["?", 90, 8], ["Cr", 89, 9, 3], ["T", 90, 1], ["X", 113, 3], ["E", 120], ["S", 110, 9, 3], ["Cr", 110, 8, 3], ["?", 115, 8], ["B", 116, 8], ["Cr", 113, 9, 6], ["Cr", 15, 8, 3], ["Cr", 37, 8, 3], ["Cr", 56, 8, 4], ["MP", 56, 10, 2, "x", 1, 1.0], ["Cr", 79, 8, 3], ["Cr", 100, 8, 4], ["MP", 100, 10, 2, "x", 1, 1.0], ["?", 153, 8], ["Cr", 149, 9, 3]]
    },
    {
      code: '6-7', name: '星夜迷城', theme: 'midnight', width: 160, flag: 155, boss: 146,
      ops: [["G", 0, 15], ["G", 19, 35], ["G", 39, 55], ["G", 60, 75], ["G", 80, 95], ["G", 99, 114], ["G", 118, 159], ["E", 7], ["S", 4, 10, 3], ["Cr", 4, 9, 3], ["?", 7, 8], ["?", 8, 8], ["Cr", 9, 9, 5], ["E", 30], ["S", 25, 10, 3], ["Cr", 25, 9, 3], ["Cr", 24, 9, 6], ["T", 30, 1], ["X", 43, 3], ["S", 43, 10, 2], ["Cr", 43, 9, 2], ["Cr", 48, 9, 5], ["X", 69, 3], ["E", 63], ["S", 67, 9, 3], ["Cr", 67, 8, 3], ["?", 67, 8], ["B", 68, 8], ["?", 69, 8], ["Cr", 66, 9, 5], ["X", 88, 3], ["E", 84], ["B", 83, 8], ["B", 84, 8], ["?", 85, 8], ["Cr", 84, 9, 6], ["T", 89, 1], ["X", 111, 2], ["E", 109], ["E", 103], ["S", 108, 9, 2], ["Cr", 108, 8, 2], ["?", 107, 8], ["B", 108, 8], ["Cr", 101, 9, 6], ["X", 123, 3], ["E", 128], ["S", 120, 8, 2], ["Cr", 120, 7, 2], ["Cr", 126, 9, 5], ["Cr", 16, 8, 3], ["Cr", 36, 8, 3], ["Cr", 56, 8, 4], ["MP", 56, 10, 2, "x", 1, 1.0], ["Cr", 76, 8, 4], ["MP", 76, 10, 2, "x", 1, 1.0], ["Cr", 96, 8, 3], ["Cr", 115, 8, 3], ["?", 156, 8], ["Cr", 152, 9, 3]]
    },
    {
      code: '6-8', name: '彩虹迷阵', theme: 'candy', width: 163, flag: 158, boss: 149,
      ops: [["G", 0, 16], ["G", 20, 35], ["G", 40, 60], ["G", 64, 79], ["G", 84, 99], ["G", 104, 120], ["G", 124, 162], ["E", 5], ["E", 12], ["S", 8, 8, 3], ["Cr", 8, 7, 3], ["E", 9, 8], ["Cr", 4, 9, 6], ["X", 22, 3], ["E", 28], ["S", 28, 10, 3], ["Cr", 28, 9, 3], ["?", 27, 8], ["B", 28, 8], ["Cr", 23, 9, 4], ["T", 25, 1], ["X", 43, 2], ["E", 50], ["S", 44, 8, 2], ["Cr", 44, 7, 2], ["E", 45, 8], ["B", 54, 8], ["?", 55, 8], ["B", 56, 8], ["Cr", 47, 9, 5], ["E", 75], ["S", 67, 8, 3], ["Cr", 67, 7, 3], ["E", 68, 8], ["?", 69, 8], ["?", 70, 8], ["Cr", 71, 9, 6], ["X", 85, 2], ["E", 96], ["S", 88, 10, 3], ["Cr", 88, 9, 3], ["?", 91, 8], ["?", 92, 8], ["Cr", 90, 9, 6], ["T", 92, 1], ["X", 106, 3], ["E", 112], ["S", 107, 8, 3], ["Cr", 107, 7, 3], ["?", 112, 8], ["B", 113, 8], ["?", 114, 8], ["Cr", 114, 9, 4], ["X", 126, 2], ["?", 128, 8], ["Cr", 126, 9, 5], ["Cr", 17, 8, 3], ["Cr", 36, 8, 4], ["MP", 36, 10, 2, "x", 1, 1.0], ["Cr", 61, 8, 3], ["Cr", 80, 8, 4], ["MP", 80, 10, 2, "x", 1, 1.0], ["Cr", 100, 8, 4], ["MP", 100, 10, 2, "x", 1, 1.0], ["Cr", 121, 8, 3], ["?", 159, 8], ["Cr", 155, 9, 3]]
    },
    {
      code: '6-9', name: '暗影山谷', theme: 'twilight', width: 166, flag: 161, boss: 152,
      ops: [["G", 0, 14], ["G", 19, 36], ["G", 40, 55], ["G", 60, 75], ["G", 80, 101], ["G", 106, 122], ["G", 127, 165], ["E", 2], ["?", 5, 8], ["Cr", 8, 9, 3], ["X", 30, 3], ["S", 28, 9, 2], ["Cr", 28, 8, 2], ["?", 25, 8], ["?", 26, 8], ["Cr", 28, 9, 6], ["T", 30, 1], ["X", 49, 2], ["E", 42], ["B", 44, 8], ["B", 45, 8], ["?", 46, 8], ["Cr", 47, 9, 5], ["X", 65, 3], ["E", 62], ["S", 64, 8, 2], ["Cr", 64, 7, 2], ["E", 65, 8], ["?", 68, 8], ["B", 69, 8], ["?", 70, 8], ["Cr", 63, 9, 3], ["E", 89], ["S", 90, 9, 2], ["Cr", 90, 8, 2], ["Cr", 90, 9, 5], ["T", 88, 1], ["X", 107, 2], ["E", 113], ["E", 119], ["S", 109, 8, 3], ["Cr", 109, 7, 3], ["?", 116, 8], ["B", 117, 8], ["Cr", 111, 9, 5], ["X", 128, 3], ["E", 135], ["?", 130, 8], ["B", 131, 8], ["?", 132, 8], ["Cr", 131, 9, 6], ["Cr", 15, 8, 4], ["MP", 15, 10, 2, "x", 1, 1.0], ["Cr", 37, 8, 3], ["Cr", 56, 8, 4], ["MP", 56, 10, 2, "x", 1, 1.0], ["Cr", 76, 8, 4], ["MP", 76, 10, 2, "x", 1, 1.0], ["Cr", 102, 8, 4], ["MP", 102, 10, 2, "x", 1, 1.0], ["Cr", 123, 8, 4], ["MP", 123, 10, 2, "x", 1, 1.0], ["?", 162, 8], ["Cr", 158, 9, 3]]
    },
    {
      code: '6-10', name: '王座前厅', theme: 'throne', width: 169, flag: 164, boss: 155,
      ops: [["G", 0, 15], ["G", 20, 35], ["G", 39, 59], ["G", 64, 82], ["G", 87, 107], ["G", 112, 127], ["G", 132, 168], ["E", 7], ["E", 11], ["S", 7, 8, 3], ["Cr", 7, 7, 3], ["E", 8, 8], ["Cr", 7, 9, 4], ["X", 31, 3], ["E", 28], ["E", 26], ["S", 29, 9, 3], ["Cr", 29, 8, 3], ["?", 23, 8], ["B", 24, 8], ["?", 25, 8], ["Cr", 23, 9, 5], ["T", 27, 1], ["X", 54, 2], ["S", 49, 9, 3], ["Cr", 49, 8, 3], ["B", 47, 8], ["B", 48, 8], ["?", 49, 8], ["Cr", 43, 9, 5], ["X", 65, 2], ["E", 74], ["Cr", 72, 9, 6], ["X", 100, 2], ["E", 91], ["E", 98], ["S", 89, 9, 3], ["Cr", 89, 8, 3], ["?", 101, 8], ["B", 102, 8], ["Cr", 95, 9, 3], ["T", 93, 1], ["X", 117, 3], ["S", 114, 10, 2], ["Cr", 114, 9, 2], ["?", 115, 8], ["B", 116, 8], ["?", 117, 8], ["Cr", 114, 9, 6], ["X", 136, 3], ["E", 134], ["?", 135, 8], ["Cr", 16, 8, 4], ["MP", 16, 10, 2, "x", 1, 1.0], ["Cr", 36, 8, 3], ["Cr", 60, 8, 4], ["MP", 60, 10, 2, "x", 1, 1.0], ["Cr", 83, 8, 4], ["MP", 83, 10, 2, "x", 1, 1.0], ["Cr", 108, 8, 4], ["MP", 108, 10, 2, "x", 1, 1.0], ["Cr", 128, 8, 4], ["MP", 128, 10, 2, "x", 1, 1.0], ["?", 165, 8], ["Cr", 161, 9, 3]]
    },
    {
      code: 'H-1', name: '试炼·疾风', theme: 'gale', width: 150, flag: 145, boss: 136,
      ops: [["G", 0, 16], ["G", 22, 38], ["G", 44, 60], ["G", 64, 75], ["G", 81, 96], ["G", 101, 112], ["G", 117, 149], ["E", 7], ["E", 8], ["B", 10, 8], ["B", 11, 8], ["?", 12, 8], ["Cr", 10, 9, 3], ["X", 28, 3], ["E", 26], ["E", 35], ["E", 34], ["S", 33, 8, 2], ["Cr", 33, 7, 2], ["E", 34, 8], ["B", 29, 8], ["?", 30, 8], ["B", 31, 8], ["Cr", 26, 9, 3], ["T", 31, 1], ["X", 46, 3], ["?", 47, 8], ["B", 48, 8], ["Cr", 50, 9, 3], ["X", 70, 4], ["E", 66], ["?", 68, 8], ["?", 69, 8], ["Cr", 69, 9, 4], ["X", 92, 3], ["E", 86], ["E", 87], ["?", 88, 8], ["B", 89, 8], ["?", 90, 8], ["Cr", 89, 9, 3], ["T", 88, 1], ["X", 107, 3], ["E", 105], ["B", 105, 8], ["B", 106, 8], ["?", 107, 8], ["Cr", 105, 9, 5], ["Cr", 17, 8, 4], ["MP", 17, 10, 2, "x", 1, 1.1], ["Cr", 39, 8, 4], ["MP", 39, 10, 2, "x", 1, 1.2], ["Cr", 61, 8, 3], ["S", 61, 10, 2], ["Cr", 76, 8, 4], ["MP", 76, 10, 2, "x", 1, 1.4], ["Cr", 97, 8, 4], ["MP", 97, 10, 2, "x", 1, 1.1], ["Cr", 113, 8, 4], ["MP", 113, 10, 2, "x", 1, 1.2], ["?", 146, 8], ["Cr", 142, 9, 3]]
    },
    {
      code: 'H-2', name: '试炼·烈焰', theme: 'blaze', width: 154, flag: 149, boss: 140,
      ops: [["G", 0, 14], ["G", 19, 33], ["G", 38, 52], ["G", 57, 73], ["G", 77, 89], ["G", 94, 109], ["G", 114, 153], ["E", 4], ["Cr", 4, 9, 5], ["X", 25, 2], ["E", 23], ["S", 28, 9, 2], ["Cr", 28, 8, 2], ["B", 26, 8], ["B", 27, 8], ["?", 28, 8], ["Cr", 22, 9, 6], ["T", 27, 1], ["X", 43, 3], ["S", 47, 9, 2], ["Cr", 47, 8, 2], ["Cr", 44, 9, 3], ["X", 62, 4], ["S", 69, 10, 2], ["Cr", 69, 9, 2], ["?", 60, 8], ["?", 61, 8], ["Cr", 59, 9, 5], ["MP", 61, 8, 2, "y", 1.2, 1.17], ["X", 85, 2], ["E", 82], ["Cr", 82, 9, 5], ["T", 81, 1], ["X", 104, 2], ["E", 100], ["?", 100, 8], ["Cr", 99, 9, 6], ["X", 120, 2], ["?", 119, 8], ["B", 120, 8], ["?", 121, 8], ["Cr", 116, 9, 4], ["Cr", 15, 8, 4], ["MP", 15, 10, 2, "x", 1, 1.1], ["Cr", 34, 8, 4], ["MP", 34, 10, 2, "x", 1, 1.2], ["Cr", 53, 8, 4], ["MP", 53, 10, 2, "x", 1, 1.3], ["Cr", 74, 8, 3], ["Cr", 90, 8, 4], ["MP", 90, 10, 2, "x", 1, 1.1], ["Cr", 110, 8, 4], ["MP", 110, 10, 2, "x", 1, 1.2], ["?", 150, 8], ["Cr", 146, 9, 3]]
    },
    {
      code: 'H-3', name: '试炼·严寒', theme: 'frostbite', width: 158, flag: 153, boss: 144,
      ops: [["G", 0, 15], ["G", 19, 31], ["G", 37, 53], ["G", 58, 71], ["G", 76, 91], ["G", 95, 108], ["G", 113, 157], ["E", 7], ["E", 11], ["S", 5, 9, 2], ["Cr", 5, 8, 2], ["?", 9, 8], ["B", 10, 8], ["?", 11, 8], ["Cr", 2, 9, 5], ["X", 26, 2], ["E", 21], ["?", 22, 8], ["B", 23, 8], ["?", 24, 8], ["Cr", 21, 9, 6], ["T", 21, 1], ["X", 49, 3], ["E", 42], ["S", 44, 9, 2], ["Cr", 44, 8, 2], ["B", 41, 8], ["B", 42, 8], ["?", 43, 8], ["Cr", 45, 9, 5], ["MP", 43, 8, 2, "y", 1.2, 1.11], ["X", 60, 4], ["S", 62, 9, 2], ["Cr", 62, 8, 2], ["?", 61, 8], ["Cr", 62, 9, 6], ["X", 86, 2], ["E", 84], ["S", 78, 10, 2], ["Cr", 78, 9, 2], ["?", 80, 8], ["B", 81, 8], ["?", 82, 8], ["Cr", 80, 9, 6], ["T", 78, 1], ["X", 100, 4], ["S", 104, 9, 2], ["Cr", 104, 8, 2], ["?", 102, 8], ["?", 103, 8], ["Cr", 101, 9, 5], ["X", 124, 3], ["E", 121], ["E", 122], ["S", 119, 9, 2], ["Cr", 119, 8, 2], ["?", 119, 8], ["B", 120, 8], ["Cr", 115, 9, 6], ["Cr", 16, 8, 3], ["S", 16, 10, 2], ["Cr", 32, 8, 4], ["MP", 32, 10, 2, "x", 1, 1.2], ["Cr", 54, 8, 4], ["MP", 54, 10, 2, "x", 1, 1.3], ["Cr", 72, 8, 4], ["MP", 72, 10, 2, "x", 1, 1.4], ["Cr", 92, 8, 3], ["S", 92, 10, 2], ["Cr", 109, 8, 4], ["MP", 109, 10, 2, "x", 1, 1.2], ["?", 154, 8], ["Cr", 150, 9, 3]]
    },
    {
      code: 'H-4', name: '试炼·深渊', theme: 'abyss', width: 162, flag: 157, boss: 148,
      ops: [["G", 0, 14], ["G", 18, 32], ["G", 37, 51], ["G", 57, 69], ["G", 74, 85], ["G", 91, 105], ["G", 110, 121], ["G", 126, 161], ["E", 7], ["S", 5, 10, 2], ["Cr", 5, 9, 2], ["Cr", 6, 9, 3], ["X", 25, 2], ["E", 22], ["S", 27, 9, 2], ["Cr", 27, 8, 2], ["B", 24, 8], ["B", 25, 8], ["?", 26, 8], ["Cr", 22, 9, 6], ["T", 29, 1], ["X", 46, 3], ["S", 47, 8, 2], ["Cr", 47, 7, 2], ["E", 48, 8], ["Cr", 43, 9, 3], ["E", 65], ["?", 61, 8], ["?", 62, 8], ["Cr", 63, 9, 4], ["X", 77, 2], ["?", 78, 8], ["B", 79, 8], ["Cr", 79, 9, 5], ["T", 80, 1], ["X", 101, 2], ["E", 97], ["S", 95, 9, 2], ["Cr", 95, 8, 2], ["?", 94, 8], ["?", 95, 8], ["Cr", 98, 9, 5], ["X", 118, 2], ["Cr", 113, 9, 6], ["X", 128, 4], ["?", 129, 8], ["B", 130, 8], ["?", 131, 8], ["Cr", 15, 8, 3], ["S", 15, 10, 2], ["Cr", 33, 8, 4], ["MP", 33, 10, 2, "x", 1, 1.2], ["Cr", 52, 8, 4], ["MP", 52, 10, 2, "x", 1, 1.3], ["Cr", 70, 8, 4], ["MP", 70, 10, 2, "x", 1, 1.4], ["Cr", 86, 8, 4], ["MP", 86, 10, 2, "x", 1, 1.1], ["Cr", 106, 8, 4], ["MP", 106, 10, 2, "x", 1, 1.2], ["Cr", 122, 8, 4], ["MP", 122, 10, 2, "x", 1, 1.3], ["?", 158, 8], ["Cr", 154, 9, 3]]
    },
    {
      code: 'H-5', name: '试炼·灼沙', theme: 'scorch', width: 166, flag: 161, boss: 152,
      ops: [["G", 0, 18], ["G", 22, 37], ["G", 42, 55], ["G", 60, 72], ["G", 76, 88], ["G", 92, 104], ["G", 109, 121], ["G", 126, 165], ["E", 2], ["E", 14], ["E", 15], ["S", 7, 8, 2], ["Cr", 7, 7, 2], ["E", 8, 8], ["?", 10, 8], ["B", 11, 8], ["?", 12, 8], ["Cr", 7, 9, 6], ["X", 23, 2], ["E", 27], ["E", 32], ["B", 27, 8], ["?", 28, 8], ["B", 29, 8], ["Cr", 24, 9, 3], ["T", 24, 1], ["X", 49, 4], ["E", 47], ["S", 47, 10, 2], ["Cr", 47, 9, 2], ["Cr", 48, 9, 4], ["X", 64, 3], ["Cr", 65, 9, 3], ["X", 79, 2], ["Cr", 83, 9, 3], ["T", 78, 1], ["X", 96, 3], ["E", 101], ["?", 95, 8], ["Cr", 95, 9, 4], ["X", 113, 3], ["?", 115, 8], ["B", 116, 8], ["Cr", 113, 9, 6], ["X", 129, 4], ["B", 130, 8], ["?", 131, 8], ["B", 132, 8], ["Cr", 129, 9, 6], ["T", 129, 1], ["Cr", 19, 8, 3], ["S", 19, 10, 2], ["Cr", 38, 8, 4], ["MP", 38, 10, 2, "x", 1, 1.2], ["Cr", 56, 8, 4], ["MP", 56, 10, 2, "x", 1, 1.3], ["Cr", 73, 8, 3], ["Cr", 89, 8, 3], ["S", 89, 10, 2], ["Cr", 105, 8, 4], ["MP", 105, 10, 2, "x", 1, 1.2], ["Cr", 122, 8, 4], ["MP", 122, 10, 2, "x", 1, 1.3], ["?", 162, 8], ["Cr", 158, 9, 3]]
    },
    {
      code: 'H-6', name: '试炼·苍穹', theme: 'stratosphere', width: 170, flag: 165, boss: 156,
      ops: [["G", 0, 15], ["G", 19, 32], ["G", 37, 50], ["G", 55, 71], ["G", 75, 89], ["G", 93, 106], ["G", 111, 127], ["G", 131, 169], ["E", 10], ["E", 9], ["E", 2], ["S", 11, 10, 2], ["Cr", 11, 9, 2], ["Cr", 4, 9, 6], ["X", 25, 2], ["E", 29], ["S", 27, 9, 2], ["Cr", 27, 8, 2], ["B", 25, 8], ["?", 26, 8], ["B", 27, 8], ["Cr", 23, 9, 6], ["T", 23, 1], ["X", 39, 2], ["S", 40, 9, 2], ["Cr", 40, 8, 2], ["Cr", 44, 9, 3], ["X", 65, 2], ["E", 63], ["S", 59, 9, 2], ["Cr", 59, 8, 2], ["Cr", 60, 9, 5], ["X", 77, 4], ["E", 84], ["S", 78, 9, 2], ["Cr", 78, 8, 2], ["?", 80, 8], ["Cr", 80, 9, 6], ["T", 83, 1], ["X", 100, 4], ["E", 97], ["?", 98, 8], ["?", 99, 8], ["Cr", 98, 9, 3], ["E", 118], ["E", 122], ["S", 120, 9, 2], ["Cr", 120, 8, 2], ["B", 117, 8], ["B", 118, 8], ["?", 119, 8], ["Cr", 116, 9, 4], ["MP", 117, 8, 2, "y", 1.2, 1.41], ["X", 136, 4], ["?", 135, 8], ["?", 136, 8], ["Cr", 133, 9, 5], ["T", 135, 1], ["Cr", 16, 8, 3], ["S", 16, 10, 2], ["Cr", 33, 8, 4], ["MP", 33, 10, 2, "x", 1, 1.2], ["Cr", 51, 8, 4], ["MP", 51, 10, 2, "x", 1, 1.3], ["Cr", 72, 8, 3], ["Cr", 90, 8, 3], ["S", 90, 10, 2], ["Cr", 107, 8, 4], ["MP", 107, 10, 2, "x", 1, 1.2], ["Cr", 128, 8, 3], ["S", 128, 10, 2], ["?", 166, 8], ["Cr", 162, 9, 3]]
    },
    {
      code: 'H-7', name: '试炼·霓虹', theme: 'neon', width: 174, flag: 169, boss: 160,
      ops: [["G", 0, 14], ["G", 19, 32], ["G", 37, 52], ["G", 57, 70], ["G", 75, 91], ["G", 97, 111], ["G", 116, 128], ["G", 132, 173], ["E", 4], ["S", 5, 9, 2], ["Cr", 5, 8, 2], ["?", 8, 8], ["B", 9, 8], ["?", 10, 8], ["Cr", 6, 9, 6], ["X", 20, 3], ["S", 26, 8, 2], ["Cr", 26, 7, 2], ["E", 27, 8], ["Cr", 25, 9, 3], ["T", 28, 1], ["X", 46, 2], ["E", 44], ["E", 41], ["?", 44, 8], ["B", 45, 8], ["?", 46, 8], ["Cr", 45, 9, 6], ["X", 63, 3], ["E", 59], ["S", 59, 8, 2], ["Cr", 59, 7, 2], ["E", 60, 8], ["B", 64, 8], ["?", 65, 8], ["B", 66, 8], ["Cr", 62, 9, 5], ["X", 87, 3], ["E", 78], ["E", 85], ["?", 84, 8], ["B", 85, 8], ["?", 86, 8], ["Cr", 77, 9, 6], ["T", 79, 1], ["MP", 80, 8, 2, "y", 1.2, 1.16], ["X", 100, 3], ["B", 103, 8], ["B", 104, 8], ["?", 105, 8], ["Cr", 102, 9, 4], ["X", 121, 2], ["Cr", 119, 9, 6], ["X", 140, 3], ["E", 136], ["Cr", 141, 9, 4], ["T", 137, 1], ["Cr", 15, 8, 4], ["MP", 15, 10, 2, "x", 1, 1.1], ["Cr", 33, 8, 4], ["MP", 33, 10, 2, "x", 1, 1.2], ["Cr", 53, 8, 4], ["MP", 53, 10, 2, "x", 1, 1.3], ["Cr", 71, 8, 4], ["MP", 71, 10, 2, "x", 1, 1.4], ["Cr", 92, 8, 4], ["MP", 92, 10, 2, "x", 1, 1.1], ["Cr", 112, 8, 4], ["MP", 112, 10, 2, "x", 1, 1.2], ["Cr", 129, 8, 3], ["S", 129, 10, 2], ["?", 170, 8], ["Cr", 166, 9, 3]]
    },
    {
      code: 'H-8', name: '试炼·炼狱', theme: 'hellfire', width: 178, flag: 173, boss: 164,
      ops: [["G", 0, 17], ["G", 23, 37], ["G", 42, 57], ["G", 63, 77], ["G", 82, 95], ["G", 100, 115], ["G", 120, 131], ["G", 136, 177], ["E", 14], ["E", 5], ["?", 11, 8], ["Cr", 7, 9, 6], ["X", 27, 2], ["E", 25], ["S", 30, 9, 2], ["Cr", 30, 8, 2], ["?", 26, 8], ["B", 27, 8], ["?", 28, 8], ["Cr", 26, 9, 3], ["T", 33, 1], ["X", 45, 3], ["E", 54], ["?", 51, 8], ["Cr", 49, 9, 3], ["X", 65, 4], ["E", 73], ["S", 68, 9, 2], ["Cr", 68, 8, 2], ["B", 66, 8], ["?", 67, 8], ["B", 68, 8], ["Cr", 65, 9, 5], ["X", 90, 3], ["S", 86, 10, 2], ["Cr", 86, 9, 2], ["?", 89, 8], ["Cr", 91, 9, 3], ["T", 88, 1], ["X", 105, 4], ["E", 103], ["S", 103, 8, 2], ["Cr", 103, 7, 2], ["Cr", 105, 9, 3], ["X", 121, 2], ["E", 126], ["B", 124, 8], ["?", 125, 8], ["B", 126, 8], ["Cr", 124, 9, 6], ["X", 139, 2], ["S", 139, 9, 2], ["Cr", 139, 8, 2], ["B", 141, 8], ["B", 142, 8], ["?", 143, 8], ["Cr", 139, 9, 3], ["T", 143, 1], ["Cr", 18, 8, 4], ["MP", 18, 10, 2, "x", 1, 1.1], ["Cr", 38, 8, 4], ["MP", 38, 10, 2, "x", 1, 1.2], ["Cr", 58, 8, 4], ["MP", 58, 10, 2, "x", 1, 1.3], ["Cr", 78, 8, 4], ["MP", 78, 10, 2, "x", 1, 1.4], ["Cr", 96, 8, 4], ["MP", 96, 10, 2, "x", 1, 1.1], ["Cr", 116, 8, 4], ["MP", 116, 10, 2, "x", 1, 1.2], ["Cr", 132, 8, 4], ["MP", 132, 10, 2, "x", 1, 1.3], ["?", 174, 8], ["Cr", 170, 9, 3]]
    },
    {
      code: 'H-9', name: '试炼·永夜', theme: 'eternight', width: 182, flag: 177, boss: 168,
      ops: [["G", 0, 16], ["G", 22, 33], ["G", 38, 54], ["G", 60, 71], ["G", 77, 93], ["G", 98, 112], ["G", 117, 130], ["G", 135, 181], ["E", 7], ["S", 7, 10, 2], ["Cr", 7, 9, 2], ["Cr", 2, 9, 4], ["X", 29, 2], ["E", 24], ["B", 26, 8], ["?", 27, 8], ["B", 28, 8], ["Cr", 25, 9, 4], ["T", 24, 1], ["X", 45, 4], ["E", 42], ["E", 41], ["S", 49, 9, 2], ["Cr", 49, 8, 2], ["?", 43, 8], ["B", 44, 8], ["Cr", 46, 9, 4], ["MP", 44, 8, 2, "y", 1.2, 1.28], ["X", 61, 2], ["B", 63, 8], ["?", 64, 8], ["B", 65, 8], ["Cr", 63, 9, 4], ["X", 85, 3], ["S", 87, 9, 2], ["Cr", 87, 8, 2], ["Cr", 80, 9, 5], ["T", 79, 1], ["MP", 83, 8, 2, "y", 1.2, 1.04], ["X", 104, 2], ["E", 101], ["S", 103, 9, 2], ["Cr", 103, 8, 2], ["B", 103, 8], ["B", 104, 8], ["?", 105, 8], ["Cr", 101, 9, 4], ["X", 119, 4], ["S", 123, 8, 2], ["Cr", 123, 7, 2], ["E", 124, 8], ["B", 121, 8], ["?", 122, 8], ["B", 123, 8], ["Cr", 120, 9, 4], ["X", 139, 3], ["S", 145, 9, 2], ["Cr", 145, 8, 2], ["?", 143, 8], ["Cr", 141, 9, 6], ["T", 147, 1], ["MP", 139, 8, 2, "y", 1.2, 1.14], ["Cr", 17, 8, 4], ["MP", 17, 10, 2, "x", 1, 1.1], ["Cr", 34, 8, 4], ["MP", 34, 10, 2, "x", 1, 1.2], ["Cr", 55, 8, 4], ["MP", 55, 10, 2, "x", 1, 1.3], ["Cr", 72, 8, 4], ["MP", 72, 10, 2, "x", 1, 1.4], ["Cr", 94, 8, 4], ["MP", 94, 10, 2, "x", 1, 1.1], ["Cr", 113, 8, 4], ["MP", 113, 10, 2, "x", 1, 1.2], ["Cr", 131, 8, 4], ["MP", 131, 10, 2, "x", 1, 1.3], ["?", 178, 8], ["Cr", 174, 9, 3]]
    },
    {
      code: 'H-10', name: '试炼·无光', theme: 'void', width: 186, flag: 181, boss: 172,
      ops: [["G", 0, 17], ["G", 22, 34], ["G", 39, 50], ["G", 54, 65], ["G", 70, 84], ["G", 90, 104], ["G", 109, 123], ["G", 128, 142], ["G", 146, 185], ["E", 9], ["B", 3, 8], ["?", 4, 8], ["B", 5, 8], ["Cr", 11, 9, 3], ["X", 23, 4], ["B", 27, 8], ["?", 28, 8], ["B", 29, 8], ["Cr", 30, 9, 3], ["T", 27, 1], ["X", 43, 3], ["?", 44, 8], ["B", 45, 8], ["?", 46, 8], ["Cr", 46, 9, 3], ["X", 60, 4], ["E", 56], ["B", 59, 8], ["?", 60, 8], ["B", 61, 8], ["Cr", 57, 9, 4], ["X", 78, 3], ["E", 76], ["S", 79, 9, 2], ["Cr", 79, 8, 2], ["Cr", 77, 9, 3], ["T", 78, 1], ["X", 98, 3], ["E", 96], ["S", 100, 10, 2], ["Cr", 100, 9, 2], ["?", 96, 8], ["Cr", 96, 9, 5], ["X", 110, 4], ["E", 117], ["S", 114, 9, 2], ["Cr", 114, 8, 2], ["?", 117, 8], ["Cr", 117, 9, 5], ["X", 135, 3], ["?", 136, 8], ["?", 137, 8], ["Cr", 133, 9, 4], ["T", 135, 1], ["E", 148], ["?", 152, 8], ["?", 153, 8], ["Cr", 148, 9, 5], ["Cr", 18, 8, 4], ["MP", 18, 10, 2, "x", 1, 1.1], ["Cr", 35, 8, 4], ["MP", 35, 10, 2, "x", 1, 1.2], ["Cr", 51, 8, 3], ["S", 51, 10, 2], ["Cr", 66, 8, 4], ["MP", 66, 10, 2, "x", 1, 1.4], ["Cr", 85, 8, 4], ["MP", 85, 10, 2, "x", 1, 1.1], ["Cr", 105, 8, 4], ["MP", 105, 10, 2, "x", 1, 1.2], ["Cr", 124, 8, 4], ["MP", 124, 10, 2, "x", 1, 1.3], ["Cr", 143, 8, 3], ["?", 182, 8], ["Cr", 178, 9, 3]]
    },
    {
      code: 'H-11', name: '试炼·霜牙', theme: 'icefang', width: 190, flag: 185, boss: 176,
      ops: [["G", 0, 18], ["G", 24, 37], ["G", 42, 54], ["G", 59, 72], ["G", 77, 88], ["G", 93, 105], ["G", 110, 126], ["G", 130, 145], ["G", 150, 189], ["E", 12], ["S", 14, 10, 2], ["Cr", 14, 9, 2], ["?", 3, 8], ["?", 4, 8], ["Cr", 5, 9, 5], ["X", 27, 3], ["S", 31, 8, 2], ["Cr", 31, 7, 2], ["B", 28, 8], ["?", 29, 8], ["B", 30, 8], ["Cr", 32, 9, 4], ["T", 30, 1], ["X", 45, 4], ["?", 48, 8], ["?", 49, 8], ["Cr", 44, 9, 4], ["X", 60, 3], ["E", 68], ["S", 65, 10, 2], ["Cr", 65, 9, 2], ["Cr", 65, 9, 6], ["X", 79, 4], ["Cr", 79, 9, 5], ["T", 83, 1], ["X", 96, 4], ["B", 99, 8], ["?", 100, 8], ["B", 101, 8], ["Cr", 99, 9, 3], ["X", 114, 3], ["E", 119], ["S", 112, 9, 2], ["Cr", 112, 8, 2], ["B", 116, 8], ["?", 117, 8], ["B", 118, 8], ["Cr", 113, 9, 6], ["MP", 116, 8, 2, "y", 1.2, 1.14], ["X", 139, 2], ["E", 137], ["S", 137, 10, 2], ["Cr", 137, 9, 2], ["?", 138, 8], ["B", 139, 8], ["?", 140, 8], ["Cr", 134, 9, 5], ["T", 138, 1], ["X", 154, 2], ["?", 156, 8], ["Cr", 153, 9, 3], ["Cr", 19, 8, 4], ["MP", 19, 10, 2, "x", 1, 1.1], ["Cr", 38, 8, 4], ["MP", 38, 10, 2, "x", 1, 1.2], ["Cr", 55, 8, 4], ["MP", 55, 10, 2, "x", 1, 1.3], ["Cr", 73, 8, 4], ["MP", 73, 10, 2, "x", 1, 1.4], ["Cr", 89, 8, 4], ["MP", 89, 10, 2, "x", 1, 1.1], ["Cr", 106, 8, 4], ["MP", 106, 10, 2, "x", 1, 1.2], ["Cr", 127, 8, 3], ["S", 127, 10, 2], ["Cr", 146, 8, 4], ["MP", 146, 10, 2, "x", 1, 1.4], ["?", 186, 8], ["Cr", 182, 9, 3]]
    },
    {
      code: 'H-12', name: '终焉·极境', theme: 'finale', width: 194, flag: 189, boss: 180,
      ops: [["G", 0, 18], ["G", 23, 39], ["G", 44, 60], ["G", 64, 78], ["G", 83, 98], ["G", 103, 119], ["G", 124, 138], ["G", 142, 156], ["G", 161, 193], ["E", 8], ["E", 6], ["S", 11, 9, 2], ["Cr", 11, 8, 2], ["?", 8, 8], ["?", 9, 8], ["Cr", 4, 9, 5], ["X", 32, 4], ["E", 30], ["E", 25], ["B", 33, 8], ["?", 34, 8], ["B", 35, 8], ["Cr", 29, 9, 3], ["T", 29, 1], ["X", 50, 2], ["E", 48], ["E", 47], ["S", 47, 9, 2], ["Cr", 47, 8, 2], ["?", 51, 8], ["?", 52, 8], ["Cr", 55, 9, 3], ["MP", 50, 8, 2, "y", 1.2, 1.25], ["E", 73], ["S", 69, 8, 2], ["Cr", 69, 7, 2], ["E", 70, 8], ["?", 72, 8], ["B", 73, 8], ["Cr", 69, 9, 6], ["X", 84, 2], ["E", 92], ["E", 89], ["S", 88, 9, 2], ["Cr", 88, 8, 2], ["B", 91, 8], ["B", 92, 8], ["?", 93, 8], ["Cr", 86, 9, 3], ["T", 85, 1], ["X", 108, 4], ["E", 105], ["S", 109, 8, 2], ["Cr", 109, 7, 2], ["E", 110, 8], ["?", 106, 8], ["B", 107, 8], ["Cr", 105, 9, 4], ["X", 133, 4], ["E", 130], ["S", 134, 8, 2], ["Cr", 134, 7, 2], ["?", 130, 8], ["B", 131, 8], ["?", 132, 8], ["Cr", 126, 9, 3], ["X", 146, 3], ["?", 146, 8], ["B", 147, 8], ["Cr", 146, 9, 6], ["T", 153, 1], ["Cr", 19, 8, 4], ["MP", 19, 10, 2, "x", 1, 1.1], ["Cr", 40, 8, 4], ["MP", 40, 10, 2, "x", 1, 1.2], ["Cr", 61, 8, 3], ["S", 61, 10, 2], ["Cr", 79, 8, 4], ["MP", 79, 10, 2, "x", 1, 1.4], ["Cr", 99, 8, 4], ["MP", 99, 10, 2, "x", 1, 1.1], ["Cr", 120, 8, 4], ["MP", 120, 10, 2, "x", 1, 1.2], ["Cr", 139, 8, 3], ["S", 139, 10, 2], ["Cr", 157, 8, 4], ["MP", 157, 10, 2, "x", 1, 1.4], ["?", 190, 8], ["Cr", 186, 9, 3]]
    },
    {
      code: '∞-1', name: '无尽征途', theme: 'hyperspace', width: 400, flag: 99999, endless: true,
      ops: [['G', 0, 399]]
    }
  ];
  var XIANXIA_LEVEL_INDEX = 10;
  var CASUAL_FIRST_INDEX = 11;
  var CASUAL_LAST_INDEX = 13;
  var NORMAL_PLUS_FIRST_INDEX = 14;
  var NORMAL_PLUS_LAST_INDEX = 23;
  var HARD_FIRST_INDEX = 24;
  var HARD_LAST_INDEX = 35;
  var ENDLESS_INDEX = 36;
  var TOTAL_MAPS = 36;

  /* ================================================================
     Game state
     ================================================================ */
  var level = null;
  var p = null;
  var camX = 0;
  var state = 'title';
  var currentLevel = 0;
  var lives = 3;
  var score = 0;
  var coins = 0;
  var levelTime = 0;
  var particles = [];
  var floats = [];
  var bumps = [];
  var items = [];
  var lastBuffStr = '';
  var flagHintCd = 0;
  var petSfxCd = 0;
  var settingsFrom = null;
  var gameMode = 'normal';
  var levelCoins = 0;
  var timeLeft = 0;
  var coinQuotaHit = false;
  var timeWarnSec = -1;
  var lastModeStr = '';
  var shopFrom = null;
  var authMode = 'login';
  var pendingAvatar = 'red';
  var lbFrom = null;
  var deleteFrom = null;
  var shakeT = 0;
  var shakeMag = 0;
  var hurtFlash = 0;
  var biomeFlash = 0;
  function flashChange() { biomeFlash = 0.5; }
  var jumpBufferT = 0;
  var coyoteT = 0;
  var lastT = performance.now();

  var keys = { left: false, right: false, jump: false };
  var sleepT = 0;
  var sleepBed = null;
  var sleepZTimer = 0;
  var checkpoint = null;
  var curNearBed = null;
  var comboCount = 0;
  var comboT = 0;
  var rescueCd = 0;
  var keys2 = { left: false, right: false, jump: false };
  var p2 = null;
  var lives2 = 3;
  var score2 = 0;
  function heartsStr(n) { return new Array(Math.max(0, n) + 1).join('♥'); }
  var rewardPickCount = 0;
  var giftsOnField = [];
  var giftSpawnT = 2.2;
  var collectionFrom = null;
  var giftReveal = null;
  var giftRevealTimer = null;
  var giftRevealEl = document.getElementById('giftReveal');
  var cultivation = 0;
  var realmIdx = 0;
  var titlePoke = 0;
  var konamiPos = 0;
  var achFrom = null;
  var bossIntro = null;
  var bossHazards = [];
  var comboBest = 0;
  var damageCount = 0;
  var levelRank = '';
  var newBestRank = false;
  var RANK_VAL = { S: 4, A: 3, B: 2, C: 1 };

  var STARS = [];
  (function () {
    for (var i = 0; i < 46; i++) {
      STARS.push({
        x: (i * 173 + 31) % W,
        y: (i * 97 + 23) % 300,
        r: 1 + (i % 2),
        ph: i * 0.7
      });
    }
  })();

  var FLAKES = [];
  for (var fi = 0; fi < 70; fi++) {
    FLAKES.push({
      x: (fi * 137 + 53) % W,
      y: (fi * 71 + 19) % H,
      s: 1.4 + (fi % 3) * 0.8,
      sp: 34 + (fi % 5) * 14,
      ph: fi * 0.9
    });
  }
  var EMBERS = [];
  for (var ei = 0; ei < 34; ei++) {
    EMBERS.push({
      x: (ei * 191 + 41) % W,
      y: (ei * 83 + 29) % H,
      s: 1.2 + (ei % 3) * 0.7,
      sp: 26 + (ei % 4) * 16,
      ph: ei * 1.1
    });
  }

  /* ================================================================
     Sound: WebAudio chiptune SFX + original 8-bit background music
     ================================================================ */
  var audio = {
    ctx: null, master: null, musicGain: null, sfxGain: null,
    muted: false, volume: 0.8, musicVol: 1, sfxVol: 1,
    bgmWanted: null, bgmPat: null, bgmId: null, bgmTheme: null,
    bgmTimer: null, bgmIdx: 0, bgmLoopTime: 0
  };

  var NOTE_IDX = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function noteFreq(name) {
    if (!name) return 0;
    var m = /^([A-G]#?)(\d)$/.exec(name);
    if (!m) return 0;
    var midi = NOTE_IDX[m[1]] + (parseInt(m[2], 10) + 1) * 12;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function ensureAudio() {
    if (!audio.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        audio.ctx = new AC();
        audio.master = audio.ctx.createGain();
        audio.master.gain.value = audio.muted ? 0 : audio.volume;
        audio.master.connect(audio.ctx.destination);
        audio.musicGain = audio.ctx.createGain();
        audio.musicGain.gain.value = 0.55 * audio.musicVol;
        audio.musicGain.connect(audio.master);
        audio.sfxGain = audio.ctx.createGain();
        audio.sfxGain.gain.value = 0.6 * audio.sfxVol;
        audio.sfxGain.connect(audio.master);
      } catch (e) { audio.ctx = null; }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') {
      try { audio.ctx.resume(); } catch (e) {}
    }
    if (audio.ctx && audio.bgmWanted && state === 'playing' && !audio.bgmTimer) {
      startBgm(audio.bgmWanted);
    }
  }

  function scheduleNote(freq, t, dur, type, vol, dest, slideTo) {
    var c = audio.ctx;
    if (!c) return;
    try {
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
      o.connect(g);
      g.connect(dest || audio.sfxGain);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (e) {}
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!audio.ctx) return;
    scheduleNote(freq, audio.ctx.currentTime + (delay || 0), dur, type, vol || 0.1, audio.sfxGain, slideTo);
  }

  /* --- Sound effects --- */
  function sfx(name) {
    if (!audio.ctx) return;
    if (name === 'jump') {
      tone(392, 0.17, 'square', 0.14, 0, 880);
    } else if (name === 'djump') {
      tone(520, 0.16, 'square', 0.13, 0, 1320);
      tone(1040, 0.09, 'triangle', 0.1, 0.06, 1560);
    } else if (name === 'coin') {
      tone(988, 0.075, 'square', 0.13);
      tone(1319, 0.22, 'square', 0.13, 0.075);
    } else if (name === 'stomp') {
      tone(392, 0.1, 'square', 0.16, 0, 130);
      tone(196, 0.15, 'triangle', 0.16, 0.02, 90);
    } else if (name === 'bump') {
      tone(130, 0.1, 'square', 0.16, 0, 85);
    } else if (name === 'hurt') {
      tone(700, 0.42, 'sawtooth', 0.14, 0, 110);
      tone(260, 0.3, 'square', 0.1, 0.08, 70);
    } else if (name === 'pause') {
      tone(660, 0.08, 'square', 0.1);
      tone(440, 0.11, 'square', 0.1, 0.07);
    } else if (name === 'resume') {
      tone(440, 0.08, 'square', 0.1);
      tone(660, 0.11, 'square', 0.1, 0.07);
    } else if (name === 'trap') {
      tone(196, 0.2, 'sawtooth', 0.14, 0, 110);
      tone(147, 0.26, 'square', 0.1, 0.06, 82);
    } else if (name === 'broke') {
      tone(988, 0.09, 'square', 0.11, 0, 660);
      tone(659, 0.16, 'square', 0.11, 0.09, 330);
    } else if (name === 'buy') {
      tone(1319, 0.09, 'square', 0.12);
      tone(1568, 0.09, 'square', 0.12, 0.07);
      tone(2093, 0.2, 'triangle', 0.13, 0.14);
    } else if (name === 'reward') {
      [659, 880, 1319].forEach(function (f, i) { tone(f, 0.11, 'square', 0.12, i * 0.07); });
    } else if (name === 'shield') {
      tone(520, 0.12, 'triangle', 0.13);
      tone(780, 0.2, 'triangle', 0.12, 0.09);
    } else if (name === 'shieldbreak') {
      tone(900, 0.14, 'square', 0.14, 0, 280);
      tone(220, 0.2, 'triangle', 0.13, 0.06);
    } else if (name === 'life') {
      tone(784, 0.1, 'square', 0.12);
      tone(1047, 0.11, 'square', 0.12, 0.09);
      tone(1568, 0.22, 'square', 0.11, 0.2);
    } else if (name === 'spring') {
      tone(300, 0.1, 'square', 0.14, 0, 760);
      tone(560, 0.16, 'triangle', 0.13, 0.05, 1100);
    } else if (name === 'starcoin') {
      [988, 1319, 1568, 2093].forEach(function (f, i) { tone(f, 0.12, 'square', 0.12, i * 0.06); });
    } else if (name === 'chest') {
      [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone(f, 0.1, 'triangle', 0.12, i * 0.05); });
    } else if (name === 'break') {
      tone(180, 0.12, 'square', 0.16, 0, 60);
      tone(110, 0.16, 'sawtooth', 0.1, 0.02, 50);
    } else if (name === 'bosscast') {
      tone(196, 0.1, 'sawtooth', 0.11);
      tone(262, 0.14, 'square', 0.1, 0.08);
    } else if (name === 'bossHit') {
      tone(260, 0.14, 'square', 0.16, 0, 90);
      tone(520, 0.08, 'triangle', 0.12);
    } else if (name === 'bossDown') {
      [660, 440, 330, 220].forEach(function (f, i) { tone(f, 0.2, 'sawtooth', 0.14, i * 0.13, f * 0.5); });
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.2, 'square', 0.12, 0.6 + i * 0.1); });
    } else if (name === 'bossroar') {
      tone(140, 0.4, 'sawtooth', 0.15, 0, 70);
      tone(90, 0.5, 'square', 0.12, 0.1, 50);
    } else if (name === 'mode') {
      tone(523, 0.09, 'square', 0.11);
      tone(784, 0.13, 'square', 0.11, 0.08);
    } else if (name === 'quota') {
      [784, 988, 1319, 1568].forEach(function (f, i) { tone(f, 0.12, 'square', 0.12, i * 0.07); });
    } else if (name === 'tick') {
      tone(880, 0.05, 'square', 0.1);
    } else if (name === 'timeup') {
      [660, 660, 440, 330].forEach(function (f, i) { tone(f, 0.16, 'sawtooth', 0.13, i * 0.15, f * 0.6); });
    } else if (name === 'fail') {
      [440, 392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.24, 'triangle', 0.14, i * 0.14); });
    } else if (name === 'levelup') {
      tone(523, 0.1, 'square', 0.11);
      tone(659, 0.1, 'square', 0.11, 0.09);
      tone(784, 0.1, 'square', 0.11, 0.18);
      tone(1047, 0.22, 'triangle', 0.13, 0.27);
    } else if (name === 'combo') {
      tone(988, 0.07, 'square', 0.12);
      tone(1319, 0.12, 'square', 0.13, 0.06);
    } else if (name === 'sleep') {
      tone(659, 0.22, 'triangle', 0.12);
      tone(523, 0.24, 'triangle', 0.11, 0.2);
      tone(392, 0.34, 'triangle', 0.11, 0.42);
    } else if (name === 'checkpoint') {
      tone(784, 0.1, 'square', 0.11);
      tone(1047, 0.1, 'square', 0.11, 0.08);
      tone(1319, 0.2, 'triangle', 0.12, 0.16);
    } else if (name === 'clear') {
      [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [1319, 0.42], [1047, 0.54], [1319, 0.64], [1568, 0.78]].forEach(function (s) {
        tone(s[0], 0.16, 'square', 0.13, s[1]);
      });
      [523, 659].forEach(function (f) { tone(f, 0.5, 'triangle', 0.12, 0.5); });
    } else if (name === 'win') {
      [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [1319, 0.5], [1568, 0.64], [1319, 0.8], [1568, 0.92], [2093, 1.06]].forEach(function (s) {
        tone(s[0], 0.2, 'square', 0.13, s[1]);
      });
      [523, 659, 784].forEach(function (f) { tone(f, 0.9, 'triangle', 0.11, 1.1); });
    } else if (name === 'start') {
      [392, 523, 659, 784].forEach(function (f, i) { tone(f, 0.12, 'square', 0.11, i * 0.07); });
    } else if (name === 'over') {
      [392, 349, 311, 262, 196].forEach(function (f, i) { tone(f, 0.24, 'triangle', 0.15, i * 0.17); });
    }
  }

  /* --- Original 8-bit background loops (one mood per theme) --- */
  var castleBass = [];
  ['A2', 'A2', 'E2', 'A2', 'A2', 'A2', 'E2', 'A2'].forEach(function (r) {
    for (var k = 0; k < 4; k++) castleBass.push([r, 1]);
  });

  var BGMS = {
    overworld: {
      step: 0.185, melWave: 'square', bassWave: 'triangle', melVol: 0.15, bassVol: 0.30,
      mel: [
        ['C5', 1], ['E5', 1], ['G5', 1], ['E5', 1],
        ['C5', 1], ['E5', 1], ['A5', 2],
        ['G5', 1], ['E5', 1], ['C5', 1], ['D5', 1],
        ['E5', 2], [null, 2],
        ['F5', 1], ['A5', 1], ['C6', 1], ['A5', 1],
        ['F5', 1], ['A5', 1], ['G5', 2],
        ['E5', 1], ['D5', 1], ['C5', 1], ['D5', 1],
        ['C5', 2], [null, 2]
      ],
      bass: [
        ['C3', 2], ['G3', 2], ['A2', 2], ['E3', 2],
        ['C3', 2], ['G3', 2], ['G2', 2], ['D3', 2],
        ['F2', 2], ['C3', 2], ['F2', 2], ['C3', 2],
        ['G2', 2], ['D3', 2], ['C3', 2], ['G3', 2]
      ]
    },
    cave: {
      step: 0.26, melWave: 'triangle', bassWave: 'sine', melVol: 0.2, bassVol: 0.34,
      mel: [
        ['A4', 2], ['C5', 2],
        ['E5', 2], [null, 2],
        ['D5', 2], ['C5', 2],
        ['B4', 2], [null, 2],
        ['A4', 2], ['C5', 2],
        ['F5', 2], [null, 2],
        ['E5', 2], ['D5', 2],
        ['A4', 2], [null, 2]
      ],
      bass: [
        ['A2', 2], ['E3', 2], ['A2', 2], ['E3', 2],
        ['D3', 2], ['A3', 2], ['D3', 2], ['A3', 2],
        ['F2', 2], ['C3', 2], ['F2', 2], ['C3', 2],
        ['E2', 2], ['B2', 2], ['A2', 2], ['E3', 2]
      ]
    },
    snow: {
      step: 0.235, melWave: 'triangle', bassWave: 'sine', melVol: 0.22, bassVol: 0.3,
      mel: [
        ['E5', 1.5], ['G5', 0.5], ['C6', 2],
        ['B5', 1], ['A5', 1], ['G5', 2],
        ['E5', 1.5], ['G5', 0.5], ['C6', 1], ['D6', 1],
        ['C6', 2], [null, 2],
        ['A5', 1.5], ['G5', 0.5], ['E5', 2],
        ['F5', 1], ['A5', 1], ['G5', 2],
        ['E5', 1], ['D5', 1], ['C5', 1], ['D5', 1],
        ['E5', 2], [null, 2]
      ],
      bass: [
        ['C3', 2], ['G3', 2], ['G2', 2], ['D3', 2],
        ['C3', 2], ['G3', 2], ['C3', 2], ['G3', 2],
        ['A2', 2], ['E3', 2], ['F2', 2], ['C3', 2],
        ['G2', 2], ['D3', 2], ['C3', 2], ['G3', 2]
      ]
    },
    castle: {
      step: 0.15, melWave: 'square', bassWave: 'triangle', melVol: 0.13, bassVol: 0.28,
      mel: [
        ['A4', 0.5], ['A4', 0.5], ['C5', 0.5], ['A4', 0.5], ['E5', 1], ['D5', 1],
        ['C5', 0.5], ['C5', 0.5], ['D#5', 0.5], ['C5', 0.5], ['A4', 1], ['C5', 1],
        ['B4', 0.5], ['B4', 0.5], ['D5', 0.5], ['B4', 0.5], ['F5', 1], ['E5', 1],
        ['C5', 0.5], ['D5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 2],
        ['A4', 0.5], ['A4', 0.5], ['C5', 0.5], ['A4', 0.5], ['E5', 1], ['D5', 1],
        ['C5', 0.5], ['C5', 0.5], ['D#5', 0.5], ['C5', 0.5], ['A4', 1], ['C5', 1],
        ['F5', 0.5], ['F5', 0.5], ['E5', 0.5], ['F5', 0.5], ['G5', 1], ['D5', 1],
        ['E5', 1], ['D5', 1], ['C5', 0.5], ['B4', 0.5], ['A4', 1]
      ],
      bass: castleBass
    }
  };
  var THEME_BGM = { grass: 'overworld', sunset: 'overworld', sky: 'overworld', cave: 'cave', snow: 'snow', castle: 'castle', night: 'castle', rainbow: 'overworld',
    emerald: 'overworld', amethyst: 'cave', duststorm: 'overworld', duskcloud: 'snow', glacier: 'snow', inferno: 'castle', midnight: 'castle', candy: 'overworld', twilight: 'snow', throne: 'castle',
    gale: 'overworld', blaze: 'castle', frostbite: 'snow', abyss: 'cave', scorch: 'overworld', stratosphere: 'snow', neon: 'overworld', hellfire: 'castle', eternight: 'castle', void: 'cave', icefang: 'snow', finale: 'castle', hyperspace: 'overworld' };

  function compileBgm(id, theme) {
    var def = BGMS[id];
    var events = [];
    var b = 0;
    def.mel.forEach(function (n) {
      if (n[0]) events.push({ beat: b, name: n[0], dur: n[1], voice: 'mel' });
      b += n[1];
    });
    var total = b;
    var bb = 0;
    def.bass.forEach(function (n) {
      if (n[0]) events.push({ beat: bb, name: n[0], dur: n[1], voice: 'bass' });
      bb += n[1];
    });
    total = Math.max(total, bb);
    events.sort(function (x, y) { return x.beat - y.beat; });
    var stepMul = 1;
    if (theme === 'sky') stepMul = 0.88;
    else if (theme === 'sunset') stepMul = 1.06;
    return { events: events, loopBeats: total, step: def.step * stepMul, def: def };
  }

  function bgmTick() {
    var c = audio.ctx;
    var pat = audio.bgmPat;
    if (!c || !pat) return;
    var now = c.currentTime;
    var horizon = now + 0.14;
    var guard = 0;
    while (guard++ < 64) {
      var ev = pat.events[audio.bgmIdx];
      if (!ev) break;
      var t = audio.bgmLoopTime + ev.beat * pat.step;
      if (t > horizon) break;
      var def = pat.def;
      var freq = noteFreq(ev.name);
      if (freq) {
        if (ev.voice === 'mel') {
          scheduleNote(freq, t, Math.max(0.07, ev.dur * pat.step * 0.86), def.melWave, def.melVol, audio.musicGain);
        } else {
          scheduleNote(freq, t, Math.max(0.09, ev.dur * pat.step * 0.82), def.bassWave, def.bassVol, audio.musicGain);
        }
      }
      audio.bgmIdx++;
      if (audio.bgmIdx >= pat.events.length) {
        audio.bgmIdx = 0;
        audio.bgmLoopTime += pat.loopBeats * pat.step;
      }
    }
  }

  function startBgm(theme) {
    audio.bgmWanted = theme;
    if (!audio.ctx) return;
    var id = THEME_BGM[theme] || 'overworld';
    if (audio.bgmTimer && audio.bgmId === id && audio.bgmTheme === theme) return;
    if (audio.bgmTimer) { clearInterval(audio.bgmTimer); audio.bgmTimer = null; }
    audio.bgmId = id;
    audio.bgmTheme = theme;
    audio.bgmPat = compileBgm(id, theme);
    audio.bgmIdx = 0;
    audio.bgmLoopTime = audio.ctx.currentTime + 0.1;
    audio.bgmTimer = setInterval(bgmTick, 40);
  }

  function stopBgm() {
    if (audio.bgmTimer) { clearInterval(audio.bgmTimer); audio.bgmTimer = null; }
    audio.bgmPat = null;
    audio.bgmId = null;
    audio.bgmTheme = null;
    audio.bgmWanted = null;
  }

  function pauseBgm() {
    if (audio.bgmTimer) { clearInterval(audio.bgmTimer); audio.bgmTimer = null; }
  }

  function resumeBgm() {
    if (!audio.ctx || !audio.bgmWanted) return;
    if (audio.bgmTimer) return;
    audio.bgmId = null;
    startBgm(audio.bgmWanted);
  }

  function applyGain() {
    if (audio.master && audio.ctx) {
      audio.master.gain.value = audio.muted ? 0 : audio.volume;
    }
    if (audio.musicGain && audio.ctx) audio.musicGain.gain.value = 0.55 * audio.musicVol;
    if (audio.sfxGain && audio.ctx) audio.sfxGain.gain.value = 0.6 * audio.sfxVol;
  }
  function syncSoundUi() {
    var btn = document.getElementById('muteBtn');
    if (btn) {
      btn.classList.toggle('off', audio.muted);
      btn.textContent = audio.muted ? '静音' : '音效';
      btn.setAttribute('aria-pressed', audio.muted ? 'false' : 'true');
    }
    var slider = document.getElementById('volSlider');
    if (slider) {
      var pct = Math.round(audio.volume * 100);
      slider.value = pct;
      slider.style.setProperty('--vol', pct + '%');
    }
  }
  function setMuted(m) {
    audio.muted = !!m;
    applyGain();
    syncSoundUi();
  }
  function setVolume(v) {
    if (isNaN(v)) return;
    v = Math.max(0, Math.min(1, v));
    audio.volume = v;
    applyGain();
    syncSoundUi();
  }
  function toggleMute() {
    ensureAudio();
    setMuted(!audio.muted);
  }

  /* --- persistent settings --- */
  var SETTINGS_KEY = 'mario_adventure_settings_k1';
  var settings = {
    shake: true, trail: 'none', hard: false, mode: 'normal', assist: true, title: 'none',
    perks: { jump: true, shield: true, magnet: true, lucky: true },
    custom: { useCoins: false, coinTarget: 800, useTime: false, timeLimit: 60, lives: 3 }
  };
  function loadSettings() {
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d) {
          if (typeof d.volume === 'number') audio.volume = Math.max(0, Math.min(1, d.volume));
          if (typeof d.musicVol === 'number') audio.musicVol = Math.max(0, Math.min(1, d.musicVol));
          if (typeof d.sfxVol === 'number') audio.sfxVol = Math.max(0, Math.min(1, d.sfxVol));
          if (typeof d.muted === 'boolean') audio.muted = d.muted;
          if (typeof d.shake === 'boolean') settings.shake = d.shake;
          if (typeof d.assist === 'boolean') settings.assist = d.assist;
          if (typeof d.title === 'string') settings.title = d.title;
          if (d.perks && typeof d.perks === 'object') {
            if (typeof d.perks.jump === 'boolean') settings.perks.jump = d.perks.jump;
            if (typeof d.perks.shield === 'boolean') settings.perks.shield = d.perks.shield;
            if (typeof d.perks.magnet === 'boolean') settings.perks.magnet = d.perks.magnet;
            if (typeof d.perks.lucky === 'boolean') settings.perks.lucky = d.perks.lucky;
          }
          if (typeof d.trail === 'string') settings.trail = d.trail;
          if (typeof d.hard === 'boolean') settings.hard = d.hard;
          if (typeof d.mode === 'string') settings.mode = d.mode;
          if (d.custom && typeof d.custom === 'object') {
            if (typeof d.custom.useCoins === 'boolean') settings.custom.useCoins = d.custom.useCoins;
            if (typeof d.custom.coinTarget === 'number') settings.custom.coinTarget = Math.max(300, Math.min(2400, d.custom.coinTarget));
            if (typeof d.custom.useTime === 'boolean') settings.custom.useTime = d.custom.useTime;
            if (typeof d.custom.timeLimit === 'number') settings.custom.timeLimit = Math.max(20, Math.min(180, d.custom.timeLimit));
            if (typeof d.custom.lives === 'number') settings.custom.lives = Math.max(1, Math.min(5, d.custom.lives));
          }
        }
      }
    } catch (e) {}
  }
  function persistSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        volume: audio.volume, musicVol: audio.musicVol, sfxVol: audio.sfxVol,
        muted: audio.muted, shake: settings.shake, trail: settings.trail, hard: settings.hard, assist: settings.assist,
        title: settings.title, perks: settings.perks,
        mode: settings.mode, custom: settings.custom
      }));
    } catch (e) {}
  }

  /* ================================================================
     Level building
     ================================================================ */
  /* Online co-op: both clients must build the exact same level layout,
     so Math.random is seeded deterministically while building. */
  function buildLevel(def) {
    var _origRandom = Math.random;
    if (onlineOn() && online && online.playing) {
      var seed = (20261 + (online.levelIdx | 0) * 7919) | 0;
      Math.random = function () {
        seed = (seed + 0x6D2B79F5) | 0;
        var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    try {
      return buildLevelRaw(def);
    } finally {
      Math.random = _origRandom;
    }
  }

  function buildLevelRaw(def) {
    var grid = [];
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      for (var c = 0; c < def.width; c++) row.push(' ');
      grid.push(row);
    }
    var enemies = [];
    var plats = [];
    def.ops.forEach(function (op) {
      var t = op[0];
      var c, r;
      if (t === 'G') {
        for (c = op[1]; c <= op[2]; c++) { grid[12][c] = '#'; grid[13][c] = '#'; }
      } else if (t === 'S') {
        for (c = op[1]; c < op[1] + op[3]; c++) { if (c >= 0 && c < def.width) grid[op[2]][c] = 'S'; }
      } else if (t === 'B' || t === '?' || t === 'U') {
        grid[op[2]][op[1]] = t;
      } else if (t === 'P') {
        for (r = 12 - op[2]; r <= 11; r++) {
          for (c = op[1]; c <= op[1] + 1; c++) { if (r >= 0 && c < def.width) grid[r][c] = 'P'; }
        }
      } else if (t === 'C') {
        if (grid[op[2]][op[1]] === ' ') grid[op[2]][op[1]] = 'C';
      } else if (t === 'Cr') {
        for (c = op[1]; c < op[1] + op[3]; c++) {
          if (c >= 0 && c < def.width && grid[op[2]][c] === ' ') grid[op[2]][c] = 'C';
        }
      } else if (t === 'X') {
        for (c = op[1]; c < op[1] + op[2]; c++) { if (c >= 0 && c < def.width) grid[11][c] = 'X'; }
      } else if (t === 'T') {
        for (c = op[1]; c < op[1] + op[2]; c++) { if (c >= 0 && c < def.width) grid[11][c] = 'T'; }
      } else if (t === 'MP') {
        plats.push({
          x0: op[1] * TS, y0: op[2] * TS, w: op[3] * TS, h: 16,
          axis: op[4], range: op[5] * TS, spd: op[6], ph: op[1] * 0.7,
          x: op[1] * TS, y: op[2] * TS, dx: 0, dy: 0
        });
      } else if (t === 'E') {
        var sr = op[2] || 12;
        enemies.push({
          x: op[1] * TS + 4,
          y: sr * TS - 32,
          w: 32, h: 32,
          dir: -1, vy: 0, dead: false, deadT: 0
        });
      }
    });
    /* every 4th '?' or brick becomes a colourful reward block 'M' */
    var rewardIdx = 0;
    for (var rr = 0; rr < ROWS; rr++) {
      for (var cc = 0; cc < def.width; cc++) {
        var tt = grid[rr][cc];
        if (tt === '?' || tt === 'B') {
          if (rewardIdx % 4 === 3) grid[rr][cc] = 'M';
          rewardIdx++;
        }
      }
    }
    /* 3 big semi-hidden star coins per level, converted from well-spaced coins */
    var starList = [];
    var starTargets = [0.2, 0.52, 0.84];
    for (var si = 0; si < starTargets.length; si++) {
      var wantC = Math.round(def.width * starTargets[si]);
      var bc = -1, br = -1, bd = 1e9;
      for (var sr = 0; sr < 12; sr++) {
        for (var sc = 0; sc < def.width; sc++) {
          if (grid[sr][sc] !== 'C') continue;
          var dd = Math.abs(sc - wantC);
          if (dd < bd) { bd = dd; br = sr; bc = sc; }
        }
      }
      if (bc !== -1) {
        grid[br][bc] = 'K';
        starList.push({ c: bc, r: br });
      }
    }
    /* boss(es) guarding the flag */
    var boss = null;
    var bossQueue = [];
    function makeBossNode(col, minC, maxC, spec, order, total) {
      return {
        x: col * TS, y: 12 * TS - 56, w: 56, h: 56,
        vx: 0, vy: 0, dir: -1, hp: spec.hp, maxHp: spec.hp,
        name: spec.name, palKey: spec.pal, scale: spec.scale, reward: spec.reward || 2000,
        final: !!spec.final, speedMul: spec.speedMul || 1,
        skills: spec.skills || ['charge'],
        skillCd: 2.6, stunT: 0, dashT: 0, dashDir: 0, lastSkill: '', slamPending: false,
        active: false, dead: false, deadT: 0, hurtT: 0,
        hopT: 0.9, onGround: false,
        xMin: (minC != null ? minC : col - 2.5) * TS,
        xMax: (maxC != null ? maxC : def.flag + 2) * TS - 56,
        order: order, total: total
      };
    }
    if (def.bosses && def.bosses.length) {
      for (var bqi = 0; bqi < def.bosses.length; bqi++) {
        var bnode = def.bosses[bqi];
        var bspec = BOSS_SPECS[bnode.code] || { name: '蘑菇王', hp: 3, pal: 'king', scale: 3.4, reward: 2000 };
        bossQueue.push(makeBossNode(bnode.col, bnode.min, bnode.max, bspec, bqi + 1, def.bosses.length));
      }
      boss = bossQueue[0] || null;
    } else if (def.boss) {
      var spec = BOSS_SPECS[def.code] || { name: '蘑菇王', hp: 3, pal: 'king', scale: 3.4, reward: 2000 };
      bossQueue.push(makeBossNode(def.boss, def.bossMin, def.bossMax, spec, 1, 1));
      boss = bossQueue[0];
    }
    /* normal-mode difficulty boost: extra goombas & spike strips, tougher bosses (+1 hp) */
    var bstIdx = LEVELS.indexOf(def);
    var boostN = gameMode === 'normal' && bstIdx > 0 && levelFamily(bstIdx) === 'normal';
    if (boostN) {
      for (var bqj = 0; bqj < bossQueue.length; bqj++) {
        bossQueue[bqj].hp += 1;
        bossQueue[bqj].maxHp += 1;
      }
      var bossAreas0 = def.bosses || (def.boss ? [{ col: def.boss }] : []);
      var extraNeed = 3 + Math.floor(def.width / 60);
      var extraAdded = 0, guardN = 0;
      while (extraAdded < extraNeed && guardN < 400) {
        guardN++;
        var bc3 = 10 + Math.floor(Math.random() * Math.max(1, def.width - 26));
        if (bc3 > def.flag - 10) continue;
        if (grid[11][bc3] !== ' ' || grid[12][bc3] !== '#') continue;
        var hc3 = grid[10][bc3];
        if (hc3 === 'S' || hc3 === 'P' || hc3 === 'B' || hc3 === '?' || hc3 === 'M' || hc3 === 'U') continue;
        var nearE3 = false;
        for (var ee3 = 0; ee3 < enemies.length; ee3++) if (Math.abs(enemies[ee3].x - bc3 * TS) < 130) { nearE3 = true; break; }
        if (nearE3) continue;
        var nearB3 = false;
        for (var bb3 = 0; bb3 < bossAreas0.length; bb3++) if (Math.abs(bc3 - bossAreas0[bb3].col) < 8) { nearB3 = true; break; }
        if (nearB3) continue;
        enemies.push({ x: bc3 * TS + 4, y: 12 * TS - 32, w: 32, h: 32, dir: -1, vy: 0, dead: false, deadT: 0 });
        extraAdded++;
      }
      var spikeNeed = 1 + Math.floor(def.width / 110);
      var spikeAdded = 0; guardN = 0;
      while (spikeAdded < spikeNeed && guardN < 300) {
        guardN++;
        var sc3 = 12 + Math.floor(Math.random() * Math.max(1, def.width - 30));
        if (sc3 > def.flag - 11) continue;
        if (grid[11][sc3] !== ' ' || grid[12][sc3] !== '#') continue;
        if (grid[11][sc3 + 1] !== ' ' || grid[12][sc3 + 1] !== '#') continue;
        if (grid[10][sc3] !== ' ' || grid[10][sc3 + 1] !== ' ') continue;
        var okS3 = true;
        for (var ee4 = 0; ee4 < enemies.length; ee4++) if (Math.abs(enemies[ee4].x - sc3 * TS) < 100) { okS3 = false; break; }
        if (!okS3) continue;
        for (var bb4 = 0; bb4 < bossAreas0.length; bb4++) if (Math.abs(sc3 - bossAreas0[bb4].col) < 9) { okS3 = false; break; }
        if (!okS3) continue;
        grid[11][sc3] = 'X';
        grid[11][sc3 + 1] = 'X';
        spikeAdded++;
      }
    }
    /* random beds on flat empty ground: sleep there to set your respawn checkpoint */
    var beds = [];
    var isFirstLevel = def.code === '1-1';
    var wantBeds = isFirstLevel ? 4 : 2 + (def.width > 115 ? 1 : 0);
    if (def.endless) wantBeds = 32;
    var lastBedCol = -99;
    var tries = 0;
    while (beds.length < wantBeds && tries < (def.endless ? 1500 : 120)) {
      tries++;
      var bcol = 6 + Math.floor(Math.random() * Math.max(1, def.width - 16));
      if (bcol > def.flag - 7) continue;
      if (bcol - lastBedCol < (isFirstLevel ? 10 : 14)) continue;
      if (bcol < 0 || bcol + 1 >= def.width) continue;
      if (grid[11][bcol] !== ' ' || grid[11][bcol + 1] !== ' ') continue;
      if (grid[12][bcol] !== '#' || grid[12][bcol + 1] !== '#') continue;
      var clash = false;
      for (var bi = 0; bi < enemies.length; bi++) {
        if (Math.abs(enemies[bi].x - bcol * TS) < 100) { clash = true; break; }
      }
      if (clash) continue;
      var bossAreas = def.bosses || (def.boss ? [{ col: def.boss }] : []);
      var badBed = false;
      for (var bai = 0; bai < bossAreas.length; bai++) {
        if (Math.abs(bcol - bossAreas[bai].col) < 6) { badBed = true; break; }
      }
      if (badBed) continue;
      beds.push({ x: bcol * TS, y: 12 * TS - 22, w: 72, h: 22, c: bcol, active: false, used: false, uses: 0 });
      lastBedCol = bcol;
    }
    beds.sort(function (a, b2) { return a.x - b2.x; });
    if (isFirstLevel) {
      /* novice assist: guaranteed extra red bounce mushrooms near start & mid-way */
      var extraSpots = [9, Math.floor(def.width * 0.55)];
      for (var esi = 0; esi < extraSpots.length; esi++) {
        for (var dcol = 0; dcol < 7; dcol++) {
          var tc = extraSpots[esi] + dcol;
          if (tc <= 3 || tc >= def.flag - 5) break;
          if (grid[11][tc] !== ' ' || grid[12][tc] !== '#') continue;
          var nearBed = false;
          for (var bci = 0; bci < beds.length; bci++) {
            if (Math.abs(beds[bci].c - tc) <= 1) { nearBed = true; break; }
          }
          if (nearBed) continue;
          grid[11][tc] = 'T';
          break;
        }
      }
    }
    return {
      grid: grid,
      enemies: enemies,
      plats: plats,
      starList: starList,
      boss: boss,
      bossQueue: bossQueue,
      bossIdx: 0,
      beds: beds,
      brickDmg: {},
      width: def.width,
      flagCol: def.flag,
      theme: def.theme
    };
  }

  function tileAt(c, r) {
    if (c < 0 || c >= level.width) return '#';
    if (r < 0 || r >= ROWS) return ' ';
    return level.grid[r][c];
  }
  function isSolid(c, r) {
    if (c < 0 || c >= level.width) return true;
    if (r < 0 || r >= ROWS) return false;
    return !!SOLID[level.grid[r][c]];
  }
  function enemyBlocked(c, r) {
    if (isSolid(c, r)) return true;
    if (r < 0 || r >= ROWS || c < 0 || c >= level.width) return false;
    return level.grid[r][c] === 'X';
  }

  function loadLevel(idx) {
    level = buildLevel(LEVELS[idx]);
    p = {
      x: 2 * TS, y: 12 * TS - 34, w: 26, h: 34,
      vx: 0, vy: 0, onGround: false, facing: 1, walkT: 0, invuln: 0,
      airJumps: curChar().airJumps + (perkActive('perk_jump') ? 1 : 0), flipT: 0, riding: null,
      buffs: { star: 0, bolt: 0, magnet: 0, shield: false, slow: 0, x2: 0, giant: 0, blind: 0, invert: 0, slip: 0, heavy: 0 }
    };
    if (perkActive('perk_shield')) p.buffs.shield = true;
    camX = 0;
    particles = [];
    floats = [];
    bumps = [];
    items = [];
    lastBuffStr = null;
    levelTime = 0;
    jumpBufferT = 0;
    coyoteT = 0;
    shakeT = 0;
    hurtFlash = 0;
    flagHintCd = 0;
    petSfxCd = 0;
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    keys2.left = false;
    keys2.right = false;
    keys2.jump = false;
    if (duoOn()) {
      p2 = {
        x: 2 * TS + 48, y: 12 * TS - 34, w: 26, h: 34,
        vx: 0, vy: 0, onGround: false, facing: 1, walkT: 0, invuln: 0,
        airJumps: 1 + (perkActive('perk_jump') ? 1 : 0), coyote: 0, prevJump: false, flipT: 0
      };
    } else {
      p2 = null;
    }
    checkpoint = null;
    bossIntro = null;
    bossHazards = [];
    sleepT = 0;
    sleepBed = null;
    sleepZTimer = 0;
    curNearBed = null;
    comboCount = 0;
    comboT = 0;
    comboBest = 0;
    damageCount = 0;
    rewardPickCount = 0;
    giftsOnField = [];
    giftSpawnT = 2.2;
    giftReveal = null;
    if (giftRevealTimer) { clearTimeout(giftRevealTimer); giftRevealTimer = null; }
    if (giftRevealEl) giftRevealEl.classList.remove('show');
    cultivation = 0;
    realmIdx = 0;
    levelRank = '';
    newBestRank = false;
    if (hudComboEl) hudComboEl.style.display = 'none';
    syncSleepButton();
    resetModeState();
    updateHUD();
    updateBuffHud();
  }

  function resetModeState() {
    levelCoins = 0;
    coinQuotaHit = false;
    timeWarnSec = -1;
    timeLeft = modeUsesTime() ? modeTimeLimit() : 0;
    lastModeStr = '';
    if (endlessOn()) endlessRun = { wave: 1, dist: Math.max(0, Math.floor(((p ? p.x : 64) + 13) / TS)), bannerT: 0, bannerWave: 1 };
    updateModeHud();
  }

  function updateModeHud() {
    if (!hudMode) return;
    var txt = '';
    var cls = 'hud-mode';
    if (gameMode === 'coins') {
      var tgt = modeCoinTarget();
      txt = '金币 ' + levelCoins + ' / >' + tgt;
      if (levelCoins > tgt) cls += ' good';
    } else if (gameMode === 'time') {
      txt = '限时 ' + Math.max(0, timeLeft).toFixed(1) + 's';
      if (timeLeft <= 10) cls += ' danger';
    } else if (gameMode === 'casual') {
      txt = '休闲模式 · 礼品收藏 ' + totalGiftCount() + ' 件';
    } else if (gameMode === 'xianxia') {
      txt = '修仙 · ' + REALM_NAMES[realmIdx] + ' 灵气 ' + Math.floor(cultivation) + (realmIdx + 1 < REALM_NAMES.length ? ' / ' + REALM_REQ[realmIdx + 1] : ' · 已化神') + ' · 仙法:' + REALM_SKILLS[realmIdx];
    } else if (gameMode === 'duo') {
      txt = '双人模式 · P2: A D / W';
    } else if (gameMode === 'hard') {
      txt = '难关挑战 · ' + LEVELS[currentLevel].code + ' ' + LEVELS[currentLevel].name;
    } else if (gameMode === 'endless') {
      var eBio = ENDLESS_BIOMES[(Math.max(1, endlessRun.wave) - 1) % ENDLESS_BIOMES.length];
      txt = '无尽 · ' + eBio.name + ' · 波次 ' + endlessRun.wave + ' · ' + endlessRun.dist + 'm';
    } else if (gameMode === 'custom') {
      var parts = [];
      if (settings.custom.useCoins) parts.push('金币>' + settings.custom.coinTarget);
      if (settings.custom.useTime) parts.push('限时' + settings.custom.timeLimit + 's');
      parts.push('命' + settings.custom.lives);
      txt = '自定义 · ' + parts.join(' · ');
      if (settings.custom.useCoins && levelCoins > settings.custom.coinTarget) cls += ' good';
      if (settings.custom.useTime && timeLeft <= 10) cls += ' danger';
    }
    var key = txt + '|' + cls;
    if (key === lastModeStr) return;
    lastModeStr = key;
    hudMode.textContent = txt;
    hudMode.className = cls;
    hudMode.style.display = txt ? '' : 'none';
  }

  function updateHUD() {
    hudLevel.textContent = LEVELS[currentLevel].code + ' ' + LEVELS[currentLevel].name;
    hudCoins.textContent = coins;
    if (duoOn()) {
      if (hudScoreWrap) hudScoreWrap.style.display = 'none';
      if (hudLives) hudLives.style.display = 'none';
      if (hudP1) {
        hudP1.style.display = '';
        hudP1Score.textContent = score;
        hudP1Lives.textContent = heartsStr(lives);
      }
      if (hudP2) {
        hudP2.style.display = '';
        hudP2Score.textContent = score2;
        hudP2Lives.textContent = heartsStr(lives2);
      }
    } else {
      if (hudScoreWrap) hudScoreWrap.style.display = '';
      if (hudLives) hudLives.style.display = '';
      if (hudP1) hudP1.style.display = 'none';
      if (hudP2) hudP2.style.display = 'none';
      hudScore.textContent = score;
      hudLives.textContent = heartsStr(lives);
    }
    if (hudStars) hudStars.textContent = '★ ' + starCountFor(currentLevel) + '/3';
    if (hudStarsTotal) hudStarsTotal.textContent = starWallet();
    if (hudHard) hudHard.style.display = settings.hard ? '' : 'none';
    if (hudAssistEl) hudAssistEl.style.display = noviceAssistOn() ? '' : 'none';
    updateModeHud();
    recordScore();
  }

  /* ================================================================
     FX helpers
     ================================================================ */
  function noviceAssistOn() {
    return currentLevel === 0 && settings.assist !== false;
  }
  function applyNoviceLives() {
    if (noviceAssistOn()) lives = Math.min(5, lives + 2);
  }
  /* --- Xianxia (cultivation) mode --- */
  var REALM_NAMES = ['凡人', '炼气期', '筑基期', '金丹期', '元婴期', '化神期'];
  var REALM_REQ = [0, 30, 80, 150, 250, 380];
  var REALM_SKILLS = ['—', '御剑术', '护体罡气', '金丹烈焰', '元婴摄灵', '化神无敌'];
  function grantRealmSkill(idx) {
    var sx = p.x + p.w / 2;
    if (idx === 1) {
      p.airJumps = Math.min(3, p.airJumps + 1);
      addFloat(sx, p.y - 52, '领悟仙法：御剑术（空中跳 +1）', '#bfe9ff');
      sfx('reward');
      ringPuff(sx, p.y + p.h / 2);
    } else if (idx === 2) {
      p.buffs.shield = true;
      addFloat(sx, p.y - 52, '领悟仙法：护体罡气（护盾）', '#9ae0ff');
      updateBuffHud();
      sfx('shield');
    } else if (idx === 3) {
      p.buffs.bolt = Math.max(p.buffs.bolt, 10);
      addFloat(sx, p.y - 52, '领悟仙法：金丹烈焰（疾风 10s）', '#ffe066');
      updateBuffHud();
      sfx('reward');
      ringPuff(sx, p.y + p.h / 2);
    } else if (idx === 4) {
      p.buffs.magnet = Math.max(p.buffs.magnet, 12);
      addFloat(sx, p.y - 52, '领悟仙法：元婴摄灵（磁铁 12s）', '#ffc2c2');
      updateBuffHud();
      sfx('reward');
      ringPuff(sx, p.y + p.h / 2);
    } else if (idx === 5) {
      p.buffs.star = Math.max(p.buffs.star, 8);
      addFloat(sx, p.y - 52, '领悟仙法：化神无敌（无敌 8s）', '#ffd76a');
      updateBuffHud();
      sfx('clear');
      ringPuff(sx, p.y + p.h / 2);
    }
  }
  function addCultivation(n) {
    if (!xianxiaOn()) return;
    cultivation += n;
    while (realmIdx + 1 < REALM_NAMES.length && cultivation >= REALM_REQ[realmIdx + 1]) {
      realmIdx++;
      lives = Math.min(5, lives + 1);
      score += 500 * realmIdx;
      p.invuln = Math.max(p.invuln, 1.5);
      addFloat(p.x + p.w / 2, p.y - 28, '突破！' + REALM_NAMES[realmIdx], '#e2c8ff');
      grantRealmSkill(realmIdx);
      ringPuff(p.x + p.w / 2, p.y + p.h / 2);
      sparkle(p.x + p.w / 2, p.y + p.h / 2);
      sfx('levelup');
      updateHUD();
    }
    updateModeHud();
  }

  function gainCoins(n) {
    if (xianxiaOn()) addCultivation(n);
    var amp = modeUsesCoins() ? COIN_MODE_MULT : 1;
    var gain = n * amp;
    coins += gain;
    levelCoins += gain;
    if (modeUsesCoins() && !coinQuotaHit && levelCoins > modeCoinTarget()) {
      coinQuotaHit = true;
      sfx('quota');
      addFloat(p.x + p.w / 2, p.y - 16, '金币达标!', '#b8ffca');
    }
  }
  function addFloat(x, y, text, color) {
    floats.push({ x: x, y: y, text: text, life: 0.9, max: 0.9, color: color || null });
  }
  /* ================================================================
     Achievements + toast + easter eggs
     ================================================================ */
  var ACH_LIST = [
    { id: 'first_clear', icon: '🚩', name: '初出茅庐', desc: '完成任意一关' },
    { id: 'no_damage', icon: '🛡️', name: '毫发无伤', desc: '零伤害通关任意一关' },
    { id: 'rank_s', icon: '🏅', name: '完美主义', desc: '任意关卡拿到 S 级评价' },
    { id: 'star_10', icon: '⭐', name: '星币收藏家', desc: '累计收集 10 枚大星币' },
    { id: 'combo_8', icon: '🔥', name: '连击大师', desc: '单次连击达到 ×8' },
    { id: 'boss_first', icon: '👑', name: '屠王勇士', desc: '首次击败任意守关 BOSS' },
    { id: 'bed_all', icon: '🛏️', name: '睡遍全床', desc: '在同一关把所有的床都睡一遍（隐藏彩蛋）' },
    { id: 'reward_10', icon: '🎁', name: '奖励品鉴师', desc: '单关内拾取 5 个星砖奖励' },
    { id: 'konami', icon: '🥚', name: '彩蛋猎人', desc: '在游戏中输入 ↑↑↓↓←→←→BA 试试？' },
    { id: 'title_poke', icon: '💤', name: '别吵蘑菇王', desc: '标题页的大标题……多点几下看看' },
    { id: 'casual_clear', icon: '🌴', name: '休闲度假', desc: '在休闲模式下完成一关' },
    { id: 'xianxia_clear', icon: '☯️', name: '修仙得道', desc: '在修仙模式下完成一关' },
    { id: 'duo_starter', icon: '🤝', name: '双人成行', desc: '开启一次双人模式' }
  ];
  function achCount() {
    var n = 0;
    for (var i = 0; i < ACH_LIST.length; i++) if (saveData.ach && saveData.ach[ACH_LIST[i].id]) n++;
    return n;
  }
  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2800);
  }
  function unlockAch(id) {
    if (!saveData.ach) saveData.ach = {};
    if (saveData.ach[id]) return;
    saveData.ach[id] = true;
    persistSave();
    var item = null;
    for (var i = 0; i < ACH_LIST.length; i++) if (ACH_LIST[i].id === id) { item = ACH_LIST[i]; break; }
    if (item) {
      showToast('🏆 成就解锁 · ' + item.name);
      sfx('levelup');
    }
  }
  function achPanelHtml() {
    var items = ACH_LIST.map(function (a) {
      var on = !!(saveData.ach && saveData.ach[a.id]);
      return '<div class="ach-item ' + (on ? 'unlocked' : 'locked') + '">' +
        '<div class="ach-ico">' + (on ? a.icon : '🔒') + '</div>' +
        '<div><b>' + a.name + '</b><span class="ach-desc">' + a.desc + '</span></div>' +
        '<span class="ach-mark">' + (on ? '已解锁' : '未解锁') + '</span>' +
      '</div>';
    }).join('');
    return '<div class="panel">' +
      '<p class="eyebrow">ACHIEVEMENTS · 成就</p>' +
      '<h1>成就墙</h1>' +
      '<p class="sub">已解锁 ' + achCount() + ' / ' + ACH_LIST.length + ' · 成就按账号永久保存</p>' +
      '<div class="ach-grid">' + items + '</div>' +
      '<div class="btn-row"><button class="big-btn" type="button" data-action="close-ach">关闭 <em>Close</em></button></div>' +
    '</div>';
  }
  function openAchievements() {
    if (state === 'achievements') return;
    achFrom = state;
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    state = 'achievements';
    sfx('mode');
    showOverlay(achPanelHtml());
  }
  function closeAchievements() {
    sfx('pause');
    var from = achFrom;
    achFrom = null;
    if (from === 'settings') {
      state = 'settings';
      showOverlay(settingsHtml());
      bindSettings();
      return;
    }
    if (from === 'paused') {
      state = 'paused';
      showOverlay(pausePanelHtml());
      return;
    }
    goTitle();
  }
  var konamiSeq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  function trackKonami(k) {
    var key = k.length === 1 ? k.toLowerCase() : k;
    if (key === konamiSeq[konamiPos]) konamiPos++;
    else konamiPos = (key === konamiSeq[0]) ? 1 : 0;
    if (konamiPos >= konamiSeq.length) {
      konamiPos = 0;
      triggerKonamiEgg();
    }
  }
  function triggerKonamiEgg() {
    sfx('clear');
    unlockAch('konami');
    showToast('🥚 彩蛋触发：科乐美秘技 ↑↑↓↓←→←→BA！');
    if (state === 'playing') {
      p.buffs.star = Math.max(p.buffs.star, 10);
      score += 1000;
      coins += 50;
      addFloat(p.x + p.w / 2, p.y - 30, '彩蛋！无敌 10s +1000', '#ffe28a');
      ringPuff(p.x + p.w / 2, p.y + p.h / 2);
      updateHUD();
      updateBuffHud();
    }
  }

  /* ================================================================
     Casual mode: collectible gifts (普通 / 史诗 / 传奇 / 至尊)
     ================================================================ */
  var GIFT_RARITIES = {
    '普通': { key: 'common', color: '#d8d2c6', weight: 60, score: 300, sfx: 'coin' },
    '史诗': { key: 'epic', color: '#c19aff', weight: 27, score: 800, sfx: 'reward' },
    '传奇': { key: 'legend', color: '#ffb13c', weight: 10, score: 1800, sfx: 'starcoin' },
    '至尊': { key: 'supreme', color: '#ff6a7a', weight: 3, score: 5000, sfx: 'clear' }
  };
  var GIFT_RARITY_ORDER = ['普通', '史诗', '传奇', '至尊'];
  var GIFTS = [
    { id: 'candy', name: '草莓糖', icon: '🍬', rarity: '普通', color: '#ff9ab8', desc: '甜甜的草莓味，牧场小卖部的人气王' },
    { id: 'balloon', name: '彩色气球', icon: '🎈', rarity: '普通', color: '#9ad0ff', desc: '一松手就会飞走，所以要牵好' },
    { id: 'cookie', name: '黄油曲奇', icon: '🍪', rarity: '普通', color: '#e8b06a', desc: '刚出炉的曲奇，咬起来咔滋咔滋' },
    { id: 'lollipop', name: '棒棒糖', icon: '🍭', rarity: '普通', color: '#ff8fa3', desc: '转着圈舔，能转出小彩虹' },
    { id: 'juice', name: '果汁盒', icon: '🧃', rarity: '普通', color: '#ffd06a', desc: '冰镇果汁，解暑又提神' },
    { id: 'kite', name: '小风筝', icon: '🪁', rarity: '普通', color: '#7fd6ff', desc: '风大的时候，它比云还高' },
    { id: 'cupcake', name: '纸杯蛋糕', icon: '🧁', rarity: '史诗', color: '#ffb3e6', desc: '奶油挤了三层，顶上还有樱桃' },
    { id: 'teddy', name: '小熊玩偶', icon: '🧸', rarity: '史诗', color: '#c49a6c', desc: '抱起来软绵绵的，晚上也会陪着你' },
    { id: 'guitar', name: '迷你吉他', icon: '🎸', rarity: '史诗', color: '#ffd35a', desc: '随手一拨，就能弹出一段小调' },
    { id: 'camera', name: '复古相机', icon: '📷', rarity: '史诗', color: '#b8c4d8', desc: '把沿途的风景都装进相册里' },
    { id: 'console', name: '像素游戏机', icon: '🎮', rarity: '史诗', color: '#9ad0ff', desc: '可以玩一整天的复古小游戏机' },
    { id: 'sailboat', name: '帆船模型', icon: '⛵', rarity: '史诗', color: '#8fd8ff', desc: '放在书架上，像随时要起航' },
    { id: 'crown', name: '水晶王冠', icon: '👑', rarity: '传奇', color: '#b8e8ff', desc: '传说只有勇者才配戴上它' },
    { id: 'meteor', name: '流星碎片', icon: '🌟', rarity: '传奇', color: '#ffe066', desc: '握在手里还带着一点余温' },
    { id: 'wand', name: '魔法棒', icon: '🪄', rarity: '传奇', color: '#c9a8ff', desc: '挥一挥，周围的空气都会闪光' },
    { id: 'unicorn', name: '独角兽玩偶', icon: '🦄', rarity: '传奇', color: '#ffc2e6', desc: '额角的水晶会随心情变色' },
    { id: 'musicbox', name: '黄金八音盒', icon: '🎶', rarity: '传奇', color: '#ffd35a', desc: '上紧发条，会响起一段老旋律' },
    { id: 'dragon', name: '金龙摆件', icon: '🐉', rarity: '至尊', color: '#ffcf3a', desc: '据说它会在半夜悄悄换姿势' },
    { id: 'phoenix', name: '凤凰羽毛', icon: '🪶', rarity: '至尊', color: '#ff6a5e', desc: '永不熄灭的羽毛，摸起来是温热的' },
    { id: 'prism', name: '虹彩宝石', icon: '💎', rarity: '至尊', color: '#ff8ad8', desc: '每个角度看过去都是不同的颜色' },
    { id: 'hourglass', name: '星空沙漏', icon: '⌛', rarity: '至尊', color: '#b8a8ff', desc: '里面的沙子像一整片缓缓流动的银河' },
    { id: 'eternal', name: '永恒之花', icon: '🌺', rarity: '至尊', color: '#ff7a9a', desc: '永远不会凋谢的花，据说来自仙人花园' }
  ];

  function giftById(id) {
    for (var i = 0; i < GIFTS.length; i++) if (GIFTS[i].id === id) return GIFTS[i];
    return null;
  }
  function totalGiftCount() {
    var n = 0;
    if (saveData.gifts) for (var k in saveData.gifts) n += (saveData.gifts[k] | 0);
    return n;
  }
  function collectedGiftKinds() {
    var n = 0;
    for (var i = 0; i < GIFTS.length; i++) if (saveData.gifts && saveData.gifts[GIFTS[i].id] > 0) n++;
    return n;
  }
  function pickGiftId() {
    var totalW = 0, i;
    for (i = 0; i < GIFT_RARITY_ORDER.length; i++) totalW += GIFT_RARITIES[GIFT_RARITY_ORDER[i]].weight;
    var r = Math.random() * totalW;
    var chosen = GIFT_RARITY_ORDER[0];
    for (i = 0; i < GIFT_RARITY_ORDER.length; i++) {
      var w = GIFT_RARITIES[GIFT_RARITY_ORDER[i]].weight;
      if (r < w) { chosen = GIFT_RARITY_ORDER[i]; break; }
      r -= w;
    }
    var pool = GIFTS.filter(function (g) { return g.rarity === chosen; });
    var pick = pool[Math.floor(Math.random() * pool.length)] || GIFTS[0];
    return pick.id;
  }
  function spawnGiftOnField() {
    if (!level) return;
    var def = LEVELS[currentLevel];
    var camCol = Math.floor(camX / TS);
    var c0 = Math.max(2, camCol - 1);
    var c1 = Math.min(def.width - 3, camCol + 28);
    var cands = [];
    for (var c = c0; c <= c1; c++) {
      if (level.grid[12][c] !== '#' || level.grid[11][c] !== ' ' || level.grid[10][c] !== ' ') continue;
      if (Math.abs(c - def.flag) < 4) continue;
      var clash2 = false;
      for (var gi = 0; gi < giftsOnField.length; gi++) {
        if (Math.abs(giftsOnField[gi].x - c * TS) < 70) { clash2 = true; break; }
      }
      if (clash2) continue;
      cands.push(c);
    }
    if (!cands.length) return;
    var cc = cands[Math.floor(Math.random() * cands.length)];
    giftsOnField.push({
      x: cc * TS + 6, y: 12 * TS - 32, w: 28, h: 28,
      id: pickGiftId(), life: 18, bob: Math.random() * 6.28
    });
    ringPuff(cc * TS + 20, 12 * TS - 16, 'rgba(255, 240, 200, .85)');
  }
  function collectGift(g) {
    var def = giftById(g.id);
    if (!def) return;
    if (!saveData.gifts) saveData.gifts = {};
    saveData.gifts[def.id] = (saveData.gifts[def.id] | 0) + 1;
    persistSave();
    var rr = GIFT_RARITIES[def.rarity];
    var pts = rr.score;
    score += pts;
    addFloat(g.x + g.w / 2, g.y - 10, '「' + def.name + '」[' + def.rarity + '] +' + pts, rr.color);
    ringPuff(g.x + g.w / 2, g.y + g.h / 2, rr.color);
    for (var i = 0; i < 12; i++) {
      particles.push({
        x: g.x + g.w / 2, y: g.y + g.h / 2,
        vx: (Math.random() - 0.5) * 220, vy: -40 - Math.random() * 160,
        g: 240, life: 0.6, max: 0.6, size: 3 + Math.random() * 3,
        color: def.color, kind: 'dot'
      });
    }
    sfx(rr.sfx);
    showGiftReveal(def, saveData.gifts[def.id]);
    updateHUD();
    updateModeHud();
  }
  function showGiftReveal(def, cnt) {
    var rr = GIFT_RARITIES[def.rarity];
    giftReveal = { def: def, t: 0 };
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    keys2.left = false;
    keys2.right = false;
    keys2.jump = false;
    if (!giftRevealEl) return;
    var stars = def.rarity === '至尊' ? '★★★★★' : (def.rarity === '传奇' ? '★★★★' : (def.rarity === '史诗' ? '★★★' : '★★'));
    var sparks = def.rarity === '普通' ? '<i>✦</i><i>✧</i>' : '<i>✦</i><i>✧</i><i>✦</i><i>✧</i><i>✦</i><i>✧</i>';
    giftRevealEl.innerHTML =
      '<div class="gr-rays" style="--gr-color:' + rr.color + '"></div>' +
      '<div class="gr-sparkles">' + sparks + '</div>' +
      '<div class="gr-box-wrap" style="--gr-color:' + rr.color + '">' +
        '<div class="gr-box" style="--gr-box:' + def.color + '"></div>' +
        '<div class="gr-lid" style="--gr-box:' + def.color + '"></div>' +
        '<div class="gr-item">' + def.icon + '</div>' +
      '</div>' +
      '<div class="gr-title" style="color:' + rr.color + '">' + def.rarity + ' 礼品 ' + stars + '</div>' +
      '<div class="gr-name">' + def.name + '</div>' +
      '<div class="gr-sub">收藏成功 · 已拥有 ×' + cnt + ' · +' + rr.score + ' 分</div>' +
      '<div class="gr-hint">点击或按任意键继续</div>';
    giftRevealEl.classList.remove('show');
    void giftRevealEl.offsetWidth;
    giftRevealEl.classList.add('show');
    if (giftRevealTimer) clearTimeout(giftRevealTimer);
    giftRevealTimer = setTimeout(function () { closeGiftReveal(); }, 2800);
  }
  function closeGiftReveal() {
    if (!giftReveal) return;
    giftReveal = null;
    if (giftRevealTimer) { clearTimeout(giftRevealTimer); giftRevealTimer = null; }
    if (giftRevealEl) giftRevealEl.classList.remove('show');
    lastT = performance.now();
  }

  function updateGifts(dt) {
    if (!casualOn()) return;
    giftSpawnT -= dt;
    if (giftSpawnT <= 0 && giftsOnField.length < 3) {
      spawnGiftOnField();
      giftSpawnT = 4.2 + Math.random() * 3.2;
    }
    for (var i = giftsOnField.length - 1; i >= 0; i--) {
      var g = giftsOnField[i];
      g.life -= dt;
      if (g.life <= 0) {
        puff(g.x + 14, g.y + 14, 'rgba(255, 255, 255, .6)');
        giftsOnField.splice(i, 1);
        continue;
      }
      if (overlap(p, g)) {
        collectGift(g);
        giftsOnField.splice(i, 1);
      }
    }
  }
  function drawGifts(t) {
    if (!giftsOnField.length) return;
    for (var i = 0; i < giftsOnField.length; i++) {
      var g = giftsOnField[i];
      var def = giftById(g.id);
      if (!def) continue;
      var rr = GIFT_RARITIES[def.rarity];
      var bob = Math.sin(t * 3 + g.bob) * 4;
      var x = g.x, y = g.y + bob;
      fillSnap(x + 4, 12 * TS - 4, 22, 4, 'rgba(0, 0, 0, .25)');
      /* rarity glow */
      var pulse = 0.5 + 0.5 * Math.sin(t * 4 + g.bob);
      ctx.save();
      ctx.globalAlpha = 0.3 + 0.3 * pulse;
      fillSnap(x - 4, y + 2, 36, 32, rr.color);
      ctx.restore();
      /* gift box */
      fillSnap(x + 2, y + 8, 24, 20, def.color);
      fillSnap(x + 2, y + 8, 24, 4, 'rgba(255, 255, 255, .38)');
      fillSnap(x + 2, y + 24, 24, 4, 'rgba(0, 0, 0, .18)');
      fillSnap(x + 12, y + 4, 4, 24, '#fff3c4');
      fillSnap(x + 2, y + 15, 24, 3, '#fff3c4');
      fillSnap(x + 8, y + 1, 5, 4, rr.color);
      fillSnap(x + 15, y + 1, 5, 4, rr.color);
      ctx.save();
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.icon, x + 14, y + 19);
      ctx.restore();
      if (def.rarity !== '普通') {
        ctx.save();
        ctx.globalAlpha = (Math.floor(t * 6 + g.bob) % 2 === 0) ? 1 : 0.4;
        fillSnap(x + 25, y - 2, 3, 3, rr.color);
        fillSnap(x + 1, y + 1, 2, 2, rr.color);
        ctx.restore();
      }
      if (g.life < 3) {
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 18);
        fillSnap(x, y, 28, 30, 'rgba(255, 255, 255, .55)');
        ctx.restore();
      }
    }
  }
  function collectionHtml() {
    var cards = '';
    for (var r = 0; r < GIFT_RARITY_ORDER.length; r++) {
      var rar = GIFT_RARITY_ORDER[r];
      var rr = GIFT_RARITIES[rar];
      var list = GIFTS.filter(function (g) { return g.rarity === rar; });
      cards += '<p class="gift-cat ' + 'gr-' + rr.key + '">' + rar + ' · ' + list.filter(function (g) { return saveData.gifts && saveData.gifts[g.id] > 0; }).length + ' / ' + list.length + '</p>';
      for (var i = 0; i < list.length; i++) {
        var gd = list[i];
        var cnt = (saveData.gifts && saveData.gifts[gd.id]) | 0;
        var owned = cnt > 0;
        cards += '<div class="gift-card r-' + rr.key + (owned ? ' owned' : ' locked') + '">' +
          '<div class="gift-ico">' + (owned ? gd.icon : '❔') + '</div>' +
          '<div><b>' + (owned ? gd.name : '？？？') + '<span class="gift-rarity gr-' + rr.key + '">' + rar + '</span></b>' +
          '<span class="gift-sub">' + (owned ? (gd.desc || '休闲地图随机刷新 · 已收藏') : '还未捡到，去休闲模式碰碰运气') + '</span></div>' +
          '<span class="gift-count">' + (owned ? '×' + cnt : '未获得') + '</span>' +
        '</div>';
      }
    }
    return '<div class="panel">' +
      '<p class="eyebrow">COLLECTION · 收藏</p>' +
      '<h1>礼品收藏册</h1>' +
      '<p class="sub">已收集 ' + collectedGiftKinds() + ' / ' + GIFTS.length + ' 种 · 共 ' + totalGiftCount() + ' 件 · 休闲模式地图中随机刷新（普通 60% / 史诗 27% / 传奇 10% / 至尊 3%）</p>' +
      '<div class="gift-grid">' + cards + '</div>' +
      '<div class="btn-row"><button class="big-btn" type="button" data-action="close-collection">关闭 <em>Close</em></button></div>' +
    '</div>';
  }
  function openCollection() {
    if (state === 'collection') return;
    collectionFrom = state;
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    state = 'collection';
    sfx('mode');
    showOverlay(collectionHtml());
  }
  function closeCollection() {
    sfx('pause');
    var from = collectionFrom;
    collectionFrom = null;
    if (from === 'settings') {
      state = 'settings';
      showOverlay(settingsHtml());
      bindSettings();
      return;
    }
    if (from === 'paused') {
      state = 'paused';
      showOverlay(pausePanelHtml());
      return;
    }
    goTitle();
  }

  /* --- Combo system: chain coins / stomps within 2.8s for a rising score multiplier --- */
  function bumpCombo() {
    if (comboT <= 0) comboCount = 0;
    comboCount++;
    comboT = 2.8;
    if (comboCount > comboBest) comboBest = comboCount;
    if (comboCount >= 8) unlockAch('combo_8');
    if (xianxiaOn()) addCultivation(2);
    var cm = 1 + Math.min(Math.max(0, comboCount - 1), 10) * 0.2;
    if (comboCount >= 3 && comboCount % 3 === 0) {
      addFloat(p.x + p.w / 2, p.y - 24, '连击 ×' + comboCount + '!', '#ffd76a');
      sfx('combo');
    }
    return cm;
  }

  function updateComboHud() {
    if (!hudComboEl) return;
    if (comboCount >= 2 && comboT > 0) {
      var cm = 1 + Math.min(comboCount - 1, 10) * 0.2;
      hudComboEl.style.display = '';
      hudComboEl.innerHTML = '连击 ×' + comboCount + ' <span>分数 ×' + cm.toFixed(1) + '</span>';
    } else {
      hudComboEl.style.display = 'none';
    }
  }

  /* --- Level rating: S / A / B / C based on damage taken and time --- */
  function parForLevel(idx) {
    var def = LEVELS[idx];
    return Math.max(40, Math.round(def.width * 0.36));
  }

  function rankForLevel() {
    var pts = 100 - damageCount * 30;
    var over = levelTime - parForLevel(currentLevel);
    if (over > 0) pts -= Math.min(45, Math.round(over * 0.7));
    if (damageCount === 0 && pts >= 88) return 'S';
    if (pts >= 68) return 'A';
    if (pts >= 45) return 'B';
    return 'C';
  }

  function rankBadgeHtml(rk, isNew) {
    var desc = {
      S: '完美通关 · 零伤害且神速！',
      A: '表现出色 · 非常棒的冒险！',
      B: '顺利通关 · 还有提升空间',
      C: '惊险过关 · 再来一次试试？'
    };
    return '<div class="rank-badge rk-' + rk + '">' + rk + '</div>' +
      '<div class="rank-info">' +
        '<b>关卡评价 ' + rk + (isNew ? ' · 新纪录!' : '') + '</b>' +
        '<span>' + (desc[rk] || '') + '<br>用时 ' + levelTime.toFixed(1) + 's / 目标 ' + parForLevel(currentLevel) + 's · 受伤 ' + damageCount + ' 次 · 最高连击 ×' + Math.max(1, comboBest) + '</span>' +
      '</div>';
  }

  function puff(x, y, color) {
    for (var i = 0; i < 6; i++) {
      particles.push({
        x: x, y: y,
        vx: (Math.random() - 0.5) * 110,
        vy: -Math.random() * 80 - 10,
        g: 140, life: 0.45, max: 0.45,
        size: 4 + Math.random() * 4,
        color: color || 'rgba(255,255,255,.8)',
        kind: 'dot'
      });
    }
  }
  function sparkle(x, y) {
    for (var i = 0; i < 8; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 50 + Math.random() * 110;
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        g: 260, life: 0.5, max: 0.5,
        size: 3 + Math.random() * 2.5,
        color: '#ffd95a',
        kind: 'dot'
      });
    }
  }
  function ringPuff(x, y) {
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2;
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * 135,
        vy: Math.sin(a) * 60 + 20,
        g: 60, life: 0.36, max: 0.36,
        size: 3.6,
        color: 'rgba(255,255,255,.88)',
        kind: 'dot'
      });
    }
  }
  function coinPop(x, y) {
    particles.push({
      x: x, y: y - 8, vx: 0, vy: -290, g: 950,
      life: 0.55, max: 0.55, size: 11,
      color: '#ffc933', kind: 'coin'
    });
  }

  /* ================================================================
     Player physics
     ================================================================ */
  function pressJump() {
    keys.jump = true;
    jumpBufferT = 0.12;
  }

  function movePlayerX(dt) {
    p.x += p.vx * dt;
    var top = Math.floor((p.y + 3) / TS);
    var bot = Math.floor((p.y + p.h - 3) / TS);
    var r, c;
    if (p.vx > 0) {
      c = Math.floor((p.x + p.w - 1) / TS);
      for (r = top; r <= bot; r++) {
        if (isSolid(c, r)) { p.x = c * TS - p.w; p.vx = 0; break; }
      }
    } else if (p.vx < 0) {
      c = Math.floor(p.x / TS);
      for (r = top; r <= bot; r++) {
        if (isSolid(c, r)) { p.x = (c + 1) * TS; p.vx = 0; break; }
      }
    }
  }

  function movePlayerY(dt) {
    p.onGround = false;
    p.y += p.vy * dt;
    var left = Math.floor((p.x + 2) / TS);
    var right = Math.floor((p.x + p.w - 3) / TS);
    var c, r;
    if (p.vy > 0) {
      r = Math.floor((p.y + p.h - 1) / TS);
      for (c = left; c <= right; c++) {
        if (isSolid(c, r)) {
          p.y = r * TS - p.h;
          if (tileAt(c, r) === 'T') {
            p.vy = -1180;
            p.onGround = false;
            if (noviceAssistOn()) p.invuln = Math.max(p.invuln, 1.2);
            sfx('spring');
            ringPuff(p.x + p.w / 2, p.y + p.h);
            bumps.push({ c: c, r: r, t: 0.25, dur: 0.25 });
            break;
          }
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    } else if (p.vy < 0) {
      r = Math.floor(p.y / TS);
      for (c = left; c <= right; c++) {
        if (isSolid(c, r)) {
          hitBlock(c, r);
          p.y = (r + 1) * TS;
          p.vy = 0;
          break;
        }
      }
    }
  }

  function hitBlock(c, r) {
    var t = tileAt(c, r);
    var mult = (p.buffs && p.buffs.x2 > 0) ? 2 : 1;
    if (t === '?') {
      level.grid[r][c] = 'U';
      bumps.push({ c: c, r: r, t: 0.28, dur: 0.28 });
      gainCoins(mult);
      score += 200 * mult;
      addFloat(c * TS + TS / 2, r * TS, '+' + (200 * mult));
      coinPop(c * TS + TS / 2, r * TS);
      sfx('coin');
      updateHUD();
    } else if (t === 'M') {
      level.grid[r][c] = 'U';
      bumps.push({ c: c, r: r, t: 0.28, dur: 0.28 });
      var kind = pickRewardKind();
      spawnRewardItem(kind, c * TS + 5, r * TS - 30);
      score += 50 * mult;
      addFloat(c * TS + TS / 2, r * TS, '奖励!');
      sfx('reward');
      updateHUD();
    } else if (t === 'B') {
      var bkey = r + ',' + c;
      if (!level.brickDmg) level.brickDmg = {};
      var smash = function (xc, yr) {
        level.grid[yr][xc] = ' ';
        delete level.brickDmg[yr + ',' + xc];
        for (var k = 0; k < 10; k++) {
          particles.push({
            x: xc * TS + 20, y: yr * TS + 20,
            vx: (Math.random() - 0.5) * 240, vy: -Math.random() * 220,
            g: 700, life: 0.5, max: 0.5, size: 4 + Math.random() * 3,
            color: THEMES[level.theme].brick || '#cf7a3f', kind: 'dot'
          });
        }
        sfx('break');
      };
      if (p.buffs && p.buffs.giant > 0) {
        bumps.push({ c: c, r: r, t: 0.22, dur: 0.22 });
        score += 50 * mult;
        addFloat(c * TS + TS / 2, r * TS, '+' + (50 * mult));
        smash(c, r);
        updateHUD();
      } else {
        var dmg = (level.brickDmg[bkey] || 0) + 1;
        bumps.push({ c: c, r: r, t: 0.22, dur: 0.22 });
        score += 20 * mult;
        if (dmg >= 3) {
          addFloat(c * TS + TS / 2, r * TS, '砖块碎了! +' + (50 * mult));
          score += 50 * mult;
          smash(c, r);
        } else {
          level.brickDmg[bkey] = dmg;
          addFloat(c * TS + TS / 2, r * TS, '裂纹 ' + dmg + '/3');
          puff(c * TS + TS / 2, r * TS + TS * 0.5, 'rgba(255,220,180,.8)');
          sfx('bump');
        }
        updateHUD();
      }
    }
  }

  function checkTiles() {
    var c0 = Math.floor((p.x + 4) / TS), c1 = Math.floor((p.x + p.w - 5) / TS);
    var r0 = Math.floor((p.y + 4) / TS), r1 = Math.floor((p.y + p.h - 4) / TS);
    var mult = (p.buffs && p.buffs.x2 > 0) ? 2 : 1;
    for (var r = r0; r <= r1; r++) {
      if (r < 0 || r >= ROWS) continue;
      for (var c = c0; c <= c1; c++) {
        if (c < 0 || c >= level.width) continue;
        var ch = level.grid[r][c];
        if (ch === 'C') {
          level.grid[r][c] = ' ';
          gainCoins(mult);
          var ccm = bumpCombo();
          var cpts = Math.round(100 * mult * ccm);
          score += cpts;
          addFloat(c * TS + TS / 2, r * TS + 4, '+' + cpts + (ccm > 1 ? ' ×' + ccm.toFixed(1) : ''));
          sparkle(c * TS + TS / 2, r * TS + TS / 2);
          sfx('coin');
          updateHUD();
        } else if (ch === 'K') {
          collectStarCoin(c, r);
        } else if (ch === 'X') {
          hitPlayer();
          return;
        }
      }
    }
  }

  function hitPlayer(force) {
    if (state !== 'playing') return;
    if (!force && p.invuln > 0) return;
    if (!force && p.buffs.star > 0) return;
    if (!force && p.buffs.shield) {
      p.buffs.shield = false;
      p.invuln = 1.3;
      shakeT = 0.25;
      shakeMag = 6;
      sfx('shieldbreak');
      addFloat(p.x + p.w / 2, p.y - 4, '护盾抵挡!');
      ringPuff(p.x + p.w / 2, p.y + p.h / 2);
      updateBuffHud();
      return;
    }
    sfx('hurt');
    shakeT = 0.35;
    shakeMag = 9;
    lives--;
    damageCount++;
    comboCount = 0;
    comboT = 0;
    updateHUD();
    if (lives <= 0) {
      if (onlineOn() && online.playing) { onlineLocalDead(); return; }
      state = 'gameover';
      stopBgm();
      sfx('over');
      showGameOver();
    } else {
      respawnPlayer();
    }
  }

  /* ================================================================
     Beds, sleeping & respawn checkpoint
     ================================================================ */
  function nearbyBed() {
    if (!level || !level.beds) return null;
    var pcx = p.x + p.w / 2;
    var feet = p.y + p.h;
    for (var i = 0; i < level.beds.length; i++) {
      var b = level.beds[i];
      if (pcx > b.x - 14 && pcx < b.x + b.w + 14 && Math.abs(feet - (b.y + b.h)) < 48) return b;
    }
    return null;
  }

  function bedMaxUses() {
    return (noviceAssistOn() || casualOn()) ? 2 : 1;
  }

  function bedCanSleep(b) {
    return !!b && ((b.uses || 0) < bedMaxUses());
  }

  function syncSleepButton() {
    if (!sleepBtnEl) return;
    var show = state === 'playing' && sleepT <= 0 && !!curNearBed && bedCanSleep(curNearBed);
    sleepBtnEl.style.display = show ? '' : 'none';
  }

  function beginSleep(bed) {
    if (state !== 'playing' || sleepT > 0 || !bedCanSleep(bed)) return;
    sleepT = 1.15;
    sleepZTimer = 0.15;
    sleepBed = bed;
    p.vx = 0;
    p.vy = 0;
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    sfx('sleep');
    syncSleepButton();
  }

  function finishSleep() {
    var bed = sleepBed;
    sleepBed = null;
    if (bed && level && level.beds) {
      for (var i = 0; i < level.beds.length; i++) {
        level.beds[i].active = (level.beds[i] === bed);
      }
      var maxUses = bedMaxUses();
      bed.uses = Math.min(maxUses, (bed.uses || 0) + 1);
      bed.used = bed.uses >= maxUses;
      checkpoint = { x: bed.x + 18, y: 12 * TS - p.h - 1 };
      addFloat(bed.x + bed.w / 2, bed.y - 16, '重生点已设置!', '#b8ffca');
      if (lives < 5) {
        lives++;
        updateHUD();
        addFloat(bed.x + bed.w / 2, bed.y - 38, '+1 生命 ♥', '#ff9aa8');
        sfx('life');
      } else {
        addFloat(bed.x + bed.w / 2, bed.y - 38, '生命已满', '#ffd0a0');
      }
      sparkle(bed.x + bed.w / 2, bed.y);
      sfx('checkpoint');
      var allSlept = level.beds.length > 0;
      for (var bi2 = 0; bi2 < level.beds.length; bi2++) {
        if (!level.beds[bi2].used) { allSlept = false; break; }
      }
      if (allSlept) {
        score += 500;
        addFloat(bed.x + bed.w / 2, bed.y - 60, '睡遍全床! 隐藏彩蛋 +500', '#ffd76a');
        unlockAch('bed_all');
        updateHUD();
      }
    }
    p.invuln = Math.max(p.invuln, (noviceAssistOn() || casualOn()) ? 2.0 : 0.6);
    syncSleepButton();
  }

  /* ================================================================
     Player 2 (local co-op, duomode)
     ================================================================ */
  function hurtP2() {
    if (!p2 || state !== 'playing' || p2.invuln > 0) return;
    sfx('hurt');
    shakeT = 0.32;
    shakeMag = 8;
    lives2--;
    damageCount++;
    comboCount = 0;
    comboT = 0;
    addFloat(p2.x + p2.w / 2, p2.y - 8, 'P2 受伤 -1♥', '#ff9aa8');
    updateHUD();
    if (lives2 <= 0) {
      state = 'gameover';
      stopBgm();
      sfx('over');
      showGameOver('p2');
    } else {
      respawnP2();
    }
  }

  function respawnP2() {
    if (!p2) return;
    var sx = checkpoint ? checkpoint.x + 30 : 2 * TS + 48;
    var sy = checkpoint ? checkpoint.y : 12 * TS - 34;
    p2.x = sx;
    p2.y = sy;
    p2.vx = 0;
    p2.vy = 0;
    p2.onGround = false;
    p2.airJumps = 1 + (perkActive('perk_jump') ? 1 : 0);
    p2.invuln = 1.7;
    p2.flipT = 0;
    ringPuff(p2.x + p2.w / 2, p2.y + p2.h / 2);
  }

  function updatePlayer2(dt) {
    if (!p2) return;
    var q = p2;
    if (q.invuln > 0) q.invuln -= dt;
    if (q.flipT > 0) q.flipT -= dt;

    /* horizontal movement: A / D */
    var runMax2 = 300;
    var dir2 = (keys2.right ? 1 : 0) - (keys2.left ? 1 : 0);
    var acc2 = q.onGround ? 2300 : 1500;
    if (dir2 !== 0) {
      q.vx += dir2 * acc2 * dt;
      if (q.vx > runMax2) q.vx = runMax2;
      if (q.vx < -runMax2) q.vx = -runMax2;
      q.facing = dir2;
    } else {
      var fr2 = (q.onGround ? 2600 : 520) * dt;
      if (q.vx > 0) q.vx = Math.max(0, q.vx - fr2);
      else q.vx = Math.min(0, q.vx + fr2);
    }

    /* jump (W) with coyote + double jump */
    if (q.onGround) { q.coyote = 0.09; q.airJumps = 1 + (perkActive('perk_jump') ? 1 : 0); }
    else q.coyote = Math.max(0, q.coyote - dt);
    if (keys2.jump && !q.prevJump) {
      if (q.coyote > 0) {
        q.vy = JUMP_V;
        q.onGround = false;
        q.coyote = 0;
        sfx('jump');
        puff(q.x + q.w / 2, q.y + q.h, 'rgba(255,255,255,.6)');
      } else if (q.airJumps > 0) {
        q.airJumps--;
        q.vy = -740;
        q.flipT = 0.38;
        sfx('djump');
        ringPuff(q.x + q.w / 2, q.y + q.h);
      }
    }
    q.prevJump = keys2.jump;

    var g2 = (!keys2.jump && q.vy < 0) ? GRAV * 2.05 : GRAV;
    q.vy = Math.min(q.vy + g2 * dt, MAXFALL);

    /* X collision */
    q.x += q.vx * dt;
    var top2 = Math.floor((q.y + 4) / TS), bot2 = Math.floor((q.y + q.h - 4) / TS);
    var rr, cc;
    if (q.vx > 0) {
      cc = Math.floor((q.x + q.w - 1) / TS);
      for (rr = top2; rr <= bot2; rr++) {
        if (isSolid(cc, rr)) { q.x = cc * TS - q.w; q.vx = 0; break; }
      }
    } else if (q.vx < 0) {
      cc = Math.floor(q.x / TS);
      for (rr = top2; rr <= bot2; rr++) {
        if (isSolid(cc, rr)) { q.x = (cc + 1) * TS; q.vx = 0; break; }
      }
    }
    if (q.x < 0) { q.x = 0; q.vx = 0; }

    /* Y collision */
    q.onGround = false;
    var prevB2 = q.y + q.h;
    q.y += q.vy * dt;
    var l2 = Math.floor((q.x + 3) / TS), r2 = Math.floor((q.x + q.w - 4) / TS);
    if (q.vy > 0) {
      var br2 = Math.floor((q.y + q.h - 1) / TS);
      for (cc = l2; cc <= r2; cc++) {
        if (isSolid(cc, br2)) {
          q.y = br2 * TS - q.h;
          if (tileAt(cc, br2) === 'T') {
            q.vy = -1120;
            q.onGround = false;
            sfx('spring');
            ringPuff(q.x + q.w / 2, q.y + q.h);
            break;
          }
          q.vy = 0;
          q.onGround = true;
          break;
        }
      }
    } else if (q.vy < 0) {
      var tr2 = Math.floor(q.y / TS);
      for (cc = l2; cc <= r2; cc++) {
        if (isSolid(cc, tr2)) { q.y = (tr2 + 1) * TS; q.vy = 0; break; }
      }
    }
    /* moving platforms: simple landing */
    if (q.vy >= 0) {
      for (var pi2 = 0; pi2 < level.plats.length; pi2++) {
        var pl2 = level.plats[pi2];
        if (q.x + q.w > pl2.x + 4 && q.x < pl2.x + pl2.w - 4) {
          var feet2 = q.y + q.h;
          if (feet2 >= pl2.y - 2 && feet2 <= pl2.y + 18 && prevB2 <= pl2.y + 10) {
            q.y = pl2.y - q.h;
            q.vy = 0;
            q.onGround = true;
          }
        }
      }
    }
    if (q.onGround && Math.abs(q.vx) > 20) q.walkT += dt * (Math.abs(q.vx) / 240);

    /* pickups: coins + star coins */
    var mult = (p.buffs && p.buffs.x2 > 0) ? 2 : 1;
    var pc0 = Math.floor((q.x + 4) / TS), pc1 = Math.floor((q.x + q.w - 5) / TS);
    var pr0 = Math.floor((q.y + 4) / TS), pr1 = Math.floor((q.y + q.h - 4) / TS);
    for (rr = pr0; rr <= pr1; rr++) {
      if (rr < 0 || rr >= ROWS) continue;
      for (cc = pc0; cc <= pc1; cc++) {
        if (cc < 0 || cc >= level.width) continue;
        var ch2 = level.grid[rr][cc];
        if (ch2 === 'C') {
          level.grid[rr][cc] = ' ';
          gainCoins(mult);
          score2 += 100 * mult;
          addFloat(cc * TS + TS / 2, rr * TS + 4, '+' + (100 * mult));
          sparkle(cc * TS + TS / 2, rr * TS + TS / 2);
          updateHUD();
        } else if (ch2 === 'K') {
          collectStarCoin(cc, rr, 'p2');
        } else if (ch2 === 'X') {
          hurtP2();
          return;
        }
      }
    }

    if (q.y > H + 140) { hurtP2(); return; }
  }

  function drawPlayer2(t) {
    if (!duoOn() || !p2) return;
    var q = p2;
    ctx.save();
    if (q.invuln > 0 && Math.floor(t * 22) % 2 === 0) ctx.globalAlpha = 0.4;
    var cx = q.x + q.w / 2;
    var bottomY = q.y + q.h + 1;
    var map;
    if (!q.onGround) map = HERO_JUMP;
    else if (Math.abs(q.vx) > 20) map = (Math.floor(q.walkT * 11) % 2 === 0) ? HERO_WALK1 : HERO_WALK2;
    else map = HERO_IDLE;
    if (q.flipT > 0) {
      var ang = (1 - q.flipT / 0.38) * Math.PI * 2;
      var cyMid = q.y + q.h / 2;
      ctx.translate(cx, cyMid);
      ctx.rotate(q.facing < 0 ? -ang : ang);
      ctx.translate(-cx, -cyMid);
    }
    drawPixelSprite(map, P2_PAL, cx, bottomY, 1.6, q.facing < 0);
    ctx.restore();
    /* P2 name tag */
    ctx.save();
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(16, 12, 28, .8)';
    ctx.fillRect(cx - 14, q.y - 19, 28, 15);
    ctx.fillStyle = '#9ff2b8';
    ctx.fillText('P2', cx, q.y - 11);
    ctx.restore();
  }

  function respawnPlayer() {
    var sx = checkpoint ? checkpoint.x : 2 * TS;
    var sy = checkpoint ? checkpoint.y : 12 * TS - 34;
    p.x = sx;
    p.y = sy;
    p.vx = 0;
    p.vy = 0;
    p.onGround = false;
    p.riding = null;
    p.invuln = noviceAssistOn() ? 2.6 : (casualOn() ? 2.4 : 1.5);
    p.flipT = 0;
    comboCount = 0;
    comboT = 0;
    jumpBufferT = 0;
    coyoteT = 0;
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    ringPuff(p.x + p.w / 2, p.y + p.h / 2);
    sfx('resume');
    updateBuffHud();
  }

  /* ================================================================
     Enemies
     ================================================================ */
  function updateEnemies(dt) {
    for (var i = 0; i < level.enemies.length; i++) {
      var e = level.enemies[i];
      if (e.dead) { e.deadT -= dt; continue; }
      if (e.x < camX - 280 || e.x > camX + W + 280) continue;

      e.vy = Math.min(e.vy + GRAV * dt, MAXFALL);

      /* horizontal (clock buff slows enemies) */
      var slowF = (p.buffs && p.buffs.slow > 0) ? 0.35 : 1;
      e.x += e.dir * 68 * slowF * (settings.hard ? 1.35 : 1) * (noviceAssistOn() ? 0.72 : 1) * (casualOn() ? 0.65 : 1) * (normalBoostOn() ? 1.22 : 1) * dt;
      var top = Math.floor((e.y + 4) / TS), bot = Math.floor((e.y + e.h - 2) / TS);
      var r, c, hit;
      if (e.dir > 0) {
        c = Math.floor((e.x + e.w - 1) / TS);
        hit = false;
        for (r = top; r <= bot; r++) { if (enemyBlocked(c, r)) { hit = true; break; } }
        if (hit) { e.x = c * TS - e.w; e.dir = -1; }
      } else {
        c = Math.floor(e.x / TS);
        hit = false;
        for (r = top; r <= bot; r++) { if (enemyBlocked(c, r)) { hit = true; break; } }
        if (hit) { e.x = (c + 1) * TS; e.dir = 1; }
      }

      /* vertical */
      e.y += e.vy * dt;
      var l = Math.floor((e.x + 3) / TS), rt = Math.floor((e.x + e.w - 4) / TS);
      if (e.vy > 0) {
        var br = Math.floor((e.y + e.h - 1) / TS);
        for (c = l; c <= rt; c++) {
          if (isSolid(c, br)) { e.y = br * TS - e.h; e.vy = 0; break; }
        }
      }

      /* turn around at ledges */
      if (e.vy === 0) {
        var footCol = Math.floor((e.x + (e.dir > 0 ? e.w + 2 : -2)) / TS);
        var rowBelow = Math.floor((e.y + e.h + 4) / TS);
        if (!enemyBlocked(footCol, rowBelow)) e.dir *= -1;
      }

      if (e.y > H + 160) { e.dead = true; e.deadT = 0; continue; }

      /* collide with player */
      if (state === 'playing' && overlap(p, e)) {
        var emult = (p.buffs && p.buffs.x2 > 0) ? 2 : 1;
        if (p.buffs.star > 0 || p.buffs.giant > 0) {
          e.dead = true;
          e.deadT = 0.5;
          var scm = bumpCombo();
          var spts = Math.round(200 * emult * scm);
          score += spts;
          addFloat(e.x + e.w / 2, e.y, '+' + spts + (scm > 1 ? ' ×' + scm.toFixed(1) : ''));
          puff(e.x + e.w / 2, e.y + e.h / 2, 'rgba(255,230,150,.95)');
          sfx('stomp');
          updateHUD();
        } else {
          var pBottom = p.y + p.h;
          var stompWin = noviceAssistOn() ? 46 : 26;
          if (p.vy > 0 && pBottom - e.y < stompWin) {
            e.dead = true;
            e.deadT = 0.5;
            p.vy = keys.jump ? -800 : (noviceAssistOn() ? -660 : -540);
            if (noviceAssistOn()) p.invuln = Math.max(p.invuln, 0.9);
            var tcm = bumpCombo();
            var tpts = Math.round(200 * emult * tcm);
            score += tpts;
            addFloat(e.x + e.w / 2, e.y, '+' + tpts + (tcm > 1 ? ' ×' + tcm.toFixed(1) : ''));
            puff(e.x + e.w / 2, e.y + e.h / 2, 'rgba(230,190,140,.9)');
            sfx('stomp');
            updateHUD();
          } else {
            hitPlayer();
            return;
          }
        }
      }
      if (duoOn() && p2 && state === 'playing' && !e.dead && overlap(p2, e)) {
        if (p2.invuln <= 0) {
          if (p2.vy > 0 && (p2.y + p2.h) - e.y < 36) {
            e.dead = true;
            e.deadT = 0.5;
            p2.vy = keys2.jump ? -800 : -560;
            p2.airJumps = 1;
            var e2cm = bumpCombo();
            var e2pts = Math.round(200 * e2cm);
            score2 += e2pts;
            addFloat(e.x + e.w / 2, e.y, '+' + e2pts);
            puff(e.x + e.w / 2, e.y + e.h / 2, 'rgba(230,190,140,.9)');
            sfx('stomp');
            updateHUD();
          } else {
            hurtP2();
            if (state !== 'playing') return;
          }
        }
      }
    }
    /* drop finished corpses */
    for (var j = level.enemies.length - 1; j >= 0; j--) {
      if (level.enemies[j].dead && level.enemies[j].deadT <= 0) level.enemies.splice(j, 1);
    }
  }

  function overlap(a, b) {
    return a.x + a.w - 3 > b.x + 2 && a.x + 3 < b.x + b.w - 2 &&
           a.y + a.h - 2 > b.y + 2 && a.y + 2 < b.y + b.h - 2;
  }

  /* ================================================================
     Rewards & buffs
     ================================================================ */
  function spawnRewardItem(kind, x, y) {
    items.push({
      kind: kind, x: x, y: y, w: 30, h: 30,
      vx: (Math.random() < 0.5 ? -1 : 1) * 46,
      vy: -430, t: 0
    });
    ringPuff(x + 15, y + 30);
  }

  function updateItems(dt) {
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.t += dt;
      it.vy = Math.min(it.vy + 1700 * dt, 900);
      it.x += it.vx * dt;
      it.y += it.vy * dt;

      var top = Math.floor((it.y + 4) / TS), bot = Math.floor((it.y + it.h - 2) / TS);
      var rr;
      if (it.vx > 0) {
        var cr = Math.floor((it.x + it.w - 1) / TS);
        for (rr = top; rr <= bot; rr++) if (isSolid(cr, rr)) { it.x = cr * TS - it.w; it.vx = 0; break; }
      } else if (it.vx < 0) {
        var cl = Math.floor(it.x / TS);
        for (rr = top; rr <= bot; rr++) if (isSolid(cl, rr)) { it.x = (cl + 1) * TS; it.vx = 0; break; }
      }

      if (it.vy > 0) {
        var l = Math.floor((it.x + 4) / TS), rt = Math.floor((it.x + it.w - 5) / TS);
        var br = Math.floor((it.y + it.h - 1) / TS);
        for (rr = l; rr <= rt; rr++) {
          if (isSolid(rr, br)) { it.y = br * TS - it.h; it.vy = 0; it.vx = 0; break; }
        }
      }

      if (it.y > H + 220) { items.splice(i, 1); continue; }

      if (state === 'playing' && overlap(p, it)) {
        applyReward(it.kind, it.x + it.w / 2, it.y);
        items.splice(i, 1);
      }
    }
  }

  function applyTrap(kind, x, y) {
    if (p.buffs.star > 0) {
      addFloat(x, y - 10, '无敌免疫!', '#ffe9a6');
      sfx('shield');
      ringPuff(x, y + 10);
      return;
    }
    if (kind === 'blind') {
      p.buffs.blind = Math.max(p.buffs.blind, 8);
      addFloat(x, y - 10, '失明 8s!', '#d8b8ff');
      sfx('trap');
      ringPuff(x, y + 10);
    } else if (kind === 'hurt') {
      if (p.buffs.shield) {
        p.buffs.shield = false;
        p.invuln = 1.3;
        sfx('shieldbreak');
        addFloat(x, y - 10, '护盾抵挡!', '#9ae0ff');
        ringPuff(x, y + 10);
      } else {
        lives--;
        damageCount++;
        comboCount = 0;
        comboT = 0;
        updateHUD();
        hurtFlash = 0.55;
        shakeT = 0.32;
        shakeMag = 9;
        sfx('hurt');
        addFloat(x, y - 10, '掉血 -1♥', '#ff9aa8');
        if (lives <= 0) {
          state = 'gameover';
          stopBgm();
          sfx('over');
          showGameOver();
        }
      }
    } else if (kind === 'invert') {
      p.buffs.invert = Math.max(p.buffs.invert, 8);
      addFloat(x, y - 10, '反向操作 8s!', '#ffc49a');
      sfx('trap');
      ringPuff(x, y + 10);
    } else if (kind === 'slip') {
      p.buffs.slip = Math.max(p.buffs.slip, 8);
      addFloat(x, y - 10, '脚滑 8s!', '#b8ecff');
      sfx('trap');
      ringPuff(x, y + 10);
    } else if (kind === 'heavy') {
      p.buffs.heavy = Math.max(p.buffs.heavy, 8);
      addFloat(x, y - 10, '变重 8s!', '#e0d0c0');
      sfx('trap');
      ringPuff(x, y + 10);
    } else if (kind === 'broke') {
      var lostC = Math.min(coins, 5);
      var lostS = Math.min(score, 300);
      coins -= lostC;
      score -= lostS;
      addFloat(x, y - 10, '破财 -' + lostC + '金币 -' + lostS + '分', '#ffd0a0');
      sfx('broke');
      updateHUD();
    }
    updateBuffHud();
  }

  function applyReward(kind, x, y) {
    if (TRAP_REWARDS.indexOf(kind) !== -1) {
      applyTrap(kind, x, y);
      return;
    }
    rewardPickCount++;
    if (rewardPickCount >= 5) unlockAch('reward_10');
    var mult = (p.buffs && p.buffs.x2 > 0) ? 2 : 1;
    if (kind === 'star') {
      p.buffs.star = Math.max(p.buffs.star, 8);
      addFloat(x, y - 10, '无敌 8s');
      sfx('reward');
      sparkle(x, y);
    } else if (kind === 'shield') {
      p.buffs.shield = true;
      addFloat(x, y - 10, '护盾护体!');
      sfx('shield');
      ringPuff(x, y + 14);
    } else if (kind === 'bolt') {
      p.buffs.bolt = Math.max(p.buffs.bolt, 8);
      addFloat(x, y - 10, '疾风 8s');
      sfx('reward');
      sparkle(x, y);
    } else if (kind === 'magnet') {
      p.buffs.magnet = Math.max(p.buffs.magnet, 8);
      addFloat(x, y - 10, '磁铁 8s');
      sfx('reward');
      sparkle(x, y);
    } else if (kind === 'blind') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.92, 0, Math.PI * 2);
      ctx.fillStyle = '#2f2148';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#7a5bb8';
      ctx.stroke();
      ctx.fillStyle = '#b79aff';
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.42, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#221636';
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff5a70';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.66, sz * 0.6);
      ctx.lineTo(sz * 0.66, -sz * 0.6);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'hurt') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#c8323e';
      ctx.beginPath();
      ctx.arc(-sz * 0.38, -sz * 0.18, sz * 0.45, 0, Math.PI * 2);
      ctx.arc(sz * 0.38, -sz * 0.18, sz * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-sz * 0.8, 0.02);
      ctx.lineTo(sz * 0.8, 0.02);
      ctx.lineTo(0, sz * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffe1c4';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.55);
      ctx.lineTo(-sz * 0.14, -sz * 0.1);
      ctx.lineTo(sz * 0.16, sz * 0.06);
      ctx.lineTo(0, sz * 0.5);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'invert') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#e8762e';
      ctx.fillRect(-sz * 0.92, -sz * 0.7, sz * 1.84, sz * 1.4);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#7a3208';
      ctx.strokeRect(-sz * 0.92, -sz * 0.7, sz * 1.84, sz * 1.4);
      ctx.fillStyle = '#fff4e0';
      ctx.fillRect(-sz * 0.55, -sz * 0.12, sz * 0.95, sz * 0.24);
      ctx.beginPath();
      ctx.moveTo(-sz * 0.82, 0);
      ctx.lineTo(-sz * 0.42, -sz * 0.34);
      ctx.lineTo(-sz * 0.42, sz * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-sz * 0.4, sz * 0.34, sz * 0.95, sz * 0.24);
      ctx.beginPath();
      ctx.moveTo(sz * 0.82, sz * 0.46);
      ctx.lineTo(sz * 0.42, sz * 0.12);
      ctx.lineTo(sz * 0.42, sz * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (kind === 'slip') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#9fe4ff';
      ctx.fillRect(-sz * 0.8, -sz * 0.8, sz * 1.6, sz * 1.6);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#2f86b8';
      ctx.strokeRect(-sz * 0.8, -sz * 0.8, sz * 1.6, sz * 1.6);
      ctx.fillStyle = 'rgba(255,255,255,.78)';
      ctx.fillRect(-sz * 0.55, -sz * 0.62, sz * 0.4, sz * 0.14);
      ctx.fillRect(-sz * 0.55, -sz * 0.34, sz * 0.8, sz * 0.1);
      ctx.restore();
    } else if (kind === 'heavy') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#7a6250';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -sz * 0.5, sz * 0.34, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#6a5544';
      ctx.beginPath();
      ctx.moveTo(-sz * 0.55, -sz * 0.42);
      ctx.lineTo(sz * 0.55, -sz * 0.42);
      ctx.lineTo(sz * 0.88, sz * 0.72);
      ctx.lineTo(-sz * 0.88, sz * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a08a76';
      ctx.fillRect(-sz * 0.5, -sz * 0.3, sz * 0.45, sz * 0.14);
      ctx.restore();
    } else if (kind === 'broke') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = '#6a3f8a';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#3a1f52';
      ctx.stroke();
      ctx.fillStyle = '#c9a0e8';
      ctx.fillRect(-sz * 0.42, -sz * 0.14, sz * 0.84, sz * 0.2);
      ctx.strokeStyle = '#f0dcff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sz * 0.16, -sz * 0.9);
      ctx.lineTo(-sz * 0.1, -sz * 0.34);
      ctx.lineTo(sz * 0.16, -sz * 0.02);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'clock') {
      p.buffs.slow = Math.max(p.buffs.slow, 8);
      addFloat(x, y - 10, '慢动作 8s');
      sfx('shield');
      sparkle(x, y);
    } else if (kind === 'x2') {
      p.buffs.x2 = Math.max(p.buffs.x2, 10);
      addFloat(x, y - 10, '双倍 10s');
      sfx('reward');
      sparkle(x, y);
    } else if (kind === 'giant') {
      p.buffs.giant = Math.max(p.buffs.giant, 8);
      addFloat(x, y - 10, '巨大化 8s');
      sfx('shield');
      ringPuff(x, y + 10);
    } else if (kind === 'heart') {
      lives = Math.min(5, lives + 1);
      addFloat(x, y - 10, '+1 生命');
      sfx('life');
      updateHUD();
      sparkle(x, y);
    } else if (kind === 'gem') {
      score += 1000 * mult;
      gainCoins(3 * mult);
      addFloat(x, y - 10, '+' + (1000 * mult));
      sfx('coin');
      updateHUD();
      sparkle(x, y);
    } else if (kind === 'chest') {
      gainCoins(25 * mult);
      score += 2000 * mult;
      addFloat(x, y - 16, '宝箱! +' + (25 * mult) + ' 金币');
      sfx('chest');
      for (var i = 0; i < 12; i++) coinPop(x + (Math.random() - 0.5) * 50, y + 10);
      updateHUD();
    }
    updateBuffHud();
  }

  function collectStarCoin(c, r, who) {
    level.grid[r][c] = ' ';
    var slot = 0;
    for (var i = 0; i < level.starList.length; i++) {
      if (level.starList[i].c === c && level.starList[i].r === r) { slot = i; break; }
    }
    if (currentLevel < saveData.stars.length) {
      saveData.stars[currentLevel] = (saveData.stars[currentLevel] | 0) | (1 << slot);
      persistSave();
    }
    if (totalStarCoins() >= 10) unlockAch('star_10');
    if (xianxiaOn()) addCultivation(12);
    var mult = (p.buffs && p.buffs.x2 > 0) ? 2 : 1;
    if (who === 'p2') score2 += 500 * mult;
    else score += 500 * mult;
    addFloat(c * TS + TS / 2, r * TS, '星币 +' + (500 * mult));
    sparkle(c * TS + TS / 2, r * TS + TS / 2);
    for (var k = 0; k < 10; k++) {
      particles.push({
        x: c * TS + TS / 2, y: r * TS + TS / 2,
        vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220 - 50,
        g: 140, life: 0.6, max: 0.6, size: 3.2,
        color: '#ffe9a6', kind: 'dot'
      });
    }
    sfx('starcoin');
    updateHUD();
  }

  function magnetCollect() {
    var mrad = 0;
    if (p.buffs.magnet > 0) mrad = 185;
    else if (perkActive('perk_magnet')) mrad = 120;
    if (mrad <= 0) return;
    var mult = (p.buffs && p.buffs.x2 > 0) ? 2 : 1;
    var pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
    var c0 = Math.max(0, Math.floor((pcx - mrad) / TS));
    var c1 = Math.min(level.width - 1, Math.floor((pcx + mrad) / TS));
    var r0 = Math.max(0, Math.floor((pcy - mrad) / TS));
    var r1 = Math.min(ROWS - 1, Math.floor((pcy + mrad) / TS));
    var got = false;
    for (var r = r0; r <= r1; r++) {
      for (var c = c0; c <= c1; c++) {
        if (level.grid[r][c] !== 'C') continue;
        var dx = c * TS + TS / 2 - pcx, dy = r * TS + TS / 2 - pcy;
        if (dx * dx + dy * dy > mrad * mrad) continue;
        level.grid[r][c] = ' ';
        gainCoins(mult);
        var mcm = bumpCombo();
        var mpts = Math.round(100 * mult * mcm);
        score += mpts;
        sparkle(c * TS + TS / 2, r * TS + TS / 2);
        addFloat(c * TS + TS / 2, r * TS + 4, '+' + mpts + (mcm > 1 ? ' ×' + mcm.toFixed(1) : ''));
        got = true;
      }
    }
    if (got) {
      sfx('coin');
      updateHUD();
    }
  }

  function spawnTrailFx() {
    var trail = settings.trail;
    if (!trail || trail === 'none') return;
    var moving = Math.abs(p.vx) > 50 || !p.onGround;
    if (!moving) return;
    var tx = p.x + p.w / 2 - p.facing * 8;
    var ty = p.y + p.h - 8 - Math.random() * 6;
    if (trail === 'stardust') {
      if (Math.random() < 0.45) particles.push({ x: tx + (Math.random() - 0.5) * 10, y: ty, vx: -p.facing * 20 + (Math.random() - 0.5) * 20, vy: -10 - Math.random() * 25, g: 30, life: 0.5, max: 0.5, size: 2.6, color: 'rgba(255, 246, 214, .95)', kind: 'dot' });
    } else if (trail === 'rainbow') {
      if (Math.random() < 0.6) particles.push({ x: tx, y: ty, vx: -p.facing * 25 + (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, g: 0, life: 0.55, max: 0.55, size: 3.6, color: 'hsl(' + (Math.floor(levelTime * 360 + Math.random() * 60) % 360) + ', 100%, 68%)', kind: 'dot' });
    } else if (trail === 'fire') {
      if (Math.random() < 0.55) particles.push({ x: tx + (Math.random() - 0.5) * 10, y: ty, vx: (Math.random() - 0.5) * 30, vy: 30 + Math.random() * 60, g: -60, life: 0.45, max: 0.45, size: 3.4, color: Math.random() < 0.5 ? '#ffb43c' : '#ff6a3c', kind: 'dot' });
    } else if (trail === 'sakura') {
      if (Math.random() < 0.5) particles.push({ x: tx + (Math.random() - 0.5) * 14, y: ty, vx: -p.facing * 18 + (Math.random() - 0.5) * 50, vy: -14 + Math.random() * 28, g: 22, life: 0.7, max: 0.7, size: 4.2, color: Math.random() < 0.5 ? '#ffb8d0' : '#ff8fbc', kind: 'dot' });
    } else if (trail === 'thunder') {
      if (Math.random() < 0.45) particles.push({ x: tx + (Math.random() - 0.5) * 8, y: ty, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 70, g: 0, life: 0.22, max: 0.22, size: 3.0, color: Math.random() < 0.5 ? '#8fe6ff' : '#fff27a', kind: 'dot' });
    }
  }

  /* --- companion star pet "小星": orbits the hero and collects nearby coins --- */
  function petPosition(t) {
    return {
      x: p.x + p.w / 2 + Math.cos(t * 2.4 + 0.6) * 32,
      y: p.y + p.h / 2 - 14 + Math.sin(t * 2.4 + 0.6) * 10
    };
  }
  function petCollect() {
    var pos = petPosition(levelTime);
    if (Math.random() < 0.1) {
      particles.push({ x: pos.x, y: pos.y, vx: (Math.random() - 0.5) * 20, vy: 22, g: 0, life: 0.36, max: 0.36, size: 2.4, color: 'rgba(255, 236, 150, .8)', kind: 'dot' });
    }
    var c = Math.floor(pos.x / TS), r = Math.floor(pos.y / TS);
    if (c < 0 || c >= level.width || r < 0 || r >= ROWS) return;
    if (level.grid[r][c] !== 'C') return;
    var mult = (p.buffs && p.buffs.x2 > 0) ? 2 : 1;
    level.grid[r][c] = ' ';
    gainCoins(mult);
    var pcm = bumpCombo();
    score += Math.round(100 * mult * pcm);
    sparkle(pos.x, pos.y);
    if (petSfxCd <= 0) { sfx('coin'); petSfxCd = 0.25; }
    updateHUD();
  }

  /* --- moving platforms --- */
  function updatePlatforms(dt) {
    for (var i = 0; i < level.plats.length; i++) {
      var pl = level.plats[i];
      pl.ph += dt * pl.spd;
      var off = Math.sin(pl.ph) * pl.range;
      if (pl.axis === 'y') {
        var ny = pl.y0 + off;
        pl.dy = ny - pl.y;
        pl.dx = 0;
        pl.y = ny;
      } else {
        var nx = pl.x0 + off;
        pl.dx = nx - pl.x;
        pl.dy = 0;
        pl.x = nx;
      }
    }
  }

  /* --- boss: King Goomba (final level) --- */
  function updateBoss(dt) {
    var b = level.boss;
    if (!b) return;
    if (b.dead) {
      if (b.deadT > 0) b.deadT -= dt;
      if (b.deadT <= 0 && level.bossQueue && (level.bossIdx | 0) + 1 < level.bossQueue.length) {
        level.bossIdx = (level.bossIdx | 0) + 1;
        var nb = level.bossQueue[level.bossIdx];
        level.boss = nb;
        bossHazards.length = 0;
        addFloat(nb.x + nb.w / 2, nb.y - 30, '更强的守关者出现了!', '#ffb0a8');
      }
      return;
    }
    if (!b.active) {
      if (p.x + p.w > b.x - 430) {
        b.active = true;
        bossIntro = { t: 0, dur: 2.7, landed: false };
        keys.left = false;
        keys.right = false;
        keys.jump = false;
        p.vx = 0;
      }
      return;
    }
    if (b.hurtT > 0) b.hurtT -= dt;
    if (b.stunT > 0) b.stunT -= dt;
    if (!b.skills) b.skills = ['charge'];
    if (b.skillCd == null) b.skillCd = 2.4;
    var mult = (p.buffs && p.buffs.x2 > 0) ? 2 : 1;

    /* ---------- charging dash ---------- */
    if (b.dashT > 0) {
      b.dashT -= dt;
      b.x += b.dashDir * 430 * (b.speedMul || 1) * dt;
      b.vx = 0;
      if (b.x <= b.xMin + 1 || b.x + b.w >= b.xMax - 1) {
        b.x = (b.x <= b.xMin + 1) ? b.xMin : b.xMax - b.w;
        b.dashT = 0;
        b.stunT = 1.8;
        b.skillCd = 2.6;
        shakeT = 0.38;
        shakeMag = 10;
        sfx('bossHit');
        addFloat(b.x + b.w / 2, b.y - 26, '撞墙晕了! -1 血', '#ffe28a');
        /* death method: bait the dash into the arena wall */
        applyBossDamage(b, mult, false);
        if (b.dead) return;
      }
    } else if (b.stunT > 0) {
      /* dizzy: no attacks */
      b.vx *= Math.max(0, 1 - dt * 8);
      b.x = Math.max(b.xMin, Math.min(b.xMax - b.w, b.x + b.vx * dt));
    } else {
      /* normal hopper AI */
      b.hopT -= dt;
      if (b.onGround && b.hopT <= 0) {
        b.dir = (p.x + p.w / 2 < b.x + b.w / 2) ? -1 : 1;
        b.vx = b.dir * 105 * (b.speedMul || 1);
        b.vy = -560 * Math.min(1.12, (b.speedMul || 1));
        b.onGround = false;
        b.hopT = 1.2 / (b.speedMul || 1);
      }
      if (b.onGround) b.vx *= Math.max(0, 1 - dt * 6);
      b.x += b.vx * dt;
      if (b.x < b.xMin) { b.x = b.xMin; b.vx = 0; }
      if (b.x + b.w > b.xMax) { b.x = b.xMax - b.w; b.vx = 0; }

      /* boss skills */
      b.skillCd -= dt;
      if (b.skillCd <= 0 && b.onGround) {
        castBossSkill(b);
        b.skillCd = ((b.hp <= 1 ? 2.0 : 2.7) + Math.random() * 0.8) / (b.speedMul || 1);
      }
    }

    /* ---------- gravity + ground ---------- */
    if (b.dashT <= 0) {
      b.vy = Math.min(b.vy + GRAV * dt, MAXFALL);
      b.y += b.vy * dt;
      var l = Math.floor((b.x + 8) / TS), rt = Math.floor((b.x + b.w - 9) / TS);
      if (b.vy > 0) {
        var br = Math.floor((b.y + b.h - 1) / TS);
        for (var c = l; c <= rt; c++) {
          if (isSolid(c, br)) {
            var hardLand = b.vy > 600;
            b.y = br * TS - b.h;
            b.vy = 0;
            b.onGround = true;
            if (b.slamPending && hardLand) {
              b.slamPending = false;
              bossShockwave(b);
            }
            break;
          }
        }
      }
    }

    /* ---------- player collision: many ways to hurt the boss ---------- */
    if (overlap(p, b)) {
      var stomp = p.vy > 0 && (p.y + p.h - b.y) < (b.scale > 3.1 ? 40 : 34);
      var powerHit = p.buffs.star > 0 || p.buffs.giant > 0;
      var stunned = b.stunT > 0;
      if ((stomp || powerHit || stunned) && b.hurtT <= 0) {
        if (stomp) p.vy = keys.jump ? -840 : -640;
        else if (stunned && !powerHit) p.vy = -520;
        applyBossDamage(b, mult, true);
        if (b.dead) return;
      } else if (b.hurtT <= 0) {
        if (p.buffs.shield) {
          /* death method: shield parry */
          p.buffs.shield = false;
          p.invuln = Math.max(p.invuln, 1.3);
          sfx('shieldbreak');
          addFloat(p.x + p.w / 2, p.y - 6, '盾反!', '#9ae0ff');
          ringPuff(p.x + p.w / 2, p.y + p.h / 2);
          updateBuffHud();
          applyBossDamage(b, mult, false);
          if (b.dead) return;
        } else {
          hitPlayer();
          return;
        }
      }
    }
    if (duoOn() && p2 && state === 'playing' && b.hurtT <= 0 && overlap(p2, b)) {
      var stomp2 = p2.vy > 0 && (p2.y + p2.h - b.y) < 40;
      if (stomp2 || b.stunT > 0) {
        if (stomp2) p2.vy = keys2.jump ? -840 : -640;
        else p2.vy = -520;
        applyBossDamage(b, 1, true, 'p2');
        if (b.dead) return;
      } else if (p2.invuln <= 0) {
        hurtP2();
        if (state !== 'playing') return;
      }
    }
  }

  function applyBossDamage(b, mult, fromAttack, who) {
    b.hp--;
    b.hurtT = 1.1;
    if (xianxiaOn()) addCultivation(25);
    var bpts;
    if (fromAttack) {
      var bcm = bumpCombo();
      bpts = Math.round(500 * mult * bcm);
      addFloat(b.x + b.w / 2, b.y - 6, '+' + bpts + (bcm > 1 ? ' ×' + bcm.toFixed(1) : ''));
    } else {
      bpts = 300 * mult;
      addFloat(b.x + b.w / 2, b.y - 6, '+' + bpts);
    }
    if (who === 'p2') score2 += bpts;
    else score += bpts;
    puff(b.x + b.w / 2, b.y + 10, 'rgba(255, 220, 150, .95)');
    shakeT = 0.25;
    shakeMag = 6;
    if (b.hp <= 0) {
      b.dead = true;
      b.deadT = 0.9;
      b.dashT = 0;
      b.stunT = 0;
      bossHazards.length = 0;
      var brew = b.reward || 2000;
      if (who === 'p2') score2 += brew;
      else score += brew;
      addFloat(b.x + b.w / 2, b.y - 20, '击败' + b.name + '! +' + brew);
      if (b.final && !saveData.boss) {
        saveData.boss = true;
        saveData.bonusStars = (saveData.bonusStars | 0) + 2;
        persistSave();
        addFloat(b.x + b.w / 2, b.y - 42, '蘑菇王掉落 2★ 商店币!');
      }
      sfx('bossDown');
      unlockAch('boss_first');
      if (xianxiaOn()) {
        addCultivation(80);
        addFloat(b.x + b.w / 2, b.y - 54, '吞噬魔气 · 灵气 +80', '#e2c8ff');
      }
      /* themed death burst */
      var pal = bossPalette(b, levelTime);
      var cols = [pal.M, pal.N, pal.F, '#ffd35a'];
      for (var i = 0; i < 16; i++) {
        var ang = Math.random() * Math.PI * 2;
        var sp = 80 + Math.random() * 190;
        particles.push({
          x: b.x + b.w / 2, y: b.y + b.h / 2,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 80,
          g: 260, life: 0.7, max: 0.7, size: 4 + Math.random() * 4,
          color: cols[i % cols.length], kind: 'dot'
        });
      }
      for (var j = 0; j < 14; j++) coinPop(b.x + b.w / 2 + (Math.random() - 0.5) * 40, b.y + 10);
      updateHUD();
    } else {
      sfx('bossHit');
      updateHUD();
    }
  }

  function castBossSkill(b) {
    var list = b.skills || [];
    if (!list.length) return;
    var pick = list[Math.floor(Math.random() * list.length)];
    if (b.lastSkill === pick && list.length > 1) {
      pick = list[(list.indexOf(pick) + 1) % list.length];
    }
    b.lastSkill = pick;
    var pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
    var bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
    if (pick === 'charge') {
      b.dashDir = pcx < bcx ? -1 : 1;
      b.dashT = 0.95;
      b.stunT = 0;
      b.vy = -140;
      b.onGround = false;
      addFloat(b.x + b.w / 2, b.y - 24, '冲撞!', '#ffb0a8');
      sfx('bosscast');
    } else if (pick === 'slam') {
      b.vy = -900;
      b.onGround = false;
      b.slamPending = true;
      addFloat(b.x + b.w / 2, b.y - 24, '泰山压顶!', '#ffb0a8');
      sfx('bosscast');
    } else if (pick === 'fire') {
      addFloat(b.x + b.w / 2, b.y - 24, '吐火球!', '#ffb07a');
      sfx('bosscast');
      for (var i = 0; i < 2; i++) {
        var dx = pcx - bcx;
        var dy = (pcy - 10) - (b.y + 18);
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var sp = 245 + i * 32;
        bossHazards.push({
          kind: 'fire', x: bcx, y: b.y + 18,
          vx: dx / len * sp, vy: dy / len * sp - 90,
          w: 18, h: 18, life: 3.4
        });
      }
    } else if (pick === 'ice') {
      addFloat(b.x + b.w / 2, b.y - 24, '冰锥射击!', '#bfe9ff');
      sfx('bosscast');
      var idir = pcx < bcx ? -1 : 1;
      for (var k = -1; k <= 1; k++) {
        bossHazards.push({ kind: 'ice', x: bcx, y: bcy - 4, vx: idir * 300, vy: k * 80, w: 18, h: 16, life: 2.6 });
      }
    } else if (pick === 'rocks') {
      addFloat(b.x + b.w / 2, b.y - 24, '落石警告!', '#ffe28a');
      sfx('bosscast');
      for (var r = 0; r < 3; r++) {
        var rx = Math.max(b.xMin + 12, Math.min(b.xMax + 20, p.x + p.w / 2 + (r - 1) * 62));
        bossHazards.push({ kind: 'rock', x: rx, y: -30, vx: 0, vy: 0, w: 26, h: 26, life: 4, warn: 0.72 + r * 0.12 });
      }
    } else if (pick === 'summon') {
      if (level.enemies.length < 7) {
        addFloat(b.x + b.w / 2, b.y - 24, '召唤小蘑菇!', '#b8ffca');
        sfx('bosscast');
        for (var s = 0; s < 2; s++) {
          var ex = s === 0 ? Math.max(b.xMin, b.x - 70) : Math.min(b.xMax - 32, b.x + b.w + 40);
          puff(ex + 16, 12 * TS - 20, 'rgba(230, 190, 140, .9)');
          level.enemies.push({ x: ex, y: 12 * TS - 32, w: 32, h: 32, dir: pcx < ex ? -1 : 1, vy: 0, dead: false, deadT: 0 });
        }
        shakeT = Math.max(shakeT, 0.15);
        shakeMag = Math.max(shakeMag, 4);
      }
    } else if (pick === 'teleport') {
      puff(b.x + b.w / 2, b.y + b.h / 2, 'rgba(190, 160, 255, .9)');
      var goRight = pcx < bcx;
      b.x = goRight ? (b.xMax - b.w - 12) : (b.xMin + 12);
      b.vx = 0;
      b.vy = 0;
      b.y = 12 * TS - b.h;
      b.onGround = true;
      puff(b.x + b.w / 2, b.y + b.h / 2, 'rgba(190, 160, 255, .9)');
      addFloat(b.x + b.w / 2, b.y - 24, '闪现!', '#d8b8ff');
      sfx('bosscast');
    }
  }

  function bossShockwave(b) {
    var gy = 12 * TS;
    shakeT = 0.32;
    shakeMag = 9;
    sfx('bossHit');
    addFloat(b.x + b.w / 2, b.y - 20, '震地冲击波!', '#ffd76a');
    bossHazards.push({ kind: 'shock', x: b.x + b.w / 2 - 12, y: gy - 22, vx: -300, vy: 0, w: 24, h: 22, life: 2.2 });
    bossHazards.push({ kind: 'shock', x: b.x + b.w / 2 - 12, y: gy - 22, vx: 300, vy: 0, w: 24, h: 22, life: 2.2 });
    for (var i = 0; i < 6; i++) puff(b.x + Math.random() * b.w, gy - 6, 'rgba(215, 195, 170, .9)');
  }

  function updateBossHazards(dt) {
    for (var i = bossHazards.length - 1; i >= 0; i--) {
      var h = bossHazards[i];
      if (h.kind === 'rock' && h.warn > 0) {
        h.warn -= dt;
        if (h.warn <= 0) h.vy = 520;
        continue;
      }
      h.life -= dt;
      if (h.kind === 'rock') {
        h.vy += 900 * dt;
        h.y += h.vy * dt;
        if (h.y >= 12 * TS - 16 || h.life <= 0) {
          puff(h.x, 12 * TS - 10, 'rgba(210, 190, 160, .9)');
          shakeT = Math.max(shakeT, 0.15);
          shakeMag = Math.max(shakeMag, 4);
          bossHazards.splice(i, 1);
          continue;
        }
      } else if (h.kind === 'fire') {
        h.vy += 180 * dt;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (h.life <= 0 || h.y > 12 * TS - 4 || h.y < 30) {
          puff(h.x, Math.max(40, Math.min(h.y, 12 * TS - 6)), 'rgba(255, 150, 80, .8)');
          bossHazards.splice(i, 1);
          continue;
        }
      } else if (h.kind === 'ice') {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (h.life <= 0 || h.y > 12 * TS - 6 || h.y < 20) {
          bossHazards.splice(i, 1);
          continue;
        }
      } else {
        h.x += h.vx * dt;
        if (h.life <= 0 || h.x < -40 || h.x > level.width * TS + 40) {
          bossHazards.splice(i, 1);
          continue;
        }
      }
      if (state === 'playing' && p.invuln <= 0 && p.buffs.star <= 0) {
        var hx, hy, hw, hh;
        if (h.kind === 'rock') { hx = h.x - 14; hy = h.y - 14; hw = 28; hh = 28; }
        else if (h.kind === 'shock') { hx = h.x; hy = h.y; hw = 24; hh = 22; }
        else { hx = h.x - 9; hy = h.y - 9; hw = 18; hh = 18; }
        if (p.x + p.w > hx && p.x < hx + hw && p.y + p.h > hy && p.y < hy + hh) {
          bossHazards.splice(i, 1);
          hitPlayer();
          return;
        }
      }
      if (duoOn() && p2 && state === 'playing' && p2.invuln <= 0) {
        var hx2, hy2, hw2, hh2;
        if (h.kind === 'rock') { hx2 = h.x - 14; hy2 = h.y - 14; hw2 = 28; hh2 = 28; }
        else if (h.kind === 'shock') { hx2 = h.x; hy2 = h.y; hw2 = 24; hh2 = 22; }
        else { hx2 = h.x - 9; hy2 = h.y - 9; hw2 = 18; hh2 = 18; }
        if (p2.x + p2.w > hx2 && p2.x < hx2 + hw2 && p2.y + p2.h > hy2 && p2.y < hy2 + hh2) {
          bossHazards.splice(i, 1);
          hurtP2();
          if (state !== 'playing') return;
        }
      }
    }
  }

  function drawBossHazards(t) {
    for (var i = 0; i < bossHazards.length; i++) {
      var h = bossHazards[i];
      if (h.kind === 'rock' && h.warn > 0) {
        var a = 0.35 + 0.35 * Math.sin(t * 18);
        fillSnap(h.x - 13, 12 * TS - 5, 26, 5, 'rgba(255, 90, 80, ' + a.toFixed(2) + ')');
        fillSnap(h.x - 2, 12 * TS - 70, 4, 56, 'rgba(255, 120, 100, ' + (a * 0.6).toFixed(2) + ')');
        continue;
      }
      if (h.kind === 'rock') {
        fillSnap(h.x - 13, h.y - 13, 26, 26, '#8f7f6a');
        fillSnap(h.x - 9, h.y - 13, 8, 6, '#b7a68f');
        fillSnap(h.x - 13, h.y + 5, 26, 6, '#6b5c4a');
      } else if (h.kind === 'fire') {
        fillSnap(h.x - 9, h.y - 9, 18, 18, '#ff8a3c');
        fillSnap(h.x - 5, h.y - 9, 10, 10, '#ffe28a');
        fillSnap(h.x - 9, h.y + 3, 18, 5, '#d9481c');
      } else if (h.kind === 'ice') {
        fillSnap(h.x - 9, h.y - 8, 18, 16, '#8fd8ff');
        fillSnap(h.x - 5, h.y - 8, 8, 10, '#e6f8ff');
        fillSnap(h.x - 9, h.y + 4, 18, 4, '#5aaee0');
      } else if (h.kind === 'shock') {
        fillSnap(h.x, h.y, 24, 22, '#ffd35a');
        fillSnap(h.x + 4, h.y + 5, 16, 12, '#fff3c4');
        fillSnap(h.x + (h.vx > 0 ? 18 : 0), h.y + 14, 6, 8, 'rgba(255, 211, 90, .5)');
      }
    }
  }

  function updateBuffHud() {
    var html = '';
    if (p && p.buffs) {
      if (p.buffs.star > 0) html += '<span class="buff-chip b-star">无敌 ' + Math.ceil(p.buffs.star) + 's</span>';
      if (p.buffs.bolt > 0) html += '<span class="buff-chip b-bolt">疾风 ' + Math.ceil(p.buffs.bolt) + 's</span>';
      if (p.buffs.magnet > 0) html += '<span class="buff-chip b-magnet">磁铁 ' + Math.ceil(p.buffs.magnet) + 's</span>';
      if (p.buffs.slow > 0) html += '<span class="buff-chip b-slow">慢动作 ' + Math.ceil(p.buffs.slow) + 's</span>';
      if (p.buffs.x2 > 0) html += '<span class="buff-chip b-x2">双倍 ' + Math.ceil(p.buffs.x2) + 's</span>';
      if (p.buffs.giant > 0) html += '<span class="buff-chip b-giant">巨大 ' + Math.ceil(p.buffs.giant) + 's</span>';
      if (p.buffs.blind > 0) html += '<span class="buff-chip b-blind">失明 ' + Math.ceil(p.buffs.blind) + 's</span>';
      if (p.buffs.invert > 0) html += '<span class="buff-chip b-invert">反向 ' + Math.ceil(p.buffs.invert) + 's</span>';
      if (p.buffs.slip > 0) html += '<span class="buff-chip b-slip">脚滑 ' + Math.ceil(p.buffs.slip) + 's</span>';
      if (p.buffs.heavy > 0) html += '<span class="buff-chip b-heavy">变重 ' + Math.ceil(p.buffs.heavy) + 's</span>';
      if (p.buffs.shield) html += '<span class="buff-chip b-shield">护盾</span>';
    }
    if (html !== lastBuffStr) {
      lastBuffStr = html;
      hudBuffs.innerHTML = html;
    }
  }

  /* ================================================================
     Main update
     ================================================================ */
  function update(dt) {
    /* gift acquisition reveal: freeze the world while showing the animation */
    if (giftReveal) {
      giftReveal.t += dt;
      return;
    }
    /* boss entrance cutscene: frozen world, boss drops from the sky, camera pans in */
    if (bossIntro) {
      bossIntro.t += dt;
      var ib = level.boss;
      if (ib) {
        var baseY = 12 * TS - ib.h;
        if (bossIntro.t < 1.0) {
          var dk = bossIntro.t / 1.0;
          ib.y = -90 + (baseY + 90) * dk * dk;
          ib.vy = 0;
        } else if (bossIntro.t < 1.85) {
          var bk = (bossIntro.t - 1.0) / 0.85;
          ib.y = baseY - Math.abs(Math.sin(bk * Math.PI * 2)) * 40 * (1 - bk * 0.6);
        } else {
          ib.y = baseY;
        }
        if (!bossIntro.landed && bossIntro.t >= 1.0) {
          bossIntro.landed = true;
          shakeT = 0.42;
          shakeMag = 11;
          sfx('bossroar');
          for (var sp = 0; sp < 3; sp++) puff(ib.x + 12 + sp * 16, baseY + ib.h, 'rgba(220, 205, 180, .9)');
        }
        var itcam = ib.x + ib.w / 2 - W * 0.5;
        camX += (itcam - camX) * Math.min(1, dt * 5);
      }
      if (bossIntro.t >= bossIntro.dur) {
        var fb = level.boss;
        if (fb) {
          fb.y = 12 * TS - fb.h;
          fb.vy = 0;
          fb.onGround = true;
          fb.hopT = 0.9;
          fb.vx = 0;
        }
        bossIntro = null;
        lastT = performance.now();
      }
      return;
    }
    /* sleeping at a bed: world pauses for a short dream */
    if (sleepT > 0) {
      sleepT -= dt;
      sleepZTimer -= dt;
      if (sleepZTimer <= 0) {
        sleepZTimer = 0.2;
        floats.push({
          x: p.x + p.w / 2 + (Math.random() - 0.5) * 24,
          y: p.y - 4,
          text: 'Zzz',
          life: 0.85,
          max: 0.85,
          color: '#cfe4ff'
        });
      }
      if (sleepT <= 0) finishSleep();
      return;
    }
    levelTime += dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.flipT > 0) p.flipT -= dt;
    if (duoOn() && p2) {
      updatePlayer2(dt);
      if (state !== 'playing') return;
    }

    /* buffs */
    if (p.buffs.star > 0) {
      p.buffs.star -= dt;
      if (Math.random() < 0.55) {
        var hue = Math.floor(Math.random() * 360);
        particles.push({
          x: p.x + p.w / 2 + (Math.random() - 0.5) * 16,
          y: p.y + p.h / 2 + (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 60 - 20,
          g: 0, life: 0.42, max: 0.42, size: 3.6,
          color: 'hsl(' + hue + ', 100%, 70%)', kind: 'dot'
        });
      }
    }
    if (p.buffs.bolt > 0) {
      p.buffs.bolt -= dt;
      if (Math.random() < 0.4) {
        particles.push({
          x: p.x + p.w / 2 + (Math.random() - 0.5) * 14,
          y: p.y + p.h - Math.random() * 12,
          vx: (Math.random() - 0.5) * 80,
          vy: 40 + Math.random() * 70,
          g: 200, life: 0.26, max: 0.26, size: 2.8,
          color: 'rgba(255, 236, 120, .9)', kind: 'dot'
        });
      }
    }
    if (p.buffs.magnet > 0) p.buffs.magnet -= dt;
    if (p.buffs.slow > 0) p.buffs.slow -= dt;
    if (p.buffs.x2 > 0) p.buffs.x2 -= dt;
    if (p.buffs.giant > 0) p.buffs.giant -= dt;
    if (p.buffs.blind > 0) p.buffs.blind -= dt;
    if (p.buffs.invert > 0) p.buffs.invert -= dt;
    if (p.buffs.slip > 0) p.buffs.slip -= dt;
    if (p.buffs.heavy > 0) p.buffs.heavy -= dt;
    if (petSfxCd > 0) petSfxCd -= dt;
    updatePlatforms(dt);
    if (p.riding) {
      p.x += p.riding.dx;
      p.y += p.riding.dy;
    }
    magnetCollect();
    petCollect();
    spawnTrailFx();
    updateBuffHud();

    /* time attack countdown */
    if (modeUsesTime()) {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        updateModeHud();
        failChallenge('时间到！没能在限定时间内通关', 'timeup');
        return;
      }
      var tsec = Math.ceil(timeLeft);
      if (tsec <= 10 && tsec !== timeWarnSec) {
        timeWarnSec = tsec;
        sfx('tick');
      }
    }
    updateEndless(dt);
    updateModeHud();

    /* horizontal (character + bolt buff aware) */
    var ch = curChar();
    var realmMul = (xianxiaOn() && realmIdx > 0) ? (1 + realmIdx * 0.025) : 1;
    var runMax = MAX_RUN * ch.runMul * (p.buffs.bolt > 0 ? 1.32 : 1) * realmMul;
    var dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (p.buffs.invert > 0) dir = -dir;
    var acc = (p.onGround ? 2200 : 1400) * (0.85 + 0.15 * ch.runMul);
    if (p.buffs.slip > 0) acc *= 0.45;
    if (dir !== 0) {
      p.vx += dir * acc * dt;
      if (p.vx > runMax) p.vx = runMax;
      if (p.vx < -runMax) p.vx = -runMax;
      p.facing = dir;
    } else {
      var fr = (p.onGround ? (p.buffs.slip > 0 ? 240 : 2600) : 520) * dt;
      if (p.vx > 0) p.vx = Math.max(0, p.vx - fr);
      else p.vx = Math.min(0, p.vx + fr);
    }

    /* jump + multi jump */
    if (p.onGround) {
      coyoteT = 0.09;
      p.airJumps = ch.airJumps + (perkActive('perk_jump') ? 1 : 0) + ((xianxiaOn() && realmIdx >= 1) ? 1 : 0);
    } else {
      coyoteT = Math.max(0, coyoteT - dt);
    }
    jumpBufferT = Math.max(0, jumpBufferT - dt);
    var jumpBoost = (p.buffs.bolt > 0 ? 1.08 : 1) * realmMul;
    if (p.buffs.heavy > 0) jumpBoost *= 0.86;
    if (jumpBufferT > 0) {
      if (coyoteT > 0) {
        p.vy = JUMP_V * ch.jumpMul * jumpBoost;
        p.onGround = false;
        coyoteT = 0;
        jumpBufferT = 0;
        sfx('jump');
        puff(p.x + p.w / 2, p.y + p.h, 'rgba(255,255,255,.6)');
      } else if (p.airJumps > 0) {
        p.airJumps--;
        p.vy = DOUBLE_JUMP_V * ch.djMul * jumpBoost;
        jumpBufferT = 0;
        p.flipT = 0.38;
        sfx('djump');
        ringPuff(p.x + p.w / 2, p.y + p.h);
      }
    }

    /* gravity (short hop on release, floaty fall for the princess) */
    var g = (!keys.jump && p.vy < 0) ? GRAV * 2.05 : GRAV;
    if (ch.float && !p.onGround && keys.jump && p.vy > 0) g *= 0.42;
    if (p.buffs.heavy > 0) g *= 1.5;
    p.vy = Math.min(p.vy + g * dt, MAXFALL);

    movePlayerX(dt);
    var prevBottom = p.y + p.h;
    movePlayerY(dt);
    p.riding = null;
    if (p.vy >= 0) {
      for (var pli = 0; pli < level.plats.length; pli++) {
        var pl = level.plats[pli];
        if (p.x + p.w > pl.x + 4 && p.x < pl.x + pl.w - 4) {
          var feet = p.y + p.h;
          if (feet >= pl.y - 2 && feet <= pl.y + 18 && prevBottom <= pl.y + 10) {
            p.y = pl.y - p.h;
            p.vy = 0;
            p.onGround = true;
            p.riding = pl;
          }
        }
      }
    }

    if (p.x < 0) { p.x = 0; p.vx = 0; }
    if (p.onGround && Math.abs(p.vx) > 20) p.walkT += dt * (Math.abs(p.vx) / MAX_RUN);

    checkTiles();
    if (state !== 'playing') return;

    /* novice assist: automatic rescue hop when falling into a pit */
    if (rescueCd > 0) rescueCd -= dt;
    if ((noviceAssistOn() || casualOn()) && rescueCd <= 0 && !p.onGround && p.vy > 260 && p.airJumps <= 0) {
      var rcx = Math.floor((p.x + p.w / 2) / TS);
      var rfoot = Math.floor((p.y + p.h) / TS);
      var solidBelow = false;
      for (var rb = rfoot; rb < ROWS; rb++) {
        if (isSolid(rcx, rb) || isSolid(rcx - 1, rb) || isSolid(rcx + 1, rb)) { solidBelow = true; break; }
      }
      if (!solidBelow) {
        p.vy = -640;
        p.airJumps = 0;
        p.flipT = 0.3;
        rescueCd = 2.4;
        addFloat(p.x + p.w / 2, p.y - 8, casualOn() ? '休闲救场跳!' : '新手救场跳!', '#9ff2b8');
        sfx('djump');
        ringPuff(p.x + p.w / 2, p.y + p.h);
      }
    }

    if (p.y > H + 140) { hitPlayer(true); return; }

    if (flagHintCd > 0) flagHintCd -= dt;
    if (duoOn() && p2 && p2.x + p2.w >= level.flagCol * TS + 14) {
      if (level.boss && !level.boss.dead) {
        if (flagHintCd <= 0) {
          addFloat(p2.x + p2.w / 2, p2.y - 6, '先打败' + (level.boss && level.boss.name ? level.boss.name : '蘑菇王') + '!');
          flagHintCd = 1.6;
        }
      } else {
        if (modeUsesCoins() && levelCoins <= modeCoinTarget()) {
          failChallenge('金币不足：本关只获得 ' + levelCoins + ' 金币，需要超过 ' + modeCoinTarget() + ' 金币');
          return;
        }
        onLevelClear();
        return;
      }
    }
    if (p.x + p.w >= level.flagCol * TS + 14) {
      if (level.boss && !level.boss.dead) {
        if (flagHintCd <= 0) {
          addFloat(p.x + p.w / 2, p.y - 6, '先打败' + (level.boss && level.boss.name ? level.boss.name : '蘑菇王') + '!');
          flagHintCd = 1.6;
        }
      } else if (xianxiaOn() && realmIdx < REALM_NAMES.length - 1) {
        if (flagHintCd <= 0) {
          addFloat(p.x + p.w / 2, p.y - 6, '需修至化神期方可飞升（当前：' + REALM_NAMES[realmIdx] + '）!', '#e2c8ff');
          flagHintCd = 1.6;
        }
      } else {
        if (modeUsesCoins() && levelCoins <= modeCoinTarget()) {
          failChallenge('金币不足：本关只获得 ' + levelCoins + ' 金币，需要超过 ' + modeCoinTarget() + ' 金币');
          return;
        }
        onLevelClear();
        return;
      }
    }

    updateEnemies(dt);
    if (state !== 'playing') return;
    updateItems(dt);
    updateGifts(dt);
    updateBoss(dt);
    if (state !== 'playing') return;
    if (level.boss) {
      updateBossHazards(dt);
      if (state !== 'playing') return;
    }

    if (comboT > 0) {
      comboT -= dt;
      if (comboT <= 0) comboCount = 0;
    }
    updateComboHud();
    curNearBed = nearbyBed();
    syncSleepButton();

    var targetCam;
    if (duoOn() && p2) {
      targetCam = (p.x + p2.x) / 2 + p.w / 2 - W * 0.42;
      var minBoth = Math.min(p.x, p2.x) - 40;
      var maxBoth = Math.max(p.x + p.w, p2.x + p2.w) + 40;
      var wantMin = maxBoth - W;
      if (wantMin <= minBoth && targetCam < wantMin) targetCam = wantMin;
      if (wantMin <= minBoth && targetCam > minBoth) targetCam = minBoth;
    } else {
      targetCam = p.x + p.w / 2 - W * 0.42;
    }
    if (targetCam < 0) targetCam = 0;
    var maxCam = level.width * TS - W;
    if (targetCam > maxCam) targetCam = maxCam;
    camX += (targetCam - camX) * Math.min(1, dt * 9);
  }

  function failChallenge(reason, soundName) {
    if (state !== 'playing') return;
    state = 'gameover';
    stopBgm();
    sfx(soundName || 'fail');
    shakeT = 0.35;
    shakeMag = 8;
    var failNewBest = finalizeRunScore(true);
    updateModeHud();
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">CHALLENGE FAILED</p>' +
        '<h1>挑战失败</h1>' +
        '<p class="sub">' + reason + (failNewBest ? ' · 🏆 新最佳成绩!' : '') + '</p>' +
        '<div class="result-row">' +
          '<div><b>' + lastRunScore + '</b>分数 Score</div>' +
          '<div><b>' + coins + '</b>金币 Coins</div>' +
          goLevelCell +
        '</div>' +
        '<div class="btn-row">' +
          '<button class="big-btn" type="button" data-action="gameover-retry">再试一次 <em>Retry</em></button>' +
          '<button class="ghost-btn" type="button" data-action="title">回到标题 <em>Title</em></button>' +
        '</div>' +
      '</div>'
    );
  }

  /* ================================================================
     Story cutscenes — animated briefing before every level
     ================================================================ */
  var LEVEL_STORIES = [
    { act: '第一幕 · 登场介绍', lines: [
      { who: '旁白', text: '蘑菇王国原本一片祥和，直到有一天——蘑菇王偷走了守护王国的星星，还把这里搅得一团糟！' },
      { who: '红帽小子', text: '别担心，我这就出发！先给新来的冒险者介绍一下我们的伙伴和法宝吧。' },
      { who: '旁白', text: '【角色】红帽小子，跑跳均衡还会二段跳；绿帽路易跳得更高更远，轻松越过深坑；粉裙公主能连跳三次，空中按住跳跃还能漂浮缓降。' },
      { who: '旁白', text: '蓝蘑菇跑得飞快、身形小巧，冲刺最在行。还有两位神秘伙伴：三段跳高手黑帽忍者，以及飞檐走壁的彩虹星人——都能在「商店」用星星请来哦！' },
      { who: '红帽小子', text: '至于黄金国王……听说只有集齐全部 30 枚大星币的勇者，才能得到他的指点。他的跳功可是王者级别的！' },
      { who: '旁白', text: '【大星币】每关都藏着 3 枚金色大星币，靠近就能收集。去游客中心「商店」还能兑换隐藏关 4-1、新角色、拖尾特效和困难模式。' },
      { who: '旁白', text: '【星砖好礼】路边彩色星砖约 60% 会开出好东西：无敌星、护盾、疾风闪电、金币磁铁、慢动作、双倍得分、巨大化、爱心 +1 生命、宝箱和宝石。' },
      { who: '红帽小子', text: '可剩下 40% 是恶作剧陷阱！失明、反向操作、脚滑、变重、掉血还有破财……不过无敌星一上身，这些通通免疫！护盾还能替你挡一次伤害。' },
      { who: '星灵小星', text: '嘿嘿，我是星灵小星！我会一直绕着你飞，还会自动把附近的硬币吸过来，一起加油吧～' },
      { who: '红帽小子', text: '遇到红蘑菇弹跳板就使劲往上蹦！会来回移动的石头平台要站稳别掉下去，金灿灿的硬币别忘了顺手吃～' },
      { who: '旁白', text: '【床铺】玩累了就找路边随机出现的床铺睡一觉：可以设置重生点，还能 +1 生命——第一关有新手辅助，每张床能睡 2 次；其他关卡每张床只能睡一次哦。' },
      { who: '红帽小子', text: '听说终章的星夜里还盘踞着蘑菇王，踩它的头 3 次就能把它击退！准备好了吗？出发，把星星全部找回来！' }
    ] },
    { act: '第二幕', lines: [
      { who: '旁白', text: '追着星光的痕迹，红帽小子钻进了一座幽暗的洞窟，钟乳石上的水晶一闪一闪。' },
      { who: '红帽小子', text: '好黑……小心脚下的尖刺和游荡的蘑菇怪，这里可没有白天！' }
    ] },
    { act: '第三幕', lines: [
      { who: '旁白', text: '穿出洞窟，眼前豁然开朗——一片金黄色的蘑菇山谷。' },
      { who: '红帽小子', text: '山谷的风真舒服！不过成串的蘑菇怪可不好惹，跳起来踩它们！' }
    ] },
    { act: '第四幕', lines: [
      { who: '旁白', text: '夕阳把沙丘染成橘红色，远处的金字塔在晚霞中闪着微光。' },
      { who: '红帽小子', text: '沙子下面全是陷阱，深坑一个接一个——看准了再跳！' }
    ] },
    { act: '第五幕', lines: [
      { who: '红帽小子', text: '哇——我们爬到云层上面啦！' },
      { who: '旁白', text: '这里的石台会来回晃动，千万别在云海里踩空～' }
    ] },
    { act: '第六幕', lines: [
      { who: '旁白', text: '云海的尽头，一道移动的石头桥通向更远的天空。' },
      { who: '红帽小子', text: '再往前……就能看见那颗星了吧？' }
    ] },
    { act: '第七幕', lines: [
      { who: '旁白', text: '天空飘起了雪，整个世界安静得只剩下脚步声。' },
      { who: '红帽小子', text: '雪地好滑！尖刺也藏得深，先在床铺歇一歇再加把劲！' }
    ] },
    { act: '第八幕', lines: [
      { who: '旁白', text: '蘑菇王的城堡到了！滚烫的熔岩咕嘟咕嘟冒泡，火星四处飞溅。' },
      { who: '红帽小子', text: '尖刺密密麻麻……但星星就在城堡深处，冲过去！' }
    ] },
    { act: '第九幕', lines: [
      { who: '旁白', text: '星夜的尽头，蘑菇王头戴金冠，正等着到来的挑战者。' },
      { who: '红帽小子', text: '只要踩它的头 3 次，就能把它击退！' },
      { who: '旁白', text: '做好准备了吗？救回星星，回家！' }
    ] },
    { act: '终幕 · 隐藏关', lines: [
      { who: '旁白', text: '传说只有集齐星星的勇者，才能踏上这条彩色的路……' },
      { who: '红帽小子', text: '彩虹之路！这里的天空会变色，糖果地板还会冒星星～冲呀！' }
    ] },
    { act: '终章 · 问道仙途', lines: [
      { who: '旁白', text: '仙途开启！这里是修仙模式的专属试炼之地「问道仙途」——一条从山脚直通云顶仙旗的长路。' },
      { who: '红帽小子', text: '一路收集灵气突破境界，每突破一重就能领悟一门奖励仙法：御剑术、护体罡气、金丹烈焰、元婴摄灵、化神无敌！' },
      { who: '旁白', text: '沿途有三位越来越强的守关者：御剑妖将→魔道老祖→混沌魔尊！必须修至最高境界「化神期」并击败最强的混沌魔尊，才能踏上仙旗飞升！' }
    ] },
    { act: '悠闲篇 · 牧场', lines: [
      { who: '旁白', text: '欢迎来到休闲模式的专属度假地图「悠闲牧场」——没有凶险的陷阱，只有阳光、蘑菇田和散落一地的礼物。' },
      { who: '红帽小子', text: '路上会时不时刷新出包着丝带的礼品盒！捡起来就能收藏，普通、史诗、传奇，运气好还能遇到至尊礼品！' }
    ] },
    { act: '悠闲篇 · 沙滩', lines: [
      { who: '旁白', text: '暖阳沙滩，海风轻轻吹。跳跳蘑菇和石台都变得温柔了。' },
      { who: '红帽小子', text: '趁心情好，再多捡几个礼品吧～记得回主页面可以打开「收藏」欣赏战利品！' }
    ] },
    { act: '悠闲篇 · 花园', lines: [
      { who: '旁白', text: '最后一站是飘在云上的花园，棉花糖蘑菇正打着哈欠守在终点。' },
      { who: '红帽小子', text: '把这里的礼品也收好，然后回家看看收藏册集齐了多少吧！' }
    ] }
  ];
  /* auto-generated story briefings for the extra levels (6-x plus / H-x hard / endless) */
  for (var sti = 14; sti < LEVELS.length; sti++) {
    if (LEVEL_STORIES[sti]) continue;
    if (sti === ENDLESS_INDEX) {
      LEVEL_STORIES[sti] = { act: '∞ 无尽模式', lines: [
        { who: '旁白', text: '这里没有终点——一条永不停歇的征途，一口气穿越十种截然不同的世界：超空间、霓虹都市、翡翠密林、极地冰川、熔岩炼狱……' },
        { who: '红帽小子', text: '每前进 45 米进入新波次，整张地图会切换成全新的场景和配色！沿途还埋伏着 8 位越来越强的守关魔王，击败它们有巨额分数！' },
        { who: '旁白', text: '每次升波奖励波次×100 分，每 3 波回复 1 生命，每 5 波获得护盾。距离、击杀与波次都算进最终成绩，倒下时记入排行榜。' }
      ] };
      continue;
    }
    var sldef = LEVELS[sti];
    var sHard = sti >= HARD_FIRST_INDEX && sti <= HARD_LAST_INDEX;
    if (sHard) {
      LEVEL_STORIES[sti] = { act: '难关 · ' + sldef.name, lines: [
        { who: '旁白', text: '试炼之地「' + sldef.code + ' ' + sldef.name + '」——尖刺密密麻麻，深坑与移动石台交错，稍有不慎便会坠落。' },
        { who: '红帽小子', text: '这里的守关魔王强得离谱！看准时机踩头、用护盾盾反，或者引它撞墙，才有机会通过——准备受苦吧！' }
      ] };
    } else {
      LEVEL_STORIES[sti] = { act: '进阶 · ' + sldef.name, lines: [
        { who: '旁白', text: '穿过终章之后，前方出现了一条更凶险的道路——「' + sldef.code + ' ' + sldef.name + '」。' },
        { who: '红帽小子', text: '坑更深、怪更多，连路边的床都变少了！' + (sti === NORMAL_PLUS_LAST_INDEX ? '闯过这最后一关，才算真正的平台跳跃大师！' : '别急，稳住节奏，一关一关拿下！') }
      ] };
    }
  }
  var storyIdx = 0;
  var storyLine = 0;
  var storyChar = 0;
  var storyAutoT = 0;
  var storyT = 0;

  function beginStory(idx) {
    storyIdx = idx;
    storyLine = 0;
    storyChar = 0;
    storyAutoT = 0;
    storyT = 0;
    camX = 0;
    state = 'story';
    updateHUD();
    updateBuffHud();
  }

  function updateStory(dt) {
    storyT += dt;
    var st = LEVEL_STORIES[storyIdx] || LEVEL_STORIES[0];
    var ln = st.lines[Math.min(storyLine, st.lines.length - 1)];
    if (storyChar < ln.text.length) {
      storyChar = Math.min(ln.text.length, storyChar + dt * 24);
    } else {
      storyAutoT += dt;
      if (storyAutoT >= 2.8) advanceStory();
    }
    /* gentle cinematic camera pan over the level scenery */
    var maxCam = Math.max(0, level.width * TS - W);
    camX = Math.max(0, Math.min(maxCam, 24 + (Math.sin(storyT * 0.42) * 0.5 + 0.5) * 190));
  }

  function advanceStory() {
    if (state !== 'story') return;
    var st = LEVEL_STORIES[storyIdx] || LEVEL_STORIES[0];
    var ln = st.lines[Math.min(storyLine, st.lines.length - 1)];
    if (storyChar < ln.text.length) {
      storyChar = ln.text.length;
      storyAutoT = 0;
      return;
    }
    if (storyLine < st.lines.length - 1) {
      storyLine++;
      storyChar = 0;
      storyAutoT = 0;
      sfx('pause');
    } else {
      finishStory();
    }
  }

  function finishStory() {
    if (state !== 'story') return;
    state = 'playing';
    lastT = performance.now();
    ensureAudio();
    sfx('start');
    updateHUD();
    updateBuffHud();
  }

  function skipStory() {
    if (state === 'story') finishStory();
  }

  function wrapStoryText(text, maxW) {
    var lines = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === '\n') { lines.push(cur); cur = ''; continue; }
      var test = cur + ch;
      if (ctx.measureText(test).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawStory(t) {
    var st = LEVEL_STORIES[storyIdx] || LEVEL_STORIES[0];
    var def = LEVELS[storyIdx] || LEVELS[0];
    var ln = st.lines[Math.min(storyLine, st.lines.length - 1)];
    var fade = Math.min(1, storyT / 0.45);
    var barH = 54 * fade;

    /* cinematic letterbox bars */
    ctx.fillStyle = '#07050c';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);
    ctx.fillStyle = 'rgba(255, 226, 150, .5)';
    ctx.fillRect(0, barH, W, 2);
    ctx.fillRect(0, H - barH - 2, W, 2);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#ffe28a';
    ctx.fillText('剧情 · ' + st.act + ' — ' + def.code + ' ' + def.name, 26, barH / 2 + 1);
    ctx.textAlign = 'right';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, .55)';
    ctx.fillText('第 ' + Math.min(storyLine + 1, st.lines.length) + ' / ' + st.lines.length + ' 句 · Esc 跳过', W - 26, barH / 2 + 1);

    /* dialogue box */
    var bw = W - 120, bh = 122, bx = 60, by = H - 54 - bh - 18;
    var boxIn = Math.min(1, Math.max(0, (storyT - 0.25) / 0.35));
    ctx.globalAlpha = boxIn;
    ctx.fillStyle = 'rgba(14, 10, 24, .92)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(255, 226, 150, .85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
    ctx.strokeStyle = 'rgba(255, 255, 255, .16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 7, by + 7, bw - 14, bh - 14);

    /* speaker tag */
    var who = ln.who || '旁白';
    var whoColor = who === '旁白' ? '#9fd2ff' : (who === '星灵小星' ? '#ffd76a' : '#ff8478');
    ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    var wW = ctx.measureText(who).width + 26;
    ctx.fillStyle = whoColor;
    ctx.fillRect(bx + 22, by - 14, wW, 26);
    ctx.fillStyle = '#1a1020';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(who, bx + 35, by);

    /* typewriter text */
    ctx.font = '17px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#f4ecff';
    var shown = ln.text.slice(0, Math.floor(storyChar));
    var wrapped = wrapStoryText(shown, bw - 64);
    for (var i = 0; i < wrapped.length && i < 3; i++) {
      ctx.fillText(wrapped[i], bx + 32, by + 38 + i * 27);
    }

    /* continue hint + auto progress */
    if (storyChar >= ln.text.length) {
      var blink = (Math.sin(t * 5) > 0) ? 1 : 0.35;
      ctx.textAlign = 'right';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = 'rgba(255, 226, 150, ' + blink.toFixed(2) + ')';
      ctx.fillText(storyLine >= st.lines.length - 1 ? '点击 / 空格 开始冒险 ▶' : '点击 / 空格 继续 ▼', bx + bw - 20, by + bh - 16);
      ctx.fillStyle = 'rgba(255, 226, 150, .22)';
      ctx.fillRect(bx + 4, by + bh - 5, bw - 8, 3);
      ctx.fillStyle = 'rgba(255, 226, 150, .85)';
      ctx.fillRect(bx + 4, by + bh - 5, (bw - 8) * Math.min(1, storyAutoT / 2.8), 3);
    } else {
      ctx.textAlign = 'right';
      ctx.font = '12px sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, .45)';
      ctx.fillText('点击 / 空格 显示全文', bx + bw - 20, by + bh - 16);
    }
    ctx.globalAlpha = 1;

    /* animated opening title card (over everything, fades out) */
    if (storyT < 2.0) {
      var a = storyT < 0.35 ? storyT / 0.35 : (storyT > 1.5 ? Math.max(0, (2.0 - storyT) / 0.5) : 1);
      ctx.fillStyle = 'rgba(7, 5, 12, ' + (0.66 * a).toFixed(2) + ')';
      ctx.fillRect(0, barH, W, H - barH * 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 226, 150, ' + a.toFixed(2) + ')';
      ctx.font = 'bold 42px "PingFang SC", "Microsoft YaHei", serif';
      ctx.fillText(st.act, W / 2, H / 2 - 22);
      ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (a * 0.92).toFixed(2) + ')';
      ctx.fillText(def.code + ' · ' + def.name, W / 2, H / 2 + 26);
    }
    ctx.textBaseline = 'alphabetic';
  }

  function onLevelClear() {
    if (state !== 'playing') return;
    if (onlineOn() && online.playing) { onlineLocalClear(); return; }
    levelRank = rankForLevel();
    unlockAch('first_clear');
    if (damageCount === 0) unlockAch('no_damage');
    if (levelRank === 'S') unlockAch('rank_s');
    if (gameMode === 'casual') unlockAch('casual_clear');
    if (gameMode === 'xianxia') unlockAch('xianxia_clear');
    var prevRank = saveData.ranks[currentLevel] || '';
    newBestRank = (RANK_VAL[levelRank] || 0) > (RANK_VAL[prevRank] || 0);
    if (currentLevel < saveData.clears.length) saveData.clears[currentLevel] = true;
    if (newBestRank) saveData.ranks[currentLevel] = levelRank;
    persistSave();
    stopBgm();
    if (currentLevel === finalLevelIndex()) {
      state = 'win';
      sfx('win');
      showWin();
    } else {
      state = 'clear';
      sfx('clear');
      showClear();
    }
  }

  /* ================================================================
     FX update
     ================================================================ */
  function updateFx(dt) {
    var i;
    for (i = particles.length - 1; i >= 0; i--) {
      var pt = particles[i];
      pt.vy += pt.g * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (i = floats.length - 1; i >= 0; i--) {
      floats[i].life -= dt;
      if (floats[i].life <= 0) floats.splice(i, 1);
    }
    for (i = bumps.length - 1; i >= 0; i--) {
      bumps[i].t -= dt;
      if (bumps[i].t <= 0) bumps.splice(i, 1);
    }
    if (shakeT > 0) shakeT -= dt;
    if (hurtFlash > 0) hurtFlash -= dt;
    if (biomeFlash > 0) biomeFlash -= dt;
  }

  /* ================================================================
     Rendering
     ================================================================ */
  /* Snap any rect to whole device pixels: no anti-aliased/blurry edges */
  function fillSnap(x, y, w, h, color) {
    var R = VIEW_SCALE || 1;
    var x0 = Math.round(x * R);
    var y0 = Math.round(y * R);
    var x1 = Math.round((x + w) * R);
    var y1 = Math.round((y + h) * R);
    if (color) ctx.fillStyle = color;
    ctx.fillRect(x0 / R, y0 / R, Math.max(1, x1 - x0) / R, Math.max(1, y1 - y0) / R);
  }

  /* Chunky pixel disc made of snapped square cells (crisp sun / moon / halo) */
  function drawPixelDisc(cx, cy, rad, color, cell) {
    cell = cell || 4;
    var r = Math.ceil(rad / cell);
    var lim = (rad / cell) * (rad / cell) + 0.35;
    for (var gy = -r; gy <= r; gy++) {
      for (var gx = -r; gx <= r; gx++) {
        if (gx * gx + gy * gy <= lim) {
          fillSnap(cx + gx * cell - cell / 2, cy + gy * cell - cell / 2, cell, cell, color);
        }
      }
    }
  }

  function drawCloud(cx, cy, s, color) {
    var u = Math.max(4, Math.round(8 * s));
    var bx = Math.round(cx / 4) * 4;
    var by = Math.round(cy / 4) * 4;
    var parts = [
      [-2, -4, 5, 2], [-4, -2, 8, 2], [-6, 0, 12, 2], [-7, 2, 14, 2], [-5, 4, 11, 2], [1, -5, 3, 1]
    ];
    for (var i = 0; i < parts.length; i++) {
      fillSnap(bx + parts[i][0] * u, by + parts[i][1] * u, parts[i][2] * u + 1, parts[i][3] * u + 1, color);
    }
  }

  function drawPixelHill(x, baseY, w, h, color) {
    var step = 14;
    var bx = Math.round(x);
    for (var y = 0; y < h; y += step) {
      var p = y / h;
      var half = Math.sqrt(Math.max(0, 1 - p * p)) * (w / 2);
      var q = Math.round(half / step) * step;
      fillSnap(bx - q, baseY - y - step, q * 2, step + 1, color);
    }
  }

  function drawBackdrop(t) {
    var th = THEMES[level.theme];
    var i, x;

    /* sun / moon: chunky pixel disc with stepped pixel halo (no soft gradient) */
    if (th.orb) {
      var ox = W - 150, oy = 96;
      drawPixelDisc(ox, oy, 58, 'rgba(255, 255, 255, .07)', 6);
      drawPixelDisc(ox, oy, 44, th.orbGlow, 5);
      drawPixelDisc(ox, oy, 34, th.orb, 4);
      fillSnap(ox - 12, oy - 10, 6, 6, 'rgba(0, 0, 0, .08)');
      fillSnap(ox + 6, oy + 4, 8, 8, 'rgba(0, 0, 0, .07)');
      fillSnap(ox - 4, oy + 12, 4, 4, 'rgba(255, 255, 255, .25)');
      if (th.stripedOrb) {
        var ostripe = th.orbStripe || '#ff5a8a';
        fillSnap(ox - 46, oy + 2, 92, 4, ostripe);
        fillSnap(ox - 46, oy + 12, 92, 6, ostripe);
        fillSnap(ox - 46, oy + 24, 92, 8, ostripe);
        fillSnap(ox - 46, oy + 38, 92, 10, ostripe);
      }
    }

    /* stars: crisp pixel dots */
    if (th.stars) {
      for (i = 0; i < STARS.length; i++) {
        var s = STARS[i];
        ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.6 + s.ph));
        fillSnap(s.x, s.y, s.r * 2, s.r * 2, th.starColor);
      }
      ctx.globalAlpha = 1;
    }

    /* clouds: chunky pixel blocks on a 4px grid */
    if (th.cloud) {
      var cpar = camX * 0.32 + t * 6;
      var cs = Math.floor(cpar / 480) - 1;
      for (i = cs; i < cs + 5; i++) {
        var cxc = i * 480 - cpar + 140;
        var cyc = 64 + Math.abs((i * 73) % 130);
        drawCloud(cxc, cyc, 0.85 + (Math.abs(i * 31) % 10) / 22, th.cloud);
      }
    }

    /* pixel-stepped hills: crisp snapped blocks */
    if (th.hills) {
      var farPar = camX * 0.28;
      var fs = Math.floor(farPar / 460) - 1;
      for (i = fs; i < fs + 5; i++) {
        var fx = i * 460 - farPar + 180;
        drawPixelHill(fx, 544, 400 + (Math.abs(i) % 2) * 70, 190 + (Math.abs(i * 3) % 2) * 40, th.hill2);
      }
      var par = camX * 0.48;
      var hs = Math.floor(par / 380) - 1;
      for (i = hs; i < hs + 5; i++) {
        var hx = i * 380 - par + 150;
        var rad = 170 + (Math.abs(i) % 3) * 46;
        drawPixelHill(hx, 544, rad * 2, rad * 1.15, th.hill);
      }
    }

    /* aurora ribbons (pixel waves) */
    if (th.aurora) {
      var acols = th.auroraCols || ['#54ffd0', '#6fc3ff', '#b86bff'];
      for (var ab = 0; ab < acols.length; ab++) {
        var baseY = 66 + ab * 34;
        ctx.globalAlpha = 0.30 - ab * 0.05;
        for (var ax = -24; ax < W + 24; ax += 24) {
          var ay = baseY + Math.sin(ax * 0.012 + t * 0.7 + ab * 1.9) * 26 + Math.sin(ax * 0.021 - t * 0.5 + ab) * 10;
          fillSnap(ax, Math.round(ay / 4) * 4, 24, 10 + ab * 2, acols[ab]);
        }
        ctx.globalAlpha = 1;
      }
    }

    /* neon retro grid horizon */
    if (th.neonGrid) {
      var ncolA = th.neonA || '#ff4fd8';
      var ncolB = th.neonB || '#4ff0ff';
      var hy = 372;
      fillSnap(0, hy, W, 2, ncolA);
      for (var vx = -8; vx <= 8; vx++) {
        var xb = W / 2 + vx * 110;
        var stepsV = 6;
        for (var sv = 0; sv < stepsV; sv++) {
          var t0 = sv / stepsV, t1 = (sv + 1) / stepsV;
          var xa = W / 2 + (xb - W / 2) * t0, xc = W / 2 + (xb - W / 2) * t1;
          var ya = hy + (H - hy) * t0 * t0, yc = hy + (H - hy) * t1 * t1;
          fillSnap(xa, ya, Math.max(2, Math.abs(xc - xa) + 2), Math.max(2, yc - ya), (vx % 2 === 0) ? ncolA : ncolB);
        }
      }
      for (var hz = 1; hz <= 6; hz++) {
        var yy2 = hy + (H - hy) * Math.pow(hz / 7, 1.8);
        fillSnap(0, yy2, W, 2, ncolA);
      }
    }

    /* storm lightning flashes */
    if (th.lightning) {
      var lcyc = t % 3.4;
      if (lcyc < 0.22) {
        var lseed = Math.floor(t / 3.4);
        var lx = 160 + ((lseed * 173) % (W - 320));
        var ly = 18;
        for (var li = 0; li < 7; li++) {
          var nx = lx + Math.sin(li * 7.3 + lseed) * 36;
          fillSnap(Math.round(lx / 4) * 4, ly + li * 34, 8, 36, th.boltCol || '#fff7c2');
          fillSnap(Math.round(nx / 4) * 4, ly + li * 34 + 16, 6, 22, th.boltCol || '#fff7c2');
          lx = nx + (li % 2 === 0 ? 12 : -12);
        }
        ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.14 * (1 - lcyc / 0.22)).toFixed(2) + ')';
        ctx.fillRect(0, 0, W, H);
      }
    }

    /* cave: stepped pixel stalactites + chunky pixel crystals */
    if (th.stalactites) {
      var spar = camX * 0.3;
      var ss = Math.floor(spar / 260) - 1;
      for (i = ss; i < ss + 6; i++) {
        var sx = Math.round((i * 260 - spar) / 8) * 8;
        var hgt = 80 + (Math.abs(i * 53) % 70);
        for (var sy = 0; sy < hgt; sy += 8) {
          var sp = sy / hgt;
          var halfW = (1 - sp) * 36;
          var sq = Math.max(4, Math.round(halfW / 8) * 8);
          fillSnap(sx + 36 - sq, sy, sq * 2, 8, 'rgba(0, 0, 0, .24)');
          fillSnap(sx + 36 - sq, sy, Math.max(4, Math.round((sq * 0.35) / 8) * 8), 8, 'rgba(255, 255, 255, .035)');
        }
      }
      var cpar2 = camX * 0.5;
      var cs2 = Math.floor(cpar2 / 420) - 1;
      for (i = cs2; i < cs2 + 4; i++) {
        var cxp = Math.round((i * 420 - cpar2 + 60) / 4) * 4;
        var gy = 300 + (Math.abs(i * 47) % 120);
        var pulse = 0.35 + 0.25 * Math.sin(t * 2 + i);
        var crgb = th.crystalRgb || '120, 200, 255';
        var ccol = 'rgba(' + crgb + ', ' + pulse.toFixed(2) + ')';
        var ccolHi = 'rgba(235, 248, 255, ' + Math.min(0.9, pulse + 0.2).toFixed(2) + ')';
        fillSnap(cxp, gy - 26, 8, 8, ccol);
        fillSnap(cxp - 4, gy - 18, 16, 8, ccol);
        fillSnap(cxp - 8, gy - 10, 24, 10, ccol);
        fillSnap(cxp - 4, gy, 16, 8, ccol);
        fillSnap(cxp, gy + 8, 8, 6, ccol);
        fillSnap(cxp - 2, gy - 16, 4, 8, ccolHi);
      }
    }

    /* castle: pixel pillars + flickering pixel torches (no gradients / arcs) */
    if (th.pillars) {
      var ppar = camX * 0.35;
      var ps = Math.floor(ppar / 360) - 1;
      var prgb = th.pillarRgb || '255, 220, 200';
      for (i = ps; i < ps + 5; i++) {
        x = Math.round((i * 360 - ppar + 40) / 4) * 4;
        fillSnap(x, 110, 74, H - 110, 'rgba(' + prgb + ', .045)');
        fillSnap(x - 16, 80, 106, 34, 'rgba(' + prgb + ', .045)');
        for (var py = 130; py < H; py += 36) {
          fillSnap(x, py, 74, 2, 'rgba(0, 0, 0, .10)');
        }
        var wx = x + 28, wy = 190;
        var flick = 0.55 + 0.35 * Math.sin(t * 6 + i * 1.7);
        fillSnap(wx - 18, wy - 12, 54, 56, 'rgba(255, 160, 80, ' + (0.10 * flick).toFixed(2) + ')');
        fillSnap(wx - 8, wy - 2, 34, 36, 'rgba(255, 170, 90, ' + (0.20 * flick).toFixed(2) + ')');
        fillSnap(wx, wy + 26, 18, 4, 'rgba(30, 16, 24, .85)');
        fillSnap(wx + 5, wy + 18, 8, 8, '#ff8a3c');
        fillSnap(wx + 2, wy + 10, 14, 8, '#ffb45c');
        fillSnap(wx + 5, wy + 3, 8, 8, '#ffd98a');
        fillSnap(wx + 7, wy - 3, 4, 6, '#fff1c4');
        fillSnap(wx - 4, wy - 14, 26, 4, 'rgba(30, 16, 24, .8)');
      }
    }

    /* drifting pixel fog bands */
    if (th.fog) {
      var fogCol = th.fogCol || 'rgba(180, 190, 255, .10)';
      for (var fb = 0; fb < 3; fb++) {
        var fy = 372 + fb * 50;
        var shift = Math.sin(t * 0.4 + fb) * 60 + t * 12 * (fb % 2 === 0 ? 1 : -1);
        for (var fx2 = 0; fx2 < W + 160; fx2 += 120) {
          var fxo = ((fx2 + shift) % (W + 160)) - 80;
          fillSnap(fxo, fy, 110 + (fb % 2) * 44, 16, fogCol);
        }
      }
    }

    /* glowing bottom edge (lava / fire) */
    if (th.glowBottom) {
      var grgb = th.glowRgb || '255, 110, 40';
      var gp = 0.5 + 0.5 * Math.sin(t * 2.2);
      fillSnap(0, H - 96, W, 96, 'rgba(' + grgb + ', ' + (0.08 + 0.08 * gp).toFixed(2) + ')');
      fillSnap(0, H - 62, W, 62, 'rgba(' + grgb + ', ' + (0.12 + 0.08 * gp).toFixed(2) + ')');
      fillSnap(0, H - 34, W, 34, 'rgba(' + grgb + ', ' + (0.16 + 0.10 * gp).toFixed(2) + ')');
    }
  }

  function hash2(c, r) {
    var n = (c * 374761393 + r * 668265263) | 0;
    n = ((n ^ (n >> 13)) * 1274126177) | 0;
    return (n ^ (n >> 16)) >>> 0;
  }

  function traceStar(r1, r2, n) {
    ctx.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var ang = -Math.PI / 2 + i * Math.PI / n;
      var rr = i % 2 === 0 ? r1 : r2;
      var px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawTile(ch, x, y, r, c, t, th) {
    var i, k;
    var h = hash2(c, r);
    if (ch === '#') {
      ctx.fillStyle = th.ground;
      ctx.fillRect(x, y, TS, TS);
      /* pixel speckles */
      ctx.fillStyle = th.groundHi;
      if (h % 3 === 0) ctx.fillRect(x + 8 + (h % 5) * 4, y + 14 + ((h >> 3) % 16), 5, 4);
      if (h % 3 === 1) ctx.fillRect(x + 20 + (h % 4) * 3, y + 22 + ((h >> 2) % 10), 4, 4);
      ctx.fillStyle = th.groundDark;
      if (h % 4 === 2) ctx.fillRect(x + 10 + (h % 14), y + 26, 4, 3);
      /* brick seams */
      ctx.fillStyle = th.groundDark;
      ctx.fillRect(x, y + TS / 2 - 1, TS, 2);
      var half = TS / 2;
      if (r % 2 === 0) {
        ctx.fillRect(x + half - 1, y, 2, half);
        ctx.fillRect(x + half / 2 - 1, y + half, 2, half);
      } else {
        ctx.fillRect(x + half / 2 - 1, y, 2, half);
        ctx.fillRect(x + half - 1, y + half, 2, half);
      }
      if (tileAt(c, r - 1) !== '#') {
        ctx.fillStyle = th.top;
        ctx.fillRect(x, y, TS, 10);
        ctx.fillStyle = th.topDark;
        ctx.fillRect(x, y + 10, TS, 2);
        ctx.fillStyle = th.topHi;
        ctx.fillRect(x, y, TS, 3);
        /* little pixel grass blades sticking up */
        for (k = 0; k < 4; k++) {
          var bh = 4 + ((h >> k) % 4);
          ctx.fillRect(x + 3 + k * 10, y - bh, 4, bh);
        }
      }
    } else if (ch === 'S') {
      ctx.fillStyle = th.stone;
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = th.stoneHi;
      ctx.fillRect(x + 4, y + 4, TS - 10, 4);
      ctx.fillRect(x + 4, y + 4, 4, TS - 10);
      ctx.fillStyle = th.stoneDark;
      ctx.fillRect(x, y, TS, 3);
      ctx.fillRect(x, y + TS - 3, TS, 3);
      ctx.fillRect(x, y, 3, TS);
      ctx.fillRect(x + TS - 3, y, 3, TS);
      ctx.fillRect(x + 8, y + TS - 8, TS - 16, 3);
      /* rivets */
      ctx.fillStyle = th.stoneDark;
      ctx.fillRect(x + 9, y + 9, 3, 3);
      ctx.fillRect(x + TS - 12, y + TS - 12, 3, 3);
      ctx.fillStyle = th.stoneHi;
      ctx.fillRect(x + TS - 10, y + 9, 2, 2);
    } else if (ch === 'B') {
      ctx.fillStyle = th.brick;
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = th.brickHi;
      ctx.fillRect(x + 4, y + 4, TS - 8, 3);
      ctx.fillStyle = th.brickDark;
      ctx.fillRect(x, y, TS, 2);
      ctx.fillRect(x, y + TS - 2, TS, 2);
      ctx.fillRect(x, y, 2, TS);
      ctx.fillRect(x + TS - 2, y, 2, TS);
      ctx.fillRect(x, y + TS / 2 - 1, TS, 2);
      ctx.fillRect(x + TS / 2 - 1, y, 2, TS / 2);
      var q = TS / 4;
      ctx.fillRect(x + (r % 2 === 0 ? q : 3 * q) - 1, y + TS / 2, 2, TS / 2);
      /* little decorative cracks */
      if (h % 4 === 0) {
        ctx.fillRect(x + 8 + (h % 16), y + 6, 2, 7);
        ctx.fillRect(x + 10 + (h % 16), y + 11, 2, 5);
      }
      /* progressive damage cracks: 1 hit -> small cracks, 2 hits -> heavy cracks */
      var bdmg = (level.brickDmg && level.brickDmg[r + ',' + c]) || 0;
      if (bdmg >= 1) {
        ctx.fillStyle = 'rgba(22, 11, 6, .62)';
        ctx.fillRect(x + 6, y + 7, 2, 11);
        ctx.fillRect(x + 8, y + 16, 2, 9);
        ctx.fillRect(x + 8, y + 7, 9, 2);
      }
      if (bdmg >= 2) {
        ctx.fillStyle = 'rgba(15, 7, 3, .78)';
        ctx.fillRect(x + 23, y + 6, 2, 10);
        ctx.fillRect(x + 21, y + 15, 2, 10);
        ctx.fillRect(x + 14, y + 23, 9, 2);
        ctx.fillRect(x + 29, y + 11, 8, 2);
        ctx.fillRect(x + 16, y + 12, 2, 7);
      }
    } else if (ch === 'K') {
      var kb = Math.sin(t * 2.6 + c * 0.7) * 3;
      var kcx = x + TS / 2, kcy = y + TS / 2 + kb;
      var slotIdx = -1;
      for (i = 0; i < level.starList.length; i++) {
        if (level.starList[i].c === c && level.starList[i].r === r) { slotIdx = i; break; }
      }
      var kgot = slotIdx >= 0 && currentLevel < saveData.stars.length && (((saveData.stars[currentLevel] | 0) & (1 << slotIdx)) !== 0);
      ctx.save();
      ctx.globalAlpha = kgot ? 0.3 : 1;
      var kGlow = ctx.createRadialGradient(kcx, kcy, 2, kcx, kcy, 27);
      kGlow.addColorStop(0, 'rgba(255, 226, 120, .62)');
      kGlow.addColorStop(1, 'rgba(255, 226, 120, 0)');
      ctx.fillStyle = kGlow;
      ctx.beginPath();
      ctx.arc(kcx, kcy, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(kcx, kcy);
      ctx.rotate(Math.sin(t * 2.2 + c) * 0.16);
      traceStar(15, 6.6, 5);
      var kGrad = ctx.createLinearGradient(0, -15, 0, 15);
      kGrad.addColorStop(0, '#fff3b0');
      kGrad.addColorStop(0.5, '#ffc933');
      kGrad.addColorStop(1, '#e08a10');
      ctx.fillStyle = kGrad;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#8a5208';
      ctx.stroke();
      ctx.fillStyle = '#6a3a06';
      ctx.fillRect(-4.5, -2, 2.6, 4);
      ctx.fillRect(2, -2, 2.6, 4);
      ctx.restore();
      ctx.restore();
    } else if (ch === 'T') {
      /* bouncy spring mushroom */
      ctx.fillStyle = '#f2e2c4';
      ctx.fillRect(x + 13, y + 19, 14, 21);
      ctx.fillStyle = '#d9c39a';
      ctx.fillRect(x + 13, y + 19, 4, 21);
      ctx.fillStyle = '#e8453c';
      ctx.fillRect(x + 3, y + 8, 34, 13);
      ctx.fillRect(x + 8, y + 3, 24, 6);
      ctx.fillStyle = '#ff8a7e';
      ctx.fillRect(x + 8, y + 4, 20, 3);
      ctx.fillStyle = '#fff3e6';
      ctx.fillRect(x + 7, y + 12, 7, 6);
      ctx.fillRect(x + 24, y + 13, 8, 5);
      ctx.fillRect(x + 17, y + 6, 6, 4);
      ctx.fillStyle = '#b22a22';
      ctx.fillRect(x + 3, y + 20, 34, 2);
      var sp = 0.5 + 0.5 * Math.sin(t * 6 + c);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.35 + 0.45 * sp).toFixed(2) + ')';
      ctx.fillRect(x + 18, y - 8 - sp * 4, 4, 7);
      ctx.fillRect(x + 15, y - 5 - sp * 4, 10, 2);
    } else if (ch === 'M') {
      var mp = 0.5 + 0.5 * Math.sin(t * 4 + c * 1.1);
      ctx.fillStyle = '#b04ad8';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#d07af0';
      ctx.fillRect(x + 3, y + 3, TS - 6, 7);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.18 + 0.32 * mp).toFixed(2) + ')';
      ctx.fillRect(x + 7, y + 5, 13, 3);
      ctx.fillStyle = '#5e1f84';
      ctx.fillRect(x, y, TS, 3);
      ctx.fillRect(x, y + TS - 3, TS, 3);
      ctx.fillRect(x, y, 3, TS);
      ctx.fillRect(x + TS - 3, y, 3, TS);
      ctx.fillRect(x + 8, y + 8, 3, 3);
      ctx.fillRect(x + TS - 11, y + 8, 3, 3);
      ctx.fillRect(x + 8, y + TS - 11, 3, 3);
      ctx.fillRect(x + TS - 11, y + TS - 11, 3, 3);
      ctx.save();
      ctx.translate(x + TS / 2, y + TS / 2 + 1);
      ctx.rotate(Math.sin(t * 2.5 + c) * 0.14);
      traceStar(11, 5, 5);
      ctx.fillStyle = '#fff3b0';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#7a3a08';
      ctx.stroke();
      ctx.restore();
    } else if (ch === '?') {
      var pulse = 0.5 + 0.5 * Math.sin(t * 3.5 + c * 0.9);
      ctx.fillStyle = '#f6b62a';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#ffd85a';
      ctx.fillRect(x + 3, y + 3, TS - 6, 7);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.18 + 0.32 * pulse).toFixed(2) + ')';
      ctx.fillRect(x + 7, y + 5, 13, 3);
      ctx.fillStyle = '#8f5208';
      ctx.fillRect(x, y, TS, 3);
      ctx.fillRect(x, y + TS - 3, TS, 3);
      ctx.fillRect(x, y, 3, TS);
      ctx.fillRect(x + TS - 3, y, 3, TS);
      ctx.fillRect(x + 8, y + 8, 3, 3);
      ctx.fillRect(x + TS - 11, y + 8, 3, 3);
      ctx.fillRect(x + 8, y + TS - 11, 3, 3);
      ctx.fillRect(x + TS - 11, y + TS - 11, 3, 3);
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#7a4206';
      ctx.fillText('?', x + TS / 2 + 1, y + TS / 2 + 2);
      ctx.fillStyle = '#fff6d8';
      ctx.fillText('?', x + TS / 2, y + TS / 2 + 1);
    } else if (ch === 'U') {
      ctx.fillStyle = '#b98a5e';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#cfa377';
      ctx.fillRect(x + 4, y + 4, TS - 8, 4);
      ctx.fillStyle = '#8a6240';
      ctx.fillRect(x, y, TS, 3);
      ctx.fillRect(x, y + TS - 3, TS, 3);
      ctx.fillRect(x, y, 3, TS);
      ctx.fillRect(x + TS - 3, y, 3, TS);
      ctx.fillRect(x + 8, y + 8, 3, 3);
      ctx.fillRect(x + TS - 11, y + 8, 3, 3);
      ctx.fillRect(x + 8, y + TS - 11, 3, 3);
      ctx.fillRect(x + TS - 11, y + TS - 11, 3, 3);
    } else if (ch === 'P') {
      ctx.fillStyle = '#2fa34d';
      ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = '#1d7a36';
      ctx.fillRect(x + TS - 7, y, 7, TS);
      ctx.fillStyle = '#7fe08e';
      ctx.fillRect(x + 5, y, 4, TS);
      ctx.fillStyle = '#b6f5c1';
      ctx.fillRect(x + 10, y, 2, TS);
      if (tileAt(c, r - 1) !== 'P') {
        ctx.fillStyle = '#3fc060';
        ctx.fillRect(x - 2, y, TS + 4, 16);
        ctx.fillStyle = '#1a6a31';
        ctx.fillRect(x - 2, y, TS + 4, 3);
        ctx.fillRect(x - 2, y + 13, TS + 4, 3);
        ctx.fillRect(x - 2, y, 2, 16);
        ctx.fillRect(x + TS, y, 2, 16);
        ctx.fillStyle = '#9af0a8';
        ctx.fillRect(x + 3, y + 4, 6, 7);
        ctx.fillStyle = '#1f8a3c';
        ctx.fillRect(x + TS - 9, y + 4, 5, 7);
      }
    } else if (ch === 'C') {
      var bob = Math.sin(t * 3 + c * 0.8) * 2.5;
      var sx = Math.max(0.22, Math.abs(Math.cos(t * 4 + c * 0.5)));
      var cx = x + TS / 2, cy = y + TS / 2 + bob;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, 1);
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#ffc933';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#a8680c';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffe9a6';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.beginPath();
      ctx.arc(-4, -4, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      /* pixel glint */
      var tw = Math.abs(Math.sin(t * 4 + c * 1.3));
      if (tw > 0.8) {
        ctx.fillStyle = 'rgba(255, 255, 255, .9)';
        ctx.fillRect(cx + 6, cy - 12, 2, 8);
        ctx.fillRect(cx + 3, cy - 9, 8, 2);
      }
    } else if (ch === 'X') {
      var sw = TS / 3;
      for (i = 0; i < 3; i++) {
        var bx = x + i * sw;
        ctx.fillStyle = th.spike;
        ctx.beginPath();
        ctx.moveTo(bx + 1, y + TS);
        ctx.lineTo(bx + sw / 2, y + 9);
        ctx.lineTo(bx + sw - 1, y + TS);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = th.spikeHi;
        ctx.beginPath();
        ctx.moveTo(bx + sw / 2, y + 11);
        ctx.lineTo(bx + sw / 2 - 4, y + TS - 3);
        ctx.lineTo(bx + sw / 2 - 1, y + TS - 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0, 0, 0, .22)';
      ctx.fillRect(x, y + TS - 4, TS, 4);
    }
  }

  function drawPixelBush(x, y, th) {
    fillSnap(x - 16, y - 8, 32, 8, th.bush);
    fillSnap(x - 11, y - 15, 22, 7, th.bush);
    fillSnap(x - 5, y - 20, 12, 5, th.bush);
    fillSnap(x - 12, y - 13, 6, 4, th.bushHi);
    fillSnap(x - 3, y - 18, 5, 3, th.bushHi);
    fillSnap(x + 7, y - 7, 4, 3, th.bushHi);
  }

  function drawPixelFlower(x, y, th, t) {
    var sway = Math.round(Math.sin(t * 2 + x * 0.02) * 2);
    var half = Math.round(sway * 0.5);
    fillSnap(x - 1 + half, y - 12, 2, 12, '#3e9a3a');
    fillSnap(x - 6 + half, y - 8, 5, 2, '#2f7a2c');
    fillSnap(x + 2 + half, y - 6, 5, 2, '#2f7a2c');
    var fx = x + sway;
    fillSnap(fx - 2, y - 19, 4, 3, th.flower);
    fillSnap(fx - 4, y - 17, 8, 3, th.flower);
    fillSnap(fx - 2, y - 14, 4, 3, th.flower);
    fillSnap(fx - 1, y - 17, 2, 2, '#ffd35a');
  }

  function drawPixelTuft(x, y, th) {
    fillSnap(x - 8, y - 6, 3, 6, th.bush);
    fillSnap(x - 3, y - 10, 3, 10, th.bush);
    fillSnap(x + 2, y - 7, 3, 7, th.bush);
    fillSnap(x + 7, y - 4, 3, 4, th.bush);
    fillSnap(x - 8, y - 6, 3, 2, th.bushHi);
    fillSnap(x - 3, y - 10, 3, 3, th.bushHi);
  }

  function drawDecor(t) {
    var th = THEMES[level.theme];
    var c0 = Math.max(0, Math.floor(camX / TS) - 1);
    var c1 = Math.min(level.width - 1, Math.floor((camX + W) / TS) + 1);
    for (var c = c0; c <= c1; c++) {
      if ((c * 7 + 3) % 9 !== 0) continue;
      if (tileAt(c, 11) !== ' ') continue;
      if (tileAt(c, 12) !== '#') continue;
      if (tileAt(c, 10) !== ' ') continue;
      var x = c * TS + 20, y = 12 * TS;
      var kind = (c * 5 + 1) % 3;
      if (kind === 0) drawPixelBush(x, y, th);
      else if (kind === 1) drawPixelFlower(x, y, th, t);
      else drawPixelTuft(x, y, th);
    }
  }

  function drawTiles(t) {
    var th = THEMES[level.theme];
    var c0 = Math.max(0, Math.floor(camX / TS) - 1);
    var c1 = Math.min(level.width - 1, Math.floor((camX + W) / TS) + 1);
    for (var r = 0; r < ROWS; r++) {
      for (var c = c0; c <= c1; c++) {
        var ch = level.grid[r][c];
        if (ch === ' ') continue;
        var off = 0;
        for (var b = 0; b < bumps.length; b++) {
          var bm = bumps[b];
          if (bm.c === c && bm.r === r) {
            off = -Math.sin((1 - bm.t / bm.dur) * Math.PI) * 9;
            break;
          }
        }
        drawTile(ch, c * TS, r * TS + off, r, c, t, th);
      }
    }
  }

  function drawFlag(t) {
    if (level.flagCol * TS < camX - 220 || level.flagCol * TS > camX + W + 220) return;
    var th = THEMES[level.theme];
    var px = level.flagCol * TS + 18;
    var topY = 6 * TS;
    var botY = 12 * TS;

    ctx.fillStyle = th.stone;
    ctx.fillRect(px - 13, botY - 14, 31, 14);
    ctx.fillStyle = th.stoneDark;
    ctx.fillRect(px - 13, botY - 2, 31, 2);

    ctx.fillStyle = '#e6e1d6';
    ctx.fillRect(px, topY, 5, botY - topY);
    ctx.fillStyle = '#b8b2a5';
    ctx.fillRect(px + 3, topY, 2, botY - topY);

    ctx.beginPath();
    ctx.arc(px + 2.5, topY - 4, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd35a';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#a8680c';
    ctx.stroke();

    var wave = Math.sin(t * 5) * 5;
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath();
    ctx.moveTo(px + 5, topY + 10);
    ctx.quadraticCurveTo(px + 34, topY + 14 + wave, px + 60, topY + 26 + wave * 0.6);
    ctx.quadraticCurveTo(px + 34, topY + 34 + wave, px + 5, topY + 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff5df';
    ctx.beginPath();
    ctx.arc(px + 20, topY + 25, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  /* ---- Pixel-art sprites ---- */
  function drawPixelSprite(map, pal, cx, bottomY, px, flip) {
    var rows = map.length;
    var cols = map[0].length;
    var R = VIEW_SCALE || 1;
    /* snap each sprite pixel to whole device pixels: razor-sharp, seam-free pixel art */
    var step = Math.max(1, Math.round(px * R)) / R;
    var left = Math.round((cx - (cols * step) / 2) * R) / R;
    var top = Math.round((bottomY - rows * step) * R) / R;
    ctx.save();
    if (flip) {
      var axis = Math.round(cx * R) / R;
      ctx.translate(axis * 2, 0);
      ctx.scale(-1, 1);
    }
    for (var r = 0; r < rows; r++) {
      var row = map[r];
      for (var c = 0; c < cols; c++) {
        var ch = row.charAt(c);
        if (ch === '.') continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(left + c * step, top + r * step, step, step);
      }
    }
    ctx.restore();
  }

  var HERO_PAL = { R: '#e0392c', T: '#ff5a48', r: '#a8221a', S: '#ffd39b', s: '#e2a76f', H: '#5d3415', B: '#2b5fb8', L: '#4f86dd', b: '#1c3f82', Y: '#ffd35a', W: '#fff7ea', D: '#241a12', O: '#6b3d18', o: '#452509' };
  var P2_PAL = { R: '#2f9e54', T: '#63d68a', r: '#1d6e38', S: '#ffd39b', s: '#e2a76f', H: '#5d3415', B: '#5a4ab8', L: '#8676e0', b: '#352a82', Y: '#ffd35a', W: '#fff7ea', D: '#241a12', O: '#6b3d18', o: '#452509' };
  var GOOMBA_PAL = { M: '#b06832', m: '#7e4620', N: '#d38b52', W: '#ffffff', D: '#241a12', F: '#4a2a12' };
  var KING_PAL = { M: '#8a4ad8', m: '#5a2a96', N: '#c79aff', W: '#ffffff', D: '#2a103a', F: '#3a1a4a' };
  var BOSS_SPECS = {
    '1-1': { name: '蘑菇队长', hp: 2, pal: 'leaf', scale: 2.8, reward: 800, skills: ['charge'] },
    '1-2': { name: '洞窟蘑菇王', hp: 2, pal: 'cave', scale: 3.0, reward: 1000, skills: ['teleport', 'slam'] },
    '1-3': { name: '山谷蘑菇王', hp: 2, pal: 'hill', scale: 3.0, reward: 1200, skills: ['summon', 'charge'] },
    '2-1': { name: '法老蘑菇王', hp: 3, pal: 'sand', scale: 3.2, reward: 1500, skills: ['rocks', 'slam'] },
    '2-2': { name: '云端蘑菇王', hp: 3, pal: 'sky', scale: 3.2, reward: 1600, skills: ['summon', 'teleport'] },
    '2-3': { name: '风暴蘑菇王', hp: 3, pal: 'storm', scale: 3.2, reward: 1700, skills: ['ice', 'charge'] },
    '3-1': { name: '雪原蘑菇王', hp: 3, pal: 'snow', scale: 3.3, reward: 1800, skills: ['ice', 'rocks'] },
    '3-2': { name: '熔岩蘑菇王', hp: 3, pal: 'lava', scale: 3.4, reward: 1900, skills: ['fire', 'slam'] },
    '3-3': { name: '蘑菇王', hp: 3, pal: 'king', scale: 3.4, reward: 2000, skills: ['fire', 'summon', 'slam'], final: true },
    '4-1': { name: '彩虹蘑菇王', hp: 3, pal: 'rainbow', scale: 3.4, reward: 2500, skills: ['fire', 'ice', 'rocks', 'teleport', 'summon'] },
    '5-1a': { name: '御剑妖将', hp: 2, pal: 'xianxia', scale: 3.0, reward: 1200, skills: ['slam'] },
    '5-1b': { name: '魔道老祖', hp: 4, pal: 'xianxia', scale: 3.6, reward: 3000, skills: ['fire', 'teleport', 'summon', 'rocks', 'slam'] },
    '5-1c': { name: '混沌魔尊', hp: 7, pal: 'chaos', scale: 4.0, reward: 6000, skills: ['fire', 'ice', 'rocks', 'teleport', 'summon', 'slam', 'charge'], speedMul: 1.3 },
    'C-1': { name: '瞌睡蘑菇', hp: 2, pal: 'hill', scale: 2.8, reward: 800, skills: ['charge'] },
    'C-2': { name: '椰子蘑菇', hp: 2, pal: 'sand', scale: 2.9, reward: 900, skills: ['slam'] },
    'C-3': { name: '棉花糖蘑菇', hp: 3, pal: 'sky', scale: 3.0, reward: 1000, skills: ['summon'] },
    '6-1': { name: '进阶守卫·蘑菇密林', hp: 4, pal: 'king', scale: 3.4, reward: 3000, speedMul: 1.05, skills: ['charge', 'slam'] },
    '6-2': { name: '进阶守卫·尖刺洞窟', hp: 4, pal: 'lava', scale: 3.4, reward: 3150, speedMul: 1.06, skills: ['fire', 'teleport'] },
    '6-3': { name: '进阶守卫·风暴沙丘', hp: 4, pal: 'snow', scale: 3.5, reward: 3300, speedMul: 1.07, skills: ['slam', 'summon'] },
    '6-4': { name: '进阶守卫·断桥云海', hp: 5, pal: 'storm', scale: 3.5, reward: 3450, speedMul: 1.09, skills: ['fire', 'rocks', 'charge'] },
    '6-5': { name: '进阶守卫·极寒冰原', hp: 5, pal: 'sand', scale: 3.6, reward: 3600, speedMul: 1.10, skills: ['ice', 'teleport', 'summon'] },
    '6-6': { name: '进阶守卫·熔岩回廊', hp: 5, pal: 'sky', scale: 3.6, reward: 3750, speedMul: 1.11, skills: ['fire', 'slam', 'charge'] },
    '6-7': { name: '进阶守卫·星夜迷城', hp: 5, pal: 'rainbow', scale: 3.6, reward: 3900, speedMul: 1.12, skills: ['rocks', 'ice', 'slam'] },
    '6-8': { name: '进阶守卫·彩虹迷阵', hp: 6, pal: 'chaos', scale: 3.7, reward: 4050, speedMul: 1.13, skills: ['fire', 'teleport', 'summon', 'slam'] },
    '6-9': { name: '进阶守卫·暗影山谷', hp: 6, pal: 'cave', scale: 3.7, reward: 4200, speedMul: 1.15, skills: ['rocks', 'charge', 'summon', 'ice'] },
    '6-10': { name: '进阶守卫·王座前厅', hp: 6, pal: 'hill', scale: 3.8, reward: 4350, speedMul: 1.16, skills: ['fire', 'ice', 'slam', 'charge', 'teleport'] },
    'H-1': { name: '试炼魔王·试炼·疾风', hp: 5, pal: 'storm', scale: 3.6, reward: 4000, speedMul: 1.15, skills: ['fire', 'rocks', 'charge'] },
    'H-2': { name: '试炼魔王·试炼·烈焰', hp: 5, pal: 'sand', scale: 3.6, reward: 4300, speedMul: 1.17, skills: ['fire', 'rocks', 'charge', 'slam'] },
    'H-3': { name: '试炼魔王·试炼·严寒', hp: 6, pal: 'sky', scale: 3.7, reward: 4600, speedMul: 1.19, skills: ['fire', 'rocks', 'charge', 'slam', 'teleport'] },
    'H-4': { name: '试炼魔王·试炼·深渊', hp: 6, pal: 'rainbow', scale: 3.7, reward: 4900, speedMul: 1.20, skills: ['fire', 'rocks', 'charge'] },
    'H-5': { name: '试炼魔王·试炼·灼沙', hp: 6, pal: 'chaos', scale: 3.8, reward: 5200, speedMul: 1.22, skills: ['fire', 'rocks', 'charge', 'slam'] },
    'H-6': { name: '试炼魔王·试炼·苍穹', hp: 7, pal: 'cave', scale: 3.8, reward: 5500, speedMul: 1.24, skills: ['fire', 'ice', 'rocks', 'teleport', 'summon', 'slam', 'charge'] },
    'H-7': { name: '试炼魔王·试炼·霓虹', hp: 7, pal: 'hill', scale: 3.8, reward: 5800, speedMul: 1.26, skills: ['fire', 'ice', 'rocks', 'teleport', 'summon', 'slam', 'charge'] },
    'H-8': { name: '试炼魔王·试炼·炼狱', hp: 7, pal: 'xianxia', scale: 3.9, reward: 6100, speedMul: 1.28, skills: ['fire', 'ice', 'rocks', 'teleport', 'summon', 'slam', 'charge'] },
    'H-9': { name: '试炼魔王·试炼·永夜', hp: 8, pal: 'rainbow', scale: 3.9, reward: 6400, speedMul: 1.29, skills: ['fire', 'ice', 'rocks', 'teleport', 'summon', 'slam', 'charge'] },
    'H-10': { name: '试炼魔王·试炼·无光', hp: 8, pal: 'king', scale: 4.0, reward: 6700, speedMul: 1.31, skills: ['fire', 'ice', 'rocks', 'teleport', 'summon', 'slam', 'charge'] },
    'H-11': { name: '试炼魔王·试炼·霜牙', hp: 8, pal: 'lava', scale: 4.0, reward: 7000, speedMul: 1.33, skills: ['fire', 'ice', 'rocks', 'teleport', 'summon', 'slam', 'charge'] },
    'H-12': { name: '试炼魔王·终焉·极境', hp: 8, pal: 'snow', scale: 4.0, reward: 7300, speedMul: 1.35, skills: ['fire', 'ice', 'rocks', 'teleport', 'summon', 'slam', 'charge'], final: true }
  };
  var BOSS_PALS = {
    leaf: { M: '#4fae56', m: '#2f7a3a', N: '#a7efae', W: '#ffffff', D: '#143a1c', F: '#1f4a26' },
    cave: { M: '#5f6fd8', m: '#39459a', N: '#b4c0ff', W: '#ffffff', D: '#141a3a', F: '#212a5c' },
    hill: { M: '#e08a3c', m: '#a55a1c', N: '#ffd2a0', W: '#ffffff', D: '#3a2010', F: '#5a2e12' },
    sand: { M: '#d9b24c', m: '#9e7a24', N: '#ffe9a8', W: '#ffffff', D: '#3a2e10', F: '#5a4718' },
    sky:  { M: '#5ab7e8', m: '#2f7fb0', N: '#c2ebff', W: '#ffffff', D: '#10354a', F: '#1a4e6a' },
    storm: { M: '#4fc9b8', m: '#2a8a7e', N: '#b8fff4', W: '#ffffff', D: '#0e3a35', F: '#165a52' },
    snow: { M: '#9fd6ff', m: '#5f9ad0', N: '#e6f7ff', W: '#ffffff', D: '#1c3a56', F: '#2a5878' },
    lava: { M: '#e8552e', m: '#9a2a14', N: '#ffb37a', W: '#ffe9d2', D: '#330d08', F: '#551a0e' },
    xianxia: { M: '#5ad8c8', m: '#2f8f88', N: '#ffe9a6', W: '#ffffff', D: '#0e2a2a', F: '#1a4a48' },
    chaos: { M: '#a03ad8', m: '#5a1a8a', N: '#ffd35a', W: '#ffffff', D: '#1a0a2a', F: '#2f1248' }
  };
  function bossPalette(b, t) {
    if (b.palKey === 'rainbow') {
      var h = ((Math.floor(t * 90) % 360) + 360) % 360;
      return {
        M: 'hsl(' + h + ', 85%, 55%)',
        m: 'hsl(' + ((h + 40) % 360) + ', 80%, 38%)',
        N: 'hsl(' + ((h + 180) % 360) + ', 95%, 78%)',
        W: '#ffffff',
        D: 'hsl(' + ((h + 220) % 360) + ', 60%, 18%)',
        F: 'hsl(' + ((h + 60) % 360) + ', 70%, 26%)'
      };
    }
    return BOSS_PALS[b.palKey] || KING_PAL;
  }

  var HERO_HEAD = ["......RRRRRR....", "....RTTRRRRRRR..", "...RRRRRRWWRRR..", "..RRRRRRRWWRRRR.", "..rRRRRRRRrrrrr.", "..HHHSSSSSSSS...", "..HHSSSSSDSSs...", "..HHSSSSSDSSSS..", "...HHSSSSSSSS...", "...ssHHHHHHHHs..", "....SSSSHHHH....", "...RRRRRRRRRR...", ".RRRRBBRRRBBRRR.", ".RRRRBLRRRLBRRR.", ".RRBBBYBBBYBBRR.", ".RSBBBBBBBBBRRS.", "..bBBBBBBBBBBb..", "..bBBBBBBBBBBb.."];
  var HERO_IDLE = HERO_HEAD.concat(["..BBBBB..BBBBB..", "..bBBBB..bBBBB..", "..OOOOO..OOOOOO.", ".OOOOOO..OOOOOOO", ".oooooo..ooooooo", "................"]);
  var HERO_WALK1 = HERO_HEAD.concat(["..BBBBB..BBBBB..", ".bBBBB....bBBBB.", ".OOOOO....OOOOO.", "OOOOOO....OOOOOO", "oooooo....oooooo", "................"]);
  var HERO_WALK2 = HERO_HEAD.concat(["..BBBBB..BBBBB..", "...BBBB..bBBBB..", "...OOOO..OOOO...", "..OOOOO..OOOOO..", "..ooooo..ooooo..", "................"]);
  var HERO_JUMP = HERO_HEAD.concat(["..BBBBB..BBBBB..", ".bBBBB....bBBBB.", ".OOOOO....OOOOO.", "..OOOO....OOOO..", "..oooo....oooo..", "................"]);
  var GOOMBA_WALK1 = [".....MMMMMM.....", "...MMMMMMMMMM...", "..MMMMMMMMMMMM..", ".MMMMNNMMMMMMMM.", "MMMNNMMMMMMMMMMM", "MMMMMMMMMMMMMMMM", "MWWWWMMMMMMWWWWM", "MWDDWMMMMMMWDDWM", "MWDDWMMMMMMWDDWM", "MWWWWMMMMMMWWWWM", "MMMMMDDDDDDMMMMM", "MMMMMMMMMMMMMMMM", "MMMMMMMMMMMMMMMM", ".MFFFFMMMMFFFFM.", ".FFFFFMMMMFFFFF.", "..FFFFMMMMFFFF.."];
  var GOOMBA_WALK2 = [".....MMMMMM.....", "...MMMMMMMMMM...", "..MMMMMMMMMMMM..", ".MMMMNNMMMMMMMM.", "MMMNNMMMMMMMMMMM", "MMMMMMMMMMMMMMMM", "MWWWWMMMMMMWWWWM", "MWDDWMMMMMMWDDWM", "MWDDWMMMMMMWDDWM", "MWWWWMMMMMMWWWWM", "MMMMMDDDDDDMMMMM", "MMMMMMMMMMMMMMMM", "MMMMMMMMMMMMMMMM", "MMFFFMMMMMMFFFMM", "MFFFFFMMMMFFFFM.", ".FFFFFMMMMFFFFF."];

  function drawEnemies(t) {
    for (var i = 0; i < level.enemies.length; i++) {
      var e = level.enemies[i];
      if (e.x < camX - 140 || e.x > camX + W + 140) continue;
      ctx.save();
      if (e.dead) {
        var k = Math.max(0, e.deadT / 0.5);
        ctx.globalAlpha = k;
        ctx.translate(e.x + e.w / 2, e.y + e.h + 4);
        ctx.scale(1.15, 0.4);
        drawPixelSprite(GOOMBA_WALK1, GOOMBA_PAL, 0, 0, 2, false);
      } else {
        var map = (Math.floor(t * 7 + e.x * 0.03) % 2 === 0) ? GOOMBA_WALK1 : GOOMBA_WALK2;
        drawPixelSprite(map, GOOMBA_PAL, e.x + e.w / 2, e.y + e.h + 1, 2, false);
      }
      ctx.restore();
    }
  }

  function drawPlayer(t) {
    var ch = curChar();
    ctx.save();
    if (p.invuln > 0 && Math.floor(t * 22) % 2 === 0) ctx.globalAlpha = 0.4;
    var cx = p.x + p.w / 2;
    var bottomY = p.y + p.h + 1;

    /* shield bubble */
    if (p.buffs.shield) {
      var sr = 23 + Math.sin(t * 4) * 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 200, 255, .85)';
      ctx.fillStyle = 'rgba(110, 200, 255, .16)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, p.y + p.h / 2, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, .75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, p.y + p.h / 2, sr - 4, -2.4, -1.2);
      ctx.stroke();
      ctx.restore();
    }
    /* rainbow glow while star is active */
    if (p.buffs.star > 0) {
      var hue = Math.floor(t * 360) % 360;
      ctx.save();
      ctx.globalAlpha *= 0.6;
      var sg = ctx.createRadialGradient(cx, p.y + p.h / 2, 4, cx, p.y + p.h / 2, 36);
      sg.addColorStop(0, 'hsla(' + hue + ', 100%, 72%, .9)');
      sg.addColorStop(1, 'hsla(' + ((hue + 90) % 360) + ', 100%, 72%, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(cx, p.y + p.h / 2, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /* giant golden aura */
    if (p.buffs.giant > 0) {
      ctx.save();
      ctx.globalAlpha *= 0.5;
      var gg = ctx.createRadialGradient(cx, p.y + p.h / 2, 4, cx, p.y + p.h / 2, 48);
      gg.addColorStop(0, 'rgba(255, 180, 80, .88)');
      gg.addColorStop(1, 'rgba(255, 180, 80, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(cx, p.y + p.h / 2, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    var map;
    if (!p.onGround) {
      map = HERO_JUMP;
    } else if (Math.abs(p.vx) > 20) {
      map = (Math.floor(p.walkT * 11) % 2 === 0) ? HERO_WALK1 : HERO_WALK2;
    } else {
      map = HERO_IDLE;
    }
    if (p.flipT > 0) {
      var ang = (1 - p.flipT / 0.38) * Math.PI * 2;
      var cyMid = p.y + p.h / 2;
      ctx.translate(cx, cyMid);
      ctx.rotate(p.facing < 0 ? -ang : ang);
      ctx.translate(-cx, -cyMid);
    }
    var drawScale = ch.scale * (p.buffs.giant > 0 ? 1.5 : 1);
    drawPixelSprite(map, charPalette(selectedChar), cx, bottomY, drawScale, p.facing < 0);
    ctx.restore();
  }

  function drawRewardIcon(kind, cx, cy, sz, t) {
    var glowMap = {
      star: '255, 220, 110', shield: '120, 200, 255', bolt: '255, 240, 120',
      magnet: '255, 130, 130', heart: '255, 110, 130', gem: '120, 240, 255',
      clock: '150, 220, 255', x2: '255, 140, 220', giant: '255, 170, 90', chest: '255, 200, 110',
      blind: '150, 100, 220', hurt: '255, 70, 80', invert: '255, 150, 70',
      slip: '140, 225, 255', heavy: '170, 150, 130', broke: '200, 150, 230'
    };
    var glowCol = glowMap[kind] || '120, 240, 255';
    var rg = ctx.createRadialGradient(cx, cy, 1, cx, cy, sz * 2);
    rg.addColorStop(0, 'rgba(' + glowCol + ', .55)');
    rg.addColorStop(1, 'rgba(' + glowCol + ', 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, cy, sz * 2, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 'star') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(t * 2.5 + cx) * 0.14);
      traceStar(sz * 1.08, sz * 0.5, 5);
      ctx.fillStyle = '#ffd23f';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#b8780a';
      ctx.stroke();
      ctx.fillStyle = '#5a3a08';
      ctx.fillRect(-4.5, -2, 2.4, 3.4);
      ctx.fillRect(2.1, -2, 2.4, 3.4);
      ctx.fillStyle = 'rgba(255,255,255,.65)';
      ctx.fillRect(-2, -8, 3, 2.4);
      ctx.restore();
    } else if (kind === 'shield') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.84, -sz * 0.6);
      ctx.lineTo(sz * 0.84, sz * 0.12);
      ctx.quadraticCurveTo(sz * 0.8, sz * 0.72, 0, sz);
      ctx.quadraticCurveTo(-sz * 0.8, sz * 0.72, -sz * 0.84, sz * 0.12);
      ctx.lineTo(-sz * 0.84, -sz * 0.6);
      ctx.closePath();
      ctx.fillStyle = '#4aa8ff';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#1f5fa8';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.fillRect(-sz * 0.48, -sz * 0.52, sz * 0.52, sz * 0.16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -sz * 0.22, 4, sz * 0.56);
      ctx.fillRect(-sz * 0.3, -sz * 0.02, sz * 0.6, 4);
      ctx.restore();
    } else if (kind === 'bolt') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.08);
      ctx.beginPath();
      ctx.moveTo(sz * 0.18, -sz);
      ctx.lineTo(-sz * 0.66, sz * 0.08);
      ctx.lineTo(-sz * 0.08, sz * 0.08);
      ctx.lineTo(-sz * 0.24, sz);
      ctx.lineTo(sz * 0.68, -sz * 0.12);
      ctx.lineTo(sz * 0.1, -sz * 0.12);
      ctx.closePath();
      ctx.fillStyle = '#ffe24a';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#b0741a';
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'magnet') {
      ctx.save();
      ctx.translate(cx, cy + 2);
      ctx.lineWidth = sz * 0.42;
      ctx.strokeStyle = '#e84a4a';
      ctx.beginPath();
      ctx.arc(0, sz * 0.15, sz * 0.62, Math.PI, 0, false);
      ctx.stroke();
      ctx.fillStyle = '#e84a4a';
      ctx.fillRect(-sz * 0.62 - sz * 0.21, sz * 0.15, sz * 0.42, sz * 0.55);
      ctx.fillRect(sz * 0.62 - sz * 0.21, sz * 0.15, sz * 0.42, sz * 0.55);
      ctx.fillStyle = '#4aa8ff';
      ctx.fillRect(-sz * 0.62 - sz * 0.21, sz * 0.56, sz * 0.42, sz * 0.18);
      ctx.fillRect(sz * 0.62 - sz * 0.21, sz * 0.56, sz * 0.42, sz * 0.18);
      ctx.restore();
    } else if (kind === 'heart') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#ff5a70';
      ctx.beginPath();
      ctx.arc(-sz * 0.38, -sz * 0.18, sz * 0.45, 0, Math.PI * 2);
      ctx.arc(sz * 0.38, -sz * 0.18, sz * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-sz * 0.8, 0.02);
      ctx.lineTo(sz * 0.8, 0.02);
      ctx.lineTo(0, sz * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.beginPath();
      ctx.arc(-sz * 0.42, -sz * 0.3, sz * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (kind === 'clock') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.92, 0, Math.PI * 2);
      ctx.fillStyle = '#f2fbff';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#2f7ea8';
      ctx.stroke();
      ctx.strokeStyle = '#2f4e6a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -sz * 0.55);
      ctx.moveTo(0, 0);
      ctx.lineTo(sz * 0.4, sz * 0.18);
      ctx.stroke();
      ctx.fillStyle = '#2f7ea8';
      ctx.fillRect(-2, -sz * 1.16, 4, 5);
      ctx.restore();
    } else if (kind === 'x2') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#ff8ad8';
      ctx.fillRect(-sz * 0.9, -sz * 0.65, sz * 1.8, sz * 1.3);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#8a2a68';
      ctx.strokeRect(-sz * 0.9, -sz * 0.65, sz * 1.8, sz * 1.3);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold ' + Math.round(sz * 1.05) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('x2', 0, 1);
      ctx.restore();
    } else if (kind === 'giant') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#ff9a4d';
      ctx.beginPath();
      ctx.arc(0, sz * 0.22, sz * 0.66, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffe2c4';
      ctx.fillRect(-sz * 0.3, sz * 0.18, sz * 0.6, sz * 0.5);
      ctx.fillStyle = '#fff3e6';
      ctx.beginPath();
      ctx.arc(-sz * 0.26, -sz * 0.2, sz * 0.16, 0, Math.PI * 2);
      ctx.arc(sz * 0.28, -sz * 0.12, sz * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#a04a12';
      ctx.beginPath();
      ctx.arc(0, sz * 0.22, sz * 0.66, Math.PI, 0);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'chest') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#b0702a';
      ctx.fillRect(-sz * 0.85, -sz * 0.15, sz * 1.7, sz * 0.95);
      ctx.fillStyle = '#d98a2e';
      ctx.fillRect(-sz * 0.85, -sz * 0.62, sz * 1.7, sz * 0.5);
      ctx.fillStyle = '#ffd35a';
      ctx.fillRect(-sz * 0.85, -sz * 0.2, sz * 1.7, sz * 0.16);
      ctx.fillRect(-sz * 0.14, -sz * 0.28, sz * 0.28, sz * 0.42);
      ctx.strokeStyle = '#6b3f10';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-sz * 0.85, -sz * 0.62, sz * 1.7, sz * 1.42);
      ctx.restore();
    } else {
      /* gem */
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.85, -sz * 0.15);
      ctx.lineTo(0, sz);
      ctx.lineTo(-sz * 0.85, -sz * 0.15);
      ctx.closePath();
      ctx.fillStyle = '#6fe8ff';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#1f8fb8';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.42, -sz * 0.15);
      ctx.lineTo(sz * 0.42, -sz * 0.15);
      ctx.moveTo(0, -sz);
      ctx.lineTo(0, sz);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawItems(t) {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var cx = it.x + it.w / 2;
      var cy = it.y + it.h / 2 + Math.sin(t * 4 + i * 1.4) * 3;
      drawRewardIcon(it.kind, cx, cy, 15, t);
    }
  }

  function drawPlatforms(t) {
    var th = THEMES[level.theme];
    for (var i = 0; i < level.plats.length; i++) {
      var pl = level.plats[i];
      var x = pl.x, y = pl.y, w = pl.w, h = pl.h;
      ctx.fillStyle = th.stoneDark;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = th.stone;
      ctx.fillRect(x + 2, y + 2, w - 4, h - 6);
      ctx.fillStyle = th.stoneHi;
      ctx.fillRect(x + 4, y + 2, w - 8, 4);
      ctx.fillStyle = 'rgba(255, 255, 255, .35)';
      ctx.fillRect(x, y, w, 2);
      for (var k = 0; k < w; k += 40) {
        ctx.fillStyle = th.stoneDark;
        ctx.fillRect(x + k + 6, y + 8, 4, 4);
        ctx.fillRect(x + k + 30, y + 8, 4, 4);
      }
      var pulse = 0.5 + 0.5 * Math.sin(t * 5 + i);
      ctx.fillStyle = 'rgba(255, 226, 120, ' + (0.35 + 0.45 * pulse).toFixed(2) + ')';
      if (pl.axis === 'x') {
        ctx.fillRect(x + w / 2 - 12, y + h + 3, 24, 3);
        ctx.fillRect(x + w / 2 - 16, y + h + 3, 4, 3);
        ctx.fillRect(x + w / 2 + 12, y + h + 3, 4, 3);
      } else {
        ctx.fillRect(x + w / 2 - 2, y + h + 3, 4, 8);
        ctx.fillRect(x + w / 2 - 6, y + h + 8, 12, 3);
      }
    }
  }

  function drawPet(t) {
    var pos = petPosition(levelTime);
    ctx.save();
    var glow = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, 16);
    glow.addColorStop(0, 'rgba(255, 236, 150, .75)');
    glow.addColorStop(1, 'rgba(255, 236, 150, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(Math.sin(t * 2.2) * 0.3);
    traceStar(8.5, 3.8, 5);
    ctx.fillStyle = '#ffe67a';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#b8860b';
    ctx.stroke();
    ctx.fillStyle = '#5a3a08';
    ctx.fillRect(-2.6, -1.5, 1.6, 2.4);
    ctx.fillRect(1.2, -1.5, 1.6, 2.4);
    ctx.restore();
  }

  function drawBoss(t) {
    var b = level.boss;
    if (!b) return;
    if (!b.active && !b.dead) return;
    var cx = b.x + b.w / 2;
    var bottomY = b.y + b.h + 1;
    var sc = b.scale || 3.4;
    var k = sc / 3.4;
    var pal = bossPalette(b, t);
    ctx.save();
    if (b.dead) {
      var dk = Math.max(0, b.deadT / 0.9);
      ctx.globalAlpha = dk;
      ctx.translate(cx, bottomY);
      ctx.scale(1.15, 0.4 + 0.15 * (1 - dk));
      drawPixelSprite(GOOMBA_WALK1, pal, 0, 0, sc, false);
      ctx.restore();
      return;
    }
    if (b.hurtT > 0 && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha = 0.55;
    var map = (Math.floor(t * 6) % 2 === 0) ? GOOMBA_WALK1 : GOOMBA_WALK2;
    drawPixelSprite(map, pal, cx, bottomY, sc, false);
    /* crown, tinted per boss (rainbow boss cycles hue) */
    var crownC = b.palKey === 'rainbow'
      ? ('hsl(' + ((Math.floor(t * 120) % 360) + 360) % 360 + ', 95%, 62%)')
      : (b.palKey === 'snow' ? '#cfeeff' : (b.palKey === 'lava' ? '#ffcf4a' : (b.palKey === 'leaf' ? '#ffe066' : '#ffd23f')));
    var cw = Math.round(40 * k);
    fillSnap(cx - cw / 2, b.y - Math.round(14 * k), cw, Math.round(8 * k), crownC);
    fillSnap(cx - Math.round(22 * k), b.y - Math.round(22 * k), Math.round(8 * k), Math.round(12 * k), crownC);
    fillSnap(cx - Math.round(5 * k), b.y - Math.round(26 * k), Math.round(10 * k), Math.round(16 * k), crownC);
    fillSnap(cx + Math.round(14 * k), b.y - Math.round(22 * k), Math.round(8 * k), Math.round(12 * k), crownC);
    var gemC = b.palKey === 'rainbow'
      ? ('hsl(' + ((Math.floor(t * 120) + 180) % 360) + ', 95%, 60%)')
      : '#e0392c';
    fillSnap(cx - Math.round(5 * k), b.y - Math.round(25 * k), Math.round(4 * k), Math.round(4 * k), gemC);
    fillSnap(cx - cw / 2, b.y - Math.round(8 * k), cw, 2, '#8a5a08');
    /* hp pips */
    var pips = b.maxHp;
    var py = b.y - Math.round(40 * k) - 10;
    for (var i = 0; i < pips; i++) {
      var px0 = cx - (pips * 16) / 2 + i * 16;
      fillSnap(px0, py, 11, 8, i < b.hp ? '#ff5a70' : 'rgba(255, 255, 255, .28)');
      ctx.strokeStyle = 'rgba(0, 0, 0, .4)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px0, py, 11, 8);
    }
    /* dizzy stars when stunned (e.g. after slamming into the arena wall) */
    if (b.stunT > 0) {
      for (var s = 0; s < 3; s++) {
        var ang = t * 5 + s * 2.1;
        var sx2 = cx + Math.cos(ang) * 20;
        var sy2 = b.y - Math.round(30 * k) - 8 + Math.sin(ang * 2) * 4;
        fillSnap(sx2 - 4, sy2 - 1, 8, 2, '#ffe066');
        fillSnap(sx2 - 1, sy2 - 4, 2, 8, '#ffe066');
      }
    }
    /* dash speed lines */
    if (b.dashT > 0) {
      var ddir = b.dashDir || 1;
      for (var sl = 0; sl < 3; sl++) {
        fillSnap(cx - ddir * (34 + sl * 12) * k, b.y + 10 + sl * 12 * k, 16 * k, 4, 'rgba(255, 255, 255, .55)');
      }
    }
    ctx.restore();
  }

  function drawBossIntro(t) {
    var b = level.boss;
    if (!b || !bossIntro) return;
    var inK = Math.min(1, bossIntro.t / 0.35);
    var outK = Math.min(1, Math.max(0, (bossIntro.dur - bossIntro.t) / 0.3));
    var vis = Math.min(inK, outK);
    var barH = 56 * vis;
    ctx.fillStyle = '#07050c';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);
    ctx.fillStyle = 'rgba(255, 120, 110, .65)';
    ctx.fillRect(0, barH, W, 2);
    ctx.fillRect(0, H - barH - 2, W, 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (bossIntro.t < 2.1) {
      var blink = (Math.sin(t * 14) > 0) ? 1 : 0.35;
      ctx.font = 'bold 16px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = 'rgba(255, 110, 100, ' + (blink * vis).toFixed(2) + ')';
      ctx.fillText('⚠ WARNING · BOSS 出现 ⚠', W / 2, barH / 2 + 1);
    } else {
      ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.55 * vis).toFixed(2) + ')';
      ctx.fillText('击败它才能到达终点旗杆！', W / 2, barH / 2 + 1);
    }
    /* name banner */
    var bandH = 96;
    ctx.fillStyle = 'rgba(10, 6, 18, ' + (0.72 * vis).toFixed(2) + ')';
    ctx.fillRect(0, H / 2 - bandH / 2, W, bandH);
    ctx.fillStyle = 'rgba(255, 226, 150, ' + (0.75 * vis).toFixed(2) + ')';
    ctx.fillRect(0, H / 2 - bandH / 2, W, 2);
    ctx.fillRect(0, H / 2 + bandH / 2 - 2, W, 2);
    var slide = (1 - outK) * -46 + (1 - inK) * 46;
    ctx.globalAlpha = vis;
    ctx.font = 'bold 40px "PingFang SC", "Microsoft YaHei", serif';
    ctx.fillStyle = '#ffe28a';
    ctx.fillText('「' + b.name + '」现身！', W / 2 + slide, H / 2 - 12);
    ctx.font = 'bold 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#ffb0a8';
    ctx.fillText(LEVELS[currentLevel].code + (b.total > 1 ? ' 第 ' + b.order + '/' + b.total + ' 关 BOSS' : ' 守关 BOSS') + ' · 踩头 / 盾反 / 引它撞墙 · 血量 ' + b.maxHp + ' · 奖励 ' + (b.reward || 2000) + ' 分', W / 2 - slide, H / 2 + 24);
    ctx.globalAlpha = 1;
    ctx.textBaseline = 'alphabetic';
  }

  function drawTutorialHints(t) {
    if (!noviceAssistOn()) return;
    var hints = [
      { x: 175, y: 356, text: '← → / A D 移动' },
      { x: 470, y: 330, text: '空格 / ↑ 跳跃 · 空中再按 = 二段跳' },
      { x: 790, y: 356, text: '顶问号砖 · 彩色星砖有奖也有陷阱' }
    ];
    ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < hints.length; i++) {
      var hy = hints[i].y + Math.sin(t * 2.6 + i * 1.3) * 4;
      var hw = ctx.measureText(hints[i].text).width / 2 + 12;
      ctx.fillStyle = 'rgba(16, 12, 28, .78)';
      ctx.fillRect(hints[i].x - hw, hy - 13, hw * 2, 26);
      ctx.strokeStyle = 'rgba(160, 255, 190, .55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(hints[i].x - hw + 0.5, hy - 12.5, hw * 2 - 1, 25);
      ctx.fillStyle = '#d6ffe3';
      ctx.fillText(hints[i].text, hints[i].x, hy + 1);
    }
  }

  function drawBeds(t) {
    if (!level.beds) return;
    for (var i = 0; i < level.beds.length; i++) {
      var b = level.beds[i];
      if (b.x + b.w < camX - 80 || b.x > camX + W + 80) continue;
      var x = b.x, y = b.y;
      /* soft pixel shadow */
      fillSnap(x - 2, y + b.h, b.w + 4, 4, 'rgba(0, 0, 0, .22)');
      /* headboard + footboard */
      fillSnap(x - 4, y - 12, 8, 34, '#6b4522');
      fillSnap(x - 4, y - 14, 8, 4, '#8a5a2b');
      fillSnap(x + b.w - 4, y - 4, 6, 26, '#6b4522');
      /* frame */
      fillSnap(x, y + 14, b.w, 8, '#8a5a2b');
      fillSnap(x + 2, y + 16, b.w - 4, 3, '#a8733f');
      /* mattress */
      fillSnap(x + 2, y + 2, b.w - 4, 13, '#f5efe0');
      /* pillow */
      fillSnap(x + 5, y, 18, 10, '#ffffff');
      fillSnap(x + 5, y, 3, 10, '#d9d4c6');
      /* blanket: green = active respawn bed, orange = still has a sleep left (assist), grey-blue = used up, red = untouched */
      var partial = !b.used && (b.uses || 0) > 0;
      var c1 = b.active ? '#3fc060' : (b.used ? '#8a95a8' : (partial ? '#f0a53c' : '#e23b3a'));
      var c2 = b.active ? '#8cf0a4' : (b.used ? '#b8c2d2' : (partial ? '#ffd08a' : '#ff7a6e'));
      var c3 = b.active ? '#2a9a4a' : (b.used ? '#66717f' : (partial ? '#b87820' : '#b22a22'));
      fillSnap(x + 25, y + 2, b.w - 28, 13, c1);
      fillSnap(x + 25, y + 2, b.w - 28, 4, c2);
      fillSnap(x + 25, y + 12, b.w - 28, 3, c3);
      if (b.active) {
        /* golden pixel star marker above the active respawn bed */
        var bob = Math.floor(Math.sin(t * 4) * 3);
        var sx = x + b.w / 2;
        fillSnap(sx - 3, y - 38 + bob, 6, 14, '#ffd35a');
        fillSnap(sx - 9, y - 34 + bob, 18, 6, '#ffd35a');
        fillSnap(sx - 2, y - 36 + bob, 2, 5, '#fff7d0');
      }
      if (b === curNearBed && state === 'playing') {
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var hint;
        if (b.used) hint = b.active ? '这张床已睡完 · 当前重生点' : '这张床已睡完（每张床只能睡一次）';
        else if ((b.uses || 0) > 0) hint = '新手辅助：还可再睡 ' + (bedMaxUses() - b.uses) + ' 次（+1 生命）';
        else hint = b.active ? '已在此重生' : ('按 E 或点「睡觉」（+1 生命' + (bedMaxUses() > 1 ? ' · 新手辅助可睡 2 次' : '') + '）');
        var hw = ctx.measureText(hint).width / 2 + 9;
        var hx = x + b.w / 2;
        var hy = y - (b.active ? 54 : 36) + Math.sin(t * 5) * 2;
        ctx.fillStyle = 'rgba(18, 12, 30, .85)';
        ctx.fillRect(hx - hw, hy - 10, hw * 2, 20);
        ctx.fillStyle = '#fff3c4';
        ctx.fillText(hint, hx, hy);
      }
    }
  }

  function drawFx(t) {
    var i;
    for (i = 0; i < particles.length; i++) {
      var pt = particles[i];
      var a = Math.max(0, pt.life / pt.max);
      ctx.globalAlpha = a;
      if (pt.kind === 'coin') {
        var sx = Math.max(0.3, Math.abs(Math.cos(t * 12)));
        var hw = Math.max(2, Math.round(pt.size * sx));
        fillSnap(pt.x - hw, pt.y - pt.size, hw * 2, pt.size * 2, '#a8680c');
        fillSnap(pt.x - hw + 2, pt.y - pt.size + 2, Math.max(2, hw * 2 - 4), pt.size * 2 - 4, '#ffc933');
        fillSnap(pt.x - hw + 4, pt.y - pt.size + 4, Math.max(2, hw - 3), 4, '#fff3b0');
      } else {
        fillSnap(pt.x - pt.size, pt.y - pt.size, pt.size * 2, pt.size * 2, pt.color);
      }
    }
    ctx.globalAlpha = 1;

    for (i = 0; i < floats.length; i++) {
      var f = floats[i];
      var fa = Math.max(0, f.life / f.max);
      ctx.globalAlpha = fa;
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(40, 24, 8, .55)';
      ctx.fillText(f.text, f.x + 1, f.y - (1 - fa) * 34 + 1);
      ctx.fillStyle = f.color || '#fff3c4';
      ctx.fillText(f.text, f.x, f.y - (1 - fa) * 34);
    }
    ctx.globalAlpha = 1;
  }

  function drawAmbient(t) {
    var th = THEMES[level.theme];
    var i, f, x, y, sz;
    if (th.snow) {
      for (i = 0; i < FLAKES.length; i++) {
        f = FLAKES[i];
        y = (f.y + t * f.sp) % H;
        x = (f.x + Math.sin(t * 1.3 + f.ph) * 22 - t * 10) % W;
        if (x < 0) x += W;
        sz = Math.max(2, Math.round(f.s * 2));
        fillSnap(x, y, sz, sz, 'rgba(255, 255, 255, .88)');
      }
    }
    if (th.fireflies) {
      for (i = 0; i < EMBERS.length; i += 2) {
        f = EMBERS[i];
        x = (f.x + Math.sin(t * 0.9 + f.ph) * 44) % W;
        if (x < 0) x += W;
        y = (f.y + Math.cos(t * 0.7 + f.ph) * 32) % H;
        if (y < 0) y += H;
        var fa = 0.35 + 0.4 * Math.abs(Math.sin(t * 2.2 + f.ph));
        sz = Math.max(3, Math.round((f.s + 0.6) * 2));
        fillSnap(x - sz / 2, y - sz / 2, sz, sz, 'rgba(190, 255, 140, ' + fa.toFixed(2) + ')');
        fillSnap(x - sz / 4, y - sz / 2, Math.max(1, sz / 2), Math.max(1, sz / 2), 'rgba(255, 255, 220, ' + (fa * 0.9).toFixed(2) + ')');
      }
    }
    if (th.wind) {
      for (i = 0; i < 16; i++) {
        var wx2 = (i * 139 + t * (280 + (i % 4) * 70)) % (W + 140) - 70;
        var wy2 = 40 + ((i * 79) % (H - 130));
        fillSnap(wx2, wy2, 26 + (i % 3) * 14, 2, th.windCol || 'rgba(255,255,255,.35)');
      }
    }
    if (th.leaves) {
      var lcols = th.leafCols || ['#ff9a3c', '#ffd35a', '#e8552e'];
      for (i = 0; i < FLAKES.length; i++) {
        f = FLAKES[i];
        y = (f.y + t * f.sp * 0.8) % H;
        x = (f.x + Math.sin(t * 1.1 + f.ph) * 34 - t * 22) % W;
        if (x < 0) x += W;
        sz = Math.max(3, Math.round(f.s * 3));
        fillSnap(x, y, sz + 3, sz, lcols[i % lcols.length]);
        fillSnap(x + (i % 2 ? 2 : -2), y + 1, 2, Math.max(1, sz - 2), 'rgba(0,0,0,.18)');
      }
    }
    if (th.petals) {
      for (i = 0; i < FLAKES.length; i++) {
        f = FLAKES[i];
        y = (f.y + t * f.sp * 0.55) % H;
        x = (f.x + Math.sin(t * 1.5 + f.ph) * 40 - t * 16) % W;
        if (x < 0) x += W;
        sz = Math.max(2, Math.round(f.s * 2));
        fillSnap(x, y, sz + 2, sz, i % 3 === 0 ? '#ffd1ec' : '#ff9ad0');
      }
    }
    if (th.bubbles) {
      for (i = 0; i < EMBERS.length; i += 2) {
        f = EMBERS[i];
        y = H - ((f.y + t * f.sp * 0.65) % H);
        x = (f.x + Math.sin(t * 1.4 + f.ph) * 18) % W;
        if (x < 0) x += W;
        sz = Math.max(4, Math.round((f.s + 0.8) * 3));
        fillSnap(x, y, sz, sz, 'rgba(110, 240, 220, .28)');
        fillSnap(x + 2, y + 2, Math.max(2, sz - 4), Math.max(2, sz - 4), 'rgba(10, 40, 50, .5)');
        fillSnap(x + 2, y + 2, 2, 2, 'rgba(210, 255, 250, .8)');
      }
    }
    if (level.theme === 'hyperspace') {
      var wvNow = endlessOn() ? endlessRun.wave : 1;
      for (i = 0; i < 12; i++) {
        var wsx = W + 120 - ((i * 193 + t * (170 + wvNow * 26 + (i % 4) * 45)) % (W + 320));
        var wsy = 26 + ((i * 83) % (H - 120));
        fillSnap(wsx, wsy, 16 + (i % 3) * 10 + Math.min(34, wvNow * 3), 2, 'rgba(255, 255, 255, ' + (0.16 + (i % 3) * 0.08).toFixed(2) + ')');
      }
    }
    if (th.goldMotes) {
      for (i = 0; i < EMBERS.length; i += 2) {
        f = EMBERS[i];
        y = H - ((f.y * 0.9 + t * f.sp * 0.4) % H);
        x = (f.x + Math.sin(t * 0.8 + f.ph) * 36) % W;
        if (x < 0) x += W;
        var ga = 0.32 + 0.45 * Math.abs(Math.sin(t * 2.1 + f.ph));
        sz = Math.max(2, Math.round(f.s * 2));
        fillSnap(x, y, sz, sz, 'rgba(255, 226, 130, ' + ga.toFixed(2) + ')');
      }
    }
    if (th.ember) {
      for (i = 0; i < EMBERS.length; i++) {
        f = EMBERS[i];
        y = H - ((f.y + t * f.sp) % H);
        x = (f.x + Math.sin(t * 1.8 + f.ph) * 26) % W;
        if (x < 0) x += W;
        var a = 0.35 + 0.3 * Math.sin(t * 4 + f.ph);
        sz = Math.max(2, Math.round(f.s * 2));
        fillSnap(x, y, sz, sz, 'rgba(255, ' + (130 + (i % 3) * 30) + ', 70, ' + a.toFixed(2) + ')');
      }
    }
  }

  function render(t) {
    var th = THEMES[level.theme];
    ctx.setTransform(VIEW_SCALE, 0, 0, VIEW_SCALE, 0, 0);
    ctx.save();
    if (shakeT > 0 && settings.shake) {
      var k = shakeT / 0.35;
      ctx.translate((Math.random() * 2 - 1) * shakeMag * k, (Math.random() * 2 - 1) * shakeMag * k);
    }

    /* sky (rainbow level cycles hues) */
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    if (level.theme === 'hyperdrive') {
      sky.addColorStop(0, '#0a0620');
    } else if (level.theme === 'hyperspace') {
      var hs0 = (t * 24) % 360;
      sky.addColorStop(0, 'hsl(' + hs0 + ', 70%, 10%)');
      sky.addColorStop(0.55, 'hsl(' + ((hs0 + 60) % 360) + ', 65%, 20%)');
      sky.addColorStop(1, 'hsl(' + ((hs0 + 130) % 360) + ', 60%, 28%)');
    } else if (level.theme === 'rainbow') {
      var h0 = (t * 40) % 360;
      sky.addColorStop(0, 'hsl(' + h0 + ', 90%, 78%)');
      sky.addColorStop(0.5, 'hsl(' + ((h0 + 70) % 360) + ', 92%, 82%)');
      sky.addColorStop(1, 'hsl(' + ((h0 + 150) % 360) + ', 88%, 86%)');
    } else {
      sky.addColorStop(0, th.skyTop);
      sky.addColorStop(1, th.skyBot);
    }
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, W + 40, H + 40);

    drawBackdrop(t);

    ctx.save();
    ctx.translate(-Math.round(camX), 0);
    drawTiles(t);
    drawDecor(t);
    drawFlag(t);
    drawBeds(t);
    drawTutorialHints(t);
    drawPlatforms(t);
    drawItems(t);
    drawGifts(t);
    drawEnemies(t);
    drawBoss(t);
    drawBossHazards(t);
    drawPlayer2(t);
    drawOnlineGuest(t);
    drawPlayer(t);
    drawPet(t);
    drawFx(t);
    ctx.restore();

    drawAmbient(t);
    drawEndlessBanner(t);

    /* endless biome-change flash */
    if (biomeFlash > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.min(0.7, biomeFlash * 1.4).toFixed(2) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    /* trap screen effects */
    if (hurtFlash > 0) {
      ctx.fillStyle = 'rgba(255, 40, 60, ' + (hurtFlash * 0.7).toFixed(2) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (p.buffs.blind > 0 && state === 'playing') {
      var bx = p.x + p.w / 2 - camX;
      var by = p.y + p.h / 2;
      var bgr = ctx.createRadialGradient(bx, by, 50, bx, by, 235);
      bgr.addColorStop(0, 'rgba(0, 0, 0, 0)');
      bgr.addColorStop(0.45, 'rgba(6, 4, 14, .7)');
      bgr.addColorStop(1, 'rgba(4, 2, 10, .96)');
      ctx.fillStyle = bgr;
      ctx.fillRect(0, 0, W, H);
    }
    /* sleeping dream overlay */
    if (sleepT > 0) {
      var spr = 1 - Math.max(0, Math.min(1, sleepT / 1.15));
      var sdark = Math.sin(Math.min(1, spr) * Math.PI) * 0.62;
      ctx.fillStyle = 'rgba(10, 6, 24, ' + sdark.toFixed(2) + ')';
      ctx.fillRect(0, 0, W, H);
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 243, 196, ' + (0.35 + 0.65 * sdark).toFixed(2) + ')';
      ctx.fillText('Zzz… 睡觉中', W / 2, 84);
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = 'rgba(207, 228, 255, ' + Math.max(0.25, sdark).toFixed(2) + ')';
      ctx.fillText('在床边做了个好梦，正在设置重生点', W / 2, 114);
    }
    ctx.restore();
    if (state === 'story') drawStory(t);
    if (state === 'playing' && bossIntro) drawBossIntro(t);
  }

  /* ================================================================
     Overlays / screens
     ================================================================ */
  var SKIP_AD_SECONDS = 5;
  var adTimerId = null;
  function clearAdTimer() {
    if (adTimerId) { clearInterval(adTimerId); adTimerId = null; }
  }

  function showOverlay(html) {
    clearAdTimer();
    overlay.innerHTML = html;
    overlay.classList.add('active');
  }
  function hideOverlay() {
    clearAdTimer();
    overlay.classList.remove('active');
    overlay.innerHTML = '';
  }

  /* --- Skip-level ad video: rotating, longer, silly fake ads --- */
  var ADS = [
    {
      brand: '超级汽水 · SUPER SODA',
      link: { name: '可口可乐官网', url: 'https://www.coca-cola.com/' },
      slogan: '喝一口，烦恼自动关机！',
      sub: 'One sip and your worries power off. 99% 的人喝完都想再来一口',
      ribbon: '限时特惠 · 买一送三',
      disclaimer: '广告纯属虚构，认真你就输了 · 100% fake, 100% fun',
      char: '汽',
      colors: ['#ff7e5f', '#ffb249', '#3ec6e0', '#6a5cff'],
      seconds: 8
    },
    {
      brand: '飞天拖把 · FLYING MOP',
      link: { name: '宜家家居', url: 'https://www.ikea.com/' },
      slogan: '拖地拖出星际感，家务一秒变赛车！',
      sub: 'Mopping at warp speed. 妈妈再也不用担心地板不够亮',
      ribbon: '买拖把送宇航头盔',
      disclaimer: '本拖把不会飞，但你的心情可以 · Warning: may cause daydreaming',
      char: '拖',
      colors: ['#11998e', '#38ef7d', '#56ccf2', '#2f80ed'],
      seconds: 7
    },
    {
      brand: '太空火锅 · SPACE HOTPOT',
      link: { name: '海底捞火锅', url: 'https://www.haidilao.com/' },
      slogan: '地球太挤，我们去银河涮毛肚！',
      sub: 'Zero gravity, extra spicy. 失重状态下汤底不会溅出来（大概）',
      ribbon: '第二份锅底半价（仅限月球）',
      disclaimer: '请勿在真空中涮菜 · Do not hotpot in an actual vacuum',
      char: '锅',
      colors: ['#f83600', '#f9d423', '#ff4e50', '#8e2de2'],
      seconds: 9
    },
    {
      brand: '量子咸鱼 · QUANTUM FISH',
      link: { name: '哔哩哔哩', url: 'https://www.bilibili.com/' },
      slogan: '躺平也是战略，翻身就是冲刺！',
      sub: 'Lying flat is a strategy; flipping over is a sprint. 今日宜摸鱼',
      ribbon: '咸鱼翻身 · 成功率 50%',
      disclaimer: '本咸鱼处于躺平与不躺平的叠加态 · Schrödinger approves',
      char: '鱼',
      colors: ['#00c6ff', '#0072ff', '#43e97b', '#38f9d7'],
      seconds: 8
    },
    {
      brand: '永不迟到闹钟 · NEVER-LATE ALARM',
      link: { name: '小米商城', url: 'https://www.mi.com/' },
      slogan: '闹钟一响，直接穿越到下班时间！',
      sub: 'One ring and suddenly it is 6 p.m. 上班族的科学幻想',
      ribbon: '周一特供 · 响一次准一天',
      disclaimer: '穿越功能尚在测试 · Time travel not included',
      char: '钟',
      colors: ['#ff512f', '#f09819', '#ff61d2', '#fe9090'],
      seconds: 7
    },
    {
      brand: '万能作业机 · HOMEWORK-O-MATIC',
      link: { name: '作业帮', url: 'https://www.zuoyebang.com/' },
      slogan: '一键写完作业，字迹比你本人还好看！',
      sub: 'It finishes your homework and signs your name neater than you do',
      ribbon: '买作业机送橡皮一块',
      disclaimer: '老师看得出来哦 · Your teacher will definitely notice',
      char: '作',
      colors: ['#8e2de2', '#4a00e0', '#f857a6', '#ff5858'],
      seconds: 9
    }
  ];
  var SPONSOR_POOL = [
    { name: '任天堂官网', url: 'https://www.nintendo.com/' },
    { name: '宜家家居', url: 'https://www.ikea.com/' },
    { name: '海底捞火锅', url: 'https://www.haidilao.com/' },
    { name: '哔哩哔哩', url: 'https://www.bilibili.com/' },
    { name: '小米商城', url: 'https://www.mi.com/' },
    { name: '知乎', url: 'https://www.zhihu.com/' },
    { name: '网易云音乐', url: 'https://music.163.com/' },
    { name: '淘宝网', url: 'https://www.taobao.com/' },
    { name: '京东商城', url: 'https://www.jd.com/' },
    { name: '腾讯视频', url: 'https://v.qq.com/' },
    { name: '作业帮', url: 'https://www.zuoyebang.com/' },
    { name: '可口可乐官网', url: 'https://www.coca-cola.com/' }
  ];
  function adLinksHtml(ad) {
    var links = [];
    if (ad && ad.link) links.push(ad.link);
    var pool = SPONSOR_POOL.filter(function (s) { return !ad || !ad.link || s.url !== ad.link.url; });
    var pick1 = pool[Math.floor(Math.random() * pool.length)];
    links.push(pick1);
    var rest = pool.filter(function (s) { return s !== pick1; });
    links.push(rest[Math.floor(Math.random() * rest.length)]);
    var h = '';
    for (var i = 0; i < links.length; i++) {
      h += '<a class="ad-link" href="' + links[i].url + '" target="_blank" rel="noopener noreferrer">' +
        (i === 0 ? '赞助商链接 · ' : '') + links[i].name + '（第三方网站 ↗）</a>';
    }
    return h;
  }
  var adCursor = 0;

  function adHtml(ad) {
    var bubbles = '';
    var bub = [[8, 14, 3.2, 0.1], [22, 8, 4.1, 0.9], [36, 18, 3.6, 0.4], [52, 10, 4.4, 1.3], [66, 16, 3.3, 0.7], [80, 9, 4.0, 1.7], [92, 13, 3.8, 0.3]];
    bub.forEach(function (b) {
      bubbles += '<span style="left:' + b[0] + '%;width:' + b[1] + 'px;height:' + b[1] + 'px;animation-duration:' + b[2] + 's;animation-delay:' + b[3] + 's"></span>';
    });
    return '<div class="ad-panel">' +
      '<div class="ad-screen" style="--a1:' + ad.colors[0] + ';--a2:' + ad.colors[1] + ';--a3:' + ad.colors[2] + ';--a4:' + ad.colors[3] + '">' +
        '<div class="ad-bubbles">' + bubbles + '</div>' +
        '<div class="ad-badge">广告 · AD</div>' +
        '<div class="ad-fake-close" aria-hidden="true">✕</div>' +
        '<div class="ad-timer" id="adTimer">' + ad.seconds + 's</div>' +
        '<div class="ad-ribbon">' + ad.ribbon + '</div>' +
        '<div class="ad-product"><span>' + ad.char + '</span></div>' +
        '<div class="ad-brand">' + ad.brand + '</div>' +
        '<div class="ad-slogan">' + ad.slogan + '</div>' +
        '<div class="ad-sub">' + ad.sub + '</div>' +
        '<div class="ad-disclaimer">' + ad.disclaimer + '</div>' +
        '<div class="ad-progress"><i id="adBar"></i></div>' +
      '</div>' +
      '<div class="ad-footer">' +
        '<p class="ad-hint" id="adHint">广告播放中（' + ad.seconds + ' 秒），看完即可跳过本关 · Ad playing — finish watching to skip</p>' +
        '<button class="big-btn" id="adClaim" type="button" disabled>观看完毕即可领取 · Watch to claim</button>' +
        '<div class="ad-links">' + adLinksHtml(ad) + '</div>' +
      '</div>' +
    '</div>';
  }

  function openSkipAd() {
    if (state !== 'playing') return;
    state = 'ad';
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    pauseBgm();
    sfx('pause');

    var ad = ADS[adCursor % ADS.length];
    adCursor++;
    showOverlay(adHtml(ad));

    var total = ad.seconds * 1000;
    var endT = performance.now() + total;

    adTimerId = setInterval(function () {
      var remain = endT - performance.now();
      var cBar = document.getElementById('adBar');
      var cTimer = document.getElementById('adTimer');
      var cClaim = document.getElementById('adClaim');
      var cHint = document.getElementById('adHint');
      if (!cClaim) { clearAdTimer(); return; }
      if (remain <= 0) {
        clearAdTimer();
        if (cBar) cBar.style.width = '100%';
        if (cTimer) cTimer.textContent = '0s';
        cClaim.disabled = false;
        cClaim.textContent = '领取奖励并跳过本关 · Skip Level';
        cClaim.classList.add('ready');
        cClaim.setAttribute('data-action', 'ad-claim');
        if (cHint) cHint.textContent = '广告终于放完了！快领取奖励 · Finally over — claim your reward';
      } else {
        var pct = (1 - remain / total) * 100;
        if (cBar) cBar.style.width = pct.toFixed(1) + '%';
        if (cTimer) cTimer.textContent = Math.ceil(remain / 1000) + 's';
      }
    }, 80);
  }

  function claimAdSkip() {
    if (state !== 'ad') return;
    sfx('coin');
    skipLevel();
  }

  function skipLevel() {
    clearAdTimer();
    if (currentLevel >= LEVELS.length - 1) {
      hideOverlay();
      state = 'win';
      sfx('win');
      showWin();
      return;
    }
    currentLevel++;
    loadLevel(currentLevel);
    state = 'playing';
    hideOverlay();
    updateHUD();
    ensureAudio();
    startBgm(LEVELS[currentLevel].theme);
    sfx('start');
  }

  function goTitle() {
    var wasOnline = !!online;
    stopLobbyListPoll();
    if (online) { onlineLeave(); hideOverlay(); }
    if (lobbyLayerEl) lobbyLayerEl.style.display = 'none';
    stopBgm();
    if (!wasOnline && (score > 0 || score2 > 0)) finalizeRunScore(true);
    state = 'title';
    currentLevel = 0;
    var total = totalStarCoins();
    var wallet = starWallet();
    /* after switching / deleting accounts, drop cosmetics not owned by the current account */
    if (!trailUnlocked(settings.trail)) settings.trail = 'none';
    if (settings.title && settings.title !== 'none' && !isOwned(settings.title)) settings.title = 'none';
    if (!hardUnlocked()) settings.hard = false;
    if (charLocked(CHARS[selectedChar])) selectedChar = 0;
    if (!GAME_MODES.some(function (m) { return m.id === gameMode; })) gameMode = 'normal';
    loadLevel(0);
    updateHUD();
    var uname = currentUser || '未登录';
    var best = (currentUser && accounts[currentUser]) ? (accounts[currentUser].bestScore | 0) : 0;
    var hbest = (currentUser && accounts[currentUser]) ? (accounts[currentUser].hardBest | 0) : 0;
    var ebestTitle = (currentUser && accounts[currentUser]) ? (accounts[currentUser].endlessBest | 0) : 0;
    var titleBadge = '';
    if (settings.title && settings.title !== 'none' && isOwned(settings.title)) {
      var tsi = shopItem(settings.title);
      if (tsi) titleBadge = '<span class="user-title">「' + tsi.name.replace('称号 · ', '') + '」</span>';
    }
    var userBar = '<div class="user-bar">' + avatarHtml(curAvatarId(), 'sm') +
      '<b>' + uname + '</b>' + titleBadge + '<span>最高分 ' + best + ' · 难关最高 ' + hbest + ' · 无尽最远 ' + ebestTitle + 'm</span></div>';
    var modeHtml = GAME_MODES.map(function (m) {
      return '<button class="char-btn mode-btn' + (m.id === gameMode ? ' is-active' : '') + '" type="button" data-action="mode" data-mode="' + m.id + '">' +
        '<span class="char-dot" style="background:' + m.color + '"></span>' +
        '<b>' + m.name + '</b>' +
        '<span>' + m.desc + '</span></button>';
    }).join('');
    var modeLine = '';
    if (gameMode === 'custom') {
      var cc = settings.custom;
      var parts = [];
      parts.push(cc.useCoins ? ('金币 > ' + cc.coinTarget) : '金币目标：关');
      parts.push(cc.useTime ? ('限时 ' + cc.timeLimit + ' 秒') : '限时：关');
      parts.push('初始生命 ' + cc.lives);
      modeLine = '<p class="mode-line">自定义规则：' + parts.join(' · ') + '（可在「设置」中调整）</p>';
    } else if (gameMode === 'coins') {
      modeLine = '<p class="mode-line">金币挑战：每关必须获得超过 800 金币（本模式每枚金币计 30 金币），未达标到达旗杆即挑战失败</p>';
    } else if (gameMode === 'time') {
      modeLine = '<p class="mode-line">极限计时：每关限时 60 秒，最后 10 秒嘀嗒警告，超时即挑战失败</p>';
    } else if (gameMode === 'casual') {
      modeLine = '<p class="mode-line">休闲模式：专属 3 张轻松地图（悠闲牧场 / 暖阳沙滩 / 云上花园）· 初始 5 条命 · 敌人减速 · 星砖全是好奖励 · 地图随机刷新礼品盒，捡到可收藏（普通 / 史诗 / 传奇 / 至尊），主页面「收藏」查看</p>';
    } else if (gameMode === 'xianxia') {
      modeLine = '<p class="mode-line">修仙模式：专属地图「5-1 问道仙途」· 攒灵气突破凡人→炼气→筑基→金丹→元婴→化神，每境领悟仙法 · 三位守关 BOSS 由弱到强：御剑妖将 → 魔道老祖 → 混沌魔尊 · 修到化神并击败混沌魔尊才可飞升通关</p>';
    } else if (gameMode === 'duo') {
      modeLine = '<p class="mode-line">双人模式：P1 方向键移动 + 空格/↑ 跳跃 · P2 A / D 移动 + W 跳跃 · 共享生命与分数，两人合作击败 BOSS 摸旗过关</p>';
    } else if (gameMode === 'normal') {
      modeLine = '<p class="mode-line">普通模式：36 张常规地图（1-1 ~ 6-10 主线 + 4-1 隐藏）· 难度已提升：每关额外增加蘑菇怪与尖刺，敌人更快，守关魔王 +1 生命（1-1 新手关除外）</p>';
    } else if (gameMode === 'hard') {
      modeLine = '<p class="mode-line">难关模式：12 张超高难度关卡 H-1 ~ H-12 · 密集尖刺与深坑 · 移动石台 · 守关魔王血量更厚、技能更狠，通关 H-12 即全部通关</p>';
    } else if (gameMode === 'endless') {
      modeLine = '<p class="mode-line">无尽模式：程序生成的超长征途，穿越 10 种轮换场景（超空间→霓虹都市→翡翠密林→极地冰川→熔岩炼狱……）· 每 45m 升 1 波：全屏波次横幅 + 换景 + 波次×100 分，距离得分倍率随波次成长（每米 5 + 波次×2 分）· 沿途 8 位递增守关魔王 · 每 3 波回 1 生命，每 4 波轮换赐福（护盾→无敌星→磁铁→疾风→巨大化）· 最远距离按账号记录并进入「∞ 无尽榜」</p>';
    }
    var charHtml = CHARS.map(function (c, i) {
      var locked = charLocked(c);
      return '<button class="char-btn' + (locked ? ' locked' : (i === selectedChar ? ' is-active' : '')) + '" type="button"' + (locked ? ' disabled' : '') + ' data-action="char" data-char="' + i + '">' +
        '<span class="char-dot" style="background:' + (locked ? '#555' : c.color) + '"></span>' +
        '<b>' + (locked ? '？？？' : c.name) + '</b>' +
        '<span>' + (locked ? charUnlockText(c) : c.desc) + '</span></button>';
    }).join('');
    var lvHtml = LEVELS.map(function (lv, i) {
      if (endlessOn()) return '';
      var famTarget = xianxiaOn() ? 'xianxia' : (casualOn() ? 'casual' : (hardOn() ? 'hard' : 'normal'));
      if (levelFamily(i) !== famTarget) return '';
      var locked = levelLocked(lv);
      if (locked) {
        var item = shopItem(lv.shopId);
        return '<button class="lv-btn locked" type="button" disabled><b>' + lv.code + '</b><span>商店解锁' + (item ? ' · ' + item.price + '★' : '') + '</span></button>';
      }
      var cnt = starCountFor(i);
      var stars = '★'.repeat(cnt) + '☆'.repeat(Math.max(0, 3 - cnt));
      var cleared = saveData.clears[i] ? ' ✓' : '';
      var rk = saveData.ranks[i] || '';
      var rkHtml = rk ? '<span class="lv-rank rk-' + rk + '">' + rk + '</span>' : '';
      return '<button class="lv-btn" type="button" data-action="level" data-level="' + i + '">' +
        '<b>' + lv.code + cleared + rkHtml + '</b><span>' + lv.name + '</span><span class="lv-stars">' + stars + '</span></button>';
    }).join('');
    showOverlay(
      '<div class="panel">' +
        userBar +
        '<p class="eyebrow">PIXEL PLATFORMER · 像素闯关</p>' +
        '<h1>马里奥大冒险</h1>' +
        '<p class="sub">Mario Adventure · ' + TOTAL_MAPS + ' 张地图 · ' + CHARS.length + ' 位角色 · ' + GAME_MODES.length + ' 种模式</p>' +
        '<div class="btn-row main-actions"><button class="big-btn" type="button" data-action="start">开始游戏 <em>Start</em></button><button class="ghost-btn" type="button" data-action="open-shop">商店 <em>Shop</em> ★ ' + wallet + '</button><button class="ghost-btn" type="button" data-action="open-leaderboard">排行榜 <em>Ranks</em></button><button class="ghost-btn" type="button" data-action="open-ach">成就 <em>Ach</em></button><button class="ghost-btn" type="button" data-action="open-collection">收藏 <em>Collection</em></button><button class="ghost-btn" type="button" data-action="open-minigames">小游戏 <em>Arcade</em></button><button class="ghost-btn" type="button" data-action="open-duel">单挑对战 <em>Duel 1v1</em></button><button class="ghost-btn" type="button" data-action="open-lobby">联机大厅 <em>Online</em></button><button class="ghost-btn" type="button" data-action="open-settings">设置 <em>Settings</em></button></div>' +
        '<p class="pick-label">选择模式 · GAME MODE</p>' +
        '<div class="modes" id="modePick">' + modeHtml + '</div>' +
        modeLine +
        '<p class="pick-label">选择角色 · CHOOSE HERO</p>' +
        '<div class="chars" id="charPick" style="grid-template-columns:repeat(5,1fr)">' + charHtml + '</div>' +
        '<p class="star-line">★ 可用星星 ' + wallet + ' · 已收集 ' + total + ' / ' + (TOTAL_MAPS * 3) + (saveData.bonusStars ? ' · 蘑菇王奖励 +' + saveData.bonusStars + '★' : '') + ' · 已通关 ' + saveData.clears.filter(Boolean).length + ' / ' + TOTAL_MAPS + (saveData.boss ? ' · 已击败蘑菇王' : '') + '<br>隐藏关 / 新角色 / 拖尾 / 困难模式 都在「商店」用星星购买</p>' +
        '<div class="levels">' + lvHtml + '</div>' +
        '<div class="account-actions"><button class="user-logout" type="button" data-action="logout">退出登录</button><button class="user-danger" type="button" data-action="open-delete">注销账户</button></div>' +
        '<details class="tips-box"><summary>玩法提示 · 快捷键 · 小贴士（点击展开）</summary><p class="tips"><kbd>←</kbd> <kbd>→</kbd> / <kbd>A</kbd> <kbd>D</kbd> 移动　<kbd>空格</kbd> / <kbd>↑</kbd> 跳跃　<kbd>R</kbd> 重玩　<kbd>P</kbd> 暂停　<kbd>M</kbd> 音效<br>顶彩色星砖 60% 开出奖励：无敌星 · 护盾 · 疾风闪电 · 金币磁铁 · 慢动作 · 双倍 · 巨大化 · 爱心 · 宝箱 · 宝石<br>40% 是整蛊陷阱：失明 · 掉血 · 反向操作 · 脚滑 · 变重 · 破财（无敌或护盾可抵挡）<br>红蘑菇弹跳板 · 移动平台 · 星灵小星自动捡币 · 关卡随机床铺：靠近按 <kbd>E</kbd> 或点「睡觉」按钮设为重生点并 +1 生命（每张床只能睡一次）<br>每关终点都有守关蘑菇王与登场动画（3-3 最终蘑菇王额外掉 2★）· 星星可在「商店」换购解锁内容<br>第一关默认开启「新手辅助」：+2 生命 · 蘑菇怪减速更好踩 · 额外弹跳蘑菇更安全 · 星砖全好礼 · 掉落自动救场跳 · 4 张床且每张可睡 2 次（可在设置中关闭）</p></details>' +
      '</div>'
    );
  }

  function startRun(idx) {
    if (!IS_LOCAL_MACHINE && remoteClosed) { showRemoteClosedPanel(); return; }
    if (endlessOn()) { startEndlessRun(); return; }
    if (xianxiaOn()) idx = XIANXIA_LEVEL_INDEX;
    else if (casualOn() && levelFamily(idx) !== 'casual') idx = CASUAL_FIRST_INDEX;
    else if (hardOn() && levelFamily(idx) !== 'hard') idx = HARD_FIRST_INDEX;
    var def0 = LEVELS[idx];
    if (!def0) return;
    if (levelLocked(def0)) return;
    lives = initialLives();
    lives2 = initialLives();
    score = 0;
    score2 = 0;
    coins = 0;
    currentLevel = idx;
    loadLevel(idx);
    applyNoviceLives();
    if (duoOn()) unlockAch('duo_starter');
    hideOverlay();
    updateHUD();
    ensureAudio();
    startBgm(LEVELS[idx].theme);
    beginStory(idx);
  }

  function nextLevel() {
    var ni = nextLevelIndex(currentLevel);
    if (ni == null) return;
    var nxt = LEVELS[ni];
    if (!nxt || levelLocked(nxt)) return;
    currentLevel = ni;
    loadLevel(currentLevel);
    hideOverlay();
    updateHUD();
    ensureAudio();
    startBgm(LEVELS[currentLevel].theme);
    beginStory(currentLevel);
  }

  function restartCurrent() {
    loadLevel(currentLevel);
    state = 'playing';
    hideOverlay();
    updateHUD();
    ensureAudio();
    startBgm(LEVELS[currentLevel].theme);
  }

  function retryFromGameOver() {
    lives = initialLives();
    lives2 = initialLives();
    score = 0;
    score2 = 0;
    loadLevel(currentLevel);
    applyNoviceLives();
    state = 'playing';
    hideOverlay();
    updateHUD();
    ensureAudio();
    startBgm(LEVELS[currentLevel].theme);
  }

  function pausePanelHtml() {
    return '<div class="panel">' +
      '<p class="eyebrow">PAUSED</p>' +
      '<h1>暂停中</h1>' +
      '<p class="sub">Take a breath</p>' +
      '<div class="btn-row">' +
        '<button class="big-btn" type="button" data-action="resume">继续游戏 <em>Resume</em></button>' +
        '<button class="ghost-btn" type="button" data-action="open-settings">设置 <em>Settings</em></button>' +
        '<button class="ghost-btn" type="button" data-action="retry">重玩本关 <em>Restart</em></button>' +
        '<button class="ghost-btn" type="button" data-action="title">回到标题 <em>Title</em></button>' +
      '</div>' +
    '</div>';
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      keys.left = false;
      keys.right = false;
      keys.jump = false;
      pauseBgm();
      sfx('pause');
      showOverlay(pausePanelHtml());
    } else if (state === 'paused') {
      hideOverlay();
      state = 'playing';
      lastT = performance.now();
      sfx('resume');
      resumeBgm();
    }
  }

  /* ================================================================
     Live settings panel (openable mid-game, from pause, or title)
     ================================================================ */
  function setRowSlider(id, label, val) {
    return '<div class="set-row"><span>' + label + '</span>' +
      '<div class="set-right">' +
        '<input type="range" class="set-slider" id="' + id + '" min="0" max="100" step="1" value="' + val + '" style="--p:' + val + '%">' +
        '<b id="' + id + 'Val">' + val + '%</b>' +
      '</div></div>';
  }

  /* ================================================================
     Accounts: register / login gate, logout
     ================================================================ */
  function authHtml() {
    var isReg = authMode === 'register';
    var avHtml = AVATARS.map(function (a) {
      return '<button class="avatar-pick' + (a.id === pendingAvatar ? ' is-active' : '') + '" type="button" data-avatar="' + a.id + '" title="' + a.name + '">' + avatarHtml(a.id, 'sm') + '</button>';
    }).join('');
    return '<div class="panel auth-panel">' +
      '<p class="eyebrow">MARIO ADVENTURE · 账号</p>' +
      '<h1>' + (isReg ? '注册账号' : '登录账号') + '</h1>' +
      '<p class="sub">' + (isReg ? '注册后进度、星币、商店与最高分都保存在你的账号里' : '欢迎回来！登录后继续你的冒险') + '</p>' +
      '<div class="auth-tabs">' +
        '<button type="button" class="auth-tab' + (!isReg ? ' is-active' : '') + '" id="tabLogin">登录</button>' +
        '<button type="button" class="auth-tab' + (isReg ? ' is-active' : '') + '" id="tabRegister">注册</button>' +
      '</div>' +
      '<div class="auth-fields">' +
        '<label class="auth-field"><span>用户名</span><input type="text" id="authUser" maxlength="12" autocomplete="username" placeholder="2-12 个字符"></label>' +
        '<label class="auth-field"><span>密码</span><input type="password" id="authPass" maxlength="20" autocomplete="' + (isReg ? 'new-password' : 'current-password') + '" placeholder="4-20 个字符"></label>' +
        (isReg ? '<label class="auth-field"><span>确认密码</span><input type="password" id="authPass2" maxlength="20" autocomplete="new-password" placeholder="再输入一次密码"></label>' : '') +
        (isReg ? '<div class="auth-field"><span>选择头像</span><div class="avatar-grid" id="authAvatars">' + avHtml + '</div></div>' : '') +
      '</div>' +
      '<p class="auth-msg" id="authMsg"></p>' +
      '<div class="btn-row">' +
        '<button class="big-btn" type="button" id="authSubmit">' + (isReg ? '注册并开始 <em>Sign Up</em>' : '登录 <em>Log In</em>') + '</button>' +
      '</div>' +
      '<p class="ad-hint" style="margin-top:10px">账号与进度保存在本机浏览器中 · 排行榜按账号最高分排名</p>' +
    '</div>';
  }

  function showAuth(keepMode) {
    stopBgm();
    state = 'auth';
    currentLevel = 0;
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    if (!keepMode) authMode = 'login';
    loadLevel(0);
    showOverlay(authHtml());
    bindAuth();
  }

  function bindAuth() {
    var tabLogin = document.getElementById('tabLogin');
    var tabRegister = document.getElementById('tabRegister');
    function switchMode(m) {
      authMode = m;
      showOverlay(authHtml());
      bindAuth();
    }
    if (tabLogin) tabLogin.addEventListener('click', function () {
      if (authMode !== 'login') { sfx('mode'); switchMode('login'); }
    });
    if (tabRegister) tabRegister.addEventListener('click', function () {
      if (authMode !== 'register') { sfx('mode'); switchMode('register'); }
    });
    var avBox = document.getElementById('authAvatars');
    if (avBox) {
      Array.prototype.forEach.call(avBox.children, function (b) {
        b.addEventListener('click', function () {
          pendingAvatar = b.getAttribute('data-avatar');
          Array.prototype.forEach.call(avBox.children, function (x) {
            x.classList.toggle('is-active', x === b);
          });
          sfx('coin');
        });
      });
    }
    var submit = document.getElementById('authSubmit');
    var msg = document.getElementById('authMsg');
    function fail(t) {
      if (msg) msg.textContent = t;
      sfx('bump');
    }
    function submitAuth() {
      var uEl = document.getElementById('authUser');
      var pEl = document.getElementById('authPass');
      var u = (uEl ? uEl.value : '').trim();
      var pw = pEl ? pEl.value : '';
      if (u.length < 2 || u.length > 12) return fail('用户名需要 2-12 个字符');
      if (/\s/.test(u)) return fail('用户名不能包含空格');
      if (pw.length < 4 || pw.length > 20) return fail('密码需要 4-20 个字符');
      var h = hashPw(u, pw);
      if (authMode === 'register') {
        var p2El = document.getElementById('authPass2');
        if (p2El && p2El.value !== pw) return fail('两次输入的密码不一致');
        if (accounts[u]) return fail('这个用户名已经被注册了，换一个试试');
        var av = avatarInfo(pendingAvatar);
        accounts[u] = {
          pw: h,
          avatar: av.id,
          bestScore: 0,
          created: Date.now(),
          progress: loadLegacyProgress()
        };
        persistAccounts();
        currentUser = u;
        try { localStorage.setItem(SESSION_KEY, u); } catch (e) {}
        loadSave();
        sfx('clear');
        showGuide();
      } else {
        if (!accounts[u]) return fail('账号不存在，请先注册');
        if (accounts[u].pw !== h) return fail('密码不正确');
        currentUser = u;
        try { localStorage.setItem(SESSION_KEY, u); } catch (e) {}
        loadSave();
        sfx('mode');
        showGuide();
      }
    }
    if (submit) submit.addEventListener('click', submitAuth);
    var inputs = overlay.querySelectorAll('input');
    Array.prototype.forEach.call(inputs, function (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitAuth();
        }
      });
    });
  }

  /* ================================================================
     Visitor's guide brochure — popped up right after login
     ================================================================ */
  function guideHtml() {
    var un = currentUser || '冒险者';
    var av = AVATARS.filter(function (a) { return a.id === curAvatarId(); })[0];
    var avName = av ? av.name : '';
    var now = new Date();
    var y = now.getFullYear();
    var no = 'MK-' + y + '-' + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0') + '-' + String(Math.floor(1000 + Math.random() * 9000));
    return '<div class="guide-sheet">' +
      '<div class="guide-head">' +
        '<span class="guide-bureau">蘑菇王国旅游局 · MUSHROOM KINGDOM TOURISM BUREAU</span>' +
        '<span class="guide-no">编号 No. ' + no + '</span>' +
      '</div>' +
      '<div class="guide-stamp">已检票<small>ADMITTED</small>' + String(y) + '</div>' +
      '<h1>冒险者入场须知</h1>' +
      '<p class="guide-en">Visitor\'s Guide &amp; Safety Notice</p>' +
      '<div class="guide-hello">尊敬的 ' + avatarHtml(curAvatarId(), 'sm') + ' <b>' + un + '</b>（' + avName + '）冒险者：<br>' +
        '欢迎抵达蘑菇王国！为确保您的旅途安全、愉快，请务必在入场前仔细阅读本须知。本手册将于每次登录时自动补发，遗失不补，也不需要补。</div>' +
      '<div class="guide-grid">' +
        '<div class="guide-item"><h3><span>01</span>入园交通指南（操作）</h3><p><b>← →</b> / <b>A D</b> 步行 · <b>空格 / ↑ / W / Z</b> 跳跃（长按跳更高，空中可再跳一次；公主、忍者、国王可三段跳）· <b>E</b> 在床边睡觉 · <b>R</b> 重新游览 · <b>P / Esc</b> 暂停 · <b>M</b> 静音</p></div>' +
        '<div class="guide-item"><h3><span>02</span>景区与门票</h3><p>全境共 <b>9 个常规景区</b> + 隐藏景区 <b>4-1 彩虹之路</b>。碰到终点旗杆即完成游览；深坑、尖刺与怪物会消耗体力（生命），体力耗尽需重新购票入场。</p></div>' +
        '<div class="guide-item"><h3><span>03</span>床铺入住须知</h3><p>景区内随机设有床铺，<b>每张床仅可入住一次</b>：入住即设为重生点并恢复 <b>1 点体力（+1 生命）</b>（第一关新手辅助：4 张床、每张可睡 2 次）。被子颜色：绿 = 当前重生点，橙 = 还可再睡一次，灰 = 已睡完，红 = 尚可入住。</p></div>' +
        '<div class="guide-item"><h3><span>04</span>星砖食品安全提示</h3><p>彩色星砖约 <b>60%</b> 开出好奖励（无敌星、护盾、宝石、磁铁等），约 <b>40%</b> 开出恶作剧（失明、反向、脚滑、变重、扣血、破财）。持有 <b>无敌星</b> 时全部免疫，护盾可挡下「扣血」。</p></div>' +
        '<div class="guide-item"><h3><span>05</span>夜间景区警示</h3><p>每个景区终点前都有一位<b>守关蘑菇王</b>横在旗帜前：出场时会播放登场动画，连续踩它的头 2～3 次将其击退才能过关（奖励 800～2500 分）；3-3 的最终蘑菇王额外掉落 <b>2★ 商店币</b>。请勿在无护盾情况下与其长时间对视。</p></div>' +
        '<div class="guide-item"><h3><span>06</span>游客中心（星星商店）</h3><p>每个景区藏有 <b>3 枚大星币 ★</b>，可在游客中心兑换：隐藏景区门票、新角色（彩虹星人 / 黑帽忍者 / 黄金国王）、拖尾特效与困难模式兑换券。</p></div>' +
        '<div class="guide-item"><h3><span>07</span>游览套餐（模式）</h3><p><b>普通</b> / <b>金币挑战</b>（每关需获得超过 800 金币）/ <b>极限计时</b>（60 秒内通关）/ <b>自定义</b>。套餐一经选定不可中途更改，请量力而行。</p></div>' +
        '<div class="guide-item"><h3><span>08</span>账号与失物招领</h3><p>本门票为<b>实名制</b>，进度、星币与最高分均存于您的个人账号，可在游客中心三楼查看 <b>排行榜</b>（前三名登上领奖台）。请妥善保管密码，切勿转借他人。</p></div>' +
      '</div>' +
      '<div class="guide-foot">' +
        '<div class="guide-note">本须知最终解释权归蘑菇王国旅游局所有 · 如遇蘑菇王请保持冷静并保护好自己的金币 · 祝您旅途愉快，一路顺风！</div>' +
        '<button class="guide-btn" type="button" data-action="close-guide">已阅读 · 开始游览 <em>Start</em></button>' +
      '</div>' +
    '</div>';
  }

  function showGuide() {
    stopBgm();
    state = 'guide';
    currentLevel = 0;
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    loadLevel(0);
    showOverlay(guideHtml());
    sfx('mode');
  }

  function closeGuide() {
    sfx('clear');
    goTitle();
  }

  function deleteConfirmHtml() {
    var name = currentUser || '';
    return '<div class="panel confirm-panel">' +
      '<p class="eyebrow">DELETE ACCOUNT · 注销账户</p>' +
      '<h1>确认注销账号？</h1>' +
      '<p class="sub">' + avatarHtml(curAvatarId(), 'sm') + ' <span class="account-name">' + name + '</span></p>' +
      '<div class="warn-box">' +
        '注销后，该账号的<b>全部游戏数据将被永久删除</b>，且无法恢复，包括：<br>' +
        '· 星币收集与通关进度 · 商店已购内容 · 历史最高分与排行榜记录<br>' +
        '· 已选角色 / 拖尾 / 头像等账号信息' +
      '</div>' +
      '<div class="btn-row">' +
        '<button class="danger-btn" type="button" data-action="delete-confirm">确认注销 <em>Delete</em></button>' +
        '<button class="ghost-btn" type="button" data-action="delete-cancel">取消 <em>Cancel</em></button>' +
      '</div>' +
      '<p class="ad-hint" style="margin-top:10px">只想切换账号？请选择「退出登录」，数据会保留</p>' +
    '</div>';
  }

  function openDeleteConfirm() {
    if (!currentUser || !accounts[currentUser]) return;
    deleteFrom = (state === 'settings' || state === 'paused' || state === 'title') ? state : 'title';
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    state = 'confirmDelete';
    sfx('pause');
    showOverlay(deleteConfirmHtml());
  }

  function closeDeleteConfirm() {
    var from = deleteFrom;
    deleteFrom = null;
    if (from === 'settings') {
      state = 'settings';
      showOverlay(settingsHtml());
      bindSettings();
      return;
    }
    if (from === 'paused') {
      hideOverlay();
      state = 'paused';
      showOverlay(pausePanelHtml());
      return;
    }
    goTitle();
  }

  function deleteCurrentAccount() {
    if (!currentUser || !accounts[currentUser]) {
      closeDeleteConfirm();
      return;
    }
    var name = currentUser;
    delete accounts[name];
    persistAccounts();
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    currentUser = null;
    loadSave();
    selectedChar = 0;
    if (authMode !== 'register') authMode = 'login';
    deleteFrom = null;
    sfx('fail');
    hideOverlay();
    showAuth();
    // show a friendly notice on the auth panel
    var msg = document.getElementById('authMsg');
    if (msg) msg.textContent = '账号「' + name + '」已注销，数据已删除';
  }

  function logout() {
    try {
      persistSave();
      persistAccounts();
      localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
    currentUser = null;
    loadSave();
    authMode = 'login';
    hideOverlay();
    showAuth();
  }

  /* ================================================================
     Leaderboard (rank all registered players by best score, top 3 podium)
     ================================================================ */
  var lbTab = 'all';
  function leaderboardList(tab) {
    var arr = [];
    var names = Object.keys(accounts);
    var isHard = tab === 'hard';
    var isEndless = tab === 'endless';
    for (var i = 0; i < names.length; i++) {
      var n = names[i];
      var a = accounts[n] || {};
      var val = isEndless ? a.endlessBest : (isHard ? a.hardBest : a.bestScore);
      arr.push({ name: n, avatar: a.avatar || 'red', score: Math.max(0, val | 0) });
    }
    arr.sort(function (x, y) {
      if (y.score !== x.score) return y.score - x.score;
      return x.name < y.name ? -1 : (x.name > y.name ? 1 : 0);
    });
    return arr;
  }

  function podiumSpot(entry, rank, cls, scoreLabel, unit) {
    var av = entry ? avatarHtml(entry.avatar, 'lg') : '<span class="avatar lg empty">?</span>';
    var nm = entry ? entry.name : '虚位以待';
    var sc = entry ? ((scoreLabel || '最高分 ') + entry.score + (unit || '')) : '等待挑战者';
    return '<div class="podium-spot">' +
      '<div class="podium-info">' + av + '<b>' + nm + '</b><span>' + sc + '</span></div>' +
      '<div class="podium-block ' + cls + '">' + rank + '</div>' +
    '</div>';
  }

  function leaderboardHtml() {
    var tab = lbTab === 'hard' ? 'hard' : (lbTab === 'endless' ? 'endless' : 'all');
    var list = leaderboardList(tab);
    var isEndless = tab === 'endless';
    var scoreLabel = tab === 'hard' ? '难关最高 ' : (isEndless ? '最远距离 ' : '最高分 ');
    var unit = isEndless ? 'm' : '';
    var rest = list.slice(3).map(function (e, i) {
      return '<div class="lb-row"><span class="lb-rank">' + (i + 4) + '</span>' + avatarHtml(e.avatar, 'sm') + '<b>' + e.name + '</b><span class="lb-score">' + e.score + unit + '</span></div>';
    }).join('');
    if (!rest) rest = '<p class="ad-hint" style="margin-top:6px">暂无更多玩家，快去邀请朋友注册吧</p>';
    return '<div class="panel lb-panel">' +
      '<p class="eyebrow">LEADERBOARD · 排行榜</p>' +
      '<h1>' + (tab === 'hard' ? '难关排行榜' : (isEndless ? '无尽排行榜' : '最高分排行榜')) + '</h1>' +
      '<p class="sub">共 ' + list.length + ' 位注册玩家 · ' + (tab === 'hard' ? '按「难关模式」历史最高分排名' : (isEndless ? '按「无尽模式」历史最远距离排名' : '按账号历史最高分排名')) + '</p>' +
      '<div class="lb-tabs">' +
        '<button class="lb-tab-btn' + (tab === 'all' ? ' is-active' : '') + '" type="button" data-action="lb-tab" data-tab="all">🏆 总排行榜</button>' +
        '<button class="lb-tab-btn' + (tab === 'hard' ? ' is-active' : '') + '" type="button" data-action="lb-tab" data-tab="hard">🔥 难关排行榜</button>' +
        '<button class="lb-tab-btn' + (tab === 'endless' ? ' is-active' : '') + '" type="button" data-action="lb-tab" data-tab="endless">∞ 无尽排行榜</button>' +
      '</div>' +
      '<div class="podium">' +
        podiumSpot(list[1], '2', 'second', scoreLabel, unit) +
        podiumSpot(list[0], '1', 'first', scoreLabel, unit) +
        podiumSpot(list[2], '3', 'third', scoreLabel, unit) +
      '</div>' +
      '<div class="lb-list">' + rest + '</div>' +
      '<div class="btn-row">' +
        '<button class="big-btn" type="button" data-action="leaderboard-close">返回 <em>Back</em></button>' +
        '<button class="ghost-btn" type="button" data-action="leaderboard-title">回到标题 <em>Title</em></button>' +
      '</div>' +
    '</div>';
  }

  function openLeaderboard() {
    if (state === 'ad') return;
    lbFrom = (state === 'settings' || state === 'paused' || state === 'title') ? state : 'title';
    if (state === 'playing') pauseBgm();
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    state = 'leaderboard';
    sfx('mode');
    showOverlay(leaderboardHtml());
  }

  function closeLeaderboard() {
    var from = lbFrom;
    lbFrom = null;
    if (from === 'settings') {
      state = 'settings';
      showOverlay(settingsHtml());
      bindSettings();
      return;
    }
    if (from === 'paused') {
      hideOverlay();
      state = 'paused';
      showOverlay(pausePanelHtml());
      return;
    }
    goTitle();
  }

  function shopHtml() {
    var wallet = starWallet();
    var catOrder = ['关卡', '角色', '拖尾', '护符', '称号', '模式'];
    var catEn = { '关卡': 'LEVELS', '角色': 'HEROES', '拖尾': 'TRAILS', '护符': 'PERKS', '称号': 'TITLES', '模式': 'MODE' };
    var cards = '';
    for (var ci = 0; ci < catOrder.length; ci++) {
      var cat = catOrder[ci];
      var list = SHOP_ITEMS.filter(function (it) { return it.kind === cat; });
      if (!list.length) continue;
      var ownCnt = list.filter(function (it) { return isOwned(it.id); }).length;
      cards += '<p class="shop-cat">' + cat + ' · ' + catEn[cat] + '（' + ownCnt + ' / ' + list.length + '）</p>';
      list.forEach(function (it) {
        var owned = isOwned(it.id);
        var afford = wallet >= it.price;
        cards += '<div class="shop-item' + (owned ? ' owned' : '') + '">' +
          '<span class="shop-dot" style="background:' + it.color + '"></span>' +
          '<div class="shop-info">' +
            '<b>' + it.name + '</b>' +
            '<p>' + it.desc + '</p>' +
          '</div>' +
          (owned
            ? '<span class="shop-owned">已拥有 ✓</span>'
            : '<button class="shop-buy" type="button" data-buy="' + it.id + '"' + (afford ? '' : ' disabled') + '>★ ' + it.price + '</button>') +
        '</div>';
      });
    }
    return '<div class="panel shop-panel">' +
      '<p class="eyebrow">SHOP · 商店</p>' +
      '<h1>星星商店</h1>' +
      '<p class="sub">可用星星：★ ' + wallet + '　· 已拥有 ' + SHOP_ITEMS.filter(function (it) { return isOwned(it.id); }).length + ' / ' + SHOP_ITEMS.length + ' 件　· 已分类陈列</p>' +
      '<div class="shop-list">' + cards + '</div>' +
      '<div class="btn-row">' +
        '<button class="big-btn" type="button" data-action="shop-close">关闭商店 <em>Close</em></button>' +
        '<button class="ghost-btn" type="button" data-action="shop-title">回到标题 <em>Title</em></button>' +
      '</div>' +
      '<p class="ad-hint" style="margin-top:10px">击败 3-3 蘑菇王还会额外掉落 2★ · 购买后立即生效并自动保存</p>' +
    '</div>';
  }

  function openShop() {
    if (state === 'ad') return;
    shopFrom = (state === 'settings' || state === 'paused' || state === 'title') ? state : 'playing';
    if (state === 'playing') pauseBgm();
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    state = 'shop';
    sfx('mode');
    showOverlay(shopHtml());
  }

  function closeShop() {
    var from = shopFrom;
    shopFrom = null;
    if (from === 'settings') {
      state = 'settings';
      showOverlay(settingsHtml());
      bindSettings();
      return;
    }
    hideOverlay();
    if (from === 'paused') {
      state = 'paused';
      showOverlay(pausePanelHtml());
      return;
    }
    if (from === 'title' || !from) {
      goTitle();
      return;
    }
    resetModeState();
    state = 'playing';
    lastT = performance.now();
    ensureAudio();
    resumeBgm();
    sfx('resume');
  }

  function buyShopItem(id) {
    var it = shopItem(id);
    if (!it || isOwned(id)) return;
    if (starWallet() < it.price) {
      sfx('bump');
      return;
    }
    saveData.shop.owned[id] = true;
    persistSave();
    sfx('buy');
    updateHUD();
    if (state === 'shop') {
      showOverlay(shopHtml());
    }
  }

  function settingsHtml() {
    var total = totalStarCoins();
    var chars = CHARS.map(function (c, i) {
      var locked = charLocked(c);
      return '<button class="set-char' + (!locked && i === selectedChar ? ' is-active' : '') + '" type="button"' + (locked ? ' disabled' : '') + ' data-setchar="' + i + '">' +
        '<span class="char-dot" style="background:' + (locked ? '#555' : c.color) + '"></span>' +
        (locked ? '？？？' : c.name) + '</button>';
    }).join('');
    var modes = GAME_MODES.map(function (m) {
      return '<button class="set-char set-mode' + (m.id === gameMode ? ' is-active' : '') + '" type="button" data-selmode="' + m.id + '">' + m.name + '</button>';
    }).join('');
    var trails = [
      { id: 'none', name: '关闭' },
      { id: 'stardust', name: '星尘', tip: '商店解锁' },
      { id: 'rainbow', name: '彩虹', tip: '商店解锁' },
      { id: 'fire', name: '星火', tip: '商店解锁' },
      { id: 'sakura', name: '樱花', tip: '商店解锁' },
      { id: 'thunder', name: '雷光', tip: '商店解锁' }
    ];
    var perkDefs = [
      { key: 'jump', item: 'perk_jump', name: '跳跳鞋' },
      { key: 'shield', item: 'perk_shield', name: '护身符' },
      { key: 'magnet', item: 'perk_magnet', name: '吸金铃铛' },
      { key: 'lucky', item: 'perk_lucky', name: '幸运星' }
    ];
    var perkChips = perkDefs.map(function (pk) {
      var owned = isOwned(pk.item);
      var on = owned && !(settings.perks && settings.perks[pk.key] === false);
      return '<button class="set-char set-trail set-perk' + (on ? ' is-active' : '') + '" type="button" data-perk="' + pk.key + '"' + (owned ? '' : ' disabled') + '>' +
        (owned ? pk.name : '◇ ' + pk.name + '（商店解锁）') + '</button>';
    }).join('');
    var titleDefs = [
      { key: 'none', name: '无' },
      { key: 'title_rookie', name: '冒险新星' },
      { key: 'title_collector', name: '星之收藏家' },
      { key: 'title_legend', name: '传说勇者' }
    ];
    var titleChips = titleDefs.map(function (td) {
      var locked = td.key !== 'none' && !isOwned(td.key);
      var curT = settings.title || 'none';
      var act = curT === td.key;
      return '<button class="set-char set-trail set-title' + (!locked && act ? ' is-active' : '') + '" type="button" data-titlechip="' + td.key + '"' + (locked ? ' disabled' : '') + '>' +
        (locked ? '◇ ' + td.name + '（商店解锁）' : td.name) + '</button>';
    }).join('');
    var trailChips = trails.map(function (t) {
      var locked = !trailUnlocked(t.id);
      return '<button class="set-char set-trail' + (!locked && settings.trail === t.id ? ' is-active' : '') + '" type="button" data-trail="' + t.id + '"' + (locked ? ' disabled' : '') + '>' +
        (locked ? '◇ ' + t.name + '（' + t.tip + '）' : t.name) + '</button>';
    }).join('');
    var hardOk = hardUnlocked();
    var cu = settings.custom;
    var pctCoin = Math.round(((cu.coinTarget - 300) / (2400 - 300)) * 100);
    var pctTime = Math.round(((cu.timeLimit - 20) / (180 - 20)) * 100);
    var pctLives = Math.round(((cu.lives - 1) / 4) * 100);
    return '<div class="panel settings-panel">' +
      '<p class="eyebrow">SETTINGS · 设置</p>' +
      '<h1>游戏设置</h1>' +
      '<p class="sub">' + (settingsFrom === 'playing' ? '已暂停 · 调整后继续冒险' : '随时可调 · 自动保存') + '</p>' +
      '<div class="set-rows">' +
        setRowSlider('setVol', '总音量', Math.round(audio.volume * 100)) +
        setRowSlider('setMusic', '音乐音量', Math.round(audio.musicVol * 100)) +
        setRowSlider('setSfx', '音效音量', Math.round(audio.sfxVol * 100)) +
        '<div class="set-row"><span>当前账号</span><div class="set-right"><span class="user-mini">' + avatarHtml(curAvatarId(), 'sm') + '<b>' + (currentUser || '未登录') + '</b></span></div></div>' +
        '<div class="set-row"><span>更换头像</span><div class="set-chars" id="setAvatars">' + avatarPickerHtml() + '</div></div>' +
        '<div class="set-row"><span>排行榜</span><div class="set-right"><button class="set-toggle on" type="button" data-action="open-leaderboard">查看排行榜 · 共 ' + Object.keys(accounts).length + ' 人</button></div></div>' +
        '<div class="set-row"><span>成就</span><div class="set-right"><button class="set-toggle on" type="button" data-action="open-ach">查看成就 · ' + achCount() + ' / ' + ACH_LIST.length + '</button></div></div>' +
        '<div class="set-row"><span>礼品收藏</span><div class="set-right"><button class="set-toggle on" type="button" data-action="open-collection">打开收藏册 · ' + collectedGiftKinds() + ' / ' + GIFTS.length + ' 种</button></div></div>' +
        '<div class="set-row"><span>小游戏</span><div class="set-right"><button class="set-toggle on" type="button" data-action="open-minigames">打开小游戏厅 · 7 款像素小游戏</button></div></div>' +
        '<div class="set-row"><span>音效开关</span><div class="set-right"><button class="set-toggle' + (audio.muted ? '' : ' on') + '" type="button" id="setMute">' + (audio.muted ? '已静音' : '开启中') + '</button></div></div>' +
        '<div class="set-row"><span>屏幕震动</span><div class="set-right"><button class="set-toggle' + (settings.shake ? ' on' : '') + '" type="button" id="setShake">' + (settings.shake ? '开启' : '关闭') + '</button></div></div>' +
        '<div class="set-row"><span>新手辅助（第一关）</span><div class="set-right"><button class="set-toggle' + (settings.assist !== false ? ' on' : '') + '" type="button" id="setAssist">' + (settings.assist !== false ? '开启' : '关闭') + '</button></div></div>' +
        '<div class="set-row"><span>拖尾特效</span><div class="set-trails" id="setTrails">' + trailChips + '</div></div>' +
        '<div class="set-row"><span>护符加成</span><div class="set-trails" id="setPerks">' + perkChips + '</div></div>' +
        '<div class="set-row"><span>称号</span><div class="set-trails" id="setTitles">' + titleChips + '</div></div>' +
        '<div class="set-row"><span>游戏模式</span><div class="set-chars" id="setModes">' + modes + '</div></div>' +
        '<div class="set-row"><span>金币目标</span><div class="set-right">' +
          '<button class="set-toggle' + (cu.useCoins ? ' on' : '') + '" type="button" id="setUseCoins">' + (cu.useCoins ? '开启' : '关闭') + '</button>' +
          '<input type="range" class="set-slider" id="setCoinTarget" min="300" max="2400" step="100" value="' + cu.coinTarget + '" style="--p:' + pctCoin + '%">' +
          '<b id="setCoinTargetVal">' + cu.coinTarget + '</b></div></div>' +
        '<div class="set-row"><span>限时规则</span><div class="set-right">' +
          '<button class="set-toggle' + (cu.useTime ? ' on' : '') + '" type="button" id="setUseTime">' + (cu.useTime ? '开启' : '关闭') + '</button>' +
          '<input type="range" class="set-slider" id="setTimeLimit" min="20" max="180" step="5" value="' + cu.timeLimit + '" style="--p:' + pctTime + '%">' +
          '<b id="setTimeLimitVal">' + cu.timeLimit + 's</b></div></div>' +
        '<div class="set-row"><span>初始生命</span><div class="set-right">' +
          '<input type="range" class="set-slider" id="setLives" min="1" max="5" step="1" value="' + cu.lives + '" style="--p:' + pctLives + '%">' +
          '<b id="setLivesVal">' + cu.lives + '</b></div></div>' +
        '<div class="set-row"><span>星星商店</span><div class="set-right"><button class="set-toggle on" type="button" data-action="open-shop">打开商店 · ★ ' + starWallet() + '</button></div></div>' +
        '<div class="set-row"><span>困难模式</span><div class="set-right"><button class="set-toggle' + (settings.hard ? ' on' : '') + '" type="button" id="setHard"' + (hardOk ? '' : ' disabled') + '>' + (hardOk ? (settings.hard ? '开启中' : '关闭') : '未解锁 · 商店购买') + '</button></div></div>' +
        '<div class="set-row"><span>当前角色</span><div class="set-chars" id="setChars">' + chars + '</div></div>' +
      '</div>' +
      '<div class="btn-row">' +
        '<button class="big-btn" type="button" data-action="settings-close">保存并关闭 <em>Done</em></button>' +
        '<button class="ghost-btn" type="button" data-action="settings-title">回到标题 <em>Title</em></button>' +
      '</div>' +
      '<div class="btn-row" style="margin-top:8px"><button class="ghost-btn" type="button" id="logoutBtn" style="height:32px;font-size:clamp(10px,1.2vw,12px)">退出登录</button><button class="ghost-btn danger-ghost" type="button" data-action="open-delete" style="height:32px;font-size:clamp(10px,1.2vw,12px)">注销账户</button><button class="ghost-btn" type="button" id="resetStars" style="height:32px;font-size:clamp(10px,1.2vw,12px)">重置星币存档</button></div>' +
      '<p class="ad-hint" style="margin-top:10px">所有设置即时生效并自动保存 · 金币目标 / 限时 / 初始生命 在「自定义」模式下生效</p>' +
      '<p class="ad-hint" style="margin-top:4px">「退出登录」会保留账号数据；「注销账户」会永久删除当前账号的全部数据</p>' +
    '</div>';
  }

  function bindSettings() {
    var sv = document.getElementById('setVol');
    var sm = document.getElementById('setMusic');
    var ss = document.getElementById('setSfx');
    var sMute = document.getElementById('setMute');
    var sShake = document.getElementById('setShake');
    var sAssist = document.getElementById('setAssist');
    var sHard = document.getElementById('setHard');
    var charsBox = document.getElementById('setChars');
    var trailsBox = document.getElementById('setTrails');
    var modesBox = document.getElementById('setModes');
    var resetBtn = document.getElementById('resetStars');

    function syncSlider(el, outId, val, suffix) {
      if (!el) return;
      el.value = val;
      var min = Number(el.min), max = Number(el.max);
      var pct = max > min ? Math.round(((val - min) / (max - min)) * 100) : 0;
      el.style.setProperty('--p', pct + '%');
      var out = document.getElementById(outId);
      if (out) out.textContent = val + (suffix || '');
    }
    function syncPct(el, val, min, max) {
      el.value = val;
      el.style.setProperty('--p', Math.round(((val - min) / (max - min)) * 100) + '%');
    }

    if (sv) sv.addEventListener('input', function () {
      ensureAudio();
      var v = Number(sv.value);
      if (audio.muted && v > 0) setMuted(false);
      setVolume(v / 100);
      syncSlider(sv, 'setVolVal', v, '%');
      if (sMute) {
        sMute.classList.toggle('on', !audio.muted);
        sMute.textContent = audio.muted ? '已静音' : '开启中';
      }
      persistSettings();
    });
    if (sm) sm.addEventListener('input', function () {
      ensureAudio();
      var v = Number(sm.value);
      audio.musicVol = v / 100;
      applyGain();
      syncSlider(sm, 'setMusicVal', v, '%');
      persistSettings();
    });
    if (ss) ss.addEventListener('input', function () {
      ensureAudio();
      var v = Number(ss.value);
      audio.sfxVol = v / 100;
      applyGain();
      syncSlider(ss, 'setSfxVal', v, '%');
      persistSettings();
    });
    if (sMute) sMute.addEventListener('click', function () {
      toggleMute();
      sMute.classList.toggle('on', !audio.muted);
      sMute.textContent = audio.muted ? '已静音' : '开启中';
      persistSettings();
    });
    if (sShake) sShake.addEventListener('click', function () {
      settings.shake = !settings.shake;
      sShake.classList.toggle('on', settings.shake);
      sShake.textContent = settings.shake ? '开启' : '关闭';
      persistSettings();
    });
    if (sAssist) sAssist.addEventListener('click', function () {
      settings.assist = (settings.assist === false);
      sAssist.classList.toggle('on', settings.assist);
      sAssist.textContent = settings.assist ? '开启' : '关闭';
      persistSettings();
      updateHUD();
    });
    if (sHard) sHard.addEventListener('click', function () {
      if (!hardUnlocked()) return;
      settings.hard = !settings.hard;
      sHard.classList.toggle('on', settings.hard);
      sHard.textContent = settings.hard ? '开启中' : '关闭';
      persistSettings();
      updateHUD();
      sfx(settings.hard ? 'reward' : 'resume');
    });
    if (modesBox) {
      Array.prototype.forEach.call(modesBox.children, function (btn) {
        btn.addEventListener('click', function () {
          var mid = btn.getAttribute('data-selmode');
          if (!mid) return;
          settings.mode = mid;
          gameMode = mid;
          persistSettings();
          Array.prototype.forEach.call(modesBox.children, function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-selmode') === gameMode);
          });
          sfx('mode');
        });
      });
    }
    /* custom mode rules */
    var useCoinsBtn = document.getElementById('setUseCoins');
    var coinTargetEl = document.getElementById('setCoinTarget');
    var useTimeBtn = document.getElementById('setUseTime');
    var timeLimitEl = document.getElementById('setTimeLimit');
    var livesEl = document.getElementById('setLives');
    if (useCoinsBtn) useCoinsBtn.addEventListener('click', function () {
      settings.custom.useCoins = !settings.custom.useCoins;
      useCoinsBtn.classList.toggle('on', settings.custom.useCoins);
      useCoinsBtn.textContent = settings.custom.useCoins ? '开启' : '关闭';
      persistSettings();
      sfx(settings.custom.useCoins ? 'reward' : 'resume');
    });
    if (coinTargetEl) coinTargetEl.addEventListener('input', function () {
      var v = Math.round(Number(coinTargetEl.value) / 100) * 100;
      settings.custom.coinTarget = v;
      syncPct(coinTargetEl, v, 300, 2400);
      var o = document.getElementById('setCoinTargetVal');
      if (o) o.textContent = v;
      persistSettings();
    });
    if (useTimeBtn) useTimeBtn.addEventListener('click', function () {
      settings.custom.useTime = !settings.custom.useTime;
      useTimeBtn.classList.toggle('on', settings.custom.useTime);
      useTimeBtn.textContent = settings.custom.useTime ? '开启' : '关闭';
      persistSettings();
      sfx(settings.custom.useTime ? 'reward' : 'resume');
    });
    if (timeLimitEl) timeLimitEl.addEventListener('input', function () {
      var v = Math.round(Number(timeLimitEl.value) / 5) * 5;
      settings.custom.timeLimit = v;
      syncPct(timeLimitEl, v, 20, 180);
      var o = document.getElementById('setTimeLimitVal');
      if (o) o.textContent = v + 's';
      persistSettings();
    });
    if (livesEl) livesEl.addEventListener('input', function () {
      var v = Math.max(1, Math.min(5, Math.round(Number(livesEl.value))));
      settings.custom.lives = v;
      syncPct(livesEl, v, 1, 5);
      var o = document.getElementById('setLivesVal');
      if (o) o.textContent = v;
      persistSettings();
    });
    if (trailsBox) {
      Array.prototype.forEach.call(trailsBox.children, function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-trail');
          if (!trailUnlocked(id)) return;
          settings.trail = id;
          Array.prototype.forEach.call(trailsBox.children, function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-trail') === settings.trail && !b.disabled);
          });
          persistSettings();
          sfx('coin');
        });
      });
    }
    var perksBox = document.getElementById('setPerks');
    if (perksBox) {
      Array.prototype.forEach.call(perksBox.children, function (btn) {
        btn.addEventListener('click', function () {
          var pk = btn.getAttribute('data-perk');
          if (!pk || !isOwned('perk_' + pk)) return;
          settings.perks[pk] = (settings.perks[pk] === false);
          btn.classList.toggle('is-active', settings.perks[pk]);
          persistSettings();
          sfx('coin');
        });
      });
    }
    var titlesBox = document.getElementById('setTitles');
    if (titlesBox) {
      Array.prototype.forEach.call(titlesBox.children, function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-titlechip');
          if (!id) return;
          if (id !== 'none' && !isOwned(id)) return;
          settings.title = id;
          Array.prototype.forEach.call(titlesBox.children, function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-titlechip') === settings.title && !b.disabled);
          });
          persistSettings();
          sfx('coin');
        });
      });
    }
    if (charsBox) {
      Array.prototype.forEach.call(charsBox.children, function (btn) {
        btn.addEventListener('click', function () {
          var i = parseInt(btn.getAttribute('data-setchar'), 10);
          setChar(i);
          Array.prototype.forEach.call(charsBox.children, function (b, j) {
            b.classList.toggle('is-active', j === selectedChar && !b.disabled);
          });
          sfx('coin');
        });
      });
    }
    var avBox2 = document.getElementById('setAvatars');
    if (avBox2) {
      Array.prototype.forEach.call(avBox2.children, function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-avatar');
          if (!id) return;
          setAvatar(id);
          Array.prototype.forEach.call(avBox2.children, function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-avatar') === curAvatarId());
          });
          sfx('coin');
        });
      });
    }
    var logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', function () { logout(); });
    if (resetBtn) {
      var armed = false;
      var armTimer = null;
      resetBtn.addEventListener('click', function () {
        if (!armed) {
          armed = true;
          resetBtn.textContent = '再点一次确认清空！';
          resetBtn.style.borderColor = '#ff7e6b';
          resetBtn.style.color = '#ffb4a8';
          armTimer = setTimeout(function () {
            armed = false;
            resetBtn.textContent = '重置星币存档';
            resetBtn.style.borderColor = '';
            resetBtn.style.color = '';
          }, 2600);
        } else {
          if (armTimer) clearTimeout(armTimer);
          armed = false;
          for (var i2 = 0; i2 < saveData.stars.length; i2++) saveData.stars[i2] = 0;
          saveData.bonusStars = 0;
          saveData.hardBest = 0;
          saveData.endlessBest = 0;
          saveData.shop = { owned: {} };
          for (var i3 = 0; i3 < saveData.clears.length; i3++) saveData.clears[i3] = false;
          saveData.boss = false;
          persistSave();
          if (charLocked(CHARS[selectedChar])) selectedChar = 0;
          if (!trailUnlocked(settings.trail)) settings.trail = 'none';
          if (!hardUnlocked()) settings.hard = false;
          persistSettings();
          updateHUD();
          updateHUD();
          sfx('bump');
          showOverlay(settingsHtml());
          bindSettings();
        }
      });
    }
  }

  function setChar(i) {
    var c = CHARS[i];
    if (!c || charLocked(c)) return;
    selectedChar = i;
    if (p && p.onGround) p.airJumps = curChar().airJumps;
  }

  function openSettings() {
    if (state === 'ad') return;
    if (state === 'paused' || state === 'title') settingsFrom = state;
    else settingsFrom = 'playing';
    if (state === 'playing') pauseBgm();
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    state = 'settings';
    sfx('pause');
    showOverlay(settingsHtml());
    bindSettings();
  }

  function closeSettings() {
    hideOverlay();
    var from = settingsFrom;
    settingsFrom = null;
    if (from === 'title') {
      goTitle();
      return;
    }
    if (from === 'paused') {
      state = 'paused';
      showOverlay(pausePanelHtml());
      return;
    }
    resetModeState();
    state = 'playing';
    lastT = performance.now();
    ensureAudio();
    resumeBgm();
    sfx('resume');
  }

  function resultRows(scoreOverride) {
    var sc = (scoreOverride != null) ? scoreOverride : score;
    return '<div class="result-row">' +
      '<div><b>' + sc + '</b>分数 Score</div>' +
      '<div><b>' + coins + '</b>金币 Coins</div>' +
      '<div><b>' + starCountFor(currentLevel) + '/3</b>星币 Stars</div>' +
      '<div><b>' + levelTime.toFixed(1) + 's</b>用时 Time</div>' +
      '</div>';
  }

  function showClear() {
    var nextIdx = nextLevelIndex(currentLevel);
    var nextDef = nextIdx != null ? LEVELS[nextIdx] : null;
    var nextLocked = nextDef && levelLocked(nextDef);
    var btns;
    if (!nextDef || nextLocked) {
      btns = '<button class="big-btn" type="button" data-action="title">回到标题 <em>Title</em></button>' +
        '<button class="ghost-btn" type="button" data-action="retry">重玩本关 <em>Retry</em></button>' +
        (nextLocked ? '<p class="ad-hint" style="margin-top:8px">可在「商店」用星星购买解锁下一关</p>' : '');
    } else {
      btns = '<button class="big-btn" type="button" data-action="next">下一关 <em>Next Level</em></button>' +
        '<button class="ghost-btn" type="button" data-action="retry">重玩本关 <em>Retry</em></button>';
    }
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">关卡完成 · STAGE CLEAR</p>' +
        '<h1>过关！</h1>' +
        '<p class="sub">' + LEVELS[currentLevel].code + ' ' + LEVELS[currentLevel].name + '</p>' +
        '<div class="rank-row">' + rankBadgeHtml(levelRank || rankForLevel(), newBestRank) + '</div>' +
        resultRows() +
        '<div class="btn-row">' + btns + '</div>' +
      '</div>'
    );
  }

  function showGameOver(who) {
    var goNewBest = finalizeRunScore(true);
    var goSub = duoOn()
      ? ((who === 'p2' ? 'P2 生命耗尽 · P2 Out of lives' : 'P1 生命耗尽 · P1 Out of lives') + ' · 合计 ' + lastRunScore + ' 分')
      : '生命已耗尽 · Out of lives';
    if (hardOn() && lastRunHardNew) goSub += ' · 🏆 难关新纪录!';
    if (endlessOn()) {
      var ePrevBest = (currentUser && accounts[currentUser]) ? (accounts[currentUser].endlessBest | 0) : 0;
      goSub = '无尽征途 · 距离 ' + endlessRun.dist + 'm · 波次 ' + endlessRun.wave +
        (lastRunEndlessNew ? ' · 🏆 最远新纪录!' : ' · 历史最远 ' + ePrevBest + 'm');
    }
    var goLevelCell = endlessOn()
      ? '<div><b>' + endlessRun.dist + 'm</b>距离 Distance</div>'
      : '<div><b>' + LEVELS[currentLevel].code + '</b>关卡 Level</div>';
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">GAME OVER</p>' +
        '<h1>游戏结束</h1>' +
        '<p class="sub">' + goSub + (goNewBest ? ' · 🏆 新最佳成绩!' : '') + '</p>' +
        '<div class="result-row">' +
          '<div><b>' + lastRunScore + '</b>分数 Score</div>' +
          '<div><b>' + coins + '</b>金币 Coins</div>' +
          '<div><b>' + LEVELS[currentLevel].code + '</b>关卡 Level</div>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button class="big-btn" type="button" data-action="gameover-retry">再试一次 <em>Retry</em></button>' +
          '<button class="ghost-btn" type="button" data-action="title">回到标题 <em>Title</em></button>' +
        '</div>' +
      '</div>'
    );
  }

  function showWin() {
    var winNewBest = finalizeRunScore(true);
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">ALL CLEAR · 全部通关</p>' +
        '<h1>恭喜通关！</h1>' +
        '<p class="sub">' + (xianxiaOn() ? '化神圆满 · 混沌魔尊伏诛 · 飞升成功！' : (hardOn() ? '12 张难关全部攻破 · 真正的传奇！' : (casualOn() ? '休闲三图全部度假完毕 · 收藏满满！' : 'You saved the day!')))  + (winNewBest ? ' · 🏆 新最佳成绩!' : '') + '</p>' +
        '<div class="rank-row">' + rankBadgeHtml(levelRank || rankForLevel(), newBestRank) + '</div>' +
        resultRows(lastRunScore) +
        '<div class="btn-row">' +
          '<button class="big-btn" type="button" data-action="title">再玩一次 <em>Play Again</em></button>' +
        '</div>' +
      '</div>'
    );
  }

  function handlePrimary() {
    if (state === 'title') startRun(0);
    else if (state === 'story') advanceStory();
    else if (state === 'guide') closeGuide();
    else if (state === 'clear') nextLevel();
    else if (state === 'gameover') retryFromGameOver();
    else if (state === 'win') goTitle();
    else if (state === 'paused') togglePause();
    else if (state === 'ad') {
      var c = document.getElementById('adClaim');
      if (c && !c.disabled) claimAdSkip();
    }
  }

  /* ================================================================
     Input
     ================================================================ */
  window.addEventListener('keydown', function (e) {
    ensureAudio();
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    var k = e.key;
    if (giftReveal) { e.preventDefault(); closeGiftReveal(); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === ' ') {
      e.preventDefault();
    }
    if (e.repeat) return;
    trackKonami(k);
    if (k === 'ArrowLeft') { keys.left = true; return; }
    if (k === 'ArrowRight') { keys.right = true; return; }
    if (k === 'a' || k === 'A') { if (duoOn()) keys2.left = true; else keys.left = true; return; }
    if (k === 'd' || k === 'D') { if (duoOn()) keys2.right = true; else keys.right = true; return; }
    if (k === 'w' || k === 'W') {
      if (duoOn()) {
        if (state === 'playing') keys2.jump = true;
        return;
      }
    }
    if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'z' || k === 'Z') {
      if (state === 'playing') pressJump();
      else if (k === ' ') handlePrimary();
      return;
    }
    if (k === 'Enter') { handlePrimary(); return; }
    if (k === 'm' || k === 'M') { toggleMute(); return; }
    if (k === 'e' || k === 'E') {
      if (state === 'playing' && sleepT <= 0 && curNearBed && bedCanSleep(curNearBed)) beginSleep(curNearBed);
      return;
    }
    if (k === 'r' || k === 'R') {
      if (state === 'playing' || state === 'paused') restartCurrent();
      return;
    }
    if (k === 'p' || k === 'P' || k === 'Escape') { if (state === 'lobby') { lobbyEscBack(); return; } if (state === 'settings') closeSettings(); else if (state === 'shop') closeShop(); else if (state === 'leaderboard') closeLeaderboard(); else if (state === 'confirmDelete') closeDeleteConfirm(); else if (state === 'guide') closeGuide(); else if (state === 'story') skipStory(); else if (state === 'achievements') closeAchievements(); else if (state === 'collection') closeCollection(); else togglePause(); return; }
    if (state === 'guide' && (k === 'Enter' || k === ' ')) { e.preventDefault(); closeGuide(); return; }
  });

  window.addEventListener('keyup', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft') keys.left = false;
    if (k === 'ArrowRight') keys.right = false;
    if (k === 'a' || k === 'A') { if (duoOn()) keys2.left = false; else keys.left = false; }
    if (k === 'd' || k === 'D') { if (duoOn()) keys2.right = false; else keys.right = false; }
    if (k === 'w' || k === 'W') { if (duoOn()) { keys2.jump = false; return; } }
    if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'z' || k === 'Z') keys.jump = false;
  });

  overlay.addEventListener('click', function (e) {
    if (state === 'title' && e.target && e.target.closest && e.target.closest('h1')) {
      titlePoke++;
      if (titlePoke === 3) sfx('bump');
      if (titlePoke >= 7) {
        titlePoke = 0;
        unlockAch('title_poke');
        sfx('bossroar');
        showToast('💤 别戳啦！蘑菇王被你吵醒了：……翻个身，继续睡。');
      }
      return;
    }
    var buyBtn = e.target.closest ? e.target.closest('[data-buy]') : null;
    if (buyBtn) {
      ensureAudio();
      if (!buyBtn.disabled) buyShopItem(buyBtn.getAttribute('data-buy'));
      return;
    }
    var btn = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!btn) return;
    ensureAudio();
    var act = btn.dataset.action;
    if (act === 'start') startRun(0);
    else if (act === 'level') startRun(parseInt(btn.dataset.level, 10));
    else if (act === 'next') nextLevel();
    else if (act === 'retry') restartCurrent();
    else if (act === 'gameover-retry') retryFromGameOver();
    else if (act === 'title') goTitle();
    else if (act === 'resume') togglePause();
    else if (act === 'ad-claim') claimAdSkip();
    else if (act === 'open-settings' || act === 'settings') openSettings();
    else if (act === 'open-shop' || act === 'shop') openShop();
    else if (act === 'shop-close') closeShop();
    else if (act === 'shop-title') { shopFrom = null; goTitle(); }
    else if (act === 'open-leaderboard') openLeaderboard();
    else if (act === 'lb-tab') {
      lbTab = btn.dataset.tab === 'hard' ? 'hard' : (btn.dataset.tab === 'endless' ? 'endless' : 'all');
      sfx('mode');
      if (state === 'leaderboard') showOverlay(leaderboardHtml());
    }
    else if (act === 'leaderboard-close') closeLeaderboard();
    else if (act === 'leaderboard-title') { lbFrom = null; goTitle(); }
    else if (act === 'logout') logout();
    else if (act === 'open-delete') openDeleteConfirm();
    else if (act === 'close-guide') closeGuide();
    else if (act === 'open-ach') openAchievements();
    else if (act === 'close-ach') closeAchievements();
    else if (act === 'open-collection') openCollection();
    else if (act === 'close-collection') closeCollection();
    else if (act === 'open-minigames') openMiniGames();
    else if (act === 'open-duel') openDuelLobby();
    else if (act === 'open-lobby') openOnlineLobby();
    else if (act === 'online-leave') onlineExitToLobby();
    else if (act === 'online-rematch') onlineRematch();
    else if (act === 'online-retry') onlineRetry();
    else if (act === 'delete-confirm') deleteCurrentAccount();
    else if (act === 'delete-cancel') closeDeleteConfirm();
    else if (act === 'settings-close') closeSettings();
    else if (act === 'settings-title') { settingsFrom = null; goTitle(); }
    else if (act === 'mode') {
      var mid = btn.dataset.mode;
      if (!mid) return;
      settings.mode = mid;
      gameMode = mid;
      persistSettings();
      goTitle();
      sfx('mode');
    }
    else if (act === 'char') {
      var ci = parseInt(btn.dataset.char, 10);
      if (!CHARS[ci] || charLocked(CHARS[ci])) return;
      setChar(ci);
      var pick = document.getElementById('charPick');
      if (pick) {
        Array.prototype.forEach.call(pick.children, function (el, i) {
          el.classList.toggle('is-active', i === selectedChar && !el.disabled);
        });
      }
      loadLevel(0);
      updateHUD();
      updateBuffHud();
      sfx('coin');
    }
  });

  /* Sound toggle, volume slider, skip-level button + unlock audio on any first gesture */
  var muteBtn = document.getElementById('muteBtn');
  if (muteBtn) {
    muteBtn.addEventListener('click', function (e) {
      e.preventDefault();
      muteBtn.blur();
      toggleMute();
    });
  }
  var volSlider = document.getElementById('volSlider');
  if (volSlider) {
    volSlider.addEventListener('input', function () {
      ensureAudio();
      if (audio.muted && Number(volSlider.value) > 0) setMuted(false);
      setVolume(Number(volSlider.value) / 100);
    });
    syncSoundUi();
  }
  var skipBtn = document.getElementById('skipBtn');
  if (skipBtn) {
    skipBtn.addEventListener('click', function (e) {
      e.preventDefault();
      skipBtn.blur();
      openSkipAd();
    });
  }
  var settingsBtn = document.getElementById('settingsBtn');
  if (settingsBtn) {
    settingsBtn.addEventListener('click', function (e) {
      e.preventDefault();
      settingsBtn.blur();
      if (state === 'playing') openSettings();
    });
  }
  if (sleepBtnEl) {
    sleepBtnEl.addEventListener('click', function (e) {
      e.preventDefault();
      sleepBtnEl.blur();
      if (state === 'playing' && sleepT <= 0 && curNearBed && bedCanSleep(curNearBed)) beginSleep(curNearBed);
    });
  }
  var cvEl = document.getElementById('cv');
  if (cvEl) {
    cvEl.addEventListener('pointerdown', function (e) {
      if (state === 'story') {
        e.preventDefault();
        advanceStory();
      }
    });
  }
  if (giftRevealEl) {
    giftRevealEl.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      closeGiftReveal();
    });
  }
  window.addEventListener('pointerdown', ensureAudio, { passive: true });

  /* Touch controls */
  var touchBtns = document.querySelectorAll('.touch button');
  Array.prototype.forEach.call(touchBtns, function (btn) {
    var k = btn.dataset.k;
    function down(e) {
      e.preventDefault();
      ensureAudio();
      btn.classList.add('down');
      if (k === 'left') keys.left = true;
      else if (k === 'right') keys.right = true;
      else if (k === 'jump') {
        if (state === 'playing') pressJump();
        else handlePrimary();
      }
    }
    function up() {
      btn.classList.remove('down');
      if (k === 'left') keys.left = false;
      else if (k === 'right') keys.right = false;
      else if (k === 'jump') keys.jump = false;
    }
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  });
  document.getElementById('touch').addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ================================================================
     Online 1v1 Duel: BOSS (skills) vs PLAYER (stomp attacks)
     Synced through the flask-Mario backend at http://<host>:5001/duel/*
     ================================================================ */
  var duelLayerEl = document.getElementById('duelLayer');
  var duelCv = document.getElementById('duelCv');
  var dCtx = duelCv ? duelCv.getContext('2d') : null;
  if (dCtx) dCtx.imageSmoothingEnabled = false;
  var duelLobbyEl = document.getElementById('duelLobby');
  var duelResultEl = document.getElementById('duelResult');
  var duelResultTitle = document.getElementById('duelResultTitle');
  var duelResultText = document.getElementById('duelResultText');
  var duelTitleEl = document.getElementById('duelTitle');
  var duelRoomEl = document.getElementById('duelRoom');
  var duelStatusEl = document.getElementById('duelStatus');
  var duelTipsEl = document.getElementById('duelTips');
  var duelCodeInput = document.getElementById('duelCodeInput');
  var duelBackEl = document.getElementById('duelBack');
  var duelCreateEl = document.getElementById('duelCreate');
  var duelJoinEl = document.getElementById('duelJoin');
  var duelAgainEl = document.getElementById('duelAgainBtn');
  var duelExitEl = document.getElementById('duelExitBtn');
  var DW = 800, DH = 450, DGROUND = 390;
  var DUEL_PLATS = [
    { x: 240, y: 304, w: 130, h: 14 },
    { x: 400, y: 304, w: 130, h: 14 },
    { x: 330, y: 212, w: 130, h: 14 }
  ];
  var duel = null;
  var duelFrom = null;
  var duelBusy = false;
  var duelKeys = { left: false, right: false };
  /* 由 flask-Mario 的 /mario 页面（含公网隧道）打开时，API 走同源；否则走本机/局域网的 5001 端口 */
  function apiSameOrigin() { return (location.protocol === 'http:' || location.protocol === 'https:') && location.pathname.indexOf('/mario') === 0; }
  var duelApiBase = (location.protocol === 'http:' || location.protocol === 'https:')
    ? (apiSameOrigin() ? '' : (location.protocol + '//' + location.hostname + ':5001'))
    : 'http://127.0.0.1:5001';

  function duelApi(path, body) {
    return fetch(duelApiBase + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
      cache: 'no-store'
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.error) || ('HTTP ' + res.status));
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }
  function dRect(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function duelSetStatus(msg) {
    if (duelStatusEl) duelStatusEl.textContent = msg || '';
  }
  function duelResetFight() {
    if (!duel) return;
    var isBoss = duel.role === 'boss';
    duel.me = isBoss
      ? { x: 610, y: DGROUND - 60, w: 52, h: 60, vx: 0, vy: 0, facing: -1, hp: 100, invuln: 0, onGround: true, airJumps: 0 }
      : { x: 150, y: DGROUND - 34, w: 26, h: 34, vx: 0, vy: 0, facing: 1, hp: 100, invuln: 0, onGround: true, airJumps: 1 };
    duel.opp = isBoss
      ? { x: 150, y: DGROUND - 34, facing: 1, hp: 100, shots: [] }
      : { x: 610, y: DGROUND - 60, facing: -1, hp: 100, shots: [] };
    duel.oppDraw = null;
    duel.shots = [];
    duel.cds = { s1: 0, s2: 0, s3: 0 };
    duel.pendingDmg = 0;
    duel.stompCd = 0;
    duel.over = false;
    duel.win = false;
    duel.syncBusy = false;
    duel.netErr = '';
    duel.animT = 0;
  }
  function openDuelLobby() {
    if (state === 'duel') return;
    duelFrom = state;
    keys.left = false; keys.right = false; keys.jump = false;
    state = 'duel';
    hideOverlay();
    if (duelLayerEl) duelLayerEl.style.display = 'flex';
    showDuelLobby();
  }
  function cleanupDuel() {
    if (!duel) return;
    if (duel.syncTimer) clearInterval(duel.syncTimer);
    if (duel.lobbyTimer) clearInterval(duel.lobbyTimer);
    try {
      fetch(duelApiBase + '/duel/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: duel.code, role: duel.role })
      });
    } catch (e) {}
    duel = null;
  }
  function showDuelLobby() {
    cleanupDuel();
    duelBusy = false;
    duelKeys.left = false; duelKeys.right = false;
    if (duelLobbyEl) duelLobbyEl.style.display = '';
    if (duelCv) duelCv.style.display = 'none';
    if (duelResultEl) duelResultEl.style.display = 'none';
    if (duelTitleEl) duelTitleEl.textContent = '单挑对战 · 1v1 Online Duel';
    if (duelRoomEl) duelRoomEl.textContent = '';
    if (duelTipsEl) duelTipsEl.textContent = '一人创建房间当 BOSS，另一人输入房间号加入当玩家 · Esc 返回';
    duelSetStatus('');
    if (duelCodeInput) duelCodeInput.value = '';
  }
  function closeDuel() {
    cleanupDuel();
    if (duelLayerEl) duelLayerEl.style.display = 'none';
    duelFrom = null;
    goTitle();
  }
  function duelBackAction() {
    if (duel && duel.started) { showDuelLobby(); return; }
    closeDuel();
  }
  function duelCreateRoom() {
    if (duelBusy) return;
    duelBusy = true;
    duelSetStatus('正在创建房间…');
    duelApi('/duel/create', {}).then(function (d) {
      duelBusy = false;
      duel = { code: d.code, role: 'boss', started: false, shots: [], cds: { s1: 0, s2: 0, s3: 0 }, pendingDmg: 0, lobbyTimer: null, syncTimer: null, syncBusy: false };
      if (duelRoomEl) duelRoomEl.textContent = '房间号 ' + d.code;
      duelSetStatus('房间已创建！房间号：' + d.code + ' —— 等待玩家加入…');
      startDuelLobbyPoll();
    }).catch(function (e) {
      duelBusy = false;
      duelSetStatus('创建失败：' + e.message + '（请确认 flask-Mario 服务运行在 5001 端口）');
    });
  }
  function duelJoinRoom() {
    if (duelBusy) return;
    var code = (duelCodeInput && duelCodeInput.value || '').trim();
    if (!/^\d{4}$/.test(code)) { duelSetStatus('请输入 4 位数字房间号'); return; }
    duelBusy = true;
    duelSetStatus('正在加入房间 ' + code + '…');
    duelApi('/duel/join', { code: code }).then(function (d) {
      duelBusy = false;
      duel = { code: d.code, role: 'player', started: false, shots: [], cds: { s1: 0, s2: 0, s3: 0 }, pendingDmg: 0, lobbyTimer: null, syncTimer: null, syncBusy: false };
      if (duelRoomEl) duelRoomEl.textContent = '房间号 ' + d.code;
      beginDuelBattle();
    }).catch(function (e) {
      duelBusy = false;
      duelSetStatus('加入失败：' + e.message);
    });
  }
  function startDuelLobbyPoll() {
    if (!duel) return;
    if (duel.lobbyTimer) clearInterval(duel.lobbyTimer);
    var tick = function () {
      if (!duel || duel.started || duel.syncBusy) return;
      duel.syncBusy = true;
      duelApi('/duel/sync', { code: duel.code, role: duel.role, state: { lobby: true, hp: 100 } }).then(function (d) {
        if (!duel) return;
        duel.syncBusy = false;
        if (d.started || d.opponent) beginDuelBattle();
      }).catch(function (e) {
        if (!duel) return;
        duel.syncBusy = false;
        if (e.status === 404 || e.status === 503) duelSetStatus(e.message || '房间已关闭');
        else duelSetStatus('同步失败：' + e.message + '（请确认 flask-Mario 运行在 5001 端口）');
      });
    };
    duel.lobbyTimer = setInterval(tick, 600);
    tick();
  }
  function beginDuelBattle() {
    if (!duel || duel.started) return;
    if (duel.lobbyTimer) { clearInterval(duel.lobbyTimer); duel.lobbyTimer = null; }
    duel.started = true;
    duel.syncBusy = false;
    if (duelLobbyEl) duelLobbyEl.style.display = 'none';
    if (duelResultEl) duelResultEl.style.display = 'none';
    if (duelCv) duelCv.style.display = 'block';
    if (duelTitleEl) duelTitleEl.textContent = (duel.role === 'boss' ? '👹 你是 BOSS' : '🧑 你是玩家') + ' · 房间 ' + duel.code;
    if (duelTipsEl) duelTipsEl.textContent = duel.role === 'boss'
      ? '← → / A D 移动 · ↑ / W / 空格 跳跃 · J / 1 火球 · K / 2 震地波 · L / 3 落石雨 · Esc 离开'
      : '← → / A D 移动 · 空格 / ↑ 跳跃（二段跳）· 从上方踩 BOSS 头顶造成伤害 · Esc 离开';
    duelResetFight();
    ensureAudio();
    duel.syncTimer = setInterval(duelSyncTick, 90);
    duelSyncTick();
  }
  function duelSyncTick() {
    if (!duel || duel.syncBusy || !duel.started) return;
    duel.syncBusy = true;
    var m = duel.me;
    var payload = {
      x: Math.round(m.x), y: Math.round(m.y), vx: Math.round(m.vx), vy: Math.round(m.vy),
      facing: m.facing, hp: Math.max(0, Math.round(m.hp)),
      shots: duel.shots.map(function (s) {
        return { t: s.type, x: Math.round(s.x), y: Math.round(s.y), w: s.w || 0, h: s.h || 0, delay: s.delay > 0 ? 1 : 0 };
      }),
      dmg: duel.pendingDmg | 0,
      over: duel.over ? 1 : 0
    };
    duel.pendingDmg = 0;
    duelApi('/duel/sync', { code: duel.code, role: duel.role, state: payload }).then(function (d) {
      if (!duel) return;
      duel.syncBusy = false;
      duel.netErr = '';
      if (d.started) duel.started = true;
      if (d.opponent && typeof d.opponent.x === 'number' && typeof d.opponent.y === 'number') {
        duel.opp = d.opponent;
        if (duel.role === 'boss' && d.opponent.dmg > 0 && !duel.over) {
          applyDuelDamage('boss', d.opponent.dmg, d.opponent.x + 13);
        }
      }
    }).catch(function (e) {
      if (!duel) return;
      duel.syncBusy = false;
      duel.netErr = '连接中断：' + e.message;
      if (e.status === 404 || e.status === 503) duelAbort(e.message);
    });
  }
  function duelAbort(msg) {
    if (!duel) return;
    if (duel.syncTimer) { clearInterval(duel.syncTimer); duel.syncTimer = null; }
    if (duel.lobbyTimer) { clearInterval(duel.lobbyTimer); duel.lobbyTimer = null; }
    duel.over = true;
    duel.netErr = '';
    if (duelResultEl) {
      duelResultTitle.textContent = '⛔ 联机已关闭';
      duelResultTitle.className = 'lose';
      duelResultText.textContent = (msg || '联机已被关闭') + ' · 对战已停止';
      duelResultEl.style.display = 'flex';
    }
    sfx('over');
  }
  function finishDuel(win) {
    if (!duel || duel.over) return;
    duel.over = true;
    duel.win = win;
    if (duelResultEl) {
      duelResultTitle.textContent = win ? '🏆 胜利 VICTORY' : '💀 失败 DEFEAT';
      duelResultTitle.className = win ? 'win' : 'lose';
      duelResultText.textContent = win
        ? (duel.role === 'boss' ? 'BOSS 守住了擂台！技能放得漂亮～' : '玩家把 BOSS 踩倒啦！身手了得～')
        : (duel.role === 'boss' ? 'BOSS 被玩家踩倒了……再来一局找回场子！' : '玩家被 BOSS 击败了……再挑战一次吧！');
      duelResultEl.style.display = 'flex';
    }
    sfx(win ? 'win' : 'over');
  }
  function applyDuelDamage(who, dmg, srcX) {
    if (!duel || duel.over) return;
    var me = duel.me;
    if (me.invuln > 0) return;
    me.hp = Math.max(0, me.hp - dmg);
    me.invuln = duel.role === 'boss' ? 0.45 : 0.9;
    var dir = (srcX != null && srcX > me.x + me.w / 2) ? -1 : 1;
    me.vx = dir * (duel.role === 'boss' ? 110 : 220);
    me.vy = -240;
    me.onGround = false;
    addFloat(me.x + me.w / 2, me.y - 12, '-' + dmg, '#ff6b6b');
    hurtFlash = 0.18;
    sfx('hurt');
    shakeT = 0.25; shakeMag = 5;
    if (me.hp <= 0) finishDuel(false);
  }
  function duelJump() {
    if (!duel || !duel.started || duel.over) return;
    var me = duel.me;
    if (me.onGround) {
      me.vy = duel.role === 'boss' ? -570 : -630;
      me.onGround = false;
      sfx('jump');
    } else if (duel.role === 'player' && me.airJumps > 0) {
      me.airJumps--;
      me.vy = -570;
      me.flipT = 0.3;
      sfx('jump');
    }
  }
  function duelBossSkill(n) {
    if (!duel || duel.role !== 'boss' || !duel.started || duel.over) return;
    var me = duel.me;
    var key = 's' + n;
    if (duel.cds[key] > 0) return;
    var op = duel.oppDraw || duel.opp || { x: me.x < DW / 2 ? 600 : 200 };
    var dir = (op.x + 20 < me.x + me.w / 2) ? -1 : 1;
    var cx = me.x + me.w / 2;
    if (n === 1) {
      duel.cds.s1 = 2.2;
      duel.shots.push({ type: 'fire', x: cx + dir * 26, y: me.y + 20, w: 20, h: 16, vx: dir * 300, vy: 0, life: 2.8 });
      sfx('reward');
    } else if (n === 2) {
      duel.cds.s2 = 4.5;
      duel.shots.push({ type: 'wave', x: cx, y: DGROUND - 24, w: 30, h: 24, vx: 350, vy: 0, life: 1.8 });
      duel.shots.push({ type: 'wave', x: cx - 30, y: DGROUND - 24, w: 30, h: 24, vx: -350, vy: 0, life: 1.8 });
      sfx('bump');
      shakeT = 0.22; shakeMag = 4;
    } else {
      duel.cds.s3 = 6.0;
      var tx = (op && typeof op.x === 'number') ? op.x : (me.x < DW / 2 ? 580 : 220);
      for (var i = 0; i < 3; i++) {
        duel.shots.push({ type: 'rock', x: tx - 90 + i * 90, y: -30, w: 26, h: 26, vx: 0, vy: 0, delay: 0.45 + i * 0.16, life: 4.5 });
      }
      sfx('mode');
    }
    addFloat(me.x + me.w / 2, me.y - 24, ['火球!', '震地波!', '落石雨!'][n - 1] + (duel.cds[key] > 0 ? '' : ''), '#ffb45c');
    duel.flashSkill = 0.25;
  }
  function duelUpdateShots(dt) {
    if (!duel) return;
    var arr = duel.shots;
    for (var i = arr.length - 1; i >= 0; i--) {
      var s = arr[i];
      s.life -= dt;
      if (s.type === 'rock') {
        if (s.delay > 0) s.delay -= dt;
        else { s.vy += 1250 * dt; s.y += s.vy * dt; if (s.y >= DGROUND - 22) s.life = 0; }
      } else {
        s.x += s.vx * dt;
        if (s.type === 'wave') s.y = DGROUND - 24;
      }
      if (s.life <= 0 || s.x < -80 || s.x > DW + 80) arr.splice(i, 1);
    }
  }
  function duelPlayerCombat(dt) {
    var me = duel.me;
    var op = duel.oppDraw || duel.opp;
    if (!op) return;
    var bw = 52, bh = 60;
    var bx = op.x, by = op.y;
    if (me.x + me.w > bx + 6 && me.x < bx + bw - 6 && me.y + me.h > by + 4 && me.y < by + bh - 4) {
      var feet = me.y + me.h;
      if (me.vy > 0 && duel.stompCd <= 0 && feet - by < 38) {
        me.vy = -540;
        me.onGround = false;
        me.airJumps = 1;
        duel.stompCd = 0.45;
        duel.pendingDmg = (duel.pendingDmg | 0) + 25;
        addFloat(me.x + me.w / 2, me.y - 10, '踩中! -25', '#ffe066');
        sfx('stomp');
        puff(bx + bw / 2, by, 'rgba(255, 200, 200, .95)');
        shakeT = 0.2; shakeMag = 4;
      } else if (me.invuln <= 0) {
        applyDuelDamage('player', 25, bx + bw / 2);
      }
    }
  }
  function duelCheckOppShots() {
    var me = duel.me;
    var list = (duel.opp && duel.opp.shots) ? duel.opp.shots : [];
    if (me.invuln > 0) return;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s.delay) continue;
      var sw = s.w || 20, sh = s.h || 16;
      if (me.x + me.w > s.x && me.x < s.x + sw && me.y + me.h > s.y && me.y < s.y + sh) {
        if (s.t === 'fire') { applyDuelDamage('player', 18, s.x); break; }
        if (s.t === 'wave') { applyDuelDamage('player', 22, s.x); break; }
        if (s.t === 'rock') { applyDuelDamage('player', 28, s.x); break; }
      }
    }
  }
  function duelUpdate(dt) {
    var me = duel.me;
    if (duel.flashSkill > 0) duel.flashSkill -= dt;
    if (me.invuln > 0) me.invuln -= dt;
    if (duel.stompCd > 0) duel.stompCd -= dt;
    if (me.flipT > 0) me.flipT -= dt;
    for (var ck in duel.cds) if (duel.cds[ck] > 0) duel.cds[ck] -= dt;
    if (duel.oppDraw && !(isFinite(duel.oppDraw.x) && isFinite(duel.oppDraw.y))) duel.oppDraw = null;
    if (duel.opp && typeof duel.opp.x === 'number' && typeof duel.opp.y === 'number') {
      if (!duel.oppDraw) duel.oppDraw = { x: duel.opp.x, y: duel.opp.y };
      duel.oppDraw.x += (duel.opp.x - duel.oppDraw.x) * Math.min(1, dt * 14);
      duel.oppDraw.y += (duel.opp.y - duel.oppDraw.y) * Math.min(1, dt * 14);
    }
    if (!duel.over) {
      var dir = (duelKeys.right ? 1 : 0) - (duelKeys.left ? 1 : 0);
      var maxSpd = duel.role === 'boss' ? 165 : 245;
      var acc = (me.onGround ? 1900 : 1200);
      if (dir !== 0) {
        me.vx += dir * acc * dt;
        if (me.vx > maxSpd) me.vx = maxSpd;
        if (me.vx < -maxSpd) me.vx = -maxSpd;
        me.facing = dir;
      } else {
        var fr = (me.onGround ? 2200 : 400) * dt;
        if (me.vx > 0) me.vx = Math.max(0, me.vx - fr);
        else me.vx = Math.min(0, me.vx + fr);
      }
      me.x += me.vx * dt;
      if (me.x < 8) { me.x = 8; me.vx = 0; }
      if (me.x + me.w > DW - 8) { me.x = DW - 8 - me.w; me.vx = 0; }
      me.vy = Math.min(760, me.vy + 1600 * dt);
      var prevBottom = me.y + me.h;
      me.y += me.vy * dt;
      me.onGround = false;
      if (me.y + me.h >= DGROUND) {
        me.y = DGROUND - me.h;
        me.vy = 0;
        me.onGround = true;
      }
      if (me.vy >= 0) {
        for (var pi = 0; pi < DUEL_PLATS.length; pi++) {
          var pl = DUEL_PLATS[pi];
          if (me.x + me.w > pl.x + 4 && me.x < pl.x + pl.w - 4) {
            if (prevBottom <= pl.y + 6 && me.y + me.h >= pl.y && me.y + me.h <= pl.y + 28) {
              me.y = pl.y - me.h;
              me.vy = 0;
              me.onGround = true;
              break;
            }
          }
        }
      }
      if (me.onGround) me.airJumps = 1;
      duelUpdateShots(dt);
      if (duel.role === 'player') {
        duelPlayerCombat(dt);
        duelCheckOppShots();
      }
      if (duel.opp && typeof duel.opp.hp === 'number' && duel.opp.hp <= 0) finishDuel(true);
      else if (me.hp <= 0) finishDuel(false);
    } else {
      me.vx *= 0.9;
      me.x += me.vx * dt;
      me.vy = Math.min(760, me.vy + 1600 * dt);
      me.y += me.vy * dt;
      if (me.y + me.h >= DGROUND) { me.y = DGROUND - me.h; me.vy = 0; me.onGround = true; }
      duelUpdateShots(dt);
    }
    duel.animT += dt;
  }
  function duelDraw() {
    if (!dCtx || !duel) return;
    var c = dCtx, t = duel.animT || 0;
    dCtx.imageSmoothingEnabled = false;
    /* sky */
    dRect(c, 0, 0, DW, DH, '#120a2a');
    dRect(c, 0, 200, DW, 120, '#1a1040');
    dRect(c, 0, 290, DW, 100, '#221452');
    for (var si = 0; si < 34; si++) {
      var sx = (si * 173) % DW, sy = (si * 61) % 250;
      var tw = 0.35 + 0.45 * Math.abs(Math.sin(t * 1.7 + si));
      dRect(c, sx, sy, 3, 3, 'rgba(255, 243, 207, ' + tw.toFixed(2) + ')');
    }
    /* pixel moon */
    for (var my = 0; my < 36; my += 4) {
      var half = Math.round(Math.sqrt(Math.max(0, 18 * 18 - (my - 18) * (my - 18))));
      dRect(c, 690 - half, 62 + my, half * 2, 4, '#ffe9b0');
    }
    /* neon horizon grid */
    var hz = 334;
    dRect(c, 0, hz, DW, 2, 'rgba(255, 90, 216, .35)');
    for (var vx = -6; vx <= 6; vx++) {
      for (var seg = 0; seg < 4; seg++) {
        var y0 = hz + (seg / 4) * (DGROUND - hz), y1 = hz + ((seg + 1) / 4) * (DGROUND - hz);
        var xa = DW / 2 + vx * 80 * (y0 - hz) / (DGROUND - hz + 1);
        var xb = DW / 2 + vx * 80 * (y1 - hz) / (DGROUND - hz + 1);
        dRect(c, xa + (xb - xa) * 0, y0, Math.max(2, xb - xa + 2), Math.max(2, y1 - y0), 'rgba(111, 240, 255, .10)');
      }
    }
    /* ground */
    dRect(c, 0, DGROUND, DW, DH - DGROUND, '#221642');
    dRect(c, 0, DGROUND, DW, 8, '#ff5ad8');
    dRect(c, 0, DGROUND + 8, DW, 4, '#b02a9a');
    for (var gx = 0; gx < DW; gx += 40) dRect(c, gx, DGROUND + 14, 2, DH - DGROUND - 14, '#2f1f5a');
    /* platforms */
    for (var pi = 0; pi < DUEL_PLATS.length; pi++) {
      var pl = DUEL_PLATS[pi];
      dRect(c, pl.x, pl.y, pl.w, pl.h, '#3a2a7a');
      dRect(c, pl.x, pl.y, pl.w, 4, '#8fd8ff');
      dRect(c, pl.x, pl.y + pl.h - 3, pl.w, 3, '#1f1450');
      for (var px = pl.x + 12; px < pl.x + pl.w - 6; px += 24) dRect(c, px, pl.y + 6, 3, 3, '#ffd35a');
    }
    /* own shots */
    for (var i = 0; i < duel.shots.length; i++) {
      var s = duel.shots[i];
      if (s.type === 'fire') {
        dRect(c, s.x - 8, s.y + 3, 26, 10, 'rgba(255, 140, 60, .45)');
        dRect(c, s.x, s.y, s.w, s.h, '#ff7a2f');
        dRect(c, s.x + 4, s.y + 3, 10, 8, '#ffe066');
      } else if (s.type === 'wave') {
        var wob = Math.sin(t * 20 + s.x * 0.1) * 3;
        dRect(c, s.x, s.y + wob, s.w, s.h, '#ffd35a');
        dRect(c, s.x + 6, s.y + wob + 4, s.w - 12, s.h - 8, '#fff3c4');
        dRect(c, s.x - 4, s.y + 6, 4, s.h - 6, '#ff8a3c');
      } else if (s.type === 'rock') {
        if (s.delay > 0) {
          dRect(c, s.x + 6, 120, 3, DGROUND - 120, 'rgba(255, 90, 90, .45)');
          if (Math.floor(t * 10) % 2 === 0) dRect(c, s.x - 2, DGROUND - 46, 24, 8, 'rgba(255, 90, 90, .55)');
        } else {
          dRect(c, s.x, s.y, s.w, s.h, '#8a5a3a');
          dRect(c, s.x + 3, s.y + 3, s.w - 6, 6, '#c48a5a');
          dRect(c, s.x + 8, s.y + 12, 6, 6, '#5a3a22');
        }
      }
    }
    /* opponent shots (player view) */
    if (duel.role === 'player' && duel.opp && duel.opp.shots) {
      for (var j = 0; j < duel.opp.shots.length; j++) {
        var os = duel.opp.shots[j];
        if (os.delay) continue;
        if (os.t === 'fire') {
          dRect(c, os.x - 8, os.y + 3, 26, 10, 'rgba(255, 140, 60, .45)');
          dRect(c, os.x, os.y, os.w || 20, os.h || 16, '#ff7a2f');
          dRect(c, os.x + 4, os.y + 3, 10, 8, '#ffe066');
        } else if (os.t === 'wave') {
          var wob2 = Math.sin(t * 20 + os.x * 0.1) * 3;
          dRect(c, os.x, os.y + wob2, os.w || 30, os.h || 24, '#ffd35a');
          dRect(c, os.x + 6, os.y + wob2 + 4, (os.w || 30) - 12, (os.h || 24) - 8, '#fff3c4');
        } else if (os.t === 'rock') {
          dRect(c, os.x, os.y, os.w || 26, os.h || 26, '#8a5a3a');
          dRect(c, os.x + 3, os.y + 3, (os.w || 26) - 6, 6, '#c48a5a');
        }
      }
    }
    /* opponent actor */
    var op = duel.oppDraw || duel.opp;
    if (op) {
      if (duel.role === 'boss') drawDuelPlayer(c, op.x, op.y, op.facing || 1, t, (duel.opp && duel.opp.hp <= 0));
      else drawDuelBoss(c, op.x, op.y, op.facing || -1, t, (duel.opp && duel.opp.hp <= 0), 0);
    }
    /* local actor */
    var me = duel.me;
    var blink = me.invuln > 0 && Math.floor(t * 22) % 2 === 0;
    if (!blink) {
      if (duel.role === 'boss') drawDuelBoss(c, me.x, me.y, me.facing, t, me.hp <= 0, duel.flashSkill > 0 ? 1 : 0);
      else drawDuelPlayer(c, me.x, me.y, me.facing, t, me.hp <= 0);
    }
    /* HUD */
    dRect(c, 0, 0, DW, 40, 'rgba(10, 6, 24, .72)');
    var myLabel = duel.role === 'boss' ? '👹 BOSS（你）' : '🧑 玩家（你）';
    var opLabel = duel.role === 'boss' ? '🧑 玩家' : '👹 BOSS';
    dRect(c, 16, 10, 230, 18, '#2a1830');
    var myHp = Math.max(0, Math.round(me.hp));
    dRect(c, 18, 12, Math.round(226 * myHp / 100), 14, myHp > 35 ? '#7cf0a8' : '#ff6a6a');
    dRect(c, DW - 246, 10, 230, 18, '#2a1830');
    var opHp = duel.opp && typeof duel.opp.hp === 'number' ? Math.max(0, Math.round(duel.opp.hp)) : 100;
    dRect(c, DW - 244, 12, Math.round(226 * opHp / 100), 14, duel.role === 'boss' ? '#6fc3ff' : '#ff8a9a');
    c.font = 'bold 12px "PingFang SC", "Microsoft YaHei", sans-serif';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = '#ffffff';
    c.fillText(myLabel + '  HP ' + myHp, 18, 44 + 8);
    c.textAlign = 'right';
    c.fillText(opLabel + '  HP ' + opHp, DW - 18, 52);
    if (duel.role === 'boss') {
      /* skill cooldown bar */
      var names = ['J 火球', 'K 震地波', 'L 落石雨'];
      var cds = [duel.cds.s1, duel.cds.s2, duel.cds.s3];
      var maxcd = [2.2, 4.5, 6.0];
      for (var k = 0; k < 3; k++) {
        var bx = 18 + k * 132, by = DH - 46;
        dRect(c, bx, by, 122, 34, 'rgba(10, 6, 24, .75)');
        dRect(c, bx, by, 122, 34, cds[k] > 0 ? 'rgba(255, 255, 255, .10)' : 'rgba(255, 211, 90, .22)');
        if (cds[k] > 0) dRect(c, bx, by + 30, Math.round(122 * (1 - cds[k] / maxcd[k])), 4, '#6ff0ff');
        c.textAlign = 'center';
        c.fillStyle = cds[k] > 0 ? '#bfb3a4' : '#ffe066';
        c.fillText(names[k] + (cds[k] > 0 ? ' ' + cds[k].toFixed(1) + 's' : ''), bx + 61, by + 18);
      }
    }
    if (duel.netErr) {
      c.textAlign = 'center';
      c.fillStyle = '#ff8a9a';
      c.fillText(duel.netErr, DW / 2, DH - 16);
    }
    c.textBaseline = 'alphabetic';
  }
  function drawDuelPlayer(c, x, y, facing, t, dead) {
    var bob = dead ? 0 : (Math.floor(t * 10) % 2);
    dRect(c, x, y + 8, 26, 18, '#e0392c');
    dRect(c, x + 4, y, 18, 12, '#ff5a48');
    dRect(c, x + (facing > 0 ? 15 : 5), y + 4, 6, 5, '#ffe9c9');
    dRect(c, x + (facing > 0 ? 18 : 7), y + 5, 3, 3, '#1a1208');
    dRect(c, x, y + 26, 11, 8, '#2b5fb8');
    dRect(c, x + 15, y + 26, 11, 8, '#2b5fb8');
    dRect(c, x + 1, y + 33 + bob, 10, 4, '#3a2312');
    dRect(c, x + 15, y + 33 - bob, 10, 4, '#3a2312');
  }
  function drawDuelBoss(c, x, y, facing, t, dead, casting) {
    var bob = dead ? 0 : Math.floor(Math.sin(t * 5) * 2);
    var body = casting ? '#ff8a4a' : '#8a3ad8';
    var bodyDark = casting ? '#c25a1c' : '#5a1a8a';
    dRect(c, x, y + 12 + bob, 52, 40, bodyDark);
    dRect(c, x + 4, y + 8 + bob, 44, 36, body);
    dRect(c, x - 4, y + 32 + bob, 60, 16, bodyDark);
    /* crown */
    dRect(c, x + 10, y - 4 + bob, 32, 10, '#ffd35a');
    dRect(c, x + 10, y - 10 + bob, 7, 8, '#ffd35a');
    dRect(c, x + 23, y - 12 + bob, 6, 10, '#ffe066');
    dRect(c, x + 35, y - 10 + bob, 7, 8, '#ffd35a');
    /* eyes */
    var ey = y + 18 + bob;
    dRect(c, x + 12, ey, 8, 8, '#ffffff');
    dRect(c, x + 32, ey, 8, 8, '#ffffff');
    dRect(c, x + (facing > 0 ? 16 : 12), ey + 2, 4, 4, '#1a0a2a');
    dRect(c, x + (facing > 0 ? 36 : 32), ey + 2, 4, 4, '#1a0a2a');
    /* feet */
    dRect(c, x + 2, y + 52 + bob, 18, 8, '#3a0a5a');
    dRect(c, x + 32, y + 52 + bob, 18, 8, '#3a0a5a');
    if (casting) dRect(c, x - 6, y + 2 + bob, 64, 4, '#ffe066');
  }
  function duelTick(dt) {
    if (!duel) return;
    if (!duel.started) return;
    duelUpdate(dt);
    duelDraw();
  }
  function duelKeyDown(e) {
    if (state !== 'duel') return;
    ensureAudio();
    e.stopImmediatePropagation();
    var k = e.key;
    if (k === 'Escape' || k === 'p' || k === 'P') { e.preventDefault(); duelBackAction(); return; }
    if (!duel || !duel.started || duel.over) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { duelKeys.left = true; e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { duelKeys.right = true; e.preventDefault(); }
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); duelJump(); }
    else if (k === 'j' || k === 'J' || k === '1') { e.preventDefault(); duelBossSkill(1); }
    else if (k === 'k' || k === 'K' || k === '2') { e.preventDefault(); duelBossSkill(2); }
    else if (k === 'l' || k === 'L' || k === '3') { e.preventDefault(); duelBossSkill(3); }
  }
  window.addEventListener('keydown', duelKeyDown, true);
  window.addEventListener('keyup', function (e) {
    if (state !== 'duel' || !duel) return;
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') duelKeys.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') duelKeys.right = false;
  }, true);
  if (duelBackEl) duelBackEl.addEventListener('click', function () { ensureAudio(); duelBackAction(); });
  if (duelCreateEl) duelCreateEl.addEventListener('click', function () { ensureAudio(); duelCreateRoom(); });
  if (duelJoinEl) duelJoinEl.addEventListener('click', function () { ensureAudio(); duelJoinRoom(); });
  if (duelAgainEl) duelAgainEl.addEventListener('click', function () { ensureAudio(); showDuelLobby(); });
  if (duelExitEl) duelExitEl.addEventListener('click', function () { ensureAudio(); closeDuel(); });

  /* ================================================================
     Online Lobby: 联机大厅 —— 和好友一起玩马里奥（竞速赛 / 合作闯关）
     Rooms live on flask-Mario (port 5001), two players per room.
     Each client runs the same seeded level and syncs its hero state.
     ================================================================ */
  var lobbyLayerEl = document.getElementById('lobbyLayer');
  var lobbyHomeEl = document.getElementById('lobbyHome');
  var lobbyRoomViewEl = document.getElementById('lobbyRoomView');
  var lobbyRoomsEl = document.getElementById('lobbyRooms');
  var lobbyLevelEl = document.getElementById('lobbyLevel');
  var lobbyModeEl = document.getElementById('lobbyMode');
  var lobbyCreateEl = document.getElementById('lobbyCreate');
  var lobbyJoinEl = document.getElementById('lobbyJoin');
  var lobbyCodeInputEl = document.getElementById('lobbyCodeInput');
  var lobbyRefreshEl = document.getElementById('lobbyRefresh');
  var lobbyBackEl = document.getElementById('lobbyBack');
  var lobbyLeaveEl = document.getElementById('lobbyLeave');
  var lobbyStartEl = document.getElementById('lobbyStart');
  var lobbyRoomCodeEl = document.getElementById('lobbyRoomCode');
  var lobbyRoomSubEl = document.getElementById('lobbyRoomSub');
  var lobbyHostNameEl = document.getElementById('lobbyHostName');
  var lobbyGuestNameEl = document.getElementById('lobbyGuestName');
  var lobbyStatusEl = document.getElementById('lobbyStatus');
  var lobbyWaitEl = document.getElementById('lobbyWait');
  var lobbyRoomTagEl = document.getElementById('lobbyRoomTag');
  var lobbyTitleEl = document.getElementById('lobbyTitle');
  var lobbyTipsEl = document.getElementById('lobbyTips');
  var onlineBarEl = document.getElementById('onlineBar');
  var killOnlineBtn = document.getElementById('killOnlineBtn');
  var lobbyKillBtn = document.getElementById('lobbyKillBtn');
  var lobbyClosedTipEl = document.getElementById('lobbyClosedTip');

  var lobbyApiBase = (location.protocol === 'http:' || location.protocol === 'https:')
    ? (apiSameOrigin() ? '' : (location.protocol + '//' + location.hostname + ':5001'))
    : 'http://127.0.0.1:5001';
  var ONLINE_PAL = { R: '#2f7fd8', T: '#63b6ff', r: '#1d529a', S: '#ffd39b', s: '#e2a76f', H: '#5d3415', B: '#3b3fa8', L: '#6a6fe0', b: '#232878', Y: '#ffd35a', W: '#fff7ea', D: '#241a12', O: '#6b3d18', o: '#452509' };

  /* 只有本机（127.0.0.1 / localhost / 直接打开文件）才显示「关闭联机」按钮，后端也会二次校验来源 */
  var IS_LOCAL_MACHINE = (location.protocol === 'file:') || /^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(location.hostname || '');
  var onlineClosed = false;
  var onlineKillBusy = false;

  var online = null;
  var lobbyListTimer = null;
  var lobbyListBusy = false;
  var lobbyBusy = false;
  var lobbyFrom = null;

  function applyOnlineClosedUi(closed) {
    onlineClosed = !!closed;
    if (killOnlineBtn) {
      killOnlineBtn.textContent = onlineClosed ? '✅ 开启联机' : '⛔ 关闭联机';
      killOnlineBtn.classList.toggle('closed', onlineClosed);
      killOnlineBtn.style.display = IS_LOCAL_MACHINE ? '' : 'none';
    }
    if (lobbyKillBtn) {
      lobbyKillBtn.textContent = onlineClosed ? '✅ 开启联机' : '⛔ 关闭联机';
      lobbyKillBtn.classList.toggle('closed', onlineClosed);
      lobbyKillBtn.style.display = IS_LOCAL_MACHINE ? '' : 'none';
    }
    if (lobbyClosedTipEl) lobbyClosedTipEl.style.display = onlineClosed ? '' : 'none';
    if (lobbyCreateEl) lobbyCreateEl.disabled = onlineClosed;
    if (lobbyJoinEl) lobbyJoinEl.disabled = onlineClosed;
  }
  function refreshOnlineClosedState() {
    lobbyApi('/lobby/list', null, 'GET').then(function (d) {
      applyOnlineClosedUi(!!(d && d.closed));
    }).catch(function () {});
  }
  function toggleOnlineShutdown() {
    if (onlineKillBusy) return;
    onlineKillBusy = true;
    var enable = onlineClosed;
    lobbyApi('/online/shutdown', { enable: enable }).then(function (d) {
      onlineKillBusy = false;
      applyOnlineClosedUi(!!(d && d.closed));
      showToast(onlineClosed ? '⛔ 已关闭联机：所有房间已解散，其他人的联机游戏已停止' : '✅ 已开启联机，大家可以继续联机了');
      if (state === 'lobby') refreshLobbyList();
    }).catch(function (e) {
      onlineKillBusy = false;
      showToast('操作失败：' + e.message);
    });
  }
  /* 其他玩家（非本机）每隔 1.2s 检查一次开关：一旦本机关闭联机，正在玩的单人模式也会立刻被停掉 */
  var remoteClosed = false;
  var killWatchTimer = null;
  function pingKillSwitch() {
    if (IS_LOCAL_MACHINE) return;
    lobbyApi('/server/ping', null, 'GET').then(function (d) {
      var c = !!(d && d.closed);
      if (c === remoteClosed) return;
      remoteClosed = c;
      if (c) remoteStopLocalGame();
    }).catch(function () {});
  }
  function startKillWatch() {
    if (IS_LOCAL_MACHINE || killWatchTimer) return;
    pingKillSwitch();
    killWatchTimer = setInterval(pingKillSwitch, 1200);
  }
  function remoteStopLocalGame() {
    if (IS_LOCAL_MACHINE) return;
    if (online && (online.playing || online.started || online.finished || online.dead)) return;
    if (duel && duel.started) return;
    if (state === 'lobby' || state === 'duel' || state === 'online' || state === 'remoteOff') return;
    if (state === 'minigame') {
      miniGameId = null;
      try {
        miniHideOver();
        if (miniLayerEl) miniLayerEl.style.display = 'none';
      } catch (e) {}
    } else if (state === 'playing' || state === 'story' || state === 'paused' || state === 'clear' || state === 'win' || state === 'gameover' || state === 'ad' || state === 'guide') {
      /* 正在闯关/剧情/结算/暂停等 -> 停掉 */
    } else {
      return;
    }
    hideOverlay();
    stopBgm();
    keys.left = false; keys.right = false; keys.jump = false;
    keys2.left = false; keys2.right = false; keys2.jump = false;
    state = 'remoteOff';
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">GAME STOPPED · 游戏已停止</p>' +
        '<h1>⛔ 游戏已停止</h1>' +
        '<p class="sub">本机已按下「关闭联机」按钮，其他玩家的游戏（含单人模式）已停止，等本机重新开启后再玩</p>' +
        '<div class="btn-row"><button class="big-btn" type="button" data-action="title">返回标题 <em>Title</em></button></div>' +
      '</div>'
    );
    sfx('over');
  }
  function showRemoteClosedPanel() {
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">GAME STOPPED · 游戏已停止</p>' +
        '<h1>⛔ 游戏已停止</h1>' +
        '<p class="sub">本机已按下「关闭联机」按钮，暂时不能开始游戏，等本机重新开启后再玩</p>' +
        '<div class="btn-row"><button class="big-btn" type="button" data-action="title">返回标题 <em>Title</em></button></div>' +
      '</div>'
    );
    sfx('over');
  }

  function onlineOn() { return !!online; }
  function onlineEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function lobbyApi(path, body, method) {
    var opt = { method: method || 'POST', cache: 'no-store' };
    if (opt.method === 'GET') {
      opt.headers = { 'Accept': 'application/json' };
    } else {
      opt.headers = { 'Content-Type': 'application/json' };
      opt.body = JSON.stringify(body || {});
    }
    return fetch(lobbyApiBase + path, opt).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.error) || ('HTTP ' + res.status));
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }
  function lobbyMyName() { return String(currentUser || '玩家').slice(0, 14); }
  function lobbyModeName(m) { return m === 'coop' ? '🤝 合作闯关' : '🏁 竞速赛'; }
  function lobbySetStatus(msg) { if (lobbyStatusEl) lobbyStatusEl.textContent = msg || ''; }

  function fillLobbyLevelSelect() {
    if (!lobbyLevelEl) return;
    var curVal = lobbyLevelEl.value;
    var html = '';
    for (var i = 0; i < LEVELS.length; i++) {
      if (levelFamily(i) !== 'normal') continue;
      var lv = LEVELS[i];
      if (levelLocked(lv)) continue;
      html += '<option value="' + i + '">' + lv.code + ' ' + lv.name + '</option>';
    }
    lobbyLevelEl.innerHTML = html;
    var has = function (v) {
      return Array.prototype.some.call(lobbyLevelEl.options, function (o) { return o.value === v; });
    };
    if (curVal && has(curVal)) lobbyLevelEl.value = curVal;
    else if (has(String(currentLevel))) lobbyLevelEl.value = String(currentLevel);
  }

  function stopLobbyListPoll() {
    if (lobbyListTimer) { clearInterval(lobbyListTimer); lobbyListTimer = null; }
  }
  function stopLobbyRoomPoll() {
    if (online && online.pollTimer) { clearInterval(online.pollTimer); online.pollTimer = null; }
  }
  function stopOnlineSync() {
    if (online && online.syncTimer) { clearInterval(online.syncTimer); online.syncTimer = null; }
  }

  function openOnlineLobby() {
    if (state === 'lobby') return;
    lobbyFrom = state;
    keys.left = false; keys.right = false; keys.jump = false;
    state = 'lobby';
    hideOverlay();
    if (lobbyLayerEl) lobbyLayerEl.style.display = 'flex';
    showLobbyHome();
    sfx('mode');
  }
  function closeLobbyToTitle() {
    stopLobbyListPoll();
    onlineLeave();
    if (lobbyLayerEl) lobbyLayerEl.style.display = 'none';
    lobbyFrom = null;
    goTitle();
  }
  function lobbyEscBack() {
    if (online && !online.playing) { showLobbyHome(); return; }
    closeLobbyToTitle();
  }

  function showLobbyHome() {
    stopLobbyListPoll();
    if (online) onlineLeave();
    if (lobbyLayerEl) lobbyLayerEl.style.display = 'flex';
    if (lobbyHomeEl) lobbyHomeEl.style.display = '';
    if (lobbyRoomViewEl) lobbyRoomViewEl.style.display = 'none';
    if (lobbyRoomTagEl) lobbyRoomTagEl.textContent = '';
    if (lobbyTitleEl) lobbyTitleEl.textContent = '联机大厅 · Online Lobby';
    if (lobbyTipsEl) lobbyTipsEl.textContent = '创建或加入房间，和好友一起联机闯关 · Esc 返回';
    if (lobbyStatusEl) lobbyStatusEl.textContent = '';
    if (lobbyCodeInputEl) lobbyCodeInputEl.value = '';
    fillLobbyLevelSelect();
    refreshLobbyList();
    setTimeout(function () {
      if (state === 'lobby' && !online && lobbyHomeEl && lobbyHomeEl.style.display !== 'none') refreshLobbyList();
    }, 450);
    if (!lobbyListTimer) lobbyListTimer = setInterval(function () {
      if (state === 'lobby' && !online && lobbyHomeEl && lobbyHomeEl.style.display !== 'none') refreshLobbyList();
    }, 2500);
  }

  function refreshLobbyList() {
    if (lobbyListBusy || !lobbyRoomsEl) return;
    lobbyListBusy = true;
    lobbyApi('/lobby/list', null, 'GET').then(function (d) {
      lobbyListBusy = false;
      if (state !== 'lobby' || online) return;
      applyOnlineClosedUi(!!(d && d.closed));
      var rooms = (d && d.rooms) || [];
      if (onlineClosed) {
        lobbyRoomsEl.innerHTML = '<p class="lobby-empty">⛔ 联机已被本机关闭<br>所有房间已解散，本机点右上角「✅ 开启联机」可重新开放</p>';
        return;
      }
      if (!rooms.length) {
        lobbyRoomsEl.innerHTML = '<p class="lobby-empty">还没有房间，点右侧「创建房间」开一个，好友就能在列表里看到并加入！</p>';
        return;
      }
      lobbyRoomsEl.innerHTML = rooms.map(function (r) {
        var full = r.players >= 2 || r.started;
        var btnTxt = r.started ? '游戏中' : (full ? '已满' : '加入');
        return '<div class="lobby-room-row">' +
          '<div class="lobby-room-info"><b>房间 ' + r.code + '</b>' +
          '<span>' + onlineEsc(r.host) + ' · ' + onlineEsc(r.level_code + ' ' + r.level_name) + ' · ' + lobbyModeName(r.mode) + ' · ' + r.players + '/2</span></div>' +
          '<button class="ghost-btn" type="button" data-lobby-join="' + r.code + '"' + (full ? ' disabled' : '') + '>' + btnTxt + '</button>' +
          '</div>';
      }).join('');
    }).catch(function () {
      lobbyListBusy = false;
      if (state !== 'lobby' || online) return;
      lobbyRoomsEl.innerHTML = '<p class="lobby-empty">连接不上联机服务器<br>请确认 flask-Mario 正在 5001 端口运行（两端要在同一 WiFi）</p>';
    });
  }

  function lobbyCreateRoom() {
    if (lobbyBusy) return;
    lobbyBusy = true;
    var idx = parseInt(lobbyLevelEl && lobbyLevelEl.value, 10);
    if (!(idx >= 0 && idx < LEVELS.length)) idx = 0;
    var lv = LEVELS[idx];
    var mode = (lobbyModeEl && lobbyModeEl.value === 'coop') ? 'coop' : 'race';
    lobbyApi('/lobby/create', { name: lobbyMyName(), level: idx, level_code: lv.code, level_name: lv.name, mode: mode }).then(function (d) {
      lobbyBusy = false;
      enterOnlineRoom(d);
      sfx('start');
    }).catch(function (e) {
      lobbyBusy = false;
      showToast('创建房间失败：' + e.message + '（请确认 flask-Mario 运行在 5001 端口）');
    });
  }
  function lobbyJoinByCode(code) {
    if (lobbyBusy) return;
    code = String(code || '').trim();
    if (!/^\d{4}$/.test(code)) { showToast('请输入 4 位数字房间号'); return; }
    lobbyBusy = true;
    lobbyApi('/lobby/join', { code: code, name: lobbyMyName() }).then(function (d) {
      lobbyBusy = false;
      enterOnlineRoom(d);
      sfx('start');
    }).catch(function (e) {
      lobbyBusy = false;
      showToast('加入失败：' + e.message);
      refreshLobbyList();
    });
  }

  function enterOnlineRoom(info) {
    stopLobbyListPoll();
    var room = info.room || {};
    if (!online || online.code !== info.code || online.role !== info.role) {
      cleanupOnline();
      online = {
        code: info.code, role: info.role, name: lobbyMyName(),
        oppName: room.guest || room.host || '',
        mode: room.mode || 'race',
        levelIdx: room.level | 0, levelCode: room.level_code || '', levelName: room.level_name || '',
        hostName: room.host || '', guestName: room.guest || '',
        started: false, playing: false,
        opp: null, oppDraw: null, oppFinished: false, oppDead: false, oppLeft: false,
        finished: false, finishTime: 0, dead: false,
        resultShown: false, waitShown: false, deadShown: false,
        netLostShown: false, lastBar: '',
        syncTimer: null, pollTimer: null, syncBusy: false, prevMode: null
      };
    } else {
      stopLobbyRoomPoll();
      stopOnlineSync();
      online.started = false; online.playing = false;
    }
    if (lobbyLayerEl) lobbyLayerEl.style.display = 'flex';
    if (lobbyHomeEl) lobbyHomeEl.style.display = 'none';
    if (lobbyRoomViewEl) lobbyRoomViewEl.style.display = '';
    renderLobbyRoomView(room);
    startLobbyRoomPoll();
  }

  function renderLobbyRoomView(room) {
    if (!online) return;
    if (room) {
      online.hostName = room.host || online.hostName;
      online.guestName = room.guest || '';
      online.mode = room.mode || online.mode;
      if (room.level != null) online.levelIdx = room.level | 0;
      online.levelCode = room.level_code || online.levelCode;
      online.levelName = room.level_name || online.levelName;
      online.oppName = online.role === 'host' ? (room.guest || '') : (room.host || '');
    }
    if (lobbyTitleEl) lobbyTitleEl.textContent = '联机房间 · ' + lobbyModeName(online.mode);
    if (lobbyRoomTagEl) lobbyRoomTagEl.textContent = '房间号 ' + online.code;
    if (lobbyRoomCodeEl) lobbyRoomCodeEl.textContent = online.code;
    if (lobbyRoomSubEl) lobbyRoomSubEl.textContent = '关卡 ' + online.levelCode + ' ' + online.levelName + ' · ' + lobbyModeName(online.mode) + ' · ' + (online.role === 'host' ? '你是房主' : '你是挑战者');
    if (lobbyHostNameEl) lobbyHostNameEl.textContent = online.hostName || '房主';
    var hasGuest = !!online.guestName;
    if (lobbyGuestNameEl) lobbyGuestNameEl.textContent = hasGuest ? online.guestName : '等待加入…';
    if (lobbyStartEl) {
      lobbyStartEl.style.display = (online.role === 'host') ? '' : 'none';
      lobbyStartEl.disabled = !hasGuest;
    }
    if (lobbyWaitEl) lobbyWaitEl.style.display = (online.role === 'guest') ? '' : 'none';
    if (lobbyTipsEl) lobbyTipsEl.textContent = online.role === 'host'
      ? '把房间号告诉好友，等对方加入后点「开始游戏」'
      : '等待房主开始游戏… · 按 Esc 可离开房间';
    lobbySetStatus('');
  }

  function startLobbyRoomPoll() {
    stopLobbyRoomPoll();
    if (!online) return;
    var tick = function () {
      if (!online || online.playing || online.syncBusy) return;
      online.syncBusy = true;
      lobbyApi('/lobby/sync', { code: online.code, role: online.role, state: { lobby: 1, name: online.name } }).then(function (d) {
        if (!online) return;
        online.syncBusy = false;
        if (d.room) renderLobbyRoomView(d.room);
        if (d.started && !online.playing) startOnlineGame(d.room);
      }).catch(function (e) {
        if (!online) return;
        online.syncBusy = false;
        if (e.status === 404 || e.status === 503) {
          showToast(e.message || '房间已关闭或已过期');
          showLobbyHome();
        } else {
          lobbySetStatus('连接中断：' + e.message + '（请确认 flask-Mario 运行在 5001 端口）');
        }
      });
    };
    online.pollTimer = setInterval(tick, 600);
    tick();
  }

  function lobbyStartOnlineGame() {
    if (!online || online.role !== 'host' || lobbyBusy) return;
    if (!online.guestName) { showToast('还没有玩家加入房间'); return; }
    lobbyBusy = true;
    lobbyApi('/lobby/start', { code: online.code, role: online.role }).then(function (d) {
      lobbyBusy = false;
      if (!online) return;
      startOnlineGame(d.room);
    }).catch(function (e) {
      lobbyBusy = false;
      lobbySetStatus('开始失败：' + e.message);
    });
  }

  function startOnlineGame(room) {
    if (!online || online.playing) return;
    stopLobbyRoomPoll();
    if (room) {
      online.mode = room.mode || online.mode;
      if (room.level != null) online.levelIdx = room.level | 0;
      online.levelCode = room.level_code || online.levelCode;
      online.levelName = room.level_name || online.levelName;
      online.hostName = room.host || online.hostName;
      online.guestName = room.guest || online.guestName;
      online.oppName = online.role === 'host' ? (room.guest || '') : (room.host || '');
    }
    if (!(online.levelIdx >= 0 && online.levelIdx < LEVELS.length)) online.levelIdx = 0;
    online.started = true;
    online.playing = true;
    online.finished = false; online.finishTime = 0; online.dead = false;
    online.opp = null; online.oppDraw = null;
    online.oppFinished = false; online.oppDead = false; online.oppLeft = false;
    online.resultShown = false; online.waitShown = false; online.deadShown = false;
    online.netLostShown = false; online.lastBar = '';
    online.syncBusy = false;
    if (lobbyLayerEl) lobbyLayerEl.style.display = 'none';
    hideOverlay();
    online.prevMode = gameMode;
    gameMode = 'normal';
    lives = initialLives();
    lives2 = initialLives();
    score = 0; score2 = 0; coins = 0;
    currentLevel = online.levelIdx;
    loadLevel(currentLevel);
    applyNoviceLives();
    state = 'playing';
    lastT = performance.now();
    updateHUD();
    ensureAudio();
    startBgm(LEVELS[currentLevel].theme);
    updateOnlineBar();
    showToast('联机开始！' + lobbyModeName(online.mode) + ' · 对手：' + (online.oppName || '好友'));
    stopOnlineSync();
    online.syncTimer = setInterval(onlineSyncTick, 110);
    onlineSyncTick();
  }

  function onlineSyncTick() {
    if (!online || online.syncBusy || !online.started) return;
    online.syncBusy = true;
    var st = {
      name: online.name,
      x: Math.round(p.x), y: Math.round(p.y), facing: p.facing,
      moving: (p.onGround && Math.abs(p.vx) > 20) ? 1 : 0,
      air: p.onGround ? 0 : 1,
      walkPhase: Math.floor(p.walkT * 11) % 2,
      score: score, coins: coins, lives: lives,
      finished: online.finished ? 1 : 0,
      finishTime: online.finished ? Math.round(online.finishTime * 10) / 10 : 0,
      dead: online.dead ? 1 : 0
    };
    var code = online.code, role = online.role;
    lobbyApi('/lobby/sync', { code: code, role: role, state: st }).then(function (d) {
      if (!online || online.code !== code) return;
      online.syncBusy = false;
      var room = d.room;
      if (room) {
        if (!room.started) {
          /* room reset (host restarted / guest left) -> back to the waiting room */
          var wasInGame = online.playing || online.finished || online.dead;
          if (online.role === 'guest') showToast('房主开了新一局，回到房间等待开始');
          else if (wasInGame) showToast('对方离开了房间，回到房间等待新玩家加入');
          stopOnlineSync();
          hideOverlay();
          stopBgm();
          state = 'lobby';
          online.started = false; online.playing = false;
          online.finished = false; online.dead = false;
          online.opp = null; online.oppDraw = null;
          online.oppFinished = false; online.oppDead = false; online.oppLeft = false;
          online.resultShown = false; online.waitShown = false; online.deadShown = false;
          online.netLostShown = false; online.lastBar = '';
          if (onlineBarEl) onlineBarEl.style.display = 'none';
          if (lobbyLayerEl) lobbyLayerEl.style.display = 'flex';
          if (lobbyHomeEl) lobbyHomeEl.style.display = 'none';
          if (lobbyRoomViewEl) lobbyRoomViewEl.style.display = '';
          renderLobbyRoomView(room);
          startLobbyRoomPoll();
          return;
        }
        if (online.role === 'host') {
          if (!room.guest) {
            if (!online.oppLeft) {
              online.oppLeft = true;
              online.opp = null; online.oppDraw = null;
              showToast('对方离开了房间');
            }
          } else {
            online.oppName = room.guest;
          }
        } else {
          online.oppName = room.host || online.oppName;
        }
      }
      var o = online.role === 'host' ? d.guest : d.host;
      if (o && typeof o.x === 'number') {
        online.opp = o;
        if (!online.oppDraw) online.oppDraw = { x: o.x, y: o.y };
        if (o.finished && !online.oppFinished) {
          online.oppFinished = true;
          if (online.playing && !online.finished) {
            showToast('🎉 ' + (online.oppName || '对方') + ' 已通关！用时 ' + o.finishTime + 's，加油追上！');
            sfx('coin');
          }
        }
        if (o.dead && !online.oppDead) {
          online.oppDead = true;
          showToast((online.oppName || '对方') + ' 倒下了…');
        }
        if (!o.dead) online.oppDead = false;
        onlineCheckFinish();
      } else if (online.oppLeft) {
        onlineCheckFinish();
      }
      onlineRefreshWaitPanel();
      updateOnlineBar();
    }).catch(function (e) {
      if (!online || online.code !== code) return;
      online.syncBusy = false;
      if (e.status === 404 || e.status === 503) {
        stopOnlineSync();
        onlineConnectionLost(e.message);
      } else {
        updateOnlineBar('连接波动，重试中…');
      }
    });
  }

  function updateOnlineBar(extra) {
    if (!onlineBarEl) return;
    var visible = online && (online.playing || online.finished || online.dead) && (state === 'playing' || state === 'online' || state === 'paused');
    if (!visible) { onlineBarEl.style.display = 'none'; return; }
    var o = online.opp;
    var oppStat = online.oppLeft ? '已离开' : (o ? (o.finished ? ('已通关 ' + o.finishTime + 's') : (o.dead ? '倒下了' : ('闯关中 ' + (o.score | 0) + ' 分'))) : '连接中…');
    var extraTxt = (typeof extra === 'string') ? extra : (online.finished ? ('你已通关 ' + online.finishTime.toFixed(1) + 's') : (online.dead ? '你倒下了' : ''));
    var parts = ['🌐 房间 ' + online.code, lobbyModeName(online.mode)];
    if (online.oppName) parts.push('对手 ' + online.oppName + ' · ' + oppStat);
    if (extraTxt) parts.push(extraTxt);
    var txt = parts.join(' · ');
    if (txt === online.lastBar && onlineBarEl.style.display !== 'none') return;
    online.lastBar = txt;
    onlineBarEl.textContent = txt;
    onlineBarEl.style.display = '';
  }

  function onlineCheckFinish() {
    if (!online || !online.finished || online.resultShown) return;
    if ((online.opp && online.opp.finished) || online.oppLeft) {
      online.resultShown = true;
      onlineShowResult();
    }
  }

  function onlineLocalClear() {
    if (!online || !online.playing) return;
    online.finished = true;
    online.finishTime = levelTime;
    online.playing = false;
    state = 'online';
    keys.left = false; keys.right = false; keys.jump = false;
    stopBgm();
    sfx('clear');
    if (online.opp && online.opp.finished) {
      online.resultShown = true;
      onlineShowResult();
    } else {
      online.waitShown = true;
      onlineShowWaitPanel();
    }
    onlineSyncTick();
  }
  function onlineWaitOppText() {
    if (!online) return '';
    if (online.oppLeft) return '对方已离开房间';
    if (online.opp && online.opp.finished) return online.oppName + ' 已通关（' + online.opp.finishTime + 's）';
    return '等待 ' + (online.oppName || '对手') + ' 通关…';
  }
  function onlineShowWaitPanel() {
    if (!online) return;
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">STAGE CLEAR · 已通关</p>' +
        '<h1>完成！</h1>' +
        '<p class="sub">用时 ' + online.finishTime.toFixed(1) + 's · 分数 ' + score + ' · 金币 ' + coins + '</p>' +
        '<p class="star-line" id="onlineWaitTxt">' + onlineEsc(onlineWaitOppText()) + '</p>' +
        '<div class="btn-row">' +
          '<button class="big-btn" type="button" data-action="online-leave">返回联机大厅 <em>Lobby</em></button>' +
        '</div>' +
      '</div>'
    );
  }
  function onlineRefreshWaitPanel() {
    if (!online || !online.waitShown || online.resultShown) return;
    var el = document.getElementById('onlineWaitTxt');
    if (el) el.textContent = onlineWaitOppText();
  }

  function onlineLocalDead() {
    if (!online || !online.playing) return;
    online.dead = true;
    online.playing = false;
    state = 'online';
    keys.left = false; keys.right = false; keys.jump = false;
    stopBgm();
    sfx('over');
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">GAME OVER</p>' +
        '<h1>你倒下了…</h1>' +
        '<p class="sub">生命耗尽 · 可以重新挑战这一关，或者返回联机大厅</p>' +
        '<div class="btn-row">' +
          '<button class="big-btn" type="button" data-action="online-retry">重新挑战 <em>Retry</em></button>' +
          '<button class="ghost-btn" type="button" data-action="online-leave">返回联机大厅 <em>Lobby</em></button>' +
        '</div>' +
      '</div>'
    );
    onlineSyncTick();
  }
  function onlineRetry() {
    if (!online || online.playing || online.finished) return;
    online.dead = false;
    online.playing = true;
    online.lastBar = '';
    hideOverlay();
    lives = initialLives();
    loadLevel(currentLevel);
    applyNoviceLives();
    state = 'playing';
    lastT = performance.now();
    updateHUD();
    ensureAudio();
    startBgm(LEVELS[currentLevel].theme);
    updateOnlineBar();
    onlineSyncTick();
  }

  function onlineShowResult() {
    if (!online) return;
    var opp = online.opp;
    var myTime = online.finishTime;
    var oppDone = !!(opp && opp.finished && !online.oppLeft);
    var oppTime = oppDone ? opp.finishTime : 0;
    var oppScore = (opp && !online.oppLeft) ? (opp.score | 0) : 0;
    var title = '', sub = '';
    if (online.oppLeft) {
      title = '对方已离开';
      sub = '对手退出了房间，这一局提前结束';
    } else if (online.mode === 'coop') {
      title = '🤝 合作通关！';
      sub = '两个人都通关啦！';
    } else if (myTime < oppTime) {
      title = '🏆 你赢了！';
      sub = '竞速赛 · 你比 ' + (online.oppName || '对手') + ' 更快通关';
    } else if (myTime > oppTime) {
      title = '💨 你慢了一步';
      sub = '竞速赛 · ' + (online.oppName || '对手') + ' 先到达终点';
    } else {
      title = '🤝 平局！';
      sub = '竞速赛 · 同时通关';
    }
    var rows = '<div class="result-row">' +
      '<div><b>' + myTime.toFixed(1) + 's</b>你的用时</div>' +
      '<div><b>' + (oppDone ? oppTime.toFixed(1) + 's' : '—') + '</b>对方用时</div>' +
      '<div><b>' + score + ' : ' + oppScore + '</b>分数对比</div>' +
      '</div>';
    var btns;
    if (online.role === 'host') {
      btns = '<button class="big-btn" type="button" data-action="online-rematch">再来一局 <em>Rematch</em></button>' +
        '<button class="ghost-btn" type="button" data-action="online-leave">返回联机大厅 <em>Lobby</em></button>';
    } else {
      btns = '<button class="big-btn" type="button" data-action="online-leave">返回联机大厅 <em>Lobby</em></button>' +
        '<p class="lobby-tip" style="width:100%;text-align:center">也可以等房主点「再来一局」，房间会自动回到等待页</p>';
    }
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">ONLINE RESULT · 联机结算</p>' +
        '<h1>' + title + '</h1>' +
        '<p class="sub">' + onlineEsc(sub) + ' · 关卡 ' + onlineEsc(online.levelCode + ' ' + online.levelName) + '</p>' +
        rows +
        '<div class="btn-row">' + btns + '</div>' +
      '</div>'
    );
    sfx(online.mode === 'race' && oppDone && myTime > oppTime ? 'over' : 'win');
  }

  function onlineRematch() {
    if (!online || online.role !== 'host' || lobbyBusy) return;
    lobbyBusy = true;
    var code = online.code;
    lobbyApi('/lobby/restart', { code: code, role: 'host' }).then(function (d) {
      lobbyBusy = false;
      if (!online || online.code !== code) return;
      onlineBackToRoom(d.room);
    }).catch(function (e) {
      lobbyBusy = false;
      showToast('无法再来一局：' + e.message);
    });
  }
  function onlineBackToRoom(room) {
    if (!online) return;
    stopOnlineSync();
    online.started = false; online.playing = false;
    online.finished = false; online.finishTime = 0; online.dead = false;
    online.opp = null; online.oppDraw = null;
    online.oppFinished = false; online.oppDead = false; online.oppLeft = false;
    online.resultShown = false; online.waitShown = false; online.deadShown = false;
    online.netLostShown = false; online.lastBar = '';
    online.syncBusy = false;
    if (onlineBarEl) onlineBarEl.style.display = 'none';
    hideOverlay();
    stopBgm();
    state = 'lobby';
    if (lobbyLayerEl) lobbyLayerEl.style.display = 'flex';
    if (lobbyHomeEl) lobbyHomeEl.style.display = 'none';
    if (lobbyRoomViewEl) lobbyRoomViewEl.style.display = '';
    renderLobbyRoomView(room);
    startLobbyRoomPoll();
  }

  function onlineExitToLobby() {
    hideOverlay();
    stopBgm();
    state = 'lobby';
    showLobbyHome();
  }

  function onlineConnectionLost(msg) {
    if (!online || online.netLostShown) return;
    online.netLostShown = true;
    online.playing = false;
    hideOverlay();
    stopBgm();
    state = 'online';
    var isClosed = !!(msg && msg.indexOf('联机') >= 0);
    showOverlay(
      '<div class="panel">' +
        '<p class="eyebrow">CONNECTION LOST</p>' +
        '<h1>' + (isClosed ? '⛔ 联机已关闭' : '联机已断开') + '</h1>' +
        '<p class="sub">' + onlineEsc(msg || '房间已关闭或已过期（房主离开 / 等待过久）') + '</p>' +
        '<div class="btn-row">' +
          '<button class="big-btn" type="button" data-action="online-leave">返回联机大厅 <em>Lobby</em></button>' +
        '</div>' +
      '</div>'
    );
    updateOnlineBar();
    refreshOnlineClosedState();
  }

  function onlineLeave() {
    if (!online) return;
    var code = online.code, role = online.role;
    stopOnlineSync();
    stopLobbyRoomPoll();
    if (onlineBarEl) onlineBarEl.style.display = 'none';
    try {
      fetch(lobbyApiBase + '/lobby/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code, role: role })
      });
    } catch (e) {}
    cleanupOnline();
  }
  function cleanupOnline() {
    if (online) {
      stopOnlineSync();
      stopLobbyRoomPoll();
      if (online.prevMode != null) gameMode = online.prevMode;
    }
    online = null;
    if (onlineBarEl) onlineBarEl.style.display = 'none';
  }

  /* Opponent hero drawn in our world while playing online */
  function drawOnlineGuest(t) {
    if (!online || !online.opp) return;
    if (state !== 'playing' && state !== 'online') return;
    if (!(online.playing || online.finished || online.dead)) return;
    var o = online.opp;
    if (typeof o.x !== 'number' || !isFinite(o.x) || typeof o.y !== 'number' || !isFinite(o.y)) return;
    if (!online.oppDraw) online.oppDraw = { x: o.x, y: o.y };
    var d = online.oppDraw;
    var dx = o.x - d.x, dy = o.y - d.y;
    if (Math.abs(dx) > 260 || Math.abs(dy) > 260) { d.x = o.x; d.y = o.y; }
    else { d.x += dx * 0.32; d.y += dy * 0.32; }
    if (d.x < camX - 90 || d.x > camX + W + 90) return;
    var cx = d.x + 13;
    var bottomY = d.y + 35;
    var map = o.air ? HERO_JUMP : (o.moving ? ((o.walkPhase % 2) ? HERO_WALK2 : HERO_WALK1) : HERO_IDLE);
    ctx.save();
    ctx.globalAlpha = o.dead ? 0.36 : 0.92;
    drawPixelSprite(map, ONLINE_PAL, cx, bottomY, 1.55, o.facing < 0);
    ctx.restore();
    var nm = online.oppName || '好友';
    ctx.save();
    ctx.font = 'bold 11px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var tw = Math.min(110, ctx.measureText(nm).width + 14);
    ctx.fillStyle = 'rgba(14, 10, 28, .8)';
    ctx.fillRect(Math.round(cx - tw / 2), Math.round(d.y - 23), Math.round(tw), 15);
    ctx.fillStyle = '#8fe8ff';
    ctx.fillText(nm, Math.round(cx), Math.round(d.y - 15) + 0.5);
    ctx.restore();
  }

  if (lobbyCreateEl) lobbyCreateEl.addEventListener('click', function () { ensureAudio(); lobbyCreateRoom(); });
  if (lobbyJoinEl) lobbyJoinEl.addEventListener('click', function () { ensureAudio(); lobbyJoinByCode(lobbyCodeInputEl ? lobbyCodeInputEl.value : ''); });
  if (lobbyCodeInputEl) lobbyCodeInputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); lobbyJoinByCode(lobbyCodeInputEl.value); }
  });
  if (lobbyRefreshEl) lobbyRefreshEl.addEventListener('click', function () { ensureAudio(); refreshLobbyList(); });
  if (lobbyBackEl) lobbyBackEl.addEventListener('click', function () { ensureAudio(); lobbyEscBack(); });
  if (lobbyLeaveEl) lobbyLeaveEl.addEventListener('click', function () { ensureAudio(); showLobbyHome(); });
  if (lobbyStartEl) lobbyStartEl.addEventListener('click', function () { ensureAudio(); lobbyStartOnlineGame(); });
  if (lobbyRoomsEl) lobbyRoomsEl.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-lobby-join]') : null;
    if (!btn || btn.disabled) return;
    ensureAudio();
    lobbyJoinByCode(btn.getAttribute('data-lobby-join'));
  });
  if (killOnlineBtn) killOnlineBtn.addEventListener('click', function () { ensureAudio(); toggleOnlineShutdown(); });
  if (lobbyKillBtn) lobbyKillBtn.addEventListener('click', function () { ensureAudio(); toggleOnlineShutdown(); });
  applyOnlineClosedUi(false);
  startKillWatch();
  setTimeout(refreshOnlineClosedState, 700);

  /* ================================================================
     Mini-games arcade (crisp pixel, integer snapping, dedicated 640x400 canvas)
     ================================================================ */
  var miniLayerEl = document.getElementById('miniLayer');
  var miniCvEl = document.getElementById('miniCv');
  var miniCtx = miniCvEl ? miniCvEl.getContext('2d') : null;
  if (miniCtx) miniCtx.imageSmoothingEnabled = false;
  var miniMenuEl = document.getElementById('miniMenu');
  var miniOverEl = document.getElementById('miniOver');
  var miniTitleEl = document.getElementById('miniTitle');
  var miniStatEl = document.getElementById('miniStat');
  var miniTipsEl = document.getElementById('miniTips');
  var miniBackEl = document.getElementById('miniBack');
  var MW = 640, MH = 400;
  var miniGameId = null;
  var miniT = 0;
  var miniFrom = null;

  function mRect(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function mText(c, txt, x, y, size, col, align) {
    c.font = 'bold ' + size + 'px "Courier New", "PingFang SC", "Microsoft YaHei", monospace';
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.fillStyle = col || '#fff';
    c.fillText(txt, Math.round(x), Math.round(y));
  }
  function miniBestOf(id) {
    return (saveData.mini && (saveData.mini[id] | 0)) || 0;
  }
  function miniFinishScore(id, sc) {
    var prev = miniBestOf(id);
    var isNew = sc > prev;
    if (isNew) {
      if (!saveData.mini) saveData.mini = {};
      saveData.mini[id] = sc;
      persistSave();
    }
    return isNew;
  }
  function miniShowOver(title, text) {
    if (!miniOverEl) return;
    var tEl = document.getElementById('miniOverTitle');
    var xEl = document.getElementById('miniOverText');
    if (tEl) tEl.textContent = title;
    if (xEl) xEl.textContent = text;
    miniOverEl.style.display = 'flex';
  }
  function miniHideOver() {
    if (miniOverEl) miniOverEl.style.display = 'none';
  }
  var miniActive = function () { return miniOverEl && miniOverEl.style.display === 'flex'; };

  /* ---------- 1. Snake ---------- */
  function makeSnake() {
    return {
      name: '像素贪吃蛇', icon: '🐍', desc: '吃苹果变长，越吃越快', tips: '方向键 / WASD 移动 · 撞墙或撞到自己结束',
      s: null,
      init: function () {
        this.s = { body: [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }], dir: { x: 1, y: 0 }, nd: { x: 1, y: 0 }, food: { x: 14, y: 6 }, acc: 0, step: 0.14, score: 0, over: false };
      },
      key: function (k) {
        var s = this.s; if (!s || s.over) return;
        var d = s.dir;
        if ((k === 'ArrowUp' || k === 'w' || k === 'W') && d.y === 0) s.nd = { x: 0, y: -1 };
        else if ((k === 'ArrowDown' || k === 's' || k === 'S') && d.y === 0) s.nd = { x: 0, y: 1 };
        else if ((k === 'ArrowLeft' || k === 'a' || k === 'A') && d.x === 0) s.nd = { x: -1, y: 0 };
        else if ((k === 'ArrowRight' || k === 'd' || k === 'D') && d.x === 0) s.nd = { x: 1, y: 0 };
      },
      endGame: function () {
        var s = this.s; s.over = true;
        var nu = miniFinishScore('snake', s.score);
        sfx('over');
        miniShowOver('游戏结束', '得分 ' + s.score + (nu ? ' · 新纪录!' : ' · 最佳 ' + miniBestOf('snake')));
      },
      update: function (dt) {
        var s = this.s; if (!s || s.over) return;
        s.acc += dt;
        while (s.acc >= s.step) {
          s.acc -= s.step;
          s.dir = s.nd;
          var h = { x: s.body[0].x + s.dir.x, y: s.body[0].y + s.dir.y };
          if (h.x < 0 || h.x >= 20 || h.y < 0 || h.y >= 12) { this.endGame(); return; }
          for (var i = 0; i < s.body.length - 1; i++) {
            if (s.body[i].x === h.x && s.body[i].y === h.y) { this.endGame(); return; }
          }
          s.body.unshift(h);
          if (h.x === s.food.x && h.y === s.food.y) {
            s.score += 10;
            sfx('coin');
            s.step = Math.max(0.075, s.step - 0.004);
            var placed = false;
            for (var tries = 0; tries < 80 && !placed; tries++) {
              var fx = Math.floor(Math.random() * 20), fy = Math.floor(Math.random() * 12);
              var ok = true;
              for (var j = 0; j < s.body.length; j++) if (s.body[j].x === fx && s.body[j].y === fy) { ok = false; break; }
              if (ok) { s.food = { x: fx, y: fy }; placed = true; }
            }
          } else {
            s.body.pop();
          }
        }
      },
      draw: function (c, t) {
        var s = this.s; mRect(c, 0, 0, MW, MH, '#10261c');
        for (var y = 0; y < 12; y++) for (var x = 0; x < 20; x++) {
          if ((x + y) % 2 === 0) mRect(c, x * 32, y * 32 + 8, 32, 32, '#142f23');
        }
        mRect(c, s.food.x * 32 + 8, s.food.y * 32 + 16, 16, 16, '#e23b3a');
        mRect(c, s.food.x * 32 + 14, s.food.y * 32 + 10, 4, 6, '#5ac25a');
        for (var i = s.body.length - 1; i >= 0; i--) {
          var b = s.body[i];
          var col = i === 0 ? '#8ff0a4' : '#4fc96a';
          mRect(c, b.x * 32 + 3, b.y * 32 + 11, 26, 26, '#1f5a33');
          mRect(c, b.x * 32 + 5, b.y * 32 + 13, 22, 22, col);
          if (i === 0) {
            mRect(c, b.x * 32 + 10, b.y * 32 + 18, 4, 4, '#12331e');
            mRect(c, b.x * 32 + 18, b.y * 32 + 18, 4, 4, '#12331e');
          }
        }
        mText(c, '得分 ' + s.score, 20, 20, 16, '#fff', 'left');
        mText(c, '最佳 ' + Math.max(miniBestOf('snake'), s.score), MW - 20, 20, 14, '#bfe4cc', 'right');
      }
    };
  }

  /* ---------- 2. Breakout ---------- */
  function makeBreakout() {
    return {
      name: '像素打砖块', icon: '🧱', desc: '弹球击碎全部砖块，共 3 条命', tips: '鼠标 / ← → 移动挡板 · 空格或点击发射',
      s: null,
      init: function () {
        var bricks = [];
        var colors = ['#ff5a70', '#ff9a4d', '#ffd35a', '#7cf0a8', '#6fc3ff'];
        for (var r = 0; r < 5; r++) for (var col = 0; col < 10; col++) {
          bricks.push({ x: 30 + col * 58, y: 50 + r * 24, w: 52, h: 16, col: colors[r], alive: true });
        }
        this.s = { px: 278, pw: 84, ph: 12, py: 372, ball: { x: 318, y: 330, vx: 170, vy: -220, size: 8 }, bricks: bricks, score: 0, lives: 3, over: false, launched: false, left: false, right: false };
      },
      key: function (k) {
        var s = this.s; if (!s) return;
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') s.left = true;
        if (k === 'ArrowRight' || k === 'd' || k === 'D') s.right = true;
        if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') s.launched = true;
      },
      keyup: function (k) {
        var s = this.s; if (!s) return;
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') s.left = false;
        if (k === 'ArrowRight' || k === 'd' || k === 'D') s.right = false;
      },
      pointer: function (mx, my, type) {
        var s = this.s; if (!s) return;
        if (type === 'down') s.launched = true;
        if (type === 'down' || type === 'move') s.px = Math.max(0, Math.min(MW - s.pw, mx - s.pw / 2));
      },
      update: function (dt) {
        var s = this.s; if (!s || s.over) return;
        if (s.left) s.px -= 430 * dt;
        if (s.right) s.px += 430 * dt;
        s.px = Math.max(0, Math.min(MW - s.pw, s.px));
        var b = s.ball;
        if (!s.launched) { b.x = s.px + s.pw / 2 - 4; b.y = s.py - 10; return; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx); }
        if (b.x + b.size > MW) { b.x = MW - b.size; b.vx = -Math.abs(b.vx); }
        if (b.y < 30) { b.y = 30; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y + b.size >= s.py && b.y + b.size <= s.py + s.ph + 8 && b.x + b.size > s.px && b.x < s.px + s.pw) {
          b.y = s.py - b.size;
          var rel = ((b.x + 4) - (s.px + s.pw / 2)) / (s.pw / 2);
          b.vx = rel * 260 + (Math.random() - 0.5) * 20;
          b.vy = -Math.max(200, Math.min(340, Math.abs(b.vy) + 6));
          sfx('bump');
        }
        if (b.y > MH) {
          s.lives--;
          sfx('hurt');
          if (s.lives <= 0) {
            s.over = true;
            var nu = miniFinishScore('breakout', s.score);
            sfx('over');
            miniShowOver('游戏结束', '得分 ' + s.score + (nu ? ' · 新纪录!' : ' · 最佳 ' + miniBestOf('breakout')));
          } else {
            b.x = s.px + s.pw / 2 - 4; b.y = s.py - 10; b.vx = 170; b.vy = -220; s.launched = false;
          }
          return;
        }
        var alive = 0;
        for (var i = 0; i < s.bricks.length; i++) {
          var br = s.bricks[i];
          if (!br.alive) continue;
          alive++;
          if (b.x + b.size > br.x && b.x < br.x + br.w && b.y + b.size > br.y && b.y < br.y + br.h) {
            br.alive = false;
            s.score += 20;
            sfx('coin');
            if (Math.abs(b.vx) > Math.abs(b.vy)) b.vx *= -1; else b.vy *= -1;
            break;
          }
        }
        if (alive === 0) {
          s.over = true;
          var nu2 = miniFinishScore('breakout', s.score + 100);
          s.score += 100;
          sfx('clear');
          miniShowOver('全部击碎！通关', '得分 ' + s.score + (nu2 ? ' · 新纪录!' : ' · 最佳 ' + miniBestOf('breakout')));
        }
      },
      draw: function (c, t) {
        var s = this.s; mRect(c, 0, 0, MW, MH, '#141024');
        mRect(c, 0, 28, MW, 2, '#2f2856');
        for (var i = 0; i < s.bricks.length; i++) {
          var br = s.bricks[i]; if (!br.alive) continue;
          mRect(c, br.x, br.y, br.w, br.h, br.col);
          mRect(c, br.x, br.y, br.w, 4, 'rgba(255,255,255,.4)');
          mRect(c, br.x, br.y + br.h - 4, br.w, 4, 'rgba(0,0,0,.25)');
        }
        mRect(c, s.px, s.py, s.pw, s.ph, '#6fe39a');
        mRect(c, s.px + 2, s.py + 2, s.pw - 4, 3, '#b8ffd0');
        var b = s.ball;
        mRect(c, b.x, b.y, b.size, b.size, '#fff3c4');
        mRect(c, b.x + 2, b.y + 2, 3, 3, '#ffd35a');
        mText(c, '得分 ' + s.score, 20, 16, 14, '#fff', 'left');
        mText(c, '♥'.repeat(Math.max(0, s.lives)), MW - 20, 16, 14, '#ff8a9a', 'right');
        if (!s.launched) mText(c, '点击 / 空格 发射', MW / 2, 340, 15, '#ffe9a6');
      }
    };
  }

  /* ---------- 3. 2048 ---------- */
  function make2048() {
    function rot(m) {
      var o = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) o[c][3 - r] = m[r][c];
      return o;
    }
    return {
      name: '像素 2048', icon: '🧩', desc: '滑动合并数字，冲击 2048', tips: '方向键 / WASD 滑动方块 · 无法移动即结束',
      s: null,
      update: function (dt) {},
      init: function () {
        this.s = { g: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], score: 0, over: false, won: false };
        this.spawn();
        this.spawn();
      },
      spawn: function () {
        var empty = [];
        for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (this.s.g[r][c] === 0) empty.push([r, c]);
        if (!empty.length) return;
        var p = empty[Math.floor(Math.random() * empty.length)];
        this.s.g[p[0]][p[1]] = Math.random() < 0.9 ? 2 : 4;
      },
      noMoves: function () {
        var g = this.s.g;
        for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
          if (g[r][c] === 0) return false;
          if (r < 3 && g[r][c] === g[r + 1][c]) return false;
          if (c < 3 && g[r][c] === g[r][c + 1]) return false;
        }
        return true;
      },
      key: function (k) {
        var s = this.s; if (!s || s.over) return;
        var dir = null;
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') dir = 'L';
        else if (k === 'ArrowRight' || k === 'd' || k === 'D') dir = 'R';
        else if (k === 'ArrowUp' || k === 'w' || k === 'W') dir = 'U';
        else if (k === 'ArrowDown' || k === 's' || k === 'S') dir = 'D';
        if (!dir) return;
        var times = dir === 'U' ? 3 : (dir === 'R' ? 2 : (dir === 'D' ? 1 : 0));
        var arr = s.g.map(function (row) { return row.slice(); });
        for (var i = 0; i < times; i++) arr = rot(arr);
        for (var r = 0; r < 4; r++) {
          var row = arr[r].filter(function (v) { return v !== 0; });
          var out = [];
          for (var j = 0; j < row.length; j++) {
            if (j + 1 < row.length && row[j] === row[j + 1]) {
              out.push(row[j] * 2);
              s.score += row[j] * 2;
              j++;
            } else {
              out.push(row[j]);
            }
          }
          while (out.length < 4) out.push(0);
          arr[r] = out;
        }
        for (var k2 = 0; k2 < (4 - times) % 4; k2++) arr = rot(arr);
        var moved = false;
        for (var r2 = 0; r2 < 4; r2++) for (var c2 = 0; c2 < 4; c2++) if (arr[r2][c2] !== s.g[r2][c2]) moved = true;
        if (!moved) return;
        s.g = arr;
        this.spawn();
        sfx('coin');
        for (var r3 = 0; r3 < 4; r3++) for (var c3 = 0; c3 < 4; c3++) if (s.g[r3][c3] >= 2048) s.won = true;
        if (this.noMoves()) {
          s.over = true;
          var nu = miniFinishScore('g2048', s.score);
          sfx('over');
          miniShowOver('无法移动 · 结束', '得分 ' + s.score + (nu ? ' · 新纪录!' : ' · 最佳 ' + miniBestOf('g2048')));
        }
      },
      draw: function (c, t) {
        var s = this.s; mRect(c, 0, 0, MW, MH, '#1a1428');
        var bx = 160, by = 36, cell = 72, gap = 8;
        mRect(c, bx - 8, by - 8, 4 * cell + 5 * gap, 4 * cell + 5 * gap, '#2c2446');
        var cols = { 2: '#cdc2b4', 4: '#e8d3a0', 8: '#ffb26b', 16: '#ff8a5c', 32: '#ff6a6a', 64: '#e04848', 128: '#ffd35a', 256: '#ffcf3a', 512: '#ffc21a', 1024: '#ffb000', 2048: '#ffe066' };
        for (var r = 0; r < 4; r++) for (var cc = 0; cc < 4; cc++) {
          var x = bx + cc * (cell + gap), y = by + r * (cell + gap), v = s.g[r][cc];
          mRect(c, x, y, cell, cell, v === 0 ? '#3a3158' : (cols[v] || '#ffe066'));
          if (v !== 0) {
            var txt = '' + v;
            var size = txt.length <= 2 ? 26 : (txt.length === 3 ? 21 : 17);
            mText(c, txt, x + cell / 2, y + cell / 2 + 1, size, v <= 4 ? '#5a4a3a' : '#fff8e8');
          }
        }
        mText(c, '得分 ' + s.score, 20, 20, 16, '#fff', 'left');
        mText(c, '最佳 ' + Math.max(miniBestOf('g2048'), s.score), MW - 20, 20, 14, '#cfc4e8', 'right');
        if (s.won) mText(c, '达成 2048！继续挑战更高分', MW / 2, MH - 14, 13, '#ffe066');
      }
    };
  }

  /* ---------- 4. Whack-a-mole ---------- */
  function makeWhack() {
    return {
      name: '打地鼠', icon: '🔨', desc: '30 秒内敲中尽可能多的地鼠', tips: '鼠标点击 / 数字键 1-9 敲击地鼠',
      s: null,
      init: function () {
        this.s = { time: 30, score: 0, hits: 0, moles: [null, null, null, null, null, null, null, null, null], spawnT: 0.4, over: false };
      },
      hitCell: function (i) {
        var s = this.s; if (!s || s.over) return;
        var m = s.moles[i];
        if (m && m.up > 0 && !m.done) {
          m.done = true;
          s.score += 10;
          s.hits++;
          sfx('stomp');
        }
      },
      key: function (k) {
        if (k >= '1' && k <= '9') this.hitCell(parseInt(k, 10) - 1);
      },
      pointer: function (mx, my, type) {
        if (type !== 'down') return;
        var s = this.s; if (!s) return;
        var cell = 120, ox = (MW - cell * 3) / 2 - 20, oy = 72;
        var c = Math.floor((mx - ox) / cell), r = Math.floor((my - oy) / cell);
        if (c >= 0 && c < 3 && r >= 0 && r < 3) this.hitCell(r * 3 + c);
      },
      update: function (dt) {
        var s = this.s; if (!s || s.over) return;
        s.time -= dt;
        if (s.time <= 0) {
          s.time = 0;
          s.over = true;
          var nu = miniFinishScore('whack', s.score);
          sfx('clear');
          miniShowOver('时间到！敲中 ' + s.hits + ' 只', '得分 ' + s.score + (nu ? ' · 新纪录!' : ' · 最佳 ' + miniBestOf('whack')));
          return;
        }
        s.spawnT -= dt;
        if (s.spawnT <= 0) {
          s.spawnT = 0.62 - Math.min(0.32, (30 - s.time) * 0.012);
          var empty = [];
          for (var i = 0; i < 9; i++) if (!s.moles[i]) empty.push(i);
          if (empty.length) {
            var idx = empty[Math.floor(Math.random() * empty.length)];
            s.moles[idx] = { up: 0, life: 1.05, done: false };
          }
        }
        for (var j = 0; j < 9; j++) {
          var m = s.moles[j]; if (!m) continue;
          if (m.done) {
            m.up -= dt * 6;
            if (m.up <= 0) s.moles[j] = null;
          } else {
            m.life -= dt;
            if (m.up < 1 && m.life > 0.5) m.up = Math.min(1, m.up + dt * 7);
            if (m.life <= 0) {
              m.up -= dt * 6;
              if (m.up <= 0) s.moles[j] = null;
            }
          }
        }
      },
      draw: function (c, t) {
        var s = this.s; mRect(c, 0, 0, MW, MH, '#16322a');
        for (var yy = 0; yy < 12; yy++) mRect(c, 0, yy * 40 - 6, MW, 10, '#1c3d32');
        var cell = 120, ox = (MW - cell * 3) / 2 - 20, oy = 72;
        for (var r = 0; r < 3; r++) for (var cc = 0; cc < 3; cc++) {
          var i = r * 3 + cc, hx = ox + cc * cell + 6, hy = oy + r * cell + 52;
          mRect(c, hx, hy, 84, 26, '#0f221c');
          mRect(c, hx + 6, hy - 6, 72, 10, '#1a3a30');
          var m = s.moles[i];
          if (m && m.up > 0) {
            var rise = Math.round(m.up * 42);
            var mx = hx + 42, my = hy + 8 - rise;
            var body = m.done ? '#ffd35a' : '#a8794a';
            mRect(c, mx - 22, my - 26, 44, 40, body);
            mRect(c, mx - 18, my - 34, 36, 10, body);
            mRect(c, mx - 26, my - 6, 52, 14, body);
            mRect(c, mx - 26, my + 2, 52, 8, 'rgba(0,0,0,.2)');
            mRect(c, mx - 26, my - 30, 10, 10, '#8a5f38');
            mRect(c, mx + 16, my - 30, 10, 10, '#8a5f38');
            mRect(c, mx - 12, my - 16, 7, 7, '#1b1208');
            mRect(c, mx + 5, my - 16, 7, 7, '#1b1208');
            mRect(c, mx - 3, my - 6, 8, 6, '#ff8fa3');
            mRect(c, mx - 12, my + 4, 24, 4, '#5a8657');
          }
          mRect(c, hx, hy + 20, 84, 10, '#234a3c');
          mText(c, '' + (i + 1), hx + 42, hy + 35, 11, 'rgba(255,255,255,.35)');
        }
        mText(c, '得分 ' + s.score, 20, 20, 16, '#fff', 'left');
        mText(c, '⏱ ' + Math.ceil(s.time) + 's', MW - 20, 20, 16, s.time <= 5 ? '#ff8a9a' : '#ffe066', 'right');
        mRect(c, 20, 34, MW - 40, 6, 'rgba(255,255,255,.12)');
        mRect(c, 20, 34, (MW - 40) * (s.time / 30), 6, '#7cf0a8');
      }
    };
  }

  /* ---------- 5. Flappy ---------- */
  function makeFlappy() {
    return {
      name: '像素飞行', icon: '🐤', desc: '拍翅膀穿过管道，别撞地', tips: '空格 / 点击 拍翅膀 · 撞到管道或地面结束',
      s: null,
      init: function () {
        this.s = { y: 170, vy: 0, pipes: [], spawnT: 0.8, score: 0, over: false, started: false, flapAnim: 0 };
      },
      flap: function () {
        var s = this.s; if (!s || s.over) return;
        s.vy = -330;
        s.started = true;
        s.flapAnim = 0.2;
        sfx('jump');
      },
      key: function (k) {
        if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'z' || k === 'Z') this.flap();
      },
      pointer: function (mx, my, type) { if (type === 'down') this.flap(); },
      endGame: function (why) {
        var s = this.s; s.over = true;
        var nu = miniFinishScore('flappy', s.score);
        sfx('over');
        miniShowOver(why, '得分 ' + s.score + (nu ? ' · 新纪录!' : ' · 最佳 ' + miniBestOf('flappy')));
      },
      update: function (dt) {
        var s = this.s; if (!s || s.over) return;
        if (s.flapAnim > 0) s.flapAnim -= dt;
        if (s.started) {
          s.vy = Math.min(560, s.vy + 1150 * dt);
          s.y += s.vy * dt;
        }
        if (s.y < -10) { s.y = -10; s.vy = 0; }
        if (s.y + 22 > MH - 34) { this.endGame('撞到地面！'); return; }
        s.spawnT -= dt;
        if (s.spawnT <= 0) {
          s.spawnT = 1.55;
          var gap = 128, top = 40 + Math.floor(Math.random() * (MH - 34 - gap - 100));
          s.pipes.push({ x: MW + 20, top: top, gap: gap, passed: false });
        }
        for (var i = s.pipes.length - 1; i >= 0; i--) {
          var p = s.pipes[i];
          p.x -= 150 * dt;
          if (!p.passed && p.x + 52 < 120) { p.passed = true; s.score++; sfx('coin'); }
          if (120 + 22 > p.x && 120 < p.x + 52) {
            if (s.y < p.top || s.y + 22 > p.top + p.gap) {
              this.endGame('撞到管道！');
              return;
            }
          }
          if (p.x + 52 < -10) s.pipes.splice(i, 1);
        }
      },
      draw: function (c, t) {
        var s = this.s;
        mRect(c, 0, 0, MW, MH, '#5fb8ff');
        mRect(c, 0, 260, MW, 106, '#c9ecff');
        for (var ci = 0; ci < 3; ci++) {
          var cx = (t * 14 + ci * 260) % (MW + 120) - 60;
          mRect(c, cx, 60 + ci * 44, 48, 14, 'rgba(255,255,255,.85)');
          mRect(c, cx + 12, 48 + ci * 44, 26, 14, 'rgba(255,255,255,.85)');
        }
        for (var i = 0; i < s.pipes.length; i++) {
          var p = s.pipes[i];
          mRect(c, p.x, 0, 52, p.top, '#3fa34d');
          mRect(c, p.x, 0, 8, p.top, '#7fdc8a');
          mRect(c, p.x, p.top - 16, 52, 16, '#2f8a3d');
          var by = p.top + p.gap;
          mRect(c, p.x, by, 52, MH - 34 - by, '#3fa34d');
          mRect(c, p.x, by, 8, MH - 34 - by, '#7fdc8a');
          mRect(c, p.x, by, 52, 16, '#2f8a3d');
        }
        mRect(c, 0, MH - 34, MW, 34, '#9a6234');
        mRect(c, 0, MH - 34, MW, 6, '#58c04d');
        for (var gx = 0; gx < MW; gx += 20) {
          var ox = ((gx - (t * 150) % 20) % 20 + 20) % 20;
          mRect(c, gx - ox, MH - 20, 10, 6, '#7a4a22');
        }
        var bx = 120, byy = Math.round(s.y);
        var wing = s.flapAnim > 0 ? 0 : (Math.floor(t * 8) % 2 === 0 ? 1 : 0);
        mRect(c, bx + 4, byy, 18, 22, '#ffd23f');
        mRect(c, bx, byy + 4, 26, 14, '#ffd23f');
        mRect(c, bx + 2, byy + 2, 8, 6, '#fff3b0');
        mRect(c, bx + 16, byy + 6, 6, 6, '#ffffff');
        mRect(c, bx + 18, byy + 7, 3, 3, '#1a1208');
        mRect(c, bx + 26, byy + 10, 8, 6, '#ff8a3c');
        mRect(c, bx - 4, byy + 10 - wing * 4, 12, 6, '#fff3b0');
        mText(c, '得分 ' + s.score, MW / 2, 24, 18, '#ffffff');
        mText(c, '最佳 ' + Math.max(miniBestOf('flappy'), s.score), MW / 2, 46, 12, '#fff7d0');
        if (!s.started) mText(c, '点击 / 空格 起飞！', MW / 2, 200, 16, '#1a3a52');
      }
    };
  }

  /* ---------- 6. Memory match ---------- */
  var MEM_ICONS = [
    { col: '#ff5a70', map: ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........'] },
    { col: '#ffd35a', map: ['...##...', '...##...', '########', '.######.', '..####..', '..####..', '.##..##.', '........'] },
    { col: '#6fc3ff', map: ['...##...', '..####..', '.######.', '########', '.######.', '..####..', '...##...', '........'] },
    { col: '#7cf0a8', map: ['...#....', '..###...', '..###...', '.#####..', '.#####..', '#######.', '#######.', '........'] },
    { col: '#ffb13c', map: ['...###..', '..###...', '.#####..', '..#####.', '...###..', '..###...', '...###..', '........'] },
    { col: '#c9a8ff', map: ['..####..', '.#....#.', '#......#', '#......#', '.#....#.', '..####..', '........', '........'] },
    { col: '#ff8ad8', map: ['..#..#..', '.#.##.#.', '########', '########', '.######.', '..####..', '...#....', '........'] },
    { col: '#e8b06a', map: ['..#..#..', '.######.', '########', '.######.', '..####..', '...##...', '...##...', '........'] }
  ];
  function makeMemory() {
    return {
      name: '翻牌配对', icon: '🃏', desc: '记住位置，翻开全部 8 对像素图案', tips: '点击翻开两张牌 · 全部配对成功即通关',
      s: null,
      init: function () {
        var cards = [];
        for (var i = 0; i < 8; i++) {
          cards.push({ icon: i, open: false, done: false });
          cards.push({ icon: i, open: false, done: false });
        }
        for (var j = cards.length - 1; j > 0; j--) {
          var k = Math.floor(Math.random() * (j + 1));
          var tmp = cards[j]; cards[j] = cards[k]; cards[k] = tmp;
        }
        this.s = { cards: cards, first: -1, second: -1, lockT: 0, moves: 0, time: 0, over: false };
      },
      pointer: function (mx, my, type) {
        if (type !== 'down') return;
        var s = this.s; if (!s || s.over || s.lockT > 0) return;
        var cell = 84, gap = 10, ox = (MW - (4 * cell + 3 * gap)) / 2, oy = 40;
        var c = Math.floor((mx - ox) / (cell + gap)), r = Math.floor((my - oy) / (cell + gap));
        if (c < 0 || c > 3 || r < 0 || r > 3) return;
        var idx = r * 4 + c, card = s.cards[idx];
        if (!card || card.open || card.done) return;
        if (s.first === -1) {
          s.first = idx;
          card.open = true;
          sfx('coin');
          return;
        }
        if (idx === s.first) return;
        s.second = idx;
        card.open = true;
        s.moves++;
        sfx('bump');
        if (s.cards[s.first].icon === card.icon) {
          s.cards[s.first].done = true;
          card.done = true;
          s.first = -1;
          s.second = -1;
          sfx('stomp');
          var allDone = true;
          for (var i = 0; i < s.cards.length; i++) if (!s.cards[i].done) { allDone = false; break; }
          if (allDone) {
            s.over = true;
            var sc = Math.max(50, 1200 - s.moves * 25 - Math.floor(s.time) * 6);
            var nu = miniFinishScore('memory', sc);
            sfx('clear');
            miniShowOver('全部配对！', '用时 ' + s.time.toFixed(1) + 's · ' + s.moves + ' 步 · 得分 ' + sc + (nu ? ' · 新纪录!' : ' · 最佳 ' + miniBestOf('memory')));
          }
        } else {
          s.lockT = 0.75;
        }
      },
      update: function (dt) {
        var s = this.s; if (!s || s.over) return;
        s.time += dt;
        if (s.lockT > 0) {
          s.lockT -= dt;
          if (s.lockT <= 0) {
            if (s.first >= 0) s.cards[s.first].open = false;
            if (s.second >= 0) s.cards[s.second].open = false;
            s.first = -1;
            s.second = -1;
          }
        }
      },
      draw: function (c, t) {
        var s = this.s; mRect(c, 0, 0, MW, MH, '#1b1630');
        var cell = 84, gap = 10, ox = (MW - (4 * cell + 3 * gap)) / 2, oy = 40;
        for (var i = 0; i < 16; i++) {
          var cd = s.cards[i];
          var x = ox + (i % 4) * (cell + gap), y = oy + Math.floor(i / 4) * (cell + gap);
          if (cd.done || cd.open) {
            var icon = MEM_ICONS[cd.icon];
            mRect(c, x, y, cell, cell, cd.done ? '#2a4a3a' : '#2f2856');
            mRect(c, x + 4, y + 4, cell - 8, cell - 8, '#f4ecd8');
            var cs = 7, ix = x + cell / 2 - 4 * cs, iy = y + cell / 2 - 4 * cs;
            for (var r = 0; r < 8; r++) for (var col = 0; col < 8; col++) {
              if (icon.map[r].charAt(col) === '#') mRect(c, ix + col * cs, iy + r * cs, cs, cs, cd.done ? '#6fbf8a' : icon.col);
            }
            if (cd.done) mRect(c, x + cell - 22, y + 8, 14, 4, '#8ff0a4');
          } else {
            mRect(c, x, y, cell, cell, '#5a4a8a');
            mRect(c, x + 4, y + 4, cell - 8, 6, '#7a6aae');
            mRect(c, x + 4, y + cell - 12, cell - 8, 8, '#3f3470');
            mRect(c, x + 14, y + 14, cell - 28, cell - 28, '#4a3c7a');
            mRect(c, x + cell / 2 - 5, y + cell / 2 - 5, 10, 10, '#8f7cc4');
          }
        }
        mText(c, '步数 ' + s.moves + ' · 用时 ' + s.time.toFixed(1) + 's', MW / 2, 22, 14, '#cfc0ff');
        mText(c, '最佳 ' + Math.max(miniBestOf('memory'), 0), 20, 22, 12, '#8f84b8', 'left');
      }
    };
  }

  /* ---------- 7. Catch gems ---------- */
  function makeCatch() {
    return {
      name: '接住宝石', icon: '🧺', desc: '移动篮子接宝石，小心炸弹', tips: '鼠标 / ← → 移动篮子 · 接到炸弹掉 1 心',
      s: null,
      init: function () {
        this.s = { bx: 278, bw: 84, items: [], spawnT: 0.4, score: 0, lives: 3, time: 35, speed: 130, over: false, left: false, right: false };
      },
      key: function (k) {
        var s = this.s; if (!s) return;
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') s.left = true;
        if (k === 'ArrowRight' || k === 'd' || k === 'D') s.right = true;
      },
      keyup: function (k) {
        var s = this.s; if (!s) return;
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') s.left = false;
        if (k === 'ArrowRight' || k === 'd' || k === 'D') s.right = false;
      },
      pointer: function (mx, my, type) {
        var s = this.s; if (!s) return;
        if (type === 'move' || type === 'down') s.bx = Math.max(0, Math.min(MW - s.bw, mx - s.bw / 2));
      },
      update: function (dt) {
        var s = this.s; if (!s || s.over) return;
        if (s.left) s.bx -= 440 * dt;
        if (s.right) s.bx += 440 * dt;
        s.bx = Math.max(0, Math.min(MW - s.bw, s.bx));
        s.time -= dt;
        if (s.time <= 0) {
          s.time = 0;
          s.over = true;
          var nu = miniFinishScore('catch', s.score);
          sfx('clear');
          miniShowOver('时间到！', '得分 ' + s.score + (nu ? ' · 新纪录!' : ' · 最佳 ' + miniBestOf('catch')));
          return;
        }
        s.speed += dt * 3.5;
        s.spawnT -= dt;
        if (s.spawnT <= 0) {
          s.spawnT = 0.55;
          var r = Math.random();
          var kind = r < 0.14 ? 'bomb' : (r < 0.34 ? 'gem' : 'coin');
          s.items.push({ x: 20 + Math.random() * (MW - 50), y: -20, kind: kind, vy: s.speed + Math.random() * 40 });
        }
        for (var i = s.items.length - 1; i >= 0; i--) {
          var it = s.items[i];
          it.y += it.vy * dt;
          if (it.y > MH - 58 && it.y < MH - 30 && it.x + 22 > s.bx && it.x < s.bx + s.bw) {
            if (it.kind === 'bomb') {
              s.lives--;
              sfx('hurt');
              if (s.lives <= 0) {
                s.over = true;
                var nu2 = miniFinishScore('catch', s.score);
                sfx('over');
                miniShowOver('被炸弹炸到了！', '得分 ' + s.score + (nu2 ? ' · 新纪录!' : ' · 最佳 ' + miniBestOf('catch')));
                return;
              }
            } else {
              s.score += it.kind === 'gem' ? 30 : 10;
              sfx('coin');
            }
            s.items.splice(i, 1);
            continue;
          }
          if (it.y > MH + 30) s.items.splice(i, 1);
        }
      },
      draw: function (c, t) {
        var s = this.s; mRect(c, 0, 0, MW, MH, '#141c33');
        for (var i = 0; i < 26; i++) {
          var sx = (i * 97) % MW, sy = (i * 53) % (MH - 70);
          mRect(c, sx, sy, 2, 2, (i % 3 === 0) ? '#fff3c4' : '#5a6a9a');
        }
        mRect(c, 0, MH - 34, MW, 34, '#232f52');
        mRect(c, 0, MH - 34, MW, 5, '#3f548a');
        for (var j = 0; j < s.items.length; j++) {
          var it = s.items[j], x = Math.round(it.x), y = Math.round(it.y);
          if (it.kind === 'coin') {
            mRect(c, x, y, 20, 20, '#ffd35a');
            mRect(c, x + 4, y + 4, 12, 12, '#fff0a0');
          } else if (it.kind === 'gem') {
            mRect(c, x + 3, y, 14, 6, '#7ef0ff');
            mRect(c, x, y + 6, 20, 8, '#4fc3ea');
            mRect(c, x + 5, y + 14, 10, 6, '#2f8fb8');
          } else {
            mRect(c, x + 2, y, 16, 18, '#3a3a4a');
            mRect(c, x + 8, y - 6, 4, 8, '#ffb13c');
            mRect(c, x + 10, y - 8, 3, 3, '#ff5a4a');
          }
        }
        var bx = Math.round(s.bx), by = MH - 56;
        mRect(c, bx, by, s.bw, 8, '#e8b06a');
        mRect(c, bx + 4, by + 8, s.bw - 8, 16, '#c48a45');
        mRect(c, bx + 14, by + 8, 4, 16, '#a86f30');
        mRect(c, bx + s.bw - 18, by + 8, 4, 16, '#a86f30');
        mRect(c, bx + 20, by + 8, 44, 3, '#f5d39a');
        mText(c, '得分 ' + s.score, 20, 20, 16, '#fff', 'left');
        mText(c, '♥'.repeat(Math.max(0, s.lives)) + '  ⏱ ' + Math.ceil(s.time) + 's', MW - 20, 20, 14, '#ffd98a', 'right');
      }
    };
  }

  var MINI_GAMES = {
    snake: makeSnake(),
    breakout: makeBreakout(),
    g2048: make2048(),
    whack: makeWhack(),
    flappy: makeFlappy(),
    memory: makeMemory(),
    catch: makeCatch()
  };
  var MINI_ORDER = ['snake', 'breakout', 'g2048', 'whack', 'flappy', 'memory', 'catch'];

  function miniShowMenu() {
    miniGameId = null;
    miniHideOver();
    if (miniCvEl) miniCvEl.style.display = 'none';
    if (miniTitleEl) miniTitleEl.textContent = '小游戏厅 · ARCADE';
    if (miniStatEl) miniStatEl.textContent = '';
    if (miniTipsEl) miniTipsEl.textContent = '选择一个小游戏开始 · 按 Esc 或点「返回菜单」退出';
    if (!miniMenuEl) return;
    var html = '';
    for (var i = 0; i < MINI_ORDER.length; i++) {
      var id = MINI_ORDER[i], g = MINI_GAMES[id];
      html += '<button class="mini-card" type="button" data-mini="' + id + '">' +
        '<span class="mini-ico">' + g.icon + '</span>' +
        '<b>' + g.name + '</b>' +
        '<span class="mini-desc">' + g.desc + '</span>' +
        '<span class="mini-best">最佳 ' + (miniBestOf(id) || '—') + '</span>' +
      '</button>';
    }
    miniMenuEl.innerHTML = html;
    miniMenuEl.style.display = 'grid';
    Array.prototype.forEach.call(miniMenuEl.querySelectorAll('[data-mini]'), function (btn) {
      btn.addEventListener('click', function () {
        ensureAudio();
        miniStart(btn.getAttribute('data-mini'));
      });
    });
  }
  function miniStart(id) {
    var g = MINI_GAMES[id];
    if (!g) return;
    miniGameId = id;
    miniHideOver();
    if (miniMenuEl) miniMenuEl.style.display = 'none';
    if (miniCvEl) miniCvEl.style.display = 'block';
    if (miniTitleEl) miniTitleEl.textContent = g.icon + ' ' + g.name;
    if (miniTipsEl) miniTipsEl.textContent = g.tips + ' · Esc 返回菜单';
    g.init();
    miniT = 0;
    sfx('start');
  }
  function miniTick(dt) {
    if (!miniCtx || !miniGameId) return;
    var g = MINI_GAMES[miniGameId];
    if (!g) return;
    miniT += dt;
    if (!miniActive() && g.update) g.update(dt);
    miniCtx.imageSmoothingEnabled = false;
    miniCtx.clearRect(0, 0, MW, MH);
    if (g.s) g.draw(miniCtx, miniT);
    if (miniStatEl) miniStatEl.textContent = '最佳 ' + miniBestOf(miniGameId);
  }
  function openMiniGames() {
    if (state === 'minigame') return;
    miniFrom = state;
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    state = 'minigame';
    hideOverlay();
    if (miniLayerEl) miniLayerEl.style.display = 'flex';
    miniShowMenu();
  }
  function closeMiniGames() {
    if (miniGameId) {
      miniShowMenu();
      return;
    }
    if (miniLayerEl) miniLayerEl.style.display = 'none';
    miniHideOver();
    miniGameId = null;
    var from = miniFrom;
    miniFrom = null;
    if (from === 'settings') {
      state = 'settings';
      showOverlay(settingsHtml());
      bindSettings();
      return;
    }
    goTitle();
  }
  function miniKeyHandler(e) {
    if (state !== 'minigame') return;
    ensureAudio();
    e.stopImmediatePropagation();
    var k = e.key;
    if (k === 'Escape' || k === 'p' || k === 'P') { e.preventDefault(); closeMiniGames(); return; }
    if (!miniGameId) { e.preventDefault(); return; }
    if (miniActive()) {
      if (k === ' ' || k === 'Enter') {
        e.preventDefault();
        miniStart(miniGameId);
      }
      return;
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === ' ') e.preventDefault();
    var g = MINI_GAMES[miniGameId];
    if (g && g.key) g.key(k, e);
  }
  window.addEventListener('keydown', miniKeyHandler, true);
  window.addEventListener('keyup', function (e) {
    if (state !== 'minigame' || !miniGameId) return;
    var g = MINI_GAMES[miniGameId];
    if (g && g.keyup) g.keyup(e.key);
  }, true);
  function miniPointer(e, type) {
    if (state !== 'minigame' || !miniGameId || !miniCvEl) return;
    var g = MINI_GAMES[miniGameId];
    if (!g || !g.pointer) return;
    var r = miniCvEl.getBoundingClientRect();
    if (!r.width) return;
    var mx = (e.clientX - r.left) / r.width * MW;
    var my = (e.clientY - r.top) / r.height * MH;
    e.preventDefault();
    ensureAudio();
    g.pointer(mx, my, type);
  }
  if (miniCvEl) {
    miniCvEl.addEventListener('pointerdown', function (e) { miniPointer(e, 'down'); });
    miniCvEl.addEventListener('pointermove', function (e) { miniPointer(e, 'move'); });
    miniCvEl.addEventListener('pointerup', function (e) { miniPointer(e, 'up'); });
  }
  if (miniBackEl) {
    miniBackEl.addEventListener('click', function () {
      ensureAudio();
      closeMiniGames();
    });
  }
  var miniAgainEl = document.getElementById('miniAgain');
  if (miniAgainEl) {
    miniAgainEl.addEventListener('click', function () {
      ensureAudio();
      if (miniGameId) miniStart(miniGameId);
    });
  }
  var miniToMenuEl = document.getElementById('miniToMenu');
  if (miniToMenuEl) {
    miniToMenuEl.addEventListener('click', function () {
      ensureAudio();
      miniShowMenu();
    });
  }

  /* ================================================================
     Main loop
     ================================================================ */
  function loop(now) {
    var dt = (now - lastT) / 1000;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.033);
    lastT = now;

    if (state === 'playing') update(dt);
    else if (state === 'story') updateStory(dt);
    else if (state === 'minigame') miniTick(dt);
    else if (state === 'duel') duelTick(dt);
    updateFx(dt);
    render(now / 1000);
    requestAnimationFrame(loop);
  }

  /* ================================================================
     Auto hot-reload (when served over http/https): polls this file and refreshes automatically after edits.
     Progress is stored in localStorage per account, so refreshing never loses progress.
     ================================================================ */
  (function hotReloadWatcher() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    var files = ['index.html', 'style.css', 'script.js'];
    var baseSig = null;
    var pending = false;
    var toastShown = false;
    function sigOf(txt) {
      var step = Math.max(1, Math.floor(txt.length / 512));
      var sum = 0;
      for (var i = 0; i < txt.length; i += step) {
        sum = (sum * 31 + txt.charCodeAt(i)) | 0;
      }
      return txt.length + '|' + sum;
    }
    function tryReload() {
      if (!pending) return;
      if (state === 'playing' || state === 'story' || state === 'ad') {
        if (!toastShown) { toastShown = true; showToast('🔄 检测到新版本，回到标题后自动刷新…'); }
        return;
      }
      pending = false;
      setTimeout(function () { location.reload(); }, 500);
    }
    function check() {
      var stamp = Date.now();
      Promise.all(files.map(function (f) {
        var url = new URL(f, location.href).href + '?__hr=' + stamp;
        return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; });
      })).then(function (texts) {
        if (!texts[0] && !texts[1] && !texts[2]) return;
        var s = texts.map(sigOf).join('#');
        if (baseSig === null) { baseSig = s; return; }
        if (s !== baseSig) {
          baseSig = s;
          pending = true;
          if (!toastShown) { toastShown = true; showToast('🔄 检测到新版本，自动刷新…'); }
          tryReload();
        } else if (pending) {
          tryReload();
        }
      });
    }
    setInterval(check, 1500);
    check();
  })();

  /* boot */
  resizeCanvas();
  loadSettings();
  gameMode = settings.mode || 'normal';
  syncSoundUi();
  loadAccounts();
  var sessUser = null;
  try { sessUser = localStorage.getItem(SESSION_KEY); } catch (e) {}
  if (sessUser && accounts[sessUser]) {
    currentUser = sessUser;
    loadSave();
    loadLevel(0);
    goTitle();
  } else {
    currentUser = null;
    loadSave();
    loadLevel(0);
    showAuth();
  }
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', resizeCanvas);
  window.addEventListener('beforeunload', function () {
    try { persistSave(); persistAccounts(); } catch (e) {}
  });
  requestAnimationFrame(loop);
})();

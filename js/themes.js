// How each level looks. Nothing here affects the rules.
// "walls" says which drawing style in render.js is used for each maze symbol.
globalThis.App = globalThis.App || {};

App.themes = {
  grounds: {
    floor: "dirt",        // floor style in render.js
    page: "#07090f",
    path: "#2b2f3d",
    pathSpeck: ["#363b4b", "#232734", "#3d4252"],
    ground: "#131d1b",
    walls: { "#": "hedge", "F": "fence", "G": "grave", "S": "stone" },
    hedge: { shadow: "#0a120f", base: "#1d4231", leaves: ["#27573c", "#336c48", "#183829", "#42805a"] },
    fence: { iron: "#59637a", tip: "#97a3bb" },
    grave: { stone: "#8d93a3", edge: "#565c6e", moss: "#47694e" },
    stone: { base: "#565269", light: "#716c88", mortar: "#312e40" },
    crypt: { floor: "#17131f", line: "#241e30", coffin: "#4b3340", coffinLid: "#694858", gate: "#a08a56" },
    soul: { core: "#f0fdff", body: "#9be8f2", glow: "110,220,240" },
    fire: { glow: "255,196,84", outer: "#ff8a2b", inner: "#ffe08a", core: "#fffbe6",
            bowl: "#8c7b5a", bowlDark: "#5b4f3a" },
    fleeing: "#fff0c4",   // the undead are bleached toward this by holy fire
    haunt: "178,120,255", // glow of an ornament wall as the ghost passes
    lantern: "255,186,92",
    night: "5,8,22",
    nightStrength: 0.5,
    text: "#e9e4d4",
    textDim: "#a3a6b8",
    accent: "#ffc26b"
  },

  manor: {
    floor: "boards",
    page: "#0b0708",
    path: "#33282a",
    pathSpeck: ["#3b2f30", "#2c2224", "#403234"],
    walls: { "#": "panel", "F": "panel", "G": "portrait", "S": "stone" },
    panel: { top: "#6b3b2e", edge: "#8d5540", paper: "#2c5247", stripe: "#36624f",
             board: "#472620", candle: "#ffd27a" },
    portrait: { frame: "#c99a3f", frameDark: "#7d5a1f", canvas: "#1a1620", skin: "#b9a99a", coat: "#3d3350" },
    stone: { base: "#5d5560", light: "#786f7c", mortar: "#332c36" },
    crypt: { floor: "#17131f", line: "#241e30", coffin: "#4b3340", coffinLid: "#694858", gate: "#a08a56" },
    soul: { core: "#f0fdff", body: "#9be8f2", glow: "110,220,240" },
    fire: { glow: "255,196,84", outer: "#ff8a2b", inner: "#ffe08a", core: "#fffbe6",
            bowl: "#b08d4a", bowlDark: "#6d5426" },
    fleeing: "#fff0c4",
    haunt: "178,120,255",
    lantern: "255,186,92",
    night: "10,5,14",
    nightStrength: 0.42,
    text: "#f0e6d6",
    textDim: "#b5a59c",
    accent: "#ffc26b"
  },

  crypt: {
    floor: "slabs",
    page: "#05080a",
    path: "#232b30",
    pathSpeck: ["#2b353b", "#1b2226", "#313c42"],
    walls: { "#": "rock", "F": "rock", "G": "tomb", "S": "stone" },
    rock: { base: "#27373a", stones: ["#41585a", "#4a6463", "#395052"], shade: "#121c1e",
            bone: "#cfc8ae", boneDark: "#23282a" },
    tomb: { slab: "#aab3bd", edge: "#66707c", carve: "#7f8994" },
    stone: { base: "#6a4f58", light: "#856570", mortar: "#33242b" },
    crypt: { floor: "#170f14", line: "#271a21", coffin: "#4b3340", coffinLid: "#7a4c5c", gate: "#a08a56" },
    soul: { core: "#f0fdff", body: "#9be8f2", glow: "110,220,240" },
    fire: { glow: "255,196,84", outer: "#ff8a2b", inner: "#ffe08a", core: "#fffbe6",
            bowl: "#cfc8ae", bowlDark: "#7d7763" },
    fleeing: "#fff0c4",
    haunt: "178,120,255",
    lantern: "255,180,84",
    night: "2,6,10",
    nightStrength: 0.62,
    text: "#e3ebe6",
    textDim: "#98a8a6",
    accent: "#ffc26b"
  }
};

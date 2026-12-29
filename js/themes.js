// How each level looks. Nothing here affects the rules.
// "walls" says which drawing style in render.js is used for each maze symbol.
globalThis.App = globalThis.App || {};

App.themes = {
  grounds: {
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
  }
};

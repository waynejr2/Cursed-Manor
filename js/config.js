// Settings shared by the whole game. The title is written here and nowhere else.
globalThis.App = globalThis.App || {};

App.config = {
  title: "Cursed Manor",
  stepsPerSecond: 60, // rules always run at this rate, whatever the monitor does
  playerSpeed: 6,     // tiles per second
  catchDistance: 0.6, // how close, in tiles, an enemy must be to catch you
  caughtSeconds: 1.4, // pause after being caught, before positions reset
  enemies: {
    // waitSeconds: time spent in the crypt before coming out
    zombie: { speed: 5, waitSeconds: 2 }
  }
};

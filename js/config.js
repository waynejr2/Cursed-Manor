// Settings shared by the whole game. The title is written here and nowhere else.
globalThis.App = globalThis.App || {};

App.config = {
  title: "Cursed Manor",
  stepsPerSecond: 60, // rules always run at this rate, whatever the monitor does
  playerSpeed: 6      // tiles per second
};

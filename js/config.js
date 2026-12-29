// Settings shared by the whole game. The title is written here and nowhere else.
globalThis.App = globalThis.App || {};

App.config = {
  title: "Cursed Manor",
  stepsPerSecond: 60, // rules always run at this rate, whatever the monitor does
  playerSpeed: 6,     // tiles per second
  // How far before or after the center of an opening a turn still counts,
  // in tiles. The gravekeeper cuts the corner.
  earlyTurn: 0.45,
  lateTurn: 0.6,
  // Pressed later than that, the gravekeeper steps back to an opening missed by
  // up to goBackTiles, unless the same turn is coming up ahead or an enemy is
  // within goBackSafeTiles of the missed opening.
  goBackTiles: 1.7,
  goBackSafeTiles: 3,
  catchDistance: 0.5, // how close, in tiles, an enemy must be to catch you
  caughtSeconds: 1.4, // pause after being caught, before positions reset

  lives: 3,
  points: {
    soul: 10,
    fire: 50,
    burn: [200, 400, 800, 1600], // 1st, 2nd, 3rd, 4th enemy caught in one fire
    lifeLeft: 500                // for each life left when all souls are collected
  },

  // Chosen on the title screen. The numbers below are for Normal.
  //   enemySpeed   multiplies every enemy's speed
  //   fireSeconds  replaces holyFire.seconds
  defaultDifficulty: "normal",
  difficulties: [
    { id: "easy", name: "Easy", enemySpeed: 0.85, fireSeconds: 9 },
    { id: "normal", name: "Normal", enemySpeed: 1, fireSeconds: 7 },
    { id: "hard", name: "Hard", enemySpeed: 1.1, fireSeconds: 5 }
  ],

  maxEnemySpeed: 5.6, // whatever the level and difficulty, you can outrun them

  holyFire: {
    seconds: 7,         // how long the undead flee
    warningSeconds: 2,  // they flicker for this long before it ends
    fleeSpeed: 2.8,
    burnDistance: 0.8,  // how close you must be to catch a fleeing enemy
    returnSpeed: 9,     // a caught enemy's ashes flying back to the crypt
    riseSeconds: 3      // rest in the coffin, counted once the fire is out
  },

  // Shared settings:
  //   speed          tiles per second
  //   waitSeconds    time spent in the crypt before coming out
  //   chaseSeconds   how long it hunts before losing interest...
  //   wanderSeconds  ...and heads for its home corner for this long
  enemies: {
    // Slow, but rarely gives up.
    zombie: { speed: 3.6, waitSeconds: 2, chaseSeconds: 14, wanderSeconds: 7 },

    // Quick, with a short attention span. Aims aheadTiles in front of you.
    // Drifts through tombstones at graveSpeed tiles per second, then must wait
    // graveRestSeconds before the next. Never enters one while you are within
    // graveSafeTiles of it, so it cannot come out on top of you.
    ghost: {
      speed: 4.4, waitSeconds: 7, chaseSeconds: 8, wanderSeconds: 9,
      aheadTiles: 6, graveSpeed: 2.2, graveRestSeconds: 12, graveSafeTiles: 4
    },

    // Dashes, then stops to rattle. Aims past you, on the side away from the
    // zombie, by up to reachTiles.
    skeleton: {
      speed: 5, waitSeconds: 14, chaseSeconds: 10, wanderSeconds: 8,
      reachTiles: 8, dashSeconds: 1.5, restSeconds: 0.9
    },

    // Closes in fast from afar. Turns and backs off slowly once you are nearer
    // than retreatTiles, and returns when you are beyond returnTiles.
    vampire: {
      speed: 5.4, waitSeconds: 21, chaseSeconds: 16, wanderSeconds: 5,
      retreatTiles: 5, returnTiles: 9, retreatSpeed: 4.4
    }
  }
};

// Saving and loading. If the browser refuses, the game still plays; it just
// forgets when closed.
globalThis.App = globalThis.App || {};

App.storage = (function () {
  const KEY = "gravekeeper-save"; // changing this loses everyone's saved scores

  // Saved data: { difficulty: id, muted: bool, best: { difficultyId: score } }
  // Anything missing or damaged falls back to a safe value.
  function load(difficultyIds, defaultDifficulty) {
    let raw = null;
    try {
      raw = JSON.parse(localStorage.getItem(KEY));
    } catch (error) { /* no access, or not valid data */ }
    if (!raw || typeof raw !== "object") raw = {};

    const save = {
      difficulty: difficultyIds.includes(raw.difficulty) ? raw.difficulty : defaultDifficulty,
      muted: raw.muted === true,
      best: {}
    };
    difficultyIds.forEach(function (id) {
      const score = raw.best ? raw.best[id] : 0;
      save.best[id] = Number.isFinite(score) && score > 0 ? Math.floor(score) : 0;
    });
    return save;
  }

  function store(save) {
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch (error) { /* carry on without saving */ }
  }

  return { load: load, store: store };
})();

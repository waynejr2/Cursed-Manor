// Turns key presses into command names. Knows nothing about the rules.
globalThis.App = globalThis.App || {};

App.input = (function () {
  const KEYS = {
    ArrowUp: "up",       KeyW: "up",
    ArrowDown: "down",   KeyS: "down",
    ArrowLeft: "left",   KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    KeyP: "pause",
    KeyF: "fullscreen",
    KeyM: "mute",
    KeyQ: "quit",
    Enter: "confirm", NumpadEnter: "confirm", Space: "confirm"
  };

  function start(onCommand) {
    window.addEventListener("keydown", function (event) {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const name = KEYS[event.code];
      if (!name) return;
      event.preventDefault();
      if (!event.repeat) onCommand(name);
    });
    window.addEventListener("blur", function () { onCommand("focusLost"); });
  }

  return { start: start };
})();

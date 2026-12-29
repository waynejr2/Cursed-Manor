// All sound, made in code. Reacts to game events; never affects the rules.
globalThis.App = globalThis.App || {};

App.audio = (function () {
  const MASTER_VOLUME = 0.5;
  // Music: semitones above A, one entry per beat, null for silence.
  const MELODY = [0, null, 7, null, 8, 7, 3, null, 0, null, 5, null, 6, null, 7, null];
  const BASS = [0, null, null, null, 0, null, null, null, -4, null, null, null, -5, null, null, null];

  let context = null; // created on the first key press, as browsers require
  let master = null;
  let noise = null;
  let muted = false;
  let soulStep = 0;
  let beat = 0;
  let nextBeatAt = 0;

  function pitch(semitones) {
    return 220 * Math.pow(2, semitones / 12);
  }

  function unlock() {
    if (!context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      context = new Context();
      master = context.createGain();
      master.gain.value = muted ? 0 : MASTER_VOLUME;
      const limiter = context.createDynamicsCompressor();
      master.connect(limiter);
      limiter.connect(context.destination);

      noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (context.state === "suspended") context.resume();
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, context.currentTime, 0.02);
  }

  // Quick attack, then fade away.
  function envelope(at, volume, seconds) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    gain.connect(master);
    return gain;
  }

  // A tone sliding from one frequency to another.
  function tone(type, from, to, delay, seconds, volume) {
    const at = context.currentTime + delay;
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + seconds);
    source.connect(envelope(at, volume, seconds));
    source.start(at);
    source.stop(at + seconds + 0.02);
  }

  // Filtered noise sliding between two frequencies: wind, flame, ash.
  function rush(from, to, seconds, volume) {
    const at = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + seconds);
    source.connect(filter);
    filter.connect(envelope(at, volume, seconds));
    source.start(at);
    source.stop(at + seconds + 0.02);
  }

  function chimes(notes, gap, seconds, volume) {
    notes.forEach(function (note, i) {
      tone("triangle", pitch(note), pitch(note), i * gap, seconds, volume);
    });
  }

  const SOUNDS = {
    soul: function () {
      const note = [12, 15, 19, 15][soulStep++ % 4];
      tone("sine", pitch(note), pitch(note + 5), 0, 0.09, 0.16);
    },
    fire: function () {
      rush(300, 2600, 0.7, 0.5);
      chimes([0, 4, 7, 12, 16], 0.06, 0.5, 0.22);
    },
    // Each enemy caught in one fire sounds higher than the last.
    burn: function (event) {
      const lift = (event.combo - 1) * 4;
      rush(2400, 200, 0.45, 0.45);
      tone("sawtooth", pitch(lift), pitch(lift + 19), 0, 0.3, 0.14);
      tone("triangle", pitch(lift + 12), pitch(lift + 24), 0.12, 0.35, 0.22);
    },
    caught: function () {
      tone("sawtooth", 330, 55, 0, 0.9, 0.22);
      tone("square", 247, 41, 0.08, 1, 0.1);
      rush(900, 90, 0.9, 0.3);
    },
    gameover: function () { chimes([0, -2, -4, -5, -12], 0.34, 1.1, 0.3); },
    cleared: function () { chimes([0, 4, 7, 12, 16, 19, 24], 0.11, 0.8, 0.24); },
    victory: function () {
      chimes([0, 4, 7, 12, 7, 12, 16, 19, 16, 19, 24, 28], 0.16, 1.2, 0.22);
      chimes([-12, -5, -12, 0], 0.48, 1.6, 0.24);
    }
  };

  function play(events) {
    if (!context || muted) return;
    events.forEach(function (event) {
      if (SOUNDS[event.type]) SOUNDS[event.type](event);
    });
  }

  // Call every frame. Plays quiet music, faster and brighter during holy fire.
  function updateMusic(playing, fireBurning) {
    if (!context) return;
    const now = context.currentTime;
    if (!playing || muted) {
      nextBeatAt = 0;
      return;
    }
    if (nextBeatAt === 0) nextBeatAt = now + 0.05;
    if (now < nextBeatAt - 0.05) return;
    const lift = fireBurning ? 5 : 0;
    const note = MELODY[beat % MELODY.length];
    const low = BASS[beat % BASS.length];
    const delay = Math.max(0, nextBeatAt - now);
    if (note !== null) tone("triangle", pitch(note + lift), pitch(note + lift), delay, 0.5, 0.075);
    if (low !== null) tone("sine", pitch(low - 12 + lift), pitch(low - 12 + lift), delay, 1, 0.13);
    beat++;
    nextBeatAt = Math.max(nextBeatAt, now) + (fireBurning ? 0.15 : 0.29);
  }

  return { unlock: unlock, setMuted: setMuted, play: play, updateMusic: updateMusic };
})();

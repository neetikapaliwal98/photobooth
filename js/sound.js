// Every sound is synthesised with the Web Audio API. No audio files.
const Sound = (() => {
  let ac = null, noise = null;

  // Must be called from a tap or click, or browsers keep audio muted.
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac) {
      ac = new AC();
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === "suspended") ac.resume();
  }

  function envelope(at, peak, length) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    g.connect(ac.destination);
    return g;
  }

  function tone(freq, delay, length, peak, type = "sine") {
    if (!ac) return;
    const at = ac.currentTime + delay;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.connect(envelope(at, peak, length));
    o.start(at);
    o.stop(at + length + 0.02);
  }

  function hiss(delay, length, peak, freq, q) {
    if (!ac) return;
    const at = ac.currentTime + delay;
    const src = ac.createBufferSource();
    const band = ac.createBiquadFilter();
    src.buffer = noise;
    band.type = "bandpass";
    band.frequency.value = freq;
    band.Q.value = q;
    src.connect(band);
    band.connect(envelope(at, peak, length));
    src.start(at, 0, length + 0.02);
  }

  return {
    unlock,
    beep: () => tone(880, 0, 0.14, 0.14),
    shutter() { // mirror up, mirror down
      hiss(0, 0.05, 0.9, 3200, 0.8);
      tone(160, 0, 0.05, 0.25, "square");
      hiss(0.085, 0.09, 0.6, 1800, 0.7);
    },
    printer(seconds) {
      for (let t = 0; t < seconds; t += 0.13) {
        hiss(t, 0.09, 0.22, 900 + (t % 0.39) * 1600, 3);
        tone(95, t, 0.07, 0.05, "sawtooth");
      }
    },
    ding() { tone(1319, 0, 0.5, 0.15); tone(1760, 0.11, 0.7, 0.12); },
  };
})();

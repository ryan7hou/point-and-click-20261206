// Procedural sound, all of it made by the Web Audio API at run time: no
// audio files, nothing to download. Created on the first user gesture.

export function makeSounds() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        context = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, dur, type, gain) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  return {
    click() { tone(660, 0.07, 'sine', 0.08); },
    step() { tone(220, 0.05, 'triangle', 0.05); },
    pickup() { tone(520, 0.08, 'sine', 0.08); setTimeout(() => tone(780, 0.1, 'sine', 0.08), 70); },
    success() {
      [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'sine', 0.1), i * 90));
    },
    error() { tone(140, 0.18, 'sawtooth', 0.06); },
    toggleMute() {
      muted = !muted;
      if (!muted) tone(440, 0.06, 'sine', 0.06);
      return muted;
    },
  };
}

// Tiny synthesized sounds (WebAudio, no files): a click for a cut, a two-note chime
// for a good weld, a low buzz for a miss, a tick when the clock runs low, and a
// little arpeggio at the end. The context is created on the first gesture, so no
// sound ever plays before the player interacts.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, at, dur, type, gain) {
    const audio = ensure();
    if (audio === null || muted) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, audio.currentTime + at);
    amp.gain.linearRampToValueAtTime(gain, audio.currentTime + at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + at + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(audio.currentTime + at);
    osc.stop(audio.currentTime + at + dur + 0.05);
  }

  return {
    click() { tone(660, 0, 0.07, 'triangle', 0.08); },
    good() { tone(523, 0, 0.12, 'sine', 0.12); tone(784, 0.09, 0.18, 'sine', 0.12); },
    bad() { tone(160, 0, 0.22, 'sawtooth', 0.06); },
    tick() { tone(980, 0, 0.05, 'square', 0.04); },
    fanfare() { [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.11, 0.22, 'sine', 0.12)); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}

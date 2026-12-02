// SUNSPROUT GARDEN — all sound synthesised with WebAudio, no files, no network.
// A tiny kit: each cue is a short envelope over one or two oscillators, plus a filtered
// noise burst for water and a low thud for a dying plant. Nothing plays before the first
// user gesture (browsers block it), so the context is created lazily.

export function createAudio() {
  let ctx = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { enabled = false; return null; }
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.3, slideTo = null, delay = 0) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp); amp.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain = 0.18, filterFreq = 1200, delay = 0) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const frames = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, frames, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const amp = c.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(amp); amp.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  // ---- cues -----------------------------------------------------------

  const cues = {
    plant() { tone(330, 0.12, 'triangle', 0.26, 520); tone(660, 0.1, 'sine', 0.1, 780, 0.05); },
    water() { noise(0.26, 0.16, 1600); tone(880, 0.1, 'sine', 0.06, 1180, 0.04); },
    harvest() { tone(523, 0.1, 'square', 0.14); tone(659, 0.1, 'square', 0.14, null, 0.07); tone(784, 0.16, 'square', 0.14, null, 0.14); },
    buy() { tone(900, 0.07, 'sine', 0.18); tone(1200, 0.09, 'sine', 0.14, null, 0.05); },
    select() { tone(720, 0.05, 'sine', 0.1); },
    error() { tone(200, 0.13, 'sawtooth', 0.12, 150); },
    clear() { noise(0.1, 0.1, 800); tone(420, 0.09, 'triangle', 0.12, 620); },
    die() { tone(180, 0.32, 'sawtooth', 0.14, 90); },
    day() { tone(392, 0.14, 'sine', 0.16); tone(523, 0.16, 'sine', 0.14, null, 0.11); tone(659, 0.2, 'sine', 0.12, null, 0.22); },
    season() { tone(523, 0.18, 'triangle', 0.18); tone(784, 0.18, 'triangle', 0.16, null, 0.14); tone(1046, 0.28, 'sine', 0.16, null, 0.28); },
    over() { tone(523, 0.24, 'triangle', 0.18); tone(440, 0.24, 'triangle', 0.16, null, 0.2); tone(392, 0.4, 'triangle', 0.16, null, 0.42); },
    whoosh() { noise(0.18, 0.08, 1000); },
  };

  return {
    play(name) {
      if (!enabled) return;
      const cue = cues[name];
      if (cue) cue();
    },
    unlock() { ensure(); },
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; return enabled; },
  };
}
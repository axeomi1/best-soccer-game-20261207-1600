// Synthesised sound: every effect is built from oscillators and noise when
// it is asked for, so the game ships no audio files. The context is created
// lazily on the first user gesture, as browsers require.

export function makeAudio() {
  let ctx = null;
  let master = null;

  const ensure = () => {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  };

  const tone = (freq, dur, type, vol, slideTo) => {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + dur);
  };

  const noise = (dur, vol, low = 400, high = 2400) => {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (low + high) / 2;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
  };

  return {
    unlock: ensure,
    kick: (power) => tone(140 - power * 40, 0.12, 'sine', 0.5, 55),
    bounce: () => tone(220, 0.05, 'triangle', 0.12),
    whistle: (long = false) => {
      tone(2350, long ? 0.7 : 0.18, 'square', 0.08);
      if (long) setTimeout(() => tone(2350, 0.9, 'square', 0.08), 500);
    },
    goal: () => {
      noise(1.1, 0.5, 500, 3000);
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.22), i * 95));
    },
    save: () => {
      noise(0.3, 0.3, 600, 2600);
      tone(392, 0.2, 'triangle', 0.18);
    },
    fulltime: () => {
      tone(2350, 0.25, 'square', 0.08);
      setTimeout(() => tone(2350, 0.25, 'square', 0.08), 320);
      setTimeout(() => tone(2350, 0.8, 'square', 0.09), 640);
    },
  };
}

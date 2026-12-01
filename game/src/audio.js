// PRISM PULSE — audio.js
// Semua suara dibuat dengan WebAudio synth (oscillator + gain envelope),
// tanpa file audio. AudioContext baru dibuat setelah interaksi pertama user.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      return true;
    } catch (err) {
      return false;
    }
  }

  function tone(freqStart, freqEnd, duration, type, volume, when = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noise(duration, volume, when = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    // Panggil dari interaksi pertama (klik / tombol) untuk membuka audio.
    unlock() {
      ensure();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    shoot() {
      tone(720, 320, 0.08, 'square', 0.12);
    },
    kill() {
      tone(520, 1040, 0.16, 'sine', 0.2);
      tone(780, 1560, 0.12, 'sine', 0.12, 0.05);
    },
    absorb() {
      tone(900, 180, 0.22, 'sawtooth', 0.14);
    },
    absorbFail() {
      tone(180, 120, 0.12, 'sine', 0.12);
    },
    bounce() {
      tone(1900, 1500, 0.07, 'triangle', 0.16);
    },
    hit() {
      tone(140, 60, 0.3, 'sawtooth', 0.25);
      noise(0.15, 0.15);
    },
    dash() {
      noise(0.12, 0.18);
    },
    waveClear() {
      tone(523, 523, 0.12, 'sine', 0.18);
      tone(659, 659, 0.12, 'sine', 0.18, 0.1);
      tone(784, 784, 0.2, 'sine', 0.2, 0.2);
    },
    gameOver() {
      tone(392, 392, 0.18, 'sine', 0.2);
      tone(311, 311, 0.18, 'sine', 0.2, 0.16);
      tone(233, 155, 0.4, 'sine', 0.22, 0.32);
    },
    pickup() {
      tone(880, 1320, 0.12, 'sine', 0.16);
    },
  };
}

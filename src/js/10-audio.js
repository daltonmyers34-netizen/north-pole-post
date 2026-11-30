/* ---------- Sound: everything is synthesized, nothing is downloaded ---------- */
const Sound = (() => {
  let ctx = null, master, sfxBus, musicBus, noiseBuf, scratch = null, musicOn = false, musicTimer = null, nextNoteT = 0, tuneI = 0, noteI = 0;
  const N = { 'B3': 246.94, 'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.0, 'A4': 440.0, 'B4': 493.88, 'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.0 };
  // Three traditional carols (all long in the public domain), as [note, beats].
  const TUNES = [
    { bpm: 132, notes: 'E4 1,E4 1,E4 2,E4 1,E4 1,E4 2,E4 1,G4 1,C4 1.5,D4 .5,E4 4,F4 1,F4 1,F4 1.5,F4 .5,F4 1,E4 1,E4 1,E4 .5,E4 .5,E4 1,D4 1,D4 1,E4 1,D4 2,G4 2,E4 1,E4 1,E4 2,E4 1,E4 1,E4 2,E4 1,G4 1,C4 1.5,D4 .5,E4 4,F4 1,F4 1,F4 1.5,F4 .5,F4 1,E4 1,E4 1,E4 .5,E4 .5,G4 1,G4 1,F4 1,D4 1,C4 4,- 2' },
    { bpm: 126, notes: 'G4 1.5,F4 .5,E4 1,D4 1,C4 1,D4 1,E4 1,C4 1,D4 .5,E4 .5,F4 .5,D4 .5,E4 1.5,D4 .5,C4 1,B3 1,C4 2,G4 1.5,F4 .5,E4 1,D4 1,C4 1,D4 1,E4 1,C4 1,D4 .5,E4 .5,F4 .5,D4 .5,E4 1.5,D4 .5,C4 1,B3 1,C4 2,D4 1.5,E4 .5,F4 1,D4 1,E4 1.5,F4 .5,G4 1,D4 1,E4 .5,F#4 .5,G4 1,A4 .5,B4 .5,C5 1,B4 1,A4 1,G4 2,G4 1.5,F4 .5,E4 1,D4 1,C4 1,D4 1,E4 1,C4 1,A4 .5,A4 .5,A4 .5,A4 .5,G4 1.5,F4 .5,E4 1,D4 1,C4 2,- 2' },
    { bpm: 150, notes: 'G4 1,C5 1,C5 .5,D5 .5,C5 .5,B4 .5,A4 1,A4 1,A4 1,D5 1,D5 .5,E5 .5,D5 .5,C5 .5,B4 1,G4 1,G4 1,E5 1,E5 .5,F5 .5,E5 .5,D5 .5,C5 1,A4 1,G4 .5,G4 .5,A4 1,D5 1,B4 1,C5 2,- 2' },
  ].map((t) => ({ bpm: t.bpm, notes: t.notes.split(',').map((s) => { const [n, b] = s.split(' '); return [n, parseFloat(b)]; }) }));

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.0; musicBus.connect(master);
      const len = ctx.sampleRate * 1.5;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }
  function unlock() { const c = ensure(); if (c && c.state === 'suspended') c.resume().catch(() => {}); }
  const sfxOn = () => S.settings.sfx !== 'off' && ensure() && ctx.state === 'running';

  function tone(freq, t, dur, { type = 'sine', gain = 0.2, bus = sfxBus, attack = 0.005, glide = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * glide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, { freq = 4000, q = 1, gain = 0.2, type = 'bandpass', sweep = 0, bus = sfxBus } = {}) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.03, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function box(freq, t, dur, gain, bus) { // music-box pluck
    tone(freq, t, dur, { gain, bus, type: 'sine' });
    tone(freq * 3.01, t, dur * 0.35, { gain: gain * 0.22, bus, type: 'sine' });
    tone(freq * 2, t, dur * 0.6, { gain: gain * 0.12, bus, type: 'triangle' });
  }

  const api = {
    unlock,
    chime(step = 0) { if (!sfxOn()) return; const t = ctx.currentTime; const sc = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5]; box(sc[((step % sc.length) + sc.length) % sc.length], t, 1.1, 0.16, sfxBus); },
    sparkle() { if (!sfxOn()) return; const t = ctx.currentTime; [1568, 2093, 2637, 3136].forEach((f, i) => tone(f * (1 + Math.random() * 0.01), t + i * 0.045, 0.5, { gain: 0.05 })); },
    bells(n = 5) { if (!sfxOn()) return; const t = ctx.currentTime; for (let i = 0; i < n; i++) { const tt = t + i * 0.13 + Math.random() * 0.02; noise(tt, 0.12, { freq: 6200, q: 9, gain: 0.16 }); tone(3900 + Math.random() * 300, tt, 0.16, { gain: 0.035 }); tone(5200 + Math.random() * 300, tt, 0.12, { gain: 0.025 }); } },
    thud() { if (!sfxOn()) return; const t = ctx.currentTime; tone(130, t, 0.28, { gain: 0.5, glide: 0.35 }); noise(t, 0.09, { freq: 500, q: 0.7, gain: 0.3, type: 'lowpass' }); },
    whoosh() { if (!sfxOn()) return; noise(ctx.currentTime, 1.1, { freq: 500, q: 0.9, gain: 0.25, sweep: 9 }); },
    pop() { if (!sfxOn()) return; tone(520, ctx.currentTime, 0.12, { gain: 0.2, glide: 2.2 }); },
    paper() { if (!sfxOn()) return; noise(ctx.currentTime, 0.35, { freq: 2600, q: 0.6, gain: 0.12, sweep: 0.5 }); },
    giggle() { if (!sfxOn()) return; const t = ctx.currentTime; [0, 1, 2, 3, 4].forEach((i) => tone(880 + (i % 2 ? 260 : 0) + i * 40, t + i * 0.09, 0.09, { type: 'triangle', gain: 0.14, glide: 1.25 })); },
    poof() { if (!sfxOn()) return; noise(ctx.currentTime, 0.25, { freq: 900, q: 0.5, gain: 0.14, type: 'lowpass', sweep: 0.4 }); },
    fanfare() { if (!sfxOn()) return; const t = ctx.currentTime; [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => box(f, t + i * 0.11, 1.4, 0.15, sfxBus)); api.bells(6); },
    hohoho() { if (!sfxOn()) return; const t = ctx.currentTime; [0, 0.26, 0.52].forEach((d, i) => tone(155 - i * 12, t + d, 0.2, { type: 'sawtooth', gain: 0.1, glide: 0.75 })); },
    /* quill scratch: a running filtered-noise bed whose level follows the pen */
    scratchLevel(v) {
      if (!sfxOn()) { if (scratch) scratch.g.gain.value = 0; return; }
      if (!scratch) {
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = 1.4; g.gain.value = 0;
        s.connect(f); f.connect(g); g.connect(sfxBus); s.start();
        scratch = { s, f, g };
      }
      const t = ctx.currentTime;
      scratch.g.gain.setTargetAtTime(clamp(v, 0, 1) * 0.055, t, 0.03);
      scratch.f.frequency.setTargetAtTime(2600 + v * 2600 + Math.random() * 500, t, 0.05);
    },
    get music() { return musicOn; },
    setMusic(on) {
      if (!ensure()) return false;
      unlock();
      musicOn = !!on;
      musicBus.gain.setTargetAtTime(musicOn ? 0.55 : 0, ctx.currentTime, 0.25);
      clearInterval(musicTimer);
      if (musicOn) {
        nextNoteT = ctx.currentTime + 0.15;
        const pump = () => {
          if (!ctx || ctx.state !== 'running') return;
          while (nextNoteT < ctx.currentTime + 0.6) {
            const tune = TUNES[tuneI % TUNES.length], beat = 60 / tune.bpm, [n, b] = tune.notes[noteI];
            if (n !== '-') { box(N[n] * 2, nextNoteT, Math.max(0.5, b * beat * 1.6), 0.11, musicBus); box(N[n], nextNoteT, b * beat * 1.2, 0.035, musicBus); }
            nextNoteT += b * beat;
            if (++noteI >= tune.notes.length) { noteI = 0; tuneI++; }
          }
        };
        pump(); musicTimer = setInterval(pump, 200);
      }
      return musicOn;
    },
  };
  ['pointerdown', 'keydown', 'touchend', 'click'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });
  return api;
})();

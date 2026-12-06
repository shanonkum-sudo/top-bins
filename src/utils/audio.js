// ---- Lobby music tracks (all generated live with the Web Audio API) ----
// 0 = rest. Each pattern is 32 steps (4 bars of 8). drums: 'arcade' | 'lofi' | 'stomp'
const TRACKS = [
  {
    id: 'chiptune',
    name: 'CHIPTUNE LOBBY',
    stepMs: 145,
    bassType: 'sawtooth', bassCut: 450, bassGain: 0.25, bassLen: 0.12,
    leadType: 'square', leadGain: 0.12, leadLen: 0.11,
    drums: 'arcade',
    bass: [
      130.81, 130.81, 130.81, 155.56, 130.81, 196.00, 130.81, 155.56,
      103.83, 103.83, 103.83, 130.81, 103.83, 155.56, 103.83, 130.81,
      116.54, 116.54, 116.54, 146.83, 116.54, 174.61, 116.54, 146.83,
      98.00, 98.00, 98.00, 130.81, 146.83, 155.56, 174.61, 196.00,
    ],
    lead: [
      523.25, 622.25, 783.99, 622.25, 1046.50, 783.99, 622.25, 783.99,
      415.30, 523.25, 622.25, 523.25, 830.61, 622.25, 523.25, 622.25,
      466.16, 587.33, 698.46, 587.33, 932.33, 698.46, 587.33, 698.46,
      783.99, 698.46, 622.25, 587.33, 622.25, 587.33, 523.25, 466.16,
    ],
  },
  {
    id: 'lofi',
    name: 'LO-FI BENCH',
    stepMs: 210,
    bassType: 'triangle', bassCut: 300, bassGain: 0.3, bassLen: 0.26,
    leadType: 'triangle', leadGain: 0.1, leadLen: 0.22,
    drums: 'lofi',
    bass: [
      110.00, 0, 0, 110.00, 0, 0, 164.81, 0,
      87.31, 0, 0, 87.31, 0, 0, 130.81, 0,
      130.81, 0, 0, 130.81, 0, 0, 196.00, 0,
      98.00, 0, 0, 98.00, 0, 0, 146.83, 0,
    ],
    lead: [
      440.00, 0, 523.25, 0, 659.25, 0, 523.25, 0,
      349.23, 0, 440.00, 0, 523.25, 0, 440.00, 0,
      392.00, 0, 523.25, 0, 659.25, 0, 783.99, 0,
      392.00, 0, 493.88, 0, 587.33, 0, 493.88, 0,
    ],
  },
  {
    id: 'stomp',
    name: 'STADIUM STOMP',
    stepMs: 165,
    bassType: 'square', bassCut: 380, bassGain: 0.2, bassLen: 0.13,
    leadType: 'square', leadGain: 0.1, leadLen: 0.13,
    drums: 'stomp',
    bass: [
      82.41, 82.41, 0, 82.41, 82.41, 0, 98.00, 0,
      65.41, 65.41, 0, 65.41, 65.41, 0, 98.00, 0,
      73.42, 73.42, 0, 73.42, 73.42, 0, 110.00, 0,
      61.74, 61.74, 0, 61.74, 61.74, 0, 92.50, 0,
    ],
    lead: [
      329.63, 0, 329.63, 0, 392.00, 0, 440.00, 493.88,
      523.25, 0, 523.25, 0, 493.88, 0, 440.00, 392.00,
      293.66, 0, 293.66, 0, 369.99, 0, 440.00, 369.99,
      493.88, 0, 493.88, 587.33, 0, 493.88, 440.00, 0,
    ],
  },
  {
    id: 'hymn',
    name: 'MATCHDAY HYMN',
    stepMs: 250,
    bassType: 'triangle', bassCut: 320, bassGain: 0.32, bassLen: 0.45,
    leadType: 'sawtooth', leadGain: 0.07, leadLen: 0.42,
    drums: 'hymn',
    bass: [
      146.83, 0, 0, 0, 146.83, 0, 0, 0,
      116.54, 0, 0, 0, 116.54, 0, 0, 0,
      174.61, 0, 0, 0, 174.61, 0, 0, 0,
      110.00, 0, 0, 0, 110.00, 0, 0, 0,
    ],
    lead: [
      587.33, 0, 698.46, 0, 880.00, 0, 783.99, 0,
      698.46, 0, 783.99, 0, 698.46, 0, 587.33, 0,
      523.25, 0, 698.46, 0, 880.00, 0, 1046.50, 0,
      880.00, 0, 783.99, 0, 698.46, 0, 659.25, 0,
    ],
  },
  {
    id: 'bounce',
    name: 'PENALTY PARTY',
    stepMs: 175,
    swing: 45, // shuffled, skipping feel (even steps long, odd steps short)
    bassType: 'triangle', bassCut: 600, bassGain: 0.34, bassLen: 0.14,
    leadType: 'triangle', leadGain: 0.2, leadLen: 0.2,
    drums: 'bounce',
    bass: [
      130.81, 0, 196.00, 0, 130.81, 0, 196.00, 0,
      174.61, 0, 261.63, 0, 174.61, 0, 261.63, 0,
      196.00, 0, 293.66, 0, 196.00, 0, 293.66, 0,
      130.81, 0, 196.00, 0, 130.81, 0, 0, 0,
    ],
    // sing-along terrace chant: long-short hook with gaps
    lead: [
      783.99, 0, 783.99, 0, 659.25, 0, 523.25, 0,
      698.46, 0, 698.46, 0, 880.00, 0, 698.46, 0,
      783.99, 0, 783.99, 0, 987.77, 0, 783.99, 587.33,
      659.25, 0, 783.99, 0, 1046.50, 0, 0, 0,
    ],
  },
  {
    id: 'night',
    name: 'NIGHT DRIVE',
    stepMs: 230,
    bassType: 'sine', bassCut: 400, bassGain: 0.42, bassLen: 0.8,
    leadType: 'sine', leadGain: 0.13, leadLen: 0.6,
    drums: 'trap',
    bass: [
      138.59, 0, 0, 0, 0, 0, 138.59, 0,
      110.00, 0, 0, 0, 0, 0, 110.00, 0,
      164.81, 0, 0, 0, 0, 0, 164.81, 0,
      123.47, 0, 0, 0, 0, 0, 123.47, 0,
    ],
    lead: [
      554.37, 0, 0, 0, 830.61, 0, 659.25, 0,
      659.25, 0, 0, 0, 880.00, 0, 659.25, 0,
      830.61, 0, 0, 0, 987.77, 0, 830.61, 0,
      739.99, 0, 0, 0, 987.77, 0, 622.25, 0,
    ],
  },
  {
    id: 'plugg',
    name: 'DREAMY PLUGG',
    stepMs: 190,
    bassType: 'sine', bassCut: 450, bassGain: 0.4, bassLen: 0.5,
    leadType: 'square', leadGain: 0.07, leadLen: 0.13,
    drums: 'plugg',
    bass: [
      155.56, 0, 0, 155.56, 0, 0, 155.56, 0,
      130.81, 0, 0, 130.81, 0, 0, 130.81, 0,
      103.83, 0, 0, 103.83, 0, 0, 103.83, 0,
      116.54, 0, 0, 116.54, 0, 0, 116.54, 0,
    ],
    lead: [
      622.25, 0, 783.99, 0, 932.33, 0, 1174.66, 932.33,
      523.25, 0, 622.25, 0, 783.99, 0, 932.33, 783.99,
      830.61, 0, 1046.50, 0, 1244.51, 0, 1046.50, 830.61,
      698.46, 0, 932.33, 0, 1174.66, 0, 932.33, 698.46,
    ],
  },
  {
    id: 'more_than_ever',
    name: 'Moderate',
    stepMs: 210,
    bassType: 'triangle', bassCut: 380, bassGain: 0.36, bassLen: 0.32,
    leadType: 'square', leadGain: 0.10, leadLen: 0.16,
    drums: 'trap',
    bass: [
      146.83, 0, 0, 146.83, 0, 146.83, 0, 0,
      116.54, 0, 0, 116.54, 0, 116.54, 0, 0,
      98.00, 0, 0, 98.00, 0, 98.00, 0, 0,
      110.00, 0, 0, 110.00, 0, 110.00, 130.81, 138.59,
    ],
    lead: [
      880.00, 0, 698.46, 587.33, 880.00, 0, 698.46, 659.25,
      932.33, 0, 698.46, 587.33, 932.33, 0, 783.99, 698.46,
      783.99, 0, 587.33, 466.16, 783.99, 0, 698.46, 659.25,
      880.00, 0, 659.25, 554.37, 659.25, 783.99, 698.46, 659.25,
    ],
  },
];

class RetroAudio {
  constructor() {
    this.ctx = null;
    this.isMusicPlaying = false;
    this.musicTimer = null;
    this.buttonSoundIndex = 0;
    this.trackIndex = 0;
    try {
      const saved = parseInt(localStorage.getItem('topBinsMusicTrack'), 10);
      if (Number.isInteger(saved) && saved >= 0 && saved < TRACKS.length) this.trackIndex = saved;
    } catch (e) { /* ignore */ }
  }

  init() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (e) {
      console.warn('AudioContext error:', e);
    }
    return this.ctx;
  }

  // Rotating retro arcade button clicks (8 unique variations)
  playBeep() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      const type = this.buttonSoundIndex % 8;
      this.buttonSoundIndex++;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (type === 0) {
        // Classic octave chirp
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1760, now + 0.04);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 1) {
        // Warm fifth jump
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(783.99, now + 0.05);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 2) {
        // Snappy low blip
        osc.type = 'square';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.06);
      } else if (type === 3) {
        // Rising sawtooth sweep
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 4) {
        // Retro coin collect (B5 -> E6)
        osc.type = 'square';
        osc.frequency.setValueAtTime(987.77, now);
        osc.frequency.setValueAtTime(1318.51, now + 0.045);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 5) {
        // Crisp bubble pop
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1250, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.045);
        osc.start(now);
        osc.stop(now + 0.045);
      } else if (type === 6) {
        // 3-note major triad chirp (D5 -> F#5 -> A5)
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(739.99, now + 0.03);
        osc.frequency.setValueAtTime(880.00, now + 0.06);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else {
        // Arcade laser pew
        osc.type = 'square';
        osc.frequency.setValueAtTime(1400, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.07);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.07);
        osc.start(now);
        osc.stop(now + 0.07);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
    } catch (e) {
      console.warn('Beep error:', e);
    }
  }

  getTrack() { return TRACKS[this.trackIndex]; }
  getTrackName() { return TRACKS[this.trackIndex].name; }
  getTrackIndex() { return this.trackIndex; }

  // Pick a track (wraps around). If music is playing it switches straight away.
  // If music is off it only changes the selection, so nothing starts unexpectedly.
  setTrack(index) {
    const n = TRACKS.length;
    this.trackIndex = ((index % n) + n) % n;
    try { localStorage.setItem('topBinsMusicTrack', String(this.trackIndex)); } catch (e) { /* ignore */ }
    if (this.isMusicPlaying) {
      this.stopLobbyMusic();
      this.startLobbyMusic();
    }
    return this.trackIndex;
  }
  nextTrack() { return this.setTrack(this.trackIndex + 1); }
  prevTrack() { return this.setTrack(this.trackIndex - 1); }

  toggleLobbyMusic() {
    if (this.isMusicPlaying) {
      this.stopLobbyMusic();
      return false;
    }
    return this.startLobbyMusic();
  }

  startLobbyMusic() {
    const ctx = this.init();
    if (!ctx) return false;

    // Always clear any old timer first so two tracks can never layer
    if (this.musicTimer) { clearTimeout(this.musicTimer); this.musicTimer = null; }
    this.isMusicPlaying = true;

    const track = TRACKS[this.trackIndex];
    let step = 0;

    const playStep = () => {
      if (!this.isMusicPlaying || !this.ctx || TRACKS[this.trackIndex] !== track) return;

      const now = this.ctx.currentTime;
      const idx = step % 32;

      const bFreq = track.bass[idx];
      if (bFreq) {
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        const bFilter = this.ctx.createBiquadFilter();
        bOsc.type = track.bassType;
        bOsc.frequency.setValueAtTime(bFreq, now);
        bFilter.type = 'lowpass';
        bFilter.frequency.setValueAtTime(track.bassCut, now);
        bGain.gain.setValueAtTime(track.bassGain, now);
        bGain.gain.exponentialRampToValueAtTime(0.01, now + track.bassLen);
        bOsc.connect(bFilter);
        bFilter.connect(bGain);
        bGain.connect(this.ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + track.bassLen);
      }

      const mFreq = track.lead[idx];
      if (mFreq) {
        const mOsc = this.ctx.createOscillator();
        const mGain = this.ctx.createGain();
        mOsc.type = track.leadType;
        mOsc.frequency.setValueAtTime(mFreq, now);
        mGain.gain.setValueAtTime(track.leadGain, now);
        mGain.gain.exponentialRampToValueAtTime(0.01, now + track.leadLen);
        mOsc.connect(mGain);
        mGain.connect(this.ctx.destination);
        mOsc.start(now);
        mOsc.stop(now + track.leadLen);
      }

      this.playMusicDrums(track.drums, idx, now);

      step++;
      const swing = track.swing ? (idx % 2 === 0 ? track.swing : -track.swing) : 0;
      this.musicTimer = setTimeout(playStep, track.stepMs + swing);
    };

    playStep();
    return true;
  }

  playMusicDrums(style, idx, now) {
    if (style === 'arcade') {
      if (idx % 8 === 4) this.playSynthesizedSnare(now);
      else this.playSynthesizedHiHat(now, idx % 2 === 0);
    } else if (style === 'lofi') {
      if (idx % 8 === 0) this.playMusicKick(now, 0.5);
      else if (idx % 8 === 4) this.playSynthesizedSnare(now, 0.08);
      if (idx % 2 === 1) this.playSynthesizedHiHat(now, false);
    } else if (style === 'stomp') {
      // stomp, stomp, clap
      if (idx % 8 === 0 || idx % 8 === 2) this.playMusicKick(now, 0.9);
      else if (idx % 8 === 4) this.playSynthesizedSnare(now, 0.22);
      if (idx % 2 === 1) this.playSynthesizedHiHat(now, false);
    } else if (style === 'hymn') {
      // slow, heavy floor-tom pulse with a soft clap
      if (idx % 8 === 0 || idx % 8 === 4) this.playMusicKick(now, 0.8);
      if (idx % 8 === 6) this.playSynthesizedSnare(now, 0.1);
    } else if (style === 'bounce') {
      if (idx % 8 === 0 || idx % 8 === 4) this.playMusicKick(now, 0.6);
      if (idx % 8 === 2 || idx % 8 === 6) this.playSynthesizedSnare(now, 0.1);
      if (idx % 2 === 1) this.playSynthesizedHiHat(now, false);
    } else if (style === 'trap') {
      // sparse trap: syncopated sub kick, soft clap, constant quiet hats
      if (idx % 8 === 0 || idx % 8 === 5) this.playMusicKick(now, 0.85);
      if (idx % 8 === 4) this.playSynthesizedSnare(now, 0.1);
      this.playSynthesizedHiHat(now, idx % 4 === 0);
    } else if (style === 'plugg') {
      if (idx % 8 === 0 || idx % 8 === 3 || idx % 8 === 6) this.playMusicKick(now, 0.7);
      if (idx % 8 === 4) this.playSynthesizedSnare(now, 0.12);
      if (idx % 2 === 1) this.playSynthesizedHiHat(now, false);
    }
  }

  playMusicKick(time, vol = 0.8) {
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, time);
      osc.frequency.exponentialRampToValueAtTime(40, time + 0.14);
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.14);
    } catch (e) {}
  }

  // 8-bit Snare hit (filtered noise burst)
  playSynthesizedSnare(time, vol = 0.18) {
    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1000, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.11);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.11);
    } catch (e) {}
  }

  // 8-bit Hi-Hat
  playSynthesizedHiHat(time, isAccented = false) {
    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.04);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7000, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(isAccented ? 0.08 : 0.04, time);
      gain.gain.exponentialRampToValueAtTime(0.005, time + 0.035);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(time);
      noise.stop(time + 0.035);
    } catch (e) {}
  }

  stopLobbyMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  // 16-bit bass strike thud
  playKick() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.18);

      gain.gain.setValueAtTime(1.0, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch (e) {}
  }

  // Granular tiered crowd cheers
  playCrowdRoar(tierKey = 'tapIn') {
    const ctx = this.init();
    if (!ctx) return;

    try {
      const durationMap = {
        tapIn: 1.0,
        throughBall: 1.5,
        hollywoodBall: 1.9,
        worldie: 2.4,
        topBins: 3.0,
        groan: 1.4,
      };

      const gainMap = {
        tapIn: 0.25,
        throughBall: 0.4,
        hollywoodBall: 0.6,
        worldie: 0.75,
        topBins: 0.95,
        groan: 0.45,
      };

      const duration = durationMap[tierKey] || 1.4;
      const peakGain = gainMap[tierKey] || 0.4;

      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';

      if (tierKey === 'groan') {
        filter.frequency.setValueAtTime(500, ctx.currentTime);
        filter.frequency.linearRampToValueAtTime(180, ctx.currentTime + duration);
      } else if (tierKey === 'topBins') {
        filter.frequency.setValueAtTime(650, ctx.currentTime);
        filter.frequency.linearRampToValueAtTime(1200, ctx.currentTime + 0.6);
      } else {
        filter.frequency.value = tierKey === 'worldie' ? 900 : tierKey === 'hollywoodBall' ? 750 : 550;
      }
      filter.Q.value = 1.0;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(peakGain, ctx.currentTime + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start();
      noise.stop(ctx.currentTime + duration);

      if (tierKey === 'topBins') {
        this.playAirHorn();
      }
    } catch (e) {}
  }

  playAirHorn() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      [466.16, 587.33].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.value = freq;

        const start = ctx.currentTime + 0.2;
        gain.gain.setValueAtTime(0.3, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + 0.45);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    } catch (e) {}
  }

  playChime(isTopBins = false) {
    const ctx = this.init();
    if (!ctx) return;

    try {
      const notes = isTopBins
        ? [261.63, 329.63, 392.0, 523.25, 659.25, 783.99]
        : [261.63, 329.63, 392.0, 523.25];
      const duration = 0.09;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'square';
        osc.frequency.value = freq;

        const startTime = ctx.currentTime + idx * duration;
        gain.gain.setValueAtTime(0.2, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
      });
    } catch (e) {}
  }

  playWhistle() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(2200, ctx.currentTime);
      osc.frequency.setValueAtTime(1800, ctx.currentTime + 0.08);
      osc.frequency.setValueAtTime(2400, ctx.currentTime + 0.16);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {}
  }

  // Sharp Two-Blast Referee Whistle for Cards / VAR Overturn
  playDoubleWhistle() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      [0, 0.22].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + offset;
        const dur = idx === 1 ? 0.3 : 0.15;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(2400, start);
        osc.frequency.setValueAtTime(2100, start + 0.05);
        osc.frequency.setValueAtTime(2600, start + 0.1);

        gain.gain.setValueAtTime(0.28, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur);
      });
    } catch (e) {}
  }

  // Low Radar Beep for VAR Check
  playVarBeep() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      [0, 0.35, 0.7].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + offset;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(620, start);

        gain.gain.setValueAtTime(0.2, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + 0.15);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.15);
      });
    } catch (e) {}
  }

  playInvalidBuzz() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(110, ctx.currentTime);
      osc.frequency.setValueAtTime(90, ctx.currentTime + 0.1);

      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch (e) {}
  }

  // --- NEW AUDIO EFFECTS FOR PRESS CONFERENCE & CARDS ---

  // Mechanical Camera Shutter Snap (📸)
  playCameraShutter() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      
      // 1. High-frequency click burst (noise)
      const bufferSize = Math.floor(ctx.sampleRate * 0.05);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(3500, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(now);
      noise.stop(now + 0.04);

      // 2. Mechanical winding / shutter click thump
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now + 0.04);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.09);

      oscGain.gain.setValueAtTime(0.25, now + 0.04);
      oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);

      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);
      osc.start(now + 0.04);
      osc.stop(now + 0.09);
    } catch (e) {}
  }

  // Electronic Flashbulb Charge / Tension Click
  playFlashbulbClick() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(3200, now + 0.06);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.06);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch (e) {}
  }

  // Sharp warning tone for cards / hardcore transition
  playCardFlash() {
    const ctx = this.init();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(440, now + 0.1);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {}
  }
}

export const sound = new RetroAudio();
// Polyphonic Web Audio Christmas Music Box + Sleigh Bells + Unboxing SFX Engine
(function () {
  const NOTE_MAP = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Gs4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, Bb5: 932.33, B5: 987.77,
    C6: 1046.50
  };

  // Track definitions: [noteOrArray, durationBeats]
  const TRACKS = [
    {
      id: "jingle",
      title: "Jingle Bells",
      bpm: 136,
      sleighOnBeats: true,
      melody: [
        ["E5", 1], ["E5", 1], ["E5", 2],
        ["E5", 1], ["E5", 1], ["E5", 2],
        ["E5", 1], ["G5", 1], ["C5", 1.5], ["D5", 0.5],
        ["E5", 4],
        ["F5", 1], ["F5", 1], ["F5", 1.5], ["F5", 0.5],
        ["F5", 1], ["E5", 1], ["E5", 1], ["E5", 0.5], ["E5", 0.5],
        ["E5", 1], ["D5", 1], ["D5", 1], ["E5", 1],
        ["D5", 2], ["G5", 2],

        ["E5", 1], ["E5", 1], ["E5", 2],
        ["E5", 1], ["E5", 1], ["E5", 2],
        ["E5", 1], ["G5", 1], ["C5", 1.5], ["D5", 0.5],
        ["E5", 4],
        ["F5", 1], ["F5", 1], ["F5", 1.5], ["F5", 0.5],
        ["F5", 1], ["E5", 1], ["E5", 1], ["E5", 0.5], ["E5", 0.5],
        ["G5", 1], ["G5", 1], ["F5", 1], ["D5", 1],
        ["C5", 4]
      ],
      chords: [
        [["C4", "E4", "G4"], "C3", 4],
        [["C4", "E4", "G4"], "C3", 4],
        [["C4", "E4", "G4"], "C3", 4],
        [["C4", "E4", "G4"], "C3", 4],
        [["F4", "A4", "C5"], "F3", 4],
        [["C4", "E4", "G4"], "C3", 4],
        [["D4", "Fs4", "A4"], "D3", 4],
        [["G4", "B4", "D5"], "G3", 4],

        [["C4", "E4", "G4"], "C3", 4],
        [["C4", "E4", "G4"], "C3", 4],
        [["C4", "E4", "G4"], "C3", 4],
        [["C4", "E4", "G4"], "C3", 4],
        [["F4", "A4", "C5"], "F3", 4],
        [["C4", "E4", "G4"], "C3", 4],
        [["G4", "B4", "D5"], "G3", 4],
        [["C4", "E4", "G4"], "C3", 4]
      ]
    },
    {
      id: "wish",
      title: "We Wish You a Merry Christmas",
      bpm: 132,
      sleighOnBeats: true,
      melody: [
        ["D5", 1],
        ["G5", 1], ["G5", 0.5], ["A5", 0.5], ["G5", 0.5], ["Fs5", 0.5],
        ["E5", 1], ["E5", 1], ["E5", 1],
        ["A5", 1], ["A5", 0.5], ["B5", 0.5], ["A5", 0.5], ["G5", 0.5],
        ["Fs5", 1], ["D5", 1], ["D5", 1],
        ["B5", 1], ["B5", 0.5], ["C6", 0.5], ["B5", 0.5], ["A5", 0.5],
        ["G5", 1], ["E5", 1], ["D5", 0.5], ["D5", 0.5],
        ["E5", 1], ["A5", 1], ["Fs5", 1],
        ["G5", 2], ["D5", 1],

        ["G5", 1], ["G5", 1], ["G5", 1],
        ["Fs5", 2], ["Fs5", 1],
        ["G5", 1], ["Fs5", 1], ["E5", 1],
        ["D5", 2], ["A5", 1],
        ["B5", 1], ["A5", 1], ["G5", 1],
        ["D6", 1], ["D5", 1], ["D5", 0.5], ["D5", 0.5],
        ["E5", 1], ["A5", 1], ["Fs5", 1],
        ["G5", 3]
      ],
      chords: [
        [["G4", "B4", "D5"], "G3", 1],
        [["G4", "B4", "D5"], "G3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["A4", "C5", "E5"], "A3", 3],
        [["D4", "Fs4", "A4"], "D3", 3],
        [["G4", "B4", "D5"], "B3", 3],
        [["E4", "G4", "B4"], "E3", 3],
        [["C4", "E4", "G4"], "A3", 2],
        [["D4", "Fs4", "A4"], "D3", 1],
        [["G4", "B4", "D5"], "G3", 3],

        [["G4", "B4", "D5"], "G3", 3],
        [["D4", "Fs4", "A4"], "D3", 3],
        [["E4", "G4", "B4"], "E3", 3],
        [["D4", "Fs4", "A4"], "D3", 3],
        [["G4", "B4", "D5"], "G3", 3],
        [["D4", "Fs4", "A4"], "D3", 3],
        [["C4", "E4", "G4"], "A3", 2],
        [["D4", "Fs4", "A4"], "D3", 1],
        [["G4", "B4", "D5"], "G3", 3]
      ]
    },
    {
      id: "silent",
      title: "Silent Night",
      bpm: 84,
      sleighOnBeats: false,
      melody: [
        ["G4", 1.5], ["A4", 0.5], ["G4", 1],
        ["E4", 3],
        ["G4", 1.5], ["A4", 0.5], ["G4", 1],
        ["E4", 3],
        ["D5", 2], ["D5", 1],
        ["B4", 3],
        ["C5", 2], ["C5", 1],
        ["G4", 3],

        ["A4", 2], ["A4", 1],
        ["C5", 1.5], ["B4", 0.5], ["A4", 1],
        ["G4", 1.5], ["A4", 0.5], ["G4", 1],
        ["E4", 3],
        ["A4", 2], ["A4", 1],
        ["C5", 1.5], ["B4", 0.5], ["A4", 1],
        ["G4", 1.5], ["A4", 0.5], ["G4", 1],
        ["E4", 3],

        ["D5", 2], ["D5", 1],
        ["F5", 1.5], ["D5", 0.5], ["B4", 1],
        ["C5", 3],
        ["E5", 3],
        ["C5", 1.5], ["G4", 0.5], ["E4", 1],
        ["G4", 1.5], ["F4", 0.5], ["D4", 1],
        ["C4", 6]
      ],
      chords: [
        [["C4", "E4", "G4"], "C3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["G4", "B4", "D5"], "G3", 3],
        [["G4", "B4", "D5"], "G3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["C4", "E4", "G4"], "C3", 3],

        [["F4", "A4", "C5"], "F3", 3],
        [["F4", "A4", "C5"], "F3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["F4", "A4", "C5"], "F3", 3],
        [["F4", "A4", "C5"], "F3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["C4", "E4", "G4"], "C3", 3],

        [["G4", "B4", "D5"], "G3", 3],
        [["G4", "B4", "F5"], "G3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["C4", "E4", "G4"], "C3", 3],
        [["G4", "B4", "D5"], "G3", 3],
        [["C4", "E4", "G4"], "C3", 6]
      ]
    }
  ];

  // Add D6 to NOTE_MAP for We Wish You a Merry Christmas
  NOTE_MAP.D6 = 1174.66;

  class ChristmasAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.reverbNode = null;
      this.noiseBuffer = null;
      this.isPlaying = false;
      this.trackIndex = 0;
      this.melodyStep = 0;
      this.chordStep = 0;
      this.nextMelodyTime = 0;
      this.nextChordTime = 0;
      this.nextBeatTime = 0;
      this.beatIndex = 0;
      this.schedulerTimer = null;
      this.onTrackChange = null;
    }

    ensureContext() {
      try {
        if ("audioSession" in navigator) {
          navigator.audioSession.type = "playback";
        }
      } catch (_) {}

      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.72;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.55;

        // Soft stereo hall impulse reverb
        this.reverbNode = this.createReverb(2.1, 2.4);
        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.34;
        const dryGain = this.ctx.createGain();
        dryGain.gain.value = 0.78;

        this.musicGain.connect(dryGain);
        this.musicGain.connect(this.reverbNode);
        this.reverbNode.connect(wetGain);
        dryGain.connect(this.masterGain);
        wetGain.connect(this.masterGain);

        this.noiseBuffer = this.createNoiseBuffer(1.5);
      }
      if (this.ctx.state === "suspended" || this.ctx.state === "interrupted") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    createReverb(duration, decay) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * duration);
      const impulse = this.ctx.createBuffer(2, length, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const env = Math.pow(1 - i / length, decay);
          data[i] = (Math.random() * 2 - 1) * env;
        }
      }
      const conv = this.ctx.createConvolver();
      conv.buffer = impulse;
      return conv;
    }

    createNoiseBuffer(seconds) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * seconds);
      const buf = this.ctx.createBuffer(1, length, rate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    playCelestaNote(freq, startTime, durSec, vel = 0.24) {
      const ctx = this.ctx;
      if (!ctx || !freq) return;

      const noteGain = ctx.createGain();
      noteGain.gain.setValueAtTime(0.0001, startTime);
      noteGain.gain.linearRampToValueAtTime(vel, startTime + 0.012);
      noteGain.gain.exponentialRampToValueAtTime(vel * 0.32, startTime + Math.min(durSec * 0.55, 0.35));
      noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(durSec, 0.45) + 0.35);
      noteGain.connect(this.musicGain);

      // Warm fundamental
      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, startTime);
      osc1.connect(noteGain);

      // Soft 2nd harmonic music-box sparkle
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      g2.gain.setValueAtTime(0.16, startTime);
      g2.gain.exponentialRampToValueAtTime(0.001, startTime + 0.26);
      osc2.connect(g2);
      g2.connect(noteGain);

      // Tiny bell transient
      const osc3 = ctx.createOscillator();
      const g3 = ctx.createGain();
      osc3.type = "sine";
      osc3.frequency.setValueAtTime(freq * 3, startTime);
      g3.gain.setValueAtTime(0.05, startTime);
      g3.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);
      osc3.connect(g3);
      g3.connect(noteGain);

      const stopAt = startTime + Math.max(durSec, 0.45) + 0.4;
      osc1.start(startTime);
      osc2.start(startTime);
      osc3.start(startTime);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      osc3.stop(stopAt);
    }

    playWarmChord(notes, bassNote, startTime, durSec) {
      const ctx = this.ctx;
      if (!ctx) return;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(920, startTime);
      filter.connect(this.musicGain);

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.0001, startTime);
      padGain.gain.linearRampToValueAtTime(0.075, startTime + Math.min(0.18, durSec * 0.25));
      padGain.gain.setValueAtTime(0.065, startTime + Math.max(0.2, durSec - 0.18));
      padGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec + 0.12);
      padGain.connect(filter);

      notes.forEach((n) => {
        const f = NOTE_MAP[n];
        if (!f) return;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, startTime);
        osc.connect(padGain);
        osc.start(startTime);
        osc.stop(startTime + durSec + 0.16);
      });

      if (bassNote && NOTE_MAP[bassNote]) {
        const bf = NOTE_MAP[bassNote];
        const bGain = ctx.createGain();
        bGain.gain.setValueAtTime(0.0001, startTime);
        bGain.gain.linearRampToValueAtTime(0.12, startTime + 0.03);
        bGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec + 0.05);
        bGain.connect(this.musicGain);

        const bOsc = ctx.createOscillator();
        bOsc.type = "sine";
        bOsc.frequency.setValueAtTime(bf, startTime);
        bOsc.connect(bGain);
        bOsc.start(startTime);
        bOsc.stop(startTime + durSec + 0.1);
      }
    }

    playSleighBell(startTime, accent = false) {
      const ctx = this.ctx;
      if (!ctx || !this.noiseBuffer) return;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(accent ? 6800 : 5800, startTime);
      bp.Q.setValueAtTime(5.5, startTime);

      const g = ctx.createGain();
      const peak = accent ? 0.045 : 0.025;
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(peak, startTime + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.musicGain);

      src.start(startTime);
      src.stop(startTime + 0.11);
    }

    startMusic(trackIdx) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (typeof trackIdx === "number") {
        this.trackIndex = ((trackIdx % TRACKS.length) + TRACKS.length) % TRACKS.length;
      }
      this.stopMusic(true);

      this.isPlaying = true;
      this.melodyStep = 0;
      this.chordStep = 0;
      this.beatIndex = 0;
      const now = ctx.currentTime + 0.06;
      this.nextMelodyTime = now;
      this.nextChordTime = now;
      this.nextBeatTime = now;

      this.schedulerTimer = window.setInterval(() => this.schedule(), 60);
      if (this.onTrackChange) this.onTrackChange(this.getCurrentTrack(), this.isPlaying);
    }

    stopMusic(silent = false) {
      this.isPlaying = false;
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      if (!silent && this.onTrackChange) {
        this.onTrackChange(this.getCurrentTrack(), this.isPlaying);
      }
    }

    toggleMusic() {
      if (this.isPlaying) {
        this.stopMusic();
      } else {
        this.startMusic(this.trackIndex);
      }
      return this.isPlaying;
    }

    nextTrack() {
      const next = (this.trackIndex + 1) % TRACKS.length;
      this.startMusic(next);
      return this.getCurrentTrack();
    }

    getCurrentTrack() {
      return TRACKS[this.trackIndex];
    }

    schedule() {
      if (!this.isPlaying || !this.ctx) return;
      const track = TRACKS[this.trackIndex];
      const secPerBeat = 60 / track.bpm;
      const lookAhead = 0.25;
      const now = this.ctx.currentTime;

      while (this.nextMelodyTime < now + lookAhead) {
        const [note, beats] = track.melody[this.melodyStep];
        const dur = beats * secPerBeat;
        if (note && NOTE_MAP[note]) {
          this.playCelestaNote(NOTE_MAP[note], this.nextMelodyTime, dur, 0.22);
        }
        this.nextMelodyTime += dur;
        this.melodyStep++;
        if (this.melodyStep >= track.melody.length) {
          // Advance cleanly to next song after a tiny breath
          this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
          this.melodyStep = 0;
          this.chordStep = 0;
          this.beatIndex = 0;
          const nextTime = Math.max(this.nextMelodyTime, this.nextChordTime) + 0.55;
          this.nextMelodyTime = nextTime;
          this.nextChordTime = nextTime;
          this.nextBeatTime = nextTime;
          if (this.onTrackChange) this.onTrackChange(this.getCurrentTrack(), this.isPlaying);
          return;
        }
      }

      while (this.nextChordTime < now + lookAhead) {
        const [notes, bass, beats] = track.chords[this.chordStep];
        const dur = beats * secPerBeat;
        this.playWarmChord(notes, bass, this.nextChordTime, dur);
        this.nextChordTime += dur;
        this.chordStep = (this.chordStep + 1) % track.chords.length;
      }

      if (track.sleighOnBeats) {
        while (this.nextBeatTime < now + lookAhead) {
          this.playSleighBell(this.nextBeatTime, this.beatIndex % 2 === 0);
          this.nextBeatTime += secPerBeat * 0.5;
          this.beatIndex++;
        }
      }
    }

    // ---- Sound Effects for Blind-Bag Double-Click Unboxing ----
    playTapHint() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.08);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.12);
    }

    playStagePop(stage) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Paper crinkle / ribbon tear burst
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1400 + stage * 450, t);
        bp.Q.setValueAtTime(1.6, t);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, t);
        ng.gain.linearRampToValueAtTime(0.16, t + 0.02);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(this.masterGain);
        src.start(t);
        src.stop(t + 0.2);
      }

      // Rising magical Christmas chimes
      const scales = [
        [523.25, 659.25],
        [587.33, 739.99, 880],
        [659.25, 783.99, 987.77],
        [783.99, 987.77, 1174.66, 1318.51]
      ];
      const notes = scales[Math.min(Math.max(stage - 1, 0), scales.length - 1)];
      notes.forEach((f, idx) => {
        const nt = t + idx * 0.065;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, nt);
        g.gain.setValueAtTime(0.001, nt);
        g.gain.linearRampToValueAtTime(0.16, nt + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, nt + 0.42);
        osc.connect(g);
        g.connect(this.reverbNode || this.masterGain);
        osc.connect(this.masterGain);
        osc.start(nt);
        osc.stop(nt + 0.45);
      });
    }

    playGrandOpen() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Celebratory sparkling arpeggio C major 9
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1174.66, 1318.51, 1567.98];
      chord.forEach((f, i) => {
        const nt = t + i * 0.055;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, nt);
        g.gain.setValueAtTime(0.001, nt);
        g.gain.linearRampToValueAtTime(0.18, nt + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, nt + 1.2);
        osc.connect(g);
        g.connect(this.reverbNode || this.masterGain);
        g.connect(this.masterGain);
        osc.start(nt);
        osc.stop(nt + 1.25);
      });

      // Sleigh bell burst
      for (let i = 0; i < 6; i++) {
        this.playSleighBell(t + i * 0.075, i % 2 === 0);
      }
    }

    playPaperOpen() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = "bandpass";
        lp.frequency.setValueAtTime(2200, t);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, t);
        ng.gain.linearRampToValueAtTime(0.08, t + 0.03);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        src.connect(lp);
        lp.connect(ng);
        ng.connect(this.masterGain);
        src.start(t);
        src.stop(t + 0.25);
      }
      [659.25, 987.77].forEach((f, idx) => {
        const nt = t + idx * 0.08;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, nt);
        g.gain.setValueAtTime(0.1, nt);
        g.gain.exponentialRampToValueAtTime(0.001, nt + 0.5);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(nt);
        osc.stop(nt + 0.55);
      });
    }

    playMysteryDraw() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const nt = t + idx * 0.05;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, nt);
        g.gain.setValueAtTime(0.13, nt);
        g.gain.exponentialRampToValueAtTime(0.001, nt + 0.55);
        osc.connect(g);
        g.connect(this.reverbNode || this.masterGain);
        g.connect(this.masterGain);
        osc.start(nt);
        osc.stop(nt + 0.6);
      });
    }
  }

  window.ChristmasAudio = new ChristmasAudioEngine();
})();

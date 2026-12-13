// ─────────────────────────────────────────────────────────────────────────────
// AudioManager — single-channel voice/SFX system
//
// Rules enforced here:
//  • Only ONE voice plays at a time. Any new play() immediately stops whatever
//    is currently playing (stop + currentTime reset via a fresh BufferSourceNode).
//  • Background music runs on its own independent gain node and is never
//    interrupted by voice/SFX.
//  • Depression slide and Sheru entry each have their own lifecycle methods.
// ─────────────────────────────────────────────────────────────────────────────

// ── File map ─────────────────────────────────────────────────────────────────
// All files live in /assets/audio/ with URL-safe names.
export const Q_ASK = {
  1: 'q1-ask.mp3',
  2: 'q2-ask.mp3',
  3: 'q3-ask.mp3',
  4: 'q4-ask.mp3',
  5: 'q5-ask.mp3',
};

export const Q_REACT = {
  '1A': 'q1-a.mp3', '1B': 'q1-b.mp3', '1C': 'q1-c.mp3', '1D': 'q1-d.mp3',
  '2A': 'q2-a.mp3', '2B': 'q2-b.mp3', '2C': 'q2-c.mp3', '2D': 'q2-d.mp3',
  '3A': 'q3-a.mp3', '3B': 'q3-b.mp3', '3C': 'q3-c.mp3', '3D': 'q3-d.mp3',
  '4A': 'q4-a.mp3', '4B': 'q4-b.mp3', '4C': 'q4-c.mp3', '4D': 'q4-d.mp3',
  '5A': 'q5-a.mp3', '5B': 'q5-b.mp3', '5C': 'q5-c.mp3', '5D': 'q5-d.mp3',
};

export class AudioManager {
  constructor() {
    this.muted     = false;
    this.ctx       = null;
    this.master    = null;   // GainNode for voice/SFX (0.5)
    this.bgGain    = null;   // GainNode for bg music (independent)
    this.buffers   = new Map(); // filename → AudioBuffer
    this.voices    = new Set(); // active oscillator nodes (tones)

    // ── Single-channel voice slot ─────────────────────────────────
    this._voiceNode = null;  // the ONE currently playing BufferSourceNode
    this._voiceDone = null;  // onEnded callback for current voice

    // ── Background music ──────────────────────────────────────────
    this.bgNode    = null;
    this.bgBuffer  = null;
    this.bgReady   = false;
    this.BG_NORMAL = 0.15;
    this.BG_DUCKED = 0.05;

    // ── Sheru entry ───────────────────────────────────────────────
    this.shruBuffer = null;

    // ── Depression slide ──────────────────────────────────────────
    this.depBuffer  = null;
    this.depActive  = false;
  }

  // ─────────────────────────────────────────────────────────────────
  // Init — call on first user interaction
  // ─────────────────────────────────────────────────────────────────
  async unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);

        // MediaStream destination for ResultVideo recorder
        this.destination = this.ctx.createMediaStreamDestination();
        this.master.connect(this.destination);

        this.bgGain = this.ctx.createGain();
        this.bgGain.gain.value = this.muted ? 0 : this.BG_NORMAL;
        this.bgGain.connect(this.ctx.destination);
      }
      await this.ctx.resume();

      if (!this.bgReady) {
        this.bgReady = true;
        await this._loadBg();
        this._startBg();
      }
    } catch (e) {
      console.info('Audio unavailable', e.message);
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // Core: preload a file into the buffer cache
  // ─────────────────────────────────────────────────────────────────
  async _load(filename) {
    if (this.buffers.has(filename)) return this.buffers.get(filename);
    try {
      const r = await fetch('/assets/audio/' + encodeURIComponent(filename));
      if (!r.ok) throw new Error(filename + ' → ' + r.status);
      const buf = await this.ctx.decodeAudioData(await r.arrayBuffer());
      this.buffers.set(filename, buf);
      return buf;
    } catch (e) {
      console.info('Audio load failed:', e.message);
      return null;
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // Core: SINGLE CHANNEL play
  //   • Immediately stops whatever is in the voice slot
  //   • Creates a fresh BufferSourceNode for the new file
  //   • onEnded (optional) fires when the track finishes naturally
  //   • Returns the duration in seconds (or 0 on failure)
  // ─────────────────────────────────────────────────────────────────
  async _playVoice(filename, onEnded = null) {
    // Stop current voice immediately
    this._stopVoice();

    if (!this.ctx) return 0;
    const buf = await this._load(filename);
    if (!buf) {
      if (onEnded) onEnded();
      return 0;
    }

    const node = this.ctx.createBufferSource();
    node.buffer = buf;
    node.loop   = false;
    node.connect(this.master);
    node.start(0);

    this._voiceNode = node;
    this._voiceDone = onEnded;

    node.onended = () => {
      if (this._voiceNode !== node) return; // was replaced — ignore
      this._voiceNode = null;
      this._voiceDone = null;
      if (onEnded) onEnded();
    };

    return buf.duration;
  }

  // Stop the current voice immediately — no onEnded fires
  _stopVoice() {
    const node = this._voiceNode;
    if (!node) return;
    this._voiceNode = null;
    this._voiceDone = null;
    try { node.onended = null; node.stop(); } catch {}
  }

  // ─────────────────────────────────────────────────────────────────
  // Public: Question ask audio
  //   Play the question .mp3 once. Stops when done, stays silent.
  // ─────────────────────────────────────────────────────────────────
  async playQuestion(qId) {
    const file = Q_ASK[qId];
    if (!file) return;
    await this._playVoice(file);
  }

  // ─────────────────────────────────────────────────────────────────
  // Public: Option hover narration
  //   Plays the reaction mp3 for that option as a preview.
  //   Stops immediately on mouse-leave / hover-another / click.
  // ─────────────────────────────────────────────────────────────────
  async hoverOption(qId, optionLetter) {
    const key  = String(qId) + optionLetter.toUpperCase();
    const file = Q_REACT[key];
    if (!file) return;
    await this._playVoice(file); // no onEnded needed — it auto-stops
  }

  stopHover() {
    // Only stop if the current voice is an option hover (not a reaction)
    // We call this on mouseleave — it always wins
    this._stopVoice();
  }

  // ─────────────────────────────────────────────────────────────────
  // Public: Meme + Roast sequence (wrong / right answer)
  //
  //  Step 1 — Stop question/hover immediately (done by _playVoice)
  //  Step 2 — Play meme SFX (existing audio file or synth fallback)
  //            and hold for MAX(memeAudioDuration, minHoldMs)
  //  Step 3 — Play Sheru's roast .mp3 for this question+option
  //  Step 4 — After roast finishes, call onDone (after +500ms gap)
  //
  //  memeFile   : existing meme mp3 filename (from MEMES data) or null
  //  memeFallback: 'thud'|'good'|'scratch'|etc for synth SFX
  //  qId        : question number 1-5
  //  optionLetter: A-D
  //  onDone     : called when the whole sequence finishes
  // ─────────────────────────────────────────────────────────────────
  async playAnswerSequence(memeFile, memeFallback, qId, optionLetter, onDone) {
    const MIN_HOLD_MS = 2500; // at least 2.5s meme hold

    // ── Step 1: stop whatever is playing ──────────────────────────
    this._stopVoice();

    // ── Step 2: meme SFX ──────────────────────────────────────────
    let memeHoldMs = MIN_HOLD_MS;
    if (memeFile) {
      const buf = await this._load(memeFile);
      if (buf) {
        memeHoldMs = Math.max(MIN_HOLD_MS, buf.duration * 1000);
        // play meme on voice channel (single channel — it replaces all)
        await this._playVoice(memeFile);
      } else {
        this.sfx(memeFallback || 'thud');
      }
    } else {
      this.sfx(memeFallback || 'thud');
    }

    // ── Step 3: wait for meme hold, then play roast ───────────────
    await new Promise(resolve => setTimeout(resolve, memeHoldMs));

    const roastKey  = String(qId) + optionLetter.toUpperCase();
    const roastFile = Q_REACT[roastKey];

    if (roastFile) {
      await new Promise(resolve => {
        this._playVoice(roastFile, resolve);
      });
    }

    // ── Step 4: 500ms gap then advance ────────────────────────────
    await new Promise(resolve => setTimeout(resolve, 500));
    if (onDone) onDone();
  }

  // ─────────────────────────────────────────────────────────────────
  // Preload batches (called early so files are ready when needed)
  // ─────────────────────────────────────────────────────────────────
  async preload(files) {
    if (!this.ctx) return;
    await Promise.all(files.map(f => this._load(f)));
  }

  async preloadQuestionAudio(qId) {
    if (!this.ctx) return;
    const ask = Q_ASK[qId];
    if (ask) await this._load(ask);
    ['A','B','C','D'].forEach(l => {
      const f = Q_REACT[String(qId) + l];
      if (f) this._load(f); // fire and forget
    });
  }

  // ─────────────────────────────────────────────────────────────────
  // Background music
  // ─────────────────────────────────────────────────────────────────
  async _loadBg() {
    try {
      if (this.bgBuffer) return;
      const r = await fetch('/assets/audio/bg-music.mp3');
      if (!r.ok) throw new Error('bg-music 404');
      this.bgBuffer = await this.ctx.decodeAudioData(await r.arrayBuffer());
    } catch (e) {
      console.info('Background music failed:', e.message);
    }
  }

  _startBg() {
    if (!this.bgBuffer || !this.ctx || !this.bgGain) return;
    try { this.bgNode?.stop(); } catch {}
    this.bgNode = this.ctx.createBufferSource();
    this.bgNode.buffer = this.bgBuffer;
    this.bgNode.loop   = true;
    this.bgNode.connect(this.bgGain);
    this.bgNode.start(0);
  }

  _rampBg(targetVol, durationSec = 0.4) {
    if (!this.bgGain || this.muted) return;
    const t = this.ctx.currentTime;
    this.bgGain.gain.cancelScheduledValues(t);
    this.bgGain.gain.setValueAtTime(this.bgGain.gain.value, t);
    this.bgGain.gain.linearRampToValueAtTime(targetVol, t + durationSec);
  }

  // ─────────────────────────────────────────────────────────────────
  // Sheru entry
  // ─────────────────────────────────────────────────────────────────
  async preloadSheru() {
    if (!this.ctx) return;
    if (!this.shruBuffer) {
      try {
        const r = await fetch('/assets/audio/sheru-entry.mp3');
        if (!r.ok) throw new Error('sheru-entry 404');
        this.shruBuffer = await this.ctx.decodeAudioData(await r.arrayBuffer());
      } catch (e) {
        console.info('Sheru entry sound failed:', e.message);
      }
    }
  }

  playSheru() {
    if (!this.shruBuffer || !this.ctx) return;
    this._rampBg(this.BG_DUCKED, 0.3);
    this._stopVoice();
    const node = this.ctx.createBufferSource();
    node.buffer = this.shruBuffer;
    node.loop   = false;
    node.connect(this.master);
    node.start(0);
    this._voiceNode = node;
    node.onended = () => {
      if (this._voiceNode !== node) return;
      this._voiceNode = null;
      if (!this.muted) this._rampBg(this.BG_NORMAL, 0.6);
    };
  }

  // ─────────────────────────────────────────────────────────────────
  // Depression slide
  // ─────────────────────────────────────────────────────────────────
  async preloadDepression() {
    if (!this.ctx) return;
    if (!this.depBuffer) {
      try {
        const r = await fetch('/assets/audio/depression.mp3');
        if (!r.ok) throw new Error('depression 404');
        this.depBuffer = await this.ctx.decodeAudioData(await r.arrayBuffer());
      } catch (e) {
        console.info('Depression audio failed:', e.message);
      }
    }
  }

  playDepression(onEnded) {
    if (!this.depBuffer || !this.ctx) {
      setTimeout(onEnded, 100);
      return;
    }
    this.stopDepression();
    this.depActive = true;
    this._rampBg(0, 0.2);
    this._stopVoice();
    const node = this.ctx.createBufferSource();
    node.buffer = this.depBuffer;
    node.loop   = false;
    node.connect(this.master);
    node.start(0);
    this._voiceNode = node;
    node.onended = () => {
      if (!this.depActive) return;
      this.depActive  = false;
      this._voiceNode = null;
      if (!this.muted) this._rampBg(this.BG_NORMAL, 0.8);
      onEnded();
    };
  }

  stopDepression() {
    if (!this.depActive) return;
    this.depActive = false;
    this._stopVoice();
    if (!this.muted && this.bgGain) this._rampBg(this.BG_NORMAL, 0.4);
  }

  // ─────────────────────────────────────────────────────────────────
  // Mute toggle
  // ─────────────────────────────────────────────────────────────────
  mute(value) {
    this.muted = value;
    if (this.master) this.master.gain.value = value ? 0 : 0.5;
    if (this.bgGain) {
      const t = this.ctx.currentTime;
      this.bgGain.gain.cancelScheduledValues(t);
      this.bgGain.gain.setValueAtTime(value ? 0 : this.BG_NORMAL, t);
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // Legacy play() — used by existing meme MEMES data entries
  // Routes through the single-channel voice slot
  // ─────────────────────────────────────────────────────────────────
  play(file) {
    this._playVoice(file);
  }

  stop() { this._stopVoice(); }

  // ─────────────────────────────────────────────────────────────────
  // Synthesized tones (victory fanfare, hit thuds, etc.)
  // ─────────────────────────────────────────────────────────────────
  tone(freq, seconds = 0.2, type = 'sine', delay = 0, volume = 0.3) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const t = this.ctx.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + seconds);
    this.voices.add(o);
    o.onended = () => { this.voices.delete(o); o.disconnect(); g.disconnect(); };
  }

  sfx(kind) {
    if      (kind === 'good')    { [330,440,660].forEach((n,i) => this.tone(n,.25,'triangle',i*.09)); }
    else if (kind === 'victory') { [262,330,392,523,659,784].forEach((n,i) => this.tone(n,.7,'triangle',i*.18)); }
    else if (kind === 'sad')     { [392,370,330,262,220].forEach((n,i) => this.tone(n,.8,'triangle',i*.35)); }
    else if (kind === 'cricket') { for(let i=0;i<5;i++) this.tone(3200,.045,'sine',i*.16,.08); }
    else if (kind === 'scratch') { for(let i=0;i<8;i++) this.tone(180+i*35,.045,'sawtooth',i*.035,.12); }
    else if (kind === 'intro')   { for(let i=0;i<12;i++){this.tone(i%4?62:45,.22,'sine',i*.42,.5);if(i%2)this.tone(220,.12,'triangle',i*.42,.13);} }
    else                         { this.tone(65,.4,'sine'); this.tone(110,.12,'sawtooth',0,.12); }
  }

  // ─────────────────────────────────────────────────────────────────
  // Pause / Resume (game pause dialog)
  // ─────────────────────────────────────────────────────────────────
  pause()  { this.ctx?.suspend(); }
  resume() { this.ctx?.resume();  }

  // ─────────────────────────────────────────────────────────────────
  // stopAll — kills voice + synth tones, bg music keeps looping
  // ─────────────────────────────────────────────────────────────────
  stopAll() {
    this._stopVoice();
    for (const v of this.voices) { try { v.stop(); } catch {} }
    this.voices.clear();
  }

  // ─────────────────────────────────────────────────────────────────
  // stopEverything — full reset (lobby return, restart)
  // ─────────────────────────────────────────────────────────────────
  stopEverything() {
    this.stopAll();
    this.stopDepression();
  }
}

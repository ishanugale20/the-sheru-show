export class AudioManager {
  constructor() {
    this.muted      = false;
    this.active     = null;   // current one-shot SFX / meme node
    this.ctx        = null;
    this.buffers    = new Map();
    this.voices     = new Set();

    // ── background music ──────────────────────────────────────────
    this.bgNode     = null;
    this.bgGain     = null;
    this.bgBuffer   = null;
    this.bgReady    = false;  // unlocked + loaded
    this.BG_NORMAL  = 0.15;   // resting volume
    this.BG_DUCKED  = 0.05;   // volume while Sheru entry plays

    // ── Sheru entry ───────────────────────────────────────────────
    this.shruNode   = null;
    this.shruBuffer = null;

    // ── Depression slide (defeat only) ────────────────────────────
    this.depNode    = null;   // AudioBufferSourceNode — created fresh each play
    this.depBuffer  = null;   // decoded once, reused
    this.depActive  = false;  // true only while depression slide is on screen
  }

  // ─────────────────────────────────────────────────────────────────
  // Public: call once on first user interaction (the Start button)
  // ─────────────────────────────────────────────────────────────────
  async unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();

        // master gain for SFX / meme audio (0.5 leaves headroom)
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);

        // also expose a MediaStream destination so ResultVideo can record
        this.destination = this.ctx.createMediaStreamDestination();
        this.master.connect(this.destination);

        // dedicated gain for bg music — bypasses master so it never
        // gets muted by stopAll() and stays independent of SFX volume
        this.bgGain = this.ctx.createGain();
        this.bgGain.gain.value = this.muted ? 0 : this.BG_NORMAL;
        this.bgGain.connect(this.ctx.destination);
      }

      await this.ctx.resume();

      // Load & start bg music exactly once
      if (!this.bgReady) {
        this.bgReady = true;
        await this._loadBg();
        this._startBg();
      }
    } catch (e) {
      console.info('Audio unavailable', e.message);
    }
  }

  // ── bg music internals ────────────────────────────────────────────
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
    this.bgNode.buffer  = this.bgBuffer;
    this.bgNode.loop    = true;
    this.bgNode.connect(this.bgGain);
    this.bgNode.start(0);
  }

  // Smooth ramp helper (avoids clicks)
  _rampBg(targetVol, durationSec = 0.4) {
    if (!this.bgGain || this.muted) return;
    const t = this.ctx.currentTime;
    this.bgGain.gain.cancelScheduledValues(t);
    this.bgGain.gain.setValueAtTime(this.bgGain.gain.value, t);
    this.bgGain.gain.linearRampToValueAtTime(targetVol, t + durationSec);
  }

  // ── Sheru entry ────────────────────────────────────────────────────
  // Load once (called early so it's ready when the intro fires)
  async preloadSheru() {
    try {
      if (this.shruBuffer || !this.ctx) return;
      const r = await fetch('/assets/audio/sheru-entry.mp3');
      if (!r.ok) throw new Error('sheru-entry 404');
      this.shruBuffer = await this.ctx.decodeAudioData(await r.arrayBuffer());
    } catch (e) {
      console.info('Sheru entry sound failed:', e.message);
    }
  }

  // Call when Sheru walks on stage
  playSheru() {
    if (!this.shruBuffer || !this.ctx) return;
    // Duck bg music
    this._rampBg(this.BG_DUCKED, 0.3);
    // Stop any previous entry node
    try { this.shruNode?.stop(); } catch {}
    this.shruNode = this.ctx.createBufferSource();
    this.shruNode.buffer = this.shruBuffer;
    this.shruNode.loop   = false;
    this.shruNode.connect(this.master);
    this.shruNode.start(0);
    // Restore bg when entry finishes
    this.shruNode.onended = () => {
      if (!this.muted) this._rampBg(this.BG_NORMAL, 0.6);
    };
  }

  // ── Depression slide audio ────────────────────────────────────────
  // Preload once during game init (silent, no audio context needed yet)
  async preloadDepression() {
    try {
      if (this.depBuffer || !this.ctx) return;
      const r = await fetch('/assets/audio/depression.mp3');
      if (!r.ok) throw new Error('depression 404');
      this.depBuffer = await this.ctx.decodeAudioData(await r.arrayBuffer());
    } catch (e) {
      console.info('Depression audio failed:', e.message);
    }
  }

  // Call ONLY when black depression slide becomes visible.
  // onEnded fires after the full track plays — use it to advance to results.
  playDepression(onEnded) {
    if (!this.depBuffer || !this.ctx) {
      // Audio not ready — still call onEnded so the game doesn't freeze
      setTimeout(onEnded, 100);
      return;
    }
    // Guard: never double-trigger
    this.stopDepression();
    this.depActive = true;
    // Silence bg music completely while depression plays
    this._rampBg(0, 0.2);
    // Create a fresh source node (BufferSourceNode can only be started once)
    this.depNode = this.ctx.createBufferSource();
    this.depNode.buffer = this.depBuffer;
    this.depNode.loop   = false;
    this.depNode.connect(this.master);
    this.depNode.start(0);
    this.depNode.onended = () => {
      if (!this.depActive) return; // was stopped early — do nothing
      this.depActive = false;
      this.depNode   = null;
      // Restore bg music after track finishes
      if (!this.muted) this._rampBg(this.BG_NORMAL, 0.8);
      onEnded();
    };
  }

  // Call when depression slide is forcibly dismissed (restart, lobby return).
  // Immediately stops audio and resets state so it never bleeds into another screen.
  stopDepression() {
    if (!this.depActive) return;
    this.depActive = false;
    try { this.depNode?.stop(); } catch {}
    this.depNode = null;
    // Restore bg music immediately
    if (!this.muted && this.bgGain) this._rampBg(this.BG_NORMAL, 0.4);
  }

  // ── preload meme audio ────────────────────────────────────────────
  async preload(files) {
    await Promise.all(files.map(async f => {
      if (this.buffers.has(f)) return;
      try {
        const r = await fetch('/assets/audio/' + encodeURIComponent(f));
        if (!r.ok) throw new Error(f);
        const b = await this.ctx.decodeAudioData(await r.arrayBuffer());
        this.buffers.set(f, b);
      } catch (e) {
        console.info('Audio fallback:', f);
      }
    }));
  }

  // ── mute toggle (affects everything including bg) ─────────────────
  mute(value) {
    this.muted = value;
    if (this.master) this.master.gain.value = value ? 0 : 0.5;
    if (this.bgGain) {
      const t = this.ctx.currentTime;
      this.bgGain.gain.cancelScheduledValues(t);
      this.bgGain.gain.setValueAtTime(value ? 0 : this.BG_NORMAL, t);
    }
  }

  // ── one-shot meme / SFX playback ──────────────────────────────────
  play(file) {
    this.stop();
    const b = this.buffers.get(file);
    if (!b) { this.sfx('thud'); return; }
    const node = this.ctx.createBufferSource();
    node.buffer = b;
    node.connect(this.master);
    node.start();
    this.active = node;
    node.onended = () => { if (this.active === node) this.active = null; };
  }

  stop() { try { this.active?.stop(); } catch {} this.active = null; }

  // ── synthesized tones ─────────────────────────────────────────────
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

  // ── pause / resume (game pause — bg keeps looping position) ──────
  pause()  { this.ctx?.suspend(); }
  resume() { this.ctx?.resume();  }

  // ── stopAll: kills SFX + meme nodes, leaves bg music running ─────
  stopAll() {
    this.stop();
    for (const v of this.voices) { try { v.stop(); } catch {} }
    this.voices.clear();
    // NOTE: bgNode and shruNode are intentionally NOT stopped here
  }

  // ── full reset (called on lobby return) ───────────────────────────
  stopEverything() {
    this.stopAll();
    this.stopDepression();
    try { this.shruNode?.stop(); } catch {}
    this.shruNode = null;
    // bg music keeps looping on lobby too — only stops if page unloads
  }
}

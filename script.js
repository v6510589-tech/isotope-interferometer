/* ==========================================================================
   G0682 Isotope Interferometer
   Responsive HTML5 Canvas Optical Bench Puzzle Game
   Zero external dependencies · Vanilla ES6
   ========================================================================== */

(function () {
  "use strict";

  // Virtual logical coordinate space for the optical bench
  const BENCH_W = 1000;
  const BENCH_H = 560;

  // Optical node coordinates (Mach-Zehnder Interferometer)
  const OPTICS_POS = {
    source: { x: 82, y: 382 },
    bs1: { x: 196, y: 382 },
    m1: { x: 196, y: 158 },
    cell: { x: 318, y: 158 },
    phase: { x: 438, y: 158 },
    bs2: { x: 556, y: 158 },
    polarizer: { x: 356, y: 382 },
    dispersion: { x: 462, y: 382 },
    m2: { x: 556, y: 382 },
    portA: { x: 690, y: 158 },
    portB: { x: 556, y: 66 },
    scope: { x: 726, y: 36, w: 242, h: 432 },
  };

  const STORAGE_KEY = "g0682_isotope_interferometer_v1";
  const AUDIO_STORAGE_KEY = "g0692_audio_settings_v1";

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function wrapAngleRad(a) {
    let r = a % (Math.PI * 2);
    if (r > Math.PI) r -= Math.PI * 2;
    if (r < -Math.PI) r += Math.PI * 2;
    return r;
  }

  // Separate progressive difficulty configurations for all five missions
  const LEVEL_CONFIGS = [
    {
      id: 1,
      code: "LEVEL 1",
      name: "Calibration Chamber",
      difficulty: "EASY",
      objective: "Tutorial: Move ΔL into the target zone and hold lock.",
      targetIso: "¹³C",
      impurityIso: "¹²C",
      targetColor: "#22f3c4",
      impurityColor: "#ffbe3b",
      timeLimit: 180,
      parTime: 25,
      basePressure: 5,
      pressureRate: 0.35,
      pressureReliefRate: 6.0,
      trailSpeed: 0,
      trailSpawnRate: 0,
      trailHazardPressure: 0,
      phaseTarget: 0.34,
      phaseKT: 1.0,
      phaseKI: 0.5,
      upperAtten: 1.0,
      lockRate: 0.55,
      lockDecay: 0.18,
      purityMin: 0.85,
      alignMin: 0.85,
      driftAmp: 0,
      driftFreq: 0,
      channels: ["phase"],
      hint: "TUTORIAL: Use ←/→ or A/D (or drag) to move ΔL into the TARGET zone and hold until LOCK hits 100%.",
      controls: {
        m1: { enabled: false, initial: 0, target: 0 },
        m2: { enabled: false, initial: 0, target: 0 },
        phase: { enabled: true, initial: -0.18 },
        pol: { enabled: false, initial: 1.0 },
        disp: { enabled: false, initial: 0, target: 0 },
      },
    },
    {
      id: 2,
      code: "LEVEL 2",
      name: "Critical Decay",
      difficulty: "EASY-MED",
      objective: "Switch channels, align M1 & ΔL, and dodge decaying particle trails.",
      targetIso: "⁶Li",
      impurityIso: "⁷Li",
      targetColor: "#00e5ff",
      impurityColor: "#ff3b5c",
      timeLimit: 120,
      parTime: 32,
      basePressure: 14,
      pressureRate: 1.5,
      pressureReliefRate: 4.0,
      trailSpeed: 155,
      trailSpawnRate: 0.14,
      trailHazardPressure: 5.5,
      phaseTarget: -0.28,
      phaseKT: 1.5,
      phaseKI: 1.0,
      upperAtten: 1.0,
      lockRate: 0.52,
      lockDecay: 0.28,
      purityMin: 0.9,
      alignMin: 0.88,
      driftAmp: 0,
      driftFreq: 0,
      channels: ["m1", "phase"],
      hint: "Use Q/E or 1–2 to switch channels, align M1 & ΔL, and avoid decaying hazard trails.",
      controls: {
        m1: { enabled: true, initial: -7.5, target: 0 },
        m2: { enabled: false, initial: 0, target: 0 },
        phase: { enabled: true, initial: 0.56 },
        pol: { enabled: false, initial: 1.0 },
        disp: { enabled: false, initial: 0, target: 0 },
      },
    },
    {
      id: 3,
      code: "LEVEL 3",
      name: "Phase Crossing",
      difficulty: "MEDIUM",
      objective: "Maintain simultaneous alignment across M1, ΔL & M2 under hazard trails.",
      targetIso: "²³⁵U",
      impurityIso: "²³⁸U",
      targetColor: "#22f3c4",
      impurityColor: "#ff3b5c",
      timeLimit: 105,
      parTime: 40,
      basePressure: 22,
      pressureRate: 2.0,
      pressureReliefRate: 3.6,
      trailSpeed: 195,
      trailSpawnRate: 0.2,
      trailHazardPressure: 7.0,
      phaseTarget: 0.42,
      phaseKT: 1.5,
      phaseKI: 1.0,
      upperAtten: 1.0,
      lockRate: 0.48,
      lockDecay: 0.32,
      purityMin: 0.91,
      alignMin: 0.89,
      driftAmp: 0.025,
      driftFreq: 0.26,
      channels: ["m1", "phase", "m2"],
      hint: "Switch between M1, ΔL & M2 (1–3 or Q/E) and hold all 3 channels aligned simultaneously.",
      controls: {
        m1: { enabled: true, initial: 6.4, target: 0 },
        m2: { enabled: true, initial: -6.8, target: 0 },
        phase: { enabled: true, initial: -0.45 },
        pol: { enabled: false, initial: 1.0 },
        disp: { enabled: false, initial: 0, target: 0 },
      },
    },
    {
      id: 4,
      code: "LEVEL 4",
      name: "Containment Shift",
      difficulty: "HARD",
      objective: "Balance M1, ΔL & DISP with fast trails, tight lock & active SPACE vents.",
      targetIso: "⁸⁷Rb",
      impurityIso: "⁸⁵Rb",
      targetColor: "#00e5ff",
      impurityColor: "#ffbe3b",
      timeLimit: 95,
      parTime: 44,
      basePressure: 28,
      pressureRate: 2.3,
      pressureReliefRate: 3.4,
      trailSpeed: 235,
      trailSpawnRate: 0.26,
      trailHazardPressure: 8.5,
      phaseTarget: -0.36,
      phaseKT: 1.5,
      phaseKI: 1.0,
      upperAtten: 1.0,
      lockRate: 0.44,
      lockDecay: 0.34,
      purityMin: 0.92,
      alignMin: 0.9,
      driftAmp: 0.055,
      driftFreq: 0.38,
      channels: ["m1", "phase", "disp"],
      hint: "Carefully switch M1, ΔL & DISP (1–3), counter drift, and press SPACE to vent pressure.",
      controls: {
        m1: { enabled: true, initial: -5.2, target: 0 },
        m2: { enabled: false, initial: 0, target: 0 },
        phase: { enabled: true, initial: 0.35 },
        pol: { enabled: false, initial: 1.0 },
        disp: { enabled: true, initial: -0.64, target: 0.24 },
      },
    },
    {
      id: 5,
      code: "LEVEL 5",
      name: "Zero-Point Collapse",
      difficulty: "EXTREME",
      objective: "Full reactor calibration: M1, M2, POL, DISP & ΔL.",
      targetIso: "¹³³Cs",
      impurityIso: "¹³⁵Cs",
      targetColor: "#a855f7",
      impurityColor: "#ff3b5c",
      timeLimit: 85,
      parTime: 58,
      basePressure: 34,
      pressureRate: 2.6,
      pressureReliefRate: 3.5,
      trailSpeed: 265,
      trailSpawnRate: 0.3,
      trailHazardPressure: 10.0,
      phaseTarget: -0.18,
      phaseKT: 1.75,
      phaseKI: 1.25,
      upperAtten: 0.5,
      lockRate: 0.45,
      lockDecay: 0.32,
      purityMin: 0.92,
      alignMin: 0.88,
      driftAmp: 0.06,
      driftFreq: 0.42,
      channels: ["m1", "phase", "pol", "disp", "m2"],
      hint: "Full bench calibration: align M1 & M2, balance POL, match DISP, and hold ΔL lock.",
      controls: {
        m1: { enabled: true, initial: -6.5, target: 0 },
        m2: { enabled: true, initial: 6.2, target: 0 },
        phase: { enabled: true, initial: 0.62 },
        pol: { enabled: true, initial: 0.98 },
        disp: { enabled: true, initial: 0.68, target: -0.3 },
      },
    },
  ];
  const LEVELS = LEVEL_CONFIGS;

  // Control metadata for docking slider, tabs, and hitboxes
  const CONTROL_META = {
    m1: {
      label: "M1",
      title: "Mirror M1 Angle",
      desc: "Drag vertically to steer upper arm beam",
      min: -12,
      max: 12,
      step: 0.1,
      unit: "°",
      hitRadius: 34,
    },
    m2: {
      label: "M2",
      title: "Mirror M2 Angle",
      desc: "Drag horizontally to steer reference beam",
      min: -12,
      max: 12,
      step: 0.1,
      unit: "°",
      hitRadius: 34,
    },
    phase: {
      label: "ΔL",
      title: "Phase Delay Stage",
      desc: "Drag stage left/right to tune path phase",
      min: -1,
      max: 1,
      step: 0.005,
      unit: " λ",
      hitRadius: 40,
    },
    pol: {
      label: "POL",
      title: "Arm Polarizer",
      desc: "Match arm brightness for crisp visibility",
      min: 0.15,
      max: 1.0,
      step: 0.01,
      unit: "%",
      hitRadius: 32,
    },
    disp: {
      label: "DISP",
      title: "Magnetic Dispersion",
      desc: "Match isotope dispersion cell shift",
      min: -1,
      max: 1,
      step: 0.01,
      unit: " T",
      hitRadius: 32,
    },
  };

  /* --------------------------------------------------------------------------
     Game Object
     -------------------------------------------------------------------------- */
  const Game = {
    canvas: null,
    ctx: null,
    dpr: 1,
    viewW: 0,
    viewH: 0,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    dockReservePx: 0,

    state: "home", // 'home' | 'missionSelect' | 'gameplay' | 'paused' | 'completed' | 'failed' | 'howto' | 'settings' | 'victory'
    levelIndex: 0,
    totalScore: 0,
    elapsedTime: 0,
    timer: 120,
    pressure: 10,
    channels: [],
    activeChannel: "phase",
    particleTrails: [],
    alignmentStatus: "ALIGNED",
    animTime: 0,
    lastFrameTime: 0,
    rafId: null,
    initialized: false,

    // Persistent progress (only Level 1 unlocked initially)
    progress: {
      unlocked: 1,
      stars: [0, 0, 0, 0, 0],
      bestScore: [0, 0, 0, 0, 0],
    },

    // Live bench control values
    controls: {
      m1: 0,
      m2: 0,
      phase: 0,
      pol: 1,
      disp: 0,
    },

    selectedControl: "phase",
    hoveredControl: null,
    draggingControl: null,
    splitterMoveDir: 0,
    dragStartPointer: { x: 0, y: 0 },
    dragStartValue: 0,
    activeKeys: {},

    // Live computed optical telemetry
    optics: {
      alignM1: 1,
      alignM2: 1,
      alignment: 1,
      visibility: 1,
      upperIntensity: 1,
      lowerIntensity: 1,
      phaseTarget: 0,
      phaseImpurity: Math.PI,
      targetA: 0,
      targetB: 1,
      impurityA: 1,
      impurityB: 0,
      purity: 0.5,
      interference: 0,
      dispMatch: 1,
      driftOffset: 0,
      lockProgress: 0,
      isLocking: false,
      inResonance: false,
      beamM1End: { x: 556, y: 158 },
      beamM2End: { x: 556, y: 158 },
      statusText: "CALIBRATING",
      statusTone: "cyan",
    },

    // Visual effects
    particles: [],
    ripples: [],
    ambientMotes: [],
    lockFlash: 0,
    collisionCooldown: 0,
    collisionFlash: 0,
    stabilizeCooldown: 0,
    stabilizeFlash: 0,
    lastUiSync: 0,

    // Cached DOM nodes
    dom: {},

    // Safe Web Audio synthesizer with saved preferences
    audio: {
      ctx: null,
      muted: false,
      volume: 0.7,
      lockOsc: null,
      lockGain: null,
      lastTickTime: 0,

      loadPrefs() {
        try {
          const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
          if (!raw) return;
          const p = JSON.parse(raw);
          if (typeof p.muted === "boolean") this.muted = p.muted;
          if (typeof p.volume === "number") this.volume = clamp(p.volume, 0, 1);
        } catch (_err) {
          // Ignore storage errors
        }
      },

      savePrefs() {
        try {
          localStorage.setItem(
            AUDIO_STORAGE_KEY,
            JSON.stringify({ muted: this.muted, volume: this.volume })
          );
        } catch (_err) {
          // Ignore
        }
      },

      setVolume(v) {
        this.volume = clamp(v, 0, 1);
        this.savePrefs();
      },

      unlock() {
        if (this.muted) return;
        try {
          if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
          }
          if (this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
          }
        } catch (_err) {
          this.ctx = null;
        }
      },

      ensureLockTone() {
        if (!this.ctx || this.muted || this.lockOsc) return;
        try {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = 260;
          gain.gain.value = 0;
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start();
          this.lockOsc = osc;
          this.lockGain = gain;
        } catch (_err) {
          this.lockOsc = null;
          this.lockGain = null;
        }
      },

      updateLockHum(lockProgress, isLocking, active) {
        if (!this.ctx || this.muted || !active || !isLocking) {
          if (this.lockGain && this.ctx) {
            this.lockGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
          }
          return;
        }
        this.ensureLockTone();
        if (!this.lockOsc || !this.lockGain) return;
        const now = this.ctx.currentTime;
        const freq = 260 + lockProgress * 280;
        const vol = 0.02 + lockProgress * 0.04;
        this.lockOsc.frequency.setTargetAtTime(freq, now, 0.06);
        this.lockGain.gain.setTargetAtTime(vol, now, 0.06);
      },

      tick() {
        if (!this.ctx || this.muted) return;
        const nowMs = performance.now();
        if (nowMs - this.lastTickTime < 45) return;
        this.lastTickTime = nowMs;
        try {
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(920, now);
          osc.frequency.exponentialRampToValueAtTime(520, now + 0.025);
          gain.gain.setValueAtTime(0.025, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.035);
        } catch (_err) {
          // Ignore audio playback errors
        }
      },

      playLockComplete() {
        if (!this.ctx || this.muted) return;
        try {
          const notes = [523.25, 659.25, 783.99, 1046.5];
          const now = this.ctx.currentTime;
          notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = "sine";
            const t = now + i * 0.075;
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.07, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.5);
          });
        } catch (_err) {
          // Ignore
        }
      },

      playClick() {
        if (!this.ctx || this.muted) return;
        try {
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(620, now);
          osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
          gain.gain.setValueAtTime(0.04, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.06);
        } catch (_err) {
          // Ignore
        }
      },

      toggleMute() {
        this.muted = !this.muted;
        if (this.muted && this.lockGain && this.ctx) {
          this.lockGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
        }
        this.savePrefs();
        return this.muted;
      },
    },

    /* ------------------------------------------------------------------------
       Initialization
       ------------------------------------------------------------------------ */
    init() {
      if (this.initialized) return;
      this.canvas = document.getElementById("game-canvas");
      if (!this.canvas) {
        console.error("G0682 Init Error: #game-canvas not found.");
        return;
      }
      this.ctx = this.canvas.getContext("2d");
      if (!this.ctx) {
        console.error("G0682 Init Error: 2D canvas context unavailable.");
        return;
      }

      this.cacheDom();
      this.audio.loadPrefs();
      this.loadProgress();
      this.initAmbientMotes();
      this.loadLevel(0, { keepState: true });
      this.bindEvents();
      this.renderLevelsGrid();
      this.resize();
      this.setState("menu");

      this.initialized = true;
      this.lastFrameTime = performance.now();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    },

    cacheDom() {
      const ids = [
        "stage-wrap",
        "hud-stage-name",
        "hud-isotope",
        "hud-level",
        "hud-score",
        "hud-pressure",
        "hud-time",
        "btn-audio",
        "audio-wave",
        "btn-reset",
        "btn-pause",
        "btn-menu",
        "control-dock",
        "dock-tag",
        "dock-desc",
        "dock-dec",
        "dock-inc",
        "dock-slider",
        "dock-value",
        "dock-tabs",
        "overlay-menu",
        "overlay-howto",
        "overlay-settings",
        "overlay-levels",
        "overlay-pause",
        "overlay-complete",
        "overlay-failed",
        "fail-reason",
        "btn-retry-fail",
        "btn-fail-menu",
        "overlay-victory",
        "btn-start",
        "btn-howto",
        "btn-howto-back",
        "btn-settings",
        "btn-settings-back",
        "toggle-audio",
        "setting-volume",
        "btn-clear-data",
        "btn-levels",
        "btn-levels-back",
        "levels-grid",
        "btn-resume",
        "btn-pause-reset",
        "btn-pause-menu",
        "complete-title",
        "complete-stars",
        "complete-purity",
        "complete-vis",
        "complete-time",
        "complete-points",
        "btn-next",
        "btn-replay",
        "victory-score",
        "victory-stars",
        "btn-victory-menu",
        "btn-victory-restart",
      ];
      ids.forEach((id) => {
        this.dom[id] = document.getElementById(id);
      });
    },

    loadProgress() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (typeof parsed.unlocked === "number") {
          this.progress.unlocked = clamp(Math.floor(parsed.unlocked), 1, LEVELS.length);
        }
        if (Array.isArray(parsed.stars) && parsed.stars.length === LEVELS.length) {
          this.progress.stars = parsed.stars.map((n) => clamp(Number(n) || 0, 0, 3));
        }
        if (Array.isArray(parsed.bestScore) && parsed.bestScore.length === LEVELS.length) {
          this.progress.bestScore = parsed.bestScore.map((n) => Math.max(0, Number(n) || 0));
        }
        this.recalcTotalScore();
      } catch (_err) {
        // Ignore storage errors (private mode / blocked storage)
      }
    },

    saveProgress() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
      } catch (_err) {
        // Ignore
      }
    },

    recalcTotalScore() {
      this.totalScore = this.progress.bestScore.reduce((acc, v) => acc + v, 0);
    },

    initAmbientMotes() {
      this.ambientMotes = [];
      for (let i = 0; i < 34; i += 1) {
        this.ambientMotes.push({
          x: Math.random() * BENCH_W,
          y: Math.random() * BENCH_H,
          r: 0.7 + Math.random() * 1.4,
          vx: (Math.random() - 0.5) * 6,
          vy: (Math.random() - 0.5) * 4,
          alpha: 0.08 + Math.random() * 0.2,
        });
      }
    },

    /* ------------------------------------------------------------------------
       Resize & Coordinate Mapping
       ------------------------------------------------------------------------ */
    resize() {
      const wrap = this.dom["stage-wrap"] || this.canvas.parentElement;
      const rect = wrap.getBoundingClientRect();
      this.viewW = Math.max(320, rect.width);
      this.viewH = Math.max(240, rect.height);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.round(this.viewW * this.dpr);
      this.canvas.height = Math.round(this.viewH * this.dpr);
      this.canvas.style.width = `${this.viewW}px`;
      this.canvas.style.height = `${this.viewH}px`;

      this.dockReservePx = this.state === "gameplay" ? (this.viewW < 820 ? 94 : 66) : 0;
      const usableH = Math.max(200, this.viewH - this.dockReservePx);
      const scaleX = this.viewW / BENCH_W;
      const scaleY = usableH / BENCH_H;
      this.scale = Math.min(scaleX, scaleY) * 0.985;
      this.offsetX = (this.viewW - BENCH_W * this.scale) * 0.5;
      this.offsetY = (usableH - BENCH_H * this.scale) * 0.5;
    },

    screenToBench(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - this.offsetX) / this.scale,
        y: (sy - this.offsetY) / this.scale,
      };
    },

    /* ------------------------------------------------------------------------
       State & Level Management
       ------------------------------------------------------------------------ */
    setState(newState) {
      // Normalize legacy state aliases to canonical names
      const aliasMap = {
        menu: "home",
        levels: "missionSelect",
        playing: "gameplay",
        levelComplete: "completed",
      };
      const canonical = aliasMap[newState] || newState;
      this.state = canonical;

      const overlays = {
        home: this.dom["overlay-menu"],
        howto: this.dom["overlay-howto"],
        settings: this.dom["overlay-settings"],
        missionSelect: this.dom["overlay-levels"],
        paused: this.dom["overlay-pause"],
        completed: this.dom["overlay-complete"],
        failed: this.dom["overlay-failed"],
        victory: this.dom["overlay-victory"],
      };
      Object.entries(overlays).forEach(([key, el]) => {
        if (!el) return;
        el.classList.toggle("hidden", key !== canonical);
      });

      const showDock = canonical === "gameplay";
      if (this.dom["control-dock"]) {
        this.dom["control-dock"].classList.toggle("hidden", !showDock);
      }

      if (canonical !== "gameplay") {
        this.draggingControl = null;
        this.audio.updateLockHum(0, false, false);
      }

      this.resize();
      this.updateHUD();
      if (showDock) {
        this.syncDockUI();
      }
    },

    currentLevel() {
      return LEVELS[this.levelIndex] || LEVELS[0];
    },

    getEnabledControls(lvl) {
      const level = lvl || this.currentLevel();
      const order = ["m1", "phase", "pol", "disp", "m2"];
      return order.filter((key) => level.controls[key] && level.controls[key].enabled);
    },

    loadLevel(index, opts = {}) {
      const targetIdx = clamp(index, 0, LEVELS.length - 1);
      if (!opts.keepState && targetIdx >= this.progress.unlocked) {
        return;
      }
      this.levelIndex = targetIdx;
      const lvl = this.currentLevel();
      this.controls.m1 = lvl.controls.m1.initial;
      this.controls.m2 = lvl.controls.m2.initial;
      this.controls.phase = lvl.controls.phase.initial;
      this.controls.pol = lvl.controls.pol.initial;
      this.controls.disp = lvl.controls.disp.initial;

      this.elapsedTime = 0;
      this.timer = lvl.timeLimit;
      this.pressure = lvl.basePressure;
      this.channels = (lvl.channels || []).map((id) => ({ id, active: true, value: this.controls[id] || 0 }));
      this.particleTrails = [];
      this.alignmentStatus = "MISALIGNED";
      this.optics.lockProgress = 0;
      this.optics.isLocking = false;
      this.lockFlash = 0;
      this.collisionCooldown = 0;
      this.collisionFlash = 0;
      this.stabilizeCooldown = 0;
      this.stabilizeFlash = 0;
      this.particles = [];
      this.hoveredControl = null;
      this.draggingControl = null;

      const enabled = this.getEnabledControls(lvl);
      this.selectedControl = enabled.includes("phase") ? "phase" : enabled[0] || "phase";
      this.activeChannel = this.selectedControl;

      this.buildDockTabs();
      this.computeOptics(0);
      this.updateHUD();
      this.syncDockUI();

      if (!opts.keepState) {
        this.setState("playing");
      }
    },

    buildDockTabs() {
      const container = this.dom["dock-tabs"];
      if (!container) return;
      container.innerHTML = "";
      const enabled = this.getEnabledControls();
      enabled.forEach((key) => {
        const meta = CONTROL_META[key];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "comp-tab";
        btn.dataset.control = key;
        btn.textContent = meta.label;
        btn.title = meta.title;
        btn.addEventListener("click", () => {
          this.audio.unlock();
          this.audio.playClick();
          this.selectedControl = key;
          this.syncDockUI();
        });
        container.appendChild(btn);
      });
    },

    syncDockUI() {
      if (!this.dom["control-dock"]) return;
      const key = this.selectedControl;
      const meta = CONTROL_META[key];
      if (!meta) return;

      this.dom["dock-tag"].textContent = meta.label;
      this.dom["dock-desc"].textContent = meta.desc;

      const slider = this.dom["dock-slider"];
      slider.min = String(meta.min);
      slider.max = String(meta.max);
      slider.step = String(meta.step);
      slider.value = String(this.controls[key]);

      const val = this.controls[key];
      if (key === "pol") {
        this.dom["dock-value"].textContent = `${Math.round(val * 100)}%`;
      } else if (key === "m1" || key === "m2") {
        const sign = val > 0.04 ? "+" : "";
        this.dom["dock-value"].textContent = `${sign}${val.toFixed(1)}°`;
      } else if (key === "disp") {
        const sign = val > 0.004 ? "+" : "";
        this.dom["dock-value"].textContent = `${sign}${val.toFixed(2)} T`;
      } else {
        const sign = val > 0.004 ? "+" : "";
        this.dom["dock-value"].textContent = `${sign}${val.toFixed(3)} λ`;
      }

      // Highlight active & aligned tabs
      const lvl = this.currentLevel();
      const statusMap = {
        m1: this.optics.alignM1 > 0.92,
        m2: this.optics.alignM2 > 0.92,
        phase: this.optics.purity >= lvl.purityMin,
        pol: this.optics.visibility >= 0.93,
        disp: this.optics.dispMatch >= 0.92,
      };
      const tabs = this.dom["dock-tabs"].querySelectorAll(".comp-tab");
      tabs.forEach((tab) => {
        const k = tab.dataset.control;
        tab.classList.toggle("active", k === key);
        tab.classList.toggle("locked", Boolean(statusMap[k]));
      });
    },

    updateHUD() {
      const lvl = this.currentLevel();
      if (this.dom["hud-stage-name"]) {
        this.dom["hud-stage-name"].textContent = `${lvl.code} · ${lvl.difficulty} · ${lvl.name}`;
      }
      if (this.dom["hud-isotope"]) {
        this.dom["hud-isotope"].textContent = lvl.targetIso;
        this.dom["hud-isotope"].style.color = lvl.targetColor;
      }
      if (this.dom["hud-level"]) {
        this.dom["hud-level"].textContent = `${this.levelIndex + 1} / ${LEVELS.length}`;
      }
      if (this.dom["hud-score"]) {
        this.dom["hud-score"].textContent = String(this.totalScore).padStart(4, "0");
      }
      if (this.dom["hud-pressure"]) {
        this.dom["hud-pressure"].textContent = `${Math.round(this.pressure)}%`;
        this.dom["hud-pressure"].style.color =
          this.pressure >= 75 ? "#ff3b5c" : this.pressure >= 50 ? "#ffbe3b" : "#22f3c4";
      }
      if (this.dom["hud-time"]) {
        this.dom["hud-time"].textContent = formatTime(this.timer);
        this.dom["hud-time"].style.color = this.timer <= 20 ? "#ff3b5c" : "";
      }
      if (this.dom["btn-audio"]) {
        this.dom["btn-audio"].classList.toggle("muted", this.audio.muted);
      }
      if (this.dom["audio-wave"]) {
        this.dom["audio-wave"].style.opacity = this.audio.muted ? "0.18" : "1";
      }
      if (this.dom["toggle-audio"]) {
        this.dom["toggle-audio"].textContent = this.audio.muted ? "OFF" : "ON";
      }
      if (this.dom["setting-volume"]) {
        this.dom["setting-volume"].value = String(Math.round(this.audio.volume * 100));
      }
    },

    renderLevelsGrid() {
      const grid = this.dom["levels-grid"];
      if (!grid) return;
      grid.innerHTML = "";
      LEVELS.forEach((lvl, idx) => {
        const isUnlocked = idx < this.progress.unlocked;
        const stars = this.progress.stars[idx] || 0;
        const isCompleted = stars > 0;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "level-card";
        if (!isUnlocked) {
          btn.classList.add("is-locked");
          btn.disabled = true;
        } else if (isCompleted) {
          btn.classList.add("is-completed");
        }
        let starHtml = "";
        for (let s = 1; s <= 3; s += 1) {
          starHtml += `<span class="${s <= stars ? "filled" : ""}">★</span>`;
        }
        const statusText = !isUnlocked ? "LOCKED" : isCompleted ? "COMPLETED" : "AVAILABLE";
        const statusClass = !isUnlocked ? "locked" : isCompleted ? "done" : "";
        const diffClass = `diff-${lvl.difficulty.toLowerCase()}`;
        btn.innerHTML = `
          <div class="level-card-top">
            <span>${lvl.code}</span>
            <span class="diff-badge ${diffClass}">${lvl.difficulty}</span>
          </div>
          <div class="level-card-iso" style="color:${isUnlocked ? lvl.targetColor : "#8ea9d6"}">${lvl.name}</div>
          <div class="level-card-name">${lvl.objective}</div>
          <div class="level-card-footer">
            <span class="status-pill ${statusClass}">${statusText}</span>
            <span class="level-card-stars">${starHtml}</span>
          </div>
        `;
        btn.addEventListener("click", () => {
          if (!isUnlocked) return;
          this.audio.unlock();
          this.audio.playClick();
          this.loadLevel(idx);
        });
        grid.appendChild(btn);
      });
    },

    /* ------------------------------------------------------------------------
       Optical Physics Engine
       ------------------------------------------------------------------------ */
    computeOptics(dt) {
      const lvl = this.currentLevel();
      const o = this.optics;

      // Ambient menu demo smoothly oscillates around resonance
      const inMenuDemo = this.state === "home" || this.state === "missionSelect";
      const m1Deg = inMenuDemo ? Math.sin(this.animTime * 0.45) * 0.8 : this.controls.m1;
      const m2Deg = inMenuDemo ? Math.cos(this.animTime * 0.35) * 0.7 : this.controls.m2;
      const phaseVal = inMenuDemo
        ? lvl.phaseTarget + Math.sin(this.animTime * 0.55) * 0.24
        : this.controls.phase;
      const polVal = inMenuDemo ? 1.0 : this.controls.pol;
      const dispVal = inMenuDemo ? lvl.controls.disp.target : this.controls.disp;

      // Mirror ray geometry (law of reflection: mirror tilt θ deflects beam by 2θ)
      const armLen = OPTICS_POS.bs2.x - OPTICS_POS.m1.x; // 360
      const m1Rad = (m1Deg * 2 * Math.PI) / 180;
      o.beamM1End = {
        x: OPTICS_POS.m1.x + Math.cos(m1Rad) * armLen,
        y: OPTICS_POS.m1.y + Math.sin(m1Rad) * armLen,
      };

      const vArmLen = OPTICS_POS.m2.y - OPTICS_POS.bs2.y; // 224
      const m2Rad = -Math.PI / 2 + (m2Deg * 2 * Math.PI) / 180;
      o.beamM2End = {
        x: OPTICS_POS.m2.x + Math.cos(m2Rad) * vArmLen,
        y: OPTICS_POS.m2.y + Math.sin(m2Rad) * vArmLen,
      };

      // Alignment overlap on BS2 recombiner
      const m1Miss = Math.abs(o.beamM1End.y - OPTICS_POS.bs2.y);
      const m2Miss = Math.abs(o.beamM2End.x - OPTICS_POS.bs2.x);
      o.alignM1 = Math.exp(-Math.pow(m1Miss / 28, 2));
      o.alignM2 = Math.exp(-Math.pow(m2Miss / 28, 2));
      o.alignment = clamp(o.alignM1 * o.alignM2, 0, 1);

      // Arm intensity balance & Michelson fringe visibility V = 2*sqrt(I1*I2)/(I1+I2)
      o.upperIntensity = lvl.upperAtten;
      o.lowerIntensity = polVal;
      const denom = Math.max(0.001, o.upperIntensity + o.lowerIntensity);
      const rawVis = (2 * Math.sqrt(Math.max(0, o.upperIntensity * o.lowerIntensity))) / denom;
      o.visibility = clamp(rawVis * (0.35 + 0.65 * o.alignment), 0, 1);

      // Magnetic dispersion cell mismatch
      const dispErr = lvl.controls.disp.enabled ? dispVal - lvl.controls.disp.target : 0;
      o.dispMatch = lvl.controls.disp.enabled ? Math.exp(-Math.pow(dispErr / 0.24, 2)) : 1;

      // Subtle thermal drift on higher levels
      o.driftOffset =
        !inMenuDemo && lvl.driftAmp > 0
          ? Math.sin(this.animTime * lvl.driftFreq) * lvl.driftAmp
          : 0;

      // Dual-isotope phase calculation
      const s = phaseVal - lvl.phaseTarget + o.driftOffset;
      const phiTarget = 2 * Math.PI * lvl.phaseKT * s + dispErr * 3.1;
      const phiImpurity = Math.PI + 2 * Math.PI * lvl.phaseKI * s - dispErr * 3.8;
      o.phaseTarget = wrapAngleRad(phiTarget);
      o.phaseImpurity = wrapAngleRad(phiImpurity);

      // Dynamic destructive ripple interference from actual splitter-to-target alignment
      const splitterErr = clamp(Math.abs(phaseVal - lvl.phaseTarget) / 0.85, 0, 1);
      const alignErr = 1 - o.alignment;
      const dispErrNorm = lvl.controls.disp.enabled ? 1 - o.dispMatch : 0;
      o.interference = clamp(splitterErr * 0.6 + alignErr * 0.25 + dispErrNorm * 0.15, 0, 1);

      // Output Port A (constructive for Target, destructive for Impurity)
      // Scale smoothly by alignment so stray beams visibly drop detector signal
      const sigGain = 0.08 + 0.92 * o.alignment;
      const tA = 0.5 * (1 + o.visibility * Math.cos(phiTarget)) * sigGain;
      const iA = 0.5 * (1 + o.visibility * Math.cos(phiImpurity)) * sigGain;

      o.targetA = clamp(tA, 0, 1);
      o.targetB = clamp(sigGain - tA, 0, 1);
      o.impurityA = clamp(iA, 0, 1);
      o.impurityB = clamp(sigGain - iA, 0, 1);

      const portATotal = o.targetA + o.impurityA;
      o.purity = portATotal > 0.02 ? o.targetA / portATotal : 0;

      // Check lock criteria
      const alignedOk = o.alignment >= lvl.alignMin;
      const visOk = rawVis >= 0.9;
      const dispOk = !lvl.controls.disp.enabled || o.dispMatch >= 0.88;
      const purityOk = o.purity >= lvl.purityMin && o.targetA >= 0.78;
      o.inResonance = alignedOk && visOk && dispOk && purityOk;

      // Status guidance message
      if (!alignedOk) {
        if (o.alignM1 < o.alignM2 && lvl.controls.m1.enabled) {
          o.statusText = "ALIGN MIRROR M1";
        } else if (lvl.controls.m2.enabled) {
          o.statusText = "ALIGN MIRROR M2";
        } else {
          o.statusText = "CHECK ALIGNMENT";
        }
        o.statusTone = "amber";
      } else if (!visOk) {
        o.statusText = "BALANCE POLARIZER";
        o.statusTone = "amber";
      } else if (!dispOk) {
        o.statusText = "TUNE DISPERSION";
        o.statusTone = "amber";
      } else if (o.inResonance) {
        o.statusText = o.lockProgress > 0.65 ? "HOLDING LOCK..." : "LOCK ACQUIRING";
        o.statusTone = "emerald";
      } else if (o.targetA > 0.68 && o.purity < lvl.purityMin) {
        o.statusText = "IMPURITY LEAK";
        o.statusTone = "magenta";
      } else {
        o.statusText = "TUNE PHASE ΔL";
        o.statusTone = "cyan";
      }

      // Advance lock progress during active play
      if (this.state === "gameplay") {
        if (o.inResonance) {
          o.isLocking = true;
          o.lockProgress = clamp(o.lockProgress + lvl.lockRate * dt, 0, 1);
          if (Math.random() < 0.45) {
            this.spawnCollectorSpark(lvl.targetColor);
          }
          if (o.lockProgress >= 1) {
            this.completeLevel();
          }
        } else {
          o.isLocking = false;
          o.lockProgress = clamp(o.lockProgress - lvl.lockDecay * dt, 0, 1);
        }
        this.audio.updateLockHum(o.lockProgress, o.isLocking, true);
      } else {
        o.isLocking = false;
      }
    },

    completeLevel() {
      const lvl = this.currentLevel();
      this.lockFlash = 1.0;
      this.audio.updateLockHum(0, false, false);
      this.audio.playLockComplete();

      // Celebration particle burst at Collector Port A
      for (let i = 0; i < 42; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 145;
        this.particles.push({
          x: OPTICS_POS.portA.x,
          y: OPTICS_POS.portA.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.7 + Math.random() * 0.7,
          maxLife: 1.4,
          r: 2 + Math.random() * 3,
          color: i % 3 === 0 ? "#ffffff" : lvl.targetColor,
        });
      }

      const purityScore = Math.round(this.optics.purity * 600);
      const visScore = Math.round(this.optics.visibility * 300);
      const speedBonus = Math.round(clamp(1 - this.elapsedTime / (lvl.parTime * 2.2), 0, 1) * 500);
      const points = purityScore + visScore + speedBonus;

      let stars = 1;
      if (this.optics.purity >= 0.94 && this.elapsedTime <= lvl.parTime * 1.45) stars = 2;
      if (this.optics.purity >= 0.96 && this.optics.visibility >= 0.93 && this.elapsedTime <= lvl.parTime) {
        stars = 3;
      }

      if (stars > (this.progress.stars[this.levelIndex] || 0)) {
        this.progress.stars[this.levelIndex] = stars;
      }
      if (points > (this.progress.bestScore[this.levelIndex] || 0)) {
        this.progress.bestScore[this.levelIndex] = points;
      }
      if (this.levelIndex + 2 > this.progress.unlocked) {
        this.progress.unlocked = Math.min(LEVELS.length, this.levelIndex + 2);
      }
      this.recalcTotalScore();
      this.saveProgress();
      this.renderLevelsGrid();

      // Populate completion card
      if (this.dom["complete-title"]) {
        this.dom["complete-title"].textContent = `${lvl.targetIso} Isolated`;
      }
      if (this.dom["complete-stars"]) {
        let html = "";
        for (let s = 1; s <= 3; s += 1) {
          html += `<span class="star-glyph ${s <= stars ? "filled" : ""}">★</span>`;
        }
        this.dom["complete-stars"].innerHTML = html;
      }
      if (this.dom["complete-purity"]) {
        this.dom["complete-purity"].textContent = `${(this.optics.purity * 100).toFixed(1)}%`;
      }
      if (this.dom["complete-vis"]) {
        this.dom["complete-vis"].textContent = `${(this.optics.visibility * 100).toFixed(1)}%`;
      }
      if (this.dom["complete-time"]) {
        this.dom["complete-time"].textContent = formatTime(this.elapsedTime);
      }
      if (this.dom["complete-points"]) {
        this.dom["complete-points"].textContent = `+${points}`;
      }
      if (this.dom["btn-next"]) {
        this.dom["btn-next"].textContent =
          this.levelIndex < LEVELS.length - 1 ? "NEXT STAGE" : "VIEW REPORT";
      }

      this.setState("levelComplete");
    },

    showVictory() {
      const totalStars = this.progress.stars.reduce((a, b) => a + b, 0);
      if (this.dom["victory-score"]) {
        this.dom["victory-score"].textContent = String(this.totalScore);
      }
      if (this.dom["victory-stars"]) {
        this.dom["victory-stars"].textContent = `${totalStars} / ${LEVELS.length * 3}`;
      }
      this.setState("victory");
    },

    spawnCollectorSpark(color) {
      const angle = (Math.random() - 0.5) * 1.6;
      const spd = 25 + Math.random() * 55;
      this.particles.push({
        x: OPTICS_POS.portA.x - 10,
        y: OPTICS_POS.portA.y + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        r: 1.5 + Math.random() * 1.8,
        color,
      });
    },

    /* ------------------------------------------------------------------------
       Control Adjustment & Input Events
       ------------------------------------------------------------------------ */
    getControlBenchPos(key) {
      if (key === "m1") return OPTICS_POS.m1;
      if (key === "m2") return OPTICS_POS.m2;
      if (key === "phase") {
        return {
          x: OPTICS_POS.phase.x + this.controls.phase * 36,
          y: OPTICS_POS.phase.y,
        };
      }
      if (key === "pol") return OPTICS_POS.polarizer;
      if (key === "disp") return OPTICS_POS.dispersion;
      return { x: 0, y: 0 };
    },

    hitTestControls(bx, by) {
      const enabled = this.getEnabledControls();
      let best = null;
      let bestDist = Infinity;
      enabled.forEach((key) => {
        const pos = this.getControlBenchPos(key);
        const r = CONTROL_META[key].hitRadius;
        const dx = bx - pos.x;
        const dy = by - pos.y;
        const d = Math.hypot(dx, dy);
        if (d <= r && d < bestDist) {
          best = key;
          bestDist = d;
        }
      });
      return best;
    },

    setControlValue(key, rawValue) {
      const meta = CONTROL_META[key];
      if (!meta) return;
      const lvl = this.currentLevel();
      if (!lvl.controls[key] || !lvl.controls[key].enabled) return;
      const next = clamp(rawValue, meta.min, meta.max);
      if (Math.abs(next - this.controls[key]) > 0.0001) {
        this.controls[key] = next;
        this.audio.tick();
        this.syncDockUI();
      }
    },

    nudgeControl(key, dir, fine = false) {
      const meta = CONTROL_META[key];
      if (!meta) return;
      const factor = fine ? 0.35 : 2.0;
      const step =
        key === "phase"
          ? (fine ? 0.006 : 0.025)
          : key === "pol"
          ? (fine ? 0.01 : 0.04)
          : key === "disp"
          ? (fine ? 0.015 : 0.05)
          : meta.step * (fine ? 1 : 3.5);
      this.setControlValue(key, this.controls[key] + dir * (step || meta.step * factor));
    },

    bindEvents() {
      window.addEventListener("resize", () => this.resize());

      // Menu & HUD buttons
      const onClick = (id, fn) => {
        const el = this.dom[id];
        if (!el) return;
        el.addEventListener("click", () => {
          this.audio.unlock();
          this.audio.playClick();
          fn();
        });
      };

      onClick("btn-start", () => this.loadLevel(0));
      onClick("btn-howto", () => this.setState("howto"));
      onClick("btn-howto-back", () => this.setState("menu"));
      onClick("btn-settings", () => {
        this.updateHUD();
        this.setState("settings");
      });
      onClick("btn-settings-back", () => this.setState("menu"));
      onClick("toggle-audio", () => {
        this.audio.toggleMute();
        this.updateHUD();
      });
      if (this.dom["setting-volume"]) {
        this.dom["setting-volume"].addEventListener("input", (e) => {
          this.audio.unlock();
          const v = parseFloat(e.target.value);
          if (!Number.isNaN(v)) {
            this.audio.setVolume(v / 100);
          }
        });
      }
      onClick("btn-clear-data", () => {
        this.progress.unlocked = 1;
        this.progress.stars = [0, 0, 0, 0, 0];
        this.progress.bestScore = [0, 0, 0, 0, 0];
        this.recalcTotalScore();
        this.saveProgress();
        this.renderLevelsGrid();
        this.updateHUD();
      });
      onClick("btn-levels", () => {
        this.renderLevelsGrid();
        this.setState("levels");
      });
      onClick("btn-levels-back", () => this.setState("menu"));
      onClick("btn-audio", () => {
        this.audio.toggleMute();
        this.updateHUD();
      });
      onClick("btn-reset", () => {
        if (this.state === "gameplay" || this.state === "paused") {
          this.loadLevel(this.levelIndex);
        }
      });
      onClick("btn-pause", () => {
        if (this.state === "gameplay") {
          this.setState("paused");
        } else if (this.state === "paused") {
          this.setState("playing");
        }
      });
      onClick("btn-menu", () => this.setState("home"));
      onClick("btn-resume", () => this.setState("playing"));
      onClick("btn-pause-reset", () => this.loadLevel(this.levelIndex));
      onClick("btn-pause-menu", () => this.setState("menu"));
      onClick("btn-next", () => {
        if (this.levelIndex < LEVELS.length - 1) {
          this.loadLevel(this.levelIndex + 1);
        } else {
          this.showVictory();
        }
      });
      onClick("btn-retry-fail", () => this.loadLevel(this.levelIndex));
      onClick("btn-fail-menu", () => {
        this.renderLevelsGrid();
        this.setState("missionSelect");
      });
      onClick("btn-replay", () => this.loadLevel(this.levelIndex));
      onClick("btn-victory-menu", () => {
        this.renderLevelsGrid();
        this.setState("levels");
      });
      onClick("btn-victory-restart", () => this.loadLevel(0));

      // Fine tuning dock slider & buttons
      if (this.dom["dock-slider"]) {
        this.dom["dock-slider"].addEventListener("input", (e) => {
          this.audio.unlock();
          const v = parseFloat(e.target.value);
          if (!Number.isNaN(v)) {
            this.setControlValue(this.selectedControl, v);
          }
        });
      }
      if (this.dom["dock-dec"]) {
        this.dom["dock-dec"].addEventListener("click", (e) => {
          this.audio.unlock();
          this.nudgeControl(this.selectedControl, -1, e.shiftKey);
        });
      }
      if (this.dom["dock-inc"]) {
        this.dom["dock-inc"].addEventListener("click", (e) => {
          this.audio.unlock();
          this.nudgeControl(this.selectedControl, 1, e.shiftKey);
        });
      }

      // Pointer drag on optical bench canvas
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.state !== "gameplay") return;
        this.audio.unlock();
        const pt = this.screenToBench(e.clientX, e.clientY);
        const hit = this.hitTestControls(pt.x, pt.y);
        if (hit) {
          this.selectedControl = hit;
          this.draggingControl = hit;
          this.dragStartPointer = pt;
          this.dragStartValue = this.controls[hit];
          this.syncDockUI();
          try {
            this.canvas.setPointerCapture(e.pointerId);
          } catch (_err) {
            // Ignore
          }
          this.canvas.style.cursor = "grabbing";
        }
      });

      this.canvas.addEventListener("pointermove", (e) => {
        if (this.state !== "gameplay") {
          this.canvas.style.cursor = "default";
          return;
        }
        const pt = this.screenToBench(e.clientX, e.clientY);
        if (this.draggingControl) {
          const key = this.draggingControl;
          const dx = pt.x - this.dragStartPointer.x;
          const dy = pt.y - this.dragStartPointer.y;
          const fine = e.shiftKey ? 0.3 : 1.0;

          if (key === "m1") {
            this.setControlValue("m1", this.dragStartValue + dy * 0.14 * fine);
          } else if (key === "m2") {
            this.setControlValue("m2", this.dragStartValue + dx * 0.14 * fine);
          } else if (key === "phase") {
            this.setControlValue("phase", this.dragStartValue + (dx / 65) * fine);
          } else if (key === "pol") {
            this.setControlValue("pol", this.dragStartValue - (dy / 110) * fine + (dx / 180) * fine);
          } else if (key === "disp") {
            this.setControlValue("disp", this.dragStartValue + (dx / 95) * fine);
          }
        } else {
          const hit = this.hitTestControls(pt.x, pt.y);
          this.hoveredControl = hit;
          this.canvas.style.cursor = hit ? "grab" : "default";
        }
      });

      const endDrag = (e) => {
        if (this.draggingControl) {
          this.draggingControl = null;
          this.canvas.style.cursor = this.hoveredControl ? "grab" : "default";
          try {
            if (e && e.pointerId !== undefined) {
              this.canvas.releasePointerCapture(e.pointerId);
            }
          } catch (_err) {
            // Ignore
          }
        }
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);

      // Mouse wheel fine-tuning
      this.canvas.addEventListener(
        "wheel",
        (e) => {
          if (this.state !== "gameplay") return;
          e.preventDefault();
          this.audio.unlock();
          const pt = this.screenToBench(e.clientX, e.clientY);
          const hit = this.hitTestControls(pt.x, pt.y) || this.selectedControl;
          if (hit) {
            this.selectedControl = hit;
            const dir = e.deltaY < 0 ? 1 : -1;
            this.nudgeControl(hit, dir, e.shiftKey);
          }
        },
        { passive: false }
      );

      // Keyboard controls
      window.addEventListener("keydown", (e) => {
        if (e.repeat && (e.code === "KeyP" || e.code === "Escape" || e.code === "KeyM")) return;
        this.activeKeys[e.code] = true;

        if (e.code === "KeyM") {
          this.audio.toggleMute();
          this.updateHUD();
          return;
        }
        if (e.code === "KeyP" || e.code === "Escape") {
          if (this.state === "gameplay") {
            this.setState("paused");
          } else if (this.state === "paused") {
            this.setState("playing");
          }
          return;
        }
        if (this.state !== "gameplay") {
          if ((e.code === "Enter" || e.code === "Space") && this.state === "home") {
            e.preventDefault();
            this.audio.unlock();
            this.loadLevel(0);
          } else if ((e.code === "Enter" || e.code === "Space") && this.state === "completed") {
            e.preventDefault();
            if (this.levelIndex < LEVELS.length - 1) {
              this.loadLevel(this.levelIndex + 1);
            } else {
              this.showVictory();
            }
          }
          return;
        }

        if (e.code === "KeyR") {
          this.loadLevel(this.levelIndex);
          return;
        }

        if (e.code === "Space") {
          e.preventDefault();
          this.triggerStabilize();
          return;
        }

        if (e.code === "Tab" || e.code === "KeyQ" || e.code === "KeyE") {
          e.preventDefault();
          const enabled = this.getEnabledControls();
          if (enabled.length === 0) return;
          const idx = enabled.indexOf(this.selectedControl);
          const step = e.code === "KeyQ" || (e.code === "Tab" && e.shiftKey) ? -1 : 1;
          const next = enabled[(idx + step + enabled.length) % enabled.length];
          this.selectedControl = next;
          this.activeChannel = next;
          this.audio.playClick();
          this.syncDockUI();
          return;
        }

        if (e.code.startsWith("Digit")) {
          const num = parseInt(e.code.replace("Digit", ""), 10);
          if (num >= 1 && num <= 5) {
            const enabled = this.getEnabledControls();
            const targetKey = enabled[num - 1];
            if (targetKey) {
              this.selectedControl = targetKey;
              this.activeChannel = targetKey;
              this.audio.playClick();
              this.syncDockUI();
            }
          }
          return;
        }
      });

      window.addEventListener("keyup", (e) => {
        delete this.activeKeys[e.code];
      });
    },

    processHeldKeys(dt) {
      if (this.state !== "gameplay") {
        this.splitterMoveDir = 0;
        return;
      }
      const fine = this.activeKeys["ShiftLeft"] || this.activeKeys["ShiftRight"];

      // Real player-controlled horizontal wave-splitter movement (LEFT/RIGHT or A/D)
      let moveDir = 0;
      if (this.activeKeys["ArrowLeft"] || this.activeKeys["KeyA"]) moveDir -= 1;
      if (this.activeKeys["ArrowRight"] || this.activeKeys["KeyD"]) moveDir += 1;
      this.splitterMoveDir = moveDir;

      if (moveDir !== 0) {
        const rate = fine ? 0.22 : 0.68;
        // Strictly clamp within playable channel [-1, 1] with zero auto-alignment
        const nextPos = clamp(this.controls.phase + moveDir * rate * dt, -1, 1);
        if (Math.abs(nextPos - this.controls.phase) > 0.0001) {
          this.controls.phase = nextPos;
          this.audio.tick();
          this.syncDockUI();
        }
      }

      // Secondary component tuning with Q/E or UP/DOWN
      const key = this.selectedControl;
      let secDir = 0;
      if (this.activeKeys["ArrowDown"] || this.activeKeys["KeyS"]) secDir -= 1;
      if (this.activeKeys["ArrowUp"] || this.activeKeys["KeyW"]) secDir += 1;

      if (secDir !== 0 && key !== "phase") {
        const rate =
          key === "m1" || key === "m2"
            ? fine
              ? 2.2
              : 7.5
            : key === "pol"
            ? fine
              ? 0.16
              : 0.5
            : fine
            ? 0.22
            : 0.72;
        this.setControlValue(key, this.controls[key] + secDir * rate * dt);
      }
    },

    /* ------------------------------------------------------------------------
       Main Loop
       ------------------------------------------------------------------------ */
    loop(timestamp) {
      const rawDt = (timestamp - this.lastFrameTime) / 1000;
      this.lastFrameTime = timestamp;
      const dt = clamp(rawDt, 0.001, 0.05);

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame((t) => this.loop(t));
    },

    update(dt) {
      // Freeze every gameplay & simulation update when paused
      if (this.state === "paused") {
        this.audio.updateLockHum(0, false, false);
        return;
      }
      this.animTime += dt;

      if (this.state === "gameplay") {
        this.elapsedTime += dt;
        this.timer = Math.max(0, this.timer - dt);
        this.processHeldKeys(dt);

        const lvl = this.currentLevel();
        if (this.optics.inResonance) {
          this.pressure = clamp(this.pressure - lvl.pressureReliefRate * dt, 0, 100);
          this.alignmentStatus = this.optics.lockProgress > 0.7 ? "LOCKED" : "ALIGNED";
        } else {
          // Continuously increase pressure according to level's pressureRate and current interference
          const interfMultiplier = 1 + this.optics.interference * 1.4;
          this.pressure = clamp(this.pressure + lvl.pressureRate * interfMultiplier * dt, 0, 100);
          this.alignmentStatus = this.pressure >= 75 ? "CRITICAL" : this.optics.alignment < lvl.alignMin ? "MISALIGNED" : "DRIFTING";
        }
        this.activeChannel = this.selectedControl;

        // Spawn moving decaying particle trail hazards scaled by level difficulty
        if (Math.random() < lvl.trailSpawnRate * dt * 16) {
          const upper = Math.random() < 0.78;
          this.particleTrails.push({
            x: upper ? OPTICS_POS.m1.x + 12 : OPTICS_POS.bs1.x + 12,
            y: (upper ? OPTICS_POS.m1.y : OPTICS_POS.bs1.y) + (Math.random() - 0.5) * 14,
            vx: lvl.trailSpeed + (Math.random() - 0.5) * 36,
            vy: (Math.random() - 0.5) * 12,
            life: 1.0,
            upper,
            hit: false,
            color: upper ? "#ff3b5c" : "#a855f7",
          });
        }

        if (this.timer <= 0) {
          this.failMission("Mission timer expired before isotope lock was confirmed.");
        } else if (this.pressure >= 100) {
          this.failMission("Containment pressure exceeded critical threshold.");
        }
      }

      // Update moving decaying particle trails & check wave-splitter hazard collision
      const splitterX = OPTICS_POS.phase.x + this.controls.phase * 36;
      const splitterY = OPTICS_POS.phase.y;
      const activeLvl = this.currentLevel();
      for (let i = this.particleTrails.length - 1; i >= 0; i -= 1) {
        const pt = this.particleTrails[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt * 0.45;

        // Real gameplay hazard with short collision cooldown to prevent repeated instant damage
        if (
          this.state === "gameplay" &&
          pt.upper &&
          !pt.hit &&
          this.collisionCooldown <= 0 &&
          Math.abs(pt.x - splitterX) < 16 &&
          Math.abs(pt.y - splitterY) < 22
        ) {
          pt.hit = true;
          pt.life = 0;
          this.collisionCooldown = 0.65;
          this.collisionFlash = 1.0;
          this.pressure = clamp(this.pressure + activeLvl.trailHazardPressure, 0, 100);
          this.ripples.push({
            x: splitterX,
            y: splitterY,
            r: 8,
            maxR: 64,
            alpha: 0.9,
            color: "#ff3b5c",
          });
          this.audio.tick();
        }

        if (pt.life <= 0 || pt.x > OPTICS_POS.bs2.x) {
          this.particleTrails.splice(i, 1);
        }
      }

      if (this.lockFlash > 0) {
        this.lockFlash = Math.max(0, this.lockFlash - dt * 2.2);
      }
      if (this.collisionCooldown > 0) {
        this.collisionCooldown = Math.max(0, this.collisionCooldown - dt);
      }
      if (this.collisionFlash > 0) {
        this.collisionFlash = Math.max(0, this.collisionFlash - dt * 3.0);
      }
      if (this.stabilizeCooldown > 0) {
        this.stabilizeCooldown = Math.max(0, this.stabilizeCooldown - dt);
      }
      if (this.collisionFlash > 0) {
        ctx.fillStyle = `rgba(255, 59, 92, ${this.collisionFlash * 0.22})`;
        ctx.fillRect(0, 0, BENCH_W, BENCH_H);
        ctx.save();
        ctx.font = '800 13px "Orbitron", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = `rgba(255, 95, 120, ${this.collisionFlash})`;
        ctx.fillText("⚠ HAZARD IMPACT · PRESSURE SPIKE", 376, 82);
        ctx.restore();
      }
      if (this.stabilizeFlash > 0) {
        this.stabilizeFlash = Math.max(0, this.stabilizeFlash - dt * 2.4);
      }

      this.computeOptics(dt);

      // Ambient motes
      for (let i = 0; i < this.ambientMotes.length; i += 1) {
        const m = this.ambientMotes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < 0) m.x = BENCH_W;
        if (m.x > BENCH_W) m.x = 0;
        if (m.y < 0) m.y = BENCH_H;
        if (m.y > BENCH_H) m.y = 0;
      }

      // Spawn dynamic destructive interference ripples proportional to misalignment
      if (this.state === "gameplay" && this.optics.interference > 0.08) {
        const spawnProb = 0.04 + this.optics.interference * 0.28;
        if (Math.random() < spawnProb) {
          const sx = OPTICS_POS.phase.x + this.controls.phase * 36;
          this.ripples.push({
            x: Math.random() < 0.65 ? sx : OPTICS_POS.bs2.x,
            y: OPTICS_POS.phase.y,
            r: 8,
            maxR: 38 + this.optics.interference * 78,
            alpha: 0.28 + this.optics.interference * 0.52,
            color: this.optics.interference > 0.55 ? "#ff3b5c" : "#ffbe3b",
          });
        }
      }
      for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
        const rp = this.ripples[i];
        rp.r += (36 + this.optics.interference * 64) * dt;
        rp.alpha -= dt * 0.9;
        if (rp.alpha <= 0 || rp.r >= rp.maxR) {
          this.ripples.splice(i, 1);
        }
      }

      // Active particles
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      // Throttle HUD text updates to ~10 Hz
      if (this.animTime - this.lastUiSync > 0.1) {
        this.lastUiSync = this.animTime;
        if (this.state === "gameplay") {
          this.updateHUD();
          this.syncDockUI();
        }
      }
    },

    triggerStabilize() {
      if (this.state !== "gameplay" || this.stabilizeCooldown > 0) return;
      const reduction = 18;
      this.pressure = clamp(this.pressure - reduction, 0, 100);
      this.stabilizeCooldown = 5.0;
      this.stabilizeFlash = 1.0;
      this.audio.unlock();
      this.audio.playClick();
      this.updateHUD();
    },

    failMission(reason) {
      this.audio.updateLockHum(0, false, false);
      if (this.dom["fail-reason"]) {
        this.dom["fail-reason"].textContent = reason;
      }
      this.setState("failed");
    },

    /* ------------------------------------------------------------------------
       Rendering
       ------------------------------------------------------------------------ */
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // Full-bleed dark space backdrop
      const bgGrad = ctx.createRadialGradient(
        this.viewW * 0.35,
        this.viewH * 0.25,
        20,
        this.viewW * 0.5,
        this.viewH * 0.5,
        Math.max(this.viewW, this.viewH) * 0.75
      );
      bgGrad.addColorStop(0, "#0a1736");
      bgGrad.addColorStop(0.55, "#050b1d");
      bgGrad.addColorStop(1, "#02050f");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // Apply responsive optical bench coordinate transform
      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      this.drawOpticalBreadboard(ctx);
      this.drawCyclotronChamber(ctx);
      this.drawOpticalRailsAndGuides(ctx);
      this.drawLaserBeams(ctx);
      this.drawOpticalComponents(ctx);
      this.drawDetectors(ctx);
      this.drawMetrologyScope(ctx);
      this.drawParticles(ctx);
      this.drawInterferenceRipples(ctx);
      this.drawBenchFooterHint(ctx);

      if (this.lockFlash > 0) {
        ctx.fillStyle = `rgba(52, 211, 153, ${this.lockFlash * 0.22})`;
        ctx.fillRect(0, 0, BENCH_W, BENCH_H);
      }
      if (this.collisionFlash > 0) {
        ctx.fillStyle = `rgba(255, 59, 92, ${this.collisionFlash * 0.22})`;
        ctx.fillRect(0, 0, BENCH_W, BENCH_H);
        ctx.save();
        ctx.font = '800 13px "Orbitron", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = `rgba(255, 95, 120, ${this.collisionFlash})`;
        ctx.fillText("⚠ HAZARD IMPACT · PRESSURE SPIKE", 376, 82);
        ctx.restore();
      }
      if (this.stabilizeFlash > 0) {
        ctx.fillStyle = `rgba(0, 229, 255, ${this.stabilizeFlash * 0.16})`;
        ctx.fillRect(0, 0, BENCH_W, BENCH_H);
        ctx.save();
        ctx.font = '800 12px "Orbitron", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = `rgba(0, 229, 255, ${this.stabilizeFlash})`;
        ctx.fillText("PRESSURE STABILIZED -18%", 376, 102);
        ctx.restore();
      }

      ctx.restore();
    },

    drawRoundedRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    },

    drawOpticalBreadboard(ctx) {
      // Main anodized navy-space optical reactor slab
      const grad = ctx.createLinearGradient(0, 0, BENCH_W, BENCH_H);
      grad.addColorStop(0, "#0c1b3d");
      grad.addColorStop(0.5, "#07122b");
      grad.addColorStop(1, "#0c0f2e");
      this.drawRoundedRect(ctx, 20, 22, BENCH_W - 40, BENCH_H - 44, 16);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(0, 229, 255, 0.36)";
      ctx.stroke();

      // Inner recessed breadboard area (left side for optics)
      this.drawRoundedRect(ctx, 36, 36, 676, 432, 10);
      ctx.fillStyle = "rgba(3, 8, 22, 0.82)";
      ctx.fill();
      ctx.strokeStyle = "rgba(168, 85, 247, 0.28)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // M6 threaded optical breadboard mounting holes
      ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
      for (let gx = 60; gx <= 692; gx += 32) {
        for (let gy = 58; gy <= 450; gy += 32) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle engraved bench label
      ctx.save();
      ctx.font = '700 10px "Orbitron", Consolas, monospace';
      ctx.fillStyle = "rgba(0, 229, 255, 0.72)";
      ctx.fillText("G0692-TSOTOPE INTERFEROMETER · REACTOR BENCH", 50, 56);
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(168, 85, 247, 0.75)";
      ctx.fillText("VACUUM < 1.2e-7 TORR", 696, 56);
      ctx.restore();

      // Ambient floating dust motes inside the dark chamber
      this.ambientMotes.forEach((m) => {
        if (m.x < 40 || m.x > 708 || m.y < 40 || m.y > 462) return;
        ctx.fillStyle = `rgba(148, 210, 255, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      });
    },

    drawCyclotronChamber(ctx) {
      const cx = 376;
      const cy = 268;
      const t = this.animTime;
      const stress = clamp(this.pressure / 100, 0, 1);
      const isAlert = stress > 0.7;

      ctx.save();
      ctx.beginPath();
      this.drawRoundedRect(ctx, 36, 36, 676, 432, 10);
      ctx.clip();

      // Core radial reactor glow
      const coreGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 185);
      coreGrad.addColorStop(0, isAlert ? "rgba(255, 59, 92, 0.24)" : "rgba(0, 229, 255, 0.2)");
      coreGrad.addColorStop(0.42, isAlert ? "rgba(168, 85, 247, 0.14)" : "rgba(59, 130, 246, 0.12)");
      coreGrad.addColorStop(0.75, "rgba(168, 85, 247, 0.06)");
      coreGrad.addColorStop(1, "rgba(3, 8, 22, 0)");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 185, 0, Math.PI * 2);
      ctx.fill();

      // Outer dashed polar measurement ring
      ctx.strokeStyle = "rgba(59, 130, 246, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, 168, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rotating segmented cyclotron reactor ring (outer)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.24);
      for (let i = 0; i < 6; i += 1) {
        const a0 = (i * Math.PI) / 3 + 0.08;
        const a1 = a0 + 0.72;
        ctx.strokeStyle = i % 2 === 0 ? "rgba(0, 229, 255, 0.34)" : "rgba(168, 85, 247, 0.32)";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 146, a0, a1);
        ctx.stroke();
      }
      ctx.restore();

      // Counter-rotating inner containment ring with orbiting energy arcs
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-t * 0.42);
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 3; i += 1) {
        const a0 = (i * Math.PI * 2) / 3;
        ctx.strokeStyle = isAlert ? "rgba(255, 59, 92, 0.65)" : "rgba(0, 229, 255, 0.55)";
        ctx.shadowColor = isAlert ? "#ff3b5c" : "#00e5ff";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(0, 0, 96, a0, a0 + 1.05);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.restore();

      // Inner pulsing plasma ring
      const pulseR = 46 + Math.sin(t * 3.4) * 4;
      ctx.strokeStyle = isAlert ? "rgba(255, 59, 92, 0.55)" : "rgba(168, 85, 247, 0.52)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
      ctx.stroke();

      // Radial degree tick marks around the cyclotron compass
      ctx.strokeStyle = "rgba(142, 169, 214, 0.25)";
      ctx.lineWidth = 1;
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        const r0 = deg % 45 === 0 ? 156 : 162;
        const r1 = 170;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * r0, cy + Math.sin(rad) * r0);
        ctx.lineTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
        ctx.stroke();
      }

      // Containment energy channels linking core to optical nodes
      const nodes = [OPTICS_POS.bs1, OPTICS_POS.m1, OPTICS_POS.m2, OPTICS_POS.bs2];
      nodes.forEach((n, idx) => {
        ctx.strokeStyle = idx % 2 === 0 ? "rgba(0, 229, 255, 0.14)" : "rgba(168, 85, 247, 0.14)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(n.x, n.y);
        ctx.stroke();
      });

      // Glowing target zone reticle around Port A collector
      const tx = OPTICS_POS.portA.x;
      const ty = OPTICS_POS.portA.y;
      const tPulse = 1 + Math.sin(t * 4) * 0.08;
      ctx.strokeStyle = this.optics.inResonance
        ? "rgba(34, 243, 196, 0.5)"
        : "rgba(0, 229, 255, 0.22)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(tx, ty, 34 * tPulse, 0, Math.PI * 2);
      ctx.stroke();

      // Live Central Containment Pressure Gauge inside the Cyclotron Core
      const gR = 34;
      const gColor = stress >= 0.75 ? "#ff3b5c" : stress >= 0.45 ? "#ffbe3b" : "#00e5ff";
      ctx.strokeStyle = "rgba(142, 169, 214, 0.2)";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(cx, cy, gR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = gColor;
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      if (stress >= 0.7) {
        ctx.shadowColor = "#ff3b5c";
        ctx.shadowBlur = 10 + Math.sin(t * 10) * 6;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, gR, -Math.PI / 2, -Math.PI / 2 + stress * Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.font = '800 13px "Orbitron", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = gColor;
      ctx.fillText(`${Math.round(this.pressure)}%`, cx, cy + 3);
      ctx.font = '700 6.5px "Orbitron", Consolas, monospace';
      ctx.fillStyle = isAlert ? "#ff6b81" : "rgba(142, 169, 214, 0.85)";
      ctx.fillText(isAlert ? "CRITICAL" : "PRESSURE", cx, cy + 15);

      ctx.restore();
    },

    drawOpticalRailsAndGuides(ctx) {
      const p = OPTICS_POS;

      // Subtle nominal dashed optical axis guides
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.beginPath();
      ctx.moveTo(p.source.x, p.source.y);
      ctx.lineTo(p.m2.x, p.m2.y);
      ctx.lineTo(p.bs2.x, p.portB.y);
      ctx.moveTo(p.bs1.x, p.bs1.y);
      ctx.lineTo(p.m1.x, p.m1.y);
      ctx.lineTo(p.portA.x, p.portA.y);
      ctx.stroke();
      ctx.restore();

      // Solid anodized rails under upper & lower arms
      ctx.strokeStyle = "rgba(30, 48, 72, 0.7)";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.phase.x - 56, p.phase.y + 34);
      ctx.lineTo(p.phase.x + 56, p.phase.y + 34);
      ctx.stroke();

      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.phase.x - 52, p.phase.y + 34);
      ctx.lineTo(p.phase.x + 52, p.phase.y + 34);
      ctx.stroke();

      // Fiber optic signal conduits connecting Port A & Port B to the Scope
      ctx.save();
      ctx.strokeStyle = "rgba(52, 211, 153, 0.28)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.portA.x + 18, p.portA.y);
      ctx.lineTo(p.scope.x, p.portA.y);
      ctx.stroke();

      ctx.strokeStyle = "rgba(244, 114, 182, 0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.portB.x + 18, p.portB.y);
      ctx.lineTo(p.scope.x - 16, p.portB.y);
      ctx.lineTo(p.scope.x - 16, 260);
      ctx.lineTo(p.scope.x, 260);
      ctx.stroke();
      ctx.restore();

      // Arm labels
      ctx.save();
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "rgba(142, 164, 192, 0.55)";
      ctx.fillText("UPPER SAMPLE ARM", 252, 108);
      ctx.fillText("LOWER REFERENCE ARM", 268, 434);
      ctx.restore();
    },

    drawWaveBeam(ctx, x1, y1, x2, y2, opts) {
      const {
        color = "#38bdf8",
        intensity = 1,
        wavelength = 38,
        amp = 5.5,
        phase = 0,
        speed = 5,
        glowWidth = 10,
      } = opts;
      if (intensity <= 0.02) return;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 2) return;
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;

      // Soft outer glow core
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = color;
      ctx.globalAlpha = clamp(intensity * 0.2, 0, 0.35);
      ctx.lineWidth = glowWidth;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Inner bright laser filament
      ctx.globalAlpha = clamp(0.25 + intensity * 0.65, 0, 0.95);
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Animated traveling wave crests
      if (amp > 0.2) {
        ctx.globalAlpha = clamp(intensity * 0.85, 0, 0.92);
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        const steps = Math.max(12, Math.floor(len / 4));
        for (let i = 0; i <= steps; i += 1) {
          const d = (i / steps) * len;
          const envelope = Math.sin(clamp(d / 18, 0, 1) * (Math.PI / 2)) *
            Math.sin(clamp((len - d) / 18, 0, 1) * (Math.PI / 2));
          const wave = Math.sin((d / wavelength) * Math.PI * 2 - this.animTime * speed + phase);
          const off = wave * amp * envelope;
          const px = x1 + ux * d + nx * off;
          const py = y1 + uy * d + ny * off;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    },

    drawLaserBeams(ctx) {
      const p = OPTICS_POS;
      const lvl = this.currentLevel();
      const o = this.optics;

      // 1. Input combined beam: Source -> BS1
      this.drawWaveBeam(ctx, p.source.x + 26, p.source.y, p.bs1.x, p.bs1.y, {
        color: "#7dd3fc",
        intensity: 0.95,
        wavelength: 34,
        amp: 4.5,
        speed: 6.5,
      });

      // 2. Upper Sample Arm: BS1 -> M1
      this.drawWaveBeam(ctx, p.bs1.x, p.bs1.y, p.m1.x, p.m1.y, {
        color: lvl.targetColor,
        intensity: 0.8,
        wavelength: 36,
        amp: 4.2,
        speed: 6.0,
      });

      // 3. Upper Sample Arm: M1 -> (actual reflected direction)
      const stageShift = this.controls.phase * 0.9;
      this.drawWaveBeam(ctx, p.m1.x, p.m1.y, o.beamM1End.x, o.beamM1End.y, {
        color: lvl.targetColor,
        intensity: 0.45 + o.upperIntensity * 0.55,
        wavelength: 36,
        amp: 5.0 * (0.4 + 0.6 * o.upperIntensity),
        phase: stageShift * Math.PI * 2,
        speed: 6.0,
      });
      // Dual impurity shimmer in upper sample arm
      this.drawWaveBeam(ctx, p.cell.x, p.cell.y, o.beamM1End.x, o.beamM1End.y, {
        color: lvl.impurityColor,
        intensity: 0.32 * o.upperIntensity,
        wavelength: 29,
        amp: 3.4,
        phase: -stageShift * Math.PI * 1.4,
        speed: 5.2,
        glowWidth: 4,
      });

      // 4. Lower Reference Arm: BS1 -> Polarizer
      this.drawWaveBeam(ctx, p.bs1.x, p.bs1.y, p.polarizer.x, p.polarizer.y, {
        color: "#38bdf8",
        intensity: 0.85,
        wavelength: 36,
        amp: 4.5,
        speed: 6.0,
      });

      // 5. Lower Reference Arm: Polarizer -> M2 -> reflected end
      const lowInt = 0.25 + o.lowerIntensity * 0.75;
      this.drawWaveBeam(ctx, p.polarizer.x, p.polarizer.y, p.m2.x, p.m2.y, {
        color: "#38bdf8",
        intensity: lowInt,
        wavelength: 36,
        amp: 4.6 * (0.35 + 0.65 * o.lowerIntensity),
        speed: 6.0,
      });
      this.drawWaveBeam(ctx, p.m2.x, p.m2.y, o.beamM2End.x, o.beamM2End.y, {
        color: "#38bdf8",
        intensity: lowInt,
        wavelength: 36,
        amp: 4.6 * (0.35 + 0.65 * o.lowerIntensity),
        speed: 6.0,
      });

      // 6. Output Port A (Target Collector): BS2 -> Detector A
      this.drawWaveBeam(ctx, p.bs2.x, p.bs2.y, p.portA.x - 16, p.portA.y, {
        color: lvl.targetColor,
        intensity: o.targetA,
        wavelength: 32,
        amp: 5.5 * o.targetA,
        speed: 7.0,
        glowWidth: 14,
      });
      if (o.impurityA > 0.08) {
        this.drawWaveBeam(ctx, p.bs2.x, p.bs2.y, p.portA.x - 16, p.portA.y, {
          color: lvl.impurityColor,
          intensity: o.impurityA * 0.85,
          wavelength: 25,
          amp: 4.5 * o.impurityA,
          speed: 5.5,
          glowWidth: 7,
        });
      }

      // 7. Output Port B (Impurity Dump): BS2 -> Detector B
      this.drawWaveBeam(ctx, p.bs2.x, p.bs2.y, p.portB.x, p.portB.y + 16, {
        color: lvl.impurityColor,
        intensity: o.impurityB,
        wavelength: 28,
        amp: 4.5 * o.impurityB,
        speed: 6.2,
        glowWidth: 11,
      });
      if (o.targetB > 0.1) {
        this.drawWaveBeam(ctx, p.bs2.x, p.bs2.y, p.portB.x, p.portB.y + 16, {
          color: lvl.targetColor,
          intensity: o.targetB * 0.7,
          wavelength: 34,
          amp: 3.5 * o.targetB,
          speed: 6.2,
          glowWidth: 5,
        });
      }
    },

    drawSelectionRing(ctx, x, y, radius, key) {
      const isSelected = this.state === "gameplay" && this.selectedControl === key;
      const isHovered = this.state === "gameplay" && this.hoveredControl === key;
      const isDragging = this.state === "gameplay" && this.draggingControl === key;

      if (!isSelected && !isHovered && !isDragging) {
        // Subtle idle interactive indicator ring
        ctx.save();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const pulse = 1 + Math.sin(this.animTime * 5) * 0.04;
      ctx.save();
      ctx.strokeStyle = isDragging ? "#34d399" : "#38bdf8";
      ctx.lineWidth = isSelected || isDragging ? 2 : 1.5;
      ctx.shadowColor = isDragging ? "rgba(52,211,153,0.6)" : "rgba(56,189,248,0.6)";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    },

    drawOpticalComponents(ctx) {
      const p = OPTICS_POS;
      const lvl = this.currentLevel();

      // --- Laser Emitter Source ---
      ctx.save();
      this.drawRoundedRect(ctx, p.source.x - 32, p.source.y - 20, 56, 40, 6);
      ctx.fillStyle = "#16263c";
      ctx.fill();
      ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Cooling fins
      ctx.fillStyle = "rgba(148, 163, 184, 0.3)";
      for (let fy = -12; fy <= 12; fy += 6) {
        ctx.fillRect(p.source.x - 24, p.source.y + fy - 1.5, 22, 2.5);
      }
      // Output lens glow
      ctx.fillStyle = "#7dd3fc";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 12;
      ctx.fillRect(p.source.x + 22, p.source.y - 7, 5, 14);
      ctx.shadowBlur = 0;
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "#9fb6d4";
      ctx.textAlign = "center";
      ctx.fillText("EMITTER", p.source.x - 4, p.source.y + 34);
      ctx.fillStyle = lvl.targetColor;
      ctx.fillText(`${lvl.targetIso}+${lvl.impurityIso}`, p.source.x - 4, p.source.y - 28);
      ctx.restore();

      // --- Beam Splitters BS1 & BS2 ---
      this.drawBeamSplitter(ctx, p.bs1.x, p.bs1.y, "BS1", false);
      this.drawBeamSplitter(ctx, p.bs2.x, p.bs2.y, "BS2", true);

      // --- Isotope Vapor Cell (Upper Arm) ---
      ctx.save();
      this.drawRoundedRect(ctx, p.cell.x - 32, p.cell.y - 16, 64, 32, 6);
      ctx.fillStyle = "rgba(18, 42, 62, 0.75)";
      ctx.fill();
      ctx.strokeStyle = lvl.targetColor;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.globalAlpha = 1;
      // Glowing vapor tint
      ctx.fillStyle = lvl.targetColor;
      ctx.globalAlpha = 0.16 + Math.sin(this.animTime * 3) * 0.04;
      ctx.fillRect(p.cell.x - 28, p.cell.y - 12, 56, 24);
      ctx.globalAlpha = 1;
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "#d9e8fa";
      ctx.textAlign = "center";
      ctx.fillText("SAMPLE CELL", p.cell.x, p.cell.y - 23);
      ctx.fillStyle = lvl.targetColor;
      ctx.fillText(`${lvl.targetIso}/${lvl.impurityIso}`, p.cell.x, p.cell.y + 4);
      ctx.restore();

      // --- Mirror M1 ---
      this.drawMirror(ctx, p.m1.x, p.m1.y, this.controls.m1, "M1", lvl.controls.m1.enabled, -Math.PI / 4);

      // --- Mirror M2 ---
      this.drawMirror(ctx, p.m2.x, p.m2.y, this.controls.m2, "M2", lvl.controls.m2.enabled, -Math.PI / 4);

      // --- Phase Delay Stage (ΔL Micrometer Wedge) ---
      this.drawPhaseStage(ctx, p.phase.x, p.phase.y, lvl.controls.phase.enabled);

      // --- Polarizer / Attenuator (Lower Arm) ---
      this.drawPolarizer(ctx, p.polarizer.x, p.polarizer.y, lvl.controls.pol.enabled);

      // --- Dispersion Compensator (Lower Arm) ---
      this.drawDispersionCell(ctx, p.dispersion.x, p.dispersion.y, lvl.controls.disp.enabled);
    },

    drawBeamSplitter(ctx, x, y, label, isRecombiner) {
      ctx.save();
      ctx.translate(x, y);
      // Bullseye overlap ring on BS2
      if (isRecombiner) {
        const align = this.optics.alignment;
        ctx.strokeStyle = align > 0.88 ? "rgba(52,211,153,0.65)" : "rgba(251,191,36,0.5)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Glass cube
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.strokeStyle = "rgba(186, 230, 253, 0.65)";
      ctx.lineWidth = 1.4;
      ctx.fillRect(-16, -16, 32, 32);
      ctx.strokeRect(-16, -16, 32, 32);
      // Semi-silvered diagonal coating
      ctx.strokeStyle = "rgba(224, 242, 254, 0.9)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-15, -15);
      ctx.lineTo(15, 15);
      ctx.stroke();

      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "#b7cce6";
      ctx.textAlign = "center";
      ctx.fillText(label, 0, isRecombiner ? -32 : 30);
      ctx.restore();
    },

    drawMirror(ctx, x, y, deg, label, enabled, baseAngle) {
      if (enabled) {
        this.drawSelectionRing(ctx, x, y, 31, label.toLowerCase());
      }
      ctx.save();
      ctx.translate(x, y);

      // Rotate mirror plate
      const angle = baseAngle + (deg * Math.PI) / 180;
      ctx.rotate(angle);

      // Backing mount
      ctx.fillStyle = enabled ? "#263f5f" : "#1a2b42";
      ctx.strokeStyle = enabled ? "#38bdf8" : "rgba(148, 163, 184, 0.45)";
      ctx.lineWidth = 1.4;
      ctx.fillRect(-24, -10, 48, 9);
      ctx.strokeRect(-24, -10, 48, 9);

      // Front-surface reflective coating
      ctx.strokeStyle = enabled ? "#e0f2fe" : "#94a3b8";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();
      ctx.restore();

      // Label readout
      ctx.save();
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "center";
      const labelY = label === "M1" ? y - 36 : y + 40;
      ctx.fillStyle = enabled ? "#38bdf8" : "rgba(142, 164, 192, 0.55)";
      ctx.fillText(
        enabled ? `${label} ${deg >= 0 ? "+" : ""}${deg.toFixed(1)}°` : `${label} LOCKED`,
        x,
        labelY
      );
      ctx.restore();
    },

    drawPhaseStage(ctx, x, y, enabled) {
      const lvl = this.currentLevel();
      const stageX = x + this.controls.phase * 36;
      const targetX = x + lvl.phaseTarget * 36;
      const moving = this.splitterMoveDir;
      const err = Math.abs(this.controls.phase - lvl.phaseTarget);
      const zoneHalf = 0.08; // tolerance window
      const inZone = err <= zoneHalf;
      const alignPct = clamp(1 - err / 0.85, 0, 1);

      if (enabled) {
        this.drawSelectionRing(ctx, stageX, y, 32, "phase");
      }

      // Visible Target Alignment Zone on the containment rail
      ctx.save();
      const zw = zoneHalf * 2 * 36 + 16;
      ctx.fillStyle = inZone ? "rgba(34, 243, 196, 0.2)" : "rgba(255, 59, 92, 0.14)";
      ctx.strokeStyle = inZone ? "#22f3c4" : "rgba(255, 190, 59, 0.75)";
      ctx.lineWidth = inZone ? 2 : 1.3;
      ctx.setLineDash(inZone ? [] : [4, 3]);
      this.drawRoundedRect(ctx, targetX - zw / 2, y - 26, zw, 52, 6);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Target zone top marker label
      ctx.font = '700 7px "Orbitron", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = inZone ? "#22f3c4" : "#ffbe3b";
      ctx.fillText(inZone ? "LOCKED" : "TARGET", targetX, y + 48);

      // Playable channel boundary stops (left & right limits)
      ctx.fillStyle = "rgba(168, 85, 247, 0.55)";
      ctx.fillRect(x - 54, y + 26, 4, 16);
      ctx.fillRect(x + 50, y + 26, 4, 16);

      // Alignment progress bar beneath rail
      const barW = 100;
      const barX = x - barW / 2;
      const barY = y + 54;
      ctx.fillStyle = "rgba(15, 28, 46, 0.9)";
      ctx.fillRect(barX, barY, barW, 4);
      ctx.fillStyle = inZone ? "#22f3c4" : alignPct > 0.6 ? "#ffbe3b" : "#ff3b5c";
      ctx.fillRect(barX, barY, barW * alignPct, 4);
      ctx.restore();

      ctx.save();
      // Optical glass wedge / player-controlled wave splitter
      ctx.translate(stageX, y);
      ctx.fillStyle = inZone
        ? "rgba(34, 243, 196, 0.34)"
        : moving !== 0
        ? "rgba(0, 229, 255, 0.36)"
        : "rgba(56, 189, 248, 0.22)";
      ctx.strokeStyle = inZone ? "#22f3c4" : moving !== 0 ? "#00e5ff" : "#ff3b5c";
      ctx.lineWidth = moving !== 0 || inZone ? 2.4 : 1.8;
      if (moving !== 0 || inZone) {
        ctx.shadowColor = inZone ? "#22f3c4" : "#00e5ff";
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(14, -14);
      ctx.lineTo(14, 22);
      ctx.lineTo(-14, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Directional movement feedback chevrons
      if (moving !== 0) {
        ctx.fillStyle = "#00e5ff";
        ctx.font = '700 12px "Orbitron", monospace';
        ctx.textAlign = "center";
        ctx.fillText(moving < 0 ? "◀" : "▶", moving < 0 ? -24 : 24, 5);
      }

      // Micrometer handle peg
      ctx.fillStyle = inZone ? "#22f3c4" : "#00e5ff";
      ctx.fillRect(-3, 22, 6, 12);
      ctx.beginPath();
      ctx.arc(0, 34, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Label above stage
      ctx.save();
      ctx.font = '700 9px "Orbitron", Consolas, monospace';
      ctx.fillStyle = inZone ? "#22f3c4" : enabled ? "#00e5ff" : "#8ea4c0";
      ctx.textAlign = "center";
      ctx.fillText(`ΔL SPLITTER ${this.controls.phase >= 0 ? "+" : ""}${this.controls.phase.toFixed(2)}λ`, x, y - 34);
      ctx.restore();
    },

    drawPolarizer(ctx, x, y, enabled) {
      if (enabled) {
        this.drawSelectionRing(ctx, x, y, 27, "pol");
      }
      ctx.save();
      ctx.translate(x, y);
      const val = this.controls.pol;
      const lvl = this.currentLevel();
      const visRaw =
        (2 * Math.sqrt(Math.max(0, lvl.upperAtten * val))) / Math.max(0.001, lvl.upperAtten + val);

      ctx.fillStyle = enabled ? "rgba(18, 35, 58, 0.92)" : "rgba(14, 25, 42, 0.55)";
      ctx.strokeStyle = enabled ? (visRaw > 0.92 ? "#34d399" : "#fbbf24") : "rgba(148,163,184,0.3)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating polarization slit lines
      const rot = (1 - val) * (Math.PI / 2);
      ctx.rotate(rot);
      ctx.strokeStyle = enabled ? "#e0f2fe" : "rgba(148,163,184,0.4)";
      ctx.lineWidth = 1.3;
      for (let lx = -9; lx <= 9; lx += 6) {
        ctx.beginPath();
        ctx.moveTo(lx, -11);
        ctx.lineTo(lx, 11);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = enabled ? "#38bdf8" : "rgba(142,164,192,0.5)";
      ctx.fillText(enabled ? `POL ${Math.round(val * 100)}%` : "POL PASS", x, y - 28);
      ctx.restore();
    },

    drawDispersionCell(ctx, x, y, enabled) {
      if (!enabled) {
        // Subtle bypassed coil cradle
        ctx.save();
        ctx.strokeStyle = "rgba(148,163,184,0.16)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 18, y - 12, 36, 24);
        ctx.font = '700 8px "Cascadia Mono", Consolas, monospace';
        ctx.fillStyle = "rgba(142,164,192,0.35)";
        ctx.textAlign = "center";
        ctx.fillText("DISP OFF", x, y - 19);
        ctx.restore();
        return;
      }

      this.drawSelectionRing(ctx, x, y, 27, "disp");
      const matched = this.optics.dispMatch >= 0.9;
      ctx.save();
      ctx.translate(x, y);
      this.drawRoundedRect(ctx, -20, -15, 40, 30, 5);
      ctx.fillStyle = "rgba(24, 34, 62, 0.9)";
      ctx.fill();
      ctx.strokeStyle = matched ? "#34d399" : "#a78bfa";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Magnetic coil windings
      ctx.strokeStyle = matched ? "rgba(52,211,153,0.85)" : "rgba(167,139,250,0.85)";
      ctx.lineWidth = 2;
      for (let cx = -11; cx <= 11; cx += 7.3) {
        ctx.beginPath();
        ctx.moveTo(cx, -14);
        ctx.lineTo(cx, 14);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = matched ? "#34d399" : "#a78bfa";
      ctx.fillText(`DISP ${this.controls.disp >= 0 ? "+" : ""}${this.controls.disp.toFixed(2)}T`, x, y - 28);
      ctx.restore();
    },

    drawDetectors(ctx) {
      const p = OPTICS_POS;
      const lvl = this.currentLevel();
      const o = this.optics;

      // Port A — Target Collector
      ctx.save();
      this.drawRoundedRect(ctx, p.portA.x - 16, p.portA.y - 22, 34, 44, 7);
      ctx.fillStyle = "#102134";
      ctx.fill();
      ctx.strokeStyle = o.inResonance ? lvl.targetColor : "rgba(148,163,184,0.45)";
      ctx.lineWidth = o.inResonance ? 2.4 : 1.5;
      if (o.inResonance) {
        ctx.shadowColor = lvl.targetColor;
        ctx.shadowBlur = 16;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Live phosphor window inside Port A
      ctx.fillStyle = lvl.targetColor;
      ctx.globalAlpha = 0.15 + o.targetA * 0.78;
      ctx.fillRect(p.portA.x - 12, p.portA.y - 16, 10, 32);
      ctx.globalAlpha = 1;

      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = lvl.targetColor;
      ctx.fillText("PORT A", p.portA.x + 1, p.portA.y - 30);
      ctx.fillStyle = "#d9e8fa";
      ctx.fillText(`${lvl.targetIso} OUT`, p.portA.x + 1, p.portA.y + 36);
      ctx.restore();

      // Port B — Impurity / Reference Dump
      ctx.save();
      this.drawRoundedRect(ctx, p.portB.x - 24, p.portB.y - 14, 48, 30, 7);
      ctx.fillStyle = "#18182a";
      ctx.fill();
      ctx.strokeStyle = o.impurityB > 0.7 ? lvl.impurityColor : "rgba(148,163,184,0.4)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = lvl.impurityColor;
      ctx.globalAlpha = 0.12 + o.impurityB * 0.7;
      ctx.fillRect(p.portB.x - 16, p.portB.y + 8, 32, 5);
      ctx.globalAlpha = 1;

      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = lvl.impurityColor;
      ctx.fillText(`PORT B · ${lvl.impurityIso} DUMP`, p.portB.x, p.portB.y - 20);
      ctx.restore();
    },

    drawMetrologyScope(ctx) {
      const s = OPTICS_POS.scope;
      const lvl = this.currentLevel();
      const o = this.optics;

      // Outer rack panel
      ctx.save();
      this.drawRoundedRect(ctx, s.x, s.y, s.w, s.h, 12);
      ctx.fillStyle = "#08121f";
      ctx.fill();
      ctx.strokeStyle = o.inResonance ? "rgba(52, 211, 153, 0.65)" : "rgba(56, 189, 248, 0.32)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Header bar
      ctx.font = '700 10px "Orbitron", Consolas, monospace';
      ctx.fillStyle = "#00e5ff";
      ctx.fillText("G0692 REACTOR SCOPE", s.x + 14, s.y + 22);
      ctx.textAlign = "right";
      ctx.fillStyle = o.inResonance ? "#22f3c4" : "#a855f7";
      ctx.fillText(`V ${(o.visibility * 100).toFixed(0)}%`, s.x + s.w - 14, s.y + 22);
      ctx.textAlign = "left";

      // 1. Live 2D Interference Fringe Window
      const fx = s.x + 14;
      const fy = s.y + 34;
      const fw = s.w - 28;
      const fh = 104;
      this.drawRoundedRect(ctx, fx, fy, fw, fh, 8);
      ctx.fillStyle = "#03070d";
      ctx.fill();
      ctx.save();
      ctx.clip();

      const tilt = (this.controls.m1 - this.controls.m2) * 0.28;
      const bands = 22;
      const stripeW = fw / bands;
      for (let i = 0; i < bands; i += 1) {
        const u = (i / (bands - 1) - 0.5) * Math.PI * (2.6 + Math.abs(tilt) * 4.5);
        const tInt = clamp(0.5 * (1 + o.visibility * Math.cos(u + o.phaseTarget)), 0, 1);
        const iInt = clamp(0.5 * (1 + o.visibility * Math.cos(u + o.phaseImpurity)), 0, 1);

        ctx.fillStyle = lvl.targetColor;
        ctx.globalAlpha = tInt * (0.28 + 0.68 * o.alignment);
        ctx.fillRect(fx + i * stripeW, fy, stripeW + 0.8, fh);

        ctx.fillStyle = lvl.impurityColor;
        ctx.globalAlpha = iInt * 0.28 * o.alignment;
        ctx.fillRect(fx + i * stripeW, fy + fh * 0.56, stripeW + 0.8, fh * 0.44);
      }
      ctx.globalAlpha = 1;

      // Center reticle crosshair
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx + fw / 2, fy + 6);
      ctx.lineTo(fx + fw / 2, fy + fh - 6);
      ctx.stroke();

      // Oscilloscope live phase waveforms inside bottom half of scope
      ctx.lineWidth = 1.6;
      // Reference wave (cyan dashed-look)
      ctx.strokeStyle = "rgba(125, 211, 252, 0.7)";
      ctx.beginPath();
      for (let ix = 0; ix <= fw; ix += 4) {
        const wy = fy + fh * 0.5 + Math.sin((ix / fw) * Math.PI * 4 - this.animTime * 4) * 18;
        if (ix === 0) ctx.moveTo(fx + ix, wy);
        else ctx.lineTo(fx + ix, wy);
      }
      ctx.stroke();

      // Sample target wave (emerald)
      ctx.strokeStyle = lvl.targetColor;
      ctx.beginPath();
      for (let ix = 0; ix <= fw; ix += 4) {
        const wy =
          fy + fh * 0.5 + Math.sin((ix / fw) * Math.PI * 4 - this.animTime * 4 + o.phaseTarget) * 18;
        if (ix === 0) ctx.moveTo(fx + ix, wy);
        else ctx.lineTo(fx + ix, wy);
      }
      ctx.stroke();
      ctx.restore();

      // Frame border
      this.drawRoundedRect(ctx, fx, fy, fw, fh, 8);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // 2. Port A Isotope Separation Meters
      const my = fy + fh + 22;
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "#8ea4c0";
      ctx.fillText("PORT A SIGNAL SEPARATION", fx, my);

      this.drawScopeBar(ctx, fx, my + 10, fw, 12, o.targetA, lvl.targetColor, `${lvl.targetIso} TARGET`);
      this.drawScopeBar(
        ctx,
        fx,
        my + 38,
        fw,
        12,
        o.impurityA,
        lvl.impurityColor,
        `${lvl.impurityIso} LEAK`
      );

      // 3. Key numeric metrics row
      const kpy = my + 74;
      const boxW = (fw - 8) / 2;
      this.drawMiniReadout(
        ctx,
        fx,
        kpy,
        boxW,
        42,
        "PURITY",
        `${(o.purity * 100).toFixed(1)}%`,
        o.purity >= lvl.purityMin ? "#34d399" : "#fbbf24"
      );
      this.drawMiniReadout(
        ctx,
        fx + boxW + 8,
        kpy,
        boxW,
        42,
        "ALIGN",
        `${(o.alignment * 100).toFixed(0)}%`,
        o.alignment >= lvl.alignMin ? "#38bdf8" : "#fbbf24"
      );

      // 4. Circular Lock Stability Gauge
      const cx = s.x + s.w / 2;
      const cy = s.y + s.h - 76;
      const r = 42;

      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      if (o.lockProgress > 0.005) {
        ctx.strokeStyle = o.lockProgress > 0.8 ? "#34d399" : "#38bdf8";
        ctx.lineCap = "round";
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + o.lockProgress * Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      ctx.textAlign = "center";
      ctx.font = '800 18px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = o.isLocking ? "#34d399" : "#e6eef8";
      ctx.fillText(`${Math.round(o.lockProgress * 100)}%`, cx, cy + 5);
      ctx.font = '700 8px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "#8ea4c0";
      ctx.fillText("LOCK STABILITY", cx, cy + 19);

      // Status pill with red warning highlight on leak / misalignment
      const toneColors = {
        emerald: "#22f3c4",
        cyan: "#00e5ff",
        amber: "#ffbe3b",
        magenta: "#ff3b5c",
      };
      const stColor = toneColors[o.statusTone] || "#38bdf8";
      ctx.font = '700 10px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = stColor;
      ctx.fillText(o.statusText, cx, s.y + s.h - 14);
      ctx.restore();
    },

    drawScopeBar(ctx, x, y, w, h, ratio, color, label) {
      const clamped = clamp(ratio, 0, 1);
      ctx.font = '700 9px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "#b7cce6";
      ctx.fillText(label, x, y + 7);
      ctx.textAlign = "right";
      ctx.fillStyle = color;
      ctx.fillText(`${Math.round(clamped * 100)}%`, x + w, y + 7);
      ctx.textAlign = "left";

      this.drawRoundedRect(ctx, x, y + 11, w, h, 4);
      ctx.fillStyle = "rgba(15, 28, 46, 0.9)";
      ctx.fill();

      if (clamped > 0.01) {
        this.drawRoundedRect(ctx, x, y + 11, Math.max(6, w * clamped), h, 4);
        ctx.fillStyle = color;
        ctx.fill();
      }
    },

    drawMiniReadout(ctx, x, y, w, h, label, value, color) {
      this.drawRoundedRect(ctx, x, y, w, h, 7);
      ctx.fillStyle = "rgba(14, 26, 44, 0.86)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = '700 8px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "#8ea4c0";
      ctx.textAlign = "center";
      ctx.fillText(label, x + w / 2, y + 14);

      ctx.font = '700 14px "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = color;
      ctx.fillText(value, x + w / 2, y + 32);
      ctx.textAlign = "left";
    },

    drawParticles(ctx) {
      // Moving decaying particle trail hazards with glowing comet tails
      for (let i = 0; i < this.particleTrails.length; i += 1) {
        const pt = this.particleTrails[i];
        const a = clamp(pt.life, 0, 1);
        ctx.save();
        ctx.globalAlpha = a * 0.55;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(pt.x - 16, pt.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();

        ctx.globalAlpha = a * 0.92;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        const a = clamp(p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },

    drawInterferenceRipples(ctx) {
      for (let i = 0; i < this.ripples.length; i += 1) {
        const rp = this.ripples[i];
        ctx.save();
        ctx.globalAlpha = clamp(rp.alpha, 0, 0.85);
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    },

    drawBenchFooterHint(ctx) {
      const lvl = this.currentLevel();
      ctx.save();
      ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = "rgba(159, 182, 212, 0.85)";
      ctx.textAlign = "left";
      ctx.fillText(`OBJECTIVE · ${lvl.hint}`, 44, 502);

      const stabLabel =
        this.stabilizeCooldown > 0
          ? `STABILIZE [SPACE] ${this.stabilizeCooldown.toFixed(1)}s`
          : "STABILIZE [SPACE] READY (-18%)";
      ctx.font = '700 10px "Orbitron", Consolas, monospace';
      ctx.fillStyle = this.stabilizeCooldown > 0 ? "#8ea9d6" : "#00e5ff";
      ctx.textAlign = "center";
      ctx.fillText(stabLabel, 470, 502);

      ctx.fillStyle = this.optics.interference > 0.55 ? "#ff3b5c" : this.optics.interference > 0.25 ? "#ffbe3b" : "#22f3c4";
      ctx.textAlign = "right";
      ctx.fillText(
        `INTERF ${Math.round(this.optics.interference * 100)}%  ·  Δφ ${((this.optics.phaseTarget * 180) / Math.PI).toFixed(0)}°`,
        BENCH_W - 44,
        502
      );
      ctx.restore();
    },
  };

  // Expose Game object cleanly for debugging / inspection and initialize on DOM ready
  window.G0682Game = Game;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => Game.init());
  } else {
    Game.init();
  }
})();

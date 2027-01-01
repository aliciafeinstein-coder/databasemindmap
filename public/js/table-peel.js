/* ==========================================================================
   Photo Paper Directional Peel & Lift Engine for Mindspace Tables
   - User-tuned Photo Paper preset (detachDistance: 41, maxPeelDepth: 38,
     peelStiffness: 0.65, angleGrabBias: 60, liftShadow: 14, springTension: 340)
   - Mathematically symmetric midpoint + hysteresis FLIP reordering (zero
     ping-pong oscillation across variable column widths / row heights)
   - Live in-place spring displacement without mid-drag DOM rebuilds
   - Whole-cell Photo Paper pickup & reversible swap with single-undo commit
   ========================================================================== */
(() => {
  'use strict';

  const PARAMS = {
    variation: 'photo',
    detachDistance: 41,
    maxPeelDepth: 38,
    peelStiffness: 0.65,
    angleGrabBias: 60,
    liftShadow: 14,
    springTension: 340
  };

  // Exact 170gsm Glossy Photo Paper curl & whole-cell profiles
  const MAT_PHOTO = {
    radius: 155,
    maxAngleDeg: 46,
    peelLenBase: 55,
    peelLenMult: 6.8,
    maxPeelFrac: 0.62,
    specStrength: 0.16,
    backColorLight: [0.93, 0.93, 0.915],
    backColorDark: [0.165, 0.172, 0.19],
    stiffnessSens: 0.38,
    baseZ: 0.75
  };

  const CELL_PHOTO = {
    hoverZ: 9.2,
    domeAmp: 1.4,
    camberAmp: 1.45,
    velFlex: 1.8,
    tiltGain: 4.8,
    bevelAll: 0.14,
    specStrength: 0.28,
    kMult: 1.08,
    zeta: 0.80
  };

  const GRAB_EXTERIOR = 30;
  const GRAB_INTERIOR = 15;
  const CANVAS_PAD = 76;
  const CAM_Z = 1350;

  /* ------------------------------------------------------------------------
     1. DAMPED HARMONIC SPRING ENGINE
     ------------------------------------------------------------------------ */
  function criticalDamping(k, zeta = 0.85) {
    return 2 * Math.sqrt(Math.max(1, k)) * zeta;
  }

  class Spring {
    constructor(initial = 0, stiffness = 340, damping = 30) {
      this.x = initial;
      this.v = 0;
      this.target = initial;
      this.stiffness = stiffness;
      this.damping = damping;
    }

    setConfig(stiffness, damping) {
      this.stiffness = stiffness;
      this.damping = damping;
    }

    impulse(dv) {
      this.v += dv;
    }

    snap(val) {
      this.x = val;
      this.target = val;
      this.v = 0;
    }

    step(dt) {
      const subSteps = 2;
      const h = dt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        const force = (this.target - this.x) * this.stiffness - this.v * this.damping;
        this.v += force * h;
        this.x += this.v * h;
      }
      return this.x;
    }

    isSettled(posEps = 0.05, velEps = 0.1) {
      return Math.abs(this.target - this.x) <= posEps && Math.abs(this.v) <= velEps;
    }
  }

  /* ------------------------------------------------------------------------
     2. CRAFT-PAPER SPATIAL ASMR FOLEY ENGINE
     ------------------------------------------------------------------------ */
  const Foley = (() => {
    let ctx = null;
    let masterBus = null;
    let paperGrainBuf = null;
    let microCrackleBuf = null;
    let craftTapBuf = null;

    // Continuous dual-layer peeling bed + spatial panner
    let peelBedSource = null;
    let peelBedFilter = null;
    let peelBedGain = null;
    let peelCrackleSource = null;
    let peelCrackleFilter = null;
    let peelCrackleGain = null;
    let peelPanner = null;
    let peelCrackClock = 0;

    // Subtle organic debounces so rapid cursor passes never machine-gun
    let lastHoverAt = 0;
    let lastLineAt = 0;
    let lastStepAt = 0;
    let lastFlipAt = 0;

    function computePan(clientX) {
      if (!Number.isFinite(clientX) || typeof window === 'undefined') return 0;
      const vw = Math.max(360, window.innerWidth || 1200);
      const norm = (clientX / vw) - 0.5;
      return Math.max(-0.78, Math.min(0.78, norm * 1.45));
    }

    function createSpatialOut(audio, clientX) {
      const dest = masterBus || audio.destination;
      if (typeof audio.createStereoPanner === 'function') {
        const panner = audio.createStereoPanner();
        panner.pan.value = computePan(clientX);
        panner.connect(dest);
        return panner;
      }
      return dest;
    }

    function unlockOnGesture() {
      const wake = () => {
        ensureContext();
        window.removeEventListener('pointerdown', wake, true);
        window.removeEventListener('keydown', wake, true);
      };
      if (typeof window !== 'undefined') {
        window.addEventListener('pointerdown', wake, { capture: true, passive: true });
        window.addEventListener('keydown', wake, { capture: true, passive: true });
      }
    }
    unlockOnGesture();

    function ensureContext() {
      if (typeof window === 'undefined') return null;
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          ctx = new AudioCtx();
          const sr = ctx.sampleRate;

          // Warm whisper-level master bus with soft compressor/limiter for close-mic ASMR polish
          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -22;
          comp.knee.value = 18;
          comp.ratio.value = 3.2;
          comp.attack.value = 0.004;
          comp.release.value = 0.14;
          const outGain = ctx.createGain();
          outGain.gain.value = 0.92;
          comp.connect(outGain);
          outGain.connect(ctx.destination);
          masterBus = comp;

          // 1) Cotton-rag craft paper grain buffer (warm body + crisp cellulose shimmer)
          const grainLen = Math.floor(sr * 1.45);
          paperGrainBuf = ctx.createBuffer(1, grainLen, sr);
          const gData = paperGrainBuf.getChannelData(0);
          let b0 = 0, b1 = 0, b2 = 0, prevW = 0;
          for (let i = 0; i < grainLen; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.996 * b0 + w * 0.030;
            b1 = 0.982 * b1 + w * 0.036;
            b2 = 0.942 * b2 + w * 0.052;
            const crisp = w - prevW * 0.62;
            prevW = w;
            // Subtle slow fiber wave (~11Hz) so continuous peel feels textured, never flat pink hiss
            const fiberMod = 0.84 + 0.16 * Math.sin((i / sr) * Math.PI * 22);
            gData[i] = ((b0 + b1 + b2) * 0.36 + crisp * 0.19) * fiberMod;
          }

          // 2) Sparse dry-adhesive micro-fiber crackle buffer
          const crackLen = Math.floor(sr * 1.25);
          microCrackleBuf = ctx.createBuffer(1, crackLen, sr);
          const cData = microCrackleBuf.getChannelData(0);
          let snapEnv = 0;
          let snapPol = 1;
          for (let i = 0; i < crackLen; i++) {
            if (Math.random() < 0.0028) {
              snapEnv = 0.25 + Math.random() * 0.72;
              snapPol = Math.random() < 0.5 ? 1 : -1;
            }
            const t = (Math.random() * 2 - 1) * 0.035;
            cData[i] = t + snapPol * snapEnv * (0.65 + Math.random() * 0.35);
            snapEnv *= 0.91;
          }

          // 3) Damped matte cardstock / felt desk tap impulse (organic, non-synthesized)
          const tapLen = Math.floor(sr * 0.16);
          craftTapBuf = ctx.createBuffer(1, tapLen, sr);
          const tData = craftTapBuf.getChannelData(0);
          let lp = 0;
          for (let i = 0; i < tapLen; i++) {
            const env = Math.exp(-i / (sr * 0.017));
            const w = Math.random() * 2 - 1;
            lp = lp * 0.72 + w * 0.28;
            tData[i] = (lp * 0.78 + w * 0.22) * env;
          }
        } catch (_) {
          ctx = null;
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function spawnMicroFiberTick(audio, clientX, freqBase = 3600, gainPeak = 0.022) {
      if (!paperGrainBuf) return;
      const now = audio.currentTime;
      const src = audio.createBufferSource();
      src.buffer = paperGrainBuf;
      src.playbackRate.value = 0.92 + Math.random() * 0.22;

      const filt = audio.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(freqBase + (Math.random() - 0.5) * 700, now);
      filt.Q.value = 2.8;

      const g = audio.createGain();
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(gainPeak, now + 0.0025);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.016);

      const out = createSpatialOut(audio, clientX);
      src.connect(filt);
      filt.connect(g);
      g.connect(out);
      const offset = Math.random() * Math.max(0.05, paperGrainBuf.duration - 0.05);
      src.start(now, offset, 0.022);
    }

    function hoverTouch(clientX, intensity = 0.65) {
      const tNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (tNow - lastHoverAt < 58) return;
      lastHoverAt = tNow;

      const audio = ensureContext();
      if (!audio || audio.state !== 'running' || !paperGrainBuf) return;
      const now = audio.currentTime;
      const src = audio.createBufferSource();
      src.buffer = paperGrainBuf;
      src.playbackRate.value = 0.94 + Math.random() * 0.14;

      const hp = audio.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2450 + Math.random() * 550, now);
      hp.Q.value = 1.15;

      const peak = 0.013 * Math.max(0.35, Math.min(1.15, intensity));
      const g = audio.createGain();
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.007);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.032);

      const out = createSpatialOut(audio, clientX);
      src.connect(hp);
      hp.connect(g);
      g.connect(out);
      const offset = Math.random() * Math.max(0.08, paperGrainBuf.duration - 0.08);
      src.start(now, offset, 0.038);
    }

    function lineTick(clientX) {
      const tNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (tNow - lastLineAt < 64) return;
      lastLineAt = tNow;

      const audio = ensureContext();
      if (!audio || audio.state !== 'running' || !craftTapBuf) return;
      const now = audio.currentTime;

      // Precision craft-ruler / pencil settle *snick*
      const src = audio.createBufferSource();
      src.buffer = craftTapBuf;
      src.playbackRate.value = 1.35 + Math.random() * 0.25;

      const bp = audio.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2150 + Math.random() * 320, now);
      bp.Q.value = 2.4;

      const g = audio.createGain();
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(0.022, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.018);

      const out = createSpatialOut(audio, clientX);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      src.start(now, 0, 0.024);
    }

    function resizeStep(clientX, shift = 0) {
      const tNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (tNow - lastStepAt < 38) return;
      lastStepAt = tNow;

      const audio = ensureContext();
      if (!audio || audio.state !== 'running' || !craftTapBuf) return;
      const now = audio.currentTime;
      const src = audio.createBufferSource();
      src.buffer = craftTapBuf;
      src.playbackRate.value = 1.55 + Math.max(-0.2, Math.min(0.3, shift * 0.04)) + Math.random() * 0.14;

      const bp = audio.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2650 + (shift % 4) * 140, now);
      bp.Q.value = 3.1;

      const g = audio.createGain();
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(0.014, now + 0.0018);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.014);

      const out = createSpatialOut(audio, clientX);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      src.start(now, 0, 0.018);
    }

    function setPeelFriction(pxPerSec, clientX) {
      if (pxPerSec < 5) {
        if (peelBedGain && peelCrackleGain && ctx) {
          try {
            peelBedGain.gain.setTargetAtTime(0, ctx.currentTime, 0.032);
            peelCrackleGain.gain.setTargetAtTime(0, ctx.currentTime, 0.028);
          } catch (_) {}
        }
        return;
      }
      const audio = ensureContext();
      if (!audio || !paperGrainBuf || !microCrackleBuf) return;
      if (!peelBedSource) {
        const dest = masterBus || audio.destination;
        peelPanner = typeof audio.createStereoPanner === 'function' ? audio.createStereoPanner() : null;
        if (peelPanner) peelPanner.connect(dest);
        const targetBus = peelPanner || dest;

        // Warm matte paper flex bed
        peelBedSource = audio.createBufferSource();
        peelBedSource.buffer = paperGrainBuf;
        peelBedSource.loop = true;
        peelBedFilter = audio.createBiquadFilter();
        peelBedFilter.type = 'bandpass';
        peelBedFilter.Q.value = 1.65;
        peelBedGain = audio.createGain();
        peelBedGain.gain.value = 0;
        peelBedSource.connect(peelBedFilter);
        peelBedFilter.connect(peelBedGain);
        peelBedGain.connect(targetBus);
        peelBedSource.start();

        // Crisp adhesive fiber release crackle layer
        peelCrackleSource = audio.createBufferSource();
        peelCrackleSource.buffer = microCrackleBuf;
        peelCrackleSource.loop = true;
        peelCrackleFilter = audio.createBiquadFilter();
        peelCrackleFilter.type = 'bandpass';
        peelCrackleFilter.Q.value = 1.9;
        peelCrackleGain = audio.createGain();
        peelCrackleGain.gain.value = 0;
        peelCrackleSource.connect(peelCrackleFilter);
        peelCrackleFilter.connect(peelCrackleGain);
        peelCrackleGain.connect(targetBus);
        peelCrackleSource.start();
      }

      const now = audio.currentTime;
      const norm = Math.min(1, pxPerSec / 240);
      const slowDetail = Math.pow(norm, 0.72);
      if (peelPanner && Number.isFinite(clientX)) {
        peelPanner.pan.setTargetAtTime(computePan(clientX), now, 0.025);
      }
      peelBedFilter.frequency.setTargetAtTime(980 + slowDetail * 1650, now, 0.028);
      peelBedGain.gain.setTargetAtTime(slowDetail * 0.032, now, 0.026);
      peelCrackleFilter.frequency.setTargetAtTime(2950 + slowDetail * 2100, now, 0.024);
      peelCrackleGain.gain.setTargetAtTime(slowDetail * 0.028, now, 0.024);

      // Stochastic micro-adhesive ticks while peeling slowly by hand
      const tNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const crackPeriod = 140 - slowDetail * 85;
      if (tNow - peelCrackClock > crackPeriod && Math.random() < 0.65) {
        peelCrackClock = tNow;
        spawnMicroFiberTick(audio, clientX, 3400 + slowDetail * 1400, 0.011 + slowDetail * 0.014);
      }
    }

    function unstickPop(clientX) {
      const audio = ensureContext();
      if (!audio || !paperGrainBuf || !craftTapBuf) return;
      const now = audio.currentTime;
      const out = createSpatialOut(audio, clientX);

      // Layer 1: Dry cardstock release *zzip* sweep
      const src = audio.createBufferSource();
      src.buffer = paperGrainBuf;
      const filt = audio.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(2300, now);
      filt.frequency.exponentialRampToValueAtTime(640, now + 0.058);
      filt.Q.value = 1.5;
      const g = audio.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.056, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 0.068);
      src.connect(filt);
      filt.connect(g);
      g.connect(out);
      src.start(now, Math.random() * 0.4, 0.075);

      // Layer 2: Hollow organic dry-paper unstick pop (resonant filtered burst, no synth osc)
      const popSrc = audio.createBufferSource();
      popSrc.buffer = craftTapBuf;
      const popFilt = audio.createBiquadFilter();
      popFilt.type = 'bandpass';
      popFilt.frequency.setValueAtTime(420, now + 0.004);
      popFilt.frequency.exponentialRampToValueAtTime(260, now + 0.044);
      popFilt.Q.value = 4.2;
      const pg = audio.createGain();
      pg.gain.setValueAtTime(0.0008, now + 0.004);
      pg.gain.linearRampToValueAtTime(0.042, now + 0.011);
      pg.gain.exponentialRampToValueAtTime(0.0005, now + 0.048);
      popSrc.connect(popFilt);
      popFilt.connect(pg);
      pg.connect(out);
      popSrc.start(now + 0.004, 0, 0.055);
    }

    function flipBrush(clientX, slotSeed = 0) {
      const tNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (tNow - lastFlipAt < 34) return;
      lastFlipAt = tNow;

      const audio = ensureContext();
      if (!audio || !paperGrainBuf) return;
      const now = audio.currentTime;
      const out = createSpatialOut(audio, clientX);

      // Smooth cardstock-on-cardstock glide whose grain shifts gently with slot position
      const src = audio.createBufferSource();
      src.buffer = paperGrainBuf;
      src.playbackRate.value = 0.92 + ((Math.abs(slotSeed) % 5) * 0.04);

      const filt = audio.createBiquadFilter();
      filt.type = 'bandpass';
      const baseHz = 760 + ((Math.abs(slotSeed) % 5) * 95);
      filt.frequency.setValueAtTime(baseHz, now);
      filt.frequency.exponentialRampToValueAtTime(baseHz * 1.45, now + 0.046);
      filt.Q.value = 1.25;

      const g = audio.createGain();
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.028, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.054);

      src.connect(filt);
      filt.connect(g);
      g.connect(out);
      src.start(now, Math.random() * 0.5, 0.06);
    }

    function pressSettle(clientX) {
      const audio = ensureContext();
      if (!audio || !craftTapBuf || !paperGrainBuf) return;
      const now = audio.currentTime;
      const out = createSpatialOut(audio, clientX);

      // Part 1: Warm matte desk / fingertip cardstock cushion thud (organic filtered impulse)
      const thud = audio.createBufferSource();
      thud.buffer = craftTapBuf;
      thud.playbackRate.value = 0.88 + Math.random() * 0.12;
      const lp = audio.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, now);
      lp.Q.value = 0.8;
      const tg = audio.createGain();
      tg.gain.setValueAtTime(0.001, now);
      tg.gain.linearRampToValueAtTime(0.068, now + 0.005);
      tg.gain.exponentialRampToValueAtTime(0.0006, now + 0.068);
      thud.connect(lp);
      lp.connect(tg);
      tg.connect(out);
      thud.start(now, 0, 0.075);

      // Part 2: Subtle dry paper-edge *shhk* flush seal ~18ms after touchdown
      const seal = audio.createBufferSource();
      seal.buffer = paperGrainBuf;
      const sFilt = audio.createBiquadFilter();
      sFilt.type = 'bandpass';
      sFilt.frequency.setValueAtTime(2550, now + 0.016);
      sFilt.frequency.exponentialRampToValueAtTime(1650, now + 0.052);
      sFilt.Q.value = 1.6;
      const sg = audio.createGain();
      sg.gain.setValueAtTime(0.0005, now + 0.016);
      sg.gain.linearRampToValueAtTime(0.017, now + 0.024);
      sg.gain.exponentialRampToValueAtTime(0.0005, now + 0.054);
      seal.connect(sFilt);
      sFilt.connect(sg);
      sg.connect(out);
      seal.start(now + 0.016, Math.random() * 0.4, 0.045);
    }

    function selectTick(clientX) {
      const audio = ensureContext();
      if (!audio || !craftTapBuf) return;
      const now = audio.currentTime;
      const out = createSpatialOut(audio, clientX);

      const src = audio.createBufferSource();
      src.buffer = craftTapBuf;
      src.playbackRate.value = 1.2 + Math.random() * 0.16;
      const bp = audio.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1250, now);
      bp.Q.value = 1.8;
      const g = audio.createGain();
      g.gain.setValueAtTime(0.0006, now);
      g.gain.linearRampToValueAtTime(0.024, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.024);
      src.connect(bp);
      bp.connect(g);
      g.connect(out);
      src.start(now, 0, 0.03);
    }

    return {
      hoverTouch,
      lineTick,
      resizeStep,
      setPeelFriction,
      unstickPop,
      flipBrush,
      pressSettle,
      selectTick
    };
  })();

  /* ------------------------------------------------------------------------
     3. MATHEMATICALLY GLITCH-FREE FLIP PERMUTATION & HYSTERESIS ENGINE
     ------------------------------------------------------------------------ */
  function buildPermutation(minIdx, maxIdx, origIdx, targetIdx) {
    const arr = [];
    for (let i = minIdx; i <= maxIdx; i++) {
      if (i !== origIdx) arr.push(i);
    }
    const insertPos = Math.max(0, Math.min(arr.length, targetIdx - minIdx));
    arr.splice(insertPos, 0, origIdx);
    return arr;
  }

  function computeFlipProjectedLayout(origSlots, minIdx, maxIdx, origIdx, targetIdx) {
    const perm = buildPermutation(minIdx, maxIdx, origIdx, targetIdx);
    const projected = {};
    let cursor = origSlots[minIdx].start;
    for (let p = 0; p < perm.length; p++) {
      const idx = perm[p];
      const sz = origSlots[idx].size;
      projected[idx] = { start: cursor, size: sz };
      cursor += sz;
    }
    return { perm, projected };
  }

  /**
   * Symmetric midpoint crossing with hysteresis deadband.
   * For any pair (dragged of size S_drag, neighbor of size S_nb), the
   * forward threshold M_mid + hyst and backward threshold M_mid - hyst share
   * the exact same invariant M_mid = P_pair + 0.5 * S_drag + 0.5 * S_nb,
   * making oscillation / ping-pong mathematically impossible regardless of
   * width or height disparities.
   */
  function computeFlipTarget(origSlots, minIdx, maxIdx, origIdx, currentTargetIdx, stripMid) {
    const perm = buildPermutation(minIdx, maxIdx, origIdx, currentTargetIdx);
    let curPos = Math.max(0, Math.min(perm.length - 1, currentTargetIdx - minIdx));
    const dragSize = origSlots[origIdx].size;
    const baseStart = origSlots[minIdx].start;

    const prefixStart = (pos) => {
      let acc = baseStart;
      for (let i = 0; i < pos; i++) acc += origSlots[perm[i]].size;
      return acc;
    };

    // Step forward while strip midpoint clearly crosses next symmetric boundary
    while (curPos < perm.length - 1) {
      const P = prefixStart(curPos);
      const nextIdx = perm[curPos + 1];
      const nextSize = origSlots[nextIdx].size;
      const mMid = P + 0.5 * dragSize + 0.5 * nextSize;
      const hyst = Math.min(8, Math.max(2, nextSize * 0.12));
      if (stripMid > mMid + hyst) {
        const tmp = perm[curPos];
        perm[curPos] = perm[curPos + 1];
        perm[curPos + 1] = tmp;
        curPos++;
      } else {
        break;
      }
    }

    // Step backward while strip midpoint clearly crosses previous symmetric boundary
    while (curPos > 0) {
      const Pprev = prefixStart(curPos - 1);
      const prevIdx = perm[curPos - 1];
      const prevSize = origSlots[prevIdx].size;
      const mMid = Pprev + 0.5 * prevSize + 0.5 * dragSize;
      const hyst = Math.min(8, Math.max(2, prevSize * 0.12));
      if (stripMid < mMid - hyst) {
        const tmp = perm[curPos];
        perm[curPos] = perm[curPos - 1];
        perm[curPos - 1] = tmp;
        curPos--;
      } else {
        break;
      }
    }

    return minIdx + curPos;
  }

  /* ------------------------------------------------------------------------
     4. TABLE DOM HELPERS & DARK-SURFACE DETECTION
     ------------------------------------------------------------------------ */
  function isTableDark(wrap) {
    if (!wrap) return false;
    const hostNode = wrap.closest('.node');
    if (hostNode && hostNode.classList.contains('is-dark-fill')) return true;
    if (document.body.classList.contains('is-dark-canvas') && hostNode && hostNode.classList.contains('is-standalone-table')) {
      return true;
    }
    return false;
  }

  function getTableMatrixLocal(wrap) {
    const table = wrap ? wrap.querySelector('table.card-mini-table') : null;
    if (!table) return [];
    return Array.from(table.rows).map((tr) => Array.from(tr.cells));
  }

  function hasHeaderRow(matrix) {
    return Boolean(matrix.length > 0 && matrix[0][0] && matrix[0][0].tagName === 'TH');
  }

  function resolveOpaqueBg(el, fallback) {
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const bg = getComputedStyle(cur).backgroundColor;
      if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') {
        const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (m) {
          const a = m[4] === undefined ? 1 : parseFloat(m[4]);
          if (a >= 0.88) return `rgb(${m[1]}, ${m[2]}, ${m[3]})`;
        }
      }
      cur = cur.parentElement;
    }
    return fallback;
  }

  function extractCellText(cell) {
    if (!cell) return '';
    const textEl = cell.querySelector('[data-tbl-cell-text]');
    if (textEl) return String(textEl.textContent || '');
    return String(cell.textContent || '');
  }

  function measureTableGeometry(wrap) {
    const table = wrap ? wrap.querySelector('table.card-mini-table') : null;
    if (!table) return null;
    const matrix = getTableMatrixLocal(wrap);
    const rowCount = matrix.length;
    const colCount = rowCount ? matrix[0].length : 0;
    if (!rowCount || !colCount) return null;
    const tblRect = table.getBoundingClientRect();
    if (tblRect.width < 12 || tblRect.height < 12) return null;

    const headerRow = hasHeaderRow(matrix);
    const rowSlots = [];
    for (let r = 0; r < rowCount; r++) {
      const tr = table.rows[r];
      const rr = tr ? tr.getBoundingClientRect() : matrix[r][0].getBoundingClientRect();
      rowSlots.push({
        start: rr.top,
        size: rr.height,
        x: tblRect.left,
        y: rr.top,
        width: tblRect.width,
        height: rr.height
      });
    }
    const colSlots = [];
    for (let c = 0; c < colCount; c++) {
      const cr = matrix[0][c].getBoundingClientRect();
      colSlots.push({
        start: cr.left,
        size: cr.width,
        x: cr.left,
        y: tblRect.top,
        width: cr.width,
        height: tblRect.height
      });
    }
    const cellSlots = [];
    for (let r = 0; r < rowCount; r++) {
      const rowArr = [];
      for (let c = 0; c < colCount; c++) {
        const cr = matrix[r][c].getBoundingClientRect();
        rowArr.push({
          x: cr.left,
          y: cr.top,
          width: cr.width,
          height: cr.height
        });
      }
      cellSlots.push(rowArr);
    }

    return {
      wrap,
      table,
      matrix,
      rowCount,
      colCount,
      headerRow,
      minDataRow: headerRow ? 1 : 0,
      tblRect,
      rowSlots,
      colSlots,
      cellSlots
    };
  }

  /* ------------------------------------------------------------------------
     5. HIDPI TEXTURE CAPTURE FOR REAL APP TABLES (Light, Dark, Ledger, Items)
     ------------------------------------------------------------------------ */
  function drawWrappedCellText(ctx, text, x, y, maxW, maxH, lineHeight, align) {
    if (!text) return;
    const paragraphs = String(text).split('\n');
    const lines = [];
    for (const para of paragraphs) {
      const words = para.split(/(\s+)/);
      let line = '';
      for (const word of words) {
        const test = line + word;
        if (ctx.measureText(test).width > maxW && line.trim()) {
          lines.push(line.trimEnd());
          line = word.trimStart();
        } else {
          line = test;
        }
      }
      lines.push(line.trimEnd());
    }

    const maxLines = Math.max(1, Math.floor((maxH + 2) / Math.max(10, lineHeight)));
    const visible = lines.slice(0, maxLines);
    if (lines.length > maxLines && visible.length) {
      let last = visible[visible.length - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxW) {
        last = last.slice(0, -1);
      }
      visible[visible.length - 1] = last + '…';
    }

    let curY = y;
    for (const ln of visible) {
      let drawX = x;
      if (align === 'center') drawX = x + maxW * 0.5;
      else if (align === 'right') drawX = x + maxW;
      ctx.fillText(ln, drawX, curY);
      curY += lineHeight;
    }
  }

  function paintSingleCellToCtx(ctx, cell, x, y, width, height, isDark, hostPaperBg) {
    const style = getComputedStyle(cell);
    const isHeader = cell.tagName === 'TH';
    const isTotalLast = Boolean(cell.parentElement && cell.parentElement.classList.contains('is-total-row') && !cell.nextElementSibling);
    // Keep lifted Photo Paper crisp & clean — ignore temporary drill-through/hover grey tints
    const isTempHoverState = Boolean(
      cell.dataset.pickupDepth === '1' ||
      cell.dataset.tblColPickup === '1' ||
      cell.classList.contains('ls-tbl-col-hover') ||
      cell.classList.contains('ls-tbl-row-hover') ||
      cell.classList.contains('is-peel-bed-peeling') ||
      cell.classList.contains('is-peel-bed')
    );
    let fillBg = hostPaperBg;
    if (isHeader) {
      fillBg = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 17, 21, 0.05)';
      ctx.fillStyle = hostPaperBg;
      ctx.fillRect(x, y, width, height);
    } else if (isTotalLast && cell.closest('.is-ledger-table')) {
      fillBg = '#fbf3bd';
    } else if (!isTempHoverState) {
      const rawBg = style.backgroundColor;
      if (rawBg && rawBg !== 'transparent' && rawBg !== 'rgba(0, 0, 0, 0)') {
        const m = rawBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (m) {
          const a = m[4] === undefined ? 1 : parseFloat(m[4]);
          if (a > 0.15) {
            ctx.fillStyle = hostPaperBg;
            ctx.fillRect(x, y, width, height);
            fillBg = rawBg;
          }
        }
      }
    }
    ctx.fillStyle = fillBg;
    ctx.fillRect(x, y, width, height);

    const padL = parseFloat(style.paddingLeft) || 6;
    const padR = parseFloat(style.paddingRight) || 6;
    const padT = parseFloat(style.paddingTop) || 4;
    const padB = parseFloat(style.paddingBottom) || 4;
    const maxW = Math.max(4, width - padL - padR);
    const maxH = Math.max(8, height - padT - padB);

    const textEl = cell.querySelector('[data-tbl-cell-text]') || cell;
    const tStyle = getComputedStyle(textEl);
    let rawText = extractCellText(cell);
    if (tStyle.textTransform === 'uppercase') rawText = rawText.toUpperCase();

    const fontSize = parseFloat(tStyle.fontSize) || 11.5;
    const lineH = parseFloat(tStyle.lineHeight) || fontSize * 1.35;
    const align = tStyle.textAlign || 'left';
    const vAlign = style.verticalAlign || 'top';

    const itemsWrap = cell.querySelector('.tbl-cell-items');
    let textAreaH = maxH;
    if (itemsWrap) {
      const ir = itemsWrap.getBoundingClientRect();
      textAreaH = Math.max(lineH, maxH - ir.height - 4);
    }

    if (rawText.trim()) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + padL, y + padT, maxW, maxH);
      ctx.clip();

      ctx.font = `${tStyle.fontWeight || (isHeader ? '600' : '400')} ${fontSize}px ${tStyle.fontFamily || 'Inter, sans-serif'}`;
      ctx.fillStyle = tStyle.color || (isDark ? '#f4f4f6' : '#181818');
      ctx.textAlign = align === 'center' ? 'center' : (align === 'right' ? 'right' : 'left');
      ctx.textBaseline = 'top';
      if ('letterSpacing' in ctx && tStyle.letterSpacing && tStyle.letterSpacing !== 'normal') {
        try { ctx.letterSpacing = tStyle.letterSpacing; } catch (_) {}
      }

      const startY = vAlign === 'middle' && !itemsWrap && !rawText.includes('\n') && ctx.measureText(rawText).width <= maxW
        ? y + Math.max(padT, (height - fontSize) * 0.5)
        : y + padT + 1;

      drawWrappedCellText(ctx, rawText, x + padL, startY, maxW, textAreaH, lineH, align);
      ctx.restore();
    }

    // Paint lightweight thumbnails of embedded cell items if present
    if (itemsWrap) {
      const cellRect = cell.getBoundingClientRect();
      const itemEls = itemsWrap.querySelectorAll('.tbl-cell-item');
      itemEls.forEach((itEl) => {
        const ir = itEl.getBoundingClientRect();
        const ix = x + (ir.left - cellRect.left);
        const iy = y + (ir.top - cellRect.top);
        const iw = Math.min(width - (ix - x) - 2, ir.width);
        const ih = Math.min(height - (iy - y) - 2, ir.height);
        if (iw < 6 || ih < 6) return;

        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(ix, iy, iw, ih, 5);
        else ctx.rect(ix, iy, iw, ih);
        ctx.clip();

        const img = itEl.querySelector('img');
        if (img && img.complete && img.naturalWidth > 0) {
          try {
            ctx.drawImage(img, ix, iy, iw, ih);
          } catch (_) {
            ctx.fillStyle = isDark ? '#2a2d35' : '#f1f1ef';
            ctx.fillRect(ix, iy, iw, ih);
          }
        } else {
          ctx.fillStyle = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,17,21,0.05)';
          ctx.fillRect(ix, iy, iw, ih);
          const lbl = (itEl.textContent || '').trim().slice(0, 36);
          if (lbl) {
            ctx.font = `500 10px Inter, sans-serif`;
            ctx.fillStyle = isDark ? '#e6e6ea' : '#2a2d34';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(lbl, ix + 6, iy + ih * 0.5);
          }
        }
        ctx.restore();

        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,17,21,0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(ix + 0.5, iy + 0.5, Math.max(1, iw - 1), Math.max(1, ih - 1));
      });
    }
  }

  function captureStripTexture(geo, type, index, W, H, dpr, colIdx = 0) {
    const cw = Math.max(2, Math.round(W * dpr));
    const ch = Math.max(2, Math.round(H * dpr));
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const ctx = off.getContext('2d');
    ctx.scale(dpr, dpr);

    const isDark = isTableDark(geo.wrap);
    const hostNode = geo.wrap.closest('.node');
    const hostPaperBg = resolveOpaqueBg(hostNode || geo.wrap, isDark ? '#1d1f24' : '#ffffff');

    ctx.fillStyle = hostPaperBg;
    ctx.fillRect(0, 0, W, H);

    let cells = [];
    if (type === 'cell') {
      const c = geo.matrix[index] && geo.matrix[index][colIdx];
      if (c) cells = [{ cell: c, slot: geo.cellSlots[index][colIdx] }];
    } else if (type === 'row') {
      const rowCells = geo.matrix[index] || [];
      cells = rowCells.map((cell, ci) => ({ cell, slot: geo.cellSlots[index][ci] }));
    } else {
      for (let r = 0; r < geo.rowCount; r++) {
        const cell = geo.matrix[r] && geo.matrix[r][index];
        if (cell) cells.push({ cell, slot: geo.cellSlots[r][index] });
      }
    }

    if (cells.length) {
      const originLeft = cells[0].slot.x;
      const originTop = cells[0].slot.y;
      const dividerColor = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,17,21,0.13)';

      for (let i = 0; i < cells.length; i++) {
        const { cell, slot } = cells[i];
        const x = slot.x - originLeft;
        const y = slot.y - originTop;
        paintSingleCellToCtx(ctx, cell, x, y, slot.width, slot.height, isDark, hostPaperBg);

        if (type === 'row' && i < cells.length - 1) {
          ctx.fillStyle = dividerColor;
          ctx.fillRect(Math.round(x + slot.width) - 1, y, 1, slot.height);
        } else if (type === 'col' && i < cells.length - 1) {
          ctx.fillStyle = dividerColor;
          ctx.fillRect(x, Math.round(y + slot.height) - 1, slot.width, 1);
        }
      }
    }

    // Crisp 1px perimeter hairline around the lifted Photo Paper strip/cell
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(24, 24, 24, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, Math.max(1, W - 1), Math.max(1, H - 1));

    return off;
  }

  function captureCellDirectTexture(cellMeta, W, H, dpr) {
    const cw = Math.max(2, Math.round(W * dpr));
    const ch = Math.max(2, Math.round(H * dpr));
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const ctx = off.getContext('2d');
    ctx.scale(dpr, dpr);

    ctx.fillStyle = cellMeta.bg;
    ctx.fillRect(0, 0, W, H);

    const maxW = Math.max(4, W - cellMeta.padL - cellMeta.padR);
    const maxH = Math.max(8, H - cellMeta.padT - cellMeta.padB);
    if (cellMeta.text.trim()) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(cellMeta.padL, cellMeta.padT, maxW, maxH);
      ctx.clip();
      ctx.font = cellMeta.font;
      ctx.fillStyle = cellMeta.color;
      ctx.textAlign = cellMeta.align === 'center' ? 'center' : (cellMeta.align === 'right' ? 'right' : 'left');
      ctx.textBaseline = 'top';
      const startY = cellMeta.vAlign === 'middle' && !cellMeta.text.includes('\n') && ctx.measureText(cellMeta.text).width <= maxW
        ? Math.max(cellMeta.padT, (H - cellMeta.fontSize) * 0.5)
        : cellMeta.padT + 1;
      drawWrappedCellText(ctx, cellMeta.text, cellMeta.padL, startY, maxW, maxH, cellMeta.lineH, cellMeta.align);
      ctx.restore();
    }

    ctx.strokeStyle = cellMeta.isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(24, 24, 24, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, Math.max(1, W - 1), Math.max(1, H - 1));
    return off;
  }

  /* ------------------------------------------------------------------------
     6. PERSISTENT SINGLE-CANVAS WEBGL PHOTO PAPER MESH RENDERER
     ------------------------------------------------------------------------ */
  const PaperRenderer = (() => {
    let peelLayer = null;
    let glideLayer = null;
    let wrapper = null;
    let canvas = null;
    let gl = null;
    let ctx2d = null;
    let fallbackTexCanvas = null;

    let paperProg = null;
    let shadowProg = null;
    let glTexture = null;
    let posBuf = null;
    let normBuf = null;
    let uvBuf = null;
    let idxBuf = null;

    let meshNX = 0;
    let meshNY = 0;
    let baseX = null;
    let baseY = null;
    let baseU = null;
    let baseV = null;
    let positions = null;
    let normals = null;
    let uvs = null;
    let indices = null;
    let indexCount = 0;
    let mountedCssW = 0;
    let mountedCssH = 0;
    let initialized = false;

    function compileShader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }

    function createProgram(vsSrc, fsSrc) {
      const p = gl.createProgram();
      gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(p);
      return p;
    }

    function initDOM() {
      if (initialized) return;
      initialized = true;

      glideLayer = document.createElement('div');
      glideLayer.className = 'ls-tbl-peel-glide-layer';
      glideLayer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(glideLayer);

      peelLayer = document.createElement('div');
      peelLayer.className = 'ls-tbl-peel-layer';
      peelLayer.setAttribute('aria-hidden', 'true');

      wrapper = document.createElement('div');
      wrapper.className = 'ls-tbl-peel-wrapper';

      canvas = document.createElement('canvas');
      canvas.className = 'ls-tbl-peel-canvas';
      canvas.style.left = `${-CANVAS_PAD}px`;
      canvas.style.top = `${-CANVAS_PAD}px`;
      wrapper.appendChild(canvas);
      peelLayer.appendChild(wrapper);
      document.body.appendChild(peelLayer);

      try {
        gl = canvas.getContext('webgl', {
          alpha: true,
          antialias: true,
          premultipliedAlpha: true,
          depth: true,
          preserveDrawingBuffer: false
        });
      } catch (_) {
        gl = null;
      }

      if (!gl) {
        ctx2d = canvas.getContext('2d');
        return;
      }

      const paperVS = `
        attribute vec3 aPos;
        attribute vec3 aNorm;
        attribute vec2 aUv;
        uniform vec2 uCenter;
        uniform vec2 uCanvasSize;
        uniform float uPad;
        uniform float uCamZ;
        varying vec2 vUv;
        varying vec3 vNorm;
        void main() {
          float scale = uCamZ / max(120.0, uCamZ - aPos.z);
          vec2 p = (aPos.xy - uCenter) * scale + uCenter;
          vec2 ndc = vec2(
            ((p.x + uPad) / uCanvasSize.x) * 2.0 - 1.0,
            1.0 - ((p.y + uPad) / uCanvasSize.y) * 2.0
          );
          float ndcZ = clamp(-aPos.z / 520.0, -0.95, 0.95);
          gl_Position = vec4(ndc, ndcZ, 1.0);
          vUv = aUv;
          vNorm = aNorm;
        }
      `;

      const paperFS = `
        precision mediump float;
        uniform sampler2D uTex;
        uniform vec3 uBackColor;
        uniform float uSpecStrength;
        uniform float uBevelAll;
        uniform vec2 uCardSize;
        uniform float uIsDark;
        varying vec2 vUv;
        varying vec3 vNorm;
        void main() {
          vec3 L = normalize(vec3(-0.18, -0.24, 0.954));
          vec3 V = vec3(0.0, 0.0, 1.0);
          vec3 N = normalize(vNorm);
          if (!gl_FrontFacing) N = -N;

          float baseDot = 0.954;
          float ndl = max(0.0, dot(N, L));

          if (gl_FrontFacing) {
            vec4 tex = texture2D(uTex, vUv);
            float diff = mix(0.84, 1.0, clamp(ndl / baseDot, 0.0, 1.0));
            float tiltBoost = max(0.0, ndl - baseDot) * 0.45;
            vec3 H = normalize(L + V);
            float spec = pow(max(0.0, dot(N, H)), 24.0) * uSpecStrength * clamp(1.0 - N.z * 0.85, 0.0, 1.0);
            vec3 col = tex.rgb * (diff + tiltBoost) + vec3(spec);

            if (uBevelAll > 0.01) {
              float pxL = vUv.x * uCardSize.x;
              float pxR = (1.0 - vUv.x) * uCardSize.x;
              float pxT = vUv.y * uCardSize.y;
              float pxB = (1.0 - vUv.y) * uCardSize.y;
              float minPx = min(min(pxL, pxR), min(pxT, pxB));
              if (minPx < 1.8) {
                bool litEdge = (pxT < 1.8 || pxL < 1.8);
                vec3 bevCol = uIsDark > 0.5
                  ? (litEdge ? vec3(0.32, 0.33, 0.36) : vec3(0.12, 0.13, 0.15))
                  : (litEdge ? vec3(0.96, 0.96, 0.94) : vec3(0.84, 0.84, 0.815));
                col = mix(col, bevCol, uBevelAll * 0.85);
              }
            }
            gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
          } else {
            float backShade = 0.82 + 0.18 * clamp(ndl, 0.0, 1.0);
            vec3 col = uBackColor * backShade;
            float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
            if (edgeDist < 0.006) col *= 0.90;
            gl_FragColor = vec4(col, 1.0);
          }
        }
      `;

      const shadowVS = `
        attribute vec3 aPos;
        attribute vec2 aUv;
        uniform vec2 uCenter;
        uniform vec2 uCanvasSize;
        uniform float uPad;
        uniform float uSpread;
        uniform vec2 uShadowDir;
        varying float vZ;
        varying vec2 vUv;
        void main() {
          float z = max(0.0, aPos.z);
          vec2 outward = (aUv - vec2(0.5)) * 2.0;
          vec2 p = aPos.xy + uShadowDir * z + outward * (uSpread * min(1.0, z / 14.0));
          vec2 ndc = vec2(
            ((p.x + uPad) / uCanvasSize.x) * 2.0 - 1.0,
            1.0 - ((p.y + uPad) / uCanvasSize.y) * 2.0
          );
          gl_Position = vec4(ndc, 0.9, 1.0);
          vZ = z;
          vUv = aUv;
        }
      `;

      const shadowFS = `
        precision mediump float;
        uniform float uAlpha;
        varying float vZ;
        varying vec2 vUv;
        void main() {
          float h = clamp(vZ / 16.0, 0.0, 1.0);
          float a = uAlpha * h;
          float ex = smoothstep(0.0, 0.04, vUv.x) * smoothstep(0.0, 0.04, 1.0 - vUv.x);
          float ey = smoothstep(0.0, 0.08, vUv.y) * smoothstep(0.0, 0.08, 1.0 - vUv.y);
          a *= (0.45 + 0.55 * ex * ey);
          gl_FragColor = vec4(0.06 * a, 0.06 * a, 0.07 * a, a);
        }
      `;

      paperProg = createProgram(paperVS, paperFS);
      shadowProg = createProgram(shadowVS, shadowFS);

      posBuf = gl.createBuffer();
      normBuf = gl.createBuffer();
      uvBuf = gl.createBuffer();
      idxBuf = gl.createBuffer();

      glTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, glTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    function ensureMesh(W, H, edge) {
      const isCell = edge === 'cell';
      const isRow = edge === 'left' || edge === 'right';
      const nx = isCell ? 24 : (isRow ? 56 : 12);
      const ny = isCell ? 14 : (isRow ? 12 : 56);
      const vCount = (nx + 1) * (ny + 1);

      if (meshNX !== nx || meshNY !== ny) {
        meshNX = nx;
        meshNY = ny;
        baseX = new Float32Array(vCount);
        baseY = new Float32Array(vCount);
        baseU = new Float32Array(vCount);
        baseV = new Float32Array(vCount);
        positions = new Float32Array(vCount * 3);
        normals = new Float32Array(vCount * 3);
        uvs = new Float32Array(vCount * 2);
        indices = new Uint16Array(nx * ny * 6);

        let ptr = 0;
        for (let j = 0; j < ny; j++) {
          for (let i = 0; i < nx; i++) {
            const i00 = j * (nx + 1) + i;
            const i10 = i00 + 1;
            const i01 = i00 + (nx + 1);
            const i11 = i01 + 1;
            indices[ptr++] = i00;
            indices[ptr++] = i01;
            indices[ptr++] = i10;
            indices[ptr++] = i10;
            indices[ptr++] = i01;
            indices[ptr++] = i11;
          }
        }
        indexCount = ptr;

        if (gl) {
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        }
      }

      let k = 0;
      for (let j = 0; j <= ny; j++) {
        const ty = j / ny;
        const v = isCell
          ? ty
          : edge === 'top'
            ? Math.pow(ty, 1.38)
            : edge === 'bottom'
              ? 1 - Math.pow(1 - ty, 1.38)
              : ty;
        for (let i = 0; i <= nx; i++) {
          const tx = i / nx;
          const u = isCell
            ? tx
            : edge === 'left'
              ? Math.pow(tx, 1.38)
              : edge === 'right'
                ? 1 - Math.pow(1 - tx, 1.38)
                : tx;
          baseU[k] = u;
          baseV[k] = v;
          baseX[k] = u * W;
          baseY[k] = v * H;
          uvs[k * 2] = u;
          uvs[k * 2 + 1] = v;
          k++;
        }
      }

      if (gl) {
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
        gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
      }
    }

    function mountStrip(geo, type, index, edge, slot, colIdx = 0) {
      initDOM();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = slot.width;
      const H = slot.height;

      let allocW = W;
      let allocH = H;
      if (type === 'cell') {
        for (let c = 0; c < geo.colCount; c++) {
          if (geo.colSlots[c].width > allocW) allocW = geo.colSlots[c].width;
        }
        for (let r = geo.minDataRow; r < geo.rowCount; r++) {
          if (geo.rowSlots[r].height > allocH) allocH = geo.rowSlots[r].height;
        }
      }

      const cssW = allocW + CANVAS_PAD * 2;
      const cssH = allocH + CANVAS_PAD * 2;
      mountedCssW = cssW;
      mountedCssH = cssH;

      wrapper.style.width = `${W}px`;
      wrapper.style.height = `${H}px`;
      wrapper.style.transform = `translate3d(${slot.x.toFixed(2)}px, ${slot.y.toFixed(2)}px, 0)`;
      wrapper.style.display = 'block';

      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      const backingW = Math.max(2, Math.round(cssW * dpr));
      const backingH = Math.max(2, Math.round(cssH * dpr));
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }

      const texCanvas = captureStripTexture(geo, type, index, W, H, dpr, colIdx);
      fallbackTexCanvas = texCanvas;

      if (gl) {
        gl.viewport(0, 0, backingW, backingH);
        gl.bindTexture(gl.TEXTURE_2D, glTexture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texCanvas);
        ensureMesh(W, H, edge);
      }
    }

    function unmountStrip() {
      if (!initialized) return;
      wrapper.style.display = 'none';
      if (gl) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      } else if (ctx2d) {
        ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    function render(s) {
      if (!initialized) return;
      const isCell = s.type === 'cell';
      const W = isCell ? Math.max(12, s.renderW.x) : s.width;
      const H = isCell ? Math.max(12, s.renderH.x) : s.height;
      const isRow = s.type === 'row';
      const edgeSign = (s.edge === 'left' || s.edge === 'top') ? 1 : -1;
      const depth = isCell ? 0 : Math.min(Math.max(0, s.peelDepth.x), Math.min(W, H) * 0.82);
      const lift = Math.max(0, s.lift.x);
      const pickup = isCell ? Math.max(0, s.cellHover.x) : 0;
      const liftPx = PARAMS.liftShadow;
      const dragZ = lift * liftPx;
      const dragScale = isCell
        ? 1 + pickup * 0.016 + lift * 0.022
        : 1 + lift * 0.012;

      wrapper.style.transform = `translate3d(${s.x.x.toFixed(2)}px, ${s.y.x.toFixed(2)}px, 0)`;

      // Re-rasterize crisp typography whenever a settling cell morphs width/height
      if (
        isCell &&
        s.cellMeta &&
        !s.hasCellItems &&
        (Math.abs(W - s.lastTexW) > 0.75 || Math.abs(H - s.lastTexH) > 0.75)
      ) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const freshTex = captureCellDirectTexture(s.cellMeta, W, H, dpr);
        fallbackTexCanvas = freshTex;
        if (gl) {
          gl.bindTexture(gl.TEXTURE_2D, glTexture);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, freshTex);
          const vCountUpdate = (meshNX + 1) * (meshNY + 1);
          for (let k = 0; k < vCountUpdate; k++) {
            baseX[k] = baseU[k] * W;
            baseY[k] = baseV[k] * H;
          }
        }
        s.lastTexW = W;
        s.lastTexH = H;
      }

      if (!gl) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.clearRect(0, 0, mountedCssW, mountedCssH);
        ctx2d.save();
        ctx2d.translate(CANVAS_PAD + W * 0.5, CANVAS_PAD + H * 0.5);
        ctx2d.scale(dragScale, dragScale);
        const elev = isCell ? Math.min(1, pickup * 0.65 + lift) : Math.min(1, lift + depth / 24);
        ctx2d.shadowColor = `rgba(15,17,21,${(0.18 * elev).toFixed(3)})`;
        ctx2d.shadowBlur = 10 + elev * liftPx * 1.4;
        ctx2d.shadowOffsetY = 3 + elev * liftPx * 0.65;
        if (fallbackTexCanvas) {
          ctx2d.drawImage(fallbackTexCanvas, -W * 0.5, -H * 0.5, W, H);
        }
        ctx2d.restore();
        return;
      }

      const rad = (s.angleDeg.x * Math.PI) / 180;
      const nx = isRow ? edgeSign * Math.cos(rad) : Math.sin(rad);
      const ny = isRow ? Math.sin(rad) : edgeSign * Math.cos(rad);

      const minProj = Math.min(
        0,
        W * nx,
        W * nx + H * ny,
        H * ny
      );

      const vCount = (meshNX + 1) * (meshNY + 1);
      const cx = W * 0.5;
      const cy = H * 0.5;
      const bendBlend = Math.max(0, 1 - lift * 1.35);
      const depthRatio = depth / 18;
      const liftRatio = liftPx / 14;
      const activeWeight = Math.min(1, depth / 1.5) * bendBlend;
      const L = isRow ? W : H;

      const rXRad = (s.rotX.x * Math.PI) / 180;
      const rYRad = (s.rotY.x * Math.PI) / 180;
      const rZRad = (s.rotZ.x * Math.PI) / 180;
      const cRx = Math.cos(rXRad), sRx = Math.sin(rXRad);
      const cRy = Math.cos(rYRad), sRy = Math.sin(rYRad);
      const cRz = Math.cos(rZRad), sRz = Math.sin(rZRad);

      let maxZSeen = dragZ;
      let bevelAllStrength = 0;
      let specStrengthOut = MAT_PHOTO.specStrength;

      if (isCell) {
        const compliance = Math.max(0.45, 1 + (0.65 - PARAMS.peelStiffness) * 1.35);
        const elevScale = 0.55 + 0.45 * liftRatio;
        const hoverElev = pickup * CELL_PHOTO.hoverZ * elevScale;
        const totalLift = hoverElev + dragZ * 0.9;
        const activeLift = Math.min(1.4, pickup + lift * 0.65);

        const pu = Math.max(-0.6, Math.min(0.6, (s.hoverU.x - 0.5) * 1.4));
        const pv = Math.max(-0.6, Math.min(0.6, (s.hoverV.x - 0.5) * 1.4));
        const domeK = CELL_PHOTO.domeAmp * compliance * activeLift * 0.48;
        const camberK = CELL_PHOTO.camberAmp * compliance * activeLift;

        const vxMag = Math.min(1.3, Math.abs(s.velX) / 18);
        const vyMag = Math.min(1.3, Math.abs(s.velY) / 18);
        const velBowX = CELL_PHOTO.velFlex * compliance * lift * vxMag * 0.85;
        const velBowY = CELL_PHOTO.velFlex * compliance * lift * vyMag * 0.85;

        const hoverWeight = pickup * Math.max(0, 1 - lift * 0.85);
        const hTiltX = ((0.5 - s.hoverV.x) * CELL_PHOTO.tiltGain * hoverWeight * Math.PI) / 180;
        const hTiltY = ((s.hoverU.x - 0.5) * CELL_PHOTO.tiltGain * hoverWeight * Math.PI) / 180;
        const totalRx = rXRad + hTiltX;
        const totalRy = rYRad + hTiltY;
        const cTX = Math.cos(totalRx), sTX = Math.sin(totalRx);
        const cTY = Math.cos(totalRy), sTY = Math.sin(totalRy);

        const halfW = Math.max(1, W * 0.5);
        const halfH = Math.max(1, H * 0.5);
        const domeLiftComp = domeK * 1.15 + (velBowX + velBowY) * 0.6;
        bevelAllStrength = CELL_PHOTO.bevelAll * Math.min(1, pickup + lift);
        specStrengthOut = CELL_PHOTO.specStrength;

        for (let k = 0; k < vCount; k++) {
          const x0 = baseX[k];
          const y0 = baseY[k];
          const bx = (x0 - cx) / halfW;
          const by = (y0 - cy) / halfH;

          const dxp = bx - pu;
          const dyp = by - pv;
          const zLocal = domeLiftComp
            - domeK * (dxp * dxp + dyp * dyp)
            + camberK * (1 - bx * bx)
            - velBowX * (bx * bx)
            - velBowY * (by * by);

          const dzdx = (-2 * domeK * dxp - 2 * camberK * bx - 2 * velBowX * bx) / halfW;
          const dzdy = (-2 * domeK * dyp - 2 * velBowY * by) / halfH;
          const invN = 1 / Math.hypot(dzdx, dzdy, 1);
          const vnx = -dzdx * invN;
          const vny = -dzdy * invN;
          const vnz = invN;

          const rx = (x0 - cx) * dragScale;
          const ry = (y0 - cy) * dragScale;
          const rz = zLocal;

          const y1 = ry * cTX - rz * sTX;
          const z1 = ry * sTX + rz * cTX;
          const x2 = rx * cTY + z1 * sTY;
          const z2 = -rx * sTY + z1 * cTY;
          const x3 = x2 * cRz - y1 * sRz;
          const y3 = x2 * sRz + y1 * cRz;

          const fz = Math.max(0, z2 + totalLift);
          if (fz > maxZSeen) maxZSeen = fz;

          positions[k * 3] = x3 + cx;
          positions[k * 3 + 1] = y3 + cy;
          positions[k * 3 + 2] = fz;

          const ny1 = vny * cTX - vnz * sTX;
          const nz1 = vny * sTX + vnz * cTX;
          const nx2 = vnx * cTY + nz1 * sTY;
          const nz2 = -vnx * sTY + nz1 * cTY;
          normals[k * 3] = nx2 * cRz - ny1 * sRz;
          normals[k * 3 + 1] = nx2 * sRz + ny1 * cRz;
          normals[k * 3 + 2] = nz2;
        }
      } else {
        // Exact arc-length-preserving directional cylindrical Photo Paper curl
        // Scale radius proportionally on compact tables (e.g. 2-4 rows) so column top/bottom curls stay crisp & unmistakable
        const lenScale = Math.max(0.32, Math.min(1.0, L / 240));
        const compliance = Math.max(0.55, 1 + (0.65 - PARAMS.peelStiffness) * MAT_PHOTO.stiffnessSens * 2.2);
        const rawPeelLen = (MAT_PHOTO.peelLenBase * lenScale + depth * MAT_PHOTO.peelLenMult * Math.max(0.55, lenScale)) * (0.72 + 0.28 * compliance);
        const maxLen = L * MAT_PHOTO.maxPeelFrac;
        const peelLen = Math.min(maxLen, rawPeelLen) * bendBlend;

        const targetMaxRad = ((MAT_PHOTO.maxAngleDeg * Math.PI) / 180) * Math.min(1.25, 0.32 + 0.68 * Math.min(1.35, depthRatio)) * compliance;
        const maxTheta = Math.min(Math.PI * 0.985, targetMaxRad);
        const R = Math.max(14, (MAT_PHOTO.radius * lenScale) / Math.max(0.55, compliance * (0.75 + 0.25 * liftRatio)));
        const sArc = R * maxTheta;
        const baseZ = MAT_PHOTO.baseZ * activeWeight;

        for (let k = 0; k < vCount; k++) {
          const x0 = baseX[k];
          const y0 = baseY[k];
          const p = (x0 * nx + y0 * ny) - minProj;
          const sDist = peelLen - p;

          let x = x0;
          let y = y0;
          let z = baseZ;
          let vnx = 0, vny = 0, vnz = 1;

          if (sDist > 0.0001 && peelLen > 0.15) {
            let intCos, zCurl, theta;
            if (sDist <= sArc) {
              theta = sDist / R;
              intCos = R * Math.sin(theta);
              zCurl = R * (1 - Math.cos(theta));
            } else {
              theta = maxTheta;
              const rem = sDist - sArc;
              intCos = R * Math.sin(maxTheta) + rem * Math.cos(maxTheta);
              zCurl = R * (1 - Math.cos(maxTheta)) + rem * Math.sin(maxTheta);
            }
            const disp = sDist - intCos;
            x = x0 + disp * nx;
            y = y0 + disp * ny;
            z = baseZ + zCurl;

            const st = Math.sin(theta);
            const ct = Math.cos(theta);
            vnx = st * nx;
            vny = st * ny;
            vnz = ct;
          }

          const rx = (x - cx) * dragScale;
          const ry = (y - cy) * dragScale;
          const rz = z;

          const y1 = ry * cRx - rz * sRx;
          const z1 = ry * sRx + rz * cRx;
          const x2 = rx * cRy + z1 * sRy;
          const z2 = -rx * sRy + z1 * cRy;
          const x3 = x2 * cRz - y1 * sRz;
          const y3 = x2 * sRz + y1 * cRz;

          const fz = z2 + dragZ;
          if (fz > maxZSeen) maxZSeen = fz;

          positions[k * 3] = x3 + cx;
          positions[k * 3 + 1] = y3 + cy;
          positions[k * 3 + 2] = fz;

          const ny1 = vny * cRx - vnz * sRx;
          const nz1 = vny * sRx + vnz * cRx;
          const nx2 = vnx * cRy + nz1 * sRy;
          const nz2 = -vnx * sRy + nz1 * cRy;
          normals[k * 3] = nx2 * cRz - ny1 * sRz;
          normals[k * 3 + 1] = nx2 * sRz + ny1 * cRz;
          normals[k * 3 + 2] = nz2;
        }
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, normals, gl.DYNAMIC_DRAW);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const cssW = mountedCssW;
      const cssH = mountedCssH;

      // PASS 1: Soft 3-layer projected bed shadow
      if (maxZSeen > 0.35) {
        gl.disable(gl.DEPTH_TEST);
        gl.depthMask(false);
        gl.useProgram(shadowProg);

        const sPosLoc = gl.getAttribLocation(shadowProg, 'aPos');
        const sUvLoc = gl.getAttribLocation(shadowProg, 'aUv');
        const pNormLocPrev = gl.getAttribLocation(paperProg, 'aNorm');
        if (pNormLocPrev >= 0 && pNormLocPrev !== sPosLoc && pNormLocPrev !== sUvLoc) {
          gl.disableVertexAttribArray(pNormLocPrev);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.enableVertexAttribArray(sPosLoc);
        gl.vertexAttribPointer(sPosLoc, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
        gl.enableVertexAttribArray(sUvLoc);
        gl.vertexAttribPointer(sUvLoc, 2, gl.FLOAT, false, 0, 0);

        gl.uniform2f(gl.getUniformLocation(shadowProg, 'uCenter'), cx, cy);
        gl.uniform2f(gl.getUniformLocation(shadowProg, 'uCanvasSize'), cssW, cssH);
        gl.uniform1f(gl.getUniformLocation(shadowProg, 'uPad'), CANVAS_PAD);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);

        const shadowScale = Math.min(1.3, 0.55 + (liftPx / 14) * 0.45);
        const darkMult = s.isDark ? 1.55 : 1.0;
        const layers = [
          { spread: 14 * shadowScale, dx: 0.16, dy: 0.52, alpha: 0.048 * darkMult },
          { spread: 7 * shadowScale, dx: 0.11, dy: 0.34, alpha: 0.070 * darkMult },
          { spread: 2.2 * shadowScale, dx: 0.06, dy: 0.16, alpha: 0.085 * darkMult }
        ];

        for (const lay of layers) {
          gl.uniform1f(gl.getUniformLocation(shadowProg, 'uSpread'), lay.spread);
          gl.uniform2f(gl.getUniformLocation(shadowProg, 'uShadowDir'), lay.dx, lay.dy);
          gl.uniform1f(gl.getUniformLocation(shadowProg, 'uAlpha'), lay.alpha);
          gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
        }
      }

      // PASS 2: Double-sided Photo Paper mesh (glossy front + warm matte underside)
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.useProgram(paperProg);

      const pPosLoc = gl.getAttribLocation(paperProg, 'aPos');
      const pNormLoc = gl.getAttribLocation(paperProg, 'aNorm');
      const pUvLoc = gl.getAttribLocation(paperProg, 'aUv');

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(pPosLoc);
      gl.vertexAttribPointer(pPosLoc, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.enableVertexAttribArray(pNormLoc);
      gl.vertexAttribPointer(pNormLoc, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.enableVertexAttribArray(pUvLoc);
      gl.vertexAttribPointer(pUvLoc, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glTexture);
      gl.uniform1i(gl.getUniformLocation(paperProg, 'uTex'), 0);
      gl.uniform2f(gl.getUniformLocation(paperProg, 'uCenter'), cx, cy);
      gl.uniform2f(gl.getUniformLocation(paperProg, 'uCanvasSize'), cssW, cssH);
      gl.uniform1f(gl.getUniformLocation(paperProg, 'uPad'), CANVAS_PAD);
      gl.uniform1f(gl.getUniformLocation(paperProg, 'uCamZ'), CAM_Z);
      gl.uniform3fv(gl.getUniformLocation(paperProg, 'uBackColor'), s.isDark ? MAT_PHOTO.backColorDark : MAT_PHOTO.backColorLight);
      gl.uniform1f(gl.getUniformLocation(paperProg, 'uSpecStrength'), specStrengthOut);
      gl.uniform1f(gl.getUniformLocation(paperProg, 'uBevelAll'), bevelAllStrength);
      gl.uniform2f(gl.getUniformLocation(paperProg, 'uCardSize'), W, H);
      gl.uniform1f(gl.getUniformLocation(paperProg, 'uIsDark'), s.isDark ? 1.0 : 0.0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
    }

    function getGlideLayer() {
      initDOM();
      return glideLayer;
    }

    return { mountStrip, unmountStrip, render, getGlideLayer };
  })();

  /* ------------------------------------------------------------------------
     7. LIVE INTERACTION STATE, RECESSED BEDS & REVERSIBLE GLIDE TILES
     ------------------------------------------------------------------------ */
  let strip = null;
  const glidingCells = new Map();
  let glideZCounter = 2;
  let rafRunning = false;
  let lastTime = 0;

  function isAppBusy() {
    if (typeof pageReadingMode !== 'undefined' && pageReadingMode) return true;
    if (typeof spaceHeld !== 'undefined' && spaceHeld) return true;
    if (typeof dragState !== 'undefined' && dragState) return true;
    if (typeof resizeState !== 'undefined' && resizeState) return true;
    if (typeof innerBlockDrag !== 'undefined' && innerBlockDrag) return true;
    if (typeof libDragState !== 'undefined' && libDragState) return true;
    if (typeof attachmentDrag !== 'undefined' && attachmentDrag) return true;
    if (typeof rowDividerDrag !== 'undefined' && rowDividerDrag) return true;
    if (typeof ccDividerDrag !== 'undefined' && ccDividerDrag) return true;
    if (typeof mediaResizeDrag !== 'undefined' && mediaResizeDrag) return true;
    if (typeof ctrResizeDrag !== 'undefined' && ctrResizeDrag) return true;
    if (typeof tableCtrl !== 'undefined' && tableCtrl && tableCtrl.gesture) return true;
    if (window.__galReordering || window.__tblItemDrag) return true;
    if (document.body.classList.contains('ls-cursor-col-resize') || document.body.classList.contains('ls-cursor-row-resize')) return true;
    return false;
  }

  function isBlockedTarget(target) {
    if (!target || !target.closest) return false;
    return Boolean(target.closest(
      '.ls-tbl-col-resizer, .ls-tbl-row-resizer, .card-row-divider, [data-row-divider], .cc-row-divider, [data-cc-divider], ' +
      '.resize-handle, [data-resize], ' +
      '.card-mini-table-dragbar, [data-table-dragbar], [data-tbl-act], ' +
      '.tbl-cell-item, [data-tbl-item-chrome], [data-tbl-item-act], [data-tbl-item-resize], ' +
      'button, input, textarea, select, a, video, audio, iframe, ' +
      '.toolbar, .float-bar, .stash-drawer, .databases-overlay, .popover, .dropdown'
    ));
  }

  function findCandidateWrapsNearPoint(clientX, clientY) {
    const wraps = document.querySelectorAll('#nodes .card-mini-table-wrap');
    if (!wraps.length) return [];
    const out = [];
    const pad = GRAB_EXTERIOR + 10;
    for (let i = 0; i < wraps.length; i++) {
      const w = wraps[i];
      const tbl = w.querySelector('table.card-mini-table');
      if (!tbl) continue;
      const r = tbl.getBoundingClientRect();
      if (r.width < 20 || r.height < 16) continue;
      if (
        clientX >= r.left - pad &&
        clientX <= r.right + pad &&
        clientY >= r.top - pad &&
        clientY <= r.bottom + pad
      ) {
        out.push(w);
      }
    }
    return out;
  }

  function hitTestEdgeGrabZone(clientX, clientY, target) {
    if (isBlockedTarget(target)) return null;
    const wraps = findCandidateWrapsNearPoint(clientX, clientY);
    if (!wraps.length) return null;

    let bestHit = null;
    let bestDist = Infinity;

    for (const wrap of wraps) {
      // Skip if actively editing inside this table
      if (wrap.querySelector('.ls-tbl-cell-editing, [contenteditable="true"]:focus')) continue;

      const geo = measureTableGeometry(wrap);
      if (!geo) continue;

      // Test row left & right edges (only if >= 2 draggable rows)
      const draggableRows = geo.rowCount - geo.minDataRow;
      if (draggableRows >= 2) {
        for (let r = geo.minDataRow; r < geo.rowCount; r++) {
          const slot = geo.rowSlots[r];
          if (clientY >= slot.y && clientY <= slot.y + slot.height) {
            const grabU = Math.max(0, Math.min(1, (clientY - slot.y) / Math.max(1, slot.height)));

            if (clientX >= slot.x - GRAB_EXTERIOR && clientX <= slot.x + GRAB_INTERIOR) {
              const dist = Math.abs(clientX - slot.x);
              if (dist < bestDist) {
                bestDist = dist;
                bestHit = { wrap, geo, type: 'row', index: r, edge: 'left', grabU, slot };
              }
            }

            const rightEdge = slot.x + slot.width;
            if (clientX >= rightEdge - GRAB_INTERIOR && clientX <= rightEdge + GRAB_EXTERIOR) {
              const dist = Math.abs(clientX - rightEdge);
              if (dist < bestDist) {
                bestDist = dist;
                bestHit = { wrap, geo, type: 'row', index: r, edge: 'right', grabU, slot };
              }
            }
          }
        }
      }

      // Test column top & bottom edges (only if >= 2 columns)
      if (geo.colCount >= 2) {
        const dragbar = wrap.querySelector('.card-mini-table-dragbar');
        let dragbarRect = null;
        if (dragbar && getComputedStyle(dragbar).display !== 'none') {
          const dr = dragbar.getBoundingClientRect();
          if (dr.width > 0 && dr.height > 0) dragbarRect = dr;
        }
        // When a table has a header row (th), keep top column peel clear of the row-0/row-1 resize seam
        const headerInterior = geo.headerRow && geo.rowSlots[0]
          ? Math.max(GRAB_INTERIOR, Math.min(13, geo.rowSlots[0].height * 0.42))
          : GRAB_INTERIOR;

        for (let c = 0; c < geo.colCount; c++) {
          const slot = geo.colSlots[c];
          if (clientX >= slot.x && clientX <= slot.x + slot.width) {
            const grabU = Math.max(0, Math.min(1, (clientX - slot.x) / Math.max(1, slot.width)));

            const overDragbar = Boolean(
              dragbarRect &&
              clientX >= dragbarRect.left - 3 &&
              clientX <= dragbarRect.right + 3 &&
              clientY >= dragbarRect.top - 3 &&
              clientY <= dragbarRect.bottom + 3
            );

            if (!overDragbar && clientY >= slot.y - GRAB_EXTERIOR && clientY <= slot.y + headerInterior) {
              const dist = Math.abs(clientY - slot.y);
              if (dist <= bestDist) {
                bestDist = dist;
                bestHit = { wrap, geo, type: 'col', index: c, edge: 'top', grabU, slot };
              }
            }

            const bottomEdge = slot.y + slot.height;
            if (clientY >= bottomEdge - GRAB_INTERIOR && clientY <= bottomEdge + GRAB_EXTERIOR) {
              const dist = Math.abs(clientY - bottomEdge);
              if (dist <= bestDist) {
                bestDist = dist;
                bestHit = { wrap, geo, type: 'col', index: c, edge: 'bottom', grabU, slot };
              }
            }
          }
        }
      }
    }

    return bestHit;
  }

  function hitTestSwappableCell(clientX, clientY, target) {
    if (isBlockedTarget(target)) return null;
    const cell = target && target.closest ? target.closest('td[data-table-cell]') : null;
    if (!cell) return null;
    const wrap = cell.closest('.card-mini-table-wrap');
    if (!wrap) return null;
    // Only allow whole-cell pickup when table is entered OR cell is drilled-into at pickup depth 1
    const isEntered = wrap.classList.contains('is-table-entered');
    const isCellDrilled = cell.dataset.pickupDepth === '1';
    if (!isEntered && !isCellDrilled) return null;

    // Don't hijack active text editing
    if (cell.classList.contains('ls-tbl-cell-editing') || cell.querySelector('.ls-tbl-cell-editing')) return null;
    if (document.activeElement && cell.contains(document.activeElement) && document.activeElement.isContentEditable) return null;

    const r = Number(cell.dataset.row);
    const c = Number(cell.dataset.col);
    if (!Number.isFinite(r) || !Number.isFinite(c)) return null;

    const geo = measureTableGeometry(wrap);
    if (!geo || !geo.cellSlots[r] || !geo.cellSlots[r][c]) return null;
    if (geo.rowCount - geo.minDataRow <= 1 && geo.colCount <= 1) return null;

    const slot = geo.cellSlots[r][c];
    // Leave shared interior row/col borders calm so table resize lines are effortless to settle on
    const seamPadX = Math.min(7, slot.width * 0.16);
    const seamPadY = Math.min(7, slot.height * 0.16);
    if (c > 0 && clientX < slot.x + seamPadX) return null;
    if (c < geo.colCount - 1 && clientX > slot.x + slot.width - seamPadX) return null;
    if (r > 0 && clientY < slot.y + seamPadY) return null;
    if (r < geo.rowCount - 1 && clientY > slot.y + slot.height - seamPadY) return null;

    const u = Math.max(0, Math.min(1, (clientX - slot.x) / Math.max(1, slot.width)));
    const v = Math.max(0, Math.min(1, (clientY - slot.y) / Math.max(1, slot.height)));

    return { wrap, geo, cell, type: 'cell', rowIdx: r, colIdx: c, u, v, slot };
  }

  function hitTestStaticCell(geo, clientX, clientY, inset = 0) {
    for (let r = geo.minDataRow; r < geo.rowCount; r++) {
      for (let c = 0; c < geo.colCount; c++) {
        const slot = geo.cellSlots[r][c];
        const ix = Math.min(inset, slot.width * 0.22);
        const iy = Math.min(inset, slot.height * 0.22);
        if (
          clientX >= slot.x + ix &&
          clientX <= slot.x + slot.width - ix &&
          clientY >= slot.y + iy &&
          clientY <= slot.y + slot.height - iy
        ) {
          return { rowIdx: r, colIdx: c, slot };
        }
      }
    }
    return null;
  }

  function isInsideStaticDataGrid(geo, clientX, clientY, pad = 12) {
    const first = geo.cellSlots[geo.minDataRow] && geo.cellSlots[geo.minDataRow][0];
    const last = geo.cellSlots[geo.rowCount - 1] && geo.cellSlots[geo.rowCount - 1][geo.colCount - 1];
    if (!first || !last) return false;
    return (
      clientX >= first.x - pad &&
      clientX <= last.x + last.width + pad &&
      clientY >= first.y - pad &&
      clientY <= last.y + last.height + pad
    );
  }

  function clearTableVisualState(s) {
    if (!s || !s.geo || !s.geo.table) return;
    const { wrap, table, matrix } = s.geo;
    if (wrap) wrap.classList.remove('is-peel-active');
    table.classList.remove('is-peel-reordering', 'is-peel-row-drag', 'is-peel-col-drag');
    table.style.removeProperty('--peel-cell-bg');
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        const cell = matrix[r][c];
        if (!cell) continue;
        cell.classList.remove('is-peel-bed', 'is-peel-bed-peeling', 'is-peel-bed-receiving', 'is-peel-bed-hidden', 'is-peel-sliding');
        cell.style.transform = '';
      }
    }
  }

  function applyBedClasses() {
    if (!strip || !strip.geo) return;
    const { wrap, table, matrix } = strip.geo;
    if (!table.isConnected) return;
    if (wrap) wrap.classList.toggle('is-peel-active', strip.phase !== 'IDLE');

    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        const cell = matrix[r][c];
        if (!cell) continue;
        cell.classList.remove('is-peel-bed', 'is-peel-bed-peeling', 'is-peel-bed-receiving', 'is-peel-bed-hidden');
      }
    }

    // Keep any slot awaiting a gliding swap tile softly recessed
    for (const tile of glidingCells.values()) {
      const rr = tile.returning ? tile.homeRow : tile.destRow;
      const cc = tile.returning ? tile.homeCol : tile.destCol;
      const cell = matrix[rr] && matrix[rr][cc];
      if (cell) cell.classList.add('is-peel-bed-receiving');
    }

    if (strip.type === 'cell') {
      const tCell = matrix[strip.targetRow] && matrix[strip.targetRow][strip.targetCol];
      const oCell = matrix[strip.originRow] && matrix[strip.originRow][strip.originCol];
      if (tCell) {
        tCell.classList.remove('is-peel-bed-receiving');
        tCell.classList.add(strip.phase === 'FLOATING' || strip.phase === 'SETTLING' ? 'is-peel-bed' : 'is-peel-bed-peeling');
      }
      if (oCell && (strip.targetRow !== strip.originRow || strip.targetCol !== strip.originCol)) {
        oCell.classList.add('is-peel-bed-receiving');
      }
      return;
    }

    const isDetached = strip.phase === 'FLOATING' || strip.phase === 'SETTLING';
    if (isDetached) {
      table.classList.add('is-peel-reordering', strip.type === 'row' ? 'is-peel-row-drag' : 'is-peel-col-drag');
      table.style.setProperty('--peel-cell-bg', strip.hostPaperBg);
    } else {
      table.classList.remove('is-peel-reordering', 'is-peel-row-drag', 'is-peel-col-drag');
    }

    if (strip.type === 'row') {
      const row = matrix[strip.origIdx] || [];
      for (const cell of row) {
        cell.classList.add(isDetached ? 'is-peel-bed-hidden' : 'is-peel-bed-peeling');
      }
    } else {
      for (let r = 0; r < matrix.length; r++) {
        const cell = matrix[r] && matrix[r][strip.origIdx];
        if (cell) cell.classList.add(isDetached ? 'is-peel-bed-hidden' : 'is-peel-bed-peeling');
      }
    }
  }

  function finalizeGlideTile(id) {
    const tile = glidingCells.get(id);
    if (!tile) return;
    if (tile.el && tile.el.parentNode) tile.el.parentNode.removeChild(tile.el);
    glidingCells.delete(id);
  }

  function clearAllGlidingCells() {
    for (const id of Array.from(glidingCells.keys())) {
      finalizeGlideTile(id);
    }
  }

  function applyGlideTileStyle(tile) {
    const remDist = Math.hypot(tile.x.target - tile.x.x, tile.y.target - tile.y.y);
    const speed = Math.hypot(tile.x.v, tile.y.v);
    const flight = Math.min(1, remDist / 26 + speed / 620);

    const sc = 1 + flight * 0.015;
    const rotZ = Math.max(-1.6, Math.min(1.6, tile.x.v * 0.0022)) * flight;
    const drawW = Math.max(10, tile.w.x - 1 * (1 - flight));
    const drawH = Math.max(10, tile.h.x - 1 * (1 - flight));

    tile.el.style.width = `${drawW.toFixed(2)}px`;
    tile.el.style.height = `${drawH.toFixed(2)}px`;
    tile.el.style.transform = `translate3d(${tile.x.x.toFixed(2)}px, ${tile.y.x.toFixed(2)}px, 0) scale(${sc.toFixed(4)}) rotate(${rotZ.toFixed(2)}deg)`;

    if (flight > 0.025) {
      const a1 = ((tile.isDark ? 0.24 : 0.095) * flight).toFixed(3);
      const a2 = ((tile.isDark ? 0.14 : 0.055) * flight).toFixed(3);
      const bA = ((tile.isDark ? 0.24 : 0.14) * flight).toFixed(3);
      const bCol = tile.isDark ? `rgba(255,255,255,${bA})` : `rgba(24,24,24,${bA})`;
      tile.el.style.boxShadow = `0 ${(8 * flight).toFixed(1)}px ${(20 * flight).toFixed(1)}px rgba(0, 0, 0, ${a1}), 0 ${(2 * flight).toFixed(1)}px ${(5 * flight).toFixed(1)}px rgba(0, 0, 0, ${a2}), inset 0 0 0 1px ${bCol}`;
    } else {
      tile.el.style.boxShadow = 'none';
    }
  }

  function setCellSwapPreview(nextRow, nextCol) {
    if (!strip || strip.type !== 'cell') return;
    const oR = strip.originRow;
    const oC = strip.originCol;
    const prevRow = strip.targetRow;
    const prevCol = strip.targetCol;
    if (nextRow === prevRow && nextCol === prevCol) return;

    const k = Math.max(210, PARAMS.springTension * CELL_PHOTO.kMult * 0.88);
    const d = criticalDamping(k, Math.max(0.84, CELL_PHOTO.zeta));
    const geo = strip.geo;

    // 1. Return any previously displaced cell smoothly back to its home slot
    if (prevRow !== oR || prevCol !== oC) {
      const prevId = `${prevRow}:${prevCol}`;
      const prevTile = glidingCells.get(prevId);
      const homeSlot = geo.cellSlots[prevRow] && geo.cellSlots[prevRow][prevCol];
      if (prevTile && homeSlot) {
        prevTile.returning = true;
        prevTile.destRow = prevRow;
        prevTile.destCol = prevCol;
        prevTile.x.setConfig(k, d);
        prevTile.y.setConfig(k, d);
        prevTile.w.setConfig(k, d);
        prevTile.h.setConfig(k, d);
        prevTile.x.target = homeSlot.x;
        prevTile.y.target = homeSlot.y;
        prevTile.w.target = homeSlot.width;
        prevTile.h.target = homeSlot.height;
      }
    }

    strip.targetRow = nextRow;
    strip.targetCol = nextCol;

    // 2. Glide newly displaced cell smoothly into origin slot
    const willSwap = nextRow !== oR || nextCol !== oC;
    if (willSwap) {
      const nextId = `${nextRow}:${nextCol}`;
      const originSlot = geo.cellSlots[oR] && geo.cellSlots[oR][oC];
      const nextSlot = geo.cellSlots[nextRow] && geo.cellSlots[nextRow][nextCol];
      const nextCellEl = geo.matrix[nextRow] && geo.matrix[nextRow][nextCol];

      if (originSlot && nextSlot && nextCellEl) {
        let tile = glidingCells.get(nextId);
        if (!tile) {
          const cs = getComputedStyle(nextCellEl);
          const el = document.createElement('div');
          el.className = 'ls-tbl-peel-glide-tile';
          el.style.background = strip.hostPaperBg;
          el.style.color = cs.color;
          el.style.fontFamily = cs.fontFamily;
          el.style.fontSize = cs.fontSize;
          el.style.fontWeight = cs.fontWeight;
          el.style.lineHeight = cs.lineHeight;
          el.style.padding = `${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`;
          el.style.textAlign = cs.textAlign;

          const span = document.createElement('span');
          span.className = 'ls-tbl-peel-glide-text';
          span.textContent = extractCellText(nextCellEl);
          el.appendChild(span);
          PaperRenderer.getGlideLayer().appendChild(el);

          tile = {
            id: nextId,
            el,
            isDark: strip.isDark,
            homeRow: nextRow,
            homeCol: nextCol,
            destRow: oR,
            destCol: oC,
            returning: false,
            x: new Spring(nextSlot.x, k, d),
            y: new Spring(nextSlot.y, k, d),
            w: new Spring(nextSlot.width, k, d),
            h: new Spring(nextSlot.height, k, d)
          };
          glidingCells.set(nextId, tile);
        } else {
          tile.returning = false;
          tile.destRow = oR;
          tile.destCol = oC;
          tile.x.setConfig(k, d);
          tile.y.setConfig(k, d);
          tile.w.setConfig(k, d);
          tile.h.setConfig(k, d);
        }

        tile.el.style.zIndex = String(++glideZCounter);
        tile.x.target = originSlot.x;
        tile.y.target = originSlot.y;
        tile.w.target = originSlot.width;
        tile.h.target = originSlot.height;
        applyGlideTileStyle(tile);
      }
    }

    applyBedClasses();
    Foley.flipBrush(strip.lastClientX || (strip.x.x + strip.width * 0.5), nextRow * 3 + nextCol);
  }

  function stepGlidingCells(dt) {
    let needsBedRefresh = false;
    for (const [id, tile] of Array.from(glidingCells.entries())) {
      tile.x.step(dt);
      tile.y.step(dt);
      tile.w.step(dt);
      tile.h.step(dt);
      applyGlideTileStyle(tile);

      const settled =
        tile.x.isSettled(0.25, 0.8) &&
        tile.y.isSettled(0.25, 0.8) &&
        tile.w.isSettled(0.25, 0.8) &&
        tile.h.isSettled(0.25, 0.8);

      if (settled && tile.returning) {
        finalizeGlideTile(id);
        needsBedRefresh = true;
      }
    }
    if (needsBedRefresh) applyBedClasses();
  }

  /* ------------------------------------------------------------------------
     8. STRIP LIFECYCLE, LIVE FLIP SPRINGS & ZERO-FLICKER COMMIT
     ------------------------------------------------------------------------ */
  function readCellMeta(cell, isDark, hostPaperBg) {
    const cs = getComputedStyle(cell);
    const textEl = cell.querySelector('[data-tbl-cell-text]') || cell;
    const tcs = getComputedStyle(textEl);
    const fontSize = parseFloat(tcs.fontSize) || 11.5;
    return {
      isDark,
      bg: hostPaperBg,
      color: tcs.color || (isDark ? '#f4f4f6' : '#181818'),
      font: `${tcs.fontWeight || '400'} ${fontSize}px ${tcs.fontFamily || 'Inter, sans-serif'}`,
      fontSize,
      lineH: parseFloat(tcs.lineHeight) || fontSize * 1.35,
      padL: parseFloat(cs.paddingLeft) || 6,
      padR: parseFloat(cs.paddingRight) || 6,
      padT: parseFloat(cs.paddingTop) || 4,
      padB: parseFloat(cs.paddingBottom) || 4,
      align: tcs.textAlign || 'left',
      vAlign: cs.verticalAlign || 'top',
      text: extractCellText(cell)
    };
  }

  function createStripState(geo, type, index, edge, grabU, slot, colIdx = 0) {
    const k = type === 'cell' ? PARAMS.springTension * CELL_PHOTO.kMult : PARAMS.springTension;
    const zeta = type === 'cell' ? CELL_PHOTO.zeta : 0.84;
    const d = criticalDamping(k, zeta);
    const isDark = isTableDark(geo.wrap);
    const hostNode = geo.wrap.closest('.node');
    const hostPaperBg = resolveOpaqueBg(hostNode || geo.wrap, isDark ? '#1d1f24' : '#ffffff');

    PaperRenderer.mountStrip(geo, type, index, edge, slot, colIdx);

    const cellEl = type === 'cell' ? (geo.matrix[index] && geo.matrix[index][colIdx]) : null;
    const minIdx = type === 'row' ? geo.minDataRow : 0;
    const maxIdx = type === 'row' ? geo.rowCount - 1 : geo.colCount - 1;
    const origSlots = type === 'row' ? geo.rowSlots : geo.colSlots;

    return {
      wrap: geo.wrap,
      nodeId: geo.wrap.dataset.miniTable,
      tableKey: geo.wrap.dataset.tableKey || 'table',
      geo,
      isDark,
      hostPaperBg,
      type,
      origIdx: index,
      targetIdx: index,
      minIdx,
      maxIdx,
      origSlots,
      flipSprings: new Map(),
      originRow: type === 'cell' ? index : -1,
      originCol: type === 'cell' ? colIdx : -1,
      targetRow: type === 'cell' ? index : -1,
      targetCol: type === 'cell' ? colIdx : -1,
      cellMeta: cellEl ? readCellMeta(cellEl, isDark, hostPaperBg) : null,
      hasCellItems: Boolean(cellEl && cellEl.classList.contains('has-cell-items')),
      edge,
      grabU,
      width: slot.width,
      height: slot.height,
      lastTexW: slot.width,
      lastTexH: slot.height,
      phase: 'IDLE',
      pointerId: null,
      startClientX: 0,
      startClientY: 0,
      lastClientX: 0,
      lastClientY: 0,
      grabOffsetX: 0,
      grabOffsetY: 0,
      dx: 0,
      dy: 0,
      velX: 0,
      velY: 0,
      prevDepth: 0,
      settleSoundPlayed: false,
      pendingCommit: null,
      x: new Spring(slot.x, k, d),
      y: new Spring(slot.y, k, d),
      peelDepth: new Spring(0, k * 1.05, criticalDamping(k * 1.05, 0.88)),
      cellHover: new Spring(0, 235, criticalDamping(235, 0.96)),
      hoverU: new Spring(0.5, 220, 26),
      hoverV: new Spring(0.5, 220, 26),
      renderW: new Spring(slot.width, k, criticalDamping(k, 0.9)),
      renderH: new Spring(slot.height, k, criticalDamping(k, 0.9)),
      lift: new Spring(0, k, d),
      angleDeg: new Spring(0, k * 0.9, criticalDamping(k * 0.9, 0.85)),
      rotX: new Spring(0, 220, 22),
      rotY: new Spring(0, 220, 22),
      rotZ: new Spring(0, 220, 22)
    };
  }

  function updateFlipTargets(s) {
    if (!s || (s.type !== 'row' && s.type !== 'col')) return;
    const { projected } = computeFlipProjectedLayout(s.origSlots, s.minIdx, s.maxIdx, s.origIdx, s.targetIdx);
    const k = Math.max(220, PARAMS.springTension * 0.92);
    const d = criticalDamping(k, 0.88);

    for (let i = s.minIdx; i <= s.maxIdx; i++) {
      if (i === s.origIdx) continue;
      const delta = projected[i].start - s.origSlots[i].start;
      let sp = s.flipSprings.get(i);
      if (!sp) {
        sp = new Spring(0, k, d);
        s.flipSprings.set(i, sp);
      } else {
        sp.setConfig(k, d);
      }
      sp.target = delta;
    }
  }

  function stepFlipSprings(s, dt) {
    if (!s || !s.flipSprings.size || !s.geo || !s.geo.table.isConnected) return;
    const { matrix } = s.geo;
    const isRow = s.type === 'row';

    for (const [idx, sp] of s.flipSprings.entries()) {
      const val = sp.step(dt);
      const tf = Math.abs(val) < 0.05 && Math.abs(sp.v) < 0.1 && Math.abs(sp.target) < 0.05
        ? ''
        : (isRow ? `translate3d(0, ${val.toFixed(2)}px, 0)` : `translate3d(${val.toFixed(2)}px, 0, 0)`);

      if (isRow) {
        const row = matrix[idx] || [];
        for (let c = 0; c < row.length; c++) {
          row[c].classList.add('is-peel-sliding');
          row[c].style.transform = tf;
        }
      } else {
        for (let r = 0; r < matrix.length; r++) {
          const cell = matrix[r] && matrix[r][idx];
          if (cell) {
            cell.classList.add('is-peel-sliding');
            cell.style.transform = tf;
          }
        }
      }
    }
  }

  function getStripTargetLandingCoords(s) {
    if (!s || !s.geo) return null;
    if (s.type === 'cell') {
      return s.geo.cellSlots[s.targetRow] && s.geo.cellSlots[s.targetRow][s.targetCol];
    }
    const { projected } = computeFlipProjectedLayout(s.origSlots, s.minIdx, s.maxIdx, s.origIdx, s.targetIdx);
    const p = projected[s.origIdx];
    if (!p) return null;
    if (s.type === 'row') {
      return { x: s.geo.tblRect.left, y: p.start, width: s.width, height: s.height };
    }
    return { x: p.start, y: s.geo.tblRect.top, width: s.width, height: s.height };
  }

  function commitPendingMutation(s) {
    if (!s || !s.pendingCommit) return;
    const cmd = s.pendingCommit;
    s.pendingCommit = null;
    if (typeof mutateCardTable !== 'function') return;

    if (cmd.action === 'reorder-row' && cmd.from !== cmd.to) {
      mutateCardTable(cmd.nodeId, cmd.tableKey, 'reorder-row', { from: cmd.from, to: cmd.to });
      if (typeof tableCtrl !== 'undefined' && tableCtrl && tableCtrl.enteredNodeId === cmd.nodeId) {
        tableCtrl.sel = { type: 'row', row: cmd.to };
        if (typeof syncAllTableOverlays === 'function') syncAllTableOverlays();
      }
    } else if (cmd.action === 'reorder-col' && cmd.from !== cmd.to) {
      mutateCardTable(cmd.nodeId, cmd.tableKey, 'reorder-col', { from: cmd.from, to: cmd.to });
      if (typeof tableCtrl !== 'undefined' && tableCtrl && tableCtrl.enteredNodeId === cmd.nodeId) {
        tableCtrl.sel = { type: 'col', col: cmd.to };
        if (typeof syncAllTableOverlays === 'function') syncAllTableOverlays();
      }
    } else if (cmd.action === 'swap-cells' && (cmd.r0 !== cmd.r1 || cmd.c0 !== cmd.c1)) {
      mutateCardTable(cmd.nodeId, cmd.tableKey, 'swap-cells', { r0: cmd.r0, c0: cmd.c0, r1: cmd.r1, c1: cmd.c1 });
      if (typeof tableCtrl !== 'undefined' && tableCtrl && tableCtrl.enteredNodeId === cmd.nodeId) {
        tableCtrl.sel = { type: 'range', r0: cmd.r1, c0: cmd.c1, r1: cmd.r1, c1: cmd.c1 };
        if (typeof syncAllTableOverlays === 'function') syncAllTableOverlays();
      }
    }
  }

  function destroyStrip(commitIfPending = false) {
    const s = strip;
    strip = null;
    Foley.setPeelFriction(0);
    document.body.classList.remove('ls-peel-grab', 'ls-peel-grabbing');
    clearAllGlidingCells();
    if (s) {
      clearTableVisualState(s);
      if (commitIfPending && s.pendingCommit) {
        commitPendingMutation(s);
      }
    }
    PaperRenderer.unmountStrip();
  }

  /* ------------------------------------------------------------------------
     9. DIRECTIONAL PEEL KINEMATICS
     ------------------------------------------------------------------------ */
  function computeDirectionalAngle(type, edge, grabU, dx, dy, hasDrag) {
    const isRow = type === 'row';
    const bias = PARAMS.angleGrabBias / 100;
    const grabAngle = (0.5 - grabU) * 2 * 42;
    let dragAngle = 0;
    if (hasDrag && Math.hypot(dx, dy) > 2) {
      dragAngle = isRow
        ? Math.atan2(dy, Math.max(8, Math.abs(dx))) * (180 / Math.PI)
        : Math.atan2(dx, Math.max(8, Math.abs(dy))) * (180 / Math.PI);
      dragAngle = Math.max(-46, Math.min(46, dragAngle));
    }
    const rawAngle = hasDrag ? grabAngle * 0.58 + dragAngle * 0.42 : grabAngle * 0.72;
    return Math.max(-45, Math.min(45, rawAngle * bias));
  }

  /* ------------------------------------------------------------------------
     10. ANIMATION LOOP (Auto-stops cleanly when idle to save CPU/GPU)
     ------------------------------------------------------------------------ */
  function ensureLoop() {
    if (rafRunning) return;
    rafRunning = true;
    lastTime = performance.now();
    requestAnimationFrame(tick);
  }

  function tick(now) {
    const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    stepGlidingCells(dt);

    if (strip) {
      const s = strip;

      // Safety: if DOM table was removed/re-rendered out from under us, abort cleanly
      if (!s.wrap || !s.wrap.isConnected || !s.geo.table.isConnected) {
        destroyStrip(false);
        rafRunning = false;
        return;
      }

      // Step neighbor FLIP springs during row/col drag or settle
      if (s.flipSprings.size) {
        stepFlipSprings(s, dt);
      }

      if (s.phase === 'SETTLING') {
        const land = getStripTargetLandingCoords(s);
        if (land) {
          s.x.target = land.x;
          s.y.target = land.y;
          if (s.type === 'cell') {
            s.renderW.target = land.width;
            s.renderH.target = land.height;
          }
        }
      }

      if (s.phase === 'FLOATING') {
        s.rotX.target *= Math.pow(0.03, dt);
        s.rotY.target *= Math.pow(0.03, dt);
        s.rotZ.target *= Math.pow(0.03, dt);
      }

      s.velX *= Math.pow(0.008, dt);
      s.velY *= Math.pow(0.008, dt);

      s.x.step(dt);
      s.y.step(dt);
      s.peelDepth.step(dt);
      s.cellHover.step(dt);
      s.hoverU.step(dt);
      s.hoverV.step(dt);
      s.renderW.step(dt);
      s.renderH.step(dt);
      s.lift.step(dt);
      s.angleDeg.step(dt);
      s.rotX.step(dt);
      s.rotY.step(dt);
      s.rotZ.step(dt);

      if (s.phase === 'PEELING' && dt > 0) {
        const pxPerSec = Math.abs(s.peelDepth.x - s.prevDepth) / dt;
        const peelX = Number.isFinite(s.lastClientX) ? s.lastClientX : (s.x.x + s.width * 0.5);
        Foley.setPeelFriction(pxPerSec, peelX);
      } else {
        Foley.setPeelFriction(0);
      }
      s.prevDepth = s.peelDepth.x;

      PaperRenderer.render(s);

      if (s.phase === 'SETTLING' && !s.settleSoundPlayed && s.lift.x < 0.16 && s.peelDepth.x < 2 && s.cellHover.x < 0.16) {
        s.settleSoundPlayed = true;
        const landX = Number.isFinite(s.x.x) ? s.x.x + s.width * 0.5 : s.lastClientX;
        Foley.pressSettle(landX);
      }

      if (
        s.phase === 'IDLE' &&
        s.peelDepth.target === 0 &&
        s.cellHover.target === 0 &&
        s.peelDepth.isSettled(0.08, 0.2) &&
        s.cellHover.isSettled(0.01, 0.02)
      ) {
        destroyStrip(false);
      } else if (
        s.phase === 'SETTLING' &&
        s.x.isSettled(0.3, 0.6) &&
        s.y.isSettled(0.3, 0.6) &&
        s.lift.isSettled(0.01, 0.02) &&
        s.peelDepth.isSettled(0.12, 0.25) &&
        s.cellHover.isSettled(0.012, 0.025) &&
        s.renderW.isSettled(0.3, 0.6) &&
        s.renderH.isSettled(0.3, 0.6) &&
        s.rotX.isSettled(0.12, 0.5) &&
        s.rotY.isSettled(0.12, 0.5)
      ) {
        // Also ensure neighbor FLIP springs have settled before invisible DOM handoff
        let flipDone = true;
        for (const sp of s.flipSprings.values()) {
          if (!sp.isSettled(0.4, 1.0)) { flipDone = false; break; }
        }
        if (flipDone) {
          destroyStrip(true);
        }
      }
    }

    if (strip || glidingCells.size) {
      requestAnimationFrame(tick);
    } else {
      rafRunning = false;
    }
  }

  /* ------------------------------------------------------------------------
     11. GLOBAL POINTER & KEYBOARD EVENT COORDINATION
     ------------------------------------------------------------------------ */
  function beginActivePeel(e, hit) {
    // If a previous settle was still flying in, commit it immediately first so no reorder is ever lost
    if (strip && strip.phase === 'SETTLING') {
      destroyStrip(true);
    }
    const freshGeo = measureTableGeometry(hit.wrap);
    if (!freshGeo) return false;
    const slot = hit.type === 'row' ? freshGeo.rowSlots[hit.index] : freshGeo.colSlots[hit.index];
    if (!slot) return false;

    if (strip && (strip.wrap !== hit.wrap || strip.type !== hit.type || strip.origIdx !== hit.index || strip.edge !== hit.edge)) {
      destroyStrip(false);
    }
    if (!strip) {
      strip = createStripState(freshGeo, hit.type, hit.index, hit.edge, hit.grabU, slot);
      PaperRenderer.render(strip);
    }

    if (typeof exitCellEditMode === 'function') exitCellEditMode();
    if (typeof clearPickupDepth === 'function') clearPickupDepth(true);

    strip.phase = 'PEELING';
    strip.pointerId = e.pointerId;
    strip.grabU = hit.grabU;
    strip.startClientX = e.clientX;
    strip.startClientY = e.clientY;
    strip.lastClientX = e.clientX;
    strip.lastClientY = e.clientY;
    strip.dx = 0;
    strip.dy = 0;
    strip.velX = 0;
    strip.velY = 0;
    strip.settleSoundPlayed = false;
    strip.grabOffsetX = e.clientX - slot.x;
    strip.grabOffsetY = e.clientY - slot.y;

    document.body.classList.remove('ls-peel-grab');
    document.body.classList.add('ls-peel-grabbing');
    applyBedClasses();
    ensureLoop();
    return true;
  }

  function beginCellHold(e, hit) {
    if (strip && strip.phase === 'SETTLING') {
      destroyStrip(true);
    }
    const freshGeo = measureTableGeometry(hit.wrap);
    if (!freshGeo || !freshGeo.cellSlots[hit.rowIdx] || !freshGeo.cellSlots[hit.rowIdx][hit.colIdx]) return false;
    const slot = freshGeo.cellSlots[hit.rowIdx][hit.colIdx];

    if (strip && (strip.wrap !== hit.wrap || strip.type !== 'cell' || strip.originRow !== hit.rowIdx || strip.originCol !== hit.colIdx)) {
      destroyStrip(false);
    }
    if (!strip) {
      strip = createStripState(freshGeo, 'cell', hit.rowIdx, 'cell', hit.u, slot, hit.colIdx);
      strip.hoverU.snap(hit.u);
      strip.hoverV.snap(hit.v);
      PaperRenderer.render(strip);
    }

    if (typeof window.clearSelectedTableCellItem === 'function') window.clearSelectedTableCellItem();

    strip.phase = 'CELL_HOLD';
    strip.pointerId = e.pointerId;
    strip.cellHover.target = 1;
    strip.startClientX = e.clientX;
    strip.startClientY = e.clientY;
    strip.lastClientX = e.clientX;
    strip.lastClientY = e.clientY;
    strip.dx = 0;
    strip.dy = 0;
    strip.velX = 0;
    strip.velY = 0;
    strip.originRow = hit.rowIdx;
    strip.originCol = hit.colIdx;
    strip.targetRow = hit.rowIdx;
    strip.targetCol = hit.colIdx;
    strip.settleSoundPlayed = false;
    strip.grabOffsetX = e.clientX - slot.x;
    strip.grabOffsetY = e.clientY - slot.y;

    document.body.classList.remove('ls-peel-grab');
    document.body.classList.add('ls-peel-grabbing');
    applyBedClasses();
    ensureLoop();
    return true;
  }

  function startImmediateDrag(e, wrap, type, index) {
    if (!wrap || (type !== 'row' && type !== 'col')) return false;
    if (strip && strip.phase === 'SETTLING') destroyStrip(true);
    else if (strip) destroyStrip(false);

    const geo = measureTableGeometry(wrap);
    if (!geo) return false;
    if (type === 'row' && (index < geo.minDataRow || index >= geo.rowCount || geo.rowCount - geo.minDataRow < 2)) return false;
    if (type === 'col' && (index < 0 || index >= geo.colCount || geo.colCount < 2)) return false;

    const slot = type === 'row' ? geo.rowSlots[index] : geo.colSlots[index];
    const edge = type === 'row' ? 'left' : 'top';
    strip = createStripState(geo, type, index, edge, 0.5, slot);
    strip.phase = 'FLOATING';
    strip.pointerId = e.pointerId;
    strip.startClientX = e.clientX;
    strip.startClientY = e.clientY;
    strip.lastClientX = e.clientX;
    strip.lastClientY = e.clientY;
    strip.grabOffsetX = e.clientX - slot.x;
    strip.grabOffsetY = e.clientY - slot.y;
    strip.peelDepth.snap(0);
    strip.lift.target = 1;
    strip.lift.impulse(2.6);

    document.body.classList.remove('ls-peel-grab');
    document.body.classList.add('ls-peel-grabbing');
    applyBedClasses();
    Foley.unstickPop(e.clientX);
    PaperRenderer.render(strip);
    ensureLoop();
    return true;
  }

  function finishPointerInteraction(e, cancelled = false) {
    if (!strip || strip.phase === 'IDLE' || strip.phase === 'SETTLING') return;
    if (e && strip.pointerId !== null && e.pointerId !== undefined && e.pointerId !== strip.pointerId) return;

    document.body.classList.remove('ls-peel-grab', 'ls-peel-grabbing');

    // Quick click on a column header (top edge) without pulling -> select/edit that header cell
    if (strip.type === 'col' && strip.edge === 'top' && strip.phase === 'PEELING' && Math.hypot(strip.dx, strip.dy) < 5 && strip.geo.headerRow) {
      const wrap = strip.wrap;
      const c = strip.origIdx;
      const wasAlreadySelected =
        typeof tableCtrl !== 'undefined' &&
        tableCtrl &&
        tableCtrl.enteredNodeId === strip.nodeId &&
        tableCtrl.enteredTableKey === strip.tableKey &&
        tableCtrl.sel &&
        tableCtrl.sel.type === 'range' &&
        tableCtrl.sel.r0 === 0 &&
        tableCtrl.sel.c0 === c &&
        tableCtrl.sel.r1 === 0 &&
        tableCtrl.sel.c1 === c;

      destroyStrip(false);
      if (!cancelled && wrap && wrap.isConnected) {
        Foley.selectTick(e ? e.clientX : undefined);
        if (wasAlreadySelected && typeof beginTableCellEdit === 'function') {
          beginTableCellEdit(wrap, 0, c);
        } else if (typeof enterTableMode === 'function') {
          const cellEl = wrap.querySelector(`[data-table-cell][data-row="0"][data-col="${c}"]`);
          enterTableMode(wrap, cellEl);
        }
      }
      return;
    }

    // Quick click on cell without dragging -> select cell, or enter inline edit if already selected
    if (strip.type === 'cell' && strip.phase === 'CELL_HOLD') {
      const wrap = strip.wrap;
      const r = strip.originRow;
      const c = strip.originCol;
      const wasAlreadySelected =
        typeof tableCtrl !== 'undefined' &&
        tableCtrl &&
        tableCtrl.enteredNodeId === strip.nodeId &&
        tableCtrl.enteredTableKey === strip.tableKey &&
        tableCtrl.sel &&
        tableCtrl.sel.type === 'range' &&
        tableCtrl.sel.r0 === r &&
        tableCtrl.sel.c0 === c &&
        tableCtrl.sel.r1 === r &&
        tableCtrl.sel.c1 === c;

      destroyStrip(false);
      if (!cancelled && wrap && wrap.isConnected) {
        Foley.selectTick(e ? e.clientX : undefined);
        if (wasAlreadySelected && typeof beginTableCellEdit === 'function') {
          beginTableCellEdit(wrap, r, c);
        } else if (typeof enterTableMode === 'function') {
          const cellEl = wrap.querySelector(`[data-table-cell][data-row="${r}"][data-col="${c}"]`);
          enterTableMode(wrap, cellEl);
        }
      }
      return;
    }

    // Cancelled drag -> revert visual previews back to original slot
    if (cancelled) {
      if (strip.type === 'cell') {
        setCellSwapPreview(strip.originRow, strip.originCol);
      } else {
        strip.targetIdx = strip.origIdx;
        updateFlipTargets(strip);
      }
      strip.pendingCommit = null;
    } else if (strip.phase === 'FLOATING') {
      if (strip.type === 'cell' && (strip.originRow !== strip.targetRow || strip.originCol !== strip.targetCol)) {
        strip.pendingCommit = {
          action: 'swap-cells',
          nodeId: strip.nodeId,
          tableKey: strip.tableKey,
          r0: strip.originRow,
          c0: strip.originCol,
          r1: strip.targetRow,
          c1: strip.targetCol
        };
      } else if (strip.type === 'row' && strip.origIdx !== strip.targetIdx) {
        strip.pendingCommit = {
          action: 'reorder-row',
          nodeId: strip.nodeId,
          tableKey: strip.tableKey,
          from: strip.origIdx,
          to: strip.targetIdx
        };
      } else if (strip.type === 'col' && strip.origIdx !== strip.targetIdx) {
        strip.pendingCommit = {
          action: 'reorder-col',
          nodeId: strip.nodeId,
          tableKey: strip.tableKey,
          from: strip.origIdx,
          to: strip.targetIdx
        };
      }
    }

    strip.pointerId = null;
    strip.phase = 'SETTLING';
    strip.peelDepth.target = 0;
    strip.cellHover.target = 0;
    strip.lift.target = 0;
    strip.rotX.target = 0;
    strip.rotY.target = 0;
    strip.rotZ.target = 0;

    const land = getStripTargetLandingCoords(strip);
    if (land) {
      strip.x.target = land.x;
      strip.y.target = land.y;
      if (strip.type === 'cell') {
        strip.renderW.target = land.width;
        strip.renderH.target = land.height;
      }
    }

    applyBedClasses();
    ensureLoop();
  }

  // Capture-phase pointerdown intercepts edge peel & entered cell pickup before canvas drag
  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    if (e.altKey || e.shiftKey || e.metaKey || e.ctrlKey) return;
    if (isAppBusy()) return;

    // 1. Row/Column outer edge grab zones take top priority
    const edgeHit = hitTestEdgeGrabZone(e.clientX, e.clientY, e.target);
    if (edgeHit) {
      if (beginActivePeel(e, edgeHit)) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    // 2. Entered/drilled whole-cell Photo Paper pickup & swap
    const cellHit = hitTestSwappableCell(e.clientX, e.clientY, e.target);
    if (cellHit) {
      if (beginCellHold(e, cellHit)) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
  }, true);

  window.addEventListener('pointermove', (e) => {
    // Active peel / cell-hold / floating drag
    if (strip && (strip.phase === 'PEELING' || strip.phase === 'CELL_HOLD' || strip.phase === 'FLOATING')) {
      if (strip.pointerId !== null && e.pointerId !== strip.pointerId) return;
      const s = strip;
      const dx = e.clientX - s.startClientX;
      const dy = e.clientY - s.startClientY;
      const vx = e.clientX - s.lastClientX;
      const vy = e.clientY - s.lastClientY;
      s.lastClientX = e.clientX;
      s.lastClientY = e.clientY;
      s.dx = dx;
      s.dy = dy;
      s.velX = s.velX * 0.45 + vx * 0.55;
      s.velY = s.velY * 0.45 + vy * 0.55;

      // Cell hold -> detach into floating carry once moved >= 5px
      if (s.phase === 'CELL_HOLD') {
        if (Math.hypot(dx, dy) >= 5) {
          s.phase = 'FLOATING';
          s.cellHover.target = 1;
          s.lift.target = 1;
          s.lift.impulse(2.2);
          s.x.target = e.clientX - s.grabOffsetX;
          s.y.target = e.clientY - s.grabOffsetY;
          applyBedClasses();
          Foley.unstickPop(e.clientX);
          ensureLoop();
        }
        return;
      }

      if (s.phase === 'PEELING') {
        const pullMag = Math.hypot(dx, dy);
        const progress = Math.min(1, pullMag / Math.max(1, PARAMS.detachDistance));
        const resistance = Math.pow(progress, 0.55 + PARAMS.peelStiffness * 0.7);
        s.peelDepth.target = resistance * PARAMS.maxPeelDepth;
        s.angleDeg.target = computeDirectionalAngle(s.type, s.edge, s.grabU, dx, dy, true);

        if (pullMag >= PARAMS.detachDistance) {
          s.phase = 'FLOATING';
          s.peelDepth.target = 0;
          s.lift.target = 1;
          s.lift.impulse(2.8);
          s.x.target = e.clientX - s.grabOffsetX;
          s.y.target = e.clientY - s.grabOffsetY;
          applyBedClasses();
          Foley.unstickPop(e.clientX);
        }
        ensureLoop();
        return;
      }

      if (s.phase === 'FLOATING') {
        const targetX = e.clientX - s.grabOffsetX;
        const targetY = e.clientY - s.grabOffsetY;
        s.x.target = targetX;
        s.y.target = targetY;

        const tiltMult = s.type === 'cell' ? 0.72 : 0.55;
        s.rotX.target = Math.max(-12, Math.min(12, -vy * tiltMult));
        s.rotY.target = Math.max(-12, Math.min(12, vx * tiltMult));
        s.rotZ.target = Math.max(-4.5, Math.min(4.5, vx * 0.18));

        if (s.type === 'cell') {
          const curHit = hitTestStaticCell(s.geo, e.clientX, e.clientY, 0);
          if (curHit && curHit.rowIdx === s.targetRow && curHit.colIdx === s.targetCol) {
            return;
          }
          const insetHit = hitTestStaticCell(s.geo, e.clientX, e.clientY, 5);
          if (insetHit) {
            setCellSwapPreview(insetHit.rowIdx, insetHit.colIdx);
          } else if (!isInsideStaticDataGrid(s.geo, e.clientX, e.clientY, 12)) {
            setCellSwapPreview(s.originRow, s.originCol);
          }
          ensureLoop();
          return;
        }

        // Glitch-free symmetric midpoint + hysteresis FLIP reorder
        const stripMid = s.type === 'row'
          ? targetY + s.height * 0.5
          : targetX + s.width * 0.5;
        const nextIdx = computeFlipTarget(s.origSlots, s.minIdx, s.maxIdx, s.origIdx, s.targetIdx, stripMid);
        if (nextIdx !== s.targetIdx) {
          s.targetIdx = nextIdx;
          updateFlipTargets(s);
          Foley.flipBrush(e.clientX, nextIdx);
        }
        ensureLoop();
        return;
      }
      return;
    }

    // Idle hover cues (Edge Hover Lip & Whole-Cell Hover Pickup)
    if (e.pointerType === 'touch' || e.buttons !== 0 || isAppBusy()) {
      if (strip && strip.phase === 'IDLE') {
        strip.peelDepth.target = 0;
        strip.cellHover.target = 0;
        document.body.classList.remove('ls-peel-grab');
        ensureLoop();
      }
      return;
    }
    if (strip && strip.phase === 'SETTLING') return;

    const edgeHit = hitTestEdgeGrabZone(e.clientX, e.clientY, e.target);
    if (edgeHit) {
      document.body.classList.add('ls-peel-grab');
      if (typeof clearPickupDepth === 'function') clearPickupDepth(true);
      const needsNew =
        !strip ||
        strip.wrap !== edgeHit.wrap ||
        strip.type !== edgeHit.type ||
        strip.origIdx !== edgeHit.index ||
        strip.edge !== edgeHit.edge;

      if (needsNew) {
        if (strip) destroyStrip(false);
        strip = createStripState(edgeHit.geo, edgeHit.type, edgeHit.index, edgeHit.edge, edgeHit.grabU, edgeHit.slot);
        applyBedClasses();
        PaperRenderer.render(strip);
        Foley.hoverTouch(e.clientX, 0.58);
      } else {
        // Keep idle hover lip aligned with live viewport position
        strip.x.snap(edgeHit.slot.x);
        strip.y.snap(edgeHit.slot.y);
      }

      strip.grabU = edgeHit.grabU;
      strip.angleDeg.target = computeDirectionalAngle(edgeHit.type, edgeHit.edge, edgeHit.grabU, 0, 0, false);
      strip.peelDepth.target = Math.min(10.5, PARAMS.maxPeelDepth * 0.28);
      ensureLoop();
      return;
    }

    const cellHit = hitTestSwappableCell(e.clientX, e.clientY, e.target);
    if (cellHit) {
      activateCellHover(cellHit);
      return;
    }

    document.body.classList.remove('ls-peel-grab');
    if (strip && strip.phase === 'IDLE') {
      strip.peelDepth.target = 0;
      strip.cellHover.target = 0;
      ensureLoop();
    }
  });

  function activateCellHover(cellHit) {
    document.body.classList.add('ls-peel-grab');
    const needsNew =
      !strip ||
      strip.wrap !== cellHit.wrap ||
      strip.type !== 'cell' ||
      strip.originRow !== cellHit.rowIdx ||
      strip.originCol !== cellHit.colIdx;

    if (needsNew) {
      if (strip) destroyStrip(false);
      strip = createStripState(cellHit.geo, 'cell', cellHit.rowIdx, 'cell', cellHit.u, cellHit.slot, cellHit.colIdx);
      strip.hoverU.snap(cellHit.u);
      strip.hoverV.snap(cellHit.v);
      applyBedClasses();
      PaperRenderer.render(strip);
      Foley.hoverTouch(cellHit.slot.x + cellHit.u * cellHit.slot.width, 0.44);
    } else {
      strip.x.snap(cellHit.slot.x);
      strip.y.snap(cellHit.slot.y);
    }

    strip.hoverU.target = cellHit.u;
    strip.hoverV.target = cellHit.v;
    strip.cellHover.target = 0.78;
    ensureLoop();
  }

  function syncHoverFromPickup(block, clientX, clientY) {
    if (isAppBusy()) return;
    if (strip && strip.phase !== 'IDLE') return;
    if (!block || !block.matches || !block.matches('td[data-table-cell]')) {
      if (strip && strip.phase === 'IDLE' && strip.type === 'cell') {
        strip.cellHover.target = 0;
        document.body.classList.remove('ls-peel-grab');
        ensureLoop();
      }
      return;
    }
    const r = block.getBoundingClientRect();
    const px = Number.isFinite(clientX) ? clientX : (r.left + r.width * 0.5);
    const py = Number.isFinite(clientY) ? clientY : (r.top + r.height * 0.5);
    // Do not override an active edge hover lip
    if (hitTestEdgeGrabZone(px, py, block)) return;
    const cellHit = hitTestSwappableCell(px, py, block);
    if (cellHit) activateCellHover(cellHit);
  }

  window.addEventListener('pointerup', (e) => {
    finishPointerInteraction(e, false);
  }, true);

  window.addEventListener('pointercancel', (e) => {
    finishPointerInteraction(e, true);
  }, true);

  window.addEventListener('blur', () => {
    if (strip && strip.phase !== 'IDLE') {
      finishPointerInteraction(null, true);
    } else if (strip) {
      destroyStrip(false);
    }
  });

  window.addEventListener('wheel', () => {
    // Clear idle hover lip during canvas zoom/scroll so it stays crisp
    if (strip && strip.phase === 'IDLE') {
      destroyStrip(false);
    }
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && strip && (strip.phase === 'PEELING' || strip.phase === 'FLOATING' || strip.phase === 'CELL_HOLD')) {
      e.preventDefault();
      e.stopPropagation();
      finishPointerInteraction(null, true);
    }
  }, true);

  /* ------------------------------------------------------------------------
     12. PUBLIC COORDINATION API
     ------------------------------------------------------------------------ */
  window.TablePeel = {
    params: PARAMS,
    isActive: () => Boolean(strip && strip.phase !== 'IDLE'),
    isHovering: () => Boolean(strip && strip.phase === 'IDLE'),
    isEdgeHovering: () => Boolean(strip && strip.phase === 'IDLE' && strip.type !== 'cell'),
    syncHoverFromPickup,
    cancel: () => {
      if (strip && strip.phase !== 'IDLE' && strip.phase !== 'SETTLING') {
        finishPointerInteraction(null, true);
      } else if (strip) {
        destroyStrip(false);
      }
    },
    startImmediateDrag,
    playHoverTouch: (clientX, intensity) => Foley.hoverTouch(clientX, intensity),
    playLineTick: (clientX) => Foley.lineTick(clientX),
    playResizeStep: (clientX, shift) => Foley.resizeStep(clientX, shift),
    playPressSettle: (clientX) => Foley.pressSettle(clientX),
    // Exposed pure helpers for automated verification
    _computeFlipTarget: computeFlipTarget,
    _computeFlipLayout: computeFlipProjectedLayout
  };
})();

/**
 * TideMark Shift — Interactive Hero Puzzle-to-Order Animation (~11 KB)
 * Zero dependencies · HiDPI Canvas 2D · Mouse hover physics · prefers-reduced-motion
 *
 * Usage:
 *   <div id="tidemark-hero-puzzle"></div>
 *   <script src="./tidemark-hero-puzzle.js"></script>
 *   <script>window.mountTideMarkHero('#tidemark-hero-puzzle');</script>
 */
(function (global) {
  'use strict';

  const PALETTE = {
    ADMIN: { bg: '#fdf4db', fg: '#634300', bd: '#f3dda2', sub: '07–15' },
    AM:    { bg: '#e3effa', fg: '#214b6f', bd: '#b8d7f2', sub: '07–15' },
    PM:    { bg: '#e7e4fa', fg: '#433568', bd: '#d6d0f7', sub: '15–23' },
    GY:    { bg: '#e1e6f5', fg: '#313b6c', bd: '#c9d3ee', sub: '23–07' },
    MID:   { bg: '#def0ed', fg: '#1f514c', bd: '#bce3dc', sub: '11–19' },
    VAC:   { bg: '#e9eeff', fg: '#294ed1', bd: '#c3d2fc', sub: 'Hard OFF' },
    OFF:   { bg: '#f1f5f9', fg: '#64748b', bd: '#e2e8f0', sub: 'Rest' },
    SICK:  { bg: '#fef2f2', fg: '#b91c1c', bd: '#fecaca', sub: 'Force OFF' },
    ERR:   { bg: '#fef2f2', fg: '#b91c1c', bd: '#fecaca', sub: 'Clopen' },
  };

  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const STAFF = [
    { name: 'Elena R.',  role: 'Duty Mgr',    shifts: ['ADMIN','ADMIN','ADMIN','OFF','OFF','ADMIN','ADMIN'] },
    { name: 'Marcus T.', role: 'Front Desk',  shifts: ['PM','PM','OFF','OFF','PM','PM','PM'] },
    { name: 'Sarah M.',  role: 'Front Desk',  shifts: ['AM','AM','AM','OFF','VAC','VAC','VAC'] },
    { name: 'Devon P.',  role: 'Night Audit', shifts: ['GY','GY','GY','GY','OFF','OFF','GY'] },
    { name: 'Chloe L.',  role: 'Bell / FD',   shifts: ['MID','MID','OFF','AM','AM','OFF','MID'] },
  ];

  const CHAOS_TYPES = ['AM', 'PM', 'GY', 'MID', 'ADMIN', 'ERR'];

  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const remap = (t, a, b) => clamp((t - a) / (b - a));
  const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
  const easeInOutCubic = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOutBack = x => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  function mountTideMarkHero(target, options = {}) {
    const root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root) return null;

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    root.innerHTML = `
      <div class="tm-hp-card">
        <div class="tm-hp-header">
          <div class="tm-hp-brand">
            <span class="tm-hp-logo" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none"><path d="M5 12c7-8 19-8 26-3M5 20c7-8 19-8 26-3M5 28c7-8 19-8 26-3" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>
            </span>
            <span>TideMark</span>
            <span class="tm-hp-badge">OR-TOOLS CP-SAT</span>
          </div>
          <div class="tm-hp-telemetry">
            <span class="tm-hp-stat">Evaluated <strong data-tm="eval">0</strong></span>
            <span class="tm-hp-stat" data-tm="score-wrap">Score <strong data-tm="score">—</strong></span>
          </div>
        </div>
        <div class="tm-hp-stage">
          <canvas class="tm-hp-canvas" aria-label="Interactive TideMark Shift constraint solver visualization"></canvas>
        </div>
        <div class="tm-hp-footer">
          <div class="tm-hp-status" data-tm="status">Evaluating weekly shift permutations…</div>
          <div class="tm-hp-controls">
            <button type="button" class="tm-hp-btn" data-tm="sim-btn">Simulate Fri PM Sick Call</button>
            <button type="button" class="tm-hp-btn is-primary" data-tm="replay-btn">Scramble &amp; Re-Solve</button>
          </div>
        </div>
      </div>
    `;

    const canvas = root.querySelector('.tm-hp-canvas');
    const ctx = canvas.getContext('2d');
    const elEval = root.querySelector('[data-tm="eval"]');
    const elScore = root.querySelector('[data-tm="score"]');
    const elScoreWrap = root.querySelector('[data-tm="score-wrap"]');
    const elStatus = root.querySelector('[data-tm="status"]');
    const btnSim = root.querySelector('[data-tm="sim-btn"]');
    const btnReplay = root.querySelector('[data-tm="replay-btn"]');

    let width = 960;
    let height = 528;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // State
    let startTime = null;
    let simActive = false;
    let simStart = 0;
    let rafId = null;
    let isVisible = true;
    const pointer = { x: -9999, y: -9999, active: false };

    // Deterministic particles: 145 background chaos tiles + 35 roster cells
    const rng = mulberry32(20261209);
    const noiseTiles = Array.from({ length: 145 }, (_, i) => ({
      nx: 0.04 + rng() * 0.92,
      ny: 0.06 + rng() * 0.88,
      rot: (rng() - 0.5) * 1.1,
      vx: (rng() - 0.5) * 0.035,
      vy: (rng() - 0.5) * 0.035,
      vrot: (rng() - 0.5) * 0.55,
      type: CHAOS_TYPES[i % CHAOS_TYPES.length],
    }));

    const rosterTiles = [];
    STAFF.forEach((emp, r) => {
      emp.shifts.forEach((shift, c) => {
        rosterTiles.push({
          r, c, shift,
          cx: 0.08 + rng() * 0.84,
          cy: 0.1 + rng() * 0.8,
          rot: (rng() - 0.5) * 0.95,
          vx: (rng() - 0.5) * 0.028,
          vy: (rng() - 0.5) * 0.028,
        });
      });
    });

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = Math.max(320, rect.width);
      height = Math.max(260, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getShiftFor(r, c) {
      if (simActive && c === 5) {
        if (r === 1) return 'SICK'; // Marcus Fri PM -> Sick
        if (r === 4) return 'PM';   // Chloe Fri OFF -> Reassigned PM
      }
      return STAFF[r].shifts[c];
    }

    function drawFrame(elapsedSec) {
      ctx.clearRect(0, 0, width, height);

      // Timeline: 0..2.1s chaos storm | 2.1..4.3s magnetic squeegee sweep | 4.3s+ solved state
      const t = reducedMotion ? 5.0 : elapsedSec;
      const sweepP = easeInOutCubic(remap(t, 2.0, 4.2));
      const sweepX = -20 + sweepP * (width + 40);

      // Layout geometry for 5x7 roster
      const padX = Math.max(18, width * 0.032);
      const padTop = Math.max(46, height * 0.12);
      const padBot = Math.max(22, height * 0.06);
      const nameColW = width < 580 ? 86 : Math.min(165, width * 0.175);
      const gridW = width - padX * 2 - nameColW;
      const colGap = width < 580 ? 5 : 10;
      const rowGap = width < 580 ? 6 : 11;
      const cellW = (gridW - colGap * 6) / 7;
      const cellH = (height - padTop - padBot - rowGap * 4) / 5;
      const gridX0 = padX + nameColW;

      // Update telemetry
      if (t < 2.0) {
        const cnt = Math.floor(142000 + t * 490000);
        elEval.textContent = cnt.toLocaleString('en-US');
        elScore.textContent = 'Pruning…';
        elScoreWrap.classList.remove('is-ok');
        elStatus.textContent = 'Testing thousands of shift combinations against BC labor law…';
      } else if (t < 4.25) {
        const cnt = Math.floor(1122000 + sweepP * 118800);
        elEval.textContent = cnt.toLocaleString('en-US');
        elScore.textContent = `${Math.round(sweepP * 98)} / 100`;
        elScoreWrap.classList.remove('is-ok');
        elStatus.textContent = 'Snapping 1 optimal schedule into place — zero clopens, 32h rest preserved.';
      } else {
        elEval.textContent = '1,240,800';
        elScore.textContent = '98 / 100';
        elScoreWrap.classList.add('is-ok');
        elStatus.textContent = simActive
          ? 'Simulation applied: 1 shift reassigned (Chloe -> Fri PM) · 4 staff stability-locked · 0 gaps.'
          : 'OPTIMAL solve in 1.4s · BC Labor Compliant · Move cursor or simulate a Friday sick call.';
      }

      // 1. Draw day headers & staff labels fading in behind the sweep
      const labelOp = easeOutCubic(remap(t, 2.05, 2.7));
      if (labelOp > 0.01) {
        ctx.save();
        ctx.globalAlpha = labelOp;
        ctx.font = `700 ${width < 580 ? 10 : 12}px ui-monospace, "JetBrains Mono", monospace`;
        ctx.fillStyle = '#536078';
        ctx.textAlign = 'center';
        DAYS.forEach((d, c) => {
          const x = gridX0 + c * (cellW + colGap) + cellW / 2;
          ctx.fillText(d, x, padTop - 16);
        });

        ctx.textAlign = 'left';
        STAFF.forEach((emp, r) => {
          const y = padTop + r * (cellH + rowGap) + cellH / 2;
          ctx.font = `800 ${width < 580 ? 11 : 14}px Manrope, sans-serif`;
          ctx.fillStyle = '#182741';
          ctx.fillText(emp.name, padX, y - 3);
          ctx.font = `600 ${width < 580 ? 9 : 11}px Manrope, sans-serif`;
          ctx.fillStyle = '#64748b';
          ctx.fillText(emp.role, padX, y + 13);
        });
        ctx.restore();
      }

      // 2. Draw 145 background chaos tiles that get wiped away cleanly by the sweep
      if (sweepP < 0.995) {
        const nw = Math.max(46, cellW * 0.72);
        const nh = Math.max(24, cellH * 0.56);
        noiseTiles.forEach(p => {
          let x = ((p.nx + p.vx * t + 2) % 1) * width;
          let y = ((p.ny + p.vy * t + 2) % 1) * height;
          if (x < sweepX - 10) return; // Wiped spotless!

          // Gentle interactive cursor repulsion
          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 130 && dist > 1) {
              const push = (1 - dist / 130) * 26;
              x += (dx / dist) * push;
              y += (dy / dist) * push;
            }
          }

          const pal = PALETTE[p.type];
          const fade = clamp((x - sweepX) / 60);
          ctx.save();
          ctx.globalAlpha = 0.78 * fade;
          ctx.translate(x, y);
          ctx.rotate(p.rot + p.vrot * t);
          roundRect(ctx, -nw / 2, -nh / 2, nw, nh, 8);
          ctx.fillStyle = pal.bg;
          ctx.fill();
          ctx.strokeStyle = pal.bd;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = pal.fg;
          ctx.font = `700 ${width < 580 ? 9 : 11}px ui-monospace, "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.type, 0, 1);
          ctx.restore();
        });
      }

      // 3. Draw the 35 optimal roster tiles snapping magnetically into alignment
      rosterTiles.forEach(tile => {
        const targetX = gridX0 + tile.c * (cellW + colGap) + cellW / 2;
        const targetY = padTop + tile.r * (cellH + rowGap) + cellH / 2;
        const colTime = 2.08 + tile.c * 0.27;
        const snap = easeOutBack(remap(t, colTime, colTime + 0.42));
        const clampedSnap = clamp(snap);

        const chaosX = ((tile.cx + tile.vx * t + 2) % 1) * width;
        const chaosY = ((tile.cy + tile.vy * t + 2) % 1) * height;

        let x = chaosX + (targetX - chaosX) * snap;
        let y = chaosY + (targetY - chaosY) * snap;
        let rot = tile.rot * (1 - clampedSnap);

        // Hover micro-lift once solved
        let hoverScale = 1.0;
        if (clampedSnap > 0.98 && pointer.active) {
          const dist = Math.hypot(pointer.x - targetX, pointer.y - targetY);
          if (dist < cellW * 0.65) hoverScale = 1.05;
        }

        const shiftKey = getShiftFor(tile.r, tile.c);
        const pal = PALETTE[shiftKey] || PALETTE.OFF;
        const isReassigned = simActive && tile.c === 5 && tile.r === 4;
        const simPop = isReassigned ? (0.94 + 0.06 * easeOutBack(remap(t - simStart, 0, 0.35))) : 1.0;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(hoverScale * simPop, hoverScale * simPop);
        roundRect(ctx, -cellW / 2, -cellH / 2, cellW, cellH, width < 580 ? 8 : 11);
        ctx.fillStyle = pal.bg;
        ctx.fill();
        ctx.strokeStyle = isReassigned ? '#294ed1' : pal.bd;
        ctx.lineWidth = isReassigned ? 2.4 : 1.3;
        ctx.stroke();

        ctx.fillStyle = pal.fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${width < 580 ? 10 : 13}px Manrope, sans-serif`;
        ctx.fillText(shiftKey, 0, cellH > 44 ? -6 : 0);
        if (cellH > 44 && clampedSnap > 0.7) {
          ctx.globalAlpha = 0.78 * clampedSnap;
          ctx.font = `600 ${width < 580 ? 8 : 10}px Manrope, sans-serif`;
          ctx.fillText(isReassigned ? 'Reassigned' : pal.sub, 0, 10);
        }
        ctx.restore();
      });

      // 4. Draw luminous cobalt squeegee beam during the sweep
      if (sweepP > 0.01 && sweepP < 0.99) {
        ctx.save();
        const grad = ctx.createLinearGradient(sweepX - 36, 0, sweepX + 12, 0);
        grad.addColorStop(0, 'rgba(41, 78, 209, 0)');
        grad.addColorStop(0.75, 'rgba(41, 78, 209, 0.22)');
        grad.addColorStop(1, 'rgba(96, 165, 250, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(sweepX - 36, 0, 48, height);

        ctx.fillStyle = '#294ed1';
        ctx.fillRect(sweepX - 2, 0, 4, height);
        ctx.restore();
      }
    }

    function loop(now) {
      if (startTime === null) startTime = now;
      if (isVisible) {
        drawFrame((now - startTime) / 1000);
      }
      rafId = requestAnimationFrame(loop);
    }

    // Events
    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    });
    canvas.addEventListener('pointerleave', () => {
      pointer.active = false;
    });

    btnReplay.addEventListener('click', () => {
      simActive = false;
      btnSim.classList.remove('is-active');
      btnSim.textContent = 'Simulate Fri PM Sick Call';
      startTime = performance.now();
    });

    btnSim.addEventListener('click', () => {
      simActive = !simActive;
      simStart = startTime ? (performance.now() - startTime) / 1000 : 5.0;
      btnSim.classList.toggle('is-active', simActive);
      btnSim.textContent = simActive ? 'Reset Simulation' : 'Simulate Fri PM Sick Call';
      if (startTime && (performance.now() - startTime) / 1000 < 4.3) {
        startTime = performance.now() - 4500;
      }
    });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        isVisible = entries[0].isIntersecting;
      }, { threshold: 0.1 });
      io.observe(root);
    }

    window.addEventListener('resize', resize);
    resize();

    if (options.manualTime != null) {
      drawFrame(options.manualTime);
    } else {
      rafId = requestAnimationFrame(loop);
    }

    return {
      renderAt(sec) {
        if (rafId) cancelAnimationFrame(rafId);
        drawFrame(sec);
      },
      setSimulation(on) {
        simActive = !!on;
        btnSim.classList.toggle('is-active', simActive);
        btnSim.textContent = simActive ? 'Reset Simulation' : 'Simulate Fri PM Sick Call';
      },
    };
  }

  global.mountTideMarkHero = mountTideMarkHero;
})(window);

/**
 * physics.js
 * ─────────────────────────────────────────────────────────
 * Everything for Page 2 — the Physics World.
 * Depends on: utils.js (APP, PHYS, hexToRgba, clamp)
 */

'use strict';

/* ── Canvas references ──────────────────────────────────── */
const physCanvas = document.getElementById('physics-canvas');
const starCanvas = document.getElementById('star-bg');
const pCtx       = physCanvas.getContext('2d');
const sCtx       = starCanvas.getContext('2d');

/* ── UI references ──────────────────────────────────────── */
const particleInfo = document.getElementById('particle-info');
const btnGrav      = document.getElementById('btn-grav');
const btnSlow      = document.getElementById('btn-slow');
const btnReset     = document.getElementById('btn-reset');

/* ══════════════════════════════════════════════════════════
   STAR BACKGROUND
══════════════════════════════════════════════════════════ */
function drawStarfield() {
  const W = starCanvas.width  = window.innerWidth;
  const H = starCanvas.height = window.innerHeight;

  sCtx.fillStyle = '#06060e';
  sCtx.fillRect(0, 0, W, H);

  /* Stars */
  const STAR_COUNT = 220;
  for (let i = 0; i < STAR_COUNT; i++) {
    const x       = Math.random() * W;
    const y       = Math.random() * H;
    const radius  = Math.random() * 1.3;
    const opacity = Math.random() * 0.7 + 0.1;
    sCtx.beginPath();
    sCtx.arc(x, y, radius, 0, Math.PI * 2);
    sCtx.fillStyle = `rgba(255,255,255,${opacity})`;
    sCtx.fill();
  }

  /* Nebula blobs */
  const nebulas = [
    { cx: 0.20, cy: 0.30, r: 220, color: 'rgba(100,0,255,0.025)' },
    { cx: 0.80, cy: 0.70, r: 260, color: 'rgba(0,200,255,0.020)' },
    { cx: 0.50, cy: 0.50, r: 310, color: 'rgba(255,0,100,0.015)' },
  ];

  nebulas.forEach(({ cx, cy, r, color }) => {
    const grd = sCtx.createRadialGradient(cx * W, cy * H, 0, cx * W, cy * H, r);
    grd.addColorStop(0, color);
    grd.addColorStop(1, 'transparent');
    sCtx.fillStyle = grd;
    sCtx.fillRect(0, 0, W, H);
  });
}

/* ══════════════════════════════════════════════════════════
   PARTICLE BUILDER
══════════════════════════════════════════════════════════ */

/**
 * Convert drawing strokes into an array of particle objects.
 * @param {Array} strokes — APP.strokes format
 * @returns {Array} particle objects
 */
function buildParticles(strokes) {
  const particles = [];

  strokes.forEach(stroke => {
    if (!stroke.pts || stroke.pts.length === 0 || stroke.eraser) return;

    const total       = stroke.pts.length;
    const targetCount = clamp(Math.floor(total / 2), 6, 80);
    const step        = Math.max(1, Math.floor(total / targetCount));

    for (let i = 0; i < total; i += step) {
      const cur  = stroke.pts[i];
      const next = stroke.pts[Math.min(i + step, total - 1)];

      /* Initial velocity from stroke direction + noise */
      const dvx = (next.x - cur.x) * 0.07;
      const dvy = (next.y - cur.y) * 0.07;

      particles.push({
        x:      cur.x,
        y:      cur.y,
        vx:     dvx + (Math.random() - 0.5) * 2.2,
        vy:     dvy - Math.random() * 3.5 - 0.5,   /* slight initial lift */
        color:  stroke.color,
        r:      Math.max(2.5, stroke.size * 0.55),
        trail:  [],
        spin:   Math.random() * Math.PI * 2,
        dSpin:  (Math.random() - 0.5) * 0.06,
      });
    }
  });

  return particles;
}

/**
 * Create a reset snapshot — same positions, randomised velocities.
 * @param {Array} particles
 * @returns {Array} fresh copy
 */
function snapshotParticles(particles) {
  return particles.map(p => ({
    ...p,
    trail: [],
    vx:    (Math.random() - 0.5) * 3.5,
    vy:    -Math.random() * 4.5 - 1.0,
  }));
}

/* ══════════════════════════════════════════════════════════
   PHYSICS SIMULATION LOOP
══════════════════════════════════════════════════════════ */
function physicsLoop() {
  if (!APP.physicsActive) return;

  const W  = physCanvas.width;
  const H  = physCanvas.height;
  const dt = APP.slowMotion ? 0.22 : 1.0;

  /* Ghost trail — partial clear each frame */
  pCtx.fillStyle = 'rgba(6,6,14,0.20)';
  pCtx.fillRect(0, 0, W, H);

  APP.particles.forEach(p => {

    /* ── Record trail ── */
    p.trail.unshift({ x: p.x, y: p.y });
    if (p.trail.length > PHYS.TRAIL_LEN) p.trail.pop();

    /* ── Integrate velocity ── */
    if (APP.gravityOn) p.vy += PHYS.GRAVITY * dt;
    p.vx *= Math.pow(PHYS.FRICTION, dt);
    p.spin += p.dSpin * dt;
    p.x  += p.vx * dt;
    p.y  += p.vy * dt;

    /* ── Wall collisions ── */
    if (p.x - p.r < 0)  { p.x = p.r;     p.vx =  Math.abs(p.vx) * PHYS.BOUNCE_X; }
    if (p.x + p.r > W)  { p.x = W - p.r; p.vx = -Math.abs(p.vx) * PHYS.BOUNCE_X; }
    if (p.y - p.r < 0)  { p.y = p.r;     p.vy =  Math.abs(p.vy) * PHYS.BOUNCE_Y; }
    if (p.y + p.r > H)  {
      p.y  = H - p.r;
      p.vy = -Math.abs(p.vy) * PHYS.BOUNCE_Y;
      p.vx *= 0.97;  /* floor friction */
    }

    /* ── Render trail ── */
    for (let i = 0; i < p.trail.length; i++) {
      const pct    = 1 - i / p.trail.length;
      const tAlpha = pct * 0.28;
      const tR     = p.r * pct * 0.70;
      pCtx.beginPath();
      pCtx.arc(p.trail[i].x, p.trail[i].y, tR, 0, Math.PI * 2);
      pCtx.fillStyle = hexToRgba(p.color, tAlpha);
      pCtx.fill();
    }

    /* ── Outer soft halo ── */
    pCtx.beginPath();
    pCtx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
    pCtx.fillStyle = hexToRgba(p.color, 0.04);
    pCtx.fill();

    /* ── Main glowing body ── */
    pCtx.beginPath();
    pCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    pCtx.fillStyle   = p.color;
    pCtx.shadowBlur  = p.r * 5;
    pCtx.shadowColor = p.color;
    pCtx.fill();
    pCtx.shadowBlur  = 0;

    /* ── Bright inner core ── */
    pCtx.beginPath();
    pCtx.arc(p.x, p.y, p.r * 0.38, 0, Math.PI * 2);
    pCtx.fillStyle = 'rgba(255,255,255,0.72)';
    pCtx.fill();
  });

  APP.physicsRAF = requestAnimationFrame(physicsLoop);
}

/* ══════════════════════════════════════════════════════════
   HUD CONTROLS
══════════════════════════════════════════════════════════ */
function bindPhysicsControls() {
  btnGrav.addEventListener('click', () => {
    APP.gravityOn = !APP.gravityOn;
    btnGrav.classList.toggle('on', APP.gravityOn);
  });

  btnSlow.addEventListener('click', () => {
    APP.slowMotion = !APP.slowMotion;
    btnSlow.classList.toggle('on', APP.slowMotion);
  });

  btnReset.addEventListener('click', () => {
    APP.particles = snapshotParticles(APP.snapParticles);
  });
}

/* ══════════════════════════════════════════════════════════
   PUBLIC INIT
══════════════════════════════════════════════════════════ */

/**
 * Initialise the physics world with the given strokes.
 * Called by main.js when the user clicks "PHYSICS WORLD".
 * @param {Array} strokes
 */
function initPhysicsPage(strokes) {
  /* Size canvases */
  physCanvas.width  = starCanvas.width  = window.innerWidth;
  physCanvas.height = starCanvas.height = window.innerHeight;

  /* Stop any previous loop */
  if (APP.physicsRAF) {
    cancelAnimationFrame(APP.physicsRAF);
    APP.physicsRAF = null;
  }

  /* Build world */
  drawStarfield();

  APP.particles     = buildParticles(strokes);
  APP.snapParticles = snapshotParticles(APP.particles);
  APP.gravityOn     = true;
  APP.slowMotion    = false;
  APP.physicsActive = true;

  /* Sync HUD button states */
  btnGrav.classList.add('on');
  btnSlow.classList.remove('on');

  /* Update counter label */
  particleInfo.textContent = `${APP.particles.length} particles`;

  /* Clear canvas with solid background before first frame */
  pCtx.fillStyle = '#06060e';
  pCtx.fillRect(0, 0, physCanvas.width, physCanvas.height);

  physicsLoop();
}

/**
 * Stop the physics loop (called when navigating back to draw page).
 */
function stopPhysicsPage() {
  APP.physicsActive = false;
  if (APP.physicsRAF) {
    cancelAnimationFrame(APP.physicsRAF);
    APP.physicsRAF = null;
  }
}

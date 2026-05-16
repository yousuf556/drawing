/**
 * main.js
 * ─────────────────────────────────────────────────────────
 * Application entry point.
 * Orchestrates page routing and wires the cross-page buttons.
 * Depends on: utils.js, draw.js, physics.js
 */

'use strict';

/* ── Page elements ──────────────────────────────────────── */
const pgDraw  = document.getElementById('pg-draw');
const pgPhys  = document.getElementById('pg-phys');

/* ── Cross-page buttons ─────────────────────────────────── */
const btnLaunch = document.getElementById('btn-launch');
const btnBack   = document.getElementById('btn-back');

/* ══════════════════════════════════════════════════════════
   PAGE NAVIGATION
══════════════════════════════════════════════════════════ */

/** Navigate from Draw → Physics */
function goToPhysics() {
  if (APP.strokes.length === 0) {
    flashLaunchError();
    return;
  }

  /* Persist to localStorage before leaving */
  saveStrokesToStorage();

  /* Switch pages */
  pgDraw.classList.add('hidden');
  pgPhys.classList.remove('hidden');

  /* Hand off to physics engine */
  initPhysicsPage(APP.strokes);
}

/** Navigate from Physics → Draw */
function goToDraw() {
  stopPhysicsPage();
  pgPhys.classList.add('hidden');
  pgDraw.classList.remove('hidden');
}

/* ── Bind navigation buttons ────────────────────────────── */
btnLaunch.addEventListener('click', goToPhysics);
btnBack.addEventListener('click',   goToDraw);

/* ── "Draw something first" feedback ────────────────────── */
function flashLaunchError() {
  const originalText = btnLaunch.textContent;
  btnLaunch.textContent       = 'Draw Something First!';
  btnLaunch.style.borderColor = 'rgba(255,60,60,0.65)';
  btnLaunch.style.color       = '#ff6666';

  setTimeout(() => {
    btnLaunch.textContent       = originalText;
    btnLaunch.style.borderColor = '';
    btnLaunch.style.color       = '';
  }, 1800);
}

/* ══════════════════════════════════════════════════════════
   GLOBAL RESIZE
══════════════════════════════════════════════════════════ */
window.addEventListener('resize', () => {
  /* Physics canvases — re-draw starfield if on that page */
  if (!pgPhys.classList.contains('hidden')) {
    physCanvas.width  = window.innerWidth;
    physCanvas.height = window.innerHeight;
    drawStarfield();
  }
});

/* ══════════════════════════════════════════════════════════
   KEYBOARD SHORTCUTS
══════════════════════════════════════════════════════════ */
document.addEventListener('keydown', e => {
  /* No shortcuts when typing into an input */
  if (e.target.tagName === 'INPUT') return;

  switch (e.key.toLowerCase()) {
    case 'e':
      /* Toggle eraser */
      if (!pgDraw.classList.contains('hidden')) {
        document.getElementById('btn-eraser').click();
      }
      break;

    case 'c':
      /* Clear canvas */
      if (!pgDraw.classList.contains('hidden') && e.shiftKey) {
        document.getElementById('btn-clear').click();
      }
      break;

    case 'p':
      /* Launch physics */
      if (!pgDraw.classList.contains('hidden')) {
        goToPhysics();
      }
      break;

    case 'escape':
    case 'backspace':
      /* Back to draw from physics */
      if (!pgPhys.classList.contains('hidden')) {
        goToDraw();
      }
      break;

    case 'g':
      /* Toggle gravity */
      if (!pgPhys.classList.contains('hidden')) {
        document.getElementById('btn-grav').click();
      }
      break;

    case 's':
      /* Toggle slow-mo */
      if (!pgPhys.classList.contains('hidden')) {
        document.getElementById('btn-slow').click();
      }
      break;

    case 'r':
      /* Reset simulation */
      if (!pgPhys.classList.contains('hidden')) {
        document.getElementById('btn-reset').click();
      }
      break;
  }
});

/* ══════════════════════════════════════════════════════════
   BOOTSTRAP
══════════════════════════════════════════════════════════ */

/** Called once the DOM is ready. */
function bootstrap() {
  /* Initialise drawing page (canvases, palette, controls, events) */
  initDrawPage();

  /* Bind physics HUD controls (gravity / slow-mo / reset) */
  bindPhysicsControls();

  console.info(
    '%c Draw & Physics World %c Ready ',
    'background:#06060e;color:#00f0ff;padding:4px 8px;border-radius:4px 0 0 4px;font-family:monospace',
    'background:#00f0ff;color:#06060e;padding:4px 8px;border-radius:0 4px 4px 0;font-family:monospace'
  );
}

/* Run after all scripts and DOM are parsed */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

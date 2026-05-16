/**
 * utils.js
 * ─────────────────────────────────────────────────────────
 * Shared constants, state object, and helper functions.
 * Must be loaded FIRST before draw.js, physics.js, main.js.
 */

'use strict';

/* ── Colour palette ────────────────────────────────────── */
const PALETTE = [
  '#00f0ff', '#ff2d6b', '#b366ff', '#ffbb33', '#00ff88',
  '#ff6600', '#33aaff', '#ff44dd', '#7fff00', '#ff4444',
];

/* ── Physics tuning constants ──────────────────────────── */
const PHYS = {
  GRAVITY:   0.38,
  BOUNCE_Y:  0.68,
  BOUNCE_X:  0.75,
  FRICTION:  0.994,
  TRAIL_LEN: 10,
};

/* ── Global shared application state ───────────────────── */
const APP = {
  /* Drawing */
  strokes:      [],    // [{pts:[{x,y}…], color, size, opacity, eraser}]
  brushColor:   PALETTE[0],
  brushSize:    5,
  brushOpacity: 1.0,
  erasing:      false,
  drawing:      false,
  lastX:        0,
  lastY:        0,

  /* Physics */
  particles:      [],
  snapParticles:  [],  // snapshot for reset
  gravityOn:      true,
  slowMotion:     false,
  physicsActive:  false,
  physicsRAF:     null,
};

/* ── Utility: hex / named colour → rgba() string ────────── */
function hexToRgba(hex, alpha) {
  if (!hex || typeof hex !== 'string') return `rgba(0,240,255,${alpha})`;

  if (hex.startsWith('#')) {
    const raw = hex.slice(1);
    const full = raw.length === 3
      ? raw.split('').map(c => c + c).join('')
      : raw.padEnd(6, '0');
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  /* rgb(…) → rgba(…,alpha) */
  if (hex.startsWith('rgb(')) {
    return hex.replace('rgb(', 'rgba(').replace(')', `,${alpha})`);
  }

  return `rgba(0,240,255,${alpha})`;
}

/* ── Utility: clamp a value between min and max ────────── */
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/* ── Utility: linear interpolation ─────────────────────── */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

/* ── Utility: get pointer position from mouse or touch ─── */
function getPointerPos(event) {
  if (event.touches && event.touches.length > 0) {
    return { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }
  return { x: event.clientX, y: event.clientY };
}

/* ── Utility: persist strokes to localStorage (silent fail) */
function saveStrokesToStorage() {
  try {
    localStorage.setItem('dp_strokes', JSON.stringify(APP.strokes));
  } catch (_) { /* storage quota exceeded or unavailable */ }
}

/* ── Utility: load strokes from localStorage ────────────── */
function loadStrokesFromStorage() {
  try {
    const raw = localStorage.getItem('dp_strokes');
    if (raw) return JSON.parse(raw);
  } catch (_) { /* corrupt data — ignore */ }
  return [];
}

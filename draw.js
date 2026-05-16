/**
 * draw.js
 * ─────────────────────────────────────────────────────────
 * Everything for Page 1 — the Drawing Studio.
 * Depends on: utils.js (PALETTE, APP, hexToRgba, getPointerPos, …)
 */

'use strict';

/* ── Canvas references ──────────────────────────────────── */
const drawCanvas  = document.getElementById('draw-canvas');
const trailCanvas = document.getElementById('trail-canvas');
const dCtx        = drawCanvas.getContext('2d');
const tCtx        = trailCanvas.getContext('2d');

/* ── UI element references ─────────────────────────────── */
const cursorRing  = document.getElementById('cursor-indicator');
const szRange     = document.getElementById('sz-range');
const szValLabel  = document.getElementById('sz-val');
const opRange     = document.getElementById('op-range');
const opValLabel  = document.getElementById('op-val');
const btnEraser   = document.getElementById('btn-eraser');
const btnClear    = document.getElementById('btn-clear');
const btnSave     = document.getElementById('btn-save');
const drawHint    = document.getElementById('draw-hint');

/* ── Resize canvases, preserve existing drawing ─────────── */
function resizeDrawCanvases() {
  const W = window.innerWidth;
  const H = window.innerHeight;

  /* Preserve the existing drawing during resize */
  const tmp    = document.createElement('canvas');
  tmp.width    = drawCanvas.width  || W;
  tmp.height   = drawCanvas.height || H;
  tmp.getContext('2d').drawImage(drawCanvas, 0, 0);

  drawCanvas.width   = W;
  drawCanvas.height  = H;
  trailCanvas.width  = W;
  trailCanvas.height = H;

  dCtx.drawImage(tmp, 0, 0);
}

/* ── Redraw all strokes from APP.strokes (after resize) ─── */
function redrawAllStrokes() {
  dCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);

  APP.strokes.forEach(stroke => {
    if (!stroke.pts || stroke.pts.length < 2) return;

    dCtx.save();
    dCtx.globalAlpha    = stroke.opacity;
    dCtx.lineWidth      = stroke.size;
    dCtx.lineCap        = 'round';
    dCtx.lineJoin       = 'round';

    if (stroke.eraser) {
      dCtx.globalCompositeOperation = 'destination-out';
      dCtx.strokeStyle = 'rgba(0,0,0,1)';
      dCtx.lineWidth   = stroke.size * 2.5;
    } else {
      dCtx.globalCompositeOperation = 'source-over';
      dCtx.strokeStyle  = stroke.color;
      dCtx.shadowBlur   = stroke.size * 2;
      dCtx.shadowColor  = stroke.color;
    }

    dCtx.beginPath();
    dCtx.moveTo(stroke.pts[0].x, stroke.pts[0].y);

    for (let i = 1; i < stroke.pts.length; i++) {
      const prev = stroke.pts[i - 1];
      const curr = stroke.pts[i];
      const mx   = (prev.x + curr.x) / 2;
      const my   = (prev.y + curr.y) / 2;
      dCtx.quadraticCurveTo(prev.x, prev.y, mx, my);
    }

    dCtx.stroke();
    dCtx.restore();
  });
}

/* ── Build colour palette swatches ─────────────────────── */
function buildPalette() {
  const grid = document.getElementById('color-grid');

  PALETTE.forEach((hex, index) => {
    const swatch = document.createElement('div');
    swatch.className    = 'swatch' + (index === 0 ? ' active' : '');
    swatch.style.background = hex;
    swatch.style.setProperty('--swatch-color', hex);
    swatch.dataset.color = hex;
    swatch.setAttribute('role', 'radio');
    swatch.setAttribute('aria-label', hex);
    swatch.setAttribute('aria-checked', index === 0 ? 'true' : 'false');
    swatch.tabIndex = 0;

    swatch.addEventListener('click',  () => selectSwatch(swatch, hex));
    swatch.addEventListener('keydown', e => { if (e.key === 'Enter') selectSwatch(swatch, hex); });
    grid.appendChild(swatch);
  });

  /* Custom colour picker swatch (last slot) */
  const customSwatch = document.createElement('div');
  customSwatch.className = 'swatch';
  customSwatch.style.background = 'conic-gradient(red,yellow,lime,cyan,blue,magenta,red)';
  customSwatch.style.setProperty('--swatch-color', '#ffffff');
  customSwatch.dataset.color = '#ffffff';
  customSwatch.setAttribute('role', 'radio');
  customSwatch.setAttribute('aria-label', 'Custom colour');
  customSwatch.setAttribute('aria-checked', 'false');
  customSwatch.tabIndex = 0;

  const colorInput = document.createElement('input');
  colorInput.type  = 'color';
  colorInput.value = '#ffffff';
  colorInput.setAttribute('aria-label', 'Pick custom colour');

  colorInput.addEventListener('input', e => {
    const chosen = e.target.value;
    customSwatch.dataset.color = chosen;
    customSwatch.style.setProperty('--swatch-color', chosen);
    selectSwatch(customSwatch, chosen);
  });

  customSwatch.appendChild(colorInput);
  grid.appendChild(customSwatch);
}

function selectSwatch(swatchEl, hex) {
  APP.brushColor  = hex;
  APP.erasing     = false;
  btnEraser.classList.remove('toggled');
  updateCursorRing();

  document.querySelectorAll('.swatch').forEach(s => {
    s.classList.remove('active');
    s.setAttribute('aria-checked', 'false');
  });
  swatchEl.classList.add('active');
  swatchEl.setAttribute('aria-checked', 'true');
}

/* ── Cursor ring ────────────────────────────────────────── */
function updateCursorRing() {
  const d = Math.max(8, APP.brushSize);
  cursorRing.style.width        = d + 'px';
  cursorRing.style.height       = d + 'px';
  cursorRing.style.borderColor  = APP.erasing
    ? 'rgba(255, 80, 80, 0.6)'
    : APP.brushColor + '99';
  cursorRing.style.background   = APP.erasing
    ? 'rgba(255, 80, 80, 0.1)'
    : 'transparent';
}

document.addEventListener('mousemove', e => {
  cursorRing.style.left = e.clientX + 'px';
  cursorRing.style.top  = e.clientY + 'px';
});

/* ── Brush size & opacity controls ─────────────────────── */
function bindBrushControls() {
  szRange.addEventListener('input', () => {
    APP.brushSize   = parseInt(szRange.value, 10);
    szValLabel.textContent = APP.brushSize;
    updateCursorRing();
  });

  opRange.addEventListener('input', () => {
    APP.brushOpacity   = parseInt(opRange.value, 10) / 100;
    opValLabel.textContent = opRange.value;
  });
}

/* ── Eraser button ──────────────────────────────────────── */
function bindToolButtons() {
  btnEraser.addEventListener('click', () => {
    APP.erasing = !APP.erasing;
    btnEraser.classList.toggle('toggled', APP.erasing);
    updateCursorRing();
  });

  btnClear.addEventListener('click', () => {
    dCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    APP.strokes = [];
  });

  btnSave.addEventListener('click', () => {
    /* Composite: dark background + drawing */
    const tmp = document.createElement('canvas');
    tmp.width  = drawCanvas.width;
    tmp.height = drawCanvas.height;
    const tc   = tmp.getContext('2d');
    tc.fillStyle = '#06060e';
    tc.fillRect(0, 0, tmp.width, tmp.height);
    tc.drawImage(drawCanvas, 0, 0);

    const anchor    = document.createElement('a');
    anchor.download = 'drawing.png';
    anchor.href     = tmp.toDataURL('image/png');
    anchor.click();
  });
}

/* ── Drawing event handlers ─────────────────────────────── */
function onPointerDown(e) {
  e.preventDefault();
  APP.drawing = true;

  const { x, y } = getPointerPos(e);
  APP.lastX = x;
  APP.lastY = y;

  if (!APP.erasing) {
    const stroke = {
      pts:     [{ x, y }],
      color:   APP.brushColor,
      size:    APP.brushSize,
      opacity: APP.brushOpacity,
      eraser:  false,
    };
    APP.strokes.push(stroke);
  }

  hideDrawHint();
}

function onPointerMove(e) {
  e.preventDefault();
  const { x, y } = getPointerPos(e);

  /* Always draw the glow trail (even when not pressing) */
  drawGlowTrail(APP.lastX, APP.lastY, x, y);

  if (APP.drawing) {
    paintStroke(APP.lastX, APP.lastY, x, y);

    /* Append point to the current (last) stroke */
    if (!APP.erasing && APP.strokes.length > 0) {
      APP.strokes[APP.strokes.length - 1].pts.push({ x, y });
    }
  }

  APP.lastX = x;
  APP.lastY = y;
}

function onPointerUp() {
  APP.drawing = false;
  dCtx.shadowBlur = 0;
  dCtx.globalCompositeOperation = 'source-over';
}

/* ── Trail glow (trail canvas) ──────────────────────────── */
function drawGlowTrail(x0, y0, x1, y1) {
  tCtx.beginPath();
  tCtx.moveTo(x0, y0);
  tCtx.lineTo(x1, y1);
  tCtx.strokeStyle   = APP.erasing ? 'rgba(255,100,100,.6)' : APP.brushColor;
  tCtx.lineWidth     = 1.5;
  tCtx.shadowBlur    = 9;
  tCtx.shadowColor   = APP.erasing ? '#ff5555' : APP.brushColor;
  tCtx.lineCap       = 'round';
  tCtx.globalAlpha   = 0.72;
  tCtx.stroke();
  tCtx.globalAlpha   = 1;
  tCtx.shadowBlur    = 0;
}

/* ── Actual stroke on draw canvas ───────────────────────── */
function paintStroke(x0, y0, x1, y1) {
  dCtx.save();
  dCtx.lineCap  = 'round';
  dCtx.lineJoin = 'round';

  if (APP.erasing) {
    dCtx.globalCompositeOperation = 'destination-out';
    dCtx.strokeStyle = 'rgba(0,0,0,1)';
    dCtx.lineWidth   = APP.brushSize * 2.5;
    dCtx.shadowBlur  = 0;
  } else {
    dCtx.globalCompositeOperation = 'source-over';
    dCtx.globalAlpha = APP.brushOpacity;
    dCtx.strokeStyle = APP.brushColor;
    dCtx.lineWidth   = APP.brushSize;
    dCtx.shadowBlur  = APP.brushSize * 1.8;
    dCtx.shadowColor = APP.brushColor;
  }

  /* Smooth midpoint curve for anti-aliased strokes */
  dCtx.beginPath();
  dCtx.moveTo(x0, y0);
  dCtx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
  dCtx.stroke();
  dCtx.restore();
}

/* ── Trail fade animation loop ──────────────────────────── */
function startTrailFade() {
  function fade() {
    tCtx.fillStyle = 'rgba(6,6,14,0.14)';
    tCtx.fillRect(0, 0, trailCanvas.width, trailCanvas.height);
    requestAnimationFrame(fade);
  }
  fade();
}

/* ── One-time hint dismissal ────────────────────────────── */
function hideDrawHint() {
  if (!drawHint) return;
  drawHint.style.opacity = '0';
  setTimeout(() => drawHint.remove(), 1600);
}

/* ── Public init called by main.js ──────────────────────── */
function initDrawPage() {
  resizeDrawCanvases();
  buildPalette();
  bindBrushControls();
  bindToolButtons();
  updateCursorRing();
  startTrailFade();

  /* Mouse */
  drawCanvas.addEventListener('mousedown',  onPointerDown);
  drawCanvas.addEventListener('mousemove',  onPointerMove);
  drawCanvas.addEventListener('mouseup',    onPointerUp);
  drawCanvas.addEventListener('mouseleave', onPointerUp);

  /* Touch */
  drawCanvas.addEventListener('touchstart', onPointerDown, { passive: false });
  drawCanvas.addEventListener('touchmove',  onPointerMove, { passive: false });
  drawCanvas.addEventListener('touchend',   onPointerUp);

  /* Resize */
  window.addEventListener('resize', () => {
    resizeDrawCanvases();
    redrawAllStrokes();
  });

  /* Restore strokes from last session */
  const saved = loadStrokesFromStorage();
  if (saved.length > 0) {
    APP.strokes = saved;
    redrawAllStrokes();
  }
}

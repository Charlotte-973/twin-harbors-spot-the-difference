// Twin Harbors — a spot-the-difference game. Two near-identical pictures sit side
// by side; click either copy where they differ. Three hand-drawn scenes (harbor,
// market, starlight camp), a countdown, hints, streak chimes and a wrong-click
// time penalty. Mouse or keyboard (arrows + Enter), fully offline.

import { LEVELS, SCENE_W, SCENE_H } from './scenes.js';
import { setMuted, sfxClick, sfxFound, sfxHint, sfxLose, sfxWin, sfxWrong, startPad } from './audio.js';

const W = 1280, H = 720;
const PANEL_Y = 118;
const PANELS = [{ x: 24 }, { x: 656 }];
const FONT = '"Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  mode: 'title',            // title | play | won | lost | done | paused
  level: 0,
  found: new Set(),
  foundAt: new Map(),
  wrongMarks: [],
  hintId: null,
  hintUntil: 0,
  hintsLeft: 3,
  timeLeft: 0,
  zen: false,
  score: 0,
  levelScore: 0,
  mistakes: 0,
  streak: 0,
  toast: '',
  toastUntil: 0,
  shakeUntil: 0,
  cursor: { x: 324, y: 358, shown: false },
  muted: false,
  sparks: [],
  mouse: { x: -99, y: -99 },
  startedAt: 0,
  best: 0,
};
try { state.best = Number(localStorage.getItem('twin-harbors.best') || 0) || 0; } catch { /* private mode */ }

const level = () => LEVELS[state.level];
const remaining = () => level().diffs.length - state.found.size;

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function startLevel(index, keepScore = true) {
  state.level = Math.max(0, Math.min(LEVELS.length - 1, index));
  state.found = new Set();
  state.foundAt = new Map();
  state.wrongMarks = [];
  state.hintId = null;
  state.hintsLeft = 3;
  state.timeLeft = level().seconds;
  state.zen = false;
  state.mistakes = 0;
  state.streak = 0;
  state.levelScore = 0;
  if (!keepScore) state.score = 0;
  state.mode = 'play';
  state.toast = `${level().name}: find ${level().diffs.length} differences!`;
  state.toastUntil = performance.now() / 1000 + 3.2;
  announce(state.toast);
}

function toast(msg, seconds = 2.6) {
  state.toast = msg;
  state.toastUntil = performance.now() / 1000 + seconds;
  announce(msg);
}

/** A click in scene coordinates on panel 0 (left) or 1 (right). */
function pick(sceneX, sceneY, panel, now) {
  if (state.mode !== 'play') return;
  const diffs = level().diffs;
  let best = null, bestDist = Infinity;
  for (const d of diffs) {
    if (state.found.has(d.id)) continue;
    const dist = Math.hypot(sceneX - d.x, sceneY - d.y);
    if (dist <= d.r && dist < bestDist) { best = d; bestDist = dist; }
  }
  if (best) {
    state.found.add(best.id);
    state.foundAt.set(best.id, now);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
      const v = 55 + Math.random() * 95;
      state.sparks.push({ x: best.x, y: best.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 42, at: now, hue: i % 4 });
    }
    state.streak += 1;
    const gained = 100 + (state.streak - 1) * 25;
    state.score += gained;
    state.levelScore += gained;
    if (state.hintId === best.id) state.hintId = null;
    sfxFound(state.streak - 1);
    if (remaining() === 0) {
      const bonus = state.zen ? 0 : Math.round(state.timeLeft) * 5;
      state.score += bonus;
      state.levelScore += bonus;
      state.mode = state.level === LEVELS.length - 1 ? 'done' : 'won';
      state.winBonus = bonus;
      sfxWin();
      if (state.score > state.best) {
        state.best = state.score;
        try { localStorage.setItem('twin-harbors.best', String(state.best)); } catch { /* ignore */ }
      }
      announce(`All differences found in ${level().name}!`);
    } else {
      toast(`${best.label}  ·  +${gained}   (${remaining()} to go)`);
    }
  } else {
    state.mistakes += 1;
    state.streak = 0;
    state.wrongMarks.push({ x: sceneX, y: sceneY, panel, at: now });
    state.shakeUntil = now + 0.32;
    if (!state.zen) state.timeLeft = Math.max(0, state.timeLeft - 5);
    sfxWrong();
    toast(state.zen ? 'Not there — keep looking.' : 'Not there! −5 seconds.', 1.6);
  }
}

function useHint(now) {
  if (state.mode !== 'play' || state.hintsLeft <= 0) return;
  const open = level().diffs.filter((d) => !state.found.has(d.id));
  if (!open.length) return;
  const pickDiff = open[Math.floor(Math.random() * open.length)];
  state.hintId = pickDiff.id;
  state.hintUntil = now + 3;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 40);
  sfxHint();
  toast(`Hint: look ${pickDiff.x < 200 ? 'on the left' : pickDiff.x > 400 ? 'on the right' : 'in the middle'}, ${pickDiff.y < 180 ? 'up high' : pickDiff.y > 340 ? 'down low' : 'mid-picture'}. −40`, 3);
}

// ------------------------------------------------------------------ drawing
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(str, x, y, { size = 20, color = '#f4ecd8', weight = 600, align = 'left', font = FONT, spacing = 0 } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(str, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

const buttons = [];
function button(id, x, y, w, h, label, { fill = 'rgba(255,244,214,.12)', color = '#f4ecd8', size = 17, border = 'rgba(255,220,150,.45)' } = {}) {
  buttons.push({ id, x, y, w, h });
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = hover ? 'rgba(255,214,110,.32)' : fill;
  ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 1.6; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, { size, color, align: 'center', weight: 700 });
}

function drawBackdrop(now) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241b3f');
  g.addColorStop(0.55, '#2d2150');
  g.addColorStop(1, '#1a1430');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // faint drifting specks, like dust in lamplight
  ctx.fillStyle = 'rgba(255,230,180,.16)';
  for (let i = 0; i < 60; i++) {
    const x = ((i * 173.3) % W + Math.sin(now * 0.14 + i) * 9 + W) % W;
    const y = (i * 97.7) % H;
    ctx.beginPath(); ctx.arc(x, y, i % 5 === 0 ? 2 : 1.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPanel(panelIndex, now) {
  const px = PANELS[panelIndex].x;
  const shake = now < state.shakeUntil ? Math.sin(now * 90) * 4 * (state.shakeUntil - now) : 0;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  rr(px, PANEL_Y, SCENE_W, SCENE_H, 18);
  ctx.fillStyle = '#0e0a20';
  ctx.fill();
  ctx.restore();
  ctx.save();
  rr(px, PANEL_Y, SCENE_W, SCENE_H, 18);
  ctx.clip();
  ctx.translate(px + shake, PANEL_Y);
  const alt = panelIndex === 1 ? new Set(level().diffs.map((d) => d.id)) : new Set();
  level().draw(ctx, alt, now);
  // found markers: gold ring + check badge, popping in
  for (const d of level().diffs) {
    if (!state.found.has(d.id)) continue;
    const age = now - (state.foundAt.get(d.id) ?? -10);
    const pop = age < 0.45 ? 1 + Math.sin((age / 0.45) * Math.PI) * 0.35 : 1;
    const r = Math.max(30, d.r * 0.82) * pop;
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,196,64,.95)'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.stroke();
    const bx = d.x + r * 0.72, by = d.y - r * 0.72;
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#2fae6e'; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 6, by + 0.5); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 6.5, by - 5);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }
  // confetti sparks from the latest find
  const sparkCols = ['#ffc440', '#ff8fab', '#8fe3ff', '#9be15d'];
  for (const sp of state.sparks) {
    const age = now - sp.at;
    if (age < 0 || age > 0.85) continue;
    const x = sp.x + sp.vx * age, y = sp.y + sp.vy * age + 190 * age * age;
    ctx.globalAlpha = 1 - age / 0.85;
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = sparkCols[sp.hue]; ctx.fill();
    ctx.globalAlpha = 1;
  }
  // hint pulse
  if (state.hintId && now < state.hintUntil) {
    const d = level().diffs.find((q) => q.id === state.hintId);
    if (d) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 6);
      ctx.beginPath(); ctx.arc(d.x, d.y, 52 + pulse * 14, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(140,227,255,${0.55 + pulse * 0.4})`;
      ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // wrong-click X marks fade out
  for (const m of state.wrongMarks) {
    if (m.panel !== panelIndex) continue;
    const age = now - m.at;
    if (age > 0.9) continue;
    const a = 1 - age / 0.9, s = 13 + age * 10;
    ctx.strokeStyle = `rgba(255,84,84,${a})`;
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - s, m.y - s); ctx.lineTo(m.x + s, m.y + s);
    ctx.moveTo(m.x + s, m.y - s); ctx.lineTo(m.x - s, m.y + s);
    ctx.stroke();
  }
  ctx.restore();
  // frame + picture tag
  rr(px, PANEL_Y, SCENE_W, SCENE_H, 18);
  ctx.strokeStyle = 'rgba(255,220,150,.55)'; ctx.lineWidth = 2.4; ctx.stroke();
  const tag = panelIndex === 0 ? 'PICTURE A' : 'PICTURE B';
  rr(px + 14, PANEL_Y + 12, 104, 28, 14);
  ctx.fillStyle = 'rgba(20,14,40,.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(tag, px + 66, PANEL_Y + 27, { size: 14, align: 'center', weight: 800, spacing: 2, color: '#ffd66e' });
}

function drawHeader(now) {
  text('Twin Harbors', 28, 38, { size: 34, font: SERIF, weight: 700, color: '#ffe9b8' });
  text('spot the difference', 30, 72, { size: 15, color: '#b9aede', spacing: 3, weight: 700 });
  // centre counter — the heart of the game
  const total = level().diffs.length;
  const left = remaining();
  rr(430, 16, 420, 82, 20);
  ctx.fillStyle = 'rgba(255,244,214,.09)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,150,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(`${state.found.size} of ${total} found`, 640, 42, { size: 30, align: 'center', weight: 800, color: '#ffffff' });
  text(left === 0 ? 'every difference spotted!' : `${left} still hiding — click either picture`, 640, 76,
    { size: 16.5, align: 'center', color: '#ffd66e', weight: 700 });
  // timer + score, right
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  const urgent = !state.zen && state.mode === 'play' && state.timeLeft < 20;
  text(state.zen ? 'zen mode' : `${mm}:${ss}`, 1188, 38,
    { size: 32, align: 'center', weight: 800, color: urgent ? '#ff7a6e' : '#ffffff' });
  // timer bar
  const frac = state.zen ? 1 : Math.max(0, state.timeLeft / level().seconds);
  rr(1108, 60, 160, 9, 4.5);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
  if (frac > 0) {
    rr(1108, 60, 160 * frac, 9, 4.5);
    ctx.fillStyle = urgent ? '#ff7a6e' : '#ffc440'; ctx.fill();
  }
  text(`score ${state.score}${state.best ? `  ·  best ${Math.max(state.best, state.score)}` : ''}`, 1188, 88,
    { size: 15.5, align: 'center', color: '#b9aede', weight: 700 });
  void now;
}

function drawFooter(now) {
  // level tabs
  LEVELS.forEach((lv, i) => {
    const x = 28 + i * 58;
    const active = i === state.level;
    buttons.push({ id: `level-${i}`, x, y: 626, w: 48, h: 40 });
    rr(x, 626, 48, 40, 12);
    ctx.fillStyle = active ? '#ffc440' : 'rgba(255,244,214,.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,150,.5)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(String(i + 1), x + 24, 647, { size: 20, align: 'center', weight: 800, color: active ? '#3a2a10' : '#f4ecd8' });
    void lv;
  });
  text(level().name, 28, 692, { size: 19, weight: 800, color: '#ffe9b8' });
  // progress pips
  const total = level().diffs.length;
  const pipW = 30, startX = 640 - (total * pipW) / 2;
  level().diffs.forEach((d, i) => {
    const x = startX + i * pipW + pipW / 2;
    ctx.beginPath(); ctx.arc(x, 644, 10, 0, Math.PI * 2);
    if (state.found.has(d.id)) {
      ctx.fillStyle = '#ffc440'; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 4.5, 644.5); ctx.lineTo(x - 1, 648); ctx.lineTo(x + 5, 640);
      ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,150,.55)'; ctx.lineWidth = 1.8; ctx.stroke();
      text('?', x, 645, { size: 13, align: 'center', weight: 800, color: '#cfc3ec' });
    }
  });
  // toast / instructions
  const showToast = now < state.toastUntil && state.toast;
  text(showToast ? state.toast : 'Click a difference in either picture · H hint · R restart · arrows + Enter also work',
    640, 690, { size: 17.5, align: 'center', weight: showToast ? 800 : 600, color: showToast ? '#ffd66e' : '#a99ccf' });
  // action buttons
  button('hint', 952, 622, 138, 44, `Hint ×${state.hintsLeft}`, { size: 18 });
  button('restart', 1102, 622, 72, 44, 'Restart', { size: 16 });
  button('sound', 1184, 622, 68, 44, state.muted ? 'Muted' : 'Sound', { size: 16 });
}

function drawCursorRing() {
  const p = state.cursor.shown ? state.cursor : state.mouse;
  const inPanel = PANELS.some((pn) => p.x >= pn.x && p.x <= pn.x + SCENE_W) && p.y >= PANEL_Y && p.y <= PANEL_Y + SCENE_H;
  if (!inPanel || state.mode !== 'play') return;
  ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,214,110,.9)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,214,110,.95)'; ctx.fill();
  for (const [dx, dy] of [[0, -28], [0, 28], [-28, 0], [28, 0]]) {
    ctx.beginPath();
    ctx.moveTo(p.x + dx * 0.82, p.y + dy * 0.82);
    ctx.lineTo(p.x + dx, p.y + dy);
    ctx.strokeStyle = 'rgba(255,214,110,.9)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
  }
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(12,8,28,.66)';
  ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  rr(x, y, w, h, 26);
  ctx.fillStyle = '#2c2150'; ctx.fill();
  ctx.restore();
  rr(x, y, w, h, 26);
  ctx.strokeStyle = 'rgba(255,220,150,.65)'; ctx.lineWidth = 2.2; ctx.stroke();
  return { x, y };
}

function starsFor() {
  if (state.mistakes === 0 && state.hintsLeft === 3) return 3;
  if (state.mistakes <= 3) return 2;
  return 1;
}
function drawStars(cx, cy, n) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * 62;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 ? 11 : 26;
      const px = x + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < n ? '#ffc440' : 'rgba(255,255,255,.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,150,.7)'; ctx.lineWidth = 1.8; ctx.stroke();
  }
}

function drawOverlays(now) {
  if (state.mode === 'title') {
    const { x, y } = overlayCard(640, 470);
    text('Twin Harbors', W / 2, y + 72, { size: 58, align: 'center', font: SERIF, weight: 700, color: '#ffe9b8' });
    text('S P O T   T H E   D I F F E R E N C E', W / 2, y + 118, { size: 16, align: 'center', weight: 800, color: '#ffd66e' });
    const lines = [
      'Two pictures, almost twins. Click either copy',
      'where they differ — before the clock runs out.',
      'Wrong clicks cost 5 seconds. Streaks pay extra.',
      'Three scenes: a harbor, a market, a starlit camp.',
    ];
    lines.forEach((ln, i) => text(ln, W / 2, y + 162 + i * 30, { size: 19.5, align: 'center', color: '#e8defc' }));
    button('play', W / 2 - 130, y + 306, 260, 58, '▶  Start playing', {
      fill: '#ffc440', color: '#3a2a10', size: 22, border: '#ffe9b8',
    });
    LEVELS.forEach((lv, i) => {
      button(`level-${i}`, x + 70 + i * 176, y + 388, 156, 44, `${i + 1}. ${lv.name}`, { size: 15.5 });
    });
    void now;
  } else if (state.mode === 'won' || state.mode === 'done') {
    const done = state.mode === 'done';
    const { y } = overlayCard(560, 400);
    text(done ? 'All three scenes solved!' : `${level().name} solved!`, W / 2, y + 62,
      { size: 40, align: 'center', font: SERIF, weight: 700, color: '#ffe9b8' });
    drawStars(W / 2, y + 128, starsFor());
    text(`level score ${state.levelScore}${state.winBonus ? `  (includes +${state.winBonus} time bonus)` : ''}`,
      W / 2, y + 182, { size: 19, align: 'center', color: '#e8defc' });
    text(`mistakes ${state.mistakes}  ·  hints left ${state.hintsLeft}  ·  total score ${state.score}`,
      W / 2, y + 214, { size: 17, align: 'center', color: '#b9aede' });
    if (done) {
      button('again', W / 2 - 130, y + 262, 260, 56, 'Play again', { fill: '#ffc440', color: '#3a2a10', size: 21, border: '#ffe9b8' });
    } else {
      button('next', W / 2 - 130, y + 262, 260, 56, `Next: ${LEVELS[state.level + 1].name} →`,
        { fill: '#ffc440', color: '#3a2a10', size: 20, border: '#ffe9b8' });
    }
    button('replay', W / 2 - 90, y + 334, 180, 42, 'Replay level', { size: 16 });
  } else if (state.mode === 'lost') {
    const { y } = overlayCard(560, 360);
    text("Time's up!", W / 2, y + 66, { size: 44, align: 'center', font: SERIF, weight: 700, color: '#ffe9b8' });
    text(`${remaining()} difference${remaining() === 1 ? '' : 's'} still hiding in ${level().name}.`,
      W / 2, y + 124, { size: 20, align: 'center', color: '#e8defc' });
    text(`You found ${state.found.size} of ${level().diffs.length} · score ${state.score}`,
      W / 2, y + 158, { size: 17, align: 'center', color: '#b9aede' });
    button('retry', W / 2 - 240, y + 206, 224, 56, 'Try again', { fill: '#ffc440', color: '#3a2a10', size: 20, border: '#ffe9b8' });
    button('zen', W / 2 + 16, y + 206, 224, 56, 'Keep looking (zen)', { size: 18 });
  } else if (state.mode === 'paused') {
    const { y } = overlayCard(440, 260);
    text('Paused', W / 2, y + 76, { size: 42, align: 'center', font: SERIF, weight: 700, color: '#ffe9b8' });
    button('resume', W / 2 - 110, y + 140, 220, 54, 'Resume', { fill: '#ffc440', color: '#3a2a10', size: 20, border: '#ffe9b8' });
  }
}

function draw(now) {
  buttons.length = 0;
  drawBackdrop(now);
  drawHeader(now);
  drawPanel(0, now);
  drawPanel(1, now);
  // vs badge between the twins
  ctx.beginPath(); ctx.arc(640, PANEL_Y + SCENE_H / 2, 21, 0, Math.PI * 2);
  ctx.fillStyle = '#ffc440'; ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2.6; ctx.stroke();
  text('vs', 640, PANEL_Y + SCENE_H / 2 + 1, { size: 17, align: 'center', weight: 800, color: '#3a2a10', font: SERIF });
  drawFooter(now);
  drawCursorRing();
  drawOverlays(now);
}

// ------------------------------------------------------------------ input
function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function activate(id, now) {
  sfxClick();
  startPad();
  if (id === 'play') startLevel(0, false);
  else if (id === 'again') startLevel(0, false);
  else if (id === 'next') startLevel(state.level + 1, true);
  else if (id === 'replay' || id === 'retry') startLevel(state.level, true);
  else if (id === 'restart') { if (state.mode === 'play' || state.mode === 'paused') startLevel(state.level, true); }
  else if (id === 'zen') { state.zen = true; state.mode = 'play'; toast('Zen mode — no clock, just looking.'); }
  else if (id === 'resume') state.mode = 'play';
  else if (id === 'hint') useHint(now);
  else if (id === 'sound') { state.muted = !state.muted; setMuted(state.muted); }
  else if (id.startsWith('level-')) startLevel(Number(id.slice(6)), state.mode !== 'title');
}

canvas.addEventListener('pointermove', (event) => {
  state.mouse = toLogical(event);
  state.cursor.shown = false;
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toLogical(event);
  state.mouse = p;
  const now = performance.now() / 1000;
  startPad();
  // buttons first (they are rebuilt every frame, topmost last)
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      activate(b.id, now);
      return;
    }
  }
  if (state.mode !== 'play') return;
  for (let i = 0; i < 2; i++) {
    const px = PANELS[i].x;
    if (p.x >= px && p.x <= px + SCENE_W && p.y >= PANEL_Y && p.y <= PANEL_Y + SCENE_H) {
      pick(p.x - px, p.y - PANEL_Y, i, now);
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const now = performance.now() / 1000;
  const key = event.key;
  const step = event.shiftKey ? 42 : 16;
  if (key.startsWith('Arrow')) {
    event.preventDefault();
    state.cursor.shown = true;
    if (key === 'ArrowLeft') state.cursor.x -= step;
    if (key === 'ArrowRight') state.cursor.x += step;
    if (key === 'ArrowUp') state.cursor.y -= step;
    if (key === 'ArrowDown') state.cursor.y += step;
    state.cursor.x = Math.max(24, Math.min(1256, state.cursor.x));
    state.cursor.y = Math.max(PANEL_Y, Math.min(PANEL_Y + SCENE_H, state.cursor.y));
  } else if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    startPad();
    if (state.mode === 'title') startLevel(0, false);
    else if (state.mode === 'won') startLevel(state.level + 1, true);
    else if (state.mode === 'done') startLevel(0, false);
    else if (state.mode === 'paused') state.mode = 'play';
    else if (state.mode === 'play' && state.cursor.shown) {
      const p = state.cursor;
      for (let i = 0; i < 2; i++) {
        const px = PANELS[i].x;
        if (p.x >= px && p.x <= px + SCENE_W) pick(p.x - px, p.y - PANEL_Y, i, now);
      }
    }
  } else if (key === 'h' || key === 'H') useHint(now);
  else if (key === 'r' || key === 'R') { if (state.mode === 'play') startLevel(state.level, true); }
  else if (key === 'm' || key === 'M') { state.muted = !state.muted; setMuted(state.muted); }
  else if (key === 'p' || key === 'P' || key === 'Escape') {
    if (state.mode === 'play') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'play';
  } else if (key >= '1' && key <= '3') startLevel(Number(key) - 1, state.mode !== 'title');
});

// ------------------------------------------------------------------ sizing + loop
function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * scale * dpr);
  canvas.height = Math.round(H * scale * dpr);
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
  canvas.dataset.scale = String(scale * dpr);
}
window.addEventListener('resize', resize);
resize();

// Screenshot staging: ?shot=harbor|market|night|hint freezes a mid-game moment —
// several differences ringed, several still hiding, the counter mid-count.
function stageShot(name) {
  const plans = {
    harbor: { level: 0, found: ['sun', 'flag', 'cat'], time: 96, score: 375, toast: 'The dock cat wandered off  ·  +125   (5 to go)' },
    market: { level: 1, found: ['awning', 'apple', 'flowers', 'dog'], time: 118, score: 550, toast: 'The dog swapped its bandana  ·  +175   (5 to go)' },
    night: { level: 2, found: ['moon', 'tent', 'shroom', 'owl', 'lantern'], time: 132, score: 800, toast: 'The path lantern went out  ·  +200   (5 to go)' },
    hint: { level: 1, found: ['clock', 'sign', 'balloon'], time: 84, score: 335, hint: 'loaf', toast: 'Hint: look in the middle, down low. −40' },
  };
  const plan = plans[name] || plans.market;
  startLevel(plan.level, false);
  state.found = new Set(plan.found);
  state.foundAt = new Map(plan.found.map((id) => [id, -10]));
  state.timeLeft = plan.time;
  state.score = plan.score;
  state.streak = plan.found.length;
  state.hintsLeft = plan.hint ? 2 : 3;
  state.toast = plan.toast;
  state.toastUntil = Infinity;
  state.mouse = { x: 656 + 452, y: PANEL_Y + 288 };
  if (plan.hint) { state.hintId = plan.hint; state.hintUntil = Infinity; }
  state.mode = 'play';
}
if (shot) stageShot(shot);

let last = performance.now() / 1000;
function frame() {
  const realNow = performance.now() / 1000;
  const dt = Math.min(0.1, realNow - last);
  last = realNow;
  const now = shot ? 1.7 : realNow;
  if (!shot && state.mode === 'play' && !state.zen) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.mode = 'lost';
      sfxLose();
      announce("Time's up.");
    }
  }
  const scale = Number(canvas.dataset.scale || 1);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for automated play-testing (not used by the game itself).
window.__twinHarbors = { state, startLevel, pick, useHint, LEVELS };

// ?selftest plays a scripted game through the real rules and reports into the
// status line: every difference clicked dead-centre, one deliberate miss, a hint.
if (params.has('selftest')) {
  const now = performance.now() / 1000;
  const report = [];
  for (let lv = 0; lv < LEVELS.length; lv++) {
    startLevel(lv, lv > 0);
    pick(300, 60, 0, now); // a deliberate miss (open sky in every scene)
    const afterMiss = { mistakes: state.mistakes, timeLeft: Math.round(state.timeLeft) };
    useHint(now);
    const hinted = state.hintId;
    for (const d of LEVELS[lv].diffs) pick(d.x, d.y, lv % 2, now);
    report.push({ level: LEVELS[lv].name, found: state.found.size, of: LEVELS[lv].diffs.length,
      mode: state.mode, afterMiss, hinted, hintsLeft: state.hintsLeft });
  }
  report.push({ totalScore: state.score, best: state.best });
  const line = 'SELFTEST ' + JSON.stringify(report);
  announce(line);
  document.title = line;
}

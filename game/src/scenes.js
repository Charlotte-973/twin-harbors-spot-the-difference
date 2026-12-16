// Twin Harbors scenes: three hand-drawn-in-code pictures. Each level draws the same
// scene twice; the right-hand copy is drawn with a set of "altered" difference ids,
// and each difference also carries the click target (x, y, radius) in scene space.
// Scene space is always 600x480; the renderer scales it into each panel.

export const SCENE_W = 600;
export const SCENE_H = 480;

const INK = 'rgba(34,28,52,0.55)';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill, stroke = true) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
}
function ell(c, x, y, rx, ry, fill, stroke = false) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
}
function poly(c, pts, fill, stroke = true) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = INK; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke(); }
}
function line(c, x1, y1, x2, y2, color, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function grad(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function cloud(c, x, y, s, fill) {
  ell(c, x, y, 42 * s, 17 * s, fill);
  ell(c, x - 30 * s, y + 5 * s, 28 * s, 13 * s, fill);
  ell(c, x + 32 * s, y + 5 * s, 30 * s, 14 * s, fill);
  ell(c, x + 2 * s, y - 10 * s, 26 * s, 15 * s, fill);
}
function gull(c, x, y, s, flap) {
  c.beginPath();
  c.moveTo(x - 16 * s, y + flap * s);
  c.quadraticCurveTo(x - 6 * s, y - 8 * s, x, y);
  c.quadraticCurveTo(x + 6 * s, y - 8 * s, x + 16 * s, y + flap * s);
  c.strokeStyle = '#33506b'; c.lineWidth = 2.6 * s; c.lineCap = 'round'; c.stroke();
  ell(c, x, y + 2 * s, 6 * s, 3.4 * s, '#ffffff');
}
function pine(c, x, y, s, dark, light) {
  poly(c, [[x - 4 * s, y], [x + 4 * s, y], [x + 3 * s, y - 26 * s], [x - 3 * s, y - 26 * s]], '#4a3428', false);
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * s, ty = y - (18 + i * 24) * s;
    poly(c, [[x - w, ty], [x + w, ty], [x, ty - 34 * s]], i % 2 ? light : dark);
  }
}
function cat(c, x, y, body, stripe) {
  ell(c, x, y, 17, 12, body, true);                       // body
  circ(c, x + 13, y - 13, 10, body);                      // head
  poly(c, [[x + 6, y - 20], [x + 9, y - 29], [x + 13, y - 21]], body);
  poly(c, [[x + 15, y - 21], [x + 20, y - 29], [x + 22, y - 19]], body);
  c.beginPath();                                          // tail curl
  c.moveTo(x - 15, y + 4);
  c.quadraticCurveTo(x - 30, y + 2, x - 27, y - 13);
  c.strokeStyle = body; c.lineWidth = 6; c.lineCap = 'round'; c.stroke();
  line(c, x - 4, y - 10, x - 4, y - 2, stripe, 3);
  line(c, x + 3, y - 11, x + 3, y - 3, stripe, 3);
  circ(c, x + 16, y - 14, 1.8, '#26304a', false);         // eye
  line(c, x + 20, y - 9, x + 27, y - 10, 'rgba(38,48,74,.6)', 1.2);
  line(c, x + 20, y - 7, x + 27, y - 5, 'rgba(38,48,74,.6)', 1.2);
  ell(c, x + 8, y + 11, 8, 3.5, body, true);              // paws
}

// ---------------------------------------------------------------- Level 1: harbor
function drawHarbor(c, alt, t) {
  c.fillStyle = grad(c, 0, 310, [[0, '#8fd0f2'], [0.55, '#cdeffb'], [1, '#ffe9c4']]);
  c.fillRect(0, 0, 600, 312);
  // sun (difference: rays)
  const sx = 92, sy = 86;
  if (!alt.has('sun')) {
    c.save(); c.translate(sx, sy); c.rotate(Math.sin(t * 0.2) * 0.05);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(c, Math.cos(a) * 44, Math.sin(a) * 44, Math.cos(a) * 58, Math.sin(a) * 58, '#ffb340', 5);
    }
    c.restore();
  }
  circ(c, sx, sy, 34, '#ffd94d');
  circ(c, sx - 10, sy - 8, 12, 'rgba(255,255,255,.45)', false);
  cloud(c, 232, 66, 1, 'rgba(255,255,255,.95)');
  cloud(c, 428, 50, 0.8, 'rgba(255,255,255,.9)');
  cloud(c, 528, 116, 0.65, 'rgba(255,255,255,.85)');
  cloud(c, 150, 140, 0.6, 'rgba(255,255,255,.8)');
  // gulls (difference: middle gull)
  const flap = Math.sin(t * 3) * 3;
  gull(c, 268, 118, 1, flap);
  if (!alt.has('gull')) gull(c, 358, 98, 1.15, -flap);
  gull(c, 448, 150, 0.85, flap);
  gull(c, 196, 176, 0.7, -flap);
  // distant hills
  poly(c, [[0, 312], [0, 268], [90, 238], [190, 272], [300, 246], [420, 280], [600, 258], [600, 312]], '#7fb6a4', false);
  poly(c, [[0, 312], [0, 292], [140, 268], [320, 296], [480, 274], [600, 296], [600, 312]], '#5d9c86', false);
  // shore houses
  const houses = [
    { x: 26, w: 62, h: 52, wall: '#fff3d6', roof: '#d95f4b' },
    { x: 98, w: 70, h: 62, wall: '#ffe3ec', roof: '#7a4b8f' },
    { x: 178, w: 58, h: 48, wall: '#e2f2ff', roof: '#2e7d9b' },
  ];
  for (const hs of houses) {
    const top = 312 - hs.h;
    c.fillStyle = hs.wall; c.fillRect(hs.x, top, hs.w, hs.h);
    c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(hs.x, top, hs.w, hs.h);
    poly(c, [[hs.x - 6, top + 2], [hs.x + hs.w + 6, top + 2], [hs.x + hs.w / 2, top - 26]], hs.roof);
    c.fillStyle = '#8a5a3b'; c.fillRect(hs.x + hs.w / 2 - 8, 312 - 26, 16, 26);
    c.strokeRect(hs.x + hs.w / 2 - 8, 312 - 26, 16, 26);
  }
  // windows (difference: middle house window lit)
  const win = (x, y, lit) => {
    c.fillStyle = lit ? '#ffd94d' : '#4e7396';
    c.fillRect(x, y, 15, 17); c.strokeStyle = INK; c.strokeRect(x, y, 15, 17);
    line(c, x + 7.5, y, x + 7.5, y + 17, INK, 1.4);
  };
  win(38, 272, true); win(62, 272, false);
  win(112, 264, !alt.has('window')); win(146, 264, true);
  win(192, 276, false); win(214, 276, true);
  // sea
  c.fillStyle = grad(c, 312, 480, [[0, '#37b8c9'], [0.5, '#1d8fb5'], [1, '#146b96']]);
  c.fillRect(0, 312, 600, 168);
  const r = rng(42);
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = r() * 600, y = 322 + r() * 148, w = 12 + r() * 26;
    const bob = Math.sin(t * 1.6 + i * 1.7) * 1.6;
    c.beginPath(); c.arc(x, y + bob, w / 2, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  }
  ell(c, 92, 330, 46, 6, 'rgba(255,217,77,.35)');         // sun glitter
  ell(c, 92, 352, 34, 5, 'rgba(255,217,77,.28)');
  ell(c, 92, 374, 24, 4, 'rgba(255,217,77,.22)');
  // lighthouse on rocks (difference: lamp lit)
  poly(c, [[452, 348], [478, 318], [540, 312], [576, 336], [584, 356], [452, 356]], '#6b7a8d');
  poly(c, [[470, 340], [500, 322], [548, 330], [560, 348], [478, 350]], '#8595a9', false);
  const lx = 520;
  for (let i = 0; i < 5; i++) {
    const y = 196 + i * 26, wTop = 21 - i * -1.6, wBot = 21 + (i + 1) * 1.6;
    poly(c, [[lx - wTop, y], [lx + wTop, y], [lx + wBot, y + 26], [lx - wBot, y + 26]],
      i % 2 ? '#f4f6f8' : '#e5534b');
  }
  c.fillStyle = '#33506b'; c.fillRect(lx - 26, 188, 52, 9); c.strokeRect(lx - 26, 188, 52, 9);
  const lampLit = !alt.has('lamp');
  if (lampLit) {
    const g = c.createRadialGradient(lx, 168, 4, lx, 168, 62);
    g.addColorStop(0, 'rgba(255,224,120,.85)'); g.addColorStop(1, 'rgba(255,224,120,0)');
    c.fillStyle = g; c.beginPath(); c.arc(lx, 168, 62, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = lampLit ? '#ffe27a' : '#7fa8bd';
  c.fillRect(lx - 15, 152, 30, 32);
  c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(lx - 15, 152, 30, 32);
  line(c, lx, 152, lx, 184, INK, 1.6);
  poly(c, [[lx - 21, 152], [lx + 21, 152], [lx, 126]], '#33506b');
  circ(c, lx, 122, 4, '#e5534b');
  c.fillStyle = '#33506b'; c.fillRect(lx - 8, 292, 16, 26); c.strokeRect(lx - 8, 292, 16, 26);
  // big sailboat (difference: flag colour)
  const bx = 300, by = 372 + Math.sin(t * 1.3) * 2;
  ell(c, bx, by + 34, 86, 8, 'rgba(10,60,90,.35)');
  line(c, bx, by - 118, bx, by + 6, '#6b4a2f', 5);
  poly(c, [[bx + 5, by - 112], [bx + 5, by - 8], [bx + 66, by - 8]], '#fff8ea');
  poly(c, [[bx - 5, by - 100], [bx - 5, by - 8], [bx - 54, by - 8]], '#ffe3b3');
  circ(c, bx + 28, by - 46, 13, '#ffb340');                // sail sun motif
  line(c, bx - 5, by - 100, bx - 54, by - 8, 'rgba(107,74,47,.6)', 1.6);
  const wave = Math.sin(t * 5) * 3;
  poly(c, [[bx, by - 118], [bx + 34, by - 110 + wave], [bx, by - 100]],
    alt.has('flag') ? '#8b5cf6' : '#e5534b');
  poly(c, [[bx - 78, by], [bx + 82, by], [bx + 58, by + 30], [bx - 52, by + 30]], '#b5542f');
  c.fillStyle = '#8a3d20'; c.fillRect(bx - 78, by - 4, 160, 9); c.strokeRect(bx - 78, by - 4, 160, 9);
  for (const px of [-44, -14, 16, 46]) circ(c, bx + px, by + 14, 6, '#ffe9a8');
  // small fishing boat (difference: lantern)
  const fx = 408, fy = 404 + Math.sin(t * 1.7 + 2) * 2;
  ell(c, fx, fy + 24, 58, 6, 'rgba(10,60,90,.35)');
  poly(c, [[fx - 54, fy], [fx + 56, fy], [fx + 38, fy + 22], [fx - 36, fy + 22]], '#2e7d6b');
  c.fillStyle = '#22604f'; c.fillRect(fx - 54, fy - 4, 110, 8); c.strokeRect(fx - 54, fy - 4, 110, 8);
  line(c, fx + 34, fy - 4, fx + 40, fy - 34, '#6b4a2f', 4);
  if (!alt.has('lantern')) {
    const g = c.createRadialGradient(fx + 42, fy - 40, 2, fx + 42, fy - 40, 30);
    g.addColorStop(0, 'rgba(255,214,110,.9)'); g.addColorStop(1, 'rgba(255,214,110,0)');
    c.fillStyle = g; c.beginPath(); c.arc(fx + 42, fy - 40, 30, 0, Math.PI * 2); c.fill();
    rr(c, fx + 34, fy - 50, 16, 20, 4); c.fillStyle = '#ffd66e'; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    line(c, fx + 34, fy - 40, fx + 50, fy - 40, INK, 1.4);
  }
  ell(c, fx - 22, fy - 8, 20, 9, '#d9b380', true);        // net bundle
  circ(c, fx + 2, fy - 10, 9, '#e5534b');                 // float
  // buoy (difference: colour)
  const ux = 552, uy = 440 + Math.sin(t * 2 + 1) * 2.5;
  ell(c, ux, uy + 14, 26, 5, 'rgba(10,60,90,.35)');
  poly(c, [[ux - 15, uy + 12], [ux + 15, uy + 12], [ux + 9, uy - 12], [ux - 9, uy - 12]],
    alt.has('buoy') ? '#2fae6e' : '#e5534b');
  c.fillStyle = '#ffffff'; c.fillRect(ux - 12, uy - 2, 24, 7); c.strokeRect(ux - 12, uy - 2, 24, 7);
  circ(c, ux, uy - 17, 5, '#ffd94d');
  // dock foreground
  poly(c, [[0, 480], [0, 438], [252, 430], [268, 480]], '#9a6a44');
  for (let i = 0; i < 6; i++) line(c, 4 + i * 44, 480, 16 + i * 42, 436 - i * 1.2, 'rgba(70,44,24,.55)', 2.4);
  line(c, 0, 440, 254, 432, 'rgba(70,44,24,.7)', 3);
  for (const px of [30, 128, 226]) { c.fillStyle = '#6b4a2f'; c.fillRect(px, 428, 12, 34); c.strokeRect(px, 428, 12, 34); }
  // crates and barrels
  const crate = (x, y, s, col) => {
    c.fillStyle = col; c.fillRect(x, y, s, s); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x, y, s, s);
    line(c, x, y, x + s, y + s, 'rgba(70,44,24,.5)', 2);
    line(c, x + s, y, x, y + s, 'rgba(70,44,24,.5)', 2);
  };
  crate(158, 396, 38, '#c98d54'); crate(166, 364, 32, '#dba968');
  const barrel = (x, y) => {
    ell(c, x, y, 15, 6, '#a9713f', true);
    c.fillStyle = '#b97f47'; c.fillRect(x - 15, y, 30, 32);
    c.strokeStyle = INK; c.strokeRect(x - 15, y, 30, 32);
    line(c, x - 15, y + 10, x + 15, y + 10, '#5d4028', 3);
    line(c, x - 15, y + 24, x + 15, y + 24, '#5d4028', 3);
  };
  barrel(222, 400); barrel(52, 404);
  // cat on the dock (difference: cat missing)
  if (!alt.has('cat')) cat(c, 108, 420, '#f39c3d', '#c96a1e');
  else { ell(c, 108, 428, 20, 6, 'rgba(70,44,24,.35)'); }
  // rope coil
  c.beginPath(); c.ellipse(140, 448, 17, 6, 0, 0, Math.PI * 2);
  c.strokeStyle = '#d9b380'; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.ellipse(140, 448, 9, 3.4, 0, 0, Math.PI * 2); c.stroke();
}

// ---------------------------------------------------------------- Level 2: market
function stall(c, x, w, awnA, awnB, wood) {
  // posts + counter
  c.fillStyle = wood;
  c.fillRect(x + 6, 236, 9, 196); c.fillRect(x + w - 15, 236, 9, 196);
  c.strokeStyle = INK; c.lineWidth = 2;
  c.strokeRect(x + 6, 236, 9, 196); c.strokeRect(x + w - 15, 236, 9, 196);
  c.fillStyle = '#a9713f'; c.fillRect(x, 348, w, 84);
  c.strokeRect(x, 348, w, 84);
  for (let i = 1; i < 5; i++) line(c, x + (w / 5) * i, 352, x + (w / 5) * i, 428, 'rgba(70,44,24,.45)', 2);
  c.fillStyle = '#c98d54'; c.fillRect(x - 6, 338, w + 12, 14); c.strokeRect(x - 6, 338, w + 12, 14);
  // striped awning with scalloped edge
  const stripes = 7, sw = (w + 24) / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = x - 12 + i * sw;
    poly(c, [[sx, 196], [sx + sw, 196], [sx + sw - 4, 240], [sx + 4, 240]], i % 2 ? awnB : awnA, false);
    c.beginPath(); c.arc(sx + sw / 2, 240, sw / 2 - 3, 0, Math.PI);
    c.fillStyle = i % 2 ? awnB : awnA; c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
  }
  line(c, x - 12, 196, x + w + 12, 196, INK, 2.4);
}
function pile(c, x, y, colA, colB, seed, r = 11) {
  const rand = rng(seed);
  const rows = [[-34, 0], [-17, 0], [0, 0], [17, 0], [34, 0], [-25, -15], [-8, -15], [9, -15], [26, -15], [-16, -29], [1, -29], [18, -29], [0, -42]];
  for (const [dx, dy] of rows) circ(c, x + dx + (rand() - 0.5) * 3, y + dy, r, rand() > 0.5 ? colA : colB);
}
function drawMarket(c, alt, t) {
  c.fillStyle = grad(c, 0, 300, [[0, '#7ec8f7'], [0.7, '#c9efff'], [1, '#fff3cf']]);
  c.fillRect(0, 0, 600, 480);
  circ(c, 548, 58, 27, '#ffd94d');
  cloud(c, 96, 52, 0.75, 'rgba(255,255,255,.95)');
  cloud(c, 470, 96, 0.6, 'rgba(255,255,255,.9)');
  // backdrop buildings
  const blds = [
    { x: -8, w: 108, h: 168, col: '#f6d8a8' }, { x: 104, w: 92, h: 138, col: '#f2b8c6' },
    { x: 404, w: 92, h: 146, col: '#b8ddf2' }, { x: 500, w: 108, h: 176, col: '#f9e3ae' },
  ];
  for (const b of blds) {
    const top = 300 - b.h;
    c.fillStyle = b.col; c.fillRect(b.x, top, b.w, b.h);
    c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(b.x, top, b.w, b.h);
    poly(c, [[b.x - 4, top], [b.x + b.w + 4, top], [b.x + b.w - 14, top - 22], [b.x + 14, top - 22]], '#b5542f');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const wx = b.x + 14 + i * (b.w - 28) / 2 - 8, wy = top + 18 + j * 44;
      c.fillStyle = '#dff2ff'; c.fillRect(wx, wy, 17, 24); c.strokeRect(wx, wy, 17, 24);
      line(c, wx + 8.5, wy, wx + 8.5, wy + 24, INK, 1.2);
    }
  }
  // clock tower (difference: clock hands)
  c.fillStyle = '#e8dcc4'; c.fillRect(258, 118, 84, 196);
  c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(258, 118, 84, 196);
  poly(c, [[250, 118], [350, 118], [300, 58]], '#2e7d9b');
  circ(c, 300, 52, 5, '#ffd94d');
  circ(c, 300, 158, 30, '#fffdf4');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, 300 + Math.cos(a) * 24, 158 + Math.sin(a) * 24, 300 + Math.cos(a) * 27, 158 + Math.sin(a) * 27, '#33506b', 2);
  }
  const hourA = alt.has('clock') ? -0.4 : -2.2;           // ~5:00 vs ~10:10
  const minA = alt.has('clock') ? -Math.PI / 2 : -Math.PI / 2 + 1.05;
  line(c, 300, 158, 300 + Math.cos(hourA) * 15, 158 + Math.sin(hourA) * 15, '#26304a', 4.5);
  line(c, 300, 158, 300 + Math.cos(minA) * 22, 158 + Math.sin(minA) * 22, '#26304a', 3.2);
  circ(c, 300, 158, 3.6, '#e5534b', false);
  c.fillStyle = '#8a5a3b'; c.fillRect(284, 262, 32, 52); c.strokeRect(284, 262, 32, 52);
  c.beginPath(); c.arc(300, 262, 16, Math.PI, 0); c.fillStyle = '#8a5a3b'; c.fill(); c.stroke();
  // bunting (difference: one flag colour)
  const flagCols = ['#e5534b', '#ffb340', '#2fae6e', '#4f9dd8', '#e86aa8'];
  const bunt = (x1, y1, x2, y2, sag, seedOff) => {
    c.beginPath(); c.moveTo(x1, y1);
    c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
    c.strokeStyle = 'rgba(51,80,107,.75)'; c.lineWidth = 2; c.stroke();
    for (let i = 1; i < 10; i++) {
      const u = i / 10;
      const x = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * ((x1 + x2) / 2) + u * u * x2;
      const y = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * (Math.max(y1, y2) + sag) + u * u * y2;
      let col = flagCols[(i + seedOff) % flagCols.length];
      if (seedOff === 0 && i === 3 && alt.has('bunting')) col = '#8b5cf6';
      const sway = Math.sin(t * 2.4 + i) * 1.6;
      poly(c, [[x - 10, y], [x + 10, y], [x + sway, y + 22]], col);
    }
  };
  bunt(-6, 128, 258, 104, 52, 0);
  bunt(342, 104, 606, 128, 52, 2);
  // cobbled ground
  c.fillStyle = grad(c, 420, 480, [[0, '#d9c39a'], [1, '#bfa176']]);
  c.fillRect(0, 420, 600, 60);
  const r = rng(7);
  c.strokeStyle = 'rgba(120,92,58,.5)'; c.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    c.beginPath(); c.ellipse(r() * 600, 428 + r() * 46, 16 + r() * 14, 5 + r() * 3, 0, 0, Math.PI * 2); c.stroke();
  }
  ell(c, 105, 440, 96, 9, 'rgba(90,64,36,.25)');
  ell(c, 300, 440, 96, 9, 'rgba(90,64,36,.25)');
  ell(c, 492, 440, 96, 9, 'rgba(90,64,36,.25)');
  // stalls (difference: left awning colour)
  stall(c, 22, 168, alt.has('awning') ? '#2fae6e' : '#e5534b', '#fff6e8', '#8a5a3b');
  stall(c, 216, 168, '#2e9b8f', '#fff6e8', '#8a5a3b');
  stall(c, 410, 168, '#8b5cf6', '#fff6e8', '#8a5a3b');
  // fruit stall goods (difference: one green apple)
  pile(c, 66, 332, '#e5534b', '#c93b34', 11);
  pile(c, 138, 332, '#ffb340', '#f28c28', 12);
  if (!alt.has('apple')) circ(c, 66, 290, 11, '#7ed957');
  else circ(c, 66, 290, 11, '#e5534b');
  line(c, 66, 280, 69, 272, '#5d4028', 2.4);
  ell(c, 72, 275, 6, 3.4, '#2fae6e');
  // hanging scale + jars on fruit stall
  line(c, 168, 252, 168, 282, '#33506b', 2);
  poly(c, [[148, 296], [188, 296], [168, 282]], '#c9a227');
  for (const [jx, col] of [[40, '#e86aa8'], [58, '#ffb340']]) {
    rr(c, jx, 300, 15, 22, 4); c.fillStyle = col; c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#8a5a3b'; c.fillRect(jx + 2, 295, 11, 6); c.strokeRect(jx + 2, 295, 11, 6);
  }
  // bread stall (differences: sign, extra loaf)
  const loaf = (x, y, s = 1) => {
    ell(c, x, y, 21 * s, 12 * s, '#e0a458', true);
    for (let i = -1; i <= 1; i++) line(c, x + i * 10 * s - 4, y - 7 * s, x + i * 10 * s + 2, y - 2 * s, '#b97a34', 2.4);
  };
  loaf(256, 330); loaf(300, 330); loaf(344, 330);
  loaf(278, 312); loaf(322, 312);
  if (alt.has('loaf')) loaf(300, 356, 0.92);
  // pretzels hanging
  for (const px of [238, 362]) {
    c.beginPath(); c.arc(px, 282, 13, 0, Math.PI * 2);
    c.strokeStyle = '#c97e35'; c.lineWidth = 7; c.stroke();
    line(c, px - 8, 274, px + 8, 290, '#c97e35', 5);
    line(c, px + 8, 274, px - 8, 290, '#c97e35', 5);
    circ(c, px - 4, 272, 1.6, '#fff6e8', false); circ(c, px + 5, 280, 1.6, '#fff6e8', false);
  }
  // hanging sign over bread stall (difference: wheat vs fish)
  line(c, 300, 252, 300, 264, '#5d4028', 3);
  rr(c, 272, 264, 56, 34, 8); c.fillStyle = '#fff3d6'; c.fill();
  c.strokeStyle = '#8a5a3b'; c.lineWidth = 3; c.stroke();
  if (!alt.has('sign')) {
    line(c, 300, 292, 300, 272, '#c9a227', 3);
    for (let i = 0; i < 3; i++) {
      ell(c, 292, 276 + i * 6, 6, 3.4, '#e8b93c');
      ell(c, 308, 276 + i * 6, 6, 3.4, '#e8b93c');
    }
  } else {
    ell(c, 298, 281, 15, 8, '#4f9dd8', true);
    poly(c, [[311, 281], [322, 272], [322, 290]], '#4f9dd8');
    circ(c, 290, 279, 2.2, '#26304a', false);
  }
  // flower stall (difference: sunflower vs pink blooms)
  const bucket = (x, cols, seed) => {
    poly(c, [[x - 20, 338], [x + 20, 338], [x + 15, 300], [x - 15, 300]], '#7d8ca3');
    const rand = rng(seed);
    for (let i = 0; i < 7; i++) {
      const fx = x - 16 + rand() * 32, fy = 272 + rand() * 26;
      line(c, x, 306, fx, fy + 6, '#2e7d4f', 2.4);
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        ell(c, fx + Math.cos(a) * 7, fy + Math.sin(a) * 7, 5.4, 3.6, cols[i % cols.length]);
      }
      circ(c, fx, fy, 4.4, '#8a5a2b', false);
    }
  };
  bucket(452, alt.has('flowers') ? ['#e86aa8', '#f28bb4'] : ['#ffd94d', '#ffb340'], 21);
  bucket(536, ['#e5534b', '#f28c28'], 22);
  // watering can
  ell(c, 494, 330, 15, 11, '#2e9b8f', true);
  line(c, 482, 324, 466, 312, '#2e9b8f', 5);
  circ(c, 464, 311, 5, '#226f65');
  // balloons (difference: one balloon missing)
  const balloons = [
    { x: 540, y: 168, col: '#e5534b' }, { x: 562, y: 150, col: '#4f9dd8' },
    { x: 554, y: 196, col: '#ffb340' }, { x: 524, y: 196, col: '#2fae6e' },
  ];
  balloons.forEach((b, i) => {
    if (alt.has('balloon') && i === 1) return;
    const bob = Math.sin(t * 1.8 + i * 1.4) * 3;
    c.beginPath(); c.moveTo(556, 300);
    c.quadraticCurveTo(b.x - 8, (b.y + 300) / 2, b.x, b.y + 26 + bob);
    c.strokeStyle = 'rgba(51,80,107,.6)'; c.lineWidth = 1.6; c.stroke();
    ell(c, b.x, b.y + bob, 17, 21, b.col, true);
    ell(c, b.x - 6, b.y - 7 + bob, 5, 8, 'rgba(255,255,255,.5)');
    poly(c, [[b.x - 4, b.y + 21 + bob], [b.x + 4, b.y + 21 + bob], [b.x, b.y + 27 + bob]], b.col);
  });
  // dog in front (difference: bandana colour)
  const dx = 300, dy = 452;
  ell(c, dx, dy + 14, 34, 6, 'rgba(90,64,36,.3)');
  ell(c, dx, dy, 26, 15, '#d9a05b', true);
  circ(c, dx + 24, dy - 14, 13, '#d9a05b');
  ell(c, dx + 17, dy - 20, 6, 11, '#a9713f', true);       // ear
  ell(c, dx + 35, dy - 9, 8, 6, '#e8bc82', true);         // muzzle
  circ(c, dx + 41, dy - 11, 3, '#26304a', false);
  circ(c, dx + 27, dy - 17, 2.2, '#26304a', false);
  poly(c, [[dx + 12, dy - 6], [dx + 30, dy - 6], [dx + 21, dy + 8]],
    alt.has('dog') ? '#2e9b8f' : '#e5534b');              // bandana
  c.beginPath(); c.moveTo(dx - 24, dy - 4);
  c.quadraticCurveTo(dx - 40, dy - 14, dx - 36, dy - 26 + Math.sin(t * 6) * 3);
  c.strokeStyle = '#d9a05b'; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
  for (const lx of [-16, 14]) { c.fillStyle = '#d9a05b'; c.fillRect(dx + lx, dy + 8, 9, 14); c.strokeRect(dx + lx, dy + 8, 9, 14); }
  // potted plant + crates at the sides
  poly(c, [[36, 446], [68, 446], [62, 416], [42, 416]], '#b5542f');
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.42;
    ell(c, 52 + Math.cos(a) * 20, 414 + Math.sin(a) * 20, 11, 5.5, i % 2 ? '#2fae6e' : '#35c47c');
  }
  c.fillStyle = '#c98d54'; c.fillRect(120, 424, 36, 30); c.strokeRect(120, 424, 36, 30);
  line(c, 120, 424, 156, 454, 'rgba(70,44,24,.5)', 2);
  line(c, 156, 424, 120, 454, 'rgba(70,44,24,.5)', 2);
  pile(c, 138, 420, '#e5534b', '#ffb340', 31, 8);
  c.fillStyle = '#c98d54'; c.fillRect(448, 424, 36, 30); c.strokeRect(448, 424, 36, 30);
  line(c, 448, 424, 484, 454, 'rgba(70,44,24,.5)', 2);
  line(c, 484, 424, 448, 454, 'rgba(70,44,24,.5)', 2);
}

// ---------------------------------------------------------------- Level 3: night garden
function drawNight(c, alt, t) {
  c.fillStyle = grad(c, 0, 480, [[0, '#101736'], [0.55, '#1d2a5e'], [1, '#2c3a6e']]);
  c.fillRect(0, 0, 600, 480);
  // stars (difference: one bright star)
  const r = rng(99);
  for (let i = 0; i < 110; i++) {
    const x = r() * 600, y = r() * 300, s = 0.8 + r() * 1.7;
    const tw = 0.55 + 0.45 * Math.sin(t * 2 + i * 2.3);
    circ(c, x, y, s, `rgba(255,246,200,${(0.5 + 0.5 * tw).toFixed(2)})`, false);
  }
  const star4 = (x, y, s, col) => {
    poly(c, [[x, y - s], [x + s * 0.28, y - s * 0.28], [x + s, y], [x + s * 0.28, y + s * 0.28],
             [x, y + s], [x - s * 0.28, y + s * 0.28], [x - s, y], [x - s * 0.28, y - s * 0.28]], col, false);
  };
  star4(120, 70, 9, '#fff3b0'); star4(330, 52, 7, '#ffe9a8'); star4(420, 150, 6, '#fff3b0');
  if (!alt.has('star')) star4(212, 96, 11, '#fff8d6');
  // shooting star trail
  c.save(); c.globalAlpha = 0.8;
  line(c, 356, 96, 402, 72, 'rgba(255,248,214,.85)', 3);
  line(c, 362, 102, 398, 82, 'rgba(255,248,214,.4)', 2);
  c.restore();
  star4(404, 70, 7, '#ffffff');
  // moon (difference: full vs crescent)
  const mx = 500, my = 86;
  const glow = c.createRadialGradient(mx, my, 10, mx, my, 92);
  glow.addColorStop(0, 'rgba(255,240,190,.5)'); glow.addColorStop(1, 'rgba(255,240,190,0)');
  c.fillStyle = glow; c.beginPath(); c.arc(mx, my, 92, 0, Math.PI * 2); c.fill();
  circ(c, mx, my, 38, '#f7e8b8');
  circ(c, mx - 13, my - 9, 8, 'rgba(214,190,130,.8)', false);
  circ(c, mx + 12, my + 14, 6, 'rgba(214,190,130,.8)', false);
  circ(c, mx + 18, my - 16, 5, 'rgba(214,190,130,.7)', false);
  if (alt.has('moon')) {
    c.beginPath(); c.arc(mx + 24, my - 8, 33, 0, Math.PI * 2);
    c.fillStyle = '#16204a'; c.fill();
  }
  cloud(c, 150, 150, 0.85, 'rgba(70,84,140,.55)');
  cloud(c, 452, 176, 0.7, 'rgba(70,84,140,.5)');
  // hills + ground
  poly(c, [[0, 480], [0, 330], [130, 292], [300, 332], [460, 300], [600, 336], [600, 480]], '#22355c', false);
  poly(c, [[0, 480], [0, 392], [180, 362], [400, 392], [600, 368], [600, 480]], '#2c4a63', false);
  poly(c, [[0, 480], [0, 436], [220, 414], [440, 436], [600, 420], [600, 480]], '#35604f', false);
  // pines
  pine(c, 36, 372, 1.15, '#173d33', '#1f5040');
  pine(c, 566, 384, 1.3, '#173d33', '#1f5040');
  pine(c, 522, 356, 0.85, '#173d33', '#1f5040');
  pine(c, 84, 344, 0.8, '#173d33', '#1f5040');
  // observatory (difference: telescope raised / window)
  const ox = 148, oy = 392;
  ell(c, ox, oy + 6, 86, 10, 'rgba(6,12,30,.45)');
  c.fillStyle = '#8d99b8'; c.fillRect(ox - 58, oy - 78, 116, 82);
  c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(ox - 58, oy - 78, 116, 82);
  for (let i = 1; i < 4; i++) line(c, ox - 58, oy - 78 + i * 20, ox + 58, oy - 78 + i * 20, 'rgba(40,50,80,.4)', 1.6);
  c.beginPath(); c.arc(ox, oy - 78, 58, Math.PI, 0);
  c.fillStyle = '#c7d2e8'; c.fill(); c.stroke();
  c.beginPath(); c.arc(ox, oy - 78, 44, Math.PI, 0);
  c.strokeStyle = 'rgba(40,50,80,.45)'; c.lineWidth = 2; c.stroke();
  // dome slit + telescope (difference)
  const raised = alt.has('scope');
  poly(c, [[ox + 6, oy - 134], [ox + 34, oy - 118], [ox + 26, oy - 80], [ox + 2, oy - 80]], '#2a3560');
  c.save();
  c.translate(ox + 14, oy - 104);
  c.rotate(raised ? -0.95 : -0.45);
  rr(c, -6, -52, 15, 58, 6); c.fillStyle = '#e8b93c'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  rr(c, -8, -58, 19, 12, 4); c.fillStyle = '#b5542f'; c.fill(); c.stroke();
  c.restore();
  circ(c, ox + 14, oy - 104, 6, '#33506b');
  // door + window
  c.fillStyle = '#5d4a7a'; c.fillRect(ox - 14, oy - 44, 28, 48); c.strokeRect(ox - 14, oy - 44, 28, 48);
  circ(c, ox + 8, oy - 20, 3, '#ffd94d', false);
  c.fillStyle = '#ffd66e'; c.fillRect(ox - 46, oy - 62, 20, 22); c.strokeRect(ox - 46, oy - 62, 20, 22);
  line(c, ox - 36, oy - 62, ox - 36, oy - 40, INK, 1.4);
  c.fillStyle = '#ffd66e'; c.fillRect(ox + 28, oy - 62, 20, 22); c.strokeRect(ox + 28, oy - 62, 20, 22);
  line(c, ox + 38, oy - 62, ox + 38, oy - 40, INK, 1.4);
  // tent (difference: door glow)
  const tx = 330, ty = 430;
  ell(c, tx, ty + 8, 92, 10, 'rgba(6,12,30,.45)');
  poly(c, [[tx - 84, ty], [tx + 84, ty], [tx, ty - 96]], '#e07a3f');
  poly(c, [[tx - 84, ty], [tx, ty - 96], [tx - 30, ty]], '#c9642f', false);
  line(c, tx, ty - 96, tx, ty - 116, '#8a5a3b', 3.4);
  poly(c, [[tx, ty - 116], [tx + 26, ty - 108 + Math.sin(t * 4) * 2], [tx, ty - 100]], '#4f9dd8');
  const doorOpen = !alt.has('tent');
  if (doorOpen) {
    const g = c.createRadialGradient(tx, ty - 34, 4, tx, ty - 34, 66);
    g.addColorStop(0, 'rgba(255,205,110,.75)'); g.addColorStop(1, 'rgba(255,205,110,0)');
    c.fillStyle = g; c.beginPath(); c.arc(tx, ty - 34, 66, 0, Math.PI * 2); c.fill();
  }
  poly(c, [[tx - 27, ty], [tx + 27, ty], [tx, ty - 62]], doorOpen ? '#ffd66e' : '#9c4f24');
  line(c, tx, ty - 62, tx, ty, INK, 1.8);
  // string lights from tent to tree
  c.beginPath(); c.moveTo(tx + 70, ty - 60);
  c.quadraticCurveTo(470, 330, 552, 300);
  c.strokeStyle = 'rgba(20,26,52,.8)'; c.lineWidth = 2; c.stroke();
  const bulbCols = ['#ffd66e', '#ff9d76', '#8fe3ff', '#ffb3d9'];
  for (let i = 1; i < 8; i++) {
    const u = i / 8;
    const x = (1 - u) * (1 - u) * (tx + 70) + 2 * (1 - u) * u * 470 + u * u * 552;
    const y = (1 - u) * (1 - u) * (ty - 60) + 2 * (1 - u) * u * 330 + u * u * 300;
    const tw = 0.7 + 0.3 * Math.sin(t * 3 + i * 1.9);
    circ(c, x, y + 7, 5.5 * tw + 2, bulbCols[i % 4], false);
    line(c, x, y, x, y + 4, 'rgba(20,26,52,.8)', 2);
  }
  // branch + owl (difference: owl missing)
  c.beginPath(); c.moveTo(600, 250);
  c.quadraticCurveTo(548, 238, 508, 248);
  c.strokeStyle = '#3d2c22'; c.lineWidth = 10; c.lineCap = 'round'; c.stroke();
  ell(c, 566, 228, 26, 13, '#1f5040'); ell(c, 592, 240, 22, 12, '#265c49');
  if (!alt.has('owl')) {
    const wx = 526, wy = 222;
    ell(c, wx, wy, 17, 21, '#8a6a4a', true);
    ell(c, wx, wy + 7, 11, 13, '#e8d8b8');
    poly(c, [[wx - 14, wy - 16], [wx - 8, wy - 27], [wx - 3, wy - 17]], '#8a6a4a');
    poly(c, [[wx + 14, wy - 16], [wx + 8, wy - 27], [wx + 3, wy - 17]], '#8a6a4a');
    circ(c, wx - 7, wy - 9, 6.4, '#fff6e0', false);
    circ(c, wx + 7, wy - 9, 6.4, '#fff6e0', false);
    circ(c, wx - 7, wy - 9, 3, '#26304a', false);
    circ(c, wx + 7, wy - 9, 3, '#26304a', false);
    poly(c, [[wx - 3.4, wy - 2], [wx + 3.4, wy - 2], [wx, wy + 3]], '#ffb340', false);
    line(c, wx - 16, wy + 2, wx - 11, wy + 14, '#6e5238', 4);
    line(c, wx + 16, wy + 2, wx + 11, wy + 14, '#6e5238', 4);
  }
  // lantern post (difference: lantern lit)
  line(c, 452, 404, 452, 338, '#3d2c22', 6);
  line(c, 452, 338, 470, 338, '#3d2c22', 5);
  const lit = !alt.has('lantern');
  if (lit) {
    const g = c.createRadialGradient(472, 358, 3, 472, 358, 44);
    g.addColorStop(0, 'rgba(255,214,110,.85)'); g.addColorStop(1, 'rgba(255,214,110,0)');
    c.fillStyle = g; c.beginPath(); c.arc(472, 358, 44, 0, Math.PI * 2); c.fill();
  }
  line(c, 470, 338, 472, 346, '#3d2c22', 2.4);
  rr(c, 462, 346, 20, 25, 5);
  c.fillStyle = lit ? '#ffd66e' : '#5a6a8a'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  poly(c, [[459, 346], [485, 346], [472, 336]], '#33506b');
  // campfire (difference: kettle)
  const cx = 448, cy = 452;
  ell(c, cx, cy + 10, 46, 8, 'rgba(6,12,30,.5)');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI;
    ell(c, cx + Math.cos(a) * 34, cy + 8 - Math.sin(a) * 4, 8, 6, '#7d8ca3', true);
  }
  line(c, cx - 22, cy + 8, cx + 20, cy - 2, '#6b4a2f', 8);
  line(c, cx + 22, cy + 8, cx - 20, cy - 2, '#7d5736', 8);
  const flick = Math.sin(t * 9) * 3 + Math.sin(t * 23) * 1.6;
  const fg = c.createRadialGradient(cx, cy - 14, 4, cx, cy - 14, 74);
  fg.addColorStop(0, 'rgba(255,160,60,.55)'); fg.addColorStop(1, 'rgba(255,160,60,0)');
  c.fillStyle = fg; c.beginPath(); c.arc(cx, cy - 14, 74, 0, Math.PI * 2); c.fill();
  poly(c, [[cx - 17, cy + 2], [cx + 17, cy + 2], [cx + flick, cy - 42]], '#f2762e', false);
  poly(c, [[cx - 11, cy + 2], [cx + 11, cy + 2], [cx - flick * 0.6, cy - 30]], '#ffb340', false);
  poly(c, [[cx - 6, cy + 2], [cx + 6, cy + 2], [cx + flick * 0.4, cy - 18]], '#ffe27a', false);
  if (alt.has('kettle')) {
    line(c, cx - 30, cy - 34, cx + 30, cy - 34, '#3d2c22', 4);
    line(c, cx - 30, cy + 6, cx - 30, cy - 34, '#3d2c22', 4);
    line(c, cx + 30, cy + 6, cx + 30, cy - 34, '#3d2c22', 4);
    line(c, cx, cy - 34, cx, cy - 26, '#26304a', 2.4);
    ell(c, cx, cy - 15, 13, 11, '#4a5a75', true);
    poly(c, [[cx + 11, cy - 19], [cx + 21, cy - 25], [cx + 13, cy - 12]], '#4a5a75');
  }
  // mushrooms (difference: spotted cap colour)
  const shroom = (x, y, s, cap, spots) => {
    poly(c, [[x - 5 * s, y], [x + 5 * s, y], [x + 3.4 * s, y - 13 * s], [x - 3.4 * s, y - 13 * s]], '#f2e4c8');
    c.beginPath(); c.arc(x, y - 12 * s, 13 * s, Math.PI, 0);
    c.fillStyle = cap; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    if (spots) {
      circ(c, x - 6 * s, y - 18 * s, 2.6 * s, '#fff6e0', false);
      circ(c, x + 4 * s, y - 21 * s, 2.2 * s, '#fff6e0', false);
      circ(c, x + 8 * s, y - 14 * s, 1.8 * s, '#fff6e0', false);
    }
  };
  shroom(66, 458, 1.25, alt.has('shroom') ? '#8b5cf6' : '#e5534b', true);
  shroom(98, 462, 0.85, '#e5534b', true);
  shroom(42, 464, 0.7, '#f28c28', false);
  // fox (difference: scarf)
  const fox = 196, foy = 452;
  ell(c, fox, foy + 12, 36, 6, 'rgba(6,12,30,.45)');
  c.beginPath(); c.moveTo(fox - 20, foy + 6);
  c.quadraticCurveTo(fox - 52, foy + 2, fox - 46, foy - 20);
  c.strokeStyle = '#e07a3f'; c.lineWidth = 13; c.lineCap = 'round'; c.stroke();
  circ(c, fox - 46, foy - 20, 7.5, '#fff3e0', false);
  ell(c, fox, foy, 25, 15, '#e07a3f', true);
  ell(c, fox + 4, foy + 6, 15, 9, '#fff3e0');
  circ(c, fox + 24, foy - 15, 13, '#e07a3f');
  poly(c, [[fox + 15, foy - 24], [fox + 18, foy - 38], [fox + 24, foy - 25]], '#e07a3f');
  poly(c, [[fox + 27, foy - 25], [fox + 33, foy - 38], [fox + 35, foy - 23]], '#e07a3f');
  poly(c, [[fox + 30, foy - 18], [fox + 46, foy - 10], [fox + 30, foy - 4]], '#fff3e0');
  circ(c, fox + 44, foy - 11, 3, '#26304a', false);
  circ(c, fox + 27, foy - 17, 2.2, '#26304a', false);
  if (alt.has('fox')) {
    c.beginPath(); c.arc(fox + 17, foy - 6, 10, 0.2, Math.PI * 1.15);
    c.strokeStyle = '#2e9b8f'; c.lineWidth = 7; c.stroke();
    poly(c, [[fox + 8, foy + 1], [fox + 16, foy + 1], [fox + 13, foy + 16], [fox + 7, foy + 14]], '#2e9b8f');
  }
  for (const lx of [-14, 12]) { c.fillStyle = '#c9642f'; c.fillRect(fox + lx, foy + 9, 8, 12); c.strokeRect(fox + lx, foy + 9, 8, 12); }
  // fireflies (difference: extra cluster)
  const fr = rng(55);
  const flies = [];
  for (let i = 0; i < 16; i++) flies.push([40 + fr() * 520, 300 + fr() * 140]);
  flies.forEach(([x, y], i) => {
    const dx = Math.sin(t * 0.9 + i * 2.1) * 7, dy = Math.cos(t * 1.2 + i * 1.7) * 5;
    const a = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 2.9));
    circ(c, x + dx, y + dy, 4.6, `rgba(255,230,130,${(a * 0.35).toFixed(2)})`, false);
    circ(c, x + dx, y + dy, 2, `rgba(255,240,170,${a.toFixed(2)})`, false);
  });
  if (alt.has('flies')) {
    for (let i = 0; i < 6; i++) {
      const x = 238 + (i % 3) * 22 - 22, y = 296 + Math.floor(i / 3) * 20;
      circ(c, x, y, 5.4, 'rgba(255,230,130,.4)', false);
      circ(c, x, y, 2.4, 'rgba(255,240,170,.95)', false);
    }
  }
  // grass tufts
  const gr = rng(31);
  c.strokeStyle = 'rgba(90,190,140,.75)'; c.lineWidth = 2.2; c.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const x = gr() * 600, y = 428 + gr() * 46;
    line(c, x, y, x - 3, y - 9, 'rgba(90,190,140,.75)', 2.2);
    line(c, x + 3, y, x + 6, y - 8, 'rgba(90,190,140,.75)', 2.2);
  }
}

export const LEVELS = [
  {
    name: 'Harbor Dawn',
    sub: 'Level 1 · the fishing harbor wakes up',
    seconds: 150,
    draw: drawHarbor,
    diffs: [
      { id: 'sun', x: 92, y: 86, r: 52, label: 'The sun lost its rays' },
      { id: 'gull', x: 358, y: 98, r: 34, label: 'A seagull flew away' },
      { id: 'lamp', x: 520, y: 168, r: 38, label: 'The lighthouse lamp went out' },
      { id: 'window', x: 119, y: 272, r: 30, label: 'A cottage window went dark' },
      { id: 'flag', x: 316, y: 262, r: 36, label: 'The sailboat flag changed colour' },
      { id: 'lantern', x: 450, y: 364, r: 34, label: 'The fishing boat lost its lantern' },
      { id: 'buoy', x: 552, y: 436, r: 34, label: 'The buoy turned green' },
      { id: 'cat', x: 112, y: 414, r: 40, label: 'The dock cat wandered off' },
    ],
  },
  {
    name: 'Market Noon',
    sub: 'Level 2 · stalls, balloons and one good dog',
    seconds: 170,
    draw: drawMarket,
    diffs: [
      { id: 'clock', x: 300, y: 158, r: 40, label: 'The tower clock tells a new time' },
      { id: 'bunting', x: 73, y: 156, r: 34, label: 'One bunting flag changed colour' },
      { id: 'awning', x: 106, y: 218, r: 46, label: 'The fruit stall awning turned green' },
      { id: 'apple', x: 66, y: 290, r: 32, label: 'The green apple ripened red' },
      { id: 'sign', x: 300, y: 281, r: 36, label: 'The bakery sign became a fish' },
      { id: 'loaf', x: 300, y: 356, r: 36, label: 'An extra loaf appeared' },
      { id: 'flowers', x: 452, y: 288, r: 42, label: 'Sunflowers became pink blooms' },
      { id: 'balloon', x: 562, y: 150, r: 38, label: 'A balloon floated away' },
      { id: 'dog', x: 321, y: 446, r: 38, label: 'The dog swapped its bandana' },
    ],
  },
  {
    name: 'Starlight Camp',
    sub: 'Level 3 · an observatory, a tent and fireflies',
    seconds: 190,
    draw: drawNight,
    diffs: [
      { id: 'star', x: 212, y: 96, r: 34, label: 'A bright star winked out' },
      { id: 'moon', x: 500, y: 86, r: 50, label: 'The full moon became a crescent' },
      { id: 'scope', x: 132, y: 248, r: 46, label: 'The telescope aimed higher' },
      { id: 'owl', x: 526, y: 222, r: 38, label: 'The owl left its branch' },
      { id: 'tent', x: 330, y: 398, r: 44, label: 'The tent door closed' },
      { id: 'lantern', x: 472, y: 356, r: 36, label: 'The path lantern went out' },
      { id: 'flies', x: 238, y: 306, r: 42, label: 'Fireflies gathered by the hill' },
      { id: 'kettle', x: 448, y: 428, r: 42, label: 'A kettle appeared over the fire' },
      { id: 'shroom', x: 66, y: 440, r: 38, label: 'A mushroom turned purple' },
      { id: 'fox', x: 214, y: 444, r: 40, label: 'The fox put on a scarf' },
    ],
  },
];

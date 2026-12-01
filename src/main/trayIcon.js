/* ============================================================
   CloudSheep — Tray icon generator
   Draws a tiny pastel cotton-candy sheep into a nativeImage so the
   repo needs no binary assets. (A real .ico can replace it later.)
   ============================================================ */
const { nativeImage } = require('electron');

// 16x16 RGBA pixel art: white fluffy body, pink cheeks, dark eyes.
const W = 16, H = 16;
const px = (r, g, b, a) => [r, g, b, a];
const TRANSPARENT = px(0, 0, 0, 0);
const WHITE = px(255, 248, 250, 255);
const PINK = px(255, 183, 207, 255);
const DARK = px(90, 70, 90, 255);

function buildBitmap() {
  const grid = Array.from({ length: H }, () =>
    Array.from({ length: W }, () => TRANSPARENT)
  );
  // fluff blob rows 3..11, cols 2..13
  for (let y = 3; y <= 11; y++) {
    for (let x = 2; x <= 13; x++) {
      if ((x === 2 || x === 13) && (y === 3 || y === 11)) continue; // round corners
      grid[y][x] = WHITE;
    }
  }
  // scalloped top fluff
  grid[2][5] = grid[2][8] = grid[2][11] = WHITE;
  // legs
  grid[12][5] = grid[12][10] = DARK;
  grid[13][5] = grid[13][10] = DARK;
  // eyes
  grid[6][5] = grid[6][10] = DARK;
  // cheeks
  grid[8][4] = grid[8][11] = PINK;
  // flatten RGBA -> Buffer (BGRA order expected by createFromBitmap? Electron wants RGBA bitmap)
  const buf = Buffer.alloc(W * H * 4);
  let i = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (const c of grid[y][x]) buf[i++] = c;
  return buf;
}

let cached = null;
function getTrayIcon() {
  if (!cached) {
    cached = nativeImage.createFromBitmap(buildBitmap(), { width: W, height: H });
  }
  return cached;
}

module.exports = { getTrayIcon };

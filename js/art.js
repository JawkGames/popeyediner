// Görseller: sprite sayfaları (assets/sprites) + kodla çizilen lokanta (duvar, pencere, tezgâh, kapı, kazan, kâse) ve kapak.
// Her çizim fonksiyonu tuval döndürür; tuvalin ax / ay alanı dayanak noktasıdır (yoksa alt orta).
import { C, LAYOUT, laneY, THEMES } from './config.js';

// Sprite sayfaları: 4 sütun x 3 satır, kare hücre (tools/sprites.py üretir)
export const SHEETS = {
  hero: { file: 'hero.webp', cell: 256, base: 244 },
  items: { file: 'items.webp', cell: 256, base: 244 },
};
export const UNIT = 220; // tools/sprites.py: grubun en büyük karesinin boyu
export const F = {
  hero: { stand: 0, push: 1, flex: 2, crouch: 3, back: 4, fall: 8, dizzy: 9, spinach: 10, win: 11 },
  ball: 0, spinach: 1, barrel: 2, buoy: 3,
  pirate: { stand: 4, walk: 5, jump: 6, back: 7 },
  gull: { sit: 8, fly: 9, back: 10 },
  coin: 11,
};

export const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function canvas(w, h, ax, ay) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w);
  cv.height = Math.ceil(h);
  cv.ax = ax;
  cv.ay = ay;
  return cv;
}
function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function grad(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  return gr;
}
const INK = '#2a160c';

// ---------------- sprite sayfaları ----------------
export async function loadSheets(onProgress) {
  const names = Object.keys(SHEETS);
  const out = {};
  let done = 0;
  await Promise.all(
    names.map(
      (n) =>
        new Promise((res) => {
          const img = new Image();
          const url = './assets/sprites/' + SHEETS[n].file + '?v=' + C.surum;
          const end = () => {
            if (img.naturalWidth) out[n] = img;
            done++;
            onProgress?.(done / names.length);
            res();
          };
          img.onload = end;
          // Test sunucusu (raw.githack) görselleri başka kökenden verir: CORS ile istenmezse tuval kirlenir ve sahne açılmaz.
          img.onerror = () => {
            if (img.crossOrigin) {
              img.crossOrigin = null;
              img.src = url;
            } else end();
          };
          img.crossOrigin = 'anonymous';
          img.src = url;
        }),
    ),
  );
  return out;
}
/** Sprite karesini tuvale çizer: (x, y) = ayak noktası, hh = ekrandaki boy */
export function putFrame(g, img, frame, x, y, hh, { flip = false, rot = 0 } = {}) {
  if (!img) return;
  const cell = 256,
    sx = (frame % 4) * cell,
    sy = Math.floor(frame / 4) * cell,
    k = hh / UNIT;
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  g.drawImage(img, sx, sy, cell, cell, -cell * 0.5 * k, -244 * k, cell * k, cell * k);
  g.restore();
}

// ---------------- lokanta arka planı ----------------
/** Ahşap duvar şeridi */
function planks(g, x, y, w, h, base, plank = 34) {
  g.fillStyle = base;
  g.fillRect(x, y, w, h);
  for (let px = x - (y % plank); px < x + w; px += plank) {
    const k = (rnd() - 0.5) * 0.12;
    g.fillStyle = shade(base, k);
    g.fillRect(px, y, plank - 3, h);
    g.fillStyle = shade(base, -0.35);
    g.fillRect(px + plank - 3, y, 3, h);
    // damar
    g.strokeStyle = shade(base, -0.12);
    g.lineWidth = 1;
    for (let j = 0; j < 2; j++) {
      const gx = px + 6 + rnd() * (plank - 14);
      g.beginPath();
      g.moveTo(gx, y);
      g.bezierCurveTo(gx + 4, y + h * 0.3, gx - 4, y + h * 0.7, gx + 2, y + h);
      g.stroke();
    }
  }
}
/** Lomboz pencere: içinde gök ve deniz */
function porthole(g, x, y, r, theme) {
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = grad(g, 0, y - r, 0, y + r, theme.sky);
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.fillStyle = theme.sun;
  g.beginPath();
  g.arc(x + r * 0.35, y - r * 0.25, r * 0.22, 0, Math.PI * 2);
  g.fill();
  if (theme.name === 'night')
    for (let i = 0; i < 6; i++) {
      g.fillStyle = '#fffbe0';
      g.fillRect(x - r + rnd() * r * 2, y - r + rnd() * r, 2, 2);
    }
  g.fillStyle = theme.sea;
  g.fillRect(x - r, y + r * 0.15, r * 2, r);
  g.strokeStyle = shade(theme.sea, 0.35);
  g.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    const wy = y + r * 0.32 + i * r * 0.22;
    for (let wx = x - r; wx < x + r; wx += 12) g.arc(wx + 6, wy, 6, Math.PI, 0);
    g.stroke();
  }
  // uzakta yelkenli
  g.fillStyle = '#ffffffdd';
  g.beginPath();
  g.moveTo(x - r * 0.45, y + r * 0.12);
  g.lineTo(x - r * 0.45, y - r * 0.32);
  g.lineTo(x - r * 0.18, y + r * 0.12);
  g.fill();
  g.restore();
  // pirinç çerçeve
  g.lineWidth = r * 0.22;
  g.strokeStyle = '#b8862e';
  g.beginPath();
  g.arc(x, y, r * 1.06, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2;
  g.strokeStyle = '#f4d27a';
  g.beginPath();
  g.arc(x, y, r * 0.98, Math.PI * 1.1, Math.PI * 1.6);
  g.stroke();
  g.strokeStyle = INK;
  g.beginPath();
  g.arc(x, y, r * 1.18, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.fillStyle = '#7a5418';
    g.beginPath();
    g.arc(x + Math.cos(a) * r * 1.07, y + Math.sin(a) * r * 1.07, 3, 0, Math.PI * 2);
    g.fill();
  }
}
function lifeRing(g, x, y, r) {
  for (let i = 0; i < 8; i++) {
    g.strokeStyle = i % 2 ? '#ffffff' : '#d8382c';
    g.lineWidth = r * 0.42;
    g.beginPath();
    g.arc(x, y, r * 0.78, (i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2);
    g.stroke();
  }
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(x, y, r * 0.56, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#c9a05a';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x, y - r - 18);
  g.lineTo(x, y - r);
  g.stroke();
}
function wheel(g, x, y, r) {
  g.strokeStyle = '#6b3e1c';
  g.lineWidth = 6;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * r * 1.28, y + Math.sin(a) * r * 1.28);
    g.stroke();
  }
  g.lineWidth = 7;
  g.strokeStyle = '#8a5428';
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#c99a3a';
  g.beginPath();
  g.arc(x, y, r * 0.24, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.fillStyle = '#8a5428';
    g.beginPath();
    g.arc(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3, 5, 0, Math.PI * 2);
    g.fill();
  }
}
function anchorSign(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.strokeStyle = '#2b3a52';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, -30, 8, 0, Math.PI * 2);
  g.moveTo(0, -22);
  g.lineTo(0, 30);
  g.moveTo(-18, -10);
  g.lineTo(18, -10);
  g.moveTo(-26, 14);
  g.quadraticCurveTo(-20, 34, 0, 32);
  g.quadraticCurveTo(20, 34, 26, 14);
  g.stroke();
  g.restore();
}
/** Duvar tahtası: ıspanak çorbası menüsü (yazısız: kutu + kâse resmi) */
function menuBoard(g, x, y, w, h) {
  g.fillStyle = '#5a3418';
  rrect(g, x - 5, y - 5, w + 10, h + 10, 8);
  g.fill();
  g.fillStyle = '#21352a';
  rrect(g, x, y, w, h, 5);
  g.fill();
  // tebeşir kâse
  g.strokeStyle = '#f2f0e4';
  g.lineWidth = 3;
  const cx = x + w * 0.32,
    cy = y + h * 0.6;
  g.beginPath();
  g.ellipse(cx, cy - 8, 26, 7, 0, 0, Math.PI * 2);
  g.moveTo(cx - 26, cy - 8);
  g.quadraticCurveTo(cx, cy + 30, cx + 26, cy - 8);
  g.stroke();
  for (let i = -1; i <= 1; i++) {
    g.beginPath();
    g.moveTo(cx + i * 10, cy - 18);
    g.bezierCurveTo(cx + i * 10 - 6, cy - 28, cx + i * 10 + 6, cy - 34, cx + i * 10, cy - 44);
    g.stroke();
  }
  // tebeşir yaprak
  g.strokeStyle = '#9ce07a';
  const lx = x + w * 0.74,
    ly = y + h * 0.5;
  g.beginPath();
  g.moveTo(lx - 18, ly + 16);
  g.quadraticCurveTo(lx - 20, ly - 16, lx + 16, ly - 18);
  g.quadraticCurveTo(lx + 14, ly + 14, lx - 18, ly + 16);
  g.moveTo(lx - 18, ly + 16);
  g.lineTo(lx + 8, ly - 8);
  g.stroke();
  // yıldızlar
  g.fillStyle = '#ffd95a';
  for (const [sx, sy] of [
    [x + 14, y + 14],
    [x + w - 16, y + h - 14],
  ]) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? 3 : 7;
      g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    }
    g.fill();
  }
}
function fish(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = '#6b3e1c';
  rrect(g, -50, -24, 100, 48, 10);
  g.fill();
  g.fillStyle = '#58a7b8';
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(-4, 0, 34, 14, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(28, 0);
  g.lineTo(46, -14);
  g.lineTo(46, 14);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(-26, -3, 4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = INK;
  g.beginPath();
  g.arc(-25, -3, 2, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
function lamp(g, x, y) {
  g.strokeStyle = '#3a2a1a';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, 0);
  g.lineTo(x, y - 18);
  g.stroke();
  const gl = g.createRadialGradient(x, y + 10, 4, x, y + 10, 110);
  gl.addColorStop(0, 'rgba(255,220,140,0.35)');
  gl.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = gl;
  g.fillRect(x - 110, y - 100, 220, 220);
  g.fillStyle = '#2f5d3a';
  g.strokeStyle = INK;
  g.beginPath();
  g.moveTo(x - 10, y - 18);
  g.lineTo(x + 10, y - 18);
  g.lineTo(x + 26, y + 4);
  g.lineTo(x - 26, y + 4);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#fff3b8';
  g.beginPath();
  g.ellipse(x, y + 6, 14, 6, 0, 0, Math.PI * 2);
  g.fill();
}

/** Tüm arka plan (duvar, tavan, pencereler, kapı oyukları, zemin). W = ekran eni */
export function backTex(W, theme = THEMES[0]) {
  seed = 11;
  const cv = canvas(W, 720, 0, 0);
  const g = cv.getContext('2d');
  // duvar
  planks(g, 0, 0, W, 720, '#9a6232', 38);
  // tavan kirişi
  g.fillStyle = grad(g, 0, 0, 0, 58, ['#4a2a14', '#6b3e1c']);
  g.fillRect(0, 0, W, 58);
  g.fillStyle = '#3a200e';
  g.fillRect(0, 56, W, 6);
  for (let x = 40; x < W; x += 260) {
    g.fillStyle = '#5a3418';
    g.fillRect(x, 0, 26, 64);
  }
  // halat kuşak
  g.strokeStyle = '#d2b071';
  g.lineWidth = 6;
  g.setLineDash([10, 6]);
  g.beginPath();
  g.moveTo(0, 70);
  g.lineTo(W, 70);
  g.stroke();
  g.setLineDash([]);
  // tezgâh arası alt kuşak (lambri)
  for (let i = 0; i < LAYOUT.lanes; i++) {
    const y = laneY(i);
    g.fillStyle = 'rgba(40,20,8,0.22)';
    g.fillRect(0, y - 14, W, 14);
  }
  // süsler (tezgâhların arasındaki duvarda, kenarlarda)
  const R = W - LAYOUT.uiColumn;
  const midL = LAYOUT.counterL + 40,
    midR = W - LAYOUT.endFromRight - 30;
  const deco = [
    (x, y) => porthole(g, x, y, 34, theme),
    (x, y) => lifeRing(g, x, y, 30),
    (x, y) => porthole(g, x, y, 34, theme),
    (x, y) => menuBoard(g, x - 60, y - 36, 120, 72),
    (x, y) => porthole(g, x, y, 34, theme),
    (x, y) => wheel(g, x, y, 26),
    (x, y) => porthole(g, x, y, 34, theme),
    (x, y) => fish(g, x, y, 0.8),
    (x, y) => anchorSign(g, x, y, 0.9),
  ];
  let k = 0;
  for (let i = 0; i < LAYOUT.lanes; i++) {
    const y = laneY(i) - 74;
    const n = Math.max(2, Math.round((midR - midL) / 230));
    for (let j = 0; j < n; j++) {
      const x = midL + ((j + 0.5) * (midR - midL)) / n;
      deco[(k++ + i * 2) % deco.length](x, y);
    }
  }
  // tavan lambaları
  for (let x = 220; x < R - 80; x += 300) lamp(g, x, 92);
  // zemin (son tezgâhın altı)
  const fy = laneY(LAYOUT.lanes - 1) + LAYOUT.counterH;
  for (let y = fy, r = 0; y < 720; y += 26, r++)
    for (let x = -(r % 2) * 26; x < W; x += 52) {
      g.fillStyle = '#e9dfc6';
      g.fillRect(x, y, 26, 26);
      g.fillStyle = '#2c3e5a';
      g.fillRect(x + 26, y, 26, 26);
    }
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(0, fy, W, 720 - fy);
  // sol duvar: kapı oyukları
  for (let i = 0; i < LAYOUT.lanes; i++) {
    const y = laneY(i),
      x = LAYOUT.doorX;
    g.fillStyle = '#5a3418';
    rrect(g, x - 44, y - 124, 88, 150, 10);
    g.fill();
    g.fillStyle = grad(g, 0, y - 116, 0, y + 20, ['#0a1426', '#1d2c48']);
    rrect(g, x - 36, y - 116, 72, 140, 8);
    g.fill();
    g.fillStyle = 'rgba(255,230,160,0.10)';
    g.fillRect(x - 36, y - 20, 72, 44);
  }
  // sağ: kazan rafı ve borular
  const kx = W - LAYOUT.kettleFromRight;
  g.fillStyle = '#7a7f88';
  g.fillRect(kx + 34, 58, 10, laneY(LAYOUT.lanes - 1) - 40);
  g.fillStyle = '#b6bcc6';
  g.fillRect(kx + 36, 58, 3, laneY(LAYOUT.lanes - 1) - 40);
  // sağ düğme sütunu: koyu pano
  g.fillStyle = 'rgba(30,14,4,0.55)';
  g.fillRect(R, 0, W - R, 720);
  g.fillStyle = '#3a200e';
  g.fillRect(R, 0, 5, 720);
  if (theme.light) {
    g.fillStyle = theme.light;
    g.fillRect(0, 0, W, 720);
  }
  return cv;
}

/** Tezgâh (müşterilerin önünde): üst yüz + ön panel + pirinç ayak demiri. len px */
export function counterTex(len) {
  seed = 5;
  const h = LAYOUT.counterH,
    cv = canvas(len + 8, h + 22, 0, 12);
  const g = cv.getContext('2d');
  // üst yüz
  g.fillStyle = grad(g, 0, 0, 0, 14, ['#e7b673', '#c4833f']);
  rrect(g, 0, 2, len + 8, 14, 5);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.beginPath();
  g.moveTo(8, 5);
  g.lineTo(len, 5);
  g.stroke();
  // ön panel
  const py = 14;
  g.fillStyle = '#7a4520';
  g.fillRect(4, py, len, h + 6);
  for (let x = 4; x < len; x += 46) {
    g.fillStyle = shade('#7a4520', (rnd() - 0.5) * 0.16);
    g.fillRect(x + 4, py + 4, 38, h - 4);
    g.strokeStyle = '#4a2610';
    g.lineWidth = 2;
    g.strokeRect(x + 4, py + 4, 38, h - 4);
  }
  g.strokeStyle = INK;
  g.strokeRect(4, py, len, h + 6);
  // pirinç demir
  g.strokeStyle = '#d9a23a';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(10, py + h + 2);
  g.lineTo(len - 2, py + h + 2);
  g.stroke();
  return cv;
}

/** Kapı kanadı (mavi, lombozlu). Dayanak: menteşe tarafı (sol alt) */
export function doorTex() {
  const cv = canvas(72, 140, 0, 140);
  const g = cv.getContext('2d');
  g.fillStyle = '#2f6db5';
  rrect(g, 1, 1, 70, 138, 7);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.stroke();
  g.strokeStyle = '#1d4c86';
  g.lineWidth = 3;
  g.strokeRect(10, 74, 52, 54);
  g.fillStyle = '#9fd8ff';
  g.beginPath();
  g.arc(36, 40, 16, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#d9a23a';
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = '#ffd24a';
  g.beginPath();
  g.arc(60, 82, 4.5, 0, Math.PI * 2);
  g.fill();
  return cv;
}

/** Ispanak çorbası kazanı (bakır). Dayanak: musluk ucu */
export function kettleTex() {
  const cv = canvas(96, 118, 26, 98);
  const g = cv.getContext('2d');
  // gövde
  g.fillStyle = grad(g, 18, 0, 92, 0, ['#8a4a1c', '#e59a52', '#b8662a', '#6e3612']);
  rrect(g, 20, 18, 70, 78, 18);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.stroke();
  // kapak
  g.fillStyle = '#c87a38';
  g.beginPath();
  g.ellipse(55, 18, 34, 9, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#6e3612';
  g.beginPath();
  g.arc(55, 9, 6, 0, Math.PI * 2);
  g.fill();
  // yaprak amblemi
  g.fillStyle = '#f4e8c8';
  g.beginPath();
  g.arc(55, 54, 17, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#3f9a2e';
  g.beginPath();
  g.moveTo(45, 64);
  g.quadraticCurveTo(43, 42, 66, 43);
  g.quadraticCurveTo(66, 64, 45, 64);
  g.fill();
  g.strokeStyle = '#1e5a14';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(45, 64);
  g.lineTo(60, 49);
  g.stroke();
  // musluk
  g.fillStyle = '#b6bcc6';
  g.strokeStyle = INK;
  g.lineWidth = 2;
  rrect(g, 6, 78, 20, 10, 3);
  g.fill();
  g.stroke();
  rrect(g, 20, 86, 9, 12, 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#d8382c';
  rrect(g, 9, 70, 10, 9, 2);
  g.fill();
  g.stroke();
  // ayaklar
  g.fillStyle = '#4a2a14';
  g.fillRect(30, 94, 8, 20);
  g.fillRect(72, 94, 8, 20);
  return cv;
}

/** Çorba kâsesi. full: yeşil çorba dolu; dayanak alt orta */
export function bowlTex(full) {
  const cv = canvas(56, 32, 28, 30);
  const g = cv.getContext('2d');
  // gövde
  g.fillStyle = grad(g, 0, 8, 0, 30, ['#ffffff', '#d6dbe4']);
  g.beginPath();
  g.moveTo(3, 10);
  g.quadraticCurveTo(6, 30, 28, 30);
  g.quadraticCurveTo(50, 30, 53, 10);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.stroke();
  // mavi şerit
  g.strokeStyle = '#2f6db5';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(6, 17);
  g.quadraticCurveTo(28, 24, 50, 17);
  g.stroke();
  // ağız
  g.fillStyle = full ? '#4caf2e' : '#c9ced8';
  g.beginPath();
  g.ellipse(28, 10, 25, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.stroke();
  if (full) {
    g.fillStyle = '#7fd85a';
    g.beginPath();
    g.ellipse(22, 9, 9, 2.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2e7d1e';
    for (const [x, y] of [
      [33, 10],
      [16, 11],
      [40, 9],
    ]) {
      g.beginPath();
      g.ellipse(x, y, 3.5, 1.6, 0.4, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    g.fillStyle = '#6fbf4a';
    g.beginPath();
    g.ellipse(32, 11, 5, 1.5, 0, 0, Math.PI * 2);
    g.fill();
  }
  return cv;
}

/** Kırık kâse parçası */
export function shardTex() {
  const cv = canvas(16, 12, 8, 6);
  const g = cv.getContext('2d');
  g.fillStyle = '#f2f4f8';
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(1, 9);
  g.lineTo(7, 1);
  g.lineTo(15, 5);
  g.lineTo(10, 11);
  g.closePath();
  g.fill();
  g.stroke();
  g.strokeStyle = '#2f6db5';
  g.beginPath();
  g.moveTo(4, 7);
  g.lineTo(12, 7);
  g.stroke();
  return cv;
}

/** Yumuşak beyaz buhar topu */
export function puffTex() {
  const cv = canvas(32, 32, 16, 16);
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 2, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  return cv;
}
/** Yeşil çorba damlası */
export function dropTex() {
  const cv = canvas(12, 12, 6, 6);
  const g = cv.getContext('2d');
  g.fillStyle = '#4caf2e';
  g.beginPath();
  g.arc(6, 6, 5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#9fe07a';
  g.beginPath();
  g.arc(4.5, 4.5, 1.6, 0, Math.PI * 2);
  g.fill();
  return cv;
}
export function glowCanvas(color, size = 96) {
  const cv = canvas(size, size, size / 2, size / 2);
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return cv;
}
/** Öfke bulutu (müşteri Popeye'ye ulaşınca) */
export function angryTex() {
  const cv = canvas(64, 52, 32, 52);
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.beginPath();
  for (const [x, y, r] of [
    [20, 24, 14],
    [36, 18, 16],
    [48, 28, 12],
    [30, 32, 13],
  ])
    g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(26, 40);
  g.lineTo(22, 50);
  g.lineTo(34, 42);
  g.fill();
  g.strokeStyle = '#d8382c';
  g.lineWidth = 4;
  g.lineCap = 'round';
  for (const [x, y] of [
    [24, 22],
    [40, 22],
  ]) {
    g.beginPath();
    g.moveTo(x - 5, y - 5);
    g.lineTo(x + 5, y + 5);
    g.moveTo(x + 5, y - 5);
    g.lineTo(x - 5, y + 5);
    g.stroke();
  }
  return cv;
}

// ---------------- kapak / yükleme ekranı ----------------
export function drawCover(width, height, images) {
  const cv = canvas(width, height);
  const g = cv.getContext('2d');
  g.drawImage(backTex(width, THEMES[1]), 0, 0);
  const R = width - LAYOUT.uiColumn;
  for (let i = 0; i < LAYOUT.lanes; i++) {
    const y = laneY(i);
    const ct = counterTex(R - 80 - LAYOUT.counterL);
    // müşteriler
    if (images.items) {
      const xs = [0.3, 0.52];
      xs.forEach((f, j) => {
        if ((i + j) % 2 === 0 || i === 2) {
          const kind = (i + j) % 3 === 2 ? 'gull' : 'pirate';
          putFrame(g, images.items, kind === 'gull' ? F.gull.sit : (i + j) % 2 ? F.pirate.walk : F.pirate.stand, LAYOUT.counterL + (R - LAYOUT.counterL) * f, y + 24, kind === 'gull' ? 62 : 104);
        }
      });
    }
    g.drawImage(ct, LAYOUT.counterL, y - ct.ay);
    const b = bowlTex(true);
    g.drawImage(b, LAYOUT.counterL + (R - LAYOUT.counterL) * (0.35 + i * 0.09), y - b.ay);
  }
  // büyük Popeye: ortada, kâse kaldırmış
  if (images.hero) {
    const hx = width * 0.36,
      hy = 690;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(hx, hy - 4, 120, 22, 0, 0, Math.PI * 2);
    g.fill();
    putFrame(g, images.hero, F.hero.win, hx, hy, 430);
  }
  // başlık
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const tx = width * 0.36,
    ty = 128;
  g.font = '108px Lilita, Arial Black, sans-serif';
  g.lineJoin = 'round';
  g.lineWidth = 22;
  g.strokeStyle = '#0a1835';
  g.strokeText('POPEYE', tx, ty);
  g.fillStyle = grad(g, 0, ty - 50, 0, ty + 50, ['#fff27a', '#ffb32b', '#f07a1d']);
  g.fillText('POPEYE', tx, ty);
  g.font = '84px Lilita, Arial Black, sans-serif';
  g.lineWidth = 20;
  g.strokeText('DINER', tx, ty + 92);
  g.fillStyle = grad(g, 0, ty + 50, 0, ty + 130, ['#c8ff9a', '#4caf2e']);
  g.fillText('DINER', tx, ty + 92);
  // başlığın yanında buharlı kâse
  const b = bowlTex(true);
  g.save();
  g.translate(tx + 214, ty + 100);
  g.scale(2.2, 2.2);
  g.drawImage(b, -b.ax, -b.ay);
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = 6;
  g.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const x = tx + 214 + i * 18;
    g.beginPath();
    g.moveTo(x, ty + 60);
    g.bezierCurveTo(x - 12, ty + 40, x + 12, ty + 24, x, ty + 4);
    g.stroke();
  }
  return cv;
}

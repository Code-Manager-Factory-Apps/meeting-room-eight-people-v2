import * as THREE from 'three';

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, repeat = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random helper so procedural textures stay consistent across reloads
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Glossy ivory porcelain floor tiles (2x2 grid of 0.60m tiles per texture repeat).
 */
export function createTileFloorTexture(repeatX = 1, repeatY = 1) {
  const size = 1024;
  const half = size / 2;
  const { canvas, ctx } = makeCanvas(size, size);
  const rand = mulberry32(101);

  ctx.fillStyle = '#e7e1d5';
  ctx.fillRect(0, 0, size, size);

  const tileShades = ['#eae4d8', '#e5dfd2', '#e8e2d6', '#e3dcd0'];

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const tx = col * half;
      const ty = row * half;
      const idx = row * 2 + col;

      ctx.save();
      ctx.beginPath();
      ctx.rect(tx, ty, half, half);
      ctx.clip();

      // Base warm ivory tile gradient
      const grad = ctx.createLinearGradient(tx, ty, tx + half, ty + half);
      grad.addColorStop(0, tileShades[idx]);
      grad.addColorStop(0.5, '#ede8dd');
      grad.addColorStop(1, '#dfd8ca');
      ctx.fillStyle = grad;
      ctx.fillRect(tx, ty, half, half);

      // Subtle marble clouds
      for (let c = 0; c < 6; c++) {
        const cx = tx + rand() * half;
        const cy = ty + rand() * half;
        const r = 70 + rand() * 140;
        const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        cg.addColorStop(0, rand() > 0.5 ? 'rgba(255,252,245,0.22)' : 'rgba(205,195,176,0.16)');
        cg.addColorStop(1, 'rgba(235,229,217,0)');
        ctx.fillStyle = cg;
        ctx.fillRect(tx, ty, half, half);
      }

      // Delicate marble veins
      for (let v = 0; v < 5; v++) {
        ctx.beginPath();
        let vx = tx + rand() * half;
        let vy = ty + rand() * half;
        ctx.moveTo(vx, vy);
        const steps = 4;
        for (let s = 0; s < steps; s++) {
          const cx1 = vx + (rand() - 0.5) * 160;
          const cy1 = vy + (rand() - 0.5) * 160;
          vx += (rand() - 0.45) * 180;
          vy += (rand() - 0.45) * 180;
          ctx.quadraticCurveTo(cx1, cy1, vx, vy);
        }
        ctx.strokeStyle = v % 2 === 0 ? 'rgba(188,176,156,0.24)' : 'rgba(255,253,248,0.32)';
        ctx.lineWidth = 1 + rand() * 2.2;
        ctx.stroke();
      }

      // Subtle inner tile edge highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(tx + 3, ty + 3, half - 6, half - 6);
      ctx.restore();
    }
  }

  // Grout lines
  ctx.fillStyle = '#b4aca0';
  ctx.fillRect(half - 2, 0, 4, size);
  ctx.fillRect(0, half - 2, size, 4);
  ctx.fillRect(0, 0, size, 2);
  ctx.fillRect(0, size - 2, size, 2);
  ctx.fillRect(0, 0, 2, size);
  ctx.fillRect(size - 2, 0, 2, size);

  return finalizeTexture(canvas, { repeat: true, repeatX, repeatY });
}

/**
 * Acoustic mineral-fiber ceiling tile with organic pinholes and fissures.
 */
export function createCeilingTileTexture(repeatX = 1, repeatY = 1) {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  const rand = mulberry32(202);

  ctx.fillStyle = '#e7e4dc';
  ctx.fillRect(0, 0, size, size);

  // Subtle tonal mottling
  for (let i = 0; i < 18; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 30 + rand() * 70;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(215,211,202,0.28)' : 'rgba(244,242,236,0.28)');
    g.addColorStop(1, 'rgba(231,228,220,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Mineral fissures (short irregular dark strokes)
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 14;
    const angle = (rand() - 0.5) * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(130,126,118,0.48)' : 'rgba(95,92,86,0.58)';
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.stroke();
  }

  // Acoustic pinholes
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = rand() > 0.4 ? 'rgba(105,101,94,0.55)' : 'rgba(165,161,152,0.45)';
    ctx.fill();
  }

  // Subtle perimeter bevel
  ctx.strokeStyle = 'rgba(180,176,168,0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);

  return finalizeTexture(canvas, { repeat: true, repeatX, repeatY });
}

/**
 * Warm natural honey-oak wood grain texture for conference and side tables.
 */
export function createOakTexture(repeatX = 1, repeatY = 1) {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size, size);
  const rand = mulberry32(303);

  const plankCount = 5;
  const plankH = size / plankCount;
  const plankTones = ['#c99a62', '#bf8e56', '#cfa26a', '#c3935c', '#c7975f'];

  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, py, size, plankH);
    ctx.clip();

    const grad = ctx.createLinearGradient(0, py, size, py + plankH);
    grad.addColorStop(0, plankTones[p]);
    grad.addColorStop(0.5, '#d1a46c');
    grad.addColorStop(1, plankTones[(p + 2) % plankCount]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, py, size, plankH);

    // Longitudinal wood grain waves
    for (let g = 0; g < 65; g++) {
      const baseY = py + (g / 65) * plankH + (rand() - 0.5) * 6;
      const amp = 2 + rand() * 8;
      const freq = 0.004 + rand() * 0.008;
      const phase = rand() * Math.PI * 2;

      ctx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const y = baseY + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rand() > 0.3
        ? `rgba(138, 88, 42, ${0.12 + rand() * 0.18})`
        : `rgba(232, 194, 142, ${0.12 + rand() * 0.14})`;
      ctx.lineWidth = 0.8 + rand() * 2.1;
      ctx.stroke();
    }

    // Fine oak pores
    for (let s = 0; s < 260; s++) {
      const sx = rand() * size;
      const sy = py + rand() * plankH;
      const slen = 8 + rand() * 28;
      ctx.fillStyle = 'rgba(110, 68, 30, 0.22)';
      ctx.fillRect(sx, sy, slen, 1.1);
    }

    // Occasional small knot
    if (p === 1 || p === 3) {
      const kx = (0.25 + rand() * 0.5) * size;
      const ky = py + (0.3 + rand() * 0.4) * plankH;
      const kg = ctx.createRadialGradient(kx, ky, 2, kx, ky, 22);
      kg.addColorStop(0, 'rgba(92, 54, 22, 0.65)');
      kg.addColorStop(0.5, 'rgba(135, 86, 44, 0.28)');
      kg.addColorStop(1, 'rgba(195, 147, 92, 0)');
      ctx.fillStyle = kg;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Subtle plank seam
    ctx.fillStyle = 'rgba(105, 65, 30, 0.35)';
    ctx.fillRect(0, py, size, 1.5);
  }

  return finalizeTexture(canvas, { repeat: true, repeatX, repeatY });
}

/**
 * Right-wall Alpine mountain panorama poster with crisp SELISE logo top-right.
 */
export function createAlpinePosterTexture() {
  const w = 2048;
  const h = 1114;
  const { canvas, ctx } = makeCanvas(w, h);
  const rand = mulberry32(404);

  // Atmospheric alpine sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  sky.addColorStop(0, '#18283c');
  sky.addColorStop(0.45, '#2f4863');
  sky.addColorStop(0.8, '#66829d');
  sky.addColorStop(1, '#c8d5df');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft high clouds
  for (let i = 0; i < 14; i++) {
    const cx = rand() * w;
    const cy = h * (0.08 + rand() * 0.28);
    const rx = 180 + rand() * 320;
    const ry = 28 + rand() * 48;
    const cg = ctx.createRadialGradient(cx, cy, 10, cx, cy, rx);
    cg.addColorStop(0, 'rgba(235,242,248,0.16)');
    cg.addColorStop(1, 'rgba(235,242,248,0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Helper to draw a mountain ridge with snow highlight
  function drawRidge(points, baseColor, snowColor, baseY) {
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (const [px, py] of points) ctx.lineTo(px, py);
    ctx.lineTo(w, baseY);
    ctx.closePath();
    ctx.fillStyle = baseColor;
    ctx.fill();

    // Sunlit left-facing snow facets
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      if (y2 < y1) {
        // Ascending slope (sunlit)
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2 + 28, Math.min(baseY, y2 + (y1 - y2) * 0.55 + 35));
        ctx.lineTo(x1 + 18, Math.min(baseY, y1 + 20));
        ctx.closePath();
        ctx.fillStyle = snowColor;
        ctx.fill();
      }
    }
  }

  // Distant misty ridge
  drawRidge(
    [
      [0, h * 0.52], [220, h * 0.40], [430, h * 0.46], [680, h * 0.31],
      [920, h * 0.42], [1180, h * 0.28], [1460, h * 0.39], [1740, h * 0.33], [w, h * 0.45],
    ],
    '#4c637a',
    'rgba(220,232,242,0.55)',
    h
  );

  // Mid-ground dramatic Alpine peaks
  drawRidge(
    [
      [0, h * 0.64], [180, h * 0.48], [340, h * 0.55], [560, h * 0.29],
      [780, h * 0.50], [1020, h * 0.24], [1260, h * 0.47], [1540, h * 0.31],
      [1800, h * 0.50], [w, h * 0.41],
    ],
    '#2a394a',
    'rgba(238,244,249,0.78)',
    h
  );

  // Foreground dark granite ridge
  drawRidge(
    [
      [0, h * 0.78], [260, h * 0.58], [490, h * 0.69], [760, h * 0.50],
      [1010, h * 0.67], [1310, h * 0.49], [1610, h * 0.64], [1870, h * 0.56], [w, h * 0.70],
    ],
    '#1c2733',
    'rgba(228,236,243,0.65)',
    h
  );

  // Valley mist band
  const mist = ctx.createLinearGradient(0, h * 0.56, 0, h * 0.88);
  mist.addColorStop(0, 'rgba(210,224,234,0)');
  mist.addColorStop(0.5, 'rgba(215,228,238,0.42)');
  mist.addColorStop(1, 'rgba(24,34,44,0.85)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, h * 0.56, w, h * 0.36);

  // Dark pine silhouette along bottom
  ctx.fillStyle = '#121b24';
  ctx.fillRect(0, h * 0.86, w, h * 0.14);
  for (let x = 0; x < w; x += 26) {
    const treeH = 40 + rand() * 75;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.88);
    ctx.lineTo(x + 13, h * 0.88 - treeH);
    ctx.lineTo(x + 26, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }

  // SELISE logo top-right
  const logoX = w - 420;
  const logoY = 82;
  ctx.save();
  // Subtle dark pill/glow behind logo for crisp readability
  ctx.fillStyle = 'rgba(15, 24, 36, 0.42)';
  ctx.beginPath();
  ctx.roundRect(logoX - 24, logoY - 22, 370, 94, 10);
  ctx.fill();

  // Geometric Swiss mark
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(logoX, logoY + 46);
  ctx.lineTo(logoX + 26, logoY + 2);
  ctx.lineTo(logoX + 52, logoY + 46);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(logoX + 22, logoY + 46);
  ctx.lineTo(logoX + 42, logoY + 14);
  ctx.lineTo(logoX + 62, logoY + 46);
  ctx.closePath();
  ctx.fill();

  ctx.font = '700 58px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'top';
  ctx.fillText('SELISE', logoX + 78, logoY - 2);
  ctx.restore();

  return finalizeTexture(canvas, { repeat: false });
}

/**
 * Charcoal "MEETING ROOM" wall plaque texture (right-reading).
 */
export function createPlaqueTexture() {
  const w = 1024;
  const h = 320;
  const { canvas, ctx } = makeCanvas(w, h);

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#1e2228');
  bg.addColorStop(0.5, '#2b3038');
  bg.addColorStop(1, '#1a1d22');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine brushed horizontal grain
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, y, w, 1);
  }

  // Crisp light inner hairline border
  ctx.strokeStyle = 'rgba(210, 216, 224, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Accent bar + crisp "MEETING ROOM" text
  ctx.fillStyle = '#60a5fa';
  ctx.fillRect(72, 118, 8, 84);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = '600 66px "Inter", "Segoe UI", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('MEETING ROOM', 112, h / 2 + 4);

  return finalizeTexture(canvas, { repeat: false });
}

/**
 * Realistic laptop screen UI texture for the two rose-pink laptops.
 */
export function createLaptopScreenTexture(variant = 0) {
  const w = 1024;
  const h = 640;
  const { canvas, ctx } = makeCanvas(w, h);

  // Desktop wallpaper gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (variant % 2 === 0) {
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.5, '#1e3a5f');
    bg.addColorStop(1, '#312e81');
  } else {
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(0.5, '#0f4c5c');
    bg.addColorStop(1, '#1e3a5f');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Top menu bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, 0, w, 28);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 14px sans-serif';
  ctx.fillText('SELISE Workspace   •   Q4 Architecture Review', 18, 19);

  // Main presentation/dashboard window
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(64, 58, w - 128, h - 130, 12);
  ctx.fill();

  // Window title bar
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(64, 58, w - 128, 38, [12, 12, 0, 0]);
  ctx.fill();

  const dots = ['#ef4444', '#f59e0b', '#22c55e'];
  dots.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(88 + i * 20, 77, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Slide / dashboard content
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 28px sans-serif';
  ctx.fillText(variant % 2 === 0 ? 'Platform Roadmap & Metrics' : 'Sprint Planning & Delivery', 100, 145);

  // Cards / charts
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.roundRect(100, 175, 380, 260, 10);
  ctx.fill();

  // Bar chart inside left card
  const bars = [120, 175, 145, 210, 190, 230];
  bars.forEach((bh, i) => {
    ctx.fillStyle = i === 5 ? '#0284c7' : '#38bdf8';
    ctx.fillRect(130 + i * 54, 410 - bh * 0.85, 34, bh * 0.85);
  });

  // Right bullet list card
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.roundRect(510, 175, 410, 260, 10);
  ctx.fill();

  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.arc(542, 222 + i * 52, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(564, 214 + i * 52, 280 - i * 22, 16);
  }

  // Bottom dock
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 180, h - 54, 360, 42, 14);
  ctx.fill();

  return finalizeTexture(canvas, { repeat: false });
}

/**
 * Breathable dark woven mesh texture for office chair backs.
 */
export function createChairMeshTexture(repeatX = 6, repeatY = 6) {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = '#15171b';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const offset = (y / step) % 2 === 0 ? 0 : step / 2;
      const cx = (x + offset) % size;
      const cy = y + step / 2;

      ctx.fillStyle = '#252930';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0d0e11';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, { repeat: true, repeatX, repeatY });
}

/**
 * Directional hair strand texture parameterized by base color hex.
 */
export function createHairTexture(baseHex = '#2a1e17') {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  const rand = mulberry32(505);

  const base = new THREE.Color(baseHex);
  const dark = base.clone().multiplyScalar(0.62);
  const light = base.clone().lerp(new THREE.Color('#ffffff'), 0.18);

  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 30 + rand() * 120;
    const drift = (rand() - 0.5) * 8;
    const isLight = rand() > 0.62;
    const col = isLight ? light : dark;
    const alpha = 0.18 + rand() * 0.34;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + drift * 0.5, y + len * 0.5, x + drift, y + len);
    ctx.strokeStyle = `rgba(${Math.round(col.r * 255)}, ${Math.round(col.g * 255)}, ${Math.round(col.b * 255)}, ${alpha})`;
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.stroke();
  }

  return finalizeTexture(canvas, { repeat: true, repeatX: 2, repeatY: 2 });
}

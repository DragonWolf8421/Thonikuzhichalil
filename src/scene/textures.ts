import * as THREE from 'three';
import { RoofZoneType, ROOF_ZONE_META } from '../data/floorPlan';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

// Deterministic pseudo-random helper so procedural aging looks natural and repeatable
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Weathered Mangalore clay tiles (overlapping ribs, terracotta variation, moss/soot patina)
 */
export function createClayTileTextures(maxAniso: number): PbrTextureSet {
  const w = 512;
  const h = 512;

  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = w;
  cMap.height = cBump.height = cRough.height = h;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;

  const cols = 12;
  const rows = 10;
  const tileW = w / cols;
  const tileH = h / rows;

  ctx.fillStyle = '#4c2c24';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, w, h);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * tileW;
      const y = row * tileH;
      const n = hash2(col, row);
      const moss = hash2(col * 3.1, row * 2.7);

      // Base terracotta-brown with natural aging variation
      const rBase = Math.round(98 + n * 28 - (moss > 0.7 ? 24 : 0));
      const gBase = Math.round(54 + n * 16 + (moss > 0.75 ? 10 : 0));
      const bBase = Math.round(44 + n * 12 - (moss > 0.7 ? 8 : 0));

      // Richer double-rib Mangalore clay tile profile
      const grad = ctx.createLinearGradient(x, y, x + tileW, y);
      grad.addColorStop(0, `rgb(${Math.max(18, rBase - 38)}, ${Math.max(14, gBase - 24)}, ${Math.max(14, bBase - 20)})`);
      grad.addColorStop(0.24, `rgb(${rBase + 18}, ${gBase + 10}, ${bBase + 8})`);
      grad.addColorStop(0.46, `rgb(${rBase - 10}, ${gBase - 6}, ${bBase - 5})`);
      grad.addColorStop(0.68, `rgb(${rBase + 12}, ${gBase + 7}, ${bBase + 5})`);
      grad.addColorStop(0.88, `rgb(${Math.max(20, rBase - 24)}, ${Math.max(15, gBase - 15)}, ${Math.max(15, bBase - 13)})`);
      grad.addColorStop(1, `rgb(${Math.max(14, rBase - 46)}, ${Math.max(11, gBase - 30)}, ${Math.max(11, bBase - 24)})`);

      ctx.fillStyle = grad;
      ctx.fillRect(x, y, tileW, tileH);

      // Horizontal overlapping lap shadow at bottom of each tile row
      const lapGrad = ctx.createLinearGradient(x, y + tileH - 12, x, y + tileH);
      lapGrad.addColorStop(0, 'rgba(18, 10, 8, 0)');
      lapGrad.addColorStop(1, 'rgba(12, 7, 5, 0.78)');
      ctx.fillStyle = lapGrad;
      ctx.fillRect(x, y + tileH - 12, tileW, 12);

      // Subtle lichen / dark rain weathering streak
      if (moss > 0.62) {
        ctx.fillStyle = `rgba(36, 44, 28, ${0.2 + (moss - 0.62) * 0.65})`;
        ctx.fillRect(x + 2, y + 3, tileW * 0.58, tileH - 5);
      }

      // Bump height profile (double-rib crest + lap step)
      const bGrad = bCtx.createLinearGradient(x, y, x + tileW, y);
      bGrad.addColorStop(0, '#242424');
      bGrad.addColorStop(0.28, '#f4f4f4');
      bGrad.addColorStop(0.48, '#8a8a8a');
      bGrad.addColorStop(0.7, '#d8d8d8');
      bGrad.addColorStop(1, '#1a1a1a');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(x, y, tileW, tileH - 5);
      bCtx.fillStyle = '#141414';
      bCtx.fillRect(x, y + tileH - 6, tileW, 6);

      // Roughness variation (moss pockets slightly higher roughness, baked rib slightly smoother)
      const rVal = Math.round(184 + n * 48);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.fillRect(x, y, tileW, tileH);
    }
  }

  return {
    map: finalizeTexture(cMap, true, 5, 3, maxAniso),
    bumpMap: finalizeTexture(cBump, false, 5, 3, maxAniso),
    roughnessMap: finalizeTexture(cRough, false, 5, 3, maxAniso),
  };
}

/**
 * Aged Kerala lime-plaster wall over laterite masonry with subtle monsoon rain patina
 */
export function createPlasterTextures(maxAniso: number): PbrTextureSet {
  const size = 256;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = size;
  cMap.height = cBump.height = cRough.height = size;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#eae6de'); // subtle eave shadow band
  baseGrad.addColorStop(0.18, '#f3f0e9');
  baseGrad.addColorStop(0.84, '#f0ede5');
  baseGrad.addColorStop(1, '#e1dbd0'); // subtle base damp patina
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, size, size);

  // Subtle vertical rain-weathering streaks
  for (let s = 0; s < 38; s++) {
    const sx = hash2(s, 71) * size;
    const sw = 1.5 + hash2(s, 72) * 4;
    const sh = 35 + hash2(s, 73) * 140;
    const sg = ctx.createLinearGradient(sx, 0, sx, sh);
    sg.addColorStop(0, 'rgba(95, 88, 76, 0.09)');
    sg.addColorStop(1, 'rgba(95, 88, 76, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx, 0, sw, sh);
  }

  for (let i = 0; i < 2000; i++) {
    const x = hash2(i, 1) * size;
    const y = hash2(i, 2) * size;
    const r = 1 + hash2(i, 3) * 5;
    const shade = hash2(i, 4);

    ctx.fillStyle = shade > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(130,120,106,0.06)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bV = Math.round(112 + shade * 32);
    bCtx.fillStyle = `rgba(${bV},${bV},${bV},0.38)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finalizeTexture(cMap, true, 3, 1, maxAniso),
    bumpMap: finalizeTexture(cBump, false, 3, 1, maxAniso),
    roughnessMap: finalizeTexture(cRough, false, 3, 1, maxAniso),
  };
}

/**
 * Dark slate-charcoal masonry plinth face with subtle soil splash near base
 */
export function createPlinthTextures(maxAniso: number): PbrTextureSet {
  const size = 256;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = size;
  cMap.height = cBump.height = cRough.height = size;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#2e383f');
  grad.addColorStop(0.75, '#2b343a');
  grad.addColorStop(1, '#3b3732'); // subtle earthy dust near courtyard gravel
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#7e7e7e';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1100; i++) {
    const x = hash2(i, 7) * size;
    const y = hash2(i, 8) * size;
    const rad = 0.8 + hash2(i, 9) * 2.8;
    const v = hash2(i, 10);
    ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(10,14,18,0.1)';
    ctx.fillRect(x, y, rad, rad);

    const bv = Math.round(110 + v * 35);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, rad, rad);
  }

  return {
    map: finalizeTexture(cMap, true, 4, 1, maxAniso),
    bumpMap: finalizeTexture(cBump, false, 4, 1, maxAniso),
    roughnessMap: finalizeTexture(cRough, false, 4, 1, maxAniso),
  };
}

/**
 * Speckled dark black-brown granite verandah ledge & steps
 */
export function createGraniteTextures(maxAniso: number): PbrTextureSet {
  const size = 256;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = size;
  cMap.height = cBump.height = cRough.height = size;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;

  ctx.fillStyle = '#252325';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#828282';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#707070'; // Semi-polished stone
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2600; i++) {
    const x = hash2(i, 12) * size;
    const y = hash2(i, 13) * size;
    const s = 0.8 + hash2(i, 14) * 2.2;
    const kind = hash2(i, 15);
    if (kind > 0.78) {
      ctx.fillStyle = 'rgba(218, 205, 190, 0.35)';
    } else if (kind > 0.45) {
      ctx.fillStyle = 'rgba(130, 122, 118, 0.3)';
    } else {
      ctx.fillStyle = 'rgba(14, 14, 16, 0.45)';
    }
    ctx.fillRect(x, y, s, s);
  }

  return {
    map: finalizeTexture(cMap, true, 6, 2, maxAniso),
    bumpMap: finalizeTexture(cBump, false, 6, 2, maxAniso),
    roughnessMap: finalizeTexture(cRough, false, 6, 2, maxAniso),
  };
}

/**
 * Maroon-mahogany painted Kerala timber for doors and grilled windows
 */
export function createTimberTextures(maxAniso: number): PbrTextureSet {
  const size = 256;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = size;
  cMap.height = cBump.height = cRough.height = size;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;

  ctx.fillStyle = '#5a1e1b';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9e9e9e';
  rCtx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 3) {
    const v = hash2(x, 22);
    ctx.fillStyle = v > 0.5 ? 'rgba(30, 8, 6, 0.22)' : 'rgba(130, 52, 42, 0.14)';
    ctx.fillRect(x, 0, 2, size);
    const bv = Math.round(112 + v * 32);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, 2, size);
  }

  return {
    map: finalizeTexture(cMap, true, 2, 2, maxAniso),
    bumpMap: finalizeTexture(cBump, false, 2, 2, maxAniso),
    roughnessMap: finalizeTexture(cRough, false, 2, 2, maxAniso),
  };
}

/**
 * Corrugated sheet roof (for Narrow Veranda, Store Room, and side Carport shed)
 */
export function createSheetRoofTextures(maxAniso: number): PbrTextureSet {
  const size = 256;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = size;
  cMap.height = cBump.height = cRough.height = size;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;

  const ribs = 16;
  const ribW = size / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * ribW;
    const grad = ctx.createLinearGradient(x, 0, x + ribW, 0);
    grad.addColorStop(0, '#36434a');
    grad.addColorStop(0.5, '#596b74');
    grad.addColorStop(1, '#313d44');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, ribW, size);

    const bGrad = bCtx.createLinearGradient(x, 0, x + ribW, 0);
    bGrad.addColorStop(0, '#2a2a2a');
    bGrad.addColorStop(0.5, '#e8e8e8');
    bGrad.addColorStop(1, '#2a2a2a');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(x, 0, ribW, size);
  }
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);

  return {
    map: finalizeTexture(cMap, true, 6, 2, maxAniso),
    bumpMap: finalizeTexture(cBump, false, 6, 2, maxAniso),
    roughnessMap: finalizeTexture(cRough, false, 6, 2, maxAniso),
  };
}

/**
 * Weathered concrete slab with tropical moss patina along eaves (Old Toilet roof)
 */
export function createFlatConcreteTextures(maxAniso: number): PbrTextureSet {
  const size = 256;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = size;
  cMap.height = cBump.height = cRough.height = size;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;

  ctx.fillStyle = '#8b908e';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e8e8e8';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = hash2(i, 31) * size;
    const y = hash2(i, 32) * size;
    const r = 2 + hash2(i, 33) * 8;
    const isMoss = hash2(i, 34) > 0.62;
    ctx.fillStyle = isMoss ? 'rgba(62, 78, 44, 0.25)' : 'rgba(40, 44, 42, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finalizeTexture(cMap, true, 2, 2, maxAniso),
    bumpMap: finalizeTexture(cBump, false, 2, 2, maxAniso),
    roughnessMap: finalizeTexture(cRough, false, 2, 2, maxAniso),
  };
}

/**
 * Crushed granite-gravel courtyard with warm laterite soil patches
 */
export function createGravelGroundTextures(maxAniso: number): PbrTextureSet {
  const size = 512;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cBump.width = cRough.width = size;
  cMap.height = cBump.height = cRough.height = size;

  const ctx = cMap.getContext('2d')!;
  const bCtx = cBump.getContext('2d')!;
  const rCtx = cRough.getContext('2d')!;

  ctx.fillStyle = '#978d7e';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#ececec';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = hash2(i, 41) * size;
    const y = hash2(i, 42) * size;
    const rad = 1.1 + hash2(i, 43) * 2.6;
    const tone = hash2(i, 44);
    if (tone > 0.78) ctx.fillStyle = '#b9b1a4';
    else if (tone > 0.5) ctx.fillStyle = '#8b8378';
    else if (tone > 0.25) ctx.fillStyle = '#6f6960';
    else ctx.fillStyle = '#8c694e'; // warm laterite earth speck
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const bv = Math.round(70 + tone * 150);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finalizeTexture(cMap, true, 16, 16, maxAniso),
    bumpMap: finalizeTexture(cBump, false, 16, 16, maxAniso),
    roughnessMap: finalizeTexture(cRough, false, 16, 16, maxAniso),
  };
}

/**
 * Interior traditional Kerala cement-terracotta mosaic tile flooring
 */
export function createInteriorFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dfd5c5';
  ctx.fillRect(0, 0, size, size);

  const step = 64;
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const n = hash2(gx + 3, gy + 9);
      const tone = Math.round(218 + n * 14);
      ctx.fillStyle = `rgb(${tone}, ${tone - 10}, ${tone - 22})`;
      ctx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
      // Subtle warm mosaic fleck
      for (let k = 0; k < 18; k++) {
        const fx = gx * step + 4 + hash2(gx * 20 + k, gy) * (step - 8);
        const fy = gy * step + 4 + hash2(gx, gy * 20 + k) * (step - 8);
        ctx.fillStyle = k % 3 === 0 ? 'rgba(138, 86, 62, 0.14)' : 'rgba(90, 82, 72, 0.11)';
        ctx.fillRect(fx, fy, 2, 2);
      }
    }
  }

  ctx.strokeStyle = 'rgba(84, 74, 64, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  return finalizeTexture(canvas, true, 4, 4, maxAniso);
}

/**
 * Drawing A-01 zone overlay texture for Translucent/Cutaway inspection mode
 */
export function createZoneOverlayTexture(type: RoofZoneType, maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = ROOF_ZONE_META[type].hex;
  ctx.fillRect(0, 0, size, size);

  if (type === 'concrete') {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let y = 10; y < size; y += 18) {
      for (let x = 10; x < size; x += 18) {
        ctx.beginPath();
        ctx.arc(x + ((y / 18) % 2 ? 9 : 0), y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (type === 'wooden') {
    ctx.strokeStyle = 'rgba(255,248,238,0.28)';
    ctx.lineWidth = 2;
    for (let i = -size; i < size * 2; i += 18) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }
  } else if (type === 'asbestos') {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let x = 0; x < size; x += 16) {
      ctx.fillRect(x, 0, 5, size);
    }
  }

  return finalizeTexture(canvas, true, 3, 3, maxAniso);
}

/**
 * Crisp room label decal for floor plan inspection
 */
export function createFloorLabelTexture(title: string, tag: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 192);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 36px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(title.toUpperCase(), 256, 74);

  ctx.font = '500 21px "Noto Sans", system-ui, sans-serif';
  ctx.fillStyle = '#0e5774';
  ctx.fillText(tag, 256, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createRevisionDiscTexture(num: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();

  ctx.font = '700 56px "Noto Sans", sans-serif';
  ctx.fillStyle = '#dc2626';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), 64, 67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Architectural courtyard compass rose showing Front = North (+Z)
 */
export function createCompassRoseTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle slate medallion ring
  ctx.beginPath();
  ctx.arc(c, c, 212, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#0e5774';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(c, c, 192, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(14, 87, 116, 0.35)';
  ctx.stroke();

  // Degree tick marks
  for (let a = 0; a < 360; a += 15) {
    const rad = (a * Math.PI) / 180;
    const r0 = a % 90 === 0 ? 156 : a % 45 === 0 ? 168 : 178;
    ctx.beginPath();
    ctx.moveTo(c + Math.sin(rad) * r0, c - Math.cos(rad) * r0);
    ctx.lineTo(c + Math.sin(rad) * 190, c - Math.cos(rad) * 190);
    ctx.lineWidth = a % 90 === 0 ? 4 : 2;
    ctx.strokeStyle = a === 0 ? '#b45309' : '#0e5774';
    ctx.stroke();
  }

  // North arrow blade (pointing UP on canvas = +Z North in world after group rotation)
  ctx.beginPath();
  ctx.moveTo(c, c - 146);
  ctx.lineTo(c + 28, c + 12);
  ctx.lineTo(c, c - 14);
  ctx.closePath();
  ctx.fillStyle = '#0e5774';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(c, c - 146);
  ctx.lineTo(c - 28, c + 12);
  ctx.lineTo(c, c - 14);
  ctx.closePath();
  ctx.fillStyle = '#14b8a6';
  ctx.fill();

  // South tail
  ctx.beginPath();
  ctx.moveTo(c, c + 126);
  ctx.lineTo(c + 18, c + 10);
  ctx.lineTo(c, c - 14);
  ctx.lineTo(c - 18, c + 10);
  ctx.closePath();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fill();

  // Cardinal labels
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#b45309';
  ctx.fillText('N', c, c - 172);

  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('E', c + 170, c);
  ctx.fillText('S', c, c + 170);
  ctx.fillText('W', c - 170, c);

  ctx.font = '700 18px "Noto Sans", sans-serif';
  ctx.fillStyle = '#0e5774';
  ctx.fillText('FRONT (+Z)', c, c + 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft contact ambient-occlusion texture for grounding plinths, steps, and SUV
 */
export function createContactAoTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(16, 14, 12, 0.58)');
  grad.addColorStop(0.55, 'rgba(18, 16, 14, 0.28)');
  grad.addColorStop(1, 'rgba(18, 16, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

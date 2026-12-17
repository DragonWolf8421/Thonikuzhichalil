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

      // Color gradient across curved Mangalore tile rib
      const grad = ctx.createLinearGradient(x, y, x + tileW, y);
      grad.addColorStop(0, `rgb(${Math.max(20, rBase - 34)}, ${Math.max(15, gBase - 22)}, ${Math.max(15, bBase - 18)})`);
      grad.addColorStop(0.28, `rgb(${rBase + 14}, ${gBase + 8}, ${bBase + 6})`);
      grad.addColorStop(0.55, `rgb(${rBase}, ${gBase}, ${bBase})`);
      grad.addColorStop(0.84, `rgb(${Math.max(20, rBase - 22)}, ${Math.max(15, gBase - 14)}, ${Math.max(15, bBase - 12)})`);
      grad.addColorStop(1, `rgb(${Math.max(15, rBase - 42)}, ${Math.max(12, gBase - 28)}, ${Math.max(12, bBase - 22)})`);

      ctx.fillStyle = grad;
      ctx.fillRect(x, y, tileW, tileH);

      // Horizontal overlapping lap shadow at bottom of each tile row
      const lapGrad = ctx.createLinearGradient(x, y + tileH - 10, x, y + tileH);
      lapGrad.addColorStop(0, 'rgba(18, 10, 8, 0)');
      lapGrad.addColorStop(1, 'rgba(14, 8, 6, 0.72)');
      ctx.fillStyle = lapGrad;
      ctx.fillRect(x, y + tileH - 10, tileW, 10);

      // Subtle lichen / dark rain weathering streak
      if (moss > 0.65) {
        ctx.fillStyle = `rgba(38, 44, 30, ${0.18 + (moss - 0.65) * 0.6})`;
        ctx.fillRect(x + 2, y + 4, tileW * 0.55, tileH - 6);
      }

      // Bump height profile (rib crest + lap step)
      const bGrad = bCtx.createLinearGradient(x, y, x + tileW, y);
      bGrad.addColorStop(0, '#2a2a2a');
      bGrad.addColorStop(0.32, '#f0f0f0');
      bGrad.addColorStop(0.65, '#b8b8b8');
      bGrad.addColorStop(1, '#1e1e1e');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(x, y, tileW, tileH - 4);
      bCtx.fillStyle = '#181818';
      bCtx.fillRect(x, y + tileH - 5, tileW, 5);

      // Roughness variation
      const rVal = Math.round(195 + n * 42);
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
 * Aged Kerala lime-plaster wall with subtle trowel grain and light surface patina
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

  ctx.fillStyle = '#f2efe8';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const x = hash2(i, 1) * size;
    const y = hash2(i, 2) * size;
    const r = 1 + hash2(i, 3) * 5;
    const shade = hash2(i, 4);

    ctx.fillStyle = shade > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(130,122,110,0.05)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bV = Math.round(115 + shade * 28);
    bCtx.fillStyle = `rgba(${bV},${bV},${bV},0.35)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finalizeTexture(cMap, true, 3, 2, maxAniso),
    bumpMap: finalizeTexture(cBump, false, 3, 2, maxAniso),
    roughnessMap: finalizeTexture(cRough, false, 3, 2, maxAniso),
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
 * Interior Kerala tile/oxide flooring
 */
export function createInteriorFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5ded2';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(92, 84, 74, 0.18)';
  ctx.lineWidth = 2;
  const step = 64;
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

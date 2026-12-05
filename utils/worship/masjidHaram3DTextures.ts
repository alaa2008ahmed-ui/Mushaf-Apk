import * as THREE from 'three';

const canvasCache = new Map<string, HTMLCanvasElement>();
let textureResolutionScale = 1;

export function setTextureResolutionScale(scale: number): void {
  const clamped = Math.max(0.45, Math.min(1, Number.isFinite(scale) ? scale : 1));
  textureResolutionScale = clamped;
}

export function getTextureResolutionScale(): number {
  return textureResolutionScale;
}

export function clearTextureCanvasCache(): void {
  canvasCache.clear();
}

function getOrCreateCanvas(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void
): HTMLCanvasElement {
  const s = textureResolutionScale;
  const scaledW = Math.max(64, Math.round(width * s));
  const scaledH = Math.max(64, Math.round(height * s));
  const cacheKey = `${key}@${scaledW}x${scaledH}`;
  const cached = canvasCache.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = scaledW;
  canvas.height = scaledH;
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  if (s !== 1) {
    ctx.scale(scaledW / width, scaledH / height);
  }
  draw(ctx, width, height);
  ctx.restore();
  canvasCache.set(cacheKey, canvas);
  return canvas;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-resolution authentic Kiswah cloth texture with
 * woven black silk jacquard sheen, ornate Thuluth-styled golden Hizam belt,
 * Qandil lanterns above Hizam, Samadiyah medallions below, corner embroidery bands,
 * and rich multi-panel East-wall Sitara (Burqa) door curtain.
 */
export function createKiswahTexture(hasSitara: boolean, maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas(`kiswah:${hasSitara ? 1 : 0}`, 768, 768, (ctx) => {
    ctx.save();
    ctx.scale(0.75, 0.75);
    const S = 1024;

    // Rich black silk gradient base with vertical drape shading
    const grad = ctx.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, '#141419');
    grad.addColorStop(0.28, '#0b0b0f');
    grad.addColorStop(0.65, '#09090d');
    grad.addColorStop(1, '#111116');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

  // Subtle vertical silk fold sheen
  for (let x = 0; x < S; x += 64) {
    const foldGrad = ctx.createLinearGradient(x, 0, x + 64, 0);
    foldGrad.addColorStop(0, 'rgba(255,255,255,0.0)');
    foldGrad.addColorStop(0.5, 'rgba(255,255,255,0.018)');
    foldGrad.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(x, 0, 64, S);
  }

  // Woven silk jacquard chevron & octagonal tasbeeh pattern (7-pattern subtle relief)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.038)';
  ctx.lineWidth = 1.6;
  for (let y = 16; y < S; y += 34) {
    ctx.beginPath();
    for (let x = 0; x <= S; x += 28) {
      const dy = (x / 28) % 2 === 0 ? 0 : 10;
      if (x === 0) ctx.moveTo(x, y + dy);
      else ctx.lineTo(x, y + dy);
    }
    ctx.stroke();

    for (let x = 28; x < S; x += 56) {
      ctx.beginPath();
      ctx.arc(x, y + 17, 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Vertical corner embroidered gold edge borders (Rukn seam bands)
  const edgeGold = ctx.createLinearGradient(0, 0, 24, 0);
  edgeGold.addColorStop(0, '#8d6516');
  edgeGold.addColorStop(0.5, '#f2d272');
  edgeGold.addColorStop(1, '#8d6516');
  ctx.fillStyle = edgeGold;
  ctx.fillRect(0, 0, 12, S);
  ctx.fillRect(S - 12, 0, 12, S);

  // Upper decorative Qandil (lamps/banners) above the Hizam
  for (let i = 0; i < 4; i++) {
    const cx = 128 + i * 256;
    const qy = 66;

    // Outer double-bordered arched cartouche
    ctx.fillStyle = 'rgba(222, 182, 74, 0.10)';
    ctx.fillRect(cx - 72, qy, 144, 114);
    ctx.strokeStyle = '#d7b048';
    ctx.lineWidth = 3.2;
    ctx.strokeRect(cx - 72, qy, 144, 114);
    ctx.strokeStyle = 'rgba(248, 224, 138, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - 63, qy + 9, 126, 96);

    // Ornate inner Qandil lamp medallion & calligraphy motif
    ctx.beginPath();
    ctx.arc(cx, qy + 57, 30, 0, Math.PI * 2);
    ctx.strokeStyle = '#efd074';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, qy + 57, 17, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(249, 232, 162, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Stylized Arabic praise strokes inside Qandil
    ctx.strokeStyle = '#f6df8c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 42, qy + 57);
    ctx.bezierCurveTo(cx - 20, qy + 38, cx + 20, qy + 74, cx + 42, qy + 54);
    ctx.stroke();
  }

  // Golden Hizam (upper horizontal calligraphic belt)
  const beltY = 228;
  const beltH = 114;
  const goldGrad = ctx.createLinearGradient(0, beltY, S, beltY + beltH);
  goldGrad.addColorStop(0, '#9c7119');
  goldGrad.addColorStop(0.25, '#e8c45a');
  goldGrad.addColorStop(0.5, '#fbe69a');
  goldGrad.addColorStop(0.75, '#d9af3b');
  goldGrad.addColorStop(1, '#946b17');

  // Triple ornate border rails of Hizam
  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, beltY, S, 13);
  ctx.fillRect(0, beltY + beltH - 13, S, 13);
  ctx.fillStyle = '#0e0c08';
  ctx.fillRect(0, beltY + 13, S, beltH - 26);

  // Subtle gold hairline inner borders
  ctx.fillStyle = '#d4a63a';
  ctx.fillRect(0, beltY + 17, S, 3);
  ctx.fillRect(0, beltY + beltH - 20, S, 3);

  // 4 Calligraphic Cartouche Panels separated by round rosette medallions
  for (let i = 0; i < 4; i++) {
    const px = 26 + i * 248;
    const pw = 224;
    const py = beltY + 25;
    const ph = beltH - 50;

    // Cartouche frame
    ctx.strokeStyle = '#e7c35a';
    ctx.lineWidth = 3.2;
    ctx.strokeRect(px, py, pw, ph);

    // Inner beveled filigree corners
    ctx.fillStyle = '#f6de87';
    [
      [px + 4, py + 4],
      [px + pw - 10, py + 4],
      [px + 4, py + ph - 10],
      [px + pw - 10, py + ph - 10],
    ].forEach(([bx, by]) => ctx.fillRect(bx, by, 6, 6));

    // Authentic Thuluth-inspired rhythmic golden script strokes
    ctx.strokeStyle = '#f3d474';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(px + 18, py + ph * 0.58);
    ctx.bezierCurveTo(px + 54, py + ph * 0.25, px + 88, py + ph * 0.8, px + 124, py + ph * 0.44);
    ctx.bezierCurveTo(px + 156, py + ph * 0.2, px + 184, py + ph * 0.72, px + pw - 18, py + ph * 0.48);
    ctx.stroke();

    // Vertical Alif / Lam ascenders & diacritic dots
    ctx.lineWidth = 2.8;
    for (let s = 26; s < pw - 22; s += 22) {
      const topOff = (s % 44 === 0 ? 7 : 12);
      ctx.beginPath();
      ctx.moveTo(px + s, py + topOff);
      ctx.lineTo(px + s, py + ph - 11);
      ctx.stroke();

      ctx.fillStyle = '#fbe89c';
      ctx.beginPath();
      ctx.arc(px + s + 6, py + ph * 0.26, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosette separator between cartouches
    if (i < 3) {
      const rx = px + pw + 12;
      const ry = beltY + beltH / 2;
      ctx.beginPath();
      ctx.arc(rx, ry, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#e6c156';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#14110b';
      ctx.fill();
    }
  }

  // Four golden oval cartouches below the Hizam (قناديل بيضاوية الشكل)
  for (let i = 0; i < 4; i++) {
    const cx = 128 + i * 256;
    const cy = 446;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 38, 24, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(218, 178, 66, 0.18)';
    ctx.fill();
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = '#dfba4c';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, 27, 16, 0, 0, Math.PI * 2);
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = '#f5da80';
    ctx.stroke();

    // Inner filigree motif
    ctx.strokeStyle = '#f7e49c';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - 10, cy - 8, 20, 16);
    ctx.restore();
  }

  // Eastern Wall Sitara (Kaaba Door Golden Embroidered Curtain / Burqa) bounds
  const sx = 544;
  const sw = 216;
  const sy = beltY + beltH + 14;
  const sh = 388; // Bottom at y=744 (~2.40m worldY), cleanly above standing pilgrims' heads

  // Secondary lower horizontal gold embroidery band near base (kept clear under the door when hasSitara is true)
  if (hasSitara) {
    ctx.fillStyle = 'rgba(202, 158, 52, 0.42)';
    ctx.fillRect(0, 954, sx, 10);
    ctx.fillRect(sx + sw, 954, S - (sx + sw), 10);
    ctx.fillStyle = '#c4962c';
    ctx.fillRect(0, 972, sx, 14);
    ctx.fillRect(sx + sw, 972, S - (sx + sw), 14);
  } else {
    ctx.fillStyle = 'rgba(202, 158, 52, 0.42)';
    ctx.fillRect(0, 954, S, 10);
    ctx.fillStyle = '#c4962c';
    ctx.fillRect(0, 972, S, 14);
  }

  // Eastern Wall Sitara (Kaaba Door Golden Embroidered Curtain / Burqa)
  if (hasSitara) {
    // Deep dark backing of the Sitara
    ctx.fillStyle = '#0b0a08';
    ctx.fillRect(sx, sy, sw, sh);

    // Triple embroidered border frame
    ctx.strokeStyle = '#e7c35a';
    ctx.lineWidth = 7;
    ctx.strokeRect(sx + 4, sy + 4, sw - 8, sh - 8);
    ctx.strokeStyle = '#b98b24';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(sx + 13, sy + 13, sw - 26, sh - 26);

    const sGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    sGrad.addColorStop(0, '#be8e24');
    sGrad.addColorStop(0.45, '#fae08a');
    sGrad.addColorStop(0.65, '#dfb444');
    sGrad.addColorStop(1, '#a97b1a');

    // Top arched inscription header (Burqa crown)
    ctx.fillStyle = sGrad;
    ctx.fillRect(sx + 20, sy + 20, sw - 40, 36);
    ctx.fillStyle = '#18140c';
    ctx.fillRect(sx + 25, sy + 25, sw - 50, 26);
    ctx.strokeStyle = '#f6dc84';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx + 36, sy + 38);
    ctx.bezierCurveTo(sx + 76, sy + 26, sx + 140, sy + 50, sx + sw - 36, sy + 36);
    ctx.stroke();

    // Central golden Mihrab arch canopy above the door curtain
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(sx + sw / 2, sy + 118, 54, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#15120a';
    ctx.beginPath();
    ctx.arc(sx + sw / 2, sy + 118, 40, Math.PI, 0);
    ctx.fill();

    // Central circular medallion inside the arch
    ctx.beginPath();
    ctx.arc(sx + sw / 2, sy + 96, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#e9c458';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + sw / 2, sy + 96, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#15120a';
    ctx.fill();

    // Twin vertical embroidered door curtain panels
    const panelW = (sw - 58) / 2;
    const panelY = sy + 126;
    const panelH = 210;
    const boxOffsets = [10, 70, 144];
    const boxHeights = [48, 62, 48];
    [sx + 24, sx + 34 + panelW].forEach((px) => {
      ctx.fillStyle = sGrad;
      ctx.fillRect(px, panelY, panelW, panelH);

      // Recessed dark-silk calligraphy & floral medallions on each curtain leaf
      boxOffsets.forEach((offY, idx) => {
        const my = panelY + offY;
        const mh = boxHeights[idx];
        ctx.fillStyle = '#17130b';
        ctx.fillRect(px + 10, my, panelW - 20, mh);
        ctx.strokeStyle = '#f7e296';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(px + 14, my + 4, panelW - 28, mh - 8);

        ctx.beginPath();
        ctx.arc(px + panelW / 2, my + mh / 2, 11, 0, Math.PI * 2);
        ctx.stroke();
      });
    });

    // Twin golden Sitara locks/rings & lower embroidered fringe tassels
    ctx.fillStyle = '#fff0ae';
    ctx.beginPath();
    ctx.arc(sx + sw / 2 - 12, sy + 231, 6, 0, Math.PI * 2);
    ctx.arc(sx + sw / 2 + 12, sy + 231, 6, 0, Math.PI * 2);
    ctx.fill();

    // Hanging golden tassels along Sitara base
    ctx.fillStyle = '#e7c153';
    for (let tx = sx + 22; tx <= sx + sw - 22; tx += 14) {
      ctx.fillRect(tx, sy + 340, 5, 22);
      ctx.beginPath();
      ctx.arc(tx + 2.5, sy + 366, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
    ctx.restore();
  });

  return finalizeTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Kaaba roof marble pavers & geometric framing texture.
 */
export function createKaabaRoofTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas('kaabaRoof', 512, 512, (ctx) => {
    ctx.fillStyle = '#ded9cf';
    ctx.fillRect(0, 0, 512, 512);

    // Marble slab grid
    ctx.strokeStyle = 'rgba(130, 122, 108, 0.32)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Outer perimeter marble border & drainage frame
    ctx.strokeStyle = '#7c7466';
    ctx.lineWidth = 18;
    ctx.strokeRect(18, 18, 476, 476);
  });

  return finalizeTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Cooling warm off-white Thassos marble tile texture for Mataf floor
 * featuring large square marble slabs, delicate natural veining, and crisp
 * warm grey-gold grout joints sized proportionally for the 86m Mataf courtyard.
 */
export function createMatafMarbleTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const S = 512;
  const tiles = 4;
  const tile = S / tiles; // 128px per marble slab -> 16 repeats = 64 tiles across 86m (~1.34m/slab)

  const canvas = getOrCreateCanvas('matafMarbleV2', S, S, (ctx) => {
    ctx.fillStyle = '#f2f0eb';
    ctx.fillRect(0, 0, S, S);

    const slabTones = ['#f3f1ec', '#eeebe4', '#f0ede7', '#eae6de'];

    for (let row = 0; row < tiles; row++) {
      for (let col = 0; col < tiles; col++) {
        const x = col * tile;
        const y = row * tile;
        const seed = (row * 7 + col * 11) % 13;

        // Subtle per-slab warm marble shade variation
        ctx.fillStyle = slabTones[(row * 3 + col * 5) % slabTones.length];
        ctx.fillRect(x, y, tile, tile);

        ctx.save();
        ctx.beginPath();
        ctx.rect(x + 2, y + 2, tile - 4, tile - 4);
        ctx.clip();

        // Delicate natural Thassos/Carrara marble veining per slab
        ctx.strokeStyle = 'rgba(162, 152, 134, 0.24)';
        ctx.lineWidth = 1.4;
        for (let v = 0; v < 2; v++) {
          const yOff = 24 + ((seed * 19 + v * 53) % 82);
          const sweep = ((seed + v) % 2 === 0 ? 1 : -1) * (18 + (seed % 14));
          ctx.beginPath();
          ctx.moveTo(x - 6, y + yOff);
          ctx.bezierCurveTo(
            x + tile * 0.34,
            y + yOff + sweep,
            x + tile * 0.68,
            y + yOff - sweep * 0.85,
            x + tile + 6,
            y + yOff + sweep * 0.35
          );
          ctx.stroke();
        }

        // Secondary whisper vein with subtle warm gold mineral tint
        ctx.strokeStyle = 'rgba(184, 166, 128, 0.16)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x + 14 + (seed % 28), y - 4);
        ctx.bezierCurveTo(
          x + tile * 0.45,
          y + tile * 0.35,
          x + tile * 0.55,
          y + tile * 0.7,
          x + tile - 16 - (seed % 24),
          y + tile + 4
        );
        ctx.stroke();

        // Subtle architectural bevel highlight (top/left) and edge depth (bottom/right)
        ctx.strokeStyle = 'rgba(255, 253, 249, 0.52)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + 2.5, y + tile - 2.5);
        ctx.lineTo(x + 2.5, y + 2.5);
        ctx.lineTo(x + tile - 2.5, y + 2.5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(168, 158, 140, 0.24)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + tile - 2.5, y + 2.5);
        ctx.lineTo(x + tile - 2.5, y + tile - 2.5);
        ctx.lineTo(x + 2.5, y + tile - 2.5);
        ctx.stroke();

        ctx.restore();
      }
    }

    // Outer warm champagne-grey joint bed
    ctx.strokeStyle = 'rgba(166, 150, 116, 0.54)';
    ctx.lineWidth = 4.4;
    for (let i = 0; i <= tiles; i++) {
      const p = i * tile;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, S);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(S, p);
      ctx.stroke();
    }

    // Crisp central joint line so tile divisions remain distinct up close and from orbit
    ctx.strokeStyle = 'rgba(128, 116, 94, 0.66)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i <= tiles; i++) {
      const p = i * tile;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, S);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(S, p);
      ctx.stroke();
    }

    // Subtle warm-gold corner tie dots at slab intersections (wraps cleanly across 0/S)
    ctx.fillStyle = 'rgba(182, 154, 96, 0.42)';
    for (let r = 0; r <= tiles; r++) {
      for (let c = 0; c <= tiles; c++) {
        ctx.fillRect(c * tile - 2.2, r * tile - 2.2, 4.4, 4.4);
      }
    }
  });

  return finalizeTexture(canvas, 16, 16, maxAnisotropy);
}

/**
 * Exterior Makkah plaza marble tile texture matching the interior Mataf
 * Thassos marble ceramic tiles (same slab veining, bevels, and crisp grout joints).
 */
export function createPlazaMarbleTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  return createMatafMarbleTexture(maxAnisotropy);
}

/**
 * Rich high-resolution (512x512) Masjid al-Haram prayer carpet texture featuring
 * royal emerald woven pile, golden saf row bands, arched mihrab prayer mats,
 * geometric corner medallions, and delicate arabesque floral motifs.
 */
export function createPrayerCarpetTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const S = 512;
  const canvas = getOrCreateCanvas('prayerCarpet', S, S, (ctx) => {
    // Rich Masjid al-Haram emerald pile base
    ctx.fillStyle = '#124e37';
    ctx.fillRect(0, 0, S, S);

  // Subtle woven alternating pile rows
  ctx.fillStyle = '#0e412d';
  for (let y = 0; y < S; y += 64) {
    ctx.fillRect(0, y, S, 32);
  }

  // Fine horizontal weave texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
  for (let y = 0; y < S; y += 4) {
    ctx.fillRect(0, y, S, 1);
  }

  // Saf prayer rows (8 rows across 512px -> 64px each)
  for (let y = 0; y < S; y += 64) {
    // Crisp golden saf shoulder alignment band
    ctx.fillStyle = '#dfb556';
    ctx.fillRect(0, y, S, 5);
    ctx.fillStyle = '#9c7322';
    ctx.fillRect(0, y + 5, S, 2);

    // Foot alignment divider line at bottom of row
    ctx.fillStyle = 'rgba(224, 184, 92, 0.35)';
    ctx.fillRect(0, y + 58, S, 2);

    // Individual arched Mihrab prayer spots (8 per row)
    for (let x = 32; x < S; x += 64) {
      // Pointed arch mihrab niche outline
      ctx.strokeStyle = 'rgba(232, 194, 98, 0.62)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 22, y + 56);
      ctx.lineTo(x - 22, y + 28);
      ctx.quadraticCurveTo(x - 22, y + 14, x, y + 10);
      ctx.quadraticCurveTo(x + 22, y + 14, x + 22, y + 28);
      ctx.lineTo(x + 22, y + 56);
      ctx.stroke();

      // Inner dark-emerald mihrab field
      ctx.fillStyle = 'rgba(8, 42, 29, 0.45)';
      ctx.fill();

      // Central hanging floral lamp rosette inside each prayer spot
      ctx.fillStyle = 'rgba(235, 198, 102, 0.58)';
      ctx.beginPath();
      ctx.arc(x, y + 29, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Bottom ornamental diamond between mats
      ctx.fillStyle = 'rgba(220, 180, 84, 0.45)';
      ctx.beginPath();
      ctx.moveTo(x + 32, y + 40);
      ctx.lineTo(x + 36, y + 46);
      ctx.lineTo(x + 32, y + 52);
      ctx.lineTo(x + 28, y + 46);
      ctx.closePath();
      ctx.fill();
    }
  }
  });

  return finalizeTexture(canvas, 12, 12, maxAnisotropy);
}

/**
 * Makkah limestone / granite facade texture (512x512) for arches, colonnades and outer walls.
 */
export function createFacadeStoneTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const S = 512;
  const canvas = getOrCreateCanvas('facadeStone', S, S, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, '#efe6d6');
  grad.addColorStop(0.5, '#e9decb');
  grad.addColorStop(1, '#e1d3bd');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Ashlar limestone courses
  ctx.strokeStyle = 'rgba(155, 136, 108, 0.28)';
  ctx.lineWidth = 2;
  for (let y = 0; y < S; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
    const offset = (y / 48) % 2 === 0 ? 0 : 48;
    for (let x = offset; x < S; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 48);
      ctx.stroke();
    }
  }

  // Carved Islamic dentil & gilded cornice frieze bands
  ctx.fillStyle = 'rgba(198, 158, 76, 0.48)';
  ctx.fillRect(0, 14, S, 18);
  ctx.fillStyle = 'rgba(130, 108, 78, 0.30)';
  ctx.fillRect(0, 36, S, 6);

  ctx.fillStyle = 'rgba(198, 158, 76, 0.32)';
  for (let x = 12; x < S; x += 32) {
    ctx.fillRect(x, 46, 16, 8);
  }
  });

  return finalizeTexture(canvas, 4, 2, maxAnisotropy);
}

/**
 * Ornate Islamic Mashrabiya pierced arch window grille texture (512x512)
 * with double stone surround, warm amber glass, brass star latticework & upper fanlight.
 */
export function createMashrabiyaTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const S = 512;
  const canvas = getOrCreateCanvas('mashrabiya', S, S, (ctx) => {
    // Carved stone outer surround
    ctx.fillStyle = '#ddd0ba';
    ctx.fillRect(0, 0, S, S);

  // Outer carved golden-stone frame
  ctx.strokeStyle = '#c9a456';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, S - 28, S - 28);
  ctx.strokeStyle = '#8b6d3b';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, S - 52, S - 52);

  // Warm illuminated amber-stained interior behind bronze/wooden lattice
  const bg = ctx.createRadialGradient(256, 240, 20, 256, 256, 240);
  bg.addColorStop(0, '#b58438');
  bg.addColorStop(0.55, '#6e4e24');
  bg.addColorStop(1, '#2b1f12');

  // Pointed Islamic Arch Window Cutout
  ctx.beginPath();
  ctx.moveTo(64, 476);
  ctx.lineTo(64, 212);
  ctx.quadraticCurveTo(64, 72, 256, 46);
  ctx.quadraticCurveTo(448, 72, 448, 212);
  ctx.lineTo(448, 476);
  ctx.closePath();
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Subtle colored stained-glass diamond accents near upper arch
  ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
  ctx.beginPath();
  ctx.arc(256, 142, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.26)';
  ctx.beginPath();
  ctx.arc(178, 178, 24, 0, Math.PI * 2);
  ctx.arc(334, 178, 24, 0, Math.PI * 2);
  ctx.fill();

  // Dense diagonal & vertical Islamic Mashrabiya lattice
  ctx.strokeStyle = 'rgba(232, 192, 104, 0.85)';
  ctx.lineWidth = 3.8;
  for (let i = -S; i < S * 2; i += 36) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + S, S);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + S, 0);
    ctx.lineTo(i, S);
    ctx.stroke();
  }

  // Central vertical mullion & horizontal transom bars dividing twin window lights
  ctx.fillStyle = '#3b2b18';
  ctx.fillRect(248, 46, 16, 430);
  ctx.fillRect(64, 212, 384, 14);
  ctx.strokeStyle = '#e7c46a';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(248, 46, 16, 430);
  ctx.strokeRect(64, 212, 384, 14);

  // Ornamental 8-pointed star rosette inside transom arch
  ctx.save();
  ctx.translate(256, 142);
  ctx.strokeStyle = '#f7dc84';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(-26, -26, 52, 52);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-26, -26, 52, 52);
  ctx.restore();

  ctx.restore();

  // Outer carved golden arch molding
  ctx.strokeStyle = '#e5be62';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(64, 476);
  ctx.lineTo(64, 212);
  ctx.quadraticCurveTo(64, 72, 256, 46);
  ctx.quadraticCurveTo(448, 72, 448, 212);
  ctx.lineTo(448, 476);
  ctx.stroke();
  });

  return finalizeTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Polished marble floor texture for Al-Mas'a (Safa & Marwah corridor)
 * featuring dual directional track borders and subtle emerald accents.
 */
export function createMasaFloorTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas('masaFloor', 512, 512, (ctx) => {
    // Luminous reflective white Makkah marble across all tracks
    ctx.fillStyle = '#fbfaf6';
    ctx.fillRect(0, 0, 512, 512);

  // Subtle alternating pearl-white marble slab tone variation
  ctx.fillStyle = 'rgba(242, 239, 232, 0.36)';
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      if (((x / 64 + y / 64) & 1) === 0) {
        ctx.fillRect(x, y, 64, 64);
      }
    }
  }

  // Delicate natural Thassos/Carrara marble veining across the entire corridor
  ctx.strokeStyle = 'rgba(180, 174, 162, 0.20)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    const y0 = (i * 27) % 512;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(150, y0 + 13, 355, y0 - 11, 512, y0 + 5);
    ctx.stroke();
  }

  // Central Bidirectional Wheelchair & Electric Cart Corridor — crisp light-ivory marble with subtle inlay (208..304 -> 5.3m of 28.3m total width)
  ctx.fillStyle = '#f3f5f3';
  ctx.fillRect(208, 0, 96, 512);


  // Warm brass/gold architectural trim borders flanking outer colonnades & central columns
  ctx.fillStyle = 'rgba(196, 160, 86, 0.42)';
  ctx.fillRect(16, 0, 5, 512);
  ctx.fillRect(491, 0, 5, 512);
  ctx.fillRect(209, 0, 3, 512);
  ctx.fillRect(300, 0, 3, 512);

  // Subtle dashed white-gold divider between wheelchair outer lanes & electric cart inner lanes
  ctx.strokeStyle = 'rgba(196, 166, 98, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([18, 14]);
  [232, 280].forEach((lx) => {
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, 512);
    ctx.stroke();
  });

  // Center bidirectional dashed gold median line (x = masaX -> px 256)
  ctx.strokeStyle = 'rgba(212, 175, 85, 0.72)';
  ctx.lineWidth = 3.0;
  ctx.setLineDash([24, 16]);
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle directional marble inlay chevrons
  const drawChevron = (cx: number, cy: number, dirY: number, size: number) => {
    ctx.beginPath();
    ctx.moveTo(cx - size, cy - dirY * size * 0.75);
    ctx.lineTo(cx, cy + dirY * size * 0.65);
    ctx.lineTo(cx + size, cy - dirY * size * 0.75);
    ctx.stroke();
  };

  ctx.strokeStyle = 'rgba(15, 118, 110, 0.28)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 64; y < 512; y += 128) {
    drawChevron(76, y, 1, 6.8);  // Return pedestrian track outer (+Z Marwah -> Safa)
    drawChevron(150, y, 1, 6.8); // Return pedestrian track inner (+Z Marwah -> Safa)
    drawChevron(220, y, 1, 5.5);
    drawChevron(244, y, 1, 6.0);
    drawChevron(268, y, -1, 6.0);
    drawChevron(292, y, -1, 5.5);
    drawChevron(362, y, -1, 6.8); // Outbound pedestrian track inner (-Z Safa -> Marwah)
    drawChevron(436, y, -1, 6.8); // Outbound pedestrian track outer (-Z Safa -> Marwah)
  }

  // Crisp polished marble slab tile grid
  ctx.strokeStyle = 'rgba(175, 168, 155, 0.26)';
  ctx.lineWidth = 1.25;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 64; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  });

  return finalizeTexture(canvas, 1, 6, maxAnisotropy);
}

/**
 * Arabic/Golden decorative plaque texture for Safa, Marwah, and major gate headers.
 */
export function createCalligraphyPlaqueTexture(
  titleAr: string,
  subtitleAr: string,
  bgHex = '#0b3b2e',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas(`plaque:${titleAr}:${subtitleAr}:${bgHex}`, 512, 192, (ctx) => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 192);

    // Ornate double gold frame
    ctx.strokeStyle = '#f5d061';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 176);
    ctx.strokeStyle = '#d4a338';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(18, 18, 476, 156);

    // Title text
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px Cairo, Amiri, serif';
    ctx.fillText(titleAr, 256, 78);

    // Subtitle text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Cairo, sans-serif';
    ctx.fillText(subtitleAr, 256, 138);
  });

  return finalizeTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * High-contrast 3D portal signboard texture showing each gate's Arabic name and number.
 */
export function createGatePlaqueTexture(
  gateNameAr: string,
  gateNumber: string,
  isMajor = false,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas(`gate:${gateNameAr}:${gateNumber}:${isMajor ? 1 : 0}`, 384, 128, (ctx) => {
    ctx.fillStyle = isMajor ? '#09382b' : '#10253f';
    ctx.fillRect(0, 0, 384, 128);

    // Double golden border
    ctx.strokeStyle = '#f5d061';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 374, 118);
    ctx.strokeStyle = '#d4a338';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, 360, 104);

    // Gate name (auto-fit width cleanly)
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let fontSize = gateNameAr.length > 18 ? 26 : gateNameAr.length > 13 ? 31 : 36;
    ctx.font = `bold ${fontSize}px Cairo, Amiri, sans-serif`;
    while (ctx.measureText(gateNameAr).width > 338 && fontSize > 18) {
      fontSize -= 2;
      ctx.font = `bold ${fontSize}px Cairo, Amiri, sans-serif`;
    }
    ctx.fillText(gateNameAr, 192, 48);

    // Gate number subtitle
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Cairo, sans-serif';
    ctx.fillText(`باب رقم ${gateNumber}`, 192, 92);
  });

  return finalizeTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Zamzam drinking water fountain & colman station Arabic badge texture.
 */
export function createZamzamSignTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas('zamzamSign', 256, 96, (ctx) => {
    ctx.fillStyle = '#083b2b';
    ctx.fillRect(0, 0, 256, 96);

    ctx.strokeStyle = '#e8c156';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 88);

    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 30px Cairo, sans-serif';
    ctx.fillText('ماء زمزم المبارك', 128, 36);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 18px Cairo, sans-serif';
    ctx.fillText('مبرد  •  غير مبرد', 128, 68);
  });

  return finalizeTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Natural Makkah granite rock texture for Safa and Marwah outcrops.
 */
export function createGraniteRockTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas('graniteRock', 128, 128, (ctx) => {
    ctx.save();
    ctx.scale(0.5, 0.5);
    ctx.fillStyle = '#685f55';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 320; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const r = 2 + (i % 5);
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(36,32,28,0.4)'
          : i % 3 === 1
            ? 'rgba(165,152,138,0.3)'
            : 'rgba(95,85,76,0.34)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  return finalizeTexture(canvas, 2, 2, maxAnisotropy);
}

/**
 * Iconic Makkah Royal Clock Tower (Abraj Al-Bait) dial face texture:
 * Deep forest-emerald Islamic mosaic spandrels with gold filigree corners,
 * pearlescent white-ivory dial, golden-champagne arabesque star backing,
 * Saudi Royal Palm-and-Swords emblem, 60 precision ticks, and 12 sculpted hour batons.
 * (Hands are rendered as real 3D physical meshes synced to live Makkah time.)
 */
export function createClockFaceTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas('clockFace', 512, 512, (ctx) => {
    ctx.save();
    ctx.scale(0.5, 0.5);
    const size = 1024;
    const cx = size / 2;
    const cy = size / 2;

    // Deep forest-emerald Islamic mosaic spandrel panel
    const bgGrad = ctx.createRadialGradient(cx, cy, 240, cx, cy, 720);
    bgGrad.addColorStop(0, '#0f3d2e');
    bgGrad.addColorStop(0.65, '#092b20');
    bgGrad.addColorStop(1, '#061d15');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle emerald mosaic grid tiles on the spandrel background
    ctx.strokeStyle = 'rgba(218, 178, 72, 0.14)';
    ctx.lineWidth = 1.5;
    for (let g = 32; g < size; g += 32) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }

    // Ornate outer 24k gold double frame
    ctx.strokeStyle = '#d9b047';
    ctx.lineWidth = 24;
    ctx.strokeRect(14, 14, size - 28, size - 28);
    ctx.strokeStyle = '#f5dc86';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 34, size - 68, size - 68);

    // 4 Corner Islamic 8-pointed Arabesque Star Medallions
    const cornerCenters: Array<[number, number]> = [
      [110, 110],
      [size - 110, 110],
      [110, size - 110],
      [size - 110, size - 110],
    ];
    cornerCenters.forEach(([mx, my]) => {
      ctx.save();
      ctx.translate(mx, my);
      for (let k = 0; k < 2; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 4);
        ctx.fillStyle = '#c99c33';
        ctx.strokeStyle = '#f7e199';
        ctx.lineWidth = 3;
        ctx.fillRect(-38, -38, 76, 76);
        ctx.strokeRect(-38, -38, 76, 76);
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fillStyle = '#093426';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#f3d678';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#e7be52';
      ctx.fill();
      ctx.restore();
    });

    // Pearlescent white-ivory luminous dial face (matches real Makkah Clock)
    const dialR = 428;
    const dialGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, dialR);
    dialGrad.addColorStop(0, '#ffffff');
    dialGrad.addColorStop(0.68, '#f8faf8');
    dialGrad.addColorStop(0.9, '#edf4ef');
    dialGrad.addColorStop(1, '#d3e5db');
    ctx.beginPath();
    ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
    ctx.fillStyle = dialGrad;
    ctx.fill();

    // Outer emerald & gold concentric bezel rings
    ctx.beginPath();
    ctx.arc(cx, cy, dialR + 8, 0, Math.PI * 2);
    ctx.lineWidth = 22;
    ctx.strokeStyle = '#d4a93d';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, dialR - 10, 0, Math.PI * 2);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#0a4a34';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, dialR - 22, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d4a93d';
    ctx.stroke();

    // Delicate pale gold-champagne 12-petal Islamic rosette & radial mosaic geometry inside dial
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(186, 152, 72, 0.24)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
      ctx.lineTo(Math.cos(a) * 285, Math.sin(a) * 285);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(Math.cos(a) * 165, Math.sin(a) * 165, 86, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(10, 74, 52, 0.28)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // 60 precision minute ticks + 12 bold sculptural dark-emerald/charcoal & gold hour batons
    for (let i = 0; i < 60; i++) {
      const ang = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const isCardinal = i % 15 === 0;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      if (isHour) {
        const outerX = 392;
        const innerX = isCardinal ? 314 : 326;
        const halfH = isCardinal ? 16 : 11;
        // Gold backing plate
        ctx.fillStyle = '#c89b2b';
        ctx.fillRect(innerX - 3, -halfH - 3, outerX - innerX + 6, (halfH + 3) * 2);
        // Dark forest-charcoal sculpted baton
        ctx.fillStyle = '#0c241b';
        ctx.fillRect(innerX, -halfH, outerX - innerX, halfH * 2);
        // Inner gold highlight line
        ctx.fillStyle = '#f1d37a';
        ctx.fillRect(innerX + 8, -2.5, outerX - innerX - 16, 5);
      } else {
        ctx.fillStyle = '#14533d';
        ctx.fillRect(366, -3, 24, 6);
      }
      ctx.restore();
    }

    // Saudi Royal Coat of Arms emblem (Palm tree & crossed swords) below 12 o'clock
    ctx.save();
    ctx.translate(cx, cy - 178);
    ctx.strokeStyle = '#c29327';
    ctx.fillStyle = '#c29327';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    // Crossed curved swords
    ctx.beginPath();
    ctx.moveTo(-44, 34);
    ctx.quadraticCurveTo(0, 12, 42, -16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(44, 34);
    ctx.quadraticCurveTo(0, 12, -42, -16);
    ctx.stroke();
    // Palm trunk & fronds above swords
    ctx.fillRect(-4, -38, 8, 44);
    for (let f = -3; f <= 3; f++) {
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(f * 14, -56, f * 20, -40 + Math.abs(f) * 3);
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();

    // Central gold & emerald medallion hub
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.fillStyle = '#e7be52';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#0a3a29';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#f6dc84';
    ctx.fill();
    ctx.restore();
  });

  return finalizeTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Illuminated Arabic calligraphic frieze plaque for Makkah Royal Clock Tower
 * (e.g. "الله أكبر" crown above the dial, or Tasbih band below the dial).
 */
export function createClockCrestTexture(
  arabicText: string,
  arched = true,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const outH = arched ? 192 : 128;
  const canvas = getOrCreateCanvas(`clockCrest:${arabicText}:${arched ? 1 : 0}`, 512, outH, (ctx) => {
    ctx.save();
    ctx.scale(0.5, 0.5);
    const w = 1024;
    const h = arched ? 384 : 256;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#07241a');
    grad.addColorStop(0.5, '#0d3e2d');
    grad.addColorStop(1, '#07241a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle glowing radial center behind the calligraphy
    const glow = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, w * 0.45);
    glow.addColorStop(0, 'rgba(52, 211, 153, 0.28)');
    glow.addColorStop(1, 'rgba(7, 36, 26, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Gold filigree borders
    ctx.strokeStyle = '#e0b74d';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = '#f8e08e';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    if (arched) {
      ctx.beginPath();
      ctx.moveTo(84, h - 28);
      ctx.quadraticCurveTo(84, 46, w / 2, 34);
      ctx.quadraticCurveTo(w - 84, 46, w - 84, h - 28);
      ctx.strokeStyle = '#f3d478';
      ctx.lineWidth = 8;
      ctx.stroke();
    }

    // Crisp illuminated golden-cream Arabic calligraphy (layered soft halo avoids expensive shadowBlur)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = arched
      ? 'bold 144px "Amiri", "Cairo", serif'
      : 'bold 64px "Amiri", "Cairo", serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.25)';
    ctx.strokeText(arabicText, w / 2, h / 2 + (arched ? 10 : 4));
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(arabicText, w / 2, h / 2 + (arched ? 10 : 4));
    ctx.restore();
  });

  return finalizeTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Dark emerald-obsidian Mashrabiya diamond lattice cladding texture
 * for the upper shaft of the Makkah Royal Clock Tower directly below the dials.
 */
export function createClockMashrabiyaTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas('clockMashrabiya', 256, 256, (ctx) => {
    ctx.save();
    ctx.scale(0.5, 0.5);
    ctx.fillStyle = '#122420';
    ctx.fillRect(0, 0, 512, 512);

    // Diagonal golden diamond lattice
    ctx.strokeStyle = '#cfa23a';
    ctx.lineWidth = 5;
    const step = 64;
    for (let i = -512; i < 1024; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 512, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, 512);
      ctx.lineTo(i + 512, 0);
      ctx.stroke();
    }

    // Emerald backlit diamond centers
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
    for (let y = 32; y < 512; y += step) {
      for (let x = 32; x < 512; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Gold horizontal spandrel bands
    ctx.fillStyle = '#d9b04a';
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 252, 512, 8);
    ctx.restore();
  });

  return finalizeTexture(canvas, 2, 2, maxAnisotropy);
}

/**
 * Modern Makkah high-rise tower facade texture (limestone/granite piers,
 * reflective curtain glass bays, Islamic arched header bays, and gold cornices).
 */
export function createTowerFacadeTexture(
  stoneHex = '#ece2cf',
  glassHex = '#2a4d66',
  corniceHex = '#caa042',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = getOrCreateCanvas(`tower:${stoneHex}:${glassHex}:${corniceHex}`, 128, 256, (ctx) => {
    ctx.save();
    ctx.scale(0.5, 0.5);
    ctx.fillStyle = stoneHex;
    ctx.fillRect(0, 0, 256, 512);

    // Subtle vertical limestone pier shading
    for (let col = 0; col < 256; col += 32) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.04)';
      ctx.fillRect(col, 0, 6, 512);
    }

    // Vertical glass window bays separated by warm stone mullions
    for (let row = 10; row < 504; row += 22) {
      const isArchBand = row % 88 === 10;
      for (let col = 8; col < 248; col += 32) {
        ctx.fillStyle = glassHex;
        if (isArchBand) {
          ctx.beginPath();
          ctx.moveTo(col, row + 16);
          ctx.lineTo(col, row + 5);
          ctx.quadraticCurveTo(col + 12, row - 2, col + 24, row + 5);
          ctx.lineTo(col + 24, row + 16);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(col, row, 24, 15);
        }
        // Subtle sunlit sky/warm room reflections
        if ((row + col * 3) % 7 === 0) {
          ctx.fillStyle = 'rgba(253, 230, 138, 0.28)';
          ctx.fillRect(col + 2, row + 3, 20, 10);
        } else if ((row + col) % 5 === 0) {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
          ctx.fillRect(col + 2, row + 2, 10, 11);
        }
        ctx.strokeStyle = 'rgba(220, 194, 136, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(col, row, 24, 15);
      }
    }

    // Horizontal cornice stripes
    ctx.fillStyle = corniceHex;
    ctx.fillRect(0, 0, 256, 7);
    ctx.fillRect(0, 252, 256, 6);
    ctx.restore();
  });

  return finalizeTexture(canvas, 2, 4, maxAnisotropy);
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates PBR woven cotton Ihram cloth maps:
 * - colorMap (sRGB): natural unbleached/pure cotton weave + gentle fold depth shading
 * - bumpMap (linear): crisp warp/weft terry-cotton weave + diagonal & vertical drapery wrinkles
 * - roughnessMap (linear): realistic matte cotton micro-variation
 */
export function createIhramClothTextures(maxAnisotropy = 4): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const S = 256;

  // 1) Color map (albedo: neutral natural unbleached-to-pure cotton weave + fold AO)
  const cCanvas = getOrCreateCanvas('ihramColorV2', S, S, (cCtx) => {
    cCtx.fillStyle = '#fdfcf9';
    cCtx.fillRect(0, 0, S, S);

    // Fine double-ply cotton warp/weft yarn grid
    const tile = document.createElement('canvas');
    tile.width = 16;
    tile.height = 16;
    const tCtx = tile.getContext('2d')!;
    tCtx.fillStyle = 'rgba(222, 217, 206, 0.24)';
    tCtx.fillRect(0, 0, 16, 2);
    tCtx.fillRect(0, 8, 16, 2);
    tCtx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    tCtx.fillRect(0, 4, 16, 2);
    tCtx.fillRect(0, 12, 16, 2);
    tCtx.fillStyle = 'rgba(215, 210, 198, 0.20)';
    tCtx.fillRect(0, 0, 2, 16);
    tCtx.fillRect(8, 0, 2, 16);
    tCtx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    tCtx.fillRect(4, 0, 2, 16);
    tCtx.fillRect(12, 0, 2, 16);
    const pat = cCtx.createPattern(tile, 'repeat');
    if (pat) {
      cCtx.fillStyle = pat;
      cCtx.fillRect(0, 0, S, S);
    }

    // Layered vertical & diagonal draped fold shading
    for (let i = 0; i < 8; i++) {
      const x = (i / 8) * S;
      const g = cCtx.createLinearGradient(x, 0, x + 34, 28);
      g.addColorStop(0, 'rgba(206, 201, 192, 0.0)');
      g.addColorStop(0.42, 'rgba(196, 190, 180, 0.20)');
      g.addColorStop(0.72, 'rgba(255, 255, 255, 0.15)');
      g.addColorStop(1, 'rgba(206, 201, 192, 0.0)');
      cCtx.fillStyle = g;
      cCtx.fillRect(0, 0, S, S);
    }

    // Gentle top-to-bottom fabric weight vignette
    const vGrad = cCtx.createLinearGradient(0, 0, 0, S);
    vGrad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    vGrad.addColorStop(0.65, 'rgba(255, 255, 255, 0)');
    vGrad.addColorStop(1, 'rgba(205, 200, 190, 0.14)');
    cCtx.fillStyle = vGrad;
    cCtx.fillRect(0, 0, S, S);
  });

  // 2) Bump / Wrinkle height map (linear)
  const bCanvas = getOrCreateCanvas('ihramBumpV2', S, S, (bCtx) => {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, S, S);

    // Towel/cotton terry micro-loops via 12x12 pattern
    const tile = document.createElement('canvas');
    tile.width = 12;
    tile.height = 12;
    const tCtx = tile.getContext('2d')!;
    tCtx.fillStyle = '#808080';
    tCtx.fillRect(0, 0, 12, 12);
    tCtx.fillStyle = 'rgb(104,104,104)';
    tCtx.fillRect(0, 0, 4, 4);
    tCtx.fillRect(6, 6, 4, 4);
    tCtx.fillStyle = 'rgb(154,154,154)';
    tCtx.fillRect(6, 0, 4, 4);
    tCtx.fillRect(0, 6, 4, 4);
    tCtx.fillStyle = 'rgb(138,138,138)';
    tCtx.fillRect(3, 3, 2, 2);
    tCtx.fillRect(9, 9, 2, 2);
    const pat = bCtx.createPattern(tile, 'repeat');
    if (pat) {
      bCtx.fillStyle = pat;
      bCtx.fillRect(0, 0, S, S);
    }

    // Crisp organic drapery creases
    for (let i = 0; i < 9; i++) {
      const cx = (i / 9) * S;
      const fg = bCtx.createLinearGradient(cx, 0, cx + 38, 60);
      fg.addColorStop(0, 'rgba(128,128,128,0)');
      fg.addColorStop(0.34, 'rgba(218,218,218,0.44)');
      fg.addColorStop(0.66, 'rgba(56,56,56,0.44)');
      fg.addColorStop(1, 'rgba(128,128,128,0)');
      bCtx.fillStyle = fg;
      bCtx.fillRect(0, 0, S, S);
    }
  });

  // 3) Roughness map (linear, tactile combed cotton ~0.78..0.93)
  const rCanvas = getOrCreateCanvas('ihramRoughnessV2', S, S, (rCtx) => {
    rCtx.fillStyle = 'rgb(214,214,214)';
    rCtx.fillRect(0, 0, S, S);
    const tile = document.createElement('canvas');
    tile.width = 16;
    tile.height = 16;
    const tCtx = tile.getContext('2d')!;
    tCtx.fillStyle = 'rgb(214,214,214)';
    tCtx.fillRect(0, 0, 16, 16);
    tCtx.fillStyle = 'rgb(232,232,232)';
    tCtx.fillRect(0, 0, 16, 4);
    tCtx.fillStyle = 'rgb(198,198,198)';
    tCtx.fillRect(0, 8, 16, 4);
    tCtx.fillStyle = 'rgb(224,224,224)';
    tCtx.fillRect(4, 0, 3, 16);
    const pat = rCtx.createPattern(tile, 'repeat');
    if (pat) {
      rCtx.fillStyle = pat;
      rCtx.fillRect(0, 0, S, S);
    }
  });

  return {
    colorMap: finalizeTexture(cCanvas, 2, 2, maxAnisotropy),
    bumpMap: finalizeDataTexture(bCanvas, 2, 2, maxAnisotropy),
    roughnessMap: finalizeDataTexture(rCanvas, 2, 2, maxAnisotropy),
  };
}

/**
 * Generates flowing modest Abaya / Thobe crepe fabric maps (neutral colorMap fold AO + twill weave bump + roughness)
 * so dyed/dark/white garments exhibit crisp vertical drapery folds and natural weight.
 */
export function createAbayaClothTextures(maxAnisotropy = 4): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const S = 256;

  const cCanvas = getOrCreateCanvas('abayaColorV2', S, S, (cCtx) => {
    cCtx.fillStyle = '#fafafa';
    cCtx.fillRect(0, 0, S, S);

    // Subtle woven crepe cross-grain (pure neutral greyscale so material color tints accurately)
    const tile = document.createElement('canvas');
    tile.width = 12;
    tile.height = 12;
    const tCtx = tile.getContext('2d')!;
    tCtx.fillStyle = 'rgba(232,232,234,0.22)';
    tCtx.fillRect(0, 0, 12, 2);
    tCtx.fillRect(0, 6, 2, 6);
    tCtx.fillStyle = 'rgba(255,255,255,0.18)';
    tCtx.fillRect(0, 3, 12, 2);
    const pat = cCtx.createPattern(tile, 'repeat');
    if (pat) {
      cCtx.fillStyle = pat;
      cCtx.fillRect(0, 0, S, S);
    }

    // Soft longitudinal drapery fold shading
    for (let i = 0; i < 12; i++) {
      const px = (i / 12) * S;
      const w = S / 12;
      const pg = cCtx.createLinearGradient(px, 0, px + w, 0);
      pg.addColorStop(0, 'rgba(182,184,190,0.22)');
      pg.addColorStop(0.5, 'rgba(255,255,255,0.14)');
      pg.addColorStop(1, 'rgba(182,184,190,0.22)');
      cCtx.fillStyle = pg;
      cCtx.fillRect(px, 0, w, S);
    }
  });

  const bCanvas = getOrCreateCanvas('abayaBumpV2', S, S, (bCtx) => {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, S, S);

    // Fine crepe twill weave via 8x8 pattern
    const tile = document.createElement('canvas');
    tile.width = 8;
    tile.height = 8;
    const tCtx = tile.getContext('2d')!;
    tCtx.fillStyle = 'rgba(148,148,148,0.46)';
    tCtx.fillRect(0, 0, 8, 2);
    tCtx.fillRect(0, 4, 4, 2);
    tCtx.fillStyle = 'rgba(110,110,110,0.46)';
    tCtx.fillRect(0, 2, 8, 2);
    tCtx.fillRect(4, 6, 4, 2);
    tCtx.fillStyle = 'rgba(142,142,142,0.34)';
    tCtx.fillRect(0, 0, 2, 8);
    tCtx.fillStyle = 'rgba(114,114,114,0.34)';
    tCtx.fillRect(4, 0, 2, 8);
    const pat = bCtx.createPattern(tile, 'repeat');
    if (pat) {
      bCtx.fillStyle = pat;
      bCtx.fillRect(0, 0, S, S);
    }

    // Smooth vertical flowing drapery pleats
    for (let i = 0; i < 12; i++) {
      const px = (i / 12) * S;
      const w = S / 12;
      const pg = bCtx.createLinearGradient(px, 0, px + w, 0);
      pg.addColorStop(0, 'rgba(64,64,64,0.42)');
      pg.addColorStop(0.5, 'rgba(210,210,210,0.42)');
      pg.addColorStop(1, 'rgba(64,64,64,0.42)');
      bCtx.fillStyle = pg;
      bCtx.fillRect(px, 0, w, S);
    }
  });

  const rCanvas = getOrCreateCanvas('abayaRoughnessV2', S, S, (rCtx) => {
    rCtx.fillStyle = 'rgb(202,202,202)';
    rCtx.fillRect(0, 0, S, S);
    for (let i = 0; i < 12; i++) {
      const px = (i / 12) * S;
      const w = S / 12;
      const rg = rCtx.createLinearGradient(px, 0, px + w, 0);
      rg.addColorStop(0, 'rgb(218,218,218)');
      rg.addColorStop(0.5, 'rgb(184,184,184)');
      rg.addColorStop(1, 'rgb(218,218,218)');
      rCtx.fillStyle = rg;
      rCtx.fillRect(px, 0, w, S);
    }
  });

  return {
    colorMap: finalizeTexture(cCanvas, 2, 2, maxAnisotropy),
    bumpMap: finalizeDataTexture(bCanvas, 2, 2, maxAnisotropy),
    roughnessMap: finalizeDataTexture(rCanvas, 2, 2, maxAnisotropy),
  };
}

/**
 * Generates soft skin tonal gradient (subtle warm subsurface flush) & fine organic micro-pore roughness map (~0.58..0.66).
 */
export function createSkinPbrTextures(maxAnisotropy = 4): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const S = 128;

  const cCanvas = getOrCreateCanvas('skinColorV2', S, S, (cCtx) => {
    const grad = cCtx.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, '#fff9f5');
    grad.addColorStop(0.45, '#ffffff');
    grad.addColorStop(1, '#f7ece5');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, S, S);

    // Subtle warm subsurface flush
    const cheek = cCtx.createRadialGradient(S * 0.5, S * 0.45, 4, S * 0.5, S * 0.45, S * 0.46);
    cheek.addColorStop(0, 'rgba(255, 212, 194, 0.24)');
    cheek.addColorStop(0.65, 'rgba(255, 232, 220, 0.10)');
    cheek.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cCtx.fillStyle = cheek;
    cCtx.fillRect(0, 0, S, S);
  });

  const rCanvas = getOrCreateCanvas('skinRoughnessV2', S, S, (rCtx) => {
    const tile = document.createElement('canvas');
    tile.width = 16;
    tile.height = 16;
    const tCtx = tile.getContext('2d')!;
    for (let y = 0; y < 16; y += 2) {
      for (let x = 0; x < 16; x += 2) {
        const v = 156 + (((x * 17 + y * 11) % 21) - 10);
        tCtx.fillStyle = `rgb(${v},${v},${v})`;
        tCtx.fillRect(x, y, 2, 2);
      }
    }
    const pat = rCtx.createPattern(tile, 'repeat');
    if (pat) {
      rCtx.fillStyle = pat;
      rCtx.fillRect(0, 0, S, S);
    } else {
      rCtx.fillStyle = 'rgb(158,158,158)';
      rCtx.fillRect(0, 0, S, S);
    }
  });

  return {
    colorMap: finalizeTexture(cCanvas, 1, 1, maxAnisotropy),
    roughnessMap: finalizeDataTexture(rCanvas, 3, 3, maxAnisotropy),
  };
}

/**
 * Generates directional hair strand & beard texture bump map.
 */
export function createHairStrandTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const S = 128;
  const canvas = getOrCreateCanvas('hairStrandV2', S, S, (ctx) => {
    ctx.fillStyle = '#7e7e7e';
    ctx.fillRect(0, 0, S, S);

    for (let x = 0; x < S; x += 2) {
      const shade = 84 + ((x * 37) % 92);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, 0, 1, S);
      const highlight = 104 + ((x * 53) % 72);
      ctx.fillStyle = `rgba(${highlight},${highlight},${highlight},0.55)`;
      ctx.fillRect((x + 1) % S, 0, 1, S);
    }
  });
  return finalizeDataTexture(canvas, 3, 2, maxAnisotropy);
}

/**
 * Generates ultra-soft multi-stop radial contact shadow disc placed at floor level
 * beneath every character's feet so nobody appears to float.
 */
export function createContactShadowTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const S = 128;
  const canvas = getOrCreateCanvas('contactShadowV2', S, S, (ctx) => {
    ctx.clearRect(0, 0, S, S);

    const grad = ctx.createRadialGradient(S / 2, S / 2, S * 0.04, S / 2, S / 2, S * 0.48);
    grad.addColorStop(0, 'rgba(10, 12, 18, 0.58)');
    grad.addColorStop(0.28, 'rgba(10, 12, 18, 0.42)');
    grad.addColorStop(0.55, 'rgba(10, 12, 18, 0.20)');
    grad.addColorStop(0.80, 'rgba(10, 12, 18, 0.06)');
    grad.addColorStop(1, 'rgba(10, 12, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Exterior Pilgrims' Barber Shop (محل حلاقة المعتمرين / الحجاج) illuminated signboard texture.
 */
export function createBarberShopSignTexture(
  maxAnisotropy = 4,
  variant: 'umrah' | 'hajj' = 'umrah'
): THREE.CanvasTexture {
  const isHajj = variant === 'hajj';
  const cacheKey = isHajj ? 'barberShopSignHajj' : 'barberShopSign';
  const canvas = getOrCreateCanvas(cacheKey, 768, 192, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 768, 192);
    grad.addColorStop(0, '#072e22');
    grad.addColorStop(0.5, '#0b4433');
    grad.addColorStop(1, '#072e22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 192);

    ctx.strokeStyle = '#f5d061';
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, 754, 178);
    ctx.strokeStyle = '#d4a338';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(16, 16, 736, 160);

    // Minimalist golden scissors motif on left & right sides
    [76, 692].forEach((cx) => {
      ctx.save();
      ctx.translate(cx, 96);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-12, 16, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12, 16, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-7, 8);
      ctx.lineTo(14, -22);
      ctx.moveTo(7, 8);
      ctx.lineTo(-14, -22);
      ctx.stroke();
      ctx.restore();
    });

    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px Cairo, Amiri, serif';
    ctx.fillText(
      isHajj ? 'حلاقة الحجاج · الحلق والتقصير' : 'حلاقة المعتمرين · الحلق والتقصير',
      384,
      74
    );

    ctx.fillStyle = '#e2f8ef';
    ctx.font = 'bold 22px Cairo, sans-serif';
    ctx.fillText(
      isHajj
        ? 'HAJJ BARBER SHOP · SHAVING & TRIMMING'
        : 'PILGRIMS BARBER SHOP · SHAVING & TRIMMING',
      384,
      134
    );
  });

  return finalizeTexture(canvas, 1, 1, maxAnisotropy);
}

/**
 * Pre-generates and caches static 2D canvases during browser idle time before
 * the user opens either 3D viewer, eliminating initial main-thread canvas drawing stall.
 */
export function prewarmHaramTextureCanvases(): void {
  if (typeof document === 'undefined' || canvasCache.size >= 20) return;
  try {
    createKiswahTexture(false, 1);
    createKiswahTexture(true, 1);
    createKaabaRoofTexture(1);
    createMatafMarbleTexture(1);
    createPlazaMarbleTexture(1);
    createPrayerCarpetTexture(1);
    createFacadeStoneTexture(1);
    createMashrabiyaTexture(1);
    createMasaFloorTexture(1);
    createGraniteRockTexture(1);
    createZamzamSignTexture(1);
    createBarberShopSignTexture(1);
    createClockFaceTexture(1);
    createClockCrestTexture('اللَّهُ أَكْبَرُ', true, 1);
    createClockCrestTexture('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ · سُبْحَانَ اللَّهِ الْعَظِيمِ', false, 1);
    createClockMashrabiyaTexture(1);
    createTowerFacadeTexture('#e6d7be', '#40362b', '#cfa23a', 1);
    createTowerFacadeTexture('#ede3d0', '#28546a', '#cfa23a', 1);
    createTowerFacadeTexture('#eee1c8', '#4d3d2f', '#c99b34', 1);
    createTowerFacadeTexture('#e4ccb0', '#2b5b5c', '#9c7b4c', 1);
    createTowerFacadeTexture('#f0e9db', '#346282', '#d4af53', 1);
    createTowerFacadeTexture('#e4dccb', '#253e55', '#bfa062', 1);
    createTowerFacadeTexture('#e8dac1', '#473c30', '#c99f48', 1);
    createTowerFacadeTexture('#f2e6cf', '#6e5235', '#d4af53', 1);
    createTowerFacadeTexture('#ebe1cf', '#2f5060', '#cca349', 1);
    createIhramClothTextures(1);
    createAbayaClothTextures(1);
    createSkinPbrTextures(1);
    createHairStrandTexture(1);
    createContactShadowTexture(1);
  } catch {
    // Best-effort idle warmup
  }
}


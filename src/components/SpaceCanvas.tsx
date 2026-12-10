import React, { useEffect, useRef } from 'react';
import { TimelineState, lerp } from '../utils/spaceWeatherTimeline';

interface SpaceCanvasProps {
  timeline: TimelineState;
  reducedMotion: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  tint: string;
  twinkleSpeed: number;
  twinklePhase: number;
  hasDiffraction: boolean;
}

interface PlasmaMote {
  t: number;
  speed: number;
  lane: number;
  spread: number;
  scale: number;
  stretch: number;
  hue: 'white' | 'gold' | 'orange' | 'crimson' | 'cyan';
  phase: number;
}

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampUnit(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise2D(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return value;
}

function buildGlowSprite(r: number, g: number, b: number, size = 96): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
  grad.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, 0.52)`);
  grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.12)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/**
 * Soft anisotropic plasma mote sprite (hot white-tinted core blending into a feathered colored tail)
 * for organic MHD filament knots and solar-wind particles instead of flat circles.
 */
function buildPlasmaStreakSprite(r: number, g: number, b: number): HTMLCanvasElement {
  const w = 64;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.scale(2, 1);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 14);
  grad.addColorStop(0, `rgba(255, 250, 240, 0.95)`);
  grad.addColorStop(0.24, `rgba(${r}, ${g}, ${b}, 0.72)`);
  grad.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, 0.18)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return canvas;
}

/**
 * Deep cosmic abyssal space backdrop: dark obsidian vacuum (#010205 -> #03060f) with subtle
 * diagonal Milky Way / zodiacal dust lane and faint multi-octave warm/cool nebula filaments.
 */
function buildNebulaBackdrop(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(w, h);
  const data = img.data;

  for (let py = 0; py < h; py++) {
    const y = py / h;
    for (let px = 0; px < w; px++) {
      const x = px / w;
      const idx = (py * w + px) * 4;

      const warpX = fbm2D(x * 3.1 + 2.4, y * 3.1 + 0.9, 3) * 0.48;
      const warpY = fbm2D(x * 3.1 + 9.6, y * 3.1 + 4.8, 3) * 0.48;
      const dustMain = fbm2D(x * 4.4 + warpX, y * 4.4 + warpY, 4);
      const dustFine = fbm2D(x * 9.5 - warpY * 1.2, y * 8.2 + warpX * 1.1, 3);
      const laneWisp = Math.pow(clampUnit((dustMain * 0.64 + dustFine * 0.36 - 0.36) * 1.75), 1.55);

      // Subtle diagonal Milky Way cosmic dust band from lower-left to upper-right
      const diagDist = Math.abs((y - 0.68) + (x - 0.15) * 0.56);
      const milkyBand = Math.exp(-Math.pow(diagDist / 0.3, 2));
      const darkRift = clampUnit(1 - Math.pow(clampUnit((dustFine - 0.48) * 2.2), 1.4) * 0.58);

      // Deep vacuum obsidian base with crisp Milky Way dust richness
      let r = 1.5 + milkyBand * laneWisp * darkRift * 15;
      let g = 2.5 + milkyBand * laneWisp * darkRift * 22;
      let b = 6.5 + milkyBand * laneWisp * darkRift * 42;

      // Subtle warm zodiacal / solar scatter left side (restrained, organic)
      const solarProx = Math.exp(-Math.pow((x - 0.08) / 0.28, 2) - Math.pow((y - 0.36) / 0.44, 2));
      r += solarProx * laneWisp * 42;
      g += solarProx * laneWisp * 12;
      b += solarProx * laneWisp * 6;

      // Deep cosmic indigo-violet dust pocket across heliospheric bridge
      const violetProx = Math.exp(-Math.pow((x - 0.43) / 0.3, 2) - Math.pow((y - 0.3) / 0.36, 2));
      r += violetProx * laneWisp * 24;
      g += violetProx * laneWisp * 11;
      b += violetProx * laneWisp * 44;

      // Quiet abyssal cobalt haze near Earth
      const earthProx = Math.exp(-Math.pow((x - 0.75) / 0.32, 2) - Math.pow((y - 0.35) / 0.4, 2));
      r += earthProx * laneWisp * 5;
      g += earthProx * laneWisp * 20;
      b += earthProx * laneWisp * 42;

      data[idx] = Math.min(255, Math.round(r));
      data[idx + 1] = Math.min(255, Math.round(g));
      data[idx + 2] = Math.min(255, Math.round(b));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Procedural radial coronal streamer & plume map (SDO/eclipse-style helmet streamers + polar plumes)
 * so the Sun's corona feels volumetric and magnetically structured rather than a flat orange gradient.
 */
function buildCoronaTexture(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size / 2;

  for (let py = 0; py < size; py++) {
    const dy = (py - half) / half;
    for (let px = 0; px < size; px++) {
      const dx = (px - half) / half;
      const r = Math.hypot(dx, dy);
      const idx = (py * size + px) * 4;

      if (r > 1 || r < 0.34) {
        data[idx + 3] = 0;
        continue;
      }

      const angle = Math.atan2(dy, dx);
      // Sample smooth circular angle coordinates to avoid seam at -PI/PI
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const edgeFade = clampUnit((0.98 - r) / 0.14);
      const radialFalloff = Math.pow(clampUnit(1 - (r - 0.35) / 0.63), 3.1) * edgeFade;

      const streamerField = fbm2D(ca * 4.2 + r * 1.15 + 4.1, sa * 4.2 + r * 1.15 + 7.2, 4);
      const finePlumes = fbm2D(ca * 11.5 - r * 1.9 + 1.7, sa * 11.5 - r * 1.9 + 3.4, 3);

      // Equatorial helmet streamer bias (stronger near active solar equator & right limb)
      const equatorialBias = 0.66 + 0.4 * Math.exp(-Math.pow(sa / 0.56, 2));
      const rightLimbBoost = 0.7 + 0.48 * clampUnit(ca * 0.5 + 0.5);

      const density =
        radialFalloff *
        equatorialBias *
        rightLimbBoost *
        (0.28 + Math.pow(streamerField, 1.35) * 0.78 + finePlumes * 0.42);

      const temp = clampUnit(radialFalloff * 0.78 + streamerField * 0.32);
      const cr = Math.min(255, Math.round(lerp(185, 255, temp)));
      const cg = Math.min(255, Math.round(lerp(36, 178, Math.pow(temp, 1.35))));
      const cb = Math.min(255, Math.round(lerp(8, 72, Math.pow(temp, 2.2))));
      const alpha = Math.min(255, Math.round(clampUnit(density) * 195));

      data[idx] = cr;
      data[idx + 1] = cg;
      data[idx + 2] = cb;
      data[idx + 3] = alpha;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function buildSunTexture(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size / 2;
  const rMax = half * 0.96;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const dx = (px - half) / rMax;
      const dy = (py - half) / rMax;
      const distSq = dx * dx + dy * dy;
      const idx = (py * size + px) * 4;

      if (distSq > 1) {
        data[idx + 3] = 0;
        continue;
      }

      const dist = Math.sqrt(distSq);
      const z = Math.sqrt(Math.max(0, 1 - distSq));
      const sx = dx / (z + 0.42);
      const sy = dy / (z + 0.42);

      // Convective solar granulation, dark magnetic sunspot pores & AR 3825 faculae
      const warpX = fbm2D(sx * 3.8 + 1.2, sy * 3.8 + 4.1, 3) * 0.72;
      const warpY = fbm2D(sx * 3.8 + 7.4, sy * 3.8 + 2.3, 3) * 0.72;
      const gran = fbm2D(sx * 9.2 + warpX, sy * 9.2 + warpY, 5);
      const fine = fbm2D(sx * 26.5 - warpY, sy * 26.5 + warpX, 3);
      const spotField = fbm2D(sx * 3.4 - 1.5, sy * 3.4 + 1.9, 3);

      // Active region near right-center solar limb (dx ~ 0.78, dy ~ -0.04)
      const arDist = Math.hypot(dx - 0.78, dy + 0.04);
      const arGlow = Math.exp(-arDist * arDist * 22);

      const limb = Math.pow(z, 0.36);
      let heat = Math.pow(Math.min(1, gran * 0.62 + fine * 0.38), 1.32);
      heat = clampUnit((heat - 0.17) * 1.52);

      if (spotField < 0.32) {
        const dark = clampUnit((0.32 - spotField) / 0.14);
        heat *= 1 - dark * 0.74;
      }

      heat = clampUnit(heat * (0.56 + 0.52 * limb) + (1 - limb) * 0.14 + arGlow * 0.55);

      const r = 255;
      let g = Math.floor(18 + Math.pow(heat, 1.24) * 218);
      let b = Math.floor(Math.pow(Math.max(0, heat - 0.56) / 0.44, 1.3) * 204);

      if (dist > 0.87) {
        const rim = (dist - 0.87) / 0.13;
        g = Math.min(255, g + Math.floor(rim * 54));
        b = Math.min(255, b + Math.floor(rim * 96));
      }

      const edgeAlpha = dist > 0.965 ? Math.max(0, (1 - dist) / 0.035) : 1;

      data[idx] = r;
      data[idx + 1] = Math.min(255, g);
      data[idx + 2] = Math.min(255, b);
      data[idx + 3] = Math.floor(edgeAlpha * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

function buildEarthTexture(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const half = size / 2;
  const rMax = half * 0.94;

  const lx = -0.82;
  const ly = -0.18;
  const lz = 0.54;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const dx = (px - half) / rMax;
      const dy = (py - half) / rMax;
      const distSq = dx * dx + dy * dy;
      const idx = (py * size + px) * 4;

      if (distSq > 1) {
        data[idx + 3] = 0;
        continue;
      }

      const z = Math.sqrt(Math.max(0, 1 - distSq));
      const lon = Math.atan2(dx, z);
      const lat = Math.asin(Math.max(-1, Math.min(1, dy)));

      const u = lon * 1.95 + 1.05;
      const v = lat * 2.15 + 0.25;
      const baseContinent = fbm2D(u + 4.3, v + 2.8, 5);

      const naBlob = Math.exp(-Math.pow((lon + 0.04) / 0.56, 2) - Math.pow((lat + 0.28) / 0.36, 2));
      const saBlob = Math.exp(-Math.pow((lon - 0.26) / 0.28, 2) - Math.pow((lat - 0.36) / 0.4, 2));
      const elevation = baseContinent * 0.76 + naBlob * 0.36 + saBlob * 0.32;

      const cloudWarp = fbm2D(u * 1.65 + 11.2, v * 1.95 + 5.1, 3) * 0.95;
      const cloud = fbm2D(u * 3.1 + cloudWarp, v * 3.5 - cloudWarp * 0.6, 4);

      const polarFactor = Math.abs(lat) + (baseContinent - 0.5) * 0.26;
      const isPolarIce = polarFactor > 1.25;

      let r = 6;
      let g = 38;
      let b = 118;

      if (isPolarIce) {
        r = 212;
        g = 232;
        b = 250;
      } else if (elevation > 0.61) {
        const landAmt = Math.min(1, (elevation - 0.61) / 0.24);
        const arid = fbm2D(u * 3.8 + 7.2, v * 3.8 + 1.4, 3);
        const lr = lerp(28, 168, arid * 0.88);
        const lg = lerp(86, 132, arid * 0.58);
        const lb = lerp(38, 78, arid * 0.72);
        r = Math.round(lerp(36, lr, landAmt));
        g = Math.round(lerp(94, lg, landAmt));
        b = Math.round(lerp(52, lb, landAmt));
      } else {
        const shelf = Math.max(0, (elevation - 0.51) / 0.1);
        r = Math.round(lerp(5, 16, shelf));
        g = Math.round(lerp(30, 114, shelf));
        b = Math.round(lerp(102, 188, shelf));
      }

      if (cloud > 0.54) {
        const ca = Math.min(0.84, (cloud - 0.54) * 2.3);
        r = Math.round(lerp(r, 236, ca));
        g = Math.round(lerp(g, 245, ca));
        b = Math.round(lerp(b, 255, ca));
      }

      const ndotl = dx * lx + dy * ly + z * lz;
      const dayFactor = Math.max(0.08, Math.min(1.16, ndotl * 0.96 + 0.26));
      const specular = Math.pow(Math.max(0, ndotl), 16) * (elevation <= 0.61 ? 0.22 : 0.03);
      const fresnel = Math.pow(1 - z, 2.4);

      r = Math.min(255, Math.round(r * dayFactor + specular * 180 + fresnel * 42));
      g = Math.min(255, Math.round(g * dayFactor + specular * 215 + fresnel * 148));
      b = Math.min(255, Math.round(b * dayFactor + specular * 255 + fresnel * 255));

      if (ndotl < 0.34 && elevation > 0.59 && cloud < 0.66) {
        const twilightWeight = clampUnit((0.34 - ndotl) / 0.46);
        const urbanHub = fbm2D(lon * 5.8 + 2.1, lat * 5.8 + 8.4, 3);
        if (urbanHub > 0.48) {
          const fineSpark = hash2D(Math.floor(px * 0.9), Math.floor(py * 0.9));
          const roadNet = fbm2D(lon * 18.0, lat * 18.0, 2);
          if (fineSpark > 0.78 || roadNet > 0.63) {
            const boost = twilightWeight * (fineSpark > 0.9 ? 1.15 : 0.75);
            r = Math.min(255, Math.round(r + 245 * boost));
            g = Math.min(255, Math.round(g + 178 * boost));
            b = Math.min(255, Math.round(b + 62 * boost));
          }
        }
      }

      const dist = Math.sqrt(distSq);
      const edgeAlpha = dist > 0.96 ? Math.max(0, (1 - dist) / 0.04) : 1;

      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = Math.floor(edgeAlpha * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

export const SpaceCanvas: React.FC<SpaceCanvasProps> = ({ timeline, reducedMotion }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timelineRef = useRef<TimelineState>(timeline);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const drawFrameRef = useRef<((now: number) => void) | null>(null);

  timelineRef.current = timeline;
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sunTex = buildSunTexture(448);
    const coronaTex = buildCoronaTexture(384);
    const earthTex = buildEarthTexture(320);
    const nebulaMap = buildNebulaBackdrop(360, 202);

    const orangeGlow = buildGlowSprite(255, 118, 28, 96);
    const crimsonGlow = buildGlowSprite(205, 34, 14, 96);
    const goldGlow = buildGlowSprite(255, 228, 142, 96);
    const violetGlow = buildGlowSprite(156, 78, 245, 96);
    const cyanGlow = buildGlowSprite(72, 224, 255, 64);

    // Pre-baked elongated plasma knot sprites (organic MHD streak particles instead of round dots)
    const streakWhite = buildPlasmaStreakSprite(255, 246, 214);
    const streakGold = buildPlasmaStreakSprite(255, 206, 86);
    const streakOrange = buildPlasmaStreakSprite(255, 114, 26);
    const streakCrimson = buildPlasmaStreakSprite(216, 48, 18);
    const streakCyan = buildPlasmaStreakSprite(96, 228, 255);

    const rng = mulberry32(8423);
    // 1,050 astronomical stars with natural luminosity power-law + stellar blackbody tints
    const stars: Star[] = Array.from({ length: 1050 }, (_, idx) => {
      const mag = Math.pow(rng(), 2.05);
      const r = mag < 0.58 ? 0.38 + rng() * 0.28 : mag < 0.9 ? 0.62 + rng() * 0.34 : 0.92 + rng() * 0.44;
      const alpha = 0.24 + mag * 0.72;
      const tintPick = rng();
      const tint =
        tintPick < 0.38
          ? '#dcebff' // Blue-white O/B/A
          : tintPick < 0.74
          ? '#f5f8ff' // Crisp white F
          : tintPick < 0.91
          ? '#ffe4bd' // Solar yellow-warm G/K
          : '#ffbe8a'; // Warm M-dwarf orange
      return {
        x: rng(),
        y: rng(),
        r,
        alpha,
        tint,
        twinkleSpeed: 0.7 + rng() * 2.1,
        twinklePhase: rng() * Math.PI * 2,
        hasDiffraction: idx < 10,
      };
    });

    // Dynamic shimmering foreground star tier (sparse bright stars that scintillate softly)
    const brightStars = stars.slice(0, 82);
    const staticStars = stars.slice(82);

    // 135 organic turbulent MHD plasma motes along the coronal flare & magnetosphere bow shock
    const motes: PlasmaMote[] = Array.from({ length: 135 }, () => {
      const hueRoll = rng();
      const hue: PlasmaMote['hue'] =
        hueRoll < 0.16
          ? 'white'
          : hueRoll < 0.48
          ? 'gold'
          : hueRoll < 0.78
          ? 'orange'
          : hueRoll < 0.92
          ? 'crimson'
          : 'cyan';
      return {
        t: rng(),
        speed: 0.18 + rng() * 0.42,
        lane: (rng() - 0.5) * 2,
        spread: 0.4 + rng() * 0.9,
        scale: 3.5 + rng() * 8.5,
        stretch: 1.4 + rng() * 1.9,
        hue,
        phase: rng() * Math.PI * 2,
      };
    });

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const bgCache = document.createElement('canvas');
    const rebuildBgCache = () => {
      bgCache.width = Math.max(1, Math.floor(width * dpr));
      bgCache.height = Math.max(1, Math.floor(height * dpr));
      const bctx = bgCache.getContext('2d');
      if (!bctx) return;

      bctx.save();
      bctx.scale(dpr, dpr);
      bctx.imageSmoothingEnabled = true;
      bctx.drawImage(nebulaMap, 0, 0, width, height);

      // Subtle deep-space vignette framing
      const vig = bctx.createRadialGradient(
        width * 0.45,
        height * 0.42,
        Math.min(width, height) * 0.25,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      vig.addColorStop(0, 'rgba(1, 2, 6, 0)');
      vig.addColorStop(1, 'rgba(1, 2, 5, 0.42)');
      bctx.fillStyle = vig;
      bctx.fillRect(0, 0, width, height);

      // Pinpoint background starfield (static tier)
      for (const s of staticStars) {
        const sx = s.x * width;
        const sy = s.y * height;
        bctx.globalAlpha = s.alpha;
        bctx.fillStyle = s.tint;
        bctx.beginPath();
        bctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        bctx.fill();
      }
      bctx.restore();
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      rebuildBgCache();
      if (reducedMotionRef.current && drawFrameRef.current) {
        drawFrameRef.current(performance.now());
      }
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastDrawTime = -Infinity;
    const startTime = performance.now();

    const draw = (now: number) => {
      const state = timelineRef.current;
      const isReduced = reducedMotionRef.current;
      const elapsed = isReduced ? 0 : (now - startTime) * 0.001;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bgCache, 0, 0);
      ctx.scale(dpr, dpr);

      // Subtle shimmering foreground astronomical stars
      for (const s of brightStars) {
        const sx = s.x * width;
        const sy = s.y * height;
        const twinkle = isReduced ? 1 : 0.78 + 0.22 * Math.sin(elapsed * s.twinkleSpeed + s.twinklePhase);
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.hasDiffraction) {
          ctx.strokeStyle = s.tint;
          ctx.lineWidth = 0.5;
          ctx.globalAlpha = s.alpha * twinkle * 0.42;
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy);
          ctx.lineTo(sx + 5, sy);
          ctx.moveTo(sx, sy - 5);
          ctx.lineTo(sx, sy + 5);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      const isCompact = width < 768;
      const sunR = isCompact
        ? Math.min(width * 0.34, height * 0.17)
        : Math.min(width * 0.255, height * 0.43);
      const sunX = isCompact ? -sunR * 0.48 : -sunR * 0.46;
      const sunY = isCompact ? height * 0.19 : height * 0.345;

      const earthR = isCompact
        ? Math.max(30, width * 0.092)
        : Math.max(52, Math.min(width * 0.066, height * 0.112));
      const earthX = isCompact
        ? width * 0.77
        : lerp(width * 0.73, width * 0.535, state.dashboardOpacity);
      const earthY = isCompact
        ? height * 0.195
        : lerp(height * 0.34, height * 0.355, state.dashboardOpacity);

      const sunLimbX = sunX + sunR * 0.94;
      const flareOriginY = sunY - sunR * 0.02;

      // Solar field coupling drivers
      const solarDrive = clampUnit(state.solarIntensity * 0.45 + state.flareIntensity * 0.55);
      const stress = state.magnetosphereStress;
      // Magnetopause nose visibly compresses sunward -> inward as Sun's solar field & plasma surge
      const magnetopauseOffset = earthR * lerp(4.25, 2.38, clampUnit(stress * 0.85 + state.flareReach * 0.25));
      const bowXBase = earthX - magnetopauseOffset;

      // 0. Sun's Interplanetary Magnetic Field (IMF) & Smooth Parker Spiral Flux Lines interacting with Earth
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const imfAngles = [-0.52, -0.31, -0.13, 0.13, 0.31, 0.52];
      for (let i = 0; i < imfAngles.length; i++) {
        const baseSlope = imfAngles[i];
        const imfStrength = 0.08 + solarDrive * 0.16 + state.flareReach * 0.1;
        ctx.strokeStyle =
          Math.abs(baseSlope) < 0.2
            ? `rgba(255, 168, 92, ${imfStrength})`
            : `rgba(116, 178, 255, ${imfStrength * 0.75})`;
        ctx.lineWidth = Math.abs(baseSlope) < 0.2 ? 0.95 : 0.65;

        const steps = 48;
        const pts: { x: number; y: number }[] = [];
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const x = lerp(sunLimbX - sunR * 0.04, earthX + earthR * 4.5, t);
          const parkerBend = baseSlope * (x - sunLimbX) * (0.48 + t * 0.24);
          const alfvenWave = isReduced
            ? 0
            : Math.sin(t * 10 - elapsed * (1.8 + solarDrive * 2.4) + i * 1.1) *
              (2.5 + solarDrive * 9.5) *
              Math.sin(t * Math.PI);

          const dxEarth = x - bowXBase;
          const drapeWindow = 1 / (1 + Math.exp(-(dxEarth + earthR * 0.45) / (earthR * 0.48)));
          const flankWindow =
            drapeWindow * Math.exp(-Math.pow((x - (bowXBase + earthR * 1.5)) / (earthR * 2.8), 2));
          const sign = baseSlope >= 0 ? 1 : -1;
          const drapeDeflection =
            Math.abs(baseSlope) < 0.45
              ? sign * flankWindow * earthR * (0.64 + stress * 0.78) * (1 - Math.abs(baseSlope))
              : 0;

          pts.push({ x, y: flareOriginY + parkerBend + alfvenWave + drapeDeflection });
        }

        // Smooth C1 quadratic midpoint spline so IMF flux lines are fluid without angular vertices
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let s = 1; s < pts.length - 1; s++) {
          const midX = (pts[s].x + pts[s + 1].x) * 0.5;
          const midY = (pts[s].y + pts[s + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[s].x, pts[s].y, midX, midY);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }

      // Subtle standing Magnetopause Bow Shock arc when solar wind hits Earth
      if (state.flareReach > 0.35 || stress > 0.2) {
        const bowMix = clampUnit(Math.max((state.flareReach - 0.35) / 0.65, stress));
        const bowNoseX = bowXBase - earthR * 0.22;
        const bowGrad = ctx.createLinearGradient(bowNoseX, earthY, earthX + earthR * 2.1, earthY);
        bowGrad.addColorStop(0, `rgba(148, 224, 255, ${0.34 * bowMix})`);
        bowGrad.addColorStop(0.35, `rgba(174, 108, 255, ${0.26 * bowMix})`);
        bowGrad.addColorStop(1, 'rgba(62, 148, 255, 0)');

        ctx.strokeStyle = bowGrad;
        ctx.lineWidth = 1.6 + bowMix * 1.4;
        ctx.beginPath();
        ctx.moveTo(earthX + earthR * 2.2, earthY - earthR * (3.2 - stress * 0.55));
        ctx.quadraticCurveTo(bowNoseX - earthR * 1.25, earthY, earthX + earthR * 2.2, earthY + earthR * (3.2 - stress * 0.55));
        ctx.stroke();
      }

      if (state.flareIntensity > 0.04) {
        const bridgeX = lerp(sunLimbX, bowXBase, 0.55);
        const bridgeY = lerp(flareOriginY, earthY, 0.48);
        const vgW = width * 0.36;
        const vgH = height * 0.28;
        ctx.globalAlpha = 0.14 + state.flareIntensity * 0.22;
        ctx.drawImage(violetGlow, bridgeX - vgW * 0.5, bridgeY - vgH * 0.5, vgW, vgH);
      }
      ctx.globalAlpha = 1;

      // 1. Earth's Magnetosphere Responding Dynamically to Solar Field & Wind Pressure
      const shellCount = 7;
      for (let i = 0; i < shellCount; i++) {
        const frac = (i + 1) / shellCount;
        // Dayside shells compress inward more strongly for outer shells under solar pressure
        const compress = stress * (0.16 + 0.34 * frac);
        const reachLeft =
          lerp(earthX - earthR * 1.32, bowXBase, Math.pow(frac, 0.85)) + compress * earthR * 0.45;
        // As dayside squeezes, polar lobes flatten slightly and quiver with Kelvin-Helmholtz MHD waves
        const arcHeight = earthR * (1.28 + frac * 2.15) * (1 - compress * 0.14);
        const wave = isReduced
          ? 0
          : Math.sin(elapsed * (2.4 + solarDrive * 2.2) - i * 0.72) * (0.9 + stress * 5.2) * frac;

        const poleTopX = earthX - earthR * (0.08 - stress * 0.06);
        const poleTopY = earthY - earthR * 0.88;
        const poleBotX = earthX - earthR * (0.08 - stress * 0.06);
        const poleBotY = earthY + earthR * 0.88;
        const cpX = reachLeft - (earthX - reachLeft) * (0.38 - compress * 0.12) + wave;

        const outerHit = Math.max(0, (frac - 0.25) / 0.75) * stress;
        const strokeGrad = ctx.createLinearGradient(reachLeft, earthY - arcHeight, earthX, earthY);
        if (outerHit > 0.08) {
          strokeGrad.addColorStop(0, `rgba(182, 92, 255, ${0.24 + outerHit * 0.48})`);
          strokeGrad.addColorStop(
            0.38,
            `rgba(${Math.round(lerp(88, 232, outerHit))}, ${Math.round(
              lerp(182, 118, outerHit)
            )}, ${Math.round(lerp(255, 248, outerHit))}, ${0.38 + outerHit * 0.46})`
          );
          strokeGrad.addColorStop(1, `rgba(62, 214, 255, ${0.34 + (1 - frac) * 0.32})`);
        } else {
          strokeGrad.addColorStop(0, `rgba(68, 148, 255, ${0.18 + (1 - frac) * 0.2})`);
          strokeGrad.addColorStop(0.5, `rgba(74, 186, 255, ${0.34 + (1 - frac) * 0.28})`);
          strokeGrad.addColorStop(1, `rgba(52, 168, 255, ${0.22 + (1 - frac) * 0.18})`);
        }

        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = 0.85 + (1 - frac) * 0.55 + outerHit * 0.55;
        ctx.beginPath();
        ctx.moveTo(poleTopX, poleTopY);
        ctx.bezierCurveTo(cpX, earthY - arcHeight, cpX, earthY + arcHeight, poleBotX, poleBotY);
        ctx.stroke();

        // Energized Birkeland plasma pulse funneling toward polar auroral ovals
        if (!isReduced) {
          const pulseT = (elapsed * (0.22 + i * 0.032 + stress * 0.14) + i * 0.21) % 1;
          const u = 1 - pulseT;
          const px =
            u * u * u * poleTopX +
            3 * u * u * pulseT * cpX +
            3 * u * pulseT * pulseT * cpX +
            pulseT * pulseT * pulseT * poleBotX;
          const py =
            u * u * u * poleTopY +
            3 * u * u * pulseT * (earthY - arcHeight) +
            3 * u * pulseT * pulseT * (earthY + arcHeight) +
            pulseT * pulseT * pulseT * poleBotY;

          ctx.globalAlpha = 0.36 + outerHit * 0.32;
          ctx.drawImage(outerHit > 0.35 ? violetGlow : cyanGlow, px - 5, py - 8, 10, 16);
          ctx.globalAlpha = 1;
        }
      }

      // Open Polar-Cusp Reconnection Lines peeling over poles into swept Magnetotail
      const tailAngles = [-1.05, -0.72, -0.38, -0.14, 0.14, 0.38, 0.72, 1.05];
      for (let i = 0; i < tailAngles.length; i++) {
        const dir = tailAngles[i];
        const sign = dir < 0 ? -1 : 1;
        const spread = Math.abs(dir);
        const startX = earthX + earthR * (0.04 - stress * 0.12);
        const startY = earthY + sign * earthR * (0.46 + spread * 0.42);
        // Magnetotail narrows and stretches dramatically downstream during solar wind surge
        const tailStretch = earthR * (4.2 + stress * 2.2);
        const endX = earthX + tailStretch;
        const endY = earthY + sign * earthR * (0.95 + spread * (2.05 - stress * 0.45));
        const tailWave = isReduced ? 0 : Math.sin(elapsed * 2.8 + i) * stress * 7.5;

        ctx.strokeStyle =
          spread < 0.25 && stress > 0.25
            ? `rgba(112, 232, 255, ${0.26 + stress * 0.28})`
            : `rgba(56, 158, 255, ${0.18 + (1 - spread) * 0.16 + stress * 0.14})`;
        ctx.lineWidth = spread < 0.25 ? 1.05 : 0.85;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(
          earthX + earthR * (1.25 - stress * 0.25),
          startY + sign * earthR * spread * (0.58 - stress * 0.18) + tailWave * 0.4,
          earthX + earthR * 2.85,
          endY - sign * 8 + tailWave,
          endX,
          endY + tailWave
        );
        ctx.stroke();
      }
      ctx.restore();

      // 2. Organic Coronal Magnetic Prominence Loops + Turbulent Multi-Layer Solar Plasma Ejection
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      const loopInten = clampUnit(0.28 + state.solarIntensity * 0.72);
      const upperLoopPts: { x: number; y: number }[] = [];
      const lowerLoopPts: { x: number; y: number }[] = [];
      const loopSteps = 32;
      const archReach = sunR * (0.44 + state.flareIntensity * 0.34);

      for (let s = 0; s <= loopSteps; s++) {
        const t = s / loopSteps;
        const u = 1 - t;
        const sway = isReduced ? 0 : Math.sin(elapsed * 1.25 + t * 4.2) * 3.8 * loopInten;

        const p0x = sunLimbX - sunR * 0.06;
        const p0y = flareOriginY + sunR * 0.04;
        const c1x = sunLimbX + archReach * 0.94;
        const c1y = flareOriginY - sunR * 0.14;
        const c2x = sunLimbX + archReach * 0.72;
        const c2y = sunY - sunR * 0.92;
        const p3x = sunX + sunR * 0.78;
        const p3y = sunY - sunR * 0.62;

        upperLoopPts.push({
          x: u * u * u * p0x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * p3x + sway * 0.5,
          y: u * u * u * p0y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * p3y + sway,
        });

        const lc1x = sunLimbX + archReach * 0.68;
        const lc1y = flareOriginY + sunR * 0.16;
        const lc2x = sunLimbX + archReach * 0.52;
        const lc2y = sunY + sunR * 0.58;
        const lp3x = sunX + sunR * 0.82;
        const lp3y = sunY + sunR * 0.48;

        lowerLoopPts.push({
          x: u * u * u * p0x + 3 * u * u * t * lc1x + 3 * u * t * t * lc2x + t * t * t * lp3x,
          y:
            u * u * u * p0y +
            3 * u * u * t * lc1y +
            3 * u * t * t * lc2y +
            t * t * t * lp3y -
            sway * 0.7,
        });
      }

      const drawPlumeAlongPoints = (
        pts: { x: number; y: number }[],
        maxRadius: number,
        alphaScale: number
      ) => {
        const count = 6;
        for (let k = 0; k < count; k++) {
          const kt = (k + 0.5) / count;
          const idx = Math.min(pts.length - 1, Math.floor(kt * (pts.length - 1)));
          const pt = pts[idx];
          const env = Math.sin(kt * Math.PI);
          const r = maxRadius * (0.45 + 0.7 * env);
          ctx.globalAlpha = (0.18 + 0.14 * env) * alphaScale;
          ctx.drawImage(k % 2 === 0 ? orangeGlow : crimsonGlow, pt.x - r, pt.y - r, r * 2, r * 2);
        }
        ctx.globalAlpha = 1;
      };

      drawPlumeAlongPoints(upperLoopPts, sunR * 0.25, loopInten);
      drawPlumeAlongPoints(lowerLoopPts, sunR * 0.18, loopInten * 0.85);

      const traceLoop = (
        pts: { x: number; y: number }[],
        offsetScale: number,
        phaseIdx: number
      ) => {
        ctx.beginPath();
        for (let s = 0; s < pts.length; s++) {
          const t = s / (pts.length - 1);
          const env = Math.sin(t * Math.PI);
          const ripple = isReduced
            ? Math.sin(t * 7 + phaseIdx) * 3.2
            : (Math.sin(t * 9 - elapsed * 2.1 + phaseIdx * 1.4) * 5.2 +
                Math.cos(t * 17 + elapsed * 1.6 + phaseIdx * 2.3) * 2.1) *
              env;
          const x = pts[s].x + (offsetScale + ripple) * env;
          const y = pts[s].y + (offsetScale * 0.55 - ripple * 0.45) * env;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      // Volumetric heated plasma haze under prominence loops so arches glow organically
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255, 118, 28, ${0.1 * loopInten})`;
      ctx.lineWidth = 10;
      traceLoop(upperLoopPts, 0, 0);
      ctx.strokeStyle = `rgba(255, 168, 72, ${0.09 * loopInten})`;
      ctx.lineWidth = 5;
      traceLoop(lowerLoopPts, 0, 2);

      for (let f = 0; f < 16; f++) {
        const spread = (f - 7.5) * 4.0;
        const isCore = f >= 6 && f <= 9;
        ctx.strokeStyle = isCore
          ? `rgba(255, 236, 174, ${(0.24 + (f % 2) * 0.14) * loopInten})`
          : f % 2 === 0
          ? `rgba(255, 128, 30, ${0.22 * loopInten})`
          : `rgba(212, 42, 12, ${0.18 * loopInten})`;
        ctx.lineWidth = isCore ? 0.95 : 0.5;
        traceLoop(upperLoopPts, spread, f);
        if (f % 2 === 0) {
          traceLoop(lowerLoopPts, spread * 0.65, f + 3);
        }
      }

      // B) Organic Coronal Mass Ejection / Turbulent Plasma Stream
      if (state.flareReach > 0.02 && state.flareIntensity > 0.02) {
        const reach = state.flareReach;
        const inten = state.flareIntensity;
        const bowTargetX = lerp(sunLimbX + 32, bowXBase + earthR * (0.48 + stress * 0.35), reach);
        const bowTargetY = lerp(
          flareOriginY,
          earthY + earthR * 0.03 + (isReduced ? 0 : Math.sin(elapsed * 1.8) * 4),
          reach
        );

        const activeCenterX = sunLimbX + sunR * 0.1;
        const activeCenterY = flareOriginY - sunR * 0.01;

        const jetSteps = 30;
        const mainJetPts: { x: number; y: number }[] = [];
        const midCtrlX = (activeCenterX + bowTargetX) * 0.45;
        const midCtrlY =
          (activeCenterY + bowTargetY) * 0.5 + (isReduced ? 0 : Math.sin(elapsed * 1.9) * 5.5 * inten);

        for (let s = 0; s <= jetSteps; s++) {
          const t = s / jetSteps;
          const u = 1 - t;
          const bx = u * u * activeCenterX + 2 * u * t * midCtrlX + t * t * bowTargetX;
          const by = u * u * activeCenterY + 2 * u * t * midCtrlY + t * t * bowTargetY;
          const env = Math.sin(t * Math.PI);
          const wave = isReduced
            ? Math.sin(t * 7) * 2.4
            : (Math.sin(t * 7.5 - elapsed * 3.1) * 4.5 + Math.cos(t * 14 - elapsed * 2.3) * 2.2) *
              inten *
              env;
          mainJetPts.push({ x: bx, y: by + wave });
        }

        // Volumetric soft glowing plasma veil along stream (anisotropic stretched soft clouds)
        const plumeCount = 11;
        for (let g = 0; g < plumeCount; g++) {
          const gt = g / (plumeCount - 1);
          const idx = Math.min(jetSteps, Math.floor(gt * jetSteps));
          const pt = mainJetPts[idx];
          const taper = Math.pow(1 - gt * 0.62, 1.15);
          const jitterY = isReduced ? 0 : Math.sin(g * 2.7 + elapsed * 1.5) * 9 * taper;

          const glowR = lerp(sunR * 0.36, earthR * 0.44, gt) * (0.68 + inten * 0.34);
          ctx.globalAlpha = lerp(0.38, 0.12, gt) * inten;
          ctx.drawImage(
            g % 3 === 0 ? goldGlow : g % 2 === 0 ? orangeGlow : crimsonGlow,
            pt.x - glowR,
            pt.y + jitterY - glowR * 0.48,
            glowR * 2,
            glowR * 0.96
          );
        }
        ctx.globalAlpha = 1;

        // Multi-temperature organic braided MHD plasma filaments with multi-harmonic curl turbulence
        const hotCoreGrad = ctx.createLinearGradient(
          activeCenterX,
          activeCenterY,
          bowTargetX,
          bowTargetY
        );
        hotCoreGrad.addColorStop(0, `rgba(255, 250, 224, ${0.7 * inten})`);
        hotCoreGrad.addColorStop(0.42, `rgba(255, 206, 108, ${0.42 * inten})`);
        hotCoreGrad.addColorStop(1, `rgba(255, 138, 62, ${0.08 * inten})`);

        const warmOrangeGrad = ctx.createLinearGradient(
          activeCenterX,
          activeCenterY,
          bowTargetX,
          bowTargetY
        );
        warmOrangeGrad.addColorStop(0, `rgba(255, 142, 36, ${0.44 * inten})`);
        warmOrangeGrad.addColorStop(0.55, `rgba(242, 82, 18, ${0.26 * inten})`);
        warmOrangeGrad.addColorStop(1, 'rgba(196, 38, 12, 0.01)');

        const deepCrimsonGrad = ctx.createLinearGradient(
          activeCenterX,
          activeCenterY,
          bowTargetX,
          bowTargetY
        );
        deepCrimsonGrad.addColorStop(0, `rgba(218, 52, 14, ${0.36 * inten})`);
        deepCrimsonGrad.addColorStop(0.65, `rgba(164, 28, 10, ${0.18 * inten})`);
        deepCrimsonGrad.addColorStop(1, 'rgba(130, 18, 12, 0.01)');

        for (let f = 0; f < 34; f++) {
          const normF = (f - 16.5) / 16.5;
          const isHotCore = f >= 14 && f <= 19;
          ctx.strokeStyle = isHotCore
            ? hotCoreGrad
            : f % 2 === 0
            ? warmOrangeGrad
            : deepCrimsonGrad;
          ctx.lineWidth = isHotCore ? 0.95 + (f % 2) * 0.25 : 0.45 + (f % 3) * 0.12;
          ctx.beginPath();
          for (let s = 0; s <= jetSteps; s++) {
            const st = s / jetSteps;
            const pt = mainJetPts[s];
            const env = Math.sin(st * Math.PI);
            // Asymmetric fanning & bifurcation near the magnetosphere
            const asymOffset = Math.sin(f * 1.9 + st * 4.2) * 6 * st;
            const flareSpread = normF * lerp(sunR * 0.26, earthR * 0.46, Math.pow(st, 0.68));
            const curl = isReduced
              ? Math.sin(st * 11 + f * 1.5) * 4.5 * env
              : (Math.sin(st * 9.5 - elapsed * (2.9 + (f % 5) * 0.42) + f * 1.7) * 7.5 +
                  Math.cos(st * 19 + elapsed * 2.1 + f * 2.9) * 3.8 +
                  Math.sin(st * 29 - elapsed * 3.8 + f * 0.9) * 1.8) *
                inten *
                env;
            const px = pt.x + (isReduced ? 0 : Math.cos(st * 8 + f) * 3 * env);
            const py = pt.y + flareSpread * (0.42 + 0.58 * (1 - st * 0.35)) + asymOffset + curl;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        // Organic coronal eruption base glow at AR 3825 (replaces geometric arc rings)
        const burstR = sunR * (0.28 + 0.18 * inten);
        ctx.globalAlpha = 0.78 * inten;
        ctx.drawImage(orangeGlow, activeCenterX - burstR, activeCenterY - burstR, burstR * 2, burstR * 2);
        ctx.globalAlpha = 0.92 * inten;
        ctx.drawImage(
          goldGlow,
          activeCenterX - burstR * 0.5,
          activeCenterY - burstR * 0.5,
          burstR,
          burstR
        );

        // Bow-shock plasma impact scatter where flare drapes over magnetosphere
        if (reach > 0.55) {
          const hitMix = clampUnit((reach - 0.55) / 0.45) * inten;
          const impactR = earthR * (1.28 + 0.62 * hitMix);
          ctx.globalAlpha = 0.42 * hitMix;
          ctx.drawImage(violetGlow, bowTargetX - impactR, bowTargetY - impactR, impactR * 2, impactR * 2);
          ctx.globalAlpha = 0.46 * hitMix;
          ctx.drawImage(
            orangeGlow,
            bowTargetX - impactR * 0.7,
            bowTargetY - impactR * 0.7,
            impactR * 1.4,
            impactR * 1.4
          );
        }

        // Anisotropic Stretched MHD Plasma Motes flowing along magnetic stream & draping around bow shock
        for (const p of motes) {
          const pt = isReduced ? p.t : (p.t + elapsed * p.speed) % 1;
          if (pt > reach + 0.05) continue;
          const clampedPt = Math.min(1, pt / Math.max(0.15, reach));
          const idxFloat = clampedPt * jetSteps;
          const idx0 = Math.min(jetSteps - 1, Math.floor(idxFloat));
          const frac = idxFloat - idx0;
          const basePt = mainJetPts[idx0];
          const nextPt = mainJetPts[idx0 + 1];

          let px = lerp(basePt.x, nextPt.x, frac);
          let py =
            lerp(basePt.y, nextPt.y, frac) +
            p.lane * p.spread * (22 * Math.pow(1 - clampedPt, 1.05) + 10) +
            Math.sin(clampedPt * 13 + p.phase) * 6 * Math.sin(clampedPt * Math.PI);

          let angle = Math.atan2(nextPt.y - basePt.y, Math.max(1, nextPt.x - basePt.x));

          if (stress > 0.3 && clampedPt > 0.76) {
            const deflect = (clampedPt - 0.76) / 0.24;
            const sign = p.lane >= 0 ? 1 : -1;
            const dxD = deflect * earthR * 1.08;
            const dyD = sign * Math.pow(deflect, 0.85) * earthR * (0.95 + stress * 0.38);
            px += dxD;
            py += dyD;
            angle = Math.atan2(dyD, Math.max(4, dxD * 0.7)) * 0.65;
          }

          const alpha = Math.sin(clampedPt * Math.PI) * inten * 0.88;
          if (alpha <= 0.04) continue;

          const sprite =
            p.hue === 'white'
              ? streakWhite
              : p.hue === 'gold'
              ? streakGold
              : p.hue === 'orange'
              ? streakOrange
              : p.hue === 'crimson'
              ? streakCrimson
              : streakCyan;

          const sw = p.scale * p.stretch;
          const sh = p.scale * 0.56;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.drawImage(sprite, -sw * 0.5, -sh * 0.5, sw, sh);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      // 3. The Sun (cropped on far-left with layered volumetric corona streamers & photosphere)
      ctx.save();
      const coronaOuterR = sunR * (1.72 + state.solarIntensity * 0.28);
      const coronaGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.82, sunX, sunY, coronaOuterR * 0.88);
      coronaGrad.addColorStop(0, `rgba(255, 224, 130, ${0.72 + state.solarIntensity * 0.2})`);
      coronaGrad.addColorStop(0.24, `rgba(255, 114, 22, ${0.46 + state.solarIntensity * 0.22})`);
      coronaGrad.addColorStop(0.62, 'rgba(186, 34, 4, 0.14)');
      coronaGrad.addColorStop(1, 'rgba(140, 12, 0, 0)');
      ctx.fillStyle = coronaGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, coronaOuterR * 0.88, 0, Math.PI * 2);
      ctx.fill();

      // Organic radial coronal helmet streamers & polar plumes
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.62 + state.solarIntensity * 0.34;
      ctx.translate(sunX, sunY);
      if (!isReduced) {
        ctx.rotate(Math.sin(elapsed * 0.12) * 0.035);
      }
      ctx.drawImage(coronaTex, -coronaOuterR, -coronaOuterR, coronaOuterR * 2, coronaOuterR * 2);
      ctx.restore();

      ctx.drawImage(sunTex, sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

      ctx.globalCompositeOperation = 'screen';
      const limbSpotX = sunX + sunR * 0.95;
      const limbSpotY = flareOriginY;
      const limbR = sunR * (0.28 + state.flareIntensity * 0.28);
      ctx.globalAlpha = 0.42 + state.flareIntensity * 0.45;
      ctx.drawImage(goldGlow, limbSpotX - limbR, limbSpotY - limbR, limbR * 2, limbR * 2);
      ctx.globalAlpha = 1;
      ctx.restore();

      // 4. Earth (detailed sphere + twilight city lights + dynamic auroral ovals driven by Sun's field)
      ctx.save();
      const aurora = state.earthAuroraGlow;

      const atmoOuter = earthR * (1.42 + aurora * 0.28);
      const atmoGrad = ctx.createRadialGradient(
        earthX,
        earthY,
        earthR * 0.86,
        earthX,
        earthY,
        atmoOuter
      );
      atmoGrad.addColorStop(0, `rgba(74, 192, 255, ${0.7 + aurora * 0.24})`);
      atmoGrad.addColorStop(0.36, `rgba(28, 124, 255, ${0.34 + aurora * 0.2})`);
      atmoGrad.addColorStop(1, 'rgba(8, 48, 160, 0)');
      ctx.fillStyle = atmoGrad;
      ctx.beginPath();
      ctx.arc(earthX, earthY, atmoOuter, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(earthTex, earthX - earthR, earthY - earthR, earthR * 2, earthR * 2);

      ctx.globalCompositeOperation = 'screen';
      ctx.strokeStyle = `rgba(98, 212, 255, ${0.68 + aurora * 0.28})`;
      ctx.lineWidth = 2.0 + aurora * 1.2;
      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR * 0.94, 0, Math.PI * 2);
      ctx.stroke();

      if (aurora > 0.04) {
        const swayX = isReduced ? 0 : Math.sin(elapsed * 1.5) * earthR * 0.04;
        const northCrownX = earthX + earthR * 0.03 + swayX;
        const northCrownY = earthY - earthR * 0.96;
        const northGrad = ctx.createRadialGradient(
          northCrownX,
          northCrownY,
          2,
          northCrownX,
          northCrownY,
          earthR * 1.05
        );
        northGrad.addColorStop(0, `rgba(68, 255, 168, ${0.84 * aurora})`);
        northGrad.addColorStop(0.38, `rgba(38, 228, 192, ${0.44 * aurora})`);
        northGrad.addColorStop(1, 'rgba(16, 160, 120, 0)');
        ctx.fillStyle = northGrad;
        ctx.beginPath();
        ctx.arc(northCrownX, northCrownY, earthR * 1.05, 0, Math.PI * 2);
        ctx.fill();

        for (let b = -1; b <= 1; b++) {
          const ax = earthX + b * earthR * 0.24 + swayX * 0.7;
          const ay = earthY - earthR * (0.94 - Math.abs(b) * 0.08);
          const ar = earthR * 0.44;
          const aGrad = ctx.createRadialGradient(ax, ay, 1, ax, ay - ar * 0.25, ar);
          aGrad.addColorStop(0, `rgba(88, 255, 178, ${0.48 * aurora})`);
          aGrad.addColorStop(0.5, `rgba(36, 224, 180, ${0.2 * aurora})`);
          aGrad.addColorStop(1, 'rgba(16, 160, 120, 0)');
          ctx.fillStyle = aGrad;
          ctx.beginPath();
          ctx.arc(ax, ay - ar * 0.2, ar, 0, Math.PI * 2);
          ctx.fill();
        }

        const southCrownX = earthX + earthR * 0.22;
        const southCrownY = earthY + earthR * 0.76;
        const southGrad = ctx.createRadialGradient(
          southCrownX,
          southCrownY,
          2,
          southCrownX,
          southCrownY,
          earthR * 0.88
        );
        southGrad.addColorStop(0, `rgba(54, 255, 162, ${0.75 * aurora})`);
        southGrad.addColorStop(0.45, `rgba(38, 224, 188, ${0.34 * aurora})`);
        southGrad.addColorStop(1, 'rgba(16, 180, 120, 0)');
        ctx.fillStyle = southGrad;
        ctx.beginPath();
        ctx.arc(southCrownX, southCrownY, earthR * 0.88, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.restore();
    };

    const loop = (now: number) => {
      if (now - lastDrawTime >= 42) {
        lastDrawTime = now;
        draw(now);
      }
      if (!reducedMotionRef.current) {
        rafId = requestAnimationFrame(loop);
      }
    };

    drawFrameRef.current = draw;

    if (reducedMotionRef.current) {
      draw(performance.now());
    } else {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      drawFrameRef.current = null;
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion && drawFrameRef.current) {
      drawFrameRef.current(performance.now());
    }
  }, [timeline, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="space-weather-canvas"
      className="fixed inset-0 h-full w-full pointer-events-none select-none"
      aria-hidden="true"
    />
  );
};

import * as THREE from "three";

/**
 * Procedural planet skins for the cockpit instruments.
 *
 * Everything is painted into equirectangular canvases with a seeded generator,
 * so every sphere reacts to the real scene lights, carries a bump map, and
 * still ships as part of the same static chunk without external textures.
 */

export type SkinKind = "terran" | "mint" | "violet" | "amber" | "rose" | "indigo";

export interface PlanetSkin {
  map: THREE.CanvasTexture;
  cloud?: THREE.CanvasTexture;
  roughness: number;
  bump: number;
  glow: number;
}

interface Palette {
  deep: string;
  mid: string;
  light: string;
  pale: string;
  land: string;
  cloud: string;
  style: "world" | "gas" | "lava";
  roughness: number;
  bump: number;
  glow: number;
}

const PALETTES: Record<SkinKind, Palette> = {
  terran: {
    deep: "#041724", mid: "#0c506b", light: "#3fc5cf", pale: "#c8fbff",
    land: "#0a3247", cloud: "#e4fcff", style: "world", roughness: 0.66, bump: 0.03, glow: 0.2,
  },
  mint: {
    deep: "#051c19", mid: "#116459", light: "#66dfb2", pale: "#dcfff0",
    land: "#0a3b31", cloud: "#eafff6", style: "gas", roughness: 0.62, bump: 0.018, glow: 0.2,
  },
  violet: {
    deep: "#140b3a", mid: "#5130ba", light: "#bfa4ff", pale: "#f2e9ff",
    land: "#2a1468", cloud: "#f6edff", style: "gas", roughness: 0.6, bump: 0.018, glow: 0.22,
  },
  amber: {
    deep: "#2b1004", mid: "#9f4a10", light: "#ffb55c", pale: "#ffe8bc",
    land: "#5a2006", cloud: "#fff2dc", style: "lava", roughness: 0.58, bump: 0.04, glow: 0.25,
  },
  rose: {
    deep: "#2b0a27", mid: "#8f2d72", light: "#ff9bd8", pale: "#ffe4f7",
    land: "#54114d", cloud: "#ffdcf2", style: "world", roughness: 0.7, bump: 0.035, glow: 0.2,
  },
  indigo: {
    deep: "#080936", mid: "#2c3296", light: "#84a1ff", pale: "#e3ebff",
    land: "#161a63", cloud: "#e8efff", style: "gas", roughness: 0.62, bump: 0.018, glow: 0.2,
  },
};

function rng(seed: number) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parse(hex: string) {
  const value = hex.replace("#", "");
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

function mix(a: string, b: string, t: number) {
  const x = parse(a);
  const y = parse(b);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(x[0] + (y[0] - x[0]) * k)},${Math.round(x[1] + (y[1] - x[1]) * k)},${Math.round(x[2] + (y[2] - x[2]) * k)})`;
}

function rgba(hex: string, alpha: number) {
  const c = parse(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function textureFrom(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 4;
  return texture;
}

function wrapEllipse(
  ctx: CanvasRenderingContext2D,
  width: number,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rotation: number,
  fill: string,
) {
  ctx.fillStyle = fill;
  for (const offset of [-width, 0, width]) {
    if (x + offset + rx < 0 || x + offset - rx > width) continue;
    ctx.beginPath();
    ctx.ellipse(x + offset, y, rx, ry, rotation, 0, Math.PI * 2);
    ctx.fill();
  }
}

function blob(
  ctx: CanvasRenderingContext2D,
  width: number,
  rand: () => number,
  cx: number,
  cy: number,
  radius: number,
  fill: string,
  stretch = 1.6,
) {
  const points = 9 + Math.floor(rand() * 4);
  const lobes = Array.from({ length: points }, () => 0.62 + rand() * 0.7);
  for (const offset of [-width, 0, width]) {
    const x = cx + offset;
    if (x + radius * stretch < 0 || x - radius * stretch > width) continue;
    ctx.beginPath();
    for (let i = 0; i <= points; i += 1) {
      const angle = (i / points) * Math.PI * 2;
      const wobble = Math.sin(angle * 3 + radius) * 0.08;
      const r = radius * lobes[i % points] * (1 + wobble);
      const px = x + Math.cos(angle) * r * stretch;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

function paintWorld(ctx: CanvasRenderingContext2D, width: number, height: number, pal: Palette, rand: () => number) {
  const k = width / 512;
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, mix(pal.deep, "#ffffff", 0.16));
  base.addColorStop(0.16, pal.mid);
  base.addColorStop(0.5, mix(pal.mid, pal.light, 0.5));
  base.addColorStop(0.84, pal.mid);
  base.addColorStop(1, mix(pal.deep, "#ffffff", 0.16));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  // ocean depth variation
  for (let i = 0; i < Math.round(46 * k); i += 1) {
    wrapEllipse(
      ctx, width, rand() * width, rand() * height,
      18 + rand() * 62, 10 + rand() * 34, rand() * Math.PI,
      rgba(i % 2 ? pal.deep : pal.light, 0.1 + rand() * 0.12),
    );
  }

  // continents / islands
  const clusters = Math.round((22 + Math.floor(rand() * 10)) * k);
  for (let c = 0; c < clusters; c += 1) {
    const cx = rand() * width;
    const cy = height * (0.2 + rand() * 0.6);
    const scale = 12 + rand() * 34;
    const tone = rand() > 0.45 ? pal.land : mix(pal.land, pal.light, 0.55);
    for (let i = 0; i < 16; i += 1) {
      const angle = rand() * Math.PI * 2;
      const dist = rand() * scale * 2.2;
      const radius = scale * (0.25 + rand() * 0.44);
      blob(
        ctx, width, rand,
        cx + Math.cos(angle) * dist * 1.7,
        cy + Math.sin(angle) * dist * 0.65,
        radius, rgba(tone, 0.34 + rand() * 0.34),
      );
      if (rand() > 0.5) {
        blob(
          ctx, width, rand,
          cx + Math.cos(angle) * dist * 1.5,
          cy + Math.sin(angle) * dist * 0.6,
          radius * 0.55, rgba(pal.pale, 0.12 + rand() * 0.16),
        );
      }
    }
  }

  // highland ridges / bioluminescent veins
  for (let i = 0; i < Math.round(32 * k); i += 1) {
    const startX = rand() * width;
    const startY = height * (0.16 + rand() * 0.68);
    const length = 30 + rand() * 110;
    const steps = Array.from({ length: 8 }, () => (rand() - 0.5) * 16);
    for (const offset of [-width, 0, width]) {
      ctx.beginPath();
      ctx.moveTo(startX + offset, startY);
      steps.forEach((bend, s) => {
        ctx.lineTo(startX + offset + ((s + 1) / steps.length) * length, startY + bend);
      });
      ctx.strokeStyle = rgba(pal.pale, 0.08 + rand() * 0.12);
      ctx.lineWidth = 0.7 + rand() * 1.4;
      ctx.stroke();
    }
  }

  // polar caps
  for (const top of [true, false]) {
    const cap = ctx.createLinearGradient(0, top ? 0 : height, 0, top ? height * 0.16 : height * 0.84);
    cap.addColorStop(0, rgba(pal.pale, 0.75));
    cap.addColorStop(1, rgba(pal.pale, 0));
    ctx.fillStyle = cap;
    ctx.fillRect(0, top ? 0 : height * 0.84, width, height * 0.16);
  }

  // craters and mottling
  for (let i = 0; i < Math.round(170 * k); i += 1) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 1 + rand() * 7;
    wrapEllipse(ctx, width, x, y, r * 1.5, r, 0, rgba(pal.deep, 0.12 + rand() * 0.16));
    if (rand() > 0.55) {
      wrapEllipse(ctx, width, x - r * 0.3, y - r * 0.3, r * 0.7, r * 0.45, 0, rgba(pal.pale, 0.1));
    }
  }
}

function paintGas(ctx: CanvasRenderingContext2D, width: number, height: number, pal: Palette, rand: () => number) {
  const k = width / 512;
  const phase = rand() * 6;
  for (let y = 0; y < height; y += 1) {
    const lat = y / height;
    const t =
      0.5 +
      0.26 * Math.sin(lat * Math.PI * 14 + phase) +
      0.14 * Math.sin(lat * Math.PI * 38 + phase * 2.3) +
      0.1 * Math.sin(lat * Math.PI * 6 + 1.4);
    const polar = Math.pow(Math.abs(lat - 0.5) * 2, 2.6);
    const tone = Math.max(0, Math.min(1, t * (1 - polar * 0.55)));
    ctx.fillStyle = mix(mix(pal.deep, pal.mid, 0.65), pal.light, tone);
    ctx.fillRect(0, y, width, 1);
  }

  // turbulent bands
  for (let i = 0; i < Math.round(42 * k); i += 1) {
    const y = height * (0.08 + rand() * 0.84);
    const amplitude = 2 + rand() * 7;
    const freq = 1 + Math.floor(rand() * 3);
    const offset = rand() * 6;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 8) {
      const yy = y + Math.sin((x / width) * Math.PI * 2 * freq + offset) * amplitude;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.strokeStyle = rgba(i % 2 ? pal.pale : pal.deep, 0.09 + rand() * 0.12);
    ctx.lineWidth = 1 + rand() * 4;
    ctx.stroke();
  }

  // storms / ovals
  for (let i = 0; i < Math.round(22 * k); i += 1) {
    const x = rand() * width;
    const y = height * (0.18 + rand() * 0.64);
    const rx = 12 + rand() * 52;
    const ry = rx * (0.24 + rand() * 0.2);
    const color = rand() > 0.4 ? pal.pale : pal.deep;
    wrapEllipse(ctx, width, x, y, rx, ry, 0, rgba(color, 0.12 + rand() * 0.18));
    wrapEllipse(ctx, width, x, y, rx * 0.62, ry * 0.58, 0, rgba(rand() > 0.5 ? pal.light : pal.mid, 0.16 + rand() * 0.18));
    wrapEllipse(ctx, width, x, y, rx * 0.28, ry * 0.3, 0, rgba(pal.pale, 0.18 + rand() * 0.15));
  }

  // polar hoods
  for (const top of [true, false]) {
    const hood = ctx.createLinearGradient(0, top ? 0 : height, 0, top ? height * 0.18 : height * 0.82);
    hood.addColorStop(0, rgba(pal.deep, 0.8));
    hood.addColorStop(1, rgba(pal.deep, 0));
    ctx.fillStyle = hood;
    ctx.fillRect(0, top ? 0 : height * 0.82, width, height * 0.18);
  }

  // fine flecks
  for (let i = 0; i < Math.round(520 * k); i += 1) {
    wrapEllipse(ctx, width, rand() * width, rand() * height, 1 + rand() * 3, 0.7 + rand() * 1.2, 0, rgba(i % 2 ? pal.pale : pal.deep, 0.1));
  }
}

function paintLava(ctx: CanvasRenderingContext2D, width: number, height: number, pal: Palette, rand: () => number) {
  const k = width / 512;
  const base = ctx.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, mix(pal.deep, pal.mid, 0.45));
  base.addColorStop(0.22, pal.mid);
  base.addColorStop(0.5, mix(pal.mid, pal.light, 0.42));
  base.addColorStop(0.78, pal.mid);
  base.addColorStop(1, mix(pal.deep, pal.mid, 0.45));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  for (let y = 0; y < height; y += 2) {
    const lat = y / height;
    const tone = 0.5 + 0.28 * Math.sin(lat * Math.PI * 11 + 0.6) + 0.16 * Math.sin(lat * Math.PI * 29);
    ctx.fillStyle = rgba(tone > 0.5 ? pal.light : pal.deep, 0.12 + Math.abs(tone - 0.5) * 0.35);
    ctx.fillRect(0, y, width, 2);
  }

  // dark basalt plates
  for (let i = 0; i < Math.round(46 * k); i += 1) {
    blob(
      ctx, width, rand, rand() * width, rand() * height,
      12 + rand() * 34, rgba(pal.deep, 0.34 + rand() * 0.3), 1.7,
    );
  }

  // glowing fissures
  for (let i = 0; i < Math.round(64 * k); i += 1) {
    const startX = rand() * width;
    const startY = height * (0.12 + rand() * 0.76);
    const steps = 6 + Math.floor(rand() * 8);
    const path = Array.from({ length: steps }, () => [(rand() - 0.5) * 26 + 8, (rand() - 0.5) * 14]);
    const widthA = 4 + rand() * 3;
    const widthB = 0.8 + rand() * 1.2;
    const alpha = 0.5 + rand() * 0.35;
    for (const offset of [-width, 0, width]) {
      let x = startX + offset;
      let y = startY;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (const [dx, dy] of path) {
        x += dx;
        y += dy;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(pal.light, 0.16);
      ctx.lineWidth = widthA;
      ctx.stroke();
      ctx.strokeStyle = rgba(pal.pale, alpha);
      ctx.lineWidth = widthB;
      ctx.stroke();
    }
  }

  for (let i = 0; i < Math.round(80 * k); i += 1) {
    wrapEllipse(
      ctx, width, rand() * width, rand() * height,
      1 + rand() * 4, 1 + rand() * 3, rand() * Math.PI, rgba(pal.pale, 0.12 + rand() * 0.25),
    );
  }

  for (const top of [true, false]) {
    const cap = ctx.createLinearGradient(0, top ? 0 : height, 0, top ? height * 0.14 : height * 0.86);
    cap.addColorStop(0, rgba(pal.deep, 0.85));
    cap.addColorStop(1, rgba(pal.deep, 0));
    ctx.fillStyle = cap;
    ctx.fillRect(0, top ? 0 : height * 0.86, width, height * 0.14);
  }
}

function paintClouds(width: number, height: number, pal: Palette, rand: () => number) {
  const k = width / 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;
  ctx.clearRect(0, 0, width, height);

  // broad wisps
  for (let i = 0; i < Math.round(34 * k); i += 1) {
    const y = height * (0.12 + rand() * 0.76);
    const x = rand() * width;
    const len = 40 + rand() * 130;
    const curve = (rand() - 0.5) * 26;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.35, y - curve, x + len * 0.65, y + curve, x + len, y);
    ctx.strokeStyle = rgba(pal.cloud, 0.12 + rand() * 0.2);
    ctx.lineWidth = 2 + rand() * 11;
    ctx.lineCap = "round";
    ctx.stroke();
    if (x + len > width) {
      ctx.beginPath();
      ctx.moveTo(x - width, y);
      ctx.bezierCurveTo(x - width + len * 0.35, y - curve, x - width + len * 0.65, y + curve, x - width + len, y);
      ctx.stroke();
    }
  }

  // storm curls
  for (let i = 0; i < Math.round(20 * k); i += 1) {
    const cx = rand() * width;
    const cy = height * (0.2 + rand() * 0.6);
    const rx = 8 + rand() * 26;
    const ry = rx * (0.3 + rand() * 0.3);
    for (let ring = 1; ring <= 3; ring += 1) {
      wrapEllipse(ctx, width, cx, cy, rx * (ring / 3), ry * (ring / 3), rand() * 0.4, rgba(pal.cloud, 0.1 + rand() * 0.14));
    }
  }

  // fine cloud dust
  for (let i = 0; i < Math.round(260 * k); i += 1) {
    wrapEllipse(ctx, width, rand() * width, rand() * height, 1 + rand() * 5, 0.7 + rand() * 2, 0, rgba(pal.cloud, 0.08 + rand() * 0.12));
  }
  return textureFrom(canvas);
}

const SKIN_CACHE = new Map<string, PlanetSkin>();
let cachedBodySkins: PlanetSkin[] | null = null;

export function createPlanetSkin(kind: SkinKind, seed: number, small = false): PlanetSkin {
  const key = `${kind}:${seed}:${small ? "s" : "l"}`;
  const cached = SKIN_CACHE.get(key);
  if (cached) return cached;
  const pal = PALETTES[kind];
  const rand = rng(seed);
  const width = small ? 512 : 1024;
  const height = small ? 256 : 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    if (pal.style === "gas") paintGas(ctx, width, height, pal, rand);
    else if (pal.style === "lava") paintLava(ctx, width, height, pal, rand);
    else paintWorld(ctx, width, height, pal, rand);
  }
  const cloud = small ? undefined : paintClouds(width, height, pal, rand);
  const map = textureFrom(canvas);
  map.userData.cached = true;
  if (cloud) cloud.userData.cached = true;
  const skin = {
    map,
    cloud,
    roughness: pal.roughness,
    bump: pal.bump,
    glow: pal.glow,
  };
  SKIN_CACHE.set(key, skin);
  return skin;
}

export function planetMaterial(skin: PlanetSkin) {
  return new THREE.MeshStandardMaterial({
    map: skin.map,
    bumpMap: skin.map,
    bumpScale: skin.bump,
    roughness: skin.roughness,
    metalness: 0.06,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: skin.map,
    emissiveIntensity: skin.glow * 0.82,
  });
}

export function cloudMaterial(texture: THREE.CanvasTexture, opacity = 0.34) {
  return new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

export function bodySkins(): PlanetSkin[] {
  if (!cachedBodySkins) {
    const kinds: SkinKind[] = ["terran", "violet", "rose", "mint", "indigo", "amber"];
    cachedBodySkins = kinds.map((kind, index) => createPlanetSkin(kind, 101 + index * 37, true));
  }
  return cachedBodySkins;
}

/* ------------------------------------------------------------------ stars */

type StarKind = "amber" | "violet" | "cyan";

const STAR_PALETTES: Record<StarKind, { base: string; dark: string; light: string; spot: string }> = {
  amber: { base: "#ffb347", dark: "#a4380e", light: "#fff2c8", spot: "#6d1f05" },
  violet: { base: "#b8a6ff", dark: "#4937b8", light: "#ffffff", spot: "#261a80" },
  cyan: { base: "#9df5e8", dark: "#147f8c", light: "#ffffff", spot: "#0b3a50" },
};

export function starTexture(kind: StarKind): THREE.CanvasTexture {
  const pal = STAR_PALETTES[kind];
  const width = 1024;
  const height = 512;
  const k = width / 512;
  const rand = rng(kind === "amber" ? 71 : kind === "violet" ? 137 : 211);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, width, height);

    // convection cells
    for (let i = 0; i < Math.round(620 * k); i += 1) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 5 + rand() * 24;
      const range = (rand() - 0.5) * 2;
      const color = range > 0.05 ? pal.light : range < -0.05 ? pal.dark : pal.base;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(color, 0.2 + rand() * 0.2));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;
      for (const off of [-width, 0, width]) {
        if (x + off + r < 0 || x + off - r > width) continue;
        ctx.save();
        ctx.translate(off, 0);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // swirling plasma filaments
    for (let i = 0; i < Math.round(54 * k); i += 1) {
      const x = rand() * width;
      const y = height * (0.08 + rand() * 0.84);
      const len = 20 + rand() * 80;
      const bend = (rand() - 0.5) * 24;
      for (const offset of [-width, 0, width]) {
        if (x + offset + len < 0 || x + offset > width) continue;
        ctx.beginPath();
        ctx.moveTo(x + offset, y);
        ctx.quadraticCurveTo(x + offset + len * 0.5, y + bend, x + offset + len, y);
        ctx.strokeStyle = rgba(i % 2 ? pal.light : pal.dark, 0.08 + rand() * 0.12);
        ctx.lineWidth = 1 + rand() * 4;
        ctx.lineCap = "round";
        ctx.stroke();
      }
    }

    // sunspots
    for (let i = 0; i < Math.round(11 * k); i += 1) {
      const x = rand() * width;
      const y = height * (0.24 + rand() * 0.52);
      const r = 3 + rand() * 8;
      wrapEllipse(ctx, width, x, y, r * 1.6, r, rand() * 0.7, rgba(pal.spot, 0.55));
      wrapEllipse(ctx, width, x, y, r * 1.1, r * 0.68, rand() * 0.7, rgba(pal.dark, 0.5));
    }

    // fine granulation
    for (let i = 0; i < Math.round(1200 * k); i += 1) {
      wrapEllipse(
        ctx, width, rand() * width, rand() * height,
        0.8 + rand() * 2, 0.8 + rand() * 1.6, 0, rgba(i % 2 ? pal.light : pal.dark, 0.12 + rand() * 0.16),
      );
    }
  }
  return textureFrom(canvas);
}

export function beamTexture(strong = true): THREE.CanvasTexture {
  const width = 64;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.14, `rgba(255,255,255,${strong ? 0.3 : 0.16})`);
    g.addColorStop(0.5, "rgba(255,255,255,0.92)");
    g.addColorStop(0.86, `rgba(255,255,255,${strong ? 0.3 : 0.16})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    const rand = rng(strong ? 313 : 419);
    // vertical plasma streaks along the beam axis
    for (let i = 0; i < 18; i += 1) {
      const x = rand() * width;
      const w = 0.6 + rand() * 2.2;
      ctx.fillStyle = rand() > 0.45
        ? `rgba(255,255,255,${(0.06 + rand() * 0.14).toFixed(3)})`
        : `rgba(0,0,0,${(0.05 + rand() * 0.12).toFixed(3)})`;
      ctx.fillRect(x, 0, w, height);
    }
  }
  return textureFrom(canvas);
}

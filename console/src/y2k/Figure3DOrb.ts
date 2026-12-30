import * as THREE from "three";

/**
 * Illuminated orb — the Overview fleet orrery.
 *
 * Keeps the baseline "lit glossy planet" language (real lights, specular,
 * rim shell, orbiting bodies, rings) and adds detail: a procedurally painted
 * canvas albedo/bump map, clearcoat ocean glint, atmosphere shells, a ring
 * system with gaps, ticked orbit shells and comet beads with light trails.
 */
export interface OrbState {
  active: number;
  count: number;
  cut: boolean;
  focus: number;
  motion: boolean;
}

export interface OrbBuilt {
  root: THREE.Group;
  pickables?: THREE.Object3D[];
  update: (time: number, state: OrbState) => void;
}

const PALETTE = {
  accent: 0x7de8d8,
  ember: 0xff825c,
  brass: 0xf0b56f,
  violet: 0x9c8cff,
  ice: 0xf4f0e6,
};

const PLANET_R = 1.72;
const RING_IN = 2.06;
const RING_OUT = 3.55;
const SUN_DIR = new THREE.Vector3(-0.52, 0.62, 0.72).normalize();

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hash3i(x: number, y: number, z: number) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177);
  n = n ^ (n >>> 13);
  n = Math.imul(n, 1274126177);
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

function noise3(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  const c000 = hash3i(ix, iy, iz), c100 = hash3i(ix + 1, iy, iz);
  const c010 = hash3i(ix, iy + 1, iz), c110 = hash3i(ix + 1, iy + 1, iz);
  const c001 = hash3i(ix, iy, iz + 1), c101 = hash3i(ix + 1, iy, iz + 1);
  const c011 = hash3i(ix, iy + 1, iz + 1), c111 = hash3i(ix + 1, iy + 1, iz + 1);
  return lerp(
    lerp(lerp(c000, c100, ux), lerp(c010, c110, ux), uy),
    lerp(lerp(c001, c101, ux), lerp(c011, c111, ux), uy),
    uz,
  );
}

function fbm3(x: number, y: number, z: number, oct: number) {
  let amp = 0.5, freq = 1, sum = 0, norm = 0;
  for (let i = 0; i < oct; i += 1) {
    sum += amp * noise3(x * freq, y * freq, z * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

/** Paint an illuminated ocean/world texture in 3D object space (no seam, no pole pinch). */
function createPlanetTextures() {
  const W = 640, H = 320;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(W, H);
  const d = img.data;
  for (let y = 0; y < H; y += 1) {
    const lat = (0.5 - (y + 0.5) / H) * Math.PI;
    const sl = Math.sin(lat), cl = Math.cos(lat);
    for (let x = 0; x < W; x += 1) {
      const lon = ((x + 0.5) / W) * Math.PI * 2 - Math.PI;
      const dx = cl * Math.cos(lon), dy = sl, dz = cl * Math.sin(lon);
      const wx = fbm3(dx * 1.7 + 11.3, dy * 1.7 + 3.1, dz * 1.7 + 7.7, 3) - 0.5;
      const wy = fbm3(dx * 1.7 + 5.2, dy * 1.7 + 9.4, dz * 1.7 + 1.8, 3) - 0.5;
      const px = dx * 2.1 + wx * 1.5, py = dy * 2.1 + wy * 1.5, pz = dz * 2.1 + wx * 0.6;
      const clouds = fbm3(px, py, pz, 4);
      const fine = fbm3(px * 2.6 + 3.3, py * 2.6 + 1.1, pz * 2.6 + 5.2, 3);
      const band = 0.5 + 0.5 * Math.sin(lat * 5.5 + wx * 4.2 + Math.sin(lon * 2 + wy * 3) * 0.5);

      let r = 8 + band * 10;
      let g = 34 + band * 34;
      let b = 48 + band * 40;

      const c1 = smoothstep(0.47, 0.70, clouds * 0.75 + fine * 0.25 + band * 0.08);
      const c2 = smoothstep(0.60, 0.85, fine * 0.7 + clouds * 0.3);
      const cloudM = clamp01(c1 * 0.8 + c2 * 0.36);
      r = lerp(r, 202, cloudM * 0.78);
      g = lerp(g, 229, cloudM * 0.78);
      b = lerp(b, 228, cloudM * 0.78);

      // warm storm system carried by the planet's rotation
      const sdx = dx - 0.58, sdy = dy + 0.14, sdz = dz - 0.74;
      const sd = Math.sqrt(sdx * sdx + sdy * sdy + sdz * sdz);
      const spot = 1 - smoothstep(0.12, 0.62, sd);
      if (spot > 0) {
        const swirl = 0.5 + 0.5 * Math.sin(lat * 24 + wx * 8 + lon * 5);
        r = lerp(r, 214 + 32 * swirl, spot * 0.72);
        g = lerp(g, 132 + 46 * swirl, spot * 0.72);
        b = lerp(b, 86 + 28 * swirl, spot * 0.72);
      }

      // polar caps
      const pole = smoothstep(0.80, 0.97, Math.abs(dy) + (clouds - 0.5) * 0.08);
      r = lerp(r, 216, pole * 0.86);
      g = lerp(g, 232, pole * 0.86);
      b = lerp(b, 230, pole * 0.86);

      // deepen the quiet ocean zones
      const deepM = smoothstep(0.40, 0.22, clouds);
      r *= 1 - deepM * 0.35;
      g *= 1 - deepM * 0.28;
      b *= 1 - deepM * 0.22;

      const i = (y * W + x) * 4;
      d[i] = clamp01(r / 255) * 255;
      d[i + 1] = clamp01(g / 255) * 255;
      d[i + 2] = clamp01(b / 255) * 255;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const bump = document.createElement("canvas");
  bump.width = W;
  bump.height = H;
  const bctx = bump.getContext("2d");
  if (bctx) {
    const bimg = bctx.createImageData(W, H);
    const bd = bimg.data;
    for (let i = 0; i < W * H; i += 1) {
      const lum = d[i * 4] * 0.5 + d[i * 4 + 1] * 0.35 + d[i * 4 + 2] * 0.15;
      bd[i * 4] = bd[i * 4 + 1] = bd[i * 4 + 2] = lum;
      bd[i * 4 + 3] = 255;
    }
    bctx.putImageData(bimg, 0, 0);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function glowSprite(map: THREE.Texture, color: number, opacity: number, scale: number) {
  const item = new THREE.Sprite(new THREE.SpriteMaterial({
    map, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  item.scale.set(scale, scale, 1);
  return item;
}

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- shaders: atmosphere + rings ---- */
const GLSL_NOISE = /* glsl */ `
  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i + vec3(0.0, 0.0, 0.0)), hash13(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z);
  }
  float fbm3(vec3 p) {
    return 0.55 * noise3(p) + 0.30 * noise3(p * 2.03 + 7.1) + 0.15 * noise3(p * 4.11 + 3.7);
  }
`;

function atmosphereMaterial(color: THREE.Color, power: number, intensity: number, side: THREE.Side) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: color },
      uSun: { value: SUN_DIR.clone() },
      uPower: { value: power },
      uIntensity: { value: intensity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWN;
      varying vec3 vWP;
      void main() {
        vWN = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWP = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uSun;
      uniform float uPower;
      uniform float uIntensity;
      varying vec3 vWN;
      varying vec3 vWP;
      void main() {
        vec3 N = normalize(vWN);
        vec3 V = normalize(cameraPosition - vWP);
        float rim = pow(1.0 - abs(dot(N, V)), uPower);
        float sun = smoothstep(-0.35, 0.72, dot(N, normalize(uSun)));
        gl_FragColor = vec4(uColor, rim * (0.05 + 1.0 * pow(sun, 1.35)) * uIntensity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side,
  });
}

function ringMaterial(accent: THREE.Color, brass: THREE.Color, ember: THREE.Color) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: SUN_DIR.clone() },
      uAccent: { value: accent },
      uBrass: { value: brass },
      uEmber: { value: ember },
      uInner: { value: RING_IN },
      uOuter: { value: RING_OUT },
    },
    vertexShader: /* glsl */ `
      uniform float uInner;
      uniform float uOuter;
      varying float vR;
      varying vec3 vWP;
      void main() {
        vR = (length(position.xy) - uInner) / (uOuter - uInner);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWP = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun;
      uniform vec3 uAccent;
      uniform vec3 uBrass;
      uniform vec3 uEmber;
      varying float vR;
      varying vec3 vWP;
      ${GLSL_NOISE}
      void main() {
        float n1 = fbm3(vec3(vR * 9.0, 0.3, 0.7));
        float n2 = noise3(vec3(vR * 38.0, 1.7, 2.1));
        float fine = 0.5 + 0.5 * sin(vR * 170.0 + n2 * 2.0);
        float dens = smoothstep(0.0, 0.05, vR) * (1.0 - smoothstep(0.90, 1.0, vR));
        float gaps = smoothstep(0.25, 0.58, n1 + 0.33 * n2);
        gaps *= 1.0 - exp(-pow((vR - 0.42) * 40.0, 2.0));
        gaps *= 1.0 - exp(-pow((vR - 0.71) * 64.0, 2.0));
        float alpha = dens * gaps * (0.17 + 0.20 * fine);

        vec3 base = mix(uBrass * 0.62, uAccent * 0.52, smoothstep(0.34, 0.76, n2));
        base = mix(base, uEmber * 0.58, smoothstep(0.22, 0.0, vR) * 0.30);

        // planet shadow on the far side of the ring (soft penumbra)
        vec3 L = normalize(uSun);
        float along = dot(vWP, L);
        float perp = length(vWP - along * L);
        float shadow = 1.0 - (1.0 - smoothstep(${PLANET_R.toFixed(2)}, ${(PLANET_R * 1.11).toFixed(2)}, perp)) * smoothstep(0.0, -0.28, along) * 0.86;

        gl_FragColor = vec4(base * (0.92 + 0.28 * (1.0 - vR)), alpha * shadow);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

interface Shell {
  group: THREE.Group;
  radius: number;
}

function makeShell(
  radius: number,
  rotation: [number, number, number],
  color: number,
  opacity: number,
  ticks: number,
  tickColor: number,
): Shell {
  const group = new THREE.Group();
  group.rotation.set(rotation[0], rotation[1], rotation[2]);
  const points: THREE.Vector3[] = [];
  const segments = 180;
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({
    color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })));
  if (ticks > 0) {
    const verts: number[] = [];
    for (let i = 0; i < ticks; i += 1) {
      const a = (i / ticks) * Math.PI * 2;
      const major = i % 6 === 0;
      const half = major ? 0.085 : 0.04;
      const cx = Math.cos(a) * radius;
      const cz = Math.sin(a) * radius;
      verts.push(cx * (1 - half / radius), 0, cz * (1 - half / radius));
      verts.push(cx * (1 + half / radius), 0, cz * (1 + half / radius));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
      color: tickColor, transparent: true, opacity: .36,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })));
  }
  return { group, radius };
}

function starLayer(count: number, color: number, size: number, opacity: number, seed: number, zNear: number, zFar: number) {
  const rnd = mulberry(seed);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    pos[i * 3] = (rnd() - 0.5) * 34;
    pos[i * 3 + 1] = (rnd() - 0.5) * 20;
    pos[i * 3 + 2] = zNear + rnd() * (zFar - zNear);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, sizeAttenuation: true, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
}

interface Bead {
  mesh: THREE.Mesh;
  halo: THREE.Sprite;
  trailPos: THREE.BufferAttribute;
  radius: number;
  phase: number;
  speed: number;
  dir: number;
  count: number;
  delta: number;
}

function makeTrail(count: number, color: number) {
  const positions = new Float32Array((count + 1) * 3);
  const colors = new Float32Array((count + 1) * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i <= count; i += 1) {
    const f = Math.pow(1 - i / count, 1.7);
    colors[i * 3] = c.r * f;
    colors[i * 3 + 1] = c.g * f;
    colors[i * 3 + 2] = c.b * f;
  }
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(positions, 3);
  geo.setAttribute("position", attr);
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: .95,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  return { line, attr };
}

export function buildIlluminatedOrb(glow: THREE.Texture, _star: THREE.Texture, accentHex: number): OrbBuilt {
  const root = new THREE.Group();
  const accent = new THREE.Color(accentHex || PALETTE.accent);
  const ember = new THREE.Color(PALETTE.ember);
  const brass = new THREE.Color(PALETTE.brass);
  const violet = new THREE.Color(PALETTE.violet);
  const ice = new THREE.Color(PALETTE.ice);

  // ---- stage depth ----
  const nebA = glowSprite(glow, 0x6b5cff, 0.07, 18);
  nebA.position.set(-6, 3.0, -9);
  const nebB = glowSprite(glow, accentHex || PALETTE.accent, 0.06, 15);
  nebB.position.set(5, -1.5, -8);
  const nebC = glowSprite(glow, PALETTE.ember, 0.04, 12);
  nebC.position.set(4.5, 3.2, -7);
  root.add(nebA, nebB, nebC);
  const starsA = starLayer(400, 0xdbe7ff, 0.034, .65, 11, -16, 1.5);
  const starsB = starLayer(230, accentHex || PALETTE.accent, 0.046, .42, 23, -13, -2);
  const starsC = starLayer(160, PALETTE.brass, 0.04, .4, 37, -12, -3);
  root.add(starsA, starsB, starsC);

  // ---- illuminated planet ----
  const textures = createPlanetTextures();
  const planetMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.4,
    metalness: 0.12,
    clearcoat: 0.6,
    clearcoatRoughness: 0.24,
    emissive: new THREE.Color(0x0c2a32),
    emissiveIntensity: 0.55,
  });
  if (textures) {
    planetMat.map = textures.map;
    planetMat.bumpMap = textures.bumpMap;
    planetMat.bumpScale = 0.035;
    planetMat.needsUpdate = true;
  }
  const planet = new THREE.Mesh(new THREE.SphereGeometry(PLANET_R, 96, 64), planetMat);
  planet.rotation.z = -0.16;
  root.add(planet);

  // atmosphere shells (kept restrained so the painted surface stays readable)
  const atmoOuter = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_R * 1.07, 64, 48),
    atmosphereMaterial(accent.clone(), 3.1, 0.62, THREE.BackSide),
  );
  atmoOuter.renderOrder = 3;
  const atmoWarm = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_R * 1.038, 64, 48),
    atmosphereMaterial(ember.clone(), 5.2, 0.22, THREE.BackSide),
  );
  atmoWarm.renderOrder = 3;
  const atmoInner = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_R * 1.012, 64, 48),
    atmosphereMaterial(accent.clone().lerp(ice, .4), 3.8, 0.14, THREE.FrontSide),
  );
  atmoInner.renderOrder = 2;
  root.add(atmoOuter, atmoWarm, atmoInner);

  // lights: one key direction, accent fill, white kicker, rim
  const key = new THREE.DirectionalLight(0xfff2dc, 4.0);
  key.position.set(-5, 6, 8);
  const fill = new THREE.PointLight(accentHex || PALETTE.accent, 16, 34);
  fill.position.set(4, -2, 6);
  const kicker = new THREE.PointLight(0xffffff, 7, 20);
  kicker.position.set(-3, 3, 7);
  const rim = new THREE.DirectionalLight(accentHex || PALETTE.accent, 1.8);
  rim.position.set(6, 1.5, -5);
  const ambient = new THREE.AmbientLight(0x22424e, 0.95);
  root.add(key, fill, kicker, rim, ambient);

  // rings on their own tilted plane
  const tilt = new THREE.Group();
  tilt.rotation.set(0.46, 0.0, -0.2);
  root.add(tilt);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(RING_IN, RING_OUT, 192, 10),
    ringMaterial(accent, brass, ember),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 4;
  tilt.add(ring);

  // contact halo behind the planet
  const halo = glowSprite(glow, accentHex || PALETTE.accent, 0.17, 8.2);
  halo.position.set(0, -0.2, -1.3);
  root.add(halo);

  // orbit shells (inclined, two ticked)
  const shells: Shell[] = [
    makeShell(2.48, [0.46, 0.0, 0.16], accentHex || PALETTE.accent, .32, 28, PALETTE.brass),
    makeShell(2.98, [0.26, 0.35, -0.22], PALETTE.brass, .28, 38, PALETTE.brass),
    makeShell(3.46, [0.56, -0.3, 0.26], accentHex || PALETTE.accent, .22, 0, PALETTE.brass),
    makeShell(3.92, [0.34, 0.22, -0.3], PALETTE.brass, .22, 52, PALETTE.brass),
  ];
  for (const shell of shells) root.add(shell.group);

  // comet beads with trails (the seven orbiting bodies)
  const specs = [
    { shell: 0, color: PALETTE.ember, size: .068, speed: .17, dir: 1, phase: .4, count: 15, delta: .055 },
    { shell: 1, color: accentHex || PALETTE.accent, size: .058, speed: .12, dir: -1, phase: 1.9, count: 14, delta: .048 },
    { shell: 2, color: PALETTE.brass, size: .054, speed: .095, dir: 1, phase: 3.1, count: 13, delta: .042 },
    { shell: 3, color: accentHex || PALETTE.accent, size: .056, speed: .075, dir: -1, phase: 4.4, count: 13, delta: .038 },
    { shell: 0, color: PALETTE.ice, size: .046, speed: .14, dir: -1, phase: 5.2, count: 11, delta: .046 },
    { shell: 1, color: PALETTE.brass, size: .05, speed: .105, dir: 1, phase: 2.6, count: 12, delta: .04 },
    { shell: 2, color: PALETTE.ember, size: .046, speed: .085, dir: 1, phase: 0.2, count: 12, delta: .04 },
  ];
  const beads: Bead[] = specs.map((spec) => {
    const shell = shells[spec.shell];
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(spec.size, 14, 10),
      new THREE.MeshBasicMaterial({ color: spec.color }),
    );
    mesh.add(glowSprite(glow, spec.color, 0.5, spec.size * 9));
    const { line, attr } = makeTrail(spec.count, spec.color);
    shell.group.add(line, mesh);
    return {
      mesh, halo: mesh.children[0] as THREE.Sprite, trailPos: attr,
      radius: shell.radius, phase: spec.phase, speed: spec.speed, dir: spec.dir,
      count: spec.count, delta: spec.delta,
    };
  });

  const tmp = new THREE.Vector3();

  return {
    root,
    update: (time, _state) => {
      planet.rotation.y = 0.35 + time * 0.04;
      beads.forEach((bead, index) => {
        const a = bead.phase + time * bead.speed * bead.dir;
        bead.mesh.position.set(Math.cos(a) * bead.radius, 0.02, Math.sin(a) * bead.radius);
        bead.mesh.scale.setScalar(1 + Math.sin(time * 2.2 + index) * 0.1);
        for (let k = 0; k <= bead.count; k += 1) {
          const ta = a - bead.dir * k * bead.delta;
          tmp.set(Math.cos(ta) * bead.radius, 0.02, Math.sin(ta) * bead.radius);
          bead.trailPos.setXYZ(k, tmp.x, tmp.y, tmp.z);
        }
        bead.trailPos.needsUpdate = true;
      });
      starsA.rotation.y = time * 0.004;
      starsB.rotation.y = -time * 0.0026;
      starsC.rotation.y = time * 0.0018;
      nebA.material.opacity = 0.065 + Math.sin(time * 0.13) * 0.012;
      nebB.material.opacity = 0.055 + Math.sin(time * 0.11 + 1.4) * 0.01;
      halo.material.opacity = 0.16 + Math.sin(time * 0.6) * 0.02;
      halo.scale.setScalar(8.2 + Math.sin(time * 0.5) * 0.2);
      const outerMat = atmoOuter.material as THREE.ShaderMaterial;
      outerMat.uniforms.uIntensity.value = 0.58 + Math.sin(time * 0.7) * 0.04;
    },
  };
}

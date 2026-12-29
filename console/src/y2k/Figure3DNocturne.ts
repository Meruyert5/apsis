import * as THREE from "three";

/**
 * NOCTURNE rendering kit — proof scene for the Overview fleet orrery.
 *
 * The baseline `buildOrrery("orb")` (rendered planet + 7 bodies + dust) is kept
 * as the fallback and for the other variants. This builder is the upgraded
 * hero scene: banded procedural planet, atmosphere shells, ring system with
 * gaps and two-way shadows, inclined ticked orbit shells, comet beads with
 * trails, in-scene stars and nebula depth, contact halo.
 */
export interface NocturneState {
  active: number;
  count: number;
  cut: boolean;
  focus: number;
  motion: boolean;
}

export interface NocturneBuilt {
  root: THREE.Group;
  pickables?: THREE.Object3D[];
  update: (time: number, state: NocturneState) => void;
}

const PALETTE = {
  deep: 0x0a1f33,
  accent: 0x6fe3e1,
  ember: 0xff8a5c,
  brass: 0xe2b47c,
  violet: 0xa99bff,
  ice: 0xeef3fb,
};

const PLANET_R = 1.72;
const RING_IN = 2.12;
const RING_OUT = 4.18;
const SUN_DIR = new THREE.Vector3(-0.52, 0.62, 0.72).normalize();

const NOISE_GLSL = /* glsl */ `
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

function glowSprite(map: THREE.Texture, color: number, opacity: number, scale: number) {
  const item = new THREE.Sprite(new THREE.SpriteMaterial({
    map, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  item.scale.set(scale, scale, 1);
  return item;
}

function planetMaterial(accent: THREE.Color, ember: THREE.Color, brass: THREE.Color, deep: THREE.Color) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: SUN_DIR.clone() },
      uRingN: { value: new THREE.Vector3(0, 1, 0) },
      uRingIn: { value: RING_IN },
      uRingOut: { value: RING_OUT },
      uAccent: { value: accent },
      uEmber: { value: ember },
      uBrass: { value: brass },
      uDeep: { value: deep },
    },
    vertexShader: /* glsl */ `
      varying vec3 vObj;
      varying vec3 vWN;
      varying vec3 vWP;
      void main() {
        vObj = position;
        vWN = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWP = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun;
      uniform vec3 uRingN;
      uniform float uRingIn;
      uniform float uRingOut;
      uniform vec3 uAccent;
      uniform vec3 uEmber;
      uniform vec3 uBrass;
      uniform vec3 uDeep;
      varying vec3 vObj;
      varying vec3 vWN;
      varying vec3 vWP;
      ${NOISE_GLSL}
      void main() {
        vec3 o = normalize(vObj);
        float warp = fbm3(o * 2.4 + vec3(1.7, 0.4, 4.2));
        float lat = o.y + 0.11 * (warp - 0.5);
        float bands = 0.5 + 0.5 * sin(lat * 23.0 + 2.0 * sin(lat * 8.0 + 1.3));
        bands = smoothstep(0.16, 0.84, bands);
        float fine = noise3(vec3(lat * 52.0, o.x * 1.1, o.z * 1.1) + warp * 1.2);
        float streak = noise3(vec3(lat * 15.0, o.x * 3.2 + warp, o.z * 3.2));

        vec3 albA = uDeep * 0.55;
        vec3 albB = mix(uAccent * 0.25, vec3(0.055, 0.105, 0.18), 0.62);
        vec3 alb = mix(albA, albB, bands);
        alb *= 0.72 + 0.38 * fine;
        alb = mix(alb, alb * 1.15 + uBrass * 0.08, streak * 0.35);

        // subtle pale equatorial belts
        float pale = smoothstep(0.66, 0.96, bands) * smoothstep(0.60, 0.12, abs(o.y));
        alb = mix(alb, mix(alb, uBrass * 0.40, 0.5), pale * 0.36);

        // warm storm, carried by the planet's rotation
        vec3 spotDir = normalize(vec3(0.66, -0.16, 0.60));
        float spot = smoothstep(0.34, 0.04, distance(o, spotDir));
        float swirl = 0.5 + 0.5 * sin(atan(o.z, o.x) * 5.0 + o.y * 26.0 + warp * 6.0);
        alb = mix(alb, mix(uEmber * 0.72, uBrass * 0.5, swirl * 0.5) * (0.68 + 0.34 * swirl), spot * 0.58);

        vec3 N = normalize(vWN);
        vec3 L = normalize(uSun);
        vec3 V = normalize(cameraPosition - vWP);
        float ndl = dot(N, L);
        float day = smoothstep(-0.16, 0.28, ndl);
        float lit = smoothstep(-0.08, 0.66, ndl);
        float night = 1.0 - smoothstep(-0.32, -0.01, ndl);

        vec3 col = alb * (0.08 + 1.18 * lit);
        // thin sunlit haze on the limb
        float limb = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        col += uAccent * limb * day * 0.18;
        // hot sunrise band riding the terminator
        float term = exp(-pow(ndl * 8.5, 2.0)) * day;
        col += uEmber * term * 0.17;
        // cool night fill so the night side still reads as a world
        col += alb * vec3(0.55, 0.74, 1.25) * night * 0.30;

        // ring shadow sweeping across the planet
        vec3 rn = normalize(uRingN);
        float denom = dot(L, rn);
        float tHit = -dot(vWP, rn) / (abs(denom) < 0.0001 ? 0.0001 : denom);
        if (tHit > 0.0) {
          vec3 hitP = vWP + L * tHit;
          float rr = length(hitP);
          float band = 0.55 + 0.45 * sin(rr * 18.0 + sin(rr * 6.0) * 2.2 + 0.8);
          band *= 0.55 + 0.45 * noise3(vec3(rr * 4.0, 1.7, 0.3));
          float mask = smoothstep(uRingIn, uRingIn + 0.30, rr) * (1.0 - smoothstep(uRingOut - 0.45, uRingOut, rr));
          col *= 1.0 - 0.62 * clamp(band, 0.0, 1.0) * mask;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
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
      ${NOISE_GLSL}
      void main() {
        float n1 = fbm3(vec3(vR * 9.0, 0.3, 0.7));
        float n2 = noise3(vec3(vR * 38.0, 1.7, 2.1));
        float fine = 0.5 + 0.5 * sin(vR * 170.0 + n2 * 2.0);
        float dens = smoothstep(0.0, 0.045, vR) * (1.0 - smoothstep(0.90, 1.0, vR));
        float gaps = smoothstep(0.24, 0.56, n1 + 0.34 * n2);
        gaps *= 1.0 - exp(-pow((vR - 0.42) * 40.0, 2.0));
        gaps *= 1.0 - exp(-pow((vR - 0.71) * 64.0, 2.0));
        float alpha = dens * gaps * (0.15 + 0.22 * fine);

        vec3 base = mix(uBrass * 0.62, uAccent * 0.52, smoothstep(0.34, 0.76, n2));
        base = mix(base, uEmber * 0.6, smoothstep(0.24, 0.0, vR) * 0.32);

        // planet shadow on the ring (soft penumbra)
        vec3 L = normalize(uSun);
        float along = dot(vWP, L);
        float perp = length(vWP - along * L);
        float shadow = 1.0 - (1.0 - smoothstep(${PLANET_R.toFixed(2)}, ${(PLANET_R * 1.12).toFixed(2)}, perp)) * smoothstep(0.0, -0.30, along) * 0.86;

        gl_FragColor = vec4(base * (0.92 + 0.30 * (1.0 - vR)), alpha * shadow);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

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
        float a = rim * (0.05 + 1.0 * pow(sun, 1.35)) * uIntensity;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side,
  });
}

interface Shell {
  group: THREE.Group;
  radius: number;
  lineMat: THREE.LineBasicMaterial;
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
  const lineMat = new THREE.LineBasicMaterial({
    color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lineMat));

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
      color: tickColor, transparent: true, opacity: .38,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })));
  }
  return { group, radius, lineMat };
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
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, sizeAttenuation: true, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  return points;
}

interface Bead {
  mesh: THREE.Mesh;
  halo: THREE.Sprite;
  trail: THREE.Line;
  trailPos: THREE.BufferAttribute;
  radius: number;
  phase: number;
  speed: number;
  dir: number;
  count: number;
  delta: number;
  y: number;
}

function makeTrail(count: number, color: number) {
  const positions = new Float32Array((count + 1) * 3);
  const colors = new Float32Array((count + 1) * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i <= count; i += 1) {
    const f = Math.pow(1 - i / count, 1.6);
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

export function buildNocturneOrb(glow: THREE.Texture, _star: THREE.Texture, accentHex: number): NocturneBuilt {
  const root = new THREE.Group();
  const accent = new THREE.Color(accentHex || PALETTE.accent);
  const ember = new THREE.Color(PALETTE.ember);
  const brass = new THREE.Color(PALETTE.brass);
  const violet = new THREE.Color(PALETTE.violet);
  const ice = new THREE.Color(PALETTE.ice);
  const deep = new THREE.Color(PALETTE.deep);

  // ---- depth: nebula sprites + parallax star layers (behind the world) ----
  const nebula = new THREE.Group();
  const nebA = glowSprite(glow, 0x5b4bff, 0.065, 19);
  nebA.position.set(-6, 3.0, -9);
  const nebB = glowSprite(glow, accentHex || PALETTE.accent, 0.055, 16);
  nebB.position.set(5, -1.5, -8);
  const nebC = glowSprite(glow, PALETTE.ember, 0.035, 12);
  nebC.position.set(4.5, 3.2, -7);
  nebula.add(nebA, nebB, nebC);
  root.add(nebula);

  const starsA = starLayer(430, 0xdbe7ff, 0.036, .72, 11, -16, 1.5);
  const starsB = starLayer(250, accentHex || PALETTE.accent, 0.05, .48, 23, -13, -2);
  const starsC = starLayer(170, PALETTE.brass, 0.044, .44, 37, -12, -3);
  root.add(starsA, starsB, starsC);

  // ---- world: tilted planet + rings ----
  const world = new THREE.Group();
  root.add(world);

  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_R, 96, 64),
    planetMaterial(accent, ember, brass, deep),
  );
  planet.rotation.z = -0.16;
  world.add(planet);

  // atmosphere shells (back-side outer glow + inner haze + warm chromatic rim)
  const atmoOuter = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_R * 1.075, 64, 48),
    atmosphereMaterial(accent.clone(), 3.2, 0.55, THREE.BackSide),
  );
  atmoOuter.renderOrder = 3;
  const atmoWarm = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_R * 1.04, 64, 48),
    atmosphereMaterial(ember.clone(), 5.4, 0.22, THREE.BackSide),
  );
  atmoWarm.renderOrder = 3;
  const atmoInner = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_R * 1.013, 64, 48),
    atmosphereMaterial(accent.clone().lerp(ice, .35), 3.8, 0.16, THREE.FrontSide),
  );
  atmoInner.renderOrder = 2;
  world.add(atmoOuter, atmoWarm, atmoInner);

  // rings live in their own tilted plane so the normal stays stable
  const tilt = new THREE.Group();
  tilt.rotation.set(0.44, 0.0, -0.20);
  world.add(tilt);
  const ringMat = ringMaterial(accent, brass, ember);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(RING_IN, RING_OUT, 192, 10),
    ringMat,
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 4;
  tilt.add(ring);

  // contact halo behind the whole object
  const halo = glowSprite(glow, accentHex || PALETTE.accent, 0.15, 8.4);
  halo.position.set(0, -0.2, -1.2);
  world.add(halo);

  // ---- orbit shells (inclined, ticked) ----
  const shells: Shell[] = [
    makeShell(2.52, [0.46, 0.00, 0.16], accentHex || PALETTE.accent, .36, 28, PALETTE.brass),
    makeShell(3.02, [0.26, 0.35, -0.22], PALETTE.brass, .32, 38, PALETTE.brass),
    makeShell(3.52, [0.56, -0.30, 0.26], accentHex || PALETTE.accent, .26, 0, PALETTE.brass),
    makeShell(4.02, [0.34, 0.22, -0.30], PALETTE.violet, .24, 44, PALETTE.brass),
  ];
  const outerShell = makeShell(4.42, [0.52, -0.10, 0.32], PALETTE.brass, .22, 60, PALETTE.brass);
  shells.push(outerShell);
  for (const shell of shells) root.add(shell.group);

  // ---- comet beads with light trails ----
  const beadSpecs = [
    { shell: 0, color: PALETTE.ember, size: .068, speed: .17, dir: 1, phase: .4, count: 16, delta: .055 },
    { shell: 1, color: accentHex || PALETTE.accent, size: .058, speed: .12, dir: -1, phase: 1.9, count: 14, delta: .048 },
    { shell: 2, color: PALETTE.brass, size: .055, speed: .095, dir: 1, phase: 3.1, count: 13, delta: .042 },
    { shell: 3, color: accentHex || PALETTE.accent, size: .058, speed: .075, dir: -1, phase: 4.4, count: 13, delta: .038 },
    { shell: 0, color: PALETTE.ice, size: .048, speed: .14, dir: -1, phase: 5.2, count: 11, delta: .046 },
    { shell: 4, color: PALETTE.brass, size: .05, speed: .055, dir: 1, phase: 2.6, count: 15, delta: .034 },
    { shell: 3, color: PALETTE.ember, size: .046, speed: .085, dir: 1, phase: 0.2, count: 12, delta: .04 },
  ];
  const beads: Bead[] = beadSpecs.map((spec) => {
    const shell = shells[spec.shell];
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(spec.size, 14, 10),
      new THREE.MeshBasicMaterial({ color: spec.color }),
    );
    const beadHalo = glowSprite(glow, spec.color, 0.5, spec.size * 9);
    mesh.add(beadHalo);
    const { line, attr } = makeTrail(spec.count, spec.color);
    shell.group.add(line, mesh);
    return {
      mesh, halo: beadHalo, trail: line, trailPos: attr,
      radius: shell.radius, phase: spec.phase, speed: spec.speed, dir: spec.dir,
      count: spec.count, delta: spec.delta, y: 0.02,
    };
  });

  // ---- update ----
  const ringN = new THREE.Vector3();
  const planetUniforms = planet.material instanceof THREE.ShaderMaterial ? planet.material.uniforms : null;
  const tmp = new THREE.Vector3();
  const q = new THREE.Quaternion();

  return {
    root,
    update: (time, _state) => {
      planet.rotation.y = 0.35 + time * 0.042;

      // ring normal in world space follows drag rotation of the root
      q.copy(root.quaternion).multiply(tilt.quaternion);
      ringN.set(0, 1, 0).applyQuaternion(q).normalize();
      if (planetUniforms) planetUniforms.uRingN.value.copy(ringN);

      beads.forEach((bead, index) => {
        const a = bead.phase + time * bead.speed * bead.dir;
        bead.mesh.position.set(Math.cos(a) * bead.radius, bead.y, Math.sin(a) * bead.radius);
        bead.mesh.scale.setScalar(1 + Math.sin(time * 2.2 + index) * 0.12);
        for (let k = 0; k <= bead.count; k += 1) {
          const ta = a - bead.dir * k * bead.delta;
          tmp.set(Math.cos(ta) * bead.radius, bead.y, Math.sin(ta) * bead.radius);
          bead.trailPos.setXYZ(k, tmp.x, tmp.y, tmp.z);
        }
        bead.trailPos.needsUpdate = true;
      });

      // slow depth drift
      starsA.rotation.y = time * 0.004;
      starsB.rotation.y = -time * 0.0026;
      starsC.rotation.y = time * 0.0018;
      nebA.material.opacity = 0.06 + Math.sin(time * 0.13) * 0.012;
      nebB.material.opacity = 0.05 + Math.sin(time * 0.11 + 1.4) * 0.01;
      halo.material.opacity = 0.14 + Math.sin(time * 0.6) * 0.018;
      halo.scale.setScalar(8.4 + Math.sin(time * 0.5) * 0.2);

      // subtle breathing rim
      const outerMat = atmoOuter.material as THREE.ShaderMaterial;
      outerMat.uniforms.uIntensity.value = 0.52 + Math.sin(time * 0.7) * 0.035;
    },
  };
}

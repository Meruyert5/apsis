import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export type FigureVariant =
  | "orb"
  | "dish"
  | "ascent"
  | "atlas"
  | "drift"
  | "prism"
  | "bloom"
  | "stack"
  | "horizon";

export type FigureMode = "planets" | "wireframe";

interface FigureState {
  active: number;
  count: number;
  cut: boolean;
  focus: number;
  motion: boolean;
}

interface Built {
  root: THREE.Group;
  update: (time: number, state: FigureState) => void;
  pickables?: THREE.Object3D[];
}

const BLUE = 0x7b86c9;
const WHITE = 0xf2eee4;

const VARIANT_ACCENT: Record<FigureVariant, number> = {
  orb: 0x7ce7ff,
  dish: 0x9ff0c8,
  ascent: 0xffb26b,
  atlas: 0xa78bfa,
  drift: 0xff9ecb,
  prism: 0x9ff0c8,
  bloom: 0xa78bfa,
  stack: 0xffb26b,
  horizon: 0xffb26b,
};

const BONE = 0xf2eee4;
const MINT = 0x9ff0c8;
const AMBER = 0xffb26b;
const VIOLET = 0xa78bfa;

/**
 * The wire pass is tinted to the view accent: `base` for structure, `pale` for
 * changed/active lines and `hot` for the highlight that used to be bone.
 */
function wirePalette(accent: number) {
  const base = new THREE.Color(accent);
  return {
    base: accent,
    pale: base.clone().lerp(new THREE.Color(BONE), 0.36).getHex(),
    hot: base.clone().lerp(new THREE.Color(BONE), 0.6).getHex(),
  };
}

function wire(color = WHITE, opacity = 0.68) {
  return new THREE.MeshBasicMaterial({
    color, wireframe: true, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
}

function basic(color = WHITE, opacity = 0.9) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
}

function line(points: THREE.Vector3[], color = WHITE, opacity = 0.7) {
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({
      color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
}

function glowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.2, "rgba(210,220,255,.6)");
    gradient.addColorStop(0.55, "rgba(26,26,255,.18)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function starTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.translate(64, 64);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const radius = i % 2 === 0 ? 52 : 8;
      const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      else ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function dustTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.32, "rgba(232,240,255,.62)");
    gradient.addColorStop(1, "rgba(190,212,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function seeded(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildStarfield(texture: THREE.Texture, seed: number, accent: number) {
  const random = seeded(seed);
  const count = 680;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const warm = new THREE.Color(0xf4eede);
  const cool = new THREE.Color(0xb9cfff);
  const accentColor = new THREE.Color(accent);
  const tint = new THREE.Color();
  for (let index = 0; index < count; index += 1) {
    const radius = 26 + random() * 26;
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    const spread = Math.sin(phi);
    positions[index * 3] = radius * spread * Math.cos(theta);
    positions[index * 3 + 1] = radius * Math.cos(phi);
    positions[index * 3 + 2] = radius * spread * Math.sin(theta);
    const pick = random();
    tint.copy(pick < 0.62 ? cool : pick < 0.88 ? warm : accentColor);
    const brightness = 0.32 + random() * 0.58;
    colors[index * 3] = tint.r * brightness;
    colors[index * 3 + 1] = tint.g * brightness;
    colors[index * 3 + 2] = tint.b * brightness;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 0.2,
    map: texture,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    fog: false,
  });
  const points = new THREE.Points(geometry, material);
  points.renderOrder = -2;
  points.frustumCulled = false;
  return points;
}

function sprite(map: THREE.Texture, color: number, opacity: number, scale: number) {
  const item = new THREE.Sprite(new THREE.SpriteMaterial({
    map, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  item.scale.set(scale, scale, 1);
  return item;
}

function numberSprite(value: number, accent: number) {
  const size = 96;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(8, 9, 11, .78)";
    ctx.beginPath();
    ctx.arc(48, 48, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#" + accent.toString(16).padStart(6, "0");
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(48, 48, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#f4efe3";
    ctx.font = '500 38px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(value), 48, 50);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const item = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, transparent: true, depthWrite: false,
  }));
  item.scale.set(0.42, 0.42, 1);
  return item;
}

function hitSphere(radius: number, index: number) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 8, 6),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    }),
  );
  mesh.userData.index = index;
  return mesh;
}

/* ---------------------------------------------------------------- orb */
function buildOrb(glow: THREE.Texture, star: THREE.Texture, accent: number): Built {
  const palette = wirePalette(accent);
  const root = new THREE.Group();
  root.rotation.x = 0.12;
  const uniforms = { uTime: { value: 0 } };

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.72, 96, 64),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vPos;
        void main() {
          vec3 n = normalize(vNormal);
          float fresnel = pow(1.0 - abs(n.z), 2.2);
          float swirl = sin(vPos.y * 7.4 + sin(vPos.x * 2.6 + uTime * 0.32) * 2.4 + vPos.z * 4.2 + uTime * 0.12);
          float band = smoothstep(-0.35, 0.8, swirl);
          vec3 deep = vec3(0.004, 0.004, 0.045);
          vec3 cobalt = vec3(0.10, 0.10, 1.0);
          vec3 ice = vec3(0.86, 0.90, 1.0);
          vec3 col = mix(deep, cobalt, 0.18 + band * 0.56);
          col = mix(col, ice, fresnel * 0.5);
          float spec = pow(max(dot(n, normalize(vec3(0.45, 0.7, 0.8))), 0.0), 28.0);
          col += ice * spec * 0.4;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  root.add(core);

  root.add(new THREE.Mesh(new THREE.SphereGeometry(2.36, 32, 22), wire(palette.base, 0.34)));
  root.add(new THREE.Mesh(new THREE.SphereGeometry(2.58, 16, 12), wire(palette.hot, 0.08)));

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.08, 64, 48),
    new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vN = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float rim = pow(1.0 - abs(dot(vN, vV)), 2.4);
          gl_FragColor = vec4(vec3(0.14, 0.2, 1.0), rim * 0.62);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
    }),
  );
  root.add(atmosphere);

  const equator = new THREE.Mesh(new THREE.TorusGeometry(2.52, 0.006, 6, 180), basic(palette.hot, 0.22));
  equator.rotation.x = 1.18;
  equator.rotation.z = -0.2;
  root.add(equator);

  const orbitPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 180; i += 1) {
    const angle = (i / 180) * Math.PI * 2;
    orbitPoints.push(new THREE.Vector3(
      Math.cos(angle) * 3.0,
      Math.sin(angle * 2) * 0.46,
      Math.sin(angle) * 2.55,
    ));
  }
  const orbit = new THREE.CatmullRomCurve3(orbitPoints, true);
  root.add(new THREE.Mesh(
    new THREE.TubeGeometry(orbit, 200, 0.012, 6, true),
    basic(palette.hot, 0.68),
  ));

  const orbitNodes: THREE.Mesh[] = [];
  const orbitHalos: THREE.Sprite[] = [];
  for (let i = 0; i < 7; i += 1) {
    const point = orbit.getPointAt(i / 7);
    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(i === 6 ? 0.1 : 0.065, 0),
      basic(i === 6 ? palette.base : palette.hot, i === 6 ? 1 : 0.9),
    );
    node.position.copy(point);
    root.add(node);
    orbitNodes.push(node);
    const halo = sprite(glow, i === 6 ? palette.base : palette.hot, 0.28, 0.8);
    halo.position.copy(point);
    root.add(halo);
    orbitHalos.push(halo);
  }

  const comet = sprite(glow, palette.hot, 0.9, 1.2);
  const cometTrail = sprite(glow, palette.base, 0.5, 2.6);
  root.add(comet, cometTrail);

  const dustCount = 400;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    const y = 1 - (i / (dustCount - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = i * 2.399963;
    const distance = 2.52 + Math.random() * 0.72;
    dustPositions[i * 3] = Math.cos(theta) * radius * distance;
    dustPositions[i * 3 + 1] = y * distance;
    dustPositions[i * 3 + 2] = Math.sin(theta) * radius * distance;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: palette.base, size: 0.02, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  root.add(dust);

  const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 12), wire(palette.base, 0.15));
  ghost.position.set(-3.25, 2.15, -2.5);
  root.add(ghost);

  const polar = new THREE.PolarGridHelper(4.2, 8, 4, 64, palette.base, palette.base);
  const polarMaterial = polar.material as THREE.LineBasicMaterial;
  polarMaterial.transparent = true;
  polarMaterial.opacity = 0.1;
  polar.position.y = -2.6;
  root.add(polar);

  const coreGlow = sprite(glow, palette.base, 0.55, 4.2);
  root.add(coreGlow);
  [ [-2.9, 2.1, 1.0, 0.55], [2.9, -1.7, 0.8, 0.4] ].forEach(([x, y, z, scale]) => {
    const item = sprite(star, palette.hot, 0.9, scale);
    item.position.set(x, y, z);
    root.add(item);
  });

  return {
    root,
    update: (time) => {
      uniforms.uTime.value = time;
      core.rotation.y = time * 0.08;
      coreGlow.material.opacity = 0.42 + Math.sin(time * 1.2) * 0.1;
      dust.rotation.y = time * 0.05;
      equator.rotation.y = time * 0.1;
      orbitNodes.forEach((node, index) => {
        const pulse = 1 + Math.sin(time * 2 + index) * 0.22;
        node.scale.setScalar(pulse);
        const halo = orbitHalos[index];
        halo.scale.setScalar(0.65 + Math.sin(time * 2 + index) * 0.15);
        (halo.material as THREE.SpriteMaterial).opacity = 0.18 + Math.sin(time * 2 + index) * 0.08;
      });
      const orbitT = (time * 0.075) % 1;
      comet.position.copy(orbit.getPointAt(orbitT));
      cometTrail.position.copy(orbit.getPointAt((orbitT + 0.988) % 1));
      comet.material.opacity = 0.8 + Math.sin(time * 3) * 0.15;
      cometTrail.material.opacity = 0.32 + Math.sin(time * 3) * 0.08;
    },
  };
}

/* ---------------------------------------------------------------- dish */
function buildDish(glow: THREE.Texture, accent: number): Built {
  const palette = wirePalette(accent);
  const root = new THREE.Group();
  root.rotation.x = 0.22;

  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i += 1) {
    const t = i / 20;
    profile.push(new THREE.Vector2(0.16 + t * 2.45, t * t * 0.92));
  }
  const lathe = new THREE.LatheGeometry(profile, 72);
  const dish = new THREE.Mesh(lathe, wire(palette.base, 0.26));
  dish.position.y = -0.46;
  root.add(dish);

  const skin = new THREE.Mesh(lathe, new THREE.MeshBasicMaterial({
    color: palette.base,
    transparent: true,
    opacity: 0.035,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  skin.position.y = -0.46;
  root.add(skin);

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 1.05, 12), wire(palette.base, 0.35));
  stand.position.y = -1.0;
  root.add(stand);
  const base = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.02, 6, 64), basic(palette.base, 0.4));
  base.rotation.x = Math.PI / 2;
  base.position.y = -1.5;
  root.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.61, 0.022, 8, 180), basic(palette.hot, 0.8));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.46;
  root.add(rim);

  for (let i = 1; i <= 3; i += 1) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry((i / 3.6) * 2.3, 0.01, 6, 140),
      basic(palette.base, 0.34),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.46 - i * 0.13 - i * i * 0.02;
    root.add(ring);
  }

  const feedLine = line([
    new THREE.Vector3(0, 0.5, 0),
    new THREE.Vector3(0, 2.2, 0),
  ], palette.hot, 0.8);
  root.add(feedLine);
  const feed = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), basic(palette.hot, 1));
  feed.position.y = 2.2;
  root.add(feed);
  const feedGlow = sprite(glow, palette.base, 0.55, 1.4);
  feedGlow.position.y = 2.2;
  root.add(feedGlow);

  const sweep = new THREE.Group();
  sweep.add(line([
    new THREE.Vector3(0, 0.48, 0),
    new THREE.Vector3(2.45, 0.48, 0),
  ], palette.hot, 0.6));
  const wedge = new THREE.Mesh(
    new THREE.CircleGeometry(2.45, 36, 0, 0.26),
    new THREE.MeshBasicMaterial({
      color: palette.base, transparent: true, opacity: 0.18, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  wedge.rotation.x = -Math.PI / 2;
  wedge.position.y = 0.48;
  sweep.add(wedge);
  root.add(sweep);

  const contacts: THREE.Mesh[] = [];
  for (let i = 0; i < 28; i += 1) {
    const angle = i * 2.399;
    const radius = 0.55 + (i % 8) * 0.24;
    const dot = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.05, 0),
      basic(i % 5 === 0 ? palette.base : palette.hot, 0.8),
    );
    dot.position.set(Math.cos(angle) * radius, 0.9 + (i % 5) * 0.14, Math.sin(angle) * radius);
    root.add(dot);
    contacts.push(dot);
  }

  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.01, 6, 180), basic(palette.base, 0.3));
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = -1.5;
  root.add(floorRing);

  return {
    root,
    update: (time) => {
      sweep.rotation.y = time * 0.85;
      feedGlow.material.opacity = 0.65 + Math.sin(time * 2.2) * 0.2;
      contacts.forEach((dot, index) => {
        const pulse = 0.5 + Math.sin(time * 1.8 + index * 0.7) * 0.5;
        dot.scale.setScalar(0.7 + pulse * 0.7);
        (dot.material as THREE.MeshBasicMaterial).opacity = 0.25 + pulse * 0.75;
      });
      dish.rotation.z = Math.sin(time * 0.2) * 0.025;
      skin.rotation.z = dish.rotation.z;
    },
  };
}

/* ---------------------------------------------------------------- ascent */
function buildAscent(glow: THREE.Texture, accent: number): Built {
  const palette = wirePalette(accent);
  const root = new THREE.Group();
  root.rotation.x = 0.05;
  root.position.set(0.12, -0.05, 0);

  const nodeCount = 8;
  const nodes: THREE.Mesh[] = [];
  const halos: THREE.Sprite[] = [];
  const gates: THREE.Group[] = [];
  const gateMats: THREE.MeshBasicMaterial[][] = [];
  const platforms: THREE.Group[] = [];
  const platformMats: THREE.MeshBasicMaterial[][] = [];
  const beams: THREE.Mesh[] = [];
  const beamMats: THREE.MeshBasicMaterial[] = [];
  const segments: { core: THREE.Mesh; halo: THREE.Mesh }[] = [];
  const segmentMats: { core: THREE.MeshBasicMaterial; halo: THREE.MeshBasicMaterial }[] = [];
  const pickables: THREE.Object3D[] = [];
  const hits: THREE.Mesh[] = [];
  const sparks: THREE.Sprite[] = [];

  for (let i = 0; i < nodeCount; i += 1) {
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), wire(palette.base, 0.6));
    node.userData.index = i;
    root.add(node);
    nodes.push(node);
    const hit = hitSphere(0.42, i);
    root.add(hit);
    hits.push(hit);
    pickables.push(hit);

    const halo = sprite(glow, palette.hot, 0, 1.1);
    root.add(halo);
    halos.push(halo);

    const gate = new THREE.Group();
    const outerMat = basic(palette.base, 0.2);
    const innerMat = basic(palette.base, 0.1);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.008, 6, 72), outerMat);
    outer.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.004, 4, 56), innerMat);
    inner.rotation.x = Math.PI / 2;
    gate.add(outer, inner);
    root.add(gate);
    gates.push(gate);
    gateMats.push([outerMat, innerMat]);

    const platform = new THREE.Group();
    const discMat = new THREE.MeshBasicMaterial({
      color: palette.base, transparent: true, opacity: 0.1, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 6), discMat);
    const plateMat = wire(palette.base, 0.5);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 6), plateMat);
    const rimMat = basic(palette.base, 0.35);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.005, 4, 48), rimMat);
    rim.rotation.x = Math.PI / 2;
    platform.add(disc, plate, rim);
    platform.rotation.x = -0.22;
    root.add(platform);
    platforms.push(platform);
    platformMats.push([discMat, plateMat, rimMat]);

    const beamMat = basic(palette.hot, 0);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 5), beamMat);
    root.add(beam);
    beams.push(beam);
    beamMats.push(beamMat);
  }

  for (let i = 0; i < nodeCount - 1; i += 1) {
    const coreMat = basic(palette.base, 0.35);
    const haloMat = basic(palette.base, 0.04);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1, 8), coreMat);
    const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8), haloMat);
    root.add(core, halo);
    segments.push({ core, halo });
    segmentMats.push({ core: coreMat, halo: haloMat });
  }

  [2.55, 3.3].forEach((radius) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.006, 4, 120), basic(palette.base, 0.07));
    ring.position.z = -1.4;
    ring.scale.y = 1.2;
    root.add(ring);
  });

  for (let i = 0; i < nodeCount; i += 1) {
    const y = -2.05 + (i / (nodeCount - 1)) * 4.0;
    root.add(line([
      new THREE.Vector3(-2.62, y, 0),
      new THREE.Vector3(-2.34, y, 0),
    ], palette.base, 0.16));
    root.add(line([
      new THREE.Vector3(2.62, y, 0),
      new THREE.Vector3(2.4, y, 0),
    ], palette.base, 0.08));
  }
  root.add(line([
    new THREE.Vector3(2.74, -2.15, 0),
    new THREE.Vector3(2.74, 2.15, 0),
  ], palette.base, 0.08));
  root.add(line([
    new THREE.Vector3(0, -2.3, 0),
    new THREE.Vector3(0, 2.3, 0),
  ], palette.base, 0.09));

  const contextItems: { star: THREE.Mesh; link: THREE.Line }[] = [];
  for (let i = 0; i < 16; i += 1) {
    const angle = i * 2.399 + 0.6;
    const radius = 2.45 + (i % 4) * 0.35;
    const y = -1.95 + ((i * 0.618) % 1) * 3.85;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(i % 5 === 0 ? 0.095 : 0.06, 0),
      basic(palette.base, 0.35),
    );
    star.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius * 0.72);
    root.add(star);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
    const link = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({
        color: palette.base, transparent: true, opacity: 0.05,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    root.add(link);
    contextItems.push({ star, link });
  }

  const floor = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 3.2, 64),
    new THREE.MeshBasicMaterial({
      color: palette.base, transparent: true, opacity: 0.05, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.45;
  root.add(floor);

  const stage = new THREE.PolarGridHelper(3.3, 8, 3, 48, palette.base, palette.base);
  const stageMaterial = stage.material as THREE.LineBasicMaterial;
  stageMaterial.transparent = true;
  stageMaterial.opacity = 0.09;
  stage.position.y = -2.45;
  root.add(stage);

  const beacon = new THREE.Group();
  const beaconMat = basic(palette.hot, 0);
  const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 5), beaconMat);
  beaconBeam.position.y = 0.4;
  const beaconRingMat = basic(palette.hot, 0);
  const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.006, 4, 48), beaconRingMat);
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.y = 0.8;
  const beaconStar = sprite(glow, palette.hot, 0, 1.5);
  beaconStar.position.y = 0.8;
  beacon.add(beaconBeam, beaconRing, beaconStar);
  root.add(beacon);

  const cutGroup = new THREE.Group();
  const cutA = line([new THREE.Vector3(-0.18, -0.18, 0), new THREE.Vector3(0.18, 0.18, 0)], palette.hot, 1);
  const cutB = line([new THREE.Vector3(0.18, -0.18, 0), new THREE.Vector3(-0.18, 0.18, 0)], palette.hot, 1);
  cutGroup.add(cutA, cutB);
  cutGroup.visible = false;
  root.add(cutGroup);

  const travelPulse = sprite(glow, palette.hot, 0, 0.75);
  const travelTrail = sprite(glow, palette.base, 0, 1.35);
  root.add(travelPulse, travelTrail);
  for (let i = 0; i < 6; i += 1) {
    const spark = sprite(glow, palette.hot, 0, 0.28);
    root.add(spark);
    sparks.push(spark);
  }

  const shockRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  for (let i = 0; i < 3; i += 1) {
    const mat = basic(palette.hot, 0);
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.007, 4, 48), mat);
    mesh.rotation.x = Math.PI / 2;
    root.add(mesh);
    shockRings.push({ mesh, mat });
  }

  const positions: THREE.Vector3[] = [];

  return {
    root,
    pickables,
    update: (time, state) => {
      const count = Math.max(2, Math.min(nodeCount, state.count));
      const active = Math.max(0, Math.min(count - 1, state.active));
      positions.length = 0;

      for (let i = 0; i < count; i += 1) {
        const u = i / (count - 1);
        const angle = -0.35 + u * Math.PI * 2 * 0.72;
        const radius = 1.9 - u * 0.18;
        const point = new THREE.Vector3(
          Math.cos(angle) * radius,
          -2.0 + u * 4.0,
          Math.sin(angle) * radius * 0.8,
        );
        positions.push(point);
        const isActive = i === active && !state.cut;
        const isVisited = i < active;
        const isTarget = i === count - 1;

        const node = nodes[i];
        node.visible = true;
        node.position.copy(point);
        node.position.y += Math.sin(time * 2 + i * 0.9) * 0.025;
        hits[i].visible = true;
        hits[i].position.copy(point);
        const material = node.material as THREE.MeshBasicMaterial;
        material.color.setHex(isActive ? palette.pale : isTarget ? palette.hot : palette.base);
        material.opacity = state.cut ? 0.32 : isActive ? 1 : isVisited ? 0.9 : 0.45;
        node.scale.setScalar(
          isActive ? 1.35 + Math.sin(time * 3) * 0.08 : isTarget ? 1.2 : isVisited ? 1.02 : 0.85,
        );
        node.rotation.y = time * (isActive ? 1.4 : 0.4) + i;

        const halo = halos[i];
        halo.visible = true;
        halo.position.copy(point);
        (halo.material as THREE.SpriteMaterial).opacity = state.cut
          ? 0.02
          : isActive ? 0.08 : isTarget ? 0.06 : isVisited ? 0.03 : 0.018;
        halo.scale.setScalar(
          isActive ? 0.4 + Math.sin(time * 3) * 0.04 : isTarget ? 0.4 : isVisited ? 0.34 : 0.3,
        );

        const gate = gates[i];
        gate.visible = true;
        gate.position.copy(point);
        gate.rotation.z = time * (isActive ? 0.45 : 0.08) + i * 0.4;
        gate.scale.setScalar(isActive ? 1.08 + Math.sin(time * 2.4) * 0.04 : 1);
        const gateColor = isActive || isTarget ? palette.hot : palette.base;
        const [gateOuter, gateInner] = gateMats[i];
        gateOuter.color.setHex(gateColor);
        gateInner.color.setHex(gateColor);
        gateOuter.opacity = state.cut ? 0.08 : isActive ? 0.6 : isTarget ? 0.5 : isVisited ? 0.4 : 0.16;
        gateInner.opacity = state.cut ? 0.04 : isActive ? 0.3 : isVisited ? 0.2 : 0.08;

        const platform = platforms[i];
        platform.visible = true;
        platform.position.set(point.x, point.y - 0.3, point.z);
        platform.rotation.y = time * 0.12 + i * 0.5;
        platform.scale.setScalar(isActive ? 1.15 + Math.sin(time * 2.4) * 0.05 : 1);
        const [discMat, plateMat, rimMat] = platformMats[i];
        const platformColor = isActive ? palette.hot : isTarget ? palette.hot : palette.base;
        discMat.color.setHex(platformColor);
        plateMat.color.setHex(platformColor);
        rimMat.color.setHex(platformColor);
        discMat.opacity = state.cut ? 0.03 : isActive ? 0.22 : isVisited ? 0.12 : 0.07;
        plateMat.opacity = state.cut ? 0.12 : isActive ? 0.9 : isVisited ? 0.5 : 0.28;
        rimMat.opacity = state.cut ? 0.1 : isActive ? 0.95 : isVisited ? 0.4 : 0.2;

        const beam = beams[i];
        beam.visible = true;
        beam.position.set(point.x, point.y - 0.15, point.z);
        beam.scale.set(1, 0.3, 1);
        beamMats[i].color.setHex(isActive ? palette.hot : palette.base);
        beamMats[i].opacity = state.cut ? 0.06 : isActive ? 0.75 : isVisited ? 0.2 : 0.07;
      }

      for (let i = count; i < nodeCount; i += 1) {
        nodes[i].visible = false;
        halos[i].visible = false;
        gates[i].visible = false;
        platforms[i].visible = false;
        beams[i].visible = false;
        hits[i].visible = false;
      }

      for (let i = 0; i < nodeCount - 1; i += 1) {
        const { core, halo } = segments[i];
        if (i >= count - 1) {
          core.visible = false;
          halo.visible = false;
          continue;
        }
        const cutHere = state.cut && i === count - 2;
        core.visible = !cutHere;
        halo.visible = !cutHere;
        if (cutHere) continue;

        const start = positions[i];
        const end = positions[i + 1];
        const direction = end.clone().sub(start);
        const length = direction.length();
        const middle = start.clone().add(end).multiplyScalar(0.5);
        const rotation = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          direction.clone().normalize(),
        );
        for (const part of [core, halo]) {
          part.position.copy(middle);
          part.quaternion.copy(rotation);
          part.scale.set(1, Math.max(0.001, length), 1);
        }
        const mats = segmentMats[i];
        if (i < active) {
          mats.core.color.setHex(palette.base);
          mats.core.opacity = 0.9;
        } else if (i === active) {
          mats.core.color.setHex(palette.hot);
          mats.core.opacity = 1;
        } else {
          mats.core.color.setHex(palette.base);
          mats.core.opacity = 0.25;
        }
        mats.halo.color.copy(mats.core.color);
        mats.halo.opacity = mats.core.opacity * 0.12;
      }

      if (!state.cut && active < count - 1) {
        const progress = (time * 0.9) % 1;
        const from = positions[active];
        const to = positions[active + 1];
        travelPulse.visible = true;
        travelPulse.position.copy(from).lerp(to, progress);
        (travelPulse.material as THREE.SpriteMaterial).opacity = 0.4;
        travelPulse.scale.setScalar(0.34 + Math.sin(time * 9) * 0.03);
        travelTrail.visible = true;
        travelTrail.position.copy(from).lerp(to, Math.max(0, progress - 0.12));
        (travelTrail.material as THREE.SpriteMaterial).opacity = 0.12;
        travelTrail.scale.setScalar(0.5);
      } else {
        travelPulse.visible = false;
        travelTrail.visible = false;
      }

      const activeNode = nodes[active];
      sparks.forEach((spark, index) => {
        if (state.cut) {
          spark.visible = false;
          return;
        }
        const angle = time * 1.6 + (index / sparks.length) * Math.PI * 2;
        const radius = 0.34 + (index % 2) * 0.1;
        spark.visible = true;
        spark.position.set(
          activeNode.position.x + Math.cos(angle) * radius,
          activeNode.position.y + Math.sin(time * 2.4 + index) * 0.16,
          activeNode.position.z + Math.sin(angle) * radius,
        );
        (spark.material as THREE.SpriteMaterial).opacity = 0.22 + Math.sin(time * 3 + index) * 0.08;
        spark.scale.setScalar(0.12 + (index % 3) * 0.025);
      });

      const activePoint = positions[active];
      shockRings.forEach(({ mesh, mat }, index) => {
        if (state.cut) {
          mat.opacity = 0;
          return;
        }
        const phase = (time * 0.55 + index / shockRings.length) % 1;
        mesh.position.set(activePoint.x, activePoint.y - 0.28, activePoint.z);
        mesh.scale.setScalar(0.4 + phase * 1.5);
        mat.opacity = (1 - phase) * 0.075;
      });

      contextItems.forEach((item, index) => {
        const anchor = positions[index % count];
        const attribute = item.link.geometry.getAttribute("position") as THREE.BufferAttribute;
        attribute.setXYZ(0, item.star.position.x, item.star.position.y, item.star.position.z);
        attribute.setXYZ(1, anchor.x, anchor.y, anchor.z);
        attribute.needsUpdate = true;
        (item.star.material as THREE.MeshBasicMaterial).opacity =
          0.2 + Math.sin(time * 0.5 + index * 1.3) * 0.09;
        (item.link.material as THREE.LineBasicMaterial).opacity =
          0.04 + Math.sin(time * 0.4 + index) * 0.02;
      });

      const targetPoint = positions[count - 1];
      beacon.visible = true;
      beacon.position.copy(targetPoint);
      const reached = active >= count - 1;
      const beaconAlpha = state.cut ? 0.12 : reached ? 0.8 : 0.24;
      beaconMat.opacity = beaconAlpha * 0.4;
      beaconRingMat.opacity = beaconAlpha * 0.55;
      beaconRing.rotation.z = time * 0.5;
      beaconRing.scale.setScalar(1 + Math.sin(time * 1.6) * 0.08);
      (beaconStar.material as THREE.SpriteMaterial).opacity = beaconAlpha * 0.45;
      beaconStar.scale.setScalar(reached ? 0.7 + Math.sin(time * 3) * 0.06 : 0.55);

      cutGroup.visible = state.cut;
      if (count > 1) {
        cutGroup.position.copy(positions[count - 2]).lerp(positions[count - 1], 0.55);
        cutGroup.rotation.z = Math.sin(time * 0.6) * 0.08;
      }
    },
  };
}

/* ---------------------------------------------------------------- atlas */
function buildAtlas(glow: THREE.Texture, accent: number): Built {
  const palette = wirePalette(accent);
  const root = new THREE.Group();
  root.rotation.x = 0.18;

  const pickables: THREE.Object3D[] = [];
  const nodes: THREE.Mesh[] = [];
  const nodeHalos: THREE.Sprite[] = [];
  const count = 16;

  for (let i = 0; i < count; i += 1) {
    const angle = i * 2.399 + 0.3;
    const radius = 0.9 + (i % 8) * 0.34;
    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(i % 4 === 0 ? 0.22 : 0.17, 0),
      basic(i % 4 === 0 ? palette.hot : palette.base, 0.9),
    );
    node.position.set(
      Math.cos(angle) * radius,
      Math.sin(i * 1.7) * 0.46,
      Math.sin(angle) * radius,
    );
    node.userData.index = i;
    root.add(node);
    nodes.push(node);
    const hit = hitSphere(0.38, i);
    hit.position.copy(node.position);
    root.add(hit);
    pickables.push(hit);
    const halo = sprite(glow, i % 4 === 0 ? palette.hot : palette.base, 0.2, 0.75);
    halo.position.copy(node.position);
    root.add(halo);
    nodeHalos.push(halo);
  }

  const orbiting: THREE.Mesh[] = [];
  for (let i = 0; i < count; i += 1) {
    if (i % 4 !== 0) continue;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.006, 5, 48), basic(palette.hot, 0.35));
    ring.position.copy(nodes[i].position);
    ring.rotation.set(1.1 + i * 0.22, i * 0.7, i * 0.35);
    root.add(ring);
    orbiting.push(ring);
  }

  for (let i = 0; i < count; i += 1) {
    const node = nodes[i];
    const base = new THREE.Vector3(node.position.x, -1.05, node.position.z);
    root.add(line([
      base.clone(),
      new THREE.Vector3(node.position.x, node.position.y, node.position.z),
    ], palette.base, 0.13));
    const dot = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), basic(palette.base, 0.5));
    dot.position.copy(base);
    root.add(dot);
  }

  const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), wire(palette.base, 0.55));
  root.add(nucleus);
  const nucleusGlow = sprite(glow, palette.base, 0.16, 2.2);
  root.add(nucleusGlow);

  const nebula = sprite(glow, palette.base, 0.14, 8);
  nebula.position.set(0, 0.2, -2.4);
  root.add(nebula);

  const motes: THREE.Sprite[] = [];
  for (let i = 0; i < 3; i += 1) {
    const mote = sprite(glow, i === 1 ? palette.hot : palette.base, 0.3, 0.5);
    root.add(mote);
    motes.push(mote);
  }

  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.005, 4, 180), basic(palette.hot, 0.1));
  orbitRing.rotation.x = Math.PI / 2;
  orbitRing.position.y = -0.95;
  root.add(orbitRing);

  const orbitRing2 = new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.004, 4, 180), basic(palette.base, 0.12));
  orbitRing2.rotation.x = 1.42;
  root.add(orbitRing2);

  const orbitPulse = sprite(glow, palette.hot, 0.35, 0.7);
  root.add(orbitPulse);
  const orbitPulse2 = sprite(glow, palette.base, 0.3, 0.9);
  root.add(orbitPulse2);

  const arc = (a: THREE.Vector3, b: THREE.Vector3, color: number, opacity: number) => {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.multiplyScalar(1.18);
    mid.y += 0.1;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    return new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.011, 4, false),
      basic(color, opacity),
    );
  };

  for (let i = 0; i < count; i += 1) {
    const next = nodes[(i + 1) % count];
    const chord = nodes[(i + 5) % count];
    root.add(arc(nodes[i].position.clone(), next.position.clone(), palette.base, 0.28));
    if (i % 2 === 0) {
      root.add(arc(nodes[i].position.clone(), chord.position.clone(), palette.hot, 0.1));
    }
  }

  const dustCount = 260;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.4 + Math.random() * 2.6;
    dustPositions[i * 3] = Math.cos(angle) * radius;
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 0.8;
    dustPositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  root.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: palette.base, size: 0.018, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })));

  const grid = new THREE.PolarGridHelper(4.0, 8, 4, 64, palette.base, palette.base);
  const gridMaterial = grid.material as THREE.LineBasicMaterial;
  gridMaterial.transparent = true;
  gridMaterial.opacity = 0.12;
  grid.position.y = -1.1;
  root.add(grid);

  const focusRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.01, 6, 64), basic(palette.hot, 0.9));
  focusRing.rotation.x = Math.PI / 2;
  root.add(focusRing);

  const focusRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.006, 5, 56), basic(palette.base, 0.45));
  focusRing2.rotation.x = 1.2;
  root.add(focusRing2);

  const focusBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 5), basic(palette.hot, 0.35));
  root.add(focusBeam);

  const focusGlow = sprite(glow, palette.base, 0.2, 1.0);
  root.add(focusGlow);

  const centerGlow = sprite(glow, palette.base, 0.14, 4.2);
  centerGlow.position.y = -0.2;
  root.add(centerGlow);

  return {
    root,
    pickables,
    update: (time, state) => {
      const focus = Math.max(0, Math.min(count - 1, state.focus));
      centerGlow.material.opacity = 0.1 + Math.sin(time * 0.8) * 0.04;
      nebula.material.opacity = 0.1 + Math.sin(time * 0.45) * 0.03;
      nodes.forEach((node, index) => {
        const pulse = 1 + Math.sin(time * 1.6 + index * 0.8) * 0.16;
        node.scale.setScalar(index === focus ? 1.9 + Math.sin(time * 2.4) * 0.1 : pulse);
        const material = node.material as THREE.MeshBasicMaterial;
        material.opacity = index === focus ? 1 : 0.75 + Math.sin(time * 1.2 + index) * 0.2;
        const halo = nodeHalos[index];
        halo.position.copy(node.position);
        halo.scale.setScalar(index === focus ? 1.15 : 0.55 + Math.sin(time * 1.6 + index) * 0.1);
        (halo.material as THREE.SpriteMaterial).opacity = index === focus ? 0.28 : 0.07 + Math.sin(time * 1.6 + index) * 0.03;
      });
      const focusNode = nodes[focus];
      focusRing.position.copy(focusNode.position);
      focusRing.rotation.z = time * 0.4;
      focusRing2.position.copy(focusNode.position);
      focusRing2.rotation.y = time * 0.5;
      focusRing2.rotation.z = -time * 0.3;
      focusGlow.position.copy(focusNode.position);
      focusGlow.material.opacity = 0.24 + Math.sin(time * 2) * 0.09;
      const beamHeight = Math.max(0.001, focusNode.position.y + 1.05);
      focusBeam.position.set(
        focusNode.position.x,
        focusNode.position.y - beamHeight / 2,
        focusNode.position.z,
      );
      focusBeam.scale.set(1, beamHeight, 1);
      focusBeam.material.opacity = 0.28 + Math.sin(time * 1.6) * 0.1;
      nucleus.rotation.y = time * 0.28;
      nucleus.rotation.x = Math.sin(time * 0.2) * 0.35;
      nucleusGlow.material.opacity = 0.2 + Math.sin(time * 1.1) * 0.06;
      orbiting.forEach((ring, index) => {
        ring.rotation.y = time * (0.18 + index * 0.02) + index * 1.3;
        ring.rotation.z = time * 0.09 + index * 0.6;
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(time * 1.4 + index) * 0.08;
      });
      motes.forEach((mote, index) => {
        const angle = time * (0.2 + index * 0.06) + index * 2.2;
        const radius = 1.35 + index * 0.62;
        mote.position.set(
          Math.cos(angle) * radius,
          0.36 + Math.sin(time * 0.6 + index * 1.7) * 0.24,
          Math.sin(angle) * radius,
        );
        (mote.material as THREE.SpriteMaterial).opacity = 0.2 + Math.sin(time * 0.9 + index) * 0.08;
      });
      const orbitAngle = time * 0.32;
      orbitPulse.position.set(Math.cos(orbitAngle) * 3.65, -0.9, Math.sin(orbitAngle) * 3.65);
      (orbitPulse.material as THREE.SpriteMaterial).opacity = 0.22 + Math.sin(time * 2) * 0.08;
      orbitPulse.scale.setScalar(0.55 + Math.sin(time * 2.2) * 0.08);
      orbitPulse2.position.set(Math.cos(orbitAngle + Math.PI) * 3.65, -0.9, Math.sin(orbitAngle + Math.PI) * 3.65);
      (orbitPulse2.material as THREE.SpriteMaterial).opacity = 0.2 + Math.sin(time * 1.7) * 0.07;
      orbitRing2.rotation.z = time * 0.04;
    },
  };
}

/* ---------------------------------------------------------------- prism */
function buildPrism(glow: THREE.Texture, accent: number): Built {
  const palette = wirePalette(accent);
  const root = new THREE.Group();
  root.rotation.x = 0.12;

  const outer = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2.4, 3.5, 2.4)),
    new THREE.LineBasicMaterial({
      color: palette.hot, transparent: true, opacity: 0.6,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  root.add(outer);

  const inner = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.75, 2.7, 1.75)),
    new THREE.LineBasicMaterial({
      color: palette.base, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  root.add(inner);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 3.15, 2.15),
    new THREE.MeshBasicMaterial({
      color: palette.base, transparent: true, opacity: 0.035, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  root.add(glass);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 4.2, 6),
    basic(palette.hot, 0.28),
  );
  root.add(beam);

  const halos: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i += 1) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.006, 6, 120),
      basic(i === 1 ? palette.hot : palette.base, 0.2),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -1.4 + i * 1.4;
    root.add(halo);
    halos.push(halo);
  }

  const scan = new THREE.Mesh(
    new THREE.PlaneGeometry(2.45, 2.45),
    new THREE.MeshBasicMaterial({
      color: palette.base, transparent: true, opacity: 0.08, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  scan.rotation.x = -Math.PI / 2;
  root.add(scan);

  const scanLine = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.008, 0.008),
    basic(palette.hot, 0.8),
  );
  root.add(scanLine);

  const core = sprite(glow, palette.base, 0.6, 2.4);
  root.add(core);

  const motes: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i += 1) {
    const mote = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), basic(i % 3 === 0 ? palette.hot : palette.base, 0.6));
    root.add(mote);
    motes.push(mote);
  }

  return {
    root,
    update: (time) => {
      const scanY = -1.5 + ((Math.sin(time * 0.55) + 1) / 2) * 3.0;
      scan.position.y = scanY;
      scanLine.position.y = scanY;
      inner.rotation.y = time * 0.18;
      inner.rotation.x = Math.sin(time * 0.2) * 0.06;
      core.material.opacity = 0.35 + Math.sin(time * 1.4) * 0.12;
      halos.forEach((halo, index) => {
        halo.rotation.z = time * (index % 2 === 0 ? 0.1 : -0.08);
        (halo.material as THREE.MeshBasicMaterial).opacity = 0.12 + Math.sin(time * 0.8 + index) * 0.06;
      });
      motes.forEach((mote, index) => {
        const angle = time * 0.25 + index * 1.7;
        const radius = 1.8 + (index % 3) * 0.3;
        mote.position.set(
          Math.cos(angle) * radius,
          Math.sin(index * 1.2 + time * 0.4) * 1.5,
          Math.sin(angle) * radius,
        );
        mote.rotation.x = time * 0.6;
        mote.rotation.y = time * 0.4;
      });
    },
  };
}

/* ---------------------------------------------------------------- bloom */
function buildBloom(glow: THREE.Texture, accent: number): Built {
  const palette = wirePalette(accent);
  const root = new THREE.Group();
  root.rotation.x = 0.2;

  const rings: THREE.Group[] = [];
  const nodes: THREE.Mesh[] = [];
  const nodeHalos: THREE.Sprite[] = [];
  const pickables: THREE.Object3D[] = [];
  const rotations = [
    [0, 0, 0], [0, Math.PI / 3, 0], [0, (Math.PI * 2) / 3, 0],
    [Math.PI / 3, 0, 0], [Math.PI / 3, Math.PI / 3, 0], [Math.PI / 3, (Math.PI * 2) / 3, 0],
  ];

  rotations.forEach((rotation, ringIndex) => {
    const ring = new THREE.Group();
    ring.rotation.set(rotation[0], rotation[1], rotation[2]);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.012, 6, 140), basic(ringIndex % 2 === 0 ? palette.hot : palette.base, 0.42));
    ring.add(torus);
    for (let i = 0; i < 3; i += 1) {
      const angle = (i / 3) * Math.PI * 2 + ringIndex * 0.4;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), basic(i === 0 ? palette.base : palette.hot, 0.8));
      node.position.set(Math.cos(angle) * 2.15, Math.sin(angle) * 2.15, 0);
      node.userData.index = nodes.length;
      ring.add(node);
      nodes.push(node);
      const hit = hitSphere(0.34, node.userData.index);
      hit.position.copy(node.position);
      ring.add(hit);
      pickables.push(hit);
      const halo = sprite(glow, i === 0 ? palette.base : palette.hot, 0.18, 0.6);
      halo.position.copy(node.position);
      ring.add(halo);
      nodeHalos.push(halo);
    }
    root.add(ring);
    rings.push(ring);
  });

  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), wire(palette.hot, 0.5));
  root.add(core);
  const coreGlow = sprite(glow, palette.base, 0.16, 1.6);
  root.add(coreGlow);

  return {
    root,
    pickables,
    update: (time, state) => {
      rings.forEach((ring, index) => {
        ring.rotation.z = time * (index % 2 === 0 ? 0.12 : -0.09) + index * 0.3;
      });
      core.rotation.y = time * 0.2;
      coreGlow.material.opacity = 0.4 + Math.sin(time * 1.6) * 0.12;
      const focus = Math.max(0, Math.min(nodes.length - 1, state.focus));
      nodes.forEach((node, index) => {
        const pulse = 1 + Math.sin(time * 2 + index) * 0.18;
        node.scale.setScalar(index === focus ? 1.9 : pulse);
        (node.material as THREE.MeshBasicMaterial).opacity = index === focus ? 1 : 0.65;
        const halo = nodeHalos[index];
        halo.scale.setScalar(index === focus ? 1.4 : 0.5 + Math.sin(time * 2 + index) * 0.1);
        (halo.material as THREE.SpriteMaterial).opacity = index === focus ? 0.55 : 0.12;
      });
    },
  };
}

/* ---------------------------------------------------------------- stack */
function buildStack(accent: number): Built {
  const palette = wirePalette(accent);
  const root = new THREE.Group();
  root.rotation.x = 0.3;

  const layers: THREE.Mesh[] = [];
  const outlines: THREE.LineSegments[] = [];
  for (let i = 0; i < 5; i += 1) {
    const width = 3.5 - i * 0.22;
    const depth = 2.4 - i * 0.16;
    const geometry = new THREE.PlaneGeometry(width, depth, 10, 7);
    const layer = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color: i === 4 ? palette.hot : palette.base,
      wireframe: true,
      transparent: true,
      opacity: i === 4 ? 0.36 : 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    layer.rotation.x = -Math.PI / 2;
    root.add(layer);
    layers.push(layer);
    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({
        color: i === 4 ? palette.hot : palette.base,
        transparent: true,
        opacity: i === 4 ? 0.5 : 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    outline.rotation.x = -Math.PI / 2;
    root.add(outline);
    outlines.push(outline);
  }

  const connectors: THREE.Line[] = [];
  for (const x of [-1.5, 1.5]) {
    for (const z of [-1, 1]) {
      const connector = line([
        new THREE.Vector3(x, -1.5, z),
        new THREE.Vector3(x, 1.7, z),
      ], palette.base, 0.12);
      root.add(connector);
      connectors.push(connector);
    }
  }

  const beam = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 3.1),
    new THREE.MeshBasicMaterial({
      color: palette.base, transparent: true, opacity: 0.06, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  beam.rotation.x = -Math.PI / 2;
  root.add(beam);

  return {
    root,
    update: (time) => {
      layers.forEach((layer, index) => {
        const separation = Math.sin(time * 0.55 + index * 0.4) * 0.1;
        layer.position.y = -1.5 + index * 0.75 + separation;
        layer.rotation.z = Math.sin(time * 0.2 + index) * 0.02;
        (layer.material as THREE.MeshBasicMaterial).opacity = index === 4 ? 0.4 : 0.16 + Math.sin(time * 0.8 + index) * 0.06;
        const outline = outlines[index];
        outline.position.y = layer.position.y;
        outline.rotation.z = layer.rotation.z;
        (outline.material as THREE.LineBasicMaterial).opacity = index === 4 ? 0.55 : 0.24;
      });
      const y = -1.4 + ((Math.sin(time * 0.4) + 1) / 2) * 3.0;
      beam.position.y = y;
      connectors.forEach((connector) => {
        const material = connector.material as THREE.LineBasicMaterial;
        material.opacity = 0.08 + Math.sin(time * 0.6) * 0.04;
      });
    },
  };
}
/* ---------------------------------------------------------------- drift */
function buildDrift(glow: THREE.Texture, accent: number): Built {
  const palette = wirePalette(accent);
  const root = new THREE.Group();
  root.rotation.x = 0.06;
  root.position.y = 0.22;

  const panelMats: THREE.MeshBasicMaterial[] = [];
  const nodes: THREE.Mesh[] = [];
  const nodeMats: THREE.MeshBasicMaterial[] = [];
  const connectorMats: THREE.LineBasicMaterial[] = [];

  const points: [number, number][] = [
    [-0.62, 1.3],
    [0.5, 0.94],
    [-0.24, 0.4],
    [0.58, -0.12],
    [-0.5, -0.64],
    [0.18, -1.14],
    [-0.12, -1.52],
  ];
  const spread = 1.3;

  for (const side of [-1, 1]) {
    const panelMat = wire(palette.base, 0.22);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.0, 6, 8), panelMat);
    panel.position.set(side * spread, 0, 0);
    panel.rotation.y = side * -0.07;
    root.add(panel);
    panelMats.push(panelMat);

    for (const [px, py] of points) {
      const nodeMat = basic(palette.base, 0.7);
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), nodeMat);
      node.position.set(side * spread + px, py, 0.02);
      root.add(node);
      nodes.push(node);
      nodeMats.push(nodeMat);
    }
  }

  for (let index = 0; index < points.length; index += 1) {
    const a = nodes[index];
    const b = nodes[index + points.length];
    const mat = new THREE.LineBasicMaterial({
      color: palette.base, transparent: true, opacity: 0.25,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const connector = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([a.position.clone(), b.position.clone()]),
      mat,
    );
    root.add(connector);
    connectorMats.push(mat);
  }

  const seam = line([
    new THREE.Vector3(0, -1.98, 0),
    new THREE.Vector3(0, 1.98, 0),
  ], palette.hot, 0.2);
  root.add(seam);

  // The floor holds both snapshots; the bar reads them line by line.
  const baseMat = wire(palette.base, 0.14);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.7, 6, 4), baseMat);
  base.rotation.x = -Math.PI / 2;
  base.position.y = -2.06;
  root.add(base);

  const scanMat = basic(palette.hot, 0.32);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.015), scanMat);
  scan.position.z = 0.03;
  root.add(scan);

  const pulse = sprite(glow, palette.hot, 0.5, 0.85);
  root.add(pulse);

  const rings: THREE.Mesh[] = [];
  for (const y of [1.98]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.006, 4, 90), basic(palette.base, 0.2));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    root.add(ring);
    rings.push(ring);
  }

  return {
    root,
    update: (time, state) => {
      const added = Math.max(0, Math.min(points.length, state.count));
      const removed = Math.max(0, Math.min(points.length - added, state.focus));
      panelMats.forEach((mat) => {
        mat.opacity = 0.16 + Math.sin(time * 0.7) * 0.04;
      });
      nodes.forEach((node, index) => {
        const isNew = index % points.length < added;
        const isOld = index % points.length >= points.length - removed;
        const mat = nodeMats[index];
        mat.color.setHex(isNew ? palette.pale : isOld ? palette.hot : palette.base);
        mat.opacity = 0.5 + Math.sin(time * 1.4 + index) * 0.2;
        node.scale.setScalar(1 + Math.sin(time * 1.8 + index) * 0.12);
      });
      connectorMats.forEach((mat, index) => {
        const isNew = index < added;
        const isOld = index >= points.length - removed;
        mat.color.setHex(isNew ? palette.pale : isOld ? palette.hot : palette.base);
        mat.opacity = isNew ? 0.85 : isOld ? 0.6 : 0.14;
      });
      const scanY = -1.95 + ((time * 0.22) % 1) * 3.9;
      scan.position.y = scanY;
      scanMat.opacity = 0.22 + Math.abs(Math.sin(time * 0.5)) * 0.16;
      const pulseY = -1.9 + ((time * 0.34) % 1) * 3.8;
      pulse.position.set(0, pulseY, 0);
      pulse.material.opacity = 0.35 + Math.sin(time * 2) * 0.1;
      pulse.scale.setScalar(0.55 + Math.sin(time * 3) * 0.06);
      rings.forEach((ring, index) => {
        ring.rotation.z = time * (index === 0 ? 0.1 : -0.08);
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.12 + Math.sin(time * 0.9 + index) * 0.05;
      });
    },
  };
}

/* ---------------------------------------------------------------- orrery */
/* ---------------------------------------------------------------- planets */
const PLANET_CAMERA: Record<FigureVariant, Partial<{
  position: [number, number, number];
  look: [number, number, number];
  fov: number;
  auto: number;
  span: number;
}>> = {
  orb: { position: [0, 1.1, 8.5], look: [0, 0.04, 0], span: 2.85, auto: 0.0006 },
  dish: { position: [0.7, 1.45, 8.8], look: [0, 0.1, 0], span: 2.95, auto: 0.00028 },
  ascent: { position: [0, 1.0, 7.9], look: [0, -0.02, 0], span: 2.8, auto: 0.00042 },
  atlas: { position: [0, 1.45, 8.0], look: [0, 0.04, 0], span: 3.05, auto: 0.00036 },
  drift: { position: [0, 0.8, 7.6], look: [0, 0.0, 0], span: 3.05, auto: 0.00024 },
  prism: { position: [0, 0.8, 8.25], look: [0, -0.04, 0], span: 3.05, auto: 0.0003 },
  bloom: { position: [0, 1.85, 7.9], look: [0, -0.02, 0], span: 2.9, auto: 0.00032 },
  stack: { position: [0, 1.35, 8.1], look: [0, 0.0, 0], span: 2.95, auto: 0.00036 },
  horizon: { position: [0, 1.25, 7.9], look: [0, 0, 0], span: 2.85, auto: 0.00028 },
};

function physical(color: number, opts: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.26,
    metalness: 0.3,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
    ...opts,
  });
}

function gloss(color: number, roughness = 0.26, metalness = 0.28) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: new THREE.Color(color).multiplyScalar(0.1),
    emissiveIntensity: 0.7,
  });
}

function rimShell(radius: number, color = 0x8db7ff, power = 2.6) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: power } },
      vertexShader: `
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vN = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uPower;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float rim = pow(1.0 - abs(dot(vN, vV)), uPower);
          gl_FragColor = vec4(uColor, rim * 0.9);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );
}

function ringLine(radius: number, color: number, opacity: number, y = 0) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 180; i += 1) {
    const angle = (i / 180) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  return line(points, color, opacity);
}

function edgeLines(geometry: THREE.BufferGeometry, color: number, opacity: number) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({
      color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
}

function strut(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const dir = b.clone().sub(a);
  const length = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 8), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function curveLink(a: THREE.Vector3, b: THREE.Vector3, bulge: number, color: number, opacity: number) {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const outward = mid.clone().setY(0);
  if (outward.lengthSq() > 0.0001) outward.normalize().multiplyScalar(bulge);
  const curve = new THREE.QuadraticBezierCurve3(a.clone(), mid.add(outward), b.clone());
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)),
    new THREE.LineBasicMaterial({
      color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
}

function sunBody(radius: number, glow: THREE.Texture) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 32),
    new THREE.MeshStandardMaterial({
      color: 0xfff1d6,
      emissive: 0xffd9a0,
      emissiveIntensity: 1.0,
      roughness: 0.4,
    }),
  );
  const halo = sprite(glow, 0xffe3b0, 0.38, radius * 8);
  const inner = sprite(glow, 0xfff4dc, 0.28, radius * 3.1);
  group.add(core, halo, inner);
  return { group, core, halo, inner };
}

function holeBody(radius: number, glow: THREE.Texture, accent: number) {
  const group = new THREE.Group();
  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0x000000 }),
  );
  horizon.renderOrder = 3;

  const photon = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.06, radius * 0.02, 8, 160),
    basic(0xffffff, 0.95),
  );
  photon.rotation.x = Math.PI / 2;
  photon.renderOrder = 4;

  const photonCyan = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.18, radius * 0.008, 6, 160),
    basic(accent, 0.6),
  );
  photonCyan.rotation.x = Math.PI / 2;
  photonCyan.renderOrder = 4;

  const lens = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.36, radius * 0.006, 6, 160, Math.PI * 1.25),
    basic(BONE, 0.55),
  );
  lens.rotation.set(1.15, 0.35, -0.4);
  lens.renderOrder = 4;

  const diskMats: THREE.MeshBasicMaterial[] = [];
  const disk = new THREE.Group();
  const diskShader = new THREE.ShaderMaterial({
    uniforms: {
      uAccent: { value: new THREE.Color(accent) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uAccent;
      uniform float uTime;
      varying vec2 vPos;
      void main() {
        float r = length(vPos);
        float inner = 0.86;
        float outer = 2.55;
        float t = clamp((r - inner) / (outer - inner), 0.0, 1.0);
        float angle = atan(vPos.y, vPos.x);
        float bands = 0.5 + 0.5 * sin(angle * 11.0 + r * 17.0 - uTime * 2.4);
        float fine = 0.5 + 0.5 * sin(angle * 29.0 - r * 31.0 + uTime * 1.3);
        float hot = smoothstep(0.42, 1.0, bands) * (1.0 - t * 0.55);
        float doppler = 0.55 + 0.55 * cos(angle + 0.7);
        vec3 warm = vec3(1.0, 0.86, 0.68);
        vec3 col = mix(uAccent, warm, hot * 0.8);
        float edge = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.68, 1.0, t));
        float alpha = edge * (0.28 + bands * 0.34 + fine * 0.08) * doppler;
        gl_FragColor = vec4(col * (0.8 + hot * 1.7), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const diskPlane = new THREE.Mesh(new THREE.RingGeometry(radius * 1.22, radius * 3.2, 180, 40), diskShader);
  diskPlane.rotation.x = -Math.PI / 2;
  diskPlane.renderOrder = 2;
  disk.add(diskPlane);

  for (let i = 0; i < 4; i += 1) {
    const inner = radius * (1.3 + i * 0.34);
    const outer = inner + radius * 0.08;
    const color = i % 2 === 0 ? BONE : accent;
    const mat = basic(color, 0.28 - i * 0.045);
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 160), mat);
    ring.rotation.x = -Math.PI / 2;
    disk.add(ring);
    diskMats.push(mat);
  }
  disk.rotation.z = 0.22;
  disk.renderOrder = 2;

  const halo = sprite(glow, BONE, 0.45, radius * 6.5);
  group.add(halo, disk, horizon, photon, photonCyan, lens);
  return { group, disk, diskMats, diskShader, halo, horizon, photon, photonCyan, lens };
}

function dustCloud(count: number, seed: number, accent: number, inner = 3.3, spread = 3.4) {
  const rand = seeded(seed);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const r = inner + rand() * spread;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    positions[i * 3 + 1] = Math.cos(phi) * r * 0.6;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    color: accent, size: 0.035, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
}

function studioLights(root: THREE.Object3D, accent: number, fillColor = accent) {
  const key = new THREE.DirectionalLight(0xe6efff, 3.4);
  key.position.set(-5, 6, 8);
  const fill = new THREE.PointLight(fillColor, 22, 32);
  fill.position.set(4, -1.5, 6);
  const rim = new THREE.PointLight(0xffffff, 14, 20);
  rim.position.set(-3, 3, 7);
  root.add(key, fill, rim, new THREE.AmbientLight(0x223055, 0.55));
}

/* ---- orb: fleet command globe ------------------------------------------- */
function buildFleetGlobe(glow: THREE.Texture, accent: number): Built {
  const root = new THREE.Group();
  const system = new THREE.Group();
  system.rotation.set(0.08, 0, -0.18);
  root.add(system);

  const R = 1.26;

  // Navy glass globe
  const globe = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(R, 64, 48),
    physical(0x0b1c34, {
      roughness: 0.3, metalness: 0.75, clearcoat: 1, clearcoatRoughness: 0.1,
      emissive: 0x08203d, emissiveIntensity: 0.9,
    }),
  );
  globe.add(core);

  // Lat/long grid
  const gridMat = new THREE.LineBasicMaterial({
    color: accent, transparent: true, opacity: 0.26,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  for (let m = 0; m < 6; m += 1) {
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 72; j += 1) {
      const phi = (j / 72) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(phi) * R * 1.004, Math.sin(phi) * R * 1.004, 0));
    }
    const meridian = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat);
    meridian.rotation.y = (m / 6) * Math.PI;
    globe.add(meridian);
  }
  for (let p = -2; p <= 2; p += 1) {
    const lat = (p / 6) * Math.PI;
    const y = Math.sin(lat) * R * 1.004;
    const rr = Math.cos(lat) * R * 1.004;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 72; j += 1) {
      const a = (j / 72) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr));
    }
    globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
  }

  // Clustered data dots reading as continents
  const dotCount = 260;
  const clusters = 16;
  const perCluster = Math.ceil(dotCount / clusters);
  const dotPos = new Float32Array(dotCount * 3);
  const dotCol = new Float32Array(dotCount * 3);
  const rand = seeded(771);
  const cDim = new THREE.Color(0x2c5f92);
  const cBright = new THREE.Color(accent);
  const cWarm = new THREE.Color(BONE);
  const up = new THREE.Vector3(0, 1, 0);
  let written = 0;
  for (let c = 0; c < clusters && written < dotCount; c += 1) {
    const cy = 1 - ((c + 0.5) / clusters) * 2;
    const cr = Math.sqrt(Math.max(0, 1 - cy * cy));
    const ca = c * 2.39996;
    const center = new THREE.Vector3(Math.cos(ca) * cr, cy, Math.sin(ca) * cr);
    const t1 = new THREE.Vector3().crossVectors(center, up);
    if (t1.lengthSq() < 0.01) t1.set(1, 0, 0);
    t1.normalize();
    const t2 = new THREE.Vector3().crossVectors(center, t1).normalize();
    for (let k = 0; k < perCluster && written < dotCount; k += 1) {
      const a = (rand() * 2 - 1) * 0.3 + (rand() * 2 - 1) * 0.12;
      const b = (rand() * 2 - 1) * 0.3 + (rand() * 2 - 1) * 0.12;
      const dir = center.clone().addScaledVector(t1, a).addScaledVector(t2, b).normalize().multiplyScalar(R * 1.018);
      dotPos[written * 3] = dir.x;
      dotPos[written * 3 + 1] = dir.y;
      dotPos[written * 3 + 2] = dir.z;
      const pick = rand();
      const tint = pick > 0.88 ? cWarm : pick > 0.34 ? cBright : cDim;
      const k2 = 0.55 + rand() * 0.6;
      dotCol[written * 3] = tint.r * k2;
      dotCol[written * 3 + 1] = tint.g * k2;
      dotCol[written * 3 + 2] = tint.b * k2;
      written += 1;
    }
  }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute("position", new THREE.BufferAttribute(dotPos, 3));
  dotGeo.setAttribute("color", new THREE.BufferAttribute(dotCol, 3));
  const dots = new THREE.Points(dotGeo, new THREE.PointsMaterial({
    size: 0.105, map: glow, vertexColors: true, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  }));
  globe.add(dots);
  globe.add(rimShell(R * 1.12, accent, 2.3));
  system.add(globe);

  const aura = sprite(glow, accent, 0.2, 5.6);
  system.add(aura);

  // Measuring band around the equator
  const band = new THREE.Group();
  band.rotation.x = 0.06;
  const bandLine1 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.011, 6, 180), basic(0xe4eeff, 0.5));
  const bandLine2 = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.007, 6, 180), basic(accent, 0.35));
  bandLine1.rotation.x = Math.PI / 2;
  bandLine2.rotation.x = Math.PI / 2;
  band.add(bandLine1, bandLine2);
  for (let k = 0; k < 36; k += 1) {
    const a = (k / 36) * Math.PI * 2;
    const major = k % 3 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.055, major ? 0.14 : 0.07),
      basic(major ? BONE : accent, major ? 0.55 : 0.3),
    );
    tick.position.set(Math.cos(a) * 1.92, 0, Math.sin(a) * 1.92);
    tick.rotation.y = -a;
    band.add(tick);
  }
  system.add(band);

  // Pole mast and beacon
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), basic(0xe4eeff, 0.55));
  mast.position.y = R + 0.27;
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), physical(0xfff1d6, {
    emissive: 0xffe1b0, emissiveIntensity: 1.6, roughness: 0.2, clearcoat: 1,
  }));
  beacon.position.y = R + 0.6;
  const beaconHalo = sprite(glow, 0xfff1d6, 0.7, 0.85);
  beaconHalo.position.copy(beacon.position);
  system.add(mast, beacon, beaconHalo);

  // Tilted satellite orbits
  const orbitDefs = [
    { radius: 2.42, tiltX: 0.34, tiltZ: 0.12, color: BONE, speed: 0.26, op: 0.24, bodies: [0, 1, 2], phase: [0.2, 2.3, 4.3] },
    { radius: 2.86, tiltX: -0.42, tiltZ: 0.3, color: accent, speed: -0.19, op: 0.22, bodies: [3, 4, 5], phase: [0.9, 3.2, 5.1] },
    { radius: 3.22, tiltX: 0.74, tiltZ: -0.34, color: VIOLET, speed: 0.14, op: 0.16, bodies: [6], phase: [1.6] },
  ];
  const satPalette = [BONE, accent, 0xff9ecb, MINT, accent, AMBER, VIOLET];
  const satellites: Array<{ sat: THREE.Group; hull: THREE.Mesh; halo: THREE.Sprite; radius: number; speed: number; angle: number }> = [];
  orbitDefs.forEach((def) => {
    const orbit = new THREE.Group();
    orbit.rotation.set(def.tiltX, 0, def.tiltZ);
    orbit.add(ringLine(def.radius, def.color, def.op));
    // dashed outer echo
    const echo = ringLine(def.radius + 0.07, def.color, def.op * 0.45);
    orbit.add(echo);
    system.add(orbit);
    def.bodies.forEach((bodyIndex, k) => {
      const color = satPalette[bodyIndex % satPalette.length];
      const sat = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.115, 0),
        physical(color, { roughness: 0.2, metalness: 0.65, clearcoat: 1, emissive: color, emissiveIntensity: 0.45 }),
      );
      const panelMat = physical(0xcfdcff, {
        roughness: 0.25, metalness: 0.85, clearcoat: 0.5, emissive: 0x1a2c55, emissiveIntensity: 0.6,
      });
      const panelL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.12), panelMat);
      panelL.position.x = 0.2;
      const panelR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.12), panelMat);
      panelR.position.x = -0.2;
      const halo = sprite(glow, color, 0.6, 0.68);
      sat.add(hull, panelL, panelR, halo);
      orbit.add(sat);
      satellites.push({
        sat, hull, halo, radius: def.radius, speed: def.speed,
        angle: def.phase[k % def.phase.length],
      });
    });
  });

  // Signal links from the globe to the inner satellite
  const linkCurves: Array<{ curve: THREE.QuadraticBezierCurve3; line: THREE.Line; pulse: THREE.Sprite }> = [];
  for (let k = 0; k < 2; k += 1) {
    const from = new THREE.Vector3(k === 0 ? 0.9 : -0.6, k === 0 ? 0.7 : -0.55, k === 0 ? 0.7 : 0.85).normalize().multiplyScalar(R * 1.02);
    const to = new THREE.Vector3(k === 0 ? 2.0 : -2.2, k === 0 ? 1.1 : -0.6, k === 0 ? 0.9 : 0.6);
    const mid = from.clone().add(to).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.55, 0.35));
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    const ln = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(26)),
      new THREE.LineBasicMaterial({
        color: accent, transparent: true, opacity: 0.28,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    const pulse = sprite(glow, BONE, 0.85, 0.26);
    system.add(ln, pulse);
    linkCurves.push({ curve, line: ln, pulse });
  }

  root.add(dustCloud(80, 91, accent));
  studioLights(root, accent);

  return {
    root,
    update: (time, state) => {
      globe.rotation.y = time * 0.085;
      band.rotation.y = -time * 0.035;
      beacon.rotation.y = time * 0.5;
      beaconHalo.scale.setScalar(0.8 + Math.sin(time * 1.7) * 0.14);
      aura.scale.setScalar(5.4 + Math.sin(time * 0.9) * 0.25);
      satellites.forEach((item, index) => {
        const angle = item.angle + time * item.speed;
        item.sat.position.set(Math.cos(angle) * item.radius, 0, Math.sin(angle) * item.radius);
        item.hull.rotation.y = time * (0.5 + (index % 3) * 0.22);
        item.hull.rotation.x = Math.sin(time * 0.6 + index) * 0.3;
        const mat = item.halo.material as THREE.SpriteMaterial;
        mat.opacity = 0.45 + Math.sin(time * 1.5 + index * 1.3) * 0.18;
        item.sat.scale.setScalar(1 + Math.sin(time * 1.1 + index) * 0.05);
      });
      linkCurves.forEach((link, index) => {
        (link.line.material as THREE.LineBasicMaterial).opacity = 0.2 + Math.sin(time * 0.8 + index) * 0.07;
        const u = (time * 0.24 + index * 0.45) % 1;
        link.pulse.position.copy(link.curve.getPoint(u));
        (link.pulse.material as THREE.SpriteMaterial).opacity = 0.35 + Math.sin(u * Math.PI) * 0.55;
        link.pulse.scale.setScalar(0.2 + Math.sin(u * Math.PI) * 0.12);
      });
      if (state.motion === false) {
        // static frame still reads as a composed instrument
        linkCurves.forEach((link, index) => link.pulse.position.copy(link.curve.getPoint(index === 0 ? 0.55 : 0.6)));
      }
    },
  };
}

/* ---- dish: parabolic survey array --------------------------------------- */
function buildSurveyDish(glow: THREE.Texture, accent: number): Built {
  const root = new THREE.Group();

  // Radar deck the dish stands on
  const radar = new THREE.Group();
  radar.position.y = -1.62;
  root.add(radar);
  for (const rr of [1.05, 1.8, 2.5]) radar.add(ringLine(rr, rr === 1.8 ? accent : BONE, rr === 1.8 ? 0.24 : 0.13));
  const crossPts: THREE.Vector3[][] = [
    [new THREE.Vector3(-2.5, 0, 0), new THREE.Vector3(2.5, 0, 0)],
    [new THREE.Vector3(0, 0, -2.5), new THREE.Vector3(0, 0, 2.5)],
    [new THREE.Vector3(-1.77, 0, -1.77), new THREE.Vector3(1.77, 0, 1.77)],
    [new THREE.Vector3(-1.77, 0, 1.77), new THREE.Vector3(1.77, 0, -1.77)],
  ];
  crossPts.forEach((pts) => radar.add(line(pts, accent, 0.1)));

  // Rotating sweep wedge
  const sweepPivot = new THREE.Group();
  const sweepMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 2.5, 48, 1, 0, 0.72),
    basic(accent, 0.22),
  );
  sweepMesh.rotation.x = -Math.PI / 2;
  sweepPivot.add(sweepMesh);
  radar.add(sweepPivot);
  const sweepEdge = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.008, 0.014), basic(BONE, 0.55));
  sweepEdge.position.set(1.45, 0.01, 0);
  sweepPivot.add(sweepEdge);

  // Contact blips
  const blipRand = seeded(441);
  const blips: Array<{ angle: number; mat: THREE.MeshBasicMaterial; dot: THREE.Mesh; halo: THREE.Sprite; haloMat: THREE.SpriteMaterial }> = [];
  for (let i = 0; i < 16; i += 1) {
    const angle = blipRand() * Math.PI * 2;
    const radius = 0.65 + Math.sqrt(blipRand()) * 1.8;
    const color = i % 5 === 0 ? BONE : accent;
    const mat = basic(color, 0.4);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat);
    dot.position.set(Math.cos(angle) * radius, 0.035, Math.sin(angle) * radius);
    const haloMat = new THREE.SpriteMaterial({
      map: glow, color, transparent: true, opacity: 0.3,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.copy(dot.position);
    halo.position.y = 0.05;
    halo.scale.setScalar(0.55);
    radar.add(dot, halo);
    blips.push({ angle, mat, dot, halo, haloMat });
  }

  // Mount
  const metal = physical(0x33465e, { metalness: 0.88, roughness: 0.28, clearcoat: 0.45 });
  const lightMetal = physical(0xa9bcd2, { metalness: 0.9, roughness: 0.22, clearcoat: 0.6 });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 0.64, 24), metal);
  pedestal.position.y = -1.36;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.1, 28), metal);
  foot.position.y = -1.7;
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.016, 6, 80), basic(accent, 0.5));
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = -1.69;
  root.add(pedestal, foot, footRing);
  for (const side of [-1, 1]) {
    root.add(strut(new THREE.Vector3(side * 0.46, -1.14, 0), new THREE.Vector3(side * 0.46, 0.14, 0), 0.045, metal));
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.1, 16), metal);
  axle.rotation.z = Math.PI / 2;
  axle.position.y = 0.12;
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 18), physical(0x3b4f6b, { metalness: 0.9, roughness: 0.22, clearcoat: 0.5 }));
  hub.position.y = 0.12;
  root.add(axle, hub);

  // Dish head
  const head = new THREE.Group();
  head.position.set(0, 0.22, 0);
  head.rotation.set(0.95, 0, -0.42);
  root.add(head);

  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 44; i += 1) {
    const r = (i / 44) * 1.55;
    profile.push(new THREE.Vector2(Math.max(0.001, r), 0.36 * r * r));
  }
  const dishGeo = new THREE.LatheGeometry(profile, 72);
  const dishMat = physical(0x1c3344, {
    metalness: 0.92, roughness: 0.24, clearcoat: 0.5, clearcoatRoughness: 0.3,
    side: THREE.DoubleSide, emissive: 0x0a2b2a, emissiveIntensity: 0.65,
    flatShading: false,
  });
  const dish = new THREE.Mesh(dishGeo, dishMat);
  head.add(dish);

  // Ribs across the reflector
  for (let k = 1; k <= 4; k += 1) {
    const rr = (k / 4.4) * 1.55;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.006, 4, 90), basic(accent, 0.3 - k * 0.04));
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 0.36 * rr * rr + 0.008;
    head.add(rib);
  }
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 10; j += 1) {
      const rr = (j / 10) * 1.55;
      pts.push(new THREE.Vector3(Math.cos(a) * rr, 0.36 * rr * rr + 0.012, Math.sin(a) * rr));
    }
    head.add(line(pts, accent, 0.2));
  }
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.034, 10, 120), lightMetal);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.36 * 1.55 * 1.55;
  head.add(rim);

  // Back ribs / hub behind the reflector
  const rearHub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.24, 20), metal);
  rearHub.position.y = -0.12;
  head.add(rearHub);
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    const tip = new THREE.Vector3(Math.cos(a) * 1.2, 0.36 * 1.2 * 1.2 - 0.06, Math.sin(a) * 1.2);
    head.add(strut(new THREE.Vector3(Math.cos(a) * 0.2, -0.2, Math.sin(a) * 0.2), tip, 0.018, metal));
  }

  // Feed horn with tripod
  const focusY = 1.42;
  const feed = new THREE.Group();
  feed.position.y = focusY;
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 18, 1, true), lightMetal);
  horn.position.y = -0.15;
  const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.3, 14), metal);
  receiver.position.y = 0.1;
  const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), basic(0xffffff, 1));
  const feedGlow = sprite(glow, accent, 0.62, 1.25);
  feed.add(horn, receiver, feedTip, feedGlow);
  head.add(feed);
  for (let k = 0; k < 3; k += 1) {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
    const from = new THREE.Vector3(Math.cos(a) * 1.47, 0.36 * 1.47 * 1.47, Math.sin(a) * 1.47);
    const to = new THREE.Vector3(Math.cos(a) * 0.13, focusY - 0.22, Math.sin(a) * 0.13);
    head.add(strut(from, to, 0.017, lightMetal));
  }
  head.add(strut(new THREE.Vector3(0, 0.36 * 0.16, 0), new THREE.Vector3(0, 0.36 * 0.16 + 0.1, 0), 0.03, metal));

  // Transmit rings leaving the opening
  const pulses: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; delay: number }> = [];
  for (let k = 0; k < 3; k += 1) {
    const mat = basic(accent, 0.3);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.011, 5, 64), mat);
    ring.rotation.x = Math.PI / 2;
    head.add(ring);
    pulses.push({ mesh: ring, mat, delay: k / 3 });
  }

  root.add(dustCloud(55, 133, accent));
  studioLights(root, accent);

  return {
    root,
    update: (time, state) => {
      const motion = state.motion;
      const sweepAngle = motion ? (time * 0.82) % (Math.PI * 2) : 0.9;
      sweepPivot.rotation.y = -(sweepAngle + 0.36);
      blips.forEach((blip, index) => {
        let d = (sweepAngle - blip.angle) % (Math.PI * 2);
        if (d < 0) d += Math.PI * 2;
        const wake = d < 2.4 ? Math.exp(-d * 1.35) : 0.03;
        blip.mat.opacity = 0.22 + wake * 0.78;
        blip.dot.scale.setScalar(0.75 + wake * 1.4);
        blip.haloMat.opacity = 0.14 + wake * 0.66;
        blip.halo.scale.setScalar(0.5 + wake * 0.8 + (motion ? Math.sin(time * 2 + index) * 0.04 : 0));
      });
      (sweepMesh.material as THREE.MeshBasicMaterial).opacity = 0.17 + (motion ? Math.sin(time * 1.4) * 0.04 : 0);
      pulses.forEach((pulse) => {
        const phase = motion ? (time * 0.34 + pulse.delay) % 1 : (0.25 + pulse.delay * 0.3) % 1;
        pulse.mesh.scale.setScalar(0.55 + phase * 2.55);
        pulse.mat.opacity = (1 - phase) * 0.42;
        pulse.mesh.position.y = 0.78 + phase * 0.66;
      });
      feedGlow.scale.setScalar(1.2 + (motion ? Math.sin(time * 2.1) * 0.14 : 0));
      head.rotation.x = 0.95 + (motion ? Math.sin(time * 0.2) * 0.025 : 0);
      head.rotation.z = -0.42 + (motion ? Math.sin(time * 0.27) * 0.035 : 0);
    },
  };
}


/* ---- ascent: spiral escalation ramp ------------------------------------- */
function buildAscentPlanets(glow: THREE.Texture, accent: number): Built {
  const root = new THREE.Group();
  const system = new THREE.Group();
  system.rotation.x = 0.14;
  root.add(system);

  const HOPS = 8;
  const R_IN = 0.72;
  const R_OUT = 2.74;
  const Y_BOT = -1.28;
  const Y_TOP = 1.18;
  const hopPos: THREE.Vector3[] = [];
  for (let i = 0; i < HOPS; i += 1) {
    const t = i / (HOPS - 1);
    const r = R_IN + (R_OUT - R_IN) * t;
    const a = -0.55 + i * 0.86;
    hopPos.push(new THREE.Vector3(Math.cos(a) * r, Y_BOT + (Y_TOP - Y_BOT) * t, Math.sin(a) * r));
  }

  // Core singularity
  const sun = sunBody(0.34, glow);
  sun.group.position.set(0, -0.12, 0);
  system.add(sun.group);
  const hole = holeBody(0.46, glow, accent);
  hole.group.position.set(0, -0.12, 0);
  hole.group.visible = false;
  system.add(hole.group);

  // Helical ramp ribbon
  const curve = new THREE.CatmullRomCurve3(hopPos, false, "catmullrom", 0.5);
  const SEGS = 220;
  const HALF_W = 0.115;
  const pos = new Float32Array((SEGS + 1) * 2 * 3);
  const col = new Float32Array((SEGS + 1) * 2 * 3);
  const idx: number[] = [];
  const edgePts: THREE.Vector3[] = [];
  const cA = new THREE.Color(accent);
  const cB = new THREE.Color(BONE);
  for (let i = 0; i <= SEGS; i += 1) {
    const u = i / SEGS;
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    const outward = new THREE.Vector3(p.x, 0, p.z);
    if (outward.lengthSq() < 0.0001) outward.set(1, 0, 0);
    outward.normalize();
    const side = new THREE.Vector3().crossVectors(tan, outward).normalize().multiplyScalar(HALF_W);
    const left = p.clone().add(side);
    const right = p.clone().sub(side);
    pos.set([left.x, left.y, left.z, right.x, right.y, right.z], i * 6);
    const cc = cA.clone().lerp(cB, 0.22 + 0.3 * Math.sin(u * Math.PI));
    col.set([cc.r, cc.g, cc.b, cc.r, cc.g, cc.b], i * 6);
    edgePts.push(right);
    if (i < SEGS) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  ribbonGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  ribbonGeo.setIndex(idx);
  const ribbonMat = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.34,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  system.add(new THREE.Mesh(ribbonGeo, ribbonMat));
  const edgeMat = new THREE.LineBasicMaterial({
    color: accent, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  system.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(edgePts), edgeMat));

  // Hoops tied to each beacon height
  const hoops: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  hopPos.forEach((p, i) => {
    const rr = Math.hypot(p.x, p.z) + 0.26;
    const mat = basic(i % 2 ? BONE : accent, 0.2);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.008, 4, 96), mat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = p.y;
    system.add(hoop);
    hoops.push({ mesh: hoop, mat });
  });

  // Hop beacons
  const beaconColors = [accent, BONE, accent, BONE, VIOLET, MINT, accent, BONE];
  const beacons: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    halo: THREE.Sprite;
    haloMat: THREE.SpriteMaterial;
    num: THREE.Sprite;
    numMat: THREE.SpriteMaterial;
    base: THREE.Vector3;
  }> = [];
  const pickables: THREE.Object3D[] = [];
  hopPos.forEach((p, i) => {
    const color = beaconColors[i % beaconColors.length];
    const mat = gloss(color, 0.24, 0.3);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 18), mat);
    mesh.position.copy(p);
    const halo = sprite(glow, color, 0.5, 0.9);
    halo.position.copy(p);
    const hit = hitSphere(0.36, i);
    hit.position.copy(p);
    const num = numberSprite(i + 1, accent);
    num.position.copy(p).add(new THREE.Vector3(0, 0.42, 0));
    system.add(mesh, halo, hit, num);
    pickables.push(hit);
    beacons.push({ mesh, mat, halo, haloMat: halo.material as THREE.SpriteMaterial, num, numMat: num.material as THREE.SpriteMaterial, base: p.clone() });
  });

  const pulse = sprite(glow, BONE, 0.95, 0.42);
  system.add(pulse);

  root.add(dustCloud(70, 207, accent));
  studioLights(root, accent);

  let cutAmount = 0;
  return {
    root,
    pickables,
    update: (time, state) => {
      system.rotation.y = time * 0.05;
      const live = Math.max(1, Math.min(HOPS, state.count));
      const active = Math.max(0, Math.min(live - 1, state.active));
      beacons.forEach((b, i) => {
        const isLive = i < live;
        const isActive = i === active && isLive;
        const isFocus = i === state.focus;
        const target = isActive ? 1.95 : isFocus ? 1.5 : isLive ? 1.08 : 0.76;
        b.mesh.scale.setScalar(target * (1 + Math.sin(time * 1.6 + i) * 0.04));
        b.mat.emissiveIntensity = (isLive ? (isActive ? 2.4 : 1.1) : 0.25) * (1 - cutAmount * 0.6);
        b.haloMat.opacity = (isActive ? 0.95 : isLive ? 0.55 : 0.15) * (0.85 + 0.15 * Math.sin(time * 2 + i)) * (1 - cutAmount * 0.5);
        b.halo.scale.setScalar(0.9 * (isActive ? 1.7 : isLive ? 1 : 0.65));
        b.numMat.opacity = (isLive ? 0.98 : 0.32) * (1 - cutAmount * 0.55);
        b.num.scale.setScalar(isActive ? 0.5 : 0.38);
      });
      hoops.forEach((hoop, i) => {
        hoop.mat.opacity = (i < live ? 0.32 : 0.11) * (0.85 + 0.15 * Math.sin(time * 0.9 + i)) * (1 - cutAmount * 0.4);
      });
      ribbonMat.opacity = (0.24 + 0.09 * Math.sin(time * 0.8)) * (1 - cutAmount * 0.7);
      edgeMat.opacity = (0.5 - 0.25 * cutAmount) * (0.9 + 0.1 * Math.sin(time * 1.1));
      const liveU = Math.min(0.985, active / (HOPS - 1));
      const u = ((time * 0.2) % 1) * liveU;
      pulse.position.copy(curve.getPointAt(u));
      (pulse.material as THREE.SpriteMaterial).opacity = (0.68 + Math.sin(time * 3) * 0.2) * (1 - cutAmount * 0.5);
      pulse.scale.setScalar(0.42 + Math.sin(time * 3.2) * 0.05);
      sun.halo.scale.setScalar(0.34 * (7.2 + Math.sin(time * 1.2) * 0.3));
      sun.inner.scale.setScalar(0.34 * (3.2 + Math.sin(time * 1.8) * 0.14));
      cutAmount += ((state.cut ? 1 : 0) - cutAmount) * 0.08;
      hole.group.visible = cutAmount > 0.02;
      hole.group.scale.setScalar(0.55 + cutAmount * 0.45);
      hole.disk.rotation.y = time * 0.6;
      hole.diskShader.uniforms.uTime.value = time;
      hole.diskMats.forEach((mat, index) => {
        mat.opacity = (0.28 - index * 0.045) * cutAmount;
      });
      (hole.photon.material as THREE.MeshBasicMaterial).opacity = 0.95 * cutAmount;
      (hole.photonCyan.material as THREE.MeshBasicMaterial).opacity = 0.6 * cutAmount;
      (hole.lens.material as THREE.MeshBasicMaterial).opacity = 0.5 * cutAmount;
      (hole.halo.material as THREE.SpriteMaterial).opacity = 0.5 * cutAmount;
      sun.group.visible = cutAmount < 0.9;
      sun.group.scale.setScalar(Math.max(0.05, 1 - cutAmount));
    },
  };
}

/* ---- atlas: constellation cage ------------------------------------------ */
function buildAtlasPlanets(glow: THREE.Texture, accent: number): Built {
  const root = new THREE.Group();
  const system = new THREE.Group();
  root.add(system);

  // Faceted core
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.9, 1),
    physical(0x241d52, {
      roughness: 0.2, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.1,
      emissive: 0x3a2a9a, emissiveIntensity: 0.55, flatShading: true,
    }),
  );
  system.add(core);
  const coreEdges = edgeLines(new THREE.IcosahedronGeometry(0.95, 1), accent, 0.55);
  system.add(coreEdges);
  const coreRim = rimShell(1.04, 0x8f7dff, 2.3);
  system.add(coreRim);
  const coreHalo = sprite(glow, accent, 0.4, 3.6);
  system.add(coreHalo);

  // Sixteen nodes on a Fibonacci shell
  const N = 16;
  const SHELL = 2.32;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < N; i += 1) {
    const y = 1 - (i / (N - 1)) * 2;
    const rr = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    pts.push(new THREE.Vector3(Math.cos(theta) * rr * SHELL, y * SHELL * 0.8, Math.sin(theta) * rr * SHELL));
  }

  // Nearest-neighbour cage edges
  const edgeSet = new Set<string>();
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < N; i += 1) {
    const sorted = pts
      .map((p, j) => ({ j, d: i === j ? Infinity : p.distanceTo(pts[i]) }))
      .sort((a, b) => a.d - b.d);
    for (let k = 0; k < 2; k += 1) {
      const j = sorted[k].j;
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        pairs.push([Math.min(i, j), Math.max(i, j)]);
      }
    }
  }
  const edgeMats: THREE.LineBasicMaterial[] = [];
  pairs.forEach(([i, j]) => {
    const a = pts[i];
    const b = pts[j];
    const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(SHELL * 1.04);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const mat = new THREE.LineBasicMaterial({
      color: accent, transparent: true, opacity: 0.2,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    system.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(10)), mat));
    edgeMats.push(mat);
  });

  // Pulses travelling along a few cage edges
  const pulses: Array<{ sprite: THREE.Sprite; curve: THREE.QuadraticBezierCurve3; offset: number; speed: number; mat: THREE.SpriteMaterial }> = [];
  pairs.forEach(([i, j], index) => {
    if (index % 3 !== 0) return;
    const a = pts[i];
    const b = pts[j];
    const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(SHELL * 1.04);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const sp = sprite(glow, BONE, 0.85, 0.28);
    system.add(sp);
    pulses.push({ sprite: sp, curve, offset: (index * 0.13) % 1, speed: 0.16 + (index % 5) * 0.025, mat: sp.material as THREE.SpriteMaterial });
  });

  // Nodes
  const palette = [accent, 0x7ce7ff, BONE, MINT, AMBER, 0xff9ecb, 0x7b86c9, 0xd6ecff];
  const nodes: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    halo: THREE.Sprite;
    haloMat: THREE.SpriteMaterial;
    ring: THREE.Mesh;
    ring2: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    ring2Mat: THREE.MeshBasicMaterial;
    base: THREE.Vector3;
  }> = [];
  const pickables: THREE.Object3D[] = [];
  pts.forEach((p, i) => {
    const color = palette[i % palette.length];
    const mat = gloss(color, 0.22, 0.36);
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.155, 0), mat);
    mesh.position.copy(p);
    const halo = sprite(glow, color, 0.45, 0.85);
    halo.position.copy(p);
    const ringMat = basic(color, 0.8);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.01, 4, 42), ringMat);
    ring.position.copy(p);
    ring.visible = false;
    const ring2Mat = basic(BONE, 0.65);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.008, 4, 42), ring2Mat);
    ring2.position.copy(p);
    ring2.rotation.y = Math.PI / 2;
    ring2.visible = false;
    const hit = hitSphere(0.38, i);
    hit.position.copy(p);
    system.add(mesh, halo, ring, ring2, hit);
    pickables.push(hit);
    nodes.push({ mesh, mat, halo, haloMat: halo.material as THREE.SpriteMaterial, ring, ring2, ringMat, ring2Mat, base: p.clone() });
  });

  // Armillary tick bands
  const bandDefs = [
    { radius: 2.96, tilt: [0.44, 0, 0.22], color: accent, op: 0.24, dir: 1 },
    { radius: 3.14, tilt: [-0.52, 0, -0.3], color: 0xdfe9ff, op: 0.13, dir: -1 },
  ];
  const bandSpinners: Array<{ group: THREE.Group; dir: number }> = [];
  bandDefs.forEach((def) => {
    const pivot = new THREE.Group();
    pivot.rotation.set(def.tilt[0], def.tilt[1], def.tilt[2]);
    const spinner = new THREE.Group();
    spinner.add(ringLine(def.radius, def.color, def.op));
    const tickCount = def.dir > 0 ? 36 : 18;
    for (let k = 0; k < tickCount; k += 1) {
      const a = (k / tickCount) * Math.PI * 2;
      const major = def.dir > 0 && k % 3 === 0;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(major ? 0.12 : 0.06, 0.012, 0.012),
        basic(major ? BONE : def.color, major ? 0.45 : 0.28),
      );
      tick.position.set(Math.cos(a) * def.radius, 0, Math.sin(a) * def.radius);
      tick.rotation.y = -a;
      spinner.add(tick);
    }
    pivot.add(spinner);
    system.add(pivot);
    bandSpinners.push({ group: spinner, dir: def.dir });
  });

  root.add(dustCloud(80, 317, accent));
  studioLights(root, accent, 0x8f7dff);

  return {
    root,
    pickables,
    update: (time, state) => {
      system.rotation.y = time * 0.07;
      core.rotation.y = -time * 0.16;
      core.rotation.x = time * 0.05;
      coreEdges.rotation.y = core.rotation.y;
      coreEdges.rotation.x = core.rotation.x;
      coreHalo.scale.setScalar(3.5 + Math.sin(time * 1.1) * 0.22);
      const focus = Math.max(0, Math.min(N - 1, state.focus));
      nodes.forEach((node, i) => {
        const isFocus = i === focus;
        const isActive = i === state.active && state.active !== state.focus;
        node.mesh.rotation.y = time * 0.5 + i;
        node.mesh.rotation.x = Math.sin(time * 0.5 + i * 0.7) * 0.35;
        const target = isFocus ? 1.95 : isActive ? 1.4 : 1;
        node.mesh.scale.setScalar(target * (1 + Math.sin(time * 1.5 + i * 0.8) * 0.05));
        node.mat.emissiveIntensity = isFocus ? 2.4 : isActive ? 1.6 : 0.7;
        node.haloMat.opacity = (isFocus ? 0.9 : isActive ? 0.65 : 0.36) * (0.88 + 0.12 * Math.sin(time * 1.8 + i));
        node.halo.scale.setScalar(0.85 * (isFocus ? 1.9 : 1));
        node.ring.visible = isFocus;
        node.ring2.visible = isFocus;
        if (isFocus) {
          node.ring.rotation.set(Math.PI / 2 + Math.sin(time * 0.8) * 0.3, time * 0.9, 0);
          node.ring2.rotation.set(0, Math.PI / 2, time * -0.8);
          const sc = 1 + Math.sin(time * 2.4) * 0.12;
          node.ring.scale.setScalar(sc);
          node.ring2.scale.setScalar(sc);
          node.ringMat.opacity = 0.85;
          node.ring2Mat.opacity = 0.6;
        }
      });
      edgeMats.forEach((mat, i) => {
        mat.opacity = 0.15 + 0.06 * Math.sin(time * 0.8 + i * 0.9);
      });
      pulses.forEach((pulse) => {
        const u = (time * pulse.speed + pulse.offset) % 1;
        pulse.sprite.position.copy(pulse.curve.getPoint(u));
        pulse.mat.opacity = 0.25 + Math.sin(u * Math.PI) * 0.6;
        pulse.sprite.scale.setScalar(0.22 + Math.sin(u * Math.PI) * 0.12);
      });
      bandSpinners.forEach((band) => {
        band.group.rotation.y = time * 0.12 * band.dir;
      });
    },
  };
}

/* ---- drift: split comparison with drifting shards ----------------------- */
function buildDriftPlanets(glow: THREE.Texture, accent: number): Built {
  const root = new THREE.Group();

  // Wire floor
  const floorMat = wire(accent, 0.1);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.6, 10, 4), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.72;
  root.add(floor);

  const makeBody = (x: number, color: number, flip: boolean) => {
    const group = new THREE.Group();
    group.position.set(x, 0.16, 0);
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.84, 2),
      physical(0x191f33, {
        roughness: 0.3, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.14,
        flatShading: true, emissive: color, emissiveIntensity: 0.14,
      }),
    );
    const shell = edgeLines(new THREE.IcosahedronGeometry(0.9, 1), color, 0.4);
    const rim = rimShell(0.99, color, 2.2);
    const ringMat = basic(color, 0.5);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.012, 6, 110), ringMat);
    ring.rotation.set(Math.PI / 2 + (flip ? 0.38 : -0.3), flip ? 0.35 : -0.28, 0);
    const extraMat = basic(BONE, 0.26);
    const extra = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.006, 4, 90), extraMat);
    extra.rotation.set(0.45, flip ? -0.5 : 0.5, 0.28);
    const halo = sprite(glow, color, 0.24, 3.0);
    group.add(core, shell, rim, ring, extra, halo);
    return { group, core, shell, ring, ringMat, extra, extraMat, halo };
  };
  const before = makeBody(-1.62, 0x8f9ee8, false);
  const after = makeBody(1.62, accent, true);
  root.add(before.group, after.group);

  // Seam nodes
  const NODE_COUNT = 7;
  const nodePalette = [accent, BONE, VIOLET];
  const seamPos: THREE.Vector3[] = [];
  const nodes: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; halo: THREE.Sprite; haloMat: THREE.SpriteMaterial }> = [];
  for (let i = 0; i < NODE_COUNT; i += 1) {
    const y = 1.3 - i * 0.43;
    const p = new THREE.Vector3(Math.sin(i * 0.95) * 0.3, y, Math.cos(i * 0.75) * 0.16);
    seamPos.push(p);
    const mat = gloss(VIOLET, 0.28, 0.24);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 18), mat);
    mesh.position.copy(p);
    const halo = sprite(glow, VIOLET, 0.4, 0.8);
    halo.position.copy(p);
    root.add(mesh, halo);
    nodes.push({ mesh, mat, halo, haloMat: halo.material as THREE.SpriteMaterial });
  }
  // Curved links from the seam to both bodies
  const linkMats: THREE.LineBasicMaterial[] = [];
  seamPos.forEach((p) => {
    [-1.62, 1.62].forEach((x) => {
      const target = new THREE.Vector3(x, 0.16, 0);
      const from = p.clone();
      const mid = from.clone().add(target).multiplyScalar(0.5);
      mid.y += (p.y - 0.16) * 0.28;
      mid.z += 0.34;
      const curve = new THREE.QuadraticBezierCurve3(from, mid, target);
      const mat = new THREE.LineBasicMaterial({
        color: x < 0 ? 0x8f9ee8 : accent, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)), mat));
      linkMats.push(mat);
    });
  });

  // Drifting shards in the seam
  const shardRand = seeded(523);
  const shards: Array<{ mesh: THREE.Mesh; phase: number; radius: number; y: number; speed: number; spin: number }> = [];
  for (let i = 0; i < 20; i += 1) {
    const color = i % 3 === 0 ? BONE : i % 3 === 1 ? accent : 0x8f9ee8;
    const mesh = new THREE.Mesh(
      new THREE.TetrahedronGeometry(0.05 + (i % 3) * 0.02, 0),
      physical(color, { roughness: 0.3, metalness: 0.5, clearcoat: 0.8, emissive: color, emissiveIntensity: 0.25 }),
    );
    root.add(mesh);
    shards.push({
      mesh,
      phase: shardRand() * Math.PI * 2,
      radius: 0.52 + (i % 4) * 0.17,
      y: -1.2 + shardRand() * 2.5,
      speed: 0.55 + (i % 4) * 0.16,
      spin: 0.6 + shardRand() * 0.9,
    });
  }

  // Scan ring and pulse travelling up the seam
  const scanRingMat = basic(WHITE, 0.3);
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.012, 5, 72), scanRingMat);
  scanRing.rotation.x = Math.PI / 2;
  root.add(scanRing);
  const seamPulse = sprite(glow, WHITE, 0.5, 0.85);
  root.add(seamPulse);

  studioLights(root, accent, 0x8f9ee8);

  return {
    root,
    update: (time, state) => {
      before.core.rotation.y = time * 0.2;
      before.core.rotation.x = Math.sin(time * 0.3) * 0.14;
      after.core.rotation.y = -time * 0.17;
      after.core.rotation.x = Math.sin(time * 0.26 + 1) * 0.14;
      before.shell.rotation.copy(before.core.rotation);
      after.shell.rotation.copy(after.core.rotation);
      before.ring.rotation.z = time * 0.12;
      after.ring.rotation.z = -time * 0.1;
      before.extra.rotation.z = -time * 0.08;
      after.extra.rotation.z = time * 0.09;
      before.halo.scale.setScalar(2.9 + Math.sin(time * 1.1) * 0.18);
      after.halo.scale.setScalar(2.9 + Math.sin(time * 1.1 + 1.4) * 0.18);
      before.ringMat.opacity = 0.4 + Math.sin(time * 0.9) * 0.1;
      after.ringMat.opacity = 0.42 + Math.sin(time * 0.9 + 1) * 0.1;

      const added = Math.max(0, Math.min(NODE_COUNT, state.count));
      const removed = Math.max(0, Math.min(NODE_COUNT - added, state.focus));
      nodes.forEach((node, i) => {
        const isNew = i < added;
        const isOld = i >= NODE_COUNT - removed;
        const color = isNew ? accent : isOld ? BONE : VIOLET;
        node.mat.color.setHex(color);
        node.mat.emissive.setHex(color);
        node.mat.emissiveIntensity = isNew ? 1.9 : isOld ? 1.2 : 0.5;
        node.haloMat.color.setHex(color);
        node.haloMat.opacity = isNew ? 0.82 : isOld ? 0.58 : 0.2;
        node.mesh.scale.setScalar(1 + Math.sin(time * 1.7 + i) * 0.1);
        node.halo.scale.setScalar(0.8 * (isNew ? 1.35 : isOld ? 1.1 : 0.8));
      });
      linkMats.forEach((mat, i) => {
        mat.opacity = 0.1 + Math.abs(Math.sin(time * 0.8 + i * 0.7)) * 0.1;
      });
      shards.forEach((shard) => {
        const angle = shard.phase + time * shard.speed;
        const yy = ((shard.y + 1.2 + time * 0.18) % 2.5) - 1.2;
        shard.mesh.position.set(Math.cos(angle) * shard.radius, yy, Math.sin(angle) * 0.42);
        shard.mesh.rotation.set(time * shard.spin, angle, time * shard.spin * 0.6);
        shard.mesh.scale.setScalar(0.85 + Math.sin(angle * 2) * 0.2);
      });
      const scanY = -1.4 + ((time * 0.2) % 1) * 2.9;
      scanRing.position.y = scanY;
      scanRingMat.opacity = 0.18 + Math.abs(Math.sin(time * 0.5)) * 0.14;
      const pulseY = -1.35 + ((time * 0.32) % 1) * 2.8;
      seamPulse.position.set(Math.sin(pulseY * 1.4) * 0.3, pulseY, Math.cos(pulseY * 1.2) * 0.18);
      (seamPulse.material as THREE.SpriteMaterial).opacity = 0.3 + Math.sin(time * 2) * 0.1;
      seamPulse.scale.setScalar(0.55 + Math.sin(time * 3) * 0.06);
      floorMat.opacity = 0.08 + Math.sin(time * 0.7) * 0.025;
    },
  };
}


/* ---- prism: beam-splitting command crystal ------------------------------ */
function buildPrismPlanets(glow: THREE.Texture, accent: number): Built {
  const root = new THREE.Group();
  const system = new THREE.Group();
  system.rotation.set(0.06, -0.18, 0);
  root.add(system);

  // Crystal
  const crystal = new THREE.Group();
  crystal.position.set(-0.1, 0.05, 0);
  crystal.rotation.set(0.42, 0.2, -0.38);
  const prismGeo = new THREE.CylinderGeometry(0.62, 0.62, 2.05, 6, 1);
  const prismMat = new THREE.MeshPhysicalMaterial({
    color: 0xcfe9ff, metalness: 0.05, roughness: 0.06, transparent: true, opacity: 0.28,
    clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 1, iridescenceIOR: 1.4,
    iridescenceThicknessRange: [120, 520], side: THREE.DoubleSide, depthWrite: false,
    emissive: 0x0e4a66, emissiveIntensity: 0.5, flatShading: true,
  });
  const prism = new THREE.Mesh(prismGeo, prismMat);
  crystal.add(prism);
  crystal.add(edgeLines(prismGeo, BONE, 0.95));
  const innerCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), basic(accent, 0.85));
  crystal.add(innerCrystal);
  const innerHalo = sprite(glow, accent, 0.55, 1.2);
  crystal.add(innerHalo);
  system.add(crystal);
  const prismHalo = sprite(glow, 0x9fdcff, 0.32, 3.4);
  prismHalo.position.set(-0.1, 0, 0);
  system.add(prismHalo);

  // Rune rings turning around the crystal
  const runeDefs = [
    { r: 1.24, tube: 0.009, color: accent, op: 0.5, tilt: [1.15, 0, 0.3], speed: 0.16 },
    { r: 1.54, tube: 0.008, color: BONE, op: 0.4, tilt: [0.62, 0.4, -0.5], speed: -0.12 },
    { r: 1.84, tube: 0.006, color: VIOLET, op: 0.3, tilt: [1.55, 0, -0.2], speed: 0.09 },
  ];
  const runeSpinners: Array<{ group: THREE.Group; speed: number }> = [];
  runeDefs.forEach((def) => {
    const pivot = new THREE.Group();
    pivot.rotation.set(def.tilt[0], def.tilt[1], def.tilt[2]);
    const spinner = new THREE.Group();
    const ringMat = basic(def.color, def.op);
    spinner.add(new THREE.Mesh(new THREE.TorusGeometry(def.r, def.tube, 5, 140), ringMat));
    const tickMat = basic(def.color, def.op * 0.95);
    for (let k = 0; k < 12; k += 1) {
      const a = (k / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.012), tickMat);
      tick.position.set(Math.cos(a) * def.r, Math.sin(a) * def.r, 0);
      tick.rotation.z = a;
      spinner.add(tick);
    }
    pivot.add(spinner);
    system.add(pivot);
    runeSpinners.push({ group: spinner, speed: def.speed });
  });

  // Incoming light beam
  const beamY = -0.18;
  const beamZ = 0.08;
  const beamCoreMat = basic(0xd6ecff, 0.62);
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 3.4, 10), beamCoreMat);
  beamCore.rotation.z = -Math.PI / 2;
  beamCore.position.set(-2.0, beamY, beamZ);
  const beamSoftMat = basic(0x8fc8ff, 0.14);
  const beamSoft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 12), beamSoftMat);
  beamSoft.rotation.z = -Math.PI / 2;
  beamSoft.position.copy(beamCore.position);
  system.add(beamCore, beamSoft);
  const photon = sprite(glow, BONE, 0.9, 0.34);
  system.add(photon);
  const entryGlow = sprite(glow, 0xd6ecff, 0.55, 1.1);
  entryGlow.position.set(-0.32, beamY, beamZ);
  system.add(entryGlow);

  // Spectral fan: one ray per command verb (scan, sever, check, techniques)
  const rayPalette = [0xd6ecff, 0xffb26b, 0x9ff0c8, 0xa78bfa];
  const rayAngles = [-0.5, -0.17, 0.16, 0.49];
  const RAY_LEN = 2.85;
  const rayOrigin = new THREE.Vector3(0.3, -0.02, 0.06);
  const UP = new THREE.Vector3(0, 1, 0);
  const rays: Array<{
    angle: number;
    core: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    soft: THREE.Mesh;
    softMat: THREE.MeshBasicMaterial;
    end: THREE.Sprite;
    endMat: THREE.SpriteMaterial;
  }> = [];
  rayAngles.forEach((angle, i) => {
    const color = rayPalette[i % rayPalette.length];
    const coreMat = basic(color, 0.5);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.014, RAY_LEN, 8), coreMat);
    const softMat = basic(color, 0.12);
    const soft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, RAY_LEN, 10), softMat);
    const endMat = new THREE.SpriteMaterial({
      map: glow, color, transparent: true, opacity: 0.4,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const end = new THREE.Sprite(endMat);
    system.add(core, soft, end);
    rays.push({ angle, core, coreMat, soft, softMat, end, endMat });
  });

  // Floating glyph shards orbiting the bench
  const glyphOrbit = new THREE.Group();
  glyphOrbit.rotation.set(0.46, 0, 0.22);
  glyphOrbit.add(ringLine(2.25, accent, 0.12));
  const glyphColors = [accent, BONE, VIOLET, MINT, accent, AMBER, BONE, VIOLET];
  const glyphs: Array<{ mesh: THREE.Mesh; angle: number; speed: number; y: number }> = [];
  for (let i = 0; i < 8; i += 1) {
    const color = glyphColors[i % glyphColors.length];
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      physical(color, { roughness: 0.25, metalness: 0.5, clearcoat: 0.9, emissive: color, emissiveIntensity: 0.4 }),
    );
    glyphOrbit.add(mesh);
    glyphs.push({ mesh, angle: (i / 8) * Math.PI * 2, speed: 0.16 + (i % 3) * 0.04, y: ((i % 3) - 1) * 0.46 });
  }
  system.add(glyphOrbit);

  // Hex workbench outline
  const hexPts = (radius: number, y: number) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 6; k += 1) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
    }
    return pts;
  };
  root.add(line(hexPts(2.0, -1.7), accent, 0.2));
  root.add(line(hexPts(1.42, -1.7), BONE, 0.12));

  // Dust and light
  root.add(dustCloud(48, 431, accent));
  studioLights(root, accent, 0x9fdcff);
  const warm = new THREE.PointLight(0xfff0d8, 12, 20);
  warm.position.set(0, 2.2, 3);
  root.add(warm);

  return {
    root,
    update: (time, state) => {
      crystal.rotation.y = 0.2 + time * 0.11;
      crystal.position.y = 0.05 + Math.sin(time * 0.7) * 0.05;
      innerCrystal.rotation.y = -time * 0.35;
      innerCrystal.rotation.x = time * 0.2;
      innerHalo.scale.setScalar(1.1 + Math.sin(time * 1.8) * 0.14);
      prismHalo.scale.setScalar(3.3 + Math.sin(time * 1.1) * 0.2);
      prismMat.opacity = 0.24 + Math.sin(time * 0.8) * 0.04;
      runeSpinners.forEach((item, i) => {
        item.group.rotation.z = time * item.speed + i * 0.4;
      });
      const phase = (time * 0.55) % 1;
      photon.position.set(-3.7 + phase * 3.4, beamY, beamZ);
      (photon.material as THREE.SpriteMaterial).opacity = 0.5 + Math.sin(phase * Math.PI) * 0.4;
      photon.scale.setScalar(0.3 + Math.sin(phase * Math.PI) * 0.1);
      beamCoreMat.opacity = 0.55 + Math.sin(time * 1.3) * 0.1;
      beamSoftMat.opacity = 0.11 + Math.sin(time * 0.9) * 0.03;
      entryGlow.scale.setScalar(1.05 + Math.sin(time * 2) * 0.14);
      const focus = Math.max(0, Math.min(rays.length - 1, state.focus));
      rays.forEach((ray, i) => {
        const isFocus = i === focus;
        const a = ray.angle + Math.sin(time * 0.8 + i * 1.2) * 0.015;
        const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
        const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir);
        const thick = isFocus ? 2.15 : 1;
        for (const part of [ray.core, ray.soft] as THREE.Mesh[]) {
          part.quaternion.copy(quat);
          part.position.copy(rayOrigin).addScaledVector(dir, RAY_LEN / 2);
          part.scale.set(thick, 1, thick);
        }
        ray.end.position.copy(rayOrigin).addScaledVector(dir, RAY_LEN + 0.04);
        const pulse = 0.85 + Math.sin(time * 2.2 + i) * 0.15;
        ray.coreMat.opacity = isFocus ? 0.95 : 0.28;
        ray.softMat.opacity = isFocus ? 0.26 : 0.07;
        ray.endMat.opacity = (isFocus ? 0.9 : 0.26) * pulse;
        ray.end.scale.setScalar((isFocus ? 1.1 : 0.55) * (0.9 + 0.12 * Math.sin(time * 2.4 + i)));
      });
      glyphs.forEach((glyph, i) => {
        const a = glyph.angle + time * glyph.speed;
        glyph.mesh.position.set(Math.cos(a) * 2.25, glyph.y + Math.sin(time * 0.9 + i) * 0.08, Math.sin(a) * 2.25);
        glyph.mesh.rotation.set(time * 0.6 + i, a, time * 0.4);
        glyph.mesh.scale.setScalar(1 + Math.sin(time * 1.7 + i) * 0.12);
      });
      glyphOrbit.rotation.y = time * 0.02;
    },
  };
}

/* ---- bloom: phyllotaxis bloom ------------------------------------------- */
function buildBloomPlanets(glow: THREE.Texture, dust: THREE.Texture, accent: number): Built {
  const root = new THREE.Group();
  const system = new THREE.Group();
  system.rotation.x = 0.3;
  root.add(system);

  // Stem and calyx
  const stemMat = physical(0x23413b, { roughness: 0.45, metalness: 0.35, clearcoat: 0.5, emissive: 0x0b2a24, emissiveIntensity: 0.6 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.55, 12), stemMat);
  stem.position.y = -0.92;
  const calyx = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), stemMat);
  calyx.scale.set(1, 0.55, 1);
  calyx.position.y = -0.2;
  system.add(stem, calyx);

  // Petals in golden-angle phyllotaxis
  const COUNT = 18;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const palette = [0x3fe0b0, 0x3fb4ff, 0x8a6bff, 0xff5fa8, 0xff9440, 0xffd489].map((hex) => new THREE.Color(hex));
  const petalGeo = new THREE.SphereGeometry(0.32, 18, 12);
  const petals: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    base: THREE.Vector3;
    baseScale: THREE.Vector3;
    color: THREE.Color;
    r: number;
    theta: number;
  }> = [];
  const pickables: THREE.Object3D[] = [];
  for (let i = 0; i < COUNT; i += 1) {
    const theta = i * golden;
    const r = 0.42 + 1.95 * Math.sqrt(i / (COUNT - 1));
    const y = 0.72 * (1 - Math.pow(r / 2.55, 2)) - 0.15;
    const color = palette[i % palette.length].clone().lerp(new THREE.Color(accent), 0.08);
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: 0.34, metalness: 0.42,
      emissive: color.clone().multiplyScalar(0.18), emissiveIntensity: 1,
    });
    const mesh = new THREE.Mesh(petalGeo, mat);
    const size = 0.7 + 0.5 * (i / (COUNT - 1));
    mesh.scale.set(size, 0.36 * size, 1.7 * size);
    mesh.position.set(Math.cos(theta) * r, y + 0.1, Math.sin(theta) * r);
    mesh.rotation.order = "YXZ";
    mesh.rotation.y = Math.PI / 2 - theta;
    mesh.rotation.x = -0.62 + 0.62 * (r / 2.4);
    mesh.userData.index = i;
    system.add(mesh);
    pickables.push(mesh);
    petals.push({ mesh, mat, base: mesh.position.clone(), baseScale: mesh.scale.clone(), color, r, theta });
  }

  // Seed head
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 24, 18),
    physical(0xffe8bd, {
      roughness: 0.25, metalness: 0.3, clearcoat: 1, emissive: 0xffc978, emissiveIntensity: 1.5,
    }),
  );
  center.position.y = 0.24;
  const centerHalo = sprite(glow, 0xfff0cf, 0.7, 1.9);
  centerHalo.position.y = 0.26;
  system.add(center, centerHalo);
  for (let k = 0; k < 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const stamen = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 10, 8),
      basic(k % 2 ? BONE : accent, 0.95),
    );
    stamen.position.set(Math.cos(a) * 0.36, 0.3 + Math.sin(k * 1.7) * 0.04, Math.sin(a) * 0.36);
    system.add(stamen);
  }

  // Focus marker under the selected petal
  const focusRingMat = basic(BONE, 0.9);
  const focusRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.012, 6, 56), focusRingMat);
  focusRing.rotation.x = -Math.PI / 2;
  system.add(focusRing);

  // Ground rings
  root.add(ringLine(1.35, accent, 0.16, -1.58));
  root.add(ringLine(1.95, BONE, 0.1, -1.58));

  // Pollen drifting up from the bloom
  const POLLEN = 48;
  const pollenGeo = new THREE.BufferGeometry();
  const pollenPos = new Float32Array(POLLEN * 3);
  const pollenRand = seeded(881);
  const pollenSeed: Array<{ x: number; z: number; y: number; speed: number; amp: number }> = [];
  for (let i = 0; i < POLLEN; i += 1) {
    pollenSeed.push({
      x: (pollenRand() * 2 - 1) * 2.6,
      z: (pollenRand() * 2 - 1) * 2.0,
      y: pollenRand() * 2.4 - 0.6,
      speed: 0.1 + pollenRand() * 0.16,
      amp: 0.1 + pollenRand() * 0.2,
    });
  }
  pollenGeo.setAttribute("position", new THREE.BufferAttribute(pollenPos, 3));
  const pollenMat = new THREE.PointsMaterial({
    color: 0xffefcf, size: 0.11, map: dust, transparent: true, opacity: 0.65,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  });
  const pollen = new THREE.Points(pollenGeo, pollenMat);
  pollen.frustumCulled = false;
  root.add(pollen);

  root.add(dustCloud(46, 577, accent, 3.4, 3.0));
  studioLights(root, accent, 0x8f7dff);
  const warmLight = new THREE.PointLight(0xffd9a0, 14, 16);
  warmLight.position.set(0, 2.2, 2.6);
  root.add(warmLight);

  return {
    root,
    pickables,
    update: (time, state) => {
      system.rotation.y = time * 0.055;
      const focus = Math.max(0, Math.min(COUNT - 1, state.focus));
      petals.forEach((petal, i) => {
        const isFocus = i === focus;
        const breathe = 1 + Math.sin(time * 1.3 + i * 0.7) * 0.025;
        const lift = isFocus ? 1.16 : 1;
        petal.mesh.scale.set(
          petal.baseScale.x * lift * breathe,
          petal.baseScale.y * lift * breathe,
          petal.baseScale.z * lift * breathe,
        );
        petal.mesh.position.y = petal.base.y + (isFocus ? 0.14 + Math.sin(time * 1.8) * 0.03 : 0);
        petal.mat.emissiveIntensity = isFocus ? 1.6 : 0.5 + Math.sin(time * 1.1 + i) * 0.1;
        if (isFocus) {
          petal.mat.emissive.copy(petal.color).lerp(new THREE.Color(BONE), 0.25);
        } else {
          petal.mat.emissive.copy(petal.color).multiplyScalar(0.18);
        }
      });
      const focused = petals[focus];
      const outX = Math.cos(focused.theta);
      const outZ = Math.sin(focused.theta);
      focusRing.position.set(
        focused.base.x + outX * 0.34,
        focused.base.y + 0.02,
        focused.base.z + outZ * 0.34,
      );
      focusRing.scale.setScalar(1 + Math.sin(time * 2.2) * 0.1);
      focusRingMat.opacity = 0.55 + Math.sin(time * 2.2) * 0.25;
      center.rotation.y = time * 0.3;
      centerHalo.scale.setScalar(1.8 + Math.sin(time * 1.4) * 0.2);
      const posAttr = pollenGeo.getAttribute("position") as THREE.BufferAttribute;
      pollenSeed.forEach((seed, i) => {
        const yy = ((seed.y + 0.6 + time * seed.speed) % 2.6) - 0.6;
        pollenPos[i * 3] = seed.x + Math.sin(time * 0.5 + i) * seed.amp;
        pollenPos[i * 3 + 1] = yy;
        pollenPos[i * 3 + 2] = seed.z + Math.cos(time * 0.4 + i * 1.3) * seed.amp;
      });
      posAttr.needsUpdate = true;
      pollenMat.opacity = 0.5 + Math.sin(time * 0.9) * 0.12;
    },
  };
}

/* ---- stack: layered architecture slabs ---------------------------------- */
function buildStackPlanets(glow: THREE.Texture, accent: number): Built {
  const root = new THREE.Group();
  const system = new THREE.Group();
  system.rotation.y = -0.3;
  root.add(system);

  const LAYERS = 5;
  const slabPalette = [accent, BONE, 0x7b86c9, accent, BONE];
  const slabs: Array<{
    group: THREE.Group;
    baseY: number;
    edgeMat: THREE.LineBasicMaterial;
    rimMat: THREE.MeshBasicMaterial;
    markMat: THREE.SpriteMaterial;
    mark: THREE.Sprite;
    etchMat: THREE.MeshBasicMaterial;
  }> = [];
  for (let i = 0; i < LAYERS; i += 1) {
    const y = -1.32 + i * 0.66;
    const radius = 1.24 - Math.abs(i - 2) * 0.1;
    const color = slabPalette[i % slabPalette.length];
    const group = new THREE.Group();
    group.position.y = y;
    const slabGeo = new THREE.CylinderGeometry(radius, radius, 0.085, 6, 1);
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x1a2234, roughness: 0.28, metalness: 0.72,
      emissive: new THREE.Color(color).multiplyScalar(0.14),
      emissiveIntensity: 0.9, flatShading: true,
    });
    const slab = new THREE.Mesh(slabGeo, slabMat);
    group.add(slab);
    const edgeMat = new THREE.LineBasicMaterial({
      color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    group.add(new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), edgeMat));
    const rimMat = basic(color, 0.55);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.985, 0.012, 6, 96), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.05;
    group.add(rim);
    const etchMat = basic(color, 0.32);
    const etch = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.55, 0.007, 4, 64), etchMat);
    etch.rotation.x = Math.PI / 2;
    etch.position.y = 0.048;
    group.add(etch);
    const markMat = new THREE.SpriteMaterial({
      map: glow, color, transparent: true, opacity: 0.75,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const mark = new THREE.Sprite(markMat);
    mark.position.set(radius + 0.14, 0.1, 0);
    mark.scale.setScalar(0.55);
    group.add(mark);
    // corner rivets
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      const rivet = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), basic(color, 0.75));
      rivet.position.set(Math.cos(a) * radius * 0.82, 0.06, Math.sin(a) * radius * 0.82);
      group.add(rivet);
    }
    system.add(group);
    slabs.push({ group, baseY: y, edgeMat, rimMat, markMat, mark, etchMat });
  }

  // Vertical guide pillars at the hex corners
  const pillarMat = new THREE.LineBasicMaterial({
    color: BONE, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    const pts = [
      new THREE.Vector3(Math.cos(a) * 1.14, -1.52, Math.sin(a) * 1.14),
      new THREE.Vector3(Math.cos(a) * 1.14, 1.52, Math.sin(a) * 1.14),
    ];
    system.add(line(pts, BONE, 0.2));
  }

  // Central beam and tip
  const beamMat = basic(accent, 0.3);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.0, 12, 1, true), beamMat);
  const beamCoreMat = basic(0xfff4e0, 0.55);
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 4.0, 8, 1, true), beamCoreMat);
  system.add(beam, beamCore);
  const tip = sprite(glow, BONE, 0.85, 0.72);
  tip.position.y = 2.0;
  system.add(tip);

  // Twin helix around the spine
  const helices: THREE.Line[] = [];
  for (let h = 0; h < 2; h += 1) {
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 84; j += 1) {
      const u = j / 84;
      const a = u * Math.PI * 2 * 2.2 + h * Math.PI;
      const rad = 0.4 + 0.1 * Math.sin(u * Math.PI * 2);
      pts.push(new THREE.Vector3(Math.cos(a) * rad, -1.7 + u * 3.4, Math.sin(a) * rad));
    }
    const mat = new THREE.LineBasicMaterial({
      color: h ? accent : BONE, transparent: true, opacity: 0.26,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const ln = line(pts, h ? accent : BONE, 0.26);
    ln.material = mat;
    system.add(ln);
    helices.push(ln);
  }

  // Blueprint base rings with ticks
  root.add(ringLine(1.62, accent, 0.26, -1.72));
  root.add(ringLine(1.98, BONE, 0.13, -1.72));
  const baseTicks = new THREE.Group();
  for (let k = 0; k < 24; k += 1) {
    const a = (k / 24) * Math.PI * 2;
    const major = k % 6 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(major ? 0.032 : 0.012, 0.01, major ? 0.18 : 0.09),
      basic(major ? accent : BONE, major ? 0.5 : 0.25),
    );
    tick.position.set(Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8);
    tick.rotation.y = -a;
    baseTicks.add(tick);
  }
  baseTicks.position.y = -1.72;
  root.add(baseTicks);

  // Data motes rising along the beam
  const motes: Array<{ mesh: THREE.Mesh; y: number; speed: number; angle: number; rad: number }> = [];
  for (let i = 0; i < 22; i += 1) {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.034, 0),
      basic(i % 2 ? accent : BONE, 0.75),
    );
    root.add(mesh);
    motes.push({
      mesh,
      y: -1.7 + ((i * 53) % 100) / 100 * 3.4,
      speed: 0.24 + (i % 4) * 0.08,
      angle: i * 2.4,
      rad: 0.55 + (i % 5) * 0.16,
    });
  }

  root.add(dustCloud(50, 649, accent));
  studioLights(root, accent, 0xffb26b);

  return {
    root,
    update: (time, state) => {
      system.rotation.y = -0.3 + Math.sin(time * 0.2) * 0.12;
      slabs.forEach((slab, i) => {
        slab.group.rotation.y = i * 0.42 + time * (i % 2 ? -0.07 : 0.07);
        slab.group.position.y = slab.baseY + Math.sin(time * 0.8 + i * 0.9) * 0.05;
        slab.edgeMat.opacity = 0.55 + Math.sin(time * 1.1 + i) * 0.2;
        slab.rimMat.opacity = 0.42 + Math.sin(time * 1.3 + i * 0.7) * 0.16;
        slab.etchMat.opacity = 0.24 + Math.sin(time * 0.9 + i) * 0.1;
        slab.markMat.opacity = 0.55 + Math.sin(time * 1.8 + i * 1.1) * 0.24;
        slab.mark.scale.setScalar(0.5 + Math.sin(time * 1.6 + i) * 0.07);
      });
      beamMat.opacity = 0.24 + Math.sin(time * 1.2) * 0.08;
      beamCoreMat.opacity = 0.45 + Math.sin(time * 1.6) * 0.12;
      tip.scale.setScalar(0.68 + Math.sin(time * 1.9) * 0.1);
      helices.forEach((helix, i) => {
        helix.rotation.y = time * (i === 0 ? 0.24 : -0.24);
      });
      baseTicks.rotation.y = time * 0.08;
      motes.forEach((mote, i) => {
        const yy = ((mote.y + 1.7 + time * mote.speed) % 3.4) - 1.7;
        const a = mote.angle + yy * 1.2;
        mote.mesh.position.set(Math.cos(a) * mote.rad, yy, Math.sin(a) * mote.rad);
        mote.mesh.rotation.set(time * 0.6 + i, a, time * 0.4);
        (mote.mesh.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(time * 1.4 + i) * 0.22;
      });
      if (state.motion === false) {
        helices.forEach((helix) => { helix.rotation.y = 0.4; });
      }
    },
  };
}

/* ---- horizon (wire): GT-style wire hole ---------------------------------- */
function buildHorizon(glow: THREE.Texture, mode: FigureMode, accent: number): Built {
  const root = new THREE.Group();
  root.rotation.x = 0.16;

  if (mode === "wireframe") {
    const palette = wirePalette(accent);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.08, 32, 24), wire(palette.hot, 0.55));
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1.16, 20, 14), wire(palette.base, 0.24));
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.5 + i * 0.36, 0.008, 4, 110),
        basic(i % 2 ? palette.base : palette.pale, 0.42 - i * 0.08),
      );
      ring.rotation.x = Math.PI / 2 + (i - 1) * 0.16;
      root.add(ring);
      rings.push(ring);
    }
    root.add(core, shell);
    return {
      root,
      update: (time) => {
        core.rotation.y = time * 0.1;
        shell.rotation.y = -time * 0.06;
        rings.forEach((ring, index) => {
          ring.rotation.z = time * (index % 2 ? -0.12 : 0.1);
          (ring.material as THREE.MeshBasicMaterial).opacity = 0.3 + Math.sin(time * 0.9 + index) * 0.1;
        });
      },
    };
  }

  const hole = holeBody(1.05, glow, accent);
  root.add(hole.group);

  const ring = ringLine(2.5, accent, 0.2);
  root.add(ring);

  const moonOrbit = new THREE.Group();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18), gloss(BONE, 0.3, 0.2));
  moon.position.set(2.5, 0, 0);
  const moonHalo = sprite(glow, BONE, 0.42, 0.9);
  moonHalo.position.copy(moon.position);
  moonOrbit.add(moon, moonHalo);
  root.add(moonOrbit);

  const dustPositions = new Float32Array(70 * 3);
  for (let i = 0; i < 70; i += 1) {
    const r = 2.9 + Math.random() * 3.4;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    dustPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    dustPositions[i * 3 + 1] = Math.cos(phi) * r * 0.6;
    dustPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  root.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: accent, size: 0.035, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })));

  const key = new THREE.DirectionalLight(0xe6efff, 3.2);
  key.position.set(-5, 6, 8);
  root.add(key, new THREE.AmbientLight(0x223055, 0.4));

  return {
    root,
    update: (time) => {
      hole.disk.rotation.y = time * 0.7;
      hole.diskShader.uniforms.uTime.value = time;
      hole.diskMats.forEach((mat, index) => {
        mat.opacity = (0.28 - index * 0.045) * (0.9 + Math.sin(time * 0.8 + index) * 0.1);
      });
      (hole.halo.material as THREE.SpriteMaterial).opacity = 0.4 + Math.sin(time * 0.9) * 0.05;
      (hole.photonCyan.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(time * 1.2) * 0.12;
      (hole.lens.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(time * 0.7) * 0.08;
      moonOrbit.rotation.y = time * 0.14;
      (moonHalo.material as THREE.SpriteMaterial).opacity = 0.3 + Math.sin(time * 1.6) * 0.08;
      (ring.material as THREE.LineBasicMaterial).opacity = 0.16 + Math.sin(time * 0.7) * 0.04;
    },
  };
}

/* ---- horizon: black hole with infall stream ----------------------------- */
function buildHorizonPlanets(glow: THREE.Texture, accent: number): Built {
  const root = new THREE.Group();

  const hole = holeBody(1.05, glow, accent);
  root.add(hole.group);

  const ring = ringLine(2.5, accent, 0.2);
  root.add(ring);
  const outerRing = ringLine(3.05, BONE, 0.1);
  outerRing.rotation.set(0.2, 0, 0.1);
  root.add(outerRing);

  const moonOrbit = new THREE.Group();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18), gloss(BONE, 0.3, 0.2));
  moon.position.set(2.5, 0, 0);
  const moonHalo = sprite(glow, BONE, 0.42, 0.9);
  moonHalo.position.copy(moon.position);
  moonOrbit.add(moon, moonHalo);
  moonOrbit.rotation.x = 0.06;
  root.add(moonOrbit);

  // Infalling particle stream
  const STREAM = 64;
  const streamPos = new Float32Array(STREAM * 3);
  const streamGeo = new THREE.BufferGeometry();
  streamGeo.setAttribute("position", new THREE.BufferAttribute(streamPos, 3));
  const streamMat = new THREE.PointsMaterial({
    color: 0xffd9a8, size: 0.075, map: glow, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  });
  const stream = new THREE.Points(streamGeo, streamMat);
  stream.frustumCulled = false;
  root.add(stream);

  root.add(dustCloud(48, 733, accent));
  const key = new THREE.DirectionalLight(0xe6efff, 3.2);
  key.position.set(-5, 6, 8);
  root.add(key, new THREE.AmbientLight(0x223055, 0.45));

  return {
    root,
    update: (time, state) => {
      hole.disk.rotation.y = time * 0.7;
      hole.diskShader.uniforms.uTime.value = time;
      hole.diskMats.forEach((mat, index) => {
        mat.opacity = (0.28 - index * 0.045) * (0.9 + Math.sin(time * 0.8 + index) * 0.1);
      });
      (hole.halo.material as THREE.SpriteMaterial).opacity = 0.4 + Math.sin(time * 0.9) * 0.05;
      (hole.photonCyan.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(time * 1.2) * 0.12;
      (hole.lens.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(time * 0.7) * 0.08;
      moonOrbit.rotation.y = time * 0.14;
      (moonHalo.material as THREE.SpriteMaterial).opacity = 0.3 + Math.sin(time * 1.6) * 0.08;
      (ring.material as THREE.LineBasicMaterial).opacity = 0.16 + Math.sin(time * 0.7) * 0.04;
      (outerRing.material as THREE.LineBasicMaterial).opacity = 0.08 + Math.sin(time * 0.5 + 1) * 0.03;
      const attr = streamGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < STREAM; i += 1) {
        const phase = (time * 0.17 + i / STREAM) % 1;
        const radius = 1.32 + (3.55 - 1.32) * phase;
        const angle = i * 2.39996 + phase * 5.4 + Math.sin(i * 1.7) * 0.4;
        const y = Math.sin(phase * Math.PI) * 0.42 * Math.cos(i * 1.3) + 0.12 * Math.sin(phase * 7 + i);
        streamPos[i * 3] = Math.cos(angle) * radius;
        streamPos[i * 3 + 1] = y - 0.04;
        streamPos[i * 3 + 2] = Math.sin(angle) * radius;
      }
      attr.needsUpdate = true;
      streamMat.opacity = 0.7 + Math.sin(time * 1.3) * 0.15;
      if (state.motion === false) {
        moonOrbit.rotation.y = 0.8;
      }
    },
  };
}

/* ---------------------------------------------------------------- fallback */
function smoothPath(points: [number, number][]) {
  return points
    .map((point, index) => {
      if (index === 0) return `M ${point[0]} ${point[1]}`;
      const previous = points[index - 1];
      const control = (previous[0] + point[0]) / 2;
      return `C ${control} ${previous[1]}, ${control} ${point[1]}, ${point[0]} ${point[1]}`;
    })
    .join(" ");
}

function polarPoint(cx: number, cy: number, rx: number, ry: number, angle: number): [number, number] {
  return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
}

function Fallback({ variant }: { variant: FigureVariant }) {
  const label = {
    orb: "Fleet orb: a wireframe globe with a seven-node orbit and comet",
    dish: "Survey dish: a wireframe bowl, sweep and sixteen contacts",
    ascent: "Escalation ascent: eight gate rings on a rising route through the constellation",
    atlas: "Account constellation: sixteen nodes, arcs and an orbital ring",
    drift: "Drift split: before and after panels joined by changed escalation edges",
    prism: "Command prism: a wireframe monolith with a scan plane and rings",
    bloom: "Primitive bloom: six interlocking rings with eighteen technique nodes",
    stack: "System stack: five alternating layers and a rising beam",
    horizon: "Event horizon: a black hole with an accretion disk and one surviving moon",
  }[variant];

  const title = {
    orb: "FLEET ORB",
    dish: "SURVEY DISH",
    ascent: "ESCALATION ASCENT",
    atlas: "ACCOUNT CONSTELLATION",
    drift: "DRIFT SPLIT",
    prism: "COMMAND PRISM",
    bloom: "PRIMITIVE BLOOM",
    stack: "SYSTEM STACK",
    horizon: "EVENT HORIZON",
  }[variant];

  const note = {
    orb: "07 NODES / 01 ORBIT",
    dish: "16 CONTACTS / SWEEP",
    ascent: "08 GATES / ONE ROUTE",
    atlas: "16 NODES / ONE FLEET",
    drift: "BEFORE / AFTER",
    prism: "114 RUNS / READ-ONLY",
    bloom: "18 NODES / SIX RINGS",
    stack: "FIVE LAYERS / ONE EXPORT",
    horizon: "0 ROUTES / 37 CUTS",
  }[variant];

  const nodes: [number, number][] = [
    [70, 378],
    [150, 342],
    [225, 366],
    [300, 286],
    [380, 310],
    [455, 220],
    [520, 186],
    [566, 138],
  ];

  const atlasNodes = Array.from({ length: 16 }, (_, index) => {
    const angle = index * 2.399 + 0.3;
    const radius = 0.42 + (index % 8) * 0.075;
    return polarPoint(320, 250, radius * 270, radius * 120, angle);
  });

  const orbitNodes = Array.from({ length: 7 }, (_, index) => {
    const angle = (index / 7) * Math.PI * 2 + 0.2;
    return polarPoint(320, 236, 214, 70, angle);
  });

  const bloomRings = [0, 30, 60, 90, 120, 150];

  const palette = wirePalette(VARIANT_ACCENT[variant]);
  const css = (hex: number) => `#${hex.toString(16).padStart(6, "0")}`;
  const theme = {
    "--fb-ink": css(palette.base),
    "--fb-pale": css(palette.pale),
    "--fb-hot": css(palette.hot),
  } as CSSProperties;

  return (
    <div className="fig-fallback" style={theme}>
      <svg
        viewBox="0 0 640 480"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={label}
      >
        <defs>
          <radialGradient id={`${variant}-bg`} cx="54%" cy="42%" r="72%">
            <stop offset="0" stopColor="#0d1633" />
            <stop offset="0.55" stopColor="#070b16" />
            <stop offset="1" stopColor="#03050b" />
          </radialGradient>
          <linearGradient id={`${variant}-line`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={css(palette.hot)} stopOpacity="0.9" />
            <stop offset="0.5" stopColor={css(palette.pale)} stopOpacity="0.95" />
            <stop offset="1" stopColor={css(palette.base)} stopOpacity="0.55" />
          </linearGradient>
          <radialGradient id={`${variant}-core`} cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor={css(palette.hot)} />
            <stop offset="0.45" stopColor={css(palette.pale)} />
            <stop offset="1" stopColor={css(palette.base)} stopOpacity="0" />
          </radialGradient>
          <filter id={`${variant}-glow`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="640" height="480" fill={`url(#${variant}-bg)`} />
        <g className="fb-grid" aria-hidden="true">
          {[80, 160, 240, 320, 400, 480, 560].map((x) => (
            <line key={`x${x}`} x1={x} y1="24" x2={x} y2="456" />
          ))}
          {[80, 160, 240, 320, 400].map((y) => (
            <line key={`y${y}`} x1="24" y1={y} x2="616" y2={y} />
          ))}
        </g>

        <g
          fill="none"
          stroke={`url(#${variant}-line)`}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${variant}-glow)`}
        >
          {variant === "orb" ? (
            <>
              <circle cx="320" cy="236" r="116" />
              <ellipse cx="320" cy="236" rx="116" ry="38" strokeOpacity=".55" />
              <ellipse cx="320" cy="236" rx="116" ry="78" strokeOpacity=".35" />
              <ellipse cx="320" cy="236" rx="38" ry="116" strokeOpacity=".55" />
              <ellipse cx="320" cy="236" rx="78" ry="116" strokeOpacity=".35" />
              <circle cx="320" cy="236" r="18" fill={`url(#${variant}-core)`} stroke="none" />
              <ellipse cx="320" cy="236" rx="214" ry="70" transform="rotate(-14 320 236)" strokeOpacity=".8" />
              {orbitNodes.map(([x, y], index) => (
                <circle key={`on${index}`} cx={x} cy={y} r={index === 6 ? 6 : 3.5} className={index === 6 ? "fb-accent" : "fb-node"} />
              ))}
              <path d="M468 158 L472 178 L492 182 L472 186 L468 206 L464 186 L444 182 L464 178 Z" className="fb-accent" stroke="none" />
              <path d="M160 132 L163 144 L175 147 L163 150 L160 162 L157 150 L145 147 L157 144 Z" className="fb-star" stroke="none" />
              <path d="M498 318 L501 328 L511 331 L501 334 L498 344 L495 334 L485 331 L495 328 Z" className="fb-star" stroke="none" />
              <circle cx="320" cy="418" r="42" strokeOpacity=".2" />
              <ellipse cx="320" cy="418" rx="78" ry="14" strokeOpacity=".15" />
            </>
          ) : null}

          {variant === "dish" ? (
            <>
              <path d="M126 258 Q320 96 514 258" strokeWidth="2" />
              <path d="M170 258 Q320 140 470 258" strokeOpacity=".55" />
              <path d="M214 258 Q320 184 426 258" strokeOpacity=".45" />
              <path d="M126 258 Q320 420 514 258" strokeOpacity=".18" />
              <line x1="320" y1="258" x2="320" y2="112" />
              <path d="M320 100 L330 116 L320 132 L310 116 Z" className="fb-accent" />
              <path d="M320 258 L320 392" strokeOpacity=".65" />
              <path d="M270 414 Q320 432 370 414" strokeOpacity=".5" />
              <ellipse cx="320" cy="258" rx="194" ry="26" strokeOpacity=".2" />
              <path d="M320 258 L500 258 A194 26 0 0 0 470 196 Z" className="fb-sweep" stroke="none" />
              <line x1="320" y1="258" x2="500" y2="258" strokeWidth="2" />
              {Array.from({ length: 16 }, (_, index) => {
                const angle = index * 2.399;
                const radius = 0.34 + (index % 6) * 0.11;
                const [x, y] = polarPoint(320, 274, radius * 360, radius * 110, angle);
                return <circle key={`contact${index}`} cx={x} cy={y} r={index % 5 === 0 ? 4 : 2.6} className={index % 5 === 0 ? "fb-accent" : "fb-node"} />;
              })}
            </>
          ) : null}

          {variant === "ascent" ? (
            <>
              <path d={smoothPath(nodes)} strokeWidth="2.2" />
              {Array.from({ length: 10 }, (_, index) => {
                const angle = index * 2.399 + 0.7;
                const radius = 0.76 + (index % 4) * 0.1;
                const [x, y] = polarPoint(320, 250, radius * 380, radius * 190, angle);
                const anchor = nodes[index % nodes.length];
                return (
                  <g key={`ctx${index}`}>
                    <line x1={x} y1={y} x2={anchor[0]} y2={anchor[1]} strokeOpacity=".12" />
                    <circle cx={x} cy={y} r="3" className="fb-node" />
                  </g>
                );
              })}
              {nodes.map(([x, y], index) => (
                <g key={`hop${index}`}>
                  <ellipse cx={x} cy={y + 13} rx="24" ry="7" strokeOpacity={index <= 3 ? ".6" : ".22"} />
                  <line x1={x} y1={y - 10} x2={x} y2={y + 10} strokeOpacity=".35" />
                  <path d={`M${x - 8} ${y - 8} L${x} ${y - 16} L${x + 8} ${y - 8} L${x} ${y}`} className={index <= 3 ? "fb-node" : "fb-dim"} />
                </g>
              ))}
              <line x1="566" y1="138" x2="566" y2="86" className="fb-accent" />
              <ellipse cx="566" cy="82" rx="16" ry="5" className="fb-accent" />
              <path d="M566 62 L569 76 L583 80 L569 84 L566 98 L563 84 L549 80 L563 76 Z" className="fb-accent" stroke="none" />
              <text className="fb-label" x="54" y="402">START</text>
              <text className="fb-label" x="520" y="118">ADMIN</text>
            </>
          ) : null}

          {variant === "atlas" ? (
            <>
              <ellipse cx="320" cy="250" rx="266" ry="100" strokeOpacity=".3" transform="rotate(-6 320 250)" />
              <ellipse cx="320" cy="250" rx="238" ry="86" strokeOpacity=".18" transform="rotate(6 320 250)" />
              <path
                d={atlasNodes
                  .map(([x, y], index) => {
                    if (index === 0) return `M ${x} ${y}`;
                    const [cx, cy] = atlasNodes[index - 1];
                    const mx = (cx + x) / 2 + (y - cy) * 0.14;
                    const my = (cy + y) / 2 - (x - cx) * 0.14;
                    return `Q ${mx} ${my} ${x} ${y}`;
                  })
                  .join(" ")}
                strokeOpacity=".22"
              />
              {atlasNodes.map(([x, y], index) => (
                <g key={`an${index}`}>
                  {index % 2 === 0 ? <line x1={x} y1={y} x2="320" y2="250" strokeOpacity=".08" /> : null}
                  <circle cx={x} cy={y} r={index % 4 === 0 ? 6 : 4} className={index % 4 === 0 ? "fb-accent" : "fb-node"} />
                </g>
              ))}
              <circle cx="320" cy="250" r="16" strokeOpacity=".8" />
              <circle cx="320" cy="250" r="6" className="fb-accent" />
              <ellipse cx="462" cy="214" rx="30" ry="12" strokeOpacity=".8" className="fb-accent" />
              <line x1="462" y1="214" x2="462" y2="176" strokeOpacity=".4" />
              <circle cx="462" cy="172" r="4" className="fb-accent" />
            </>
          ) : null}

          {variant === "drift" ? (
            <>
              <rect x="160" y="96" width="150" height="286" strokeOpacity=".45" />
              <rect x="330" y="96" width="150" height="286" strokeOpacity=".45" />
              {[96, 138, 180, 222, 264, 306, 348, 382].map((y) => (
                <g key={`dgrid${y}`}>
                  <line x1="160" y1={y} x2="310" y2={y} strokeOpacity=".14" />
                  <line x1="330" y1={y} x2="480" y2={y} strokeOpacity=".14" />
                </g>
              ))}
              {[235, 320, 405].map((x) => (
                <g key={`dcol${x}`}>
                  <line x1={x} y1="96" x2={x} y2="382" strokeOpacity=".12" />
                </g>
              ))}
              {[130, 174, 218, 262, 306, 350].map((y, index) => (
                <g key={`dr${y}`}>
                  <line x1={190 + (index % 2) * 34} y1={y} x2={360 + (index % 2) * 34} y2={y} strokeOpacity={index < 2 ? ".8" : ".2"} className={index < 2 ? "fb-accent" : undefined} />
                  <circle cx={190 + (index % 2) * 34} cy={y} r={index < 2 ? 5 : 3.5} className={index < 2 ? "fb-accent" : "fb-node"} />
                  <circle cx={360 + (index % 2) * 34} cy={y} r={index < 2 ? 5 : 3.5} className={index < 2 ? "fb-accent" : "fb-node"} />
                </g>
              ))}
              <line x1="320" y1="76" x2="320" y2="402" className="fb-accent" strokeOpacity=".65" />
              <text className="fb-label" x="235" y="414" textAnchor="middle">BEFORE</text>
              <text className="fb-label" x="405" y="414" textAnchor="middle">AFTER</text>
            </>
          ) : null}

          {variant === "horizon" ? (
            <>
              <ellipse cx="320" cy="236" rx="176" ry="34" strokeOpacity=".22" />
              <ellipse cx="320" cy="236" rx="148" ry="26" className="fb-accent" strokeOpacity=".75" />
              <circle cx="320" cy="236" r="82" fill="#000" stroke="#fff" strokeOpacity=".55" />
              <circle cx="320" cy="236" r="90" strokeOpacity=".2" />
              <circle cx="320" cy="236" r="100" strokeOpacity=".12" />
              <circle cx="398" cy="214" r="5" className="fb-accent" />
              <line x1="320" y1="58" x2="320" y2="118" strokeOpacity=".24" />
              <text className="fb-label" x="320" y="352" textAnchor="middle">0 ROUTES REMAIN</text>
              <text className="fb-label" x="320" y="372" textAnchor="middle" strokeOpacity=".55">EVENT HORIZON VERIFIED</text>
            </>
          ) : null}

          {variant === "prism" ? (
            <>
              <path d="M236 372 L236 138 L422 92 L422 326 Z" strokeWidth="2" />
              <path d="M236 138 L300 168 L486 122 L422 92" />
              <path d="M422 326 L486 356 L486 122" />
              <path d="M300 168 L300 402 L486 356" strokeOpacity=".55" />
              <path d="M258 250 L440 208" className="fb-accent" />
              <line x1="320" y1="40" x2="320" y2="440" strokeOpacity=".35" />
              <ellipse cx="320" cy="150" rx="136" ry="38" strokeOpacity=".26" />
              <ellipse cx="320" cy="250" rx="136" ry="38" strokeOpacity=".2" />
              <ellipse cx="320" cy="350" rx="136" ry="38" strokeOpacity=".14" />
              <path d="M236 360 L422 316 L486 346" strokeOpacity=".2" fill="var(--fb-ink, #7b86c9)" fillOpacity=".08" />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
                <rect
                  key={`mote${index}`}
                  x={index % 2 === 0 ? 188 + index * 34 : 524 - index * 12}
                  y={96 + index * 38}
                  width="4"
                  height="4"
                  className={index % 3 === 0 ? "fb-accent" : "fb-node"}
                />
              ))}
            </>
          ) : null}

          {variant === "bloom" ? (
            <>
              {bloomRings.map((rotation, index) => (
                <g key={`ring${index}`} transform={`rotate(${rotation} 320 238)`}>
                  <ellipse cx="320" cy="238" rx="188" ry="64" strokeOpacity={index % 2 === 0 ? ".8" : ".45"} />
                  {[0, 1, 2].map((node) => {
                    const angle = (node / 3) * Math.PI * 2 + index * 0.5;
                    const [x, y] = polarPoint(320, 238, 188, 64, angle);
                    return <circle key={`bn${index}-${node}`} cx={x} cy={y} r="3.4" className={node === 0 ? "fb-accent" : "fb-node"} />;
                  })}
                </g>
              ))}
              <circle cx="320" cy="238" r="24" strokeOpacity=".85" />
              <circle cx="320" cy="238" r="9" className="fb-accent" />
            </>
          ) : null}

          {variant === "stack" ? (
            <>
              {[0, 1, 2, 3, 4].map((index) => {
                const y = 126 + index * 56;
                const inset = index * 18;
                return (
                  <g key={`layer${index}`}>
                    <path d={`M${172 + inset} ${y} L${468 - inset} ${y} L${438 - inset} ${y + 34} L${142 + inset} ${y + 34} Z`} strokeOpacity={index === 4 ? ".95" : ".45"} />
                    {[0, 1, 2, 3].map((line) => (
                      <line
                        key={`l${line}`}
                        x1={172 + inset + (line * (296 - inset * 2)) / 4}
                        y1={y}
                        x2={142 + inset + (line * (296 - inset * 2)) / 4}
                        y2={y + 34}
                        strokeOpacity=".14"
                      />
                    ))}
                  </g>
                );
              })}
              {[0, 1].map((side) => (
                <g key={`conn${side}`}>
                  <line x1={162 + side * 310} y1="126" x2={132 + side * 310} y2="418" strokeOpacity=".22" />
                  <line x1={478 - side * 10} y1="126" x2={448 - side * 10} y2="418" strokeOpacity=".22" />
                </g>
              ))}
              <line x1="320" y1="404" x2="320" y2="106" className="fb-accent" strokeOpacity=".6" />
              <path d="M320 84 L323 100 L338 104 L323 108 L320 124 L317 108 L302 104 L317 100 Z" className="fb-accent" stroke="none" />
              <ellipse cx="320" cy="420" rx="150" ry="24" strokeOpacity=".22" />
            </>
          ) : null}
        </g>

        <text className="fb-tag" x="26" y="36">{title}</text>
        <text className="fb-note" x="614" y="456" textAnchor="end">{note}</text>
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------- camera */
const CAMERA: Record<FigureVariant, { position: [number, number, number]; look: [number, number, number]; fov: number; auto: number; span: number }> = {
  orb: { position: [0, 1.1, 10.4], look: [0, 0.1, 0], fov: 40, auto: 0.0008, span: 3.2 },
  dish: { position: [0, 1.8, 8.2], look: [0, 0.55, 0], fov: 40, auto: 0.0004, span: 2.9 },
  ascent: { position: [0, 0.45, 9.0], look: [0, 0.05, 0], fov: 40, auto: 0.0005, span: 2.9 },
  atlas: { position: [0, 3.1, 6.2], look: [0, 0.1, 0], fov: 42, auto: 0.0005, span: 3.55 },
  prism: { position: [0, 0.5, 8.2], look: [0, 0, 0], fov: 40, auto: 0.0006, span: 2.3 },
  bloom: { position: [0, 1.2, 8.8], look: [0, 0, 0], fov: 40, auto: 0.0005, span: 2.5 },
  drift: { position: [0, 0.14, 7.4], look: [0, 0, 0], fov: 40, auto: 0.0004, span: 3.1 },
  stack: { position: [0, 2.4, 8.6], look: [0, 0, 0], fov: 40, auto: 0.0003, span: 2.3 },
  horizon: { position: [0, 1.2, 8.0], look: [0, 0, 0], fov: 40, auto: 0.0004, span: 2.6 },
};

/** Probe for a usable WebGL context first: on GPU-less or WebGL-disabled browsers
 *  three.js logs console errors from its own context probe, which breaks the
 *  Lighthouse best-practices gate even though the 2D fallback renders fine. */
function webglAvailable(): boolean {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function Figure3D({
  variant,
  mode = "planets",
  onMode,
  motion = true,
  active = 0,
  count = 8,
  cut = false,
  focus = 0,
  onPick,
  label,
}: {
  variant: FigureVariant;
  mode?: FigureMode;
  onMode?: (mode: FigureMode) => void;
  motion?: boolean;
  active?: number;
  count?: number;
  cut?: boolean;
  focus?: number;
  onPick?: (index: number) => void;
  label: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<FigureState>({ active, count, cut, focus, motion });
  const pickRef = useRef(onPick);
  const pausedRef = useRef(false);
  const failedRef = useRef(false);
  const startRef = useRef<() => void>(() => {});
  const resetRef = useRef<() => void>(() => {});
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    stateRef.current = { active, count, cut, focus, motion };
  }, [active, count, cut, focus, motion]);

  useEffect(() => {
    pickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    host.prepend(canvas);

    if (!webglAvailable()) {
      canvas.remove();
      failedRef.current = true;
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      canvas.remove();
      failedRef.current = true;
      setFallback(true);
      return;
    }

    renderer.setClearColor(0x05070c, 1);
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070c);
    scene.fog = new THREE.FogExp2(0x07090f, 0.012);
    const preset = { ...CAMERA[variant], ...(mode === "planets" ? PLANET_CAMERA[variant] : {}) };
    const camera = new THREE.PerspectiveCamera(preset.fov, 1, 0.1, 100);
    camera.position.set(...preset.position);
    camera.lookAt(...preset.look);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(Math.min(1.2, window.devicePixelRatio || 1));
    composer.addPass(new RenderPass(scene, camera));
    const PLANET_BLOOM: Record<FigureVariant, number> = {
      orb: 0.44, dish: 0.4, ascent: 0.5, atlas: 0.42, drift: 0.4,
      prism: 0.46, bloom: 0.28, stack: 0.4, horizon: 0.46,
    };
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(1, 1),
      mode === "planets" ? PLANET_BLOOM[variant] : variant === "ascent" ? 0.26 : variant === "atlas" ? 0.34 : 0.36,
      0.55,
      mode === "planets" && variant === "bloom" ? 0.5 : 0.24,
    );
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    const glow = glowTexture();
    const star = starTexture();
    const dust = dustTexture();
    const accent = VARIANT_ACCENT[variant];
    let built: Built;
    if (mode === "planets") {
      if (variant === "orb") built = buildFleetGlobe(glow, accent);
      else if (variant === "dish") built = buildSurveyDish(glow, accent);
      else if (variant === "ascent") built = buildAscentPlanets(glow, accent);
      else if (variant === "atlas") built = buildAtlasPlanets(glow, accent);
      else if (variant === "drift") built = buildDriftPlanets(glow, accent);
      else if (variant === "prism") built = buildPrismPlanets(glow, accent);
      else if (variant === "bloom") built = buildBloomPlanets(glow, dust, accent);
      else if (variant === "stack") built = buildStackPlanets(glow, accent);
      else built = buildHorizonPlanets(glow, accent);
    } else if (variant === "horizon") built = buildHorizon(glow, "wireframe", accent);
    else if (variant === "orb") built = buildOrb(glow, star, accent);
    else if (variant === "dish") built = buildDish(glow, accent);
    else if (variant === "ascent") built = buildAscent(glow, accent);
    else if (variant === "atlas") built = buildAtlas(glow, accent);
    else if (variant === "drift") built = buildDrift(glow, accent);
    else if (variant === "prism") built = buildPrism(glow, accent);
    else if (variant === "bloom") built = buildBloom(glow, accent);
    else built = buildStack(accent);

    scene.add(built.root);
    const starSeed =
      20260 +
      variant.length * 97 +
      variant.charCodeAt(0) * 31 +
      variant.charCodeAt(variant.length - 1) * 7 +
      (mode === "planets" ? 0 : 11);
    const stars = buildStarfield(dust, starSeed, accent);
    stars.rotation.set(0.16, starSeed % 7, 0.08);
    scene.add(stars);

    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let lastY = 0;
    let targetX = 0;
    let targetY = 0;
    let rotX = 0;
    let rotY = 0;
    let zoom = 1;
    let fitScale = 1;
    let autoY = 0;
    let raf = 0;
    let visible = true;
    let time = 0;
    let frameAccum = 0;
    let parallaxTX = 0;
    let parallaxTY = 0;
    let parallaxX = 0;
    let parallaxY = 0;
    const clock = new THREE.Clock();

    const resize = () => {
      const width = host.clientWidth || 520;
      const height = host.clientHeight || 360;
      renderer.setSize(width, height, false);
      composer.setSize(width, height);
      camera.aspect = width / height;
      const halfWidth =
        Math.tan((preset.fov * Math.PI) / 360) * preset.position[2] * camera.aspect;
      fitScale = Math.min(3.2, Math.max(1, preset.span / Math.max(0.001, halfWidth)));
      camera.updateProjectionMatrix();
    };

    const raycast = (event: PointerEvent) => {
      if (!built.pickables?.length || !pickRef.current) return;
      const rect = canvas.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(built.pickables, false);
      const first = hits.find((hit) => hit.object.visible)?.object.userData.index;
      if (typeof first === "number") pickRef.current(first);
    };

    const onDown = (event: PointerEvent) => {
      if (pausedRef.current) return;
      dragging = true;
      moved = 0;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture?.(event.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        parallaxTX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
        parallaxTY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
        return;
      }
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      targetY += dx * 0.006;
      targetX += dy * 0.004;
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onLeave = () => {
      parallaxTX = 0;
      parallaxTY = 0;
    };
    const onUp = (event: PointerEvent) => {
      if (dragging && moved < 6) raycast(event);
      dragging = false;
      canvas.releasePointerCapture?.(event.pointerId);
      canvas.style.cursor = "grab";
    };
    const onWheel = (event: WheelEvent) => {
      if (pausedRef.current) return;
      event.preventDefault();
      zoom = Math.min(1.3, Math.max(0.82, zoom + event.deltaY * 0.0006));
    };
    const reset = () => {
      targetX = 0;
      targetY = 0;
      zoom = 1;
      parallaxTX = 0;
      parallaxTY = 0;
    };
    resetRef.current = reset;

    const onDouble = () => reset();

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("dblclick", onDouble);

    const loop = () => {
      if (!visible || pausedRef.current) return;
      raf = requestAnimationFrame(loop);
      const delta = Math.min(0.05, clock.getDelta());
      const state = stateRef.current;
      frameAccum += delta;
      if (frameAccum < (state.motion ? 1 / 32 : 1 / 10)) return;
      frameAccum = 0;
      if (state.motion) time += delta;
      autoY += state.motion ? preset.auto : 0;
      rotX += (targetX - rotX) * 0.07;
      rotY += (targetY - rotY) * 0.07;
      parallaxX += ((state.motion ? parallaxTX : 0) - parallaxX) * 0.075;
      parallaxY += ((state.motion ? parallaxTY : 0) - parallaxY) * 0.075;
      built.root.rotation.x = 0.12 + rotX;
      built.root.rotation.y = autoY + rotY;
      stars.rotation.y = (starSeed % 7) + time * 0.011 - parallaxX * 0.045;
      stars.rotation.x = 0.16 - parallaxY * 0.03;
      camera.position.set(
        (preset.position[0] / zoom + parallaxX * 0.42) * fitScale,
        (preset.position[1] / zoom + parallaxY * 0.28) * fitScale,
        (preset.position[2] / zoom) * fitScale,
      );
      camera.lookAt(...preset.look);
      built.update(time, state);
      composer.render();
    };

    const start = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };
    startRef.current = start;

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else cancelAnimationFrame(raf);
    }, { threshold: 0.04 });
    observer.observe(host);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    renderer.render(scene, camera);
    composer.render();
    start();

    return () => {
      startRef.current = () => {};
      resetRef.current = () => {};
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("dblclick", onDouble);
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material?.dispose();
      });
      glow.dispose();
      star.dispose();
      dust.dispose();
      composer.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [variant, mode]);

  return (
    <div className="fig" ref={hostRef} data-variant={variant} data-mode={mode}>
      {fallback ? <Fallback variant={variant} /> : null}
      <div className="fig-controls">
        {fallback ? (
          <span className="fig-flat">2D</span>
        ) : (
          <div className="fig-modes" role="group" aria-label="Figure style">
            <button
              type="button"
              aria-pressed={mode === "planets"}
              onClick={() => onMode?.("planets")}
            >
              Planets
            </button>
            <button
              type="button"
              aria-pressed={mode === "wireframe"}
              onClick={() => onMode?.("wireframe")}
            >
              Wire
            </button>
          </div>
        )}
        <button type="button" onClick={() => resetRef.current()} aria-label="Reset view">Reset</button>
      </div>
      <p className="fig-hint" aria-hidden="true">
        {onPick ? "Click a body / drag / scroll" : "Drag / scroll"}
      </p>
      <span className="sr-only">
        {label}. Switch between the planet and wireframe instruments. A static diagram appears if WebGL is unavailable. Double-click to reset.
      </span>
    </div>
  );
}





import { useEffect, useRef } from "react";

type Tint = 0 | 1 | 2;
type Star = {
  x: number;
  y: number;
  r: number;
  depth: number;
  drift: number;
  phase: number;
  twinkle: number;
  base: number;
  halo: boolean;
  tint: Tint;
};

const TINTS: Record<Tint, [number, number, number]> = {
  0: [190, 214, 255],
  1: [248, 242, 226],
  2: [255, 255, 255],
};

function seeded(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(raw: string, fallback: [number, number, number]): [number, number, number] {
  const match = raw.trim().match(/^#([\da-f]{6})$/i);
  if (!match) return fallback;
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function makeStars(): Star[] {
  const random = seeded(20261228);
  const stars: Star[] = [];
  for (let index = 0; index < 250; index += 1) {
    const pick = random();
    const r = 0.38 + Math.pow(random(), 2.05) * 1.34;
    stars.push({
      x: random(),
      y: random(),
      r,
      depth: 0.3 + random() * 0.7,
      drift: 0.35 + random() * 0.65,
      phase: random() * Math.PI * 2,
      twinkle: 0.35 + random() * 1.15,
      base: 0.3 + random() * 0.6,
      halo: r > 1.05,
      tint: pick < 0.56 ? 0 : pick < 0.9 ? 1 : 2,
    });
  }
  return stars;
}

const STARS = makeStars();

/**
 * Full-viewport starfield behind the workbench. It carries the motion identity:
 * slow twinkle, pointer parallax, a soft cursor nebula and the occasional
 * shooting star. The Motion toggle, Page Visibility and prefers-reduced-motion
 * all resolve to a single still frame instead of a running loop.
 */
export function Ambient({ motion, view }: { motion: boolean; view: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const root = document.querySelector<HTMLElement>(".app") ?? document.documentElement;
    const accent = hexToRgb(getComputedStyle(root).getPropertyValue("--accent"), [124, 231, 255]);
    const accentRgb = `${accent[0]},${accent[1]},${accent[2]}`;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0.58, y: 0.33, tx: 0.58, ty: 0.33, active: false };
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let active = false;

    const draw = (now: number, animate: boolean) => {
      if (!width || !height) return;
      const t = now / 1000;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      if (animate) {
        if (!pointer.active) {
          pointer.tx = 0.56 + Math.sin(t * 0.11) * 0.06;
          pointer.ty = 0.32 + Math.cos(t * 0.09) * 0.05;
        }
        pointer.x += (pointer.tx - pointer.x) * 0.035;
        pointer.y += (pointer.ty - pointer.y) * 0.035;
      } else {
        pointer.tx = 0.58;
        pointer.ty = 0.33;
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      const offsetX = (pointer.x - 0.5) * 24;
      const offsetY = (pointer.y - 0.5) * 16;

      // Soft cursor nebula, additive over the CSS aurora.
      const gx = pointer.x * width;
      const gy = pointer.y * height;
      const radius = Math.max(280, Math.min(width, height) * 0.48);
      const glow = context.createRadialGradient(gx, gy, 0, gx, gy, radius);
      glow.addColorStop(0, `rgba(${accentRgb},${animate ? 0.18 : 0.12})`);
      glow.addColorStop(0.42, `rgba(${accentRgb},0.055)`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      context.globalCompositeOperation = "screen";
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      // The almanac plate: a luminous planet limb fixed at the right edge.
      const orbR = Math.max(width * 0.3, height * 0.46);
      const orbX = width * 1.03;
      const orbY = height * 0.42 + Math.sin(animate ? t * 0.05 : 0.4) * 8;
      context.globalCompositeOperation = "screen";
      const body = context.createRadialGradient(orbX - orbR * 0.74, orbY - orbR * 0.52, orbR * 0.04, orbX, orbY, orbR);
      body.addColorStop(0, `rgba(${accentRgb},0.3)`);
      body.addColorStop(0.34, `rgba(${Math.round(accent[0] * 0.42)},${Math.round(accent[1] * 0.42)},${Math.round(accent[2] * 0.5 + 16)},0.22)`);
      body.addColorStop(0.72, "rgba(7,11,22,0.5)");
      body.addColorStop(1, "rgba(4,6,12,0)");
      context.fillStyle = body;
      context.beginPath();
      context.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      context.fill();
      context.save();
      context.globalCompositeOperation = "lighter";
      context.lineWidth = 1.6;
      const rimGrad = context.createLinearGradient(orbX - orbR, orbY - orbR, orbX - orbR * 0.1, orbY + orbR);
      rimGrad.addColorStop(0, `rgba(${accentRgb},0)`);
      rimGrad.addColorStop(0.45, `rgba(${accentRgb},${animate ? 0.6 : 0.44})`);
      rimGrad.addColorStop(1, "rgba(255,255,255,0)");
      context.strokeStyle = rimGrad;
      context.beginPath();
      context.arc(orbX, orbY, orbR * 0.985, Math.PI * 0.62, Math.PI * 1.34);
      context.stroke();
      context.lineWidth = 1;
      context.strokeStyle = `rgba(${accentRgb},0.1)`;
      for (let k = 1; k <= 5; k += 1) {
        const rr = orbR * (1 - k * 0.13);
        context.beginPath();
        context.ellipse(orbX, orbY, rr, rr * 0.24, -0.3, Math.PI * 0.56, Math.PI * 1.38);
        context.stroke();
      }
      for (let k = 0; k < 3; k += 1) {
        context.strokeStyle = `rgba(${k === 1 ? "236,231,218" : accentRgb},${k === 1 ? 0.13 : 0.22 - k * 0.05})`;
        context.lineWidth = k === 1 ? 1 : 1.2;
        context.setLineDash(k === 2 ? [2, 9] : []);
        context.beginPath();
        context.ellipse(orbX, orbY + orbR * 0.1, orbR * (1.2 + k * 0.16), orbR * (0.27 + k * 0.05), -0.36 + k * 0.04, 0, Math.PI * 2);
        context.stroke();
      }
      context.setLineDash([]);
      const moonA = animate ? t * 0.16 : 0.7;
      const mr = orbR * 1.2;
      const mx = orbX + Math.cos(moonA) * mr * 0.95;
      const my = orbY + orbR * 0.1 + Math.sin(moonA) * mr * 0.25 * 0.95 - Math.cos(moonA) * mr * 0.28;
      context.fillStyle = `rgba(255,255,255,${animate ? 0.85 : 0.7})`;
      context.beginPath();
      context.arc(mx, my, 2.6, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = `rgba(${accentRgb},0.18)`;
      context.beginPath();
      context.arc(mx, my, 14, 0, Math.PI * 2);
      context.fill();
      context.restore();

      // Two dashed orbits circle the cursor nebula, a quiet nod to Apsis.
      const orbit = Math.max(120, Math.min(width, height) * 0.36);
      context.save();
      context.translate(gx, gy);
      context.rotate(animate ? t * 0.045 : 0.55);
      context.strokeStyle = `rgba(${accentRgb},${animate ? 0.24 : 0.18})`;
      context.lineWidth = 1.15;
      context.setLineDash([2, 10]);
      context.beginPath();
      context.ellipse(0, 0, orbit, orbit * 0.44, 0, 0, Math.PI * 2);
      context.stroke();
      context.strokeStyle = `rgba(236,231,218,${animate ? 0.14 : 0.1})`;
      context.lineWidth = 1;
      context.setLineDash([1, 9]);
      context.beginPath();
      context.ellipse(0, 0, orbit * 1.52, orbit * 0.66, 0, 0, Math.PI * 2);
      context.stroke();
      context.restore();

      // Starfield: parallax, deterministic drift and twinkle.
      context.globalCompositeOperation = "lighter";
      for (const star of STARS) {
        let x = star.x + (animate ? Math.sin(t * 0.04 * star.depth + star.phase) * 0.007 + t * star.drift * 0.0016 : 0);
        let y = star.y + (animate ? Math.cos(t * 0.035 * star.depth + star.phase) * 0.005 - t * star.drift * 0.0007 : 0);
        x = ((x % 1) + 1) % 1;
        y = ((y % 1) + 1) % 1;
        const sx = ((x * width - offsetX * star.depth) % width + width) % width;
        const sy = ((y * height - offsetY * star.depth) % height + height) % height;
        const twinkle = animate ? 0.56 + 0.44 * Math.sin(t * star.twinkle + star.phase) : 0.82;
        const alpha = Math.min(1, star.base * twinkle);
        const rgb = star.tint === 2 ? accent : TINTS[star.tint];
        context.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
        context.beginPath();
        context.arc(sx, sy, star.r, 0, Math.PI * 2);
        context.fill();
        if (star.halo) {
          context.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha * 0.11})`;
          context.beginPath();
          context.arc(sx, sy, star.r * 3.6, 0, Math.PI * 2);
          context.fill();
        }
      }

      // One restrained shooting star every ten seconds.
      if (animate) {
        const cycle = 10.5;
        const local = t % cycle;
        if (local < 1.2) {
          const random = seeded(9001 + Math.floor(t / cycle) * 131);
          const startX = width * (0.62 + random() * 0.33);
          const startY = height * (0.04 + random() * 0.2);
          const length = Math.min(width, height) * (0.16 + random() * 0.08);
          const angle = Math.PI * (0.72 + random() * 0.06);
          const progress = local / 1.2;
          const eased = 1 - Math.pow(1 - progress, 2.1);
          const headX = startX + Math.cos(angle) * length * eased;
          const headY = startY + Math.sin(angle) * length * eased;
          const tailLength = length * 0.58 * (1 - progress * 0.58);
          const tailX = headX - Math.cos(angle) * tailLength;
          const tailY = headY - Math.sin(angle) * tailLength;
          const alpha = Math.sin(Math.PI * progress) * 0.68;
          const trail = context.createLinearGradient(tailX, tailY, headX, headY);
          trail.addColorStop(0, "rgba(255,255,255,0)");
          trail.addColorStop(0.7, `rgba(${accentRgb},${alpha * 0.38})`);
          trail.addColorStop(1, `rgba(255,252,244,${alpha})`);
          context.strokeStyle = trail;
          context.lineWidth = 1.35;
          context.lineCap = "round";
          context.beginPath();
          context.moveTo(tailX, tailY);
          context.lineTo(headX, headY);
          context.stroke();
        }
      }
      context.globalCompositeOperation = "source-over";
    };

    const resize = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      draw(performance.now(), active);
    };

    const loop = (now: number) => {
      if (!active) return;
      draw(now, true);
      frame = window.requestAnimationFrame(loop);
    };

    const start = () => {
      if (active) return;
      active = true;
      frame = window.requestAnimationFrame(loop);
    };

    const stop = () => {
      active = false;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };

    const syncMotion = () => {
      if (motion && !reduce.matches) start();
      else {
        stop();
        draw(performance.now(), false);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!active || !width || !height) return;
      pointer.tx = Math.max(0, Math.min(1, event.clientX / width));
      pointer.ty = Math.max(0, Math.min(1, event.clientY / height));
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else syncMotion();
    };

    resize();
    syncMotion();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    reduce.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      reduce.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", onVisibility);
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [motion, view]);

  return <canvas ref={canvasRef} className="bg-cosmos" aria-hidden="true" />;
}

import { useMemo } from "react";

function seeded(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Star = { x: number; y: number; r: number; o: number; d: number; dur: number; hue: number };

function makeStars(): Star[] {
  const rand = seeded(20261229);
  const stars: Star[] = [];
  for (let i = 0; i < 84; i += 1) {
    const pick = rand();
    stars.push({
      x: rand() * 100,
      y: rand() * 100,
      r: 1 + Math.pow(rand(), 2.2) * 2.1,
      o: 0.28 + rand() * 0.62,
      d: rand() * 7,
      dur: 3.8 + rand() * 6,
      hue: pick > 0.82 ? 2 : pick > 0.46 ? 1 : 0,
    });
  }
  return stars;
}

/**
 * Lightweight DOM/SVG cosmos: a planet limb with orbital rings, a twinkling
 * star layer, a nebula wash and occasional shooting stars. No canvas loop —
 * every motion is a compositor-friendly CSS transform or opacity keyframe and
 * freezes when Motion is off.
 */
export function Ambient({ motion }: { motion: boolean; view: string }) {
  const stars = useMemo(makeStars, []);
  return (
    <div className={`ambient ${motion ? "" : "is-still"}`} aria-hidden="true">
      <div className="ambient-nebula" />
      <svg className="ambient-orbits" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <ellipse cx="1170" cy="420" rx="560" ry="150" transform="rotate(-18 1170 420)" />
        <ellipse cx="1170" cy="420" rx="700" ry="196" transform="rotate(-14 1170 420)" />
        <ellipse cx="1170" cy="420" rx="840" ry="252" transform="rotate(-10 1170 420)" />
      </svg>
      <div className="ambient-orb">
        <span className="ambient-orb-shade" />
        <span className="ambient-orb-ring r1" />
        <span className="ambient-orb-ring r2" />
      </div>
      <div className="ambient-stars">
        {stars.map((star, index) => (
          <span
            key={index}
            data-hue={star.hue}
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.r}px`,
              height: `${star.r}px`,
              opacity: star.o,
              animationDelay: `${-star.d}s`,
              animationDuration: `${star.dur}s`,
            }}
          />
        ))}
      </div>
      <span className="ambient-shoot s1" />
      <span className="ambient-shoot s2" />
      <div className="ambient-vignette" />
    </div>
  );
}

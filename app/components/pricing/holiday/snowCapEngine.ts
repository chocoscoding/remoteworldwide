// The snow on top of a plan card during the holiday sale (owner, 2026-12-24), ported from the
// design canvas. It rests on the flat top, thins to nothing partway over each 20px corner and leaves
// the sides bare, with a lip hanging over onto the card face (1.5% to 3% of the card's height,
// varying along the width). Hovering the card dusts most of it off (`dustOff`), the cursor moving
// through it ploughs a groove and throws clumps the way it swept (`brush`), and left alone it builds
// back up slowly and unevenly over about half a minute.
//
// Pure geometry and physics: SnowCap.tsx owns the SVG and the animation frame.

type Sample = { x: number; y: number; nx: number; ny: number; f: number; grow: number };
type Bit = { x: number; y: number; r: number; vx: number; vy: number; life: number; drag: number; grav: number };

/** Where the card's top border sits in the SVG, its corner radius and how far the sides are sampled. */
export const SNOW_TOP = 40;
export const SNOW_HEIGHT = 100;
const RADIUS = 20;
const SIDE = 12;
const SAMPLES = 84;
const MAX_BITS = 90;

export type SnowFrame = { mound: string; outer: string; sheen: string; bits: { x: number; y: number; r: number; o: number }[] };

/** None on the steep lower half of a corner, a thin lip where it levels out, full on the flat top. */
const ease = (a: number) => {
  const k = Math.max(0, Math.min(1, (a - 0.45) / 0.55));
  return k * k * (3 - 2 * k);
};

const smooth = (pts: number[][]): string => {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
};

export class SnowCapEngine {
  width = 270;
  cardHeight = 400;
  private t: number[] = [];
  private t0: number[] = [];
  private lip: number[] = [];
  private geo: Sample[] = [];
  private bits: Bit[] = [];
  private lastTouch = -1e9;
  private dusting: { start: number; from: number[]; lag: number[] } | null = null;
  private prev: { x: number; y: number } | null = null;

  constructor(private readonly seed: number) {
    this.build();
  }

  /** New measurements; true when the shape changed. */
  resize(width: number, cardHeight: number): boolean {
    let changed = false;
    if (cardHeight > 60 && Math.abs(cardHeight - this.cardHeight) > 0.5) {
      this.cardHeight = cardHeight;
      changed = true;
    }
    if (width > 40 && Math.abs(width - this.width) > 0.5) {
      this.width = width;
      this.build();
      changed = true;
    }
    return changed;
  }

  // The card's outer edge, walked by arc length: up the left side, round the corner, across, round
  // the other corner, down the right side. Each sample: point, outward normal, how much it holds.
  private build() {
    const W = this.width, Y0 = SNOW_TOP, R = RADIUS, D = SIDE, N = SAMPLES;
    const A = (Math.PI * R) / 2, F = Math.max(0, W - 2 * R), L = 2 * D + 2 * A + F, s0 = this.seed;
    const geo: Sample[] = [];
    for (let i = 0; i < N; i++) {
      const s = (i / (N - 1)) * L;
      let x: number, y: number, nx: number, ny: number, f: number;
      if (s < D) {
        x = 0; y = Y0 + R + D - s; nx = -1; ny = 0; f = 0;
      } else if (s < D + A) {
        const a = (s - D) / A, th = Math.PI - (a * Math.PI) / 2;
        x = R + R * Math.cos(th); y = Y0 + R - R * Math.sin(th); nx = Math.cos(th); ny = -Math.sin(th); f = ease(a);
      } else if (s < D + A + F) {
        x = R + (s - D - A); y = Y0; nx = 0; ny = -1; f = 1;
      } else if (s < D + 2 * A + F) {
        const a = (s - D - A - F) / A, th = Math.PI / 2 - (a * Math.PI) / 2;
        x = W - R + R * Math.cos(th); y = Y0 + R - R * Math.sin(th); nx = Math.cos(th); ny = -Math.sin(th); f = ease(1 - a);
      } else {
        const k = (s - D - 2 * A - F) / D;
        x = W; y = Y0 + R + k * D; nx = 1; ny = 0; f = 0;
      }
      const u = i / (N - 1);
      const wave = 20 + 8 * Math.sin(u * Math.PI * 0.9 + 0.15) + 4 * Math.sin(u * 5.1 + s0) + 2 * Math.sin(u * 11.3 + s0 * 2.3);
      const lv = 0.5 + 0.5 * (0.6 * Math.sin(u * 7.3 + s0 * 1.9) + 0.4 * Math.sin(u * 17.1 + s0 * 3.7));
      this.lip[i] = 0.015 + 0.015 * Math.max(0, Math.min(1, lv));
      geo.push({ x, y, nx, ny, f, grow: 0.65 + 0.7 * (0.5 + 0.5 * Math.sin(i * 1.7 + s0)) });
      this.t0[i] = Math.max(0, wave * f);
    }
    this.geo = geo;
    this.t = this.t.length !== N ? this.t0.slice() : this.t.map((v, i) => Math.min(v, this.t0[i]));
  }

  /** The overhang shrinks with the snow above it, so dusting or brushing takes it too. */
  private lipAt(i: number) {
    const t0 = this.t0[i];
    return t0 > 0 ? Math.min(SNOW_HEIGHT - SNOW_TOP - 2, this.cardHeight * this.lip[i] * this.geo[i].f * Math.min(1, this.t[i] / t0)) : 0;
  }

  private floor(i: number) {
    return Math.min(this.t0[i], 2.5 * this.geo[i].f);
  }

  private spawn(i: number, depth: number, vx: number, vy: number, small: boolean) {
    if (this.bits.length > MAX_BITS) return;
    const g = this.geo[i], t = this.t[i] + Math.random() * depth;
    this.bits.push({
      x: g.x + g.nx * t,
      y: g.y + g.ny * t,
      r: small ? 0.8 + Math.random() * 1.6 : 1.6 + Math.random() * 3,
      vx,
      vy,
      life: 1,
      drag: small ? 0.96 : 0.985,
      grav: small ? 0.06 : 0.3,
    });
  }

  /** The cursor at (x, y) in the SVG's own pixels. True when it moved some snow. */
  brush(x: number, y: number, now: number): boolean {
    const prev = this.prev;
    this.prev = { x, y };
    const vx = prev ? Math.max(-14, Math.min(14, x - prev.x)) : 0, vy = prev ? Math.max(-14, Math.min(14, y - prev.y)) : 0;
    const B = 18;
    let moved = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const g = this.geo[i], dx = x - g.x, dy = y - g.y;
      const n = dx * g.nx + dy * g.ny, tg = Math.abs(-dx * g.ny + dy * g.nx);
      if (tg >= B || n < -(this.lipAt(i) + 4) || n > this.t[i] + 8) continue;
      const cap = Math.max(this.floor(i) + Math.pow(tg / B, 1.6) * 34, n - 2, this.floor(i));
      const next = Math.min(this.t[i], cap), took = this.t[i] - next;
      if (took > 0.4) {
        moved += took;
        if (Math.random() < took / 8) {
          this.spawn(i, took, vx * (0.35 + Math.random() * 0.5) + g.nx * 1.5 + (Math.random() - 0.5) * 2, vy * 0.3 + g.ny * 1.5 - 1.5 - Math.random() * 2.5, false);
        }
        this.t[i] = next;
      }
    }
    if (moved > 0) this.lastTouch = now;
    return moved > 0;
  }

  /** Forget where the cursor was, so the next brush throws nothing from a stale position. */
  leave() {
    this.prev = null;
  }

  /** The card shook: most of the snow puffs off as powder, a few clumps rolling off the corners. */
  dustOff(now: number) {
    this.dusting = { start: now, from: this.t.slice(), lag: this.geo.map(() => Math.random() * 0.25) };
    this.lastTouch = now;
  }

  /** One frame. True while there is still something to animate. */
  step(now: number, dt: number): boolean {
    let busy = false;
    if (this.dusting) {
      const d = this.dusting, p = (now - d.start) / 650;
      for (let i = 0; i < SAMPLES; i++) {
        const k = Math.max(0, Math.min(1, (p - d.lag[i]) / 0.75)), e = 1 - Math.pow(1 - k, 3);
        const target = d.from[i] - (d.from[i] - this.floor(i)) * e * 0.92, took = this.t[i] - target;
        if (took > 0.15) {
          const g = this.geo[i];
          if (Math.random() < took * 0.9) {
            this.spawn(i, took, g.nx * (0.6 + Math.random() * 1.8) + (Math.random() - 0.5) * 1.6, g.ny * (0.8 + Math.random() * 1.6) - 0.6 - Math.random() * 1.2, true);
          }
          if (Math.random() < took * 0.08) this.spawn(i, took, g.nx * 1.2 + (Math.random() - 0.5) * 1.5, -1 - Math.random() * 1.5, false);
          this.t[i] = target;
        }
      }
      if (p > 1.05) this.dusting = null;
      busy = true;
    }
    for (const b of this.bits) {
      b.vy += b.grav * dt;
      const k = Math.pow(b.drag, dt);
      b.vx *= k;
      b.vy *= k;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= 0.016 * dt;
    }
    this.bits = this.bits.filter((b) => b.life > 0 && b.y < 220);
    // Builds back slowly once left alone: a little each frame, unevenly along the card.
    if (now - this.lastTouch > 3500) {
      for (let i = 0; i < SAMPLES; i++) {
        const gap = this.t0[i] - this.t[i];
        if (gap > 0.05) {
          this.t[i] += Math.min(gap, (0.006 + gap * 0.0016) * this.geo[i].grow * this.geo[i].f * dt);
          busy = true;
        }
      }
    } else {
      busy = true;
    }
    return busy || this.bits.length > 0;
  }

  frame(): SnowFrame {
    const pts = this.geo.map((g, i) => [g.x + g.nx * this.t[i], g.y + g.ny * this.t[i]]);
    const outer = smooth(pts);
    // Back along the underside: the lip on the card face, never above the border.
    const under = this.geo.map((g, i) => [g.x, Math.max(g.y, SNOW_TOP + this.lipAt(i))]).reverse();
    const mound = `${outer} L${smooth(under).slice(1)} Z`;
    const a = Math.round(SAMPLES * 0.22), b = Math.round(SAMPLES * 0.6);
    const sheen = pts
      .slice(a, b)
      .map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${(p[1] + 2.4).toFixed(1)}`)
      .join(" ");
    return { mound, outer, sheen, bits: this.bits.map((p) => ({ x: p.x, y: p.y, r: p.r, o: Math.min(1, p.life * 1.6) })) };
  }
}

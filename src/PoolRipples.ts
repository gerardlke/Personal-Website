import { PaddleWaves, paddlePoint } from './PaddleWaves';
import { poolHull, pointInHull, type PoolBody, type Point } from './poolPhysics';

type Ripple = { x: number; y: number; born: number; speed: number; life: number; alpha: number; lineWidth: number; blocked: boolean[] };
type ContourVertex = { x: number; y: number; nx: number; ny: number; phase: number; energy: number };
type ContourWave = {
  cx: number;
  cy: number;
  born: number;
  speed: number;
  life: number;
  alpha: number;
  lineWidth: number;
  wobble: number;
  offset: number;
  vertices: ContourVertex[];
  blocked: boolean[];
  pointsX: Float32Array;
  pointsY: Float32Array;
};
type Droplet = { x: number; y: number; vx: number; vy: number; born: number; life: number; landed: boolean };
type CachedHull = {
  hull: Point[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export type ContourRippleMode = 'ambient' | 'pickup' | 'drop' | 'bump';

function sampleHullContour(hull: Point[], count: number): ContourVertex[] {
  if (hull.length < 3) return [];
  const segLengths: number[] = [];
  let perimeter = 0;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    segLengths.push(len);
    perimeter += len;
  }
  if (perimeter < 1) return [];
  let cx = 0, cy = 0;
  for (const p of hull) { cx += p.x; cy += p.y; }
  cx /= hull.length; cy /= hull.length;

  const verts: ContourVertex[] = [];
  const phase = Math.random() * Math.PI * 2;
  const step = perimeter / count;
  let seg = 0, acc = 0;
  for (let i = 0; i < count; i++) {
    const target = i * step;
    while (seg < hull.length - 1 && acc + segLengths[seg] < target) {
      acc += segLengths[seg];
      seg++;
    }
    const a = hull[seg], b = hull[(seg + 1) % hull.length];
    const len = segLengths[seg] || 1;
    const t = Math.max(0, Math.min(1, (target - acc) / len));
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    let ex = b.y - a.y, ey = -(b.x - a.x);
    const eLen = Math.hypot(ex, ey) || 1;
    ex /= eLen; ey /= eLen;
    let rx = x - cx, ry = y - cy;
    const rLen = Math.hypot(rx, ry) || 1;
    rx /= rLen; ry /= rLen;
    if (ex * rx + ey * ry < 0) { ex = -ex; ey = -ey; }
    let nx = ex * 0.65 + rx * 0.35;
    let ny = ey * 0.65 + ry * 0.35;
    const nLen = Math.hypot(nx, ny) || 1;
    nx /= nLen; ny /= nLen;
    verts.push({
      x,
      y,
      nx,
      ny,
      phase: phase + i * Math.PI * 4 / count,
      energy: .85 + Math.sin(i * Math.PI * 6 / count + phase) * .04,
    });
  }
  return verts;
}

function pointInsideAnyHull(px: number, py: number, width: number, cached: CachedHull[]): boolean {
  const wx = ((px % width) + width) % width;
  for (let i = 0; i < cached.length; i++) {
    const c = cached[i];
    if (py < c.minY || py > c.maxY) continue;
    // Check base x and wrapped seam neighbors if hull crosses [0, width] boundary
    if (wx >= c.minX && wx <= c.maxX && pointInHull({ x: wx, y: py }, c.hull)) return true;
    if (c.minX < 0 && wx - width >= c.minX && wx - width <= c.maxX && pointInHull({ x: wx - width, y: py }, c.hull)) return true;
    if (c.maxX > width && wx + width >= c.minX && wx + width <= c.maxX && pointInHull({ x: wx + width, y: py }, c.hull)) return true;
  }
  return false;
}

/** Bounded, world-space wavefronts. Both point-ripples and organic contour-following driftwood ripples. */
export class PoolRipples {
  private droplets: Droplet[] = [];
  private rings: Ripple[] = [];
  private contours: ContourWave[] = [];
  private waves = new PaddleWaves();
  private ctx: CanvasRenderingContext2D | null = null;
  private lastCanvas: HTMLCanvasElement | null = null;

  emitWake(body: PoolBody, time: number, side: number, effort: number) {
    this.waves.disturb(paddlePoint(body, side), time, effort);
  }

  emit(x: number, y: number, time: number, strength = 1) {
    this.rings.push({
      x,
      y,
      born: time,
      speed: 15 + strength * 7,
      life: 2.3 + strength * 0.4,
      alpha: Math.min(0.24, 0.15 * strength),
      lineWidth: 0.8 + strength * 0.25,
      blocked: Array(72).fill(false),
    });
    if (this.rings.length > 22) this.rings.shift();
  }

  /** Emits an organic water wave that propagates outward from a driftwood plank's real silhouette. */
  emitContour(body: PoolBody, time: number, mode: ContourRippleMode, droplets = true) {
    // A landing displaces water radially. Keep the pointed duck hull for contacts only.
    const duckDrop = mode === 'drop' && !body.hull && body.h > body.w * 1.2;
    const vertices = duckDrop ? Array.from({ length: 48 }, (_, i) => {
      const angle = i * Math.PI / 24;
      const nx = Math.cos(angle), ny = Math.sin(angle);
      const radius = body.h * .46;
      return { x: body.x + nx * radius, y: body.y + ny * radius,
        nx, ny, phase: angle * 2, energy: .85 };
    }) : sampleHullContour(poolHull(body, !body.hull), body.hull ? 80 : 48);
    if (droplets && (mode === 'pickup' || mode === 'drop')) {
      for (let i = 0; i < (duckDrop ? 3 : mode === 'pickup' ? 5 : 8); i++) {
        const p = vertices[Math.floor(Math.random() * vertices.length)];
        this.droplets.push({ x: p.x + p.nx * 2, y: p.y + p.ny * 2, vx: p.nx * (9 + Math.random() * 15),
          vy: mode === 'drop' ? -35 - Math.random() * 35 : -10,
          born: time + i * .025, life: .35 + Math.random() * .18, landed: false });
      }
      if (this.droplets.length > 64) this.droplets.splice(0, this.droplets.length - 64);
    }
    if (!vertices.length) return;
    const cfg =
      mode === 'drop'
        ? { speed: 34, life: 2.8, alpha: 0.29, lineWidth: 1.15, wobble: .4, offset: 2 }
        : mode === 'pickup'
          ? { speed: 21, life: 2.0, alpha: 0.23, lineWidth: 1.0, wobble: .3, offset: 2 }
          : mode === 'bump'
            ? { speed: 25, life: 2.3, alpha: 0.25, lineWidth: 1.1, wobble: .5, offset: 3 }
            : { speed: 13, life: 2.8, alpha: 0.075, lineWidth: 0.8, wobble: .65, offset: 1 };
    this.contours.push({
      cx: body.x,
      cy: body.y,
      born: time,
      ...cfg,
      lineWidth: duckDrop ? .44 : cfg.lineWidth * (body.hull ? .58 : mode === 'drop' && body.w === body.h ? .48 : 1),
      vertices,
      blocked: Array(vertices.length).fill(false),
      pointsX: new Float32Array(vertices.length),
      pointsY: new Float32Array(vertices.length),
    });
    if (this.contours.length > 22) this.contours.shift();
  }

  clear() {
    this.droplets = [];
    this.rings = [];
    this.contours = [];
    this.waves.clear();
  }

  paint(
    canvas: HTMLCanvasElement,
    bodies: PoolBody[],
    cards: number,
    lifted: number | undefined,
    time: number,
    width: number,
    height: number,
    ink: string,
  ) {
    if (this.lastCanvas !== canvas) {
      this.lastCanvas = canvas;
      this.ctx = canvas.getContext('2d');
    }
    const ctx = this.ctx;
    if (!ctx) return;

    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    for (const drop of this.droplets) {
      if (!drop.landed && time >= drop.born + drop.life) {
        drop.landed = true;
        this.waves.disturb({ x: drop.x + drop.vx * drop.life, y: drop.y + drop.vy * drop.life + 110 * drop.life ** 2 }, time, .15);
        this.emit(drop.x + drop.vx * drop.life, drop.y + drop.vy * drop.life + 110 * drop.life ** 2, time, .28);
      }
    }
    this.droplets = this.droplets.filter(drop => !drop.landed);
    // Future births are the following crests of a landing, not expired waves.
    this.rings = this.rings.filter(ring => time - ring.born < ring.life);
    this.contours = this.contours.filter(wave => time - wave.born < wave.life);


    // Clear the rounded backing store, including the fractional-DPR edge.
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!this.rings.length && !this.contours.length && time >= this.waves.until && !this.droplets.length) {
      if (this.waves.until) this.waves.clear();
      return;
    }

    // Precompute world-space hulls + AABBs ONCE per frame (instead of per-ripple).
    const cachedHulls: CachedHull[] = [];
    for (let i = 0; i < bodies.length; i++) {
      if (i === lifted) continue;
      const body = bodies[i];
      if (!body) continue;
      const wx = ((body.x % width) + width) % width;
      const hull = poolHull(body, i >= cards, wx);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let k = 0; k < hull.length; k++) {
        const p = hull[k];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      cachedHulls.push({ hull, minX, maxX, minY, maxY });
    }

    const strokeWater = (alpha: number, thickness: number) => {
      // Broad translucent trough plus offset specular crest, rather than ink outlines.
      ctx.save();
      ctx.strokeStyle = '#44665b'; ctx.globalAlpha = alpha * .34;
      ctx.lineWidth = thickness * 3.8; ctx.stroke();
      ctx.translate(0, -1.15); ctx.strokeStyle = '#f5fff8';
      ctx.globalAlpha = alpha * 1.45; ctx.lineWidth = thickness * .8; ctx.stroke();
      ctx.translate(0, 2.1); ctx.strokeStyle = '#44665b';
      ctx.globalAlpha = alpha * .65; ctx.lineWidth = thickness * .65; ctx.stroke();
      ctx.restore();
    };
    ctx.strokeStyle = ink;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    this.waves.paint(ctx, width, height, time, cachedHulls);

    // 1. Point-source circular wavefronts (ducks & localized splashes)
    for (let r = 0; r < this.rings.length; r++) {
      const ring = this.rings[r];
      const age = time - ring.born;
      if (age < 0) continue;
      const radius = 3 + age * ring.speed;
      const t = age / ring.life;
      const alpha = ring.alpha * Math.min(1, age / .09) * Math.pow(1 - t, 1.6) / Math.sqrt(1 + age * 1.8);
      if (alpha < 0.008) continue;

      const baseX = ((ring.x % width) + width) % width;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = ring.lineWidth;
      ctx.beginPath();
      for (let i = 0; i < 72; i++) {
        if (ring.blocked[i]) continue;
        const angle = (i + 0.5) * Math.PI / 36;
        const px = ring.x + Math.cos(angle) * radius;
        const py = ring.y + Math.sin(angle) * radius;
        if (pointInsideAnyHull(px, py, width, cachedHulls)) {
          ring.blocked[i] = true;
          continue;
        }
        const start = i * Math.PI / 36;
        const end = (i + 1) * Math.PI / 36;
        const cosStart = Math.cos(start) * radius;
        const sinStart = Math.sin(start) * radius;
        // Draw main copy and only the seam copy that could intersect [0, width]
        ctx.moveTo(baseX + cosStart, ring.y + sinStart);
        ctx.arc(baseX, ring.y, radius, start, end);
        if (baseX - radius < 0) {
          ctx.moveTo(baseX + width + cosStart, ring.y + sinStart);
          ctx.arc(baseX + width, ring.y, radius, start, end);
        }
        if (baseX + radius > width) {
          ctx.moveTo(baseX - width + cosStart, ring.y + sinStart);
          ctx.arc(baseX - width, ring.y, radius, start, end);
        }
      }
      strokeWater(alpha, ring.lineWidth);
    }

    // 2. Organic contour-propagating driftwood ripples
    for (let wIdx = 0; wIdx < this.contours.length; wIdx++) {
      const wave = this.contours[wIdx];
      const age = time - wave.born;
      if (age < 0) continue;
      const t = age / wave.life;
      const fadeIn = Math.min(1, age / 0.14);
      const fadeOut = Math.pow(1 - t, 1.75);
      const baseAlpha = wave.alpha * fadeIn * fadeOut;
      if (baseAlpha < 0.008) continue;

      const n = wave.vertices.length;
      const spread = wave.offset + wave.speed * Math.pow(age, 0.88);

      const ptsX = wave.pointsX;
      const ptsY = wave.pointsY;
      let waveMinX = Infinity, waveMaxX = -Infinity;
      for (let i = 0; i < n; i++) {
        const v = wave.vertices[i];
        const modulation = Math.sin(v.phase + age * 2.2) * wave.wobble * (0.35 + t * 0.65);
        const dist = spread * (0.9 + v.energy * 0.16) + modulation;
        const px = v.x + v.nx * dist;
        const py = v.y + v.ny * dist;
        ptsX[i] = px;
        ptsY[i] = py;
        if (px < waveMinX) waveMinX = px;
        if (px > waveMaxX) waveMaxX = px;
        if (!wave.blocked[i] && age > 0.12 && pointInsideAnyHull(px, py, width, cachedHulls)) {
          wave.blocked[i] = true;
        }
      }

      ctx.globalAlpha = baseAlpha;
      ctx.lineWidth = wave.lineWidth * (1 - t * 0.35);
      ctx.beginPath();
      const baseShift = (((wave.cx % width) + width) % width) - wave.cx;
      const shiftedMin = waveMinX + baseShift;
      const shiftedMax = waveMaxX + baseShift;

      for (let copy = -1; copy <= 1; copy++) {
        const offset = copy * width;
        if (shiftedMax + offset < 0 || shiftedMin + offset > width) continue;
        const shiftX = baseShift + offset;
        let drawing = false;
        for (let i = 0; i < n; i++) {
          const prev = (i - 1 + n) % n;
          const next = (i + 1) % n;
          const crest = Math.sin(wave.vertices[i].phase + t * 1.6);
          const skip = wave.blocked[i] || wave.blocked[next] || (t > 0.48 && crest < -.72);
          if (skip) {
            drawing = false;
            continue;
          }
          const m0x = (ptsX[prev] + ptsX[i]) * 0.5 + shiftX;
          const m0y = (ptsY[prev] + ptsY[i]) * 0.5;
          const m1x = (ptsX[i] + ptsX[next]) * 0.5 + shiftX;
          const m1y = (ptsY[i] + ptsY[next]) * 0.5;
          if (!drawing) {
            ctx.moveTo(m0x, m0y);
            drawing = true;
          }
          ctx.quadraticCurveTo(ptsX[i] + shiftX, ptsY[i], m1x, m1y);
        }
      }
      strokeWater(baseAlpha / Math.sqrt(1 + age), wave.lineWidth * (1 - t * .35));
    }

    for (const drop of this.droplets) {
      const age = time - drop.born;
      if (age < 0) continue;
      const x = ((drop.x + drop.vx * age) % width + width) % width;
      const y = drop.y + drop.vy * age + 110 * age * age;
      ctx.globalAlpha = .65 * (1 - age / drop.life);
      ctx.fillStyle = '#f5fff8'; ctx.beginPath();
      ctx.ellipse(x, y, 1, 1.8 + age * 2, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Clip moving solids too: waves remain on the water, never on driftwood or props.
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    for (let i = 0; i < cachedHulls.length; i++) {
      const c = cachedHulls[i];
      const hull = c.hull;
      for (let copy = -1; copy <= 1; copy++) {
        const shift = copy * width;
        if (c.maxX + shift < 0 || c.minX + shift > width) continue;
        for (let k = 0; k < hull.length; k++) {
          const p = hull[k];
          if (k === 0) ctx.moveTo(p.x + shift, p.y);
          else ctx.lineTo(p.x + shift, p.y);
        }
        ctx.closePath();
      }
    }
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
}

import type { Point, PoolBody } from './poolPhysics';

const STEP = 1 / 24;
const wrap = (i: number, n: number) => (i % n + n) % n;

/** World-space contact on the trailing flank. The mallard sprite faces local +Y. */
export function paddlePoint(body: PoolBody, side: number) {
  const rad = body.angle * Math.PI / 180;
  const x = side * body.w * .31, y = -body.h * .14;
  return { x: body.x + x * Math.cos(rad) - y * Math.sin(rad),
    y: body.y + x * Math.sin(rad) + y * Math.cos(rad) };
}

/** A small, periodic height field. Pulses share the same water, including at the seam. */
export class PaddleWaves {
  private surface = document.createElement('canvas');
  private brush = this.surface.getContext('2d')!;
  private pixels!: ImageData;
  private now = new Float32Array();
  private prior = new Float32Array();
  private solid = new Uint8Array();
  // A tile needs solving only if it or a neighbour contained a moving crest.
  private active = new Uint8Array();
  private next = new Uint8Array();
  private pulses: (Point & { strength: number })[] = [];
  private last = -1;
  until = 0;

  disturb(point: Point, time: number, strength: number) {
    this.pulses.push({ ...point, strength });
    this.until = time + 3.8;
  }

  clear() {
    this.pulses.length = 0;
    this.until = 0;
    this.last = -1;
    this.now.fill(0);
    this.prior.fill(0);
    this.active.fill(0);
    this.pixels?.data.fill(0);
  }

  paint(ctx: CanvasRenderingContext2D, width: number, height: number, time: number,
    obstacles: { hull: Point[]; minY: number; maxY: number }[]) {
    if (time >= this.until) {
      if (this.last >= 0) this.clear();
      return;
    }
    const cell = Math.max(2.5, Math.sqrt(width * height / 130000));
    const tile = 16;
    const columns = Math.ceil(width / cell / tile);
    const w = columns * tile, h = Math.ceil(height / cell);
    if (!this.pixels || w !== this.surface.width || h !== this.surface.height) {
      this.surface.width = w;
      this.surface.height = h;
      this.pixels = this.brush.createImageData(w, h);
      this.now = new Float32Array(w * h);
      this.prior = new Float32Array(w * h);
      this.solid = new Uint8Array(w * h);
      this.active = new Uint8Array(columns * Math.ceil(h / tile));
      this.next = new Uint8Array(this.active.length);
      this.last = -1;
    }
    const steps = this.last < 0 ? 1 : Math.min(3, Math.floor((time - this.last) / STEP));
    if (steps > 0) {
      this.last = this.last < 0 || steps === 3 ? time : this.last + steps * STEP;
      const sx = w / width, sy = h / height;
      const mask = this.solid;
      mask.fill(0);
      // Scan-convert the existing convex collision outlines, including wrapped copies.
      for (const { hull, minY, maxY } of obstacles) {
        for (let row = Math.max(1, Math.ceil(minY * sy)); row < h - 1 && row <= maxY * sy; row++) {
          const y = row / sy;
          let left = Infinity, right = -Infinity;
          for (let j = 0; j < hull.length; j++) {
            const a = hull[j], b = hull[(j + 1) % hull.length];
            if ((a.y > y) === (b.y > y)) continue;
            const x = (a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y)) * sx;
            left = Math.min(left, x);
            right = Math.max(right, x);
          }
          if (Math.ceil(left) > Math.floor(right)) continue;
          const start = wrap(Math.ceil(left), w), end = wrap(Math.floor(right), w);
          const base = row * w;
          mask.fill(1, base + start, base + (start <= end ? end + 1 : w));
          if (start > end) mask.fill(1, base, base + end + 1);
        }
      }
      for (const pulse of this.pulses) {
        const x = pulse.x * sx, y = pulse.y * sy;
        for (let j = Math.max(1, Math.floor(y) - 4); j <= Math.min(h - 2, y + 4); j++) {
          for (let i = Math.floor(x) - 4; i <= x + 4; i++) {
            const d = ((i - x) ** 2 + (j - y) ** 2) * .32;
            const column = wrap(i, w);
            const t = (j >> 4) * columns + (column >> 4);
            this.active[t] = 1;
            if (t >= columns) this.active[t - columns] = 1;
            if (t + columns < this.active.length) this.active[t + columns] = 1;
            this.active[(j >> 4) * columns + (wrap(column - 1, w) >> 4)] = 1;
            this.active[(j >> 4) * columns + (wrap(column + 1, w) >> 4)] = 1;
            this.now[j * w + column] += pulse.strength * (1 - d) * Math.exp(-d);
          }
        }
      }
      this.pulses.length = 0;
      const rgba = this.pixels.data;
      // Damped wave equation. A mirrored neighbour returns a faint crest at
      // solid edges. A lower local speed bends the front near those edges.
      for (let step = 0; step < steps; step++) {
        const a = this.now, b = this.prior;
        const next = this.next;
        next.fill(0);
        const rgba32 = new Uint32Array(rgba.buffer);
        for (let t = 0; t < this.active.length; t++) {
          if (!this.active[t]) continue;
          const x = t % columns * tile, y = Math.floor(t / columns) * tile;
          const end = Math.min(y + tile, h - 1);
          const left = x === 0 ? t + columns - 1 : t - 1;
          const right = x + tile === w ? t - columns + 1 : t + 1;
          for (let row = Math.max(y, 1); row < end; row++) {
            const start = row * w + x;
            for (let i = start; i < start + tile; i++) {
              if (mask[i]) { b[i] = a[i] = 0; rgba32[i] = 0; continue; }
              const l = x === 0 && i === start ? i + w - 1 : i - 1;
              const r = x + tile === w && i === start + tile - 1 ? i - w + 1 : i + 1;
              const u = i - w, v = i + w, z = a[i];
              const near = mask[l] | mask[r] | mask[u] | mask[v];
              const dx = (mask[r] ? z : a[r]) - z, dy = (mask[v] ? z : a[v]) - z;
              const laplace = dx + dy + (mask[l] ? z : a[l]) + (mask[u] ? z : a[u]) - 2 * z;
              const value = z + (z - b[i]) * (near ? .69 : .932) + (near ? .105 : .18) * laplace;
              b[i] = Math.abs(value) < .00025 ? 0 : value;
              if (b[i] || z) {
                next[t] = 1;
                if (i === start) next[left] = 1;
                if (i === start + tile - 1) next[right] = 1;
                if (row === y && y > 0) next[t - columns] = 1;
                if (row === y + tile - 1 && row + 1 < h) next[t + columns] = 1;
              }
              const slope = dx * .55 + dy, k = i * 4;
              rgba[k + 3] = Math.min(74, Math.abs(slope) * 340);
              if (!rgba[k + 3]) continue;
              rgba[k] = slope > 0 ? 255 : 56;
              rgba[k + 1] = slope > 0 ? 255 : 95;
              rgba[k + 2] = slope > 0 ? 252 : 87;
            }
          }
        }
        this.next = this.active;
        this.active = next;
        this.now = b;
        this.prior = a;
      }
      this.brush.putImageData(this.pixels, 0, 0);
    }
    ctx.drawImage(this.surface, 0, 0, width, height);
  }
}

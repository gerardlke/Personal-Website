import { poolHull, pointInHull, seamDistance, type PoolBody } from './poolPhysics';

type Ripple = { x: number; y: number; born: number; blocked: boolean[] };
/** Bounded, world-space wavefronts. Contact absorbs sectors instead of crossing solids. */
export class PoolRipples {
  private rings: Ripple[] = [];
  emit(x: number, y: number, time: number) {
    this.rings.push({ x, y, born: time, blocked: Array(72).fill(false) });
    if (this.rings.length > 18) this.rings.shift();
  }
  clear() { this.rings = []; }
  paint(canvas: HTMLCanvasElement, bodies: PoolBody[], cards: number, lifted: number | undefined, time: number, width: number, height: number, ink: string) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, width, height);
    this.rings = this.rings.filter(ring => time - ring.born < 2.5);
    ctx.strokeStyle = ink; ctx.lineWidth = .8;
    for (const ring of this.rings) {
      const age = time - ring.born, radius = 3 + age * 16;
      const hulls = bodies.flatMap((body, i) => i === lifted ? [] : [poolHull(body, i >= cards, ring.x + seamDistance(body.x - ring.x, width))]);
      ctx.globalAlpha = .19 * Math.pow(1 - age / 2.5, 2);
      for (let i = 0; i < 72; i++) {
        if (ring.blocked[i]) continue;
        const angle = (i + .5) * Math.PI / 36;
        const point = { x: ring.x + Math.cos(angle) * radius, y: ring.y + Math.sin(angle) * radius };
        if (hulls.some(hull => pointInHull(point, hull))) { ring.blocked[i] = true; continue; }
        for (const copy of [-width, 0, width]) {
          ctx.beginPath(); ctx.arc(((ring.x % width) + width) % width + copy, ring.y, radius, i * Math.PI / 36, (i + 1) * Math.PI / 36); ctx.stroke();
        }
      }
    }
    // Clip moving solids too: waves remain on the water, never on artwork.
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out';
    bodies.forEach((body, i) => {
      if (i === lifted) return;
      for (const copy of [-width, 0, width]) {
        const hull = poolHull(body, i >= cards, ((body.x % width) + width) % width + copy);
        ctx.beginPath(); hull.forEach((p, n) => n ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill();
      }
    });
    ctx.globalCompositeOperation = 'source-over';
  }
}

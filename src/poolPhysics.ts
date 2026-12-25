export type Point = { x: number; y: number };
export type PoolBody = {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  velocity: { x: number; y: number; angle?: number };
  /** Optional normalized convex hull in [-0.5, 0.5] body-local space (used by driftwood planks). */
  hull?: Point[];
};
export type PoolMaterial = { mass: number; round: boolean; pinned: boolean; lifted?: boolean };
export type PoolContactResult = { x: number; y: number; impact: number };
export const seamDistance = (v: number, width: number) => ((v + width / 2) % width + width) % width - width / 2;

/** Hulls follow the organic driftwood silhouette, painted ring, or duck contour; no added collision margin. */
export function poolHull(body: PoolBody, round: boolean, x = body.x): Point[] {
  const duck = round && body.h > body.w * 1.2;
  const local: Point[] = !round
    ? body.hull && body.hull.length >= 3
      ? body.hull.map(p => ({ x: p.x * body.w, y: p.y * body.h }))
      : [{ x: -body.w / 2, y: -body.h / 2 }, { x: body.w / 2, y: -body.h / 2 }, { x: body.w / 2, y: body.h / 2 }, { x: -body.w / 2, y: body.h / 2 }]
    : duck
      ? [[0, -.48], [.18, -.30], [.32, .02], [.30, .26], [.13, .38], [0, .48], [-.13, .38], [-.30, .26], [-.32, .02], [-.18, -.30]].map(([px, py]) => ({ x: px * body.w, y: py * body.h }))
      : Array.from({ length: 24 }, (_, i) => ({ x: Math.cos(i * Math.PI / 12) * body.w * .47, y: Math.sin(i * Math.PI / 12) * body.h * .47 }));
  const angle = body.angle * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  return local.map(p => ({ x: x + p.x * c - p.y * s, y: body.y + p.x * s + p.y * c }));
}

export function pointInHull(point: Point, hull: Point[]) {
  let sign = 0;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    const cross = (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);
    if (Math.abs(cross) < .001) continue;
    if (sign && Math.sign(cross) !== sign) return false;
    sign = Math.sign(cross);
  }
  return true;
}

/** Shared by collision resolution and the paint order of released objects. */
export function poolOverlap(a: PoolBody, b: PoolBody, roundA: boolean, roundB: boolean, width: number) {
  const dx = seamDistance(b.x - a.x, width), dy = b.y - a.y;
  if (Math.abs(dx) > (a.w + a.h + b.w + b.h) / 2 || Math.abs(dy) > (a.w + a.h + b.w + b.h) / 2) return null;
  const ha = poolHull(a, roundA), hb = poolHull(b, roundB, a.x + dx);
  let depth = Infinity, nx = 0, ny = 0;
  for (const hull of [ha, hb]) for (let i = 0; i < hull.length; i++) {
    const p = hull[i], q = hull[(i + 1) % hull.length];
    const length = Math.hypot(q.y - p.y, q.x - p.x);
    if (length < 1e-4) continue;
    const ax = -(q.y - p.y) / length, ay = (q.x - p.x) / length;
    let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
    for (const v of ha) { const d = v.x * ax + v.y * ay; minA = Math.min(minA, d); maxA = Math.max(maxA, d); }
    for (const v of hb) { const d = v.x * ax + v.y * ay; minB = Math.min(minB, d); maxB = Math.max(maxB, d); }
    const overlap = Math.min(maxA - minB, maxB - minA);
    if (overlap <= 0) return null;
    if (overlap < depth) { depth = overlap; nx = ax; ny = ay; }
  }
  if (dx * nx + dy * ny < 0) { nx *= -1; ny *= -1; }
  return { ha, hb, dx, dy, depth, nx, ny };
}

/** Separating-axis contacts across the seam; inverse mass controls yielding and buoyant driftwood bounce. */
export function resolvePoolContact(
  a: PoolBody,
  b: PoolBody,
  ma: PoolMaterial,
  mb: PoolMaterial,
  width: number,
  correction = 1,
): PoolContactResult | null {
  if (ma.lifted || mb.lifted) return null;
  const contact = poolOverlap(a, b, ma.round, mb.round, width);
  if (!contact) return null;
  const { ha, hb, dx, depth, nx, ny } = contact;
  const ia = ma.pinned ? 0 : 1 / ma.mass, ib = mb.pinned ? 0 : 1 / mb.mass, sum = ia + ib;
  if (!sum) return null;
  const bothDriftwood = !ma.round && !mb.round;
  const posCorrection = depth * correction;
  a.x -= nx * posCorrection * ia / sum; a.y -= ny * posCorrection * ia / sum;
  b.x += nx * posCorrection * ib / sum; b.y += ny * posCorrection * ib / sum;

  // Approximate contact point halfway between the deepest penetrating vertices along the normal.
  let deepA = ha[0], bestA = -Infinity;
  for (const v of ha) { const d = v.x * nx + v.y * ny; if (d > bestA) { bestA = d; deepA = v; } }
  let deepB = hb[0], bestB = Infinity;
  for (const v of hb) { const d = v.x * nx + v.y * ny; if (d < bestB) { bestB = d; deepB = v; } }
  const cx = (deepA.x + deepB.x) * 0.5;
  const cy = (deepA.y + deepB.y) * 0.5;

  const closing = (b.velocity.x - a.velocity.x) * nx + (b.velocity.y - a.velocity.y) * ny;
  if (closing >= 0) {
    // Even on gentle overlap, two touching driftwood planks give a soft buoyant nudge apart.
    if (bothDriftwood && correction === 1 && depth > 1.5) {
      const nudge = Math.min(18, depth * 2.2) / sum;
      a.velocity.x -= nudge * nx * ia; a.velocity.y -= nudge * ny * ia;
      b.velocity.x += nudge * nx * ib; b.velocity.y += nudge * ny * ib;
    }
    return null;
  }

  // Heavy buoyant rebound for driftwood-to-driftwood collisions; softer for small props.
  const restitution = bothDriftwood ? 0.56 : 0.28;
  const impulse = -(1 + restitution) * closing / sum;
  a.velocity.x -= impulse * nx * ia; a.velocity.y -= impulse * ny * ia;
  b.velocity.x += impulse * nx * ib; b.velocity.y += impulse * ny * ib;

  // Off-center glancing driftwood impacts impart realistic rotational twist in the water.
  if (bothDriftwood) {
    const rAx = cx - a.x, rAy = cy - a.y;
    const rBx = cx - (a.x + dx), rBy = cy - b.y;
    const torqueA = rAx * (-impulse * ny) - rAy * (-impulse * nx);
    const torqueB = rBx * (impulse * ny) - rBy * (impulse * nx);
    const inertiaA = Math.max(1200, ma.mass * (a.w * a.w + a.h * a.h) / 14);
    const inertiaB = Math.max(1200, mb.mass * (b.w * b.w + b.h * b.h) / 14);
    if (!ma.pinned && typeof a.velocity.angle === 'number') {
      a.velocity.angle = Math.max(-28, Math.min(28, a.velocity.angle + (torqueA / inertiaA) * 52));
    }
    if (!mb.pinned && typeof b.velocity.angle === 'number') {
      b.velocity.angle = Math.max(-28, Math.min(28, b.velocity.angle + (torqueB / inertiaB) * 52));
    }
  }

  return { x: cx, y: cy, impact: -closing };
}

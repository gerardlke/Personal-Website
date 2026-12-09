export type PoolBody = { x: number; y: number; w: number; h: number; angle: number; velocity: { x: number; y: number } };
export type PoolMaterial = { mass: number; round: boolean; pinned: boolean; lifted?: boolean };
export type Point = { x: number; y: number };
export const seamDistance = (v: number, width: number) => ((v + width / 2) % width + width) % width - width / 2;

/** Hulls follow the painted ring and duck silhouette; no added collision margin. */
export function poolHull(body: PoolBody, round: boolean, x = body.x): Point[] {
  const duck = round && body.h > body.w * 1.2;
  const local: Point[] = !round
    ? [{ x: -body.w / 2, y: -body.h / 2 }, { x: body.w / 2, y: -body.h / 2 }, { x: body.w / 2, y: body.h / 2 }, { x: -body.w / 2, y: body.h / 2 }]
    : duck
      ? [[0, -.48], [.18, -.30], [.32, .02], [.30, .26], [.13, .38], [0, .48], [-.13, .38], [-.30, .26], [-.32, .02], [-.18, -.30]].map(([px, py]) => ({ x: px * body.w, y: py * body.h }))
      : Array.from({ length: 24 }, (_, i) => ({ x: Math.cos(i * Math.PI / 12) * body.w * .43, y: Math.sin(i * Math.PI / 12) * body.h * .43 }));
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

/** Separating-axis contacts across the seam; inverse mass controls yielding. */
export function resolvePoolContact(a: PoolBody, b: PoolBody, ma: PoolMaterial, mb: PoolMaterial, width: number, correction = 1) {
  if ((!ma.round && !mb.round) || ma.lifted || mb.lifted) return;
  const dx = seamDistance(b.x - a.x, width), dy = b.y - a.y;
  if (Math.abs(dx) > (a.w + a.h + b.w + b.h) / 2 || Math.abs(dy) > (a.w + a.h + b.w + b.h) / 2) return;
  const ha = poolHull(a, ma.round), hb = poolHull(b, mb.round, a.x + dx);
  let depth = Infinity, nx = 0, ny = 0;
  for (const hull of [ha, hb]) for (let i = 0; i < hull.length; i++) {
    const p = hull[i], q = hull[(i + 1) % hull.length];
    const length = Math.hypot(q.y - p.y, q.x - p.x);
    const ax = -(q.y - p.y) / length, ay = (q.x - p.x) / length;
    let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
    for (const v of ha) { const d = v.x * ax + v.y * ay; minA = Math.min(minA, d); maxA = Math.max(maxA, d); }
    for (const v of hb) { const d = v.x * ax + v.y * ay; minB = Math.min(minB, d); maxB = Math.max(maxB, d); }
    const overlap = Math.min(maxA - minB, maxB - minA);
    if (overlap <= 0) return;
    if (overlap < depth) { depth = overlap; nx = ax; ny = ay; }
  }
  if (dx * nx + dy * ny < 0) { nx *= -1; ny *= -1; }
  const ia = ma.pinned ? 0 : 1 / ma.mass, ib = mb.pinned ? 0 : 1 / mb.mass, sum = ia + ib;
  if (!sum) return;
  depth *= correction;
  a.x -= nx * depth * ia / sum; a.y -= ny * depth * ia / sum;
  b.x += nx * depth * ib / sum; b.y += ny * depth * ib / sum;
  const closing = (b.velocity.x - a.velocity.x) * nx + (b.velocity.y - a.velocity.y) * ny;
  if (closing >= 0) return;
  const impulse = -(1 + .28) * closing / sum;
  a.velocity.x -= impulse * nx * ia; a.velocity.y -= impulse * ny * ia;
  b.velocity.x += impulse * nx * ib; b.velocity.y += impulse * ny * ib;
}

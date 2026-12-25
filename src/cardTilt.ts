export const MAX_CARD_TILT = 10;

/** Normalize against the stationary hit area. Corners have the same limit as edges. */
export function cardTiltTarget(x: number, y: number, width: number, height: number) {
  const u = x / width * 2 - 1, v = y / height * 2 - 1;
  const length = Math.max(1, Math.hypot(u, v));
  return { x: u / length, y: v / length };
}

export function cardTiltStep(seconds: number) {
  return 1 - Math.exp(-seconds * 9);
}

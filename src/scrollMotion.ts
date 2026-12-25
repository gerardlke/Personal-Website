/** Shared section capture boundary, measured against the whole visible window. */
export const SECTION_COVERAGE = .75;

/** A fully occupied viewport is already a useful reading position in a tall section. */
export function fillsViewport(rect: { top: number; bottom: number; height: number }, height: number) {
  return rect.height > height + 2 && rect.top <= 0 && rect.bottom >= height;
}

/** Viscous critically-damped ease-out: decisive arrival without a floaty tail. */
export function sectionEase(t: number) {
  if (t <= 0 || t >= 1) return Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - t, 3.2);
}

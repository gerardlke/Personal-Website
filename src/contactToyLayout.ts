/** Width owns toy dimensions; height owns the one-time release count. */
export const contactToySize = (width: number) => width <= 375
  ? 9.6 + Math.max(0, Math.min(1, (width - 320) / 55)) * 3.8
  : 13.4 + Math.max(0, Math.min(1, (width - 375) / 1065)) * 36.1;

export const contactToyCount = (height: number) => Math.round(24 + Math.max(0, Math.min(1, (height - 400) / 700)) * 104);
export const contactLayoutEase = (progress: number) => {
  const t = Math.max(0, Math.min(1, progress));
  return t * t * (3 - 2 * t);
};

/** One event-driven idle check for every section; no geometry reads while scrolling. */
const checks = new Set<() => void>();
const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
let disconnect: (() => void) | undefined;

export function subscribeScrollSettled(check: () => void) {
  checks.add(check);
  if (!disconnect) {
    let timer = 0, held = false, touching = false, escapedAt: number | null = null;
    const clear = () => window.clearTimeout(timer);
    const schedule = (delay = 130) => {
      clear();
      if (held || touching || document.hidden || (escapedAt !== null && Math.abs(scrollY - escapedAt) < 1)) return;
      escapedAt = null;
      timer = window.setTimeout(() => { for (const run of checks) run(); }, delay);
    };
    const activity = () => schedule();
    const resize = () => schedule(500);
    const intent = () => { escapedAt = null; schedule(); };
    const navigation = () => { escapedAt = null; clear(); };
    const down = () => { escapedAt = null; held = true; clear(); };
    const up = () => { held = false; schedule(); };
    const touchstart = () => { escapedAt = null; touching = true; clear(); };
    const touchend = (event: TouchEvent) => { touching = event.touches.length > 0; held = false; schedule(); };
    const cancelTouch = () => { touching = false; up(); };
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { escapedAt = scrollY; clear(); }
      else if (scrollKeys.has(event.key)) intent();
    };
    const keyup = (event: KeyboardEvent) => { if (scrollKeys.has(event.key)) schedule(); };
    const listeners = [
      ['scroll', activity], ['scrollend', activity], ['wheel', intent],
      ['touchstart', touchstart], ['touchmove', activity], ['touchend', touchend], ['touchcancel', cancelTouch],
      ['pointerdown', down], ['pointerup', up], ['pointercancel', up], ['blur', up],
      ['resize', resize], ['sectionnavigation', navigation], ['sectionnavigationend', activity],
      ['keydown', keydown], ['keyup', keyup],
    ] as const;
    for (const [type, listener] of listeners) window.addEventListener(type, listener as EventListener, { passive: true });
    document.addEventListener('visibilitychange', activity);
    const layout = new ResizeObserver(resize);
    document.querySelectorAll('main, .site-header, main > section, .portfolio > section').forEach(el => layout.observe(el));
    disconnect = () => {
      clear(); layout.disconnect();
      for (const [type, listener] of listeners) window.removeEventListener(type, listener as EventListener);
      document.removeEventListener('visibilitychange', activity);
    };
    schedule();
  }
  return () => {
    checks.delete(check);
    if (!checks.size) { disconnect?.(); disconnect = undefined; }
  };
}

import { useEffect, useRef, type ReactNode } from 'react';

/** One planar pose drives both the visible card and its Matter collider. */
export function ContactPresentation({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!, card = el.querySelector<HTMLElement>('.contact-card')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let angle = 0, target = 0, frame = 0, last = 0;
    const publish = () => {
      card.style.setProperty('--card-angle', `${angle}rad`);
      card.dataset.angle = String(angle);
      el.closest('#contact')?.dispatchEvent(new Event('cardpose'));
    };
    const tick = (now: number) => {
      const dt = last ? Math.min(50, now - last) : 16; last = now;
      angle += (target - angle) * (1 - Math.exp(-dt / 110));
      if (Math.abs(target - angle) < .0001) angle = target;
      publish();
      if (angle !== target) frame = requestAnimationFrame(tick);
      else { frame = 0; last = 0; }
    };
    const go = (next: number) => { target = reduce.matches ? 0 : next; if (!frame && target !== angle) frame = requestAnimationFrame(tick); };
    const reset = () => go(0);
    const move = (event: PointerEvent) => {
      if (reduce.matches || event.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      go(Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / (rect.width / 2))) * .045);
    };
    const motion = () => { cancelAnimationFrame(frame); frame = 0; angle = target = 0; publish(); };
    card.addEventListener('pointermove', move); card.addEventListener('pointerleave', reset);
    card.addEventListener('focusout', reset); reduce.addEventListener('change', motion);
    return () => { cancelAnimationFrame(frame); card.removeEventListener('pointermove', move); card.removeEventListener('pointerleave', reset); card.removeEventListener('focusout', reset); reduce.removeEventListener('change', motion); };
  }, []);
  return <div ref={root} className="contact-content content-width">{children}</div>;
}

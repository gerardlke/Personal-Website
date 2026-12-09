import { isSectionNavigating } from './SectionNavigator';
import { useEffect, type RefObject } from 'react';

/** Align a settled, misaligned section at 75% visibility from either direction. */
export function useProjectMagnet(field: RefObject<HTMLElement | null>, suspended: boolean) {
  useEffect(() => {
    const section = field.current?.closest<HTMLElement>('#projects');
    if (!section || suspended) return;
    let mode: 'approaching' | 'aligning' | 'engaged' | 'released' = 'approaching';
    let previousRatio = 0;
    let frame = 0, timer = 0, navigationUntil = 0;
    const change = (next: typeof mode) => { mode = next; section.dataset.magnet = next; };
    const release = () => { clearTimeout(timer); cancelAnimationFrame(frame); change('released'); };
    const align = () => {
      if (document.getElementById('root')?.inert) return;
      change('aligning');
      const from = scrollY, start = performance.now();
      const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600;
      const tick = (now: number) => {
        const progress = duration ? Math.min(1, (now - start) / duration) : 1;
        const ease = progress * progress * (3 - 2 * progress);
        const destination = scrollY + section.getBoundingClientRect().top;
        window.scrollTo({ top: from + (destination - from) * ease, behavior: 'instant' });
        if (progress < 1) frame = requestAnimationFrame(tick);
        else change('engaged');
      };
      frame = requestAnimationFrame(tick);
    };
    const scroll = () => {
      clearTimeout(timer);

      const rect = section.getBoundingClientRect();
      const height = window.visualViewport?.height ?? innerHeight;
      const ratio = Math.max(0, Math.min(rect.bottom, height) - Math.max(rect.top, 0)) / height;
      const entering = ratio >= previousRatio;
      previousRatio = ratio;
      if (isSectionNavigating() || mode === 'aligning' || performance.now() < navigationUntil) return;
      if (mode === 'released') change('approaching');
      if (mode === 'engaged' && Math.abs(rect.top) <= 3) return;
      if (ratio >= (entering ? .75 : .8)) {
        if (Math.abs(rect.top) <= 1) change('engaged');
        else timer = window.setTimeout(align, 180);
      }
    };
    const wheel = () => { clearTimeout(timer); if (isSectionNavigating() || mode === 'aligning' || mode === 'engaged') release(); };
    const pointer = (event: PointerEvent) => {
      if (!section.contains(event.target as Node)) { navigationUntil = performance.now() + 1500; release(); }
      else if (mode === 'aligning') release();
    };
    const key = (event: KeyboardEvent) => {
      if (['Escape', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp', ' '].includes(event.key)) release();
    };
    const navigation = () => { navigationUntil = performance.now() + 1500; release(); };
    const resize = () => {
      clearTimeout(timer);
      if (mode === 'aligning') release();
      if (mode === 'engaged') window.scrollTo({ top: scrollY + section.getBoundingClientRect().top, behavior: 'instant' });
    };
    change('approaching');
    scroll();
    window.addEventListener('sectionnavigation', release);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('wheel', wheel, { passive: true });
    window.addEventListener('pointerdown', pointer);
    window.addEventListener('keydown', key);
    window.addEventListener('hashchange', navigation);
    window.addEventListener('resize', resize);
    return () => {
      clearTimeout(timer); cancelAnimationFrame(frame);
      window.removeEventListener('sectionnavigation', release);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('pointerdown', pointer);
      window.removeEventListener('keydown', key);
      window.removeEventListener('hashchange', navigation);
      window.removeEventListener('resize', resize);
    };
  }, [field, suspended]);
}

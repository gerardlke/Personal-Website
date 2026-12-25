import { fillsViewport, sectionEase, SECTION_COVERAGE } from './scrollMotion';
import { subscribeScrollSettled } from './scrollSettled';
import { isSectionNavigating } from './SectionNavigator';
import { useEffect, type RefObject } from 'react';

/** Align a settled, misaligned section at 75% viewport coverage from either direction. */
export function useProjectMagnet(field: RefObject<HTMLElement | null>, suspended: boolean) {
  useEffect(() => {
    const section = field.current?.closest<HTMLElement>('#projects');
    if (!section || suspended) return;
    let mode: 'approaching' | 'aligning' | 'engaged' | 'released' = 'approaching';
    let frame = 0, resizeFrame = 0, timer = 0;
    const change = (next: typeof mode) => { mode = next; section.dataset.magnet = next; };
    const release = () => { clearTimeout(timer); cancelAnimationFrame(frame); cancelAnimationFrame(resizeFrame); change('released'); };
    const align = () => {
      if (document.getElementById('root')?.inert || document.querySelector('dialog[open]')) return;
      change('aligning');
      const from = scrollY, start = performance.now();
      const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 420;
      const tick = (now: number) => {
        const progress = duration ? Math.min(1, (now - start) / duration) : 1;
        const ease = sectionEase(progress);
        const destination = scrollY + section.getBoundingClientRect().top;
        window.scrollTo({ top: from + (destination - from) * ease, behavior: 'instant' });
        if (progress < 1) frame = requestAnimationFrame(tick);
        else change('engaged');
      };
      frame = requestAnimationFrame(tick);
    };
    const scroll = () => {
      clearTimeout(timer);
      if (window.visualViewport && window.visualViewport.scale !== 1) return;

      const rect = section.getBoundingClientRect();
      const height = window.visualViewport?.height ?? innerHeight;
      if (fillsViewport(rect, height)) return;
      const ratio = Math.max(0, Math.min(rect.bottom, height) - Math.max(rect.top, 0)) / height;
      if (isSectionNavigating() || mode === 'aligning' || document.getElementById('root')?.inert || document.querySelector('dialog[open]')) return;
      if (mode === 'released') change('approaching');
      if (mode === 'engaged' && Math.abs(rect.top) <= 3) return;
      if (ratio >= SECTION_COVERAGE - .001) {
        if (Math.abs(rect.top) <= 1) change('engaged');
        else align();
      }
    };
    const wheel = () => { clearTimeout(timer); if (isSectionNavigating() || mode === 'aligning' || mode === 'engaged') release(); };
    const pointer = (event: PointerEvent) => {
      if (!section.contains(event.target as Node)) release();
      else if (mode === 'aligning') release();
    };
    const key = (event: KeyboardEvent) => {
      if (['Escape', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp', ' '].includes(event.key)) release();
    };
    const navigation = release;
    const resize = () => {
      clearTimeout(timer);
      if (window.visualViewport && window.visualViewport.scale !== 1) return;
      if (mode === 'aligning') release();
      if (mode === 'engaged') {
        cancelAnimationFrame(resizeFrame);
        const until = performance.now() + 750;
        const pin = () => {
          if (mode !== 'engaged' || isSectionNavigating()) return;
          const rect = section.getBoundingClientRect();
          if (fillsViewport(rect, window.visualViewport?.height ?? innerHeight)) return;
          window.scrollTo({ top: scrollY + rect.top, behavior: 'instant' });
          if (performance.now() < until) resizeFrame = requestAnimationFrame(pin);
        };
        pin();
      }
      else timer = window.setTimeout(scroll, 500);
    };
    change('approaching');
    const unsubscribe = subscribeScrollSettled(scroll);
    window.addEventListener('sectionnavigation', release);
    window.addEventListener('wheel', wheel, { passive: true });
    window.addEventListener('pointerdown', pointer);
    window.addEventListener('keydown', key);
    window.addEventListener('hashchange', navigation);
    window.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('resize', resize);
    return () => {
      clearTimeout(timer); cancelAnimationFrame(frame); cancelAnimationFrame(resizeFrame);
      window.removeEventListener('sectionnavigation', release);
      unsubscribe();
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('pointerdown', pointer);
      window.removeEventListener('keydown', key);
      window.removeEventListener('hashchange', navigation);
      window.removeEventListener('resize', resize);
      window.visualViewport?.removeEventListener('resize', resize);
    };
  }, [field, suspended]);
}

import { fillsViewport, sectionEase, SECTION_COVERAGE } from './scrollMotion';
import { subscribeScrollSettled } from './scrollSettled';
import { isSectionNavigating } from './SectionNavigator';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

type Mode = 'approaching' | 'aligning' | 'engaged' | 'released';
export function useRoomMagnet(root: RefObject<HTMLElement | null>) {
  const [mode, setMode] = useState<Mode>('approaching');
  const state = useRef<Mode>('approaching');
  const frame = useRef(0);
  const change = useCallback((next: Mode) => { state.current = next; setMode(next); }, []);
  const align = useCallback(() => {
    cancelAnimationFrame(frame.current);
    if (!root.current) return;
    change('aligning');
    const from = scrollY, start = performance.now();
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 460;
    const tick = (now: number) => {
      if (!root.current) return;
      const destination = root.current.getBoundingClientRect().top + scrollY;
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const ease = sectionEase(t);
      window.scrollTo({ top: from + (destination - from) * ease, behavior: 'instant' });
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else change('engaged');
    };
    frame.current = requestAnimationFrame(tick);
  }, [root, change]);
  const release = useCallback((direction?: -1 | 1) => {
    cancelAnimationFrame(frame.current);
    change('released');
    if (direction && root.current) {
      const r = root.current.getBoundingClientRect();
      const sibling = direction > 0 ? root.current.nextElementSibling : root.current.previousElementSibling;
      const bufferHeight = sibling?.classList.contains('section-buffer') ? sibling.getBoundingClientRect().height : 0;
      window.scrollTo({ top: scrollY + r.top + direction * (r.height + bufferHeight), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }, [root, change]);
  useEffect(() => {
    let measuredWidth = innerWidth, measuredHeight = window.visualViewport?.height ?? innerHeight;
    let resizingUntil = 0, resizeFrame = 0, captureTimer = 0;
    const measure = () => {
      if (!root.current) return;
      const height = window.visualViewport?.height ?? innerHeight;
      // Browser pinch zoom is left to the browser.
      if (window.visualViewport && window.visualViewport.scale !== 1) return;
      measuredWidth = innerWidth; measuredHeight = height;
      // Keep the room anchored through the 480ms typography/layout easing.
      resizingUntil = performance.now() + 750;
      window.clearTimeout(captureTimer);
      root.current.style.setProperty('--room-height', `${height}px`);
      if (state.current === 'engaged') {
        const rect = root.current.getBoundingClientRect();
        if (fillsViewport(rect, height)) return;
        window.scrollTo({ top: rect.top + scrollY, behavior: 'instant' });
        cancelAnimationFrame(resizeFrame);
        const settle = () => {
          if (state.current !== 'engaged' || !root.current) return;
          const rect = root.current.getBoundingClientRect();
          if (fillsViewport(rect, window.visualViewport?.height ?? innerHeight)) return;
          const top = rect.top;
          if (Math.abs(top) > 1) window.scrollTo({ top: top + scrollY, behavior: 'instant' });
          if (performance.now() < resizingUntil) resizeFrame = requestAnimationFrame(settle);
        };
        resizeFrame = requestAnimationFrame(settle);
      } else captureTimer = window.setTimeout(scroll, 500);
    };
    const scroll = () => {
      window.clearTimeout(captureTimer);
      if (window.visualViewport && window.visualViewport.scale !== 1) return;
      if (isSectionNavigating() || !root.current || state.current === 'aligning' || document.querySelector('dialog[open]') || document.getElementById('root')?.inert) return;
      const r = root.current.getBoundingClientRect();
      const height = window.visualViewport?.height ?? innerHeight;
      if (measuredWidth !== innerWidth || measuredHeight !== height) { measure(); return; }
      if (fillsViewport(r, height)) return;
      if (state.current === 'engaged' && performance.now() < resizingUntil) {
        if (Math.abs(r.top) > 1) window.scrollTo({ top: r.top + scrollY, behavior: 'instant' });
        return;
      }
      const ratio = Math.max(0, Math.min(r.bottom, height) - Math.max(r.top, 0)) / height;
      if (state.current === 'released' || (state.current === 'engaged' && Math.abs(r.top) > 3)) change('approaching');
      // Let the current wheel/touch burst settle before taking over the scroll.
      if (state.current === 'approaching' && ratio >= SECTION_COVERAGE - .001) align();
    };
    const key = (e: KeyboardEvent) => {
      window.clearTimeout(captureTimer);
      if (e.key === 'Escape' && root.current?.dataset.active === 'overview') release();
      if (['PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) release();
    };
    const link = (e: MouseEvent) => {
      const anchor = (e.target as Element).closest('a[href^="#"]');
      if (anchor && anchor.getAttribute('href') !== '#desk') { window.clearTimeout(captureTimer); release(); }
    };
    const interrupt = () => { window.clearTimeout(captureTimer); if (state.current === 'aligning' || performance.now() < resizingUntil) { cancelAnimationFrame(resizeFrame); release(); } };
    const navigation = () => { window.clearTimeout(captureTimer); release(); change('approaching'); };
    window.addEventListener('sectionnavigation', navigation);
    measure();
    const unsubscribe = subscribeScrollSettled(scroll);
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    window.addEventListener('keydown', key);
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('pointerdown', interrupt);
    document.addEventListener('click', link);
    return () => {
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(resizeFrame);
      window.clearTimeout(captureTimer);
      window.removeEventListener('sectionnavigation', navigation);
      unsubscribe();
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      window.removeEventListener('keydown', key);
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('pointerdown', interrupt);
      document.removeEventListener('click', link);
    };
  }, [root, align, change, release]);
  return { mode, align, release };
}

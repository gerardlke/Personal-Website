import { subscribeScrollSettled } from './scrollSettled';
import { fillsViewport, SECTION_COVERAGE } from './scrollMotion';
import { useEffect } from 'react';
import { isSectionNavigating, SECTIONS, smoothScrollToPosition, stopSectionScroll } from './SectionNavigator';

/** Capture only near an edge; long sections must remain readable in the middle. */
export function useSectionMagnet(suspended: boolean) {
  useEffect(() => {
    if (suspended) return;
    const unsubscribe = subscribeScrollSettled(() => {
      if (window.visualViewport && window.visualViewport.scale !== 1) return;
      if (isSectionNavigating() || document.getElementById('root')?.inert || document.querySelector('dialog[open]')) return;
      const height = window.visualViewport?.height ?? innerHeight;
      for (const { id } of SECTIONS) {
        // Interactive sections retain their lifecycle-aware magnets.
        if (id === 'desk' || id === 'projects') continue;
        const section = document.getElementById(id);
        if (!section) continue;
        const introBottom = id === 'home' ? document.querySelector('.intro')!.getBoundingClientRect().bottom : 0;
        const rect = id === 'home'
          ? { top: -scrollY, bottom: introBottom, height: introBottom + scrollY }
          : section.getBoundingClientRect();
        if (fillsViewport(rect, height)) continue;
        // The end of a tall closing section is a reading position, not a departure.
        if (id === 'contact' && document.documentElement.scrollHeight - (scrollY + height) <= 2) continue;
        const visible = Math.max(0, Math.min(rect.bottom, height) - Math.max(rect.top, 0));
        if (visible < height * (SECTION_COVERAGE - .001)) continue;
        // The middle of a tall section must never jump away.
        const bottom = rect.bottom - height;
        const offset = rect.height > height + 2 && Math.abs(bottom) < Math.abs(rect.top) ? bottom : rect.top;
        if (Math.abs(offset) <= 2 || Math.abs(offset) > height * (1 - SECTION_COVERAGE) + 1) continue;
        smoothScrollToPosition(scrollY + offset);
        break;
      }
    });
    return () => { unsubscribe(); stopSectionScroll(); };
  }, [suspended]);
}

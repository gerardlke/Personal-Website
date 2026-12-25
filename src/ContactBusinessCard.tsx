import { useEffect, useId, useRef, useState } from 'react';
import { Download, Github, Linkedin, Mail } from 'lucide-react';
import { asset } from './assets';
import { profile, contacts } from './content';
import { track } from './analytics';

/** Both faces stay mounted throughout the turn; the outer card owns the shared planar tilt. */
export function ContactBusinessCard() {
  const root = useRef<HTMLDivElement>(null), turntable = useRef<HTMLDivElement>(null);
  const instructions = useId();
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [flipping, setFlipping] = useState(false);
  useEffect(() => {
    const card = root.current!, inner = turntable.current!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let angle = 0, destination = 0, frame = 0, visibleSide = 'front', currentLift = 0;
    let motion: { from: number; to: number; start: number; lift: number } | null = null;
    let press: { x: number; y: number } | null = null;
    const announceFlip = (active: boolean) => card.closest('#contact')?.dispatchEvent(new CustomEvent('cardflip', { detail: active }));
    const paint = (progress: number) => {
      const ease = progress ** 3 * (progress * (progress * 6 - 15) + 10);
      const lift = motion ? motion.lift * (1 - ease) + (1 - motion.lift) * Math.sin(progress * Math.PI) ** 2 : 0;
      currentLift = lift;
      const rad = angle * Math.PI / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      inner.style.transform = `translate3d(0, ${-4 * lift}px, 0) rotateY(${angle}deg)`;
      card.style.setProperty('--flip-lift', String(lift));
      card.style.setProperty('--flip-shift', String(lift * Math.sign((motion?.to || 0) - (motion?.from || 0))));
      card.style.setProperty('--flip-cos', Math.abs(cosA).toFixed(5));
      card.style.setProperty('--flip-sin', sinA.toFixed(5));
      const next = cosA < 0 ? 'back' : 'front';
      if (next !== visibleSide) {
        if (card.contains(document.activeElement) && document.activeElement !== card) card.focus({ preventScroll: true });
        visibleSide = next; setSide(next);
      }
    };
    const finish = () => {
      angle = destination = ((destination % 360) + 360) % 360;
      motion = null; frame = 0; paint(0); setFlipping(false); announceFlip(false);
      scheduleIdleFlip();
    };
    const tick = (now: number) => {
      if (!motion) return;
      const t = Math.min(1, (now - motion.start) / 1480);
      // Front-load the turn, then give its final degrees a long, gentle settling tail.
      const q = 1 - (1 - t) ** 1.6;
      const ease = q * q * q * (q * (q * 6 - 15) + 10);
      angle = motion.from + (motion.to - motion.from) * ease; paint(t);
      if (t < 1) frame = requestAnimationFrame(tick); else finish();
    };
    let idleTimer = 0, onScreen = false, hovered = false;
    const clearIdleFlip = () => { window.clearTimeout(idleTimer); idleTimer = 0; };
    const canAutoFlip = () => (
      onScreen &&
      !document.hidden &&
      !reduce.matches &&
      !hovered &&
      !motion &&
      !card.contains(document.activeElement) &&
      !document.querySelector('dialog[open]') &&
      !document.getElementById('root')?.inert
    );
    const scheduleIdleFlip = () => {
      clearIdleFlip();
      if (!onScreen || document.hidden || reduce.matches) return;
      idleTimer = window.setTimeout(() => {
        idleTimer = 0;
        if (canAutoFlip()) flip(1, false);
        else scheduleIdleFlip();
      }, 20000);
    };
    const flip = (direction: number, shouldFocus = true) => {
      clearIdleFlip();
      cancelAnimationFrame(frame);
      destination += direction * 180;
      if (shouldFocus) card.focus({ preventScroll: true });
      if (reduce.matches) { finish(); return; }
      motion = { from: angle, to: destination, start: performance.now(), lift: currentLift };
      setFlipping(true); announceFlip(true); frame = requestAnimationFrame(tick);
    };
    const down = (event: PointerEvent) => { press = { x: event.clientX, y: event.clientY }; scheduleIdleFlip(); };
    const click = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || event.target.closest('a, button')) return;
      const selection = getSelection(); if (selection && !selection.isCollapsed) return;
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) { press = null; return; }
      press = null;
      const rect = card.getBoundingClientRect();
      flip(event.clientX < rect.left + rect.width / 2 ? -1 : 1);
    };
    const key = (event: KeyboardEvent) => {
      if (event.target !== card || event.repeat || !['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault(); flip(event.key === 'ArrowLeft' ? -1 : 1);
    };
    const onEnter = () => { hovered = true; clearIdleFlip(); };
    const onLeave = () => { hovered = false; scheduleIdleFlip(); };
    const onActivity = () => { if (onScreen) scheduleIdleFlip(); };
    const onVisibility = () => { if (document.hidden) clearIdleFlip(); else scheduleIdleFlip(); };
    const motionChange = () => { if (reduce.matches) { clearIdleFlip(); cancelAnimationFrame(frame); finish(); } else scheduleIdleFlip(); };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) scheduleIdleFlip();
      else clearIdleFlip();
    }, { threshold: 0.25 });
    observer.observe(card);
    card.addEventListener('pointerdown', down); card.addEventListener('click', click); card.addEventListener('keydown', key);
    card.addEventListener('pointerenter', onEnter); card.addEventListener('pointerleave', onLeave);
    card.addEventListener('focusin', clearIdleFlip); card.addEventListener('focusout', scheduleIdleFlip);
    const activityEvents = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;
    for (const type of activityEvents) window.addEventListener(type, onActivity, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    reduce.addEventListener('change', motionChange);
    return () => {
      clearIdleFlip(); observer.disconnect(); cancelAnimationFrame(frame);
      if (motion) announceFlip(false);
      card.removeEventListener('pointerdown', down); card.removeEventListener('click', click); card.removeEventListener('keydown', key);
      card.removeEventListener('pointerenter', onEnter); card.removeEventListener('pointerleave', onLeave);
      card.removeEventListener('focusin', clearIdleFlip); card.removeEventListener('focusout', scheduleIdleFlip);
      for (const type of activityEvents) window.removeEventListener(type, onActivity);
      document.removeEventListener('visibilitychange', onVisibility);
      reduce.removeEventListener('change', motionChange);
    };
  }, []);
  return <div ref={root} className="contact-card" role="group" tabIndex={0} aria-label={`Contact card, ${side === 'front' ? 'contact details' : 'reverse side'}`} aria-describedby={instructions} data-side={side} data-flipping={flipping}>
    <div className="contact-card-shadow" aria-hidden="true"/>
    <div ref={turntable} className="contact-card-turntable">
      <div className="contact-card-front" aria-hidden={side !== 'front'} inert={side !== 'front'}>
        <ContactDetails/>
      </div>
      <div className="contact-card-back" aria-hidden={side !== 'back'} inert={side !== 'back'}><p className="card-signoff">{profile.signoff}</p></div>
    </div>
    <span id={instructions} className="sr-only">Click the left or right half to turn the card that way. Press Enter or Space to flip, or use the left and right arrow keys.</span>
  </div>;
}

export function ContactDetails() {
  return <>
  <div className="card-identity"><h2>Gerard Lum</h2><p className="card-role">{profile.role}</p><img className="card-portrait" src={asset('assets/gerard-440.jpg')} alt="Portrait of Gerard Lum" width="440" height="440"/></div>
  <div className="card-information">
    <div className="card-details">
      <a className="card-email" href={`mailto:${contacts.email}`} onClick={() => track('contact_email')}><Mail size={18}/><span>{contacts.email}</span></a>
      <a aria-label="LinkedIn" href={contacts.linkedin} target="_blank" rel="noreferrer" onClick={() => track('contact_linkedin')}><Linkedin size={18}/><span>{contacts.linkedin.replace(/^https:\/\/(www\.)?/, '')}</span></a>
      <a aria-label="GitHub" href={contacts.github} target="_blank" rel="noreferrer" onClick={() => track('contact_github')}><Github size={18}/><span>{contacts.github.replace('https://', '')}</span></a>
    </div>
    <div className="card-actions"><a className="card-resume" href={asset('resume.pdf')} target="_blank" rel="noopener noreferrer" onClick={() => track('resume_download')}><Download size={16}/><span>Get a copy of my resume!<span className="sr-only"> (PDF, opens in a new tab)</span></span></a></div>
  </div>
  </>;
}

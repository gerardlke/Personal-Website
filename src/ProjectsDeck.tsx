import {
  lazy, Suspense, useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Files, Network, Orbit, ClipboardPlus, Stethoscope, Pill,
  MessageCircleQuestion, Search, BookMarked, Tags, Users, MessagesSquare,
  TextSelect, ScanText, ListChecks, Camera, TrafficCone, GitCompare,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Lock,
  Maximize2,
  Minus,
  X,
} from 'lucide-react';
import { plainSummary, projects, type Project } from './content';

import { projectVideoSource } from './ProjectCardMedia';
import { drainSand } from './drainSand';
import { RiverCardContent } from './RiverCardContent';
import { asset } from './assets';
import {
  FloatingProjectCards,
  projectTone,
  type RiverOpenPayload,
  type RiverSnapshot,
  type FloatingRiverHandle,
} from './FloatingProjectCards';

import { TechSkillIcon, skillBrandColor } from './TechIcons';

import { ArchitectureGraph } from './ArchitectureGraph';
import './project-showcase.css';

type ModalPhase = 'idle' | 'opening' | 'open' | 'closing';
type SwipeDir = 'none' | 'next' | 'prev';

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced;
}

/**
 * Infinite leftward marquee wheel displaying the project's tech stack.
 * Moves at a constant pixel speed regardless of window width (42s full cycle,
 * 1.4x slower than the previous 30s baseline), smoothly decelerates to 0.5x
 * while hovered, and smoothly accelerates back to 1.0x on pointer leave.
 */
function TechStackMarquee({ skills, reduced }: { skills: string[]; reduced: boolean }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const motion = useRef<Animation | null>(null);

  const repeatCount = reduced ? 1 : skills.length <= 3 ? 4 : 3;
  const halfTrack: string[] = [];
  for (let r = 0; r < repeatCount; r++) {
    for (const s of skills) halfTrack.push(s);
  }

  useEffect(() => {
    const track = trackRef.current;
    if (!track || reduced) return;

    const animation = track.animate(
      [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-50%,0,0)' }],
      { duration: 42000, iterations: Infinity, easing: 'linear' }
    );
    motion.current = animation;
    animation.pause();
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) animation.play();
      else animation.pause();
    });
    observer.observe(track);
    return () => {
      observer.disconnect();
      animation.cancel();
      motion.current = null;
    };
  }, [skills, reduced]);

  return (
    <section className="showcase-marquee-section" aria-label="Tech stack">
      <div className="showcase-marquee-header">
        <h3>Built with</h3>
      </div>
      <div
        className="showcase-marquee-viewport"
        onMouseEnter={() => {
          motion.current?.updatePlaybackRate(.5);
        }}
        onMouseLeave={() => {
          motion.current?.updatePlaybackRate(1);
        }}
      >
        <ul ref={trackRef} className="showcase-marquee-track project-detail-tags">
          {halfTrack.map((skill, idx) => (
            <li
              key={`a-${skill}-${idx}`}
              aria-hidden={idx >= skills.length || undefined}
              className="showcase-marquee-item"
              style={{ '--skill-color': skillBrandColor(skill) } as CSSProperties}
            >
              <TechSkillIcon skill={skill} />
              <span>{skill}</span>
            </li>
          ))}
          {halfTrack.map((skill, idx) => (
            <li
              key={`b-${skill}-${idx}`}
              className="showcase-marquee-item"
              style={{ '--skill-color': skillBrandColor(skill) } as CSSProperties}
              aria-hidden="true"
            >
              <TechSkillIcon skill={skill} />
              <span>{skill}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// A schematic of the documented workflow, separate from the interactive sandbox.
const workflows: Record<string, [typeof Files, string][]> = {
  onion: [[Files,'Documents'],[Network,'Concepts'],[Orbit,'3D map']],
  veasna: [[ClipboardPlus,'Check-in'],[Stethoscope,'Screening'],[Pill,'Care plan']],
  rag: [[MessageCircleQuestion,'Question'],[Search,'Retrieval'],[BookMarked,'Citation']],
  geekedin: [[Tags,'Interests'],[Users,'Matches'],[MessagesSquare,'Community']],
  highlieter: [[TextSelect,'Passage'],[ScanText,'Framing'],[ListChecks,'Sources']],
  same: [[Camera,'Camera'],[TrafficCone,'Incident'],[GitCompare,'Plans']],
};

const ProjectSandbox = lazy(() => import('./ProjectSandboxes').then(module => ({ default: module.ProjectSandbox })));

function ReadySignal({ onReady }: { onReady: () => void }) {
  useLayoutEffect(onReady, [onReady]);
  return null;
}

function SandboxGate({ project, active, reduced }: { project: Project; active: boolean; reduced: boolean }) {
  const bed = useRef<HTMLDivElement>(null);
  const grains = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [clear, setClear] = useState(false);

  const ready = useRef(false);
  const markReady = useCallback(() => {
    ready.current = true;
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!active || clear) return;
    if (reduced) { setClear(true); return; }
    const surface = bed.current, canvas = grains.current;
    if (!surface || !canvas) return;
    return drainSand(surface, canvas, () => ready.current, () => setClear(true));
  }, [active, reduced, clear]);

  useLayoutEffect(() => {
    const room = preview.current;
    if (clear && loaded && room && document.activeElement === room.closest('section')) {
      room.focus({ preventScroll:true });
    }
  }, [clear, loaded]);

  return <div className="tray-interior">
      {active && <div className="sandbox-room" ref={preview} tabIndex={0} inert={!clear || !loaded}
        aria-label={project.name + ' interactive preview'} role="region">
        <Suspense fallback={<p role="status" className="sandbox-loading">Loading sandbox...</p>}>
          <ProjectSandbox project={project} />
          <ReadySignal onReady={markReady} />
        </Suspense>
      </div>}
      {(!clear || !loaded) && <>
        <div className="sand-bed" ref={bed} aria-hidden="true" />
        {active && !reduced && <canvas ref={grains} aria-hidden="true" />}
      </>}
  </div>;
}

function ProjectWindow({
  project,
  projectIndex,
  live = false,
  swipeDir = 'none',
  swipeSeq = 0,
  onExpand,
  onNavigateProject,
  embedded = false,
  reduced = false,
}: {
  project: Project;
  projectIndex: number;
  live?: boolean;
  swipeDir?: SwipeDir;
  swipeSeq?: number;
  onExpand?: () => void;
  onNavigateProject?: (nextIndex: number, dir: SwipeDir) => void;
  embedded?: boolean;
  reduced?: boolean;
}) {
  const id = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const [reachedEnd, setReachedEnd] = useState(false);
  const sandboxRef = useRef<HTMLElement>(null);
  const preview = embedded && !live;
  const visitSandbox = () => {
    sandboxRef.current?.focus({ preventScroll: true });
    const reader = scrollRef.current;
    if (reader) reader.scrollTo({top:reader.scrollHeight, behavior:reduced ? 'instant' : 'smooth'});
  };
  useLayoutEffect(() => {
    if (preview) return;
    document.body.style.setProperty('--cursor-project', getComputedStyle(scrollRef.current!).getPropertyValue('--project-accent'));
    return () => { document.body.style.removeProperty('--cursor-project'); };
  }, [preview, projectIndex]);
  const [windowed, setWindowed] = useState(false);
  // Inactive by default: all 3 boxes equal width & unhighlighted until clicked.
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [swipePending, setSwipePending] = useState<SwipeDir>('none');

  const wheelAccum = useRef(0);
  const wheelResetTimer = useRef(0);
  const swipeLockUntil = useRef(0);
  const swipeDelayTimer = useRef(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const prevIndex = (projectIndex - 1 + projects.length) % projects.length;
  const nextIndex = (projectIndex + 1) % projects.length;
  const prevProject = projects[prevIndex];
  const nextProject = projects[nextIndex];

  useEffect(() => {
    setReachedEnd(false);
    setActiveStep(null);
    setSwipePending('none');
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    if (progressRef.current) progressRef.current.style.transform = 'scaleX(0)';
  }, [project.id, swipeSeq, preview]);

  useEffect(() => {
    return () => {
      clearTimeout(wheelResetTimer.current);
      clearTimeout(swipeDelayTimer.current);
    };
  }, [preview]);

  const triggerDelayedNavigate = (targetIndex: number, dir: SwipeDir) => {
    if (!onNavigateProject) return;
    const now = performance.now();
    swipeLockUntil.current = now + 720;
    wheelAccum.current = 0;
    clearTimeout(swipeDelayTimer.current);
    setReachedEnd(false);
    setSwipePending(dir);
    swipeDelayTimer.current = window.setTimeout(() => {
      setSwipePending('none');
      onNavigateProject(targetIndex, dir);
    }, 115);
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!onNavigateProject) return;
    const now = performance.now();
    if (now < swipeLockUntil.current) return;
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.15 || Math.abs(event.deltaX) < 3) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('.arch-graph-canvas')) return;

    wheelAccum.current += event.deltaX;
    clearTimeout(wheelResetTimer.current);
    wheelResetTimer.current = window.setTimeout(() => {
      wheelAccum.current = 0;
    }, 220);

    if (Math.abs(wheelAccum.current) >= 62) {
      const dir: SwipeDir = wheelAccum.current > 0 ? 'next' : 'prev';
      triggerDelayedNavigate(dir === 'next' ? nextIndex : prevIndex, dir);
    }
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length < 1) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('.arch-graph-canvas')) return;
    touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (!touchStart.current || !onNavigateProject) return;
    const endTouch = event.changedTouches[0];
    if (!endTouch) return;
    const dx = endTouch.clientX - touchStart.current.x;
    const dy = endTouch.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4 && performance.now() >= swipeLockUntil.current) {
      const dir: SwipeDir = dx < 0 ? 'next' : 'prev';
      triggerDelayedNavigate(dir === 'next' ? nextIndex : prevIndex, dir);
    }
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    const bar = progressRef.current;
    if (!el || !bar) return;
    const max = el.scrollHeight - el.clientHeight;
    if (live && !reachedEnd && swipePending === 'none' && max > 4 && max - el.scrollTop <= 2) {
      setReachedEnd(true);
    }
    const ratio = max > 4 ? Math.max(0, Math.min(1, el.scrollTop / max)) : 0;
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };

  const repoDisplay = project.repository.replace('https://github.com/', 'github.com / ');
  const stagger = (n: number) => ({ '--stagger': n } as CSSProperties);
  const hasArchitecture = project.id === 'onion';

  const video = project.videoUrl ? (
              <div className="showcase-video-stage">
                <video
                  className="project-demo-video"
                  width={1920} height={1080}
                  src={projectVideoSource(project.videoUrl)}
                  poster={project.image ? asset(project.image) : undefined}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={`${project.name} demo video`}
                />
              </div>
            ) : (
              <div className="project-video-empty">
                <Film size={40} strokeWidth={1.25} aria-hidden="true" />
                <p>No video has been added for {project.name} yet.</p>
                <button type="button" className="showcase-cta-primary" onClick={visitSandbox}>
                  Try the sandbox <ArrowRight size={16} />
                </button>
              </div>
            );

  return (
    <div
      className="project-window"
      onKeyDown={event => {
        if (event.defaultPrevented || event.repeat || event.nativeEvent.isComposing ||
            event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        const target = event.target as HTMLElement;
        if (target.isContentEditable || target.closest('input, textarea, select, video, audio, [role="slider"], [role="listbox"], [role="radiogroup"], [role="tablist"], [role="grid"]')) return;
        if (!event.currentTarget.closest('[data-phase="open"]')) return;
        event.preventDefault();
        const next = event.key === 'ArrowRight';
        if (target.closest('.project-tab-content')) scrollRef.current?.focus({preventScroll:true});
        triggerDelayedNavigate(next ? nextIndex : prevIndex, next ? 'next' : 'prev');
      }}
      data-windowed={windowed ? 'true' : undefined}
    >
      <div className="project-window-bar">
        <div
          className="project-window-dots"
          aria-label="Window controls"
        >
              <button type="button" className="mac-dot mac-dot-close" aria-label="Close window" onClick={onExpand}>
                <span aria-hidden="true"><X size={11} strokeWidth={3} /></span>
              </button>
              <button type="button" className="mac-dot mac-dot-min" aria-label="Minimize window" onClick={onExpand}>
                <span aria-hidden="true"><Minus size={11} strokeWidth={3} /></span>
              </button>
              <button
                type="button"
                className="mac-dot mac-dot-zoom"
                aria-label={windowed ? 'Return to full screen' : 'Switch to framed window'}
                aria-pressed={windowed}
                onClick={() => setWindowed(v => !v)}
              >
                <span aria-hidden="true"><Maximize2 size={9} strokeWidth={3.2} /></span>
              </button>
        </div>
      </div>

      <div className="project-address">
        {onNavigateProject && (
          <div className="mac-nav-controls">
            <button
              type="button"
              className="mac-nav-btn"
              aria-keyshortcuts="ArrowLeft"
              aria-label={`Previous project: ${prevProject.name}`}
              title={`Previous: ${prevProject.name} (or two-finger swipe)`}
              onClick={() => triggerDelayedNavigate(prevIndex, 'prev')}
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              className="mac-nav-btn"
              aria-keyshortcuts="ArrowRight"
              aria-label={`Next project: ${nextProject.name}`}
              title={`Next: ${nextProject.name} (or two-finger swipe)`}
              onClick={() => triggerDelayedNavigate(nextIndex, 'next')}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        )}

        <div className="mac-url-pill" title={project.repository}>
          <Lock size={11} className="mac-url-lock" aria-hidden="true" />
          <span>{repoDisplay}</span>

        <a
          className="mac-source-link"
          href={project.repository}
          target="_blank"
          rel="noreferrer"
          aria-label={`View ${project.name} repository`}
        >
          <ArrowUpRight size={16} />
        </a>
        </div>

        <span className="showcase-scroll-track" aria-hidden="true">
            <span ref={progressRef} className="showcase-scroll-fill" />
        </span>
      </div>

      <div
        ref={scrollRef}
        className="project-window-content"
        role="region"
        aria-label="Project details"
        id={`${id}-panel`}
        tabIndex={0}
        onScroll={handleScroll}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="project-tab-content"
          data-swipe-dir={swipeDir}
          data-swipe-pending={swipePending !== 'none' ? swipePending : undefined}
          key={`${project.id}-${swipeSeq}`}
        >
              <div className="showcase-case-study">
                {/* Keep the opening screen focused on the project. */}
                <header className="showcase-centered-hero">
                  <p className="showcase-kicker-line showcase-fly" style={stagger(0)}>
                    <span>{project.category}</span>
                    <span aria-hidden="true">/</span>
                    <span className="project-detail-date">{project.date}</span>
                  </p>
                  <h2 className="desc-main-title showcase-fly" style={stagger(1)}>
                    {project.name}
                  </h2>
                  <p className="showcase-pitch showcase-fly" style={stagger(2)}>
                    {plainSummary(project.summary)}
                  </p>

                  <div className="showcase-hero-actions showcase-fly" style={stagger(4)}>
                    <button type="button" className="showcase-cta-primary" onClick={visitSandbox}>
                      Try the sandbox <ArrowRight size={15} />
                    </button>
                    <a
                      className="showcase-cta-secondary"
                      href={project.repository}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View on GitHub <ArrowUpRight size={15} />
                    </a>
                  </div>
                </header>
                {!preview && <>
                <section className="case-video" aria-label="Demo video">
                  {video}
                </section>
                {/* 3. Expandable 3-column "How it works" with workflow graphics */}
                <section className="showcase-thirds-section" aria-label="How it works">
                  <div className="showcase-thirds-head showcase-fly" style={stagger(5)}>
                    <h3>How it works</h3>
                  </div>
                  <ol
                    className="showcase-thirds-accordion"
                    data-step={activeStep ?? undefined}
                    data-has-active={activeStep !== null ? 'true' : 'false'}
                  >
                    {project.workflow.map((step, idx) => {
                      const isSelected = activeStep === idx;
                      const isCollapsed = activeStep !== null && !isSelected;
                      return (
                        <li
                          key={step}
                          className="showcase-third-cell showcase-fly"
                          style={stagger(6 + idx)}
                          data-state={isSelected ? 'expanded' : isCollapsed ? 'collapsed' : 'idle'}
                        >
                          <button
                            type="button"
                            className="showcase-third-trigger"
                            aria-expanded={isSelected}
                            onClick={() => setActiveStep(curr => (curr === idx ? null : idx))}
                          >
                            <span className="showcase-step-main">
                              <span className="showcase-step-num">{String(idx + 1).padStart(2, '0')}</span>
                              <span className="showcase-step-text">{step}</span>
                            </span>
                            <span className="showcase-step-demo" aria-hidden={!isSelected}>
                              {workflows[project.id]?.map(([Icon,label],stage) => (
                                <span key={label} className="workflow-node" data-current={stage === idx}>
                                  <Icon aria-hidden="true" strokeWidth={1.5} />
                                  {label}
                                </span>
                              ))}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </section>

                {/* 4. Interactive borderless Architecture Graph (for projects with an architecture diagram) */}
                {hasArchitecture && (
                  <div className="showcase-fly" style={stagger(10)}>
                    <ArchitectureGraph projectId={project.id} />
                  </div>
                )}

                {/* 5. Dedicated constant-speed infinite Tech Stack wheel */}
                <div className="showcase-fly" style={stagger(hasArchitecture ? 11 : 10)}>
                  <TechStackMarquee skills={project.skills} reduced={reduced} />
                </div>
                {/* 6. Role and implementation */}
                <section className="showcase-split-band project-contribution showcase-fly" style={stagger(12)} aria-label="Role and implementation">
                  <div className="showcase-split-left">
                    <h3>What I built</h3>
                    <strong>{project.role}</strong>
                  </div>
                  <div className="showcase-split-right">
                    <p>{project.details}</p>
                  </div>
                </section>

                <section className="showcase-sandbox-frame" aria-label="Sandbox" tabIndex={-1} ref={sandboxRef}>
                  <div className="sand-tray">
                    <SandboxGate project={project} active={live && reachedEnd && swipePending === 'none'}
                      key={live && reachedEnd ? 'running' : 'idle'} reduced={reduced} />
                    <div className="timber-frame" aria-hidden="true"><i /><i /><i /><i /></div>
                  </div>
                </section>
                </>}
              </div>
        </div>
      </div>
    </div>
  );
}

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;


export function ProjectsDeck({ monitorActive = false, onExit }: { monitorActive?: boolean; onExit?: () => void }) {
  const embedded = !!onExit;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<ModalPhase>('idle');
  const [portalData, setPortalData] = useState<RiverOpenPayload | null>(null);
  const [closeSnapshot, setCloseSnapshot] = useState<RiverSnapshot | null>(null);
  const [swipeState, setSwipeState] = useState<{ dir: SwipeDir; seq: number }>({ dir: 'none', seq: 0 });

  const modal = useRef<HTMLDivElement>(null);
  const riverRef = useRef<FloatingRiverHandle | null>(null);
  const frontFaceRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const portalRaf = useRef(0);
  const progress = useRef(0);
  const reduced = useReducedMotion();
  const project = projects[index];
  const expanded = phase !== 'idle';

  function cancelPortalRaf() {
    if (portalRaf.current) {
      cancelAnimationFrame(portalRaf.current);
      portalRaf.current = 0;
    }
  }

  // Keep the river fixed through the last reverse frame.
  useLayoutEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const app = document.getElementById('root'), previousInert = app?.inert;
    if (app) app.inert = true;
    modal.current?.querySelector<HTMLButtonElement>('.mac-dot-close')?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (app) app.inert = previousInert ?? false;
    };
  }, [expanded]);

  // Restore focus cleanly to the #projects section on close without highlighting or pinning the dropped log.
  useEffect(() => {
    if (phase !== 'idle') return;
    if (!trigger.current) return;
    trigger.current = null;
    riverRef.current?.clearSelection();
    const section = document.getElementById('projects');
    if (section) {
      if (!section.hasAttribute('tabindex')) section.setAttribute('tabindex', '-1');
      section.focus({ preventScroll: true });
    }
  }, [phase]);

  // Measure once, then run the same title flight in either direction.
  useLayoutEffect(() => {
    if (phase === 'open' && modal.current) modal.current.style.clipPath = '';
    if (phase !== 'opening' && phase !== 'closing') return;
    cancelPortalRaf();
    const closing = phase === 'closing';
    const source = portalData;
    const card = frontFaceRef.current, detail = modal.current;
    if (reduced || !source || !card || !detail) {
      progress.current = closing ? 0 : 1;
      if (closing) riverRef.current?.landCard(index);
      setPhase(closing ? 'idle' : 'open');
      return;
    }
    const returning = closing && progress.current >= 1;
    const snapshot = returning ? closeSnapshot : null;
    const pose = returning ? null : source.pose;
    const vw = innerWidth, vh = innerHeight;
    const width = snapshot?.width ?? source.rect.width;
    const height = snapshot?.height ?? source.rect.height;
    const angle = snapshot?.restAngle ?? source.angle;
    const radians = angle * Math.PI / 180;
    const [sx = 0, sy = 0] = pose?.shift ?? [];
    const startX = snapshot?.landing.x ?? source.rect.x + width / 2 + sx * Math.cos(radians) - sy * Math.sin(radians);
    const startY = snapshot?.landing.y ?? source.rect.y + height / 2 + sx * Math.sin(radians) + sy * Math.cos(radians);
    const heading = card.querySelector<HTMLElement>('.project-card-heading')!;
    const panel = card.querySelector<HTMLElement>('.river-card-preview')!;
    const copy = card.querySelectorAll<HTMLElement>('.river-card-meta,.river-card-description,.river-card-skills');
    const panelStart = pose ? new DOMMatrix(pose.panel).m41 : panel.offsetWidth;
    const panelEnd = panel.offsetWidth + 1;
    const dx = (width - heading.offsetWidth) / 2 - heading.offsetLeft;
    const dy = (height - heading.offsetHeight) / 2 - heading.offsetTop;
    const letters = Array.from(heading.children, (node, i) => {
      const el = node as HTMLElement;
      const style = pose?.letters[i];
      const m = new DOMMatrix(style?.transform === 'none' ? undefined : style?.transform);
      return { el, x:m.m41, y:parseFloat(style?.translate.split(' ')[1] ?? '') || 0,
        angle:Math.atan2(m.b,m.a), center:el.offsetLeft + el.offsetWidth / 2 - heading.offsetWidth / 2 };
    });
    // Aim at the nearest actual glyph, including titles with a central space.
    const anchor = letters.filter(l => l.el.textContent?.trim())
      .reduce((a,b) => Math.abs(a.center) < Math.abs(b.center) ? a : b);
    const canvas = card.parentElement!.querySelector('canvas')!;
    const ctx = canvas.getContext('2d')!;
    const {fontWeight, fontFamily, fontSize, color} = getComputedStyle(heading);
    const size = parseFloat(fontSize);
    const font = (px: number) => fontWeight + ' ' + px + 'px ' + fontFamily;
    const surface = getComputedStyle(card.querySelector('.river-card-content')!).backgroundColor;
    // Find a solid interior point of the actual glyph, avoiding counters and spaces.
    // Use a tiny separate probe so pixel readback cannot force the flight
    // canvas onto a software rendering path.
    const probe = document.createElement('canvas');
    probe.width = probe.height = 144;
    const sample = probe.getContext('2d', {willReadFrequently:true})!;
    sample.font = font(120);
    const glyph = anchor.el.textContent!;
    const metrics = sample.measureText(glyph);
    const baseline = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
    sample.fillText(glyph,72 - metrics.width / 2,72 + baseline);
    const glyphs = letters.map(letter => {
      const text = letter.el.textContent!;
      return {letter, text, left:letter.center*120/size-sample.measureText(text).width/2};
    });
    const pixels = sample.getImageData(0,0,144,144).data;
    let best = -Infinity, ax = 0, ay = 0;
    for (let y = 1; y < 143; y++) for (let x = 1; x < 143; x++) {
      const i = y * 144 + x;
      if (pixels[i * 4 + 3] < 250) continue;
      let r = 1;
      while (r < 16 && [1,-1,144,-144,143,-143,145,-145].every(d => pixels[(i+d*r)*4+3] > 240)) r++;
      const score = r - Math.hypot(x-72,y-72) * .035;
      if (score > best) { best = score; ax = x-71.5; ay = y-71.5; }
    }
    const targetX = anchor.center + ax * size / 120, targetY = ay * size / 120;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2800000 / (vw*vh)));
    canvas.width = Math.ceil(vw*ratio);
    canvas.height = Math.ceil(vh*ratio);
    const start = progress.current;
    let centered = false;
    const started = performance.now();
    const frame = (now: number) => {
      const elapsed = (now - started) / (closing ? 1320 : 1200 / 1.15);
      const time = clamp(start + (closing ? -elapsed : elapsed), 0, 1);
      const t = progress.current = closing && time < .5 && start >= .5
        ? time * (.75 + time * .5) : time;
      const travel = smoothstep(closing && returning ? .22 : .38,.72,t);
      const zoom = smoothstep(.41,1,t);
      const scale = (pose?.scale ?? 1) * Math.pow(Math.max(vw,vh) * 28 / size, zoom);
      const x = lerp(startX, vw / 2, travel) - targetX * scale * travel;
      const y = lerp(startY, vh / 2, travel) - targetY * scale * travel;
      // Rasterize directly at screen resolution. Only the letter strokes
      // punch through the opaque card to the live page underneath.
      // Finish the text layout even if a busy frame skips the handoff.
      const flying = t > .41;
      if (flying && !centered) {
        for (const {el} of letters) {
          el.style.translate = 'none';
          el.style.transform = `translate(${dx}px,${dy}px)`;
        }
        centered = true;
      }
      card.style.visibility = flying ? 'hidden' : 'visible';
      canvas.hidden = !flying;
      const covers = x-width*scale/2 <= 0 && x+width*scale/2 >= vw &&
        y-height*scale/2 <= 0 && y+height*scale/2 >= vh;
      detail.style.clipPath = covers ? 'inset(0)' : 'inset(50%)';
      if (flying) {
        ctx.setTransform(ratio,0,0,ratio,0,0);
        if (!covers) ctx.clearRect(0,0,vw,vh);
        ctx.fillStyle = surface;
        if (covers) ctx.fillRect(0,0,vw,vh);
        else {
          ctx.beginPath();
          ctx.roundRect(x-width*scale/2,y-height*scale/2,width*scale,height*scale,14*scale);
          ctx.fill();
        }
        // Preserve the probe's font metrics even beyond browser font-size limits.
        const unit = size * scale / 120;
        ctx.setTransform(ratio*unit,0,0,ratio*unit,ratio*x,ratio*y);
        ctx.font = font(120);
        ctx.fillStyle = color;

        for (const {letter:l,text,left} of glyphs) {
          const cx = x + l.center*scale;
          if (cx < -size*scale || cx > vw + size*scale) continue;
          ctx.globalCompositeOperation = covers && l === anchor ? 'destination-out' : 'source-over';
          ctx.fillText(text,left,baseline);
        }
        ctx.globalCompositeOperation = 'source-over';
      } else {
        const rotation = angle * (1 - smoothstep(0,.39,t));
        card.style.transform = `translate3d(${x}px,${y}px,0) rotate(${rotation}deg) scale(${scale}) translate(-50%,-50%)`;
        if (pose && source.tilt) card.style.setProperty('--tilt', source.tilt * (1 - smoothstep(0,.29,t)) + 'deg');
        panel.style.transform = `translateX(${lerp(panelStart,panelEnd,smoothstep(0,.29,t))}px)`;
        const opacity = String(Number(pose?.opacity ?? 1) * (1 - smoothstep(0,.16,t)));
        copy.forEach(el => { el.style.opacity = opacity; });
        letters.forEach((letter,i) => {
          const f = smoothstep(.04 + .085 * (1 - i / letters.length), .38, t);
          letter.el.style.translate = 'none';
          letter.el.style.transform = `translate(${lerp(letter.x,dx,f)}px,${lerp(letter.y,dy,f)}px) rotate(${letter.angle*(1-f)}rad)`;
        });
      }
      if (closing ? t > 0 : t < 1) portalRaf.current = requestAnimationFrame(frame);
      else {
        portalRaf.current = 0;
        if (closing) {
          // Keep the last frame sealed until React removes the dialog.
          detail.style.visibility = 'hidden';
          riverRef.current?.landCard(index);
          setPhase('idle'); setPortalData(null); setCloseSnapshot(null);
        } else setPhase('open');
      }
    };
    frame(started);
    return cancelPortalRaf;
  }, [phase, reduced]);

  useEffect(() => {
    if (!expanded) return;
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
      if (event.key === 'Tab' && !modal.current?.contains(document.activeElement)) {
        event.preventDefault();
        modal.current?.querySelector<HTMLButtonElement>('.mac-dot-close')?.focus();
      }
    };
    document.addEventListener('keydown', keydown, true);
    return () => document.removeEventListener('keydown', keydown, true);
  }, [expanded, reduced, phase, index]);

  function openProject(payload: RiverOpenPayload) {
    progress.current = reduced ? 1 : 0;
    cancelPortalRaf();
    trigger.current = payload.trigger;
    setPortalData(payload);
    setCloseSnapshot(null);
    setIndex(payload.index);
    setSwipeState({ dir: 'none', seq: 0 });
    setPhase(reduced ? 'open' : 'opening');
  }

  function close() {
    if (phase === 'idle' || phase === 'closing') return;
    const snap = riverRef.current?.getCardSnapshot(index) ?? null;
    if (reduced || (!snap && !portalData)) {
      cancelPortalRaf();
      riverRef.current?.landCard(index);
      setPhase('idle');
      setPortalData(null);
      setCloseSnapshot(null);
      return;
    }
    setCloseSnapshot(progress.current >= 1 ? snap : null);
    setPhase('closing');
  }

  const windowView = () => (
    <ProjectWindow
      project={project}
      projectIndex={index}
      swipeDir={swipeState.dir}
      swipeSeq={swipeState.seq}
      live={phase === 'open' || monitorActive}
      embedded={embedded}
      reduced={reduced}
      onExpand={embedded ? onExit : close}
      onNavigateProject={(next, dir) => {
        setIndex(next);
        setSwipeState(s => ({ dir, seq: s.seq + 1 }));
      }}
    />
  );

  if (embedded) {
    return (
      <div className="project-showcase project-modal room-project-deck"
        data-phase={monitorActive ? 'open' : 'idle'} style={projectTone(index)}>
        {windowView()}
      </div>
    );
  }

  const isPortalActive = phase === 'opening' || phase === 'closing';
  const activePortalW = phase === 'closing' ? (closeSnapshot?.width ?? portalData?.rect.width ?? 360) : (portalData?.rect.width ?? 360);
  const activePortalH = phase === 'closing' ? (closeSnapshot?.height ?? portalData?.rect.height ?? 180) : (portalData?.rect.height ?? 180);

  return (
    <div className="project-showcase project-showcase-standalone">
      <FloatingProjectCards
        reduced={reduced}
        suspended={phase === 'open'}
        transitioningIndex={expanded ? index : null}
        riverRef={riverRef}
        onOpen={openProject}
      />
      {expanded &&
        createPortal(
          <div className="project-showcase project-modal-backdrop" data-phase={phase} style={projectTone(index)}>
            {isPortalActive && portalData && !reduced && (() => {
              return <div className="driftwood-transition-stage" aria-hidden="true">
                <canvas hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
                <div ref={frontFaceRef} className="portal-front-surface" style={{ width: activePortalW, height: activePortalH }}>
                      <div className="portal-card-face-clone river-card" data-project={project.id}
                        style={{ '--axis': portalData.axis, '--face-shadow': closeSnapshot ? 'none' : portalData.pose.shadow } as CSSProperties}>
                        <RiverCardContent project={project} pose={phase === 'opening' || !closeSnapshot ? portalData.pose : undefined} />
                      </div>
                </div>
              </div>;
            })()}
            <div
              ref={modal}
              className="project-modal"
              role="dialog"
              aria-modal="true"
              aria-label={`${project.name} expanded view`}
              onKeyDown={event => {
                if (event.key !== 'Tab') return;
                const elements = Array.from(
                  event.currentTarget.querySelectorAll<HTMLElement>(
                    'button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]',
                  ),
                ).filter(el => el.tabIndex >= 0 && el.getClientRects().length &&
                  !el.matches(':disabled') && !el.closest('[inert]'));
                const first = elements[0], last = elements[elements.length - 1];
                if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
                if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
              }}
            >
              {windowView()}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

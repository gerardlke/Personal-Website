import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Film, Play } from 'lucide-react';
import type { Project } from './content';
import { asset } from './assets';

// Vite resolves these URLs at build time. Only the video elements fetch the media.
const clips = import.meta.glob<string>('./assets/project-videos/{full,preview}/*.mp4', {
  eager: true, query: '?url', import: 'default',
});

const posters = import.meta.glob<string>('./assets/project-videos/posters/*.jpg', {
  eager: true, query: '?url', import: 'default',
});

function posterSource(project: Project) {
  return posters[`./assets/project-videos/posters/${project.id}.jpg`];
}

function fullSource(project: Project) {
  const path = project.videoUrl;
  if (path) return /^(https?:|blob:)/.test(path) ? path : asset(path);
  return clips[`./assets/project-videos/full/${project.id}.mp4`];
}

// A project can wrap across the river and reappear under a different DOM copy.
const positions = new Map<string, number>();

export function ProjectCardMedia({ project }: { project: Project }) {
  const video = useRef<HTMLVideoElement>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const full = fullSource(project);
  const preview = clips[`./assets/project-videos/preview/${project.id}.mp4`];
  const src = previewFailed ? full : preview || full;

  useEffect(() => {
    const element = video.current;
    const card = element?.closest<HTMLElement>('.floating-project');
    if (!element || !card || !src) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const pause = () => {
      if (!element.paused) positions.set(src, element.currentTime);
      element.pause();
    };
    const sync = () => {
      if (!visible || document.hidden || motion.matches || card.dataset.focused !== 'true') return pause();
      if (!element.paused) return;
      const time = positions.get(src);
      if (time && Math.abs(element.currentTime - time) > 0.05) element.currentTime = time;
      void element.play().catch(() => {});
    };
    const observer = new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; sync(); });
    // The sliding panel starts clipped. Start fetching as soon as its card is active.
    observer.observe(card);
    const focus = new MutationObserver(sync);
    focus.observe(card, { attributes: true, attributeFilter: ['data-focused'] });
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      pause();
      observer.disconnect();
      focus.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [src, unavailable]);

  return <span className="project-card-art">
    {src && !unavailable ? <video key={src} ref={video} src={src} poster={posterSource(project)} muted loop playsInline preload="none"
      aria-label={`${project.name} demo preview`} onError={() => src === full ? setUnavailable(true) : setPreviewFailed(true)} /> :
      <span className="river-video-empty"><Film aria-hidden="true" size={22} strokeWidth={1.25}/>
        <span>{unavailable ? 'Preview unavailable' : 'Demo video'}</span>
        <small>{unavailable ? 'Open project to explore' : 'Recording not supplied'}</small>
      </span>}
  </span>;
}

export function ProjectDemo({ project, visitSandbox }: { project: Project; visitSandbox: () => void }) {
  const src = fullSource(project);
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const userPaused = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const timeline = useRef<HTMLInputElement>(null);

  const fill = useRef<HTMLSpanElement>(null);

  // A hard stop on the native range track snaps to pixels. Translate a separate
  // layer for fractional movement and keep accessible values at media-event cadence.
  function paintProgress() {
    if (!video.current || !fill.current || !duration) return;
    const fraction = Math.min(1, video.current.currentTime / duration);
    fill.current.style.transform = `translateX(${(fraction - 1) * 100}%)`;
  }

  function updateTimeline() {
    const element = video.current;
    const slider = timeline.current;
    if (!element || !slider || !duration) return;
    const time = element.currentTime;
    slider.valueAsNumber = time;
    paintProgress();
    const label = `${time.toFixed(1)} of ${duration.toFixed(1)} seconds`;
    if (slider.getAttribute('aria-valuetext') !== label) slider.setAttribute('aria-valuetext', label);
  }

  useEffect(() => {
    let frame = 0;
    function tick() {
      paintProgress();
      if (playing && duration && !failed) frame = requestAnimationFrame(tick);
    }
    tick();
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, failed]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const sync = () => {
      if (!visible || document.hidden || motion.matches) element.pause();
      else if (!userPaused.current && element.paused) void play(element);
    };
    const observer = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    observer.observe(element);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      element.pause();
    };
  }, [failed]);

  async function play(element: HTMLVideoElement) {
    try {
      await element.play();
    } catch (error) {
      // Browsers may require muted autoplay until a user gesture.
      if (!(error instanceof DOMException) || error.name !== 'NotAllowedError' || userPaused.current) return;
      element.muted = true;
      await element.play().catch(() => {}); // Leave manual play available.
    }
  }

  if (!src || failed) return <div className="project-video-empty">
    <Film size={40} strokeWidth={1.25} aria-hidden="true" />
    <p>{failed ? 'This recording could not be played.' : `No video has been added for ${project.name} yet.`}</p>
    <button type="button" className="showcase-cta-primary" onClick={visitSandbox}>
      Try the sandbox <ArrowRight size={16} />
    </button>
  </div>;

  function toggle() {
    const element = video.current;
    if (!element) return;
    userPaused.current = !element.paused;
    if (userPaused.current) element.pause();
    else {
      element.muted = false;
      void play(element);
    }
  }

  return <div className="showcase-video-stage">
    <video className="project-demo-video" ref={video} width={1920} height={1080}
      src={src} poster={posterSource(project)} loop playsInline preload="metadata" aria-label={`${project.name} demo video`}
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onDurationChange={({ currentTarget }) => setDuration(Number.isFinite(currentTarget.duration) ? currentTarget.duration : 0)}
      onTimeUpdate={updateTimeline} onSeeked={updateTimeline}
      onError={() => setFailed(true)} />
    <button type="button" className="demo-toggle" aria-label={playing ? 'Pause demo' : 'Play demo'} onClick={toggle}>
      {!playing && <span className="demo-play" aria-hidden="true"><Play fill="currentColor" strokeWidth={1.5} /></span>}
    </button>
    <div className="demo-controls">
      <span className="demo-rail" aria-hidden="true"><span className="demo-fill" ref={fill} /></span>
      <input ref={timeline} type="range" className="demo-timeline" aria-label="Seek demo"
        min={0} max={duration} step="any" defaultValue={0} disabled={!duration}
        onInput={event => {
          if (video.current) video.current.currentTime = event.currentTarget.valueAsNumber;
          updateTimeline();
        }}
        onKeyDown={event => {
          const element = video.current;
          if (!element) return;
          let next = element.currentTime;
          switch (event.key) {
            case 'Home': next = 0; break;
            case 'End': next = duration; break;
            case 'ArrowLeft': case 'ArrowDown': next -= 0.1; break;
            case 'ArrowRight': case 'ArrowUp': next += 0.1; break;
            default: return;
          }
          event.preventDefault();
          element.currentTime = Math.min(duration, Math.max(0, next));
          updateTimeline();
        }} />
    </div>
  </div>;
}

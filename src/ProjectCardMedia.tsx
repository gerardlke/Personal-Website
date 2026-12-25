import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Film } from 'lucide-react';
import type { Project } from './content';
import { asset } from './assets';

export const projectVideoSource = (path: string) => /^(https?:|blob:)/.test(path) ? path : asset(path);

/** Only real supplied recordings are previews; project images stay in the detail view. */
export function ProjectCardMedia({ project, style }: { project: Project; style?: CSSProperties }) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = video.current, button = element?.closest('button');
    if (!element || !button) return;
    const play = () => {
      if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) void element.play().catch(() => {});
    };
    const pause = () => element.pause();
    const visibility = () => { if (document.hidden) pause(); };
    const observer = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) pause(); });
    observer.observe(element);
    button.addEventListener('pointerenter', play);
    button.addEventListener('pointerleave', pause);
    button.addEventListener('focus', play);
    button.addEventListener('blur', pause);
    button.addEventListener('click', pause);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      pause(); observer.disconnect();
      button.removeEventListener('pointerenter', play); button.removeEventListener('pointerleave', pause);
      button.removeEventListener('focus', play); button.removeEventListener('blur', pause);
      button.removeEventListener('click', pause); document.removeEventListener('visibilitychange', visibility);
    };
  }, [project.videoUrl, failed]);
  return <span className="project-card-art" style={style}>
    {project.videoUrl && !failed ? <><video ref={video} src={projectVideoSource(project.videoUrl)} muted loop playsInline preload="none" aria-label={`${project.name} demo preview`} onError={() => setFailed(true)}/><span className="project-card-video-label">Demo video</span></> : <span className="river-video-empty"><Film aria-hidden="true" size={22} strokeWidth={1.25}/><span>{failed ? 'Preview unavailable' : 'Demo video'}</span><small>{failed ? 'Open project to explore' : 'Recording not supplied'}</small></span>}
  </span>;
}

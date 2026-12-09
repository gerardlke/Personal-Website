import { useEffect, useRef, useState } from 'react';
import type { Project } from './content';
import { asset } from './assets';

export const projectVideoSource = (path: string) => /^(https?:|blob:)/.test(path) ? path : asset(path);

/** Set videoUrl in content.ts; the repository image remains its poster and fallback. */
export function ProjectCardMedia({ project }: { project: Project }) {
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
  return <span className="project-card-art">
    {project.videoUrl && !failed ? <><video ref={video} src={projectVideoSource(project.videoUrl)} poster={project.image ? asset(project.image) : undefined} muted loop playsInline preload="none" aria-label={`${project.name} demo preview`} onError={() => setFailed(true)}/><span className="project-card-video-label">Demo video</span></> : project.image ? <img src={asset(project.image)} alt={project.imageAlt} draggable={false}/> : <span className="project-clinic-art"><span>Registration</span><span>Triage</span><span>Consult</span><span>Pharmacy</span><small>Clinic workflow</small></span>}
  </span>;
}

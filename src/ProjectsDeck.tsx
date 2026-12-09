import { useEffect, useLayoutEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, BookOpen, Code2, Film, Maximize2, Minimize2 } from 'lucide-react';
import { projects, type Project } from './content';
import { ProjectSandbox } from './ProjectSandboxes';
import { projectVideoSource } from './ProjectCardMedia';
import { asset } from './assets';
import { FloatingProjectCards, projectTone } from './FloatingProjectCards';
import './project-showcase.css';

type Tab = 'description' | 'demo' | 'sandbox';
const tabs = [{ id: 'description' as Tab, label: 'Overview', icon: BookOpen }, { id: 'demo' as Tab, label: 'Video', icon: Film }, { id: 'sandbox' as Tab, label: 'Sandbox', icon: Code2 }];
const settle = 'cubic-bezier(.42,0,.24,1)';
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

function ProjectWindow({ project, tab, onTab, onExpand, expanded = false }: {
  project: Project; tab: Tab; onTab: (tab: Tab) => void; onExpand?: () => void; expanded?: boolean;
}) {
  const id = useId();
  return <div className="project-window">
    <div className="project-window-bar">
      <span className="project-window-dots" aria-hidden="true"><i/><i/><i/></span>
      <div className="project-tabs" role="tablist" aria-label="Project tabs" onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const index = tabs.findIndex(item => item.id === tab);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (index + (event.key === 'ArrowRight' ? 1 : 2)) % 3;
        onTab(tabs[next].id);
        event.currentTarget.querySelectorAll<HTMLButtonElement>('button')[next].focus();
      }}>
        {tabs.map(item => <button key={item.id} type="button" id={`${id}-${item.id}`} role="tab" aria-label={item.id === 'description' ? 'Project Description' : item.label} aria-selected={tab === item.id} aria-controls={`${id}-panel`} tabIndex={tab === item.id ? 0 : -1} onClick={() => onTab(item.id)}><item.icon size={15}/><span>{item.label}</span></button>)}
      </div>
      {onExpand && <button className="project-expand" type="button" aria-label={expanded ? 'Close full screen view' : 'Expand project view into full screen'} onClick={onExpand}>{expanded ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}</button>}
    </div>
    <div className="project-address"><span>{project.repository.replace('https://github.com/', 'github.com / ')}</span><a href={project.repository} target="_blank" rel="noreferrer" aria-label={`View ${project.name} repository`}>Source <ArrowUpRight size={13}/></a></div>
    <div className="project-window-content" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} tabIndex={0}>
      <div className="project-tab-content" key={`${project.id}-${tab}`}>
        {tab === 'description' ? <>
          {project.image ? <figure className="project-evidence"><img src={asset(project.image)} alt={project.imageAlt} loading="eager" decoding="async"/><figcaption>{project.id === 'onion' ? 'Architecture from the project repository' : 'Interface captured in the team repository'}</figcaption></figure> : <div className="clinic-route-preview"><h2>One shared clinic queue.</h2><p>Host laptop → local router → staff devices</p><ol>{['Registration', 'Triage', 'Consult', 'Pharmacy'].map((label, i) => <li key={label}><span>{i + 1}</span>{label}</li>)}</ol><small>Workflow illustration · no patient data</small></div>}
          <div className="project-overview"><h2 className="desc-main-title">{expanded ? project.name : 'How it works'}</h2>{expanded && <><p className="project-detail-date">{project.date}</p><p>{project.description}</p></>}<ol>{project.workflow.map(step => <li key={step}>{step}</li>)}</ol>{expanded && <p className="project-contribution"><strong>{project.role}</strong>{project.details}</p>}{expanded && <ul className="project-detail-tags">{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>}</div>
        </> : tab === 'demo' ? project.videoUrl ? <video className="project-demo-video" src={projectVideoSource(project.videoUrl)} poster={project.image ? asset(project.image) : undefined} controls playsInline preload="metadata" aria-label={`${project.name} demo video`}/> : <div className="project-video-empty"><Film size={30} strokeWidth={1.3}/><h2>The walkthrough is on its way.</h2><p>No video has been added for {project.name} yet. Explore the local sandbox or read the source in the meantime.</p><button type="button" className="project-action" onClick={() => onTab('sandbox')}>Try the sandbox <ArrowUpRight size={16}/></button></div> : <ProjectSandbox project={project}/>}
      </div>
    </div>
  </div>;
}

export function ProjectsDeck({ embedded = false }: { embedded?: boolean }) {
  const [index, setIndex] = useState(0);
  const [tab, setTab] = useState<Tab>('description');
  const [expanded, setExpanded] = useState(false);
  const modal = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const animation = useRef<Animation | null>(null);
  const closing = useRef(false);
  const reduced = useReducedMotion();
  const project = projects[index];

  function sourceTransform() {
    const source = trigger.current?.getBoundingClientRect();
    const target = modal.current?.getBoundingClientRect();
    if (!source || !target) return 'none';
    return `translate(${source.x + source.width / 2 - target.x - target.width / 2}px,${source.y + source.height / 2 - target.y - target.height / 2}px) scale(${source.width / target.width},${source.height / target.height})`;
  }
  useLayoutEffect(() => {
    if (!expanded || !modal.current) return;
    closing.current = false;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const app = document.getElementById('root'), previousInert = app?.inert;
    if (app) app.inert = true;
    modal.current.querySelector<HTMLButtonElement>('.project-expand')?.focus();
    if (!reduced) animation.current = modal.current.animate([
      { transform: sourceTransform(), borderRadius: '14px' },
      { transform: 'none', borderRadius: '0px' },
    ], { duration: 520, easing: settle });
    return () => {
      animation.current?.cancel();
      document.body.style.overflow = previousOverflow;
      if (app) app.inert = previousInert ?? false;
      const restore = document.getElementById(trigger.current?.dataset.restoreFocus ?? '') ?? trigger.current;
      restore?.focus({ preventScroll: true });
    };
  }, [expanded]);
  useEffect(() => { if (reduced) animation.current?.finish(); }, [reduced]);
  useEffect(() => {
    if (!expanded) return;
    // A sandbox action can remove its focused button. Escape must still work
    // when the browser sends focus to body instead of bubbling through the dialog.
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); void close(); }
      if (event.key === 'Tab' && !modal.current?.contains(document.activeElement)) {
        event.preventDefault();
        modal.current?.querySelector<HTMLButtonElement>('.project-expand')?.focus();
      }
    };
    document.addEventListener('keydown', keydown, true);
    return () => document.removeEventListener('keydown', keydown, true);
  }, [expanded, reduced]);
  async function close() {
    if (closing.current) return;
    closing.current = true;
    const currentTransform = modal.current ? getComputedStyle(modal.current).transform : 'none';
    animation.current?.cancel();
    if (!reduced && modal.current) {
      animation.current = modal.current.animate([
        { transform: currentTransform, borderRadius: '0px' },
        { transform: sourceTransform(), borderRadius: '14px' },
      ], { duration: 380, easing: settle, fill: 'forwards' });
      try { await animation.current.finished; } catch { return; }
    }
    setExpanded(false);
  }
  const windowView = (large = false) => <ProjectWindow project={project} tab={tab} onTab={setTab} expanded={large || embedded} onExpand={embedded ? undefined : () => void close()}/>;
  if (embedded) return <div className="project-showcase room-project-deck"><nav className="project-picker" aria-label="Featured projects">{projects.map((p, i) => <button key={p.id} type="button" aria-pressed={index === i} onClick={() => setIndex(i)}>{p.name}</button>)}</nav>{windowView()}</div>;
  return <div className="project-showcase project-showcase-standalone">
    <FloatingProjectCards reduced={reduced} suspended={expanded} onOpen={(next, element) => { trigger.current = element; setIndex(next); setTab('description'); setExpanded(true); }}/>
    {expanded && createPortal(<div className="project-showcase project-modal-backdrop" style={projectTone(index)}>
      <div ref={modal} className="project-modal" role="dialog" aria-modal="true" aria-label={`${project.name} expanded view`} onKeyDown={event => {
        if (event.key !== 'Tab') return;
        const elements = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]')).filter(el => el.tabIndex >= 0 && el.getClientRects().length);
        const first = elements[0], last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}>{windowView(true)}</div>
    </div>, document.body)}
  </div>;
}

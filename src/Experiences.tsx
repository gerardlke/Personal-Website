import { useEffect, useRef, useState, useId } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Download, Github, Linkedin, Mail, Image as ImageIcon, LockKeyhole, Terminal } from 'lucide-react';
import { contacts, experience, projects } from './content';
import { asset } from './assets';
import { analyticsEndpoint, previewActivity, track, type Activity } from './analytics';

export function ProjectArt({ index }: { index: number }) {
  if (index > 1) return <img src={asset(projects[index].image!)} alt={projects[index].imageAlt} style={{ width: '100%', maxHeight: 240, objectFit: 'contain' }}/>;
  return index === 0 ? <div className="concept-map" aria-label="Illustration of connected learning concepts"><span className="node center">An idea</span><span className="node n1">Context</span><span className="node n2">Connections</span><span className="node n3">Discovery</span><i className="edge e1"/><i className="edge e2"/><i className="edge e3"/></div> : <div className="veasna-mark"><span className="care-cross"/><span>Care, wherever<br/>it’s needed.</span></div>;
}

export function ProjectBrowser({ initialTab = 0 }: { initialTab?: number }) {
  const [tab, setTab] = useState(initialTab);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const project = projects[tab];
  function select(index: number, focus = false) {
    setTab(index); if (index < 2) track(`project_${index === 0 ? 'onione' : 'veasna'}`);
    if (focus) tabs.current[index]?.focus();
  }
  return <div className="laptop-experience" onKeyDown={event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? projects.length - 1 : (tab + (event.key === 'ArrowRight' ? 1 : -1) + projects.length) % projects.length;
    select(next, true);
  }}>
    <div className="laptop-camera"/><div className="project-browser">
      <div className="browser-tabs" role="tablist" aria-label="Featured projects"><span className="browser-dots" aria-hidden="true"><i/><i/><i/></span>{projects.map((item, index) => <button key={item.name} ref={element => { tabs.current[index] = element; }} id={`${id}-tab-${index}`} role="tab" aria-selected={tab === index} aria-controls={`${id}-panel-${index}`} tabIndex={tab === index ? 0 : -1} onClick={() => select(index)}><span className="tab-icon">{item.name.charAt(0)}</span>{item.name}</button>)}</div>
      <div className="browser-address"><LockKeyhole size={12}/><span>gerard.local / projects / {project.id}</span><span className="browser-local">portfolio preview</span></div>
      <div className={`browser-project ${project.className}`} id={`${id}-panel-${tab}`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} tabIndex={0}>
        <div className="browser-project-intro"><h2>{project.name}</h2><p className="meta">{project.date}</p><p>{project.description}</p><ul className="tags">{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul></div>
        <div className={`project-art ${project.className}`}><ProjectArt index={tab}/><span className="art-caption">{project.type}</span></div>
        <div className="browser-project-detail"><h3>Behind the build</h3><p>{project.details}</p><p className="demo-note">Project overview. The live product demo will be added here.</p></div>
      </div>
      <div className="browser-status"><span><span className="status-dot"/> {projects.length} projects. Explore the work.</span><span>Use <kbd>←</kbd> <kbd>→</kbd> to switch tabs</span></div>
    </div><div className="laptop-base"/>
  </div>;
}

export const milestones = [
  { title: 'Learning to lead', date: '2017 – 2022', place: 'Catholic High & Eunoia JC', text: 'From vice-captain and quartermaster to captain. Training, team bonding, and five top-four National School Games finishes across six years.', image: '', alt: '' },
  { title: 'Building with people', date: '2023 – 2024', place: 'Digital and Intelligence Service', text: 'Coordinated three development teams through sprint planning and end-user feedback. Organised welfare and bonding activities with the Heartlink Committee.', image: '', alt: '' },
  { title: 'Giving time', date: '2023 – 2024', place: 'Society of St. Vincent de Paul', text: 'Tutored children from disadvantaged backgrounds in Maths, English, and Science through the “Be The Change” programme.', image: '', alt: '' },
  { title: 'A new team', date: '2026 – Present', place: 'Temasek Hall, NUS', text: 'Softball captain and coach. Planning training for up to 50 players, adapting to different skill levels, and working with fellow coaches.', image: '', alt: '' },
];

export function LeadershipBoard() {
  const rail = useRef<HTMLDivElement>(null);
  const pendingScroll = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  function move(next: number) {
    const target = Math.max(0, Math.min(milestones.length - 1, next));
    const container = rail.current!;
    const card = container.children[target] as HTMLElement;
    const left = Math.min(card.offsetLeft - 8, container.scrollWidth - container.clientWidth);
    pendingScroll.current = left;
    container.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    setIndex(target); track('timeline_navigate');
  }
  useEffect(() => {
    const element = rail.current!;
    const wheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.ctrlKey) return;
      const card = (event.target as Element).closest<HTMLElement>('.memory-card');
      // Read an overflowing card before interpreting its wheel input as timeline navigation.
      if (card && (event.deltaY > 0 ? card.scrollTop + card.clientHeight < card.scrollHeight - 2 : card.scrollTop > 2)) return;
      const canMove = event.deltaY > 0 ? element.scrollLeft < element.scrollWidth - element.clientWidth - 2 : element.scrollLeft > 2;
      if (canMove) { event.preventDefault(); pendingScroll.current = null; element.scrollLeft += event.deltaY; }
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, []);
  return <div className="leadership-board" style={{ backgroundImage: `url("${asset('assets/corkboard.png')}")` }}>
    <div className="board-title"><div><h2>People. Teams. A few milestones.</h2><p>A thread running through the years.</p></div><span className="board-count" aria-live="polite">{index + 1} / {milestones.length}</span></div>
    <div className="board-rail" ref={rail} tabIndex={0} role="region" aria-label="Leadership timeline, use left and right arrow keys" onPointerDown={() => { pendingScroll.current = null; }} onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(index + (event.key === 'ArrowRight' ? 1 : -1)); } }} onScroll={() => {
      const element = rail.current!;
      if (pendingScroll.current !== null) {
        if (Math.abs(element.scrollLeft - pendingScroll.current) > 2) return;
        pendingScroll.current = null;
      }
      const next = Array.from(element.children).reduce((best, card, i) => Math.abs((card as HTMLElement).offsetLeft - 8 - element.scrollLeft) < Math.abs((element.children[best] as HTMLElement).offsetLeft - 8 - element.scrollLeft) ? i : best, 0);
      setIndex(next);
    }}>
      {milestones.map((milestone, i) => <article className="memory-card" key={milestone.title} tabIndex={0} aria-label={milestone.title}><span className="pin" aria-hidden="true"/><div className="memory-photo">{milestone.image ? <img src={asset(milestone.image)} alt={milestone.alt}/> : <><ImageIcon size={28}/><span>A memory goes here</span><small>Personal photo to come</small></>}</div><h3>{milestone.title}</h3><p className="memory-date">{milestone.date}</p><strong>{milestone.place}</strong><p>{milestone.text}</p><span className="memory-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span></article>)}
    </div>
    <div className="board-controls"><button className="icon-button" disabled={index === 0} aria-label="Previous milestone" onClick={() => move(index - 1)}><ArrowLeft size={20}/></button><span>Scroll, swipe, or follow the thread <kbd>←</kbd> <kbd>→</kbd></span><button className="icon-button" disabled={index === milestones.length - 1} aria-label="Next milestone" onClick={() => move(index + 1)}><ArrowRight size={20}/></button></div>
  </div>;
}

export function ContactCard({ showResume = false }: { showResume?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  return <div className="contact-card">
    <h2>Gerard Lum</h2><p className="card-role">Aspiring AI / Backend Software Developer</p><div className="card-rule"/>
    <div className="card-direct-links"><a className="card-email" href={`mailto:${contacts.email}`} onClick={() => track('contact_email')}><Mail size={18}/>{contacts.email}<ArrowUpRight size={18}/></a>{showResume && <a className="card-email card-resume" href={asset('resume.pdf')} target="_blank" rel="noopener noreferrer" onClick={() => track('resume_download')}>Resume <ArrowUpRight size={18}/><span className="sr-only"> (PDF, opens in a new tab)</span></a>}</div>
    <div className="card-socials"><a href={contacts.linkedin} target="_blank" rel="noreferrer" onClick={() => track('contact_linkedin')}><Linkedin size={17}/>LinkedIn <ArrowUpRight size={14}/></a><a href={contacts.github} target="_blank" rel="noreferrer" onClick={() => track('contact_github')}><Github size={17}/>GitHub <ArrowUpRight size={14}/></a><button onClick={async () => { try { await navigator.clipboard.writeText(contacts.email); setCopied(true); setCopyError(false); } catch { setCopyError(true); } }}>{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? 'Copied' : 'Copy email'}</button></div>
    <p className="card-signoff" role="status">{copyError ? 'Copy unavailable — select the email above, or tap to send a message.' : copied ? 'Email copied. Say hello whenever you’re ready.' : 'Good conversations are a pretty good place to start.'}</p>
  </div>;
}

export function AboutContent() {
  return <><div className="about-intro"><p>I’m a Computer Science student at the National University of Singapore, working toward a career in AI and backend software development.</p><p>I’m drawn to the parts that make a system useful: how data moves, how models understand it, and how people actually use what we build.</p></div><div className="skill-columns"><div><h3>Languages & backend</h3><p>Python · Java · SQL<br/>FastAPI · PostgreSQL · Milvus</p></div><div><h3>AI & infrastructure</h3><p>PyTorch · OpenCV · RAG · Embeddings<br/>AWS · Docker · Git</p></div></div><div className="experience-list">{experience.map(item => <article key={item.place}><div><h3>{item.place}</h3><p className="meta">{item.date}</p></div><div><h4>{item.title}</h4><p>{item.text}</p></div></article>)}</div></>;
}

export function SoftballContent() {
  return <div className="softball-story"><div><h3>From learning the game<br/>to leading the team.</h3><p>Softball has followed me from Catholic High School and Eunoia Junior College to Temasek Hall at NUS.</p></div><div><article><h4>School years</h4><p className="meta">2017 – 2022</p><p>Vice-captain, quartermaster, and later captain. Training, team bonding, and five top-four National School Games finishes across six years.</p></article><article><h4>Back on the field</h4><p className="meta">July 2026 – Present</p><p>As Temasek Hall’s captain and coach, I plan training for up to 50 players, adapting sessions for different experience levels.</p></article></div></div>;
}

export function AnalyticsView() {
  const [data, setData] = useState<Activity | null>(analyticsEndpoint ? null : previewActivity);
  const [token, setToken] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  return <div className="analytics-view"><Terminal size={25}/><h2>Behind the desk.</h2><p>{analyticsEndpoint ? 'Private site activity. Enter your owner key to load the cloud dashboard.' : 'Local preview only. These counts belong to this browser, not your website’s audience.'}</p>
    {analyticsEndpoint && <form onSubmit={async event => { event.preventDefault(); setBusy(true); setStatus(''); try { const response = await fetch(`${analyticsEndpoint}/stats`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'omit' }); if (!response.ok) throw new Error(response.status === 401 ? 'That key was not accepted.' : 'Analytics is unavailable. Try again later.'); setData(await response.json()); setToken(''); } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not connect.'); } finally { setBusy(false); } }}><label htmlFor="owner-key">Owner access key</label><input id="owner-key" type="password" value={token} onChange={event => setToken(event.target.value)} required autoComplete="off"/><button className="button primary" disabled={busy}>{busy ? 'Connecting…' : 'Unlock analytics'}</button><p role="status">{status}</p></form>}
    {data && <><div className="analytics-total"><span>Page visits</span><strong>{data.visits}</strong></div><h3>Interactions</h3>{Object.keys(data.events).length ? <ul className="analytics-events">{Object.entries(data.events).sort((a,b) => b[1]-a[1]).map(([name, count]) => <li key={name}><code>{name}</code><span>{count}</span></li>)}</ul> : <p>No interactions recorded yet. Explore the desk and return.</p>}<p className="meta">Page visits are page loads, not unique people. Do Not Track is respected. No personal identifiers are collected.</p></>}
  </div>;
}

export function ResumeSummary({ onOpen }: { onOpen: (element: HTMLElement) => void }) {
  return <div className="resume-summary"><div><h3>The story on paper.</h3><p>Education, experience, projects, and a few things I’ve learned along the way.</p></div><div className="resume-links"><button className="button primary" onClick={event => onOpen(event.currentTarget)}>Unfold my résumé <ArrowUpRight size={17}/></button><a className="text-button" href={asset('resume.pdf')} download="Gerard-Lum-Resume.pdf" onClick={() => track('resume_download')}><Download size={16}/> Download PDF</a></div></div>;
}

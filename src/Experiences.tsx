import { Fragment, useEffect, useRef, useState, useId } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Github, Linkedin, Mail, Image as ImageIcon, LockKeyhole, Terminal } from 'lucide-react';
import { profile, skillGroups, contacts, experience, plainSummary, projects, type WorkPhoto } from './content';
import { asset } from './assets';
import { leadershipPhotos } from './leadershipPhotos';
import { PhotoLettering } from './PhotoLettering';
import { cardTiltTarget } from './cardTilt';
import { ContactBusinessCard } from './ContactBusinessCard';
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
    setTab(index); track(`project_${projects[index].id}`);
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
      <div className={`browser-project ${project.id}`} id={`${id}-panel-${tab}`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} tabIndex={0}>
        <div className="browser-project-intro"><h2>{project.name}</h2><p className="meta">{project.date}</p><p>{project.description}</p><ul className="tags">{project.skills.map(skill => <li key={skill}>{skill}</li>)}</ul></div>
        <div className={`project-art ${project.id}`}><ProjectArt index={tab}/><span className="art-caption">{plainSummary(project.summary)}</span></div>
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
  return showResume ? <ContactBusinessCard/> : <LegacyContactCard/>;
}

function LegacyContactCard() {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  return <div className="contact-card">
    <h2>Gerard Lum</h2><p className="card-role">{profile.role}</p><div className="card-rule"/>
      <div className="card-direct-links"><a className="card-email" href={`mailto:${contacts.email}`} onClick={() => track('contact_email')}><Mail size={18}/>{contacts.email}<ArrowUpRight size={18}/></a></div>
      <div className="card-socials"><a href={contacts.linkedin} target="_blank" rel="noreferrer" onClick={() => track('contact_linkedin')}><Linkedin size={17}/>LinkedIn <ArrowUpRight size={14}/></a><a href={contacts.github} target="_blank" rel="noreferrer" onClick={() => track('contact_github')}><Github size={17}/>GitHub <ArrowUpRight size={14}/></a><button onClick={async () => { try { await navigator.clipboard.writeText(contacts.email); setCopied(true); setCopyError(false); } catch { setCopyError(true); } }}>{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? 'Copied' : 'Copy email'}</button></div>
    <p className="card-signoff" role="status">{copyError ? 'Copy unavailable — select the email above, or tap to send a message.' : copied ? 'Email copied. Say hello whenever you’re ready.' : profile.signoff}</p>
  </div>;
}

function SkillBars() {
  const [active, setActive] = useState('');
  return <div className="work-skills">
    {skillGroups.map(group => <div className="work-group" key={group.name}>
      <h3>{group.name}</h3>
      <div className="skill-bar" role="group" aria-label={group.name}>
        {group.skills.map(([skill, percent], i) => <button type="button" key={skill} aria-label={skill + ' ' + percent + '%'}
          style={{ flexGrow: percent, animationDelay: i * 75 + 'ms' }}
          onPointerEnter={() => setActive(skill)} onPointerLeave={() => setActive('')}
          onFocus={() => setActive(skill)} onBlur={() => setActive('')}
          onClick={() => setActive(skill)}
          onKeyDown={e => { if (e.key === 'Escape') setActive(''); }}>
          <span className="skill-fill"/>
          {active === skill && <span className="skill-tip" aria-hidden="true">{skill} {percent}%</span>}
        </button>)}
      </div>
      <ul aria-hidden="true">
        {group.skills.map(([skill], i) => <li key={skill} data-active={active === skill}
          style={{ animationDelay: (i * 75 + 120) + 'ms' }}>{skill}</li>)}
      </ul>
    </div>)}
  </div>;
}

const printImages = import.meta.glob<string>('./assets/experiences/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}', {
  eager: true, import: 'default', query: '?url',
});
const printNotes = import.meta.glob<{ caption: string; alt: string }>('./assets/experiences/*/print.json', {
  eager: true, import: 'default',
});

function WorkPrint({ photo }: { photo: WorkPhoto }) {
  const folder = './assets/experiences/' + photo.folder + '/';
  const { caption, alt } = printNotes[folder + 'print.json'];
  const image = Object.entries(printImages).find(([path]) => path.startsWith(folder))?.[1];
  const placeholder = leadershipPhotos.find(entry => entry.id === photo.placeholderId)?.image ?? asset('assets/gerard.jpg');
  const [ratio, setRatio] = useState(1.42);
  const [failed, setFailed] = useState(false);
  return <figure className="work-print" data-portrait={ratio < 1}
    onPointerMove={event => {
      if (event.pointerType !== 'mouse') return;
      const el = event.currentTarget;
      const rect = el.parentElement!.getBoundingClientRect();
      const tilt = cardTiltTarget(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
      el.style.setProperty('--tilt', `rotateX(${-6 * tilt.y}deg) rotateY(${6 * tilt.x}deg)`);
    }}
    onPointerLeave={event => event.currentTarget.style.removeProperty('--tilt')}>
    {!failed
      ? <img src={image ?? placeholder} alt={image ? alt || caption : ''} decoding="async" loading="lazy"
          onLoad={({ currentTarget }) => setRatio(currentTarget.naturalWidth / currentTarget.naturalHeight)}
          onError={() => setFailed(true)}/>
      : <div className="work-empty"><ImageIcon aria-hidden="true" size={23} strokeWidth={1.4}/>Photo to come</div>}
    {!image && !failed && <span className="work-sample">Placeholder</span>}
    <figcaption>
      <PhotoLettering className="work-lettering" title={caption} closing={false} still/>
      <span>{caption}</span>
    </figcaption>
  </figure>;
}

function WorkTag({ label }: { label: string }) {
  const drag = useRef<{ x: number; y: number } | null>(null);
  return <button className="work-tag" type="button"
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return;
      const tag = event.currentTarget;
      tag.setPointerCapture(event.pointerId);
      drag.current = { x: event.clientX, y: event.clientY };
      tag.setAttribute('data-dragging', '');
    }}
    onPointerMove={event => {
      const tag = event.currentTarget;
      if (!drag.current || !tag.hasPointerCapture(event.pointerId)) return;
      const dx = event.clientX - drag.current.x;
      const dy = event.clientY - drag.current.y;
      tag.style.setProperty('--pull', 38 * Math.tanh(dx / 38) + 'px');
      tag.style.setProperty('--swing', 32 * Math.tanh(dy / 64) + 'deg');
    }}
    onLostPointerCapture={event => {
      drag.current = null;
      const tag = event.currentTarget;
      tag.removeAttribute('data-dragging');
      tag.style.removeProperty('--pull');
      tag.style.removeProperty('--swing');
    }}
    onClick={event => {
      if (!event.detail && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        event.currentTarget.animate({ rotate: ['0deg', '16deg', '-6deg', '0deg'] }, 440);
    }}>{label}</button>;
}

function WorkStop({ date, tag, last }: { date?: string; tag?: string; last?: boolean }) {
  return <div className="work-date">
    <i className="work-trigger" aria-hidden="true"/>
    {!last && <svg className="work-line" viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M10 0V100" pathLength="1" fill="none" stroke="currentColor" strokeWidth="2"/>
    </svg>}
    {tag ? <WorkTag label={tag}/> : <span>{date}</span>}
  </div>;
}

function useWorkMotion() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const section = root.current!;
    const bars = section.querySelectorAll('.skill-bar');
    const pin = section.querySelector('.work-pin')!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let observer: IntersectionObserver | undefined;
    let arrivals: IntersectionObserver | undefined;
    // Track spans follow the centers of adjacent dates, even when text reflows.
    const rows = Array.from(section.querySelectorAll<HTMLElement>('.work-graph > li'));
    const dates = rows.map(row => row.querySelector<HTMLElement>('.work-date')!);
    // A reload in this walkthrough restarts it. Leave normal page history,
    // the room dialogs and reloads elsewhere to the browser.
    const reloadKey = 'work-reload:' + location.pathname;
    const remember = () => {
      const { top, bottom } = section.getBoundingClientRect();
      try {
        if (top <= innerHeight / 2 && bottom > innerHeight / 2 && !location.hash.startsWith('#desk/')) {
          sessionStorage.setItem(reloadKey, '1');
        } else sessionStorage.removeItem(reloadKey);
      } catch { /* Storage may be unavailable. */ }
    };
    const trackLocation = new IntersectionObserver(remember, {
      rootMargin: `-${Math.floor(innerHeight * .49)}px 0px`,
    });
    window.addEventListener('pagehide', remember);
    const bodies = rows.map(row => row.querySelector('article'));
    const lastRow = rows[rows.length - 1];
    const lastSlot = lastRow.querySelector<HTMLElement>('.work-slot')!;
    const layout = new ResizeObserver(() => {
      const stops = dates.map(date => date.getBoundingClientRect());
      const used = bodies.map(body => body ? body.offsetTop + body.offsetHeight : 0);
      const { offsetWidth, offsetHeight } = lastSlot;
      rows.forEach((row, i) => row.style.setProperty('--content-height', used[i] + 'px'));
      lastRow.style.setProperty('--print-width', offsetWidth + 'px');
      section.style.setProperty('--print-height', offsetHeight + 'px');
      rows.slice(0, -1).forEach((row, i) => {
        const span = stops[i + 1].top - stops[i].top + (stops[i + 1].height - stops[i].height) / 2;
        row.style.setProperty('--span', span + 'px');
      });
    });
    rows.forEach(row => {
      layout.observe(row);
      const body = row.querySelector('article');
      if (body) layout.observe(body);
    });
    dates.forEach(date => layout.observe(date));
    layout.observe(lastSlot);
    const written = new Set<Element>();
    const animations = new Map<Element, Animation[]>();
    function observe() {
      observer?.disconnect();
      arrivals?.disconnect();
      if (motion.matches) {
        animations.forEach(paths => paths.forEach(path => path.cancel()));
        animations.clear();
        return;
      }
      // IntersectionObserver percentage margins are relative to viewport width.
      const edge = Math.round(innerHeight / 4);
      observer = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          if (target === pin) {
            // The last rows can settle below the trigger once the profile sticks.
            bars.forEach(bar => bar.parentElement!.setAttribute('data-shown', ''));
          } else if (target.classList.contains('skill-bar')) {
            target.parentElement!.setAttribute('data-shown', '');
          }
          observer?.unobserve(target);
        }
      }, { rootMargin: '-' + edge + 'px 0px' });
      const inset = Math.round(innerHeight * .1);
      arrivals = new IntersectionObserver(entries => {
        for (const { target, isIntersecting, intersectionRatio, boundingClientRect } of entries) {
          const row = target.closest('li')!;
          const full = intersectionRatio >= .999 || (isIntersecting && boundingClientRect.height > innerHeight - 2 * inset);
          if (target.classList.contains('work-trigger')) {
            row.toggleAttribute('data-arrived', isIntersecting);
            continue;
          }
          // Measure the stationary slot so the animated print cannot retrigger itself.
          target.toggleAttribute('data-visible', target.matches('.work-slot') ? intersectionRatio >= .5 : full);
          if (full && target.classList.contains('work-note') && !written.has(target)) {
            const note = target;
            written.add(target);
            note.setAttribute('data-written', '');
            // Keep one pen moving across both phrases, including wrapped notes.
            const paths = Array.from(note.querySelectorAll('.work-lettering path'));
            const strokes = paths.map((path, i) => path.animate([
              { strokeDashoffset: '1', opacity: 0 },
              { strokeDashoffset: '.98', opacity: 1, offset: .05 },
              { strokeDashoffset: '0', opacity: 1 },
            ], { duration: 42, delay: 650 + i * 40, fill: 'backwards' }));
            animations.set(target, strokes);
            strokes.at(-1)?.addEventListener('finish', () => {
              animations.delete(target);
              row.setAttribute('data-signed', '');
            });
          }
        }
      }, { threshold: [0, .5, .999], rootMargin: '-' + inset + 'px 0px' });
      observer.observe(pin);
      bars.forEach(bar => {
        if (!bar.parentElement!.hasAttribute('data-shown')) observer?.observe(bar);
      });
      section.querySelectorAll('.work-trigger, .work-graph h3, .work-place, .work-description, .work-note, .work-slot')
        .forEach(stop => arrivals?.observe(stop));
    }
    const start = requestAnimationFrame(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      try {
        if (navigation?.type === 'reload' && (sessionStorage.getItem(reloadKey) || location.hash === '#about') && !location.hash.startsWith('#desk/')) {
          section.scrollIntoView({ block: 'start', behavior: 'instant' });
          history.scrollRestoration = 'auto';
        }
        sessionStorage.removeItem(reloadKey);
      } catch { /* Retain browser scroll restoration when storage is disabled. */ }
      trackLocation.observe(section);
      observe();
    });
    window.addEventListener('resize', observe);
    motion.addEventListener('change', observe);
    return () => {
      cancelAnimationFrame(start);
      trackLocation.disconnect();
      window.removeEventListener('pagehide', remember);
      observer?.disconnect();
      arrivals?.disconnect();
      layout.disconnect();
      animations.forEach(paths => paths.forEach(path => path.cancel()));
      window.removeEventListener('resize', observe);
      motion.removeEventListener('change', observe);
    };
  }, []);
  return root;
}

export function WorkHistory() {
  const root = useWorkMotion();
  return <div className="work-history" ref={root}>
    <span className="work-pin" aria-hidden="true"/>
    <div className="work-intro">
      <h2>Past <em>experiences</em></h2>
      <p>{profile.experienceIntro}</p>
      <SkillBars/>
    </div>
    <div className="work-walk">
      <ol className="work-graph" aria-label="Work experience, oldest first">
        {experience.map((item, index) => <Fragment key={item.place + item.title}>
          {item.tag && <li className="work-marker"><WorkStop tag={item.tag}/></li>}
          <li className="work-role">
          <WorkStop date={item.date} last={index === experience.length - 1}/>
          <article>
            <h3>{item.title}</h3>
            <p className="work-place">{item.place}</p>
            <p className="work-description">{item.text}</p>
            <div className="work-memory">
              <div className="work-note" role="img" aria-label={item.note.join(' ')}>
                <svg className="work-arrow" viewBox="0 0 64 52" fill="none" stroke="currentColor"
                  strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" aria-hidden="true">
                  <path pathLength="1" d={index === 0
                    ? 'M59 7 Q12 4 12 45 M3 34 L12 46 L22 34'
                    : index % 2
                    ? 'M60 39 C43 51 19 39 28 28 C39 15 47 44 26 41 Q7 38 10 6 M3 16 L10 5 Q14 12 19 15'
                    : 'M60 42 C27 47 13 29 11 6 M4 17 Q9 11 11 5 L22 14'}/>
                </svg>
                <div className="work-ink">
                  {item.note.map(phrase => <PhotoLettering className="work-lettering" key={phrase} title={phrase} closing={false} still/>)}
                </div>
              </div>
              <div className="work-slot"><WorkPrint photo={item.photo}/></div>
            </div>
          </article>
          </li>
        </Fragment>)}
      </ol>
    </div>
  </div>;
}

export function AboutContent() {
  return <><div className="about-intro"><p>I’m a Computer Science student at the National University of Singapore, working toward a career in AI and backend software development.</p><p>I’m drawn to the parts that make a system useful: how data moves, how models understand it, and how people actually use what we build.</p></div><div className="skill-columns"><div><h3>Languages & backend</h3><p>Python · Java · SQL<br/>FastAPI · PostgreSQL · Milvus</p></div><div><h3>AI & infrastructure</h3><p>PyTorch · OpenCV · RAG · Embeddings<br/>AWS · Docker · Git</p></div></div><div className="experience-list">{[...experience].reverse().map(item => <article key={item.place + item.title}><div><h3>{item.place}</h3><p className="meta">{item.date}</p></div><div><h4>{item.title}</h4><p>{item.text}</p></div></article>)}</div></>;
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

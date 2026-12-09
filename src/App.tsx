import funFacts from '../fun-facts.json';
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ArrowDown, ArrowUpRight, Code2, Github, Heart, X } from 'lucide-react';
import { contacts, type SectionId } from './content';
import { asset } from './assets';
import { track, trackVisit } from './analytics';
import { AboutContent, AnalyticsView, ContactCard, LeadershipBoard, ProjectBrowser, SoftballContent } from './Experiences';
import { FloatingBubble } from './FloatingBubble';
import { ProjectsDeck } from './ProjectsDeck';
import { CustomCursor } from './CustomCursor';
import { SectionNav, smoothScrollToSection } from './SectionNavigator';
import { useSectionMagnet } from './useSectionMagnet';
import { ContactPresentation } from './ContactPresentation';
import { ContactFinale } from './ContactFinale';
import { LeadershipGlobe } from './LeadershipGlobe';
const RoomScene = lazy(() => import('./RoomScene'));
const ResumePaper = lazy(() => import('./ResumePaper'));
type ObjectId = SectionId | 'kopi' | 'analytics';
const objects: { id: Exclude<ObjectId, 'analytics'>; label: string }[] = [
  { id: 'projects', label: 'Laptop' },
  { id: 'about', label: 'Notebook' },
  { id: 'resume', label: 'Résumé paper' },
  { id: 'leadership', label: 'Corkboard' },
  { id: 'softball', label: 'Softball and bat' },
  { id: 'contact', label: 'Contact card' },
  { id: 'kopi', label: 'Iced kopi' },
];
function activeFromHash(): ObjectId | null {
  const id = location.hash.replace('#desk/', '');
  return location.hash.startsWith('#desk/') && [...objects.map(item => item.id), 'analytics'].includes(id) ? id as ObjectId : null;
}
export default function App() {
  const [active, setActive] = useState<ObjectId | null>(activeFromHash);
  useSectionMagnet(Boolean(active));
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [projectStart, setProjectStart] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const object = objects.find(item => item.id === active);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const updateHeaderHeight = () => {
      const h = header.offsetHeight;
      document.documentElement.style.setProperty('--site-header-height', `${h}px`);
    };
    updateHeaderHeight();
    const ro = new ResizeObserver(updateHeaderHeight);
    ro.observe(header);
    window.addEventListener('resize', updateHeaderHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateHeaderHeight);
    };
  }, []);
  useEffect(() => {
    trackVisit();
    const sync = () => setActive(activeFromHash());
    let secret = '';
    const key = (event: globalThis.KeyboardEvent) => {
      if (event.target instanceof HTMLElement && (event.target.closest('input,textarea,[contenteditable="true"]') || event.ctrlKey || event.metaKey || event.altKey)) return;
      if (event.key.length !== 1) return;
      secret = (secret + event.key.toLowerCase()).slice(-5);
      if (secret === 'stats') { secret = ''; open('analytics', document.activeElement as HTMLElement); }
    };
    window.addEventListener('hashchange', sync); window.addEventListener('popstate', sync); window.addEventListener('keydown', key);
    return () => { window.removeEventListener('hashchange', sync); window.removeEventListener('popstate', sync); window.removeEventListener('keydown', key); };
  }, []);
  useEffect(() => {
    if (active) {
      if (!dialog.current?.open) dialog.current?.showModal();
      document.body.style.overflow = 'hidden'; dialog.current?.scrollTo(0, 0);
      const initial = active === 'projects' ? dialog.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') : active === 'leadership' ? dialog.current?.querySelector<HTMLElement>('.board-rail') : closeButton.current;
      initial?.focus({ preventScroll: true });
    }
    else { dialog.current?.close(); document.body.style.overflow = ''; opener.current?.focus({ preventScroll: true }); }
    return () => { document.body.style.overflow = ''; };
  }, [active]);
  function open(id: ObjectId, element: HTMLElement, projectIndex = 0) {
    opener.current = element; setProjectStart(projectIndex);
    const rect = element.getBoundingClientRect();
    setOrigin({ x: rect.left + rect.width / 2 - innerWidth / 2, y: rect.top + rect.height / 2 - innerHeight / 2 });
    if (!activeFromHash()) history.pushState({ objectView: true }, '', `#desk/${id}`);
    else history.replaceState(history.state, '', `#desk/${id}`);
    setActive(id); track(`open_${id}`);
  }
  function close() {
    if (history.state?.objectView) history.back();
    else { history.replaceState(null, '', location.pathname + location.search); setActive(null); }
  }
  function focusTrap(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,summary,[tabindex="0"]')).filter(element => element.tabIndex >= 0 && element.getClientRects().length);
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  return <>
    <CustomCursor />
    <SectionNav />
    <a className="skip-link" href="#portfolio" onClick={(e) => { e.preventDefault(); smoothScrollToSection('portfolio'); }}>Skip the room, read the portfolio</a>
    <header ref={headerRef} className="site-header" id="home">
      <a className="wordmark" href="#home" onClick={(e) => { e.preventDefault(); smoothScrollToSection('home'); }} aria-label="Gerard Lum, home">gerard<span>.</span></a>
      <nav aria-label="Main navigation">
        <a href="#projects" onClick={(e) => { e.preventDefault(); smoothScrollToSection('projects'); }}>Projects</a>
        <a href="#about" onClick={(e) => { e.preventDefault(); smoothScrollToSection('about'); }}>About</a>
        <a href="#resume" onClick={(e) => { e.preventDefault(); smoothScrollToSection('resume'); }}>Résumé</a>
        <a href="#contact" onClick={(e) => { e.preventDefault(); smoothScrollToSection('contact'); }}>Let’s talk <ArrowUpRight size={14}/></a>
      </nav>
      <a className="header-github" href={contacts.github} target="_blank" rel="noreferrer" aria-label="Gerard’s GitHub"><Github size={18}/></a>
    </header>
    <main>
      <section className="intro content-width" aria-labelledby="intro-title">
        <div className="intro-copy">
          <h1 id="intro-title">A little of <em>my world.</em></h1>
          <p className="intro-role"><Code2 size={18}/> Aspiring AI / Backend Software Developer</p>
          <p>I’m Gerard. I build things, bring people together,<br className="desktop-break"/> and spend a fair bit of time on the softball field.</p>
          <a className="intro-scroll" href="#portfolio" onClick={(e) => { e.preventDefault(); smoothScrollToSection('desk'); }}>Explore the room, or keep scrolling <ArrowDown size={16}/></a>
        </div>
        <figure className="portrait">
          <div ref={photoRef} className="portrait-photo-frame">
            <img
              src={asset('assets/gerard-800.jpg')}
              srcSet={`${asset('assets/gerard-440.jpg')} 1x, ${asset('assets/gerard-800.jpg')} 2x`}
              alt="Gerard Lum smiling, wearing glasses and a black polo shirt"
              width="220"
              height="220"
            />
          </div>
          <figcaption className="sr-only">Hi, I’m Gerard. Nice to meet you.</figcaption>
        </figure>
      </section>
      <FloatingBubble photoRef={photoRef} />
      <Suspense fallback={<div className="room-placeholder">Opening the room?</div>}><RoomScene onFallback={(id, element) => open(id, element)}/></Suspense>
      <div className="portfolio" id="portfolio">
        <section className="portfolio-section content-width" id="projects">
          <div className="section-title">
            <h2>Ideas, <em>put to work.</em></h2>
            <p>Useful systems. Thoughtful interfaces.<br/>A few things I’m building.</p>
          </div>
          <ProjectsDeck />
        </section>
        <section className="portfolio-section about-section content-width" id="about">
          <div className="section-title"><h2>The person<br/><em>behind the code.</em></h2><p>A curious mind, a practical streak,<br/>and a lot left to learn.</p></div>
          <AboutContent/>
        </section>
        <section className="portfolio-section softball-section content-width" id="softball">
          <div className="section-title"><h2>A different<br/><em>kind of field.</em></h2><span className="section-note">Away from the keyboard</span></div>
          <SoftballContent/>
        </section>
        <section className="portfolio-section leadership-section" id="leadership">
          <LeadershipGlobe/>
        </section>
        <section className="portfolio-section contact-section" id="contact">
          <span id="resume" className="resume-anchor" aria-hidden="true"/>
          <ContactPresentation>
            <div className="section-title"><h2>Let's <em>connect!</em></h2><p>An idea, an opportunity,<br/>or simply a hello.</p></div>
            <div className="contact-composition">
              <ContactCard showResume/>
            </div>
          </ContactPresentation>
          <ContactFinale/>
          <footer className="site-footer content-width"><a href="#home" onClick={(e) => { e.preventDefault(); smoothScrollToSection('home'); }}>Back to the top <ArrowUpRight size={14}/></a></footer>
        </section>
      </div>
    </main>
    <dialog ref={dialog} className={`object-dialog focus-${active}`} style={{ '--origin-x': `${origin.x}px`, '--origin-y': `${origin.y}px` } as CSSProperties} aria-label={active === 'analytics' ? 'Private analytics' : `${object?.label || 'Desk'} expanded view`} onKeyDown={focusTrap} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <button ref={closeButton} className="return-button" onClick={close}><X size={18}/><span>Back to the desk</span><kbd>esc</kbd></button>
      <div className="focus-window" key={active}>
        {active === 'projects' && <ProjectBrowser initialTab={projectStart}/>}
        {active === 'resume' && <Suspense fallback={<p className="load-state">Unfolding the paper…</p>}><ResumePaper/></Suspense>}
        {active === 'leadership' && <LeadershipBoard/>}{active === 'contact' && <ContactCard/>}
        {active === 'about' && <div className="notebook-view"><h2>Hello, I’m Gerard.</h2><p className="notebook-role">Aspiring AI / Backend Software Developer</p><AboutContent/></div>}
        {active === 'softball' && <div className="softball-view"><h2>A different kind of field.</h2><SoftballContent/></div>}
        {active === 'kopi' && <div className="kopi-experience"><div className="kopi-bubble"><img src={asset('assets/gerard.jpg')} alt=""/><div><strong>gerard</strong><p>{funFacts.facts.kopi.text}</p></div><Heart size={18}/></div><div className="kopi-photo" role="img" aria-label="A glass of iced kopi C with less sugar" style={{ backgroundImage: `url("${asset('assets/desk-kopi.png')}")` }}/><p className="kopi-caption">{funFacts.facts.kopi.note}</p></div>}
        {active === 'analytics' && <AnalyticsView/>}
      </div>
    </dialog>
  </>;
}

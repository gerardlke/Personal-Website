import { useId, useState } from 'react';
import { ArrowRight, Check, RotateCcw, Network, FileText, Router } from 'lucide-react';
import type { Project } from './content';

export const concepts = [
  { title: 'Embeddings', text: 'A vector representation places related ideas close together.', source: 'Semantic search · sample notes', point: [-.7, -.25, .2], links: [1, 2], relation: 'represented in' },
  { title: 'Vector space', text: 'Concepts become points whose relative positions can be compared.', source: 'Linear algebra · sample notes', point: [.25, -.6, -.4], links: [0, 2, 3], relation: 'provides a space for' },
  { title: 'Similarity', text: 'Cosine similarity compares the directions of two vectors.', source: 'Semantic search · sample notes', point: [.7, .1, .3], links: [0, 1], relation: 'compares' },
  { title: 'PCA', text: 'Principal components project a high-dimensional space into fewer dimensions for viewing.', source: 'Linear algebra · sample notes', point: [-.2, .5, -.5], links: [1, 4], relation: 'projects' },
  { title: 'Concept map', text: 'A spatial view makes related concepts and their classified relationships explorable.', source: 'Learning systems · sample notes', point: [.5, .65, .6], links: [3], relation: 'visualises' },
];

export function OnionSandbox() {
  const [selected, setSelected] = useState(0), [angle, setAngle] = useState(0);
  const [topic, setTopic] = useState('All topics'), [answer, setAnswer] = useState(false);
  const id = useId();
  const active = concepts[selected];
  const radians = angle * Math.PI / 180;
  const points = concepts.map(c => ({ x: 50 + (c.point[0] * Math.cos(radians) + c.point[2] * Math.sin(radians)) * 30, y: 45 + c.point[1] * 30 }));
  return <div className="local-sandbox onion-preview">
    <div className="sandbox-toolbar"><Network size={18}/><h3>Explore a concept universe</h3><button aria-label="Reset concept map" onClick={() => { setSelected(0); setAngle(0); setTopic('All topics'); setAnswer(false); }}><RotateCcw size={16}/></button></div>
    <label className="sandbox-field" htmlFor={`${id}-topic`}>Study topic<select id={`${id}-topic`} value={topic} onChange={e => setTopic(e.target.value)}>{['All topics', 'Semantic search', 'Linear algebra', 'Learning systems'].map(t => <option key={t}>{t}</option>)}</select></label>
    <div className="concept-universe" aria-label="Sample concept map">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{concepts.flatMap((c, i) => c.links.filter(j => j > i).map(j => <line key={`${i}-${j}`} x1={points[i].x} y1={points[i].y} x2={points[j].x} y2={points[j].y} className={i === selected || j === selected ? 'selected-edge' : ''}/>))}</svg>
      {concepts.map((c, i) => <button key={c.title} aria-pressed={i === selected} className={`universe-node ${topic !== 'All topics' && !c.source.startsWith(topic) ? 'muted-node' : ''}`} style={{ left: `${points[i].x}%`, top: `${points[i].y}%` }} onClick={() => { setSelected(i); setAnswer(false); }}><span/>{c.title}</button>)}
    </div>
    <label className="map-rotation" htmlFor={`${id}-rotate`}>Rotate the view<input id={`${id}-rotate`} type="range" min="-180" max="180" value={angle} onChange={e => setAngle(Number(e.target.value))}/></label>
    <div className="sandbox-result" aria-live="polite"><h4>{active.title}</h4><p>{active.text}</p><small><FileText size={13}/> {active.source}</small><div className="relation-list">{active.links.map(i => <button key={i} onClick={() => setSelected(i)}>{active.relation} <ArrowRight size={12}/> {concepts[i].title}</button>)}</div></div>
    <button className="project-action" onClick={() => setAnswer(!answer)} aria-expanded={answer}>How do embeddings relate to this map?</button>
    {answer && <p className="sandbox-answer">In these sample notes, embeddings supply the vectors, similarity connects nearby ideas, and PCA projects them into a view you can explore. <strong>Source: Semantic search; Linear algebra.</strong> This is a prepared example, not a generated answer.</p>}
  </div>;
}

const stations = ['Triage', 'Consult', 'Pharmacy', 'Complete'];
const seedPatients = [{ id: 1, name: 'Sample patient A', station: 0 }, { id: 2, name: 'Sample patient B', station: 1 }, { id: 3, name: 'Sample patient C', station: 2 }];
export function VeasnaSandbox() {
  const [patients, setPatients] = useState(seedPatients), [station, setStation] = useState(0);
  const [connected, setConnected] = useState(true), [message, setMessage] = useState('Select a station to inspect its queue.');
  function advance(id: number) {
    const patient = patients.find(p => p.id === id)!;
    setPatients(list => list.map(p => p.id === id ? { ...p, station: p.station + 1 } : p));
    setMessage(`${patient.name} moved to ${stations[patient.station + 1]}.`);
  }
  return <div className="local-sandbox clinic-preview">
    <div className="sandbox-toolbar"><Router size={18}/><h3>Follow a clinic visit</h3><button aria-label="Reset clinic queue" onClick={() => { setPatients(seedPatients); setStation(0); setConnected(true); setMessage('Sample queue reset.'); }}><RotateCcw size={16}/></button></div>
    <button className="clinic-connection" aria-pressed={!connected} onClick={() => setConnected(!connected)}>{connected ? 'Local host reachable · internet not needed' : 'Local Wi-Fi interrupted · saves paused'}<span>{connected ? 'Simulate interruption' : 'Reconnect to host'}</span></button>
    <p className="sandbox-caption">A simplified route through the clinic. All records below are fictional.</p>
    <div className="station-picker" role="group" aria-label="Clinic stations">{stations.map((s, i) => <button key={s} aria-pressed={station === i} onClick={() => setStation(i)}>{s}<span>{patients.filter(p => p.station === i).length}</span></button>)}</div>
    <div className="clinic-queue">{patients.filter(p => p.station === station).map(p => <div className="clinic-patient" key={p.id}><div><strong>{p.name}</strong><small>Queue {String(p.id).padStart(2, '0')} · {stations[p.station]}</small></div>{station < 3 ? <button className="project-action" disabled={!connected} onClick={() => advance(p.id)}>Send to {stations[station + 1]} <ArrowRight size={15}/></button> : <Check size={18}/>}</div>)}{!patients.some(p => p.station === station) && <p className="queue-empty">No sample patients at this station.</p>}</div>
    <button className="project-action" disabled={!connected} onClick={() => { setPatients(list => [...list, { id: list.length + 1, name: `Sample patient ${list.length + 1}`, station: 0 }]); setStation(0); setMessage('Sample patient registered at Triage.'); }}>Register a sample patient</button>
    <p className="sandbox-status" role="status">{message}</p>
    <p className="sandbox-caption">The repository also supports dental, physiotherapy, partner NGO referrals and prescriptions linked to pharmacy stock. This preview only demonstrates queue handoffs.</p>
  </div>;
}

function RagSandbox() {
  const [query, setQuery] = useState(0), [show, setShow] = useState(false), [source, setSource] = useState(false);
  const samples = [
    { question: 'Which services support retrieval?', answer: 'The repository describes Milvus for vector storage and data APIs for ingestion and retrieval.', excerpt: 'Milvus stores embeddings. Data APIs handle ingestion and access to the vector database.' },
    { question: 'Where does visual context enter?', answer: 'A vision-language model component supplies additional context alongside document retrieval.', excerpt: 'The documented VLM component uses Qwen2-VL-7B-Instruct.' },
  ];
  return <div className="local-sandbox"><h3>Follow an answer to its source</h3><p className="sandbox-caption">Prepared examples based on the project README. No model is running here.</p><div className="sample-choices">{samples.map((s, i) => <button key={s.question} aria-pressed={query === i} onClick={() => { setQuery(i); setShow(false); setSource(false); }}>{s.question}</button>)}</div><button className="project-action" onClick={() => setShow(true)}>Retrieve sample context <ArrowRight size={15}/></button>{show && <div className="sandbox-result"><h4>Example response</h4><p>{samples[query].answer}</p><button className="source-toggle" onClick={() => setSource(!source)} aria-expanded={source}>[1] Inspect supporting context</button>{source && <blockquote>{samples[query].excerpt}<cite>Paraphrased from the repository README</cite></blockquote>}</div>}</div>;
}
function GeekedInSandbox() {
  const [interest, setInterest] = useState('AI');
  const events = [{ topic: 'AI', title: 'Model-building study circle', format: 'Small-group discussion' }, { topic: 'Web', title: 'Frontend project evening', format: 'Bring a work in progress' }, { topic: 'Design', title: 'Interface critique exchange', format: 'Peer feedback session' }];
  const [saved, setSaved] = useState<string[]>([]);
  return <div className="local-sandbox"><h3>Discover through shared interests</h3><p className="sandbox-caption">Fictional events demonstrate interest matching. These are not real listings or model recommendations.</p><div className="sample-choices">{events.map(e => <button key={e.topic} aria-pressed={interest === e.topic} onClick={() => setInterest(e.topic)}>{e.topic}</button>)}</div>{events.filter(e => e.topic === interest).map(e => <div className="sandbox-result" key={e.title}><h4>{e.title}</h4><p>{e.format}</p><p>Why this appears: your selected interest is {e.topic}.</p><button className="project-action" aria-pressed={saved.includes(e.title)} onClick={() => setSaved(list => list.includes(e.title) ? list.filter(t => t !== e.title) : [...list, e.title])}>{saved.includes(e.title) ? 'Saved in this preview' : 'Save sample event'} <Check size={15}/></button></div>)}</div>;
}
function HighlighterSandbox() {
  const [framed, setFramed] = useState(true), [analysis, setAnalysis] = useState(false);
  return <div className="local-sandbox"><h3>Separate framing from a claim</h3><p className="sandbox-caption">A scripted language example. No bias model, search or fact-check is running.</p><div className="sample-choices"><button aria-pressed={framed} onClick={() => { setFramed(true); setAnalysis(false); }}>Emotive wording</button><button aria-pressed={!framed} onClick={() => { setFramed(false); setAnalysis(false); }}>Neutral wording</button></div><blockquote className="sample-passage">{framed ? <>The council’s <mark data-highlight={analysis}>reckless</mark> proposal will <mark data-highlight={analysis}>obviously</mark> change the bus timetable.</> : 'The council proposed a change to the bus timetable.'}</blockquote><button className="project-action" onClick={() => setAnalysis(true)}>Inspect this passage <ArrowRight size={15}/></button>{analysis && <div className="sandbox-result" aria-live="polite"><h4>Framing</h4><p>{framed ? '“Reckless” makes a judgment; “obviously” implies certainty. Neither establishes whether the proposal exists.' : 'This version states the proposal without an explicit judgment.'}</p><h4>Claim to verify</h4><p>Did the council propose a timetable change? A source would still be needed in either version.</p></div>}</div>;
}
function TrafficSandbox() {
  const [camera, setCamera] = useState(0), [debate, setDebate] = useState(false);
  const locations = ['Expressway A', 'Expressway B', 'Expressway C'];
  return <div className="local-sandbox"><h3>Inspect a traffic scenario</h3><p className="sandbox-caption">Fictional camera summaries and a scripted planning exchange. No live feed or traffic prediction.</p><div className="sample-choices">{locations.map((name, i) => <button key={name} aria-pressed={camera === i} onClick={() => { setCamera(i); setDebate(false); }}>{name}</button>)}</div><div className="sandbox-result"><h4>{locations[camera]}</h4><p>{['Slow-moving traffic near a merging lane.', 'A stationary vehicle has been flagged for operator review.', 'Traffic is moving steadily in this example.'][camera]}</p><small>Sample observation · requires human verification</small></div><button className="project-action" onClick={() => setDebate(!debate)} aria-expanded={debate}>Compare planning perspectives <ArrowRight size={15}/></button>{debate && <div className="planning-dialogue"><p><strong>Proposal</strong>Review lane guidance and upstream information around this location.</p><p><strong>Feasibility review</strong>Check road geometry, incident history and demand before choosing an intervention. A single camera observation is insufficient.</p></div>}</div>;
}
export function ProjectSandbox({ project }: { project: Project }) {
  return <><div className="sandbox-disclosure">Local interactive preview · sample data · resets when you leave</div>{project.id === 'onion' ? <OnionSandbox/> : project.id === 'veasna' ? <VeasnaSandbox/> : project.id === 'rag' ? <RagSandbox/> : project.id === 'geekedin' ? <GeekedInSandbox/> : project.id === 'highlieter' ? <HighlighterSandbox/> : <TrafficSandbox/>}</>;
}

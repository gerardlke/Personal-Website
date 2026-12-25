import type { CSSProperties } from 'react';
import type { Project } from './content';
import { ProjectCardMedia } from './ProjectCardMedia';

// Measure the actual proportional glyph advances once on entry, before changing
// any styles. Independent axes let letters round the upper-left corner on exit.
export function prepareTitle(button: HTMLElement, copies: (HTMLElement | null)[]) {
  const title = button.querySelector<HTMLElement>('.project-card-heading');
  if (!title) return;
  const letters = Array.from(title.children) as HTMLElement[];
  // Integer offsets produce a sawtooth baseline after the quarter turn.
  // Keep fractional advances in em so they follow responsive type changes.
  const size = parseFloat(getComputedStyle(title).fontSize);
  let advance = 0;
  const midpoints = letters.map(el => {
    const width = parseFloat(getComputedStyle(el).width) / size;
    advance += width;
    return advance - width / 2;
  });
  const half = advance / 2;
  for (const root of [button, ...copies]) {
    root?.querySelectorAll<HTMLElement>('.river-letter').forEach((el, i) => {
      el.style.setProperty('--mid', midpoints[i] + 'em');
      el.style.setProperty('--rise', half - midpoints[i] + 'em');
    });
  }
}

export function captureCard(button: HTMLElement) {
  const style = (selector: string) => getComputedStyle(button.querySelector(selector)!);
  const face = style('.river-card-content');
  return {
    scale: parseFloat(face.scale) || 1,
    shadow: face.boxShadow,
    shift: face.translate.split(' ').map(value => parseFloat(value) || 0),
    panel: style('.river-card-preview').transform,
    opacity: style('.river-card-meta').opacity,
    roll: style('.river-card-meta').transform,
    letters: Array.from(button.querySelectorAll('.river-letter'), el => {
      const { transform, translate } = getComputedStyle(el);
      return { transform, translate };
    }),
  };
}

function summary(text: string) {
  return text.split(/<([^<>]+)>/g).map((part, i) =>
    i % 2 ? <span className="project-keyword" key={i}>{part}</span> : part);
}

export function RiverCardContent({ project, pose }: { project: Project; pose?: ReturnType<typeof captureCard> }) {
  const name = project.name.replace(/^Project /, '');
  const faded = pose && { opacity: pose.opacity, transform: pose.roll };
  return <span className="river-card-content">
    <span className="river-card-copy" data-long={name.length > 10}>
      <span className="river-card-meta" style={faded}><span className="project-card-category">{project.category}</span><span className="project-card-year">{project.date.match(/\b20\d{2}\b/)?.[0] ?? 'In progress'}</span></span>
      <span className="project-card-heading" aria-hidden="true">
        {Array.from(name, (letter, i) => <span className="river-letter" key={i}
          style={{ '--arrive': i * 18 + 'ms', '--return': (name.length - i - 1) * 13 + 'ms',
            ...pose?.letters[i] } as CSSProperties}>{letter}</span>)}
      </span>
      <span className="river-card-description" style={faded}><span className="river-full">{summary(project.summary)}</span><span className="river-short">{summary(project.shortSummary)}</span></span>
      <span className="river-card-skills" style={faded}>{project.skills.join(' · ')}</span>
    </span>
    <span className="river-card-preview" style={pose && { transform: pose.panel }}><ProjectCardMedia project={project} /></span>
  </span>;
}

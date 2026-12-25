import { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { asset } from './assets';
import { track } from './analytics';

export default function ResumePaper({ focused = false }: { focused?: boolean }) {
  const [renderWidth, setRenderWidth] = useState(1300);
  useEffect(() => {
    let timer = 0;
    const update = () => {
      window.clearTimeout(timer);
      if (!focused) return;
      // Preserve the existing paper throughout the camera flight; upgrade once
      // the view lands so PDF rasterization does not compete with animation.
      timer = window.setTimeout(() => setRenderWidth(previous => Math.max(previous, Math.min(4096, Math.max(2600, Math.ceil(innerWidth * Math.min(devicePixelRatio || 1, 3) * 1.5))))), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1250);
    };
    update(); window.addEventListener("resize", update);
    return () => { window.clearTimeout(timer); window.removeEventListener("resize", update); };
  }, [focused]);
  const pages = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const [transcript, setTranscript] = useState('');
  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    const container = pages.current!;
    if (!container.childElementCount) setStatus('loading');
    (async () => {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
      const task = pdfjs.getDocument({ url: asset('resume.pdf') });
      destroy = () => { void task.destroy(); };
      const pdf = await task.promise;
      const text: string[] = [];
      const rendered: HTMLCanvasElement[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        if (cancelled) return;
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: renderWidth / page.getViewport({ scale: 1 }).width });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `Original résumé, page ${i}. A text version follows.`);
        await page.render({ canvas, viewport }).promise;
        const content = await page.getTextContent();
        text.push(content.items.map(item => 'str' in item ? item.str : '').join(' '));
        if (!cancelled) rendered.push(canvas);
      }
      if (!cancelled) { container.replaceChildren(...rendered); setTranscript(text.join('\n\n')); setStatus('ready'); }
    })().catch(() => { if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; destroy?.(); };
  }, [retry, renderWidth]);
  return <div className="resume-experience">
    <div className="paper-actions"><span>My résumé, straight from the source.</span><a className="button primary" href={asset('resume.pdf')} download="Gerard-Lum-Resume.pdf" onClick={() => track('resume_download')}><Download size={17}/> Download PDF</a></div>
    {status === 'loading' && <p className="load-state" role="status">Unfolding the paper…</p>}
    {status === 'error' && <div className="load-state" role="alert"><p>The paper couldn’t load. You can still download the original above.</p><button className="text-button" onClick={() => setRetry(retry + 1)}><RefreshCw size={16}/> Try again</button></div>}
    <div className="actual-resume" ref={pages} aria-busy={status === 'loading'}/>
    {status === 'ready' && <details className="resume-transcript"><summary>Read the accessible text version</summary><p>{transcript}</p></details>}
  </div>;
}

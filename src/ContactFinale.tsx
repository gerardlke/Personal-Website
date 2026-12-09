import { useEffect, useRef } from 'react';
import type { Body as PhysicsBody } from 'matter-js';
import type { ToySprite } from './contactToys';

type Toy = { body: PhysicsBody; sprite: ToySprite; width: number; height: number; offsetX: number; offsetY: number; delay: number; added: boolean };

export function ContactFinale() {
  const landing = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const strip = landing.current, surface = canvas.current;
    const section = strip?.closest<HTMLElement>('#contact');
    const footer = section?.querySelector<HTMLElement>('footer');
    const card = section?.querySelector<HTMLElement>('.contact-card');
    if (!strip || !surface || !section || !footer || !card) return;
    let disposed = false, started = false, loading = false;
    let destroy = () => {}, update = () => {};
    const atBottom = () => document.documentElement.scrollHeight - (scrollY + innerHeight) <= 2;
    const check = () => {
      if (started) { update(); return; }
      if (loading || !atBottom() || document.querySelector('dialog[open]')) return;
      loading = true;
      void Promise.all([import('matter-js'), import('./contactToys')]).then(([module, artwork]) => {
        if (disposed) return;
        loading = false;
        if (!atBottom()) return;
        started = true;
        const { Engine, Bodies, Body, Composite, Sleeping, Constraint, Query, Vector } = module.default;
        const engine = Engine.create({ enableSleeping: true, positionIterations: 8, velocityIterations: 8 });
        engine.gravity.y = 1.15;
        const ctx = surface.getContext('2d')!;
        const sprites = artwork.createToySprites();
        const reduce = matchMedia('(prefers-reduced-motion: reduce)');
        let width = 0, height = 0, floor = 0, size = 0, countSize = 0;
        let frame = 0, last = 0, elapsed = 0, accumulator = 0;
        let boundaries: PhysicsBody[] = [];
        const toys: Toy[] = [];
        let cardBody: PhysicsBody | null = null;
        let cardWidth = 0, cardHeight = 0;
        const syncCard = () => {
          const r = card.getBoundingClientRect(), base = section.getBoundingClientRect();
          const w = card.offsetWidth, h = card.offsetHeight;
          const position = { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2 };
          const angle = Number(card.dataset.angle || 0);
          if (!cardBody) {
            cardBody = Bodies.rectangle(position.x, position.y, w, h, { isStatic: true, friction: .08, restitution: .25, label: 'contact-card' });
            Composite.add(engine.world, cardBody);
          } else {
            if (w !== cardWidth || h !== cardHeight) {
              Body.setAngle(cardBody, 0);
              Body.scale(cardBody, w / cardWidth, h / cardHeight);
            }
            Body.setVelocity(cardBody, { x: position.x - cardBody.position.x, y: position.y - cardBody.position.y });
            Body.setPosition(cardBody, position);
          }
          Body.setAngularVelocity(cardBody, angle - cardBody.angle);
          Body.setAngle(cardBody, angle);
          cardWidth = w; cardHeight = h;
        };
        const visible = () => !document.hidden && section.getBoundingClientRect().bottom > 0 && section.getBoundingClientRect().top < innerHeight && !document.querySelector('dialog[open]');
        const paint = () => {
          const ratio = Math.min(devicePixelRatio || 1, 1.5);
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height);
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, width, floor); ctx.clip();
          for (const toy of toys) if (toy.added) {
            const { body } = toy;
            ctx.save();
            ctx.shadowColor = 'rgba(52, 35, 21, .28)'; ctx.shadowBlur = 9 * ratio;
            ctx.shadowOffsetX = (body.position.x - width / 2) / width * 13 * ratio;
            ctx.shadowOffsetY = 10 * ratio;
            ctx.translate(body.position.x, body.position.y); ctx.rotate(body.angle);
            ctx.drawImage(toy.sprite.canvas, -toy.offsetX, -toy.offsetY, toy.width, toy.height); ctx.restore();
          }
          ctx.restore();
        };
        const measure = () => {
          const previousWidth = width, previousFloor = floor, previousSize = size;
          width = section.clientWidth; height = section.clientHeight;
          floor = footer.offsetTop;
          countSize = Math.max(26, Math.min(66, innerHeight * .075, width * .12));
          // Preserve the count while fitting the largest toy through narrow side channels.
          const cardRect = card.getBoundingClientRect(), sectionRect = section.getBoundingClientRect();
          const channel = Math.min(cardRect.left - sectionRect.left, sectionRect.right - cardRect.right);
          size = Math.min(countSize, Math.max(12, (channel - 4) / 2));
          const ratio = Math.min(devicePixelRatio || 1, 1.5);
          surface.width = Math.round(width * ratio); surface.height = Math.round(height * ratio);
          surface.style.width = `${width}px`; surface.style.height = `${height}px`;
          Composite.remove(engine.world, boundaries);
          boundaries = [Bodies.rectangle(width / 2, floor + 50, width + 200, 100, { isStatic: true, friction: .55 }), Bodies.rectangle(-50, height / 2, 100, height * 3, { isStatic: true }), Bodies.rectangle(width + 50, height / 2, 100, height * 3, { isStatic: true })];
          Composite.add(engine.world, boundaries);
          if (previousWidth) for (const toy of toys) {
            const scale = size / previousSize;
            Body.scale(toy.body, scale, scale);
            toy.width *= scale; toy.height *= scale; toy.offsetX *= scale; toy.offsetY *= scale;
            Body.setPosition(toy.body, { x: Math.max(toy.width / 2, Math.min(width - toy.width / 2, toy.body.position.x / previousWidth * width)), y: floor - Math.max(toy.height / 2, (previousFloor - toy.body.position.y) * scale) });
            Sleeping.set(toy.body, false);
          }
          syncCard(); paint();
        };
        measure();
        const count = 2 * Math.max(8, Math.min(32, Math.ceil(width / countSize * 1.05)));
        const order = Array.from({ length: count }, (_, i) => i).sort(() => Math.random() - .5);
        for (let i = 0; i < count; i++) {
          const kind = artwork.toyKinds[i % artwork.toyKinds.length], sprite = sprites.get(kind)!;
          const scale = size * (1 + Math.random()) / Math.max(sprite.canvas.width, sprite.canvas.height);
          const w = sprite.canvas.width * scale, h = sprite.canvas.height * scale;
          const x = (order[i] + .5) / count * width;
          const parts = sprite.bands.map(band => Bodies.rectangle((band.left + band.right) / 2 * scale, (band.top + band.bottom) / 2 * scale, (band.right - band.left) * scale, (band.bottom - band.top) * scale, { slop: .01 }));
          const body = Body.create({ parts, restitution: kind === 'softball' ? .62 : .38, friction: .38, frictionAir: .008, sleepThreshold: 90, slop: .01 });
          const offsetX = body.position.x - body.bounds.min.x, offsetY = body.position.y - body.bounds.min.y;
          const y = -section.getBoundingClientRect().top - h;
          Body.setPosition(body, { x, y });
          Body.setAngle(body, (Math.random() - .5) * .65);
          Body.setVelocity(body, { x: (Math.random() - .5) * 2.4, y: 0 });
          Body.setAngularVelocity(body, (Math.random() - .5) * .045);
          toys.push({ body, sprite, width: w, height: h, offsetX, offsetY, delay: i * 45 + Math.random() * 20, added: false });
        }
        const settleImmediately = () => {
          let rowX = 0, rowY = Math.min(floor - size * 1.5, cardBody!.bounds.min.y - 8), rowHeight = 0;
          for (const toy of toys) {
            if (!toy.added) { Composite.add(engine.world, toy.body); toy.added = true; }
            if (rowX + toy.width > width) { rowX = 0; rowY -= rowHeight + 4; rowHeight = 0; }
            Body.setAngle(toy.body, 0);
            Body.setPosition(toy.body, { x: rowX + toy.width / 2, y: rowY - toy.height / 2 });
            rowX += toy.width + 4; rowHeight = Math.max(rowHeight, toy.height);
            Sleeping.set(toy.body, false);
            Body.setVelocity(toy.body, { x: 0, y: 0 });
          }
          for (let step = 0; step < 1200; step++) Engine.update(engine, 1000 / 120);
          toys.forEach(toy => Sleeping.set(toy.body, true));
          strip.dataset.settled = 'true'; strip.dataset.spawned = String(toys.length); paint();
        };
        const tick = (now: number) => {
          frame = 0;
          if (!visible()) { last = 0; return; }
          const delta = last ? Math.min(50, now - last) : 1000 / 60; last = now;
          elapsed += delta; accumulator += delta;
          for (const toy of toys) if (!toy.added && elapsed >= toy.delay) { Composite.add(engine.world, toy.body); toy.added = true; }
          while (accumulator >= 1000 / 120) { Engine.update(engine, 1000 / 120); accumulator -= 1000 / 120; }
          strip.dataset.spawned = String(toys.filter(toy => toy.added).length);
          paint();
          if (!held && toys.every(toy => toy.added && toy.body.isSleeping)) { strip.dataset.settled = 'true'; last = 0; return; }
          frame = requestAnimationFrame(tick);
        };
        update = () => {
          if (!visible()) { cancelAnimationFrame(frame); frame = 0; last = 0; }
          else if (!frame && strip.dataset.settled !== 'true') frame = requestAnimationFrame(tick);
        };
        let held: ReturnType<typeof Constraint.create> | null = null;
        let pointerId: number | null = null;
        const point = (event: PointerEvent) => {
          const rect = surface.getBoundingClientRect();
          return { x: event.clientX - rect.left, y: event.clientY - rect.top };
        };
        const wake = () => { delete strip.dataset.settled; update(); };
        const cardPose = () => {
          syncCard();
          for (const toy of toys) if (toy.added) Sleeping.set(toy.body, false);
          wake();
        };
        section.addEventListener('cardpose', cardPose);
        const down = (event: PointerEvent) => {
          if (event.button !== 0 || held || (event.target as HTMLElement).closest('a, button, .contact-card, .resume-summary')) return;
          const p = point(event);
          const body = Query.point(toys.filter(t => t.added).map(t => t.body), p).at(-1);
          if (!body) return;
          event.preventDefault(); pointerId = event.pointerId;
          section.setPointerCapture(pointerId);
          held = Constraint.create({ pointA: p, bodyB: body, pointB: Vector.sub(p, body.position), stiffness: .18, damping: .12, length: 0 });
          Sleeping.set(body, false); Composite.add(engine.world, held);
          section.dataset.toyHeld = 'true'; wake();
        };
        const move = (event: PointerEvent) => {
          if (!held || event.pointerId !== pointerId) return;
          held.pointA = point(event); wake();
        };
        const release = () => {
          if (!held) return;
          Composite.remove(engine.world, held); held = null;
          if (pointerId !== null && section.hasPointerCapture(pointerId)) section.releasePointerCapture(pointerId);
          pointerId = null; delete section.dataset.toyHeld; wake();
        };
        // Capture on the section keeps empty-space scrolling and foreground links native.
        const touch = (event: TouchEvent) => {
          if ((event.target as HTMLElement).closest('a, button, .contact-card, .resume-summary')) return;
          const t = event.touches[0], rect = surface.getBoundingClientRect();
          if (t && Query.point(toys.filter(toy => toy.added).map(toy => toy.body), { x: t.clientX - rect.left, y: t.clientY - rect.top }).length) event.preventDefault();
        };
        section.addEventListener('touchstart', touch, { passive: false });
        section.addEventListener('pointerdown', down);
        section.addEventListener('pointermove', move);
        section.addEventListener('pointerup', release);
        section.addEventListener('pointercancel', release);
        section.addEventListener('lostpointercapture', release);
        window.addEventListener('blur', release);
        const toss = () => {
          for (const toy of toys) if (toy.added) {
            Sleeping.set(toy.body, false);
            Body.setVelocity(toy.body, { x: (Math.random() - .5) * 5, y: -6 - Math.random() * 4 });
          }
          wake();
        };
        section.addEventListener('tosstoys', toss);
        const resize = () => {
          measure();
          if (reduce.matches) settleImmediately();
          else { delete strip.dataset.settled; update(); }
        };
        const motion = () => {
          if (reduce.matches) { cancelAnimationFrame(frame); frame = 0; settleImmediately(); }
        };
        const observer = new ResizeObserver(resize); observer.observe(section); observer.observe(card);
        reduce.addEventListener('change', motion);
        document.addEventListener('visibilitychange', update);
        strip.dataset.released = 'true'; strip.dataset.count = String(count);
        if (reduce.matches) settleImmediately(); else update();
        destroy = () => {
          section.removeEventListener('cardpose', cardPose);
          section.removeEventListener('touchstart', touch);
          section.removeEventListener('pointerdown', down); section.removeEventListener('pointermove', move);
          section.removeEventListener('pointerup', release); section.removeEventListener('pointercancel', release);
          section.removeEventListener('lostpointercapture', release); window.removeEventListener('blur', release);
          section.removeEventListener('tosstoys', toss);
          cancelAnimationFrame(frame); observer.disconnect(); reduce.removeEventListener('change', motion);
          document.removeEventListener('visibilitychange', update);
          Composite.clear(engine.world, false); Engine.clear(engine); sprites.clear();
        };
      }).catch(() => { loading = false; strip.dataset.unavailable = 'true'; });
    };
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    document.addEventListener('focusin', check);
    check();
    return () => { disposed = true; destroy(); window.removeEventListener('scroll', check); window.removeEventListener('resize', check); document.removeEventListener('focusin', check); };
  }, []);
  return <><div ref={landing} className="contact-landing"><button className="toy-toss" onClick={() => landing.current?.closest('#contact')?.dispatchEvent(new Event('tosstoys'))}>Toss the little things</button></div><canvas ref={canvas} className="contact-finale" aria-hidden="true" /></>;
}

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Body as PhysicsBody, Vertex } from 'matter-js';
import type { ToyKind, ToySprite } from './contactToys';
import { contactLayoutEase, contactToyCount, contactToySize } from './contactToyLayout';

type Toy = { kind: ToyKind; phase: number; body: PhysicsBody; sprite: ToySprite; width: number; height: number; offsetX: number; offsetY: number; delay: number; added: boolean };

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
        const { Engine, Bodies, Body, Composite, Sleeping, Constraint, Query, Vector, Vertices } = module.default;
        const engine = Engine.create({ enableSleeping: true, positionIterations: 8, velocityIterations: 8 });
        engine.gravity.y = 1.65;
        const ctx = surface.getContext('2d')!;
        const sprites = artwork.createToySprites();
        const reduce = matchMedia('(prefers-reduced-motion: reduce)');
        let width = 0, height = 0, floor = 0, size = 0, canvasHeight = 0, paintTop = 0, documentHeight = 0;
        let layout: { from: { width: number; floor: number; size: number }; to: { width: number; floor: number; size: number }; start: number } | null = null;
        let frame = 0, last = 0, elapsed = 0, accumulator = 0, edgeVelocity = 0;
        let boundaries: PhysicsBody[] = [];
        const toys: Toy[] = [];
        let cardBody: PhysicsBody | null = null;
        let cardTurning = card.dataset.flipping === 'true', restoreCard = false;
        let cardWidth = 0, cardHeight = 0;
        const syncCard = () => {
          const r = card.getBoundingClientRect();
          const w = card.offsetWidth, h = card.offsetHeight;
          const position = { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2 };
          const angle = Number(card.dataset.angle || 0);
          const previous = cardBody ? { min: { ...cardBody.bounds.min }, max: { ...cardBody.bounds.max } } : null;
          const changed = !cardBody || Math.abs(w - cardWidth) > .1 || Math.abs(h - cardHeight) > .1 || Math.abs(position.x - cardBody.position.x) > .25 || Math.abs(position.y - cardBody.position.y) > .25 || Math.abs(angle - cardBody.angle) > .0001;
          if (!cardBody) {
            cardBody = Bodies.rectangle(position.x, position.y, w, h, { isStatic: true, friction: .08, restitution: .25, label: 'contact-card', collisionFilter: { category: 1, mask: cardTurning ? 0 : 1 } });
            Composite.add(engine.world, cardBody);
          } else {
            if (w !== cardWidth || h !== cardHeight) {
              Body.setAngle(cardBody, 0);
              Body.scale(cardBody, w / cardWidth, h / cardHeight);
            }
            Body.setPosition(cardBody, position);
          }
          Body.setAngle(cardBody, angle);
          Body.setVelocity(cardBody, { x: 0, y: 0 }); Body.setAngularVelocity(cardBody, 0);
          cardWidth = w; cardHeight = h;
          if (changed && previous) for (const toy of toys) {
            const bounds = toy.body.bounds;
            if (toy.added && bounds.max.x > Math.min(previous.min.x, cardBody.bounds.min.x) - 8 && bounds.min.x < Math.max(previous.max.x, cardBody.bounds.max.x) + 8 && bounds.max.y > Math.min(previous.min.y, cardBody.bounds.min.y) - 8 && bounds.min.y < Math.max(previous.max.y, cardBody.bounds.max.y) + 8) Sleeping.set(toy.body, false);
          }
          return changed;
        };
        const visible = () => !document.hidden && !document.querySelector('dialog[open]');
        const paint = () => {
          const ratio = Math.min(devicePixelRatio || 1, 1.5);
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, surface.width / ratio, canvasHeight);
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, surface.width / ratio, Math.max(0, floor - paintTop)); ctx.clip();
          ctx.translate(0, -paintTop);
          for (const toy of toys) if (toy.added) {
            const { body } = toy;
            if (body.bounds.max.y < paintTop - 30 || body.bounds.min.y > paintTop + canvasHeight + 30) continue;
            ctx.save();
            ctx.shadowColor = 'rgba(52, 35, 21, .28)'; ctx.shadowBlur = 9 * ratio;
            ctx.shadowOffsetX = (body.position.x - width / 2) / width * 13 * ratio;
            ctx.shadowOffsetY = 10 * ratio;
            ctx.translate(body.position.x, body.position.y); ctx.rotate(body.angle);
            ctx.drawImage(toy.sprite.canvas, -toy.offsetX, -toy.offsetY, toy.width, toy.height); ctx.restore();
          }
          ctx.restore();
        };
        const applyLayout = (next: { width: number; floor: number; size: number }) => {
          const previousWidth = width, previousFloor = floor, previousSize = size;
          width = next.width; floor = next.floor; size = next.size;
          if (!boundaries.length) {
            boundaries = [Bodies.rectangle(width / 2, floor + 50, width + 200, 100, { isStatic: true, friction: .65 }), Bodies.rectangle(-50, 0, 100, 100000, { isStatic: true }), Bodies.rectangle(width + 50, 0, 100, 100000, { isStatic: true })];
            Composite.add(engine.world, boundaries);
          } else {
            if (Math.abs(width - previousWidth) > .001) Body.scale(boundaries[0], (width + 200) / (previousWidth + 200), 1);
            Body.setPosition(boundaries[0], { x: width / 2, y: floor + 50 });
            Body.setPosition(boundaries[2], { x: width + 50, y: 0 });
          }
          if (previousWidth) for (const toy of toys) {
            const scale = size / previousSize;
            if (Math.abs(scale - 1) > .000001) {
              Body.scale(toy.body, scale, scale);
              toy.width *= scale; toy.height *= scale; toy.offsetX *= scale; toy.offsetY *= scale;
            }
            // Move the entire shared plane together, retaining pile contacts and velocities.
            Body.setPosition(toy.body, { x: toy.body.position.x / previousWidth * width, y: floor - (previousFloor - toy.body.position.y) * scale });
            Sleeping.set(toy.body, false);
          }
        };
        const rebase = () => {
          paintTop = Math.max(0, Math.min(scrollY - height, documentHeight - canvasHeight));
          surface.style.top = `${paintTop}px`;
        };
        const measure = () => {
          const nextWidth = document.documentElement.clientWidth;
          height = innerHeight;
          documentHeight = footer.getBoundingClientRect().bottom + scrollY;
          canvasHeight = Math.min(documentHeight, height * 3);
          const ratio = Math.min(devicePixelRatio || 1, 1.5);
          const pixelWidth = Math.round(nextWidth * ratio), pixelHeight = Math.round(canvasHeight * ratio);
          if (surface.width !== pixelWidth) surface.width = pixelWidth;
          if (surface.height !== pixelHeight) surface.height = pixelHeight;
          surface.style.width = `${nextWidth}px`; surface.style.height = `${canvasHeight}px`; rebase();
          const next = { width: nextWidth, floor: footer.getBoundingClientRect().top + scrollY, size: contactToySize(nextWidth) };
          const target = layout?.to || { width, floor, size };
          const changed = Math.abs(next.width - target.width) > .25 || Math.abs(next.floor - target.floor) > .25;
          if (changed) {
            if (!width || reduce.matches) { layout = null; applyLayout(next); }
            else layout = { from: { width, floor, size }, to: next, start: performance.now() };
          }
          const cardChanged = syncCard(); paint();
          return changed || cardChanged;
        };
        measure();
        const count = contactToyCount(height);
        for (let i = 0; i < count; i++) {
          const kind = artwork.toyKinds[i % artwork.toyKinds.length], variants = sprites.get(kind)!;
          const sprite = variants[Math.floor(i / artwork.toyKinds.length) % variants.length];
          const scale = size * (1 + Math.random()) / Math.max(sprite.canvas.width, sprite.canvas.height);
          const w = sprite.canvas.width * scale, h = sprite.canvas.height * scale;
          const margin = Math.min(w / 2, width * .15);
          const x = margin + Math.random() * Math.max(0, width - margin * 2);
          const hull = Vertices.hull(Vertices.create(sprite.bands.flatMap(band => [
            { x: band.left * scale, y: band.top * scale }, { x: band.right * scale, y: band.top * scale },
            { x: band.right * scale, y: band.bottom * scale }, { x: band.left * scale, y: band.bottom * scale },
          ]), Body.create({})) as Vertex[]);
          const center = Vertices.centre(hull);
          const density = { softball: .008, book: .005, kopi: .004, pig: .0065, duck: .006, leaf: .00035 }[kind];
          const plush = kind === 'pig' || kind === 'duck';
          const body = Bodies.fromVertices(0, 0, [hull], { density, restitution: kind === 'softball' ? .28 : plush ? .04 : .12, friction: plush ? .7 : .5, frictionStatic: .5, frictionAir: kind === 'leaf' ? .035 : plush ? .0015 : .004, sleepThreshold: 65, slop: .08, collisionFilter: { category: 1, mask: 1 } });
          Body.setDensity(body, density);
          const offsetX = center.x, offsetY = center.y;
          const y = Math.min(scrollY, section.getBoundingClientRect().top + scrollY) - h;
          Body.setPosition(body, { x, y });
          Body.setAngle(body, (Math.random() - .5) * .65);
          Body.setVelocity(body, { x: (Math.random() - .5) * 2.4, y: 0 });
          Body.setAngularVelocity(body, (Math.random() - .5) * .045);
          toys.push({ kind, phase: i * 2.39996, body, sprite, width: w, height: h, offsetX, offsetY, delay: 0, added: false });
        }
        // Shuffle release order and pace delays for a steady one-by-one stream.
        for (let i = toys.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [toys[i], toys[j]] = [toys[j], toys[i]];
        }
        const releaseStep = Math.max(18, Math.min(34, 2400 / Math.max(1, count - 1)));
        toys.forEach((toy, index) => { toy.delay = index * releaseStep; });
        let nextSpawn = 0;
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
          nextSpawn = toys.length;
          for (let step = 0; step < 1200; step++) Engine.update(engine, 1000 / 120);
          toys.forEach(toy => Sleeping.set(toy.body, true));
          strip.dataset.settled = 'true'; strip.dataset.spawned = String(toys.length); paint();
        };
        const tick = (now: number) => {
          frame = 0;
          if (!visible()) { last = 0; return; }
          const delta = last ? Math.min(50, now - last) : 1000 / 60; last = now;
          elapsed += delta; accumulator += delta;
          if (layout) {
            const t = Math.min(1, (now - layout.start) / 720), e = contactLayoutEase(t);
            const { from, to } = layout;
            applyLayout({ width: from.width + (to.width - from.width) * e, floor: from.floor + (to.floor - from.floor) * e, size: from.size + (to.size - from.size) * e });
            syncCard();
            if (t === 1) layout = null;
          }
          if (held) {
            const edge = held.pointA.y - scrollY;
            const target = edge < 48 ? -800 * Math.min(1, (48 - edge) / 48) : edge > height - 48 ? 800 * Math.min(1, (edge - height + 48) / 48) : 0;
            edgeVelocity += (target - edgeVelocity) * (1 - Math.exp(-delta / 140));
            if (Math.abs(edgeVelocity) > 1) { const before = scrollY; window.scrollBy({ top: edgeVelocity * delta / 1000, behavior: 'instant' }); held.pointA.y += scrollY - before; }
          }
          if (nextSpawn < toys.length && elapsed >= toys[nextSpawn].delay) {
            const toy = toys[nextSpawn++];
            Composite.add(engine.world, toy.body);
            toy.added = true;
          }
          if (restoreCard && cardBody && !toys.some(toy => toy.added && Query.collides(toy.body, [cardBody!]).length)) {
            cardBody.collisionFilter.mask = 1; restoreCard = false;
          }
          while (accumulator >= 1000 / 120) {
            if (!reduce.matches) {
              // Contacting leaves settle naturally; only unsupported leaves catch the breeze.
              const contacting = new Set<number>();
              for (const pair of engine.pairs.list) if (pair.isActive) {
                contacting.add(pair.bodyA.parent.id); contacting.add(pair.bodyB.parent.id);
              }
              for (const toy of toys) {
                const body = toy.body;
                if (toy.kind !== 'leaf' || !toy.added || body.isSleeping || held?.bodyB === body || contacting.has(body.id)) continue;
                const breeze = engine.timing.timestamp / 1000 * 2.4 + toy.phase;
                Body.applyForce(body, body.position, { x: body.mass * .00065 * Math.sin(breeze), y: -body.mass * engine.gravity.y * engine.gravity.scale * .72 });
                const target = .6 * Math.sin(breeze - .5);
                const turn = Math.atan2(Math.sin(target - body.angle), Math.cos(target - body.angle));
                Body.setAngularVelocity(body, body.angularVelocity * .93 + turn * .003);
              }
            }
            Engine.update(engine, 1000 / 120); accumulator -= 1000 / 120;
          }
          strip.dataset.spawned = String(toys.filter(toy => toy.added).length);
          paint();
          if (!held && !layout && toys.every(toy => toy.added && toy.body.isSleeping)) { strip.dataset.settled = 'true'; last = 0; return; }
          frame = requestAnimationFrame(tick);
        };
        update = () => {
          if (!visible()) { cancelAnimationFrame(frame); frame = 0; last = 0; }
          else if (!frame && strip.dataset.settled !== 'true') frame = requestAnimationFrame(tick);
        };
        let held: ReturnType<typeof Constraint.create> | null = null;
        let pointerId: number | null = null;
        const point = (event: PointerEvent) => {
          return { x: event.clientX, y: event.clientY + scrollY };
        };
        const wake = () => { delete strip.dataset.settled; update(); };
        const cardPose = () => {
          if (syncCard()) wake();
        };
        const cardFlip = (event: Event) => {
          cardTurning = Boolean((event as CustomEvent<boolean>).detail);
          if (!cardBody) return;
          if (cardTurning) {
            cardBody.collisionFilter.mask = 0; restoreCard = false;
            // Wake the supported stack, while leaving distant floor piles asleep.
            for (const toy of toys) if (toy.added && toy.body.bounds.max.x > cardBody.bounds.min.x - size * 2 && toy.body.bounds.min.x < cardBody.bounds.max.x + size * 2 && toy.body.bounds.min.y < cardBody.bounds.max.y) Sleeping.set(toy.body, false);
          } else restoreCard = cardBody.collisionFilter.mask === 0;
          wake();
        };
        section.addEventListener('cardpose', cardPose);
        section.addEventListener('cardflip', cardFlip);
        const down = (event: PointerEvent) => {
          if (event.button !== 0 || held || document.querySelector('dialog[open]') || (event.target as HTMLElement).closest('a, button, input, textarea, select, [contenteditable], .contact-card')) return;
          const p = point(event);
          const body = Query.point(toys.filter(t => t.added).map(t => t.body), p).at(-1);
          if (!body) return;
          event.preventDefault(); pointerId = event.pointerId;
          section.setPointerCapture(pointerId);
          held = Constraint.create({ pointA: p, bodyB: body, pointB: Vector.sub(p, body.position), stiffness: .18, damping: .12, length: 0 });
          Sleeping.set(body, false); Composite.add(engine.world, held);
          section.dataset.toyHeld = 'true'; wake();
          document.documentElement.dataset.toyHeld = 'true';
        };
        const move = (event: PointerEvent) => {
          if (!held || event.pointerId !== pointerId) return;
          held.pointA = point(event); wake();
        };
        const release = () => {
          if (!held) return;
          Composite.remove(engine.world, held); held = null;
          edgeVelocity = 0;
          if (pointerId !== null && section.hasPointerCapture(pointerId)) section.releasePointerCapture(pointerId);
          pointerId = null; delete section.dataset.toyHeld; wake();
          delete document.documentElement.dataset.toyHeld;
        };
        // Hit-test only painted objects; empty-space scrolling and foreground links stay native.
        const touch = (event: TouchEvent) => {
          if (document.querySelector('dialog[open]') || (event.target as HTMLElement).closest('a, button, input, textarea, select, [contenteditable], .contact-card')) return;
          const t = event.touches[0];
          if (t && Query.point(toys.filter(toy => toy.added).map(toy => toy.body), { x: t.clientX, y: t.clientY + scrollY }).length) event.preventDefault();
        };
        document.addEventListener('touchstart', touch, { passive: false });
        document.addEventListener('pointerdown', down);
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', release);
        document.addEventListener('pointercancel', release);
        section.addEventListener('lostpointercapture', release);
        window.addEventListener('blur', release);
        const scroll = () => {
          if (scrollY < paintTop + height * .25 || scrollY + height > paintTop + canvasHeight - height * .25) { rebase(); paint(); }
          update();
        };
        window.addEventListener('scroll', scroll, { passive: true });
        const resize = () => {
          const changed = measure();
          if (changed && reduce.matches) {
            for (let step = 0; step < 300; step++) Engine.update(engine, 1000 / 120);
            toys.forEach(toy => Sleeping.set(toy.body, true)); paint();
          }
          if (changed || layout) { delete strip.dataset.settled; update(); }
        };
        const motion = () => {
          if (reduce.matches) { cancelAnimationFrame(frame); frame = 0; settleImmediately(); }
        };
        const observer = new ResizeObserver(resize); observer.observe(document.body); observer.observe(section); observer.observe(card);
        window.addEventListener('resize', resize);
        reduce.addEventListener('change', motion);
        document.addEventListener('visibilitychange', update);
        strip.dataset.released = 'true'; strip.dataset.count = String(count);
        if (reduce.matches) settleImmediately(); else update();
        destroy = () => {
          section.removeEventListener('cardpose', cardPose);
          section.removeEventListener('cardflip', cardFlip);
          release();
          document.removeEventListener('touchstart', touch);
          document.removeEventListener('pointerdown', down); document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', release); document.removeEventListener('pointercancel', release);
          section.removeEventListener('lostpointercapture', release); window.removeEventListener('blur', release);
          window.removeEventListener('scroll', scroll); window.removeEventListener('resize', resize);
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
  return <><div ref={landing} className="contact-landing"/>{createPortal(<canvas ref={canvas} className="contact-finale" aria-hidden="true" />, document.body)}</>;
}

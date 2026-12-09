---
version: 1
slug: "src-roomscene-tsx"
primary_target: "src/RoomScene.tsx"
related_targets: ["src/RoomScene.css", "src/App.tsx", "tests/portfolio.spec.ts"]
---

# Interactive room

Mode: Experience. Code-led extension of the existing warm portfolio; replaces only the raster desk interaction. Typography, cream/ink/green colors, portrait and scrolling content retain the incumbent system in DESIGN.md.

WORLD: The user's supplied compact bedroom reference: standalone white overhead storage, enlarged walnut desk, raised monitor below a higher corkboard, gray wall, ergonomic mesh chair, bed and pig plush. No curtain; softball gear is wall-mounted on the right. Authored Three.js geometry with warm light; a stylized interpretation, not a photographic reconstruction.

FIRST VIEWPORT: The room spans the browser width and exactly the current visible viewport height, including navigation. Magnetic alignment captures at 75% visibility in either direction; intentional exits re-arm below 65%. Objects lead, with a quiet instruction and accessible object navigation beneath. No overlaid hotspot buttons. The monitor and contact card have visible content in the overview.

SIGNATURE INTERACTION: Camera moves to the actual object. The book lifts, its cover pivots around a spine, and a leaf turns between three factual chapters. Overview previews are depth-tested canvas textures on real meshes. Only selected content mounts semantic, world-anchored DOM surfaces; camera framing and mesh positions share anchors. Mobile frames one book page and uses projected HTML to keep touch targets accurate.

CONTENT: Reuse supplied résumé and biography, Onione/Veasna summaries, contact links and timeline. Event photo slots explicitly await personal photographs. Preserve the kopi and analytics Easter eggs. No invented results or live project demos.

BEHAVIOR: Direct object clicks, secondary keyboard object navigation, Escape to overview, page/tab/timeline arrows. Left drag rotates, right drag pans, and wheel zooms within bounds while engaged. Compact corner controls remain available. Previous/Continue and a fresh wheel gesture beyond a zoom limit exit; Escape releases overview interaction. Focused content retains native scrolling. Reduced motion snaps alignment, camera and book. Lazy-load WebGL; cap pixel density and pause offscreen. No-WebGL fallback opens existing readable details. Static GitHub Pages hosting remains supported.

VALIDATION: Desktop and mobile Chrome browser coverage includes direct monitor selection, project tabs, book pages, contacts, résumé download, timeline, kopi, reduced motion and unavailable WebGL. Production TypeScript/Vite build and cloud analytics checks are separate.

REFINEMENT: Detailed stylized curved mesh chair with 20-degree recline and paired casters; yellow slowpitch ball and horizontal black/purple/gold Flipper OG ASA bat. Smaller journal clears keyboard; 30% larger clear kopi cup sits back-right; 30% smaller contact card sits in a walnut holder. Subtle material pulses replace rings. Bottom-left camera controls include elevation; overview azimuth is ?48 degrees, elevation 5?40 degrees, distance .585?1.375 times responsive base.

Room proportion refinement: bed dimensions multiply by 1.1 width, 1.3 length and 1.5 height; desk and chair rise 50%. Wall fittings and desktop props follow the raised desk. Monitor stays at its physical anchor; focus camera uses a smooth quintic flight and adaptive field of view to clear the chair on narrow screens. Interactive materials pulse continuously and hold a steady hover highlight, with static reduced-motion feedback. Cup includes a wrapped red Ya Kun-inspired print.

Further room refinements: bed widened 50% and extended to the front floor edge; green-costumed pig has a procedural fabric bump map and fitted hood trim. Chair widened 50%. Shelf clear opening doubled, with Awards binder and Greece/Taiwan/Bali/Japan albums. Album photos remain explicit empty slots pending user-supplied assets. Corkboard stays on the wall with twelve selectable polaroid slots and scrollbar-free pan. All content surfaces persist across overview/focus and use depth-buffer compositing. Journal opens on the desk; camera travels overhead to journal and resume. Resume focus fits width and keeps a download link at upper right.

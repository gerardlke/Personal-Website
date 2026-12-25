---
name: "Gerard's portfolio"
description: "An editorial introduction, a personal 3D room, and an interactive project deck."
colors:
  paper: "#f4f1e8"
  ink: "#292d25"
  green: "#38523c"
  muted: "#626454"
  line: "#dcdccf"
  project-green: "rgb(104, 143, 120)"
  project-blue: "rgb(111, 145, 166)"
  project-passion: "color-mix(in srgb, #b29170 55%, var(--paper))"
  contact-glow: "#fff6df"
  contact-mid: "#e9e5db"
  contact-ground: "#d7d2c4"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontWeight: 400
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "12px"
    fontWeight: 400
  skills:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "clamp(8px,4.1cqw,12px)"
    lineHeight: 1.3
rounded:
  paper: "3px"
  field: "4px"
  button: "5px"
  action: "6px"
  card: "10px"
  window: "12px"
spacing:
  inline: "8px"
  control: "12px"
  card: "16px"
  reading: "24px"
components:
  button-primary:
    backgroundColor: "{colors.green}"
    textColor: "{colors.paper}"
    rounded: "{rounded.button}"
    padding: "13px 20px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "#243a2b"
  button-action:
    backgroundColor: "#e8ecdf"
    textColor: "{colors.green}"
    rounded: "{rounded.action}"
    padding: "10px 14px"
    typography: "{typography.label}"
  button-icon:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.green}"
    rounded: "50%"
    size: "44px"
  input-owner-key:
    backgroundColor: "white"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "12px"
  choice-chip:
    backgroundColor: "transparent"
    textColor: "{colors.green}"
    rounded: "{rounded.action}"
    padding: "9px 12px"
    typography: "{typography.label}"
  choice-chip-selected:
    backgroundColor: "{colors.green}"
    textColor: "{colors.paper}"
  project-card:
    backgroundColor: "color-mix(in srgb, rgb(104, 143, 120) 76%, #f4f1e8)"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "clamp(8px,5cqw,16px)"
  project-tab:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "7px 7px 0 0"
    padding: "8px 13px"
    typography: "{typography.label}"
  project-tab-selected:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
  header-navigation:
    textColor: "{colors.ink}"
  contact-card:
    backgroundColor: "#fff9e9"
    textColor: "{colors.ink}"
    rounded: "{rounded.paper}"
    padding: "0"
  leadership-station:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.display}"
---

# Design System: Gerard's portfolio

## Current scoped updates - 2026-12-18

The root [DESIGN.md](../DESIGN.md), [repository map](../index.md) and [current handover](../docs/handover.md) take precedence over older snapshots below. The project river now uses unique textured half-logs with a straight-left/contoured-right preview, two-line skills in the left copy column, phase-linked log ripples, directional duck wakes and delayed prop landing crests. Opening/return uses a cached-card lift and expansion crossfade with retained title styling and exact media framing; the old carved-title/wood-grain tunnel descriptions are historical. See [current river decisions and evidence](../docs/floating-log-refinement.md).

Leadership headings grow beyond the former fixed type ceilings on spacious windows; resting framing targets 44px normal-wide clearance and blends toward equal panoramic margins when height constrains growth. Those fallback gaps may exceed 50px. See [current leadership decisions and evidence](../docs/leadership-globe.md#wide-window-spacing-2026-12-17). This is documentation reconciliation, not a regeneration or repair of the existing design-panel JSON.

## Overview

**Creative North Star: "Gerard’s Desk"**

An editorial introduction, a personal 3D room and a floating project collection share cream paper, dark ink, muted green and local typography. Familiar personal objects carry the invitation to explore; a conventional scrolling path keeps the content directly reachable.

Depth belongs to the objects: modeled room materials, floating cards, pinned photographs and paper signs. Interface controls stay quiet beside the work. The existing portrait, room, content and surface-specific compositions remain the visual authority.

**Key Characteristics:**

- Cream paper, dark ink and muted green, with contextual project colors.
- Instrument Serif headings and DM Sans reading and control text.
- Physical objects and restrained controls with ordinary scroll access.
- Keyboard, touch, focus restoration, reduced motion and WebGL fallbacks.

This is a refresh of the established system, not a new visual direction. The frontmatter records extracted, reused values; `src/tokens.css` remains the runtime source. The existing surface decisions and dated verification records are retained below. Read [PRODUCT.md](../PRODUCT.md) for facts and [index.md](../index.md) for ownership.

## Colors

Warm paper and olive neutrals support the forest-green accent. Project and contact colors are scoped extensions, not alternate global themes.

### Primary

- **Forest green** (`green`): emphasized heading words, links, selection, focus and primary actions.

### Secondary

- **Project green** (`project-green`): Projects category foundation; runtime project-specific mixtures remain in the CSS tokens.
- **Project blue** (`project-blue`): Hackathons category foundation, with separate existing mixtures for each project.

### Tertiary

- **Almond draft** (`project-passion`): the compact Coming soon draft only; retain its existing color-mix formula.

### Neutral

- **Cream paper** (`paper`): page, reading surfaces and quiet controls.
- **Dark ink** (`ink`): headings, reading text and object outlines.
- **Olive gray** (`muted`): supporting text and inactive controls.
- **Paper divider** (`line`): fine rules and control boundaries.
- **Warm contact illumination** (`contact-glow`, `contact-mid`, `contact-ground`): the existing leadership/contact light continuity and closing physical surface.

**The Shared Foundation Rule.** Use src/tokens.css for shared colors and fonts; keep material colors and lighting local to their surface.

Sidecar tonal ramps are generated panel swatches, not a new application palette. Room lighting, globe water/moss, photographs and project media retain their own material colors.

## Typography

Instrument Serif supplies the expressive heading voice; DM Sans carries reading and controls. Both are bundled locally. Georgia italic differentiates project skills. Monospace is limited to addresses, technical values and keyboard hints.

- **Introduction display:** fluid `clamp(44px, 5vw + 1.2vh, 110px)` with (1.06) line height; later introduction overrides are authoritative.
- **Section headings:** fluid (42–63px) in ordinary sections, with viewport-aware project and leadership variants.
- **Body:** the global body role in frontmatter; actual surface copy ranges with available space and reading task. Paragraph measure is capped at (70ch) globally and (65ch) in project overview copy.
- **Controls:** compact DM Sans labels with visible focus and distinct selected states; project tabs and actions use the label role.
- **Card skills:** the `skills` role uses container-relative sizing so text remains inside each moving card.

**The Reading Hierarchy Rule.** Use Instrument Serif for headings, DM Sans for reading and controls, and Georgia italic for project skills.

## Layout

The introduction, full-width 3D room and floating project collection retain distinct compositions in that order. Ordinary reading containers use `min(1180px, 88%)`. Projects and leadership use exactly (100dvh); ordinary text sections can grow when reading needs more room. Contact centers a paper card and allows short-screen growth.

Spacing is contextual, not a rigid global grid. The frontmatter names observed recurring control, card and reading steps. Intro dimensions are fluid; project cards use container queries; the room camera frames its actual surfaces. Breakpoints vary by owner: project evidence reflows at (900px), project/globe phone controls change at (600px), shared header/legacy layouts at (640px), and contact card composition at (740px). Preserve later CSS overrides.

The section rail and standard scrolling remain available beside object exploration. Do not apply room camera state to hash dialogs or ordinary section navigation. Leadership keeps its scroll pose and measured trail clearance; its current phone sign/globe fit is described in the retained surface guidance below.

## Elevation & Depth

**The Physical Depth Rule.** Shadows explain a physical overlap, lifted object or paper layer; they are not a default frame around prose.

- **Floating project at rest:** `0 10px 22px #292d2515`; hover/focus and dragging have distinct larger shadows in `project-showcase.css`.
- **Project window:** `0 16px 38px #292d251a, 0 2px 5px #292d2512`; full-screen and monitor variants deliberately remove this outer shell shadow.
- **Contact paper:** a dedicated `.contact-card-shadow` layer behind `.contact-card-turntable`, driven by the leadership sun orbiting above `#contact` (`--contact-sun-x`, always-positive overhead `--contact-sun-y` in `0.50–1.20`) with clearer warm-umber contrast (`0.42` opacity, `10px` blur at rest) so lighting always comes from above and the shadow shifts, foreshortens, shears, and softens per frame during flips, paired with a fine contact rim on each face.
- **Leadership sign:** `8px 20px 38px #29322440`, with ropes and inset paper border local to this object.

Room and globe shadows come from their Three.js lighting. The globe aircraft shares the globe sun and normal depth buffer. The contact toys use an authored 2D lighting treatment. These mechanisms are different and must not be presented as one universal CSS effect.

## Shapes

Corners follow the object: nearly square paper, modestly rounded controls, rounded project cards and circular icon controls. The frontmatter records observed radii rather than imposing one radius on every surface. Card artwork stays square inside its rounded outer card. Full-screen project views and monitor frames remove outer rounding where they meet the viewport or physical screen. The portrait, globe, pool rings and room silhouettes retain their established geometry.

## Components

These are existing patterns extracted from the effective CSS and React owners. Sidecar snippets are isolated visual previews; behavior, navigation and accessibility remain in the source components.

### Buttons

Primary actions use forest green, cream text, the `button` radius, (13px 20px) padding and a (44px) minimum height. Hover darkens the surface and adds its existing soft shadow. Quiet text actions stay unboxed and underline on hover. Sandbox actions use the `action` radius, a fine divider border and (10px 14px) padding; hover uses the existing pale-green fill. The shared active treatment moves buttons down (1px), with component-specific transforms and the rail thumb centering override preserved.

Circular icon controls use a (44px) target, paper background and green SVG icon. Disabled global buttons dim to (.35); project controls use (.45). Global focus is a (3px) green outline with (5px) offset, with intentional (2px) inset project and globe variants.

### Inputs / Fields

The analytics owner-key field uses a white surface, fine olive border, `field` radius and (12px) padding. Its label and password semantics remain in the form; the panel preview contains no credential. Sandbox selects use a paper surface and (44px) minimum height. Do not invent an error component: preserve existing inline status/error copy and disabled behavior where implemented.

### Chips

Sandbox choices are real buttons with `aria-pressed`, green text, a fine divider border, `action` radius and (9px 12px) padding. Selected choices invert to green with cream text; unselected hover gets a pale-green fill. Static project tags remain informational and must not acquire button semantics.

### Cards / Containers

Project cards retain their category color, card radius, serif heading, DM Sans summary and ruled Georgia-italic skills footer. Effective padding is container-relative `clamp(8px,5cqw,16px)`, with a smaller-card override below (160px). Hover/focus, drag, seam copies and full-screen expansion stay owned by the existing project components. The panel sample shows a single visual face and does not simulate those behaviors.

The standalone contact card has a forest-green identity band, matte cream details, a right-hand circular portrait, the `paper` radius and a warm structural shadow. It keeps a (1.75:1) minimum shape on narrow cards and fits content on wider cards, up to (590px) width; its band and body own their container-relative padding. Full addresses are stacked beside existing SVG icons; the résumé sits below a fine rule. The room/dialog variant retains its prior layout. Links remain accessible controls; reduced motion suppresses planar card tilt and resize transitions.

### Navigation

Header navigation uses compact DM Sans links, (44px) minimum height and a left-origin underline. The side rail uses visible SVG arrows, dots, an elongated current marker and a draggable keyboard-accessible slider. It blends with paper or the room at rest and reveals context on expansion. Preserve the room/paper themes and measured thumb centering; the small visible marks do not define the hit target.

Project tabs use rounded top corners, (8px 13px) padding and (44px) minimum height. The selected tab uses paper and ink; hover changes surface and text. Preserve tablist/panel associations, roving focus and Left/Right/Home/End behavior. Monitor and full-screen variants retain their later surface-specific overrides.

### Leadership trail, globe and sign

Station labels are unboxed Instrument Serif beside concentric on-path marks. They rest at (.75) opacity; selection enlarges labels to (1.1x), restores full opacity and grows the marks. Hover/focus/selection draw the left-origin underline. Each station remains a semantic button; globe movement does not silently change its explicit destination.

The globe is a separate interactive scene, with direct rotation, keyboard and photo-browser alternatives. Photographs open the existing nonmodal paper sign with Close/Escape and focus restoration. The aircraft, terrain, lighting and responsive framing remain code-rendered; the panel station snippet is not a substitute scene.

Leadership rendering refinement (2026-12-12): retain the detailed terrain, instanced moss, analytic water material and 2048px shadows. Reuse the color/shadow result when world, aircraft, camera and lighting are unchanged; the flight clock continues during ground stops. Sun direction is sampled at second precision while animating and on the existing minute refresh while asleep. Aircraft ellipsoids use 16×12 segments at their small display size. The linked trail paints once per shared flight sample and reuses parked geometry until layout or lighting changes. These are rendering-cost changes, preserving the established composition, controls and flight timing.

Leadership plane speech bubble & photo inspection (2026-12-15):
- **Idle prompt bubble (`src/leadershipSpeechBubble.ts`):** the standalone bottom instruction line is replaced visually by a compact 3D clay white oval speech bubble with a short, straight triangular tail and regular `400` `DM Sans` copy that casts a real sun-aligned shadow onto the globe, tracks the aircraft's cockpit with clean clearance (`1.44×` base standoff), and scales proportionally with the plane across viewport sizes (`#lg-instructions` remains `.sr-only` for screen readers). On spawn, it randomly chooses the left or right side of the aircraft as long as that side is not blocked by the globe or viewport edge; while visible, if the active side becomes blocked by the globe while the opposite side is clear, it plays its cartoonish pop-down and immediately pops back up on the clear side (instant switch under reduced motion). When the aircraft rotates toward the bubble, it smoothly shifts aside to prevent overlap and glides back closer once clear. It pops up with a cartoonish squash-and-stretch spring on first arrival to `#leadership` and again after 15 seconds of inactivity while the globe is in view and not inspecting a photo, staying visible until the visitor clicks/taps/presses a key or scrolls away (moving the mouse has no effect). The bubble follows the plane in real 3D space with radial normal lift so it clears the front curvature and smoothly disappears behind the globe's depth buffer without teleporting; settled states reuse the parked globe frame.
- **Tagline wall reveal (`src/LeadershipGlobe.tsx`, `src/LeadershipGlobe.css`):** `"People. Process. Product."` starts hidden behind an invisible vertical clipping wall beside `"My Leadership Journey"`. On first arrival to `#leadership` and when unselecting a photo, a `3px` forest-green vertical line (slightly taller than the heading) loads top-to-bottom, each word pops out in order (`People.` → `Process.` → `Product.`) with a cartoonish squash-and-stretch spring, and the line then unloads bottom-to-top. Selecting a photo reverses the sequence as the print expands (line loads top-to-bottom, each word puffs and pops back behind the wall in order, line unloads bottom-to-top). Reduced motion toggles visibility cleanly without springs or line animation.
- **Wide-turn spherical flight paths (`src/leadershipFlightPath.ts`, `src/leadershipJourney.ts`, `src/leadershipGlobeScene.ts`):** routes use a spherical Dubins-style wide turning circle (`0.44` rad turning radius, ~3× wingspan) rolling out onto a tangent great circle with exact arc-length parameterization. Midair direction changes preserve steady cruise speed throughout the turn before smoothly decelerating into the landing flare.
- **Photo inspection choreography & story speech bubble (`src/leadershipGlobeScene.ts`, `src/LeadershipGlobe.tsx`, `src/LeadershipGlobe.css`):** selecting a photograph launches its 3D pushpin out and offscreen (`460ms`) as the globe rotates, then detaches, flattens from curved to flat, and expands the photograph straight to the user's view (`220–960ms`) in the open space beside the trail (keeping the globe and aircraft clearly visible). While selected, the aircraft immediately flies to and stays parked at that photo's continent until unselected. Replacing the museum rope sign, the photograph description appears in a larger, squarish clay-white SVG speech bubble (`fit-content` with tight padding) that pops out of the aircraft's direction with a cartoonish spring, dynamically chooses the best available empty space around the expanded photo/trail/heading, adapts its width and shape to that space, and aims a crisp triangular tail at the aircraft's live projected cockpit. Unselecting pops the speech bubble down, smoothly floats and re-curls the photograph back onto the globe (`640ms`), and flies the pin back in along a soft, slower ease-out landing (`460–1240ms`) to re-pin the print (instant under reduced motion; fallback mode keeps the squarish bubble with the print inside).

### Dialogs, motion and fallbacks

Project expansion uses (520ms) opening and (380ms) closing travel; routine CSS state changes commonly use (180ms). Leadership selection emphasis uses (550ms) easing. Preserve purposeful surface-specific motion and its interruption/cleanup paths. Reduced motion is implemented per component, not through a claim that every animation is already covered.

Keep focus restoration, native scrolling, monitor/standalone project parity, WebGL failure content and résumé download/transcript. The remaining gaps are recorded below, including the room's root-relative résumé URL. Portrait/cursor reduced-motion changes have targeted coverage; a full accessibility and text-zoom audit remains outstanding.

## Do's and Don'ts

### Do

- Do preserve the introduction, room and project deck in their established order.
- Do use the existing SVG icon set and local fonts.
- Do preserve keyboard access, focus restoration, touch, reduced motion and fallback reading paths.
- Do keep project colors and physical materials scoped to their own surfaces.
- Do distinguish current implementation from intended standards and known gaps.

### Don't

- Don’t invent project outcomes, personal imagery, audience counts or live product behavior.
- Don’t replace the personal room with a generic workspace or its object views with generic side panels.
- Don’t add generic emoji decoration, gradient text or decorative badges.
- Don’t apply desktop fixed dimensions to phone reading surfaces.
- Don’t treat panel snippets as a replacement for React behavior, GPU scenes or their accessibility logic.

# Existing surface decisions and implementation history

## Contact refinement — 2026-12-12

Current follow-up (2026-12-14):
- **Header user symbol:** `.header-contact-front` uses flex centering with `left: 0` alignment on `.header-contact-back`, a `0.65px` cream disc inset (`::before`), and a `0.7px` inset hairline (`box-shadow: inset 0 0 0 0.7px var(--green)` on `::after`) so the top-to-bottom loading border stays thin, crisp, and symmetrically centered on both sides of `CircleUserRound`.
- **Inline intro spacing:** When the introduction copy and portrait sit side by side (`>= 1041px`, plus short landscape `>= 741px` & `<= 500px` tall), `.intro-copy` shifts slightly left (`margin-left`/`margin-right` scaling with `--fluid-vw`) to widen breathing room between the copy and portrait/bubbles while keeping the portrait anchored and leaving stacked narrow layouts (`<= 1040px`) unchanged.
- **15% inter-section buffers:** `SectionBuffer.tsx` inserts five `15 * --fluid-vh` (`15dvh`) `aria-hidden` solid cream-paper (`var(--paper)`) spacers between every adjacent pair of the six sections (`home-room`, `room-projects`, `projects-about`, `about-leadership`, `leadership-contact`), with no drawn divider lines or color-transition gradients so the 3D room and every other section meet clean solid paper breathing space (reserving room for future transition designs). `useRoomMagnet` clears adjacent buffers when exiting the room.
- **Contact section balance:** On wide and short-landscape viewports (`>= 781px`, or `>= 640px` when `<= 540px` tall), `#contact .contact-content` aligns an enlarged `Let's connect!` heading (`38px–116px`, `1.7×` prior max with unchanged `38px` minimum, paired with its tagline stacked directly underneath and flowing naturally onto one line whenever space permits without a forced break before "or even a hello!") on the left of the same horizontal row as the slightly slimmer right-shifted business card (up to `515px` wide, slightly larger circular portrait `calc(23cqw + max(0px, 16cqw - 45px))`, tighter portrait-to-details clearance, and `33%` tighter wide-card contact-mode row spacing `min(2.68cqw, 16px)`), separated by doubled spacing (`--contact-col-gap: 48px–144px` wide, `40px–88px` short landscape; `row-gap: 40px–80px` stacked) and optically centered as one balanced pair with `720ms cubic-bezier(.65, 0, .35, 1)` resize transitions. Narrow portrait screens stack the centered enlarged heading, tagline, and card vertically above the footer. Falling finale objects release from random horizontal positions along the top of `#contact` in Fisher-Yates shuffled order, strictly one-by-one in a steady continuous stream (`18–34ms` cadence).
- **Leadership globe without background wall shadow (2026-12-14):** Removed the Three.js shadow-receiving wall plane behind the leadership globe in `src/leadershipGlobeScene.ts` so the globe floats cleanly on the section surface while retaining its own Three.js sun lighting and self-shadows across terrain, photographs, pushpins, and the aircraft.
- **Contact lighting & stronger sun-cast flip shadow (2026-12-14):** Restored the neutral cream/stone `#contact` background (`var(--paper)` → `var(--contact-mid)` → `var(--contact-ground)`) and removed the `#contact::before` amber/orange radial tint behind `Let's connect!` so the heading sits on clean neutral paper. Retained `leadershipSun()` in `ContactPresentation.tsx` (`--contact-light-x`, `--contact-sun-x`, `--contact-sun-y`, `--contact-sun-x-abs`), mapping vertical elevation to `0.85 + 0.35 * sun.y` (`0.50–1.20`) so light on the card always arrives from above across all 24 hours, along with the clearer `.contact-card-shadow` layer (`0.42` opacity, `10px` blur at rest) that shifts, foreshortens, shears, and softens per frame as the card flips. When on screen, `ContactBusinessCard.tsx` also auto-flips every 20 seconds of user inactivity (pausing on hover, focus, hidden tab, open dialog, or reduced motion, without stealing focus).
- **Viscous scroll & immediate damping (2026-12-15):** Added `src/useViscousScroll.ts` (mounted in `App.tsx`) for wheel scrolling with stronger viscous friction inside a section (`0.56×` gain) that lightens between sections (`0.92×` gain), tightly capped lead distance, and high viscous damping (`24/s` active, `36/s` after `55ms` idle) so the viewport stops almost immediately on finger lift with no floaty momentum while yielding to `event.defaultPrevented` (3D room camera/board), inner scrollable panes, dialogs, touch, keyboard, and reduced motion. Updated `sectionEase` (`1 - (1 - t)^3.2`), magnet durations (`460ms` reading/room, `420ms` projects), and `scrollSettled` delay (`130ms`) for crisp, grounded alignment.
- **Project showcase half-log refinement (2026-12-15):**
  - Unified all floating `#projects` cards (`Projects`, `Hackathons`, and `Passion`) into procedurally generated, per-load randomized **floating half-logs** (historical implementation removed on 2026-12-25, superseded by `src/RiverCardContent.tsx`) on the existing cream-paper `#projects` background (no blue water fill), sized by category (`half-log-large`, `half-log-medium`, `half-log-mini`).
  - Each half-log pairs a clean, luminous flat split-heartwood top face (`#faf4e9` → `#e5d4ba`) with a deep, rounded 3D cylindrical bark underside (`rimPath` + lower shaded `bellyPath`, warm sun-bleached cedar/oak gradient `#c4a47e` → `#523c27`), curved longitudinal bark ridges, sapwood perimeter beveling, fine weathered edge fibers, rounded organic log ends (with occasional upturned branch snags), and outer-edge moss cushions.
  - Interior layout (`spec.layout`) is dynamically derived per log from its actual `topYAt`, `botYAt`, and `rightEndPoint` curves so metadata, burnt-in `Instrument Serif` title (`.driftwood-burnt-title`), `<...>`-underlined `DM Sans` summary (switching cleanly to `shortSummary` below `335px` card width), and centered italic Georgia skills footer stay mathematically contained inside the flat heartwood with zero overflow at every viewport size.
  - Replaced rigid rectangular/circular project thumbnails with a **dynamic wood-contoured artwork bay**: each log generates its own `clipPathUnits="objectBoundingBox"` SVG mask (`artClipPathNorm`) and matching routed wood-inlay recess border (`artFramePath`) that follows that specific log's curved upper rim, rounded right end, and lower chord with even cream-wood padding, maximizing interior space across desktop, tablet, and mobile.
  - Upgraded `src/poolPhysics.ts`, `src/PoolRipples.ts`, and `src/FloatingProjectCards.tsx` to use each log's outer bark convex hull for full log-to-log collisions (`0.56` heavy buoyant rebound, off-center rotational torque, viscous water drag) and dynamic smooth Bézier contour-propagating water ripples (ambient floating, pickup, drop splash, and bump waves). Holding a half-log (`>= 150ms` or dragging) lifts it above the pool (`z-index: 45`, elevated shadow); releasing drops it back into the water with progressive non-teleporting settling (`settling = 0.85`), a buoyant plunge-and-bob (`--drop-scale`, `--drop-y`), and log-on-log recoil impulses.
  - Clicking a project half-log triggers a movie-style transition (`src/ProjectsDeck.tsx`): the exact clicked log glides to viewport center (`0–45%`), then zooms straight through the wood grain (`45–100%`, `scale(1.24 → 11.5)` with soft depth blur) to reveal `.project-modal`. Closing via button or `Escape` plays the reverse zoom-out and returns the log to its live pool pose before restoring focus (reduced motion switches cleanly without zoom motion).
- **Project showcase cleanup, floating card hierarchy & duck/buoy stacking (2026-12-14):**
  - Cleaned up `src/content.ts` by removing redundant `className` and `type` fields, introducing explicit `category` (`'Projects' | 'Hackathons'`), editable `skills: string[]`, and `imageFocus: { x, y, zoom }` focal crops, and fixing invalid `onione` references (`OnionSandbox` in `src/ProjectSandboxes.tsx`, `project_${projects[index].id}` in `src/Experiences.tsx`).
  - Rewrote card `summary` lines into friendly, product-pitch one-liners (fuller for `Projects`, crisper for `Hackathons`) with inline `<...>` angle-bracket markers parsed directly into `.project-keyword` underlines in `FloatingProjectCards.tsx`.
  - Floating card titles stay on a single line (`white-space: nowrap`) until cards narrow below `192px`, transitioning smoothly as cards resize. Large cards keep the full rectangular artwork with focal `object-fit: cover` zoom (`--art-focus-x`, `--art-focus-y`, `--art-zoom`); compact cards (`<= 228px` wide or `<= 268px` tall) transition the artwork into a right-hand circular portrait beside the summary, echoing the contact card.
  - Pool ducks and lifebuoys scale their pair count dynamically with viewport width (`clamp(round((w + 60) / 295), 1, 8)`: 1 each at 375px, 3 each at 720–768px, 5 each at 1440px, up to 8 each on ultrawide), scale min/max sizes with viewport height with a random per-prop size in `[min, max]`, and apply stronger same-type spacing penalties during random seeding to reduce clutter.
  - Dropping a duck onto a lifebuoy perches the duck on top (`data-stacked="top"` above `data-stacked="base"` with subtle lift/shadow and combined mass); dropping a lifebuoy onto a duck hangs the buoy around the duck's neck (`data-collar="true"`, centered at `+16%` of duck height) with a `pointer-events: none` clipped green-head/beak overlay (`.duck-collar-head`) poking up through the ring. Both move together until the top item is clicked and dragged away.

Prior follow-up (2026-12-13): use the supplied business-card reference with a forest-green identity band, cream details and Gerard's existing portrait overlapping the band on the right. Narrow cards retain a 1.75:1 minimum shape; wider cards use intrinsic content height and may have a flatter ratio. Minimum heading/role/detail/action/tagline type is 20% larger than the prior minimum; the full role stays on one line. Contact addresses, résumé access, matte surface and planar left/right tilt remain. Copy email is absent from this standalone card; the room/dialog variant retains its existing controls. The smaller touch targets are a deliberate compact-card tradeoff; full text-zoom auditing remains outstanding.

Two-sided follow-up: the portrait center lies exactly on the green/cream boundary. Its diameter stays 60px on a 300px card and grows to about 156px on the widest card. Front-face top/bottom detail padding is 2.25cqw (about 13px wide), roughly 75% below the previous centered whitespace. Larger cards now halve the surplus gaps between contact rows while retaining the résumé near the bottom. The “Good conversations…” line is centered on a green reverse in 18–35px serif type. Both faces remain mounted throughout a directional 180-degree turn. The turn now lasts 1480ms with a front-loaded quintic ease and long, slow landing, slight lift and soft shadows. Repeated clicks retarget the current angle/lift. Both sides retain planar hover tilt. During animated turns the card collider stops blocking toys and wakes its supported stack; collisions return after landing once intersecting objects clear. Links retain native actions. Enter/Space and arrow keys flip; focus stays on the outer group and the hidden face is inert/aria-hidden. Reduced motion switches faces immediately. Short windows keep the section invitation on the right, breaking before “or” on narrower layouts. Front-face minimum type retains the preceding 20% increase; the reverse has its own display scale.

Contact lighting refinement (2026-12-13): Leadership and Contact meet on the same cream paper at their boundary. Contact uses a neutral cream/stone surface with a localized amber pool around the card, rather than a full yellow/brown wash. `ContactPresentation.tsx` reuses `leadershipSun()` for the lamp's horizontal position and the opposing card-shadow offset; it stays overhead and warm at every hour. Both card faces receive a restrained warm highlight. This is CSS surface lighting, separate from the globe's Three.js light and the toys' captured artwork. Minute/resume updates ease over 1800ms; reduced motion is immediate.

The Contact Experience surface retains warm illumination, its heading and local fonts. Card width is constrained by both window width and available height, from 300px to 590px within the content container. Address rows use destinations from `content.ts`; the résumé action reads “Get a copy of my resume!” without an arrow. The upper reservation/gap is reduced 20%, the lower reservation 15%, and the stacked section tagline margin 50%. Width, padding and type ease with 720ms slow-in/slow-out timing. Reduced motion applies layout directly and keeps the card still.

Toy size depends only on width: the largest base remains 49.5px, with 1–2x variation; the narrow-window baseline is another 20% smaller. The one-time spawn count depends only on height, ranging from 24 at 400px to 128 at 1100px (twice the former cap). Release still sweeps left to right over one second after reaching the bottom. Every toy has one smooth convex silhouette hull and shares the same collision category, drawing plane and document coordinates. Thin compound strips are removed to prevent edge catching. A three-viewport canvas in a body portal scrolls natively, rebasing at overscan boundaries; resting bodies do not need scroll-frame repainting. Real width/floor changes ease the existing world over 720ms instead of rebuilding/reseeding it. Card-only changes update its collider and wake nearby contacts without resizing the toys. Pickup/throw, eased edge scrolling, material mass, low plush rebound, leaf flutter and reduced-motion placement remain. Hidden tabs/dialogs suspend simulation. The shared room/dialog card is unchanged.

Leaves vary in blade proportions and green/olive/gold color; veins and blade share their transform, fixing one-sided occlusion. Unsupported leaves catch a phased sideways breeze, receive partial aerodynamic lift and rock gently; contacts, pickup and reduced motion suspend those forces so piles can settle. Pig and duck plushies have substantially greater density, lower air drag, more friction and very low rebound. Books vary forest, slate and clay covers. Softballs retain varied red seams and restrained dirt marks but return to unlit matte color without directional surface shading. These are authored code miniatures, not photographs; sprites are captured once and GPU resources disposed. The optional no-WebGL Canvas fallback remains simpler than the rendered miniatures. This entry supersedes older contact sizing, pitch, Copy email, shaded-ball, section-bounded canvas and Toss-control descriptions below. Verification is recorded in the contact notes linked from `index.md`.

## Responsive page refinement — 2026-12-11

The direct reading path now has six sections: introduction, room, projects, about, leadership and contact. Softball copy is reserved for a future fun-fact feature in `PRODUCT.md`; the room and `#desk/softball` retain the full story. The active rail thumb reveals its section number and description on hover/focus, matching the inactive stops.

All sections align after a scroll pause at 75% viewport coverage, with interruption and ordinary scrolling preserved. Tall reading sections align only near their nearest edge; their interiors remain free to read. Introduction and reading sections can grow on short windows or at text zoom. Projects scale cards to available height; leadership retains its viewport scene and gives its bottom note clear space. Contact reserves footer/control space and uses an explicit single grid column. Resize typography and spacing ease over 480ms using measured viewport units; physical scenes retain their existing interpolation. The lazy room reserves its viewport height and portfolio join before loading. Reduced motion suppresses these transitions.

Accepted scroll/performance update (2026-12-12): shared capture uses 75% of the whole visible window. Alignment is 25% longer (875ms reading/rail/room, 750ms projects), with half the distance covered in the first 35% of the clock and a longer 65% deceleration tail. Portrait bubbles and duck labels belong to their sections and follow native scrolling. Settled/offscreen animation work sleeps; the globe uses native density up to 1.5x. Keep terrain, materials, interactions and responsive resize easing. See `docs/responsive-refinement.md` for measured overhead and verification limits; this update supersedes earlier capture/timing descriptions below.

Capture reliability follow-up (2026-12-12): every magnet subscribes to one input-settled scheduler. Trailing wheel events, pointer/touch/key release and completed navigation recheck current geometry after the pause; elapsed suppression windows no longer leave the page unaligned. Escape releases alignment until fresh input or a changed scroll position. Capture remains 75%, tall interiors remain free to read, and the longer easing is unchanged. Animation optimizations skip unchanged DOM writes, cache collision properties per frame and batch the same ripple paths rather than reducing effects or changing the composition.

Tall-section exception (2026-12-12): when a section is taller than the viewport and covers its full height, automatic capture and resize anchoring leave the current reading position alone, including just inside either edge. Capture still applies at 75% when a neighbouring section is visible. Explicit section navigation remains available. A two-pixel height tolerance avoids treating fractional viewport rounding as genuinely tall content.

See [responsive refinement notes](../docs/responsive-refinement.md) for ownership, implementation boundaries and verification evidence. These decisions supersede older references to a standalone softball section, asymmetric entry/exit thresholds, navigation grace periods and shorter alignment durations below.

The following pre-existing guidance is retained for context and exact surface behavior. Dated entries are historical evidence; current code and the latest accepted decisions take precedence over superseded implementation details. This documentation refresh changes no application behavior. The 2026-12-09 extraction checked shared tokens, effective stylesheet overrides and React control semantics; all ten isolated panel previews were inspected at 1100px and 375px without page errors or horizontal overflow. Token references and schema-v2 metadata were validated. These previews do not establish application behavior or physical-device performance.


Read [PRODUCT.md](../PRODUCT.md) for product facts and [index.md](../index.md) for file ownership. This document describes the direction to preserve and standards for future changes. It does not claim every standard is already implemented.

The first three parts are the introduction, the room, and projects, in that order. They establish a person, invite exploration, and show the work. Preserve their distinct compositions: editorial text and portrait; a full-width physical room; a floating collection of coloured project cards. Later sections are About, Leadership and Contact; the softball sentence is part of Leadership, and résumé access is available through the room and contact card.

## Shared visual language

- Use cream paper, dark ink, muted green, walnut, and quiet material textures. Keep project artwork and room materials local to their contexts.
- Instrument Serif carries headings and brief italic emphasis. DM Sans carries prose and controls. Use monospace for addresses, technical values, and keyboard hints. Fonts are bundled locally.
- Use `src/tokens.css` for shared colors and font families. Avoid a competing palette or token file.
- Use hierarchy, alignment, and space before adding containers. Shadows explain overlapping cards and physical depth; they should not surround every paragraph.
- Write direct, factual copy: what the project does and Gerard's contribution. Avoid promotional claims, invented results, and decorative technical jargon.
- Use the existing Lucide SVG set for interface icons. Do not add emoji decoration, generic sparkles, gradients, or badges to make a section feel finished.

## Part 1: Introduction

**Purpose:** Make Gerard's name, AI/backend direction, and personal character clear before asking the visitor to interact.

Keep the large serif heading, green italic emphasis, short role line, and original circular portrait. Preserve the spacious desktop split between text and portrait. The portrait's crop can change with layout; the supplied photograph itself stays unaltered.

The floating conversation bubbles belong to the portrait. Their orbit, drag response, and separation are part of the existing direction. They remain secondary to the heading and face: keep them clear of navigation, essential text, and the route into the room. Their text should be brief enough to read without manipulating them. Interaction must not be required to learn who Gerard is.

Intro sizing is fluid through the variables in `styles.css`. Preserve heading/body/control hierarchy rather than shrinking every element equally. On narrow screens, reflow text and portrait so neither competes for width. Allow content to grow beyond a viewport when text zoom or a short screen requires it.

The header and section rail provide orientation. Keep a clear invitation into the room and a direct path to the portfolio. The custom cursor is a desktop enhancement; controls must remain identifiable with native pointer, touch, and keyboard input.

## Part 2: Interactive room

**Purpose:** Let visitors explore Gerard's interests through recognizable personal objects while retaining an ordinary route to the content.

Preserve the modeled bedroom: gray wall, white overhead shelf, raised walnut desk and monitor, corkboard, curved mesh chair, bed with green-costumed pig, wall-mounted softball gear, journal, résumé, contact card, and iced kopi. The shelf includes Awards and Greece/Taiwan/Bali/Japan albums. These details make the space personal. Do not replace the room with a generic workspace illustration.

The room spans the viewport width and uses its live visible height. Navigation stays quiet and reachable. Select objects directly in the scene; secondary object controls provide a discoverable keyboard and touch route. Do not put persistent hotspot pills over the objects.

Selection moves the camera toward the actual object. Keep reading surfaces attached to their physical positions: projects on the monitor, contact details in the card holder, journal on the desk, and résumé on paper. Preserve overhead framing for journal and résumé, native text clarity at rest, and the saved overview pose on return. A generic side drawer would break this interaction.

Keep light and dark lighting local to the room. Paper surfaces retain readable contrast in either setting. The clock and automatic lighting follow the visitor's device time; manual lighting changes must not reset the camera or selected content.

Interaction requirements:

- Magnetic capture currently begins at 75% visibility and re-arms below 65% after release. Preserve deliberate exits and interruption of alignment.
- Rotation, pan, and zoom stay bounded. A fresh wheel gesture at a zoom limit can leave the room; text and paper scrolling retain native behavior.
- Escape returns from focused content; on a zoomed corkboard it first restores the whole board. Restore focus to the relevant object control.
- Camera travel and object motion need immediate reduced-motion equivalents. Material feedback becomes static under reduced motion.
- Fit reading surfaces to the available screen. Reflow content rather than scaling text into illegibility. Account for camera controls, top controls, and object navigation.
- Maintain the WebGL fallback, résumé transcript, original PDF download, and ordinary scrollable sections. Travel and timeline photos remain honest placeholders until supplied.

`RoomScene.tsx` owns composition and anchors, `RoomCamera.tsx` owns framing and travel, and `useRoomMagnet.ts` owns scroll capture. The room brief in `.impeccable/surfaces/src-roomscene-tsx.md` provides historical detail; current code supplies exact geometry.

## Part 3: Projects

> Historical collection snapshot. Current half-log geometry, copy/media layout, transition, water behavior and focus return are specified in [the river refinement](../docs/floating-log-refinement.md); the root [DESIGN.md](../DESIGN.md) is authoritative.

**Purpose:** Let the work lead: six short project introductions and one Passion draft invite visitors into the evidence and interactive examples.

The standalone section is a floating collection, inspired by the supplied Ask Phill card references. A compressed, gently angled pile unfolds once on entering view. The cards use Instrument Serif headings, DM Sans summaries and Georgia italic skill lists, with rounded corners and category-specific green, blue and almond variations, defined in tokens.css. Each carries a title, a short factual summary, repository imagery, and a top-right recorded year and a ruled skills footer; Veasna uses a clearly labelled clinic-workflow diagram because no screenshot is supplied.

The card field is a full-window horizontal loop. Seven independent card bodies start in a compressed pile, then spread into an irregular arrangement with room between them horizontally and vertically. Responsive initial positions seed the layout; pairwise separation then changes positions freely rather than enforcing rows or slots. Narrow screens allow closer packing to retain legible content.

Each card drifts right-to-left at a slightly different slow speed, with independent vertical drift, bobbing and rotation. The horizontal distance calculation wraps at the window edges, so cards also repel neighbours across that seam. A card crossing an edge is painted one exact window-width away on the opposite side with the same dimensions, rotation and hover scale. These edge continuations are pointer-interactive but excluded from the accessibility tree and tab order; the six projects remain keyboard reachable, with a seventh movable Passion draft and six additional object controls. Their full-screen view opens from the clicked continuation and restores focus to the main card.

Dragging or using arrow keys changes a card's persistent location. Nearby cards make room; release does not swap slots or pull the card back home. Hover holds a card for up to five seconds and resets on tab visibility changes or window blur; keyboard focus holds it for accessible reading, with slight scale feedback. Motion pauses offscreen, while the tab is hidden and while a project is open. Reduced motion uses a static arrangement with direct manual repositioning. Corner controls, bottom opening cues and the footer instruction are absent.

Each card expands from its own bounds into a true viewport-sized project view with the same background colour. Overview, video and sandbox views remain shared with the room monitor. Escape closes the view, keyboard focus stays inside while open, and focus returns to the selected card. The room keeps its existing picker and monitor sizing.

Content and control standards:

- Distinguish real recordings, local interactive simulations, and live products. The video pane states that recordings are unavailable; sandboxes use explicitly labelled sample data and local React state. Neither proves production functionality.
- Show purpose and Gerard's actual contribution before optional technical detail. Do not invent architecture, guarantees, audience counts, or results.
- Use SVG icons or simple letter marks for project identity and note categories. Avoid emoji avatars and unexplained decorative counts in future refinements.
- Give tabs full keyboard behavior, visible selected states, and associated panels. Keep every project reachable by keyboard, including cards partially overlapped in the collection.
- Project selection is manual; there is no inactivity timer to interrupt reading.
- Label inputs and progress controls. Pointer actions need keyboard equivalents, including seeking and expanding.

## Type, spacing, and accessibility

The main content container is `min(1180px, 88%)`; the room is full width. Preserve shared alignment across text sections. Intro sizing has later overrides in `styles.css`, and `projects-deck.css` also styles the intro and navigation. Read the effective cascade before changing dimensions.

Use roughly 45–70 characters per line for prose, line height around 1.5–1.8, and enough separation to distinguish headings, dates, and descriptions. Do not shrink essential instructions to preserve a composition. Corners reflect the object: modest browser/control rounding, nearly square paper, circular portrait and small directional controls.

For future UI work, require normal-text contrast of at least 4.5:1, large-text contrast of 3:1, visible keyboard focus, accessible names, and approximately 44px touch targets. Selection and status need more than color. Tooltips supplement labels rather than replace them.

Check relevant layouts at 375, 768, 1024, and 1440px, plus short screens and text zoom. Avoid horizontal page scrolling. Reduced motion must cover JavaScript timers and animation frames as well as CSS. Scope verification to the changed interaction and respect any user limit on checks.

## Known gaps for future UI work

Current remaining findings (2026-12-12):

- `FloatingBubble` still contains emoji reactions; the project showcase now uses SVG controls and has no seeded social counts.
- Portrait bubbles stop autonomous motion under reduced motion; the cursor follows immediately and section navigation aligns immediately. Targeted checks exist, but a full accessibility/text-zoom audit remains outstanding.
- The room's separate PDF download uses a root-relative URL. Route it through the existing asset helper when addressing subpath hosting.

The ui-ux-pro-max recommendations inform focus, contrast, touch targets, stable layouts, and effect cleanup here. Its generic portfolio grid, blue palette, and alternate fonts do not override the established composition and identity.

## Showcase redesign - 2026-11-28

The standalone section remains exactly 100dvh. The card field spans the full section behind the heading; its spring targets reserve the heading area and keep the collection in its established vertical band. Full-screen project content scrolls internally with subtle faded edges, so long descriptions and sandboxes cannot change the page section height. The room retains its own monitor height.

The collection replaces the previous next/previous stack and external speech notes. Project facts, contributor roles and evidence remain in content.ts. Six persistent card faces preserve image nodes during resize and rearrangement. Opening is a 520ms slow-in/slow-out transform; closing is 380ms and can interrupt an opening. The card field uses near-critical spring damping, with independent drift and bounded four-pixel bobbing. No motion library or additional dependency is introduced.

Sandboxes remain local workflow demonstrations: Onion concept inspection, Veasna station queues, RAG source inspection, GeekedIn interest matching, High-Lie-ter framing examples and SAME planning perspectives. No fake syncing, model inference, recordings, clinical categorisation or audience counts. Real recordings and fresh product screenshots remain future evidence additions.

The project section magnet aligns at 75% viewport visibility when entering and 80% when moving away, on either side, after the scroll burst settles. Its 600ms slow-in/slow-out alignment is interruptible by wheel, pointer, keyboard or navigation. After a scroll burst settles for 180ms, misalignment within the direction-dependent zone can re-align, including a reversal or a small departure. Continuous scrolling beyond the zone exits; explicit navigation retains its interruption grace period. Reduced motion aligns immediately. The room magnet is unchanged.


## Showcase refinement - 2026-11-29

Cards are narrower and slightly taller, with 10px corners (8px on mobile), reduced side padding, a top-right year and a bottom skills list. Lighter green, blue and ash repeat with distinct light/dark tint pairs per project and dark ink type. Alpha-like tint variations are composited against paper into opaque colors to prevent overlapping text showing through. Instrument Serif headings, DM Sans content and Georgia italic skills separate the reading levels; project-specific italics, title measure and letter spacing provide restrained variation. Veasna retains "In progress" until its year is supplied. Narrow cards prioritize title, image and skills; narrow cards omit summaries, with the full description in the project view.

Three footless illustrated mallards share the supplied overhead style. Their sizes scale with viewport width and height in 1 / .8 / .62 proportions. Lifebuoys use flat geometric ring panels, four rope attachments and an open centre: eight alternating red/white panels, four orange panels, and six rainbow panels. Each object initializes at its own dimensions.

Cards retain their established springs and spacing. Small objects use integrated velocity with water drag: buoys drift left at 7px/s; ducks propel themselves slowly and evaluate open-water courses about once per second. Turning is rate-limited, including facing direction, so avoidance does not abruptly spin the artwork. Collision mass is 16 for cards, 1 for buoys and approximately 4-6.4 for ducks, increasing with size. Convex collision hulls follow visible silhouettes without added spacing; contacts use inverse-mass separation and low restitution (.28). Hulls approximate the artwork rather than pixel-perfect alpha. Dense mobile arrangements can still constrain routes. Held props lift visually and leave the collision solver until release; a held release settles at the pointer without adding a click impulse. Ordinary clicks nudge away from the clicked side; keyboard controls remain available.

Circular ink ripples originate at swimming strokes and remain in world coordinates. At most 18 wavefronts live for 2.5 seconds; obstructed sectors are absorbed and moving solids are masked out. This is bounded visual wave propagation, not a full fluid/refraction simulation. Canvas drawing, swimming and steering use the existing animation loop, which sleeps offscreen, in hidden tabs and behind project dialogs. Reduced motion clears ripples and suppresses autonomous motion.

The section boundary above About is removed. Media corners are square. Card-size queries rearrange title and summary side by side in short, wider cards, retaining at least 100px media height; narrow cards reserve at least 64px. Keyword underlines draw left to right over 467ms (1.5 times faster than 700ms), with ease-in-out timing on hover or keyboard focus and immediate changes under reduced motion.

ProjectCardMedia uses each project's optional videoUrl for a muted hover/focus preview. Existing images remain posters and load-error fallbacks. Reduced motion suppresses preview playback; offscreen, hidden-tab, pointer-leave and blur events pause it. The Video tab provides native controls. No demo is invented or added until supplied. See README for replacement instructions.


## Showcase categories and weighted release ? 2026-12-03

Onion and Veasna use distinct green tints under Projects. Multimodal RAG, GeekedIn, High-Lie-ter and SAME use distinct blue tints under Hackathons. Their width and height are 88% of the Projects baseline. The standalone Passion draft is almond brown and compact around its Coming soon title; its future populated card will use 90% of the Projects baseline; it has no fabricated media, repository or sandbox. Category labels sit above titles in the year?s DM Sans styling.

Initial positions sample random candidates and score free space across the horizontal seam, with additional separation for matching categories. Props initialize at their own sampled positions, outside the card entrance pile. On crowded mobile screens, available space limits separation. Subsequent card repulsion also favors distance between matching categories.

Released props resolve overlap over time, with inverse-mass displacement giving heavier bodies a small opposing recoil. Reduced motion resolves contacts directly. Card mass scales with area; duck and buoy weights retain their established hierarchy. Pool artwork suppresses browser text/image selection while retaining focus, keyboard rearrangement and normal page scrolling. Project detail text remains selectable.


### Card fit and duck feedback refinement

> Historical card-fit layout. The current log has a measured left copy/skills column and a full-depth contoured right preview, rather than intrinsic grid rows. See [the river refinement](../docs/floating-log-refinement.md).

Card faces use intrinsic grid rows for metadata, heading and skills, with the remaining space assigned to media. Type, gaps and padding scale with card width; summaries remain visible on every populated card, including short and narrow cards. Hackathon dimensions are 10% larger than the previous 80% scale, now 88% of Projects. Compact cards scale their text and spacing to retain descriptions and skills. Skills wrap inside the footer. Coming soon drafts contain only their category and title in a compact 124-198px wide, 68-94px tall card.

Slide-off correction builds gradually and settles over up to four seconds rather than snapping or clearing the overlap immediately. Inverse-mass recoil remains. Clicking or holding a duck preserves its facing angle: clicking immediately shows a paper-colored quack bubble for 1.5 seconds, with a pointed tail toward the duck. A short forward swimming burst follows its current facing direction with alternating paddle-speed pulses and a restrained body roll; quiet lowercase variants use 11-12px type, Quack! uses 15px, and QUACK! uses 18px. Repeated clicks replace the current bubble and timers are cleaned up on unmount. Reduced motion uses immediate forward repositioning and text feedback without the waddle.


Pickup quacks: bubbles sit 11px closer to the duck, compensating for the lifted pose. Pickup starts immediately with quack/quack. at 1.6-second intervals, grows to mixed-case at 1.1 seconds, then emphatic at 750ms, and reaches QUACK!! at 500ms after about 6.5 seconds. Type grows from 12px to 20px. Brief gaps separate calls. Releasing, cancelling, losing capture, leaving the tab or window, or unmounting stops the pickup sequence; each new pickup restarts calmly. No sound is played and repeated calls do not flood the live region.


Hidden prolonged-pickup escalation: after ten seconds, the held duck's QUACK continues growing (20px plus elapsed extra seconds to the power 1.4) until its rendered bubble height reaches the window height, adding another exclamation mark every two seconds. This deliberately overrides normal type-size limits for this Easter egg. The text can exceed viewport width; viewport-overlay clipping preserves page scrolling. Each bubble clears after 72% of its interval, leaving a distinct gap before the next call. Gaps shorten from 448ms to 140ms as the cadence increases. Release still clears it and the next pickup resets to 12px lowercase.


2026-12-04: Each additional two seconds of prolonged holding adds one letter to the QUACK length budget. Every call randomly redistributes that budget across Q/U/A/C/K runs, retaining their order and at least one of each letter. Consecutive stretched calls use different distributions while total length grows slowly; punctuation and type growth remain, and a new pickup resets the budget. A zero-size bubble anchor fixes the arrow to the duck; the bubble is bottom-aligned to that anchor, expanding upward and symmetrically sideways without moving its arrow as text grows.


Quack overlay refinement: each duck has one speech bubble rendered through a body portal above the page layers, outside the pond seam copies. Its arrow tracks the artwork beak through body rotation, gentle roll and pickup lift, with a small 15px anchor offset. Text expands upward and sideways from that point, clips at the viewport instead of repeating across pond edges, and never intercepts pointer input. The overlay hides when the collection is offscreen or suspended. Its positioning frame is cleaned up when no quacks remain or the component unmounts.


Duck exhaustion: when a rendered speech bubble reaches window height, that duck ends its escalation and says exactly "ok I'm tired." at the original 12px size for eight seconds, even if released. It then sleeps while held. On release, its Zs fade over 2.4 seconds and it returns to normal; if released during the farewell, the eight-second message finishes before this fade. Three staggered Zs rise above its head in a curved 4.8-second cycle, growing and fading with a 1.6-second beat. Reduced motion uses a still rising cluster. Sleeping ducks stop steering, swimming and generating new wake ripples, drifting left at the same 7px/s current as buoys; existing water rings dissipate naturally. Sleep feedback shares the single viewport overlay and follows the head; timers and positioning frames are cleaned up on unmount.


Spontaneous naps: each duck waits a random 35-90 seconds of eligible visible pond time between naps, excluding holds, keyboard focus and suspension. Naps last 12-26 seconds before the same 2.4-second Z fade. Picking up a sleeper interrupts its nap timer, keeps fading Zs for 1.2 seconds, then starts a fresh calm pickup-quack sequence. Early release or cancellation fades the remaining Zs without delayed quacks. Quiet-motion mode retains the static Z cluster and disables automatic drifting as before.


## Page navigation and contact finale ? 2026-12-04

The existing rail's active green marker is now a continuous, draggable scrollbar thumb. Pointer capture supports mouse, pen and touch; nearby section stops gently attract its position and release aligns to the nearest stop with a 700ms quintic slow-in/slow-out curve. Arrow keys, Page Up/Down and Home/End provide keyboard navigation. Wheel, touch, pointer and scroll keys interrupt programmatic travel. A shared navigation signal prevents room/project magnets from competing with explicit travel. Reduced motion uses immediate alignment.

About, softball and leadership have a minimum live viewport height, with fluid type and spacing scoped to the standalone sections. Content may grow beyond the viewport on small screens or at text zoom. After a 180ms scroll pause, 75% viewport coverage captures near a section edge from either direction. Tall sections align their bottom edge when approached from below; the interior remains freely scrollable. The first three sections retain their existing capture thresholds.

Contact includes the footer in its minimum 100dvh composition. Only the centered Back to the top link remains in the footer. Its height scales with the window, approximately 20% below the former 113px height at a 1000px viewport, with a 56px minimum for the link. Analytics remains accessible through the stats keyboard sequence and #desk/analytics.

The finale now waits until the document is within two pixels of the bottom, rather than triggering when its strip enters view. It releases a staggered mix of softballs, ducks, pigs, books, kopi cups and leaves from above the viewport. The small objects share smooth, flat-color 2D surfaces, replacing the earlier faceted shading. These are procedural Three.js models rendered once to transparent sprites, not new personal photographs or downloaded assets.

Matter.js supplies gravity, angular motion, friction, restitution and sleeping. Compound collision bodies follow narrow bands of the rendered silhouettes; the sprites are alpha-trimmed and have no collision padding or fixed landing cells. The objects can touch and stack freely above the footer. The card is a static Matter body: objects land on its edge or fall around it instead of passing through its face. A shared planar angle drives the visible card and the collider, with eased pointer rotation up to 2.6 degrees pushing nearby objects. Resize scales the existing bodies relative to the responsive baseline without restarting the release. The simulation uses fixed 120Hz steps with bounded catch-up, pauses offscreen/hidden and sleeps after settling. Reduced motion computes a settled arrangement before painting. A Canvas fallback keeps the optional decoration independent of WebGL.

Rail drag correction: the global button press rule used `translate: 0 1px`, overriding the thumb's `translate: -50% -50%` and shifting it outside the track. The thumb now explicitly preserves its centering on press, derives its vertical position from measured dot centers, and retains the initial pointer grab offset. The custom cursor listens to pointer events, including captured drags, rather than compatibility mouse events suppressed by preventDefault. Cursor coordinates remain independent of the thumb's magnetic detents.

Implementation ownership: `ContactFinale.tsx` handles the bottom trigger, lifecycle and Matter world; `contactToys.ts` owns generated sprite geometry and silhouette bands. Matter and the toy renderer are lazy-loaded at the bottom. `page-sections.css` owns the reserved landing space and rail press override. The footer link is centered on mobile as well as desktop; the legacy mobile auto-margin is overridden locally.

The closing section and rail are both named "Let's connect!". The contact card is centered in the viewport, with natural growth on short screens. Resume is now a direct link beside email, opening the original PDF in a separate tab using the subpath-aware asset helper. The separate summary is removed; the room's PDF dialog, transcript and download are preserved. The #resume anchor still reaches the closing section. The gl. monogram remains removed.

Object count stays twice the original responsive count (16-64). Independent sizes now range from 1x to 2x the responsive baseline. On narrow screens, that baseline is constrained so the largest object fits through the side channels beside the card. No invisible collision padding is added. Pointer capture and a Matter constraint support lifting and releasing with momentum; the Toss button remains keyboard accessible. Reduced motion settles the scene immediately and suppresses card tilt. Listeners, constraints and animation frames are cleaned up.

A warm overhead light is represented by a static amber-to-walnut surface illumination, cream card, downward soft card shadow and alpha-shaped toy shadows. Toy shadows spread away from the light's horizontal center. This is a lightweight 2D lighting treatment, not a ray-traced lighting engine. Shadows are clipped at the footer floor. The shared card rotation replaces the earlier independent perspective entrance so the physics and visible outline remain aligned.

Verification: production build, twelve targeted desktop/mobile checks plus two card-collision/tilt checks passed. Coverage includes bottom-only release, rail navigation, resize, reduced motion, WebGL fallback, mouse lift/release, new-tab PDF link, centered card and absence of opaque toy pixels inside its face. An initial short-screen failure exposed the section magnet snapping away from the document bottom; bottom resting positions are now excluded from recapture. Other initial failures were old selectors and bitmap equality assumptions invalidated by adding a second direct link and interactive card physics. Visuals reviewed at 375, 768, 1024 and 1440px, including a 600px-tall viewport. Physical touch hardware and whole-site regressions were not tested in this refinement.

## Leadership globe (2026-12-08)

Responsive spacing follow-up (2026-12-13): preserve the staggered “People. Process. Product.” beside the title and retain the globe's original size and position whenever its silhouette clears the measured tagline. Only an impending overlap lowers the globe; shrink it only enough to fit that correction above a 28px lower inset. This replaces the earlier broad 1100–1440px heading-band reservation. Globe framing eases over 720ms during resizing, with immediate reduced-motion layout and no additional animation loop. The navigation trail sits three percentage points higher across desktop, phone and short-window layouts. The single rotation hint sits at a 3–3.5% bottom inset, slightly higher than the preceding version; the softball sentence is removed and preserved in PRODUCT.md for a future feature. Photo inspection, sign clearance and keyboard access retain their existing owners.

Latest motion correction (2026-12-11): aircraft yaw follows the smooth spherical route tangent, while roll eases into banked turns. Do not independently delay heading behind translation: that creates sideways slip. Cruise altitude uses a smooth reference sphere with endpoint runway blends instead of terrain-following every relief bump. Midair retargeting retains motion into the next route. Terrain now uses 320×224 segments with 50,000 moss candidates; analytic material detail remains. Focused desktop flight/visibility and responsive layout checks passed; the wider run encountered browser/clock timing failures, so complete final mobile regression safety is not established. See the leadership notes for evidence and limits.

Current refinement (2026-12-11): "People. Process. Product." sits in a staggered serif arrangement to the right of the title, within the heading band and above the navigation trail. The sign and its ropes are clipped below the measured heading clearance throughout their entrance. The plane's size follows the measured route area, bounded at 42–84px, with its own 900ms slow-in/slow-out transition so viewport-unit changes cannot jump its dimensions.

Validation for this refinement: 21 applicable scoped checks passed across the combined run and focused rechecks, with one mobile duplicate skipped. Desktop/phone layouts, sign clearance and noon/midnight lighting were inspected; physical-device performance and whole-site regressions remain outside scope. Details and corrected test-timing assumptions are recorded in `docs/leadership-globe.md`.

Station clicks depart immediately while the globe turns. A 1.1-second Hermite takeoff joins the existing cruise clock with continuous speed. Altitude follows forward distance, producing a shallow climb rather than a vertical lift. Spherical curves leave along the current nose direction before turning; attitude changes are rate-limited. Automatic trips retain their 10–20 second ground stops and station locks retain their existing behavior.

The leadership sun follows the visitor's local civil clock: left at 06:00, overhead at noon, right at 18:00 and below at midnight. This is an authored 24-hour lighting orbit, not geographic solar simulation. Globe light/reflections, trail silhouette shadows and sign shadow share its direction. Stronger shadows retain soft edges and hemisphere fill keeps night content readable. Active frames sample wall time; parked scenes refresh once per minute, with no hidden/offscreen rendering. Reduced motion keeps immediate navigation and quiet resizing while retaining clock lighting. No global room or contact lighting changes are implied.

The standalone leadership section is an Experience surface: a tactile globe with four fictional raised continents, a curved map trail, and pinned photographs. It extends the cream/ink/green identity and local fonts. The room corkboard, #desk/leadership dialog, page order, scroll magnets and site rail stay separate.

**Two states.** Inactive, wide screens retain the globe at the right edge. Inactive framing reserves max(30% of window width on wider layouts, rightmost station label + 24px), allowing up to 70% window coverage where the trail leaves room. Phones retain the 40% boundary. The terrain/print/pin silhouette stays clear of trail words. Narrow screens show more of the globe offscreen; a subtle overview yaw presents usable photographs in that exposed slice. Selecting a print shifts the globe right to hide about 30% of its diameter on wide screens, or more where the available width requires it, and rotates the selected print into the visible hemisphere. The trail remains usable; the sign occupies the measured gap between trail and globe. Phones compact the trail and place the narrow, internally scrollable sign above the exposed globe. A nonmodal paper sign drops on two ropes with the original museum's gravity/slack-rope spring. It shows the existing description and retracts on Close or Escape, restoring focus. Dragging, reset and arrow navigation return to exploration. The page remains scrollable during inspection.

**Material and light.** Fictional coasts rise about .033 above the unit sphere, with additional mountain relief. The 320 x 224 raised sphere uses analytic, screen-filtered material detail rather than enlarged color/bump textures or random pixel grain. Rounded instanced moss cushions add true surface depth and silhouette variation. Smooth water has .14 roughness, a water-only clearcoat, subtle swell normals and a generated prefiltered sky/sun reflection. White fronts cluster along a stylised streamfunction with zonal wind bands, hemisphere-signed basin gyres and a constant coastal boundary; this is physics-informed artwork, not a climate/fluid simulation. Small, slightly raised white caps at both poles contain no moss or photos. Warm left sunlight, hemisphere fill, soft shadows and the continuous cream/contact illumination remain. Prints and pins stay in the scene at all orientations, naturally occluded by the globe. Every print uses a local east/north/radial basis: its top points toward the north pole, with no decorative roll. The former per-photo rotation field is removed.

**Wayfinding.** The dotted map trail has four semantic stops: Temasek Hall, National Service, Eunoia JC, Catholic High. The route is flush left and its two edge endpoints form a portal loop. The actual top-view Three.js plane always targets the shorter measured arc; during a crossing, complementary halves appear at both endpoints. Its cream nose has no orange ball and its tail stabilisers are smaller. Both width and height influence the route's footprint and curvature. Concentric station marks lie directly on the path. Unboxed local serif labels sit clear of the line; phone labels have a narrow cartographic letter outline for legibility over the globe. The trail remains visible and interactive during inspection. The visible instruction is "Drag to rotate, click to inspect!"; the Browse photographs button is removed. All photos remain available through keyboard focus; that semantic list becomes the visible photo browser on WebGL failure. Empty and failed images keep description access.

**Motion and access.** Direct two-axis mouse/touch rotation is slower, with stronger release friction and unlimited longitude turns, without idle spin. Latitude is bounded: resistance starts 0.12 radians before either pole reaches the center, approaches a hard 90-degree limit, and settles back with a critically damped spring on release. Reduced motion applies the resting bound directly. The rendered pitch, including phone inspection framing, can never pass either pole. Sensitivity is 2.4 radians per section height, speed caps at 1.8 radians/second, and friction decays velocity at 3.6/second. Arrows/Shift+arrows/Home remain available; the bottom reset button is removed. Photo framing and continent travel use 1150ms quintic slow-in/slow-out transitions; return framing accelerates from rest. The sign retains the museum's physical bounce and 300ms accelerating retraction. Reduced motion removes spring travel and momentum and makes framing/target changes immediate. Wheel scrolling and the site rail remain native exits. Pixel density matches the device up to 1.5x; rendering suspends offscreen/hidden and wakes for input, motion, textures and resize. No new dependency, storage or backend is introduced; GPU resources, observers, listeners, frames and timers are cleaned up.

**Content truth.** The three supplied photographs still have groupId `to-sort`. Their temporary placement on the first continent is visual staging through `placementId`, not a confirmed Temasek association. The sign explicitly says their association and description need confirmation. Other prints remain labelled placeholders; no biographical stories were invented. Original assets/provenance remain intact; the globe and plane introduce no raster assets.

Both aircraft now share a per-section journey channel and one globe-owned visible-time clock. The trail keeps its shortest measured route, mirrored seam halves, damped heading, body lift and sun-directed silhouette shadow, while sampling the same departure, phase and arrival as the globe. Automatic trips, station clicks and unlocked photo inspection use the same destination; station emphasis remains a separate visitor selection. A station click latches its continent: both aircraft complete that trip and stay parked there until direct mouse/touch rotation accumulates .035 radians (about two degrees), or an arrow-key rotation releases it. A new station replaces the latch. Focus, clicks without rotation, Home, resize and programmatic camera travel do not release it; photo inspection does not retarget a latched flight. Dragging, arrows, Home and photo-focus previews leave the journey unchanged. A grounded station request bypasses its 10-20 second automatic stop; an airborne request reroutes from the current position and altitude. Reduced motion lands both directly, then suppresses autonomous travel. The original 1100ms spool/capped translation remains for the pre-link trail; the existing WebGL-unavailable view hides trail/scene and exposes the photo browser.

Station selection is independent of the plane's current continent. All stations start unselected; clicking selects one, while clicking/focusing outside the station buttons or pressing Escape clears selection. Upright labels rest at 75% opacity. Selection scales a label to 110% and opacity to 100%, with its station ring/core enlarging over the same 550ms slow-in/slow-out curve. Selected stations retain their underline after the pointer leaves; it retracts when selection clears unless hover/focus still applies. Hover/focus underlines grow and retract at the left origin over matching 550ms slow-in/slow-out transitions, so interruptions reverse along the same edge. Reduced motion applies the states immediately. The 3D plane is rendered into persistent body/shadow canvases for both display copies before its temporary WebGL renderer is released, avoiding reliance on a once-drawn WebGL buffer remaining visible.

Ownership: `LeadershipGlobe.tsx` owns lifecycle, semantic access, state and sign physics; its CSS owns composition. `LeadershipTrail.tsx` owns responsive route geometry, station placement, shortest-loop travel and split-end wrapping. `leadershipGlobeScene.ts` owns terrain, instanced moss, light, framing, rotation and prints; `leadershipGlobeMaterial.ts` owns analytic surface shading and the generated reflection environment. `leadershipPlane.ts` exports the shared procedural aircraft model and owns the trail artwork snapshots/seam copies; the globe mounts another instance in its own lit scene. `leadershipGlobeContent.ts` owns content and staged placement. Unused corkboard coordinates, widths, tones and boardSettings have been removed from the content schema; the section and its test/docs now use Leadership Globe names. See [editing and restoration notes](../docs/leadership-globe.md).

The trail targets 50dvh, with 900ms eased height/width/top transitions. ResizeObserver reshapes the measured cubic route and keeps stations and plane attached throughout. Constant pixel dash spacing adds/removes dots naturally. Station arc distances use cumulative cubic lengths, avoiding dense resampling during resize.

Plane lifecycle ownership stays inside the navigator, through its actual aircraft host ref. Cached CPU ImageData repopulates all four body/shadow canvases after replacement; the globe never owns this unrelated display. This prevents the confirmed development-session disappearance that fresh reload checks missed.

The globe maximum grows by up to 1.1x from its previous 1.2x responsive size, with a final visibleHeight / 2.16 silhouette cap. When the phone sign opens, framing interpolates both position and radius: the complete globe fits below the sign with at least 40% of its diameter exposed horizontally. This prevents the lower section boundary slicing the lowered sphere. Desktop inspection continues to reserve the sign and measured trail. Native section scrolling leaves position and orientation unchanged; the former reveal translation/spin and its scroll listener are removed. Offscreen/hidden scenes still sleep.

The globe aircraft uses the exact cream/orange/blue trail geometry at .1392 globe units: another 1.6x increase from .087 (2.4x its initial .058 scale). It shares the directional sun and scene shadows, with normal depth occlusion and no longitude cutoff. Curved spherical routes retain the nose direction on departure and use 24 + 9 * measured-arc-radians as the reference duration. Takeoff occupies 1.1 seconds and joins the established cruise and landing clock continuously. The corresponding reference clock rates are 2 and 3.6, with smooth transitions. Both aircraft still share every elapsed-time sample and arrival.

Landing keeps the doubled final approach arc, but descent now begins earlier in the flight. The aircraft eases down from .19 cruise height to a low, arc-scaled approach height (nominal four-degree glide geometry, capped at .0304). The final approach follows remaining ground distance with gentle slope capture and a flare through its last 22%, rather than dropping from full cruise altitude beside the destination. A restrained nose attitude accompanies takeoff/descent/flare and settles level on touchdown. This is authored visual motion, not a flight simulator.

Initial/arrival ground stops still last 10-20 seconds. A latched arrival stays parked after that interval; once exploration releases the latch, any remaining minimum stop is respected before automatic travel resumes. Offscreen/hidden time advances neither aircraft. Autonomous globe rendering remains capped at 30fps and sleeps once a latched plane is parked and its ground interval is complete.

Verification (2026-12-08): the production build passed with the existing large-chunk warning. Eight applicable scoped desktop/mobile checks passed across the final material run and corrected motion recheck, covering photo inspection/focus, reduced-motion resizing, image/WebGL fallback and the exact speed cap during retargeting. Both direct-photo checks passed again after increasing the terrain mesh to 640 x 448. Earlier in this refinement, eleven scoped cases passed with one platform skip, including touch and bidirectional section fit. Materials were inspected at 375/768/1024/1440/1920px and a short viewport; both empty caps were inspected face-on, along with active photo/sign framing. No shader compilation errors, page errors or horizontal overflow were observed in the captures. Whole-site regressions, physical-device performance and text zoom remain outside this check. Detailed test timing/rounding corrections and implementation notes are in docs/leadership-globe.md.

Latest bounds/orientation/easing refinement: the production build passed. Eleven applicable scoped cases passed across the 10-pass focused run and corrected pole-input recheck, with one platform skip. Mouse/touch pole resistance and spring return, keyboard bounds, photo picking/framing/focus, retained plane destination, capped entrance speed, 60% viewport limits and station clearance were checked. Five default layouts from 320px to 1920px and active states were inspected; held and returned polar views stayed upright. See the leadership notes for exact measurements and the mobile test-target correction.

Leadership flight refinement (2026-12-09): final build passed with the existing bundle warning; all 30 applicable scoped leadership checks passed across the full run and a focused recheck after two test-timing corrections. The live-update aircraft regression passed. Responsive framing and a midflight aircraft were visually inspected; whole-site and physical-device performance remain outside scope. See docs/leadership-globe.md for exact evidence and limitations.

Linked aircraft refinement (2026-12-09): faster cruise, doubled approach distance, 10-20 second ground stops and 1.5x model scale now share one destination/timeline with the trail. Final build, ten linked-flight checks and the live-update regression passed; the broader leadership run passed 38 applicable cases with four skips. See docs/leadership-globe.md for exact coverage, timing corrections and limits.

Station-lock/landing refinement (2026-12-09): selected stations latch both aircraft until a small direct globe rotation; speeds are doubled for takeoff/landing and tripled for cruise relative to the preceding version, and the globe model is another 1.6x larger. Early descent, low approach and a gentle flare replace the high final drop. Final build and live-update checks passed; all 44 applicable scoped browser cases passed across the combined run and two updated photo-lock expectations. Exact evidence and limits are in docs/leadership-globe.md.


## Homepage refinement (2026-12-12)

The introduction keeps its portrait, copy and orbiting speech bubbles. Bubble widths, padding and type interpolate from the pixel-resolved viewport variables with slow-in/slow-out easing. Mobile rules use the same size tokens rather than imposing a fixed minimum width. Narrow phones reserve a bubble lane between portrait and copy using the measured tallest bubble; the introduction can grow naturally on short screens or with longer text.

Bubble placement measures the actual content rectangles, reserves a clearance around the introduction copy and other bubbles, and tests portrait clearance against the resting circle. Portrait hover adds a 10px radial offset after placement, preserving each bubble's direction rather than selecting another orbit. A bounded orbit/ring search chooses a target; critically damped screen coordinates ease toward it after release or layout changes. Viewport clamps affect targets only, so releasing over copy follows the same motion path as releasing over the portrait. ResizeObserver handles edited text and font reflow. Introduction layout and portrait transform events temporarily wake geometry sampling; the loop sleeps when settled/offscreen and reduced motion places bubbles immediately. Unusually large copy may exceed the finite available space; placement minimizes conflict rather than hiding or truncating content.

The portrait frame is transparent and shadowless at rest. Hover eases its frame color, lift and shadow in over 650ms with slow-in/slow-out timing. The header offers Projects, Experiences (`#about`) and Leadership. Its borderless circular user symbol scrolls to the final section, retains its 28px size and uses a thinner 1.08 stroke. The gap after Leadership is 72% of the header's current control gap. Hover or keyboard focus first reveals a thin outline from top to bottom over 240ms, then extends a 44px-wide vertical capsule downward over 650ms after a 240ms delay. Its 22px end radius matches the trigger circle. GitHub, LinkedIn and email occupy three vertically stacked actions; the trigger stays first in keyboard order. The trigger circle stays cream while the open capsule uses the border's forest green with cream icons. Hover/focus uses a lighter green (15% paper mix); GitHub hover fills the green cap above its row behind the cream trigger; the final email action flexes to the capsule's bottom and fills its rounded end. The existing Lucide user and social icons retain the site's ink/green treatment; email uses the established envelope symbol. Reduced motion skips the transition.


Verification: production build and `git diff --check` passed during this refinement. The focused homepage check passed on desktop and mobile Chrome at widths 1440, 1024, 768 and 375 (812px phone height), including longer copy, portrait expansion, frame-level drag release and contact focus. Separate reduced-motion reflow and native-scroll/offscreen-sleep checks passed on both projects (four cases). Screenshots were inspected at the four widths and with the contact wallet open. A broader eight-case run earlier in this task passed five cases and failed the mobile section-navigation timing assertion (`scroll-performance.spec.ts:54`); its cause was not established and navigation code was unchanged in this refinement. Early homepage failures informed the measured phone lane and frame-level test correction; the focused checks subsequently passed. This is scoped browser evidence, not a full-suite result.


Follow-up verification: four homepage/reduced-motion cases passed across desktop and mobile after the transparent frame, radial-only hover lift and vertical capsule changes. Two focused capsule cases then verified the borderless trigger, 44px closed height, 180px open height, 22px end radius, stacked links and collapse. The desktop capsule case initially exceeded the default assertion timeout during startup; it passed with a 15-second assertion allowance. The screenshot confirms the narrow vertical reveal and unframed resting portrait. No full-site suite was run for this follow-up.


Header URL-preview refinement: header destinations are button actions, since native browser status previews cannot be themed or suppressed on real links. Section buttons reuse `smoothScrollToSection`; GitHub/LinkedIn open a new tab with `noopener,noreferrer`, and email invokes `mailto:`. This intentionally removes native link previews and link context menus within the header; conventional links remain in the page content. Keyboard focus, activation and the capsule reveal remain available. No custom popup is added.

Final header verification: production build, diff whitespace check and all six focused desktop/mobile homepage cases passed. The checks include button-based header controls, the 1.2 icon stroke, forest-green open capsule, vertical sizing, and email hover coverage through the lower end. The rendered desktop email hover was visually inspected. Existing bundle-size warnings remain; this was not a full-suite run.


Homepage performance follow-up (2026-12-12): a 1440x1000 Chrome capture found the room at y=999.6667, leaving a 0.33px intersection at Home. `isIntersecting` alone enabled the room renderer, producing 41,630 room draw submissions in a two-second settled sample. The room now requires at least 0.5% intersection, begins suspended, and suspends in hidden documents; the mounted room and camera are retained. The same development sample after the fix recorded zero submissions. This addresses fractional-edge activation, not all room rendering costs while exploring.

Bubble easing previously repeated the 7x120 orbit candidate search for each free bubble on every frame (up to 2,520 candidates/frame). Baseline targets are now cached until measured geometry, drag ownership or drag coordinates change. Hover only offsets the cached target radially; color/shadow/transform transitions no longer poll geometry. Layout transitions and ResizeObserver still remeasure copy, portrait and bubble dimensions. Pointer enter/leave wake easing explicitly. See tests/homepage-performance.spec.ts for actual WebGL-submission and search-work budgets, including resume/re-suspend.


Verification of the performance/contact follow-up: production build and diff whitespace check passed. The combined production-preview run passed nine of ten scoped desktop/mobile cases (six homepage interaction/reflow/capsule checks, both room camera-return checks, and mobile performance). The first desktop performance case stalled while awaiting `document.fonts.ready`; changing the test to poll `document.fonts.status` avoided returning the FontFaceSet readiness value, and the isolated desktop case passed. The original stall's cause is unconfirmed. Both performance cases verify no room submissions at the fractional edge, bounded hover search work, rendering on room entry and suspension on return. This is scoped automated Chrome evidence, not a physical-device FPS or full-suite result. README contains the repeatable Windows production-preview setup.

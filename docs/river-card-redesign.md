# Solid project river cards

## Current verification and next check, 2026-12-20

See [handover](handover.md) for scoped checks and open work. On the 1101 by 730 Chrome overscroll probe, the returning card first emitted at the legal lower center limit of 586.19px. The next two centers were at 584.57px and 583.79px, 192ms apart in simulation time. These coordinates describe one run. For regression coverage, compare each crest with the current body and its own bounds, allowing for viewport size and movement. Track a specific card, ignore other objects and distinguish emission time from future timestamps on queued waves.

The responsive duck case in `tests/projects-showcase.spec.ts` previously stopped at a stale count of three. It now checks five original ducks at 1280px and one at 375px. Compare every painted height with the field-relative range in `dimensions()`, allowing half a tenth of a pixel for rounding. Seeds are random and have no ordering.

The elastic return case in `tests/river-cards.spec.ts` needs the development server. It observes the picked-up card through the loaded PoolRipples module. Release below the lower bank, re-grab after one crest and hold inside the river, then release above the upper bank into the vacated lane. Check three moving origins in separate frames at least 190ms apart. In the first fixture, landing near the center of another card left the body below the legal limit after impact in both profiles. Subsequent crests paused there. The test isolates spring return from sustained overlap.

For keyboard checks, `ProjectsDeck.tsx` clears the river selection and returns focus to `#projects` on close. Focusing the floating trigger would pin the released card. Compare the matte `.river-card-content` background with the reader's unhovered primary sandbox action for accent continuity. The trigger is transparent and the reader uses paper.

The sandbox retains layout while loading. An inert region can have a nonnegative tab index and a visible rectangle, so the modal must exclude inert subtrees and disabled controls when locating the first and last Tab stops. The all-project focus test holds the sandbox module request for Project Onion, exercises Shift+Tab and Tab during loading, then checks wrapping with each of the six sandboxes loaded.

The user's reference to logs identifies the Projects river; the Leadership globe was preserved. The requested material replaces logs with clean deep green/blue/brown product cards. The owner selected matte. The comparison switch has been removed.

## Ownership and behavior

- `FloatingProjectCards.tsx`: responsive initial placement, visible-edge rounded convex hulls, existing drag/keyboard/prop physics, hover pickup and release event queues. Narrow screens seed in two loose lanes; reduced motion performs extra static collision passes.
- `RiverCardContent.tsx`: shared card/expansion face, real project metadata, feature-focused summaries and compact alternatives and skills, measured letters for the 15% title rail and a 85% demo panel.
- `ProjectCardMedia.tsx`: real optional `videoUrl` playback on hover/focus, pause on exit/hidden/offscreen, no poster replacement when recordings are missing, honest unavailable/error states.
- `project-showcase.css`: matte surfaces, flat rest, cursor tilt, 1.2x lift, one-second divider and staggered title transforms, random keyword strokes, reduced-motion overrides.
- `PoolRipples.ts`: bounded contour/point packets, paired light/trough strokes, ballistic pickup/drop droplets that seed small landing rings, paddle impulses shared with the water field. No new GPU renderer or external dependency.
- `ProjectsDeck.tsx` captures the current tilt, shadow, glyphs and divider on entry. One copy resets the divider and centers the title before zooming. The showcase shows through the center glyph using canvas destination-out compositing. Keep the closing clip sealed and the modal hidden through unmount to prevent a flash at splashdown.

[Research: Evan Wallace WebGL Water](https://experiments.withgoogle.com/webgl-water-simulation) informed crest/trough lighting and dissipating propagated disturbances. The implementation combines canvas contours with a low-resolution wake height field. No copied source, invented recording, project claim or new raster was introduced. Historical wood sources and provenance are preserved.

## Title rail and compact sizing

Agent P remains a non-opening Passion card. The 15% title rail uses fractional glyph advances in em to keep a uniform baseline while turning. On exit, the divider starts immediately. The last letter starts back 110 ms later, followed by its neighbors. The one-second reveal and immediate reduced-motion states remain. The lifted face casts two overlapping shadows.

Lane widths start at 44% below 640px and 28.4% up to 408px otherwise. Shallow rows progressively narrow by 15% and gain 25% height, subject to row limits. Cap width again if the 85% preview would be shorter than a 16:9 recording requires. Keep category, year and skills on phones. Only exceptionally small cards collapse these details. At 320 by 568, keeping the metadata on an 81px-tall hackathon card caused it to crowd the title.

Earlier timing checks (superseded by the faster return) covered six applicable desktop and emulated mobile Chrome checks passed with two device-specific skips. They covered rail alignment, Agent P, preview sizing, lift, return timing, touch and the sealed landing. At 1200 by 800, sampling the Multimodal RAG exit at 280 ms showed 65 CSS pixels of divider travel with all glyphs still vertical. At 1400 ms all letters were horizontal and the divider had cleared the face.

## Continuous showcase refinement

Standalone sections share one scroll container. Keep the hero at 100cqh of the reader with room for enlarged text to overflow vertically. The room monitor retains the compact tab flow. Process graphics follow each documented workflow. Resize dividers using matching fractional grid tracks. Pause the browser-managed 42s tech animation offscreen. Draw the glyph cutout with advances measured once per transition. Airborne props alternate around the camera center and shrink toward random landing points. Append scale after the position transform so it cannot multiply the screen coordinates. Chrome at 1200px showed initial centers near 410 and 790px. A width sweep from 320 to 1920px verified continuous pitch and Built with type sizing across the former 660px jump. Exclude waiting props and offscreen seam copies from visible card assertions.

At widths of 375, 812 landscape and 1280 CSS pixels the hero matched the available heights of 760, 313 and 738 pixels. The sandbox matched the viewport width in all three. At 1200px, the three 368px workflow columns expanded to 920/92/92 and switched to 92/92/920, then returned to equal widths. These checks verify layout and timing settings, not physical-device frame rates.

## December 20 flight and entrance

Use a viewport-sized canvas capped at 2.8 million pixels for the zoom with a separate 144px glyph readback canvas. Probe the middle glyph at 120px, find a solid interior point, and scale that coordinate system for the flight. Asking the browser for extremely large font sizes caused the zoom target to drift off the stroke. Clear only the selected glyph to expose the mounted showcase. Opening uses 1200 / 1.15 ms and closing uses 1320 ms. Suspend the river only while fully open.

Use the visible entrance clock for the 680ms card spread, 380ms prop falls and 200ms stagger. Cap an entrance step at 64ms so a long startup frame cannot consume the sequence. Airborne props stay out of collisions and join the existing slide logic on contact. Buoys skip secondary droplet impulses.

Controlled Chrome frames showed the RAG title punching through to the mounted page and the neighboring Onion card drifting through all five return samples. Desktop and emulated mobile river tests passed nine applicable cases with three device skips before the startup frame cap. A subsequent cold-load trace with the cap recorded eight separate prop arrivals, with landings 184 to 216ms apart. A stalled frame can still stretch the visible interval.

## Title flight and overview content

Reserve the selected position during opening and suspend the river only when fully open. A mouse drop under hover stays lifted out of collision resolution until pointer exit. Natural drift continues underneath. Touch drops immediately. The summary fades in at 500ms during the divider retreat. Do not reuse the embedded monitor interface captures in standalone overviews. Sandbox already demonstrates each interface.

Six applicable browser checks passed with two profile skips. A controlled desktop capture showed the title centered at 465ms and a neighboring card continuing to drift through entry. A real mouse drag kept the cards overlapped for 1.05s before pointer exit triggered separation. Install the Playwright clock before navigation to avoid mixing time origins.

## Historical split showcase checks

At 1200 by 800, controlled Chromium frames showed letter crowding when the last glyph moved first. Leading with the first glyph at 18 ms intervals resolved it at 100, 275 and 500 ms. Preserve the lifted silhouette beyond the outer edges of both clips. This kept the shadow and corners continuous across the opening handoff. Closing frames from 1184 through 1232 ms showed no exposed page at landing. Reduced motion changed immediately. These checks cover visual continuity only.

The earlier split showcase Playwright run passed eight applicable cases with two profile-specific skips across desktop and emulated mobile Chrome. Coverage included card bounds, hover, split, keyboard and touch, tabs and local sandbox flows. TypeScript and the production build passed with a large Three.js chunk warning. A single headless Chrome production run at 1200 by 800 measured median frame intervals of 45.1 ms at rest, 38.9 ms during keyboard preview, 17 ms opening and 16.8 ms returning. Opening p95 reached 175.3 ms over just 25 samples. Profile first-open stalls on physical devices before drawing performance conclusions. No demo clips were supplied.

Divide each randomized paddle interval by 0.7 to emit 30% fewer strokes per second at the same swimming speed. Wave propagation is unchanged. The showcase pauses its technology carousel offscreen.

## Inward reveal and swimming motion

Compute the resting footprint in dimensions() so the collision hull and the rendered face resize together. Center recordings vertically without cropping. Desktop starts with two rows and a smaller Passion slot. A reduced-motion phone uses two lanes. Clear paint-cache entries on prop removal or a remounted duck can briefly inherit the default element size. Mark any phrases in both summary variants with angle brackets. The project claims follow the [project source notes](project-showcase-notes.txt) and linked READMEs.

`PaddleWaves.ts` advances a damped wave equation at 24 steps per second on a roughly 130k-cell maximum grid. Stroke velocity and duck size set the cadence. Each alternating foot adds a local pulse and a matching forward kick. The duck image is static. A negative pulse surrounds each crest to limit drift. Wrapped hull masks mirror neighbours and reduce local wave speed at obstacles, an artistic approximation. Waves superpose at crossings. Droplets also inject small pulses. The separate large card contour lines remain illustrative. See [OpenStax on interference](https://openstax.org/books/physics/pages/13-3-wave-interaction-superposition-and-interference) and [SFU ripple tank examples](https://www.sfu.ca/phys/demos/audiovisual/avripple.html).

The earlier paddle refinement desktop and emulated mobile river run passed eight applicable checks, with two device-specific skips. Initial attempts exposed a timeout during a concurrent build, subpixel rounding on panel closure and a drag test starting during the entrance. The drag now waits for the spread and exercises a near-edge release. Static first placement reserves the card slots before prop contacts. A second motion review still found initial overlap before that change. Subsequent 1440, 375 and 900 px Playwright captures showed a clear preview and unobstructed year. The Playwright fallback was used after the earlier motion launcher connection failures.

After that browser suite, the simulation was optimized to skip inactive 16-cell tiles. Final TypeScript and production build checks passed with the existing large-chunk advisory. A synthetic Chrome canvas check verified seam propagation, obstacle attenuation and clearing. In a 1440 by 950 synthetic run, median update cost dropped from 4.8 ms to 1.3 ms (3.6 ms p95). Whole-page production hover timing was variable at 33.4 ms median, 66.7 ms p95 and 266.6 ms peak in a 1.8 s headless sample. This does not establish smooth playback on hardware. No recording was supplied. Three linked GitHub READMEs were directly available for this refinement (RAG, High-Lie-ter and SAME). The remaining descriptions use the local source notes, project content and local Onion README.

## Matte selection and interaction checks

The lifted face clips the divider during its one-second travel. The copy keeps its original measure. The opening clone captures the divider position and tilt. The underline takes about 420 ms to draw and 407 ms to leave, with three seconds at full width. Reduced motion keeps the immediate preview and static underline.

Drop order follows the shared separating-axis test across the river seam. A released body remains above the objects it landed on until they separate. The lifebuoy rope extends to 47 units from the centre in the 100-unit SVG. Its drop wave uses 48% of the default stroke. Card separation ramps over 2.4 seconds with smaller recoil. Repeated nudges during partial correction previously accelerated separation. The collar head needs the inverse rotation in degrees. Using pixels there invalidated the entire transform. Positive sleep delays let the Zs appear sequentially.

TypeScript, the production build and 12 applicable focused Chrome checks passed (desktop and emulated mobile, two device-specific skips). The first run exposed an outdated ring diameter expectation and a missing initial swimming attribute. The drag check measures stacking after the buoy centre crosses the edge and checks head alignment within two pixels. Production samples of card drops showed progressive separation with the top layer retained for the overlap. No supplied video was available for playback measurements.

Headless production Chrome at 1440 by 1000 sampled about 16.7 ms median and 33.3 ms p95 over a 1.2-second hover, with a peak of 66.7 ms in one run. A separate shadow layer had comparable p95 and inconsistent frame counts, so the existing directional shadow stayed. Concurrent browser tests slowed the measurements. These samples do not establish device-wide frame rates.

## Motion refinement on 2026-12-19

Exponential smoothing in the river clock tilts the face up to 10 degrees toward the pointer. The button keeps its resting position and pointer target throughout. Supporting copy fades in place while the title turns letter by letter. One project at a time gets a randomly scheduled sweep. Card contour widths are reduced to 58% of their previous values and modulation is periodic around the hull.

The [Codrops layered zoom](https://tympanus.net/codrops/2025/10/29/building-a-layered-zoom-scroll-effect-with-gsap-scrollsmoother-and-scrolltrigger/) inspired the relative layer speeds. The click transition uses an asymmetric reversible timeline driven by elapsed time. The reserved position avoids displacing occupants of the old forced landing point. Historical timber geometry and title range measurements were removed from the runtime handoff.

TypeScript and the runner-loader production build passed with the bundle-size advisory. Seven applicable desktop and emulated mobile Chrome checks passed for preview, finish comparison, touch activation and interrupted zoom. The desktop touch-only case skipped. The earlier preview check exposed a signed-zero assertion on fractional panel width, corrected by bounding the measured visible width at zero. The normal and reduced Impeccable capture commands lost their browser connection. Playwright captured both paths instead. A 1200x800 production Chrome opening sample measured 66 ms to the first animation frame and 9-19 ms thereafter. This is a limited observation and the initial mount can still pause. No real video was available for decoding performance checks.

A separate controlled-clock production capture followed SAME through hover, opening and return in both motion modes. Its river transform stayed at (422.86, 472.21) and 1.94 degrees through the final reverse sample. After landing and resumed drift it reached (418.43, 470.38) and 2.76 degrees. Reduced motion showed zero edge displacement and immediate modal states. For repeatable Playwright timing, install the clock before navigation. Installing it into an already running river produced invalid time deltas in a discarded capture.

## Earlier verification (2026-12-18)

The default Vite config bundler failed with a parent-directory access restriction in this environment. TypeScript completed and the alternate runner loader produced a production build (existing bundle-size advisory). Impeccable's `shot` launcher could not attach to its browser; focused Playwright tests provide actual section-scrolled captures instead. Initial two focused cases passed after correcting keyboard test input and React pointer event dispatch; subsequent phone review requested larger text, better initial distribution and static contact settling. Final checks:

- `npx.cmd tsc -b` passed; `node node_modules/vite/bin/vite.js build --configLoader runner` passed with the existing bundle-size advisory.
- `tests/river-cards.spec.ts --workers=1 --retries=0`: five applicable cases passed across desktop and emulated touch-mobile; the desktop-only non-touch profile skips the touch-specific case. The final viewport capture-method correction then passed both comparison cases again. Coverage includes 1440?900, 375?812 and 900?450 comparison, preview compression, no image fallback, keyboard open/close, hover release, reduced-motion clearing and actual Playwright touch activation.
- Four scoped existing checks passed: prop wakes/delayed landing/reduced-motion, dragged-card position/keyboard rearrangement, mass contacts/lifted exclusion and gradual inverse-mass overlap release. Earlier in the correction batch, the migrated copy-bounds and shared-material/title portal cases also passed. The full browser suite was not run.
- Scoped diff whitespace check passed. The Impeccable detector's remaining flags were existing easing/type/palette advisories and deliberate reflective/divider material details.
- Independent finish review returned **Verdict Pass ? ship at the scoped river-card level** after inspecting all six final viewport captures. The initial phone copy/overlap findings were resolved; static images do not establish animation frame rate or real-device performance.

Remaining limits: no real recordings exist, so successful streaming playback cannot be evidenced; physical-device performance and whole-site regression coverage are outside this scoped change. The river remains a stylized water surface. Matte was subsequently selected.

## Capture and instrumentation pitfalls

For this section use `page.screenshot` after explicit section scrolling and layout settling. In this environment `locator('#projects').screenshot` changed the visible arrangement during capture: its output contradicted DOM poses taken immediately beforehand. Viewport captures preserve the arrangement; the final phone capture matches separated rounded-hull SAT poses. Do not use the earlier locator screenshots as regression evidence.

A desktop?phone breakpoint change can happen while shared fluid heading typography is still reflowing. The river now debounces its one-time narrow reseed after measured heading changes settle, clears the timer on unmount or a return to wide layout, and exposes `data-reflowing` for browser checks. Normal dragging and same-breakpoint positions remain under the existing physics model.

Vite HMR may timestamp the `PoolRipples.ts` module URL. Development instrumentation must import the actual resource URL from performance entries; importing a second unversioned module can patch an unused class and incorrectly report zero wakes. The failed initial wake probe was corrected this way; the scoped wake/drop case then passed.


### Sandbox entry and video sizing

Use the showcase reader's remaining scroll distance with the same 2px tolerance as ContactFinale. Keep size estimates for below-fold sections out of the open reader because changes can move a partial scroll to the bottom. Only mount the local sandbox at the end. The fixed frame stays outside the keyed interior. The fixed-step column model in drainSand.ts drains through uneven outlets and transfers sand down steep slopes. The final layer pauses without repainting until the lazy component commits. Use the same sand-grain.svg for the resting texture and the canvas. Rotate the matte-black timber texture with each rail. There is no byte progress API. Changing projects or exiting unmounts the preview and cancels its frame. The compact monitor remains independent.

A phone trace at 375 by 812 showed no preview at 70px remaining. At the bottom the frame top stayed at 52.29px during and after the reveal, the inner viewport was 343px wide and the sandbox unmounted on both navigation and Escape. Airborne props skip the magnified drop shadow. Below-fold elements skip layout during opening only.


### Camera projection and project shortcuts

Spawn at 38% of the horizontal distance from the optical center to the landing point. Always draw the initial 20x pose before following the clock. Maintain a 200ms stagger with full opacity. Balance sides independently for ducks and buoys and choose a spaced landing from 18 random candidates. Left and Right use the existing project navigation and wrap at either end. Ignore modified shortcuts, held keys, editing, sliders and media controls. The 1.3x display target preserves the 16:9 source ratio and caps at the reader width on phones.

Keep the transition into the spacer between Projects and About seamless. Clear the complete ripple backing store before applying device scaling and fade only the water canvas over its bottom 14px. Cards and props keep their full opacity. Keep the card field above the spacers and allow vertical shadow overflow. Apply drag resistance to the pointer target only. Store a bounded resting position while the visible card travels beyond it, then use the pose spring to recover. Reduced motion returns directly on release. Card landings wait for a valid river position before applying impact and bobbing. Sample the live pose for each crest at least 190ms apart, pausing outside the banks. Never precompute the entire train from the release pose. Re-grabbing cancels unsent crests.

Duck landings use a circular front with a 0.44px initial stroke and three droplets per crest. Keep the pointed collision hull independent of the landing rings and leave swimming wakes attached to the feet.

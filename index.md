# Repository map

Start here when making changes. Read the row for the affected feature, then its source and relevant test. A whole-repository scan is unnecessary for routine edits. Update this map when ownership or entry points change.

## Documentation

| File | Use it for |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Short instructions for each coding session |
| [Current handover](docs/handover.md) | Status, evidence, next actions, ownership gaps and documentation reconciliation for the latest session |
| [Editing the six sections](docs/editing-content.md) | Image folders and source line links for captions, alt text, standalone descriptions and shared room content. Refresh line references when moving content. |
| [Handover skill](.agents/skills/handover/SKILL.md) | Reusable `$handover` workflow and recipient-readiness criteria |
| [README.md](README.md) | Commands, hosting, optional analytics, asset provenance |
| [PRODUCT.md](PRODUCT.md) | Audience, purpose, supplied facts, constraints |
| [DESIGN.md](DESIGN.md) | Shared tokens and component guidance, surface decisions, interaction standards and known UI gaps |
| `.impeccable/design.json` | Schema-v2 design-panel metadata and isolated component previews; regenerate with DESIGN.md, keeping runtime tokens in `src/tokens.css` |
| [Room asset plan](docs/room-asset-quality-plan.txt) | Historical asset exploration, not the current implementation spec |
| `.impeccable/surfaces/` | Historical briefs; flat-desk descriptions are superseded by the room |

Keep entry documents at the root for discovery and tool compatibility. Put supporting plans in `docs/`. `.agents/`, `.codex/`, `.claude/`, `.gemini/`, and `.impeccable/` hold tool configuration or skills; do not reorganize them as application cleanup.

## Saving knowledge for future chats

Reusable project knowledge belongs in the repository, not only in conversation history or assistant memory. Before finishing a task, save useful decisions, discoveries, constraints, troubleshooting findings, and unfinished work in the appropriate document. Future chats should be able to continue from these files without access to the original conversation.

| Information | Save it in |
| --- | --- |
| Working preferences and recurring instructions | `AGENTS.md`, within its 50-line limit |
| File ownership, entry points, dependencies between features | This repository map |
| Confirmed product facts, scope, constraints | `PRODUCT.md` |
| Accepted visual and interaction decisions, with rationale | `DESIGN.md` |
| Setup, commands, hosting, operational troubleshooting | `README.md` |
| Detailed technical findings, investigation evidence, unresolved work | A descriptive topic file in `docs/`, linked here |

Update the existing source of truth rather than copy the same information into several files. For detailed notes, include the relevant files, decision or finding, reason, evidence or command result, and any remaining next step. Date time-sensitive observations and distinguish confirmed facts from hypotheses. A failed check should retain its scope and limitations; do not turn it into a claim about the current code indefinitely.

Keep notes concise and actionable. Revise or remove superseded information when the implementation changes. Do not store secrets, unnecessary personal information, raw chat transcripts, or routine activity logs. Temporary reasoning does not need to be archived. Saving a file does not imply committing or pushing it.

Existing topic notes:

- [Current handover](docs/handover.md) covers the content pass, manual checks and room refresh before release. Maintenance and release approval remain unassigned.
- [Project showcase notes](docs/project-showcase-notes.txt): project evidence and supporting showcase context.
- `src/PaddleWaves.ts` owns the bounded wake simulation drawn by `src/PoolRipples.ts`. Edit underline markers in both summary fields in `src/content.ts`.
- [Solid river cards](docs/river-card-redesign.md): matte cards, inset demo panel, paddle waves, visible-edge hulls, water effects and current verification.
- [Floating log refinement](docs/floating-log-refinement.md) (historical): generated bark provenance, contoured preview cuts, lift-and-expand handoff, phase-linked buoyancy, directional wakes and scoped verification.
- [Room asset plan](docs/room-asset-quality-plan.txt): historical asset exploration.
- [Leadership globe notes](docs/leadership-globe.md): content editing, procedural geography, render/shadow invalidation, measured overhead, interaction boundaries and museum restoration.
- [Responsive refinement](docs/responsive-refinement.md): six-section reading path, 75% capture boundaries, responsive sizing decisions and verification limits.
- [Contact refinement](docs/contact-refinement.md): compact matte card, page-wide toy coordinates, material mass, sprite variants and scoped verification.

## Runtime and page order

`index.html` loads `src/main.tsx`, which imports bundled fonts and global styles and renders `App` in React StrictMode. `App.tsx` composes the header, introduction, room, projects, about, leadership, contact (including résumé access), footer, and fallback detail dialog. Softball remains in the room/dialog, without a separate scrolling section; `PRODUCT.md` preserves its sentence for a future fun-fact feature.

Normal section navigation (`#projects`, `#about`, etc.) and object dialogs (`#desk/<id>`) are separate paths. The WebGL room has its own selected-object state. Preserve all three paths; do not merge their state as incidental cleanup.

## Change routing

All source paths below are relative to `src/` unless stated otherwise.

| Task | Start with | Related files / concerns |
| --- | --- | --- |
| Page order, header, intro copy, hash dialogs | `App.tsx` | Header buttons avoid native URL previews. `SectionNavigator.tsx` owns the longer header scroll. `App.tsx` dismisses the contact capsule on activation. `styles.css` owns its centered 0.7px hairline and the fixed-thickness navigation underlines. See also `SectionBuffer.tsx`. |
| Inter-section transition buffers | `SectionBuffer.tsx`, `page-sections.css` | Five `15dvh` (`15 * --fluid-vh`) `aria-hidden` solid cream-paper spacers between adjacent sections (no drawn divider lines or color-transition gradients); `useRoomMagnet.ts` clears adjacent buffers on room exit |
| Contact finale and footer | `ContactFinale.tsx`, `contactToys.ts`, `page-sections.css` | Wide/landscape screens balance `Let's connect!` + stacked tagline on the left beside the right-shifted card; narrow screens stack cleanly. `ContactBusinessCard.tsx` owns both faces, the dedicated sun-cast flipping `.contact-card-shadow`, the slow landing, 20-second onscreen idle auto-flip, and `cardflip` collision-release event; `Experiences.tsx` selects standalone/legacy cards; `contactToyLayout.ts` separates size/count/easing; native-scrolling toys share convex collisions; `ContactPresentation.tsx` owns planar roll and leadership-sun lighting/shadow variables |
| Portrait bubbles | `content.ts` for `DEFAULT_BUBBLES`, `FloatingBubble.tsx` for behavior | Measured content/portrait clearance and eased target placement; `projects-deck.css`, fluid size overrides in `page-sections.css` |
| Introduction, shared role, invitation, signoff, experience intro, skills and room journal | `content.ts` | Edit `profile`, `skillGroups` and `bookPages`. The fallback About dialog has separate biography and skills copy in `Experiences.tsx`. |
| Custom pointer | `CustomCursor.tsx` | `projects-deck.css` styles the dot, bounded ring and shared project arrow. Mouse updates batch per frame. Tab and Escape suppress pointerover until a mouse move or press. `tests/cursor.spec.ts` covers event bursts, native controls, keyboard and touch. `tests/page-sections.spec.ts` checks rail drag accuracy. |
| Section rail and scroll animation | `SectionNavigator.tsx` | `useSectionMagnet.ts` handles reading sections including Home; room/project hooks honor shared navigation; IDs match `App` |
| Shared capture boundary and easing | `scrollMotion.ts`, `useViscousScroll.ts` | 75% of the whole viewport; taller sections filling the whole viewport skip automatic capture/resize anchoring; viscous wheel damping (higher friction inside a section, lighter between sections, near-immediate stop on release) and critically-damped `sectionEase` |
| Shared scroll-settled input scheduling | `scrollSettled.ts` | One idle timer for wheel/scroll, pointer/touch/key release, layout changes and navigation completion; geometry checks happen after input settles |
| Projects, experience, contact data | `content.ts` | Single source of truth for projects (`category`, `<...>` underline `summary` and compact `shortSummary`, editable `skills`, `imageFocus`), experience and contacts; consumers in `Experiences`, `ProjectsDeck`, `FloatingProjectCards`, `App` |
| Project windows and expansion | `ProjectsDeck.tsx` | `project-showcase.css`, `RiverCardContent.tsx`, `TechIcons.tsx`, `ArchitectureGraph.tsx`. Standalone continuous overview, 500ms workflow dividers following the 16:9 video, optional architecture, Built with, What I built and a bottom-triggered sandbox with fixed matte-black rails, `drainSand.ts` granular flow and local sand-grain.svg and timber-grain.svg textures. The monitor shares ProjectWindow and mounts only the hero while inactive. Project-colored cursor in `CustomCursor.tsx` and `projects-deck.css`. Reversible glyph cutout, live river during entry and return, Left/Right project navigation and Escape focus restoration. |
| Project section scroll capture | `useProjectMagnet.ts` | 75% viewport coverage in either direction, interruption and release; independent of room magnet |
| Floating solid-card river, seam copies, elastic vertical drag, live landing ripple origins and resize physics | `FloatingProjectCards.tsx` | `RiverCardContent.tsx` shares matte faces with `ProjectsDeck.tsx`; `project-showcase.css` owns the one-second 85% preview with full-width 16:9 video, staggered vertical title and 1.2x lift; `poolPhysics.ts` resolves rounded visible-edge hulls without extra margins; `PoolRipples.ts` owns bounded crest/trough waves, droplets and duck wakes; `PoolBuoy.tsx` owns ring artwork. `FloatingRiverHandle` supplies the frozen landing pose for the reversible zoom. Historical wood sources remain preserved. See `docs/river-card-redesign.md`. |
| River previews and expanded video controls | `ProjectCardMedia.tsx` | Vite discovers `src/assets/project-videos/{full,preview}/<id>.mp4`. The card visibility and data-focused state drive playback across seam copies. Observe the card because its sliding video starts clipped. Matching posters/*.jpg files cover loading. ProjectDemo owns visibility autoplay, manual pause and frame-synchronized seeking for both readers. Translate the clipped fill separately from the native input. A hard gradient stop rounded 12 quarter-pixel positions to four painted states in Chrome. CustomCursor.tsx retains the arrow on .demo-timeline. See [file instructions](README.md#adding-a-project-demo). |
| Local project simulations | `ProjectSandboxes.tsx` | Local React state; no product backend; project evidence in `docs/project-showcase-notes.txt` |
| Past experiences (`#about`) | `WorkHistory`, `WorkStop`, `WorkTag`, `WorkPrint`, `SkillBars` and `useWorkMotion` in `Experiences.tsx`, `page-sections.css` | Keep `content.ts` roles oldest first. An optional `tag` adds a draggable milestone before its role. Measure all stops for the track and count only `.work-role` for photo placement. [Numbered photo folders](src/assets/experiences/README.md) hold the replacement images and captions. Split notes at natural wrapping points for `PhotoLettering.tsx`. The notebook reverses a copy. `SectionNavigator.tsx` keeps the rail on Experiences through the sticky interval. |
| Notebook biography, fallback leadership, contact and project browser | `Experiences.tsx` | `content.ts`, `styles.css` |
| PDF and transcript | `ResumePaper.tsx` | `public/resume.pdf`, `assets.ts`, lazy PDF.js compatibility viewer and matching worker. See [preview checks](README.md#checking-the-production-build). |
| Room composition, anchors, selection, surfaces | `RoomScene.tsx` | 0.5% intersection/document-visibility render gate. Fixed surfaces use one cached CSS matrix in `RoomScene.css` with Three.js depth masking. The monitor embeds `ProjectsDeck.tsx`, the desk card uses `ContactDetails` from `ContactBusinessCard.tsx`, and the travel book uses `roomAlbums.ts`. |
| Camera framing, flights, bounds, wheel exit | `RoomCamera.tsx` | Views from `RoomScene`; preserve saved overview pose |
| Magnetic alignment and viewport sizing | `useRoomMagnet.ts` | Capture/release, navigation, interruption |
| Corkboard selection, drag and pan | `RoomBoard.tsx` | First three supplied photos in `leadershipGlobeContent.ts`, static `PhotoLettering.tsx` strokes and camera target in `RoomScene` |
| Chair, gear, cup, glow | `RoomProps.tsx` | Procedural geometry/textures; dispose GPU resources |
| Bed, plush, shelves | `RoomFurnishings.tsx` | `roomAlbums.ts`, shelf labels and travel selection |
| Lighting and clock | `RoomLighting.tsx`, `RoomClock.tsx` | `RoomScene` owns lighting choice; visitor device time |
| Materials and keyboard | `RoomMaterials.tsx`, `RoomKeyboard.tsx` | Shared materials and canvas textures |
| Travel album content | `roomAlbums.ts` | Empty photo lists are intentional |
| Kopi fact | Root `fun-facts.json` | Used by `App` and `RoomScene` |
| Analytics UI/client | `analytics.ts`, `Experiences.tsx` | Optional endpoint; local preview otherwise; tolerate disabled storage |
| Analytics service | Root `cloud/worker.js` | `schema.sql`, `wrangler.jsonc`, `worker.test.mjs`; separate deployment |
| Build and hosting | Root `vite.config.ts`, `.github/workflows/` | Relative Vite base; manual Pages workflow |
| Browser checks against a build | Root `playwright.preview.config.ts` | Build first; preview port and optional WebGL disabling are documented in README; source-module import tests require the development config |

## Styles and assets

- `tokens.css`: shared colors and fonts.
- `styles.css`: imports tokens and project CSS, then defines global styles, ordinary sections, dialogs, and later intro sizing overrides.
- `page-sections.css`: loaded after `styles.css` in `main.tsx`; ordinary-section fluid sizing, contact/footer composition, physics landing area and draggable rail thumb.
- `projects-deck.css`: legacy filename for cursor, portrait, bubbles, section sizing, and navigation rail.
- `project-showcase.css`: floating collection, project windows, full-screen view, and local sandboxes. Imported by `ProjectsDeck.tsx`.
- `RoomScene.css`: room layout and projected-content overrides, imported by the lazy room module. Some selectors affect shared content.
- Preserve CSS source order during cleanup; repeated selectors can be intentional overrides.
- `assets.ts` prefixes public paths with Vite's base URL. Prefer it to root-relative paths.
- `public/assets/`: active portraits, desk and corkboard illustrations, project media and associated provenance. `public/resume.pdf` is the source résumé; `public/favicon.svg` is the icon.
- `src/assets/` holds leadership and experience photos plus the full videos, previews and posters in `project-videos/`. Vite bundles these files.
- [source-assets/](source-assets/) includes Git-ignored local recording masters in `project-videos/` alongside originals, retired artwork, unused portrait sizes and associated provenance outside the public directory. See [asset guidance](README.md#editing-and-assets).
- Root `Personal Photo.JPG` is the supplied portrait. Keep originals and provenance even when runtime code uses derivatives.
- `dist/`, `node_modules/`, `test-results/`, `playwright-report/`, `.impeccable/review/`, and `*.tsbuildinfo` are generated and ignored.

## Verification

Cursor measurement (2026-12-21, desktop Chrome production preview): `tests/cursor.spec.ts` dispatched 100 mouse moves before one animation frame. Cursor style mutations fell from 201 to 2 with the dot at the final coordinates. This measures batched DOM writes only. Use the rail drag check for pointer accuracy under capture.

Use `npm.cmd` on Windows if PowerShell blocks npm scripts. Dependencies and Chrome must be installed for the browser suite.

| Command / test | Coverage |
| --- | --- |
| `npm run build` | TypeScript and production Vite build |
| `node node_modules/typescript/bin/tsc --noUnusedLocals --noUnusedParameters` | Check local declarations and parameters. Separately verify exports against application and test imports. |
| `npm run preview` | Serves the existing `dist/` locally; rebuilding and public deployment are separate actions |
| `npm test -- --retries=0` | Existing desktop/mobile Chrome suite, one attempt per test |
| `tests/experience.spec.ts`, `tests/experience-photos.spec.ts` | Side-by-side profile fit in narrow and shallow windows, 10–90% visibility, Accenture text after snapping to the end, role height and text/photo overlap across viewport sizes, opening layout, partially visible prints, reload from the last role (`index.html` and `useWorkMotion`), track alignment, print timing, tilt and orientation, handwriting, sticky profile and skill tooltips. Works on production preview. |
| `npm test -- --config playwright.preview.config.ts tests/leadership-render-cost.spec.ts --workers=1 --retries=0` | Production-preview WebGL submission budget and preserved flight/input redraw; build first |
| `node --test cloud/worker.test.mjs` | Worker validation, origin/auth checks and aggregates with mocks |
| `tests/floating-log-refinement.spec.ts` | Legacy filename: solid-card copy bounds, shared-face expansion continuity, delayed prop landing waves and reduced-motion clearing; water instrumentation needs Vite source-module imports |
| `tests/river-cards.spec.ts` | Matte preview sizing at desktop/phone/landscape, paddle origins, buoy slide order and collar alignment, resting image-free cards, keyboard preview/open/close, vertical title bounds, hover scale, centered title flight, sealed landing and wave/reduced-motion states. The elastic return test uses Vite source modules to track both banks, re-grabs and successive crest origins. |
| `tests/projects-showcase.spec.ts` | Video dimensions, matching duration and missing-demo fallback on desktop, Veasna hover resume, first-visible autoplay, manual pause, timeline cursor and seeking with supplied clips, floating-card entrance, independent drift, exact edge wrapping, free repositioning, bidirectional 75% re-alignment, persistent card preview until pointer exit (props retain five-second hover expiry), non-opening floating objects (target #project-card-duck for focus checks because multiple ducks share an accessible name), weighted contacts, lifted-object exclusion, responsive swimming ducks and reduced-motion ripples, drag separation and keyboard rearrangement, continuous resize, fixed viewport height, colour continuity, local sandbox flows, reduced motion, continuous showcase and modal focus |
| `tests/page-sections.spec.ts` | Rail drag and keyboard, bidirectional 75% capture, tall-content reading, contact/footer sizing, bottom-only staggered physics release, silhouette pile bounds, lifting/releasing toys, new-tab PDF access and card collision, one-time playback, reduced motion, resize and WebGL fallback |
| `tests/contact-plane.spec.ts` | Development-server solver instrumentation: shared contacts, independent size/count, stable scroll/resize/sleep, supported-body fall while turning and safe card-collision restoration; no production debug API |
| `tests/contact-card-flip.spec.ts` | Tilted edge captures, stacked invitation spacing, portrait geometry, centered mounted reverse, directional/interrupted flips and slow landing, short-window right-hand invitation, reverse tilt, focus/inert/reduced motion and native PDF access; supports production previews |
| `tests/responsive-refinement.spec.ts` | Six-section content path, active marker hover/focus, all-section 75% capture, tall interiors, responsive composition bounds, resize type interpolation, reduced motion and synthesized touch rail dragging |
| `tests/homepage-performance.spec.ts` | Fractional room-edge rendering suspension, hover search budget, room wake and re-suspend; supports production previews |
| `tests/homepage-refinement.spec.ts` | Header underline and section landings, contact capsule dismissal and reopening, four viewport bubble/copy bounds, edited copy, portrait expansion, eased drag release, radial-only portrait hover and reduced-motion phone reflow |
| `tests/scroll-performance.spec.ts` | Native portrait/bubble attachment, offscreen polling suspension, asymmetric easing/interruption, media-row overflow and duck-label attachment |
| `tests/scroll-settle.spec.ts` | Tall full-viewport reading positions near either edge across all six sections, repeat capture after trailing input/navigation, no magnet layout polling during scroll bursts, Escape release/re-arm, moving ducks/ripples and reduced-motion clearing; supports production previews without source-module imports |
| `tests/portfolio.spec.ts` | Local-time lighting, hanging signs, room content, PDF, analytics entrance, navigation, WebGL fallback |
| `tests/room-controls.spec.ts` | Magnetic capture, camera bounds/gestures, focused toolbar labels and restoration, reduced-motion portrait and landscape surfaces. Also run the animated project screen case in `tests/portfolio.spec.ts` to catch painted content drifting from click targets after flight. |
| `tests/room-lighting.spec.ts` | Lighting switching and retained room state |
| `tests/room-reading.spec.ts` | PDF sharpness/framing and corkboard zoom |
| `tests/room-return.spec.ts` | Camera continuity and saved overview restoration |

`playwright.config.ts` starts Vite on port 5173 and may reuse an existing server; confirm it belongs to this repo. Tests write screenshots but do not provide a comprehensive visual regression baseline. Lighting coverage assumes an initial light room although runtime initialization follows the device clock. A passing build alone does not establish browser behavior.

For cleanup, run each chosen check once without retries. Follow the user's current check limits; documentation-only cleanup does not require rerunning the browser suite.

Earlier project-river evidence (2026-12-18): solid cards, both finish candidates, focused desktop/touch checks and scoped existing water/contact checks passed; the independent review returned ship at the river-card scope. [Current evidence and capture pitfalls](docs/river-card-redesign.md). Whole-site and physical-device performance remain unverified.

Historical evidence (leadership/project refinements completed 2026-12-17; reconciled 2026-12-18): the final production builds and focused cases passed at their recorded scopes. Leadership has three applicable cases; the project river has seven across final scoped runs. The corrected handoff received an independent ship Verdict Pass for title/media continuity. [Current handover](docs/handover.md) lists ownership gaps, pending whole-site/device checks and documentation reconciliation; detailed evidence remains in the feature notes. No application checks were rerun for the documentation-only handover task.

Earlier runtime evidence (2026-12-16; predates the replacement log transition and does not describe the current dist/ build): `npm run build` (`tsc -b && vite build`) and `git diff --check` passed on the current `dist/` build. Offline headless Chrome verification against `dist/` confirmed: (1) `#projects` scroll `RecalcStyleDuration` reduced `23×` (`9.41s → 0.41s`, `16.7ms` median frame time, `0` idle layouts); (2) full-screen macOS showcase on `--paper` with deep green/blue/brown project accents, top-aligned expandable `How it works` with full-height unrounded transparent construction tape, unobstructed Architecture edge labels, constant-speed rAF tech-stack marquee (`42s` cycle, smooth `0.5×` hover slowdown, centered neon hover), and two-finger swipe navigation; (3) 5-layer solid-shaded 3D title-tunnel fly-through preserving all card text/artwork, clean `Esc` focus restoration to `#projects` (`focusedCards: 0`), river-center splash-plop landing, `1.7×` larger small-element minimums at `1440×900`, and `0` page errors. Note: the full localhost Playwright suite (`npm test`) was not run during these sandboxed checks; run it locally before a public release.

Earlier runtime evidence (2026-12-12): the tall-section capture clarification passed a production build and all ten desktop/mobile scroll-settle cases, including 24 near-edge full-viewport reading positions. Earlier separate production runs passed eight focused leadership cases and eight scroll-settle cases. These are scoped runs, not a full-suite result. The leadership probe reduced parked WebGL submissions by about 94%; this is not an in-flight or whole-site FPS measurement. Detailed evidence and remaining limits live in the topic notes above.

Workspace upkeep (2026-12-12): `playwright.preview.config.ts` replaces ignored preview configs; README records reproducible commands and environment options. Disposable test output/build metadata and obsolete review mutation helpers were removed. The production build, source assets, provenance, archives, dependencies, review evidence and existing application edits were preserved. Cleanup changes documentation/test setup only; the runtime evidence above predates this cleanup.

Cleanup verification used one pass: `git diff --check` passed; all 28 local links across seven first-party Markdown files resolved; AGENTS.md remained within 50 lines; preview-config discovery listed all ten selected desktop/mobile leadership-render-cost and scroll-settle cases. Browser tests and the application build were not rerun for this cleanup.

## Known boundaries

Read the known gaps in `DESIGN.md` before touching parts 1–3. Preserve the UI during structural cleanup. Resolve naming discrepancies and simulated content in a dedicated content/UI change. Cloud tests use mocks, not a deployed service. Secrets stay outside the repo; only the public analytics endpoint may use a `VITE_` variable.

## Leadership globe ownership

- `src/LeadershipGlobe.tsx`: lazy globe, photo inspection and matte comment, per-photo device likes, wall-reveal tagline, trail and accessible photo list/fallback. `src/leadershipGlobeScene.ts` sizes expanded prints, reserves label clearance and aligns the narrow inspection row. `src/cardTilt.ts` shares pointer normalization, tilt limit and easing between expanded prints and floating project cards. `src/PhotoLettering.tsx` draws the reversible marker strokes for letters, digits 0-9 and punctuation and sets character spacing.
- `tests/leadership-photo.spec.ts`: caption timing, comment width and typography at 320px, 880px and 1440px+, comment interaction, reload persistence, reduced motion and responsive photo captures.
- `src/leadershipGlobeScene.ts`: 320×224 raised terrain, instanced moss, photo placement, 3D pin fly-out/soft-return & curved-to-flat photo expansion choreography, continent-locked plane hold during photo inspection, cached print and comment layout, projected ink alignment, lighting/shadow invalidation (self-shadows on globe/prints/aircraft, no background wall shadow plane), cached resize dimensions, rotation/momentum, random inland flights, plane speech-bubble triggers (first visit & 15s inactivity, dismissed on screen interaction), stable framing, visibility suspension and GPU cleanup. Unchanged scenes reuse the rendered result while the flight clock advances; uses the existing Three.js dependency.
- `src/leadershipSpeechBubble.ts`: 3D clay white comic-oval speech bubble ("Drag to rotate, click to inspect!") with mirrored left/right sharp curved tails, random unblocked spawn side selection, automatic pop-down/pop-up side switching when blocked by the globe, plane-proportional sizing, cockpit tracking with +80% standoff, smooth plane-overlap avoidance, and natural behind-globe depth occlusion.
- `src/leadershipGlobeMaterial.ts`: analytic antialiased moss/ice/coast shading, wind-band/gyre current fronts, reflective water and generated PMREM sky; owns environment disposal. The scene adds instanced moss cushions and polar geometry.
- `src/leadershipJourney.ts`: per-section destination/snapshot channel, phase-specific flight clock, early descent/glide/flare profile, shared station lock state and 10-20 second ground-stop sampling; the globe owns time and the trail subscribes.
- `src/leadershipPlane.ts`: shared 6,224-triangle procedural Three.js aircraft model for globe and trail; trail artwork is rendered once and cached as CPU pixels for remounts; no new asset or dependency.
- `src/leadershipFlightPath.ts`: spherical Dubins-style flight paths with wide constant-radius banking turns (`0.44` rad turning radius), retained nose direction, and exact arc-length parameterization.
- `src/leadershipSun.ts`: shared visitor-local 24-hour sun orbit for leadership globe lighting, trail shadows and the contact lamp/card-shadow direction.
- `tests/leadership-refinement.spec.ts`: responsive heading/sign clearance and aircraft sizing, wide-window word-to-globe spacing/fluid type/panoramic balance, desktop/mobile visual captures and clock-driven lighting.
- `tests/leadership-render-cost.spec.ts`: real WebGL submission budget while parked, continuing ground-stop clock, and redraw/linked-clock preservation during flights and keyboard exploration; works against a production preview.
- `src/LeadershipTrail.tsx`: responsive measured route, on-path station marks, semantic labels, shortest-loop flight and two-ended seam copies. Paints synchronously from shared flight samples, reuses parked geometry, and owns its aircraft host/mount/cleanup independently of the globe lifecycle.
- `src/LeadershipGlobe.css`: scoped globe composition, trail, photo comment, fallback and responsive styles; standalone #leadership viewport sizing and height-limited wide-window typography. `leadershipGlobeScene.ts` measures the rightmost tagline word for close resting framing and panoramic balance. Its lower fade meets Contact on shared cream paper; `src/page-sections.css` owns the localized warm contact light and surface.
- `src/leadershipPhotos.ts` resolves filenames in `src/assets/leadership/` using Vite. Experiences uses sibling `src/assets/experiences/` and can borrow a labelled placeholder by leadership ID.
- `src/leadershipGlobeContent.ts`: editable group text, factual photo membership, optional `takenOn` date (YYYY-MM-DD, blank hides it) and provisional `placementId`, paths, descriptions and aspect ratios; orientation is always geographic north. The room board takes the first three images. Only globe content remains in the schema; geography and local photo offsets belong to `leadershipGlobeScene.ts`.
- `source-assets/leadership-board/`: retained cork tile and provenance from the prior surface; the globe creates its material procedurally. Original/shared assets are unchanged.
- `tests/leadership-linked-flight.spec.ts`: flight-profile math, random automatic and immediate manual trips, shared arrival time, station lock/drag-touch-keyboard release, midair retargeting/resize, offscreen pause, enlarged footprint and reduced-motion landing. Uses Playwright virtual time to exercise full slow flights without long wall-clock sleeps.
- `tests/leadership-globe.spec.ts`: rotation/momentum, elastic pole limits, trail clearance/70% inactive visible-width cap, touch/drag, trail/Home reset, flight acceleration/landing, unclipped mobile inspection, direct canvas inspection/framing, semantic photo/sign/focus access, image/WebGL failure, storage isolation, resize, reduced motion and native section exits.
- `node tests/leadership-plane-live-update.mjs`: regression requiring local Vite on 5173. Temporarily replaces the navigator's aircraft host through a source edit, verifies four populated canvases return while the original globe stays mounted, then restores the exact source. Refuses to overwrite concurrent edits; run separately from other source-changing work.
- [Editing and museum restoration](docs/leadership-globe.md): content examples and safe archive use.
- [Museum archive](docs/archives/leadership-museum-2026-12-08.zip): frozen source, tests, assets and read-only dependency/integration context, with hashes and RESTORE.md. Not part of the app or active suite.
- The 3D board uses globe photographs. The fallback #desk/leadership dialog retains the milestones in `Experiences.tsx`. `useSectionMagnet.ts` owns section alignment.

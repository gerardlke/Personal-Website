# Repository map

Start here when making changes. Read the row for the affected feature, then its source and relevant test. A whole-repository scan is unnecessary for routine edits. Update this map when ownership or entry points change.

## Documentation

| File | Use it for |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Short instructions for each coding session |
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

- [Project showcase notes](docs/project-showcase-notes.txt): project evidence and supporting showcase context.
- [Room asset plan](docs/room-asset-quality-plan.txt): historical asset exploration.
- [Leadership globe notes](docs/leadership-globe.md): content editing, procedural geography, interaction boundaries and museum restoration.

## Runtime and page order

`index.html` loads `src/main.tsx`, which imports bundled fonts and global styles and renders `App` in React StrictMode. `App.tsx` composes the header, introduction, room, projects, about, softball, leadership, résumé, contact, footer, and fallback detail dialog.

Normal section navigation (`#projects`, `#about`, etc.) and object dialogs (`#desk/<id>`) are separate paths. The WebGL room has its own selected-object state. Preserve all three paths; do not merge their state as incidental cleanup.

## Change routing

All source paths below are relative to `src/` unless stated otherwise.

| Task | Start with | Related files / concerns |
| --- | --- | --- |
| Page order, header, intro copy, hash dialogs | `App.tsx` | `SectionNavigator.tsx`, `styles.css` |
| Contact finale and footer | `ContactFinale.tsx`, `contactToys.ts`, `page-sections.css` | `App.tsx` owns contact/footer composition; bottom-triggered Matter.js drop, flat-color sprites, silhouette collisions and pointer constraints; `ContactPresentation.tsx` owns the shared visible/physical card tilt |
| Portrait bubbles | `FloatingBubble.tsx` | `projects-deck.css`, intro overrides in `styles.css` |
| Custom pointer | `CustomCursor.tsx` | Cursor rules in `projects-deck.css` |
| Section rail and scroll animation | `SectionNavigator.tsx` | `useSectionMagnet.ts` handles later sections; room/project hooks honor shared navigation; IDs match `App` |
| Projects, experience, contact data | `content.ts` | Consumers in `Experiences`, `ProjectsDeck`, `App` |
| Project windows, tabs, expansion | `ProjectsDeck.tsx` | `project-showcase.css`; standalone and embedded room use |
| Project section scroll capture | `useProjectMagnet.ts` | 75% entry / 80% departure alignment, interruption and release; independent of room magnet |
| Floating project pool, seam copies, drag and resize physics | `FloatingProjectCards.tsx` | `ProjectsDeck.tsx`, `project-showcase.css`, colours in `tokens.css`; `poolPhysics.ts` owns prop contacts, `PoolRipples.ts` owns water strokes, `PoolBuoy.tsx` owns ring artwork |
| Card demo previews and media fallback | `ProjectCardMedia.tsx` | Optional `videoUrl` in `content.ts`; replacement instructions in README |
| Local project simulations | `ProjectSandboxes.tsx` | Local React state; no product backend; project evidence in `docs/project-showcase-notes.txt` |
| Biography, timeline, contact, fallback project browser | `Experiences.tsx` | `content.ts`, `styles.css`; milestones also feed room board |
| PDF and transcript | `ResumePaper.tsx` | `public/resume.pdf`, `assets.ts`; lazy PDF.js and worker |
| Room composition, anchors, selection, surfaces | `RoomScene.tsx` | `RoomScene.css`; includes book, signs, shell, fallback |
| Camera framing, flights, bounds, wheel exit | `RoomCamera.tsx` | Views from `RoomScene`; preserve saved overview pose |
| Magnetic alignment and viewport sizing | `useRoomMagnet.ts` | Capture/release, navigation, interruption |
| Corkboard selection, drag and pan | `RoomBoard.tsx` | Milestones in `Experiences`; camera target in `RoomScene` |
| Chair, gear, cup, glow | `RoomProps.tsx` | Procedural geometry/textures; dispose GPU resources |
| Bed, plush, shelves | `RoomFurnishings.tsx` | `roomAlbums.ts`, shelf labels and travel selection |
| Lighting and clock | `RoomLighting.tsx`, `RoomClock.tsx` | `RoomScene` owns lighting choice; visitor device time |
| Materials and keyboard | `RoomMaterials.tsx`, `RoomKeyboard.tsx` | Shared materials and canvas textures |
| Travel album content | `roomAlbums.ts` | Empty photo lists are intentional |
| Kopi fact | Root `fun-facts.json` | Used by `App` and `RoomScene` |
| Analytics UI/client | `analytics.ts`, `Experiences.tsx` | Optional endpoint; local preview otherwise; tolerate disabled storage |
| Analytics service | Root `cloud/worker.js` | `schema.sql`, `wrangler.jsonc`, `worker.test.mjs`; separate deployment |
| Build and hosting | Root `vite.config.ts`, `.github/workflows/` | Relative Vite base; manual Pages workflow |

## Styles and assets

- `tokens.css`: shared colors and fonts.
- `styles.css`: imports tokens and project CSS, then defines global styles, ordinary sections, dialogs, and later intro sizing overrides.
- `page-sections.css`: loaded after `styles.css` in `main.tsx`; ordinary-section fluid sizing, contact/footer composition, physics landing area and draggable rail thumb.
- `projects-deck.css`: legacy filename for cursor, portrait, bubbles, section sizing, and navigation rail.
- `project-showcase.css`: floating collection, project windows, full-screen view, and local sandboxes. Imported by `ProjectsDeck.tsx`.
- `RoomScene.css`: room layout and projected-content overrides, imported by the lazy room module. Some selectors affect shared content.
- Preserve CSS source order during cleanup; repeated selectors can be intentional overrides.
- `assets.ts` prefixes public paths with Vite's base URL. Prefer it to root-relative paths.
- `public/assets/`: portrait derivatives, desk references, corkboard, and image-generation provenance JSON. `public/resume.pdf` is the source résumé; `public/favicon.svg` is the icon.
- Root `Personal Photo.JPG` is the supplied portrait. Keep originals and provenance even when runtime code uses derivatives.
- `dist/`, `node_modules/`, `test-results/`, `playwright-report/`, `.impeccable/review/`, and `*.tsbuildinfo` are generated and ignored.

## Verification

Use `npm.cmd` on Windows if PowerShell blocks npm scripts. Dependencies and Chrome must be installed for the browser suite.

| Command / test | Coverage |
| --- | --- |
| `npm run build` | TypeScript and production Vite build |
| `npm test -- --retries=0` | Existing desktop/mobile Chrome suite, one attempt per test |
| `node --test cloud/worker.test.mjs` | Worker validation, origin/auth checks and aggregates with mocks |
| `tests/projects-showcase.spec.ts` | Floating-card entrance, independent drift, exact edge wrapping, free repositioning, direction-aware 75%/80% re-alignment, five-second hover expiry, non-opening floating objects, weighted contacts, lifted-object exclusion, responsive swimming ducks and reduced-motion ripples, drag separation and keyboard rearrangement, continuous resize, fixed viewport height, colour continuity, local sandbox flows, reduced motion, tabs and modal focus |
| `tests/page-sections.spec.ts` | Rail drag and keyboard, bidirectional 80% capture, tall-content reading, contact/footer sizing, bottom-only staggered physics release, silhouette pile bounds, lifting/releasing toys, new-tab PDF access and card collision, one-time playback, reduced motion, resize and WebGL fallback |
| `tests/portfolio.spec.ts` | Local-time lighting, hanging signs, room content, PDF, analytics entrance, navigation, WebGL fallback |
| `tests/room-controls.spec.ts` | Magnetic capture, camera bounds/gestures, responsive surfaces |
| `tests/room-lighting.spec.ts` | Lighting switching and retained room state |
| `tests/room-reading.spec.ts` | PDF sharpness/framing and corkboard zoom |
| `tests/room-return.spec.ts` | Camera continuity and saved overview restoration |

`playwright.config.ts` starts Vite on port 5173 and may reuse an existing server; confirm it belongs to this repo. Tests write screenshots but do not provide a comprehensive visual regression baseline. Lighting coverage assumes an initial light room although runtime initialization follows the device clock. A passing build alone does not establish browser behavior.

For the repository cleanup the user requested one verification pass. Run each chosen check once without retries. For later tasks, follow their current verification instructions.

## Known boundaries

Read the known gaps in `DESIGN.md` before touching parts 1–3. Preserve the UI during structural cleanup. Resolve naming discrepancies and simulated content in a dedicated content/UI change. Cloud tests use mocks, not a deployed service. Secrets stay outside the repo; only the public analytics endpoint may use a `VITE_` variable.

## Leadership globe ownership

- `src/LeadershipGlobe.tsx`: standalone section 6, lazy globe lifecycle, pointer/touch/keyboard access, two-state photo inspection, museum rope/spring sign, map trail and accessible photo list/fallback.
- `src/leadershipGlobeScene.ts`: procedural raised continents, globe texture, lighting/shadows, photo placement, rotation/momentum, random inland aircraft flights, stable scroll framing, visibility suspension and GPU cleanup; uses the existing Three.js dependency.
- `src/leadershipGlobeMaterial.ts`: analytic antialiased moss/ice/coast shading, wind-band/gyre current fronts, reflective water and generated PMREM sky; owns environment disposal. The scene adds instanced moss cushions and polar geometry.
- `src/leadershipJourney.ts`: per-section destination/snapshot channel, phase-specific flight clock, early descent/glide/flare profile, shared station lock state and 10-20 second ground-stop sampling; the globe owns time and the trail subscribes.
- `src/leadershipPlane.ts`: shared procedural Three.js aircraft model for the globe and top-view journey trail; no raster asset or new dependency.
- `src/LeadershipTrail.tsx`: responsive pixel-measured route, on-path station marks, clear semantic labels, damped shortest-loop flight and two-ended seam copies. Owns its aircraft host and plane mount/cleanup, independently of the globe lifecycle; `leadershipPlane.ts` caches CPU pixels for remounts.
- `src/LeadershipGlobe.css`: scoped globe composition, trail, hanging sign, fallback and responsive styles; standalone #leadership viewport sizing. `src/page-sections.css` owns the short contact-background fade joining its lower illumination to the next section.
- `src/leadershipGlobeContent.ts`: editable group text, factual photo membership, optional provisional `placementId`, paths, descriptions and aspect ratios; orientation is always geographic north. Only globe content remains in the schema; geography and local photo offsets belong to `leadershipGlobeScene.ts`.
- `public/assets/leadership-board/`: retained cork tile and provenance from the prior surface; the globe creates its material procedurally. Original/shared assets are unchanged.
- `tests/leadership-linked-flight.spec.ts`: flight-profile math, random automatic and queued manual trips, shared arrival time, station lock/drag-touch-keyboard release, midair retargeting/resize, offscreen pause, enlarged footprint and reduced-motion landing. Uses Playwright virtual time to exercise full slow flights without long wall-clock sleeps.
- `tests/leadership-globe.spec.ts`: rotation/momentum, elastic pole limits, trail clearance/70% inactive visible-width cap, touch/drag, trail/Home reset, flight acceleration/landing, unclipped mobile inspection, direct canvas inspection/framing, semantic photo/sign/focus access, image/WebGL failure, storage isolation, resize, reduced motion and native section exits.
- `node tests/leadership-plane-live-update.mjs`: regression requiring local Vite on 5173. Temporarily replaces the navigator's aircraft host through a source edit, verifies four populated canvases return while the original globe stays mounted, then restores the exact source. Refuses to overwrite concurrent edits; run separately from other source-changing work.
- [Editing and museum restoration](docs/leadership-globe.md): content examples and safe archive use.
- [Museum archive](docs/archives/leadership-museum-2026-12-08.zip): frozen source, tests, assets and read-only dependency/integration context, with hashes and RESTORE.md. Not part of the app or active suite.
- Room `RoomBoard.tsx`, milestone content and #desk/leadership retain their existing ownership. `useSectionMagnet.ts` still owns section alignment.

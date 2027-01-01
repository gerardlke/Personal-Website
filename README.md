# Gerard’s Desk

A React + TypeScript portfolio with an editorial introduction, an interactive Three.js room, and a scrollable project deck and personal story.

Start with [index.md](index.md) to find the files for a change. [PRODUCT.md](PRODUCT.md) records product context, [DESIGN.md](DESIGN.md) records design direction, and [AGENTS.md](AGENTS.md) gives short coding-session instructions.

## Run and check

For a responsibility transfer or a fresh chat, read [the current handover](docs/handover.md). Invoke `$handover` to reconcile the relevant documentation and prepare the next transfer. The maintained skill source is [.agents/skills/handover/SKILL.md](.agents/skills/handover/SKILL.md); an installed personal copy under `$CODEX_HOME/skills/handover` (default `~/.codex/skills/handover`) enables reuse outside this repository. After editing the maintained source, explicitly sync its `SKILL.md`, `agents/openai.yaml` and `assets/handover-template.md` to the personal copy. New skill discovery may require a new chat or app refresh.

```sh
npm install
npm run dev
npm run build
npm run preview
npm test
node --test cloud/worker.test.mjs
```

Use `npm.cmd` in Windows PowerShell when script execution is restricted. Browser tests use installed Google Chrome. The production build is in `dist/`.

`npm run build` creates optimized static files; it does not deploy them or change the running development server. `npm run preview` serves `dist/` locally for production-behavior checks (rebuild after source changes). Publish `dist/` through the existing deployment workflow. The production React/Vite runtime removes development/HMR overhead; animation, layout and GPU costs still need runtime fixes. Preview is a local review server, not the public production host.

If PowerShell reports that `npm.ps1` cannot be loaded, run `npm.cmd run dev` instead; no execution-policy change is needed. If that reports that `vite` is not recognized, install the locked dependencies with `npm.cmd ci`, then run `npm.cmd run dev` again. Keep the terminal open and use the local URL printed by Vite.

### Local production preview on Windows

From the repository folder in PowerShell, run these commands separately:

```powershell
npm.cmd run build
npm.cmd run preview -- --port 4173 --strictPort
```

Open <http://127.0.0.1:4173/> and keep that terminal open. Stop it with Ctrl+C. The development server on port 5173 can remain open, but use 4173 to review the production build. After editing source, build again and refresh the preview tab; preview does not apply source edits automatically. If dependencies are missing, run `npm.cmd ci` first. If 4173 is occupied, use `--port 4174 --strictPort` and open that port instead. This serves locally and does not publish the site.

### Checking the production build

After `npm run build`, run a targeted browser check against the built site:

```sh
npm test -- --config playwright.preview.config.ts tests/leadership-render-cost.spec.ts --workers=1 --retries=0
```

The config starts or reuses a local preview on port 4173. Set `PLAYWRIGHT_PREVIEW_PORT=4174` to use a preview already running there. WebGL is enabled by default. For DOM/Canvas isolation, set `PLAYWRIGHT_DISABLE_WEBGL=1` and select `tests/scroll-settle.spec.ts`; unset it before globe checks. In PowerShell, set variables with `$env:PLAYWRIGHT_PREVIEW_PORT='4174'` and remove them with `Remove-Item Env:\PLAYWRIGHT_PREVIEW_PORT` when finished.

Tests that import `/src/...` modules, including the easing case in `scroll-performance.spec.ts`, need the default development-server config. The test map and scoped verification evidence are in [index.md](index.md). Avoid running GPU browser checks concurrently with a build on a resource-constrained machine.

If the résumé shows its load error with the PDF present, check both PDF.js imports in `src/ResumePaper.tsx`. Chrome 131 lacks `Uint8Array.prototype.toHex` in the standard worker and `Map.prototype.getOrInsertComputed` in the viewer. Use the matching compatibility builds from the installed package. After a PDF.js upgrade, check rendering, transcript, download and page framing against the production build.

```sh
npm test -- --config playwright.preview.config.ts tests/portfolio.spec.ts tests/room-reading.spec.ts --workers=1 --retries=0 -g "room stories, PDF|document framing"
```

Generated test output, TypeScript build metadata and `.impeccable/review/` scratch files are ignored and disposable. Preserve source assets, provenance, archives and skill configuration. Keep `dist/` when reviewing a build; rebuilding replaces it.

## Explore

- Explore a modeled room inspired by the supplied bedroom reference: floating shelves, an enlarged walnut desk, raised monitor and corkboard, gray wall, ergonomic chair, wall-mounted softball gear, bed and pig plush. Click objects to move the camera; the object navigation provides keyboard access.
- Book: a hinged cover opens to three chapters, with physical page turns and Left/Right keyboard controls. Mobile frames one readable page.
- The monitor uses the shared project deck. Activate the monitor to use the same continuous reader, arrows, video, workflow and sandbox as an expanded river card. Closing or minimizing returns to the room.
- Résumé: the original two-page PDF rendered directly onto paper using lazily loaded PDF.js. Includes download and an accessible text version, with no embedded PDF viewer.
- The corkboard displays the first three supplied photographs and handwritten titles from `src/leadershipGlobeContent.ts`. Adjust the positions in `RoomBoard.tsx` when adding prints. Select a print to zoom, then drag or use the arrow keys to pan.
- The desk card shares the contact front, portrait, links and résumé with the standalone card. The travel albums use `src/roomAlbums.ts` and show a bound empty page until photos are supplied.
- Iced kopi: reveals “My current favorite drink: Kopi C Peng Siu Dai”.
- Owner Easter egg: type **stats** outside an input. A direct route also exists at `#desk/analytics`.

All regular sections are readable by scrolling. Text navigation goes to sections. Room interactions stay in the room; Back to the room restores the previous overview camera and focus. In the overview, Escape releases magnetic alignment. The room captures after scrolling settles at 75% viewport coverage from either direction, fits the live viewport, and can recapture after a small departure. Reading sections preserve free scrolling through tall content. Wheel zoom, left-drag rotation and right-drag pan have bounded ranges. A new wheel gesture beyond a zoom limit leaves the room. Existing `#desk/...` links and portfolio buttons open accessible detail views. Reduced motion makes camera and book transitions immediate; remaining motion gaps are recorded in DESIGN.md.

The room is lazy-loaded with React Three Fiber and Drei. It uses demand rendering, pauses offscreen, caps pixel density at 1.5, and provides content buttons when WebGL is unavailable. Object surfaces use world-anchored HTML, with inactive surfaces made inert and focused reading surfaces rendered sharply at rest. No external models, font CDN, or running backend are required.

Library references: [React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/installation), [Drei HTML surfaces](https://drei.docs.pmnd.rs/misc/html).

## Hosting on GitHub Pages

The app uses relative asset paths and hash routes, supporting both repository subpaths and custom domains. GitHub Pages is static hosting, so optional analytics runs separately in the cloud. [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

1. Push the repository to GitHub when ready.
2. In repository Settings → Pages, select **GitHub Actions** as the source.
3. Run **Deploy portfolio to GitHub Pages** manually from Actions. It builds and publishes `dist/`.

The workflow is manual-only. Before committing, review `git diff --cached --stat` and `git diff --cached --check`. Stage new source, tests and required media explicitly. Keep local credentials, test output, build caches and unrelated tool updates out of portfolio commits.

## Optional cloud analytics

Without `VITE_ANALYTICS_ENDPOINT`, the hidden dashboard explicitly shows **browser-local preview activity**. It does not represent other visitors. Storage being unavailable never blocks the site.

`cloud/worker.js` supplies a Cloudflare Worker with D1 aggregate storage, allowed-origin checks, event validation, request limits and owner authentication. No names, emails, identifiers, or full URLs are stored. IPs are used only by the platform’s rate limiter, not written to D1. Counts are page loads and interaction events, not unique people; automated requests can inflate counts. The frontend respects Do Not Track. Cloud data is retained for 90 days.

To enable it later:

1. Install/authenticate Cloudflare’s Wrangler CLI using your own account.
2. From `cloud/`, run `npx wrangler d1 create gerard-portfolio-analytics`. Put the returned database ID in `wrangler.jsonc`.
3. Set `ALLOWED_ORIGIN` to your exact deployed site origin (no repository path or trailing slash).
4. Run `npx wrangler d1 execute gerard-portfolio-analytics --remote --file=schema.sql`.
5. Run `npx wrangler secret put ADMIN_TOKEN` and enter a strong owner key. **Never place this secret in a VITE_ variable or commit it.**
6. Run `npx wrangler deploy`.
7. Add a GitHub repository **variable** named `VITE_ANALYTICS_ENDPOINT` containing your Worker URL, then rerun the Pages workflow. For local testing, put this public endpoint URL in `.env.local`; it is not a credential.
8. Open the hidden dashboard and enter the owner key. The key is kept only in memory, cleared after a successful load, and never persisted in browser storage.

The frontend is independently hostable; analytics does not require your computer to stay running. Cloud provisioning and a deployed integration smoke test are still required. Unit tests cover handler behavior with a mock database, not a live Cloudflare deployment. Sources: [D1 setup](https://developers.cloudflare.com/d1/get-started/), [rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

## Editing and assets

Follow the [section-by-section editing guide](docs/editing-content.md) for copy, photos, videos and résumé changes. Edit `profile`, `DEFAULT_BUBBLES`, `bookPages` and `skillGroups` in `src/content.ts`. Bubble placement remeasures text after wrapping. The header contact capsule reuses the destinations in `contacts`. Header buttons intentionally avoid browser URL-preview popups; section actions scroll locally and social actions open their destinations directly.

`src/content.ts` holds project/experience/contact data; `src/Experiences.tsx` holds milestone slots and shared content; `src/App.tsx` holds page composition and section order. `src/RoomScene.tsx` composes the room. The style ownership and remaining modules are mapped in [index.md](index.md). The original résumé retains its supplied contact information.

Keep source material in [source-assets/](source-assets/) outside the static build. This includes the original leadership photos, unused portrait sizes, earlier duck illustrations, cork texture, desk reference and generated bark with their available provenance. Files in this directory are still visible to anyone with repository access. Only put approved public files in `public/`, which Vite copies into `dist/`.

Your unaltered portrait is displayed using CSS cropping. Generated illustrations use the built-in imagegen tool; exact prompts are embedded in the PNG metadata and adjacent JSON files:

- `public/assets/desk-kopi.png` and `.png.json`: original desk edited to feature iced kopi C.
- `public/assets/corkboard.png` and `.png.json` preserve the original board artwork and provenance. The room uses the globe's local display photos and the same SVG handwriting.
- `source-assets/desk.png`: retained original illustration/source reference.

Project screenshots and the Onion diagram are copied unchanged from the user-supplied repositories; source URLs and checksums are in `public/assets/projects/provenance.json`. Content evidence, limits and project-specific presentation suggestions are in `docs/project-showcase-notes.txt`.

Music, actual project embeds and additional verified personal-event photographs remain future additions; the supplied leadership photographs retain provisional associations. Commit the app and design documentation; exclude `.env.local`, build caches, review screenshots and machine-specific settings.

## Design notes

[DESIGN.md](DESIGN.md) describes the six-section reading path, room, project pool, leadership globe and contact finale, with shared typography, palette, interaction requirements, and known gaps. Historical surface briefs remain in `.impeccable/surfaces/` for context.


### Project showcase

The standalone `#projects` river floats deep solid project cards (`Projects`, `Hackathons`, `Passion`) alongside ducks and lifebuoys. The Passion card introduces Agent P with a Coming soon description. Edit supplied copy, `summary` / `shortSummary`, `skills`, and detail-view `imageFocus` in `src/content.ts`. Cards meet directly along rounded hull edges, can be held/dragged, and return with contour waves and droplets. Hover lifts the matte face to 1.2x and tilts it. Hover or keyboard focus turns the title anticlockwise down the 15% left rail and reveals a 85% demo panel in one second. Reduced motion switches states immediately without scaling. Ducks retain directional wakes and props retain shared contact/stacking behavior. Clicking or tapping retracts the preview and zooms through a centered title letter in about 1.04 seconds into the existing full-screen macOS showcase on cream paper. Scroll from the description through the video, How it works, optional architecture, Built with, What I built and the sandbox. Left and Right switch projects while the showcase is open. Native controls retain their arrow keys. Try the sandbox jumps to the sand tray. At the bottom of the reader, the sand drains automatically as the local preview loads. Changing projects or closing resets the preview. Closing or pressing `Escape` reverses the zoom into the original position and restores focus to `#projects`. See [current river notes](docs/river-card-redesign.md).

### Leadership wide-window layout

On spacious desktop windows, the heading and tagline grow with width and available height. Resting framing pulls surplus text-to-globe space toward 44px, within the requested 50px normal-width limit. At panoramic aspect ratios, height limits growth and the layout smoothly balances the remaining space on both sides of the globe; those fallback gaps may exceed 50px. Narrow layouts, trail clearance and inspection remain constraints. See [leadership implementation and verification](docs/leadership-globe.md#wide-window-spacing-2026-12-17).

### Adding a project demo

1. Keep the original exports in `source-assets/project-videos/` and back them up separately. This directory is ignored by Git. Save only the 1920×1080 H.264 web encodes in [full](src/assets/project-videos/full/). Use the exact lowercase filenames below. Leave unfinished projects out.
2. Optionally add matching 640×360 muted MP4s to [preview](src/assets/project-videos/preview/). Keep the same timing. A smaller encode usually transfers fewer bytes and decodes fewer pixels on hover. It costs extra storage and a separate download for visitors who open both versions. Without it the river reuses the full file.
3. Refresh development or rebuild for production. Vite detects these files automatically. Keep editing masters elsewhere and publish only intended clips. An existing project videoUrl overrides the full file. Leave image and imageAlt for detail views.

| Project | Filename in both folders |
| --- | --- |
| Project Onion | onion.mp4 |
| Project Veasna | veasna.mp4 |
| Multimodal RAG | rag.mp4 |
| GeekedIn | geekedin.mp4 |
| High-Lie-ter | highlieter.mp4 |
| SAME | same.mp4 |

The five recordings supplied on 2026-12-31 cover all projects except GeekedIn. To prepare a new 1080p, 30 fps master with FFmpeg installed, run these from the repository root, replacing the name in each path. Both outputs come from the master. The preview omits audio. Include visible captions where speech carries information.

```powershell
ffmpeg -n -i source-assets/project-videos/geekedin.mp4 -vf "scale=1920:1080:out_range=tv" -c:v libx264 -preset fast -crf 20 -g 60 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart src/assets/project-videos/full/geekedin.mp4
ffmpeg -n -i source-assets/project-videos/geekedin.mp4 -vf "scale=640:360:flags=lanczos:out_range=tv" -an -c:v libx264 -preset fast -crf 22 -g 60 -pix_fmt yuv420p -movflags +faststart src/assets/project-videos/preview/geekedin.mp4
```

For the December 2026 exports, Onion uses `-crf 23 -maxrate 6M -bufsize 12M` in place of `-crf 20` to control its higher bitrate. All five pairs match the source frame counts. Their combined size is 67.3 MB (58.2 MB full and 9.1 MB previews). Commit the full, preview and posters folders together. Temporary encodes and local verification tools are disposable once the web copies are verified. Keep local masters and generated `dist/` out of Git. Replacing a video adds another revision to Git history.

River previews loop muted on hover or keyboard focus and resume per project. The reader autoplays at first visibility, using muted playback if the browser blocks sound. Click the video to pause or resume, or use Tab and Space. A deliberate pause survives scrolling. Reduced motion keeps autoplay off. The timeline appears on hover or keyboard focus and stays visible on touch.

The stills in `src/assets/project-videos/posters/` come from the supplied preview recordings at 0.5 seconds. Refresh the matching JPEG when replacing a recording. For the sixth clip, run `ffmpeg -n -ss 0.5 -i src/assets/project-videos/preview/geekedin.mp4 -frames:v 1 -q:v 4 src/assets/project-videos/posters/geekedin.jpg` after encoding.

The historical generated bark texture is preserved outside the build at `source-assets/projects/driftwood-bark.webp` (201 KB); its original PNG and full built-in imagegen prompt/checksums are retained in `driftwood-bark-source.png` and `driftwood-bark.provenance.json` alongside it. This is decorative material, not a personal photograph. See [floating-log refinement](docs/floating-log-refinement.md) for implementation choices and verification limits.

The decorative overhead mallard is generated from the supplied duck reference; `public/assets/projects/mallard-swimming.png.json` records its provenance. It is not a personal photograph.


### Contact finale

Reaching the document bottom loads a one-time Matter.js drop, releasing toys one by one continuously at random positions and in random order from the top of the section. `src/contactToys.ts` captures procedural duck, pig, softball, book, kopi and leaf sprites once. Leaves have three shapes/colors with veins attached to their blade pose; books use forest, slate and clay covers; flat matte yellow softballs vary seam angle and clay wear without directional surface shading. `src/contactToyLayout.ts` separates width-based size from height-based count: maximum base size stays 49.5px (objects vary 1–2x), narrow-window bases are 20% smaller, and the count ranges from 24 at 400px height to 128 at 1100px. One convex alpha-derived hull per toy replaces the thin collision strips. All toys share one collision category; mass scales with area and material density (softball > pig > duck > book > kopi > leaf). Plushies have low rebound. Unsupported leaves sway under a phased breeze and partial lift; contacts suspend those forces so piles settle.

Drag to lift or throw an object; holding near a viewport edge scrolls through the page with eased speed. A body-portal canvas spans three viewports around the current position and follows native document scrolling; it rebases only at its overscan boundaries. Physics uses document coordinates across every section, with a floor above the footer and no section ceilings. Pointer hit-testing uses the same coordinates. Real width/floor changes ease the existing world over 720ms; card-only observations never rescale the pile. Resize does not respawn or randomly reposition objects, including under reduced motion. Settled bodies sleep, and hidden tabs/open dialogs suspend simulation. Reduced motion paints the initial settled arrangement directly. The Canvas artwork fallback and contact links work without WebGL. The Toss button and its event handler were removed.

Matter.js (MIT) is a lazy production dependency; `@types/matter-js` is development-only. See [Matter.js](https://github.com/liabru/matter-js) and its [body factory documentation](https://brm.io/matter-js/docs/classes/Bodies.html). The matte contact card follows the supplied reference: forest-green identity band, cream contact details and the existing portrait overlapping the right edge of the band. Narrow cards keep a 1.75:1 minimum shape while wider cards fit their contents, with narrow-window type 20% larger than the previous minimum and a single-line role. The résumé opens the original PDF in a separate tab; Copy email remains absent here. Short windows reduce the upper/lower reservations and stacked heading/tagline gap; card width can shrink to preserve the composition. Width, padding and type ease over 720ms; reduced motion is immediate. Hover keeps planar left/right roll, matching the outer collider. Shared room/dialog contact content keeps its existing compact layout.

`src/ContactBusinessCard.tsx` owns the two-sided standalone card. The portrait is centered on the color boundary and scales up more on wide cards. Its reverse is green with the centered “Good conversations…” line. Click either half of the blank card to flip in that direction; Enter/Space or Left/Right work by keyboard. Both faces stay mounted throughout the 1480ms turn, with a long, gentle landing; the hidden face is inert. Links do not flip the card. Reduced motion switches immediately. Both sides retain the outer planar tilt. During animated turns the card stops colliding with toys and wakes its supported stack, allowing objects to fall normally; collision returns after the turn once intersecting toys have cleared, preventing an upward kick. Larger cards retain compact contact-row gaps, and the resume divider follows GitHub directly without an auto-margin spacer. Short windows retain the section invitation on the right, with a line break before “or” on narrower layouts. Use the `contact-card-*` face classes: the room has an older, globally styled `.card-front`, which must not be reused here.

### Leadership globe

The standalone leadership section is a rotatable globe with fictional raised continents and pinned photographs. Edit group text and photo content in `src/leadershipGlobeContent.ts`; continent geography and local photo placement live in `src/leadershipGlobeScene.ts`. Drag, use arrows/Home, or select a map-trail stop. Longitude loops freely; vertical rotation has elastic pole limits. Photos face local north, and the inactive globe reserves the trail labels while allowing up to 70% of the window width where space permits. On first visit or after 15 seconds of inactivity, the plane spawns a 3D white speech bubble prompting exploration (dismissed on click or scroll away); a thin `1.5px` wall-reveal bar introduces the `People. Process. Product.` tagline. On phones, the path, print and globe share a horizontal row above the comment. Native scrolling retains its pose; there is no scroll entry/exit spin. The plane follows wide constant-radius turns around a responsive left-edge loop, including split-end wrapping. Free rotation preserves the current shared journey. Click a print to fly the pin out, expand the photo, hold the plane at that continent, and write the title on the lower margin and show its comment. Click the expanded print or press Escape to return it to the globe. All photographs remain directly keyboard reachable. Wheel scrolling remains native. See [editing and restoration notes](docs/leadership-globe.md) for controls and source mapping. The plane lifecycle live-update regression is `node tests/leadership-plane-live-update.mjs` with Vite running on 5173; it temporarily edits and restores its host marker, so run it separately from source edits. The original museum remains in a [verified archive](docs/archives/leadership-museum-2026-12-08.zip), outside the active runtime.

The original photographs and provenance are in `source-assets/images/leadership/`. The three display JPEGs remain in `public/assets/images/leadership/display/`, with unconfirmed `to-sort` membership; `placementId` stages them visually on the first continent without asserting an association. The globe uses the existing Three.js dependency, lazy-loaded near the viewport, and generates analytic surface materials, instanced moss detail, reflective water, empty polar caps and a shared 3D aircraft model in code. A globe-local aircraft slowly takes off, flies between randomly chosen clear inland destinations and lands, sharing the sun and its shadows; both journeys pause offscreen/hidden, and reduced motion lands both directly and stops automatic trips. Both aircraft share destinations and one flight clock: random globe trips, station choices and photo inspection send both to the same continent with simultaneous arrival. The globe aircraft is another 1.6x larger (.1392 scale); takeoff responds within 1.1 seconds, with the established cruise and landing clock thereafter. Landing uses an early descent, low glideslope and gentle flare over the doubled approach distance. Ground stops last 10-20 seconds; a grounded station choice departs immediately during globe rotation, while an airborne choice reroutes both. Selecting a station locks its continent after landing until a small globe rotation (about two degrees) or an arrow-key turn releases it. Clicks, focus, Home and resize preserve the lock; a new station changes the locked destination. Home still resets exploration; the bottom reset button is removed. It suspends offscreen/hidden, renders at native pixel density capped at 1.5x and provides the photo browser when WebGL fails. Each heart toggles a local like saved as `leadership-like:<photo-id>` in browser storage. Clearing site data removes it. No audience totals are collected or shared. Set `takenOn` to a confirmed `YYYY-MM-DD` date or omit it to display the visitor’s current local date. The prior cork derivative and provenance remain under `source-assets/leadership-board/`; the shared room texture is unchanged.

Leadership rendering reuses unchanged scene/shadow frames while the flight clock advances. The aircraft has 6,224 triangles; detailed terrain, instanced moss, materials and shadow resolution remain. The measured parked workload reduction and its limits are in [leadership notes](docs/leadership-globe.md); it is not an in-flight FPS claim.

## Editing project cards

In `src/content.ts`, edit `summary` and the compact `shortSummary` for each project. Wrap the words you want to underline in angle brackets, as in `Explore a <3D knowledge map> of your notes.` Move or remove the brackets to change the emphasis. You can mark multiple phrases. Keep the markers out of titles and skills.

## Project river previews

Hover or keyboard-focus a card to reveal its demo bay; click/tap or press Enter to open the full project. See [Adding a project demo](#adding-a-project-demo) for filenames. Preview cards no longer substitute project images for videos; the Sandbox section demonstrates the interface. Keep repository screenshots and their captions out of standalone overviews.

On restricted Windows environments, Vite's default bundled config loader may fail while traversing parent directories. The scoped alternative used during this redesign was `node node_modules/vite/bin/vite.js build --configLoader runner` (after TypeScript checking), and the same `--configLoader runner` option works for the development server. This does not change hosting output or repository commands.

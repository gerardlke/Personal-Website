# Gerard’s Desk

A React + TypeScript portfolio with an editorial introduction, an interactive Three.js room, and a scrollable project deck and personal story.

Start with [index.md](index.md) to find the files for a change. [PRODUCT.md](PRODUCT.md) records product context, [DESIGN.md](DESIGN.md) records design direction, and [AGENTS.md](AGENTS.md) gives short coding-session instructions.

## Run and check

```sh
npm install
npm run dev
npm run build
npm test
node --test cloud/worker.test.mjs
```

Use `npm.cmd` in Windows PowerShell when script execution is restricted. Browser tests use installed Google Chrome. The production build is in `dist/`.

## Explore

- Explore a modeled room inspired by the supplied bedroom reference: floating shelves, an enlarged walnut desk, raised monitor and corkboard, gray wall, ergonomic chair, wall-mounted softball gear, bed and pig plush. Click objects to move the camera; the object navigation provides keyboard access.
- Book: a hinged cover opens to three chapters, with physical page turns and Left/Right keyboard controls. Mobile frames one readable page.
- Monitor: an embedded version of the project deck, with project selection, descriptions, an honest video placeholder, repository images, and local interactive sandboxes. Real recordings and live product integrations remain deferred.
- Résumé: the original two-page PDF rendered directly onto paper using lazily loaded PDF.js. Includes download and an accessible text version, with no embedded PDF viewer.
- Corkboard: chronological photo slots joined by string. Buttons, arrow keys, wheel, and touch navigate the timeline. Add photos through `milestones` in `src/Experiences.tsx`.
- Contact card: email, LinkedIn, GitHub, and copy-email feedback.
- Iced kopi: reveals “My current favorite drink: Kopi C Peng Siu Dai”.
- Owner Easter egg: type **stats** outside an input. A direct route also exists at `#desk/analytics`.

All regular sections are readable by scrolling. Text navigation goes to sections. Room interactions stay in the room; Back to the room restores the previous overview camera and focus. In the overview, Escape releases magnetic alignment. The room captures at 75% visibility from either direction, fits the live viewport, and re-arms below 65% after an intentional exit. Wheel zoom, left-drag rotation and right-drag pan have bounded ranges. A new wheel gesture beyond a zoom limit leaves the room. Existing `#desk/...` links and portfolio buttons open accessible detail views. Reduced motion makes camera and book transitions immediate; remaining motion gaps are recorded in DESIGN.md.

The room is lazy-loaded with React Three Fiber and Drei. It uses demand rendering, pauses offscreen, caps pixel density at 1.5, and provides content buttons when WebGL is unavailable. Object surfaces use world-anchored HTML, with inactive surfaces made inert and focused reading surfaces rendered sharply at rest. No external models, font CDN, or running backend are required.

Library references: [React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/installation), [Drei HTML surfaces](https://drei.docs.pmnd.rs/misc/html).

## Hosting on GitHub Pages

The app uses relative asset paths and hash routes, supporting both repository subpaths and custom domains. GitHub Pages is static hosting, so optional analytics runs separately in the cloud. [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

1. Push the repository to GitHub when ready.
2. In repository Settings → Pages, select **GitHub Actions** as the source.
3. Run **Deploy portfolio to GitHub Pages** manually from Actions. It builds and publishes `dist/`.

The workflow is manual-only. Nothing has been pushed or deployed by this implementation.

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

`src/content.ts` holds project/experience/contact data; `src/Experiences.tsx` holds milestone slots and shared content; `src/App.tsx` holds page composition and section order. `src/RoomScene.tsx` composes the room. The style ownership and remaining modules are mapped in [index.md](index.md). The original résumé retains its supplied contact information.

Your unaltered portrait is displayed using CSS cropping. Generated illustrations use the built-in imagegen tool; exact prompts are embedded in the PNG metadata and adjacent JSON files:

- `public/assets/desk-kopi.png` and `.png.json`: original desk edited to feature iced kopi C.
- `public/assets/corkboard.png` and `.png.json`: empty corkboard material behind real HTML timeline cards.
- `public/assets/desk.png`: retained original illustration/source reference.

Project screenshots and the Onion diagram are copied unchanged from the user-supplied repositories; source URLs and checksums are in `public/assets/projects/provenance.json`. Content evidence, limits and project-specific presentation suggestions are in `docs/project-showcase-notes.txt`.

Music, actual project embeds and personal event photographs remain future additions. Commit the app and design documentation; exclude `.env.local`, build caches, review screenshots and machine-specific settings.

## Design notes

[DESIGN.md](DESIGN.md) describes the introduction, current 3D room, and project deck, with shared typography, palette, interaction requirements, and known gaps. Historical surface briefs remain in `.impeccable/surfaces/` for context.


### Replacing a project screenshot with a demo

1. Put the video file in `public/assets/projects/`, for example `onion-demo.mp4`.
2. In that project's entry in `src/content.ts`, add `videoUrl: 'assets/projects/onion-demo.mp4'`. Direct HTTPS video-file URLs also work; video-page links do not.
3. Keep `image` and `imageAlt`: the screenshot remains the poster and card fallback. The card preview and shared Video tab both use `videoUrl` automatically.

Previews play muted on hover or keyboard focus and pause when left or hidden. Reduced motion keeps the poster static. Full videos use native controls in the Video tab. Supply captioned recordings where speech carries information.

The decorative overhead mallard is generated from the supplied duck reference; `public/assets/projects/mallard-swimming.png.json` records its provenance. It is not a personal photograph.


### Contact finale

Reaching the document bottom loads a one-time Matter.js drop of miniature objects. `src/contactToys.ts` creates smooth flat-color duck, pig, softball, book, kopi and leaf miniatures with Three.js and captures transparent sprites once; no new external image assets are required. The latest refinement flattens the original shaded leaf-inspired style. Objects sample 1-2x their baseline size and use twice the former responsive count. Drag to lift and release; the Toss control also works by keyboard. Alpha-derived collision bands let them touch without padded boxes. Physics pauses offscreen and in hidden tabs, and reduced motion paints the settled arrangement directly. A Canvas fallback preserves the contact surface when WebGL is unavailable.

Matter.js (MIT) is a lazy production dependency; `@types/matter-js` is development-only. See [Matter.js](https://github.com/liabru/matter-js) and its [body factory documentation](https://brm.io/matter-js/docs/classes/Bodies.html). Resume is a direct link beside email in the centered contact card, with reduced-motion-aware tilt. The centered contact card has a matching Matter collider driven by its visible planar tilt. Objects collide with it, and warm overhead lighting adds soft card and alpha-shaped toy shadows. Resume opens the original PDF in a separate tab.

### Leadership globe

The standalone leadership section is a rotatable globe with fictional raised continents and pinned photographs. Edit group text and photo content in `src/leadershipGlobeContent.ts`; continent geography and local photo placement live in `src/leadershipGlobeScene.ts`. Drag, use arrows/Home, or select a map-trail stop. Longitude loops freely; vertical rotation has elastic pole limits. Photos face local north, and the inactive globe reserves the trail labels while allowing up to 70% of the window width where space permits. Phone inspection fits the lowered globe below the sign, keeping at least 40% of its diameter exposed. Native scrolling retains its pose; there is no scroll entry/exit spin. The plane follows the shortest route around a responsive left-edge loop, including split-end wrapping. Free rotation preserves the current shared journey. Click a print to send the plane to its continent, shift the globe and drop its description sign; Escape closes it. All photographs remain directly keyboard reachable. Wheel scrolling remains native. See [editing and restoration notes](docs/leadership-globe.md) for controls and source mapping. The plane lifecycle live-update regression is `node tests/leadership-plane-live-update.mjs` with Vite running on 5173; it temporarily edits and restores its host marker, so run it separately from source edits. The original museum remains in a [verified archive](docs/archives/leadership-museum-2026-12-08.zip), outside the active runtime.

The three user-supplied source photographs and display JPEGs remain unchanged in `public/assets/images/leadership/`, with unconfirmed `to-sort` membership; `placementId` stages them visually on the first continent without asserting an association. The globe uses the existing Three.js dependency, lazy-loaded near the viewport, and generates analytic surface materials, instanced moss detail, reflective water, empty polar caps and a shared 3D aircraft model in code. A globe-local aircraft slowly takes off, flies between randomly chosen clear inland destinations and lands, sharing the sun and its shadows; both journeys pause offscreen/hidden, and reduced motion lands both directly and stops automatic trips. Both aircraft share destinations and one flight clock: random globe trips, station choices and photo inspection send both to the same continent with simultaneous arrival. The globe aircraft is another 1.6x larger (.1392 scale); takeoff/landing run about twice as fast and cruise three times as fast as the preceding version. Landing uses an early descent, low glideslope and gentle flare over the doubled approach distance. Ground stops last 10-20 seconds; a grounded station choice queues departure, while an airborne choice reroutes both. Selecting a station locks its continent after landing until a small globe rotation (about two degrees) or an arrow-key turn releases it. Clicks, focus, Home and resize preserve the lock; a new station changes the locked destination. Home still resets exploration; the bottom reset button is removed. It suspends offscreen/hidden, renders at 1.5 to 2x pixel density and provides the photo browser when WebGL fails. No new raster assets, provenance changes or persistent storage were introduced. The prior cork derivative and provenance remain under `public/assets/leadership-board/`; the shared room texture is unchanged.

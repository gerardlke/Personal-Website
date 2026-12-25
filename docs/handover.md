# Portfolio handover

**Ready for section editing · 25 December 2026 · Singapore**
Local branch `dev` at `2ab656c` plus uncommitted work. No deployment. No deadline was supplied. Codex reviewed the prior handover for this content pass. Ongoing maintenance, release approval and formal recipient acceptance remain open.

Start with [Introduction in the editing guide](editing-content.md#1-introduction). Gerard can supply revised wording or facts one item at a time. Codex can apply the edits locally and check the affected views. Leave unconfirmed material in place until Gerard supplies it. Work through the remaining sections in page order, then refresh the room.

| Work | State and next action | Who can resolve it |
| --- | --- | --- |
| Editing setup | Shared copy, skills, journal and bubbles are in [content.ts](../src/content.ts). Each [travel album](../src/roomAlbums.ts) now has an independent photo list. | Local editor with repository access |
| Content | Confirm duties, dates, photo contexts and captions. Four experience prints, four empty travel albums and project videos still need source material. | Gerard for personal facts and approved files, project owners for recordings |
| Device review | Complete the checks below after replacements. Record any issues by device and section. | Reviewer unassigned |
| Release | Review the full working tree and restore a verified source backup if a change loses work. Follow the [manual Pages workflow](../README.md#hosting-on-github-pages) only after approval. | Maintainer and approver unassigned. Publishing requires repository and Actions access. |

**Before committing** review `git status --short --branch` and `git diff --cached --stat`. The staged portfolio includes the handover skill and design references. Other local skill updates are separate. Avoid staging the whole tree. A checkout of HEAD alone cannot reproduce these changes.

The current build uses [public assets](../public/assets/). Original leadership files, unused portrait sizes and retired artwork are in [source-assets](../source-assets/) with provenance. Keep these files in the repository. The [editing guide](editing-content.md) links to the active image folders. The former plank renderer and construction tape were unused and removed. The room and standalone projects still share the same reader.

## Manual review

Run `npm run build`, then `npm run preview` and open the printed local URL. See the [repository map](../index.md) and [preview instructions](../README.md).

- [ ] **Experiences** — Scroll through the single track at desktop, shallow landscape and phone sizes. Drag National Service, I'm free and University on a touchscreen. Each should spring back and disappear with its dot. Check the profile stays alongside the track where space allows, all four prints clear the text, Accenture stays readable at the end and refresh restarts the walkthrough.
- [ ] **Projects** — Drag a card across each riverbank and grab it during its return. Check sandbox reset when changing projects. Test Enter, Tab, Shift+Tab and Escape through sandbox loading and focus return. See [river notes](river-card-redesign.md).
- [ ] **Room and devices** — Check normal camera flights and reduced motion. Verify object clicks, monitor navigation, reader scrolling, sandbox and return controls. Check the WebGL fallback, globe spacing and scrolling on target devices. GPU and battery costs are unmeasured.

## Before publishing

1. Ask Gerard for the actual Junior Developer duties and confirm the Junior/Senior split against the résumé. Update [role data](../src/content.ts). Replace all four labelled placeholders following the [photo guide](../src/assets/experiences/README.md). Check captions, alt text and both orientations. Project playback still needs recordings from the repository owner.
2. **Refresh the 3D room after content approval.** Reconcile the monitor, journal, photo wall, travel albums and contact card. Confirm titles, descriptions, dates and travel images with Gerard. Verify links, phone framing and camera transitions.
3. Assign a maintainer and release approver. Review the intended diff and run the broader suite before release. Keep a verified source backup for recovery.

## Verification

On 25 December, the production build passed with Vite’s large-chunk warning. TypeScript’s unused-local and parameter checks and all three Worker tests passed. Moving 17 source files out of `public/` excluded 27,505,265 bytes from Vite’s static copy. The project image and bark hashes matched their provenance.

The first focused Chrome preview run passed 13 checks across the globe, room, fallback, river, project reader and physics. The desktop copy of the touch-only case skipped. Both résumé cases failed in Chrome 131. Switching only the worker left a second compatibility failure in the viewer. With both PDF.js imports fixed, the rebuilt preview passed all four desktop and mobile résumé and room-reading checks, including the new transcript assertion. See [the focused command and diagnosis](../README.md#checking-the-production-build). The earlier 13 passes were on the pre-fix build.

On 24 December, duplicate declarations caught by TypeScript were removed. Vite then hit a sandbox directory restriction. `npm.cmd run build` passed outside the sandbox with a chunk-size warning. Four desktop Chrome checks passed on the production preview with one worker and no retries. These covered phone-width bubble reflow, the experience walkthrough, contact flips and the animated room with monitor, journal and contact links.

```powershell
npm.cmd test -- --config playwright.preview.config.ts tests/homepage-refinement.spec.ts tests/experience.spec.ts tests/contact-card-flip.spec.ts tests/portfolio.spec.ts --project desktop --workers=1 --retries=0 -g "reduced motion keeps phone|experience walkthrough|card flips from either|3D room, project screen"
```

Real device checks, populated travel albums and the full suite remain unverified.

The 23 December production build passed. Chrome production preview passed six applicable checks in `tests/experience.spec.ts` and `tests/experience-photos.spec.ts` with two mobile duplicates skipped. Coverage included 16 viewport sizes, desktop tag dragging, track alignment, reload, print tilt and reduced motion. The tilt check caught a selector conflict that was fixed before the passing run.

Earlier focused checks covered project keyboard navigation on 20 December and room navigation on 21 December. Keep both animated and reduced-motion room checks because an earlier picking issue affected normal flights only. These results do not establish whole-site coverage.

Updated the handover, repository map, README and [editing guide](editing-content.md). Reviewed [design decisions](../DESIGN.md), [product scope](../PRODUCT.md) and the [role photo guide](../src/assets/experiences/README.md). Their guidance still applies.

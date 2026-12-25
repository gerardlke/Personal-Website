> Historical material and implementation evidence. The 2026-12-18 [solid-card redesign](river-card-redesign.md) supersedes timber faces, contoured previews and their layout assertions. The obsolete geometry and plank modules were removed on 25 December 2026. Bark assets remain preserved; water/expansion findings remain context where applicable.

# Floating log and water refinement

Mode: Experience. Scope: the project river, log interiors, portal handoff and water effects. Preserve project facts, portfolio palette/local fonts, navigation, keyboard/touch controls, reduced motion and room-monitor use. Videos remain optional: existing repository posters remain when no recording is supplied.

## Direction contract

THESIS: Split river timber carries readable project stories; bark, water contact and wake direction explain its weight.

OWN-WORLD: Warm pale cut wood within silver-tan and wet umber bark, small moss colonies, cream/ink typography and the existing muted river surface. Bark receives the detail; copy stays clean.

STORY: Read the title and short project description on the left, inspect a flush-cut preview on the right, lift/reposition the timber, then open its continuous full-screen showcase. Ducks leave feathered trails; dropped objects displace water.

FIRST VIEWPORT: Keep the current drifting collection and responsive scale. Each irregular half-log has a crisp vertical preview boundary and an outer preview contour following its own cut face. Branch stubs taper from natural collars.

FORM: seed: none (pinned), “half logs submerged halfway into the water” with “top sides ... chopped off and clean”; user-supplied illustrated wood and duck-wake references determine the material and water grammar. Code-led extension of existing geometry and physics.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Implementation plan

1. Retain cached, randomized SVG silhouettes and hulls. Enrich only the bark with a shared generated material, fibers, tapered branch collars and varied moss; keep pale wood readable.
2. Derive a straight-left, wood-contoured-right preview from each face's actual geometry. Reserve copy and skill insets independently; show supplied poster when optional video is absent.
3. Use the same card face and visible lettering at handoff. Lift and enlarge the cached face while continuously crossfading to a fixed-layout showcase; reverse to the exact river landing pose. The former title-aperture SVG/mask approach was replaced after a production/per-frame probe exposed expensive repaints.
4. Sample a shared buoyancy phase for log heave and water-contact emission. Use bounded world-space directional wakes for swimming ducks and delayed contour-wave trains for landings, including buoys and ducks.
5. Cache geometry and raster material, cap canvas work, reuse wave buffers, suspend offscreen/covered motion and honor reduced motion. Verify desktop, phone, landscape, drag/drop, expansion/close and measured frame work.

## Research

- [Hong Kong Observatory: In the Wake of a Duck](https://www.weather.gov.hk/en/education/aviation-and-marine/aviation/00387-in-the-wake-of-a-duck.html): a moving duck leaves diverging and transverse wave crests. Use a stylized directional approximation, not an expensive fluid solver.
- [Purdue: Branch component identification](https://www.purduelandscapereport.org/wp-content/uploads/2021/05/Branch-component-identification-for-better-pruning-cuts.pdf): branch bark ridges and swollen collars explain the transition from trunk to stump; avoid triangular spikes pasted to the silhouette.

## Verification

The built-in imagegen material is saved as `source-assets/projects/driftwood-bark.webp` (200,888 bytes), with original PNG, exact prompt and SHA-256 hashes in the adjacent provenance JSON. A single shared raster supplies bark detail; seeded silhouettes, contour masks and material offsets keep logs distinct. No project recording or personal photo was fabricated. Footer skills now wrap to two lines within the copy column; the preview uses the full right-side depth.

The river retains its one RAF clock and convex contacts. Both log heave and ambient crest emission sample the same phase. Swimming packets are sampled from actual velocity every 0.42s, remain in world space after turns, and are bounded at 40; contours remain bounded at 22, reuse typed point buffers and delay subsequent landing crests by 0.19s. Dropped props now emit their own hull-following wave train. Body occlusion, seam copies, offscreen suspension, hidden-tab clearing and reduced motion remain. The river is suspended while a showcase covers it.

The earlier SVG title-tunnel implementation and an experimental masked HTML front layer caused long repaint stalls in development probes. The final transition uses transform/opacity only: 920ms opening and 820ms return, fixed detail layout and an intact cached log face. A production Chrome probe before the final covered-river suspension measured 16 opening frames, 12 with intermediate opacity; after the initial 299ms mount interval, sampled intervals were mostly 21 to 36ms. CPU deltas across the 80-frame sample were 0.112s script, 0.117s layout and 0.277s style recalculation. This is a scoped headless observation, not a 60fps or physical-device performance guarantee.

Final build passed with the existing bundle-size advisory; scoped `git diff --check` passed. Seven applicable focused checks passed across the final scoped runs: two production desktop/mobile layout cases (each visits 1440x900, 375x812 and 900x450), two production desktop/mobile handoff cases, one development wake/drop/reduced-motion case and the existing desktop drag/keyboard and mass-contact checks. The final handoff checks exercise a hovered source and assert identical source/clone font style and image transform throughout sampled frames, retained material, intermediate opacity, closing and focus return.

A busy initial frame could skip visible handoff poses when progress used wall elapsed time. The final RAF timeline caps advancement at 34ms per rendered frame, preserving continuous intermediate poses even after a busy mount or resumed tab. Source title italics/letter spacing are shared with the clone; exact computed image transforms are captured on opening and return so hover zoom does not snap.

Independent Impeccable review found material, contoured previews and water adequate at this local scope, then requested title-style and media-zoom continuity fixes. After the fixes and controlled opening/return recaptures, its Verdict Pass returned **ship for those two corrections**, with no correction-induced regressions identified. This is not whole-site or physical-device performance approval.

Impeccable's generic first-viewport harness inspected the page top despite the section hash, reported the third-section river outside the initial viewport, and passed the project click action. Those wrong-surface captures were excluded from visual approval; explicit section-scrolled desktop/phone/landscape captures and controlled transition frames were inspected instead. Detector output was advisory-only: scoped material colors/type/radius and pre-existing tactile easing; no broad palette or setup repair was performed. Earlier runs exposed a too-tight copy gap and a wake test observing the page before asynchronous section alignment settled; copy space was increased and the test keeps the section in view. Whole-site regressions and physical-device performance remain outside scope.


Final visual evidence (ignored scratch captures): `log-layout-desktop-{1440,375,900}.png`, corresponding mobile captures, `log-handoff-opening.png`, `log-handoff-return.png` and `log-return-production.png` under `.impeccable/review/`. Exact generated-material prompt and source/runtime hashes are retained in [bark provenance](../source-assets/projects/driftwood-bark.provenance.json).

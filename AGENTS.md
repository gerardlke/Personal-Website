# Repository instructions

## Start here
- Read `index.md` first and follow its task-to-file map.
- Read only the affected source files and their relevant tests.
- Read `PRODUCT.md` for audience, facts, scope, and constraints.
- Read `DESIGN.md` before UI, styling, animation, or design-document changes.
- Read `README.md` for commands, deployment, analytics, and asset provenance.
- Treat historical surface briefs as context; code establishes implementation.

## Preserve the application
- Keep the introduction, 3D room, and project deck in their established order.
- Preserve the cream/ink/green palette, local fonts, portrait, and personal room.
- Preserve ordinary scrolling, room exploration, and `#desk/...` dialogs.
- Preserve keyboard access, focus restoration, touch use, and reduced motion.
- Preserve WebGL fallback, résumé download/transcript, and static hosting.
- Keep shared project content working standalone and inside the monitor.
- Do not invent facts, project outcomes, photos, recordings, or audience counts.
- Keep simulations distinguishable from live products when editing their UI.
- Use plain copy and existing SVG icons; add no generic emoji decoration.

## Make focused changes
- Inspect the working tree and preserve existing user changes.
- Prefer small, behavior-preserving cleanup over broad rewrites.
- Do not reorder CSS without understanding its imports and later overrides.
- Use `src/tokens.css` for shared colors and fonts.
- Use `src/assets.ts` for public asset paths under repository subpaths.
- Clean up listeners, timers, animation frames, and GPU resources you introduce.
- Keep source assets and provenance; unused derivatives are not proof of waste.
- Do not reorganize tool/skill directories as application cleanup.
- Do not commit secrets or generated build/test output.

## Verify and document
- Reflect changes in the relevant Markdown files before finishing; update `index.md` whenever its map, behavior notes, or commands are affected.
- Never leave reusable project knowledge only in chat or assistant memory; save it in the repo before finishing.
- Follow the knowledge-storage guide in `index.md` for decisions, findings, pitfalls, and unfinished work.
- For responsibility transfers, use `.agents/skills/handover/SKILL.md` and keep `docs/handover.md` discoverable from `index.md`.
- Update existing documentation first; link new topic notes from `index.md` so other chats can find them.
- Record evidence and uncertainty, remove stale notes, and never save secrets or raw chat transcripts.
- Choose checks for changed behavior; commands and test ownership are in `index.md`.
- Respect check limits; if asked to check once, use one pass and no retries.
- Report failed or blocked checks; do not claim regression safety without evidence.
- Avoid tests that merely mirror reversible cleanup.
- Update `index.md` when ownership, entry points, or commands change.
- Update `DESIGN.md` for accepted decisions, separating intent from known gaps.
- Keep entry docs at the root and supporting plans in `docs/`.
- Keep this file at 50 lines or fewer; put detail in the other documents.

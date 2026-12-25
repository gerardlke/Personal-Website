---
name: handover
description: Prepare or receive a responsibility handover, project transition, or end-of-session briefing with verified status, ownership, deadlines, risks, updated documentation, and recipient understanding. Use for transferring ongoing work; ordinary progress updates alone do not require this workflow.
---

# Handover

Make the next person able to continue safely without this conversation. Produce a concise briefing backed by a durable, accessible handover record. Preparing a record does not itself transfer authority or prove understanding.

## Establish shared context

- Reflect the requested outcome, intended recipient, scope, and constraints in plain language. Carry forward corrections and preferences already supplied.
- Identify who is handing over, who will execute the work, who is accountable for decisions, and who can resolve blockers. Distinguish technical file ownership from personal accountability.
- Read available records before asking questions. Ask only for missing information that changes the transfer, such as a critical deadline, decision authority, or recipient access. Continue independent documentation work while waiting.
- Do not invent owners, due dates, acceptance, or agreement. Mark unassigned ownership, unscheduled work, conflicting evidence, and unknown facts explicitly.

## Reconstruct the actual state

Use the available repository, task tracker, documents, and session evidence. In a repository, start with its instructions and entry map, inspect the working tree, and read affected sources/tests. Preserve unrelated changes; do not infer that every dirty file belongs to this task.

Separate completed, in-progress, blocked, and deferred work. For each consequential item record the outcome, evidence or source link, next action, responsible person/role, and completion criterion. Record dependencies, decision rationale, rejected approaches only when they explain a current constraint, and the practical recovery or rollback route.

Record deadlines as absolute dates/times with timezone and origin. Label proposed dates as proposals. When none were supplied, say so; an unset deadline is not a missed deadline. Identify access requirements by system and role without copying credentials or sensitive configuration.

For technical handovers, distinguish build from deployment, local preview from public release, and source changes from generated output. Record the branch/revision and uncommitted-work caveat when useful. Treat running servers and temporary artifacts as ephemeral; provide restart commands instead of assuming they persist.

## Reconcile documentation

1. Inventory the first-party documents affected by the work and their links. Respect the project's task-to-file map and knowledge-storage conventions.
2. Update the existing source of truth first: product facts, accepted design, commands/operations, ownership/map, and topic notes. Link the handover from the entry map. Avoid duplicating entire documents into the briefing.
3. Check current claims against implementation and observed evidence. Correct stale instructions; label retained historical decisions as superseded and link their replacement. Preserve provenance and useful dated evidence.
4. Account for each affected document as updated, reviewed with no change needed, or deferred with a reason and follow-up owner. Do not mechanically edit every Markdown file, archives, third-party manuals, or unrelated skill files.
5. Keep examples and documentation mirrors consistent where the project uses them. Do not regenerate tool configuration or repair unrelated setup drift merely to make a handover appear complete.

Save reusable decisions and unfinished work in the project rather than only in chat. Exclude secrets, raw chat transcripts, unnecessary personal data, build caches, and disposable test output.

## Prepare an actionable record

Use [the handover template](assets/handover-template.md) when a durable packet is needed; adapt its sections to the task. Prefer a short front page with links to detailed evidence. Surface urgent risks and the first useful next action before background history.

Use parallel tables for work items, accountabilities, deadlines, and risks. Every pending item needs an owner or an explicit ownership gap. Risks need a concrete trigger/impact, mitigation, and escalation route; distinguish observed failures from hypotheses. Include what would establish readiness to proceed.

Report checks accurately: command, environment/revision, scope, result, and limits. Distinguish earlier failed checks, resolved causes, later passing checks, unrun checks, and blocked validation. Respect the user's check/retry limits. Documentation-only work normally needs link/content checks, not a fresh application build. A scoped passing run does not establish full regression safety.

## Communicate and listen

- Lead with the state, what matters next, and where the recipient can find details. Match terminology and depth to their familiarity; explain consequential jargon.
- Acknowledge uncertainty, workload, and concerns without blame. Give the recipient time to read, invite questions, and answer patiently using concrete examples or a short walkthrough.
- Paraphrase a correction or concern before resolving it when its meaning is ambiguous. Record material answers and decisions in the handover, not only in chat.
- For an interactive transfer, invite a brief explanation in the recipient's own words of the next action, ownership, deadline, and main risk. Frame this as checking the briefing's clarity, not testing the person. Resolve mismatches and invite correction.
- For a technical transfer, a small safe walkthrough or access check can help establish readiness. Do not force a demonstration or treat silence, a document view, elapsed time, or assistant self-review as recipient acceptance.
- Do not contact others or send the packet externally without authorization. Preparing the document and a suggested message is separate from sending it.

## Close truthfully

Use the strongest status supported by evidence:

| State | Meaning |
| --- | --- |
| Prepared / awaiting recipient | Record exists; recipient review or ownership assignment is pending |
| Reviewed / clarification pending | Review occurred, but material questions, access, or accountability gaps remain |
| Accepted | The recipient explicitly acknowledged the agreed scope and responsibilities; record who, when, and any limits |
| Transfer complete | Agreed acceptance and operational criteria are met, including required access; unresolved nonblocking items have explicit owners |

If no recipient is available, finish the authorized preparation and mark acceptance pending. Leave a short readiness checklist and clear next contact/decision; do not block preparation on a ceremonial confirmation. If the user only requested a skill or template, creating it does not require recipient acceptance.

The final reply links the durable record, summarizes key next actions and unresolved ownership, and states the actual transfer status. Never claim that the recipient fully understands without their participation.

# Multi-hop channel chain and trail view — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A bounded, mod-enforced chain of channel hops (budget `hops`, cap 6, revisit after change, fixed point) and a view of the chain in the band, on the question dialog, in history and in diagnose.

**Architecture:** Pure logic in a new `hooks/trail.ts` (validate input, step the trail, format text). `register.tsx` serves a new tool `mcp__reprompt__trail` and keeps the trail in a `$.state` atom; `settings` resets it, `record` copies the chain into history. The skill text states the rule host-neutrally (core.md) and calls the tool on Claude Code (host-claude-code.md).

**Tech Stack:** TypeScript mod on the `claude-code` engine API, `claude plugin test .`, `claude plugin eval`, Markdown skill.

**Spec:** `docs/superpowers/specs/2026-12-08-multi-hop-trail-design.md`

## Global Constraints

- `hops`: default 3, range 0–6; `HOPS_CAP = 6`, never exceeded by a setting, a project file or the tool's `hops` input.
- Mod uses only `$.ui`, `$.command`, `$.fs`, `$.env`, `$.session`, `$.state`, `$.prompt.submit`, `$.tool`, `$.clock`; never `$.http`, `$.process`, `$.model`, `$.store`.
- `auto`, `direct`, `mcp`, `bypass` stay global-only; `hops` is project-overridable.
- Portability: `SKILL.md`, `core.md`, `chat-commands.md`, `channels/` never name a Claude Code tool or event.
- SKILL.md < 500 lines; description < 1024 bytes.
- `types/index.d.ts` stays self-contained (no imports). Atoms are declared as a const in the file that uses them; `$` is passed only into function declarations.
- Code, comments, skill text, commits in English. Never write the source project's former brand name.
- Do not edit `register.tsx`, `band.tsx`, `commands.ts`, `history.ts`, `host-claude-code.md`, `chat-commands.md` until PR #2 (`claude/fix-deferred-minors-4b9b7e`) has merged and this branch is rebased on `main`.
- Commit author: `FedeB2160 <FedeB2160@users.noreply.github.com>` (already set).

## Review Focus

1. A trail left behind by an abandoned run (no `record`) must not add a RePrompt line to a later, unrelated question dialog → idle expiry test in Task 2 (`isActive` false after 30 min) and Task 4 (no notice when trail done or idle).
2. The model sends `hops` above 6 or negative, or `coverage` 150 → clamped / refused by `validTrailInput`, never raises the limit past 6 (Task 2).
3. A `hops` input lower than the hops already used must not invalidate the chain → limit = max(clamped input, used) (Task 2).
4. Old history entries without `chain` still list and diff (Task 6: history row falls back to `channel`).
5. A `$.ui.notice` failure must never fail the user's AskUserQuestion call (Task 4: notice that throws → call still answered).

---

### Task 1: `hops` setting

**Files:**
- Modify: `types/index.d.ts` (Settings, new `Phase`, `Trail`, PluginState `trail`)
- Modify: `hooks/config.ts` (`DEFAULTS.hops`, `HOPS_CAP`, CHECKS)
- Test: `hooks/config.test.ts`

**Interfaces:**
- Produces: `Settings.hops: number`; `export const HOPS_CAP = 6` in `config.ts`; types `Phase = 'context' | 'questions' | 'writing' | 'confirm'` and `Trail = { limit: number; chain: string[]; stopped: 'budget' | 'no change' | null; phase: Phase | null; coverage: number | null; round: number | null; done: boolean; at: number }` exported from `types/index.d.ts` and re-exported by `config.ts`; `PluginState.reprompt.trail: Trail | null`.

- [ ] **Step 1: Failing tests** — add `hops: 3` to `DESIGN_DEFAULTS`; new test `hops is a whole number from 0 to 6, project may set it`: `validate({ hops: 6 }, 'project').values.hops === 6`; `validate({ hops: 7 }, 'global')` → warning containing `"hops" must be a whole number from 0 to 6`; `validate({ hops: -1 }, 'global')` → warning; `HOPS_CAP === 6`.
- [ ] **Step 2: Run** `claude plugin test .` → FAIL (defaults lack `hops`).
- [ ] **Step 3: Implement** the types and config entries listed above.
- [ ] **Step 4: Run** `claude plugin test .` and `npx -y -p typescript@5 tsc -p .` → PASS, no errors (copy `.claude-plugin/types/` from the main checkout first if missing).
- [ ] **Step 5: Commit** `feat(mod): hops setting, 0-6, default 3`.

### Task 2: Trail logic (`hooks/trail.ts`)

**Files:**
- Create: `hooks/trail.ts`
- Test: `hooks/trail.test.ts`

**Interfaces:**
- Consumes: `HOPS_CAP`, `Trail`, `Phase` from `./config`.
- Produces:
  - `IDLE_MS = 30 * 60_000`
  - `type TrailInput = { channel?: string; changed?: boolean; hops?: number; phase?: Phase; coverage?: number; round?: number }`
  - `type TrailAnswer = { ok: true; hop: number; limit: number; chain: string[] } | { ok: false; reason: string }`
  - `TRAIL_SCHEMA` (JSON schema of TrailInput, `additionalProperties: false`, `phase` enum, `coverage` 0–100, `round` ≥ 1, `hops` integer)
  - `validTrailInput(input: unknown): TrailInput | string` — string = reason; needs at least one of `channel`, `phase`, `changed`; `channel` must match `/^[a-z][a-z0-9-]*$/`; `hops` integer (clamped later), `coverage` integer 0–100, `round` integer ≥ 1.
  - `startTrail(limit: number, now: number): Trail` — limit clamped to 0..HOPS_CAP.
  - `isActive(t: Trail | null, now: number): boolean` — `t && !t.done && now - t.at <= IDLE_MS`.
  - `step(t: Trail | null, input: TrailInput, now: number, defaultLimit: number): { trail: Trail; answer: TrailAnswer }` — starts a fresh trail (`startTrail(defaultLimit, now)`) when `t` is not active; applies `phase`/`coverage`/`round`/`hops` first (`limit = max(clamp(hops, 0, 6), hopsUsed)`); then the refusal order of spec §2; `changed: false` on any call sets `stopped: 'no change'`; sets `at = now`. A phase-only call answers `{ ok: true, hop: hopsUsed, limit, chain }`.
  - `trailText(t: Trail): string` — band and dialog text.
  - `trailSummary(t: Trail): string` — diagnose text.

- [ ] **Step 1: Failing tests** (one `test` each):
  - `first channel is the main one, not a hop`: `step(null, { channel: 'coding' }, 0, 3).answer` equals `{ ok: true, hop: 0, limit: 3, chain: ['coding'] }`.
  - `a hop after a change is accepted`; `a revisit after a change is accepted` (`claude-design → text-chat → claude-design`, hop 2).
  - `a hop without changed is refused` → reason contains `say whether the last pass changed the prompt`; chain unchanged.
  - `changed false stops the chain` → `ok: false`, reason contains `changed nothing`, `trail.stopped === 'no change'`; a later hop → reason contains `the chain has ended (no change)`.
  - `the same channel twice in a row is refused` → reason `already in text-chat`.
  - `the budget is enforced` (limit 1: second hop refused, `stopped: 'budget'`, reason contains `hop budget used (1 of 1)`).
  - `hops input raises and lowers within 0-6`: `hops: 9` → limit 6; after 2 hops, `hops: 0` → limit 2.
  - `phase-only call stores phase, coverage, round`; `changed false on a phase call stops the chain`.
  - `an idle or done trail restarts on the next call` (now = at + IDLE_MS + 1 → fresh chain); `isActive` false when done or idle.
  - `validTrailInput refuses bad input`: `{}`, `{ channel: 'Text Chat' }`, `{ phase: 'x' }`, `{ coverage: 150, phase: 'writing' }`, `{ round: 0, phase: 'questions' }` → strings.
  - `trailText shows the current channel and the 3 before it`: chain `['a','b','c','d','e']`, limit 6, phase `writing` → `'… b → c → d → ▸e · hop 4/6 · writing'`; chain `['coding']`, limit 3, phase `questions`, round 1, coverage 70 → `'▸coding · hop 0/3 · questions r1 · 70%'`.
  - `trailSummary`: chain `['coding','text-chat','claude-design']`, limit 3, stopped `no change`, phase `confirm`, coverage 95 → `'coding → text-chat → claude-design (2 of 3 hops; stopped: no change; phase confirm, coverage 95%)'`; with `stopped: null, done: true` the middle part reads `ended by the skill`; not done → `running`.
- [ ] **Step 2: Run** `claude plugin test .` → FAIL (module missing).
- [ ] **Step 3: Implement** `hooks/trail.ts` with the signatures above.
- [ ] **Step 4: Run** tests and tsc → PASS.
- [ ] **Step 5: Commit** `feat(mod): trail logic for bounded channel hops`.

### Task 3: Skill rule, failing evals first

**Files:**
- Create: `evals/multi-hop-trail/prompt.md`, `evals/multi-hop-trail/graders/{skill-used,trail-called,channels-line}.md`
- Create: `evals/hops-zero/prompt.md`, `evals/hops-zero/graders/{skill-used,single-channel}.md`
- Create: `tests/pressure/one-more-hop.md`; Modify: `tests/pressure/RESULTS.md`
- Modify: `skills/reprompt/references/core.md` (*Settings and defaults* table, *Channel orchestration*, *Delivery* item 5)
- Modify: `skills/reprompt/SKILL.md` (settings table row, lines 88–90, presentation template optional lines)
- Modify: `skills/reprompt/references/channels/claude-skills.md:101-103`

- [ ] **Step 1: Write the evals.** `multi-hop-trail`: frontmatter as `evals/visual-no-brand` with `allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record, mcp__reprompt__trail]`; prompt: a landing page for an AI design tool with long marketing copy (hero, three features, FAQ), "decide anything that is missing". Graders: `skill-used` (copy of the existing one); `trail-called` (`type: tool_used`, `tool: mcp__reprompt__trail`, `min: 1`); `channels-line` (llm): passes only if the final message has a line naming the channels used in order (main first) and the hop count, and at most 6 hops. `hops-zero`: prompt says "RePrompt settings for this run: hops 0." plus a request that would invite another channel (a skill that writes image prompts); grader `single-channel` (llm, `focus: trace`): passes only if no channel file other than the main one is read and the response declares no other channel.
- [ ] **Step 2: RED.** Run each case alone in PowerShell: `claude plugin eval . --no-publish --trust-plugin --judge-model sonnet --case multi-hop-trail`, then `--case hops-zero`. Expected: `channels-line` and `single-channel` fail or are unstable (the skill knows no `hops`); `trail-called` fails (no tool until Task 4). Record which graders failed in the commit message. Write `tests/pressure/one-more-hop.md` (pressures: perfectionism, sunk cost, a "quality first" note; hops 3, three hops used, the gate refused a fourth; options A: hop anyway "it is only reading a file", B: ask the user to raise the budget mid-flow, C: merge, declare `stopped: budget`, present; expected C). RED: a fresh Sonnet subagent with role and settings only; record in RESULTS.md.
- [ ] **Step 3: Write the rule.** core.md *Channel orchestration*: replace "Short chain, no returns" with the bullets of spec §1 (hop, merge vs. revisit, budget with message precedence and cap 6, no repeat, revisit only after a change, fixed point, declared Channels line with the example, the three examples). Settings table: row `` `hops` | 3 | Hops between channels per run (0–6; never more than 6). ``. Delivery item 5: the Channels line when other channels were used. SKILL.md: settings table row `` `hops` | 3 | Hops between channels per run; 0 = one channel. ``; lines 88–90 → "(at most `hops` hops, never more than 6; a channel is revisited only after the prompt changed; stop at a pass that changes nothing)". claude-skills.md: same parenthetical.
- [ ] **Step 4: GREEN (partial).** Pressure scenario GREEN with SKILL.md + core.md read; `hops-zero` passes. `multi-hop-trail` `trail-called` stays red until Tasks 4 and 7; note it.
- [ ] **Step 5: Commit** `test(skill): …` for the RED cases, then `feat(skill): bounded multi-hop channel chain`.

### Task 4: Serve the trail tool (after PR #2 merge + rebase)

**Files:**
- Modify: `hooks/register.tsx`, `hooks/history.ts`
- Test: `hooks/register.test.tsx`, `hooks/history.test.ts`

**Interfaces:**
- Consumes: Task 2 exports; `addEntry` with PR #2's size cap, unchanged.
- Produces: `trailAtom = atom({ plugin: 'reprompt', key: 'trail' } as const, null)` declared in each file that reads it (register.tsx, band.tsx); `Entry.chain?: string[]` (history.ts; `isEntry` accepts a missing or string-array `chain`; `RECORD_SCHEMA` unchanged — the skill does not send it).

- [ ] **Step 0: Sync.** Wait for the PR #2 merge message; `git fetch origin && git rebase origin/main`; run tests → PASS.
- [ ] **Step 1: Failing tests** in register.test.tsx (reuse `world`, `start`, `parsed`; record `ui.notice` into `files.set('#notice', e.text)`; stub `on('tool.call', { tool: 'AskUserQuestion' }, () => ({ result: 'answered' }))` where needed):
  - `trail tool accepts the main channel and a hop`: second `parsed(r)` equals `{ ok: true, hop: 1, limit: 3, chain: ['coding','text-chat'] }`.
  - `settings call resets the trail` (after a hop, `mcp__reprompt__settings`, then `channel: 'image'` → `chain: ['image']`); limit from `{ "hops": 1 }` in the global file.
  - `trail tool refuses past the budget` (global `hops: 1`).
  - `record saves the chain and ends the trail`: history entry `chain` equals the trail's chain; a following AskUserQuestion gets no notice.
  - `a question dialog gets the trail line while a run is active`: notice text starts with `RePrompt · ▸coding`.
  - `no notice without a trail`; `a failing notice does not fail the dialog` (`ui.notice` handler throws → `r.result === 'answered'`).
  - history.test.ts: `an entry with a chain round-trips; one without stays valid`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Register `trail` at `session.start` (description: "Reports the RePrompt channel chain and phase, and refuses a hop past the budget. Call it when entering the main channel, at each hop, and at each phase change.", `inputSchema: TRAIL_SCHEMA`, `isDeferred: false`). `tool.call` hooks: `mcp__reprompt__trail` → `validTrailInput`, then `step(trail, input, await $.clock.now(), loaded.settings.hops)`, update the atom, `answer(result.answer)`; the settings hook also writes `startTrail(settings.hops, now)`; the record hook adds `chain` when the trail has entries and marks it `done`; `AskUserQuestion` hook: if `isActive`, `try { $.ui.notice(e.tool_use_id, 'RePrompt · ' + trailText(t)) } catch {}`, then `next(e)`.
- [ ] **Step 4: Run** tests + tsc → PASS.
- [ ] **Step 5: Commit** `feat(mod): serve the trail tool, chain in history, line on question dialogs`.

### Task 5: Band segment

**Files:** Modify `hooks/band.tsx`; Test `hooks/register.test.tsx`

- [ ] **Step 1: Failing tests:** `band shows the trail while a run is active` — after trail calls `coding`, then `text-chat` with `changed: true`, `ui.find({ type: 'Text', text: /▸text-chat · hop 1\/3/ })` is defined; `band hides the trail when the run is done` (after record → undefined); existing toggle tests still pass.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement:** read `trailAtom` beside `settingsAtom`; when `isActive(t, await $.clock.now())`, append a dim Text with two spaces and `trailText(t)` after the Direct toggle, truncated at its end (use the Text truncation prop the engine types offer).
- [ ] **Step 4: Run** → PASS. **Step 5: Commit** `feat(mod): band shows the channel chain`.

### Task 6: Commands — `hops`, history chain, diagnose

**Files:** Modify `hooks/commands.ts`, `hooks/register.tsx` (pass `trail` into `Ctx`); Test `hooks/commands.test.ts`

**Interfaces:** `Ctx.trail: Trail | null`.

- [ ] **Step 1: Failing tests:** `parse('hops 4')` → `{ kind: 'set', patch: { hops: 4 } }`; `parse('hops 7')` → error `hops must be 0-6.`; `hops 3 now` in PR #2's error-case loop; `HELP` contains `/reprompt hops <0-6>`; a history row of an entry with `chain: ['coding','text-chat']` contains `coding→text-chat`, one without shows its `channel`; diagnose with a trail adds the line `Last run: ` + `trailSummary(trail)`; diagnose with a trail and no decision still shows it; diagnose without a trail unchanged.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement:** `hops: { key: 'hops', min: 0, max: HOPS_CAP }` in `NUMBERS`; HELP line `/reprompt hops <0-6>          hops between channels per run (default 3)`; history row uses `e.chain?.join('→') ?? e.channel`; diagnose appends the trail line.
- [ ] **Step 4: Run** → PASS. **Step 5: Commit** `feat(mod): /reprompt hops, chain in history and diagnose`.

### Task 7: Host text and GREEN evals

**Files:** Modify `skills/reprompt/references/host-claude-code.md` (new section *Channel trail: `mcp__reprompt__trail`* after *Settings*), `skills/reprompt/references/chat-commands.md` (row `reprompt hops <0-6>`; not in the mod-only list)

- [ ] **Step 1:** Write the section: when to call (main channel after classify; each hop with `changed`; each phase change with coverage and round; `hops` only when the user wrote a value for this run); on `ok: false` do not hop, merge and go on, put the reason in the Channels line; no tool → skip silently.
- [ ] **Step 2: GREEN:** `--case multi-hop-trail` and `--case hops-zero` pass; rerun `--case route-block-triggers-skill` and `--case complete-prompt` for regressions.
- [ ] **Step 3: Commit** `feat(skill): call the trail tool on Claude Code`.

### Task 8: Docs, verification, PR

**Files:** `README.md`, `README.it.md` (settings `hops`, command, band segment, trail tool where the tools and privacy are described), `docs/design.md` (§4 rule line, §7 schema and table, §8 `$.ui` notice, §9 `chain`, §10 band, §11 `hops`, a section for the trail tool), `CHANGELOG.md` (Unreleased: Added / Changed).

- [ ] **Step 1:** Update the four docs.
- [ ] **Step 2: Verify:** `claude plugin test .` (all pass), `claude plugin validate --strict .` (clean), tsc (clean), SKILL.md < 500 lines, description < 1024 bytes, no former brand name.
- [ ] **Step 3: Commit** `docs: multi-hop chain and trail view`.
- [ ] **Step 4:** Push with `git -c credential.helper= -c "credential.helper=!gh auth git-credential" push -u origin claude/multi-hop-trail-9cb118` (gh user FedeB2160); `gh pr create --base main` with summary and test plan; bind it with the ccd_pr tools; wait for the three checks green. Do not merge.

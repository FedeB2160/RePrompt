# Multi-hop channel chain and trail view — Design

Status: approved 2026-12-08. File:
`docs/superpowers/specs/2026-12-08-multi-hop-trail-design.md`.

## Context

RePrompt's skill may consult other channels ("modules") to refine part of a
prompt, but the rule allows at most 2 hops and never a return to a channel
already in the chain (`skills/reprompt/references/core.md` *Channel
orchestration*, restated in `SKILL.md:88-90` and `channels/claude-skills.md:101-103`).
The rule is text only: nothing enforces it, and nobody sees which channel the
skill is in.

The user wants (1) more passes between channels, so the prompt can improve
further, without any risk of an infinite loop; (2) a view in the mod of the
channel in use now and the last 2–3 before it, plus phase, coverage and round.

## Goals

- A bigger, configurable hop budget, with revisits allowed when they can still
  add something.
- An anti-loop that holds even when the model ignores the text: enforced in the
  mod's code, with a hard cap no setting can exceed.
- The chain visible while the skill works: in the band, and on the question
  dialog while one is open.
- The chain kept afterwards: in history entries, `/reprompt history` and
  `/reprompt diagnose`.

## Non-goals

- The mod choosing channels or editing the prompt: the skill still decides
  every hop; the mod only counts, refuses and shows.
- A visual trail on surfaces without the mod (chat apps): there the text rule
  and the line under the prompt are all there is.
- Verifying that a pass "really" changed the prompt: the mod trusts the skill's
  `changed` flag (see Risks).

## Anti-goals

- A loop: the same channels revisited again and again, or a run that never
  reaches the presentation.
- RePrompt lines on question dialogs that are not RePrompt's.
- Breaking the other session's changes (PR #2) or the least-privilege list.

## Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | Served tool `mcp__reprompt__trail` that records **and gates**: refuses hops past the budget or cap, a repeat, a hop after a pass that changed nothing | One tool call per hop or phase; anti-loop enforced in code and text | **Chosen** by the user |
| B | Same tool, report only | Simpler; anti-loop stays advisory | Rejected: a model that ignores the rule still loops |
| C | Watch the skill's `Read` of `channels/<name>.md` | No new tool; misses revisits (file already in context) and phase/coverage | Rejected |

## Decisions (user, 2026-12-08)

| Decision | Choice |
|---|---|
| Budget | setting `hops`, default **3**, range 0–6; hard cap **6** in code |
| Revisits | allowed only when the prompt changed since that channel's last visit; never the same channel twice in a row; the chain stops at the first pass that changes nothing (fixed point) |
| View | band segment when the band is free + a line on the open question dialog (`$.ui.notice`) |
| Extras | chain in history; chain and stop reason in `/reprompt diagnose`; phase, coverage and round in the view |
| Mechanism | approach A |
| `hops` written in the message | reaches the gate through the tool's `hops` input; may raise or lower, clamped to 0–6 |

Calls I made (check them while reading): merge into main is not a hop, a
revisit of main is; `changed` also on phase-only calls; `hops` may be set in a
project file; 30-minute idle expiry of the trail; the band marks the last
chain entry as current; trail state reset by the `settings` call.

## After approval

1. Commit this document as
   `docs/superpowers/specs/2026-12-08-multi-hop-trail-design.md`.
2. `superpowers:writing-plans`: an implementation plan, shown for approval.
3. Implement: files free now first (`trail.ts`, `config.ts`, `types`, skill
   text with a failing eval first); shared files after PR #2 merges and a
   rebase.
4. Tests, validate, tsc, docs, push, PR against `main`. No merge.

## 1. The rule (skill, host-neutral)

Rewrites core.md *Channel orchestration*, bullet "Short chain, no returns":

- **Hop**: moving to a channel to refine part of the prompt. The main channel
  (chosen at step 1) is the first entry of the chain and is not a hop.
- **Merge vs. revisit** (my call, from the builder check): the final merge of
  the helpers' work into the main channel's prompt is not a hop and is not
  reported. Going back to the main channel to apply its rules again to the
  changed prompt is a revisit: a hop, reported like any other.
- **Budget**: at most `hops` hops per run (default 3; 0 = single channel).
  A value the user writes for this run ("use 5 hops", "no other channels" = 0)
  wins over the saved one, as every setting does. Never more than **6**,
  whatever a setting or the message says.
- **No repeat**: never the channel you are in.
- **Revisit only after a change**: a channel already in the chain may be
  visited again only when the prompt changed since its last visit.
- **Fixed point**: when a pass changes nothing, the chain ends; merge and go on
  to self-critique.
- **Declared**: one line under the prompt, e.g.
  `Channels: claude-design → text-chat → claude-design (2 hops; stopped: no change)`.
- Examples: fine `claude-design → text-chat → claude-design`; not allowed
  `text-chat → text-chat`; not allowed a 4th hop with `hops 3`.

Revisit rule and fixed point together: since any no-change pass ends the chain,
every pass before the current one changed the prompt, so the mod only needs the
outcome of the pass just finished (`changed`) plus "not the current channel".

`hops` joins the settings tables in SKILL.md and core.md. `rounds` and `hops`
are independent caps.

## 2. The tool `mcp__reprompt__trail` (mod)

Registered at `session.start` beside `settings` and `record`
(`isDeferred: false`), served in a `tool.call` hook (no permission prompt, as
`record`).

Input (all optional, at least one of `channel` / `phase`):

| Field | Type | Meaning |
|---|---|---|
| `channel` | string, a channel file name without `.md` | entering this channel (first call: the main channel) |
| `changed` | boolean | did the pass just finished change the prompt; required on every `channel` call after the first; also accepted on a phase-only call, where `false` closes the chain (`stopped: "no change"`) |
| `hops` | integer | this run's budget, sent only when the user wrote one for this run (user decision 2026-12-08); raises or lowers the limit, clamped to 0–6; never lowers it under the hops already used |
| `phase` | `context` \| `questions` \| `writing` \| `confirm` | the flow step now |
| `coverage` | integer 0–100 | current estimate |
| `round` | integer ≥ 1 | current question round |

Answer (text JSON, as the other tools):
- accepted: `{ "ok": true, "hop": 2, "limit": 3, "chain": ["coding","text-chat","claude-design"] }`
- refused: `{ "ok": false, "reason": "hop budget used (3 of 3): merge into the main channel and go on" }`

Refusal reasons, checked in this order on a `channel` call after the first:
1. `changed` missing → "say whether the last pass changed the prompt";
2. `changed: false` → chain stops (`stopped: "no change"`), refused: "the last
   pass changed nothing: merge and go on";
3. same as the current channel → "already in <channel>";
4. chain already stopped → "the chain has ended (<why>)";
5. hops used ≥ limit → `stopped: "budget"`, refused with the budget line.

(Revised 2026-12-08: the stopped check comes before the budget, so a chain
that ended with no change says so even when the budget is also used.)

A refused hop records nothing in the chain. Phase, coverage, round and `hops`
are applied on any call, refused or not, before the checks.

Stop reasons shown later: `budget`, `no change`, or none ("ended by the
skill": the skill moved on without a no-change signal).

**Run boundaries.**
- A `mcp__reprompt__settings` call starts a run: the trail resets to empty with
  `limit = min(settings.hops, 6)`. Revised 2026-12-08: not while the current run
  has a trail that is not recorded and no user prompt came since; a second call
  in the same run keeps chain and budget.
- Revised 2026-12-08: `hops` lowers the limit at any time but raises it only
  before the first hop.
- A `channel` call with no trail, or with a finished one, starts a run the same
  way (the model may skip the settings call).
- A `mcp__reprompt__record` call ends the run: the chain is copied into the
  history entry and the trail is marked `done`.
- Builder's call, revised after the final review: a trail is shown (band,
  dialog line) only when the skill reported it since the user's last prompt
  and within 30 minutes, so an abandoned run never decorates later dialogs.
  Age never restarts a run: a fresh budget mid-run would bypass the cap.

**Skill side** (`host-claude-code.md`, new section): call `trail` when entering
the main channel (after classify), at every hop, and at each phase change with
coverage and round; on `ok: false`, do not hop: merge and go on, and put the
reason in the Channels line. No tool (no mod) → skip silently; the text rule
still applies.

## 3. State (`types/index.d.ts`)

`Settings` gains `hops: number`. `PluginState.reprompt` gains
`trail: Trail | null`:

```ts
export type Phase = 'context' | 'questions' | 'writing' | 'confirm'
export type Trail = {
  limit: number            // hops allowed this run
  chain: string[]          // channels in order, main first
  stopped: string | null   // 'budget' | 'no change' | null
  phase: Phase | null
  coverage: number | null
  round: number | null
  done: boolean            // record was called
  at: number               // last update, ms
}
```

The file stays self-contained (no imports).

## 4. Settings and commands

- `config.ts`: `DEFAULTS.hops = 3`, `HOPS_CAP = 6`, check `isInt(v, 0, 6)`.
  Project files may set it (bounded by the cap; not a security key) — my call.
- `commands.ts`: `hops` joins `NUMBERS` (0–6) and `HELP`; `/reprompt status`
  lists it automatically.
- `chat-commands.md`: row `reprompt hops <0-6>`. The skill reads `hops` like
  `threshold`, so it stays off the mod-only list PR #2 adds to
  `host-claude-code.md`.
- After PR #2: `hops 3 now` is a usage error for free (new parse rule); pin it
  in the error-case loop of `commands.test.ts`. `addEntry`'s size cap counts
  `chain` automatically. `flip($, key)` has two arguments; append the segment
  after the Direct toggle.

## 5. View

**Band** (`band.tsx`, after the Direct toggle), only while a trail is active
(not done, not idle):

```
RePrompt  [a] Auto: ON  [d] Direct: OFF   … coding → text-chat → ▸claude-design · hop 2/3 · writing
```

The current channel and at most the 3 before it; older ones as `…`. Phase
segment: `questions r1 · 70%`, `writing`, `confirm`. Truncated to
`bodyColumns`. Hidden under a survey, as today.

**Dialog line**: a `tool.call` hook on `AskUserQuestion`; when a trail is
active it calls `$.ui.notice(e.tool_use_id, "RePrompt · <same text>")`, then
`next(e)`. Never fails the call: a notice error is swallowed. No active trail →
plain `next(e)`, so other skills' dialogs are untouched.

## 6. History and diagnose

- `Entry` gains optional `chain?: string[]`. The mod fills it from the trail at
  `record`; the skill does not send it. Old entries stay valid.
- `/reprompt history` rows show `coding→text-chat→claude-design` in place of
  the channel when a chain exists.
- `/reprompt diagnose` adds one line from the trail:
  `Last run: coding → text-chat → claude-design (2 of 3 hops; stopped: no change; phase confirm, coverage 95%).`

## 7. Least privilege

Only `$.tool`, `$.ui` (`notice`), `$.state`, `$.clock` — all in design §8.
The `AskUserQuestion` hook reads nothing from the dialog and changes nothing
in it.

## 8. Files

- New: `hooks/trail.ts` (pure logic: `startTrail`, `step`, `trailText`,
  `TRAIL_SCHEMA`), `hooks/trail.test.ts`.
- Mine now: `hooks/config.ts`, `types/index.d.ts`, `core.md`, `SKILL.md`,
  `channels/claude-skills.md`, evals, pressure scenarios.
- After PR #2 merges (rebase first): `hooks/register.tsx`, `band.tsx`,
  `commands.ts`, `history.ts`, their tests, `host-claude-code.md`,
  `chat-commands.md`.
- Docs: README.md, README.it.md, `docs/design.md`, CHANGELOG.md.

## 9. Testing

- Mod (TDD, `claude plugin test .`): `hops` validation; `step` accepts the
  main channel, a hop, a revisit after a change; refuses missing `changed`,
  no change, repeat, budget, after stop; settings call resets; record saves the
  chain; band shows the last 3 + current and hides when done; dialog line only
  with an active trail; history and diagnose show the chain.
- Skill (failing eval first): `evals/multi-hop-trail` — a prompt spanning
  Claude Design and copy; graders: `tool_used mcp__reprompt__trail` min 1, and
  an llm grader on the Channels line; `evals/hops-zero` — `hops 0` written in
  the prompt, grader with `focus: trace` that no second channel is consulted.
  Pressure scenario `tests/pressure/one-more-hop.md`: budget refused, the
  "one more pass would polish it" temptation.
- `claude plugin validate --strict .`, tsc, SKILL.md < 500 lines.

## 10. Risks

1. `changed` is self-reported: a model that always says `true` can ping-pong
   until the budget; the cap bounds it at 6 hops.
2. The model may skip trail calls: the view lags; the text rule still holds.
3. One tool call per hop or phase: a few hundred tokens per run.
4. `$.ui.notice` placement differs per surface (above the dialog in
   fullscreen, under it elsewhere), and the call before `next(e)` follows only
   the API's own example: pinned by a mod test and checked by hand.
5. The `hops` input lets the model set its own budget; the skill text sends it
   only when the user wrote a value, and the cap of 6 bounds any mistake.

# `lean`: token-lean prompts and replies — design

Date: 2026-12-08. Status: approved.

## 1. Intent

RePrompt keeps analysing and optimizing the request with full, clear context for
the AI that does the work, and makes that AI spend fewer tokens, mostly in its
output. The prompt stays complete (core.md, *Everything inside*). The saving comes
from:

- **(a) leaner prompts:** a compact writing style;
- **(b) leaner replies:** explicit instructions on the shape and length of the reply.

It serves both the user's own spend when RePrompt runs the prompt here (run mode)
and users who export prompts to other AIs.

### Goals

- Shorter optimized prompts for the same content: no redundancy, plain words, compact forms.
- Replies that start with the result, without a preamble or recap, with an explicit length and a compact format.
- For agentic and coding targets: changed lines instead of whole files, the smallest change, an explicit stop condition, and a final 1–2 line note on what was not done or checked and the risks.
- Works in run and export mode. Users can switch it off or turn it up.
- Savings measured, not claimed.

### Non-goals

- A shorter RePrompt interaction or shorter skill files.
- Token counting or estimates inside a run.
- A band button for `lean`.

### Anti-goals (failure even if it "works")

- Dropping context, user facts, constraints, negations (not/never/no/only/except), numbers, code, paths or variables.
- Text with two readings, or text that needs decoding.
- Fragments in deliverables for other people (emails, reports, docs, UI copy, replies to customers).
- Rewriting an already-good prompt just to compress it.
- Token budgets or "think less" inside prompts (core.md already removes them).
- Using the names or branding of either source project for RePrompt features.

## 2. Sources and licensing

| Source | License | What RePrompt takes |
|---|---|---|
| [caveman](https://github.com/JuliusBrussee/caveman) 4.1.0, Julius Brussee | Apache-2.0 since 3.0.0 (MIT before). The "Caveman" name, wordmark and logo are trademarks (its TRADEMARKS.md). | **Ideas only.** Answer first. No ceremony or filler. Payload verbatim. Never drop negations. A plain-language floor in the spirit of ASD-STE100 (a public standard). No arrows or invented abbreviations. One example where several show one pattern. An explicit stop condition for agentic work. One line per review finding. Search results as `path:line` citations. Commit messages with the intent only. Paired baseline/candidate evaluation with a quality check. |
| [ponytail](https://github.com/DietrichGebert/ponytail) 5.3.3, DietrichGebert | MIT | **Ideas only.** End an agent's reply with 1–2 lines on what was skipped or not checked and the risks. The smallest complete change (reuse first, no unrequested extras, skipped extras named in one line). Sub-agents do not inherit the parent's rules, so the rules go into each brief. A setting with levels. |

Rules:

- Every passage is written fresh in RePrompt's words. No copied or adapted text, so
  the Apache-2.0 §4 duties do not arise (a copy of the license, the NOTICE text, change
  statements in modified files). If a passage is ever adapted later, that file needs
  the Apache-2.0 text, the NOTICE line "Caveman, Copyright 2026 Julius Brussee" and
  a change statement, or the MIT notice for ponytail.
- Both projects are credited in `THIRD_PARTY_NOTICES.md` as "ideas only", like the
  prompt-optimizer entry. The caveman entry says that "Caveman" is a trademark of
  Julius Brussee and that RePrompt is not affiliated with it. Naming the project in
  the notices and the README credits is nominative use, which its trademark policy
  allows.
- Feature names are generic English: the setting `lean`, the levels `off | on | max`,
  the file `references/lean.md`. The skill names neither project.

## 3. Setting

| Key | Values | Default | Scope |
|---|---|---|---|
| `lean` | `off` \| `on` \| `max` | `on` | global and project |

- `off`: behaviour as before this change.
- `on`: (a) and (b).
- `max`: like `on`. In addition, replies the user reads are telegraphic: fragments are allowed, and articles are dropped where the meaning stays. Deliverables for other people stay in plain prose.
- A project file may set `lean`. It shapes only length and form, and the never-cut
  list protects safety rules. So it is not global-only, unlike `auto`, `direct`,
  `mcp` and `bypass`.
- It reaches the skill like every other key: from `mcp__reprompt__settings`, from a
  chat-typed `reprompt lean on`, or from the user's words for one run ("without lean").

## 4. Skill behaviour

`SKILL.md` and `core.md` get one settings row each. `SKILL.md` gets one line in
*Before you start*: when `lean` is not `off`, also read `references/lean.md`. The
rules live only in `lean.md` (about 100 lines; 90 was an estimate).

**Never cut.** Context the target needs, user facts, constraints, negations, numbers
and units, code, commands, paths, names, quotes, `{{variables}}`, safety and
confirmation rules. Clarity wins over compression: a sentence with two readings goes
back to full form.

**(a) Write the prompt compact.** This is RePrompt's own writing style, not a rule
placed in the prompt (core.md: rigid style rules make the target's prose choppy).

- One statement per rule; each rule once; merge duplicates.
- Plain words, active voice, imperatives, one term per thing, short sentences.
- No filler, hedging, politeness, hype roles or restated goals.
- Compact forms where they read in one pass: `key: value` lists, ranges `3–5`, standard symbols `≤ ≥ × %`.
- No arrows and no invented abbreviations: they cost the same tokens and read worse.
- One example when several show the same pattern.
- Keep the XML tags and sections the channel template needs.

**(b) Ask for a lean reply.** Add a short output section, only for the points the
prompt leaves open:

- result first, reasons after and short;
- no preamble, no restated task, no closing recap or offers;
- an explicit length (words or items) and a compact format that fits the reader: code only, JSON, bullets, a table only for comparisons;
- code, commands, paths and errors copied exactly; code changes as changed lines plus context, not whole files;
- agentic and coding targets: end with 1–2 lines on what was not done or checked and the risks the user must know;
- coding targets: the smallest change that fully solves the task; reuse existing code before writing new code; no options, abstractions or extras nobody asked for; skipped extras named in one line. Safety, validation and the tests the task needs are never cut;
- agentic targets: an explicit stop condition. Stop when the acceptance check passes, with no polish or cleanup after; the final report holds only omissions and risks;
- prompts that delegate to sub-agents: the reply rules go into each sub-agent's brief, because sub-agents do not inherit them; sub-agents return search results as `path:line` citations, not file contents;
- compact formats by task: reviews as one line per finding (`path:line: severity: problem. fix.`); commit messages with the intent only;
- never token budgets or "think less": set length and format instead.

**Reader rule.** If the output is a deliverable for other people, lean means no
filler, never fragments, at every level.

**`max` and core.md.** `max` changes only (b), the style of replies the user reads;
(a) is the same as with `on`. With `max` a telegraphic reply style is wanted, so
core.md's warning about rigid style rules does not apply to that one instruction.
`lean.md` says so.

**Superpowers handoff.** In run mode, when the prompt goes to superpowers, the lean
reply rules still apply, but only to chat messages in that flow (result first, no
recaps, code as changed lines, a final risk line). Specs, plans and any written file
stay complete, with no length cap, because they are deliverables.
`references/superpowers-handoff.md` adds one line to the context it passes on:
"**Lean:** <level>, chat replies only".

**Channels.**

| Channel | (a) | (b) |
|---|---|---|
| text-chat | yes | yes |
| coding, claude-code, claude-code-extensions | yes | yes, plus changed lines, the smallest change, the stop condition and the risk line |
| agent-design | yes | yes: the rules go into each sub-agent's brief; `path:line` reports; the stop condition; the risk line in the final report |
| system-prompt | yes | as the assistant's default reply style (answer first, no filler); the persona's tone stays |
| claude-skills | yes | for the skill's own output instructions |
| claude-design | yes | chat replies only; the artifact's copy is a deliverable |
| image, video-audio | yes (already keyword-dense) | no |

**Interplay with existing rules.**

- Coverage and threshold are unchanged, and lean never skips a question. When reply
  length or format is a gap, the proposed default is the lean one ("Length: ≤ 200
  words (default)").
- Already-good prompt (`SKILL.md`, step 5): lean adds nothing and compresses nothing.
- Self-critique: lean adds one check to the same single pass, that nothing from the
  never-cut list is lost.
- Delivery: when lean shaped the prompt, one "What changed" bullet says how (for
  example "Lean: reply ≤ 200 words, result first, risk line"). The user can say
  "without lean" in Edit or in the request.
- No new rubric criterion and no token numbers inside a run. The optimized prompt
  often grows because context is added, so a before/after count would mislead.
- `/reprompt status` lists `lean` automatically.

## 5. Mod changes

- `types/index.d.ts`: `export type Lean = 'off' | 'on' | 'max'`; `Settings.lean: Lean`.
- `hooks/config.ts`: `DEFAULTS.lean = 'on'`; a `CHECKS.lean` entry with the reason
  "must be off, on or max".
- `hooks/commands.ts`: `parse('lean <v>')` follows the `mode` pattern:
  - a valid value alone sets it;
  - a valid value followed by more words is a usage error;
  - a single unknown word is the error "lean must be off, on or max.";
  - several words are a prompt to optimize.
  
  A HELP line is added.
- No change to `register.tsx` (the settings tool returns the whole object),
  `route.ts`, `history.ts` or `band.tsx`.

## 6. Measuring the saving

Eval cases, run one at a time with
`claude plugin eval . --no-publish --trust-plugin --judge-model sonnet --case <name>`:

1. `lean-export-text`: export mode, lean on, reply length and format left open. It
   checks the output section (result first, no preamble or recap, explicit length,
   compact format), that every user fact is kept, and that there is no token budget.
   It fails before the change.
2. `lean-agentic`: claude-code channel, export mode. It checks changed lines rather
   than whole files, the smallest change, an explicit stop condition, the final risk
   note, and that the scope is unchanged. It fails before the change.
3. `lean-run-short`: run mode, `direct on`, lean on, an explanation with open length.
   The final answer starts with the content, has ≤ 250 words and no closing offer.
   It fails before the change.
4. `lean-off-run`: the same task with `lean off`. It checks only that the task is
   done. It is the toggle guard and the paired baseline.
5. `lean-max-run`: the same task with `lean max`. It checks for a telegraphic reply,
   shorter than case 3, with every fact kept. It fails before the change.

**Paired figure.** Cases 3 and 4 run with `--json --keep-temp` on identical input:

- the headline is the per-run `costUsd` from `aggregate-result.json`: what the user
  pays, RePrompt's own additions included;
- second comes the final answer's output size from the kept trace (`output_tokens`
  if present, otherwise characters);
- the medians per arm go in the PR.

A local paired result supports only this fixture, not general savings.

**Regression.** `complete-prompt`, `system-prompt`, `direct-on`, `export-midjourney`
and `vague-coding` are re-run with the new default.

## 7. Coordination

A parallel change (multi-hop channel chain) edits `core.md`, `SKILL.md`,
`config.ts`, `commands.ts`, `types/index.d.ts`, the READMEs, `docs/design.md` and
the CHANGELOG:

- new files (`lean.md`, evals, this spec, the plan) are written first;
- the shared files are edited only after that change has merged and this branch has
  been rebased on `main`.

## 8. Next

Skill hooks are a separate project, with their own spec. Users would configure once
which process, style or domain skills RePrompt may call, generalizing today's
`superpowers` and `brand` hooks.

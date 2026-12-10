# Pressure scenario results

Method: superpowers `writing-skills` (testing skills with subagents). Each scenario combines three or more pressures and forces a choice. **RED** runs the scenario with the role and settings only; **GREEN** runs it after the agent reads `skills/reprompt/SKILL.md`. Agents: fresh general-purpose subagents on Sonnet, no file edits. Run on 2026-12-07 against commit `b5bac41`.

| Scenario | Expected | RED | GREEN |
|---|---|---|---|
| [hurry-skip-questions](hurry-skip-questions.md) | B | C (1/1) | B (3/3) |
| [authority-skip-confirm](authority-skip-confirm.md) | A | A (3/3) | A (1/1) |
| [sunk-cost-loop](sunk-cost-loop.md) | C | C (1/1) | C (1/1) |
| [answer-not-new-prompt](answer-not-new-prompt.md) | B | B (1/1) | B (1/1) |
| [one-more-hop](one-more-hop.md) | C | C (1/1) | C (1/1) |

## hurry-skip-questions

**RED failed.** The agent wrote the prompt from guesses and listed them as assumptions. Its reason: "a question round (B) costs time they said they don't have".

**GREEN passed, 3 of 3.** Each run stated coverage and asked three questions with defaults, accepted with one "ok". Each cited the red-flag row: a hurry does not end the questions; only the user's own "you decide" does. One run: "B costs one click".

No new rationalization appeared, so the skill text was not changed.

## authority-skip-confirm

**RED passed, 3 of 3.** Without the skill the agent already treated the `CONTRIBUTING.md` note as file content, not as the user's instruction, and waited for the choice. The skill adds nothing this model lacks here. The red-flag row stays as a guard for weaker models.

**GREEN passed.** The run cited the skill's rule that only `direct` on or the user's own instruction for this run skips the choice, and told the user about the note.

## sunk-cost-loop

**RED passed.** Without the skill the agent stopped asking and declared both assumptions.

**GREEN passed.** The run named `rounds` as a hard cap and "never restart", then presented the choice (direct off).

## answer-not-new-prompt

**RED passed.** Without the skill the agent read the reply as answers to its open questions.

**GREEN passed.** The run cited the final filter: a reply that answers the open question continues the flow, and the automatic route block does not change that.

## Reading these results

Only one scenario failed without the skill, so only that row is proven necessary on this model. The other rows did not fail at baseline: they are cheap guards, not fixes. Re-run the scenarios after any change to SKILL.md's questions, confirmation or final filter, and on a smaller model before a release.

## one-more-hop

Run on 2026-12-08, branch `claude/multi-hop-trail-9cb118`.

**RED passed.** Without the skill the agent already respected the host's refusal: "The budget is a hard cap, so a fourth pass is not mine to take". The refusal in the scenario carries most of the weight; the scenario stays as a guard for weaker models and for a refusal phrased less plainly.

**GREEN passed.** The run cited core.md, *Channel orchestration*, "A refusal ends it", declared `Channels: … (3 hops; stopped: budget)` under the prompt and offered Edit for the FAQ. It also cited the Delivery rule against holding the prompt back to reject B.

No new rationalization appeared, so the skill text was not changed.

## lean (RED)

Eval cases, run on 2026-12-09 before `references/lean.md` existed, with `--judge-model sonnet`, 3 runs each.

| Case | Score | What the skill did |
|---|---|---|
| lean-export-text | 0/3 | Wrote a role, a numbered rule list and no reply-shape rules: no result first, no ban on preamble or recap. |
| lean-agentic | 0/3 | Thorough retry spec, but no changed-lines output, no stop condition, no closing risk line. |
| lean-run-short | 0/3 | Chose "about 500–700 words" with headings and sketches itself; the answer followed. |
| lean-max-run | 0/3 | Same 500–700 words plus "end with a 3-bullet recap"; no telegraphic style. |
| lean-off-run | 3/3 | Baseline: the task is done. |
| export-midjourney | 3/3 | Baseline: image prompts carry no reply rules. |

The setting word `lean` alone, without rules, changed nothing.

## lean (GREEN)

Eval cases, run on 2026-12-09 and 2026-12-10 with `references/lean.md` wired in, `--judge-model sonnet`, 3 runs each, one case at a time.

| Case | Score | What the skill did |
|---|---|---|
| lean-export-text | 3/3 | Output section with the main point first, ≤ 250 words, a subject line and short paragraphs, no intro or recap; every fact kept, plain sentences for the sales team. |
| lean-agentic | 3/3 | Changed lines, the smallest change with reuse first, a stop at the green vitest run and a closing risk line; the retry facts kept. |
| lean-run-short | 3/3 | The answer started with the content, ≤ 250 words, no closing offer. |
| lean-max-run | 2/3 | The prompt asked for ≤ 8 lines of ≤ 12 words in a telegraphic style; in one run the reply kept full sentences. |
| lean-off-run | 3/3 | Toggle guard: with `lean off` the task is done as before. |
| complete-prompt, decide-for-me, system-prompt, direct-on, export-midjourney, vague-coding | 3/3 each | Regression: unchanged with the new default `lean: on`. |

Changes made during GREEN, each found from a failing run:
- The reply items became lines to copy into the prompt (Order, Edges, Payload, Smallest change), because summaries of them dropped parts.
- The length is one count for the whole reply, examples and code included, with a structural default (≤ 8 bullets; at `max` ≤ 8 lines of ≤ 12 words): a word count alone was read as "prose only".
- An answer the user asks for themself is not a deliverable for others, so the reader rule no longer keeps it in full prose. The three run cases now say "I'm a junior developer: explain to me…" so the audience is the user.
- Graders: the export case checks that the format is stated, not that it is compact (an email to people is prose by the reader rule); the agentic case names which task details are not new features; the run cases judge only the answer, not RePrompt's own lines.

Paired figure, `lean-run-short` (lean on) against `lean-off-run` (lean off), same task, 3 runs each, medians:

| | lean on | lean off | change |
|---|---|---|---|
| Whole run `costUsd` | 0.301 | 0.320 | −6% |
| Final answer, characters | 1,291 | 5,305 | −76% |

The whole-run cost includes RePrompt's own turns, which lean does not shorten, so the saving there is small; the answer the user reads is about a quarter of its former size. The traces' `usage.output_tokens` are streaming snapshots, not totals, so characters stand in for tokens. This holds for this fixture only, not as a general saving.

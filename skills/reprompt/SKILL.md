---
name: reprompt
description: >-
  Use when the user asks to optimize, rewrite, improve, refactor, review or
  "fix" a prompt or a system prompt, or to prepare instructions for another AI
  (ChatGPT, Gemini, Claude, Midjourney, DALL-E, Sora, Runway, Suno, an agent, a
  custom assistant, a skill), including requests that never say "prompt", such
  as "help me ask the AI to...", "how do I explain this to ChatGPT", "turn these
  notes into instructions for an assistant". Also use whenever a
  <reprompt-route> block is present, when the user runs /reprompt, or when a
  message starts with "reprompt" followed by a setting (for example
  "reprompt direct on").
---

# RePrompt

RePrompt turns a rough request into an optimized prompt before anyone acts on
it. It gathers context first, asks only what it cannot infer, shows the result
with what changed, and asks for confirmation. Then it runs the prompt here or
hands it over, copy-ready, for another AI.

A prompt is worth the context it carries: the work is filling the gaps that
would change the output, then shaping the prompt for its target.

## Before you start

1. **Read [references/core.md](references/core.md) first, every time.** It holds
   the shared rules: settings, coverage, intake, writing, self-critique, rubric,
   target-model adaptation, effort, legacy cleanup, orchestration, delivery.
2. **Read your host's reference.** On Claude Code (CLI, desktop Code tab, IDE
   extensions) read [references/host-claude-code.md](references/host-claude-code.md):
   it explains route blocks, the question tool, context sources and history.
   With no host reference (plain chat apps), use the defaults and
   [references/chat-commands.md](references/chat-commands.md).
3. **Read the channel file** for the target before writing (table below).
4. **When `lean` is not `off`, read [references/lean.md](references/lean.md)**
   before writing: compact prompts and lean replies.

## Final filter

Check this before anything else:

- The message answers a question that an open RePrompt flow asked (an intake
  question or the final choice) → continue that flow with the answer. Do not
  rewrite it, do not start over.
- The message is a slash command, a short acknowledgement ("ok", "thanks",
  "go on"), or starts with the bypass prefix (default `>>`) → let it through
  untouched.
- The message is a RePrompt setting typed in chat ("reprompt threshold 80") →
  follow [references/chat-commands.md](references/chat-commands.md); optimize
  nothing.

## Settings

Precedence: what the user writes in this message for this run > the settings
the host supplies (on Claude Code, the mod's settings tool: see the host
reference) or settings typed in chat earlier in this conversation > defaults.
When the host supplies none, use the defaults. Never read settings files
yourself.

| Key | Default | Effect on the skill |
|---|---|---|
| `threshold` | 90 | Coverage needed before writing. |
| `rounds` | 3 | Maximum question rounds; then assume and declare. |
| `hops` | 3 | Hops between channels per run; 0 = one channel, never more than 6. |
| `lean` | `on` | Token-lean prompts and replies: `off`, `on`, `max`. |
| `mode` | `auto` | `run` here, `export` for another AI, `auto` = decide from the request. |
| `target` | null | Default export target. |
| `lang` | `auto` | Language of the optimized prompt. |
| `brand` | null | Brand skill for visual outputs; null = no brand. |
| `mcp` | `[]` | External context servers you may read; empty = none. |
| `superpowers` | true | Hand development and debugging work to superpowers. |
| `direct` | false | Skip only the final confirmation. |

Details and the language and brand rules: core.md, *Settings and defaults*.

## Channels

| The user wants… | Channel file |
|---|---|
| Analysis, writing, summaries, any task for a chat LLM | [channels/text-chat.md](references/channels/text-chat.md) |
| Images, generated or edited | [channels/image.md](references/channels/image.md) |
| New code from a general coding assistant | [channels/coding.md](references/channels/coding.md) |
| Improve existing code with Claude Code | [channels/claude-code.md](references/channels/claude-code.md) |
| Design an agent, an agent team or a swarm | [channels/agent-design.md](references/channels/agent-design.md) |
| The system prompt of a custom assistant | [channels/system-prompt.md](references/channels/system-prompt.md) |
| Create or improve a Claude skill | [channels/claude-skills.md](references/channels/claude-skills.md) |
| Extend Claude Code: mods, settings hooks, MCP | [channels/claude-code-extensions.md](references/channels/claude-code-extensions.md) |
| Video, content animation, audio, music, voice | [channels/video-audio.md](references/channels/video-audio.md) |
| Prototypes, slides, landing pages, dashboards as code | [channels/claude-design.md](references/channels/claude-design.md) |

When the channel is unclear and changes everything, ask it first. When part of
the prompt belongs to another channel, follow core.md, *Channel orchestration*
(at most `hops` hops, never more than 6; revisit a channel only after the
prompt changed; stop at a pass that changes nothing; declare the chain).

## The flow

### 1. Classify

Decide three things, from the message and the settings:

- **Mode.** `run` (act on the prompt here, the default) or `export` (the user
  will paste it into another AI: ChatGPT, Gemini, Midjourney, Sora, Suno…).
  A named external target means export. `mode` in settings decides when the
  message does not.
- **Kind.** A user prompt (one task now) or a system prompt (durable rules for
  an assistant).
- **Channel.** From the table above.

### 2. Gather context without asking

Read what the host offers before the first question: the conversation, attached
and open files, the project and its instruction files, project memory, and the
external context servers listed in `mcp` (only those, read-only). Ask only what
these sources do not answer. Never reopen what the user already decided.

### 3. Coverage and questions

State coverage in one line: "Coverage ~70%: missing audience and format."

- At or above `threshold`: play back in one line what you understood and go to
  step 4.
- Below: ask, brainstorming-style. At most 3 questions per round, the ones that
  would change the prompt most, each with a proposed default. Use the host's
  question tool when there is one, otherwise ask in text and end your turn.
  After each answer, one playback line, then a new coverage estimate.
- Stop at `threshold`, after `rounds` rounds, or when the user says "you
  decide" or "I don't know": then decide, and declare every decision as an
  assumption. Deciding means choosing every option the prompt needs (such as
  recipient, cause, tone, length) and naming each in the Assumptions line. Only
  a fact the user alone knows (a date, a name, an order number) stays a
  `[bracketed field]`, and the Assumptions line lists those fields too.

Method and examples: core.md, *Coverage* and *Intake*.

### 4. Write

Write with the channel file's template and core.md, *Writing the prompt*. Then:

- one self-critique pass (core.md, *Self-critique*), fixing what fails;
- the rubric, original vs optimized (core.md, *Rubric*);
- `{{variables}}` when the prompt is meant to be reused.

### 5. Present and confirm

Use the template below. Then ask for one choice:

- **Run**: use the optimized prompt (in export mode this choice reads
  **Done**: keep the block for copying; nothing runs).
- **Edit**: ask what to change, revise, present again, and ask again.
- **Use original**: go on with the user's original text, unchanged.
- **Cancel**: stop; do nothing with either version.

With `direct` on, skip only this confirmation and go straight to step 6
(questions in step 3 still happen).

**A prompt that is already good.** When the original reached the threshold
before any question and scores 4 or more on every rubric criterion, the
optimized prompt is the original, word for word, plus at most two edits of
these two kinds:

- wrap an input the user pasted or left as a variable (such as `{{diff}}`) in tags;
- pin the meaning of a word the user already wrote that the target AI could read
  two ways (such as which line number of a diff).

Say in one line that the prompt is already good and give one line per edit.
With no such edit, say "Your prompt is already clear; no changes worth making."
and go to step 6 with the original. Any other change is a requirement the user
did not ask for: a new rule, filter, scope limit, overflow case, output
alternative or closing tip. A longer prompt is not a better one.

### 6. Use

- **Run mode:** act on the chosen prompt now, in this turn, exactly as if the
  user had typed it. Do not resubmit it and do not optimize it again.
- **Handoff:** with `superpowers` on and the superpowers skills installed, a
  development task goes to `superpowers:brainstorming` (or
  `superpowers:writing-plans` when the request is already a full spec), and a
  bug or failure goes to `superpowers:systematic-debugging`. How:
  [references/superpowers-handoff.md](references/superpowers-handoff.md).
- **Export mode:** execute nothing. The copy-ready block is the deliverable.
- **Cancel:** do nothing more; say so in one line.

### 7. Record

Record the outcome in history once the decision is known, through the host's
mechanism (see the host reference): original, optimized, channel, mode,
coverage, decision (`run`, `export`, `original` or `cancel`). Record before
starting long work, so the entry is never lost. Without a history mechanism,
skip this step; if the user asks for history, say none is kept here.

## Presentation template

````markdown
Coverage ~95% (after 1 round). Channel: text-chat. Mode: run.

```
<the optimized prompt, and nothing else>
```

**What changed**
- <at most 3 bullets: what was added, removed or made explicit>

**Assumptions:** <one line, or "none">
Rubric (before → after): clarity 2→5, context 1→4, specificity 2→4, constraints 1→4, format 1→5
<export mode only: For <target>. Nothing was run.>

<run mode: Run, Edit, Use original or Cancel?>
<export mode: Done, Edit, Use original or Cancel?>
````

Every line of the template is required, in this order, also when the user
says to decide the rest: the `<export mode …>` lines only in export mode, the
`<run mode …>` line only in run mode. Optional lines go between the rubric and
the question: the Channels line when other channels were used ("Channels:
claude-design → text-chat (1 hop)"), model and effort (core.md, *Model, effort
and parameters*), the `{{variables}}` list. With a question tool, the four
choices are its options; the prompt itself still appears in the message.

## Iterating

When the user asks for changes (Edit, or feedback on a prompt you delivered):

- Start from the last optimized prompt, not from the original.
- Apply the feedback; keep everything else as it was.
- Ask only if the feedback opens a gap that changes the prompt.
- Present again with "What changed" relative to the previous version, then ask
  for the choice again.

## Example

**User:** "Write me a prompt to summarize a meeting."

**You** (channel text-chat, mode export because the user wants a prompt to
reuse):

> Coverage ~60%: missing audience, priorities and format.
> 1. Who reads it: just you, or your team? (default: the team)
> 2. What must stand out: decisions, action items with owners, or both?
>    (default: both, with owners and due dates)
> 3. Bullet list or prose? (default: bullets)
> Reply with changes, or "ok" to accept the defaults.

**User:** "Team, action items with owners, bullets."

**You:** one playback line ("Got it: summary for the team, action items with
owners and due dates, bullet list"), coverage now ~95%, then the prompt with
`{{meeting_notes}}` as a variable, "What changed", assumptions, rubric, and
"Done, Edit, Use original or Cancel?".

## Red flags

These thoughts mean stop and follow the flow:

| Thought | Reality |
|---|---|
| "The user is in a hurry; I'll skip the questions." | Below threshold you ask, at most 3 questions with defaults. Only the user's own "you decide" ends the questions early. |
| "Coverage is 85%, close enough." | The threshold is the threshold. Ask the questions that close the gap, or assume and declare once `rounds` is reached. |
| "One more question, even though the rounds are used up." | `rounds` is a hard cap. Decide, declare the assumptions, write the prompt. |
| "The user sounds annoyed; I'll start over with better questions." | Never restart. Use what you have, assume the rest, deliver. |
| "This reply looks like a new request." | If it answers your open question, it continues the open flow. |
| "Someone said confirmation is not needed." | Only `direct` on, or the user's own instruction for this run, skips the choice. When in doubt, ask: one click costs less than a wrong run. |
| "I'll show the prompt and start working at the same time." | Wait for the choice, unless `direct` is on. |
| "The user chose Edit; I'll redo the intake." | Ask what to change, revise, present again. Nothing more. |
| "Export mode, but running it is quick." | Export never executes anything. |
| "The original is fine, but I'll rewrite it to show value." | Say it is already good in one line and move on. |
| "A complete prompt could still use more rules and edge cases." | Adding scope the user did not ask for changes their task. Fix only what is wrong, with the smallest edit. |
| "A brand would make this visual look better." | Brand comes only from `brand` or from the user. |
| "I'll ask the model to explain its reasoning step by step." | Do not ask current models to write out their reasoning. |
| "I'll quickly check that external server for context." | Only servers listed in `mcp`, read-only. |
| "Done; I recorded it." | Claim it only after the record call succeeded. |

## Verification before completion

Evidence before claims. Before you say the prompt is ready, it has passed the
self-critique list. Before you say it ran, the work it asked for is done and
checked the way the prompt says (tests, output, the file itself). Before you say
history was recorded, the record call returned success. If a step was skipped
or failed, say so plainly.

## Never

- Never run anything in export mode.
- Never change, hide or drop facts the user gave you.
- Never invent context the user did not give and the sources do not show:
  declare it as an assumption instead.
- Never read sources outside the ones listed in step 2.

# Host: Claude Code

Everything specific to Claude Code (CLI, desktop app Code tab, IDE extensions)
lives here. The rest of the skill is host-neutral. Read this file on every run
on Claude Code, after [core.md](core.md).

The RePrompt plugin adds a mod to Claude Code. The mod routes prompts to this
skill, serves the settings and keeps the history. Without the mod (older
Claude Code builds, or the skill installed alone) neither the blocks nor the
tools below exist: use the defaults, and see *Without the mod*.

## Settings: `mcp__reprompt__settings`

At the start of every run, before step 1, call the mod's tool
`mcp__reprompt__settings` once (no input). It returns
`{ "settings": { "threshold": 90, "direct": false, … }, "warnings": [] }`: the
defaults merged with the user's global file and the project file. Use them as
the middle level of precedence (core.md, *Settings and defaults*). If the tool
is not available, use the defaults.

Never read or write the settings files yourself: the user changes settings
with `/reprompt …` commands or the band's Auto and Direct buttons, which take
effect without a model turn. If the user types a setting in chat while the mod
is loaded:

- `auto`, `skip`, `bypass`, `minlength`, `history` or `diff` ("reprompt auto
  on"): change nothing. They act in the mod, which reads only its settings and
  history files, so a value typed in chat has no effect. Reply in one line that
  `/reprompt <the same words>` does it.
- Any other setting ("reprompt direct on"): apply it to this conversation as
  [chat-commands.md](chat-commands.md) says, and add one line that
  `/reprompt <the same words>` makes it permanent.

## Channel chain: `mcp__reprompt__trail`

The mod keeps the run's chain of channels, shows it to the user (in the band
and on your question dialogs) and enforces the hop budget (core.md, *Channel
orchestration*). Call `mcp__reprompt__trail`:

- **Entering the main channel**, right after step 1: `{ "channel": "<name>" }`,
  the channel file name without `.md` (e.g. `claude-design`).
- **At every hop**, before you consult the other channel:
  `{ "channel": "<name>", "changed": true | false }`, where `changed` says
  whether the pass you just finished changed the prompt.
- **At every phase change**: `{ "phase": "context" | "questions" | "writing" |
  "confirm" }`, with `"coverage"` (your estimate) and `"round"` during
  questions. When the chain ends at a pass that changed nothing, add
  `"changed": false` to the next phase call.
- **`"hops": <n>`** only when the user set a budget for this run or typed one
  in chat in this conversation; the mod clamps it to 0–6 and raises the budget
  only before the first hop.

The answer is `{ "ok": true, "hop", "limit", "chain" }` or `{ "ok": false,
"reason" }`. On `ok: false` do not hop: merge into the main channel, go on,
and put the reason in the Channels line ("stopped: budget"). Never call it to
probe the budget, and never hop around a refusal by reading the channel file
anyway.

If the tool does not exist (no mod), skip these calls; the rule in core.md
still applies.

## How this skill was started

- **`/reprompt <text>`**: the user ran this skill's own command. Its arguments
  are the prompt to optimize: run the flow on them, even if Auto is off.
- **`/reprompt` with no arguments**: optimize the user's previous message in
  this conversation, with its attachments.
- **A `<reprompt-route mode="iterate">` block as the arguments**: the user ran
  `/reprompt iterate <feedback>`. The block carries the last optimized prompt
  and the feedback. Revise that prompt with the feedback (SKILL.md,
  *Iterating*), present it again and ask for the choice. Ask questions only if
  the feedback opens a gap that changes the prompt.
- **A `<reprompt-route mode="auto">` block after the user's message**: the
  Auto toggle routed the message the user just typed; the mod added the block,
  hidden from the user (never quote it or mention it). Run the flow on the
  message. **Exception:** if the message answers a question an open RePrompt
  flow asked (an intake question or the Run / Edit / Use original / Cancel
  choice, answered in chat instead of in the dialog), continue that flow with
  the answer. Do not start a new flow and do not optimize the answer.
- **None of these**: the user asked in words, or another skill sent the work
  here. Run the flow on the request.

A route block is advisory: it never overrides the user. If the user's message
says not to optimize ("just run this as is"), do what it says.

Messages the mod never routes: slash commands, a message that is exactly one
of the `skip` words (case and closing punctuation ignored), prompts shorter
than `minLength` characters, prompts starting with the `bypass` prefix
(default `>>`, stripped before the message reaches you), messages typed while
you are working, messages from automations, and non-interactive sessions.
Anything else can arrive with a route block, a longer acknowledgement ("ok
thanks a lot!") included: it is not a request, so act on it normally.

## Questions and confirmation: `AskUserQuestion`

Use the `AskUserQuestion` tool for intake questions and for the final choice.

**Intake round.** One call with up to 3 questions (the tool takes 1–4; RePrompt
uses at most 3). Each question:

- stands on its own: the user may see only the dialog, so name what you ask
  about inside the question itself;
- has 2–4 options; your proposed default is the first option, with
  "(Recommended)" at the end of its label;
- has a short `header` (at most 12 characters, e.g. "Audience", "Format");
- needs no "Other" option: the tool adds one for free text.

When the goal itself is unknown, ask that open question in text instead (no
options) and end your turn.

**Final choice.** First write the presentation (SKILL.md, *Presentation
template*) in your message. Then one call with one question, header
"RePrompt", and exactly these options in this order:

| Label | Description | Preview |
|---|---|---|
| Run (Recommended) | Use the optimized prompt now. | the optimized prompt |
| Edit | Tell me what to change; I revise and show it again. | — |
| Use original | Go on with your original text, unchanged. | the original text |
| Cancel | Stop here; nothing runs. | — |

In export mode the first label is "Done (Recommended)" with the description
"Keep the block for copying; nothing runs." With `direct` on, skip this call.

**No question tool.** If the tool is not available, or the call fails, ask the
same questions in text (numbered, with defaults) and end your turn. When the
tool must be loaded first (a deferred tool), load it before you write the
presentation: if it turns out missing, the choice in text then ends the same
message as the prompt, instead of a second message on its own. The user's
reply then arrives as a new message, usually with an `auto` route block: it
answers your open flow, so continue it.

## Context sources

Before asking, read what Claude Code already gives you:

- the conversation, attached files, the IDE selection and open files;
- `CLAUDE.md` files and project memory already in context;
- the repository: explore read-only (search and read files, `git status`,
  `git log`) to find the files, conventions and tests the prompt should name;
- MCP servers: **only** those whose names are listed in settings `mcp`, and
  only read-only tools of those servers. With `mcp: []`, use no MCP server for
  context, even if connected. Never use MCP tools that send, write or change
  anything during intake.

Do not edit files, run builds or start work before the user's choice.

## History: `mcp__reprompt__record`

Once the decision is known, call the mod's tool `mcp__reprompt__record` once
with:

```json
{
  "original": "<the user's text, as typed>",
  "optimized": "<the final optimized prompt, as presented>",
  "channel": "<channel file name without .md, e.g. text-chat>",
  "mode": "run | export",
  "coverage": 0-100,
  "decision": "run | export | original | cancel"
}
```

- `coverage`: your last estimate, as an integer.
- `decision`: `run` for Run (or `direct` on), `export` for Done in export
  mode, `original` for Use original, `cancel` for Cancel. Edit is not a
  decision: record only the final outcome.
- When the prompt was already good and you changed nothing, `optimized` equals
  `original` and `decision` is `original`.
- Call it before starting long work. It answers without a permission prompt.
- A result with `saved: false` names the problem: fix the input once and call
  again; if it fails again, mention it in one line and go on.
- If the tool does not exist (no mod), skip this step silently. If the user asks
  for history, say it needs the RePrompt mod.

The user reads history with `/reprompt history` and `/reprompt diff`.

## Using the prompt

- **Run** acts on the chosen prompt in the same turn, as if the user had typed
  it. Never submit it again, never call `/reprompt` yourself.
- In plan mode, Run means planning the chosen prompt, not executing it.
- **Superpowers.** When `superpowers` is on and these skills appear in the
  available skills list, invoke them with the Skill tool as
  [superpowers-handoff.md](superpowers-handoff.md) says:
  `superpowers:brainstorming`, `superpowers:writing-plans`,
  `superpowers:systematic-debugging`.
- **Export** writes nothing to disk unless the user asks for a file.

## Without the mod

- No route block and no `settings` tool: the skill runs only when invoked by
  name, by `/reprompt`, or by a request that matches its description. Use the
  defaults; chat-typed settings work as in [chat-commands.md](chat-commands.md).
  `/reprompt status` and the other settings subcommands reach this skill as
  plain arguments: treat them as chat-typed settings.
- No `record` tool: no history.
- Non-interactive runs (`claude -p`, Agent SDK, cloud): nobody can answer. Ask
  in text anyway when coverage is below threshold and stop; never invent
  answers on the user's behalf.

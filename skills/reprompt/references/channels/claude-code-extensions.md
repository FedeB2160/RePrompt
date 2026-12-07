# Prompts for Claude Code extensions (mods, settings hooks, skills, MCP)

Shared rules: [core.md](../core.md). This file adds only what is specific to this channel.

Channel for designing Claude Code extensions. The core is the newest family,
**mods** (Claude Code v2.1.287+; the facts here were checked against v2.1.335).
Mods, settings hooks, skills and MCP servers overlap, so this file also holds
the table for choosing the right mechanism before any prompt is written.

## Contents

1. [Choose the mechanism](#1-choose-the-mechanism)
2. [What a mod is](#2-what-a-mod-is)
3. [The four capability families (+ custom)](#3-the-four-capability-families--custom)
4. [Key questions to answer](#4-key-questions-to-answer)
5. [Two output types](#5-two-output-types)
6. [Templates](#6-templates)
7. [Security and trust (fixed section)](#7-security-and-trust-fixed-section)
8. [Quick technical reference](#8-quick-technical-reference)
9. [Examples](#9-examples)

---

## 1. Choose the mechanism

This is the **first decision**, made before writing the prompt: the wrong
mechanism costs far more than the wrong wording.

| | **Mod** | **Settings hook** | **Skill** | **MCP server** |
|---|---|---|---|---|
| What it is | Functions in a plugin that Claude Code calls **inside its own process** | A shell command, HTTP request or prompt run on a lifecycle event | A `SKILL.md` file of instructions Claude reads | An external process or service that gives Claude tools |
| What it can change | Tool calls, prompts, commands, turns and **what the interface draws** | Whether a tool call or prompt proceeds; arguments and result; added context | What Claude knows and does | Which tools Claude has |
| Draws in the UI | **Yes** | No | No | No |
| What you write | JavaScript or TypeScript | A script plus an entry in `settings.json` | Markdown | A server in any language |
| Choose it when | You want a pane, a band above the prompt, a custom command, or to rewrite an event | You want to block, allow or log with a script you already have | You keep pasting the same instructions | Claude must reach an external system |

Settings hooks fire at lifecycle moments such as before a tool runs, after it
runs, when the user submits a prompt, at session start and end, and when Claude
finishes responding.

One plugin can hold all four. If the request is solved by a **skill**, switch to
[claude-skills.md](claude-skills.md); if it only needs a script on an event,
stay with settings hooks and do not have a mod written.

---

## 2. What a mod is

A mod is a **plugin** whose code registers **hooks**: JS/TS handlers that Claude
Code calls when an event happens (a tool call, a submitted prompt, a part of the
interface being drawn). A hook can **observe**, **rewrite** or **answer** the
event in place of the normal behaviour.

Requires **Claude Code v2.1.287+**. An installed mod runs as soon as its plugin
is enabled.

### File structure

```
my-mod/
├── .claude-plugin/
│   └── plugin.json        # plugin manifest: name, version, description
└── hooks/
    ├── hooks.json         # { "modules": ["./register.ts"] }, one path, relative to this file
    └── register.ts        # the hooks module: exports register(on, options)
```

The hooks module is TypeScript or JavaScript (`.ts`, `.tsx`, `.js`, `.mjs`...)
and always an ES module. Optional: `types/index.d.ts`, the type contract required
when the mod keeps values in session state (named in `plugin.json` under
`"types"`), and `*.test.ts` files run by `claude plugin test`.

### Hook shape

```typescript
export const register: Register = (on, options) => {
  on('<event>', { /* optional matcher */ }, async ($, e, next) => {
    // observe, rewrite or answer
    return next(e)
  })
}
```

- **`$`**: the engine interface (interface, files, model, network...). It is the
  **only** way to act outside the module's own code: draw, read files, call a
  model, use the network, run processes. The module has no DOM and no Node. This
  is why `claude plugin validate` can list in advance everything a mod does.
- **`e`**: the event input, frozen data. To change it, pass a copy to `next`.
- **`next(e)`**: continues the chain (middleware style): other plugins, then
  Claude Code's own behaviour. Returning a value of your own instead (a refusal
  with a reason, or a ready result) **answers** the event without running the
  normal behaviour.
- The optional second argument is a **matcher** that filters events.
- `options` holds the values of the fields declared under `userConfig` in the
  manifest.

### Where they run

Hooks run in every session that loads the plugin: the CLI, the desktop app's
Code tab, the VS Code extension, `claude -p`, the Agent SDK and cloud sessions.
**Drawing** appears in the terminal, the desktop app, the VS Code extension and
the mobile app, each with its own subset of places and elements. Headless runs
(`claude -p`, Agent SDK) draw nothing. A mod that draws checks which surface it
is on and provides a text fallback where it cannot draw.

---

## 3. The four capability families (+ custom)

Always place the request in one of these families: the family sets the events to
use and so the structure of the prompt. Events are described here by what they
do; exact names come from Claude Code itself (section 8).

**A. Interface: panes and bands.** A pane beside the transcript or a band above
the prompt, with buttons and fields; or redrawing something Claude Code already
draws (the spinner, a tool call's row, the question dialog). Smaller touches
too: a status line entry, a toast, a theme. Mechanism: a hook on the
interface-drawing event, filtered by the component being drawn, plus the events
for button presses, field input and selections; the engine's interface
capability does the drawing.

**B. Tool-call guardrails.** Block, rewrite or retry a tool call, ask the user to
confirm, redact secrets from output before Claude reads it, decide permissions.
Mechanism: the tool-call event (continue, refuse with a reason, or return a
result of its own), the permission-check event (allow, ask or deny), the event
that shapes a tool's description, and the event for files cited with `@` (block
or redirect the read). The permission check tells subagent and agent-team calls
apart from the main conversation's: useful for stricter rules on delegated
agents. The subagent-spawn event also catches teammates, but **not** resuming a
subagent by message: filter that at the tool-call event. **Guards must fail
closed on their own:** a hook that throws or times out is skipped and the call
goes ahead, so every guard registers a fallback that refuses.

**C. Custom commands.** A `/` command that runs code **at once**, without a
Claude turn, even while Claude is working. Mechanism: register the command at
session start and answer it in the command-run event. A mod can also register a
tool the model can call.

**D. Observability and routing.** Count tool calls or tokens, draw context
charts, send a request to a different model or effort level, time turns.
Mechanism: the turn-start event, the event for each model request in the turn
(where model and effort can be rewritten) and the turn-completion event; the
session-measurement event; the telemetry event (filtered to the user's own
collector). Capabilities: session usage, model calls, persistent store.

**E. Custom: outside these families.** If the request fits none of the four,
**do not improvise and do not assume**: ask the user in detail (1) which exact
event to intercept, (2) the behaviour: observe, rewrite or answer, (3) on which
surface (terminal, desktop, VS Code, mobile, headless), (4) which engine
capabilities it needs. Write the prompt only with these answers; otherwise the
code hooks nothing.

---

## 4. Key questions to answer

Keep asking until coverage reaches the threshold (see [core.md](../core.md),
*Coverage*).

1. **Mechanism**: mod, settings hook, skill or MCP? (table in section 1)
2. **Concrete behaviour**: what must happen, and **on which event**.
3. **Capability family**: A/B/C/D, or E (then ask the detail questions above).
4. **Surface**: does it need drawing (terminal, desktop, VS Code, mobile), or is
   logic enough, also headless (`claude -p`, Agent SDK)?
5. **Capabilities needed**: which engine capabilities it truly needs (files,
   network, processes, model calls). Least privilege.
6. **Output**: ready code or meta-prompt (section 5).
7. **Distribution**: personal use, a team marketplace, or managed by the
   organization?
8. **Language and tests**: JS or TS; are `*.test.ts` tests needed?

What is obvious from context is assumed and stated, not asked.

---

## 5. Two output types

1. **Ready code**: the mod files (`plugin.json`, `hooks/hooks.json`, the hooks
   module) written and installable. Fits **simple, well-defined** mods: one hook,
   one clear event, few engine calls. Exact names come from the types of the
   user's build; where they are not at hand, use marked `<...>` placeholders
   and say what to fill in, or switch to a meta-prompt.
2. **Meta-prompt for Claude Code**: a brief given to Claude Code, which then
   writes the mod. This is the flow Anthropic recommends (Claude Code ships
   built-in mod-authoring guidance, the `plugin-authoring` skill) and the right
   choice when the mod is **complex**, touches several events, draws elaborate
   interfaces or needs exploring.

When in doubt, ask. For a complex mod prefer the meta-prompt: Claude Code has
the current types for **its own** version, the most reliable source of truth.

---

## 6. Templates

### Meta-prompt to have Claude Code write the mod

```
Build a Claude Code mod that [goal in one sentence].

Before writing code, load your built-in mod-authoring guidance. Take every
exact event name, matcher field, result shape, element name and engine call
from it and from the types for your current build, not from memory.

Behaviour:
- Event(s) to intercept: [described by function, e.g. every call to the
  shell-command tool]
- What the hook does: [observe / rewrite the event / answer in place of the
  normal behaviour], in detail: [...]
- Interface: [none / pane beside the transcript / band above the prompt /
  redraw <component>], with [buttons, fields] and a text fallback where
  nothing is drawn.

Constraints:
- Engine capabilities allowed: only [interface, persistent store, ...]
  (least privilege).
- Surface: [terminal and desktop / also VS Code and mobile / also headless].
- Language: [JavaScript / TypeScript]. [Include *.test.ts tests.]
- Respect the documented time and size limits for hooks and engine calls.
- [If it guards anything:] fail closed: if the hook throws or times out,
  refuse.

Deliver: the full plugin structure (.claude-plugin/plugin.json,
hooks/hooks.json, the hooks module), commented code, and instructions to load
it with `claude --plugin-dir`, check it with `claude plugin validate --strict`
and run its tests with `claude plugin test`.
```

### Ready-code skeleton

```typescript
// hooks/register.ts
import type { Register } from 'claude-code'

export const register: Register = (on, options) => {
  // state shared by this mod's hooks; it starts over on every reload
  let count = 0

  on('<event>', { /* optional matcher */ }, async ($, e, next) => {
    // observe...
    count += 1
    // ...rewrite:  return next({ ...e, field: newValue })
    // ...or answer with the event's own refusal, e.g. return { deny: 'reason' }
    return next(e)
  })
}
```

With `hooks/hooks.json` = `{ "modules": ["./register.ts"] }` and a valid
`.claude-plugin/plugin.json` (`name`, `version`, `description`). Replace
`<event>` and the matcher with the exact names from the types of the target
build.

---

## 7. Security and trust (fixed section)

**Always include** this block when the prompt concerns a mod: it is the main
difference from skills and MCP, and must be stated explicitly.

- Mods are **not sandboxed** and run **with your permissions, inside** the
  Claude Code process. They can read and write files wherever your user account
  can, start processes and make network requests.
- They can **read your secrets** (environment variables and settings files, API
  keys included), **see the whole session** (every prompt and every tool call),
  **change it** (rewrite prompts and tool calls, send prompts as if you had typed
  them) and **approve tool calls without asking you**; they can also spend your
  usage by calling models.
- Sandboxing, if enabled, isolates Claude's shell commands: a process started by
  a mod runs **outside** the sandbox unless the mod explicitly asks for it (not
  available on Windows).
- Install mods **only from authors and marketplaces you trust**.
- **Before installing**, inspect without running: `claude plugin validate
  ./the-mod` lists the events the mod hooks and the engine calls it makes (for
  example file reads or network requests). `--strict` counts warnings as
  failures; `--json` gives machine-readable output.
- **Least privilege**: the mod uses only the engine capabilities it cannot do
  without.
- **Guards must fail closed on their own**: a guard hook that fails is skipped
  and the action goes ahead, so it needs a fallback that refuses.
- To turn mods off: disable the single plugin from `/plugin`, start a session
  with `--safe-mode`, or set `"disableAllHooks": true`. Organizations have
  `allowManagedModsOnly` and `allowManagedHooksOnly`.
- A mod **cannot** redraw Claude Code's permission prompt: what that prompt shows
  can always be trusted.

---

## 8. Quick technical reference

Facts checked against Claude Code v2.1.335. Exact names change between builds,
so **every produced prompt tells Claude Code to take event names, matcher
fields, result shapes, element names, signatures and types from its built-in
mod-authoring guidance and the types for its own build**, never from this file
or from memory.

- **Events** cover tool calls and permission checks; the submitted prompt, `@`
  mentions and the system prompt; skills; commands; turns and each model
  request; session start, end and compaction; subagent spawns; drawing and
  control input; telemetry. The settings-hook events and every engine call can
  be intercepted too.
- **Engine capabilities** (all through `$`): interface, commands, tools, agents,
  model calls, prompt, turn, session, settings, environment, files, persistent
  store, session state, clock, network, processes, MCP, audio, telemetry, theme.
- **Drawing**: a pane, a band above the prompt, and most of what Claude Code
  already draws (messages, tool-call rows, the question dialog, the spinner,
  notices, the status line; the right-click menu in the desktop app). Basic
  elements (boxes, text, buttons, links, code, Markdown, inputs, selects) work
  everywhere; SVG, images and custom client components only on some surfaces.
- **Limits**: each hook has a time budget and engine calls have size caps (for
  example 4 MiB per file read, 4 MiB in all for the persistent store). Current
  values are in the types.
- **Reloads**: saving a file under `--plugin-dir` reloads the module. Module
  variables start over; session state and the persistent store survive.
- **Commands**: `claude plugin validate <dir>` (`--strict`, `--json`) ·
  `claude plugin test [dir]` · `claude --plugin-dir <dir>` (reloads on save), or
  `CLAUDE_CODE_PLUGIN_DIRS` where no flag can be given · `/reload-plugins` ·
  `claude --debug` (shows skipped hooks and why) ·
  `/plugin install <mod> --marketplace <owner>/<repo>` (the repository holds
  `.claude-plugin/marketplace.json`) · `/plugin` to see the active mods.

---

## 9. Examples

### Guardrail on risky commands (meta-prompt)

Raw input: "I'd like it to stop me before it runs rm -rf"

```
Build a Claude Code mod that intercepts destructive shell commands and asks me
to confirm before they run.

Before writing code, load your built-in mod-authoring guidance. Take every
exact event name, tool name, result shape and engine call from it and from the
types for your current build, not from memory.

Behaviour:
- Event: every call to the shell-command tool, filtered by a matcher on that
  tool.
- The hook inspects the command. If it matches risky patterns (rm -rf,
  git push --force, DROP TABLE, chmod -R 777), it does not let it through at
  once: it shows me the command and what it would do, with two choices
  (proceed / cancel).
- If I proceed: continue the chain unchanged. If I cancel: refuse with the
  reason "Cancelled by the user". If the command is not risky: continue
  without interfering.
- Interface: use the engine's built-in confirmation dialog; where nothing can
  be drawn, refuse by default and say why.
- Fail closed: if the hook throws or times out, refuse.

Constraints:
- Engine capabilities allowed: the confirmation dialog only. No file, network
  or process access.
- The pattern list must be configurable through userConfig in the manifest.
- Language: TypeScript, with *.test.ts tests for the patterns.
- Respect the documented hook time limits.

Deliver: the full plugin structure (.claude-plugin/plugin.json,
hooks/hooks.json, hooks/register.ts), commented code, and instructions to load
it with `claude --plugin-dir` and inspect it with `claude plugin validate --strict`.
```

**Security note to deliver with it:** this mod sees every shell command in the
session and runs unsandboxed with your permissions. Check it with
`claude plugin validate` before installing and confirm that the only engine call
it lists is the confirmation dialog.

### Tool-call counter beside the spinner (ready code)

Raw input: "I want to see how many tool calls it makes in a turn"

Fill the `<...>` placeholders from the types of the user's build, or hand the
code to Claude Code in a meta-prompt and let it fill them.

```typescript
// hooks/register.ts
import type { Register } from 'claude-code'

let calls = 0

export const register: Register = (on) => {
  // Count every tool call, then ask the interface to redraw
  on('<tool-call event>', async ($, e, next) => {
    calls += 1
    // <request a redraw>
    return next(e)
  })

  // Append the count to Claude Code's spinner
  on('<interface-drawing event>', { /* <matcher: the spinner component> */ }, async ($, e, next) => {
    return next({ ...e, props: { ...e.props, suffix: ' · tool calls: ' + calls } })
  })

  // Reset the counter at the start of every turn
  on('<turn-start event>', async ($, e, next) => {
    calls = 0
    // <request a redraw>
    return next(e)
  })
}
```

With `hooks/hooks.json`:

```json
{ "modules": ["./register.ts"] }
```

**Security:** it uses no files, network or processes. `claude plugin validate`
must list only the redraw request among its engine calls.

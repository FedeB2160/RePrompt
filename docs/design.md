# RePrompt — Design

Status: approved 2026-12-07. Implementation plan: [plan.md](plan.md).

## 1. Intent

RePrompt ("Refactor Prompt") is an open-source (MIT) plugin for Claude Code that optimizes the user's prompt before Claude acts on it. It asks only what it cannot infer, shows the optimized prompt, and asks for confirmation before using it.

It ships three parts:

1. **Skill `reprompt`**: rewrites the prompt, asks questions until context coverage reaches a threshold (default 90%), presents the result and asks for confirmation.
2. **Mod**: a band above the prompt with two persistent toggles, **Auto** (automatic refactor) and **Direct** (run without confirmation), plus prompt routing and settings injection.
3. **`/reprompt` commands**: change settings instantly, without a model turn.

Targets today: Claude Code CLI, the Code tab of the desktop app, the VS Code extension; the skill alone also in Claude Desktop chat and claude.ai. Later ports to other AI tools must reuse the skill core, so everything Claude-specific is isolated.

### Goals
- Better prompts with the fewest questions: gather context from available sources first.
- Never surprise the user: Auto is off at install, the user always sees the optimized prompt unless they turned Direct on.
- Least privilege and transparency: the mod calls only the `$` namespaces listed in §8.

### Non-goals
- Running the optimized prompt against several models (prompt-optimizer's "arena").
- A web UI, an MCP server, or cloud sync of history.
- Per-tool folders for other AI tools (`.codex-plugin/`, `.cursor-plugin/`): the layout leaves room, nothing is created now.

### Anti-goals (failure even if it "works")
- Rewriting what the user sees in the transcript.
- Intercepting answers to questions, slash commands, or short acknowledgements.
- Running in sessions where nobody can answer (`claude -p`, Agent SDK, cloud).
- A cloned repository silently turning on Auto, skipping confirmation, or widening MCP access.

## 2. Sources and licensing

- `prompt-builder` (author's own skill): flow, coverage threshold, intake, self-critique checklist, target-model adaptation, effort guidance, legacy-prompt cleanup, channel orchestration, 10 channel references. Rewritten in English. Every reference to the author's company brand, the HTML guide and personal preferences are removed; brand becomes a setting (default none).
- [obra/superpowers](https://github.com/obra/superpowers) (MIT, © 2025 Jesse Vincent): brainstorming intake method, session bootstrap re-injected after compaction, verification before completion, skill testing with pressure scenarios, plugin + marketplace layout. Adapted text keeps the MIT notice in `THIRD_PARTY_NOTICES.md`.
- [linshenkx/prompt-optimizer](https://github.com/linshenkx/prompt-optimizer) (AGPL-3.0): **ideas only**, reimplemented from scratch: separate user/system prompt optimization, iteration from feedback, original/optimized comparison, a short evaluation rubric, version history, `{{variables}}` in recurring prompts. No text, template or code is copied.
- [caveman](https://github.com/JuliusBrussee/caveman) (Apache-2.0, © 2026 Julius Brussee; "Caveman" is a trademark) and [ponytail](https://github.com/DietrichGebert/ponytail) (MIT, © 2026 DietrichGebert): **ideas only**, for the `lean` setting (see `docs/superpowers/specs/2026-12-08-lean-design.md`). No text or code is copied, so no Apache-2.0 §4 notice or change statement is needed; no RePrompt feature uses either name.

## 3. Repository layout

```
reprompt/
├── .claude-plugin/
│   ├── plugin.json            engines: { "claude-code": ">=2.1.335" }
│   └── marketplace.json       /plugin marketplace add FedeB2160/reprompt
├── skills/reprompt/
│   ├── SKILL.md               portable flow (< 500 lines)
│   └── references/
│       ├── core.md            rules shared by all channels
│       ├── host-claude-code.md   Claude-specific mechanics only
│       ├── chat-commands.md   settings typed in chat (no mod)
│       ├── lean.md            compact prompts and lean replies (setting `lean`)
│       ├── superpowers-handoff.md
│       └── channels/          text-chat, image, coding, claude-code, agent-design,
│                              system-prompt, claude-skills,
│                              claude-code-extensions, video-audio, claude-design
├── hooks/
│   ├── hooks.json             {"modules":["./register.tsx"]}
│   ├── register.tsx           event wiring only
│   ├── config.ts  route.ts  commands.ts  history.ts  diff.ts  band.tsx
│   ├── *.test.ts(x)
│   └── types/index.d.ts       PluginState contract
├── evals/<case>/              native `claude plugin eval` cases
├── tests/pressure/            pressure scenarios + RESULTS.md
├── docs/                      design.md, plan.md
├── scripts/                   build of the .skill package (not versioned output)
├── README.md, README.it.md
└── LICENSE, THIRD_PARTY_NOTICES.md, CHANGELOG.md
```

Portability rule: `SKILL.md`, `core.md`, `chat-commands.md` and `channels/` never name a Claude Code tool or event. Everything Claude-specific lives in `host-claude-code.md` and `hooks/`. A future port adds `host-<tool>.md` and its own adapter.

No reference file is named `skill.md` (it collides with `SKILL.md` on case-insensitive filesystems).

## 4. Skill behaviour

The skill is written in English and talks to the user in the user's language.

1. **Classify**: run now in Claude (default) or export for another AI (ChatGPT, Gemini, Midjourney, Sora, Suno…); user prompt or system prompt; pick the channel.
2. **Gather context without asking**: CLAUDE.md, open files and repository, project memory, MCP servers listed in settings `mcp`. Ask only what these sources do not answer.
3. **Coverage**: state it in one line ("Coverage ~70%: missing audience and format"). Below threshold, ask brainstorming-style: at most 3 questions per round, each with a proposed default, via the host's question tool when available, otherwise in text; then a one-line playback. Stop at the threshold, at `rounds`, or when the user says "you decide" (then assume and declare).
4. **Write** with the channel rules; one self-critique pass (checklist in `core.md`); a short rubric (clarity, context, specificity, constraints, output format; before → after in one line); `{{variables}}` for recurring prompts.
5. **Present** the optimized prompt in a code block, then a short summary of what changed and the assumptions. Ask: **Run / Edit / Use original / Cancel**. *Edit* asks what to change, revises, presents again. With `direct` on, skip only this confirmation (step 3 questions remain). If the prompt was already above threshold and nothing substantial improves, say so in one line and go to step 6.
6. **Use**: in run mode, act on the prompt as if the user had typed it. With superpowers available and `superpowers` on: development task → `superpowers:brainstorming` (or `superpowers:writing-plans` when the request is already a full spec), bug → `superpowers:systematic-debugging`. In export mode, execute nothing: deliver the copy-ready block.
7. **Record** original and optimized versions in history (host-specific).

Final filter: if the message answers a question already in progress, the skill lets it through without rewriting.

Settings precedence: settings the user writes in the message for this run > the settings the host supplies (on Claude Code, the mod's `settings` tool) > settings typed in chat earlier > defaults. Without a host that supplies settings (Claude Desktop chat, claude.ai) the skill uses the defaults and accepts settings commands typed in chat (`chat-commands.md`).

Kept from prompt-builder: target-model adaptation; never ask the model to write out its reasoning; depth via effort; explicit exceptions instead of absolute "never"; cleanup of prompts written for older models; channel orchestration, now bounded and enforced (§16): at most `hops` hops per run, never more than 6, a revisit only after the prompt changed, a stop at a pass that changes nothing.

Constraints: frontmatter `description` < 1024 characters and about triggers only; SKILL.md < ~500 lines with domain detail in `references/`; verification before claiming completion ("evidence over claims").

**Lean prompts and replies.** With `lean` on (the default) the skill also reads `references/lean.md`. The prompt is written compact (each rule once, plain words, `key: value` forms, no filler), and it gets an output section that fixes the reply's shape: the result first, an explicit length, a compact format, no preamble or recap, payload verbatim. Coding and agentic targets also get the smallest change, changed lines instead of whole files, a stop condition, a closing risk line, and the same rules in each sub-agent's brief. `max` adds a telegraphic style for replies the user reads; deliverables for other people stay in plain sentences. Context, user facts, negations and safety rules are never cut, and an already-good prompt is left alone. Savings are measured by paired eval cases, not inside a run. Design: `docs/superpowers/specs/2026-12-08-lean-design.md`.

## 5. Prompt routing (mod)

**Chosen mechanism: hidden context on `prompt.submit` for Auto, the skill's own `/reprompt` command for manual runs, settings through a read-only tool.**

- **Auto route**: with Auto on and a prompt that passes the filters (§6), the `prompt.submit` hook calls `next({ ...e, context: [...(e.context ?? []), routeBlock()] })`. The user's text on screen is unchanged; the model reads the block:
  `<reprompt-route mode="auto">Before acting on the user's message above, invoke the reprompt:reprompt skill on it. …</reprompt-route>`
- **Manual run**: the plugin skill holds `/reprompt`. A `command.run` hook on `reprompt:reprompt` answers settings subcommands itself (display-only text, no model turn) and passes `/reprompt <text>`, bare `/reprompt` and `/reprompt iterate <feedback>` on to the skill with `next({ ...e, args })`. The hook carries a `.catch` that answers with an error, so a hook that fails never hands settings words ("direct on") to the skill as a prompt. For iterate the arguments are a `<reprompt-route mode="iterate">` block with the last optimized prompt and the feedback.
- **Settings**: the mod registers a read-only tool `settings` (`mcp__reprompt__settings`), served in a `tool.call` hook. The skill calls it once before step 1 and gets `{ settings, warnings }` from the files as they are now.

Rejected (some found in a live session, after the first design):
- *Rewriting `text`*: the user would see a changed prompt, and text rewritten into `/command` is not run as a command.
- *`$.command.register('reprompt')`*: refused, the skill already holds `/reprompt`.
- *`skill.prompt` and `prompt.context` hooks* (settings block, bootstrap block): the built-in security plugin passes over them, so they never reach the model.
- *`$.prompt.submit` from `command.run` or `prompt.submit`*: refused while the turn waits on the hook, and a loop risk.

Risk: the route block is advisory; the model may skip it. Mitigated by firm wording and an eval case that checks the skill call.

## 6. Filters (`route.ts`)

Pure function `decide(input, config, env) → { route: 'auto' | null, reason, text }`.

Origin allowlist: `composer`, `bridge`; `sdk` only when a surface is attached (desktop app). Everything else, prompts sent by plugins included, is not routed.

Also not routed: Auto off; a prompt typed while a turn runs (`e.turnId` set); `e.command` set, or text whose first word is a command name (`/compact`; a path such as `/src/app.ts` is a prompt); `e.isMeta`; no attached surface or `isHosted`; trimmed text shorter than `minLength`; text equal (case-insensitive, trimmed, trailing punctuation ignored) to a `skip` word; text starting with the `bypass` prefix (default `>>`, stripped before the prompt goes on).

Every decision is stored in session state for `/reprompt diagnose`.

Anti-loop: the confirmed prompt runs in the same turn (no new submission); answers to questions go through the question dialog; if the user answers in chat, the route block tells the skill to continue the open flow instead of starting over.

## 7. Settings (`config.ts`)

Files:
- Global: `<CLAUDE_CONFIG_DIR or HOME/USERPROFILE + "/.claude">/reprompt/config.json`
- Project: `<session root>/.claude/reprompt.json`

Forward slashes everywhere (valid on Windows, macOS, Linux).

Schema v1 and defaults:

```json
{
  "version": 1,
  "auto": false,
  "direct": false,
  "threshold": 90,
  "rounds": 3,
  "mode": "auto",
  "target": null,
  "lang": "auto",
  "brand": null,
  "mcp": [],
  "minLength": 15,
  "skip": ["ok", "sì", "si", "no", "yes", "grazie", "thanks", "continua", "go", "procedi"],
  "bypass": ">>",
  "superpowers": true,
  "historySize": 50,
  "hops": 3,
  "lean": "on"
}
```

| Key | Values | Meaning |
|---|---|---|
| `auto` | bool | Route eligible prompts to the skill automatically. **Global only.** |
| `direct` | bool | Skip the final confirmation (questions remain). **Global only.** |
| `threshold` | 50–100 | Coverage threshold. |
| `rounds` | 1–10 | Max question rounds. |
| `mode` | `auto`/`run`/`export` | Run in Claude, export for another AI, or let the skill decide. |
| `target` | string/null | Default export target AI. |
| `lang` | `auto` or a language code | Language of the optimized prompt. |
| `brand` | skill name/null | Brand skill for visual outputs. |
| `mcp` | string[] | MCP servers the skill may read for context. **Global only.** |
| `minLength` | 1–1000 | Shorter prompts are not routed. |
| `skip` | string[] | Messages never routed. |
| `bypass` | 1–4 symbols, no letters, digits or spaces | Prefix that skips routing. **Global only.** |
| `superpowers` | bool | Hand off to superpowers when installed. |
| `historySize` | 0–500 | Entries kept per project. |
| `hops` | 0–6 | Hops between channels per run; the cap of 6 holds whatever a file or the skill asks. |
| `lean` | `off`/`on`/`max` | Compact prompts and lean replies (default `on`). Not global-only: it shapes length and form, never safety rules. |

Rules:
- Merge: defaults ← global ← project, key by key, except the global-only keys.
- Validation on load: an invalid value, or a file that is not valid JSON or cannot be read, is ignored with a warning in `/reprompt status`; the next layer applies. Unknown keys are ignored. Commands and buttons refuse to rewrite a global file that is not valid JSON. With no home folder there is no global file (never a path inside the project).
- Read on `session.start` and on every `prompt.submit` (hand edits apply at once).
- Commands and buttons always write the global file; when the project file overrides that key the reply says so.

Rejected: plugin `userConfig` (flat values in settings.json, no project override, no structured lists).

## 8. Least privilege

No permission manifest exists for mods; the mod limits itself to these `$` namespaces, which `claude plugin validate` lists:

| Namespace | Why |
|---|---|
| `$.ui` | band, toasts, one `notice` line on question dialogs during a run |
| `$.fs` | only the global config, the project config, the history file |
| `$.env` | `HOME`, `USERPROFILE`, `CLAUDE_CONFIG_DIR` to locate the config folder |
| `$.session` | project root, attached surfaces, hosted flag |
| `$.state` | session atoms (band state, last decision, the run's channel chain) |
| `$.tool` | the `record`, `settings` and `trail` tools only |
| `$.clock` | history timestamps, the trail's idle expiry |

Never `$.http`, `$.process`, `$.model`, `$.store`.

## 9. History (`history.ts`)

The mod registers a model-callable tool `record` with `$.tool.register` and serves it in a `tool.call` hook (answering there skips the permission check, so no prompt appears, also in plan mode; declared in the README). Input: `{ original, optimized, channel, mode, coverage, decision }` where `decision` ∈ `run`/`export`/`original`/`cancel`. The mod adds `chain` (the run's channels, main first) from the trail (§16); older entries have none, and a malformed one is dropped without dropping the entry. Stored in `<config dir>/reprompt/history.json`, keyed by project root, newest first, at most `historySize` per project. The whole file stays within 1 Mi characters (at most 3 MiB of UTF-8, below the 4 MiB `$.fs` limit): past it the oldest entries of any project go first. Without the mod (Claude Desktop chat) there is no history and the skill says so when asked.

## 10. Band (`band.tsx`)

`ui.render` on `AbovePrompt`:

```
RePrompt   [a] Auto: ON    [d] Direct: OFF   coding → ▸text-chat · hop 1/3 · writing
```

The chain segment shows while a run is active (§16): the current channel and the 3 before it, the hops used of the budget, the phase, round and coverage.

Buttons show state in their label, `variant="primary"` when on, `hotkey` `a` and `d`. Hotkeys work while the band holds focus (ctrl+x tab, or a click); digits are avoided because a bare digit in an empty prompt box would press a band button. Hidden when `e.props.hasSurvey`. Reads the `config` atom; a press re-reads the global file and flips the value found there, which another session may have changed. The types say `AbovePrompt` is raised on every attached surface including VS Code; this is verified by hand, with the commands as fallback.

## 11. Commands (`/reprompt`)

Settings subcommands answer with `{ text, isTextDisplayOnly: true }`, without a model turn. Typed while a turn runs, they wait for it to end like any slash command.

A subcommand word followed by one of its own values (`on`/`off`, a number, a mode, `list`/`allow`/`deny`, `clear`) is that subcommand: a wrong word count is an error that names the `--` escape (`/reprompt mcp allow my server`). Followed by anything else it is a prompt (`/reprompt help me write a cover letter`). Subcommands that take a free name (`target`, `brand`, `bypass`, `lang`) and the bare ones (`help`, `status`, …) become a prompt with extra words.

| Command | Effect |
|---|---|
| `/reprompt <text>` | passed on to the skill with `<text>` as its arguments |
| `/reprompt` | the skill runs with no arguments and optimizes the previous message, which stays in context with its attachments |
| `/reprompt -- <text>` | same as `<text>`, for text starting with a subcommand word |
| `/reprompt iterate <feedback>` | the skill runs with an iterate block: the last optimized prompt and the feedback |
| `/reprompt auto on\|off`, `direct on\|off` | same as the buttons |
| `/reprompt threshold <50-100>`, `rounds <1-10>`, `minlength <n>`, `hops <0-6>` | numeric settings |
| `/reprompt brand <skill>\|off` | brand skill |
| `/reprompt mcp list\|allow <server>\|deny <server>` | MCP allowlist |
| `/reprompt mode auto\|run\|export`, `target <ai>\|auto`, `lang auto\|<code>` | output |
| `/reprompt skip <w1,w2,…>`, `bypass <prefix>` | Auto filters |
| `/reprompt superpowers on\|off` | handoff |
| `/reprompt history [clear]`, `diff` | history; line diff (LCS) of the latest entry |
| `/reprompt status` | effective settings, their source, surfaces, warnings |
| `/reprompt reset` | global settings back to defaults |
| `/reprompt diagnose` | why RePrompt routed or skipped the last prompt; the last run's chain and why it stopped (`unfinished` for a run never recorded) |
| `/reprompt help` | usage |

## 12. Surfaces

| Surface | Band | Auto | Commands | Skill |
|---|---|---|---|---|
| CLI (terminal) | yes | yes | yes | yes |
| Desktop app, Code tab | yes | yes | yes | yes |
| VS Code extension | verify by hand | yes | yes | yes |
| `claude -p`, Agent SDK, cloud | — | never | yes | yes (no questions possible) |
| Claude Desktop chat, claude.ai | — | — | typed in chat | yes, defaults |

## 13. Testing

- **Mod** — `claude plugin test`: filters, config (read, merge, global-only keys, write, invalid values), route context appended without losing other plugins' context, command parser and effects, diff, `record`.
- **Skill** — `claude plugin eval` (native `evals/<case>/prompt.md` + `graders/*.md`; runs are headless with a fresh `HOME`/`CLAUDE_CONFIG_DIR`, so case settings are written in the prompt): at least 10 cases.
- **Pressure** — `tests/pressure/` following superpowers `writing-skills`: scenarios where the skill is tempted to skip questions or confirmation; RED without the skill, GREEN with it; results in `RESULTS.md`.
- **Validation** — `claude plugin validate --strict`; manual runs with `claude --plugin-dir` in the terminal and in the desktop Code tab.

## 14. Decisions (2026-12-07)

| Decision | Choice | Alternatives rejected |
|---|---|---|
| Eval format | native `claude plugin eval` | `evals/evals.json` (no runner), both (two formats to sync) |
| Auto at install | off | on |
| `record` permission | served at `tool.call`, no prompt | ask each time; no history |
| Edit choice | skill revises and presents again | fill the prompt box |
| Minimum version | `>=2.1.335` (the tested API; older builds still load the skill, reject the mod) | 2.1.287 untestable |
| Project override | `auto`, `direct`, `mcp`, `bypass` global only | every key overridable |
| Routing evals | covered by mod tests (eval runs are headless) | test-only routing switch |
| Bypass prefix / hotkeys | `>>` (`!` is bash mode) / `a`, `d` | digits |
| History storage | JSON file in the config folder | `$.store` |

## 15. Risks

1. Advisory routing: the model may ignore the route block.
2. Desktop app: the origin kind of typed prompts is undocumented → allowlist accepts `sdk` only with an attached surface; checked by hand and visible in `/reprompt diagnose`.
3. Band on VS Code uncertain.
4. Hotkeys need band focus; two mods on the same letter → neither fires.
5. Token cost on every routed prompt (route block + skill load).
6. Screenshot/GIF of the band depends on capturing a real session; fallback is an SVG of the layout.

## 16. Channel chain (`trail.ts`)

Design: [superpowers/specs/2026-12-08-multi-hop-trail-design.md](superpowers/specs/2026-12-08-multi-hop-trail-design.md).

The skill may refine part of a prompt in other channels. The rule (core.md, *Channel orchestration*): the main channel opens the chain; each move to another channel is a hop; at most `hops` per run (default 3; a value the user writes for the run wins), never more than 6; never the channel you are in; a revisit only after the prompt changed; the chain ends at a pass that changes nothing; the final merge into the main channel is not a hop.

The mod enforces it with a served tool `trail` (`mcp__reprompt__trail`, no permission prompt). Input: `channel`, `changed`, `hops`, `phase` (`context`/`questions`/`writing`/`confirm`), `coverage`, `round`. It answers `{ ok: true, hop, limit, chain }` or `{ ok: false, reason }`, refusing in this order: `changed` missing; `changed: false` (stops the chain, `no change`); the current channel; a chain already stopped; the budget used (stops it, `budget`). `hops` lowers the budget at any time but raises it only before the first hop, so a run cannot buy itself one more pass. A `settings` call starts a new trail, unless the current run has one that is not recorded and no user prompt came since: a second call in the same run keeps the chain and budget; `record` copies the chain into the history entry and ends it; only those two bound a run. The band and the dialog line show a trail only when it was reported since the user's last prompt and within 30 minutes, so an abandoned run decorates nothing; its age never restarts the budget.

The trail is a `trail` atom in session state. It is shown in the band (§10), as a `$.ui.notice` line on an `AskUserQuestion` dialog while a run is active (the band yields to the dialog), in `/reprompt history` rows and in `/reprompt diagnose`. `changed` is self-reported; the cap of 6 bounds a model that always says true.

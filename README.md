# RePrompt

**English** | [Italiano](README.it.md)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/FedeB2160/RePrompt/actions/workflows/ci.yml/badge.svg)](https://github.com/FedeB2160/RePrompt/actions/workflows/ci.yml)
![Version 0.1.0](https://img.shields.io/badge/version-0.1.0-informational)
![Claude Code >= 2.1.335](https://img.shields.io/badge/Claude%20Code-%E2%89%A5%202.1.335-d97757)

RePrompt ("Refactor Prompt") rewrites your prompt before Claude acts on it. It asks only what it cannot work out from your project, shows you the optimized prompt, and runs it when you say so.

![The RePrompt band above the prompt box: Auto ON, Direct OFF](docs/assets/band.svg)

## What it does

- **Skill `reprompt`.** It classifies the request, reads the context it can find (CLAUDE.md, open files, memory), and states its coverage in one line. Below the threshold (90% by default) it asks up to three questions per round, each with a default you can accept. Then it writes the prompt, checks it once against a short rubric, and asks you to pick **Run**, **Edit**, **Use original** or **Cancel**. A prompt that is already good is left alone.
- **Band above the prompt** (Claude Code mod). **Auto** sends every eligible prompt through RePrompt. **Direct** skips the final confirmation. Click a button, or focus the band and press `a` or `d`.
- **Channels, in a bounded chain.** When part of a prompt belongs to another channel (copy inside a design, an image inside a skill), the skill refines it there and comes back. At most `hops` hops per run (3 by default, never more than 6); a channel is revisited only after the prompt changed, and the chain stops at a pass that changes nothing. The mod enforces the budget, and the band shows the chain: `coding → ▸text-chat · hop 1/3 · writing`. While a question dialog is open, the same line sits on the dialog.
- **Lean prompts and replies.** With `lean` on (the default) the prompt is written compact, without losing context, and it asks the target AI for a lean reply: the result first, an explicit length, no preamble or recap. Coding and agent prompts also ask for the smallest change, changed lines instead of whole files, a stop condition and a one-line risk note. `max` makes replies to you telegraphic; texts for other people stay in plain sentences. `off` restores the previous behaviour.
- **`/reprompt` commands.** Settings subcommands answer at once, without a model turn.
- **Run or export.** Run the prompt here, or export it for another AI (image models, other chat models, agents) without running anything.
- **Hand-off.** With [superpowers](https://github.com/obra/superpowers) installed, development tasks go to its brainstorming or planning skills, and bugs go to systematic debugging.

## Install

### Claude Code (terminal, desktop app Code tab, VS Code)

```
/plugin marketplace add FedeB2160/reprompt
/plugin install reprompt@reprompt
```

Auto is **off** after install. Turn it on with the band or `/reprompt auto on`.

To try a local copy without installing it:

```
claude --plugin-dir /path/to/reprompt
```

### Claude Desktop chat and claude.ai (skill only)

Build the skill package, then upload `dist/reprompt.skill` as a custom skill in the app's settings:

```
sh scripts/build-skill.sh        # macOS, Linux, Git Bash
pwsh scripts/build-skill.ps1     # Windows PowerShell
```

Without the mod there is no band, no Auto routing and no history. Ask for it in words ("optimize this prompt with RePrompt"), and change settings in chat ("reprompt direct on").

## Use

- Type `/reprompt <your prompt>` to optimize one prompt.
- Type `/reprompt` alone to optimize your previous message.
- Turn on **Auto** to optimize every prompt that passes the filters. Auto never routes messages shorter than 15 characters, skip words such as "ok" or "thanks", slash commands, messages that start with `>>`, or messages typed while Claude is working.
- After a run, type `/reprompt iterate <feedback>` to revise the last optimized prompt.

## Commands

| Command | Effect |
|---|---|
| `/reprompt <text>` | Optimize `<text>`. Use `/reprompt -- <text>` if it starts with a command word. |
| `/reprompt` | Optimize your previous message. |
| `/reprompt iterate <feedback>` | Revise the last optimized prompt. |
| `/reprompt auto on\|off` | Route eligible prompts to RePrompt automatically. |
| `/reprompt direct on\|off` | Run the optimized prompt without asking to confirm. |
| `/reprompt threshold <50-100>` | Coverage to reach before writing (default 90). |
| `/reprompt rounds <1-10>` | Most rounds of questions (default 3). |
| `/reprompt hops <0-6>` | Hops between channels per run (default 3; 0 = one channel). |
| `/reprompt minlength <n>` | Auto does not route shorter prompts (default 15). |
| `/reprompt skip <w1, w2, ...>` | Messages Auto never routes. |
| `/reprompt bypass <prefix>` | Start a prompt with it to skip Auto (default `>>`). |
| `/reprompt mode auto\|run\|export` | Run here, export for another AI, or decide from the request. |
| `/reprompt target <ai>\|auto` | Default export target. |
| `/reprompt lang auto\|<code>` | Language of the optimized prompt. |
| `/reprompt brand <skill>\|off` | Brand skill for visual outputs (none by default). |
| `/reprompt mcp list\|allow <server>\|deny <server>` | MCP servers RePrompt may read for context (none by default). |
| `/reprompt lean off\|on\|max` | Token-lean prompts and replies (default on). |
| `/reprompt superpowers on\|off` | Hand development tasks to superpowers when installed. |
| `/reprompt history [clear]` | Show or clear this project's history, with each run's chain of channels. |
| `/reprompt diff` | Line diff of the last original and optimized prompt. |
| `/reprompt status` | Show the settings and where each one comes from. |
| `/reprompt reset` | Reset the global settings. |
| `/reprompt diagnose` | Explain the last routing decision and show the last run's chain and why it stopped. |
| `/reprompt help` | List the commands. |

A settings command typed while Claude is working waits for the turn to end, like any slash command.

## Configuration

| File | Scope |
|---|---|
| `~/.claude/reprompt/config.json` (or `$CLAUDE_CONFIG_DIR/reprompt/config.json`) | Global. Commands and buttons write here. |
| `<project>/.claude/reprompt.json` | Project. Overrides global keys one by one. |
| `~/.claude/reprompt/history.json` | History, per project, newest first. Past about 1 MB the oldest entries go first. |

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

`auto`, `direct`, `mcp` and `bypass` are **global only**. A project file cannot set them, so a cloned repository cannot turn on Auto, skip your confirmation, widen MCP access or strip words from your prompts. `bypass` must be one to four symbols. `hops` goes from 0 to 6; a project may set it. `lean` is `off`, `on` or `max`; a project may set it too. An invalid value, or a file that is not valid JSON, is ignored with a warning in `/reprompt status`; the next layer applies (project, then global, then default). Commands and buttons refuse to rewrite a global file that is not valid JSON. The files are read again on every prompt, so hand edits apply at once.

## Security

A Claude Code mod is not sandboxed. It runs with your user's permissions inside Claude Code, and its `prompt.submit` hook sees every prompt you send. Read the code in `hooks/` before you install it.

**What the mod calls.** Mods have no permission manifest, so RePrompt keeps to these engine namespaces:

| Namespace | Used for |
|---|---|
| `$.fs` | Read and write only the global config, the project config and the history file. |
| `$.env` | Read `CLAUDE_CONFIG_DIR`, `HOME` and `USERPROFILE` to find the config folder. It writes nothing. |
| `$.session` | Project root, attached surfaces, hosted flag. |
| `$.state` | Session values: the settings, the last routing decision and the current run's channel chain. |
| `$.tool` | Register the `settings`, `record` and `trail` tools only. |
| `$.ui` | The band, its toasts, and one line on RePrompt's question dialogs. |
| `$.clock` | History timestamps; a run's chain is no longer shown after 30 idle minutes. |

It never calls `$.http`, `$.process`, `$.model`, `$.store`, `$.prompt` or `$.command`: no network, no processes, no model calls of its own. Check this yourself:

```
claude plugin validate --strict /path/to/reprompt
```

The `calls:` line lists every `$` method the module reaches.

**Tools without a permission prompt.** The mod registers three tools and answers them itself. Claude Code shows no permission prompt for them, also in plan mode:

- `mcp__reprompt__settings` is read-only. It returns the effective settings and any warnings.
- `mcp__reprompt__record` writes one entry (original prompt, optimized prompt, channel, mode, coverage, your decision) to `history.json`, with the run's chain of channels. Nothing leaves your machine.
- `mcp__reprompt__trail` keeps the run's chain of channels and its phase in session memory, and refuses a hop past the budget. It writes no file.

**What reaches the model.** With Auto on, an eligible prompt gets a short hidden `<reprompt-route>` block that asks Claude to run the skill. Your text is not changed, except that a leading bypass prefix (`>>`) is removed. `/reprompt` settings subcommands answer without a model turn and cost no tokens.

**Built-in security plugin.** Claude Code ships a security plugin that passes over the `skill.prompt` and `prompt.context` hooks of other plugins. RePrompt does not use those hooks. It hands settings to the skill through the read-only tool.

**Turn it off.** Disable or uninstall it with `/plugin`. Start a session without any customization with `claude --safe-mode`. Turn off all hooks with `"disableAllHooks": true` in your settings.

## Roadmap

The skill's core (`SKILL.md`, `references/core.md`, the channel files) names no Claude tool. Everything specific to Claude Code lives in `references/host-claude-code.md` and `hooks/`. Planned ports: Codex, Cursor, and other agents that read skills.

## Development

```
claude plugin test .
claude plugin validate --strict .
claude plugin eval . --trust-plugin --no-publish --judge-model sonnet
```

Mod tests are in `hooks/*.test.ts(x)`, evals in `evals/`, pressure scenarios and their results in `tests/pressure/`. The design is in `docs/design.md`.

## Credits

- [superpowers](https://github.com/obra/superpowers) by Jesse Vincent (MIT): the brainstorming-style intake, verification before completion, skill testing with pressure scenarios, and the plugin layout. Some passages of the skill adapt its text. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- [prompt-optimizer](https://github.com/linshenkx/prompt-optimizer) (AGPL-3.0): ideas only, such as user and system prompt optimization, iteration from feedback, comparison, a rubric, history and `{{variables}}`. RePrompt includes no text, template or code from it.
- [caveman](https://github.com/JuliusBrussee/caveman) by Julius Brussee (Apache-2.0) and [ponytail](https://github.com/DietrichGebert/ponytail) by DietrichGebert (MIT): ideas only, for the `lean` setting, such as answer first, no filler, payload verbatim, the smallest complete change, a stop condition and a closing risk line. RePrompt includes no text or code from them and is not affiliated with either project; "Caveman" is a trademark of Julius Brussee.

## License

[MIT](LICENSE)

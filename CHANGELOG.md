# Changelog

All notable changes to RePrompt are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `lean` setting (`off`, `on`, `max`; default `on`) and `/reprompt lean` (also `reprompt lean <level>` in chat). With it the skill reads `references/lean.md`: compact prompts, and an output section that asks the target AI for the result first, an explicit length, a compact format and no preamble or recap; for coding and agentic targets also the smallest change, changed lines, a stop condition and a closing risk line. Ideas from caveman and ponytail, credited in THIRD_PARTY_NOTICES.md.
- Eval cases `lean-export-text`, `lean-agentic`, `lean-run-short`, `lean-off-run` and `lean-max-run`, plus a grader that keeps reply rules out of image prompts.
- Bounded channel chain: the skill may revisit a channel after the prompt changed, up to `hops` hops per run (default 3, never more than 6), and stops at a pass that changes nothing. The chain is declared under the prompt.
- `hops` setting and `/reprompt hops <0-6>` (also `reprompt hops <n>` in chat).
- Served tool `trail` (`mcp__reprompt__trail`): the mod keeps the run's chain, phase, coverage and round, and refuses a hop past the budget.
- The band shows the current channel and the 3 before it; a line on the question dialog shows the same while the band is hidden.
- History entries keep the chain; `/reprompt history` and `/reprompt diagnose` show it.

### Changed

- Channel orchestration allowed at most 2 hops and no returns; it now follows the bounded chain above.
- A prompt that is already good keeps its wording: at most two edits, wrapping an input in tags or pinning a word the target could read two ways; no new rules, scope limits or tips.
- "You decide" means deciding every option and declaring it; only facts the user alone knows stay as bracketed fields, and the assumptions list them.
- On Claude Code a deferred question tool is loaded before the presentation, so the prompt and the closing choice stay in one message.
- The presentation template carries the export lines ("For <target>. Nothing was run." and the Done choice), and every template line is required.

### Fixed

- Auto routes a prompt that starts with a path (`/src/app.ts crashes…`); only a command-shaped first word counts as a slash command.
- On Claude Code, chat-typed `auto`, `skip`, `bypass`, `minlength`, `history` and `diff` point to `/reprompt …`; the skill's list of messages Auto never routes matches the mod.
- `/reprompt` with a subcommand word, one of its values and the wrong word count (`mcp allow my server`) answers with an error instead of optimizing the text.
- A band press flips the value in the global file, not the one last drawn.
- The history file stays within 1 Mi characters: past it the oldest entries of any project go first.
- A failed `/reprompt` hook answers with an error instead of handing the settings words to the skill.

## [0.1.0] - 2026-12-07

### Added

- Skill `reprompt`: classifies the request, gathers context without asking, asks brainstorming-style questions until coverage reaches the threshold, writes the optimized prompt with one self-critique pass and a short rubric, and asks Run / Edit / Use original / Cancel.
- Ten channel references: text chat, image, coding, Claude Code, agent design, system prompt, Claude skills, Claude Code extensions, video and audio, design as code.
- Run and export modes, user and system prompts, `{{variables}}` for reusable prompts, iteration from feedback, hand-off to superpowers for development and debugging work.
- Mod for Claude Code: a band above the prompt with Auto and Direct toggles (hotkeys `a` and `d`), Auto routing on `prompt.submit`, `/reprompt` subcommands answered without a model turn, a read-only `settings` tool and a `record` tool for history.
- Global and project settings in JSON; `auto`, `direct` and `mcp` are global only.
- Native evals (`evals/`), pressure scenarios (`tests/pressure/`), mod tests (`hooks/*.test.ts`).
- `scripts/build-skill.sh` and `scripts/build-skill.ps1` to pack the skill for Claude Desktop and claude.ai.

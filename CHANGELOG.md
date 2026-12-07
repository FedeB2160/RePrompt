# Changelog

All notable changes to RePrompt are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-07

### Added

- Skill `reprompt`: classifies the request, gathers context without asking, asks brainstorming-style questions until coverage reaches the threshold, writes the optimized prompt with one self-critique pass and a short rubric, and asks Run / Edit / Use original / Cancel.
- Ten channel references: text chat, image, coding, Claude Code, agent design, system prompt, Claude skills, Claude Code extensions, video and audio, design as code.
- Run and export modes, user and system prompts, `{{variables}}` for reusable prompts, iteration from feedback, hand-off to superpowers for development and debugging work.
- Mod for Claude Code: a band above the prompt with Auto and Direct toggles (hotkeys `a` and `d`), Auto routing on `prompt.submit`, `/reprompt` subcommands answered without a model turn, a read-only `settings` tool and a `record` tool for history.
- Global and project settings in JSON; `auto`, `direct` and `mcp` are global only.
- Native evals (`evals/`), pressure scenarios (`tests/pressure/`), mod tests (`hooks/*.test.ts`).
- `scripts/build-skill.sh` and `scripts/build-skill.ps1` to pack the skill for Claude Desktop and claude.ai.

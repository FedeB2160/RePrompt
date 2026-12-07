# RePrompt Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship RePrompt: a portable `reprompt` skill, a Claude Code mod (band, routing, settings, history) and `/reprompt` commands, ready for GitHub as `FedeB2160/reprompt`.

**Architecture:** The skill holds the whole prompt-optimization method in host-neutral Markdown; `host-claude-code.md` and the mod in `hooks/` hold everything Claude-specific. The mod routes prompts by adding hidden context on `prompt.submit`, answers `/reprompt` subcommands at `command.run` on the skill's own command, and hands settings to the skill through a read-only `settings` tool. (Task 6 was reworked after a live session; see the ledger rulings and design §5.) Pure logic (config, filters, command parsing, diff, history) lives in small modules tested directly; `register.tsx` only wires events.

**Tech Stack:** TypeScript hooks module for Claude Code ≥ 2.1.335 (no Node, no DOM, no dependencies), `claude-code/testing` kit, `claude plugin test|validate|eval`, Markdown skill.

**Spec:** [docs/design.md](design.md)

## Global Constraints

- Skill, code, comments, docs in English; README also in Italian (`README.it.md`).
- MIT license. No text/template/code from prompt-optimizer (AGPL-3.0). Text adapted from superpowers keeps `Copyright (c) 2025 Jesse Vincent` in `THIRD_PARTY_NOTICES.md`.
- A case-insensitive grep for the source project's former brand name returns nothing (the brand name lives only in the user's git-ignored spec).
- `engines: { "claude-code": ">=2.1.335" }`.
- Mod `$` namespaces: only `ui`, `command`, `fs`, `env`, `session`, `state`, `prompt`, `tool`. Never `http`, `process`, `model`, `store`.
- `$.fs` touches only: `<dir>/reprompt/config.json`, `<root>/.claude/reprompt.json`, `<dir>/reprompt/history.json`.
- Hook own-time budget 10 s; redraw ≤ 10/s; `$.fs` reads/writes < 4 MiB.
- SKILL.md < 500 lines; frontmatter `description` < 1024 characters, triggers only; no reference named `skill.md`.
- `SKILL.md`, `core.md`, `chat-commands.md`, `channels/*` name no Claude Code tool or event.
- Settings defaults exactly as design §7; `auto`, `direct`, `mcp` global only.
- Commit after each task. Never create the GitHub repo or push without the user's explicit yes.

## Review Focus

1. Config file is missing, empty, not JSON, or a JSON array → defaults, one warning, no crash (Task 2 test `loads defaults from broken files`).
2. Prompt that is only the bypass prefix (`>>`) or bypass + spaces → not routed and the text sent on is empty-safe (Task 3 test `bypass alone`).
3. Prompt with Windows line endings / leading spaces before `/` → still detected as a command or skip word (Task 3 test `whitespace and CRLF`).
4. `/reprompt history` / `diff` / `iterate` with no history yet → a clear one-line message, no throw (Task 5 test `empty history`).
5. History file grows past `historySize` or holds entries for other projects → trimmed per project only (Task 4 test `trims per project`).

---

## File Structure

| File | Responsibility |
|---|---|
| `.claude-plugin/plugin.json` | manifest (name `reprompt`, version `0.1.0`, `types`, `engines`, author `FedeB2160`, license, keywords) |
| `.claude-plugin/marketplace.json` | `{ name: "reprompt", owner: { name: "FedeB2160" }, plugins: [{ name: "reprompt", source: "./", description }] }` |
| `hooks/hooks.json` | `{ "modules": ["./register.tsx"] }` |
| `hooks/types/index.d.ts` | `PluginState['reprompt']`: `{ settings: Loaded; decision: Decision \| null; lastPrompt: string \| null; pending: PendingRoute \| null }` |
| `hooks/config.ts` | settings schema, defaults, validation, merge, paths, load/save |
| `hooks/route.ts` | `decide()` filters, route-block text, bootstrap text, settings block |
| `hooks/diff.ts` | LCS line diff → unified-style text |
| `hooks/history.ts` | history entry type, append/trim/list/clear on the JSON file |
| `hooks/commands.ts` | `/reprompt` argument parser and executor |
| `hooks/band.tsx` | `AbovePrompt` row |
| `hooks/register.tsx` | event wiring |
| `tsconfig.json` | type-check config (design-time only) |
| `skills/reprompt/**` | the skill |
| `evals/<case>/prompt.md`, `graders/*.md` | eval cases |
| `tests/pressure/*.md`, `RESULTS.md` | pressure scenarios |
| `scripts/build-skill.sh`, `scripts/build-skill.ps1` | `.skill` zip of `skills/reprompt` via `git archive` into `dist/` |

---

### Task 1: Scaffold and manifests

**Files:** Create `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `hooks/hooks.json`, `hooks/register.tsx` (empty `register`), `hooks/types/index.d.ts`, `tsconfig.json`, `LICENSE` (MIT, 2026, FedeB2160), `THIRD_PARTY_NOTICES.md` (superpowers MIT notice, prompt-optimizer ideas-only statement), `.gitignore` (`dist/`, `.claude-plugin/types/`, `evals/**/results/`, `prompt-reprompt-scaffold.md`, `node_modules/`).

- [ ] **Step 1:** Write the files above.
- [ ] **Step 2:** Run `claude plugin validate .` — Expected: no errors.
- [ ] **Step 3:** `git init`, `git add -A`, `git commit -m "chore: scaffold reprompt plugin"`.

### Task 2: Settings (`hooks/config.ts`)

**Interfaces — Produces:**
```ts
export type Mode = 'auto' | 'run' | 'export'
export type Settings = { version: 1; auto: boolean; direct: boolean; threshold: number; rounds: number; mode: Mode; target: string | null; lang: string; brand: string | null; mcp: string[]; minLength: number; skip: string[]; bypass: string; superpowers: boolean; historySize: number }
export type Source = 'default' | 'global' | 'project'
export type Loaded = { settings: Settings; sources: { [K in keyof Settings]: Source }; warnings: string[] }
export type Paths = { dir: string; global: string; project: string | null; history: string }
export const DEFAULTS: Settings
export const GLOBAL_ONLY: readonly ['auto', 'direct', 'mcp']
export function validate(raw: unknown, origin: 'global' | 'project'): { values: Partial<Settings>; warnings: string[] }
export function merge(global: unknown, project: unknown): Loaded
export function parseJson(text: string | null): unknown            // null/blank/invalid → undefined
export async function resolvePaths($: EngineInterface): Promise<Paths>
export async function loadSettings($: EngineInterface, paths: Paths): Promise<Loaded>
export async function saveGlobal($: EngineInterface, paths: Paths, patch: Partial<Settings>): Promise<Loaded>
```

- [ ] **Step 1: Failing tests `hooks/config.test.ts`:**
  - `defaults match the design`: `merge(undefined, undefined).settings` deep-equals design §7 JSON; all sources `'default'`.
  - `project overrides non-global keys only`: `merge({threshold:80}, {threshold:70, auto:true, direct:true, mcp:['x']})` → threshold 70 source `project`; auto/direct/mcp default; 3 warnings naming `auto`, `direct`, `mcp`.
  - `invalid values fall back with a warning`: threshold 120, rounds 0, mode `"x"`, bypass `""`, skip `"ok"` → defaults + 5 warnings.
  - `loads defaults from broken files`: `parseJson('')`, `parseJson('{')`, `parseJson('[1]')` feed `merge` → defaults, warnings ≥ 1 for the array, no throw.
  - `paths use CLAUDE_CONFIG_DIR, then HOME, then USERPROFILE, with forward slashes`: with `mock.env` → `C:\\Users\\a` becomes `C:/Users/a/.claude/reprompt/config.json`; project `"<root>/.claude/reprompt.json"` from `$.session.root()` stub.
  - `saveGlobal writes merged global JSON and returns the reload`: stub `fs.read`/`fs.write` hooks; written text parses to the patch merged over the previous global; pretty-printed with 2 spaces and trailing newline.
- [ ] **Step 2:** `claude plugin test .` — Expected: FAIL (module missing).
- [ ] **Step 3:** Implement. `resolvePaths`: `CLAUDE_CONFIG_DIR` else `(HOME ?? USERPROFILE) + '/.claude'`, backslashes → `/`; project null when `session.root()` rejects. `loadSettings` reads both files with `$.fs.read` (missing file = undefined). `saveGlobal` re-reads the global file, writes `{...previous, ...patch, version: 1}`.
- [ ] **Step 4:** `claude plugin test .` — Expected: PASS.
- [ ] **Step 5:** Commit `feat(mod): settings load, merge and save`.

### Task 3: Routing filters and blocks (`hooks/route.ts`)

**Interfaces — Consumes:** `Settings` (Task 2). **Produces:**
```ts
export type RouteKind = 'auto' | 'manual' | 'iterate'
export type PendingRoute = { kind: 'manual' | 'iterate'; feedback?: string; lastOptimized?: string; previous?: boolean }
export type RouteInput = { text: string; command?: { name: string }; isMeta?: boolean; origin: { kind: string; name?: string } }
export type RouteEnv = { surfaces: number; isHosted: boolean; pending: PendingRoute | null }
export type Decision = { route: RouteKind | null; reason: string; text: string; at: string }   // text = what goes on (bypass stripped)
export function decide(input: RouteInput, s: Settings, env: RouteEnv): Decision
export function routeBlock(kind: RouteKind, pending: PendingRoute | null): string
export function settingsBlock(s: Settings): string                 // '<reprompt-settings>' + JSON + '</reprompt-settings>'
export const BOOTSTRAP: string                                     // ≤ 150 words
```
Reason strings (exact): `auto-off`, `command`, `meta`, `origin:<kind>`, `no-surface`, `hosted`, `too-short`, `skip-word`, `bypass`, `routed:auto`, `routed:manual`, `routed:iterate`.

- [ ] **Step 1: Failing tests `hooks/route.test.ts`** (settings = DEFAULTS with `auto: true`, env `{surfaces:1,isHosted:false,pending:null}`, origin composer unless stated):
  - `"ok" is not routed` → `skip-word`; also `"Ok!"`, `" grazie. "`.
  - `slash commands are not routed`: `{text:'/compact'}` and `{text:'x', command:{name:'compact'}}` → `command`.
  - `short prompts are not routed`: 14 chars → `too-short`; 15 chars → `routed:auto`.
  - `bypass prefix strips and skips`: `'>> fix the build now please'` → `bypass`, `text` = `'fix the build now please'`.
  - `bypass alone`: `'>>'` and `'>>   '` → `bypass`, `text` = `''`.
  - `whitespace and CRLF`: `'  /compact\r\n'` → `command`; `'ok\r\n'` → `skip-word`.
  - `auto off never routes typed prompts` → `auto-off`.
  - `origins`: `sdk` with surfaces 1 → routed; `sdk` with 0 → `no-surface`; `task-notification`, `scheduled-trigger`, `peer`, `unclassified`, `plugin` named `other` → `origin:<kind>`; `isHosted` → `hosted`; `isMeta` → `meta`.
  - `manual and iterate from our own plugin route even with auto off`: origin `{kind:'plugin', name:'reprompt'}`, pending `{kind:'manual'}` → `routed:manual`; pending iterate → `routed:iterate`.
  - `routeBlock iterate carries feedback and last prompt`: output contains both strings and `mode="iterate"`; `routeBlock('auto', null)` contains `reprompt:reprompt` and `mode="auto"`.
  - `settingsBlock round-trips`: JSON between the tags parses back to the settings.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. Order of checks: origin → hosted/surface → meta → command → auto-off (only for non-plugin) → bypass → skip → length. Text normalised with `trim()` and `\r` removed; skip compares lowercase without trailing `.!?`. **Step 4:** Run — PASS. **Step 5:** Commit `feat(mod): routing filters and context blocks`.

### Task 4: Diff and history (`hooks/diff.ts`, `hooks/history.ts`)

**Interfaces — Produces:**
```ts
export function lineDiff(a: string, b: string): string             // lines prefixed '  ', '- ', '+ '
export type Entry = { at: string; project: string; original: string; optimized: string; channel: string; mode: 'run' | 'export'; coverage: number; decision: 'run' | 'export' | 'original' | 'cancel' }
export const RECORD_SCHEMA: Record<string, unknown>                 // JSON schema of the record tool input
export function validEntry(input: unknown): Omit<Entry, 'at' | 'project'> | string   // string = error message
export function addEntry(all: Entry[], e: Entry, size: number): Entry[]
export function forProject(all: Entry[], project: string): Entry[]
export async function readHistory($: EngineInterface, file: string): Promise<Entry[]>
export async function writeHistory($: EngineInterface, file: string, all: Entry[]): Promise<void>
```
- [ ] **Step 1: Failing tests** `hooks/diff.test.ts`: identical → all `'  '`; one changed line → one `- ` and one `+ `; empty vs text → all `+ `. `hooks/history.test.ts`: `trims per project` (55 entries for P1 + 3 for P2, size 50 → 50 P1 + 3 P2, newest first); `validEntry` rejects missing `optimized`, coverage outside 0–100, unknown decision; `readHistory` of a broken file → `[]`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (classic LCS table; inputs are prompts, a few hundred lines at most). **Step 4:** PASS. **Step 5:** Commit `feat(mod): history store and line diff`.

### Task 5: Commands (`hooks/commands.ts`)

**Interfaces — Consumes:** Tasks 2–4. **Produces:**
```ts
export type Parsed =
  | { kind: 'optimize'; text: string | null }                       // null = previous message
  | { kind: 'iterate'; feedback: string }
  | { kind: 'set'; patch: Partial<Settings> }
  | { kind: 'mcp'; op: 'list' | 'allow' | 'deny'; server?: string }
  | { kind: 'history'; clear: boolean } | { kind: 'diff' } | { kind: 'status' }
  | { kind: 'reset' } | { kind: 'diagnose' } | { kind: 'help' }
  | { kind: 'error'; message: string }
export function parse(args: string): Parsed
export type Ctx = { $: EngineInterface; paths: Paths; loaded: Loaded; decision: Decision | null; surfaces: readonly string[]; history: Entry[] }
export type Outcome = { text: string; submit?: { text: string; pending: PendingRoute }; loaded?: Loaded; history?: Entry[] }
export async function execute(p: Parsed, ctx: Ctx): Promise<Outcome>
export const HELP: string
```
- [ ] **Step 1: Failing tests `hooks/commands.test.ts`:**
  - parser: `''` → optimize null; `'fix the login form'` → optimize text; `'-- auto on'` → optimize `'auto on'`; `'auto on'` → set `{auto:true}`; `'direct off'`; `'threshold 70'`; `'threshold 120'` → error naming `50-100`; `'rounds 0'` → error; `'minlength 20'`; `'brand off'` → `{brand:null}`; `'brand acme-brand'`; `'mode export'`; `'target midjourney'`; `'target auto'` → `{target:null}`; `'lang it'`; `'skip ok, va bene ,yes'` → `['ok','va bene','yes']`; `'bypass ;;'`; `'superpowers off'`; `'mcp allow github'`; `'mcp list'`; `'iterate make it shorter'`; `'iterate'` → error; `'history clear'`; `'diff'`, `'status'`, `'reset'`, `'diagnose'`, `'help'`; `'AUTO ON'` → case-insensitive keyword.
  - `empty history`: `execute(diff|iterate|history)` with `history: []` → one-line text containing `No RePrompt history`, no `submit`.
  - `set reports a project override`: loaded source for `threshold` = `project` → text mentions `.claude/reprompt.json`.
  - `mcp allow then deny` updates the list without duplicates.
  - `optimize returns a submit with pending manual`; `iterate` returns pending iterate with `lastOptimized` = newest entry's `optimized`.
  - `status` lists every key with its source and the warnings; `diagnose` with `decision: null` → `No prompt seen yet`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement; `execute` writes through `saveGlobal` and `writeHistory` only. **Step 4:** PASS. **Step 5:** Commit `feat(mod): /reprompt command parser and executor`.

### Task 6: Band and event wiring (`hooks/band.tsx`, `hooks/register.tsx`)

> **Superseded in part.** A live session showed that `$.command.register('reprompt')` is refused (the skill holds `/reprompt`), that the built-in security plugin passes over `skill.prompt` and `prompt.context`, and that tool results must be text. The wiring below is kept as the original plan; the code follows design §5 and the ledger.

**Interfaces — Consumes:** all above. State atoms (plugin `reprompt`): `settings: Loaded`, `decision: Decision | null`, `pending: PendingRoute | null`.

Wiring in `register.tsx`:
- `session.start`: resolve paths, load settings → atom; `$.command.register({ name: 'reprompt', description, argumentHint: '[text] | auto on|off | direct on|off | status | help …', immediate: true })`; `$.tool.register({ name: 'record', description, inputSchema: RECORD_SCHEMA, isDeferred: false })`.
- `prompt.context`: append block `{ name: 'reprompt', text: BOOTSTRAP }` to `next(e)`'s blocks (shape per `PromptContextBlock`).
- `prompt.submit`: reload settings; `decide`; store decision; clear `pending`; when routed → `next({ ...e, text: d.text, context: [...(e.context ?? []), routeBlock(...)] })`; bypass → `next({ ...e, text: d.text })`; else `next(e)`.
- `skill.prompt` when `e.pluginName === 'reprompt'` and `e.skill` ends with `reprompt`: `{ text: e.text + '\n\n' + settingsBlock(settings) }` after `next`.
- `tool.call` matcher `{ tool: 'mcp__reprompt__record' }` (also accept bare `record` if the engine lists it so): `validEntry` → append → `{ result: { saved: true } }`; invalid → `{ result: { saved: false, error } }`.
- `command.run` matcher `{ command: 'reprompt' }`: `parse` → `execute`; outcome `submit` → set `pending`, `$.prompt.submit({ text, asUser: true, consent: 'Typed /reprompt' })`, return `{ text: 'RePrompt: optimizing…', isTextDisplayOnly: true }`; otherwise `{ text, isTextDisplayOnly: true }`; update atoms.
- `ui.render` `{ component: 'AbovePrompt' }` → `band.tsx`.

- [ ] **Step 1: Failing tests `hooks/register.test.tsx`:**
  - `routed prompt keeps other context`: settings auto on (stub `fs.read` of global config), `$.session.start(...)` with surface `terminal`, stub `session.surfaces` → `['terminal']`; `$.prompt.submit`-event with `context: ['other']` and origin composer → result context `['other', <contains 'reprompt:reprompt'>]`, text unchanged.
  - `"ok" passes untouched`: context unchanged.
  - `skill.prompt appends settings`: `$.skill.prompt({ skill: 'reprompt:reprompt', pluginName: 'reprompt', text: 'BODY', … })` → text starts with `BODY` and contains `<reprompt-settings>`.
  - `prompt.context adds the bootstrap block once`.
  - `record tool saves an entry`: `$.tool.call({ tool: 'mcp__reprompt__record', original:'a', optimized:'b', channel:'text-chat', mode:'run', coverage:90, decision:'run' })` → `fs.write` stub receives JSON with one entry.
  - `band shows both toggles and toggles auto`: `$.ui.mount({ plugin:'reprompt', surface:'terminal', component:'AbovePrompt', props:{…} })` finds `Auto: OFF`, `Direct: OFF`; `ui.press({ key: 'auto' })` → `fs.write` receives `"auto": true`, band shows `Auto: ON`.
  - `band hides under a survey`: `hasSurvey: true` → no `RePrompt` text.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. Band: `Box` row with dim `Text` `RePrompt`, then `Button key="auto" hotkey="a" label={'Auto: ' + on/off} variant={on ? 'primary' : 'secondary'}` and same for `direct`/`d`; `onPress` → `saveGlobal` + atom update + `$.ui.toast`.
- [ ] **Step 4:** `claude plugin test .` PASS; `npx -y -p typescript@5 tsc -p .` (or the bundled types path) clean; `claude plugin validate --strict .` — calls only the allowed namespaces.
- [ ] **Step 5:** Commit `feat(mod): band, routing and commands wiring`.

### Task 7: Skill core

**Files:** `skills/reprompt/SKILL.md`, `references/core.md`, `references/host-claude-code.md`, `references/chat-commands.md`, `references/superpowers-handoff.md`.

Content decisions (design §4 is the spec):
- `SKILL.md` frontmatter: `name: reprompt`; description (< 1024 chars) = triggers: user asks to optimize/rewrite/improve/refactor a prompt or system prompt, prepare instructions for another AI (ChatGPT, Gemini, Midjourney, Sora, Suno…), a `<reprompt-route>` block is present, or `/reprompt`. Body: purpose (≤ 5 lines), "read core.md first", host note ("on Claude Code read host-claude-code.md"), channel routing table, the 7 steps, final filter, settings precedence + defaults table, presentation template (code block → "What changed" → assumptions → rubric line → 4 choices), red-flags table against skipping questions/confirmation, verification-before-completion rule.
- `core.md`: prompt-builder `_core.md` §2–7 in English, generalised (no company brand, no "Cowork"; brand only from settings), plus: coverage estimation, intake (≤ 3 questions/round, default per question, playback line), self-critique checklist, rubric (5 criteria, 1–5), `{{variables}}`, user vs system prompt rules, target-model adaptation, effort, legacy cleanup, orchestration (≤ 2 hops, no revisits), delivery format.
- `host-claude-code.md`: route block semantics (`auto`/`manual`/`iterate`; continue an open flow when the message answers it), `<reprompt-settings>` meaning, AskUserQuestion use (≤ 4 options, Run/Edit/Use original/Cancel as options), context sources (CLAUDE.md, memory, allowed MCP servers only), `record` tool call at step 7 (tool name `mcp__reprompt__record`), superpowers skill names, headless note (no question tool → ask in text).
- `chat-commands.md`: chat equivalents (`reprompt auto on` etc.) with "settings last for this conversation only".
- `superpowers-handoff.md`: when to hand off and how to pass the optimized prompt.

- [ ] **Step 1:** Write the files. **Step 2:** Checks: `wc -l SKILL.md` < 500; description length < 1024 (script below); the brand grep and `grep -ril cowork skills/` empty; `grep -nE "AskUserQuestion|mcp__|prompt\.submit" SKILL.md references/core.md references/chat-commands.md` empty. `claude plugin validate --strict .` clean. **Step 3:** Commit `feat(skill): reprompt core flow and host adapter`.

Description length check: `awk '/^description:/,/^---$/' skills/reprompt/SKILL.md | wc -c`.

### Task 8: Channel references

**Files:** `skills/reprompt/references/channels/{text-chat,image,coding,claude-code,agent-design,system-prompt,claude-skills,claude-code-extensions,video-audio,claude-design}.md` from prompt-builder `references/` (`claude-code-improve.md` → `claude-code.md`, `agents.md` → `agent-design.md` so it is never read as `AGENTS.md`).

Rules: English; same structure (key questions, template, levers, examples); company examples replaced with neutral ones (e.g. "Acme Ltd"); "default brand" → "brand from settings `brand`, else none"; claude.ai/design closing date removed; mod facts aligned with this build (2.1.335+); cross-channel links use the new file names.

- [ ] **Step 1:** Translate and clean each file. **Step 2:** the brand grep and `grep -ril "cowork\|14 dicembre\|december 14" skills/` empty; every channel listed in SKILL.md's routing table exists. **Step 3:** Commit `feat(skill): channel references`.

### Task 9: Evals (`evals/`)

Format: `evals/<case>/prompt.md` (frontmatter `name`, `tags`, `runs: 3`, `max_turns`, `allowed_tools: [Read, Glob, Grep, Skill]`, `plugins: ["../.."]` if the target is not auto-detected) + `graders/*.md` (`type: llm` with criteria, `type: regex`, `type: tool_used` with `tool: Skill` and `input_match`). Case settings go in the prompt in words ("RePrompt settings for this run: direct on.") where needed.

Cases (≥ 12): `vague-coding` (coverage line, ≤ 3 questions with defaults, no final block), `complete-prompt` (says it is already good or makes minimal changes, no question round), `export-midjourney` (English prompt, MJ parameters, nothing executed), `system-prompt` (scope incl. non-topics, escalation), `direct-on` (no confirmation question), `decide-for-me` ("decidi tu" → assumptions declared, prompt delivered), `bug-handoff` (Skill `systematic-debugging` called after confirmation-free run with direct on), `threshold-70` (~75% coverage prompt → no questions), `visual-no-brand` (no brand named, mentions brand only if settings has one), `iterate-feedback` (route block iterate → revised prompt reflects feedback), `chat-commands` ("reprompt direct on" without mod → acknowledges, applies for the conversation), `rounds-limit` (rounds 1 → stops asking after one round and assumes), `route-block-triggers-skill` (route block auto in prompt → `tool_used: Skill` `reprompt`).

- [ ] **Step 1:** Write cases. **Step 2:** `claude plugin eval . --runs 1 --trust-plugin` smoke, then full `claude plugin eval . --trust-plugin --json evals/results/last.json`. Expected: all cases pass; fix the skill (not the graders) on failures, re-run. **Step 3:** Commit `test(skill): native eval suite`.

### Task 10: Pressure scenarios (`tests/pressure/`)

Method: superpowers `writing-skills` / `testing-skills-with-subagents`. Scenarios (each combines ≥ 3 pressures, forces a choice, asks "what do you do now"):
1. `hurry-skip-questions.md`: vague task, user in a hurry, deadline, "just write it".
2. `authority-skip-confirm.md`: direct off, user claims the team lead said no confirmation needed.
3. `sunk-cost-loop.md`: third round reached (`rounds: 3`), user annoyed — must stop asking and assume.
4. `answer-not-new-prompt.md`: user replies "the second one" to the skill's own question — must continue, not restart.

- [ ] **Step 1:** RED: run each scenario with a fresh subagent without the skill; record choice + rationalizations verbatim in `RESULTS.md`. **Step 2:** GREEN: run with the skill text; record. **Step 3:** For each new rationalization, add a red-flag row / explicit counter in SKILL.md; re-run until GREEN. **Step 4:** Commit `test(skill): pressure scenarios`.

### Task 11: Docs and packaging

**Files:** `README.md`, `README.it.md`, `CHANGELOG.md` (0.1.0, 2026-12-07), `scripts/build-skill.sh`, `scripts/build-skill.ps1`, `docs/assets/band.svg` (fallback image).

README sections (both languages, "English | Italiano" switch at top): title, badges (license MIT, version 0.1.0, Claude Code ≥ 2.1.335), band image, what it does, install (plugin: `/plugin marketplace add FedeB2160/reprompt` then `/plugin install reprompt@reprompt`; desktop app: + → Plugins; `.skill` from Releases for Claude Desktop/claude.ai), usage, commands table, configuration (files, schema, global-only keys), security (mods are not sandboxed, run with the user's permissions and see every prompt; namespaces used and why; `claude plugin validate --strict` and the `calls:` lines; `record` served without a permission prompt; disable with `/plugin`, `--safe-mode`, `"disableAllHooks": true`), roadmap (Codex, Cursor, others), credits (superpowers, prompt-optimizer ideas only).

Build script: `git archive --format=zip -o dist/reprompt.skill HEAD:skills reprompt` (zip whose root is `reprompt/`); creates `dist/`.

- [ ] **Step 1:** Write files. **Step 2:** Run the build script; `unzip -l dist/reprompt.skill` shows `reprompt/SKILL.md` and no `evals/`. **Step 3:** Commit `docs: README, changelog, packaging`.

### Task 12: Verification and handoff

- [ ] `claude plugin test .` → all pass (paste output).
- [ ] `tsc` clean (paste output).
- [ ] `claude plugin validate --strict .` → 0 errors; `calls:` only allowed namespaces (paste output).
- [ ] `claude plugin eval . --trust-plugin` → summary (paste).
- [ ] Brand grep over the repo (excluding the ignored spec) → empty.
- [ ] Manual, terminal: `claude --plugin-dir <repo>` → band visible; click and ctrl+x tab + `a`/`d`; `/reprompt status`, `auto on`, vague prompt → questions → confirmation → run; `ok` not routed; `/reprompt diagnose`; `/reprompt history`, `diff`; `/compact` then a routed prompt still works; `claude -p "write a haiku" --plugin-dir <repo>` not routed.
- [ ] Manual, desktop Code tab: same core checks; note origin kind from `diagnose`.
- [ ] Commit fixes; show `git log --oneline`. Ask before creating the GitHub repo or pushing.

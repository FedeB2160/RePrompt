import { DEFAULTS, HOPS_CAP, loadSettings, saveGlobal } from './config'
import type { Files, Loaded, Paths, Settings, Trail } from './config'
import { lineDiff } from './diff'
import { forProject, writeHistory } from './history'
import type { Entry } from './history'
import { iterateArgs } from './route'
import type { Decision } from './route'
import { trailSummary } from './trail'

export type Parsed =
  | { kind: 'optimize'; text: string | null } // null = the previous message
  | { kind: 'iterate'; feedback: string }
  | { kind: 'set'; patch: Partial<Settings> }
  | { kind: 'mcp'; op: 'list' | 'allow' | 'deny'; server?: string }
  | { kind: 'history'; clear: boolean }
  | { kind: 'diff' }
  | { kind: 'status' }
  | { kind: 'reset' }
  | { kind: 'diagnose' }
  | { kind: 'help' }
  | { kind: 'error'; message: string }

export type Ctx = {
  files: Files
  paths: Paths
  loaded: Loaded
  decision: Decision | null
  /** The current or last run's channel chain. */
  trail: Trail | null
  now: number
  surfaces: readonly string[]
  history: Entry[] // every project's, newest first
  project: string
}

export type Outcome = {
  text: string
  /** Run the skill's own command with these arguments instead of answering here. */
  skill?: { args: string }
  loaded?: Loaded
  history?: Entry[]
}

export const HELP = `RePrompt commands
  /reprompt <text>              optimize <text> (/reprompt -- <text> if it starts with a command word)
  /reprompt                     optimize your previous message
  /reprompt iterate <feedback>  revise the last optimized prompt
  /reprompt auto on|off         route eligible prompts to RePrompt automatically
  /reprompt direct on|off       run the optimized prompt without asking to confirm
  /reprompt threshold <50-100>  context coverage to reach before writing (default 90)
  /reprompt rounds <1-10>       most rounds of questions (default 3)
  /reprompt hops <0-6>          hops between channels per run (default 3)
  /reprompt minlength <n>       shorter prompts are not routed by Auto (default 15)
  /reprompt skip <w1, w2, ...>  messages Auto never routes
  /reprompt bypass <prefix>     start a prompt with it to skip Auto (default >>)
  /reprompt mode auto|run|export, target <ai>|auto, lang auto|<code>
  /reprompt lean off|on|max     token-lean prompts and replies (default on)
  /reprompt brand <skill>|off   brand skill for visual outputs
  /reprompt mcp list|allow <server>|deny <server>   MCP servers RePrompt may read for context
  /reprompt superpowers on|off  hand development tasks to superpowers when installed
  /reprompt history [clear], diff, status, reset, diagnose, help`

const SIMPLE = ['diff', 'status', 'reset', 'diagnose', 'help'] as const
const TOGGLES: { [word: string]: 'auto' | 'direct' | 'superpowers' } = { auto: 'auto', direct: 'direct', superpowers: 'superpowers' }
const NUMBERS: { [word: string]: { key: 'threshold' | 'rounds' | 'minLength' | 'hops'; min: number; max: number } } = {
  threshold: { key: 'threshold', min: 50, max: 100 },
  rounds: { key: 'rounds', min: 1, max: 10 },
  minlength: { key: 'minLength', min: 1, max: 1000 },
  hops: { key: 'hops', min: 0, max: HOPS_CAP },
}

/**
 * A command word followed by something that does not fit its grammar is a prompt to optimize:
 * "/reprompt help me write a cover letter" optimizes that text. A command word followed by one of
 * its own values (on/off, a number, a mode, list/allow/deny, clear) is that command, so a wrong
 * word count is an error: "/reprompt mcp allow my server".
 */
export function parse(args: string): Parsed {
  const trimmed = args.trim()
  if (trimmed === '' || trimmed === '--') return { kind: 'optimize', text: null }
  if (trimmed.startsWith('-- ')) return { kind: 'optimize', text: trimmed.slice(3).trim() || null }

  const [first = '', ...rest] = trimmed.split(/\s+/)
  const word = first.toLowerCase()
  const tail = trimmed.slice(first.length).trim()
  const one = rest.length === 1 ? rest[0]! : null
  const v = rest[0]?.toLowerCase() ?? ''
  const prompt: Parsed = { kind: 'optimize', text: trimmed }
  const usage = (form: string): Parsed => ({ kind: 'error', message: `use /reprompt ${form}; to optimize this text instead, type /reprompt -- <text>.` })

  if ((SIMPLE as readonly string[]).includes(word)) return rest.length === 0 ? ({ kind: word } as Parsed) : prompt
  if (word in TOGGLES) {
    if (v !== 'on' && v !== 'off') return prompt
    return one ? { kind: 'set', patch: { [TOGGLES[word]!]: v === 'on' } } : usage(`${word} on|off`)
  }
  if (word in NUMBERS) {
    if (!/^\d+$/.test(v)) return prompt
    const { key, min, max } = NUMBERS[word]!
    if (!one) return usage(`${word} <${min}-${max}>`)
    const n = Number(one)
    return n >= min && n <= max ? { kind: 'set', patch: { [key]: n } } : { kind: 'error', message: `${word} must be ${min}-${max}.` }
  }
  switch (word) {
    case 'mode':
      if (['auto', 'run', 'export'].includes(v)) return one ? { kind: 'set', patch: { mode: v as Settings['mode'] } } : usage('mode auto|run|export')
      return one ? { kind: 'error', message: 'mode must be auto, run or export.' } : prompt
    case 'lean':
      if (['off', 'on', 'max'].includes(v)) return one ? { kind: 'set', patch: { lean: v as Settings['lean'] } } : usage('lean off|on|max')
      return one ? { kind: 'error', message: 'lean must be off, on or max.' } : prompt
    case 'target':
      return one ? { kind: 'set', patch: { target: one.toLowerCase() === 'auto' ? null : one } } : prompt
    case 'lang':
      if (!one) return prompt
      return one.toLowerCase() === 'auto' || /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i.test(one)
        ? { kind: 'set', patch: { lang: one.toLowerCase() === 'auto' ? 'auto' : one } }
        : { kind: 'error', message: 'lang must be auto or a language code such as en or it.' }
    case 'brand':
      return one ? { kind: 'set', patch: { brand: one.toLowerCase() === 'off' ? null : one } } : prompt
    case 'bypass':
      return one ? { kind: 'set', patch: { bypass: one } } : prompt
    case 'skip': {
      const words = tail.split(',').map(w => w.trim()).filter(Boolean)
      return words.length ? { kind: 'set', patch: { skip: words } } : { kind: 'error', message: 'skip needs a comma-separated list of words.' }
    }
    case 'mcp': {
      if (v === 'list' && rest.length === 1) return { kind: 'mcp', op: 'list' }
      if ((v === 'allow' || v === 'deny') && rest.length === 2) return { kind: 'mcp', op: v, server: rest[1]! }
      return ['list', 'allow', 'deny'].includes(v) ? usage('mcp list|allow <server>|deny <server>') : prompt
    }
    case 'history':
      if (rest.length === 0) return { kind: 'history', clear: false }
      if (v !== 'clear') return prompt
      return one ? { kind: 'history', clear: true } : usage('history [clear]')
    case 'iterate':
      return tail ? { kind: 'iterate', feedback: tail } : { kind: 'error', message: 'iterate needs your feedback: /reprompt iterate <feedback>.' }
  }
  return prompt
}

const NO_HISTORY = 'No RePrompt history in this project yet: optimize a prompt first (/reprompt <text>).'

const show = (v: unknown) => (v === true ? 'on' : v === false ? 'off' : v === null ? 'none' : Array.isArray(v) ? (v.length ? v.join(', ') : 'none') : String(v))

const excerpt = (text: string, size = 70) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > size ? `${flat.slice(0, size - 1)}…` : flat
}

const REASONS: { [reason: string]: string } = {
  'routed:auto': 'routed to the RePrompt skill (Auto is on)',
  'auto-off': 'not routed: Auto is off (turn it on with the band or /reprompt auto on)',
  command: 'not routed: it is a slash command',
  meta: 'not routed: it is a system message, not typed by you',
  'no-surface': 'not routed: nobody can answer questions here (claude -p or the Agent SDK)',
  hosted: 'not routed: this is a cloud session',
  'too-short': 'not routed: shorter than minLength',
  'skip-word': 'not routed: it is one of the skip words',
  bypass: 'not routed: it starts with the bypass prefix',
  'mid-turn': 'not routed: you typed it while Claude was working, so it belongs to that turn',
  'origin:plugin': 'not routed: another plugin sent it',
}

function setText(patch: Partial<Settings>, loaded: Loaded): string {
  return Object.entries(patch)
    .map(([key, value]) => {
      const k = key as keyof Settings
      const line = `RePrompt: ${key} set to ${show(value)} (global settings).`
      return loaded.sources[k] === 'project'
        ? `${line} This project's .claude/reprompt.json overrides it: ${key} stays ${show(loaded.settings[k])} here.`
        : line
    })
    .join('\n')
}

export async function execute(p: Parsed, ctx: Ctx): Promise<Outcome> {
  const mine = forProject(ctx.history, ctx.project)
  switch (p.kind) {
    case 'optimize':
      // An empty argument tells the skill to work on the previous message.
      return { text: '', skill: { args: p.text ?? '' } }
    case 'iterate': {
      const latest = mine[0]
      if (!latest) return { text: NO_HISTORY }
      return {
        text: '',
        skill: { args: iterateArgs(p.feedback, latest.optimized) },
      }
    }
    case 'set': {
      const loaded = await saveGlobal(ctx.files, ctx.paths, p.patch)
      return { text: setText(p.patch, loaded), loaded }
    }
    case 'mcp': {
      const list = ctx.loaded.settings.mcp
      if (p.op === 'list') return { text: `RePrompt may read these MCP servers for context: ${show(list)}.` }
      const mcp = p.op === 'allow' ? [...list.filter(s => s !== p.server), p.server!] : list.filter(s => s !== p.server)
      const loaded = await saveGlobal(ctx.files, ctx.paths, { mcp })
      return { text: `RePrompt: MCP servers allowed for context: ${show(loaded.settings.mcp)}.`, loaded }
    }
    case 'history': {
      if (p.clear) {
        const history = ctx.history.filter(e => e.project !== ctx.project)
        await writeHistory(ctx.files, ctx.paths.history, history)
        return { text: 'RePrompt: history cleared for this project.', history }
      }
      if (!mine.length) return { text: NO_HISTORY }
      const rows = mine.slice(0, 10).map((e, i) => `${i + 1}. ${e.at.slice(0, 16).replace('T', ' ')} · ${e.chain?.join('→') ?? e.channel} · ${e.decision} · ${excerpt(e.original, 60)}`)
      return { text: `RePrompt history (newest first):\n${rows.join('\n')}` }
    }
    case 'diff': {
      const latest = mine[0]
      if (!latest) return { text: NO_HISTORY }
      return { text: `RePrompt: original → optimized (${latest.at.slice(0, 16).replace('T', ' ')})\n\`\`\`diff\n${lineDiff(latest.original, latest.optimized)}\n\`\`\`` }
    }
    case 'status': {
      const { settings, sources, warnings } = ctx.loaded
      const rows = Object.keys(DEFAULTS)
        .filter(k => k !== 'version')
        .map(k => `  ${k}: ${show(settings[k as keyof Settings])} (${sources[k as keyof Settings]})`)
      return {
        text: [
          'RePrompt status',
          ...rows,
          `  global file: ${ctx.paths.global ?? 'none (no home folder found)'}`,
          `  project file: ${ctx.paths.project ?? 'none'}`,
          `  surfaces: ${ctx.surfaces.length ? ctx.surfaces.join(', ') : 'none (Auto cannot ask questions here)'}`,
          ...(warnings.length ? ['Warnings:', ...warnings.map(w => `  ${w}`)] : []),
        ].join('\n'),
      }
    }
    case 'reset': {
      if (!ctx.paths.global) return { text: 'RePrompt: no home folder found, so there is no global settings file.' }
      await ctx.files.write(ctx.paths.global, `${JSON.stringify({ version: 1 }, null, 2)}\n`)
      const loaded = await loadSettings(ctx.files, ctx.paths)
      return { text: 'RePrompt: global settings reset to defaults.', loaded }
    }
    case 'diagnose': {
      const d = ctx.decision
      const run = ctx.trail?.chain.length ? `
Last run: ${trailSummary(ctx.trail, ctx.now)}.` : ''
      if (!d) return { text: `RePrompt: No prompt seen yet in this session.${run}` }
      const why = REASONS[d.reason] ?? (d.reason.startsWith('origin:') ? `not routed: it came from ${d.reason.slice(7)}, not from you` : d.reason)
      const detail = d.reason === 'too-short' ? ` (${ctx.loaded.settings.minLength} characters)` : ''
      return { text: `RePrompt: last prompt "${excerpt(d.text)}" was ${why}${detail}.${run}` }
    }
    case 'help':
      return { text: HELP }
    case 'error':
      return { text: `RePrompt: ${p.message} See /reprompt help.` }
  }
}

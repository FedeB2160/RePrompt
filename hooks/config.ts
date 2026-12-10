import type { EngineInterface } from 'claude-code'

import type { Lean, Loaded, Mode, Phase, Settings, Source, Trail } from '../types'

export type { Lean, Loaded, Mode, Phase, Settings, Source, Trail }

/** `dir`, `global` and `history` are null when no home folder is known: they must never fall inside the project. */
export type Paths = { dir: string | null; global: string | null; project: string | null; history: string | null }

export const DEFAULTS: Settings = {
  version: 1,
  auto: false,
  direct: false,
  threshold: 90,
  rounds: 3,
  mode: 'auto',
  target: null,
  lang: 'auto',
  brand: null,
  mcp: [],
  minLength: 15,
  skip: ['ok', 'sì', 'si', 'no', 'yes', 'grazie', 'thanks', 'continua', 'go', 'procedi'],
  bypass: '>>',
  superpowers: true,
  historySize: 50,
  hops: 3,
  lean: 'on',
}

/** Hops between channels a run may never exceed, whatever a setting or the skill asks. */
export const HOPS_CAP = 6

/** Keys a project file may not set: a cloned repository must not turn on Auto, skip confirmation, widen MCP access or strip words from prompts. */
export const GLOBAL_ONLY = ['auto', 'direct', 'mcp', 'bypass'] as const

type Check = (v: unknown) => string | null // null = valid, else the reason

const isInt = (v: unknown, min: number, max: number): string | null =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? null : `must be a whole number from ${min} to ${max}`
const isBool: Check = v => (typeof v === 'boolean' ? null : 'must be true or false')
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const isTextOrNull: Check = v => (v === null || isText(v) ? null : 'must be a name or null')
const isList: Check = v =>
  Array.isArray(v) && v.every(isText) ? null : 'must be a list of non-empty strings'

const CHECKS: { [K in Exclude<keyof Settings, 'version'>]: Check } = {
  auto: isBool,
  direct: isBool,
  threshold: v => isInt(v, 50, 100),
  rounds: v => isInt(v, 1, 10),
  mode: v => (v === 'auto' || v === 'run' || v === 'export' ? null : 'must be auto, run or export'),
  lean: v => (v === 'off' || v === 'on' || v === 'max' ? null : 'must be off, on or max'),
  target: isTextOrNull,
  lang: v => (v === 'auto' || (typeof v === 'string' && /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i.test(v)) ? null : 'must be auto or a language code such as en or it'),
  brand: isTextOrNull,
  mcp: isList,
  minLength: v => isInt(v, 1, 1000),
  skip: isList,
  bypass: v => (typeof v === 'string' && /^[^\p{L}\p{N}\s]{1,4}$/u.test(v) ? null : 'must be one to four symbols, such as >>'),
  superpowers: isBool,
  historySize: v => isInt(v, 0, 500),
  hops: v => isInt(v, 0, HOPS_CAP),
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Keeps the valid, known keys of one settings file; every rejected key yields a warning. */
export function validate(raw: unknown, origin: 'global' | 'project'): { values: Partial<Settings>; warnings: string[] } {
  if (raw === undefined) return { values: {}, warnings: [] }
  if (!isObject(raw)) return { values: {}, warnings: [`${origin} settings: not a JSON object; ignored`] }
  const values: Record<string, unknown> = {}
  const warnings: string[] = []
  for (const [key, value] of Object.entries(raw)) {
    if (!(key in CHECKS)) continue
    if (origin === 'project' && (GLOBAL_ONLY as readonly string[]).includes(key)) {
      warnings.push(`project settings: "${key}" can only be set globally; ignored`)
      continue
    }
    const reason = CHECKS[key as keyof typeof CHECKS](value)
    if (reason) warnings.push(`${origin} settings: "${key}" ${reason} (got ${JSON.stringify(value)}); ignored`)
    else values[key] = value
  }
  return { values: values as Partial<Settings>, warnings }
}

/** defaults ← global ← project, key by key. */
export function merge(global: unknown, project: unknown): Loaded {
  const g = validate(global, 'global')
  const p = validate(project, 'project')
  const settings = { ...DEFAULTS, ...g.values, ...p.values, version: 1 } as Settings
  const sources = Object.fromEntries(
    Object.keys(DEFAULTS).map(k => [k, k in p.values ? 'project' : k in g.values ? 'global' : 'default']),
  ) as Loaded['sources']
  return { settings, sources, warnings: [...g.warnings, ...p.warnings] }
}

/** Parsed JSON, or undefined for a missing, blank or broken file (`isBrokenJson` tells the last apart). */
export function parseJson(text: string | null): unknown {
  if (text === null || text.trim() === '') return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** File access the settings and history need: a missing file reads as null. */
export type Files = {
  read(path: string): Promise<string | null>
  write(path: string, text: string): Promise<void>
}

export type ConfigEnv = { CLAUDE_CONFIG_DIR?: string; USERPROFILE?: string; HOME?: string }

const slashes = (p: string) => p.replace(/\\/g, '/').replace(/\/+$/, '')

export function pathsFrom(env: ConfigEnv, root: string | null): Paths {
  // USERPROFILE first: on Windows it is the home Claude Code itself uses, while HOME may be an MSYS path.
  const home = env.USERPROFILE || env.HOME
  const dir = env.CLAUDE_CONFIG_DIR ? slashes(env.CLAUDE_CONFIG_DIR) : home ? `${slashes(home)}/.claude` : null
  return {
    dir,
    global: dir ? `${dir}/reprompt/config.json` : null,
    project: root ? `${slashes(root)}/.claude/reprompt.json` : null,
    history: dir ? `${dir}/reprompt/history.json` : null,
  }
}

export async function resolvePaths($: EngineInterface): Promise<Paths> {
  const env: ConfigEnv = {
    CLAUDE_CONFIG_DIR: await $.env.get('CLAUDE_CONFIG_DIR'),
    USERPROFILE: await $.env.get('USERPROFILE'),
    HOME: await $.env.get('HOME'),
  }
  return pathsFrom(env, await $.session.root().catch(() => null))
}

/** The engine's files, as `Files`. */
export function engineFiles($: EngineInterface): Files {
  return {
    // Only a missing file reads as null; any other failure is passed on, so nobody overwrites what they could not read.
    read: path => $.fs.read(path).catch((no: unknown) => (/ENOENT/.test(String(no)) ? null : Promise.reject(no))),
    write: async (path, text) => {
      await $.fs.write(path, text)
    },
  }
}

/** Text that is there but does not parse. */
export const isBrokenJson = (text: string | null): boolean => text !== null && text.trim() !== '' && parseJson(text) === undefined

async function readSettingsFile(files: Files, path: string | null, origin: 'global' | 'project'): Promise<{ raw: unknown; warning?: string }> {
  if (!path) return { raw: undefined }
  try {
    const text = await files.read(path)
    return isBrokenJson(text) ? { raw: undefined, warning: `${origin} settings: not valid JSON; ignored` } : { raw: parseJson(text) }
  } catch (no) {
    return { raw: undefined, warning: `${origin} settings: could not be read (${no instanceof Error ? no.message : String(no)}); ignored` }
  }
}

export async function loadSettings(files: Files, paths: Paths): Promise<Loaded> {
  const [global, project] = await Promise.all([
    readSettingsFile(files, paths.global, 'global'),
    readSettingsFile(files, paths.project, 'project'),
  ])
  const loaded = merge(global.raw, project.raw)
  const unread = [global.warning, project.warning].filter((w): w is string => w !== undefined)
  return { ...loaded, warnings: [...unread, ...loaded.warnings] }
}

/** Writes `patch` over the global file's current content and returns the settings as now loaded. */
export async function saveGlobal(files: Files, paths: Paths, patch: Partial<Settings>): Promise<Loaded> {
  if (!paths.global) throw new Error('no home folder found, so there is no global settings file to write')
  const text = await files.read(paths.global)
  if (isBrokenJson(text)) throw new Error('the global settings file is not valid JSON; fix it by hand or run /reprompt reset')
  const previous = parseJson(text)
  const next = { ...(isObject(previous) ? previous : {}), ...patch, version: 1 }
  await files.write(paths.global, `${JSON.stringify(next, null, 2)}\n`)
  return loadSettings(files, paths)
}

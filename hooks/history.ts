import { parseJson } from './config'
import type { Files } from './config'

export type Entry = {
  at: string
  project: string
  original: string
  optimized: string
  channel: string
  mode: 'run' | 'export'
  coverage: number
  decision: 'run' | 'export' | 'original' | 'cancel'
  /** Channels the run went through, the main one first; set by the mod, absent in older entries. */
  chain?: string[]
}

export type RecordInput = Omit<Entry, 'at' | 'project' | 'chain'>

const MODES = ['run', 'export']
const DECISIONS = ['run', 'export', 'original', 'cancel']

/** Input schema of the `record` tool the skill calls at the end of its flow. */
export const RECORD_SCHEMA: { [key: string]: unknown } = {
  type: 'object',
  properties: {
    original: { type: 'string', description: "The user's prompt as they wrote it." },
    optimized: { type: 'string', description: 'The optimized prompt as presented.' },
    channel: { type: 'string', description: 'The channel used, e.g. text-chat, coding, image.' },
    mode: { type: 'string', enum: MODES, description: 'run = executed in this session, export = for another AI.' },
    coverage: { type: 'integer', minimum: 0, maximum: 100, description: 'Final context coverage, in percent.' },
    decision: { type: 'string', enum: DECISIONS, description: "The user's choice at confirmation." },
  },
  required: ['original', 'optimized', 'channel', 'mode', 'coverage', 'decision'],
  additionalProperties: false,
}

const text = (v: unknown) => typeof v === 'string' && v.trim() !== ''

/** The record if valid, else the reason it is not. */
export function validEntry(input: unknown): RecordInput | string {
  if (typeof input !== 'object' || input === null) return 'record: expected an object'
  const r = input as { [key: string]: unknown }
  for (const key of ['original', 'optimized', 'channel']) {
    if (!text(r[key])) return `record: "${key}" must be a non-empty string`
  }
  if (!MODES.includes(r.mode as string)) return 'record: "mode" must be run or export'
  if (!Number.isInteger(r.coverage) || (r.coverage as number) < 0 || (r.coverage as number) > 100) {
    return 'record: "coverage" must be a whole number from 0 to 100'
  }
  if (!DECISIONS.includes(r.decision as string)) return 'record: "decision" must be run, export, original or cancel'
  const { original, optimized, channel, mode, coverage, decision } = r as RecordInput
  return { original, optimized, channel, mode, coverage, decision }
}

/** Most characters the history file may hold: at most 3 MiB of UTF-8, below the 4 MiB `$.fs` reads and writes. */
export const MAX_HISTORY_CHARS = 1024 * 1024

/** Newest first; `e.project` is trimmed to `size`, then the oldest entries of any project go until the file fits. */
export function addEntry(all: Entry[], e: Entry, size: number): Entry[] {
  const mine = [e, ...forProject(all, e.project)].slice(0, size)
  const kept = [...mine, ...all.filter(x => x.project !== e.project)]
  let room = MAX_HISTORY_CHARS
  const fits = new Set([...kept].sort((a, b) => (a.at < b.at ? 1 : -1)).filter(x => (room -= JSON.stringify([x], null, 2).length) >= 0))
  return kept.filter(x => fits.has(x))
}

export function forProject(all: Entry[], project: string): Entry[] {
  return all.filter(x => x.project === project)
}

const isEntry = (v: unknown): v is Entry =>
  typeof v === 'object' && v !== null && typeof (v as Entry).at === 'string' && typeof (v as Entry).project === 'string' &&
  typeof validEntry(v) !== 'string'

/** A bad chain costs only the chain, not the hand-edited entry around it. */
function withGoodChain(e: Entry): Entry {
  if (e.chain === undefined || (Array.isArray(e.chain) && e.chain.every(c => typeof c === 'string'))) return e
  const { chain: _bad, ...rest } = e
  return rest
}

/** Every project's entries; a missing file is empty. Rejects for a file it cannot read or parse, so nobody overwrites it. */
export async function readHistory(files: Files, file: string | null): Promise<Entry[]> {
  if (!file) throw new Error('no home folder found, so there is no history file')
  const text = await files.read(file)
  if (text === null || text.trim() === '') return []
  const raw = parseJson(text)
  if (!Array.isArray(raw)) throw new Error(`the history file ${file} is not a valid JSON list; RePrompt will not overwrite it`)
  return raw.filter(isEntry).map(withGoodChain)
}

export async function writeHistory(files: Files, file: string | null, all: Entry[]): Promise<void> {
  if (!file) throw new Error('no home folder found, so there is no history file')
  await files.write(file, `${JSON.stringify(all, null, 2)}\n`)
}

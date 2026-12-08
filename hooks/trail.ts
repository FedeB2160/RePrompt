import { HOPS_CAP } from './config'
import type { Phase, Trail } from './config'

/** A trail untouched this long is no longer shown; the run itself goes on until it is recorded. */
export const IDLE_MS = 30 * 60_000

export type TrailInput = { channel?: string; changed?: boolean; hops?: number; phase?: Phase; coverage?: number; round?: number }

export type TrailAnswer = { ok: true; hop: number; limit: number; chain: string[] } | { ok: false; reason: string }

const PHASES: Phase[] = ['context', 'questions', 'writing', 'confirm']

/** Input schema of the `trail` tool the skill calls at each channel and phase. */
export const TRAIL_SCHEMA: { [key: string]: unknown } = {
  type: 'object',
  properties: {
    channel: { type: 'string', description: 'The channel you are entering: its file name without .md, e.g. text-chat. The first call names the main channel.' },
    changed: { type: 'boolean', description: 'Whether the pass you just finished changed the prompt. Required when moving to another channel.' },
    hops: { type: 'integer', description: "This run's hop budget, only when the user wrote one for this run (0-6)." },
    phase: { type: 'string', enum: PHASES, description: 'The flow step you are in now.' },
    coverage: { type: 'integer', minimum: 0, maximum: 100, description: 'Current context coverage, in percent.' },
    round: { type: 'integer', minimum: 1, description: 'Current question round.' },
  },
  additionalProperties: false,
}

const isInt = (v: unknown) => Number.isInteger(v)
const clamp = (n: number) => Math.min(HOPS_CAP, Math.max(0, n))
const used = (t: Trail) => Math.max(0, t.chain.length - 1)

/** The input if valid, else the reason it is not. */
export function validTrailInput(input: unknown): TrailInput | string {
  if (typeof input !== 'object' || input === null) return 'trail: expected an object'
  const r = input as { [key: string]: unknown }
  if (r.channel === undefined && r.phase === undefined && r.changed === undefined) return 'trail: name a channel, a phase or whether the prompt changed'
  if (r.channel !== undefined && (typeof r.channel !== 'string' || !/^[a-z][a-z0-9-]*$/.test(r.channel))) {
    return 'trail: "channel" must be a channel file name without .md, such as text-chat'
  }
  if (r.changed !== undefined && typeof r.changed !== 'boolean') return 'trail: "changed" must be true or false'
  if (r.hops !== undefined && !isInt(r.hops)) return 'trail: "hops" must be a whole number'
  if (r.phase !== undefined && !PHASES.includes(r.phase as Phase)) return `trail: "phase" must be one of ${PHASES.join(', ')}`
  if (r.coverage !== undefined && !(isInt(r.coverage) && (r.coverage as number) >= 0 && (r.coverage as number) <= 100)) {
    return 'trail: "coverage" must be a whole number from 0 to 100'
  }
  if (r.round !== undefined && !(isInt(r.round) && (r.round as number) >= 1)) return 'trail: "round" must be a whole number from 1'
  const out: TrailInput = {}
  for (const key of ['channel', 'changed', 'hops', 'phase', 'coverage', 'round'] as const) {
    if (r[key] !== undefined) (out as { [key: string]: unknown })[key] = r[key]
  }
  return out
}

export function startTrail(limit: number, now: number): Trail {
  return { limit: clamp(limit), chain: [], stopped: null, phase: null, coverage: null, round: null, done: false, quiet: false, at: now }
}

/** Whether to show the trail: a run not recorded, reported since the user's last prompt, and recently. */
export function isActive(t: Trail | null, now: number): boolean {
  return t !== null && !t.done && !t.quiet && now - t.at <= IDLE_MS
}

/** Applies one call of the skill: a new run when the last one was recorded, then the hop checks. */
export function step(t: Trail | null, input: TrailInput, now: number, defaultLimit: number): { trail: Trail; answer: TrailAnswer } {
  // Age never restarts a run: a fresh budget mid-run would bypass the cap. Only settings and record bound a run.
  const next: Trail = { ...(t && !t.done ? t : startTrail(defaultLimit, now)), quiet: false, at: now }
  if (input.phase !== undefined) next.phase = input.phase
  if (input.coverage !== undefined) next.coverage = input.coverage
  if (input.round !== undefined) next.round = input.round
  // A run's budget may rise only before its first hop: "one more hop" mid-run is the loop the cap exists for.
  if (input.hops !== undefined) next.limit = Math.max(Math.min(clamp(input.hops), used(next) === 0 ? HOPS_CAP : next.limit), used(next))

  const refuse = (reason: string) => ({ trail: next, answer: { ok: false, reason } as TrailAnswer })
  const accept = () => ({ trail: next, answer: { ok: true, hop: used(next), limit: next.limit, chain: [...next.chain] } as TrailAnswer })

  if (input.channel === undefined || next.chain.length === 0) {
    if (input.changed === false && next.stopped === null && next.chain.length > 0) next.stopped = 'no change'
    if (input.channel !== undefined) next.chain = [input.channel]
    return accept()
  }

  const current = next.chain[next.chain.length - 1]
  if (input.changed === undefined) return refuse('say whether the last pass changed the prompt (changed: true or false)')
  if (input.changed === false) {
    next.stopped ??= 'no change'
    return refuse('the last pass changed nothing: merge into the main channel and go on')
  }
  if (input.channel === current) return refuse(`already in ${current}`)
  if (next.stopped !== null) return refuse(`the chain has ended (${next.stopped})`)
  if (used(next) >= next.limit) {
    next.stopped = 'budget'
    return refuse(`hop budget used (${used(next)} of ${next.limit}): merge into the main channel and go on`)
  }
  next.chain = [...next.chain, input.channel]
  return accept()
}

function phaseText(t: Trail): string[] {
  if (t.phase === null) return t.coverage === null ? [] : [`${t.coverage}%`]
  const phase = t.phase === 'questions' && t.round !== null ? `questions r${t.round}` : t.phase
  return t.coverage === null ? [phase] : [phase, `${t.coverage}%`]
}

/** One line for the band and the question dialog: the current channel and the 3 before it. */
export function trailText(t: Trail): string {
  const shown = t.chain.slice(-4).map((c, i, all) => (i === all.length - 1 ? `▸${c}` : c))
  const chain = shown.length ? `${t.chain.length > 4 ? '… ' : ''}${shown.join(' → ')}` : null
  return [chain, `hop ${used(t)}/${t.limit}`, ...phaseText(t)].filter(Boolean).join(' · ')
}

/** The whole chain and why it ended, for /reprompt diagnose. */
export function trailSummary(t: Trail, now: number): string {
  const end = t.stopped ? `stopped: ${t.stopped}` : t.done ? 'ended by the skill' : isActive(t, now) ? 'running' : 'unfinished'
  const where = [t.phase && `phase ${t.phase}`, t.coverage !== null && `coverage ${t.coverage}%`].filter(Boolean).join(', ')
  return `${t.chain.join(' → ')} (${used(t)} of ${t.limit} hops; ${end}${where ? `; ${where}` : ''})`
}

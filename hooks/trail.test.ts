import { expect, test } from 'claude-code/testing'

import type { Trail } from './config'
import { IDLE_MS, isActive, startTrail, step, trailSummary, trailText, validTrailInput } from './trail'
import type { TrailInput } from './trail'

/** Runs the calls in order from no trail; returns the last trail and answer. */
function run(limit: number, ...calls: TrailInput[]) {
  let trail: Trail | null = null
  let answer: unknown
  for (const input of calls) {
    const r = step(trail, input, 1000, limit)
    trail = r.trail
    answer = r.answer
  }
  return { trail: trail!, answer: answer as { ok: boolean; reason?: string } }
}

const trail = (over: Partial<Trail>): Trail => ({ ...startTrail(3, 0), ...over })

test('first channel is the main one, not a hop', () => {
  expect(step(null, { channel: 'coding' }, 0, 3).answer).toEqual({ ok: true, hop: 0, limit: 3, chain: ['coding'] })
})

test('a hop after a change is accepted', () => {
  const r = run(3, { channel: 'coding' }, { channel: 'text-chat', changed: true })
  expect(r.answer).toEqual({ ok: true, hop: 1, limit: 3, chain: ['coding', 'text-chat'] })
})

test('a revisit after a change is accepted', () => {
  const r = run(3, { channel: 'claude-design' }, { channel: 'text-chat', changed: true }, { channel: 'claude-design', changed: true })
  expect(r.answer).toEqual({ ok: true, hop: 2, limit: 3, chain: ['claude-design', 'text-chat', 'claude-design'] })
})

test('a hop without changed is refused', () => {
  const r = run(3, { channel: 'coding' }, { channel: 'text-chat' })
  expect(r.answer.ok).toBe(false)
  expect(r.answer.reason).toContain('say whether the last pass changed the prompt')
  expect(r.trail.chain).toEqual(['coding'])
})

test('changed false stops the chain', () => {
  const r = run(3, { channel: 'coding' }, { channel: 'text-chat', changed: false })
  expect(r.answer.ok).toBe(false)
  expect(r.answer.reason).toContain('changed nothing')
  expect(r.trail.stopped).toBe('no change')
  expect(r.trail.chain).toEqual(['coding'])
  const later = step(r.trail, { channel: 'image', changed: true }, 1000, 3)
  expect((later.answer as { reason: string }).reason).toContain('the chain has ended (no change)')
})

test('the same channel twice in a row is refused', () => {
  const r = run(3, { channel: 'coding' }, { channel: 'text-chat', changed: true }, { channel: 'text-chat', changed: true })
  expect(r.answer.reason).toBe('already in text-chat')
  expect(r.trail.chain).toEqual(['coding', 'text-chat'])
})

test('the budget is enforced', () => {
  const r = run(1, { channel: 'coding' }, { channel: 'text-chat', changed: true }, { channel: 'image', changed: true })
  expect(r.answer.ok).toBe(false)
  expect(r.answer.reason).toContain('hop budget used (1 of 1)')
  expect(r.trail.stopped).toBe('budget')
  expect(r.trail.chain).toEqual(['coding', 'text-chat'])
})

test('hops input never raises the budget after the first hop', () => {
  const r = run(3, { channel: 'a' }, { channel: 'b', changed: true }, { phase: 'writing', hops: 6 })
  expect(r.trail.limit).toBe(3)
  expect(run(3, { channel: 'a' }, { channel: 'b', changed: true }, { phase: 'writing', hops: 1 }).trail.limit).toBe(1)
})

test('a chain that ended with no change says so even when the budget is also used', () => {
  const r = run(1, { channel: 'a' }, { channel: 'b', changed: true }, { phase: 'writing', changed: false }, { channel: 'c', changed: true })
  expect(r.answer.reason).toContain('the chain has ended (no change)')
  expect(r.trail.stopped).toBe('no change')
})

test('a budget of zero allows the main channel only', () => {
  const r = run(0, { channel: 'coding' }, { channel: 'text-chat', changed: true })
  expect(r.answer.reason).toContain('hop budget used (0 of 0)')
})

test('hops input raises and lowers within 0-6, never under the hops used', () => {
  expect(run(3, { channel: 'coding', hops: 9 }).trail.limit).toBe(6)
  expect(run(3, { channel: 'coding', hops: 5 }).trail.limit).toBe(5)
  const two = run(3, { channel: 'a' }, { channel: 'b', changed: true }, { channel: 'c', changed: true }, { phase: 'writing', hops: 0 })
  expect(two.trail.limit).toBe(2)
  expect(run(3, { channel: 'coding', hops: -4 }).trail.limit).toBe(0)
})

test('phase-only call stores phase, coverage and round', () => {
  const r = run(3, { channel: 'coding' }, { phase: 'questions', coverage: 70, round: 1 })
  expect(r.answer).toEqual({ ok: true, hop: 0, limit: 3, chain: ['coding'] })
  expect(r.trail.phase).toBe('questions')
  expect(r.trail.coverage).toBe(70)
  expect(r.trail.round).toBe(1)
})

test('changed false on a phase call stops the chain', () => {
  const r = run(3, { channel: 'coding' }, { channel: 'text-chat', changed: true }, { phase: 'writing', changed: false })
  expect(r.trail.stopped).toBe('no change')
  expect(r.answer.ok).toBe(true)
})

test('a refused hop still applies phase and coverage', () => {
  const r = run(0, { channel: 'coding' }, { channel: 'text-chat', changed: true, phase: 'writing', coverage: 90 })
  expect(r.answer.ok).toBe(false)
  expect(r.trail.phase).toBe('writing')
  expect(r.trail.coverage).toBe(90)
})

test('an idle run goes on where it stopped; only a done one restarts', () => {
  const first = step(null, { channel: 'coding' }, 0, 1).trail
  const late = step(first, { channel: 'text-chat', changed: true }, IDLE_MS + 1, 3)
  expect(late.answer).toEqual({ ok: true, hop: 1, limit: 1, chain: ['coding', 'text-chat'] })
  const over = step(late.trail, { channel: 'image', changed: true }, 3 * IDLE_MS, 3)
  expect((over.answer as { reason: string }).reason).toContain('hop budget used (1 of 1)')
  const done = step({ ...first, done: true }, { channel: 'image' }, 10, 3)
  expect(done.trail.chain).toEqual(['image'])
})

test('a quiet trail is not shown until the skill reports again', () => {
  const t = { ...startTrail(3, 0), chain: ['coding'], quiet: true }
  expect(isActive(t, 1)).toBe(false)
  const back = step(t, { phase: 'questions' }, 2, 3)
  expect(back.trail.quiet).toBe(false)
  expect(back.trail.chain).toEqual(['coding'])
  expect(isActive(back.trail, 2)).toBe(true)
})

test('isActive is false for no trail, a done one, or an idle one', () => {
  const t = startTrail(3, 0)
  expect(isActive(null, 0)).toBe(false)
  expect(isActive(t, IDLE_MS)).toBe(true)
  expect(isActive(t, IDLE_MS + 1)).toBe(false)
  expect(isActive({ ...t, done: true }, 0)).toBe(false)
})

test('startTrail clamps the limit to 0-6', () => {
  expect(startTrail(10, 0).limit).toBe(6)
  expect(startTrail(-1, 0).limit).toBe(0)
})

test('validTrailInput refuses bad input', () => {
  for (const bad of [{}, null, 'x', { channel: 'Text Chat' }, { phase: 'x' }, { coverage: 150, phase: 'writing' }, { round: 0, phase: 'questions' }, { phase: 'writing', hops: 1.5 }, { channel: 'coding', changed: 'yes' }]) {
    expect(typeof validTrailInput(bad)).toBe('string')
  }
  expect(validTrailInput({ channel: 'text-chat', changed: true, hops: 9 })).toEqual({ channel: 'text-chat', changed: true, hops: 9 })
  expect(validTrailInput({ changed: false })).toEqual({ changed: false })
})

test('trailText shows the current channel and the 3 before it', () => {
  expect(trailText(trail({ chain: ['a', 'b', 'c', 'd', 'e'], limit: 6, phase: 'writing' }))).toBe('… b → c → d → ▸e · hop 4/6 · writing')
  expect(trailText(trail({ chain: ['coding'], limit: 3, phase: 'questions', round: 1, coverage: 70 }))).toBe('▸coding · hop 0/3 · questions r1 · 70%')
})

test('trailSummary names the chain, the hops and why it stopped', () => {
  const base = { chain: ['coding', 'text-chat', 'claude-design'], limit: 3, phase: 'confirm' as const, coverage: 95 }
  expect(trailSummary(trail({ ...base, stopped: 'no change' }), 0)).toBe('coding → text-chat → claude-design (2 of 3 hops; stopped: no change; phase confirm, coverage 95%)')
  expect(trailSummary(trail({ ...base, done: true }), 0)).toContain('(2 of 3 hops; ended by the skill;')
  expect(trailSummary(trail({ ...base, at: 0 }), 1000)).toContain('(2 of 3 hops; running;')
  expect(trailSummary(trail({ ...base, at: 0 }), IDLE_MS + 1)).toContain('(2 of 3 hops; unfinished;')
  expect(trailSummary(trail({ ...base, quiet: true }), 0)).toContain('(2 of 3 hops; unfinished;')
})

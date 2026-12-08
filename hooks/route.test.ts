import { expect, test } from 'claude-code/testing'

import { DEFAULTS } from './config'
import { decide, iterateArgs, routeBlock } from './route'
import type { RouteEnv, RouteInput } from './route'

const ON = { ...DEFAULTS, auto: true }
const ENV: RouteEnv = { surfaces: 1, isHosted: false }
const typed = (text: string, extra: Partial<RouteInput> = {}): RouteInput => ({ text, origin: { kind: 'composer' }, ...extra })
const CR = String.fromCharCode(13)
const LF = String.fromCharCode(10)

test('a real request is routed', () => {
  const d = decide(typed('add a login form to the settings page'), ON, ENV)
  expect(d.route).toBe('auto')
  expect(d.reason).toBe('routed:auto')
  expect(d.text).toBe('add a login form to the settings page')
})

test('"ok" is not routed', () => {
  for (const text of ['ok', 'Ok!', ' grazie. ', 'SÌ', 'procedi...']) {
    expect(decide(typed(text), { ...ON, minLength: 1 }, ENV).reason).toBe('skip-word')
  }
})

test('slash commands are not routed', () => {
  expect(decide(typed('/compact the conversation please'), ON, ENV).reason).toBe('command')
  expect(decide(typed('compact', { command: { name: 'compact' } }), ON, ENV).reason).toBe('command')
})

test('a path at the start is a prompt, not a slash command', () => {
  expect(decide(typed('/src/app.ts crashes on load, fix it'), ON, ENV).reason).toBe('routed:auto')
  expect(decide(typed('/notes.md needs a summary for the team'), ON, ENV).reason).toBe('routed:auto')
  expect(decide(typed('/reprompt:reprompt make it shorter please'), ON, ENV).reason).toBe('command')
})

test('short prompts are not routed', () => {
  expect(decide(typed('fix the button'), ON, ENV).reason).toBe('too-short') // 14 characters
  expect(decide(typed('fix the buttons'), ON, ENV).reason).toBe('routed:auto') // 15 characters
})

test('bypass prefix strips and skips', () => {
  const d = decide(typed('>> fix the build now please'), ON, ENV)
  expect(d.route).toBe(null)
  expect(d.reason).toBe('bypass')
  expect(d.text).toBe('fix the build now please')
})

test('bypass prefix is stripped with auto off too', () => {
  const d = decide(typed('>>fix the build now please'), DEFAULTS, ENV)
  expect(d.reason).toBe('bypass')
  expect(d.text).toBe('fix the build now please')
})

test('bypass alone', () => {
  for (const text of ['>>', '>>   ']) {
    const d = decide(typed(text), ON, ENV)
    expect(d.route).toBe(null)
    expect(d.reason).toBe('bypass')
    expect(d.text).toBe(text) // nothing left after the prefix: the message goes on as typed
  }
})

test('a custom bypass prefix', () => {
  expect(decide(typed(';; write the release notes now'), { ...ON, bypass: ';;' }, ENV).reason).toBe('bypass')
  expect(decide(typed('>> write the release notes now'), { ...ON, bypass: ';;' }, ENV).reason).toBe('routed:auto')
})

test('whitespace and CRLF', () => {
  expect(decide(typed('  /compact' + CR + LF), ON, ENV).reason).toBe('command')
  expect(decide(typed('ok' + CR + LF), { ...ON, minLength: 1 }, ENV).reason).toBe('skip-word')
})

test('auto off never routes typed prompts', () => {
  expect(decide(typed('add a login form to the settings page'), DEFAULTS, ENV).reason).toBe('auto-off')
})

test('origins outside the allowlist are not routed', () => {
  const text = 'add a login form to the settings page'
  for (const kind of ['task-notification', 'scheduled-trigger', 'peer', 'unclassified', 'channel', 'auto-continuation']) {
    expect(decide({ text, origin: { kind } }, ON, ENV).reason).toBe(`origin:${kind}`)
  }
  expect(decide({ text, origin: { kind: 'plugin', name: 'other' } }, ON, ENV).reason).toBe('origin:plugin')
  expect(decide({ text, origin: { kind: 'bridge' } }, ON, ENV).reason).toBe('routed:auto')
})

test('sdk prompts are routed only with an attached surface', () => {
  const text = 'add a login form to the settings page'
  expect(decide({ text, origin: { kind: 'sdk' } }, ON, ENV).reason).toBe('routed:auto')
  expect(decide({ text, origin: { kind: 'sdk' } }, ON, { ...ENV, surfaces: 0 }).reason).toBe('no-surface')
})

test('hosted sessions and meta prompts are not routed', () => {
  const text = 'add a login form to the settings page'
  expect(decide(typed(text), ON, { ...ENV, isHosted: true }).reason).toBe('hosted')
  expect(decide(typed(text, { isMeta: true }), ON, ENV).reason).toBe('meta')
})

test('plugin prompts are never routed, ours included', () => {
  expect(decide({ text: 'add a login form to the settings page', origin: { kind: 'plugin', name: 'reprompt' } }, ON, ENV).reason).toBe('origin:plugin')
})

test('routeBlock names the skill and the open-flow rule', () => {
  const block = routeBlock()
  expect(block).toContain('<reprompt-route mode="auto">')
  expect(block).toContain('reprompt:reprompt')
  expect(block).toContain('</reprompt-route>')
  expect(block.toLowerCase()).toContain('continue')
})

test('iterateArgs carries feedback and the last prompt', () => {
  const args = iterateArgs('make it shorter', 'Write a haiku about rain.')
  expect(args).toContain('<reprompt-route mode="iterate">')
  const NL = String.fromCharCode(10)
  expect(args).toContain(['<feedback>', 'make it shorter', '</feedback>'].join(NL))
  expect(args).toContain(['<last-optimized>', 'Write a haiku about rain.', '</last-optimized>'].join(NL))
})

test('a prompt typed while a turn runs is not routed', () => {
  const d = decide(typed('also leave the migrations alone please', { turnId: 't1' }), ON, ENV)
  expect(d.route).toBe(null)
  expect(d.reason).toBe('mid-turn')
})

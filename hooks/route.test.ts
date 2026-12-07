import { expect, test } from 'claude-code/testing'

import { DEFAULTS } from './config'
import { BOOTSTRAP, decide, routeBlock, settingsBlock } from './route'
import type { RouteEnv, RouteInput } from './route'

const ON = { ...DEFAULTS, auto: true }
const ENV: RouteEnv = { surfaces: 1, isHosted: false, pending: null }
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

test('manual and iterate from our own plugin route even with auto off', () => {
  const origin = { kind: 'plugin', name: 'reprompt' }
  const manual = decide({ text: 'ok', origin }, DEFAULTS, { ...ENV, surfaces: 0, pending: { kind: 'manual' } })
  expect(manual.route).toBe('manual')
  expect(manual.reason).toBe('routed:manual')
  const iterate = decide({ text: 'shorter', origin }, DEFAULTS, { ...ENV, pending: { kind: 'iterate', feedback: 'shorter', lastOptimized: 'P' } })
  expect(iterate.route).toBe('iterate')
  expect(decide({ text: 'x', origin }, DEFAULTS, ENV).reason).toBe('origin:plugin')
})

test('routeBlock auto names the skill and the open-flow rule', () => {
  const block = routeBlock('auto', null)
  expect(block).toContain('<reprompt-route mode="auto">')
  expect(block).toContain('reprompt:reprompt')
  expect(block).toContain('</reprompt-route>')
  expect(block.toLowerCase()).toContain('continue')
})

test('routeBlock manual on the previous message says so', () => {
  expect(routeBlock('manual', { kind: 'manual', previous: true }).toLowerCase()).toContain('previous message')
  expect(routeBlock('manual', { kind: 'manual' })).toContain('mode="manual"')
})

test('routeBlock iterate carries feedback and last prompt', () => {
  const block = routeBlock('iterate', { kind: 'iterate', feedback: 'make it shorter', lastOptimized: 'Write a haiku about rain.' })
  expect(block).toContain('mode="iterate"')
  expect(block).toContain('make it shorter')
  expect(block).toContain('Write a haiku about rain.')
})

test('settingsBlock round-trips', () => {
  const block = settingsBlock(ON)
  const json = block.replace('<reprompt-settings>', '').replace('</reprompt-settings>', '')
  expect(JSON.parse(json)).toEqual(ON)
})

test('the bootstrap is short and names the skill', () => {
  expect(BOOTSTRAP.split(/\s+/).length).toBeLessThan(150)
  expect(BOOTSTRAP).toContain('reprompt:reprompt')
  expect(BOOTSTRAP).toContain('<reprompt-route>')
})

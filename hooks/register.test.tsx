import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

const GLOBAL = '/h/.claude/reprompt/config.json'
const HISTORY = '/h/.claude/reprompt/history.json'

const BAND = {
  plugin: 'reprompt',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 3,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 3 },
    view: {},
  },
} as const

/** The engine hands paths over absolute, with a drive letter on Windows. */
const norm = (p: string) => p.split(String.fromCharCode(92)).join('/').replace(/^[A-Za-z]:/, '')

type Sent = { text: string; context?: readonly string[] }

/** Stands for the engine beneath the plugin: files in memory, one terminal attached. */
function world(on: On, initial: Record<string, string> = {}, sent: Sent[] = []): Map<string, string> {
  const files = new Map(Object.entries(initial))
  mock.env(on, { HOME: '/h' })
  mock.clock(on, { now: Date.UTC(2026, 11, 7, 9, 30) })
  on('session.root', () => ({ value: '/repo' }))
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('session.info', () => ({ value: { isHosted: false } }) as never)
  on('fs.read', (_, e) => (files.has(norm(e.path)) ? { value: files.get(norm(e.path))! } : ({ deny: 'ENOENT' } as never)))
  on('fs.write', (_, e) => {
    files.set(norm(e.path), e.text)
    return { value: undefined }
  })
  on('command.register', () => ({ value: { command: 'reprompt' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__reprompt__record' } }) as never)
  on('ui.toast', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => {
    sent.push({ text: e.text, context: e.context })
    return { text: e.text, context: e.context }
  })
  on('prompt.context', (_, e) => ({ blocks: e.blocks }))
  on('skill.prompt', (_, e) => ({ text: e.text }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  return files
}

const start = ($: Engine) =>
  $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

const composer = { kind: 'composer' } as const

test('routed prompt keeps other context', async ($, on) => {
  world(on, { [GLOBAL]: '{ "version": 1, "auto": true }' })
  await start($)

  const r = await $.prompt.submit({ text: 'Write a parser for the log files we keep', context: ['other'], origin: composer, wait: true })

  expect(r.text).toBe('Write a parser for the log files we keep')
  expect(r.context?.[0]).toBe('other')
  expect(r.context?.length).toBe(2)
  expect(r.context?.[1]).toContain('reprompt:reprompt')
})

test('"ok" passes untouched', async ($, on) => {
  world(on, { [GLOBAL]: '{ "version": 1, "auto": true }' })
  await start($)

  const r = await $.prompt.submit({ text: 'ok', context: ['other'], origin: composer, wait: true })

  expect(r.text).toBe('ok')
  expect(r.context).toEqual(['other'])
})

test('skill.prompt appends settings', async ($, on) => {
  world(on, { [GLOBAL]: '{ "version": 1, "threshold": 70 }' })
  await start($)

  const r = await $.skill.prompt({ skill: 'reprompt:reprompt', pluginName: 'reprompt', text: 'BODY', frontmatter: {}, source: 'plugin' } as never)

  expect(r.text.startsWith('BODY')).toBe(true)
  expect(r.text).toContain('<reprompt-settings>')
  expect(r.text).toContain('"threshold":70')
})

test('skill.prompt leaves other skills alone', async ($, on) => {
  world(on)
  await start($)

  const r = await $.skill.prompt({ skill: 'commit', text: 'BODY', frontmatter: {}, source: 'plugin' } as never)

  expect(r.text).toBe('BODY')
})

test('prompt.context adds the bootstrap block once', async ($, on) => {
  world(on)
  await start($)

  const r = await $.prompt.context({ blocks: [{ name: 'currentDate', text: 'today' }] } as never)

  expect(r.blocks.length).toBe(2)
  expect(r.blocks.filter(b => b.name === 'reprompt').length).toBe(1)
  expect(r.blocks[1]?.text).toContain('reprompt')
})

test('record tool saves an entry', async ($, on) => {
  const files = world(on)
  await start($)

  const r = await $.tool.call({
    tool: 'mcp__reprompt__record',
    original: 'a',
    optimized: 'b',
    channel: 'text-chat',
    mode: 'run',
    coverage: 90,
    decision: 'run',
  } as never)

  expect(JSON.stringify(r)).toContain('"saved":true')
  const saved = JSON.parse(files.get(HISTORY)!)
  expect(saved.length).toBe(1)
  expect(saved[0].project).toBe('/repo')
  expect(saved[0].at).toBe('2026-12-07T09:30:00.000Z')
})

test('record tool refuses a malformed entry', async ($, on) => {
  const files = world(on)
  await start($)

  const r = await $.tool.call({ tool: 'mcp__reprompt__record', original: 'a' } as never)

  expect(JSON.stringify(r)).toContain('"saved":false')
  expect(files.has(HISTORY)).toBe(false)
})

test('/reprompt status answers without a model turn', async ($, on) => {
  world(on)
  await start($)

  const r = await $.command.run({ command: 'reprompt', args: 'status' } as never)

  expect(r.isTextDisplayOnly).toBe(true)
  expect(r.text).toContain('auto')
})

test('/reprompt auto on writes the global file', async ($, on) => {
  const files = world(on)
  await start($)

  await $.command.run({ command: 'reprompt', args: 'auto on' } as never)

  expect(JSON.parse(files.get(GLOBAL)!).auto).toBe(true)
})

test('/reprompt <text> submits it and routes it as manual even with Auto off', async ($, on) => {
  const sent: Sent[] = []
  world(on, {}, sent)
  await start($)

  const r = await $.command.run({ command: 'reprompt', args: 'make a landing page' } as never)
  expect(r.isTextDisplayOnly).toBe(true)
  expect(sent.length).toBe(0)

  await $.turn.complete({ answer: '', reason: 'answer', durationMs: 1, isAborted: false, turnId: 't1' })

  expect(sent.length).toBe(1)
  expect(sent[0]?.text).toBe('make a landing page')
  expect(sent[0]?.context?.[0]).toContain('mode="manual"')
})

for (const surface of ['terminal', 'desktop'] as const) {
  test(`band shows both toggles and toggles auto (${surface})`, async ($, on) => {
    const files = world(on)
    await start($)

    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Button', key: 'auto' }))?.text).toContain('Auto: OFF')
    expect((await ui.find({ type: 'Button', key: 'direct' }))?.text).toContain('Direct: OFF')

    await ui.press({ key: 'auto' })

    expect(JSON.parse(files.get(GLOBAL)!).auto).toBe(true)
    expect((await ui.find({ type: 'Button', key: 'auto' }))?.text).toContain('Auto: ON')
    await ui.unmount()
  })
}

test('band hides under a survey', async ($, on) => {
  world(on)
  await start($)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, hasSurvey: true } })

  expect(await ui.find({ type: 'Text', text: /RePrompt/ })).toBeUndefined()
  await ui.unmount()
})

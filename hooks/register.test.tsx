import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

const GLOBAL = '/h/.claude/reprompt/config.json'
const HISTORY = '/h/.claude/reprompt/history.json'
const TOAST = '#toast'
const NOTICE = '#notice'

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

/** Stands for the engine beneath the plugin: files in memory, one terminal attached. */
function world(on: On, initial: Record<string, string> = {}): Map<string, string> {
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
  on('tool.register', (_, e) => ({ value: { tool: `mcp__reprompt__${e.name}` } }) as never)
  on('ui.toast', (_, e) => {
    files.set(TOAST, e.text) // the last toast, for tests that read it
    return { value: undefined }
  })
  on('ui.notice', (_, e) => {
    if (files.has('#notice-fails')) throw new Error('no dialog open')
    files.set(NOTICE, e.text ?? '') // the last dialog line, for tests that read it
    return { value: undefined }
  })
  // The engine's question dialog: answers at once.
  on('tool.call', { tool: 'AskUserQuestion' }, () => ({ result: 'answered' }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text, context: e.context }))
  // The skill's own command: what runs when the mod passes /reprompt on.
  on('command.run', (_, e) => ({ text: `SKILL ${e.args}` }))
  return files
}

const start = ($: Engine) =>
  $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

const composer = { kind: 'composer' } as const

/** A registered tool answers with text: the JSON it carries. */
const parsed = (r: unknown) => {
  const result = (r as { result?: unknown }).result
  expect(typeof result).toBe('string')
  return JSON.parse(result as string)
}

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

test('settings tool answers the effective settings', async ($, on) => {
  world(on, { [GLOBAL]: '{ "version": 1, "threshold": 70 }' })
  await start($)

  const r = await $.tool.call({ tool: 'mcp__reprompt__settings' } as never)

  expect(parsed(r).settings.threshold).toBe(70)
  expect(parsed(r).settings.direct).toBe(false)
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

  expect(parsed(r).saved).toBe(true)
  const saved = JSON.parse(files.get(HISTORY)!)
  expect(saved.length).toBe(1)
  expect(saved[0].project).toBe('/repo')
  expect(saved[0].at).toBe('2026-12-07T09:30:00.000Z')
})

test('record tool refuses a malformed entry', async ($, on) => {
  const files = world(on)
  await start($)

  const r = await $.tool.call({ tool: 'mcp__reprompt__record', original: 'a' } as never)

  expect(parsed(r).saved).toBe(false)
  expect(files.has(HISTORY)).toBe(false)
})

test('/reprompt status answers without a model turn', async ($, on) => {
  world(on)
  await start($)

  const r = await $.command.run({ command: 'reprompt:reprompt', args: 'status' } as never)

  expect(r.isTextDisplayOnly).toBe(true)
  expect(r.text).toContain('auto')
})

test('/reprompt auto on writes the global file', async ($, on) => {
  const files = world(on)
  await start($)

  await $.command.run({ command: 'reprompt:reprompt', args: 'auto on' } as never)

  expect(JSON.parse(files.get(GLOBAL)!).auto).toBe(true)
})

test('/reprompt status answers without running the skill', async ($, on) => {
  world(on)
  await start($)

  const r = await $.command.run({ command: 'reprompt:reprompt', args: 'status' } as never)

  expect(r.text).not.toContain('SKILL')
})

test('/reprompt answers with an error, and runs nothing, when its hook fails', async ($, on) => {
  world(on)
  // Publishing the saved settings is refused, so the hook fails after its own try.
  on('state.set', (_, e, next) =>
    (e as { value?: { settings?: { direct?: boolean } } | null }).value?.settings?.direct ? ({ deny: 'refused' } as never) : next(e))
  await start($)

  const r = await $.command.run({ command: 'reprompt:reprompt', args: 'direct on' } as never)

  expect(r.text).not.toContain('SKILL')
  expect(r.text).toContain('RePrompt:')
  expect(r.isTextDisplayOnly).toBe(true)
})

test('/reprompt <text> runs the skill on the text, even with Auto off', async ($, on) => {
  world(on)
  await start($)

  const r = await $.command.run({ command: 'reprompt:reprompt', args: 'make a landing page' } as never)

  expect(r.text).toBe('SKILL make a landing page')
})

test('/reprompt iterate hands the skill the last optimized prompt', async ($, on) => {
  const last = [{ at: '2026-12-07T09:00:00.000Z', project: '/repo', original: 'o', optimized: 'THE LAST PROMPT', channel: 'text-chat', mode: 'run', coverage: 90, decision: 'run' }]
  world(on, { [HISTORY]: JSON.stringify(last) })
  await start($)

  const r = await $.command.run({ command: 'reprompt:reprompt', args: 'iterate make it shorter' } as never)

  expect(r.text).toContain('SKILL <reprompt-route mode="iterate">')
  expect(r.text).toContain('THE LAST PROMPT')
  expect(r.text).toContain('make it shorter')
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

test('a band press flips the value in the file, not the one last drawn', async ($, on) => {
  const files = world(on, { [GLOBAL]: '{ "version": 1, "auto": false }' })
  await start($)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  files.set(GLOBAL, '{ "version": 1, "auto": true }') // another session turned Auto on
  await ui.press({ key: 'auto' })

  expect(JSON.parse(files.get(GLOBAL)!).auto).toBe(false)
  expect(files.get(TOAST)).toBe('RePrompt Auto: OFF')
  await ui.unmount()
})

test('band hides under a survey', async ($, on) => {
  world(on)
  await start($)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, hasSurvey: true } })

  expect(await ui.find({ type: 'Text', text: /RePrompt/ })).toBeUndefined()
  await ui.unmount()
})

test('record tool will not overwrite a history file it cannot read', async ($, on) => {
  const files = world(on, { [HISTORY]: '[{"at": "2026' })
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

  expect(parsed(r).saved).toBe(false)
  expect(files.get(HISTORY)).toBe('[{"at": "2026')
})

test('/reprompt threshold says so when the global file is broken, and keeps it', async ($, on) => {
  const files = world(on, { [GLOBAL]: '{ "auto": true, }' })
  await start($)

  const r = await $.command.run({ command: 'reprompt:reprompt', args: 'threshold 80' } as never)

  expect(r.text).toContain('not valid JSON')
  expect(r.text).not.toContain('SKILL')
  expect(files.get(GLOBAL)).toBe('{ "auto": true, }')
})

test('a band press on a broken global file says so and keeps the file', async ($, on) => {
  const files = world(on, { [GLOBAL]: '{ "direct": true, }' })
  await start($)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await ui.press({ key: 'auto' })

  expect(files.get(GLOBAL)).toBe('{ "direct": true, }')
  expect(files.get(TOAST)).toContain('not valid JSON')
  await ui.unmount()
})

const trail = ($: Engine, input: Record<string, unknown>) => $.tool.call({ tool: 'mcp__reprompt__trail', ...input } as never)
const ask = ($: Engine) => $.tool.call({ tool: 'AskUserQuestion', questions: [] } as never)
const RUN = { original: 'a', optimized: 'b', channel: 'coding', mode: 'run', coverage: 90, decision: 'run' }

test('trail tool accepts the main channel and a hop', async ($, on) => {
  world(on)
  await start($)

  await trail($, { channel: 'coding' })
  const r = await trail($, { channel: 'text-chat', changed: true })

  expect(parsed(r)).toEqual({ ok: true, hop: 1, limit: 3, chain: ['coding', 'text-chat'] })
})

test('trail tool refuses a hop past the budget from the global file', async ($, on) => {
  world(on, { [GLOBAL]: '{ "version": 1, "hops": 1 }' })
  await start($)

  await trail($, { channel: 'coding' })
  await trail($, { channel: 'text-chat', changed: true })
  const r = await trail($, { channel: 'image', changed: true })

  expect(parsed(r).ok).toBe(false)
  expect(parsed(r).reason).toContain('hop budget used (1 of 1)')
})

test('trail tool refuses malformed input', async ($, on) => {
  world(on)
  await start($)

  const r = await trail($, { channel: 'Text Chat' })

  expect(parsed(r).ok).toBe(false)
  expect(parsed(r).reason).toContain('channel')
})

test('a settings call after a new prompt starts a new run', async ($, on) => {
  world(on)
  await start($)

  await trail($, { channel: 'coding' })
  await trail($, { channel: 'text-chat', changed: true })
  await $.prompt.submit({ text: 'something else entirely, please', origin: composer, wait: true })
  await $.tool.call({ tool: 'mcp__reprompt__settings' } as never)
  const r = await trail($, { channel: 'image' })

  expect(parsed(r).chain).toEqual(['image'])
})

test('a second settings call in the same run keeps the chain and budget', async ($, on) => {
  world(on, { [GLOBAL]: '{ "version": 1, "hops": 1 }' })
  await start($)

  await $.tool.call({ tool: 'mcp__reprompt__settings' } as never)
  await trail($, { channel: 'coding' })
  await trail($, { channel: 'text-chat', changed: true })
  await $.tool.call({ tool: 'mcp__reprompt__settings' } as never)
  const r = await trail($, { channel: 'image', changed: true })

  expect(parsed(r).ok).toBe(false)
  expect(parsed(r).reason).toContain('hop budget used (1 of 1)')
})

test('record saves the chain and ends the run', async ($, on) => {
  const files = world(on)
  await start($)

  await trail($, { channel: 'coding' })
  await trail($, { channel: 'text-chat', changed: true })
  await $.tool.call({ tool: 'mcp__reprompt__record', ...RUN } as never)
  files.delete(NOTICE)
  await ask($)

  expect(JSON.parse(files.get(HISTORY)!)[0].chain).toEqual(['coding', 'text-chat'])
  expect(files.has(NOTICE)).toBe(false)
})

test('record without a trail saves no chain', async ($, on) => {
  const files = world(on)
  await start($)

  await $.tool.call({ tool: 'mcp__reprompt__record', ...RUN } as never)

  expect(JSON.parse(files.get(HISTORY)!)[0].chain).toBeUndefined()
})

test('a question dialog gets the trail line while a run is active', async ($, on) => {
  const files = world(on)
  await start($)

  await trail($, { channel: 'coding', phase: 'questions', round: 1, coverage: 60 })
  const r = await ask($)

  expect(files.get(NOTICE)).toBe('RePrompt · ▸coding · hop 0/3 · questions r1 · 60%')
  expect((r as { result?: unknown }).result).toBe('answered')
})

test('a question dialog gets no line without a run', async ($, on) => {
  const files = world(on)
  await start($)

  await ask($)

  expect(files.has(NOTICE)).toBe(false)
})

test('a failing dialog line does not fail the question', async ($, on) => {
  world(on, { '#notice-fails': 'yes' })
  await start($)

  await trail($, { channel: 'coding' })
  const r = await ask($)

  expect((r as { result?: unknown }).result).toBe('answered')
})

test('band shows the trail while a run is active', async ($, on) => {
  world(on)
  await start($)

  await trail($, { channel: 'coding' })
  await trail($, { channel: 'text-chat', changed: true, phase: 'writing' })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /coding → ▸text-chat · hop 1\/3 · writing/ }))).toBeDefined()
  expect((await ui.find({ type: 'Button', key: 'auto' }))?.text).toContain('Auto: OFF')
  await ui.unmount()
})

test('band hides the trail once the run is recorded', async ($, on) => {
  world(on)
  await start($)

  await trail($, { channel: 'coding' })
  await $.tool.call({ tool: 'mcp__reprompt__record', ...RUN } as never)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect(await ui.find({ type: 'Text', text: /▸coding/ })).toBeUndefined()
  await ui.unmount()
})

test('a new prompt hides an unfinished run until the skill reports again', async ($, on) => {
  const files = world(on)
  await start($)

  await trail($, { channel: 'coding' })
  await $.prompt.submit({ text: 'something else entirely, please', origin: composer, wait: true })
  await ask($)
  expect(files.has(NOTICE)).toBe(false)

  await trail($, { phase: 'questions', round: 2 })
  await ask($)
  expect(files.get(NOTICE)).toContain('▸coding · hop 0/3 · questions r2')
})

import { expect, test } from 'claude-code/testing'

import { execute, HELP, parse } from './commands'
import type { Ctx } from './commands'
import { merge } from './config'
import type { Entry } from './history'
import { memoryFiles } from './testing'

test('parse: optimize text, previous message, and the -- escape', () => {
  expect(parse('')).toEqual({ kind: 'optimize', text: null })
  expect(parse('   ')).toEqual({ kind: 'optimize', text: null })
  expect(parse('fix the login form')).toEqual({ kind: 'optimize', text: 'fix the login form' })
  expect(parse('-- auto on')).toEqual({ kind: 'optimize', text: 'auto on' })
  expect(parse('--')).toEqual({ kind: 'optimize', text: null })
})

test('parse: toggles', () => {
  expect(parse('auto on')).toEqual({ kind: 'set', patch: { auto: true } })
  expect(parse('AUTO ON')).toEqual({ kind: 'set', patch: { auto: true } })
  expect(parse('direct off')).toEqual({ kind: 'set', patch: { direct: false } })
  expect(parse('superpowers off')).toEqual({ kind: 'set', patch: { superpowers: false } })
})

test('parse: numbers, with range errors', () => {
  expect(parse('threshold 70')).toEqual({ kind: 'set', patch: { threshold: 70 } })
  expect(parse('rounds 5')).toEqual({ kind: 'set', patch: { rounds: 5 } })
  expect(parse('minlength 20')).toEqual({ kind: 'set', patch: { minLength: 20 } })
  const tooHigh = parse('threshold 120')
  expect(tooHigh.kind).toBe('error')
  expect(tooHigh.kind === 'error' && tooHigh.message.includes('50-100')).toBe(true)
  expect(parse('rounds 0').kind).toBe('error')
})

test('parse: names and modes', () => {
  expect(parse('brand off')).toEqual({ kind: 'set', patch: { brand: null } })
  expect(parse('brand acme-brand')).toEqual({ kind: 'set', patch: { brand: 'acme-brand' } })
  expect(parse('mode export')).toEqual({ kind: 'set', patch: { mode: 'export' } })
  expect(parse('mode sometimes').kind).toBe('error')
  expect(parse('target midjourney')).toEqual({ kind: 'set', patch: { target: 'midjourney' } })
  expect(parse('target auto')).toEqual({ kind: 'set', patch: { target: null } })
  expect(parse('lang it')).toEqual({ kind: 'set', patch: { lang: 'it' } })
  expect(parse('lang auto')).toEqual({ kind: 'set', patch: { lang: 'auto' } })
  expect(parse('lang 42').kind).toBe('error')
  expect(parse('bypass ;;')).toEqual({ kind: 'set', patch: { bypass: ';;' } })
  expect(parse('lean on')).toEqual({ kind: 'set', patch: { lean: 'on' } })
  expect(parse('LEAN MAX')).toEqual({ kind: 'set', patch: { lean: 'max' } })
  expect(parse('lean ultra')).toEqual({ kind: 'error', message: 'lean must be off, on or max.' })
  expect(parse('lean')).toEqual({ kind: 'optimize', text: 'lean' })
})

test('parse: skip list', () => {
  expect(parse('skip ok, va bene ,yes')).toEqual({ kind: 'set', patch: { skip: ['ok', 'va bene', 'yes'] } })
  expect(parse('skip  ').kind).toBe('error')
})

test('parse: mcp, history, iterate and the bare commands', () => {
  expect(parse('mcp list')).toEqual({ kind: 'mcp', op: 'list' })
  expect(parse('mcp allow github')).toEqual({ kind: 'mcp', op: 'allow', server: 'github' })
  expect(parse('mcp deny github')).toEqual({ kind: 'mcp', op: 'deny', server: 'github' })
  expect(parse('iterate make it shorter')).toEqual({ kind: 'iterate', feedback: 'make it shorter' })
  expect(parse('iterate').kind).toBe('error')
  expect(parse('history')).toEqual({ kind: 'history', clear: false })
  expect(parse('history clear')).toEqual({ kind: 'history', clear: true })
  for (const kind of ['diff', 'status', 'reset', 'diagnose', 'help'] as const) expect(parse(kind)).toEqual({ kind })
})

test('parse: a keyword followed by prose is a prompt, not a command', () => {
  expect(parse('help me write a cover letter')).toEqual({ kind: 'optimize', text: 'help me write a cover letter' })
  expect(parse('status report for the board meeting')).toEqual({ kind: 'optimize', text: 'status report for the board meeting' })
  expect(parse('threshold alarms should page the on-call')).toEqual({ kind: 'optimize', text: 'threshold alarms should page the on-call' })
  expect(parse('auto-generate release notes from git log')).toEqual({ kind: 'optimize', text: 'auto-generate release notes from git log' })
})

test('parse: a command word with its own value but the wrong word count is an error', () => {
  for (const args of ['mcp allow my server', 'mcp deny', 'mcp list all', 'auto on please', 'direct off now',
    'threshold 80 now', 'rounds 3 max', 'hops 3 now', 'mode run now', 'lean off now', 'history clear all']) {
    const p = parse(args)
    expect(p.kind).toBe('error')
    expect(p.kind === 'error' && p.message.includes('/reprompt -- <text>')).toBe(true)
  }
  for (const args of ['history of the roman empire in 500 words', 'mcp servers for the team wiki',
    'auto onboarding flow for new users', 'hops of a beer brewing recipe', 'target audience is teenagers', 'mode of transport for the trip', 'lean startup pitch for investors'])
    expect(parse(args)).toEqual({ kind: 'optimize', text: args })
})

const PATHS = { dir: '/h/.claude', global: '/h/.claude/reprompt/config.json', project: '/repo/.claude/reprompt.json', history: '/h/.claude/reprompt/history.json' }

const entry = (project: string, n: number): Entry => ({
  at: `2026-12-07T10:0${n}:00.000Z`, project, original: `orig ${n}`, optimized: `opt ${n}`,
  channel: 'coding', mode: 'run', coverage: 90, decision: 'run',
})

function ctx(over: Partial<Ctx> = {}): Ctx {
  return {
    files: memoryFiles(),
    paths: PATHS,
    loaded: merge(undefined, undefined),
    decision: null,
    trail: null,
    now: 0,
    surfaces: ['terminal'],
    history: [],
    project: '/repo',
    ...over,
  }
}

test('empty history', async () => {
  for (const p of [parse('diff'), parse('iterate shorter'), parse('history')]) {
    const out = await execute(p, ctx())
    expect(out.text).toContain('No RePrompt history')
    expect(out.skill).toBe(undefined)
  }
})

test('set writes the global file and reports the new value', async () => {
  const files = memoryFiles()
  const out = await execute(parse('auto on'), ctx({ files }))
  expect(JSON.parse(files.data[PATHS.global] ?? '{}').auto).toBe(true)
  expect(out.loaded?.settings.auto).toBe(true)
  expect(out.text).toContain('auto')
  expect(out.text).toContain('on')
})

test('set reports a project override', async () => {
  const files = memoryFiles({ [PATHS.project]: '{ "threshold": 60 }' })
  const out = await execute(parse('threshold 80'), ctx({ files }))
  expect(out.text).toContain('.claude/reprompt.json')
  expect(out.loaded?.settings.threshold).toBe(60)
})

test('mcp allow then deny updates the list without duplicates', async () => {
  const files = memoryFiles()
  let c = ctx({ files })
  let out = await execute(parse('mcp allow github'), c)
  c = ctx({ files, loaded: out.loaded! })
  out = await execute(parse('mcp allow github'), c)
  expect(out.loaded?.settings.mcp).toEqual(['github'])
  c = ctx({ files, loaded: out.loaded! })
  out = await execute(parse('mcp allow linear'), c)
  c = ctx({ files, loaded: out.loaded! })
  out = await execute(parse('mcp deny github'), c)
  expect(out.loaded?.settings.mcp).toEqual(['linear'])
  out = await execute(parse('mcp list'), ctx({ files, loaded: out.loaded! }))
  expect(out.text).toContain('linear')
})

test('optimize hands the text, or nothing for the previous message, to the skill', async () => {
  expect((await execute(parse('fix the login form'), ctx())).skill).toEqual({ args: 'fix the login form' })
  expect((await execute(parse(''), ctx())).skill).toEqual({ args: '' })
})

test('iterate hands the skill the newest optimized prompt of this project', async () => {
  const history = [entry('/other', 9), entry('/repo', 2), entry('/repo', 1)]
  const out = await execute(parse('iterate make it shorter'), ctx({ history }))
  expect(out.skill?.args).toContain('mode="iterate"')
  expect(out.skill?.args).toContain('make it shorter')
  expect(out.skill?.args).toContain('opt 2')
  expect(out.skill?.args).not.toContain('opt 9')
})

test('history lists this project only, and clear keeps other projects', async () => {
  const files = memoryFiles()
  const history = [entry('/repo', 2), entry('/other', 9), entry('/repo', 1)]
  const list = await execute(parse('history'), ctx({ history }))
  expect(list.text).toContain('orig 2')
  expect(list.text).not.toContain('orig 9')
  const cleared = await execute(parse('history clear'), ctx({ files, history }))
  expect(cleared.history).toEqual([entry('/other', 9)])
  expect(JSON.parse(files.data[PATHS.history] ?? '[]')).toEqual([entry('/other', 9)])
})

test('diff shows the newest entry as a diff block', async () => {
  const out = await execute(parse('diff'), ctx({ history: [entry('/repo', 3)] }))
  expect(out.text).toContain('```diff')
  expect(out.text).toContain('- orig 3')
  expect(out.text).toContain('+ opt 3')
})

test('status lists every key with its source and the warnings', async () => {
  const loaded = merge({ threshold: 80 }, { auto: true })
  const out = await execute(parse('status'), ctx({ loaded }))
  for (const key of Object.keys(loaded.settings).filter(k => k !== 'version')) expect(out.text).toContain(key)
  expect(out.text).toContain('threshold: 80 (global)')
  expect(out.text).toContain('can only be set globally')
  expect(out.text).toContain(PATHS.global)
})

test('reset writes the defaults back', async () => {
  const files = memoryFiles({ [PATHS.global]: '{ "auto": true, "threshold": 70 }' })
  const out = await execute(parse('reset'), ctx({ files }))
  expect(out.loaded?.settings.auto).toBe(false)
  expect(out.loaded?.settings.threshold).toBe(90)
})

test('diagnose explains the last decision', async () => {
  expect((await execute(parse('diagnose'), ctx())).text).toContain('No prompt seen yet')
  const out = await execute(parse('diagnose'), ctx({ decision: { route: null, reason: 'too-short', text: 'fix it' } }))
  expect(out.text).toContain('fix it')
  expect(out.text).toContain('minLength')
})

test('help lists the commands and errors point to it', async () => {
  expect((await execute(parse('help'), ctx())).text).toBe(HELP)
  for (const word of ['auto', 'direct', 'threshold', 'iterate', 'diagnose', 'bypass']) expect(HELP).toContain(word)
  expect((await execute(parse('rounds 0'), ctx())).text).toContain('/reprompt help')
  expect(HELP).toContain('/reprompt lean off|on|max')
})

test('parse: hops is a number from 0 to 6', () => {
  expect(parse('hops 4')).toEqual({ kind: 'set', patch: { hops: 4 } })
  expect(parse('hops 0')).toEqual({ kind: 'set', patch: { hops: 0 } })
  expect(parse('hops 7')).toEqual({ kind: 'error', message: 'hops must be 0-6.' })
  expect(HELP).toContain('/reprompt hops <0-6>')
})

test('history rows show the chain when there is one', async () => {
  const chained = { ...entry('/repo', 2), chain: ['coding', 'text-chat'] }
  const out = await execute(parse('history'), ctx({ history: [chained, entry('/repo', 1)] }))
  expect(out.text).toContain('· coding→text-chat ·')
  expect(out.text.split(String.fromCharCode(10))[2]).toContain('· coding ·')
})

const TRAIL = { limit: 3, chain: ['coding', 'text-chat'], stopped: null, phase: 'writing', coverage: null, round: null, done: false, quiet: false, at: 0 } as const

test('diagnose calls an abandoned run unfinished, not running', async () => {
  const out = await execute(parse('diagnose'), ctx({ trail: { ...TRAIL, chain: [...TRAIL.chain], quiet: true } }))
  expect(out.text).toContain('unfinished')
  expect(out.text).not.toContain('running')
})

test('diagnose adds the last run chain', async () => {
  const withDecision = await execute(parse('diagnose'), ctx({ decision: { route: null, reason: 'too-short', text: 'fix it' }, trail: { ...TRAIL, chain: [...TRAIL.chain] } }))
  expect(withDecision.text).toContain(String.fromCharCode(10) + 'Last run: coding → text-chat (1 of 3 hops; running; phase writing)')
  const alone = await execute(parse('diagnose'), ctx({ trail: { ...TRAIL, chain: [...TRAIL.chain] } }))
  expect(alone.text).toContain('No prompt seen yet')
  expect(alone.text).toContain('Last run: coding → text-chat')
  expect((await execute(parse('diagnose'), ctx())).text).not.toContain('Last run')
})

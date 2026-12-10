import { expect, test } from 'claude-code/testing'

import { DEFAULTS, HOPS_CAP, loadSettings, merge, parseJson, pathsFrom, saveGlobal, validate } from './config'
import { memoryFiles } from './testing'

const DESIGN_DEFAULTS = {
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

test('defaults match the design', () => {
  const loaded = merge(undefined, undefined)
  expect(loaded.settings).toEqual(DESIGN_DEFAULTS)
  expect(DEFAULTS).toEqual(DESIGN_DEFAULTS)
  expect(Object.values(loaded.sources).every(s => s === 'default')).toBe(true)
  expect(loaded.warnings).toEqual([])
})

test('global values override defaults', () => {
  const loaded = merge({ auto: true, threshold: 80, brand: 'acme-brand' }, undefined)
  expect(loaded.settings.auto).toBe(true)
  expect(loaded.settings.threshold).toBe(80)
  expect(loaded.settings.brand).toBe('acme-brand')
  expect(loaded.sources.threshold).toBe('global')
  expect(loaded.sources.rounds).toBe('default')
})

test('project overrides non-global keys only', () => {
  const loaded = merge({ threshold: 80 }, { threshold: 70, auto: true, direct: true, mcp: ['x'] })
  expect(loaded.settings.threshold).toBe(70)
  expect(loaded.sources.threshold).toBe('project')
  expect(loaded.settings.auto).toBe(false)
  expect(loaded.settings.direct).toBe(false)
  expect(loaded.settings.mcp).toEqual([])
  expect(loaded.sources.auto).toBe('default')
  expect(loaded.warnings.length).toBe(3)
  for (const key of ['auto', 'direct', 'mcp']) {
    expect(loaded.warnings.some(w => w.includes(`"${key}"`) && w.includes('globally'))).toBe(true)
  }
})

test('invalid values fall back with a warning', () => {
  const { values, warnings } = validate(
    { threshold: 120, rounds: 0, mode: 'x', bypass: '', skip: 'ok', lang: 'italiano!' },
    'global',
  )
  expect(values).toEqual({})
  expect(warnings.length).toBe(6)
  expect(warnings.some(w => w.includes('"threshold"'))).toBe(true)
  const loaded = merge({ threshold: 120, rounds: 0 }, undefined)
  expect(loaded.settings.threshold).toBe(90)
  expect(loaded.settings.rounds).toBe(3)
  expect(loaded.sources.threshold).toBe('default')
})

test('valid values of every kind pass validation', () => {
  const raw = {
    auto: true, direct: true, threshold: 50, rounds: 10, mode: 'export', target: 'midjourney',
    lang: 'it', brand: null, mcp: ['github'], minLength: 1, skip: ['ok'], bypass: ';;',
    superpowers: false, historySize: 0,
  }
  const { values, warnings } = validate(raw, 'global')
  expect(warnings).toEqual([])
  expect(values).toEqual(raw)
})

test('unknown keys are ignored without a warning', () => {
  const { values, warnings } = validate({ colour: 'blue', version: 1 }, 'global')
  expect(values).toEqual({})
  expect(warnings).toEqual([])
})

test('loads defaults from broken files', () => {
  expect(parseJson(null)).toBe(undefined)
  expect(parseJson('')).toBe(undefined)
  expect(parseJson('   ')).toBe(undefined)
  expect(parseJson('{')).toBe(undefined)
  const array = merge(parseJson('[1]'), parseJson('"text"'))
  expect(array.settings).toEqual(DESIGN_DEFAULTS)
  expect(array.warnings.length).toBe(2)
})

const BS = String.fromCharCode(92) // a backslash, spelled so no tool or shell can eat it

test('paths use CLAUDE_CONFIG_DIR first, with forward slashes', () => {
  const paths = pathsFrom(
    { CLAUDE_CONFIG_DIR: ['D:', 'cfg', 'claude', ''].join(BS), USERPROFILE: ['C:', 'Users', 'a'].join(BS), HOME: '/home/a' },
    ['C:', 'repo', 'shop'].join(BS),
  )
  expect(paths.dir).toBe('D:/cfg/claude')
  expect(paths.global).toBe('D:/cfg/claude/reprompt/config.json')
  expect(paths.history).toBe('D:/cfg/claude/reprompt/history.json')
  expect(paths.project).toBe('C:/repo/shop/.claude/reprompt.json')
})

test('paths prefer USERPROFILE over HOME, as Claude Code finds its own folder', () => {
  const paths = pathsFrom({ USERPROFILE: ['C:', 'Users', 'a'].join(BS), HOME: '/c/Users/a' }, '/repo')
  expect(paths.global).toBe('C:/Users/a/.claude/reprompt/config.json')
})

test('paths fall back to HOME, and to no project when the root is unknown', () => {
  const paths = pathsFrom({ HOME: '/home/a' }, null)
  expect(paths.global).toBe('/home/a/.claude/reprompt/config.json')
  expect(paths.project).toBe(null)
})

const PATHS = {
  dir: '/home/a/.claude',
  global: '/home/a/.claude/reprompt/config.json',
  project: '/repo/.claude/reprompt.json',
  history: '/home/a/.claude/reprompt/history.json',
}

test('loadSettings reads both files and treats missing ones as empty', async () => {
  const loaded = await loadSettings(memoryFiles({ [PATHS.project]: '{ "threshold": 75 }' }), PATHS)
  expect(loaded.settings.threshold).toBe(75)
  expect(loaded.sources.threshold).toBe('project')
  expect(loaded.warnings).toEqual([])
})

test('saveGlobal writes merged global JSON and returns the reload', async () => {
  const files = memoryFiles({ [PATHS.global]: '{ "threshold": 80, "colour": "blue" }' })
  const loaded = await saveGlobal(files, PATHS, { auto: true })
  const written = files.data[PATHS.global] ?? ''
  expect(JSON.parse(written)).toEqual({ threshold: 80, colour: 'blue', auto: true, version: 1 })
  expect(written.endsWith('}' + String.fromCharCode(10))).toBe(true)
  expect(written).toContain('  "auto": true')
  expect(loaded.settings.auto).toBe(true)
  expect(loaded.settings.threshold).toBe(80)
})

const failure = (p: Promise<unknown>): Promise<string | null> => p.then(() => null, (e: unknown) => String(e))

test('a project file cannot set the bypass prefix', () => {
  const { values, warnings } = validate({ bypass: '!!' }, 'project')
  expect(values).toEqual({})
  expect(warnings).toEqual(['project settings: "bypass" can only be set globally; ignored'])
})

test('the bypass prefix is one to four symbols, never a word', () => {
  for (const bad of ["Don't", 'no', 'a b', '!!!!!', ' >', '1']) {
    expect(validate({ bypass: bad }, 'global').values).toEqual({})
  }
  for (const good of ['>>', ';;', '!', '//>>']) {
    expect(validate({ bypass: good }, 'global').values).toEqual({ bypass: good })
  }
})

test('a settings file that is not valid JSON gives a warning', async () => {
  const loaded = await loadSettings(memoryFiles({ [PATHS.global]: '{ "threshold": 80, }' }), PATHS)
  expect(loaded.settings.threshold).toBe(90)
  expect(loaded.warnings).toEqual(['global settings: not valid JSON; ignored'])
})

test('a settings file that cannot be read gives a warning', async () => {
  const files = memoryFiles()
  files.read = async () => {
    throw new Error('read failed: EBUSY')
  }
  const loaded = await loadSettings(files, PATHS)
  expect(loaded.settings).toEqual(DESIGN_DEFAULTS)
  expect(loaded.warnings.some(w => w.startsWith('global settings: could not be read'))).toBe(true)
})

test('saveGlobal refuses to overwrite a global file that is not valid JSON', async () => {
  const broken = '{ "auto": true, "mcp": ["github"], }'
  const files = memoryFiles({ [PATHS.global]: broken })
  const error = await failure(saveGlobal(files, PATHS, { threshold: 80 }))
  expect(error).toContain('not valid JSON')
  expect(files.data[PATHS.global]).toBe(broken)
})

test('without a home folder there is no global file, so nothing lands in the project', async () => {
  const paths = pathsFrom({}, '/repo')
  expect(paths.global).toBe(null)
  expect(paths.history).toBe(null)
  const files = memoryFiles({ '.claude/reprompt/config.json': '{ "auto": true }' })
  expect((await loadSettings(files, paths)).settings.auto).toBe(false)
  expect(await failure(saveGlobal(files, paths, { auto: true }))).toContain('home folder')
})

test('hops is a whole number from 0 to 6, and a project may set it', () => {
  expect(HOPS_CAP).toBe(6)
  expect(validate({ hops: 6 }, 'project').values.hops).toBe(6)
  expect(validate({ hops: 0 }, 'global').values.hops).toBe(0)
  const high = validate({ hops: 7 }, 'global')
  expect(high.values.hops).toBeUndefined()
  expect(high.warnings[0]).toContain('"hops" must be a whole number from 0 to 6')
  expect(validate({ hops: -1 }, 'global').warnings.length).toBe(1)
})

test('lean accepts off, on and max; anything else is ignored with a warning', () => {
  expect(validate({ lean: 'max' }, 'global').values).toEqual({ lean: 'max' })
  for (const bad of ['ultra', true]) {
    const v = validate({ lean: bad }, 'global')
    expect(v.values).toEqual({})
    expect(v.warnings[0]).toContain('"lean" must be off, on or max')
  }
  expect(merge({ lean: 'ultra' }, undefined).settings.lean).toBe('on')
})

test('a project file may set lean', () => {
  const loaded = merge(undefined, { lean: 'off' })
  expect(loaded.settings.lean).toBe('off')
  expect(loaded.sources.lean).toBe('project')
  expect(loaded.warnings).toEqual([])
})

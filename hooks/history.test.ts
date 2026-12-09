import { expect, test } from 'claude-code/testing'

import { lineDiff } from './diff'
import { addEntry, forProject, MAX_HISTORY_CHARS, readHistory, validEntry, writeHistory } from './history'
import type { Entry } from './history'
import { memoryFiles } from './testing'

const LF = String.fromCharCode(10)
const lines = (...l: string[]) => l.join(LF)

test('identical texts diff to unchanged lines only', () => {
  expect(lineDiff(lines('a', 'b'), lines('a', 'b'))).toBe(lines('  a', '  b'))
})

test('one changed line shows one removal and one addition', () => {
  expect(lineDiff(lines('a', 'b', 'c'), lines('a', 'B', 'c'))).toBe(lines('  a', '- b', '+ B', '  c'))
})

test('an empty original diffs to additions only', () => {
  expect(lineDiff('', lines('x', 'y'))).toBe(lines('+ x', '+ y'))
})

test('diff treats CRLF like LF', () => {
  expect(lineDiff('a' + String.fromCharCode(13) + LF + 'b', lines('a', 'b'))).toBe(lines('  a', '  b'))
})

const entry = (project: string, n: number): Entry => ({
  at: `2026-12-07T10:${String(n).padStart(2, '0')}:00Z`,
  project,
  original: `original ${n}`,
  optimized: `optimized ${n}`,
  channel: 'text-chat',
  mode: 'run',
  coverage: 90,
  decision: 'run',
})

test('trims per project', () => {
  let all: Entry[] = []
  for (let n = 0; n < 3; n++) all = addEntry(all, entry('P2', n), 50)
  for (let n = 0; n < 55; n++) all = addEntry(all, entry('P1', n), 50)
  expect(forProject(all, 'P1').length).toBe(50)
  expect(forProject(all, 'P2').length).toBe(3)
  expect(forProject(all, 'P1')[0]?.original).toBe('original 54') // newest first
  expect(forProject(all, 'P2')[0]?.original).toBe('original 2')
})

test('the whole file stays within MAX_HISTORY_CHARS, oldest entries of any project first out', () => {
  let all: Entry[] = []
  for (let n = 0; n < 8; n++) all = addEntry(all, { ...entry(`P${n}`, n), original: 'x'.repeat(200_000) }, 50)
  expect(JSON.stringify(all, null, 2).length).toBeLessThanOrEqual(MAX_HISTORY_CHARS)
  expect(all[0]?.project).toBe('P7') // the newest stays
  expect(all.some(e => e.project === 'P0')).toBe(false) // the oldest went
})

test('history size zero keeps nothing for that project', () => {
  expect(addEntry([entry('P2', 1)], entry('P1', 1), 0)).toEqual([entry('P2', 1)])
})

test('validEntry accepts a complete record', () => {
  const input = { original: 'a', optimized: 'b', channel: 'coding', mode: 'export', coverage: 100, decision: 'original' }
  expect(validEntry(input)).toEqual(input)
})

test('validEntry rejects incomplete or wrong records', () => {
  const ok = { original: 'a', optimized: 'b', channel: 'coding', mode: 'run', coverage: 90, decision: 'run' }
  expect(typeof validEntry({ ...ok, optimized: '' })).toBe('string')
  expect(typeof validEntry({ ...ok, coverage: 101 })).toBe('string')
  expect(typeof validEntry({ ...ok, coverage: -1 })).toBe('string')
  expect(typeof validEntry({ ...ok, decision: 'maybe' })).toBe('string')
  expect(typeof validEntry({ ...ok, mode: 'auto' })).toBe('string')
  expect(typeof validEntry(null)).toBe('string')
})

test('readHistory of a missing file is empty', async () => {
  expect(await readHistory(memoryFiles(), '/h.json')).toEqual([])
  expect(await readHistory(memoryFiles({ '/h.json': '  ' }), '/h.json')).toEqual([])
})

const failure = (p: Promise<unknown>): Promise<string | null> => p.then(() => null, (e: unknown) => String(e))

test('readHistory refuses a broken or unreadable file, so nobody overwrites it', async () => {
  expect(await failure(readHistory(memoryFiles({ '/h.json': '[{"at":' }), '/h.json'))).toContain('history file')
  expect(await failure(readHistory(memoryFiles({ '/h.json': '{"a":1}' }), '/h.json'))).toContain('history file')
  const files = memoryFiles()
  files.read = async () => {
    throw new Error('read failed: EBUSY')
  }
  expect(await failure(readHistory(files, '/h.json'))).toContain('EBUSY')
  expect(await failure(readHistory(memoryFiles(), null))).toContain('home folder')
})

test('writeHistory and readHistory round-trip, dropping malformed entries', async () => {
  const files = memoryFiles()
  await writeHistory(files, '/h.json', [entry('P1', 1)])
  expect(await readHistory(files, '/h.json')).toEqual([entry('P1', 1)])
  files.data['/h.json'] = JSON.stringify([entry('P1', 2), { junk: true }, 7])
  expect(await readHistory(files, '/h.json')).toEqual([entry('P1', 2)])
})

test('an entry with a chain round-trips; a bad chain drops only the chain; one without stays valid', async () => {
  const files = memoryFiles()
  const chained = { ...entry('P1', 1), chain: ['coding', 'text-chat'] }
  files.data['/h.json'] = JSON.stringify([chained, { ...entry('P1', 2), chain: 'coding' }, { ...entry('P1', 4), chain: [7] }, entry('P1', 3)])
  expect(await readHistory(files, '/h.json')).toEqual([chained, entry('P1', 2), entry('P1', 4), entry('P1', 3)])
})

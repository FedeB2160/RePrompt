import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { registerBand } from './band'
import { execute, parse } from './commands'
import { loadSettings } from './config'
import type { Loaded } from './config'
import { addEntry, readHistory, RECORD_SCHEMA, validEntry, writeHistory } from './history'
import { BOOTSTRAP, decide, routeBlock, settingsBlock } from './route'
import { forgetPaths, where } from './state'

const PLUGIN = 'reprompt'
const RECORD = 'mcp__reprompt__record'

// The state scan reads atoms only from a const of the file that uses them.
const settingsAtom = atom({ plugin: 'reprompt', key: 'settings' } as const, null)
const decisionAtom = atom({ plugin: 'reprompt', key: 'decision' } as const, null)
const pendingAtom = atom({ plugin: 'reprompt', key: 'pending' } as const, null)
const outboxAtom = atom({ plugin: 'reprompt', key: 'outbox' } as const, null)

/** Reads both settings files again and publishes the result to the band. */
async function reload($: EngineInterface): Promise<Loaded> {
  const { files, paths } = await where($)
  const loaded = await loadSettings(files, paths)
  await update($, settingsAtom, () => loaded)
  return loaded
}

function project($: EngineInterface): Promise<string> {
  return $.session.root().catch(() => '')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    forgetPaths()
    await reload($)
    await $.command.register({
      name: 'reprompt',
      description: 'Optimize a prompt with RePrompt, or change its settings',
      argumentHint: '[text] | iterate <feedback> | auto on|off | direct on|off | status | help',
      immediate: true,
    })
    await $.tool.register({
      name: 'record',
      description:
        'Saves one RePrompt run to the local history (original prompt, optimized prompt, channel, coverage, decision). Call it once at the end of the reprompt skill flow.',
      inputSchema: RECORD_SCHEMA,
      isDeferred: false,
    })
    return r
  })

  on('prompt.context', async ($, e, next) => {
    const r = await next(e)
    if (r.blocks.some(b => b.name === PLUGIN)) return r
    return { ...r, blocks: [...r.blocks, { name: PLUGIN, text: BOOTSTRAP }] }
  })

  on('prompt.submit', async ($, e, next) => {
    const loaded = await reload($)
    const pending = await read($, pendingAtom)
    const [surfaces, info] = await Promise.all([$.session.surfaces(), $.session.info()])
    const d = decide(e, loaded.settings, { surfaces: surfaces.length, isHosted: info.isHosted === true, pending })
    await update($, decisionAtom, () => d)
    if (e.origin.kind === 'plugin' && e.origin.name === PLUGIN) await update($, pendingAtom, () => null)

    if (d.route) return next({ ...e, text: d.text, context: [...(e.context ?? []), routeBlock(d.route, pending)] })
    if (d.reason === 'bypass') return next({ ...e, text: d.text })
    return next(e)
  })

  on('skill.prompt', async ($, e, next) => {
    const r = await next(e)
    if (e.pluginName !== PLUGIN || !/(^|:)reprompt$/.test(e.skill)) return r
    const loaded = await reload($)
    return { text: `${r.text}\n\n${settingsBlock(loaded.settings)}` }
  })

  on('tool.call', { tool: RECORD }, async ($, e) => {
    const input = validEntry(e)
    if (typeof input === 'string') return { result: { saved: false, error: input } } as never
    const { files, paths } = await where($)
    const [loaded, root, now, all] = await Promise.all([reload($), project($), $.clock.now(), readHistory(files, paths.history)])
    const entry = { at: new Date(now).toISOString(), project: root, ...input }
    await writeHistory(files, paths.history, addEntry(all, entry, loaded.settings.historySize))
    return { result: { saved: true } } as never
  })

  on('command.run', { command: 'reprompt' }, async ($, e) => {
    const { files, paths } = await where($)
    const [loaded, decision, surfaces, history, root] = await Promise.all([
      reload($),
      read($, decisionAtom),
      $.session.surfaces(),
      readHistory(files, paths.history),
      project($),
    ])
    const out = await execute(parse(e.args), { files, paths, loaded, decision, surfaces, history, project: root })
    if (out.loaded) {
      const fresh = out.loaded
      await update($, settingsAtom, () => fresh)
    }
    if (out.submit) {
      // The engine refuses a submit from command.run (it would wait on the turn the command holds):
      // queue it, and turn.complete sends it.
      const { text, pending } = out.submit
      await update($, pendingAtom, () => pending)
      await update($, outboxAtom, () => text)
    }
    return { text: out.text, isTextDisplayOnly: true }
  })

  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    if (e.agentId !== undefined) return r
    const text = await read($, outboxAtom)
    if (text === null) return r
    await update($, outboxAtom, () => null)
    const sent = await $.prompt.submit({ text, asUser: true })
    if (sent.drop !== undefined) {
      await update($, pendingAtom, () => null)
      $.ui.toast(`RePrompt: the prompt was not sent (${sent.drop}).`)
    }
    return r
  })

  registerBand(on)
}

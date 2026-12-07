import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { registerBand } from './band'
import { execute, parse } from './commands'
import { loadSettings } from './config'
import type { Loaded } from './config'
import { addEntry, readHistory, RECORD_SCHEMA, validEntry, writeHistory } from './history'
import { decide, routeBlock } from './route'
import { forgetPaths, where } from './state'

// The state scan reads atoms only from a const of the file that uses them.
const settingsAtom = atom({ plugin: 'reprompt', key: 'settings' } as const, null)
const decisionAtom = atom({ plugin: 'reprompt', key: 'decision' } as const, null)

/** Reads both settings files again and publishes the result to the band. */
async function reload($: EngineInterface): Promise<Loaded> {
  const { files, paths } = await where($)
  const loaded = await loadSettings(files, paths)
  await update($, settingsAtom, () => loaded)
  return loaded
}

/** A registered tool answers with text, so its JSON travels as a string. */
const answer = (value: unknown) => ({ result: JSON.stringify(value) }) as never

function project($: EngineInterface): Promise<string> {
  return $.session.root().catch(() => '')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    forgetPaths()
    await $.tool.register({
      name: 'settings',
      description:
        'Returns the effective RePrompt settings (global file merged with the project file). Call it once at the start of the reprompt skill flow.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      isDeferred: false,
      isReadOnly: true,
    })
    await $.tool.register({
      name: 'record',
      description:
        'Saves one RePrompt run to the local history (original prompt, optimized prompt, channel, coverage, decision). Call it once per run, as soon as the decision is known.',
      inputSchema: RECORD_SCHEMA,
      isDeferred: false,
    })
    await reload($)
    return r
  })

  on('prompt.submit', async ($, e, next) => {
    const loaded = await reload($)
    const [surfaces, info] = await Promise.all([$.session.surfaces(), $.session.info()])
    const d = decide(e, loaded.settings, { surfaces: surfaces.length, isHosted: info.isHosted === true })
    await update($, decisionAtom, () => d)

    if (d.route) return next({ ...e, text: d.text, context: [...(e.context ?? []), routeBlock()] })
    if (d.reason === 'bypass') return next({ ...e, text: d.text })
    return next(e)
  })

  on('tool.call', { tool: 'mcp__reprompt__settings' }, async $ => {
    const loaded = await reload($)
    return answer({ settings: loaded.settings, warnings: loaded.warnings })
  })

  on('tool.call', { tool: 'mcp__reprompt__record' }, async ($, e) => {
    const input = validEntry(e)
    if (typeof input === 'string') return answer({ saved: false, error: input })
    const { files, paths } = await where($)
    const [loaded, root, now, all] = await Promise.all([reload($), project($), $.clock.now(), readHistory(files, paths.history)])
    const entry = { at: new Date(now).toISOString(), project: root, ...input }
    await writeHistory(files, paths.history, addEntry(all, entry, loaded.settings.historySize))
    return answer({ saved: true })
  })

  // /reprompt is the skill's own command: settings subcommands are answered here, at once;
  // a prompt (or none, for the previous message) and iterate go on to the skill.
  on('command.run', { command: 'reprompt:reprompt' }, async ($, e, next) => {
    const { files, paths } = await where($)
    const [loaded, decision, surfaces, history, root] = await Promise.all([
      reload($),
      read($, decisionAtom),
      $.session.surfaces(),
      readHistory(files, paths.history),
      project($),
    ])
    const out = await execute(parse(e.args), { files, paths, loaded, decision, surfaces, history, project: root })
    if (out.skill) return next({ ...e, args: out.skill.args })
    if (out.loaded) {
      const fresh = out.loaded
      await update($, settingsAtom, () => fresh)
    }
    return { text: out.text, isTextDisplayOnly: true }
  })

  registerBand(on)
}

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
const message = (no: unknown) => (no instanceof Error ? no.message : String(no))
const shown = (text: string) => ({ text, isTextDisplayOnly: true }) as const
// Subcommands that read or rewrite the history file: they stop when it cannot be read.
const USES_HISTORY = new Set(['history', 'diff', 'iterate'])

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
    try {
      const [loaded, root, now, all] = await Promise.all([reload($), project($), $.clock.now(), readHistory(files, paths.history)])
      const entry = { at: new Date(now).toISOString(), project: root, ...input }
      await writeHistory(files, paths.history, addEntry(all, entry, loaded.settings.historySize))
      return answer({ saved: true })
    } catch (no) {
      return answer({ saved: false, error: message(no) })
    }
  })

  // /reprompt is the skill's own command: settings subcommands are answered here, at once;
  // a prompt (or none, for the previous message) and iterate go on to the skill.
  on('command.run', { command: 'reprompt:reprompt' }, async ($, e, next) => {
    let out: Awaited<ReturnType<typeof execute>>
    try {
      const { files, paths } = await where($)
      const parsed = parse(e.args)
      const [loaded, decision, surfaces, history, root] = await Promise.all([
        reload($),
        read($, decisionAtom),
        $.session.surfaces(),
        readHistory(files, paths.history).catch((no: unknown) => new Error(message(no))),
        project($),
      ])
      if (history instanceof Error && USES_HISTORY.has(parsed.kind)) return shown(`RePrompt: ${history.message}`)
      const entries = history instanceof Error ? [] : history
      out = await execute(parsed, { files, paths, loaded, decision, surfaces, history: entries, project: root })
    } catch (no) {
      return shown(`RePrompt: ${message(no)}`)
    }
    if (out.skill) return next({ ...e, args: out.skill.args })
    if (out.loaded) {
      const fresh = out.loaded
      await update($, settingsAtom, () => fresh)
    }
    return shown(out.text)
  }).catch((_, e, next) =>
    // Without it a failed hook is skipped and the skill reads settings words ("direct on") as a prompt.
    next.called ? next(e) : shown(`RePrompt: /reprompt failed (${next.error.message ?? next.error.kind}). Check /reprompt status before trying again.`),
  )

  registerBand(on)
}

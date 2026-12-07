import type { Settings } from './config'

export type RouteKind = 'auto' | 'manual' | 'iterate'

/** What a /reprompt command asked for, read by the next prompt it submits. */
export type PendingRoute = { kind: 'manual' | 'iterate'; feedback?: string; lastOptimized?: string; previous?: boolean }

export type RouteInput = {
  text: string
  command?: { name: string }
  isMeta?: boolean
  origin: { kind: string; name?: string }
}

export type RouteEnv = { surfaces: number; isHosted: boolean; pending: PendingRoute | null }

/** `text` is what goes on to the model: the typed text, less a bypass prefix. */
export type Decision = { route: RouteKind | null; reason: string; text: string }

const PLUGIN = 'reprompt'
const TYPED = new Set(['composer', 'bridge', 'sdk'])

const skip = (text: string, reason: string): Decision => ({ route: null, reason, text })

/** Whether RePrompt routes a submitted prompt to the skill, and why. */
export function decide(input: RouteInput, s: Settings, env: RouteEnv): Decision {
  const { text, origin } = input

  if (origin.kind === 'plugin') {
    // Our own /reprompt submissions run even with Auto off: the person asked for them.
    if (origin.name === PLUGIN && env.pending) return { route: env.pending.kind, reason: `routed:${env.pending.kind}`, text }
    return skip(text, 'origin:plugin')
  }
  if (!TYPED.has(origin.kind)) return skip(text, `origin:${origin.kind}`)
  if (env.isHosted) return skip(text, 'hosted')
  if (env.surfaces === 0) return skip(text, 'no-surface')
  if (input.isMeta) return skip(text, 'meta')

  const clean = text.replace(/\r/g, '').trim()
  if (input.command || clean.startsWith('/')) return skip(text, 'command')
  if (clean.startsWith(s.bypass)) {
    const rest = clean.slice(s.bypass.length).trim()
    return skip(rest === '' ? text : rest, 'bypass')
  }
  if (!s.auto) return skip(text, 'auto-off')

  const word = clean.toLowerCase().replace(/[.!?…]+$/u, '')
  if (s.skip.some(w => w.toLowerCase() === word)) return skip(text, 'skip-word')
  if (clean.length < s.minLength) return skip(text, 'too-short')
  return { route: 'auto', reason: 'routed:auto', text }
}

const OPEN_FLOW =
  'If the message answers a question RePrompt asked earlier in this conversation, continue that flow instead of starting a new one.'

/** The hidden context that sends a routed prompt to the skill. */
export function routeBlock(kind: RouteKind, pending: PendingRoute | null): string {
  const body =
    kind === 'auto'
      ? [
          "RePrompt Auto is on. Before acting on the user's message above, invoke the reprompt:reprompt skill on it and follow the skill.",
          OPEN_FLOW,
          'If the message is not a request (an acknowledgement, an answer to your own question), act on it normally.',
        ]
      : kind === 'manual'
        ? [
            pending?.previous
              ? "The user ran /reprompt: invoke the reprompt:reprompt skill on the user's previous message (the one before this) and follow the skill."
              : "The user ran /reprompt: invoke the reprompt:reprompt skill on the user's message above and follow the skill.",
            OPEN_FLOW,
          ]
        : [
            'The user ran /reprompt iterate: invoke the reprompt:reprompt skill to revise the last optimized prompt with this feedback, then present it again.',
            `<last-optimized>\n${pending?.lastOptimized ?? ''}\n</last-optimized>`,
            `<feedback>\n${pending?.feedback ?? ''}\n</feedback>`,
          ]
  return `<reprompt-route mode="${kind}">\n${body.join('\n')}\n</reprompt-route>`
}

/** The effective settings, appended to the skill's text when it runs. */
export function settingsBlock(s: Settings): string {
  return `<reprompt-settings>${JSON.stringify(s)}</reprompt-settings>`
}

/** Sent once per conversation and again after each compaction. */
export const BOOTSTRAP = [
  "RePrompt is installed: it optimizes the user's prompts with the reprompt:reprompt skill.",
  '- A <reprompt-route> block after a user message means RePrompt routed that message: do what the block says.',
  '- When the user asks in words to optimize, rewrite or improve a prompt, or to prepare a prompt for another AI, use the reprompt:reprompt skill.',
  '- The skill receives its settings in a <reprompt-settings> block. The user changes them with /reprompt; the band above the prompt shows the Auto and Direct toggles.',
  '- Never rewrite a message that answers a question already in progress.',
].join('\n')

import type { Settings } from './config'

import type { Decision, RouteKind } from '../types'

export type { Decision, RouteKind }

export type RouteInput = {
  text: string
  command?: { name: string }
  isMeta?: boolean
  turnId?: string
  origin: { kind: string; name?: string }
}

export type RouteEnv = { surfaces: number; isHosted: boolean }

const TYPED = new Set(['composer', 'bridge', 'sdk'])
// A command-shaped first word (/compact, /reprompt:reprompt); a path such as /src/app.ts is a prompt.
const COMMAND = /^\/[\w:-]+(\s|$)/

const skip = (text: string, reason: string): Decision => ({ route: null, reason, text })

/** Whether RePrompt routes a submitted prompt to the skill, and why. */
export function decide(input: RouteInput, s: Settings, env: RouteEnv): Decision {
  const { text, origin } = input

  // A plugin's prompt is never routed, ours included: /reprompt runs the skill through its own command.
  if (!TYPED.has(origin.kind)) return skip(text, `origin:${origin.kind}`)
  if (env.isHosted) return skip(text, 'hosted')
  if (env.surfaces === 0) return skip(text, 'no-surface')
  if (input.isMeta) return skip(text, 'meta')

  const clean = text.replace(/\r/g, '').trim()
  if (input.command || COMMAND.test(clean)) return skip(text, 'command')
  if (clean.startsWith(s.bypass)) {
    const rest = clean.slice(s.bypass.length).trim()
    return skip(rest === '' ? text : rest, 'bypass')
  }
  if (!s.auto) return skip(text, 'auto-off')
  // Typed while Claude works: a correction or an answer that belongs to the running turn.
  if (input.turnId) return skip(text, 'mid-turn')

  const word = clean.toLowerCase().replace(/[.!?…]+$/u, '')
  if (s.skip.some(w => w.toLowerCase() === word)) return skip(text, 'skip-word')
  if (clean.length < s.minLength) return skip(text, 'too-short')
  return { route: 'auto', reason: 'routed:auto', text }
}

const OPEN_FLOW =
  'If the message answers a question RePrompt asked earlier in this conversation, continue that flow instead of starting a new one.'

/** The hidden context that sends a routed prompt to the skill. */
export function routeBlock(): string {
  return [
    '<reprompt-route mode="auto">',
    "RePrompt Auto is on. Before acting on the user's message above, invoke the reprompt:reprompt skill on it and follow the skill.",
    OPEN_FLOW,
    'If the message is not a request (an acknowledgement, an answer to your own question), act on it normally.',
    '</reprompt-route>',
  ].join('\n')
}

/** What /reprompt iterate hands the skill: the last optimized prompt and the feedback on it. */
export function iterateArgs(feedback: string, lastOptimized: string): string {
  return [
    '<reprompt-route mode="iterate">',
    'Revise the last optimized prompt with this feedback, then present it again.',
    '<last-optimized>',
    lastOptimized,
    '</last-optimized>',
    '<feedback>',
    feedback,
    '</feedback>',
    '</reprompt-route>',
  ].join('\n')
}

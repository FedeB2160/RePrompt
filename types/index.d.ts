// RePrompt's state contract. Self-contained on purpose: `claude plugin validate` refuses imports here.
// The hooks modules import these types from '../types'.

export type Mode = 'auto' | 'run' | 'export'

export type Settings = {
  version: 1
  auto: boolean
  direct: boolean
  threshold: number
  rounds: number
  mode: Mode
  target: string | null
  lang: string
  brand: string | null
  mcp: string[]
  minLength: number
  skip: string[]
  bypass: string
  superpowers: boolean
  historySize: number
}

export type Source = 'default' | 'global' | 'project'

export type Loaded = {
  settings: Settings
  sources: { [K in keyof Settings]: Source }
  warnings: string[]
}

export type RouteKind = 'auto' | 'manual' | 'iterate'

/** What a /reprompt command asked for, read by the next prompt it submits. */
export type PendingRoute = { kind: 'manual' | 'iterate'; feedback?: string; lastOptimized?: string; previous?: boolean }

/** `text` is what goes on to the model: the typed text, less a bypass prefix. */
export type Decision = { route: RouteKind | null; reason: string; text: string }

declare module 'claude-code' {
  interface PluginState {
    reprompt: {
      /** The settings as last loaded; null until the session starts. */
      settings: Loaded | null
      /** The last routing decision, for /reprompt diagnose. */
      decision: Decision | null
      /** A /reprompt submission waiting for its own prompt.submit. */
      pending: PendingRoute | null
      /** A /reprompt prompt waiting for the end of the command's turn. */
      outbox: string | null
    }
  }
}

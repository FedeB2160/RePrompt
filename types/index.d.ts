// RePrompt's state contract. Self-contained on purpose: `claude plugin validate` refuses imports here.
// The hooks modules import these types from '../types'.

export type Mode = 'auto' | 'run' | 'export'

export type Lean = 'off' | 'on' | 'max'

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
  hops: number
  lean: Lean
}

export type Source = 'default' | 'global' | 'project'

export type Loaded = {
  settings: Settings
  sources: { [K in keyof Settings]: Source }
  warnings: string[]
}

/** A step of the skill's flow, as the trail tool reports it. */
export type Phase = 'context' | 'questions' | 'writing' | 'confirm'

/** One run's chain of channels, kept by the mod to bound hops and to show them. */
export type Trail = {
  /** Hops allowed this run. */
  limit: number
  /** Channels in order, the main one first. */
  chain: string[]
  /** Why the chain ended, or null while it may go on. */
  stopped: 'budget' | 'no change' | null
  phase: Phase | null
  coverage: number | null
  round: number | null
  /** True once the run was recorded. */
  done: boolean
  /** True after the user typed a new prompt: not shown until the skill reports again. */
  quiet: boolean
  /** Last update, in ms. */
  at: number
}

export type RouteKind = 'auto'

/** `text` is what goes on to the model: the typed text, less a bypass prefix. */
export type Decision = { route: RouteKind | null; reason: string; text: string }

declare module 'claude-code' {
  interface PluginState {
    reprompt: {
      /** The settings as last loaded; null until the session starts. */
      settings: Loaded | null
      /** The last routing decision, for /reprompt diagnose. */
      decision: Decision | null
      /** The current or last run's channel chain; null until a run reports one. */
      trail: Trail | null
    }
  }
}

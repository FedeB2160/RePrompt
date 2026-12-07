import type { EngineInterface } from 'claude-code'

import { engineFiles, resolvePaths } from './config'
import type { Files, Paths } from './config'

let paths: Paths | null = null

/** The engine's files and this session's paths, resolved once per load. */
export async function where($: EngineInterface): Promise<{ files: Files; paths: Paths }> {
  paths ??= await resolvePaths($)
  return { files: engineFiles($), paths }
}

/** Forgets the paths, so a new session resolves its own root. */
export function forgetPaths(): void {
  paths = null
}

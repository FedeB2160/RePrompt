// Test helpers shared by the *.test.ts files; the mod's runtime never imports this file.
import type { Files } from './config'

/** In-memory files: a missing path reads as null, as a missing file does. */
export function memoryFiles(initial: Record<string, string> = {}): Files & { data: Record<string, string> } {
  const data: Record<string, string> = { ...initial }
  return {
    data,
    read: async path => data[path] ?? null,
    write: async (path, text) => {
      data[path] = text
    },
  }
}

import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import { DEFAULTS, loadSettings, saveGlobal } from './config'
import type { Loaded } from './config'
import { where } from './state'
import { isActive, trailText } from './trail'

const settingsAtom = atom({ plugin: 'reprompt', key: 'settings' } as const, null)
const trailAtom = atom({ plugin: 'reprompt', key: 'trail' } as const, null)

type Toggle = 'auto' | 'direct'

const LABEL: Record<Toggle, string> = { auto: 'Auto', direct: 'Direct' }

async function flip($: EngineInterface, key: Toggle): Promise<void> {
  const { files, paths } = await where($)
  let loaded: Loaded
  try {
    // The file, not the last drawing: another session may have changed it since.
    const current = (await loadSettings(files, paths)).settings[key]
    loaded = await saveGlobal(files, paths, { [key]: !current })
  } catch (no) {
    $.ui.toast(`RePrompt: ${no instanceof Error ? no.message : String(no)}`)
    return
  }
  await update($, settingsAtom, () => loaded)
  $.ui.toast(`RePrompt ${LABEL[key]}: ${loaded.settings[key] ? 'ON' : 'OFF'}`)
}

/** The band above the prompt: Auto and Direct toggles, then the run's channel chain; hidden while a survey shows. */
export function registerBand(on: On): void {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const [loaded, t, now] = await Promise.all([read($, settingsAtom), read($, trailAtom), $.clock.now()])
    const s = loaded?.settings ?? DEFAULTS
    const { Box, Button, Text } = $.ui.resolve(e)
    const toggle = (key: Toggle, hotkey: string) => (
      <Button
        key={key}
        hotkey={hotkey}
        label={`${LABEL[key]}: ${s[key] ? 'ON' : 'OFF'}`}
        variant={s[key] ? 'primary' : 'secondary'}
        onPress={() => flip($, key)}
      />
    )

    return (
      <Box>
        <Text dimColor>RePrompt </Text>
        {toggle('auto', 'a')}
        <Text> </Text>
        {toggle('direct', 'd')}
        {t && isActive(t, now) ? (
          <Text dimColor wrap="truncate-end">
            {`  ${trailText(t)}`}
          </Text>
        ) : null}
      </Box>
    )
  })
}

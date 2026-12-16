import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const DEFAULT_INWORLD_VOICE_ID = 'Xinyi'

export function parseEnvAssignment(text, name) {
  for (const rawLine of String(text).split(/\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const body = line.startsWith('export ') ? line.slice(7).trim() : line
    const splitAt = body.indexOf('=')
    if (splitAt < 0 || body.slice(0, splitAt).trim() !== name) continue
    let value = body.slice(splitAt + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))
    ) value = value.slice(1, -1)
    return value
  }
  return ''
}

function loadInworldSetting(name, {
  env = process.env,
  envPath = join(homedir(), '.dsh', '.env'),
  readFile = readFileSync,
} = {}) {
  const fromEnv = env[name]?.trim()
  if (fromEnv) return fromEnv
  try {
    return parseEnvAssignment(readFile(envPath, 'utf8'), name).trim()
  } catch {
    return ''
  }
}

export function loadInworldApiKey(options) {
  return loadInworldSetting('INWORLD_API_KEY', options)
}

export function loadInworldVoiceId(options) {
  return loadInworldSetting('INWORLD_VOICE_ID', options) || DEFAULT_INWORLD_VOICE_ID
}

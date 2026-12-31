import type { ThemePreference } from '@shared/types'

export type ResolvedTheme = 'dark' | 'light'

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (preference === 'system') {
    return systemPrefersDark ? 'dark' : 'light'
  }
  return preference
}

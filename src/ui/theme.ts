export type ThemePreference = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'sixth-sense-theme';
const LEGACY_STORAGE_KEY = 'scenario-checker-theme';

export function readStoredTheme(): ThemePreference {
  const stored = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  return 'system';
}

export function systemPrefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference === 'system') return systemPrefersDark() ? 'dark' : 'light';
  return preference;
}

export function applyTheme(preference: ThemePreference): 'light' | 'dark' {
  const resolved = resolveTheme(preference);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
  return resolved;
}

export function storeTheme(preference: ThemePreference): void {
  localStorage.setItem(STORAGE_KEY, preference);
}

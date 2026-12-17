import type { ThemeId } from './types';

/**
 * Personal themes. A theme is a general customisation — today it picks the feedback sounds
 * (see sounds.ts), later it may change more. Named by emoji only. Every user gets a random
 * theme on install (see background.ts), so people working side by side differ.
 */
export const THEMES: Array<{ id: ThemeId; label: string }> = [
  { id: 'music', label: '🎵' },
  { id: 'bike', label: '🚲' },
  { id: 'cow', label: '🐄' },
  { id: 'alien', label: '👾' },
  { id: 'clown', label: '🤡' },
  { id: 'frog', label: '🐸' },
  { id: 'rocket', label: '🚀' },
  { id: 'robot', label: '🤖' },
  { id: 'fanfare', label: '🎺' },
  { id: 'drop', label: '💧' },
];

export const DEFAULT_THEME: ThemeId = 'music';

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

export function randomTheme(): ThemeId {
  return THEMES[Math.floor(Math.random() * THEMES.length)].id;
}

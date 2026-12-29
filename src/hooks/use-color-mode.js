import { useCallback, useSyncExternalStore } from 'react'

// Light / dark / auto theme, replacing CoreUI's useColorModes.
// Puts .dark on <html> for shadcn/Tailwind. The storage key is the one the old CoreUI
// template used, so users keep their saved choice.
const STORAGE_KEY = 'coreui-free-react-admin-template-theme'
const MODES = ['light', 'dark', 'auto']

const media = () =>
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null

const readMode = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return MODES.includes(saved) ? saved : 'light'
  } catch {
    return 'light'
  }
}

const apply = (mode) => {
  const dark = mode === 'dark' || (mode === 'auto' && media()?.matches)
  const root = document.documentElement
  root.classList.toggle('dark', Boolean(dark))
  root.style.colorScheme = dark ? 'dark' : 'light'
}

const listeners = new Set()
let current = typeof window !== 'undefined' ? readMode() : 'light'

const setMode = (mode) => {
  if (!MODES.includes(mode)) return
  current = mode
  try {
    localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    // storage unavailable: the choice lasts for this page only
  }
  apply(mode)
  listeners.forEach((l) => l())
}

if (typeof window !== 'undefined') {
  apply(current)
  // "auto" follows the OS setting while the page is open
  media()?.addEventListener?.('change', () => current === 'auto' && apply('auto'))
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useColorMode() {
  const colorMode = useSyncExternalStore(subscribe, () => current)
  const setColorMode = useCallback((mode) => setMode(mode), [])
  return { colorMode, setColorMode }
}

// Resolved theme ("light" | "dark"), e.g. for libraries that need it explicitly
export const resolvedTheme = () =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light'

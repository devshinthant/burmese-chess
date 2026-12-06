import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

/** Same key as the inline script in index.html, which applies the theme before first paint. */
const KEY = 'bcc.theme'
const listeners = new Set<() => void>()

const systemTheme = (): Theme => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

function stored(): Theme | null {
  try {
    const t = localStorage.getItem(KEY)
    return t === 'light' || t === 'dark' ? t : null
  } catch {
    return null
  }
}

let current: Theme = typeof window === 'undefined' ? 'light' : (stored() ?? systemTheme())

function apply(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#09090b' : '#ffffff')
}

/** Chosen explicitly; until then the app follows the device setting. */
export function setTheme(theme: Theme): void {
  current = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Not persisting is fine.
  }
  apply(theme)
  listeners.forEach((l) => l())
}

if (typeof window !== 'undefined') {
  apply(current)
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (stored()) return
    current = systemTheme()
    apply(current)
    listeners.forEach((l) => l())
  })
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}

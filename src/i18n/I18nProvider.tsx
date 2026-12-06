import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { DEFAULT_LANG, LANGS, type Lang } from './index'

const STORAGE_KEY = 'bcc.lang'

function initialLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (LANGS.includes(stored as Lang)) return stored as Lang
  } catch {
    // Storage can be unavailable (private mode); use the default.
  }
  return DEFAULT_LANG
}

const LangContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void } | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Not persisting is fine.
    }
  }, [lang])

  return <LangContext value={{ lang, setLang }}>{children}</LangContext>
}

export function useLang() {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useLang must be used inside <I18nProvider>')
  return ctx
}

import { translate } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { setTheme, useTheme } from '../lib/theme'
import { button } from './ui/button'

const icon = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', className: 'size-[18px]', 'aria-hidden': true } as const

export function ThemeSwitch() {
  const { lang } = useLang()
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = translate(next === 'dark' ? 'theme.toDark' : 'theme.toLight', lang).text
  return (
    <button type="button" onClick={() => setTheme(next)} aria-label={label} title={label} className={button({ variant: 'ghost', size: 'icon' })}>
      {theme === 'dark' ? (
        <svg {...icon}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg {...icon}>
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
        </svg>
      )}
    </button>
  )
}

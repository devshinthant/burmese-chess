import { NavLink, Link } from 'react-router'
import type { MessageKey } from '../i18n'
import { T } from '../i18n/T'
import { LanguageSwitch } from './LanguageSwitch'
import { Logo } from './Logo'
import { ThemeSwitch } from './ThemeSwitch'

const NAV: { to: string; label: MessageKey }[] = [
  { to: '/analyse', label: 'nav.analyse' },
  { to: '/play', label: 'nav.play' },
  { to: '/lessons', label: 'nav.lessons' },
  { to: '/graph', label: 'nav.graph' },
]

const navClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex h-9 shrink-0 items-center rounded-md px-3 text-sm font-medium transition-colors ${
    isActive ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
  }`

/** Sticky top bar: logo and name, section links, language switch. On phones the links scroll below. */
export function SiteHeader({ wide = false }: { wide?: boolean }) {
  const width = wide ? 'max-w-7xl' : 'max-w-5xl'
  return (
    <header className="sticky top-0 z-30 mb-6 border-b border-border bg-background/90 backdrop-blur md:mb-8">
      <div className={`mx-auto flex h-16 w-full items-center gap-4 px-4 sm:px-6 lg:px-8 ${width}`}>
        <Link to="/" className="flex min-w-0 items-center gap-2.5 rounded-md">
          <Logo className="size-8 shrink-0" />
          <span className="truncate font-semibold text-foreground">
            <T k="app.title" />
          </span>
        </Link>
        <nav className="ml-2 hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={navClass}>
              <T k={n.label} />
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeSwitch />
          <LanguageSwitch />
        </div>
      </div>
      <nav className={`mx-auto flex w-full gap-1 overflow-x-auto px-4 pb-2 sm:px-6 md:hidden ${width}`}>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className={navClass}>
            <T k={n.label} />
          </NavLink>
        ))}
      </nav>
    </header>
  )
}

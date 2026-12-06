import { Link } from 'react-router'
import { T } from '../i18n/T'
import { LanguageSwitch } from './LanguageSwitch'
import { Logo } from './Logo'

/** Acheik band, logo + name (links home) and the language switch. */
export function SiteHeader({ wide = false }: { wide?: boolean }) {
  return (
    <>
      <div className="acheik h-2.5" aria-hidden="true" />
      <header
        className={`mx-auto flex w-full items-center justify-between gap-3 px-4 py-4 sm:px-6 md:py-5 lg:px-8 ${
          wide ? 'max-w-7xl' : 'max-w-5xl'
        }`}
      >
        <Link to="/" className="flex min-w-0 items-center gap-3 rounded-full">
          <Logo className="size-10 shrink-0 md:size-12" />
          <span className="text-base font-bold text-lacquer md:text-lg">
            <T k="app.title" />
          </span>
        </Link>
        <LanguageSwitch />
      </header>
    </>
  )
}

import { useState, type FormEvent } from 'react'
import { term, translate, type Lang, type MessageKey } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { Rendered, T } from '../../i18n/T'
import { findChessComGame, recentChessComGames } from '../../lib/import/chesscom'
import { fetchLichessGame, recentLichessGames } from '../../lib/import/lichess'
import { parseGameLink } from '../../lib/import/links'
import { ImportError, type ImportedGame, type Site } from '../../lib/import/types'
import { updateSettings, useSettings } from '../../lib/settings'
import { button } from '../ui/button'
import { CARD } from '../ui/card'
import { HistoryIcon, LinkIcon } from '../icons'

const SITE_LABEL: Record<Site, string> = { 'chess.com': 'Chess.com', lichess: 'Lichess' }

function errorKey(e: unknown): MessageKey {
  return `import.error.${e instanceof ImportError ? e.code : 'network'}`
}

const card = `${CARD} p-6`
const input =
  'h-11 w-full rounded-md border border-border bg-background px-3 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40'

function ErrorText({ k }: { k: MessageKey | null }) {
  if (!k) return null
  return (
    <p role="alert" className="mt-2 text-sm font-medium text-destructive">
      <T k={k} />
    </p>
  )
}

/** Paste a link. Lichess links load directly; Chess.com links also need one player's username. */
function LinkImport({ onGame }: { onGame: (g: ImportedGame) => void }) {
  const { lang } = useLang()
  const settings = useSettings()
  const [link, setLink] = useState('')
  const [username, setUsername] = useState(settings.chessComUsername)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const parsed = parseGameLink(link)
  const needsUsername = parsed?.site === 'chess.com'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!parsed) return setError('import.error.notALink')
    if (needsUsername && !username.trim()) return setError('import.error.needUsername')
    setBusy(true)
    try {
      if (parsed.site === 'lichess') onGame(await fetchLichessGame(parsed.id))
      else {
        const game = await findChessComGame(parsed.id, username)
        updateSettings({ chessComUsername: username.trim() })
        onGame(game)
      }
    } catch (err) {
      setError(errorKey(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className={card}
      onSubmit={submit}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-muted text-foreground">
          <LinkIcon className="size-5" />
        </span>
        <div className="min-w-0">
          <label htmlFor="game-link" className="text-lg font-bold text-foreground">
            <T k="import.linkTitle" />
          </label>
          <p className="mt-0.5 text-sm text-muted-foreground">
            <T k="import.linkHelp" />
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          id="game-link"
          type="url"
          inputMode="url"
          value={link}
          onChange={(e) => {
            setLink(e.target.value)
            setError(null)
          }}
          placeholder="https://www.chess.com/game/live/…"
          className={`${input} h-12 text-base`}
        />
        <button type="submit" disabled={busy} className={`${button({ size: 'lg' })} h-12 font-semibold`}>
          {busy ? translate('import.loading', lang).text : translate('analyse.start', lang).text}
          {!busy && <span aria-hidden="true">→</span>}
        </button>
      </div>
      {needsUsername && (
        <div className="mt-4 rounded-lg border border-border bg-background/70 p-3">
          <label htmlFor="link-username" className="text-sm font-medium text-foreground">
            <T k="import.usernameForLink" />
          </label>
          <input
            id="link-username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={`${input} mt-1`}
          />
          <p className="mt-1 text-sm text-muted-foreground">
            <T k="import.usernameForLinkHelp" />
          </p>
        </div>
      )}
      <ErrorText k={error} />
    </form>
  )
}

/** Type a username, see recent games, tap one. */
function RecentGames({ onGame }: { onGame: (g: ImportedGame) => void }) {
  const { lang } = useLang()
  const settings = useSettings()
  const site = settings.importSite
  const saved = site === 'chess.com' ? settings.chessComUsername : settings.lichessUsername
  const [username, setUsername] = useState(saved)
  const [games, setGames] = useState<ImportedGame[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)

  const switchSite = (next: Site) => {
    updateSettings({ importSite: next })
    setUsername(next === 'chess.com' ? settings.chessComUsername : settings.lichessUsername)
    setGames(null)
    setError(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const list = site === 'chess.com' ? await recentChessComGames(username) : await recentLichessGames(username)
      updateSettings(site === 'chess.com' ? { chessComUsername: username.trim() } : { lichessUsername: username.trim() })
      setGames(list)
    } catch (err) {
      setGames(null)
      setError(errorKey(err))
    } finally {
      setBusy(false)
    }
  }

  const date = new Intl.DateTimeFormat(lang === 'my' ? 'my-MM' : 'en-GB', { dateStyle: 'medium' })
  const me = username.trim().toLowerCase()

  return (
    <div className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-foreground">
          <HistoryIcon className="size-5 text-primary" />
          <T k="import.recentTitle" />
        </h2>
        <div role="group" className="inline-flex h-10 items-center rounded-lg bg-muted p-1">
          {(['chess.com', 'lichess'] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={site === s}
              onClick={() => switchSite(s)}
              className={`h-8 rounded-md px-3 text-sm font-medium ${site === s ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {SITE_LABEL[s]}
            </button>
          ))}
        </div>
      </div>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          aria-label={translate('import.username', lang).text}
          placeholder={translate('import.username', lang).text}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={input}
        />
        <button type="submit" disabled={busy || !username.trim()} className={`${button({ variant: 'outline' })} h-11`}>
          {busy ? translate('import.loading', lang).text : translate('import.showGames', lang).text}
        </button>
      </form>
      <ErrorText k={error} />
      {games && games.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          <T k="import.noGames" />
        </p>
      )}
      {games && games.length > 0 && (
        <ul className="mt-4 space-y-2">
          {games.map((g) => {
            const iAmWhite = g.white.toLowerCase() === me
            const iAmBlack = g.black.toLowerCase() === me
            const outcome: Outcome =
              g.result === '½-½' ? 'drawn' : (iAmWhite && g.result === '1-0') || (iAmBlack && g.result === '0-1') ? 'won' : 'lost'
            const color = OUTCOME_COLOR[outcome]
            return (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => onGame(g)}
                  className="flex min-h-16 w-full items-center gap-3 rounded-lg border border-border bg-background px-3 py-2 text-left transition-colors hover:bg-muted/60"
                >
                  <span
                    className="grid min-w-14 shrink-0 place-items-center rounded-lg px-2 py-1 text-xs font-bold"
                    style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
                  >
                    <Rendered t={outcomeLabel(outcome, lang)} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm text-foreground" lang="en">
                      <span className="size-2.5 shrink-0 rounded-full bg-white ring-1 ring-zinc-400" aria-hidden="true" />
                      <span className={`truncate ${iAmWhite ? 'font-bold' : ''}`}>{g.white}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-sm text-foreground" lang="en">
                      <span className="size-2.5 shrink-0 rounded-full bg-zinc-900 ring-1 ring-zinc-400" aria-hidden="true" />
                      <span className={`truncate ${iAmBlack ? 'font-bold' : ''}`}>{g.black}</span>
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-right text-xs text-muted-foreground sm:block">
                    <span className="block">{date.format(g.date)}</span>
                    <span className="block capitalize" lang="en">{g.speed}</span>
                  </span>
                  <span aria-hidden="true" className="text-lg text-muted-foreground">›</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

type Outcome = 'won' | 'lost' | 'drawn'
const OUTCOME_COLOR: Record<Outcome, string> = { won: '#059669', lost: '#dc2626', drawn: '#71717a' }

function outcomeLabel(outcome: Outcome, lang: Lang) {
  return outcome === 'drawn' ? term('draw', lang) : translate(outcome === 'won' ? 'import.result.won' : 'import.result.lost', lang)
}

export function ImportPanel({ onGame, pgnInput }: { onGame: (g: ImportedGame) => void; pgnInput: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <LinkImport onGame={onGame} />
      <RecentGames onGame={onGame} />
      <details className={`${card} group`}>
        <summary className="cursor-pointer list-none font-semibold text-muted-foreground hover:text-foreground">
          <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden="true">›</span>
          <T k="import.pgnTitle" />
        </summary>
        <div className="mt-4">{pgnInput}</div>
      </details>
    </div>
  )
}

export { SITE_LABEL }

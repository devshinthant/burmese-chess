import { useState, type FormEvent } from 'react'
import { translate, type MessageKey } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { T } from '../../i18n/T'
import { findChessComGame, recentChessComGames } from '../../lib/import/chesscom'
import { fetchLichessGame, recentLichessGames } from '../../lib/import/lichess'
import { parseGameLink } from '../../lib/import/links'
import { ImportError, type ImportedGame, type Site } from '../../lib/import/types'
import { updateSettings, useSettings } from '../../lib/settings'

const SITE_LABEL: Record<Site, string> = { 'chess.com': 'Chess.com', lichess: 'Lichess' }

function errorKey(e: unknown): MessageKey {
  return `import.error.${e instanceof ImportError ? e.code : 'network'}`
}

const card = 'rounded-2xl bg-white/80 p-5 shadow-sm ring-1 ring-gold-soft md:p-6'
const input = 'min-h-12 w-full rounded-xl bg-paper px-3 text-base ring-1 ring-gold-soft outline-none focus:ring-2 focus:ring-gold'
const primary = 'min-h-12 shrink-0 rounded-full bg-lacquer px-6 font-bold text-paper hover:bg-lacquer-deep disabled:opacity-50'

function ErrorText({ k }: { k: MessageKey | null }) {
  if (!k) return null
  return (
    <p role="alert" className="mt-2 text-sm font-bold text-lacquer">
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
    <form className={card} onSubmit={submit}>
      <label htmlFor="game-link" className="text-lg font-bold text-ink">
        <T k="import.linkTitle" />
      </label>
      <p className="mt-1 text-sm text-ink-soft">
        <T k="import.linkHelp" />
      </p>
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
        className={`${input} mt-3`}
      />
      {needsUsername && (
        <div className="mt-3">
          <label htmlFor="link-username" className="text-sm font-bold text-ink">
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
          <p className="mt-1 text-sm text-ink-soft">
            <T k="import.usernameForLinkHelp" />
          </p>
        </div>
      )}
      <ErrorText k={error} />
      <button type="submit" disabled={busy} className={`${primary} mt-4`}>
        {busy ? translate('import.loading', lang).text : translate('analyse.start', lang).text}
      </button>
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
      <h2 className="text-lg font-bold text-ink">
        <T k="import.recentTitle" />
      </h2>
      <div role="group" className="mt-3 inline-flex rounded-full bg-paper-deep p-1 ring-1 ring-gold-soft">
        {(['chess.com', 'lichess'] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={site === s}
            onClick={() => switchSite(s)}
            className={`min-h-10 rounded-full px-4 text-sm ${site === s ? 'bg-lacquer text-paper' : 'text-ink-soft'}`}
          >
            {SITE_LABEL[s]}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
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
        <button type="submit" disabled={busy || !username.trim()} className={primary}>
          {busy ? translate('import.loading', lang).text : translate('import.showGames', lang).text}
        </button>
      </form>
      <ErrorText k={error} />
      {games && games.length === 0 && (
        <p className="mt-3 text-sm text-ink-soft">
          <T k="import.noGames" />
        </p>
      )}
      {games && games.length > 0 && (
        <ul className="mt-3 divide-y divide-gold-soft/70 overflow-hidden rounded-xl ring-1 ring-gold-soft">
          {games.map((g) => {
            const iAmWhite = g.white.toLowerCase() === me
            const won = (iAmWhite && g.result === '1-0') || (!iAmWhite && g.result === '0-1')
            const lost = (iAmWhite && g.result === '0-1') || (!iAmWhite && g.result === '1-0')
            return (
              <li key={g.id}>
                <button type="button" onClick={() => onGame(g)} className="flex min-h-14 w-full items-center gap-3 bg-paper/60 px-3 py-2 text-left hover:bg-paper-deep">
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-full font-mono text-sm font-bold text-paper ${
                      won ? 'bg-jade' : lost ? 'bg-lacquer' : 'bg-ink-soft'
                    }`}
                  >
                    {g.result === '½-½' ? '½' : won ? '1' : '0'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-ink" lang="en">
                      {g.white} – {g.black}
                    </span>
                    <span className="block text-sm text-ink-soft">
                      {date.format(g.date)} · <span lang="en">{g.speed}</span>
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-ink-soft">›</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function ImportPanel({ onGame, pgnInput }: { onGame: (g: ImportedGame) => void; pgnInput: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <LinkImport onGame={onGame} />
      <RecentGames onGame={onGame} />
      <details className={`${card} group`}>
        <summary className="cursor-pointer list-none text-lg font-bold text-ink">
          <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden="true">›</span>
          <T k="import.pgnTitle" />
        </summary>
        <div className="mt-4">{pgnInput}</div>
      </details>
    </div>
  )
}

export { SITE_LABEL }

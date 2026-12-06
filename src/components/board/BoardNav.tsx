import { useEffect } from 'react'
import { translate } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { button } from '../ui/button'

interface Props {
  index: number
  max: number
  onChange: (index: number) => void
  onFlip: () => void
}

/** First / previous / next / last / flip, with arrow-key support. */
export function BoardNav({ index, max, onChange, onFlip }: Props) {
  const { lang } = useLang()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return
      if (e.key === 'ArrowLeft') onChange(Math.max(0, index - 1))
      else if (e.key === 'ArrowRight') onChange(Math.min(max, index + 1))
      else if (e.key === 'Home') onChange(0)
      else if (e.key === 'End') onChange(max)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, max, onChange])

  const btn = `${button({ variant: 'outline' })} flex-1 text-base`
  return (
    <div className="mt-3 flex gap-2">
      <button type="button" className={btn} disabled={index === 0} onClick={() => onChange(0)} aria-label={translate('board.first', lang).text}>⏮</button>
      <button type="button" className={btn} disabled={index === 0} onClick={() => onChange(index - 1)} aria-label={translate('board.previous', lang).text}>◀</button>
      <button type="button" className={btn} disabled={index === max} onClick={() => onChange(index + 1)} aria-label={translate('board.next', lang).text}>▶</button>
      <button type="button" className={btn} disabled={index === max} onClick={() => onChange(max)} aria-label={translate('board.last', lang).text}>⏭</button>
      <button type="button" className={btn} onClick={onFlip} aria-label={translate('board.flip', lang).text}>⇅</button>
    </div>
  )
}

import { T } from '../i18n/T'

export function SiteFooter() {
  return (
    <footer className="border-t border-gold-soft bg-paper-deep/60">
      <p className="mx-auto max-w-5xl px-4 py-5 text-sm text-ink-soft sm:px-6 lg:px-8">
        <T k="footer.reviewNote" />
      </p>
    </footer>
  )
}

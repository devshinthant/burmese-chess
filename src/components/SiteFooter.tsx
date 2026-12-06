import { T } from '../i18n/T'

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <p className="mx-auto max-w-5xl px-4 py-6 text-sm text-muted-foreground sm:px-6 lg:px-8">
        <T k="footer.reviewNote" />
      </p>
    </footer>
  )
}

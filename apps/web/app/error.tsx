'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  const turkish = typeof document !== 'undefined' && document.documentElement.lang === 'tr'
  return <section className="shell page-section prose-page">
    <h1>{turkish ? 'Sayfa geçici olarak kullanılamıyor.' : 'This page is temporarily unavailable.'}</h1>
    <button type="button" onClick={reset} className="button">{turkish ? 'Tekrar dene' : 'Try again'}</button>
  </section>
}

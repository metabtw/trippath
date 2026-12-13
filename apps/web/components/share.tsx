'use client'

import { useState } from 'react'
import { Share2 } from 'lucide-react'

export function Share({ path, label, copied, linkLabel }: { path: string; label: string; copied: string; linkLabel: string }) {
  const [status, setStatus] = useState<'ready' | 'copied' | 'manual'>('ready')
  const [url, setUrl] = useState('')
  async function share() {
    const link = new URL(path, window.location.origin).href
    if (navigator.share) {
      try {
        await navigator.share({ url: link })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(link)
        setStatus('copied')
        return
      } catch {
        // Reveal a selectable link when clipboard permission is unavailable.
      }
    }
    setUrl(link)
    setStatus('manual')
  }
  return <div className="share">
    <button className="button button-outline" type="button" onClick={share}>
      <Share2 size={17} aria-hidden /><span aria-live="polite">{status === 'copied' ? copied : label}</span>
    </button>
    {status === 'manual' && <input className="share-url" aria-label={linkLabel} value={url} readOnly onFocus={event => event.currentTarget.select()} />}
  </div>
}

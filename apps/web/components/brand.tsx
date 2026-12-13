import Link from 'next/link'
import { Compass } from 'lucide-react'
import { brand } from '@trippath/config'

export function Brand({ light = false }: { light?: boolean }) {
  return <Link href="/" className={light ? 'brand brand-light' : 'brand'}>
    <span className="brand-mark"><Compass size={22} strokeWidth={2.15} aria-hidden /></span>
    <span>{brand.name}</span>
  </Link>
}

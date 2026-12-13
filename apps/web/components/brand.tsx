import Link from 'next/link'
import Image from 'next/image'
import logo from '../../../packages/config/assets/icon.png'
import { brand } from '@trippath/config'

export function Brand({ light = false }: { light?: boolean }) {
  return <Link href="/" className={light ? 'brand brand-light' : 'brand'}>
    <Image className="brand-mark" src={logo} width={39} height={39} alt="" />
    <span>{brand.name}</span>
  </Link>
}

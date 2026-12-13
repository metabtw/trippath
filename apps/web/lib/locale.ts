import { cookies } from 'next/headers'
import { messages, type Locale } from '@trippath/localization'

export async function language(): Promise<Locale> {
  return (await cookies()).get('trippath-language')?.value === 'tr' ? 'tr' : 'en'
}

export async function vocabulary() {
  const locale = await language()
  return {
    locale,
    text: messages[locale],
    copy: (english: string, turkish: string) => locale === 'tr' ? turkish : english,
  }
}

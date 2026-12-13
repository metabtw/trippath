import { BadRequestException, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { slugify } from '@trippath/validation'

export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  throw new BadRequestException(result.error.issues.map(issue =>
    issue.path.join('.') ? issue.path.join('.') + ' — ' + issue.message : issue.message
  ).join(' | '))
}

export function tripId(slug: string) {
  const result = z.uuid().safeParse(slug.slice(-36))
  if (!result.success) throw new NotFoundException()
  return result.data
}

export function tripSlug(title: string, id: string) {
  const prefix = Array.from(slugify(title)).slice(0, 70).join('').replace(/-$/, '')
  return prefix ? prefix + '-' + id : id
}

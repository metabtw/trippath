import { createParamDecorator, type ExecutionContext, type CanActivate, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { z } from 'zod'

interface AuthRequest {
  headers: { authorization?: string }
  userId: string
}

const verifiedUser = z.object({
  id: z.uuid(),
  email_confirmed_at: z.string().min(1),
  is_anonymous: z.boolean().optional(),
})

export const UserId = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest<AuthRequest>().userId,
)

@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>()
    const token = request.headers.authorization?.match(/^Bearer ([^ ]+)$/i)?.[1]
    if (!token || token.length > 8192) throw new UnauthorizedException()
    const url = process.env.SUPABASE_URL
    const key = process.env.SUPABASE_PUBLISHABLE_KEY
    if (!url || !key) throw new ServiceUnavailableException('Authentication is unavailable')
    const response = await fetch(url.replace(/\/$/, '') + '/auth/v1/user', {
      headers: { apikey: key, Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(4500),
    }).catch(() => { throw new ServiceUnavailableException('Authentication is unavailable') })
    if (response.status === 401 || response.status === 403) throw new UnauthorizedException()
    if (!response.ok) throw new ServiceUnavailableException('Authentication is unavailable')
    const user = verifiedUser.safeParse(await response.json().catch(() => null))
    if (!user.success || user.data.is_anonymous) throw new UnauthorizedException('Verify your email to continue')
    request.userId = user.data.id
    return true
  }
}

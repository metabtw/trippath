import { Catch, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import type { HttpAdapterHost } from '@nestjs/core'
import { DrizzleQueryError } from 'drizzle-orm'

@Catch(DrizzleQueryError)
export class DatabaseErrors implements ExceptionFilter<DrizzleQueryError> {
  private readonly logger = new Logger(DatabaseErrors.name)

  constructor(private readonly adapter: HttpAdapterHost) {}

  catch(exception: DrizzleQueryError, host: ArgumentsHost) {
    const cause = exception.cause
    const state = cause && 'code' in cause && typeof cause.code === 'string' && /^[A-Z0-9]{5}$/.test(cause.code) ? cause.code : 'unknown'
    this.logger.error('Database operation failed (SQLSTATE ' + state + ')')
    this.adapter.httpAdapter.reply(host.switchToHttp().getResponse(), {
      statusCode: 500,
      message: 'Internal server error',
    }, 500)
  }
}

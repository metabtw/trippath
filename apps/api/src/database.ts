import { Injectable, type OnApplicationShutdown } from '@nestjs/common'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

@Injectable()
export class Database implements OnApplicationShutdown {
  private readonly pool: Pool
  readonly db: ReturnType<typeof drizzle>

  constructor() {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL is required')
    this.pool = new Pool({ connectionString: url, connectionTimeoutMillis: 5000, statement_timeout: 5000 })
    this.db = drizzle(this.pool)
  }

  async onApplicationShutdown() {
    await this.pool.end()
  }
}

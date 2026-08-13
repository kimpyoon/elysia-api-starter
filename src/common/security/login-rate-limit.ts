import { lt, sql } from 'drizzle-orm'
import { db } from '../db/client'
import { loginRateLimits } from '../db/schema'
import { AppError } from '../errors'

export interface LoginRateLimiter {
  check(email: string): Promise<void>
}

export class DrizzleLoginRateLimiter implements LoginRateLimiter {
  constructor(private readonly accountLimit = 10, private readonly globalLimit = 100, private readonly windowMs = 60_000) {}

  async check(email: string): Promise<void> {
    const now = new Date()
    const resetsAt = new Date(now.getTime() + this.windowMs)
    await db.transaction(async transaction => {
      await transaction.delete(loginRateLimits).where(lt(loginRateLimits.resetsAt, now))
      await this.consume(transaction, 'global', this.globalLimit, resetsAt)
      await this.consume(transaction, `account:${email.trim().toLowerCase()}`, this.accountLimit, resetsAt)
    })
  }

  private async consume(transaction: Parameters<Parameters<typeof db.transaction>[0]>[0], key: string, limit: number, resetsAt: Date): Promise<void> {
    const [window] = await transaction.insert(loginRateLimits).values({ key, count: 1, resetsAt })
      .onConflictDoUpdate({ target: loginRateLimits.key, set: { count: sql`${loginRateLimits.count} + 1` } })
      .returning({ count: loginRateLimits.count })
    if (window.count > limit) throw new AppError('RATE_LIMITED', 'Too many login attempts', 429)
  }
}

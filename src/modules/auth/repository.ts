import { and, eq, gt, isNull } from 'drizzle-orm'
import { db } from '../../common/db/client'
import { refreshTokens, roles, roleScopes, userRoles, users } from '../../common/db/schema'
import type { AuthRepository, RefreshTokenRecord } from './service'

export class DrizzleAuthRepository implements AuthRepository {
  async findUserByEmail(email: string) {
    return (await db.select({ id: users.id, email: users.email, passwordHash: users.passwordHash }).from(users).where(eq(users.email, email)).limit(1))[0]
  }

  async findScopesByUserId(userId: string) {
    const matches = await db.selectDistinct({ scope: roleScopes.scope })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .innerJoin(roleScopes, eq(roles.id, roleScopes.roleId))
      .where(eq(userRoles.userId, userId))
    return matches.map(({ scope }) => scope)
  }

  async insertRefreshToken(token: RefreshTokenRecord) {
    await db.insert(refreshTokens).values(token)
  }

  async rotateRefreshToken(tokenHash: string, replacementHash: string, replacementExpiresAt: Date, now: Date) {
    return db.transaction(async transaction => {
      const current = (await transaction.update(refreshTokens)
        .set({ revokedAt: now })
        .where(and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.revokedAt), gt(refreshTokens.expiresAt, now)))
        .returning())[0]
      if (!current) return undefined
      await transaction.insert(refreshTokens).values({ tokenHash: replacementHash, userId: current.userId, expiresAt: replacementExpiresAt, revokedAt: null })
      return current
    })
  }

  async revokeRefreshToken(tokenHash: string, now: Date) {
    await db.update(refreshTokens).set({ revokedAt: now }).where(eq(refreshTokens.tokenHash, tokenHash))
  }
}

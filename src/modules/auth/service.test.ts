import { describe, expect, it } from 'bun:test'
import { AuthService, type AuthRepository, type RefreshTokenRecord, type UserWithPassword } from './service'

class TestAuthRepository implements AuthRepository {
  tokens = new Map<string, RefreshTokenRecord>()
  user?: UserWithPassword
  scopes: string[] = []

  async findUserByEmail(email: string) {
    return this.user?.email === email ? this.user : undefined
  }

  async findScopesByUserId() { return this.scopes }

  async insertRefreshToken(token: RefreshTokenRecord) {
    this.tokens.set(token.tokenHash, token)
  }

  async rotateRefreshToken(tokenHash: string, replacementHash: string, replacementExpiresAt: Date, now: Date) {
    const token = this.tokens.get(tokenHash)
    if (!token || token.revokedAt || token.expiresAt <= now) return undefined
    token.revokedAt = now
    this.tokens.set(replacementHash, { tokenHash: replacementHash, userId: token.userId, expiresAt: replacementExpiresAt, revokedAt: null })
    return token
  }

  async revokeRefreshToken(tokenHash: string, now: Date) {
    const token = this.tokens.get(tokenHash)
    if (token) token.revokedAt = now
  }
}

describe('API AuthService', () => {
  it('authenticates only a password stored in the user repository', async () => {
    const repository = new TestAuthRepository()
    repository.user = {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'member@example.com',
      passwordHash: await Bun.password.hash('a-secure-password')
    }
    const service = new AuthService(repository)

    expect(await service.authenticate('member@example.com', 'a-secure-password')).toEqual({
      id: repository.user.id,
      email: repository.user.email
    })
    expect(await service.authenticate('member@example.com', 'wrong-password')).toBeUndefined()
  })

  it('loads JWT scopes from role assignments in the repository', async () => {
    const repository = new TestAuthRepository()
    repository.scopes = ['orders:read', 'orders:write']
    const service = new AuthService(repository)

    expect(await service.getScopes('user-1')).toEqual(repository.scopes)
  })

  it('rotates refresh tokens through a shared repository', async () => {
    const repository = new TestAuthRepository()
    const firstInstance = new AuthService(repository)
    const secondInstance = new AuthService(repository)
    const original = await firstInstance.issueRefreshToken('00000000-0000-0000-0000-000000000001')

    const rotated = await secondInstance.rotateRefreshToken(original)

    expect(rotated.refreshToken).not.toBe(original)
    await expect(firstInstance.rotateRefreshToken(original)).rejects.toThrow('Invalid refresh token')
  })

  it('revokes a refresh token through the shared repository', async () => {
    const repository = new TestAuthRepository()
    const firstInstance = new AuthService(repository)
    const secondInstance = new AuthService(repository)
    const token = await firstInstance.issueRefreshToken('00000000-0000-0000-0000-000000000001')

    await secondInstance.revokeRefreshToken(token)

    await expect(firstInstance.rotateRefreshToken(token)).rejects.toThrow('Invalid refresh token')
  })
})

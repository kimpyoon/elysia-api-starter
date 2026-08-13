import { describe, expect, it } from 'bun:test'
import { Elysia } from 'elysia'
import { AppError, errorPlugin } from '../../common/errors'
import type { LoginRateLimiter } from '../../common/security/login-rate-limit'
import { createAuthModule } from '.'
import { AuthService, type AuthRepository, type RefreshTokenRecord } from './service'

class TestAuthRepository implements AuthRepository {
  async findUserByEmail() { return undefined }
  async findScopesByUserId() { return [] }
  async insertRefreshToken(_token: RefreshTokenRecord) {}
  async rotateRefreshToken() { return undefined }
  async revokeRefreshToken() {}
}

class TestLoginRateLimiter implements LoginRateLimiter {
  attempts = 0
  async check() { if (++this.attempts > 1) throw new AppError('RATE_LIMITED', 'Too many login attempts', 429) }
}

describe('API auth routes', () => {
  it('rate limits login before repeating password verification', async () => {
    const app = new Elysia().use(errorPlugin).use(createAuthModule(new AuthService(new TestAuthRepository()), new TestLoginRateLimiter()))
    const login = () => app.handle(new Request('http://localhost/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'member@example.com', password: 'wrong-password' }) }))

    expect((await login()).status).toBe(401)
    expect((await login()).status).toBe(429)
  })
})

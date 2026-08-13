import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test'
import { pool } from '../common/db/client'
import { runDatabaseMigrations } from '../common/db/migrate'
import { apiKeys } from '../common/db/schema'
import { db } from '../common/db/client'
import { ApiKeyService, hashApiKey } from '../modules/api-key/service'
import { DrizzleApiKeyRepository } from '../modules/api-key/repository'
import { AuthService } from '../modules/auth/service'
import { DrizzleAuthRepository } from '../modules/auth/repository'
import { BootstrapService, DrizzleBootstrapRepository } from '../modules/bootstrap/service'
import { assertDestructiveTestDatabase } from './guard'

assertDestructiveTestDatabase(Bun.env.DATABASE_URL, Bun.env.ALLOW_DESTRUCTIVE_TEST_DB)

describe('API PostgreSQL golden path', () => {
  beforeAll(() => runDatabaseMigrations())
  beforeEach(() => pool.query('TRUNCATE users, roles, api_clients, login_rate_limits CASCADE'))
  afterAll(() => pool.end())

  it('bootstraps scopes and atomically rotates refresh tokens', async () => {
    const bootstrap = new BootstrapService(new DrizzleBootstrapRepository())
    await bootstrap.bootstrap({ email: 'admin@example.com', password: 'secure-password-123', resetPassword: false })
    const first = new AuthService(new DrizzleAuthRepository())
    const user = await first.authenticate('admin@example.com', 'secure-password-123')
    expect(await first.getScopes(user!.id)).toContain('keys:manage')

    const original = await first.issueRefreshToken(user!.id)
    const rotated = await new AuthService(new DrizzleAuthRepository()).rotateRefreshToken(original)
    expect(rotated.refreshToken).not.toBe(original)
    await expect(first.rotateRefreshToken(original)).rejects.toThrow('Invalid refresh token')
  })

  it('stores only API-key digests and rejects revoked keys', async () => {
    const bootstrap = new BootstrapService(new DrizzleBootstrapRepository())
    await bootstrap.bootstrap({ email: 'owner@example.com', password: 'secure-password-123', resetPassword: false })
    const owner = await new AuthService(new DrizzleAuthRepository()).authenticate('owner@example.com', 'secure-password-123')
    await bootstrap.bootstrap({ email: 'other@example.com', password: 'secure-password-123', resetPassword: false })
    const other = await new AuthService(new DrizzleAuthRepository()).authenticate('other@example.com', 'secure-password-123')
    const service = new ApiKeyService(new DrizzleApiKeyRepository())
    const client = await service.createClient(owner!.id, 'Integration client', ['client:read'])
    await expect(service.create(client.id, other!.id, null)).rejects.toThrow('Client not found')
    const created = await service.create(client.id, owner!.id, new Date(Date.now() + 60_000))
    expect(await service.authenticate(created.apiKey)).toEqual({ clientId: client.id, scopes: ['client:read'] })
    const stored = (await db.select().from(apiKeys))[0]
    expect(stored.keyHash).toBe(hashApiKey(created.apiKey))
    expect(stored.keyHash).not.toBe(created.apiKey)
    await expect(service.revoke(created.id, client.id, other!.id)).rejects.toThrow('API key not found')
    expect(await service.authenticate(created.apiKey)).toEqual({ clientId: client.id, scopes: ['client:read'] })
    await service.revoke(created.id, client.id, owner!.id)
    expect(await service.authenticate(created.apiKey)).toBeUndefined()
  })

  it('revokes existing refresh tokens when the bootstrap password is reset', async () => {
    const bootstrap = new BootstrapService(new DrizzleBootstrapRepository())
    const input = { email: 'admin@example.com', password: 'secure-password-123', resetPassword: false }
    await bootstrap.bootstrap(input)
    const auth = new AuthService(new DrizzleAuthRepository())
    const refreshToken = await auth.issueRefreshToken((await auth.authenticate(input.email, input.password))!.id)

    await bootstrap.bootstrap({ ...input, password: 'replacement-password', resetPassword: true })

    await expect(auth.rotateRefreshToken(refreshToken)).rejects.toThrow('Invalid refresh token')
  })

  it('converges when two first-time bootstrap calls race', async () => {
    const service = new BootstrapService(new DrizzleBootstrapRepository())
    const input = { email: 'admin@example.com', password: 'secure-password-123', resetPassword: false }
    const results = await Promise.all([service.bootstrap(input), service.bootstrap(input)])
    expect(results.filter(result => result.userCreated)).toHaveLength(1)
  })
})

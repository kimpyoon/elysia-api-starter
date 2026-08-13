import { describe, expect, it } from 'bun:test'
import { Elysia } from 'elysia'
import { errorPlugin } from '../../common/errors'
import { createApiKeyModule } from '.'
import { ApiKeyService, type ApiKeyRecord, type ApiKeyRepository } from './service'

class TestRepository implements ApiKeyRepository {
  records = new Map<string, ApiKeyRecord>()
  ownerUserId: string | undefined
  async createClient(ownerUserId: string, name: string, scopes: string[]) { return { id: 'client-1', ownerUserId, name, scopes } }
  async insertForOwner(record: ApiKeyRecord, ownerUserId: string) { this.ownerUserId = ownerUserId; this.records.set(record.keyHash, record); return true }
  async findByHash(hash: string) { return this.records.get(hash) }
  async revokeForOwner() { return true }
  async findClientScopes() { return ['client:read'] }
}

describe('API key routes', () => {
  it('requires keys:manage to create a key', async () => {
    const service = new ApiKeyService(new TestRepository())
    const app = new Elysia().use(errorPlugin).use(createApiKeyModule(service, async () => ({ kind: 'user', userId: 'user-1', scopes: [] })))
    const response = await app.handle(new Request('http://localhost/api-keys', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientId: '00000000-0000-0000-0000-000000000001' }) }))
    expect(response.status).toBe(403)
  })

  it('returns client info only for a scoped API-key principal', async () => {
    const service = new ApiKeyService(new TestRepository())
    const app = createApiKeyModule(service, async () => ({ kind: 'client', clientId: 'client-1', scopes: ['client:read'] }))
    const response = await app.handle(new Request('http://localhost/api-keys/client-info'))
    expect(await response.json()).toMatchObject({ data: { clientId: 'client-1' } })
  })

  it('binds key creation to the authenticated user', async () => {
    const repository = new TestRepository()
    const app = createApiKeyModule(new ApiKeyService(repository), async () => ({ kind: 'user', userId: 'owner-1', scopes: ['keys:manage'] }))
    const response = await app.handle(new Request('http://localhost/api-keys', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clientId: '00000000-0000-0000-0000-000000000001' }) }))
    expect(response.status).toBe(201)
    expect(repository.ownerUserId).toBe('owner-1')
  })
})

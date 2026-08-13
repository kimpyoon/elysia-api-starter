import { describe, expect, it } from 'bun:test'
import { ApiKeyService, hashApiKey, type ApiKeyRecord, type ApiKeyRepository } from './service'

class TestRepository implements ApiKeyRepository {
  keys = new Map<string, ApiKeyRecord>()
  async createClient(ownerUserId: string, name: string, scopes: string[]) { return { id: 'client-1', ownerUserId, name, scopes } }
  async insertForOwner(record: ApiKeyRecord, ownerUserId: string) { if (ownerUserId !== 'owner-1') return false; this.keys.set(record.keyHash, record); return true }
  async findByHash(hash: string) { return this.keys.get(hash) }
  async revokeForOwner(id: string, clientId: string, ownerUserId: string, now: Date) { if (ownerUserId !== 'owner-1') return false; for (const key of this.keys.values()) if (key.id === id && key.clientId === clientId) key.revokedAt = now; return true }
  async findClientScopes() { return ['client:read'] }
}

describe('ApiKeyService', () => {
  it('returns plaintext once while storing only its digest', async () => {
    const repository = new TestRepository()
    const service = new ApiKeyService(repository)
    const created = await service.create('client-1', 'owner-1', new Date(Date.now() + 60_000))

    expect(repository.keys.has(created.apiKey)).toBeFalse()
    expect(repository.keys.has(hashApiKey(created.apiKey))).toBeTrue()
    expect(await service.authenticate(created.apiKey)).toEqual({ clientId: 'client-1', scopes: ['client:read'] })
  })

  it('rejects expired and revoked keys', async () => {
    const repository = new TestRepository()
    const service = new ApiKeyService(repository)
    const expired = await service.create('client-1', 'owner-1', new Date(Date.now() - 1))
    expect(await service.authenticate(expired.apiKey)).toBeUndefined()
    const active = await service.create('client-1', 'owner-1', new Date(Date.now() + 60_000))
    await service.revoke(active.id, 'client-1', 'owner-1')
    expect(await service.authenticate(active.apiKey)).toBeUndefined()
  })

  it('rejects cross-owner key management and unknown client scopes', async () => {
    const service = new ApiKeyService(new TestRepository())
    await expect(service.create('client-1', 'other-user', null)).rejects.toThrow('Client not found')
    expect(() => service.createClient('owner-1', 'Client', ['admin:all'])).toThrow('Unsupported client scope')
  })
})

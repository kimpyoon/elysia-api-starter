import { and, eq } from 'drizzle-orm'
import { createHash, randomBytes } from 'node:crypto'
import { db } from '../../common/db/client'
import { apiClients, apiKeys, clientScopes } from '../../common/db/schema'
import type { ApiKeyRecord, ApiKeyRepository } from './service'

export class DrizzleApiKeyRepository implements ApiKeyRepository {
  createClient(ownerUserId: string, name: string, scopes: string[]) {
    return db.transaction(async transaction => {
      const unusedSecretHash = createHash('sha256').update(randomBytes(32)).digest('hex')
      const client = (await transaction.insert(apiClients).values({ ownerUserId, name, clientSecretHash: unusedSecretHash }).returning({ id: apiClients.id, ownerUserId: apiClients.ownerUserId, name: apiClients.name }))[0]
      if (scopes.length) await transaction.insert(clientScopes).values(scopes.map(scope => ({ clientId: client.id, scope }))).onConflictDoNothing()
      return { ...client, scopes }
    })
  }
  async insertForOwner(record: ApiKeyRecord, ownerUserId: string) {
    return db.transaction(async transaction => {
      const client = (await transaction.select({ id: apiClients.id }).from(apiClients).where(and(eq(apiClients.id, record.clientId), eq(apiClients.ownerUserId, ownerUserId))).limit(1))[0]
      if (!client) return false
      await transaction.insert(apiKeys).values(record)
      return true
    })
  }
  async findByHash(hash: string) { return (await db.select().from(apiKeys).where(eq(apiKeys.keyHash, hash)).limit(1))[0] }
  async revokeForOwner(id: string, clientId: string, ownerUserId: string, now: Date) {
    const updated = await db.update(apiKeys).set({ revokedAt: now }).from(apiClients).where(and(eq(apiKeys.id, id), eq(apiKeys.clientId, clientId), eq(apiClients.id, apiKeys.clientId), eq(apiClients.ownerUserId, ownerUserId))).returning({ id: apiKeys.id })
    return updated.length > 0
  }
  async findClientScopes(clientId: string) { return (await db.select({ scope: clientScopes.scope }).from(clientScopes).where(eq(clientScopes.clientId, clientId))).map(({ scope }) => scope) }
}

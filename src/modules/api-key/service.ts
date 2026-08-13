import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { AppError } from '../../common/errors'

export type ApiKeyRecord = { id: string; clientId: string; keyHash: string; expiresAt: Date | null; createdAt: Date; revokedAt: Date | null }
export interface ApiKeyRepository {
  createClient(ownerUserId: string, name: string, scopes: string[]): Promise<{ id: string; ownerUserId: string; name: string; scopes: string[] }>
  insertForOwner(record: ApiKeyRecord, ownerUserId: string): Promise<boolean>
  findByHash(hash: string): Promise<ApiKeyRecord | undefined>
  revokeForOwner(id: string, clientId: string, ownerUserId: string, now: Date): Promise<boolean>
  findClientScopes(clientId: string): Promise<string[]>
}

export const hashApiKey = (key: string) => createHash('sha256').update(key).digest('hex')
export const clientScopeAllowlist = ['client:read'] as const

export class ApiKeyService {
  constructor(private readonly repository: ApiKeyRepository) {}

  createClient(ownerUserId: string, name: string, scopes: string[]) {
    const uniqueScopes = [...new Set(scopes)]
    if (uniqueScopes.some(scope => !clientScopeAllowlist.includes(scope as typeof clientScopeAllowlist[number]))) {
      throw new AppError('INVALID_CLIENT_SCOPE', 'Unsupported client scope', 400)
    }
    return this.repository.createClient(ownerUserId, name.trim(), uniqueScopes)
  }

  async create(clientId: string, ownerUserId: string, expiresAt: Date | null) {
    const apiKey = `ely_${randomBytes(32).toString('base64url')}`
    const record = { id: randomUUID(), clientId, keyHash: hashApiKey(apiKey), expiresAt, createdAt: new Date(), revokedAt: null }
    if (!await this.repository.insertForOwner(record, ownerUserId)) throw new AppError('CLIENT_NOT_FOUND', 'Client not found', 404)
    return { id: record.id, clientId, apiKey, expiresAt }
  }

  async authenticate(apiKey: string) {
    const record = await this.repository.findByHash(hashApiKey(apiKey))
    if (!record || record.revokedAt || record.expiresAt && record.expiresAt <= new Date()) return undefined
    return { clientId: record.clientId, scopes: await this.repository.findClientScopes(record.clientId) }
  }

  async revoke(id: string, clientId: string, ownerUserId: string): Promise<void> {
    if (!await this.repository.revokeForOwner(id, clientId, ownerUserId, new Date())) throw new AppError('API_KEY_NOT_FOUND', 'API key not found', 404)
  }
}

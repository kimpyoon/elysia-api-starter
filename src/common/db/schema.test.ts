import { describe, expect, it } from 'bun:test'
import { getTableConfig } from 'drizzle-orm/pg-core'
import { apiClients, apiKeys, refreshTokens, roleScopes, userRoles } from './schema'

describe('API database schema', () => {
  it('enforces token, client, and role relationships with foreign keys', () => {
    expect(getTableConfig(refreshTokens).foreignKeys.length).toBe(1)
    expect(getTableConfig(apiClients).foreignKeys.length).toBe(1)
    expect(getTableConfig(apiKeys).foreignKeys.length).toBe(1)
    expect(getTableConfig(roleScopes).foreignKeys.length).toBe(1)
    expect(getTableConfig(userRoles).foreignKeys.length).toBe(2)
  })
})

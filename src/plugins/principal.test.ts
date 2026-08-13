import { describe, expect, it } from 'bun:test'
import { resolvePrincipal, requireUserScope, type PrincipalVerifier } from './principal'
import { AppError } from '../common/errors'

describe('API principal', () => {
  it('derives a typed user principal from a verified JWT', async () => {
    const verifier: PrincipalVerifier = { verifyJwt: async () => ({ sub: 'user-1', scopes: ['profile:read'] }), verifyApiKey: async () => undefined }
    expect(await resolvePrincipal('Bearer jwt-token', verifier)).toEqual({ kind: 'user', userId: 'user-1', scopes: ['profile:read'] })
  })

  it('derives a typed client principal from a valid API key', async () => {
    const verifier: PrincipalVerifier = { verifyJwt: async () => false, verifyApiKey: async () => ({ clientId: 'client-1', scopes: ['client:read'] }) }
    expect(await resolvePrincipal('ApiKey plain-key', verifier)).toEqual({ kind: 'client', clientId: 'client-1', scopes: ['client:read'] })
  })

  it('denies user routes when the required scope is absent', () => {
    expect(() => requireUserScope({ kind: 'user', userId: 'user-1', scopes: [] }, 'profile:read')).toThrow(AppError)
  })
})

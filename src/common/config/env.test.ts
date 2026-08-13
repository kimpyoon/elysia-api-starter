import { describe, expect, it } from 'bun:test'
import { loadEnv } from './env'

describe('API environment', () => {
  it('rejects a missing JWT secret', () => {
    expect(() => loadEnv({})).toThrow('JWT_SECRET')
  })

  it('rejects a missing database URL', () => {
    expect(() => loadEnv({ JWT_SECRET: 'test-jwt-secret-that-is-at-least-32-characters' })).toThrow('DATABASE_URL')
  })
})

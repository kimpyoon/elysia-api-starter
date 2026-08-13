import { describe, expect, it } from 'bun:test'
import { loadEnv } from './env'

describe('API environment', () => {
  it('rejects a missing JWT secret', () => {
    expect(() => loadEnv({})).toThrow('JWT_SECRET')
  })
})

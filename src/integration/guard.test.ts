import { describe, expect, it } from 'bun:test'
import { assertDestructiveTestDatabase } from './guard'

describe('integration database guard', () => {
  it('requires an explicit opt-in for a local _test database', () => {
    expect(() => assertDestructiveTestDatabase('postgres://user:pass@localhost/app_test', undefined)).toThrow('ALLOW_DESTRUCTIVE_TEST_DB=1')
    expect(() => assertDestructiveTestDatabase('postgres://user:pass@example.com/app_test', '1')).toThrow('local PostgreSQL')
    expect(() => assertDestructiveTestDatabase('postgres://user:pass@localhost/app', '1')).toThrow('ending in _test')
    expect(() => assertDestructiveTestDatabase('postgres://user:pass@127.0.0.1/app_test', '1')).not.toThrow()
  })
})

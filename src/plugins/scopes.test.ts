import { describe, expect, it } from 'bun:test'
import { AppError } from '../common/errors'
import { requireScope } from './scopes'

describe('API scope guard', () => {
  it('requires the requested scope from verified JWT claims', () => {
    expect(() => requireScope({ sub: 'user-1', scopes: ['user:read'] }, 'user:read')).not.toThrow()
    expect(() => requireScope({ sub: 'user-1', scopes: [] }, 'user:read')).toThrow(AppError)
  })
})

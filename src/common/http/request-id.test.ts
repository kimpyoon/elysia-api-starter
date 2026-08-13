import { describe, expect, it } from 'bun:test'
import { requestId } from './request-id'

describe('requestId', () => {
  it('accepts only a bounded UUID from the client', () => {
    const supplied = '550e8400-e29b-41d4-a716-446655440000'
    expect(requestId(new Request('http://localhost', { headers: { 'x-request-id': supplied } }))).toBe(supplied)
    expect(requestId(new Request('http://localhost', { headers: { 'x-request-id': 'shared-or-unbounded'.repeat(100) } }))).toMatch(/^[0-9a-f-]{36}$/)
  })
})

import { describe, expect, it } from 'bun:test'
import { app } from './app'

describe('API starter', () => {
  it('serves health without a database request', async () => {
    const response = await app.handle(new Request('http://localhost/api/v1/health'))
    expect(response.status).toBe(200)
  })
  it('requires a bearer token', async () => {
    const response = await app.handle(new Request('http://localhost/api/v1/me'))
    expect(response.status).toBe(401)
    const body = await response.json() as { requestId: string }
    expect(response.headers.get('x-request-id')).toBe(body.requestId)
  })
  it('returns 401 when profile credentials are missing', async () => {
    const response = await app.handle(new Request('http://localhost/api/v1/profile'))
    expect(response.status).toBe(401)
  })
  it('returns 403 when a valid user token lacks profile:read', async () => {
    const token = await app.decorator.jwt.sign({ sub: '00000000-0000-0000-0000-000000000001', scopes: [] })
    const response = await app.handle(new Request('http://localhost/api/v1/profile', { headers: { authorization: `Bearer ${token}` } }))
    expect(response.status).toBe(403)
  })
})

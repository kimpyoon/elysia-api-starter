import { describe, expect, it } from 'bun:test'
import { Elysia, t } from 'elysia'
import { errorPlugin } from '.'
import { requestContextPlugin } from '../../plugins/request-context'

describe('global error contract', () => {
  it('formats validation errors from routes registered after the plugin without echoing input', async () => {
    const app = new Elysia().use(requestContextPlugin).use(errorPlugin).post('/users', () => null, {
      body: t.Object({ password: t.String({ minLength: 12 }) })
    })
    const response = await app.handle(new Request('http://localhost/users', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: 'secret' })
    }))
    const body = await response.json() as { error: { message: string }, requestId: string }

    expect(response.status).toBe(422)
    expect(body.error.message).toBe('Request validation failed')
    expect(JSON.stringify(body)).not.toContain('secret')
    expect(response.headers.get('x-request-id')).toBe(body.requestId)
  })
})

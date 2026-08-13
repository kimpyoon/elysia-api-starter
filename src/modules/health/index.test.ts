import { describe, expect, it } from 'bun:test'
import { createHealthModule } from './factory'

describe('health readiness', () => {
  it('reports ready only after the database check succeeds', async () => {
    const response = await createHealthModule(async () => undefined).handle(new Request('http://localhost/health/ready'))
    expect(response.status).toBe(200)
  })

  it('returns 503 when the database is unavailable', async () => {
    const response = await createHealthModule(async () => { throw new Error('database unavailable') }).handle(new Request('http://localhost/health/ready'))
    expect(response.status).toBe(503)
  })
})

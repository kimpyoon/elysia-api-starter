import { Elysia } from 'elysia'

export const createHealthModule = (databaseCheck: () => Promise<void>) => new Elysia({ prefix: '/health' })
  .get('/', () => ({ success: true, data: { status: 'ok' } }))
  .get('/ready', async ({ set }) => {
    try {
      await databaseCheck()
      return { success: true, data: { status: 'ready' as const } }
    } catch {
      set.status = 503
      return { success: false, data: { status: 'unavailable' as const } }
    }
  })

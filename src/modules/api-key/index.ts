import { Elysia, t } from 'elysia'
import { requireClientScope, requireUserScope, type Principal } from '../../plugins/principal'
import { ApiKeyService } from './service'
import { DrizzleApiKeyRepository } from './repository'

type ResolvePrincipal = (authorization: string | undefined) => Promise<Principal | undefined>

export function createApiKeyModule(service: ApiKeyService, resolve: ResolvePrincipal) {
  return new Elysia({ prefix: '/api-keys' })
    .post('/clients', async ({ headers, body, set }) => {
      const principal = requireUserScope(await resolve(headers.authorization), 'clients:write')
      set.status = 201
      return { success: true, data: await service.createClient(principal.userId, body.name, body.scopes) }
    }, { body: t.Object({ name: t.String({ minLength: 1, maxLength: 100 }), scopes: t.Array(t.String({ minLength: 1 }), { maxItems: 50 }) }) })
    .post('/', async ({ headers, body, set }) => {
      const principal = requireUserScope(await resolve(headers.authorization), 'keys:manage')
      set.status = 201
      return { success: true, data: await service.create(body.clientId, principal.userId, body.expiresAt ? new Date(body.expiresAt) : null) }
    }, { body: t.Object({ clientId: t.String({ format: 'uuid' }), expiresAt: t.Optional(t.String({ format: 'date-time' })) }) })
    .delete('/:id', async ({ headers, params, query }) => {
      const principal = requireUserScope(await resolve(headers.authorization), 'keys:manage')
      await service.revoke(params.id, query.clientId, principal.userId)
      return { success: true, data: null }
    }, { query: t.Object({ clientId: t.String({ format: 'uuid' }) }) })
    .get('/client-info', async ({ headers }) => {
      const principal = requireClientScope(await resolve(headers.authorization), 'client:read')
      return { success: true, data: { clientId: principal.clientId, scopes: principal.scopes } }
    })
}

export const apiKeyService = new ApiKeyService(new DrizzleApiKeyRepository())

import { Elysia } from 'elysia'
import cors from '@elysiajs/cors'
import openapi from '@elysiajs/openapi'
import { config } from './common/config'
import { errorPlugin, AppError } from './common/errors'
import { healthModule } from './modules/health'
import { authModule } from './modules/auth'
import { jwtPlugin } from './plugins/jwt'
import { requestContextPlugin } from './plugins/request-context'
import { requireUserScope, resolvePrincipal } from './plugins/principal'
import { apiKeyService, createApiKeyModule } from './modules/api-key'

const createApp = () => new Elysia().use(cors({ origin: config.CORS_ORIGIN })).use(openapi()).use(requestContextPlugin).use(errorPlugin).use(jwtPlugin)
  .group('/api/v1', api => {
    const resolve = (authorization: string | undefined) => resolvePrincipal(authorization, { verifyJwt: token => api.decorator.jwt.verify(token), verifyApiKey: key => apiKeyService.authenticate(key) })
    return api.use(healthModule).use(authModule).use(createApiKeyModule(apiKeyService, resolve))
      .get('/me', async ({ headers }) => {
        const principal = await resolve(headers.authorization)
        if (!principal || principal.kind !== 'user') throw new AppError('UNAUTHENTICATED', 'Bearer token required', 401)
        return { success: true, data: { userId: principal.userId, scopes: principal.scopes } }
      })
      .get('/profile', async ({ headers }) => {
        const principal = requireUserScope(await resolve(headers.authorization), 'profile:read')
        return { success: true, data: { userId: principal.userId } }
      })
  })

export const app = createApp()

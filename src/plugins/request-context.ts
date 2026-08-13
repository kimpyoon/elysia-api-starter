import { Elysia } from 'elysia'
import { requestId } from '../common/http/request-id'
import { logger } from '../common/logger'

export const requestContextPlugin = new Elysia({ name: 'api-request-context' })
  .onRequest(({ request, set }) => {
    set.headers['x-request-id'] = requestId(request)
  })
  .onAfterResponse(({ request, set }) => {
    logger.info({ requestId: requestId(request), method: request.method, path: new URL(request.url).pathname, status: set.status }, 'request completed')
  })
  .as('global')

import { Elysia } from 'elysia'
import type { PrincipalVerifier } from './principal'
import { resolvePrincipal } from './principal'

export const createPrincipalPlugin = (verifier: PrincipalVerifier) => new Elysia({ name: 'api-principal' })
  .derive({ as: 'scoped' }, async ({ headers }) => ({ principal: await resolvePrincipal(headers.authorization, verifier) }))

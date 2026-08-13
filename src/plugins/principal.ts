import { AppError } from '../common/errors'

export type UserPrincipal = { kind: 'user'; userId: string; scopes: string[] }
export type ClientPrincipal = { kind: 'client'; clientId: string; scopes: string[] }
export type Principal = UserPrincipal | ClientPrincipal
export type JwtClaims = { sub?: string; scopes?: unknown } | false

export interface PrincipalVerifier {
  verifyJwt(token: string): Promise<JwtClaims>
  verifyApiKey(key: string): Promise<{ clientId: string; scopes: string[] } | undefined>
}

export async function resolvePrincipal(authorization: string | undefined, verifier: PrincipalVerifier): Promise<Principal | undefined> {
  if (!authorization) return undefined
  if (authorization.startsWith('Bearer ')) {
    const claims = await verifier.verifyJwt(authorization.slice(7))
    if (claims === false || !claims.sub) return undefined
    return { kind: 'user', userId: claims.sub, scopes: Array.isArray(claims.scopes) ? claims.scopes.filter((scope): scope is string => typeof scope === 'string') : [] }
  }
  if (authorization.startsWith('ApiKey ')) {
    const client = await verifier.verifyApiKey(authorization.slice(7))
    return client ? { kind: 'client', ...client } : undefined
  }
  return undefined
}

export function requireUserScope(principal: Principal | undefined, scope: string): UserPrincipal {
  if (!principal) throw new AppError('UNAUTHENTICATED', 'Authentication required', 401)
  if (principal.kind !== 'user' || !principal.scopes.includes(scope)) throw new AppError('FORBIDDEN', `Scope required: ${scope}`, 403)
  return principal
}

export function requireClientScope(principal: Principal | undefined, scope: string): ClientPrincipal {
  if (!principal) throw new AppError('UNAUTHENTICATED', 'Authentication required', 401)
  if (principal.kind !== 'client' || !principal.scopes.includes(scope)) throw new AppError('FORBIDDEN', `Client scope required: ${scope}`, 403)
  return principal
}

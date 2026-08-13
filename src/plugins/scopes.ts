import { AppError } from '../common/errors'

type Claims = { sub?: string; scopes?: unknown }

export function requireScope(claims: Claims | false, scope: string): void {
  if (claims === false || !claims.sub) throw new AppError('UNAUTHENTICATED', 'Authentication required', 401)
  if (!Array.isArray(claims.scopes) || !claims.scopes.includes(scope)) throw new AppError('FORBIDDEN', `Scope required: ${scope}`, 403)
}

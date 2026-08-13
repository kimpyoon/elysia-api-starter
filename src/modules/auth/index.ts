import { Elysia, t } from 'elysia'
import { AppError } from '../../common/errors'
import { config } from '../../common/config'
import { AuthService } from './service'
import { DrizzleAuthRepository } from './repository'
import { loginBody, tokenResponse } from './schema'
import { jwtPlugin } from '../../plugins/jwt'
import { DrizzleLoginRateLimiter, type LoginRateLimiter } from '../../common/security/login-rate-limit'

export function createAuthModule(authService: AuthService, loginRateLimiter: LoginRateLimiter = new DrizzleLoginRateLimiter()) {
  return new Elysia({ prefix: '/auth' }).use(jwtPlugin)
  .post('/login', async ({ body, jwt, set }) => {
    const user = await authService.authenticate(body.email, body.password)
    if (!user) throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password', 401)
    const accessToken = await jwt.sign({ sub: user.id, scopes: await authService.getScopes(user.id) })
    set.status = 201
    return { success: true, data: { accessToken, refreshToken: await authService.issueRefreshToken(user.id), tokenType: 'Bearer' as const, expiresIn: config.ACCESS_TOKEN_TTL_SECONDS } }
  }, { beforeHandle: ({ body }) => loginRateLimiter.check(body.email), body: loginBody, response: tokenResponse })
  .post('/refresh', async ({ body, jwt }) => {
    try {
      const rotated = await authService.rotateRefreshToken(body.refreshToken)
      return { success: true, data: { accessToken: await jwt.sign({ sub: rotated.userId, scopes: await authService.getScopes(rotated.userId) }), refreshToken: rotated.refreshToken, tokenType: 'Bearer' as const, expiresIn: config.ACCESS_TOKEN_TTL_SECONDS } }
    } catch {
      throw new AppError('INVALID_REFRESH_TOKEN', 'Invalid refresh token', 401)
    }
  }, { body: t.Object({ refreshToken: t.String() }), response: tokenResponse })
  .post('/logout', async ({ body }) => { await authService.revokeRefreshToken(body.refreshToken); return { success: true, data: null } }, { body: t.Object({ refreshToken: t.String() }) })
}

export const authModule = createAuthModule(new AuthService(new DrizzleAuthRepository()))

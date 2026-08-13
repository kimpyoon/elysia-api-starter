import { t } from 'elysia'
export const loginBody = t.Object({ email: t.String({ format: 'email' }), password: t.String({ minLength: 8 }) })
export const tokenResponse = t.Object({ success: t.Boolean(), data: t.Object({ accessToken: t.String(), refreshToken: t.String(), tokenType: t.Literal('Bearer'), expiresIn: t.Number() }) })

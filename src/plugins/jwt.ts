import jwt from '@elysiajs/jwt'
import { config } from '../common/config'
export const jwtPlugin = jwt({ name: 'jwt', secret: config.JWT_SECRET, exp: `${config.ACCESS_TOKEN_TTL_SECONDS}s` })

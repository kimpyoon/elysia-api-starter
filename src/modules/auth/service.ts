import { createHash, randomBytes } from 'node:crypto'
import { config } from '../../common/config'

export type RefreshTokenRecord = {
  tokenHash: string
  userId: string
  expiresAt: Date
  revokedAt?: Date | null
}

export type UserWithPassword = {
  id: string
  email: string
  passwordHash: string
}

export interface AuthRepository {
  findUserByEmail(email: string): Promise<UserWithPassword | undefined>
  findScopesByUserId(userId: string): Promise<string[]>
  insertRefreshToken(token: RefreshTokenRecord): Promise<void>
  rotateRefreshToken(tokenHash: string, replacementHash: string, replacementExpiresAt: Date, now: Date): Promise<RefreshTokenRecord | undefined>
  revokeRefreshToken(tokenHash: string, now: Date): Promise<void>
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export class AuthService {
  constructor(private readonly repository: AuthRepository) {}

  async authenticate(email: string, password: string): Promise<Omit<UserWithPassword, 'passwordHash'> | undefined> {
    const user = await this.repository.findUserByEmail(email)
    if (!user || !await Bun.password.verify(password, user.passwordHash)) return undefined
    const { passwordHash: _, ...safeUser } = user
    return safeUser
  }

  getScopes(userId: string): Promise<string[]> {
    return this.repository.findScopesByUserId(userId)
  }

  async issueRefreshToken(userId: string): Promise<string> {
    const token = randomBytes(48).toString('base64url')
    await this.repository.insertRefreshToken({
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + config.REFRESH_TOKEN_TTL_SECONDS * 1000),
      revokedAt: null
    })
    return token
  }

  async rotateRefreshToken(token: string): Promise<{ userId: string; refreshToken: string }> {
    const replacement = randomBytes(48).toString('base64url')
    const current = await this.repository.rotateRefreshToken(
      hashToken(token),
      hashToken(replacement),
      new Date(Date.now() + config.REFRESH_TOKEN_TTL_SECONDS * 1000),
      new Date()
    )
    if (!current) throw new Error('Invalid refresh token')
    return { userId: current.userId, refreshToken: replacement }
  }

  async revokeRefreshToken(token: string): Promise<void> {
    await this.repository.revokeRefreshToken(hashToken(token), new Date())
  }
}

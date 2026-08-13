import { eq } from 'drizzle-orm'
import { db } from '../../common/db/client'
import { refreshTokens, roles, roleScopes, userRoles, users } from '../../common/db/schema'

export type BootstrapInput = { email: string; password: string; resetPassword: boolean }
export type BootstrapResult = { userCreated: boolean; passwordUpdated: boolean }
type RepositoryInput = BootstrapInput & { passwordHash: string; scopes: string[] }

export interface BootstrapRepository { bootstrap(input: RepositoryInput): Promise<BootstrapResult> }

export class BootstrapService {
  constructor(private readonly repository: BootstrapRepository, private readonly hashPassword = (password: string) => Bun.password.hash(password)) {}

  async bootstrap(input: BootstrapInput): Promise<BootstrapResult> {
    if (input.password.length < 12) throw new Error('Password must contain at least 12 characters')
    return this.repository.bootstrap({
      ...input,
      email: input.email.trim().toLowerCase(),
      passwordHash: await this.hashPassword(input.password),
      scopes: ['profile:read', 'clients:read', 'clients:write', 'keys:manage']
    })
  }
}

export class DrizzleBootstrapRepository implements BootstrapRepository {
  bootstrap(input: RepositoryInput): Promise<BootstrapResult> {
    return db.transaction(async transaction => {
      const inserted = await transaction.insert(users).values({ email: input.email, passwordHash: input.passwordHash }).onConflictDoNothing({ target: users.email }).returning()
      const userCreated = inserted.length === 1
      const user = inserted[0] ?? (await transaction.select().from(users).where(eq(users.email, input.email)).limit(1))[0]
      if (!user) throw new Error('Bootstrap user could not be created')
      let passwordUpdated = false
      if (!userCreated && input.resetPassword) {
        await transaction.update(users).set({ passwordHash: input.passwordHash }).where(eq(users.id, user.id))
        await transaction.delete(refreshTokens).where(eq(refreshTokens.userId, user.id))
        passwordUpdated = true
      }
      const role = (await transaction.insert(roles).values({ name: 'administrator' }).onConflictDoUpdate({ target: roles.name, set: { name: 'administrator' } }).returning())[0]
      await transaction.insert(userRoles).values({ userId: user.id, roleId: role.id }).onConflictDoNothing()
      for (const scope of input.scopes) await transaction.insert(roleScopes).values({ roleId: role.id, scope }).onConflictDoNothing()
      return { userCreated, passwordUpdated }
    })
  }
}

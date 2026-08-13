import { describe, expect, it } from 'bun:test'
import { BootstrapService, type BootstrapInput, type BootstrapRepository } from './service'

class TestRepository implements BootstrapRepository {
  calls: Array<BootstrapInput & { passwordHash: string; scopes: string[] }> = []
  async bootstrap(input: BootstrapInput & { passwordHash: string; scopes: string[] }) {
    this.calls.push(input)
    return { userCreated: this.calls.length === 1, passwordUpdated: input.resetPassword }
  }
}

describe('API BootstrapService', () => {
  it('creates the administrator with the standard scope set', async () => {
    const repository = new TestRepository()
    const service = new BootstrapService(repository, async password => `hash:${password}`)
    const result = await service.bootstrap({ email: 'Admin@Example.com', password: 'secure-password-123', resetPassword: false })

    expect(result.userCreated).toBeTrue()
    expect(repository.calls[0]).toMatchObject({ email: 'admin@example.com', passwordHash: 'hash:secure-password-123', resetPassword: false })
    expect(repository.calls[0].scopes).toEqual(['profile:read', 'clients:read', 'clients:write', 'keys:manage'])
  })

  it('updates an existing password only when resetPassword is explicit', async () => {
    const repository = new TestRepository()
    const service = new BootstrapService(repository, async password => `hash:${password}`)
    await service.bootstrap({ email: 'admin@example.com', password: 'secure-password-123', resetPassword: false })
    await service.bootstrap({ email: 'admin@example.com', password: 'replacement-password', resetPassword: true })

    expect(repository.calls[0].resetPassword).toBeFalse()
    expect(repository.calls[1]).toMatchObject({ passwordHash: 'hash:replacement-password', resetPassword: true })
  })
})

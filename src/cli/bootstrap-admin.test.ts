import { describe, expect, it } from 'bun:test'
import { parseBootstrapArgs } from './bootstrap-admin'

describe('API bootstrap-admin CLI', () => {
  it('parses the email and explicit password reset', () => {
    expect(parseBootstrapArgs(['--email', 'admin@example.com', '--reset-password'])).toEqual({ email: 'admin@example.com', resetPassword: true })
  })

  it('rejects a missing email', () => {
    expect(() => parseBootstrapArgs([])).toThrow('email')
  })
})

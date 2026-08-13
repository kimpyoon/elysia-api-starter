import { BootstrapService, DrizzleBootstrapRepository } from '../modules/bootstrap/service'

type ParsedArgs = { email: string; resetPassword: boolean }

export function parseBootstrapArgs(args: string[]): ParsedArgs {
  const index = args.indexOf('--email')
  const email = index >= 0 ? args[index + 1] : undefined
  if (!email) throw new Error('Missing required --email')
  return { email, resetPassword: args.includes('--reset-password') }
}

async function readPassword(): Promise<string> {
  if (Bun.env.BOOTSTRAP_ADMIN_PASSWORD) return Bun.env.BOOTSTRAP_ADMIN_PASSWORD
  if (!process.stdin.isTTY || !process.stdin.setRawMode) throw new Error('Set BOOTSTRAP_ADMIN_PASSWORD in non-interactive environments')
  process.stdout.write('Password: ')
  process.stdin.setRawMode(true)
  process.stdin.resume()
  let password = ''
  for await (const chunk of process.stdin) {
    const text = String(chunk)
    if (text.includes('\u0003')) process.exit(130)
    if (text.includes('\r') || text.includes('\n')) break
    if (text.includes('\u007f') || text.includes('\b')) password = password.slice(0, -1)
    else password += text
  }
  process.stdin.setRawMode(false)
  process.stdin.pause()
  process.stdout.write('\n')
  return password
}

export async function main(args = Bun.argv.slice(2)) {
  const parsed = parseBootstrapArgs(args)
  const result = await new BootstrapService(new DrizzleBootstrapRepository()).bootstrap({ ...parsed, password: await readPassword() })
  console.log(result.userCreated ? 'Administrator created' : result.passwordUpdated ? 'Administrator password updated' : 'Administrator authorization verified')
}

if (import.meta.main) await main()

export function assertDestructiveTestDatabase(databaseUrl: string | undefined, optIn: string | undefined): void {
  if (optIn !== '1') throw new Error('Integration tests require ALLOW_DESTRUCTIVE_TEST_DB=1')
  if (!databaseUrl) throw new Error('Integration tests require DATABASE_URL')
  const url = new URL(databaseUrl)
  if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') throw new Error('Integration tests require local PostgreSQL')
  if (!url.pathname.slice(1).endsWith('_test')) throw new Error('Integration tests require a database name ending in _test')
}

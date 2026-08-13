import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { db } from './client'

export const runDatabaseMigrations = () => migrate(db, { migrationsFolder: './drizzle' })

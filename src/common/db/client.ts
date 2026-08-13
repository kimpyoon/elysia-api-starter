import pg from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { config } from '../config'
export const pool = new pg.Pool({ connectionString: config.DATABASE_URL })
export const db = drizzle(pool)

export const checkDatabase = async () => {
  await pool.query('select 1')
}

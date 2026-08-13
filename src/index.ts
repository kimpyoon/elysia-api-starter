import { app } from './app'
import { config } from './common/config'
import { runDatabaseMigrations } from './common/db/migrate'

await runDatabaseMigrations()
app.listen(config.PORT)
console.log(`API listening on http://localhost:${config.PORT}`)

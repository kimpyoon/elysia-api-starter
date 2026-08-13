import { checkDatabase } from '../../common/db/client'
import { createHealthModule } from './factory'

export { createHealthModule } from './factory'
export const healthModule = createHealthModule(checkDatabase)

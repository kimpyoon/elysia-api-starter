import { Elysia } from 'elysia'
import { requestId } from '../http/request-id'
export class AppError extends Error { constructor(public readonly code: string, message: string, public readonly status = 400) { super(message) } }
export const errorPlugin = new Elysia({ name: 'api-errors' }).onError({ as: 'global' }, ({ code, error, set, request }) => { const id = requestId(request); if (error instanceof AppError) set.status = error.status; else if (code === 'VALIDATION') set.status = 422; else set.status = 500; return { success: false, error: { code: error instanceof AppError ? error.code : code, message: set.status === 500 ? 'Internal server error' : code === 'VALIDATION' ? 'Request validation failed' : String(error) }, requestId: id } })

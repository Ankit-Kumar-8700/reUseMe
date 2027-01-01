import { z } from 'zod'

export const safeId = z.string().regex(/^[a-z][a-z0-9-]{0,65}$/)

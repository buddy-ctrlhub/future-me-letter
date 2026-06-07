import { z } from 'zod'

// Email validation
export const emailSchema = z.string().email('Ungültige Email-Adresse')

// Capsule schemas
export const createCapsuleSchema = z.object({
  title: z.string().max(200).nullable().optional(),
  content: z.string().min(1, 'Inhalt ist erforderlich'),
  delivery_date: z.string().datetime({ message: 'Ungültiges Datum' }),
  timezone: z.string().default('Europe/Berlin'),
})

export const updateCapsuleSchema = z.object({
  title: z.string().max(200).nullable().optional(),
  content: z.string().min(1).optional(),
})

// Types inferred from schemas
export type CreateCapsuleInput = z.infer<typeof createCapsuleSchema>
export type UpdateCapsuleInput = z.infer<typeof updateCapsuleSchema>

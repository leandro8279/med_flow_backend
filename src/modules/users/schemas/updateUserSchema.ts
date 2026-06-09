import { z } from 'zod';

export const updateUserSchema = z
  .object({
    name: z.string().min(2).max(200).optional(),
    email: z.string().email().optional(),
    role: z.enum(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'FINANCIAL', 'PATIENT']).optional(),
    password: z
      .string()
      .min(8)
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        message: 'Senha deve ter letras maiúsculas, minúsculas e números',
      })
      .optional(),
    isBlocked: z.boolean().optional(),
    blockedUntil: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional(),
    crm: z.string().optional(),
    crmState: z.string().length(2).optional(),
    crmExpiresAt: z.string().datetime().nullable().optional(),
    coren: z.string().optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, { message: 'Nenhum campo para atualizar' });

export type UpdateUserSchemaType = z.infer<typeof updateUserSchema>;

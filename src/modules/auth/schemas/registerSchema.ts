import z from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2).max(200),
  cpf: z.string().min(11).max(14),
  email: z.string().email(),
  password: z
    .string()
    .min(8)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
      message: 'Senha deve ter letras maiúsculas, minúsculas e números',
    }),
  role: z.enum(['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PHARMACIST', 'FINANCIAL', 'PATIENT']),
  crm: z.string().optional(),
  crmState: z.string().length(2).optional(),
  crmExpiresAt: z.string().datetime().optional(),
  coren: z.string().optional(),
});

export type RegisterSchemaType = z.infer<typeof registerSchema>;

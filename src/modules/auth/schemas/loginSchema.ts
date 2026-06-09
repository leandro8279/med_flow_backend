import { cleanCPF } from '@/shared/utils/cpf';
import { z } from 'zod';

export const loginSchema = z.object({
  cpf: z
    .string()
    .min(11)
    .max(14)
    .transform((value) => cleanCPF(value)),

  password: z.string().min(6),
});

export type LoginSchemaType = z.infer<typeof loginSchema>;

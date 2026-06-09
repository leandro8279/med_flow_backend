import { z } from 'zod';

export const guardianSchema = z.object({
  name: z.string().min(2),
  cpf: z.string().min(11).max(14),
  relationship: z.string().min(2),
  phone: z.string().min(10).max(15),
  email: z.string().email().optional(),
});

export type GuardianSchemaType = z.infer<typeof guardianSchema>;

import { z } from 'zod';

import { guardianSchema } from './guardianSchema';

export const createPatientSchema = z.object({
  name: z.string().min(2).max(200),
  cpf: z.string().min(11).max(14),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  phone: z.string().min(10).max(15).optional(),
  email: z.string().email().optional(),
  address: z
    .object({
      street: z.string().optional(),
      number: z.string().optional(),
      complement: z.string().optional(),
      neighborhood: z.string().optional(),
      city: z.string().optional(),
      state: z.string().length(2).optional(),
      zipCode: z.string().optional(),
    })
    .optional(),
  bloodType: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
  guardian: guardianSchema.optional(),
});

export type CreatePatientSchemaType = z.infer<typeof createPatientSchema>;

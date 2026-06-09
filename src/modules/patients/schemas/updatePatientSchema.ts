import { z } from 'zod';

export const updatePatientSchema = z.object({
  name: z.string().min(2).max(200).optional(),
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
});

export type UpdatePatientSchemaType = z.infer<typeof updatePatientSchema>;

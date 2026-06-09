import z from 'zod';

export const patientListQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
});

export type PatientListQuerySchemaType = z.infer<typeof patientListQuerySchema>;

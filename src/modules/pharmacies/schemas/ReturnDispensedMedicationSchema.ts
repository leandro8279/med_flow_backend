import { z } from 'zod';

export const returnDispensedMedicationSchema = z.object({
  dispensationId: z.string().uuid(),
  reason: z.string().min(5).max(500),
  quantity: z.number().min(1),
  destination: z.enum(['DISCARD', 'RESTOCK']),
});

export type ReturnDispensedMedicationSchemaType = z.infer<typeof returnDispensedMedicationSchema>;

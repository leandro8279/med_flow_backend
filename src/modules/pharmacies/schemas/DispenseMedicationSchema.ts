import { z } from 'zod';

export const dispenseMedicationSchema = z.object({
  prescriptionId: z.string().uuid(),
  medicationId: z.string().uuid(),
  patientId: z.string().uuid(),
  quantity: z.number().min(1),
  batchId: z.string().uuid(),
  secondCheckBy: z.string().uuid().optional(),
});

export type DispenseMedicationSchemaType = z.infer<typeof dispenseMedicationSchema>;

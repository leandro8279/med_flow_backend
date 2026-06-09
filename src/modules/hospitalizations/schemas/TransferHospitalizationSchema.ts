import { z } from 'zod';

export const transferHospitalizationSchema = z.object({
  toBedId: z.string().uuid(),
  reason: z.string().min(3),
});

export type TransferHospitalizationSchemaType = z.infer<typeof transferHospitalizationSchema>;

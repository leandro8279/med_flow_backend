import { z } from 'zod';

export const dischargeHospitalizationSchema = z.object({
  dischargeReason: z.string().min(3),
  dischargeCondition: z.string().min(3),
  notes: z.string().optional(),
});

export type DischargeHospitalizationSchemaType = z.infer<typeof dischargeHospitalizationSchema>;

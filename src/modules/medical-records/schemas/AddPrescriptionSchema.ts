import { z } from 'zod';

export const addPrescriptionSchema = z.object({
  cid10: z.string().min(3),
  isControlled: z.boolean().default(false),
  validUntil: z.string().datetime().optional(),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        medicationId: z.string().uuid(),
        dosage: z.string(),
        frequency: z.string(),
        duration: z.string().optional(),
        instructions: z.string().optional(),
        quantity: z.number().min(1),
      }),
    )
    .min(1),
});

export type AddPrescriptionSchemaType = z.infer<typeof addPrescriptionSchema>;

import { z } from 'zod';

export const createGlosaSchema = z.object({
  billItemId: z.string().uuid().optional(),
  reason: z.string().min(5),
  amount: z.number().min(0),
});

export type CreateGlosaSchemaType = z.infer<typeof createGlosaSchema>;

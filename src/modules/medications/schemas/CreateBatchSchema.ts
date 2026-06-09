import { z } from 'zod';

export const createBatchSchema = z.object({
  batchNumber: z.string().min(1),
  supplierId: z.string().uuid().optional(),
  quantity: z.number().int().min(1),
  manufacturingDate: z.string().datetime({ offset: true }).optional(),
  expirationDate: z.string().datetime({ offset: true }),
  purchasePrice: z.number().min(0),
});

export type CreateBatchSchemaType = z.infer<typeof createBatchSchema>;

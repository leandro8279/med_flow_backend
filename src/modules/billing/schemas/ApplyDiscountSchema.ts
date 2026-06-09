import { z } from 'zod';

export const applyDiscountSchema = z.object({
  discountAmount: z.number().min(0),
});

export type ApplyDiscountSchemaType = z.infer<typeof applyDiscountSchema>;

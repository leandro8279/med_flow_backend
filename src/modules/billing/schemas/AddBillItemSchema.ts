import { z } from 'zod';

export const addBillItemSchema = z.object({
  description: z.string().min(3),
  tussCode: z.string().optional(),
  cbhpmCode: z.string().optional(),
  quantity: z.number().min(1).default(1),
  unitPrice: z.number().min(0),
});

export type AddBillItemSchemaType = z.infer<typeof addBillItemSchema>;

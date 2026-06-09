import { z } from 'zod';

export const createSupplierSchema = z.object({
  name: z.string().min(2).max(200),
  cnpj: z.string().min(14).max(18),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.object(z.unknown()).optional(),
});

export type CreateSupplierSchemaType = z.infer<typeof createSupplierSchema>;

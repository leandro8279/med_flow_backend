import { z } from 'zod';

export const updateSupplierSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  cnpj: z.string().min(14).max(18).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.object(z.unknown()).optional(),
});

export type UpdateSupplierSchemaType = z.infer<typeof updateSupplierSchema>;

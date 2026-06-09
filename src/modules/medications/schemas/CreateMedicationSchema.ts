import { z } from 'zod';

export const createMedicationSchema = z.object({
  name: z.string().min(2).max(200),
  genericName: z.string().optional(),
  activeIngredient: z.string().optional(),
  concentration: z.string().optional(),
  pharmaceuticalForm: z.string().optional(),
  manufacturer: z.string().optional(),
  anvisa: z.string().optional(),
  isControlled: z.boolean().default(false),
  controlledClass: z.string().optional(),
  minStock: z.number().int().min(0).default(0),
});

export type CreateMedicationSchemaType = z.infer<typeof createMedicationSchema>;

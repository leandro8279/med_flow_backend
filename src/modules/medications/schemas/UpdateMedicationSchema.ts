import { z } from 'zod';

export const updateMedicationSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  genericName: z.string().optional(),
  activeIngredient: z.string().optional(),
  concentration: z.string().optional(),
  pharmaceuticalForm: z.string().optional(),
  manufacturer: z.string().optional(),
  anvisa: z.string().optional(),
  isControlled: z.boolean().optional().default(false),
  controlledClass: z.string().optional(),
  minStock: z.number().int().min(0).optional().default(0),
});

export type UpdateMedicationSchemaType = z.infer<typeof updateMedicationSchema>;

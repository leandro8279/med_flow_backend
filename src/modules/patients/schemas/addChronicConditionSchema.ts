import z from 'zod';

export const addChronicConditionSchema = z.object({
  condition: z.string().min(2),
  cid10: z.string().optional(),
  diagnosedAt: z.string().optional(),
});

export type AddChronicConditionSchemaType = z.infer<typeof addChronicConditionSchema>;

import { z } from 'zod';

export const addMedicalEntryAmendmentSchema = z.object({
  content: z.string().min(10),
});

export type AddMedicalEntryAmendmentSchemaType = z.infer<typeof addMedicalEntryAmendmentSchema>;

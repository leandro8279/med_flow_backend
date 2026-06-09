import { EntryType } from '@/modules/medical-records/entities/MedicalEntry';

import { z } from 'zod';

export const addMedicalEntrySchema = z.object({
  type: z.enum([
    EntryType['CLINICAL_EVOLUTION'],
    EntryType['ANAMNESIS'],
    EntryType['PHYSICAL_EXAM'],
    EntryType['PROCEDURE'],
    EntryType['OBSERVATION'],
  ]),
  content: z.string().min(10),
  cid10: z.string().optional(),
});

export type AddMedicalEntrySchemaType = z.infer<typeof addMedicalEntrySchema>;

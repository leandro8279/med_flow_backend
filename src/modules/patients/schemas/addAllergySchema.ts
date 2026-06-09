import { z } from 'zod';

import { AllergySeverity } from '../entities/Allergy';

export const addAllergyPatientSchema = z.object({
  substance: z.string().min(2),
  severity: z.enum([
    AllergySeverity.MILD,
    AllergySeverity.MODERATE,
    AllergySeverity.SEVERE,
    AllergySeverity.LIFE_THREATENING,
  ]),
  reaction: z.string().optional(),
});

export type AddAllergyPatientSchemaType = z.infer<typeof addAllergyPatientSchema>;

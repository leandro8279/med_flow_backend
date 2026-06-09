import { BedStatus } from '@/modules/hospitalizations/entities/Bed';

import { z } from 'zod';

export const updateBedStatusSchema = z.object({
  status: z.enum([
    BedStatus.AVAILABLE,
    BedStatus.OCCUPIED,
    BedStatus.CLEANING,
    BedStatus.MAINTENANCE,
    BedStatus.RESERVED,
  ]),
});

export type UpdateBedStatusSchemaType = z.infer<typeof updateBedStatusSchema>;

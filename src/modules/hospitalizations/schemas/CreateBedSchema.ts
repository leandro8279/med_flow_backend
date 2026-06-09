import { BedType } from '@/modules/hospitalizations/entities/Bed';

import { z } from 'zod';

export const createBedSchema = z.object({
  wardId: z.string().uuid(),
  number: z.string().min(1).max(10),
  type: z
    .enum([BedType.STANDARD, BedType.ICU, BedType.ISOLATION, BedType.PEDIATRIC, BedType.MATERNITY])
    .default(BedType.STANDARD),
});

export type CreateBedSchemaType = z.infer<typeof createBedSchema>;

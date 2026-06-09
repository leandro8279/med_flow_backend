import { WardType } from '@/modules/hospitalizations/entities/Ward';

import { z } from 'zod';

export const createWardSchema = z.object({
  name: z.string().min(2).max(100),
  type: z.enum([
    WardType['GENERAL'],
    WardType['ICU'],
    WardType['PEDIATRIC'],
    WardType['MATERNITY'],
    WardType['SURGICAL'],
    WardType['EMERGENCY'],
    WardType['PSYCHIATRIC'],
  ]),
  floor: z.number().int().optional(),
  building: z.string().optional(),
});

export type CreateWardSchemaType = z.infer<typeof createWardSchema>;

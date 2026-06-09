import { z } from 'zod';

import { ScheduleType } from '../entities/Schedule';

export const createScheduleSchema = z.object({
  staffId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  type: z
    .enum([ScheduleType['REGULAR'], ScheduleType['OVERTIME'], ScheduleType['ON_CALL'], ScheduleType['HOLIDAY']])
    .default(ScheduleType['REGULAR']),
});

export type CreateScheduleSchemaType = z.infer<typeof createScheduleSchema>;

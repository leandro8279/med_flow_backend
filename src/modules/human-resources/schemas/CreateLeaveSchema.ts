import { LeaveType } from '@/modules/human-resources/entities/Leave';

import { z } from 'zod';

export const createLeaveSchema = z.object({
  staffId: z.string().uuid(),
  type: z.enum([
    LeaveType['VACATION'],
    LeaveType['SICK'],
    LeaveType['MATERNITY'],
    LeaveType['PATERNITY'],
    LeaveType['BEREAVEMENT'],
    LeaveType['OTHER'],
  ]),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().optional(),
});

export type CreateLeaveSchemaType = z.infer<typeof createLeaveSchema>;

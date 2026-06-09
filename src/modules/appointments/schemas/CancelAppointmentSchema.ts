import { z } from 'zod';

export const cancelAppointmentSchema = z.object({
  reason: z.string().min(3).max(500),
  addToWaitList: z.boolean().default(true),
});

export type CancelAppointmentSchemaType = z.infer<typeof cancelAppointmentSchema>;

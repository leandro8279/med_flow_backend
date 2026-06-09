import { z } from 'zod';

export const rescheduleAppointmentSchema = z.object({
  scheduledAt: z.string().datetime(),
  durationMinutes: z.number().min(15).max(240).optional(),
  reason: z.string().max(500).optional(),
});

export type RescheduleAppointmentSchemaType = z.infer<typeof rescheduleAppointmentSchema>;

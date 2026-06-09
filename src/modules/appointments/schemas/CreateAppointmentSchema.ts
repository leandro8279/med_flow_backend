import { AppointmentType } from '@/modules/appointments/entities/Appointment';

import { z } from 'zod';

export const createAppointmentSchema = z.object({
  patientId: z.string().uuid(),
  doctorId: z.string().uuid(),
  scheduledAt: z.string().datetime(),
  durationMinutes: z.number().min(15).max(240).default(30),
  type: z
    .enum([
      AppointmentType['REGULAR'],
      AppointmentType['RETURN'],
      AppointmentType['EMERGENCY'],
      AppointmentType['TELEMEDICINE'],
    ])
    .default(AppointmentType['REGULAR']),
  reason: z.string().max(500).optional(),
  parentAppointmentId: z.string().uuid().optional(),
});

export type CreateAppointmentSchemaType = z.infer<typeof createAppointmentSchema>;

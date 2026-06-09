import { AppointmentStatus } from '@/modules/appointments/entities/Appointment';

import { z } from 'zod';

export const listAppointmentSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  patientId: z.string().uuid().optional(),
  doctorId: z.string().uuid().optional(),
  status: z
    .enum([
      AppointmentStatus['SCHEDULED'],
      AppointmentStatus['CONFIRMED'],
      AppointmentStatus['IN_PROGRESS'],
      AppointmentStatus['COMPLETED'],
      AppointmentStatus['CANCELLED'],
      AppointmentStatus['NO_SHOW'],
    ])
    .optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  sort: z
    .string()
    .regex(/^[\w]+(:(asc|desc))?(,[\w]+(:(asc|desc))?)*$/)
    .optional()
    .describe('e.g. scheduledAt:asc,createdAt:desc'),
});

export type ListAppointmentSchemaType = z.infer<typeof listAppointmentSchema>;

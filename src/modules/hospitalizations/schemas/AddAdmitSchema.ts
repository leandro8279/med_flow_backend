import { z } from 'zod';

export const addAdmitSchema = z.object({
  patientId: z.string().uuid(),
  bedId: z.string().uuid(),
  admittingDoctorId: z.string().uuid(),
  diagnosisAtAdmission: z.string().optional(),
  insurancePlanId: z.string().uuid().optional(),
  authorizedDays: z.number().min(1).optional(),
  admittedAt: z.date().optional(),
  dailyRate: z.number().min(0).default(0),
});

export type AddAdmitSchemaType = z.infer<typeof addAdmitSchema>;

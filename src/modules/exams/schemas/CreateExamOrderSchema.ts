import { ExamPriority } from '@/modules/exams/entities/ExamOrder';

import { z } from 'zod';

export const createExamOrderSchema = z.object({
  medicalRecordId: z.string().uuid(),
  examTypeId: z.string().uuid(),
  priority: z
    .enum([ExamPriority['ROUTINE'], ExamPriority['URGENT'], ExamPriority['CRITICAL']])
    .default(ExamPriority['ROUTINE']),
  clinicalInfo: z.string().optional(),
});

export type CreateExamOrderSchemaType = z.infer<typeof createExamOrderSchema>;

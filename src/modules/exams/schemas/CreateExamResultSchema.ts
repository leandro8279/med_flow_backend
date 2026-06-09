import { z } from 'zod';

export const createExamResultSchema = z.object({
  result: z.object(z.unknown()),
  isCritical: z.boolean().default(false),
});

export type CreateExamResultSchemaType = z.infer<typeof createExamResultSchema>;

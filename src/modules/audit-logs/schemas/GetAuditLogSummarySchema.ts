import { z } from 'zod';

export const getAuditLogSummarySchema = z.object({
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
});

export type GetAuditLogSummarySchemaType = z.infer<typeof getAuditLogSummarySchema>;

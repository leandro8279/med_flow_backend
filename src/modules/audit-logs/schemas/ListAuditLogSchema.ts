import { z } from 'zod';

export const listAuditLogSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  actorId: z.string().uuid().optional(),
  resource: z.string().min(1).optional(),
  resourceId: z.string().uuid().optional(),
  action: z.string().min(1).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  statusCode: z.coerce.number().int().optional(),
  ip: z.string().optional(),
});

export type ListAuditLogSchemaType = z.infer<typeof listAuditLogSchema>;

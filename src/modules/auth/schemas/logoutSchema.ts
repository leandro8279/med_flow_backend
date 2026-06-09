import z from 'zod';

export const logoutSchema = z.object({
  refreshToken: z.string().optional(),
});

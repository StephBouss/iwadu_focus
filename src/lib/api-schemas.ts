import { z } from 'zod';

export const MeSchema = z.object({
  user: z.object({ id: z.string(), email: z.string(), name: z.string() }),
  profile: z
    .object({
      id: z.string(),
      teamId: z.string().nullable(),
      role: z.string(),
      fullName: z.string().nullable(),
      phone: z.string().nullable(),
      sector: z.string().nullable(),
      onboardedAt: z.string().nullable(),
    })
    .nullable(),
});
export type Me = z.infer<typeof MeSchema>;

export const AccountExistsSchema = z.object({ exists: z.boolean() });

export const PendingSignupSavedSchema = z.object({ ok: z.literal(true) });

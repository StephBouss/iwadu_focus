import { z } from 'zod';

// Mêmes noms sur Vercel, sur Cloudflare et dans .dev.vars.
const EnvSchema = z.object({
  DATABASE_URL_APP: z.string().regex(/^postgres(ql)?:\/\//),
  NEON_AUTH_URL: z.url(),
  NEON_AUTH_COOKIE_SECRET: z.string().min(32),
});

export type ServerEnv = z.infer<typeof EnvSchema>;

export class EnvError extends Error {
  constructor(names: string[]) {
    super(`Variables manquantes ou invalides : ${names.join(', ')}`);
    this.name = 'EnvError';
  }
}

export function readServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
    throw new EnvError(names);
  }
  return { ...result.data, NEON_AUTH_URL: result.data.NEON_AUTH_URL.replace(/\/+$/, '') };
}

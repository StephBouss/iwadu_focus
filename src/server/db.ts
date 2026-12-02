import { Pool } from '@neondatabase/serverless';
import { eq, sql } from 'drizzle-orm';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from '../db/schema.js';
import type { AuthUser } from './auth.js';
import { ServiceUnavailableError } from './errors.js';

export type Profile = { id: string; teamId: string | null; role: string; fullName: string | null; onboardedAt: string | null };
export type GetProfile = (user: AuthUser) => Promise<Profile | null>;
export type AccountExists = (email: string) => Promise<boolean>;
export type Transaction = Parameters<Parameters<NeonDatabase<typeof schema>['transaction']>[0]>[0];

// Un Pool par requête, fermé à la fin : c'est la règle de Neon pour les fonctions serverless.
async function withPool<T>(url: string, fn: (pool: Pool) => Promise<T>): Promise<T> {
  const pool = new Pool({ connectionString: url });
  try {
    return await fn(pool);
  } catch (error) {
    throw new ServiceUnavailableError({ cause: error });
  } finally {
    await pool.end().catch(() => undefined);
  }
}

// Le compte iwadu_app est soumis à la RLS : chaque transaction pose l'utilisateur courant.
export function createDatabase(url: string) {
  const withUser = <T>(user: AuthUser, fn: (tx: Transaction) => Promise<T>): Promise<T> =>
    withPool(url, (pool) =>
      drizzle({ client: pool, schema }).transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.user_id', ${user.id}, true), set_config('app.user_email', ${user.email}, true)`);
        return fn(tx);
      }),
    );

  const getProfile: GetProfile = (user) =>
    withUser(user, async (tx) => {
      const rows = await tx
        .select({
          id: schema.profiles.id,
          teamId: schema.profiles.teamId,
          role: schema.profiles.role,
          fullName: schema.profiles.fullName,
          onboardedAt: schema.profiles.onboardedAt,
        })
        .from(schema.profiles)
        .where(eq(schema.profiles.userId, user.id))
        .limit(1);
      const row = rows[0];
      return row ? { ...row, onboardedAt: row.onboardedAt?.toISOString() ?? null } : null;
    });

  const accountExists: AccountExists = (email) =>
    withPool(url, async (pool) => {
      const result = await pool.query('select public.account_exists($1) as exists', [email]);
      return result.rows[0]?.exists === true;
    });

  return { withUser, getProfile, accountExists };
}

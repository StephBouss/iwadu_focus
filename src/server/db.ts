import { Pool } from '@neondatabase/serverless';
import { eq, sql } from 'drizzle-orm';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from '../db/schema.js';
import type { PendingSignup } from '../lib/signup.js';
import type { AuthUser } from './auth.js';
import { ServiceUnavailableError } from './errors.js';

export type Profile = {
  id: string;
  teamId: string | null;
  role: string;
  fullName: string | null;
  phone: string | null;
  sector: string | null;
  onboardedAt: string | null;
};
export type GetProfile = (user: AuthUser) => Promise<Profile | null>;
export type AccountExists = (email: string) => Promise<boolean>;
export type SavePendingSignup = (signup: PendingSignup) => Promise<void>;
export type Transaction = Parameters<Parameters<NeonDatabase<typeof schema>['transaction']>[0]>[0];

// Ligne rendue par public.claim_pending_signup().
export type ClaimedSignup = { first_name: string; last_name: string; phone: string; sector: string };

export function profileFromPending(row: ClaimedSignup): { fullName: string; phone: string; sector: string } {
  return { fullName: `${row.first_name} ${row.last_name}`, phone: row.phone, sector: row.sector };
}

const PROFILE_COLUMNS = {
  id: schema.profiles.id,
  teamId: schema.profiles.teamId,
  role: schema.profiles.role,
  fullName: schema.profiles.fullName,
  phone: schema.profiles.phone,
  sector: schema.profiles.sector,
  onboardedAt: schema.profiles.onboardedAt,
};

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

  // Sans profil, on reprend les informations du formulaire « Créer un compte » (ligne en attente de l'e-mail
  // du jeton) pour le créer, dans la même transaction. Sans ligne en attente (anciens comptes) : null, comme avant.
  const getProfile: GetProfile = (user) =>
    withUser(user, async (tx) => {
      const existing = await tx.select(PROFILE_COLUMNS).from(schema.profiles).where(eq(schema.profiles.userId, user.id)).limit(1);
      let row = existing[0];
      if (!row) {
        const claimed = await tx.execute<ClaimedSignup>(sql`select first_name, last_name, phone, sector from public.claim_pending_signup()`);
        const pending = claimed.rows[0];
        if (pending) {
          const inserted = await tx
            .insert(schema.profiles)
            .values({ userId: user.id, ...profileFromPending(pending) })
            .returning(PROFILE_COLUMNS);
          row = inserted[0];
        }
      }
      return row ? { ...row, onboardedAt: row.onboardedAt?.toISOString() ?? null } : null;
    });

  const accountExists: AccountExists = (email) =>
    withPool(url, async (pool) => {
      const result = await pool.query('select public.account_exists($1) as exists', [email]);
      return result.rows[0]?.exists === true;
    });

  const savePendingSignup: SavePendingSignup = (signup) =>
    withPool(url, async (pool) => {
      await pool.query('select public.save_pending_signup($1, $2, $3, $4, $5)', [
        signup.email,
        signup.firstName,
        signup.lastName,
        signup.phone,
        signup.sector,
      ]);
    });

  return { withUser, getProfile, accountExists, savePendingSignup };
}

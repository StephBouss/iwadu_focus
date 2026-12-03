import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { Pool, type PoolClient } from '@neondatabase/serverless';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase } from '../../src/server/db';

// Ce test n'utilise que la branche dev. Il est ignoré si ses variables manquent.
const vars = (existsSync('.dev.vars') ? parseEnv(readFileSync('.dev.vars', 'utf8')) : {}) as Record<string, string | undefined>;
const ownerUrl = vars.DATABASE_URL_DEV_OWNER;
const appUrl = vars.DATABASE_URL_APP;

const run = randomUUID().slice(0, 8);
const users = {
  a: `rls-a-${run}`,
  b: `rls-b-${run}`,
  admin: `rls-admin-${run}`,
  newcomer: `rls-new-${run}`,
  signupA: `rls-signup-a-${run}`,
  signupB: `rls-signup-b-${run}`,
  signupOld: `rls-signup-old-${run}`,
  signupProfile: `rls-signup-profile-${run}`,
};
// asUser pose l'e-mail `${userId}@example.invalid` : les lignes en attente utilisent la même adresse.
const emailOf = (userId: string) => `${userId}@example.invalid`;
const ids = {
  teamA: randomUUID(),
  teamB: randomUUID(),
  profileA: randomUUID(),
  profileB: randomUUID(),
  profileAdmin: randomUUID(),
  categoryB: randomUUID(),
  taskB: randomUUID(),
};

describe.skipIf(!ownerUrl || !appUrl)('isolation RLS (branche dev)', () => {
  let owner: Pool;
  let app: Pool;

  // Exécute fn comme l'API : rôle iwadu_app, utilisateur posé dans la transaction, puis annulation.
  async function asUser<T>(userId: string | null, fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await app.connect();
    try {
      await client.query('begin');
      if (userId) {
        await client.query("select set_config('app.user_id', $1, true), set_config('app.user_email', $2, true)", [userId, emailOf(userId)]);
      }
      return await fn(client);
    } finally {
      await client.query('rollback').catch(() => undefined);
      client.release();
    }
  }

  const count = async (client: PoolClient, query: string, params: unknown[] = []) =>
    Number((await client.query(query, params)).rows[0]?.count ?? -1);

  beforeAll(async () => {
    owner = new Pool({ connectionString: ownerUrl });
    app = new Pool({ connectionString: appUrl });
    await owner.query("insert into teams (id, name) values ($1, 'RLS A'), ($2, 'RLS B')", [ids.teamA, ids.teamB]);
    await owner.query(
      `insert into profiles (id, user_id, team_id, role, is_super_admin) values
        ($1, $2, $3, 'manager', false), ($4, $5, $6, 'manager', false), ($7, $8, null, 'member', true)`,
      [ids.profileA, users.a, ids.teamA, ids.profileB, users.b, ids.teamB, ids.profileAdmin, users.admin],
    );
    await owner.query("insert into categories (id, team_id, name, color) values ($1, $2, 'Secret B', 'ink')", [ids.categoryB, ids.teamB]);
    await owner.query("insert into tasks (id, team_id, title, quadrant, created_by) values ($1, $2, 'Tâche secrète B', 'do', $3)", [
      ids.taskB,
      ids.teamB,
      ids.profileB,
    ]);
  });

  afterAll(async () => {
    if (owner) {
      await owner.query('delete from tasks where team_id = any($1)', [[ids.teamA, ids.teamB]]);
      await owner.query('delete from teams where id = any($1)', [[ids.teamA, ids.teamB]]);
      await owner.query('delete from profiles where user_id = any($1)', [Object.values(users)]);
      await owner.query('delete from pending_signups where email = any($1)', [Object.values(users).map(emailOf)]);
      await owner.end();
    }
    await app?.end();
  });

  it('active la RLS, sans la forcer, sur chaque table du schéma public', async () => {
    const { rows } = await owner.query(`
      select c.relname, c.relrowsecurity, c.relforcerowsecurity,
        (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)::int as policies
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'`);
    expect(rows).toHaveLength(19);
    for (const row of rows) {
      expect(row.relrowsecurity, row.relname).toBe(true);
      expect(row.relforcerowsecurity, row.relname).toBe(false);
      // pending_signups n'a volontairement aucune politique : seules ses deux fonctions y touchent.
      if (row.relname === 'pending_signups') expect(row.policies, row.relname).toBe(0);
      else expect(row.policies, row.relname).toBeGreaterThan(0);
    }
  });

  it("donne à iwadu_app un rôle sans super-pouvoir", async () => {
    const { rows } = await owner.query(`
      select r.rolsuper, r.rolbypassrls,
        exists (select 1 from pg_roles s where s.rolname = 'neon_superuser' and pg_has_role(r.oid, s.oid, 'member')) as neon_superuser
      from pg_roles r where r.rolname = 'iwadu_app'`);
    expect(rows[0]).toEqual({ rolsuper: false, rolbypassrls: false, neon_superuser: false });
  });

  it("ne montre rien sans utilisateur posé", async () => {
    await asUser(null, async (client) => {
      expect(await count(client, 'select count(*) from tasks where id = $1', [ids.taskB])).toBe(0);
      expect(await count(client, 'select count(*) from profiles')).toBe(0);
    });
  });

  it("empêche A de voir les tâches, catégories et profils de B", async () => {
    await asUser(users.a, async (client) => {
      expect(await count(client, 'select count(*) from tasks where team_id = $1', [ids.teamB])).toBe(0);
      expect(await count(client, 'select count(*) from categories where team_id = $1', [ids.teamB])).toBe(0);
      expect(await count(client, 'select count(*) from profiles where id = $1', [ids.profileB])).toBe(0);
      expect(await count(client, 'select count(*) from teams where id = $1', [ids.teamB])).toBe(0);
      expect(await count(client, 'select count(*) from profiles where id = $1', [ids.profileA])).toBe(1);
    });
    await asUser(users.b, async (client) => {
      expect(await count(client, 'select count(*) from tasks where id = $1', [ids.taskB])).toBe(1);
    });
  });

  it("empêche A d'écrire dans l'espace de B", async () => {
    await expect(
      asUser(users.a, (client) =>
        client.query("insert into tasks (team_id, title, quadrant, created_by) values ($1, 'Intrusion', 'do', $2)", [ids.teamB, ids.profileA]),
      ),
    ).rejects.toThrow(/row-level security/);
    await asUser(users.a, async (client) => {
      const result = await client.query("update tasks set title = 'Modifiée' where id = $1", [ids.taskB]);
      expect(result.rowCount).toBe(0);
    });
  });

  it("empêche de se donner super-admin, un rôle ou un espace", async () => {
    await expect(asUser(users.a, (client) => client.query('update profiles set is_super_admin = true where id = $1', [ids.profileA]))).rejects.toThrow(
      /permission denied/,
    );
    await expect(asUser(users.a, (client) => client.query("update profiles set team_id = $1 where id = $2", [ids.teamB, ids.profileA]))).rejects.toThrow(
      /permission denied/,
    );
    await expect(
      asUser(users.newcomer, (client) => client.query('insert into profiles (user_id, is_super_admin) values ($1, true)', [users.newcomer])),
    ).rejects.toThrow(/row-level security/);
    await expect(
      asUser(users.newcomer, (client) => client.query('insert into profiles (user_id, team_id) values ($1, $2)', [users.newcomer, ids.teamB])),
    ).rejects.toThrow(/row-level security/);
  });

  it('laisse un nouvel utilisateur créer son propre profil simple', async () => {
    await asUser(users.newcomer, async (client) => {
      const result = await client.query("insert into profiles (user_id, full_name) values ($1, 'Nouveau')", [users.newcomer]);
      expect(result.rowCount).toBe(1);
    });
  });

  it('remplit admin_stats pour le super-admin seulement, sans contenu de tâche', async () => {
    await asUser(users.a, async (client) => {
      expect(await count(client, 'select count(*) from admin_stats')).toBe(0);
    });
    await asUser(users.admin, async (client) => {
      const { rows } = await client.query('select * from admin_stats where profile_id = $1', [ids.profileB]);
      expect(rows).toHaveLength(1);
      expect(Number(rows[0].tasks_todo)).toBe(1);
      expect(Object.keys(rows[0])).not.toContain('title');
    });
  });

  it("répond à account_exists sans donner accès aux utilisateurs de Neon Auth", async () => {
    await asUser(null, async (client) => {
      const { rows } = await client.query("select public.account_exists('personne-inconnue@example.invalid') as exists");
      expect(rows[0]?.exists).toBe(false);
    });
    await expect(asUser(null, (client) => client.query('select 1 from neon_auth."user" limit 1'))).rejects.toThrow(/permission denied/);
  });

  describe('inscriptions en attente', () => {
    // Hors transaction annulée : la ligne doit survivre jusqu'à l'appel de claim, comme entre le formulaire et le lien.
    const save = (userId: string, phone = '+24106123456') =>
      app.query("select public.save_pending_signup($1, 'Awa', 'Ndong', $2, 'sante')", [emailOf(userId), phone]);
    const claim = (userId: string | null) => asUser(userId, async (client) => (await client.query('select * from public.claim_pending_signup()')).rows);

    it("interdit à iwadu_app de lire ou d'écrire pending_signups directement", async () => {
      for (const query of [
        'select count(*) from pending_signups',
        "insert into pending_signups (email, first_name, last_name, phone, sector) values ('x@example.invalid', 'X', 'Y', '+33612345678', 'autre')",
        "update pending_signups set phone = '+33612345678'",
        'delete from pending_signups',
      ]) {
        await expect(asUser(users.a, (client) => client.query(query)), query).rejects.toThrow(/permission denied/);
      }
      const { rows } = await owner.query(
        "select has_table_privilege('iwadu_app', 'public.pending_signups', 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER') as any_privilege",
      );
      expect(rows[0]?.any_privilege).toBe(false);
    });

    it("remplace la ligne d'un même e-mail et refuse une valeur hors règle", async () => {
      await save(users.signupA, '+33612345678');
      await save(users.signupA);
      const { rows } = await owner.query('select phone from pending_signups where email = $1', [emailOf(users.signupA)]);
      expect(rows).toEqual([{ phone: '+24106123456' }]);
      await expect(app.query("select public.save_pending_signup('z@example.invalid', 'Z', 'Z', '0612', 'autre')")).rejects.toThrow(/check constraint/);
      await expect(app.query("select public.save_pending_signup('z@example.invalid', 'Z', 'Z', '+33612345678', 'pirate')")).rejects.toThrow(
        /check constraint/,
      );
    });

    it("ne rend que la ligne de l'e-mail du jeton", async () => {
      await save(users.signupA);
      await save(users.signupB, '+33612345678');
      expect(await claim(null)).toEqual([]);
      expect(await claim(users.a)).toEqual([]);
      expect(await claim(users.signupB)).toEqual([{ first_name: 'Awa', last_name: 'Ndong', phone: '+33612345678', sector: 'sante' }]);
      // claim a été annulé avec sa transaction : la ligne de A est toujours là, celle de B aussi.
      const { rows } = await owner.query('select email from pending_signups where email = any($1) order by email', [
        [emailOf(users.signupA), emailOf(users.signupB)],
      ]);
      expect(rows).toHaveLength(2);
    });

    it("supprime la ligne qu'elle rend", async () => {
      await save(users.signupA);
      const client = await app.connect();
      try {
        await client.query("select set_config('app.user_email', $1, false)", [emailOf(users.signupA)]);
        expect((await client.query('select * from public.claim_pending_signup()')).rows).toHaveLength(1);
        expect((await client.query('select * from public.claim_pending_signup()')).rows).toHaveLength(0);
      } finally {
        await client.query("select set_config('app.user_email', '', false)");
        client.release();
      }
    });

    it("ne rend pas une ligne de plus de 24 h", async () => {
      await owner.query(
        "insert into pending_signups (email, first_name, last_name, phone, sector, created_at) values ($1, 'Vieux', 'Compte', '+33612345678', 'autre', now() - interval '25 hours')",
        [emailOf(users.signupOld)],
      );
      expect(await claim(users.signupOld)).toEqual([]);
    });

    it('crée le profil depuis la ligne en attente au premier /api/me, comme l’API', async () => {
      const database = createDatabase(appUrl as string);
      const user = { id: users.signupProfile, email: emailOf(users.signupProfile), name: 'Awa' };
      expect(await database.getProfile(user)).toBeNull();
      await save(users.signupProfile);
      const created = await database.getProfile(user);
      expect(created).toMatchObject({ fullName: 'Awa Ndong', phone: '+24106123456', sector: 'sante', teamId: null, role: 'member' });
      const { rows } = await owner.query('select count(*)::int as count from pending_signups where email = $1', [user.email]);
      expect(rows[0]?.count).toBe(0);
      // Deuxième appel : le même profil, sans nouvelle ligne.
      expect(await database.getProfile(user)).toEqual(created);
    });
  });
});

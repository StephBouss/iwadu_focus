import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import { ownerUrlName, parseTarget, readDevVars, requireVar } from './env-file';

// npm run db:migrate -- dev|main : applique les migrations avec le propriétaire,
// puis pose le mot de passe d'iwadu_app. Aucune valeur n'est affichée.
async function main(): Promise<void> {
  const target = parseTarget(process.argv[2]);
  const { vars } = readDevVars();
  const ownerUrl = requireVar(vars, ownerUrlName(target));
  const password = requireVar(vars, 'IWADU_APP_PASSWORD');
  if (!/^[A-Za-z0-9_-]{32,}$/.test(password)) {
    throw new Error("IWADU_APP_PASSWORD doit faire au moins 32 caractères (lettres, chiffres, - et _). Relance npm run secrets:init.");
  }
  const pool = new Pool({ connectionString: ownerUrl });
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: 'drizzle' });
    // Le mot de passe ne contient que [A-Za-z0-9_-] (vérifié plus haut) : pas d'échappement nécessaire.
    await pool.query(`ALTER ROLE iwadu_app WITH PASSWORD '${password}'`);
    console.log(`Migrations appliquées sur ${target}. Mot de passe d'iwadu_app mis à jour.`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Erreur inconnue.');
  process.exit(1);
});

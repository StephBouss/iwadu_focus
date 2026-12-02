import { defineConfig } from 'drizzle-kit';

// Drizzle Kit ne fait que générer les fichiers SQL : il n'a pas besoin d'adresse de base.
// Les migrations sont appliquées par scripts/db.ts.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
});

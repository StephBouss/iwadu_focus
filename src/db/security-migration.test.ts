import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sqlText = readFileSync('drizzle/0001_security.sql', 'utf8');
const viewText = sqlText.slice(sqlText.indexOf('CREATE VIEW public.admin_stats'));

describe('migration de sécurité', () => {
  it("crée iwadu_app sans droit de contourner la RLS", () => {
    expect(sqlText).toContain('CREATE ROLE iwadu_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS');
  });
  it("ne force pas la RLS (la vue admin_stats en a besoin)", () => {
    expect(sqlText).not.toMatch(/FORCE ROW LEVEL SECURITY/i);
  });
  it('fixe le search_path de chaque fonction SECURITY DEFINER', () => {
    const definers = sqlText.split('CREATE FUNCTION').slice(1).filter((block) => block.includes('SECURITY DEFINER'));
    expect(definers.length).toBe(5);
    for (const block of definers) expect(block).toContain('SET search_path = pg_catalog, pg_temp');
  });
  it('ne montre jamais le contenu des tâches dans admin_stats', () => {
    expect(viewText.length).toBeGreaterThan(0);
    expect(viewText).not.toMatch(/\btitle\b|\bdescription\b/);
    expect(viewText).toContain('WHERE public.is_super_admin()');
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sqlText = readFileSync('drizzle/0002_pending_signups.sql', 'utf8');
const functionBlocks = sqlText.split('CREATE FUNCTION').slice(1);

describe('migration des inscriptions en attente', () => {
  it('active la RLS sans aucune politique ni droit direct pour iwadu_app', () => {
    expect(sqlText).toContain('ALTER TABLE public.pending_signups ENABLE ROW LEVEL SECURITY');
    expect(sqlText).toContain('REVOKE ALL ON public.pending_signups FROM iwadu_app');
    expect(sqlText).not.toMatch(/CREATE POLICY/i);
    expect(sqlText).not.toMatch(/GRANT [A-Z, ]+ ON (TABLE )?public\.pending_signups/i);
    expect(sqlText).not.toMatch(/FORCE ROW LEVEL SECURITY/i);
  });

  it('crée deux fonctions SECURITY DEFINER au search_path figé', () => {
    expect(functionBlocks).toHaveLength(2);
    expect(functionBlocks[0]).toContain('public.save_pending_signup(');
    expect(functionBlocks[1]).toContain('public.claim_pending_signup()');
    for (const block of functionBlocks) {
      expect(block).toContain('SECURITY DEFINER');
      expect(block).toContain('SET search_path = pg_catalog, pg_temp');
    }
  });

  it("limite à 24 h et à l'e-mail du jeton", () => {
    expect(functionBlocks[0]).toContain("created_at < now() - interval '24 hours'");
    expect(functionBlocks[1]).toContain('public.current_user_email()');
    expect(functionBlocks[1]).toContain("created_at > now() - interval '24 hours'");
  });

  it("n'ouvre l'exécution qu'à iwadu_app", () => {
    expect(sqlText).toContain('REVOKE EXECUTE ON FUNCTION public.save_pending_signup(text, text, text, text, text), public.claim_pending_signup() FROM PUBLIC');
    expect(sqlText).toContain('GRANT EXECUTE ON FUNCTION public.save_pending_signup(text, text, text, text, text), public.claim_pending_signup() TO iwadu_app');
  });
});

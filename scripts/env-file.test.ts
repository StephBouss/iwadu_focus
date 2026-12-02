import { describe, expect, it } from 'vitest';
import { buildAppUrl, generateSecret, ownerUrlName, parseTarget, requireVar, upsertEnvVar } from './env-file';

describe('upsertEnvVar', () => {
  it('ajoute une variable absente en fin de fichier', () => {
    expect(upsertEnvVar('A=1\n', 'B', '2')).toBe('A=1\nB=2\n');
    expect(upsertEnvVar('A=1', 'B', '2')).toBe('A=1\nB=2\n');
    expect(upsertEnvVar('', 'B', '2')).toBe('B=2\n');
  });
  it('remplace une variable existante sans la dupliquer', () => {
    expect(upsertEnvVar('A=1\nB=\nC=3\n', 'B', '2')).toBe('A=1\nB=2\nC=3\n');
  });
  it('garde les caractères spéciaux de la valeur tels quels', () => {
    expect(upsertEnvVar('B=old\n', 'B', 'x$&y')).toBe('B=x$&y\n');
  });
});

describe('generateSecret', () => {
  it('produit 40 caractères sûrs pour une URL', () => {
    const secret = generateSecret();
    expect(secret).toMatch(/^[A-Za-z0-9_-]{40}$/);
    expect(generateSecret()).not.toBe(secret);
  });
});

describe('buildAppUrl', () => {
  it("remplace l'utilisateur et le mot de passe et garde le reste", () => {
    const owner = 'postgresql://neondb_owner:ancien@ep-test-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
    expect(buildAppUrl(owner, 'nouveau_mot-de-passe')).toBe(
      'postgresql://iwadu_app:nouveau_mot-de-passe@ep-test-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
    );
  });
  it("refuse une adresse invalide sans l'afficher", () => {
    expect(() => buildAppUrl('pas-une-adresse-secrete', 'x')).toThrow("L'adresse de connexion n'est pas valide.");
  });
});

describe('parseTarget et requireVar', () => {
  it('accepte dev ou main', () => {
    expect(parseTarget('dev')).toBe('dev');
    expect(parseTarget('main')).toBe('main');
    expect(() => parseTarget('prod')).toThrow('Indique la branche : dev ou main.');
    expect(() => parseTarget(undefined)).toThrow('Indique la branche : dev ou main.');
  });
  it("donne le nom de l'adresse propriétaire", () => {
    expect(ownerUrlName('dev')).toBe('DATABASE_URL_DEV_OWNER');
    expect(ownerUrlName('main')).toBe('DATABASE_URL_MAIN_OWNER');
  });
  it('signale une variable vide par son nom seulement', () => {
    expect(requireVar({ A: 'valeur' }, 'A')).toBe('valeur');
    expect(() => requireVar({ A: '' }, 'A')).toThrow('A manque dans .dev.vars.');
  });
});

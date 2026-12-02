import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

export const DEV_VARS_FILE = '.dev.vars';

export type Target = 'dev' | 'main';

export function parseTarget(arg: string | undefined): Target {
  if (arg === 'dev' || arg === 'main') return arg;
  throw new Error('Indique la branche : dev ou main.');
}

export function ownerUrlName(target: Target): string {
  return target === 'dev' ? 'DATABASE_URL_DEV_OWNER' : 'DATABASE_URL_MAIN_OWNER';
}

export function requireVar(vars: Record<string, string | undefined>, name: string): string {
  const value = vars[name];
  if (!value) throw new Error(`${name} manque dans .dev.vars.`);
  return value;
}

// Lit .dev.vars sans jamais afficher son contenu.
export function readDevVars(): { text: string; vars: Record<string, string> } {
  if (!existsSync(DEV_VARS_FILE)) {
    throw new Error('.dev.vars est introuvable. Copie .dev.vars.example en .dev.vars, puis remplis les adresses.');
  }
  const text = readFileSync(DEV_VARS_FILE, 'utf8');
  return { text, vars: parseEnv(text) as Record<string, string> };
}

export function upsertEnvVar(text: string, name: string, value: string): string {
  const line = `${name}=${value}`;
  const pattern = new RegExp(`^${name}=.*$`, 'm');
  if (pattern.test(text)) return text.replace(pattern, () => line);
  const separator = text === '' || text.endsWith('\n') ? '' : '\n';
  return `${text}${separator}${line}\n`;
}

export function generateSecret(): string {
  return randomBytes(30).toString('base64url');
}

export function buildAppUrl(ownerUrl: string, password: string): string {
  let url: URL;
  try {
    url = new URL(ownerUrl);
  } catch {
    throw new Error("L'adresse de connexion n'est pas valide.");
  }
  url.username = 'iwadu_app';
  url.password = password;
  return url.toString();
}

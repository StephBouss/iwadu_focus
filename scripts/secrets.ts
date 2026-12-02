import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { buildAppUrl, DEV_VARS_FILE, generateSecret, ownerUrlName, parseTarget, readDevVars, requireVar, upsertEnvVar } from './env-file';

// npm run secrets:init : crée les secrets locaux manquants, sans rien afficher.
function init(): void {
  const { text: initialText, vars } = readDevVars();
  let text = initialText;
  requireVar(vars, 'DATABASE_URL_DEV_OWNER');
  for (const name of ['IWADU_APP_PASSWORD', 'NEON_AUTH_COOKIE_SECRET']) {
    if (!vars[name]) text = upsertEnvVar(text, name, generateSecret());
  }
  const password = /^IWADU_APP_PASSWORD=(.*)$/m.exec(text)?.[1] ?? '';
  text = upsertEnvVar(text, 'DATABASE_URL_APP', buildAppUrl(requireVar(vars, 'DATABASE_URL_DEV_OWNER'), password));
  writeFileSync(DEV_VARS_FILE, text);
  console.log('.dev.vars est prêt (aucune valeur affichée).');
}

function copyToClipboard(value: string): void {
  const [command, args] =
    process.platform === 'win32' ? ['clip', []] : process.platform === 'darwin' ? ['pbcopy', []] : ['xclip', ['-selection', 'clipboard']];
  const result = spawnSync(command as string, args as string[], { input: value });
  if (result.status !== 0) throw new Error('Impossible de copier dans le presse-papiers.');
}

// npm run secret:copy -- <NOM> [dev|main] : copie une valeur pour la coller dans Vercel.
function copy(name: string | undefined, targetArg: string | undefined): void {
  const target = parseTarget(targetArg ?? 'dev');
  const { vars } = readDevVars();
  let value: string;
  if (name === 'DATABASE_URL_APP') {
    value = buildAppUrl(requireVar(vars, ownerUrlName(target)), requireVar(vars, 'IWADU_APP_PASSWORD'));
  } else if (name === 'NEON_AUTH_COOKIE_SECRET') {
    value = target === 'main' ? generateSecret() : requireVar(vars, 'NEON_AUTH_COOKIE_SECRET');
  } else {
    throw new Error('Valeurs possibles : DATABASE_URL_APP, NEON_AUTH_COOKIE_SECRET.');
  }
  copyToClipboard(value);
  console.log(`${name} (${target}) est copié dans le presse-papiers. Colle-le dans Vercel.`);
}

const [command, name, target] = process.argv.slice(2);
try {
  if (command === 'init') init();
  else if (command === 'copy') copy(name, target);
  else throw new Error('Commandes possibles : init, copy.');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Erreur inconnue.');
  process.exit(1);
}

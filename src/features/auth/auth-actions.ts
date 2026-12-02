import { ApiError, apiFetch } from '../../lib/api';
import { AccountExistsSchema } from '../../lib/api-schemas';
import { authClient } from '../../lib/auth-client';
import { MESSAGES } from '../../lib/messages';

// Les types de @neon/auth 0.8.2 n'exposent pas signIn.magicLink, alors que le plugin est bien chargé à l'exécution.
type MagicLinkInput = { email: string; name?: string; callbackURL: string; errorCallbackURL: string };
type MagicLinkResult = { error: { status?: number } | null };
const requestMagicLink = (input: MagicLinkInput) =>
  (authClient.signIn as unknown as { magicLink: (input: MagicLinkInput) => Promise<MagicLinkResult> }).magicLink(input);

// Jeton Neon Auth (15 minutes, renouvelé par le client) pour appeler /api/*.
export async function getAccessToken(): Promise<string | null> {
  const { data } = await authClient.getSession();
  return data?.session.token ?? null;
}

export async function accountExists(email: string): Promise<boolean> {
  const { exists } = await apiFetch('/api/account/exists', AccountExistsSchema, { method: 'POST', body: { email } });
  return exists;
}

// Le prénom n'est envoyé qu'à la création de compte : Neon Auth crée le compte quand le lien est touché.
export async function sendMagicLink(email: string, name?: string): Promise<void> {
  const origin = window.location.origin;
  let result: MagicLinkResult;
  try {
    result = await requestMagicLink({
      email,
      ...(name ? { name } : {}),
      callbackURL: `${origin}/`,
      errorCallbackURL: `${origin}/connexion?erreur=lien`,
    });
  } catch {
    throw new ApiError(navigator.onLine ? MESSAGES.sendFailed : MESSAGES.offline, 0);
  }
  if (result.error) throw new ApiError(MESSAGES.sendFailed, result.error.status ?? 0);
}

export async function signOut(): Promise<void> {
  await authClient.signOut();
}

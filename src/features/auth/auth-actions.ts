import { ApiError, apiFetch } from '../../lib/api';
import { AccountExistsSchema, PendingSignupSavedSchema } from '../../lib/api-schemas';
import { authClient } from '../../lib/auth-client';
import { asJwt } from '../../lib/jwt-shape';
import { MESSAGES } from '../../lib/messages';
import type { SignupInput } from '../../lib/signup';

// Les types de @neon/auth 0.8.2 n'exposent pas signIn.magicLink, alors que le plugin est bien chargé à l'exécution.
type MagicLinkInput = { email: string; name?: string; callbackURL: string; errorCallbackURL: string };
type MagicLinkResult = { error: { status?: number } | null };
const requestMagicLink = (input: MagicLinkInput) =>
  (authClient.signIn as unknown as { magicLink: (input: MagicLinkInput) => Promise<MagicLinkResult> }).magicLink(input);

// Le relais répond parfois depuis son cookie de cache, sans l'en-tête set-auth-jwt : le client garde alors
// le jeton de session opaque. disableCookieCache oblige le relais à interroger Neon Auth, qui renvoie le JWT.
const FRESH_SESSION = { query: { disableCookieCache: true } };
// En-tête lu par le client Neon pour sauter son cache mémoire (retiré avant l'envoi).
const SKIP_CLIENT_CACHE = { headers: { 'X-Force-Fetch': 'true' } };

// Jeton Neon Auth (JWT de 15 minutes) pour appeler /api/*. null s'il n'y a pas de session.
export async function getAccessToken(): Promise<string | null> {
  const { data } = await authClient.getSession(FRESH_SESSION);
  if (!data?.session) return null;
  const token = asJwt(data.session.token);
  if (token) return token;
  // Le cache mémoire du client contenait le jeton opaque : on redemande une fois à Neon Auth.
  const retry = await authClient.getSession({ ...FRESH_SESSION, fetchOptions: SKIP_CLIENT_CACHE });
  if (!retry.data?.session) return null;
  const retried = asJwt(retry.data.session.token);
  // Session présente mais sans JWT : erreur visible avec « Réessayer », pas un renvoi muet vers /connexion.
  if (!retried) throw new ApiError(MESSAGES.unavailable, 503);
  return retried;
}

export async function accountExists(email: string): Promise<boolean> {
  const { exists } = await apiFetch('/api/account/exists', AccountExistsSchema, { method: 'POST', body: { email } });
  return exists;
}

// Garde le formulaire « Créer un compte » côté serveur jusqu'au clic sur le lien (409 si le compte existe déjà).
export async function savePendingSignup(input: SignupInput): Promise<void> {
  await apiFetch('/api/signup/pending', PendingSignupSavedSchema, { method: 'POST', body: input });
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

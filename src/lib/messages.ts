// Messages affichés à l'utilisateur, partagés par l'API et le navigateur.
export const MESSAGES = {
  sessionExpired: 'Ta session a expiré. Reconnecte-toi.',
  unavailable: 'Le service est momentanément indisponible. Réessaie dans un instant.',
  offline: 'Pas de connexion internet. Vérifie ton réseau puis réessaie.',
  unexpected: 'Une erreur est survenue. Réessaie.',
  notFound: 'Adresse inconnue.',
  linkInvalid: "Ce lien n'est plus valable. Demande un nouveau lien.",
  invalidEmail: "Cette adresse e-mail n'est pas valide.",
  missingName: 'Indique ton prénom.',
  tooManyAttempts: "Trop d'essais. Réessaie dans quelques minutes.",
  noAccount: "Aucun compte avec cette adresse. Crée d'abord ton compte.",
  accountExists: 'Un compte existe déjà avec cette adresse. Connecte-toi.',
  sendFailed: "Le lien n'a pas pu être envoyé. Réessaie.",
} as const;

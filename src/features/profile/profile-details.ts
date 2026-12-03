import type { Me } from '../../lib/api-schemas';
import { formatPhone } from '../../lib/phone';
import { sectorLabel } from '../../lib/sectors';

export const NOT_PROVIDED = 'Non renseigné';

export type ProfileDetail = { label: string; value: string };

// Lignes de la carte Profil. La modification arrive à l'étape 1C.
export function profileDetails({ user, profile }: Me): ProfileDetail[] {
  const phone = profile?.phone;
  return [
    { label: 'Nom', value: profile?.fullName || user.name || NOT_PROVIDED },
    { label: 'E-mail', value: user.email },
    { label: 'Téléphone', value: phone ? formatPhone(phone) : NOT_PROVIDED },
    { label: 'Secteur', value: sectorLabel(profile?.sector ?? null) ?? NOT_PROVIDED },
  ];
}

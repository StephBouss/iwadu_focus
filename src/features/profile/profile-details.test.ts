import { describe, expect, it } from 'vitest';
import type { Me } from '../../lib/api-schemas';
import { profileDetails } from './profile-details';

const user = { id: 'u', email: 'awa@gmail.com', name: 'Awa' };
const profile = { id: 'p', teamId: null, role: 'member', fullName: 'Awa Ndong', phone: '+24106123456', sector: 'sante', onboardedAt: null };

describe('profileDetails', () => {
  it('affiche nom complet, e-mail, téléphone lisible et libellé du secteur', () => {
    const me: Me = { user, profile };
    expect(profileDetails(me)).toEqual([
      { label: 'Nom', value: 'Awa Ndong' },
      { label: 'E-mail', value: 'awa@gmail.com' },
      { label: 'Téléphone', value: '+241 06 12 34 56' },
      { label: 'Secteur', value: 'Santé' },
    ]);
  });

  it('écrit « Non renseigné » pour un champ vide ou un profil absent', () => {
    expect(profileDetails({ user: { ...user, name: '' }, profile: null })).toEqual([
      { label: 'Nom', value: 'Non renseigné' },
      { label: 'E-mail', value: 'awa@gmail.com' },
      { label: 'Téléphone', value: 'Non renseigné' },
      { label: 'Secteur', value: 'Non renseigné' },
    ]);
    expect(profileDetails({ user, profile: { ...profile, fullName: null, phone: null, sector: 'inconnu' } })).toEqual([
      { label: 'Nom', value: 'Awa' },
      { label: 'E-mail', value: 'awa@gmail.com' },
      { label: 'Téléphone', value: 'Non renseigné' },
      { label: 'Secteur', value: 'Non renseigné' },
    ]);
  });
});

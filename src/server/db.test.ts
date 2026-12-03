import { describe, expect, it } from 'vitest';
import { profileFromPending } from './db';

describe('profileFromPending', () => {
  it('remplit le profil depuis la ligne en attente', () => {
    expect(profileFromPending({ first_name: 'Awa', last_name: 'Ndong', phone: '+24106123456', sector: 'sante' })).toEqual({
      fullName: 'Awa Ndong',
      phone: '+24106123456',
      sector: 'sante',
    });
  });
});

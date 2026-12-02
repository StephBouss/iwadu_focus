import { describe, expect, it } from 'vitest';
import { dayMood, dayOfYear, firstName, formatDayTime, greeting, MOOD_EMOJI, moodMessage } from './greeting';

describe('greeting', () => {
  it.each([
    [0, 'late'],
    [4, 'late'],
    [5, 'morning'],
    [11, 'morning'],
    [12, 'afternoon'],
    [17, 'afternoon'],
    [18, 'evening'],
    [21, 'evening'],
    [22, 'late'],
    [23, 'late'],
  ])('heure %i', (hour, kind) => {
    const text = greeting(hour, 'Steph');
    const expected = {
      morning: 'Bonjour Steph ☀️',
      afternoon: 'Bon après-midi Steph',
      evening: 'Bonsoir Steph',
      late: 'Il se fait tard, Steph. Pense à te reposer 🌙',
    }[kind];
    expect(text).toBe(expected);
  });

  it('limites 4h59 / 5h00 / 11h59 / 12h00 / 17h59 / 18h00 / 21h59 / 22h00', () => {
    expect(greeting(4.99, 'A')).toContain('tard');
    expect(greeting(5, 'A')).toContain('Bonjour');
    expect(greeting(11.99, 'A')).toContain('Bonjour');
    expect(greeting(12, 'A')).toContain('après-midi');
    expect(greeting(17.99, 'A')).toContain('après-midi');
    expect(greeting(18, 'A')).toContain('Bonsoir');
    expect(greeting(21.99, 'A')).toContain('Bonsoir');
    expect(greeting(22, 'A')).toContain('tard');
  });

  it('sans prénom, la salutation reste correcte', () => {
    expect(greeting(8, '')).toBe('Bonjour ☀️');
    expect(greeting(14, '')).toBe('Bon après-midi');
    expect(greeting(19, '')).toBe('Bonsoir');
    expect(greeting(23, '')).toBe('Il se fait tard. Pense à te reposer 🌙');
  });
});

describe('firstName', () => {
  it('prend le premier mot', () => {
    expect(firstName('Steph Boussougou')).toBe('Steph');
    expect(firstName('  Marie   Claire ')).toBe('Marie');
  });
  it('renvoie une chaîne vide si le nom est vide', () => {
    expect(firstName('')).toBe('');
    expect(firstName('   ')).toBe('');
  });
});

describe('formatDayTime', () => {
  it('affiche le jour avec majuscule, la date et l\'heure sur 24 h', () => {
    expect(formatDayTime(new Date(2026, 11, 2, 18, 5))).toBe('Mercredi 2 décembre · 18:05');
  });
  it('complète les minutes et les heures', () => {
    expect(formatDayTime(new Date(2026, 11, 7, 7, 3))).toBe('Lundi 7 décembre · 07:03');
  });
});

describe('dayMood', () => {
  const base = { availableMinutes: 360, overdueCount: 0 };

  it('calme sous 50 %', () => {
    expect(dayMood({ ...base, estimatedMinutes: 0 })).toBe('calme');
    expect(dayMood({ ...base, estimatedMinutes: 179 })).toBe('calme');
  });
  it('rythme à partir de 50 % exactement jusqu\'à 85 % inclus', () => {
    expect(dayMood({ ...base, estimatedMinutes: 180 })).toBe('rythme');
    expect(dayMood({ ...base, estimatedMinutes: 306 })).toBe('rythme'); // 85 %
  });
  it('rempli au-dessus de 85 % jusqu\'à 100 % inclus', () => {
    expect(dayMood({ ...base, estimatedMinutes: 307 })).toBe('rempli');
    expect(dayMood({ ...base, estimatedMinutes: 360 })).toBe('rempli'); // 100 %
  });
  it('déborde au-dessus de 100 %', () => {
    expect(dayMood({ ...base, estimatedMinutes: 361 })).toBe('deborde');
  });
  it('déborde dès qu\'une tâche est en retard', () => {
    expect(dayMood({ ...base, estimatedMinutes: 0, overdueCount: 1 })).toBe('deborde');
  });
  it('temps disponible nul ou négatif', () => {
    expect(dayMood({ estimatedMinutes: 30, availableMinutes: 0, overdueCount: 0 })).toBe('deborde');
    expect(dayMood({ estimatedMinutes: 30, availableMinutes: -60, overdueCount: 0 })).toBe('deborde');
    expect(dayMood({ estimatedMinutes: 0, availableMinutes: 0, overdueCount: 0 })).toBe('calme');
    expect(dayMood({ estimatedMinutes: 0, availableMinutes: -10, overdueCount: 0 })).toBe('calme');
  });
});

describe('MOOD_EMOJI', () => {
  it('associe un émoji à chaque niveau', () => {
    expect(MOOD_EMOJI).toEqual({ calme: '😌', rythme: '💪', rempli: '⚡', deborde: '🤗' });
  });
});

describe('moodMessage', () => {
  const evenDay = new Date(2026, 0, 2); // jour 2 : pair
  const oddDay = new Date(2026, 0, 3); // jour 3 : impair

  it('calcule le jour de l\'année', () => {
    expect(dayOfYear(new Date(2026, 0, 1))).toBe(1);
    expect(dayOfYear(evenDay)).toBe(2);
    expect(dayOfYear(new Date(2026, 11, 31))).toBe(365);
  });
  it('jour pair : première phrase', () => {
    expect(moodMessage('calme', evenDay)).toBe('Belle journée en vue. Prends le temps de bien faire ce qui compte pour toi.');
    expect(moodMessage('rythme', evenDay)).toBe('Tu tiens le bon rythme. Une chose à la fois, et tout va se faire.');
    expect(moodMessage('rempli', evenDay)).toBe('Journée bien remplie, mais tu en es capable. Commence par la plus importante, le reste suivra.');
    expect(moodMessage('deborde', evenDay)).toBe("Respire, tu n'as pas à tout faire seul·e. Reporte ou délègue une tâche, et le reste devient possible.");
  });
  it('jour impair : seconde phrase', () => {
    expect(moodMessage('calme', oddDay)).toBe('Tout est sous contrôle. Avance à ton rythme, tu es sur la bonne voie.');
    expect(moodMessage('rythme', oddDay)).toBe('Belle énergie aujourd\'hui ! Garde ce cap, tu avances bien.');
    expect(moodMessage('rempli', oddDay)).toBe('Petit coup d\'accélérateur ! Règle la tâche clé maintenant, tu te sentiras plus léger·e.');
    expect(moodMessage('deborde', oddDay)).toBe("Grosse journée, et c'est normal d'avoir besoin d'aide. Choisis une tâche à confier ou à reporter, tu vas y arriver.");
  });
  it('la phrase ne change pas dans la journée', () => {
    expect(moodMessage('calme', new Date(2026, 0, 2, 0, 1))).toBe(moodMessage('calme', new Date(2026, 0, 2, 23, 59)));
  });
});

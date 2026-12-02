export type Mood = 'calme' | 'rythme' | 'rempli' | 'deborde';

export const MOOD_EMOJI: Record<Mood, string> = { calme: '😌', rythme: '💪', rempli: '⚡', deborde: '🤗' };

const MESSAGES: Record<Mood, [string, string]> = {
  calme: [
    'Belle journée en vue. Prends le temps de bien faire ce qui compte pour toi.',
    'Tout est sous contrôle. Avance à ton rythme, tu es sur la bonne voie.',
  ],
  rythme: [
    'Tu tiens le bon rythme. Une chose à la fois, et tout va se faire.',
    "Belle énergie aujourd'hui ! Garde ce cap, tu avances bien.",
  ],
  rempli: [
    'Journée bien remplie, mais tu en es capable. Commence par la plus importante, le reste suivra.',
    "Petit coup d'accélérateur ! Règle la tâche clé maintenant, tu te sentiras plus léger·e.",
  ],
  deborde: [
    "Respire, tu n'as pas à tout faire seul·e. Reporte ou délègue une tâche, et le reste devient possible.",
    "Grosse journée, et c'est normal d'avoir besoin d'aide. Choisis une tâche à confier ou à reporter, tu vas y arriver.",
  ],
};

// Premier mot du nom complet ; chaîne vide si le nom est vide.
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? '';
}

// `hour` est l'heure locale (0 à 23, fractions admises : 4.99 = 4 h 59).
export function greeting(hour: number, name: string): string {
  const withName = (text: string) => (name ? `${text} ${name}` : text);
  if (hour >= 5 && hour < 12) return `${withName('Bonjour')} ☀️`;
  if (hour >= 12 && hour < 18) return withName('Bon après-midi');
  if (hour >= 18 && hour < 22) return withName('Bonsoir');
  return `Il se fait tard${name ? `, ${name}` : ''}. Pense à te reposer 🌙`;
}

const DAY_FORMAT = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const TIME_FORMAT = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// « Mercredi 2 décembre · 18:05 »
export function formatDayTime(date: Date): string {
  const day = DAY_FORMAT.format(date);
  return `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${TIME_FORMAT.format(date)}`;
}

export function dayMood({
  estimatedMinutes,
  availableMinutes,
  overdueCount,
}: {
  estimatedMinutes: number;
  availableMinutes: number;
  overdueCount: number;
}): Mood {
  if (overdueCount > 0) return 'deborde';
  if (availableMinutes <= 0) return estimatedMinutes > 0 ? 'deborde' : 'calme';
  // Comparaisons en entiers pour éviter les erreurs d'arrondi aux seuils exacts.
  const load = estimatedMinutes * 100;
  if (load > availableMinutes * 100) return 'deborde';
  if (load > availableMinutes * 85) return 'rempli';
  if (load >= availableMinutes * 50) return 'rythme';
  return 'calme';
}

export function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((today.getTime() - start.getTime()) / 86_400_000);
}

// Jour pair : première phrase, jour impair : seconde.
export function moodMessage(mood: Mood, date: Date): string {
  return MESSAGES[mood][dayOfYear(date) % 2 === 0 ? 0 : 1];
}

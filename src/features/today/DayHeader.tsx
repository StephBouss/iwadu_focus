import { useEffect, useState } from 'react';
import { GlassCard } from '../../components/ui/GlassCard';
import { dayMood, firstName, formatDayTime, greeting, MOOD_EMOJI, moodMessage } from '../../lib/greeting';

type Props = { name: string; estimatedMinutes: number; availableMinutes: number; overdueCount: number };

// Horloge relue chaque minute ; l'intervalle est nettoyé au démontage.
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function DayHeader({ name, estimatedMinutes, availableMinutes, overdueCount }: Props) {
  const now = useNow();
  const mood = dayMood({ estimatedMinutes, availableMinutes, overdueCount });
  return (
    <header className="mb-5 flex flex-col gap-3">
      <div>
        <p className="text-fg-muted">{formatDayTime(now)}</p>
        <h1 className="text-2xl font-semibold">{greeting(now.getHours() + now.getMinutes() / 60, firstName(name))}</h1>
      </div>
      <GlassCard className="flex items-start gap-3">
        <span aria-hidden="true" className="text-2xl leading-none">
          {MOOD_EMOJI[mood]}
        </span>
        <p>{moodMessage(mood, now)}</p>
      </GlassCard>
    </header>
  );
}

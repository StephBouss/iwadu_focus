import { useEffect, useState } from 'react';
import { GlassCard } from '../../components/ui/GlassCard';
import { dayMood, firstName, formatDayTime, greeting, MOOD_EMOJI, moodMessage } from '../../lib/greeting';

type Props = { name: string; estimatedMinutes: number; availableMinutes: number; overdueCount: number };

// Horloge calée sur le début de chaque minute ; nettoyée au démontage.
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = new Date();
      setNow(current);
      id = setTimeout(tick, 60_000 - (current.getSeconds() * 1000 + current.getMilliseconds()));
    };
    id = setTimeout(tick, 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds()));
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- démarrage unique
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

const NB = ' ';

export function formatFcfa(amount: number): string {
  const rounded = Math.round(amount);
  const grouped = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
  return `${grouped}${NB}FCFA`;
}

export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest}${NB}min`;
  if (rest === 0) return `${hours}${NB}h`;
  return `${hours}${NB}h${NB}${String(rest).padStart(2, '0')}`;
}

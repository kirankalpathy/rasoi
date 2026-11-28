export function formatDurationMinutes(totalMinutes: number): string {
  const mins = Math.max(0, Math.floor(totalMinutes || 0));
  const hours = Math.floor(mins / 60);
  const remaining = mins % 60;
  if (hours === 0) return `${remaining} min`;
  if (remaining === 0) return `${hours} hr`;
  return `${hours} hr ${remaining} min`;
}

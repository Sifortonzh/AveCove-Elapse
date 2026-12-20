/** The owner's chosen goal, not a claim about the official exam calendar. */
export const DEFAULT_EXAM_TARGET = "2027-12-18T08:30";

/** Interpret the editable wall time consistently in Beijing, regardless of device zone. */
export function examTargetTimestamp(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const timestamp = Date.parse(`${value}:00+08:00`);
  if (!Number.isFinite(timestamp)) return null;
  // Date.parse may normalize dates like February 30; reject those.
  return new Date(timestamp + 8 * 3_600_000).toISOString().slice(0, 16) === value ? timestamp : null;
}

export function examCountdownParts(target: number, now: number) {
  const seconds = Number.isFinite(target) && Number.isFinite(now) ? Math.max(0, Math.ceil((target - now) / 1000)) : 0;
  return { days: Math.floor(seconds / 86400), hours: Math.floor(seconds / 3600) % 24, minutes: Math.floor(seconds / 60) % 60, seconds: seconds % 60 };
}

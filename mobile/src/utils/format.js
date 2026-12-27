const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Legacy and date-only values are stored as UTC midnight: they carry a date but no time. */
export function isDateOnly(d) {
  return d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0;
}

function parts(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return isDateOnly(d)
    ? { y: d.getUTCFullYear(), m: d.getUTCMonth(), day: d.getUTCDate(), dateOnly: true, d }
    : { y: d.getFullYear(), m: d.getMonth(), day: d.getDate(), dateOnly: false, d };
}

/** "12 Mar 2026" */
export function formatDate(value) {
  const p = parts(value);
  return p ? `${p.day} ${MONTHS[p.m]} ${p.y}` : '';
}

/** "10:30 AM" (empty for date-only values) */
export function formatTime(value) {
  const p = parts(value);
  if (!p || p.dateOnly) return '';
  return formatClock(p.d);
}

/** "10:30 AM" from any Date, in local time */
export function formatClock(d) {
  const h = d.getHours();
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "12 Mar 2026, 10:30 AM" (just the date when no time was set) */
export function formatDateTime(value) {
  const t = formatTime(value);
  return t ? `${formatDate(value)}, ${t}` : formatDate(value);
}

/** Server value -> picker state: { date: local-midnight Date | null, time: Date | null } */
export function toPickerState(value) {
  const p = parts(value);
  if (!p) return { date: null, time: null };
  return { date: new Date(p.y, p.m, p.day), time: p.dateOnly ? null : p.d };
}

/** Picker state -> ISO string. No time means date-only (UTC midnight), so it never shifts across time zones. */
export function fromPickerState(date, time) {
  if (!date) return undefined;
  if (time) {
    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      time.getHours(),
      time.getMinutes()
    ).toISOString();
  }
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString();
}

/** Today at local midnight, for picker defaults */
export function today() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

export function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

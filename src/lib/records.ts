import type { Field, RecordData, Tab } from './tabs';

/** Value of a column. For columns kept in two languages, "Name" gives English, else Kannada. */
export const valueOf = (record: RecordData, column: string): string =>
  record[column] ?? (record[`${column} English`] || record[`${column} Kannada`] || '');

export const nameOf = (tab: Tab, record: RecordData): string =>
  valueOf(record, tab.name) || `Unnamed ${tab.one}`;

export const isOpen = (query: RecordData): boolean =>
  query.Status.trim().toLowerCase() !== 'closed';

export const isPending = (comment: RecordData): boolean =>
  !comment.Status.trim() || /^pending/i.test(comment.Status);

/** Status to show. The website saves new queries as "Open", which is the same as New here. */
export function statusOf(tab: Tab, record: RecordData): string {
  const status = record.Status?.trim() ?? '';
  if (tab.key === 'Queries') return !status || /^open$/i.test(status) ? 'New' : status;
  return status || (tab.key === 'CommunityPeopleInfo' ? 'Pending for Approval' : '');
}

/** "21-11-2026 01:47:50 PM" as a number for sorting. 0 when it is not a date. */
export function timeOf(stamp: string): number {
  const m = /^(\d\d)-(\d\d)-(\d{4})(?: (\d\d):(\d\d):(\d\d) ([AP])M)?/i.exec(stamp || '');
  if (!m) return 0;
  const hour = m[4] ? (Number(m[4]) % 12) + (m[7].toUpperCase() === 'P' ? 12 : 0) : 0;
  return Date.UTC(+m[3], +m[2] - 1, +m[1], hour, +(m[5] || 0), +(m[6] || 0));
}

export function shortDate(stamp: string): string {
  const time = timeOf(stamp);
  return time
    ? new Date(time).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : stamp;
}

/** Digits for tel: and wa.me links, with India's code when it is missing. */
export function dialNumber(text: string): string {
  const found = /\+?\d[\d ()-]{8,}\d/.exec(text || '');
  if (!found) return '';
  const digits = found[0].replace(/\D/g, '').replace(/^0+/, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

/** What is wrong with a value, or an empty text. Code.gs checks the same rules again. */
export function fieldError(field: Field, input: string): string {
  const value = input.trim();
  if (!value) return field.required ? `${field.label ?? field.name} is required.` : '';
  if (field.kind === 'phone' && !/^\+?[\d ()-]{7,20}$/.test(value))
    return 'Enter a phone number, such as 9845012345.';
  if (field.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value))
    return 'Enter a full email address.';
  if (field.kind === 'count' && !/^\d{1,7}$/.test(value)) return 'Enter a whole number.';
  if (field.kind === 'date') {
    const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(value);
    const date = m && new Date(+m[3], +m[2] - 1, +m[1]);
    if (!m || !date || date.getDate() !== +m[1] || date.getMonth() !== +m[2] - 1)
      return 'Enter a real date as DD/MM/YYYY.';
  }
  return '';
}

/** Problems of the fields in `names`, by field name. */
export function recordErrors(
  tab: Tab,
  get: (name: string) => string,
  names: string[],
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of tab.fields) {
    const error = names.includes(field.name) && fieldError(field, get(field.name));
    if (error) errors[field.name] = error;
  }
  for (const pair of tab.oneOf ?? []) {
    if (pair.some((name) => names.includes(name)) && !pair.some((name) => get(name).trim()))
      errors[pair[0]] = 'Fill in at least one language.';
  }
  return errors;
}

/** Adds the slashes while a date is typed. */
export function typeDate(next: string, before: string): string {
  if (next.length < before.length) return next;
  const digits = next.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

import { expect, it } from 'vitest';
import { photoAddress } from './photo';
import { dialNumber, nameOf, recordErrors, statusOf, timeOf, typeDate, valueOf } from './records';
import { tabOf, TABS } from './tabs';

const messages = tabOf('CommunityMessages');
const all = messages.fields.map((field) => field.name);
const from = (values: Record<string, string>) => (name: string) => values[name] ?? '';

it('shows English first and Kannada when English is empty', () => {
  const record = { 'Name Kannada': 'ಅನು', 'Name English': '' };
  expect(nameOf(messages, record)).toBe('ಅನು');
  expect(valueOf({ ...record, 'Name English': 'Anu' }, 'Name')).toBe('Anu');
  expect(nameOf(messages, { 'Name Kannada': '', 'Name English': '' })).toBe('Unnamed message');
});

it('asks for one language, the section and whether to show a message', () => {
  expect(Object.keys(recordErrors(messages, from({}), all))).toEqual([
    'Section',
    'Enabled',
    'Name Kannada',
    'Message Kannada',
  ]);
  const good = { Section: 'Couple', Enabled: 'Y', 'Name English': 'Anu', 'Message Kannada': 'ಸರಳ' };
  expect(recordErrors(messages, from(good), all)).toEqual({});
  // An edit that empties the only name is refused too.
  expect(recordErrors(messages, from({}), ['Name English'])).toHaveProperty('Name Kannada');
});

it('treats queries saved as Open by the website as new', () => {
  expect(statusOf(tabOf('Queries'), { Status: 'Open' })).toBe('New');
  expect(statusOf(tabOf('Queries'), { Status: 'Closed' })).toBe('Closed');
  expect(statusOf(tabOf('GuestInfo'), {})).toBe('');
});

it('reads dates and phone numbers', () => {
  expect(timeOf('28-12-2026 12:05:00 AM')).toBeLessThan(timeOf('28-12-2026 01:05:00 AM'));
  expect(timeOf('soon')).toBe(0);
  expect(dialNumber('Raju 98450 12345')).toBe('919845012345');
  expect(typeDate('27112020', '2711202')).toBe('27/11/2020');
});

it('finds photos by file name or link', () => {
  expect(photoAddress('a b.jpg')).toBe('https://mantramangalya.in/images/community/a%20b.jpg');
  expect(photoAddress('https://lh3.googleusercontent.com/d/x=w640')).toContain('lh3.');
  expect(photoAddress('')).toBe('');
});

it('uses each path and tab once', () => {
  expect(new Set(TABS.map((tab) => tab.path)).size).toBe(TABS.length);
  expect(new Set(TABS.map((tab) => tab.key)).size).toBe(TABS.length);
});

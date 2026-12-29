/**
 * The tabs of the Google Sheet that the portal shows.
 * To add a field: add the heading to the sheet, then to `fields` here and to TABS in Code.gs.
 */
export type RecordData = Record<string, string>;

export type FieldKind =
  'text' | 'long' | 'phone' | 'email' | 'date' | 'count' | 'yn' | 'choice' | 'photo';

export interface Field {
  /** Heading in the sheet. */
  name: string;
  label?: string;
  kind?: FieldKind;
  options?: string[];
  required?: boolean;
  hint?: string;
  /** Value of a new record. The field then has no "Not set" choice. */
  start?: string;
  rows?: number;
}

export interface Tab {
  /** Name of the tab in the sheet. */
  key: string;
  path: string;
  title: string;
  /** Used in "Add couple", "Delete couple". */
  one: string;
  id: string;
  /** Column shown as the record's name. */
  name: string;
  /** Column shown as the text under the name. */
  text?: string;
  sub: string[];
  columns: string[];
  filter: string;
  fields: Field[];
  /** Pairs of columns where at least one language must be filled in. */
  oneOf?: [string, string][];
}

export const CREATED = 'Created Timestamp';
export const UPDATED = 'Updated Timestamp';
export const CALLBACK_TOPIC = 'Call back request';
const PENDING = 'Pending for Approval';

const TOPICS = [
  'General guidance',
  'Wedding procedure',
  'Wedding venue',
  'Someone to conduct wedding',
  'Marriage registration / Legal',
  CALLBACK_TOPIC,
  'Others',
];

/** Same names as src/config/districts.ts of the public website. */
const DISTRICTS =
  'Bagalkot|Ballari|Belagavi|Bengaluru Rural|Bengaluru South (Ramanagara)|Bengaluru Urban|Bidar|Chamarajanagar|Chikkaballapur|Chikkamagaluru|Chitradurga|Dakshina Kannada|Davanagere|Dharwad|Gadag|Hassan|Haveri|Kalaburagi|Kodagu|Kolar|Koppal|Mandya|Mysuru|Raichur|Shivamogga|Tumakuru|Udupi|Uttara Kannada|Vijayanagara|Vijayapura|Yadgir|Outside Karnataka'.split(
    '|',
  );

const NAME: Field = { name: 'Name', required: true };
const PHONE: Field = { name: 'Contact Number', kind: 'phone' };
const EMAIL: Field = { name: 'Email', kind: 'email' };
const DISTRICT: Field = { name: 'District', kind: 'choice', options: DISTRICTS };

export const TABS: Tab[] = [
  {
    key: 'Queries',
    path: 'queries',
    title: 'Queries',
    one: 'query',
    id: 'Query Id',
    name: 'Name',
    text: 'Message',
    sub: ['Topic', 'Place'],
    columns: ['Name', 'Topic', 'Message', 'Place', 'Status', CREATED],
    filter: 'Status',
    fields: [
      NAME,
      PHONE,
      EMAIL,
      { name: 'Place' },
      { name: 'Topic', kind: 'choice', options: TOPICS },
      { name: 'Status', kind: 'choice', options: ['New', 'In Progress', 'Follow-up', 'Closed'] },
      { name: 'Message', kind: 'long' },
      { name: 'Reply', label: 'Reply history', kind: 'long' },
    ],
  },
  {
    key: 'Comments',
    path: 'comments',
    title: 'Comments',
    one: 'comment',
    id: 'Comment Id',
    name: 'Name',
    text: 'User Comment',
    sub: ['User Comment'],
    columns: ['Name', 'User Comment', 'Admin Reply', 'Like Count', 'Status', CREATED],
    filter: 'Status',
    fields: [
      NAME,
      {
        name: 'Status',
        kind: 'choice',
        options: [PENDING, 'Approved', 'Hidden'],
        hint: 'Only Approved comments appear on your website.',
      },
      { name: 'User Comment', label: 'Comment', kind: 'long', required: true },
      { name: 'Admin Reply', label: 'Your reply', kind: 'long' },
      { name: 'Like Count', label: 'Likes', kind: 'count' },
    ],
  },
  {
    key: 'CommunityPeopleInfo',
    path: 'couples',
    title: 'Couples',
    one: 'couple',
    id: 'Couple Id',
    name: 'Name',
    sub: ['District', 'Marriage Date'],
    columns: [
      'Name',
      'Spouse Name',
      'District',
      'Marriage Date',
      'Status',
      'Comments',
      'Community Help',
    ],
    filter: 'District',
    fields: [
      NAME,
      { name: 'Spouse Name' },
      { name: 'Profession' },
      PHONE,
      EMAIL,
      DISTRICT,
      { name: 'Marriage Date', kind: 'date' },
      { name: 'Marriage Place' },
      { name: 'Community Help', label: 'Willing to help the community', kind: 'yn' },
      {
        name: 'Status',
        kind: 'choice',
        options: [PENDING, 'In Progress', 'Approved', 'Rejected'],
        start: PENDING,
      },
      { name: 'Message', label: 'Message from the couple', kind: 'long' },
      {
        name: 'Comments',
        label: 'Your comments',
        kind: 'long',
        hint: 'For your reference only. Not shown on your website.',
      },
    ],
  },
  {
    key: 'CommunityMessages',
    path: 'messages',
    title: 'Community messages',
    one: 'message',
    id: 'Message Id',
    name: 'Name',
    text: 'Message',
    sub: ['Section', 'Profession', 'Place'],
    columns: ['Name', 'Section', 'Message', 'Place', 'Enabled', CREATED],
    filter: 'Section',
    fields: [
      {
        name: 'Section',
        label: 'Where it appears',
        kind: 'choice',
        options: ['Couple', 'Person'],
        required: true,
        hint: 'Couple: “What our community says”. Person: “What people say”.',
      },
      {
        name: 'Enabled',
        label: 'Show on website',
        kind: 'yn',
        required: true,
        hint: 'Yes shows it on your website straight away.',
      },
      { name: 'Name Kannada', label: 'Name in Kannada' },
      { name: 'Name English', label: 'Name in English' },
      { name: 'Profession Kannada', label: 'Profession in Kannada' },
      { name: 'Profession English', label: 'Profession in English' },
      { name: 'Place Kannada', label: 'Place in Kannada' },
      { name: 'Place English', label: 'Place in English' },
      { name: 'Photo', kind: 'photo' },
      {
        name: 'Message Kannada',
        label: 'Message in Kannada',
        kind: 'long',
        rows: 9,
        hint: 'Press Enter for a new line. Put "double quotes" around words to show them in bold.',
      },
      {
        name: 'Message English',
        label: 'Message in English',
        kind: 'long',
        rows: 9,
        hint: 'If one language is empty, the website shows the other one.',
      },
    ],
    oneOf: [
      ['Name Kannada', 'Name English'],
      ['Message Kannada', 'Message English'],
    ],
  },
  {
    key: 'GuestInfo',
    path: 'guests',
    title: 'Guests',
    one: 'guest',
    id: 'Guest Id',
    name: 'Name',
    sub: ['Profession', 'District'],
    columns: ['Name', 'Profession', 'District', 'Contact Number', 'Enabled'],
    filter: 'District',
    fields: [
      NAME,
      { name: 'Profession' },
      PHONE,
      EMAIL,
      DISTRICT,
      {
        name: 'Enabled',
        label: 'Show on website',
        kind: 'yn',
        hint: 'Yes shows the name, profession and district in the public guest list. The number is never shown.',
      },
      { name: 'Address', kind: 'long' },
    ],
  },
  {
    key: 'MarriageVenue',
    path: 'venues',
    title: 'Venues',
    one: 'venue',
    id: 'Venue Id',
    name: 'Venue',
    sub: ['District', 'Address'],
    columns: ['Venue', 'District', 'Address', 'Contact Details'],
    filter: 'District',
    fields: [
      { name: 'Venue', label: 'Venue name', required: true },
      DISTRICT,
      {
        name: 'Contact Details',
        hint: 'Your website shows every venue here to the public, with its contact details.',
      },
      { name: 'Address', kind: 'long' },
    ],
  },
];

export const tabOf = (key: string): Tab => TABS.find((tab) => tab.key === key)!;

/** Heading of a column in the list. */
export const columnLabel = (tab: Tab, column: string): string =>
  tab.fields.find((field) => field.name === column)?.label ??
  { [CREATED]: 'Received', [UPDATED]: 'Last updated' }[column] ??
  column;

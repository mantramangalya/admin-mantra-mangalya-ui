import { config } from '../config';
import type { RecordData } from './tabs';

export interface TrashItem {
  id: string;
  tab: string;
  deleted: string;
  data: RecordData;
}

export class ApiError extends Error {
  code: string;
  record?: RecordData;
  constructor(code: string, message: string, record?: RecordData) {
    super(message);
    this.code = code;
    this.record = record;
  }
}

export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const SESSION_KEY = 'mm_admin_session';
let session = '';
try {
  session = sessionStorage.getItem(SESSION_KEY) || '';
} catch {
  // Storage is blocked: the sign-in then lasts until the page is closed.
}

function setSession(value: string) {
  session = value;
  try {
    if (value) sessionStorage.setItem(SESSION_KEY, value);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // See above.
  }
}

export const isSignedIn = () => Boolean(session);

async function call<T>(action: string, data: object = {}): Promise<T> {
  let answer;
  try {
    const response = await fetch(config.apiUrl, {
      method: 'POST',
      redirect: 'follow',
      // Apps Script cannot answer the check that browsers make before sending JSON.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, session, ...data }),
      signal: AbortSignal.timeout(60_000),
    });
    answer = await response.json();
  } catch {
    throw new ApiError(
      'NETWORK',
      ['load', 'login', 'photo'].includes(action)
        ? 'Could not reach the sheet. Check your connection and try again.'
        : 'No answer from the sheet, so this may or may not have been saved. Refresh to check before trying again.',
    );
  }
  if (!answer.ok) {
    if (answer.code === 'SESSION') setSession('');
    throw new ApiError(answer.code, answer.message, answer.record);
  }
  return answer;
}

export const api = {
  login: async (credential: string) =>
    setSession((await call<{ session: string }>('login', { credential })).session),
  logout: async () => {
    try {
      await call('logout');
    } finally {
      setSession('');
      window.google?.accounts?.id?.disableAutoSelect();
    }
  },
  load: () => call<{ tabs: Record<string, RecordData[]>; trash: TrashItem[] }>('load'),
  create: (tab: string, values: RecordData) =>
    call<{ record: RecordData }>('create', { tab, values }),
  update: (tab: string, id: string, changes: RecordData, was: RecordData) =>
    call<{ record: RecordData }>('update', { tab, id, changes, was }),
  remove: (tab: string, id: string) => call<{ trash: TrashItem }>('remove', { tab, id }),
  restore: (id: string) => call<{ tab: string; record: RecordData }>('restore', { id }),
  purge: (id: string) => call('purge', { id }),
  /** Saves a photo in Google Drive and answers with its link. */
  photo: (name: string, data: string) => call<{ url: string }>('photo', { name, data }),
};

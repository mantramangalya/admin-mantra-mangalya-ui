import * as Dialog from '@radix-ui/react-dialog';
import { Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Spinner, Tag } from '../components/Bits';
import { ConfirmDialog, type Question } from '../components/ConfirmDialog';
import { FieldInput } from '../components/FieldInput';
import { PhotoField } from '../components/PhotoField';
import { api, ApiError, messageOf, type TrashItem } from '../lib/api';
import { isPending, nameOf, recordErrors, statusOf } from '../lib/records';
import { CREATED, UPDATED, type RecordData, type Tab } from '../lib/tabs';
import { channels, contactLink, ReplyPanel, type Channel } from './ReplyPanel';

/** What was typed in a field, and what the sheet held when the edit began. */
type Edits = Record<string, { value: string; was: string }>;

interface Props {
  tab: Tab;
  /** Empty for a new record. */
  record: RecordData | null;
  tabs: Record<string, RecordData[]>;
  close: () => void;
  saved: (record: RecordData, notice: string) => void;
  removed: (item: TrashItem) => void;
  onError: (error: unknown) => void;
}

const today = () =>
  new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }).replaceAll('/', '-');

export function RecordDrawer({ tab, record, tabs, close, saved, removed, onError }: Props) {
  const [edits, setEdits] = useState<Edits>({});
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState('');
  const [checked, setChecked] = useState(false);
  const [problem, setProblem] = useState('');
  const [ask, setAsk] = useState<Question | null>(null);

  const rows = tabs[tab.key];
  const isQuery = tab.key === 'Queries' && !!record;
  const get = (name: string) => edits[name]?.value ?? record?.[name] ?? '';
  const edited = Object.keys(edits);
  const errors = recordErrors(tab, get, record ? edited : tab.fields.map((field) => field.name));

  function edit(name: string, value: string) {
    setEdits((before) => {
      const was = before[name]?.was ?? record?.[name] ?? '';
      const next = { ...before };
      if (value === was) delete next[name];
      else next[name] = { value, was };
      return next;
    });
  }

  async function save(changes: Edits, notice: string): Promise<boolean> {
    if (busy) return false;
    setBusy(notice);
    setProblem('');
    const part = (key: 'value' | 'was') =>
      Object.fromEntries(
        Object.entries(changes).map(([name, change]) => [
          name,
          key === 'value' ? change.value.trim() : change.was,
        ]),
      );
    try {
      const answer = record
        ? await api.update(tab.key, record[tab.id], part('value'), part('was'))
        : await api.create(tab.key, part('value'));
      setEdits((before) =>
        Object.fromEntries(Object.entries(before).filter(([name]) => !(name in changes))),
      );
      saved(answer.record, notice);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.code === 'CONFLICT' && error.record) {
        // Someone changed the sheet meanwhile. Keep the typed text and show the new value.
        const now = error.record;
        setEdits((before) =>
          Object.fromEntries(
            Object.entries(before).map(([name, change]) => [
              name,
              { value: change.value, was: now[name] ?? '' },
            ]),
          ),
        );
        const different = Object.keys(changes)
          .filter((name) => changes[name].was !== now[name])
          .map((name) => `${name} is now "${now[name] || 'empty'}"`)
          .join('; ');
        saved(now, '');
        setProblem(
          `${different} in the sheet. Your edits are still here. Save again to replace the sheet's value.`,
        );
      } else {
        setProblem(messageOf(error));
        onError(error);
      }
      return false;
    } finally {
      setBusy('');
    }
  }

  async function saveForm() {
    setChecked(true);
    if (Object.keys(errors).length) return setProblem('Check the marked fields.');
    const added = `${tab.one[0].toUpperCase()}${tab.one.slice(1)} added`;
    if ((await save(edits, record ? 'Changes saved' : added)) && !record) close();
  }

  async function saveReply(channel: Channel, status: string) {
    if ('Reply' in edits) return setProblem('Save or undo your edits to the reply history first.');
    const line = `[${channel}, ${today()}] ${reply.trim()}`;
    const was = record!.Reply;
    const done = await save(
      {
        Reply: { value: was ? `${was}\n${line}` : line, was },
        Status: { value: status, was: record!.Status },
      },
      'Reply saved',
    );
    if (done) setReply('');
  }

  function tryClose() {
    if (busy) return;
    if (!edited.length && !reply.trim()) return close();
    setAsk({
      title: 'Discard your changes?',
      body: 'What you typed here has not been saved to the sheet.',
      yes: 'Discard changes',
      run: close,
    });
  }

  const askDelete = () =>
    setAsk({
      title: `Delete ${nameOf(tab, record!)}?`,
      body: 'It moves to Trash. You can restore it from there.',
      yes: `Delete ${tab.one}`,
      run: async () => {
        setBusy('Deleting');
        try {
          removed((await api.remove(tab.key, record![tab.id])).trash);
          close();
        } catch (error) {
          setProblem(messageOf(error));
          onError(error);
        } finally {
          setBusy('');
        }
      },
    });

  const setStatus = (value: string, notice: string) =>
    void save({ Status: { value, was: record!.Status } }, notice);

  const form = (
    <div className="grid gap-4 sm:grid-cols-2">
      {tab.fields.map((field) => (
        <FieldInput
          key={field.name}
          field={field}
          value={get(field.name)}
          error={checked ? errors[field.name] : ''}
          extra={field.kind === 'choice' ? rows.map((row) => row[field.name]) : []}
          missing={rows.length > 0 && !(field.name in rows[0])}
          onChange={(value) => edit(field.name, value)}
          custom={
            field.kind === 'photo'
              ? (id) => (
                  <PhotoField
                    id={id}
                    value={get(field.name)}
                    photoName={get('Name English') || get('Name Kannada')}
                    onChange={(value) => edit(field.name, value)}
                    onBusy={(uploading) => setBusy(uploading ? 'Uploading' : '')}
                    onError={onError}
                  />
                )
              : undefined
          }
        />
      ))}
    </div>
  );

  return (
    <Dialog.Root open onOpenChange={(open) => !open && tryClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-black/45" />
        <Dialog.Content
          aria-describedby={undefined}
          className="drawer fixed inset-y-0 right-0 z-40 flex h-dvh w-full flex-col bg-white md:w-[36rem]"
        >
          <header className="flex items-start gap-2 border-b border-line py-2 pr-2 pl-4 md:pl-6">
            <div className="flex-1 py-2">
              <Dialog.Title className="wrap text-xl font-semibold">
                {record ? nameOf(tab, record) : `Add ${tab.one}`}
              </Dialog.Title>
            </div>
            {record && 'Status' in record && (
              <div className="py-2.5">
                <Tag text={statusOf(tab, record)} />
              </div>
            )}
            <button className="icon-btn" onClick={tryClose} aria-label="Close">
              <X />
            </button>
          </header>

          <div className="flex-1 space-y-6 overflow-x-clip overflow-y-auto overscroll-contain p-4 md:p-6">
            {problem && (
              <p
                role="alert"
                className="wrap rounded-lg bg-kumkum-soft p-3 font-medium text-kumkum"
              >
                {problem}
              </p>
            )}

            {isQuery && (
              <>
                <section>
                  <p className="text-mute">
                    {[record.Topic, record.Place, record[CREATED].replace(/:\d\d (?=[AP]M)/i, ' ')]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  <p className="wrap mt-2 border-l-4 border-gold pl-4 text-lg">{record.Message}</p>
                </section>
                {record.Reply && (
                  <section>
                    <h3 className="font-semibold">Reply history</h3>
                    <p className="wrap mt-1">{record.Reply}</p>
                  </section>
                )}
                <ReplyPanel
                  query={record}
                  venues={tabs.MarriageVenue}
                  statuses={tab.fields.find((field) => field.name === 'Status')!.options!}
                  text={reply}
                  setText={setReply}
                  busy={!!busy}
                  saving={busy === 'Reply saved'}
                  save={saveReply}
                />
                <details open={checked || undefined}>
                  <summary className="btn btn-line w-full list-none">Edit all details</summary>
                  <div className="mt-4">{form}</div>
                </details>
              </>
            )}

            {tab.key === 'Comments' && record && isPending(record) && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-gold-soft p-4">
                <p className="mr-auto font-medium text-gold-ink">Waiting for your approval</p>
                <button
                  className="btn btn-line"
                  disabled={!!busy}
                  onClick={() => setStatus('Hidden', 'Comment hidden')}
                >
                  Hide
                </button>
                <button
                  className="btn btn-main"
                  disabled={!!busy}
                  onClick={() => setStatus('Approved', 'Comment approved')}
                >
                  Approve
                </button>
              </div>
            )}

            {!isQuery && record && channels.some(([name]) => contactLink(name, record)) && (
              <div className="flex flex-wrap gap-2">
                {channels
                  .filter(([name]) => contactLink(name, record))
                  .map(([name, Icon]) => (
                    <a
                      key={name}
                      className="btn btn-line"
                      href={contactLink(name, record)}
                      target={name === 'WhatsApp' ? '_blank' : undefined}
                      rel="noopener noreferrer"
                    >
                      <Icon className="size-4" aria-hidden />
                      {name}
                    </a>
                  ))}
              </div>
            )}

            {!isQuery && form}

            {record && (
              <>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-line pt-4 text-sm text-mute">
                  {[tab.id, CREATED, UPDATED].map((column) => (
                    <div key={column} className="contents">
                      <dt>{column}</dt>
                      <dd className="wrap">{record[column] || 'Not recorded'}</dd>
                    </div>
                  ))}
                </dl>
                <button className="btn btn-danger -ml-4" disabled={!!busy} onClick={askDelete}>
                  <Trash2 className="size-4" aria-hidden />
                  Delete {tab.one}
                </button>
              </>
            )}
          </div>

          {(edited.length > 0 || !record) && (
            <footer className="flex gap-2 border-t border-line p-3 md:px-6">
              <button
                className="btn btn-line"
                disabled={!!busy}
                onClick={() => {
                  if (!record) return tryClose();
                  setEdits({});
                  setProblem('');
                }}
              >
                {record ? 'Undo edits' : 'Cancel'}
              </button>
              <button className="btn btn-main flex-1" disabled={!!busy} onClick={saveForm}>
                {busy && <Spinner />}
                {record ? 'Save changes' : `Add ${tab.one}`}
              </button>
            </footer>
          )}
          <ConfirmDialog ask={ask} close={() => setAsk(null)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

import { useState } from 'react';
import { Spinner } from '../components/Bits';
import type { Question } from '../components/ConfirmDialog';
import type { TrashItem } from '../lib/api';
import { nameOf, shortDate } from '../lib/records';
import { tabOf } from '../lib/tabs';

interface Props {
  items: TrashItem[];
  restore: (item: TrashItem) => Promise<void>;
  purge: (item: TrashItem) => Promise<void>;
  ask: (question: Question) => void;
}

export function Trash({ items, restore, purge, ask }: Props) {
  const [busy, setBusy] = useState('');

  if (!items.length)
    return (
      <div className="panel p-8 text-center">
        <p className="font-medium">Trash is empty.</p>
        <p className="text-mute">
          Anything you delete waits here until you restore it or delete it for good.
        </p>
      </div>
    );

  return (
    <ul className="panel divide-y divide-line">
      {items.map((item) => {
        const tab = tabOf(item.tab);
        const name = nameOf(tab, item.data);
        return (
          <li key={item.id} className="flex flex-wrap items-center gap-2 p-4 md:px-6">
            <div className="flex-1 basis-52">
              <p className="wrap font-semibold">{name}</p>
              <p className="text-sm text-mute">
                {tab.title}, deleted {shortDate(item.deleted)}
              </p>
            </div>
            <button
              className="btn btn-line"
              disabled={!!busy}
              onClick={async () => {
                setBusy(item.id);
                await restore(item);
                setBusy('');
              }}
            >
              {busy === item.id && <Spinner />}
              Restore
            </button>
            <button
              className="btn btn-danger"
              disabled={!!busy}
              onClick={() =>
                ask({
                  title: `Delete ${name} for good?`,
                  body: 'This removes it from the Trash tab. The website cannot bring it back.',
                  yes: 'Delete for good',
                  run: () => void purge(item),
                })
              }
            >
              Delete for good
            </button>
          </li>
        );
      })}
    </ul>
  );
}

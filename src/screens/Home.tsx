import { RecordRow } from '../components/RecordRow';
import { isOpen, isPending, timeOf } from '../lib/records';
import { CALLBACK_TOPIC, CREATED, tabOf, type RecordData } from '../lib/tabs';

interface Props {
  tabs: Record<string, RecordData[]>;
  show: (tab: string, id: string) => void;
}

export function Home({ tabs, show }: Props) {
  const { Queries, Comments, CommunityPeopleInfo, CommunityMessages, GuestInfo, MarriageVenue } =
    tabs;
  const open = Queries.filter(isOpen).sort((a, b) => timeOf(a[CREATED]) - timeOf(b[CREATED]));
  const calls = open.filter((query) => query.Topic === CALLBACK_TOPIC).length;
  const pending = Comments.filter(isPending);
  const yes = (rows: RecordData[], column: string) =>
    rows.filter((row) => row[column] === 'Y').length;
  const districts = new Set(MarriageVenue.map((venue) => venue.District).filter(Boolean)).size;

  const totals = [
    ['queries', 'Queries', Queries.length, `${Queries.length - open.length} closed`],
    [
      'couples',
      'Couples',
      CommunityPeopleInfo.length,
      `${yes(CommunityPeopleInfo, 'Community Help')} willing to help`,
    ],
    [
      'messages',
      'Messages',
      CommunityMessages.length,
      `${yes(CommunityMessages, 'Enabled')} shown on website`,
    ],
    ['guests', 'Guests', GuestInfo.length, `${yes(GuestInfo, 'Enabled')} shown on website`],
    ['venues', 'Venues', MarriageVenue.length, `in ${districts} districts`],
  ] as const;

  return (
    <div className="space-y-6">
      <section className="panel overflow-hidden">
        <div className="bg-kumkum p-4 text-white md:p-6">
          <h2 className="text-2xl font-semibold">
            {open.length
              ? `${open.length} ${open.length === 1 ? 'person is' : 'people are'} waiting for a reply`
              : 'Every query has been closed'}
          </h2>
          <p className="mt-1">
            {open.length
              ? `${calls ? `${calls} asked for a call back. ` : ''}Oldest first.`
              : 'New ones from the website will appear here.'}
          </p>
        </div>
        <ul className="divide-y divide-line">
          {open.slice(0, 6).map((query) => (
            <li key={query['Query Id']}>
              <RecordRow
                tab={tabOf('Queries')}
                record={query}
                onClick={() => show('Queries', query['Query Id'])}
              />
            </li>
          ))}
        </ul>
        {open.length > 6 && (
          <a className="btn w-full rounded-none border-t border-line text-kumkum" href="#queries">
            See all {open.length}
          </a>
        )}
      </section>

      {pending.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">
            {pending.length === 1 ? '1 comment needs' : `${pending.length} comments need`} approval
          </h2>
          <ul className="panel divide-y divide-line overflow-hidden">
            {pending.map((comment) => (
              <li key={comment['Comment Id']}>
                <RecordRow
                  tab={tabOf('Comments')}
                  record={comment}
                  onClick={() => show('Comments', comment['Comment Id'])}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* The gaps show the background, which draws the lines between the totals. */}
      <ul className="panel grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-5">
        {totals.map(([path, title, total, note]) => (
          <li key={path} className="bg-white last:col-span-2 md:last:col-span-1">
            <a href={`#${path}`} className="block p-4 hover:underline">
              <span className="font-medium">{title}</span>
              <span className="block text-3xl leading-tight font-semibold">{total}</span>
              <span className="text-sm text-mute">{note}</span>
            </a>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 md:grid-cols-2">
        <Counts title="Queries by topic" values={Queries.map((query) => query.Topic)} />
        <Counts
          title="Couples by district"
          values={CommunityPeopleInfo.map((couple) => couple.District)}
        />
      </div>
    </div>
  );
}

function Counts({ title, values }: { title: string; values: string[] }) {
  const counts = new Map<string, number>();
  for (const value of values)
    counts.set(value || 'Not set', (counts.get(value || 'Not set') ?? 0) + 1);
  const all = [...counts].sort((a, b) => b[1] - a[1]);
  const shown = all.length > 8 ? all.slice(0, 7) : all;
  const rest = all.slice(shown.length).reduce((total, [, count]) => total + count, 0);
  if (rest) shown.push([`${all.length - 7} others`, rest]);
  const most = Math.max(1, ...shown.map(([, count]) => count));

  return (
    <section className="panel p-4 md:p-6">
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      {!shown.length && <p className="text-mute">Nothing to count yet.</p>}
      <dl className="space-y-2.5">
        {shown.map(([label, count]) => (
          <div key={label}>
            <div className="flex justify-between gap-3 leading-snug">
              <dt>{label}</dt>
              <dd className="font-semibold tabular-nums">{count}</dd>
            </div>
            <div
              aria-hidden
              className="mt-1 h-2 rounded-r bg-kumkum"
              style={{ width: `${(count / most) * 100}%` }}
            />
          </div>
        ))}
      </dl>
    </section>
  );
}

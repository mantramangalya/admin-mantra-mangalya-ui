import { nameOf, shortDate, statusOf, valueOf } from '../lib/records';
import { CREATED, type RecordData, type Tab } from '../lib/tabs';
import { Tag } from './Bits';

/** One record as a line in a list. */
export function RecordRow({
  tab,
  record,
  onClick,
}: {
  tab: Tab;
  record: RecordData;
  onClick: () => void;
}) {
  const couple = tab.key === 'CommunityPeopleInfo';
  const text = tab.text ? valueOf(record, tab.text) : '';
  const name =
    couple && record['Spouse Name']
      ? `${record.Name} and ${record['Spouse Name']}`
      : nameOf(tab, record);
  const tag =
    'Enabled' in record
      ? ({ Y: 'On website', N: 'Not on website' }[record.Enabled] ?? '')
      : statusOf(tab, record);
  const details = [
    ...tab.sub
      .filter((column) => column !== tab.text)
      .map((column) => {
        const value = valueOf(record, column);
        return column === 'Marriage Date' && value ? `married ${value}` : value;
      }),
    couple && record['Community Help'] === 'Y' && 'can help',
    !couple && record[CREATED] && shortDate(record[CREATED]),
  ];

  return (
    <button
      onClick={onClick}
      className="block w-full px-4 py-3 text-left hover:bg-ground focus-visible:-outline-offset-3 md:px-6"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="wrap font-semibold">{name}</span>
        <Tag text={tag} />
      </span>
      {text && <span className="wrap line-clamp-2">{text}</span>}
      <span className="wrap block text-sm text-mute">{details.filter(Boolean).join(', ')}</span>
    </button>
  );
}

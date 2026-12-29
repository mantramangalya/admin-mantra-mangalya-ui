import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Tag } from '../components/Bits';
import { RecordRow } from '../components/RecordRow';
import { isOpen, nameOf, shortDate, statusOf, timeOf, valueOf } from '../lib/records';
import { CALLBACK_TOPIC, columnLabel, CREATED, type RecordData, type Tab } from '../lib/tabs';

interface Props {
  tab: Tab;
  rows: RecordData[];
  show: (id: string) => void;
}

export function RecordList({ tab, rows, show }: Props) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [status, setStatus] = useState('');

  const queries = tab.key === 'Queries';
  const byDistrict = tab.filter === 'District';
  const plural = tab.title.toLowerCase();
  const statuses = tab.fields.find((field) => field.name === 'Status' && field.start)?.options;

  const { groups, visible } = useMemo(() => {
    const groupOf = (row: RecordData) =>
      (tab.filter === 'Status' ? statusOf(tab, row) : row[tab.filter]) || 'Not set';
    const counts = new Map<string, number>();
    for (const row of rows) counts.set(groupOf(row), (counts.get(groupOf(row)) ?? 0) + 1);

    const inFilter = (row: RecordData) => {
      if (!filter) return true;
      if (filter === '#open') return isOpen(row);
      if (filter === '#calls') return row.Topic === CALLBACK_TOPIC;
      return groupOf(row) === filter;
    };
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hasWords = (row: RecordData) =>
      words.every((word) =>
        tab.fields.some((field) => row[field.name]?.toLowerCase().includes(word)),
      );

    return {
      groups: [...counts].sort((a, b) => a[0].localeCompare(b[0])),
      // Newest first. Rows without a date keep the order of the sheet.
      visible: rows
        .filter(
          (row) => (!status || statusOf(tab, row) === status) && inFilter(row) && hasWords(row),
        )
        .sort((a, b) => timeOf(b[CREATED]) - timeOf(a[CREATED])),
    };
  }, [rows, search, filter, status, tab]);

  const chips: [string, string, number][] = [
    ['', 'All', rows.length],
    ...(queries
      ? ([
          ['#open', 'Open', rows.filter(isOpen).length],
          ['#calls', 'Callbacks', rows.filter((row) => row.Topic === CALLBACK_TOPIC).length],
        ] as [string, string, number][])
      : []),
    ...groups.map(([name, count]): [string, string, number] => [name, name, count]),
  ];

  function cell(row: RecordData, column: string) {
    const value = valueOf(row, column);
    switch (column) {
      case 'Status':
        return <Tag text={statusOf(tab, row)} />;
      case CREATED:
        return shortDate(value);
      case 'Marriage Date':
        return value;
      case 'Enabled':
      case 'Community Help':
        return <Tag text={{ Y: 'Yes', N: 'No' }[value] ?? value} />;
      default:
        return <span className="wrap line-clamp-2">{value}</span>;
    }
  }

  const cellClass = (column: string) =>
    [CREATED, 'Marriage Date', 'Status'].includes(column)
      ? 'whitespace-nowrap'
      : ['Message', 'User Comment', 'Address'].includes(column)
        ? 'w-2/5'
        : ['Name', 'Spouse Name', 'District', 'Topic'].includes(column)
          ? 'whole'
          : '';

  return (
    <>
      <div
        className={`mb-4 grid gap-3 ${statuses ? 'sm:grid-cols-2 lg:grid-cols-[1fr_15rem_15rem]' : byDistrict ? 'sm:grid-cols-[1fr_16rem]' : ''}`}
      >
        <label className={`relative block ${statuses ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
          <span className="sr-only">Search {plural}</span>
          <Search aria-hidden className="absolute top-3 left-3 size-5 text-mute" />
          <input
            type="search"
            className="input pl-10"
            placeholder={`Search ${plural}`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {statuses && (
          <select
            aria-label="Status"
            className="input"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses ({rows.length})</option>
            {statuses.map((name) => (
              <option key={name} value={name}>
                {name} ({rows.filter((row) => statusOf(tab, row) === name).length})
              </option>
            ))}
          </select>
        )}
        {byDistrict ? (
          <select
            aria-label="District"
            className="input"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="">All districts ({rows.length})</option>
            {groups.map(([name, count]) => (
              <option key={name} value={name}>
                {name} ({count})
              </option>
            ))}
          </select>
        ) : (
          <div
            role="group"
            aria-label="Show"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0"
          >
            {chips.map(([value, title, count]) => (
              <button
                key={value}
                className="chip"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {title} <span className="tabular-nums opacity-80">{count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {visible.length ? (
        <>
          <ul className="panel divide-y divide-line overflow-hidden xl:hidden">
            {visible.map((row) => (
              <li key={row[tab.id]}>
                <RecordRow tab={tab} record={row} onClick={() => show(row[tab.id])} />
              </li>
            ))}
          </ul>
          <div className="panel hidden overflow-hidden xl:block">
            <table className="w-full table-auto text-left">
              <thead className="border-b border-line bg-ground text-sm text-mute">
                <tr>
                  {tab.columns.map((column) => (
                    <th key={column} className="px-4 py-2.5 font-medium">
                      {column === 'Community Help' ? 'Can help' : columnLabel(tab, column)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((row) => (
                  <tr
                    key={row[tab.id]}
                    onClick={() => show(row[tab.id])}
                    className="cursor-pointer align-top hover:bg-ground"
                  >
                    {tab.columns.map((column, index) => (
                      <td key={column} className={`px-4 py-3 ${cellClass(column)}`}>
                        {index === 0 ? (
                          <button
                            className="wrap text-left font-semibold hover:underline"
                            onClick={(event) => {
                              event.stopPropagation();
                              show(row[tab.id]);
                            }}
                          >
                            {nameOf(tab, row)}
                          </button>
                        ) : (
                          cell(row, column)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="panel p-8 text-center">
          <p className="font-medium">{rows.length ? `No ${plural} match.` : `No ${plural} yet.`}</p>
          {rows.length > 0 && (
            <button
              className="btn btn-line mt-3"
              onClick={() => {
                setSearch('');
                setFilter('');
                setStatus('');
              }}
            >
              Clear search
            </button>
          )}
        </div>
      )}
    </>
  );
}

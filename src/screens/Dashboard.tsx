import * as Dialog from '@radix-ui/react-dialog';
import {
  BuildingComplex,
  Heart,
  House,
  LogOut,
  Menu,
  MessageSquareText,
  MessagesSquare,
  Plus,
  Quote,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Spinner } from '../components/Bits';
import { ConfirmDialog, type Question } from '../components/ConfirmDialog';
import { api, ApiError, messageOf, type TrashItem } from '../lib/api';
import { isOpen, isPending } from '../lib/records';
import { tabOf, TABS, type RecordData } from '../lib/tabs';
import { Home } from './Home';
import { RecordDrawer } from './RecordDrawer';
import { RecordList } from './RecordList';
import { Trash } from './Trash';

/** On phones the first four are in the bar at the bottom and the rest are under More. */
const PAGES = [
  { path: 'home', title: 'Home', Icon: House },
  { path: 'queries', title: 'Queries', Icon: MessagesSquare },
  { path: 'comments', title: 'Comments', Icon: MessageSquareText },
  { path: 'couples', title: 'Couples', Icon: Heart },
  { path: 'messages', title: 'Community messages', Icon: Quote },
  { path: 'guests', title: 'Guests', Icon: Users },
  { path: 'venues', title: 'Venues', Icon: BuildingComplex },
  { path: 'trash', title: 'Trash', Icon: Trash2 },
];
const IN_BAR = 4;
const STALE_AFTER = 120_000;

interface Data {
  tabs: Record<string, RecordData[]>;
  trash: TrashItem[];
  /** Tabs that the deployed Code.gs does not know yet. */
  unknown: string[];
}

const currentPath = () => {
  const path = location.hash.slice(1);
  return PAGES.some((page) => page.path === path) ? path : 'home';
};

const isSessionEnd = (error: unknown): error is ApiError =>
  error instanceof ApiError && error.code === 'SESSION';

export function Dashboard({ leave }: { leave: (notice: string) => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [path, setPath] = useState(currentPath);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState('');
  const [open, setOpen] = useState<{ tab: string; id: string | null; key: number } | null>(null);
  const [toast, setToast] = useState('');
  const [more, setMore] = useState(false);
  const [ask, setAsk] = useState<Question | null>(null);
  const loadedAt = useRef(0);

  const onError = useCallback(
    (error: unknown) => {
      if (isSessionEnd(error)) leave(error.message);
    },
    [leave],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setProblem('');
    try {
      const answer = await api.load();
      setData({
        tabs: Object.fromEntries(TABS.map(({ key }) => [key, answer.tabs[key] ?? []])),
        trash: answer.trash,
        unknown: TABS.filter(({ key }) => !answer.tabs[key]).map(({ key }) => key),
      });
      loadedAt.current = Date.now();
    } catch (error) {
      onError(error);
      setProblem(messageOf(error));
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => void load(), [load]);

  useEffect(() => {
    const change = () => {
      setPath(currentPath());
      setMore(false);
      scrollTo(0, 0);
    };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);

  // Coming back to the page after a while brings the latest rows, unless a record is open.
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && !open && Date.now() - loadedAt.current > STALE_AFTER) void load();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [load, open]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  function putRecord(tab: string, record: RecordData) {
    const id = tabOf(tab).id;
    setData((before) => {
      if (!before) return before;
      const rows = before.tabs[tab];
      const known = rows.some((row) => row[id] === record[id]);
      const next = known
        ? rows.map((row) => (row[id] === record[id] ? record : row))
        : [...rows, record];
      return { ...before, tabs: { ...before.tabs, [tab]: next } };
    });
  }

  const dropFromTrash = (id: string) =>
    setData(
      (before) => before && { ...before, trash: before.trash.filter((item) => item.id !== id) },
    );

  function removed(item: TrashItem) {
    const id = tabOf(item.tab).id;
    setData(
      (before) =>
        before && {
          ...before,
          tabs: {
            ...before.tabs,
            [item.tab]: before.tabs[item.tab].filter((row) => row[id] !== item.data[id]),
          },
          trash: [item, ...before.trash],
        },
    );
    setToast('Moved to Trash');
  }

  async function inTrash(work: () => Promise<void>, notice: string) {
    try {
      await work();
      setToast(notice);
    } catch (error) {
      onError(error);
      setToast(messageOf(error));
    }
  }

  async function signOut() {
    try {
      await api.logout();
      leave('');
    } catch (error) {
      leave(
        isSessionEnd(error)
          ? ''
          : 'Signed out here, but the sheet could not be reached. That session ends by itself within 6 hours.',
      );
    }
  }

  const show = (tab: string, id: string | null) => setOpen({ tab, id, key: Date.now() });
  const waiting: Record<string, number> = {
    queries: data?.tabs.Queries.filter(isOpen).length ?? 0,
    comments: data?.tabs.Comments.filter(isPending).length ?? 0,
  };
  const page = PAGES.find((item) => item.path === path)!;
  const tab = TABS.find((item) => item.path === path);
  const unknown = !!tab && !!data?.unknown.includes(tab.key);
  const openTab = open && tabOf(open.tab);
  const openRecord =
    open?.id && openTab
      ? (data?.tabs[open.tab].find((row) => row[openTab.id] === open.id) ?? null)
      : null;

  const pageLink = ({ path: to, title, Icon }: (typeof PAGES)[number], inBar = false) => {
    const current = to === path;
    return (
      <a
        key={to}
        href={`#${to}`}
        aria-current={current ? 'page' : undefined}
        className={
          inBar
            ? `relative flex flex-col items-center justify-center gap-0.5 py-2 text-[13px] leading-tight ${current ? 'font-semibold text-kumkum' : 'text-mute'}`
            : `flex min-h-11 items-center gap-3 rounded-lg px-3 leading-tight font-medium ${current ? 'bg-kumkum text-white' : 'hover:bg-ground'}`
        }
      >
        <Icon className="size-5 shrink-0" aria-hidden />
        {title}
        {waiting[to] > 0 && (
          <span
            className={
              inBar
                ? 'absolute top-1 left-1/2 ml-1.5 min-w-5 rounded-full bg-kumkum px-1 text-center text-xs font-semibold text-white'
                : `ml-auto rounded-full px-2 text-sm ${current ? 'bg-white text-kumkum' : 'bg-kumkum text-white'}`
            }
          >
            {waiting[to]}
            <span className="sr-only"> waiting</span>
          </span>
        )}
      </a>
    );
  };

  function content() {
    if (!data)
      return (
        !problem && (
          <p className="flex items-center gap-2 py-10 text-mute">
            <Spinner /> Reading your sheet
          </p>
        )
      );
    if (path === 'home') return <Home tabs={data.tabs} show={show} />;
    if (path === 'trash')
      return (
        <Trash
          items={data.trash}
          ask={setAsk}
          restore={(item) =>
            inTrash(async () => {
              const answer = await api.restore(item.id);
              dropFromTrash(item.id);
              putRecord(answer.tab, answer.record);
            }, 'Restored')
          }
          purge={(item) =>
            inTrash(async () => {
              await api.purge(item.id);
              dropFromTrash(item.id);
            }, 'Deleted for good')
          }
        />
      );
    if (!tab) return null;
    if (unknown)
      return (
        <div className="panel p-8 text-center">
          <p className="font-medium">This page needs the new Code.gs.</p>
          <p className="text-mute">
            Deploy the latest version of the admin Code.gs in Apps Script, then refresh.
          </p>
        </div>
      );
    return (
      <RecordList
        key={tab.key}
        tab={tab}
        rows={data.tabs[tab.key]}
        show={(id) => show(tab.key, id)}
      />
    );
  }

  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white lg:flex">
        <div className="toran" />
        <p lang="kn" className="px-5 pt-2 pb-4 text-lg leading-snug font-semibold text-kumkum">
          ಕುವೆಂಪು
          <br />
          ಮಂತ್ರ ಮಾಂಗಲ್ಯ
        </p>
        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3">
          {PAGES.map((item) => pageLink(item))}
        </nav>
        <button className="btn m-3 justify-start px-3 hover:bg-ground" onClick={signOut}>
          <LogOut className="size-5" aria-hidden /> Sign out
        </button>
      </aside>

      <div className="pb-24 lg:pb-10">
        <div className="toran lg:hidden" />
        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <header className="flex items-center gap-2 py-3 lg:pt-7">
            <h1 className="mr-auto text-2xl font-semibold min-[360px]:text-3xl">{page.title}</h1>
            <button
              className="icon-btn"
              onClick={load}
              disabled={loading}
              aria-label="Refresh from the sheet"
              title="Refresh from the sheet"
            >
              <RefreshCw className={`size-5 ${loading ? 'spin' : ''}`} />
            </button>
            {tab && data && !unknown && (
              <button className="btn btn-main" onClick={() => show(tab.key, null)}>
                <Plus className="size-5" aria-hidden />
                <span>
                  Add<span className="max-sm:sr-only"> {tab.one}</span>
                </span>
              </button>
            )}
          </header>
          {problem && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-kumkum-soft p-3 text-kumkum"
            >
              <p className="flex-1 basis-60 font-medium">{problem}</p>
              <button className="btn btn-line" onClick={load}>
                Try again
              </button>
            </div>
          )}
          <main>{content()}</main>
        </div>
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white lg:hidden"
      >
        {PAGES.slice(0, IN_BAR).map((item) => pageLink(item, true))}
        <button
          onClick={() => setMore(true)}
          className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[13px] leading-tight ${PAGES.indexOf(page) >= IN_BAR ? 'font-semibold text-kumkum' : 'text-mute'}`}
        >
          <Menu className="size-5" aria-hidden /> More
        </button>
      </nav>

      <Dialog.Root open={more} onOpenChange={setMore}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-30 bg-black/45" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-x-0 bottom-0 z-40 space-y-1 rounded-t-xl bg-white p-4"
          >
            <Dialog.Title className="px-3 pb-1 text-lg font-semibold">More</Dialog.Title>
            {PAGES.slice(IN_BAR).map((item) => pageLink(item))}
            <button
              className="btn w-full justify-start gap-3 px-3 hover:bg-ground"
              onClick={signOut}
            >
              <LogOut className="size-5" aria-hidden /> Sign out
            </button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {open && openTab && data && (open.id === null || openRecord) && (
        <RecordDrawer
          key={open.key}
          tab={openTab}
          record={openRecord}
          tabs={data.tabs}
          close={() => setOpen(null)}
          onError={onError}
          saved={(record, notice) => {
            putRecord(open.tab, record);
            if (notice) setToast(notice);
          }}
          removed={removed}
        />
      )}
      <ConfirmDialog ask={ask} close={() => setAsk(null)} />
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-[60] flex justify-center lg:bottom-6"
      >
        {toast && (
          <p className="rounded-lg bg-ink px-4 py-3 text-center font-medium text-white">{toast}</p>
        )}
      </div>
    </div>
  );
}

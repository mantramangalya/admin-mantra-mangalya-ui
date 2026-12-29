import { LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export const Spinner = () => <LoaderCircle className="spin size-5" aria-hidden />;

/** Coloured label. The colour follows the words. */
export function Tag({ text }: { text: string }) {
  if (!text) return null;
  const word = text.toLowerCase();
  const colour = /^(closed|approved|yes|on website|can help)/.test(word)
    ? 'bg-leaf-soft text-leaf'
    : /^(new|pending)/.test(word)
      ? 'bg-kumkum-soft text-kumkum'
      : /^(in progress|follow)/.test(word)
        ? 'bg-gold-soft text-gold-ink'
        : 'bg-ground text-mute';
  return (
    <span
      className={`inline-block shrink-0 rounded-md px-2 py-0.5 text-sm font-semibold ${colour}`}
    >
      {text}
    </span>
  );
}

/** Centred card used before signing in. */
export const Card = ({ children }: { children: ReactNode }) => (
  <main className="grid min-h-dvh place-items-center bg-kumkum p-4">
    <div className="w-full max-w-sm overflow-hidden rounded-xl bg-white">
      <div className="toran" />
      <div className="p-6">{children}</div>
    </div>
  </main>
);

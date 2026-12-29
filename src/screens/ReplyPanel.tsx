import { Mail, MessageCircle, Phone } from 'lucide-react';
import { useState } from 'react';
import { Spinner } from '../components/Bits';
import { dialNumber } from '../lib/records';
import { CALLBACK_TOPIC, type RecordData } from '../lib/tabs';
import { replyTemplates } from '../lib/templates';

export type Channel = 'Call' | 'WhatsApp' | 'Email';

export const channels: [Channel, typeof Phone][] = [
  ['Call', Phone],
  ['WhatsApp', MessageCircle],
  ['Email', Mail],
];

/** Address that opens the phone, WhatsApp or email. Empty when the record has no such contact. */
export function contactLink(channel: Channel, record: RecordData, text = ''): string {
  const number = dialNumber(record['Contact Number'] ?? record['Contact Details'] ?? '');
  if (channel === 'Call') return number && `tel:+${number}`;
  if (channel === 'WhatsApp')
    return number && `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
  const email = record.Email ?? '';
  return (
    email &&
    `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent('ಕುವೆಂಪು ಮಂತ್ರ ಮಾಂಗಲ್ಯ')}&body=${encodeURIComponent(text)}`
  );
}

const openIn = { WhatsApp: 'Open in WhatsApp', Email: 'Open in email' };

interface Props {
  query: RecordData;
  venues: RecordData[];
  statuses: string[];
  text: string;
  setText: (text: string) => void;
  busy: boolean;
  saving: boolean;
  save: (channel: Channel, status: string) => void;
}

export function ReplyPanel({ query, venues, statuses, text, setText, busy, saving, save }: Props) {
  const [channel, setChannel] = useState<Channel>(() => {
    if (!contactLink('Call', query) && query.Email) return 'Email';
    return query.Topic === CALLBACK_TOPIC ? 'Call' : 'WhatsApp';
  });
  const [status, setStatus] = useState('Closed');
  const templates = replyTemplates(query.Name, venues);
  const link = contactLink(channel, query, text);

  return (
    <section className="space-y-3 rounded-xl bg-ground p-4">
      <h3 className="text-lg font-semibold">Reply</h3>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Reply by">
        {channels.map(([name, Icon]) => (
          <button
            key={name}
            aria-pressed={channel === name}
            disabled={!contactLink(name, query)}
            onClick={() => setChannel(name)}
            className={`btn px-1 ${channel === name ? 'bg-ink text-white' : 'btn-line'}`}
          >
            <Icon className="size-4 max-[419px]:hidden" aria-hidden />
            {name}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="mb-1 block font-medium">Start from a template</span>
        <select
          className="input"
          value=""
          onChange={(event) => setText(templates[Number(event.target.value)].text)}
        >
          <option value="" disabled>
            Choose a message
          </option>
          {templates.map((template, index) => (
            <option key={template.title} value={index}>
              {template.title}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block font-medium">
          {channel === 'Call' ? 'What was discussed' : 'Message'}
        </span>
        <textarea
          className="input"
          rows={6}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      {link && (
        <a
          className="btn btn-line w-full"
          href={link}
          target={channel === 'WhatsApp' ? '_blank' : undefined}
          rel="noopener noreferrer"
        >
          {channel === 'Call' ? `Call ${query['Contact Number']}` : openIn[channel]}
        </a>
      )}
      <div className="grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
        <label>
          <span className="mb-1 block font-medium">Set status to</span>
          <select
            className="input"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {statuses.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <button
          className="btn btn-main self-end"
          disabled={!text.trim() || busy}
          onClick={() => save(channel, status)}
        >
          {saving && <Spinner />}
          Save reply to sheet
        </button>
      </div>
    </section>
  );
}

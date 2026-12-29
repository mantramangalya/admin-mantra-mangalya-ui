import { ImageUp } from 'lucide-react';
import { useState } from 'react';
import { api, messageOf } from '../lib/api';
import { photoAddress, shrinkPhoto } from '../lib/photo';
import { Spinner } from './Bits';

interface Props {
  id: string;
  value: string;
  /** Used as the file name in Google Drive. */
  photoName: string;
  onChange: (value: string) => void;
  onBusy: (busy: boolean) => void;
  onError: (error: unknown) => void;
}

/** Shows the photo as the website does, and uploads a new one to Google Drive. */
export function PhotoField({ id, value, photoName, onChange, onBusy, onError }: Props) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [missing, setMissing] = useState('');

  async function upload(file: File) {
    setBusy(true);
    onBusy(true);
    setProblem('');
    try {
      onChange((await api.photo(photoName, await shrinkPhoto(file))).url);
    } catch (error) {
      setProblem(messageOf(error));
      onError(error);
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      {value && missing !== value ? (
        <img
          src={photoAddress(value)}
          alt="Photo shown on the website"
          referrerPolicy="no-referrer"
          className="size-24 rounded-full border border-line object-cover"
          onError={() => setMissing(value)}
        />
      ) : (
        <span className="grid size-24 place-items-center rounded-full bg-gold-soft p-2 text-center text-sm text-gold-ink">
          {value ? 'Photo not found' : 'No photo'}
        </span>
      )}
      <div className="flex-1 basis-52 space-y-2">
        <div className="flex flex-wrap gap-2">
          <label
            className={`btn btn-line relative cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-gold ${busy ? 'opacity-55' : ''}`}
          >
            {busy ? <Spinner /> : <ImageUp className="size-5" aria-hidden />}
            {busy ? 'Uploading' : value ? 'Change photo' : 'Choose photo'}
            <input
              id={id}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void upload(file);
              }}
            />
          </label>
          {value && !busy && (
            <button type="button" className="btn btn-danger" onClick={() => onChange('')}>
              Remove photo
            </button>
          )}
        </div>
        <p className="text-sm text-mute">
          A close, square photo of the faces looks best. Anyone with the link can see it.
        </p>
        {problem && (
          <p role="alert" className="text-sm font-medium text-kumkum">
            {problem}
          </p>
        )}
      </div>
    </div>
  );
}

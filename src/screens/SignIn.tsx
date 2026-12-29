import { useCallback, useEffect, useRef, useState } from 'react';
import { Card, Spinner } from '../components/Bits';
import { config } from '../config';
import { api, messageOf } from '../lib/api';

export function SignIn({ notice, done }: { notice: string; done: () => void }) {
  const button = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState(notice);
  const [busy, setBusy] = useState(false);

  const signIn = useCallback(
    async (credential: string) => {
      setBusy(true);
      setProblem('');
      try {
        await api.login(credential);
        done();
      } catch (error) {
        setProblem(messageOf(error));
        setBusy(false);
      }
    },
    [done],
  );

  useEffect(() => {
    const show = () => {
      const google = window.google!.accounts.id;
      google.initialize({
        client_id: config.clientId,
        callback: (answer) => void signIn(answer.credential),
        auto_select: false,
      });
      if (button.current)
        google.renderButton(button.current, {
          theme: 'outline',
          size: 'large',
          width: Math.min(300, button.current.clientWidth),
          text: 'signin_with',
        });
    };
    if (window.google?.accounts) return show();
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = show;
    script.onerror = () =>
      setProblem('Google sign-in did not load. Check your connection or ad blocker, then reload.');
    document.head.append(script);
  }, [signIn]);

  return (
    <Card>
      <p lang="kn" className="text-lg font-medium text-kumkum">
        ಕುವೆಂಪು ಮಂತ್ರ ಮಾಂಗಲ್ಯ
      </p>
      <h1 className="text-3xl font-semibold">Admin</h1>
      <p className="mt-2 text-mute">Sign in with the admin Google account.</p>
      {problem && (
        <p role="alert" className="mt-4 rounded-lg bg-kumkum-soft p-3 font-medium text-kumkum">
          {problem}
        </p>
      )}
      <div className="mt-6 min-h-11">
        <div ref={button} hidden={busy} />
        {busy && (
          <p className="flex items-center gap-2">
            <Spinner /> Signing in
          </p>
        )}
      </div>
    </Card>
  );
}

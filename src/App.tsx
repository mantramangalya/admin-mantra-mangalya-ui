import { useCallback, useState } from 'react';
import { isSignedIn } from './lib/api';
import { Dashboard } from './screens/Dashboard';
import { SignIn } from './screens/SignIn';

export function App() {
  const [signedIn, setSignedIn] = useState(isSignedIn);
  const [notice, setNotice] = useState('');
  const leave = useCallback((text: string) => {
    setNotice(text);
    setSignedIn(false);
  }, []);
  const enter = useCallback(() => {
    setNotice('');
    setSignedIn(true);
  }, []);
  return signedIn ? <Dashboard leave={leave} /> : <SignIn notice={notice} done={enter} />;
}

import { StrictMode, useLayoutEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { PrivyProvider, usePrivy } from '@privy-io/react-auth';
import App from './App.tsx';
import './index.css';
import { setTokenGetter } from './api-client';

export interface CompatUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

export interface AppAuthProps {
  currentUser: CompatUser | null;
  authLoading: boolean;
  onLogin: () => void;
  onLogout: () => void;
}

/**
 * Puente Privy → forma de usuario que espera la app (antes Firebase User).
 * Registra el getAccessToken antes de que corran los useEffect hijos
 * (síncrono en render + useLayoutEffect para sobrevivir a React StrictMode).
 */
function PrivyShell() {
  const { ready, authenticated, user, login, logout, getAccessToken } = usePrivy();
  const tokenGetterRef = useRef(getAccessToken);
  tokenGetterRef.current = getAccessToken;

  const stableTokenGetter = useMemo(
    () => () => tokenGetterRef.current(),
    []
  );

  // Registro síncrono para el primer render antes de que monten los hijos
  setTokenGetter(stableTokenGetter);

  // useLayoutEffect garantiza el registro antes de cualquier useEffect hijo,
  // incluso tras el doble ciclo de montaje de StrictMode.
  useLayoutEffect(() => {
    setTokenGetter(stableTokenGetter);
    return () => setTokenGetter(null);
  }, [stableTokenGetter]);

  const userId = authenticated ? user?.id ?? null : null;
  const googleName = user?.google?.name ?? null;
  const googleEmail = user?.google?.email ?? null;
  const emailAddr = user?.email?.address ?? null;

  const currentUser = useMemo<CompatUser | null>(() => {
    if (!userId) return null;
    return {
      uid: userId,
      displayName: googleName || emailAddr?.split('@')[0] || null,
      email: emailAddr || googleEmail || null,
      photoURL: null,
    };
  }, [userId, googleName, googleEmail, emailAddr]);

  return (
    <App
      currentUser={currentUser}
      authLoading={!ready}
      onLogin={login}
      onLogout={logout}
    />
  );
}

const privyAppId = import.meta.env.VITE_PRIVY_APP_ID as string | undefined;

function Root() {
  if (!privyAppId) {
    // Modo local sin login (falta VITE_PRIVY_APP_ID en .env.local)
    return (
      <App
        currentUser={null}
        authLoading={false}
        onLogin={() =>
          alert('Configura VITE_PRIVY_APP_ID en .env.local para activar el login y la sincronización en la nube.')
        }
        onLogout={() => {}}
      />
    );
  }

  return (
    <PrivyProvider
      appId={privyAppId}
      config={{
        loginMethods: ['email', 'google'],
        appearance: { theme: 'light' },
      }}
    >
      <PrivyShell />
    </PrivyProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);

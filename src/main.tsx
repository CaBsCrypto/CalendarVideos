import { StrictMode, useEffect } from 'react';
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
 * Registra el getAccessToken para que api-client firme las peticiones.
 */
function PrivyShell() {
  const { ready, authenticated, user, login, logout, getAccessToken } = usePrivy();

  useEffect(() => {
    setTokenGetter(getAccessToken);
    return () => setTokenGetter(null);
  }, [getAccessToken]);

  const currentUser: CompatUser | null = authenticated && user
    ? {
        uid: user.id,
        displayName:
          user.google?.name ||
          user.email?.address?.split('@')[0] ||
          null,
        email: user.email?.address || user.google?.email || null,
        photoURL: null,
      }
    : null;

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

/**
 * Demo stand-in for @supabase/supabase-js (swapped in by metro.config.js).
 * Always signed in as a demo user; any email/password signs back in after logout.
 * Importing it also installs the mock backend (./api-mock).
 */
import './api-mock';

export type User = {
  id: string;
  email?: string;
  user_metadata: Record<string, any>;
  [key: string]: any;
};

export type Session = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
  token_type: string;
  user: User;
};

type Listener = (event: string, session: Session | null) => void;

const DEMO_USER: User = {
  id: 'demo-user',
  email: 'demo@ursignai.app',
  aud: 'authenticated',
  role: 'authenticated',
  user_metadata: { full_name: 'Demo User' },
  app_metadata: { provider: 'email' },
  created_at: '2026-01-01T00:00:00Z',
};

function makeSession(user: User = DEMO_USER): Session {
  return {
    access_token: 'demo-access-token',
    refresh_token: 'demo-refresh-token',
    expires_in: 60 * 60 * 24 * 365,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365,
    token_type: 'bearer',
    user,
  };
}

function userFromEmail(email?: string): User {
  if (!email) return DEMO_USER;
  const name = email.split('@')[0] || 'Demo User';
  return { ...DEMO_USER, email, user_metadata: { full_name: name.charAt(0).toUpperCase() + name.slice(1) } };
}

// Chainable no-op query builder, in case anything queries tables directly.
function queryStub(): any {
  const result = { data: [], error: null };
  const builder: any = new Proxy(
    {},
    {
      get(_t, prop) {
        if (prop === 'then') return (resolve: any) => resolve(result);
        if (prop === 'single' || prop === 'maybeSingle') return async () => ({ data: null, error: null });
        return () => builder;
      },
    },
  );
  return builder;
}

export function createClient(..._args: any[]) {
  let current: Session | null = makeSession();
  const listeners = new Set<Listener>();
  const emit = (event: string) => listeners.forEach((cb) => cb(event, current));

  const signIn = async (creds?: { email?: string }) => {
    current = makeSession(userFromEmail(creds?.email));
    setTimeout(() => emit('SIGNED_IN'), 0);
    return { data: { session: current, user: current.user }, error: null };
  };

  return {
    auth: {
      getSession: async () => ({ data: { session: current }, error: null }),
      getUser: async () => ({ data: { user: current?.user ?? null }, error: null }),
      refreshSession: async () => ({ data: { session: current, user: current?.user ?? null }, error: null }),
      onAuthStateChange: (cb: Listener) => {
        listeners.add(cb);
        return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
      },
      signInWithPassword: signIn,
      signUp: signIn,
      setSession: async () => signIn(),
      signInWithOAuth: async () => ({
        data: { provider: 'google', url: null },
        error: { message: 'Google sign-in is not available in demo mode. Use any email and password instead.' },
      }),
      signOut: async () => {
        current = null;
        setTimeout(() => emit('SIGNED_OUT'), 0);
        return { error: null };
      },
    },
    from: () => queryStub(),
    rpc: async () => ({ data: null, error: null }),
    storage: {
      from: () => ({ getPublicUrl: () => ({ data: { publicUrl: '' } }) }),
    },
  };
}

export type SupabaseClient = ReturnType<typeof createClient>;

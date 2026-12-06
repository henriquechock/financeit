import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface Profile {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  tipo: 'admin' | 'user';
  status: string;
  criado_em: string;
  data_vencimento: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, nome: string, telefone?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }

    return data as Profile | null;
  };

  const logAccess = async (userId: string) => {
    await supabase.from('log_acesso').insert({ usuario_id: userId });
  };

  const refreshProfile = async () => {
    if (user) {
      const profileData = await fetchProfile(user.id);
      setProfile(profileData);
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id).then(setProfile);
            if (event === 'SIGNED_IN') {
              logAccess(session.user.id);
            }
          }, 0);
        } else {
          setProfile(null);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id).then((data) => {
          setProfile(data);
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error };
    }

    if (data.user) {
      const profileData = await fetchProfile(data.user.id);
      if (!profileData || profileData.status !== 'ativo' || (profileData.tipo !== 'admin' && (!profileData.data_vencimento || Date.parse(profileData.data_vencimento) <= Date.now()))) {
        await supabase.auth.signOut();
        return { error: new Error('Seu acesso está bloqueado ou vencido. Entre em contato com o administrador.') };
      }
    }

    return { error: null };
  };

  const signUp = async (email: string, password: string, nome: string, telefone?: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { nome, telefone },
      },
    });

    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const verify = async () => {
      const current = await fetchProfile(user.id);
      if (cancelled) return;
      setProfile(current);
      if (!current || current.status !== 'ativo' || (current.tipo !== 'admin' && (!current.data_vencimento || Date.parse(current.data_vencimento) <= Date.now()))) {
        await supabase.auth.signOut();
      }
    };
    const interval = window.setInterval(verify, 30000);
    window.addEventListener('focus', verify);
    return () => { cancelled = true; window.clearInterval(interval); window.removeEventListener('focus', verify); };
  }, [user?.id]);

  const isAdmin = profile?.tipo === 'admin' && profile.status === 'ativo';

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isAdmin,
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

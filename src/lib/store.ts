import { create } from 'zustand';
import { supabase } from './supabase';
import { Profile, getProfile } from './api';
import { Session } from '@supabase/supabase-js';

type AuthState = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setLoading: (loading: boolean) => void;
  initialize: () => Promise<() => void>;
  refreshProfile: (userId?: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  loading: true,
  initialized: false,

  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setLoading: (loading) => set({ loading }),

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      set({ session });

      if (session?.user) {
        const profile = await getProfile(session.user.id);
        set({ profile });
      }
    } catch (e) {
      console.error('Auth init error:', e);
    } finally {
      set({ loading: false, initialized: true });
    }

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      set({ session });
      if (session?.user) {
        try {
          const profile = await getProfile(session.user.id);
          set({ profile });
        } catch (e) {
          console.error('Profile fetch on auth change failed:', e);
        }
      } else {
        set({ profile: null });
      }
    });

    return () => subscription.unsubscribe();
  },

  refreshProfile: async (userId?: string) => {
    const id = userId || get().session?.user?.id;
    if (!id) return;
    try {
      let profile = await getProfile(id);
      if (!profile) {
        // Profile row might be missing (RLS blocked insert during signup)
        // Try to create it from auth user metadata
        const session = get().session;
        const meta = session?.user?.user_metadata;
        if (meta) {
          const { error } = await supabase.from('profiles').upsert({
            id,
            role: meta.role || 'teacher',
            full_name: meta.full_name || 'Teacher',
            email: session.user.email || '',
            pin_hash: '',
          });
          if (!error) {
            profile = await getProfile(id);
          }
        }
      }
      set({ profile });
    } catch (e) {
      console.error('refreshProfile error:', e);
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, profile: null });
  },
}));

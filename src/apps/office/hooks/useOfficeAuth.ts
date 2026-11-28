import { useCallback, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { DPWH_DISTRICTS } from '../../../shared/catalog/districts';
import { DPWH_REGIONS } from '../../../shared/catalog/regions';
import {
  isBootstrappedAdminEmail,
  isSupabaseConfigured,
  requireSupabase,
  supabase
} from '../../../shared/supabase/client';
import { OfficerProfile } from '../../../shared/types';

export type OfficeAccessState =
  | 'loading'
  | 'unauthenticated'
  | 'setup_admin'
  | 'authorized'
  | 'unauthorized';

export interface OfficeAdminSetupPayload {
  fullName: string;
  regionScope: string;
  districtScope: string;
}

export interface OfficeEmailSignUpResult {
  needsEmailConfirmation: boolean;
}

function buildRoleTitle(regionScope: string, districtScope: string): string {
  if (districtScope && districtScope !== 'ALL') {
    const dist = DPWH_DISTRICTS.find((d) => d.id === districtScope);
    return dist ? `${dist.shortName} Officer` : `District Officer (${districtScope})`;
  }
  if (regionScope && regionScope !== 'ALL') {
    const reg = DPWH_REGIONS.find((r) => r.id === regionScope);
    return reg ? `${reg.code} Regional Officer` : `Regional Officer (${regionScope})`;
  }
  return 'Central Office Operations Lead';
}

function getMetadataFullName(user: User | null): string {
  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const candidate = meta?.full_name || meta?.name;
  return typeof candidate === 'string' ? candidate.trim() : '';
}

/**
 * Manages DPWH Office Monitor authentication via Supabase Auth + PostgreSQL `public.officers`.
 */
export function useOfficeAuth() {
  const [accessState, setAccessState] = useState<OfficeAccessState>(
    isSupabaseConfigured ? 'loading' : 'unauthenticated'
  );
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [officer, setOfficer] = useState<OfficerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadOfficerRecord = useCallback(async (user: User) => {
    const client = requireSupabase();
    const isVerifiedAdmin = Boolean(user.email_confirmed_at && isBootstrappedAdminEmail(user.email));

    const { data, error } = await client
      .from('officers')
      .select('uid, full_name, email, region_scope, district_scope, role_title, active')
      .eq('uid', user.id)
      .maybeSingle();

    if (error) {
      throw new Error(error.message || 'Unable to verify officer authorization.');
    }

    if (data && data.active === true) {
      setOfficer({
        id: user.id,
        fullName: String(data.full_name || getMetadataFullName(user) || 'DPWH Officer'),
        email: String(data.email || user.email || ''),
        regionScope: String(data.region_scope || 'ALL'),
        districtScope: String(data.district_scope || 'ALL'),
        roleTitle: String(data.role_title || 'DPWH Monitoring Officer')
      });
      setAccessState('authorized');
      return;
    }

    if (isVerifiedAdmin) {
      setOfficer(null);
      setAccessState('setup_admin');
      return;
    }

    setOfficer(null);
    setAccessState('unauthorized');
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAccessState('unauthenticated');
      return;
    }

    let isMounted = true;

    const handleSessionUser = async (user: User | null) => {
      if (!isMounted) return;
      setAuthUser(user);

      if (!user) {
        setOfficer(null);
        setAccessState('unauthenticated');
        return;
      }

      setIsLoading(true);
      try {
        await loadOfficerRecord(user);
      } catch (err) {
        console.error('Failed to verify officer profile:', err);
        if (isMounted) {
          setOfficer(null);
          setAccessState('unauthorized');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      void handleSessionUser(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void handleSessionUser(session?.user ?? null);
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadOfficerRecord]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<User> => {
      const client = requireSupabase();
      setIsLoading(true);
      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password
        });
        if (error || !data.user) {
          throw new Error(error?.message || 'Invalid email or password.');
        }
        setAuthUser(data.user);
        await loadOfficerRecord(data.user);
        return data.user;
      } finally {
        setIsLoading(false);
      }
    },
    [loadOfficerRecord]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string): Promise<OfficeEmailSignUpResult> => {
      const client = requireSupabase();
      setIsLoading(true);
      try {
        const redirectTo =
          typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : undefined;
        const { data, error } = await client.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: redirectTo ? { emailRedirectTo: redirectTo } : undefined
        });
        if (error) {
          throw new Error(error.message || 'Unable to create account.');
        }
        if (data.session?.user) {
          setAuthUser(data.session.user);
          await loadOfficerRecord(data.session.user);
          return { needsEmailConfirmation: false };
        }
        return { needsEmailConfirmation: true };
      } finally {
        setIsLoading(false);
      }
    },
    [loadOfficerRecord]
  );

  const signInWithGoogle = useCallback(async (): Promise<void> => {
    const client = requireSupabase();
    setIsLoading(true);
    try {
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : undefined;
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: redirectTo ? { redirectTo } : undefined
      });
      if (error) {
        throw new Error(error.message || 'Unable to start Google sign-in.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const initializeAdminProfile = useCallback(
    async (payload: OfficeAdminSetupPayload): Promise<OfficerProfile> => {
      const client = requireSupabase();
      const { data: userData } = await client.auth.getUser();
      const user = userData.user;

      if (!user || !user.email || !user.email_confirmed_at) {
        throw new Error('Sign in with a verified admin account first.');
      }

      setIsLoading(true);
      try {
        const cleanName = payload.fullName.trim().slice(0, 120);
        const cleanEmail = user.email.trim().toLowerCase().slice(0, 160);
        const regionScope = (payload.regionScope || 'ALL').trim().slice(0, 32);
        const districtScope = (payload.districtScope || 'ALL').trim().slice(0, 64);
        const roleTitle = buildRoleTitle(regionScope, districtScope).slice(0, 120);

        const { error } = await client.from('officers').upsert(
          {
            uid: user.id,
            full_name: cleanName,
            email: cleanEmail,
            region_scope: regionScope,
            district_scope: districtScope,
            role_title: roleTitle,
            role: 'admin',
            active: true
          },
          { onConflict: 'uid' }
        );

        if (error) {
          throw new Error(error.message || 'Unable to initialize officer profile.');
        }

        const profile: OfficerProfile = {
          id: user.id,
          fullName: cleanName,
          email: cleanEmail,
          regionScope,
          districtScope,
          roleTitle
        };
        setOfficer(profile);
        setAccessState('authorized');
        return profile;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    setOfficer(null);
    setAuthUser(null);
    setAccessState('unauthenticated');
    if (supabase) {
      await supabase.auth.signOut();
    }
  }, []);

  return {
    isConfigured: isSupabaseConfigured,
    accessState,
    authUser,
    officer,
    isAuthenticated: accessState === 'authorized' && Boolean(officer),
    isLoading,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    initializeAdminProfile,
    logout
  };
}

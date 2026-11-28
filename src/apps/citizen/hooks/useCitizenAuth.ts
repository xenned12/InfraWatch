import { useCallback, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  requireSupabase,
  resolveEvidenceUrls,
  supabase,
  uploadEvidenceDataUrl
} from '../../../shared/supabase/client';
import { CitizenProfile } from '../../../shared/types';
import { formatPhtTimestamp } from '../../../shared/utils/routing';
import { normalizePHPhone } from '../../../shared/utils/validation';

export interface CitizenEmailAuthPayload {
  email: string;
  password: string;
}

export interface CitizenKycPayload {
  fullName: string;
  phone: string;
  selfieUrl: string;
}

interface CitizenRow {
  uid: string;
  full_name: string;
  phone: string;
  email: string;
  selfie_url: string;
  verified_at: string;
}

/**
 * Manages Citizen authentication via Supabase Auth (Email/Password + Google OAuth)
 * and verified KYC profile persistence in public.citizens.
 */
export function useCitizenAuth() {
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [citizen, setCitizen] = useState<CitizenProfile | null>(null);
  const [rawSelfieRef, setRawSelfieRef] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const loadCitizenProfile = useCallback(async (user: User) => {
    const client = requireSupabase();
    const { data, error } = await client
      .from('citizens')
      .select('uid, full_name, phone, email, selfie_url, verified_at')
      .eq('uid', user.id)
      .maybeSingle<CitizenRow>();

    if (error) {
      throw new Error(error.message || 'Unable to load citizen profile.');
    }

    if (!data) {
      setCitizen(null);
      setRawSelfieRef('');
      return;
    }

    const signedMap = await resolveEvidenceUrls([data.selfie_url]);
    const displaySelfie = signedMap.get(data.selfie_url) || data.selfie_url;

    setRawSelfieRef(data.selfie_url);
    setCitizen({
      id: data.uid,
      fullName: data.full_name,
      phone: data.phone,
      email: data.email,
      selfieUrl: displaySelfie,
      verifiedAt: data.verified_at
    });
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;

    void supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const user = data.session?.user ?? null;
      setAuthUser(user);
      if (user) {
        setIsLoading(true);
        try {
          await loadCitizenProfile(user);
        } catch (err) {
          console.error('Failed to load citizen KYC profile:', err);
          setCitizen(null);
        } finally {
          if (mounted) {
            setIsLoading(false);
            setAuthReady(true);
          }
        }
      } else {
        setCitizen(null);
        setAuthReady(true);
      }
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setAuthUser(user);
      if (!user) {
        setCitizen(null);
        setRawSelfieRef('');
        setAuthReady(true);
        return;
      }

      setIsLoading(true);
      void loadCitizenProfile(user)
        .catch((err) => {
          console.error('Failed to refresh citizen profile:', err);
          setCitizen(null);
        })
        .finally(() => {
          if (mounted) {
            setIsLoading(false);
            setAuthReady(true);
          }
        });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadCitizenProfile]);

  const signInWithEmail = useCallback(
    async ({ email, password }: CitizenEmailAuthPayload): Promise<User> => {
      const client = requireSupabase();
      setIsLoading(true);
      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (error || !data.user) {
          throw new Error(error?.message || 'Invalid email or password.');
        }
        setAuthUser(data.user);
        await loadCitizenProfile(data.user);
        return data.user;
      } finally {
        setIsLoading(false);
      }
    },
    [loadCitizenProfile]
  );

  const signUpWithEmail = useCallback(
    async ({ email, password }: CitizenEmailAuthPayload): Promise<{ needsEmailConfirmation: boolean }> => {
      const client = requireSupabase();
      setIsLoading(true);
      try {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}${window.location.pathname}`
          }
        });
        if (error) {
          throw new Error(error.message);
        }
        if (data.session?.user) {
          setAuthUser(data.session.user);
          await loadCitizenProfile(data.session.user);
          return { needsEmailConfirmation: false };
        }
        return { needsEmailConfirmation: true };
      } finally {
        setIsLoading(false);
      }
    },
    [loadCitizenProfile]
  );

  const signInWithGoogle = useCallback(async (): Promise<void> => {
    const client = requireSupabase();
    setIsLoading(true);
    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${window.location.pathname}`
        }
      });
      if (error) {
        throw new Error(error.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const completeKycProfile = useCallback(
    async (payload: CitizenKycPayload): Promise<CitizenProfile> => {
      const client = requireSupabase();
      const {
        data: { user }
      } = await client.auth.getUser();

      if (!user || !user.email) {
        throw new Error('Please sign in before completing KYC verification.');
      }

      setIsLoading(true);
      try {
        const normalizedPhone = normalizePHPhone(payload.phone);
        const cleanFullName = payload.fullName.trim().slice(0, 120);
        const cleanEmail = user.email.trim().toLowerCase().slice(0, 160);
        const verifiedAt = formatPhtTimestamp().slice(0, 64);

        const storedSelfieRef = await uploadEvidenceDataUrl(
          'selfies',
          user.id,
          `kyc-${Date.now()}`,
          payload.selfieUrl
        );

        const { error } = await client.from('citizens').upsert(
          {
            uid: user.id,
            full_name: cleanFullName,
            phone: normalizedPhone,
            email: cleanEmail,
            selfie_url: storedSelfieRef,
            verified_at: verifiedAt
          },
          { onConflict: 'uid' }
        );

        if (error) {
          throw new Error(error.message || 'Unable to save KYC verification.');
        }

        setRawSelfieRef(storedSelfieRef);
        const profile: CitizenProfile = {
          id: user.id,
          fullName: cleanFullName,
          phone: normalizedPhone,
          email: cleanEmail,
          selfieUrl: payload.selfieUrl,
          verifiedAt
        };
        setCitizen(profile);
        return profile;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    setCitizen(null);
    setRawSelfieRef('');
    setAuthUser(null);
    if (supabase) {
      await supabase.auth.signOut();
    }
  }, []);

  return {
    isConfigured: isSupabaseConfigured,
    authReady,
    authUser,
    citizen,
    rawSelfieRef,
    isAuthenticated: Boolean(authUser && citizen),
    isLoading,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    completeKycProfile,
    logout
  };
}

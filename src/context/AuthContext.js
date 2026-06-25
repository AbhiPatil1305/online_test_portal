import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser]         = useState(null);   // full profile row from DB
  const [isLoading, setIsLoading] = useState(true); // true while restoring session
  const [error, setError]       = useState(null);

  // ─────────────────────────────────────────────────────────────────────────
  // Helper: fetch the profile row from public.profiles for a given auth user
  // ─────────────────────────────────────────────────────────────────────────
  const fetchProfile = async (authUser) => {
    const { data, error: profileErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single();

    if (profileErr || !data) return null;
    return { ...data, email: authUser.email };
  };

  // ─────────────────────────────────────────────────────────────────────────
  // On mount: restore existing session (works after app restart too)
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const profile = await fetchProfile(session.user);
        setUser(profile);
      }
      setIsLoading(false);
    });

    // Listen for login / logout events from Supabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          const profile = await fetchProfile(session.user);
          setUser(profile);
        } else {
          setUser(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // LOGIN  — works for both students (email) and admin (email)
  // ─────────────────────────────────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    setIsLoading(true);
    setError(null);

    const { data, error: authErr } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (authErr) {
      setError(authErr.message);
      setIsLoading(false);
      return { success: false, error: authErr.message };
    }

    const profile = await fetchProfile(data.user);
    if (!profile) {
      setError('Profile not found. Contact admin.');
      setIsLoading(false);
      return { success: false, error: 'Profile not found.' };
    }

    setUser(profile);
    setIsLoading(false);
    return { success: true, role: profile.role };
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // REGISTER STUDENT
  // Creates an auth user + inserts extended profile fields
  // ─────────────────────────────────────────────────────────────────────────
  const registerStudent = useCallback(async (studentData) => {
    setIsLoading(true);
    setError(null);

    const { name, email, usn, college, branch, semester, password } = studentData;

    // 1. Create auth user with metadata (trigger will auto-insert into profiles)
    const { data: authData, error: signUpErr } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          name,
          role: 'student',       // passed to handle_new_user() trigger
        },
      },
    });

    if (signUpErr) {
      setError(signUpErr.message);
      setIsLoading(false);
      return { success: false, error: signUpErr.message };
    }

    // 2. Update the profile row with the extra student fields the trigger didn't fill
    if (authData.user) {
      const { error: profileErr } = await supabase
        .from('profiles')
        .update({
          usn:      usn.trim().toUpperCase(),
          college:  college.trim(),
          branch:   branch.trim(),
          semester: semester.trim(),
          status:   'active',
        })
        .eq('id', authData.user.id);

      if (profileErr) {
        // Non-fatal: profile was created, just extra fields failed
        console.warn('Profile update warning:', profileErr.message);
      }
    }

    setIsLoading(false);
    return { success: true };
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE PROFILE  (e.g. from StudentProfileScreen)
  // ─────────────────────────────────────────────────────────────────────────
  const updateStudentProfile = useCallback(async (updatedFields) => {
    if (!user) return { error: new Error('User not logged in') };

    const { password, ...profileFields } = updatedFields;
    
    try {
      if (password) {
        const { error: authErr } = await supabase.auth.updateUser({ password });
        if (authErr) return { error: authErr };
      }

      if (Object.keys(profileFields).length > 0) {
        const { error: updateErr } = await supabase
          .from('profiles')
          .update(profileFields)
          .eq('id', user.id);

        if (updateErr) return { error: updateErr };
        setUser(prev => ({ ...prev, ...profileFields }));
      }
      return { success: true };
    } catch (err) {
      return { error: err };
    }
  }, [user]);

  // ─────────────────────────────────────────────────────────────────────────
  // LOGOUT
  // ─────────────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Network error during sign out, forcing local logout:', err);
    } finally {
      setUser(null);
      setError(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        isAuthenticated: !!user,
        login,
        registerStudent,
        updateStudentProfile,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

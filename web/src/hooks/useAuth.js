import { useEffect, useMemo, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, signInWithRedirect, signOut } from 'firebase/auth';
import { auth, getFirebaseConfigError, googleProvider } from '../firebase';

function parseAllowedEmails() {
  return (import.meta.env.VITE_ALLOWED_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const allowedEmails = useMemo(() => parseAllowedEmails(), []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      console.error('Error completing redirect sign in: ', err);
      setError(err.message || 'Failed to complete sign in.');
      setLoading(false);
    });
  }, []);

  const signIn = async () => {
    try {
      setError(null);
      const configError = getFirebaseConfigError();

      if (configError) {
        throw new Error(configError);
      }

      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      console.error('Error signing in: ', err);
      setError(err.message || 'Failed to sign in.');
    }
  };

  const signOutUser = async () => {
    try {
      setError(null);
      await signOut(auth);
    } catch (err) {
      console.error('Error signing out: ', err);
      setError(err.message || 'Failed to sign out.');
    }
  };

  const isAuthorized = Boolean(
    user?.email &&
    (allowedEmails.length === 0 || allowedEmails.includes(user.email.toLowerCase())),
  );

  return {
    user,
    loading,
    error,
    isAuthorized,
    signIn,
    signOutUser,
  };
}

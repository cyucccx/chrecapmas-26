import { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { withTimeout } from '../utils/withTimeout.js';
import { auth, db, getFirebaseConfigError, googleProvider } from '../firebase';

async function emailExistsInMeetups(userEmail) {
  if (!userEmail) return false;
  if (!db) throw new Error(getFirebaseConfigError() || 'Firebase Firestore is not initialized.');

  const meetupAccessQuery = query(
    collection(db, 'meetups'),
    where('visibleToEmails', 'array-contains', userEmail.toLowerCase()),
    limit(1),
  );
  const snapshot = await withTimeout(getDocs(meetupAccessQuery), 20000, '驗證回顧存取權限逾時，請檢查網路後重新登入。');

  return !snapshot.empty;
}

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const configError = getFirebaseConfigError();

    if (configError || !auth) {
      setUser(null);
      setIsAuthorized(false);
      setError(configError || 'Firebase Authentication is not initialized.');
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      try {
        if (cancelled) return;

        setLoading(true);
        setUser(currentUser);
        setError(null);

        if (!currentUser?.email) {
          setIsAuthorized(false);
          setLoading(false);
          return;
        }

        const hasMeetupAccess = await emailExistsInMeetups(currentUser.email);

        if (!cancelled) {
          setIsAuthorized(hasMeetupAccess);
          setLoading(false);
        }
      } catch (err) {
        console.error('Error checking meetup access: ', err);

        if (!cancelled) {
          setIsAuthorized(false);
          setError(
            err.code === 'permission-denied'
              ? 'Google login succeeded, but Firestore denied checking meetup access. Check Firestore rules for meetups.visibleToEmails.'
              : err.message || 'Failed to check meetup access.',
          );
          setLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const signIn = async () => {
    try {
      setError(null);
      const configError = getFirebaseConfigError();

      if (configError || !auth || !googleProvider) {
        throw new Error(configError || 'Firebase Authentication is not initialized.');
      }

      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Error signing in: ', err);

      setError(
        err.code === 'auth/unauthorized-domain'
          ? 'This domain is not authorized in Firebase Authentication. Add it in Firebase Console > Authentication > Settings > Authorized domains.'
          : err.code === 'auth/popup-blocked'
            ? '瀏覽器擋住了 Google 登入視窗。請允許彈出式視窗，或使用手機瀏覽器重新開啟網站。'
            : err.code === 'auth/popup-closed-by-user'
              ? 'Google 登入視窗已關閉。請回到網站重新登入，並在同一個瀏覽器完成驗證。'
          : err.code === 'auth/web-storage-unsupported' || err.code === 'auth/operation-not-supported-in-this-environment'
            ? '目前的瀏覽器無法完成登入。請使用 Chrome 或 Safari 開啟網站後再試一次。'
          : err.message || 'Failed to sign in.',
      );
    }
  };

  const signOutUser = async () => {
    try {
      setError(null);
      if (!auth) throw new Error(getFirebaseConfigError() || 'Firebase Authentication is not initialized.');
      await signOut(auth);
    } catch (err) {
      console.error('Error signing out: ', err);
      setError(err.message || 'Failed to sign out.');
    }
  };

  return {
    user,
    loading,
    error,
    isAuthorized,
    signIn,
    signOutUser,
  };
}

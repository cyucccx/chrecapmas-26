import { useState, useEffect, useMemo } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { buildMeetupSlides } from '../data/recap.js';
import { fetchRecapSource, getProfileParticipantNames } from '../data/recapRepository.js';

export function useRecapData({ enabled = true, user = null } = {}) {
  const [source, setSource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const retry = () => setAttempt((value) => value + 1);
  const data = useMemo(() => {
    if (!source) return [];
    const { currentParticipantNames, profile, companionProfile, participantDisplayNames } = source.options;
    return buildMeetupSlides(source.items, currentParticipantNames, profile, 2026,
      import.meta.env.VITE_RECAP_ADMIN_NAME || 'admin', import.meta.env.VITE_RECAP_ADMIN_PHOTO_URL || '',
      companionProfile, participantDisplayNames);
  }, [source]);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      if (!enabled) {
        setSource(null); setError(null); setLoading(false);
        return;
      }
      setLoading(true); setError(null);
      try {
        const result = await fetchRecapSource(user);
        if (!cancelled) { setSource(result); setLoading(false); }
      } catch (err) {
        if (!cancelled) {
          setError(err.code === 'permission-denied'
            ? '帳號已登入，但無法讀取相聚紀錄。請確認 Firestore 規則與 visibleToEmails 設定。'
            : err.message || 'Failed to load data.');
          setLoading(false);
        }
      }
    };
    fetchData();
    return () => { cancelled = true; };
  }, [enabled, user, attempt]);

  // Rankings can be regenerated while a recap is already open.
  // Keep the profile fresh without blocking the initial meetup fetch.
  const profileId = source?.options.profile?.profileId;
  useEffect(() => {
    if (!enabled || !profileId || !db) return;
    return onSnapshot(doc(db, 'participantProfiles', profileId), (snapshot) => {
      if (!snapshot.exists()) return;
      const profile = { ...snapshot.data(), profileId: snapshot.id };
      setSource((previous) => {
        if (!previous || JSON.stringify(previous.options.profile) === JSON.stringify(profile)) return previous;
        const names = getProfileParticipantNames(profile);
        return { ...previous, options: { ...previous.options, profile,
          currentParticipantNames: names.length ? names : previous.options.currentParticipantNames } };
      });
    }, (err) => console.warn('Unable to subscribe to recap profile updates.', err));
  }, [enabled, profileId]);

  return { data, loading, error, retry };
}

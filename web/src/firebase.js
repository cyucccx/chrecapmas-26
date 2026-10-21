import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

export function getFirebaseConfigError() {
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey === 'your_api_key') {
    return 'Missing VITE_FIREBASE_API_KEY. Add it to web/.env locally and to Cloudflare Pages environment variables for deployments.';
  }

  if (!firebaseConfig.apiKey.startsWith('AIza')) {
    return 'VITE_FIREBASE_API_KEY does not look like a Firebase Web API key. Copy it from Firebase Console > Project settings > Your apps > Web app > firebaseConfig.';
  }

  if (!firebaseConfig.projectId || firebaseConfig.projectId === 'your_project_id') {
    return 'Missing VITE_FIREBASE_PROJECT_ID in web/.env.';
  }

  if (!firebaseConfig.authDomain) {
    return 'Missing VITE_FIREBASE_AUTH_DOMAIN. Set it to chrecapmas-26.firebaseapp.com.';
  }

  if (firebaseConfig.authDomain.includes(',')) {
    return 'VITE_FIREBASE_AUTH_DOMAIN must be a single domain, not a comma-separated list. Use chrecapmas-26.firebaseapp.com.';
  }

  if (firebaseConfig.authDomain.endsWith('.pages.dev')) {
    return 'VITE_FIREBASE_AUTH_DOMAIN is set to a Cloudflare Pages domain. Set it to chrecapmas-26.firebaseapp.com instead; Pages domains belong only in Firebase Authorized domains.';
  }

  if (!firebaseConfig.appId || !firebaseConfig.appId.startsWith('1:')) {
    return 'VITE_FIREBASE_APP_ID is invalid. It should look like 1:...:web:..., not the project id.';
  }

  return null;
}

const firebaseConfigError = getFirebaseConfigError();
const app = firebaseConfigError ? null : initializeApp(firebaseConfig);

export const auth = app ? getAuth(app) : null;
export const googleProvider = app ? new GoogleAuthProvider() : null;
export const db = app ? initializeFirestore(app, { experimentalForceLongPolling: true }) : null;

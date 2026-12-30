import { getApp, getApps, initializeApp } from "firebase/app";
import type {
    Auth,
    GoogleAuthProvider as GoogleAuthProviderType,
} from "firebase/auth";
import {
    browserLocalPersistence,
    getAuth,
    GoogleAuthProvider,
    setPersistence,
    updateProfile,
} from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import {
    addDoc,
    collection,
    doc,
    getDoc,
    getFirestore,
    onSnapshot,
    query,
    serverTimestamp,
    setDoc,
    updateDoc,
    where,
} from "firebase/firestore";
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";

const DEFAULT_AUTH_DOMAIN = "bytecode-c55af.firebaseapp.com";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  // Set NEXT_PUBLIC_AUTH_HELPER_DOMAIN to the site's own domain only after
  // adding https://<domain>/__/auth/handler to the Google OAuth client's
  // redirect URIs; until then Google sign-in needs this default.
  authDomain:
    process.env.NEXT_PUBLIC_AUTH_HELPER_DOMAIN || DEFAULT_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase only once if credentials are available
let app = null;
let auth: Auth | null = null;

if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  try {
    app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    auth = typeof window !== "undefined" ? getAuth(app) : null;
  } catch (error) {
    console.error("Firebase initialization failed:", error);
  }
}

// Set auth persistence to LOCAL for longer sessions (up to 1 year)
if (auth) {
  setPersistence(auth, browserLocalPersistence).catch((error) => {
    console.error("Error setting auth persistence:", error);
  });
}

let googleProvider: GoogleAuthProviderType | null = null;
if (app) {
  googleProvider = new GoogleAuthProvider();

  // Add scopes for the permissions you want to request
  googleProvider.addScope("email");
  googleProvider.addScope("profile");

  // Set custom parameters for better UX
  googleProvider.setCustomParameters({
    prompt: "consent", // Always show consent screen
    display: "popup", // Use popup for better mobile experience
  });
}

/**
 * Full-page Google sign-in only finishes when the auth domain is this site:
 * browsers block the cross-site storage it needs otherwise, and people come
 * back signed out with no error.
 */
export function canRedirectSignIn(): boolean {
  return (
    typeof window !== "undefined" &&
    firebaseConfig.authDomain === window.location.host
  );
}

const db: Firestore | null = app ? getFirestore(app, "(default)") : null;
const storage = app ? getStorage(app) : null;

export {
    addDoc,
    auth as auth,
    collection,
    db as db,
    doc,
    getDoc,
    getDownloadURL,
    googleProvider as googleProvider,
    onSnapshot,
    query,
    ref,
    serverTimestamp,
    setDoc,
    storage,
    updateDoc,
    updateProfile,
    uploadBytes,
    where
};


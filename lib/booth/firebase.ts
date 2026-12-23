import { getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app'
import { getFirestore, type Firestore } from 'firebase/firestore'

/**
 * Firebase configuration for the dedicated Election Booth project.
 * This is intentionally separate from the village app's default Firebase app
 * (lib/firebase.js → jamsuli-village) — both can coexist in the same bundle.
 *
 * Firebase web API keys are not secrets; access is controlled by Firestore
 * security rules (see firestore.rules at the project root).
 */
export const BOOTH_FIREBASE_CONFIG: FirebaseOptions = {
  apiKey: 'AIzaSyCt6hiZjmv0zKUMSSv-EUq1W8KELF_2Y4M',
  authDomain: 'satsole-booth-261.firebaseapp.com',
  projectId: 'satsole-booth-261',
  storageBucket: 'satsole-booth-261.firebasestorage.app',
  messagingSenderId: '750408809881',
  appId: '1:750408809881:web:928e4dee92e3d60fc52708',
  measurementId: 'G-5B9GFHKJCY',
}

/** Named app so we never clash with the default (village) Firebase app. */
export const BOOTH_APP_NAME = 'satsole-booth'

/** Firestore project id (useful for UI hints / error messages). */
export const BOOTH_PROJECT_ID = BOOTH_FIREBASE_CONFIG.projectId as string

export const isFirebaseConfigured = Boolean(
  BOOTH_FIREBASE_CONFIG.apiKey && BOOTH_FIREBASE_CONFIG.projectId && BOOTH_FIREBASE_CONFIG.appId
)

function getBoothApp(): FirebaseApp {
  const existing = getApps().find(app => app.name === BOOTH_APP_NAME)
  return existing ?? initializeApp(BOOTH_FIREBASE_CONFIG, BOOTH_APP_NAME)
}

export const boothApp: FirebaseApp = getBoothApp()

/** Firestore instance for the satsole-booth-261 project. */
export const boothDb: Firestore = getFirestore(boothApp)

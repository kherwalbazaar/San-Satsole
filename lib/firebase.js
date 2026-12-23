import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyAGWRQ0W1AKrEWpcwn21O0eCjkGoS6aOTQ',
  authDomain: 'jamsuli-village.firebaseapp.com',
  projectId: 'jamsuli-village',
  storageBucket: 'jamsuli-village.firebasestorage.app',
  messagingSenderId: '207949964828',
  appId: '1:207949964828:web:7d9a0ceee5faf96ab921d9',
  measurementId: 'G-4YRMH1CQHG'
}

const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

export { db }
export default app

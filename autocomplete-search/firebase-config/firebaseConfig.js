// firebase-config/firebaseConfig.js
// =====================================
// Firebase Firestore Configuration
// =====================================
// Replace the placeholder values below with your Firebase project credentials.
// You can find these in Firebase Console → Project Settings → General → Your apps
//
// SECURITY NOTE:
//   - These keys are safe to include in frontend code (they are restricted by Firebase Security Rules)
//   - Set up Firestore Security Rules to control read/write access
//   - Never commit your backend serviceAccountKey.json to version control

import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

export default app;

/* ─────────────────────────────────────────────────────────
   FIRESTORE SECURITY RULES (paste in Firebase Console)
   ─────────────────────────────────────────────────────────

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Words collection — public read, authenticated write
    match /words/{wordId} {
      allow read: if true;
      allow write: if request.auth != null;
    }

    // Search history — anyone can write, only authenticated users can read
    match /search_history/{docId} {
      allow create: if true;
      allow read: if request.auth != null;
    }
  }
}

   ─────────────────────────────────────────────────────────
   FIRESTORE INDEXES (created automatically or add manually)
   ─────────────────────────────────────────────────────────
   Collection: words
     - Field: frequency (Descending)
     - Field: word (Ascending)

   Collection: search_history
     - Field: timestamp (Descending)
     - Field: query (Ascending)
*/

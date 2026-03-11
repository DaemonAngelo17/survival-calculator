import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// The app configures Firebase if environment variables are provided.
// Since you haven't provided a config yet, we will use a fallback mock behavior in the App if config is missing.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "mock-key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "mock-domain",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "mock-project",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "mock-bucket",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "mock-sender",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "mock-app"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Helper for dev mock scenario
export const isMockFirebase = firebaseConfig.apiKey === "mock-key";

// config/firebaseConfig.js
import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBcvhCS6Dlsnx-ysOmRzRBFOut-EayMejY",
  authDomain: "swappieexpo.firebaseapp.com",
  projectId: "swappieexpo",
  storageBucket: "swappieexpo.appspot.com",
  messagingSenderId: "63307646055",
  appId: "1:63307646055:web:ff5c9c61d9bbd40d2100c2",
};

// Inicializa Firebase solo si aún no está inicializado
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Firestore
const db = getFirestore(app);

// Exporta app y db
export { db };
export default app;

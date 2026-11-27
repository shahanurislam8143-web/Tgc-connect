import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import * as A from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import * as F from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as S from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyBfddx188Ia99Ac3-O14rHI-EfdBWnYpnI",
  authDomain: "tgcollege-a2e93.firebaseapp.com",
  projectId: "tgcollege-a2e93",
  storageBucket: "tgcollege-a2e93.firebasestorage.app",
  messagingSenderId: "566629298674",
  appId: "1:566629298674:web:814fdbeefcc77939ddbb6b",
  measurementId: "G-9GC5NPS2JX"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = A.getAuth(app);
export const db = F.getFirestore(app);
export const storage = S.getStorage(app);
export { A, F, S };

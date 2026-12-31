import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA2PFm_9-r-K22Nd_KT-n_uOazERqKoKBg",
  authDomain: "vanovich667smp.firebaseapp.com",
  projectId: "vanovich667smp",
  storageBucket: "vanovich667smp.firebasestorage.app",
  messagingSenderId: "302411862277",
  appId: "1:302411862277:web:c5bc59b5324714aae1a76c"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

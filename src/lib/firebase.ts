import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD8npEN7D5clk7ESQf4h4vsAz62pnJA9R0",
  authDomain: "danghouse-v1.firebaseapp.com",
  projectId: "danghouse-v1",
  storageBucket: "danghouse-v1.firebasestorage.app",
  messagingSenderId: "265749957525",
  appId: "1:265749957525:web:470a1159124aaeece6449c"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);


export default app;

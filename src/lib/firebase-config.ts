// Import the functions you need from the SDKs you need
import { initializeApp, getApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  projectId: "time-mine",
  appId: "1:733833376473:web:08429ed80eb5adc57dc4c8",
  storageBucket: "time-mine.firebasestorage.app",
  apiKey: "AIzaSyAjcJwX7wGqhKxpkZLqjsqlq36VuU4YYEI",
  authDomain: "time-mine.firebaseapp.com",
  messagingSenderId: "733833376473",
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };

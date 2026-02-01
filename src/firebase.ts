import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyAT0R9vX0FrcccSGvGdsv_WqanOc-uP7Nw",
    authDomain: "nexus-launcher-bb446.firebaseapp.com",
    projectId: "nexus-launcher-bb446",
    storageBucket: "nexus-launcher-bb446.firebasestorage.app",
    messagingSenderId: "236719479527",
    appId: "1:236719479527:web:14ff0543dc4c20cce06042",
    measurementId: "G-J397QQ59LR"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

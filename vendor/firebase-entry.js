// מקור הקובץ vendor/firebase-13.4.0.js. בנייה מחדש:
//   npm i firebase@13.4.0 esbuild && npx esbuild vendor/firebase-entry.js --bundle --format=esm --minify --target=es2019 --legal-comments=eof --outfile=vendor/firebase-13.4.0.js
export { initializeApp } from 'firebase/app';
export { getAuth, connectAuthEmulator, onAuthStateChanged, signInAnonymously, GoogleAuthProvider, linkWithPopup, linkWithRedirect, signInWithPopup, signInWithRedirect, signInWithCredential, getRedirectResult, signOut } from 'firebase/auth';
export { initializeFirestore, connectFirestoreEmulator, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';

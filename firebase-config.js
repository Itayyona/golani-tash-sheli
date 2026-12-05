// הגדרות Firebase של "הת"ש שלי".
// מעתיקים לכאן את ה-config מ-Firebase Console > Project settings > Your apps > Web app.
// המפתחות האלה ציבוריים מטבעם (הם מזהים את הפרויקט, לא סיסמה) – ההגנה על הנתונים היא בחוקי האבטחה (firestore.rules).
// כל עוד הערך הוא null, האפליקציה עובדת כרגיל ושומרת רק בטלפון.
// מתג חירום: אם יש בעיה עם Firebase (למשל נגמרה המכסה היומית), משנים את false ל-true ושומרים.
// האתר ימשיך לעבוד כרגיל, והסימונים יישמרו רק בטלפון. כדי להחזיר את הענן – משנים חזרה ל-false.
window.TASH_CLOUD_OFF = false;

window.TASH_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCa92o7DlOc-uaFnpd9EvdcgsjaW-q77DI",
  authDomain: "golanisheli-d20ef.firebaseapp.com",
  projectId: "golanisheli-d20ef",
  storageBucket: "golanisheli-d20ef.firebasestorage.app",
  messagingSenderId: "194478640140",
  appId: "1:194478640140:web:acd0a54f12dea71f39f229",
  measurementId: "G-FQ8H8DMZ1E"
};
/* דוגמה:
window.TASH_FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "golani-tash-sheli.firebaseapp.com",
  projectId: "golani-tash-sheli",
  storageBucket: "golani-tash-sheli.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/

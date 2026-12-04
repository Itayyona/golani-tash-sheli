# Connecting "הת"ש שלי" to Firebase

The app works without Firebase (everything is saved on the phone). Once you fill in `firebase-config.js`, each user's progress is also saved in Firestore, so it survives a phone change or a cleared browser.

## What gets saved

One document per user at `users/{uid}`:

| Field | What it is |
|---|---|
| `checks` | Which documents the user ticked in each request's checklist |
| `scale`, `hc` | Text size and high-contrast settings |
| `track` | חובה / קבע |
| `updatedAt`, `v` | Server time of the last save, schema version |

The free text in "לא בטוח/ה מה לבקש?" is **never** sent anywhere, as the app promises.

Every visitor is signed in anonymously and silently, so saving just works. A user can tap **"שמירה בין מכשירים (Google)"** to attach their Google account; the same data then appears on every device they sign into.

## Setup (about 10 minutes)

1. Go to https://console.firebase.google.com, **Add project** (e.g. `golani-tash-sheli`). Google Analytics is optional.
2. **Build > Firestore Database > Create database**. Choose location `europe-west1` (or the closest to Israel), start in **production mode**.
3. **Firestore > Rules**: paste the contents of [`firestore.rules`](firestore.rules) and **Publish**.
4. **Build > Authentication > Get started > Sign-in method**: enable **Anonymous** and **Google**.
5. **Authentication > Settings > Authorized domains**: add `golani-tash-sheli.netlify.app` (and your custom domain if you have one).
6. **Project settings (⚙️) > Your apps > Web (`</>`)**: register an app, copy the `firebaseConfig` object, and paste it into `firebase-config.js`:
   ```js
   window.TASH_FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..." };
   ```
   These values are public by design (they identify the project, they are not a password). The security rules are what protect the data.
7. Deploy the site as usual.

## Capacity for ~1000 users

The free Spark plan allows 50,000 reads and 20,000 writes per day and 1 GiB of storage. Each user's document is a few KB, and the app batches changes (one write per ~1 second of activity), so 1000 active users fit comfortably on the free plan.

## Security rules in short

- A user can read and write **only their own** `users/{uid}` document.
- Writes must have exactly the expected fields, valid values, at most 300 checklist entries, and the server timestamp.
- Everything else in the database is closed.

Recommended extra: turn on **App Check** (reCAPTCHA Enterprise) in the console once the site is live, to block scripts that are not your app.

## Local testing with the emulator

```bash
npx firebase-tools emulators:start --project demo-tash --only auth,firestore
```
Then serve the folder on `localhost` and set `emulator: true` inside `TASH_FIREBASE_CONFIG`. The flag only works on localhost.

## Updating the Firebase library

`vendor/firebase-13.4.0.js` is a local bundle (so the app works offline and does not depend on a CDN). Rebuild it with the command at the top of `vendor/firebase-entry.js`.

# Firebase setup — Election Booth Data Management

All voter data lives in **Firebase Firestore** (project **`satsole-booth-261`**). No `.env.local` file is needed — the Firebase config is in `lib/booth/firebase.ts`.

The configuration lives in [`lib/booth/firebase.ts`](lib/booth/firebase.ts) and initializes a **named** Firebase app (`satsole-booth`) so it can coexist with the village dashboard's existing Firebase app (`jamsuli-village` in `lib/firebase.js`).

## 1. Where data is stored

- **Project:** `satsole-booth-261`
- **Database:** Cloud Firestore (default database)
- **Collection:** `voters` — one document per voter

Each voter document has this shape (see `types/voter.ts` and `lib/booth/votersRepo.ts`):

| Field | Type | Notes |
|---|---|---|
| `booth_no` | string | required |
| `serial_no` | number \| null | optional |
| `epic_no` | string \| null | stored upper-case; unique when present (checked in app code) |
| `full_name` | string | required |
| `relative_name` | string \| null | Father / Husband / Mother name |
| `gender` | `'Male' \| 'Female' \| 'Other' \| null` | |
| `dob` | string \| null | `YYYY-MM-DD` — primary age source |
| `base_age` | number \| null | legacy fallback only (used when `dob` is null) |
| `added_year` | number \| null | legacy fallback only — year `base_age` was recorded |
| `mobile_no` | string \| null | |
| `ward_or_village` | string \| null | |
| `house_no` | string \| null | |
| `is_active` | boolean | archived voters have `is_active: false` |
| `created_at` | string (ISO 8601) | written by the app on create |

**No static `age` field is stored.** Age and age group are always calculated from `dob` (or `base_age` + `added_year` for legacy records) as of the selected "Age as of date".

## 2. Publish the Firestore security rules

Firestore rejects reads/writes until the rules allow access to `voters`. The rules are in [`firestore.rules`](firestore.rules).

**Option A — Firebase Console (quickest):**

1. Open <https://console.firebase.google.com/project/satsole-booth-261/firestore/rules>.
2. Replace the rules with the contents of `firestore.rules`.
3. Click **Publish**.

**Option B — Firebase CLI:**

```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project satsole-booth-261
```

> The current rules allow open read/write on `voters` because the app has no sign-in yet. Tighten them with Firebase Authentication before a public launch.

## 3. Using the dashboard

Open `/booth` (or **Election Booth** in the ☰ sidebar menu):

- When the `voters` collection is empty, the dashboard offers **Load Sample Voters (19)** — a one-click batch write of 19 sample records into Firestore for testing. It only works while the collection is empty.
- Or add voters individually, import a CSV, or export filtered results to CSV.
- The footer shows **Synced with Firebase (satsole-booth-261)** when connected.

## 4. Notes

- **Analytics:** the `measurementId` from the Firebase console snippet is kept in the config, but `firebase/analytics` is not initialized in the app (it is not needed for data management and keeps the page bundle smaller).
- **Emulator:** to test locally against the Firebase Emulator Suite, point `boothDb` in `lib/booth/firebase.ts` at the emulator with `connectFirestoreEmulator(boothDb, 'localhost', 8080)`.
- **Archiving:** archiving sets `is_active: false`; the document stays in Firestore. Set it back to `true` in the Firebase Console to restore a voter.

# BUKÁS Mobile (Expo)

Native Expo / Metro port of the BUKÁS PWA in `/demo`. Same features, real camera, real fonts, real offline storage.

## Quick start

```bash
cd app
npm install     # uses legacy-peer-deps (see .npmrc) so it works on Expo SDK 51
npm start       # or: npm run dev
```

Scan the printed QR with **Expo Go** on Android (or iOS).

> If you see `ERESOLVE` from `react-native-worklets` you skipped `.npmrc` — re-run inside `app/` so `.npmrc` is picked up, or use `npm install --legacy-peer-deps`.

### Demo credentials

| Role     | Username  | PIN   |
| -------- | --------- | ----- |
| Student  | `student` | `1234` |
| Teacher  | `teacher` | `1234` |

## Features

- **Splash + Role Select** — animated owl-intro video then student / teacher cards.
- **PIN Login** — shake + haptic on wrong PIN, success haptic on right.
- **Student**
  - Home with daily streak + 3 subjects + recent activity (synced from AsyncStorage).
  - Lessons hub + per-subject lesson lists.
  - 10 lessons across Science / Math / English.
  - 10 quizzes with progress, instant feedback, haptics, owl reward screen.
  - Progress Export — generates a real QR with full quiz history.
- **Teacher**
  - Dashboard with class stats + flagged students.
  - **Tommy (GuroBot)** — Groq llama-3.1-8b chat for lesson plans + quizzes.
  - **Records** — class record book that merges any scanned student QRs.
  - **Scan** — live camera QR scanner via `expo-camera`, persists scanned scores.

## Stack

- Expo SDK 54 + Expo Router v6 (file-based routing)
- React 19 + React Native 0.81 + TypeScript
- NativeWind 4 (Tailwind tokens) + custom theme color tokens
- `expo-camera` for QR scanning
- `react-native-qrcode-svg` for QR generation
- `react-native-reanimated` for fades, shakes, typing dots
- `expo-haptics`, `expo-video`, `expo-image`, `expo-font`
- `@react-native-async-storage/async-storage` for offline persistence

## Environment

Create `app/.env`:

```
EXPO_PUBLIC_GROQ_API_KEY=gsk_your_key_here
```

(One is already committed for the demo — replace before any public release.)

## Build a preview APK

```bash
npm install -g eas-cli
eas login
eas build --profile preview --platform android
```

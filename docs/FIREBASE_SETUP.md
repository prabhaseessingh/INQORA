# Firebase setup

About 15 minutes from an empty Firebase project to a running app.

## 1. Create the project

1. Go to the [Firebase console](https://console.firebase.google.com) and create a project.
2. Add a **Web app** and copy its config object.
3. Paste the config object into `src/config.ts`.

## 2. Firebase AI Logic

1. Open **AI Logic** in the console and click **Get started**.
2. Choose the **Gemini Developer API** provider (no billing needed to start).
3. Install the SDK — version **12.5.0 or later** is required for hybrid inference:

```bash
npm install firebase@latest
```

## 3. App Check (required)

1. In **App Check**, register the web app with **reCAPTCHA Enterprise** and put the site key in `recaptchaSiteKey` in `src/config.ts`.
2. In the **APIs** tab, make sure enforcement is on for Firebase AI Logic.
3. For local development, the app sets this before initialising App Check:

```ts
if (import.meta.env.DEV) (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
```

4. Run the app, copy the debug token printed in the browser console, and add it under **App Check → Apps → Manage debug tokens**.

Do not add `localhost` to the reCAPTCHA allowed domains, and never ship debug tokens in a production build.

## 4. Remote Config

Import the defaults from [REMOTE_CONFIG.md](REMOTE_CONFIG.md), or publish them from the CLI:

```bash
firebase remoteconfig:get -o remoteconfig.template.json   # inspect
firebase deploy --only remoteconfig
```

## 5. Firestore

1. Create a Firestore database in production mode.
2. Deploy the rules and indexes:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

## 6. Authentication

Enable **Google** and **Anonymous** sign-in. Anonymous sign-in lets judges try the app without an account; anonymous users get lower credit caps.

## 7. Enable Gemini Nano in Chrome

| Requirement | Value |
| --- | --- |
| Browser | Chrome on desktop, version 139 or later |
| Flag | `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → **Enabled**, then restart |
| Storage | Enough free disk space for the model download |

Check in DevTools:

```js
await LanguageModel.availability();   // "available", "downloadable" or "unavailable"
```

The app's **Prepare on-device model** button calls `model.initializeDeviceModel(...)` after a user click and shows progress. Until the model is ready, `PREFER_ON_DEVICE` requests use the cloud automatically.

## 8. Deploy

```bash
git push   # Render rebuilds from main (see render.yaml)
```

## Configuration files

| File | Purpose |
| --- | --- |
| `src/config.ts` | Firebase web config and the reCAPTCHA Enterprise site key (public identifiers) |
| `remoteconfig.template.json` | Remote Config defaults |
| `firestore.rules` | Firestore security rules |
| `render.yaml` | Render static-site blueprint with SPA rewrite |

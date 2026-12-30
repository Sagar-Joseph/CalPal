# CalPal — nutrition tracking

A mobile-friendly calorie and protein tracker built as a BCA portfolio project. CalPal demonstrates a typed Angular application, reactive forms, routing, validation, and an optional Firebase-backed data layer.

## Personal tracker and portfolio demo

[Open the public sample demo](https://sagar-joseph.github.io/CalPal/) (no personal records or cloud account).

**Personal mode (localhost):** use a nickname, enter your profile and optional calorie target, add and edit meals for today or past days, view seven-day summaries and history, and export/import JSON backups. Data is stored in browser local storage and stays through reloads and normal browser restarts. You can delete all personal data only after confirming. No password or cloud connection is required.

**Demo mode (including public GitHub Pages):** explore the same tracking interface using sample data and no account. Sample entries reset when the demo exits or reloads. Personal mode is deliberately limited to loopback origins because public project pages may share a browser storage origin with other projects.

Local data is not separately encrypted, does not sync across devices, and can be read by people or apps with access to the same browser profile. Use a trusted personal device and retain backups privately. Clearing browser site data can delete your history.

## Run locally

Requires Node.js 24 and npm.

```sh
npm ci
npm test
npm start
```

Open the local URL printed by Angular, then choose **Open personal tracker**. Production build:

```sh
npm run build
```

The production output is in `dist/calories-tracker`. For daily personal use, serve the built files at the same dedicated loopback URL every time:

```sh
python -m http.server 8767 --bind 127.0.0.1 --directory dist/calories-tracker
```

Open http://127.0.0.1:8767/. The history belongs to this browser's exact origin (including port). Do not expose this development server on a network. Hash routing makes the separate sample demo suitable for static hosting.

## CalPal v3 screenshots

Captured from the current v3 build. All names, dates and meal entries shown are fictional sample/test data, not personal nutrition records.

**Desktop dashboard**

![CalPal v3 desktop dashboard showing dated meals, calorie progress and protein tracking](docs/v3-dashboard.png)

**Seven-day summary**

![CalPal v3 weekly summary, with logged-day averages and historical intake bars](docs/v3-weekly.png)

**Mobile layout**

<img src="docs/v3-mobile.png" alt="CalPal v3 mobile dashboard" width="390">

**Local personal mode: backup, restore and delete**

![CalPal v3 personal data controls](docs/v3-privacy.png)

<details>
<summary>Public sample demo welcome screen</summary>

![CalPal v3 public demo welcome screen](docs/v3-welcome.png)

</details>

## Design and security

- A cloud account uses Firebase Authentication only. The old reversible Base64 password store and fake local authentication are removed.
- Guest and personal modes do not require or store a password; no silent fallback of cloud operations into local storage.
- If configured, the Firestore service uses Firebase's modular SDK. Owner-only rules and its required compound index are included for deployment.
- Cloud errors are reported instead of pretending a failed save or delete succeeded.
- New validations cover meal names, numeric inputs and adult profile values.
- The calorie estimate uses both Mifflin–St Jeor coefficients ([original research](https://pubmed.ncbi.nlm.nih.gov/2305711/)) and activity estimates. An optional user-specified target is separate from the estimate; the app does not automatically prescribe a diet.

## Optional cloud setup (not required for the demo)

1. Create a separate Firebase project for development; enable email/password authentication and Firestore.
2. Test the included rules using Firebase Emulator Suite against two dummy accounts; verify neither can read or change the other's data. Review indexes and permissions before any production use.
3. Configure the new project's Web SDK properties in `src/app/firebase-config.ts` (browser config only, never service-account secrets). The default is null, with no configured online backend.
4. Deploy the reviewed rules and indexes to the **explicitly selected development project** before connecting the cloud app. Configure secure hosting and authentication domains.
5. Build and verify cloud login, logout, profile and meal operations with dummy data.

The example Firebase configuration and automatic deploy scripts were removed to prevent accidental deployment to an existing project. No live database or account has been modified.

## Testing and limitations

`npm test` verifies nutrition calculation, input validation, and totals. To run the browser smoke test, install a test Chromium with `npx playwright install chromium`, build, then run `npm run test:browser`. It verifies demo isolation, personal storage persistence, meal edits and past-date logging, seven-day summaries, backup/export, deletion confirmation, import/restore, mobile width and absence of external requests. The production dependency audit reports no known vulnerabilities at the time of this revision; this is not a security certification. The application is an educational prototype, not a medical device. Maintenance energy is an estimate, not a personal prescription, and the two formula coefficients do not cover every clinical circumstance. The demo is intentionally transient. Local personal mode is single-browser and not a multi-user encrypted health-data service. Backups contain private data in plain JSON. A day with no meals is excluded from the weekly average; partial logs are not complete nutrition measurements. Cloud login and security rules must be tested against an isolated emulator or development Firebase project before collecting real user data. Existing cloud profiles without the new equation coefficient need to be reviewed. If you used the old local login, change any reused passwords and remove the old browser site data manually.

## Future roadmap (planned, not implemented)

- **Photo-to-meal recognition:** use the camera or upload a food photo; identify likely foods and estimate portions and calories, protein, carbohydrates and fat.
- **Reviewed one-tap logging:** display estimated macros and confidence, let the user correct food, portion and units, then save the meal only after their confirmation. A photo alone cannot reliably determine exact quantities, ingredients or nutritional values.
- **Secure cross-device sync:** optional real accounts, user-owned database records, access rules tested with separate test users, encrypted transport, offline-to-online synchronization and conflict resolution. Keep local-only mode available.
- **Privacy controls:** ask for camera/photo access only when needed, explain any processing service before sending photos, minimize retention, and provide an export/delete path. Do not store real food photos or health records in the public demo.

These are development goals, not features claimed by the current release.

## Project structure

- `src/app/nutrition.ts`: validated calculations and totals.
- `src/app/personal-store.ts`: versioned local data, backups, date validation and weekly summary.
- `src/app/services/auth.service.ts`: demo state or actual Firebase sign-in.
- `src/app/firestore.service.ts`: separate in-memory demo and cloud repositories.
- `src/app/components/`: login, profile and tracker screens.
- `firestore.rules`, `firestore.indexes.json`: server-side access policy and index.

Original project by Sagar Joseph. Security and code improvements were made with AI assistance.

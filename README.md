# TGC Connect – Tongi Govt College

Single-file site (`index.html`) + `firestore.rules`. No npm, no build. Works on the free Spark plan.

## 1. Firebase setup (project `tgcollege-a2e93`)
1. **Authentication** > Sign-in method > enable **Google**.
2. **Authentication** > Settings > **Authorized domains** > add `YOURNAME.github.io` (and any custom domain). `localhost` is there by default.
3. **Firestore Database** > Create database (production mode, any region).
4. **Firestore** > Rules tab > paste the contents of `firestore.rules` > **Publish**.
   (CLI alternative: `firebase deploy --only firestore:rules`)
5. Do **not** enable Storage. Uploads show as "temporarily unavailable" (`UPLOADS_ENABLED=false` in index.html).

## 2. Make yourself admin
Sign in once, then copy your UID from Authentication > Users. In Firestore create collection `admins`, document ID = your UID, with any field (e.g. `role: "admin"`).

## 3. Welcome popup / Follow Admin link
In Firestore create `settings/site` with fields:
`adminName`, `adminUsername`, `adminBio`, `adminPhoto` (image https URL), `adminLink` (https profile URL), `popupEnabled` (boolean).
The Follow button only appears when `adminLink` is a valid https link. Skip always works; popup shows once per browser session.

## 4. Deploy on GitHub Pages
Create a repo, upload `index.html` and `firestore.rules`, then Settings > Pages > Deploy from branch `main` / root. Open `https://YOURNAME.github.io/REPO/`.

## 5. Test Google login
Open the site > Continue with Google > create profile > post > reload (session persists) > sign in with a second Google account and check Friends/Follow.

## 6. HopWeb notes
Google blocks sign-in inside embedded WebViews on some devices (`disallowed_useragent`). The app uses redirect sign-in in WebViews. If login is blocked, open the GitHub Pages link in Chrome, or use a HopWeb build that supports Chrome Custom Tabs. Enable JavaScript and DOM storage in the WebView.

## Working now
Google login/logout, profile create/edit, one profile per UID, account deletion, real-time feed (post/edit/delete/like), people directory with search and follow/unfollow, welcome popup, banned/suspended gate, rules.

## Not yet built
Comments/replies, chat, notifications, gallery, college portal, admin dashboard UI, uploads (needs Storage). Admin edits are done in the Firebase console until the dashboard is built.

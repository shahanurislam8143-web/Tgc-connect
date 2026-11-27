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

## Working now (all on Firestore, free plan)
Google login, profiles (one per UID), feed with posts/edit/delete/like/comments/replies/share/copy link/report, Friends directory (name, batch, department filters, follow, message), profile pages with followers/following/posts, Messenger (1-to-1, real-time, unread counts, delete own message), notifications (follow, like, comment, reply, message) with badge and mark-as-read, College Portal (notices with detail page, pinned/important, class routine with department/batch filters, exam routine, teachers, events, holidays), gallery page with category filters, Admin Panel, welcome popup, menu/navigation.

## Admin
Create `admins/<your UID>` in the console (step 2). Admins then see **Admin Panel** in the menu: stats, reports, ban/suspend/unban/delete-profile, popup and site settings (admin name, username, bio, photo link, Follow link, popup on/off, show every visit, announcement banner). Official content (notices, routines, teachers, events, holidays) is added/edited/deleted by admins directly on each page with the + Add / Edit / Delete buttons. Photos and attachments are **https links** until Storage is enabled.
Re-publish `firestore.rules` after updating.

## Still needs configuration / not available
- Photo/video/profile-cover uploads and gallery uploads: need Firebase Storage (upload button explains this; nothing crashes).
- Typing indicator, online status/last seen, block users, image messages: not built yet.
- Deleting a profile in Admin Panel removes the Firestore profile only; remove the Google account in Authentication > Users if needed.

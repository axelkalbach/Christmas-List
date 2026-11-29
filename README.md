# 🎄 Kalbach Wish List

A private wish list for Mark, Calla, Axel and Jade.

- Everyone can see everyone's wish list and edit their own.
- On someone else's list you can mark items as **"I'll get this"** or **"Already bought it"**, add a price and a note, and add **gift ideas that aren't on their list**. That way nobody buys the same thing twice.
- **You never see what anyone is getting you.** The database itself refuses to send it to you (see `firestore.rules`), so it can't be found by poking around in the browser either.
- The **My shopping** tab lists everything you've claimed, what's still left to buy and a running total.
- Each person signs in by picking their name and typing their own password.

It's a static site on GitHub Pages, backed by a free Firebase project. There's no build step.

## One-time setup (about 15 minutes)

### 1. Create the Firebase project
1. Go to <https://console.firebase.google.com> → **Create a project** (name it something like `kalbach-wishlist`). You can turn Google Analytics off.
2. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save.** Leave "Email link" off.
3. **Build → Firestore Database → Create database.** Pick a location near you (e.g. `nam5`) and choose **production mode**.
4. In Firestore, open the **Rules** tab. Replace everything with the contents of [`firestore.rules`](firestore.rules) and click **Publish**.
5. Click the ⚙️ **Project settings** → **Your apps** → the **`</>`** (Web) icon. Register an app (no hosting needed). Copy the `firebaseConfig` values into [`firebase-config.js`](firebase-config.js) and commit.
6. **Authentication → Settings → Authorized domains → Add domain:** `axelkalbach.github.io`

### 2. Turn on GitHub Pages
Repo **Settings → Pages → Build and deployment → Deploy from a branch**. Pick `main` and `/ (root)`.
The site will be at **https://axelkalbach.github.io/Christmas-List/**.

### 3. Everyone sets a password
Send the link to the family. Each person taps their name → **"First time here? Set your password"**.
Everyone's items from the 2026 Google Doc are filled in automatically the first time anyone signs in.

### 4. Lock it down (important)
Once all four of you have set a password, go to **Authentication → Settings → User actions** and **uncheck "Enable create (sign-up)"**.
After that, nobody else can claim a name, even if they find the link.

## Forgot a password?
There's no email reset, because the accounts don't use real email addresses. Instead:
Firebase console → **Authentication → Users**. Delete that person's row (e.g. `jade@kalbach.example.com`).
Turn sign-up back on for a minute and have them use "First time here?" again.
Their list and everyone's claims are kept.

Signed-in users can change their own password from the header.

## Files
| File | What it is |
|---|---|
| `index.html`, `style.css`, `app.js` | The site |
| `family.js` | The four names, plus the starting wish lists |
| `firebase-config.js` | Your Firebase project's web config (not secret) |
| `firestore.rules` | Security rules. **This is what keeps gifts secret.** |

## Next year
Delete the old data in the Firestore console (the `items` and `claims` collections) and everyone adds new items on the site. Accounts and passwords carry over.

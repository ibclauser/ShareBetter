# ShareBetter on iPhone

This is the iPhone app. It signs in with the same email and password as the website, shows what your spouse sent and what you saved for yourself, and — the reason it exists — appears in the iOS share menu.

From Instagram, Facebook, Safari, YouTube, or any other app, tap Share, tap ShareBetter, pick a category and a priority, add a note if you want, and send it to your spouse or save it for yourself. You stay in the app you were in.

The website is unchanged. It still signs in with the `sb_session` cookie. The phone app asks for a session token and keeps it in an App Group, which is a private box shared by the app and the share sheet. Other apps cannot read it.

## Why the build happens on Expo

Dan does not have a Mac, and Apple's approval is still pending, so there is no Team ID or signing certificate yet. The app is an [Expo](https://expo.dev) project. Expo's cloud service, EAS, has the Macs. A GitHub Action sends the project there, EAS signs it, and EAS uploads it to TestFlight.

That is a better fit than renting a Mac from GitHub for every build. Signing certificates are awkward on a brand-new Mac each time, and those minutes cost extra on a private repository. Expo keeps the certificate after the first build. The free Expo plan includes 15 iOS builds a month, which is enough for TestFlight. The queue on the free plan can be slow.

The share sheet itself is a small Swift screen, not a website inside the sheet. A website cannot appear in the iOS share menu, and a heavy page inside the sheet is unreliable. The rest of the app is the Expo screen that talks to the same server as the website.

## The one line that waits for Apple

Open `mobile/branding.json`.

| Field | What to put |
| --- | --- |
| `appleTeamId` | Your 10-character Team ID. Leave it empty until Apple approves the developer account. |
| `name` | The name on the home screen. `ShareBetter` unless the App Store says that name is taken. |
| `bundleIdentifier` | Leave `app.sharebetter.ios` unless you have a reason to change it. |
| `appleTeamType` | Leave `INDIVIDUAL`. You enrolled as an individual. |
| `apiBase` | Leave `https://sharebetter.vercel.app`. |

After you change `appleTeamId`, commit that file. The GitHub Action rebuilds the iOS config from it. You do not edit Xcode, and you do not need a Mac.

## After Apple approves the developer account

Do these in order. You can do all of them from a phone browser.

### 1. Copy your Team ID

1. Open [developer.apple.com/account](https://developer.apple.com/account) and sign in with the Apple ID you used to enroll.
2. Open **Membership details**.
3. Copy **Team ID**. It is 10 letters and numbers.

### 2. Paste it into the project

1. On GitHub, open `mobile/branding.json` on the branch you want to ship (this pull request, until it is merged).
2. Replace the empty `appleTeamId` with that Team ID. Keep the quotes.
3. Commit the change. Use GitHub's edit button. No computer required.

If the membership page says **Organization** instead of **Individual**, also change `appleTeamType` to `COMPANY_OR_ORGANIZATION`.

### 3. Create a free Expo account

1. Go to [expo.dev/signup](https://expo.dev/signup) and create an account.
2. The username in the site address (`expo.dev/accounts/THIS-NAME`) is your Expo username.
3. Open **Account settings → Access tokens → Create**. Name it `github`. Copy the token. You only see it once.

### 4. Create an App Store Connect API key

This key lets GitHub sign the app and upload it. It is not your Apple ID password.

1. Open [App Store Connect](https://appstoreconnect.apple.com) → **Users and Access** → **Integrations** → **App Store Connect API**.
2. Choose **Team Keys**. Do not choose Individual Keys. An individual key can upload an app but cannot create the signing certificate, and the build would stop.
3. Click **Generate API Key**. Name it `ShareBetter GitHub`. Access: **Admin**.
4. Download the `.p8` file. Apple lets you download it once. Keep a copy somewhere safe, such as a note you can find later.
5. On that same page, copy the **Key ID** (10 characters) and the **Issuer ID** (the long one at the top of the page).

### 5. Add five secrets on GitHub

Open the ShareBetter repository → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Add these. The names have to match exactly.

| Secret name | What to paste |
| --- | --- |
| `EXPO_TOKEN` | The Expo access token from step 3. |
| `EXPO_ACCOUNT` | Your Expo username, not the email. |
| `ASC_KEY_P8` | The whole `.p8` file, including the `BEGIN PRIVATE KEY` and `END PRIVATE KEY` lines. |
| `EXPO_ASC_KEY_ID` | The Key ID. |
| `EXPO_ASC_ISSUER_ID` | The Issuer ID. |

Nothing else gets a secret. The Team ID lives in `branding.json`, because it is not a password.

### 6. Run the build

1. Open the repository → **Actions** → **iOS TestFlight**.
2. Click **Run workflow**. Leave **Upload the latest finished build** unchecked.
3. Wait. On the free Expo plan the line can be long, then the build itself usually takes about 15 to 25 minutes. The job is allowed to run for 4 hours.

The job registers the bundle IDs `app.sharebetter.ios` and `app.sharebetter.ios.share` with Apple, builds the app, and uploads it to TestFlight.

### 7. Create the app record, if the job asks you to

Apple does not let a key create the app record. A person has to click it once. The bundle ID has to exist first, which is why this comes after the job has started. You can do it while the build is still running.

1. Open [App Store Connect → Apps](https://appstoreconnect.apple.com/apps).
2. Click **+**, then **New App**.
3. Platforms: **iOS**. Name: **ShareBetter**. Primary language: **English (U.S.)**.
4. Bundle ID: **app.sharebetter.ios**. It shows up in the list after step 6 has registered it. If it is missing, wait a minute and refresh.
5. SKU: `sharebetter-ios`. User Access: **Full Access**. Click **Create**.

If the name ShareBetter is already taken on the App Store, change `name` in `branding.json`, commit, and run the workflow again.

If you created the app before the upload step, the first run finishes by itself. If the job stops and says the app record is missing, run the workflow again and **check** "Upload the latest finished build, without building again." That uploads the build you already paid for. It does not start a second build.

### 8. Install it on the iPhone

1. Install Apple's **TestFlight** app from the App Store.
2. In App Store Connect, open the ShareBetter app → **TestFlight**. After Apple finishes processing (often 10–30 minutes), the build appears.
3. Install it from TestFlight. You are the account holder, so you do not wait for a review.
4. Open ShareBetter and sign in with the same email and password as the website.
5. Open Safari, share any page, and choose **ShareBetter**. Pick a category, a priority, and send.

The first time iOS shows the share row, ShareBetter may be under **More**. Tap that, then tap Edit, and add ShareBetter to the favorites if you want it on the first row.

Sending to your spouse requires the two of you to be paired. The app has the same invite code as the website. Until you are paired, the sheet saves the link for you.

### 9. Add Melody

This path skips Apple's beta review.

1. App Store Connect → **Users and Access** → **+**.
2. Invite the email on her Apple ID. Role: **Marketing** is enough.
3. She accepts the email.
4. Open the app → **TestFlight** → **Internal Testing** → the internal group → add her.
5. She installs **TestFlight**, accepts the invite, and installs ShareBetter.

### 10. Add a few other couples

Internal testing is only for people you add under Users and Access. For everyone else, use an external group.

1. **TestFlight** → **External Testing** → **+** to create a group. Name it `Beta couples`.
2. Add testers by the email on their Apple ID.
3. The first external build needs a short beta review. Apple asks what to test, a contact email, and a sign-in. Write: "Sign in, then share a link from Safari." Create a normal ShareBetter account and give Apple that email and password.
4. App Privacy has to be filled in once: **App Privacy** on the app page. ShareBetter stores the account email and the links and notes people send. It does not track anyone, and it does not sell data.
5. Submit the group. Later builds can go to the same group without another review if automatic distribution is on for that group.

## If the job fails

| What the log says | What to do |
| --- | --- |
| `appleTeamId` is empty | Do step 2, then run the workflow again. |
| A secret is missing | Do step 5. The log names the secret. It does not print the secret. |
| The key was refused, or it mentions an individual key | The key has to be a **Team** key with **Admin** access. Make a new one in step 4. |
| Team type is wrong | You enrolled as a company. Set `appleTeamType` to `COMPANY_OR_ORGANIZATION`. |
| No builds left this month | The free Expo plan allows 15 iOS builds a month. It resets on the 1st. Uploading an existing build does not use one. A paid Expo plan starts at $19 a month if you need more. |
| The build timed out in the queue | Run the workflow again. The free queue is slow at busy times. |

## What is in this folder

| Path | What it is |
| --- | --- |
| `app/` | The iPhone screens: sign in, the two lists, and sending a pasted link. |
| `targets/share/` | The share sheet. Swift, so it stays small and opens quickly. |
| `branding.json` | Name, bundle ID, and Team ID. |
| `eas.json` | Tells Expo to build an App Store / TestFlight binary. |
| `scripts/` | Registers the bundle IDs with Apple and checks the token format. No Apple password is stored here. |

GitHub runs `.github/workflows/ios-testflight.yml`. A pull request only typechecks. The TestFlight build starts when you click **Run workflow**, and only after the secrets exist.

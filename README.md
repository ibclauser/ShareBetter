# ShareBetter

**share it like you love them**

A private queue for the links spouses send each other, sorted by category and priority. Read [`PRODUCT.md`](./PRODUCT.md) for the product source of truth. The name is always **ShareBetter** (one word).

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3456](http://localhost:3456).

In development the app signs you in as **Melody**, paired with **Dan**. Use the **Switch to Dan** control to see both sides. A real account is an email and a password. An email code is offered only when Resend is configured.

Outside development the Dan/Melody switcher stays hidden unless `SB_DEMO=1`.

## What V1 does

- Email and password sign-in (and an email code when Resend is configured)
- Spouse pairing with an invite code or link
- Send flow: when you are paired, it opens ready to send to your partner. Saving for yourself is a separate, obvious choice. Then category, priority, and send
- Receiver: senders list, each sender's app grid, four thumbnail rows, swipe-right category views
- Self-library, with press-and-hold details
- Web push when VAPID keys are set, and the curved-circle notice inside the app

## iPhone app

The native app, including the iOS share sheet, lives in [`mobile/`](./mobile/README.md). That is what puts ShareBetter in the share menu of Instagram, Safari, and the other apps. The shortcut below still works until that app is on your phone.

## iOS Shortcut

A website cannot appear in the iPhone Share menu. Add a Shortcut so Share still lands in ShareBetter:

1. Open **Shortcuts** and tap **+**. Name it **ShareBetter**.
2. Set it to receive **URLs** and **Safari web pages**, and turn on **Show in Share Sheet**.
3. Add **URL Encode** and pass the Shortcut Input.
4. Add **Open URL**. The URL is your site plus the encoded link:

```text
https://sharebetter.vercel.app/share?url=
```

followed by the encoded URL variable. Replace the host with the real Vercel domain.

5. Share a reel, pick ShareBetter, and the send flow opens with the link filled in.

Sign in once in Safari on that phone. The shortcut opens Safari, and an iPhone Home Screen app keeps a separate login, so sign in there too if you want notifications. iOS only delivers web push to a Home Screen app, on iOS 16.4 or later: Share → Add to Home Screen, open ShareBetter from the icon, then turn notifications on.

## Environment variables

Set these on Dan's Vercel project. The Neon integration creates `POSTGRES_URL` (pooled) and `POSTGRES_URL_NON_POOLING`. The app uses those when `DATABASE_URL` is absent. With either URL set, production uses Postgres and does not fall back to PGlite. Locally, leave them unset and the app uses PGlite in `.data/`.

| Variable | Required | What it does |
| --- | --- | --- |
| `DATABASE_URL` or `POSTGRES_URL` | Yes, for two phones | Pooled Postgres connection. `DATABASE_URL` wins when both are set. |
| `DATABASE_URL_UNPOOLED` or `POSTGRES_URL_NON_POOLING` | Recommended | Direct connection for migrations. If neither is set, migrations use the pooled URL. |
| `APP_URL` | Recommended in production | Public origin for magic links, such as `https://sharebetter.vercel.app`. |
| `EMAIL_PROVIDER` | No | Set to `resend` to offer email-code sign-in. Without it, people sign in with a password. |
| `RESEND_API_KEY` | When `EMAIL_PROVIDER=resend` | API key from [Resend](https://resend.com). |
| `EMAIL_FROM` | When using Resend | From address Resend will accept, such as `ShareBetter <you@yourdomain.com>`. |
| `SB_DEMO` | No | Set to `1` to show the Dan/Melody switcher in production. It is already on when `NODE_ENV` is not `production`. |
| `VAPID_PUBLIC_KEY` | For push | Web Push public key. |
| `VAPID_PRIVATE_KEY` | For push | Web Push private key. Keep this secret. |
| `VAPID_SUBJECT` | For push | A contact URL, usually `mailto:you@example.com`. |

Push is a no-op when the VAPID keys are missing. The in-app notice still shows the curved circles. Generate a key pair locally (do not commit it):

```bash
npx web-push generate-vapid-keys
```

## Stack

Next.js · TypeScript · Tailwind · Postgres (`DATABASE_URL`, PGlite locally)

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Dev server on port 3456 |
| `npm run build` | Production build, then migrate when a Postgres URL is set |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Checks the V1 migration on a fresh database and an upgrade from `now` |

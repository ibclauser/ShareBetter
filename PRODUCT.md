# ShareBetter — Product Source of Truth

> This file is the source of truth for ShareBetter. It captures the **December 3, 2026** design that Dan and Gary locked in. Always write the name as **ShareBetter** (one word).
>
> Where this document conflicts with the earlier Tuesday (December 1) Grok / Krell spec, the current app, or the live demo, **this document wins**. The existing repo should be reshaped to match this design, not started over.

## One-line pitch

ShareBetter helps spouses sort shared reels and posts by category and priority, so “you sent me 46 reels today, I’ve watched three” stops being how the day goes.

## Taglines

- Product / brand: **share it like you love them**
- Relationship framing explored in design: “I love you, but I also like you.”
- The personal library is as much **store better** as it is share better.

## Core principle

**The triage is the product, not the content.** The product has to create a habit inside the relationship, not just be nice to have.

## Primary user

Married couples (later close family and friends) who regularly share reels, posts, recipes, products, and ideas with each other.

---

## Send flow

ShareBetter is meant to appear in the iOS Share row. A web app cannot do that, so V1 uses a pasted link, `/share?url=…`, or an iOS Shortcut. A native iOS app comes later and is what will put ShareBetter in the real Share sheet.

The flow itself:

1. The sender picks a **contact**. Their own name is a valid target and means **save for me** (the self-library). After a contact is chosen, the other contacts disappear and that person stays at the top.
2. A **scrolling category list** fills the space between the contact at the top and a **New category** box fixed at the bottom. Categories are flat (one level). The sender picks a category (or creates one). The other categories disappear.
3. Four **right-aligned priority boxes** appear:
   - Red — **Please watch immediately**
   - Orange — **High**
   - Green — **Medium**
   - Blue — **Low**
4. The chosen box **moves left**. The other three vanish. A **Send Now** button appears so the sender can check the contact, category, and priority, then send.

---

## Push notification

Visual target (all four circles every time — it teaches the priority system with every notification):

- Left: the yellow ShareBetter logo with a bold red **SB**
- Copy: **“Dan just sent you a”**
- Then the **source app’s icon**, with **all four** priority circles on its right
- A white **“1”** sits in the chosen priority’s circle

### Circle placement

The circles **curve to hug** the icon’s right edge:

- Orange and green sit slightly left
- Red and blue sit farther left
- They are small enough that red sits barely over the icon’s top and blue sits barely under its bottom

Tapping the notification **opens that share right away**.

**Honest constraint:** a fully custom notification that draws the curving circles is easier in a native app than in a web / PWA notification. V1 should send web push where an iOS PWA allows it (the person has to add ShareBetter to the Home Screen; iOS only delivers web push to installed PWAs, starting with iOS 16.4). The rich curved-circle treatment is the target; if the OS notification cannot render it faithfully, show the rich treatment in-app and polish the system notification when the native app lands.

---

## Receiver

### Opening the app

Opening the app (when not coming from a notification) shows a **list of senders**. The person’s own name is in that list and opens the self-library.

### A sender’s app grid

Tapping a sender shows that sender’s icon above a **grid of every app they have shared from**. Each app icon has the four priority count circles hugging its right edge, same curve as the notification:

- A circle is **hidden when its count is zero**, but its **slot stays**, so the remaining numbers sit where they would if all four were visible.

### App view (four thumbnail rows)

Tapping an app opens that app’s shares in **four thumbnail rows**, top to bottom:

1. Watch Immediately
2. High
3. Medium
4. Low

- Newest is on the **left**. Swipe **left** to see older items.
- An **unwatched** thumbnail sits on its **priority color**. The color **clears once the item is watched**.
- A **tap** plays the share **full screen**.
- **Press-and-hold** enlarges the thumbnail and shows the **sent date and time**. Letting go leaves the item **unwatched**.

**Honest constraint:** some source apps (Facebook, Instagram, and others) limit or block in-app playback. When a share cannot play inside ShareBetter, open it in the most in-app way available and fall back to the source app. Do not mark it watched just because the player could not embed.

### Category view (from an app)

**Swipe right** on the app view for that app’s **category view**.

- Categories are ordered by **most unwatched**.
- The exception: any category with an **unwatched Watch Immediately** share always goes to the **top**.

### All-apps category view (from the app grid)

**Swipe right** on the sender’s **app-grid** screen (instead of picking an app) for an **all-apps category view**.

- Same ordering rule as the per-app category view (most unwatched, with any unwatched Watch Immediately category on top).
- Each thumbnail has a **small source-app badge** in its lower-right corner.

---

## Self-library

Tap **your own name** (from the senders list, or as the contact in the send flow) to see shares you saved for yourself, from all apps, sorted by category and priority. This is the personal library: one place to store what used to live separately in each app’s saves.

**Press-and-hold** a saved item to see:

- Who originally sent it, or **self** if you saved it yourself
- The date
- The category
- The priority

Letting go does not change watched state.

---

## Brand / visual targets

### Logo

- Perfect yellow circle, **no black border**, on white
- Bold red geometric **S** (left) and **B** (right)
- Letter stroke, spacing between the letters, and ring thickness are intentionally related (compass-and-ruler construction)
- The inner circle sets the outer boundaries for the S and the B
- A dot in the exact center of the circle would sit exactly between the two letters, in the middle of the cross line of the S and the B

Existing mockup: `docs/mockups/logo-yellow-sb.jpg`

### Priority colors and labels

| Priority | Color | Send-flow label | Row label |
|----------|--------|-----------------|-----------|
| Immediate | Red | Please watch immediately | Watch Immediately |
| High | Orange | High | High |
| Medium | Green | Medium | Medium |
| Low | Blue | Low | Low |

Do not use the older wording **“Please watch now.”**

### Existing mockups

The Tuesday mockups in `docs/mockups/` are useful references for the logo, the notification copy, and the priority colors. They do **not** override this document. In particular, the current home-screen mockup still shows the older app-grid-first, three-tab layout, and circle placement in those images may not yet match the hugging curve described above.

---

## Phases

### V1 — first version Dan and Melody can use on two phones

Build the basic version first. Speed is not the risk; putting everything in at once and then not knowing which piece broke is.

- **Real login** with phone or email
- **Spouse pairing / invite**, so two real accounts can connect (the seeded Dan ↔ Melody demo switcher can stay for development)
- The **send flow** above, entered by pasting a link, opening `/share?url=…`, or an **iOS Shortcut** (a web app cannot appear in the iOS Share menu)
- The **receiving screens** above: senders list, per-sender app grid with count circles, four thumbnail rows, swipe-right category view, swipe-right all-apps category view, tap to play, press-and-hold for date and time. Categories are flat (one level).
- The **self-library** (tap your own name), including press-and-hold details
- A **persistent Postgres** database, with `DATABASE_URL` set on **Dan’s own Vercel account**, so two phones share one database that does not reset on cold start
- **Web push** where an iOS PWA allows it, with tapping the notification opening that share

### V2 — right after V1, once the couple has used the basics

These are small additions on screens that already work. Keep them specified now so they are not lost, but do not block V1 on them.

- **Private reaction emojis** — 😂 ❤️ 😮 🙌 — sent **only to the sender**, never to the public post
- **Watch-confirmation notices** to the sender, in the form **“Melody watched the Facebook reel you sent”**

### Later

- **SMS fallback** for a recipient who does not have the app: a text that looks like the notification, with a **See it now** link to a short page that explains the priority and category (Twilio)
- Sharing **calendar items and emails** (a doctor’s appointment, a note from an old friend)
- **Sender-controlled nudges**, such as “We should grab a burger again soon, when works for you?” or a reminder that you’ve sent a friend many things this month but haven’t seen each other since March
- **Growth loop** to non-users: if a friend texts a reel and you save it to ShareBetter, they get a note that you saved it, plus a link to learn about the app
- A **native iOS app**, so ShareBetter can appear in the real Share sheet and the push notification can match the curved-circle design faithfully
- **Pricing**, around **$5 / month** (about $4.99 a month or $40–50 a year was also discussed; free for the first person and paid for the household was floated). Win by habit, not by a patent. There are over sixty million married couples in the U.S. alone.
- A new umbrella **word for “reel”** that covers anything you share. Candidates floated: bit, pass, note, drop, send. **None has been chosen.**
- **Subcategories** (e.g. Homeschooling > Math, Homesteading > Pigs > Shelters). V1 uses flat categories to keep sending fast; users can name categories specifically like 'Homeschool – Math' until then.

---

## Technical constraints (honest)

- A **web app cannot appear in the iPhone Share menu.** V1 must use a pasted link, `/share?url=…`, or an iOS Shortcut. Only a native app gets the real Share sheet.
- **iOS web push** only works after ShareBetter is added to the Home Screen, on iOS 16.4 or later. The system notification cannot be counted on to render the custom curved-circle artwork.
- The current live demo at [https://sharebetter.vercel.app](https://sharebetter.vercel.app) is this repo, but it was deployed **without** `DATABASE_URL`, so it uses ephemeral PGlite under `/tmp` and **reseeds on cold start**. Two phones cannot reliably share it until a real Postgres `DATABASE_URL` is set on Dan’s Vercel project.
- The Tuesday-night app is a working demo of the **older** spec: app-grid home with By App / By Category / By Priority tabs, “Please watch now,” a straight column of circles, a “Save it for me” mode, and no real login, pairing, or push. **Reshape those screens and APIs. Do not start a new repo.**
- The implemented stack is **Next.js, TypeScript, Tailwind, and Postgres** (`DATABASE_URL` / PGlite locally). PRODUCT.md once mentioned Supabase; the repo does not use it. Keep the existing stack unless there is a strong reason to change it.
- In-app full-screen playback will not be possible for every source app. Degrade gracefully, as noted in the app view.

---

## Data model notes

The existing schema is a solid base and should be extended, not replaced:

- **profiles** — id, email (and later phone), display_name, avatar_url, created_at
- **pairs** — user1_id, user2_id (one-to-one for V1; add an invite / accept path on top)
- **categories** — pair_id, name, created_by, position, created_at
- **shared_items** — pair_id, sender_id, recipient_id, url, title, source_app, category_id, priority, status, mode, created_at, completed_at

Suggested priority values going forward: `immediate | high | medium | low` (today’s database uses `now` for the top priority; migrate the label and, if it is clean, the enum).

Likely additions:

- V1: thumbnails, invite codes, auth identities (phone or email), an original-sender field on items saved to the self-library, push subscription records
- V2: private reactions, watch-confirmation delivery

---

## Strategy notes

- Execution and habit matter more than a patent for this idea.
- Private reactions and watch confirmations are the memorable loop that a public like on the original post cannot replace. They belong in V2, immediately after the basics work.
- Setting up a spouse has to be dead simple, or couples will not make it a habit.

---

## Current build status (December 4, 2026)

A real Next.js app already lives in this repo and builds cleanly. Cursor wrote it on Tuesday night, December 1, against the older spec. A demo is live at [https://sharebetter.vercel.app](https://sharebetter.vercel.app), but it is not yet a two-phone app (ephemeral database, no real login).

The next build step is to update the product against this document: persistent Postgres on Dan’s Vercel account, real login and pairing, then reshape the send and receive screens to the December 3 design. V2 (reactions and watch confirmations) follows once Dan and Melody have used that V1 for a few days.

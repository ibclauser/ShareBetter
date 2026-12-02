# ShareBetter — Product Source of Truth

> Read this file first. It captures the locked decisions from the Dan ↔ Krell (Grok) design conversation (Nov 29–Dec 2, 2026).  
> Share link: https://x.com/i/grok/share/bGVnYWN5_a59a7604-c7a9-4edd-9087-ec21209f49d6

## One-line description

A **private, triaged sharing queue** for spouses/close people — plus a personal **SaveBetter** mode — so shared links land as a clean, actionable queue instead of a flooded inbox.

## Taglines

- Product / brand: **share it like you love them**
- Relationship framing explored in design: “I love you, but I also like you.”

## Core principle

**The triage is the product, not the content.**

## Primary user

Married couples (later close family/friends) who regularly share reels, links, recipes, products, and ideas with each other.

## MVP goal

Two people on two phones can:

1. Create accounts and connect as a private pair
2. Share any link through a fast triage flow (contact → category → priority → send)
3. See a clean personal queue with three swipeable views
4. Open the item and mark it done

---

## Sender flow (locked)

1. User is viewing content → taps native **Share**
2. Share sheet appears; ShareBetter is selected
3. **Contacts screen** appears
   - Top row: **Save it for me** (personal SaveBetter queue — same category/priority steps, no recipient)
   - Then contacts (e.g. spouse). Selecting a contact focuses that person
4. **Category chips** (scrollable): Funny, Homeschooling, Recipes, Pigs, Chickens, **+ Add Category**
5. **Priority chips** (color-coded):
   - Blue = Low
   - Green = Medium
   - Orange = High
   - Red = Please watch now
6. Confirmation: recipient avatar + category + priority + **Send**
7. Item appears in recipient’s queue (or personal queue if SaveBetter)

---

## Receiver home (locked)

SB logo upper-left. Three **swipeable** views:

1. **By App** (default) — icon grid of source apps that have shared items (Facebook, Instagram, YouTube, X, Pinterest, …)
2. **By Category** — categories listed; unwatched on top
3. **By Priority** — sorted red → orange → green → blue

### Priority circles on app icons

- Four fixed vertical slots hugging the **right** edge of the source app icon:
  - Top: Red (Please watch now)
  - Orange (High)
  - Green (Medium)
  - Blue (Low)
- **Only occupied slots show**
- Number inside a circle = count at that priority
- Circles stay in fixed positions even when some priorities are empty

Mockup target: `docs/mockups/home-by-app.jpg`

---

## Push notification (locked visual target)

- Left: ShareBetter icon (yellow circle, red geometric **S/B**)
- Copy: **“Dan just sent you”**
- Source app icon with priority circles hugging its right edge
- White **“1”** (or count) in the chosen priority circle

Mockup target: `docs/mockups/push-notification.jpg`

**Tech note:** Rich custom notification chrome is easier native than pure PWA. MVP can ship a simpler push (“Dan sent you something — High”) and show the rich treatment in-app; polish the OS notification when going more native.

---

## No-app fallback + growth

### Recipient without ShareBetter

1. Detect recipient has no app
2. Send **SMS** that mirrors the push content
3. Include **See it now** → simple web view of the item
4. Short animated explanation of priority/category

### Viral / curiosity loop

When someone **without** the app texts you something and you save/share it into ShareBetter:

- They get a lightweight notice: “Dan saved the Instagram reel you sent to ShareBetter” + link
- Landing page leads with that specific benefit, then invites them in

---

## Dual mode: ShareBetter + SaveBetter

Same underlying structure (categories, priorities, three views):

| Mode | Entry | Destination |
|------|--------|-------------|
| ShareBetter | Contact in share sheet | Recipient’s queue |
| SaveBetter | **Save it for me** at top of contacts | Personal inbox (one place instead of each app’s Saves) |

---

## Relationship features (revisit after MVP)

- **Watch confirmation** — quiet notice to sender when recipient opens the item
- **Private emoji reactions** — under the item inside ShareBetter only (😂 ❤️ 😮 🙌); never posts publicly on the source app
- **Soft calendar nudges** — share calendar-ish intent without a hard invite (“we should grab a burger soon… when’s good?”)

Need a generic word for “reel” that covers all shareable items (links, products, recipes, calendar prompts, etc.).

---

## Brand / visual targets

### Logo

- Perfect yellow circle, **no black border**, on white
- Bold red geometric **S** (left) and **B** (right)
- Letter stroke / spacing / ring thickness intentionally related (compass-and-ruler construction)

Mockup target: `docs/mockups/logo-yellow-sb.jpg`

### Priority colors

| Priority | Color |
|----------|--------|
| Please watch now | Red |
| High | Orange |
| Medium | Green |
| Low | Blue |

---

## Data model (Supabase / Postgres draft)

**users** — id, email, display_name, avatar_url, created_at  

**pairs** — id, user1_id, user2_id, created_at *(one-to-one for MVP)*  

**categories** — id, pair_id, name, created_by, position, created_at  

**shared_items** — id, pair_id, sender_id, url, title?, source_app?, category_id, priority (`low|medium|high|now`), status (`pending|done`), created_at, completed_at  

Personal SaveBetter items can use a null recipient / self-pair pattern (decide in implementation).

---

## Technical direction

| Layer | Choice |
|-------|--------|
| Frontend | Next.js (App Router) + TypeScript + Tailwind |
| Backend | Cursor Postgres (`migrations/` + `DATABASE_URL` on publish; PGlite locally) |
| Auth | Cursor app identity for private/team publish; local demo personas (Dan/Melody) |
| Delivery | Web app first (installable later); native later if rich push/share-sheet depth requires it |

---

## Strategy notes (from design chat)

- Execution and habit > patents for this idea
- Product must create a **habit inside the relationship**, not just be “nice to have”
- Private reactions/watch receipts are the memorable loop that generic public likes cannot replace

---

## Build status vs this document

**In-app MVP implemented:** share triage flow, By App / Category / Priority home, item detail + mark done, SaveBetter mode, `/see/[id]` fallback page, demo Dan↔Melody pair.

**Still later:** real OS push notifications, SMS delivery, Web Share Target / share-sheet install, watch receipts, private reactions, soft calendar nudges.

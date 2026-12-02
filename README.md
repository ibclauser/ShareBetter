# ShareBetter

**share it like you love them**

A private, triaged sharing queue for spouses/close people — plus **SaveBetter** for personal saves. Read [`PRODUCT.md`](./PRODUCT.md) for the full product source of truth.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3456](http://localhost:3456).

Locally the app seeds a **Dan ↔ Melody** demo pair. Use **Switch to Dan/Melody** in the header to exercise both sides of the queue.

## What’s in the MVP

- Share flow: link → Save for me / contact → category → priority → send
- Receiver home: By App (priority circles), By Category, By Priority
- Item detail + mark watched
- SaveBetter personal inbox (`/?mode=save`)
- SMS-style web fallback page at `/see/[id]`
- Demo persona switcher for local pair testing

## Stack

Next.js · TypeScript · Tailwind · Cursor Postgres (`migrations/` + PGlite locally)

## Scripts

| Command         | Description                          |
| --------------- | ------------------------------------ |
| `npm run dev`   | Dev server on port 3456              |
| `npm run build` | Production build + migrate if needed |
| `npm run start` | Serve production build               |
| `npm run lint`  | ESLint                               |

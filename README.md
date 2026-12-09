# กินไรดี? @ TDP (Kin Rai Dee at True Digital Park)

A prize wheel that picks where to eat at [True Digital Park](https://www.truedigitalpark.com/), Bangkok.

- 100 dining shops from the official True Digital Park shop directory (East and West buildings)
- Filter by craving (มื้อหลัก / Meal or ของหวาน & เครื่องดื่ม / Dessert & drinks), budget per person, cuisine and building, with live counts
- Budget tiers: ประหยัด / Budget (under 100฿), สบายกระเป๋า / Easy (100–200฿), กลาง ๆ / Mid (200–400฿), จัดเต็ม / Treat (400฿+)
- Prize-wheel sound: a flapper clack on every wedge, a whoosh that fades as the wheel slows, and a bell when it stops (mute button in the header)
- Result ticket with building, floor, budget and opening hours
- "Ate here already" takes a shop off the wheel; remembered in the browser
- Thai / English
- Split the bill (`/split`): people, dishes with quantity and their own discount, who ate each one (nobody ticked = shared by all), service charge 10% and VAT 7%, whole-bill discount in % or baht with per-dish opt-out. Money is exact to the satang: each share rounds up and the payer keeps the few-satang leftover, so the shares add up to the bill exactly. Type the paper receipt's total to check it (✓/✗).
- Send a link: friends open `/pay#<id>`, pick their name and get their own PromptPay QR (PromptPay mark in the centre), what they had, copy buttons and an "I've paid" button. The bill is stored in Supabase; edits save automatically and both sides update live (Supabase Realtime, about half a second), so paid ticks and new amounts show up without resending. No login: the payer keeps a private edit link (`/split#edit.<id>.<key>`, key stored only as a hash). If the database is unreachable, the link carries the whole bill instead (`/pay#z…`) and paid ticks stay on the payer's phone.
- Pay back by PromptPay: pick who paid the restaurant and enter their PromptPay number; everyone else gets a QR with their exact amount (scan in any Thai banking app), copy buttons, an optional bank-account fallback and a paid tick. Bill-splitting ideas adapted from [split-the-bill](https://github.com/krittintrs/split-the-bill); code written separately.

Budget tiers are estimates: the directory lists no prices.

## Run

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # wheel landing, bill-splitting maths, PromptPay payloads, share links
pnpm build
```

## Database

Supabase (Postgres + Realtime). Copy `.env.example` to `.env.local`, fill in the project URL, publishable key, secret key and the Session pooler connection string, then create the table once:

```bash
pnpm db:setup   # runs supabase/migrations/20261209000000_bills.sql (needs psql: brew install libpq)
```

Only the server touches the `bills` table, with the secret key: RLS is on with no policies, so the publishable key in the browser can read nothing. After every change the server sends a data-free `changed` ping on the bill's Realtime channel (`bill:<id>`); open pages then reload through the API. Pages also refresh every 30 s in case the live connection drops.

## Deploy to Vercel

Push this repo to GitHub, then import it at <https://vercel.com/new>. Vercel detects Next.js and pnpm. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` under Project → Settings → Environment Variables (the DB connection string isn't needed there). Or, with the Vercel CLI: `vercel --prod`.

## Updating the shop list

Shops live in `src/data/restaurants.ts`. The source is the directory's JSON API:
`https://www.truedigitalpark.com/api/shop/getShop?lang=en&category=1&keyword=&zone=0&floor=0&start=0&limit=500` (`lang=th` for Thai names).
Keep each shop's `id` equal to its directory id: saved "ate here already" lists key on it.

Inspired by [kin-rai-obk](https://github.com/ThanatWongsamut/kin-rai-obk) (One Bangkok); code written separately.

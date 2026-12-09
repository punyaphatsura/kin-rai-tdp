# กินไรดี? @ TDP (Kin Rai Dee at True Digital Park)

A prize wheel that picks where to eat at [True Digital Park](https://www.truedigitalpark.com/), Bangkok.

- 100 dining shops from the official True Digital Park shop directory (East and West buildings)
- Filter by craving (มื้อหลัก / Meal or ของหวาน & เครื่องดื่ม / Dessert & drinks), budget per person, cuisine and building, with live counts
- Budget tiers: ประหยัด / Budget (under 100฿), สบายกระเป๋า / Easy (100–200฿), กลาง ๆ / Mid (200–400฿), จัดเต็ม / Treat (400฿+)
- Prize-wheel sound: a flapper clack on every wedge, a whoosh that fades as the wheel slows, and a bell when it stops (mute button in the header)
- Result ticket with building, floor, budget and opening hours
- "Ate here already" takes a shop off the wheel; remembered in the browser
- Thai / English

Budget tiers are estimates: the directory lists no prices.

## Run

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # wheel landing maths
pnpm build
```

## Deploy to Vercel

Push this repo to GitHub, then import it at <https://vercel.com/new>. Vercel detects Next.js and pnpm and needs no settings. Or, with the Vercel CLI: `vercel --prod`.

## Updating the shop list

Shops live in `src/data/restaurants.ts`. The source is the directory's JSON API:
`https://www.truedigitalpark.com/api/shop/getShop?lang=en&category=1&keyword=&zone=0&floor=0&start=0&limit=500` (`lang=th` for Thai names).
Keep each shop's `id` equal to its directory id: saved "ate here already" lists key on it.

Inspired by [kin-rai-obk](https://github.com/ThanatWongsamut/kin-rai-obk) (One Bangkok); code written separately.

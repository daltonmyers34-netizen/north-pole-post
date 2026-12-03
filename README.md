# North Pole Quill

Write to Santa. Watch his quill write back.

Live at **https://northpolequill.com** (GitHub Pages custom domain; the old https://daltonmyers34-netizen.github.io/north-pole-post/ URL redirects there). (The repo keeps its original `north-pole-post` name, and internal `npp_` prefixes stay as they are.)

A child can type a letter, draw one, or photograph a paper letter. The reply is drawn stroke by stroke. Without an AI key the page still finishes, using a standby letter stored in the app.

```bash
node build.js          # writes dist/index.html, the guide pages, sitemap, and the icons
```

The build also writes three static pages that can be read without JavaScript: `dist/for-parents/index.html`, `dist/draw-or-photo-letter-to-santa/index.html`, and `dist/safe-ai-santa-letter/index.html`. They are linked from the home page and listed in `sitemap.xml`. `robots.txt` allows crawling.

Open `dist/index.html` in a browser. Screenshots from the headless flows live in `docs/`.

Asset paths are relative (`favicon.ico`, `favicon.svg`, `manifest.webmanifest`, `icon-48.png` and the other icons), so the same build works at a GitHub Pages project URL such as `https://<user>.github.io/north-pole-post/` and at the root of a custom domain.

## Frontend config

At the top of `src/js/00-util.js`:

```js
const SANTA_CONFIG = {
  SANTA_API_URL: 'https://vgvasceikrpoflzaxgny.supabase.co/functions/v1/santa',
  SANTA_ANON_KEY: '',
};
```

`SANTA_API_URL` is the `santa` edge function. `SANTA_ANON_KEY` is optional. Paste the project **publishable** key (or the legacy anon key) if the gateway asks for an `apikey` header. Never put the service role key or the Anthropic key in this file.

A legacy anon key is a JWT and is also sent as `Authorization: Bearer`. A publishable key (`sb_publishable_...`) is sent only as `apikey`.

## Deploy

The Supabase project is shared with another app. Every new database object is prefixed `npp_`. Do not change anything else.

### 1. Apply the migration

From this repo, with the Supabase CLI logged in and linked to project `vgvasceikrpoflzaxgny`:

```bash
supabase db push
```

Or paste the files in `supabase/migrations/` into the SQL editor and run them in order. They create `npp_rate_limits`, `npp_spend`, and the `npp_*` RPCs for rate limits, the Anthropic key, and the monthly spend cap. Those functions are executable only by `service_role`.

### 2. Store the Anthropic key in Vault

```sql
select vault.create_secret('<key>', 'npp_anthropic_api_key');
```

The edge function reads `ANTHROPIC_API_KEY` from its environment first. If that is empty, it calls `npp_get_anthropic_key()` with the auto-injected service role and caches the secret in memory for ten minutes. You can set the env var in the function's secrets instead of Vault; you do not need both.

### 3. Deploy the edge function with JWT verification off

`supabase/config.toml` sets `verify_jwt = false` for `functions.santa`. Deploy with:

```bash
supabase functions deploy santa --no-verify-jwt
```

Optional secrets:

| Name | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Used instead of Vault when set |
| `NPP_ALLOWED_ORIGINS` | Comma-separated extra origins, such as `https://northpole.example` |
| `NPP_GLOBAL_DAILY_CAP` | Site-wide model-call cap. Default `800` |
| `NPP_MONTHLY_CAP_USD` | Hard Anthropic spend cap per America/New_York calendar month, in dollars. Default `50`. Letters past the cap (with a $0.10 reserve) fall back to the standby letter |
| `NPP_IP_SALT` | Salt for the rate-limit hash. Set a private value before launch |

`https://*.github.io`, `https://northpolequill.com` and `https://www.northpolequill.com` are already allowed, plus localhost. Per network hash the caps are about 20 letters an hour and 50 a day, with separate room for the doodle and a P.P.S. A monthly Anthropic spend cap (default $50) sits on top of those limits. To see this month's spend in the SQL editor:

```sql
select month_key, total_usd, updated_at
from npp_spend
order by month_key desc;
```

Letter text is not written to the database or to function logs.

### 4. Enable GitHub Pages

The workflow `.github/workflows/pages.yml` runs `node build.js` and deploys `dist/` with `actions/deploy-pages` on every push to `main`.

In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**. The site is served at **https://northpolequill.com**; `https://daltonmyers34-netizen.github.io/north-pole-post/` redirects there.

`build.js` writes `<link rel="canonical">`, `og:url` and an absolute `og:image` for `https://northpolequill.com`. Set a repository variable `NPP_SITE_URL` (an origin with no trailing slash) to override it.

### Custom domain

`northpolequill.com` is registered at Porkbun and set as the Pages custom domain (`src/static/CNAME` is copied into `dist/`).

- DNS: four `A` records on the root (185.199.108.153, .109.153, .110.153, .111.153) and `www` as a `CNAME` to `daltonmyers34-netizen.github.io`. No Porkbun URL forward.
- HTTPS is enforced in Pages settings once GitHub issues the certificate.
- The `santa` edge function allows `https://northpolequill.com` and `https://www.northpolequill.com` in code. Extra origins go in `NPP_ALLOWED_ORIGINS`.
- Relative asset paths work at the domain root. No base-href change is needed.

## What the browser stores

Letters, replies, grown-up notes, and the parental-consent flag live in `localStorage` under `npp:`. On the first visit a grown-up answers a short sum and agrees before anything else. Privacy and terms are linked from the footer.

## Tests

```bash
npm i
npm run test:typed
npm run test:drawn
npm run test:closeup
```

These drive headless Chrome with a mock of the new `Cap` (`window.__nppCaps`) and write screenshots to `shots/`. Set `CHROME_PATH` to use a system Chrome.

## Models

`supabase/functions/santa/index.ts` maps `modelTier: "quick"` to `claude-haiku-5-5` and `"default"` to `claude-sonnet-5-5`. Change the two constants at the top of that file to retarget. A Haiku moderation pass runs before a letter or a P.P.S. The safety rules in `src/js/50-santa.js` are unchanged.

# North Pole Quill

Write to Santa. Watch his quill write back.

Coming soon at [northpolequill.com](https://northpolequill.com). Live now at https://daltonmyers34-netizen.github.io/north-pole-post/. (The repo keeps its original `north-pole-post` name, and internal `npp_` prefixes stay as they are.)

A child can type a letter, draw one, or photograph a paper letter. The reply is drawn stroke by stroke. Without an AI key the page still finishes, using a standby letter stored in the app.

```bash
node build.js          # writes dist/index.html and the icons
```

Open `dist/index.html` in a browser. Screenshots from the headless flows live in `docs/`.

Asset paths are relative (`favicon.svg`, `manifest.webmanifest`, `icon-192.png`), so the same build works at a GitHub Pages project URL such as `https://<user>.github.io/north-pole-post/` and at the root of a custom domain.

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

Or paste `supabase/migrations/20261130050000_npp_vault_and_rate_limits.sql` into the SQL editor and run it once. It creates `npp_rate_limits`, `npp_take_slot`, and `npp_get_anthropic_key`. Both functions are executable only by `service_role`.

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
| `NPP_IP_SALT` | Salt for the rate-limit hash. Set a private value before launch |

`https://*.github.io`, `https://northpolequill.com` and `https://www.northpolequill.com` are already allowed, plus localhost. Per network hash the caps are about 12 letters an hour and 40 a day, with separate room for the doodle and a P.P.S. Letter text is not written to the database or to function logs.

### 4. Enable GitHub Pages

The workflow `.github/workflows/pages.yml` runs `node build.js` and deploys `dist/` with `actions/deploy-pages` on every push to `main`.

In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**. The site will be at `https://daltonmyers34-netizen.github.io/north-pole-post/` unless you change the repository.

For link-preview images, set a repository variable `NPP_SITE_URL` to the public origin with no trailing slash (for example `https://daltonmyers34-netizen.github.io/north-pole-post` or `https://northpole.example`). The build then writes an absolute `og:image`. Leave it unset and the tag stays relative.

### Custom domain

Do not commit a `CNAME` file until the domain is ready. When it is:

1. At the DNS host, add the records GitHub documents for Pages: a `CNAME` of `<user>.github.io` for a subdomain, or the GitHub Pages A/AAAA records for an apex domain.
2. In **Settings → Pages → Custom domain**, enter the hostname. GitHub will create the `CNAME` file for you. Add that same origin to `NPP_ALLOWED_ORIGINS` on the edge function, and set `NPP_SITE_URL` to `https://that-hostname` so previews use the right image.
3. Relative paths keep working at the domain root. No base-href change is required.

## What the browser stores

Letters, replies, grown-up notes, and the parental-consent flag live in `localStorage` under `npp:`. A grown-up has to answer a short sum and agree before the first letter is sent. Privacy and terms are linked from the footer.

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

# North Pole Quill

(Formerly North Pole Post. Repo name and `npp` prefixes are unchanged. The edge function accepts prompts naming either brand.)

A child writes a letter to Santa (typed, drawn with finger/stylus, or a photo of a paper letter). An AI reads it and Santa's quill writes the reply stroke by stroke. Vanilla HTML/CSS/JS, no framework, no runtime dependencies.

## Build and run

- `node build.js` concatenates `src/styles.css`, `src/fonts.json` and `src/js/*.js` (alphabetical order matters) into `dist/index.html`. It also syntax-checks the JS.
- Open `dist/index.html` in a browser. Without an AI provider it still works end to end using a standby letter.
- `npm i` then `npm run test:typed` (and `test:drawn`, `test:closeup`) drive headless Chrome with a mock AI and write screenshots to `shots/`. Set `CHROME_PATH` to use a system Chrome instead of Playwright's download.

## File map

| File | What it holds |
|---|---|
| `src/index.html` | All markup; `/*CSS*/` and `/*JS*/` are filled by the build |
| `src/styles.css` | Design tokens in `:root`, then one block per view |
| `src/js/01-track.js` | `Track`: anonymous first-party usage events sent to the `npp-track` function (off for DNT/GPC, localhost, `?notrack`) |
| `src/admin/index.html` | Private dashboard at `/admin/` (noindex, never cached). Talks to the `npp-admin` function |
| `src/js/00-util.js` | Helpers, `store` (localStorage), `Cap` (capability lookup), app state `S` |
| `src/js/10-audio.js` | `Sound`: synthesized effects and music-box carols (Web Audio) |
| `src/js/20-scene.js` | `FX` particles and `Scene`, the night sky / cabin canvas |
| `src/js/30-hand.js` | The handwriting engine: `InkDoc` (layout into strokes), `Scribe` (animates strokes, quill, close-up lens) |
| `src/js/40-sketch.js` | `Sketch`: the child's drawing canvas (pressure, crayon, glitter, stamps) |
| `src/js/50-santa.js` | `Santa.write`: the prompt, streaming parser, doodle call, standby letter, SVG-path flattener |
| `src/js/60-app.js` | Views, the send ceremony, reply flow, P.P.S. question, read-aloud, wiring |
| `src/js/62-kids.js` | Optional kids: saved first names and per-kid notes (`npp:kids`, `npp:knows`, `kidId` on letters), the "Who's writing?" picker (`#v-who`), mailbox and grown-ups filters, add/rename/remove. With no kids saved none of it shows. Test: `node tools/flow-kids.js` |
| `tools/flow-reasons.js`, `tools/flow-admin-reasons.js` | Tests for standby reasons and quiet retries (mocked santa function), and the admin health breakdown chips (mocked npp-admin) |
| `src/js/65-fun.js` | Advent calendar of jokes, reindeer stamp album |
| `src/js/70-extras.js` | Kindness missions, Nice List and certificate, mailbox, grown-ups area, boot |
| `src/fonts.json` | Single-stroke glyph data for EMS Allure, EMS Elfin, Hershey Script Medium |
| `tools/fontconv.js` | Rebuilds `fonts.json` from the SVG fonts in the `hersheytext` npm package |

## Website AI provider

The page used to be a Claude artifact and read `window.claude.use(name)`. It is now a website. `Cap.get(name)` in `src/js/00-util.js` still hides every capability. The real implementations talk to the `santa` edge function, `speechSynthesis`, an `<a download>` link, and the Web Speech API. Tests replace them by setting `window.__nppCaps` before boot.

`SANTA_CONFIG` at the top of `00-util.js` points at the function. The contract below is what that function and the browser stand-ins implement.

What each capability must look like:

1. **`sample`** (required for real replies). A function:
   `await sample(promptString, { onText, images, modelTier, cache }) -> { text, truncated }`
   - `onText({ text })` is called repeatedly while streaming with the WHOLE answer so far. The reply starts inking before the answer is complete, so streaming matters.
   - `images` is an array of `Blob` (JPEG). Used for drawn letters and photos.
   - `modelTier` is `'quick'` (typed letters, P.P.S.) or `'default'` (letters with images, the doodle). Map these to models of your choice.
   - It must also expose `sample.limits()` resolving to `{ images: { maxCount } }` (or without `images` if you cannot send pictures).
   - Reject with `{ code }` on failure. Codes the UI understands: `not_granted`, `rate_limited`, `image_rejected`, `session_expired`, `refused`.
   - Implement it as a `fetch` to YOUR server, which calls the model API and streams back. **Never put an API key in browser code.** Add per-IP rate limiting; two calls are made per letter (reply + doodle), plus one per P.P.S.
2. **`tts`** (optional). `{ speak(text, { voice, rate }), stop() }`. If `null`, the page already falls back to the browser's `speechSynthesis`.
3. **`downloads`** (optional). `{ save({ filename, data: Blob }) }`. On a website, replace with an `<a download>` click; today a `null` falls back to a "press and hold to save" dialog.
4. **`dictation`** (optional). `{ start(), stop(), onFinal(cb), onPartial(cb), onState(cb) }`. Could wrap the Web Speech API. `null` simply hides the mic button.

## Other things a public website needs

- **Storage.** Letters, replies, grown-up notes and settings live in `localStorage` under `npp:*`, per browser. Accounts and a database are needed for anything cross-device.
- **Children's privacy.** A public site where children submit text and photos is covered by child-privacy law in many places (COPPA in the US, for example). Get proper advice before launch; plan for verifiable parental consent, data retention limits and a privacy policy.
- **Safety rules live in the prompt** (`50-santa.js`): no promised presents, no naughty list, no personal details requested, gentle handling of hard topics, a `HEADS UP:` note to the grown-up. Keep them when editing, and consider server-side moderation as a second layer.
- **Fonts.** UI fonts load from Google Fonts. The handwriting is drawn from `fonts.json`: EMS Allure and EMS Elfin (SIL Open Font License, single-line conversions by Evil Mad Scientist) and Hershey Script. Keep the credit line in the grown-ups area.
- Stroke-by-stroke handwriting covers Latin-alphabet languages. Other scripts are set word by word in a system font (`needsFallback` in `30-hand.js`).

## Status

The website port lives in `supabase/functions/santa`, `supabase/migrations/`, and `Cap` in `src/js/00-util.js`. A $50-per-month Anthropic spend cap (env `NPP_MONTHLY_CAP_USD`) is enforced in the `santa` function via `npp_spend`. Deploy steps are in the README.

Tested in headless Chrome at phone and tablet sizes with a mock AI. **Not yet tested:** replies from a real model against the deployed function, a real phone or iPad, Apple Pencil pressure, audio, read-aloud with a chosen system voice, dictation permission, or the service worker on HTTPS.

## Conventions

- No frameworks, no bundler; keep files in load order by numeric prefix.
- Anything from the AI or the user is rendered with `textContent` or drawn on canvas, never inserted as HTML.
- Doodles arrive as SVG path data and are flattened to polylines (`pathToPolys`); nothing is injected as markup.
- Respect `prefers-reduced-motion` for decoration, but the handwriting itself always plays (`always: true` on the `Scribe`).


## Usage tracking and the admin dashboard

- `npp-track` (verify_jwt off) takes a whitelisted event name, a per-tab random id, a referrer hostname and up to 4 coarse props, and writes `npp_events` through the `npp_track` RPC (throttled 60/min per hashed connection, 300/min site-wide). A `page_view` may also include a random device id from localStorage (`npp:vid`); the function stores only a salted hash in `npp_visitors` / `npp_visitor_days` so the dashboard can count distinct devices in a range. To add an event: add it to `EVENTS` in `supabase/functions/npp-track/index.ts`, call `Track.ev('name', { k: 'v' })`, and redeploy the function.
- The `santa` function bumps daily counters (`npp_daily`: `req_*`, `rate_limited`, `budget_stop`, `mod_block`, `upstream_error`, `cost_*`) with `npp_bump`.
- `/admin/` signs in through `npp-admin`. The password is only stored as a PBKDF2 hash in Vault (`npp_admin_password_hash`). To rotate: `select vault.create_secret('<new pbkdf2-sha256$100000$salt$hash>', 'npp_admin_password_hash')` after deleting the old row from `vault.secrets`. Sessions are 365-day signed tokens held in localStorage. Sign out clears the token on this device; tokens are not stored on the server.
- The dashboard makes one `data` call to `npp-admin` per refresh (the `npp_admin_data` RPC: range events capped at 60k, `npp_daily`, all-time totals, unique visitor counts, month spend, global cap). Unique visitors are distinct hashed devices in the selected range, not a sum of daily counts; visits are tab sessions (one `page_view` per tab). In a range that starts after unique counting began, new means first seen in the range and returning means first seen earlier; in All time (and any range that includes the start of counting) returning means a device seen on more than one Eastern day. Unique counting started the first day a hash was stored; older days are marked, not estimated. All charts, funnels, insights, exports, and the QR link builder run in the page with plain JS and no outside libraries. A new event shows up in the live feed and the feature leaderboard once it has an entry in `FEED`/`FEATURES` in the page script. `donate_hint` (`act: shown|click`) is shown in the money panel.
- Nothing stored holds names, letter text, IPs, or cookies. Unique visitor rows are salted hashes of a random localStorage id, not the id itself. The privacy policy and the "What we keep" page say so; keep them in step if this changes.

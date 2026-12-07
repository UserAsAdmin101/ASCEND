# Deployment and access

ASCEND is a static single-page app. There is no server, no database service and
no network call at runtime: `pnpm build` writes `dist/`, and every record lives in
the visitor's own browser in IndexedDB. That shape decides everything below.

## What is deployed

- Host: Vercel, built from this repository (`pnpm build`, output `dist/`).
- `vercel.json` does three jobs:
  - **SPA routing.** `/(.*)` rewrites to `/index.html`, so `/dashboard`, a
    refresh on any tab and every shared link return the app instead of Vercel's
    404. Vercel serves real files first, so `/assets/*` is unaffected.
  - **Security headers.** A Content-Security-Policy that allows only same-origin
    scripts, fonts and connections; `frame-ancestors 'none'` plus
    `X-Frame-Options: DENY` stop the app being framed (clickjacking);
    `nosniff`, `no-referrer` and a closed `Permissions-Policy` cover the rest.
  - **Caching.** Hashed assets are immutable for a year; `index.html` revalidates
    so a new deployment is picked up immediately.
- `X-Robots-Tag: noindex` and `public/robots.txt` keep the app out of search
  results. Neither is a security control; they only stop accidental discovery.

The CSP is deliberately strict. If a future feature needs another source (the
Library's PDF/EPUB readers will), add the narrowest directive and record why
here — never widen `script-src`.

## Who can open it

The URL must not be public. Auth lives at the edge, because the bundle is a
public file and there is no server to check a password against: a client-side
login is bypassable and must never be described as protection.

**Use Vercel Authentication with the "All Deployments" scope** (free on every
plan, and it covers production):

1. Vercel dashboard → the ASCEND project → **Security → Deployment Protection**.
2. Method: **Vercel Authentication**.
3. Scope: **All Deployments** — the default, "Standard Protection", leaves
   production public.
4. Save. Every visitor, including you, now signs in with a Vercel account that
   has access to the project.
5. To allow someone, give their Vercel account access to the project (viewer is
   enough). To remove them, revoke it. That list is the allowlist.

Notes:

- Each allowed person needs a Vercel account. If that is a problem, put the app
  behind Cloudflare Access on a custom domain instead (email one-time codes,
  free for small teams) — same idea, different edge.
- Password Protection is a Pro feature (per project), not available on Hobby.
- Preview deployments are protected by the same setting, which is what you want:
  a preview contains the same data model as production.

## What the gate does and does not protect

Protected: the app itself. An unauthorised visitor cannot load ASCEND at all.

**Not protected: the records.** They never leave the browser, so the real
boundary is the device and the browser profile. Concretely:

- Anyone using your unlocked computer with your browser profile can open ASCEND
  and read everything. The edge gate cannot see this; your OS lock does.
- Someone who clears site data, uses private browsing, or opens another browser
  gets an empty ASCEND. That is isolation, not backup.
- Incognito and "block all cookies" modes can refuse IndexedDB, and the app then
  shows its "could not open its database" screen.

## Data stays local — and that has costs

Records live in IndexedDB on the origin `https://<deployment>`. Nothing is
uploaded. Consequences worth knowing:

- **Per browser, per origin.** Two devices are two separate ASCENDs. Changing the
  deployment URL looks like a brand-new install.
- **Eviction is possible.** `navigator.storage.persist()` is requested at startup,
  but browsers grant it on their own judgement; on a fresh profile it can still
  report `false` (`navigator.storage.persisted()`). Install the app (plan A9) and
  keep backups rather than relying on it.
- **Clearing site data deletes everything.** The only recovery is a backup file.
  Export one from Settings → Backup and restore, and keep it off the machine.
- Backups can be password-encrypted (A16): AES-256-GCM under a PBKDF2-SHA-256
  key (600 000 iterations), with the header authenticated. That protects the
  copies that leave the machine; the live IndexedDB is still unencrypted.

## Verifying a deployment

```bash
# 1. Deep links answer with the app, not a 404
curl -s -o /dev/null -w '%{http_code}\n' https://<deployment>/dashboard        # 200
curl -s -o /dev/null -w '%{http_code}\n' https://<deployment>/finance/reports  # 200

# 2. Headers are present (expect CSP, DENY, nosniff, no-referrer, noindex)
curl -sI https://<deployment>/ | grep -iE 'content-security-policy|x-frame-options|x-content-type|referrer-policy|permissions-policy|x-robots-tag'

# 3. The gate is on: an unauthenticated request redirects to Vercel sign-in
curl -sI https://<deployment>/ | grep -i '^location'
```

Then open the deployment in a browser with the console visible: a CSP that is too
tight shows up as `Refused to load`/`Refused to execute` errors immediately, and
the app fails to paint. `pnpm test:e2e` runs against the local production preview
and does not exercise these headers, so the header check above is the one that
matters for `vercel.json`.

## Local check of the deployment headers

`vercel.json` is only applied by Vercel. To reproduce it locally, serve `dist/`
with the same headers (any static server with a header flag) and open a deep link;
`vercel dev` also does this if the CLI is installed.

## PWA assets and caching

`pnpm build` emits three things that only exist in a build: `dist/sw.js` (from
`src/pwa/service-worker.js`, with the version and a per-build id in its cache
name), `dist/manifest.webmanifest` and `dist/icons/*.png`. The static host serves
them; `vercel.json` sends `Cache-Control: max-age=0, must-revalidate` for
`sw.js` and the manifest so a redeploy is noticed, and the CSP allows
`worker-src 'self'`.

Check after a deploy:

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://<deployment>/manifest.webmanifest
curl -s -o /dev/null -w '%{http_code}\n' https://<deployment>/sw.js
curl -sI https://<deployment>/sw.js | grep -i 'cache-control\|content-security-policy'
```

A service worker and the install prompt only work on `https://` or `localhost`.
There is no service worker in `pnpm dev`; `pnpm preview` and the E2E suite run
the built one. Installability is not file presence: Chrome asks for the manifest,
both icon sizes, `start_url`, `display` and a registered worker, so confirm the
install button appears once in the target browser.

## Before inviting anyone

- [ ] Deployment Protection set to Vercel Authentication, scope All Deployments.
- [ ] Access list contains only the people who should read their own records.
- [ ] `docs/SECURITY.md` written and agreed (plan A10).
- [ ] Installable PWA (A9) confirmed on the deployment, so each person can install
      it and keep their data installed. (Encrypted backup, A16, is done: tell each
      person to use a password they will not lose. The backup reminder, A20, is
      done: it appears after two weeks without a backup or 50 new records, and
      stays quiet for the first week of use.)
- [ ] Update prompt (A18) seen once on a real redeploy: a new build shows "A new
      version of ASCEND is ready" and Reload moves to it.

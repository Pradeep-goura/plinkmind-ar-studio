# Plinkmind AR Studio

A browser-based studio to upload 3D models, edit a scene, add sound, publish it, and share it as a
link or a QR code. A viewer opens the link on a phone, with no app to install, and can place the
model in their room with AR.

- **Company:** Plinkmind (https://plinkmind.tech/), positioning: "XR Optimizers"
- **Stage:** closed beta, one developer, zero budget
- **Live site:** https://plinkmind-ar-studio.pradeepgoura66.workers.dev
- **Principle:** nothing is called "working" until it has been run and seen. Mocked tests do not
  prove AR works on a real phone.

> This file is the working document for the project. Read sections 1 to 4 to understand it, and
> sections 9 to 12 to decide what to build next. Keep the status tables honest.

---

## 1. Status legend

| Mark | Meaning |
|---|---|
| ✅ | Built, and confirmed by the owner (screenshot or output seen) |
| 🟡 | Built, but not fully verified yet |
| 🧪 | Experimental, not part of the supported product |
| 📋 | Planned, not built |
| ❓ | Uncertain, needs research or a real-device test |
| ❌ | Known broken or failing |

---

## 2. What is built

| Area | Feature | Status | Notes |
|---|---|---|---|
| Site | Landing page & UI/UX matching `plinkmind.tech` dark spatial luxury theme + marquee + accordions + Guide | 🟡 | Visual overhaul built & locally browser-checked; confirm after deploy |
| Site | Gaps between home sections after the scroll-reveal change | 🟡 | Fix given (each block gets its own `Reveal`); confirm after deploy |
| Site | Features page, Privacy and Terms (drafts) | 🟡 | Legal pages are drafts and need legal review |
| Auth | Sign in, sign out, session kept after refresh, protected routes | ✅ | |
| Auth | Registration | 🟡 | Closed beta: the page says invite-only. Real lock is a Supabase setting (see 9) |
| Auth | Forgot and reset password | 🟡 | Email delivery is not reliable (see 8) |
| Auth | Clear reason when sign-in fails | 🟡 | Code written; owner saw "Something went wrong" (see 8) |
| Projects | Create, rename, duplicate, delete (with confirmation), search, filter | ✅ | Duplicate copies the scene |
| Projects | 6-mode project picker (`QR`, `Photo`, `Geo`, `SLAM`, `AR 360°`, `Face`) + 6 mode default starter examples (`Load 6 mode examples` & mode guides) | 🟡 | All 6 modes active in UI and Zod; Geo/Sparkles/Multi-scene SQL publishing requires running updated `20261208000000_phase7_modes_and_media.sql` |
| Projects | "Getting started" checklist from real data | 🟡 | Fixed after a lint/build error; confirm |
| Team, Settings & Guide | Sidebar `Team`, `Settings`, collapsible rail, and `Studio guide` (`/dashboard/guide`) | 🟡 | Built; `Team`/`Settings` require `20261208000000_phase7_modes_and_media.sql` in Supabase |
| Assets | Upload GLB, MP3, OGG, PNG, JPEG, WebP up to 50 MB with progress | ✅ | Magic-byte check, resumable upload |
| Assets | Upload MP4/WebM video + warn & one-click resize for GLB textures over 2048 px | 🟡 | Code built; video upload in Supabase Storage/SQL requires `20261208000000_phase7_modes_and_media.sql` |
| Assets | Preview, delete, storage used | ✅ | An asset used by a live experience cannot be deleted |
| Editor | Scene with model, image, video, audio, 3D primitives, text, sparkles particles, multi-scene tabs, timed actions, extended tap triggers (`call`/`email`/`show`/`hide`/`go-to-scene`), variants, white-label branding & 6 mode bars (incl. Geo GPS + Lite Live-Photo pair) | 🟡 | Authoring + direct publish built; requires updated `20261208000000_phase7_modes_and_media.sql` and real-phone testing |
| Editor | 3D viewport with move/rotate/scale handles (W/E/R), snap, frame | ✅ | |
| Editor | Undo/redo, autosave, conflict warning, keyboard shortcuts | ✅ | |
| Publishing | Immutable published versions, stable link, `/e/:slug` short link, unpublish, republish | ✅ | Editing a draft never changes a live version |
| Publishing | QR code (PNG + AR target card), copy link, 2-click `?embed=1` iframe, standalone HTML page download & JSON export | 🟡 | Base QR confirmed; AR QR Card, iframe embed, standalone HTML export, and JSON snapshot export built |
| Publishing | Privacy-conscious analytics counters (opens, AR starts, tracking found) | 🟡 | RPC & dashboard wiring built; requires `20261208000000_phase7_modes_and_media.sql` |
| Public page | `/experience/:slug` & `/e/:slug`: 3D view, multi-scene bar, timed actions, white-label header, configurator variants, tap triggers, sound, `?embed=1` | 🟡 | Base 3D/sound confirmed; PRO features and embed mode built |
| Public page | AR players for SLAM (WebXR + model-viewer), QR, Photo (`mind-ar`), Geo (`GPS` + `OrientationLook`), AR 360° (`OrientationLook`), Face (`mind-ar` + MediaPipe) + Capture AR Photo | 🟡 | SLAM Quick Look/model-viewer worked on Android; Geo, QR, Photo, 360°, Face, Capture Photo, and WebXR pinch/drag need real-phone testing |
| Public page | Tap-to-load for large models, in-app browser warning | 🟡 | Added after an iPhone crash (see 8) |
| Diagnostics | `/diag`: device and network report | ✅ | Seen on a computer; not yet run on the failing phones |
| AR lab | `/lab/ar/:slug`: whole-scene WebXR player with size/rotate sliders + pinch/drag | 🧪 | Pinch/drag + media/primitives/animation support added; not confirmed on a real phone yet |
| Deploy | Cloudflare Workers static assets, auto-build from GitHub `main` | ✅ | CSP headers added in `public/_headers` |
| Tests | 131 unit tests (`vitest run`, 20 files) | ✅ | Automated tests use no real phone |
| Security | Row Level Security on every table, SQL isolation tests | ✅ | Tests passed for projects, assets, scenes and publishing |

Not available on iPhone: WebXR AR. Sources disagree, and the newest ones say iPhone Safari does
not support it. iPhone uses Apple AR Quick Look through model-viewer. No iPhone test has been done.

---

## 3. Tech stack

| Layer | Choice |
|---|---|
| Front end | React, TypeScript, Vite 8, Tailwind CSS v4, React Router |
| 3D | Three.js 0.183.x (pinned with `~0.183.0`), `@google/model-viewer` 4.4.0 for AR launch |
| Back end | Supabase only: PostgreSQL, Auth, Storage, Row Level Security |
| Validation | Zod |
| Upload | `tus-js-client` (resumable, with progress) |
| QR | `qr` package |
| Tests | Vitest, ESLint |
| Hosting | Cloudflare Workers (static assets), built by Cloudflare from GitHub |

**Rules that must not be broken**
- Do not add Next.js, Express, NestJS or another back-end server without the owner's approval.
- Only the Supabase **publishable** key may be in the browser. Never put the secret or
  `service_role` key in code, in `VITE_` variables, in Git, or in chat.
- Security comes from Row Level Security and trusted database functions, not from hiding buttons.
- Never turn off RLS to "make it work".
- Three.js must stay out of the first page load (check the main JS size after every build; it
  should stay near 700 kB).

---

## 4. Run it on Windows

You need Node.js (LTS), Git and VS Code.

```powershell
cd $HOME\Projects\plinkmind-ar-studio
npm install
npm run dev
```

Create `.env.local` in the project root (it is ignored by Git):

```
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
VITE_SIGNUPS_OPEN=false
```

Names must start with `VITE_`. Restart `npm run dev` after changing this file.

| Command | What it does |
|---|---|
| `npm run dev` | Local site at http://localhost:5173 |
| `npm run lint` | ESLint |
| `npm run test` | Unit tests |
| `npm run build` | Type check and production build |

**Always run lint, test and build, and only push when all three pass.** A push to `main` goes live
within about two minutes.

```powershell
npm run lint
npm run test
npm run build
git add .
git commit -m "what changed"
git push
```

SQL goes in the Supabase **SQL Editor** (browser). PowerShell commands go in the terminal. Do not
mix them.

---

## 5. Folder map

```
src/
  app/router/            routes (AppRouter.tsx)
  components/ui/         Button, Notice, StatusBadge, TextField, Skeleton, Reveal
  components/layout/     site header, footer, dashboard layout, logo
  features/
    auth/                session, sign-in guard, friendly error messages
    projects/            project list, cards, onboarding checklist, API
    assets/              upload, file rules, asset list, preview, API
    editor/              scene schema, operations, history, autosave, panels
      viewport/          Three.js engine (ViewportEngine) and transform math
    publishing/          publish API, QR, public page parts, hero, device check
    lab/                 experimental WebXR player
    diagnostics/         helpers for the /diag page
    marketing/           text for the home and features pages
  lib/                   Supabase client, config.ts, validation, small utilities
  pages/                 one file per page
  types/
supabase/
  migrations/            database setup, run once in order (see 6)
  tests/                 SQL security tests (run in the SQL Editor)
tests/unit/              Vitest tests
docs/                    release checklist, device matrix, model guidelines, deployment notes
public/                  favicon, _headers, draco decoder files
```

Routes: `/`, `/features`, `/sign-in`, `/register`, `/forgot-password`, `/reset-password`,
`/privacy`, `/terms`, `/experience/:slug`, `/lab/ar/:slug`, `/diag`, `/dashboard`,
`/dashboard/assets`, `/dashboard/projects/:projectId/editor`.

Settings in code: `src/lib/config.ts` has `SIGNUPS_OPEN` and `DEMO_EXPERIENCE_SLUG` (the slug of a
published project shown on the home page; empty hides it).

---

## 6. Database (Supabase)

Run the migrations once, in this order, in the SQL Editor:

1. `20261026000000_phase3_core_schema.sql`: profiles, workspaces, members, projects, RLS, signup trigger
2. `20261027000000_phase4_assets.sql`: private bucket `project-assets`, `assets`, `register_asset()`
3. `20261028000000_phase5_scenes.sql`: `scenes` with a server-controlled version
4. `20261029000000_phase6_publishing.sql`: published experiences, versions, assets, publish functions

| Table | Purpose |
|---|---|
| `profiles`, `workspaces`, `workspace_members` | Users, their workspace, roles (owner, admin, editor, viewer) |
| `projects` | Name, status (draft or published), tracking mode (surface or image) |
| `assets` | Uploaded files. Rows are created only by `register_asset()`, which reads size and type from storage |
| `scenes` | One scene per project. The version number is set by the server |
| `published_experiences`, `published_versions`, `published_assets` | Live link and immutable snapshots. Only the publish functions write here |

Functions: `register_asset`, `publish_project`, `unpublish_project`, `get_public_experience`.
Storage: bucket `project-assets` is private, 50 MB per file. Only files of a live published version
can be read without signing in.

Scene format (version 1): `model` objects (`position` in meters, `rotation` in degrees, `scale`)
and `audio` objects (`volume`, `loop`). At most 200 objects, at most 1 MB per scene.

Security tests: run the files in `supabase/tests/` after every schema change. "Success. No rows
returned" means pass. Any error containing `FAIL` is a security problem.

---

## 7. Deployment

- Host: Cloudflare Workers (static assets). Cloudflare builds from the GitHub repo on every push to
  `main`. Build command `npm run build`, output folder `dist`.
- `wrangler` config sets the single-page-app fallback so refreshing `/dashboard` or a published
  link does not give a 404.
- `public/_headers` sets basic security headers and long caching for hashed files.
- Build-time variables (public values only): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`,
  `VITE_SIGNUPS_OPEN`, and `NODE_VERSION`. Vite bakes them in at build time, so a change needs a
  new build.
- Rollback: Cloudflare, the project, Deployments, pick an earlier one.
- Repos: `Pradeep-goura/plinkmind-ar-studio` (builds the site). A copy was requested at
  `plinkmind/Pradeep-goura`. When checked it was empty and **public**. Make it private before
  pushing source code there. Deploys still build only from the first repo.

Closed beta: new sign-ups are blocked by the Supabase setting "Allow new users to sign up". To
add a user: Supabase, Authentication, Users, Add user, tick auto-confirm.

---

## 8. Known problems (open)

| # | Problem | What is known |
|---|---|---|
| 1 | Sign-in on the live site shows "Something went wrong. Please try again." | Cause unknown. The app shows that message only for an unknown error, not for a wrong password. Ideas: network cannot reach `supabase.co`, project paused, Email provider switched off in Supabase, or a mistyped account. Better error messages are written and need to be pushed. Run `/diag` on the failing device |
| 2 | A second Android phone cannot use the site | Cause unknown. `/diag` from that phone is missing. Idea: some Indian networks blocked `supabase.co` in early 2026; Supabase said access was restored in March, but current status is not confirmed |
| 3 | iPhone Safari page crashed ("A problem repeatedly occurred") on an experience with a large model | Cause not proven. Likely memory: one 4096 x 4096 texture needs about 85 MB of graphics memory. Large models are now tap-to-load. No iPhone test since |
| 4 | Supabase free projects pause after about 7 days of no use (third-party source, check the official page) | A paused project breaks login and every published link |
| 5 | Password reset email is unreliable | The default Supabase sender is limited to 2 emails per hour (official docs) |
| 6 | Public AR shows only the first visible model, without position, rotation and scale | Limit of model-viewer. The experimental lab page places the whole scene |
| 7 | Uploaded files are checked by their first bytes only in the browser | Needs a server-side check when publishing |
| 8 | The public asset path contains the workspace id | Decide if that is acceptable |
| 9 | `get_public_experience` has no rate limit | Add caching or limits |
| 10 | No Content-Security-Policy | Must work with Three.js, WebAssembly and model-viewer |
| 11 | Main JS bundle is about 712 kB | Keep Three.js lazy |
| 12 | Hero model license not checked | Models downloaded from the web (for example Sketchfab) have their own licenses |

---

## 9. Planned work

Work on **one milestone at a time**. For each milestone: build it, run lint, test and build, test
by hand (on a real phone when it touches AR), record the result, then stop and review.

### Milestone A: make it reachable and stable (do this first)
- [ ] Find and fix the sign-in problem (problem 1): run `/diag`, check Supabase status and the
      Email provider setting, push the clearer error messages
- [ ] Get `/diag` reports from the failing Android phone and from an iPhone
- [ ] Decide how to avoid the Supabase pause (paid plan, or a regular activity check)
- [ ] If `supabase.co` is blocked on some networks: add a same-origin proxy through a Cloudflare
      Worker (check the free-plan request limits first), or a Supabase custom domain (check cost)
- [ ] Custom domain for the app, for example a Plinkmind subdomain (needs DNS access; the main
      site is on Wix)
- [ ] Email: custom SMTP, then turn "Confirm email" on
- [ ] Verify the closed beta lock with the sign-up test, and keep the result

### Milestone B: phones and large models
- [x] Warn at upload when a GLB has textures larger than 2048 px (read the GLB header)
- [x] Optional: a simple optimizer (resize textures, convert colour textures to JPEG)
- [ ] Test the public page and sound on a real iPhone (use MP3; OGG often fails on iPhone)
- [ ] Measure frame rate and memory on a mid-range Android phone
- [ ] Record every real test in `docs/device-matrix.md`

### Milestone C: AR that uses the whole scene
- [ ] Test the lab page (`/lab/ar/:slug`) on real Android phones; fix what fails
- [x] Move the lab player into the product (apply position, rotation, scale, sound, several objects) *(code built; needs real-phone test)*
- [ ] Decide the iPhone path (Quick Look with a single model, or build a USDZ for the whole scene)
- [x] Pinch and drag gestures for size and rotation; wall placement is out of scope for now *(code built; needs real-phone test)*

### Milestone D: image-target AR
- [x] Research MindAR and alternatives: license, React and Three.js fit, mobile limits *(integrated `mind-ar` + local MediaPipe WASM/model)*
- [x] Target image upload, suitability check, registration, anchored content *(QR/Photo/Face/AR 360° code built; needs real-phone test & SQL migration)*
- [x] Handle camera permission, tracking loss, orientation, unsupported browsers *(code built; needs real-phone test)*

### Milestone E: hardening before real clients
- [ ] Re-check uploaded files on the server when publishing (Edge Function, magic bytes)
- [x] Re-validate scene number ranges when publishing *(added in `20261208000000_phase7_modes_and_media.sql` — run SQL in Supabase)*
- [x] Content-Security-Policy (in `public/_headers`), while rate limits, backups and recovery notes remain pending
- [ ] Accessibility pass (keyboard, contrast, focus, screen reader)
- [ ] Clean up storage files left by deleted workspaces or interrupted uploads
- [ ] Legal review of Privacy and Terms; licenses of Three.js (MIT), Draco decoder (Apache-2.0),
      model-viewer (Apache-2.0), `qr` (MIT)
- [ ] Decide whether to keep the `/diag` page

### Milestone F: growth features
- [x] Image and video objects in scenes (saved, previewed and published; video uploads require `20261208000000_phase7_modes_and_media.sql`)
- [ ] glTF with separate files; Draco or Meshopt compression guidance
- [x] Direct publish from the editor *(project thumbnails & pre-publish draft modal preview remain optional)*
- [x] Privacy-conscious analytics: opened, AR started, tracking worked *(wired via `record_experience_event` in `20261208000000_phase7_modes_and_media.sql`)*
- [x] Team invites and settings page; storage usage summary *(quotas, multiple workspaces, billing & admin tools remain)*
- [ ] Subscription plans, white-label (only after the core is reliable and a provider and costs
      are approved)
- [ ] Landing page extras: enquiry form (only if it really sends mail), real customer content only
      when it exists

---

## 10. Working rules

1. One milestone at a time. Stop and review at the end.
2. Explain choices in simple words. Give complete files and exact paths.
3. Never claim a test passed, or a feature works, unless it was run and the result was seen.
4. Do not invent partners, customers, statistics or analytics.
5. Every visible button must work or be clearly marked "planned".
6. Keep one canonical scene model. The Three.js scene is never the only copy.
7. Validate data at every boundary (Zod in the browser, checks in SQL functions).
8. Do not rewrite working code to fix a small bug.
9. Check current official docs before using an API, price or limit. Free plans are not unlimited.
10. Write the result of every real-device test in `docs/device-matrix.md`.

---

## 11. Common mistakes (seen in this project)

- Pasting SQL into PowerShell, or PowerShell into the SQL Editor.
- Pushing before running lint, test and build.
- Using `localhost` in a link for a phone. Use the live address.
- Putting `<slug>` in a link instead of the real 12-character slug.
- Variable names like `NEXT_PUBLIC_...` instead of `VITE_...`.
- A missing `@` in `@import "tailwindcss";`.
- Opening the link inside an app's own browser (WhatsApp, Instagram). Open it in Safari or Chrome.
- Testing with a tunnel and forgetting to stop it.

---

## 12. Useful links

- Release checklist: `docs/release-checklist.md`
- Real-device test record: `docs/device-matrix.md`
- Model guidelines for phones: `docs/model-guidelines.md`
- Deployment notes: `docs/deployment.md`
- Project rules for assistants: `CLAUDE.md`

### Starting prompt for an AI assistant

> You are working on Plinkmind AR Studio. Read README.md first. Use only React, TypeScript, Vite,
> Tailwind, Three.js and Supabase. Never put secrets in the browser. Keep Row Level Security on.
> Work on one milestone from section 9, give complete files with exact paths and Windows
> PowerShell commands, run lint, test and build before anything is pushed, and never say
> something works until I have shown you the result. Ask me for screenshots or output when you
> cannot see the result yourself. I am a beginner, so explain simply.

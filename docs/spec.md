# Folio — spec

An AI site builder for one-page sites. A user describes what they need or pastes a
resume, an AI agent designs and writes the page section by section, the user edits
by hand or by asking, and one click publishes it.

## Who it's for

Anyone who needs one good page fast: a portfolio, a landing page for a product, or
a link page. No coding, no design skills.

**The one flow:** describe it → the AI builds the page live → edit → publish → share.

## Features

**Landing page** — as in `docs/prototype/index.html`. A hero with a prompt box,
example prompts (portfolio / landing page / link page), feature bento, pricing,
FAQ, final CTA. Submitting the prompt stores it and leads to sign-up.

**Sign-up** — Clerk. Email and social providers. The prompt from the landing page
carries through to the editor after sign-up. Defaults: the first AI build is free
and doesn't count against the monthly limit; only AI edits after the first draft
count.

**Live AI build** — from a prompt or pasted resume. The agent first produces a
short design brief (direction, fonts, colors, section list), shown in chat, then
builds the page one section at a time, revealing each in the canvas as it lands.
Uses the OpenAI SDK; every call is traced in PostHog.

**Templates** — three optional starting points: a portfolio, a landing page and a
link page. The AI fills the chosen template with the user's content, so it never
looks like a blank sample.

**Editor** — as in `docs/prototype/editor.html`: AI chat on the left, the scaled
canvas in the middle (desktop/mobile toggle), Look and Sections panel on the right.
Click to select, floating toolbar for styling, double-click to edit text, add /
reorder / hide / duplicate sections, undo, preview mode.

**Images** — photo and project image uploads, via Vercel Blob, by upload button or
drag-and-drop. Resized and compressed client-side before upload.

**Publishing** — one click to `/s/[slug]`, with slug availability checking
(reserved names blocked). Published sites load no JavaScript except the view
counter. Share dialog with tagged links per source (LinkedIn, GitHub, Instagram).

**Dashboard** — list of the user's sites, open-in-editor, and site settings
(name/slug, SEO title and description, badge visibility on Pro).

## Plans

Plans and limits come from Clerk, never from our database.

| | Free | Pro ($9/mo) |
|---|---|---|
| AI edits / month | 10 | 200 |
| Hand edits | Unlimited | Unlimited |
| Stats | Last 7 days | Full history, by source |
| "Made with Folio" badge | Yes | No |

Running out of AI edits shows a paywall; the site stays live and hand editing
stays free. AI edits reset monthly.

## Site format and safety

- A site is a list of sections (each with a name and its HTML), plus a theme and
  page info. Section HTML uses Tailwind classes and the theme's colors and fonts.
- Every change to a site is cleaned before it's saved: no scripts, event
  handlers, iframes or forms, and images only from our own storage. Normal links
  to other sites (GitHub, LinkedIn) are fine.
- The editor and the AI change a site through the same small set of functions.
  Nothing edits a site any other way.
- Published sites live at `/s/their-name` and load no JavaScript except the view
  counter.

## Analytics

All events are defined in one typed file; nothing sends an event by typing its
name elsewhere. Every AI call is traced in PostHog.

- **Funnel:** `prompt_submitted` → `signed_up` → `site_generated` →
  `site_edited` → `site_published`.
- **Also:** `ai_edit_applied`, `site_viewed`, `paywall_shown`, `checkout_started`,
  `subscription_started`.
- Published sites never load PostHog or Clerk. Our server sends each view to
  PostHog as `site_viewed`, in a separate PostHog project.
- **Flag:** `free-ai-allowance` — controls the free plan's AI-edit allowance.
- **Experiment:** compares a fast and a strong model for the first draft.
- **Survey:** one question after the first build completes.

## Out of scope

Custom domains, multiple pages, forms, e-commerce, teams.

## Build order

Each step fits in one session and ends with something visible in the browser.
Lint, type checks and the build must pass before a step is called done.

1. **PostHog and the events file** — install PostHog, write the typed events
   file. *See: events land in the PostHog live stream.*
2. **Landing page** — port the prototype's index into the app. *See: the landing
   page with the prompt box.*
3. **Accounts** — Clerk sign-up, sign-in, middleware. *See: sign up and land in
   an empty dashboard.*
4. **Site format and safety layer** — Prisma schema, the shared edit functions,
   the HTML cleaner. *See: a site created and round-tripped through the cleaner.*
5. **Editor** — canvas, selection, floating toolbar, panels, mobile preview, as
   in the prototype. *See: edit a stored site by hand.*
6. **AI build and chat edits** — design brief then section-by-section build;
   chat edits with change cards and undo; credits counter. *See: prompt in, page
   built live, edits applied by asking.*
7. **Templates** — the three templates as optional starts, AI-filled with the
   user's content. *See: start from each template.*
8. **Saving and image uploads** — persist drafts, Vercel Blob uploads for photos
   and project images. *See: leave and return to your site, images in place.*
9. **Publishing and site views** — claim a slug, publish, `/s/[slug]` with the
   view counter, share dialog. *See: a published site and its views counted.*
10. **Billing** — Clerk billing, checkout, the upgrade modal, the badge rule,
    stats window by plan. *See: upgrade and the badge disappear.*
11. **Flag, experiment and survey** — `free-ai-allowance`, the model experiment,
    the post-build survey. *See: each live in PostHog.*
12. **Deploy** — Vercel, env vars, the PostHog projects split. *See: the real
    site on the internet.*

# Supabase Static CMS Starter

An Astro static CMS starter that fetches published content from Supabase at build time, ships static HTML, and falls back to bundled content when Supabase is unavailable.

This is useful for personal sites, portfolios, small editorial sites, and marketing pages where content changes do not need runtime SSR.

## What Is Included

- Astro static output.
- Supabase client setup.
- `journal_posts` and `work_projects` content tables.
- RLS policies for published public content.
- Explicit Data API grants for `anon` and `authenticated`.
- Build-time content fetching.
- Markdown rendering with `marked`.
- Fallback content for local development and resilient deploy previews.
- Netlify deployment notes.

## Why Static

Static output is usually enough for a small CMS:

- Search engines receive rendered HTML.
- Hosting is simple and cheap.
- Runtime failure modes are lower.
- Supabase content can still be edited separately.

Tradeoff: content changes require a rebuild.

## Setup

Install dependencies:

```bash
npm install
```

Copy environment variables:

```bash
cp .env.example .env
```

Set:

```bash
PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
```

The public key is safe to use in a browser/static build when paired with least-privilege grants and RLS policies.

## Database

Apply the migration in:

```text
supabase/migrations/20260603190000_content_cms.sql
```

The migration creates:

- `public.journal_posts`
- `public.work_projects`
- update timestamp trigger
- published-only RLS policies
- explicit `grant select` access to `anon` and `authenticated`
- seed content

Important: Supabase’s Data API access is controlled by both grants and RLS. This starter includes both in the same migration.

## Development

```bash
npm run dev
```

If the Supabase env vars are missing or a query fails, the site uses bundled fallback content.

## Build

```bash
npm run build
```

Astro generates static routes for:

- `/`
- `/journal`
- `/journal/[slug]`
- `/work`

Run the starter verification:

```bash
npm run check
```

## Netlify

Recommended settings:

- Build command: `npm run build`
- Publish directory: `dist`

Environment variables:

- `PUBLIC_SUPABASE_URL`
- `PUBLIC_SUPABASE_PUBLISHABLE_KEY`

When content changes in Supabase, trigger a new deploy to regenerate the static pages.

## Content Model

`journal_posts`:

- `slug`
- `title`
- `excerpt`
- `body_md`
- `post_type`
- `topic`
- `published_at`
- `status`
- `sort_order`

`work_projects`:

- `slug`
- `title`
- `client`
- `role`
- `year_label`
- `summary`
- `case_study_md`
- `tags`
- `status`
- `sort_order`

## Security Notes

- RLS is enabled on both public content tables.
- Public roles only get `select`.
- Policies only expose rows with `status = 'published'`.
- Journal posts also require `published_at <= now()`.
- No service-role key is used in Astro code.

## License

MIT

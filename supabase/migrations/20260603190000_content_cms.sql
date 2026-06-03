create table if not exists public.journal_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  body_md text not null default '',
  post_type text not null default 'article' check (post_type in ('article', 'tutorial', 'note')),
  topic text,
  read_time_minutes integer not null default 5 check (read_time_minutes > 0),
  published_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 100,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.work_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  client text,
  role text,
  year_label text,
  summary text not null default '',
  case_study_md text not null default '',
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists journal_posts_set_updated_at on public.journal_posts;
create trigger journal_posts_set_updated_at
before update on public.journal_posts
for each row execute function public.set_updated_at();

drop trigger if exists work_projects_set_updated_at on public.work_projects;
create trigger work_projects_set_updated_at
before update on public.work_projects
for each row execute function public.set_updated_at();

alter table public.journal_posts enable row level security;
alter table public.work_projects enable row level security;

drop policy if exists "Published journal posts are public" on public.journal_posts;
create policy "Published journal posts are public"
on public.journal_posts
for select
to anon, authenticated
using (
  status = 'published'
  and published_at is not null
  and published_at <= now()
);

drop policy if exists "Published work projects are public" on public.work_projects;
create policy "Published work projects are public"
on public.work_projects
for select
to anon, authenticated
using (status = 'published');

grant usage on schema public to anon, authenticated;
grant select on table public.journal_posts to anon, authenticated;
grant select on table public.work_projects to anon, authenticated;

insert into public.journal_posts
  (slug, title, excerpt, body_md, post_type, topic, read_time_minutes, published_at, status, sort_order, metadata)
values
  (
    'supabase-static-cms',
    'A static CMS with Astro and Supabase',
    'Fetch published rows at build time, render static HTML, and keep runtime hosting simple.',
    'A static CMS is a good fit when content changes are editorial, not interactive.

This starter keeps content in Supabase, fetches published rows during the Astro build, and ships static HTML. If Supabase is unavailable during local development, bundled fallback content keeps the site usable.

The important security detail is that public content still uses RLS. The public roles receive select grants, and policies only expose published rows.',
    'article',
    'Supabase',
    5,
    '2026-06-03 12:00:00+00',
    'published',
    1,
    '{}'::jsonb
  ),
  (
    'content-fallbacks',
    'Why fallback content helps deploy previews',
    'Fallback content makes static builds more resilient while content migrations are being applied.',
    'Fallback content is not a replacement for a CMS. It is a safety net.

When a deploy preview runs before a content migration has reached the hosted database, fallback content lets routes and layouts stay testable. Once Supabase has rows, Supabase wins.',
    'note',
    'Builds',
    3,
    '2026-06-02 12:00:00+00',
    'published',
    2,
    '{}'::jsonb
  )
on conflict (slug) do update set
  title = excluded.title,
  excerpt = excluded.excerpt,
  body_md = excluded.body_md,
  post_type = excluded.post_type,
  topic = excluded.topic,
  read_time_minutes = excluded.read_time_minutes,
  published_at = excluded.published_at,
  status = excluded.status,
  sort_order = excluded.sort_order,
  metadata = excluded.metadata;

insert into public.work_projects
  (slug, title, client, role, year_label, summary, case_study_md, tags, status, sort_order)
values
  (
    'starter-site',
    'Starter Site',
    'Internal',
    'Astro + Supabase CMS',
    '2026',
    'A small static site backed by published content rows in Supabase.',
    'This project demonstrates build-time content fetching, Markdown rendering, and published-only public access.',
    array['Astro', 'Supabase', 'Static CMS'],
    'published',
    1
  )
on conflict (slug) do update set
  title = excluded.title,
  client = excluded.client,
  role = excluded.role,
  year_label = excluded.year_label,
  summary = excluded.summary,
  case_study_md = excluded.case_study_md,
  tags = excluded.tags,
  status = excluded.status,
  sort_order = excluded.sort_order;

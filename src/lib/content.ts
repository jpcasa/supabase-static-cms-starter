import { marked } from "marked";
import { hasSupabaseConfig, supabase } from "./supabase";

export type JournalPost = {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  body_md: string;
  bodyHtml?: string;
  post_type: "article" | "tutorial" | "note";
  topic?: string;
  read_time_minutes: number;
  published_at?: string;
  status?: "draft" | "published";
  sort_order?: number;
};

export type WorkProject = {
  id?: string;
  slug: string;
  title: string;
  client?: string;
  role?: string;
  year_label?: string;
  summary: string;
  case_study_md: string;
  bodyHtml?: string;
  tags?: string[];
  status?: "draft" | "published";
  sort_order?: number;
};

const fallbackJournalPosts: JournalPost[] = [
  {
    slug: "supabase-static-cms",
    title: "A static CMS with Astro and Supabase",
    excerpt: "Fetch published rows at build time, render static HTML, and keep runtime hosting simple.",
    body_md: `A static CMS is a good fit when content changes are editorial, not interactive.

This starter keeps content in Supabase, fetches published rows during the Astro build, and ships static HTML. If Supabase is unavailable during local development, bundled fallback content keeps the site usable.

The important security detail is that public content still uses RLS. The public roles receive select grants, and policies only expose published rows.`,
    post_type: "article",
    topic: "Supabase",
    read_time_minutes: 5,
    published_at: "2026-06-03T12:00:00.000Z",
    status: "published",
    sort_order: 1
  },
  {
    slug: "content-fallbacks",
    title: "Why fallback content helps deploy previews",
    excerpt: "Fallback content makes static builds more resilient while content migrations are being applied.",
    body_md: `Fallback content is not a replacement for a CMS. It is a safety net.

When a deploy preview runs before a content migration has reached the hosted database, fallback content lets routes and layouts stay testable. Once Supabase has rows, Supabase wins.`,
    post_type: "note",
    topic: "Builds",
    read_time_minutes: 3,
    published_at: "2026-06-02T12:00:00.000Z",
    status: "published",
    sort_order: 2
  }
];

const fallbackWorkProjects: WorkProject[] = [
  {
    slug: "starter-site",
    title: "Starter Site",
    client: "Internal",
    role: "Astro + Supabase CMS",
    year_label: "2026",
    summary: "A small static site backed by published content rows in Supabase.",
    case_study_md: "This project demonstrates build-time content fetching, Markdown rendering, and published-only public access.",
    tags: ["Astro", "Supabase", "Static CMS"],
    status: "published",
    sort_order: 1
  }
];

function sortByOrder<T extends { sort_order?: number; published_at?: string }>(items: T[]) {
  return [...items].sort((a, b) => {
    const orderDelta = (a.sort_order ?? 100) - (b.sort_order ?? 100);
    if (orderDelta !== 0) return orderDelta;
    return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
  });
}

function mergeBySlug<T extends { slug: string }>(fallback: T[], remote: T[]) {
  const bySlug = new Map<string, T>();
  for (const item of fallback) bySlug.set(item.slug, item);
  for (const item of remote) bySlug.set(item.slug, item);
  return [...bySlug.values()];
}

export async function markdownToHtml(markdown = "") {
  return marked.parse(markdown, { async: false }) as string;
}

export async function getPublishedJournalPosts(): Promise<JournalPost[]> {
  if (!hasSupabaseConfig || !supabase) return sortByOrder(fallbackJournalPosts);

  const { data, error } = await supabase
    .from("journal_posts")
    .select("*")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("sort_order", { ascending: true })
    .order("published_at", { ascending: false });

  if (error || !data?.length) {
    if (error) console.warn("Using fallback journal content:", error.message);
    return sortByOrder(fallbackJournalPosts);
  }

  return sortByOrder(mergeBySlug(fallbackJournalPosts, data as JournalPost[]));
}

export async function getJournalPostBySlug(slug: string) {
  const posts = await getPublishedJournalPosts();
  const post = posts.find((item) => item.slug === slug);
  if (!post) return undefined;
  return { ...post, bodyHtml: await markdownToHtml(post.body_md) };
}

export async function getPublishedWorkProjects(): Promise<WorkProject[]> {
  if (!hasSupabaseConfig || !supabase) return sortByOrder(fallbackWorkProjects);

  const { data, error } = await supabase
    .from("work_projects")
    .select("*")
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  if (error || !data?.length) {
    if (error) console.warn("Using fallback work content:", error.message);
    return sortByOrder(fallbackWorkProjects);
  }

  return sortByOrder(mergeBySlug(fallbackWorkProjects, data as WorkProject[]));
}

export async function getWorkProjectBySlug(slug: string) {
  const projects = await getPublishedWorkProjects();
  const project = projects.find((item) => item.slug === slug);
  if (!project) return undefined;
  return { ...project, bodyHtml: await markdownToHtml(project.case_study_md) };
}

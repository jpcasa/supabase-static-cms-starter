import { access, readFile } from "node:fs/promises";

const requiredFiles = [
  "dist/index.html",
  "dist/journal/index.html",
  "dist/journal/supabase-static-cms/index.html",
  "dist/work/index.html"
];

for (const file of requiredFiles) {
  await access(file);
}

const home = await readFile("dist/index.html", "utf8");
const journal = await readFile("dist/journal/index.html", "utf8");

if (!home.includes("Static CMS starter")) {
  throw new Error("Home page did not render expected heading.");
}

if (!journal.includes("A static CMS with Astro and Supabase")) {
  throw new Error("Journal page did not render fallback content.");
}

console.log(`Verified ${requiredFiles.length} generated static pages.`);

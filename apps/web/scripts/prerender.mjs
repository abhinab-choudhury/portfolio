#!/usr/bin/env node
/**
 * Post-build prerendering for crawlers that don't run JS (X/Twitter,
 * LinkedIn, Facebook, WhatsApp...).
 *
 * - Copies dist/index.html to /project, /blogs and every project page,
 *   rewriting title/description/canonical/OG/Twitter tags per page.
 * - Generates dist/sitemap.xml (static routes + Sanity projects).
 *
 * Project data comes from the public Sanity dataset. If Sanity is
 * unreachable (e.g. no env vars in CI), it warns and still writes a
 * sitemap with the static routes instead of failing the build.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE_URL = "https://www.abhinab.tech";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const indexPath = join(dist, "index.html");

if (!existsSync(indexPath)) {
  console.warn("[prerender] dist/index.html not found, skipping");
  process.exit(0);
}
const template = readFileSync(indexPath, "utf8");

// --- env (process env wins over .env) -------------------------------------
function loadEnv() {
  const env = { ...process.env };
  const envPath = join(root, ".env");
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !(m[1] in env)) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
  return env;
}

// --- helpers ---------------------------------------------------------------
const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function slugify(title) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "project"
  );
}
// Mirrors src/lib/project-path.ts
const projectPath = (p) =>
  `/project/${encodeURIComponent(p.slug || `${slugify(p.title)}--${p._id}`)}`;

function pageHtml({ title, description, path, image }) {
  const url = `${SITE_URL}${path}`;
  let html = template;
  const set = (attr, key, value) => {
    const re = new RegExp(
      `(<meta ${attr}="${key}" content=")[^"]*(")`,
      "i",
    );
    if (re.test(html)) html = html.replace(re, `$1${esc(value)}$2`);
  };
  html = html.replace(
    /<title>[^<]*<\/title>/i,
    `<title>${esc(title)}</title>`,
  );
  html = html.replace(
    /(<link rel="canonical" href=")[^"]*(")/i,
    `$1${esc(url)}$2`,
  );
  set("name", "description", description);
  set("property", "og:title", title);
  set("property", "og:description", description);
  set("property", "og:url", url);
  if (image) set("property", "og:image", image);
  set("name", "twitter:title", title);
  set("name", "twitter:description", description);
  if (image) set("name", "twitter:image", image);
  return html;
}

function writePage(path, opts) {
  const dir = path === "/" ? dist : join(dist, path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), pageHtml({ ...opts, path }));
}

// --- fetch projects from Sanity -------------------------------------------
async function fetchProjects() {
  const env = loadEnv();
  const projectId = env.VITE_SANITY_PROJECT_ID;
  if (!projectId || projectId === "your_project_id") {
    throw new Error("VITE_SANITY_PROJECT_ID not set");
  }
  const dataset = env.VITE_SANITY_DATASET || "production";
  const apiVersion = (env.VITE_SANITY_API_VERSION || "2024-01-01").replace(
    /^v/,
    "",
  );
  const query = `*[_type == "project" && show == true] | order(defined(order) desc, order asc, _createdAt desc) {
    _id, project_title, "slug": slug.current, description, _updatedAt }`;
  const url = `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Sanity responded ${res.status}`);
  const json = await res.json();
  return (json.result ?? []).map((p) => ({
    _id: p._id,
    title: p.project_title,
    slug: p.slug || undefined,
    description: p.description || "",
    updatedAt: p._updatedAt,
  }));
}

// --- main ------------------------------------------------------------------
const STATIC_PAGES = [
  {
    path: "/project",
    title: "Projects · Abhinab Choudhury",
    description:
      "All projects by Abhinab Choudhury — web apps, AI tools, games, and open-source experiments.",
  },
  {
    path: "/blogs",
    title: "Blogs · Abhinab Choudhury",
    description:
      "Blog posts by Abhinab Choudhury on development, open source, and building software.",
  },
];

let projects = [];
try {
  projects = await fetchProjects();
} catch (err) {
  console.warn(`[prerender] Sanity fetch failed (${err.message}); using static routes only`);
}

for (const page of STATIC_PAGES) writePage(page.path, page);

const sitemapEntries = [
  { loc: `${SITE_URL}/`, lastmod: undefined },
  ...STATIC_PAGES.map((p) => ({ loc: `${SITE_URL}${p.path}`, lastmod: undefined })),
];

for (const project of projects) {
  const path = projectPath(project);
  const title = `${project.title} · Abhinab Choudhury`;
  const description =
    project.description ||
    `${project.title} — a project by Abhinab Choudhury.`;
  writePage(path, { title, description });
  sitemapEntries.push({
    loc: `${SITE_URL}${path}`,
    lastmod: project.updatedAt?.slice(0, 10),
  });
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (e) =>
      `  <url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}</url>`,
  )
  .join("\n")}
</urlset>
`;
writeFileSync(join(dist, "sitemap.xml"), sitemap);
console.log(
  `[prerender] wrote /project, /blogs, ${projects.length} project page(s) and sitemap.xml (${sitemapEntries.length} URLs)`,
);

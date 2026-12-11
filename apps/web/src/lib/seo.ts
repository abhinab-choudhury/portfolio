import { useEffect } from "react";

export const SITE_URL = "https://www.abhinab.tech";
export const SITE_NAME = "Abhinab Choudhury";
export const DEFAULT_TITLE =
  "Abhinab Choudhury — Developer Portfolio | Projects & Blogs";
export const DEFAULT_DESCRIPTION =
  "Abhinab Choudhury is a developer building web apps and open-source tools. Explore his projects, experience, open-source contributions, and blog posts.";
const DEFAULT_IMAGE = `${SITE_URL}/og.jpg`;

export interface SeoOptions {
  title?: string;
  description?: string;
  /** Path like "/project" (canonical/og:url always absolute on the www host). */
  path?: string;
  image?: string;
  type?: "website" | "article";
  noindex?: boolean;
}

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Per-route title/description/social tags. Helps Google (which renders JS)
 * and browser tabs. Social crawlers don't run JS, so <index.html> +
 * scripts/prerender.mjs provide the static tags they read.
 */
export function useSeo({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  path = "/",
  image = DEFAULT_IMAGE,
  type = "website",
  noindex = false,
}: SeoOptions = {}) {
  useEffect(() => {
    const url = `${SITE_URL}${path === "/" ? "/" : path}`;
    document.title = title;
    setCanonical(url);
    setMeta(
      "name",
      "robots",
      noindex
        ? "noindex, follow"
        : "index, follow, max-image-preview:large, max-snippet:-1",
    );
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("property", "og:type", type);
    setMeta("property", "og:image", image);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", image);
  }, [title, description, path, image, type, noindex]);
}

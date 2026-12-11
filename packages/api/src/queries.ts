import { createClient, type SanityClient } from "@sanity/client";
import type {
  IExperience,
  IOpenSource,
  IProject,
  IRecentBlog,
  ISocialLink,
} from "./types.js";

export interface SanityConfig {
  projectId: string;
  dataset?: string;
  apiVersion?: string;
}

export function createPortfolioClient(config: SanityConfig): SanityClient {
  return createClient({
    projectId: config.projectId,
    dataset: config.dataset ?? "production",
    apiVersion: config.apiVersion ?? "2024-01-01",
    useCdn: true,
  });
}

export async function getProjects(client: SanityClient): Promise<IProject[]> {
  return client.fetch(
    `*[_type == "project" && show == true] | order(defined(order) desc, order asc, _createdAt desc) {
      _id,
      project_title,
      "slug": slug.current,
      description,
      details,
      header_icon,
      image_src,
      github_url,
      deployment_url,
      blog_url
    }`,
  );
}

export async function getSocialLinks(
  client: SanityClient,
): Promise<ISocialLink[]> {
  return client.fetch(
    `*[_type == "socialLink" && show == true] | order(_createdAt asc) {
      _id,
      name,
      url,
      logo
    }`,
  );
}

const blogFields = `_id, title, gist, link, create_at`;

export async function getRecentBlogs(
  client: SanityClient,
  limit = 2,
): Promise<IRecentBlog[]> {
  return client.fetch(
    `*[_type == "recentBlog" && show == true] | order(create_at desc)[0...$limit] {
      ${blogFields}
    }`,
    { limit },
  );
}

export async function getBlogs(client: SanityClient): Promise<IRecentBlog[]> {
  return client.fetch(
    `*[_type == "recentBlog" && show == true] | order(create_at desc) {
      ${blogFields}
    }`,
  );
}

export async function getOpenSourceContributions(
  client: SanityClient,
): Promise<IOpenSource[]> {
  return client.fetch(
    `*[_type == "openSource" && show == true && visibility != "hide" &&
      (!defined(githubId) || githubAvailable == true) &&
      (visibility == "show" || status in ["open", "in_progress"] || !defined(githubId) || githubEligible == true)]
      | order(coalesce(pinned, false) desc, coalesce(mergedAt, _createdAt) desc) {
      _id,
      org_name,
      project_name,
      org_url,
      repo_url,
      pr_title,
      description,
      pr_url,
      pinned,
      mergedAt,
      show,
      status
    }`,
  );
}

export async function getExperience(
  client: SanityClient,
): Promise<IExperience[]> {
  return client.fetch(
    `*[_type == "experience" && show == true] | order(startDate desc, _createdAt desc) {
      _id, role, company, companyUrl, location, startDate, endDate, description,
      "companyLogoUrl": companyLogo.asset->url
    }`,
  );
}

export async function getProject(
  client: SanityClient,
  path: string,
): Promise<IProject | null> {
  const legacyId = path.includes("--")
    ? path.slice(path.lastIndexOf("--") + 2)
    : path;
  return client.fetch(
    `*[_type == "project" && show == true && (slug.current == $path || _id == $legacyId)][0] {
      _id, project_title, description, header_icon, github_url, deployment_url, blog_url,
      "slug": slug.current, details, image_src
    }`,
    { path, legacyId },
  );
}

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createPortfolioClient,
  getExperience,
  getOpenSourceContributions,
  getProjects,
  getRecentBlogs,
  getSocialLinks,
} from "@repo/api";
import { fallbackContent } from "./fallback";
import type { PortfolioContent } from "./types";

function webEnvFallback(): {
  projectId?: string;
  dataset?: string;
  apiVersion?: string;
} {
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    const webEnvPath = join(here, "..", "..", "..", "web", ".env");
    if (!existsSync(webEnvPath)) return {};
    const values = new Map<string, string>();
    for (const line of readFileSync(webEnvPath, "utf8").split("\n")) {
      const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (match)
        values.set(match[1]!, match[2]!.trim().replace(/^["']|["']$/g, ""));
    }
    return {
      projectId: values.get("VITE_SANITY_PROJECT_ID") || undefined,
      dataset: values.get("VITE_SANITY_DATASET") || undefined,
      apiVersion: values.get("VITE_SANITY_API_VERSION") || undefined,
    };
  } catch {
    return {};
  }
}

export async function loadContent(
  env: NodeJS.ProcessEnv = process.env,
): Promise<PortfolioContent> {
  const fromWeb = !env.SANITY_PROJECT_ID ? webEnvFallback() : {};
  const projectId = env.SANITY_PROJECT_ID || fromWeb.projectId;
  const dataset = env.SANITY_DATASET || fromWeb.dataset || "production";
  const apiVersion =
    env.SANITY_API_VERSION || fromWeb.apiVersion || "2024-01-01";
  if (!projectId) {
    console.error(
      "[tui] SANITY_PROJECT_ID not set — using bundled fallback content",
    );
    return fallbackContent;
  }
  try {
    const client = createPortfolioClient({ projectId, dataset, apiVersion });
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error("Sanity fetch timed out after 10s")),
        10_000,
      ),
    );
    const [projects, experience, blogs, socials, openSource] =
      (await Promise.race([
        Promise.all([
          getProjects(client),
          getExperience(client),
          getRecentBlogs(client, 20),
          getSocialLinks(client),
          getOpenSourceContributions(client),
        ]),
        timeout,
      ])) as [
        PortfolioContent["projects"],
        PortfolioContent["experience"],
        PortfolioContent["blogs"],
        PortfolioContent["socials"],
        PortfolioContent["openSource"],
      ];
    return { projects, experience, blogs, socials, openSource };
  } catch (err) {
    console.error("[tui] Sanity load failed, using fallback:", err);
    return fallbackContent;
  }
}

import type { PortfolioContent } from "../content/types";
import type { Model } from "../tui/model";

const monthYear = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const blogDate = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatMonthYear(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : monthYear.format(d);
}

export function formatBlogDate(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : blogDate.format(d);
}

export function prStatusLabel(status: string): string {
  return status === "in_progress"
    ? "WIP"
    : status === "merged"
      ? "Merged"
      : status === "open"
        ? "Open"
        : "Closed";
}

export interface Row {
  title: string;
  detail: string[];
  link?: string;
}

export function rowsFor(
  model: Model,
  content: PortfolioContent,
): { title: string; rows: Row[] } {
  switch (model.screen) {
    case "opensource":
      return {
        title: "Open Source",
        rows: content.openSource.map((c) => ({
          title: `${c.pinned ? "Featured · " : ""}${c.pr_title}`,
          link: c.pr_url,
          detail: [
            `**${c.project_name}**${c.org_name ? ` · ${c.org_name}` : ""} — ${prStatusLabel(c.status)}`,
            ...(c.description ? [c.description] : []),
            `PR: ${c.pr_url}`,
            ...(c.repo_url ? [`Repo: ${c.repo_url}`] : []),
          ],
        })),
      };
    case "projects":
      return {
        title: "Projects",
        rows: content.projects.map((p, i) => {
          const body = `${p.description}\n${p.details ?? ""}`;
          return {
            title: `${String(i + 1).padStart(2, "0")} · ${p.project_title}`,
            link: p.github_url ?? p.deployment_url ?? p.blog_url,
            detail: [
              p.description,
              ...(p.details ? [p.details] : []),
              ...(p.github_url && !body.includes(p.github_url)
                ? [`GitHub: ${p.github_url}`]
                : []),
              ...(p.deployment_url && !body.includes(p.deployment_url)
                ? [`Live project: ${p.deployment_url}`]
                : []),
              ...(p.blog_url && !body.includes(p.blog_url)
                ? [`Blog: ${p.blog_url}`]
                : []),
            ],
          };
        }),
      };
    case "experience":
      return {
        title: "Experience",
        rows: content.experience.map((e) => ({
          title: e.role,
          link: e.companyUrl,
          detail: [
            `**${e.company}**${e.location ? ` · ${e.location}` : ""}`,
            `${formatMonthYear(e.startDate)} — ${e.endDate ? formatMonthYear(e.endDate) : "Present"}`,
            ...(e.description ? [e.description] : []),
          ],
        })),
      };
    case "blog":
      return {
        title: "Recent Blog",
        rows: content.blogs.map((b) => ({
          title: b.title,
          link: b.link,
          detail: [b.gist, formatBlogDate(b.create_at), `Read More: ${b.link}`],
        })),
      };
    default:
      return {
        title: "",
        rows: content.socials.map((item) => ({
          title: item.name,
          detail: [item.url],
          link: item.url,
        })),
      };
  }
}

import type { PortfolioContent } from "./types";

export const fallbackContent: PortfolioContent = {
  projects: [
    {
      _id: "fallback-1",
      project_title: "Example Project",
      description:
        "Placeholder shown because Sanity is not configured for the TUI yet. Set SANITY_PROJECT_ID / SANITY_DATASET (see .env.example) to load your real projects from apps/web's Sanity dataset.",
      header_icon: "code",
      github_url: "https://github.com/abhinab-choudhury",
    },
  ],
  experience: [
    {
      _id: "fallback-exp-1",
      role: "Software Engineer",
      company: "Your Company",
      startDate: "2024-01-01",
      description: "Placeholder experience entry.",
    },
  ],
  blogs: [],
  socials: [
    {
      _id: "fallback-social-1",
      name: "GitHub",
      url: "https://github.com/abhinab-choudhury",
      logo: "github",
    },
  ],
  openSource: [],
};

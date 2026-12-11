export interface IProject {
  _id: string;
  slug?: string;
  details?: string;
  project_title: string;
  description: string;
  header_icon: string;
  image_src?: string;
  github_url?: string;
  deployment_url?: string;
  blog_url?: string;
}

export interface ISocialLink {
  _id: string;
  name: string;
  url: string;
  logo: string;
}

export interface IRecentBlog {
  _id: string;
  title: string;
  gist: string;
  link: string;
  create_at: string;
}

export interface IOpenSource {
  _id: string;
  org_name?: string;
  project_name: string;
  org_url?: string;
  repo_url?: string;
  pr_title: string;
  description?: string;
  pr_url: string;
  status: "merged" | "open" | "in_progress" | "closed";
  show: boolean;
  pinned?: boolean;
  mergedAt?: string;
}

export interface IExperience {
  _id: string;
  role: string;
  company: string;
  companyLogoUrl?: string;
  companyUrl?: string;
  location?: string;
  startDate: string;
  endDate?: string;
  description?: string;
}

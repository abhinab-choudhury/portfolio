
export interface TuiProject {
  _id: string
  project_title: string
  description: string
  details?: string
  header_icon?: string
  github_url?: string
  deployment_url?: string
  blog_url?: string
}

export interface TuiExperience {
  _id: string
  role: string
  company: string
  companyUrl?: string
  location?: string
  startDate: string
  endDate?: string
  description?: string
}

export interface TuiBlog {
  _id: string
  title: string
  gist: string
  link: string
  create_at: string
}

export interface TuiSocial {
  _id: string
  name: string
  url: string
}

export interface TuiOpenSource {
  _id: string
  org_name?: string
  project_name: string
  org_url?: string
  repo_url?: string
  pr_title: string
  description?: string
  pr_url: string
  status: 'merged' | 'open' | 'in_progress' | 'closed'
  show: boolean
  pinned?: boolean
  mergedAt?: string
}

export interface PortfolioContent {
  projects: TuiProject[]
  experience: TuiExperience[]
  blogs: TuiBlog[]
  socials: TuiSocial[]
  openSource: TuiOpenSource[]
}

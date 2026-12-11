import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@sanity/client'
import { fallbackContent } from './fallback.js'
import type { PortfolioContent } from './types.js'

const PROJECTS = `*[_type == "project" && show == true]
  | order(defined(order) desc, order asc, _createdAt desc) {
    _id, project_title, description, details, header_icon, github_url, deployment_url, blog_url
  }`

const EXPERIENCE = `*[_type == "experience" && show == true] | order(startDate desc, _createdAt desc) {
  _id, role, company, companyUrl, location, startDate, endDate, description
}`

const BLOGS = `*[_type == "recentBlog" && show == true] | order(create_at desc)[0...20] {
  _id, title, gist, link, create_at
}`

const SOCIALS = `*[_type == "socialLink" && show == true] | order(_createdAt asc) {
  _id, name, url
}`

const OPEN_SOURCE = `*[_type == "openSource" && show == true && visibility != "hide" &&
  (!defined(githubId) || githubAvailable == true) &&
  (visibility == "show" || !defined(githubId) || githubEligible == true)]
  | order(coalesce(pinned, false) desc, coalesce(mergedAt, _createdAt) desc) {
  _id, org_name, project_name, org_url, repo_url, pr_title, description,
  pr_url, pinned, mergedAt, show, status
}`

function webEnvFallback(): { projectId?: string; dataset?: string; apiVersion?: string } {
  try {
    const here = dirname(fileURLToPath(import.meta.url))
    const webEnvPath = join(here, '..', '..', '..', 'web', '.env')
    if (!existsSync(webEnvPath)) return {}
    const values = new Map<string, string>()
    for (const line of readFileSync(webEnvPath, 'utf8').split('\n')) {
      const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)
      if (match) values.set(match[1]!, match[2]!.trim().replace(/^["']|["']$/g, ''))
    }
    return {
      projectId: values.get('VITE_SANITY_PROJECT_ID') || undefined,
      dataset: values.get('VITE_SANITY_DATASET') || undefined,
      apiVersion: values.get('VITE_SANITY_API_VERSION') || undefined,
    }
  } catch {
    return {}
  }
}

export async function loadContent(env: NodeJS.ProcessEnv = process.env): Promise<PortfolioContent> {
  const fromWeb = !env.SANITY_PROJECT_ID ? webEnvFallback() : {}
  const projectId = env.SANITY_PROJECT_ID || fromWeb.projectId
  const dataset = env.SANITY_DATASET || fromWeb.dataset || 'production'
  const apiVersion = env.SANITY_API_VERSION || fromWeb.apiVersion || '2024-01-01'
  if (!projectId) {
    console.error('[tui] SANITY_PROJECT_ID not set — using bundled fallback content')
    return fallbackContent
  }
  try {
    const client = createClient({ projectId, dataset, apiVersion, useCdn: true })
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Sanity fetch timed out after 10s')), 10_000),
    )
    const [projects, experience, blogs, socials, openSource] = await Promise.race([
      Promise.all([
        client.fetch(PROJECTS),
        client.fetch(EXPERIENCE),
        client.fetch(BLOGS),
        client.fetch(SOCIALS),
        client.fetch(OPEN_SOURCE),
      ]),
      timeout,
    ]) as [PortfolioContent['projects'], PortfolioContent['experience'], PortfolioContent['blogs'], PortfolioContent['socials'], PortfolioContent['openSource']]
    return { projects, experience, blogs, socials, openSource }
  } catch (err) {
    console.error('[tui] Sanity load failed, using fallback:', err)
    return fallbackContent
  }
}

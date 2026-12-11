import * as api from "@repo/api";
import { sanityClient } from "./sanity";

export type {
  IExperience,
  IOpenSource,
  IProject,
  IRecentBlog,
  ISocialLink,
} from "@repo/api";

export const getProjects = () => api.getProjects(sanityClient);
export const getSocialLinks = () => api.getSocialLinks(sanityClient);
export const getRecentBlogs = (limit = 2) =>
  api.getRecentBlogs(sanityClient, limit);
export const getBlogs = () => api.getBlogs(sanityClient);
export const getOpenSourceContributions = () =>
  api.getOpenSourceContributions(sanityClient);
export const getExperience = () => api.getExperience(sanityClient);
export const getProject = (path: string) => api.getProject(sanityClient, path);

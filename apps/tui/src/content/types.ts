import type {
  IExperience,
  IOpenSource,
  IProject,
  IRecentBlog,
  ISocialLink,
} from "@repo/api";

export type TuiProject = IProject;
export type TuiExperience = IExperience;
export type TuiBlog = IRecentBlog;
export type TuiSocial = ISocialLink;
export type TuiOpenSource = IOpenSource;

export interface PortfolioContent {
  projects: IProject[];
  experience: IExperience[];
  blogs: IRecentBlog[];
  socials: ISocialLink[];
  openSource: IOpenSource[];
}

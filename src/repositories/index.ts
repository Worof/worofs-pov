/** Composition root: the only file that knows where the content really lives. */
import issuesJson from "@/content/issues.json";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import type { Issue } from "@/domain/issue";
import type { IssueReader, ProfileReader, ProjectFinder, ProjectReader } from "./contracts";
import { StaticIssues } from "./static-issues";
import { StaticProjects } from "./static-projects";

export const projectRepository: ProjectReader & ProjectFinder = new StaticProjects(projects);
export const issueRepository: IssueReader = new StaticIssues(issuesJson as Issue[]);
export const profileRepository: ProfileReader = { get: async () => profile };

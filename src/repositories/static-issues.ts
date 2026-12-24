import type { Issue } from "@/domain/issue";
import type { IssueReader } from "./contracts";

export class StaticIssues implements IssueReader {
  private readonly issues: readonly Issue[];

  constructor(issues: readonly Issue[]) {
    this.issues = [...issues].sort((a, b) => b.number - a.number);
  }

  async all() {
    return this.issues;
  }

  async bySlug(slug: string) {
    return this.issues.find((i) => i.slug === slug) ?? null;
  }
}

import { z } from "zod";
import { callGitHubMcp } from "../mcp/github-client";
import { issueListSchema } from "../github/feedback";

export const scopeSchema = issueListSchema.pick({state:true, labels:true, since:true, sort:true, direction:true}).extend({
  issueLimit:z.number().int().min(1).max(6),
  commentsPerIssue:z.number().int().min(0).max(2),
}).strict();
export type Scope = z.infer<typeof scopeSchema>;
export type Evidence = {id:string; issue:number; source:string; text:string; truncated:boolean};
export type Sample = {repository:string; fetchedAt:string; scope:Scope; scanned:number; excludedPRs:number; more:boolean; rows:Evidence[]};

type Issue = {evidenceId:string; number:number; sourceUrl:string; title:string; body:string; bodyTruncated:boolean; labels:{name:string}[]; commentCount:number};
type Comment = {evidenceId:string; sourceUrl:string; body:string; bodyTruncated:boolean};

export async function collectSample(repository:string, scope:Scope, signal:AbortSignal):Promise<Sample> {
  const [owner,repo] = repository.split("/");
  const {issueLimit,commentsPerIssue,...filters} = scope;
  const result = await callGitHubMcp("github_list_issues", {owner,repo,...filters,perPage:20,maxPages:1}, {signal});
  const issues = result.issues as Issue[];
  const rows:Evidence[] = [];
  for (const issue of issues.slice(0,issueLimit)) {
    rows.push({id:issue.evidenceId,issue:issue.number,source:issue.sourceUrl,
      text:[issue.title,issue.labels.map(label=>label.name).join(", "),issue.body.slice(0,1200)].filter(Boolean).join("\n"),
      truncated:issue.bodyTruncated || issue.body.length>1200});
    if (!issue.commentCount || !commentsPerIssue) continue;
    const page = await callGitHubMcp("github_list_issue_comments",{owner,repo,issueNumber:issue.number,perPage:commentsPerIssue,since:scope.since},{signal});
    for (const comment of page.comments as Comment[]) {
      rows.push({id:comment.evidenceId,issue:issue.number,source:comment.sourceUrl,text:comment.body.slice(0,800),
        truncated:comment.bodyTruncated || comment.body.length>800});
    }
  }
  return {repository,fetchedAt:String(result.fetchedAt),scope,scanned:Number(result.scannedItems),excludedPRs:Number(result.excludedPullRequests),
    more:issues.length>issueLimit || Boolean((result.pagination as {hasMore:boolean}).hasMore),rows};
}

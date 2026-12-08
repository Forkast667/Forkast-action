// Keeps exactly one Forkast comment on the pull request.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** GitHub rejects longer comment bodies. */
const MAX_BODY = 65536;

export function marker(id) {
  return `<!-- forkast-report:${id.replace(/[^\w.-]/g, "_")} -->`;
}

export function commentBody(id, markdown) {
  const head = `${marker(id)}\n`;
  const note = "\n\n_Report truncated. See the uploaded artifact._\n";
  if (head.length + markdown.length <= MAX_BODY) return head + markdown;
  return head + markdown.slice(0, MAX_BODY - head.length - note.length) + note;
}

/**
 * Creates the comment, or updates the one carrying the marker. Only comments by
 * a bot are updated, so a user quoting the marker cannot capture the report.
 * @param {{api: string, repository?: string, issue: number, token?: string,
 *   id: string, markdown: string, request?: Function}} options
 */
export async function upsertComment({ api, repository, issue, token, id, markdown, request = fetch }) {
  const call = async (method, path, body) => {
    const response = await request(`${api}/repos/${repository}${path}`, {
      method,
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token}`,
        "user-agent": "forkast-action",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      const error = new Error(`GitHub ${method} ${path}: HTTP ${response.status}`);
      throw Object.assign(error, { status: response.status });
    }
    return response.json();
  };

  const body = commentBody(id, markdown);
  const tag = marker(id);
  for (let page = 1; ; page += 1) {
    const comments = await call("GET", `/issues/${issue}/comments?per_page=100&page=${page}`);
    const mine = comments.find((c) => c.user?.type === "Bot" && c.body?.startsWith(tag));
    if (mine) {
      await call("PATCH", `/issues/comments/${mine.id}`, { body });
      return "updated";
    }
    if (comments.length < 100) break;
  }
  await call("POST", `/issues/${issue}/comments`, { body });
  return "created";
}

async function main() {
  const env = process.env;
  const event = env.GITHUB_EVENT_PATH
    ? JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"))
    : {};
  const issue = event.pull_request?.number;
  if (!issue) {
    console.log("Not a pull request event; skipping the comment.");
    return;
  }
  try {
    const result = await upsertComment({
      api: env.GITHUB_API_URL ?? "https://api.github.com",
      repository: env.GITHUB_REPOSITORY,
      issue,
      token: env.GITHUB_TOKEN,
      id: env.FORKAST_COMMENT_ID || "default",
      markdown: readFileSync(env.FORKAST_MARKDOWN, "utf8"),
    });
    console.log(`Comment ${result}.`);
  } catch (error) {
    // Pull requests from forks get a read-only token: warn instead of failing.
    if (error.status !== 403 && error.status !== 404) throw error;
    console.log(`::warning::could not comment (${error.message}). Grant pull-requests: write.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

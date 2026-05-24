import { promises as fs } from "fs";
import path from "path";

export type LinkItem = {
  id: string;
  label: string;
  sublabel?: string;
  href: string;
};

const LINKS_FILE_REL = "src/data/links.json";

/** Read the current link list from disk (used by Server Components). */
export async function readLinks(): Promise<LinkItem[]> {
  const filePath = path.join(process.cwd(), LINKS_FILE_REL);
  const content = await fs.readFile(filePath, "utf-8");
  const json = JSON.parse(content) as { links: LinkItem[] };
  return Array.isArray(json.links) ? json.links : [];
}

/** Update the link list on GitHub. Commits a new version of the JSON file
 *  to the default branch. Vercel will then auto-rebuild and the public
 *  linktree picks up the change within ~30 seconds. */
export async function writeLinksToGitHub(
  links: LinkItem[],
  meta: { actor: string }
): Promise<{ ok: true; sha: string } | { ok: false; error: string }> {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER ?? "visionbase-usc";
  const repo = process.env.GITHUB_REPO ?? "linktree";
  const branch = process.env.GITHUB_BRANCH ?? "main";

  if (!token) {
    return {
      ok: false,
      error: "GITHUB_TOKEN is not set. See README for setup.",
    };
  }

  const apiPath = `/repos/${owner}/${repo}/contents/${LINKS_FILE_REL}`;
  const base = "https://api.github.com";
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  // 1) Fetch current file SHA (GitHub requires the prior SHA for updates).
  const getRes = await fetch(`${base}${apiPath}?ref=${branch}`, {
    headers,
    cache: "no-store",
  });
  if (!getRes.ok) {
    return {
      ok: false,
      error: `Failed to read current file (status ${getRes.status})`,
    };
  }
  const current = (await getRes.json()) as { sha?: string };
  if (!current.sha) {
    return { ok: false, error: "Current file SHA missing from API response" };
  }

  // 2) Build new content.
  const nextJson = JSON.stringify({ links }, null, 2) + "\n";
  const nextContent = Buffer.from(nextJson, "utf-8").toString("base64");

  // 3) PUT the updated content.
  const putRes = await fetch(`${base}${apiPath}`, {
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: `Update links (${meta.actor})`,
      content: nextContent,
      sha: current.sha,
      branch,
    }),
  });
  if (!putRes.ok) {
    const detail = await putRes.text();
    return {
      ok: false,
      error: `Failed to commit (status ${putRes.status}): ${detail.slice(0, 200)}`,
    };
  }
  const putJson = (await putRes.json()) as { content?: { sha?: string } };
  return { ok: true, sha: putJson.content?.sha ?? "" };
}

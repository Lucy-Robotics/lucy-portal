import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { renderComment, SCREENSHOT_NAME, upsertComment } from "./comment.mjs";
import { createClient } from "./github.mjs";
import { publishFiles } from "./release.mjs";

const { GITHUB_REPOSITORY: repo, GH_TOKEN, PR_NUMBER: pr, HEAD_SHA: sha } = process.env;
const [directory] = process.argv.slice(2);

const entries = await readdir(directory, { withFileTypes: true });
const names = entries.filter((entry) => entry.isFile() && SCREENSHOT_NAME.test(entry.name)).map((entry) => entry.name);
if (names.length === 0) throw new Error(`No screenshot in ${directory}`);
const files = await Promise.all(
    names.map(async (name) => ({ name, bytes: await readFile(path.join(directory, name)) })),
);

const client = createClient(GH_TOKEN);
const published = await publishFiles({ client, repo, pr, sha, files });
await upsertComment({ client, repo, pr, body: renderComment(sha, published) });

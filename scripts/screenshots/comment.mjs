const MARKER = "<!-- lucy-portal-screenshots -->";
const VIEWPORTS = ["desktop", "phone"];

export const SCREENSHOT_NAME = new RegExp(`^(${VIEWPORTS.join("|")})-([a-z0-9-]+)\\.png$`);

export function renderComment(sha, published) {
    const pages = new Map();
    for (const { name, url } of published) {
        const [, viewport, page] = SCREENSHOT_NAME.exec(name);
        pages.set(page, { ...pages.get(page), [viewport]: url });
    }
    const cell = (url, alt) => (url ? `<a href="${url}"><img src="${url}" alt="${alt}" width="260"></a>` : "");
    const sections = [...pages.keys()].sort().map((page) => {
        const cells = VIEWPORTS.map((viewport) => cell(pages.get(page)[viewport], `${viewport} ${page}`));
        return `<details><summary>${page}</summary>\n\n| ${VIEWPORTS.join(" | ")} |\n| --- | --- |\n| ${cells.join(" | ")} |\n\n</details>`;
    });
    return [MARKER, "## Screenshots", `Commit \`${sha.slice(0, 7)}\``, ...sections].join("\n\n");
}

export async function upsertComment({ client, repo, pr, body }) {
    const comments = await client.list(`/repos/${repo}/issues/${pr}/comments`);
    const previous = comments.find(
        (comment) => comment.user?.login === "github-actions[bot]" && comment.body?.startsWith(MARKER),
    );
    const payload = { body: JSON.stringify({ body }) };
    if (previous) return client.request("PATCH", `/repos/${repo}/issues/comments/${previous.id}`, payload);
    return client.request("POST", `/repos/${repo}/issues/${pr}/comments`, payload);
}

import assert from "node:assert/strict";
import test from "node:test";

import { renderComment, SCREENSHOT_NAME, upsertComment } from "./comment.mjs";
import { createClient } from "./github.mjs";
import { publishFiles } from "./release.mjs";

function fakeClient({ assets = [], comments = [], release = { id: 7 } } = {}) {
    const calls = [];
    return {
        calls,
        list: async (url) => (url.endsWith("/assets") ? assets : comments),
        request: async (method, url) => {
            calls.push(`${method} ${url}`);
            if (method === "GET" && !release) throw Object.assign(new Error("missing"), { status: 404 });
            if (url.endsWith("/releases")) return { id: 9 };
            return { ...release, browser_download_url: `https://example.test/${url.split("name=")[1]}` };
        },
    };
}

const now = Date.parse("2026-06-01T00:00:00Z");
const files = [{ name: "desktop-home.png", bytes: Buffer.from("png") }];

test("publishFiles replaces this PR's assets and prunes old ones only", async () => {
    const client = fakeClient({
        assets: [
            { id: 1, name: "pr-4-aaaaaaa-desktop-home.png", created_at: "2026-05-31T00:00:00Z" },
            { id: 2, name: "pr-42-aaaaaaa-desktop-home.png", created_at: "2026-05-31T00:00:00Z" },
            { id: 3, name: "pr-5-aaaaaaa-desktop-home.png", created_at: "2026-01-01T00:00:00Z" },
        ],
    });
    const published = await publishFiles({ client, repo: "o/r", pr: "4", sha: "bbbbbbbcc", files, now });
    assert.deepEqual(
        client.calls.filter((call) => call.startsWith("DELETE")),
        ["DELETE /repos/o/r/releases/assets/1", "DELETE /repos/o/r/releases/assets/3"],
    );
    assert.equal(published[0].url, "https://example.test/pr-4-bbbbbbb-desktop-home.png");
});

test("publishFiles creates the release when it is missing", async () => {
    const client = fakeClient({ release: null });
    await publishFiles({ client, repo: "o/r", pr: "4", sha: "bbbbbbb", files, now });
    assert.ok(client.calls.includes("POST /repos/o/r/releases"));
});

test("renderComment pairs the viewports of a page", () => {
    const body = renderComment("abcdef012", [
        { name: "phone-home.png", url: "https://p" },
        { name: "desktop-home.png", url: "https://d" },
    ]);
    assert.match(body, /Commit `abcdef0`/);
    assert.match(body, /src="https:\/\/d".*src="https:\/\/p"/);
    assert.equal(body.match(/<details>/g).length, 1);
});

test("SCREENSHOT_NAME rejects unexpected files", () => {
    assert.ok(SCREENSHOT_NAME.test("phone-blog-1.png"));
    assert.ok(!SCREENSHOT_NAME.test("phone-<x>.png"));
});

test("upsertComment only edits its own earlier comment", async () => {
    const marked = "<!-- lucy-portal-screenshots -->";
    const client = fakeClient({
        comments: [
            { id: 1, user: { login: "someone" }, body: marked },
            { id: 2, user: { login: "github-actions[bot]" }, body: marked },
        ],
    });
    await upsertComment({ client, repo: "o/r", pr: "4", body: marked });
    assert.deepEqual(client.calls, ["PATCH /repos/o/r/issues/comments/2"]);
});

test("createClient follows pages and reports failures with their status", async () => {
    const pages = [Array(100).fill(0), [1]];
    const client = createClient("t", async () => Response.json(pages.shift()));
    assert.equal((await client.list("/items")).length, 101);
    const failing = createClient("t", async () => new Response("no", { status: 403 }));
    await assert.rejects(failing.request("GET", "/items"), { status: 403 });
});

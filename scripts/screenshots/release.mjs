const TAG = "ci-screenshots";
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const UPLOADS = "https://uploads.github.com";

async function ensureRelease(client, repo) {
    try {
        return await client.request("GET", `/repos/${repo}/releases/tags/${TAG}`);
    } catch (error) {
        if (error.status !== 404) throw error;
        const body = JSON.stringify({ tag_name: TAG, name: "CI screenshots", prerelease: true });
        return client.request("POST", `/repos/${repo}/releases`, { body });
    }
}

const isOutdated = (asset, pr, now) =>
    asset.name.startsWith(`pr-${pr}-`) || now - Date.parse(asset.created_at) > RETENTION_MS;

export async function publishFiles({ client, repo, pr, sha, files, now = Date.now() }) {
    const release = await ensureRelease(client, repo);
    const assets = await client.list(`/repos/${repo}/releases/${release.id}/assets`);
    for (const asset of assets.filter((item) => isOutdated(item, pr, now))) {
        await client.request("DELETE", `/repos/${repo}/releases/assets/${asset.id}`);
    }
    const published = [];
    for (const { name, bytes } of files) {
        const assetName = `pr-${pr}-${sha.slice(0, 7)}-${name}`;
        const url = `${UPLOADS}/repos/${repo}/releases/${release.id}/assets?name=${assetName}`;
        const asset = await client.request("POST", url, { body: bytes, type: "image/png" });
        published.push({ name, url: asset.browser_download_url });
    }
    return published;
}

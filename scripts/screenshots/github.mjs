const API = "https://api.github.com";
const PAGE_SIZE = 100;

export function createClient(token, fetchImpl = fetch) {
    async function request(method, url, { body, type = "application/json" } = {}) {
        const response = await fetchImpl(new URL(url, API), {
            method,
            headers: {
                authorization: `Bearer ${token}`,
                accept: "application/vnd.github+json",
                ...(body ? { "content-type": type } : {}),
            },
            body,
        });
        if (!response.ok) {
            const error = new Error(`${method} ${url}: ${response.status} ${await response.text()}`);
            error.status = response.status;
            throw error;
        }
        return response.status === 204 ? null : response.json();
    }

    async function list(url, page = 1) {
        const items = await request("GET", `${url}?per_page=${PAGE_SIZE}&page=${page}`);
        return items.length < PAGE_SIZE ? items : [...items, ...(await list(url, page + 1))];
    }

    return { request, list };
}

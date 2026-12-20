import type { Page } from "@playwright/test";

export async function openPage(page: Page, route: string) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page
        .locator(".robot-showcase__status", { hasText: "Loading" })
        .waitFor({ state: "detached", timeout: 30_000 });
}

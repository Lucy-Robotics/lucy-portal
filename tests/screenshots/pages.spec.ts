import { test } from "@playwright/test";
import { mockBackend } from "../a11y/fixtures.ts";
import { openPage } from "../openPage.ts";
import { ROUTES } from "../routes.ts";
import { screenshotFile } from "./fileName.ts";

for (const route of ROUTES) {
    test(`screenshot of ${route}`, async ({ page }, testInfo) => {
        await mockBackend(page);
        await openPage(page, route);
        await page.screenshot({ path: `screenshots/${screenshotFile(testInfo.project.name, route)}`, fullPage: true });
    });
}

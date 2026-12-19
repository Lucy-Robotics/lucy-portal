import { defineConfig } from "@playwright/test";
import base from "./playwright.a11y.config.ts";

export default defineConfig({
    ...base,
    testDir: "tests/screenshots",
    reporter: "list",
    use: { ...base.use, contextOptions: { reducedMotion: "reduce" } },
});

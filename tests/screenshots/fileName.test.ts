import assert from "node:assert/strict";
import test from "node:test";

import { SCREENSHOT_NAME } from "../../scripts/screenshots/comment.mjs";
import { ROUTES } from "../routes.ts";
import { screenshotFile } from "./fileName.ts";

test("every route gets its own publishable file name", () => {
    const names = ROUTES.map((route) => screenshotFile("desktop", route));
    assert.equal(new Set(names).size, ROUTES.length);
    assert.ok(names.every((name) => SCREENSHOT_NAME.test(name)));
    assert.equal(screenshotFile("phone", "/blog/1"), "phone-blog-1.png");
});

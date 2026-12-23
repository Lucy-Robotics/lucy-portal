/// <reference lib="dom" />
import { expect, test, type Page } from "@playwright/test";

type Pick = { progress: number; goal: number; holding: boolean };
type State = {
    enter: number;
    view: number;
    perch: number | null;
    greeting: boolean;
    heroTarget: "hero" | "header" | null;
    logoOut: "hero" | "header" | null;
    plans: Record<string, {
        reachable: boolean; flies: boolean; phase: string; pick: Pick;
        misses: Record<"grasp" | "approach" | "carry", number>;
    }>;
    box: Pick;
    waving: boolean;
    so101: { left: number; right: number; top: number; bottom: number };
    heroRect: { left: number; top: number; width: number; height: number };
    drawRect: { left: number; top: number; width: number; height: number };
    drawn: boolean;
    inmoov: { left: number; right: number; top: number; bottom: number } | null;
    boxLogo: { x: number; y: number } | null;
    heroLogoVisible: boolean | null;
    headerLogoVisible: boolean | null;
    animating: boolean;
};

type Hook = { ready: true; hitTest(x: number, y: number): string | null; state(): State; knock(): void };

const state = (page: Page) => page.evaluate(() => (window as unknown as { __robotPage: Hook }).__robotPage.state());

/* Until nothing moves, the relayout timer included. */
async function settle(page: Page) {
    await page.waitForTimeout(250);
    await page.waitForFunction(() => {
        const s = (window as unknown as { __robotPage: Hook }).__robotPage.state();
        return !s.animating;
    }, null, { timeout: 20_000, polling: 100 });
    return state(page);
}

async function open(page: Page) {
    await page.goto("/");
    // The tests scroll to spots between screens, which the page's scroll snapping would move off.
    await page.addStyleTag({ content: "html { scroll-snap-type: none !important; }" });
    await page.waitForFunction(() => {
        const s = (window as unknown as { __robotPage?: Hook }).__robotPage?.state();
        return s && Object.keys(s.plans).length > 0;
    }, null, { timeout: 30_000 });
    return settle(page);
}

/* The logo the arm goes for: the hero's on wide screens, the header's on phones. */
const target = (s: State) => (s.plans.hero ? "hero" : "header");

function expectLogosConsistent(s: State) {
    const holding = s.box.holding || Object.values(s.plans).some((plan) => plan.pick.holding);
    expect(s.logoOut !== null, "a logo is out only while a pick holds it").toBe(holding);
    if (s.heroLogoVisible !== null) expect(s.heroLogoVisible).toBe(s.logoOut !== "hero");
    if (s.headerLogoVisible !== null) expect(s.headerLogoVisible).toBe(s.logoOut !== "header");
}

async function pointOnArm(page: Page) {
    // hitTest has slop, so take the whole-pixel point (clicks land on whole pixels) deepest inside the arm.
    const point = await page.evaluate(() => {
        const robots = (window as unknown as { __robotPage: Hook }).__robotPage;
        const r = robots.state().so101;
        const hits = (x: number, y: number) => robots.hitTest(x, y) === "so101";
        let best: { x: number; y: number } | null = null;
        let bestDepth = 0;
        for (let y = Math.ceil(Math.max(r.top, 0)); y < Math.min(r.bottom, innerHeight); y += 8) {
            for (let x = Math.ceil(Math.max(r.left, 0)); x < Math.min(r.right, innerWidth); x += 8) {
                if (!hits(x, y)) continue;
                let depth = 0;
                for (let dy = -24; dy <= 24; dy += 12) for (let dx = -24; dx <= 24; dx += 12) if (hits(x + dx, y + dy)) depth++;
                if (depth > bestDepth) {
                    best = { x, y };
                    bestDepth = depth;
                }
            }
        }
        return best;
    });
    expect(point, "a point on the arm").not.toBeNull();
    return point!;
}

async function clickArm(page: Page) {
    const { x, y } = await pointOnArm(page);
    await page.mouse.click(x, y);
}

async function scrollToBox(page: Page) {
    for (let y = 0; y < 5000; y += 40) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(20);
        if ((await state(page)).enter >= 1) return;
    }
    throw new Error("never reached the box");
}

async function scrollToTop(page: Page) {
    await page.evaluate(() => window.scrollTo(0, 0));
}

test.describe.configure({ timeout: 90_000 });

test("every plan is in reach", async ({ page }) => {
    const s = await open(page);
    expect(Object.keys(s.plans).length).toBeGreaterThan(0);
    for (const [name, plan] of Object.entries(s.plans)) {
        expect(plan.reachable, name).toBe(true);
        for (const pose of ["grasp", "approach", "carry"] as const) {
            expect(plan.misses[pose], `${name} ${pose} (m)`).toBeLessThan(0.006);
        }
    }
    expectLogosConsistent(s);
});

test("the arm takes the logo and gives it back", async ({ page }) => {
    const start = await open(page);
    const logo = target(start);
    await clickArm(page);
    let s = await settle(page);
    expect(s.logoOut).toBe(logo);
    expect(s.plans[logo].pick.holding).toBe(true);
    expectLogosConsistent(s);

    await clickArm(page);
    s = await settle(page);
    expect(s.logoOut).toBeNull();
    expect(s.plans[logo].pick.progress).toBe(0);
    expectLogosConsistent(s);
});

test("clicking the header logo makes the arm catch it", async ({ page }) => {
    const start = await open(page);
    test.skip(!start.plans.header?.flies, "the header logo is in reach here, no catch");
    const headerLogo = page.locator(".header__brand .logo__mark");
    await headerLogo.click();
    let s = await settle(page);
    expect(s.plans.header.phase).toBe("held");
    expect(s.logoOut).toBe("header");
    expect(new URL(page.url()).pathname).toBe("/");
    expectLogosConsistent(s);

    await headerLogo.click();
    s = await settle(page);
    expect(s.plans.header.phase).toBe("idle");
    expectLogosConsistent(s);
});

test("scrolling away mid-pick calls the pick off", async ({ page }) => {
    await open(page);
    await clickArm(page);
    await page.waitForTimeout(400); // reaching, not holding yet
    expect((await state(page)).logoOut).toBeNull();
    await scrollToBox(page);
    let s = await settle(page);
    expect(s.box.holding).toBe(false);
    expect(s.logoOut).toBeNull();
    expectLogosConsistent(s);

    await scrollToTop(page);
    s = await settle(page);
    expect(Object.values(s.plans).every((plan) => plan.pick.progress === 0)).toBe(true);
    expectLogosConsistent(s);
});

test("a held logo goes to the box and back", async ({ page }) => {
    const start = await open(page);
    const logo = target(start);
    await clickArm(page);
    await settle(page);
    await scrollToBox(page);
    let s = await settle(page);
    expect(s.box.holding).toBe(true);
    expect(s.logoOut).toBe(logo);
    expectLogosConsistent(s);

    await scrollToTop(page);
    s = await settle(page);
    expect(s.plans[logo].pick.holding).toBe(true);
    expect(s.logoOut).toBe(logo);
    expectLogosConsistent(s);

    await clickArm(page);
    s = await settle(page);
    expect(s.logoOut).toBeNull();
    expectLogosConsistent(s);
});

test("clicking the logo in the box makes the arm take it", async ({ page }) => {
    await open(page);
    await scrollToBox(page);
    const { boxLogo } = await settle(page);
    await page.mouse.click(boxLogo!.x, boxLogo!.y);
    expect((await settle(page)).box.holding).toBe(true);
});

test("setting the logo down in the box gives it back to the page", async ({ page }) => {
    await open(page);
    await clickArm(page);
    await settle(page);
    await scrollToBox(page);
    await settle(page);
    await clickArm(page);
    const s = await settle(page);
    expect(s.box.holding).toBe(false);
    expect(s.logoOut).toBeNull();
    expectLogosConsistent(s);
});

test("resizing while holding keeps the logo, then lays out again", async ({ page }) => {
    const start = await open(page);
    const logo = target(start);
    await clickArm(page);
    await settle(page);
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: size.width - 60, height: size.height - 40 });
    let s = await settle(page);
    expect(s.logoOut).toBe(logo);
    expect(s.plans[logo].pick.holding).toBe(true);
    expectLogosConsistent(s);

    await clickArm(page);
    s = await settle(page);
    expect(s.logoOut).toBeNull();
    expect(s.heroRect).not.toEqual(start.heroRect);
    expectLogosConsistent(s);
});

test("a new layout keeps the click hint below the header, wherever the arm looks", async ({ page, isMobile }) => {
    test.skip(isMobile, "the arm follows a mouse");
    await open(page);
    const hint = page.locator(".robot-click-hint");
    await expect(hint).toHaveAttribute("data-shown", "");
    const before = (await hint.boundingBox())!;

    const { width, height } = page.viewportSize()!;
    const restingTop = (await state(page)).so101.top;
    await page.mouse.move(width * 0.55, height * 0.15);
    await expect.poll(async () => (await state(page)).so101.top).toBeLessThan(restingTop - 50);
    const { heroRect } = await state(page);
    await page.setViewportSize({ width: width + 20, height });
    await expect.poll(async () => (await state(page)).heroRect.left).not.toBe(heroRect.left);
    await settle(page);

    await expect(hint).toHaveAttribute("data-shown", "");
    const after = (await hint.boundingBox())!;
    const header = (await page.locator("header").first().boundingBox())!;
    expect(after.y).toBeGreaterThan(header.y + header.height);
    expect(Math.abs(after.y - before.y)).toBeLessThan(2);
});

test("InMoov waves", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "InMoov: wave" }).press("Enter");
    await expect.poll(async () => (await state(page)).waving).toBe(true);
    const s = await settle(page);
    expect(s.waving).toBe(false);
    expectLogosConsistent(s);
});

test("the arm greets each feature it stands by", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones keep the arm in its box");
    await open(page);
    for (const index of [0, 1]) {
        await page.locator("[data-robot-perch]").nth(index).evaluate((perch) => {
            perch.closest("article")?.scrollIntoView({ block: "center" });
        });
        await expect.poll(async () => (await state(page)).perch).toBe(index);
        await expect.poll(async () => (await state(page)).greeting).toBe(true);
        // Standing in the perches' column, alone: no InMoov beside it.
        await expect.poll(async () => {
            const perch = await page.locator("[data-robot-perch]").nth(index).boundingBox();
            const { drawRect } = await state(page);
            return Math.abs(drawRect.left - (perch?.x ?? NaN));
        }).toBeLessThan(2);
        expect((await state(page)).inmoov, "InMoov waits for the finale").toBeNull();
    }
    const s = await settle(page);
    expect(s.greeting).toBe(false);
    expect(s.view, "still the arm's shot").toBe(0);
});

test("on phones, the arm stands under the header while the features scroll behind it", async ({ page, isMobile }) => {
    test.skip(!isMobile, "wide screens stand it beside the features");
    await open(page);
    const strip = page.locator("[data-robot-strip]");
    for (const index of [0, 3, 6]) {
        await page.locator("article.home__feature").nth(index).evaluate((feature) => {
            const header = document.querySelector(".header")!.getBoundingClientRect().bottom;
            const { height } = document.querySelector("[data-robot-strip]")!.getBoundingClientRect();
            window.scrollBy(0, feature.getBoundingClientRect().top - header - height);
        });
        await expect.poll(async () => (await state(page)).perch).toBe(index);
        await expect.poll(async () => (await state(page)).greeting).toBe(true);
        const s = await state(page);
        const header = (await page.locator(".header").boundingBox())!;
        const box = (await strip.boundingBox())!;
        expect(s.drawn).toBe(true);
        expect(Math.abs(box.y - header.y - header.height), "stuck under the header").toBeLessThan(2);
        expect(Math.abs(s.drawRect.top - box.y), "the arm is in it").toBeLessThan(2);
    }
});

test("the arm stays put from one feature to the next", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones keep the arm in its box");
    await open(page);
    await page.locator("article.home__feature").first().evaluate((feature) => feature.scrollIntoView({ block: "center" }));
    await expect.poll(async () => (await state(page)).perch).toBe(0);
    // Wherever it is between the two features, the arm stands at the same place on screen.
    const tops: number[] = [];
    for (const share of [0, 0.25, 0.6, 1]) {
        await scrollBetween(page, "article.home__feature:nth-of-type(1)", "article.home__feature:nth-of-type(2)", share);
        await page.waitForTimeout(300);
        const s = await state(page);
        expect(s.drawn).toBe(true);
        tops.push(s.drawRect.top);
    }
    expect(Math.max(...tops) - Math.min(...tops), "fixed on screen").toBeLessThan(2);
    // Past halfway, it acts out the next feature.
    await expect.poll(async () => (await state(page)).perch).toBe(1);
});

/* Scrolls `share` of the way from one element's centre reaching the middle of the screen (below the header) to the other's. */
const scrollBetween = (page: Page, from: string, to: string, share: number) => page.evaluate(({ from, to, share }) => {
    const header = document.querySelector(".header")?.getBoundingClientRect().bottom ?? 0;
    const middle = header + (window.innerHeight - header) / 2;
    const [a, b] = [from, to].map((selector) => {
        const rect = document.querySelector(selector)!.getBoundingClientRect();
        return rect.top + rect.height / 2;
    });
    window.scrollBy(0, a + (b - a) * share - middle);
}, { from, to, share });

/* Scrolls the element's top to `offset` px below the header. */
const scrollTopTo = (page: Page, selector: string, offset: number) => page.evaluate(({ selector, offset }) => {
    const header = document.querySelector(".header")?.getBoundingClientRect().bottom ?? 0;
    window.scrollBy(0, document.querySelector(selector)!.getBoundingClientRect().top - header - offset);
}, { selector, offset });

test("the arm leaves in its box, then comes up with the first feature", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones keep the arm in its box");
    await open(page);
    const box = page.locator(".robot-showcase__frame");

    /* Scrolls until this share of the box is left under the header. */
    const leaveOfBox = (share: number) => page.evaluate((left) => {
        const header = document.querySelector(".header")?.getBoundingClientRect().bottom ?? 0;
        const frame = document.querySelector(".robot-showcase__frame")!.getBoundingClientRect();
        window.scrollBy(0, Math.ceil(frame.bottom - header - frame.height * left));
    }, share);

    // Half its box scrolled away: still in it, the logo too.
    await scrollTopTo(page, ".home__features-header", 0);
    await leaveOfBox(0.5);
    await page.waitForTimeout(300);
    let s = await state(page);
    expect(s.drawn, "seen in its box").toBe(true);
    const inBox = (await box.boundingBox())!;
    expect(Math.abs(s.drawRect.top - inBox.y), "scrolling away with the box").toBeLessThan(2);
    expect(s.perch).toBeNull();
    const logo = s.boxLogo!;
    expect(logo, "the logo stays in the box").not.toBeNull();
    expect(logo.y).toBeGreaterThan(inBox.y);
    expect(logo.y).toBeLessThan(inBox.y + inBox.height);

    // The box just gone.
    await leaveOfBox(0);
    await page.waitForTimeout(300);
    const { height } = page.viewportSize()!;
    expect((await state(page)).so101.top, "the arm starts under the screen").toBeGreaterThan(height - 20);

    // Coming up with the first feature, to its spot, lined up with the features' column.
    await scrollTopTo(page, "article.home__feature", 0);
    await page.waitForTimeout(300);
    expect((await state(page)).perch).toBe(0);
    const spot = (await state(page)).drawRect;
    const perch = (await page.locator("[data-robot-perch]").first().boundingBox())!;
    expect(Math.abs(spot.left - perch.x)).toBeLessThan(2);
    expect(Math.abs(spot.width - perch.width)).toBeLessThan(2);
    await scrollTopTo(page, "article.home__feature", 100);
    await page.waitForTimeout(300);
    s = await state(page);
    expect(s.drawn, "rising into view").toBe(true);
    expect(s.drawRect.top - spot.top, "still coming up to its spot").toBeGreaterThanOrEqual(99);
    expect(s.so101.top, "in view").toBeLessThan(height);
});

test("InMoov's frame catches the arm, then the camera pans to InMoov", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones keep the arm in its box");
    await open(page);
    await page.locator("article.home__feature").last().evaluate((feature) => feature.scrollIntoView({ block: "center" }));
    await expect.poll(async () => (await state(page)).perch).not.toBeNull();
    const at = async (share: number) => {
        await scrollBetween(page, "article.home__feature:last-of-type", "[data-robot-finale]", share);
        await page.waitForTimeout(300);
        return state(page);
    };
    // Still at its perch, drawn, framed on the arm.
    const leaving = await at(0.4);
    expect(leaving.view).toBe(0);
    expect(leaving.perch).not.toBeNull();
    expect(leaving.drawn).toBe(true);
    // Once the frame is centred the arm is in it, and the camera pans over to InMoov.
    await at(1);
    const frame = (await page.locator("[data-robot-finale]").boundingBox())!;
    await expect.poll(async () => (await state(page)).view).toBeGreaterThan(0.99);
    const there = await state(page);
    expect(there.drawn).toBe(true);
    expect(Math.abs(there.drawRect.top - frame.y), "in his frame").toBeLessThan(2);
    expect(Math.abs(there.drawRect.left - frame.x)).toBeLessThan(2);
    expect(there.so101, "the arm stays in the shot, beside InMoov").not.toBeNull();
});

test("in the finale, the logo appears before the arm takes it, and goes once put back", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones keep the arm in its box");
    await open(page);
    await page.locator("article.home__feature").last().evaluate((feature) => feature.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    await page.locator("[data-robot-finale]").evaluate((frame) => frame.scrollIntoView({ block: "center" }));
    await expect.poll(async () => (await state(page)).view, { timeout: 20_000 }).toBeGreaterThan(0.99);
    expect((await state(page)).boxLogo, "no logo until wanted").toBeNull();
    const arm = (await state(page)).so101!;
    await page.mouse.click((arm.left + arm.right) / 2, (arm.top + arm.bottom) / 2);
    await page.waitForTimeout(250);
    let s = await state(page);
    expect(s.boxLogo, "appearing").not.toBeNull();
    expect(s.box.progress, "the arm waits for it").toBe(0);
    await expect.poll(async () => (await state(page)).box.holding, { timeout: 10_000 }).toBe(true);
    await page.mouse.click((arm.left + arm.right) / 2, (arm.top + arm.bottom) / 2);
    await expect.poll(async () => (await state(page)).box.progress, { timeout: 10_000 }).toBe(0);
    await expect.poll(async () => (await state(page)).boxLogo).toBeNull();
    s = await state(page);
    expect(s.box.holding).toBe(false);
});

test("loaded at the bottom of the page, the arm is still at its perches on the way up", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones keep the arm in its box");
    // As a reload restores the scroll: at the bottom before the robots lay out.
    await page.addInitScript(() => {
        const pin = setInterval(() => window.scrollTo(0, document.documentElement.scrollHeight), 16);
        window.addEventListener("load", () => setTimeout(() => clearInterval(pin), 1500));
    });
    await open(page);
    expect(await page.evaluate(() => window.scrollY), "loaded at the bottom").toBeGreaterThan(2000);
    for (const feature of [5, 2, 0]) {
        await page.locator("article.home__feature").nth(feature).evaluate((article) => article.scrollIntoView({ block: "center" }));
        await expect.poll(async () => (await state(page)).perch).toBe(feature);
        const s = await state(page);
        expect(s.enter, "landed").toBe(1);
        expect(s.drawn).toBe(true);
        expect(s.so101!.bottom, "on screen").toBeGreaterThan(0);
        expect(s.so101!.top, "on screen").toBeLessThan(await page.evaluate(() => window.innerHeight));
    }
});

test("left alone, the arm knocks on the screen from inside: each hit marks the glass and shakes it", async ({ page, isMobile }) => {
    test.skip(isMobile, "the perch is wide screens only");
    await open(page);
    await page.locator("article.home__feature").nth(1).evaluate((article) => article.scrollIntoView({ block: "center" }));
    await expect.poll(async () => (await state(page)).perch).toBe(1);
    await expect.poll(async () => (await state(page)).greeting, { timeout: 10_000 }).toBe(false);
    // The idle timer's knock, without the wait.
    await page.evaluate(() => {
        const taps: { x: number; y: number; hard: boolean; shaking: boolean }[] = [];
        (window as unknown as { taps: typeof taps }).taps = taps;
        new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => {
            if (node instanceof HTMLElement && node.classList.contains("robot-tap")) {
                // The shake starts with the mark.
                queueMicrotask(() => taps.push({
                    x: parseFloat(node.style.left),
                    y: parseFloat(node.style.top),
                    hard: node.classList.contains("robot-tap--hard"),
                    shaking: document.querySelector(".home")!.getAnimations().length > 0,
                }));
            }
        }))).observe(document.body, { childList: true });
        (window as unknown as { __robotPage: Hook }).__robotPage.knock();
    });
    await expect.poll(() => page.evaluate(() => (window as unknown as { taps: unknown[] }).taps.length), { timeout: 6_000 }).toBe(3);
    const taps = await page.evaluate(() => (window as unknown as { taps: { x: number; y: number; hard: boolean; shaking: boolean }[] }).taps);
    expect(taps.map(({ hard }) => hard), "knock, knock, bang").toEqual([false, false, true]);
    expect(taps.every(({ shaking }) => shaking), "each hit shakes the page").toBe(true);
    const arm = (await state(page)).so101!;
    for (const tap of taps) {
        expect(tap.x, "on the arm").toBeGreaterThan(arm.left - 80);
        expect(tap.x).toBeLessThan(arm.right + 80);
        expect(tap.y).toBeLessThan(arm.top + (arm.bottom - arm.top) / 2);
    }
    // The marks go, and the arm settles back.
    await expect(page.locator(".robot-tap")).toHaveCount(0);
    await expect.poll(async () => (await state(page)).greeting, { timeout: 10_000 }).toBe(false);
});

test("nothing is drawn with no robot on screen", async ({ page }) => {
    await open(page);
    // Straight from the features, where the arm is fixed on screen.
    await page.locator("article.home__feature").first().evaluate((feature) => feature.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(async () => (await state(page)).drawn).toBe(false);
    const s = await settle(page);
    expect(s.drawn).toBe(false);
    expect(s.animating).toBe(false);
});

test("InMoov waves at the end of the page", async ({ page }) => {
    await open(page);
    await page.locator("[data-robot-finale]").evaluate((frame) => frame.scrollIntoView({ block: "center" }));
    await expect.poll(async () => (await state(page)).view, { timeout: 20_000 }).toBeGreaterThan(0.95);
    await expect.poll(async () => (await state(page)).waving).toBe(true);
    const s = await settle(page);
    expect(s.perch).toBeNull();
    expectLogosConsistent(s);
});

/* Near the top of the arm, which moves; its base doesn't. */
async function movingPoint(page: Page) {
    const point = await page.evaluate(() => {
        const robots = (window as unknown as { __robotPage: Hook }).__robotPage;
        const { left, right, top, bottom } = robots.state().so101;
        const inside = (x: number, y: number) => [[0, 0], [-10, 0], [10, 0], [0, -10], [0, 10]]
            .every(([dx, dy]) => robots.hitTest(x + dx, y + dy) === "so101");
        for (let y = Math.ceil(top); y < bottom; y += 6) {
            for (let x = Math.ceil(left); x < right; x += 6) if (inside(x, y)) return { x, y };
        }
        return null;
    });
    expect(point, "a point on the arm").not.toBeNull();
    return point!;
}

async function dragArm(page: Page) {
    const { x, y } = await movingPoint(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 120, y - 60, { steps: 10 });
}

test("the arm can be moved by hand, and goes back once let go", async ({ page, isMobile }) => {
    test.skip(isMobile, "dragging scrolls the page on phones");
    await open(page);
    await scrollToBox(page);
    // The arm looks at the mouse, so it is compared with the mouse at the same spot.
    await page.mouse.move(20, 450);
    const rest = await settle(page);

    await dragArm(page);
    const moved = await settle(page);
    expect(moved.so101.left, "it follows the mouse").toBeLessThan(rest.so101.left - 30);
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe("");

    await page.mouse.up();
    await page.mouse.move(20, 450);
    const back = await settle(page);
    expect([back.box.goal, back.logoOut], "a drag is not a click").toEqual([0, null]);
    expect(Math.abs(back.so101.left - rest.so101.left)).toBeLessThan(3);
});

test("in the hero, the arm can be moved by hand only once it has the logo", async ({ page, isMobile }) => {
    test.skip(isMobile, "dragging scrolls the page on phones");
    await open(page);
    const grabbed = () => page.evaluate(() => document.documentElement.classList.contains("robot-grabbed"));
    await dragArm(page);
    expect(await grabbed()).toBe(false);
    await page.mouse.move(20, 450);
    await page.mouse.up();
    await settle(page);

    const { x, y } = await pointOnArm(page);
    await page.mouse.click(x, y);
    expect((await settle(page)).logoOut).toBe("hero");
    await dragArm(page);
    expect(await grabbed()).toBe(true);
    await page.mouse.up();
    expect((await settle(page)).logoOut, "it keeps the logo").toBe("hero");
});

test("the box's logo can be thrown, bounces inside the box and goes back to its place", async ({ page, isMobile }) => {
    test.skip(isMobile, "dragging scrolls the page on phones");
    await open(page);
    await scrollToBox(page);
    await page.mouse.move(20, 450);
    const home = (await settle(page)).boxLogo!;
    const box = (await page.locator(".robot-showcase__frame").boundingBox())!;

    await page.mouse.move(home.x, home.y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(home.x + i * 6, home.y - i * 22);
    const lifted = (await state(page)).boxLogo!;
    expect(lifted.y, "it follows the mouse").toBeLessThan(home.y - 40);
    await page.mouse.up();
    for (let i = 0; i < 12; i++) {
        const { x, y } = (await state(page)).boxLogo!;
        expect(x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height, `in the box at ${x}, ${y}`).toBe(true);
        await page.waitForTimeout(80);
    }
    await page.mouse.move(20, 450);
    const back = await settle(page);
    expect(back.box.goal, "a throw is not a click").toBe(0);
    expect(Math.hypot(back.boxLogo!.x - home.x, back.boxLogo!.y - home.y)).toBeLessThan(3);
});

test("shaking the arm sends the logo out of its jaws", async ({ page, isMobile }) => {
    test.skip(isMobile, "dragging scrolls the page on phones");
    await open(page);
    await scrollToBox(page);
    const home = (await settle(page)).boxLogo!;
    await page.mouse.click(home.x, home.y);
    expect((await settle(page)).box.holding).toBe(true);

    const { x, y } = await movingPoint(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) {
        await page.mouse.move(x + i * 25, y - i * 5);
        await page.waitForTimeout(16);
    }
    await page.mouse.up();
    expect((await state(page)).box.holding).toBe(false);
    await page.mouse.move(20, 450);
    const back = await settle(page);
    expect(Math.hypot(back.boxLogo!.x - home.x, back.boxLogo!.y - home.y)).toBeLessThan(3);
});

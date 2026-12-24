/* The visitor's clicks and hovers on the robots, the logos and the hero's title. */
import { listen } from "../../listen.ts";
import { GRAB } from "../config.ts";
import type { RobotName } from "../robotPageScene.ts";
import type { createHero } from "./hero.ts";
import type { Plans } from "./plans.ts";
import type { createPointer } from "./pointer.ts";

/* Clicks on these go to the page, even over a robot. */
const INTERACTIVE = "a, button, input, textarea, select, label, summary, [role='button'], [contenteditable]";

type InputScene = {
    page: { hero: HTMLElement; heroLogo: HTMLElement | null; headerLogo: HTMLElement | null };
    reduceMotion: boolean;
    hero: ReturnType<typeof createHero>;
    plans: Plans;
    pointer: ReturnType<typeof createPointer>;
    inHero: () => boolean;
    /* The arm or the box's logo moved by hand: takes it at a screen point if it can, then follows the mouse. */
    hand: { take(x: number, y: number): boolean; drag(x: number, y: number): void; release(): void };
    activate: (robot: RobotName) => void;
    /* InMoov pressed: counted for his easter egg, where a second finger makes no click. */
    pressInMoov: (touch: boolean) => void;
    wake: () => void;
};

/* Starts listening; returns what stops it. */
export function listenToInput(s: InputScene) {
    const { page, hero, plans, pointer } = s;

    const onClick = (event: MouseEvent) => {
        const target = event.target as Element | null;
        if (event.defaultPrevented || target?.closest(INTERACTIVE)) return;
        if (window.getSelection()?.toString()) return;
        const robot = pointer.hitTest(event.clientX, event.clientY);
        if (robot) s.activate(robot);
    };

    /* Clicking fast would select the text around, and a selection stops the clicks. */
    const onMouseDown = (event: MouseEvent) => {
        if (event.detail > 1 && !(event.target as Element | null)?.closest(INTERACTIVE) && pointer.hitTest(event.clientX, event.clientY)) event.preventDefault();
    };

    const onLogoClick = (target: "hero" | "header") => (event: MouseEvent) => {
        if (!s.inHero()) return; // a plain link once scrolled
        if (plans.ready && !hero.plans.has(target)) return; // out of the arm's reach
        // The header's infinity is part of the home link; the arm takes it instead ("lucy" still goes home).
        event.preventDefault();
        event.stopPropagation();
        if (plans.ready) hero.toggle(target);
        else plans.defer(() => {
            if (s.inHero()) hero.toggle(target); // still in the hero by then
        });
        s.wake();
    };

    /* Hovering the hero's title makes its infinity glow, and clicking takes it. (Phones hide the title.) */
    const heroText = [...page.hero.querySelectorAll<HTMLElement>(".home__title")];
    const onTextEnter = () => {
        if (s.inHero()) page.heroLogo?.classList.add("robot-invite");
    };
    const onTextLeave = () => page.heroLogo?.classList.remove("robot-invite");
    const onTextClick = (event: MouseEvent) => {
        // The logo's mark has its own listener.
        if (event.target === page.heroLogo || !s.inHero() || window.getSelection()?.toString()) return;
        event.stopPropagation();
        s.activate("so101");
    };

    // A press is a click until the mouse moves, then a drag, which doesn't click.
    let pressed: { x: number; y: number } | null = null;
    let dragging = false;
    const letGo = () => {
        pressed = null;
        s.hand.release();
        document.documentElement.classList.remove("robot-grabbed");
    };
    const onDown = (event: PointerEvent) => {
        dragging = false;
        if (pointer.hitTest(event.clientX, event.clientY) === "inmoov") s.pressInMoov(event.pointerType === "touch");
        if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as Element | null)?.closest(INTERACTIVE)) return;
        if (s.hand.take(event.clientX, event.clientY)) pressed = { x: event.clientX, y: event.clientY };
    };
    const onDrag = (event: PointerEvent) => {
        if (!pressed) return;
        if (!(event.buttons & 1)) return letGo();
        if (!dragging && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < GRAB.slop) return;
        dragging = true;
        document.documentElement.classList.add("robot-grabbed");
        s.hand.drag(event.clientX, event.clientY);
    };
    const onDragged = (event: MouseEvent) => {
        if (!dragging) return;
        dragging = false;
        event.preventDefault();
        event.stopPropagation();
    };

    const unlisten = [
        listen(window, "click", onClick),
        listen(window, "mousedown", onMouseDown),
        ...(page.heroLogo ? [listen(page.heroLogo, "click", onLogoClick("hero"))] : []),
        ...(page.headerLogo ? [listen(page.headerLogo, "click", onLogoClick("header"), { capture: true })] : []),
        ...heroText.flatMap((element) => [
            listen(element, "pointerenter", onTextEnter),
            listen(element, "pointerleave", onTextLeave),
            listen(element, "click", onTextClick),
        ]),
        ...(s.reduceMotion ? [] : [
            listen(window, "pointermove", pointer.onMove, { passive: true }),
            listen(document, "pointerout", pointer.onOut),
            listen(window, "pointerdown", onDown),
            listen(window, "pointermove", onDrag, { passive: true }),
            listen(window, "pointerup", letGo),
            listen(window, "pointercancel", letGo),
            listen(window, "blur", letGo),
            listen(window, "click", onDragged, { capture: true }),
            listen(document, "selectstart", (event) => {
                if (pressed) event.preventDefault();
            }),
        ]),
    ];
    for (const element of heroText) element.classList.add("robot-takeable");

    return () => {
        for (const stop of unlisten) stop();
        for (const element of heroText) element.classList.remove("robot-takeable");
        page.heroLogo?.classList.remove("robot-invite");
        document.documentElement.classList.remove("robot-hover", "robot-hover-arm", "robot-grabbed");
    };
}

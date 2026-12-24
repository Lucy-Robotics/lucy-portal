/* Fonts and resizes move the logos, so the hero lays out again, debounced. It waits while the arm moves,
   or it would drop what it carries. */
import type { So101PickDemo } from "../so101PickDemo.ts";
import type { createHero } from "./hero.ts";
import { inMotion } from "./inMotion.ts";
import type { Plans } from "./plans.ts";

const DELAY_MS = 150;

type RelayoutScene = {
    hero: ReturnType<typeof createHero>;
    boxPick: So101PickDemo;
    plans: Plans;
    /* The first layout is still running. */
    settingUp: () => boolean;
    disposed: () => boolean;
    /* Fits the canvas to the screen. */
    fit: () => void;
    /* Puts the arm back in the pose it eased from. */
    restoreArm: () => void;
    draw: () => void;
    wake: () => void;
};

export function createRelayout(s: RelayoutScene) {
    const { hero, boxPick, plans } = s;
    let timer = 0;

    const schedule = () => {
        if (s.disposed()) return;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
            timer = 0;
            if (s.settingUp()) {
                schedule();
                return;
            }
            if (hero.upToDate()) return; // fonts or observers, nothing moved
            if (inMotion(boxPick) || hero.busy()) {
                s.fit();
                s.draw();
                schedule();
                return;
            }
            // The layout resets the arm, so give back what it held and the logo it carried.
            const held = boxPick.state.holding;
            const carried = hero.logo.at === "box" ? hero.logo : null;
            // Before the hero is up, stay light. The plans come after the rise.
            plans.abandon(); // what it had half built goes
            plans.made(hero.layOutNow(plans.ready));
            if (held) {
                boxPick.takeOver();
                if (carried) hero.setLogo(carried);
            }
            s.restoreArm();
            s.draw();
            s.wake();
        }, DELAY_MS);
    };

    return {
        schedule,

        /* A relayout is waiting to run. */
        get waiting() {
            return timer !== 0;
        },

        cancel() {
            window.clearTimeout(timer);
        },
    };
}

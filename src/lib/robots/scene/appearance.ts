/* The box's infinity away from the box (at a perch, in the finale): it isn't there until the arm wants it.
   Clicked, it slides in beside the arm before the arm reaches for it, and once put back down it slides
   away again. `level` is 0 (gone) -> 1 (there), see view.ts. */
import { LOGO_APPEAR } from "../config.ts";

export function createAppearance(reduceMotion: boolean) {
    let level = 0;
    let goal = 0;
    let then: (() => void) | null = null; // what waits for it to be there

    return {
        get level() {
            return level;
        },

        /* Appears, then calls `next`. Ignored while already appearing for something. */
        summon(next: () => void) {
            if (then) return;
            goal = 1;
            then = next;
        },

        /* Whether the arm needs it there: reaching for it, holding it or putting it down. */
        want(needed: boolean) {
            if (!then) goal = needed ? 1 : 0;
        },

        /* Snaps to there (or gone) at once: no one sees the change. */
        settle(there: boolean) {
            if (then) return;
            level = goal = there ? 1 : 0;
        },

        /* True while it grows or shrinks. */
        step(dt: number) {
            level = reduceMotion ? goal : level + Math.sign(goal - level) * Math.min(Math.abs(goal - level), dt / LOGO_APPEAR.time);
            if (then && level >= 1) {
                const next = then;
                then = null;
                next();
            }
            return level !== goal || then !== null;
        },
    };
}

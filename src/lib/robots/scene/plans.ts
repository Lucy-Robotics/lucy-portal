/* The hero's pick plans: none yet, being made a step per frame in the background, or ready.
   A click before they are ready waits as the pending action. */
import { runFor } from "../../background.ts";

type State = { status: "none" } | { status: "planning"; steps: Generator<void, boolean> } | { status: "ready" };

type PlansScene = {
    /* The plans just became ready, before the pending action runs. */
    onReady: () => void;
    /* After running the pending action. */
    wake: () => void;
};

export function createPlans(s: PlansScene) {
    let state: State = { status: "none" };
    let pending: (() => void) | null = null;

    const made = (ready: boolean) => {
        state = ready ? { status: "ready" } : { status: "none" };
        if (!ready) return;
        s.onReady();
        const action = pending;
        pending = null;
        if (action) {
            action();
            s.wake();
        }
    };

    return {
        get status() {
            return state.status;
        },

        get ready() {
            return state.status === "ready";
        },

        made,

        /* Starts making them a step at a time (see step). */
        start(steps: Generator<void, boolean>) {
            state = { status: "planning", steps };
        },

        /* Runs a slice of the planning, if under way. */
        step() {
            if (state.status !== "planning") return;
            const step = runFor(state.steps);
            if (step.done) made(step.value);
        },

        /* Drops what was half built. */
        abandon() {
            if (state.status === "planning") state.steps.return(false);
        },

        /* Runs `action` once the plans are ready. */
        defer(action: () => void) {
            pending = action;
        },
    };
}

export type Plans = ReturnType<typeof createPlans>;

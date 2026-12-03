/* Where the robots are along the page once landed: which station (box, a feature's perch, the finale),
   how far they've slid into it, and what the arm greets there. */
import { ARRIVAL } from "../config.ts";
import type { createCompanion, Greeting } from "./companion.ts";
import type { TrackFrame } from "./track.ts";

type StationsScene = {
    /* Where the arm stands at each feature's picture, in page order. */
    perches: HTMLElement[];
    companion: ReturnType<typeof createCompanion>;
    reduceMotion: boolean;
    /* The visitor first reached InMoov. */
    onFinale: () => void;
};

export function createStations(s: StationsScene) {
    let station: string | null = null;
    let perch: number | null = null;
    let arrival = 1; // 0 -> 1 as the robot slides into the station it just reached
    let wavedAtFinale = false;

    /* The feature a perch belongs to: what the arm looks at there, and does. */
    const greetingOf = (index: number): Greeting => {
        const perchElement = s.perches[index];
        const feature = perchElement?.closest("article");
        return {
            title: feature?.querySelector<HTMLElement>("h3") ?? perchElement ?? null,
            media: feature?.querySelector<HTMLElement>(".home__feature-media") ?? null,
            gesture: perchElement?.dataset.robotGesture,
        };
    };

    return {
        get perch() {
            return perch;
        },

        get arrival() {
            return arrival;
        },

        /* Each frame, with the track's frame (null until landed) and the current view (0 arm, 1 InMoov).
           True while sliding in. */
        update(trackFrame: TrackFrame | null, dt: number, view: number, inmoovShown: boolean) {
            // Arriving at a new station, the robot slides in like the page around it. Not on landing in the box,
            // nor when it glided there along the scroll.
            const nextStation = trackFrame?.station ?? null;
            if (nextStation !== station) {
                if (station !== null && nextStation !== null && !trackFrame?.glided && !s.reduceMotion) arrival = 0;
                station = nextStation;
            }
            if (arrival < 1) arrival = Math.min(1, arrival + dt / ARRIVAL.time);
            // A new feature on screen: the arm greets it.
            const nextPerch = trackFrame?.perch ?? null;
            if (nextPerch !== perch) {
                perch = nextPerch;
                if (perch !== null) s.companion.greet(greetingOf(perch));
            }
            // InMoov waves once when the visitor first reaches it.
            if (!wavedAtFinale && inmoovShown && trackFrame?.view === 1 && view > 0.95) {
                wavedAtFinale = true;
                s.onFinale();
            }
            return arrival < 1;
        },

        /* Perched, the arm acts its feature out again. */
        greetAgain() {
            if (perch !== null) s.companion.greet(greetingOf(perch));
        },
    };
}

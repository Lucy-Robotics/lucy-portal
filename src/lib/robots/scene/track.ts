import { FINALE_ENTRY, PERCH_DROP, PERCH_OVERFLOW } from "../config.ts";
import { clamp, smootherstep } from "../math.ts";
import { lerpRect, toRect, viewHeight, viewWidth, type Rect } from "./screen.ts";

type Kind = "box" | "perch" | "finale";

type Station = { kind: Kind; rect: Rect; anchor: Rect; index: number };

type TrackPage = {
    frame: HTMLElement;
    perches: HTMLElement[];
    strip: HTMLElement | null;
    finale: HTMLElement | null;
    header: HTMLElement | null;
};

export type TrackFrame = {
    drawRect: Rect;
    /* Null when perched: the arm has the whole screen. */
    clipRect: Rect | null;
    /* How much the clip's corners are cut, 0 -> 1 as it closes on a frame. */
    chamfer: number;
    station: string;
    glided: boolean;
    /* Still on screen while the page scrolls (else it moves with the page). */
    fixed: boolean;
    boxed: boolean;
    onScreen: boolean;
    reveal: number;
    view: number;
    perch: number | null;
};

const centerY = (rect: Rect) => rect.top + rect.height / 2;

export function createTrack(page: TrackPage, compact: () => boolean, reduceMotion: boolean) {
    const stage = page.frame.closest(".home__stage");
    const spot = (perch: HTMLElement, box: Rect, headerBottom: number): Rect => {
        const { left, width } = perch.getBoundingClientRect();
        const top = stage?.getBoundingClientRect().top ?? headerBottom;
        return { left, width, height: box.height, top: headerBottom + box.top - top + PERCH_DROP * box.height };
    };

    const stations = (headerBottom: number): Station[] => {
        const box = toRect(page.frame.getBoundingClientRect());
        const list: Station[] = [{ kind: "box", rect: box, anchor: box, index: 0 }];
        const standing = compact() ? page.strip : page.perches[0];
        if (standing && standing.getBoundingClientRect().width > 0) {
            const rect = compact() ? toRect(standing.getBoundingClientRect()) : spot(standing, box, headerBottom);
            for (const [index, perch] of page.perches.entries()) {
                const feature = perch.closest("article") ?? perch;
                list.push({ kind: "perch", rect, anchor: toRect(feature.getBoundingClientRect()), index });
            }
        }
        if (page.finale) {
            const finale = toRect(page.finale.getBoundingClientRect());
            list.push({ kind: "finale", rect: finale, anchor: finale, index: 0 });
        }
        return list;
    };

    const keyOf = (station: Station) => `${station.kind}:${station.index}`;
    let shown: string | null = null;

    return {
        read(): TrackFrame {
            const headerBottom = page.header?.getBoundingClientRect().bottom ?? 0;
            const list = stations(headerBottom);
            // The features show under the strip.
            const top = headerBottom + (compact() ? page.strip?.offsetHeight ?? 0 : 0);
            const middle = top + (viewHeight() - top) / 2;

            let a = list[0];
            let b = list[0];
            for (let i = 0; i < list.length - 1; i++) {
                if (centerY(list[i + 1].anchor) > middle) {
                    a = list[i];
                    b = list[i + 1];
                    break;
                }
                a = b = list[i + 1];
            }
            const span = centerY(b.anchor) - centerY(a.anchor);
            const t = a === b || span <= 0 ? 0 : (middle - centerY(a.anchor)) / span;
            const centred = t < 0.5 ? a : b;

            const visible = (rect: Rect, perched: boolean) => {
                const grow = perched ? PERCH_OVERFLOW : 0;
                const { left, top, width, height } = rect;
                return top + height * (1 + grow) > headerBottom && top - height * grow < viewHeight()
                    && left + width * (1 + grow) > 0 && left - width * grow < viewWidth();
            };
            const frameAt = (at: Station, overrides: Partial<TrackFrame> = {}): TrackFrame => {
                const framed = at.kind !== "perch";
                const frame = {
                    drawRect: at.rect,
                    clipRect: framed ? at.rect : null,
                    chamfer: framed ? 1 : 0,
                    station: keyOf(at),
                    glided: true,
                    fixed: !framed && Math.abs(at.rect.top - headerBottom) < 1,
                    boxed: at.kind === "box",
                    onScreen: visible(at.rect, !framed),
                    reveal: 1,
                    view: at.kind === "finale" ? 1 : 0,
                    perch: framed ? null : at.index,
                    ...overrides,
                };
                shown = frame.station;
                return frame;
            };

            if (a.kind === "box" && b.kind === "perch") {
                if (a.rect.top + a.rect.height > headerBottom) return frameAt(a);
                // The strip scrolls into place by itself.
                if (compact()) return frameAt(b, { perch: b.anchor.top <= middle ? b.index : null });
                // Up from under the screen as the box is gone, to its spot as the feature gets to its own.
                const below = Math.max(0, b.anchor.top - headerBottom);
                const gap = b.anchor.top - (a.rect.top + a.rect.height);
                const speed = Math.max(1, (viewHeight() - b.rect.top) / Math.max(gap, 1));
                const rising = { ...b, rect: { ...b.rect, top: b.rect.top + below * speed } };
                return frameAt(rising, { perch: b.anchor.top <= middle ? b.index : null });
            }
            // Phones: the arm leaves with its strip, then InMoov shows in his frame.
            if (compact() && a.kind === "perch" && b.kind === "finale") {
                return a.rect.top + a.rect.height > headerBottom ? frameAt(a) : frameAt(b, { glided: false });
            }
            // Into the finale: the arm waits at its perch until InMoov's frame rises to it, and settles into
            // the frame as the clip closes in on it. Once framed, the camera pans to InMoov (view 1).
            if (a.kind === "perch" && b.kind === "finale") {
                // The scroll left before the finale is centred, past `settled` px short of it, in px.
                const left = Math.max(0, centerY(b.anchor) - middle - FINALE_ENTRY.settled);
                if (left >= FINALE_ENTRY.close) return frameAt(a);
                const close = reduceMotion ? 1 : smootherstep(1 - clamp(left / FINALE_ENTRY.close, 0, 1), 0, 1);
                if (close >= 1) return frameAt(b);
                const screen = { left: -1, top: -1, width: viewWidth() + 2, height: viewHeight() + 2 };
                const drawRect = lerpRect(a.rect, b.rect, close);
                return frameAt(b, {
                    drawRect,
                    clipRect: lerpRect(screen, b.rect, close),
                    chamfer: close,
                    onScreen: visible(drawRect, true),
                    view: 0,
                });
            }
            if (a.kind === "perch" && b.kind === "perch") return frameAt(centred);

            const current = list.find((station) => keyOf(station) === shown);
            const stay = current && current !== centred && current.kind !== "perch" && visible(current.rect, false);
            return frameAt(stay ? current : centred, { glided: false });
        },
    };
}

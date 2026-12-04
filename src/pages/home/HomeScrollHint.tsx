import type { RefObject } from "react";
import { HiOutlineChevronDown } from "react-icons/hi2";

import { useIsAtTop } from "../../hooks/useIsAtTop.ts";
import "../../styles/home/scroll-hint.css";

/* The bouncing chevron at the bottom of the hero; scrolls to `targetRef`, and hides once scrolled. */
export default function HomeScrollHint({ targetRef }: { targetRef: RefObject<HTMLElement | null> }) {
    const isAtTop = useIsAtTop();

    const scrollToTarget = () => {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        targetRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    };

    return (
        <button
            type="button"
            className={`home__scroll-hint ${isAtTop ? "" : "home__scroll-hint--hidden"}`}
            onClick={scrollToTarget}
            aria-label="Scroll to content"
        >
            <HiOutlineChevronDown aria-hidden="true" />
        </button>
    );
}

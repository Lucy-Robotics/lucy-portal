import { useEffect, type RefObject } from "react";

/* Keeps --footer-height on `targetRef` at the footer's height, top margin included. */
export function useFooterHeight(targetRef: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const target = targetRef.current;
        const footer = document.querySelector<HTMLElement>(".footer");
        if (!target || !footer) return;
        const measure = () => {
            const margin = parseFloat(getComputedStyle(footer).marginTop) || 0;
            target.style.setProperty("--footer-height", `${footer.offsetHeight + margin}px`);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(footer);
        return () => observer.disconnect();
    }, [targetRef]);
}

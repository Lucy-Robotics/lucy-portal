import { useEffect, useRef } from "react";

/* Sets --scroll-progress (0 at the top, 1 at the bottom of the page) on the returned ref's element. */
export function useScrollProgress<T extends HTMLElement>() {
    const ref = useRef<T>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            const scrollable = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = scrollable > 0 ? Math.min(Math.max(window.scrollY / scrollable, 0), 1) : 0;
            element.style.setProperty("--scroll-progress", String(ratio));
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", schedule, { passive: true });
        // The page grows as content loads, which moves the end.
        const observer = new ResizeObserver(schedule);
        observer.observe(document.body);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", schedule);
            observer.disconnect();
        };
    }, []);

    return ref;
}

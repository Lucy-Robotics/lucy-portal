import { useEffect, useState } from "react";

/* Whether the page is scrolled less than `threshold` px. */
export function useIsAtTop(threshold = 40) {
    const [isAtTop, setIsAtTop] = useState(true);

    useEffect(() => {
        const onScroll = () => setIsAtTop(window.scrollY < threshold);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, [threshold]);

    return isAtTop;
}
